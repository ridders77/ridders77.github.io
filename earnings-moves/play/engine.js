/* The rules of the game: how a round is made up, what each call is worth, and the simple rule it is compared with. No page code here.
   Nothing in this file is taken from a market or from the study. Every number is a round one chosen for the game. */
(function (root) {
  const ROUNDS = 20, STAKE = 100;
  /* A wrong price gives a $100 trade an average edge of $20 on the right side. Trading costs the same $20, so perfect judgement breaks even. */
  const GAP = 0.2, COST = 20;
  /* What the news does to the usual jump. */
  const NEWS = { none: 1, big: 4 / 3, small: 3 / 4 };
  /* Jump sizes follow a gamma distribution with mean 1 and this shape, so the spread around the mean is 1 / sqrt(6.25) = 40%. */
  const SHAPE = 6.25;

  function random(seed) { // mulberry32
    let a = seed >>> 0;
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function shuffle(list, r) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const normal = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  /* One jump size with mean 1 (Marsaglia and Tsang's gamma method, divided by the shape). */
  function size(r) {
    const d = SHAPE - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      const x = normal(r), v = (1 + c * x) ** 3;
      if (v > 0 && Math.log(1 - r()) < x * x / 2 + d - d * v + d * Math.log(v)) return d * v / SHAPE;
    }
  }
  const tenth = x => Math.max(0.1, Math.round(10 * x) / 10);
  const jump = (mean, r) => tenth(mean * size(r)) * (r() < 0.5 ? -1 : 1);

  /* The truth about a price: 'small' (options too cheap), 'right' or 'big' (too dear). Fair size = price x 1.2, 1 or 0.8,
     so buying a cheap one or selling a dear one makes exactly 20% of the price on average. */
  const FAIR = { small: 1 + GAP, right: 1, big: 1 - GAP };

  /* A game is fixed by its seed. */
  function deal(seed, companies) {
    const r = random(seed), who = shuffle(companies.map((_, i) => i), r), kinds = ['small', 'right', 'big'];
    const truths = shuffle([...kinds, ...kinds, ...kinds, ...kinds, ...kinds, ...kinds, ...shuffle(kinds, r).slice(0, 2)], r);
    const news = shuffle([...Array(10).fill('none'), ...Array(5).fill('big'), ...Array(5).fill('small')], r);
    return truths.map((truth, i) => {
      const priced = tenth(4 + 8 * r()), fair = priced * FAIR[truth], usual = fair / NEWS[news[i]];
      return { who: who[i], truth, news: news[i], priced, fair, past: Array.from({ length: 8 }, () => jump(usual, r)), move: jump(fair, r) };
    });
  }

  /* Profit in dollars before costs. 'small' buys $100 of options, 'big' sells $100 of them, 'right' stays out. They pay the size of the move. */
  const side = call => call === 'small' ? 1 : call === 'big' ? -1 : 0;
  const profit = (c, call, move = c.move) => side(call) * STAKE * (Math.abs(move) / c.priced - 1) || 0;
  const fee = (call, cost = COST) => side(call) ? cost : 0;
  /* Average profit of that call before costs. */
  const worth = (c, call) => side(call) * STAKE * (c.fair / c.priced - 1) || 0;

  /* The simple rule: average the last eight sizes, adjust for the news, and compare with the price, splitting halfway between 0.8, 1 and 1.2. */
  const average = c => c.past.reduce((t, x) => t + Math.abs(x), 0) / c.past.length;
  const guess = c => average(c) * NEWS[c.news];
  const rule = c => { const k = guess(c) / c.priced; return k > 1 + GAP / 2 ? 'small' : k < 1 - GAP / 2 ? 'big' : 'right'; };

  /* Share of replays of the same calls that finish ahead after costs. hands: [[card, call], ...] */
  function ahead(hands, cost = COST, n = 4000, seed = 1) {
    const r = random(seed); let k = 0;
    for (let i = 0; i < n; i++) { let s = 0; for (const [c, call] of hands) if (side(call)) s += profit(c, call, c.fair * size(r)) - cost; if (s > 0) k++; }
    return k / n;
  }
  const api = { ROUNDS, STAKE, COST, GAP, NEWS, random, size, deal, profit, fee, worth, average, guess, rule, ahead };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
