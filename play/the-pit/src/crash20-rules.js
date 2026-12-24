// THE CRASH ROOM, day four of five: 20 APRIL 2020, the day oil cost less than nothing. Rules, sums and words; crash20.js draws them.
// You hold 300 contracts to BUY oil, tomorrow is the last day, and you have no tank. Two jobs: the PACE (never more than one in five of the buyers
// you can see, never less than half of that) and the OFFERS (a total in dollars: turn it into a price per barrel, then compare it with what else
// you could do). The real facts, with their sources, are in OIL-FACTS.md. Marks only ask what you could know at that moment; the money is apart.
import { random, shuffle } from './crash-rules.js';
export { random, shuffle };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mean = a => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);

// ---------- the desk's numbers
export const BARRELS = 1000;                          // one contract (real)
export const HOLD = 300, HERS = 10, PAID = 10;        // your contracts; Vega's own ten, bought at $10 (made up)
export const FRIDAY = 18.27, JUNE = 25.03, SETTLE = -37.63, TUESDAY = 10.01; // real
export const PACES = [0, 1, 2, 4, 8, 16];             // contracts a second of play. One step more is twice as many
export const SHARE = 5;                               // one in five of the buyers you can see
export const FAIR = .5, TANK = 20;                    // a block may pay 50 cents less than the screen; the cousin wants $20 a barrel (made up)
export const DT = .1, GRACE = 1.2, CLEAR = .12;       // a slow finger is not a wrong idea; and nobody is marked on 12 cents

/** The most you may sell in a second when b buyers wait: one in five. */
export const most = b => b / SHARE;
export const paceOk = (p, b) => p <= most(b) + 1e-9 && p >= most(b) / 2 - 1e-9;
/** The dial that fits b buyers: the fastest one that is not over one in five. */
export const best = b => { let k = 0; PACES.forEach((p, i) => { if (p <= most(b) + 1e-9) k = i; }); return k; };
/** An offer for n contracts at a total: what is that for one barrel? */
export const each = o => o.total / (o.n * BARRELS);
/** Is it a good one? Before 1:51: at most 50 cents under the screen. Afterwards: it must cost you less than the tank. */
export const goodOffer = (o, price, tank) => (o.last ? each(o) > -tank : each(o) >= price - FAIR - 1e-9);

// ---------- the day: six stretches. Every level where two of them meet is real (see OIL-FACTS.md)
// buyers = [from second, how many wait] (made up). offers = [second, contracts, dollars under the screen] or, at the end, [second, contracts, price per barrel]
export const RUNS = [
  { id: 'start', at: 'SUNDAY 6 PM', till: 'MIDNIGHT', a: 17.73, b: 15, T: 9, buyers: [[0, 22], [3, 45], [6, 22]], offers: [], halts: [] },
  { id: 'night', at: 'MIDNIGHT', till: '8 AM', a: 15, b: 11, T: 13, buyers: [[0, 22], [4, 12], [8, 22], [10.6, 45]], offers: [[5, 10, .3]], halts: [] },
  { id: 'morning', at: '8 AM', till: 'NOON', a: 11, b: 10, T: 16, buyers: [[0, 45], [3, 90], [8, 45], [12.5, 12]], offers: [[3.5, 5, 1.4], [9.5, 10, .2]], halts: [] },
  { id: 'noon', at: 'NOON', till: '1:51 PM', a: 10, b: 1, T: 18, buyers: [[0, 22], [4.5, 12], [9.3, 45], [13, 6]], offers: [[1.2, 5, .4], [10.3, 5, 1.5]], halts: [[6.2, 7.6], [15, 16.2]], bend: .8 },
  { id: 'brink', at: '1:51 PM', till: '2:08', a: 1, b: 0, T: 14, buyers: [[0, 5]], last: true, offers: [[1.5, 2, .5], [7.5, 2, -24]], halts: [[6, 7]] },
  { id: 'under', at: '2:08 PM', till: '2:30', a: 0, b: SETTLE, T: 33, buyers: [[0, 3]], last: true, offers: [[1.5, 3, -6], [7.5, 2, -26], [14, 2, -13], [20, 1, -18], [26, 4, -34]], halts: [[6.4, 7.2], [19, 19.8]], low: -40.32 },
];
export const LAST = RUNS.length, BRINK = 4, STAY = 5; // STAY: seconds an offer waits
export const buyersAt = (R, t) => { let b = R.buyers[0][1]; for (const [s, n] of R.buyers) if (t >= s - 1e-9) b = n; return b; };
export const haltAt = (R, t) => R.halts.some(([a, b]) => t >= a - 1e-9 && t < b - 1e-9);
/** The price every tenth of a second: both ends exact, small invented steps in between, flat while trading is stopped. */
export function pathOf(R, seed) {
  const r = random(seed), n = Math.round(R.T / DT), P = []; let moving = 0; const step = Array.from({ length: n }, (_, j) => { const h = haltAt(R, j * DT) ? 0 : .3 + r() * 1.4; moving += h; return h; }); let sum = 0, w = 0;
  const wild = Math.min(.35, Math.abs(R.a - R.b) * .05); for (let j = 0; j <= n; j++) { const u = moving ? sum / moving : j / n; if (!haltAt(R, j * DT)) w = (r() - .5) * 2 * wild; P.push(R.a + (R.b - R.a) * Math.pow(u, R.bend || 1) + w * (j > 3 && j < n - 3 ? 1 : 0)); if (j < n) sum += step[j]; }
  if (R.low) { P[n - 6] = R.low; P[n - 7] = R.low + .7; P[n - 5] = R.low + .8; } P[0] = R.a; P[n] = R.b; return P;
}

/** A day that never was: other prices, other buyers, other offers, another price for the tank. It may stop anywhere under zero. */
export function invented(seed) {
  const r = random(seed + 5), pick = a => a[Math.floor(r() * a.length)], start = 14 + Math.round(r() * 60) / 4, tank = pick([10, 15, 20, 25]), end = -(6 + Math.round(r() * 34)), lv = [start, start * (.75 + r() * .3), start * (.55 + r() * .35), start * (.45 + r() * .3), 1.5, 0, end].map(v => Math.round(v * 4) / 4), out = [];
  RUNS.forEach((k, i) => { const R = { ...k, a: lv[i], b: lv[i + 1], tank, low: 0 };
    if (!k.last) { R.buyers = k.buyers.map(([s, n], j) => [s, [6, 12, 22, 45, 90][clamp([6, 12, 22, 45, 90].indexOf(n) + pick([-1, 0, 0, 1]), j ? 0 : 1, 4)]]); const good = shuffle([1, 0], seed + i); R.offers = k.offers.map(([s, n], j) => [s, pick([5, 10, 20]), k.offers.length === 1 ? pick([.3, 1.5]) : good[j] ? pick([.1, .2, .3]) : pick([1.3, 1.6, 2])]); }
    else { const ok = v => -Math.max(1, Math.round(tank * v)), no = () => -Math.round(tank * (1.25 + r() * .6)); R.offers = i === BRINK ? k.offers.map(([s, n], j) => [s, n, j ? no() : .5]) : (() => { const kinds = shuffle([1, 1, 1, 0, 0], seed + 77); return k.offers.map(([s, n], j) => [s, n, kinds[j] ? ok(.3 + r() * .5) : no()]); })(); }
    out.push(R); }); return out;
}

// ---------- the desk
/** One day. turn(+1) sells faster; take() accepts the offer on the table; start() and tick() run a stretch. */
export function createDesk({ seed = 2020, runs = RUNS, kept = null } = {}) {
  const D = { runs, i: 0, g: 0, left: HOLD, hers: HERS, log: [], live: null, moved: 0, sold: 0, got: 0, ...(kept || {}) }; const tank = runs[0].tank || TANK;
  D.tank = tank; D.pace = () => PACES[D.g]; D.over = () => D.i >= runs.length; D.mine = () => !(runs[Math.min(D.i, runs.length - 1)].last);
  D.turn = d => { const v = clamp(D.g + d, 0, PACES.length - 1); if (v === D.g) return false; D.g = v; D.moved++; return true; };
  D.keep = () => ({ i: D.i, g: D.g, left: D.left, hers: D.hers, log: D.log, moved: D.moved, sold: D.sold, got: D.got });
  D.start = () => { const R = runs[D.i], P = pathOf(R, seed * 31 + D.i * 7 + 1), L = { R, P, j: 0, t: 0, n: P.length - 1, price: P[0], buyers: buyersAt(R, 0), halt: false, offer: null, acc: 0, cash: 0, sold: 0, bad: 0, first: D.left, c: { see: 0, pace: 0, fast: 0, slow: 0, goodY: 0, good: 0, badN: 0, badO: 0 }, pts: [], seen: [], last: null }; L.now = D.g; D.live = L; return L; };
  /** Sell q contracts at p dollars a barrel. */
  const sell = (L, q, p) => { const k = L.R.last ? 'hers' : 'left', n = Math.min(q, D[k]); D[k] -= n; if (D[k] < 1e-6) D[k] = 0; L.sold += n; L.cash += n * BARRELS * p; if (!L.R.last) { D.sold += n; D.got += n * BARRELS * p; } return n; };
  const close = (L, yes) => { const o = L.offer, ok = o.good === yes; o.took = yes; o.ok = ok || o.near; const c = L.c; if (o.good || (o.near && yes)) { c.good++; c.goodY += yes ? 1 : 0; } else { c.badO++; c.badN += yes ? 0 : 1; } if (o.near && !yes && o.good) c.goodY++; if (yes) { o.n = Math.min(o.n, L.R.last ? D.hers : D.left); sell(L, o.n, o.per); } L.seen.push(o); L.last = o; L.offer = null; L.closed = L.t; };
  /** Take what is on the table. False when there is nothing. */
  D.take = () => { const L = D.live; if (!L || L.done || !L.offer) return false; close(L, true); return true; };
  /** Wave it away before it goes by itself. */
  D.wave = () => { const L = D.live; if (!L || L.done || !L.offer) return false; close(L, false); return true; };
  /** A tenth of a second. First the marks, by what is on the screen now; then the trades. */
  D.tick = () => {
    const L = D.live, { R, c } = L; if (L.done) return L; const p = D.pace(), b = L.buyers, on = !R.last && D.left > 0 && !L.halt;
    if (on) { const ok = paceOk(p, b); L.bad = ok ? 0 : L.bad + DT; c.see++; if (L.bad <= GRACE + 1e-9) c.pace++; else c[p > most(b) ? 'fast' : 'slow']++; const push = p > most(b) ? Math.min(1.5, (p / most(b) - 1) * .3) : 0; L.push = push; L.acc += Math.min(p, most(b)) * DT; while (L.acc >= 1 && D.left > 0) { L.acc -= 1; sell(L, 1, L.price - .05 - push); L.tick = (L.tick || 0) + 1; } }
    L.j++; L.t = L.j * DT; L.price = L.P[L.j]; const nb = buyersAt(R, L.t); if (nb !== L.buyers) { L.buyers = nb; L.bad = Math.min(L.bad, 0); } L.halt = haltAt(R, L.t);
    const hold = R.last ? D.hers : D.left; if (L.offer) { if (!L.halt) L.offer.left -= DT; if (!R.last) judge(L); if (L.offer.left <= 1e-9) close(L, false); }
    else { const k = R.offers.findIndex(([s], q) => q >= (L.k || 0) && L.t >= s - 1e-9); if (k >= 0 && hold > 0 && !L.halt) { L.k = k + 1; const [, n0, v] = R.offers[k], n = Math.min(n0, Math.ceil(hold)), per = R.last ? v : Math.round((L.price - v) * 10) / 10; L.offer = { n, per, total: Math.round(per * n * BARRELS), left: STAY, last: !!R.last, at: L.price, i: D.i }; judge(L); } }
    L.pts.push([L.t, L.price, R.last ? 0 : p, L.halt ? 1 : 0, nb]);
    const empty = R.last ? D.hers <= 0 : D.left <= 0; if (L.j >= L.n || (empty && !R.last && !L.offer)) { if (L.offer) close(L, false); L.done = true; L.early = L.j < L.n; if (D.i === BRINK - 1 && D.left > 0) { L.dumped = D.left; sell(L, D.left, R.b - .3); } if (D.i === LAST - 1 && D.hers > 0) { L.tanked = D.hers; sell(L, D.hers, -tank); }
      const e = { i: D.i, a: R.a, b: R.b, sold: Math.round(L.sold), cash: Math.round(L.cash), c, dumped: Math.round(L.dumped || 0), tanked: L.tanked || 0, offers: L.seen.map(o => ({ n: o.n, per: o.per, took: o.took, ok: o.ok, good: o.good, at: +o.at.toFixed(2) })), line: L.pts.filter((_, k) => k % 3 === 0).map(q => [+q[1].toFixed(2), q[2], q[3]]) }; D.log.push(e); D.e = e; D.i++; }
    return L; };
  /** While the price moves, the offer on the table can turn from bad to good. Within 12 cents nobody is marked down. */
  function judge(L) { const o = L.offer; o.good = goodOffer(o, L.price, tank); o.near = !o.last && Math.abs(o.per - (L.price - FAIR)) < CLEAR; }
  return D;
}
/** Play a whole day with a rule: who(D, L) is asked every tenth of a second. For the tests. */
export function robot(who, opt = {}) { const D = createDesk(opt); while (!D.over()) { who(D, null); const L = D.start(); while (!L.done) { who(D, L); D.tick(); } } return D; }

// ---------- marks. The first stretch is for trying out
/** PACE 34%, OFFERS 34% (half for the good ones you took, half for the bad ones you let go), EMPTY BY 1:51 12%, SUMS 20%.
 *  Pace, good ones or bad ones under half: 61% at most. Never touching the dial: 44%. */
export function result(D, sums = [], first = true) {
  const all = D.log.filter(e => !first || e.i > 0), sum = k => all.reduce((s, e) => s + e.c[k], 0), pace = clamp((sum('pace') / Math.max(1, sum('see')) - .35) / .65), // a dial nobody touches is right about a third of the time: that earns nothing
    took = sum('good') ? sum('goodY') / sum('good') : 1, let2 = sum('badO') ? sum('badN') / sum('badO') : 1, dumped = D.log.reduce((s, e) => s + e.dumped, 0), empty = clamp(1 - dumped / HOLD * 2.5), ok = mean(sums.map(Number)), offers = (took + let2) / 2;
  let craft = pace * .34 + offers * .34 + empty * .12 + ok * .2; const held = Math.min(pace, took, let2) < .5, stuck = D.moved < 3; if (held) craft = Math.min(craft, .61); if (stuck) craft = Math.min(craft, .44);
  const own = D.log.filter(e => e.i < BRINK).reduce((s, e) => s + e.cash, 0), hers = D.log.filter(e => e.i >= BRINK).reduce((s, e) => s + e.cash, 0);
  return { craft, grade: craft >= .94 ? 'A' : craft >= .78 ? 'B' : craft >= .62 ? 'C' : craft >= .45 ? 'D' : 'E', pace, offers, took, let: let2, empty, dumped, sums: ok, held, stuck, fast: sum('fast'), slow: sum('slow'), own, hers, avg: own / (HOLD * BARRELS), pnl: own - HOLD * BARRELS * D.runs[0].a, hersPnl: hers - HERS * BARRELS * PAID, tanked: D.log.reduce((s, e) => s + e.tanked, 0) };
}
export const pay = r => ({ xp: Math.round(40 + 60 * clamp((r.craft - .3) / .6, 0, 1)), won: r.craft >= .62, skill: { market: r.craft, bets: r.pace, mental: (r.sums + r.offers) / 2 }, best: { crash20: Math.round(r.craft * 100) } });
/** What Vega says about one stretch: the worst thing first, two at most. */
export function whyNot(e, tank = TANK) {
  const c = e.c, w = [], sec = v => v * DT;
  if (sec(c.fast) > .6) w.push([sec(c.fast), 'You sold more than one in five of the buyers. Then it is you who pushes the price down.']);
  if (sec(c.slow) > .6) w.push([sec(c.slow), 'Too slow while buyers were there. Waiting for a better price, with no tank, is a bet.']);
  if (e.dumped) w.push([4, `${e.dumped} contracts were left at 1:51 and went at any price.`]);
  for (const o of e.offers) if (!o.ok) { const p = price(Math.abs(o.per)); w.push([3, o.i || e.i >= BRINK ? (o.took ? `You paid ${p} a barrel. The tank costs $${tank}.` : o.per > 0 ? `He paid you ${p} a barrel, and you let him go.` : `${p} a barrel to be rid of it: less than $${tank}. That was a good one.`) : (o.took ? `${p} a barrel, with the screen at ${price(o.at)}. More than 50 cents under.` : `${p} a barrel, with the screen at ${price(o.at)}. That was fair, and you let it go.`)]); }
  return w.sort((a, b) => b[0] - a[0]).slice(0, 2).map(a => a[1]);
}

// ---------- five ways out, at noon: do you know what you will get?
export const DOORS = [
  { text: 'Sell 5 now, but not under $9.50.', yes: true, why: 'You get $9.50 or more, or you do not trade. You know your worst case.' },
  { text: 'Sell 5 at tonight\'s official closing price, whatever it is.', yes: false, why: 'It is a real order, and a common one. But you sign for a price that nobody knows yet. That night it was -$37.63.' },
  { text: 'Keep them. Oil cannot cost less than nothing.', yes: false, why: 'The exchange had warned four times that it could. "Cannot" is not a price.' },
  { text: 'Keep them until tomorrow evening. You have no tank.', yes: false, why: 'Then you must take 1,000 barrels for each, and pay whatever a tank costs. If there is one.' },
  { text: 'Sell May and buy June, both now.', yes: true, why: 'You know both prices, and May is gone. It is called rolling. But you still own oil: June fell too.' },
];
// ---------- sums
const near = (id, head, q, unit, v, e, shown, why) => ({ id, head, q, unit, answer: v, lo: v - e, hi: v + e, shown, why }), th = v => Math.round(v).toLocaleString('en-GB');
export function sumFor(id, seed = 0) {
  const r = random(seed + 41), one = a => a[Math.floor(r() * a.length)];
  if (id === 'tanks') { const a = seed ? one([20, 24.5, 31.2]) : FRIDAY, b = seed ? a + one([2.3, 4.4, 7.1]) : JUNE, v = b - a; return near('tanks', 'WHAT THE TANKS SAY', `On Friday, oil for May costs $${a.toFixed(2)}. Oil for June costs $${b.toFixed(2)}. Buy May, sell June, keep it for a month. What do you make on a barrel, before the rent?`, '$', v, .02, v.toFixed(2), `${b.toFixed(2)} - ${a.toFixed(2)} = ${v.toFixed(2)}. It looks like free money. It is a message: whoever has a tank earns it, so hardly any tank is left.`); }
  if (id === 'each') { const n = seed ? one([5, 20, 4]) : 10, p = seed ? one([12.4, 9.6, 8.5]) : 14.7, v = p; return near('each', 'PER BARREL, PLEASE', `He offers $${th(n * p * BARRELS)} for ${n} contracts. A contract is 1,000 barrels. How much is that for one barrel?`, '$', v, .06, v.toFixed(2), `Take three zeros away: ${(n * p).toFixed(0)}. Divide by ${n}: ${p.toFixed(2)}. Always in this order. Then look at the screen.`); }
  if (id === 'most') { const n = seed ? one([5, 20, 8]) : HERS, p = seed ? one([8, 12, 6]) : PAID, v = n * p * BARRELS; return near('most', 'THE MOST SHE CAN LOSE?', `She has ${n} contracts, bought at $${p} a barrel. If the price falls to zero, how many dollars does she lose?`, '$', v, .5, th(v), `${n} x 1,000 x ${p} = ${th(v)}. She calls that "the most I can lose". Remember the number.`); }
  const n = seed ? one([5, 20, 2]) : 10, p = seed ? one([12, 9, 14]) : PAID, s = seed ? one([-8, -21, -30]) : SETTLE, v = n * BARRELS * (p - s);
  return near('under', 'AND UNDER ZERO?', `${n} contracts, bought at $${p}, and the closing price is -$${Math.abs(s)}. How many dollars does that lose?`, '$', v, Math.abs(v) * .002 + .5, th(v), `From ${p} down to ${s} is ${(p - s).toFixed(s % 1 ? 2 : 0)}. Times 1,000, times ${n}: ${th(v)}. More than she paid. Zero was never the floor.`);
}
export const right = (s, v) => Number.isFinite(v) && v >= s.lo - 1e-9 && v <= s.hi + 1e-9;

// ---------- words
export const INTRO = [
  'April 2020. The planes stood still, the roads were empty, and nobody burned oil. And I, very clever, had bought some. It was so cheap.',
  'Not barrels. Promises. One contract means: in May I must take 1,000 barrels, in a small town called Cushing, in Oklahoma. I have a flat with a balcony.',
  'Nobody waits for the oil. You sell the promise before its last day, to somebody who owns a tank. The last day is Tuesday. It is Sunday evening.',
  'We have 300 contracts and no tank. First, a look at the prices. They tell you something about tanks.',
];
export const SAY = {
  start: ['The barrel on the chain is the price. The people at the back are the buyers. You see how many wait. You choose how fast you sell.', 'The rule: never more than one in five of the buyers, or you push the price down yourself. And never under half of that, or you will not finish.', 'So 45 buyers: a fifth is 9, and 8 a second is right. LEFT RIGHT is the pace. All 300 must be gone by 1:51 tomorrow. This first one is for trying out.'],
  night: ['Now it counts. Sometimes somebody shouts one price for a whole pile. SPACE takes it. If you do nothing, he goes away.', 'Turn it into a price per barrel first. Take it if it is at most 50 cents under the screen. More than that, and he thinks you are desperate.'],
  morning: ['Eight o\'clock. New York is awake, and there will not be more buyers than this. Everybody has the same last day.'],
  noon: ['After noon the buyers get fewer. When the price falls 15% within an hour, the exchange stops everything for two minutes. Use the stop. Set your pace.'],
  brink: ['Yours are gone. Good. Now I must tell you something. I kept ten. My own. I thought: at one dollar, what can still happen?', 'My cousin cleans ships. Tonight he has one empty tank. He takes my oil, and he wants $20 a barrel for it. That is our way out. Our worst case.', 'So the question is new. Not "is it a fair price?" but "is it better than the tank?" Somebody who wants less than $20 from me: SPACE.'],
  under: ['The boat is my cousin\'s. Now they do not pay for oil. You pay them to take it. Less than $20 a barrel: yes. More: no.'],
};
export const REALLY = { // what is known about each stretch: shown afterwards
  start: 'It opened on Sunday at $17.73, and was down to about $15 by midnight.',
  night: 'By eight in the morning it stood near $11.',
  morning: 'Nearly nine in ten of the day\'s 58,693 contracts traded before 2 PM. Whoever sold in the morning found buyers.',
  noon: 'Single digits just after noon, under $1 at 1:51. More than 30 two-minute stops that day.',
  brink: 'At 2:08 it touched zero. In that minute, 83 contracts changed hands at exactly nothing.',
  under: 'From $0 to -$39.55 in 20 minutes. One contract traded at -$40.32. The official close was -$37.63.',
};
export const LEFTOVER = n => `${n} of yours are still here. They go now, at whatever somebody pays. That is what "later" costs. And I must tell you something: I kept ten of my own.`;
export const ZERO = 'Zero. Everybody thought this was the floor. Listen to the boards.';
export const TAIL = ['The next evening, on the very last day, it closed at $10.01. So holding on would have worked? Look at the pages. And at what you would have needed on the way.'];
export const HELDON = 'Tuesday looks nearly as good. But on Monday at 2:29 you would have been down more than seventeen million, and somebody would have asked you for it.';
export const REAL = ['All prices at a clock time', '83 contracts at exactly $0', 'The low, -$40.32', 'The close, -$37.63', 'June at $25.03 on Friday', 'Over 30 two-minute stops', 'The four warnings', 'Tuesday\'s $10.01'];
export const MADE = ['Vega, the desk, the cousin', '300 contracts, and her ten', 'How many buyers wait', 'Every offer', 'The one in five rule', 'The 50 cents, and the $20', 'The small moves in between', 'When the stops come'];
export const SOURCES = ['C  CFTC staff, Interim Report on NYMEX WTI crude oil futures around 20 April 2020, 23 November 2020.', 'E  US Energy Information Administration, Today in Energy, 27 April 2020 (tanks, delivery, history).', 'L  Congressional Research Service, IN11354 (June contract).   N  CNBC, 25 April 2020 (clock times).', 'I  Institutional Investor (the 83 trades at zero).   The official report names no single cause.'];
export const TELL = [
  { ask: 'WHAT HAPPENED?', tab: ['WHAT', 'HAPPENED'], say: 'On 20 April 2020 the May contract for US crude oil closed at minus 37.63 dollars a barrel. Sellers paid buyers to take it. It was the day before that contract\'s last day.', cards: [
    { text: 'The May contract closed at -$37.63, a day before its end.', ok: true }, { text: 'All the oil in the world was worth less than nothing.', why: 'No. Only the May contract, at one town. Oil for June closed at $20.43 that day.' }, { text: 'It was a computer error, and the trades were cancelled.', why: 'No. The price was real, and it counted. The exchange had warned that it could happen.' }] },
  { ask: 'WHY UNDER ZERO?', tab: ['WHY', 'UNDER ZERO'], say: 'Whoever holds the contract at the end must take real barrels, in Cushing, Oklahoma. Nobody was burning oil, and the tanks were full or already rented. So holders without a tank paid to get out.', cards: [
    { text: 'Holders must take real barrels, and there was no tank to be had.', ok: true }, { text: 'Every tank in Cushing was full to the top.', why: 'Not quite. They were about 76% full. But the rest was said to be rented already.' }, { text: 'Oil goes bad after a month, so it had to go.', why: 'No. Oil keeps. It is the tank that costs money.' }] },
  { ask: 'WHO WAS TO BLAME?', tab: ['WHO WAS', 'TO BLAME'], say: 'The official report names no single cause. It shows weak demand, scarce storage, few buyers near the end, and many orders at the closing price. I would not claim more than that.', cards: [
    { text: 'The report names no single cause. I would not claim more.', ok: true }, { text: 'It is proven that one small group did it.', why: 'Some were accused, in the press and in court. The official report judges nobody.' }, { text: 'Nobody could have known that it was possible.', why: 'A myth. The exchange had warned four times that month, and let firms test for it.' }] },
  { ask: 'WHAT DO YOU LEARN?', tab: ['WHAT DO', 'YOU LEARN'], say: 'Know when a contract ends, and what you must do then. Get out while there are buyers, at a pace they can take. And never call a number a floor because it is round: many models did, and had to be changed.', cards: [
    { text: 'Leave while there are buyers. A round number is not a floor.', ok: true }, { text: 'Always wait: the next day it was back at $10.', why: 'It was. But first you had to survive a fall of $58 a barrel. Most accounts cannot.' }, { text: 'Never trade anything with an end date.', why: 'Too easy. Farmers, airlines and refiners need them. Know the date, and be gone before it.' }] },
];
export const answer = () => TELL.map(t => t.say);
export function money(v) { const a = Math.abs(Math.round(v)); return `${v < -.5 ? '-' : ''}$${a.toLocaleString('en-GB')}`; }
export const price = v => `${v < -.004 ? '-' : ''}$${Math.abs(v).toFixed(2)}`;
export const pct = v => `${Math.round(v * 100)}%`;
