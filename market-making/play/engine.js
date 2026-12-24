/* Made-up Bitcoin market plus the study's fill rules. Prices are whole ticks of $0.10, one step is 100 ms.
   The market never reacts to the visitor's orders, so every setup can be replayed on the same tape.
   The fill rules copy src/mms/replay/queue.py and env.py in ridders77/market-making-sim (proportional cancels). */
(function (root) {
  const TICK = 0.1, LOT = 0.01, LIMIT = 10, PRICE0 = 445600, MIN60 = 600;

  // Tuned by fit.js, then by hand with scan.js, so that quoting at the best price behaves as it did in the study's replay.
  const PARAMS = {"pj": 0.0322, "jm": 12.3, "js": 0.3858, "pm": 0.0775, "fr": 0.05831, "l0": 0.1301, "l1": 0.3596, "vm": 0.1111, "vs": 2.388, "sz": 10.08, "ss": 0.6163, "sv": 0.06314, "sr": 0.7801, "po": 0.004, "mo": 140, "ph": 0.6, "pr": 0.36};

  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* One tape. g is the gap in ticks between where the price is heading and where it is now. News moves g; big orders
     then close it by sweeping through price levels. Small orders trade at the best price in both directions, more often
     on the side the price is heading. */
  function makeTape(seed, steps, P = PARAMS) {
    const u = rng(seed), n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(6.283185307 * u());
    const bid = new Int32Array(steps + 1), sb = new Float32Array(steps + 1), sa = new Float32Array(steps + 1);
    const vb = new Float32Array(steps + 1), va = new Float32Array(steps + 1), lo = new Int32Array(steps + 1), hi = new Int32Array(steps + 1);
    let b = PRICE0, g = 0, moved = false, zb = n(), za = n();
    const size = z => P.sz * Math.exp(P.ss * z), vol = () => P.vm * Math.exp(P.vs * n());
    const keep = 1 - P.sr, kick = P.sv;
    bid[0] = b; sb[0] = size(zb); sa[0] = size(za); lo[0] = 1e9; hi[0] = -1;
    for (let i = 1; i <= steps; i++) {
      lo[i] = 1e9; hi[i] = -1;
      if (u() < P.pj) g += (u() < 0.5 ? -1 : 1) * P.jm * Math.exp(P.js * n() - P.js * P.js / 2);
      let down = g < 0, big = Math.abs(g) >= 1;
      if (u() < P.l0 + (big && down ? P.l1 : 0)) { vb[i] = Math.min(vol(), sb[i - 1] * 0.95); lo[i] = b; }
      if (u() < P.l0 + (big && !down ? P.l1 : 0)) { va[i] = Math.min(vol(), sa[i - 1] * 0.95); hi[i] = b + 1; }
      const over = u() < P.po;                                      // a big order with no news behind it: moves the price, then it comes back
      if (over) down = u() < 0.5;
      zb = zb * keep + kick * n(); za = za * keep + kick * n();
      if (over || (big && u() < (moved ? P.ph : P.pm))) {
        const k = Math.max(1, Math.round(over ? -P.mo * Math.log(1 - u()) : Math.abs(g) * Math.min(1, P.fr * 2 * u())));
        const back = over ? k * (1 - P.pr) : k;                      // the part that later reverses, or was already owed
        if (down) { lo[i] = b - k; b -= k; g += back; } else { hi[i] = b + 1 + k; b += k; g -= back; }
        zb = n(); za = n(); moved = true;
      } else moved = false;
      bid[i] = b; sb[i] = size(zb); sa[i] = size(za);
    }
    return { bid, sb, sa, vb, va, lo, hi, steps };
  }

  const mid = (T, i) => (T.bid[i] + 0.5) * TICK;

  /* set: half = ticks behind the best price (0 = at it), delay in steps, queue = share of the displayed queue ahead. */
  class Maker {
    constructor(T, set) { this.T = T; this.set = set; this.i = 0; this.q = 0; this.cash = 0; this.b = null; this.a = null; this.fills = []; }
    place(side, live, want, r) {
      if (live && live.p === want) return live;
      const T = this.T, best = side > 0 ? T.bid[r] : T.bid[r] + 1, opp = side > 0 ? best + 1 : best - 1;
      if ((want - opp) * side >= 0) return null;                    // would trade at once: refused
      if (side * this.q >= LIMIT) return null;                      // position limit, ten orders each way
      const Q = want === best ? this.set.queue * (side > 0 ? T.sb[r] : T.sa[r]) : (want - best) * side > 0 ? 0 : Infinity;
      return { p: want, Q, left: 1 };
    }
    order(side, o, i) {
      const T = this.T, r = i - 1, swept = side > 0 ? T.lo[i] < o.p : T.hi[i] > o.p;
      const best0 = side > 0 ? T.bid[r] : T.bid[r] + 1, best1 = side > 0 ? T.bid[i] : T.bid[i] + 1;
      const S0 = side > 0 ? T.sb[r] : T.sa[r], S1 = side > 0 ? T.sb[i] : T.sa[i];
      const V = o.p === best0 ? (side > 0 ? T.vb[i] : T.va[i]) : 0;
      let x = 0, how = '';
      if (swept) { x = o.left; how = 'sweep'; }
      else {
        if (V > 0) { o.Q -= V; if (o.Q < 0) { x = Math.min(o.left, -o.Q / LOT); o.Q = 0; how = 'queue'; } }
        if (o.p === best1) {
          if (best0 === best1 && o.Q < Infinity) { const C = Math.max(0, S0 - S1 - V), lvl = S0 - V; if (C > 0) o.Q -= C * (lvl > 0 ? Math.min(1, o.Q / lvl) : 1); }
          o.Q = Math.max(0, Math.min(o.Q, S1));
        }
      }
      if (x > 0) {
        o.left -= x; this.q += side * x; this.cash -= side * x * LOT * o.p * TICK;
        this.fills.push({ i, side, p: o.p, x: x * LOT, how, m: mid(T, r) });
      }
      return o.left > 1e-9 ? o : null;
    }
    step() {
      const T = this.T, i = ++this.i, r = i - 1, seen = r - this.set.delay;
      if (seen >= 0) {
        this.b = this.place(1, this.b, T.bid[seen] - this.set.half, r);
        this.a = this.place(-1, this.a, T.bid[seen] + 1 + this.set.half, r);
      }
      const n = this.fills.length;
      if (this.b) this.b = this.order(1, this.b, i);
      if (this.a) this.a = this.order(-1, this.a, i);
      return this.fills.length - n;
    }
    /* Splits profit so far into parts that add up exactly to the total. */
    parts(fee) {
      const T = this.T, now = this.i, end = mid(T, now);
      const o = { spread: 0, fee: 0, queue: 0, sweep: 0, later: 0, total: 0, nq: 0, ns: 0, btc: 0, bq: 0 };
      for (const f of this.fills) {
        const m60 = mid(T, Math.min(now, f.i + MIN60)), px = f.p * TICK;
        o.spread += f.side * (f.m - px) * f.x;
        o.fee -= fee * 1e-4 * px * f.x;
        o[f.how] += f.side * (m60 - f.m) * f.x;
        o.later += f.side * (end - m60) * f.x;
        o.btc += f.x; if (f.how === 'queue') { o.nq++; o.bq += f.x; } else o.ns++;
      }
      o.total = o.spread + o.fee + o.queue + o.sweep + o.later;
      return o;
    }
  }
  function play(T, set) { const m = new Maker(T, set); while (m.i < T.steps) m.step(); return m; }
  const api = { TICK, LOT, LIMIT, PARAMS, makeTape, Maker, play, mid, rng };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);
