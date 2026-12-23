// THE CRASH ROOM, JANUARY 2021: the sums and the words. Nothing here draws. Money is in millions of pounds, prices are in dollars of 2021.
//
// One idea behind all of it. You SELL a share you have borrowed at p, and must buy it back one day. If the price rises by a fraction r you lose r for each 1 sold.
//   Let w = (value you are short) / (your own money). After the rise you are short w(1 + r) out of a pot of (1 - wr), so
//       w' = w(1 + r) / (1 - wr)
//   A losing short GROWS, and there is no highest price, so there is no most that you can lose. A PUT is the other way to be against a price:
//   you pay once, it gives you the right to sell at today's price, and the most you can lose is what you paid.
// The daily prices are real (see FACTS). Your pot, your broker, the price of a put and the guess of what the shop is worth are made up, each by a rule the player is shown.
import { random, shuffle } from './crash-rules.js';
export { random, shuffle };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mean = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);

/** Real days: open, high, low, close, and millions of shares traded (null: not in our facts). 12 February: only the close is known. */
export const DAYS = [
  ['2021-01-04', 19.00, 19.10, 17.15, 17.25, 10.0], ['2021-01-05', 17.35, 18.08, 17.23, 17.37, 5.0], ['2021-01-06', 17.34, 18.98, 17.33, 18.36, 6.1], ['2021-01-07', 18.47, 19.45, 18.02, 18.08, 6.1], ['2021-01-08', 18.18, 18.30, 17.08, 17.69, 6.5],
  ['2021-01-11', 19.41, 20.65, 19.01, 19.94, 14.9], ['2021-01-12', 19.96, 20.40, 19.32, 19.95, 7.1], ['2021-01-13', 20.42, 38.65, 20.03, 31.40, 144.5], ['2021-01-14', 38.09, 43.06, 33.05, 39.91, 93.7], ['2021-01-15', 38.49, 40.75, 34.01, 35.50, 46.9],
  ['2021-01-19', 41.55, 45.52, 36.64, 39.36, 74.7], ['2021-01-20', 37.37, 41.19, 36.06, 39.12, 33.5], ['2021-01-21', 39.23, 44.75, 37.00, 43.03, 56.2], ['2021-01-22', 42.59, 76.76, 42.32, 65.01, 197.2],
  ['2021-01-25', 96.73, 159.18, 61.13, 76.79, 177.9], ['2021-01-26', 88.56, 150.00, 80.20, 147.98, 178.6], ['2021-01-27', 354.83, 380.00, 249.00, 347.51, 93.4], ['2021-01-28', 265.00, 483.00, 112.25, 193.60, 58.8], ['2021-01-29', 379.71, 413.98, 250.00, 325.00, 50.6],
  ['2021-02-01', 316.56, 322.00, 212.00, 225.00, 37.4], ['2021-02-02', 140.76, 158.00, 74.22, 90.00, 78.2], ['2021-02-03', 112.01, 113.40, 85.25, 92.41, 42.7], ['2021-02-04', 91.19, 91.50, 53.33, 53.50, 62.4], ['2021-02-05', 54.04, 95.00, 51.09, 63.77, 81.3],
  ['2021-02-08', 72.41, 72.66, 58.02, 60.00, null], ['2021-02-12', 52.40, 52.40, 52.40, 52.40, null], ['2021-02-19', 41.28, 43.89, 38.50, 40.59, null],
].map(([on, o, h, l, c, v], i) => ({ i, on, o, h, l, c, v, day: `${+on.slice(8)} ${on[6] === '1' ? 'JAN' : 'FEB'}` }));
/** The eight dates on which you choose, at the close. The last one is only the end. trading: days the market is open from here to the next date. */
export const DATES = [['JAN4', 0, 6], ['JAN12', 6, 1], ['JAN13', 7, 5], ['JAN21', 12, 3], ['JAN26', 15, 1], ['JAN27', 16, 2], ['JAN29', 18, 2], ['FEB2', 20, 12], ['FEB19', 26, 0]].map(([id, d, trading]) => ({ id, d, trading, on: DAYS[d].on, day: DAYS[d].day }));
export const CALLS = DATES.length - 1, LAST = CALLS;
const between = i => Math.round((Date.parse(DATES[i + 1].on) - Date.parse(DATES[i].on)) / 864e5);

export const POT = 10, GONE = 2;                    // your investors' money, and the point where they take it away
export const WORTH = 10;                            // what your desk thinks one share is worth, in dollars: a guess, and it is made up
export const STEPS = [0, .02, .05, .10, .15, .20, .30, .50], LINES = [.02, .05, .10, .20, .50]; // the two dials: share of your money
export const FEE = .25;                             // a year, on what you are short (real, about)
export const SAFE = .20, LOW = 50, HIGH = 100, SMALL = .055, MORE = .095, WILD = .5; // Vega's numbers
export const CROWD = 1.23;                          // shares short for each share that can be traded: 122.97% in January 2021
/** The crowd, as the facts give it, and out of what: 109% of ALL shares (31 December), 123% of the float (January), 113% of the float (29 January). Two bottoms: never mixed. */
export const crowdAt = i => (i < 3 ? 'SHORT 109% OF ALL' : i < 6 ? 'SHORT 123% OF FLOAT' : 'SHORT 113% OF FLOAT');
export const IDLE = 4;                              // this many dates running with nothing on, and your investors leave
export const WORSE = 1.05, GRACE = .9;              // the broker buys back 5% dearer; and how long after your line you have, in seconds of the run
/** The broker rings when what you are short is more than this share of your own money: 100%, and 50% from 26 January. You may start at half of that, or less. */
export const limit = i => (i >= 4 ? .5 : 1);
export const mostShort = i => (i >= 4 ? .20 : .50);

// ---------- the sums
/** Short w of your money and the price goes up by the fraction r: what share of your (smaller) money you are short now. Infinity: it is all gone. */
export const after = (w, r) => (w * r >= 1 - 1e-12 ? Infinity : w * (1 + r) / (1 - w * r));
/** Short w of your money at the price p: the price at which you are short L of what you have left, and the broker rings. From w x / p = L (1 - w (x / p - 1)). */
export const ringPrice = (w, L, p) => p * L * (1 + w) / (w * (1 + L));
/** A bad day for her test: the price doubles, or one and a half times the worst day so far if that is more. */
export const badDay = worst => Math.max(1, worst * 1.5);
/** How wild the option sellers think it is: 100% a year, plus four times the biggest close to close move of the last three days, at most 600%. MADE UP. */
export const wildness = big => clamp(1 + 4 * big, 1, 6);
/** The price of a put at today's price, as a share of that price: 0.4 x vol x the square root of the time in years. */
export const putCost = (vol, trading) => .4 * vol * Math.sqrt(trading / 252);
/** What one put, struck at K, pays at the price p, as a share of K. */
export const putPays = (K, p) => Math.max(0, K - p) / K;

// ---------- one winter: a list of days, cut at the eight dates
export const real = () => DAYS;
const move = (a, k) => a[k].c / a[k - 1].c - 1;
/** Another January: the real days (each as open, high, low and close against the close before) in blocks of two neighbours, in another order.
 *  keepDrift false takes the average move out, so on average the price goes nowhere and what is left is luck. */
export function shuffled(seed, keepDrift = false) {
  const r = random(Math.imul(seed, 2654435761) + 21), N = DAYS.length - 1, avg = keepDrift ? 0 : Math.log(DAYS[N].c / DAYS[0].c) / N, out = [{ ...DAYS[0] }], k = Math.exp(-avg);
  while (out.length < DAYS.length) { const s = 1 + Math.floor(r() * N); for (const j of [s, s % N + 1]) if (out.length < DAYS.length) { const p = out.at(-1).c, q = DAYS[j - 1].c, d = DAYS[j], i = out.length, f = v => Math.max(1, Math.round(v / q * p * k * 100) / 100); out.push({ i, on: DAYS[i].on, day: DAYS[i].day, o: f(d.o), h: f(d.h), l: f(d.l), c: f(d.c), v: null }); } }
  return out;
}
/** An invented January worth playing: low when you start, over $100 on two dates or more while you can still choose, and one day over 50% before that. */
export function invented(seed) {
  for (let k = 0; k < 6000; k++) { const a = shuffled(seed % 100000 + k * 13 + 1, true), at = i => a[DATES[i].d].c, hi = [3, 4, 5, 6, 7].filter(i => at(i) > HIGH + 2).length, lo = [1, 2, 3].filter(i => at(i) < LOW - 2).length;
    if (hi >= 2 && lo >= 2 && Math.max(...a.map(d => d.h)) < 900 && Math.min(...a.map(d => d.l)) > 8 && [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].some(j => move(a, j) > WILD)) return a; }
  return DAYS.map(d => ({ ...d }));
}

// ---------- the run: from one date to the next, live
/** The way from date i to the next as points in time. Within a day: open, then the low and the high (low first on a day that ends higher; that order is MADE UP), then the close.
 *  Between two days the market is SHUT: the price stands still, nobody can trade, and the next real price is the open. */
export function runOf(days, i) {
  const a = DATES[i].d, b = DATES[i + 1].d, n = b - a, NIGHT = .4, each = Math.max(1.25, 5.6 / n), pts = [{ t: 0, p: days[a].c, d: a, shut: true }]; let t = 0;
  for (let j = a + 1; j <= b; j++) { const d = days[j]; t += NIGHT; pts.push({ t, p: d.o, d: j, jump: true }); const way = d.c >= d.o ? [d.l, d.h, d.c] : [d.h, d.l, d.c], from = [d.o, ...way], dist = way.map((v, k) => .12 + Math.abs(Math.log(v / from[k]))), sum = dist.reduce((x, y) => x + y, 0);
    way.forEach((v, k) => { t += each * dist[k] / sum; pts.push({ t, p: v, d: j }); }); pts.at(-1).shut = j < b; }
  return { pts, T: t, from: days[a].c, to: days[b].c };
}
const find = (R, t) => { let k = 0; while (k < R.pts.length - 1 && R.pts[k + 1].t <= t + 1e-9) k++; return k; };
export function priceAt(R, t) { const k = find(R, t), a = R.pts[k], b = R.pts[k + 1]; if (!b || b.jump) return a.p; return a.p + (b.p - a.p) * clamp((t - a.t) / Math.max(1e-6, b.t - a.t), 0, 1); }
export const shutAt = (R, t) => { const k = find(R, t); return !!(R.pts[k].shut && R.pts[k + 1]); };
export const dayAt = (R, t) => R.pts[find(R, t)].d;
/** The first moment the price is at p or higher (never at t = 0). A jump over p gives the time of the jump: you get the real price there, not p. */
export function firstOver(R, p) { for (let k = 1; k < R.pts.length; k++) { const a = R.pts[k - 1], b = R.pts[k]; if (b.jump) { if (b.p >= p) return b.t; continue; } if (b.p >= p && a.p < p) return a.t + (b.t - a.t) * (p - a.p) / (b.p - a.p); if (a.p >= p && k > 1) return a.t; } return null; }

// ---------- the pot
/** Play it. choose({ tool: 'short' | 'put', pct, line }), or choose({ leave: true, line }) or choose(null) to leave what you have; then run(off), off = the second you pressed SPACE, or null. */
export function createPot({ days = real(), first = true } = {}) {
  const S = { days, first, i: 0, own: POT, tool: null, units: 0, entry: 0, paid: 0, strike: 0, worst: 0, calls: [], runs: [], fell: null, left: null, idle: 0, fees: 0, log: [{ i: 0, own: POT }] };
  S.price = () => days[DATES[S.i].d].c; S.short = () => S.units * S.price(); S.w = () => S.short() / S.own; S.bad = () => badDay(S.worst);
  S.big = () => { const d = DATES[S.i].d; let m = 0; for (let j = Math.max(1, d - 2); j <= d; j++) m = Math.max(m, Math.abs(move(days, j))); return m; };
  S.vol = () => wildness(S.big()); S.put = () => putCost(S.vol(), DATES[S.i].trading); S.wild = () => S.worst >= WILD;
  /** What a bad day would take, as a share of your money. */
  S.costs = (tool, pct) => (tool === 'put' ? pct : pct * S.bad());
  S.choose = c => {
    const p = S.price(), had = S.units, was = S.w(), m = { i: S.i, asked: c, price: p, was }; let adding = false;
    if (c && !c.leave) { const pct = c.tool === 'put' ? c.pct : Math.min(c.pct, mostShort(S.i)); S.units = 0; S.tool = null; S.paid = 0;
      if (pct > 0 && c.tool === 'put') { S.tool = 'put'; S.paid = pct * S.own; S.strike = p; S.f = S.put(); }
      else if (pct > 0) { S.tool = 'short'; S.units = pct * S.own / p; adding = had > 0 && S.units > had * 1.02 && p > S.entry * 1.02; S.entry = had > 0 && S.units > had ? (S.entry * had + p * (S.units - had)) / S.units : had > 0 ? S.entry : p; } }
    if (!S.tool) S.entry = 0; m.tool = S.tool; m.pct = S.tool === 'put' ? S.paid / S.own : S.w(); m.line = S.tool === 'short' ? (c?.line ?? S.line ?? .1) : null; S.line = m.line ?? S.line;
    Object.assign(m, judge({ i: S.i, tool: S.tool, pct: m.pct, price: p, worst: S.worst, adding, first })); S.idle = S.tool ? 0 : S.idle + 1; m.idle = S.idle; if (S.idle >= IDLE) S.left = S.i; S.calls.push(m);
    return m;
  };
  /** Your money at the price q while a run is on (before the fee). */
  S.at = q => (S.tool === 'short' ? S.own - S.units * (q - S.price()) : S.tool === 'put' ? S.own - S.paid + S.paid / S.f * putPays(S.strike, q) : S.own);
  S.wAt = q => { const o = S.at(q); return o <= 0 ? Infinity : S.units * q / o; };
  /** The prices that matter on this run: your line, and the broker's. Solved from own - n(q - p) = own(1 - line), and from n q = limit x (own - n(q - p)). */
  S.levels = () => { if (S.tool !== 'short') return { line: null, ring: null }; const p = S.price(), n = S.units, L = S.runLimit(); return { line: p + S.own * S.line / n, ring: L * (S.own + n * p) / (n * (1 + L)) }; };
  S.runLimit = () => limit(S.i);
  S.start = () => { const R = runOf(days, S.i), v = S.levels(); R.line = v.line; R.ring = v.ring; R.lineAt = v.line === null ? null : firstOver(R, v.line); R.ringAt = v.ring === null ? null : firstOver(R, v.ring); return R; };
  S.run = (off = null) => {
    const R = S.start(), own0 = S.own, tool = S.tool, p0 = S.price(), w0 = S.w(), e = { i: S.i, from: p0, to: R.to, own0, tool, w0, off: null, at: R.to, ring: null, fee: 0, line: S.tool === 'short' ? S.line : null, lineAt: R.lineAt, kept: null, early: false, paid: S.paid, big: 0 };
    const ringT = R.ringAt; if (off !== null) { off = clamp(off, 0, R.T); if (shutAt(R, off)) { const k = R.pts.findIndex(q => q.t > off && q.jump); off = R.pts[k].t; } }
    if (tool === 'short') { e.fee = S.units * p0 * FEE * between(S.i) / 365; const forced = ringT !== null && (off === null || off > ringT + 1e-9);
      if (forced) { e.at = priceAt(R, ringT); e.ring = { t: ringT, p: e.at, paid: e.at * WORSE, w: S.wAt(e.at), gap: R.pts.some(q => q.jump && Math.abs(q.t - ringT) < 1e-9) }; S.own = S.own - S.units * (e.ring.paid - p0) - e.fee; e.kept = false; e.off = ringT; S.units = 0; }
      else if (off !== null) { e.off = off; e.at = priceAt(R, off); S.own = S.at(e.at) - e.fee; S.units = 0; const late = R.lineAt !== null && off >= R.lineAt - 1e-9; e.kept = late ? off - R.lineAt <= GRACE + 1e-9 : e.at < p0; e.early = !late && !e.kept; }
      else { S.own = S.at(R.to) - e.fee; e.kept = R.lineAt === null; }
      S.fees += e.fee; if (!S.units) { S.tool = null; S.entry = 0; } }
    else if (tool === 'put') { e.off = off; if (off !== null) e.at = priceAt(R, off); S.own = S.at(e.at); e.pays = S.own - own0 + S.paid; e.best = S.paid / S.f * putPays(S.strike, Math.min(...R.pts.map(q => q.p))); e.kept = off === null || S.own >= own0; e.early = !e.kept; S.tool = null; S.paid = 0; }
    e.gap = e.lineAt !== null && R.pts.some(q => q.jump && Math.abs(q.t - e.lineAt) < 1e-9 && q.p > R.line * 1.03);
    for (let j = DATES[S.i].d + 1; j <= DATES[S.i + 1].d; j++) { const r = move(days, j); S.worst = Math.max(S.worst, r); if (Math.abs(r) > Math.abs(e.big)) e.big = r; }
    S.i++; if (S.own <= GONE) { S.own = Math.max(0, S.own); S.fell = S.i; S.units = 0; S.tool = null; } e.own1 = S.own; e.change = S.own - own0; e.w1 = S.units ? S.w() : 0; S.runs.push(e); S.log.push({ i: S.i, own: S.own }); return e;
  };
  S.keep = () => S.calls.map((c, k) => ({ c: c.asked, off: S.runs[k] ? S.runs[k].ring ? null : S.runs[k].off : null, ran: !!S.runs[k] }));
  return S;
}
/** Bring a kept place back: the same choices, the same moments. */
export function replay(kept, days = real(), first = true) { const S = createPot({ days, first }); for (const k of kept) { if (S.fell || S.left || S.i >= LAST) break; S.choose(k.c); if (S.left) break; if (k.ran) S.run(k.off); } return S; }
/** The same choices in n other Januaries. There, you let go a third of a second after your line, every time. */
export function others(calls, n = 200) { const ends = Array.from({ length: n }, (_, k) => { const S = createPot({ days: shuffled(k + 1), first: false }); for (let i = 0; i < LAST && !S.fell && !S.left; i++) { S.choose(calls[i] ?? null); if (S.left) break; const R = S.start(); S.run(R.lineAt === null ? null : Math.min(R.T, R.lineAt + .3)); } return S.fell ? 0 : S.own; }).sort((a, b) => a - b); return { ends, fell: ends.filter(v => !v).length, up: ends.filter(v => v >= POT).length, middle: ends[n >> 1] }; }

/** The desk beside yours, made up: short 10% of its money from 21 January, with an order to get off at $200. The first real price over 200 was 354.83. */
export const NEXT = { from: 12, pct: .1, stop: 200 };
export function nextDesk(days = real()) { const p = days[NEXT.from].c, k = days.findIndex((d, i) => i > NEXT.from && d.h >= NEXT.stop), got = Math.max(NEXT.stop, days[k].o), lost = q => NEXT.pct * (q / p - 1); return { p, day: days[k], got, hoped: lost(NEXT.stop), lost: lost(got), own: POT * (1 - lost(got)) }; }

// ---------- marks
/** Everything here could be known that evening. test: a bad day takes under 20%. tool: shares while it is calm; once a day has jumped by half with more shares short than can be traded, the put.
 *  size: a bad day costs 2% to 5% while the price is under $50, 10% to 20% over $100, up to 10% between. Adding to a losing short: no marks. */
export function judge({ i, tool, pct, price, worst, adding = false, first = true }) {
  const cost = !tool ? 0 : tool === 'put' ? pct : pct * badDay(worst), wild = worst >= WILD && CROWD > 1, zone = price < LOW ? 'low' : price > HIGH ? 'high' : 'mid', E = 1e-6;
  const test = !tool ? .5 : cost <= SAFE + E ? 1 : cost <= .305 ? .5 : 0, right = !tool ? .5 : wild ? (tool === 'put' ? 1 : 0) : tool === 'short' ? 1 : .5;
  const size = adding ? 0 : zone === 'low' ? (!tool ? .5 : cost <= SMALL ? 1 : cost <= .155 ? .35 : 0) : zone === 'high' ? (!tool ? .2 : cost >= MORE && cost <= SAFE + E ? 1 : cost >= .045 && cost < MORE ? .35 : cost < .045 ? .2 : 0) : !tool ? .5 : cost <= .105 ? 1 : cost <= SAFE + E ? .5 : 0;
  return { cost, bad: badDay(worst), wild, zone, test, right, size, adding, marked: i >= 1, tooled: i >= (first ? 2 : 1), sized: i >= (first ? 3 : 1) };
}
/** craft, 0 to 1: HER TEST 15%, THE TOOL 15%, HER SIZES 35%, YOUR LINE 20%, SUMS AND THE OTHER CHAIR 15%. Any of the first four under half holds you at 61%, and never keeping a line at 44%. Money is kept apart. */
export function result(S, sums = []) {
  const m = S.calls, test = mean(m.filter(c => c.marked).map(c => c.test)), tool = mean(m.filter(c => c.tooled).map(c => c.right)), of = z => m.filter(c => c.sized && c.zone === z).map(c => c.size), low = of('low'), high = of('high'), mid = of('mid');
  const parts = [low, high].filter(l => l.length).map(mean), size = parts.length ? mean([...parts, ...(mid.length ? [mean(mid)] : [])]) : 0, weak = parts.length ? Math.min(...parts) : 0;
  const lines = S.runs.filter(r => r.i && r.kept !== null).map(r => (r.kept ? (r.line === null || r.line <= .1 + 1e-9 ? 1 : r.line <= .2 + 1e-9 ? .5 : .25) : 0)), line = lines.length ? mean(lines) : .5, ok = mean(sums.map(Number));
  let craft = test * .15 + tool * .15 + size * .35 + line * .2 + ok * .15; const held = Math.min(test, tool, weak, line) < .5; if (held) craft = Math.min(craft, .61); const wild = lines.length >= 3 && line < .3; if (S.fell || S.left || wild) craft = Math.min(craft, .44);
  return { craft, grade: craft >= .94 ? 'A' : craft >= .78 ? 'B' : craft >= .62 ? 'C' : craft >= .45 ? 'D' : 'E', test, tool, size, line, sums: ok, held, never: wild, own: S.fell ? 0 : S.own, gain: (S.fell ? 0 : S.own) / POT - 1, fell: S.fell, left: S.left, rings: S.runs.filter(r => r.ring).length, kept: S.runs.filter(r => r.i && r.kept).length, lines: lines.length };
}
export const pay = r => ({ xp: r.left ? 10 : r.fell ? 25 : Math.round(40 + 60 * clamp((r.craft - .3) / .6, 0, 1)), won: !r.fell && !r.left && r.craft >= .62, skill: { bets: r.craft, options: r.tool, mental: r.sums }, best: { crash21: Math.round(r.craft * 100) } });

// ---------- part 1: ten tickets. Lend four, the short seller sells them, and whoever buys them owns them, and may lend them too
export const LOT = 4;
export function createTable() { const T = { hold: [10, 0, 0, 0], owed: 0, turns: [], able: k => T.hold[k] >= LOT, done: () => T.owed > 10, interest: () => T.owed / 10, lend(k) { if (!T.able(k) || T.done()) return null; const to = T.turns.length + 1; T.hold[k] -= LOT; T.hold[to] += LOT; T.owed += LOT; T.turns.push([k, to]); return to; } }; return T; }

// ---------- part 3: the other chair. Dollars, millions. All of this broker is made up; the rule is a simple picture of the real one
export const CHAIR = { cash: 40, rate: .5, bought: 100, sold: 20, buys: 60, sells: 25 };
/** The deposit: half of what your customers have bought and not yet paid for, less what they have sold. Never below nothing. */
export const deposit = (bought, sold, rate = CHAIR.rate) => Math.max(0, bought - sold) * rate;
export const DOORS = [
  { id: 'all', name: 'LET IT ALL THROUGH', b: 1, s: 1, mark: 0, why: 'More buying in the pile, so a bigger deposit. You cannot pay it by ten. Then nobody trades.' },
  { id: 'sells', name: 'STOP THE SELLING', b: 1, s: 0, mark: 0, why: 'The worst of all. A sale makes the pile smaller. Stop the sales and only the buying is left.' },
  { id: 'cash', name: 'ASK FOR ALL THE CASH FIRST', b: .5, s: 1, mark: 0, why: 'Say half the buyers give up. It helps. It is still more than you have.' },
  { id: 'both', name: 'STOP BOTH', b: 0, s: 0, mark: .5, why: 'You can pay, just. But nobody can get out, and that is worse than not getting in.' },
  { id: 'buys', name: 'STOP NEW BUYING ONLY', b: 0, s: 1, mark: 1, why: 'You can pay, and people can still get out. Those who want in cannot. They are furious.' },
].map(d => ({ ...d, need: deposit(CHAIR.bought + CHAIR.buys * d.b, CHAIR.sold + CHAIR.sells * d.s) }));
export const WORDS = [
  { text: 'We stopped it. Our deposit grew past the money we had.', ok: true, why: 'True, and it owns up. Some brokers gave this reason. Others gave different ones.' },
  { text: 'The clearing house ordered us to stop.', why: 'No. The SEC staff say these were the brokers\' own decisions, not directed by the clearing house.' },
  { text: 'The government shut the market in it.', why: 'No. It went on trading that day. Some brokers stopped their own customers buying.' },
];

// ---------- the sums
export function crowdSum(n = 123) { const v = n / 100; return { id: 'crowd', head: 'THE CROWD AND THE DOOR', q: `100 shares can be traded, and ${n} are short. How many times must each share be bought, on average, before every short seller is out?`, unit: 'TIMES', answer: v, lo: v - .005, hi: v + .005, shown: v.toFixed(2), why: `${n} / 100 = ${v.toFixed(2)} times each. Some must be bought twice. The last ones to leave pay whatever is asked.` }; }
export function growSum(w = 10) { const own = 100 - w, v = 2 * w / own * 100; return { id: 'grow', head: 'A LOSING SHORT GROWS', q: `You have £100 and are short £${w} of shares. The price doubles. What % of your money are you short now?`, unit: '%', answer: v, lo: v - .6, hi: v + .6, shown: `about ${Math.round(v)}`, why: `You are short £${2 * w}, and you lost £${w}, so you have £${own}. ${2 * w} / ${own} = ${Math.round(v)}%. You did nothing, and it more than doubled.` }; }
export function lossSum(a = 17.25, b = 347.51) { const v = (b - a) / a; return { id: 'loss', head: 'NO CEILING', q: `Sold short at $${a}. Bought back at $${b}. You lost how many times what you sold it for? (Roughly will do.)`, unit: 'TIMES', answer: v, lo: v * .95 - .02, hi: (v + 1) * 1.01, shown: `about ${Math.round(v)}`, why: `${b} - ${a} = ${(b - a).toFixed(2)} lost, on ${a}: about ${Math.round(v)} times. A buyer can only lose what they paid, once.` }; }
export function depositSum() { const c = CHAIR, v = deposit(c.bought, c.sold); return { id: 'deposit', head: 'THE LETTER, 5 A.M.', q: `Bought and not yet paid for: $${c.bought}M. Sold: $${c.sold}M. The clearing house wants ${c.rate * 100}% of the difference. How many $ million?`, unit: '$ MILLION', answer: v, lo: v, hi: v, shown: String(v), why: `(${c.bought} - ${c.sold}) x ${c.rate} = ${v}. You have $${c.cash} million in the bank. So you can pay it, and then there is nothing left.` }; }
/** The sum on each date. Later goes: the same idea with other numbers. */
export function sumFor(id, seed = 0) { const r = random(seed + 77); if (id === 'JAN21') return seed ? crowdSum(105 + Math.floor(r() * 40)) : null; if (id === 'JAN13') return growSum(seed ? [5, 20, 25, 30][Math.floor(r() * 4)] : 10); if (id === 'JAN27') { if (!seed) return lossSum(); const a = 10 + 5 * Math.floor(r() * 5), k = 3 + Math.floor(r() * 9); return lossSum(a, a * (k + 1)); } if (id === 'CHAIR') return depositSum(); return null; }
export const right = (s, v) => Number.isFinite(v) && v >= s.lo - 1e-9 && v <= s.hi + 1e-9;

// ---------- the script. news: real, and the letter says where it is from. say: Vega, made up
export const NEWS = {
  JAN4: ['On 31 December, more of its shares were short than there are shares: 109%.', 'S'],
  JAN12: ['Yesterday the shop, GameStop, named three new directors.', 'G'],
  JAN13: ['In one day, the accounts trading it went from 9,220 to 60,515.', 'S'],
  JAN21: ['This month, shares short reach 123% of the FLOAT: the shares that anybody can really trade.', 'S'],
  JAN26: ['Short sellers have begun to buy back. It pushes the price up, but it is a small part of all the buying.', 'S, LATER'],
  JAN29: ['Yesterday some brokers let customers sell it, but not buy it. Short sellers lost nearly $8 billion on paper today.', 'S, C'],
  FEB2: ['It closed at $325 on Friday. Tonight, Tuesday, it closed at $90.', 'Y'],
};
export const INTRO = [
  "January 2021. Nobody may come in, so I run The Pit from my kitchen, in a dressing gown. You're on mute, dear.",
  "The balloon is one share of GameStop, a shop that sells video games. Its height is the price. Buyers pump it up.",
  "On the ropes: SHORT SELLERS. They sold shares they had only borrowed, and hope to buy them back for less. If all of them must buy at once, up it goes: a SQUEEZE.",
];
export const TABLE_DONE = 'Twelve short, out of ten, and every ticket is real. The same four were lent twice. So "over 100% short" is no proof of a fraud. It is proof of a crowd.';
export const SAY = {
  JAN4: ["Your turn. £10 million of investors' money. Our desk's guess: the shop is worth about $10 a share. We may be wrong. Shops can change.", 'So sell some short. This first one is for trying out, no marks. While it runs, SPACE buys the shares back and gets you off the rope.'],
  JAN12: ['MY TEST. Say tomorrow is a bad day, and the price DOUBLES. That must cost you under 20% of your money.', "Your BROKER lends you the shares. If you are ever short more than all your own money, they buy you out, at a worse price. They do not ask."],
  JAN13: ["Another tool: a PUT. You pay once. If the price falls below today's, it pays you the fall. If the price goes up, you lose what you paid. Not a penny more.", 'MY TOOL RULE. More shares short than can be traded, and a day that jumped by half? Then no more ropes. Use the put.'],
  JAN21: ['MY SIZES: how much of your money to pay for the put. Share price under $50: 2 to 5%. Over $100 there is more room to fall: 10 to 20%. In between: up to 10%.', 'The next desk is short too, 10% of its money. "If it hits $200, get us off," they told their broker. Remember that.'],
  JAN26: ["It went up 93% in one day. So I make my BAD DAY worse: half as much again as the wildest day so far. 1.5 x 93 = 139%.", "The brokers are nervous too. Ours now rings when you are short 50% of your money, not 100%."],
  JAN29: [],
  FEB2: ['Last choice. It runs to 19 February.'],
};
export const NEXTSAY = 'Nobody trades at night. A line cannot stop a jump.';
/** For a player who was out of it before 27 January: what they missed, before the other chair. 347.51 / 17.25 = 20.1. */
export const MISSED = 'You were out by then. The balloon went on without you: $347.51 on 27 January. That is 20 times the price on 4 January.';
export const CHAIRSAY = [
  'Now the other chair. It is 28 January, 5 in the morning, and you run a small broker. Your customers love that balloon.',
  "In 2021 a trade took two days to finish. Until then the CLEARING HOUSE promises both sides it will happen. So it wants a DEPOSIT from you, by ten.",
];
export const REAL = ['Every open, high, low, close', '109%, 123%, 113% short', 'Three new directors', '9,220 to 60,515 in one day', 'About 25% a year to borrow', 'Buying back: a small part', 'Two days to finish a trade', "The brokers' own decision"];
export const MADE = ['Vega, Cass, the balloon', 'Your £10M, the next desk', 'Worth $10: only a guess', 'What the puts cost', 'High or low first in a day', 'Your broker: 100%, then 50%', 'The small broker\'s 50%', 'The 200 other Januaries'];
export const SOURCES = ['S  SEC staff report, Equity and Options Market Structure Conditions in Early 2021, 14 October 2021.', 'D  Written testimony, House Financial Services Committee, 6 May 2021 (the clearing house).', 'C  CNBC, 29 January 2021.   G  GameStop Form 8-K, 11 January 2021.', 'Y  Yahoo Finance daily prices, in 2021 dollars. The shares split 4 for 1 in July 2022.'];
export const TELL = [
  { ask: 'WHAT WAS IT?', tab: ['WHAT', 'WAS IT'], say: 'In January 2021 the shares of GameStop, a video game shop, went from 17 dollars to 347 in under four weeks. More were short than could be traded, because one share can be lent twice.', cards: [
    { text: 'A share went from $17 to $347, with more short than could be traded.', ok: true }, { text: 'Over 100% short proves that somebody made fake shares.', why: 'A myth. The buyer of a lent share can lend it again. The SEC staff say so.' }, { text: 'The shop suddenly earned twenty times as much.', why: 'No. The SEC staff say good feeling about the shop is what kept it rising for weeks.' }] },
  { ask: 'WHAT PUSHED IT UP?', tab: ['WHAT', 'PUSHED IT'], say: 'Short sellers buying back pushed it up, but staff at the SEC, the US regulator, say that was a small part of the buying. Mostly, people simply wanted to own it.', cards: [
    { text: 'Mostly people who wanted to own it. Shorts buying back was a small part.', ok: true }, { text: 'Short sellers buying back did all of it.', why: 'A myth. They pushed it, but the SEC staff say it was a small part of all the buying.' }, { text: 'Option dealers buying shares did it: a gamma squeeze.', why: 'A myth. The SEC staff looked, and "did not find evidence" of one.' }] },
  { ask: 'WHY IS A SHORT SO DANGEROUS?', tab: ['WHY SO', 'DANGEROUS'], say: 'A buyer can only lose what they paid. A short seller has no such floor: from 17 to 347, they lose 19 times what they sold. And a losing short grows by itself.', cards: [
    { text: 'No floor. The loss grows by itself, and everyone uses the same door.', ok: true }, { text: 'It is not. You can only lose what you sold it for.', why: 'That is the buyer. From 17.25 to 347.51 a short seller loses 19 times what they sold.' }, { text: 'It wiped out every hedge fund.', why: 'A myth. Some lost a lot. The SEC staff think hedge funds broadly were not much affected.' }] },
  { ask: 'WHY STOP THE BUYING?', tab: ['WHY STOP', 'BUYING'], say: 'On 28 January some brokers stopped customers buying, but not selling. Trades took two days to finish, and brokers owe a deposit on what is not yet paid for. Some gave that reason, some gave others. The clearing house did not order it. Trades now take one day.', cards: [
    { text: "The brokers chose to. Some said the deposit on unpaid buys was too big.", ok: true }, { text: 'The clearing house ordered them to.', why: 'A myth. The SEC staff say it was the brokers\' decision, not directed by the clearing house.' }, { text: 'The government told them to.', why: 'A myth. The SEC staff say it was the brokers who decided.' }] },
];
export const answer = () => TELL.map(t => t.say);
export const pounds = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a < .0005 ? '£0' : a >= 99.95 ? `${s}£${Math.round(a)}M` : a >= .9995 ? `${s}£${a.toFixed(2)}M` : `${s}£${Math.round(a * 1000)}K`; };
export const dollars = p => `$${p >= 1000 ? p.toFixed(0) : p.toFixed(2)}`;
export const pct = v => (v === Infinity ? 'ALL' : `${v * 100 < 9.95 && Math.abs(v * 100 - Math.round(v * 100)) > .05 ? (v * 100).toFixed(1) : Math.round(v * 100)}%`);
