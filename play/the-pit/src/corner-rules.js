// VEGA'S CORNER: the maths. Pure, seeded, no page code. Nothing here has rules of its own: who trades, what it costs, which price is
// best and what counts as a clean read all come from rules.js and rivals.js, so the corner can never teach something the ring denies.
//
// THE PLACE OF EACH DRILL IN THE RING
//   fair     the average total: dice showing + the average of each hidden die.  E[X + Y] = E[X] + E[Y], so dice are done one at a time.
//   wide     Lenny's clients. One who needs it pays up to about 2 beyond fair but hangs up past 2 wide. One who knows trades 3 lots
//            whenever he gains half a point or more, so a total he passes on is one that sits between your prices (or within a half of them).
//   lean     Jack's crowd. Holding q lots costs 0.65 x q x q at the bell, so a lot shed is worth 0.65 x (q x q - (q - 1) x (q - 1)).
//   follow   a client who knows bought at the ask, so the total is ask + 0.5 or more. Fair is now the average over what is left.
import { RIVALS, recordFor, createFight, worldsFor, chanceOfSum, outcomes, quoteValue, search, reasonFor } from './rules.js';

export const TICK = .5, EPS = 1e-9, DIE = 3.5, LEVELS = 5;
export const DRILLS = ['fair', 'wide', 'lean', 'follow'];
const sum = a => a.reduce((x, y) => x + y, 0);
/** One number from 0 to 1 after another, always the same for the same seed. */
export function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const from = (r, list) => list[Math.floor(r() * list.length)];
const roll = r => 1 + Math.floor(6 * r());

// ---------- what a price is worth
const LENNY = recordFor('lenny', 0), JACK = recordFor('jack', 0);
/** What this client might do to this price, by his own rule if he has one. The same choice rules.js makes. */
const actsOf = (view, w, bid, ask) => view.P.hooks?.outcomes ? view.P.hooks.outcomes(outcomes, w, bid, ask, view.pub, view.P, view) : outcomes(w, bid, ask, view.pub, view.P);
const chanceOfTell = (P, w, tell, turning = false) => (P.hooks?.tells ? P.hooks.tells(w, { beat: w.beat || 0, turning }) : P.tells[w.mode])[tell || 'none'];
const scaled = w => { const t = sum(w); return w.map(x => x / t); };

/**
 * One of Lenny's prices, as the player sees it. past: what this client has done already, [{ bid, ask, side, lots, dmg, tell, up }], where up is
 * what was showing then. Chances are prior x tell x what he did, scaled to add to 1, exactly as in rules.js.
 */
export function lennyView({ up, hidden, tell = null, past = [], P = LENNY, width = 5 }) {
  const n = up.length + hidden, W = worldsFor(n), shown = sum(up);
  let like = W.map(w => w.mode === 'knows' ? P.priorKnows * chanceOfSum(hidden, w.total - shown) : (1 - P.priorKnows) / 2);
  for (const e of past) {
    const pub = sum(e.up) + DIE * (n - e.up.length);
    like = like.map((p, i) => p && p * chanceOfTell(P, W[i], e.tell) * sum(outcomes(W[i], e.bid, e.ask, pub, P).filter(o => o.side === e.side && o.lots === e.lots && Math.abs(o.dmg - e.dmg) < EPS).map(o => o.p)));
  }
  like = like.map((p, i) => p * chanceOfTell(P, W[i], tell));
  return { W, post: scaled(like), pub: shown + DIE * hidden, max: 6 * n, width, P, pos: 0, up, hidden, tell, past };
}
/** One of Jack's prices: who is shouting, what you hold, and whether he cupped his ear. */
export function jackView({ up, hidden, tell = null, pos, shouts, P = JACK, width = 5 }) {
  const W = P.hooks.worlds({ P }), n = up.length + hidden;
  return { W, post: scaled(W.map(w => w.p * chanceOfTell(P, w, tell))), pub: sum(up) + DIE * hidden, max: 6 * n, width, P, pos, shouts, up, hidden, tell, past: [] };
}
export const chanceKnows = view => sum(view.post.filter((_, i) => view.W[i].mode === 'knows'));
/** Where the total is expected to land given everything he has done: P(needs) x fair + P(knows) x his average. rules.js calls it bayes. */
export const believed = view => view.pub + sum(view.W.map((w, i) => w.mode === 'knows' ? view.post[i] * (w.total - view.pub) : 0));

const bests = new WeakMap();
export const best = view => { if (!bests.has(view)) bests.set(view, search(view)); return bests.get(view); };
/** The ring's own test. clean: within the rival's tolerance of the best allowed price. */
export function judge(view, bid, ask) {
  const top = best(view), v = quoteValue(view, bid, ask), cost = Math.max(0, top.value - v.total), clean = cost <= view.P.tolerance + EPS;
  return { bid, ask, value: v.total, needs: v.needs, knows: v.knows, cost, clean, best: { bid: top.bid, ask: top.ask, value: top.value }, reason: clean ? 'clean' : reasonFor(view, bid, ask, top) };
}
/** The same test as fight.check: is this a price you may show? */
export const allowed = (view, bid, ask) => bid >= 0 && ask <= view.max && ask > bid && ask - bid <= view.width + EPS;
/** The nearest price you may show. The one on `side` was just changed, so the other gives way (as fight.fit does). */
export function fit(view, bid, ask, side = 'bid') {
  const snap = (x, lo, hi) => Math.min(hi, Math.max(lo, Math.round(x / TICK) * TICK)), { max, width } = view;
  if (side === 'bid') { bid = snap(bid, 0, max - TICK); ask = snap(ask, bid + TICK, Math.min(max, bid + width)); } else { ask = snap(ask, TICK, max); bid = snap(bid, Math.max(0, ask - width), ask - TICK); }
  return [bid, ask];
}

// ---------- the picture: every total there could be, and what a client who has seen the dice would do about each
/**
 * [{ total, p, side, edge, dmg }]: p is the chance of that total if he KNOWS (they add to 1), side 1 he buys, -1 he sells, 0 he finds nothing,
 * edge is what it costs you per lot (- is a loss), dmg is the damage: - taken, + your counter when he finds nothing.
 */
export function picture(view, bid, ask) {
  const all = chanceKnows(view); if (all < EPS) return [];
  return view.W.map((w, i) => ({ w, p: view.post[i] / all })).filter(q => q.w.mode === 'knows' && q.p > EPS).map(({ w, p }) => { const [o] = actsOf(view, w, bid, ask); return { total: w.total, p, side: o.side, edge: o.edge, dmg: o.dmg }; }).sort((a, b) => a.total - b.total);
}
/** Every total the hidden dice allow, before he has done anything: [{ total, p }]. For dice worth more than one, or none hidden, ask picture(). */
export const spread = (up, hidden) => Array.from({ length: 5 * hidden + 1 }, (_, i) => ({ total: sum(up) + hidden + i, p: chanceOfSum(hidden, hidden + i) }));
/** What a client who has seen the dice does if the total is this: { side, edge, dmg }. */
export const ifKnown = (view, total, bid, ask) => { const [o] = actsOf(view, { mode: 'knows', side: 0, total }, bid, ask); return { side: o.side, edge: o.edge, dmg: o.dmg }; };
/** The price split by who it is: what each kind of client is worth to you if you knew that was who it was. */
export function split(view, bid, ask) {
  const k = chanceKnows(view), v = quoteValue(view, bid, ask), hit = picture(view, bid, ask);
  return { knows: k > EPS ? v.knows / k : 0, needs: k < 1 - EPS ? v.needs / (1 - k) : 0, chance: k, all: v.total, trades: sum(hit.filter(h => h.side).map(h => h.p)), hurts: sum(hit.filter(h => h.dmg < 0).map(h => h.p)) };
}
/** What a client who has seen the dice takes off you for each point your price is wrong: 3 lots, and he hits harder than most. */
export const perPoint = view => view.P.scale * 3 * view.P.knowsX;
/** How many points wrong this price is on average, over every total it could be. Totals between the prices count as none. */
export const offBy = (view, bid, ask) => { const all = picture(view, bid, ask); return Math.round(all.reduce((a, h) => a + h.p * Math.max(0, h.total - ask, bid - h.total), 0) * 100) / 100; };
/** Expected damage at every width, keeping the middle where it is (or a quarter off, when a width cannot sit on it exactly). */
export function byWidth(view, bid, ask) {
  const mid = (bid + ask) / 2, out = [];
  for (let w = TICK; w <= view.width + EPS; w += TICK) {
    const b = [mid - w / 2, mid - w / 2 - .25, mid - w / 2 + .25].find(x => Number.isInteger(x / TICK) && allowed(view, x, x + w)); if (b === undefined) continue;
    out.push({ at: w, bid: b, ask: b + w, value: quoteValue(view, b, b + w).total, knows: split(view, b, b + w).knows });
  }
  return out;
}
/** Expected damage as both prices slide together, up to `reach` either side of fair. at: how far the middle is from fair. */
export function bySlide(view, bid, ask, reach = 3.5) {
  const w = ask - bid, out = [], start = Math.round((view.pub - reach - w / 2) / TICK) * TICK;
  for (let b = start; b + w / 2 <= view.pub + reach + EPS; b += TICK) if (allowed(view, b, b + w)) out.push({ at: b + w / 2 - view.pub, bid: b, ask: b + w, value: quoteValue(view, b, b + w).total });
  return out;
}
/** Jack's price in two halves: what you make on the trades (made), and what the change in your position saves at the bell (saved). */
export function ledger(view, bid, ask) {
  let made = 0, saved = 0, net = 0;
  view.W.forEach((w, i) => { for (const o of actsOf(view, w, bid, ask)) { made += view.post[i] * o.p * o.dmg; saved += view.post[i] * o.p * (o.later || 0); net += view.post[i] * o.p * -o.side * o.lots; } });
  return { made, saved, net, all: made + saved };
}
export const bellCost = (pos, P = JACK) => P.pain * pos * pos;

// ---------- averages, counted out throw by throw
/** Every throw of `hidden` dice that passes `ok`, and the average of `value` over them. Exact: it lists all 6, 36 or 216 of them. */
export function average(hidden, value = sum, ok = () => true) {
  let ways = 0, total = 0; const throws = 6 ** hidden, at = {}; // at: how many throws give each value
  for (let i = 0; i < throws; i++) { const d = Array.from({ length: hidden }, (_, j) => 1 + Math.floor(i / 6 ** j) % 6); if (ok(d)) { const v = value(d); ways++; total += v; at[v] = (at[v] || 0) + 1; } }
  return { mean: total / ways, ways, throws, at };
}
/** Those counts as bars for the picture: [{ total, p }], with `plus` already on the table. */
const bars = ({ at, ways }, plus, times = 1) => Object.entries(at).map(([v, n]) => ({ total: (plus + +v) * times, p: n / ways })).sort((a, b) => a.total - b.total);
const num = x => String(+(+x).toFixed(2)), adds = up => up.length > 1 ? `${up.join(' + ')} = ${sum(up)}` : `${up[0]}`, count = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`;
export const show = num;
const FACE = [ // what somebody lets slip about one hidden die: [words, test, the sum]
  ['is over 3', v => v > 3, '4, 5 or 6 average 5'], ['is under 4', v => v < 4, '1, 2 or 3 average 2'], ['is even', v => v % 2 === 0, '2, 4 or 6 average 4'],
  ['is odd', v => v % 2 === 1, '1, 3 or 5 average 3'], ['is not a six', v => v < 6, '1 to 5 average 3'], ['is not a one', v => v > 1, '2 to 6 average 4'], ['is over 4', v => v > 4, '5 or 6 average 5.5'],
];
const PAIR = [ // and about two of them together: [words, test on the pair]
  ['add up to 9 or more', d => d[0] + d[1] >= 9], ['add up to 5 or less', d => d[0] + d[1] <= 5], ['add up to 8 or more', d => d[0] + d[1] >= 8], ['have a six among them', d => d.includes(6)],
  ['are a pair', d => d[0] === d[1]], ['add up to 4 or less', d => d[0] + d[1] <= 4],
];
/**
 * FAIR. { up, hidden, mults?, ask, answer, why }: type the average. ask is the question, why is the working.
 * 1 plain dice   2 more dice, or the total doubled   3 one die counts double or triple, or a hint about one die   4 a hint and a plain die   5 a hint about a pair
 */
export function fairQuestion(level, seed) {
  const r = random(seed), some = n => Array.from({ length: n }, () => roll(r)), kind = level === 1 ? 'plain' : level === 2 ? from(r, ['plain', 'double', 'double']) : level === 3 ? from(r, ['gold', 'face', 'face']) : level === 4 ? 'face' : from(r, ['pair', 'pair', 'gold']);
  const up = some(kind === 'pair' ? 1 + Math.floor(r() * 2) : 1 + Math.floor(r() * (level === 1 ? 2 : 3))), s = sum(up);
  if (kind === 'gold') {
    const m = from(r, [2, 3]), hidden = level > 4 ? 2 : 1, value = d => d[0] * m + sum(d.slice(1)), a = average(hidden, value), { mean } = a;
    return { bars: bars(a, s), kind, up, hidden, mults: [...up.map(() => 1), m, ...Array(hidden - 1).fill(1)], ask: `The gold die counts ${m === 2 ? 'double' : 'triple'}. What is the total worth?`, answer: s + mean, why: `Showing ${adds(up)}. The gold one is ${m} x 3.5 = ${num(m * 3.5)}.${hidden > 1 ? ' The plain one is 3.5.' : ''} Fair is ${num(s + mean)}.` };
  }
  if (kind === 'face') {
    const [words, ok, work] = from(r, FACE), hidden = level > 3 ? 2 : 1, a = average(hidden, sum, d => ok(d[0])), { mean } = a;
    return { bars: bars(a, s), kind, up, hidden, ask: `${hidden > 1 ? 'One hidden die' : 'The hidden die'} ${words}. What is the total worth?`, answer: s + mean, why: `Showing ${adds(up)}. ${work}.${hidden > 1 ? ' The other is still 3.5.' : ''} Fair is ${num(s + mean)}.` };
  }
  if (kind === 'pair') {
    const [words, ok] = from(r, PAIR), a = average(2, sum, ok), { mean, ways } = a;
    return { bars: bars(a, s), kind, up, hidden: 2, ask: `The two hidden dice ${words}. What is the total worth?`, answer: s + mean, why: `Of 36 throws, ${ways} fit. Those average ${num(mean)}. Showing ${adds(up)}, so fair is ${num(s + mean)}.` };
  }
  const hidden = level === 1 ? 1 + Math.floor(r() * 2) : 2 + Math.floor(r() * 2), fair = s + DIE * hidden, twice = kind === 'double';
  return { bars: bars(average(hidden), s, twice ? 2 : 1), kind, up, hidden, twice, ask: twice ? 'They pay DOUBLE the total. What is it worth?' : 'What is the total worth, on average?', answer: twice ? 2 * fair : fair, why: `Showing ${adds(up)}. ${hidden} hidden x 3.5 = ${num(DIE * hidden)}. ${twice ? `Together ${num(fair)}, and double that is ${num(2 * fair)}.` : `Fair is ${num(fair)}.`}` };
}
/** Near enough: anything that rounds the exact answer to a half. */
export const right = (answer, given) => Number.isFinite(given) && Math.abs(answer - given) <= .25 + EPS;

/** WIDE. A first price for one of Lenny's clients, or from level 4 a second one. 1 one hidden die   2 two   3 three, or no tell   4 he has traded before   5 anything. */
export function wideQuestion(level, seed) {
  const r = random(seed), hidden = level < 2 ? 1 : level === 2 ? 2 : 1 + Math.floor(r() * 3), up = Array.from({ length: hidden > 2 ? 1 : 1 + Math.floor(r() * 2) }, () => roll(r));
  const tell = level < 3 ? (r() < .6 ? 'tie' : 'sweat') : from(r, ['tie', 'tie', 'sweat', null]), again = level > 3 && tell === 'sweat', fair = sum(up) + DIE * hidden, past = [];
  if (again) { const side = r() < .5 ? 1 : -1, b = Math.floor((fair - 1) / TICK) * TICK, price = side > 0 ? b + 2 : b, lots = 1 + Math.floor(r() * 3); past.push({ bid: b, ask: b + 2, side, lots, up, tell, dmg: Math.round(side * (price - fair) * lots * LENNY.scale) }); }
  const view = lennyView({ up, hidden, tell, past });
  return { kind: 'price', view, up, hidden, tell, ask: again ? `Sweating again. Last time he ${past[0].side > 0 ? 'bought' : 'sold'} ${past[0].lots} at ${num(past[0].side > 0 ? past[0].ask : past[0].bid)}. Your price?` : tell === 'tie' ? 'New client. He straightens his tie. Your price?' : tell ? 'New client. He is sweating. Your price?' : 'New client. No tell at all. Your price?' };
}

/** LEAN. Jack's crowd, and you are holding. 1 three or so   2 four to six   3 sometimes nothing   4 a hand on his ear   5 anything. */
export function leanQuestion(level, seed) {
  const r = random(seed), hidden = 1 + Math.floor(r() * 2), up = Array.from({ length: 1 + Math.floor(r() * 2) }, () => roll(r)), size = level === 1 ? 3 + Math.floor(r() * 2) : level === 2 ? 4 + Math.floor(r() * 3) : from(r, [0, 2, 3, 4, 5, 6]);
  const pos = size && (r() < .5 ? size : -size), lots = () => from(r, [1, 1, 2, 2, 3]), shouts = [{ side: 1, lots: lots() }, { side: -1, lots: lots() }]; if (level > 2 && r() < .5) shouts.push({ side: r() < .5 ? 1 : -1, lots: lots() });
  const tell = level > 3 && r() < .5 ? 'ear' : null, view = jackView({ up, hidden, tell, pos, shouts });
  return { kind: 'price', view, up, hidden, tell, ask: `${pos ? `You are ${pos > 0 ? 'long' : 'short'} ${Math.abs(pos)}` : 'You hold nothing'}.${tell ? ' Jack cups his ear: they are keen.' : ''} One price for everyone. What is it?` };
}

/** How likely each kind of shouter is to say yes at this price, averaged over a keen crowd and a normal one. */
export const sayYes = (view, side, price) => sum(view.W.map((w, i) => view.post[i] / (1 + Math.exp((side * (price - view.pub) - (w.keen ? view.P.keen : view.P.m)) / view.P.s))));

/**
 * FOLLOW. He has seen the dice, he acts, and you learn. Odd questions ask for the average over what is left, even ones for the next price.
 * 1 one hidden die   2 two   3 he may pass   4 a die turns afterwards   5 all of it
 */
export function followQuestion(level, seed, wantPrice = false) {
  for (let k = 0; ; k++) {
    const r = random(seed + k * 7919), hidden = level === 1 ? 1 : level < 4 ? 2 : from(r, [2, 3]), up = Array.from({ length: hidden > 2 ? 1 : 1 + Math.floor(r() * 2) }, () => roll(r)), rest = Array.from({ length: hidden }, () => roll(r));
    const fair = sum(up) + DIE * hidden, width = from(r, level < 3 ? [2, 3] : [2, 3, 4]), bid = Math.floor((fair - width / 2) / TICK) * TICK, ask = bid + width, total = sum(up) + sum(rest);
    const [act] = outcomes({ mode: 'knows', side: 0, total }, bid, ask, fair, LENNY); if (!act.side && level < 3) continue;
    const turned = level > 3 ? rest[0] : null, up2 = turned ? [...up, turned] : up, hidden2 = hidden - (turned ? 1 : 0);
    const did = act.side ? `He ${act.side > 0 ? `buys 3 at ${num(ask)}` : `sells you 3 at ${num(bid)}`}` : 'He looks, and passes', quoted = `You showed ${num(bid)} at ${num(ask)}. `;
    const before = lennyView({ up, hidden, tell: 'tie' }), fits = t => outcomes({ mode: 'knows', side: 0, total: t }, bid, ask, fair, LENNY)[0].side === act.side;
    const left = average(hidden2, d => sum(up2) + sum(d), d => fits(sum(up2) + sum(d)));
    const base = { up: up2, hidden: hidden2, quote: [bid, ask], side: act.side, turned, before, total, dmg: act.dmg, fits };
    if (!wantPrice) {
      if (left.ways < 2) continue; // nothing to average
      const all = [...new Set(Array.from({ length: 6 * (hidden2 + up2.length) + 1 }, (_, t) => t).filter(t => chanceOfSum(hidden2, t - sum(up2)) && fits(t)))], span = `${all[0]} to ${all.at(-1)}`;
      return { ...base, kind: 'left', left: all, ask: `${quoted}${did}. He has SEEN them.${turned ? ` Then a ${turned} turns up.` : ''} Average total now?`, answer: left.mean,
        why: `He wants half a point, so the total ${act.side > 0 ? `is ${num(ask + .5)} or more` : act.side < 0 ? `is ${num(bid - .5)} or less` : `sits from ${all[0]} to ${all.at(-1)}`}. ${left.ways} of ${left.throws} throws fit: ${all.length > 1 ? span : all[0]}. They average ${num(left.mean)}. Fair was ${num(fair)}.` };
    }
    const view = lennyView({ up: up2, hidden: hidden2, tell: 'tie', past: [{ bid, ask, side: act.side, lots: act.lots, dmg: act.dmg, tell: 'tie', up }] });
    return { ...base, kind: 'price', view, tell: 'tie', ask: `${quoted}${did}${act.dmg < 0 ? ` and hits you for ${-act.dmg}` : act.dmg > 0 ? `, and you counter for ${act.dmg}` : ''}. Tie again.${turned ? ` A ${turned} turns up.` : ''} Next price?` };
  }
}
export const question = (drill, level, seed, i = 0) => ({ ...(drill === 'fair' ? fairQuestion(level, seed) : drill === 'wide' ? wideQuestion(level, seed) : drill === 'lean' ? leanQuestion(level, seed) : followQuestion(level, seed, i % 2 === 1)), drill, level });

// ---------- why a price is right, in plain words, with every number worked out here
const pct = p => `${p > .5 ? Math.min(99, Math.round(p * 100)) : Math.round(p * 100)}%`, price = q => `${num(q.bid)} at ${num(q.ask)}`, pts = x => num(Math.round(Math.abs(x) * 10) / 10);
/** The board's own number (every kind of client, weighted), in words. */
const goes = v => (Math.abs(v) < .05 ? 'breaks even' : `${v < 0 ? 'costs' : 'earns'} you ${pts(v)}`);
/** Takes a view and what you quoted. Says what your price does, then what the best one does and why. At most about 190 letters. */
export function why(view, bid, ask) {
  const j = judge(view, bid, ask), top = j.best, same = top.bid === bid && top.ask === ask, k = chanceKnows(view), mine = split(view, bid, ask), P = view.P;
  if (P.crowd) return whyCrowd(view, j);
  if (P.hooks) { const w = P.words?.[j.reason]; return `${w ? w[3] : 'Right where it should be.'} ${same ? '' : `Best was ${price(top)}: ${pts(j.cost)} better a go.`}`.trim(); }
  const fair = num(view.pub), last = view.past.at(-1), end = same ? 'Yours is the best there is.' : `Best: ${price(top)}.`;
  if (k > .5) {
    const all = picture(view, bid, ask);
    if (all.length === 1 && last) { const t = all[0].total, off = Math.abs(last.dmg) / (P.scale * 3 * P.knowsX), hit = last.dmg < 0 && Math.abs(last.dmg) < P.maxHit; return `${hit ? `He hit you for ${-last.dmg}. At ${num(P.scale * 3 * P.knowsX)} a point that is ${num(off)}, so the total is ${t}.` : `Only ${t} fits everything he has done.`} Put it in the middle, tight: he finds nothing, and you counter. ${end}`; }
    if (last) return `Everything he has done leaves ${all[0].total} to ${all.at(-1).total}, ${num(sum(all.map(h => h.p * h.total)))} on average. ${same ? '' : `Yours: ${j.value < 0 ? '-' : '+'}${pts(j.value)} a go. `}Centre there${top.ask - top.bid > 2 ? ' and stay wide' : ''}. ${end}`;
    return `${view.tell === 'tie' ? `The tie: ${pct(k)} he has seen them` : `${pct(k)} he has seen them`}. ${mine.trades < .005 ? `At ${num(ask - bid)} wide there is nothing left for him.` : `${!same && Math.abs(ask - bid - top.ask + top.bid) < EPS ? `Right width, but fair is ${fair}. He` : `At ${num(ask - bid)} wide he`} trades ${pct(mine.trades)} of the time and all told ${goes(j.value)} a go.`} ${same ? 'As wide as they let you, round fair. Yours is the best there is.' : `Best: ${price(top)}, which ${goes(top.value)}.`}`;
  }
  const buy = view.post[0] / (view.post[0] + view.post[1]), dir = buy > .8 ? 1 : buy < .2 ? -1 : 0;
  if (dir) return `${view.tell === 'tie' ? 'That tie is an act. ' : ''}${pct(1 - k)} he needs it, and last time he ${dir > 0 ? 'bought' : 'sold'}, so he ${dir > 0 ? 'buys' : 'sells'} again. He pays up to about 2 past ${fair}. Lean ${dir > 0 ? 'up' : 'down'} and charge him, still ${P.needsWidth} wide. ${end}`;
  if (view.tell === 'sweat') return `Sweating: ${pct(1 - k)} he needs it. Past ${P.needsWidth} wide he hangs up, and that costs ${P.snub}. You can't tell which way, so ${P.needsWidth} wide round ${fair}. ${end}`;
  return `No tell: about ${Math.round((1 - k) * 3)} in 3 need it, so earn from them. ${P.needsWidth} wide round ${fair}. The one who has seen them will catch you now and then. That's the rent. ${end}`;
}
function whyCrowd(view, j) {
  const { pos, pub } = view, h = Math.abs(pos), top = j.best, same = top.bid === j.bid && top.ask === j.ask, end = same ? 'Yours is the best there is.' : `Best: ${price(top)}.`, P = view.P;
  if (!h) return `You hold nothing, so no shade. Middle on fair, ${num(pub)}, and far enough out to get paid. ${view.tell === 'ear' ? 'Keen crowd: charge about a point more. ' : ''}${end}`;
  const some = side => view.shouts.some(c => c.side === side), want = pos > 0 ? 1 : -1, near = want > 0 ? top.ask : top.bid, far = want > 0 ? top.bid : top.ask, l = ledger(view, top.bid, top.ask), saved = bellCost(pos, P) - bellCost(h - 1, P);
  return `${pos > 0 ? 'Long' : 'Short'} ${h}: ${num(bellCost(pos, P))} at the bell, and one lot less saves ${num(saved)}. Fair is ${num(pub)}${!some(want) ? `. Nobody here wants to ${want > 0 ? 'buy' : 'sell'}, so just keep the ${want > 0 ? 'sellers' : 'buyers'} away: ${pct(sayYes(view, -want, far))} trade at ${num(far)}` : `, so invite ${want > 0 ? 'buyers' : 'sellers'}: ${pct(sayYes(view, want, near))} say yes at ${num(near)}${some(-want) ? `, and ${pct(sayYes(view, -want, far))} of the others at ${num(far)}` : `. Nobody else is shouting, so only your ${want > 0 ? 'ask' : 'bid'} matters`}`}. ${end}`;
}

/** What this client of Lenny's has done so far, as a sentence: his last trade, and whether he has passed since. '' if this is his first price. */
export function history(view) {
  const past = view.past || []; if (!past.length || view.P.hooks) return ''; const i = past.findLastIndex(e => e.side), since = past.length - 1 - i, e = past[i], hung = past.at(-1).dmg < 0 && !past.at(-1).side;
  const pass = n => `${hung ? 'hung up' : 'passed'}${n > 1 ? ` ${n === 2 ? 'twice' : `${n} times`}` : ''}`; if (!e) return `So far he has ${pass(since)}.`;
  return `He ${e.side > 0 ? 'bought' : 'sold'} ${e.lots} at ${num(e.side > 0 ? e.ask : e.bid)}${e.dmg < 0 ? ` and hit you for ${-e.dmg}` : ''}${since ? `, then ${pass(since)}` : ''}.`;
}

// ---------- your own prices again
/**
 * Runs a finished fight through once more, by its seed and the prices sent, and works out what the player could know at each one.
 * fight: { rival, seed, demo, level, quotes: [[bid, ask, timedOut, pulled]] }. Gives [{ view, e }], e being fight.quote()'s own answer.
 */
export function replay({ rival, seed, demo = false, level = 0, quotes }) {
  const F = createFight({ rival, seed, demo, level }), P = demo ? { ...RIVALS[rival], ...RIVALS[rival].demo } : recordFor(rival, level), H = P.hooks || {}, out = [];
  let W, like, past;
  for (const [bid, ask, timedOut, pulled] of quotes) {
    if (F.state().phase === 'bell') F.bell(); if (F.state().phase !== 'quote') break;
    const first = F.state().call.fresh; if (P.live) F.live(bid, ask);
    const s = F.state(), up = s.dice.filter(d => d.up).map(d => d.v), hidden = s.dice.length - up.length, worth = up.map((v, i) => v * s.mults[i]), shown = sum(worth), left = s.mults.slice(up.length);
    if (first) { W = H.worlds ? H.worlds({ P, round: s.round, mults: s.mults, up: up.length, showing: shown, hidden: left }) : worldsFor(s.dice.length); like = W.map(() => 1); past = []; }
    like = like.map((p, i) => p && p * (H.tells ? H.tells(W[i], { beat: s.beat, turning: false }) : P.tells[W[i].mode])[s.tell || 'none']);
    const post = scaled(W.map((w, i) => like[i] * (w.p !== undefined ? w.p : w.mode === 'knows' ? P.priorKnows * chanceOfSum(hidden, w.total - shown) : (1 - P.priorKnows) / 2)));
    const view = { W, post, pub: s.fair, max: 6 * sum(s.mults) + (P.tideMax || 0), width: s.contract.width, P, round: s.round, beat: s.beat, beats: s.beats, pos: s.pos, shouts: s.shouts, tide: s.tide,
      sd: Math.sqrt(35 / 12 * sum(left.map(m => m * m))), last: null, up, hidden, mults: s.mults, tell: s.tell, past: past.slice() };
    const e = F.quote(bid, ask, { timedOut, pulled }), dmg = (e.damage.to === 'you' ? -1 : 1) * e.damage.amount / (e.damage.heavy ? P.heavyX : 1);
    out.push({ view, e }); past.push({ bid: e.bid, ask: e.ask, side: e.side, lots: e.lots, dmg, tell: s.tell, up });
    if (!pulled) { like = like.map((p, i) => p && p * sum(actsOf(view, W[i], e.bid, e.ask).filter(o => o.flow === e.flow && o.side === e.side && o.lots === e.lots && Math.abs(o.dmg - dmg) < EPS).map(o => o.p))); const t = Math.max(...like); like = like.map(x => x / t); }
  }
  return out;
}
/** The dearest two or three prices of that fight, dearest first. */
export const worst = (list, most = 3) => list.filter(q => !q.e.clean && q.e.outcome !== 'pulled').sort((a, b) => b.e.cost - a.e.cost).slice(0, most);

/**
 * SIX PRICES. One round against Lenny's clients by the ring's rules, with no clock and nobody hitting back: two clients, dice turning, honest odds.
 * now() is the view, send(bid, ask) judges the price, lets him act, and moves on. over is true after the sixth.
 */
export function sixPrices(seed) {
  const r = random(seed), round = from(r, LENNY.rounds), dice = Array.from({ length: round.n }, () => roll(r)), total = sum(dice), log = [];
  let me, tell, past = [], view;
  const look = () => {
    const beat = log.length; if (LENNY.calls.includes(beat)) { me = r() < LENNY.priorKnows ? { mode: 'knows', side: 0, total } : { mode: 'needs', side: r() < .5 ? 1 : -1 }; past = []; }
    let u = r(); tell = null; for (const [k, p] of Object.entries(LENNY.tells[me.mode])) { if (u < p) { tell = k === 'none' ? null : k; break; } u -= p; }
    view = lennyView({ up: dice.slice(0, round.up[beat]), hidden: round.n - round.up[beat], tell, past });
  };
  look();
  return {
    log, total, get over() { return log.length >= round.up.length; }, now: () => view, get fresh() { return LENNY.calls.includes(log.length); }, client: () => (log.length < LENNY.calls[1] ? 1 : 2),
    send(bid, ask) {
      const j = judge(view, bid, ask), list = outcomes(me, bid, ask, view.pub, LENNY); let u = r(), i = 0; while (i < list.length - 1 && u >= list[i].p) u -= list[i++].p;
      const act = list[i], e = { ...j, view, side: act.side, lots: act.lots, price: act.price, edge: act.edge, dmg: act.dmg, mode: me.mode, want: me.side }; past = [...past, { bid, ask, side: act.side, lots: act.lots, dmg: act.dmg, tell, up: view.up }];
      log.push(e); if (log.length < round.up.length) look(); return e;
    },
  };
}

// ---------- getting better
/** Two right in a row moves you up a level, two wrong in a row down one. run counts the streak: + right, - wrong. */
export function adapt({ level, run }, ok) {
  run = ok ? Math.max(0, run) + 1 : Math.min(0, run) - 1;
  if (run >= 2) return { level: Math.min(LEVELS, level + 1), run: 0 };
  return run <= -2 ? { level: Math.max(1, level - 1), run: 0 } : { level, run };
}
/** What a go earns: a little for turning up and a little for each right one. */
export const pay = (right, of) => ({ xp: 8 + right * 5, coins: 1 + Math.floor(right / 2), skill: { market: of ? right / of : 0 } });
