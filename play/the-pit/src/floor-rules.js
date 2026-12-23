// The maths of the trading floor. Pure, seeded, no page code. Three games: THE LADDER (an order book), THE TWINS (a pair of linked
// prices) and SMILE WALL (option prices that break a rule). Money is in points. Interest and fees are zero, and the screens say so.

/** Repeatable random numbers from a whole-number seed (mulberry32). */
export function stream(seed) { let h = seed >>> 0; return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const normal = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const plural = (n, s, p = s + 's') => `${n} ${n === 1 ? s : p}`;

// ===================================================================== 1. THE LADDER
/**
 * THE MODEL, one beat at a time. The crowd bids `half` ticks under a middle price and offers `half` ticks over it.
 *   move()  1. The moves that were due arrive: the middle and the whole crowd shift. If the crowd now crosses an order you left
 *              behind, you are filled at your old price (that is what stale means).
 *           2. The two queues at the best prices wander. Lean = (buyers - sellers) / (buyers + sellers), from -1 to 1.
 *           3. The next move is drawn: a jump of 2 to 4 ticks with chance `jump`, else one tick with chance `small`, else nothing.
 *              It is up with chance 1/2 + PULL * lean. That is the only thing the queues know, and it is only a little.
 *              It lands `lag` beats later. Until then only the informed know it: fair value = middle + moves on their way.
 *   flow()  Somebody may take. If a jump is on its way, an informed taker comes with chance `sharp` and trades with the jump.
 *           Otherwise, with chance `noise`, a random one comes, equally likely to buy or sell. Nobody can tell you which was which.
 *           Best price first. At the same price, first come, first served: you wait behind `ahead` lots.
 * News (level 4): a jump of 5 or 6 ticks, either way, with a warning of NEWS_WARN beats. The leader (level 5) already shows the fair value.
 */
export const PULL = .35, MAX_POS = 5, NEWS_WARN = 5, SESSION = 120;
export const LADDERS = [
  { name: 'THE QUIET HOUR', note: 'Slow. Learn the rhythm.', beat: 1.3, half: 2, depth: 4, noise: .62, jump: .05, small: .14, sharp: .8, lag: 1, par: 55 },
  { name: 'PUBS ARE SHUT', note: 'Faster, and more people who know things.', beat: 1.05, half: 2, depth: 4, noise: .62, jump: .07, small: .18, sharp: .85, lag: 1, par: 75 },
  { name: 'THIN ICE', note: 'Few orders, a wide spread, big jumps.', beat: .95, half: 3, depth: 2, noise: .4, jump: .09, small: .2, sharp: .9, lag: 1, par: 105 },
  { name: 'NEWS NIGHT', note: 'Headlines. Pull your orders when Jack shouts.', beat: .9, half: 2, depth: 4, noise: .6, jump: .07, small: .2, sharp: .85, lag: 1, news: 26, par: 75 },
  { name: 'FOLLOW THE LEADER', note: 'A bigger market moves first. Watch it.', beat: .85, half: 2, depth: 4, noise: .55, jump: .08, small: .2, sharp: .8, lag: 3, leader: true, par: 70 },
];
const total = a => a.reduce((x, y) => x + y, 0);

export function ladder(seed, level = 1) {
  const o = LADDERS[level - 1], r = stream(seed), beats = Math.round(SESSION / o.beat);
  const g = { o, level, beats, t: 0, mid: 100, mids: [100], qb: o.depth, qa: o.depth, pend: Array(o.lag).fill(0), pos: 0, cash: 0, bid: null, ask: null, fills: [], tape: [], newsIn: null, peak: 0, held: 0 };
  Object.defineProperties(g, { best: { get: () => ({ bid: g.mid - o.half, ask: g.mid + o.half }) }, lean: { get: () => (g.qb - g.qa) / (g.qb + g.qa) }, fair: { get: () => g.mid + total(g.pend) }, over: { get: () => g.t >= beats }, pnl: { get: () => g.cash + g.pos * g.mid } });
  // t0: the beat whose middle price this trade is measured against
  function fill(side, price, how, t0 = g.t) { g.pos += side; g.cash -= side * price; g.peak = Math.max(g.peak, Math.abs(g.pos)); const f = { side, price, how, t: t0 }; g.fills.push(f); if (how !== 'take' || side * g.pos >= MAX_POS) g[side > 0 ? 'bid' : 'ask'] = null; return f; }
  const book = side => side > 0 ? { touch: g.best.bid, q: g.qb } : { touch: g.best.ask, q: g.qa };
  /** Post one lot. side 1 buys, -1 sells. A price that reaches the other side trades at once, at the best price there. */
  g.post = (side, price) => {
    if (side * g.pos >= MAX_POS) return { why: 'full' }; const across = side > 0 ? g.best.ask : g.best.bid;
    if (side * (price - across) >= 0) return { fill: fill(side, across, 'take') };
    const mine = side > 0 ? g.ask : g.bid; if (mine && side * (price - mine.price) >= 0) return { why: 'self' }; // never trade with yourself
    const b = book(side), ahead = price === b.touch ? b.q : side * (price - b.touch) > 0 ? 0 : o.depth; return { order: g[side > 0 ? 'bid' : 'ask'] = { price, ahead } };
  };
  g.cancel = side => { g[side > 0 ? 'bid' : 'ask'] = null; };
  g.take = side => (side * g.pos >= MAX_POS ? { why: 'full' } : { fill: fill(side, side > 0 ? g.best.ask : g.best.bid, 'take') });
  g.move = () => {
    if (g.over) return { over: true }; const was = g.mid, step = g.pend.shift(), t0 = g.t, out = { step, fills: [] }; g.mid += step; g.t++; g.mids.push(g.mid); g.held += Math.abs(g.pos);
    if (g.bid && g.bid.price >= g.best.ask) out.fills.push(fill(1, g.bid.price, 'stale', t0)); if (g.ask && g.ask.price <= g.best.bid) out.fills.push(fill(-1, g.ask.price, 'stale', t0));
    const walk = q => clamp(q + int(r, -1, 1) + (r() < .3 ? Math.sign(o.depth - q) : 0) + (r() < .15 ? int(r, -2, 3) : 0), 1, o.depth * 2 + 1);
    const nb = walk(g.qb), na = walk(g.qa); for (const [k, q, n, touch] of [['bid', g.qb, nb, g.best.bid], ['ask', g.qa, na, g.best.ask]]) { const m = g[k]; if (!m) continue; if (m.price === touch) m.ahead = Math.min(m.ahead - (n < q && r() < .5 ? 1 : 0), n); else if ((m.price - touch) * (k === 'bid' ? 1 : -1) > 0) m.ahead = 0; m.ahead = Math.max(0, m.ahead); }
    g.qb = nb; g.qa = na; const dir = r() < .5 + PULL * g.lean ? 1 : -1, k = r(); let next = k < o.jump ? dir * int(r, 2, 4) : k < o.jump + o.small ? dir : 0;
    if (g.newsIn != null) { g.newsIn--; if (g.newsIn === o.lag) next = (r() < .5 ? 1 : -1) * int(r, 5, 6); else if (g.newsIn <= 0) { g.newsIn = null; out.news = 'now'; } } // newsIn: beats until it lands
    else if (o.news && g.t > 8 && g.t < beats - 12 && r() < 1 / o.news) { g.newsIn = NEWS_WARN; out.news = 'soon'; }
    g.pend.push(next); out.was = was; return out;
  };
  /** Trades `size` lots against the book. side 1 is a buyer. Returns your fill, if any. */
  g.hit = (side, size, informed = false) => {
    const mine = side > 0 ? g.ask : g.bid, touch = side > 0 ? g.best.ask : g.best.bid, k = side > 0 ? 'qa' : 'qb', out = { side, size, price: touch, informed, fill: null }; let left = size;
    if (mine && side * (touch - mine.price) > 0) { out.price = mine.price; out.fill = fill(-side, mine.price, 'make'); left--; }
    else if (mine && mine.price === touch) { if (mine.ahead < left) { out.fill = fill(-side, touch, 'make'); left--; } else mine.ahead -= left; }
    if (left > 0) g[k] = Math.max(1, g[k] - left); g.tape.push(out); if (g.tape.length > 8) g.tape.shift(); return out;
  };
  g.flow = () => { if (g.over) return null; const big = g.pend.find(m => Math.abs(m) > 1), a = r(), b = r(), n = int(r, 1, 4); if (big && Math.abs(big) < 5 && a < o.sharp) return g.hit(Math.sign(big), n + 1, true); return r() < o.noise ? g.hit(b < .5 ? 1 : -1, n) : null; };
  g.pend[o.lag - 1] = 0; return g;
}
/**
 * Where the money came from. Trade i: side s (1 buy, -1 sell), price p, at beat t, with M the crowd's middle and E the last middle.
 *   P&L = sum of s(E - p) = sum of s(M[t] - p)          SPREAD: how far from the middle you traded. Makers earn it, takers pay it.
 *                         + sum of s(M[t+lag] - M[t])   PICKED OFF: where the price went straight after. Usually against you.
 *                         + sum of s(E - M[t+lag])      HOLDING: what the lots you were left with did later. Mostly luck.
 * The middles cancel in a chain, so the three parts add up to the P&L exactly, always.
 */
export function split(g) {
  const E = g.mid, out = { spread: 0, picked: 0, holding: 0 }, last = g.mids.length - 1;
  for (const f of g.fills) { const m0 = g.mids[f.t], m1 = g.mids[Math.min(last, f.t + g.o.lag)]; out.spread += f.side * (m0 - f.price); out.picked += f.side * (m1 - m0); out.holding += f.side * (E - m1); }
  return { ...out, pnl: g.pnl, makes: g.fills.filter(f => f.how === 'make').length, takes: g.fills.filter(f => f.how === 'take').length, stale: g.fills.filter(f => f.how === 'stale').length };
}
/** 0 to 1: half for the total, half for the part that is skill (spread and picked off), against what a steady quoter makes. */
export const ladderMark = g => { const s = split(g); return clamp((.5 * g.pnl + .5 * (s.spread + s.picked)) / g.o.par); };
/** The one thing to do better: the biggest leak first. */
export function ladderTip(g) {
  const s = split(g), n = g.fills.length, avg = g.held / g.beats;
  if (n < g.beats / 14) return `${n ? `Only ${plural(n, 'trade')}` : 'No trades'} in two minutes. Keep a bid and an ask up. One tick inside the crowd puts you first in the queue.`;
  if (s.stale > 1 && s.stale >= n * .1) return `${s.stale} of your ${n} trades were stale: the price moved and your old order did not. When the middle moves, press ENTER to go with it.`;
  if (s.takes > s.makes * .5 && s.takes > 3) return `You took ${s.takes} times. Each one pays the spread instead of earning it. Take only to get out of trouble.`;
  if (avg > 2.4) return `You held ${avg.toFixed(1)} lots on average. That is a bet, not a business. When you own some, drop your ask one tick so you sell next. Same money, far less worry.`;
  if (-s.holding > s.spread + Math.min(0, s.picked)) return `Waiting earned ${Math.round(s.spread)}. What you were still holding lost ${Math.round(-s.holding)}. Own some? Drop your ask one tick, so you sell next. Be flat before news.`;
  if (-s.picked > s.spread * .6) return 'Too much was picked off. The price tends to run towards the shorter queue. Many buyers, few sellers? Bid a tick higher, and do not be first to sell.';
  return n < g.beats / 6 ? 'Clean, but quiet. Try quoting one tick inside the crowd when the queues are even: less per trade, far more trades.' : 'Good session. Next step: when one queue is far longer, join it one tick inside. The price tends to follow the crowd.';
}

// ===================================================================== 2. THE TWINS
/**
 * Two prices: B = beta * A + 40 + gap. A is a pure random walk, so nobody has an edge on it. The gap is pulled home every day:
 *   gap[t+1] = keep * gap[t] + sigma * noise.    Its usual swing is sd = sigma / sqrt(1 - keep^2).   z = gap / sd.
 * So the expected move tomorrow is -(1 - keep) * gap. After a BREAK the pull is gone and the gap drifts away by `drift` sd a day.
 * You hold u units of the gap (u > 0: long 1 B, short h A each). A day pays u * (change in B - h * change in A)
 *   = u * expected change in gap  +  u * (beta - h) * change in A  +  u * the surprise.
 * Added up: EDGE, WRONG HEDGE, LUCK. Take off COSTS and you have the P&L, exactly. The mark is on edge less costs, not on luck.
 */
export const TWIN_DAYS = 110, STOP_Z = 3.5, MAX_UNITS = 3, DRIFT = .3;
export const TWINS = [
  { name: 'BROTHERS', note: 'One for one, and the link holds.', day: .72, keep: .88, betas: [1], cost: .25, breaks: 0 },
  { name: 'STEP-BROTHERS', note: 'The link can break. Know when to leave.', day: .7, keep: .89, betas: [1], cost: .3, breaks: .6 },
  { name: 'BIG TWIN, LITTLE TWIN', note: 'One moves more than the other. Hedge it.', day: .68, keep: .89, betas: [2, .5, 1.5], cost: .3, breaks: .4 },
  { name: 'NOT SPEAKING', note: 'Slower to make up, more likely to split.', day: .62, keep: .9, betas: [2, .5, 1.5], cost: .3, breaks: .5 },
  { name: 'IN COURT', note: 'All of it, quickly, and trading is dear.', day: .55, keep: .9, betas: [2, .5, 1.5, 3], cost: .4, breaks: .6 },
];
export function twins(seed, level = 1, fixed = {}) {
  const o = { ...TWINS[level - 1], ...fixed }, r = stream(seed), beta = o.betas[int(r, 0, o.betas.length - 1)], sd = 2, sigma = sd * Math.sqrt(1 - o.keep ** 2), HIST = 40;
  const breakAt = r() < o.breaks ? int(r, 30, 70) : Infinity, away = r() < .5 ? 1 : -1, A = [60], x = [normal(r) * sd], ex = [];
  for (let i = 0; i < HIST + TWIN_DAYS; i++) { const day = i - HIST, off = day >= breakAt, e = off ? away * DRIFT * sd : -(1 - o.keep) * x[i]; ex.push(e); A.push(A[i] + normal(r) * 1.1); x.push(x[i] + e + sigma * normal(r)); }
  const g = { o, level, beta, sd, breakAt, HIST, t: 0, h: 1, u: 0, trades: [], edge: 0, hedge: 0, luck: 0, costs: 0, path: x, A, late: 0 };
  Object.defineProperties(g, { i: { get: () => HIST + g.t }, gap: { get: () => x[HIST + g.t] }, z: { get: () => x[HIST + g.t] / sd }, over: { get: () => g.t >= TWIN_DAYS }, broken: { get: () => g.t >= breakAt }, pnl: { get: () => g.edge + g.hedge + g.luck - g.costs } });
  g.price = i => [A[i], beta * A[i] + 40 + x[i]];
  /** Moves of the last days, for choosing the hedge: pairs [change in A, change in B]. */
  g.moves = (n = 26) => Array.from({ length: n }, (_, k) => { const i = g.i - n + k, p = g.price(i), q = g.price(i + 1); return [q[0] - p[0], q[1] - p[1]]; });
  g.hedges = () => (beta === 3 || beta === 1.5 ? [.5, 1.5, 3] : [.5, 1, 2]);
  /** dir -1: sell the gap (bet it shrinks from above). 1: buy it. 0: close everything. */
  g.trade = dir => {
    if (g.over) return null; const to = dir ? clamp(g.u + dir, -MAX_UNITS, MAX_UNITS) : 0, n = Math.abs(to - g.u); if (!n) return null; const opens = Math.abs(to) > Math.abs(g.u); g.u = to; g.costs += n * o.cost * sd / 2; let q = null;
    // worth: what the trade earns on average if you hold it until the gap is home, less getting in and out
    if (opens) g.trades.push(q = { dir, z: g.z, t: g.t, broken: g.broken, worth: g.broken ? dir * away * DRIFT * sd * 5 - o.cost * sd : -dir * g.gap - o.cost * sd }); return { n, opens, trade: q };
  };
  g.step = () => { if (g.over) return; const i = g.i, e = ex[i], dx = x[i + 1] - x[i]; if (g.u) { g.edge += g.u * e; g.luck += g.u * (dx - e); g.hedge += g.u * (beta - g.h) * (A[i + 1] - A[i]); if (g.broken && Math.sign(g.u) !== away && Math.abs(g.z) > STOP_Z) g.late++; } g.t++; };
  return g;
}
/** A steady player on the same path: one unit at z = 1.2, another at 1.8, home by 0.2, out for good past the stop. */
export function twinBench(g0) {
  const g = twins(g0.seed, g0.level, g0.fixed); g.h = g.beta; let out = false;
  while (!g.over) { const a = Math.abs(g.z), want = out ? 0 : a > STOP_Z ? (out = true, 0) : a > 1.8 ? 2 : a > 1.2 ? Math.max(1, Math.abs(g.u)) : a < .2 || g.u * g.gap > 0 ? 0 : Math.abs(g.u); const to = want ? (g.u ? Math.sign(g.u) : -Math.sign(g.gap)) * want : 0; if (!to && g.u) g.trade(0); while (to && g.u !== to && g.trade(Math.sign(to - g.u))); g.step(); }
  return g;
}
export const twinMark = (gs, bench) => { const net = gs.reduce((a, g) => a + g.edge - g.costs - (g.h === g.beta ? 0 : 3), 0), top = Math.max(8, bench.reduce((a, g) => a + g.edge - g.costs, 0)); return clamp(net / top); };
/** mark: what twinMark gave, so that nobody is told 'well traded' for a poor night. */
export function twinTip(gs, mark = 1) {
  const tr = gs.flatMap(g => g.trades), after = tr.filter(t => t.broken && t.worth < 0).length, early = tr.filter(t => Math.abs(t.z) < 1), wrong = tr.filter(t => t.dir * t.z > 0 && !t.broken), late = Math.max(...gs.map(g => g.late)), hedge = gs.find(g => g.h !== g.beta && g.trades.length);
  if (!tr.length) return 'You never traded. Waiting is a skill, but past z = 1.5 the odds are properly on your side.';
  if (wrong.length > 1) return `${wrong.length} trades bet on the gap getting wider. The pull is towards the middle: sell it when it is high, buy it when it is low.`;
  if (late > 4) return `You held a broken pair for ${late} days past z = ${STOP_Z}. Further than ever does not mean cheaper than ever. It means you may be wrong. Close it.`;
  if (hedge) return `B moves ${hedge.beta} for every 1 in A, and you hedged ${hedge.h}. The rest was a plain bet on the market, with no edge in it.`;
  if (early.length > tr.length * .4) return `${early.length} of ${tr.length} trades went in below z = 1. The pull there hardly covers the cost. Wait for 1.5.`;
  if (mark < .6 && after) return `${plural(after, 'trade')} went in after the pair had split up. When the gap stops coming home and keeps drifting one way, leave that pair alone.`;
  if (mark < .6) return 'The odds were on your side, but you used them too little. Go in at 1.5, add a second unit near 2, close near the middle, then look for the next one.';
  return 'Well traded. To earn more, add a second unit past z = 2, and close near the middle, not after it.';
}

// ===================================================================== 3. SMILE WALL
/**
 * No interest, no dividends. C(K) is the price of the right to buy at K. Whatever the share does, these must hold, or there is free money:
 *   FALL    C(low) >= C(high).                       A lower strike is worth at least as much.
 *   GAP     C(low) - C(high) <= high - low.          The two can never pay more than the strike gap apart.
 *   FLY     C(low) + C(high) >= 2 C(middle).         That bundle never pays less than nothing.
 *   PARITY  C - P = S - K.                           Owning the call and owing the put is the same as buying the share at K.
 *   TIME    C(later) >= C(sooner), same strike.      More time cannot hurt.
 * The walls are built from whole-number falls between strikes that shrink as the strike rises, so a clean wall breaks nothing.
 */
export const RULES = {
  fall: { name: 'CALLS FALL', short: 'Calls get cheaper as the strike goes up.', teach: 'A call is the right to BUY at the strike. Buying at 90 beats buying at 100, so the 90 call can never be the cheaper one.' },
  gap: { name: 'BUT NOT TOO FAST', short: 'Next door calls differ by the strike gap at most.', teach: 'Buying at 90 beats buying at 100 by exactly 10, never more. So the two calls can never be more than 10 apart.' },
  fly: { name: 'NO HUMPS', short: 'A call is never dearer than the average of its neighbours.', teach: 'Prices must sag like a washing line. If the middle call costs more than the average of its two neighbours, there is a hump, and a hump is free money.' },
  parity: { name: 'CALL AND PUT AGREE', short: 'Call minus put = share minus strike.', teach: 'A put is the right to SELL at the strike. Own the call, owe the put, and you buy the share at K whatever happens. So call - put = share - strike.' },
  time: { name: 'TIME ADDS', short: 'The later call never costs less.', teach: 'The later call can do everything the sooner one can, and then has time to spare. Same strike: it can never cost less.' },
};
export const WALLS = [
  { name: 'FIRST BRICKS', note: 'Two rules, five prices.', n: 5, kinds: ['fall', 'gap'], secs: 34 },
  { name: 'THE HUMP', note: 'Now the prices must sag, too.', n: 5, kinds: ['fly', 'fall', 'gap', 'fly'], secs: 32 },
  { name: 'TWO SIDES', note: 'Puts join in.', n: 5, kinds: ['parity', 'fly', 'parity', 'gap', 'fall'], secs: 34 },
  { name: 'TWO CLOCKS', note: 'And a later date.', n: 6, kinds: ['time', 'fly', 'parity', 'time', 'gap'], secs: 34 },
  { name: 'THE WHOLE WALL', note: 'Anything, anywhere, quickly.', n: 7, kinds: ['fly', 'parity', 'time', 'fall', 'gap'], secs: 26 },
];
export const WALL_ROUNDS = 8;
/** Every rule that a wall breaks, worked out directly from the prices: [{ kind, at: columns, by }]. */
export function broken(w) {
  const { K, C, P, C2, S } = w, out = [], step = K[1] - K[0];
  for (const row of [C, C2].filter(Boolean)) for (let i = 0; i < K.length; i++) {
    if (i && row[i] > row[i - 1]) out.push({ kind: 'fall', at: [i - 1, i], by: row[i] - row[i - 1], row });
    if (i && row[i - 1] - row[i] > step) out.push({ kind: 'gap', at: [i - 1, i], by: row[i - 1] - row[i] - step, row });
    if (i && i < K.length - 1 && 2 * row[i] > row[i - 1] + row[i + 1]) out.push({ kind: 'fly', at: [i - 1, i, i + 1], by: 2 * row[i] - row[i - 1] - row[i + 1], row });
  }
  if (P) K.forEach((k, i) => { const e = C[i] - P[i] - (S - k); if (e) out.push({ kind: 'parity', at: [i], by: Math.abs(e), e }); });
  if (C2) K.forEach((k, i) => { if (C2[i] < C[i]) out.push({ kind: 'time', at: [i], by: C[i] - C2[i] }); });
  return out;
}
const falls = (r, n) => { const d = [int(r, 1, 2)]; while (d.length < n - 1) d.unshift(d[0] + 1 + (d[0] + (n - 1 - d.length) * 2 <= 9 && r() < .6 ? 1 : 0)); return d; };
/** Legs: { t: 'C' call, 'P' put, 'S' share, 'L' later call; i: column; q: how many, minus is sold }. */
export const priceOf = (w, l) => (l.t === 'S' ? w.S : { C: w.C, P: w.P, L: w.C2 }[l.t][l.i]);
export const costOf = (w, legs) => legs.reduce((a, l) => a + l.q * priceOf(w, l), 0);
/** What the legs pay if the share ends at s. The later call is counted at the least it can be worth then. */
export const payAt = (w, legs, s) => legs.reduce((a, l) => a + l.q * (l.t === 'S' ? s : l.t === 'P' ? Math.max(0, w.K[l.i] - s) : Math.max(0, s - w.K[l.i])), 0);
/** The least the trade makes, wherever the share ends. The profit is straight between strikes, so the strikes, 0 and far away are enough. */
export function locked(w, legs) { const far = w.K.at(-1) + 500, c = costOf(w, legs), at = s => payAt(w, legs, s) - c; return at(far + 1) < at(far) - 1e-9 ? -Infinity : Math.min(...[0, ...w.K, far].map(at)); }
const NAME = { C: 'CALL', P: 'PUT', L: 'LATER CALL' };
export const say = (w, legs) => ['BUY', 'SELL'].map((v, k) => { const ls = legs.filter(l => (k ? l.q < 0 : l.q > 0)); return ls.length ? `${v} ${ls.map(l => (l.t === 'S' ? 'THE SHARE' : `${Math.abs(l.q) > 1 ? Math.abs(l.q) + ' x ' : ''}${w.K[l.i]} ${NAME[l.t]}`)).join(' + ')}` : ''; }).filter(Boolean);
const flip = legs => legs.map(l => ({ ...l, q: -l.q })), C = (i, q) => ({ t: 'C', i, q });
const fixFor = (kind, w, b) => { const [i, j, k] = b.at; return kind === 'fall' ? [C(i, 1), C(j, -1)] : kind === 'gap' ? [C(j, 1), C(i, -1)] : kind === 'fly' ? [C(i, 1), C(k, 1), C(j, -2)] : kind === 'time' ? [{ t: 'L', i, q: 1 }, C(i, -1)] : b.e > 0 ? [{ t: 'S', q: 1 }, { t: 'P', i, q: 1 }, C(i, -1)] : [C(i, 1), { t: 'P', i, q: -1 }, { t: 'S', q: -1 }]; };
/** Could changing only the prices in column c mend the wall? Tried by brute force, so a puzzle never has two honest answers. */
function mends(w, c, row, known = RULES) { const v = w[row]; for (let p = 0; p <= 90; p++) { const n = { ...w, [row]: v.map((q, i) => (i === c ? p : q)) }; if (!broken(n).some(b => known[b.kind])) return true; } return false; }
const WHY = {
  fall: (w, b) => `The ${w.K[b.at[1]]} call costs ${w.C[b.at[1]]}, more than the ${w.K[b.at[0]]} call at ${w.C[b.at[0]]}, but it is the worse ticket. Buy the good one, sell the dear one, keep ${b.by}.`,
  gap: (w, b) => `The two calls are ${w.C[b.at[0]] - w.C[b.at[1]]} apart, but can never pay more than ${w.K[1] - w.K[0]} apart. You collect ${b.by + w.K[1] - w.K[0]} and owe ${w.K[1] - w.K[0]} at the very worst.`,
  fly: (w, b) => `Neighbours average ${(w.C[b.at[0]] + w.C[b.at[2]]) / 2}, the ${w.K[b.at[1]]} call costs ${w.C[b.at[1]]}. Buy the neighbours, sell two of the hump. It never pays less than 0.`,
  parity: (w, b) => { const i = b.at[0]; return `Call - put = ${w.C[i]} - ${w.P[i]} = ${w.C[i] - w.P[i]}. Share - strike = ${w.S} - ${w.K[i]} = ${w.S - w.K[i]}. Buy the cheap side, sell the dear one. The share cancels out.`; },
  time: (w, b) => `The later ${w.K[b.at[0]]} call costs ${w.C2[b.at[0]]}, the sooner one ${w.C[b.at[0]]}. More time for less money. Buy the later, sell the sooner, keep ${b.by}.`,
};
/** One wall with one bad price. { K, S, C, P?, C2?, kind, col, by, trades: [{ legs, lock }], right, why } */
export function wall(seed, level = 1, round = 0) {
  const o = WALLS[level - 1], kind = o.kinds[round % o.kinds.length], r = stream(seed * 31 + round * 977 + level), n = o.n;
  for (let tries = 0; tries < 20000; tries++) {
    const d = falls(r, n), K0 = int(r, 6, 12) * 10, K = d.concat(0).map((_, i) => K0 + i * 10), last = int(r, 1, 3), c = K.map((_, i) => last + d.slice(i).reduce((a, b) => a + b, 0));
    const S = c[0] + K0 - int(r, 1, 3), w = { K, S, C: c, step: 10 }; if (d[0] > 9) continue;
    if (o.kinds.includes('parity')) w.P = c.map((v, i) => v - S + K[i]); if (o.kinds.includes('time')) { const up = int(r, 2, 3); w.C2 = c.map(v => v + up); }
    if (broken(w).length) continue;
    const row = kind === 'time' ? 'C2' : kind === 'parity' ? 'P' : 'C', col = int(r, 0, n - 1), by = (kind === 'time' ? -1 : r() < .5 ? 1 : -1) * int(r, 1, kind === 'time' ? 6 : 9), bad = { ...w, [row]: w[row].map((v, i) => (i === col ? v + by : v)) };
    if (row === 'C' && w.P) bad.P = bad.C.map((v, i) => v - S + K[i]); // the put follows its call, so parity gives nothing away
    if (bad[row][col] < 1 || (bad.P && Math.min(...bad.P) < 0)) continue;
    const all = broken(bad), hits = all.filter(b => b.kind === kind && b.at.includes(col)); if (hits.length !== 1) continue;
    if (kind === 'fall' && all.some(b => b.kind === 'gap')) continue; if (kind === 'gap' && all.some(b => b.kind === 'fall')) continue; if (kind === 'fly' && all.some(b => b.kind !== 'fly')) continue;
    if (kind === 'fly' && hits[0].at[1] !== col) continue; if (kind === 'parity' && all.length > 1) continue; if (kind === 'time' && all.some(b => b.kind !== 'time' && b.row !== bad.C2)) continue;
    const bare = { K, S, C: bad.C }; if (row === 'C' && K.some((_, i) => i !== col && mends(bare, i, 'C'))) continue;
    if (row === 'C2' && K.some((_, i) => i !== col && mends({ K, S, C: bad.C, C2: bad.C2 }, i, 'C2'))) continue;
    const b = hits[0], good = fixFor(kind, bad, b), lock = locked(bad, good); if (!(lock > 0)) continue;
    // two trades that look right and are not
    const others = [flip(good)], i = b.at[0], j = b.at.at(-1), free = K.map((_, q) => q).filter(q => q < n - 1 && !b.at.includes(q));
    const near = [[C(col, 1)], [C(col, -1)], ...(free.length ? [[C(free[int(r, 0, free.length - 1)], 1)]] : []), ...(kind === 'fly' ? [[C(b.at[1], -1), C(i, 1)], [C(b.at[1], -1), C(j, 1)]] : []), ...(kind === 'parity' ? [good.filter(l => l.t !== 'S')] : []), ...(kind === 'time' && col ? [[{ t: 'L', i: col, q: 1 }, C(col - 1, -1)]] : [])].filter(l => locked(bad, l) <= 0);
    if (locked(bad, others[0]) > 0 || !near.length) continue; others.push(near[near.length > 3 ? int(r, near.length - 2, near.length - 1) : near.length - 1]);
    const right = int(r, 0, 2), trades = others.map(legs => ({ legs, lock: locked(bad, legs) })); trades.splice(right, 0, { legs: good, lock });
    // Before NO HUMPS is taught, either brick of the pair is an honest answer: nothing you know says which of the two is wrong
    const known = Object.fromEntries(o.kinds.map(k => [k, 1])), ok = known.fly ? [col] : K.map((_, i) => i).filter(i => i === col || (b.at.includes(i) && mends(bare, i, 'C', known)));
    return { ...bad, kind, col, ok, cols: b.at, by: b.by, row, trades, right, why: WHY[kind](bad, b), secs: o.secs, was: w[row][col] };
  }
  throw new Error(`no wall for seed ${seed} level ${level} round ${round}`);
}
