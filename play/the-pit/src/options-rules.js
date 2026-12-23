// The maths behind the Options Rack. No drawing, no clock, no imports: everything can be checked in node.
// An option is written { kind: 'C' | 'P' | 'S', K, n }: call, put or the stock itself, strike K, n held (minus means sold).

/** A seeded random number generator (mulberry32): the same seed gives the same go. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), pick = (r, a) => a[Math.floor(r() * a.length)];
const cents = x => Math.round(x * 100) / 100;
export const show = x => { const s = String(cents(x)); return /\.\d$/.test(s) ? s + '0' : s; };
/** What the player typed: '7', '-2.5' or '20/36'. NaN if it is not a number yet. */
export function parse(s) {
  const m = /^(-?\d*\.?\d+)\.?(?:\/(\d*\.?\d+))?$/.exec(s); if (!m) return NaN;
  return m[2] === undefined ? +m[1] : +m[2] ? +m[1] / +m[2] : NaN;
}
/** Right to the nearest penny. */
export const right = (typed, answer) => Math.abs(typed - answer) < .0051;

// ---------- 1. the umbrella
/** What one ticket is worth on the last day, when the thing it is written on costs S. You only use it if that helps. */
export const payoff = (kind, K, S) => (kind === 'C' ? Math.max(S - K, 0) : kind === 'P' ? Math.max(K - S, 0) : S - K);
export const NAME = { C: 'CALL', P: 'PUT' };

export function makeTicket(r, level = 1) {
  const kind = level > 1 && r() < .5 ? 'P' : 'C', side = level > 4 && r() < .65 ? -1 : 1;
  const ask = level < 3 ? 'payoff' : level === 3 ? pick(r, ['profit', 'profit', 'payoff']) : pick(r, ['profit', 'even', 'even']);
  const K = level < 3 ? int(r, 4, 12) * 5 : int(r, 21, 98), prem = level < 4 ? int(r, 2, 6) : int(r, 4, 19) / 2;
  const worthless = r() < .27, gap = worthless ? -int(r, 1, 9) : int(r, 2, level < 3 ? 14 : 23);
  const S = K + (kind === 'C' ? gap : -gap), paid = payoff(kind, K, S);
  const answer = ask === 'even' ? K + (kind === 'C' ? prem : -prem) : side * (ask === 'payoff' ? paid : paid - prem);
  return { kind, side, ask, K, prem, S, answer: answer || 0 }; // || 0 turns -0 into 0
}
export function whyTicket(q) {
  const call = q.kind === 'C', a = q.side > 0 ? '' : ' That is the buyer. You sold, so flip the sign.';
  if (q.ask === 'even') return `${q.side > 0 ? 'You need' : 'The buyer needs'} ${q.prem} back, so ${call ? 'strike plus' : 'strike minus'} premium: ${q.K} ${call ? '+' : '-'} ${q.prem}.`;
  const p = payoff(q.kind, q.K, q.S);
  const use = p ? `${call ? `${q.S} - ${q.K}` : `${q.K} - ${q.S}`} = ${p}` : `${call ? 'Below' : 'Above'} the strike: tear it up, 0`;
  return use + (q.ask === 'profit' ? `, less the ${q.prem} paid.` : '.') + a;
}

// ---------- 2. shadow shapes
export const STRIKES = [80, 90, 100, 110, 120], SPOT = 100;
/** Total payoff of a set of legs. Stock is counted from today's price, so holding it starts at nothing. */
export const total = (legs, S) => legs.reduce((sum, l) => sum + l.n * payoff(l.kind, l.kind === 'S' ? SPOT : l.K, S), 0);
/**
 * Where your line first leaves the wall, read left to right, in one short line. Below 80 no call has started paying, so the slope there
 * comes from stock and puts alone. Every strike then adds (slope after) - (slope before): that is the bend. If the first slope and all
 * the bends agree, the lines are the same shape and one sits higher than the other.
 */
export function whereOff(mine, goal) {
  const at = (l, S) => (total(l, S + 5) - total(l, S)) / 5, bend = (l, K) => at(l, K) - at(l, K - 5), way = n => (Math.abs(n) < 1e-9 ? 0 : Math.sign(n)), alike = (a, b) => Math.abs(a - b) < 1e-9;
  const a = at(goal, 70), b = at(mine, 70), S = n => ['GOES DOWN', 'IS FLAT', 'GOES UP'][way(n) + 1];
  if (!alike(a, b)) return way(a) === way(b) ? `BELOW 80 YOUR SLOPE IS ${Math.abs(b) > Math.abs(a) ? 'TOO STEEP' : 'NOT STEEP ENOUGH'}` : `BELOW 80 THE WALL ${S(a)}, YOURS ${S(b)}`;
  for (const K of STRIKES) {
    const c = bend(goal, K), d = bend(mine, K); if (alike(c, d)) continue;
    if (!way(c)) return `YOURS BENDS AT ${K}. THE WALL DOES NOT`;
    return way(d) === way(c) ? `AT ${K} BEND IT ${Math.abs(d) > Math.abs(c) ? 'LESS' : 'MORE'}` : `AT ${K} THE WALL BENDS ${c > 0 ? 'UP' : 'DOWN'}. YOURS DOES NOT`;
  }
  return `RIGHT SHAPE, TOO ${total(mine, 100) > total(goal, 100) ? 'HIGH' : 'LOW'}: SWAP CALLS AND PUTS`;
}
export const count = legs => legs.reduce((n, l) => n + Math.abs(l.n), 0);
/** Two sets match if they pay the same at every price. Both lines only bend at strikes, so a fine grid past both ends proves it. */
export function same(a, b) {
  for (let S = 60; S <= 140; S += 2.5) if (Math.abs(total(a, S) - total(b, S)) > 1e-9) return false;
  return true;
}
/**
 * The fewest legs that make this line. A call and a put bend the line the same way at their strike, so at each strike
 * only calls + puts is fixed (the size of the bend). Choose the puts, and the calls follow; the slope on the far left
 * then says how much stock is needed. Try every choice of puts from -2 to 2 and keep the cheapest that matches.
 */
export function fewest(target) {
  const f = S => total(target, S), slope = (a, b) => (f(b) - f(a)) / (b - a), edge = [60, ...STRIKES, 140];
  const bend = STRIKES.map((K, i) => Math.round(slope(K, edge[i + 2]) - slope(edge[i], K))), left = Math.round(slope(60, 80));
  let best = null, size = Infinity;
  for (let code = 0; code < 5 ** 5; code++) {
    let c = code, puts = STRIKES.map(() => { const d = c % 5 - 2; c = Math.floor(c / 5); return d; });
    const stock = left + puts.reduce((a, b) => a + b, 0),
      n = Math.abs(stock) + puts.reduce((s, p, i) => s + Math.abs(p) + Math.abs(bend[i] - p), 0);
    if (n >= size) continue;
    const level = puts.reduce((s, p, i) => s + p * STRIKES[i], 0) - stock * SPOT, want = f(60) - left * 60;
    if (Math.abs(level - want) > 1e-9) continue; // right shape, wrong height
    size = n; best = [...puts.map((p, i) => ({ kind: 'P', K: STRIKES[i], n: p })),
      ...puts.map((p, i) => ({ kind: 'C', K: STRIKES[i], n: bend[i] - p })),
      { kind: 'S', K: SPOT, n: stock }].filter(l => l.n);
  }
  return best;
}
const leg = (kind, K, n = 1) => ({ kind, K, n });
/** Shapes with names. Each takes a random source and gives legs, plus the idea worth remembering. */
const NAMED = {
  'LONG CALL': [1, r => [leg('C', pick(r, STRIKES.slice(1, 4)))], 'Flat, then up from the strike.'],
  'LONG PUT': [1, r => [leg('P', pick(r, STRIKES.slice(1, 4)))], 'Pays when the price falls below the strike.'],
  'SHORT CALL': [1, r => [leg('C', pick(r, STRIKES.slice(1, 4)), -1)], 'Sold: the picture turns upside down.'],
  'SHORT PUT': [1, r => [leg('P', pick(r, STRIKES.slice(1, 4)), -1)], 'Sold: the picture turns upside down.'],
  STRADDLE: [2, r => { const K = pick(r, [90, 100, 110]); return [leg('C', K), leg('P', K)]; }, 'A V: call and put at one strike.'],
  'SHORT STRADDLE': [3, r => { const K = pick(r, [90, 100, 110]); return [leg('C', K, -1), leg('P', K, -1)]; },
    'A tent: sell the call and the put.'],
  STRANGLE: [2, r => pick(r, [[leg('P', 90), leg('C', 110)], [leg('P', 80), leg('C', 120)], [leg('P', 80), leg('C', 100)]]),
    'A V with a flat floor: the put sits lower.'],
  'CALL SPREAD': [2, r => pick(r, [[90, 100], [90, 110], [100, 120], [80, 110]]).map((K, i) => leg('C', K, i ? -1 : 1)),
    'Buy the low call, sell the high one. The gain is capped.'],
  'PUT SPREAD': [3, r => pick(r, [[110, 100], [110, 90], [100, 80], [120, 90]]).map((K, i) => leg('P', K, i ? -1 : 1)),
    'Buy the high put, sell the low one.'],
  'COVERED CALL': [3, r => [leg('S', SPOT), leg('C', pick(r, [110, 120]), -1)], 'Own the stock, sell the upside: slope up, then flat.'],
  'PROTECTIVE PUT': [3, r => [leg('S', SPOT), leg('P', pick(r, [80, 90]))], 'Stock with a floor under it.'],
  'SYNTHETIC STOCK': [3, () => [leg('S', SPOT)], 'A straight line. Long call and short put at 100 also make it.'],
  COLLAR: [4, r => [leg('S', SPOT), ...pick(r,
    [[80, 110], [90, 120], [80, 120], [90, 110]]).map((K, i) => leg(i ? 'C' : 'P', K, i ? -1 : 1))],
    'A floor and a ceiling. Same shape as a call spread, moved up or down by cash.'],
  BUTTERFLY: [4, r => { const [m, w] = pick(r, [[100, 10], [100, 20], [90, 10], [110, 10]]);
    return [leg('C', m - w), leg('C', m, -2), leg('C', m + w)]; }, 'Buy one, sell two in the middle, buy one.'],
  CONDOR: [5, r => { const s = r() < .5 ? 1 : -1; return [leg('C', 80, s), leg('C', 90, -s), leg('C', 110, -s), leg('C', 120, s)]; },
    'Two spreads back to back: a table top.'],
  'RATIO SPREAD': [5, r => (r() < .5 ? [leg('C', 100), leg('C', 110, -2)] : [leg('P', 100), leg('P', 90, -2)]),
    'One bought, two sold further out.'],
};
/** A wall to fill. Levels 1 to 4 use the named shapes; level 5 mixes in shapes nobody has named. */
export function makeShape(r, level = 1, avoid = []) {
  for (let tries = 0; ; tries++) {
    let name, legs, idea;
    if (level > 4 && r() < .5) {
      legs = Array.from({ length: int(r, 2, 3) }, () => (r() < .18 ?
        leg('S', SPOT, pick(r, [1, -1])) : leg(pick(r, ['C', 'P']), pick(r, STRIKES), pick(r, [1, 1, -1, -1, 2]))));
      name = 'NO NAME'; idea = 'Read it left to right: the slope, then every bend.';
    } else {
      const fits = Object.entries(NAMED).filter(([n, [l]]) => (l === level || l === level - 1) && (tries > 20 || !avoid.includes(n)));
      const [n, [, build, words]] = pick(r, fits); name = n; idea = words; legs = build(r);
    }
    const best = fewest(legs), high = Math.max(...[60, ...STRIKES, 140].map(S => Math.abs(total(legs, S))));
    if (!best || !best.length || best.length > 5 || high > 60 || (name === 'NO NAME' && count(best) < 2)) continue;
    return { name, legs, best, par: count(best), idea };
  }
}
export const wordsFor = legs => legs.map(l => `${l.n > 0 ? '+' : '-'}${Math.abs(l.n) > 1 ? Math.abs(l.n) : ''}${l.kind === 'S' ? 'stock' : (l.kind === 'C' ? 'C' : 'P') + l.K}`).join(' ');

// ---------- 3. parity
// Buy a call and sell a put at the same strike, and you will pay K for the stock whatever happens. So that pair must cost what the
// stock costs now, less the money you put aside today to have K on the last day: C - P = S - K / (1 + rate).
export const gapOf = q => cents((q.C - q.P) - (q.S - q.pv));
/** The trade that keeps the gap: +1 buy, -1 sell, for call, put, stock. Null when the prices agree. */
export function lockIn(q) { const g = gapOf(q); return g === 0 ? null : g > 0 ? [-1, 1, 1] : [1, -1, -1]; }
export function makeParity(r, level = 1) {
  for (;;) { const q = parityTry(r, level); if (q.C < q.S && q.P < q.pv) return q; } // else a second free trade would hide in there
}
function parityTry(r, level) {
  const step = level < 2 ? 1 : level === 2 || level === 4 ? .5 : .05, round = x => cents(Math.round(x / step) * step);
  const rate = level < 4 ? 0 : pick(r, [.02, .05, .1]), pv = level < 4 ? int(r, 4, 24) * 5 : pick(r, [40, 50, 60, 80, 100, 120, 200]),
    K = cents(pv * (1 + rate));
  const S = pv + round((r() * 2 - 1) * (level < 2 ? 8 : 12)), holds = r() < .28;
  const gap = holds ? 0 : (r() < .5 ? 1 : -1) * (level < 2 ?
    int(r, 1, 4) : round(step * int(r, 1, level === 3 || level === 5 ? 18 : 5)));
  // both options cost more than they would pay today, a call never more than the stock and a put never more than its strike today, with room for the gap to be hidden in either of them
  const time = round(2 + r() * 6), hideInCall = r() < .5, spare = Math.abs(gap);
  const C = cents(Math.max(S - pv, 0) + time + spare + (hideInCall ? gap : 0)),
    P = cents(Math.max(pv - S, 0) + time + spare - (hideInCall ? 0 : gap));
  return { C, P, S, K, rate, pv };
}
export function whyParity(q) {
  const k = q.rate ? `${show(q.K)} / ${1 + q.rate} = ${show(q.pv)} today. ` : '', g = gapOf(q);
  const sums = `C - P = ${show(q.C - q.P)}. S - ${q.rate ? show(q.pv) : 'K'} = ${show(q.S - q.pv)}. `;
  return k + sums + (!g ? 'They agree: no trade.' : g > 0 ?
    'Call side is dear: sell call, buy put, buy stock.' : 'Call side is cheap: buy call, sell put, sell stock.');
}
/** What the locked trade makes in the end, if the stock finishes at S1. Money today earns the rate. */
export function finalMoney(q, trade, S1) {
  const [c, p, s] = trade, today = -(c * q.C + p * q.P + s * q.S);
  return today * (1 + q.rate) + c * payoff('C', q.K, S1) + p * payoff('P', q.K, S1) + s * S1;
}

// ---------- 4. what's it worth
/** Every total of n dice, or every price after n coin flips, with the number of ways to get there: [[value, ways], ...]. */
export function spread(q) {
  let now = new Map([[q.game === 'dice' ? 0 : q.S0, 1]]);
  const moves = q.game === 'dice' ? [1, 2, 3, 4, 5, 6] : [q.step, -q.step];
  for (let i = 0; i < q.n; i++) {
    const next = new Map();
    for (const [v, w] of now) for (const m of moves) next.set(v + m, (next.get(v + m) || 0) + w);
    now = next;
  }
  return [...now].sort((a, b) => a[0] - b[0]);
}
/** Fair value = ways x payoff, added up, over all the ways. */
export function worth(q) {
  const all = spread(q), ways = all.reduce((s, [, w]) => s + w, 0), sum = all.reduce((s, [v, w]) => s + w * payoff(q.kind, q.K, v), 0);
  return { sum, ways, value: sum / ways };
}
export function makeWorth(r, level = 1) {
  const kind = level > 1 && r() < .45 ? 'P' : 'C', dice = level === 1 ? r() < .6 : r() < .5;
  if (dice) {
    const n = level < 3 ? 1 + (level === 2 && r() < .5) : 2, call = kind === 'C';
    const K = n === 1 ? (call ? int(r, 2, 5) : int(r, 2, 5)) : call ? int(r, level > 3 ? 6 : 8, 10) : int(r, 4, level > 3 ? 8 : 6);
    return { game: 'dice', n, kind, K, ask: 'value' };
  }
  const n = level === 1 ? 1 : level < 4 ? 2 : int(r, 2, 3), step = pick(r, [4, 5, 8, 10]), S0 = pick(r, [50, 80, 100]);
  const ask = level < 3 ? 'value' : pick(r, ['value', 'time', 'wider']);
  let K = S0 + (ask === 'wider' ? 0 : step * int(r, -1, 1) * (n > 1 ? 1 : 0));
  if (ask === 'time') K = S0 - (kind === 'C' ? 1 : -1) * step; // already pays something today
  return { game: 'coin', n, kind, K, S0, step, ask };
}
export function answerWorth(q) {
  const v = worth(q).value;
  if (q.ask === 'time') return v - payoff(q.kind, q.K, q.S0);
  if (q.ask === 'wider') return worth({ ...q, step: q.step * 2 }).value - v;
  return v;
}
export function whyWorth(q) {
  const paid = spread(q).filter(([v]) => payoff(q.kind, q.K, v)), w = worth(q);
  const sums = paid.slice(0, 5).map(([v, n]) => `${n > 1 ? n + 'x' : ''}${payoff(q.kind, q.K, v)}`).join(' + ') + (paid.length > 5 ?
    ' + ...' : '');
  const base = /[+x]/.test(sums) ? `${sums} = ${w.sum}. Over ${w.ways} ways: ${show(w.value)}.` : `Only one of ${w.ways} pays: ${w.sum} / ${w.ways} = ${show(w.value)}.`;
  if (q.ask === 'time') return `${base} It pays ${payoff(q.kind, q.K, q.S0)} today, so ${show(answerWorth(q))} is time value.`;
  if (q.ask === 'wider') return `${base} Double the step and the payoffs double: ${show(answerWorth(q))} more.`;
  return base;
}

// ---------- 5. the tightrope
/** A price tree: every step the stock goes up or down by u, a fair coin, no interest. V[i][j]: value after i steps with j ups. */
export function makeTree({ S0 = 100, u = 4, n = 5, K = 100, kind = 'C' } = {}) {
  const price = (i, j) => S0 + u * (2 * j - i), V = [];
  V[n] = Array.from({ length: n + 1 }, (_, j) => payoff(kind, K, price(n, j)));
  for (let i = n - 1; i >= 0; i--) V[i] = Array.from({ length: i + 1 }, (_, j) => (V[i + 1][j] + V[i + 1][j + 1]) / 2);
  /** Delta: how much the option moves when the stock moves by 1. The two next values give it exactly. */
  const delta = (i, j) => (V[i + 1][j + 1] - V[i + 1][j]) / (2 * u);
  return { S0, u, n, K, kind, V, price, delta };
}
export const LOT = 100;
/**
 * You sold LOT options for `premium` each. ups: did it go up, step by step. shares: what you held during each step.
 * Hedged money = premium - payoff + what the shares made. Hold exactly LOT x delta and only the mark-up is left, whatever the path.
 */
export function walk(tree, ups, shares, premium) {
  let j = 0, made = 0;
  ups.forEach((up, i) => { made += shares[i] * (up ? tree.u : -tree.u); j += up; });
  const bare = LOT * (premium - tree.V[tree.n][j]);
  return { bare, made, hedged: bare + made, end: tree.price(tree.n, j) };
}
/** Three walks: a call, a call with a strike to one side, then a put. */
export function makeWalk(r, i) {
  const kind = i === 2 ? 'P' : 'C', u = pick(r, [2, 4, 5]), K = 100 + (i === 1 ? pick(r, [-1, 1]) * u : 0);
  const tree = makeTree({ u, K, kind }), ups = Array.from({ length: tree.n }, () => +(r() < .5));
  return { tree, ups, premium: cents(tree.V[0][0] + .5) };
}


// ---------- the bags: putting put-call parity together out of four pieces
/** What each piece is worth on the last day, with every strike at K. Cash is K, put aside, and no interest. */
export const PIECES = { call: (S, K) => Math.max(S - K, 0), put: (S, K) => Math.max(K - S, 0), share: S => S, cash: (S, K) => K };
/** where: { call: 0 | 'A' | 'B', ... }. The worth of one bag when the share ends at S. */
export const bagWorth = (where, bag, S, K = 100) => Object.keys(PIECES).reduce((s, p) => s + (where[p] === bag ? PIECES[p](S, K) : 0), 0);
/** null while a piece is still out. Then the first price (of a grid past the strike both ways) where the bags pay differently, or true. */
export function bagsMatch(where, K = 100) {
  if (Object.keys(PIECES).some(p => !where[p])) return null;
  for (const S of [1.4 * K, .6 * K, K, 1.2 * K, .8 * K, 0, 3 * K]) { const a = bagWorth(where, 'A', S, K), b = bagWorth(where, 'B', S, K); if (Math.abs(a - b) > 1e-9) return { S, a, b }; }
  return true;
}

// ---------- 6. the audit: one case on one small book, seven questions, each using answers from before
/**
 * The share is at S0 and moves up or down by u, a fair coin each time, n times, no interest. The main option starts in the money by a
 * bit (off x u). We sold `size` of them, and hold `cover` of the other kind at the same strike. The seven answers:
 *   top     what one pays if every move goes its way:            n x u + off x u
 *   floor   the least it can cost today: what it pays used now:  off x u   (else buy it, use it, keep the difference)
 *   fair    ways x payoff over all the ways (the first answer is one of the payoffs)
 *   twin    the other kind at the same strike, by parity C - P = S - K, from the fair price
 *   hedge   shares against `size` sold: size x (up value - down value) / 2u
 *   line    which line of the book is wrong. Lines 1 to 3 are an answer from the sheet times a size, line 4 is the hedge
 *   repair  what that line should say
 */
export const SLIP = {
  main: 'priced it as if used today, and forgot the time value',
  twin: 'gave both options the same price',
  floor: 'used the best end, not the price today',
  hedge: 'hedged with a delta of a half, whatever the strike',
};
export function makeCase(r, level = 1) {
  const l = Math.max(1, Math.min(5, Math.round(level))), n = l > 4 ? 3 : 2, u = pick(r, l < 3 ? [4, 8] : [4, 8, 12]), S0 = l < 3 ? 100 : pick(r, [80, 90, 120, 150]);
  const kind = l > 2 && r() < .5 ? 'P' : 'C', other = kind === 'C' ? 'P' : 'C', sg = kind === 'C' ? 1 : -1, off = pick(r, l < 2 ? [1] : n > 2 ? [.5, 1] : [.5, 1, 1.5]), K = S0 - sg * off * u;
  const size = pick(r, [200, 400]), cover = pick(r, [100, 300]), tree = makeTree({ S0, u, n, K, kind }), fair = tree.V[0][0], up = tree.V[1][1], down = tree.V[1][0];
  const top = payoff(kind, K, S0 + sg * n * u), floor = payoff(kind, K, S0), twin = fair - sg * (S0 - K), hedge = size * tree.delta(0, 0);
  const lines = [
    { id: 'main', name: `SOLD ${size} ${NAME[kind]}S`, what: 'PRICE OF ALL', value: size * fair, said: size * floor },
    { id: 'twin', name: `HOLD ${cover} ${NAME[other]}S`, what: 'PRICE OF ALL', value: cover * twin, said: cover * fair },
    { id: 'floor', name: `FLOOR FOR LINE 1`, what: 'LEAST FOR ALL', value: size * floor, said: size * top },
    { id: 'hedge', name: `HEDGE FOR LINE 1`, what: 'SHARES', value: hedge, said: sg * size / 2 },
  ], at = l < 2 ? pick(r, [0, 1, 3]) : int(r, 0, 3), bad = lines[at].id;
  lines.forEach((q, i) => { if (i !== at) q.said = q.value; });
  // what the slip would have cost: the money the line was wrong by, or the shares wrong by times the next move
  const line = lines[at], out = Math.abs(line.said - line.value) * (bad === 'hedge' ? u : 1);
  return { level: l, S0, u, n, K, kind, other, size, cover, tree, up, down, top, floor, fair, twin, hedge, bad, lines, at, answers: [top, floor, fair, twin, hedge, at + 1, line.value], out };
}
export const CASE_STEPS = ['PAYOFF', 'FLOOR', 'TREE', 'PARITY', 'HEDGE', 'BAD LINE', 'REPAIR'];
/** The question for step i. */
export function askCase(q, i) {
  const N = NAME[q.kind].toLowerCase(), O = NAME[q.other].toLowerCase(), good = q.kind === 'C' ? 'up' : 'down', end = q.S0 + (q.kind === 'C' ? 1 : -1) * q.n * q.u;
  return [
    `${q.n === 2 ? 'Both' : 'All three'} moves go ${good} and the share ends at ${end}. What does one ${q.K} ${N} pay?`,
    `Go back to today: the share is ${q.S0}. Say you can use the ${N} at once. Below what price is it free money?`,
    `Now the ${N}'s fair price. Each end's payoff, times the ways to get there, over all the ways.`,
    `Same strike, same last day: the ${q.K} ${O}. Parity gets it from the ${N}. Its price?`,
    `We sold ${q.size} of the ${N}s. Up or down, how many shares keep us level for one move?${q.kind === 'P' ? ' Sold shares are minus.' : ''}`,
    'The book opens. One line does not fit your sheet. Which one?',
    `Put line ${q.at + 1} right. What should it say?`,
  ][i];
}
/** Step i as a question that stands on its own, for the Film Room. The last two need the book, so they have none. */
export function filmCase(q, i) {
  const N = NAME[q.kind].toLowerCase(), O = NAME[q.other].toLowerCase(), good = q.kind === 'C' ? 'up' : 'down', s = show, set = `Share ${q.S0}, ${q.n} fair coin-flip moves of ${q.u}, no interest. ${N[0].toUpperCase() + N.slice(1)} struck at ${q.K}`;
  return [`${set}. Every move goes ${good}. What does the ${N} pay?`, `${set}, usable today. Below what price is it free money?`, `${set}, used on the last day. Fair price?`,
    `Share ${q.S0}, no interest. The ${q.K} ${N} costs ${s(q.fair)}. What does the ${q.K} ${O} cost, same last day?`, `Next move is ${q.u} up or down. A ${N} will be worth ${s(q.up)} or ${s(q.down)}. You sold ${q.size}. Shares to hold?`][i] || null;
}
/** The working for step i, with the numbers of this case. */
export function whyCase(q, i) {
  const c = q.kind === 'C', s = show, all = spread({ game: 'coin', n: q.n, S0: q.S0, step: q.u }).filter(([v]) => payoff(q.kind, q.K, v)), ways = 2 ** q.n, end = q.S0 + (c ? 1 : -1) * q.n * q.u, L = q.lines[q.at];
  const hedge = `Delta = (${s(q.up)} - ${s(q.down)}) / ${2 * q.u} = ${+(q.hedge / q.size).toFixed(4)}. Times ${q.size}: ${s(q.hedge)}.`;
  return [
    c ? `${end} - ${q.K} = ${q.top}.` : `${q.K} - ${end} = ${q.top}.`,
    `Used now it pays ${c ? `${q.S0} - ${q.K}` : `${q.K} - ${q.S0}`} = ${q.floor}. Any cheaper: buy it, use it, keep the change.`,
    `(${all.map(([v, w]) => `${w > 1 ? w + ' x ' : ''}${payoff(q.kind, q.K, v)}`).join(' + ')}) / ${ways} = ${s(q.fair)}.`,
    c ? `C - P = S - K, so P = ${s(q.fair)} - ${q.S0 - q.K} = ${s(q.twin)}.` : `C - P = S - K, so C = ${s(q.fair)} - ${q.K - q.S0} = ${s(q.twin)}.`,
    hedge, `Line ${q.at + 1}. Somebody ${SLIP[q.bad]}.`,
    q.bad === 'hedge' ? hedge : `${q.bad === 'twin' ? q.cover : q.size} x ${s({ main: q.fair, twin: q.twin, floor: q.floor }[q.bad])} = ${s(L.value)}.`,
  ][i];
}
