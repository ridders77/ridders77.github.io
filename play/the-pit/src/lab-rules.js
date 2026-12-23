// The rules of the Research Lab: three experiments, no drawing. Everything random comes from a seed.
export const rng = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const pick = (u, a) => a[Math.floor(u() * a.length)];
const total = a => a.reduce((x, y) => x + y, 0);
const normal = u => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
const weighted = (u, w) => { let r = u() * total(w); for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return i; } return w.length - 1; };
const biggest = a => a.indexOf(Math.max(...a));
const shuffled = (u, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const TOP = 6; // the highest level in each experiment

// ---------- 1. COIN KID: which bag did this coin come from?
export const COIN = { right: 20, wrong: -20, flip: 1, max: 30 };
// p: chance of heads for each bag. n: how many coins she keeps in it, so how likely it was before any flip.
const BAGS = {
  1: [{ p: [.8, .2], n: [1, 1] }, { p: [.9, .3], n: [1, 1] }],
  2: [{ p: [.7, .3], n: [1, 1] }, { p: [.8, .5], n: [1, 1] }],
  3: [{ p: [.8, .4], n: [3, 1] }, { p: [.3, .8], n: [4, 1] }],
  4: [{ p: [.9, .5, .1], n: [1, 1, 1] }, { p: [.8, .5, .2], n: [1, 1, 1] }],
  5: [{ p: [.9, .5, .2], n: [1, 3, 1] }, { p: [.7, .4], n: [1, 3] }],
  6: [{ p: [.8, .5, .3], n: [3, 2, 1] }, { p: [.65, .35], n: [1, 1] }],
};
export function coinRound(level, seed) {
  const u = rng(seed), set = pick(u, BAGS[clamp(level, 1, TOP)]), bag = weighted(u, set.n);
  const flips = Array.from({ length: COIN.max }, () => u() < set.p[bag]); // the whole future of this coin, fixed in advance
  return { level, p: set.p, n: set.n, bag, flips };
}
/** Bayes: how likely each bag is, after h heads and t tails. Prior x chance of seeing exactly these flips, shared out to add to 1. */
export function posterior({ p, n }, h, t) {
  const w = p.map((q, i) => n[i] * q ** h * (1 - q) ** t), s = total(w); return w.map(x => x / s);
}
const solved = new Map();
/**
 * The best stopping rule, worked backwards (dynamic programming). After the last flip you must call. Before that:
 *   V(h, t) = the better of  CALL: 20 x P(best bag) - 20 x P(any other)
 *                       and  FLIP: -1 + P(heads) V(h+1, t) + P(tails) V(h, t+1).
 * Only the counts matter, not their order, so there are under 500 states.
 */
export function solveCoin(set) {
  const id = JSON.stringify([set.p, set.n]); if (solved.has(id)) return solved.get(id);
  const V = {}, k = (h, t) => h + ',' + t;
  for (let m = COIN.max; m >= 0; m--) for (let h = 0; h <= m; h++) {
    const t = m - h, post = posterior(set, h, t), best = Math.max(...post), call = best * COIN.right + (1 - best) * COIN.wrong;
    const heads = total(post.map((q, i) => q * set.p[i]));
    const flip = m === COIN.max ? -Infinity : -COIN.flip + heads * V[k(h + 1, t)].v + (1 - heads) * V[k(h, t + 1)].v;
    V[k(h, t)] = { v: Math.max(call, flip), call, flip, post, heads };
  }
  // how the best rule does on average: walk every path forwards
  let flips = 0, acc = 0, now = new Map([['0,0', 1]]);
  while (now.size) {
    const next = new Map(), add = (key, w) => next.set(key, (next.get(key) || 0) + w);
    for (const [key, w] of now) {
      const s = V[key], [h, t] = key.split(',').map(Number);
      if (s.call >= s.flip) { acc += w * Math.max(...s.post); continue; }
      flips += w; add(k(h + 1, t), w * s.heads); add(k(h, t + 1), w * (1 - s.heads));
    }
    now = next;
  }
  const out = { at: (h, t) => V[k(h, t)], value: V['0,0'].v, flips, acc }; solved.set(id, out); return out;
}
/** Judge a round by its decisions, not its luck. cost: coins thrown away, on average, against the best rule. */
export function judgeCoin(round, used, call) {
  const best = solveCoin(round); let h = 0, t = 0, over = 0, stopAt = null;
  for (let i = 0; i < used; i++) {
    const s = best.at(h, t); if (s.call > s.flip) stopAt ??= i;
    over += Math.max(0, s.call - s.flip); round.flips[i] ? h++ : t++;
  }
  const s = best.at(h, t), mine = s.post[call] * COIN.right + (1 - s.post[call]) * COIN.wrong;
  const early = Math.max(0, s.flip - s.call), badBag = s.call - mine, cost = over + early + badBag, won = call === round.bag;
  const why = cost < 1 ? 'good' : badBag >= early && badBag >= over ? 'bag' : early >= over ? 'early' : 'late';
  return { won, points: (won ? COIN.right : COIN.wrong) - used * COIN.flip, cost, good: cost < 1, why, h, t, post: s.post, stopAt, best };
}

// ---------- 2. REAL OR NOISE
const SQ = Math.sqrt(2 * Math.PI);
export const phi = z => Math.exp(-z * z / 2) / SQ;
/** Chance a standard bell curve lands below z (series near the middle, continued fraction in the tail). */
export function Phi(z) {
  if (z < 0) return 1 - Phi(-z);
  if (z > 5) { let f = 0; for (let k = 40; k > 0; k--) f = k / (z + f); return 1 - phi(z) / (z + f); }
  let term = z, s = z; for (let k = 1; k < 120; k++) { term *= z * z / (2 * k + 1); s += term; }
  return .5 + phi(z) * s;
}
/** t: how many standard errors the average is from zero. The standard error of an average is swing / root(days). */
export const tStat = (avg, swing, days) => avg / (swing / Math.sqrt(days));
const PLAN = {
  1: ['charts'], 2: ['table', 'charts'], 3: ['tried', 'table'], 4: ['split', 'outlier', 'tried'],
  5: ['outlier', 'split', 'tried', 'table'], 6: ['tried', 'split', 'table', 'outlier', 'charts'],
};
const SIZE = { 1: 3.9, 2: 3.4, 3: 3.3, 4: 3.1, 5: 2.9, 6: 2.7 }; // how many standard errors from zero a real effect sits
const NONE = { 1: 0, 2: 0, 3: .2, 4: .2, 5: .25, 6: .25 };       // how often every panel is luck
const NAMES = ['Moon phase', 'Tuesday drift', 'Skirt length', 'CEO blinks', 'Pigeon count', 'Rain in Hull', 'Lunch queue', 'Lift noises',
  'Font size', 'Tie width', 'Kettle index', 'Sock colour', 'Bus lateness', 'Gull volume', 'Biscuit gap', 'Emoji ratio'];
const share = w => { const s = total(w); return w.map(x => x / s); };

/**
 * One question. what: 'charts', 'table', 'tried', 'split' or 'outlier'.
 * odds holds the exact chance of each answer given everything on show, the last one being NONE (or LUCK), and truth is the right index.
 */
export function realRound(level, seed, what) {
  const u = rng(seed); level = clamp(level, 1, TOP); what ||= pick(u, PLAN[level]);
  const size = SIZE[level], none = NONE[level], names = shuffled(u, NAMES);
  if (what === 'tried') return triedRound(u, size, names[0]);
  const k = level < 3 || what === 'outlier' ? 2 : 4, truth = u() < none ? k : Math.floor(u() * k);
  const make = { charts: chart, outlier: (a, b, c) => chart(a, b, c, true), table: row, split: splitRow }[what];
  const items = Array.from({ length: k }, (_, i) => ({ name: names[i], ...make(u, i === truth, size) }));
  return { what, k, none, size, truth, items, odds: share([...items.map(x => (1 - none) / k * x.lr), none]), labels: [...'ABCD'].slice(0, k).concat('NONE') };
}
/**
 * How much more likely this z is if the effect is real than if it is luck. Real: a bell curve centred on `size`. Luck: centred on 0.
 * The ratio of the two curves is exp(size x z - size^2 / 2).
 */
export const lift = (z, size) => Math.exp(size * z - size * size / 2);
function row(u, real, size) {
  const days = pick(u, [25, 100, 225, 400, 900]), swing = pick(u, [10, 20, 30, 40, 60]), se = swing / Math.sqrt(days);
  const avg = Math.round(((real ? size : 0) + normal(u)) * se * 10) / 10, t = tStat(avg, swing, days);
  return { avg, swing, days, se, t, lr: lift(t, size) };
}
/**
 * Dots round a line. The scatter is scaled so its measured spread is exactly 1, which makes the t you would measure the whole story:
 * t is a bell curve round `size` if real, round 0 if luck. The trend can go up or down, so its lift is the average of the two.
 */
function chart(u, real, size, slips = false) {
  const n = 24, xs = Array.from({ length: n }, () => u() * 2 - 1), mid = total(xs) / n, root = Math.sqrt(total(xs.map(x => (x - mid) ** 2)));
  const raw = xs.map(() => normal(u)), f = trend(xs, raw), t = (real ? (u() < .5 ? 1 : -1) * size : 0) + normal(u);
  const ys = xs.map((x, i) => t / root * (x - mid) + (raw[i] - f.a - f.b * x) / f.spread);
  const out = { xs, ys, t, lr: Math.cosh(size * t) * Math.exp(-size * size / 2) };
  // a slip: one mistyped point in a corner. It lands on any panel, real or not, so it tells you nothing: look at the other 24 dots
  if (slips && u() < .7) { out.xs = [...xs, u() < .5 ? 1.15 : -1.15]; out.ys = [...ys, u() < .5 ? 7 : -7]; out.slip = n; }
  return out;
}
/** Straight-line fit by least squares. t = slope / its standard error, and that is spread / root(sum of (x - mean x)^2). */
export function trend(xs, ys) {
  const n = xs.length, mx = total(xs) / n, my = total(ys) / n, Sxx = total(xs.map(x => (x - mx) ** 2));
  const b = total(xs.map((x, i) => (x - mx) * (ys[i] - my))) / Sxx, a = my - b * mx;
  const s = Math.sqrt(total(xs.map((x, i) => (ys[i] - a - b * x) ** 2)) / (n - 2));
  return { a, b, spread: s, t: b * Math.sqrt(Sxx) / s };
}
/** The middle value of the best t from m duds: the z with Phi(z)^m = 1/2, found by halving. */
export function bestDud(m) { let a = -9, b = 9; for (let i = 0; i < 60; i++) { const z = (a + b) / 2; Phi(z) ** m < .5 ? a = z : b = z; } return a; }
const luckyBest = (u, m) => Math.max(...Array.from({ length: m }, () => normal(u)));
/**
 * Polly tried m signals and shows the best. Half the time one of them is real. For the best t to be z:
 *   shown one is real:       1/2 x phi(z - size) x Phi(z)^(m-1)                 (all the others came lower)
 *   a real one lost to luck: 1/2 x (m-1) phi(z) Phi(z)^(m-2) Phi(z - size)
 *   none was real:           1/2 x m phi(z) Phi(z)^(m-1)
 */
export function triedOdds(z, m, size) {
  const real = phi(z - size) * Phi(z) ** (m - 1), lost = m > 1 ? (m - 1) * phi(z) * Phi(z) ** (m - 2) * Phi(z - size) : 0;
  return real / (real + lost + m * phi(z) * Phi(z) ** (m - 1));
}
function triedRound(u, size, name) {
  const m = pick(u, [1, 10, 40, 40, 100]), any = u() < .5, ts = Array.from({ length: m }, (_, i) => normal(u) + (any && i === 0 ? size : 0));
  const i = biggest(ts), days = pick(u, [100, 225, 400, 900]), swing = pick(u, [20, 30, 40, 60]), se = swing / Math.sqrt(days);
  const avg = Math.round(ts[i] * se * 100) / 100, t = tStat(avg, swing, days), p = triedOdds(t, m, size);
  return { what: 'tried', k: 1, m, size, truth: any && i === 0 ? 0 : 1, items: [{ name, avg, days, swing, se, t }], odds: [p, 1 - p], labels: ['REAL', 'LUCK'] };
}
/**
 * Old data against new data. A fake is the best of 40 tries on the old data, so its old score is flattering: density m phi(z) Phi(z)^(m-1).
 * The real one was a single idea. On the new data nobody has tuned anything, so that column is an honest test.
 */
function splitRow(u, real, size) {
  const m = 40, one = x => Math.round(x * 10) / 10, a = one(real ? size + normal(u) : luckyBest(u, m)), b = one((real ? size : 0) + normal(u));
  return { old: a, fresh: b, t: b, lr: phi(a - size) / (m * phi(a) * Phi(a) ** (m - 1)) * lift(b, size) };
}
/** A proper score: your best average comes from saying exactly what you believe. 50% scores 0, 99% scores +25 or -73. */
export const sureScore = (pct, right) => Math.round(25 - 100 * ((right ? 1 : 0) - pct / 100) ** 2);
/** What saying pct earns on average when the thing is true with chance p: 25 - 100 x (p x (1 - q)^2 + (1 - p) x q^2), q = pct / 100. */
export const sureWorth = (pct, p) => { const q = pct / 100; return 25 - 100 * (p * (1 - q) ** 2 + (1 - p) * q ** 2); };
/**
 * points: what happened, luck and all. value and best value: what your call and the ideal one earn on average, luck taken out.
 * A call is good when it gives away 4 points or less, which is being 20 percentage points out (100 x 0.2^2 = 4), either way.
 */
export const SLACK = 4;
export function judgeReal(round, choice, pct) {
  const right = choice === round.truth, best = biggest(round.odds), p = round.odds[choice], points = sureScore(pct, right);
  const ideal = clamp(Math.round(round.odds[best] * 100), 50, 99), value = sureWorth(pct, p), top = sureWorth(ideal, round.odds[best]), cost = top - value;
  const why = cost <= SLACK + 1e-9 ? 'good' : choice !== best ? 'pick' : pct > ideal ? 'bold' : 'shy';
  return { right, best, p, ideal, points, value, top, cost, why, good: why === 'good' };
}
/** What a whole go of six is worth to you. earned and par leave luck out; points is the score on the card. Under zero earns next to nothing. */
export function payFor({ points, earned, par }) {
  const share = par > 0 ? clamp(earned / par, 0, 1) : 0, bad = points <= 0 || share < .4;
  return { share, bad, xp: points <= 0 ? Math.round(10 * share) : share < .15 ? 0 : Math.round(120 * share), skill: points <= 0 ? Math.min(share, .3) : share };
}
/** Levels move during a go. A bad go never ends higher than it began, a hopeless one drops a level, and nobody loses more than one level in a go. */
export const levelAfter = (start, now, pay) => Math.max(1, start - 1, pay.bad ? Math.min(now, start - (pay.share < .15 ? 1 : 0)) : now);
/** How sure you said you were, on average, against how often you were right. gap over 0: too sure. */
export function sureness(bins = []) {
  const [n, right, said] = [0, 1, 2].map(k => total(bins.map(b => b[k]))); if (!n) return null;
  const gap = said / n - 100 * right / n;
  return { n, said: said / n, right: 100 * right / n, gap, luck: Math.abs(gap) <= 100 / Math.sqrt(n) }; // luck alone moves a share of n by up to about 100 / root(n): two standard errors at worst
}
/** Calibration: five bins, 50s to 90s, each [plays, right, sum of what you said]. */
export function addSure(bins, pct, right) {
  const out = Array.from({ length: 5 }, (_, i) => [...(bins?.[i] || [0, 0, 0])]), b = out[clamp(Math.floor(pct / 10) - 5, 0, 4)];
  b[0]++; b[1] += right ? 1 : 0; b[2] += pct; return out;
}

// ---------- 3. ON A NAPKIN
export const napkinPoints = (lo, hi, answer) => {
  // The interval score for a 90% range, on a scale where every ten-fold is 1: pay the width, plus 2/(1-90%) = 20 times any miss.
  const L = Math.log10(lo), U = Math.log10(hi), A = Math.log10(answer), miss = Math.max(0, L - A, A - U);
  return Math.max(-50, Math.round(100 - 100 * (U - L) - 2000 * miss));
};
export const NAPKIN_PAR = 70; // a held range whose top is twice its bottom: 100 - 100 x log10(2)
export const napkinSeconds = level => [0, 75, 65, 60, 55, 50, 45][clamp(level, 1, TOP)];
export function judgeNapkin(q, lo, hi) {
  if (!(lo > 0 && hi >= lo)) return { held: false, points: -50, ratio: null, why: 'blank', good: false };
  const held = q.answer >= lo * (1 - 1e-9) && q.answer <= hi * (1 + 1e-9), points = napkinPoints(lo, hi, q.answer), ratio = hi / lo;
  const why = held ? (ratio > 4 ? 'wide' : 'good') : ratio < 1.5 ? 'narrow' : 'off';
  return { held, points, ratio, why, good: held && ratio <= 6 };
}
const fact = n => (n < 2 ? 1 : n * fact(n - 1)), choose = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
const upTo = (n, f) => { let s = 0; for (let i = 1; i <= n; i++) s += f(i); return s; };
// [id, level 1 to 3, question, unit, answer, the quick way]. Every fact you need is in the question.
export const NAPKINS = [
  ['calls', 1, 'Lenny makes a sales call every 4 minutes, 9 hours a day, 230 days a year. Calls in 20 years?', 'calls', 9 * 15 * 230 * 20, ['15 an hour x 9 = 135 a day', '135 x 230 is about 31,000 a year', '31,000 x 20 = 620,000']],
  ['shake', 1, 'A party of 40 quants. Everyone shakes hands once with everyone else, briefly, looking at the floor. Handshakes?', 'handshakes', 40 * 39 / 2, ['Each of 40 shakes 39 hands', '40 x 39 = 1,560', 'Each shake was counted twice: 780']],
  ['sum200', 1, 'Add up every whole number from 1 to 200.', '', 200 * 201 / 2, ['Pair the ends: 1 + 200 = 201', 'There are 100 pairs', '201 x 100 = 20,100']],
  ['root', 1, 'What is the square root of 2,000?', '', Math.sqrt(2000), ['45 x 45 = 2,025, a bit over', 'Take off 25 / (2 x 45) = 0.28', 'About 44.7']],
  ['league', 1, 'Twenty trading desks play darts. Each pair plays twice. How many games?', 'games', 20 * 19, ['20 x 19 / 2 = 190 pairs', 'Twice each: 380']],
  ['ticks', 1, 'A price changes every 0.2 seconds. The market is open for 6.5 hours. Changes in a day?', 'changes', 6.5 * 3600 * 5, ['5 a second is 18,000 an hour', '18,000 x 6.5 = 117,000']],
  ['spread', 1, 'You lose 5p a share on the spread, 2,000 shares a trade, 12 trades a day, 250 days. Cost in a year, in pounds?', 'pounds', .05 * 2000 * 12 * 250, ['5p x 2,000 = 100 pounds a trade', '100 x 12 = 1,200 a day', '1,200 x 250 = 300,000']],
  ['napkin', 1, 'How many different ways can you order the letters of NAPKIN?', 'ways', fact(6) / 2, ['6 letters: 6 x 5 x 4 x 3 x 2 = 720', 'The two Ns look the same: halve it', '360']],
  ['times', 1, 'Work out 47 x 53 x 59.', '', 47 * 53 * 59, ['47 x 53 = 50 x 50 - 3 x 3 = 2,491', '2,500 x 59 = 147,500', 'Take off 9 x 59: 146,969']],
  ['percent', 1, 'What is 17.5% of 2,360?', '', .175 * 2360, ['10% is 236, 5% is 118', '2.5% is 59', '236 + 118 + 59 = 413']],
  ['recover', 1, 'Moe loses 40% of his money. What percent gain gets him back to where he began?', '%', 100 * (1 / .6 - 1), ['100 becomes 60', 'He needs 40 back, starting from 60', '40 / 60 = 66.7%']],
  ['circle', 1, 'A round trading pit is 70 metres across. Its area in square metres?', 'sq m', Math.PI * 35 ** 2, ['Radius 35, and 35 x 35 = 1,225', 'Times 3.14: about 3,850']],
  ['nine', 1, 'Roll two dice. Chance the total is 9 or more, in percent?', '%', 100 * 10 / 36, ['Ways: 9 has 4, 10 has 3, 11 has 2, 12 has 1', '10 ways out of 36', '27.8%']],
  ['multiples', 1, 'How many numbers from 1 to 1,000 divide by 7, or by 11, or by both?', 'numbers', 142 + 90 - 12, ['1,000 / 7 = 142, 1,000 / 11 = 90', 'Both means 77: 12 of them, counted twice', '142 + 90 - 12 = 220']],
  ['light', 1, 'Light in a vacuum does 300,000 km a second. A signal at that speed goes 5,600 km and back. Milliseconds?', 'ms', 11200 / 300, ['300 km each millisecond', '11,200 / 300 is about 37']],
  ['gap', 1, 'Two separate numbers, each equally likely to be anywhere from 0 to 100. How far apart are they on average?', '', 100 / 3, ['Two random points cut the line in 3 gaps', 'The gaps are equal on average', '100 / 3 = 33.3']],
  ['fold', 2, 'Fold a sheet of paper 0.1 mm thick in half 25 times. How thick is it, in metres?', 'metres', 2 ** 25 * .0001, ['2^10 is about 1,000, 2^20 a million', '2^25 is about 32 million layers', '32 million x 0.1 mm = 3,200 m, and a bit']],
  ['save30', 2, 'You put in £100 at 7% a year and leave it for 30 years. Pounds at the end?', 'pounds', 100 * 1.07 ** 30, ['Money doubles in about 72 / 7 = 10 years', '30 years is 3 doublings: x 8', 'About 800, really 761']],
  ['fee40', 2, 'A pot earns nothing, and a fund takes 1% of it each year. After 40 years, what percent has gone in fees?', '%', 100 * (1 - .99 ** 40), ['Not 40%: each bite is out of a smaller pot', '0.99^40 is about e^-0.4 = 0.67', 'Gone: 33%']],
  ['tenfact', 2, 'Ten people queue for the coffee machine. In how many different orders?', 'orders', fact(10), ['5! = 120, and 6 x 7 x 8 x 9 x 10 = 30,240', '120 x 30,000 = 3.6 million']],
  ['pool', 2, 'Tick drinks nine 250 ml coffees a day. Days to drink a pool 10 m x 4 m x 1.5 m? (1 cubic metre is 1,000 litres)', 'days', 60000 / 2.25, ['The pool is 60 cubic metres: 60,000 litres', '9 x 0.25 = 2.25 litres a day', '60,000 / 2.25 is about 27,000']],
  ['squares', 2, 'Add up the squares: 1 + 4 + 9 + ... + 900 (that is 30 x 30).', '', upTo(30, i => i * i), ['About 30 cubed / 3 = 9,000', 'Add half the last one: 450', 'About 9,450']],
  ['sixten', 2, 'Roll a die 10 times. Chance of at least one six, in percent?', '%', 100 * (1 - (5 / 6) ** 10), ['Work out none: (5/6)^10', '(5/6)^4 is 0.48, so ^10 is about 0.16', '100 - 16 = 84%']],
  ['pin', 2, 'Trying every 4-digit PIN in turn takes 5 seconds a go. On average, hours until you hit the right one?', 'hours', 5000.5 * 5 / 3600, ['10,000 PINs, so about 5,000 goes on average', '25,000 seconds', '/ 3,600 is about 7 hours']],
  ['feed', 2, 'A price feed sends 900 messages a second, 40 bytes each, for 6.5 hours. Megabytes? (1 MB is a million bytes)', 'MB', 900 * 40 * 23400 / 1e6, ['36,000 bytes a second', '6.5 hours is 23,400 seconds', '36,000 x 23,400 = 842 million']],
  ['volyear', 2, 'A share swings 1% on a typical day, each day on its own. Its typical swing over 252 days, in percent?', '%', Math.sqrt(252), ['Swings grow with the ROOT of time', 'Root of 252 is about 16', '15.9%']],
  ['volday', 2, 'A share has a typical yearly swing of 24%. Its typical daily swing, in percent, with 252 trading days?', '%', 24 / Math.sqrt(252), ['Divide by the root of 252, about 16', '24 / 16 = 1.5%']],
  ['stack', 2, 'Stack 100 million coins, each 1.5 mm thick. How tall is the stack, in kilometres?', 'km', 1e8 * 1.5 / 1e6, ['A km is a million mm', '150 million mm = 150 km']],
  ['heart', 2, 'A heart beats 70 times a minute for 80 years. How many BILLION beats? (365 days in a year)', 'billion', 70 * 60 * 24 * 365 * 80 / 1e9, ['A year is about 525,000 minutes', 'x 70 is about 37 million beats', 'x 80 is about 2.9 billion']],
  ['rope', 2, 'A rope fits snugly round a giant ball. Add 1 metre of rope and hold it evenly off the ground. The gap, in cm?', 'cm', 100 / (2 * Math.PI), ['Rope = 2 x pi x radius, whatever the ball', 'Extra radius = 100 / 6.28', '16 cm']],
  ['ball', 2, 'A ball is 20 cm across. Its volume in cubic centimetres? (4/3 x pi x radius cubed)', 'cc', 4 / 3 * Math.PI * 1000, ['Radius 10, cubed is 1,000', '4/3 x 3.14 is about 4.19', '4,190']],
  ['cube', 2, 'A cube-shaped tank holds 5,000 litres. How long is one edge, in cm? (1 litre is 1,000 cubic cm)', 'cm', 5e6 ** (1 / 3), ['5 million cubic cm', '170 x 170 x 170 = 4.9 million', 'About 171']],
  ['maxfour', 2, 'Roll four dice and keep the highest. What is it on average?', '', 6 - upTo(5, i => (i / 6) ** 4), ['It is 6 less the chances of being k or lower', '5: 0.48, 4: 0.20, 3: 0.06, 2: 0.01', '6 - 0.76 = 5.24']],
  ['doublemonth', 2, 'Your pot grows 2% a month. How many months until it doubles?', 'months', Math.log(2) / Math.log(1.02), ['Rule of 72: 72 / 2 = 36', 'Exactly: 35.0']],
  ['three12', 2, 'Three choices, 12 times in a row. How many different paths? (3 to the power 12)', 'paths', 3 ** 12, ['3^4 = 81 and 3^8 = 6,561', '6,561 x 81 is about 530,000']],
  ['letters', 2, 'How many 5-letter passwords are there, using a to z with repeats?', 'passwords', 26 ** 5, ['26 x 26 = 676, and 676 x 26 = 17,576', '17,576 x 676 is about 12 million']],
  ['birthday', 3, '30 people in a room, 365 birthdays, all equally likely. Chance that some two share one, in percent?', '%', 100 * (1 - Array.from({ length: 30 }, (_, i) => 1 - i / 365).reduce((a, b) => a * b)), ['Pairs: 30 x 29 / 2 = 435', 'Expected matches 435 / 365 = 1.19', 'None: about e^-1.19 = 0.30. So 70%']],
  ['two40', 3, 'What is 2 to the power 40, in BILLIONS?', 'billion', 2 ** 40 / 1e9, ['2^10 = 1,024, so 2^40 is 1,024 four times over', '1.024^4 is about 1.10', '1,100 billion']],
  ['hands', 3, 'How many different 5-card hands can you deal from 52 cards?', 'hands', choose(52, 5), ['52 x 51 x 50 x 49 x 48 is about 50^5 = 312 million', 'Orders do not count: / 120', '2.6 million']],
  ['better', 3, 'Get 1% better every day for 365 days. How many times better are you at the end?', 'times', 1.01 ** 365, ['1.01^70 is about 2 (rule of 72)', '365 / 70 is 5.2 doublings', '2^5.2 is about 37']],
  ['worse', 3, 'Get 1% worse every day for 365 days. What percent of you is left?', '%', 100 * .99 ** 365, ['About e^-3.65', 'e^-3 is 5%, e^-0.65 is about a half', '2.6%']],
  ['faces', 3, 'Roll a die until you have seen all six faces. How many rolls on average?', 'rolls', 6 * upTo(6, i => 1 / i), ['A new face at each stage: 6/6, 6/5, 6/4, 6/3, 6/2, 6/1', '1 + 1.2 + 1.5 + 2 + 3 + 6 = 14.7']],
  ['hhh', 3, 'Flip a fair coin until you get three heads in a row. How many flips on average?', 'flips', 14, ['To get n in a row takes 2^(n+1) - 2', '2^4 - 2 = 14']],
  ['fifty', 3, 'Flip a fair coin 100 times. Chance of EXACTLY 50 heads, in percent?', '%', 100 * choose(100, 50) / 2 ** 100, ['Typical swing: root(100) / 2 = 5 heads', 'The peak of a bell curve is 0.4 / swing', '0.4 / 5 = 8%']],
  ['grains', 3, 'One grain on the first square, two on the second, doubling each time. BILLIONS of grains on 32 squares in all?', 'billion', (2 ** 32 - 1) / 1e9, ['The total is 2^32 - 1', '2^30 is about 1.07 billion', 'x 4 = 4.3 billion']],
  ['none200', 3, 'Each of 200 loans fails with chance 1%, each on its own. Chance that NONE fail, in percent?', '%', 100 * .99 ** 200, ['Expected failures: 2', 'None is about e^-2', '13.4%']],
  ['rare', 3, 'Each day is a bad one with chance 1%, each on its own. Chance of at least one in 100 days, in percent?', '%', 100 * (1 - .99 ** 100), ['Not 100%', 'None is about e^-1 = 37%', '63%']],
  ['harmonic', 3, 'Add up 1 + 1/2 + 1/3 + ... + 1/100.', '', upTo(100, i => 1 / i), ['About ln(100) + 0.58', 'ln(100) = 4.6', '5.19']],
  ['zeros', 3, 'Multiply 1 x 2 x 3 x ... x 100. How many zeros are on the end of the answer?', 'zeros', 24, ['Each zero needs a 5. (2s are plenty)', '20 multiples of 5, and 4 of 25 count twice', '24']],
  ['flush', 3, 'Five cards from a shuffled pack. All one suit (straight flushes too) is a "1 in how many" shot?', '', choose(52, 5) / (4 * choose(13, 5)), ['After the first: 12/51 x 11/50 x 10/49 x 9/48', 'About 0.2%', '1 in 505']],
  ['sixes', 3, 'Roll a pair of dice 24 times. Chance of at least one double six, in percent?', '%', 100 * (1 - (35 / 36) ** 24), ['Expected: 24 / 36 = 0.67', 'None is about e^-0.67 = 0.51', '49%']],
  ['routes', 3, 'Walk from one corner of an 8 by 8 grid of blocks to the far one, only going right or up. How many routes?', 'routes', choose(16, 8), ['16 steps, choose which 8 go right', '2^16 = 65,536 paths, and the middle is 0.4 / 2 = 20%', 'About 13,000']],
].map(([id, level, q, unit, answer, steps]) => ({ id, level, q, unit, answer, steps }));
/** Six questions for a go, none seen lately. Level 1 and 2 are easy sums, 3 and 4 the middle set, 5 and 6 the hard ones. */
export function napkinSet(level, seed, lately = [], n = 6) {
  const u = rng(seed), want = Math.ceil(clamp(level, 1, TOP) / 2), fresh = shuffled(u, NAPKINS).filter(q => !lately.includes(q.id));
  const near = fresh.filter(q => q.level === want), below = fresh.filter(q => q.level === want - 1), above = fresh.filter(q => q.level === want + 1);
  return [...(level % 2 ? below : above).slice(0, 2), ...near, ...below, ...above, ...fresh].filter((q, i, a) => a.indexOf(q) === i).slice(0, n).sort((a, b) => a.level - b.level);
}
/** What is typed: digits and one point, with K, M or B on the end for thousand, million, billion. NaN if it is not a number yet. */
export function readNumber(s) {
  const m = /^(\d+\.?\d*|\.\d+)([KMB]?)$/.exec(s); return m ? Number(m[1]) * { '': 1, K: 1e3, M: 1e6, B: 1e9 }[m[2]] : NaN;
}
export function show(n) {
  if (!Number.isFinite(n)) return '-';
  if (n >= 1e9) return +(n / 1e9).toPrecision(3) + ' billion';
  if (n >= 1e7) return +(n / 1e6).toPrecision(3) + ' million';
  return n >= 1000 ? Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ',') : String(+n.toPrecision(3));
}

/** Up a level after two good rounds, down after two bad ones (one bad one on the top two levels). That settles near three quarters good. */
export function nextLevel({ level, good: up = 0, bad = 0 }, good) {
  if (good) return up >= 1 ? { level: Math.min(TOP, level + 1), good: 0, bad: 0 } : { level, good: up + 1, bad: 0 };
  return bad >= 1 || level > 4 ? { level: Math.max(1, level - 1), good: 0, bad: 0 } : { level, good: 0, bad: bad + 1 };
}
