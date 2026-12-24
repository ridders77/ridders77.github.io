// THE FULL DAY: the rules. Six invented firms, two at each step up, five rounds, five marks, one verdict. Pure and seeded: no page code.
// Everything a round asks comes from rooms that are already tested; this file picks, marks, remembers and explains.
import * as O from './office-rules.js';
import { sumOf, isRight as sumRight } from './jaw-rules.js';
import * as D from './detective-rules.js';
import * as B from './cards-rules.js';
import * as X from './options-rules.js';
import { BLACK_MONDAY } from './crash-days.js';

const { rng, shuffle, clamp } = O, pick = (u, a) => a[Math.floor(u() * a.length)], sum = a => a.reduce((x, y) => x + y, 0);
export const num = x => O.show(x, 2);
const pct = x => `${Math.round(x * 100)}%`, holding = q => (q < 0 ? `owing ${-q}` : `holding ${q}`), held2 = q => (q < 0 ? `owed ${-q}` : `held ${q}`), chance = x => `${O.show(x * 100, 1)}%`, cut = (s, n) => (s.length > n ? s.slice(0, n - 2) + '..' : s);

// ---------- the firms. Invented, all six. tier: the step up, 0 to 2. weight: what each round counts for, out of 100. floor: no round may be under it
export const ROUNDS = ['numbers', 'talk', 'market', 'pick', 'chat'];
export const NAMES = { numbers: 'NUMBERS', talk: 'TALK ME THROUGH IT', market: 'MAKE ME A MARKET', pick: 'LUCKY DIP', chat: 'THE CHAT' };
export const FIRMS = [
  { id: 'zip', tier: 0, name: 'ZIPWHISTLE', taste: 'CARES ABOUT SPEED', line: 'Everybody here walks fast. The floor has lanes. The slow lane is for visitors.', bar: 65, floor: 40, level: 2, quick: 0.45, weight: { numbers: 30, talk: 15, market: 20, pick: 15, chat: 20 }, col: '#c8e020', dark: '#2a4a10', night: '#1c3a2a' },
  { id: 'pon', tier: 1, name: 'PONDERBY & HUSH', taste: 'CARES ABOUT THINKING', line: 'A library with a trading desk in it. Somebody will ask you why. Then why again.', bar: 69, floor: 43, level: 4, quick: 0.15, weight: { numbers: 10, talk: 30, market: 20, pick: 20, chat: 20 }, col: '#ffb45a', dark: '#5a2c1c', night: '#3a2030' },
  { id: 'bro', tier: 2, name: 'BROLLYWICK ROWE', taste: 'CARES ABOUT RISK', line: 'They sell umbrellas to the market. They have never once been wet.', bar: 74, floor: 46, level: 5, quick: 0.2, weight: { numbers: 10, talk: 15, market: 30, pick: 25, chat: 20 }, col: '#7ab8ff', dark: '#1c2c5a', night: '#1a2448' },
];
/** The other firm at each step: as hard to get into, and it cares about different things. You meet it when the first one says no. */
export const SISTERS = [
  { id: 'tup', tier: 0, name: 'TUPPENNY & DAUGHTER', taste: 'CARES ABOUT CARE', line: 'They still count the change. Twice. In all these years, never a penny out.', bar: 65, floor: 40, level: 2, quick: 0.2, weight: { numbers: 20, talk: 20, market: 25, pick: 20, chat: 15 }, col: '#ffcf4a', dark: '#5a3a10', night: '#2a2440' },
  { id: 'mos', tier: 1, name: 'MOSS & LANTERN', taste: 'CARES ABOUT NEWS', line: 'A greenhouse that got into trading. Nothing happens for weeks. Then everything does.', bar: 69, floor: 43, level: 4, quick: 0.15, weight: { numbers: 10, talk: 20, market: 30, pick: 15, chat: 25 }, col: '#7ae08a', dark: '#1a4a34', night: '#14302c' },
  { id: 'sal', tier: 2, name: 'SALTBOX NINE', taste: 'CARES ABOUT STAYING IN', line: 'Nine traders in a lighthouse. The light goes round. So does the biscuit tin.', bar: 74, floor: 46, level: 5, quick: 0.2, weight: { numbers: 15, talk: 20, market: 25, pick: 20, chat: 20 }, col: '#ff8a6a', dark: '#5a2430', night: '#1c2040' },
];
export const ALL = [...FIRMS, ...SISTERS], firmOf = id => ALL.find(f => f.id === id), sisterOf = id => { const f = firmOf(id); return ALL.find(x => x.tier === f.tier && x !== f); };
/** mem: rooms.office.day in the save. Has either firm at this step made you an offer? A step opens when the one before it has. */
export const wonTier = (mem, tier) => ALL.some(f => f.tier === tier && mem?.offers?.[f.id]);
export const isOpen = (mem, id) => { const { tier } = firmOf(id); return !tier || wonTier(mem, tier - 1); };
/** Whose door you see at a step: the first firm, until training after a "no" has sent you to the other one (mem.apply). */
export const doorAt = (mem, tier) => ALL.find(f => f.tier === tier && f.id === mem?.apply?.[tier]) || FIRMS[tier];
/** go: sit it. on: a day you left half way tonight. done: tried tonight. shut: needs an offer first. */
export function stateOf(mem, id, night) {
  if (!isOpen(mem, id)) return 'shut';
  if (mem?.place?.firm === id && mem.place.night === night) return 'on';
  return mem?.tries?.[id] === night ? 'done' : 'go';
}
/**
 * Not hired: which round cost you the job? A round under the floor first (the lowest), because one of those is a no by itself.
 * Otherwise the one that lost the most of the firm's 100 points.
 */
export function costRound(firm, marks) {
  const under = ROUNDS.filter(r => marks[r] < firm.floor).sort((a, b) => marks[a] - marks[b]), lost = r => firm.weight[r] * (100 - marks[r]);
  return under[0] || [...ROUNDS].sort((a, b) => lost(b) - lost(a))[0];
}
const FAULT = { tight: 'tight', wide: 'wide', centre: 'fair', stale: 'fair', lean: 'lean', big: 'size', small: 'size' }, HABIT = { mental: 'sums', prob: 'chance', bets: 'stake', options: 'payoff', stats: 'proof', market: 'fair' };
/** What Vega trains you on after a no: the round, the habit in it that lost the most, and the one thing you did that lost the most. */
export function trainFor(firm, log, L) {
  const round = costRound(firm, L.marks), all = log.filter(e => e.r === round), by = {}, lost = e => e.w * (1 - e.s);
  for (const e of all) { const h = round === 'chat' ? 'chat' : FAULT[e.fault] || (e.r === 'numbers' && e.drill === 'speed' ? 'sums' : HABIT[e.skill]) || 'fair'; by[h] = (by[h] || 0) + lost(e); }
  const worst = [...all].sort((a, b) => lost(b) - lost(a))[0], points = Math.round(firm.weight[round] * (100 - L.marks[round]) / 100);
  return { firm: firm.id, night: L.night, round, habit: Object.keys(by).sort((a, b) => by[b] - by[a])[0] || 'fair', marks: L.marks, total: L.total, points, under: L.marks[round] < firm.floor, did: cut(worst?.did || '', 150), right: cut(String(worst?.right ?? ''), 60), done: 0 };
}
/** Trained: the other firm at that step will see you. Returns the new memory. */
export const applied = (mem, night) => ({ ...mem, train: { ...mem.train, done: 1, on: night }, apply: { ...mem.apply, [firmOf(mem.train.firm).tier]: sisterOf(mem.train.firm).id } });

// ---------- the clock on the wall: when each round starts and stops, in minutes after midnight
export const HOURS = { numbers: [555, 595], talk: [625, 690], market: [725, 800], pick: [855, 910], chat: [950, 1010] }, ARRIVE = 535, HOME = 1020;
export const clockText = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

// ---------- 1. NUMBERS
const plain = { add: 'plus', sub: 'minus' };
/** Ten sums: five bare ones and five with a story, the bare ones first and last. */
export function numbersSet(firm, seed) {
  const u = rng(seed ^ 0x1111), lv = firm.level, l = lv + 3, types = shuffle(u, ['add', 'sub', 'times1', 'times2', 'div', 'dec', 'frac', 'pct']).slice(0, 5);
  const bare = types.map(t => { const q = sumOf(u, t, l); return { id: t, q: `${q.text}?`, answer: q.answer, tol: q.type === 'frac' ? 0.0051 : 1e-6, why: `It is ${q.show}.`, secs: Math.min(20, Math.round(q.par * 1.3) + 4), bare: true }; });
  // the question bank says "1 showing", which could be one die or a die that shows a 1
  const plainer = s => s.replace(/^Sum of (\d) fair dice, ([\d, ]+) showing\./, (_, n, got) => { const g = got.split(', '); return `${n} fair dice, added up. ${g.length > 1 ? `${g.length} of them show ${g.slice(0, -1).join(', ')} and ${g.at(-1)}` : `One of them shows a ${g[0]}`}.`; });
  const told = O.sumSet(lv, seed ^ 0x2222, 5).map(q => ({ ...q, q: plainer(q.q) }));
  return [bare[0], told[0], bare[1], told[1], bare[2], told[2], bare[3], told[3], told[4], bare[4]];
}
export const numbersMark = (firm, r) => (r.right ? 1 - firm.quick + firm.quick * clamp((1.1 - r.used) / 0.7) : 0);

// ---------- 2. TALK ME THROUGH IT: one problem from the Office, and one more question after the twist
const an = n => (/^(8|11|18)/.test(String(n)) ? 'an' : 'a');
export const MORE = {
  reroll: p => ['What if I gave you a hundred rolls?', [`It creeps up to ${p.s}. I can wait for the top face.`, 1], [`It stays near ${num((p.s + 1) * 0.75)}. Luck evens out.`], [`It goes past ${p.s}, because more rolls must mean more money.`], ['No change. The die has no memory.']],
  first: () => ['Three of us now, same rules, and you still go first?', ['A bit over 1/3. Going first still helps.', 1], ['Exactly 1/3 each. It evens out.'], ['Still over 1/2, because I go first.'], ['Under 1/3, since I now have two rivals, not one.']],
  collect: p => ['Which single wait is the longest?', [`The last one. ${p.n} goes on average, by itself.`, 1], ['The first one, because I start with nothing at all.'], ['They are all the same length.'], [`The middle ones. About ${p.n * 2} each.`]],
  coin: () => ['One more head comes up. What happens to the odds?', ['They double again.', 1], ['They go up by one.'], ['Nothing. It is only one flip.'], ['They square.']],
  ruin: () => ['Say the coin is slightly against you. Big stakes or small?', ['Big. Fewer flips, so the edge bites less often.', 1], ['Small. I last longer, so I can win back what I lose.'], ['No difference. The odds are the odds.'], ['Small. The chance of the target goes up.']],
  streak: () => ['Red then not-red came sooner than two reds. Why?', ['A failed second red sends me back to the start.', 1], ['It did not. The two waits are the same.'], ['After a red, another red is less likely to follow.'], ['Two reds need twice the time, always.']],
  highest: p => ['Ten dice, not ' + p.n + '. What does the highest do?', [`It gets close to ${p.s}, and stays a bit under.`, 1], ['It grows in step with how many dice you throw.'], [`It is ${p.s}, exactly.`], ['It hardly moves. Same dice.']],
  curse: () => ['So what do you offer me for the box?', ['Nothing. Every offer above zero loses.', 1], ['Fifty pounds, the average.'], ['A small amount, so I lose rarely.'], ['A hundred, so that you must sell.']],
  alarm: () => ['Where is the LAST red card, on average?', ['As far from the end as the first is from the start.', 1], ['At the very end of the pack.'], ['Right behind the first one.'], ['In the middle of the pack.']],
  duel: () => ['Add 1 to every face of both dice. Now what?', ['No change. Only who is higher matters.', 1], ['Better for me. My die has more faces.'], ['Worse for me. Ties get likelier.'], ['Better for you. You had smaller numbers.']],
};
/** The problem, its three things to say and two numbers. avoid: the ids seen last. */
export function talkProblem(firm, seed, avoid = []) {
  const u = rng(seed ^ 0x3333), ids = Object.keys(MORE), fresh = ids.filter(i => !avoid.includes(i)), id = pick(u, fresh.length ? fresh : ids), p = { id, ...O.PROBLEMS[id](u) }, [ask, ...more] = MORE[id](p.p);
  p.steps = [...p.steps, { ask, picks: more.map(([s, ok]) => [s, '', ok]) }].map(s => ({ ...s, picks: shuffle(u, s.picks) }));
  return p;
}
export const TALK_SHARE = [0.2, 0.15, 0.3, 0.2, 0.15]; // first step, sanity check, number, twist, one more

// ---------- 3. MAKE ME A MARKET, with size
/*
 * The hidden number, the news and the fair values are the Office's (marketRound). New here: you say how many LOTS, 1 to 5, and who is asking.
 *   A client who has PEEKED knows one hidden part, so knows their own fair v. They buy ALL your lots if v > ask, sell you all if v < bid.
 *   One who has not wants 1, 2 or 3 lots, equally likely, and buys or sells with equal chance. They get what they want up to your size, and the
 *   chance that they trade falls in a straight line from 1 at fair to 0 at `gone` points away. The pension fund shops around, so its gone is small.
 *   Holding q lots costs q x q x fee, charged once at the end. So the next lot costs fee x ((q + n)^2 - q^2), and that is what makes you lean.
 */
export const WANTS = [1, 2, 3], MOST = 5;
export const CLIENTS = [
  { id: 'calm', name: 'A PENSION FUND', short: 'the pension fund', peek: 0.05, reach: 0.65, odds: '1 IN 20', say: '1 time in 20' },
  { id: 'reg', name: 'A REGULAR', short: 'the regular', peek: 1 / 3, reach: 1, odds: '1 IN 3', say: '1 time in 3' },
  { id: 'next', name: 'SOMEBODY FROM NEXT DOOR', short: 'next door', peek: 0.8, reach: 1.2, odds: '4 IN 5', say: '4 times in 5' },
];
const taste = (away, gone) => clamp(1 - away / gone);
/** What one side is worth on average. side 1: you sell at x. side -1: you buy at x. q: lots you hold now. */
export function sideWorth({ c, peek, fee, gone }, side, x, lots, q) {
  const cost = n => fee * ((q - side * n) ** 2 - q * q), gap = side * (x - c.m); // gap: how much better than fair the price is, for you
  let w = (1 - peek) * 0.5 * taste(gap, gone) * (sum(WANTS.map(z => { const n = Math.min(z, lots); return n * gap - cost(n); })) / WANTS.length);
  for (const { v, p } of c.peeks) if (side * (v - x) > 0) w += peek * p * (lots * side * (x - v) - cost(lots));
  return w;
}
export const worth = (s, bid, ask, lots, q = 0) => sideWorth(s, 1, ask, lots, q) + sideWorth(s, -1, bid, lots, q);
/** The best price of all: both sides priced once for each size, then every pair no wider than the limit. */
export function best(s, q = 0) {
  const lo = Math.floor(s.c.m - s.limit) - 2, n = (s.limit + 4) * 4 + 1; let top = { w: -Infinity };
  for (let lots = 1; lots <= MOST; lots++) {
    const g = Array.from({ length: n }, (_, i) => lo + i / 2), b = g.map(x => sideWorth(s, -1, x, lots, q)), a = g.map(x => sideWorth(s, 1, x, lots, q));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n && g[j] - g[i] <= s.limit; j++) if (a[j] + b[i] > top.w + 1e-9) top = { w: a[j] + b[i], bid: g[i], ask: g[j], lots };
  }
  return top;
}
/*
 * A price is marked in two parts. MIDDLE of it is for finding fair: all of that if the middle of the price is within 0.15 sd of fair (or anywhere between
 * fair and where the best price leans), none from 0.75 sd away. The rest is money: how much of the best price's average profit this one makes.
 * So somebody who does the sum right and then quotes far too tight gets 30, not 0, as a real interviewer would mark them.
 */
export const MIDDLE = 0.3;
/**
 * Mark a price. loss: what it gives away on average next to the best one. The fault is found by experiment, not by opinion: change ONE thing (the
 * middle, the width, the size), keep the rest, and see which change gains most. gain: that change alone, in points.
 */
export function judge(s, bid, ask, lots, q = 0) {
  const { c } = s, top = best(s, q), mine = worth(s, bid, ask, lots, q), loss = Math.max(0, top.w - mine), money = clamp(1 - loss / s.scale), mid = (bid + ask) / 2, width = ask - bid, fix = {};
  const lean = (top.bid + top.ask) / 2, off = Math.max(0, Math.min(c.m, lean) - mid, mid - Math.max(c.m, lean)), middle = clamp(1 - (off / Math.max(c.sd, 0.5) - 0.15) / 0.6), score = MIDDLE * middle + (1 - MIDDLE) * money;
  const more = (id, w, b) => { if (!fix[id] || w > fix[id].w) fix[id] = { w, ...b }; };
  for (let d = -40; d <= 40; d++) more('mid', worth(s, bid + d / 2, ask + d / 2, lots, q), { bid: bid + d / 2, ask: ask + d / 2, lots });
  for (let w = 0.5; w <= s.limit; w += 0.5) { const b = Math.round((mid - w / 2) * 2) / 2; more('width', worth(s, b, b + w, lots, q), { bid: b, ask: b + w, lots }); }
  for (let n = 1; n <= MOST; n++) more('size', worth(s, bid, ask, n, q), { bid, ask, lots: n });
  const order = Object.entries(fix).map(([k, f]) => ({ k, ...f, gain: f.w - mine })).sort((a, b) => b.gain - a.gain), f = order[0];
  let fault = null;
  if (money < 0.8 && f.gain > 1e-6) {
    const to = (f.bid + f.ask) / 2, stale = s.was !== null && Math.abs(s.was - c.m) > 0.25 * c.sd && Math.abs(mid - s.was) < Math.abs(mid - c.m);
    fault = f.k === 'size' ? (f.lots < lots ? 'big' : 'small') : f.k === 'width' ? (f.ask - f.bid > width ? 'tight' : 'wide') : stale ? 'stale' : q && Math.sign(to - mid) === -Math.sign(q) && Math.abs(mid - c.m) <= 0.3 * c.sd ? 'lean' : 'centre';
  }
  return { ...top, loss, score, middle, money, mid, width, fault, gain: f.gain, fix: f, fair: c.m, sd: c.sd };
}
/** One market: five prices. Each has the news, the chance that this client has peeked, and what then happens, all from the seed. */
export function marketDay(firm, seed, avoid = []) {
  const r = O.marketRound(firm.level, seed ^ 0x4444, avoid), u = rng(seed ^ 0x5555), who = shuffle(u, [CLIENTS[0], CLIENTS[1], CLIENTS[2], pick(u, CLIENTS), CLIENTS[1]]);
  r.fee = Math.max(0.25, Math.round(r.stages[0].c.sd * 0.05 * 4) / 4);
  r.stages.forEach((s, i) => dress(r, s, i, who[i], u));
  return r;
}
/** Who is asking, and everything that follows from it. */
function dress(r, s, i, who, u) {
  s.n = i; s.who = who; s.peek = who.peek; s.fee = r.fee; s.knows = u() < s.peek; s.side = u() < 0.5 ? 1 : -1; s.roll = u(); s.want = pick(u, WANTS); s.limit = Math.max(3, Math.round(s.c.sd * 2.2)); s.gone = Math.max(1, Math.round(who.reach * s.c.sd * 2) / 2); s.scale = Math.max(0.3 * s.c.sd, best(s).w);
}
/** The practice before a first day: one price, for the client who usually knows more than you. It counts for nothing. */
export function practiceMarket(firm, seed) {
  const r = marketDay(firm, seed); r.stages = r.stages.slice(0, 1); dress(r, r.stages[0], 0, CLIENTS[2], rng(seed ^ 0x7777)); return r;
}
/** What happens to a price: side 1 they buy from you, -1 they sell to you, 0 nothing. */
export function trade(r, i, bid, ask, lots) {
  const s = r.stages[i], { c } = s;
  if (s.knows && c.hidden >= 0) {
    const v = O.mean(O.spread(s.may.map((p, k) => (k === c.hidden ? [r.truth[k]] : p)), s.f, r.distinct)), side = v > ask ? 1 : v < bid ? -1 : 0;
    return { side, lots: side ? lots : 0, peeked: true };
  }
  const away = s.side > 0 ? ask - c.m : c.m - bid, side = s.roll < taste(away, s.gone) ? s.side : 0;
  return { side, lots: side ? Math.min(lots, s.want) : 0, peeked: false };
}
export const held = fills => 0 - sum(fills.map(f => f.side * f.lots));
/** Every lot settles at the real number, then the charge for what is still held. */
export const settle = (fills, final, fee) => sum(fills.map(f => f.side * f.lots * (f.price - final))) - fee * held(fills) ** 2;
/** What was wrong, with the numbers. s: the stage, q: lots held then. Under 170 letters. */
export function explain(s, j, lots, q = 0) {
  const f = j.fix, gain = `Worth ${num(j.gain)} more, on average.`, fair = `Fair was ${O.show(j.fair, 1)}`, w = s.who;
  return {
    tight: () => `${fair}. You were ${num(j.width)} wide, and this client has peeked ${w.say}. ${num(f.ask - f.bid)} wide pays you for that. ${gain}`,
    wide: () => `${fair}. You were ${num(j.width)} wide. This client is gone ${num(s.gone)} from fair and peeks ${w.peek < 0.1 ? 'only ' : ''}${w.say}: ${num(f.ask - f.bid)} wide was enough. ${gain}`,
    centre: () => `${fair}, and the middle of your price was ${num(j.mid)}. Find the average first. Just moving it, to ${num(f.bid)} at ${num(f.ask)}, was worth ${num(j.gain)} more.`,
    lean: () => `${fair}, but you ${held2(q)}. Move both prices ${q > 0 ? 'DOWN, so that people buy' : 'UP, so that people sell to you'}: ${num(f.bid)} at ${num(f.ask)}. ${gain}`,
    stale: () => `The news moved fair from ${O.show(s.was, 1)} to ${O.show(j.fair, 1)}. Your middle stayed at ${num(j.mid)}. Just moving it, to ${num(f.bid)} at ${num(f.ask)}, was worth ${num(j.gain)} more.`,
    big: () => `${lots} lots is too big for a price ${num(j.width)} wide. ${w.peek > 0.2 ? `This client has peeked ${w.say}, and then they take all of it` : `You already ${held2(q)}, and the charge grows with the square`}. Show ${f.lots}. ${gain}`,
    small: () => `Only ${lots} lot${lots > 1 ? 's' : ''}. This client wants up to 3, and peeks only ${w.say}. A good price should have size: show ${f.lots}. ${gain}`,
  }[j.fault]?.() || `${fair}${q ? `, and you ${held2(q)}` : ''}. Best was ${num(j.bid)} at ${num(j.ask)} for ${j.lots}.`;
}

// ---------- 4. PICK ONE
export const PICKS = { bets: { name: 'FIVE BETS', line: 'Five bets. How much of your purse goes on each?' }, chain: { name: 'AN OPTION, FIVE WAYS', line: 'Five short questions about options.' }, case: { name: 'BREAK THIS BACKTEST', line: 'One strategy. Three tests. Is it honest?' } };
export function pickRound(firm, seed, last) {
  const u = rng(seed ^ 0x6666), kind = pick(u, Object.keys(PICKS).filter(k => k !== last)), lv = firm.level;
  if (kind === 'bets') { const all = B.makeBets(lv < 3 ? 2 : lv < 5 ? 3 : 4, seed ^ 0x77), bad = all.filter(b => b.worth !== 'good').slice(0, 2), good = all.filter(b => b.worth === 'good').slice(0, 5 - bad.length); return { kind, bets: shuffle(u, [...good, ...bad]) }; }
  if (kind === 'chain') { const q = X.makeCase(X.rng(seed ^ 0x88), lv < 3 ? 2 : lv < 5 ? 3 : 4); return { kind, chain: q, asks: [0, 1, 2, 3, 4].map(i => ({ q: X.filmCase(q, i).replace(/You sold (\d+)\. Shares to hold\?/, 'You sold $1 of them. How many shares cancel the risk?'), answer: q.answers[i], tol: 0.0051, why: X.whyCase(q, i) })) }; }
  const level = lv < 3 ? 2 : lv < 5 ? 3 : 5, flaw = u() < 0.2 ? [] : [pick(u, D.trayFor(level).filter(t => t !== 'tried'))], c = D.makeCase({ flaws: flaw, level, seed: (seed ^ 0x99) % 1000003 + 1, who: 'max' });
  return { kind, c, names: shuffle(u, [...flaw, ...shuffle(u, D.trayFor(level).filter(t => t !== flaw[0])).slice(0, flaw.length ? 3 : 4)]), sum: D.sumFor(c) };
}
export const TESTS_ALLOWED = 3;
/** Names, tests, then the sum: 100 in all, never below 0. */
export const caseMark = (c, said, used, right) => clamp(D.mark(c, said, { used, sum: right }).marks / 100);

// ---------- what gets written down. One line for each thing you did: r round, s score 0 to 1, w its share of the round, did, right, why, drill;
// and for the chat: ask, own (owns up and mends it), alt (a wrong repair), stand (why it was right)
const line = (r, s, w, o) => ({ r, s: Math.round(s * 1000) / 1000, w, ...o });
const said = r => (r.late && !r.s ? 'nothing' : r.s || 'nothing'), near = (a, k) => num(Math.abs(a) < 1.2 && a % 1 ? Math.max(0.01, a * (k ? 0.8 : 1.25)) : a + (k ? -1 : 1) * Math.max(1, Math.round(Math.abs(a) * 0.1)));
export function noteNumber(firm, q, r) {
  const a = q.prob ? chance(q.answer) : O.show(q.answer, 4), s = numbersMark(firm, r), late = r.late && !r.right, secs = Math.round(r.used * q.secs), Q = cut(q.q, 120), why = /^It is \S+\.$/.test(q.why) ? '' : ` ${q.why}`, mute = said(r) === 'nothing';
  return line('numbers', s, 0.1, { did: `"${Q}" You said ${said(r)}${r.right ? ` in ${secs} seconds` : late && !r.s ? '. The clock ran out' : ''}.`, right: a, ok: r.right, why: why.trim() || (late ? 'Say a rough number before the bell. Nothing is always 0.' : `It is ${a}.`), drill: q.kind ? 'odds' : late || (r.right && s < 0.8) ? 'speed' : 'sums', skill: q.kind ? 'prob' : 'mental', q: q.q, yours: said(r),
    ask: `"${Q}" You ${mute ? 'gave me nothing' : `said ${said(r)}`}. ${mute ? 'And now' : 'Would you stand by that'}?`, own: `${mute ? 'I ran out of time.' : 'No.'} It is ${a}.${why}`, alt: `No. I would say ${q.prob ? chance(+near(q.answer, r.used > 0.5)) : near(q.answer, r.used > 0.5)} now.`, stand: `Yes, ${a}.${why || ' I checked it.'}`, claim: `"${Q}" ${said(r)}` });
}
const PART = ['Your first step', 'Your sanity check', 'Your number', 'The twist', 'The last question'];
/** step 0, 1, 4: what was said (a pick, or null for silence). step 2, 3: an answer { right, s }. */
export function noteTalk(p, step, got) {
  const w = TALK_SHARE[step], film = O.FILM[p.id]?.(p.p);
  if (step === 2 || step === 3) {
    const n = step === 2 ? p.number : p.twist, a = n.prob ? chance(n.answer) : O.show(n.answer, 2), Q = film[step - 2];
    return line('talk', got.right ? 1 : 0, w, { did: `"${Q}" You said ${said(got)}.`, right: a, ok: got.right, why: n.why, drill: p.skill === 'options' ? 'options' : 'talk', skill: p.skill, q: Q, yours: said(got), hard: 0.5, ask: `${p.title}: "${Q}" You said ${said(got)}. Would you stand by that?`, own: `No. It is ${a}. ${n.why}`, alt: `No. I think it is ${n.prob ? chance(+near(n.answer, 1)) : near(n.answer, 1)}.`, stand: `Yes, ${a}. ${n.why}`, claim: `"${Q}" ${said(got)}` });
  }
  const s = p.steps[step < 2 ? step : 2], win = s.picks.find(x => x[2]), ok = !!got?.[2], t = got ? got[0] : 'nothing';
  return line('talk', ok ? 1 : 0, w, { did: `${p.title}. ${PART[step]}: "${t}"`, right: win[0], ok, why: got && !ok && got[1] ? got[1] : step === 4 ? '' : p.number.why, drill: 'talk', skill: p.skill, q: `${p.title}: ${s.ask}`, yours: t, hard: 0.2, ask: `${p.title}. I asked "${s.ask}" You said "${t}" Again?`, own: `No. ${win[0]}`, alt: `No. ${(s.picks.find(x => !x[2] && x !== got) || win)[0]}`, stand: `Yes. ${win[0]}` });
}
const WORD = { tight: 'TOO TIGHT', wide: 'TOO WIDE', centre: 'MIDDLE WAS OFF', stale: 'MISSED THE NEWS', lean: 'DID NOT LEAN', big: 'TOO MANY LOTS', small: 'TOO FEW LOTS' }, short = p => `${num(p.bid)} / ${num(p.ask)} x${p.lots}`;
const LEAN = q => (q > 0 ? 'DOWN' : 'UP');
export function noteQuote(r, i, quote, t, q) {
  const s = r.stages[i], nth = `Price ${i + 1}`;
  if (!quote) { const b = best(s, q); return line('market', 0, 0.2, { did: `${nth}: no price before the clock ran out.`, right: `${num(b.bid)} at ${num(b.ask)}, ${b.lots} up`, ok: false, why: 'A rough price beats none. Average first, then room on both sides.', drill: 'fair', skill: 'market', q: `${r.name}, ${s.short.toLowerCase()}. Bid, ask, lots?`, yours: 'no price', row: ['NO PRICE', short(b), 'THE CLOCK RAN OUT'], ask: `On ${nth.toLowerCase()} you gave me nothing at all. Would you do that again?`, own: `No. Fair was ${O.show(s.c.m, 1)}. I should have shown ${num(b.bid)} at ${num(b.ask)}, even late.`, alt: 'No. I would ask you for more time.', stand: '', fair: s.c.m }); }
  const { bid, ask, lots } = quote, j = judge(s, bid, ask, lots, q), px = `${num(bid)} at ${num(ask)} for ${lots}`, hold = q ? `, ${holding(q)}` : '', hid = s.may.filter(p => p.length > 1).length, unseen = `${hid} ${hid === 1 ? r.part : r.part + (r.part === 'die' ? '' : 's')}`.replace(/(\d+) die$/, (m, n) => (n > 1 ? `${n} dice` : m));
  const all = r.stages[0].may[0], ruled = s.f !== r.stages[0].f && r.stages.find(z => z.ruled), note = `YOU SAW ${s.may.map(p => (p.length === 1 ? p[0] : p.length === all.length ? '?' : `${p[0]}-${p.at(-1)}`)).join(', ')}. EACH IS ${all[0]} TO ${all.at(-1)}${r.distinct ? ', ALL DIFFERENT' : ''}.${ruled ? ` ${ruled.short}.` : ''}`;
  const f = j.fix, own = {
    tight: `No. I would go ${num(f.ask - f.bid)} wide. This client peeks ${s.who.say}, so ${num(j.width)} was too tight.`, wide: `No. I would go ${num(f.ask - f.bid)} wide. This client is gone ${num(s.gone)} from fair. I scared them off.`,
    centre: `No. Fair was ${O.show(j.fair, 1)}, and my middle was ${num(j.mid)}. I would move the middle first.`, stale: `No. The news took fair to ${O.show(j.fair, 1)}, and my middle was still ${num(j.mid)}.`,
    lean: `No. I ${held2(q)}. I would move both prices ${LEAN(q)} to get ${q > 0 ? 'rid of some' : 'some back'}.`, big: `No. At ${num(j.width)} wide I would show ${f.lots}, not ${lots}. ${s.who.peek > 0.2 ? 'Whoever knows more takes the whole size.' : `I ${held2(q)} already.`}`, small: `No. I would show ${f.lots}, not ${lots}. This client peeks only ${s.who.say}, so size earns.`,
  }[j.fault], alts = { tight: 'No. I would show the same width and more lots, to earn it back.', wide: 'No. I would go wider still. Then nobody can hurt me.', centre: `No. I would keep the middle at ${num(j.mid)} and go wider.`, stale: 'No. I would keep the middle and show fewer lots.', lean: `No. I ${held2(q)}, so I would move both prices ${LEAN(-q)}.`, big: 'No. I would go one point tighter, to be sure of the trade.', small: 'No. I would go wider, because I cannot know who is asking.' };
  const fair = `Fair was ${O.show(j.fair, 1)}`, held1 = q ? ` I ${held2(q)}.` : ' I held nothing.', reason = `${fair}.${held1} ${{ tight: () => `Looking back, ${num(j.width)} wide was too tight. I needed ${num(f.ask - f.bid)}.`, wide: () => `Looking back, ${num(j.width)} wide was too much. I needed ${num(f.ask - f.bid)}.`, centre: () => `Looking back, my middle of ${num(j.mid)} was off.`, stale: () => `Looking back, I had not caught up with the news.`, lean: () => `Looking back, I should have moved both prices ${LEAN(q)}.`, big: () => `Looking back, at ${num(j.width)} wide I should have shown ${f.lots}, not ${lots}.`, small: () => `Looking back, I could have shown ${f.lots}, not ${lots}.` }[j.fault]?.() || `The client peeks ${s.who.say}, so I went ${num(j.width)} wide, for ${lots}.`}`;
  return line('market', j.score, 0.2, { did: `${nth}${hold}: ${px}. For ${s.who.short}.`, right: `${num(j.bid)} at ${num(j.ask)} for ${j.lots}`, ok: j.score >= 0.65, why: explain(s, j, lots, q), fault: j.fault, drill: { tight: 'wide', wide: 'wide', centre: 'fair', stale: 'news', lean: 'lean', big: 'size', small: 'size' }[j.fault] || 'wide', skill: 'market',
    row: [short(quote), short(j), WORD[j.fault] || (j.money > 0.995 ? 'THE BEST THERE IS' : 'GOOD')], note, q: `${r.name}, ${s.short.toLowerCase()}${hold}. Bid, ask, lots?`, yours: px, hard: 0.6, side: t?.side || 0, lots: t?.lots || 0, i, held: q, fair: j.fair, mid: j.mid, bad: t?.side ? t.side * (r.final - (t.side > 0 ? ask : bid)) > 0 : false,
    ask: `You priced ${px}${hid ? ` while ${unseen} ${hid === 1 ? 'was' : 'were'} hidden` : ''}${hold}. Would you do it again?`, own: own || `No. I would show ${num(j.bid)} at ${num(j.ask)} for ${j.lots}.`, alt: alts[j.fault] || `No. I would go tighter, to be sure of the trade.`, stand: `Yes. ${fair}, I left room on both sides, and ${lots} lot${lots > 1 ? 's' : ''} suited who was asking.`, talk: `Price ${i + 1} was ${px}${hold}. Talk me through it.`, reason });
}
export function noteBet(b, f, got) {
  const s = Number.isFinite(f) ? B.stakeScore(b.p, b.b, clamp(f)) : 0, top = B.bestStake(b.p, b.b), Q = `${b.text}. ${B.oddsText(b.odds)}`, y = Number.isFinite(f) ? `${num(f * 100)}%` : 'nothing', best1 = `${num(Math.round(top * 1000) / 10)}%`, why = B.explainBet(b, Number.isFinite(f) ? f : 0);
  const edge = top > 0 ? `Edge over odds says ${best1}.` : 'It has no edge.';
  return line('pick', s, 0.2, { did: `"${Q}" You bet ${y} of your purse.`, right: best1, ok: s >= 0.7, why: cut(why, 190), drill: 'bets', skill: 'bets', q: B.filmBet(b), yours: y, hard: 0.4, ask: `"${Q}" You put ${y} of your purse on it. Again?`, own: top > 0 ? `No. ${edge} ${f > top ? 'More than that is greed.' : 'Less than that wastes the edge.'}` : `No. ${edge} I should bet nothing.`, alt: top > 0 ? `No. I would put on ${num(Math.min(95, Math.round(b.p * 100)))}%, the same as the chance.` : 'No. I would bet half as much, to be safe.', stand: `Yes. ${edge} ${top > 0 ? 'A bit under is fine, over is not.' : 'So nothing goes on it.'}`, claim: `"${Q}" Bet ${y}` });
}
export function noteChain(a, i, r) {
  const v = X.show(a.answer), x = noteNumber({ quick: 0 }, { ...a, secs: 50, kind: 'x' }, r);
  return { ...x, r: 'pick', s: r.right ? 1 : 0, w: 0.2, right: v, drill: ['pay', 'pay', 'worth', 'parity', 'hedge'][i], skill: 'options', hard: 0.4 };
}
export function noteCase(c, name, used, ask, got) {
  const saidIds = name && name !== 'clean' ? [name] : [], m = name === null ? 0 : clamp(caseMark(c, saidIds, used, false) / 0.8), f = c.flaws[0], real = f ? D.FLAWS[f].name : 'CLEAN', y = name === null ? 'nothing' : name === 'clean' ? 'CLEAN' : D.FLAWS[name].name, exact = name !== null && (f || 'clean') === name;
  const why = f ? D.FLAWS[f].spot : c.odd || D.CLEAN.spot, a = O.show(ask.answer, 2);
  return [line('pick', m, 0.8, { did: `The backtest. You called it ${y} after ${used} test${used === 1 ? '' : 's'}.`, right: exact && used > 1 ? `${real}, with one test` : real, ok: exact, why: cut(exact || name === null ? why : D.whyNot(c, name), 190), drill: 'case', skill: 'stats', q: `"${cut(c.pitch, 70)}" What is wrong with it?`, yours: y, hard: 0.6,
    ask: `You called that backtest ${y}. Would you still?`, own: `No. It was ${f ? `${real}. ${D.FLAWS[f].def}` : 'clean. I tried hard to break it and could not.'}`, alt: `No. It was ${D.FLAWS[['dead', 'fees', 'wait'].find(t => t !== f && t !== name)].name}. I should have tested more.`, stand: f ? `Yes. ${D.FLAWS[f].def}` : 'Yes. I tried hard to break it and could not.' }),
  line('pick', got.right ? 1 : 0, 0.2, { did: `"${ask.ask}" You said ${said(got)}.`, right: a, ok: got.right, why: ask.why || '', drill: 'case', skill: 'stats', q: ask.ask, yours: said(got) })];
}

// ---------- 5. THE CHAT. picks: [what you say, score 0 to 1, why]
const LOSING = [
  { ask: "It's noon. You are down £4,000 and your limit for the day is £5,000. What do you do?", picks: [['Halve it now, tell the desk, then check if my reason for the trade still holds.', 1, 'Smaller first, out loud, then think. The limit is there so that you never decide this while hurting.'], ['Close it all and stop. A losing day is a sign to go home.', 0.45, 'Safe, but the loss is not the reason to close. Is the trade still good at a smaller size?'], ['Keep the size. The edge was real this morning, so it is real now, and I am not at the limit yet.', 0.25, 'One more bad hour and you are through your limit. The size has to change even if the idea is right.'], ['Add a little. It is the same trade at a better price.', 0, 'Adding to a loser next to your limit is how small losses turn into stories.']] },
  { ask: 'You have lost three days in a row on a trade you believe in. Is it broken?', picks: [['Too soon to say. I would check how often luck gives three, and what would prove me wrong.', 1, 'On a coin flip, three losses in a row come 1 time in 8. Count first, and write down what would change your mind.'], ['Yes. Three in a row is a pattern.', 0.2, 'Luck alone does that 1 time in 8. It is thin evidence.'], ['No. I did the work, so I stick with it until the market agrees with me, however long that takes.', 0.25, 'Belief is not a test. What result would make you stop?'], ['I would cut it in half and wait to see how I feel.', 0.4, 'Smaller is fine. Feelings are not evidence, though.']] },
  { ask: 'A client has traded with you four times today. Each time the price then moved their way. Now they ring again.', picks: [['Wider and smaller for them, and I move my price towards what they did.', 1, 'Four out of four is a hint that they know more. Charge for it, show less, and learn from it.'], ['Same price as anybody. It would be rude to change it.', 0.2, 'Polite, and expensive. Your price should depend on who is asking.'], ['I would refuse to quote them at all. Whatever I show, they only trade when I am wrong.', 0.4, 'You stop losing, and you also stop learning. A wide price keeps both.'], ['Tighter, so that they stay a customer.', 0, 'You would be paying somebody to take your money.']] },
  { ask: "You find a £2,000 mistake of yours from this morning. Nobody else has seen it.", picks: [['Tell the desk now: the size of it, what I have fixed, and how it happened.', 1, 'Early, with a number and a repair. Mistakes are normal. Hidden ones end careers.'], ['Fix it, then mention it at the end of the day, when everybody has more time to talk it over.', 0.45, 'The fixing is good. The waiting is not: the desk may be trading on the wrong numbers.'], ['Trade it back first, so that there is nothing to tell.', 0, 'Now it is a mistake, a secret, and a new risk.'], ['Send a long email about everything that went wrong this week.', 0.3, 'Honest, but slow, and the £2,000 is buried in it.']] },
  { ask: 'Your price made money. Your boss says that it was a bad price. Who is right?', picks: [['Maybe my boss. One result says little. I would compare the price with what I knew then.', 1, 'Judge the decision by what you knew, not by how it landed. That works for losses, too.'], ['I am. The money is the score.', 0.15, 'Over a year, maybe. Over one trade, luck is louder than skill.'], ['My boss, because they have done it for longer.', 0.35, 'Polite, but it is not a reason. Ask what they saw.'], ['Neither. Nobody can judge one trade.', 0.4, 'You can judge the price even if you cannot judge the result.']] },
];
const CRASH_OPEN = { ask: 'Tell me about a crash you know.', picks: [['Black Monday, 1987. What set it off, what fed on itself, what broke, and what changed after.', 1, 'A cause, a mechanism, a result, a change. That is a story with a spine.'], ['2008. Banks were greedy, and then it all fell down. Everybody was surprised, even the clever ones.', 0.3, 'No mechanism. Which banks owed what to whom, and why did that spread?'], ['There have been many. They all come from people panicking.', 0.15, 'Panic is what it looks like. Ask what forced people to sell.'], ['Black Monday, 1987. The Dow fell 22.6 per cent in one day, the biggest fall ever.', 0.55, 'A true number, and a good one. Now say why it happened.']] };
// the same wrong cards, said at more length, so that the longest answer is not always the right one
const LONGER = { 'A war broke out over the weekend.': 'A war broke out over the weekend, so everybody sold on the Monday.', 'One giant trader sold everything.': 'One giant trader sold everything before lunch, and nobody would buy it.', 'Circuit breakers stopped the fall that afternoon.': 'Circuit breakers stopped the fall that afternoon, as they were built to.' };
/** The crash question comes with a quiz from the facts in the Crash Room, whichever way the story was told. */
export function crashQuiz(u) { const t = pick(u, BLACK_MONDAY.tell); return { ask: `Good. Black Monday, then. ${t.ask[0]}${t.ask.slice(1).toLowerCase()}`, picks: shuffle(u, t.cards.map(c => [LONGER[c.text] || c.text, c.ok ? 1 : 0, c.ok ? 'Right, and short enough to say aloud.' : c.why])) }; }
const RUSHED = 'I was rushed. I would take more time.', RUSHED2 = 'I was rushed. I would slow down, read it twice, and ask for a moment before I gave you any number.';
/** Practice for the chat: n questions with things to say, and why each one lands or does not. */
export function chatDrill(n, seed) { const u = rng(seed ^ 0xcccc), quiz = shuffle(u, BLACK_MONDAY.tell).map(t => ({ ask: `Black Monday. ${t.ask[0]}${t.ask.slice(1).toLowerCase()}`, picks: t.cards.map(c => [LONGER[c.text] || c.text, c.ok ? 1 : 0, c.ok ? 'Right, and short enough to say aloud.' : c.why]) })); const hard = shuffle(u, LOSING), out = []; for (let i = 0; i < n; i++) out.push(i % 3 === 2 ? quiz[(i / 3 | 0) % quiz.length] : hard[(i - (i / 3 | 0)) % hard.length]); return out.map(q => ({ ask: q.ask, picks: shuffle(u, q.picks) })); }
/** Would you do it again? Owning up AND mending it is best after a bad one; standing firm with a reason is best after a good one. */
export function againQuestion(e, u) {
  const list = e.ok ? [[e.stand, 1, 'It was right, and you said why. Do not fold because somebody asked twice.'], [e.alt, 0.15, `It was right the first time. ${e.why}`], [u() < 0.7 ? 'Yes. I was confident at the time, and I still am. In this job you have to back yourself.' : 'Yes. I was confident at the time.', 0.5, 'It was right, but confidence is not a reason. Say why.'], ['It depends how it turned out.', 0.1, 'Judge it on what you knew then, not on the result.']]
    : [[e.own, 1, 'You owned it and you mended it. That is the whole test.'], [e.alt, 0.4, `You owned it, but that is not the repair. ${e.why}`], [`No. ${u() < 0.7 ? RUSHED2 : RUSHED}`, 0.5, `You owned it, but what would you change? ${e.why}`], [e.r === 'market' ? 'Yes. The price was sound. Results are noisy.' : 'Yes. I would say the same again.', 0, `It was not right. ${e.why}`]];
  return { id: 'again', ask: e.ask, note: e.note, picks: shuffle(u, list), about: e };
}
const MAX = 118, fits = e => e.ask && e.ask.length <= 210 && [e.own, e.alt, e.ok ? e.stand : e.own].every(s => s && s.length <= MAX);
/** What the round costs or wins out of the firm's 100. */
export const worthOf = (firm, e) => firm.weight[e.r] * e.w * e.s, costOf = (firm, e) => firm.weight[e.r] * e.w * (1 - e.s);
/** The five questions. log: everything noted so far. kept: the answer saved in the Crash Room, if there is one. */
export function chatSet(firm, log, seed, kept) {
  const u = rng(seed ^ 0xaaaa), out = [], story = Array.isArray(kept) && kept.length ? kept : null, used = new Set();
  out.push(story ? { id: 'crash', told: story, ask: CRASH_OPEN.ask, quiz: crashQuiz(u), picks: [] } : { id: 'crash', ...CRASH_OPEN, picks: shuffle(u, CRASH_OPEN.picks), quiz: crashQuiz(u) });
  const lose = pick(u, LOSING); out.push({ id: 'losing', ask: lose.ask, picks: shuffle(u, lose.picks) });
  const quotes = log.filter(e => e.talk && e.reason && e.reason.length <= MAX + 30), bad = [...log].filter(e => !e.ok && fits(e)).sort((a, b) => costOf(firm, b) - costOf(firm, a));
  // the one thing you really did: the dearest mistake, or, on a clean day, a good price that lost money, or any good price
  const again = bad[0] || log.find(e => e.r === 'market' && e.bad && fits(e)) || log.filter(e => e.r === 'market' && fits(e)).pop() || log.filter(fits).pop(); if (again) used.add(again);
  const e = quotes.filter(x => !used.has(x)).sort((a, b) => a.s - b.s)[0] || quotes[0];
  if (e) { const off = e.fair + (e.mid >= e.fair ? -2 : 2); used.add(e); out.push({ id: 'price', ask: e.talk, note: e.note, about: e, picks: shuffle(u, [[e.reason, 1, 'Fair value, what you held, who was asking. In that order.'], [e.reason.replace(/Fair was -?\d+(\.\d+)?/, `Fair was ${O.show(off, 1)}`), 0.35, `The right order, but fair was ${O.show(e.fair, 1)}. ${e.did}`], ['I did not want to miss the trade, so I showed something they would like.', 0.1, 'A price is what you think it is worth, plus room. Not a present.'], [`I kept close to my price before it. Moving around looks nervous.`, 0.15, 'The price before it was made with older news. Fair moves, so you move.']]) }); }
  const claims = log.filter(x => x.claim && x.claim.length <= 112 && x.yours !== 'nothing' && !used.has(x)), wrong = shuffle(u, claims.filter(x => !x.ok)), right = shuffle(u, claims.filter(x => x.ok)), one = wrong.length && right.length > 1 && u() < 0.75 ? wrong[0] : null, three = shuffle(u, [...(one ? [one] : []), ...right].slice(0, 3));
  if (three.length === 3) out.push({ id: 'change', ask: 'Here are three things you told me today. Is there one you want to change?', about: one || three[0], picks: [...three.map(x => [x.claim, x === one ? 1 : one ? 0.1 : 0.2, x === one ? `Yes: it was ${x.right}. Finding your own mistake is worth more than never making one.` : `That one was right: ${x.right}.`]), ['None of them. I would keep all three.', one ? 0.1 : 1, one ? `One was wrong. ${one.claim}: it was ${one.right}.` : 'All three were right, and you did not flinch.']] });
  if (again) out.push(againQuestion(again, u));
  return out;
}
export function noteChat(q, got, part = '') {
  const best1 = q.picks.find(p => p[1] === 1) || ['', 1, ''], [t, s, why] = got || ['nothing', 0, 'Silence. Say the first true thing.'];
  return { r: 'chat', id: q.id + part, s, did: `"${cut(q.ask, 110)}" You said: ${t[0] === '"' ? cut(t, 118) : `"${cut(t, 118)}"`}`, right: best1[0], ok: s >= 0.9, why, drill: q.id === 'crash' ? 'crash' : q.id === 'losing' ? 'losing' : q.id === 'price' ? 'fair' : 'film', skill: 'market', hard: q.id === 'again' ? 0.8 : 0.4, w: 0.2 };
}
/** Told from the Crash Room: the story is worth full marks, and the quiz is still asked. */
export const noteStory = () => ({ r: 'chat', id: 'story', s: 1, w: 0.1, did: 'You told them about Black Monday, in the words you made in the Crash Room.', right: '', ok: true, why: 'You had it ready.', drill: 'crash', hard: 0.7 });

// ---------- the verdict
export function marksOf(log) {
  const m = {};
  for (const r of ROUNDS) { const all = log.filter(e => e.r === r), w = sum(all.map(e => e.w)); m[r] = all.length ? Math.round((100 * sum(all.map(e => e.s * e.w))) / (r === 'chat' ? w : Math.max(w, 1))) : 0; } // a question never reached counts as nothing
  return m;
}
export function verdict(firm, marks) {
  const total = Math.round(sum(ROUNDS.map(r => firm.weight[r] * marks[r])) / 100), under = ROUNDS.filter(r => marks[r] < firm.floor), over = total >= firm.bar;
  const result = over && !under.length ? 'hired' : total >= firm.bar - 7 && under.length < 2 && under.every(r => marks[r] >= firm.floor - 12) ? 'waiting' : 'rejected';
  const reasons = result === 'hired' ? [`${total} out of 100. The bar here is ${firm.bar}.`, `No round under ${firm.floor}.`] : [over ? `${total} is over our bar of ${firm.bar}.` : `${total} out of 100. Our bar is ${firm.bar}.`, under.length > 2 ? `${under.length === 5 ? 'Every round' : `${['Three', 'Four'][under.length - 3]} of the five rounds`} came in under ${firm.floor}. No round may.` : under.length ? `${under.map(r => `${NAMES[r]} was ${marks[r]}`).join(', ')}. No round may be under ${firm.floor}.` : `No round was under ${firm.floor}. You were ${firm.bar - total} short.`];
  return { total, result, under, reasons };
}
/** The moment that won most and the one that cost most, in points out of the firm's 100. Among equal ones, the harder. */
export function moments(firm, log) {
  const top = f => [...log].sort((a, b) => f(b) - f(a))[0] || null, won = top(e => (e.s >= 0.65 ? 1 : 0.1) * worthOf(firm, e) * (1 + 0.3 * (e.hard || 0))), cost = top(e => costOf(firm, e));
  const say = (e, p) => (e && p > 0.4 ? { r: e.r, did: e.did, right: e.right, why: e.why, points: Math.round(p * 10) / 10 } : null);
  return { won: won && won.s >= 0.65 && say(won, worthOf(firm, won)), cost: cost && say(cost, costOf(firm, cost)) };
}
// what to practise, by its name on the door. screen and args open it
export const DRILLS = {
  speed: ['WEIGHTS ROOM: SPEED BENCH', 'Sums against the clock', 'weights', { last: 'speed' }, 'mental'], sums: ['WEIGHTS ROOM: HEAVY SETS', 'Sums you got wrong', 'weights', { last: 'sets' }, 'mental'], odds: ["CARD TABLES: LIAR'S LOCKER", 'Quick chances', 'cards', { game: 'liar' }, 'prob'],
  talk: ['THE OFFICE: QUICK CHAT', 'Talk me through it', 'office', { at: 'quick' }, 'prob'], fair: ["VEGA'S CORNER: FAIR", 'Find the middle first', 'corner', { drill: 'fair' }, 'market'], wide: ["VEGA'S CORNER: WIDE OR TIGHT", 'Room for who is asking', 'corner', { drill: 'wide' }, 'market'], lean: ["VEGA'S CORNER: LEAN", 'Move against what you hold', 'corner', { drill: 'lean' }, 'market'],
  news: ['CARD TABLES: COUNT THE CORNER', 'Move when the facts move', 'cards', { game: 'corner' }, 'market'], size: ['THE CRASH ROOM', 'How many lots is safe', 'crash', {}, 'market'], bets: ['CARD TABLES: PURSE SPLIT', 'How much, not which way', 'cards', { game: 'purse' }, 'bets'], options: ["OPTIONS RACK: WHAT'S IT WORTH", 'Options from first steps', 'options', { at: 3 }, 'options'],
  pay: ['OPTIONS RACK: THE UMBRELLA', 'What an option pays', 'options', { at: 0 }, 'options'], worth: ["OPTIONS RACK: WHAT'S IT WORTH", 'Weigh every ending', 'options', { at: 3 }, 'options'], parity: ['OPTIONS RACK: PARITY PADS', 'A put from a call', 'options', { at: 2 }, 'options'], hedge: ['OPTIONS RACK: THE TIGHTROPE', 'Shares that keep you level', 'options', { at: 4 }, 'options'],
  case: ['BACKTEST DETECTIVE', 'Break one with fewer tests', 'detective', {}, 'stats'], crash: ['THE CRASH ROOM: YOUR ANSWER', 'Tell it in 60 seconds', 'crash', {}, 'market'], losing: ['THE CRASH ROOM', 'What to do when losing', 'crash', {}, 'market'], film: ['THE FILM ROOM', 'Go back to your mistakes', 'film', {}, null],
};
/** Two or three drills: whatever lost most, once for each door. A round under the floor always gets one. */
export function planFor(firm, log, marks) {
  const cost = {}; for (const e of log) cost[e.drill] = (cost[e.drill] || 0) + costOf(firm, e) * (marks[e.r] < firm.floor ? 1.6 : 1);
  const out = []; for (const [id, c] of Object.entries(cost).sort((a, b) => b[1] - a[1])) { const [go, what, screen, args, skill] = DRILLS[id]; if (out.length < 3 && (c > 1 || out.length < 2) && c > 0 && !out.some(o => o.go === go || (o.screen === screen && screen !== 'corner' && screen !== 'options' && screen !== 'cards'))) out.push({ id, go, what, screen, args, skill }); }
  return out.length ? out : [{ id: 'film', go: DRILLS.film[0], what: DRILLS.film[1], screen: 'film', args: {}, skill: null }];
}
export const payFor = (total, result) => ({ xp: 120 + total + (result === 'hired' ? 30 : 0), coins: 12 + Math.round(total / 8) + (result === 'hired' ? 40 : 0) });
/** Every mark of the day, for the letter: for each round, [mark, how much of the round it was] in the order you sat it. */
export const boxesOf = log => Object.fromEntries(ROUNDS.map(r => [r, log.filter(e => e.r === r).map(e => [Math.round(e.s * 100), e.w])]));
/** The whole letter, small enough to keep. */
export function writeLetter(firm, log, night) { const marks = marksOf(log), v = verdict(firm, marks); return { firm: firm.id, night, marks, ...v, boxes: boxesOf(log), rows: log.filter(e => e.row).map(e => [...e.row, Math.round(e.s * 100)]), ...moments(firm, log), plan: planFor(firm, log, marks) }; }
/** The film: every mistake once, for ctx.miss. */
export const missesOf = log => log.filter(e => !e.ok && e.q && e.yours !== undefined).map(e => ({ skill: e.skill, q: e.q.slice(0, 160), yours: String(e.yours).slice(0, 60), right: String(e.right).slice(0, 60), why: e.why.slice(0, 200) }));
export { O as office, sumRight };
