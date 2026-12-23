// The rules of the final round: quick sums, a market with an exact fair value, and talk-it-through problems. Pure and seeded: no page code.
import { ask, BANK } from './questions.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function rng(seed) {
  // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (u, a, b) => a + Math.floor(u() * (b - a + 1)),
  pick = (u, a) => a[Math.floor(u() * a.length)];
export const shuffle = (u, list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(u() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const show = (x, dp = 3) => String(+(+x).toFixed(dp));
export const TOP = 6; // the hardest interview
const an = n => (/^(8|11|18)/.test(String(n)) ? 'an' : 'a'); // these are said aloud: an 8-sided die

/** What was typed, as a number: '12', '-3.5', '7/16'. NaN if it is not finished. */
export function readNumber(s) {
  const m = /^(-?\d*\.?\d*)(?:\/(\d*\.?\d*))?$/.exec(s);
  if (!m || !/\d/.test(m[1])) return NaN;
  if (m[2] === undefined) return Number(m[1]);
  return Number(m[2]) > 0 ? Number(m[1]) / Number(m[2]) : NaN;
}
/** Is v right? prob: a chance, so 25 is taken as 25%. */
export const isRight = (q, v) =>
  Number.isFinite(v) && (Math.abs(v - q.answer) <= q.tol + 1e-9 || (!!q.prob && v > 1 && Math.abs(v / 100 - q.answer) <= q.tol + 1e-9));

// ---------- the panel
export const POOL = ['vega', 'cass', 'lemma', 'max', 'river', 'polly', 'jack', 'nano'];
/** Three interviewers, never the same three as last time. */
export function panel(seed, last = []) {
  const u = rng(seed ^ 0x9a7e),
    same = p => p.every(k => last.includes(k));
  let p;
  do p = shuffle(u, POOL).slice(0, 3);
  while (same(p));
  return p;
}

// ---------- 1. SUMS UNDER FIRE. { q, answer, tol, why, kind }: said aloud, so short.
const ex = (q, answer, why, more = {}) => ({ q, answer, tol: 1e-6, why, ...more });
const near = (q, answer, tol, why, more = {}) => ({ q, answer, tol, why, ...more });
export const SUMS = {
  times: (u, lv) => {
    const a = int(u, 12, lv > 2 ? 48 : 29),
      b = int(u, 6, lv > 2 ? 39 : 19),
      t = Math.floor(b / 10) * 10;
    return ex(
      `${a} times ${b}?`,
      a * b,
      t && b === t ? `${a} x ${b / 10} = ${(a * b) / 10}, then a nought.` : t ? `${a} x ${t} = ${a * t}, plus ${a} x ${b - t} = ${a * (b - t)}.` : `Split it: ${a - (a % 10)} x ${b} and ${a % 10} x ${b}.`,
    );
  },
  percent: (u, lv) => {
    const p = pick(u, lv > 2 ? [15, 35, 45, 65, 12.5, 17.5] : [5, 15, 20, 30, 60]),
      n = int(u, 3, 24) * 40;
    return ex(`${p}% of ${n}?`, (p * n) / 100, `10% is ${n / 10}. Build ${p}% out of that.`);
  },
  square: (u, lv) => {
    const n = int(u, 21, lv > 2 ? 99 : 49),
      r = Math.round(n / 10) * 10,
      d = n - r;
    return ex(
      `${n} squared?`,
      n * n,
      d
        ? `(${r} ${d < 0 ? '-' : '+'} ${Math.abs(d)}) squared = ${r * r} ${d < 0 ? '-' : '+'} ${Math.abs(2 * r * d)} + ${d * d}.`
        : `${n / 10} squared, two noughts.`,
    );
  },
  fraction: u => {
    const d = pick(u, [6, 7, 8, 9, 11, 12]),
      n = pick(
        u,
        [1, 2, 3, 4, 5].filter(k => k < d && (d % k || k === 1)),
      );
    return near(`${n}/${d} as a decimal, two places? Dividing, please.`, n / d, 0.0051, `1/${d} is ${show(1 / d, 4)}, times ${n}.`, {
      noSlash: true,
    });
  },
  pnl: (u, lv) => {
    const n = int(u, 3, 18) * (lv > 2 ? 25 : 10),
      b = int(u, 40, 90) + pick(u, [0, 0.5]),
      m = (pick(u, [-1, 1]) * int(u, 1, 9)) / 2;
    return ex(`You buy ${n} at ${b} and sell at ${b + m}. Profit?`, n * m, `Only the move matters: ${m} x ${n}.`);
  },
  minus: u => {
    const a = int(u, 310, 990),
      b = int(u, 120, a - 60);
    return ex(`${a} minus ${b}?`, a - b, 'Take off the hundreds, then the rest.');
  },
  dieEv: (u, lv) => {
    const s = pick(u, lv > 2 ? [6, 8, 10, 12, 20] : [6, 8, 10]),
      k = int(u, 2, 5),
      c = int(u, 2, 9);
    return ex(
      `Roll ${an(s)} ${s}-sided die, get £${k} a spot. It costs £${c}. What's a go worth?`,
      (k * (s + 1)) / 2 - c,
      `Average roll ${(s + 1) / 2}, times ${k}, minus ${c}.`,
      { kind: 'ev' },
    );
  },
  coinEv: (u, lv) => {
    const p = pick(u, lv > 2 ? [15, 35, 45, 55, 65] : [10, 20, 25, 40, 60]),
      w = int(u, 3, 15) * 4,
      l = int(u, 1, 9) * 4;
    return ex(
      `You win £${w} with chance ${p}%, or else lose £${l}. Expected value?`,
      (p * w - (100 - p) * l) / 100,
      `${p / 100} x ${w} minus ${(100 - p) / 100} x ${l}.`,
      { kind: 'ev' },
    );
  },
  atLeast: (u, lv) => {
    const s = pick(u, [4, 5, 6, 8, 10]),
      n = lv > 3 ? pick(u, [2, 3]) : 2;
    return near(
      `${n} rolls of ${an(s)} ${s}-sided die. Chance of at least one ${s}?`,
      1 - ((s - 1) / s) ** n,
      0.0051,
      `1 minus the chance of none: 1 - (${s - 1}/${s})^${n}.`,
      { prob: true, kind: 'prob' },
    );
  },
  both: u => {
    const a = int(u, 2, 6),
      b = int(u, 2, 6),
      t = a + b;
    return near(
      `${a} red balls, ${b} blue. Draw two, no putting back. Chance both are red?`,
      (a * (a - 1)) / (t * (t - 1)),
      0.0051,
      `${a}/${t} times ${a - 1}/${t - 1}.`,
      { prob: true, kind: 'prob' },
    );
  },
  odds: u => {
    const w = pick(u, [2, 3, 4, 5, 7, 9]),
      k = int(u, 1, 6) * 5;
    return near(
      `Risk £${k} to win £${k * w}. What chance of winning breaks even?`,
      1 / (w + 1),
      0.0051,
      `Stake over stake plus prize: ${k}/${k * w + k}.`,
      { prob: true, kind: 'ev' },
    );
  },
  wait: u => {
    const s = pick(u, [4, 6, 8, 12, 20]),
      hit = pick(u, [1, 2]);
    return ex(
      `Rolling ${an(s)} ${s}-sided die until it shows ${hit > 1 ? `${s - 1} or more` : `${an(s)} ${s}`}. Expected number of rolls?`,
      s / hit,
      `Chance ${hit}/${s} each time, so 1 over that.`,
      { kind: 'prob' },
    );
  },
  between: u => {
    const n = pick(u, [10, 16, 20, 36, 50, 100]),
      a = int(u, 1, 9);
    return ex(
      `Numbers 1 to ${n} in a hat. I add ${a} to the one you draw. Average result?`,
      (n + 1) / 2 + a,
      `Middle of 1 to ${n} is ${(n + 1) / 2}, plus ${a}.`,
      { kind: 'ev' },
    );
  },
  spare: u => {
    const n = int(u, 4, 12);
    return ex(`${n} people all shake hands once with each other. How many handshakes?`, (n * (n - 1)) / 2, `${n} x ${n - 1}, halved.`, {
      kind: 'prob',
    });
  },
};
// From the gym's own bank: short ones with a typed answer.
const FROM_BANK = BANK.filter(g => ['probability', 'expected-value', 'bet-sizing', 'market-making'].includes(g.skill) && g.level <= 3).map(
  g => g.id,
);
export const SUM_SECS = lv => 21 - 1.6 * clamp(lv, 1, TOP); // about 19 seconds down to 11
/** n quick questions, no kind twice until all have been used. Bank questions are longer to read, so they get twice as long. */
export function sumSet(level, seed, n = 8) {
  const u = rng(seed ^ 0x50f1),
    secs = SUM_SECS(level),
    kinds = Object.keys(SUMS),
    plain = kinds.filter(k => !SUMS[k](rng(1), 1).kind),
    tricky = kinds.filter(k => !plain.includes(k));
  const a = shuffle(u, plain),
    b = shuffle(u, tricky),
    out = [];
  for (let i = 0; i < n; i++) {
    const id = i % 2 ? b[(i >> 1) % b.length] : a[(i >> 1) % a.length];
    const q = SUMS[id](u, level);
    out.push({ id, ...q, secs: Math.round(secs + (q.kind ? 5 : 0)) });
  }
  for (const id of shuffle(u, FROM_BANK)) {
    // one from the bank, near the end
    const q = ask(id, Math.floor(u() * 1e9));
    if (q.choices || q.prompt.length > 150) continue;
    const prob = q.answer > 0 && q.answer < 1 && /chance|probability|P\(/i.test(q.prompt);
    out[n - 2] = {
      id,
      q: prob ? q.prompt.replace(/ ?(As a )?decimal,?( to)? \d d\.?p\.?\)?/i, '') : q.prompt,
      answer: q.answer,
      tol: Math.max(q.tolerance, prob ? 0.0051 : 1e-6),
      why: q.steps.join('. '),
      kind: 'bank',
      prob,
      secs: Math.round(secs * 2),
    };
    break;
  }
  return out;
}

// ---------- 2. THE MARKET
/*
 * The number X is made of hidden parts, each with a list of equally likely values, and a rule f that turns the parts into X.
 * Everything is found by listing every possible set of parts (at most about 60,000), so every fair value here is exact.
 * What you have been told is kept as what each part may still be.
 */
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i),
  sum = a => a.reduce((x, y) => x + y, 0);
const cap = s => s[0].toUpperCase() + s.slice(1),
  NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
export const GAMES = {
  dice: (u, lv) => {
    const n = lv > 3 ? 5 : 4,
      s = 6;
    return {
      name: `${NUM[n].toUpperCase()} DICE`,
      say: `${cap(NUM[n])} ordinary dice under these cups. The number is their total.`,
      parts: Array.from({ length: n }, () => range(1, s)),
      part: 'die',
      plural: 'dice',
    };
  },
  cards: (u, lv) => {
    const n = 4,
      s = lv > 3 ? 13 : 10;
    return {
      name: `${NUM[n].toUpperCase()} CARDS`,
      say: `${s} cards, numbered 1 to ${s}. I deal ${NUM[n]} face down. The number is their total.`,
      parts: Array.from({ length: n }, () => range(1, s)),
      distinct: true,
      part: 'card',
      plural: 'cards',
    };
  },
  slips: (u, lv) => {
    const s = pick(u, lv > 3 ? [20, 24] : [10, 12, 20]);
    return {
      name: 'THREE SLIPS',
      say: `Each of us wrote a whole number from 1 to ${s}. Every number was as likely as any other. The number is the total.`,
      parts: Array.from({ length: 3 }, () => range(1, s)),
      part: 'slip',
      plural: 'slips',
    };
  },
  desks: u => {
    const n = 4,
      a = int(u, 5, 9),
      b = a + pick(u, [6, 8]);
    return {
      name: 'DESKS UPSTAIRS',
      say: `${cap(NUM[n])} floors above us. Each has ${a} to ${b} desks, every count equally likely. How many desks in all?`,
      parts: Array.from({ length: n }, () => range(a, b)),
      part: 'floor',
      plural: 'floors',
    };
  },
  coffees: u => {
    const n = 5,
      b = pick(u, [4, 5, 6]);
    return {
      name: 'COFFEES TONIGHT',
      say: `Five traders. Each had 0 to ${b} coffees tonight, every count equally likely. How many cups in total?`,
      parts: Array.from({ length: n }, () => range(0, b)),
      part: 'trader',
      plural: 'traders',
    };
  },
};
const thing = g => (g.part === 'trader' || g.part === 'floor' ? 'one' : g.part); // nobody throws away the biggest trader
export const RULES = {
  twice: { say: g => `New rule. The biggest ${thing(g)} counts twice. If some tie, just one of them does.`, short: 'BIGGEST COUNTS TWICE', f: v => sum(v) + Math.max(...v) },
  drop: { say: g => `New rule. The biggest ${thing(g)} is thrown away. If some tie, just one of them goes.`, short: 'BIGGEST THROWN AWAY', f: v => sum(v) - Math.max(...v) },
  low: {
    say: g => `New rule. The smallest ${thing(g)} counts three times. If some tie, just one of them does.`,
    short: 'SMALLEST COUNTS X3',
    f: v => sum(v) + 2 * Math.min(...v),
  },
  odd: {
    say: () => 'New rule. If the total is odd, I add ten to it.',
    short: 'ODD TOTALS GET +10',
    f: v => sum(v) + (sum(v) % 2 ? 10 : 0),
  },
  double: { say: () => 'New rule. The whole total is doubled. Then I take off ten.', short: 'TOTAL X2, MINUS 10', f: v => 2 * sum(v) - 10 },
};
/** Every outcome still possible, as a Map from value to chance. may: the values each part may still have. */
export function spread(may, f = sum, distinct = false) {
  const out = new Map(),
    v = [];
  let n = 0;
  const go = i => {
    if (i === may.length) {
      const x = f(v);
      out.set(x, (out.get(x) || 0) + 1);
      n++;
      return;
    }
    for (const a of may[i]) {
      if (distinct && v.includes(a)) continue;
      v.push(a);
      go(i + 1);
      v.pop();
    }
  };
  go(0);
  for (const [x, k] of out) out.set(x, k / n);
  return out;
}
export const mean = d => {
  let m = 0;
  for (const [x, p] of d) m += x * p;
  return m;
};
export const sdev = d => {
  const m = mean(d);
  let s = 0;
  for (const [x, p] of d) s += p * (x - m) ** 2;
  return Math.sqrt(s);
};

/*
 * Who trades with you, and what a price is worth. Before each price you are told: one of us trades one lot.
 *   One time in three it is somebody who has peeked at one hidden part. They know their own fair value v: they buy if v > ask, sell if v < bid.
 *   Otherwise it is somebody who only likes trading, and buys or sells with equal chance. The further your price is from fair,
 *   the less they like it: the chance falls in a straight line from 1 at fair to 0 at REACH sds away.
 * Profit on a sale at ask a: a - X on average, so for the peeker it is a - v, always a loss for you. That is why nobody quotes fair to fair.
 * Holding q lots costs RISK x q^2 x sd: the dislike of being left with a position. It makes the best price lean against what you hold.
 */
export const REACH = 1.2,
  RISK = 0.2,
  PEEKED = 1 / 3;
export function client(may, f, distinct) {
  const d = spread(may, f, distinct),
    m = mean(d),
    sd = sdev(d),
    hidden = may.findIndex(p => p.length > 1),
    peeks = [];
  if (hidden >= 0) {
    let all = 0;
    for (const a of may[hidden]) {
      // the chance of each peek is its share of all outcomes
      const one = may.map((p, i) => (i === hidden ? [a] : p)),
        n = count(one, distinct);
      if (!n) continue;
      peeks.push({ v: mean(spread(one, f, distinct)), p: n });
      all += n;
    }
    for (const k of peeks) k.p /= all;
  }
  return { d, m, sd, peeks, hidden };
}
const count = (may, distinct) => {
  if (!distinct) return may.reduce((n, p) => n * p.length, 1);
  const v = [];
  let n = 0;
  const go = i => {
    if (i === may.length) {
      n++;
      return;
    }
    for (const a of may[i])
      if (!v.includes(a)) {
        v.push(a);
        go(i + 1);
        v.pop();
      }
  };
  go(0);
  return n;
};
const taste = (away, sd) => clamp(1 - away / (REACH * sd));
/** What a quote is worth on average, after the cost of the position q it may leave you with. Exact. */
export function worth(c, bid, ask, q = 0) {
  if (!c.sd) return 0;
  const cost = k => RISK * c.sd * ((q + k) ** 2 - q * q),
    sell = cost(-1),
    buy = cost(1);
  let w = 0;
  w += (1 - PEEKED) * 0.5 * taste(ask - c.m, c.sd) * (ask - c.m - sell) + (1 - PEEKED) * 0.5 * taste(c.m - bid, c.sd) * (c.m - bid - buy);
  for (const { v, p } of c.peeks)
    if (v > ask) w += PEEKED * p * (ask - v - sell);
    else if (v < bid) w += PEEKED * p * (v - bid - buy);
  return w;
}
/** The best quote on the half-point grid that is no wider than the limit. The sides do not affect each other, so price each once, then try all pairs. */
export function best(c, q = 0, limit = Infinity) {
  const lo = Math.floor(c.m - 3 * c.sd) - 1,
    n = Math.ceil(6 * c.sd + 3) * 2,
    grid = Array.from({ length: n }, (_, i) => lo + i / 2),
    far = 1e6;
  const bids = grid.map(x => worth(c, x, far, q)),
    asks = grid.map(x => worth(c, -far, x, q));
  let top = { w: -Infinity };
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n && grid[j] - grid[i] <= limit; j++)
      if (bids[i] + asks[j] > top.w + 1e-9) top = { bid: grid[i], ask: grid[j], w: bids[i] + asks[j] };
  return top;
}
/**
 * Mark a price against the best one. loss: what it gives away on average. score 1 is best, 0 is .35 sd or more given away.
 * fault: the one thing to say about it. was: the fair value before the last news, to catch a price that did not move.
 */
export function judgeQuote(c, bid, ask, { q = 0, was = null, limit = Infinity } = {}) {
  const b = best(c, q, limit),
    loss = b.w - worth(c, bid, ask, q),
    score = clamp(1 - loss / (0.35 * c.sd)),
    mid = (bid + ask) / 2,
    aim = (b.bid + b.ask) / 2,
    off = mid - aim,
    width = ask - bid,
    good = b.ask - b.bid;
  const update = clamp(1 - Math.max(0, Math.abs(mid - c.m) - 0.15 * c.sd - RISK * c.sd * Math.abs(q)) / c.sd);
  let fault = null;
  const stale = was !== null && Math.abs(was - c.m) > 0.3 * c.sd && Math.abs(mid - was) < Math.abs(mid - c.m);
  if (score < 0.85 || Math.abs(off) > 0.6 * c.sd) {
    fault = stale
      ? 'stale'
      : q && Math.sign(mid - c.m) === Math.sign(q) && Math.abs(mid - c.m) > 0.12 * c.sd
        ? 'lean'
        : Math.abs(off) > 0.3 * c.sd
          ? 'centre'
          : width < good
            ? 'tight'
            : 'wide';
  }
  return { ...b, loss, score, mid, aim, off, width, good, update, fault, fair: c.m, sd: c.sd };
}
/** One whole market, all decided by the seed: the number, what gets shown and when, the rule that changes, and who trades. */
export function marketRound(level, seed, avoid = []) {
  const u = rng(seed ^ 0x3a4c),
    id = pick(
      u,
      Object.keys(GAMES).filter(k => !avoid.includes(k)),
    ),
    g = GAMES[id](u, level),
    n = g.parts.length;
  let truth;
  do truth = g.parts.map(p => pick(u, p));
  while (g.distinct && new Set(truth).size < n);
  const kinds = level > 2 ? ['twice', 'drop', 'low', 'odd', 'double'] : ['twice', 'drop', 'double'],
    rule = pick(u, kinds);
  let may = g.parts.map(p => [...p]);
  const stages = [],
    f0 = sum,
    f1 = RULES[rule].f;
  const order = shuffle(u, range(0, n - 1)),
    top = Math.max(...g.parts[0]),
    lo = Math.min(...g.parts[0]),
    half = Math.floor((top + lo) / 2);
  const add = (say, short, f, ruled) => {
    // the peeker looks at the first part that is still hidden from you
    const c = client(may, f, g.distinct),
      last = stages.at(-1);
    stages.push({
      say,
      short,
      may: may.map(p => [...p]),
      f,
      ruled,
      c,
      was: last ? last.c.m : null,
      peeks: u() < PEEKED,
      side: u() < 0.5 ? 1 : -1,
      roll: u(),
      limit: Math.max(2, Math.round(c.sd * (level > 3 ? 1.3 : 1.7))),
    });
  };
  const reveal = i => {
    may[i] = [truth[i]];
  };
  add(g.say, 'FIRST PRICE', f0, false);
  reveal(order[0]);
  add(
    g.part === 'trader' || g.part === 'floor'
      ? `One ${g.part} checked. The count there is ${truth[order[0]]}. New price.`
      : `I turn one over. It's ${truth[order[0]]}. New price.`,
    `ONE ${g.part.toUpperCase()} IS ${truth[order[0]]}`,
    f0,
    false,
  );
  const h = order[1],
    big = truth[h] > half;
  may[h] = may[h].filter(x => x > half === big);
  add(
    `A second ${g.part}. I'll only say it's ${big ? `more than ${half}` : `${half} or less`}.`,
    `ONE IS ${big ? 'OVER ' + half : half + ' OR LESS'}`,
    f0,
    false,
  );
  add(RULES[rule].say(g), RULES[rule].short, f1, true);
  reveal(h);
  if (n > 4) reveal(order[2]);
  add(
    n > 4 ? `Last look. Two more: ${truth[h]} and ${truth[order[2]]}.` : `Last look. That second ${g.part} is ${truth[h]}.`,
    n > 4 ? `TWO MORE: ${truth[h]}, ${truth[order[2]]}` : `THE SECOND IS ${truth[h]}`,
    f1,
    true,
  );
  return {
    id,
    name: g.name,
    part: g.part,
    distinct: !!g.distinct,
    parts: g.parts,
    truth,
    rule,
    stages,
    final: f1(truth),
    oldFinal: f0(truth),
  };
}
/** What happens to your price at a stage: 1 they buy at your ask, -1 they sell at your bid, 0 nobody trades. */
export function trade(r, i, bid, ask) {
  const s = r.stages[i],
    { c } = s;
  if (s.peeks && c.hidden >= 0) {
    const v = mean(
      spread(
        s.may.map((p, k) => (k === c.hidden ? [r.truth[k]] : p)),
        s.f,
        r.distinct,
      ),
    );
    return { side: v > ask ? 1 : v < bid ? -1 : 0, peeked: true };
  }
  const away = s.side > 0 ? ask - c.m : c.m - bid;
  return { side: s.roll < taste(away, c.sd) ? s.side : 0, peeked: false };
}
/** Cash and position at the end: every lot is settled at the final number. fills: [{ side, price }]. */
export const settle = (fills, final) => sum(fills.map(x => (x.side > 0 ? x.price - final : x.side < 0 ? final - x.price : 0)));

// ---------- 3. TALK ME THROUGH IT
/*
 * Each problem: title, skill, q (the question), then
 *   steps: [{ ask, picks: [[what you say, how they take it, 1 if it is the right one]] }]   the first step, then a sanity check or a bound
 *   number: { ask, answer, tol, prob?, why }   twist: the same, after one more fact.
 * Every answer comes from a formula here. tests/office.test.mjs gets each one again by listing cases or running the game step by step.
 * p keeps the numbers that were drawn, for those tests.
 */
const num = (askIt, answer, why, more = {}) => ({ ask: askIt, answer, tol: Math.max(0.0051, Math.abs(answer) * 0.004), why, ...more });
const chance = (askIt, answer, why) => num(askIt, answer, why, { prob: true });
const say = (askIt, ...picks) => ({ ask: askIt, picks });
const START = 'Where do you start?',
  BOUND = 'Before any working: a sanity check?',
  r2 = x => show(x, 2),
  r3 = x => show(x, 3),
  pc = x => show(x * 100, 1) + '%';
/** Value of up to n more rolls of an s-sided die, paying c for each one after the first. */
const rollValue = (s, n, c = 0) => {
  let v = (s + 1) / 2;
  for (let i = 1; i < n; i++) {
    let t = 0;
    for (let k = 1; k <= s; k++) t += Math.max(k, v - c);
    v = t / s;
  }
  return v;
};
export const PROBLEMS = {
  reroll(u) {
    const s = pick(u, [6, 8, 10, 12]),
      n = pick(u, [2, 3]),
      c = pick(u, [0.5, 1]),
      last = (s + 1) / 2;
    return {
      p: { s, n, c },
      title: 'ONE MORE ROLL',
      skill: 'prob',
      q: `You roll ${an(s)} ${s}-sided die and may roll again, up to ${n} rolls in all. You're paid your last roll in pounds. What's the game worth?`,
      steps: [
        say(
          START,
          ['What the very last roll is worth, then work backwards.', 'Good. Backwards.', 1],
          ['The average of all the rolls, as if every one paid me.', "You don't get the average. You choose when to stop."],
          ['The average of the best roll.', "Best of all of them? You can't go back to an old roll."],
          ['Always reroll anything but the top.', `So you'd bin ${an(s - 1)} ${s - 1}? What would you swap it for?`],
        ),
        say(
          BOUND,
          [`More than ${r2(last)}, less than ${s}.`, 'Fair. Choice never hurts.', 1],
          [`Exactly ${r2(last)}. Dice have no memory.`, 'True, but you have a choice. Choices are worth something.'],
          [`Just under ${s}, with that many tries.`, `With ${n} rolls? You'd need a lot more luck.`],
        ),
      ],
      number: num(
        'So what is it worth?',
        rollValue(s, n),
        `One roll is ${r2(last)}. Go back a roll: keep anything above that, else reroll.`,
      ),
      twist: num(
        `Now each extra roll costs you £${r2(c)}. What's it worth?`,
        rollValue(s, n, c),
        'Same backwards steps, but the reroll is worth its value minus the fee.',
      ),
    };
  },
  first(u) {
    const s = pick(u, [4, 5, 6, 8, 10]),
      a = 1 / s;
    return {
      p: { s },
      title: 'FIRST TO HIT',
      skill: 'prob',
      q: `You and I take turns rolling ${an(s)} ${s}-sided die. You go first. The first to roll ${an(s)} ${s} wins. What's your chance?`,
      steps: [
        say(
          START,
          ['Win now, or we both miss and it starts again.', 'Yes. The game repeats itself.', 1],
          ["It's fair, so 1/2.", 'Is it? You get the first go.'],
          [`It's 1/${s}, my chance on a roll.`, "That's one roll. You may get more."],
          [`Count the rolls it takes to see ${an(s)} ${s}, then halve it.`, 'That gives an average length. I asked who wins.'],
        ),
        say(
          BOUND,
          ['Over 1/2, but not by much.', 'Right. Going first is an edge, and a small one.', 1],
          ['Under 1/2, because I could miss my go.', 'We can both miss. Only one of us goes first.'],
          [`At least ${s - 1}/${s}.`, 'You would have to hit almost every time.'],
        ),
      ],
      number: chance(
        'Your chance of winning?',
        a / (1 - (1 - a) ** 2),
        `P = 1/${s} + (${s - 1}/${s})^2 x P. That solves to ${s}/${2 * s - 1}.`,
      ),
      twist: chance(
        'New deal: you go first, but I win if I roll either of the top two. Your chance now?',
        a / (1 - (1 - a) * (1 - 2 * a)),
        `Same trick: 1/${s} over 1 minus (${s - 1}/${s} x ${s - 2}/${s}).`,
      ),
    };
  },
  late(u) {
    const w = pick(u, [10, 12, 15, 20, 30]),
      m = 1 - w / 60;
    return {
      p: { w },
      title: 'THE LATE LIFT',
      skill: 'prob',
      q: `Two of us each reach the lobby at a random time between 1 and 2 am. Each waits ${w} minutes, then goes. What's the chance we meet?`,
      steps: [
        say(
          START,
          ['Draw a square: my time across, yours up.', 'A picture. Lovely.', 1],
          [`${w} over 60.`, "That's if one of us stood still at the start."],
          ['Both arrive in the same slot of the hour.', 'We could meet across the edge of two slots.'],
          [`${w}/60 for me, times ${w}/60 for you.`, "Times? Meeting isn't two separate wins."],
        ),
        say(
          BOUND,
          [`More than ${w}/60, since either can come first.`, 'Good. Two ways round.', 1],
          [`Less than ${w}/60.`, 'Either of us can be the one waiting. That helps.'],
          ['Exactly a half, by symmetry between you and me.', 'Symmetry between what? It must depend on the wait.'],
        ),
      ],
      number: chance('Chance that we meet?', 1 - m * m, `Two corner triangles miss. Together they make a square of side ${60 - w}/60.`),
      twist: chance(
        `I'm rude now: I don't wait at all. You still wait ${w}. Chance?`,
        (1 - m * m) / 2,
        'Only one of the two sides of the diagonal band is left, so halve it.',
      ),
    };
  },
  collect(u) {
    const n = pick(u, [4, 5, 6, 8]),
      h = sum(range(1, n).map(k => n / k));
    return {
      p: { n },
      title: 'THE FULL SET',
      skill: 'prob',
      q: `The machine gives one of ${n} toys at random each time, all equally likely. How many goes on average to get all ${n}?`,
      steps: [
        say(
          START,
          ['Split it: the wait for each new toy.', 'Yes. One wait at a time.', 1],
          [`${n} toys, so ${n} goes.`, "Only if you never get a double. You'll get doubles."],
          ['Find the chance of a full set after each count.', "You could. We'd be here until breakfast."],
          [`${n} times ${n}: each toy takes ${n} goes.`, 'You hunt for them all at once, not one by one.'],
        ),
        say(
          BOUND,
          [`More than ${n}, less than ${n * n}.`, 'Good fence.', 1],
          [`Less than ${n}, with a bit of luck.`, `${n} toys in fewer than ${n} goes? Magic.`],
          [`More than ${n * n}.`, `Even hunting them in order takes ${n * n}.`],
        ),
      ],
      number: num(
        'Expected number of goes?',
        h,
        `Waits are ${n}/${n} + ${n}/${n - 1} + ... + ${n}/1. That is ${n} x (1 + 1/2 + ... + 1/${n}).`,
      ),
      twist: num(
        `You only get ${n} goes. How many different toys do you expect?`,
        n * (1 - (1 - 1 / n) ** n),
        `Each toy is missed with chance (${n - 1}/${n})^${n}. Add up the chances of not missing.`,
      ),
    };
  },
  hidden(u) {
    const s = pick(u, [4, 6, 8, 10]);
    return {
      p: { s },
      title: 'AT LEAST ONE',
      skill: 'prob',
      q: `I roll two ${s}-sided dice behind my hand. You ask: is at least one ${an(s)} ${s}? Yes, I say. What's the chance both are?`,
      steps: [
        say(
          START,
          [`List the rolls with at least one ${s}, then count.`, 'Good. Shrink the world first.', 1],
          [`1/${s}. The other die doesn't care what this one shows.`, "Which one is 'the other'? You didn't ask about one die."],
          [`1/${s * s}. Two dice, two hits.`, "That's before I told you anything."],
          ['1/2. Either both or not.', "Two outcomes aren't always equal ones."],
        ),
        say(
          BOUND,
          [`Above 1/${s * s}, below 1/${s}.`, 'Yes. Some news, not all of it.', 1],
          [`Above 1/${s}.`, `Even naming the die would only get you 1/${s}.`],
          [`Below 1/${s * s}.`, 'So my news made it less likely? How?'],
        ),
      ],
      number: chance('Chance that both are?', 1 / (2 * s - 1), `${2 * s - 1} of the ${s * s} rolls show at least one. Only 1 shows two.`),
      twist: chance(
        `New roll. You ask only about the LEFT die: it's ${an(s)} ${s}. Chance both are?`,
        1 / s,
        `Now one die is named, so only the right one matters: 1/${s}.`,
      ),
    };
  },
  coin(u) {
    const k = pick(u, [5, 9, 10, 20, 50]),
      n = pick(u, [2, 3, 4, 5]),
      a = 2 ** n,
      p = a / (a + k - 1);
    return {
      p: { k, n },
      title: 'THE ODD COIN',
      skill: 'stats',
      q: `${k} coins in a drawer. One has two heads. I take one at random and flip ${n} heads in a row. What's the chance it's the trick coin?`,
      steps: [
        say(
          START,
          [`Weigh both stories: trick coin, or luck.`, 'Good. Two stories, two weights.', 1],
          [`1/${k}. I drew it before I flipped.`, 'And the heads taught you nothing?'],
          [`1 minus 1/${a}: luck is that rare.`, 'That forgets most coins in there are fair.'],
          ['Near certain. Look at those heads.', `There were ${k - 1} fair coins. How sure are you really?`],
        ),
        say(
          BOUND,
          [`More than 1/${k}, less than 1.`, "Not tight, but it's safe.", 1],
          [`Less than 1/${k}.`, 'Heads make a two-headed coin less likely?'],
          [`Exactly 1/${k}, since the bag is the same.`, 'Then why did I bother flipping?'],
        ),
      ],
      number: chance('Chance it is the trick coin?', p, `Odds start 1 to ${k - 1}. Each head doubles them: ${a} to ${k - 1}.`),
      twist: chance(
        'Same coin, one more flip. Chance of heads?',
        p + (1 - p) / 2,
        `Trick coin: always. Fair coin: half. ${r3(p)} + ${r3(1 - p)}/2.`,
      ),
    };
  },
  hedge(u) {
    const S = 100,
      up = pick(u, [10, 20, 30, 40]),
      dn = pick(u, [10, 20, 30]),
      K = pick(u, [100, 105]),
      q = dn / (up + dn),
      pu = pick(
        u,
        [60, 70, 80].filter(x => x !== Math.round(q * 100)),
      ),
      pay = Math.max(0, S + up - K);
    return {
      p: { S, up, dn, K, pu },
      title: 'TWO DOORS',
      skill: 'options',
      q: `A share is £${S}. Tomorrow it's £${S + up} with chance ${pu}%, or else £${S - dn}. A call lets you buy it at £${K}. No interest. What's the call worth?`,
      steps: [
        say(
          START,
          ['Hold some shares so both doors pay the same.', 'Yes. Kill the risk first.', 1],
          [`${pu}% of the payoff.`, 'Then anyone who hedges can take free money off you.'],
          [`The payoff, £${pay}. It will probably go up.`, "Probably isn't certainly. I'd sell you hundreds."],
          ['Zero. The share is only £100 today.', 'Then please give me one for zero.'],
        ),
        say(
          BOUND,
          [`Between 0 and £${pay}.`, 'Safe. Now squeeze it.', 1],
          [`Over £${pay}. Options have extra value.`, `The most it can ever pay is £${pay}.`],
          [`It must be exactly ${pu}% of £${pay}.`, 'Why? The hedge never asks what the chance is.'],
        ),
      ],
      number: num(
        'What is the call worth?',
        q * pay,
        `Hold ${pay}/${up + dn} of a share. The fair weight on up is ${dn}/${up + dn}, whatever the real chance.`,
      ),
      twist: num(`And the put, the right to SELL at £${K}?`, q * pay - S + K, `Put = call - share + strike: ${r2(q * pay)} - ${S} + ${K}.`),
    };
  },
  capped(u) {
    const K = pick(u, [6, 7, 8, 9]),
      d = spread([range(1, 6), range(1, 6)]),
      call = mean(new Map([...d].map(([x, p]) => [x, p])));
    let c = 0;
    for (const [x, p] of d) c += p * Math.max(0, x - K);
    return {
      p: { K, m: call },
      title: 'DICE OPTION',
      skill: 'options',
      q: `Two dice. You get the total minus ${K} in pounds, or nothing if that's negative. That's a call, strike ${K}. What's it worth?`,
      steps: [
        say(
          START,
          [`List the totals above ${K} and weigh each payoff.`, 'Good. Only the winners matter.', 1],
          [`The average total is 7, so it must be worth 7 minus ${K}.`, "Averages hide the floor. You can't lose here."],
          [`Chance of beating ${K}, times ${12 - K}.`, `Not every win pays ${12 - K}. Most pay 1 or 2.`],
          [`Half of ${12 - K}, the middle payoff.`, 'Are all the payoffs equally likely? On two dice?'],
        ),
        say(
          BOUND,
          [`At least ${Math.max(0, 7 - K)}, and well under ${12 - K}.`, 'Yes. Never worth less than its average.', 1],
          [`Exactly ${7 - K}.`, K >= 7 ? "You'd pay that for something that never loses?" : 'And the floor at zero is worth nothing?'],
          [`More than ${12 - K}.`, `The best roll pays ${12 - K}.`],
        ),
      ],
      number: num('What is it worth?', c, `Add up: ways to roll the total x (total - ${K}), all over 36.`),
      twist: num(
        `The put pays ${K} minus the total, or nothing. What's that worth?`,
        c - 7 + K,
        `Call - put = total - ${K} on every roll, so ${7 - K} on average. Put = ${r3(c)} ${K > 7 ? '+' : '-'} ${Math.abs(7 - K)}.`,
      ),
    };
  },
  badges(u) {
    const n = pick(u, [5, 6, 8, 10, 12]),
      k = pick(u, [2, 3, 5, 10]);
    return {
      p: { n, k },
      title: 'LOST BADGES',
      skill: 'prob',
      q: `${n} traders throw their badges in a hat, then each takes one at random. I pay £${k} for each trader who gets their own. Expected cost?`,
      steps: [
        say(
          START,
          ['One trader at a time, then add up.', 'Nice. Averages always add.', 1],
          ['Find the chance of 0, 1, 2 matches and so on.', 'That works. It also takes an hour.'],
          ["The draws affect each other, so we can't add.", 'Chances may not multiply. Averages still add.'],
          [`Multiply 1/${n} by itself, ${n} times.`, "I asked about the average, not ALL of them matching."],
        ),
        say(
          BOUND,
          [`Far less than £${k * n}: matches are rare.`, "Good. Now what's rare times many?", 1],
          [`About £${(k * n) / 2}, half of them.`, `Each has one chance in ${n}. Half?`],
          [`More people, so more than £${2 * k}.`, 'More people, but each match gets rarer.'],
        ),
      ],
      number: num('Expected cost in pounds?', k, `Each trader matches with chance 1/${n}. ${n} x 1/${n} = 1 match, at £${k}.`),
      twist: num(
        'How many PAIRS have exactly swapped badges, on average?',
        0.5,
        `${(n * (n - 1)) / 2} pairs, each a swap with chance 1/${n * (n - 1)}. Always a half.`,
      ),
    };
  },
  ruin(u) {
    const a = int(u, 2, 6),
      b = pick(
        u,
        [2, 3, 4, 5, 6].filter(x => x !== a),
      ),
      N = a + b;
    return {
      p: { a, N },
      title: 'THE LONG WALK',
      skill: 'prob',
      q: `You have £${a}. We flip a fair coin for £1 a go until you have £${N} or nothing. What's the chance you reach £${N}?`,
      steps: [
        say(
          START,
          ['The game is fair, so my average stays put.', 'Lovely. Use what never changes.', 1],
          [`${b} heads in a row: 1/2 to the ${b}.`, "You don't need them in a row."],
          ['1/2. It is a fair coin.', `A fair coin, but £${a} from nothing and £${b} from done.`],
          ['Zero. Everybody goes bust if you wait long enough.', 'Only if you never stop. We stop.'],
        ),
        say(
          BOUND,
          [a > b ? 'Over 1/2: I start nearer the top.' : 'Under 1/2: I start nearer nothing.', 'Good. Distance matters.', 1],
          [a > b ? 'Under 1/2.' : 'Over 1/2.', 'Which end are you nearer to?'],
          ['It depends how long we go on playing.', 'We play until it ends, however long.'],
        ),
      ],
      number: chance(`Chance of reaching £${N}?`, a / N, `Fair: £${a} = P x ${N} + (1 - P) x 0. So P = ${a}/${N}.`),
      twist: num('How many flips will it take, on average?', a * b, `Distance down times distance up: ${a} x ${b}.`),
    };
  },
  streak(u) {
    const s = pick(u, [3, 4, 5]),
      p = 1 / s;
    return {
      p: { s },
      title: 'TWO IN A ROW',
      skill: 'prob',
      q: `A light flashes red with chance 1/${s} each second, every flash on its own. How many seconds on average until two reds in a row?`,
      steps: [
        say(
          START,
          ['Track where I am: no red yet, or one red.', 'Good. Two states.', 1],
          [`Chance is 1/${s * s}, so ${s * s} seconds, like any other wait.`, 'Close to it. But the pairs overlap.'],
          [`${s} for one red, so ${2 * s} for two.`, 'Any two reds, sure. I want them in a row.'],
          [`${(s * s) / 2}: halfway to ${s * s}.`, 'Where did the half come from?'],
        ),
        say(
          BOUND,
          [`More than ${s * s}.`, 'Yes. A failed pair wastes time.', 1],
          [`Less than ${s * s}.`, 'That needs pairs that never spoil each other.'],
          [`Under ${2 * s}.`, `Two reds anywhere already take ${2 * s}.`],
        ),
      ],
      number: num(
        'Expected seconds?',
        (1 + s) * s,
        `One red takes ${s}. Then 1 more second: done with chance 1/${s}, else start again. ${s} + ${s * s}.`,
      ),
      twist: num(
        'Now I want a red followed at once by a not-red. How long?',
        s + 1 / (1 - p),
        `Wait ${s} for a red, then ${r2(1 / (1 - p))} for a not-red. A repeat red never sets you back.`,
      ),
    };
  },
  highest(u) {
    const s = pick(u, [6, 8, 10]),
      n = pick(u, [2, 3]),
      e = s - sum(range(1, s - 1).map(k => (k / s) ** n));
    return {
      p: { s, n },
      title: 'BEST OF THE BUNCH',
      skill: 'prob',
      q: `I roll ${n} dice with ${s} sides each and pay you the highest, in pounds. What would you pay to play?`,
      steps: [
        say(
          START,
          ['The chance that ALL of them are k or less.', 'Exactly. The highest is low only if all are.', 1],
          [`${r2((s + 1) / 2)}, the average roll.`, "That's one die. You get the best of them."],
          [`${s}. With more than one die, one should be high.`, `With ${n} dice? Care to bet on it?`],
          [`${n} times the average roll.`, 'I pay the highest, not the total.'],
        ),
        say(
          BOUND,
          [`Over ${r2((s + 1) / 2)}, under ${s}.`, 'Good fence.', 1],
          [`Under ${r2((s + 1) / 2)}.`, 'Extra dice make the highest lower?'],
          [`Exactly ${r2(s * 0.75)}, three quarters up.`, 'Why three quarters, whatever the number of dice?'],
        ),
      ],
      number: num('Expected highest?', e, `${s} minus the sum of (k/${s})^${n} for k = 1 to ${s - 1}.`),
      twist: num('And if I pay the LOWEST?', s + 1 - e, `Turn every die upside down: lowest = ${s + 1} - highest.`),
    };
  },
  curse(u) {
    const k = pick(u, [1.2, 1.4, 1.5, 1.6, 1.8]),
      b = pick(u, [30, 40, 50, 60, 80]);
    return {
      p: { k, b },
      title: 'THE SEALED BOX',
      skill: 'market',
      q: `My box holds £0 to £100, any amount equally likely. I know it. To you it's worth ${k} times that. You offer £${b}; I sell if I hold £${b} or less. Your average profit?`,
      steps: [
        say(
          START,
          ['Suppose I get it. What does that tell me?', 'Finally. Somebody asked.', 1],
          [`Average is 50, times ${k}, minus ${b}.`, 'But I only sell you the cheap ones.'],
          [`It is always worth more to me, so I must profit.`, 'On average? Ask who chooses to sell.'],
          [`${b}% chance, times ${show(b * (k - 1), 1)}.`, `You think a sold box holds £${b}. That's its best case.`],
        ),
        say(
          BOUND,
          [`Below zero: sold boxes average £${b / 2}.`, 'Ouch, but yes.', 1],
          ['Above zero, or nobody would trade.', 'Somebody trades. It is me.'],
          [`About ${show(b * (k - 1), 1)}.`, 'That needs me to sell only full boxes.'],
        ),
      ],
      number: num(
        'Average profit in pounds, if a refusal counts as 0? (Minus is allowed.)',
        (b / 100) * ((k * b) / 2 - b),
        `You get it ${b}% of the time. Then it holds ${b / 2}, worth ${show((k * b) / 2, 2)} to you, for ${b}.`,
      ),
      twist: num(
        'How many times my value must it be worth for you to break even?',
        2,
        'A sold box holds half your offer on average, so you need it to be worth double.',
      ),
    };
  },
  stake(u) {
    const p = pick(u, [52, 55, 60, 65, 70]),
      o = pick(u, [2, 3]),
      f = 2 * p - 100;
    return {
      p: { p, o },
      title: 'HOW MUCH?',
      skill: 'bets',
      q: `A coin lands your way ${p}% of the time and pays even money. You can bet all night. What share of your cash do you bet each time, to grow fastest? In %.`,
      steps: [
        say(
          START,
          ['Growth multiplies, so look at the average log.', 'Yes. Your money compounds.', 1],
          ['Everything. The edge is mine.', 'One tail and you are washing up.'],
          [`${p}%, the same as the chance.`, 'And with a fair coin you would bet half? Why?'],
          ['The least I can. Safety first.', 'Safe, and slow. I asked for fastest.'],
        ),
        say(
          BOUND,
          ['No edge must mean no bet: 0% at 50%.', 'A good check. Use it.', 1],
          [`More than ${p}%.`, 'That is more than you have reason to.'],
          ['100% once the chance passes 50%.', `At ${p}% you still lose often. Then you have nothing.`],
        ),
      ],
      number: num('What percent of your cash?', f, `Even money: chance of winning minus chance of losing, ${p} - ${100 - p}.`),
      twist: num(
        `Now a win pays ${o} to 1. Same ${p}%. What percent?`,
        p - (100 - p) / o,
        `Win chance minus lose chance over the odds: ${p} - ${100 - p}/${o}.`,
      ),
    };
  },
  alarm(u) {
    const a = pick(u, [2, 3, 4]),
      N = pick(u, [20, 24, 29, 40, 52]);
    return {
      p: { a, N },
      title: 'THE RED CARDS',
      skill: 'prob',
      q: `${N} cards, shuffled. ${a} are red. I turn them over one at a time. On average, which card in is the first red?`,
      steps: [
        say(
          START,
          [`The reds cut the pack into ${a + 1} gaps, equal on average.`, 'Beautiful. Symmetry.', 1],
          [`${N}/${a}, like waiting for a die.`, "Close. But cards don't go back in the pack."],
          [`${show(N / 2, 1)}: the middle, on average.`, 'For one red, near enough. The first of several comes sooner.'],
          ['List every order of the pack and find the first red.', 'All of them? I have a train at six.'],
        ),
        say(
          BOUND,
          [`Less than ${show(N / a, 1)}: no card comes twice.`, 'Good. Losing duds helps.', 1],
          [`More than ${show(N / a, 1)}.`, 'Every dud you turn makes a red more likely.'],
          [`${N - a + 1}, the worst case, to be on the safe side.`, "That's the worst case. I want the average."],
        ),
      ],
      number: num(
        'Average position of the first red?',
        (N + 1) / (a + 1),
        `${N - a} other cards fall evenly in ${a + 1} gaps. Then 1 for the red: ${N + 1}/${a + 1}.`,
      ),
      twist: num('I add one more red card to the pack. Now?', (N + 2) / (a + 2), `One more card and one more gap: ${N + 2}/${a + 2}.`),
    };
  },
  fluke(u) {
    const n = pick(u, [100, 400, 900]),
      r = Math.sqrt(n) / 2,
      z = pick(u, [1.2, 1.6, 2, 2.4, 3]),
      h = Math.round(n / 2 + z * r),
      v = (h - n / 2) / r;
    return {
      p: { n, h },
      title: 'SKILL OR LUCK',
      skill: 'stats',
      q: `A trader called ${h} of ${n} coin-flip days right. If it was only luck, how many standard deviations above average is that?`,
      steps: [
        say(
          START,
          [`What luck alone gives: mean, then spread.`, 'Good. Luck first, praise later.', 1],
          [`${r2((h / n) * 100)}% beats 50%, so it's skill.`, 'Over how many days? You forgot the noise.'],
          [`${h - n / 2} days extra. That's a lot.`, 'Compared with what?'],
          ['Ask how confident he feels.', 'Very. They always are.'],
        ),
        say(
          BOUND,
          [`Luck swings about ${r2(r)} days either way.`, 'Yes. Half the root of the count.', 1],
          [`Luck swings about ${n / 2} days.`, 'So 0 right is normal? Try again.'],
          ['Luck averages out to no swing at all.', 'Only for ever. This is a finite number of days.'],
        ),
      ],
      number: num('How many standard deviations?', v, `Extra ${h - n / 2}, over half the root of ${n}, which is ${r2(r)}.`),
      twist: num(
        'Same share right, but over 4 times as many days. How many now?',
        2 * v,
        'The extra grows 4 times, the spread only 2 times. So it doubles.',
      ),
    };
  },
  duel(u) {
    const [a, b] = pick(u, [
        [8, 6],
        [10, 6],
        [12, 8],
        [10, 8],
        [12, 6],
        [6, 4],
      ]),
      win = (a - b) / a + ((b / a) * (1 - 1 / b)) / 2;
    return {
      p: { a, b },
      title: 'UNEVEN DICE',
      skill: 'prob',
      q: `You roll ${a} sides, I roll ${b}. Higher number wins. A tie is nobody's. What's your chance of winning?`,
      steps: [
        say(
          START,
          [`Split it: am I above ${b}, or not?`, 'Good cut. The rest is a fair fight.', 1],
          [`${a}/${a + b}, by share of sides.`, 'Sides are not lottery tickets.'],
          [`Average ${r2((a + 1) / 2)} beats ${r2((b + 1) / 2)}, so I win.`, 'On average. I asked how often.'],
          [`Only when I roll above ${b}: ${show(a - b)}/${a}.`, 'You can win with small numbers too.'],
        ),
        say(
          BOUND,
          [`More than ${a - b}/${a}: that much is certain.`, 'Good. A floor.', 1],
          ['Under 1/2, because low rolls will often tie.', 'Ties hurt. Not that much.'],
          [`Exactly 1/2 plus ${a - b}/${a}.`, 'Try that with a huge die against a coin.'],
        ),
      ],
      number: chance(
        'Your chance of winning?',
        win,
        `${a - b}/${a} for sure. Else (${b}/${a}) it's even dice: half of what's left after the 1/${b} ties.`,
      ),
      twist: chance(
        'Ties are now rolled again until somebody wins. Your chance?',
        win / (1 - 1 / a),
        `A tie has chance 1/${a}. Divide by 1 - 1/${a}.`,
      ),
    };
  },
};
/** n problems, different skills where possible, not the ones in avoid. The picks are shuffled; the third entry marks the right one. */
export function talkSet(level, seed, n = 2, avoid = []) {
  const u = rng(seed ^ 0x7a1c),
    ids = shuffle(u, Object.keys(PROBLEMS)),
    fresh = [...ids.filter(i => !avoid.includes(i)), ...ids.filter(i => avoid.includes(i))],
    out = [];
  for (const id of fresh) {
    if (out.length === n) break;
    const p = { id, ...PROBLEMS[id](u) };
    if (out.some(o => o.skill === p.skill) && fresh.length - fresh.indexOf(id) > 6) continue;
    p.steps = p.steps.map(s => ({ ...s, picks: shuffle(u, s.picks) }));
    out.push(p);
  }
  return out;
}

// ---------- the letter
export const MARKS = { speed: 'SPEED', accuracy: 'ACCURACY', updating: 'UPDATING', reasoning: 'REASONING', composure: 'COMPOSURE' };
const avg = a => (a.length ? sum(a) / a.length : null);
/**
 * log: { sums: [{ right, used }], quotes: [{ score, update, news }], talk: [{ first, bound, number, twist }] (each 0..1), holds: [0..1], low, breaks }
 * used: share of the clock gone. low: the lowest the composure bar got, 0..1. A round you did not play leaves its marks null, not zero.
 */
export function marks(log) {
  const { sums = [], quotes = [], talk = [], holds = [], low = 1, breaks = 0 } = log,
    news = quotes.filter(q => q.news);
  const right = [...sums.map(s => (s.right ? 1 : 0)), ...talk.flatMap(t => [t.number, t.twist])];
  const calm = clamp((holds.length ? 0.5 * avg(holds) + 0.5 * low : low) - 0.2 * breaks);
  const m = {
    // full speed marks for a right answer inside a third of the clock, none for one on the bell
    speed: sums.length ? avg(sums.map(s => (s.right ? clamp((1.1 - s.used) / 0.75) : 0))) : null,
    accuracy: avg(right),
    updating: avg(news.map(q => (q.score + q.update) / 2)),
    reasoning: avg([...talk.flatMap(t => [t.first, t.first, t.bound]), ...quotes.map(q => q.score)]),
    composure: calm,
  };
  for (const k in m) if (m[k] !== null) m[k] = Math.round(m[k] * 100);
  return m;
}
/** offer, maybe or no. An offer needs 72 on average and nothing under 40. */
export function decide(m) {
  const got = Object.values(m).filter(x => x !== null),
    all = Math.round(avg(got) ?? 0),
    low = Math.min(...got);
  return {
    score: all,
    verdict: all >= 72 && low >= 40 ? 'offer' : all >= 52 ? 'maybe' : 'no',
    grade: all >= 90 ? 'S' : all >= 78 ? 'A' : all >= 65 ? 'B' : all >= 50 ? 'C' : 'D',
  };
}
export const nextLevel = (level, verdict) => clamp(level + (verdict === 'offer' ? 1 : 0), 1, TOP);
/** What to practise and where in the gym. fault: the commonest trouble with your prices. topic: the skill of the talk problem that went worst. */
export const PRACTICE = {
  speed: ['Sums against the clock', 'WEIGHTS ROOM: Speed Bench'],
  accuracy: ['Getting it right, then fast', 'WEIGHTS ROOM: Heavy Sets'],
  updating: ['Moving when the facts move', 'CARD TABLES: Count the Corner'],
  stale: ['Moving your price on news', 'CARD TABLES: Count the Corner'],
  lean: ['Leaning against your position', 'THE RING: spar with Lenny'],
  centre: ['Finding fair before you quote', 'THE RING: spar with Lenny'],
  tight: ['Leaving room for people who know', 'THE RING: spar with Lenny'],
  wide: ['Showing a price worth trading', 'THE RING: spar with Lenny'],
  composure: ['Keeping calm when they push', 'THE RING: any rival, no coach'],
  prob: ['Choosing a first step', 'WEIGHTS ROOM: Heavy Sets'],
  stats: ['Weighing evidence', 'RESEARCH LAB: Coin Kid'],
  options: ['Options from first principles', 'OPTIONS RACK: Parity Pads'],
  bets: ['How much to bet', 'CARD TABLES: Purse Split'],
  market: ['Asking why they would trade', 'THE RING: spar with Lenny'],
};
export function practise(m, { fault, topic } = {}) {
  const order = Object.entries(m)
      .filter(([, v]) => v !== null)
      .sort((a, b) => a[1] - b[1])
      .map(([k]) => k),
    out = [];
  for (const k of [...order, 'accuracy', 'speed', 'composure']) {
    const tip = PRACTICE[k === 'reasoning' ? topic || fault || 'prob' : k === 'updating' ? fault || 'updating' : k];
    if (out.length < 2 && !out.some(t => t[0] === tip[0] || t[1] === tip[1])) out.push(tip);
  }
  return out;
}

/** Do they push back on this answer? They do it to right answers too, so the push itself tells you nothing much. */
export const pushes = (u, right) => u() < (right ? 0.3 : 0.45);

// ---------- for the Film Room: each talk problem again in under 90 letters, the number and the twist
export const FILM = {
  reroll: p => [
    `Up to ${p.n} rolls of ${an(p.s)} ${p.s}-sided die, paid the last. Stop when you like. Worth?`,
    `Up to ${p.n} rolls of ${an(p.s)} ${p.s}-sided die, paid the last. Extra rolls cost ${p.c}. Worth?`,
  ],
  first: p => [
    `We take turns rolling ${p.s} sides, you first. First ${p.s} wins. Your chance?`,
    `Turns on ${p.s} sides, you first. You need the top face, I need either of the top 2. Chance?`,
  ],
  late: p => [
    `Two random arrivals in an hour, each waits ${p.w} minutes. Chance they meet?`,
    `Two random arrivals in an hour. Only one of them waits, ${p.w} minutes. Chance they meet?`,
  ],
  collect: p => [
    `${p.n} toys, one at random each go. Average goes to get them all?`,
    `${p.n} toys, ${p.n} random goes. How many different ones on average?`,
  ],
  hidden: p => [
    `Two ${p.s}-sided dice, at least one shows ${p.s}. Chance both do?`,
    `Two ${p.s}-sided dice, the LEFT one shows ${p.s}. Chance both do?`,
  ],
  coin: p => [
    `1 of ${p.k} coins is two-headed. A random one lands ${p.n} heads. Chance it's that one?`,
    `1 of ${p.k} coins is two-headed. A random one gave ${p.n} heads. Chance of another?`,
  ],
  hedge: p => [
    `Share at ${p.S} goes to ${p.S + p.up} or ${p.S - p.dn}. No interest. Worth of a ${p.K} call?`,
    `Share at ${p.S} goes to ${p.S + p.up} or ${p.S - p.dn}. No interest. Worth of a ${p.K} put?`,
  ],
  capped: p => [
    `Two dice. Paid the total minus ${p.K}, never below zero. Worth?`,
    `Two dice. Paid ${p.K} minus the total, never below zero. Worth?`,
  ],
  badges: p => [
    `${p.n} badges handed back at random, £${p.k} for each match. Expected cost?`,
    `${p.n} badges handed back at random. Average number of exact swaps?`,
  ],
  ruin: p => [
    `Fair £1 flips from £${p.a} until £${p.N} or broke. Chance of £${p.N}?`,
    `Fair £1 flips from £${p.a} until £${p.N} or broke. Average number of flips?`,
  ],
  streak: p => [
    `Red has chance 1/${p.s} each second. Average wait for two reds in a row?`,
    `Red has chance 1/${p.s} each second. Average wait for red then not-red?`,
  ],
  highest: p => [`${p.n} dice, ${p.s} sides. Average of the highest?`, `${p.n} dice, ${p.s} sides. Average of the lowest?`],
  curse: p => [
    `Box worth 0-100 to him, ${p.k}x to you. He sells if your ${p.b} covers it. Your average profit?`,
    'A 0 to 100 box, sold only below your bid. Break-even value to you, in times its own?',
  ],
  stake: p => [
    `Even-money bet, ${p.p}% to win, repeated. Fastest-growing share to bet, in %?`,
    `Bet pays ${p.o} to 1, ${p.p}% to win, repeated. Fastest-growing share, in %?`,
  ],
  alarm: p => [
    `${p.N} shuffled cards, ${p.a} red. Average position of the first red?`,
    `${p.N + 1} shuffled cards, ${p.a + 1} red. Average position of the first red?`,
  ],
  fluke: p => [
    `${p.h} right out of ${p.n} fair flips. How many standard deviations up?`,
    `${4 * p.h} right out of ${4 * p.n} fair flips. How many standard deviations up?`,
  ],
  duel: p => [
    `You roll ${p.a} sides, I roll ${p.b}. Higher wins, ties to nobody. Your chance?`,
    `You roll ${p.a} sides, I roll ${p.b}. Ties are rolled again. Your chance?`,
  ],
};
/** What was wrong with a price, in words. j from judgeQuote, q the lots held at the time. */
export function explain(j, q = 0) {
  const fair = `Fair was ${show(j.fair, 1)}`,
    best = `I'd show ${show(j.bid, 1)} at ${show(j.ask, 1)}.`;
  return (
    {
      stale: `${fair} after the news. Your price stayed where the old fair was. ${best}`,
      lean: `${fair}, but you ${q > 0 ? `held ${q}, so shade both prices DOWN to sell` : `were short ${-q}, so shade both prices UP to buy back`}. ${best}`,
      centre: `${fair} and the middle of your price was ${show(j.mid, 2)}. Work out the average first. ${best}`,
      tight: `${fair}. Only ${show(j.width, 1)} wide: somebody who has peeked picks you off. ${best}`,
      wide: `${fair}. ${show(j.width, 1)} wide: too far from fair, so hardly anybody trades. ${best}`,
    }[j.fault] || `${fair}. ${best}`
  );
}
