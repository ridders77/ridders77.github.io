/* The real thing: the Bank of England's 26 rate meetings from June 2021 to August 2024.

   What is shown at each meeting is what had been published by then:
   cpi    ONS 12-month CPI inflation (series D7G7). These figures are not revised.
   jobless  ONS unemployment rate as FIRST PUBLISHED. Many of these were revised later, so today's ONS series differs.
   bank   Bank Rate the committee chose, and vote = how they split.
   Everything in words is written for this game from the minutes of each meeting. Nothing is quoted.

   What if you choose differently? Everything that really happened is kept (gas, war, budgets), and the difference between
   your rate and the real one is passed through a lag and added on:
       a += (gap - a) / LAG,  b += (a - b) / LAG   each month,
       inflation = real - PRICES * b,   unemployment = real + JOBS * b.
   PRICES, JOBS and LAG come from the one place the Bank published the same forecast under two rate paths,
   the November 2022 Monetary Policy Report: rates peaking at 5.25% against rates held at 3%. That took inflation
   from 2.2 to 1.4 after two years and 0.8 to 0.0 after three, and put about 1.25 points on unemployment.
   Check: a Bank rate-setter, Silvana Tenreyro, scaled the same forecast in June 2023 to ask what 7% rates by mid-2022 and
   9.5% in 2023 would have done. Answer: a peak a little over 9%, the goal reached in early 2024, about 4 points more
   unemployment. This gives a 9.5% peak, 2.0% in January 2024 and about 3 points. See history.test.js. */
(function (root) {
  const LAG = 5, PRICES = .46, JOBS = .66, FLOOR = 2.5;
  const FIRST = 0, LAST = 38;                     // months counted from June 2021
  // 12-month CPI inflation, May 2021 (month -1) to July 2024 (month 37)
  const CPI = [2.1, 2.5, 2.0, 3.2, 3.1, 4.2, 5.1, 5.4, 5.5, 6.2, 7.0, 9.0, 9.1, 9.4, 10.1, 9.9, 10.1, 11.1, 10.7, 10.5, 10.1, 10.4, 10.1, 8.7, 8.7, 7.9, 6.8, 6.7, 6.7, 4.6, 3.9, 4.0, 4.0, 3.4, 3.2, 2.3, 2.0, 2.0, 2.2];
  // at = month of the meeting, c = month of the latest CPI figure, u = last month of the latest unemployment figure
  const M = [
    [0, '24 June 2021', -1, 4.7, -2, .1, '9 to 0'], [2, '5 August 2021', 0, 4.8, -1, .1, '8 to 0'], [3, '23 September 2021', 2, 4.6, 1, .1, '9 to 0'], [5, '4 November 2021', 3, 4.5, 2, .1, '7 to 2. Two wanted a rise'],
    [6, '16 December 2021', 5, 4.2, 4, .25, '8 to 1. One wanted to hold'], [8, '3 February 2022', 6, 4.1, 5, .5, '5 to 4. Four wanted a bigger rise'], [9, '17 March 2022', 7, 3.9, 7, .75, '8 to 1. One wanted to hold'], [11, '5 May 2022', 9, 3.8, 8, 1, '6 to 3. Three wanted a bigger rise'],
    [12, '16 June 2022', 10, 3.8, 10, 1.25, '6 to 3. Three wanted a bigger rise'], [14, '4 August 2022', 12, 3.8, 11, 1.75, '8 to 1. One wanted a smaller rise'], [15, '22 September 2022', 14, 3.6, 13, 2.25, '5 to 4. Three wanted more, one less'], [17, '3 November 2022', 15, 3.5, 14, 3, '7 to 2. Two wanted a smaller rise'],
    [18, '15 December 2022', 17, 3.7, 16, 3.5, '6 to 3. Two wanted to hold, one wanted more'], [20, '2 February 2023', 18, 3.7, 17, 4, '7 to 2. Two wanted to hold'], [21, '23 March 2023', 20, 3.7, 19, 4.25, '7 to 2. Two wanted to hold'], [23, '11 May 2023', 21, 3.8, 20, 4.5, '7 to 2. Two wanted to hold'],
    [24, '22 June 2023', 23, 3.8, 22, 5, '7 to 2. Two wanted to hold'], [26, '3 August 2023', 24, 4.0, 23, 5.25, '6 to 3. Two wanted more, one wanted to hold'], [27, '21 September 2023', 26, 4.3, 25, 5.25, '5 to 4. Four wanted a rise'], [29, '2 November 2023', 27, 4.2, 26, 5.25, '6 to 3. Three wanted a rise'],
    [30, '14 December 2023', 28, 4.2, 28, 5.25, '6 to 3. Three wanted a rise'], [32, '1 February 2024', 30, 4.2, 29, 5.25, '6 to 3. Two wanted a rise, one a cut'], [33, '21 March 2024', 32, 3.9, 31, 5.25, '8 to 1. One wanted a cut'], [35, '9 May 2024', 33, 4.2, 32, 5.25, '7 to 2. Two wanted a cut'],
    [36, '20 June 2024', 35, 4.4, 34, 5.25, '7 to 2. Two wanted a cut'], [38, '1 August 2024', 36, 4.4, 35, 5, '5 to 4. Four wanted to hold'],
  ].map(([at, date, c, jobless, u, bank, vote]) => ({ at, date, c, u, cpi: CPI[c + 1], jobless, bank, vote }));

  /* Bank Rate in force each month, given one rate per meeting so far. Before the first meeting it was 0.1. */
  const monthly = rates => { const out = []; let r = .1, i = 0; for (let t = 0; t <= LAST; t++) { while (i < rates.length && M[i].at <= t) r = rates[i++]; out.push(r); } return out; };
  const BANK = monthly(M.map(m => m.bank));
  /* Effect of a different path, month by month: b(t). Rates already set run on unchanged if fewer than 26 are given. */
  function lagged(rates, real) {
    const mine = monthly(rates), base = real || BANK, out = []; let a = 0, b = 0;
    for (let t = 0; t <= LAST; t++) { a += (mine[t] - base[t] - a) / LAG; b += (a - b) / LAG; out.push(b); }
    return out;
  }
  const soft = (u, d) => { const x = u + d; return d >= 0 || x > 3.5 ? x : FLOOR + Math.exp((x - 3.5)); };   // unemployment flattens out near 2.5 rather than reaching zero
  /* The figures on the desk at meeting i, after your own earlier decisions. */
  function reading(i, rates) {
    const m = M[i], b = lagged(rates.slice(0, i)), at = t => t < 0 ? 0 : b[t];
    return { prices: m.cpi - PRICES * at(m.c), jobless: soft(m.jobless, JOBS * at(m.u)), rate: i ? rates[i - 1] : .1 };
  }
  const readings = rates => M.map((_, i) => reading(i, rates));
  const pain = r => Math.abs(r.prices - 2) + Math.max(0, r.jobless - 4.5);
  const score = rs => rs.slice(1).reduce((t, r) => t + pain(r), 0) / (rs.length - 1);     // the first reading came before you
  /* What a change of d, kept, has done n months later: [inflation, unemployment]. */
  function effect(d, n) { let a = 0, b = 0; for (let t = 0; t < n; t++) { a += (d - a) / LAG; b += (a - b) / LAG; } return [-PRICES * b, JOBS * b]; }
  /* The effect still to arrive after the last meeting if your gap with the Bank never closed. */
  const inflationPath = rates => { const b = lagged(rates); return CPI.map((c, k) => k ? c - PRICES * b[k - 1] : c); };

  // The best path a computer search found knowing everything in advance, in quarter points and at most 1 point a meeting (dev: search.js)
  const BEST = [1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3.5, 4.5, 4.5, 4.5, 5, 5, 5.25, 5.25, 5.25, 5, 5, 5, 5, 5, 5];
  // ONS consumer price index (D7BT, 2015 = 100), May 2021 to July 2024: what a basket costs
  const INDEX = [110.8, 111.3, 111.3, 112.1, 112.4, 113.6, 114.5, 115.1, 114.9, 115.8, 117.1, 120.0, 120.8, 121.8, 122.5, 123.1, 123.8, 126.2, 126.7, 127.2, 126.4, 127.9, 128.9, 130.4, 131.3, 131.5, 130.9, 131.3, 132.0, 132.0, 131.7, 132.2, 131.5, 132.3, 133.0, 133.5, 133.9, 134.1, 133.8];
  /* What £100 of May 2021 shopping costs at meeting i on your path. */
  function basket(i, rates) { const b = lagged(rates.slice(0, i)), c = M[i].c; let d = 0; for (let t = 0; t <= c; t++) d += PRICES * b[t] / 1200; return 100 * INDEX[c + 1] / INDEX[0] * Math.exp(-d); }
  const api = { BEST, INDEX, basket, LAG, PRICES, JOBS, CPI, M, BANK, monthly, lagged, reading, readings, score, pain, effect, inflationPath };
  if (typeof module !== 'undefined') module.exports = api; else root.Hist = api;
})(this);
