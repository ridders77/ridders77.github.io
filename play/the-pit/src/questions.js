// The question bank for The Pit. Pure ES module: no DOM, no network.
//
// make(rng) -> { prompt, answer, tolerance, unit?, choices?, steps, trap? }
//   rng        a function returning a number in [0, 1)
//   answer     a number. A typed answer x is right when |x - answer| <= tolerance
//   choices    when present: strings, and answer is the INDEX (from 0) of the right one
// ask(id, seed) -> the made question plus { id, room, skill, level, seed }
// pick({ skill, level, seed, avoid }) -> same shape, or null if no generator matches

// ---------- random helpers ----------
function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const one = (r, list) => list[Math.floor(r() * list.length)];
function shuffle(r, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- formatting ----------
const n = (x) => String(Number(x.toFixed(4)));
const big = (x) => Math.round(x).toLocaleString('en-GB');
const sum = (list) => list.reduce((a, b) => a + b, 0);
const signed = (x) => (x < 0 ? `- ${n(-x)}` : `+ ${n(x)}`);

// ---------- answer shapes ----------
const exact = (prompt, answer, steps, extra = {}) => ({ prompt, answer, tolerance: 1e-9, steps, ...extra });
const dp = (places, prompt, answer, steps, extra = {}) =>
  ({ prompt, answer, tolerance: 0.5 * 10 ** -places + 1e-9, steps, ...extra });
const within = (pct, prompt, answer, steps, extra = {}) =>
  ({ prompt: `${prompt} Within ${pct}% counts.`, answer, tolerance: Math.abs(answer) * pct / 100, steps, ...extra });
function choose(r, prompt, right, wrong, steps, extra = {}) {
  const choices = shuffle(r, [right, ...wrong]);
  return { prompt, choices, answer: choices.indexOf(right), tolerance: 0, steps, ...extra };
}

export const BANK = [];
function q(id, room, skill, level, make) {
  BANK.push({ id, room, skill, level, make });
}

// =====================================================================
// ARITHMETIC
// =====================================================================
q('ar-lots', 'mats', 'arithmetic', 1, (r) => {
  const lots = int(r, 12, 39), p = int(r, 11, 60) + 0.5;
  return exact(`Floor Jack buys ${lots} shares of GYM at $${n(p)} each. How many dollars does he pay in total?`,
    lots * p,
    [`Split the price: ${lots} x ${n(p - 0.5)} = ${n(lots * (p - 0.5))}`, `Half of ${lots} is ${n(lots / 2)}`, `Total = ${n(lots * p)}`],
    { unit: '$' });
});

q('ar-pnl', 'mats', 'arithmetic', 1, (r) => {
  const size = int(r, 11, 60), buy = int(r, 20, 90), move = int(r, 1, 9) * one(r, [-1, 1]);
  return exact(`Tick buys ${size} shares at $${buy} and later sells them all at $${buy + move}. No fees. What is his profit in dollars? (A loss is negative.)`,
    size * move,
    [`Per share: sell - buy = ${buy + move} - ${buy} = ${move}`, `All shares: ${size} x ${move} = ${size * move}`],
    { unit: '$', trap: move < 0 ? 'He sold below where he bought, so the sign is negative.' : undefined });
});

q('ar-squares', 'mats', 'arithmetic', 2, (r) => {
  const m = one(r, [30, 40, 50, 60, 70, 80, 90, 100]), d = int(r, 2, 9);
  return exact(`Speed drill on the bag. What is ${m - d} x ${m + d}?`, (m - d) * (m + d),
    [`Both sit ${d} from ${m}: difference of two squares`, `${m}^2 - ${d}^2 = ${m * m} - ${d * d}`, `= ${m * m - d * d}`]);
});

q('ar-updown', 'mats', 'arithmetic', 2, (r) => {
  const s = int(r, 2, 20) * 10, up = one(r, [10, 20, 25, 30, 40, 50]), down = one(r, [10, 20, 25, 30, 40, 50]);
  const top = s * (100 + up) / 100, end = top * (100 - down) / 100;
  return dp(2, `Ticker PIT is at $${s}. It rises ${up}%, then falls ${down}% from the new price. What is it now, in dollars to 2 d.p.?`,
    end,
    [`Percentages multiply: ${s} x ${n(1 + up / 100)} = ${n(top)}`, `Then ${n(top)} x ${n(1 - down / 100)} = ${n(end)}`],
    { unit: '$', trap: `Adding ${up}% - ${down}% gives ${n(s * (100 + up - down) / 100)}. The fall is taken from a bigger number.` });
});

q('ar-average', 'mats', 'arithmetic', 3, (r) => {
  const a = int(r, 1, 6) * 10, b = a + int(r, 1, 5) * 10, p = int(r, 90, 110), p2 = p + int(r, 3, 12) * one(r, [-1, 1]);
  const [x, y] = r() < 0.5 ? [a, b] : [b, a];
  const avg = (x * p + y * p2) / (x + y);
  return dp(2, `Max buys ${x} shares at $${p}, then ${y} more at $${p2}. What is his average price per share, in dollars to 2 d.p.?`,
    avg,
    [`Total paid: ${x} x ${p} + ${y} x ${p2} = ${x * p + y * p2}`, `Total shares: ${x + y}`, `Average = ${x * p + y * p2} / ${x + y} = ${avg.toFixed(2)}`],
    { unit: '$', trap: `The plain midpoint ${n((p + p2) / 2)} ignores that the sizes differ.` });
});

q('ar-recover', 'mats', 'arithmetic', 4, (r) => {
  const d = one(r, [10, 15, 20, 25, 30, 35, 40, 45, 55, 60, 65, 70, 75, 80, 85]);
  const need = d / (100 - d) * 100;
  return dp(1, `Moon Moe's account drops ${d}%. What percentage gain on what is left gets him back to where he started? Give it in % to 1 d.p.`,
    need,
    [`$100 becomes $${100 - d}`, `He must make back $${d} from $${100 - d}`, `${d} / ${100 - d} = ${need.toFixed(1)}%`],
    { unit: '%', trap: `Gaining ${d}% is not enough: it is ${d}% of a smaller pot.` });
});

// =====================================================================
// SEQUENCES (the family of rule is always stated, so the next term is unique)
// =====================================================================
q('seq-step', 'mats', 'sequences', 1, (r) => {
  const a = int(r, -10, 30), d = int(r, 3, 12) * one(r, [-1, 1]);
  const t = [0, 1, 2, 3].map((i) => a + i * d);
  return exact(`The tape adds the same number each step: ${t.join(', ')}, ... What comes next?`, a + 4 * d,
    [`Each gap is ${d}`, `${t[3]} ${signed(d)} = ${a + 4 * d}`]);
});

q('seq-gaps', 'mats', 'sequences', 2, (r) => {
  const a = int(r, 1, 20), g = int(r, 1, 6), e = int(r, 1, 5);
  const t = [a];
  for (let i = 0; i < 5; i++) t.push(t[i] + g + i * e);
  return exact(`The gaps grow by the same amount each time: ${t.slice(0, 5).join(', ')}, ... What comes next?`, t[5],
    [`Gaps: ${[0, 1, 2, 3].map((i) => g + i * e).join(', ')}`, `The gaps rise by ${e}, so the next gap is ${g + 4 * e}`, `${t[4]} + ${g + 4 * e} = ${t[5]}`]);
});

q('seq-times', 'mats', 'sequences', 3, (r) => {
  const m = one(r, [2, 3]), c = int(r, -3, 5);
  let x = int(r, 2, 7);
  if (x * (m - 1) + c === 0) x += 1; // otherwise the sequence never moves
  const t = [x];
  for (let i = 0; i < 4; i++) t.push(t[i] * m + c);
  return exact(`Each term is the last one times p, plus q (p and q never change): ${t.slice(0, 4).join(', ')}, ... What comes next?`, t[4],
    [`Gaps: ${t[1] - t[0]}, ${t[2] - t[1]}, ${t[3] - t[2]}: each is ${m} times the last, so p = ${m}`, `q = ${t[1]} - ${m} x ${t[0]} = ${c}`, `Next: ${m} x ${t[3]} ${signed(c)} = ${t[4]}`]);
});

q('seq-fib', 'mats', 'sequences', 4, (r) => {
  const c = int(r, 1, 5) * one(r, [1, 1, -1]);
  const t = [int(r, 3, 9), int(r, 6, 12)];
  while (t.length < 6) t.push(t[t.length - 1] + t[t.length - 2] + c);
  return exact(`From the third term on, each is the two before it added, plus a fixed number c: ${t.slice(0, 5).join(', ')}, ... Next?`, t[5],
    [`c = ${t[2]} - (${t[0]} + ${t[1]}) = ${c}`, `Next = ${t[4]} + ${t[3]} ${signed(c)} = ${t[5]}`]);
});

q('seq-two-back', 'mats', 'sequences', 5, (r) => {
  let a, b, t;
  do {
    a = one(r, [1, 2, 3]);
    b = one(r, [-2, -1, 2, 3]);
    t = [int(r, 1, 4), int(r, 2, 7)];
    while (t.length < 6) t.push(a * t[t.length - 1] + b * t[t.length - 2]);
    // the first two equations must pin p and q down
  } while (t[1] * t[1] === t[0] * t[2] || Math.max(...t.map(Math.abs)) > 1500);
  return exact(`Each term = p x (last) + q x (one before). p, q are fixed whole numbers: ${t.slice(0, 5).join(', ')}, ... Next?`, t[5],
    [`Two equations: ${t[2]} = p x ${t[1]} + q x ${t[0]}, ${t[3]} = p x ${t[2]} + q x ${t[1]}`, `Solving gives p = ${a}, q = ${b}`, `Check: ${a} x ${t[3]} ${signed(b)} x ${t[2]} = ${t[4]}`, `Next: ${a} x ${t[4]} ${signed(b)} x ${t[3]} = ${t[5]}`]);
});

// =====================================================================
// ESTIMATION
// =====================================================================
q('est-product', 'mats', 'estimation', 1, (r) => {
  const a = int(r, 21, 98) * 10 + int(r, 1, 9), b = int(r, 21, 89);
  const ra = Math.round(a / 10) * 10;
  return within(3, `Estimate ${a} x ${b}.`, a * b,
    [`Round one side, keep the other: ${ra} x ${b} = ${ra * b}`, `Correct for it: (${a} - ${ra}) x ${b} = ${(a - ra) * b}`, `Exact: ${a * b}`]);
});

q('est-root', 'mats', 'estimation', 2, (r) => {
  let x;
  do x = int(r, 150, 9000); while (Number.isInteger(Math.sqrt(x)));
  const g = Math.round(Math.sqrt(x));
  return within(1, `Big Lot's mat is a square of area ${x}. Estimate its side, sqrt(${x}).`, Math.sqrt(x),
    [`Nearest square: ${g}^2 = ${g * g}`, `Nudge: ${g} + (${x} - ${g * g}) / (2 x ${g})`, `About ${Math.sqrt(x).toFixed(2)}`]);
});

q('est-compound', 'mats', 'estimation', 3, (r) => {
  const rate = one(r, [3, 4, 6, 8, 9, 12]), double = 72 / rate, times = int(r, 1, rate >= 6 ? 2 : 1);
  const years = Math.round(double * times);
  const v = 1000 * (1 + rate / 100) ** years;
  return within(4, `Nana banks $1000 at ${rate}% a year, compounded yearly, for ${years} years. Estimate the final amount.`, v,
    [`Rule of 72: money doubles in about 72 / ${rate} = ${n(double)} years`, `${years} years is about ${times === 1 ? 'one doubling' : 'two doublings'}`, `About $${1000 * 2 ** times} (exact: ${v.toFixed(0)})`],
    { unit: '$', trap: `Simple interest gives ${1000 + 10 * rate * years}: it forgets interest on interest.` });
});

q('est-dayvol', 'mats', 'estimation', 4, (r) => {
  const v = int(r, 16, 90);
  return within(5, `A ticker's volatility is ${v}% a year. Days are independent, 252 a year. Estimate its daily volatility in %.`, v / Math.sqrt(252),
    [`Variances add, so volatility grows like sqrt(time)`, `Daily = yearly / sqrt(252), and sqrt(252) is about 16`, `${v} / 16 = ${(v / 16).toFixed(2)}%`],
    { unit: '%', trap: `Dividing by 252 gives ${(v / 252).toFixed(2)}, far too small.` });
});

q('est-birthday', 'mats', 'estimation', 5, (r) => {
  const m = int(r, 15, 45);
  let none = 1;
  for (let i = 0; i < m; i++) none *= (365 - i) / 365;
  const pairs = m * (m - 1) / 2;
  return {
    prompt: `${m} people are in the gym. Birthdays are uniform over 365 days, independent. Estimate P(some two share one). Decimal, within 0.03.`,
    answer: 1 - none, tolerance: 0.03,
    steps: [`Count pairs: ${m} x ${m - 1} / 2 = ${pairs}`, `Each pair misses with chance 364/365`, `P(no match) is about exp(-${pairs}/365) = ${Math.exp(-pairs / 365).toFixed(3)}`, `So about ${(1 - Math.exp(-pairs / 365)).toFixed(2)} (exact ${(1 - none).toFixed(3)})`],
    trap: `${m}/365 = ${(m / 365).toFixed(2)} counts people, but it is pairs that can match.`,
  };
});

// =====================================================================
// PROBABILITY
// =====================================================================
q('pr-die', 'mats', 'probability', 1, (r) => {
  const s = one(r, [6, 8, 10, 12, 20]), k = int(r, 2, s - 1);
  return dp(3, `A fair die has faces 1 to ${s}. Roll it once. What is P(you get ${k} or more)? Decimal, to 3 d.p.`, (s - k + 1) / s,
    [`Winning faces: ${k} to ${s}, that is ${s - k + 1} of them`, `${s - k + 1} / ${s} = ${((s - k + 1) / s).toFixed(3)}`],
    { trap: `${k} itself counts, so it is not ${s - k} faces.` });
});

q('pr-coins', 'mats', 'probability', 2, (r) => {
  const m = int(r, 3, 8), k = int(r, 1, m - 1);
  let ways = 1;
  for (let i = 0; i < k; i++) ways = ways * (m - i) / (i + 1);
  return dp(3, `Gary pecks ${m} fair coins into the air. What is P(exactly ${k} land heads)? Decimal, to 3 d.p.`, ways / 2 ** m,
    [`All sequences are equally likely: 2^${m} = ${2 ** m}`, `Ways to choose which ${k} are heads: ${m}C${k} = ${ways}`, `${ways} / ${2 ** m} = ${(ways / 2 ** m).toFixed(3)}`]);
});

q('pr-atleast', 'mats', 'probability', 2, (r) => {
  const p = one(r, [10, 15, 20, 25, 30, 35, 40]), m = int(r, 2, 6);
  const miss = (1 - p / 100) ** m;
  return dp(3, `Each punch lands with probability ${p}%, independently. You throw ${m}. What is P(at least one lands)? Decimal, to 3 d.p.`, 1 - miss,
    [`Easier to find the opposite: all ${m} miss`, `${n(1 - p / 100)}^${m} = ${miss.toFixed(4)}`, `1 - that = ${(1 - miss).toFixed(3)}`],
    { trap: `${m} x ${p}% = ${m * p}% counts rounds with two hits twice.` });
});

q('pr-gloves', 'weights', 'probability', 2, (r) => {
  const a = int(r, 3, 8), b = int(r, 2, 8), t = a + b;
  const p = a / t * (a - 1) / (t - 1);
  return dp(3, `A bin holds ${a} red and ${b} blue gloves. You grab 2 at random, without putting any back. P(both red)? Decimal, to 3 d.p.`, p,
    [`First red: ${a}/${t}`, `Then one red fewer: ${a - 1}/${t - 1}`, `Multiply: ${p.toFixed(3)}`],
    { trap: `(${a}/${t})^2 = ${((a / t) ** 2).toFixed(3)} puts the first glove back.` });
});

q('pr-signal', 'weights', 'probability', 3, (r) => {
  const base = one(r, [5, 10, 20, 25, 30, 40]), hit = one(r, [70, 80, 90]), fake = one(r, [10, 20, 30]);
  const good = base * hit, bad = (100 - base) * fake;
  return dp(3, `${base}% of Lenny's tips are real. His tie turns green for ${hit}% of real tips and ${fake}% of fake ones. It is green. P(real)? Decimal, 3 d.p.`,
    good / (good + bad),
    [`Picture 10000 tips: ${base * 100} real, ${(100 - base) * 100} fake`, `Green and real: ${good}. Green and fake: ${bad}`, `Bayes: ${good} / (${good} + ${bad}) = ${(good / (good + bad)).toFixed(3)}`],
    { trap: `${hit / 100} is P(green | real), the wrong way round.` });
});

q('pr-given', 'weights', 'probability', 3, (r) => {
  const k = int(r, 1, 6), t = int(r, k + 2, k + 6);
  let good = 0;
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if ((a === k || b === k) && a + b >= t) good++;
  return dp(3, `Two fair six-sided dice are rolled. You are told at least one shows ${k}. What is P(their sum is ${t} or more)? Decimal, 3 d.p.`, good / 11,
    [`Of 36 rolls, 11 contain at least one ${k}: the new world`, `Sum of ${t} or more happens in ${good} of those 11`, `${good} / 11 = ${(good / 11).toFixed(3)}`],
    { trap: `"Some die shows ${k}" is not "the first die shows ${k}": there are 11 cases, not 6.` });
});

q('pr-turns', 'weights', 'probability', 4, (r) => {
  const a = one(r, [20, 25, 30, 40, 50]), b = one(r, [20, 25, 30, 40, 50, 60]);
  const p = a / 100, s = b / 100, both = (1 - p) * (1 - s), win = p / (1 - both);
  return dp(3, `You and River punch in turns, you first. Each punch: you land ${a}%, River ${b}%, independently. First to land wins. P(you)? 3 d.p.`, win,
    [`Call your chance W. Win at once: ${n(p)}`, `Both miss: ${n(1 - p)} x ${n(1 - s)} = ${n(both)}, then you are back at the start`, `W = ${n(p)} + ${n(both)} x W`, `W = ${n(p)} / (1 - ${n(both)}) = ${win.toFixed(3)}`]);
});

q('pr-ruin', 'weights', 'probability', 5, (r) => {
  const top = int(r, 5, 10), a = int(r, 1, top - 1), p = one(r, [40, 45, 55, 60]);
  const x = (100 - p) / p, win = (1 - x ** a) / (1 - x ** top);
  return dp(3, `Moe has ${a} chips. Each bet he wins 1 chip (prob ${p}%) or loses 1, independently. He stops at 0 or ${top}. P(he reaches ${top})? 3 d.p.`, win,
    [`Gambler's ruin: f(k) = p f(k+1) + (1-p) f(k-1)`, `With x = (1-p)/p = ${x.toFixed(4)}, f(k) = (1 - x^k) / (1 - x^${top})`, `f(${a}) = ${win.toFixed(3)}`],
    { trap: `${a}/${top} is only right for a fair coin.` });
});

// =====================================================================
// EXPECTED VALUE
// =====================================================================
q('ev-die', 'weights', 'expected-value', 1, (r) => {
  const s = one(r, [4, 6, 8, 10, 12, 20]), m = int(r, 2, 9);
  return exact(`Roll a fair die with faces 1 to ${s}. You are paid $${m} times the number. What is the expected payment in dollars?`, m * (s + 1) / 2,
    [`Average face: (1 + ${s}) / 2 = ${n((s + 1) / 2)}`, `Times ${m}: ${n(m * (s + 1) / 2)}`], { unit: '$' });
});

q('ev-ticket', 'weights', 'expected-value', 2, (r) => {
  const c = int(r, 2, 10), p = one(r, [10, 20, 25, 30, 40, 50, 60]), w = int(r, 5, 40);
  const ev = p * w / 100 - c;
  return exact(`Dot's raffle costs $${c}. With probability ${p}% you are paid $${w}, otherwise nothing. What is your expected profit in dollars?`, ev,
    [`Expected payment: ${n(p / 100)} x ${w} = ${n(p * w / 100)}`, `Take off the ticket: ${n(p * w / 100)} - ${c} = ${n(ev)}`],
    { unit: '$', trap: `${n(p * w / 100)} forgets that you pay $${c} either way.` });
});

q('ev-higher', 'weights', 'expected-value', 3, (r) => {
  const s = one(r, [4, 6, 8, 10, 12, 20]), m = int(r, 2, 6);
  let total = 0;
  for (let k = 1; k <= s; k++) total += k * (2 * k - 1);
  return dp(2, `Roll two fair dice with faces 1 to ${s}. You are paid $${m} times the higher number. Expected payment in dollars, to 2 d.p.?`, m * total / (s * s),
    [`P(higher = k) = (k^2 - (k-1)^2) / ${s * s} = (2k-1)/${s * s}`, `Add k x (2k-1) for k = 1 to ${s}: ${total}`, `Average higher number: ${total}/${s * s}. Times ${m}: ${(m * total / (s * s)).toFixed(2)}`],
    { unit: '$', trap: `${n(m * (s + 1) / 2)} uses the average of one die, not the higher of two.` });
});

q('ev-reroll', 'weights', 'expected-value', 4, (r) => {
  const s = one(r, [6, 8, 10, 12, 20]), mean = (s + 1) / 2, m = int(r, 2, 6);
  let total = 0;
  for (let k = 1; k <= s; k++) total += Math.max(k, mean);
  return dp(2, `Roll a fair die, faces 1 to ${s}. Keep it, or reroll once and keep the second. You are paid $${m} times the kept number. Best expected pay in $? 2 d.p.`, m * total / s,
    [`Work backwards: a reroll is worth ${n(mean)}`, `So keep the first roll only if it beats ${n(mean)}`, `Average of max(roll, ${n(mean)}) = ${(total / s).toFixed(3)}, times ${m} = ${(m * total / s).toFixed(2)}`],
    { unit: '$' });
});

q('ev-collect', 'weights', 'expected-value', 4, (r) => {
  const m = int(r, 3, 9), fee = int(r, 2, 9);
  let e = 0;
  for (let i = 1; i <= m; i++) e += m / i;
  return dp(2, `Nana has ${m} drills and picks one at random each session ($${fee} a session), repeats allowed. Expected total fee until you have done all ${m}? $, 2 d.p.`, fee * e,
    [`With j drills still unseen, a new one comes with prob j/${m}`, `So the wait for it is ${m}/j sessions on average`, `Add them: ${Array.from({ length: m }, (_, i) => `${m}/${m - i}`).join(' + ')}`, `= ${e.toFixed(4)} sessions, x $${fee} = ${(fee * e).toFixed(2)}`],
    { unit: '$' });
});

q('ev-streak', 'weights', 'expected-value', 5, (r) => {
  const m = int(r, 2, 4), p = one(r, [40, 50, 60, 75]) / 100;
  let e = 0;
  for (let i = 1; i <= m; i++) e = (e + 1) / p;
  return dp(2, `A coin lands heads with probability ${p * 100}%. Expected number of flips until you first see ${m} heads in a row? 2 d.p.`, e,
    [`Let E(k) be the expected flips to reach k heads in a row`, `From k-1 heads, one more flip: success, or start again`, `E(k) = (E(k-1) + 1) / ${p}`, `Apply it ${m} times from 0: ${e.toFixed(2)}`],
    { trap: `1/${p}^${m} = ${(1 / p ** m).toFixed(2)} counts blocks of ${m}, not flips.` });
});

q('ev-pay-reroll', 'weights', 'expected-value', 5, (r) => {
  const s = one(r, [6, 8, 10, 12, 20]), c = int(r, 1, 2);
  // value of stopping at threshold t: (average of t..s) less the expected fees
  let best = -Infinity, at = 1;
  for (let t = 1; t <= s; t++) {
    const v = (t + s) / 2 - c * (s / (s - t + 1) - 1);
    if (v > best + 1e-12) { best = v; at = t; }
  }
  return dp(2, `Roll a fair die, faces 1 to ${s}. Stop and be paid the number, or pay $${c} to roll again, as often as you like. Best expected payout after fees? 2 d.p.`, best,
    [`Best plan is a cut-off: stop on t or more`, `Value = average of t..${s} - ${c} x (expected rerolls)`, `Expected rerolls = ${s}/(${s}-t+1) - 1`, `Best at t = ${at}: ${best.toFixed(2)}`],
    { unit: '$' });
});

// =====================================================================
// BET SIZING
// =====================================================================
q('bs-edge', 'tables', 'bet-sizing', 1, (r) => {
  const stake = int(r, 1, 10) * 10, p = one(r, [20, 25, 30, 40, 50, 60]), b = int(r, 1, 5);
  const ev = stake * (p * b - (100 - p)) / 100;
  return exact(`A $${stake} bet wins with probability ${p}% and pays ${b}-to-1 (you gain $${b} per $1). Otherwise you lose the stake. Expected profit in $?`, ev,
    [`Win: +${b * stake} with prob ${n(p / 100)}`, `Lose: -${stake} with prob ${n(1 - p / 100)}`, `Total: ${n(p * b * stake / 100)} - ${n((100 - p) * stake / 100)} = ${n(ev)}`],
    { unit: '$' });
});

q('bs-slide', 'tables', 'bet-sizing', 2, (r) => {
  const bank = int(r, 2, 20) * 500, f = one(r, [10, 20, 25, 50]), k = int(r, 2, 5);
  const left = bank * (1 - f / 100) ** k;
  return dp(2, `You have $${bank} and always stake ${f}% of what you currently hold, losing the stake if you lose. After ${k} losses in a row, what is left? $, 2 d.p.`, left,
    [`Each loss keeps ${n(1 - f / 100)} of the pot`, `${bank} x ${n(1 - f / 100)}^${k} = ${left.toFixed(2)}`],
    { unit: '$', trap: `Taking ${f}% of the first $${bank} every time forgets that the stake shrinks too.` });
});

q('bs-double', 'tables', 'bet-sizing', 2, (r) => {
  const first = one(r, [5, 10, 20, 25]), bank = first * int(r, 10, 300) + int(r, 0, first - 1);
  let k = 0;
  while (first * (2 ** (k + 1) - 1) <= bank) k++;
  return exact(`Moon Moe stakes $${first} and doubles after every loss. He has $${bank}. How many losing bets in a row can he pay for in full?`, k,
    [`Total lost after k bets: ${first} x (2^k - 1)`, `k = ${k} costs ${first * (2 ** k - 1)}, which fits in ${bank}`, `k = ${k + 1} costs ${first * (2 ** (k + 1) - 1)}, which does not`],
    { trap: 'Doubling does not remove risk. It turns many small wins into one huge loss.' });
});

q('bs-kelly-even', 'tables', 'bet-sizing', 2, (r) => {
  const p = int(r, 51, 85);
  return exact(`A bet pays even money (win or lose your stake) and wins ${p}% of the time, repeatedly. What Kelly fraction of bankroll do you stake? In %.`, 2 * p - 100,
    [`Kelly maximises long-run growth, the average of log(wealth)`, `For even money: f = p - (1 - p)`, `${p}% - ${100 - p}% = ${2 * p - 100}%`],
    { unit: '%', trap: `Staking ${p}% (your win chance) is far too big.` });
});

q('bs-kelly-odds', 'tables', 'bet-sizing', 3, (r) => {
  const b = int(r, 2, 5), p = int(r, Math.floor(100 / (b + 1)) + 3, 70);
  const f = (p / 100 - (1 - p / 100) / b) * 100;
  return dp(1, `A bet wins ${p}% of the time and pays ${b}-to-1; otherwise you lose the stake. What is the Kelly fraction of bankroll? In %, 1 d.p.`, f,
    [`Kelly: f = p - q / b, where q = 1 - p`, `= ${n(p / 100)} - ${n(1 - p / 100)} / ${b}`, `= ${f.toFixed(1)}%`],
    { unit: '%', trap: `p - q = ${2 * p - 100}% is only for even money.` });
});

q('bs-drag', 'tables', 'bet-sizing', 3, (r) => {
  const [up, down] = one(r, [[50, 40], [40, 30], [30, 25], [20, 20], [60, 50], [100, 60], [25, 25]]), k = int(r, 2, 5);
  const pair = (1 + up / 100) * (1 - down / 100), end = 1000 * pair ** k;
  return dp(2, `Moe puts ALL of $1000 in each time: a win adds ${up}%, a loss takes ${down}%. After ${k} wins and ${k} losses in any order, what is left? $, 2 d.p.`, end,
    [`One win and one loss: ${n(1 + up / 100)} x ${n(1 - down / 100)} = ${n(pair)}`, `${k} pairs: 1000 x ${n(pair)}^${k} = ${end.toFixed(2)}`, `The order does not matter when you multiply`],
    { unit: '$', trap: up > down ? `The average bet gains ${n((up - down) / 2)}%, yet the typical pot can shrink. Size matters.` : `Equal up and down moves still lose money.` });
});

q('bs-fastest', 'tables', 'bet-sizing', 3, (r) => {
  const p = int(r, 54, 72), k = 2 * p - 100;
  const pct = (x) => `${n(x)}%`;
  const low = pct(Math.round(k / one(r, [4, 5, 8]))), high = pct(Math.min(95, Math.round(k * one(r, [2.5, 3]))));
  return choose(r, `An even-money bet wins ${p}% of the time, again and again. Which fixed stake grows your bankroll fastest in the long run?`,
    pct(k), [low, high, '100%'],
    [`Kelly: stake p - (1 - p) = ${k}%`, `Smaller stakes grow slower, much bigger ones shrink you`, `All-in goes to zero at the first loss`],
    { trap: 'Biggest expected value per bet (100%) is not fastest growth.' });
});

q('bs-kelly-loss', 'tables', 'bet-sizing', 4, (r) => {
  let p, a, b, f;
  do {
    p = one(r, [40, 45, 50, 55, 60, 65]) / 100;
    a = one(r, [20, 25, 30, 40, 50, 60, 80, 100]) / 100;
    b = one(r, [15, 20, 25, 30, 40, 50]) / 100;
    f = p / b - (1 - p) / a;
  } while (f < 0.05 || f > 0.95);
  return dp(1, `With probability ${n(p * 100)}% the amount you invest gains ${n(a * 100)}%, else it loses ${n(b * 100)}%. What fraction of bankroll maximises E[log wealth]? In %, 1 d.p.`, f * 100,
    [`Maximise p log(1 + a f) + (1-p) log(1 - b f)`, `Set the slope to zero: f = p/b - (1-p)/a`, `= ${n(p)}/${n(b)} - ${n(1 - p)}/${n(a)} = ${(f * 100).toFixed(1)}%`],
    { unit: '%' });
});

q('bs-kelly-push', 'tables', 'bet-sizing', 5, (r) => {
  let w, l, b, f;
  do {
    w = int(r, 4, 10) * 5; l = int(r, 3, 9) * 5; b = int(r, 1, 3);
    f = (b * w - l) / (b * (w + l));
  } while (w + l >= 100 || f < 0.05);
  return dp(1, `A bet pays ${b}-to-1 with probability ${w}%, loses the stake with ${l}%, and hands it back otherwise. Kelly fraction of bankroll? In %, 1 d.p.`, f * 100,
    [`Maximise w log(1 + ${b}f) + l log(1 - f); a push adds log(1) = 0`, `Slope zero: w x ${b} / (1 + ${b}f) = l / (1 - f)`, `f = (${b} x ${w} - ${l}) / (${b} x (${w} + ${l})) = ${(f * 100).toFixed(1)}%`],
    { unit: '%', trap: 'Pushes do not change the best stake: only the ratio of wins to losses matters.' });
});

// =====================================================================
// MARKET MAKING
// =====================================================================
q('mm-fair', 'tables', 'market-making', 1, (r) => {
  const dice = int(r, 3, 6), up = int(r, 1, dice - 1), seen = Array.from({ length: up }, () => int(r, 1, 6));
  const fair = sum(seen) + 3.5 * (dice - up);
  return exact(`A contract pays the sum of ${dice} fair six-sided dice. Face up: ${seen.join(', ')}. The rest are hidden. What is its fair value?`, fair,
    [`Showing: ${sum(seen)}`, `${dice - up} hidden x 3.5 = ${n(3.5 * (dice - up))}`, `Fair = ${n(fair)}`]);
});

q('mm-fill', 'tables', 'market-making', 1, (r) => {
  const bid = int(r, 8, 16), ask = bid + int(r, 1, 3), lots = int(r, 1, 3), v = int(r, 5, 20), buys = r() < 0.5;
  const price = buys ? ask : bid, pnl = lots * (buys ? price - v : v - price);
  return exact(`You quote ${bid} bid, ${ask} ask. Jack ${buys ? 'BUYS' : 'SELLS'} ${lots} lot${lots > 1 ? 's' : ''} at your price. The contract settles at ${v}. Your profit? (A loss is negative.)`, pnl,
    [buys ? `He buys, so you SELL at your ask, ${ask}` : `He sells, so you BUY at your bid, ${bid}`, buys ? `Per lot: ${ask} - ${v} = ${ask - v}` : `Per lot: ${v} - ${bid} = ${v - bid}`, `x ${lots} = ${pnl}`],
    { trap: 'Bid is where you buy. Ask is where you sell.' });
});

q('mm-two-sided', 'tables', 'market-making', 2, (r) => {
  const f = int(r, 9, 18) + one(r, [0, 0.5]);
  const s = (b, a) => `${n(b)} at ${n(a)}`;
  const h = one(r, [0.5, 1]);
  return choose(r, `Fair value is ${n(f)}. Which quote (bid at ask) makes money on average whether you are bought from or sold to?`,
    s(f - h, f + h), [s(f + 0.5, f + 2.5), s(f - 2.5, f - 0.5), s(f, f + 1.5)],
    [`You need bid < fair < ask`, `${n(f - h)} < ${n(f)} < ${n(f + h)}`, `Each side then earns ${n(h)} a lot on average`],
    { trap: `A bid equal to fair (${n(f)}) earns nothing on that side.` });
});

q('mm-roundtrip', 'tables', 'market-making', 3, (r) => {
  const bid = int(r, 8, 14), ask = bid + int(r, 1, 3), x = int(r, 1, 6);
  let y;
  do y = int(r, 1, 6); while (y === x);
  const v = int(r, 4, 20), pnl = y * ask - x * bid + (x - y) * v;
  return exact(`Today you bought ${x} lot${x > 1 ? 's' : ''} at ${bid} and sold ${y} lot${y > 1 ? 's' : ''} at ${ask}. Whatever you still hold or owe settles at ${v}. Total profit? (Loss negative.)`, pnl,
    [`Cash: ${y} x ${ask} - ${x} x ${bid} = ${y * ask - x * bid}`, `Position: ${x} - ${y} = ${x - y} lots`, `Settle: ${x - y} x ${v} = ${(x - y) * v}`, `Total = ${pnl}`],
    { trap: 'Spread earned on matched lots can be wiped out by the leftover position.' });
});

q('mm-hint', 'tables', 'market-making', 3, (r) => {
  const dice = int(r, 3, 5), up = int(r, 1, dice - 2), seen = Array.from({ length: up }, () => int(r, 1, 6));
  const hidden = dice - up, m = int(r, 2, 5), high = r() < 0.5;
  const special = high ? (m + 6) / 2 : (1 + m) / 2;
  const fair = sum(seen) + 3.5 * (hidden - 1) + special;
  return exact(`Sum of ${dice} fair dice, ${seen.join(', ')} showing. You learn for certain that the last hidden die is ${m} or ${high ? 'more' : 'less'}. New fair value?`, fair,
    [`Showing: ${sum(seen)}`, `${hidden - 1} other hidden x 3.5 = ${n(3.5 * (hidden - 1))}`, `That die is equally likely over ${high ? `${m}..6` : `1..${m}`}: average ${n(special)}`, `Fair = ${n(fair)}`],
    { trap: `${n(sum(seen) + 3.5 * hidden)} ignores what you learned.` });
});

q('mm-skew', 'tables', 'market-making', 3, (r) => {
  const bid = int(r, 9, 17), ask = bid + 2, lots = int(r, 4, 9), long = r() < 0.5, d = long ? -1 : 1;
  const s = (b, a) => `${n(b)} at ${n(a)}`;
  return choose(r, `You quote ${bid} at ${ask} and are ${long ? 'LONG' : 'SHORT'} ${lots} lots. Which new quote makes you more likely to ${long ? 'sell AND less likely to buy' : 'buy AND less likely to sell'}?`,
    s(bid + d, ask + d), [s(bid - d, ask - d), s(bid - 1, ask + 1), s(bid + 0.5, ask - 0.5)],
    [`You want to ${long ? 'get rid of' : 'get back'} stock`, `Move BOTH prices ${long ? 'down' : 'up'}: ${s(bid + d, ask + d)}`, `This is called skewing (leaning) your quote`],
    { trap: 'Widening or tightening changes both sides the opposite way, so it does not lean.' });
});

// Value is lo or hi (50/50). A share q of traders know it; the rest buy or sell at random.
q('mm-informed-buy', 'tables', 'market-making', 4, (r) => {
  const lo = int(r, 8, 20) * 5, gap = one(r, [8, 10, 12, 20]), hi = lo + gap, k = one(r, [10, 20, 25, 30, 40, 50, 60]) / 100;
  const post = (1 + k) / 2, v = lo + gap * post;
  return dp(2, `Value is ${lo} or ${hi}, 50/50. ${n(k * 100)}% of traders know it (buy if high, sell if low); others buy or sell 50/50. One BUYS. Fair value now? 2 d.p.`, v,
    [`P(buy | high) = ${n(k)} + ${n((1 - k) / 2)} = ${n(post)}`, `P(buy | low) = ${n((1 - k) / 2)}`, `Bayes: P(high | buy) = ${n(post)}`, `Fair = ${lo} + ${gap} x ${n(post)} = ${v.toFixed(2)}`],
    { trap: `Staying at ${lo + gap / 2} lets informed traders pick you off.` });
});

q('mm-toxic', 'tables', 'market-making', 4, (r) => {
  const f = int(r, 8, 30) * 5, d = int(r, 4, 10), h = int(r, 1, d - 1), k = one(r, [10, 20, 25, 30, 40, 50]) / 100;
  const ev = (1 - k) * h - k * (d - h);
  return dp(2, `Value is ${f - d} or ${f + d}, 50/50. You quote ${f - h} at ${f + h}. A trader knows the value with prob ${n(k * 100)}%, else buys or sells 50/50. Mean profit per trade? 2 d.p.`, ev,
    [`Random trader: you earn the half-spread, ${h}`, `Informed trader: you lose ${d} - ${h} = ${d - h}`, `${n(1 - k)} x ${h} - ${n(k)} x ${d - h} = ${ev.toFixed(2)}`],
    { trap: 'Spread income has to pay for the trades you lose to people who know.' });
});

q('mm-min-spread', 'tables', 'market-making', 5, (r) => {
  const f = int(r, 8, 30) * 5, d = int(r, 4, 12), k = one(r, [10, 15, 20, 25, 30, 40, 50, 60]) / 100;
  return dp(2, `Value is ${f - d} or ${f + d}, 50/50. ${n(k * 100)}% of traders know it; the rest buy or sell 50/50. Narrowest spread, centred on ${f}, that does not lose on average? 2 d.p.`, 2 * k * d,
    [`Half-spread h. Profit per trade = (1 - a) h - a (${d} - h)`, `with informed share a = ${n(k)}`, `That is h - a x ${d}, zero at h = ${n(k * d)}`, `Spread = 2h = ${n(2 * k * d)}`],
    { trap: `${n(k * d)} is the HALF spread.` });
});

q('mm-sell-bid', 'tables', 'market-making', 5, (r) => {
  const lo = int(r, 8, 20) * 5, gap = one(r, [10, 20, 30]), hi = lo + gap;
  const p = one(r, [20, 30, 40, 60, 70, 80]) / 100, k = one(r, [20, 25, 40, 50, 60]) / 100;
  const sh = p * (1 - k) / 2, sl = (1 - p) * (k + (1 - k) / 2), v = lo + gap * sh / (sh + sl);
  return dp(2, `Value is ${hi} with prob ${n(p * 100)}%, else ${lo}. ${n(k * 100)}% of traders know it; the rest buy or sell 50/50. What bid just breaks even against a seller? 2 d.p.`, v,
    [`Break-even bid = E[value | someone sells]`, `Weight high: ${n(p)} x ${n((1 - k) / 2)} = ${n(sh)}`, `Weight low: ${n(1 - p)} x ${n((1 + k) / 2)} = ${n(sl)}`, `${lo} + ${gap} x ${n(sh)} / ${n(sh + sl)} = ${v.toFixed(2)}`],
    { trap: `${n(lo + gap * p)} is fair before the sale. Being sold to is bad news.` });
});

// =====================================================================
// OPTIONS (from the ground up; 1 option is on 1 share)
// =====================================================================
q('op-call-payoff', 'options', 'options', 1, (r) => {
  const k = int(r, 4, 20) * 5, s = k + int(r, -15, 15);
  const v = Math.max(s - k, 0);
  return exact(`A CALL is the right, not the duty, to BUY 1 share at the strike. Strike $${k}. At expiry the share is $${s}. What is the call worth, in $?`, v,
    s > k ? [`Use it: buy at ${k}, sell at ${s}`, `Worth ${s} - ${k} = ${v}`] : [`Buying at ${k} is no better than the market at ${s}`, `So you walk away: worth 0`],
    { unit: '$', trap: s < k ? `Not ${s - k}: you are never forced to use it.` : undefined });
});

q('op-put-payoff', 'options', 'options', 1, (r) => {
  const k = int(r, 4, 20) * 5, s = k + int(r, -15, 15);
  const v = Math.max(k - s, 0);
  return exact(`A PUT is the right, not the duty, to SELL 1 share at the strike. Strike $${k}. At expiry the share is $${s}. What is the put worth, in $?`, v,
    s < k ? [`Buy the share at ${s}, use the put to sell at ${k}`, `Worth ${k} - ${s} = ${v}`] : [`Selling at ${k} is no better than the market at ${s}`, `So you walk away: worth 0`],
    { unit: '$', trap: s > k ? `Not ${k - s}: you are never forced to use it.` : undefined });
});

q('op-breakeven', 'options', 'options', 2, (r) => {
  const k = int(r, 6, 20) * 5, c = int(r, 2, 12), call = r() < 0.5;
  const be = call ? k + c : k - c;
  return exact(`You pay $${c} for a ${call ? 'call (right to buy)' : 'put (right to sell)'} with strike $${k}. At what share price at expiry do you break even? Ignore interest.`, be,
    [`You must win back the $${c} premium (the price paid)`, call ? `The call is worth share - ${k}` : `The put is worth ${k} - share`, call ? `So share = ${k} + ${c} = ${be}` : `So share = ${k} - ${c} = ${be}`],
    { unit: '$', trap: `At the strike, ${k}, the option is worth nothing and you are down ${c}.` });
});

q('op-moves', 'options', 'options', 2, (r) => {
  const call = r() < 0.5;
  const sets = [
    call ? ['The share price rises', 'The share price falls'] : ['The share price falls', 'The share price rises'],
    ['The share gets jumpier (more volatile)', 'The share gets calmer (less volatile)'],
    ['It gets a later expiry date', 'It gets an earlier expiry date'],
    call ? ['It gets a lower strike', 'It gets a higher strike'] : ['It gets a higher strike', 'It gets a lower strike'],
  ];
  const pick = int(r, 0, 3);
  const wrong = shuffle(r, [0, 1, 2, 3].filter((i) => i !== pick)).map((i) => sets[i][1]);
  return choose(r, `Zero interest, no dividends. Which change, on its own, makes a ${call ? 'call' : 'put'} worth MORE today?`,
    sets[pick][0], wrong,
    [`A ${call ? 'call gains when the share ends high' : 'put gains when the share ends low'}`, `Loss is capped, so bigger swings and more time help`, `Answer: ${sets[pick][0].toLowerCase()}`]);
});

q('op-sold-put', 'options', 'options', 3, (r) => {
  const k = int(r, 6, 20) * 5, p = int(r, 2, 12), m = int(r, 2, 9) * 10;
  return exact(`You SELL ${m} puts (strike $${k}) for $${p} each: you must buy at $${k} if asked. A share cannot go below $0. What is the most you can lose, in $?`, m * (k - p),
    [`Worst case: the share is worth 0`, `You pay ${k} for something worth 0, per put`, `You keep the ${p} premium: loss ${k - p} each`, `x ${m} = ${m * (k - p)}`],
    { unit: '$', trap: `A buyer can only lose the premium. A seller's loss here is ${m * (k - p)}, not ${m * p}.` });
});

q('op-parity', 'options', 'options', 3, (r) => {
  const s = int(r, 16, 40) * 5, k = s + int(r, -10, 10), p = int(r, 3, 12) + Math.max(k - s, 0), c = p + s - k;
  const findPut = r() < 0.5;
  return exact(`Zero rates, no dividends, same strike $${k} and expiry, exercise at expiry only. Share $${s}, ${findPut ? 'call' : 'put'} $${findPut ? c : p}. What is the ${findPut ? 'put' : 'call'} worth?`, findPut ? p : c,
    [`Put-call parity: call - put = share - strike`, `Both sides pay the same at expiry`, findPut ? `put = ${c} - (${s} - ${k}) = ${p}` : `call = ${p} + (${s} - ${k}) = ${c}`],
    { unit: '$' });
});

q('op-bounds', 'options', 'options', 3, (r) => {
  const k = int(r, 6, 20) * 5, inMoney = int(r, 5, 20), s = k + inMoney;
  const bad = r() < 0.5 ? inMoney - int(r, 1, 4) : s + int(r, 1, 6);
  const ok = shuffle(r, [inMoney + 1, inMoney + 4, inMoney + 9, s - 3, s - 8].filter((v, i, a) => v > inMoney && v < s && a.indexOf(v) === i)).slice(0, 3);
  return choose(r, `Share $${s}, call strike $${k}, zero rates, no dividends. Which call price is IMPOSSIBLE without handing someone free money?`,
    `$${bad}`, ok.map((v) => `$${v}`),
    [`A call is worth at least share - strike = ${inMoney}`, `It is never worth more than the share itself, ${s}`, `$${bad} is ${bad < inMoney ? 'below the floor' : 'above the ceiling'}`]);
});

q('op-hedge', 'options', 'options', 3, (r) => {
  const d = int(r, 2, 18) * 5, m = int(r, 1, 30) * 20, call = r() < 0.5;
  const shares = d * m / 100;
  return exact(`You own ${m} ${call ? `calls with delta ${n(d / 100)}` : `puts with delta -${n(d / 100)}`} (value moves that much per $1 share move). How many shares do you ${call ? 'SELL' : 'BUY'} to hedge?`, shares,
    [`Delta of the position: ${m} x ${call ? '' : '-'}${n(d / 100)} = ${call ? '' : '-'}${shares}`, `Trade the opposite in shares (a share has delta 1)`, `${call ? 'Sell' : 'Buy'} ${shares} shares`],
    { unit: 'shares' });
});

q('op-straddle', 'options', 'options', 3, (r) => {
  const k = int(r, 8, 20) * 5, c = int(r, 2, 8), p = int(r, 2, 8), s = k + int(r, -25, 25);
  const pnl = Math.abs(s - k) - c - p;
  return exact(`A straddle: you buy a call ($${c}) and a put ($${p}), both strike $${k}. The share ends at $${s}. Your profit per straddle in $? (Loss negative.)`, pnl,
    [`Only one side pays: the gap from the strike, |${s} - ${k}| = ${Math.abs(s - k)}`, `You paid ${c} + ${p} = ${c + p}`, `Profit = ${Math.abs(s - k)} - ${c + p} = ${pnl}`],
    { unit: '$', trap: 'A straddle is a bet on a big move, either way.' });
});

q('op-tree-delta', 'options', 'options', 4, (r) => {
  const s = int(r, 8, 30) * 5, u = int(r, 2, 8) * 2, d = int(r, 2, 8) * 2, k = s + int(r, -Math.min(d - 1, 6), Math.min(u - 1, 6));
  const delta = (s + u - k) / (u + d);
  return dp(2, `A share at $${s} will be $${s + u} or $${s - d} next week. How many shares swing in value as much as one $${k}-strike call (its delta)? 2 d.p.`, delta,
    [`Call pays ${s + u - k} if up, 0 if down`, `Swing in call: ${s + u - k}. Swing in share: ${u + d}`, `Delta = ${s + u - k} / ${u + d} = ${delta.toFixed(2)}`],
    { unit: 'shares' });
});

q('op-tree-price', 'options', 'options', 4, (r) => {
  const s = int(r, 8, 30) * 5, u = int(r, 2, 10) * 2, d = int(r, 2, 10) * 2, k = s + int(r, -Math.min(d - 1, 6), Math.min(u - 1, 6));
  const call = r() < 0.5, pay = call ? s + u - k : k - s + d;
  const q1 = call ? d / (u + d) : u / (u + d), price = pay * q1, delta = pay / (u + d) * (call ? 1 : -1);
  let prob = one(r, [60, 70, 80]);
  if (Math.abs((call ? prob : 100 - prob) / 100 - q1) < 0.02) prob += 5; // keep the trap price wrong
  return dp(2, `Share $${s} goes to $${s + u} (chance ${prob}%) or $${s - d} next week. Zero rates. What is the no-arbitrage price of a $${k}-strike ${call ? 'call' : 'put'}? 2 d.p.`, price,
    [`Copy it with shares and cash: delta = ${delta.toFixed(3)} shares`, `The copy must pay ${pay} if ${call ? 'up' : 'down'} and 0 if ${call ? 'down' : 'up'}`, `Its cost today = ${pay} x ${call ? d : u}/${u + d} = ${price.toFixed(2)}`, `The ${prob}% never enters: the copy works either way`],
    { unit: '$', trap: `Using ${prob}% gives ${(pay * (call ? prob : 100 - prob) / 100).toFixed(2)}, which can be arbitraged.` });
});

q('op-two-step', 'options', 'options', 5, (r) => {
  const s = int(r, 10, 30) * 5, u = int(r, 2, 6) * 2, d = int(r, 2, 6) * 2, k = s + int(r, -3, 3);
  const q1 = d / (u + d);
  const end = [s + 2 * u, s + u - d, s - 2 * d].map((x) => Math.max(x - k, 0));
  const up = q1 * end[0] + (1 - q1) * end[1], down = q1 * end[1] + (1 - q1) * end[2];
  const price = q1 * up + (1 - q1) * down;
  return dp(2, `A $${s} share moves twice, each time +$${u} or -$${d}. Zero rates. No-arbitrage price today of a $${k}-strike call expiring after both moves? 2 d.p.`, price,
    [`Weight that prices it: q = ${d}/(${u}+${d}) = ${q1.toFixed(3)} on up`, `End payoffs: ${end.join(', ')}`, `One step back: up node ${up.toFixed(3)}, down node ${down.toFixed(3)}`, `Today: ${price.toFixed(2)}`],
    { unit: '$', trap: 'q is not a real-world probability. It comes from copying the option.' });
});

// =====================================================================
// STATISTICS
// =====================================================================
q('st-median', 'weights', 'statistics', 1, (r) => {
  const list = Array.from({ length: one(r, [5, 7]) }, () => int(r, -9, 12));
  list[int(r, 0, list.length - 1)] = int(r, 40, 90);
  const sorted = list.slice().sort((a, b) => a - b), med = sorted[(list.length - 1) / 2];
  return exact(`Tick's daily profits: ${list.join(', ')}. What is the MEDIAN?`, med,
    [`Sort: ${sorted.join(', ')}`, `The middle one is ${med}`],
    { trap: `The mean, ${(sum(list) / list.length).toFixed(1)}, is dragged up by one big day.` });
});

q('st-sd', 'weights', 'statistics', 2, (r) => {
  const mean = int(r, 3, 12), a = int(r, 1, 6), b = int(r, 1, 9);
  const list = shuffle(r, [mean - a, mean + a, mean - b, mean + b]);
  const sd = Math.sqrt((a * a + b * b) / 2);
  return dp(2, `Four results: ${list.join(', ')}. Standard deviation, dividing by n = 4? 2 d.p.`, sd,
    [`Mean = ${mean}`, `Squared gaps: ${list.map((x) => (x - mean) ** 2).join(', ')}`, `Average them: ${n((a * a + b * b) / 2)}`, `Square root: ${sd.toFixed(2)}`],
    { trap: 'The plain gaps add to zero. Square them first.' });
});

q('st-normal', 'weights', 'statistics', 2, (r) => {
  const sd = int(r, 1, 4), k = one(r, [1, 2, 3]);
  const share = { 1: '32%', 2: '5%', 3: '0.3%' };
  return choose(r, `Daily moves of GYM are normal, mean 0, standard deviation ${sd}%. About how often is a move bigger than ${k * sd}% either way?`,
    share[k], ['32%', '5%', '0.3%', '16%'].filter((x) => x !== share[k]).slice(0, 3),
    [`${k * sd}% is ${k} standard deviation${k > 1 ? 's' : ''}`, `68-95-99.7 rule: inside 1, 2, 3 sd`, `Outside ${k} sd: about ${share[k]}`],
    { trap: 'Count both tails.' });
});

q('st-add', 'weights', 'statistics', 3, (r) => {
  const a = int(r, 2, 12), b = int(r, 2, 12), diff = r() < 0.5;
  const sd = Math.hypot(a, b);
  return dp(2, `Two desks' daily P&L are independent, standard deviations ${a} and ${b}. Standard deviation of desk A ${diff ? 'MINUS' : 'PLUS'} desk B? 2 d.p.`, sd,
    [`For independent things, VARIANCES add, even for a difference`, `${a}^2 + ${b}^2 = ${a * a + b * b}`, `sqrt(${a * a + b * b}) = ${sd.toFixed(2)}`],
    { trap: `${diff ? Math.abs(a - b) : a + b} comes from ${diff ? 'subtracting' : 'adding'} the standard deviations.` });
});

q('st-error', 'weights', 'statistics', 3, (r) => {
  const sd = int(r, 4, 60), m = one(r, [16, 25, 36, 64, 100, 144, 225, 400]);
  return dp(2, `Trade profits have standard deviation ${sd}. You average ${m} independent trades. Standard error of that average? 2 d.p.`, sd / Math.sqrt(m),
    [`Standard error = sd / sqrt(number of trades)`, `${sd} / sqrt(${m}) = ${sd} / ${Math.sqrt(m)}`, `= ${(sd / Math.sqrt(m)).toFixed(2)}`],
    { trap: 'To halve the noise you need four times the trades.' });
});

q('st-mix', 'weights', 'statistics', 4, (r) => {
  const a = int(r, 2, 6) * 5, b = int(r, 2, 8) * 5, rho = one(r, [-5, -3, 0, 2, 5, 8]) / 10;
  const sd = Math.sqrt(a * a + b * b + 2 * rho * a * b) / 2;
  return dp(2, `Half your money in A (sd ${a}%), half in B (sd ${b}%), correlation ${n(rho)}. Standard deviation of the mix, in %? 2 d.p.`, sd,
    [`Var = 0.25 x ${a}^2 + 0.25 x ${b}^2 + 2 x 0.25 x ${n(rho)} x ${a} x ${b}`, `= ${n(sd * sd)}`, `sd = ${sd.toFixed(2)}%`],
    { unit: '%', trap: `${n((a + b) / 2)} is right only when the correlation is 1.` });
});

q('st-hedge', 'weights', 'statistics', 5, (r) => {
  const sx = int(r, 2, 9) * 5, sy = int(r, 2, 9) * 5, rho = int(r, 3, 9) / 10;
  const h = rho * sx / sy;
  return dp(2, `You hold $1 of X (sd ${sx}%) and short $h of Y (sd ${sy}%). Correlation ${n(rho)}. Which h makes the variance of the pair smallest? 2 d.p.`, h,
    [`Var = sx^2 - 2 h rho sx sy + h^2 sy^2`, `Slope zero: h = rho x sx / sy`, `= ${n(rho)} x ${sx} / ${sy} = ${h.toFixed(2)}`],
    { trap: 'h = 1 is rarely best: it ignores the size of each swing and the correlation.' });
});

// =====================================================================
// RESEARCH
// =====================================================================
q('re-lookahead', 'lab', 'research', 1, (r) => {
  const bad = one(r, [
    'At 10am, buy if today\'s closing price ends above 10am\'s',
    'Each morning, buy if today\'s high beats yesterday\'s high',
    'On Monday, buy if this week\'s average price is above last week\'s',
    'At noon, sell if today\'s total volume beats yesterday\'s',
  ]);
  const good = shuffle(r, [
    'At 10am, buy if the 10am price is above yesterday\'s close',
    'Each morning, buy if yesterday rose',
    'At noon, sell if the noon price is below the opening price',
    'On Monday, buy if last week\'s average beat the week before\'s',
    'At the open, sell if yesterday\'s volume was a 20-day high',
  ]).slice(0, 3);
  return choose(r, 'Dr. Polly shows four backtest rules. Which one cheats by using information not yet known when it trades?', bad, good,
    [`Ask of each rule: was every number known at decision time?`, `"${bad.split(',')[1].trim()}" needs the future`, `This is look-ahead bias`],
    { trap: 'Look-ahead makes a backtest shine and live trading flop.' });
});

q('re-survivors', 'lab', 'research', 2, (r) => {
  const total = one(r, [10, 20, 25, 50]), dead = int(r, 2, total * 3 / 5 | 0), good = int(r, 6, 18), bad = int(r, 10, 40);
  const all = ((total - dead) * good - dead * bad) / total;
  return dp(2, `${total} funds started the year. ${dead} shut, losing ${bad}% on average. The ${total - dead} still open made ${good}% on average. True average return of all ${total}, in %? 2 d.p.`, all,
    [`Survivors: ${total - dead} x ${good} = ${(total - dead) * good}`, `Closed: ${dead} x (-${bad}) = -${dead * bad}`, `(${(total - dead) * good} - ${dead * bad}) / ${total} = ${all.toFixed(2)}%`],
    { unit: '%', trap: `Quoting ${good}% is survivorship bias: the losers left the sample.` });
});

q('re-costs', 'lab', 'research', 2, (r) => {
  const edge = int(r, 3, 15), fee = int(r, 1, 6), trips = int(r, 2, 40), size = one(r, [10000, 20000, 50000, 100000]);
  const pnl = trips * size * (edge - 2 * fee) / 10000;
  return exact(`A signal earns ${edge} bp per round trip before costs; each side costs ${fee} bp (1 bp = 0.01%). ${trips} round trips a day of $${big(size)}. Net $ per day? (Loss negative.)`, pnl,
    [`A round trip has 2 sides: cost ${2 * fee} bp`, `Net: ${edge} - ${2 * fee} = ${edge - 2 * fee} bp`, `On $${big(size)} that is ${n(size * (edge - 2 * fee) / 10000)} dollars a trip`, `x ${trips} = ${n(pnl)}`],
    { unit: '$', trap: 'Forgetting one side of the cost flatters the strategy.' });
});

q('re-multiple', 'lab', 'research', 3, (r) => {
  const m = int(r, 5, 60), a = one(r, [1, 2, 5]);
  const p = 1 - (1 - a / 100) ** m;
  return dp(3, `Polly tests ${m} useless signals, independently. Each has a ${a}% chance of looking significant by luck. P(at least one does)? Decimal, 3 d.p.`, p,
    [`P(none fools you) = ${n(1 - a / 100)}^${m} = ${(1 - p).toFixed(4)}`, `1 - that = ${p.toFixed(3)}`, `Expected false alarms: ${m} x ${n(a / 100)} = ${n(m * a / 100)}`],
    { trap: `${a}% is for one test chosen in advance, not the best of ${m}.` });
});

q('re-sharpe', 'lab', 'research', 3, (r) => {
  const m = int(r, 1, 12), s = int(r, 8, 30) * 5;
  const v = m / s * Math.sqrt(252);
  return dp(2, `A strategy makes $${m} a day on average, standard deviation $${s}, independent days, 252 a year. Yearly Sharpe ratio (mean/sd)? 2 d.p.`, v,
    [`Daily Sharpe: ${m} / ${s} = ${(m / s).toFixed(4)}`, `Mean grows with days, sd with sqrt(days)`, `x sqrt(252) = ${v.toFixed(2)}`],
    { trap: `Multiplying by 252 gives ${(m / s * 252).toFixed(1)}: far too big.` });
});

q('re-tstat', 'lab', 'research', 3, (r) => {
  const m = int(r, 1, 9), s = int(r, 20, 60), k = one(r, [25, 36, 64, 100, 144, 225]);
  const t = m / (s / Math.sqrt(k));
  return dp(2, `${k} independent trades average +$${m} with standard deviation $${s}. What is the t-statistic against a true mean of zero? 2 d.p.`, t,
    [`Standard error = ${s} / sqrt(${k}) = ${n(s / Math.sqrt(k))}`, `t = mean / standard error`, `${m} / ${n(s / Math.sqrt(k))} = ${t.toFixed(2)}`],
    { trap: t < 2 ? 'This is under about 2: luck alone could easily explain it.' : 'Over 2 only counts if this was not the best of many tries.' });
});

q('re-years', 'lab', 'research', 4, (r) => {
  const sr = one(r, [0.3, 0.4, 0.45, 0.6, 0.7, 0.8, 0.9, 1.1, 1.2, 1.5]), t = one(r, [2, 3]);
  const y = Math.ceil((t / sr) ** 2 - 1e-9);
  return exact(`A strategy's true yearly Sharpe is ${n(sr)}. Roughly, t = Sharpe x sqrt(years). How many whole years until the expected t reaches ${t}?`, y,
    [`Solve ${n(sr)} x sqrt(Y) >= ${t}`, `Y >= (${t} / ${n(sr)})^2 = ${((t / sr) ** 2).toFixed(2)}`, `Round up: ${y}`],
    { unit: 'years', trap: 'Weak edges take years to tell apart from luck.' });
});

q('re-slope', 'lab', 'research', 4, (r) => {
  const x = [1, 2, 3, 4];
  let y, slope;
  do {
    const b = int(r, -3, 3), a = int(r, 2, 12);
    y = x.map((v) => a + b * v + int(r, -2, 2));
    slope = x.reduce((t, v, i) => t + (v - 2.5) * y[i], 0) / 5;
  } while (slope === 0);
  return dp(2, `Least-squares line through (1,${y[0]}), (2,${y[1]}), (3,${y[2]}), (4,${y[3]}). What is its slope? 2 d.p.`, slope,
    [`Mean x = 2.5, so x gaps are -1.5, -0.5, 0.5, 1.5`, `Sum of (x gap) x y = ${n(slope * 5)}`, `Sum of (x gap)^2 = 5`, `Slope = ${n(slope * 5)} / 5 = ${slope.toFixed(2)}`],
    { trap: 'Joining only the first and last points throws data away.' });
});

q('re-explained', 'lab', 'research', 2, (r) => {
  const rho = int(r, 5, 60) / 100 * one(r, [-1, 1]);
  return dp(2, `A signal has correlation ${n(rho)} with tomorrow's return. What percentage of the return's variance does a straight-line fit on it explain? 2 d.p.`, rho * rho * 100,
    [`R^2 = correlation squared`, `(${n(rho)})^2 = ${(rho * rho).toFixed(4)}`, `= ${(rho * rho * 100).toFixed(2)}%`],
    { unit: '%', trap: `${n(Math.abs(rho) * 100)}% reads the correlation itself as a share of variance.` });
});

q('re-replicate', 'lab', 'research', 5, (r) => {
  const base = one(r, [2, 5, 10, 20]), power = one(r, [50, 60, 70, 80]), fp = one(r, [5, 10]);
  const good = base / 100 * (power / 100) ** 2, bad = (1 - base / 100) * (fp / 100) ** 2;
  const p = good / (good + bad);
  return dp(3, `${base}% of ideas are real. A test passes a real one ${power}% of the time, a dud ${fp}%. One idea passes on two independent data sets. P(real)? 3 d.p.`, p,
    [`Real and passes twice: ${n(base / 100)} x ${n(power / 100)}^2 = ${good.toFixed(5)}`, `Dud and passes twice: ${n(1 - base / 100)} x ${n(fp / 100)}^2 = ${bad.toFixed(5)}`, `${good.toFixed(5)} / ${(good + bad).toFixed(5)} = ${p.toFixed(3)}`],
    { trap: 'Base rates matter: a rare true idea needs more than one lucky pass.' });
});

// =====================================================================
// lookup
// =====================================================================
const byId = new Map(BANK.map((g) => [g.id, g]));

export function ask(id, seed) {
  const g = byId.get(id);
  if (!g) throw new Error(`no question with id ${id}`);
  const made = g.make(mulberry32((hash(id) ^ Math.imul(seed >>> 0, 0x9e3779b1)) >>> 0));
  if (made.trap === undefined) delete made.trap;
  return { id, room: g.room, skill: g.skill, level: g.level, seed, ...made };
}

export function pick({ skill, level, seed = 0, avoid = [] } = {}) {
  const pool = BANK.filter((g) => (skill === undefined || g.skill === skill) && (level === undefined || g.level === level));
  if (!pool.length) return null;
  const skip = new Set(avoid);
  const fresh = pool.filter((g) => !skip.has(g.id));
  const from = fresh.length ? fresh : pool; // everything seen: repeats are allowed again
  return ask(one(mulberry32((seed >>> 0) ^ 0x5eed), from).id, seed);
}
