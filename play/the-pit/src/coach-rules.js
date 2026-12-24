// VEGA THE COACH: the rules. She reads what the game has written down about your mistakes, names the habit behind them, and sets one drill
// of eight questions on it a night. Pure functions of the save and a seed: no page code. The screen is corner.js (mode 'plan').
//
// Where the evidence comes from:
//   the Film Room's list   every wrong answer in every room, with the reason it was wrong
//   your fights            each leak a fight review names (rooms.fight.leaks counts them, older fights fading by half each time)
// She never guesses from a skill bar alone: with no evidence she says so, and starts at the first drill you have not done.
import { dataOf, filmOf, addDays, nightOf, GAPS, DRILL_FOR } from './goals.js';
import { question, chanceKnows, random, show as num } from './corner-rules.js';
import { BANK, ask } from './questions.js';

export const OF = 8, GOOD = 6, CURE = 3, REST = 10, STICK = 5; // questions a night; a good night; good nights to mend a habit; nights before she checks again; nights on one habit at most
const room = (d, id) => d.rooms?.[id] || {}, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sum = a => a.reduce((x, y) => x + y, 0);

/**
 * The habits. drill: a drill from Vega's Corner. bank: skills in the question bank. ids: bank questions mixed in from level 3.
 * matter: how much an interview punishes it. A market-making round comes up everywhere, so pricing counts for more than one sum.
 */
export const HABITS = {
  tight: { name: 'QUOTING TOO TIGHT', skill: 'market', drill: 'wide', ids: ['mm-toxic', 'mm-min-spread'], matter: 1.5, say: 'You leave no room. Then somebody who has seen the dice picks you off.', rule: 'Ask who is asking. If they may know more than you, go wider.' },
  wide: { name: 'QUOTING TOO WIDE', skill: 'market', drill: 'wide', ids: [], matter: 1.5, say: 'You hide behind a big gap, and the honest ones hang up.', rule: 'If they need to trade, 2 wide round fair. Take the small win.' },
  fair: { name: 'MISSING FAIR', skill: 'market', drill: 'fair', ids: ['mm-hint', 'mm-fair'], matter: 1.5, say: 'Your middle is in the wrong place before you have even picked a width.', rule: 'Add what shows, average what is hidden, then do what the words say.' },
  lean: { name: 'NOT LEANING', skill: 'market', drill: 'lean', ids: [], matter: 1.3, say: 'You hold too much and quote as if you held nothing.', rule: 'Long: move both prices down. Short: move both up.' },
  follow: { name: 'NOT FOLLOWING', skill: 'market', drill: 'follow', ids: ['mm-informed-buy'], matter: 1.3, say: 'Somebody who knows has just traded, and your price has not moved.', rule: 'They bought: fair is higher. They sold: fair is lower.' },
  size: { name: 'TOO MUCH SIZE', skill: 'market', make: 'size', matter: 1.2, say: 'You show more than you could live with if it went wrong.', rule: 'What you have, divided by what one lot can lose. Always round down.' },
  sums: { name: 'SLIPPING ON SUMS', skill: 'mental', bank: ['arithmetic', 'sequences', 'estimation'], matter: 1, say: 'You know the idea and then drop the sum.', rule: 'Split it into easy pieces, and say each piece out loud.' },
  chance: { name: 'COUNTING CHANCES', skill: 'prob', bank: ['probability'], matter: 1, say: 'You guess the chance when you could count it.', rule: 'Count all the ways it can land. Then count the ones you want.' },
  value: { name: 'WHAT IS IT WORTH', skill: 'prob', bank: ['expected-value'], matter: 1.1, say: 'You see the prize and forget to weigh it.', rule: 'Chance times prize, for every way it can end. Losses count as minus.' },
  stake: { name: 'HOW MUCH TO BET', skill: 'bets', bank: ['bet-sizing'], matter: 1, say: 'You like the bet, so you put too much on it.', rule: 'Edge over odds. At evens, that is your winning % minus your losing %.' },
  payoff: { name: 'WHAT OPTIONS PAY', skill: 'options', bank: ['options'], matter: 1, say: 'You forget that an option is a choice. You never have to use a bad one.', rule: 'A call pays price minus strike. A put, strike minus price. Never under 0.' },
  proof: { name: 'TRUSTING THIN PROOF', skill: 'stats', bank: ['statistics', 'research'], matter: 1, say: 'You see a pattern before you ask what luck would do.', rule: 'Average over its error. The error shrinks with the square root of how many.' },
};
export const IDS = Object.keys(HABITS);

// ---------- reading the evidence
const TELLS = [ // the words the rooms use when they explain a mistake, most telling first
  ['size', /too many|too big for a price|most you can hold|to carry\?|can you (safely )?hold/i],
  ['tight', /only [\d.]+ wide|has peeked .*pays you for that|too tight/i],
  ['wide', /too far from fair|wide was enough|too wide/i],
  ['lean', /shade both|move both prices|held -?\d+, so|you hold -?\d+ already|\blong \d|\bshort \d/i],
  ['follow', /he bought|he sold|when the middle moves|they bought|they sold/i],
  ['fair', /middle of your price|work out the average|after the news|the news moved|showing [\d+ and]+[,.]|x 3\.5/i],
];
const WORTH = /expected (value|cost|pay)|on average\?|worth on average|breaks? even|sealed bid|bid\?/i;
const PLAIN = { mental: 'sums', prob: 'chance', bets: 'stake', options: 'payoff', stats: 'proof' };
/** Which habit a film reel shows, or null if it shows none of them. New reels carry their habit; older ones are read from their words. */
export function habitOf(reel) {
  if (HABITS[reel.habit]) return reel.habit;
  const words = `${reel.q} ${reel.why}`;
  if (reel.skill === 'market') return TELLS.find(([, r]) => r.test(words))?.[0] || null;
  if (/most you can hold|how many to carry/i.test(words)) return 'size';
  if ((reel.skill === 'prob' || reel.skill === 'bets') && WORTH.test(words)) return 'value';
  return PLAIN[reel.skill] || null;
}
/** A price in the corner that was not clean: which habit was it? */
export function habitOfPrice(drill, j, view) {
  if (drill !== 'wide') return drill === 'six' ? (view.pos ? 'lean' : view.past.length ? 'follow' : habitOfPrice('wide', j, view)) : drill;
  const off = j.ask - j.bid - (j.best.ask - j.best.bid);
  return off < 0 ? 'tight' : off > 0 ? 'wide' : 'fair';
}
/** The night a reel was filmed. Older reels have only the night they come back, which each "got it" pushed on. */
const filmed = r => r.at || (r.due ? (r.wins ? addDays(r.due, -GAPS[Math.min(r.wins, GAPS.length) - 1]) : r.due) : '');
/** Fight leaks, counted. An old save has only the last fight's worst one. */
const leaksOf = d => { const f = room(d, 'fight'); return f.leaks || (f.leak ? { [f.leak]: 2 } : {}); };
/** After a fight: the old counts halve, and tonight's go on top. leaks: from the fight's result. */
export function countLeaks(old = {}, leaks = []) {
  const now = {}; for (const [k, v] of Object.entries(old)) if (v >= .5) now[k] = Math.round(v * 50) / 100;
  for (const l of leaks) if (DRILL_FOR[l.reason]) now[l.reason] = Math.round(((now[l.reason] || 0) + Math.min(4, l.count)) * 100) / 100;
  return now;
}
const LEAK_IS = { fair: 'fair', greedy: 'fair', tight: 'tight', wide: 'wide', lean: 'wide', keen: 'lean', shed: 'lean', dump: 'lean', follow: 'follow', chase: 'follow' };

const weak = (d, k) => clamp(1 + (50 - (Number(d.skills?.[k]) || 0)) / 50, .6, 1.5);
const NEAR = 14, CAP = 3; // nights a mistake counts in full; most mistakes on one habit counted from one night
/**
 * What keeps going wrong, worst first: [{ id, score, seen, fights, reels, shown }].
 *   One reel is worth 1, or 1/2 after two weeks, and is divided by 1 + the times you have since got it right.
 *   At most 3 on one habit from one night, so that one bad evening is not mistaken for a habit.
 *   The fights add their count. All of it is times `matter`, and times how low that skill's bar is: 1 at a bar of 50, 1.5 at 25.
 *   Mistakes from before a habit was mended do not count.
 */
export function habits(save, night = nightOf()) {
  const d = dataOf(save), c = room(d, 'coach'), out = Object.fromEntries(IDS.map(id => [id, { id, score: 0, seen: 0, fights: 0, reels: [] }])), used = {};
  for (const r of [...filmOf(d)].reverse()) { // newest first
    const id = habitOf(r), at = filmed(r); if (!id || (c.mended?.[id] && at <= c.mended[id])) continue;
    const o = out[id], k = `${id} ${at}`; o.seen++; o.reels.push(r); if ((used[k] = (used[k] || 0) + 1) > CAP) continue;
    o.score += (at < addDays(night, -NEAR) ? .5 : 1) / (1 + (r.wins || 0));
  }
  for (const [k, n] of Object.entries(leaksOf(d))) { const id = LEAK_IS[k]; if (!id || (c.mended?.[id] && !(room(d, 'fight').leakAt > c.mended[id]))) continue; out[id].fights += n; out[id].score += Math.min(4, n); }
  for (const id of IDS) { out[id].score = Math.round(out[id].score * HABITS[id].matter * weak(d, HABITS[id].skill) * 100) / 100; if (c.mended?.[id] && c.mended[id] <= addDays(night, -REST) && !out[id].score) { out[id].score = .8; out[id].check = true; } }
  return Object.values(out).filter(o => o.score > 0).sort((a, b) => b.score - a.score || IDS.indexOf(a.id) - IDS.indexOf(b.id));
}
/** A mistake to hold up as the example: the newest one with both answers short enough to show. */
export const exampleOf = h => h.reels.find(r => String(r.yours).length < 22 && String(r.right).length < 26) || null;

// ---------- tonight
const sessions = (c, id) => (c.days || []).filter(x => x.id === id && (!c.mended?.[id] || x.night > c.mended[id]) && !(c.back?.[id] >= x.night)); // back: failed on a surprise test, so start again
/** Different nights with a good score since the habit was last mended. */
export const goodNights = (save, id) => new Set(sessions(room(dataOf(save), 'coach'), id).filter(x => x.good >= GOOD).map(x => x.night)).size;
const levelOf = (d, id) => { const c = room(d, 'coach'), h = HABITS[id]; return clamp(c.level?.[id] || room(d, 'corner')[h.drill]?.level || 1, 1, 5); };
/**
 * Tonight: { list, id, second, done, level, blank }. She stays on a habit until it is mended, for five nights at most, because a new one
 * every night mends nothing. list: up to three to choose from, hers first. second: the habit that two of the eight questions check.
 */
export function plan(save, night = nightOf()) {
  const d = dataOf(save), c = room(d, 'coach'), all = habits(d, night), done = c.days?.at(-1)?.night === night ? c.days.at(-1) : null;
  let list = all.slice(0, 3); const last = c.days?.at(-1), run = last ? new Set(sessions(c, last.id).map(x => x.night)).size : 0, blank = !list.length && !c.tryout;
  if (last && !(c.mended?.[last.id] >= last.night) && run < STICK) list = [all.find(h => h.id === last.id) || { id: last.id, score: 0, seen: 0, fights: 0, reels: [] }, ...list.filter(h => h.id !== last.id)].slice(0, 3);
  if (c.next?.id && c.next.id !== last?.id && !(run && run < STICK && goodNights(d, last?.id)) && !c.mended?.[c.next.id] && !(last?.night > c.next.night)) list = [all.find(h => h.id === c.next.id) || { id: c.next.id, score: 0, seen: 0, fights: 0, reels: [] }, ...list.filter(h => h.id !== c.next.id)].slice(0, 3); // what the last debrief, or the tryout, settled on
  if (last && run >= STICK && list.length > 1 && list[0].id === last.id) list = [...list.slice(1), list[0]];
  for (const id of ['fair', 'tight', 'lean']) if (list.length < 3 && !list.some(h => h.id === id)) list.push({ id, score: 0, seen: 0, fights: 0, reels: [] }); // nothing to go on: the corner's own order
  return { list, id: list[0].id, second: list[1].id, done, blank, level: Object.fromEntries(list.map(h => [h.id, levelOf(d, h.id)])) };
}

// ---------- the eight questions
/** How many lots can you carry? 1: one sum, both losses given. 2: a deposit too. 3: you hold some already. 4-5: the loss is points times pounds. */
export function sizeQuestion(level, seed) {
  const r = random(seed), int = (a, b) => a + Math.floor(r() * (b - a + 1)), one = a => a[int(0, a.length - 1)], cash = n => `£${n.toLocaleString('en-GB')}`;
  for (;;) {
    const pts = int(3, 12), per = one([100, 200, 250, 500]), dep = level < 2 ? 0 : one([1000, 2000, 2500, 5000, 10000]), loss = level < 4 ? one([400, 600, 750, 900, 1200, 1500, 1800, 2500, 3000]) : pts * per, each = dep + loss, most = int(4, 14), have = Math.round((most + r() * .9 + .05) * each / 1000) * 1000;
    if (Math.floor(have / each) !== most || have % each === 0) continue;
    const pos = level < 3 ? 0 : int(1, most - 2), bad = level < 4 ? `One lot can lose ${cash(loss)} on a bad day.` : `A bad day is ${pts} points, at ${cash(per)} a point for each lot.`;
    const ask = `You have ${cash(have)}. ${dep ? `Each lot needs a deposit of ${cash(dep)}. ` : ''}${bad} ${pos ? `You already hold ${pos}. What is the most you can offer to buy, and still pay up?` : 'What is the most lots you can hold, and still pay up?'}`;
    const steps = [`One lot: ${[dep ? cash(dep) : '', level < 4 ? cash(loss) : `${pts} x ${cash(per)}`].filter(Boolean).join(' + ')}${dep || level > 3 ? ` = ${cash(each)}` : ''}`, `${cash(have)} / ${cash(each)} = ${num(Math.floor(have / each * 10) / 10)}, so ${most}`, ...(pos ? [`You hold ${pos}: ${most} - ${pos} = ${most - pos}`] : [])];
    return { kind: 'word', ask, answer: most - pos, tol: 1e-9, why: 'Round down, always. One lot too many and a bad day ends you.', trap: 'Round down, always. One lot too many and a bad day ends you.', steps };
  }
}
/** A typed question from the bank, at this level or the nearest below it. avoid: ids used already. */
export function wordQuestion(skills, level, seed, avoid = [], ids) {
  const r = random(seed), all = BANK.filter(b => (ids ? ids.includes(b.id) : skills.includes(b.skill))).map(b => ({ b, q: ask(b.id, 1 + Math.floor(r() * 1e6)) })).filter(({ q }) => !q.choices);
  const fresh = all.filter(({ b }) => !avoid.includes(b.id)), pool = fresh.length ? fresh : all, near = Math.min(...pool.map(({ b }) => (b.level > level ? 10 + b.level : level - b.level))), at = pool.filter(({ b }) => (b.level > level ? 10 + b.level : level - b.level) <= near + (near < 10 ? 1 : 0)), { b, q } = at[Math.floor(r() * at.length)];
  return { kind: 'word', id: b.id, ask: q.prompt, answer: q.answer, tol: q.tolerance, unit: q.unit || '', why: q.trap || '', trap: q.trap || '', steps: q.steps };
}
/** Question i of the drill on habit id. For the two about width, most clients are the kind that catches you out, but never all of them. */
export function coachQuestion(id, level, seed, i = 0, avoid = []) {
  const h = HABITS[id]; let q;
  if (h.make === 'size') q = sizeQuestion(level, seed);
  else if (h.bank) q = wordQuestion(h.bank, level, seed, avoid);
  else if (level >= 3 && h.ids.length && i % 4 === 3) q = wordQuestion([], level, seed, avoid, h.ids);
  else for (let k = 0; k < 40; k++) { q = question(h.drill, level, seed + 7919 * k, i); if (!['tight', 'wide'].includes(id)) break; const knows = chanceKnows(q.view) > .5, wants = i % 3 === 2 ? id === 'wide' : id === 'tight'; if (knows === wants) break; }
  return { ...q, habit: id };
}
/** Is a typed answer right? The fair-value questions of the corner take the nearest half; the rest say what they want. */
export const wordRight = (q, v) => Number.isFinite(v) && Math.abs(v - q.answer) <= q.tol;
/** Which habit question i asks about: the fourth and the seventh check the second one. */
export const turnOf = (p, id, i) => (i === 3 || i === 6 ? p.list.find(h => h.id !== id).id : id);

/**
 * After the last question. marks: [{ habit, ok }]. Returns { coach, mended, nights, prev, streak }: coach is the new rooms.coach.
 * Three good nights (6 of 8 or better) mend a habit, on three different nights, because once is luck and cramming fades.
 */
export function finish(save, id, marks, level, night = nightOf()) {
  const d = dataOf(save), c = room(d, 'coach'), good = marks.filter(m => m.ok).length, old = sessions(c, id), prev = old.at(-1) || null, first = c.days?.at(-1)?.night !== night;
  const days = [...(c.days || []), { night, id, good, of: marks.length }].slice(-40), streak = first ? (c.days?.at(-1)?.night === addDays(night, -1) ? c.streak || 0 : 0) + 1 : c.streak || 1;
  const nights = new Set(sessions({ ...c, days }, id).filter(x => x.good >= GOOD).map(x => x.night)).size, mended = nights >= CURE;
  return { coach: { ...c, days, streak, level: { ...c.level, [id]: level }, mended: { ...c.mended, ...(mended ? { [id]: night } : {}) }, total: (c.total || 0) + (first ? 1 : 0) }, mended, nights, prev, streak, good };
}
/** What one evening pays: the first go of a night is worth twice a repeat. */
export const coachPay = (marks, first) => { const by = {}; for (const m of marks) (by[HABITS[m.habit].skill] ||= []).push(m.ok ? 1 : 0); const good = marks.filter(m => m.ok).length; return { xp: (first ? 20 : 8) + good * (first ? 6 : 3), coins: (first ? 4 : 1) + Math.floor(good / 2), skill: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, sum(v) / v.length])) }; };
/** One line for the hall, or null when tonight's is done. */
export function callOut(save, night = nightOf()) {
  const p = plan(save, night); if (p.done) return null; const h = p.list[0], n = Math.round(h.seen + h.fights);
  if (!p.blank && n < 2) return `Five minutes, you and me. We'll start with ${{ tight: 'quoting too tight', wide: 'quoting too wide', fair: 'finding fair', lean: 'leaning', follow: 'following', size: 'how much to hold', sums: 'the sums', chance: 'counting chances', value: 'what a bet is worth', stake: 'how much to bet', payoff: 'what options pay', proof: 'asking for proof' }[h.id]}. Sit.`; // once is not a habit
  return p.blank ? "I've not seen you slip up yet. Sit down, five minutes, and we'll find something." : `${{ tight: 'You keep quoting too tight.', wide: 'You keep quoting too wide.', fair: 'You keep missing fair.', lean: "You're holding too much and not leaning.", follow: "They trade, and you don't follow.", size: 'You keep taking on too much size.', sums: 'You keep slipping on the sums.', chance: 'You keep guessing chances instead of counting.', value: 'You keep misjudging what a bet is worth.', stake: 'You keep betting the wrong amount.', payoff: 'You keep tripping on what options pay.', proof: 'You keep trusting thin proof.' }[h.id]}${n > 1 ? ` ${n} times I've counted.` : ''} Five minutes on it. Sit.`;
}
