// The maths behind the card tables. No drawing here, everything seeded, every probability counted exactly rather than sampled.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** A small seeded random generator (mulberry32): the same seed always gives the same table. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pickOf = (r, a) => a[Math.floor(r() * a.length)];
function shuffle(r, a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
export const LEVELS = 4;
/** Levels move so that a player sits around 70 to 85% right. */
export const nextLevel = (level, score) => clamp(level + (score >= 0.85 ? 1 : score < 0.55 ? -1 : 0), 1, LEVELS);
export const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

// ============================================================ 1. PURSE SPLIT
// Stake a share f of the purse on a bet that wins with chance p and then pays b coins for each coin staked.
//   Edge  = what one staked coin earns on average = p*b - (1-p).
//   A win multiplies the purse by 1 + b f, a loss by 1 - f. Over many goes these multiply up, so the thing to maximise is the
//   average LOGARITHM: g(f) = p ln(1 + b f) + (1-p) ln(1 - f).
//   Setting g'(f) = 0:  p b / (1 + b f) = (1-p) / (1 - f)   =>   f = (p b - (1-p)) / b = edge / odds.   (Kelly)
export const edge = (p, b) => p * b - (1 - p);
export const bestStake = (p, b) => Math.max(0, edge(p, b) / b);
export function growth(p, b, f) {
  if (f <= 0) return 0;
  return f >= 1 ? -Infinity : p * Math.log(1 + b * f) + (1 - p) * Math.log(1 - f);
}
export const growthLost = (p, b, f) => growth(p, b, bestStake(p, b)) - growth(p, b, f);
/**
 * 0 to 1. With an edge: the share of the best possible growth you caught, so half the best stake scores about 3/4 and betting
 * nothing scores 0. With no edge only 0 is right, and each 1% of growth thrown away per go costs the whole mark.
 */
export function stakeScore(p, b, f) {
  const best = growth(p, b, bestStake(p, b));
  if (best > 1e-9) return clamp(growth(p, b, f) / best);
  return f <= 0 ? 1 : clamp(0.6 - growthLost(p, b, f) / 0.01);
}
/** 0.7, so that half the best stake always counts as right: it keeps 71% to 78% of the growth on every bet in here. */
export const stakeRight = (p, b, f) => stakeScore(p, b, f) >= 0.7;

const twoDice = k => {
  let n = 0;
  for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) if (i + j >= k) n++;
  return n;
};
const die = r => 1 + Math.floor(r() * 6);
/** Things to bet on. ways out of `of` win. show() makes one real go. how: the quick way to count it. */
export const GADGETS = [
  { min: 1, text: 'FLIP A COIN. HEADS WINS', ways: 1, of: 2, how: 'one side of two', kind: 'coin', n: 1, win: d => d[0] === 1 },
  ...[2, 3, 4, 5].map(k => ({
    min: 1,
    text: `ROLL ONE DIE. ${k} OR MORE WINS`,
    ways: 7 - k,
    of: 6,
    how: `${7 - k} faces of 6`,
    kind: 'dice',
    n: 1,
    win: d => d[0] >= k,
  })),
  {
    min: 2,
    text: 'FLIP TWO COINS. ANY HEAD WINS',
    ways: 3,
    of: 4,
    how: '4 ways, only TT loses',
    kind: 'coin',
    n: 2,
    win: d => d[0] + d[1] > 0,
  },
  {
    min: 2,
    text: 'FLIP TWO COINS. TWO HEADS WINS',
    ways: 1,
    of: 4,
    how: '4 ways, only HH wins',
    kind: 'coin',
    n: 2,
    win: d => d[0] + d[1] > 1,
  },
  {
    min: 2,
    text: 'DRAW A CARD. A HEART WINS',
    ways: 1,
    of: 4,
    how: 'one suit of four',
    kind: 'suit',
    n: 1,
    win: d => d[0] === 0,
  },
  {
    min: 2,
    text: 'DRAW A CARD. ANYTHING BUT A SPADE WINS',
    ways: 3,
    of: 4,
    how: 'three suits of four',
    kind: 'suit',
    n: 1,
    win: d => d[0] !== 3,
  },
  ...[6, 7, 8, 9, 10].map(k => ({
    min: 3,
    text: `ROLL TWO DICE. TOTAL ${k} OR MORE WINS`,
    ways: twoDice(k),
    of: 36,
    how: `count the pairs: ${twoDice(k)} of 36`,
    kind: 'dice',
    n: 2,
    win: d => d[0] + d[1] >= k,
  })),
  {
    min: 3,
    text: 'ROLL TWO DICE. ANY SIX WINS',
    ways: 11,
    of: 36,
    how: '36 pairs, 25 have no six',
    kind: 'dice',
    n: 2,
    win: d => d[0] === 6 || d[1] === 6,
  },
];
const ODDS = [
  [1, 1],
  [2, 1],
  [3, 1],
  [1, 2],
  [3, 2],
  [4, 1],
  [5, 1],
  [1, 3],
  [1, 4],
  [5, 2],
];
export const oddsText = ([a, b]) => `${a} TO ${b}`;
const oddsFor = level => ODDS.slice(0, [4, 7, 9, 10][level - 1]);
/** Eight bets: five or six worth taking (best stake 8% to 60%), the rest with no edge or a bad one. No bet appears twice. */
export function makeBets(level, seed, first) {
  const r = rng(seed),
    all = [];
  for (const g of GADGETS)
    for (const odds of oddsFor(level)) {
      if (g.min > level || (level >= 3 && g.min === 1)) continue;
      const p = g.ways / g.of,
        b = odds[0] / odds[1],
        e = edge(p, b),
        f = bestStake(p, b);
      const worth = Math.abs(e) < 1e-9 ? 'none' : e < 0 ? (e > -0.45 ? 'bad' : '') : f >= 0.08 && f <= 0.6 ? 'good' : '';
      if (worth) all.push({ ...g, p, b, odds, worth, showChance: level === 1 });
    }
  const deck = shuffle(r, all),
    take = (worth, n) => deck.filter(x => x.worth === worth).slice(0, n);
  const refuse = [...take('bad', 2), ...take('none', 1)],
    bets = shuffle(r, [...take('good', 8 - refuse.length), ...refuse]);
  if (first) {
    const coin = all.find(x => x.worth === 'good' && x.text.startsWith('FLIP A COIN') && x.b === 2);
    return [coin, ...bets.filter(x => x !== coin)].slice(0, 8);
  }
  return bets;
}
/** One real go: what came up, and whether it wins. Coins 1 = heads. Suits 0 to 3 = heart, diamond, club, spade. */
export function tryBet(bet, r) {
  const one = () => (bet.kind === 'dice' ? die(r) : Math.floor(r() * (bet.kind === 'coin' ? 2 : 4)));
  const seen = Array.from({ length: bet.n }, one);
  return { seen, win: bet.win(seen) };
}
export const GOES = 36;
/**
 * The same bet 36 times in a row with exactly the number of wins the odds promise, in shuffled order. Exact share, so the
 * end of each line is 36 x its growth: no luck in the comparison. Returns the log of the purse (start = 0) after each go.
 */
export function longRun(p, b, stakes, seed) {
  const wins = Math.round(p * GOES),
    order = shuffle(
      rng(seed),
      Array.from({ length: GOES }, (_, i) => i < wins),
    );
  return stakes.map(f => {
    let y = 0;
    const line = [0];
    for (const w of order) line.push((y += Math.log(w ? 1 + b * f : Math.max(1e-6, 1 - f))));
    return line;
  });
}
const pct = x => `${Math.round(x * 100)}%`;
const frac = (a, b) => {
  const g = (x, y) => (y ? g(y, x % y) : x),
    k = g(a, b);
  return `${a / k}/${b / k}`;
};
export const chanceText = bet => frac(bet.ways, bet.of);
const plain = x => String(Math.round(x * 1000) / 1000); // three places: 0.125 / 0.5 has to look like 25%
/** What went wrong, why, and the fast way, for one bet. */
export function explainBet(bet, f) {
  const { p, b } = bet,
    e = edge(p, b),
    best = bestStake(p, b),
    lost = growthLost(p, b, f);
  const sum = `Chance ${chanceText(bet)} (${bet.how}). Edge = ${plain(p)} x ${plain(b)} - ${plain(1 - p)} = ${plain(e)}.`;
  if (best < 1e-9)
    return `${sum} ${e < -1e-9 ? 'It loses on average' : 'It earns nothing'}, so stake 0. ${f > 0 ? 'Any stake just shrinks you.' : 'Good fold.'}`;
  const how =
    f <= 0
      ? 'You let a good bet go.'
      : f >= 1
        ? 'One loss and it is all gone.'
        : growth(p, b, f) < 0 // near twice the best stake, but not exactly at it: long shots stand a bit more, safe bets a bit less
          ? 'That much, and even a good bet shrinks you in the long run.'
          : f > 2 * best
          ? 'Over double the best stake: far more risk, less growth.'
          : lost < 0.001
            ? 'Spot on.'
            : f > best
              ? 'A bit greedy.'
              : 'Safe, but slow.';
  return `${sum} Edge / odds = ${plain(e)} / ${plain(b)} = ${pct(best)}. ${how}${lost < 0.001 || f >= 1 ? '' : ` Growth lost: ${(lost * 100).toFixed(1)}% a go.`}`;
}

// ============================================================ 2. COUNT THE CORNER
// Draws without replacement. By symmetry every hidden card has the same average, the mean of what is left, whatever its place.
/** Level 3 and up: the red and black halves are different sizes, so colour and value both need counting. */
export const DECKS = [
  { red: 6, black: 6, memory: 99, clock: 0 },
  { red: 6, black: 6, memory: 99, clock: 25 },
  { red: 8, black: 5, memory: 4, clock: 22 },
  { red: 9, black: 6, memory: 2, clock: 16 },
];
export const PLANS = [
  ['next', 'next', 'red', 'three', 'next', 'red', 'next'],
  ['next', 'red', 'three', 'next', 'red', 'next', 'next'],
  ['next', 'red', 'next', 'peek', 'red', 'next', 'next', 'red'],
  ['red', 'next', 'peek', 'next', 'red', 'three', 'next', 'red'],
];
export function makeDeck(level) {
  const d = DECKS[level - 1],
    half = (n, red) => Array.from({ length: n }, (_, i) => ({ v: i + 1, red }));
  return [...half(d.red, true), ...half(d.black, false)];
}
/** Every way to pick k cards from `cards`, as a list of picks. */
export function choose(cards, k) {
  if (k === 0) return [[]];
  return cards.flatMap((c, i) => choose(cards.slice(i + 1), k - 1).map(rest => [c, ...rest]));
}
const value = { next: c => c[0].v, red: c => (c[0].red ? 100 : 0), three: c => c.reduce((s, x) => s + x.v, 0) };
const drawn = kind => (kind === 'next' || kind === 'red' ? 1 : 3);
/** The exact average of a question, by listing every equally likely draw. shown: the one of the three that is face up, if any. */
export function exactValue(kind, left, shown = null) {
  if (kind === 'peek')
    return (
      shown.v +
      mean(
        choose(
          left.filter(c => c !== shown),
          2,
        ).map(value.three),
      )
    );
  return mean(choose(left, drawn(kind)).map(value[kind]));
}
/** How far from fair still counts as right, and coins for each point. */
export const TOL = { next: 0.25, three: 0.75, peek: 0.75, red: 5 },
  COINS = { next: 10, three: 5, peek: 5, red: 0.5 };
const GRID = { next: 0.5, three: 1, peek: 1, red: 5 };
export const ASK = {
  next: 'THE NEXT CARD',
  three: 'THREE HIDDEN CARDS, TOTAL',
  peek: 'THREE CARDS, ONE SHOWN: TOTAL',
  red: 'NEXT CARD RED PAYS 100',
};
/** River's two prices, one grid step apart. Where they sit: over fair, under fair, or round it. */
function priceFor(kind, fair, r) {
  const g = GRID[kind],
    top = kind === 'red' ? 100 : Infinity,
    mode = Math.floor(r() * 3),
    n = r() < 0.5 ? 1 : 2;
  const low = Math.min(top - g, Math.floor(fair / g) * g),
    around = { bid: low, ask: low + g };
  const q =
    mode === 1
      ? { bid: low + n * g, ask: low + (n + 1) * g }
      : mode === 2
        ? { bid: low - n * g, ask: low - (n - 1) * g }
        : around;
  return q.bid < 0 || q.ask > top ? around : q; // around: fair is between the two, so pass
}
/** The best thing to do at his prices. Edge is what each choice earns on average, in points. */
export function sideEdges({ bid, ask }, fair) {
  return { buy: fair - ask, sell: bid - fair, pass: 0 };
}
export function bestSide(q, fair) {
  const e = sideEdges(q, fair);
  return e.buy > 1e-9 ? 'buy' : e.sell > 1e-9 ? 'sell' : 'pass';
}
/** A whole deal, laid out at the start: questions alternate between taking his price and making your own. */
export function makeCorner(level, seed) {
  const r = rng(seed),
    full = makeDeck(level);
  let left = shuffle(r, full);
  const steps = [];
  PLANS[level - 1].forEach((kind, i) => {
    const cards = left.slice(0, drawn(kind)),
      shown = kind === 'peek' ? cards[0] : null,
      fair = exactValue(kind, left, shown);
    const mode = i % 2 ? 'make' : 'take';
    steps.push({
      kind,
      mode,
      left: [...left],
      cards,
      shown,
      fair,
      result: value[kind === 'peek' ? 'three' : kind](cards),
      price: mode === 'take' ? priceFor(kind, fair, r) : null,
    });
    left = left.slice(cards.length);
  });
  return { level, full, steps, ...DECKS[level - 1] };
}
/** act: 'buy', 'sell', 'pass', a number (your price), or null (the clock ran out). Coins are luck, the score is not. */
export function settle(step, act) {
  const { kind, fair, result, price, mode } = step,
    k = COINS[kind];
  if (act === null)
    return { score: 0, right: false, coins: 0, best: mode === 'take' ? bestSide(price, fair) : fair, side: 'pass' };
  if (mode === 'take') {
    const e = sideEdges(price, fair),
      best = bestSide(price, fair),
      miss = e[best] - e[act],
      right = miss <= TOL[kind] / 5 + 1e-9; // a hair of edge is not a mistake
    const coins = act === 'buy' ? result - price.ask : act === 'sell' ? price.bid - result : 0;
    return { score: right ? 1 : clamp(0.5 - miss / (6 * TOL[kind])), right, coins: coins * k, best, side: act };
  }
  const off = act - fair,
    right = Math.abs(off) <= TOL[kind] + 1e-9; // River takes whichever side of your price is good for him
  const side = right ? 'pass' : off > 0 ? 'sold' : 'bought',
    coins = right ? 10 : (off > 0 ? result - act : act - result) * k;
  return { score: right ? 1 : clamp(1 - Math.abs(off) / (4 * TOL[kind])), right, coins, best: fair, side };
}
const num = x => String(Math.round(x * 100) / 100);
export function explainStep(step, act) {
  const { kind, left, fair, shown, price, mode } = step,
    n = left.length,
    sum = left.reduce((s, c) => s + c.v, 0),
    reds = left.filter(c => c.red).length;
  const how =
    kind === 'next'
      ? `${sum} points on ${n} cards: ${sum}/${n} = ${num(fair)}.`
      : kind === 'red'
        ? `${reds} red of ${n} left: ${reds}/${n} = ${num(fair)} in 100.`
        : kind === 'three'
          ? `Average left ${sum}/${n} = ${num(sum / n)}, times 3 = ${num(fair)}.`
          : `The ${shown.v} is known. The other ${n - 1} average ${num((sum - shown.v) / (n - 1))}: ${shown.v} + 2 of those = ${num(fair)}.`;
  if (act === null) return `${how} The clock beat you. Get a rough number out first.`;
  if (mode === 'make') return `${how} You were ${num(Math.abs(act - fair))} ${act >= fair ? 'over' : 'under'}.`;
  const best = bestSide(price, fair);
  return `${how} His price was ${num(price.bid)} / ${num(price.ask)}. ${best === 'buy' ? 'Fair is above both: buy.' : best === 'sell' ? 'Fair is below both: sell.' : 'Fair is between them: pass.'}`;
}

// ============================================================ 3. LIAR'S LOCKER
// Everyone hides dice. A bid { n, face } claims "at least n of ALL the dice show this face". Raise it or call it.
export const LOCKERS = [
  { dice: 3, wild: false },
  { dice: 4, wild: false },
  { dice: 4, wild: true },
  { dice: 5, wild: true },
];
export const SEATS = ['you', 'moe', 'river', 'jack']; // clockwise from you
export const HANDS = 6;
const faces = wild => (wild ? [2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6]); // wild ones count as every face, so nobody bids ones
export const chanceEach = wild => (wild ? 1 / 3 : 1 / 6);
export const tally = dice => {
  const c = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) c[d]++;
  return c;
};
export const has = (c, face, wild) => c[face] + (wild ? c[1] : 0);
/** The smallest number you may bid on this face. Opening bids start at two, or higher with wild ones: two of sixteen wild dice is no claim at all. */
export const opening = (total, wild) => (wild ? Math.round(total / 4) : 2);
export const minBid = (prev, face, total = 0, wild = false) =>
  !prev ? opening(total, wild) : face > prev.face ? prev.n : prev.n + 1;
export const legal = (prev, bid, total, wild) => bid.n >= minBid(prev, bid.face, total, wild) && bid.n <= total;

/** Chances of 0, 1, ... n successes. */
export function binomial(n, p) {
  let d = [1];
  for (let i = 0; i < n; i++) {
    const e = Array(d.length + 1).fill(0);
    d.forEach((x, k) => {
      e[k] += x * (1 - p);
      e[k + 1] += x * p;
    });
    d = e;
  }
  return d;
}
const atLeast = (dist, k) => (k <= 0 ? 1 : dist.slice(k).reduce((s, x) => s + x, 0));
/** Chance a bid is true knowing only your own dice: the other dice are fresh, so a plain binomial. */
export const chanceAlone = (bid, mine, others, wild) =>
  atLeast(binomial(others, chanceEach(wild)), bid.n - has(tally(mine), bid.face, wild));

const topFace = (c, wild) => faces(wild).reduce((b, f) => (c[f] >= c[b] ? f : b), wild ? 2 : 1); // most of; ties go to the higher face
const lowFace = (c, wild) => faces(wild).reduce((b, f) => (c[f] <= c[b] ? f : b), wild ? 2 : 1); // fewest of; ties go higher too
const CALL = { call: true };
const raise = (prev, face, extra, total, wild) => {
  const n = minBid(prev, face, total, wild);
  return n > total ? CALL : { n: Math.min(total, n + extra), face };
};
/**
 * How each regular plays, as [chance, move] pairs. c = the count of each face in his cup.
 *   JACK  never bluffs. The face he names is always the one he has most of. Calls when it would need three more than his own.
 *   MOE   calls once a bid is above his own count plus the average. Small raise = he has a pair of it. Big raise (one more than he needed) = he has nothing, and names a face he is short of.
 *   RIVER two times in three names his best face, one time in three any face at all. Calls once a bid looks worse than 45%.
 */
export const HABITS = {
  jack(c, prev, total, wild) {
    const f = topFace(c, wild),
      own = has(c, f, wild),
      rest = Math.round((total - c.reduce((a, b) => a + b, 0)) * chanceEach(wild));
    if (prev && minBid(prev, f, total, wild) > own + rest + 1) return [[1, CALL]];
    return [[1, raise(prev, f, Math.max(0, own - minBid(prev, f, total, wild)), total, wild)]];
  },
  moe(c, prev, total, wild) {
    // he calls anything above what he can see plus the average for the rest. He sits after you, so a lazy raise gets caught
    const rest = Math.round((total - c.reduce((a, b) => a + b, 0)) * chanceEach(wild));
    if (prev && prev.n > has(c, prev.face, wild) + rest) return [[1, CALL]];
    const f = topFace(c, wild);
    return c[f] >= 2 ? [[1, raise(prev, f, 0, total, wild)]] : [[1, raise(prev, lowFace(c, wild), 1, total, wild)]];
  },
  river(c, prev, total, wild) {
    const own = c.reduce((a, b) => a + b, 0);
    if (prev && atLeast(binomial(total - own, chanceEach(wild)), prev.n - has(c, prev.face, wild)) < 0.45) return [[1, CALL]];
    const all = faces(wild),
      best = topFace(c, wild);
    return [[2 / 3, raise(prev, best, 0, total, wild)], ...all.map(f => [1 / 3 / all.length, raise(prev, f, 0, total, wild)])];
  },
};
export const HABIT_TEXT = {
  jack: 'Jack never bluffs: he names what he has most of.',
  moe: 'Moe: small raise, real pair. Big jump, hot air.',
  river: 'River: his best face two times in three, else noise.',
};
const same = (a, b) => (a.call || b.call ? !!a.call === !!b.call : a.n === b.n && a.face === b.face);
const chanceOfMove = (who, c, prev, total, wild, move) =>
  HABITS[who](c, prev, total, wild).reduce((s, [p, m]) => s + (same(m, move) ? p : 0), 0);

const FACT = [1, 1, 2, 6, 24, 120],
  cups = new Map();
/** Every different cup of n dice as face counts, with how many of the 6^n rolls give it. */
export function allCups(n) {
  if (cups.has(n)) return cups.get(n);
  const out = [],
    go = (f, left, c) => {
      if (f === 6) {
        const all = [...c, left];
        out.push([all, all.slice(1).reduce((w, k) => w / FACT[k], FACT[n])]);
        return;
      }
      for (let k = 0; k <= left; k++) go(f + 1, left - k, [...c, k]);
    };
  go(1, n, [0]);
  cups.set(n, out);
  return out;
}
/** Bayes for one regular: weigh every cup he could have by the chance that he would have made the moves he made with it. */
export function cupsGiven(who, moves, dice, total, wild) {
  const list = allCups(dice).map(([c, w]) => [
    c,
    moves.reduce((k, m) => k && k * chanceOfMove(who, c, m.prev, total, wild, m.move), w),
  ]);
  const sum = list.reduce((s, [, w]) => s + w, 0);
  return list.map(([c, w]) => [c, w / sum]).filter(([, w]) => w > 0);
}
/** Chance a bid is true knowing your dice and everything they have bid. Cups are independent once the bids are known, so counts add up. */
export function chanceRead(bid, mine, history, dice, wild) {
  const total = dice * 4;
  let dist = [1];
  for (const who of SEATS.slice(1)) {
    const own = Array(dice + 1).fill(0);
    for (const [c, w] of cupsGiven(
      who,
      history.filter(m => m.who === who),
      dice,
      total,
      wild,
    ))
      own[has(c, bid.face, wild)] += w;
    const next = Array(dist.length + dice).fill(0);
    dist.forEach((a, i) =>
      own.forEach((b, j) => {
        next[i + j] += a * b;
      }),
    );
    dist = next;
  }
  return atLeast(dist, bid.n - has(tally(mine), bid.face, wild));
}
/** One hand of the game. history: { who, prev, move } for every move so far. */
export function dealHand(level, seed, starter = 0) {
  const { dice, wild } = LOCKERS[level - 1],
    r = rng(seed);
  return {
    dice,
    wild,
    total: dice * 4,
    r,
    cups: SEATS.map(() => Array.from({ length: dice }, () => die(r)).sort()),
    history: [],
    turn: starter,
    prev: null,
    end: null,
  };
}
export function play(h, move) {
  const who = SEATS[h.turn];
  if (h.end || (move.call ? !h.prev : !legal(h.prev, move, h.total, h.wild))) return false;
  h.history.push({ who, prev: h.prev, move });
  if (!move.call) {
    h.prev = move;
    h.bidder = who;
    h.turn = (h.turn + 1) % 4;
    return true;
  }
  const count = h.cups.reduce((s, d) => s + has(tally(d), h.prev.face, h.wild), 0),
    truth = count >= h.prev.n;
  h.end = { caller: who, bidder: h.bidder, bid: h.prev, count, truth, loser: truth ? who : h.bidder };
  return true;
}
export function regularMove(h) {
  let u = h.r();
  const list = HABITS[SEATS[h.turn]](tally(h.cups[h.turn]), h.prev, h.total, h.wild);
  for (const [p, m] of list) if ((u -= p) <= 0) return m;
  return list[list.length - 1][1];
}
/**
 * Judge one of your moves as if whoever is next calls it straight away: a call is worth the chance the bid is false,
 * a bid the chance it is true. Right means within ten points of the best move on the table.
 */
export function judge(h, move) {
  const mine = h.cups[0],
    others = h.total - h.dice,
    before = h.history,
    wild = h.wild;
  const read = b => chanceRead(b, mine, before, h.dice, wild);
  const options = faces(wild)
    .map(face => ({ n: minBid(h.prev, face, h.total, h.wild), face }))
    .filter(b => b.n <= h.total)
    .map(b => ({ move: b, worth: read(b) }));
  if (h.prev) options.push({ move: CALL, worth: 1 - read(h.prev) });
  const best = options.reduce((a, b) => (b.worth > a.worth + 1e-9 ? b : a)),
    worth = move.call ? 1 - read(h.prev) : read(move);
  const about = move.call ? h.prev : move,
    last = before[before.length - 1]?.who;
  return {
    move,
    prev: h.prev,
    prevBy: last,
    worth,
    best,
    alone: chanceAlone(about, mine, others, wild),
    read: read(about),
    own: has(tally(mine), about.face, wild),
    others,
    mine: [...mine],
    // Fair as a question on another night: nothing depends on bids you would have to remember.
    stands: before.length < 2 || (!!best.move.call && chanceAlone(h.prev, mine, others, wild) < 0.4),
    right: worth >= best.worth - 0.1,
    score: clamp(1 - (best.worth - worth) * 1.6),
    wild,
  };
}
const FACES = ['', 'ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];
export const bidText = b => (b.call ? 'LIAR!' : `${b.n} ${FACES[b.face]}`);
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const spoken = b => (b.call ? 'calling liar' : `${WORDS[b.n] || b.n} ${FACES[b.face]}`);
export function explainMove(j) {
  const about = j.move.call ? j.prev : j.move,
    need = about.n - j.own,
    p = v => `${Math.round(v * 100)}%`,
    name = spoken(about);
  const base =
    need <= 0
      ? `${name}: you held enough yourself, so it had to be true.`
      : `${name}: you held ${WORDS[j.own]}, so it needs ${need} of the ${j.others} hidden dice, at 1 in ${j.wild ? 3 : 6} each. Dice alone: ${p(j.alone)} true.`;
  const read = j.prevBy && need > 0 ? ` After the bids you heard: ${p(j.read)}.` : '';
  const verdict = j.right ? ' Good move.' : ` Better: ${spoken(j.best.move)}, ${p(j.best.worth)} to win${j.best.move.call ? '' : ' if the next one calls it'}.`;
  const s = base + read + verdict;
  return s[0].toUpperCase() + s.slice(1);
}

// ============================================================ FOR THE FILM ROOM
// A reel is watched on another night, so each question has to hold everything you need to answer it. At most 90 letters.
const sentences = s => s.toLowerCase().replace(/(^|\. )([a-z])/g, (_, a, b) => a + b.toUpperCase());
export const filmBet = bet => `${sentences(bet.text)}. Pays ${oddsText(bet.odds).toLowerCase()}. Best % to stake, for growth?`;
export function filmStep({ kind, left, shown, price }) {
  const n = left.length,
    sum = left.reduce((s, c) => s + c.v, 0),
    reds = left.filter(c => c.red).length;
  const deck = kind === 'red' ? `${n} cards left, ${reds} red.` : `${n} cards left, ${sum} points in all.`;
  const what = {
    next: 'Next card',
    red: 'Red pays 100',
    three: 'Three drawn',
    peek: `Three drawn, one is a ${shown?.v}`,
  }[kind];
  return price ? `${deck} ${what}: he pays ${num(price.bid)}, sells at ${num(price.ask)}. You?` : `${deck} ${what}: fair price?`;
}
/** null when the answer hung on bids from earlier in the hand. */
export const filmMove = j =>
  j.stands &&
  `You hold ${j.mine.join(' ')}. ${j.others} dice hidden${j.wild ? ', ones wild' : ''}. ` +
  (j.prev ? `${j.prevBy[0].toUpperCase() + j.prevBy.slice(1)} bids ${bidText(j.prev)}. Best move?` : 'You open. Best bid?');
