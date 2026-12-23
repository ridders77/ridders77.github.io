// BACKTEST DETECTIVE: the maths. Pure, seeded, no page code. Every price here is made up by a random number generator.
//
// A BACKTEST is what a strategy would have made on old prices. Each case is a small world of invented daily prices, 12 years long, and a
// strategy that really trades in it. He shows you years 5 to 8. Every test runs the same strategy again with one thing changed:
//   wait    act on the next day's price            size    trade the money he is asking for: price moves by  daily wobble x sqrt(order / day's trade)
//   fees    0.05% of the pot for each trade        years   years 9 to 12
//   dead    put the bust firms back in the file    back    years 1 to 8
//   best    the best single day counts as nothing  tried   200 random rules on the same prices, and the best you expect from as many as he tried
//
// WHAT COUNTS AS BROKEN (one rule for everything)
//   A test breaks a strategy when less than a third of its yearly money is left. For "tried" it is broken when it makes no more than the
//   luck of that many random rules.  An honest result keeps at least 40% (a clean case at least half).
//   New years are blunt: they break anything that was luck, so a rule fitted to the past, the best of many tries and one lucky day all fail
//   there. That is true in life as well. The rule sheet, or a second test, says which luck it was. See ALSO.
export const DAYS = 250, SPAN = 4, SEG = DAYS * SPAN, FEE = .0005, WOBBLE = .015, BROKEN = 1 / 3, SOUND = .4, RULES = 200, SLOT = 10, LEVELS = 6, CASES = 4;
export const TESTS = ['wait', 'fees', 'dead', 'best', 'back', 'years', 'tried', 'size'];
/** Flaws that a second test catches as well, because it is true. */
export const ALSO = { tried: ['years'], best: ['years'] };
export const PAIRS = [['wait', 'fees'], ['wait', 'size'], ['dead', 'size'], ['back', 'size'], ['years', 'size']];
export const trayFor = level => TESTS.slice(0, level < 2 ? 5 : level < 3 ? 7 : 8);
export const questionsFor = level => (level < 4 ? 3 : 2);

export function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Bell curve numbers, average 0 and spread 1 (Box and Muller's way). */
export const bell = r => { let spare = null; return () => { if (spare !== null) { const s = spare; spare = null; return s; } const u = Math.sqrt(-2 * Math.log(1 - r())), v = 2 * Math.PI * r(); spare = u * Math.sin(v); return u * Math.cos(v); }; };
const from = (r, a) => a[Math.floor(r() * a.length)], between = (r, a, b) => a + (b - a) * r(), sum = a => { let s = 0; for (const v of a) s += v; return s; };

// ---------- what a money curve is worth
/** Daily gains (0.01 is 1%) to a curve that starts at 100. */
export function curveOf(pnl) { const out = new Float64Array(pnl.length + 1); out[0] = 100; for (let i = 0; i < pnl.length; i++) out[i + 1] = out[i] * Math.max(.001, 1 + pnl[i]); return out; }
/** a year: the steady yearly gain that ends in the same place. sharpe: average day / wobble of a day, scaled to a year by sqrt(250). fall: worst drop from a peak. */
export function figures(pnl) {
  const c = curveOf(pnl), n = pnl.length, m = sum(pnl) / n; let v = 0, top = 0, fall = 0; for (const p of pnl) v += (p - m) ** 2; for (const x of c) { top = Math.max(top, x); fall = Math.max(fall, 1 - x / top); }
  const sd = Math.sqrt(v / n); return { curve: c, year: (c[n] / 100) ** (DAYS / n) - 1, sharpe: sd > 1e-12 ? m / sd * Math.sqrt(DAYS) : 0, fall, sd };
}
/** How far a trade of `order` pounds pushes a share that trades `volume` pounds a day: a common rule of thumb. */
export const push = (order, volume) => WOBBLE * Math.sqrt(order / volume);
/** The best you expect from `tried` rules drawn from this list without looking: an average over every way to draw them. */
export function luckOf(list, tried) {
  const a = [...list].sort((x, y) => x - y), n = a.length, k = Math.min(tried, n); let p = k / n, out = 0; // chance that the largest of k is the top one = k / n, then work down
  for (let i = n - 1; i >= k - 1; i--) { out += a[i] * p; p *= (i - k + 1) / i || 0; } return out;
}

// ---------- six kinds of invented market. Each gives gain(seg, opt): the strategy's daily gains before costs, for years 1-4, 5-8 or 9-12
const slow = (r, z, { edge, vol }) => { // a real, slow edge: which of two shares is doing better changes every few months, and you can see it changing
  const s = new Float64Array(SEG * 3), e = new Float64Array(SEG * 3); let x = z(); for (let d = 0; d < s.length; d++) { x = .985 * x + .1725 * z(); s[d] = x; e[d] = z(); } const sd = vol / Math.sqrt(DAYS), mu = edge / DAYS / .8;
  return { gain: (seg, { wait }) => Float64Array.from({ length: SEG }, (_, i) => { const d = seg * SEG + i, k = d - 1 - (wait ? 1 : 0), side = k < 0 ? 1 : Math.sign(s[k]); return side * (mu * s[d] + sd * e[d]); }) };
};
const early = (r, z, { edge, every }) => { // ten shares with no edge at all. He picks the winner of the day, and pays the price from before it won
  const picks = []; let raw = 0; for (let d = 0; d < SEG * 3 + 1; d += every) { let best = -9, w = 0, i0 = 0; const day = Array.from({ length: 10 }, z); day.forEach((g, i) => { const score = g + 1.1 * z(); if (score > best) { best = score; w = g; i0 = i; } }); picks.push([w, z(), i0]); if (d >= SEG && d < SEG * 2) raw += w; }
  const k = edge * SPAN / raw; // how much of the pot goes on each trade
  return { gain: (seg, { wait }) => { const g = new Float64Array(SEG); for (let i = 0; i < SEG; i += every) { const p = picks[(seg * SEG + i) / every]; g[i] = (wait ? p[1] : p[0]) * k; } return g; } };
};
const funds = (r, z, { vol }) => { const sd = vol / Math.sqrt(DAYS), m = Float64Array.from({ length: SEG * 3 }, () => sd * z()); return m; }; // the gain if you hold ice cream instead of umbrellas. It is all noise
const heldBy = (m, side) => (seg, { wait }) => Float64Array.from({ length: SEG }, (_, i) => { const d = seg * SEG + i - (wait ? 1 : 0); return m[seg * SEG + i] * side(Math.max(0, d) / SLOT | 0); });
const fitted = (r, z, o) => { // for each fortnight of the year, whichever fund did better in years 5 to 8. A real fit, to pure noise
  const m = funds(r, z, o), per = DAYS / SLOT, best = Array.from({ length: per }, (_, k) => { let t = 0; for (let y = SPAN; y < SPAN * 2; y++) for (let i = 0; i < SLOT; i++) t += m[y * DAYS + k * SLOT + i]; return Math.sign(t) || 1; });
  const side = k => best[k % per]; return { gain: heldBy(m, side), side };
};
const topOf = (r, z, { vol, tried }) => { // `tried` coin-flip rules, and the one that happened to do best in years 5 to 8
  const m = funds(r, z, { vol }), slots = SEG * 3 / SLOT, day = Array.from({ length: slots }, (_, k) => { let t = 0; for (let i = 0; i < SLOT; i++) t += m[k * SLOT + i]; return t; }); let top = null, most = -9;
  for (let j = 0; j < tried; j++) { const rule = Int8Array.from({ length: slots }, () => (r() < .5 ? 1 : -1)); let t = 0; for (let k = slots / 3; k < slots / 3 * 2; k++) t += rule[k] * day[k]; if (t > most) { most = t; top = rule; } }
  const side = k => top[k]; return { gain: heldBy(m, side), side };
};
const survivors = (r, z, { vol, firms }) => { // firms with no edge. A firm that loses two thirds of its value closes, and what is left goes too
  const sd = vol / Math.sqrt(DAYS), segs = [0, 1, 2].map(() => Array.from({ length: firms }, () => { const g = new Float64Array(SEG); let p = 1, end = SEG; for (let d = 0; d < SEG; d++) { if (p < .34) { g[d] = -1; end = d; break; } g[d] = sd * z(); p *= 1 + g[d]; } return { g, end }; }));
  const alive = segs.map(s => s.filter(f => f.end === SEG).length);
  return { alive, gain: (seg, { dead }) => { const list = segs[seg].filter(f => dead || f.end === SEG), out = new Float64Array(SEG); for (let d = 0; d < SEG; d++) { let t = 0, n = 0; for (const f of list) if (f.end >= d) { t += f.g[d]; n++; } out[d] = n ? t / n : 0; } return out; } };
};
const waiting = (r, z, { vol, jump, drift }) => { const sd = vol / Math.sqrt(DAYS), at = SEG + Math.floor(between(r, .3, .75) * SEG), g = Float64Array.from({ length: SEG * 3 }, () => drift / DAYS + sd * z()); g[at] = jump; return { gain: seg => g.slice(seg * SEG, seg * SEG + SEG), at: at - SEG }; };
const cover = (r, z, { edge, hit, own, rough = .0012 }) => { // a small fee every day. On a day when the whole market falls more than 4% he pays out `hit` for each 1% beyond that
  const market = Float64Array.from({ length: SEG * 3 }, () => .008 * z()), crash = (d, falls) => falls.forEach((f, i) => { market[d + i] = -f; }); for (let d = 0; d < market.length; d++) if (market[d] < -.039) market[d] = -.039;
  crash(Math.floor(between(r, .25, .8) * SEG), [.071, .012, .092, .063]); if (own) crash(SEG + Math.floor(between(r, .3, .6) * SEG), [.068, .02, .075]); const g = market.map(m => edge / DAYS + rough * z() - hit * Math.max(0, -m - .04));
  return { market, gain: seg => g.slice(seg * SEG, seg * SEG + SEG) };
};
const WORLDS = { slow, early, fitted, topOf, survivors, waiting, cover };

/** Run it again. test: null for the curve he brought, or one of TESTS. */
export function backtest(c, test = null) {
  const segs = test === 'years' ? [2] : test === 'back' ? [0, 1] : [1], opt = { [test]: true }, parts = segs.map(s => c.world.gain(s, opt)), pnl = new Float64Array(segs.length * SEG), P = c.P;
  const rate = (P.counted || test === 'fees' ? FEE : 0) + (test === 'size' ? push(P.wants, P.volume) : 0), daily = P.trades / DAYS * rate; parts.forEach((g, i) => { for (let d = 0; d < SEG; d++) pnl[i * SEG + d] = g[d] - daily; });
  if (test === 'best') { let at = 0; for (let d = 1; d < pnl.length; d++) if (pnl[d] > pnl[at]) at = d; const gain = pnl[at]; pnl[at] = 0; return { ...figures(pnl), test, dropped: at, gain, first: 5 }; }
  return { ...figures(pnl), test, first: test === 'years' ? 9 : test === 'back' ? 1 : 5 };
}
/** 200 random rules on prices that wobble as much as his, and the best you would expect from as many as he tried. */
export function swarm(c, own = backtest(c)) {
  const r = random(c.seed ^ 0x5a17), z = bell(r), sd = own.sd * Math.sqrt(SLOT), n = SEG / SLOT, move = Array.from({ length: n }, () => sd * z());
  const rules = Array.from({ length: RULES }, () => { const line = new Float64Array(n + 1); line[0] = 100; for (let i = 0; i < n; i++) line[i + 1] = line[i] * (1 + (r() < .5 ? 1 : -1) * move[i]); return { line, year: (line[n] / 100) ** (1 / SPAN) - 1 }; });
  return { rules, luck: Math.max(0, luckOf(rules.map(q => q.year), c.P.tried)), best: Math.max(...rules.map(q => q.year)) };
}
/** One test, with its verdict. left: how much of his yearly money survives (1 = all of it). */
export function probe(c, test) {
  const own = c.own || (c.own = backtest(c));
  if (test === 'tried') { const s = swarm(c, own), broken = own.year <= s.luck; return { ...own, test, swarm: s, luck: s.luck, left: broken ? 0 : 1, broken, state: broken ? 'broken' : 'holds' }; }
  const after = backtest(c, test), left = after.year / own.year, broken = left < BROKEN; return { ...after, left, broken, state: broken ? 'broken' : left < .75 ? 'weaker' : 'holds' };
}
export const mayBreak = flaws => [...new Set(flaws.flatMap(f => [f, ...(ALSO[f] || [])]))];

// ---------- the rule sheets. Five plain lines: what he does, the price, the shares, the versions and years, the costs. clue: which lines give it away
const pc = x => `${Math.round(x * 100)}%`, money = x => (x >= 1e6 ? `£${x / 1e6} million` : `£${x.toLocaleString('en-GB')}`);
/* P.v picks between three ways of writing the same fact, so that nobody can learn the answer by its wording */
const s1 = n => (n === 1 ? '' : 's'), tries = P => [`Tried ${P.tried} version${s1(P.tried)}, on years 5 to 8.`, `Took ${P.tried} go${P.tried === 1 ? '' : 'es'}. Years 5 to 8.`, `Years 5 to 8. This is version ${P.tried}.`][P.v[0]];
const cost = P => `${P.trades} trades a year${P.counted ? ['. Fees taken off.', ', after fees.', '. Fees paid.'][P.v[1]] : ['. No fees taken off.', ', before fees.', '. No fees taken off.'][P.v[1]]}`;
const big = P => ['Big shares. Bust firms left in.', 'Big shares, bust ones and all.', 'Easy to trade. Bust firms left in.'][P.v[2]], two = P => ['Two big baskets. Nothing missing.', 'Two big baskets. No firm left out.', 'Two big baskets, bust firms and all.'][P.v[2]];
const NEXT = "Pays the next day's price.", FILED = 'Easy to trade. Bust firms left in.';
/** What people say when they sit down. Most of it fits a cheat and an honest man equally well: the answer is on the sheet, not in the patter. */
const PATTER = {
  run: ['I buy what is going up. Then it goes up.', 'Winners win. That is the whole idea.', 'It finds the good ones. Do not ask me how.', 'My mum says it is the best line she has ever seen.', 'I drew it at the weekend. Look at the end bit.', 'It is only a small rule. It has a big heart.'],
  weather: ['Sun cream when it is hot. Umbrellas when it is not.', 'It always seems to know the weather.', 'Two baskets. It is nearly always in the right one.', 'My knee tells me about rain. This is better than my knee.'],
  cover: ['People pay me so that they can sleep. I sleep too.', 'It is like selling umbrellas, but for money.', 'I am paid to be calm. Look how calm.'],
  hold: ['I buy firms and I sit on my hands. Warm hands.', 'You just have to wait. I am good at waiting.', 'No clever stuff. I hold them and I go to lunch.', 'Firms are like cats. Leave them be and they come back.'],
};
/* tier 1 plain, 2 subtler, 3 subtlest. pitch: a line only this one says. look: which patter it shares. lines(P, w): the sheet */
const STORIES = {
  wait: [
    { tier: 1, look: 'run', pitch: 'Every Monday I buy the biggest riser. It keeps being right.', lines: P => ['Each Monday, buys the share that rose the most that day.', "Pays Monday's 9am price.", big(P), tries(P), cost(P)], clue: [0, 1] },
    { tier: 1, look: 'run', pitch: 'I read the news. I buy the good news. Simple.', lines: P => ['Each Monday, reads the 6pm news and picks the best share.', "Buys it at that day's 9am price.", big(P), tries(P), cost(P)], clue: [0, 1] },
    { tier: 2, look: 'run', pitch: 'One pick a week, scored at the end of the day. Lovely.', lines: P => ["Each Monday, scores ten shares on that day's closing price.", 'Buys the top one at lunchtime.', big(P), tries(P), cost(P)], clue: [0, 1] },
    { tier: 3, look: 'run', pitch: 'I only buy a share that has proved itself.', lines: P => ['Buys a share when it ends Monday above its ten day average.', "Pays Monday's average price.", big(P), tries(P), cost(P)], clue: [0, 1] },
    { tier: 3, look: 'run', pitch: 'It waits for results, then acts. Very patient.', lines: P => ['Firms report their profits at 6pm. Buys the best, on that day.', 'Pays the opening price.', big(P), tries(P), cost(P)], clue: [0, 1] },
  ],
  fees: [
    { tier: 1, look: 'run', pitch: 'Small wins, every single day. In and out like a ferret.', lines: P => ['Each day, holds whichever share is on a good run.', 'Buys at 9am, sells at 5pm, daily.', big(P), tries(P), cost(P)], clue: [1, 4] },
    { tier: 1, look: 'run', pitch: 'It is always busy. I am sorry about that.', set: { trades: 250, edge: [.13, .17] }, lines: P => ["Every other day, buys at 9am on last night's prices.", 'Sells at 5pm the same day.', big(P), tries(P), cost(P)], clue: [0, 1, 4] },
    { tier: 2, look: 'run', pitch: 'I never hold a share overnight. Night is for sleeping.', lines: P => ['Follows shares on a good run. Never holds one overnight.', "Decides on last night's prices.", big(P), tries(P), 'Figures are before fees.'], clue: [0, 4] },
    { tier: 3, look: 'run', pitch: 'It makes a crumb a go. I like crumbs.', lines: P => ["Buys at 9am on last night's prices. Home by 5 with no shares.", `Average gain: ${P.per.toFixed(2)}% a trade.`, big(P), tries(P), 'Broker sends the bill later.'], clue: [0, 1, 4] },
  ],
  years: [
    { tier: 1, look: 'weather', pitch: 'It knows when to sell ice cream and buy umbrellas.', lines: P => ['Swaps ice cream shares for umbrella shares by the calendar.', '25 dates in the diary, each set to suit years 5 to 8.', two(P), 'One rule. Shown on years 5 to 8.', cost(P)], clue: [1, 3] },
    { tier: 1, look: 'weather', pitch: 'I moved the dates about until it looked nice.', lines: P => ['Swaps sun cream shares for scarf shares, on 25 set dates.', two(P), 'One rule, written once.', 'Dates tuned on years 5 to 8. Shown on years 5 to 8.', cost(P)], clue: [0, 3] },
    { tier: 2, look: 'weather', pitch: 'One rule. I only polished it a little.', lines: P => ['Holds ice cream or umbrella shares. One rule, 25 settings.', 'Each setting nudged until years 5 to 8 looked better.', two(P), 'Not tried on any other years.', cost(P)], clue: [0, 1] },
    { tier: 3, look: 'weather', pitch: 'The line was bumpy, so I adjusted it. Now it is smooth.', lines: P => ['One rule with 25 settings. Turned each one till the line was smooth.', NEXT, two(P), 'The line: years 5 to 8.', cost(P)], clue: [0, 3] },
  ],
  dead: [
    { tier: 1, look: 'hold', pitch: 'I buy everybody and wait. Everybody goes up!', lines: (P, w) => ['Buys every firm on the list in equal amounts, and holds.', `The list: the ${w.alive[1]} firms still open today.`, 'Easy to buy and sell.', tries(P), cost(P)], clue: [1] },
    { tier: 1, look: 'hold', pitch: 'Cafes. People always want cafes.', lines: (P, w) => ['Buys a slice of every cafe chain, and holds.', `Walked round town today and wrote down all ${w.alive[1]} of them.`, 'Easy to buy and sell.', tries(P), cost(P)], clue: [1] },
    { tier: 2, look: 'hold', pitch: 'Small firms, bought and forgotten. They grow up so fast.', lines: (P, w) => ['Holds small firms in equal amounts and tops them up now and then.', `Prices from a site that drops firms when they close. ${w.alive[1]} firms.`, 'Easy to buy and sell.', tries(P), cost(P)], clue: [1] },
    { tier: 3, look: 'hold', pitch: 'I took this year\'s top list and went back in time with it.', lines: (P, w) => [`Holds the ${w.alive[1]} firms in this year's index, since year 5.`, 'An index is a list of the biggest firms.', 'Easy to buy and sell.', tries(P), cost(P)], clue: [0] },
  ],
  best: [
    { tier: 1, look: 'hold', pitch: 'I wait for the big one. It came. It will come again.', lines: P => ['Holds one small firm at a time and hopes that somebody buys it.', `It happened once, in year ${P.when}: +${pc(P.jump)} in a day.`, FILED, tries(P), cost(P)], clue: [1] },
    { tier: 1, look: 'hold', pitch: 'Films. You only need one hit.', lines: P => ['Holds one film studio at a time and waits for a hit.', `Hits so far: one. A Tuesday in year ${P.when}, +${pc(P.jump)}.`, FILED, tries(P), cost(P)], clue: [1] },
    { tier: 2, look: 'hold', pitch: 'Patience. Then, bang. Then, patience.', lines: P => ['Holds one drug firm at a time and waits for good news.', 'Good news so far: one morning.', FILED, tries(P), cost(P)], clue: [1] },
    { tier: 3, look: 'hold', pitch: 'It mostly sits there. So do I.', lines: P => ['Holds one mining firm at a time. Digs, waits, holds.', `Up on ${P.ups} days in 1,000. One of them was a very good day.`, FILED, tries(P), cost(P)], clue: [1] },
  ],
  back: [
    { tier: 1, look: 'cover', pitch: 'People pay me every week, and nothing ever happens.', lines: P => ['Sells crash cover: earns a small fee, pays out if shares crash.', 'No crash in years 5 to 8.', 'The whole market. Easy to trade.', tries(P), cost(P)], clue: [0, 1] },
    { tier: 1, look: 'cover', pitch: 'They pay, I nod. That is the job.', lines: P => ["Is paid monthly to cover other people's losses in a crash.", 'Claims in years 5 to 8: none yet.', 'The whole market. Easy to trade.', tries(P), cost(P)], clue: [0, 1] },
    { tier: 2, look: 'cover', pitch: 'Money for a promise. I have never had to keep it.', lines: P => ['Is paid weekly to promise: if shares crash, I buy at the old price.', 'Never had to pay out so far.', 'The whole market. Easy to trade.', tries(P), cost(P)], clue: [0, 1] },
    { tier: 3, look: 'cover', pitch: 'Look how straight it is. You could hang a picture on it.', lines: P => ['Takes a fee to take on the risk that others are glad to lose.', 'Years 5 to 8 were quiet ones.', 'The whole market. Easy to trade.', tries(P), cost(P)], clue: [0, 1] },
  ],
  tried: [
    { tier: 1, look: 'weather', pitch: 'It picks the right basket every fortnight. Uncanny.', lines: P => ['Picks ice cream or umbrella shares each fortnight.', NEXT, two(P), `Wrote ${P.tried} rules. Shows you the best.`, cost(P)], clue: [3] },
    { tier: 1, look: 'weather', pitch: 'I had a competition. This one won.', lines: P => ['Picks sun cream or scarf shares each fortnight.', `Won a race of ${P.tried} rules, run on years 5 to 8.`, two(P), 'No settings. Nothing tuned.', cost(P)], clue: [1] },
    { tier: 2, look: 'weather', pitch: 'My computer thought of it in the night. Clever thing.', lines: P => ['Picks one of two baskets, by a rule that a computer found.', `It made ${P.tried} rules. This is the pick.`, two(P), 'Settings: none. Years 5 to 8.', cost(P)], clue: [1] },
    { tier: 3, look: 'weather', pitch: 'No settings, nothing tuned. Just a very good rule.', lines: P => ['Picks one of two baskets each fortnight. No settings to tune.', NEXT, two(P), `This is rule ${P.tried}. The rest are in the bin.`, cost(P)], clue: [3] },
  ],
  size: [
    { tier: 1, look: 'run', pitch: 'Little firms nobody watches. I just need more money in.', lines: P => ['Each month, buys the small firm on the best run.', `${NEXT} Bust firms left in.`, `Only ${money(P.volume)} of it trades a day. Wants ${money(P.wants)} from you.`, tries(P), cost(P)], clue: [2] },
    { tier: 1, look: 'run', pitch: 'Breweries. Tiny ones. I would like to go large.', lines: P => ['Each month, buys the tiny brewery on the best run.', 'Tested with £1,000. Bust firms left in.', `Wants ${money(P.wants)} now. ${money(P.volume)} of it trades a day.`, tries(P), cost(P)], clue: [1, 2] },
    { tier: 3, look: 'run', pitch: 'I did it with my own money. Now I want yours.', lines: P => ['Each month, buys the village firm on the best run.', 'Tested with £500 a go. Bust firms left in.', `Wants ${money(P.wants)}. ${money(P.volume)} of it trades a day.`, tries(P), cost(P)], clue: [1, 2] },
  ],
  clean: [
    { tier: 1, look: 'run', pitch: 'It is not very exciting. I brought it anyway.', set: { trades: 24, counted: true, tried: 2 }, lines: P => ['Each month, buys the share on the best run.', NEXT, big(P), tries(P), cost(P)] },
    { tier: 1, look: 'hold', pitch: 'Slow and dull, like my aunt. She is rich.', set: { trades: 12, counted: true, tried: 1 }, lines: P => ['Holds the cheaper of two shares. Looks again every other month.', 'Decides at night, buys next morning.', big(P), tries(P), cost(P)] },
    { tier: 1, look: 'run', pitch: 'I forgot the fees. Is that bad? Please say it is not bad.', set: { trades: 12, counted: false, tried: 1 }, lines: P => ['Every other month, buys the share on the best run.', NEXT, big(P), tries(P), cost(P)], odd: 'He left the fees off, but 12 trades at 0.05% is only 0.6% a year.' },
    { tier: 1, look: 'run', pitch: 'Every Monday I buy the biggest riser. It keeps being right.', set: { trades: 100, counted: true, tried: 2 }, lines: P => ['Each Monday, buys the share that rose the most that day.', "Pays Tuesday's 9am price.", big(P), tries(P), cost(P)], odd: 'He knows on Monday night and pays on Tuesday. The clocks are in the right order.' },
    { tier: 1, look: 'hold', pitch: 'I buy everybody and wait. Everybody goes up!', set: { trades: 4, counted: true, tried: 1 }, lines: P => ['Buys every firm on the list in equal amounts, and holds.', 'The list: as printed in year 5. Some have closed since.', 'Easy to buy and sell.', tries(P), cost(P)], odd: 'The list is from year 5, before anybody knew who would close. The bust firms are in it.' },
    { tier: 2, look: 'run', pitch: 'It is always busy. I am sorry about that.', set: { trades: 250, counted: true, tried: 3, edge: [.24, .3] }, lines: P => ["Every other day, buys at 9am on last night's prices.", 'Sells at 5pm the same day.', big(P), tries(P), cost(P)], odd: 'Busy, but the fees are already off. What you see is what is left.' },
    { tier: 2, look: 'weather', pitch: 'It listens to the forecast. I know how that sounds.', set: { trades: 24, counted: false, tried: 2 }, lines: P => ['Holds umbrella shares when a wet month is forecast.', "Uses the forecast from the night before it buys.", two(P), tries(P), cost(P)], odd: 'Odd, but there is a reason it could work, and the forecast came first.' },
    { tier: 2, look: 'weather', pitch: 'It knows when to sell ice cream and buy umbrellas.', set: { trades: 24, counted: true, tried: 1 }, lines: P => ['Swaps ice cream shares for umbrella shares by the calendar.', '25 dates in the diary, all set on years 1 to 4.', two(P), 'Not touched since. Years 5 to 8.', cost(P)], odd: 'He set the dates on years 1 to 4 and shows you years 5 to 8. They were new years to the rule.' },
    { tier: 2, look: 'cover', pitch: 'It fell down a hole in the middle. I left the hole in.', kind: 'cover', set: { trades: 12, counted: true, tried: 1 }, lines: P => ['Sells a little crash cover: a small fee, pays out in a crash.', 'Years 5 to 8 had a bad crash. He paid out in full.', 'The whole market. Easy to trade.', tries(P), cost(P)], odd: 'He sells insurance, but the crash is already in the line. He paid out and still made money.' },
    { tier: 3, look: 'run', pitch: 'I tried a few. Well. Forty. I wrote them all down.', set: { trades: 24, counted: true, tried: 40, sharp: 1.9 }, lines: P => ['Each month, buys the share on the best run.', NEXT, big(P), `Tried ${P.tried} versions. Kept a list of all of them.`, cost(P)], odd: 'Forty tries is a lot, but this beats the best luck of forty by a long way.' },
    { tier: 3, look: 'run', pitch: 'Tiny firms, yes. But I only want tiny money.', set: { trades: 24, counted: true, tried: 2, volume: 200000, wants: 1000 }, lines: P => ['Each month, buys the small firm on the best run.', 'Bust firms left in.', `${money(P.volume)} of it trades a day. Wants ${money(P.wants)} from you.`, tries(P), cost(P)], odd: 'Small shares, but £1,000 is a drop in £200,000 a day.' },
    { tier: 3, look: 'run', pitch: 'It has a lucky rule. The rule is older than me.', set: { trades: 24, counted: false, tried: 1 }, lines: P => ['Twice a month, on a wet day, buys the share on the best run.', 'Rule written down before year 5.', big(P), 'Never changed it. Years 5 to 8.', cost(P)], odd: 'A silly day to trade, but the rule was fixed before the test years, so it could not be fitted to them.' },
  ],
};
export const storiesOf = kind => STORIES[kind];
/** Two flaws at once: the first flaw's story, with the second written into the shares or the costs. */
const thin = P => `Only ${money(P.volume)} of it trades a day. Wants ${money(P.wants)} from you.`;
const DOUBLE = {
  'wait+fees': { pitch: 'Every day, one winner. In by 9, home by 5.', lines: P => ['Every day, buys the share that rose the most that day.', 'Pays the 9am price. Sells at 5pm.', big(P), tries(P), cost(P)], clue: [0, 1, 4] },
  'wait+size': { pitch: 'Small firms, big risers, every Monday.', lines: P => ['Each Monday, buys the small firm that rose the most that day.', "Pays Monday's 9am price.", thin(P), tries(P), cost(P)], clue: [0, 1, 2] },
  'dead+size': { pitch: 'Tiny firms, all of them. They always pull through.', lines: (P, w) => [`Holds the ${w.alive[1]} tiny firms that are still open today.`, 'Tops them up twice a month.', thin(P), tries(P), cost(P)], clue: [0, 2] },
  'back+size': { pitch: 'I insure village shops. Nothing ever happens in villages.', lines: P => ['Sells crash cover on village firms: a small fee, pays in a crash.', 'No crash in years 5 to 8.', thin(P), tries(P), cost(P)], clue: [0, 1, 2] },
  'years+size': { pitch: 'Two tiny firms and a very good diary.', lines: P => ['Swaps between two tiny firms by the calendar. Neither closed.', '25 dates in the diary, each set to suit years 5 to 8.', thin(P), 'One rule. Shown on years 5 to 8.', cost(P)], clue: [1, 2] },
};

// ---------- who sits down. Everybody can be guilty of nearly anything, and everybody is honest now and then
export const SUSPECTS = {
  moe: ['Bro. BRO. Look at that line.', 'You are going to want to sit down. I am sitting down.'], lenny: ['For you? I would show this to nobody else. Today.', 'How is the family? Good. Look at this.'],
  nano: ['Quick. This is costing me microseconds.', 'You were slow. It is already up on the wall.'], polly: ['It fits! Everything fits! I have not slept!', 'I have slides. I have ninety slides.'],
  jack: ['IN MY DAY WE DID THIS BY SHOUTING.', 'LISTEN, KID. THIS ONE IS GOLD.'], max: ['Is that lamp safe? Fine. Here.', 'I checked it nine times. I will check it again.'],
  lemma: ['Hello. I made this at break time.', 'I have shown my working. Would you like to see my working?'], river: ['I do not bluff at work. Mostly.', 'Read me all you like. Read the sheet too.'],
};
export const FLAWS = {
  wait: { name: "TOMORROW'S NEWS", proper: 'look-ahead bias', def: 'It used a price or news before anybody could have had it.', spot: 'Two clocks. When did he know it, and what price did he pay? If the price comes first, he is a time traveller.', talk: 'Say: "I would lag the signal by a day. Does the profit survive?" The signal is what tells the rule to trade.' },
  fees: { name: 'FORGOT THE FEES', proper: 'transaction costs', def: 'It trades so often that the cost of trading eats the gain.', spot: 'Trades a year times the cost of one. Do that before you look at the curve. Always.', talk: 'Say: "What is the gain per trade, and what does a trade cost?"' },
  dead: { name: 'LEFT OUT THE DEAD', proper: 'survivorship bias', def: 'The price list only has firms that lived. The bust ones are missing.', spot: 'Ask who is NOT on the list. A list of firms open today was written by the winners.', talk: 'Say: "Does the data include firms that went bust or left the index?"' },
  best: { name: 'ONE LUCKY DAY', proper: 'an outlier', def: 'One single day made nearly all the money.', spot: 'A step in the curve is a day, not a strategy. Cover it with your thumb. What is left?', talk: 'Say: "How much of the profit comes from the best few days?"' },
  back: { name: 'HIDDEN CRASH', proper: 'tail risk', def: 'Small steady gains, then one huge loss that has not come yet.', spot: 'Too smooth is a warning. Ask who is paying him, and what they are paying him to be scared of.', talk: 'Say: "What is the worst case, and is it in the test years?"' },
  years: { name: 'FITTED THE PAST', proper: 'overfitting', def: 'So many settings that it learned the noise of those years.', spot: 'Count the settings. Then ask which years they were set on. If it is the same years, he marked his own homework.', talk: 'Say: "How does it do out of sample?" That means on years it was never fitted to.' },
  tried: { name: 'BEST OF MANY TRIES', proper: 'multiple testing', def: 'Try enough rules and one looks brilliant by luck.', spot: 'He showed you one rule. Ask how many he did not show you.', talk: 'Say: "How many versions did you try, and does it beat the best of that many by luck?"' },
  size: { name: 'TOO BIG TO TRADE', proper: 'market impact', def: 'The order is so big that it moves the price against itself.', spot: 'Put his order next to what trades in a day. If it is bigger, there is nobody left to sell to him.', talk: 'Say: "What share of the daily volume are we?" Volume is how much trades in a day.' },
};
/** One line each for the list you accuse from, and one word each for a small space. */
export const HINT = { wait: 'Knew the future before he paid.', fees: 'The trading eats the gain.', dead: 'The bust firms are missing.', best: 'One day made all the money.', back: 'The big loss has not come yet.', years: 'Learned the past by heart.', tried: 'The luckiest of a big pile.', size: 'The order moves the price.' };
export const SHORT = { wait: 'NEWS', fees: 'FEES', dead: 'DEAD', best: 'LUCKY DAY', back: 'CRASH', years: 'FITTED', tried: 'TRIES', size: 'TOO BIG' };
export const CLEAN = { name: 'CLEAN', spot: 'Dull line, a plain reason, bad days left in. That is what honest looks like. Shake his hand.', talk: 'Say: "I tried hard to break it and could not. I would start it small."' };
export const TRAY = {
  wait: { name: 'WAIT A DAY', does: "Pays next day's price" }, fees: { name: 'CHARGE FEES', does: '0.05% off each trade' }, dead: { name: 'BRING BACK THE DEAD', does: 'Adds the bust firms' }, best: { name: 'DROP THE BEST DAY', does: 'Best day counts as 0' },
  back: { name: 'LOOK FURTHER BACK', does: 'Starts from year 1' }, years: { name: 'NEW YEARS', does: 'Runs years 9 to 12' }, tried: { name: 'HOW MANY TRIED?', does: '200 random rules too' }, size: { name: 'TRADE BIGGER', does: 'Uses all he asks for' },
};

// ---------- building a case: invent a world, run everything, and keep it only if the story is true in the numbers
const BASE = {
  wait: r => ({ world: 'early', every: 5, trades: 100, edge: between(r, .18, .27), counted: r() < .5, tried: from(r, [1, 2, 3]) }), fees: r => ({ world: 'slow', trades: 500, edge: between(r, .14, .21), vol: .1, counted: false, tried: from(r, [1, 2, 3]), wants: 10000 }),
  years: r => ({ world: 'fitted', vol: between(r, .07, .1), counted: r() < .6, tried: 1, trades: 24 }), dead: r => ({ world: 'survivors', vol: between(r, .4, .48), firms: from(r, [24, 26, 28, 30]), trades: 4, counted: r() < .5, tried: from(r, [1, 2]) }),
  best: r => ({ world: 'waiting', vol: .09, drift: between(r, .008, .02), jump: Math.round(between(r, 40, 62)) / 100, trades: 6, counted: r() < .5, tried: 1 }), back: r => ({ world: 'cover', edge: between(r, .1, .15), hit: between(r, 5.4, 6.6), trades: 12, counted: r() < .5, tried: from(r, [1, 2]) }),
  tried: r => ({ world: 'topOf', vol: between(r, .1, .14), tried: from(r, [90, 120, 147, 160, 200]), trades: 26, counted: r() < .6 }), size: r => ({ world: 'slow', trades: 24, edge: between(r, .14, .22), vol: .1, volume: from(r, [100000, 150000, 200000]), wants: from(r, [200000, 250000, 300000]), counted: r() < .5, tried: from(r, [1, 2, 4]) }),
  clean: r => ({ world: 'slow', edge: between(r, .08, .14), vol: .08 }),
};
export function makeCase({ flaws = [], level = 1, seed = 1, who, story, plain }) {
  const kind = flaws[0] || 'clean', tier = level < 3 ? 1 : level < 5 ? 2 : 3, r0 = random(seed * 7919 + 13), key = flaws.join('+');
  const wanted = STORIES[kind].filter(s => (level < 3 ? s.tier === 1 : level === 6 ? s.tier >= 2 : s.tier <= tier && s.tier >= tier - 1)), S = story !== undefined ? STORIES[kind][story] : flaws.length > 1 ? DOUBLE[key] : from(r0, wanted.length ? wanted : STORIES[kind]);
  if (!S) throw new Error('no story for ' + key);
  const P0 = {}; for (let go = 0; go < 4000; go++) {
    P0.v = P0.v || (plain ? [0, 0, 0] : [0, 1, 2].map(() => Math.floor(r0() * 3))); const s2 = (seed * 1009 + go * 31337) >>> 0, r = random(s2), z = bell(r), P = { volume: 5e8, wants: 20000, ...BASE[kind](r), ...(S.set || {}), v: P0.v }; if (Array.isArray(P.edge)) P.edge = between(r, ...P.edge); if (P.sharp) { P.vol = .06; P.edge = between(r, .11, .15); }
    if (S.kind === 'cover') Object.assign(P, { world: 'cover', edge: between(r, .13, .16), hit: 1.7, own: true, rough: .0036 });
    if (flaws[1] === 'fees') Object.assign(P, { every: 1, trades: 500, counted: false }); if (flaws[1] === 'size') Object.assign(P, { volume: from(r, [100000, 150000, 200000]), wants: from(r, [200000, 250000, 300000]), trades: Math.max(P.trades, 24) });
    const c = { seed: s2, P, flaws, level, world: WORLDS[P.world](r, z, P) }; if (P.world === 'waiting') P.when = 5 + Math.floor(c.world.at / DAYS); if (c.world.side) { let n = 0; for (let k = SEG / SLOT; k < SEG / SLOT * 2; k++) n += c.world.side(k) !== c.world.side(k - 1) ? 1 : 0; P.trades = Math.round(2 * n / SPAN); } c.own = backtest(c); const o = c.own;
    if (c.world.alive && (c.world.alive[1] > P.firms - 5 || c.world.alive[1] < 9)) continue;
    if (kind === 'clean' ? o.year < .06 || o.year > .2 || o.sharpe < .75 || o.sharpe > (P.own ? 3.2 : 2.6) || o.fall > .2 : o.year < .09 || o.year > .32) continue; if (P.world === 'waiting') { const g = c.world.gain(1); let ups = 0; for (const v of g) ups += v > 0 ? 1 : 0; P.ups = ups; }
    const guilty = mayBreak(flaws); let ok = true; for (const t of TESTS) { const q = probe(c, t); if (guilty.includes(t) ? !q.broken : t === 'wait' && (q.left < .75 || q.left > 1.2) ? true : t === 'tried' ? q.broken || o.year < q.luck * 1.25 : q.left < (kind === 'clean' ? .5 : SOUND)) { ok = false; break; } } if (!ok) continue;
    P.per = sum(c.world.gain(1, {})) / SEG / P.trades * DAYS * 100; c.kind = kind; c.story = S; c.sheet = S.lines(P, c.world); c.clue = S.clue || []; c.odd = S.odd || ''; c.pitch = plain || !S.look || r0() < .35 ? S.pitch : from(r0, PATTER[S.look]); c.who = who || from(r0, Object.keys(SUSPECTS)); c.opener = from(r0, SUSPECTS[c.who]); c.tries = go + 1; return c;
  }
  throw new Error(`no case found for ${key || 'clean'} at level ${level}, seed ${seed}`);
}
/** Which four cases a go holds: one or two clean ones, never the same flaw twice, and a double from level 5. Building waits until each is needed. */
export function planGo(level, seed, first = false) {
  const r = random(seed * 48271 + level), shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const clean = first ? 1 : 1 + (r() < .5 ? 1 : 0), pool = shuffle(trayFor(level)), list = Array.from({ length: CASES - clean }, (_, i) => [pool[i]]); if (level >= 5) list[0] = from(r, PAIRS);
  if (level >= 5) for (let i = 1; i < list.length; i++) if (list[0].includes(list[i][0])) list[i] = [pool.find(p => !list.flat().includes(p))];
  let order = shuffle([...list, ...Array(clean).fill([])]); if (first) order = [['wait'], ...shuffle([...shuffle(['fees', 'dead', 'back', 'best']).slice(0, 2).map(f => [f]), []])]; const people = shuffle(Object.keys(SUSPECTS));
  return order.map((flaws, i) => ({ flaws, level, seed: seed * 17 + i * 101 + 1, who: first && i === 0 ? 'nano' : people.filter(p => !first || p !== 'nano')[i], ...(first ? { plain: true } : {}), ...(first && i === 0 ? { story: 0 } : {}) }));
}

// ---------- the sum at the end, and the marking
export const near = (a, b) => Math.abs(a - b) < .06;
const r1 = x => Math.round(x * 100) / 100;
export function sumFor(c, seed = c.seed) {
  const r = random(seed ^ 0x77), k = c.flaws.includes('fees') ? 'fees' : c.kind;
  if (k === 'fees') { const n = from(r, [200, 300, 400, 500]), a = n / 20 + from(r, [1, 2, 3, 5]); return { ask: `Another one makes ${a}% a year, trades ${n} times, and each costs 0.05%. What % is left?`, answer: r1(a - n / 20), why: `${n} x 0.05 is ${n / 20}. ${a} less ${n / 20} is ${r1(a - n / 20)}.` }; }
  if (k === 'wait') { const p = from(r, [.4, .5, .6]), q = from(r, [.02, .05, .1]), n = from(r, [50, 100, 200]); return { ask: `Another one makes ${p}% a trade. A day late, it makes ${q}%. It trades ${n} times a year. What % a year is real?`, answer: r1(q * n), why: `Only the late price is real: ${q} x ${n} is ${r1(q * n)}. The rest was tomorrow's news.` }; }
  if (k === 'years') { const a = from(r, [18, 20, 24]), b = from(r, [1, 2, 3]), m = from(r, [1000, 2000, 5000]); return { ask: `Another makes ${a}% a year on its fitted years, ${b}% on new ones. You put in £${m.toLocaleString('en-GB')} for a year. Gain in pounds?`, answer: b * m / 100, why: `The fitted years are gone. ${b}% of £${m.toLocaleString('en-GB')} is £${b * m / 100}.` }; }
  if (k === 'dead') { const d = from(r, [1, 2, 3]), g = from(r, [20, 30, 40, 50]); return { ask: `10 firms, the same in each. ${10 - d} lived and made ${g}%. ${d} went to nothing. Your gain, in %?`, signed: true, answer: r1(((10 - d) * g - d * 100) / 10), why: `${10 - d} x ${g} is ${(10 - d) * g}. Take off ${d} x 100, then share by 10: ${r1(((10 - d) * g - d * 100) / 10)}.` }; }
  if (k === 'best') { const y = from(r, [4, 5]), e = from(r, [1, 2, 3]), j = from(r, [30, 40, 50]); return { ask: `It made ${e * y + j}% over ${y} years, just adding up. One day was ${j}%. What % a year without it?`, answer: e, why: `${e * y + j} less ${j} is ${e * y}, over ${y} years: ${e} a year.` }; }
  if (k === 'back') { const m = 50, l = from(r, [30, 45, 60, 70]); return { ask: `It earns 1% a month, but 1 month in ${m} it loses ${l}%. Add up ${m} months. What % are you up or down?`, signed: true, answer: m - 1 - l, why: `${m - 1} good months are +${m - 1}. One bad one is -${l}. That makes ${m - 1 - l}.` }; }
  if (k === 'tried') { const n = from(r, [100, 200, 400, 60]), o = from(r, [20, 10, 40].filter(v => n % v === 0)); return { ask: `${n} rules with no skill at all. Each has a 1 in ${o} chance to look good. How many look good?`, answer: n / o, why: `${n} / ${o} is ${n / o}. Every one of them would have a lovely curve.` }; }
  if (k === 'size') { const a = from(r, [14, 15, 18]); return { ask: `Makes ${a}% a year, trades 24 times. At your size each trade moves the price 0.5%. What % is left?`, answer: a - 12, why: `24 x 0.5 is 12. ${a} less 12 is ${a - 12}.` }; }
  const which = Math.floor(r() * 3); // honest cases leave time for the figures on the wall: costs, Sharpe, worst fall
  if (which === 0) { const a = from(r, [9, 10, 12, 15]), n = from(r, [20, 40, 60, 100]); return { ask: `Say it makes ${a}% a year, trades ${n} times, and each costs 0.05%. What % is left?`, answer: r1(a - n / 20), why: `${n} x 0.05 is ${n / 20}. ${a} less ${n / 20} is ${r1(a - n / 20)}.` }; }
  if (which === 1) { const [g, w] = from(r, [[12, 8], [10, 5], [6, 12], [15, 10], [8, 10], [18, 12], [10, 4]]); return { ask: `Another one gains ${g}% a year and wobbles by ${w}% a year. What is its Sharpe?`, answer: g / w, why: `Sharpe is gain over wobble: ${g} / ${w} is ${r1(g / w)}. ${g / w >= 1 ? 'That is good.' : 'Below 1: a bumpy ride for the money.'}` }; }
  const [hi, lo, end] = from(r, [[120, 90, 130], [150, 120, 160], [200, 150, 210], [125, 100, 140], [140, 70, 150], [110, 99, 120]]);
  return { ask: `£100 grows to £${hi}, drops to £${lo}, then ends at £${end}. What was its worst fall, in %?`, answer: r1((hi - lo) / hi * 100), why: `Measure from the top, not the start: ${hi - lo} out of ${hi} is ${r1((hi - lo) / hi * 100)}%.` };
}
/** Why the name you gave does not fit, in one short line, from this case's own numbers. */
export function whyNot(c, id) {
  const P = c.P, left = t => pct(probe(c, t).year), f = c.flaws[0];
  if (id === 'clean') return `${TRAY[f].name}: ${f === 'tried' ? `luck alone gives the best of ${P.tried} about ${pct(probe(c, 'tried').luck)} a year.` : `${pct(c.own.year)} a year turns into ${left(f)}.`}`;
  if (id === 'years') return f === 'tried' ? `Nothing was tuned. He kept the luckiest of ${P.tried} rules.` : f === 'best' ? 'No settings here. One single day made the money.' : `On new years it still makes ${left('years')} a year.`;
  if (id === 'tried') return f === 'years' ? 'It was ONE rule with 25 settings, not many rules.' : f === 'best' ? 'One rule, one lucky day. Cover that day and it is flat.' : `He tried ${P.tried}. The best luck of ${P.tried} makes ${pct(probe(c, 'tried').luck)}, not ${pct(c.own.year)}.`;
  return { wait: () => `He knew, then he paid. A day late: ${left('wait')}.`, fees: () => (P.counted ? 'The fees were already taken off.' : `${P.trades} trades x 0.05% is ${r1(P.trades / 20)}% a year. It can pay that.`), dead: () => 'No firm was missing from the list.',
    best: () => `Without its best day it still makes ${left('best')} a year.`, back: () => `With years 1 to 4 put back, it still makes ${left('back')} a year.`, size: () => 'The order is small next to what trades in a day.' }[id]();
}
/** Marks for one case out of 100: 50 for the right name, up to 30 for not needing many questions, 20 for the sum. said: flaw ids, or [] for
 * clean. Naming somebody honest costs 20, and so does waving a cheat through. used: questions asked. */
export function mark(c, said, { used = 3, sum: right = false } = {}) {
  const hit = said.filter(s => c.flaws.includes(s)).length, wrong = said.length - hit, exact = !wrong && hit === c.flaws.length; let m = 0, close = false;
  if (exact) m = 50 + 15 * Math.max(0, 2 - Math.max(0, used - Math.max(1, c.flaws.length))); else if (hit) m = 30 - 10 * wrong; else if (!c.flaws.length || !said.length) m = -20; else if ( c.flaws.some(f => (ALSO[f] || []).includes('years') || f === 'years') && ['years', 'tried', 'best'].includes(said[0])) { m = 30; close = true; } // it was luck, but the wrong luck
  return { exact, hit, wrong, close, marks: m + (right ? 20 : 0) };
}
export const score = list => Math.max(0, Math.min(1, sum(list) / (100 * CASES)));
export const nextLevel = (level, exact) => Math.max(1, Math.min(LEVELS, level + (exact >= 3 ? 1 : exact <= 1 ? -1 : 0)));
export const pay = list => { const s = score(list); return { xp: Math.round(40 + 80 * s), coins: 4 + Math.round(8 * s), skill: { stats: s, market: s }, won: s >= .6 }; };
/** What a verdict says, in one line. */
export const pct = x => { const v = Math.round(x * 100); return `${v}%`; };
