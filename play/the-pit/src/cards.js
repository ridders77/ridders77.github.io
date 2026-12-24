// The card tables. River runs three games about the same idea: know the chance, know the price, then decide how much.
// The maths is in cards-rules.js. This file is the room, the drawing and the timing.
import { THREE, T, tex, fitted, fx, limb, mat, box, plane, cyl, sun, point, specks, cam, project, bake, pool, beam, OL, lerp, clamp } from './kit.js';
import { make } from './cast.js';
import { lamp, stool } from './props.js';
import { text, ticket, tape, key, C, dark, rect, wrap, width, bubble, bar, die } from './hud.js';
import { TOUCH } from './touch.js';
import * as R from './cards-rules.js';

const GOLD = ['#fff6d8', '#ffd45a', '#ff9a3a'],
  RED = '#d8324a',
  BLACK = '#2a2030',
  LETTERS = 42,
  GREEN = '#6dffb0';
const NAMES = { you: 'YOU', river: 'RIVER', moe: 'MOE', jack: 'JACK' },
  TINT = { river: '#e2374f', moe: '#ff3f8e', jack: '#2fa36b', you: '#ffb627' };
const GAMES = [
  { id: 'purse', name: 'PURSE SPLIT', skill: 'bets', line: 'Good bet or bad bet? And how much of your purse goes on it?' },
  {
    id: 'corner',
    name: 'COUNT THE CORNER',
    skill: 'prob',
    line: 'A small deck, dealt out. Every card that leaves moves the price.',
  },
  { id: 'liar', name: "LIAR'S LOCKER", skill: 'prob', line: 'Dice under cups. Bid, or call the liar. They all have habits.' },
];
const digit = code =>
  /^(Digit|Numpad)\d$/.exec(code)?.[0].slice(-1) ?? { Period: '.', NumpadDecimal: '.', Slash: '/', NumpadDivide: '/' }[code];
/** What was typed as a number. '7/2' works. null if it is not one. */
function read(s) {
  const [a, b] = s.split('/').map(q => (q === '' ? NaN : Number(q))),
    v = b === undefined ? a : a / b;
  return Number.isFinite(v) ? v : null;
}
const short = v => {
  for (const [n, s] of [
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e4, 'K'],
  ])
    if (v >= n) return `${(v / (s === 'K' ? 1e3 : n)).toFixed(v < 10 * n && s !== 'K' ? 1 : 0)}${s}`;
  return v >= 10 || v === 0 ? String(Math.round(v)) : v < 0.01 ? 'NOTHING' : v.toFixed(v < 1 ? 2 : 1);
};
/** Whole sentences only, up to 160 letters: the Film Room has no more space than that. */
const brief = s => {
  let out = '';
  for (const q of s.match(/.+?[.?!](?= |$)/g) || []) if (out.length + q.length <= 160) out += q;
  return (out || s.slice(0, 160)).trim();
};
const pct = f => `${Math.round(f * 100)}%`,
  num = v => String(Math.round(v * 100) / 100);
const signed = v => `${v < 0 ? '-' : '+'}${num(Math.abs(Math.round(v)))}`;

// ---------- the room
function buildRoom() {
  const scene = new THREE.Scene(),
    fixed = new THREE.Group();
  const wood = mat('#fff', { map: T.planks(['#4a2a24', '#56302a', '#40221e'], '#1c1014') });
  // a wall of dead cards behind a curtain, every one of them pinned up for a reason
  const old = tex(256, 128, (x, w, h) => {
    x.fillStyle = '#143a34'; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 20; i++) {
      const n = (i * 7 + j * 11) % 13, X = i * 13 + (j % 2) * 4 - 3, Y = j * 19 - 4 + (n % 3);
      if (n === 4) { x.fillStyle = '#0c2420'; x.fillRect(X + 5, Y + 3, 1, 1); continue; }
      x.fillStyle = '#0a1c1a'; x.fillRect(X + 1, Y + 1, 11, 17); x.fillStyle = n % 4 === 1 ? '#8a2a3e' : ['#e9dcb8', '#d3c49c', '#f0e6cc'][n % 3]; x.fillRect(X, Y, 11, 17);
      x.fillStyle = n % 4 === 1 ? '#d8a04a' : n % 2 ? '#b02a44' : '#2a2030'; if (n % 4 === 1) { for (let k = 0; k < 6; k++) x.fillRect(X + 2 + (k % 2) * 4, Y + 3 + k * 2, 3, 1); } else { x.fillRect(X + 1, Y + 2, 2, 3); x.fillRect(X + 4, Y + 6, 3, 5); x.fillRect(X + 3, Y + 7, 5, 3); }
      x.fillStyle = '#ffcf4a'; x.fillRect(X + 5, Y, 1, 1);
    }
  });
  old.minFilter = THREE.NearestFilter; old.generateMipmaps = false;
  const pinned = fitted(old, 0);
  pinned.color.set('#8fa898');
  fixed.add(plane(20, 14, wood, 0, 0, 0, [-Math.PI / 2, 0, 0]), plane(9, 4.5, pinned, 0, 3, -4.2), box(20, 1.1, 0.1, '#20302e', 0, 0.55, -4.1), box(20, 0.09, 0.16, '#c98a3a', 0, 1.12, -4.05));
  const folds = (x0, x1, z, y0, y1, lean) => { const n = Math.round(Math.abs(x1 - x0) / 0.3); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); fixed.add(limb([x + lean, y0, z + (i % 2) * 0.12], [x, y1, z + (i % 2) * 0.12], 0.2, 0.17, i % 2 ? '#7a1c34' : '#5a142c', 6)); } };
  folds(-6.4, -2.7, -3.3, 0, 5.4, -0.25); folds(2.7, 6.4, -3.3, 0, 5.4, 0.25); // the curtain, pulled back
  for (const s of [-1, 1]) fixed.add(box(0.12, 0.16, 0.7, '#ffb627', s * 2.85, 1.7, -3.1), limb([s * 2.6, 4.6, -3.2], [s * 5, 3.95, -3], 0.2, 0.3, '#8a2440', 7));
  for (let i = 0; i < 9; i++) fixed.add(cyl(0.045, 0.11, 0.34 + (i % 3) * 0.08, 7, ['#3a8a5a', '#a8642a', '#5a7ad0'][i % 3], -1.7 + i * 0.42 + (i > 3 ? 0.7 : 0), 1.3, -4)); // bottles on the ledge
  const top = cyl(2.25, 2.25, 0.12, 14, '#5a3322', 0, 0.84, 0),
    felt = cyl(2.08, 2.08, 0.04, 14, '#1f7a56', 0, 0.91, 0);
  for (const m of [top, felt]) m.scale.z = 0.62;
  fixed.add(OL(new THREE.Group().add(top, felt, cyl(0.3, 0.5, 0.8, 8, '#4a2a1e', 0, 0.4, 0))));
  for (const [x, z] of [
    [0, -1.75],
    [-2.35, -0.75],
    [2.35, -0.75],
  ]) {
    const s = stool();
    s.position.set(x, 0, z);
    fixed.add(s);
  }
  scene.add(bake(fixed));
  const shade = lamp('#1f9a62', 2.8, 6);
  shade.scale.set(1.35, 1, 1.35);
  shade.position.set(0, 0, -0.2);
  scene.add(shade);
  scene.add(
    new THREE.HemisphereLight('#3f7a6a', '#4a1c30', 1.25),
    sun('#ffd9a0', 1.7, [-1.5, 9, 4], [0, 0, -0.5], 7, 1024),
    point('#d8ffb0', 20, 0, 2.5, 0.2),
    point('#2fe09a', 7, 0, 2.2, -2.6),
    point('#ff3f6a', 16, -4, 2.4, -1.2),
    point('#ff3f6a', 16, 4, 2.4, -1.2),
    pool(0, 0.94, -0.1, 2.0, '#e8ffb0', 0.5),
    beam([0, 3.0, -0.2], [0, 0.95, -0.1], 0.6, 2.2, '#b8ffb0', 0.07),
    specks(26, [-3, 3, 0.9, 3.6, -2.5, 1.5], ['#ffe9b0', '#ff9ac8', '#8fe8ff'], 0.03, 0.5),
  );
  scene.fog = new THREE.Fog('#0c1a1c', 9, 20);
  const puff = tex(32, 32, c => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(210,255,225,1)'); g.addColorStop(1, 'rgba(210,255,225,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); });
  const smoke = [0, 1, 2, 3, 4].map(() => { const m = fx(plane(2.6, 1.1, new THREE.MeshBasicMaterial({ map: puff, transparent: true, opacity: 0.1, depthWrite: false }), 0, 2, 0)); scene.add(m); return m; });
  // River sits back from the lamp: one side of him is always in the dark
  const shade2 = tex(64, 64, c => { const d = c.createImageData(64, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) {
    const X = i / 63, Y = j / 63, side = clamp((0.68 - X) / 0.16), edge = clamp(X / 0.12) * clamp(Y / 0.14) * clamp((1 - Y) / 0.2), k = (j * 64 + i) * 4;
    d.data[k] = 6; d.data[k + 1] = 4; d.data[k + 2] = 14; d.data[k + 3] = 205 * side * edge; } c.putImageData(d, 0, 0); });
  scene.add(fx(plane(1.1, 1.5, new THREE.MeshBasicMaterial({ map: shade2, transparent: true, depthWrite: false }), -0.25, 1.68, -1.12)));
  scene.userData.drift = t => { smoke.forEach((m, i) => { m.position.set(Math.sin(t * 0.11 + i * 2) * 2.6, 1.9 + ((t * 0.09 + i * 0.37) % 1.8), -1.6 + i * 0.35); m.material.opacity = 0.13 * Math.sin((((t * 0.09 + i * 0.37) % 1.8) / 1.8) * Math.PI); }); shade.rotation.z = Math.sin(t * 0.7) * 0.012; };
  return scene;
}
/** Two stacks of chips by your hand: the purse you can see. */
function chipStacks(scene) {
  const all = [],
    cols = ['#e2374f', '#fffaf0', '#3a7ae0', '#ffb627'];
  for (let i = 0; i < 24; i++) {
    const m = cyl(0.13, 0.13, 0.05, 9, cols[i % 4], -1.72 + (i % 2) * 0.3, 0.955 + Math.floor(i / 2) * 0.052, 0.55);
    all.push(OL(m));
    scene.add(m);
  }
  return purse => {
    const n = clamp(Math.round(purse <= 0 ? 0 : 3 * Math.log2(1 + purse / 14)), 0, 24);
    all.forEach((m, i) => {
      if (i < n && !m.visible) m.userData.fall = 0.5 + (i % 3) * 0.12; // a new chip drops in from above
      m.visible = i < n;
      m.userData.fall = (m.userData.fall || 0) * 0.82;
      m.position.y = 0.955 + Math.floor(i / 2) * 0.052 + m.userData.fall;
    });
  };
}
function cupsFor(scene) {
  const spots = [
      [0.8, 0.55],
      [-1.35, -0.2],
      [0, -0.72],
      [1.35, -0.2],
    ],
    cols = ['#ffb627', '#ff3f8e', '#e2374f', '#2fa36b'];
  const cups = spots.map(([x, z], i) => {
    const g = OL(cyl(0.15, 0.21, 0.36, 9, cols[i], x, 1.11, z));
    scene.add(g);
    return g;
  });
  return (on, up, shake, t) =>
    cups.forEach((g, i) => {
      g.visible = on;
      g.position.y = 1.11 + up * 0.55;
      g.rotation.z = up * 0.9 + Math.sin(t * 46 + i * 2) * 0.14 * shake;
    });
}

// ---------- things on the felt, drawn flat so they are easy to read
const HEART = ['01010', '11111', '11111', '01110', '00100'],
  SPADE = ['00100', '01110', '11111', '11111', '00100'];
const DIAMOND = ['00100', '01110', '11111', '01110', '00100'],
  CLUB = ['01110', '01110', '11111', '11011', '00100'];
function glyph(x, rows, X, Y, col, s = 1) {
  rows.forEach((r, j) => [...r].forEach((c, i) => c === '1' && rect(x, col, X + i * s, Y + j * s, s, s)));
}
/** One card. open: 0 face down to 1 face up, the turn is done by squashing its width. */
function card(x, c, X, Y, { w = 34, h = 46, open = 1 } = {}) {
  const k = Math.abs(open * 2 - 1),
    q = Math.max(2, Math.round(w * k)),
    a = Math.round(X + (w - q) / 2);
  rect(x, 'rgba(6,20,16,.45)', a + 2, Y + 3, q, h);
  rect(x, C.ink, a - 1, Y - 1, q + 2, h + 2);
  if (open < 0.5) {
    rect(x, '#fffaf0', a, Y, q, h);
    rect(x, '#b02a44', a + 2, Y + 2, Math.max(0, q - 4), h - 4);
    if (k > 0.8)
      for (let j = 5; j < h - 5; j += 4)
        for (let i = 5; i < w - 6; i += 4) rect(x, (i + j) % 8 ? '#d8506a' : '#ffcf4a', a + i, Y + j, 2, 2);
    return;
  }
  rect(x, '#fffaf0', a, Y, q, h);
  if (k < 0.8) return;
  const col = c.red ? RED : BLACK,
    suit = c.suit ?? (c.red ? DIAMOND : SPADE),
    big = w > 24;
  if (c.v === undefined) return void glyph(x, suit, a + w / 2 - 10, Y + h / 2 - 10, col, 4);
  text(x, c.v, a + w / 2, Y + (big ? 26 : w > 14 ? h - 7 : h - 5), { f: big ? 'big' : 'cap', scale: big ? 2 : 1, col, align: 'center' });
  if (big) glyph(x, suit, a + w / 2 - 5, Y + h - 15, col, 2);
  else if (w > 14) glyph(x, suit, a + 2, Y + 2, col);
}
function coin(x, heads, X, Y, squash = 1) {
  const h = Math.max(3, Math.round(34 * squash));
  x.fillStyle = 'rgba(6,20,16,.45)';
  x.beginPath();
  x.ellipse(X + 2, Y + 3, 17, h / 2, 0, 0, 7);
  x.fill();
  x.fillStyle = '#8f5a14';
  x.beginPath();
  x.ellipse(X, Y, 18, h / 2 + 1, 0, 0, 7);
  x.fill();
  x.fillStyle = '#ffcf4a';
  x.beginPath();
  x.ellipse(X, Y, 15, Math.max(1, h / 2 - 2), 0, 0, 7);
  x.fill();
  if (squash > 0.8) text(x, heads ? 'H' : 'T', X, Y + 8, { f: 'big', scale: 2, col: '#8f5a14', align: 'center' });
}
/** How a purse grows, on a scale where each doubling is the same height. */
function chart(x, lines, X, Y, w, h, part) {
  const all = lines.flatMap(l => l.y).filter(Number.isFinite),
    hi = Math.max(0.7, ...all),
    lo = Math.min(-0.7, Math.max(-6, Math.min(...all)));
  const at = v => Y + h - 4 - ((clamp(v, lo, hi) - lo) / (hi - lo)) * (h - 8);
  dark(x, X, Y, w, h, '#4b4362', 0.94);
  rect(x, '#6a608a', X + 1, Math.round(at(0)), w - 2, 1);
  for (const l of lines) {
    const n = Math.min(l.y.length - 1, Math.floor(part * (l.y.length - 1)));
    for (let i = 0; i < n; i++) {
      const a = X + 4 + (i * (w - 8)) / (l.y.length - 1),
        step = (w - 8) / (l.y.length - 1),
        y0 = at(l.y[i]),
        y1 = at(l.y[i + 1]);
      rect(x, l.col, Math.round(a), Math.round(y0), Math.ceil(step) + 1, 2);
      rect(x, l.col, Math.round(a + step), Math.round(Math.min(y0, y1)), 2, Math.abs(Math.round(y1 - y0)) + 2);
    }
  }
}

/** The screen. args.game: 'purse', 'corner' or 'liar' goes straight to that table. */
export function createCards(ctx, args = {}) {
  const { sfx, audio } = ctx,
    scene = buildRoom(),
    camera = cam(34, [0, 2.75, 4.7], [0, 0.98, -0.6]),
    eye = camera.position.clone(),
    hot = [];
  const cast = {
    river: make('river', { pose: 'sit' }),
    moe: make('moe', { pose: 'sit' }),
    jack: make('jack', { pose: 'sit' }),
  };
  cast.river.root.position.set(0, 0, -1.75);
  cast.moe.root.position.set(-2.35, 0, -0.75);
  cast.jack.root.position.set(2.35, 0, -0.75);
  cast.moe.root.rotation.y = 0.95;
  cast.jack.root.rotation.y = -0.95;
  for (const p of Object.values(cast)) scene.add(p.root);
  const showChips = chipStacks(scene),
    showCups = cupsFor(scene),
    cup = { on: false, up: 0, shake: 0 };
  const room = () => ({ level: {}, taught: {}, plays: {}, ...ctx.save.data.rooms.cards });
  const keepRoom = change => ctx.save.put({ rooms: { ...ctx.save.data.rooms, cards: { ...room(), ...change } } });
  const levelOf = id => clamp(Math.round(room().level[id]) || 1, 1, R.LEVELS);

  let part = null,
    speech = null,
    shakeBy = 0,
    pops = [],
    clock = 0,
    last = null;
  const quiver = v => {
    shakeBy = Math.max(shakeBy, v);
  };
  const pop = (s, X, Y, col = '#ffe06a') => pops.push({ s, X, Y, col, t: 0 });
  const say = (who, s) => {
    speech = { who, s, n: 0, age: 0 };
  };
  const hush = () => {
    speech = null;
  };
  const act = (who, pose, secs = 0.5) =>
    cast[who]?.play(
      [
        [pose, 0.16],
        [pose, secs],
      ],
      'sit',
    );

  /** A key with its label in a dark box. Clickable when given something to do. Returns its width. */
  function chip(x, k, label, X, Y, fn, { col = '#fff', align = 'left' } = {}) {
    if (TOUCH.chip(k, label)) return 0;
    const w = Math.ceil(width(k) + 11 + (label ? width(label) + 4 : 0)) + 4;
    if (align === 'right') X -= w;
    dark(x, X, Y, w, 18);
    const n = key(x, k, X + 4, Y + 3);
    if (label) text(x, label, X + n + 8, Y + 12, { col });
    if (fn) hot.push({ x: X, y: Y, w, h: 18, act: fn });
    return w;
  }
  function chips(x, list, Y = 204, X = 6) {
    for (const [k, label, fn, col] of list) X += chip(x, k, label, X, Y, fn, { col }) + 4;
  }
  function drawSpeech(x) {
    if (!speech) return;
    const p = cast[speech.who];
    if (!p) return;
    const v = p.headAt(),
      rows = wrap(speech.s, speech.who === 'river' ? 206 : 124);
    const [a, top] = project(camera, v.x, v.y + 0.5, v.z),
      w = Math.max(...rows.map(l => width(l, 'txt'))) + 12;
    const Y = Math.max(speech.who === 'river' ? 3 : 22, top - 9 - (rows.length * 11 + 8));
    bubble(x, rows, clamp(a - w / 2, speech.who === 'river' ? part.left || 4 : 4, 396 - w), Y, a, Math.max(top, Y + rows.length * 11 + 12), {
      shown: speech.n,
    });
  }
  const mouthing = dt => {
    for (const k in cast) cast[k].talking = speech?.who === k && speech.n < speech.s.length;
    if (!speech) return;
    speech.age += dt;
    const from = speech.n;
    speech.n = Math.min(speech.s.length, from + dt * LETTERS);
    if (speech.n > from)
      audio.speak(speech.who, speech.s, from, speech.n, { vol: 0.8, pan: { moe: -0.4, jack: 0.4 }[speech.who] || 0 });
  };
  /** Enter first finishes the line, then moves on. True if there was still something to finish. */
  const finishLine = () => {
    if (speech && speech.n < speech.s.length) {
      speech.n = speech.s.length;
      return true;
    }
    return false;
  };

  // ---------- choosing a table
  function menu() {
    let i = Math.max(
      0,
      GAMES.findIndex(g => g.id === room().last),
    );
    const rise = GAMES.map((_, n) => (n === i ? 1 : 0));
    cup.on = false;
    showChips(100);
    say(
      'river',
      Object.keys(room().plays).length ? 'Back again. Pick a table.' : 'Three tables. All the same lesson: chance, price, size.',
    );
    const start = n => {
        i = n;
        sfx('confirm');
        begin(GAMES[i].id);
      },
      look = n => {
        if (n !== i) {
          i = n;
          sfx('move');
          act(['river', 'moe', 'jack'][n], n === 2 ? 'laugh' : 'sitDeal', 0.45); // someone always has an opinion
        }
      };
    return {
      confirm: () => start(i),
      back() {
        sfx('back');
        ctx.exit();
        return true;
      },
      press(code) {
        const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[code];
        if (d) look((i + d + 3) % 3);
        const n = Number(digit(code));
        if (n >= 1 && n <= 3) start(n - 1);
        return true;
      },
      draw(x) {
        GAMES.forEach((g, n) => {
          const on = n === i;
          rise[n] += ((on ? 1 : 0) - rise[n]) * 0.4; // the picked ticket stands up, the others lie low so you can see who is playing
          const X = 8 + n * 130,
            k = rise[n],
            h = Math.round(lerp(30, 88, k)),
            Y = Math.round(196 - h - Math.sin(k * Math.PI) * 6),
            d = room(),
            best = ctx.save.data.best[`cards_${g.id}`];
          ticket(x, X, Y, 124, h, { head: `${n + 1}  ${g.name}`, headCol: on ? RED : '#4b4362', col: on ? C.paper : '#cbbd9a' });
          if (k > 0.8) wrap(g.line, 112).forEach((l, m) => text(x, l, X + 6, Y + 26 + m * 12, { f: 'txt', col: C.ink }));
          if (k > 0.8 || k < 0.3)
            text(x, d.plays[g.id] ? `LEVEL ${levelOf(g.id)} OF 4${best ? `   BEST ${best}%` : ''}` : 'NEW: RIVER WILL SHOW YOU', X + 6, Y + h - 7, {
              col: '#8a2038',
            });
          hot.push({ x: X, y: Y, w: 124, h, act: () => (on ? start(n) : look(n)) });
        });
        chips(x, [
          ['LEFT RIGHT', 'PICK'],
          ['ENTER', 'SIT DOWN', () => start(i), GREEN],
          ['Q', 'LEAVE', () => ctx.exit(), '#d9cfee'],
        ]);
      },
    };
  }

  // ---------- River explains, one idea at a time
  /** A step has a line to say, something to show, and sometimes a question to try: { ask: answer, how }. Two misses and he tells you. */
  function lesson(id, steps) {
    let i = 0,
      age = 0,
      typed = '',
      misses = 0,
      open = false; // open: the question on this step is still waiting
    const enter = () => {
      const q = steps[i];
      age = 0;
      typed = '';
      misses = 0;
      open = q.ask !== undefined;
      say('river', q.say);
      sfx(q.sound || 'paper', { vol: 0.7 });
      act('river', 'sitDeal', 0.5);
    };
    const done = () => {
      keepRoom({ taught: { ...room().taught, [id]: 1 } });
      hush();
      part = TABLES[id](true);
    };
    function answer() {
      const v = read(typed),
        q = steps[i];
      if (v === null) return sfx('back');
      if (Math.abs(v - q.ask) <= 0.06) {
        open = false;
        sfx('bell');
        act('river', 'cheer', 0.5);
        return say('river', `${num(q.ask)}. Right. That is all there is to it.`);
      }
      misses++;
      typed = '';
      sfx('block');
      if (misses > 1) open = false;
      say('river', open ? q.how : `${q.how} That makes ${num(q.ask)}.`);
    }
    const next = () => {
      if (finishLine()) return;
      if (open) return answer();
      if (++i < steps.length) enter();
      else {
        sfx('confirm');
        done();
      }
    };
    enter();
    return {
      left: 95, // clear of the tape in the corner
      update(dt) {
        age += dt;
      },
      confirm: next,
      press(code) {
        if (code === 'KeyX' || code === 'Tab') {
          sfx('confirm');
          done();
        }
        const d = open && digit(code);
        if (d && typed.length < 6) {
          typed += d;
          sfx('select', { vol: 0.5 });
        }
        if (code === 'Backspace') typed = typed.slice(0, -1);
        return true;
      },
      draw(x) {
        tape(x, 'RIVER SHOWS YOU', 7, 7);
        steps.forEach((_, n) => rect(x, n <= i ? '#ffb627' : '#4b4362', 8 + n * 9, 23, 7, 3));
        steps[i].show?.(x, age);
        if (open) {
          dark(x, 150, 168, 100, 24, GREEN);
          text(x, 'YOUR ANSWER', 200, 177, { align: 'center', col: '#d9cfee' });
          text(x, typed + (Math.sin(age * 8) > 0 ? '_' : ''), 200, 190, { f: 'big', align: 'center', col: GOLD });
        }
        chips(x, [
          ...(open ? [['0-9 . /', 'TYPE IT']] : []),
          ['ENTER', open ? 'ANSWER' : 'NEXT', next, GREEN],
          ['X', 'SKIP, LET ME PLAY', done, '#d9cfee'],
        ]);
      },
    };
  }
  const note = (x, rows, Y = 118) => {
    const h = rows.length * 14 + 10;
    ticket(x, 82, Y, 236, h, { perf: 'lr' });
    rows.forEach((s, i) => text(x, s, 200, Y + 16 + i * 14, { align: 'center', col: i === rows.length - 1 ? '#8a2038' : C.ink }));
  };
  const show = (rows, age, gap = 0.7) => rows.filter((_, i) => age > i * gap); // rows arrive one by one
  const demo = R.longRun(0.5, 2, [0.25, 0.7], 4),
    row = (x, list, Y, open = () => 1) =>
      list.forEach((c, i) => card(x, c, 200 - list.length * 20 + i * 40 + 3, Y, { open: open(i) }));
  const SIX = [1, 2, 3, 4, 5, 6].map(v => ({ v, red: true }));
  const LESSONS = {
    purse: [
      {
        say: 'One coin. Heads, I pay 2 coins for each 1 you stake. Tails, I keep it.',
        sound: 'dice',
        show: x => {
          coin(x, true, 150, 135);
          text(x, '+2', 150, 170, { f: 'big', align: 'center', col: GREEN, out: BLACK });
          coin(x, false, 250, 135);
          text(x, '-1', 250, 170, { f: 'big', align: 'center', col: '#ff8a8a', out: BLACK });
        },
      },
      {
        say: 'Good bet? Imagine ten goes at 1 coin. About 5 wins, 5 losses.',
        show: (x, a) => note(x, show(['5 WINS AT 2 COINS: +10', '5 LOSSES AT 1 COIN: -5', 'UP 5 IN TEN GOES: 1/2 A COIN EACH'], a)),
      },
      {
        say: 'That average profit per coin is your EDGE. What a win pays per coin is the ODDS.',
        show: (x, a) => note(x, show(['EDGE = CHANCE x ODDS - CHANCE OF LOSING', '1/2 x 2  -  1/2', 'EDGE = 1/2'], a)),
      },
      {
        say: 'You try. One die: 5 or 6 wins. I pay 3 to 1, so the odds are 3. Edge?',
        ask: 1 / 3,
        how: 'Chance 1/3, times odds 3, is 1. Take off the 2/3 chance of losing.',
        show: x => {
          bigDie(x, 5, 160, 118);
          bigDie(x, 6, 206, 118);
        },
      },
      {
        say: 'So how much of your purse goes on? Edge / odds. It is called the KELLY stake.',
        show: (x, a) => note(x, show(['THE COIN: EDGE 1/2, ODDS 2', '1/2 / 2 = 1/4', 'STAKE 25% OF YOUR PURSE'], a)),
      },
      {
        say: 'Why not more? Same coin, same 36 flips. Green stakes 25% each time. Red stakes 70%.',
        show: (x, a) => {
          chart(
            x,
            [
              { y: demo[1], col: '#ff5a6a' },
              { y: demo[0], col: GREEN },
            ],
            90,
            106,
            220,
            66,
            clamp(a / 3),
          );
          if (a > 3) text(x, 'LOSE 70% ONCE, AND ONE WIN CANNOT FIX IT', 200, 188, { align: 'center', col: '#ffe06a', out: BLACK });
        },
      },
      {
        say: 'Mind the odds. PAYS 1 TO 2 is a small win: you stake 2 to win 1.',
        show: (x, a) => note(x, show(['PAYS 3 TO 1: ODDS 3', 'PAYS 3 TO 2: ODDS 1.5', 'PAYS 1 TO 2: ODDS 0.5'], a)),
      },
      { say: 'Edge zero or below? Stake 0. Folding is a skill. I do it twice a night.', show: x => note(x, ['NO EDGE, NO BET']) },
    ],
    corner: [
      { say: 'Twelve cards: red 1 to 6, black 1 to 6. The average card is worth 3.5.', show: x => row(x, SIX, 116) },
      {
        say: 'That average is FAIR: what the next card is worth to you before you see it.',
        show: (x, a) => note(x, show(['POINTS LEFT / CARDS LEFT', '42 / 12', 'FAIR = 3.5'], a)),
      },
      {
        say: 'Watch. A 6 leaves the deck, so what is left is worth less.',
        show: (x, a) => {
          card(x, { v: 6, red: false }, 100, 118, { open: clamp(a * 2) });
          if (a > 1) {
            ticket(x, 146, 118, 160, 44, { perf: 'lr' });
            text(x, '42 - 6 = 36 POINTS', 226, 134, { align: 'center', col: C.ink });
            text(x, '36 / 11 = 3.27', 226, 150, { align: 'center', col: '#8a2038' });
          }
        },
      },
      {
        say: 'Now a red 5 goes too. You do it: what is fair?',
        ask: 3.1,
        how: 'Points left: 36 - 5 = 31. Cards left: 10. Divide.',
        show: x => {
          card(x, { v: 6, red: false }, 160, 114);
          card(x, { v: 5, red: true }, 206, 114);
        },
      },
      {
        say: 'I show two prices. You can BUY at the high one or SELL at the low one.',
        show: (x, a) => note(x, show(['FAIR ABOVE BOTH: BUY, IT IS CHEAP', 'FAIR BELOW BOTH: SELL, IT IS DEAR', 'FAIR IN BETWEEN: PASS'], a)),
      },
      {
        say: 'Some turns, you name the price. Close to fair is fine. Miss, and I trade on it.',
        show: (x, a) =>
          note(x, show(['THREE CARDS: 3 x THE AVERAGE', 'RED PAYS 100: 100 x REDS LEFT / CARDS LEFT', 'YOU CAN TYPE 36/11: I DO THE DIVIDING'], a)),
      },
    ],
    liar: [
      {
        say: 'Four of us. Three dice each, under cups. You only see your own.',
        sound: 'dice',
        show: x => [5, 5, 2].forEach((d, i) => die(x, d, 172 + i * 20, 134)),
      },
      {
        say: 'A bid is a claim about ALL twelve dice. Three 5s means: at least three 5s out there.',
        show: x => note(x, ['"3 FIVES"', 'AT LEAST THREE FIVES, ALL CUPS TOGETHER']),
      },
      {
        say: 'Go higher: more dice, or as many of a bigger face. Or call LIAR and we lift the cups.',
        show: (x, a) =>
          note(x, show(['3 FIVES BEATS 3 FOURS', '4 TWOS BEATS 3 FIVES', 'BID TRUE: CALLER PAYS. FALSE: BIDDER PAYS'], a)),
      },
      {
        say: 'Each hidden die is a 5 one time in six. So how many 5s are out there?',
        show: (x, a) => note(x, show(['FIVES TO EXPECT =', 'YOUR FIVES + HIDDEN DICE / 6'], a)),
      },
      {
        say: 'You hold two 5s. Nine dice are hidden. How many 5s, on average, in all?',
        ask: 3.5,
        how: 'Two of yours, plus 9 / 6, which is 1.5.',
        show: x => {
          [5, 5, 2].forEach((d, i) => die(x, d, 120 + i * 20, 134));
          for (let i = 0; i < 9; i++) die(x, 0, 196 + (i % 5) * 17, 126 + Math.floor(i / 5) * 17);
        },
      },
      {
        say: 'Expect 3.5, so a bid of three is likely true. A bid of five is not. Call that one.',
        show: (x, a) => note(x, show(['3 FIVES: TRUE 8 TIMES IN 10', '5 FIVES: TRUE 2 TIMES IN 10', 'WELL OVER WHAT YOU EXPECT? CALL LIAR'], a)),
      },
      {
        say: 'But nobody here lies at random. Moe, Jack, me: watch what we bid, then what we had.',
        show: x => note(x, ['EVERYONE HAS A HABIT']),
      },
    ],
  };
  const deckText = l => [`RED 1 TO ${R.DECKS[l - 1].red}`, `BLACK 1 TO ${R.DECKS[l - 1].black}`];

  function begin(id) {
    hush();
    keepRoom({ last: id });
    part = room().taught[id] ? TABLES[id](false) : lesson(id, LESSONS[id]);
  }

  // ---------- 1. PURSE SPLIT
  function purseSplit(first) {
    const level = levelOf('purse'),
      luck = R.rng(ctx.seed ^ 77),
      bets = R.makeBets(level, ctx.seed, first),
      log = [];
    let i = 0,
      purse = 100,
      shown = 100,
      typed = '',
      stake = null,
      phase = 'ask',
      age = 0,
      go = null,
      lines = null,
      ticks = 0;
    const bet = () => bets[i],
      share = () => clamp((stake || 0) / 100);
    const ask = () => {
      phase = 'ask';
      age = 0;
      typed = '';
      stake = null;
      sfx('paper');
      act('river', 'sitDeal', 0.4);
      say(
        'river',
        first && !i
          ? 'Your turn. The same coin. Type your stake in percent.'
          : ['Next one. Take it or leave it.', 'I like this one. Do you?', 'No rush. Well. Some.', 'Read it twice.'][
              (i + ctx.seed) % 4
            ],
      );
    };
    const set = v => {
      stake = clamp(v, 0, 100);
      sfx(stake ? 'chips' : 'select', { vol: 0.35 });
    };
    function send() {
      const f = share();
      go = R.tryBet(bet(), luck);
      age = 0;
      ticks = 0;
      hush();
      log.push({ bet: bet(), f, score: R.stakeScore(bet().p, bet().b, f), right: R.stakeRight(bet().p, bet().b, f) });
      if (f === 0) {
        sfx('select');
        return strip();
      }
      phase = 'roll';
      sfx('chips');
      sfx({ suit: 'card', coin: 'coin', dice: 'dice' }[bet().kind]);
      act('river', 'sitDeal', 0.6);
    }
    function land() {
      phase = 'land';
      age = 0;
      const f = share(),
        d = go.win ? purse * f * bet().b : -purse * f;
      purse = Math.max(0, purse + d);
      pop(signed(d), 346, 48, go.win ? GREEN : '#ff8a8a');
      quiver(go.win ? 0.05 : 0.12);
      sfx(go.win ? 'chips' : 'hurt');
      if (go.win) sfx('bell', { vol: 0.5 });
      if (f >= 0.4) sfx(go.win ? 'crowdUp' : 'crowdOoh', { vol: 0.6 });
      cast.river.face(go.win ? 'shock' : 'grin', 1.2);
      if (purse < 1) {
        purse = 0;
        sfx('sad');
        say('river', 'All gone. Here, 50 on the house. Slower this time.');
      }
    }
    function strip() {
      phase = 'strip';
      age = 0;
      const b = bet(),
        best = R.bestStake(b.p, b.b),
        f = share();
      const other = Math.abs(best - f) < 0.005 ? (best > 0 ? Math.min(0.95, best * 2.4) : 0.2) : best;
      const [mine, theirs] = R.longRun(b.p, b.b, [f, other], ctx.seed + i);
      const isBest = other === best;
      lines = { mine, theirs, label: isBest ? `BEST ${pct(best)}` : `AT ${pct(other)}`, isBest };
      sfx('whoosh', { vol: 0.5 });
    }
    function next() {
      if (purse < 1) {
        purse = 50;
      }
      if (++i < bets.length) return ask();
      finish(
        'purse',
        log.map(l => ({
          q: `${l.bet.text}. PAYS ${R.oddsText(l.bet.odds)}`,
          yours: pct(l.f),
          best: pct(R.bestStake(l.bet.p, l.bet.b)),
          score: l.score,
          right: l.right,
          why: R.explainBet(l.bet, l.f),
          film: R.filmBet(l.bet),
        })),
        'Edge = chance x odds - chance of losing. Not above 0? Fold. If it is, stake edge / odds. Unsure? Half of that still keeps about 3/4 of the growth.',
        `Your purse ended at ${short(purse)}. Luck. The score is not.`,
      );
    }
    const fold = () => {
      if (phase === 'ask') {
        stake = 0;
        send();
      }
    };
    const ok = () => {
      if (phase === 'ask') return stake === null ? void sfx('back') : send(); // Enter alone never folds by accident
      if (phase === 'roll') {
        age = 9;
        return;
      }
      if (phase === 'land') return strip();
      if (age < 1.7) {
        age = 1.7;
        return;
      }
      sfx('select');
      next();
    };
    ask();
    return {
      left: 92,
      peek: () => ({ phase, i, purse, best: R.bestStake(bet().p, bet().b) }), // for the tests
      confirm: ok,
      press(code) {
        if (phase !== 'ask') return true;
        const d = digit(code),
          step = { ArrowUp: 5, KeyW: 5, ArrowDown: -5, KeyS: -5, ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[code];
        if (code === 'KeyF') fold();
        else if (step) {
          typed = '';
          set((stake || 0) + step);
        } else if (code === 'Backspace') {
          typed = typed.slice(0, -1);
          set(read(typed) || 0);
        } else if (d && typed.length < 5) {
          typed += d;
          const v = read(typed);
          set(typed.includes('/') ? (v ?? 0) * 100 : (v ?? 0));
        }
        return true;
      },
      update(dt) {
        age += dt;
        shown = lerp(shown, purse, 1 - Math.exp(-8 * dt));
        showChips(shown);
        if (phase === 'roll') {
          if (Math.floor(age * 9) > ticks) {
            ticks++;
            sfx('tick', { vol: 0.4 });
          }
          if (age > 1.1) land();
        }
        if (phase === 'land' && age > 1.5) strip();
        if (phase === 'strip' && age < 1.7 && Math.floor(age * 12) > ticks % 100) {
          ticks++;
        }
      },
      draw(x, t) {
        const b = bet();
        header(x, 'PURSE SPLIT', i, bets.length, `PURSE ${short(shown)}`);
        ticket(x, 80, 119, 240, 29, { perf: 'lr' });
        text(x, b.text, 200, 131, { align: 'center', col: C.ink });
        text(x, `PAYS ${R.oddsText(b.odds)}${b.showChance ? `      CHANCE ${R.chanceText(b)}` : ''}`, 200, 143, {
          align: 'center',
          col: '#8a2038',
        });
        if (phase === 'ask') {
          const f = share();
          dark(x, 80, 151, 240, 50);
          text(x, stake === null ? 'STAKE ?%' : `STAKE ${num(stake)}%`, 200, 175, {
            f: 'big',
            scale: 2,
            align: 'center',
            col: stake ? GOLD : '#d9cfee',
            out: BLACK,
          });
          text(
            x,
            stake
              ? `${short(purse * f)} OF YOUR ${short(purse)}. WIN ${short(purse * f * b.b)}`
              : stake === null
                ? 'WHAT SHARE OF YOUR PURSE?'
                : 'STAKING NOTHING IS A FOLD',
            200,
            186,
            { align: 'center', col: '#fff4dc' },
          );
          bar(x, 86, 192, 228, f, f > 0.6 ? '#ff5a4a' : '#ffb627');
          hot.push({
            x: 86,
            y: 187,
            w: 228,
            h: 14,
            act: px => {
              typed = '';
              set(Math.round(((px - 86) / 228) * 20) * 5);
            },
          });
          chips(x, [
            ['0-9', 'TYPE %'],
            ['UP DOWN', '5%'],
            ['LEFT RIGHT', '1%'],
            ['F', 'FOLD', fold, '#ff9aa8'],
            ...(stake === null ? [] : [['ENTER', 'BET', ok, GREEN]]),
          ]);
        }
        if (phase === 'roll' || phase === 'land') {
          gadget(x, b, go, phase === 'roll' ? age : 9, t);
          if (phase === 'land')
            text(x, go.win ? 'YOU WIN' : 'YOU LOSE', 200, 201, {
              f: 'big',
              align: 'center',
              col: go.win ? GREEN : '#ff8a8a',
              out: BLACK,
            });
          chips(x, [['ENTER', 'ON', ok, GREEN]]);
        }
        if (phase === 'strip') drawStrip(x, share());
      },
    };
    function drawStrip(x, f) {
      const k = clamp(age / 1.6),
        n = Math.floor(k * R.GOES),
        end = l => 100 * Math.exp(l[n]);
      text(x, `THE SAME BET, ${n} TIMES, FROM 100 COINS`, 200, 161, { align: 'center', col: '#fff4dc', out: BLACK });
      chart(
        x,
        [
          { y: lines.theirs, col: GREEN },
          { y: lines.mine, col: '#ffb627' },
        ],
        80,
        165,
        148,
        37,
        k,
      );
      dark(x, 231, 165, 89, 37);
      text(x, `YOU ${f ? pct(f) : 'FOLD'}`, 237, 177, { col: '#ffb627' });
      text(x, short(end(lines.mine)), 314, 177, { col: '#fff', align: 'right' });
      text(x, lines.label, 237, 194, { col: GREEN });
      text(x, short(end(lines.theirs)), 314, 194, { col: '#fff', align: 'right' });
      chips(x, [['ENTER', i + 1 < bets.length ? 'NEXT BET' : 'HOW DID I DO?', ok, GREEN]]);
    }
  }
  function gadget(x, b, go, age, t) {
    const spin = age < 1.1,
      n = go.seen.length,
      X0 = 200 - (n - 1) * 24;
    go.seen.forEach((v, i) => {
      const X = X0 + i * 48,
        hop = spin ? -Math.abs(Math.sin(age * 9 + i)) * 16 * (1 - age / 1.2) : 0,
        face = Math.floor(t * 18 + i * 3);
      if (b.kind === 'dice') bigDie(x, spin ? 1 + (face % 6) : v, X - 17, 152 + hop);
      if (b.kind === 'coin') coin(x, spin ? face % 2 : v === 1, X, 170 + hop, spin ? Math.abs(Math.cos(t * 16 + i)) : 1);
      if (b.kind === 'suit')
        card(x, { suit: [HEART, DIAMOND, CLUB, SPADE][v], red: v < 2 }, X - 17, 150, { h: 40, open: clamp(age - 0.3) });
    });
  }
  function bigDie(x, n, X, Y) {
    rect(x, 'rgba(6,20,16,.45)', X + 2, Y + 3, 34, 34);
    rect(x, BLACK, X - 1, Y - 1, 36, 36);
    rect(x, '#fffaf0', X, Y, 34, 34);
    rect(x, '#d9ccb0', X, Y + 31, 34, 3);
    const spots = [
        [1, 1],
        [0, 0],
        [2, 2],
        [2, 0],
        [0, 2],
        [0, 1],
        [2, 1],
      ],
      use = { 1: [0], 2: [1, 2], 3: [0, 1, 2], 4: [1, 2, 3, 4], 5: [0, 1, 2, 3, 4], 6: [1, 2, 3, 4, 5, 6] }[n];
    for (const k of use) rect(x, BLACK, X + 5 + spots[k][0] * 9, Y + 4 + spots[k][1] * 9, 6, 6);
  }
  function header(x, name, i, n, right) {
    tape(x, `${name}  ${Math.min(n, i + 1)}/${n}`, 7, 7);
    if (right) tape(x, right, 393, 7, { align: 'right', col: '#ffb627' });
  }

  // ---------- 2. COUNT THE CORNER
  function countCorner() {
    const level = levelOf('corner'),
      deal = R.makeCorner(level, ctx.seed),
      log = [];
    let i = 0,
      purse = 100,
      shown = 100,
      typed = '',
      phase = 'ask',
      age = 0,
      left = deal.clock,
      res = null,
      opened = 0;
    const q = () => deal.steps[i],
      gone = [];
    const ask = () => {
      phase = 'ask';
      age = 0;
      typed = '';
      left = deal.clock;
      opened = 0;
      const { mode, price, kind } = q();
      sfx('card');
      act('river', 'sitDeal', 0.5);
      say(
        'river',
        mode === 'take'
          ? `I pay ${num(price.bid)}. I sell at ${num(price.ask)}. You?`
          : {
              next: 'Next card. What is fair?',
              red: 'Pays 100 if red. Your price?',
              three: 'Three of them, added up. Your price?',
              peek: 'I will show you one of the three. Total?',
            }[kind],
      );
    };
    function send(a) {
      if (phase !== 'ask') return;
      const s = q();
      res = R.settle(s, a);
      phase = 'turn';
      age = 0;
      hush();
      sfx(a === null ? 'back' : 'stamp');
      gone.push(...s.cards);
      log.push({ s, a, ...res });
    }
    function paid() {
      phase = 'paid';
      age = 0;
      const c = Math.round(res.coins);
      purse += c;
      if (c) {
        pop(signed(c), 346, 48, c > 0 ? GREEN : '#ff8a8a');
        quiver(c > 0 ? 0.04 : 0.09);
      }
      sfx(c > 0 ? 'chips' : c < 0 ? 'hurt' : 'tick');
      if (c > 0) sfx('bell', { vol: 0.4 });
      cast.river.face(c < 0 ? 'grin' : 'idle', 1);
      const v = num(q().result),
        your = log[i].a;
      if (your === null) return say('river', `Too slow. It was ${v}.`);
      if (q().mode === 'take')
        return say(
          'river',
          res.side === 'pass' ? `You pass. It was ${v}.` : `It was ${v}. ${c > 0 ? 'Yours.' : c < 0 ? 'Mine.' : 'Nobody wins.'}`,
        );
      say(
        'river',
        res.side === 'pass'
          ? `Nothing in that for me. It was ${v}. Take ten.`
          : `I ${res.side === 'bought' ? 'buy from' : 'sell to'} you at ${num(your)}. It was ${v}.`,
      );
    }
    function next() {
      if (++i < deal.steps.length) return ask();
      const word = { buy: 'BUY', sell: 'SELL', pass: 'PASS' };
      finish(
        'corner',
        log.map(({ s, a, score, right, best }) => ({
          q: `${R.ASK[s.kind]}, ${s.left.length} CARDS LEFT`,
          score,
          right,
          why: R.explainStep(s, a),
          film: R.filmStep(s),
          yours: a === null ? 'NO ANSWER' : s.mode === 'take' ? word[a] : num(a),
          best: s.mode === 'take' ? word[best] : num(best),
        })),
        'Keep three totals: points left, reds left, cards left. A card goes: take it off. High cards gone, price down. Fair is points / cards, or reds / cards.',
        `${purse === 100 ? 'You broke even.' : `You are ${Math.abs(purse - 100)} coins ${purse < 100 ? 'down' : 'up'}.`} That was the cards. The score is your prices.`,
      );
    }
    // for red, 5/11 means 5 chances in 11, which is 45 in the 100
    const typedPrice = () => {
      const v = read(typed);
      return v !== null && q().kind === 'red' && typed.includes('/') && v <= 1 ? v * 100 : v;
    };
    const sendTyped = () => {
      const v = typedPrice();
      if (v === null) {
        typed = '';
        sfx('back');
        return;
      }
      // nothing here can be worth more than this, so it is a slip of the finger, not a price
      const s = q(),
        most = s.kind === 'red' ? 100 : [...s.left.map(c => c.v)].sort((a, b) => b - a).slice(0, s.cards.length).reduce((a, b) => a + b, 0);
      if (v > most) {
        typed = '';
        sfx('back');
        return say('river', `It can never be worth more than ${most}. Have another go.`);
      }
      send(v);
    };
    const pick = a => {
      if (q()?.mode === 'take') send(a); // a second click can land after the last card
    };
    const ok = () => {
      if (phase === 'ask') {
        if (q().mode === 'make') sendTyped();
        return;
      }
      if (phase === 'turn') {
        age = 9;
        return;
      }
      sfx('select');
      next();
    };
    ask();
    return {
      left: 120,
      peek: () => ({ phase, i, mode: q().mode, fair: q().fair, side: q().mode === 'take' ? R.bestSide(q().price, q().fair) : null }), // for the tests
      confirm: ok,
      press(code) {
        if (phase !== 'ask') return true;
        if (q().mode === 'take') {
          const a = { KeyB: 'buy', KeyS: 'sell', KeyP: 'pass', ArrowRight: 'buy', ArrowLeft: 'sell', ArrowDown: 'pass' }[code];
          if (a) pick(a);
          return true;
        }
        if (code === 'Backspace') {
          typed = typed.slice(0, -1);
          sfx('move', { vol: 0.5 });
        }
        const d = digit(code);
        if (d && typed.length < 7) {
          typed += d;
          sfx('select', { vol: 0.5 });
        }
        return true;
      },
      update(dt) {
        age += dt;
        shown = lerp(shown, purse, 1 - Math.exp(-8 * dt));
        showChips(Math.max(0, shown));
        if (phase === 'ask' && deal.clock) {
          const was = Math.ceil(left);
          left -= dt;
          if (left < 5 && Math.ceil(left) < was) sfx('tick');
          if (left <= 0) send(null);
        }
        const all = q().cards.length;
        if (phase === 'turn') {
          const n = Math.min(all, Math.floor(age / 0.45) + 1);
          if (n > opened && opened < all) {
            opened = n;
            sfx('card');
          }
          if (age > 0.45 * all + 0.4) paid();
        }
        if (phase === 'paid' && age > 4) next();
      },
      draw(x) {
        const s = q(),
          n = s.cards.length;
        header(x, 'COUNT THE CORNER', i, deal.steps.length, `PURSE ${Math.round(shown)}`);
        drawSeen(x);
        ticket(x, 104, 107, 192, 15, { perf: 'lr' });
        text(x, R.ASK[s.kind], 200, 118, { align: 'center', col: '#8a2038' });
        s.cards.forEach((c, k) => {
          const up = s.shown === c ? 1 : phase === 'ask' ? 0 : phase === 'paid' ? 1 : clamp((age - k * 0.45) * 3);
          const X = 200 - n * 20 + k * 40 + 3;
          card(x, c, X + (1 - clamp(phase === 'ask' ? age * 5 - k * 0.5 : 1)) * 160, 126, { open: up });
        });
        if (phase === 'ask' && deal.clock) bar(x, 150, 175, 100, clamp(left / deal.clock), left < 5 ? '#ff5a4a' : '#ffb627');
        if (phase !== 'ask')
          return chips(x, [['ENTER', phase === 'paid' && i + 1 === deal.steps.length ? 'HOW DID I DO?' : 'ON', ok, GREEN]]);
        if (s.mode === 'take') return drawPrices(x, s);
        dark(x, 108, 183, 184, 19, GREEN);
        const wait = Math.sin(age * 8) > 0 ? '_' : '';
        text(x, 'YOUR FAIR PRICE', 114, 196, { col: '#d9cfee' });
        const v = typed.includes('/') ? typedPrice() : null;
        text(x, typed + wait + (v === null ? '' : ` = ${num(v)}`), 198, 197, { f: 'big', col: GOLD });
        chips(x, [
          ['0-9 . /', 'TYPE IT'],
          ['BACK', 'RUB OUT'],
          ['ENTER', 'SEND', ok, GREEN],
        ]);
      },
    };
    function drawPrices(x, s) {
      const box2 = (X, label, v, col, a) => {
        ticket(x, X, 134, 64, 32, { col, perf: 'lr' });
        text(x, label, X + 32, 145, { align: 'center', col: '#fff' });
        text(x, num(v), X + 32, 162, { f: 'big', align: 'center', col: '#fffaf0' });
        hot.push({ x: X, y: 134, w: 64, h: 32, act: () => pick(a) });
      };
      const reach = s.cards.length * 20;
      box2(194 - reach - 64, 'YOU SELL AT', s.price.bid, '#a8283c', 'sell');
      box2(206 + reach, 'YOU BUY AT', s.price.ask, '#14704a', 'buy');
      chips(
        x,
        [
          ['S', 'SELL', () => pick('sell'), '#ff9aa8'],
          ['P', 'PASS', () => pick('pass')],
          ['B', 'BUY', () => pick('buy'), GREEN],
        ],
        204,
        118,
      );
    }
    /** The discards. Early levels lay them all out; later ones only show the last few, so you have to keep count. */
    function drawSeen(x) {
      const cards = gone.slice(0, phase === 'turn' ? gone.length - q().cards.length : gone.length),
        keep = cards.slice(-deal.memory),
        n = deal.full.length;
      dark(x, 4, 142, 66, 58, '#3a3150', 0.88);
      text(x, `DECK OF ${n}`, 9, 154, { col: '#ffcf4a' });
      deckText(level).forEach((l, k) => text(x, l, 9, 167 + k * 12, { col: '#fff4dc' }));
      text(x, `${n - cards.length} LEFT`, 9, 194, { col: GREEN });
      if (!keep.length) return;
      text(x, cards.length > keep.length ? 'LAST GONE' : 'GONE', 325, 138, { col: '#fff4dc', out: BLACK });
      keep.forEach((c, k) => card(x, c, 325 + (k % 5) * 14, 142 + Math.floor(k / 5) * 20, { w: 13, h: 18 }));
    }
  }

  // ---------- 3. LIAR'S LOCKER
  function liarsLocker() {
    const level = levelOf('liar'),
      log = [];
    cup.on = true;
    let n = 0,
      h = null,
      phase = 'shake',
      age = 0,
      bid = { n: 2, face: 5 },
      purse = 100,
      shown = 100,
      counted = 0;
    const deal = () => {
      h = R.dealHand(level, ctx.seed + n * 7919, (n * 3) % 4);
      phase = 'shake';
      age = 0;
      counted = 0;
      cup.shake = 1;
      cup.up = 0;
      hush();
      sfx('dice');
      if (!n && h.wild) say('river', `House rule here: ones are wild. A one counts as any face, so expect 1 in 3. Bids open at ${R.opening(h.total, true)}.`);
    };
    const lowFace = () => (h.wild ? 2 : 1);
    const turn = () => {
      age = 0;
      cup.shake = 0;
      phase = h.end ? 'lift' : h.turn ? 'them' : 'you';
      if (phase === 'you') {
        sfx('bell', { vol: 0.5 });
        const face = h.prev ? h.prev.face : bid.face;
        bid = { face, n: R.minBid(h.prev, face, h.total, h.wild) };
        if (bid.n > h.total) bid.n = h.total;
      }
    };
    function move(m) {
      const who = R.SEATS[h.turn];
      if (who === 'you') log.push(R.judge({ ...h, history: [...h.history] }, m));
      if (!R.play(h, m)) {
        if (who === 'you') log.pop();
        sfx('back');
        return;
      }
      if (who === 'you') {
        hush();
        sfx(m.call ? 'heavy' : 'stamp');
      } else {
        say(
          who,
          m.call
            ? 'LIAR!'
            : `${['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][m.n] || m.n} ${m.face}s.`,
        );
        act(who, m.call ? 'point' : 'sitDeal', 0.5);
        sfx(m.call ? 'heavy' : 'stamp', { vol: 0.7 });
      }
      if (m.call) quiver(0.12);
      turn();
    }
    function settleUp() {
      phase = 'paid';
      age = 0;
      const you = h.end.loser === 'you',
        in_ = h.end.caller === 'you' || h.end.bidder === 'you',
        c = you ? -20 : in_ ? 20 : 0;
      purse += c;
      if (c) pop(signed(c), 346, 48, c > 0 ? GREEN : '#ff8a8a');
      sfx(you ? 'hurt' : in_ ? 'crowdUp' : 'bell');
      if (c) sfx('chips');
      quiver(you ? 0.1 : 0.04);
      const loser = h.end.loser;
      if (!you) {
        act(loser, 'laugh', 0.7);
        cast[loser].face('ow', 1.4);
        say(loser, { moe: 'We are so back. Next hand.', jack: 'Outrageous! Deal again!', river: 'Hm. Noted.' }[loser]);
      } else say('river', 'You pay that one.');
    }
    function next() {
      if (++n < R.HANDS) return deal();
      const wrong = log.filter(j => !j.right).length;
      cup.on = false;
      finish(
        'liar',
        log.map(j => ({
          q: j.prev ? `AFTER ${R.bidText(j.prev)} FROM ${NAMES[j.prevBy]}` : 'YOU OPEN',
          yours: R.bidText(j.move),
          best: R.bidText(j.best.move),
          score: j.score,
          right: j.right,
          why: R.explainMove(j),
          film: R.filmMove(j),
        })),
        Object.values(R.HABIT_TEXT).join('\n'),
        wrong ? 'You were playing the dice. Play the liars.' : 'You read us all. I should worry.',
      );
    }
    const minNow = f => R.minBid(h.prev, f, h.total, h.wild),
      faceBy = d => {
        const lo = lowFace(),
          k = 7 - lo;
        const least = bid.n <= minNow(bid.face); // on the smallest bid you can make? Then stay on it, whichever face you look at
        bid.face = lo + ((bid.face - lo + d + k) % k);
        bid.n = Math.min(h.total, least ? minNow(bid.face) : Math.max(bid.n, minNow(bid.face)));
        sfx('move');
      };
    const numBy = d => {
      const v = bid.n + d;
      if (v < minNow(bid.face) || v > h.total) return sfx('back', { vol: 0.4 });
      bid.n = v;
      sfx('select');
    };
    const call = () => {
      if (phase === 'you' && h.prev) move({ call: true });
    };
    // the short wait stops an Enter meant to hurry the others from sending your bid
    const ok = () => {
      if (phase === 'you') return age > 0.35 ? move({ ...bid }) : undefined;
      if (phase === 'them') {
        age = 9;
        return;
      }
      if (phase === 'lift') {
        age = 9;
        return;
      }
      if (phase === 'paid') {
        sfx('select');
        next();
      }
    };
    deal();
    return {
      left: 98,
      peek: () => ({ phase, n, bid, move: phase === 'you' ? R.judge({ ...h, history: [...h.history] }, { ...bid }).best.move : null }), // for the tests
      confirm: ok,
      press(code) {
        if (phase !== 'you') return true;
        if (code === 'KeyC' || code === 'KeyL') call();
        const f = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[code],
          q = { ArrowUp: 1, KeyW: 1, ArrowDown: -1, KeyS: -1 }[code],
          d = Number(digit(code));
        if (f) faceBy(f);
        if (q) numBy(q);
        if (d >= lowFace() && d <= 6) faceBy(d - bid.face);
        return true;
      },
      update(dt) {
        age += dt;
        shown = lerp(shown, purse, 1 - Math.exp(-8 * dt));
        showChips(shown);
        if (phase === 'shake' && age > 0.8) {
          cup.shake = 0;
          turn();
        }
        if (phase === 'them' && age > 1.35) move(R.regularMove(h));
        if (phase === 'lift') {
          cup.up = lerp(cup.up, 1, 1 - Math.exp(-7 * dt));
          if (age < 0.7) return;
          const c = Math.min(h.end.count, Math.floor((age - 0.7) / 0.22));
          if (c > counted) {
            counted = c;
            sfx('tick', { pitch: 1 + c * 0.06 });
          }
          if (age > 1.2 + h.end.count * 0.22) {
            counted = h.end.count;
            settleUp();
          }
        }
      },
      draw(x) {
        header(x, "LIAR'S LOCKER", n, R.HANDS, `PURSE ${Math.round(shown)}`);
        tape(x, `${h.total} DICE`, 393, 171, { align: 'right' });
        if (h.wild) tape(x, 'ONES WILD', 393, 186, { align: 'right' });
        if (phase === 'lift' || phase === 'paid') return drawLift(x);
        dark(x, 6, 160, 24 + h.dice * 19, 36, '#ffb627', 0.9);
        text(x, 'YOUR CUP', 12, 171, { col: '#ffcf4a' });
        if (phase !== 'shake') h.cups[0].forEach((d, i) => die(x, d, 12 + i * 19, 175));
        const old = h.history.slice(-4);
        old.forEach((m, i) => {
          const on = i === old.length - 1;
          tape(x, `${NAMES[m.who]}: ${R.bidText(m.move)}`, 200, 146 - (old.length - 1 - i) * 14, {
            align: 'center',
            col: on ? TINT[m.who] : '#b3a9c4',
            ink: on ? (m.who === 'you' ? C.ink : '#fff') : C.ink,
          });
        });
        if (phase !== 'you') return chips(x, [['ENTER', 'HURRY THEM UP', ok, '#d9cfee']]);
        dark(x, 128, 156, 176, 42, GREEN);
        text(x, h.prev ? 'RAISE TO' : 'OPEN WITH', 136, 181, { col: '#d9cfee' });
        text(x, bid.n, 206, 188, { f: 'big', scale: 2, align: 'center', col: GOLD, out: BLACK });
        text(x, 'x', 228, 183, { col: '#fff' });
        bigDie(x, bid.face, 242, 160);
        for (const [X, Y, s, fn] of [
          [186, 160, '+', () => numBy(1)],
          [186, 180, '-', () => numBy(-1)],
          [284, 160, '>', () => faceBy(1)],
          [284, 180, '<', () => faceBy(-1)],
        ]) {
          rect(x, '#3a3150', X - 5, Y, 14, 14);
          text(x, s, X + 2, Y + 11, { align: 'center', col: '#fff' });
          hot.push({ x: X - 5, y: Y, w: 14, h: 14, act: fn });
        }
        chips(x, [
          ['UP DOWN', 'HOW MANY'],
          ['LEFT RIGHT', 'FACE'],
          ['ENTER', 'BID', ok, GREEN],
          ...(h.prev ? [['C', 'CALL LIAR', call, '#ff9aa8']] : []),
        ]);
      },
    };
    function drawLift(x) {
      const { bid: b, truth, caller, loser } = h.end,
        done = phase === 'paid';
      let seen = 0;
      dark(x, 62, 92, 276, 106, '#ffb627', 0.93);
      text(x, `${NAMES[caller]} CALLED ${NAMES[h.end.bidder]}: ${R.bidText(b)}`, 200, 105, { align: 'center', col: '#ffe06a' });
      R.SEATS.forEach((who, r) => {
        const Y = 110 + r * 17;
        text(x, NAMES[who], 72, Y + 11, { col: TINT[who] });
        h.cups[r].forEach((d, k) => {
          const X = 118 + k * 18,
            hit = d === b.face || (h.wild && d === 1),
            lit = hit && seen++ < counted;
          if (lit) rect(x, '#ffcf4a', X - 1, Y - 1, 17, 17);
          die(x, d, X, Y);
          if (!hit && counted) rect(x, 'rgba(17,13,26,.55)', X, Y, 15, 15);
        });
      });
      text(x, counted, 272, 146, { f: 'big', scale: 3, align: 'center', col: GOLD, out: BLACK });
      text(x, `OF ${b.n} NEEDED`, 272, 160, { align: 'center', col: '#d9cfee' });
      if (done) {
        text(x, truth ? 'BID WAS TRUE' : 'BID WAS FALSE', 272, 176, { align: 'center', col: truth ? GREEN : '#ff9aa8' });
        text(x, `${NAMES[loser]} PAY${loser === 'you' ? '' : 'S'}`, 272, 190, { align: 'center', col: '#fff' });
      }
      chips(x, [['ENTER', done ? (n + 1 < R.HANDS ? 'NEXT HAND' : 'HOW DID I DO?') : 'ON', ok, GREEN]]);
    }
  }

  // ---------- the review: what went wrong, why, and the fast way
  function finish(id, rows, fast, line) {
    const game = GAMES.find(g => g.id === id),
      score = R.mean(rows.map(r => r.score)),
      right = rows.filter(r => r.right).length,
      was = levelOf(id),
      now = R.nextLevel(was, score);
    const d = room();
    keepRoom({ level: { ...d.level, [id]: now }, plays: { ...d.plays, [id]: (d.plays[id] || 0) + 1 } });
    let blanks = 0; // a few unanswered ones go on film, but walking away must not fill the tin
    for (const r of rows)
      if (!r.right && r.film && (r.yours !== 'NO ANSWER' || ++blanks <= 3))
        ctx.miss?.({ skill: game.skill, q: r.film, yours: r.yours, right: r.best.slice(0, 30), why: brief(r.why) });
    ctx.record?.({
      xp: rows.every(r => r.yours === 'NO ANSWER') ? 0 : Math.round(clamp(170 * (score - 0.3), 5, 120)), // guessing scores about 0.3, so it hardly pays
      skill: { [game.skill]: score },
      best: { [`cards_${id}`]: Math.round(score * 100) },
    });
    part = review(game, { rows, fast, line, score, right, was, now });
    last = part;
  }
  function review(game, v) {
    const { rows, score, right, was, now } = v,
      SHOW = 8;
    let i = Math.max(
        0,
        rows.reduce((w, r, k) => (r.score < rows[w].score ? k : w), 0),
      ),
      age = 0;
    say('river', v.line);
    sfx(score >= 0.7 ? 'crowdUp' : score < 0.4 ? 'sad' : 'bell3');
    if (now > was) sfx('levelup');
    act('river', score >= 0.7 ? 'cheer' : 'shrug', 1);
    const again = () => {
        sfx('confirm');
        ctx.go('cards', { game: game.id });
      },
      tables = () => {
        sfx('back');
        ctx.go('cards');
      };
    const look = n => {
      i = clamp(n, 0, rows.length - 1);
      sfx('move');
    };
    return {
      left: 148,
      confirm: again,
      back() {
        tables();
        return true;
      },
      update(dt) {
        age += dt;
        if (age > 6) hush();
      },
      rows,
      score,
      press(code) {
        const d = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code];
        if (d) look(i + d);
        return true;
      },
      draw(x) {
        rect(x, 'rgba(12,8,24,.55)', 0, 58, 400, 167);
        const from = clamp(i - 4, 0, Math.max(0, rows.length - SHOW));
        text(x, `${right} OF ${rows.length} RIGHT`, 8, 24, { f: 'big', col: GOLD, out: BLACK });
        text(
          x,
          now > was
            ? `LEVEL ${was} CLEARED. NEXT: LEVEL ${now}`
            : now < was
              ? `NEXT GO: LEVEL ${now}, A BIT EASIER`
              : `LEVEL ${now}. QUALITY ${pct(score)}`,
          8,
          38,
          { col: now > was ? GREEN : '#fff4dc', shadow: BLACK },
        );
        ticket(x, 6, 62, 144, 98, { perf: 'lr' });
        rows.slice(from, from + SHOW).forEach((r, k) => {
          const n = from + k,
            Y = 63 + k * 12;
          if (n === i) rect(x, '#ffe08a', 9, Y, 138, 12);
          rect(x, r.right ? C.green : C.red, 11, Y + 3, 6, 6);
          text(x, r.yours, 23, Y + 10, { col: C.ink });
          text(x, r.right ? 'OK' : `BEST ${r.best}`, 143, Y + 10, { align: 'right', col: r.right ? '#14704a' : '#8a2038' });
          hot.push({ x: 6, y: Y, w: 144, h: 12, act: () => look(n) });
        });
        dark(x, 154, 62, 240, 98, rows[i].right ? C.green : C.red, 0.95);
        let Y = 74;
        wrap(rows[i].q, 228, 'cap').forEach(l => {
          text(x, l, 160, Y, { col: '#ffcf4a' });
          Y += 12;
        });
        wrap(rows[i].why, 228)
          .slice(0, 7)
          .forEach(l => {
            text(x, l, 160, Y, { f: 'txt', col: '#fff4dc' });
            Y += 11;
          });
        dark(x, 6, 163, 388, 38, '#ffb627', 0.95);
        text(x, game.id === 'liar' ? 'THEIR HABITS' : 'THE FAST WAY', 12, 174, { col: '#ffb627' });
        const lines = wrap(v.fast, 300);
        lines.slice(0, 3).forEach((l, k) => text(x, l, 88, 174 + k * 11, { f: 'txt', col: '#fff4dc' }));
        chips(x, [
          ['UP DOWN', 'LOOK BACK'],
          ['ENTER', 'PLAY AGAIN', again, GREEN],
          ['Q', 'OTHER TABLES', tables, '#d9cfee'],
        ]);
      },
    };
  }
  const TABLES = { purse: purseSplit, corner: countCorner, liar: liarsLocker };

  const scr = {
    scene,
    camera,
    bg: '#120c1e',
    grade: { exposure: 1.2, vignette: 0.35 },
    hot,
    get part() {
      return part;
    },
    begin,
    get last() {
      return last;
    },
    confirm() {
      part.confirm();
    },
    press: (code, repeat) => part.press?.(code, repeat) ?? false,
    back: () => part.back?.() ?? false,
    update(dt, t, beat) {
      if (!dt) return;
      clock += dt;
      scene.userData.drift(t);
      mouthing(dt);
      part.update?.(dt);
      shakeBy *= Math.exp(-7 * dt);
      showCups(cup.on, cup.up, cup.shake, t);
      camera.position.set(
        eye.x + Math.sin(clock * 0.3) * 0.05 + Math.sin(clock * 71) * shakeBy,
        eye.y + Math.sin(clock * 57) * shakeBy,
        eye.z,
      );
      for (const k in cast) {
        cast[k].nodBeat = k === 'moe' ? 1 : 0.4;
        cast[k].update(dt, t, beat.phase);
      }
      for (const p of pops) p.t += dt;
      pops = pops.filter(p => p.t < 1.4);
    },
    draw(x, t) {
      hot.length = 0;
      part.draw(x, t);
      drawSpeech(x);
      for (const p of pops)
        text(x, p.s, p.X, p.Y - Math.min(1, p.t * 3) * 14, { f: 'big', scale: 2, align: 'center', col: p.col, out: BLACK });
    },
  };
  if (TABLES[args.game]) begin(args.game);
  else part = menu();
  return scr;
}
