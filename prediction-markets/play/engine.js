/* The rules of the game: prices, a made-up win pattern, bets and averages. No page code here. */
(function (root) {
  /* A made-up pattern, not taken from any market or study: the odds of winning are the odds in the price, to the power TILT.
     Above 1, long shots win less often than they cost and favourites more often. 50 cents is exactly fair. 1.3 is a round number chosen for the game. */
  const TILT = 1.3;
  const STAKE = 10, ROUNDS = 20;
  /* One game: every group of ten cents at least once, with more at the two ends. */
  const DEAL = [0, 0, 0, 1, 1, 1, 2, 2, 3, 4, 5, 6, 7, 7, 8, 8, 8, 9, 9, 9];

  /* Chance that Yes wins at a price of p cents. */
  const chance = p => { const o = Math.pow(p / (100 - p), TILT); return o / (1 + o); };
  const bandOf = p => Math.min(9, Math.floor(p / 10));
  /* Whole-cent prices the game uses in group b, from 2 to 98. */
  const range = b => [Math.max(2, 10 * b), Math.min(98, 10 * b + 9)];
  /* Average price and average win chance in each group, in percent. */
  const BANDS = Array.from({ length: 10 }, (_, b) => {
    const [lo, hi] = range(b); let p = 0, w = 0;
    for (let c = lo; c <= hi; c++) { p += c; w += 100 * chance(c); }
    return { lo: 10 * b, hi: 10 * b + 10, price: p / (hi - lo + 1), won: w / (hi - lo + 1) };
  });
  const cost = (p, side) => side === 'yes' ? p : 100 - p;
  const winChance = (p, side) => side === 'yes' ? chance(p) : 1 - chance(p);
  /* Profit in dollars on one bet of STAKE: cost c cents buys STAKE / (c / 100) contracts, each paying $1 if right. */
  const profit = (p, side, yesWon) => (side === 'yes') === yesWon ? STAKE * 100 / cost(p, side) - STAKE : -STAKE;
  /* Average profit of that bet: win chance times payout, minus the stake. */
  const worth = (p, side) => STAKE * (100 * winChance(p, side) / cost(p, side) - 1);

  function random(seed) { // mulberry32
    let a = seed >>> 0;
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function shuffle(list, r) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /* A game is fixed by its seed: which questions, at what whole-cent prices, and how each one settles. */
  function deal(seed, questions) {
    const r = random(seed), qs = shuffle(questions.map((_, i) => i), r);
    return shuffle(DEAL, r).map((b, i) => {
      const [lo, hi] = range(b), price = lo + Math.floor(r() * (hi - lo + 1));
      return { q: qs[i], price, yes: r() < chance(price) };
    });
  }
  /* Share of replays of the same bets that finish ahead. bets: [[price, side], ...] */
  function ahead(bets, n = 5000, seed = 1) {
    const r = random(seed); let k = 0;
    for (let i = 0; i < n; i++) { let s = 0; for (const [p, side] of bets) s += profit(p, side, r() < chance(p)); if (s > 1e-9) k++; }
    return k / n;
  }
  const api = { BANDS, STAKE, ROUNDS, DEAL, chance, bandOf, cost, profit, worth, deal, ahead };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
