// THE PIT: all sound. WebAudio only, everything is synthesised here, nothing is sampled or quoted.
//
// How it works, in one minute:
//  1. Every drum hit, bass note, key, horn, scratch and effect is computed once in plain JS into an
//     AudioBuffer ("the crate"). That starts when createAudio() is called and runs in slices of a few
//     milliseconds, so the page never freezes. An effect asked for early is simply computed on the spot.
//  2. Music is written as bars of 16 steps. A bar is composed from its number (same number, same bar), so
//     the track can be joined at any point, and long forms with small random changes never quite repeat.
//  3. A lookahead clock hands those bars to WebAudio at exact AudioContext times. If the page stalls, the
//     notes that were missed are dropped, never crammed in late.
//
// Interface: see BLUEPRINT.md. Additions (all optional to use):
//  - sfx() returns { stop(fadeSeconds) } or null. sfx('rain',{vol}) starts the loop, calling it again only
//    changes the level, sfx('rain',{vol:0}) or sfx('rain',{stop:true}) ends it. 'neon' is a one-shot buzz.
//  - beat() always returns an object, so callers need no null check: { bpm, bar, beat, phase, playing }.
//    bar counts from 0 since the track began, beat is 0..3. With nothing playing it free-runs at 88 bpm.
//  - speak(key, line, from, to, {vol, pan}) voices the letters typed since the last frame, see MOUTH.
//  - hallTape(id | null) picks the tape that music('hall') plays.
//  - ready() is a promise for "the crate is full"; info() gives small diagnostics.
//  - The sound pauses while the tab is hidden and carries on from the same beat.

const SR = 44100;
const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------------------------------
// Small signal toolkit. Everything works on Float32Arrays at SR unless a rate is passed.
// ---------------------------------------------------------------------------------------------------
const make = (sec, rate = SR) => new Float32Array(Math.max(1, Math.round(sec * rate)));

function gen(sec, fn, rate = SR) {
  const x = make(sec, rate);
  for (let i = 0; i < x.length; i++) x[i] = fn(i / rate, i);
  return x;
}
function noise(sec, rng, rate = SR) {
  const x = make(sec, rate);
  for (let i = 0; i < x.length; i++) x[i] = rng() * 2 - 1;
  return x;
}
/** Multiply by a function of time. */
function shape(x, fn, rate = SR) {
  for (let i = 0; i < x.length; i++) x[i] *= fn(i / rate);
  return x;
}
/** Add y into x, starting `at` seconds in. */
function add(x, y, gain = 1, at = 0, rate = SR) {
  const o = Math.round(at * rate);
  const n = Math.min(y.length, x.length - o);
  for (let i = Math.max(0, -o); i < n; i++) x[i + o] += y[i] * gain;
  return x;
}
/** Standard second-order filter, in place. type: lp hp bp pk hs ls */
function filt(x, type, f, q = 0.707, db = 0, rate = SR) {
  const w = (TAU * Math.min(f, rate * 0.47)) / rate, c = Math.cos(w), s = Math.sin(w);
  const al = s / (2 * q), A = 10 ** (db / 40), sq = 2 * Math.sqrt(A) * al;
  let b0, b1, b2, a0, a1, a2;
  if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = (1 + c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'pk') { b0 = 1 + al * A; b1 = a1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
  else if (type === 'hs') {
    b0 = A * (A + 1 + (A - 1) * c + sq); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - sq);
    a0 = A + 1 - (A - 1) * c + sq; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - sq;
  } else {
    b0 = A * (A + 1 - (A - 1) * c + sq); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - sq);
    a0 = A + 1 + (A - 1) * c + sq; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - sq;
  }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y;
  }
  return x;
}
/** Swept filter (state variable). fFn(t) gives the cutoff. out: 'lp' | 'bp' | 'hp' */
function sweep(x, out, fFn, q = 1, rate = SR) {
  let s1 = 0, s2 = 0, g = 0, a1 = 0, a2 = 0, a3 = 0;
  const k = 1 / q;
  for (let i = 0; i < x.length; i++) {
    if ((i & 15) === 0) {
      g = Math.tan((Math.PI * clamp(fFn(i / rate), 20, rate * 0.45)) / rate);
      a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
    }
    const v3 = x[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
    s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
    x[i] = out === 'lp' ? v2 : out === 'bp' ? v1 * k : x[i] - k * v1 - v2;
  }
  return x;
}
function drive(x, k) {
  const n = Math.tanh(k);
  for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / n;
  return x;
}
function norm(x, peak = 0.9) {
  let m = 0;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
  if (m > 0) { const g = peak / m; for (let i = 0; i < x.length; i++) x[i] *= g; }
  return x;
}
/** Early-sampler character: a lower sample rate held between samples, and coarse levels. */
function grit(x, rate = 26000, bits = 12) {
  const step = rate / SR, lv = 2 ** (bits - 1);
  let ph = 1, h = 0;
  for (let i = 0; i < x.length; i++) {
    ph += step;
    if (ph >= 1) { ph -= 1; h = Math.round(x[i] * lv) / lv; }
    x[i] = h;
  }
  return x;
}
/** No clicks at the ends, no DC. */
function tidy(x, a = 0.0004, r = 0.012, rate = SR) {
  filt(x, 'hp', 24, 0.707, 0, rate);
  const na = Math.max(1, Math.round(a * rate)), nr = Math.min(x.length, Math.round(r * rate));
  for (let i = 0; i < na && i < x.length; i++) x[i] *= i / na;
  for (let i = 0; i < nr; i++) x[x.length - 1 - i] *= i / nr;
  return x;
}
/** A small concrete room: four combs and two allpasses, mixed under the dry sound. */
function room(x, { mix = 0.25, time = 0.35, tail = 0.4, size = 1, tone = 3500 } = {}) {
  const n = x.length + Math.round(tail * SR), wet = new Float32Array(n);
  for (const d0 of [1117, 1327, 1559, 1801]) {
    const d = Math.round(d0 * size), fb = 10 ** ((-3 * d) / SR / time), l = new Float32Array(d);
    let p = 0, lp = 0;
    for (let i = 0; i < n; i++) {
      const o = l[p]; lp += (o - lp) * 0.55;
      l[p] = (i < x.length ? x[i] : 0) + lp * fb;
      wet[i] += o; if (++p === d) p = 0;
    }
  }
  for (const d0 of [241, 83]) {
    const d = Math.round(d0 * size), l = new Float32Array(d);
    let p = 0;
    for (let i = 0; i < n; i++) { const o = l[p], v = wet[i] + o * 0.6; l[p] = v; wet[i] = o - v * 0.6; if (++p === d) p = 0; }
  }
  filt(wet, 'lp', tone); filt(wet, 'hp', 180);
  for (let i = 0; i < n; i++) wet[i] = wet[i] * mix + (i < x.length ? x[i] : 0);
  return wet;
}
/** Sine whose pitch falls from f0 to f1 (time constant tau). */
function drop(sec, f0, f1, tau, ph0 = 0) {
  let ph = ph0;
  return gen(sec, (t) => { ph += (TAU * (f1 + (f0 - f1) * Math.exp(-t / tau))) / SR; return Math.sin(ph); });
}
/** Band-limited-enough sawtooth following fFn(t). */
function saw(sec, fFn, rate = SR, ph = 0) {
  const x = make(sec, rate);
  for (let i = 0; i < x.length; i++) {
    const d = fFn(i / rate) / rate;
    ph += d; if (ph >= 1) ph -= 1;
    let v = 2 * ph - 1;
    if (ph < d) { const u = ph / d; v -= u + u - u * u - 1; }
    else if (ph > 1 - d) { const u = (ph - 1) / d; v -= u * u + u + u + 1; }
    x[i] = v;
  }
  return x;
}
const pluck = (a, d) => (t) => (t < a ? t / a : Math.exp(-(t - a) / d));
const bump = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
/** Buzz through mouth-shaped resonances. Used for speech blips, grunts and the crowd. */
const VOWEL = {
  ah: [[720, 6, 1], [1180, 9, 0.6], [2500, 11, 0.2]],
  oh: [[460, 6, 1], [820, 9, 0.5], [2450, 11, 0.1]],
  eh: [[540, 6, 1], [1780, 11, 0.5], [2500, 12, 0.25]],
  oo: [[330, 5, 1], [760, 8, 0.35], [2300, 11, 0.05]],
  uh: [[600, 6, 1], [1090, 9, 0.5], [2400, 11, 0.15]],
};
function voice(sec, fFn, vowel, breath, rng, rate = SR, form = 1) {
  const src = saw(sec, fFn, rate, rng());
  for (let i = 0; i < src.length; i++) src[i] += (rng() * 2 - 1) * breath;
  filt(src, 'lp', 2600, 0.6, 0, rate);
  const out = new Float32Array(src.length);
  for (const [f, q, g] of VOWEL[vowel]) add(out, filt(src.slice(), 'bp', f * form, q, 0, rate), g, 0, rate);
  return out;
}

// ---------------------------------------------------------------------------------------------------
// The crate: instruments. Each builder is a generator (yield = a safe place to pause) returning a list of
// takes, or a map keyed by midi note for pitched instruments.
// ---------------------------------------------------------------------------------------------------
function kick(rng, { f0, f1, tau, len, click, drv }) {
  const body = drop(len, f0, f1, tau);
  const e = (t) => (t < 0.03 ? 1 : Math.exp(-(t - 0.03) / (len * 0.27)));
  shape(body, e);
  // a second, quieter octave so the note still speaks on small laptop speakers
  add(body, shape(drop(len * 0.7, f0 * 2, f1 * 2, tau), (t) => Math.exp(-t / 0.055)), 0.42);
  drive(body, drv);
  const c = filt(filt(noise(0.012, rng), 'lp', 4200), 'hp', 700);
  shape(c, (t) => Math.exp(-t / 0.0028));
  add(body, norm(c, 1), click);
  add(body, shape(filt(noise(0.05, rng), 'bp', 380, 1.2), (t) => Math.exp(-t / 0.012)), click * 0.5); // the beater's skin
  return tidy(grit(norm(body, 0.95), 26000, 12), 0.0002, 0.03);
}
function snare(rng, { f, len, hiss, crack, drv, rm, body = 1 }) {
  const x = make(0.42);
  add(x, shape(drop(0.2, f * 1.55, f, 0.012), pluck(0.0006, 0.04)), 0.7 * body);
  add(x, shape(drop(0.14, f * 2.6, f * 1.78, 0.008), pluck(0.0005, 0.026)), 0.42 * body);
  const wires = filt(filt(noise(len * 3.2, rng), 'hp', 1100), 'lp', 8200, 0.6);
  filt(wires, 'pk', 2100, 1.1, 4);
  shape(wires, (t) => 0.75 * Math.exp(-t / 0.018) + 0.45 * Math.exp(-t / (len * 0.62)));
  add(x, norm(wires, 1), hiss);
  const snap = shape(filt(noise(0.02, rng), 'bp', 2600, 0.8), (t) => Math.exp(-t / 0.004));
  add(x, norm(snap, 1), crack);
  drive(norm(x, 1), drv);
  const y = room(x, { mix: rm, time: 0.3, tail: 0.12, size: 0.8, tone: 5200 });
  shape(y, (t) => (t < 0.24 ? 1 : Math.exp(-(t - 0.24) / 0.05))); // room is gated, sampler-style
  return tidy(grit(norm(y, 0.95), 28000, 12), 0.0002, 0.03);
}
function hat(rng, { len, tone = 1, dark = 9500 }) {
  const fs = [317, 451, 532, 668, 803, 919].map((f) => f * 5.9 * tone * (1 + (rng() - 0.5) * 0.01));
  const ph = fs.map(() => rng());
  const x = gen(len, () => {
    let s = 0;
    for (let k = 0; k < 6; k++) { ph[k] += fs[k] / SR; s += ph[k] % 1 < 0.5 ? 1 : -1; }
    return s / 6 + (rng() * 2 - 1) * 0.9;
  });
  filt(x, 'hp', 6200, 0.8); filt(x, 'lp', dark, 0.6);
  shape(x, (t) => Math.exp(-t / (len * 0.24)) * (1 + 1.6 * Math.exp(-t / 0.003)));
  return tidy(grit(norm(x, 0.8), 30000, 12), 0.0002, len * 0.2);
}

const CRATE = {
  // drums -------------------------------------------------------------------
  *kickH(r) { return [0, 1, 2].map((i) => kick(r, { f0: 178 + i * 5, f1: 57, tau: 0.019, len: 0.36, click: 0.3, drv: 1.7 })); },
  *kickF(r) { return [0, 1, 2].map((i) => kick(r, { f0: 235 + i * 8, f1: 62, tau: 0.017, len: 0.3, click: 0.6, drv: 2.7 })); },
  *snareH(r) { const o = []; for (let i = 0; i < 4; i++) { o.push(snare(r, { f: 186 + i * 1.5, len: 0.15, hiss: 0.62, crack: 0.55, drv: 1.7, rm: 0.2 })); yield; } return o; },
  *snareF(r) { const o = []; for (let i = 0; i < 4; i++) { o.push(snare(r, { f: 204 + i * 2, len: 0.17, hiss: 0.72, crack: 0.85, drv: 2.6, rm: 0.26 })); yield; } return o; },
  *ghost(r) { const o = []; for (let i = 0; i < 4; i++) { o.push(filt(snare(r, { f: 196 + i * 4, len: 0.07, hiss: 0.6, crack: 0.2, drv: 1.2, rm: 0.1, body: 0.6 }), 'lp', 4300)); yield; } return o; },
  *rim(r) {
    return [0, 1].map((i) => {
      const x = shape(gen(0.16, (t) => Math.sin(TAU * (1690 + i * 25) * t) + 0.7 * Math.sin(TAU * 815 * t) + 0.5 * Math.sin(TAU * 412 * t)), pluck(0.0004, 0.012));
      add(x, shape(noise(0.01, r), (t) => Math.exp(-t / 0.002)), 0.6);
      return tidy(grit(norm(room(x, { mix: 0.3, time: 0.3, tail: 0.15 }), 0.8), 26000, 12));
    });
  },
  *hatC(r) { return [0, 1, 2, 3, 4].map((i) => hat(r, { len: 0.075 + i * 0.006, tone: 1 + i * 0.012 })); },
  *hatO(r) { return [0, 1].map((i) => hat(r, { len: 0.42, tone: 0.98 + i * 0.02 })); },
  *shaker(r) {
    return [0, 1, 2].map(() => tidy(grit(norm(shape(filt(filt(noise(0.09, r), 'bp', 6200, 0.9), 'hp', 3500), (t) => bump(t, 0.022, 0.017) + 0.25 * Math.exp(-t / 0.03)), 0.7), 26000, 12)));
  },
  *tamb(r) {
    return [0, 1].map(() => {
      const x = make(0.26), fs = [5310, 6240, 7150, 8060];
      for (let k = 0; k < 5; k++) add(x, shape(gen(0.2, (t) => fs.reduce((s, f) => s + Math.sin(TAU * f * (1 + k * 0.013) * t + k), 0) * 0.2 + (r() - 0.5)), pluck(0.0006, 0.03)), 0.6, k * 0.009 * r() * 2);
      return tidy(grit(norm(filt(x, 'hp', 4200), 0.7), 26000, 12));
    });
  },
  *clap(r) {
    return [0, 1].map(() => {
      const x = make(0.3);
      for (const [at, g] of [[0, 0.7], [0.009 + r() * 0.002, 0.8], [0.019 + r() * 0.003, 1]]) add(x, shape(noise(0.12, r), pluck(0.0004, at > 0.015 ? 0.035 : 0.005)), g, at);
      filt(x, 'bp', 1500, 0.8);
      return tidy(grit(norm(room(x, { mix: 0.3, time: 0.35, tail: 0.1 }), 0.8), 26000, 12));
    });
  },
  *tom(r) {
    return [92, 74].map((f) => {
      const x = shape(drop(0.5, f * 1.7, f, 0.03), pluck(0.001, 0.13));
      add(x, shape(filt(noise(0.1, r), 'bp', 700, 1), (t) => Math.exp(-t / 0.015)), 0.7);
      return tidy(grit(norm(room(drive(x, 1.8), { mix: 0.25, time: 0.5, tail: 0.2 }), 0.9), 26000, 12));
    });
  },
  *crash(r) {
    const x = hat(r, { len: 1.9, tone: 0.72, dark: 8000 });
    add(x, shape(filt(noise(1.9, r), 'hp', 3200), (t) => Math.exp(-t / 0.4)), 0.35);
    return [tidy(norm(x, 0.7))];
  },
  // pitched -----------------------------------------------------------------
  *bass(r) { // plucked upright: harmonics that die at their own speed, a finger thump, a little growl
    const map = {};
    for (const m of [29, 33, 37, 41, 45, 49]) {
      const f = hz(m), H = [1, 0.62, 0.42, 0.2, 0.15, 0.09, 0.06, 0.035, 0.02];
      const x = gen(1.9, (t) => {
        let s = 0;
        const bend = 1 + 0.012 * Math.exp(-t / 0.03);
        for (let k = 0; k < H.length; k++) {
          const n = k + 1, swell = k > 1 && k < 6 ? 1 + 0.9 * bump(t, 0.11 + k * 0.02, 0.09) : 1;
          s += H[k] * swell * Math.exp(-t * (0.95 + n * 1.15)) * Math.sin(TAU * f * n * (1 + 0.00012 * n * n) * bend * t + k * 0.7);
        }
        return s;
      });
      shape(x, (t) => Math.min(1, t / 0.005));
      const th = shape(filt(filt(noise(0.05, r), 'lp', 900), 'hp', 120), (t) => Math.exp(-t / 0.011));
      add(x, norm(th, 1), 0.3);
      drive(norm(x, 1), 1.5);
      map[m] = tidy(grit(norm(filt(x, 'lp', 2100), 0.9), 26000, 12), 0.001, 0.2);
      yield;
    }
    return map;
  },
  *keys() { // electric piano: tine and bar as two small FM pairs, struck softly
    const map = {};
    for (const m of [48, 52, 56, 60, 64, 68, 72, 76, 80]) {
      const f = hz(m), d = 1.25 * 2 ** ((60 - m) / 26);
      const x = gen(2.6, (t) => {
        const w = TAU * f * t, i1 = 0.95 * Math.exp(-t / 0.42) + 0.22;
        const bar = Math.sin(w + i1 * Math.sin(w + 0.3)) * Math.exp(-t / d);
        const sub = 0.18 * Math.sin(w * 0.9993) * Math.exp(-t / (d * 1.4));
        const tine = 0.14 * Math.sin(w * 7.02 + 0.5 * Math.sin(w * 1.01)) * Math.exp(-t / 0.055);
        return (bar + sub + tine) * Math.min(1, t / 0.0025);
      });
      map[m] = tidy(grit(norm(drive(x, 1.15), 0.85), 30000, 12), 0.0005, 0.3);
      yield;
    }
    return map;
  },
  *piano(r) { // a tired upright for the fight: stiff strings, two of them slightly apart, felt gone hard
    const map = {};
    for (const m of [47, 52, 57, 62, 67, 72, 77]) {
      yield;
      const f = hz(m), N = Math.min(9, Math.floor(7000 / f));
      const x = gen(1.5, (t) => {
        let s = 0;
        for (let n = 1; n <= N; n++) {
          const fn = f * n * Math.sqrt(1 + 0.0005 * n * n), a = (n === 2 ? 0.85 : 1) / n ** 1.05;
          s += a * Math.exp(-t * (1.8 + n * 0.9)) * (Math.sin(TAU * fn * t) + 0.7 * Math.sin(TAU * fn * 1.0028 * t + 1));
        }
        return s;
      });
      add(x, norm(shape(filt(noise(0.03, r), 'bp', 1300, 0.8), (t) => Math.exp(-t / 0.006)), 1), 0.7);
      map[m] = tidy(grit(norm(drive(norm(x, 1), 1.9), 0.85), 24000, 11), 0.0005, 0.25);
      yield;
    }
    return map;
  },
  *horn(r) { // brass with a mute in: bright partials squeezed through a narrow nose
    const map = {};
    for (const m of [59, 63, 67, 71, 75, 79]) {
      const f = hz(m), x = make(1.5);
      for (const det of [-0.0025, 0.002]) {
        const o = r() * 6;
        add(x, saw(1.5, (t) => f * (1 + det - 0.035 * Math.exp(-t / 0.022) + 0.0045 * Math.sin(TAU * 5.1 * t + o) * clamp((t - 0.25) * 3, 0, 1)), SR, r()), 0.5);
      }
      sweep(x, 'lp', (t) => f * 1.4 + 3300 * (0.55 + 0.45 * Math.exp(-t / 0.12)) * Math.min(1, t / 0.022), 0.8);
      const nose = filt(x.slice(), 'bp', 1450, 1.5);
      add(nose, filt(x.slice(), 'bp', 2700, 3), 0.35);
      const y = add(shape(x, () => 0.3), nose, 1.1);
      add(y, filt(noise(1.5, r), 'bp', 1900, 1), 0.035);
      shape(y, (t) => Math.min(1, t / 0.014) * (0.72 + 0.28 * Math.exp(-t / 0.07)) * (t > 1.1 ? Math.exp(-(t - 1.1) / 0.1) : 1));
      map[m] = tidy(grit(norm(drive(norm(y, 1), 1.4), 0.85), 26000, 12), 0.001, 0.05);
      yield;
    }
    return map;
  },
  *strings(r) { // nervous high strings, bow shaking
    const map = {};
    for (const m of [67, 72]) {
      const f = hz(m), x = make(5.4);
      for (let k = 0; k < 5; k++) {
        const det = (k - 2) * 0.0021, v = 4.6 + r(), o = r() * 6;
        add(x, saw(5.4, (t) => f * (1 + det + 0.003 * Math.sin(TAU * v * t + o)), SR, r()), 0.2);
        yield;
      }
      filt(x, 'lp', 2900, 0.6); filt(x, 'hp', 420); filt(x, 'pk', 1100, 1.2, 3);
      let j = 1, tgt = 1; const step = Math.round(SR / 12.8); // one bow shake per swung 16th or so
      for (let i = 0; i < x.length; i++) { if (i % step === 0) tgt = 0.45 + 0.55 * r(); j += (tgt - j) * 0.002; x[i] *= j; }
      shape(x, (t) => Math.min(1, t / 0.5) * Math.min(1, (5.4 - t) / 0.35));
      map[m] = tidy(norm(x, 0.7));
      yield;
    }
    return map;
  },
  // the DJ --------------------------------------------------------------------
  *scratch(r) { // a made-up "record" (a nasal shout into a horn note) moved back and forth by hand
    const rec = voice(0.7, (t) => 215 - 40 * t, 'eh', 0.5, r);
    norm(rec, 0.8);
    add(rec, norm(shape(filt(noise(0.7, r), 'bp', 2400, 1.1), (t) => 1.1 * Math.exp(-t / 0.05) + 0.25), 0.8), 0.75);
    norm(rec, 1);
    const play = (sec, pos, gate) => {
      let last = pos(0);
      const x = gen(sec, (t) => {
        const p = pos(t), v = Math.abs(p - last) * SR; last = p;
        const i = clamp(p, 0, 0.695) * SR, k = Math.floor(i), fr = i - k;
        return (rec[k] * (1 - fr) + rec[k + 1] * fr) * Math.min(1, v * 0.9) * gate(t);
      });
      return tidy(grit(norm(filt(filt(x, 'hp', 350), 'lp', 5200), 0.8), 26000, 11), 0.001, 0.02);
    };
    const S = 60 / 88 / 4, smooth = (u) => u * u * (3 - 2 * u);
    const tri = (t, p) => { const u = (t / p) % 1; return u < 0.5 ? smooth(u * 2) : smooth(2 - u * 2); };
    yield;
    return [
      play(S * 4, (t) => 0.02 + 0.2 * tri(t, S * 2), (t) => (t > S * 3.8 ? 0 : 1)),                       // wicky wicky
      play(S * 4, (t) => 0.01 + 0.26 * tri(t, S * 1.333), (t) => (((t / (S * 1.333)) % 1) < 0.62 ? 1 : 0.02)), // chirps
      play(S * 3, (t) => 0.02 + 0.5 * smooth(clamp(t / (S * 3), 0, 1)), (t) => (((t / (S * 0.5)) % 1) < 0.55 ? 1 : 0)), // chopped with the fader
      play(S * 2, (t) => 0.02 + 0.34 * Math.sin(Math.PI * clamp(t / (S * 2), 0, 1)) ** 1.4, () => 1),        // one long push and pull
    ];
  },
  *gym(r) { // the shared room, as an impulse response
    const ir = [0, 1].map(() => {
      const x = noise(0.95, r); filt(x, 'lp', 3600, 0.5); filt(x, 'hp', 260);
      shape(x, (t) => (t < 0.011 ? 0 : 1) * Math.exp(-t / 0.17));
      for (const t of [0.013, 0.021, 0.034, 0.047]) x[Math.round((t + r() * 0.004) * SR)] += 1.4;
      return x;
    });
    ir.stereo = true;
    return ir;
  },
  *crackle(r) { // 7.3 s of worn vinyl; the length never lines up with a bar
    const L = 7.3, out = [];
    for (let ch = 0; ch < 2; ch++) {
      const x = make(L), h = noise(L + 0.3, r);
      let p = 0; for (let i = 0; i < h.length; i++) { p += (h[i] - p) * 0.09; h[i] = p * 0.9 + h[i] * 0.1; }
      const f = Math.round(0.3 * SR);
      for (let i = 0; i < x.length; i++) x[i] = i < f ? h[i] * Math.sqrt(i / f) + h[x.length + i] * Math.sqrt(1 - i / f) : h[i];
      shape(x, () => 0.045);
      const pops = (n, amp) => {
        for (let k = 0; k < n; k++) {
          const at = 0.02 + r() * (L - 0.1), a = amp * (0.25 + r() ** 3), w = 0.00012 + r() * 0.0004, ring = 1500 + r() * 2600;
          const o = Math.round(at * SR);
          for (let i = 0; i < 260; i++) x[o + i] += a * Math.exp(-i / SR / w) * Math.cos((TAU * ring * i) / SR);
        }
      };
      pops(150, 0.2); pops(16, 0.8);
      out.push(filt(filt(x, 'hp', 220), 'lp', 7000));
      yield;
    }
    out.stereo = true;
    return out;
  },
  // for the other rooms: made after everything above, or at once when a room asks for its tune ---------------
  *boom(r) { // the long kick of an eighties drum machine: nearly a pure tone (A, 55 Hz) that rings
    return [0, 1].map((i) => {
      const x = shape(drop(1.05, 190 + i * 6, 55, 0.016), (t) => (t < 0.05 ? 1 : Math.exp(-(t - 0.05) / 0.3)));
      add(x, shape(drop(0.4, 380, 110, 0.016), (t) => Math.exp(-t / 0.1)), 0.35); // the octave small speakers can play
      drive(x, 1.9); add(x, hiss(r, 0.012, 2600, 0.8, 0.002), 0.25);
      return tidy(grit(norm(x, 0.95), 26000, 12), 0.0002, 0.15);
    });
  },
  *snareB(r) { // a plate the size of a car park, slammed shut
    const o = [];
    for (let i = 0; i < 2; i++) {
      const dry = snare(r, { f: 172 + i * 3, len: 0.2, hiss: 0.7, crack: 0.6, drv: 2, rm: 0.1 }); yield;
      const y = room(dry, { mix: 0.75, time: 1.3, tail: 0.25, size: 1.5, tone: 4200 });
      shape(y, (t) => (t < 0.34 ? 1 : Math.exp(-(t - 0.34) / 0.03)));
      o.push(tidy(grit(norm(y, 0.95), 26000, 12), 0.0002, 0.03)); yield;
    }
    return o;
  },
  *cow() { return [tidy(grit(norm(filt(shape(gen(0.32, (t) => Math.sign(Math.sin(TAU * 547 * t)) + Math.sign(Math.sin(TAU * 811 * t))), pluck(0.0006, 0.06)), 'bp', 1050, 1.1), 0.7), 26000, 12))]; },
  *brush(r) { // take 0 is wire swept round the skin, takes 1 to 3 a tap
    const st = shape(filt(filt(noise(0.62, r), 'bp', 2600, 0.5), 'hp', 700), (t) => bump(t, 0.2, 0.13) + 0.55 * bump(t, 0.42, 0.1)), o = [tidy(norm(st, 0.7), 0.004, 0.08)];
    for (let i = 0; i < 3; i++) {
      const x = shape(filt(filt(noise(0.26, r), 'hp', 900), 'lp', 5600), (t) => bump(t, 0.004, 0.005) + 0.4 * Math.exp(-t / 0.05));
      add(x, shape(drop(0.14, 260, 190 + i * 4, 0.01), pluck(0.002, 0.03)), 0.5); o.push(tidy(grit(norm(x, 0.8), 28000, 12)));
    }
    return o;
  },
  *ride(r) {
    const x = hat(r, { len: 1.3, tone: 0.6, dark: 6500 }); shape(x, () => 0.35);
    add(x, shape(gen(1.2, (t) => Math.sin(TAU * 3120 * t) + 0.7 * Math.sin(TAU * 4290 * t + 1) + 0.4 * Math.sin(TAU * 2270 * t)), pluck(0.0005, 0.09)), 0.16);
    return [tidy(norm(x, 0.6), 0.0004, 0.3)];
  },
  *sub() { // a sine with just enough second and third harmonic to be followed on a laptop
    const map = {};
    for (const m of [31, 37, 43]) {
      const f = hz(m);
      map[m] = tidy(norm(shape(gen(2.6, (t) => Math.tanh(1.5 * Math.sin(TAU * f * t)) + 0.3 * Math.sin(TAU * 2 * f * t) + 0.12 * Math.sin(TAU * 3 * f * t)), (t) => Math.min(1, t / 0.006) * Math.exp(-t / 1.6)), 0.85), 0.001, 0.2); yield;
    }
    return map;
  },
  *dusty(r) { // two tired oscillators through a closed filter, on worn tape
    const map = {};
    for (const m of [52, 58, 64, 70, 76]) {
      const f = hz(m), x = make(3.4);
      for (const d of [-0.004, 0.0035]) { const o = r() * 6; add(x, saw(3.4, (t) => f * (1 + d + 0.0025 * Math.sin(TAU * 0.7 * t + o) + 0.0012 * Math.sin(TAU * 5.3 * t + o)), SR, r()), 0.5); yield; }
      sweep(x, 'lp', (t) => 500 + f * 1.2 + 1500 * Math.exp(-t / 0.35), 0.9);
      map[m] = tidy(grit(norm(shape(x, (t) => Math.min(1, t / 0.018) * (0.7 + 0.3 * Math.exp(-t / 0.3))), 0.75), 22000, 11), 0.001, 0.2); yield;
    }
    return map;
  },
  *glock() {
    const map = {};
    for (const m of [74, 80, 86, 92]) {
      const f = hz(m), d = 0.5 * 2 ** ((80 - m) / 24);
      map[m] = tidy(grit(norm(gen(1.6, (t) => Math.min(1, t / 0.0008) * (Math.sin(TAU * f * t) * Math.exp(-t / d) + 0.3 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t / 0.09) + 0.12 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t / 0.03))), 0.7), 30000, 12), 0.0004, 0.2); yield;
    }
    return map;
  },
  *pizz(r) { // a small string section, plucked
    const map = {};
    for (const m of [50, 56, 62, 68, 74, 80]) {
      const f = hz(m), N = Math.min(10, Math.floor(6500 / f));
      const x = gen(0.8, (t) => { let s = 0; for (let n = 1; n <= N; n++) s += (Math.sin(n * 0.75) / n) * Math.exp(-t * (5.5 + n * 5)) * (Math.sin(TAU * f * n * t) + 0.6 * Math.sin(TAU * f * n * 1.004 * t + n)); return s * Math.min(1, t / 0.0025); });
      add(x, hiss(r, 0.03, 1100, 0.9, 0.006), 0.18); map[m] = tidy(grit(norm(room(x, { mix: 0.16, time: 0.5, tail: 0.1 }), 0.8), 28000, 12), 0.0004, 0.1); yield;
    }
    return map;
  },
  *clav(r) { // a struck string heard near its end: hollow, wiry, gone at once
    const map = {};
    for (const m of [46, 52, 58, 64, 70]) {
      const f = hz(m), N = Math.min(18, Math.floor(6000 / f));
      const x = gen(1.1, (t) => { let s = 0; for (let n = 1; n <= N; n++) s += (Math.sin(n * Math.PI * 0.13) / n ** 0.6) * Math.exp(-t * (2.6 + n * 0.75)) * Math.sin(TAU * f * n * (1 + 0.00025 * n * n) * t); return s * Math.min(1, t / 0.0012); });
      sweep(x, 'lp', (t) => 1300 + 3200 * Math.exp(-t / 0.09), 1.6); add(x, hiss(r, 0.012, 2200, 1, 0.002), 0.1);
      map[m] = tidy(grit(norm(drive(norm(x, 1), 1.5), 0.8), 26000, 11), 0.0004, 0.1); yield;
    }
    return map;
  },
  *felt(r) { // an upright with felt between hammer and string
    const map = {};
    for (const m of [48, 54, 60, 66, 72, 78, 84]) {
      const f = hz(m), N = Math.min(7, Math.floor(4200 / f)), d = 2 ** ((m - 60) / 30);
      const x = gen(2.8, (t) => { let s = 0; for (let n = 1; n <= N; n++) s += (1 / n ** 1.75) * Math.exp(-t * d * (0.9 + n * 0.7)) * (Math.sin(TAU * f * n * (1 + 0.0002 * n * n) * t) + 0.5 * Math.sin(TAU * f * n * 1.0015 * t + 1)); return s * Math.min(1, t / 0.005); });
      add(x, hiss(r, 0.06, 420, 0.8, 0.014, 0.003), 0.14); map[m] = tidy(grit(norm(x, 0.85), 24000, 12), 0.001, 0.3); yield;
    }
    return map;
  },
  *lead8() { // one quarter-width pulse, the voice of a cheap console; vibrato arrives late
    const map = {};
    for (const m of [62, 68, 74, 80, 86]) {
      const f = hz(m), fn = (t) => f * (1 + 0.006 * Math.sin(TAU * 5.6 * t) * clamp((t - 0.18) * 5, 0, 1)), x = saw(1.5, fn);
      add(x, saw(1.5, fn, SR, 0.25), -1); // a saw minus a later saw is a pulse
      map[m] = tidy(grit(norm(filt(shape(x, (t) => 0.6 + 0.4 * Math.exp(-t / 0.12)), 'lp', 5200, 0.6), 0.7), 26000, 7), 0.0006, 0.02); yield;
    }
    return map;
  },
  *tri8() { // stepped triangle, sixteen levels
    const map = {};
    for (const m of [31, 37, 43, 49]) {
      const f = hz(m); map[m] = tidy(norm(filt(gen(1.6, (t) => Math.round((4 * Math.abs(((f * t + 0.25) % 1) - 0.5) - 1) * 7.5) / 7.5), 'lp', 3800), 0.85), 0.001, 0.03); yield;
    }
    return map;
  },
  *vibes() {
    const map = {};
    for (const m of [62, 68, 74, 80, 86]) {
      const f = hz(m), d = 1.1 * 2 ** ((70 - m) / 24);
      map[m] = tidy(grit(norm(gen(2.4, (t) => Math.min(1, t / 0.0015) * (1 - 0.22 * (0.5 + 0.5 * Math.sin(TAU * 4.6 * t))) * (Math.sin(TAU * f * t) * Math.exp(-t / d) + 0.2 * Math.sin(TAU * f * 3.98 * t) * Math.exp(-t / 0.12) + 0.06 * Math.sin(TAU * f * 9.9 * t) * Math.exp(-t / 0.02))), 0.75), 30000, 12), 0.0006, 0.3); yield;
    }
    return map;
  },
  *brass(r) { // two low trombones and somebody's bad news
    const map = {};
    for (const m of [37, 43, 49, 55, 61]) {
      const f = hz(m), x = make(1.7);
      for (const d of [-0.003, 0.0028]) add(x, saw(1.7, (t) => f * (1 + d - 0.03 * Math.exp(-t / 0.03)), SR, r()), 0.5);
      yield;
      sweep(x, 'lp', (t) => f * 1.5 + 2300 * (0.4 + 0.6 * Math.exp(-t / 0.16)) * Math.min(1, t / 0.035), 0.9);
      filt(x, 'pk', 620, 1.1, 4); shape(x, (t) => Math.min(1, t / 0.018) * (0.7 + 0.3 * Math.exp(-t / 0.1)));
      map[m] = tidy(grit(norm(drive(norm(x, 1), 1.7), 0.85), 26000, 12), 0.001, 0.08); yield;
    }
    return map;
  },
  *organ() { // drawbars: octave below, note, fifth, octaves above, with a slow rotor
    const map = {}, BAR = [[0.5, 0.5], [1, 1], [1.5, 0.28], [2, 0.5], [3, 0.16], [4, 0.14]];
    for (const m of [50, 56, 62, 68, 74]) {
      const f = hz(m);
      const x = gen(2.6, (t) => { const w = TAU * f * (t + 0.00018 * Math.sin(TAU * 5.8 * t)); let s = 0; for (const [k, a] of BAR) s += a * Math.sin(w * k); return s * (0.88 + 0.12 * Math.sin(TAU * 5.8 * t + 1)); });
      map[m] = tidy(grit(norm(drive(norm(x, 1), 1.6), 0.75), 26000, 12), 0.003, 0.1); yield;
    }
    return map;
  },
  *flute(r) {
    const map = {};
    for (const m of [66, 72, 78, 84]) {
      const f = hz(m); let ph = 0;
      const x = gen(2.4, (t) => { ph += (TAU * f * (1 - 0.02 * Math.exp(-t / 0.03) + 0.005 * Math.sin(TAU * 4.9 * t) * clamp((t - 0.2) * 3, 0, 1))) / SR; return Math.sin(ph) + 0.22 * Math.sin(2 * ph) + 0.07 * Math.sin(3 * ph); });
      const br = filt(noise(2.4, r), 'bp', Math.min(4200, f * 2.4), 1.2); shape(br, (t) => 0.5 + 1.6 * Math.exp(-t / 0.04)); add(x, br, 0.16);
      map[m] = tidy(grit(norm(shape(x, (t) => Math.min(1, t / 0.03)), 0.75), 28000, 12), 0.002, 0.1); yield;
    }
    return map;
  },
  // four more places. Soft and dark on purpose; the pitched ones are made at half rate, which is all they need ----------
  *velvet() { // an organ with the lid down: low drawbars, no bite, the rotor barely turning
    const map = {}, rate = SR / 2, BAR = [[0.5, 0.42], [1, 1], [1.5, 0.12], [2, 0.3], [3, 0.07], [4, 0.03]];
    for (const m of [50, 56, 62, 68, 74]) {
      const f = hz(m), x = gen(4.4, (t) => { const w = TAU * f * (t + 0.00022 * Math.sin(TAU * 0.8 * t)); let s = 0; for (const [k, a] of BAR) s += a * Math.sin(w * k + k); return s * Math.min(1, t / 0.035) * (0.93 + 0.07 * Math.sin(TAU * 0.8 * t + 1)); }, rate);
      yield; map[m] = tidy(norm(x, 0.75), 0.003, 0.15, rate); map[m].rate = rate; yield;
    }
    return map;
  },
  *pulse() { // one note of a sleeping machine: a saw behind a filter that shuts at once
    const map = {}, rate = SR / 2;
    for (const m of [45, 50, 55]) {
      const f = hz(m), x = add(saw(0.6, () => f, rate), saw(0.6, () => f * 1.004, rate, 0.4), 0.7, 0, rate);
      sweep(x, 'lp', (t) => 260 + 620 * Math.exp(-t / 0.06), 1.1, rate); shape(x, (t) => Math.min(1, t / 0.004) * Math.exp(-t / 0.2), rate);
      map[m] = tidy(norm(x, 0.8), 0.001, 0.1, rate); map[m].rate = rate; yield;
    }
    return map;
  },
  *relay(r) { // the ticker: a small switch closing in a box
    return [1480, 1620, 1390].map((f) => {
      const x = shape(gen(0.06, (t) => Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 1.87 * t)), pluck(0.0004, 0.005));
      add(x, hiss(r, 0.012, 2500, 0.8, 0.002), 0.45); return tidy(grit(norm(filt(x, 'lp', 5000), 0.7), 26000, 12));
    });
  },
  *chalk(r) { // takes 0 to 2 a tap on slate, take 3 a short stroke
    const o = [0, 1, 2].map((i) => {
      const x = shape(gen(0.09, (t) => Math.sin(TAU * (980 + i * 70) * t) + 0.5 * Math.sin(TAU * (2210 + i * 90) * t)), pluck(0.0004, 0.007));
      add(x, thump(0.06, 330, 240, 0.006, 0.012), 0.6); add(x, hiss(r, 0.02, 2400, 0.7, 0.003), 0.6); return tidy(grit(norm(filt(x, 'lp', 5200), 0.8), 26000, 12));
    });
    const y = filt(filt(noise(0.17, r), 'bp', 1900, 0.8), 'lp', 4200); let e = 0, tg = 0;
    for (let i = 0; i < y.length; i++) { if (i % 160 === 0) tg = 0.3 + 0.7 * r(); e += (tg - e) * 0.03; y[i] *= e; }
    o.push(tidy(norm(shape(y, (t) => bump(t, 0.07, 0.045)), 0.6), 0.004, 0.03)); return o;
  },
  *boiler(r) { // a loop: something large and warm behind the wall, breathing twice every nine seconds
    const L = 9.3, rate = SR / 2, f = Math.round(0.7 * rate), h = noise(L + 0.7, r, rate), g = h.slice();
    filt(h, 'lp', 120, 0.7, 0, rate); filt(h, 'hp', 48, 0.7, 0, rate); norm(h, 1); yield;
    filt(g, 'bp', 210, 1.2, 0, rate); add(h, norm(g, 1), 0.35, 0, rate); // the part small speakers can play
    const x = make(L, rate); for (let i = 0; i < x.length; i++) x[i] = i < f ? h[i] * Math.sqrt(i / f) + h[x.length + i] * Math.sqrt(1 - i / f) : h[i];
    shape(x, (t) => 0.75 + 0.2 * Math.sin((TAU * 2 * t) / L) + 0.05 * Math.sin((TAU * 41 * t) / L), rate);
    norm(x, 0.8); x.rate = rate; return [x];
  },
  // the trading pit of 1987, and the interview room ---------------------------------------------------
  *slab() { // synth bass: a fat pulse pushed flat against the rails, the filter snapping shut behind it
    const map = {}, rate = SR / 2;
    for (const m of [31, 37, 43, 49]) {
      const f = hz(m), x = add(saw(0.95, () => f, rate), saw(0.95, () => f, rate, 0.38), -0.9, 0, rate); yield;
      sweep(x, 'lp', (t) => 330 + 1500 * Math.exp(-t / 0.075), 1.3, rate); norm(x, 1);
      for (let i = 0; i < x.length; i++) x[i] = clamp(x[i] * 1.9, -0.8, 0.8) + 0.5 * Math.sin((TAU * f * i) / rate); // clipped, then its own first harmonic put back
      filt(x, 'lp', 2600, 0.6, 0, rate); filt(x, 'hp', 32, 0.7, 0, rate); shape(x, (t) => Math.min(1, t / 0.003) * (0.45 + 0.55 * Math.exp(-t / 0.16)), rate);
      map[m] = tidy(norm(x, 0.85), 0.001, 0.05, rate); map[m].rate = rate; yield;
    }
    return map;
  },
  *poly() { // a cheerful polysynth: two saws a hair apart, a quick bright mouth
    const map = {}, rate = SR / 2;
    for (const m of [53, 59, 65, 71, 77]) {
      const f = hz(m), x = add(saw(1.5, () => f * 0.9975, rate), saw(1.5, (t) => f * (1.0025 + 0.0012 * Math.sin(TAU * 5 * t)), rate, 0.3), 0.9, 0, rate); yield;
      sweep(x, 'lp', (t) => 700 + f * 1.5 + 3000 * Math.exp(-t / 0.12), 0.9, rate); shape(x, (t) => Math.min(1, t / 0.005) * (0.55 + 0.45 * Math.exp(-t / 0.18)), rate);
      map[m] = tidy(norm(x, 0.75), 0.001, 0.08, rate); map[m].rate = rate; yield;
    }
    return map;
  },
  *ringer() { // a phone bell that can hold a tune: one small gong, struck 21 times a second
    const map = {};
    for (const m of [74, 78, 82]) {
      const f = hz(m), x = gen(0.75, (t) => { const u = t % (1 / 21); return Math.min(1, u / 0.001) * (0.35 + 0.65 * Math.exp(-u / 0.02)) * (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 2 * t + 1) + 0.16 * Math.exp(-u / 0.008) * Math.sin(TAU * f * 2.76 * t)); });
      map[m] = tidy(grit(norm(shape(x, (t) => Math.min(1, t / 0.012)), 0.7), 30000, 12), 0.001, 0.08); yield;
    }
    return map;
  },
  // 1998 and the interview day -----------------------------------------------------------------------------
  *kickT(r) { return [0, 1].map((i) => kick(r, { f0: 172 + i * 5, f1: 55, tau: 0.026, len: 0.46, click: 0.34, drv: 2.1 })); }, // slow and heavy: the pitch takes its time coming down
  *reel(r) { // a string section off a worn tape: a few players, a rounded top, coarse levels, the reel a little out of true
    const map = {}, rate = SR / 2;
    for (const m of [48, 54, 60, 66, 72, 78]) {
      const f = hz(m), x = make(3.7, rate);
      for (const d of [-0.0042, 0.0004, 0.0038]) { const o = r() * 6, v = 4.7 + r() * 0.8; add(x, saw(3.7, (t) => f * (1 + d + 0.0022 * Math.sin(TAU * 0.6 * t + 1) + 0.0018 * Math.sin(TAU * v * t + o) * clamp((t - 0.2) * 3, 0, 1)), rate, r()), 0.4, 0, rate); yield; }
      add(x, filt(noise(3.7, r, rate), 'bp', 2100, 0.8, 0, rate), 0.05, 0, rate); // bow hair
      filt(x, 'lp', 1500 + f * 1.6, 0.6, 0, rate); filt(x, 'hp', 150, 0.7, 0, rate); filt(x, 'pk', 850, 1, 2.5, rate); yield;
      shape(x, (t) => Math.min(1, t / 0.028) * (0.8 + 0.2 * Math.min(1, t / 0.5)), rate);
      map[m] = tidy(grit(norm(x, 0.75), 34000, 10), 0.002, 0.25, rate); map[m].rate = rate; yield;
    }
    return map;
  },
  *box() { // a music box in a drawer: a steel tooth let go, a small knock from the wood, not quite steady
    const map = {}, rate = SR / 2;
    for (const m of [73, 78, 83, 88]) {
      const f = hz(m), d = 0.62 * 2 ** ((78 - m) / 26);
      const x = gen(1.9, (t) => { const w = TAU * f * (t + 0.00012 * Math.sin(TAU * 1.1 * t)); return Math.min(1, t / 0.0012) * (Math.sin(w) * Math.exp(-t / d) + 0.24 * Math.sin(w * 2.003) * Math.exp(-t / (d * 0.4)) + 0.2 * Math.sin(w * 5.42) * Math.exp(-t / 0.045)); }, rate);
      add(x, shape(gen(0.05, (t) => Math.sin(TAU * 410 * t), rate), (t) => Math.exp(-t / 0.008), rate), 0.22, 0, rate);
      map[m] = tidy(norm(x, 0.72), 0.0006, 0.25, rate); map[m].rate = rate; yield;
    }
    return map;
  },
  // January 2021 --------------------------------------------------------------------------------------------
  *blown(r) { // a small keyboard you play by breathing into it: thin brass reeds, a soft start, the pitch pulling up to meet the breath
    const map = {}, rate = SR / 2;
    for (const m of [66, 71, 76, 81]) {
      const f = hz(m), x = saw(2.6, (t) => f * (1 - 0.011 * Math.exp(-t / 0.045) + 0.0016 * Math.sin(TAU * 4.6 * t) * clamp((t - 0.35) * 2.5, 0, 1)), rate, 0.2); yield;
      add(x, saw(2.6, (t) => f * 1.0022 * (1 - 0.011 * Math.exp(-t / 0.045)), rate, 0.7), -0.55, 0, rate); // the second reed turned over, so the even harmonics thin out
      filt(x, 'lp', 900 + f * 1.5, 0.7, 0, rate); filt(x, 'pk', 1250, 1.2, 4, rate); filt(x, 'hp', 220, 0.7, 0, rate); norm(x, 1); yield;
      add(x, filt(noise(2.6, r, rate), 'bp', 1700, 0.7, 0, rate), 0.07, 0, rate);
      shape(x, (t) => Math.min(1, t / 0.04) * (0.86 + 0.14 * Math.exp(-t / 0.25)) * (1 - 0.07 * (0.5 + 0.5 * Math.sin(TAU * 4.6 * t)) * clamp((t - 0.35) * 2.5, 0, 1)), rate);
      map[m] = tidy(grit(norm(x, 0.75), 30000, 12), 0.003, 0.2, rate); map[m].rate = rate; yield;
    }
    return map;
  },
  *huff(r) { // somebody out of breath, in time: takes 0 and 1 in, 2 and 3 out
    return [0, 1, 2, 3].map((i) => { const x = noise(0.15, r), out = i > 1; sweep(x, 'bp', (t) => (out ? 1500 - 3600 * t : 1500 + 5200 * t) + i % 2 * 120, 1.3); shape(x, (t) => bump(t, out ? 0.035 : 0.075, out ? 0.03 : 0.035)); return tidy(grit(norm(filt(x, 'lp', 4200), 0.75), 26000, 12), 0.003, 0.03); });
  },
  *snap(r) { // thumb and middle finger: a small slap in the palm, and the hand around it
    return [0, 1, 2].map((i) => {
      const x = shape(filt(noise(0.12, r), 'bp', 1750 + i * 120, 2.2), (t) => Math.exp(-t / 0.013)); norm(x, 1);
      add(x, hiss(r, 0.02, 2900, 1, 0.0025), 0.45); add(x, hiss(r, 0.05, 900 + i * 40, 2, 0.01), 0.4); add(x, hiss(r, 0.012, 2300, 1, 0.003), 0.25, 0); // skin first, then air
      return tidy(grit(norm(room(x, { mix: 0.22, time: 0.35, tail: 0.12 }), 0.75), 28000, 12), 0.0003, 0.04);
    });
  },
};

// ---------------------------------------------------------------------------------------------------
// Effects. peak = how loud the take is made; send = how much goes to the shared room.
// ---------------------------------------------------------------------------------------------------
const thump = (sec, f0, f1, tau, d, k = 1.6) => drive(shape(drop(sec, f0, f1, tau), (t) => pluck(0.0008, d)(t) * Math.min(1, (sec - t) / (sec * 0.4))), k);
const hiss = (r, sec, f, q, d, a = 0.0004) => norm(shape(filt(noise(sec, r), 'bp', f, q), pluck(a, d)), 1);
/** A plain arcade tone: soft square, short. */
const chip = (sec, f, d, bright = 0.35) => shape(gen(sec, (t) => {
  const w = TAU * f * t; return Math.sin(w) + bright * Math.sin(3 * w) / 1.6 + bright * 0.5 * Math.sin(5 * w) / 2;
}), pluck(0.0015, d));
/** A glove landing: weight, leather, crack, and cloth moving. */
function punch(r, { len, f0, f1, d, weight, crack, cf, leather, cloth, drv, tail }) {
  const x = make(len);
  add(x, thump(len, f0, f1, 0.022, d, 2), weight);
  add(x, thump(len * 0.5, f0 * 2.1, f1 * 2.3, 0.014, d * 0.42, 1.5), weight * 0.5); // audible weight on small speakers
  add(x, hiss(r, 0.08, cf, 0.7, 0.012), crack * 2);
  add(x, hiss(r, 0.09, cf * 0.42, 0.9, 0.017), crack * 1.7, 0.0012);
  add(x, shape(gen(0.12, (t) => Math.sin(TAU * 236 * t) + 0.6 * Math.sin(TAU * 391 * t)), pluck(0.001, 0.026)), leather * 1.5);
  add(x, hiss(r, 0.2, 950, 0.6, 0.05, 0.012), cloth * 1.4, 0.004);
  drive(norm(x, 1), drv);
  return tidy(room(x, { mix: tail, time: 0.4, tail: 0.25, tone: 3000 }), 0.0002, 0.04);
}
function bell(r, sec) { // struck steel plate: partials nowhere near whole-number ratios, each a slightly beating pair
  const f = 612, P = [[1, 0.5, 1.5], [1.483, 0.62, 1.25], [2.137, 1, 1.0], [2.914, 0.72, 0.72], [3.861, 0.5, 0.45], [5.127, 0.42, 0.28], [6.683, 0.26, 0.16], [8.41, 0.16, 0.09]];
  const x = gen(sec, (t) => {
    let s = 0;
    for (const [k, a, d] of P) { const e = a * Math.exp(-t / (d * 0.55)); if (e > 0.0005) s += e * (Math.sin(TAU * f * k * t) + 0.6 * Math.sin(TAU * f * k * 1.0031 * t)); }
    return s;
  });
  add(x, hiss(r, 0.03, 3400, 0.8, 0.003), 2.2);
  add(x, thump(0.09, 380, 210, 0.01, 0.02), 1.1);
  return drive(norm(x, 1), 1.5);
}
function* crowd(r, sec, n, f0, vowels, noiseAmt, env) {
  const rate = 22050, x = make(sec, rate);
  for (let k = 0; k < n; k++) {
    const base = (k % 3 === 0 ? 118 : k % 3 === 1 ? 165 : 226) * (0.85 + r() * 0.35), at = r() * 0.14, sc = 0.8 + r() * 0.5, w = r() * 6, vb = 3 + r() * 3;
    const v = voice(sec - at, (t) => base * f0(t * sc) * (1 + 0.012 * Math.sin(vb * TAU * t + w)), vowels[k % vowels.length], 0.5, r, rate);
    add(x, v, 0.5 + r() * 0.6, at, rate);
    yield;
  }
  norm(x, 1);
  const nz = filt(filt(noise(sec, r, rate), 'bp', 1250, 0.5, 0, rate), 'hp', 450, 0.7, 0, rate);
  add(x, nz, noiseAmt, 0, rate);
  shape(x, env, rate);
  filt(x, 'hp', 170, 0.7, 0, rate);
  tidy(norm(x, 0.8), 0.004, 0.15, rate);
  x.rate = rate;
  return x;
}

const FX = {
  step: { gain: 0.5, send: 0.16, *build(r) { // trainers on old boards
    return [0, 1, 2, 3, 4, 5].map((i) => {
      const x = make(0.17);
      add(x, thump(0.12, 150 + r() * 30, 82 + r() * 12, 0.014, 0.022, 1.3), 0.8);
      add(x, hiss(r, 0.05, 520 + r() * 180, 0.8, 0.012), 0.5);
      add(x, hiss(r, 0.05, 2100 + r() * 900, 0.8, 0.011, 0.004), 0.2, 0.028 + r() * 0.014);
      if (i % 3 === 0) add(x, shape(gen(0.06, (t) => Math.sin(TAU * (900 + 5200 * t) * t)), pluck(0.012, 0.012)), 0.07, 0.03);
      return tidy(norm(x, 0.9));
    });
  } },
  talk: { gain: 0.6, send: 0.05, spread: 0.05, *build(r) {
    return ['ah', 'oh', 'eh', 'uh', 'oo', 'eh', 'ah'].map((v, i) => {
      const f = 205 * (1 + ((i * 5) % 7) * 0.017), x = voice(0.085, (t) => f * (1.09 - 1.6 * t), v, 0.12, r);
      norm(x, 1); add(x, chip(0.085, f, 0.03, 0.25), 0.3);
      shape(x, (t) => Math.min(1, t / 0.005) * Math.min(1, (0.085 - t) / 0.035));
      return tidy(norm(grit(norm(x, 1), 15000, 8), 0.9), 0.001, 0.012);
    });
  } },
  select: { gain: 0.34, send: 0.1, *build(r) {
    const x = add(chip(0.24, hz(72), 0.045), chip(0.17, hz(79), 0.055), 0.95, 0.062);
    add(x, hiss(r, 0.012, 2400, 1, 0.002), 0.3); return [tidy(norm(grit(norm(x, 1), 20000, 9), 0.9))];
  } },
  move: { gain: 0.62, send: 0.05, *build(r) {
    return [0, 1].map(() => { const x = chip(0.075, hz(77), 0.014, 0.25); add(x, hiss(r, 0.014, 1700, 0.9, 0.003), 0.5); add(x, thump(0.06, 260, 170, 0.008, 0.012), 0.5); return tidy(norm(x, 0.9)); });
  } },
  confirm: { gain: 0.55, send: 0.16, *build(r) { // a stab, a thumb on the button
    const x = make(0.5);
    [65, 72, 77, 81].forEach((m, i) => add(x, chip(0.45, hz(m), 0.1 + i * 0.012, 0.42), 0.42, i * 0.016));
    add(x, thump(0.16, 190, 82, 0.014, 0.035), 0.9); add(x, hiss(r, 0.02, 2300, 0.8, 0.003), 0.4);
    return [tidy(norm(grit(norm(x, 1), 22000, 9), 0.9), 0.0004, 0.05)];
  } },
  back: { gain: 0.4, send: 0.1, *build(r) {
    const x = add(chip(0.24, hz(72), 0.032), chip(0.17, hz(65), 0.05), 0.95, 0.058);
    add(x, hiss(r, 0.012, 1500, 1, 0.003), 0.3); return [tidy(norm(grit(norm(x, 1), 20000, 9), 0.9))];
  } },
  door: { gain: 0.5, send: 0.3, *build(r) { // latch, heavy swing, shut
    const x = make(1.25);
    add(x, hiss(r, 0.03, 2700, 2.5, 0.005), 0.5); add(x, hiss(r, 0.05, 1250, 4, 0.012), 0.5, 0.05);
    const cr = saw(0.42, (t) => 74 + 46 * Math.sin(5.2 * t) + 9 * Math.sin(41 * t), SR);
    filt(cr, 'bp', 1150, 5); shape(cr, (t) => Math.sin(Math.PI * clamp(t / 0.42, 0, 1)) ** 1.5);
    add(x, norm(cr, 1), 0.2, 0.12);
    add(x, thump(0.4, 135, 58, 0.03, 0.085, 2), 1.05, 0.62); add(x, hiss(r, 0.12, 420, 0.8, 0.03), 0.7, 0.62); add(x, hiss(r, 0.03, 2300, 1.5, 0.006), 0.5, 0.65);
    return [tidy(norm(room(x, { mix: 0.3, time: 0.7, tail: 0.4 }), 0.9), 0.0004, 0.2)];
  } },
  bell: { gain: 0.62, send: 0.22, duck: [0.35, 0.5], *build(r) { return [tidy(norm(bell(r, 1.9), 0.9), 0.0002, 0.3)]; } },
  bell3: { gain: 0.66, send: 0.22, duck: [0.45, 1.3], *build(r) {
    const b = bell(r, 1.9), x = make(2.75); yield;
    [0, 0.36, 0.72].forEach((t, i) => add(x, b, [0.85, 0.9, 1][i], t));
    return [tidy(norm(x, 0.9), 0.0002, 0.35)];
  } },
  whoosh: { gain: 0.42, send: 0.12, *build(r) {
    const o = [];
    for (let i = 0; i < 3; i++) {
      const c = 0.11 + i * 0.012, x = noise(0.3, r);
      sweep(x, 'bp', (t) => 320 + 1500 * bump(t, c, 0.06), 1.3); shape(x, (t) => bump(t, c, 0.055));
      o.push(tidy(norm(x, 0.9), 0.004, 0.05)); yield;
    }
    return o;
  } },
  whiff: { gain: 0.36, send: 0.1, *build(r) { // glove through empty air
    return [0, 1, 2].map((i) => {
      const x = noise(0.24, r), c = 0.065 + i * 0.006;
      sweep(x, 'bp', (t) => 700 + 2300 * bump(t, c, 0.035), 1.7); shape(x, (t) => bump(t, c, 0.032) + 0.12 * bump(t, c + 0.08, 0.04));
      return tidy(norm(x, 0.9), 0.003, 0.04);
    });
  } },
  jab: { gain: 1.35, send: 0.1, duck: [0.15, 0.12], *build(r) {
    const o = [];
    for (let i = 0; i < 4; i++) { o.push(norm(punch(r, { len: 0.24, f0: 210 + i * 9, f1: 74 + i * 2, d: 0.05, weight: 0.95, crack: 0.9, cf: 2900 - i * 120, leather: 0.3, cloth: 0.16, drv: 1.8, tail: 0.14 }), 0.92)); yield; }
    return o;
  } },
  hook: { gain: 1.35, send: 0.14, duck: [0.28, 0.18], *build(r) {
    const o = [];
    for (let i = 0; i < 4; i++) { o.push(norm(punch(r, { len: 0.34, f0: 200 + i * 8, f1: 61 + i * 2, d: 0.082, weight: 1.15, crack: 1.15, cf: 2350 - i * 90, leather: 0.4, cloth: 0.24, drv: 2.3, tail: 0.2 }), 0.95)); yield; }
    return o;
  } },
  heavy: { gain: 1.55, send: 0.24, duck: [0.55, 0.42], *build(r) {
    const o = [];
    for (let i = 0; i < 2; i++) {
      const p = punch(r, { len: 0.7, f0: 230, f1: 49 + i * 3, d: 0.17, weight: 1.3, crack: 1.5, cf: 2100, leather: 0.5, cloth: 0.35, drv: 2.9, tail: 0.32 });
      const x = add(make(1.05), p); // lands at once, so it can be fired on the frame of contact
      add(x, hiss(r, 0.6, 620, 0.6, 0.13, 0.01), 0.16, 0.015);
      o.push(tidy(norm(drive(norm(x, 1), 1.6), 0.95), 0.002, 0.15)); yield;
    }
    return o;
  } },
  block: { gain: 1.25, send: 0.1, duck: [0.12, 0.1], *build(r) { // glove on forearm: dull, tight, no crack
    return [0, 1, 2].map((i) => tidy(norm(punch(r, { len: 0.2, f0: 185 + i * 8, f1: 98 + i * 3, d: 0.032, weight: 0.9, crack: 0.2, cf: 1250, leather: 0.75, cloth: 0.3, drv: 1.5, tail: 0.1 }), 0.92)));
  } },
  hurt: { gain: 1.15, send: 0.16, duck: [0.5, 0.45], *build(r) { // you got caught: weight, a grunt, ears full of cotton
    const o = [];
    for (let i = 0; i < 2; i++) {
      const x = make(0.75);
      add(x, norm(punch(r, { len: 0.4, f0: 165, f1: 54, d: 0.11, weight: 1.2, crack: 0.3, cf: 1300, leather: 0.6, cloth: 0.3, drv: 2, tail: 0.2 }), 1), 1);
      const g = voice(0.2, (t) => 148 * (1 + i * 0.08) * (1 - 1.7 * t), 'uh', 0.45, r); shape(g, (t) => Math.min(1, t / 0.012) * Math.exp(-t / 0.06));
      add(x, norm(g, 1), 0.42, 0.03);
      add(x, shape(gen(0.6, (t) => Math.sin(TAU * 1396 * t)), pluck(0.03, 0.17)), 0.05, 0.05);
      o.push(tidy(norm(x, 0.93), 0.0002, 0.15)); yield;
    }
    return o;
  } },
  ko: { gain: 1.35, send: 0.3, duck: [0.8, 1.7], *build(r) { // the punch, the pause, the floor
    const x = make(2.5);
    const p = punch(r, { len: 0.9, f0: 260, f1: 46, d: 0.23, weight: 1.35, crack: 1.7, cf: 2000, leather: 0.5, cloth: 0.35, drv: 3.1, tail: 0.35 });
    add(x, norm(p, 1), 1); yield;
    const fall = noise(0.5, r); sweep(fall, 'bp', (t) => 900 - 1300 * t, 1); shape(fall, (t) => (t / 0.5) ** 2);
    add(x, norm(fall, 1), 0.13, 0.35);
    for (const [t, g, f] of [[0.86, 0.85, 66], [1.0, 0.45, 80], [1.17, 0.2, 90]]) { add(x, thump(0.4, f * 2.3, f, 0.02, 0.1, 2.2), g, t); add(x, hiss(r, 0.18, 330, 0.7, 0.05, 0.003), g * 0.6, t); }
    add(x, shape(drop(1.9, 82, 33, 0.7), (t) => Math.min(1, t / 0.05, (1.9 - t) / 0.8) * Math.exp(-t / 0.6)), 0.4, 0.1);
    drive(norm(x, 1), 1.5);
    return [tidy(norm(room(x, { mix: 0.2, time: 0.9, tail: 0.2, size: 1.3 }), 0.95), 0.0002, 0.4)];
  } },
  crowdUp: { gain: 0.42, send: 0.2, *build(r) {
    const x = yield* crowd(r, 2.1, 16, (t) => 1.25 + 0.75 * Math.min(1, t * 1.9) - 0.2 * t, ['eh', 'ah', 'ah', 'oh', 'eh'], 0.55, (t) => Math.min(1, t / 0.16) * (t < 1 ? 1 : Math.exp(-(t - 1) / 0.36)));
    return [x];
  } },
  crowdOoh: { gain: 0.36, send: 0.2, *build(r) {
    const x = yield* crowd(r, 1.6, 14, (t) => 1.45 + 0.22 * bump(t, 0.16, 0.16) - 0.42 * clamp(t - 0.2, 0, 2), ['oo', 'oh', 'oo', 'oh'], 0.22, (t) => Math.min(1, t / 0.09) * (t < 0.55 ? 1 : Math.exp(-(t - 0.55) / 0.32)));
    return [x];
  } },
  combo: { gain: 0.36, send: 0.2, *build(r) { // three quick rising notes and a snap; raise pitch as the run grows
    const x = make(0.55);
    [67, 72, 79].forEach((m, i) => add(x, chip(0.35, hz(m), i === 2 ? 0.11 : 0.05, 0.6), 0.75, i * 0.052));
    add(x, hiss(r, 0.06, 2300, 0.8, 0.012), 0.6, 0.104); add(x, thump(0.12, 240, 110, 0.012, 0.025), 0.7);
    return [tidy(norm(grit(norm(x, 1), 20000, 9), 0.9), 0.0004, 0.08)];
  } },
  dice: { gain: 0.8, send: 0.16, *build(r) {
    const o = [];
    for (let v = 0; v < 3; v++) {
      const x = make(0.75); let t = 0.004, gap = 0.034 + r() * 0.01, a = 0.6;
      for (let k = 0; k < 11 && t < 0.6; k++) {
        const f = 1150 + r() * 900;
        const c = shape(gen(0.05, (s) => Math.sin(TAU * f * s) + 0.6 * Math.sin(TAU * f * 2.31 * s)), pluck(0.0003, 0.0055));
        add(c, hiss(r, 0.02, 2600, 0.8, 0.002), 0.5); add(c, thump(0.05, 280, 170, 0.006, 0.012), 0.8);
        add(x, c, a, t); a = k < 3 ? 0.9 : a * 0.8; t += gap * (0.7 + r() * 0.6); gap *= k > 5 ? 0.82 : 1.16;
      }
      o.push(tidy(norm(x, 0.9), 0.0002, 0.05)); yield;
    }
    return o;
  } },
  stamp: { gain: 0.75, send: 0.14, duck: [0.15, 0.12], *build(r) {
    const x = make(0.45);
    add(x, thump(0.25, 230, 88, 0.013, 0.05, 2), 1.1); add(x, hiss(r, 0.05, 1350, 0.7, 0.009), 0.8); add(x, hiss(r, 0.09, 3100, 0.6, 0.02, 0.003), 0.25, 0.006);
    add(x, hiss(r, 0.04, 1900, 1.4, 0.008), 0.3, 0.17); // lifts off again
    return [tidy(norm(drive(norm(x, 1), 1.9), 0.92))];
  } },
  paper: { gain: 0.46, send: 0.08, *build(r) {
    return [0, 1, 2].map(() => {
      const x = noise(0.34, r); let e = 0, tg = 0;
      for (let i = 0; i < x.length; i++) { if (i % 210 === 0) tg = r() ** 2.6 * 1.6; e += (tg - e) * 0.02; x[i] *= e; }
      filt(x, 'bp', 3100, 0.55); filt(x, 'hp', 900); shape(x, (t) => bump(t, 0.09, 0.06) + 0.7 * bump(t, 0.21, 0.06));
      return tidy(norm(x, 0.85), 0.002, 0.05);
    });
  } },
  tick: { gain: 1.3, send: 0.1, *build(r) { // wood block, tick then tock
    return [1240, 980].map((f) => {
      const x = shape(gen(0.12, (t) => Math.sin(TAU * f * t) + 0.45 * Math.sin(TAU * f * 2.62 * t)), pluck(0.0004, 0.013));
      add(x, thump(0.08, 300, 190, 0.008, 0.014), 0.55); add(x, hiss(r, 0.01, 3000, 1, 0.0015), 0.4);
      return tidy(norm(x, 0.9));
    });
  } },
  levelup: { gain: 0.5, send: 0.28, duck: [0.45, 1.1], *build(r) { // F, up to the ninth, over a kick and snare
    const x = make(1.7), n = 0.1705;
    [[0, 65], [1, 69], [2, 72], [3, 76]].forEach(([s, m]) => add(x, chip(0.3, hz(m), 0.07, 0.55), 0.55, s * n * 0.62)); yield;
    for (const m of [53, 60, 67, 69, 76, 79]) { add(x, chip(1.15, hz(m), 0.36, 0.45), 0.34, 4 * n * 0.62); add(x, chip(1.1, hz(m) * 1.004, 0.3, 0.3), 0.2, 4 * n * 0.62); yield; }
    add(x, thump(0.3, 200, 62, 0.018, 0.08, 2), 0.9, 0); add(x, thump(0.3, 200, 58, 0.018, 0.09, 2), 1.1, 4 * n * 0.62);
    add(x, hiss(r, 0.2, 2200, 0.6, 0.05), 0.5, 4 * n * 0.62);
    return [tidy(norm(grit(norm(x, 1), 24000, 10), 0.92), 0.0004, 0.3)];
  } },
  neon: { gain: 0.3, send: 0.14, *build(r) { // a tube trying to start
    return [0, 1].map(() => {
      const sp = [0, 0.05, 0.12, 0.2, 0.42].map((t) => t + r() * 0.02);
      const x = gen(0.95, (t) => { const w = TAU * 100 * t; return Math.tanh(3 * Math.sin(w)) * 0.5 + 0.5 * Math.sin(w * 2) + 0.35 * Math.sin(w * 6 + 1) + 0.25 * Math.sin(w * 13); });
      filt(x, 'bp', 900, 0.5);
      shape(x, (t) => { let e = 0; for (let k = 0; k < 4; k++) e += t > sp[k] ? Math.exp(-(t - sp[k]) / 0.018) : 0; return e + (t > sp[4] ? 0.5 * Math.min(1, (t - sp[4]) / 0.03) * Math.exp(-(t - sp[4]) / 0.2) : 0); });
      norm(x, 1); sp.forEach((t) => add(x, hiss(r, 0.015, 3300, 1.2, 0.002), 0.5, t));
      return tidy(norm(x, 0.85), 0.0004, 0.1);
    });
  } },
  thunder: { gain: 0.5, send: 0.2, *build(r) { // far off, behind glass
    const L = 5, rate = 22050, x = noise(L, r, rate), y = noise(L, r, rate);
    sweep(x, 'lp', (t) => 70 + 330 * Math.exp(-t / 0.7), 0.8, rate); yield;
    let e = 0, tg = 0;
    for (let i = 0; i < x.length; i++) { if (i % 2400 === 0) tg = 0.35 + 0.65 * r(); e += (tg - e) * 0.0009; x[i] *= e; }
    shape(x, (t) => Math.min(1, t / 0.12) * (Math.exp(-t / 1.25) + 0.5 * bump(t, 1.5, 0.5)), rate);
    sweep(y, 'bp', (t) => 260 + 520 * Math.exp(-t / 0.15), 0.8, rate); shape(y, (t) => bump(t, 0.17, 0.08) + 0.5 * bump(t, 0.42, 0.1), rate);
    norm(x, 1); add(x, norm(y, 1), 0.35, 0, rate); drive(x, 1.6); filt(x, 'hp', 34, 0.7, 0, rate);
    tidy(norm(x, 0.9), 0.01, 0.8, rate); x.rate = rate;
    return [x];
  } },
  rain: { gain: 0.2, send: 0, loop: true, *build(r) { // steady wash, plus single drops ticking on the pane
    const L = 9.1, out = [];
    for (let ch = 0; ch < 2; ch++) {
      const f = Math.round(0.6 * SR), h = noise(L + 0.6, r);
      filt(h, 'hp', 380, 0.6); filt(h, 'lp', 3600, 0.5); yield; filt(h, 'pk', 900, 0.6, 4);
      const x = make(L);
      for (let i = 0; i < x.length; i++) x[i] = i < f ? h[i] * Math.sqrt(i / f) + h[x.length + i] * Math.sqrt(1 - i / f) : h[i];
      shape(x, (t) => 0.34 + 0.05 * Math.sin((TAU * 2 * t) / L + ch) + 0.03 * Math.sin((TAU * 5 * t) / L));
      yield;
      for (let k = 0; k < 170; k++) {
        const at = Math.round((0.01 + r() * (L - 0.08)) * SR), fr = 850 + r() * 2300, a = 0.07 + 0.4 * r() ** 4, d = 0.0025 + r() * 0.005;
        for (let i = 0; i < 1400; i++) x[at + i] += a * Math.min(1, i / 12) * Math.exp(-i / SR / d) * Math.sin((TAU * fr * i) / SR);
      }
      out.push(norm(x, 0.8)); yield;
    }
    out.stereo = true;
    return out;
  } },
  // the other rooms -----------------------------------------------------------
  coin: { gain: 0.32, send: 0.12, *build(r) { // a real coin landing on a desk: two rings and a wobble
    return [0, 1].map((i) => {
      const x = make(0.75), ring = (a, at, d) => add(x, shape(gen(0.5, (t) => Math.sin(TAU * (2630 + i * 60) * t) + 0.7 * Math.sin(TAU * (4170 + i * 80) * t + 1) + 0.3 * Math.sin(TAU * 1480 * t)), pluck(0.0004, d)), a, at);
      ring(0.8, 0, 0.05); ring(1, 0.075, 0.13); ring(0.3, 0.2, 0.05); ring(0.2, 0.26, 0.03); add(x, hiss(r, 0.01, 3000, 1, 0.002), 0.4);
      return tidy(norm(x, 0.9), 0.0003, 0.1);
    });
  } },
  plate: { gain: 0.7, send: 0.26, duck: [0.15, 0.2], *build(r) { // iron on iron, then the bar takes the weight
    return [0, 1, 2].map((i) => {
      const x = make(0.95), f = 318 + i * 23, P = [[1, 1, 0.16], [1.61, 0.8, 0.2], [2.43, 0.75, 0.12], [3.87, 0.5, 0.07], [5.9, 0.3, 0.035]];
      const clang = gen(0.8, (t) => P.reduce((s, [k, a, d]) => s + a * Math.exp(-t / d) * Math.sin(TAU * f * k * t), 0));
      add(x, clang, 0.6); add(x, clang, 0.25, 0.085); add(x, thump(0.3, 180, 72, 0.015, 0.06, 2), 1); add(x, hiss(r, 0.02, 2500, 0.8, 0.003), 0.7);
      return tidy(norm(drive(norm(x, 1), 1.5), 0.92), 0.0002, 0.2);
    });
  } },
  lift: { gain: 0.5, send: 0.14, *build(r) { // a breath in, the bar creaks, up it goes
    const x = make(0.95), br = noise(0.32, r); sweep(br, 'bp', (t) => 700 + 1900 * t * 3, 1.2); shape(br, (t) => Math.sin(Math.PI * clamp(t / 0.32, 0, 1)) ** 2);
    add(x, norm(br, 1), 0.3); const g = voice(0.4, (t) => 118 + 95 * t, 'uh', 0.5, r); shape(g, (t) => Math.min(1, t / 0.03) * Math.exp(-t / 0.16));
    add(x, norm(g, 1), 0.6, 0.27); add(x, thump(0.35, 130, 66, 0.03, 0.09, 1.8), 0.7, 0.27);
    add(x, shape(gen(0.3, (t) => Math.sin(TAU * 512 * t) + 0.6 * Math.sin(TAU * 829 * t)), pluck(0.001, 0.05)), 0.2, 0.3);
    return [tidy(norm(x, 0.9), 0.002, 0.15)];
  } },
  card: { gain: 0.75, send: 0.08, spread: 0.06, *build(r) { // a slide off the deck and a snap on the felt
    return [0, 1, 2].map((i) => {
      const x = make(0.2), s = noise(0.09, r); sweep(s, 'bp', (t) => 1700 + 14000 * t, 1); shape(s, (t) => (t / 0.09) ** 1.6);
      add(x, norm(s, 1), 0.4); add(x, hiss(r, 0.05, 2300 - i * 150, 0.7, 0.006), 1, 0.088); add(x, thump(0.07, 240, 150, 0.008, 0.013), 0.55, 0.088);
      return tidy(norm(x, 0.9), 0.001);
    });
  } },
  chips: { gain: 0.6, send: 0.14, spread: 0.06, *build(r) { // clay chips tumbling into a pile
    const o = [];
    for (let v = 0; v < 3; v++) {
      const x = make(0.6); let t = 0.002;
      for (let k = 0; k < 7; k++) {
        const f = 2050 + r() * 1100, c = shape(gen(0.045, (s) => Math.sin(TAU * f * s) + 0.6 * Math.sin(TAU * f * 1.63 * s) + 0.5 * Math.sin(TAU * f * 0.42 * s)), pluck(0.0003, 0.006));
        add(c, hiss(r, 0.012, 2500, 0.8, 0.0015), 0.4); add(x, c, 1 - k * 0.11, t); t += 0.03 + r() * 0.045;
      }
      o.push(tidy(norm(x, 0.9), 0.0002, 0.05)); yield;
    }
    return o;
  } },
  clunk: { gain: 0.95, send: 0.2, duck: [0.12, 0.15], *build(r) { // the coil lets go, a can hits the tray, rolls, stops
    const x = make(1.0); add(x, hiss(r, 0.14, 850, 2, 0.05, 0.04), 0.22);
    for (const [t, g] of [[0.2, 1], [0.31, 0.45], [0.38, 0.22]]) {
      add(x, thump(0.3, 170, 78, 0.015, 0.055, 2), g, t); add(x, hiss(r, 0.09, 720, 1, 0.02), g * 0.8, t);
      add(x, shape(gen(0.3, (s) => Math.sin(TAU * 431 * s) + 0.6 * Math.sin(TAU * 977 * s) + 0.35 * Math.sin(TAU * 1530 * s)), pluck(0.0006, 0.045)), g * 0.4, t);
    }
    return [tidy(norm(room(x, { mix: 0.2, time: 0.35, tail: 0.1 }), 0.92), 0.0005, 0.15)];
  } },
  pop: { gain: 0.6, send: 0.08, spread: 0.12, *build(r) {
    return [0, 1, 2].map((i) => { let ph = 0; const x = shape(gen(0.11, (t) => { ph += (TAU * (330 + i * 30 + 1000 * Math.min(1, t / 0.05))) / SR; return Math.sin(ph); }), pluck(0.002, 0.024)); add(x, hiss(r, 0.01, 1800, 0.8, 0.002), 0.3); return tidy(norm(x, 0.9)); });
  } },
  zap: { gain: 0.42, send: 0.1, spread: 0.06, *build(r) { // a bad connection
    return [0, 1].map(() => { let ph = 0; const x = gen(0.32, (t) => { ph += (170 + 1500 * Math.exp(-t / 0.06)) / SR; return (ph % 1 < 0.5 ? 1 : -1) * (Math.sin(TAU * 52 * t) > -0.2 ? 1 : 0.15) + (r() - 0.5) * 0.9; }); filt(x, 'lp', 3600); filt(x, 'hp', 220); return tidy(norm(grit(norm(shape(x, pluck(0.001, 0.085)), 1), 16000, 7), 0.85), 0.0005, 0.04); });
  } },
  laser: { gain: 0.34, send: 0.1, spread: 0.05, *build() {
    return [0, 1].map((i) => { let ph = 0; const x = gen(0.26, (t) => { ph += (260 + (1750 - i * 200) * Math.exp(-t / 0.065)) / SR; return ph % 1 < 0.3 ? 1 : -0.43; }); filt(x, 'lp', 4600); return tidy(norm(grit(norm(shape(x, pluck(0.001, 0.08)), 1), 20000, 7), 0.85), 0.0005, 0.04); });
  } },
  blockland: { gain: 0.75, send: 0.08, spread: 0.05, *build(r) { // a square thing settling into a square hole
    return [0, 1].map((i) => { const x = make(0.2); add(x, thump(0.16, 230, 98 + i * 6, 0.012, 0.034, 1.8), 1); add(x, chip(0.12, 196 + i * 12, 0.02, 0.8), 0.4); add(x, hiss(r, 0.02, 1500, 0.8, 0.004), 0.35); return tidy(norm(grit(norm(x, 1), 18000, 8), 0.92)); });
  } },
  clear: { gain: 0.3, send: 0.22, duck: [0.2, 0.25], *build(r) { // a row wiped: a rising run with air behind it
    const x = make(0.85); [67, 71, 74, 78, 81, 86].forEach((m, i) => add(x, chip(0.5, hz(m), i === 5 ? 0.16 : 0.045, 0.5), 0.6, i * 0.036)); yield;
    const w = noise(0.5, r); sweep(w, 'bp', (t) => 600 + 5200 * t, 1.1); shape(w, (t) => bump(t, 0.2, 0.11)); add(x, norm(w, 1), 0.3); add(x, thump(0.16, 210, 92, 0.012, 0.035), 0.6);
    return [tidy(norm(grit(norm(x, 1), 22000, 9), 0.9), 0.0005, 0.12)];
  } },
  phone: { gain: 0.27, send: 0.16, *build() { // a desk phone's two-tone warble, twice
    const x = gen(1.5, (t) => { const f = Math.floor(t * 17) % 2 ? 1108 : 880, u = t % 0.78; return (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * f * 3 * t)) * (u < 0.5 ? Math.min(1, u / 0.006, (0.5 - u) / 0.05) : 0); });
    filt(x, 'bp', 1300, 0.7); return [tidy(norm(grit(norm(room(x, { mix: 0.12, time: 0.3, tail: 0.1 }), 1), 16000, 9), 0.85), 0.002, 0.08)];
  } },
  projector: { gain: 0.4, send: 0.1, *build(r) { // the motor catches, the film chatters through the gate, 2.6 s
    const x = make(2.6); let t = 0.12, gap = 0.11;
    const cl = shape(gen(0.03, (s) => Math.sin(TAU * 1480 * s) + 0.7 * Math.sin(TAU * 760 * s)), pluck(0.0004, 0.005));
    for (let k = 0; t < 2.5; k++) { add(cl.slice(), hiss(r, 0.01, 2400, 0.8, 0.002), 0.3); add(x, cl, 0.6 + 0.4 * r(), t); if (k % 2) add(x, hiss(r, 0.02, 1500, 0.8, 0.004), 0.4, t + gap * 0.4); t += gap; gap = Math.max(0.046, gap * 0.88); }
    yield; let ph = 0; const mo = gen(2.6, (s) => { ph += (TAU * (118 * Math.min(1, 0.35 + s * 1.6))) / SR; return Math.sin(ph) + 0.6 * Math.sin(2 * ph) + 0.4 * Math.sin(5 * ph) + (r() - 0.5) * 0.8; }); filt(mo, 'lp', 1500);
    add(x, mo, 0.16); shape(x, (s) => Math.min(1, s / 0.15, (2.6 - s) / 0.6)); return [tidy(norm(x, 0.85), 0.01, 0.2)];
  } },
  pigeon: { gain: 0.34, send: 0.12, spread: 0.06, *build(r) { // coo, coo-OOO, throat rattling
    return [0, 1].map((i) => {
      const x = make(1.25), coo = (at, d, f, up, g) => { const v = voice(d, (t) => f * (1 + up * Math.sin((Math.PI * t) / d)), 'oo', 0.35, r); shape(v, (t) => Math.sin(Math.PI * clamp(t / d, 0, 1)) ** 0.7 * (0.55 + 0.45 * Math.sin(TAU * 26 * t))); add(x, norm(v, 1), g, at); };
      coo(0, 0.24, 295 + i * 14, 0.05, 0.6); coo(0.3, 0.52, 310 + i * 14, 0.17, 1); coo(0.88, 0.26, 285 + i * 14, -0.05, 0.5); return tidy(norm(x, 0.9), 0.004, 0.06);
    });
  } },
  cork: { gain: 0.75, send: 0.2, *build(r) { // twist, pop, fizz
    const x = make(1.2), sq = saw(0.16, (t) => 520 + 900 * t + 40 * Math.sin(190 * t)); filt(sq, 'bp', 1500, 3); shape(sq, (t) => Math.sin((Math.PI * t) / 0.16)); add(x, norm(sq, 1), 0.1);
    let ph = 0; add(x, shape(gen(0.12, (t) => { ph += (TAU * (380 + 700 * Math.min(1, t / 0.03))) / SR; return Math.sin(ph); }), pluck(0.001, 0.02)), 1, 0.17); add(x, hiss(r, 0.04, 1300, 0.7, 0.007), 0.9, 0.17); add(x, thump(0.12, 260, 120, 0.01, 0.025), 0.8, 0.17);
    const fz = filt(noise(0.95, r), 'bp', 4300, 0.6); shape(fz, (t) => Math.min(1, t / 0.04) * Math.exp(-t / 0.24)); add(x, norm(fz, 1), 0.13, 0.22); return [tidy(norm(x, 0.92), 0.001, 0.2)];
  } },
  sad: { gain: 0.34, send: 0.24, duck: [0.35, 0.7], *build(r) { // a muted horn gives up: three steps down, the last one sags
    const x = make(1.45), nt = (at, d, m, sag) => {
      const h = saw(d, (t) => hz(m) * (1 - 0.03 * Math.exp(-t / 0.02) - sag * (t / d) ** 2 + (sag ? 0.012 : 0.003) * Math.sin(TAU * 5.2 * t)), SR, r()); sweep(h, 'lp', (t) => 900 + 1700 * Math.min(1, t / 0.03) * Math.exp(-t / 0.3), 1); filt(h, 'pk', 1350, 1.4, 6);
      shape(h, (t) => Math.min(1, t / 0.012) * Math.min(1, (d - t) / 0.06)); add(x, norm(h, 1), 1, at);
    };
    nt(0, 0.21, 63, 0); nt(0.23, 0.21, 61, 0); nt(0.46, 0.9, 58, 0.07); return [tidy(norm(grit(norm(drive(norm(x, 1), 1.3), 1), 24000, 11), 0.88), 0.002, 0.1)];
  } },
  flap: { gain: 0.5, send: 0.1, spread: 0.08, *build(r) { // a split-flap board: thin leaves falling, faster then slower, and the last one lands
    const o = [];
    for (let v = 0; v < 3; v++) {
      const x = make(0.55); let t = 0.004;
      for (let k = 0; k < 10; k++) {
        const end = k === 9, f = 620 + r() * 240, c = shape(gen(0.05, (s) => Math.sin(TAU * f * s) + 0.5 * Math.sin(TAU * f * 2.3 * s)), pluck(0.0005, 0.006));
        add(c, hiss(r, 0.03, 1700 + r() * 600, 0.7, 0.005), 0.9); add(c, thump(0.05, 260, 170, 0.006, 0.01), end ? 0.7 : 0.2);
        add(x, c, end ? 1 : 0.4 + 0.25 * r(), t); t += 0.036 + 0.026 * (k / 9) ** 2 + r() * 0.006;
      }
      o.push(tidy(norm(filt(x, 'lp', 5200), 0.9), 0.0004, 0.05)); yield;
    }
    return o;
  } },
  phonebell: { gain: 0.26, send: 0.2, *build(r) { // two brass gongs and a clapper between them; two rings, 2.9 s
    const x = make(2.95), hit = (f) => gen(0.5, (t) => Math.min(1, t / 0.0006) * (Math.sin(TAU * f * t) * Math.exp(-t / 0.14) + 0.45 * Math.sin(TAU * f * 2.71 * t) * Math.exp(-t / 0.05) + 0.2 * Math.sin(TAU * f * 5.1 * t) * Math.exp(-t / 0.015)));
    const a = hit(1046), b = hit(1318); add(a, hiss(r, 0.01, 2600, 0.8, 0.002), 0.35); yield;
    for (const at of [0.004, 1.45]) { for (let k = 0; k < 22; k++) add(x, k % 2 ? b : a, (0.75 + 0.25 * r()) * Math.min(1, 0.5 + k * 0.12), at + k * 0.0435 + r() * 0.002); yield; }
    add(x, norm(filt(x.slice(), 'bp', 420, 1.5), 1), 0.12); // the case it sits on
    return [tidy(norm(filt(x, 'lp', 6000), 0.85), 0.0004, 0.12)];
  } },
  lamp: { gain: 0.26, send: 0.16, spread: 0.08, *build(r) { // a hook taking the weight one way, then the other
    const o = [];
    for (let v = 0; v < 2; v++) {
      const x = make(1.7);
      for (const [at, d, f, up, g] of [[0.02, 0.55, 34 + v * 4, 26, 1], [0.86, 0.62, 48 + v * 3, -20, 0.7]]) {
        const c = saw(d, (t) => f + up * Math.sin((Math.PI * 0.5 * t) / d) + 5 * Math.sin(TAU * 7 * t + v), SR, r()), lo = filt(c.slice(), 'bp', 640, 3.5);
        filt(c, 'bp', 1280 + v * 90, 6); add(c, lo, 0.8); shape(c, (t) => Math.sin(Math.PI * clamp(t / d, 0, 1)) ** 1.6); add(x, norm(c, 1), g, at); yield;
      }
      for (const at of [0.6, 1.5]) add(x, shape(gen(0.15, (t) => Math.sin(TAU * 1890 * t) + 0.5 * Math.sin(TAU * 3020 * t)), pluck(0.002, 0.025)), 0.05, at); // the chain
      o.push(tidy(norm(filt(x, 'lp', 3600), 0.8), 0.004, 0.08)); yield;
    }
    return o;
  } },
  // the interview day, and the tower ---------------------------------------------------------------------
  offer: { gain: 0.42, send: 0.26, duck: [0.45, 1.5], *build() { // good news: up through E flat, and somebody lets the chord ring
    const x = make(2.2), ep = (m, sec, d) => gen(sec, (t) => { const w = TAU * hz(m) * t; return Math.min(1, t / 0.003, (sec - t) / 0.12) * (Math.sin(w + (0.75 * Math.exp(-t / 0.3) + 0.12) * Math.sin(w)) * Math.exp(-t / d) + 0.1 * Math.sin(w * 6.98) * Math.exp(-t / 0.05)); });
    [58, 63, 67, 70, 74].forEach((m, i) => add(x, ep(m, 0.7, 0.24), 0.42 + i * 0.03, i * 0.088)); yield;
    for (const [m, g] of [[39, 0.5], [51, 0.4], [58, 0.3], [67, 0.34], [70, 0.3], [74, 0.34], [77, 0.42]]) { add(x, ep(m, 1.66, m < 55 ? 0.8 : 0.62), g, 0.5 + (m > 60 ? (m - 60) * 0.0016 : 0)); yield; }
    [82, 86, 89].forEach((m, i) => add(x, shape(gen(0.6, (t) => Math.sin(TAU * hz(m) * t)), pluck(0.002, 0.16)), 0.08, 0.72 + i * 0.088));
    return [tidy(norm(grit(norm(x, 1), 30000, 12), 0.9), 0.001, 0.25)];
  } },
  reject: { gain: 0.42, send: 0.2, duck: [0.4, 1.5], *build(r) { // a door closed by someone who means well, then one low major chord
    const x = make(2.6); add(x, shape(filt(noise(0.4, r), 'bp', 420, 0.7), (t) => bump(t, 0.2, 0.09)), 0.35); // air
    add(x, thump(0.35, 118, 64, 0.03, 0.06, 1.3), 0.6, 0.3); add(x, hiss(r, 0.1, 340, 0.8, 0.025, 0.003), 0.4, 0.3); add(x, hiss(r, 0.03, 1500, 1.8, 0.006), 0.16, 0.36); yield; // the latch, quietly
    for (const [m, g] of [[44, 0.6], [51, 0.42], [56, 0.3], [60, 0.34], [67, 0.24]]) { // A flat, with its seventh on top
      const f = hz(m); add(x, gen(1.95, (t) => { let s = 0; for (let n = 1; n < 6; n++) s += Math.exp(-t * (1.1 + n * 0.8)) * Math.sin(TAU * f * n * t) / n ** 1.8; return s * Math.min(1, t / 0.012, (1.95 - t) / 0.4); }), g, 0.6 + (m - 44) * 0.0012); yield;
    }
    return [tidy(norm(filt(x, 'lp', 3000), 0.88), 0.004, 0.3)];
  } },
  creak: { gain: 0.36, send: 0.2, spread: 0.08, *build(r) { // something tall leans, thinks about it, and leans back. Wood and card slipping a little at a time
    const o = [];
    for (let v = 0; v < 2; v++) {
      const x = make(2.1);
      for (const [at, d, f, up, g] of [[0.02, 0.85, 21 + v * 3, 15, 1], [1.02, 0.95, 31 + v * 2, -13, 0.75]]) {
        const c = saw(d, (t) => f + up * Math.sin((Math.PI * 0.5 * t) / d) + 3 * Math.sin(TAU * 5 * t + v) + 1.5 * Math.sin(TAU * 13 * t), SR, r()), lo = filt(c.slice(), 'bp', 235 + v * 20, 3), mid = filt(c.slice(), 'bp', 520 + v * 35, 5);
        filt(c, 'bp', 930 + v * 60, 6); add(add(c, lo, 1.1), mid, 0.9); shape(c, (t) => Math.sin(Math.PI * clamp(t / d, 0, 1)) ** 1.4); add(x, norm(c, 1), g, at); yield;
      }
      for (const at of [0.8, 0.9, 1.88]) add(x, hiss(r, 0.05, 700 + r() * 500, 2, 0.008), 0.14, at); // a box or two shifting
      o.push(tidy(norm(filt(x, 'lp', 3000), 0.85), 0.004, 0.08)); yield;
    }
    return o;
  } },
  // the balloon ------------------------------------------------------------------------------------------
  puff: { gain: 0.42, send: 0.08, spread: 0.1, *build(r) { // one breath into rubber: the air, and the skin humming round it as it fills
    return [0, 1, 2].map((i) => {
      const d = 0.34 + i * 0.03, x = noise(d, r), env = (t) => Math.min(1, t / 0.05) * Math.min(1, (d - t) / 0.12) * (1 - 0.35 * t / d); sweep(x, 'bp', (t) => 520 + 1500 * t / d + i * 60, 1.4); norm(shape(x, env), 1);
      let ph = 0; add(x, gen(d, (t) => { ph += (TAU * (128 + i * 7 + 70 * t / d)) / SR; return (Math.sin(ph) + 0.35 * Math.sin(2 * ph)) * env(t) ** 2; }), 0.42); return tidy(norm(filt(x, 'lp', 3600), 0.85), 0.004, 0.05);
    });
  } },
  rope: { gain: 0.5, send: 0.14, spread: 0.08, *build(r) { // hands slide, the rope is gone, what it hung from springs up and shivers
    const o = [];
    for (let v = 0; v < 2; v++) {
      const x = make(0.85), zip = noise(0.13, r); sweep(zip, 'bp', (t) => 700 + 11000 * t, 1.6); shape(zip, (t) => Math.min(1, t / 0.05) * Math.min(1, (0.13 - t) / 0.012)); add(x, norm(zip, 1), 0.3);
      add(x, thump(0.2, 210, 105, 0.016, 0.04, 1.4), 0.7, 0.115); let ph = 0;
      add(x, shape(gen(0.7, (t) => { ph += (TAU * (196 + v * 14 + 40 * (1 - Math.exp(-t / 0.05)) + 46 * Math.exp(-t / 0.2) * Math.sin(TAU * 13 * t))) / SR; return Math.sin(ph) + 0.4 * Math.sin(2 * ph) + 0.16 * Math.sin(3 * ph); }), (t) => Math.min(1, t / 0.004) * Math.exp(-t / 0.17)), 0.62, 0.12); yield;
      o.push(tidy(norm(filt(x, 'lp', 4200), 0.88), 0.002, 0.1)); yield;
    }
    return o;
  } },
  stretch: { gain: 0.36, send: 0.14, spread: 0.06, *build(r) { // rubber that would rather not: it sticks, slips, and each slip is tighter. Raise pitch as the skin gets thinner
    const o = [];
    for (let v = 0; v < 3; v++) {
      const d = 0.62 + v * 0.08, x = saw(d, (t) => 66 + v * 7 + 74 * (t / d) ** 1.6 + 7 * Math.sin(TAU * (9 + v) * t) + (r() - 0.5) * 7, SR, r()), a = x.slice(), b = x.slice(); yield;
      sweep(a, 'bp', (t) => 430 + 330 * t / d, 5); sweep(b, 'bp', (t) => 980 + 560 * t / d, 6); filt(filt(x, 'lp', 420), 'hp', 150); const y = add(add(norm(a, 1), norm(b, 1), 0.5), norm(x, 1), 0.45);
      shape(y, (t) => Math.sin(Math.PI * clamp(t / d, 0, 1)) ** 0.8 * (0.72 + 0.28 * Math.sin(TAU * (9 + v) * t - 1))); o.push(tidy(norm(filt(y, 'lp', 2600), 0.85), 0.006, 0.06)); yield;
    }
    return o;
  } },
  ring21: { gain: 0.25, send: 0.2, *build() { // somebody wants to join: four round wooden notes with a limp in the middle, asked twice, the second time softer
    const x = make(2.1), nt = (m) => gen(0.7, (t) => { const w = TAU * hz(m) * t; return Math.min(1, t / 0.005, (0.7 - t) / 0.1) * (Math.sin(w) * Math.exp(-t / 0.15) + 0.3 * Math.sin(w * 0.5) * Math.exp(-t / 0.2) + 0.14 * Math.sin(w * 3.9) * Math.exp(-t / 0.03)); });
    for (const [at, g] of [[0.004, 1], [1.02, 0.6]]) { [[0, 75], [0.13, 70], [0.4, 73], [0.53, 80]].forEach(([s, m], k) => add(x, nt(m), g * (k === 3 ? 0.8 : 0.7), at + s)); yield; }
    return [tidy(norm(filt(x, 'lp', 4500), 0.85), 0.001, 0.2)];
  } },
};

// ---------------------------------------------------------------------------------------------------
// The tunes. A bar is 16 steps; odd steps are pushed late by the swing.
// ---------------------------------------------------------------------------------------------------
// chord: root (bass midi), keys voicing, stab notes for horns, scale = pitch classes that belong over it
const D_DOR = [2, 4, 5, 7, 9, 11, 0], D_MIN = [2, 4, 5, 7, 9, 10, 0], C_MIN = [0, 2, 3, 5, 7, 8, 10];
const CH = {
  // hall and title, D minor leaning Dorian
  Dm9:  { root: 38, third: 41, fifth: 33, sev: 36, v: [53, 60, 64, 69], h: [64, 69, 72], scale: D_DOR },
  G13:  { root: 31, third: 35, fifth: 38, sev: 41, v: [53, 59, 64, 69], h: [64, 69, 71], scale: D_DOR },
  Bb9:  { root: 34, third: 38, fifth: 41, sev: 33, v: [50, 57, 60, 65], h: [62, 65, 69], scale: D_MIN },
  A7:   { root: 33, third: 37, fifth: 41, sev: 43, v: [49, 55, 60, 65], h: [61, 65, 67], scale: [9, 10, 0, 1, 4, 5, 7] },
  Eb9:  { root: 39, third: 43, fifth: 34, sev: 38, v: [55, 62, 65, 69], h: [62, 65, 69], scale: [3, 5, 7, 9, 10, 0, 2] },
  Gm9:  { root: 31, third: 34, fifth: 38, sev: 41, v: [53, 58, 62, 69], h: [62, 65, 69], scale: D_MIN },
  Am9:  { root: 33, third: 36, fifth: 40, sev: 43, v: [55, 60, 64, 71], h: [64, 67, 71], scale: D_DOR },
  // fight, C minor with the flat second leaning on it
  Cm9:  { root: 36, third: 39, fifth: 43, sev: 34, v: [51, 58, 62, 67], h: [63, 67, 70], scale: C_MIN },
  Db:   { root: 37, third: 41, fifth: 44, sev: 36, v: [53, 60, 63, 67], h: [65, 67, 72], scale: [1, 3, 5, 7, 8, 10, 0] },
  Ab9:  { root: 32, third: 36, fifth: 39, sev: 43, v: [55, 60, 63, 70], h: [63, 67, 70], scale: C_MIN },
  G7:   { root: 31, third: 35, fifth: 39, sev: 41, v: [47, 53, 58, 63], h: [65, 70, 71], scale: [7, 8, 10, 11, 3, 5, 0] },
  Fm9:  { root: 41, third: 44, fifth: 36, sev: 39, v: [51, 56, 60, 67], h: [63, 67, 68], scale: C_MIN },
};
const A_CH = ['Dm9', 'G13', 'Dm9', 'G13', 'Bb9', 'A7', 'Dm9', 'Eb9'];
const B_CH = ['Bb9', 'Bb9', 'Am9', 'Am9', 'Gm9', 'Am9', 'Bb9', 'A7'];
const F_A = ['Cm9', 'Cm9', 'Db', 'Cm9', 'Cm9', 'Cm9', 'Ab9', 'G7'];
const F_B = ['Fm9', 'Fm9', 'Db', 'Db', 'Cm9', 'Cm9', 'Ab9', 'G7'];
const FORM = {
  hall: { bpm: 88, swing: 0.61, sections: [['A', A_CH], ['A2', A_CH], ['B', B_CH], ['A3', A_CH], ['C', ['Dm9', 'Dm9', 'Eb9', 'A7']], ['B2', B_CH]] },
  title: { bpm: 88, swing: 0.61, sections: [['T1', ['Dm9', 'G13', 'Dm9', 'G13']], ['T2', ['Bb9', 'A7', 'Dm9', 'Eb9']], ['T3', A_CH]] },
  fight: { bpm: 96, swing: 0.57, sections: [['A', F_A], ['A2', F_A], ['B', F_B], ['C', ['Cm9', 'Cm9', 'Db', 'G7']], ['A3', F_A]] },
};
for (const f of Object.values(FORM)) {
  f.bars = [];
  f.sections.forEach(([id, ch]) => ch.forEach((c, i) => f.bars.push({ id, c, i, n: ch.length })));
}

// kicks: [step, how hard]. Written as two- and four-bar conversations with the snare on 2 and 4.
const KICKS = {
  A: [[[0, 1], [7, 0.72], [10, 0.92]], [[0, 1], [9, 0.62], [10, 0.92]], [[0, 1], [7, 0.72], [10, 0.92]], [[0, 1], [3, 0.7], [10, 0.92], [15, 0.5]]],
  B: [[[0, 1], [6, 0.75], [11, 0.85]], [[0, 1], [2, 0.6], [10, 0.92]], [[0, 1], [6, 0.75], [11, 0.85]], [[0, 1], [7, 0.75], [8, 0.8], [14, 0.6]]],
  F: [[[0, 1], [5, 0.7], [7, 0.8], [10, 1]], [[0, 1], [6, 0.75], [10, 1], [11, 0.75]], [[0, 1], [5, 0.7], [7, 0.8], [10, 1]], [[0, 1], [3, 0.8], [9, 0.75], [10, 1], [14, 0.75]]],
};
// bass lines by role: R root, 5 fifth, 7 seventh, 3 third, 8 octave up, > a half-step slide into the next root
const BASS = {
  A: [
    [[0, 'R', 5.5], [7, 'R', 1.6, 0.7], [10, '5', 3], [14, '>', 1.8, 0.8]],
    [[0, 'R', 6], [7, '5', 1.6, 0.8], [8, '7', 1.4, 0.7], [10, 'R', 4], [15, '>', 0.9, 0.7]],
    [[0, 'R', 4.5], [6, '8', 1, 0.75], [7, '7', 1.8, 0.8], [10, '5', 3.4], [14, '>', 1.8, 0.8]],
    [[0, 'R', 8.5], [10, '7', 2, 0.85], [12, '5', 1.6, 0.8], [14, '>', 1.8, 0.8]],
  ],
  B: [
    [[0, 'R', 5], [6, 'R', 1.5, 0.8], [8, '3', 2.4, 0.85], [11, '5', 2.6]],
    [[0, 'R', 3.5], [4, '8', 1.4, 0.7], [6, '7', 3], [10, '5', 3], [14, '>', 1.8, 0.8]],
    [[0, 'R', 9], [11, '5', 2.4, 0.85], [14, '>', 1.8, 0.8]],
  ],
  F: [
    [[0, 'R', 2.6], [3, 'R', 1.4, 0.8], [6, '3', 1.6, 0.9], [8, 'R', 1.6], [10, '7', 2.6], [14, '7', 1.6, 0.8]],
    [[0, 'R', 5], [7, '7', 1, 0.75], [8, 'R', 1.8], [11, '3', 2], [14, '>', 1.8, 0.9]],
    [[0, 'R', 2.6], [3, 'R', 1.4, 0.8], [5, '8', 1, 0.7], [7, '7', 1.6, 0.85], [10, '5', 3], [14, '>', 1.8, 0.9]],
  ],
};
// keys: [step, length in steps, velocity]
const COMP = {
  A: [[[0, 10, 0.8], [11, 2, 0.45]], [[0, 5, 0.75], [7, 7.5, 0.6]], [[0, 9, 0.8], [10, 1.4, 0.4], [13, 2.4, 0.45]], [[3, 11, 0.75]]],
  B: [[[0, 6, 0.75], [6, 8, 0.6]], [[2, 1.2, 0.45], [3, 6, 0.7], [11, 4, 0.5]], [[0, 14, 0.8]]],
  F: [[[0, 1.6, 0.9], [11, 1.4, 0.65]], [[3, 1.6, 0.75], [10, 3, 0.7]], [[0, 1.2, 0.9], [7, 1.2, 0.7], [14, 1.4, 0.55]]],
};
// little right-hand answers over the D minor vamp: [step, midi, length]
const LICKS = [
  [[10, 72, 1], [11, 74, 2], [13, 77, 1], [14, 76, 2.5]],
  [[6, 69, 1], [7, 72, 1], [8, 74, 3], [11, 72, 1], [12, 69, 1], [13, 67, 1], [14, 65, 2]],
  [[8, 77, 2.5], [8, 69, 2.5], [11, 76, 2.5], [11, 67, 2.5], [14, 72, 2], [14, 64, 2]],
  [[5, 76, 1], [6, 77, 1], [7, 76, 1], [8, 72, 4]],
];
const LICK_A7 = [[6, 65, 1], [7, 67, 1], [8, 70, 2.5], [11, 69, 1], [12, 67, 1], [13, 65, 1], [14, 61, 2]];
// muted trumpet, eight bars over the A chords, only in the third A
const TRUMPET = [
  [[4, 69, 2.6], [7, 72, 0.9], [8, 74, 6]], [[2, 76, 1.8], [4, 74, 1], [5, 72, 0.9], [6, 71, 6]],
  [[4, 69, 2.6], [7, 72, 0.9], [8, 74, 2.6], [11, 77, 4]], [[0, 76, 5], [7, 74, 0.9], [8, 71, 5]],
  [[3, 72, 2.4], [6, 69, 7]], [[4, 67, 1.8], [6, 65, 1.8], [8, 61, 6]], [[2, 62, 8]], [[8, 67, 2], [10, 69, 4]],
];
// fight piano figure, top line per chord: threes against the four
const OSTI = { Cm9: [72, 75, 74], Db: [72, 77, 75], Ab9: [72, 75, 70], G7: [71, 75, 70], Fm9: [72, 77, 75] };

/** Compose bar number `n` of a track. Pure: same name and number, same notes. */
function compose(name, n) {
  const F = FORM[name], L = F.bars.length, b = F.bars[n % L], next = F.bars[(n + 1) % L];
  const cyc = Math.floor(n / L), rng = mulberry(n * 7919 + name.length * 104729 + 17);
  const ev = [], c = CH[b.c], nx = CH[next.c], last = b.i === b.n - 1, sec = b.id[0], quad = b.i % 4;
  const chance = (p) => rng() < p, pick = (a) => a[Math.floor(rng() * a.length)];
  const hit = (lane, inst, s, v, x = {}) => ev.push({ lane, inst, s, v, ...x });
  const note = (lane, inst, s, m, len, v, x = {}) => ev.push({ lane, inst, s, m, len, v, ...x });
  const bassLine = (pats, vel, inst = 'bass') => {
    const p = pats[(b.i + cyc * 2 + (b.id.length > 1 ? 1 : 0)) % pats.length];
    for (const [s, role, len, v = 1] of p) {
      let m, from;
      if (role === '>') { const up = nx.root >= c.root; m = nx.root + (up ? -1 : 1); from = m + (up ? -1 : 1); if (nx.root === c.root) { m = c.sev; from = undefined; } }
      else m = role === 'R' ? c.root : role === '5' ? c.fifth : role === '7' ? c.sev : role === '3' ? c.third : c.root + 12;
      if (role === 'R' && s === 0 && chance(0.3)) from = m - 2; // slides up into the one now and then
      note('bass', inst, s, m, len, vel * v, { from, late: 0.009, pass: role === '>' });
    }
  };
  const chord = (inst, s, len, v, notes = c.v, lane = 'keys') => notes.forEach((m, k) => note(lane, inst, s, m, len, v * (k === notes.length - 1 ? 1.1 : 0.92), { late: 0.011 + k * (inst === 'keys' ? 0.009 : 0.004) + rng() * 0.004 }));

  if (ROOMS[name]) { ROOMS[name].play({ b, c, nx, n, cyc, odd: cyc % 2 === 1, last, sec, rng, chance, pick, hit, note, bassLine, chord }); return ev; }

  if (name === 'title') {
    // the hall tune with the room still empty: keys, crackle, then bass, then a stick on the rim
    pick([[[0, 12, 0.8]], [[0, 8, 0.75], [10, 4, 0.45]]]).forEach(([s, l, v]) => chord('keys', s, l, v));
    if (b.id !== 'T1') bassLine([BASS.A[3], BASS.A[0]], 0.8);
    if (b.id === 'T3') {
      hit('kick', 'kickH', 0, 0.62); if (quad !== 3) hit('kick', 'kickH', 10, 0.5);
      hit('snare', 'rim', 4, 0.4); hit('snare', 'rim', 12, 0.45);
      for (let s = 0; s < 16; s += 2) hit('hat', 'hatC', s, s % 4 ? 0.22 : 0.34, { late: (rng() - 0.5) * 0.006 });
      if (b.i === 6) hit('dj', 'scratch', 12, 0.3, { take: 0 });
    }
    if (b.i % 4 === 1 && chance(0.8)) (b.c === 'A7' ? LICK_A7 : LICKS[b.id === 'T1' ? 0 : 1]).forEach(([s, m, l]) => note('keys', 'keys', s, m, l, 0.42, { late: 0.012 }));
    if (b.id === 'T2' && b.i === 2) TRUMPET[0].forEach(([s, m, l]) => note('horn', 'horn', s, m, l, 0.35, { late: 0.02 }));
    return ev;
  }

  if (name === 'hall') {
    const brk = sec === 'C', drop = last && !brk && chance(0.55); // in a drop the beat leaves for the last two beats
    // drums
    if (!brk) {
      for (const [s, v] of KICKS[sec][quad]) if (!(drop && s >= 8)) hit('kick', 'kickH', s, v * (0.95 + rng() * 0.05));
      hit('snare', 'snareH', 4, 0.96 + rng() * 0.04, { late: 0.007 });
      if (!drop) hit('snare', 'snareH', 12, 0.98, { late: 0.008 });
      const G = [[7, 0.45], [9, 0.6], [15, 0.5], [1, 0.2], [3, 0.18]];
      for (const [s, p] of G) if (!(drop && s >= 8) && chance(p)) hit('snare', 'ghost', s, 0.13 + rng() * 0.14, { late: 0.004 + rng() * 0.005 });
      if (sec === 'B') { hit('hat', 'tamb', 4, 0.42, { late: 0.004 }); if (!drop) hit('hat', 'tamb', 12, 0.46, { late: 0.004 }); }
    } else {
      hit('snare', 'rim', 4, 0.5); if (!last) hit('snare', 'rim', 12, 0.5);
      if (b.i >= 2) hit('kick', 'kickH', 0, 0.75);
      if (b.i === 1) hit('dj', 'scratch', 8, 0.42, { take: cyc % 2 ? 1 : 0 });
    }
    const open = !drop && chance(sec === 'B' ? 0.4 : 0.22) ? pick([6, 14]) : -1;
    for (let s = 0; s < (drop ? 8 : 16); s += 2) {
      const v = (s % 4 === 0 ? 0.62 : 0.4) * (0.86 + rng() * 0.22) * (brk ? 0.6 : 1);
      if (s === open) hit('hat', 'hatO', s, 0.42, { len: 2 }); else hit('hat', 'hatC', s, v, { late: (rng() - 0.45) * 0.007 });
      if (chance(s === 6 || s === 14 ? 0.5 : 0.13) && s !== open) hit('hat', 'hatC', s + 1, 0.16 + rng() * 0.14, { late: rng() * 0.005 });
    }
    // the way out of a section
    if (last && !drop) { const f = pick([[[13, 0.32], [14, 0.6], [15, 0.8]], [[10, 0.35], [13, 0.5], [14, 0.72]], [[14, 0.5], [14.6, 0.62], [15.3, 0.82]]]); f.forEach(([s, v]) => hit('snare', 'snareH', s, v * 0.8)); }
    if (drop) { hit('dj', 'scratch', 12, 0.5, { take: pick([0, 1]) }); if (chance(0.5)) hit('kick', 'kickH', 15, 0.7); }
    if (b.i === 0 && n > 0 && sec !== 'C') hit('hat', 'crash', 0, 0.26);
    if (quad === 3 && !last && sec === 'A' && b.id !== 'A3' && chance(0.35)) hit('dj', 'scratch', 14, 0.34, { take: 3 });
    // bass, keys
    bassLine(sec === 'B' ? BASS.B : BASS.A, 0.95);
    const cp = sec === 'B' ? COMP.B : sec === 'C' ? [COMP.B[2]] : COMP.A;
    (b.i === 0 ? cp[0] : pick(cp)).forEach(([s, l, v]) => chord('keys', s, l, v * (b.id === 'A3' ? 0.8 : 1)));
    if ((b.id === 'A2' || b.id === 'C') && (b.i === 1 || b.i === 3 || b.i === 6)) (b.c === 'A7' ? LICK_A7 : LICKS[(b.i + cyc) % 4]).forEach(([s, m, l]) => note('keys', 'keys', s, m, l, 0.55, { late: 0.013 + rng() * 0.006 }));
    // horns: stabs in the second A and the B, a tune in the third A
    const stab = (s, len, v, fall) => c.h.forEach((m) => note('horn', 'horn', s, m, len, v, { late: 0.004 + rng() * 0.006, fall }));
    if (b.id === 'A2' && b.i % 2 === 0) { stab(6, 0.9, 0.5); stab(7, 2, 0.6, b.i === 4); }
    if (sec === 'B' && (b.i === 1 || b.i === 5)) { stab(8, 1, 0.5); stab(11, 1, 0.45); stab(14, 2.4, 0.6, true); }
    if (b.id === 'B2' && b.i === 3) stab(0, 9, 0.32);
    if (b.id === 'A3') TRUMPET[b.i].forEach(([s, m, l]) => { if (cyc % 2 === 0 || b.i < 4 || s < 8) note('horn', 'horn', s, m, l, 0.62, { late: 0.018 + rng() * 0.01, solo: true }); });
    return ev;
  }

  // fight ----------------------------------------------------------------------------------------
  // lanes ending in 1, 2, 3 are the layers that intensity() brings in
  const brk = sec === 'C';
  for (const [s, v] of brk ? [[0, 1], [7, 0.8], [10, 0.9]] : KICKS.F[quad]) if (!(last && s >= 12)) hit('kick', 'kickF', s, v);
  hit('snare', 'snareF', 4, 0.97, { late: 0.004 }); hit('snare', 'snareF', 12, 1, { late: 0.005 });
  for (const [s, p] of [[7, 0.4], [9, 0.6], [15, 0.55], [1, 0.25]]) if (chance(p)) hit('snare', 'ghost', s, 0.16 + rng() * 0.14, { late: 0.004 });
  if (!last) hit('drum3', 'kickF', 14, 0.55);
  hit('drum2', 'clap', 4, 0.5, { late: 0.002 }); hit('drum2', 'clap', 12, 0.55, { late: 0.002 });
  const open = chance(0.35) ? 14 : -1;
  for (let s = 0; s < 16; s += 2) {
    if (s === open) hit('hat', 'hatO', s, 0.45, { len: 2 }); else hit('hat', 'hatC', s, (s % 4 === 0 ? 0.66 : 0.46) * (0.88 + rng() * 0.2), { late: (rng() - 0.5) * 0.004 });
    hit('drum1', 'shaker', s + 1, 0.42 + rng() * 0.14, { late: -0.018 }); hit('drum1', 'shaker', s, 0.24, { late: -0.018 }); // beads arrive 18 ms after the hand moves
    if (s % 4 === 2) hit('drum3', 'hatO', s, 0.4, { len: 1.6 });
  }
  if (last) {
    pick([[[12.7, 0.5], [13.4, 0.6], [14, 0.75], [15, 0.9]], [[10, 0.5], [13, 0.6], [14, 0.8], [15, 0.7]]]).forEach(([s, v]) => hit('snare', 'snareF', s, v * 0.85));
    [[8, 0], [11, 0], [14, 1]].forEach(([s, take]) => hit('drum2', 'tom', s, 0.8, { take }));
  }
  if (b.i === 0 && n > 0) hit('hat', 'crash', 0, 0.38);
  if (!brk) bassLine(BASS.F, 1); else { note('bass', 'bass', 0, c.root, 6, 1, { late: 0.006 }); note('bass', 'bass', 10, c.fifth, 4, 0.85, { late: 0.006, from: c.fifth - 1 }); }
  if (!brk || b.i === 0) pick(COMP.F).forEach(([s, l, v]) => chord('piano', s, l, v));
  if (!brk) { // low octaves doubling the one make the floor shake a bit
    if (quad === 0) note('keys', 'piano', 0, c.root + 12, 3, 0.8, { late: 0.004 });
  }
  const stab = (s, len, v, fall) => c.h.forEach((m) => note('horn1', 'horn', s, m, len, v, { late: 0.003 + rng() * 0.005, fall }));
  if (b.id === 'A2' || b.id === 'A3' || b.i === 7) { if (b.i % 2 === 0) { stab(0, 1, 0.7); stab(3, 1.6, 0.62, b.i === 2); } else if (b.i % 4 === 3) { stab(10, 1, 0.6); stab(13, 1, 0.6); stab(14, 2, 0.72, true); } }
  if (sec === 'B' && b.i % 2 === 1) { stab(6, 1, 0.6); stab(7, 5, 0.5, true); }
  if (brk) { hit('dj', 'scratch', b.i % 2 ? 0 : 4, 0.5, { take: b.i % 2 ? 2 : 0 }); hit('dj', 'scratch', b.i % 2 ? 6 : 10, 0.5, { take: b.i % 2 ? 3 : 1 }); }
  else if (last || (quad === 3 && chance(0.5))) hit('dj', 'scratch', 8, 0.42, { take: pick([1, 2]) });
  const top = OSTI[b.c];
  [0, 3, 6, 9, 12, 14].forEach((s, k) => note('tense2', 'piano', s, top[k % 3], 1.3, k % 3 ? 0.42 : 0.55, { late: 0.003 }));
  if (b.i % 2 === 0) { note('tense2', 'strings', 0, 67, 31, 0.5); note('tense2', 'strings', 0, 68, 31, 0.4); }
  if (b.i % 2 === 0) note('tense3', 'strings', 0, 79, 31, 0.42);
  for (let s = 0; s < 16; s += 2) hit('drum3', 'tom', s, s % 4 ? 0.3 : 0.45, { take: 1 });
  return ev;
}

/** Seconds from the start of the bar to a step, swing included. */
function stepTime(F, s) {
  const e = 60 / F.bpm / 2, k = Math.floor(s / 2), r = s - k * 2; // r in 0..2: 1 is the swung sixteenth
  return (k + (r <= 1 ? r * F.swing : F.swing + (r - 1) * (1 - F.swing))) * e;
}

// lane: [level, pan, room send, pumped by the kick?, lowpass in Hz]
const LANES = {
  hall: { kick: [0.6, 0, 0], snare: [0.8, 0.03, 0.05], hat: [1.15, 0.2, 0.02], bass: [0.54, 0, 0, 1], keys: [0.2, -0.08, 0.16, 1], horn: [0.25, 0.3, 0.3, 1], dj: [0.42, -0.3, 0.12, 1] },
  fight: {
    kick: [0.56, 0, 0], snare: [0.62, 0.02, 0.06], hat: [0.72, 0.2, 0.02], bass: [0.44, 0, 0, 1], keys: [0.42, -0.15, 0.12, 1], dj: [0.55, -0.3, 0.12, 1],
    drum1: [0.42, -0.3, 0.03], horn1: [0.27, 0.28, 0.25, 1], drum2: [0.4, 0.1, 0.1], tense2: [0.3, 0.2, 0.3, 1], drum3: [0.3, -0.1, 0.06], tense3: [0.36, -0.3, 0.35, 1],
  },
};
LANES.title = LANES.hall;
const TRIM = { hall: 0.66, title: 0.7, fight: 0.7 };
// how each layer opens as intensity goes 0..1
const LAYER = { 1: (i) => clamp((i - 0.12) / 0.3, 0, 1), 2: (i) => clamp((i - 0.4) / 0.3, 0, 1), 3: (i) => clamp((i - 0.7) / 0.25, 0, 1) };
// How everyone talks: nonsense syllables that follow the written words. f: pitch in Hz, form: size of the mouth (over 1 is a
// smaller head), air: breath, tune: how far the pitch wanders, end: where it goes by the end of a line, len: seconds a syllable,
// shake: [Hz, depth] wobble, chip: how much plain computer beep is mixed in, only: a single vowel (pigeons).
const MOUTH = {
  bidwell: { f: 104, form: 0.9, air: 0.5, tune: 0.04, end: -0.12, len: 0.12 },
  tick: { f: 262, form: 1.14, air: 0.16, tune: 0.16, end: 0.14, len: 0.062 }, polly: { f: 232, form: 1.1, air: 0.1, tune: 0.32, end: 0.06, len: 0.085 },
  river: { f: 135, form: 1.02, air: 0.3, tune: 0.04, end: -0.05, len: 0.1 }, jack: { f: 126, form: 0.92, air: 0.75, tune: 0.2, end: -0.08, len: 0.1, shake: [31, 0.3], gain: 1.15 },
  nano: { f: 216, form: 1.08, air: 0.04, tune: 0.03, end: 0, len: 0.05, chip: 0.55 }, max: { f: 170, form: 1, air: 0.2, tune: 0.1, end: -0.24, len: 0.095 },
  lemma: { f: 345, form: 1.32, air: 0.12, tune: 0.14, end: 0.1, len: 0.072 }, cass: { f: 180, form: 1.05, air: 0.95, tune: 0.08, end: -0.2, len: 0.13, shake: [5, 0.18] },
  moe: { f: 184, form: 1.02, air: 0.18, tune: 0.36, end: 0.16, len: 0.075, gain: 1.15 }, lenny: { f: 150, form: 0.98, air: 0.12, tune: 0.27, end: 0.2, len: 0.082 },
  vega: { f: 204, form: 1.04, air: 0.5, tune: 0.14, end: -0.1, len: 0.088, shake: [7, 0.22] },
  biglot: { f: 88, form: 0.8, air: 0.3, tune: 0.07, end: -0.1, len: 0.13, gain: 1.25 }, dot: { f: 440, form: 1.5, air: 0, tune: 0.5, end: 0, len: 0.07, chip: 1, gain: 0.65 },
  gary: { f: 300, form: 1.1, air: 0.3, tune: 0.1, end: -0.16, len: 0.12, shake: [27, 0.75], only: 'oo' },
};
const SAYS = { a: 'ah', e: 'eh', i: 'eh', o: 'oh', u: 'uh', y: 'eh', w: 'oo' }, SOUNDS = ['ah', 'eh', 'oh', 'uh', 'oo'];
for (const [key, m] of Object.entries(MOUTH)) {
  // ten takes: each vowel with a soft start, then each with a hard one (after t, k, s and the like)
  CRATE['mouth-' + key] = function* (r) {
    const out = [];
    for (const hard of [0, 1]) for (const v of SOUNDS) {
      const n = m.len, x = norm(voice(n, (t) => m.f * (1.07 - (0.12 * t) / n), m.only || v, m.air, r, SR, m.form), 1);
      if (m.chip) { shape(x, () => 1 - m.chip); add(x, chip(n, m.f, 0.4, 0.25), m.chip); }
      if (m.shake) shape(x, (t) => 1 - m.shake[1] * (0.5 + 0.5 * Math.sin(TAU * m.shake[0] * t)));
      shape(x, (t) => Math.min(1, t / (hard ? 0.003 : 0.012)) * Math.min(1, (n - t) / (n * 0.45)));
      if (hard && !m.only) add(x, hiss(r, 0.024, 3100 * m.form, 0.8, 0.007), 0.35);
      out.push(tidy(norm(grit(norm(x, 1), 18000, 9), 0.9), 0.001, 0.012)); yield;
    }
    return out;
  };
}
const KIT = {
  hall: ['kickH', 'snareH', 'ghost', 'rim', 'hatC', 'hatO', 'tamb', 'crash', 'bass', 'keys', 'horn', 'scratch', 'crackle'],
  title: ['keys', 'crackle', 'bass', 'kickH', 'rim', 'hatC', 'horn', 'scratch'],
  fight: ['kickF', 'snareF', 'ghost', 'hatC', 'hatO', 'shaker', 'clap', 'tom', 'crash', 'bass', 'piano', 'horn', 'strings', 'scratch', 'crackle'],
};

// ---------------------------------------------------------------------------------------------------
// The other rooms, and the tapes you can win for the hall. Same idea as above, with chords worked out from their
// names: 'F:m9' is F minor ninth. Each room gives tempo, swing, form, instruments, mixer lanes and play(q), which
// writes one bar. All tunes are written for this game.
// ---------------------------------------------------------------------------------------------------
const ROOT = { G: 31, Ab: 32, A: 33, Bb: 34, B: 35, C: 36, 'C#': 37, Db: 37, D: 38, Eb: 39, E: 40, F: 41, Gb: 42, 'F#': 42 };
// third, fifth, seventh for the bass; v: left-hand voicing without the root; h: three-note stab; deg: the seven-note scale; more: extra colours
const KIND = {
  m9:    { b: [3, 7, 10], v: [3, 7, 10, 14], h: [3, 7, 10], deg: [0, 2, 3, 5, 7, 9, 10] },
  m9a:   { b: [3, 7, 10], v: [3, 7, 10, 14], h: [3, 7, 10], deg: [0, 2, 3, 5, 7, 8, 10] },
  m7p:   { b: [3, 7, 10], v: [3, 7, 10, 5], h: [3, 7, 10], deg: [0, 1, 3, 5, 7, 8, 10] },
  m6:    { b: [3, 7, 9], v: [3, 7, 9, 2], h: [3, 7, 9], deg: [0, 2, 3, 5, 7, 9, 11], more: [10] },
  half:  { b: [3, 6, 10], v: [3, 6, 10, 0], h: [3, 6, 10], deg: [0, 1, 3, 5, 6, 8, 10] },
  maj9:  { b: [4, 7, 11], v: [4, 7, 11, 2], h: [4, 7, 9], deg: [0, 2, 4, 5, 7, 9, 11] },
  maj9L: { b: [4, 7, 11], v: [4, 7, 11, 2], h: [4, 7, 9], deg: [0, 2, 4, 6, 7, 9, 11] },
  13:    { b: [4, 7, 10], v: [4, 9, 10, 2], h: [4, 7, 9], deg: [0, 2, 4, 5, 7, 9, 10] },
  sus:   { b: [5, 7, 10], v: [5, 7, 10, 2], h: [5, 7, 10], deg: [0, 2, 4, 5, 7, 9, 10] },
  alt:   { b: [4, 7, 10], v: [4, 10, 1, 8], h: [4, 8, 10], deg: [0, 1, 4, 5, 7, 8, 10], more: [3] },
};
/** Put pitch classes into the octave above lo, in close position, so neighbouring chords move by small steps. */
function close(pcs, lo) {
  const v = pcs.map((p) => lo + ((((p - lo) % 12) + 12) % 12)).sort((a, b) => a - b);
  if (v[v.length - 1] - v[v.length - 2] === 1) { v[v.length - 2] -= 12; v.sort((a, b) => a - b); if (v[0] < lo - 3) v.push(v.shift() + 24), v.sort((a, b) => a - b); } // no semitone on top
  return v;
}
function chordNamed(name) {
  if (CH[name]) return name;
  const [r, k] = name.split(':'), R = ROOT[r], K = KIND[k], low = (i) => (R + i <= 45 ? R + i : R + i - 12), pc = (i) => (R + i) % 12;
  CH[name] = { root: R, third: low(K.b[0]), fifth: low(K.b[1]), sev: low(K.b[2]), v: close(K.v.map(pc), 53), h: close(K.h.map(pc), 62), deg: K.deg, scale: [...K.deg, ...(K.more || [])].map(pc) };
  return name;
}
const bars = (s) => s.trim().split(/\s+/);

// what the players do. q holds the bar being written, see compose()
const kicks = (q, inst, pats, vel = 1, x = {}) => pats[q.b.i % pats.length].forEach(([s, v]) => { if (!(q.last && s > 12)) q.hit('kick', inst, s, v * vel, x); });
const back = (q, inst, v = 0.97, steps = [4, 12]) => steps.forEach((s) => q.hit('snare', inst, s, v, { late: 0.006 }));
const ghosts = (q, p = 1, v = 0.2) => { for (const [s, k] of [[7, 0.45], [9, 0.55], [15, 0.45], [1, 0.2]]) if (q.chance(k * p)) q.hit('snare', 'ghost', s, v * (0.7 + q.rng() * 0.6), { late: 0.005 }); };
function hats(q, { step = 2, hi = 0.62, lo = 0.4, open = 0.25, off = 0.18, inst = 'hatC' } = {}) {
  const o = q.chance(open) ? q.pick([6, 14]) : -1;
  for (let s = 0; s < 16; s += step) {
    if (s === o) q.hit('hat', 'hatO', s, hi * 0.7, { len: 2 }); else if (s !== o + 1) q.hit('hat', inst, s, (s % 4 === 0 ? hi : s % 2 ? lo * 0.6 : lo) * (0.88 + q.rng() * 0.2), { late: q.rng() * 0.004 });
    if (step === 2 && s !== o && q.chance(off)) q.hit('hat', inst, s + 1, lo * 0.5, { late: q.rng() * 0.005 });
  }
}
/** A written melody: one list of [step, midi, length] per bar. */
const tune = (q, lane, inst, table, v, x = {}) => (table[q.b.i % table.length] || []).forEach(([s, m, l]) => q.note(lane, inst, s, m + (x.up || 0), l, v * (0.92 + q.rng() * 0.1), { late: 0.012, solo: true }));
/** A figure in scale steps from the chord's root ([step, degree, length]), so it follows the harmony. lo: lowest home note. */
function figure(q, lane, inst, cells, lo, v) {
  const base = lo + ((((q.c.root - lo) % 12) + 12) % 12);
  for (const [s, d, l, a = 1] of cells) q.note(lane, inst, s, base + q.c.deg[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7), l, v * a * (0.92 + q.rng() * 0.1), { late: 0.006 });
}
const stab = (q, lane, inst, s, len, v, { notes = q.c.h, fall } = {}) => notes.forEach((m) => q.note(lane, inst, s, m, len, v, { late: 0.004 + q.rng() * 0.005, fall }));
const comp = (q, inst, pats, v, lane = 'keys', notes) => q.pick(pats).forEach(([s, l, a]) => q.chord(inst, s, l, a * v, notes, lane));
const turn = (q, inst, v = 0.75) => q.pick([[[13, 0.4], [14, 0.7], [15, 0.9]], [[10, 0.4], [13, 0.6], [15, 0.9]], [[14, 0.6], [14.7, 0.75], [15.3, 0.9]]]).forEach(([s, a]) => q.hit('snare', inst, s, a * v));

/** The same chord with no two notes a semitone apart low down: the lower one goes up an octave. For organs and long pads. */
const open = (c) => { const v = [...c.v]; for (let i = 0; i < v.length - 1; i++) if (v[i + 1] - v[i] === 1) { v.push(v.splice(i, 1)[0] + 12); break; } return v.sort((a, b) => a - b); };
/** Scale steps that stay clear of a held chord: over minor ninths and suspended chords the third becomes the fourth. minor: false for the bass. */
const easy = (c, cells, minor = true) => { const t = (c.third - c.root + 12) % 12; return cells.map(([s, d, ...r]) => [s, ((d % 7) + 7) % 7 === 2 && (t === 5 || (minor && t === 3)) ? d + 1 : d, ...r]); };
/** A held chord with nothing a semitone from itself or from the notes sung over it, in the same octave or the next. */
const under = (c, sung = []) => {
  const v = open(c), rub = (a, z) => Math.abs(a - z) === 1 || Math.abs(a - z) === 13;
  for (let i = 0; i < v.length; i++) for (let j = 0; j < v.length; j++) if (v[j] - v[i] === 13) { v[i] += 12; v[j] -= 12; } // a ninth under its third: swap their octaves
  return v.sort((a, z) => a - z).filter((m) => !sung.some((s) => rub(m, s)));
};
/** The notes that figure() would play for these cells. */
const inScale = (c, cells, lo) => { const base = lo + ((((c.root - lo) % 12) + 12) % 12); return cells.map(([, d]) => base + c.deg[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)); };

const ROOMS = {
  // A minor. An eighties drum machine in a basement gym: the kick is tuned to the key.
  weights: {
    bpm: 74, swing: 0.53, trim: 0.7, crackle: 0.08,
    form: [['A', 'A:m9a A:m9a F:maj9L E:alt A:m9a A:m9a F:maj9L G:13'], ['A2', 'A:m9a A:m9a F:maj9L E:alt A:m9a A:m9a F:maj9L G:13'], ['B', 'D:m9 D:m9 A:m9a A:m9a F:maj9L G:13 A:m9a E:alt'],
      ['A3', 'A:m9a A:m9a F:maj9L E:alt A:m9a A:m9a F:maj9L G:13'], ['C', 'A:m9a A:m9a Bb:maj9L E:alt'], ['B2', 'D:m9 D:m9 A:m9a A:m9a F:maj9L G:13 A:m9a E:alt']],
    kit: ['boom', 'snareB', 'clap', 'cow', 'hatC', 'hatO', 'crash', 'tom', 'sub', 'brass', 'dusty', 'scratch', 'crackle'],
    lanes: { kick: [0.52, 0, 0], snare: [0.66, 0, 0.05], hat: [1.15, 0.2, 0.02], perc: [0.36, -0.35, 0.08], bass: [0.3, 0, 0, 1], keys: [0.21, -0.1, 0.2, 1], brass: [0.38, 0.12, 0.14, 1], lead: [0.36, 0.25, 0.25, 1, 2600], dj: [0.4, -0.3, 0.12, 1] },
    riff: [[[0, 57, 1.6], [3, 57, 0.9], [6, 60, 1.6], [8, 57, 3]], [[10, 55, 1.6], [12, 52, 3]], [[0, 57, 1.6], [3, 57, 0.9], [6, 60, 1.6], [8, 53, 4]], [[8, 52, 1.6], [10, 52, 0.9], [12, 56, 3]],
      [[0, 57, 1.6], [3, 57, 0.9], [6, 60, 1.6], [8, 57, 3]], [[10, 55, 1.6], [12, 52, 3]], [[0, 57, 1.6], [3, 57, 0.9], [6, 60, 1.6], [8, 53, 4]], [[8, 50, 1.6], [10, 50, 0.9], [12, 53, 3]]],
    song: [[[0, 69, 5], [6, 72, 1.6], [8, 74, 7]], [[4, 77, 3], [8, 76, 2], [11, 74, 4]], [[0, 72, 5], [6, 71, 1.6], [8, 69, 7]], [[8, 67, 3], [12, 64, 3.6]], [[0, 69, 5], [6, 71, 1.6], [8, 72, 7]], [[0, 74, 5], [6, 72, 1.6], [8, 71, 7]], [[0, 69, 10]], [[4, 68, 3], [8, 71, 3], [12, 74, 3]]],
    play(q) {
      const { b, sec, last } = q, brk = sec === 'C';
      kicks(q, 'boom', brk ? [[[0, 1]], [[0, 0.9], [10, 0.7]]] : [[[0, 1], [10, 0.85]], [[0, 1], [7, 0.65], [10, 0.85]], [[0, 1], [3, 0.6], [10, 0.9]], [[0, 1], [10, 0.9], [14, 0.6]]]);
      back(q, 'snareB', brk ? 0.75 : 1, brk ? [12] : [4, 12]);
      if (!brk) hats(q, { step: b.id === 'A' ? 2 : 1, hi: 0.55, lo: 0.4, open: 0.3 }); else [0, 4, 8, 12].forEach((s) => q.hit('hat', 'hatC', s, 0.4));
      if (b.i % 4 === 3 && !brk) [14, 14.33, 14.66, 15, 15.33, 15.66].forEach((s, k) => q.hit('hat', 'hatC', s, 0.25 + k * 0.05)); // the programmed roll
      if (sec === 'B') q.hit('perc', 'clap', 12, 0.8, { late: 0.004 });
      if (b.id === 'A3' || (b.id === 'A2' && b.i > 3)) [0, 3, 6, 11].forEach((s) => q.hit('perc', 'cow', s, s ? 0.42 : 0.6));
      if (last) [[8, 0], [11, 0], [14, 1]].forEach(([s, take]) => q.hit('perc', 'tom', s, 1, { take }));
      if (b.i === 0 && q.n) q.hit('hat', 'crash', 0, 0.22);
      q.bassLine(sec === 'B' ? [[[0, 'R', 6], [8, 'R', 1.6, 0.8], [10, '5', 5]], [[0, 'R', 9], [10, '7', 2, 0.8], [14, '>', 1.8, 0.8]]] : [[[0, 'R', 7], [10, 'R', 4, 0.9]], [[0, 'R', 5], [7, 'R', 2, 0.7], [10, '5', 3], [14, '>', 1.8, 0.8]]], 0.9, 'sub');
      q.chord('dusty', 0, 15, brk ? 0.85 : 0.6);
      if (b.id === 'A' ? b.i > 3 : sec === 'A') tune(q, 'brass', 'brass', this.riff, b.id === 'A3' && q.odd ? 0.5 : 0.75);
      if (sec === 'B' && !(b.id === 'B' && q.odd)) tune(q, 'lead', 'dusty', this.song, 0.7);
      if (brk && b.i % 2) q.hit('dj', 'scratch', 8, 0.5, { take: b.i > 1 ? 2 : 1 });
    },
  },
  // F minor. One in the morning, four players left at the table, the drummer has only brushes.
  cards: {
    bpm: 80, swing: 0.655, trim: 0.74, crackle: 0.2, tone: 2600,
    form: [['A', 'F:m9 Db:maj9L G:half C:alt F:m9 Ab:maj9 Db:maj9L C:alt'], ['A2', 'F:m9 Db:maj9L G:half C:alt F:m9 Ab:maj9 Db:maj9L C:alt'], ['B', 'Bb:m9 Bb:m9 F:m9 F:m9 Db:maj9L Eb:13 G:half C:alt'],
      ['A3', 'F:m9 Db:maj9L G:half C:alt F:m9 Ab:maj9 Db:maj9L C:alt'], ['B2', 'Bb:m9 Bb:m9 F:m9 F:m9 Db:maj9L Eb:13 G:half C:alt'], ['C', 'F:m9 Gb:maj9L F:m9 C:alt']],
    kit: ['kickH', 'brush', 'ride', 'hatC', 'rim', 'bass', 'keys', 'horn', 'crackle'],
    lanes: { kick: [0.54, 0, 0], snare: [0.72, 0.1, 0.08], hat: [0.62, 0.3, 0.05], bass: [0.62, 0, 0.02, 1], keys: [0.16, -0.1, 0.18, 1], lead: [0.25, -0.05, 0.2, 1, 3600], horn: [0.24, 0.3, 0.4, 1, 2600] },
    solo: [[[2, 72, 1], [3, 75, 2], [6, 72, 1], [7, 70, 1], [8, 68, 5]], [[4, 72, 1], [6, 70, 1], [7, 68, 1], [8, 65, 5]], [[2, 70, 1], [3, 73, 2], [6, 70, 1], [7, 68, 1], [8, 65, 4]], [[4, 64, 2], [7, 67, 1], [8, 70, 2], [11, 68, 1], [12, 64, 3]],
      [[0, 68, 2.4], [3, 72, 1], [4, 75, 6]], [[3, 75, 1], [4, 79, 2], [7, 77, 1], [8, 75, 5]], [[2, 77, 1], [3, 75, 1], [4, 72, 3], [8, 70, 1], [10, 68, 4]], [[4, 70, 1], [6, 68, 1], [7, 67, 1], [8, 64, 5]]],
    song: [[[4, 73, 3], [8, 77, 7]], [[4, 75, 2], [7, 73, 1], [8, 72, 6]], [[4, 68, 3], [8, 72, 7]], [[6, 70, 1.6], [8, 67, 6]], [[2, 65, 2], [4, 68, 3], [8, 72, 6]], [[4, 73, 3], [8, 70, 6]], [[2, 65, 2], [4, 70, 3], [8, 73, 6]], [[4, 72, 3], [8, 70, 1.6], [10, 67, 5]]],
    play(q) {
      const { b, sec } = q, brk = sec === 'C';
      kicks(q, 'kickH', [[[0, 0.8], [10, 0.5]], [[0, 0.75], [7, 0.4]], [[0, 0.8], [10, 0.5]], [[0, 0.75], [15, 0.45]]], brk ? 0.7 : 1);
      [0, 8].forEach((s) => q.hit('snare', 'brush', s, 0.34, { take: 0 }));
      if (!brk) back(q, 'brush', 0.8, [4, 12]); else q.hit('snare', 'rim', 12, 0.3);
      if (q.chance(0.35)) q.hit('snare', 'brush', q.pick([7, 11, 15]), 0.32, { take: 2 });
      [4, 12].forEach((s) => q.hit('hat', 'hatC', s, 0.26));
      if (sec !== 'A' || b.id !== 'A') [0, 4, 7, 8, 12, 15].forEach((s) => q.hit('hat', 'ride', s, (s % 8 === 4 ? 0.42 : s % 4 ? 0.2 : 0.3) * (0.9 + q.rng() * 0.2)));
      q.bassLine(sec === 'B' ? [[[0, 'R', 3.6], [4, '3', 3.5, 0.9], [8, '5', 3.6], [12, '>', 3, 0.85]], [[0, 'R', 3.6], [4, '5', 3.5, 0.9], [8, '7', 3.6, 0.95], [11, '5', 0.8, 0.5], [12, '>', 3, 0.85]], [[0, '8', 3.6, 0.9], [4, '7', 3.5, 0.9], [8, '5', 3.6], [12, '>', 3, 0.85]]]
        : [[[0, 'R', 6.4], [7, '5', 0.9, 0.55], [8, '5', 5, 0.9], [15, '>', 0.9, 0.6]], [[0, 'R', 6.4], [8, '3', 3.6, 0.85], [12, '>', 3, 0.8]], [[0, 'R', 9], [10, '7', 1.8, 0.7], [12, '5', 3, 0.8]]], 0.95);
      comp(q, 'keys', b.id === 'A2' ? [[[0, 12, 0.6]], [[3, 10, 0.55]]] : [[[0, 10, 0.8], [11, 3, 0.45]], [[3, 4, 0.6], [8, 7, 0.65]], [[0, 3, 0.7], [7, 8, 0.6]], [[7, 1, 0.5], [8, 7, 0.65]]], 1);
      if (b.id === 'A2' || (b.id === 'A' && q.odd && b.i > 3)) tune(q, 'lead', 'keys', this.solo, 0.75);
      if (b.id === (q.odd ? 'B' : 'B2')) tune(q, 'horn', 'horn', this.song, 0.6);
      if (b.id === 'A3' && b.i % 2) figure(q, 'lead', 'keys', q.pick([[[8, 4, 1], [10, 2, 1], [11, 1, 1], [12, 0, 3]], [[6, 0, 1], [7, 2, 1], [8, 4, 4]], [[10, 6, 1], [11, 4, 1], [12, 2, 3]]]), 65, 0.55);
    },
  },
  // C Lydian: the raised fourth keeps asking a question. Four bars of a music box over a dusty beat.
  lab: {
    bpm: 91, swing: 0.6, trim: 0.8, crackle: 0.16,
    form: [['A', 'C:maj9L B:m7p C:maj9L D:13 C:maj9L B:m7p Eb:maj9L D:13'], ['A2', 'C:maj9L B:m7p C:maj9L D:13 C:maj9L B:m7p Eb:maj9L D:13'], ['B', 'A:m9 A:m9 B:m7p B:m7p Eb:maj9L Eb:maj9L D:sus D:13'],
      ['A3', 'C:maj9L B:m7p C:maj9L D:13 C:maj9L B:m7p Eb:maj9L D:13'], ['C', 'Eb:maj9L Eb:maj9L D:sus D:sus'], ['B2', 'A:m9 A:m9 B:m7p B:m7p Eb:maj9L Eb:maj9L D:sus D:13']],
    kit: ['kickH', 'snareH', 'ghost', 'rim', 'hatC', 'hatO', 'shaker', 'bass', 'glock', 'dusty', 'scratch', 'crackle'],
    lanes: { kick: [0.56, 0, 0], snare: [0.6, 0.03, 0.05], hat: [0.85, 0.2, 0.02], perc: [0.5, -0.3, 0.03], bass: [0.56, 0, 0, 1], pad: [0.17, -0.1, 0.2, 1, 2200], glock: [0.2, 0.25, 0.4, 1], lead: [0.3, -0.15, 0.25, 1, 3000], dj: [0.36, -0.3, 0.12, 1] },
    bells: [[[0, 76, 1], [2, 79, 1], [3, 83, 3], [10, 78, 1], [12, 79, 3]], [[0, 78, 1], [2, 74, 1], [3, 81, 3], [11, 78, 1], [12, 76, 2]], [[0, 76, 1], [2, 79, 1], [3, 83, 2], [6, 86, 2], [9, 88, 4]], [[0, 86, 1], [2, 83, 1], [4, 81, 1], [6, 78, 4], [12, 81, 1], [14, 84, 1]],
      [[0, 76, 1], [2, 79, 1], [3, 83, 3], [10, 78, 1], [12, 79, 3]], [[0, 78, 1], [2, 74, 1], [3, 81, 3], [11, 83, 1], [12, 86, 2]], [[0, 87, 2], [3, 86, 1], [4, 82, 2], [7, 81, 1], [8, 79, 4]], [[2, 78, 1], [4, 81, 1], [6, 84, 1], [8, 83, 4]]],
    song: [[[0, 64, 5], [6, 67, 1.6], [8, 72, 6]], [[2, 71, 1.6], [4, 69, 3], [8, 67, 6]], [[0, 66, 5], [6, 69, 1.6], [8, 74, 6]], [[2, 72, 1.6], [4, 71, 3], [8, 66, 6]], [[0, 67, 5], [6, 70, 1.6], [8, 74, 6]], [[2, 72, 1.6], [4, 70, 3], [8, 69, 6]], [[0, 67, 5], [6, 69, 1.6], [8, 72, 6]], [[0, 71, 3], [4, 69, 3], [8, 66, 6]]],
    play(q) {
      const { b, sec, last } = q, brk = sec === 'C';
      if (!brk) { kicks(q, 'kickH', [[[0, 1], [6, 0.65], [10, 0.9]], [[0, 1], [9, 0.7]], [[0, 1], [6, 0.65], [10, 0.9]], [[0, 1], [3, 0.6], [9, 0.8]]]); back(q, 'snareH', 0.92); ghosts(q); hats(q); }
      else { q.hit('snare', 'rim', 4, 0.5); q.hit('snare', 'rim', 11, 0.35); q.hit('snare', 'rim', 14, 0.4); if (b.i > 1) q.hit('kick', 'kickH', 0, 0.8); }
      if (last && !brk) turn(q, 'snareH', 0.6);
      if (sec === 'B') for (let s = 0; s < 16; s++) q.hit('perc', 'shaker', s, s % 4 === 2 ? 0.5 : 0.24, { late: -0.018 });
      q.bassLine([[[0, 'R', 3], [6, '5', 1.6, 0.8], [8, 'R', 1.6, 0.7], [10, '7', 3, 0.9]], [[0, 'R', 5], [9, '3', 1, 0.7], [10, '5', 3, 0.9], [14, '>', 1.8, 0.8]], [[0, 'R', 3], [3, '8', 1, 0.6], [6, '7', 3, 0.85], [10, '5', 4]]], 0.92);
      q.chord('dusty', brk ? 0 : 3, brk ? 15 : 11, 0.75, undefined, 'pad');
      if (sec === 'A' && (b.id !== 'A' || b.i > 3 || q.n > 7)) tune(q, 'glock', 'glock', this.bells, b.id === 'A3' && q.odd ? 0.45 : 0.85);
      if (sec === 'B' || brk) figure(q, 'glock', 'glock', [[2, 2, 1], [5, 4, 1], [8, 6, 1], [11, 4, 1], [14, 8, 1.6]], 76, brk ? 0.75 : 0.4); // threes, like something ticking over
      if (sec === 'B') tune(q, 'lead', 'dusty', this.song, 0.75);
      if (b.id === 'A3' && b.i % 2) figure(q, 'lead', 'dusty', [[6, 4, 1], [7, 3, 1], [8, 2, 2], [11, 0, 3]], 60, 0.6);
      if (b.i === 3 && b.id === 'A2') q.hit('dj', 'scratch', 12, 0.4, { take: 0 });
    },
  },
  // G minor with a raised seventh. Somebody tiptoeing towards a safe; the clavinet is the one who will trip.
  options: {
    bpm: 94, swing: 0.57, trim: 0.8, crackle: 0.1,
    form: [['A', 'G:m6 G:m6 C:m9 D:alt G:m6 G:m6 Ab:maj9L D:alt'], ['A2', 'G:m6 G:m6 C:m9 D:alt G:m6 G:m6 Ab:maj9L D:alt'], ['B', 'Eb:maj9L Eb:maj9L C:m9 C:m9 Ab:maj9L Ab:maj9L D:alt D:alt'],
      ['A3', 'G:m6 G:m6 C:m9 D:alt G:m6 G:m6 Ab:maj9L D:alt'], ['C', 'G:m6 Ab:maj9L G:m6 D:alt'], ['B2', 'Eb:maj9L Eb:maj9L C:m9 C:m9 Ab:maj9L Ab:maj9L D:alt D:alt']],
    kit: ['kickF', 'snareH', 'ghost', 'rim', 'hatC', 'hatO', 'tamb', 'bass', 'pizz', 'clav', 'strings', 'horn', 'scratch', 'crackle'],
    lanes: { kick: [0.5, 0, 0], snare: [0.62, 0.03, 0.05], hat: [0.8, 0.2, 0.02], perc: [0.4, -0.3, 0.05], bass: [0.52, 0, 0, 1], pizz: [0.75, 0.18, 0.25, 1], clav: [0.5, -0.25, 0.08, 1, 3200], pad: [0.3, 0.1, 0.35, 1, 2400], horn: [0.2, 0.3, 0.25, 1], dj: [0.38, -0.3, 0.12, 1] },
    tip: [[[0, 0, 0.8], [2, 2, 0.8], [3, 1, 0.8], [6, -1, 0.8], [7, 0, 1.2], [10, 4, 0.8, 0.8], [12, 3, 0.8, 0.7], [14, 2, 0.8, 0.8]], [[0, 0, 0.8], [2, 2, 0.8], [3, 4, 0.8], [6, 5, 0.8], [7, 4, 1.6], [11, 2, 0.8, 0.7], [12, 1, 0.8, 0.8]],
      [[0, 4, 0.8], [2, 2, 0.8], [3, 4, 0.8], [6, 1, 0.8], [7, 2, 1.2], [10, 0, 0.8, 0.8], [14, 0, 0.8, 0.6]], [[2, 0, 0.8], [4, 1, 0.8], [6, 2, 0.8], [8, 3, 0.8], [10, 4, 0.8], [12, 6, 1.6]]],
    funk: [[[0, 0, 0.9], [3, 0, 0.6, 0.7], [6, 2, 0.8], [7, 0, 0.6, 0.6], [10, 3, 0.8], [11, 2, 0.6, 0.7], [14, 0, 0.7, 0.8]], [[0, 0, 0.9], [5, 4, 0.6, 0.7], [6, 6, 0.8], [8, 7, 0.9], [11, 4, 0.6, 0.7], [13, 2, 0.6, 0.6], [14, 3, 0.7, 0.8]]],
    play(q) {
      const { b, sec, last } = q, brk = sec === 'C';
      if (!brk) { kicks(q, 'kickF', [[[0, 1], [7, 0.7], [11, 0.85]], [[0, 1], [6, 0.7], [9, 0.8]], [[0, 1], [7, 0.7], [11, 0.85]], [[0, 1], [2, 0.6], [10, 0.9]]]); back(q, b.id === 'A' ? 'rim' : 'snareH', b.id === 'A' ? 0.8 : 0.92); if (b.id !== 'A') ghosts(q, 0.9); hats(q, { hi: 0.55, lo: 0.42 }); }
      else [0, 4, 8, 12].forEach((s) => q.hit('snare', 'rim', s, 0.4));
      if (last && !brk) turn(q, 'snareH', 0.6);
      if (sec === 'B') { q.hit('perc', 'tamb', 4, 0.6); q.hit('perc', 'tamb', 12, 0.65); }
      if (!brk) q.bassLine([[[0, 'R', 2], [3, '5', 1.2, 0.75], [7, 'R', 1.6, 0.85], [11, '3', 1.6, 0.85], [14, '5', 1.4, 0.75]], [[0, 'R', 3], [6, '7', 1.6, 0.8], [9, '5', 2.4, 0.85], [14, '>', 1.6, 0.8]]], 0.95); else q.note('bass', 'bass', 0, q.c.root, 5, 0.8, {});
      if (sec === 'A' || brk) figure(q, 'pizz', 'pizz', this.tip[(b.i + (q.odd && b.id === 'A3' ? 1 : 0)) % 4], 65, 0.85);
      if (brk) q.chord('pizz', 8, 1, 0.5, undefined, 'pizz');
      if (sec === 'B' || b.id === 'A3') figure(q, 'clav', 'clav', this.funk[b.i % 2], 50, sec === 'B' ? 0.9 : 0.6);
      if (sec === 'B') { [2, 6, 10, 13].forEach((s, k) => q.chance(0.8) && q.chord('pizz', s, 0.8, k % 2 ? 0.34 : 0.42, q.c.v.map((m) => m + 12), 'pizz')); if (b.i % 2 === 0) q.c.v.slice(1, 3).forEach((m) => q.note('pad', 'strings', 0, m + 12, 30, 0.34)); }
      if (b.id === 'A2' && b.i % 4 === 3) { stab(q, 'horn', 'horn', 11, 0.9, 0.6); stab(q, 'horn', 'horn', 14, 1.6, 0.7, { fall: true }); }
      if (brk && b.i === 3) q.hit('dj', 'scratch', 12, 0.45, { take: 1 });
    },
  },
  // B minor. A cheap console in the corner of the hall wired into somebody's drum machine.
  arcade: {
    bpm: 104, swing: 0.55, trim: 0.72, crackle: 0.05,
    form: [['A', 'B:m9a G:maj9L E:m9 F#:alt B:m9a G:maj9L A:13 B:m9a'], ['A2', 'B:m9a G:maj9L E:m9 F#:alt B:m9a G:maj9L A:13 B:m9a'], ['B', 'G:maj9L G:maj9L D:maj9 D:maj9 E:m9 E:m9 F#:alt F#:alt'],
      ['A3', 'B:m9a G:maj9L E:m9 F#:alt B:m9a G:maj9L A:13 B:m9a'], ['C', 'B:m9a B:m9a C:maj9L F#:alt'], ['B2', 'G:maj9L G:maj9L D:maj9 D:maj9 E:m9 E:m9 F#:alt F#:alt']],
    kit: ['kickF', 'snareF', 'ghost', 'hatC', 'hatO', 'tamb', 'crash', 'tri8', 'lead8', 'scratch', 'crackle'],
    lanes: { kick: [0.52, 0, 0], snare: [0.56, 0.03, 0.05], hat: [0.95, 0.2, 0.02], perc: [0.55, -0.3, 0.05], bass: [0.4, 0, 0, 1, 1500], arp: [0.24, -0.3, 0.12, 1, 2800], lead: [0.3, 0.15, 0.2, 1, 3800], dj: [0.42, -0.3, 0.12, 1] },
    hook: [[[0, 71, 0.9], [2, 74, 0.9], [3, 78, 2], [6, 76, 0.9], [7, 74, 0.9], [8, 73, 2], [11, 74, 0.9], [12, 71, 3]], [[0, 71, 0.9], [2, 74, 0.9], [3, 79, 2], [6, 78, 1.6], [8, 74, 5]], [[0, 76, 0.9], [2, 79, 0.9], [3, 83, 2], [6, 81, 0.9], [7, 79, 0.9], [8, 78, 2], [11, 76, 4]], [[0, 73, 0.9], [2, 76, 1.6], [4, 79, 2], [7, 78, 0.9], [8, 73, 1.6], [10, 70, 4]],
      [[0, 71, 0.9], [2, 74, 0.9], [3, 78, 2], [6, 76, 0.9], [7, 78, 0.9], [8, 79, 2], [11, 78, 0.9], [12, 74, 3]], [[0, 83, 2], [3, 81, 0.9], [4, 79, 1.6], [6, 78, 1.6], [8, 74, 5]], [[0, 73, 0.9], [2, 76, 0.9], [3, 81, 2], [6, 79, 1.6], [8, 78, 2], [11, 76, 0.9], [12, 73, 3]], [[0, 74, 0.9], [2, 71, 1.6], [4, 66, 6]]],
    song: [[[0, 78, 5], [6, 79, 1.6], [8, 81, 6]], [[0, 83, 3], [4, 81, 3], [8, 79, 6]], [[0, 78, 5], [6, 76, 1.6], [8, 74, 6]], [[4, 73, 1.6], [6, 74, 1.6], [8, 76, 6]], [[0, 79, 5], [6, 81, 1.6], [8, 83, 6]], [[0, 86, 3], [4, 83, 3], [8, 78, 6]], [[0, 82, 5], [6, 79, 1.6], [8, 78, 6]], [[0, 76, 2], [3, 74, 2], [6, 73, 2], [9, 70, 5]]],
    play(q) {
      const { b, sec, last, c } = q, brk = sec === 'C';
      kicks(q, 'kickF', brk ? [[[0, 1], [8, 0.8]]] : [[[0, 1], [3, 0.7], [10, 0.95]], [[0, 1], [6, 0.7], [9, 0.85], [11, 0.7]], [[0, 1], [3, 0.7], [10, 0.95]], [[0, 1], [8, 0.8], [11, 0.75]]]);
      back(q, 'snareF', 0.95); if (!brk) ghosts(q, 1.2, 0.22); hats(q, { hi: 0.6, lo: 0.42, open: 0.4, off: 0.3 }); if (last) turn(q, 'snareF', 0.7);
      if (sec === 'B') for (const s of [2, 6, 10, 14]) q.hit('perc', 'tamb', s, 0.4);
      if (b.i === 0 && q.n) q.hit('hat', 'crash', 0, 0.22);
      q.bassLine([[[0, 'R', 1.6], [2, '8', 0.8, 0.7], [3, 'R', 1.6, 0.9], [6, '7', 1.6, 0.85], [8, 'R', 1.6], [10, '5', 2.4, 0.9], [14, '>', 1.6, 0.8]], [[0, 'R', 2.6], [3, 'R', 0.8, 0.7], [6, '3', 1.6, 0.85], [8, '5', 1.6, 0.9], [11, '8', 0.8, 0.7], [12, '7', 2.4, 0.85]]], 0.95, 'tri8');
      if (!(sec === 'A' && q.odd && b.id === 'A')) { const up = [...c.h, c.h[0] + 12]; for (let s = 0; s < 16; s++) if (brk || (s % 4 !== 3)) q.note('arp', 'lead8', s, up[s % 4], 0.6, (s % 4 ? 0.55 : 0.75) * (sec === 'B' ? 0.8 : 1)); }
      if (b.id === 'A2' || (b.id === 'A3' && !q.odd) || (b.id === 'A' && b.i > 3 && q.n > 40)) tune(q, 'lead', 'lead8', this.hook, 0.85);
      if (b.id === 'A3' && q.odd) figure(q, 'lead', 'lead8', b.i % 2 ? [[0, 4, 0.9], [2, 2, 0.9], [3, 4, 0.9], [6, 6, 1.6], [8, 4, 4]] : [[6, 0, 0.9], [7, 2, 0.9], [8, 4, 1.6], [10, 2, 0.9], [11, 0, 2]], 71, 0.75);
      if (sec === 'B') tune(q, 'lead', 'lead8', this.song, 0.7);
      if (brk) q.hit('dj', 'scratch', b.i % 2 ? 0 : 8, 0.5, { take: b.i });
    },
  },
  // E flat, mostly standing off it. Rain, a felt piano that keeps leaving gaps, a beat heard through the roof door.
  roof: {
    bpm: 70, swing: 0.6, trim: 1.05, crackle: 0.3, rain: 0.11,
    form: [['A', 'Ab:maj9L G:m7p F:m9 Bb:sus Ab:maj9L G:m7p C:m9a Bb:sus'], ['A2', 'Ab:maj9L G:m7p F:m9 Bb:sus Ab:maj9L G:m7p C:m9a Bb:sus'], ['B', 'C:m9a C:m9a F:m9 F:m9 Ab:maj9L Ab:maj9L Bb:sus Bb:sus'],
      ['A3', 'Ab:maj9L G:m7p F:m9 Bb:sus Ab:maj9L G:m7p C:m9a Bb:sus'], ['C', 'Db:maj9L Db:maj9L Ab:maj9L Bb:sus']],
    kit: ['kickH', 'rim', 'snareH', 'brush', 'hatC', 'bass', 'felt', 'dusty', 'rain', 'crackle'],
    lanes: { kick: [0.5, 0, 0], snare: [0.75, 0.05, 0.14, 0, 3800], hat: [1, 0.2, 0.04], bass: [0.52, 0, 0, 1], felt: [0.36, -0.12, 0.35, 1], lead: [0.46, 0.12, 0.45, 1], pad: [0.12, 0.1, 0.35, 1, 1500] },
    song: [[[2, 75, 3], [7, 72, 7]], [[4, 74, 3], [8, 70, 7]], [[2, 72, 2], [6, 75, 1.6], [8, 79, 7]], [[4, 77, 3], [10, 75, 5]], [[2, 75, 3], [7, 79, 7]], [[4, 77, 3], [8, 74, 7]], [[2, 72, 3], [6, 74, 1.6], [8, 75, 7]], [[6, 72, 1.6], [8, 70, 7]]],
    play(q) {
      const { b, sec, c } = q, brk = sec === 'C', on = b.id !== 'A' || q.n > 7;
      if (on && !brk) { kicks(q, 'kickH', [[[0, 0.8], [10, 0.6]], [[0, 0.8], [7, 0.45]], [[0, 0.8], [10, 0.6]], [[0, 0.8], [11, 0.55]]]); back(q, sec === 'B' ? 'snareH' : 'rim', sec === 'B' ? 0.5 : 0.6); if (q.chance(0.3)) q.hit('snare', 'rim', q.pick([7, 9, 15]), 0.22); for (let s = 0; s < 16; s += 2) q.hit('hat', 'hatC', s, s % 4 ? 0.2 : 0.3); }
      if (sec === 'B') [0, 8].forEach((s) => q.hit('snare', 'brush', s, 0.25, { take: 0 }));
      q.bassLine([[[0, 'R', 9], [10, '5', 5, 0.7]], [[0, 'R', 12], [14, '>', 1.8, 0.6]]], on ? 0.85 : 0.6);
      const v = b.i % 2 ? c.v.slice(0, 3) : c.v; v.forEach((m, k) => q.note('felt', 'felt', (b.i % 2 ? 2 : 0), m, 14, 0.5 - k * 0.03, { late: 0.02 + k * 0.022 + q.rng() * 0.008 })); // rolled by hand
      if (sec === 'B' || brk) q.chord('dusty', 0, 15.5, 0.7, undefined, 'pad');
      if (b.id === 'A2' || (b.id === 'A3' && b.i < (q.odd ? 4 : 8))) tune(q, 'lead', 'felt', this.song, b.id === 'A3' ? 0.5 : 0.62);
      else if (b.i % 2 === 1 && q.chance(0.7)) figure(q, 'lead', 'felt', q.pick([[[6, 4, 2], [9, 2, 6]], [[8, 1, 1.6], [10, 0, 5]], [[4, 6, 2], [7, 4, 1.6], [11, 2, 4]], [[10, 4, 5]]]), 68, 0.5);
    },
  },
  // F sharp with the flat second leaning on the door. The clock on the wall is the hi-hat.
  office: {
    bpm: 86, swing: 0.54, trim: 0.75, crackle: 0.08,
    form: [['A', 'F#:m7p F#:m7p G:maj9L F#:m7p F#:m7p F#:m7p D:maj9L C#:alt'], ['A2', 'F#:m7p F#:m7p G:maj9L F#:m7p F#:m7p F#:m7p D:maj9L C#:alt'], ['B', 'B:m9 B:m9 G:maj9L G:maj9L F#:m7p F#:m7p C#:alt C#:alt'], ['C', 'F#:m7p G:maj9L F#:m7p C#:alt'],
      ['A3', 'F#:m7p F#:m7p G:maj9L F#:m7p F#:m7p F#:m7p D:maj9L C#:alt'], ['B2', 'B:m9 B:m9 G:maj9L G:maj9L F#:m7p F#:m7p C#:alt C#:alt']],
    kit: ['kickF', 'snareF', 'ghost', 'rim', 'hatC', 'tom', 'bass', 'brass', 'piano', 'strings', 'horn', 'crackle'],
    lanes: { kick: [0.54, 0, 0], snare: [0.52, 0, 0.12], hat: [0.95, 0.15, 0.03], perc: [0.42, -0.2, 0.2], bass: [0.46, 0, 0, 1], brass: [0.42, 0.1, 0.2, 1], keys: [0.3, -0.2, 0.2, 1], pad: [0.26, 0.2, 0.4, 1, 2600], horn: [0.2, 0.3, 0.4, 1, 2400] },
    door: [[[0, 54, 1.2], [3, 54, 0.9], [10, 49, 3]], [[6, 54, 0.9], [7, 52, 0.9], [8, 49, 4]], [[0, 55, 1.2], [3, 55, 0.9], [10, 50, 3]], [[0, 54, 1.2], [3, 52, 0.9], [4, 49, 2], [12, 55, 1], [14, 54, 1.6]],
      [[0, 54, 1.2], [3, 54, 0.9], [10, 49, 3]], [[6, 54, 0.9], [7, 57, 0.9], [8, 54, 4]], [[0, 50, 1.2], [3, 50, 0.9], [10, 57, 3]], [[0, 53, 3], [6, 53, 0.9], [8, 56, 2], [12, 59, 3]]],
    play(q) {
      const { b, sec, last, c } = q, brk = sec === 'C';
      kicks(q, 'kickF', brk ? [[[0, 0.9]]] : [[[0, 1], [3, 0.7], [10, 0.9]], [[0, 1], [8, 0.8]], [[0, 1], [3, 0.7], [10, 0.9]], [[0, 1], [7, 0.75], [14, 0.6]]]);
      if (!brk) { back(q, 'snareF', 0.9); ghosts(q, 0.6); }
      for (let s = 0; s < 16; s++) q.hit('hat', 'hatC', s, s % 4 === 0 ? 0.55 : s % 2 ? 0.16 : 0.34, { take: s % 4 ? 0 : 3 }); // tick, tock
      for (const s of [0, 8]) q.hit('perc', 'rim', s, s ? 0.35 : 0.5, { take: s ? 1 : 0 });
      if (last && !brk) { [[8, 0], [10, 0], [12, 1], [14, 1]].forEach(([s, take]) => q.hit('perc', 'tom', s, 0.9, { take })); }
      if (!brk) q.bassLine([[[0, 'R', 2.6], [3, 'R', 1.6, 0.8], [8, 'R', 1.6, 0.8], [10, '5', 3, 0.9]], [[0, 'R', 6], [10, '7', 1.6, 0.8], [14, '>', 1.8, 0.8]]], 0.95); else q.note('bass', 'bass', 0, c.root, 12, 0.9, {});
      if (sec === 'A' && (b.id !== 'A' || b.i > 3 || q.n > 7)) { if (q.odd && b.i % 4 === 1) figure(q, 'brass', 'brass', [[4, 0, 0.9], [6, 1, 0.9], [7, 0, 0.9], [10, -3, 4]], 49, 0.85); else tune(q, 'brass', 'brass', this.door, 0.85); }
      if (sec === 'B') { stab(q, 'brass', 'brass', 0, 1.6, 0.6, { notes: [c.root + 12, c.fifth + 12] }); stab(q, 'brass', 'brass', 6, 6, 0.55, { notes: [c.root + 12, c.fifth + 12], fall: b.i % 2 === 1 }); if (b.i % 2) stab(q, 'horn', 'horn', 10, 4.6, 0.5, { fall: true }); }
      if (brk || b.id === 'A3' || sec === 'B') figure(q, 'keys', 'piano', b.i % 2 ? [[2, 4, 1.4], [6, 1, 1.4], [10, 0, 4]] : [[2, 4, 1.4], [6, 2, 1.4], [10, 1, 4]], 66, brk ? 0.7 : 0.5);
      if (b.i % 2 === 0 && b.id !== 'A') { const hi = close([c.h[0] % 12, c.h[1] % 12], 66); hi.forEach((m) => q.note('pad', 'strings', 0, m, b.i + 1 < b.n && q.nx === c ? 31 : 15.5, 0.4)); }
    },
  },
  // C sharp minor, 98. The last fight. Everything in the building, brought in by intensity().
  boss: {
    bpm: 98, swing: 0.56, trim: 0.68, crackle: 0.08, layered: true,
    form: [['A', 'C#:m9a C#:m9a A:maj9L C#:m9a C#:m9a C#:m9a D:maj9L Ab:alt'], ['A2', 'C#:m9a C#:m9a A:maj9L C#:m9a C#:m9a C#:m9a D:maj9L Ab:alt'], ['B', 'F#:m9 F#:m9 A:maj9L A:maj9L D:maj9L D:maj9L Ab:alt Ab:alt'],
      ['A3', 'C#:m9a C#:m9a A:maj9L C#:m9a C#:m9a C#:m9a D:maj9L Ab:alt'], ['C', 'C#:m9a D:maj9L C#:m9a Ab:alt'], ['B2', 'F#:m9 F#:m9 A:maj9L A:maj9L D:maj9L D:maj9L Ab:alt Ab:alt'], ['A4', 'C#:m9a C#:m9a A:maj9L C#:m9a C#:m9a C#:m9a D:maj9L Ab:alt']],
    kit: ['kickF', 'boom', 'snareF', 'snareB', 'ghost', 'hatC', 'hatO', 'shaker', 'clap', 'tom', 'crash', 'bass', 'brass', 'piano', 'organ', 'horn', 'strings', 'scratch', 'crackle'],
    lanes: { kick: [0.5, 0, 0], snare: [0.56, 0.02, 0.06], hat: [0.68, 0.2, 0.02], bass: [0.52, 0, 0, 1], keys: [0.3, -0.15, 0.12, 1], brass: [0.34, 0.1, 0.18, 1], dj: [0.5, -0.3, 0.12, 1],
      drum1: [0.42, -0.3, 0.03], horn1: [0.36, 0.25, 0.25, 1], drum2: [0.42, 0, 0.1], organ2: [0.14, -0.25, 0.2, 1, 3000], drum3: [0.34, 0, 0.04], tense3: [0.34, -0.3, 0.35, 1] },
    theme: [[[0, 68, 3], [4, 73, 2], [7, 75, 0.9], [8, 76, 6]], [[0, 75, 2], [3, 73, 0.9], [4, 71, 3], [8, 68, 6]], [[0, 69, 3], [4, 73, 2], [7, 76, 0.9], [8, 78, 6]], [[0, 76, 2], [3, 75, 0.9], [4, 73, 8]],
      [[0, 68, 3], [4, 73, 2], [7, 75, 0.9], [8, 76, 6]], [[0, 80, 3], [4, 78, 2], [7, 76, 0.9], [8, 75, 6]], [[0, 78, 3], [4, 76, 2], [7, 74, 0.9], [8, 73, 6]], [[0, 72, 4], [6, 75, 0.9], [7, 78, 0.9], [8, 68, 6]]],
    riff: [[[0, 49, 1.4], [3, 49, 0.9], [6, 52, 1.4], [8, 51, 0.9], [10, 49, 3]], [[0, 49, 1.4], [3, 56, 0.9], [6, 54, 1.4], [8, 52, 0.9], [10, 51, 3]]],
    play(q) {
      const { b, sec, last, c } = q, brk = sec === 'C', big = b.id === 'A3' || b.id === 'A4';
      kicks(q, 'kickF', brk ? [[[0, 1], [6, 0.7]]] : [[[0, 1], [5, 0.65], [8, 0.8], [10, 0.95]], [[0, 1], [3, 0.7], [10, 0.95]], [[0, 1], [5, 0.65], [8, 0.8], [10, 0.95]], [[0, 1], [7, 0.8], [9, 0.7], [10, 0.95]]]);
      back(q, 'snareF', 1); if (!brk) ghosts(q); hats(q, { hi: 0.62, lo: 0.44, open: 0.4 }); if (last) turn(q, 'snareF', 0.85);
      if (b.i === 0 && q.n) q.hit('hat', 'crash', 0, 0.36);
      q.hit('drum3', 'boom', 0, 0.8, { tune: 4, len: 7 }); if (!brk) q.hit('drum3', 'boom', 10, 0.6, { tune: 4, len: 4 }); // up four semitones: C sharp
      for (let s = 0; s < 16; s++) q.hit('drum1', 'shaker', s, s % 2 ? 0.46 : 0.26, { late: -0.018 });
      [4, 12].forEach((s) => { q.hit('drum2', 'clap', s, 0.5, { late: 0.002 }); q.hit('drum2', 'snareB', s, 0.34, { late: 0.002 }); });
      if (last) [[6, 0], [8, 0], [11, 1], [14, 1]].forEach(([s, take]) => q.hit('drum2', 'tom', s, 0.8, { take }));
      if (!brk) q.bassLine([[[0, 'R', 2.6], [3, 'R', 1.2, 0.8], [6, '3', 1.6, 0.85], [8, 'R', 1.6, 0.9], [10, '7', 2.6, 0.95], [14, '>', 1.8, 0.85]], [[0, 'R', 4], [5, '8', 0.9, 0.7], [8, '5', 1.6, 0.9], [10, 'R', 3, 0.95], [14, '7', 1.6, 0.8]]], 1); else q.note('bass', 'bass', 0, c.root, 9, 1, {});
      if (c.root === 37 && !brk) tune(q, 'brass', 'brass', this.riff, big ? 0.65 : 0.8); else stab(q, 'brass', 'brass', 0, brk ? 10 : 3, 0.7, { notes: [c.root + 12, c.fifth + 12], fall: true });
      comp(q, 'piano', [[[0, 1.4, 0.9], [6, 1.2, 0.6], [11, 1.4, 0.7]], [[3, 1.4, 0.75], [10, 3, 0.75]], [[0, 1.2, 0.9], [7, 1.2, 0.7], [14, 1.4, 0.6]]], 0.95);
      if (sec === 'A' && !(b.id === 'A' && q.n < 8)) tune(q, 'horn1', 'horn', this.theme, 0.8);
      if (sec === 'B') { stab(q, 'horn1', 'horn', 0, 1, 0.55); stab(q, 'horn1', 'horn', 3, 1, 0.5); stab(q, 'horn1', 'horn', 6, b.i % 2 ? 6 : 1.6, 0.55, { fall: b.i % 2 === 1 }); }
      q.chord('organ', 0, 15, 0.55, undefined, 'organ2'); figure(q, 'organ2', 'organ', [[0, 0, 0.8], [3, 2, 0.8], [6, 4, 0.8], [9, 2, 0.8], [12, 6, 0.8], [14, 4, 0.8]], 68, 0.6);
      if (b.i % 2 === 0) close([c.h[1] % 12], 68).forEach((m) => q.note('tense3', 'strings', 0, m, q.nx === c ? 31 : 15.5, 0.55));
      if (b.i % 2 === 1) figure(q, 'tense3', 'strings', [[0, 4, 15.5]], 67, 0.4);
      if (brk || last) { q.hit('dj', 'scratch', b.i % 2 ? 6 : 8, 0.5, { take: b.i % 4 }); }
    },
  },
  // Four places that used to borrow a tune ----------------------------------------------------------------
  // A major. Vega's corner: nobody is in a hurry. Electric piano, brushes, a bass that mostly listens.
  corner: {
    bpm: 76, swing: 0.62, trim: 0.84, crackle: 0.22, tone: 2300,
    form: [['A', 'A:maj9 F#:m9a D:maj9L E:sus A:maj9 C#:m7p D:maj9L E:sus'], ['A2', 'A:maj9 F#:m9a D:maj9L E:sus A:maj9 C#:m7p D:maj9L E:sus'], ['B', 'D:maj9L D:maj9L C#:m7p F#:m9a B:m9 D:m6 A:maj9 E:sus'],
      ['A3', 'A:maj9 F#:m9a D:maj9L E:sus A:maj9 C#:m7p D:maj9L E:sus'], ['C', 'F#:m9a D:maj9L B:m9 E:sus'], ['B2', 'D:maj9L D:maj9L C#:m7p F#:m9a B:m9 D:m6 A:maj9 E:sus']],
    kit: ['kickH', 'brush', 'rim', 'hatC', 'bass', 'keys', 'vibes', 'crackle'],
    lanes: { kick: [0.54, 0, 0], snare: [0.7, 0.08, 0.06, 0, 3600], hat: [1.1, 0.2, 0.03, 0, 8000], bass: [0.56, 0, 0, 1], keys: [0.18, -0.08, 0.16, 1], lead: [0.17, 0.12, 0.22, 1, 2600], vibes: [0.15, 0.22, 0.35, 1, 2600] },
    head: [[[4, 76, 2], [7, 73, 1], [8, 71, 5]], [[10, 66, 1.6], [12, 68, 3.4]], [[2, 69, 2], [6, 73, 1.6], [8, 76, 6]], [], [[4, 73, 1.4], [6, 76, 1.6], [8, 71, 5]], [[6, 71, 1.6], [8, 68, 6]], [[2, 73, 1], [3, 76, 2], [6, 78, 1.6], [8, 73, 5]], [[4, 71, 3], [8, 69, 1.6], [10, 66, 5]]],
    song: [[[0, 69, 3], [4, 73, 8]], [[6, 76, 1.6], [8, 73, 6]], [[0, 71, 3], [4, 68, 8]], [[8, 66, 1.6], [10, 73, 5]], [[0, 71, 3], [4, 73, 3], [8, 69, 6]], [[0, 74, 3], [4, 71, 3], [8, 69, 6]], [[0, 64, 10]], [[4, 66, 3], [8, 69, 3], [12, 71, 3]]],
    answers: [[[10, 4, 1.6], [12, 2, 3]], [[7, 2, 1], [8, 4, 5]], [[9, 6, 1], [10, 4, 4]], [[6, 0, 1.6], [8, 1, 1.6], [10, 2, 4]]], // scale steps from the root
    play(q) {
      const { b, sec, last } = q, brk = sec === 'C';
      kicks(q, 'kickH', [[[0, 0.82], [10, 0.5]], [[0, 0.78], [7, 0.38]], [[0, 0.82], [10, 0.5]], [[0, 0.78], [9, 0.4]]], brk ? 0.8 : 1);
      [0, 8].forEach((s) => q.hit('snare', 'brush', s, 0.3, { take: 0 }));
      if (!brk) back(q, 'brush', 0.72, [4, 12]); else q.hit('snare', 'rim', 12, 0.24);
      if (q.chance(0.3)) q.hit('snare', 'brush', q.pick([7, 11, 15]), 0.24, { take: 2 });
      for (let s = 2; s < 16; s += 4) if (q.chance(0.85)) q.hit('hat', 'hatC', s, 0.2 * (0.85 + q.rng() * 0.3));
      if (last && !brk) q.hit('snare', 'brush', 14, 0.45, { take: 1 });
      q.bassLine(sec === 'B' ? [[[0, 'R', 7], [8, '5', 5, 0.85]], [[0, 'R', 5], [6, '3', 1.6, 0.7], [8, '5', 5, 0.85], [14, '>', 1.8, 0.7]]] : [[[0, 'R', 8], [10, '5', 4, 0.8]], [[0, 'R', 6.4], [7, 'R', 1, 0.5], [8, '5', 5, 0.85], [14, '>', 1.8, 0.7]], [[0, 'R', 10], [12, '5', 3, 0.75]]], 0.88);
      comp(q, 'keys', brk ? [[[0, 14, 0.7]]] : [[[0, 11, 0.75]], [[0, 5, 0.7], [7, 7, 0.5]], [[3, 10, 0.62]], [[0, 9, 0.7], [11, 3, 0.38]]], 1, 'keys', open(q.c));
      if (b.id === 'A2' || (b.id === 'A3' && !q.odd)) tune(q, 'lead', 'keys', this.head, 0.7);
      else if (sec !== 'B' && b.i % 2 && q.chance(0.6)) figure(q, 'lead', 'keys', easy(q.c, q.pick(this.answers)), 64, 0.55);
      if (b.id === (q.odd ? 'B2' : 'B')) tune(q, 'vibes', 'vibes', this.song, 0.7);
    },
  },
  // E minor, kept on one note while the chords move over it. Green screens, a ticker in a box, and intensity() winds it up.
  floor: {
    bpm: 97, swing: 0.54, trim: 0.88, crackle: 0.05, layered: true,
    form: [['A', 'E:m9 E:m9 E:m9 E:m9 C:maj9L C:maj9L A:m9 B:m7p'], ['A2', 'E:m9 E:m9 E:m9 E:m9 C:maj9L C:maj9L A:m9 B:m7p'], ['B', 'A:m9 A:m9 C:maj9L C:maj9L F:maj9L F:maj9L B:sus B:sus'],
      ['A3', 'E:m9 E:m9 E:m9 E:m9 C:maj9L C:maj9L A:m9 B:m7p'], ['C', 'E:m9 F:maj9L E:m9 B:sus'], ['B2', 'A:m9 A:m9 C:maj9L C:maj9L F:maj9L F:maj9L B:sus B:sus']],
    kit: ['kickF', 'snareH', 'ghost', 'rim', 'hatC', 'relay', 'clap', 'tom', 'sub', 'pulse', 'dusty', 'felt', 'strings', 'crackle'],
    lanes: { kick: [0.54, 0, 0], snare: [0.58, 0.02, 0.05], hat: [0.75, 0.2, 0.02, 0, 7500], perc: [0.5, -0.3, 0.06], bass: [0.32, 0, 0, 1], pulse: [0.55, -0.05, 0.03, 1, 1200], pad: [0.11, 0.12, 0.3, 1, 1400], lead: [0.28, 0.15, 0.3, 1, 2600],
      drum1: [0.5, 0.3, 0.02, 0, 7500], drum2: [0.36, 0, 0.08], drum3: [0.28, -0.1, 0.05], tense3: [0.2, -0.25, 0.3, 1, 2200] },
    hook: [[[0, 71, 1.6], [3, 74, 0.9], [6, 73, 1.6], [8, 71, 4]], [], [[0, 71, 1.6], [3, 74, 0.9], [6, 76, 1.6], [8, 73, 4]], [[10, 69, 0.9], [12, 66, 3]], [[0, 71, 1.6], [3, 74, 0.9], [6, 71, 1.6], [8, 67, 4]], [[8, 66, 1.6], [11, 64, 3.5]], [[0, 69, 3], [4, 71, 1.6], [6, 67, 6]], [[4, 66, 1.6], [6, 69, 1.6], [8, 71, 5]]],
    code: [[0, 3, 4, 7, 10, 11, 14], [0, 2, 3, 6, 8, 11, 12], [0, 3, 6, 7, 9, 12, 15], [2, 3, 4, 8, 10, 13, 14]], // what the ticker prints
    play(q) {
      const { b, sec, last, c } = q, brk = sec === 'C', home = b.id === 'A' && !q.n;
      if (!brk) { kicks(q, 'kickF', [[[0, 1], [7, 0.65], [10, 0.85]], [[0, 1], [10, 0.85]], [[0, 1], [7, 0.65], [10, 0.85]], [[0, 1], [3, 0.55], [11, 0.75]]]); back(q, home && b.i < 4 ? 'rim' : 'snareH', home && b.i < 4 ? 0.6 : 0.86); ghosts(q, 0.6); }
      else { q.hit('kick', 'kickF', 0, 0.9); back(q, 'rim', 0.5, [12]); }
      for (let s = 0; s < 16; s += 2) q.hit('hat', 'hatC', s, (s % 4 ? 0.34 : 0.5) * (0.9 + q.rng() * 0.15), { take: s % 4 ? 0 : 2 });
      for (let s = 1; s < 16; s += 2) q.hit('drum1', 'hatC', s, 0.3 + (s % 4 === 3 ? 0.1 : 0), { take: 1 });
      this.code[(b.i + q.cyc) % 4].forEach((s, k) => q.hit('perc', 'relay', s, (k % 3 ? 0.34 : 0.5) * (0.9 + q.rng() * 0.2), { take: k % 3 }));
      const low = sec === 'A' || brk && c.root === 40 ? 52 : c.root + 12; // the held E, let go in the B part
      for (let s = 0; s < 16; s += 2) q.note('pulse', 'pulse', s, low, 1.5, s % 8 === 0 ? 0.9 : s % 4 ? 0.55 : 0.7);
      q.bassLine(sec === 'B' ? [[[0, 'R', 9], [10, '5', 4, 0.8]], [[0, 'R', 6], [10, 'R', 3, 0.8], [14, '>', 1.6, 0.7]]] : [[[0, 'R', 6], [10, 'R', 3, 0.8]], [[0, 'R', 6], [7, 'R', 1.4, 0.7], [10, '5', 4, 0.8]]], 0.85, 'sub');
      if (sec === 'B' || brk || b.id === 'A3') q.chord('dusty', 0, 15.5, 0.7, open(c), 'pad');
      if (b.id === 'A2' || (b.id === 'A3' && q.odd) || (b.id === 'A' && q.cyc % 3 === 2)) tune(q, 'lead', 'felt', this.hook, 0.75);
      else if (sec === 'A' && !home && b.i % 4 === 3) figure(q, 'lead', 'felt', easy(c, q.pick([[[8, 4, 1], [11, 2, 4]], [[6, 0, 1], [8, 4, 5]], [[10, 4, 1], [12, 1, 1], [14, 0, 2]]])), 64, 0.6);
      if (sec === 'B') figure(q, 'lead', 'felt', b.i % 2 ? [[4, 1, 1.6], [8, 4, 1.6], [10, 1, 5]] : [[0, 4, 3], [6, 1, 1.6], [8, 4, 6]], 60, 0.62);
      [4, 12].forEach((s) => q.hit('drum2', 'clap', s, 0.42, { late: 0.002 }));
      for (let s = 0; s < 16; s += 2) q.hit('drum3', 'tom', s, s % 4 ? 0.3 : 0.45, { take: 1 });
      if (last) [[10, 0], [12, 0], [14, 1]].forEach(([s, take]) => q.hit('drum2', 'tom', s, 0.6, { take }));
      if (b.i % 2 === 0) q.note('tense3', 'strings', 0, 76, q.nx === c ? 31 : 15.5, 0.45);
    },
  },
  // B flat minor. The bass does the talking, chalk keeps the count, the boiler has been here longer than either.
  basement: {
    bpm: 83, swing: 0.6, trim: 0.94, crackle: 0.1, bed: ['boiler', 0.1], layered: true,
    form: [['A', 'Bb:m9a Bb:m9a Gb:maj9L Bb:m9a Bb:m9a Eb:m9 Gb:maj9L F:sus'], ['A2', 'Bb:m9a Bb:m9a Gb:maj9L Bb:m9a Bb:m9a Eb:m9 Gb:maj9L F:sus'], ['B', 'Eb:m9 Eb:m9 Bb:m9a Bb:m9a Gb:maj9L Gb:maj9L C:half F:sus'],
      ['A3', 'Bb:m9a Bb:m9a Gb:maj9L Bb:m9a Bb:m9a Eb:m9 Gb:maj9L F:sus'], ['C', 'Bb:m9a Bb:m9a Gb:maj9L F:sus'], ['B2', 'Eb:m9 Eb:m9 Bb:m9a Bb:m9a Gb:maj9L Gb:maj9L C:half F:sus']],
    kit: ['kickH', 'snareH', 'ghost', 'rim', 'hatC', 'shaker', 'clap', 'tom', 'chalk', 'bass', 'felt', 'flute', 'velvet', 'strings', 'boiler', 'crackle'],
    lanes: { kick: [0.56, 0, 0], snare: [0.6, 0.02, 0.1], hat: [0.7, 0.2, 0.03, 0, 7500], perc: [0.5, -0.3, 0.2], bass: [0.64, 0, 0.02, 1], keys: [0.25, -0.12, 0.3, 1], lead: [0.1, 0.2, 0.5, 1, 2400],
      drum1: [0.4, 0.3, 0.03], drum2: [0.36, 0, 0.12], organ2: [0.1, -0.2, 0.25, 1, 1600], drum3: [0.3, 0, 0.05], tense3: [0.2, 0.25, 0.35, 1, 2200] },
    walk: [[[0, 0, 2.6], [3, 0, 0.9, 0.7], [6, 2, 1.6, 0.85], [8, 4, 3], [12, 3, 1.6, 0.8], [14, 2, 1.6, 0.75]], [[0, 0, 5], [7, 4, 0.9, 0.7], [8, 6, 1.6, 0.85], [10, 4, 4]], [[0, 0, 2.6], [3, 4, 0.9, 0.7], [4, 0, 3], [10, 2, 1.6, 0.8], [12, 1, 3, 0.8]], [[0, 0, 7], [8, 6, 1.6, 0.8], [10, 4, 1.6, 0.8], [12, 2, 3, 0.8]]],
    song: [[[0, 70, 5], [6, 73, 1.6], [8, 72, 6]], [[6, 70, 1.6], [8, 68, 6]], [[0, 68, 3], [4, 72, 1.6], [6, 70, 8]], [[8, 70, 1.6], [10, 65, 5]], [[0, 73, 5], [6, 75, 1.6], [8, 70, 6]], [[4, 68, 3], [8, 65, 6]], [[0, 66, 3], [4, 70, 3], [8, 72, 6]], [[0, 72, 3], [4, 70, 3], [8, 65, 6]]],
    marks: [[[2, 0], [6, 1], [7, 2], [14, 0]], [[3, 1], [6, 0], [10, 2], [14, 3]], [[2, 0], [6, 1], [9, 2], [11, 0]], [[2, 1], [3, 0], [6, 2], [7, 0], [10, 3]]], // [step, take]: four taps, sometimes a stroke through them
    play(q) {
      const { b, sec, last, c } = q, brk = sec === 'C';
      if (!brk) { kicks(q, 'kickH', [[[0, 1], [10, 0.8]], [[0, 1], [7, 0.6], [11, 0.75]], [[0, 1], [10, 0.8]], [[0, 1], [3, 0.55], [10, 0.8]]]); back(q, b.id === 'A' ? 'rim' : 'snareH', b.id === 'A' ? 0.7 : 0.8); if (b.id !== 'A') ghosts(q, 0.7); }
      else { q.hit('kick', 'kickH', 0, 0.8); back(q, 'rim', 0.5, [12]); }
      for (let s = 0; s < 16; s += 2) if (!brk || s % 4 === 0) q.hit('hat', 'hatC', s, (s % 4 ? 0.26 : 0.4) * (0.88 + q.rng() * 0.2), { late: q.rng() * 0.004 });
      this.marks[(b.i + q.cyc) % 4].forEach(([s, take]) => q.hit('perc', 'chalk', s, (take === 3 ? 0.5 : 0.6) * (0.85 + q.rng() * 0.25), { take }));
      if (last && !brk) turn(q, 'snareH', 0.45);
      if (sec === 'A') figure(q, 'bass', 'bass', easy(c, this.walk[(b.i + q.cyc) % 4], false), 30, 0.98); else q.bassLine([[[0, 'R', 7], [8, '5', 5, 0.85]], [[0, 'R', 5], [6, '8', 1, 0.6], [7, '7', 2.6, 0.8], [10, '5', 4, 0.85]]], 0.95);
      if (sec !== 'A') q.chord('felt', brk ? 0 : 2, 12, 0.55, open(c)); else if (b.i % 2) q.chord('felt', q.pick([3, 6]), 5, 0.5, open(c));
      if (b.id === (q.odd ? 'B2' : 'B')) tune(q, 'lead', 'flute', this.song, 0.7);
      else if ((b.id === 'A3' || (b.id === 'A2' && q.odd)) && b.i % 4 === 1) figure(q, 'lead', 'flute', easy(c, q.pick([[[6, 4, 1.6], [8, 2, 6]], [[8, 0, 1.6], [10, 2, 5]], [[4, 2, 3], [8, 6, 1.6], [10, 4, 5]]])), 65, 0.6);
      for (let s = 0; s < 16; s++) q.hit('drum1', 'shaker', s, s % 4 === 2 ? 0.42 : 0.22, { late: -0.018 });
      [4, 12].forEach((s) => q.hit('drum2', 'clap', s, 0.4, { late: 0.002 })); if (last) [[8, 0], [11, 0], [14, 1]].forEach(([s, take]) => q.hit('drum2', 'tom', s, 0.7, { take }));
      q.chord('velvet', 0, 15, 0.6, open(c), 'organ2');
      for (let s = 0; s < 16; s += 2) q.hit('drum3', 'tom', s, s % 4 ? 0.28 : 0.42, { take: 1 });
      if (b.i % 2 === 0) q.note('tense3', 'strings', 0, c.fifth % 12 + 60 < 65 ? c.fifth % 12 + 72 : c.fifth % 12 + 60, q.nx === c ? 31 : 15.5, 0.45);
    },
  },
  // G major. The film room between two reels: an organ with the lid down, the snare only once a bar.
  film: {
    bpm: 69, swing: 0.655, trim: 0.94, crackle: 0.34, tone: 2400,
    form: [['A', 'G:maj9 G:maj9 B:m7p E:m9a C:maj9L A:m9 Eb:maj9L D:sus'], ['A2', 'G:maj9 G:maj9 B:m7p E:m9a C:maj9L A:m9 Eb:maj9L D:sus'], ['B', 'E:m9a E:m9a C:maj9L C:maj9L A:m9 A:m9 Eb:maj9L D:sus'], ['A3', 'G:maj9 G:maj9 B:m7p E:m9a C:maj9L A:m9 Eb:maj9L D:sus'], ['C', 'C:maj9L Eb:maj9L G:maj9 D:sus'], ['B2', 'E:m9a E:m9a C:maj9L C:maj9L A:m9 A:m9 Eb:maj9L D:sus']],
    kit: ['kickH', 'snareH', 'rim', 'hatC', 'ride', 'bass', 'velvet', 'felt', 'crackle'],
    lanes: { kick: [0.56, 0, 0], snare: [0.56, 0.03, 0.12, 0, 5200], hat: [0.7, 0.2, 0.04, 0, 7500], bass: [0.58, 0, 0, 1], organ: [0.13, -0.1, 0.2, 1, 1700], lead: [0.15, 0.1, 0.35, 1, 2400], felt: [0.26, 0.2, 0.35, 1, 2600] },
    head: [[[0, 71, 5], [6, 74, 1.6], [8, 69, 7]], [[8, 67, 1.6], [10, 69, 1.6], [12, 71, 3.6]], [[0, 74, 5], [6, 71, 1.6], [8, 66, 7]], [[4, 71, 3], [8, 74, 7]], [[0, 76, 5], [6, 74, 1.6], [8, 71, 7]], [[0, 76, 3], [4, 71, 3], [8, 69, 6]], [[0, 70, 5], [6, 74, 1.6], [8, 67, 7]], [[4, 69, 3], [8, 71, 1.6], [10, 67, 5]]],
    notes: [[[6, 4, 1.6], [8, 6, 1.6], [10, 4, 5]], [[4, 2, 3], [10, 1, 1.6], [12, 0, 3]], [[7, 0, 1], [8, 2, 1.6], [10, 4, 5]], [[10, 4, 1.6], [12, 2, 3.5]]],
    play(q) {
      const { b, sec, last } = q, brk = sec === 'C';
      kicks(q, 'kickH', [[[0, 0.95], [6, 0.45]], [[0, 0.95], [11, 0.5]], [[0, 0.95], [6, 0.45], [14, 0.4]], [[0, 0.95], [5, 0.4]]], brk ? 0.8 : 1);
      q.hit('snare', brk ? 'rim' : 'snareH', 8, brk ? 0.5 : 0.72, { late: 0.012 }); if (!brk && q.chance(0.35)) q.hit('snare', 'rim', q.pick([3, 13, 15]), 0.2);
      for (let s = 0; s < 16; s += 2) { q.hit('hat', 'hatC', s, (s % 4 ? 0.24 : 0.36) * (0.88 + q.rng() * 0.2)); if (!brk && s % 4 === 2 && q.chance(0.5)) q.hit('hat', 'hatC', s + 1, 0.16); }
      if (sec === 'B') [0, 6, 8, 14].forEach((s) => q.hit('hat', 'ride', s, s % 8 ? 0.16 : 0.26));
      if (last && !brk) q.hit('snare', 'rim', 14, 0.35);
      q.bassLine(sec === 'B' ? [[[0, 'R', 7], [8, '5', 4, 0.8], [14, '>', 1.8, 0.7]], [[0, 'R', 7], [8, '7', 1.6, 0.7], [10, '5', 5, 0.8]]] : [[[0, 'R', 9], [11, '5', 4, 0.75]], [[0, 'R', 6], [6, 'R', 1.6, 0.6], [8, '5', 5, 0.8], [14, '>', 1.8, 0.7]]], 0.9);
      if (sec === 'B' && b.i % 2) { q.chord('velvet', 0, 6.5, 0.6, open(q.c), 'organ'); q.chord('velvet', 8, 7, 0.52, open(q.c), 'organ'); } else q.chord('velvet', 0, 15.2, 0.6, open(q.c), 'organ');
      if (b.id === 'A2' || (b.id === 'A3' && !q.odd)) tune(q, 'lead', 'velvet', this.head, 0.7);
      else if (sec === 'B' ? b.i % 2 === 0 || q.odd : b.i % 2 === 1) figure(q, 'felt', 'felt', easy(q.c, this.notes[(b.i + q.cyc + (q.chance(0.5) ? 1 : 0)) % 4]), 62, sec === 'B' ? 0.7 : 0.55);
    },
  },
  // Two for round ten --------------------------------------------------------------------------------------
  // D major. The pit in daylight, October 1987: a chunky drum machine, a clipped bass, and a phone that is part of the band.
  // Here intensity() takes away instead of adding (see fades): the thirds leave first, then the bass; what is left is an open
  // fifth, B and F sharp, with the relative minor under it and a phone that nobody picks up.
  crash: {
    bpm: 101, swing: 0.52, trim: 0.8, crackle: 0.05, layered: true, air: [15000, 6200],
    fades: { // lane: [intensity where it starts to move, where it is done, level before, level after]
      lead: [0.15, 0.45, 1, 0], perc: [0.2, 0.5, 1, 0], stab: [0.25, 0.6, 1, 0], ring: [0.4, 0.7, 1, 0], bass: [0.4, 0.68, 1, 0], snare: [0.45, 0.9, 1, 0.3], kick: [0.55, 0.95, 1, 0.4], hat: [0.5, 0.9, 1, 0.4],
      hollow: [0.4, 0.8, 0, 1], clock: [0.45, 0.8, 0, 1], low: [0.62, 0.9, 0, 1], far: [0.6, 0.9, 0, 1] },
    form: [['A', 'D:maj9 D:maj9 G:maj9L A:sus D:maj9 B:m9a E:m9 A:13'], ['A2', 'D:maj9 D:maj9 G:maj9L A:sus D:maj9 B:m9a E:m9 A:13'], ['B', 'G:maj9L G:maj9L F#:m7p B:m9a E:m9 E:m9 C:maj9L A:sus'],
      ['A3', 'D:maj9 D:maj9 G:maj9L A:sus D:maj9 B:m9a E:m9 A:13'], ['C', 'B:m9a B:m9a G:maj9L A:sus'], ['B2', 'G:maj9L G:maj9L F#:m7p B:m9a E:m9 E:m9 C:maj9L A:sus']],
    kit: ['kickF', 'snareB', 'ghost', 'clap', 'cow', 'hatC', 'hatO', 'tom', 'relay', 'slab', 'poly', 'ringer', 'sub', 'strings', 'crackle'],
    lanes: { kick: [0.5, 0, 0], snare: [0.52, 0, 0.04], hat: [0.85, 0.2, 0.02, 0, 8500], perc: [0.32, -0.35, 0.05], bass: [0.58, 0, 0, 1], stab: [0.3, -0.3, 0.14, 1, 3600], lead: [0.34, 0.3, 0.22, 1, 3200], ring: [0.27, 0.4, 0.25, 1, 3400],
      low: [0.17, 0, 0, 1], hollow: [0.22, -0.2, 0.4, 1, 1900], far: [0.05, 0.45, 0.9, 1, 1500], clock: [1.3, -0.35, 0.15] },
    calls: [[[0, 81, 2.2], [3, 81, 2.2]], [], [[0, 78, 2.2], [3, 78, 2.2]], [[8, 76, 2.2], [11, 76, 2.2]], [[0, 81, 2.2], [3, 81, 2.2]], [], [[0, 79, 2.2], [3, 79, 2.2]], [[0, 76, 2.2], [3, 76, 2.2], [8, 78, 2.2], [11, 78, 2.2]]],
    replies: [[], [[0, 74, 0.9], [2, 76, 0.9], [3, 78, 1.6], [6, 81, 0.9], [8, 78, 2.6]], [], [[0, 76, 1.6], [3, 74, 0.9], [4, 71, 2.4]], [], [[0, 74, 0.9], [2, 73, 0.9], [3, 71, 1.6], [6, 74, 0.9], [8, 78, 2.6]], [[10, 74, 0.9], [12, 71, 2]], [[13, 71, 0.8], [14, 73, 1.6]]],
    song: [[[0, 78, 5], [6, 76, 1.6], [8, 74, 6]], [[6, 71, 1.6], [8, 73, 5]], [[0, 76, 5], [6, 73, 1.6], [8, 69, 6]], [[8, 74, 1.6], [10, 78, 4]], [[0, 79, 5], [6, 78, 1.6], [8, 74, 6]], [[6, 71, 1.6], [8, 76, 5]], [[0, 76, 5], [6, 74, 1.6], [8, 71, 6]], [[4, 74, 3], [8, 76, 3], [12, 73, 2.6]]],
    riff: [[[0, 0, 1.5], [3, 0, 0.7, 0.75], [6, 4, 1, 0.85], [8, 0, 0.7, 0.7], [10, 5, 1, 0.85], [11, 4, 1.4, 0.8], [14, 7, 0.8, 0.7]], [[0, 0, 2.4], [6, 0, 0.7, 0.7], [7, 4, 1, 0.8], [10, 0, 1.4, 0.9], [13, 4, 0.8, 0.7], [14, 5, 1.2, 0.8]]],
    play(q) {
      const { b, sec, last, c } = q, brk = sec === 'C', minor = (c.third - c.root + 12) % 12 === 3;
      kicks(q, 'kickF', brk ? [[[0, 0.9]], [[0, 0.9], [10, 0.7]]] : [[[0, 1], [6, 0.7], [10, 0.9]], [[0, 1], [3, 0.65], [8, 0.8], [10, 0.7]], [[0, 1], [6, 0.7], [10, 0.9]], [[0, 1], [7, 0.75], [10, 0.85]]]);
      back(q, 'snareB', brk ? 0.7 : 0.95, brk ? [12] : [4, 12]); if (!brk) ghosts(q, 0.4);
      hats(q, { step: b.id === 'A' || brk ? 2 : 1, hi: 0.52, lo: 0.36, open: 0.4, off: 0.1 });
      if (sec === 'B') [4, 12].forEach((s) => q.hit('perc', 'clap', s, 0.55, { late: 0.002 })); else if (brk || b.id === 'A3') [0, 3, 6, 10, 12].forEach((s) => q.hit('perc', 'cow', s, s ? 0.34 : 0.46));
      if (last) [[8, 0], [10, 0], [13, 1], [14, 1]].forEach(([s, take]) => q.hit('perc', 'tom', s, 0.9, { take }));
      figure(q, 'bass', 'slab', brk ? [[0, 0, 5]] : this.riff[(b.i + q.cyc) % 2].map(([s, d, ...x]) => [s, d === 5 && minor ? 6 : d, ...x]), 30, 0.95); // the bright sixth is a flat one over a minor chord: use the seventh there
      if (!brk) comp(q, 'poly', sec === 'B' ? [[[0, 5, 0.7], [10, 1.2, 0.55]], [[0, 3, 0.7], [6, 1, 0.5], [11, 1.6, 0.55]]] : [[[0, 1.1, 0.8], [6, 1, 0.6], [10, 1.8, 0.7]], [[2, 1, 0.65], [6, 1.1, 0.7], [11, 1.4, 0.65]], [[0, 1.1, 0.8], [3, 1, 0.55], [10, 1.1, 0.65]]], 1, 'stab', open(c));
      if (sec === 'A') tune(q, 'ring', 'ringer', this.calls, b.id === 'A' ? 0.8 : 0.65); else if (brk && b.i % 2 === 0) tune(q, 'ring', 'ringer', [[[0, 78, 2.2], [3, 78, 2.2]]], 0.7);
      if (b.id === 'A2' || (b.id === 'A3' && q.odd)) tune(q, 'lead', 'poly', this.replies, 0.7);
      if (b.id === (q.odd ? 'B2' : 'B')) tune(q, 'lead', 'poly', this.song, 0.6);
      // what is left when the day falls apart
      const deep = b.c.includes('maj') ? c.root - 3 : c.root; q.note('low', 'sub', 0, deep < 30 ? deep + 12 : deep, 9, 0.9, { late: 0.006 });
      if (b.i % 2 === 0) for (const m of [66, 71]) q.note('hollow', 'strings', 0, m, 31, 0.45);
      if (b.i % 4 === 1) [0, 8].forEach((s) => q.note('far', 'ringer', s, 78, 4.6, 0.8)); // two rings, and then nobody
      for (let s = 0; s < 16; s += 4) q.hit('clock', 'relay', s, s % 8 ? 0.42 : 0.6, { take: s % 8 ? 2 : 1 });
    },
  },
  // G minor with a raised sixth. Two in the morning, one lamp, somebody is about to say too much. The bass does the walking.
  detective: {
    bpm: 87, swing: 0.655, trim: 0.9, crackle: 0.2,
    form: [['A', 'G:m6 G:m6 C:13 C:13 Eb:13 D:alt G:m6 D:alt'], ['A2', 'G:m6 G:m6 C:13 C:13 Eb:13 D:alt G:m6 D:alt'], ['B', 'C:m9 C:m9 F:13 F:13 Bb:maj9 Bb:maj9 A:half D:alt'], ['A3', 'G:m6 G:m6 C:13 C:13 Eb:13 D:alt G:m6 D:alt'], ['C', 'G:m6 Ab:13 G:m6 D:alt'], ['B2', 'C:m9 C:m9 F:13 F:13 Bb:maj9 Bb:maj9 A:half D:alt']],
    kit: ['kickH', 'brush', 'rim', 'hatC', 'ride', 'bass', 'vibes', 'horn', 'crackle'],
    lanes: { kick: [0.54, 0, 0], snare: [0.64, 0.08, 0.06, 0, 2900], hat: [0.85, 0.22, 0.03, 0, 7000], bass: [0.58, 0, 0, 1], vibes: [0.13, -0.3, 0.3, 1, 2800], lead: [0.2, 0.28, 0.35, 1, 2500] },
    head: [[[3, 74, 0.9], [4, 76, 1.6], [7, 70, 0.9], [8, 67, 4]], [[10, 69, 0.9], [11, 70, 0.9], [12, 66, 3]], [[3, 74, 0.9], [4, 76, 1.6], [7, 72, 0.9], [8, 70, 4]], [], [[3, 72, 0.9], [4, 73, 1.6], [7, 70, 0.9], [8, 67, 4]], [[6, 66, 0.9], [7, 69, 0.9], [8, 72, 1.6], [10, 70, 0.9], [11, 69, 3]], [[0, 67, 1.6], [3, 70, 0.9], [4, 69, 1.6], [8, 64, 5]], [[10, 63, 0.9], [12, 66, 2.6]]],
    song: [[[0, 75, 3], [4, 74, 1.6], [6, 70, 1.6], [8, 67, 6]], [[6, 70, 0.9], [7, 72, 0.9], [8, 74, 5]], [[0, 75, 3], [4, 72, 1.6], [6, 69, 1.6], [8, 67, 6]], [[10, 69, 0.9], [11, 72, 0.9], [12, 74, 3]], [[0, 77, 3], [4, 74, 1.6], [6, 72, 1.6], [8, 69, 6]], [], [[0, 75, 3], [4, 72, 1.6], [6, 70, 1.6], [8, 69, 6]], [[4, 66, 3], [8, 70, 1.6], [10, 72, 1.6], [12, 75, 3]]],
    play(q) {
      const { b, sec, last } = q, brk = sec === 'C';
      if (!brk) { kicks(q, 'kickH', [[[0, 0.85], [10, 0.5]], [[0, 0.8], [7, 0.42]], [[0, 0.85], [10, 0.5]], [[0, 0.8], [9, 0.42]]]); back(q, 'brush', 0.75, [4, 12]); } else { q.hit('kick', 'kickH', 0, 0.7); back(q, 'rim', 0.4, [4, 12]); }
      [0, 8].forEach((s) => q.hit('snare', 'brush', s, 0.26, { take: 0 })); if (q.chance(0.35)) q.hit('snare', 'brush', q.pick([7, 11, 15]), 0.24, { take: 2 });
      [0, 4, 7, 8, 12, 15].forEach((s) => { if (s % 4 === 0 || q.chance(0.85)) q.hit('hat', 'ride', s, (s % 8 === 4 ? 0.26 : s % 4 ? 0.14 : 0.2) * (0.88 + q.rng() * 0.2)); }); [4, 12].forEach((s) => q.hit('hat', 'hatC', s, 0.26));
      if (last && !brk) q.hit('snare', 'brush', 14, 0.45, { take: 1 });
      q.bassLine([[[0, 'R', 3.2], [4, '3', 3, 0.85], [8, '5', 3.2, 0.92], [12, '>', 3, 0.85]], [[0, '8', 3.2], [4, '7', 3, 0.85], [8, '5', 3.2, 0.9], [12, '>', 2.4, 0.85], [15, '5', 0.7, 0.45]], [[0, 'R', 3.2], [4, '5', 3, 0.85], [7, '5', 0.7, 0.5], [8, '3', 3.2, 0.9], [12, '>', 3, 0.85]]], 0.95);
      const quiet = b.id === 'A' || b.id === 'A3' || brk; // the parts to talk over: nobody plays a tune, the vibes only nod
      if (quiet) { if (b.i % 2 === 0) q.chord('vibes', q.pick([3, 6]), 6, 0.5, q.c.h, 'vibes'); } else if (b.id === 'A2') q.chord('vibes', b.i % 2 ? 2 : 11, 4, 0.45, q.c.h, 'vibes');
      if (b.id === 'A2' || (b.id === 'A3' && q.cyc % 3 === 2)) tune(q, 'lead', 'horn', this.head, 0.75);
      if (b.id === 'A' && q.n && b.i % 4 === 3) figure(q, 'lead', 'horn', easy(q.c, q.pick([[[10, 4, 0.9], [11, 5, 0.9], [12, 1, 2.6]], [[7, 4, 0.9], [8, 1, 4]]])), 62, 0.5);
      if (sec === 'B') { if (b.id === (q.odd ? 'B2' : 'B')) tune(q, 'vibes', 'vibes', this.song, 0.85); else if (b.i % 2) q.chord('vibes', 2, 10, 0.5, q.c.h, 'vibes'); }
    },
  },
  // Two for round eleven -----------------------------------------------------------------------------------
  // F minor. A trading floor in 1998 as the lights come on outside: strings off an old tape, cut and played again, a music box, a kick
  // that takes its time. intensity() builds a tower on it: a second clock, lower strings, a bass an octave down, high strings, more hands.
  crash98: {
    bpm: 89, swing: 0.58, trim: 0.75, crackle: 0.2, layered: true, air: [9000, 12500],
    fades: { // lane: [intensity where it starts to move, where it is done, level before, level after]
      clock: [0.2, 0.45, 0, 1], cello: [0.3, 0.6, 0, 1], low: [0.4, 0.7, 0, 1], high: [0.6, 0.9, 0, 1], stack: [0.7, 1, 0, 1], bass: [0.4, 0.8, 1, 0.8], box: [0.5, 1, 1, 0.85] },
    form: [['A', 'F:m9a F:m9a Db:maj9L G:half Ab:maj9 Eb:sus Db:maj9L C:alt'], ['A2', 'F:m9a F:m9a Db:maj9L G:half Ab:maj9 Eb:sus Db:maj9L C:alt'], ['B', 'Bb:m9 Bb:m9 Gb:maj9L Gb:maj9L Ab:maj9 Eb:13 G:half C:alt'],
      ['C', 'F:m9a Gb:maj9L Db:maj9L C:sus'], ['A3', 'F:m9a F:m9a Db:maj9L G:half Ab:maj9 Eb:sus Db:maj9L C:alt'], ['B2', 'Bb:m9 Bb:m9 Gb:maj9L Gb:maj9L Ab:maj9 Eb:13 G:half C:alt']],
    kit: ['kickT', 'snareF', 'ghost', 'rim', 'hatC', 'hatO', 'relay', 'clap', 'tom', 'bass', 'sub', 'reel', 'box', 'crackle'],
    lanes: { kick: [0.49, 0, 0], snare: [0.5, 0.02, 0.07, 0, 5600], hat: [0.8, 0.2, 0.02, 0, 7500], bass: [0.58, 0, 0, 1], chop: [0.31, -0.12, 0.16, 1, 2600], box: [0.17, 0.25, 0.4, 1, 4200], song: [0.24, 0.12, 0.3, 1, 2400],
      clock: [1.5, -0.35, 0.12], cello: [0.3, -0.25, 0.2, 1, 1500], low: [0.34, 0, 0, 1], high: [0.13, 0.3, 0.45, 1, 2800], stack: [0.36, 0.1, 0.12] },
    teeth: [[[0, 84, 2], [3, 80, 1.6], [5, 79, 2.5], [8, 75, 2], [11, 77, 4]], [[3, 80, 1.6], [5, 82, 2], [8, 79, 5]], [[0, 84, 2], [3, 80, 1.6], [5, 79, 2.5], [8, 77, 2], [11, 75, 4]], [[3, 77, 1.6], [5, 82, 2], [8, 73, 5]],
      [[0, 87, 2], [3, 84, 1.6], [5, 82, 2.5], [8, 79, 2], [11, 80, 4]], [[3, 80, 1.6], [5, 77, 2], [8, 82, 5]], [[0, 84, 2], [3, 77, 1.6], [5, 80, 2.5], [8, 79, 2], [11, 75, 4]], [[3, 73, 1.6], [5, 76, 2], [8, 79, 3], [12, 84, 3]]],
    alone: [[[0, 84, 2], [3, 80, 1.6], [5, 79, 2.5], [8, 75, 2], [11, 77, 4]], [[3, 80, 1.6], [5, 82, 2], [8, 78, 5]], [[0, 84, 2], [3, 80, 1.6], [5, 79, 2.5], [8, 77, 2], [11, 75, 4]], [[3, 79, 1.6], [5, 77, 2], [8, 72, 6]]],
    song: [[[0, 73, 7], [8, 72, 3], [12, 70, 3]], [[0, 68, 10]], [[0, 73, 5], [6, 75, 1.6], [8, 77, 7]], [[4, 75, 3], [8, 70, 7]], [[0, 72, 7], [8, 75, 7]], [[0, 73, 3], [4, 72, 3], [8, 67, 7]], [[0, 70, 7], [8, 73, 7]], [[0, 72, 5], [6, 70, 1.6], [8, 67, 6]]],
    cuts: [[[0, 5.6, 1], [6, 3.6, 0.8], [10, 5.6, 0.9]], [[0, 9.6, 1], [10, 2.6, 0.8], [13, 2.6, 0.7]], [[0, 5.6, 1], [6, 3.6, 0.8], [10, 5.6, 0.9]], [[0, 2.6, 0.9], [3, 6.6, 1], [10, 5.6, 0.9]]], // the same second of tape, let go and caught again
    play(q) {
      const { b, sec, last, c } = q, brk = sec === 'C', home = c.root === 36 ? 36 : 39, k = b.i % 4;
      // the altered chord has a flat sixth on top, so its fifth stays out of the low parts; under a major seventh the fifth leads on, not the seventh
      const feet = (cells) => cells.map(([s, d, ...x]) => [s, c.deg[2] === 4 && c.deg[1] === 1 && (d === 4 || d === -3) ? 0 : c.deg[6] === 11 && d === -1 ? -3 : d, ...x]);
      // the music box plays every other bar under people talking, all of it the second time, and is alone in the middle
      const full = b.id === 'A2' || (b.id === 'A3' && q.odd), table = brk ? this.alone : this.teeth, box = brk || full || (sec === 'A' && b.i % 2 === 0) ? table[b.i % table.length] : [], sings = b.id === (q.odd ? 'B2' : 'B');
      const mids = under(c, [...box, ...(sings ? this.song[b.i] : [])].map((e) => e[1]));
      if (!brk) { kicks(q, 'kickT', [[[0, 1], [10, 0.88]], [[0, 1], [7, 0.6], [11, 0.82]], [[0, 1], [10, 0.88]], [[0, 1], [3, 0.58], [9, 0.85]]]); back(q, 'snareF', 0.92); ghosts(q, b.id === 'A' ? 0.4 : 0.8); hats(q, { hi: 0.56, lo: 0.36, open: 0.2, off: b.id === 'A' ? 0.08 : 0.22 }); if (last) turn(q, 'snareF', 0.55); }
      else { q.hit('kick', 'kickT', 0, 0.9); q.hit('snare', 'rim', 12, 0.42); for (let s = 0; s < 16; s += 4) q.hit('hat', 'hatC', s, 0.32); }
      figure(q, 'bass', 'bass', feet(brk ? [[0, 0, 11]] : [[[0, 0, 5.4], [6, 0, 1.4, 0.7], [10, 4, 4.5, 0.85]], [[0, 0, 6.4], [7, 0, 2.6, 0.75], [11, -1, 3.4, 0.8]], [[0, 0, 5.4], [6, 0, 1.4, 0.7], [10, -3, 4.5, 0.85]], [[0, 0, 2.6], [3, 0, 5, 0.8], [9, 4, 3, 0.85], [13, -1, 2, 0.7]]][(b.i + q.cyc) % 4]), home, 0.9);
      if (sec === 'B' || brk) q.chord('reel', 0, 15.4, 0.72, mids, 'chop'); else this.cuts[(b.i + (q.odd ? 2 : 0)) % 4].forEach(([s, l, a]) => q.chord('reel', s, l, a * 0.78, mids, 'chop'));
      if (box.length) tune(q, 'box', 'box', table, full || brk ? 0.85 : 0.62);
      if (sings) tune(q, 'song', 'reel', this.song, 0.75); else if (sec === 'B') figure(q, 'box', 'box', easy(c, b.i % 2 ? [[4, 4, 1.6], [7, 1, 5]] : [[0, 4, 1.6], [3, 0, 1.6], [6, 4, 6]]), 72, 0.55);
      // the storeys
      [0, 3, 6, 8, 11, 14].forEach((s, k) => q.hit('clock', 'relay', s, (k % 3 ? 0.32 : 0.5) * (0.9 + q.rng() * 0.15), { take: k % 3 }));
      figure(q, 'cello', 'reel', feet(b.i % 2 ? [[0, 0, 7.4], [8, 4, 7.4, 0.9]] : [[0, 0, 15.4]]), home, 0.8);
      figure(q, 'low', 'sub', feet(brk ? [[0, 0, 13]] : b.i % 2 ? [[0, 0, 9.4], [11, 0, 3.4, 0.8]] : [[0, 0, 9.4], [10, 0, 5, 0.85]]), 29, 0.9);
      const sky = under({ v: close([c.fifth % 12, c.third % 12, c.root % 12], 72) }, [...mids, ...box.map((e) => e[1]), ...(sings ? this.song[b.i].map((e) => e[1]) : [])]); if (sky.length) q.note('high', 'reel', 0, sky[k % sky.length], 15.4, 0.75);
      if (!brk) { back(q, 'clap', 0.6); for (let s = 0; s < 16; s += 4) q.hit('stack', 'tom', s, s ? 0.3 : 0.5, { take: 1 }); }
    },
  },
  // E flat major. One whole interview day: the first coffee, a clean electric piano, somebody clicking their fingers in the lift. Over the
  // day (intensity) the walk slows to a stroll, the snare lands half as often, the light goes warm, and the piano stops trying to impress.
  day: {
    bpm: 93, swing: 0.61, trim: 0.78, crackle: 0.09, layered: true, air: [15000, 5200],
    fades: {
      snap: [0.2, 0.45, 1, 0], skip: [0.3, 0.48, 1, 0], snare: [0.42, 0.58, 1, 0], lead: [0.45, 0.72, 1, 0], comp: [0.5, 0.75, 1, 0], walk: [0.5, 0.65, 1, 0], hat: [0.4, 0.75, 1, 0.3],
      hold: [0.25, 0.55, 0, 1], stroll: [0.42, 0.57, 0, 1], half: [0.5, 0.65, 0, 1], dusk: [0.7, 0.88, 0, 1] },
    form: [['A', 'Eb:maj9 C:m9 Ab:maj9L Bb:sus G:m7p C:m9 F:m9 Bb:13'], ['A2', 'Eb:maj9 C:m9 Ab:maj9L Bb:sus G:m7p C:m9 F:m9 Bb:13'], ['B', 'Ab:maj9L Ab:maj9L G:m7p C:m9 F:m9 Db:13 Eb:maj9 Bb:sus'],
      ['A3', 'Eb:maj9 C:m9 Ab:maj9L Bb:sus G:m7p C:m9 F:m9 Bb:13'], ['C', 'Ab:maj9L Db:13 Eb:maj9 C:m9 F:m9 G:m7p C:m9 Bb:sus'], ['B2', 'Ab:maj9L Ab:maj9L G:m7p C:m9 F:m9 Db:13 Eb:maj9 Bb:sus']],
    kit: ['kickH', 'snareH', 'ghost', 'rim', 'hatC', 'hatO', 'snap', 'bass', 'keys', 'felt', 'velvet', 'crackle'],
    lanes: { kick: [0.51, 0, 0], skip: [0.51, 0, 0], snare: [0.56, 0.03, 0.05, 0, 6500], hat: [0.85, 0.2, 0.02, 0, 8500], snap: [0.42, -0.28, 0.2], walk: [0.54, 0, 0, 1], comp: [0.19, -0.14, 0.12, 1, 3800], lead: [0.26, 0.14, 0.22, 1, 4200],
      stroll: [0.85, 0, 0, 1], half: [1, 0.03, 0.14, 0, 3200], hold: [0.17, -0.08, 0.2, 1, 1700], dusk: [0.3, 0.2, 0.4, 1, 2200] },
    head: [[[2, 70, 1], [3, 74, 2], [6, 72, 1.6], [8, 67, 5]], [[6, 67, 0.9], [7, 70, 0.9], [8, 74, 1.6], [10, 72, 4]], [[2, 70, 1], [3, 75, 2], [6, 74, 1.6], [8, 72, 5]], [[8, 70, 1.6], [10, 68, 1.6], [12, 65, 3]],
      [[2, 70, 1], [3, 74, 2], [6, 77, 1.6], [8, 74, 5]], [[6, 75, 0.9], [7, 74, 0.9], [8, 70, 1.6], [10, 67, 4]], [[2, 68, 1], [3, 72, 2], [6, 75, 1.6], [8, 79, 5]], [[4, 77, 1.6], [6, 74, 1.6], [8, 72, 1.6], [10, 70, 5]]],
    song: [[[0, 75, 5], [6, 79, 1.6], [8, 77, 6]], [[6, 74, 1.6], [8, 72, 6]], [[0, 74, 5], [6, 77, 1.6], [8, 70, 6]], [[6, 72, 1.6], [8, 75, 6]], [[0, 72, 5], [6, 75, 1.6], [8, 80, 6]], [[6, 77, 1.6], [8, 75, 3], [12, 73, 3]], [[0, 74, 5], [6, 70, 1.6], [8, 67, 6]], [[6, 68, 1.6], [8, 70, 6]]],
    steps: [[[0, 0, 3.3], [4, 2, 3.1, 0.85], [8, 4, 3.3, 0.93], [12, 5, 3.1, 0.82]], [[0, 0, 3.3], [4, 1, 3.1, 0.85], [8, 4, 3.3, 0.93], [12, 2, 2.4, 0.8], [15, 1, 0.8, 0.5]], [[0, 0, 3.3], [4, 4, 2.6, 0.85], [7, 4, 0.8, 0.5], [8, 2, 3.3, 0.93], [12, 1, 3.1, 0.82]]],
    play(q) {
      const { b, sec, last, c } = q, brk = sec === 'C', small = b.id === 'A' || b.id === 'A3' && !q.odd || brk; // small: the parts to talk over
      q.hit('kick', 'kickH', 0, 0.92); if (!brk) [[[10, 0.72]], [[7, 0.5], [10, 0.7]], [[10, 0.72]], [[6, 0.5], [11, 0.68]]][b.i % 4].forEach(([s, v]) => q.hit('skip', 'kickH', s, v));
      if (brk) back(q, 'rim', 0.5); else { back(q, 'snareH', 0.78); if (b.id !== 'A') ghosts(q, 0.6, 0.17); if (last) turn(q, 'snareH', 0.45); }
      hats(q, { hi: 0.5, lo: 0.34, open: brk ? 0 : 0.25, off: 0.12 }); [4, 12].forEach((s) => q.hit('snap', 'snap', s, brk ? 0.8 : 0.62, { late: 0.004 })); if (b.i % 4 === 3) q.hit('snap', 'snap', 14, 0.4);
      figure(q, 'walk', 'bass', this.steps[(b.i + q.cyc + (sec === 'B' ? 1 : 0)) % 3].map(([s, d, ...x]) => [s, d === 5 && c.deg[6] !== 11 ? 6 : d === 1 && c.deg[2] === 3 ? 3 : d === 1 && c.deg[1] === 1 ? 2 : d, ...x]), 32, 0.9); // no foot on a sixth against a flat seventh, or a second against a minor third
      const cells = b.id === 'A2' || (b.id === 'A3' && q.odd) ? this.head[b.i] : b.id === (q.odd ? 'B2' : 'B') ? this.song[b.i] : null;
      const fill = !cells && (b.i % 4 === 3 || (sec === 'B' && b.i % 2)) ? easy(c, q.pick([[[8, 4, 1.6], [10, 1, 4]], [[6, 0, 0.9], [7, 1, 0.9], [8, 4, 5]], [[10, 6, 1.6], [12, 4, 3]]])) : [], late = b.i % 2 ? [] : easy(c, q.pick([[[4, 4, 3], [8, 1, 7]], [[6, 0, 1.6], [8, 4, 7]], [[2, 4, 5], [8, 0, 7]]]));
      comp(q, 'keys', small ? [[[2, 5, 0.62]], [[0, 3, 0.62], [7, 5, 0.5]], [[3, 7, 0.6]]] : [[[0, 5, 0.75], [7, 1.2, 0.5], [10, 4, 0.6]], [[2, 1.2, 0.55], [3, 6, 0.7], [11, 3, 0.5]], [[0, 3, 0.72], [6, 7, 0.62]]], 1, 'comp', under(c, cells ? cells.map((e) => e[1]) : inScale(c, fill, 63)));
      if (cells) tune(q, 'lead', 'keys', sec === 'A' ? this.head : this.song, 0.72); else figure(q, 'lead', 'keys', fill, 63, 0.55);
      // the evening
      figure(q, 'stroll', 'bass', b.i % 2 ? [[0, 0, 7.4], [8, 4, 7, 0.8]] : [[0, 0, 10], [12, 4, 3.4, 0.7]], 32, 0.9);
      q.hit('half', 'snareH', 8, 0.66, { late: 0.012 }); if (b.i % 2) q.hit('half', 'rim', 14, 0.22);
      q.chord('velvet', 0, 15.2, 0.6, under(c, inScale(c, late, 62)), 'hold');
      figure(q, 'dusk', 'felt', late, 62, 0.65);
    },
  },
  // E flat minor, for the hall of machines. Quiet: a warm piano and vibes over a slow kick. When the price moves the machines wake: a sixteenth pulse,
  // relays and a falling line in plucked strings take over, and the tune lets go, like the buyers do.
  crash10: {
    bpm: 95, swing: 0.56, trim: 0.84, crackle: 0.06, layered: true, air: [5200, 14000],
    fades: { lead: [0.4, 0.7, 1, 0.15], keys: [0.5, 0.85, 1, 0.45], knock: [0.2, 0.5, 1, 0], snare: [0.2, 0.5, 0, 1], hat: [0.1, 0.5, 0.4, 1], pulse: [0.12, 0.6, 0.1, 1], relay: [0.25, 0.7, 0.15, 1], drop: [0.4, 0.75, 0, 1], push: [0.5, 0.75, 0, 1] },
    form: [['A', 'Eb:m9 B:maj9L Ab:m9 Bb:sus Eb:m9 B:maj9L F:half Bb:alt'], ['A2', 'Eb:m9 B:maj9L Ab:m9 Bb:sus Eb:m9 B:maj9L F:half Bb:alt'], ['B', 'Ab:m9 Ab:m9 Gb:maj9 Gb:maj9 B:maj9L B:maj9L F:half Bb:alt'],
      ['C', 'Eb:m9 B:maj9L Ab:m9 Bb:sus'], ['A3', 'Eb:m9 B:maj9L Ab:m9 Bb:sus Eb:m9 B:maj9L F:half Bb:alt'], ['B2', 'Ab:m9 Ab:m9 Gb:maj9 Gb:maj9 B:maj9L B:maj9L F:half Bb:alt']],
    kit: ['kickH', 'snareH', 'ghost', 'rim', 'hatC', 'relay', 'pulse', 'sub', 'felt', 'vibes', 'pizz', 'velvet', 'crackle'],
    lanes: { kick: [0.52, 0, 0], push: [0.5, 0, 0], snare: [0.56, 0.03, 0.06, 0, 3600], knock: [0.5, 0.1, 0.2], hat: [0.75, 0.2, 0.03, 0, 8000], relay: [0.34, -0.32, 0.06, 0, 4200], bass: [0.32, 0, 0, 1], pulse: [0.42, -0.06, 0.04, 1, 1500],
      keys: [0.27, -0.14, 0.24, 1, 3000], lead: [0.24, 0.17, 0.34, 1, 3600], pad: [0.1, 0.1, 0.3, 1, 1700], drop: [0.42, 0.3, 0.2, 1, 3600] },
    // a line that steps down a plank at a time, and once climbs back
    head: [[[2, 82, 1.6], [4, 80, 1.6], [6, 78, 5]], [[6, 78, 1.6], [8, 75, 5]], [[2, 78, 1.6], [4, 75, 1.6], [6, 73, 5]], [[8, 75, 1.6], [10, 77, 4]], [[2, 82, 1.6], [4, 80, 1.6], [6, 78, 5]], [[6, 80, 1.6], [8, 82, 6]], [[2, 80, 1.6], [4, 77, 1.6], [6, 75, 5]], [[4, 74, 6]]],
    code: [[0, 3, 4, 7, 10, 11, 14], [2, 3, 6, 8, 11, 12, 15], [0, 3, 6, 7, 9, 12, 14], [1, 3, 4, 8, 10, 13]],
    play(q) {
      const { b, sec, last, c } = q, brk = sec === 'C', alt = c.deg[2] === 4 && c.deg[1] === 1;
      q.hit('kick', 'kickH', 0, 0.95); if (!brk) { q.hit('kick', 'kickH', [10, 7, 10, 6][b.i % 4], 0.75); [[3, 0.55], [11, 0.65]].forEach(([s, v]) => { if (!(last && s > 10)) q.hit('push', 'kickH', s, v); }); [4, 12].forEach((s) => { q.hit('snare', 'snareH', s, 0.82, { late: 0.004 }); q.hit('knock', 'rim', s, 0.6); }); } else q.hit('knock', 'rim', 12, 0.55);
      for (let s = 0; s < 16; s += 2) q.hit('hat', 'hatC', s, (s % 4 ? 0.34 : 0.5) * (0.9 + q.rng() * 0.15), { take: s % 4 ? 0 : 1 });
      this.code[(b.i + q.cyc) % 4].forEach((s, k) => q.hit('relay', 'relay', s, (k % 3 ? 0.36 : 0.5) * (0.9 + q.rng() * 0.2), { take: k % 3 }));
      const low = c.root + (c.root < 44 ? 12 : 0); for (let s = 0; s < 16; s += brk ? 2 : 1) q.note('pulse', 'pulse', s, low, 0.8, s % 8 === 0 ? 0.85 : s % 4 === 0 ? 0.65 : s % 2 ? 0.36 : 0.5);
      q.bassLine(alt ? [[[0, 'R', 9], [12, '>', 3, 0.8]]] : [[[0, 'R', 6], [10, 'R', 3, 0.8]], [[0, 'R', 6], [7, 'R', 1.4, 0.7], [10, '5', 4, 0.8]]], 0.85, 'sub');
      comp(q, 'felt', brk ? [[[0, 13, 0.7]]] : [[[0, 6, 0.75], [10, 4, 0.5]], [[2, 9, 0.68]], [[0, 3, 0.7], [6, 7, 0.58]]], 1);
      if (sec === 'B' || brk) q.chord('velvet', 0, 15.5, 0.7, open(c), 'pad');
      if (b.id === 'A' ? q.cyc % 2 === 0 : b.id === 'A2' || (b.id === 'A3' && q.odd)) tune(q, 'lead', 'vibes', this.head, 0.75); else if (sec === 'B' && !alt) figure(q, 'lead', 'vibes', b.i % 2 ? [[6, 4, 1.6], [8, 2, 5]] : [[0, 4, 3], [6, 2, 1.6], [8, 1, 5]], 65, 0.6);
      const falls = [...c.h].sort((x, y) => y - x); (brk ? [0, 8] : [0, 3, 6, 8, 11, 14]).forEach((s, k) => q.note('drop', 'pizz', s, falls[k % falls.length] + 12, 1.6, 0.75 - k * 0.05, { late: 0.004 }));
    },
  },
  // One for round fourteen ----------------------------------------------------------------------------------
  // C minor. A cellar with oil in it, April 2020: a slow, tired sea song on a blown keyboard, a dusty electric piano, a chain that clanks on the
  // off-beat, and one drop that keeps falling. intensity() is how far the price has sunk: the chain comes in, the bass goes underwater, the drops hurry.
  crash20: {
    bpm: 82, swing: 0.63, trim: 0.84, crackle: 0.08, layered: true, air: [3600, 11500],
    fades: { knock: [0.25, 0.55, 1, 0.3], snare: [0.2, 0.5, 0, 1], hat: [0.1, 0.45, 0.35, 1], bass: [0.55, 0.8, 1, 0.45], deep: [0.5, 0.8, 0, 1], clank: [0.3, 0.6, 0, 1], drip: [0.05, 0.3, 0.6, 1], hurry: [0.55, 0.85, 0, 1], keys: [0.6, 1, 1, 0.7] },
    form: [['A', 'C:m9 Ab:maj9L F:m9 G:alt C:m9 Ab:maj9L D:half G:alt'], ['A2', 'C:m9 Ab:maj9L F:m9 G:alt C:m9 Ab:maj9L D:half G:alt'], ['B', 'F:m9 F:m9 Eb:maj9 Eb:maj9 Ab:maj9L Ab:maj9L D:half G:alt'],
      ['C', 'C:m9 Ab:maj9L F:m9 G:alt'], ['A3', 'C:m9 Ab:maj9L F:m9 G:alt C:m9 Ab:maj9L D:half G:alt'], ['B2', 'F:m9 F:m9 Eb:maj9 Eb:maj9 Ab:maj9L Ab:maj9L D:half G:alt']],
    kit: ['kickH', 'snareH', 'ghost', 'rim', 'hatC', 'chalk', 'bass', 'sub', 'dusty', 'blown', 'velvet', 'pizz', 'crackle'],
    lanes: { kick: [0.52, 0, 0], snare: [0.56, 0.03, 0.08, 0, 4200], knock: [0.5, 0.1, 0.24], hat: [0.7, 0.2, 0.03, 0, 7500], clank: [0.4, -0.28, 0.18, 0, 3600], bass: [0.56, 0, 0, 1], deep: [0.36, 0, 0, 1],
      keys: [0.27, -0.14, 0.26, 1, 2800], lead: [0.21, 0.15, 0.36, 1, 3400], pad: [0.1, 0.1, 0.3, 1, 1600], drip: [0.4, 0.32, 0.34, 1, 3800], hurry: [0.34, -0.3, 0.26, 1, 3600] },
    // four short lines like a sea song: up a little, and always back down to where it began
    head: [[[0, 79, 3], [4, 77, 1.6], [6, 75, 1.6], [8, 74, 5]], [[4, 72, 1.6], [6, 75, 1.6], [8, 79, 6]], [[0, 80, 3], [4, 79, 1.6], [6, 77, 1.6], [8, 75, 5]], [[6, 77, 1.6], [8, 75, 1.6], [10, 71, 5]], [[0, 79, 3], [4, 82, 1.6], [6, 79, 1.6], [8, 75, 5]], [[4, 75, 1.6], [6, 74, 1.6], [8, 72, 6]], [[0, 77, 3], [4, 75, 1.6], [6, 74, 1.6], [8, 72, 5]], [[6, 71, 1.6], [8, 74, 6]]],
    play(q) {
      const { b, sec, last, c } = q, brk = sec === 'C', alt = c.deg[2] === 4 && c.deg[1] === 1;
      q.hit('kick', 'kickH', 0, 0.95); if (!brk) { [[[7, 0.7]], [[10, 0.75]], [[6, 0.6], [10, 0.75]], [[7, 0.7], [11, 0.55]]][b.i % 4].forEach(([s, v]) => { if (!(last && s > 10)) q.hit('kick', 'kickH', s, v); }); [4, 12].forEach((s) => { q.hit('snare', 'snareH', s, 0.82, { late: 0.01 }); q.hit('knock', 'rim', s, 0.55, { late: 0.006 }); }); ghosts(q, b.id === 'A' ? 0.3 : 0.6); } else q.hit('knock', 'rim', 12, 0.55);
      for (let s = 0; s < 16; s += 2) q.hit('hat', 'hatC', s, (s % 4 ? 0.3 : 0.46) * (0.9 + q.rng() * 0.15), { take: s % 4 ? 0 : 1 });
      (brk ? [[14, 0]] : [[2, 0], [3, 1], [10, 2], [11, 0]]).forEach(([s, take]) => q.hit('clank', 'chalk', s, 0.6 - take * 0.08, { take }));
      const pats = alt ? [[[0, 'R', 7], [12, '>', 3, 0.8]]] : [[[0, 'R', 5], [6, 'R', 1.4, 0.7], [8, '5', 5, 0.85]], [[0, 'R', 7], [10, '5', 2, 0.8], [13, 'R', 1.6, 0.7]]]; q.bassLine(pats, brk ? 0.75 : 0.9);
      q.note('deep', 'sub', 0, c.root + (c.root < 40 ? 12 : 0), brk ? 14 : 9, 0.85, {}); if (!brk) q.note('deep', 'sub', 10, c.root + (c.root < 40 ? 12 : 0), 4.5, 0.7, {});
      comp(q, 'dusty', brk ? [[[0, 13, 0.7]]] : [[[2, 6, 0.72], [10, 4, 0.5]], [[0, 3, 0.7], [6, 7, 0.6]], [[2, 9, 0.68]]], 1);
      if (sec === 'B' || brk) q.chord('velvet', 0, 15.5, 0.7, open(c), 'pad');
      if (b.id === 'A' ? q.cyc % 2 === 0 : b.id === 'A2' || (b.id === 'A3' && q.odd)) tune(q, 'lead', 'blown', this.head, 0.76); else if (sec === 'B' && !alt) figure(q, 'lead', 'blown', b.i % 2 ? [[6, 4, 1.6], [8, 2, 5]] : [[0, 2, 3], [6, 4, 1.6], [8, 1, 5]], 65, 0.56);
      const up = [...c.h].sort((x, y) => y - x); q.note('drip', 'pizz', [14, 6, 11, 3][b.i % 4], up[b.i % up.length] + 12, 2, 0.8, {}); if (!brk) [1, 4, 7, 10, 13].forEach((s, k) => q.note('hurry', 'pizz', s, up[k % up.length] + 12, 1.6, 0.7 - k * 0.06, { late: 0.004 }));
    },
  },
  // One for round twelve ------------------------------------------------------------------------------------
  // G sharp minor, written as A flat. A hall with nobody in it, January 2021, rain, and everyone at home on a bad line: felt piano, a stick on the
  // rim, somebody practising a blown keyboard in a kitchen. One long note goes up a step a bar for eight bars and starts again: the balloon.
  // intensity() opens the line (muffled to clear), brings the drums into the room, then ropes (plucked threes over the four), a bass that runs, and breath.
  crash21: {
    bpm: 92, swing: 0.625, trim: 0.8, crackle: 0.07, rain: 0.045, layered: true, air: [3300, 12500],
    fades: { // lane: [intensity where it starts to move, where it is done, level before, level after]
      skip: [0.15, 0.4, 0, 1], knock: [0.25, 0.5, 1, 0], bass: [0.5, 0.72, 1, 0], snare: [0.2, 0.5, 0, 1], hat: [0.05, 0.4, 0.3, 1], rise: [0.05, 0.5, 0.25, 1], ropes: [0.35, 0.7, 0, 1], run: [0.5, 0.72, 0, 1], shake: [0.5, 0.85, 0, 1], huff: [0.65, 0.95, 0, 1], piano: [0.5, 1, 1, 0.75] },
    form: [['A', 'Ab:m9a E:maj9L B:maj9 Gb:sus Ab:m9a E:maj9L Db:m9 Eb:alt'], ['A2', 'Ab:m9a E:maj9L B:maj9 Gb:sus Ab:m9a E:maj9L Db:m9 Eb:alt'], ['B', 'Db:m9 Db:m9 B:maj9 B:maj9 E:maj9L E:maj9L Bb:half Eb:alt'],
      ['C', 'Ab:m9a E:maj9L Db:m9 Gb:sus'], ['A3', 'Ab:m9a E:maj9L B:maj9 Gb:sus Ab:m9a E:maj9L Db:m9 Eb:alt'], ['B2', 'Db:m9 Db:m9 B:maj9 B:maj9 E:maj9L E:maj9L Bb:half Eb:alt']],
    kit: ['kickH', 'snareH', 'ghost', 'rim', 'hatC', 'hatO', 'shaker', 'huff', 'bass', 'felt', 'blown', 'velvet', 'pizz', 'crackle', 'rain'],
    lanes: { kick: [0.5, 0, 0], skip: [0.55, 0, 0], snare: [0.6, 0.03, 0.06, 0, 6800], knock: [0.5, 0.1, 0.22], hat: [0.8, 0.2, 0.02, 0, 8500], shake: [0.5, -0.3, 0.04, 0, 7500], huff: [0.32, -0.12, 0.1], bass: [0.58, 0, 0, 1], run: [0.54, 0, 0, 1],
      piano: [0.27, -0.14, 0.24, 1, 3000], lead: [0.2, 0.16, 0.34, 1, 3600], rise: [0.13, -0.05, 0.3, 1, 2400], ropes: [0.46, 0.32, 0.2, 1, 3800] },
    // two short breaths and a long one, a little higher each time
    head: [[[2, 75, 0.9], [3, 75, 0.9], [4, 78, 5]], [[6, 75, 1.6], [8, 71, 5]], [[2, 75, 0.9], [3, 75, 0.9], [4, 78, 3], [8, 82, 5]], [[6, 80, 1.6], [8, 73, 6]],
      [[2, 78, 0.9], [3, 78, 0.9], [4, 83, 5]], [[6, 82, 0.9], [7, 80, 0.9], [8, 78, 5]], [[2, 76, 0.9], [3, 76, 0.9], [4, 80, 3], [8, 75, 5]], [[4, 73, 1.6], [6, 71, 1.6], [8, 67, 6]]],
    song: [[[0, 71, 5], [6, 73, 1.6], [8, 76, 6]], [[6, 75, 1.6], [8, 73, 5]], [[0, 70, 5], [6, 73, 1.6], [8, 78, 6]], [[6, 75, 1.6], [8, 70, 5]], [[0, 71, 5], [6, 75, 1.6], [8, 80, 6]], [[6, 78, 1.6], [8, 75, 6]], [[0, 76, 5], [6, 73, 1.6], [8, 68, 6]], [[4, 67, 3], [8, 70, 3], [12, 73, 3]]],
    up: { A: [63, 66, 68, 71, 75, 78, 80, 82], B: [64, 68, 70, 73, 75, 78, 80, 82], C: [63, 66, 71, 73] },
    play(q) {
      const { b, sec, last, c } = q, brk = sec === 'C', alt = c.deg[2] === 4 && c.deg[1] === 1, feet = (cells) => cells.map(([s, d, ...x]) => [s, alt && d === 4 ? 0 : d, ...x]); // no plain fifth under the chord with a flat sixth in it
      const table = sec === 'B' ? this.song : this.head, plays = b.id === 'A2' ? q.cyc % 3 !== 2 : b.id === 'A3' ? q.cyc % 3 === 2 : b.id === (q.odd ? 'B2' : 'B'), sung = plays ? table[b.i] : [];
      const rise = this.up[sec][b.i], nod = !plays && b.i % 4 === 1 + 2 * (q.cyc % 2) ? easy(c, q.pick([[[8, 4, 0.9], [9, 4, 0.9], [10, 6, 4.6]], [[6, 4, 0.9], [7, 4, 0.9], [8, 7, 6]], [[10, 6, 0.9], [11, 4, 4]]])) : [];
      const above = [rise, ...sung.map((e) => e[1]), ...inScale(c, nod, 63)], mids = under(c, above);
      // drums: the kick answers itself in the middle of the bar, never on the usual push before the second backbeat
      if (brk) { q.hit('kick', 'kickH', 0, 0.85); q.hit('knock', 'rim', 12, 0.6); q.hit('snare', 'snareH', 12, 0.6, { late: 0.01 }); }
      else { q.hit('kick', 'kickH', 0, 0.95); if (b.i % 2) q.hit('kick', 'kickH', 8, 0.75); [[[3, 0.6], [8, 0.85]], [[7, 0.55], [14, 0.5]], [[3, 0.6], [8, 0.85]], [[5, 0.6], [11, 0.6]]][b.i % 4].forEach(([s, v]) => { if (!(last && s > 12)) q.hit('skip', 'kickH', s, v); }); back(q, 'snareH', 0.9); [4, 12].forEach((s) => q.hit('knock', 'rim', s, s > 4 ? 0.62 : 0.5, { late: 0.008 })); ghosts(q, b.id === 'A' ? 0.4 : 0.8); if (last) turn(q, 'snareH', 0.5); }
      hats(q, { hi: brk ? 0.36 : 0.52, lo: brk ? 0.22 : 0.36, open: 0, off: 0.14 }); q.hit('hat', 'hatC', 0, brk ? 0.32 : 0.48); if (!brk && b.i % 4 === 1) q.hit('hat', 'hatO', 15, 0.26, { len: 1 }); // hats() leaves out the first step when nothing opens
      if (!brk) for (let s = 0; s < 16; s++) if (s % 4) q.hit('shake', 'shaker', s, (s % 2 ? 0.3 : 0.5) * (0.88 + q.rng() * 0.2));
      [[2, 0], [6, 2], [10, 1], [14, 3]].forEach(([s, take]) => { if (!brk || s > 8) q.hit('huff', 'huff', s, take > 1 ? 0.6 : 0.5, { take }); });
      figure(q, 'bass', 'bass', feet(brk ? [[0, 0, 11]] : [[[0, 0, 6.4], [8, 0, 5, 0.85]], [[0, 0, 6], [7, 4, 0.8, 0.6], [8, 0, 3.4, 0.85], [12, 4, 3, 0.75]], [[0, 0, 2.6], [3, 0, 4.4, 0.75], [8, 4, 6, 0.85]]][(b.i + q.cyc) % 3]), 32, 0.92);
      figure(q, 'run', 'bass', feet(brk ? [[0, 0, 5], [8, 0, 5, 0.85]] : [[0, 0, 1.6], [2, 0, 1.2, 0.7], [3, 0, 0.9, 0.75], [6, 4, 1.6, 0.8], [8, 0, 1.6, 0.95], [10, 0, 1.2, 0.7], [11, b.i % 2 ? 4 : 0, 0.9, 0.7], [14, 4, 1.6, 0.85]]), 32, 0.9);
      comp(q, 'felt', brk ? [[[0, 13, 0.75]]] : b.id === 'A' ? [[[0, 7, 0.75]], [[2, 7, 0.68], [12, 3, 0.45]], [[0, 3, 0.7], [6, 8, 0.58]]] : [[[0, 5, 0.78], [6, 1.6, 0.5], [11, 4, 0.6]], [[0, 2.4, 0.72], [3, 7, 0.68], [14, 1.6, 0.45]], [[2, 4, 0.65], [8, 6, 0.7]]], 1, 'piano', mids);
      if (plays) tune(q, 'lead', 'blown', table, 0.78); else figure(q, 'lead', 'blown', nod, 63, 0.58);
      q.note('rise', 'velvet', 0, rise, 15.3, 0.8, { late: 0.01 });
      const near = [...above, ...mids], clear = c.h.filter((m) => !near.some((a) => [1, 11, 13].includes(Math.abs(a - m)))), pull = clear.length ? [...clear, clear[0] + 12].filter((m) => !near.some((a) => Math.abs(a - m) === 1)) : [];
      if (pull.length) (brk ? [0, 6, 12] : [0, 3, 6, 9, 12, 14]).forEach((s, k) => q.note('ropes', 'pizz', s, pull[(k + b.i) % pull.length], 1.8, (k % 3 ? 0.6 : 0.78) * (0.92 + q.rng() * 0.1), { late: 0.004 }));
    },
  },
  // Tapes for the hall -------------------------------------------------------------------------------
  // 1: B flat. Vibes and an upright, collar up, walking home past the club.
  'tape-1': {
    bpm: 90, swing: 0.63, trim: 0.76, crackle: 0.2,
    form: [['A', 'Bb:maj9 G:m9 C:m9 F:sus Bb:maj9 Db:maj9L Gb:maj9L F:sus'], ['A2', 'Bb:maj9 G:m9 C:m9 F:sus Bb:maj9 Db:maj9L Gb:maj9L F:sus'], ['B', 'Eb:maj9L Eb:maj9L D:m7p G:alt C:m9 C:m9 Gb:maj9L F:13'], ['A3', 'Bb:maj9 G:m9 C:m9 F:sus Bb:maj9 Db:maj9L Gb:maj9L F:sus'], ['C', 'Gb:maj9L Gb:maj9L F:sus F:sus'], ['B2', 'Eb:maj9L Eb:maj9L D:m7p G:alt C:m9 C:m9 Gb:maj9L F:13']],
    kit: ['kickH', 'snareH', 'ghost', 'rim', 'hatC', 'hatO', 'ride', 'bass', 'keys', 'vibes', 'horn', 'scratch', 'crackle'],
    lanes: { kick: [0.56, 0, 0], snare: [0.68, 0.03, 0.05], hat: [0.9, 0.2, 0.02], bass: [0.54, 0, 0, 1], keys: [0.17, -0.15, 0.16, 1], lead: [0.27, 0.15, 0.3, 1], horn: [0.2, 0.3, 0.3, 1], dj: [0.4, -0.3, 0.12, 1] },
    head: [[[2, 74, 1], [3, 77, 2], [6, 75, 1], [7, 74, 1], [8, 72, 4]], [[4, 70, 1], [6, 74, 1], [7, 77, 2], [10, 74, 4]], [[2, 75, 1], [3, 79, 2], [6, 77, 1], [7, 75, 1], [8, 74, 4]], [[4, 72, 1], [6, 70, 1], [7, 72, 1], [8, 67, 6]],
      [[2, 74, 1], [3, 77, 2], [6, 81, 2], [9, 79, 5]], [[2, 77, 1], [3, 80, 2], [6, 79, 1], [7, 77, 1], [8, 75, 5]], [[2, 75, 1], [3, 78, 2], [6, 77, 1], [7, 73, 1], [8, 72, 5]], [[4, 75, 1], [6, 74, 1], [7, 72, 1], [8, 67, 6]]],
    play(q) {
      const { b, sec, last } = q, brk = sec === 'C';
      if (!brk) { kicks(q, 'kickH', [[[0, 1], [7, 0.65], [9, 0.85]], [[0, 1], [10, 0.9]], [[0, 1], [7, 0.65], [9, 0.85]], [[0, 1], [6, 0.65], [10, 0.9]]]); back(q, 'snareH', 0.95); ghosts(q); hats(q); if (last) turn(q, 'snareH', 0.65); } else { q.hit('snare', 'rim', 4, 0.5); q.hit('snare', 'rim', 12, 0.5); }
      if (sec === 'B' || brk) [0, 4, 7, 8, 12, 15].forEach((s) => q.hit('hat', 'ride', s, s % 4 ? 0.2 : 0.32));
      q.bassLine([[[0, 'R', 3.4], [4, '3', 2.6, 0.75], [7, '5', 0.9, 0.7], [8, '5', 3], [12, '>', 3, 0.8]], [[0, 'R', 6], [9, '5', 3, 0.9], [14, '>', 1.8, 0.8]], [[0, 'R', 3], [6, '8', 1, 0.6], [7, '7', 2, 0.8], [10, '5', 4, 0.9]]], 0.93);
      comp(q, 'keys', [[[0, 9, 0.8], [11, 3, 0.45]], [[3, 10, 0.7]], [[0, 5, 0.75], [7, 7, 0.6]]], 1);
      if (sec === 'A' && (b.id !== 'A' || b.i > 3)) tune(q, 'lead', 'vibes', this.head, b.id === 'A3' && q.odd ? 0.5 : 0.8);
      if (sec === 'B') figure(q, 'lead', 'vibes', b.i % 2 ? [[4, 2, 1], [6, 1, 1], [7, 0, 4]] : [[0, 4, 1], [3, 6, 1], [6, 8, 2], [9, 6, 5]], 65, 0.65);
      if (sec === 'B' && b.i % 4 === 3) { stab(q, 'horn', 'horn', 8, 1, 0.5); stab(q, 'horn', 'horn', 11, 3, 0.55, { fall: true }); }
      if (brk && b.i % 2) q.hit('dj', 'scratch', 8, 0.45, { take: q.odd ? 1 : 0 });
    },
  },
  // 2: G seventh and hardly anywhere else. Clavinet, organ, a tambourine that never sits down.
  'tape-2': {
    bpm: 100, swing: 0.57, trim: 0.7, crackle: 0.12,
    form: [['A', 'G:13 G:13 C:13 G:13 G:13 G:13 C:13 D:sus'], ['A2', 'G:13 G:13 C:13 G:13 G:13 G:13 C:13 D:sus'], ['B', 'Bb:13 Bb:13 C:13 C:13 G:13 G:13 Eb:13 D:sus'], ['C', 'G:13 G:13 G:13 D:sus'], ['A3', 'G:13 G:13 C:13 G:13 G:13 G:13 C:13 D:sus'], ['B2', 'Bb:13 Bb:13 C:13 C:13 G:13 G:13 Eb:13 D:sus']],
    kit: ['kickF', 'snareH', 'ghost', 'hatC', 'hatO', 'tamb', 'cow', 'clap', 'bass', 'clav', 'organ', 'horn', 'scratch', 'crackle'],
    lanes: { kick: [0.52, 0, 0], snare: [0.66, 0.03, 0.05], hat: [0.8, 0.2, 0.02], perc: [0.42, -0.3, 0.05], bass: [0.54, 0, 0, 1], clav: [0.56, -0.25, 0.06, 1, 3400], organ: [0.11, 0.2, 0.2, 1, 3200], horn: [0.27, 0.3, 0.25, 1], dj: [0.45, -0.3, 0.12, 1] },
    funk: [[[0, 0, 0.8], [1, 0, 0.4, 0.4], [3, 6, 0.8, 0.9], [5, 0, 0.4, 0.5], [6, 7, 0.8], [9, 4, 0.5, 0.6], [10, 5, 0.8, 0.9], [13, 4, 0.5, 0.6], [14, 2, 0.8, 0.8]], [[0, 0, 0.8], [3, 4, 0.6, 0.8], [4, 5, 0.6, 0.8], [6, 7, 0.8], [7, 6, 0.6, 0.7], [10, 4, 0.8, 0.9], [11, 5, 0.4, 0.5], [14, 6, 0.8, 0.8]]],
    play(q) {
      const { b, sec, last, c } = q, brk = sec === 'C';
      kicks(q, 'kickF', [[[0, 1], [6, 0.7], [7, 0.75], [11, 0.85]], [[0, 1], [3, 0.65], [10, 0.9]], [[0, 1], [6, 0.7], [7, 0.75], [11, 0.85]], [[0, 1], [9, 0.8], [11, 0.7]]]); back(q, 'snareH', 0.95); ghosts(q, 1.3); hats(q, { open: 0.5, off: 0.3 }); if (last) turn(q, 'snareH', 0.7);
      for (let s = 0; s < 16; s += 2) q.hit('perc', 'tamb', s, s % 8 === 4 ? 0.55 : 0.24);
      if (brk) [0, 3, 6, 10, 12].forEach((s) => q.hit('perc', 'cow', s, 0.45)); if (sec === 'B') [4, 12].forEach((s) => q.hit('perc', 'clap', s, 0.5));
      q.bassLine([[[0, 'R', 1.4], [3, '8', 0.8, 0.8], [6, '7', 1.4, 0.85], [8, '5', 0.8, 0.7], [10, 'R', 1.6, 0.95], [13, '5', 0.7, 0.6], [14, '7', 1.4, 0.8]], [[0, 'R', 2.4], [5, '5', 0.8, 0.7], [6, '7', 0.8, 0.8], [7, '8', 1.6, 0.85], [10, '5', 1.6, 0.9], [14, '>', 1.6, 0.85]]], 1);
      if (!brk || b.i > 1) figure(q, 'clav', 'clav', this.funk[(b.i + q.cyc) % 2], 50, 0.85);
      if (b.id !== 'A') q.chord('organ', sec === 'B' ? 0 : 7, sec === 'B' ? 14 : 6, 0.7, undefined, 'organ'); else [2, 10].forEach((s) => q.chord('organ', s, 1, 0.6, undefined, 'organ'));
      if (b.id === 'A2' || b.id === 'A3') { if (b.i % 2) { stab(q, 'horn', 'horn', 2, 0.8, 0.65); stab(q, 'horn', 'horn', 5, 0.8, 0.6); stab(q, 'horn', 'horn', 6, 2.6, 0.7, { fall: b.i === 7 }); } }
      if (sec === 'B') figure(q, 'horn', 'horn', b.i % 2 ? [[8, 4, 1], [10, 5, 1], [11, 4, 1], [12, 2, 3]] : [[0, 4, 3], [4, 6, 1.6], [6, 7, 6]], 63, 0.6);
      if (brk) q.hit('dj', 'scratch', b.i % 2 ? 0 : 8, 0.5, { take: (b.i + q.cyc) % 4 });
    },
  },
  // 3: B minor. Drums, one deep note, one piano key, a lot of dark in between.
  'tape-3': {
    bpm: 84, swing: 0.59, trim: 0.68, crackle: 0.26,
    form: [['A', 'B:m7p B:m7p C:maj9L B:m7p B:m7p B:m7p C:maj9L F#:alt'], ['A2', 'B:m7p B:m7p C:maj9L B:m7p B:m7p B:m7p C:maj9L F#:alt'], ['B', 'E:m9 E:m9 B:m7p B:m7p G:maj9L G:maj9L F#:alt F#:alt'], ['A3', 'B:m7p B:m7p C:maj9L B:m7p B:m7p B:m7p C:maj9L F#:alt'], ['C', 'B:m7p B:m7p C:maj9L F#:alt'], ['B2', 'E:m9 E:m9 B:m7p B:m7p G:maj9L G:maj9L F#:alt F#:alt']],
    kit: ['kickF', 'snareF', 'ghost', 'hatC', 'hatO', 'sub', 'felt', 'dusty', 'strings', 'scratch', 'crackle'],
    lanes: { kick: [0.6, 0, 0], snare: [0.62, 0.02, 0.08], hat: [0.8, 0.2, 0.02], bass: [0.34, 0, 0, 1], keys: [0.42, -0.12, 0.3, 1], pad: [0.12, 0.15, 0.35, 1, 1300], dj: [0.4, -0.3, 0.12, 1] },
    bell: [[[0, 4, 3], [6, 4, 1.6], [11, 5, 3]], [[0, 4, 3], [6, 2, 1.6], [10, 0, 5]], [[0, 4, 3], [6, 4, 1.6], [11, 2, 3]], [[0, 4, 3], [3, 5, 1], [6, 4, 7]]],
    play(q) {
      const { b, sec, last, c } = q, brk = sec === 'C';
      if (!brk) { kicks(q, 'kickF', [[[0, 1], [9, 0.8], [10, 0.95]], [[0, 1], [7, 0.8]], [[0, 1], [9, 0.8], [10, 0.95]], [[0, 1], [3, 0.7], [11, 0.9]]]); back(q, 'snareF', 1); ghosts(q, 0.7); }
      else if (b.i > 1) back(q, 'snareF', 0.8, [12]);
      hats(q, { hi: brk ? 0.35 : 0.6, lo: brk ? 0.22 : 0.42, open: 0.12, off: 0.25 }); if (last && !brk) turn(q, 'snareF', 0.7);
      q.bassLine([[[0, 'R', 8], [10, 'R', 3, 0.85], [14, '>', 1.8, 0.8]], [[0, 'R', 5.6], [7, 'R', 2, 0.8], [10, '5', 5, 0.85]]], 0.95, 'sub');
      if (b.id !== 'A2' || b.i < 4 || q.odd) figure(q, 'keys', 'felt', this.bell[b.i % 4], sec === 'B' ? 66 : 59, 0.8);
      if (b.id === 'A2' || b.id === 'A3') { if (b.i % 4 === 1) figure(q, 'keys', 'felt', [[8, 7, 1], [9, 6, 1], [10, 4, 4]], 71, 0.45); }
      if (sec === 'B' || brk) q.chord('dusty', 0, 15.5, 0.8, undefined, 'pad');
      if (b.i % 4 === 3 && b.id !== 'A') q.hit('dj', 'scratch', 12, 0.42, { take: (q.cyc + b.i) % 2 }); else if (brk && b.i === 1) q.hit('dj', 'scratch', 0, 0.45, { take: 2 });
    },
  },
  // 4: F major with the windows down. Flute, organ, a bit of music box in the last chorus.
  'tape-4': {
    bpm: 96, swing: 0.59, trim: 0.68, crackle: 0.12,
    form: [['A', 'F:maj9 D:m9a G:m9 C:sus F:maj9 A:m7p Bb:maj9L C:sus'], ['A2', 'F:maj9 D:m9a G:m9 C:sus F:maj9 A:m7p Bb:maj9L C:sus'], ['B', 'Bb:maj9L Bb:maj9L A:m7p D:m9a G:m9 G:m9 Eb:maj9L C:sus'], ['A3', 'F:maj9 D:m9a G:m9 C:sus F:maj9 A:m7p Bb:maj9L C:sus'], ['C', 'Bb:maj9L A:m7p G:m9 C:sus'], ['B2', 'Bb:maj9L Bb:maj9L A:m7p D:m9a G:m9 G:m9 Eb:maj9L C:sus']],
    kit: ['kickH', 'snareH', 'ghost', 'rim', 'hatC', 'hatO', 'tamb', 'shaker', 'clap', 'bass', 'keys', 'organ', 'flute', 'glock', 'scratch', 'crackle'],
    lanes: { kick: [0.56, 0, 0], snare: [0.68, 0.03, 0.05], hat: [0.85, 0.2, 0.02], perc: [0.4, -0.3, 0.05], bass: [0.54, 0, 0, 1], keys: [0.17, -0.15, 0.14, 1], organ: [0.1, 0.25, 0.2, 1, 3000], lead: [0.2, 0.1, 0.3, 1], glock: [0.09, 0.3, 0.4, 1], dj: [0.4, -0.3, 0.12, 1] },
    head: [[[0, 72, 2], [3, 74, 0.9], [4, 77, 3], [8, 76, 1.6], [10, 72, 4]], [[0, 69, 2], [3, 72, 0.9], [4, 74, 3], [10, 72, 1], [12, 69, 3]], [[0, 70, 2], [3, 74, 0.9], [4, 77, 3], [8, 76, 1.6], [10, 74, 4]], [[0, 72, 6], [10, 74, 1], [12, 76, 1], [14, 77, 1.8]],
      [[0, 81, 4], [6, 79, 0.9], [7, 77, 0.9], [8, 76, 5]], [[0, 76, 2], [3, 74, 0.9], [4, 72, 3], [8, 67, 5]], [[0, 74, 2], [3, 77, 0.9], [4, 81, 3], [8, 79, 1.6], [10, 77, 4]], [[0, 79, 2], [3, 77, 0.9], [4, 74, 3], [10, 72, 4]]],
    play(q) {
      const { b, sec, last } = q, brk = sec === 'C';
      if (!brk) { kicks(q, 'kickH', [[[0, 1], [8, 0.8], [11, 0.7]], [[0, 1], [7, 0.7], [10, 0.9]], [[0, 1], [8, 0.8], [11, 0.7]], [[0, 1], [6, 0.65], [9, 0.8]]]); back(q, 'snareH', 0.95); ghosts(q); if (last) turn(q, 'snareH', 0.65); } else back(q, 'rim', 0.55);
      hats(q, { open: 0.35 }); for (const s of [4, 12]) q.hit('perc', sec === 'B' ? 'clap' : 'tamb', s, 0.55); for (let s = 1; s < 16; s += 2) q.hit('perc', 'shaker', s, 0.34, { late: -0.018 });
      q.bassLine([[[0, 'R', 3], [4, '3', 1.6, 0.8], [7, '5', 1, 0.8], [8, 'R', 2, 0.9], [11, '5', 2.6, 0.85]], [[0, 'R', 5], [6, '8', 1, 0.65], [8, '7', 1.6, 0.8], [10, '5', 3, 0.9], [14, '>', 1.8, 0.8]]], 0.93);
      comp(q, 'keys', [[[0, 5, 0.8], [7, 7, 0.65]], [[0, 2, 0.75], [3, 9, 0.7]], [[2, 4, 0.6], [8, 7, 0.7]]], 1);
      if (sec === 'B' || b.id === 'A3') q.chord('organ', 0, 15, 0.7, undefined, 'organ');
      if (sec === 'A' && (b.id !== 'A' || b.i > 3) && !(b.id === 'A2' && q.odd)) tune(q, 'lead', 'flute', this.head, 0.8);
      if (sec === 'B') figure(q, 'lead', 'flute', b.i % 2 ? [[2, 2, 1.6], [4, 1, 1.6], [6, 2, 1.6], [8, 0, 5]] : [[0, 4, 5], [6, 5, 1.6], [8, 4, 6]], 67, 0.7);
      if (b.id === 'A3' || brk || (b.id === 'A2' && q.odd)) figure(q, 'glock', 'glock', b.i % 2 ? [[2, 7, 1], [6, 4, 1], [10, 2, 3]] : [[2, 4, 1], [6, 7, 1], [10, 9, 3]], 77, 0.7);
      if (brk && b.i === 3) q.hit('dj', 'scratch', 12, 0.45, { take: 0 });
    },
  },
};
for (const [name, r] of Object.entries(ROOMS)) {
  FORM[name] = r; r.sections = r.form.map(([id, s]) => [id, bars(s).map(chordNamed)]); r.bars = [];
  r.sections.forEach(([id, ch]) => ch.forEach((c, i) => r.bars.push({ id, c, i, n: ch.length })));
  LANES[name] = r.lanes; TRIM[name] = r.trim; KIT[name] = r.kit;
}

// ---------------------------------------------------------------------------------------------------
// Buffers: built once per page and shared.
// ---------------------------------------------------------------------------------------------------
function toBuffer(list) {
  const chans = Array.isArray(list) ? list : [list];
  const b = new AudioBuffer({ length: chans[0].length, numberOfChannels: chans.length, sampleRate: chans[0].rate || SR });
  chans.forEach((c, i) => b.copyToChannel(c, i));
  return b;
}
function createCrate() {
  const store = new Map(), running = new Map(), stats = { ms: 0, worst: 0, worstName: '' };
  const start = (name) => {
    if (!running.has(name)) {
      let h = 7; for (const ch of name) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
      running.set(name, (FX[name] ? FX[name].build : CRATE[name])(mulberry(h)));
    }
    return running.get(name);
  };
  const finish = (name, out) => {
    running.delete(name);
    let v;
    if (out.stereo) v = [toBuffer(out)];
    else if (Array.isArray(out)) v = out.map(toBuffer);
    else { v = { keys: Object.keys(out).map(Number) }; for (const k of v.keys) v[k] = toBuffer(out[k]); }
    store.set(name, v);
  };
  /** Build until the time budget is spent. Returns true when the item is done. */
  const work = (name, until) => {
    if (store.has(name)) return true;
    const it = start(name);
    for (;;) {
      const r = it.next();
      if (r.done) { finish(name, r.value); return true; }
      if (now() >= until) return false;
    }
  };
  const queue = [];
  let timer = null, resolve; const done = new Promise((r) => { resolve = r; });
  const slice = () => {
    timer = null;
    const t0 = now(), end = t0 + me.budget(); let name = '';
    while (queue.length && now() < end) { 
      name = queue[0]; let over = true;
      try { over = work(name, end); } catch (e) { console.warn('audio: could not make', name, e.message); } // one bad sound must not stop the rest
      if (over) queue.splice(queue.indexOf(name), 1);
    }
    const d = now() - t0; stats.ms += d; if (d > stats.worst) { stats.worst = d; stats.worstName = name; } if (d > 25) (stats.slow ||= {})[name] = Math.round(d);
    if (queue.length) timer = setTimeout(slice, 4); else resolve();
  };
  const me = {
    stats, done,
    /** Milliseconds of building in one slice. The owner may raise it while nothing else needs the time. */
    budget: () => 6,
    has: (names) => names.every((n) => store.has(n)),
    get(name) { if (!store.has(name)) work(name, Infinity); return store.get(name); },
    /** Put names at the front of the line. */
    want(names) {
      const first = names.filter((n) => !store.has(n));
      for (const n of first) { const i = queue.indexOf(n); if (i >= 0) queue.splice(i, 1); }
      queue.unshift(...first);
      if (!timer && queue.length) timer = setTimeout(slice, 0);
    },
  };
  return me;
}

// ---------------------------------------------------------------------------------------------------
// The desk: every live node that stays on for good. Works on a live or an offline context.
// ---------------------------------------------------------------------------------------------------
function curve(fn, n = 2049) { const c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = fn((i / (n - 1)) * 2 - 1); return c; }
const WOW = 0.004;                 // average tape delay
const DESK_LATENCY = 0.006 + WOW;  // limiter lookahead plus tape: how far the heard beat trails the schedule

/** A copy of a buffer at another sample rate. Plain sources are converted by the browser, but a ConvolverNode refuses
 *  any buffer that does not match the sound card (often 48000 on Windows), so the room has to be converted here. */
function atRate(b, rate) {
  if (b.sampleRate === rate) return b;
  const k = b.sampleRate / rate, o = new AudioBuffer({ length: Math.ceil(b.length / k), numberOfChannels: b.numberOfChannels, sampleRate: rate });
  for (let c = 0; c < b.numberOfChannels; c++) {
    const x = b.getChannelData(c), y = o.getChannelData(c);
    for (let i = 0; i < y.length; i++) { const p = i * k, j = Math.floor(p), f = p - j; y[i] = k * ((x[j] || 0) * (1 - f) + (x[j + 1] || 0) * f); } // times k: more samples, same total echo
  }
  return o;
}

function createDesk(ctx, crate) {
  const G = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const F = (type, f, q = 0.707, db = 0) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = db; return b; };
  const S = (fn) => { const s = ctx.createWaveShaper(); s.curve = curve(fn); return s; };
  const chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[0]; };

  const out = G(1), lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -7; lim.knee.value = 3; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.11;
  // the compressor adds its own make-up gain; take it off again, then a soft ceiling so nothing can clip
  const ceiling = S((x) => { const a = Math.abs(x), k = 0.62, top = 0.85; return Math.sign(x) * (a < k ? a : k + (top - k) * Math.tanh((a - k) / (top - k))); });
  chain(out, lim, G(0.68), ceiling, ctx.destination);

  const musicVol = G(1), musicDuck = G(1), sfxVol = G(1), sfxIn = G(1);
  // tape: a slightly unsteady delay, soft saturation, a rounded top
  const tapeIn = G(1), wow = ctx.createDelay(0.05); wow.delayTime.value = WOW;
  for (const [f, d] of [[0.55, 0.00042], [0.21, 0.0005], [6.3, 0.000022]]) { const o = ctx.createOscillator(); o.frequency.value = f; const g = G(d); o.connect(g).connect(wow.delayTime); o.start(); }
  chain(tapeIn, wow, F('highpass', 32), S((x) => Math.tanh(1.5 * (x + 0.04 * x * x)) / 1.5), F('peaking', 300, 0.9, -2), F('lowpass', 11500, 0.6), musicDuck, musicVol, out);
  chain(sfxIn, sfxVol, out);

  // one small gym shared by everything
  const irGain = 0.11, musicSend = G(irGain), sfxSend = G(irGain), sum = G(1);
  musicSend.connect(sum); sfxSend.connect(sum);
  try {
    const conv = ctx.createConvolver(); conv.normalize = false; conv.buffer = atRate(crate.get('gym')[0], ctx.sampleRate);
    sum.connect(conv); conv.connect(out);
  } catch (e) { console.warn('audio: no room echo,', e.message); } // everything still plays, only drier
  // keep the room under the same faders as the thing that fills it
  return { ctx, G, F, S, chain, out, musicVol, musicDuck, sfxVol, sfxIn, tapeIn, musicSend, sfxSend, irGain, vol: { music: 1, sfx: 1 } };
}

// ---------------------------------------------------------------------------------------------------
// One playing tune
// ---------------------------------------------------------------------------------------------------
const RELEASE = { bass: 0.035, sub: 0.03, tri8: 0.015, horn: 0.03, brass: 0.03, clav: 0.015, pizz: 0.04, lead8: 0.018, organ: 0.03, velvet: 0.09, pulse: 0.03, flute: 0.045, glock: 0.25, vibes: 0.16, felt: 0.16, slab: 0.012, poly: 0.045, ringer: 0.05, reel: 0.05, box: 0.22 }; // seconds, the rest 0.07
function createTrack(desk, crate, name, t0, { fadeIn = 0, intensity = 0.3, firstBar = 0 } = {}) {
  const { ctx, G } = desk, F = FORM[name], barLen = 240 / F.bpm;
  const live = new Set(), layers = {}, faders = [], lanes = {}, begin = Math.max(0, t0);
  const gain = G(fadeIn > 0 ? 0 : 1), pump = G(1), drums = G(1), send = G(1);
  if (fadeIn > 0) { gain.gain.setValueAtTime(0, t0); gain.gain.linearRampToValueAtTime(1, t0 + fadeIn); }
  const trim = G(TRIM[name]), top = desk.F('lowpass', 15000, 0.5);
  // drum bus: saturate, lift the weight and the snap a little
  desk.chain(drums, desk.S((x) => Math.tanh(1.7 * x) / 1.35), desk.F('peaking', 72, 0.9, 2), desk.F('peaking', 340, 0.8, -2.5), trim);
  pump.connect(trim); desk.chain(trim, top, gain, desk.tapeIn);
  const wet = G(1); desk.chain(send, wet, desk.musicSend);
  const layered = name === 'fight' || !!F.layered, crush = G(0); // layered tunes without fades only: a second, flattened copy of the drums at high intensity
  if (layered && !F.fades) desk.chain(drums, desk.S((x) => Math.tanh(7 * x) * 0.6), desk.F('highpass', 140), crush, trim);

  for (const [k, [lv, pan, snd, pumped, cut]] of Object.entries(LANES[name])) {
    const g = G(lv), p = ctx.createStereoPanner(); p.pan.value = pan;
    const isDrum = !pumped, lay = /\d$/.test(k) ? k.slice(-1) : null;
    g.connect(p);
    let end = p;
    if (lay) { layers[lay] ||= []; const lg = G(0); p.connect(lg); layers[lay].push(lg); end = lg; }
    if (F.fades?.[k]) { const lg = G(1); p.connect(lg); faders.push([lg, F.fades[k]]); end = lg; }
    if (cut) { const lp = desk.F('lowpass', cut, 0.5); g.disconnect(); desk.chain(g, lp, p); }
    if (k === 'keys') { // rounded tone, slow stereo tremolo
      const lp = desk.F('lowpass', F.tone || (name === 'title' ? 1500 : name === 'hall' ? 3400 : 3800), 0.5), hp = desk.F('highpass', 130), o = ctx.createOscillator(), d = G(0.22);
      o.frequency.value = F.bpm / 60 / 1.5 * 2; o.connect(d).connect(p.pan); o.start(begin); live.add(o);
      g.disconnect(); desk.chain(g, hp, lp, p);
    }
    end.connect(isDrum ? drums : pump);
    if (snd) { const s = G(snd); end.connect(s).connect(send); }
    lanes[k] = { g, choke: null };
  }
  const bed = G(F.rain || F.bed?.[1] || 0), cr = ctx.createBufferSource(); cr.buffer = crate.get('crackle')[0]; cr.loop = true;
  const crg = G(F.crackle ?? (name === 'title' ? 0.2 : name === 'hall' ? 0.15 : 0.1)); cr.connect(crg).connect(gain); cr.start(begin); live.add(cr);
  if (F.rain || F.bed) { const w = ctx.createBufferSource(); w.buffer = crate.get(F.rain ? 'rain' : F.bed[0])[0]; w.loop = true; w.connect(bed).connect(gain); w.start(begin); live.add(w); }

  const setIntensity = (i, t, tau = 0.35) => {
    if (!layered) return;
    if (F.fades) { // this tune says for itself what each part does; no crushed drums and no swell
      for (const [g, [a, z, from, to]] of faders) g.gain.setTargetAtTime(from + (to - from) * clamp((i - a) / (z - a), 0, 1), t, tau);
      top.frequency.setTargetAtTime(F.air[0] * (F.air[1] / F.air[0]) ** i, t, tau); return;
    }
    for (const k of Object.keys(layers)) for (const g of layers[k]) g.gain.setTargetAtTime(LAYER[k](i), t, tau);
    crush.gain.setTargetAtTime(0.3 * clamp((i - 0.55) / 0.45, 0, 1), t, tau);
    trim.gain.setTargetAtTime(TRIM[name] * (0.8 + 0.2 * i), t, tau);
    top.frequency.setTargetAtTime(5200 + 9500 * clamp(i * 1.4, 0, 1), t, tau);
  };
  setIntensity(intensity, begin, 0.001);

  const play = (e, t) => {
    const lane = lanes[e.lane], set = crate.get(e.inst), src = ctx.createBufferSource(), g = ctx.createGain();
    const d16 = 60 / F.bpm / 4; let end;
    if (e.m !== undefined) {
      let k = set.keys[0]; for (const x of set.keys) if (Math.abs(x - e.m) < Math.abs(k - e.m)) k = x;
      const rate = 2 ** ((e.m - k) / 12); src.buffer = set[k]; src.playbackRate.setValueAtTime(rate, t);
      if (e.from !== undefined) { src.playbackRate.setValueAtTime(rate * 2 ** ((e.from - e.m) / 12), t); src.playbackRate.setValueAtTime(rate * 2 ** ((e.from - e.m) / 12), t + 0.035); src.playbackRate.exponentialRampToValueAtTime(rate, t + 0.105); }
      const len = e.len * d16, rel = RELEASE[e.inst] || 0.07;
      g.gain.setValueAtTime(e.v, t);
      if (e.inst === 'horn' && e.len > 5 && !e.solo) { g.gain.setValueAtTime(e.v * 0.3, t); g.gain.linearRampToValueAtTime(e.v * 1.15, t + len); } // swell
      if (e.fall) { src.playbackRate.setValueAtTime(rate, t + len * 0.6); src.playbackRate.exponentialRampToValueAtTime(rate * 0.75, t + len + 0.12); g.gain.setTargetAtTime(0, t + len * 0.75, 0.06); end = t + len + 0.4; }
      else { g.gain.setTargetAtTime(0, t + len, rel); end = t + len + rel * 7; }
    } else {
      const i = e.take ?? Math.floor(((t * 7919) % 1) * set.length); src.buffer = set[i % set.length];
      if (e.inst !== 'scratch') src.playbackRate.value = 1 + (((t * 5237) % 1) - 0.5) * 0.02;
      else src.playbackRate.value = F.bpm / 88;
      g.gain.setValueAtTime(e.v, t);
      if (e.tune) src.playbackRate.value *= 2 ** (e.tune / 12);
      if (e.len) g.gain.setTargetAtTime(0, t + e.len * d16, 0.012);
      if (e.inst === 'hatC' && lane.choke) lane.choke.gain.setTargetAtTime(0, t, 0.006), (lane.choke = null);
      if (e.inst === 'hatO') lane.choke = g;
      if (e.lane === 'kick') { // the kick pushes everything pitched out of its way for a moment
        const depth = 1 - (layered ? 0.5 : 0.42) * e.v;
        pump.gain.setTargetAtTime(depth, Math.max(0, t - 0.004), 0.005); pump.gain.setTargetAtTime(1, t + 0.06, 0.085);
      }
    }
    src.connect(g).connect(lane.g); src.start(t); if (end) src.stop(end);
    live.add(src); src.onended = () => { live.delete(src); g.disconnect(); };
  };

  let bar = firstBar, pending = [], dropped = 0, stopAt = Infinity;
  const T = {
    name, t0, bpm: F.bpm, barLen, gain, wet, setIntensity,
    get dropped() { return dropped; }, get voices() { return live.size; }, get stopped() { return stopAt < Infinity; },
    /** Hand over every note that starts before `until`. Missed notes are thrown away. */
    pumpTo(until) {
      const t = ctx.currentTime;
      const behind = Math.floor((t - t0) / barLen);
      if (behind > bar) { bar = behind; } // page was away for a bar or more: rejoin where the tune is now
      while (t0 + bar * barLen < until && t0 + bar * barLen < stopAt) {
        const b0 = t0 + bar * barLen;
        for (const e of compose(name, bar)) pending.push({ t: b0 + stepTime(F, e.s) + (e.late || 0), e });
        bar++;
        pending.sort((a, b) => a.t - b.t);
      }
      let i = 0;
      for (; i < pending.length && pending[i].t < until; i++) {
        const p = pending[i];
        if (p.t < t - 0.02) { dropped++; continue; }
        if (p.t < stopAt) play(p.e, Math.max(p.t, t, 0));
      }
      pending.splice(0, i);
    },
    fadeOut(sec, at) {
      const t = at ?? ctx.currentTime, d = Math.max(0.02, sec);
      stopAt = Math.min(stopAt, t + d);
      for (const p of [gain.gain, wet.gain]) { p.cancelScheduledValues(t); p.setValueAtTime(p === gain.gain && fadeIn > 0 && t < t0 + fadeIn ? clamp((t - t0) / fadeIn, 0, 1) : 1, t); p.linearRampToValueAtTime(0, t + d); }
      for (const s of live) { try { s.stop(t + d + 0.03); } catch { /* already over */ } }
    },
    solo(keep) { for (const k of Object.keys(lanes)) if (!keep.includes(k)) { lanes[k].g.gain.value = 0; } crg.gain.value = 0; bed.gain.value = 0; },
    dispose() { for (const s of live) { try { s.stop(); } catch { /* fine */ } } gain.disconnect(); wet.disconnect(); },
  };
  return T;
}

function playFx(desk, crate, name, { vol = 1, pan = 0, pitch = 1 } = {}, t = 0, turn = 0) {
  const { ctx, G } = desk, fx = FX[name], set = crate.get(name), src = ctx.createBufferSource(), g = G(fx.gain * vol);
  src.buffer = set[turn % set.length]; src.loop = !!fx.loop;
  const wob = fx.loop || fx.spread === undefined ? (['step', 'jab', 'hook', 'block', 'whiff', 'whoosh', 'paper', 'dice'].includes(name) ? 0.05 : 0) : fx.spread;
  src.playbackRate.value = clamp(pitch, 0.1, 8) * (1 + (((turn * 0.618034) % 1) - 0.5) * wob);
  const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1);
  src.connect(g).connect(p); p.connect(desk.sfxIn);
  let s = null; if (fx.send) { s = G(fx.send * 2.2); p.connect(s).connect(desk.sfxSend); }
  src.start(t);
  src.onended = () => { p.disconnect(); if (s) s.disconnect(); };
  return { src, g, base: fx.gain, p };
}

// ---------------------------------------------------------------------------------------------------
// The interface
// ---------------------------------------------------------------------------------------------------
export function createAudio({ prerender = true } = {}) {
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  const supported = !!AC && typeof AudioBuffer !== 'undefined';
  const crate = supported ? createCrate() : null;
  let ctx = null, desk = null, track = null, fading = [], timer = null, unlockedAt = -1e9;
  let wanted = null, tape = null, level = 0.3, muted = false, vols = { music: 1, sfx: 1 }, rainWant = null, lastTick = 0, horizon = 0.7, mouthFree = 0;
  const turns = {}, recent = {}, held = {}, freeStart = now();
  if (crate && prerender) crate.want([...new Set(['gym', ...KIT.title, ...KIT.hall, 'rain', 'move', 'select', 'confirm', 'back', 'talk', 'step', 'door', 'neon', ...KIT.fight, ...Object.keys(FX), ...Object.keys(MOUTH).map((k) => 'mouth-' + k), ...Object.values(ROOMS).flatMap((r) => r.kit)])]); // the other rooms' instruments last; music() moves them up when one is asked for

  // before the first click, and while a tune is waiting for its instruments, building sounds comes first
  if (crate) crate.budget = () => (!ctx ? 20 : wanted && track === null ? 16 : wanted ? 12 : 6);

  const guard = (fn, fallback) => (...a) => { try { return fn(...a); } catch (e) { if (typeof console !== 'undefined') console.warn('audio:', e.message); return fallback; } };
  const taper = (v) => clamp(Number(v) || 0, 0, 1) ** 1.6; // faders feel even to the ear
  const applyVol = (tau = 0.03) => {
    if (!desk) return; const t = ctx.currentTime, m = taper(vols.music), s = taper(vols.sfx);
    desk.musicVol.gain.setTargetAtTime(m, t, tau); desk.sfxVol.gain.setTargetAtTime(s, t, tau);
    desk.musicSend.gain.setTargetAtTime(m * desk.irGain, t, tau); desk.sfxSend.gain.setTargetAtTime(s * desk.irGain, t, tau);
    desk.out.gain.setTargetAtTime(muted ? 0 : 1, t, tau);
  };
  const awake = () => ctx && (ctx.state === 'running' || now() - unlockedAt < 400);

  const startWanted = () => {
    if (!desk || !wanted || !awake()) return;
    const { name, fade } = wanted;
    if (track && !track.stopped && track.name === name) { wanted = null; return; }
    if (!crate.has(KIT[name])) { crate.want(KIT[name]); return; } // still being made; the clock tries again
    wanted = null;
    const t = ctx.currentTime; let at = t + 0.09, fi = Math.min(fade * 0.5, 1.5);
    if (track && !track.stopped) {
      if (track.bpm === FORM[name].bpm && t > track.t0) { // title and hall share a tempo: change over on the next bar line, like a DJ
        const next = track.t0 + (Math.floor((t + 0.12 - track.t0) / track.barLen) + 1) * track.barLen;
        track.fadeOut(Math.max(0.05, fade), Math.max(t, next - fade * 0.6)); at = next; fi = Math.min(0.02, fade);
      } else track.fadeOut(fade, t);
      fading.push({ track, until: Math.max(at, t) + fade + 1 });
    }
    track = createTrack(desk, crate, name, at, { fadeIn: fi, intensity: level });
    track.pumpTo(at + 0.5);
  };
  const tick = () => {
    if (!ctx || ctx.state !== 'running') return;
    const n = now(), gap = (n - lastTick) / 1000; lastTick = n;
    horizon = gap > 0.3 ? clamp(gap * 1.6, 0.7, 4) : Math.max(0.7, horizon * 0.98); // a throttled timer gets a longer lead
    startWanted();
    if (rainWant && crate.has(['rain'])) { const o = rainWant; rainWant = null; loopFx('rain', o); }
    const t = ctx.currentTime;
    if (track) track.pumpTo(t + horizon);
    fading = fading.filter((f) => { if (t > f.until) { f.track.dispose(); return false; } f.track.pumpTo(t + horizon); return true; });
  };
  const safeTick = guard(tick);
  const loopFx = (name, o) => {
    const vol = o.stop ? 0 : o.vol ?? 1, h = held[name], t = ctx.currentTime;
    if (h) {
      h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(h.base * vol, t, 0.25); if (o.pan !== undefined) h.p.pan.setTargetAtTime(clamp(o.pan, -1, 1), t, 0.1);
      if (vol <= 0) { h.src.stop(t + 1.6); delete held[name]; }
      return;
    }
    if (vol <= 0) return;
    const v = playFx(desk, crate, name, { ...o, vol }, t);
    v.g.gain.setValueAtTime(0, t); v.g.gain.setTargetAtTime(v.base * vol, t, 0.35); held[name] = v;
  };
  const duck = (amount, seconds = 0.3) => {
    if (!desk) return; const t = ctx.currentTime, p = desk.musicDuck.gain, a = clamp(Number(amount) || 0, 0, 1);
    p.cancelScheduledValues(t); p.setTargetAtTime(1 - a, t, 0.012); p.setTargetAtTime(1, t + Math.max(0.03, Number(seconds) || 0), 0.14);
  };

  /** The moment in track time that is reaching the player's ears now. */
  const heard = () => {
    let lat = ctx.outputLatency || ctx.baseLatency || 0; if (!(lat < 1)) lat = 0;
    let t = ctx.currentTime - lat;
    if (ctx.getOutputTimestamp) {
      const s = ctx.getOutputTimestamp(), x = s.contextTime + (now() - s.performanceTime) / 1000;
      if (s.performanceTime > 0 && Math.abs(x - t) < 0.08) t = x; // smoother than currentTime, which moves in blocks
    }
    return t - DESK_LATENCY;
  };

  const api = {
    /** Call from a click or key press. Safe to call every time. */
    unlock: guard(() => {
      if (!supported) return Promise.resolve(false);
      unlockedAt = now();
      if (!ctx) {
        // keep the new desk only if all of it was built. If not, close it, and the next key press tries again
        const fresh = new AC({ latencyHint: 'interactive' });
        try { desk = createDesk(fresh, crate); } catch (e) { desk = null; fresh.close?.()?.catch?.(() => {}); throw e; }
        ctx = fresh; applyVol(0.001);
        lastTick = now(); timer = setInterval(safeTick, 60);
        ctx.addEventListener('statechange', safeTick);
        document.addEventListener('visibilitychange', guard(() => {
          if (document.hidden) ctx.suspend(); else ctx.resume();
        }));
      }
      const p = ctx.state === 'running' ? Promise.resolve() : ctx.resume();
      startWanted();
      return Promise.resolve(p).then(() => { safeTick(); return ctx.state === 'running'; }, () => false);
    }, Promise.resolve(false)),

    /** 'hall' | 'fight' | 'title' | a name in ROOMS | null */
    music: guard((name, { fade = 1 } = {}) => {
      if (!supported) return;
      fade = Math.max(0, Number(fade) || 0);
      if (!name || !FORM[name]) {
        wanted = null;
        if (track && !track.stopped) { track.fadeOut(fade); fading.push({ track, until: ctx.currentTime + fade + 1 }); }
        track = null; return;
      }
      wanted = { name: name === 'hall' && tape ? tape : name, fade }; startWanted();
    }),
    /** Which tape the hall plays: 'tape-1' to 'tape-4', or null for the usual tune. Changes over at once if the hall is on. */
    hallTape: guard((id) => {
      const next = ROOMS[id] && /^tape-/.test(id) ? id : null, was = tape || 'hall'; if (next === tape) return;
      tape = next; const on = wanted ? wanted.name : track && !track.stopped && track.name;
      if (on === was) api.music('hall', { fade: 0.8 });
    }),
    /** 0 calm .. 1 last seconds. Only tunes marked layered listen: fight, boss, floor, basement, crash98 (each step adds a storey), crash21 (a bad line, then a full room, then out of breath),
     *  crash, which empties out instead of filling up, and day, which goes from a fresh morning (0) to a tired evening (1).
     *  The value is kept between tunes, so a room that uses it should set it on the way in. */
    intensity: guard((x) => { level = clamp(Number(x) || 0, 0, 1); if (track) track.setIntensity(level, ctx.currentTime); }),

    sfx: guard((name, o = {}) => {
      o = o || {}; const fx = FX[name]; if (!fx || !supported) return null;
      if (fx.loop) {
        const stop = () => api.sfx(name, { stop: true });
        if (!desk || !crate.has([name])) { rainWant = o.stop || o.vol === 0 ? null : { ...o }; crate.want([name]); if (desk && !rainWant && held[name]) loopFx(name, o); return { stop }; }
        loopFx(name, o); return { stop };
      }
      if (!desk || !awake() || (typeof document !== 'undefined' && document.hidden)) return null;
      const t = ctx.currentTime, r = (recent[name] ||= []);
      while (r.length && r[0] < t - 0.25) r.shift();
      if (r.length > 7 || (r.length && t - r[r.length - 1] < 0.012 && !o.pan)) return null; // the same sound on top of itself only gets louder and uglier
      r.push(t);
      const v = playFx(desk, crate, name, o, t, (turns[name] = (turns[name] ?? -1) + 1));
      if (fx.duck && (o.vol ?? 1) > 0.3) duck(fx.duck[0], fx.duck[1]);
      return { stop: (fade = 0.05) => { try { const n = ctx.currentTime; v.g.gain.setTargetAtTime(0, n, fade / 4 + 0.001); v.src.stop(n + fade + 0.02); } catch { /* over */ } } };
    }, null),

    /** Say the letters of `line` between two positions as nonsense in that character's voice. Call it as the text types out. */
    speak: guard((key, line, from, to, { vol = 1, pan = 0 } = {}) => {
      const m = MOUTH[key.startsWith('you') ? 'tick' : key]; if (!m || !desk || !awake() || document.hidden) return;
      const s = line.toLowerCase();
      for (let i = Math.max(0, Math.floor(from)); i < Math.min(s.length, Math.floor(to)); i++) {
        if (!(SAYS[s[i]] || /\d/.test(s[i])) || (SAYS[s[i - 1]] && s[i - 1] !== 'w')) continue; // one syllable for each run of vowels, one for each digit
        const t = ctx.currentTime; if (t < mouthFree) continue; mouthFree = t + m.len * 0.92;
        const take = Math.max(0, SOUNDS.indexOf(SAYS[s[i]] || 'eh')) + (/[tkcspqxfh]/.test(s[i - 1] || '') ? 5 : 0), far = i / s.length, bend = /\?\s*$/.test(s) ? 0.3 : m.end;
        const src = ctx.createBufferSource(), g = desk.G(0.62 * (m.gain || 1) * vol), p = ctx.createStereoPanner(), wet = desk.G(0.12);
        src.buffer = crate.get('mouth-' + (key.startsWith('you') ? 'tick' : key))[take]; p.pan.value = clamp(pan, -1, 1);
        src.playbackRate.value = (1 + m.tune * (0.5 * Math.sin(i * 1.9) + 0.5 * Math.sin(i * 0.61 + 1))) * (1 + bend * far * far);
        src.connect(g).connect(p); p.connect(desk.sfxIn); p.connect(wet).connect(desk.sfxSend); src.start(t); src.onended = () => { p.disconnect(); wet.disconnect(); };
        duck(0.22, 0.12);
      }
    }),

    /** Faders, 0..1 each; leave one out to keep it. */
    volume: guard((v = {}) => { if (v.music !== undefined) vols.music = v.music; if (v.sfx !== undefined) vols.sfx = v.sfx; applyVol(); }),
    mute: guard((on) => { muted = !!on; applyVol(); }),
    beat: guard(() => {
      if (track && ctx.state === 'running') {
        const t = heard(), old = t < track.t0 && fading.length ? fading[fading.length - 1].track : null; // still hearing the last tune
        const T = old || track, x = Math.max(0, ((t - T.t0) * T.bpm) / 60), b = Math.floor(x);
        return { bpm: T.bpm, bar: Math.floor(b / 4), beat: b % 4, phase: x - b, playing: t >= T.t0 };
      }
      const x = ((now() - freeStart) / 1000) * (88 / 60), b = Math.floor(x);
      return { bpm: 88, bar: Math.floor(b / 4), beat: b % 4, phase: x - b, playing: false };
    }, { bpm: 88, bar: 0, beat: 0, phase: 0, playing: false }),
    /** Dip the music by amount (0..1) for a time, then let it back up. */
    duck: guard(duck),

    ready: () => (crate ? crate.done : Promise.resolve()),
    info: () => ({ supported, state: ctx ? ctx.state : 'locked', ok: !!desk, rate: ctx && ctx.sampleRate, track: track && track.name, tape, voices: track ? track.voices : 0, dropped: track ? track.dropped : 0, kits: crate && Object.keys(KIT).filter((k) => crate.has(KIT[k])), build: crate && { ...crate.stats } }),
  };
  return api;
}

// For tests/audio-check.*: render the very same desk, tunes and effects without a sound card.
export const _lab = {
  speakers: Object.keys(MOUTH),
  FORM, CH, FX, CRATE, SR, DESK_LATENCY, compose, stepTime, createCrate, lanes: (n) => Object.keys(LANES[n]),
  async track(name, { from = 0, bars = 8, intensity = 0.3, crate = createCrate(), solo = null, pile = [] } = {}) {
    const F = FORM[name], len = (bars * 240) / F.bpm, ctx = new OfflineAudioContext(2, Math.ceil((len + 0.1) * SR), SR);
    const desk = createDesk(ctx, crate), t0 = 0.05 - (from * 240) / F.bpm;
    const tr = createTrack(desk, crate, name, t0, { intensity, firstBar: from });
    if (solo) tr.solo(solo);
    const roll = (t) => { tr.pumpTo(t + 0.8); if (t + 0.4 < len) ctx.suspend(t + 0.4).then(() => { roll(t + 0.4); ctx.resume(); }); };
    roll(0);
    pile.forEach((n) => { for (const t of [0.05, len / 2]) playFx(desk, crate, n, {}, t); });
    return ctx.startRendering();
  },
  async fx(name, { crate = createCrate(), sec = 3, turn = 0, ...o } = {}) {
    const ctx = new OfflineAudioContext(2, Math.ceil(sec * SR), SR), desk = createDesk(ctx, crate);
    playFx(desk, crate, name, o, 0.02, turn);
    return ctx.startRendering();
  },
};
