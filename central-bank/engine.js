/* The economy behind the game. No screen code here, so the tests can run it alone.

   Everything is per cent. One step is one month.

   gap        how far spending is above (+) or below (-) what the economy can supply
   jobless    unemployment. Settles at 4.5 when the gap is 0; one point of gap is half a point of unemployment
   prices     inflation, per year. The goal is 2
   expect     the inflation people expect. It sits near 2 while they trust the bank and drifts to actual inflation when they don't
   trust      0 to 1. Falls while inflation is more than 1 point from the goal and rates aren't fighting it, and when a promise is broken
   drag       how tight money has felt lately: the interest rate, less expected inflation, less the neutral rate,
              smoothed over several months. This smoothing is why a rate change takes most of a year to show

   Shocks are drawn from a seed before the first month, so any two sets of decisions can be run
   through exactly the same bad luck. That is how the comparison at the end is made. */
(function (root) {
  const GOAL = 2, JOBS = 4.5, NEUTRAL = 1, MONTHS = 48, MAXRATE = 20;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const quarter = x => Math.round(x * 4) / 4;

  function rng(seed) {               // mulberry32
    let a = seed >>> 0;
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  /* Each shock pushes prices (p), spending (d) and expected inflation (e) by a little every month.
     hold = months at full strength, then it halves every `fade` months. `long` stretches both.
     The staff forecast always assumes long = 1; the truth is drawn from 0.6, 1 and 1.7. */
  const SHOCKS = {
    oil:     { p: .62, d: -.10, e: .05, hold: 3, fade: 2, stretch: true },
    port:    { p: .42, d: -.16, e: .03, hold: 3, fade: 2, stretch: true },
    pay:     { p: .30, d: .06, e: .10, hold: 5, fade: 3, stretch: true },
    boom:    { p: .03, d: .30, e: 0, hold: 7, fade: 3, stretch: true },
    slump:   { p: -.05, d: -.42, e: -.01, hold: 5, fade: 3, stretch: true },
    machine: { p: -.26, d: .10, e: -.02, hold: 5, fade: 3, stretch: true },
    debts:   { p: -.02, d: -.34, e: 0, hold: 14, fade: 5 },
    run:     { p: 0, d: 0, e: 0, hold: 1, fade: 1, choices: {
      lend:   { p: .02, d: -.10, e: 0, hold: 2, fade: 2 },
      wait:   { p: -.04, d: -.62, e: -.01, hold: 5, fade: 3 },
      print:  { p: .05, d: -.04, e: .02, hold: 3, fade: 2, trust: -.10 } } },
    votes:   { p: .02, d: .24, e: 0, hold: 5, fade: 3, choices: {
      refuse: { p: 0, d: 0, e: 0, hold: 0, fade: 1, trust: .06 },
      agree:  { p: .02, d: .02, e: .05, hold: 6, fade: 3, trust: -.30 } } },
  };
  const strength = (s, age, long) => age < 0 ? 0 : age < s.hold * long ? 1 : Math.pow(.5, (age - s.hold * long) / (s.fade * long));

  const STARTS = {
    quiet: { rate: 2.5, prices: 3.1, expect: 2.4, gap: .9, trust: .8, size: .85, pool: ['oil', 'port', 'boom', 'slump', 'pay'], fixed: { run: 21 }, slots: [7, 33] },
    fire:  { rate: 2, prices: 7.4, expect: 5.8, gap: 1.8, trust: .45, size: .9, pool: ['pay', 'oil', 'slump', 'run', 'boom'], fixed: { votes: 16 }, slots: [9, 33] },
    zero:  { rate: .5, prices: .4, expect: 1.2, gap: -5, trust: .6, size: .9, pool: ['oil', 'boom', 'slump', 'machine', 'pay'], fixed: { run: 11 }, slots: [21, 33], hang: true },
  };

  function deal(name, seed) {
    const r = rng(seed * 7919 + name.length), st = STARTS[name], events = [];
    const pool = st.pool.slice();
    for (const at of st.slots) {
      const id = pool.splice(Math.floor(r() * pool.length), 1)[0];
      events.push({ id, at: at + Math.floor(r() * 4) - 1 });
    }
    for (const [id, at] of Object.entries(st.fixed)) events.push({ id, at: at + Math.floor(r() * 3) - 1 });
    if (st.hang) events.push({ id: 'debts', at: 0 });
    events.sort((a, b) => a.at - b.at);
    for (const e of events) { e.size = st.size * (.85 + .3 * r()); e.long = SHOCKS[e.id].stretch ? [.6, 1, 1.7][Math.floor(r() * 3)] : 1; }
    const bell = () => (r() + r() + r() + r() + r() + r() - 3) / .7071;
    const noise = Array.from({ length: MONTHS }, () => ({ p: .07 * bell(), d: .10 * bell(), m: .5 * bell() }));
    return { name, seed, events, noise };
  }

  function start(world) {
    const s = STARTS[world.name];
    return { month: 0, rate: s.rate, prices: s.prices, expect: s.expect, gap: s.gap, jobless: JOBS - s.gap / 2, trust: s.trust,
      drag: s.rate - s.expect - NEUTRAL, habit: 0, bonds: 0, buying: false, promise: 0, promiseAge: 0, loaf: 2, shares: 1000, crown: 1, borrow: s.rate + .8, choices: {} };
  }

  /* The standard rule (Taylor, 1993), with this country's neutral real rate of 1 in place of his 2.
     Like the player it moves in quarters, by at most one point a month, and not below zero. */
  const ruleRate = s => Math.max(0, quarter(NEUTRAL + s.prices + .5 * (s.prices - GOAL) + .5 * s.gap));
  const ruleMove = s => clamp(ruleRate(s) - s.rate, -1, 1);
  /* What traders think you will do this month: a quarter of the way to the rule, leaning on what you said. */
  const expected = s => { const r = quarter(clamp((ruleRate(s) - s.rate) * .3, -.5, .5) + .25 * s.promise * s.trust); return Math.max(-s.rate, r); };

  /* One month. act = { move, say, buy }. sure = true is the staff forecast: no luck, average-length shocks. */
  function step(world, s0, act, sure) {
    const s = { ...s0, choices: s0.choices }, noise = sure || !world.noise[s.month] ? { p: 0, d: 0, m: 0 } : world.noise[s.month];
    const move = clamp(act.move || 0, -s.rate, MAXRATE - s.rate), raw = move - expected(s0), surprise = raw - s.habit;
    s.habit += .3 * (raw - s.habit);   // traders get used to a governor who is always softer or tougher than they expect
    s.rate += move;

    // Words. A hint moves borrowing costs now. It is kept by a move that way within four months, and broken otherwise.
    s.kept = 0;
    if (s.promise) {
      s.promiseAge++;
      if (Math.sign(move) === s.promise) { s.trust += .03; s.kept = 1; s.promise = 0; }
      else if (Math.sign(move) === -s.promise || s.promiseAge >= 4) { s.trust -= .12; s.kept = -1; s.promise = 0; }
    }
    if (act.say && !s.promise) { s.promise = act.say; s.promiseAge = 0; }

    // Bond buying, only near zero. Fully built up it is worth about 1.5 points off the rate.
    s.buying = !!act.buy && s.rate <= .5;
    s.bonds = clamp(s.bonds + (s.buying ? .1 : -.06), 0, 1);

    const felt = s.rate - 1.5 * s.bonds + .4 * s.promise * clamp(s.trust, 0, 1);
    s.drag += .25 * (felt - s.expect - NEUTRAL - s.drag);

    let p = 0, d = 0, e = 0;
    for (const ev of world.events) {
      const age = s.month - ev.at; if (age < 0) continue;
      const def = SHOCKS[ev.id], long = sure ? 1 : ev.long, k = strength(def, age, long) * ev.size;
      p += def.p * k; d += def.d * k; e += def.e * k;
      const c = def.choices && def.choices[s.choices[ev.id]];
      if (c) { const q = strength(c, age, long) * ev.size; p += c.p * q; d += c.d * q; e += c.e * q; if (age === 0 && c.trust) s.trust += c.trust; }
    }

    s.gap = .94 * s.gap - .115 * s.drag + d + noise.d;
    s.jobless += .4 * (Math.max(1.5, JOBS - s.gap / 2) - s.jobless);
    const off = Math.abs(s.prices - GOAL);
    // Trust drains while inflation is well off the goal, unless people can see the bank leaning hard against it.
    const effort = clamp(s.drag * Math.sign(s.prices - GOAL), 0, 3);
    s.trust = clamp(s.trust + (off > 1 ? .021 * effort - .010 * Math.min(4, off - 1) : .012), .05, 1);
    const lean = .15 + .75 * s.trust;
    s.expect += .13 * (lean * GOAL + (1 - lean) * s.prices - s.expect) + e;
    s.prices += .14 * (s.expect - s.prices) + .055 * s.gap + p - .04 * surprise + noise.p;

    // Markets. Shares like growth and dislike being surprised by higher rates; the crown likes higher rates.
    const news = p * -2.2 + d * 5;
    s.borrow += .5 * (.55 * s.rate + .45 * (NEUTRAL + s.expect + .5 * (s.prices - GOAL)) + .8 - 1.2 * s.bonds + .3 * s.promise - s.borrow);
    s.sharesMove = clamp(.45 - 4.5 * surprise + news + noise.m, -14, 10);
    s.crownMove = 1.8 * surprise - .12 * (s.prices - GOAL) + .3 * noise.m;
    s.shares *= 1 + s.sharesMove / 100; s.crown *= 1 + s.crownMove / 100;
    s.loaf *= Math.pow(1 + s.prices / 100, 1 / 12);
    s.surprise = raw; s.expectedMove = expected(s0); s.month++;
    return s;
  }

  /* The score: how many points inflation is from 2, plus how many points unemployment is above 4.5, averaged over the months. Lower is better. */
  const pain = s => Math.abs(s.prices - GOAL) + Math.max(0, s.jobless - JOBS);
  const score = path => { const p = path.slice(1); return p.reduce((a, s) => a + pain(s), 0) / p.length; };
  const parts = path => { const p = path.slice(1), n = p.length; return { prices: p.reduce((a, s) => a + Math.abs(s.prices - GOAL), 0) / n, jobs: p.reduce((a, s) => a + Math.max(0, s.jobless - JOBS), 0) / n }; };
  const danger = s => s.prices >= 11 ? 'prices' : s.jobless >= 10 ? 'jobs' : s.prices <= -3 ? 'falling' : null;

  /* Plays months with decide(state, month) -> act. choices are fixed up front so runs differ only in what is being compared. */
  function play(world, decide, choices, months) {
    let s = start(world); s.choices = choices || {};
    const path = [s];
    for (let m = 0; m < (months || MONTHS); m++) { s = step(world, s, decide(s, m)); path.push(s); }
    return path;
  }
  /* The staff forecast: the rate moves by `move` now and stays there. Shocks not yet announced are left out. */
  function forecast(world, s, act, months) {
    const known = { events: world.events.filter(e => e.at <= s.month && !(SHOCKS[e.id].choices && !s.choices[e.id])), noise: [] };
    let f = s; const out = [s];
    for (let m = 0; m < months; m++) { f = step(known, f, m ? { move: 0, buy: act.buy } : act, true); out.push(f); }
    return out;
  }
  /* Two advisers. Each picks the move whose forecast hurts least by their own weights. */
  function advise(world, s, wPrices, wJobs) {
    let best = 0, low = Infinity;
    for (const move of [0, .25, -.25, .5, -.5, .75, -.75, 1, -1]) {
      if (s.rate + move < 0) continue;
      const f = forecast(world, s, { move, buy: s.buying }, 18); let t = 3 * Math.abs(move) * .3;
      for (let i = 4; i <= 18; i++) t += wPrices * Math.abs(f[i].prices - GOAL) + wJobs * Math.max(0, f[i].jobless - JOBS);
      if (t < low - 1e-9) { low = t; best = move; }
    }
    return best;
  }

  const api = { GOAL, JOBS, NEUTRAL, MONTHS, SHOCKS, STARTS, rng, strength, deal, start, step, play, forecast, advise, ruleRate, ruleMove, expected, pain, score, parts, danger, MAXRATE, clamp, quarter };
  if (typeof module !== 'undefined') module.exports = api; else root.Eco = api;
})(this);
