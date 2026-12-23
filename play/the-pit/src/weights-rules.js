// The weights room's maths: speed arithmetic, number sequences and heavy sets. Pure: no drawing, no clock of its own.
// Everything random comes from a seed, so tests can replay it.
import { BANK, pick } from './questions.js';

export function mulberry(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const one = (r, list) => list[Math.floor(r() * list.length)];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const tidy = x => Number(x.toFixed(6)); // 0.1 + 0.2 is 0.3 here
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;

// ---------- what the player types
/** '3/8', '-12', '.5' -> a number, or null while it is not one yet ('', '-', '3/', '1/0'). */
export function parseEntry(s) {
  const m = /^(-?)(\d+\.?\d*|\.\d+)(?:\/(\d+\.?\d*|\.\d+))?$/.exec(s); if (!m) return null;
  const v = Number(m[2]) / (m[3] === undefined ? 1 : Number(m[3]));
  return Number.isFinite(v) ? (m[1] && v ? -v : v) : null;
}
/** The entry after one more key. Ignores keys that could never lead to a number. */
export function typeKey(s, ch) {
  if (ch === 'back') return s.slice(0, -1);
  if (ch === '-') return s.startsWith('-') ? s.slice(1) : '-' + s; // flips the sign, wherever you are
  if (s.length >= 9) return s;
  if (ch === '.') return /\.\d*$/.test(s) ? s : s + '.';
  if (ch === '/') return /^-?\d+$/.test(s) ? s + '/' : s;
  return s + ch;
}

// =====================================================================
// 1. SPEED BENCH
// =====================================================================
const LABEL = {
  add: 'Adding', sub: 'Taking away', tables: 'Times tables', times1: 'Times one digit', times2: 'Two digits x two digits',
  div: 'Dividing', dec: 'Decimals', frac: 'Fractions', pct: 'Percentages',
};
export const typeName = t => LABEL[t];
export const TIPS = {
  add: 'Round one number, add, then mend the rounding.',
  sub: 'Take away a round number, then give back the extra.',
  tables: 'Lean on 5 and 10, then add or take a bit.',
  times1: 'Split off the tens. Biggest piece first.',
  times2: 'Move one number to a round ten, then correct.',
  div: 'Halve both sides, or take out a big round chunk.',
  dec: 'Forget the points. Put them back at the end.',
  frac: 'Of: divide first, then times. Sums: match the bottoms.',
  pct: 'Find 10%, then build it from tens, fives and ones.',
};

const whole = (type, text, answer, more) => ({ type, text, answer: tidy(answer), show: String(tidy(answer)), ...more });
const plus = (r, lo, hi, lo2, hi2) => { const a = int(r, lo, hi), b = int(r, lo2, hi2); return whole('add', `${a} + ${b}`, a + b, { a, b }); };
const minus = (r, lo, hi, lo2, hi2) => { const a = int(r, lo, hi), b = int(r, lo2, hi2); return whole('sub', `${a} - ${b}`, a - b, { a, b }); };
const times = (type, a, b) => whole(type, `${a} x ${b}`, a * b, { a, b });
const over = (b, q) => whole('div', `${b * q} / ${b}`, q, { a: b * q, b });
const percent = (p, of) => whole('pct', `${p}% of ${of}`, p * of / 100, { p, of });
const partOf = (r, den, k) => { const num = coprime(r, den); return whole('frac', `${num}/${den} of ${den * k}`, num * k, { num, den, of: den * k }); };
function coprime(r, den) { let n; do n = int(r, 1, den - 1); while (gcd(n, den) > 1); return n; }
function decimals(r, op, a, da, b, db) { // a and b are whole numbers; da and db say how many places the point moves
  const x = tidy(a / 10 ** da), y = tidy(b / 10 ** db), answer = op === 'x' ? x * y : x + y;
  return whole('dec', `${x} ${op} ${y}`, answer, { op, a, b, x, y });
}
function fractionSum(r, dens) {
  let b, d; do { b = one(r, dens); d = one(r, dens); } while (b === d);
  let a = coprime(r, b), c = coprime(r, d), op = r() < .5 ? '+' : '-';
  if (op === '-' && a * d < c * b) [a, b, c, d] = [c, d, a, b];
  const top = op === '+' ? a * d + c * b : a * d - c * b, g = gcd(top, b * d), num = top / g, den = b * d / g;
  return { type: 'frac', text: `${a}/${b} ${op} ${c}/${d}`, answer: num / den, show: den === 1 ? `${num}` : `${num}/${den}`, op, a, b, c, d };
}
const notTen = (r, lo, hi) => { let n; do n = int(r, lo, hi); while (n % 10 === 0); return n; };

// type, first level, last level, par seconds, maker. Par is a brisk but human time; the bar sinks one push for each par.
const DRILLS = [
  ['add', 1, 2, 4, r => plus(r, 12, 59, 3, 9)], ['add', 2, 4, 6, r => plus(r, 23, 98, 14, 79)],
  ['add', 5, 7, 8, r => plus(r, 124, 789, 27, 98)], ['add', 7, 10, 10, r => plus(r, 236, 898, 125, 789)],
  ['sub', 1, 2, 4, r => minus(r, 21, 69, 3, 9)], ['sub', 2, 4, 7, r => minus(r, 61, 99, 13, 58)],
  ['sub', 5, 7, 9, r => minus(r, 131, 720, 28, 99)], ['sub', 7, 10, 10, r => minus(r, 24, 480, 125, 790)], // often below zero
  ['tables', 1, 2, 4, r => times('tables', int(r, 2, 9), int(r, 2, 9))], ['tables', 3, 5, 5, r => times('tables', int(r, 6, 12), int(r, 6, 12))],
  ['times1', 3, 5, 8, r => times('times1', notTen(r, 13, 49), int(r, 3, 9))], ['times1', 5, 8, 9, r => times('times1', notTen(r, 51, 99), int(r, 4, 9))],
  ['times2', 6, 7, 13, r => times('times2', int(r, 11, 25), int(r, 11, 19))], ['times2', 8, 10, 18, r => times('times2', notTen(r, 21, 99), notTen(r, 21, 99))],
  ['div', 1, 3, 5, r => over(int(r, 2, 9), int(r, 3, 12))], ['div', 4, 6, 9, r => over(int(r, 3, 9), notTen(r, 13, 60))],
  ['div', 7, 10, 14, r => over(notTen(r, 12, 36), notTen(r, 12, 48))],
  ['dec', 4, 6, 7, r => decimals(r, '+', notTen(r, 12, 99), 1, notTen(r, 105, 899), 2)], ['dec', 5, 7, 7, r => decimals(r, 'x', int(r, 2, 9), 1, int(r, 3, 12), 0)],
  ['dec', 8, 10, 14, r => decimals(r, 'x', notTen(r, 12, 49), int(r, 1, 2), int(r, 4, 24), 0)],
  ['frac', 3, 6, 7, r => partOf(r, one(r, [3, 4, 5, 6, 8]), int(r, 3, 12))], ['frac', 6, 8, 12, r => fractionSum(r, [2, 3, 4, 5, 6])],
  ['frac', 8, 10, 16, r => fractionSum(r, [3, 4, 5, 6, 8, 9, 12])],
  ['pct', 3, 5, 6, r => percent(one(r, [10, 20, 25, 50, 75]), 20 * int(r, 2, 18))], ['pct', 5, 7, 9, r => percent(5 * int(r, 1, 19), 20 * int(r, 3, 24))],
  ['pct', 8, 10, 13, r => percent(int(r, 3, 96), 50 * int(r, 2, 16))],
].map(([type, from, to, par, make]) => ({ type, from, to, par, make }));

export const SPEED_TOP = 10;
/** One question. last: the type just asked, which is not asked twice running. */
export function drill(r, level, last) {
  const drillsNow = DRILLS.filter(d => d.from <= level && level <= d.to && d.type !== last);
  const type = one(r, [...new Set(drillsNow.map(d => d.type))]), d = one(r, drillsNow.filter(x => x.type === type));
  return { ...d.make(r), par: d.par, level };
}

const near = n => { const step = n >= 100 ? 100 : 10; return Math.max(step, Math.round(n / step) * step); }; // the friendly number next door
/** The fast way for this very question. Every line is a true statement "left = right", so tests can evaluate both sides. */
export function shortcut(q) {
  const { a, b, answer } = q;
  if (q.type === 'add' || q.type === 'sub') {
    const s = q.type === 'add' ? 1 : -1, round = near(b), first = a + s * round, mend = answer - first;
    const start = `${a} ${s > 0 ? '+' : '-'} ${round} = ${first}`;
    return mend ? [start, `${first} ${mend > 0 ? '+' : '-'} ${Math.abs(mend)} = ${answer}`] : [start];
  }
  if (q.type === 'tables') return tableTrick(Math.max(a, b), Math.min(a, b));
  if (q.type === 'times1') return [`${a - a % 10} x ${b} = ${(a - a % 10) * b}`, `${a % 10} x ${b} = ${(a % 10) * b}`, `${(a - a % 10) * b} + ${(a % 10) * b} = ${answer}`];
  if (q.type === 'times2') return timesTrick(a, b);
  if (q.type === 'div') return divideTrick(a, b);
  if (q.type === 'dec') return decimalTrick(q);
  if (q.type === 'pct') return percentTrick(q);
  if (q.of) return [`${q.of} / ${q.den} = ${q.of / q.den}`, ...(q.num === 1 ? [] : [`${q.of / q.den} x ${q.num} = ${answer}`])];
  const l = q.b * q.d / gcd(q.b, q.d), top = a * l / b, top2 = q.c * l / q.d; // lowest shared bottom
  return [`${a}/${b} = ${top}/${l}`, `${q.c}/${q.d} = ${top2}/${l}`, `${top}/${l} ${q.op} ${top2}/${l} = ${q.show}`];
}
/**
 * The quick way in one line, for right after a miss. Always 'left = right' (sometimes with a middle), and every side is equal.
 * Squares next to a ten: 29 x 29 = 30 x 30 - 59, because (t - d)^2 = t^2 - (2td - d^2), and 2 x 30 x 1 - 1 = 59.
 */
export function quick(q) {
  const { a, b, answer: n, show } = q, sg = (x, k) => `${x > 0 ? '+' : '-'} ${k(Math.abs(x))}`;
  if (q.type === 'add' || q.type === 'sub') { const s = q.type === 'add' ? 1 : -1, t = near(b), mend = s * (b - t), u = a % 10, over = s > 0 ? u + b - 10 : b - u, op = s > 0 ? '+' : '-', first = b - over;
    if (s < 0 && a <= 10) return `${b} + ${n} = ${a}`;
    if (b < 9 && over <= 0 && a > 10) return u ? `${a - u} + ${u} ${op} ${b} = ${n}` : `${a} ${op} ${b} = ${n}`;
    if (b < 9 && u && over > 0) return `${a} ${op} ${first} ${op} ${over} = ${n}`;
    return `${a} ${s > 0 ? '+' : '-'} ${t}${mend ? ` ${mend > 0 ? '+' : '-'} ${Math.abs(mend)}` : ''} = ${n}`; }
  if (q.type === 'tables') {
    const hi = Math.max(a, b), lo = Math.min(a, b);
    if (hi === 10) return `${lo} with a 0 on the end = ${n}`; if (lo === 2) return `${hi} + ${hi} = ${n}`;
    if (hi >= 8) return `10 x ${lo} ${sg(hi - 10, d => (d === 1 ? lo : `${d} x ${lo}`))} = ${n}`;
    if (lo === 5) return `${hi} x 10 / 2 = ${n}`; if (lo > 5) return `${hi} x 5 + ${hi * (lo - 5)} = ${n}`;
    return lo === 3 ? `${2 * hi} + ${hi} = ${n}` : `${2 * hi} + ${2 * hi} = ${n}`;
  }
  if (q.type === 'times1') { const t = near(a), d = a - t; return `${t} x ${b} ${sg(d, k => k * b)} = ${n}`; }
  if (q.type === 'times2') {
    const m = (a + b) / 2, d = Math.abs(a - b) / 2, t = Math.round(a / 10) * 10, off = Math.abs(a - t);
    if (a === b && off) return off > 2 ? `${a - off} x ${a + off} + ${off} x ${off} = ${n}` : `${t} x ${t} ${a < t ? '-' : '+'} ${Math.abs(n - t * t)} = ${n}`;
    if (m % 10 === 0 && d > 0 && d <= 12) return `${m} x ${m} - ${d} x ${d} = ${n}`;
    const gap = x => Math.abs(x - Math.round(x / 10) * 10), [x, y] = gap(b) < gap(a) ? [b, a] : [a, b], r = Math.round(x / 10) * 10;
    return x === r ? `${r / 10} x ${y}, then a 0 = ${n}` : `${r} x ${y} ${sg(x - r, k => k * y)} = ${n}`;
  }
  if (q.type === 'div') { const tens = n - n % 10; return n > 10 && n % 10 ? `${tens} + ${a - b * tens} / ${b} = ${n}` : `${b} x ${n} = ${a}`; }
  if (q.type === 'dec') return q.op === '+' ? `(${tidy(q.x * 100)} + ${tidy(q.y * 100)}) / 100 = ${n}` : `${a} x ${b} / ${Math.round(a / q.x)} = ${n}`;
  if (q.type === 'pct') {
    const { p, of } = q; if (p === 50 || p === 25) return `${of} / ${100 / p} = ${n}`; if (p === 75) return `${of} - ${of / 4} = ${n}`;
    const t = p - p % 10, five = p % 10 >= 5 ? 5 : 0, bits = [t, five, p % 5].filter(Boolean);
    return p === 10 ? `${of} / 10 = ${n}` : bits.length === 1 && t ? `${p / 10} x ${tidy(of / 10)} = ${n}` : bits.length === 1 && five ? `Half of ${tidy(of / 10)} = ${n}` : `${bits.map(k => `${k}%`).join(' + ')}: ${bits.map(k => tidy(k * of / 100)).join(' + ')} = ${n}`;
  }
  if (q.of) return q.num === 1 ? `${q.of} / ${q.den} = ${n}` : `${q.of} / ${q.den} x ${q.num} = ${n}`;
  const l = q.b * q.d / gcd(q.b, q.d); return `${a * l / q.b}/${l} ${q.op} ${q.c * l / q.d}/${l} = ${show}`;
}
function tableTrick(a, b) { // b is the smaller one
  if (b === 2) return [`${a} + ${a} = ${2 * a}`];
  if (a >= 8 && a !== 10) {
    const d = a - 10;
    return [`10 x ${b} = ${10 * b}`, `${10 * b} ${d > 0 ? '+' : '-'} ${Math.abs(d) === 1 ? '' : `${Math.abs(d)} x `}${b} = ${a * b}`];
  }
  if (a === 10) return [`10 x ${b} = ${10 * b}`];
  if (b === 5) return [`${a} x 10 / 2 = ${5 * a}`];
  if (b > 5) return [`${a} x 5 = ${5 * a}`, `${5 * a} + ${a} x ${b - 5} = ${a * b}`];
  return [`${a} x 2 = ${2 * a}`, b === 3 ? `${2 * a} + ${a} = ${3 * a}` : `${2 * a} x 2 = ${4 * a}`];
}
function timesTrick(a, b) {
  const m = (a + b) / 2, d = Math.abs(a - b) / 2;
  if (m % 10 === 0 && d > 0 && d <= 12) return [`${a} x ${b} = ${m} x ${m} - ${d} x ${d}`, `${m * m} - ${d * d} = ${a * b}`]; // (m-d)(m+d) = m^2 - d^2
  const gap = n => Math.abs(n - Math.round(n / 10) * 10);
  if (a === b && gap(a)) { const t = Math.round(a / 10) * 10; if (gap(a) < 3) return [`${t} x ${t} = ${t * t}`, `${t * t} ${a < t ? '-' : '+'} ${Math.abs(a * a - t * t)} = ${a * a}`]; const k = gap(a); return [`${a - k} x ${a + k} = ${(a - k) * (a + k)}`, `${(a - k) * (a + k)} + ${k} x ${k} = ${a * a}`]; } // a square: 29 x 29 is 30 x 30 less 59
  if (gap(b) < gap(a)) [a, b] = [b, a]; // round the one that is already close to a ten
  const t = Math.round(a / 10) * 10, off = a - t;
  if (!off) return [`${t / 10} x ${b} = ${t / 10 * b}`, `${t / 10 * b} x 10 = ${a * b}`];
  return [`${t} x ${b} = ${t * b}`, `${Math.abs(off)} x ${b} = ${Math.abs(off) * b}`, `${t * b} ${off > 0 ? '+' : '-'} ${Math.abs(off) * b} = ${a * b}`];
}
function divideTrick(a, b) {
  const q = a / b;
  if (b % 2 === 0 && a % 2 === 0 && b > 3) {
    const out = [`${a} / ${b} = ${a / 2} / ${b / 2}`];
    return b / 2 > 9 ? [...out, ...chunk(a / 2, b / 2)] : [...out, `${a / 2} / ${b / 2} = ${q}`];
  }
  return q > 10 ? chunk(a, b) : [`${b} x ${q} = ${a}`];
}
function chunk(a, b) {
  const q = a / b, tens = q - q % 10;
  return q % 10 ? [`${b} x ${tens} = ${b * tens}`, `${a} - ${b * tens} = ${a - b * tens}`, `${tens} + ${a - b * tens} / ${b} = ${q}`] : [`${b} x ${q} = ${a}`];
}
function decimalTrick({ op, a, b, x, y, answer }) {
  if (op === '+') { const p = x * 100, q = y * 100; return [`${tidy(p)} + ${tidy(q)} = ${tidy(p + q)}`, `${tidy(p + q)} / 100 = ${answer}`]; }
  return [`${a} x ${b} = ${a * b}`, `${a * b} / ${Math.round(a / x)} = ${answer}`];
}
function percentTrick({ p, of, answer }) {
  if (p === 25 || p === 50) return [`${of} / ${100 / p} = ${answer}`];
  if (p === 75) return [`${of} / 4 = ${of / 4}`, `${of} - ${of / 4} = ${answer}`];
  const ten = tidy(of / 10), t = Math.floor(p / 10), five = p % 10 >= 5 ? 1 : 0, ones = p % 5, out = [`10% of ${of} = ${ten}`], bits = [];
  if (t > 1) out.push(`${10 * t}% of ${of} = ${tidy(t * ten)}`);
  if (t) bits.push(tidy(t * ten));
  if (five) { out.push(`5% of ${of} = ${tidy(ten / 2)}`); bits.push(tidy(ten / 2)); }
  if (ones) { out.push(`${ones}% of ${of} = ${tidy(ones * of / 100)}`); bits.push(tidy(ones * of / 100)); }
  return bits.length > 1 ? [...out, `${bits.join(' + ')} = ${answer}`] : out;
}

export const kilos = level => 20 + 10 * level;
export const isRight = (q, x) => x !== null && Math.abs(x - q.answer) <= (q.type === 'frac' ? .0051 : 1e-7); // two places will do for a fraction: .33 for 1/3

const PUSH = .36, DROP = .18, UP_AFTER = 3;
const KIND = [1, .7, .85]; // the bar sinks slower on levels 1 and 2, while your fingers find the keys
/**
 * Two minutes under the bar. height runs from 0 (on your chest) to 1 (locked out).
 * Answering at exactly par speed holds the bar level: a right answer lifts it by PUSH, and it sinks PUSH for every par seconds.
 * Difficulty is a staircase: up a level after three right in a row, down one after a miss. It settles where p^3 = 1/2, so p = 79% right.
 */
export function createSpeed(seed, level = 1, seconds = 120) {
  const r = mulberry(seed);
  const g = {
    left: seconds, height: .62, level: clamp(Math.round(level), 1, SPEED_TOP), streak: 0, bestStreak: 0,
    reps: 0, kg: 0, log: [], over: false, q: null, spent: 0,
    get asked() { return g.log.length; },
    get topLevel() { return Math.max(g.level, ...g.log.map(x => x.q.level)); },
    /** Returns what just happened: 'spot' when the bar reaches your chest, 'over' at the bell, else null. */
    update(dt) {
      if (g.over) return null;
      g.left = Math.max(0, g.left - dt); g.spent += dt; g.height -= PUSH / g.q.par * dt * (KIND[g.q.level] || 1);
      if (g.left === 0) { g.over = true; return 'over'; }
      if (g.height > 0) return null;
      miss(null); g.height = .5; return 'spot';
    },
    answer(x) {
      if (g.over) return null;
      if (!isRight(g.q, x)) { miss(x); g.height = Math.max(.12, g.height - DROP); return 'wrong'; }
      g.log.push({ q: g.q, secs: g.spent, right: true }); g.reps += 1; g.kg += kilos(g.level); g.streak += 1;
      g.bestStreak = Math.max(g.bestStreak, g.streak); g.height = Math.min(1, g.height + PUSH);
      const up = g.streak % UP_AFTER === 0 && g.level < SPEED_TOP; if (up) g.level += 1;
      next(); return up ? 'plate' : 'rep';
    },
  };
  const next = () => { g.q = drill(r, g.level, g.q?.type); g.spent = 0; };
  function miss(x) { g.log.push({ q: g.q, secs: g.spent, right: false, yours: x }); g.streak = 0; g.level = Math.max(1, g.level - 1); next(); }
  next(); return g;
}

/** The review: the two types you were slowest at for their par, each with the example that took longest (a miss beats a slow one). */
export function speedReview(g, seconds = 120) {
  const kinds = [...new Set(g.log.map(x => x.q.type))].map(type => {
    const all = g.log.filter(x => x.q.type === type), slow = x => x.secs / x.q.par + (x.right ? 0 : 1); // a miss costs one extra par
    const worst = all.reduce((a, b) => (slow(b) > slow(a) ? b : a));
    return { type, count: all.length, missed: all.filter(x => !x.right).length, secs: mean(all.map(x => x.secs)), par: mean(all.map(x => x.q.par)), slow: mean(all.map(slow)), worst };
  });
  const right = g.log.filter(x => x.right).length;
  return {
    reps: g.reps, perMinute: right / (seconds / 60), accuracy: g.log.length ? right / g.log.length : 0,
    slowest: kinds.sort((a, b) => b.slow - a.slow).slice(0, 2),
  };
}

// =====================================================================
// 2. NEXT ON THE BELL: number sequences
// =====================================================================
// Each family can make a sequence and can also try to explain any list of numbers (fit). A sequence is only used when no other
// family explains the numbers on show, so there is one right answer among the rules in this room.
const gaps = s => s.slice(1).map((v, i) => v - s[i]);
const same = list => list.every(v => v === list[0]);
const sg = n => (n < 0 ? `- ${-n}` : `+ ${n}`), step = n => (n < 0 ? `${n}` : `+${n}`);
const isPrime = n => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
const PRIMES = Array.from({ length: 200 }, (_, i) => i).filter(isPrime);
const POWERS = { squares: n => n * n, cubes: n => n ** 3, primes: n => PRIMES[n - 1] };
const digitSum = n => String(Math.abs(n)).split('').reduce((a, d) => a + Number(d), 0);
const turned = n => Number(String(n).split('').reverse().join(''));

/** fit(terms) -> { next, rule } or null. The rule is what Big Lot tells you after a miss. */
export const FITS = {
  diff(s) {
    const d = gaps(s); if (!same(d) || !d[0]) return null;
    return { next: s.at(-1) + d[0], rule: `Every step is ${step(d[0])}.` };
  },
  second(s) {
    const d = gaps(s), dd = gaps(d); if (!same(dd) || !dd[0]) return null;
    const g = d.at(-1) + dd[0];
    return { next: s.at(-1) + g, rule: `Look at the gaps: ${d.map(step).join(', ')}. They change by ${step(dd[0])} each time, so the next is ${step(g)}.` };
  },
  mix(s) {
    if (s.length < 6) return null;
    const a = s.filter((_, i) => i % 2 === 0), b = s.filter((_, i) => i % 2), da = gaps(a), db = gaps(b);
    if (!same(da) || !same(db)) return null;
    const mine = s.length % 2 ? b : a, d = s.length % 2 ? db[0] : da[0];
    return { next: mine.at(-1) + d, rule: `Two lines taking turns: ${a.join(', ')} (${step(da[0])}) and ${b.join(', ')} (${step(db[0])}).` };
  },
  mul(s) { // x -> m x + c
    const m = (s[2] - s[1]) / (s[1] - s[0]), c = s[1] - m * s[0];
    if (!Number.isInteger(m) || Math.abs(m) < 2 || !s.slice(1).every((v, i) => v === m * s[i] + c)) return null;
    return { next: m * s.at(-1) + c, rule: `Times ${m}${c ? `, then ${sg(c)}` : ''}, every step.` };
  },
  power(s) { // primes with something added can start in two places (gaps 2, 4, 2, 4 come up twice), so look for them all
    const all = [];
    for (const kind in POWERS) for (let n = 1; n <= 24; n++) {
      const f = POWERS[kind], c = s[0] - f(n); if (!s.every((v, i) => v === f(n + i) + c)) continue;
      const k = n + s.length, name = kind === 'primes' ? 'Primes' : kind === 'cubes' ? 'Cubes' : 'Squares';
      const base = kind === 'primes' ? `the next prime is ${f(k)}` : `${k}${kind === 'cubes' ? ' cubed' : ' squared'} is ${f(k)}`;
      all.push({ next: f(k) + c, kind, rule: `${name}${c ? `, each ${sg(c)}` : ''}: ${base}${c ? `, so ${f(k) + c}` : ''}.` });
    }
    return all.length && all.every(x => x.next === all[0].next) ? all[0] : null;
  },
  fib(s) {
    if (!s.slice(2).every((v, i) => v === s[i] + s[i + 1])) return null;
    return { next: s.at(-1) + s.at(-2), rule: `Each one is the two before it, added: ${s.at(-2)} ${sg(s.at(-1))}.` };
  },
  turns(s) { // two operations taking turns, at least one of them a times
    const ops = [0, 1].map(k => {
      const pairs = s.slice(1).map((v, i) => [s[i], v]).filter((_, i) => i % 2 === k); if (pairs.length < 2) return null;
      const d = pairs[0][1] - pairs[0][0], m = pairs[0][1] / pairs[0][0];
      if (pairs.every(([a, b]) => b - a === d)) return { f: x => x + d, name: step(d) };
      if (Number.isInteger(m) && Math.abs(m) > 1 && pairs.every(([a, b]) => b === a * m)) return { f: x => x * m, name: `times ${m}`, times: true };
      return null;
    });
    if (!ops[0] || !ops[1] || !(ops[0].times || ops[1].times) || ops[0].name === ops[1].name) return null;
    const now = ops[(s.length - 1) % 2];
    return { next: now.f(s.at(-1)), rule: `Two moves taking turns: ${ops[0].name}, then ${ops[1].name}. Next is ${now.name}.` };
  },
  digits(s) {
    const last = s.at(-1); if (s.some(v => v < 0)) return null;
    if (s.slice(1).every((v, i) => v === s[i] + digitSum(s[i]))) return { next: last + digitSum(last), rule: `Add its own digits each time: ${last} + ${String(last).split('').join(' + ')}.` };
    if (s.slice(1).every((v, i) => v === s[i] + turned(s[i]))) return { next: last + turned(last), rule: `Add the number written backwards: ${last} + ${turned(last)}.` };
    return null;
  },
};
export const fits = terms => Object.entries(FITS).map(([family, f]) => ({ family, fit: f(terms) })).filter(x => x.fit);

const run = (x, n, f) => { const s = [x]; while (s.length < n) s.push(f(s.at(-1), s.length - 1)); return s; };
const nonZero = (r, lo, hi) => { let n; do n = int(r, lo, hi); while (!n); return n; };
// family, first level, last level, how many terms to show, maker of all of them plus the answer
const MAKES = [
  ['diff', 1, 1, 5, r => { const d = nonZero(r, -9, 12); return run(int(r, 5, 70), 6, x => x + d); }],
  ['diff', 2, 3, 5, r => { const d = one(r, [-1, 1]) * int(r, 11, 29); return run(int(r, 20, 140), 6, x => x + d); }],
  ['mul', 1, 2, 5, r => { const m = int(r, 2, 3); return run(int(r, 1, 6), 6, x => x * m); }],
  ['second', 2, 4, 5, r => { const d = int(r, 1, 6), k = int(r, 1, 4); return run(int(r, 1, 20), 6, (x, i) => x + d + k * i); }],
  ['second', 5, 8, 5, r => { const d = int(r, -12, 14), k = nonZero(r, -7, 7); return run(int(r, 10, 90), 6, (x, i) => x + d + k * i); }],
  ['fib', 2, 5, 6, r => { const a = int(r, 1, 7), b = int(r, 2, 11); return run([a, b], 6, ([p, q]) => [q, p + q]).map(p => p[0]).concat(0); }],
  ['mix', 3, 8, 7, (r, level) => {
    const hard = level > 4, a = int(r, 2, 40), b = int(r, 20, 90), d = nonZero(r, 2, hard ? 13 : 6), e = nonZero(r, hard ? -13 : -6, hard ? 13 : 6);
    return Array.from({ length: 8 }, (_, i) => (i % 2 ? b + e * (i >> 1) : a + d * (i >> 1)));
  }],
  ['mul', 3, 8, 5, (r, level) => { const m = one(r, level > 5 ? [-2, 2, 3, 4] : [2, 3]), c = nonZero(r, -6, 7); return run(int(r, 2, 9), 6, x => m * x + c); }],
  ['power', 3, 5, 5, r => { const n = int(r, 1, 7), c = int(r, -5, 6), f = POWERS[one(r, ['squares', 'primes'])]; return Array.from({ length: 6 }, (_, i) => f(n + i) + c); }],
  ['power', 6, 8, 5, r => { const n = int(r, 1, 6), c = nonZero(r, -9, 9), f = POWERS[one(r, ['cubes', 'primes', 'squares'])]; return Array.from({ length: 6 }, (_, i) => f(n + i) + c); }],
  ['turns', 4, 8, 6, (r, level) => {
    const m = one(r, level > 6 ? [2, 3, -2] : [2, 3]), d = nonZero(r, -9, 9), first = r() < .5;
    return run(int(r, 2, 9), 7, (x, i) => ((i % 2 === 0) === first ? x * m : x + d));
  }],
  ['digits', 5, 8, 6, (r, level) => { const back = level > 6 && r() < .5; return run(int(r, 11, 80), 7, x => x + (back ? turned(x) : digitSum(x))); }],
].map(([family, from, to, show, make]) => ({ family, from, to, show, make }));
export const BELL_TOP = 8, MOST = 3000;

/** Numbers small enough to do in your head, explained by the intended family and by no other. n^2 + c really is both of its two. */
function honest(family, terms) {
  const found = fits(terms), mine = found.find(f => f.family === family); if (!mine || new Set(terms).size < terms.length) return null;
  const twin = f => mine.fit.kind === 'squares' && f.family === 'second' && f.fit.next === mine.fit.next;
  if (!found.every(f => f === mine || twin(f))) return null;
  return [...terms, mine.fit.next].every(v => Math.abs(v) <= MOST) ? mine.fit : null;
}
export function sequence(r, level, last) {
  const list = MAKES.filter(m => m.from <= level && level <= m.to), other = list.filter(m => m.family !== last);
  for (;;) {
    const m = one(r, other.length ? other : list), terms = m.make(r, level).slice(0, m.show), fit = honest(m.family, terms);
    if (fit) return { family: m.family, terms, answer: fit.next, rule: fit.rule, level };
  }
}

export const SWING = 2.4; // seconds from you, out and back
export const swingsFor = level => 8 + level; // 21 seconds at level 1, 38 at level 8
/** Ten bags. Two landed in a row makes the next one harder; a miss makes it easier. */
export function createBell(seed, level = 1, rounds = 10) {
  const r = mulberry(seed);
  const g = {
    rounds, round: 0, level: clamp(Math.round(level), 1, BELL_TOP), row: 0, landed: 0, log: [], q: null, left: 0, clock: 0, tries: 0, over: false, stopped: false,
    /** 'back' each time the bag returns, 'hit' when it returns once too often. */
    update(dt) {
      if (g.stopped || g.over) return null;
      const n = Math.floor(g.clock / SWING); g.clock += dt; if (Math.floor(g.clock / SWING) === n) return null;
      return cost(1) ? 'hit' : 'back';
    },
    answer(x) {
      if (g.stopped || g.over) return null;
      if (x === g.q.answer) { settle(true); return 'land'; }
      g.tries += 1; g.wrong = x; return cost(2) ? 'hit' : 'wrong';
    },
    next() {
      if (g.round >= rounds) { g.over = true; return; }
      g.round += 1; g.q = sequence(r, g.level, g.q?.family); g.left = swingsFor(g.level); g.clock = 0; g.tries = 0; g.wrong = null; g.stopped = false;
    },
  };
  const cost = n => { g.left = Math.max(0, g.left - n); if (!g.left) settle(false); return !g.left; };
  function settle(right) {
    g.stopped = true; g.log.push({ q: g.q, right, secs: g.clock, tries: g.tries, yours: g.wrong });
    if (right) { g.landed += 1; g.row += 1; if (g.row % 2 === 0) g.level = Math.min(BELL_TOP, g.level + 1); } else { g.row = 0; g.level = Math.max(1, g.level - 1); }
  }
  g.next(); return g;
}

// =====================================================================
// 3. HEAVY SETS: five from the question bank
// =====================================================================
export const SKILL_LIST = [...new Set(BANK.map(b => b.skill))];
export const MIXED = 'mixed';
/** Which of the player's six skill bars each one trains. */
export const TRAINS = {
  arithmetic: 'mental', sequences: 'mental', estimation: 'mental', probability: 'prob', 'expected-value': 'bets', 'bet-sizing': 'bets',
  'market-making': 'market', options: 'options', statistics: 'stats', research: 'stats',
};
export const plateKg = level => 5 * level;               // a level 3 question is a 15 kg plate, one on each side
export const setTarget = level => 45 + 25 * level;       // calm seconds: nothing happens when they run out
function pickNear(skill, level, seed, avoid) {           // not every skill has all five levels: take the nearest below, then above
  for (const l of [level, level - 1, level - 2, level + 1, level + 2]) { const q = pick({ skill, level: l, seed, avoid }); if (q) return q; }
  return pick({ skill, seed, avoid });
}
/** levels: { skill: 1..5 } from the save. avoid: ids seen lately. */
export function createSets(seed, skill, levels = {}, avoid = [], count = 5) {
  const r = mulberry(seed), order = SKILL_LIST.slice().sort(() => r() - .5), seen = avoid.slice(-20);
  const g = {
    skill, count, n: 0, levels: { ...levels }, log: [], q: null, secs: 0, kg: 0, waiting: false, over: false,
    update(dt) { if (!g.waiting && !g.over) g.secs += dt; },
    /** x is a typed number, or the index of a choice. */
    answer(x) {
      const right = x !== null && Math.abs(x - g.q.answer) <= g.q.tolerance, now = g.levels[g.q.skill] || 1;
      g.log.push({ q: g.q, right, yours: x, secs: g.secs }); g.waiting = true;
      if (right) g.kg += 2 * plateKg(g.q.level);
      g.levels[g.q.skill] = clamp(right ? Math.max(now, g.q.level) + (g.secs <= setTarget(g.q.level) ? 1 : .5) : now - 1, 1, 5);
      return right;
    },
    next() {
      if (g.n >= count) { g.over = true; return; }
      const s = skill === MIXED ? order[g.n % order.length] : skill;
      g.q = pickNear(s, Math.floor(g.levels[s] || 1), int(r, 0, 1e9), seen); seen.push(g.q.id); g.n += 1; g.secs = 0; g.waiting = false;
    },
  };
  g.next(); return g;
}
/** The question for the Film Room, where there are no buttons: a multiple choice brings its choices along. null if that will not fit. */
export function filmPrompt(q, most = 170) {
  if (!q.choices) return q.prompt.length <= most ? q.prompt : null;
  const all = `${q.prompt} (${q.choices.join(' / ')})`;
  return all.length <= most ? all : /\bwhich\b/i.test(q.prompt) || q.prompt.length > most ? null : q.prompt;
}
/** How a number reads on screen, with its unit. */
export function showAnswer(q, x = q.answer) {
  if (x === null || x === undefined) return 'nothing';
  if (q.choices) return q.choices[x];
  const s = Number(Math.abs(x).toFixed(4)).toLocaleString('en-GB', { minimumFractionDigits: q.unit === '$' && Number(x.toFixed(4)) % 1 ? 2 : 0, maximumFractionDigits: 4 }), sign = x < 0 ? '-' : '';
  return q.unit === '$' ? `${sign}$${s}` : `${sign}${s}${q.unit ? (q.unit === '%' ? '%' : ' ' + q.unit) : ''}`;
}
