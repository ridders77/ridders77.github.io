// The maths and rules of GLASS JAW (a boxing match where the sum is the punch) and THE EIGHTY (a practice arithmetic test).
// Pure: no drawing, no clock of its own. Everything random comes from a seed, so tests can replay it.
import { mulberry, drill, shortcut, quick, isRight, TIPS, typeName } from './weights-rules.js';
export { mulberry, isRight };

const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), one = (r, list) => list[Math.floor(r() * list.length)];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), tidy = x => Number(x.toFixed(6));
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const mean = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);

// ---------- which levels each type of sum exists at (weights-rules.js decides what they look like)
const SPAN = { add: [1, 10], sub: [1, 10], tables: [1, 5], times1: [3, 8], times2: [6, 10], div: [1, 10], dec: [4, 10], frac: [3, 10], pct: [3, 10] };
/** One sum of exactly this type, as near to this level as the type allows. */
export function sumOf(r, type, level) {
  const l = clamp(Math.round(level), ...SPAN[type]);
  for (;;) { const q = drill(r, l); if (q.type === type) return q; }
}

// =====================================================================
// 1. THE PUNCHES
// =====================================================================
export const KINDS = {
  jab: { name: 'JAB', what: 'ADD OR TAKE AWAY', deal: 4, take: 6 },
  hook: { name: 'HOOK', what: 'TIMES', deal: 6, take: 8 },
  upper: { name: 'UPPERCUT', what: 'BIG TIMES OR DIVIDE', deal: 10, take: 11 },
  feint: { name: 'FEINT', what: "IT'S A TRAP", deal: 7, take: 9 },
  hay: { name: 'HAYMAKER', what: 'WORTH A KNOCKDOWN', deal: 0, take: 0 },
};
/** Sums with a tempting wrong answer. trap: what a hurried person says. why: what went wrong, in one line. */
export const TRAPS = {
  order(r) { const a = int(r, 2, 9), b = int(r, 2, 9), c = int(r, 3, 9); return { text: `${a} + ${b} x ${c}`, answer: a + b * c, trap: (a + b) * c, why: `Times comes first: ${b} x ${c} = ${b * c}, then add ${a}.` }; },
  updown(r) { const p = one(r, [10, 20, 50]), n = 100 * int(r, 1, 6), up = n * (100 + p) / 100, x = up * (100 - p) / 100; return { text: `${n}, up ${p}%, down ${p}%`, answer: x, trap: n, why: `Up to ${up}. The fall is ${p}% of ${up}, not of ${n}.` }; },
  decimals(r) { const a = int(r, 2, 9), b = int(r, 2, 9); return { text: `${tidy(a / 10)} x ${tidy(b / 10)}`, answer: tidy(a * b / 100), trap: tidy(a * b / 10), why: `${a} x ${b} = ${a * b}, then two decimal places, one from each.` }; },
  half(r) { const n = int(r, 3, 15); return { text: `${n} / 0.5`, answer: 2 * n, trap: n / 2, why: `How many halves in ${n}? Two in every one.` }; },
  minus(r) { const a = int(r, 2, 12); let b; do b = int(r, 3, 15); while (b === a); return { text: `${a} - -${b}`, answer: a + b, trap: a - b, why: `Taking away a minus adds: ${a} + ${b}.` }; },
  borrow(r) { const a = 100 * int(r, 3, 9) + int(r, 1, 4), b = 100 * int(r, 1, 2) + 90 + int(r, 5, 9), h = b - b % 100 + 100; return { text: `${a} - ${b}`, answer: a - b, trap: a - b + 100, why: `Take ${h}, then give back ${h - b}: ${a - h} + ${h - b}.` }; },
  square(r) { const a = int(r, 2, 6), b = int(r, 2, 6); return { text: `(${a} + ${b}) squared`, answer: (a + b) ** 2, trap: a * a + b * b, why: `Add first: ${a + b} x ${a + b}. Squaring each one loses the middle.` }; },
  back(r) { const p = one(r, [20, 25, 50]), n = 4 * int(r, 2, 10), now = tidy(n * (100 - p) / 100); return { text: `${now} is ${p}% off what?`, answer: n, trap: tidy(now * (100 + p) / 100), why: `${now} is ${100 - p}% of the old price, so divide by ${tidy(1 - p / 100)}.` }; },
};
const TRAP_AT = { order: 1, minus: 1, borrow: 2, half: 2, square: 3, decimals: 3, updown: 4, back: 6 }; // first level for each
export function trapSum(r, level = 10, last) {
  const names = Object.keys(TRAPS).filter(k => TRAP_AT[k] <= Math.max(2, level) && k !== last), name = one(r, names);
  const q = TRAPS[name](r); return { type: 'trap', name, par: { updown: 11, back: 11, square: 7 }[name] || 7, level, show: String(q.answer), ...q };
}
/** Polly's hooks: a times table with one more term on the end. */
export function longHook(r, level) {
  const q = sumOf(r, 'tables', level), c = int(r, 2, 9), s = r() < .5 ? '+' : '-', answer = s === '+' ? q.answer + c : q.answer - c;
  return { ...q, type: 'chain', inner: q, text: `${q.text} ${s} ${c}`, answer, show: String(answer), par: q.par + 2.5, steps: [...shortcut(q), `${q.answer} ${s} ${c} = ${answer}`] };
}
/** How to do this very sum, as short lines. */
export const stepsOf = q => (q.why ? [q.why] : q.steps || shortcut(q));

/** The quick way in one line, for the corner between rounds. */
export const quickWay = q => q.why || (q.inner ? `${quick(q.inner)}, then ${q.text.split(' ').slice(-2).join(' ')} = ${q.answer}` : LABELLED.has(q.type) ? quick(q) : stepsOf(q)[0]);
const LABELLED = new Set(['add', 'sub', 'tables', 'times1', 'times2', 'div', 'dec', 'frac', 'pct']);
/**
 * The sums that cost you most. A miss costs the health it took (a wasted haymaker: the knockdown it was worth, counted as 20).
 * A right answer costs the damage lost by not being instant. Only misses, unless there are fewer than n of them.
 */
export const costly = (log, n = 2) => [...log].filter(l => l.cost > 0 && (!l.right || l.secs > l.q.par * .8)).sort((a, b) => a.right - b.right || b.cost - a.cost).slice(0, n);

export const HOOKS = level => (level > 5 ? ['tables', 'times1'] : level > 3 ? ['tables', 'tables', 'times1'] : ['tables']);
const UPPERS = level => (level >= 6 ? ['times2', 'div'] : ['div']);

// ---------- the four opponents. twist: the one thing that is different about fighting them.
export const OPPONENTS = {
  max: { hp: 100, ups: [45], hit: .85, pace: 1.7, lo: 1, hi: 5, mix: { jab: 6, hook: 4, upper: 1, feint: 1 }, twist: 'hat', twistName: 'HARD HAT', rule: 'Slow answers bounce off his hat: half damage once the bar is past halfway.' },
  cass: { hp: 130, ups: [65], hit: 1.6, pace: 1.35, lo: 2, hi: 7, mix: { jab: 4, hook: 4, upper: 2, feint: 4 }, twist: 'crash', twistName: 'THE CRASH', rule: 'In the last 15 seconds of a round every punch does double. Hers and yours.' },
  polly: { hp: 145, ups: [75], hit: 1.95, pace: 1.22, lo: 3, hi: 8, mix: { jab: 3, hook: 6, upper: 3, feint: 2 }, twist: 'term', twistName: 'ONE MORE TERM', rule: 'Her hooks have an extra bit on the end. Do the times first, then the bit.' },
  lemma: { hp: 160, ups: [90, 65], hit: 2.25, pace: 1.12, lo: 4, hi: 10, mix: { jab: 4, hook: 4, upper: 4, feint: 3 }, twist: 'once', twistName: 'SAID ONCE', rule: 'She shows each sum once, then it goes. Read it, hold it, solve it.' },
};
export const ORDER = Object.keys(OPPONENTS);
export const ROUNDS = 3, ROUND_SECS = 60, METER = 6, CRASH = 15, MY_UPS = [50, 35], SEEN = .45, SAMPLE = 3;

/**
 * One bout. The screen runs the clock with run(dt), asks for the next punch with deal(), and settles it with answer() or late().
 * Damage to them = base for the punch x (0.7 + 0.8 x share of the clock left): an instant answer hits twice as hard as a last-gasp one.
 * Difficulty: two right in a row is a level up, a miss is a level down. The clock is par x the opponent's pace x ease, and ease drifts to suit you.
 */
export function createBout(seed, key, { level = 1, ease = 1, ghost = null } = {}) {
  const r = mulberry(seed), O = OPPONENTS[key], pool = O.hp + O.ups.reduce((a, b) => a + b, 0), bag = [];
  let lastTrap = null, row = 0;
  const g = {
    mark: 0, // where this round starts in the log
    key, O, pool, you: 100, them: O.hp, meter: 0, round: 1, left: ROUND_SECS, clock: 0, level: clamp(Math.round(level), O.lo, O.hi), ease: clamp(ease, .75, 1.7),
    downs: { you: 0, them: 0 }, dealt: 0, taken: 0, streak: 0, bestStreak: 0, log: [], line: [0], punch: null, count: null, over: null, ghost,
    /** 0 to 1: how much of their whole health you have got through. This is what races the ghost. */
    get done() { return g.dealt / pool; },
    get crash() { return O.twist === 'crash' && g.left <= CRASH; },
    /** The ghost's share at this moment, or null with no best run. A run that ended early stays where it ended. */
    ghostAt(t = g.clock) { if (!ghost?.line?.length) return null; const l = ghost.line, i = t / SAMPLE, a = Math.floor(i); if (a >= l.length - 1) return ghost.p; return l[a] + (l[a + 1] - l[a]) * (i - a); },
    run(dt) {
      if (g.over || g.count) return null;
      g.left = Math.max(0, g.left - dt); g.clock += dt; while (g.line.length <= g.clock / SAMPLE) g.line.push(tidy(g.done));
      return g.left ? null : 'bell';
    },
    deal() {
      if (g.meter >= METER) { // your turn to swing: one harder sum, with time to do it
        const type = g.level >= 6 ? one(r, ['times2', 'times1']) : g.level >= 3 ? one(r, ['times1', 'div']) : one(r, ['tables', 'div']);
        const q = sumOf(r, type, g.level + 1); return (g.punch = { kind: 'hay', q, secs: tidy(q.par * O.pace * g.ease + 1.5) });
      }
      if (!bag.length) { for (const k in O.mix) for (let i = 0; i < O.mix[k]; i++) bag.push(k); for (let i = bag.length - 1; i > 0; i--) { const j = int(r, 0, i); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
      const kind = bag.pop(), q = kind === 'jab' ? sumOf(r, one(r, ['add', 'sub']), g.level) : kind === 'hook' ? (O.twist === 'term' ? longHook(r, g.level) : sumOf(r, one(r, HOOKS(g.level)), g.level))
        : kind === 'upper' ? sumOf(r, one(r, UPPERS(g.level)), Math.max(g.level, 2)) : trapSum(r, g.level, lastTrap);
      if (kind === 'feint') lastTrap = q.name;
      return (g.punch = { kind, q, secs: tidy(Math.max(3, q.par * O.pace * g.ease)) });
    },
    /** x: the number typed. used: seconds since the sum came up. */
    answer(x, used) {
      const p = g.punch, right = isRight(p.q, x), left = clamp(1 - used / p.secs, 0, 1); g.punch = null; if (!right) return fail(p, used, x);
      g.log.push({ q: p.q, kind: p.kind, right: true, secs: used }); g.streak += 1; g.bestStreak = Math.max(g.bestStreak, g.streak); row += 1;
      if (row % 2 === 0) g.level = Math.min(O.hi, g.level + 1); if (left > .5) g.ease = Math.max(.75, g.ease * .97);
      if (p.kind === 'hay') { g.meter = 0; g.log.at(-1).cost = 0; return { ...land(g.them), right, hay: true, left }; }
      const bounced = O.twist === 'hat' && left < .5; g.meter = Math.min(METER, g.meter + 1);
      const dmg = Math.max(1, Math.round(KINDS[p.kind].deal * (.7 + .8 * left) * (bounced ? .5 : 1) * (g.crash ? 2 : 1)));
      g.log.at(-1).cost = Math.max(0, Math.round(KINDS[p.kind].deal * 1.5) - Math.round(KINDS[p.kind].deal * (.7 + .8 * left) * (bounced ? .5 : 1)));
      return { ...land(dmg), right, left, bounced, crash: g.crash };
    },
    late(used = g.punch?.secs || 0) { const p = g.punch; g.punch = null; return fail(p, used, null); },
    /** The bell rang on an open sum: nobody pays for it. */
    cancel() { g.punch = null; },
    /** You are down. Three quick sums before the count of ten. */
    startCount() { g.count = { n: 0, need: 3, got: 0, per: g.downs.you > 1 ? 1.15 : 1.35, q: sumOf(r, one(r, ['add', 'tables']), 1), missed: 0 }; return g.count; },
    /** Returns 'out' when the count reaches ten. */
    tickCount(dt) { const c = g.count; c.n += dt / c.per; if (c.n < 10) return null; g.count = null; g.over = { won: false, by: 'ko' }; return 'out'; },
    /** 'up' when you make it. A wrong answer costs one count and a new sum. */
    rise(x) {
      const c = g.count, right = isRight(c.q, x); if (right) c.got += 1; else { c.n = Math.min(9.99, c.n + 1); c.missed += 1; }
      if (c.got === c.need) { g.count = null; g.you = MY_UPS[g.downs.you - 1]; return 'up'; }
      c.q = sumOf(r, one(r, ['add', 'sub', 'tables']), 1); return right ? 'right' : 'wrong';
    },
    themUp() { g.them = O.ups[g.downs.them - 1]; },
    /** After the bell. Returns false when that was the last round. */
    nextRound() {
      g.last = g.log.slice(g.mark); g.mark = g.log.length;
      if (g.round >= ROUNDS) { g.over = { won: g.dealt > g.taken, by: 'points' }; return false; }
      g.round += 1; g.left = ROUND_SECS; g.you = Math.min(100, g.you + 12); return true;
    },
    result() {
      const right = g.log.filter(l => l.right), secs = mean(right.map(l => l.secs)), t = Math.round(g.clock);
      return { won: !!g.over?.won, by: g.over?.by, right: right.length, asked: g.log.length, accuracy: g.log.length ? right.length / g.log.length : 0, secs, p: tidy(g.done), t, line: [...g.line, tidy(g.done)], dealt: g.dealt, taken: g.taken, misses: g.log.filter(l => !l.right) };
    },
  };
  function land(n) {
    n = Math.min(n, g.them); g.them -= n; g.dealt += n; if (g.them > 0) return { to: 'them', dmg: n };
    g.downs.them += 1; const ko = g.downs.them > O.ups.length; if (ko) g.over = { won: true, by: 'ko' }; return { to: 'them', dmg: n, down: true, ko };
  }
  function fail(p, used, x) {
    g.log.push({ q: p.q, kind: p.kind, right: false, secs: used, yours: x, cost: 20 }); g.streak = 0; row = 0; const slow = x === null, bit = p.q.trap !== undefined && x === p.q.trap;
    g.level = Math.max(O.lo, g.level - 1); g.ease = Math.min(1.7, g.ease * (slow ? 1.08 : 1.03));
    if (p.kind === 'hay') { g.meter = 2; return { right: false, slow, hay: true, to: null, dmg: 0 }; }
    g.meter = Math.max(0, g.meter - (slow ? 1 : 2));
    const dmg = Math.min(g.you, Math.max(1, Math.round(KINDS[p.kind].take * O.hit * (slow ? .6 : 1) * (bit ? 1.25 : 1) * (g.crash ? 2 : 1))));
    g.log.at(-1).cost = dmg; g.you -= dmg; g.taken += dmg; const down = g.you <= 0; if (down) { g.downs.you += 1; if (g.downs.you > MY_UPS.length) g.over = { won: false, by: 'stopped' }; }
    return { right: false, slow, bit, to: 'you', dmg, down, ko: down && !!g.over, crash: g.crash };
  }
  return g;
}
/** The better of two runs: a knockout beats no knockout, a faster knockout beats a slower one, otherwise more damage wins. */
export const betterRun = (a, b) => { if (!a || !b) return a || b; const s = x => (x.p >= 1 ? 1e4 - x.t : x.p); return s(b) > s(a) ? b : a; };

// =====================================================================
// 2. THE EIGHTY
// =====================================================================
export const TESTS = { full: { count: 80, secs: 480, name: 'THE EIGHTY' }, short: { count: 20, secs: 120, name: 'THE SHORT ONE' } };
export const GROUPS = { add: 'ADDING', sub: 'TAKING AWAY', times: 'TIMES', div: 'DIVIDING', dec: 'DECIMALS', frac: 'FRACTIONS', pct: 'PERCENTAGES', gap: 'MISSING NUMBER' };
const ADVICE = { times: 'Split one number into tens and ones. Biggest piece first.', gap: 'Undo the sum you can see: plus becomes minus, times becomes divide.' };
export const adviceFor = k => ADVICE[k] || TIPS[k];
const fracText = (n, d) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return d / g === 1 ? `${n / g}` : `${n / g}/${d / g}`; };

/** A sum with a hole in it. */
function gapSum(r, level) {
  const kind = one(r, ['+', '-', 'x', '/']);
  if (kind === '+') { const q = sumOf(r, 'add', level); return hole(q, `${q.a} + ? = ${q.answer}`, q.b, `${q.answer} - ${q.a} = ${q.b}`, [q.answer + q.a]); }
  if (kind === '-') { const a = int(r, 60, 99 + level * 20), b = int(r, 12, a - 11); return hole({ par: 6, level }, `? - ${b} = ${a - b}`, a, `${a - b} + ${b} = ${a}`, [Math.abs(a - 2 * b)]); }
  const a = int(r, 3, 12), b = int(r, 6, 9 + level);
  return kind === 'x' ? hole({ par: 6, level }, `? x ${a} = ${a * b}`, b, `${a * b} / ${a} = ${b}`, [a * b - a]) : hole({ par: 6, level }, `? / ${a} = ${b}`, a * b, `${a} x ${b} = ${a * b}`, [a + b, a * b + a, a * b - a]);
}
const hole = (q, text, answer, step, slips) => ({ type: 'gap', par: q.par, level: q.level, text, answer, show: String(answer), steps: [step], slips });

/** The slips a hurried person really makes on this sum, most tempting first. */
export function slips(q) {
  const { a, b, answer: n } = q, out = [];
  const columns = (f) => { const x = String(a).split('').reverse(), y = String(b).split('').reverse(); return Number(Array.from({ length: Math.max(x.length, y.length) }, (_, i) => f(+(x[i] || 0), +(y[i] || 0))).reverse().join('')); };
  if (q.type === 'add') out.push(columns((x, y) => (x + y) % 10), n - 10, n + 10, n + 1, n - 1, n + 100, n - 20);
  else if (q.type === 'sub') { if (a > b) out.push(columns((x, y) => Math.abs(x - y))); if (n < 0) out.push(-n); out.push(n + 10, n - 10, n + 2, n - 1, n + 1); }
  else if (q.type === 'times2') out.push((a - a % 10) * (b - b % 10) + (a % 10) * (b % 10), n - 10, n + 10, n + a, n - b, n + 100, n - 100);
  else if (q.type === 'tables' || q.type === 'times1') out.push(n + b, n - b, n + 10, n - 10, n + a, n - a, n + 20, n - 20);
  else if (q.type === 'div') out.push(n + 1, n - 1, n + 10, n - 10, n + 2, n * 2, n - 2);
  else if (q.type === 'pct') out.push(tidy(n / 10), tidy(n * 10), tidy(n + q.of / 10), tidy(n - q.of / 20), tidy(n + q.of / 20), tidy(q.of - n), tidy(n + 5), tidy(n - q.of / 10), tidy(n - q.of / 50));
  else if (q.type === 'dec') { if (q.op === 'x') out.push(tidy(n * 10), tidy(n / 10), tidy(n + q.y / 10), tidy(n * 100), tidy(n - q.y / 10), tidy(n + q.y / 5), tidy(n - q.y / 5), tidy(n / 100)); else out.push(tidy((q.a + q.b) / 100), tidy(n - 1), tidy(n + 1), tidy(n + .1), tidy(n - .1), tidy(n - .2)); }
  else if (q.type === 'gap') out.push(...q.slips, n + 1, n - 1, n + 10, n - 10, n + 2, n - 2);
  else if (q.of) { const k = q.of / q.den; out.push(k, n + k, n - k, tidy(q.of - n), n + 2, n + 1, n - 1, n - 2); }
  return out;
}
function choicesFor(r, q) {
  if (q.type === 'frac' && !q.of) { // built as fractions, so every one reads like an answer
    const s = q.op === '+' ? 1 : -1, l = q.b * q.d / gcd(q.b, q.d), top = q.a * l / q.b + s * q.c * l / q.d;
    const list = [[q.a + s * q.c, q.op === '+' ? q.b + q.d : Math.abs(q.b - q.d)], [q.a + s * q.c, l], [top, q.b * q.d], [top + 1, l], [top - 1, l], [q.a * q.c, q.b * q.d], [top + 2, l], [top, l + 1], [top + 3, l], [top - 2, l], [top - 3, l], [1, 2 * l], [2, l + 1], [1, l + 1], [3, 2 * l]];
    return finish(r, q, list.filter(([n, d]) => n > 0 && d > 0).map(([n, d]) => [n / d, fracText(n, d)]));
  }
  return finish(r, q, slips(q).filter(x => Number.isFinite(x) && (q.answer < 0 || x > 0)).map(x => [x, String(x)]));
}
/** Three wrong choices. How many sit below the right answer is random, so its place in the order gives nothing away. */
function finish(r, q, list) {
  const kept = []; for (const [v, s] of list) if (![q.answer, ...kept.map(p => p[0])].some(x => Math.abs(x - v) < 1e-9) && s !== q.show) kept.push([v, s]);
  const low = kept.filter(p => p[0] < q.answer), high = kept.filter(p => p[0] > q.answer), want = int(r, 0, 3), few = [];
  const take = l => few.push(l.splice(int(r, 0, Math.min(2, l.length - 1)), 1)[0]); // any of the three likeliest slips on that side
  while (few.length < want && low.length) take(low); while (few.length < 3 && high.length) take(high); while (few.length < 3 && low.length) take(low);
  if (few.length < 3) throw new Error(`no choices for ${q.text}`);
  const all = [[q.answer, q.show], ...few]; for (let i = 3; i > 0; i--) { const j = int(r, 0, i); [all[i], all[j]] = [all[j], all[i]]; }
  return { choices: all.map(x => x[1]), values: all.map(x => x[0]), right: all.findIndex(x => x[0] === q.answer) };
}
const LEVEL = { add: [3, 8], sub: [3, 8], times: [3, 8], div: [3, 7], dec: [4, 8], frac: [3, 8], pct: [3, 7], gap: [2, 6] };
export function testSum(r, group) {
  const level = int(r, ...LEVEL[group]), type = group === 'times' ? one(r, level > 6 ? ['times1', 'times2'] : level > 3 ? ['times1', 'tables'] : ['tables']) : group;
  const q = group === 'gap' ? gapSum(r, level) : sumOf(r, type, level); return { ...q, group, ...choicesFor(r, q) };
}
/** Every type comes up equally often, in a shuffled order. */
export function paper(seed, count) {
  const r = mulberry(seed), kinds = Object.keys(GROUPS), out = [], seen = new Set();
  while (out.length < count) {
    const deck = kinds.slice(); for (let i = deck.length - 1; i > 0; i--) { const j = int(r, 0, i); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    for (const k of deck) { if (out.length >= count) break; let q; do q = testSum(r, k); while (seen.has(q.text)); seen.add(q.text); out.push(q); }
  }
  return out;
}
export function createTest(seed, size = 'full') {
  const T = TESTS[size], qs = paper(seed, T.count);
  const g = {
    size, T, qs, at: 0, left: T.secs, spent: 0, log: [], over: false,
    get q() { return qs[g.at]; },
    /** Which question you would be on if you were exactly on time. */
    get due() { return Math.min(T.count, Math.floor((T.secs - g.left) / (T.secs / T.count)) + 1); },
    update(dt) { if (g.over) return null; g.left = Math.max(0, g.left - dt); g.spent += dt; if (!g.left) { g.over = true; return 'over'; } return null; },
    /** i: which choice, or null to skip. One key, no taking it back. */
    pick(i) {
      if (g.over) return null; const q = g.q, was = i === null ? 'skip' : i === q.right ? 'right' : 'wrong';
      g.log.push({ q, was, yours: i, secs: g.spent }); g.spent = 0; g.at += 1; if (g.at >= T.count) g.over = true; return was;
    },
  };
  return g;
}
export function testReport(g) {
  const n = was => g.log.filter(l => l.was === was).length, right = n('right'), wrong = n('wrong'), skipped = n('skip'), used = g.T.secs - g.left;
  const kinds = Object.keys(GROUPS).map(k => { const all = g.log.filter(l => l.q.group === k), tried = all.filter(l => l.was !== 'skip'), ok = tried.filter(l => l.was === 'right'); return { k, count: all.length, tried: tried.length, right: ok.length, accuracy: tried.length ? ok.length / tried.length : null, secs: all.length ? mean(all.map(l => l.secs)) : null, all }; });
  const timed = kinds.filter(x => x.count), slowest = timed.length ? timed.reduce((a, b) => (b.secs > a.secs ? b : a)) : null;
  // the example is the sum of that type that took longest
  const example = slowest?.all.reduce((a, b) => (b.secs > a.secs ? b : a)).q || null;
  return {
    score: right - wrong, right, wrong, skipped, unseen: g.T.count - g.log.length, seen: g.log.length, count: g.T.count, used, accuracy: right + wrong ? right / (right + wrong) : 0,
    secsEach: g.log.length ? used / g.log.length : null, target: g.T.secs / g.T.count, kinds, slowest, example, tip: slowest ? adviceFor(slowest.k) : null, steps: example ? stepsOf(example) : [],
  };
}
/** What a blind guess is worth after ruling out some of the four choices: +1 right, -1 wrong. */
export const guessWorth = ruledOut => 2 / (4 - ruledOut) - 1;
