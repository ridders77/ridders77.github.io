/* Fool Yourself: an invented market with exactly one trading idea that works.

   Each day's return in a market is
     r(t) = noise(t) + push(t) - BOUNCE * sign(r(t-1))
   - noise: independent normal, 1% a day (1.8% on heavy-trading days, which are 1 day in 20).
   - push: some group has to trade after a known trigger day and takes n days to do it.
     A trigger at the close of day t adds (edge / n) * direction to each of the next n days,
     and part of it drifts back out afterwards.
   - bounce: a small daily reversal, real but smaller than the cost of trading it.

   Five groups are described to the player. One pushes the price in every year (the real idea),
   one stopped pushing it halfway through the past (the faded idea), three never did (duds).
   Prices have no long-run drift, so nothing earns money just by holding. */
const Engine = (() => {
  const YEAR = 252, MONTH = 21, PAST = 8 * YEAR, LIVE = 5 * YEAR, LEAD = 70;
  const COST = 0.0006;          // paid on each unit bought or sold
  const BOUNCE = 0.00045;       // smaller than the cost of chasing it
  const VOL = 0.01, HEAVY_VOL = 1.8, HEAVY_ODDS = 0.05;
  const RISK = 0.15;            // every strategy is sized to swing about 15% a year
  const FADE = 4 * YEAR;        // the faded idea stops here
  const MARKETS = ['Barley', 'Copper', 'Cocoa', 'Wool', 'Timber'];

  /* The five groups: the trigger they act on, how they trade, and the total push per trigger.
     Rarer triggers get a bigger push, so every group is about equally hard to spot.
     Once a group has finished, 55% of its push drifts back out over the next `back` days. Without
     that, just sitting on the right side all month would earn nearly as much as the real idea. */
  const BACK = 0.55;
  const STORIES = {
    fund:   { when: 'last',   way: 'against', look: 21, holds: [3, 5], back: 15, edge: 0.0052 },
    club:   { when: 'expiry', way: 'with',    look: 63, holds: [3, 5], back: 15, edge: 0.0052 },
    report: { when: 'report', way: 'with',    look: 1,  holds: [2, 3], back: 7,  edge: 0.0038 },
    margin: { when: 'heavy',  way: 'against', look: 1,  holds: [3, 5], back: 15, edge: 0.0052 },
    friday: { when: 'fri',    way: 'with',    look: 5,  holds: [1, 1], back: 3,  edge: 0.0021 }
  };

  const WHENS = ['every', 'mon', 'tue', 'wed', 'thu', 'fri', 'first', 'last', 'expiry', 'report', 'heavy', 'quiet', 'high', 'low', 'moon'];
  const WAYS = [['buy', 0], ['sell', 0], ['with', 1], ['with', 5], ['with', 21], ['with', 63], ['against', 1], ['against', 5], ['against', 21], ['against', 63]];
  const HOLDS = [1, 2, 3, 5, 10, 21];

  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const normal = u => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  const mix = (...xs) => xs.reduce((h, x) => Math.imul(h ^ x, 0x9E3779B1) ^ h >>> 13, 0x51ED270B) >>> 0;

  /* Is day t a trigger day? Day 0 is a Monday, months are 21 trading days and the report is every second Wednesday. */
  function isTrigger(when, d, t) {
    switch (when) {
      case 'every': return true;
      case 'mon': return t % 5 === 0;
      case 'tue': return t % 5 === 1;
      case 'wed': return t % 5 === 2;
      case 'thu': return t % 5 === 3;
      case 'fri': return t % 5 === 4;
      case 'first': return t % MONTH === 0;
      case 'last': return t % MONTH === MONTH - 1;
      case 'expiry': return t % MONTH === 10;
      case 'report': return t % 10 === 2;
      case 'heavy': return d.volume[t] > 2;
      case 'quiet': return d.volume[t] < 0.7;
      case 'moon': return Math.floor(t / 20.37) !== Math.floor((t - 1) / 20.37);
      case 'high': case 'low': {
        if (t < 50) return false;
        const s = when === 'high' ? 1 : -1;
        for (let i = t - 50; i < t; i++) if (s * d.level[i] >= s * d.level[t]) return false;
        return true;
      }
    }
  }
  const direction = (s, d, t) => s.way === 'buy' ? 1 : s.way === 'sell' ? -1 :
    t < s.look ? 0 : (s.way === 'with' ? 1 : -1) * Math.sign(d.level[t] - d.level[t - s.look]);

  /* The signal on every day for one trigger and direction. Kept, because the search asks for each one six times. */
  const kept = new WeakMap();
  function signals(s, d, to) {
    let mine = kept.get(d); if (!mine) kept.set(d, mine = {});
    const days = mine[s.when] ||= Uint8Array.from({ length: to }, (_, t) => isTrigger(s.when, d, t));
    return mine[s.when + s.way + s.look] ||= Int8Array.from({ length: to }, (_, t) => days[t] ? direction(s, d, t) : 0);
  }

  const empty = n => ({ ret: new Float64Array(n), level: new Float64Array(n), volume: new Float64Array(n) });

  /* Fill days [from, to) of one market. Earlier days must already be there. */
  function extend(world, d, from, to, seed) {
    const u = rng(seed), active = world.ideas.map(i => ({ ...i, push: new Float64Array(to + 30) }));
    /* Pushes still running from triggers just before `from`. */
    const fire = t => { for (const i of active) if ((i.role === 'real' || i.role === 'faded' && t < LEAD + FADE) && isTrigger(i.s.when, d, t)) {
      const dir = direction(i.s, d, t); for (let k = 1; k <= i.s.hold; k++) i.push[t + k] += dir * i.edge / i.s.hold;
      for (let k = 1; k <= i.back; k++) i.push[t + i.s.hold + k] -= dir * i.edge * BACK / i.back; } };
    for (let t = Math.max(0, from - 25); t < from; t++) fire(t);
    for (let t = from; t < to; t++) {
      const heavy = u() < HEAVY_ODDS;
      d.volume[t] = heavy ? 2.2 + u() * 1.6 : 0.6 + u() * 0.8;
      let r = VOL * (heavy ? HEAVY_VOL : 1) * normal(u);
      if (t) r -= BOUNCE * Math.sign(d.ret[t - 1]);
      for (const i of active) r += i.push[t];
      d.ret[t] = r; d.level[t] = (t ? d.level[t - 1] : 0) + r;
      fire(t);
    }
    return d;
  }

  /* Results of one strategy in one market over [from, to).
     The position is the average of the signals from the last `hold` days, so it is between -1 and 1.
     You trade at the close of the trigger day and earn from the next day on. */
  function run(s, d, from, to) {
    const gross = new Float64Array(to - from), cost = new Float64Array(to - from), sig = signals(s, d, to);
    let sum = 0, live = 0, pos = 0, trades = 0;
    for (let t = from - s.hold; t < to; t++) {
      if (t >= from) gross[t - from] = pos * d.ret[t];
      const dir = sig[t], old = t - s.hold;
      if (dir) { sum += dir; live++; if (t >= from) trades++; }
      if (old >= from - s.hold && sig[old]) { sum -= sig[old]; live--; }
      const next = live ? sum / live : 0;
      if (t >= from) cost[t - from] = Math.abs(next - pos) * COST;
      pos = next;
    }
    return { gross, cost, trades };
  }

  /* Average several markets, then size to RISK using `scale` (or this window's own swings). */
  function test(s, data, from, to, scale) {
    const n = to - from, gross = new Float64Array(n), cost = new Float64Array(n), parts = data.map(d => run(s, d, from, to));
    for (const p of parts) for (let i = 0; i < n; i++) { gross[i] += p.gross[i] / parts.length; cost[i] += p.cost[i] / parts.length; }
    let m = 0, v = 0;
    for (const x of gross) m += x / n;
    for (const x of gross) v += (x - m) ** 2 / n;
    const sd = Math.sqrt(v);
    scale = scale || (sd ? RISK / Math.sqrt(YEAR) / sd : 0);
    let before = 0, after = 0;
    for (let i = 0; i < n; i++) { gross[i] *= scale; cost[i] *= scale; before += gross[i]; after += gross[i] - cost[i]; }
    const years = n / YEAR;
    return { gross, cost, scale, trades: parts.reduce((a, p) => a + p.trades, 0), before, after,
      ratioBefore: before / years / RISK, ratioAfter: after / years / RISK };
  }

  const all = [];
  for (const when of WHENS) for (const [way, look] of WAYS) for (const hold of HOLDS) all.push({ when, way, look, hold });

  function shuffled(u) {
    const names = Object.keys(STORIES);
    for (let i = names.length - 1; i; i--) { const j = Math.floor(u() * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; }
    return names;
  }
  const leader = seed => shuffled(rng(mix(seed, 1)))[0];
  function build(seed) {
    const u = rng(mix(seed, 1)), names = shuffled(u);
    const ideas = names.map((name, i) => {
      const { when, way, look, holds, back, edge } = STORIES[name];
      return { name, role: ['real', 'faded', 'dud', 'dud', 'dud'][i], back, edge: i === 1 ? edge * 1.35 : edge, s: { when, way, look, hold: holds[Math.floor(u() * 2)] } };
    });
    const world = { seed, ideas };
    world.past = MARKETS.map((_, m) => extend(world, empty(LEAD + PAST), 0, LEAD + PAST, mix(seed, 2, m)));
    return world;
  }
  const past = (world, s, m) => test(s, m < 0 ? world.past : [world.past[m]], LEAD, LEAD + PAST);

  /* A market is only used if its PAST gives a fair game (find-seeds.js does this ahead of time and
     saves the seeds). The future is never looked at here:
     - the real idea made money after costs in both halves of the past, and the faded one looked good overall;
     - the real idea is outside the top ten of a search of the opening market. */
  function fair(world) {
    const idea = world.ideas[0].s, real = past(world, idea, -1), faded = past(world, world.ideas[1].s, -1);
    let a = 0, b = 0;
    for (let i = 0; i < PAST; i++) { const x = real.gross[i] - real.cost[i]; if (i < PAST / 2) a += x; else b += x; }
    if (!(real.ratioAfter > 0.8 && a > 0.2 && b > 0.2 && faded.ratioAfter > 0.5)) return false;
    // The day after the fund's trigger, or any Wednesday, catches much of the same push.
    const near = { last: 'first', report: 'wed' }[idea.when];
    return search(world, 0).slice(0, 10).every(x => x.s.when !== idea.when && !(x.s.when === near && x.s.way === idea.way));
  }

  /* One possible next five years, continuing from the same past. */
  function future(world, k) {
    return world.past.map((p, m) => {
      const n = LEAD + PAST, d = empty(n + LIVE);
      d.ret.set(p.ret); d.level.set(p.level); d.volume.set(p.volume);
      return extend(world, d, n, n + LIVE, mix(world.seed, 3, m, k));
    });
  }
  const live = (s, data, m, scale) => test(s, m < 0 ? data : [data[m]], LEAD + PAST, LEAD + PAST + LIVE, scale);

  const search = (world, m) => all.map(s => { const r = past(world, s, m); return { s, before: r.before, after: r.after }; }).sort((a, b) => b.before - a.before);

  return { YEAR, MONTH, PAST, LIVE, LEAD, COST, RISK, FADE, MARKETS, STORIES, WHENS, WAYS, HOLDS, all, build, leader, fair, past, future, live, search, test, isTrigger, extend, empty, mix, rng };
})();
if (typeof module !== 'undefined') module.exports = Engine;
