// THE BASEMENT: the maths. No page code. Two games live here.
//   THE LONG COUNT: one endless row of five-second drills. The night decides the row, so everybody faces the same one.
//   EDGE OR WALK: small games of chance at a price. Each is a tree of chances and choices, and value() works it out exactly.
import { dice } from './goals.js';
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), pick = (r, a) => a[Math.floor(r() * a.length)];
const shuffle = (r, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(r, 0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** A number without a tail of zeros: 4, 4.5, 4.47. */
export const num = (v, d = 2) => String(+(+v).toFixed(d));
const two = (r, make, bad) => { for (let i = 0; i < 400; i++) { const a = make(r), b = make(r); if (!bad(a, b)) return [a, b]; } throw new Error('no fair pair'); };

// ---------- THE LONG COUNT
// ask: what the card says. how: the trick, shown the first time you meet a drill. pad: 'pair' (left or right), 'three' (1 2 3) or 'num'.
// make(r, l) gives { ans, why, q, ...what the picture needs }. l is the level, 0 to 4. ans: 0, 1, 2 for a button, else the number.
/** True if another simple rule fits these four numbers and gives a different fifth: 2, 3, 5, 8 could go on 12 (gaps grow) or 13 (add two). */
export function twoWays([a, b, c, d], next) {
  const other = [], m = (c - b) / (b - a);
  if (c - 2 * b + a === d - 2 * c + b) other.push(3 * d - 3 * c + b);            // the gaps change by the same amount
  if (c === a + b && d === b + c) other.push(c + d);                              // add the last two
  if (d === a + b + c) other.push(b + c + d);                                     // add the last three
  if (Number.isInteger(m) && d - c === m * (c - b)) other.push(d + m * (d - c));  // times m, then add
  return other.some(x => x !== next);
}
export const DRILLS = {
  ev: { skill: 'bets', pad: 'pair', ask: 'WHICH BET IS BETTER?', how: 'Chance times prize. Bigger wins.', gag: 'Both bookies are the same man in a hat.', make(r, l) {
    const gap = [6, 4, 3, 2, 1.5][l];
    const [a, b] = two(r, () => ({ p: int(r, 1, 9) * 10, w: int(r, 2, 9 + l * 3) }), (a, b) => a.p === b.p || a.w === b.w || (a.p > b.p) === (a.w > b.w) || Math.abs(a.p * a.w - b.p * b.w) / 100 < gap / 3);
    const e = x => x.p * x.w / 100;
    return { bets: [a, b], opts: ['LEFT', 'RIGHT'], ans: e(a) > e(b) ? 0 : 1, q: `Better bet: ${a.p}% to win ${a.w}, or ${b.p}% to win ${b.w}?`, right: e(a) > e(b) ? `${a.p}% of ${a.w}` : `${b.p}% of ${b.w}`, why: `Chance times prize: ${num(e(a))} against ${num(e(b))}.` };
  } },
  crossed: { skill: 'market', pad: 'pair', ask: 'FREE MONEY?', how: "Yes if one shop's BID (buys at) beats the other's ASK (sells at).", gag: 'Carry it across the road. Whistle.', make(r, l) {
    const yes = r() < .5, base = int(r, 20, 90), wide = () => int(r, 1, 3 + l), over = int(r, 1, 2); let a, b;
    if (yes) { const ask = base, bid = base + over; a = [ask - wide(), ask]; b = [bid, bid + wide()]; } else { const bid = base, ask = bid + int(r, 1, 2); a = [bid, bid + wide() + 1]; b = [ask - wide() - 1, ask]; }
    const q = r() < .5 ? [a, b] : [b, a], free = q[0][0] > q[1][1] || q[1][0] > q[0][1], hi = Math.max(q[0][0], q[1][0]), lo = Math.min(q[0][1], q[1][1]);
    return { quotes: q, opts: ['YES', 'NO'], ans: free ? 0 : 1, q: `Free money? One shop ${q[0].join(' / ')}, the other ${q[1].join(' / ')}.`, right: free ? 'Yes' : 'No', why: free ? `Buy at ${lo}, sell at ${hi}. That's ${hi - lo} for nothing.` : `Best bid ${hi}, cheapest ask ${lo}. You can only buy above where you sell.` };
  } },
  payoff: { skill: 'options', pad: 'num', ask: 'WHAT DOES IT PAY?', how: 'CALL: price minus strike. PUT: strike minus price. Never below 0.', gag: 'A coupon with ambitions.', make(r, l) {
    const call = r() < .5, K = l < 2 ? int(r, 3, 18) * 5 : int(r, 20, 95), S = Math.max(1, K + int(r, -9 - l * 3, 9 + l * 3) || K + 4), v = Math.max(0, call ? S - K : K - S);
    return { call, K, S, ans: v, q: `A ${K} ${call ? 'call' : 'put'} runs out with the price at ${S}. It pays?`, right: String(v), why: v ? (call ? `Buy at ${K}, worth ${S}: ${v}.` : `Sell at ${K} what costs ${S}: ${v}.`) : `You'd be mad to use it, so you don't. 0.` };
  } },
  term: { skill: 'mental', pad: 'num', ask: 'WHAT COMES NEXT?', how: 'Look at the gaps first. Then at the times.', gag: 'The conga line needs one more.', make(r, l) {
    const kind = pick(r, l < 1 ? ['add', 'mul'] : l < 3 ? ['add', 'mul', 'gap', 'fib'] : ['gap', 'fib', 'mulAdd', 'squares']); let s = [], why; do {
    if (kind === 'add') { const a = int(r, 1, 20), d = int(r, 3, 9 + l * 3); s = [0, 1, 2, 3, 4].map(i => a + d * i); why = `Add ${d} each time.`; }
    if (kind === 'mul') { const a = int(r, 1, 4), d = pick(r, [2, 3]); s = [0, 1, 2, 3, 4].map(i => a * d ** i); why = `Times ${d} each time.`; }
    if (kind === 'gap') { const a = int(r, 1, 9), d = int(r, 1, 4), e = int(r, 1, 3); s = [a]; for (let i = 0; i < 4; i++) s.push(s[i] + d + e * i); why = `The gap grows by ${e} each time. Last gap: ${s[4] - s[3]}.`; }
    if (kind === 'fib') { s = [int(r, 1, 4), int(r, 5, 8)]; while (s.length < 5) s.push(s.at(-1) + s.at(-2)); why = `Add the last two: ${s[2]} + ${s[3]}.`; }
    if (kind === 'mulAdd') { const c = int(r, 1, 3); s = [int(r, 1, 4)]; while (s.length < 5) s.push(s.at(-1) * 2 + c); why = `Double it and add ${c}.`; }
    if (kind === 'squares') { const n = int(r, 2, 8), c = int(r, -1, 2); s = [0, 1, 2, 3, 4].map(i => (n + i) ** 2 + c); why = `Squares${c ? `, ${c > 0 ? 'plus' : 'minus'} ${Math.abs(c)}` : ''}: ${n + 4} x ${n + 4}${c ? ` ${c > 0 ? '+' : '-'} ${Math.abs(c)}` : ''}.`; }
    } while (twoWays(s, s[4]));
    return { rule: kind, terms: s.slice(0, 4), ans: s[4], q: `Next: ${s.slice(0, 4).join(', ')}, ...?`, right: String(s[4]), why };
  } },
  sums: { skill: 'prob', pad: 'pair', ask: 'WHICH TOTAL IS LIKELIER?', how: 'Two dice. Closer to 7 has more ways.', gag: 'Seven is the popular kid.', make(r, l) {
    const ways = s => 6 - Math.abs(7 - s), [a, b] = two(r, () => int(r, 2, 12), (a, b) => ways(a) === ways(b) || (l < 2 && Math.abs(ways(a) - ways(b)) < 2) || (l > 2 && Math.abs(ways(a) - ways(b)) > 2));
    return { sums: [a, b], opts: ['LEFT', 'RIGHT'], ans: ways(a) > ways(b) ? 0 : 1, q: `Two dice. Likelier total: ${a} or ${b}?`, right: String(ways(a) > ways(b) ? a : b), why: `${a} has ${ways(a)} of 36 ways, ${b} has ${ways(b)}. Closer to 7 wins.` };
  } },
  hidden: { skill: 'market', pad: 'num', ask: 'FAIR TOTAL?', how: 'Add what you see. Each hidden die is worth 3.5.', gag: 'The cup is not hiding a sandwich. Checked.', make(r, l) {
    const n = int(r, 1, 2 + (l > 1)), h = int(r, 1, l < 1 ? 1 : l < 3 ? 2 : 3), show = Array.from({ length: n }, () => int(r, 1, 6)), sum = show.reduce((a, b) => a + b, 0);
    return { show, h, ans: sum + 3.5 * h, q: `Dice show ${show.join(', ')}. ${h} more hidden. Fair total?`, right: num(sum + 3.5 * h), why: `${sum} showing, plus ${h} x 3.5 = ${num(3.5 * h)} for what's hidden.` };
  } },
  hedge: { skill: 'options', pad: 'three', ask: 'BEST HEDGE?', how: 'Options x delta = the shares you secretly hold. Trade the opposite.', gag: 'The seesaw is load-bearing.', make(r, l) {
    const call = l < 1 || r() < .6, n = pick(r, [10, 20, 50, 100, 200]), d = int(r, 2, 8) * 10, v = n * d / 100, other = n - v === v ? v / 2 : n - v;
    const good = `${call ? 'SELL' : 'BUY'} ${v}`, opts = shuffle(r, [good, `${call ? 'BUY' : 'SELL'} ${v}`, `${call ? 'SELL' : 'BUY'} ${other}`]), sign = call ? '' : '-';
    return { call, n, d, opts, ans: opts.indexOf(good), q: `You own ${n} ${call ? 'calls' : 'puts'} on one share each, delta ${sign}0.${d / 10}. Hedge in shares?`, right: good.toLowerCase(), why: `${n} x ${sign}0.${d / 10} = ${sign}${v}. It moves like ${call ? 'owning' : 'being short'} ${v} shares, so ${good.toLowerCase()}.` };
  } },
  fraction: { skill: 'mental', pad: 'pair', ask: 'WHICH IS BIGGER?', how: 'Cross multiply: left top x right bottom.', gag: 'Same pizza. Different friends.', make(r, l) {
    const top = [7, 9, 12, 15, 19][l], [a, b] = two(r, () => { const d = int(r, 3, top); return [int(r, 1, d - 1), d]; }, (a, b) => { const g = Math.abs(a[0] / a[1] - b[0] / b[1]); return a[1] === b[1] || a[0] === b[0] || g < [.12, .07, .04, .025, .015][l] || g > .3; });
    const x = a[0] * b[1], y = b[0] * a[1];
    return { fr: [a, b], opts: ['LEFT', 'RIGHT'], ans: x > y ? 0 : 1, q: `Bigger: ${a.join('/')} or ${b.join('/')}?`, right: (x > y ? a : b).join('/'), why: `Cross multiply: ${a[0]} x ${b[1]} = ${x}, ${b[0]} x ${a[1]} = ${y}.` };
  } },
  sharpe: { skill: 'stats', pad: 'pair', ask: 'WHO EARNS MORE PER WOBBLE?', how: 'Profit divided by wobble. Wobble = how much it swings.', gag: 'One rides a unicycle for a reason.', make(r, l) {
    const [a, b] = two(r, () => ({ m: int(r, 2, 12 + l * 2), s: int(r, 2, 12) }), (a, b) => { const x = a.m / a.s, y = b.m / b.s, q = Math.max(x, y) / Math.min(x, y); return a.m === b.m || a.s === b.s || (a.m > b.m) !== (a.s > b.s) || q < [1.6, 1.4, 1.3, 1.2, 1.15][l] || Math.max(x, y) > 4; });
    const x = a.m / a.s, y = b.m / b.s, best = x > y ? a : b;
    return { funds: [a, b], opts: ['LEFT', 'RIGHT'], ans: x > y ? 0 : 1, q: `More per wobble: makes ${a.m}, swings ${a.s}, or makes ${b.m}, swings ${b.s}?`, right: `${best.m} on ${best.s}`, why: `${a.m}/${a.s} = ${num(x)}, ${b.m}/${b.s} = ${num(y)}. That ratio is the Sharpe idea.` };
  } },
  linked: { skill: 'prob', pad: 'pair', ask: 'DOES ONE TELL YOU ABOUT THE OTHER?', how: 'One die. Independent if chance of both = chance A x chance B.', gag: "They say they're just friends.", make(r) {
    const want = r() < .5, A = [['even', [2, 4, 6]], ['odd', [1, 3, 5]], ['3 or 6', [3, 6]], ['1 or 6', [1, 6]], ['prime', [2, 3, 5]]], B = [];
    for (let n = 2; n <= 5; n++) B.push([`${n} or more`, [1, 2, 3, 4, 5, 6].filter(v => v >= n)], [`${n} or less`, [1, 2, 3, 4, 5, 6].filter(v => v <= n)]);
    const all = A.flatMap(a => B.map(b => { const n = a[1].filter(v => b[1].includes(v)).length; return { a, b, n, free: n * 6 === a[1].length * b[1].length }; })).filter(x => x.free === want);
    const e = pick(r, all), [na, nb] = [e.a[1].length, e.b[1].length];
    return { A: e.a, B: e.b, opts: ['LINKED', 'NOT LINKED'], ans: e.free ? 1 : 0, q: `One die. "${e.a[0]}" and "${e.b[0]}": linked or not?`, right: e.free ? 'Not linked (independent)' : 'Linked', why: `If ${e.b[0]}, then ${e.a[0]} is ${e.n}/${nb}. Before, it was ${na}/6. ${e.free ? 'Same: no link.' : 'It moved: linked.'}` };
  } },
  hitit: { skill: 'market', pad: 'three', ask: 'BUY, SELL OR LEAVE IT?', how: "Buy if his ASK is under fair. Sell if his BID is over fair.", gag: 'The parrot also makes markets.', make(r, l) {
    const w = int(r, 2, 4 + l), fair = int(r, 20, 90) + (l > 1 && r() < .5 ? .5 : 0), k = int(r, 0, 2), off = int(r, 1, l > 1 ? 1 : 3) - (fair % 1 ? .5 : 0);
    const bid = k === 0 ? fair - off - w : k === 1 ? fair + off : Math.floor(fair) - int(r, 1, Math.max(1, w - 1)), ask = k === 2 ? Math.ceil(fair) + int(r, 1, 2) : bid + w;
    return { fair, bid, sells: ask, opts: ['BUY', 'SELL', 'LEAVE IT'], ans: k, q: `You think ${num(fair)}. He quotes ${bid} / ${ask}. Buy, sell or leave it?`, right: ['Buy', 'Sell', 'Leave it'][k], why: [`He sells at ${ask}, it's worth ${num(fair)}. You make ${num(fair - ask)}.`, `He pays ${bid}, it's worth ${num(fair)}. You make ${num(bid - fair)}.`, `Fair is inside his prices, so both sides lose you money.`][k] };
  } },
  back: { skill: 'mental', pad: 'num', ask: 'WHAT % GETS YOU BACK?', how: 'Start at 100. Move divided by where you landed.', gag: 'The lift is honest. The stairs lie.', make(r, l) {
    const [move, ans] = pick(r, [[-20, 25], [-50, 100], [25, 20], [100, 50], [-75, 300], ...(l > 0 ? [[-60, 150], [-80, 400], [300, 75], [400, 80], [150, 60]] : [])]);
    return { move, ans, q: `${move < 0 ? 'Down' : 'Up'} ${Math.abs(move)}%. What % ${move < 0 ? 'rise' : 'fall'} gets you back?`, right: `${ans}%`, why: `100 became ${100 + move}. ${Math.abs(move)} out of ${100 + move} is ${ans}%.` };
  } },
  percent: { skill: 'mental', pad: 'num', ask: 'HOW MUCH IS THAT?', how: '10% first, then double or halve. x% of y = y% of x.', gag: 'Service not included.', make(r, l) {
    for (;;) { const p = pick(r, l < 1 ? [10, 20, 25, 50] : l < 3 ? [5, 15, 20, 25, 30, 75] : [4, 12, 15, 35, 45, 60]), n = int(r, 2, 25) * (l < 2 ? 20 : 4), v = p * n / 100; if (Number.isInteger(v) && v < 200) return { p, n, ans: v, q: `${p}% of ${n}?`, right: String(v), why: p % 10 ? `1% is ${num(n / 100)}, times ${p}.` : `10% is ${num(n / 10)}, times ${p / 10}.` }; }
  } },
  kelly: { skill: 'bets', pad: 'num', ask: 'WHAT % OF YOUR POT?', how: 'For fastest growth on double or nothing: win chance minus lose chance.', gag: 'The pig would like a word.', make(r, l) {
    const p = l < 2 ? int(r, 11, 18) * 5 : int(r, 51, 89), lose = 100 - p;
    return { p, ans: p - lose, q: `Win ${p}% of the time, double or nothing. Best % of your pot, for growth?`, right: `${p - lose}%`, why: `${p} minus ${lose} = ${p - lose}. More than that grows slower and scares you more.` };
  } },
  breakeven: { skill: 'bets', pad: 'num', ask: 'WIN HOW OFTEN TO BREAK EVEN?', how: 'What you risk, out of risk plus win.', gag: 'The house always waves.', make(r, l) {
    const [a, b, p] = pick(r, [[1, 1, 50], [3, 1, 75], [1, 3, 25], [1, 4, 20], [4, 1, 80], [2, 3, 40], [3, 2, 60], [9, 1, 90], [1, 9, 10], [7, 3, 70]]), k = l < 1 ? 10 : int(r, 2, 12);
    return { risk: a * k, win: b * k, ans: p, q: `Risk ${a * k} to win ${b * k}. Win what % to break even?`, right: `${p}%`, why: `${a * k} out of ${a * k} + ${b * k} = ${(a + b) * k} is ${p}%.` };
  } },
  heads: { skill: 'prob', pad: 'num', ask: 'HOW MANY WAYS?', how: 'Count the coin rows that fit. At least one = all minus one.', gag: 'One landed on its edge. We do not discuss it.', make(r, l) {
    const n = l < 1 ? int(r, 2, 3) : l < 3 ? int(r, 3, 4) : int(r, 4, 5), least = r() < .4, k = least ? 1 : int(r, 1, n - 1), all = 2 ** n; let c = 1; for (let i = 0; i < k; i++) c = c * (n - i) / (i + 1);
    const v = least ? all - 1 : c;
    return { n, k, least, ans: v, q: `${n} coins, ${all} ways to land. How many have ${least ? 'at least one head' : `exactly ${k} head${k > 1 ? 's' : ''}`}?`, right: String(v), why: least ? `Only all tails fails: ${all} - 1.` : `Choose which ${k} of the ${n} ${k > 1 ? 'are heads' : 'is the head'}: ${v}.` };
  } },
  skew: { skill: 'stats', pad: 'pair', ask: 'WHICH IS BIGGER?', how: 'MEAN: share it out. MEDIAN: the middle one. A giant drags the mean.', gag: 'A billionaire walks into the canteen.', make(r, l) {
    for (;;) { const base = int(r, 3, 9), hi = r() < .5, v = Array.from({ length: 4 }, () => base + int(r, -2, 2)); v.push(hi ? base + int(r, 9 - l, 14 - l) : Math.max(0, base - int(r, 3, 9))); const s = [...v].sort((a, b) => a - b), mean = v.reduce((a, b) => a + b, 0) / 5, med = s[2]; if (Math.abs(mean - med) < .6 || mean > med !== hi || (hi ? s[4] - s[3] : s[1] - s[0]) < 3) continue; // one clear odd one out, on the side it drags to
      return { vals: shuffle(r, v), opts: ['MEAN', 'MEDIAN'], ans: mean > med ? 0 : 1, q: `${s.join(', ')}: bigger mean or bigger median?`, right: mean > med ? 'Mean' : 'Median', why: `Mean ${num(mean, 1)}, median ${med}. The odd one out drags the mean.` }; }
  } },
  fluke: { skill: 'stats', pad: 'pair', ask: 'FISHY, OR JUST LUCK?', how: 'Usual wobble = half the root of the flips. Two wobbles off is fishy.', gag: 'The coin has a lawyer.', make(r) {
    for (;;) { const n = pick(r, [36, 64, 100, 400]), sd = Math.sqrt(n) / 2, off = Math.round(sd * (r() < .5 ? .4 + r() * .9 : 2.6 + r() * 1.2)), z = off / sd; if (!off || (z > 1.6 && z < 2.4)) continue; const h = n / 2 + off * (r() < .5 ? 1 : -1); return { n, h, opts: ['FISHY', 'JUST LUCK'], ans: z > 2 ? 0 : 1, q: `${h} heads in ${n} flips. Fishy, or just luck?`, right: z > 2 ? 'Fishy' : 'Just luck', why: `Usual wobble: half of root ${n} = ${sd}. This is ${off} off, so ${num(z, 1)} wobbles.` }; }
  } },
  dearer: { skill: 'options', pad: 'pair', ask: 'WHICH TICKET COSTS MORE?', how: 'CALL = right to buy, so low strikes cost more. PUT = right to sell: high ones. More time, more cost.', gag: 'One smells of time.', make(r) {
    const call = r() < .5, K = int(r, 4, 15) * 10, days = r() < .35, d = pick(r, [5, 10, 20]), a = { K, T: 30 }, b = days ? { K, T: pick(r, [7, 60, 90]) } : { K: K + d, T: 30 }, flip = r() < .5, t = flip ? [b, a] : [a, b];
    const better = days ? (a.T > b.T ? a : b) : call ? (a.K < b.K ? a : b) : (a.K > b.K ? a : b), name = o => (days ? `${o.T} days` : `${o.K} strike`), w = call ? 'call' : 'put';
    return { call, tickets: t, opts: ['LEFT', 'RIGHT'], ans: t[0] === better ? 0 : 1, q: days ? `Dearer ${K} ${w}: ${t[0].T} days left or ${t[1].T}?` : `Dearer ${w}: strike ${t[0].K} or ${t[1].K}?`, right: name(better), why: days ? 'More time means more chances to come good. (No interest here.)' : call ? `The right to buy at ${better.K} beats the right to buy higher.` : `The right to sell at ${better.K} beats the right to sell lower.` };
  } },
};
export const KINDS = Object.keys(DRILLS), SIX = ['market', 'mental', 'prob', 'options', 'stats', 'bets'];
/** Drill number i of a night (from 0). Each run of 19 has every kind once; the first six are one from each skill. */
export function drillAt(night, i) {
  const lap = Math.floor(i / KINDS.length), r = dice(`long count ${night} ${lap}`);
  const first = shuffle(r, SIX).map(s => pick(r, KINDS.filter(k => DRILLS[k].skill === s))), order = [...first, ...shuffle(r, KINDS.filter(k => !first.includes(k)))];
  const kind = order[i % KINDS.length], level = Math.min(4, Math.floor(i / 7));
  return { kind, level, n: i, ...DRILLS[kind], ...DRILLS[kind].make(dice(`drill ${night} ${i}`), level) };
}
/** Seconds you get. Five to start with (typing gets seven), a little less each time, never under half. */
export const limit = d => +((d.pad === 'num' ? 7 : d.pad === 'three' ? 6 : 5) * Math.max(.5, .975 ** d.n)).toFixed(2);
/** Tonight's four names on the board. They had the same drills as you. */
export function regulars(night) {
  const r = dice('regulars ' + night), low = shuffle(r, ['LENNY', 'MOON MOE', 'CASS', 'JACK']), high = shuffle(r, ['RIVER', 'NANO', 'LEMMA', 'DR. POLLY']);
  return [[low[0], int(r, 3, 5)], [low[1], int(r, 6, 9)], [high[0], int(r, 11, 16)], [high[1], int(r, 18, 27)]].map(([name, score]) => ({ name, score })).sort((a, b) => b.score - a.score);
}

// ---------- EDGE OR WALK. A game is a node: { end: pays } | { outs: [{ p, show, next }] } | { opts: [{ label, next }] }; next() gives the next node.
/** What a node is worth to somebody who always chooses the better branch. */
export function value(node, memo = new Map()) {
  if ('end' in node) return node.end;
  if (node.id != null && memo.has(node.id)) return memo.get(node.id);
  const v = node.outs ? node.outs.reduce((s, o) => s + o.p * value(o.next(), memo), 0) : Math.max(...node.opts.map(o => value(o.next(), memo)));
  if (node.id != null) memo.set(node.id, v);
  return v;
}
/** The same game with every payout changed by f: twice the money, a safety net, a lid. */
export const altered = (node, f) => 'end' in node ? { end: f(node.end) } : node.outs ? { ...node, outs: node.outs.map(o => ({ ...o, next: () => altered(o.next(), f) })) } : { ...node, opts: node.opts.map(o => ({ ...o, next: () => altered(o.next(), f) })) };
const end = v => ({ end: v }), roll = (n, f) => Array.from({ length: n }, (_, i) => ({ p: 1 / n, show: { die: i + 1 }, next: () => f(i + 1) }));
const flip = (p, f) => [{ p, show: { coin: 'H' }, next: () => f(1) }, { p: 1 - p, show: { coin: 'T' }, next: () => f(0) }];
const D6 = [1, 2, 3, 4, 5, 6];
/** Every family: name, rules on one card, the lesson, and the first node. */
export const FAMILIES = {
  one: r => { const k = int(r, 1, 3); return { name: 'ONE DIE', rules: `I roll one die. I pay ${k > 1 ? `${k} times ` : ''}what it shows.`, why: `The average face is 3.5${k > 1 ? `, times ${k}` : ''}.`, root: { outs: roll(6, v => end(v * k)) } }; },
  reroll: r => { const more = int(r, 1, 2), node = (v, left) => left ? { id: `r${v},${left}`, opts: [{ label: `KEEP ${v}`, next: () => end(v) }, { label: 'ROLL AGAIN', next: () => throwIt(left - 1) }] } : end(v), throwIt = left => ({ id: `t${left}`, outs: roll(6, v => node(v, left)) }); return { name: 'SECOND THOUGHTS', rules: `One die. Don't like it? Roll again, ${more > 1 ? 'up to twice' : 'once'}. I pay your last roll.`, why: more > 1 ? 'Last roll is worth 3.5, so keep 4+. With two left that is 4.25, so keep 5+.' : 'A fresh roll is worth 3.5: keep 4, 5, 6 and reroll the rest.', root: throwIt(more) }; },
  highest: r => { const k = int(r, 1, 2); return { name: 'TOP DIE', rules: `I roll two dice. I pay ${k > 1 ? 'twice ' : ''}the higher one.`, why: `Highest of two averages 161/36 = 4.47${k > 1 ? ', doubled' : ''}. 11 ways out of 36 make a six.`, root: { outs: roll(6, a => ({ outs: roll(6, b => end(k * Math.max(a, b))) })) } }; },
  gap: r => { const k = int(r, 2, 4); return { name: 'MIND THE GAP', rules: `Two dice. I pay ${k} times the gap between them.`, why: `The average gap is 70/36 = 1.94, times ${k}. A gap of one is the commonest.`, root: { outs: roll(6, a => ({ outs: roll(6, b => end(k * Math.abs(a - b))) })) } }; },
  coins: r => { const n = int(r, 3, 4), k = int(r, 1, 3), b = int(r, 3, 10), go = (i, h) => i === n ? end(h * k + (h === n ? b : 0)) : { id: `${i},${h}`, outs: flip(.5, x => go(i + 1, h + x)) }; return { name: 'HEADS UP', rules: `${n} coins. ${k} for each head. All heads: ${b} extra.`, why: `${n} x ${k} / 2, plus the bonus ${b} / ${2 ** n}. All heads is 1 way in ${2 ** n}.`, root: go(0, 0) }; },
  streak: r => { const n = int(r, 3, 6), go = i => i === n ? end(2 ** n) : { id: i, outs: flip(.5, x => (x ? go(i + 1) : end(i ? 2 ** i : 0))) }; return { name: 'KEEP FLIPPING', rules: `I flip until tails, ${n} flips at most. 1 head pays 2, then it doubles each head.`, why: `Each run length adds about half a coin, and the last adds a whole one: ${n - 1}/2 + 1.`, root: go(0) }; },
  redblack: r => {
    const R = int(r, 2, 4), B = int(r, 2, 4), k = int(r, 2, 4);
    const go = (a, b, s) => { const draw = { id: `d${a},${b},${s}`, outs: [...(a ? [{ p: a / (a + b), show: { card: 'RED' }, next: () => go(a - 1, b, s + 1) }] : []), ...(b ? [{ p: b / (a + b), show: { card: 'BLACK' }, next: () => go(a, b - 1, s - 1) }] : [])] }; return !a && !b ? end(k * Math.max(0, s)) : { id: `c${a},${b},${s}`, opts: [{ label: `STOP (${k * Math.max(0, s)})`, next: () => end(k * Math.max(0, s)) }, { label: 'DRAW', next: () => draw }] }; };
    return { name: 'RED GOOD, BLACK BAD', rules: `${R} red, ${B} black cards. Red: up ${k}. Black: down ${k}. Stop any time. A minus total pays 0.`, why: 'You can stop while ahead, and a minus pays 0. So it is worth something even with more black.', root: go(R, B, 0) };
  },
  lastcard: r => { const n = int(r, 6, 10), d = int(r, 2, 3), go = left => ({ id: `d${left}`, outs: Array.from({ length: n }, (_, i) => ({ p: 1 / n, show: { card: i + 1 }, next: () => (left ? { id: `k${i},${left}`, opts: [{ label: `KEEP ${i + 1}`, next: () => end(i + 1) }, { label: 'NEW CARD', next: () => go(left - 1) }] } : end(i + 1)) })) }); return { name: 'KEEP OR SWAP', rules: `Cards 1 to ${n}. Draw one. Keep it, or put it back and draw again. ${d} draws at most.`, why: `The last draw is worth ${num((n + 1) / 2)}. Work backwards: only keep what beats the next draw.`, root: go(d - 1) }; },
  greedy: r => { const n = int(r, 3, 4), go = (s, left) => ({ id: `${s},${left}`, outs: roll(6, v => (v === 1 ? end(0) : left ? { id: `k${s + v},${left}`, opts: [{ label: `STOP AT ${s + v}`, next: () => end(s + v) }, { label: 'ROLL', next: () => go(s + v, left - 1) }] } : end(s + v))) }); return { name: 'DO NOT ROLL A ONE', rules: `Roll and add up, ${n} rolls at most. Stop when you like. A 1 wipes it all.`, why: 'Another roll adds 20/6 on average but risks a sixth of your pile. It stops paying at 20.', root: go(0, n - 1) }; },
  cups: r => { const v = shuffle(r, [int(r, 0, 3), int(r, 5, 9), int(r, 12, 20)]), s = [...v].sort((a, b) => a - b); const first = s.map((x, i) => ({ p: 1 / 3, show: { cup: x }, next: () => ({ opts: [{ label: `KEEP ${x}`, next: () => end(x) }, { label: 'SWAP', next: () => ({ outs: s.filter((_, j) => j !== i).map(y => ({ p: 1 / 2, show: { cup: y }, next: () => end(y) })) }) }] }) })); return { name: 'THREE CUPS', rules: `Three cups hide ${s.join(', ')}. Lift one. Keep it, or swap for another cup.`, why: 'After one cup you know the average of the other two. Swap when that beats what you hold.', root: { outs: first } }; },
  even: r => { const k = int(r, 4, 16); return { name: 'EVEN TIMES', rules: `Two dice, multiplied. If the answer is even I pay ${k}.`, why: `It is odd only when both are odd: 1/4. So 3/4 of ${k}.`, root: { outs: roll(6, a => ({ outs: roll(6, b => end(a * b % 2 ? 0 : k)) })) } }; },
  twins: r => { const k = int(r, 9, 27); return { name: 'ANY TWINS', rules: `Three dice. If any two match I pay ${k}.`, why: `No match: 5/6 x 4/6 = 5/9. So a match is 4/9 of the time, times ${k}.`, root: { outs: roll(6, a => ({ outs: roll(6, b => ({ outs: roll(6, c => end(a === b || b === c || a === c ? k : 0)) })) })) } }; },
  sock: r => { const a = int(r, 2, 5), b = int(r, 2, 5), k = int(r, 8, 20), n = a + b, d = (x, y, f) => ({ outs: [...(x ? [{ p: x / (x + y), show: { card: 'RED' }, next: () => f(0, x - 1, y) }] : []), ...(y ? [{ p: y / (x + y), show: { card: 'BLACK' }, next: () => f(1, x, y - 1) }] : [])] }); return { name: 'SOCK DRAWER', rules: `${a} red and ${b} black. Take two without looking. Same colour pays ${k}.`, why: `Second must match what's left: (${a} x ${a - 1} + ${b} x ${b - 1}) / (${n} x ${n - 1}).`, root: d(a, b, (c, x, y) => d(x, y, e => end(c === e ? k : 0))) }; },
  bent: r => { const p = pick(r, [.4, .6, .7]), k = int(r, 8, 20), go = (w, l) => w === 2 ? end(k) : l === 2 ? end(0) : { id: `${w},${l}`, outs: flip(p, x => go(w + x, l + 1 - x)) }; return { name: 'BENT COIN', rules: `This coin lands heads ${p * 100}% of the time. First to two. Heads wins: I pay ${k}.`, why: `Over best of three, a ${p * 100}% coin wins ${num(p * p * (3 - 2 * p) * 100, 1)}%. Longer games help the favourite.`, root: go(0, 0) }; },
  rescue: () => ({ name: 'SAVE ONE', rules: 'Two dice. You may reroll the lower one, once. I pay the total.', why: 'Reroll a 1, 2 or 3: a fresh die is worth 3.5. That lifts the 7 to just over 8.', root: { outs: roll(6, a => ({ outs: roll(6, b => { const lo = Math.min(a, b), hi = Math.max(a, b); return { opts: [{ label: `KEEP ${a + b}`, next: () => end(a + b) }, { label: `REROLL THE ${lo}`, next: () => ({ outs: roll(6, c => end(hi + c)) }) }] }; }) })) } }),
  sixes: r => { const n = int(r, 2, 4), k = int(r, 10, 24), go = i => i === n ? end(0) : { id: i, outs: roll(6, v => (v === 6 ? end(k) : go(i + 1))) }; return { name: 'FIND A SIX', rules: `You get ${n} rolls. Any six and I pay ${k}.`, why: `Missing every time: 5/6 to the power ${n}. One minus that, times ${k}. Not ${n}/6.`, root: go(0) }; },
};
const half = v => Math.round(v * 2) / 2;
/** Offer number i of a run. ask is what he wants for a go, low the least he would take. Good and bad prices are equally likely. */
export function offerAt(seed, i, level = 1) {
  const r = dice(`offers ${seed}`), order = shuffle(r, Object.keys(FAMILIES)), id = order[i % order.length], o = dice(`offer ${seed} ${i}`), g = FAMILIES[id](o), fair = value(g.root);
  const gap = [.4, .32, .25, .18, .13][Math.min(4, Math.max(0, level - 1))], cheap = o() < .5; let ask = half(fair * (1 + (cheap ? -1 : 1) * gap * (.75 + o() * .6)));
  if (cheap && ask > fair - .25) ask = Math.max(.5, half(fair - .5)); if (!cheap && ask < fair + .25) ask = half(fair + .75);
  return { i, id, ...g, fair, ask, low: Math.min(ask, half(fair * (.82 + o() * .16))) };
}
export const TWISTS = ['cash', 'double', 'net', 'lid'];
/**
 * The rule change halfway. now: the node you stand on. Returns what he says, what changes hands, and what each answer is worth from
 * here: yes and no. Taking it is right when yes beats no. A net is really a put option, a lid is a call you have sold.
 */
export function twist(now, r, kind = pick(r, TWISTS)) {
  const v = value(now); if (v < 1) return null;
  const good = r() < .5, bend = 1 + (good ? 1 : -1) * (.15 + r() * .2);
  if (kind === 'cash') { const c = Math.max(.5, half(v * bend)); return check({ kind, say: `Stop there. I'll buy it back off you for ${c}.`, cash: c, node: end(0), yes: c, no: v, why: `From here it was worth ${num(v)}. He offered ${c}.` }); }
  if (kind === 'double') { const c = Math.max(.5, half(v / bend)); return check({ kind, say: `New rule. Pay me ${c} more and I double whatever it pays.`, cash: -c, node: altered(now, x => x * 2), yes: 2 * v - c, no: v, why: `Doubling adds what it is worth now: ${num(v)}. He asked ${c}.` }); }
  const net = kind === 'net', X = Math.max(1, Math.round(v * (net ? 1 : 1.1))), node = altered(now, net ? x => Math.max(x, X) : x => Math.min(x, X)), w = value(node), worth = Math.abs(w - v);
  if (worth < .4) return null;
  const c = Math.max(.5, half(net ? worth / bend : worth * bend));
  return check(net ? { kind, say: `New rule. Pay ${c} and you never get less than ${X}.`, cash: -c, node, yes: w - c, no: v, why: `That safety net is worth ${num(worth)}. He asked ${c}. A net like this is a put option.` }
    : { kind, say: `New rule. I pay you ${c} now, but it never pays more than ${X}.`, cash: c, node, yes: w + c, no: v, why: `The lid costs you ${num(worth)}. He paid ${c}. You sold him a call option.` });
}
const check = t => (Math.abs(t.yes - t.no) < .15 ? null : t); // too close to call: he keeps quiet
/** Was that a good answer? act: 'take', 'walk' or 'name' with a price. edge is what you gained on average, before any luck. */
export function judgeOffer(o, act, price = 0) {
  if (act === 'walk') return { deal: false, edge: 0, good: o.ask > o.fair, best: Math.max(0, o.fair - o.ask) };
  const pay = act === 'take' ? o.ask : Math.min(price, o.ask), deal = act === 'take' || price >= o.low;
  return { deal, pay, edge: deal ? o.fair - pay : 0, good: deal ? pay <= o.fair + 1e-9 : o.ask > o.fair, best: Math.max(0, o.fair - o.ask) };
}
/** One turn of luck: which branch comes up. */
export const chance = (node, x) => { let s = 0; for (const o of node.outs) { s += o.p; if (x < s) return o; } return node.outs.at(-1); };
/** Which choice is worth most, and by how much each falls short. */
export const weigh = node => { const v = node.opts.map(o => value(o.next())), best = Math.max(...v); return { v, best, i: v.indexOf(best) }; };
