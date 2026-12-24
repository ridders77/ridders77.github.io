// THE CRASH ROOM, fourth day: 6 MAY 2010, the Flash Crash. Rules, sums and words; crash10.js draws them.
// You are a market maker in the S&P 500 future: you always show a price to buy at and a price to sell at. As the order book empties you choose the
// GAP between the two, the SIZE you show, and whether to show anything at all. The real facts, with their sources, are in FLASH-FACTS.md.
// The marks only ask what you could know at that moment: the move just now, and whether your two screens agree. The money is kept apart.
import { random, shuffle } from './crash-rules.js';
export { random, shuffle };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mean = a => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);

// ---------- the desk's numbers
export const POINT = 50;                              // dollars: one contract, one point (real)
export const GAPS = [1, 2, 4, 8, 16, 32], SIZES = [200, 100, 50, 25, 12, 6]; // two dials. One step wider goes with one step smaller
export const RISK = 10000;                            // Vega's rule: the move you just saw, against your whole size, may cost this much
export const CUT = 40000;                             // lose this in one stretch and the desk's own switch turns you off
export const FARTHEST = 3;                            // a gap over 3 times the move is a price nobody takes
export const DT = .1, WINDOW = 1.2, GRACE = { dial: 1.1, blind: 1.2, back: 1.7 }; // seconds of play. A slow finger is not a wrong idea

/** The most contracts you may show when the price has just moved m points: size x m x $50 may not pass $10,000. */
export const most = m => RISK / (POINT * m);
export const gapOk = (gap, m) => gap >= m - 1e-9 && gap <= FARTHEST * m + 1e-9;
export const sizeOk = (size, m) => size <= most(m) + 1e-9 && size >= most(m) / 3 - 1e-9;
/** The dials that fit a move of m: the narrowest gap that covers it, and the biggest size that passes. */
export const best = m => ({ g: Math.max(0, GAPS.findIndex(g => g >= m - 1e-9) < 0 ? GAPS.length - 1 : GAPS.findIndex(g => g >= m - 1e-9)), s: SIZES.findIndex(s => s <= most(m) + 1e-9) < 0 ? SIZES.length - 1 : SIZES.findIndex(s => s <= most(m) + 1e-9) });

// ---------- the afternoon: six stretches. Levels are worked back from the official percentages; 1056 is in the report; 1104 is made up.
// wild = [seconds of play, size of the made-up wiggle in points]. blind = when the two screens disagree (made up)
export const RUNS = [
  { id: 'start', at: '2:32 PM', till: '2:41', a: 1113, b: 1112, T: 8, sell: .5, wild: [[0, 1], [8, 1.4]], blind: [] },
  { id: 'fall', at: '2:41 PM', till: '2:44', a: 1112, b: 1078, T: 11, sell: .72, wild: [[0, 1], [4, 1.5], [7, 4], [11, 5]], bend: 1.7, blind: [] },
  { id: 'screens', at: '2:44 PM', till: '2:45:13', a: 1078, b: 1074, T: 12, sell: .6, wild: [[0, 5], [12, 4]], blind: [[3.5, 8]] },
  { id: 'hole', at: '2:45:13 PM', till: '2:45:28', a: 1074, b: 1056, T: 12, sell: .85, wild: [[0, 4], [5, 9], [12, 14]], bend: 1.3, blind: [[8.5, 12]] },
  { id: 'after', at: '2:45:33 PM', till: '2:51', a: 1056, b: 1104, T: 12, sell: .38, wild: [[0, 7], [6, 3], [12, 1.5]], blind: [] },
  { id: 'back', at: '2:51 PM', till: '3:08', a: 1104, b: 1124, T: 10, sell: .45, wild: [[0, 1.5], [10, .8]], blind: [] },
];
export const LAST = RUNS.length, FREEZE = 4;          // the five-second stop comes before stretch 4
const along = (pts, t) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, u] = pts[i - 1], [b, v] = pts[i]; return u + (v - u) * (t - a) / (b - a); } return pts.at(-1)[1]; };
/** The prices of one stretch, every tenth of a second: from a to b, with a zigzag of the given size on top. The ends are exact. */
export function pathOf(R, seed) {
  const r = random(seed), n = Math.round(R.T / DT), step = 4, P = []; let sign = r() < .5 ? 1 : -1; const nodes = Array.from({ length: Math.ceil(n / step) + 1 }, (_, k) => { sign = -sign; const t = Math.min(R.T, k * step * DT); return k === 0 || k * step >= n ? 0 : sign * along(R.wild, t) / 2 * (.75 + r() * .25); });
  for (let j = 0; j <= n; j++) { const k = Math.min(nodes.length - 2, Math.floor(j / step)), f = (j - k * step) / step, u = j / n; P.push(R.a + (R.b - R.a) * Math.pow(u, R.bend || 1) + nodes[k] + (nodes[k + 1] - nodes[k]) * clamp(f)); } P[n] = R.b; return P;
}
/** The move just now: highest less lowest over the last 1.2 seconds of play, up to the next half point. Before that, the last one you saw still counts. */
export function moveAt(P, j, before = 1.5) { const w = Math.round(WINDOW / DT), q = P.slice(Math.max(0, j - w), j + 1), raw = Math.max(...q) - Math.min(...q); return Math.max(1, Math.ceil((j < w ? Math.max(raw, before) : raw) * 2 - 1e-6) / 2); }
export const blindAt = (R, t) => R.blind.some(([a, b]) => t >= a - 1e-9 && t < b - 1e-9);

/** An afternoon that never was: the same kinds of stretch in another order, and the screens fail somewhere else. */
export function invented(seed) {
  const r = random(seed + 5), kinds = [[RUNS[0], ...shuffle(RUNS.slice(1), seed + 9)]].flat(), hit = shuffle([1, 2, 3, 4, 5], seed + 3).slice(0, 2); let p = 900 + Math.round(r() * 40) * 5;
  return kinds.map((k, i) => { const a = p, b = Math.round((p + (k.b - k.a) * (r() < .5 ? 1 : -1) * (.8 + r() * .4)) * 4) / 4; p = b; const s = 2.5 + r() * (k.T - 8.5); return { ...k, a, b, sell: b < a ? .72 : .4, at: `${2 + i % 2}:${10 + i * 7} PM`, blind: hit.includes(i) ? [[s, s + 4]] : [] }; });
}

// ---------- the desk
/** One afternoon. turn(+1) widens, grow(-1) shows less, toggle() pulls out or comes back; start() and tick() run a stretch. */
export function createDesk({ seed = 2010, runs = RUNS, kept = null } = {}) {
  const D = { runs, i: 0, g: 1, s: 1, out: false, log: [], live: null, moved: 0, before: 1.5, ...(kept || {}) };
  D.gap = () => GAPS[D.g]; D.size = () => SIZES[D.s]; D.over = () => D.i >= runs.length;
  D.turn = d => { const v = clamp(D.g + d, 0, GAPS.length - 1); if (v === D.g) return false; D.g = v; D.moved++; return true; };
  D.grow = d => { const v = clamp(D.s - d, 0, SIZES.length - 1); if (v === D.s) return false; D.s = v; D.moved++; return true; };
  D.toggle = () => { if (D.live?.cut) return false; D.out = !D.out; D.moved++; if (D.live) (D.out ? D.live.outs : D.live.ins).push(D.live.t); return true; };
  D.keep = () => ({ i: D.i, g: D.g, s: D.s, out: D.out, log: D.log, moved: D.moved, before: D.before });
  D.start = () => { const R = runs[D.i], P = pathOf(R, seed * 31 + D.i * 7 + 1), L = { R, P, j: 0, t: 0, n: P.length - 1, price: P[0], move: moveAt(P, 0, D.before), blind: false, inv: 0, cash: 0, pnl: 0, low: 0, cut: false, r: random(seed * 17 + D.i * 101 + 3), outs: [], ins: [], fills: 0, last: null, c: { see: 0, gap: 0, size: 0, there: 0, blind: 0, away: 0, tight: 0, wide: 0, big: 0, small: 0, left: 0, stayed: 0 }, bad: { gap: 0, size: 0, out: 0, blind: 0 }, pts: [] }; D.live = L; return L; };
  /** A tenth of a second. First the marks, by what is on the screen now; then the trades. */
  D.tick = () => {
    const L = D.live, { R, c, bad } = L, m = L.move, gap = D.gap(), size = D.size(), on = !D.out && !L.cut; if (L.done) return L;
    if (L.blind) { c.blind++; bad.gap = bad.size = bad.out = 0; bad.blind = on ? bad.blind + DT : 0; if (L.cut) void 0; /* the switch did that, not you */ else if (bad.blind <= GRACE.blind) c.away++; else c.stayed++; }
    else { bad.blind = 0; if (!on) { bad.out += DT; bad.gap = bad.size = 0; if (bad.out > GRACE.back + 1e-9) { c.see++; c.left++; } } else { bad.out = 0; c.see++; c.there++; const G = gapOk(gap, m), S = sizeOk(size, m); bad.gap = G ? 0 : bad.gap + DT; bad.size = S ? 0 : bad.size + DT; if (bad.gap <= GRACE.dial + 1e-9) c.gap++; else c[gap < m ? 'tight' : 'wide']++; if (bad.size <= GRACE.dial + 1e-9) c.size++; else c[size > most(m) ? 'big' : 'small']++; } }
    L.last = null; const S0 = L.price; // the trades: made up. Too narrow, or on a wrong screen, and only people who know better come
    if (on) { const u = L.r(), soon = L.P[Math.min(L.n, L.j + 5)] - S0, knows = L.blind || gap < m, p = knows ? .6 : gap > FARTHEST * m ? 0 : gap > 2 * m ? .25 : .5; if (u < p) { const sold = knows ? soon < 0 : L.r() < R.sell, q = size * (knows ? .5 : .2), at = S0 + (sold ? -gap / 2 : gap / 2) + (L.blind ? (sold ? 4 : -4) : 0); if (Math.abs(L.inv + (sold ? q : -q)) <= size * 2) { L.inv += sold ? q : -q; L.cash += (sold ? -1 : 1) * q * at * POINT; L.fills++; L.last = sold ? 'buy' : 'sell'; } } }
    const pass = L.inv * .075; L.inv -= pass; L.cash += pass * S0 * POINT - Math.abs(pass) * .125 * POINT; // you pass on a little all the time
    L.j++; L.t = L.j * DT; L.price = L.P[L.j]; if (L.j % 3 === 0) L.move = moveAt(L.P, L.j, D.before); L.blind = blindAt(R, L.t); L.pnl = L.cash + L.inv * L.price * POINT; L.low = Math.min(L.low, L.pnl); if (!L.cut && L.pnl <= -CUT) { L.cut = true; L.cutAt = L.t; L.cash = L.pnl; L.inv = 0; }
    L.pts.push([L.t, L.price, on ? gap : 0, L.blind ? 1 : 0, m]); if (L.j >= L.n) { L.done = true; const e = { i: D.i, pnl: Math.round(L.pnl), cut: L.cut, c, a: R.a, b: R.b, wild: Math.max(...L.pts.map(p => p[4])), line: L.pts.filter((_, k) => k % 3 === 0).map(p => [+p[1].toFixed(2), p[2], p[3]]) }; D.log.push(e); D.before = Math.min(20, L.move); D.i++; D.e = e; } return L; };
  /** What the second screen says. While they disagree it is stuck in the past. */
  D.other = () => (D.live?.blind ? Math.round((D.live.price + 6 + D.live.move * .6) * 4) / 4 : D.live ? D.live.price : runs[Math.min(D.i, runs.length - 1)].a);
  return D;
}
/** Play a whole afternoon with a rule: who(D, L, t) is asked every tenth of a second. For the tests. */
export function robot(who, opt = {}) { const D = createDesk(opt); while (!D.over()) { who(D, null); const L = D.start(); while (!L.done) { who(D, L); D.tick(); } } return D; }

// ---------- marks. The first stretch is for trying out
/** GAP 28%, SIZE 28%, OUT WHEN BLIND 20%, THERE WHEN YOU COULD BE 12%, SUMS 12%. One of the first four under half: 61% at most. Never touching a thing, or switched off twice: 44%. */
export function result(D, sums = [], first = true) {
  const all = D.log.filter(e => !first || e.i > 0), sum = k => all.reduce((s, e) => s + e.c[k], 0), see = Math.max(1, sum('see')), gap = sum('gap') / see, size = sum('size') / see, there = sum('there') / see, blind = sum('blind') ? sum('away') / sum('blind') : 1, ok = mean(sums.map(Number)), cuts = D.log.filter(e => e.cut).length;
  let craft = gap * .28 + size * .28 + blind * .2 + there * .12 + ok * .12; const held = Math.min(gap, size, blind, there) < .5, stuck = D.moved < 3; if (held) craft = Math.min(craft, .61); if (stuck || cuts > 1) craft = Math.min(craft, .44);
  return { craft, grade: craft >= .94 ? 'A' : craft >= .78 ? 'B' : craft >= .62 ? 'C' : craft >= .45 ? 'D' : 'E', gap, size, blind, there, sums: ok, held, stuck, cuts, pnl: D.log.reduce((s, e) => s + e.pnl, 0), tight: sum('tight'), wide: sum('wide'), big: sum('big'), small: sum('small'), left: sum('left') };
}
export const pay = r => ({ xp: Math.round(40 + 60 * clamp((r.craft - .3) / .6, 0, 1)), won: r.craft >= .62, skill: { market: r.craft, bets: r.size, mental: r.sums }, best: { crash10: Math.round(r.craft * 100) } });
/** What Vega says about one stretch: the worst thing first, two at most. */
export function whyNot(e) {
  const c = e.c, w = [], sec = v => v * DT; if (e.cut) w.push([99, `You lost ${money(CUT)}. The desk's switch turned you off.`]);
  if (sec(c.stayed) > .4) w.push([sec(c.stayed) + 3, 'Your two screens disagreed and you went on quoting. You were guessing, and others were not.']);
  if (!e.cut && sec(c.left) > .8) w.push([sec(c.left), 'You stood aside while both screens agreed. Wide and small is still a price. Gone is not.']);
  if (sec(c.tight) > .5) w.push([sec(c.tight), 'Gap narrower than the move: faster people sell to you, then it falls.']); if (sec(c.wide) > .5) w.push([sec(c.wide), 'Your gap was over three times the move. Nobody trades there. That is hiding.']);
  if (sec(c.big) > .5) w.push([sec(c.big), 'Too big: a move like the last one would cost more than $10,000.']); if (sec(c.small) > .5) w.push([sec(c.small), 'Too small. Under a third of what is safe helps nobody, you included.']);
  return w.sort((a, b) => b[0] - a[0]).slice(0, 2).map(a => a[1]);
}

// ---------- part 1: one sale walks down an empty book
export const BOOK = [[40, 100], [39, 100], [35, 100], [20, 100], [.01, 100]]; // price, shares wanted. An invented share
export const walk = n => BOOK.slice(0, n).reduce((s, [p, q]) => s + p * q, 0) / Math.max(1, BOOK.slice(0, n).reduce((s, b) => s + b[1], 0));
// ---------- part 3: which trades are cancelled? More than 60% from the price at 2:40
export const FAR = .6;
export const cancelled = (from, at) => Math.abs(at / from - 1) > FAR + 1e-12;
export const TRADES = [[40, .01], [40, 20], [50, 21], [50, 19], [30, 100000]];
// ---------- if everyone did it: points = contracts sold / contracts waiting at each point
export const MAKERS = 10, EACH = 20, SELL = 1000;
export const fallWith = stay => (stay ? SELL / (stay * EACH) : null);

// ---------- sums
const near = (id, head, q, unit, v, e, shown, why) => ({ id, head, q, unit, answer: v, lo: v - e, hi: v + e, shown, why });
export function sumFor(id, seed = 0) {
  const r = random(seed + 41), one = a => a[Math.floor(r() * a.length)];
  if (id === 'walk') return near('walk', 'WHAT DID YOU GET?', 'You sold 100 shares at each price: $40, $39, $35, $20 and $0.01. What did you get for a share, on average? (To the nearest dollar will do.)', '$', walk(5), .85, '26.80', '40 + 39 + 35 + 20 + 0.01 = 134.01. Divide by 5: 26.80. The last price you saw said 40.');
  if (id === 'risk') { const s = seed ? one([50, 25, 200]) : 100, m = seed ? one([4, 3, 6]) : 2, v = s * m * POINT; return near('risk', 'WHAT A MOVE COSTS', `You bought ${s} contracts. One point is $50 a contract. The price falls ${m} points. How many dollars do you lose?`, '$', v, .5, v.toLocaleString('en-GB'), `${s} x ${m} x 50 = ${v.toLocaleString('en-GB')}. Two numbers make the loss: how far, and how many. When one doubles, halve the other.`); }
  if (id === 'pass') { const a = seed ? one([12000, 30000, 18000]) : 27000, b = seed ? one([100, 300, 600]) : 200, v = a / b; return near('pass', 'BUSY, OR DEEP?', `In 14 seconds the fast traders traded ${a.toLocaleString('en-GB')} contracts. At the end they had bought ${b} more than they sold. How many trades for each one they kept?`, 'TRADES', v, v * .04, String(Math.round(v)), `${a.toLocaleString('en-GB')} / ${b} = ${Math.round(v)}. They passed the same ones round and round, like a hot potato. Lots of trading. Almost no buying.`); }
  const a = seed ? one([1000, 1200, 900]) : 1074, b = seed ? a - one([15, 24, 30]) : 1056, v = (a - b) / a * 100; return near('drop', 'HOW FAR WAS THAT?', `From ${a} to ${b}. By how many % did it fall? (One decimal.)`, '%', v, .12, v.toFixed(1), `${a} - ${b} = ${a - b}. ${a - b} / ${a} = ${v.toFixed(1)}%.${seed ? '' : ' In fifteen seconds. On a quiet day the whole market may not move that far.'}`);
}
export const right = (s, v) => Number.isFinite(v) && v >= s.lo - 1e-9 && v <= s.hi + 1e-9;

// ---------- words
export const INTRO = [
  '2010. No more shouting down here: they shut the floor and filled it with machines. I had a small desk in the corner, and a cold neck.',
  'We were market makers. All day we show two prices: we buy a bit lower, we sell a bit higher. The gap between them is our pay.',
  'All those waiting prices together are called the order book. Look at the shaft: every plank is people who want to buy at that price.',
  'First, one small sale in an empty book. It is an invented share. Just press the button.',
];
export const WALKED = ['You said "sell now, at any price". So the machine took any price. At the bottom was a price nobody meant: one cent.', 'If you say "not under $39" instead, you sell 200, and you wait with the rest. Remember both when you see a big seller today.'];
export const SAY = {
  start: ['Thursday 6 May 2010. People are nervous about Greece, and the market is already down. You trade the S&P 500 future: 1 point is $50.', 'Two dials. Your GAP must cover the move you just saw. Your SIZE must be small enough that this move costs under $10,000.', 'So when the move doubles: double the gap, halve the size. LEFT RIGHT is the gap, UP DOWN the size. This first one is for trying out.'],
  fall: ['Now it counts. Watch THE MOVE JUST NOW, and turn the dials while it runs. Do not guess where the price goes. That is not your job.'],
  screens: ['We have two screens, from two lines. If they show different prices, you do not know the price. Then you press SPACE, and you are out.', 'When they agree again, come back. SPACE again, wide and small. A market maker who only works on nice days is a tourist.'],
  hole: ['Look how few planks are left. From now on you say nothing, and I say nothing. You know the two rules.'],
  after: ['Five seconds. Nobody could trade, so everybody had to think. Set your dials before the doors open. Are you in or out?'],
  back: ['See? The planks come back one by one. A calmer price means a narrower gap and a bigger size again. Fear should have an end.'],
};
export const REALLY = { // what the official report says about each stretch: shown afterwards, because nobody knew it then
  start: 'At 2:32 one big seller had started a program: 75,000 contracts, about $4.1 billion. It sold 9% of the last minute\'s trading, at any price.',
  fall: 'Down about 3% in four minutes. Fast traders had bought from the big seller at first. Now they sold too.',
  screens: 'Many firms\' systems paused by themselves. Their main worry: is this price even right?',
  hole: 'Another 1.7% in 15 seconds, to 1056. Under 1,050 contracts were left waiting to buy: about 1% of the morning.',
  after: 'The big seller was still selling until about 2:51, and the price rose all the same. The buyers were back.',
  back: 'By 3:08 it was nearly where it had been before the drop.',
};
export const FROZEN = 'The exchange\'s own machine stopped all trading in the future, for five seconds. It had felt that the next trade would find nobody.';
export const TAIL = ['Meanwhile, upstairs in single shares: some had no real buyers left. Orders fell all the way down to placeholder prices, of one cent.', 'That evening they cancelled the silly trades. The rule: more than 60% away from the price at 2:40. You decide, five times.'];
export const TAILED = 'So at 58% off you keep it, and at 62% it never happened. Any line looks unfair from close up. Better to know it before.';
export const EVERY = 'Each one who left was being careful. Together they were the hole. The pause gave them time to come back.';
export const REAL = ['75,000 contracts, 9% rule', '3%, then 1.7% in 15 seconds', 'The low, 1056', 'Under 1,050 left to buy', 'The five-second stop', '27,000 traded, 200 kept', 'Trades at 1 cent, $100,000', 'The 60% rule'];
export const MADE = ['Vega, the desk, the planks', 'The small moves in between', 'The two screens', 'Who trades with you', 'The $10,000 rule', 'The switch at $40,000', 'The $40 share, the makers', 'The price at 2:51'];
export const SOURCES = ['R  CFTC and SEC staff, Findings Regarding the Market Events of May 6, 2010, 30 September 2010.', 'K  Kirilenko, Kyle, Samadi and Tuzun, The Flash Crash (the rise afterwards, and the 13 minutes).', 'S  SEC press releases of 8 November 2010 (stub quotes) and 1 June 2012 (price bands).', 'J  US Justice Department, 9 November 2016.  Most price levels are worked back from the percentages.'];
export const TELL = [
  { ask: 'WHAT HAPPENED?', tab: ['WHAT', 'HAPPENED'], say: 'On 6 May 2010 the US stock market fell about 5% in a few minutes and came back within about half an hour. For a moment, some shares traded at one cent.', cards: [
    { text: 'About 5% down in minutes, and most of it back within half an hour.', ok: true }, { text: 'A typing mistake: somebody sold billions instead of millions.', why: 'A myth. The official report blames no typing mistake. The big order was meant.' }, { text: 'The market fell 5% and stayed down for months.', why: 'No. By 3:08 the future was nearly back where it had been before the drop.' }] },
  { ask: 'WHAT STARTED IT?', tab: ['WHAT', 'STARTED IT'], say: 'On a nervous day, one large seller used a program that sold 75,000 futures by volume, not by price. More trading made it sell faster. Whether other things helped is still argued about.', cards: [
    { text: 'A big sale that watched volume, not price, on a nervous day.', ok: true }, { text: 'One man in his bedroom did it alone.', why: 'A myth. One trader later pleaded guilty to fake orders that day. How much they mattered is argued about.' }, { text: 'Fast traders all switched off at 2:41.', why: 'No. They traded more than ever: over 27,000 contracts in 14 seconds. They just did not keep any.' }] },
  { ask: 'WHY WAS NOBODY THERE?', tab: ['WHY WAS', 'NOBODY THERE'], say: 'Market makers left or went wide and small, because prices moved too fast and they no longer trusted their data. There was a lot of trading, but almost nobody willing to hold. Volume is not liquidity.', cards: [
    { text: 'Makers did not trust their data, and left. Volume is not liquidity.', ok: true }, { text: 'It cannot be: volume was huge, so there were plenty of buyers.', why: 'A myth. The same contracts went round and round. The report warns about just this.' }, { text: 'Market makers must always quote, so they broke the law.', why: 'No. Many used placeholder prices far away. That was allowed then.' }] },
  { ask: 'WHAT CHANGED AFTERWARDS?', tab: ['WHAT', 'CHANGED'], say: 'A five-second pause in the future let the buyers come back. Trades over 60% away were cancelled. Later, placeholder prices were banned, and single shares got price bands. As a market maker I would go wider and smaller, and stop only when I cannot trust the price.', cards: [
    { text: 'Placeholder prices were banned, and shares got price bands.', ok: true }, { text: 'Computers are no longer allowed to trade.', why: 'No. They do most of the trading. They have more brakes now.' }, { text: 'Every trade of that afternoon was cancelled.', why: 'No. Only trades over 60% away from their 2:40 price. The rest stood.' }] },
];
export const answer = () => TELL.map(t => t.say);
export function money(v) { const a = Math.abs(Math.round(v)); return `${v < -.5 ? '-' : ''}$${a.toLocaleString('en-GB')}`; }
export const pct = v => `${Math.round(v * 100)}%`;
