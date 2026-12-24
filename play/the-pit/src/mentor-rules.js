// VEGA THE MENTOR: the rules for everything round the nightly drill in coach-rules.js. She meets you (the tryout), asks what you were
// thinking (the whys), talks the night over (the debrief), trains you after a "no" (the training), helps you less and less, and springs a
// test on you (the surprise test). What she knows about you is on your card. Pure functions of the save: no page code.
//
// A new player has none of this: no film, no card, no habits. Every line below is written down only because of something that player did.
// Kept in rooms.coach: tryout {night, ...}, card {skill: {n, nights: [[night, average, how many]]}}, tonight {night, n, by}, whys [], debrief,
// proven {habit: night}, tested, passes; and beside them the days, levels and mended habits of coach-rules.js.
import { dataOf, addDays, nightOf } from './goals.js';
import { HABITS, IDS, habits, habitOf, plan, goodNights, exampleOf, coachQuestion, wordQuestion, CURE } from './coach-rules.js';
import { question } from './corner-rules.js';

const coachOf = s => dataOf(s).rooms?.coach || {}, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), avg = a => a.reduce((x, y) => x + y, 0) / a.length;
export const SKILLS6 = { market: 'MAKING PRICES', mental: 'SUMS', prob: 'CHANCES', bets: 'BET SIZES', options: 'OPTIONS', stats: 'PROOF' };
const LOW = { market: 'making prices', mental: 'sums', prob: 'chances', bets: 'bet sizes', options: 'options', stats: 'proof' };

// ---------- the card. It starts blank, and only your own results fill it in
export const READY = 70; // out of 100: about what an interview wants
const HOLD = 10;         // nights kept for each skill
/** Write one result down. Returns the new rooms.coach, or null if it says nothing about a skill. result.skill holds marks from 0 to 1. */
export function noteResult(save, result, night = nightOf()) {
  const c = coachOf(save), got = Object.entries(result?.skill || {}).filter(([k, v]) => SKILLS6[k] && Number.isFinite(v)); if (!got.length) return null;
  const card = { ...c.card }, was = c.tonight?.night === night ? c.tonight : { night, n: 0, by: {}, before: Object.fromEntries(Object.keys(SKILLS6).map(k => [k, valueOf(c, k)])) }, by = { ...was.by };
  for (const [k, v0] of got) {
    const v = clamp(v0, 0, 1), old = card[k] || { n: 0, nights: [] }, last = old.nights.at(-1), same = last?.[0] === night, t = same ? [night, (last[1] * last[2] + v) / (last[2] + 1), last[2] + 1] : [night, v, 1];
    t[1] = Math.round(t[1] * 1000) / 1000; card[k] = { n: old.n + 1, nights: [...(same ? old.nights.slice(0, -1) : old.nights), t].slice(-HOLD) }; const b = by[k] || [0, 0]; by[k] = [b[0] + 1, Math.round((b[1] + v) * 1000) / 1000];
  }
  return { ...c, card, tonight: { ...was, n: was.n + 1, by } };
}
/** A skill's number, 0 to 100: the average of its last four nights, or null while she has seen nothing. */
const valueOf = (c, k) => { const n = c.card?.[k]?.nights; return n?.length ? Math.round(avg(n.slice(-4).map(a => a[1])) * 100) : null; };
/** The six rows: { id, name, value, n, nights, state, to }. state: blank, seen, mended, proven. to: up, down or level, once there are two nights. */
export function cardOf(save) {
  const c = coachOf(save);
  return Object.entries(SKILLS6).map(([id, name]) => {
    const nights = c.card?.[id]?.nights || [], own = IDS.filter(h => HABITS[h].skill === id), a = nights.at(-1)?.[1], b = nights.length > 1 ? avg(nights.slice(-4, -1).map(x => x[1])) : null;
    return { id, name, value: valueOf(c, id), n: c.card?.[id]?.n || 0, nights, state: !nights.length ? 'blank' : own.some(h => c.proven?.[h]) ? 'proven' : own.some(h => c.mended?.[h]) ? 'mended' : 'seen', to: b === null ? '' : a > b + .04 ? 'up' : a < b - .04 ? 'down' : 'level' };
  });
}

// ---------- 1. the tryout: two sums, two about prices, two about bets. Nothing is marked while you sit it
export const TRY = [['sum', 'A SUM'], ['sum', 'A SUM'], ['fair', 'A QUOTE'], ['quote', 'A QUOTE'], ['bet', 'A BET'], ['bet', 'A BET']], STATION = { sum: 'mental', fair: 'market', quote: 'market', bet: 'bets' };
export const TRY_SAY = ["Two sums first. No marks, no clock. I only want to see where you're starting from.", 'Next one. It changes with how you did, so never mind if it feels harder.',
  'Now a quote.', 'BID below fair, ASK above it. How wide would you go?',
  'Last thing: a bet. What is it worth to you?', 'One more bet, and then I\'ll tell you what I think.'];
/** Has this player nothing written down yet? Then she offers it, once they have won their first fight. */
export const tryoutDue = save => { const d = dataOf(save), c = coachOf(save); return !!d.wins?.lenny && !c.tryout && !c.days?.length && (d.rank || 1) <= 3; };
/** Question i. The second of each pair is harder after a right answer and easier after a wrong one. ok: the marks so far. */
export function tryoutQuestion(i, seed, ok = [], used = []) {
  const kind = TRY[i][0], up = ok[i - 1];
  if (kind === 'sum') return { ...wordQuestion(['arithmetic'], i ? (up ? 3 : 1) : 2, seed, used), habit: 'sums' };
  if (kind === 'fair') return { ...question('fair', 1, seed, 0), habit: 'fair' };
  if (kind === 'quote') return { ...coachQuestion('tight', up ? 2 : 1, seed, 0), habit: 'tight' };
  return { ...(i === 4 || !up ? wordQuestion(['expected-value'], 1, seed + i, used) : wordQuestion(['bet-sizing'], 2, seed, used)), habit: i === 4 || !up ? 'value' : 'stake' };
}
/** What she makes of it: where each drill starts (level 1 to 3), and which habit to begin with. */
export function tryoutResult(save, ok, night = nightOf()) {
  const c = coachOf(save), n = a => a.filter(Boolean).length, got = { sums: n(ok.slice(0, 2)), quote: n(ok.slice(2, 4)), bet: n(ok.slice(4, 6)) }, at = k => 1 + got[k];
  const level = { ...c.level, sums: at('sums'), chance: Math.min(2, at('sums')), fair: at('quote'), tight: Math.max(1, at('quote') - 1), value: at('bet'), stake: Math.max(1, at('bet') - 1) };
  const order = [['quote', 'tight'], ['sums', 'sums'], ['bet', 'value']].sort((a, b) => got[a[0]] - got[b[0]]), first = !ok[2] && order[0][0] === 'quote' ? 'fair' : order[0][1], total = n(ok);
  const best = [...order].reverse()[0][0], NAME = { sums: 'your sums', quote: 'your quotes', bet: 'your bets' };
  const say = total === 6 ? "Six out of six. Then I'll start you where it gets interesting." : !total ? "Good. Nothing to unlearn. Everybody on that wall started at nought." : `${got[best] === 2 ? 'Solid' : 'Best'} on ${NAME[best]}. We start with ${NAME[order[0][0]]}. That's your card: it's blank where I haven't seen you yet.`;
  return { coach: { ...c, level, tryout: { night, ...got, ok: ok.map(Number) }, next: { night, id: first } }, got, total, first, say };
}

// ---------- 2. she asks why. There is no right answer: she answers the thought, not the price
/** For each thing that can be wrong with a price: what people were thinking, and what she says to it. One is always the honest shrug. */
export const WHY = {
  tight: [['I wanted to be sure that he would trade.', "He'll trade, all right. That's the trouble. He only says yes when you're wrong."], ['I always go 2 wide round fair.', "It's what you do for people who need you. This one knows something. Same price, different client, different answer."], ["I didn't think about who was asking.", "Honest. That's the first question, before fair even. Who is this, and what might he know?"]],
  wide: [['I was afraid of being picked off.', "Good fear, wrong client. This one needs it. He's more afraid than you are."], ['Wider is always safer.', 'Safe from trading, too. A price nobody takes earns nothing, and they ring somebody else.'], ["I didn't think about who was asking.", 'Honest. Look at him first. If he needs to trade, let him.']],
  fair: [['I only counted the dice I could see.', "The hidden ones are worth something as well. 3.5 each, until somebody tells you better."], ['I moved it a bit, to be safe.', "Being safe is the gap, not the middle. Put the middle on fair, and then argue about width."], ['It was a guess.', "Then guess out loud, in pieces. Add what shows. Average what doesn't. Now it's a sum."]],
  lean: [['I priced it as if I held nothing.', "But you hold plenty, and the next one costs more than the last. Your price has to say so."], ["I didn't want to give any profit away.", "You give a little on the price to save a lot at the bell. That's not a gift, that's rent."], ["I wasn't sure which way to move.", 'Got too many? You want buyers. Cheaper. Both prices down. Owe some? Both up.']],
  follow: [['I thought that he was just lucky.', "Once, maybe. But he'd seen the dice. When somebody like that acts, he has told you something."], ['I had my price, and I stuck to it.', 'Sticking is for stamps. New news, new fair.'], ["I didn't know how far to move.", "The damage says how far. Every 14 is one point that you were wrong."]],
  good: [['I found fair, looked at who was asking, and then set the width.', "That's the order. Say it like that in the room and they'll stop writing and look up.", 1], ['It felt about right.', "It was right. But 'it felt right' won't get you hired. Fair, who's asking, width. Say it."], ['I copied my last price.', "Right price, wrong reason. That's luck, and luck has another appointment."]],
};
/** Which list to use for a wrong price. drill: the corner's drill; habit: from habitOfPrice. */
export const whyFor = habit => (WHY[habit] && habit !== 'good' ? habit : 'fair');
/** Ask now? Each kind once in a sitting, two in all, so that it never drags; and a good price once, later on, because interviewers do that too. */
export const asksWhy = (asked, habit, ok, i) => (ok ? i >= 3 && !asked.includes('good') : asked.filter(a => a !== 'good').length < 2 && !asked.includes(whyFor(habit)));
/** Her answer, and what is written down. A thought she has heard before gets said so. */
export function hearWhy(save, id, k, night = nightOf()) {
  const c = coachOf(save), old = c.whys || [], again = old.filter(w => w.id === id && w.k === k && w.night !== night).length, [, say] = WHY[id][k];
  return { say: again && id !== 'good' ? `You've told me that ${again > 1 ? `${again} times` : 'once'} before. ${say}` : say, coach: { ...c, whys: [...old, { night, id, k }].slice(-40) } };
}

// ---------- 3. the debrief: one good thing, one to fix, and tomorrow's drill
export const debriefDue = (save, night = nightOf()) => { const c = coachOf(save); return !!c.tonight && c.tonight.night === night && c.tonight.n >= 3 && c.debrief?.night !== night; };
const FOR = { market: 'Your prices held up', mental: 'Your sums held up', prob: 'You counted your chances', bets: 'You bet the right sizes', options: 'You knew what options pay', stats: 'You asked for proof' };
export function debrief(save, night = nightOf()) {
  const d = dataOf(save), c = coachOf(save), t = c.tonight?.night === night ? c.tonight : { n: 0, by: {}, before: {} }, day = c.days?.at(-1), mine = Object.entries(t.by).map(([k, [n, s]]) => ({ k, n, v: Math.round(s / n * 100), was: t.before?.[k] ?? null }));
  const up = [...mine].sort((a, b) => (b.v - (b.was ?? 50)) + b.v / 2 - (a.v - (a.was ?? 50)) - a.v / 2)[0], mended = Object.entries(c.mended || {}).find(([, n]) => n === night)?.[0], proven = Object.entries(c.proven || {}).find(([, n]) => n === night)?.[0], sound = (c.whys || []).some(w => w.night === night && w.id === 'good' && w.k === 0);
  const good = proven ? { head: `PASSED A TEST ON ${HABITS[proven].name}`, say: 'No hints, no kettle, and you still got it.' } : mended ? { head: `MENDED: ${HABITS[mended].name}`, say: 'Three good nights. That is how it is done.' }
    : up && up.v >= 50 ? { head: `${SKILLS6[up.k]}: ${up.v} OUT OF 100`, say: up.was !== null && up.v > up.was + 3 ? `${FOR[up.k]}. You were at ${up.was} before tonight.` : `${FOR[up.k]}.${sound ? ' And you could say why, which is rarer.' : ''}`, skill: up.k }
      : t.n ? { head: `YOU DID ${t.n} THING${t.n === 1 ? '' : 'S'} TONIGHT`, say: 'You found out what you cannot do yet. Most people pay to avoid that.' } : { head: 'YOU CAME IN', say: 'Do a round of anything, and I will have something to say.' };
  // to fix: whatever went wrong most tonight; with nothing wrong, a skill she has never seen
  const from = habits(save, night).map(h => ({ h, reels: h.reels.filter(r => r.at === night) })).filter(x => x.reels.length).sort((a, b) => Math.min(3, b.reels.length) * HABITS[b.h.id].matter - Math.min(3, a.reels.length) * HABITS[a.h.id].matter || b.h.score - a.h.score)[0];
  const blank = cardOf(save).find(r => r.state === 'blank'), fix = from ? { id: from.h.id, head: HABITS[from.h.id].name, say: HABITS[from.h.id].rule, reel: exampleOf(from), n: from.reels.length } : blank ? { id: null, head: `NOT SEEN YET: ${blank.name}`, say: `Nothing went wrong that I saw. So go where I haven't seen you: ${LOW[blank.id]}.` } : { id: null, head: 'NOTHING I SAW', say: 'Then it was too easy. Go up a level, or go and find somebody nastier.' };
  // tomorrow: a habit half mended comes first; otherwise the thing to fix
  const half = day && !(c.mended?.[day.id] >= day.night) && goodNights(save, day.id) > 0 ? day.id : null, id = half || fix.id || plan({ ...d, rooms: { ...d.rooms, coach: { ...c, next: null } } }, addDays(night, 1)).id, left = CURE - goodNights(save, id);
  return { good, fix, drill: { id, name: HABITS[id].name, say: half ? `${left} more good night${left === 1 ? '' : 's'} and it's mended.` : 'Eight questions, five minutes. Tomorrow, not now. Sleep is half of it.' }, coach: { ...c, debrief: { night, good: good.head, fix: fix.id, drill: id }, next: { night, id } }, n: t.n };
}

// ---------- 4. a "no" means training. The habit comes from the letter (day-rules.js, trainFor); these are the questions and the pass mark
export const TRAIN = 6, PASS = 4;
export const trainLevel = (save, id, tier) => clamp(Math.max(coachOf(save).level?.[id] || 1, tier + 1), 1, 5);
export const trainQuestion = (id, level, seed, i, avoid) => coachQuestion(HABITS[id] ? id : 'fair', level, seed, i, avoid);

// ---------- 5. backing off. Good nights on a habit take the help away, and so do three in a row in one sitting
/** One line for a question that its habit's rule does not fit. A median is not an average over its error. */
export const NUDGE = {
  'pr-given': 'Only count the rolls that fit what you were told.', 'pr-signal': 'Picture 100 tips. Count the green ties, real and fake.', 'pr-atleast': 'Find the chance of none. Then one minus that.',
  'pr-turns': 'You land first, or you both miss and it starts again.', 'pr-coins': 'Count the ways to get those heads, over all the ways they can land.', 'pr-gloves': 'The first, then the second with one fewer in the bin. Multiply.',
  'ev-reroll': 'What is a fresh roll worth? Keep anything that beats it.', 'ev-collect': 'Each new one takes longer to find. Work out each wait, then add them.',
  'bs-slide': 'Each loss leaves the same share of what you had. Multiply.', 'bs-drag': 'Every win multiplies, every loss multiplies. The order does not matter.', 'bs-double': 'Add the bets as they double, and stop before he runs out.', 'bs-edge': 'Chance times prize, less chance times stake.',
  'op-breakeven': 'You need back what you paid before you win a penny.', 'op-straddle': 'Only one side pays. Then take off what both cost.', 'op-sold-put': 'The worst price for one, less what you were paid. Then times how many.',
  'op-tree-delta': 'How far the option swings, over how far the share swings.', 'op-hedge': 'Delta times how many you hold, the other way round.', 'op-tree-price': 'Ignore the chance they give you. Use the one that makes the share fair.', 'op-parity': 'A call less a put is the share less the strike.',
  'st-median': 'Put them in order. It is the one in the middle.', 'st-sd': 'The average first. Then the average squared distance from it, then the root.', 'st-mix': 'Variances add, with twice the overlap. Root at the end.', 'st-add': 'Independent, so add the squares. Root at the end.',
  're-costs': 'Every round trip pays the cost twice. Take that off first.', 're-survivors': 'The ones that shut still count.', 're-explained': 'Square the correlation.', 're-multiple': 'The chance that none fools you. Then one minus that.',
  're-slope': 'How far they move together, over how far x moves.', 're-sharpe': 'Mean over spread for one day, times the square root of the days.', 're-years': 'Find the square root of the years first. Then square it.',
};
export const ruleFor = (q, habit) => NUDGE[q.id] || HABITS[q.habit || habit].rule;

export const HELP = ['ALL THE HELP', 'HINTS IF YOU ASK', 'NO HELP'], ASKS = 2;
/** 0: she says the rule before each question. 1: H asks for it, twice at most. 2: you are on your own. */
export const helpAt = (save, id, run = 0) => clamp(goodNights(save, id) + (coachOf(save).proven?.[id] ? 2 : 0) + (run >= 3 ? 1 : 0), 0, 2);
export const TEST = 6, TEST_PASS = 5, CLOCK = 75; // questions, right answers for a pass, seconds each
/** A test is due a night or more after a habit was mended. Which ones it is about, oldest first. */
export const testDue = (save, night = nightOf()) => { const c = coachOf(save), ids = IDS.filter(h => c.mended?.[h] && c.mended[h] < night && !(c.proven?.[h] >= c.mended[h])).sort((a, b) => (c.mended[a] < c.mended[b] ? -1 : 1)); return c.tested === night ? [] : ids; };
/** The habits its six questions are about: the mended ones take four, and two come from anywhere else that you have been drilled in or slipped on. */
export function testPlan(save, ids, night = nightOf()) { const c = coachOf(save), more = [...new Set([...(c.days || []).map(x => x.id), ...habits(save, night).map(h => h.id), 'sums', 'fair'])].filter(h => !ids.includes(h)); return [0, 1, 2, 3, 4, 5].map(i => (i === 2 || i === 5 ? more[(i / 3 | 0) % more.length] : ids[(i - (i > 2 ? 1 : 0)) % ids.length])); }
/** marks: [{ habit, ok }]. Pass, and the mended habits are proven. Fail, and the ones you missed go back to the start. */
export function testResult(save, ids, marks, night = nightOf()) {
  const c = coachOf(save), good = marks.filter(m => m.ok).length, pass = good >= TEST_PASS, proven = { ...c.proven }, mended = { ...c.mended }, back = { ...c.back }, lost = [];
  if (pass) for (const h of ids) proven[h] = night; else { for (const h of ids) if (marks.some(m => m.habit === h && !m.ok)) { delete mended[h]; delete proven[h]; back[h] = night; lost.push(h); } }
  const coach = { ...c, proven, mended, back, tested: night, passes: (c.passes || 0) + (pass ? 1 : 0) }, free = letGo(coach) && !c.free; if (free) coach.free = night;
  return { good, pass, lost, free, coach };
}
/** Three habits proven, and one of them about making prices: she has nothing left to tell you. */
export const letGo = c => { const p = Object.keys(c.proven || {}).filter(h => c.proven[h]); return p.length >= 3 && p.some(h => HABITS[h]?.skill === 'market'); };

/** What Vega wants you for right now, most pressing first: { id, args, ask, say }, or null. day: rooms.office.day. */
export function calling(save, night = nightOf()) {
  const d = dataOf(save), t = d.rooms?.office?.day?.train;
  if (tryoutDue(save)) return { id: 'tryout', args: { tryout: 1 }, ask: 'THE TRYOUT', say: "First win. Now I want to see where you're starting from. A sum, a quote and a bet. Five minutes, and nothing to lose." };
  if (t && !t.done) return { id: 'train', args: { train: 1 }, ask: 'TRAIN WITH VEGA', say: "They said no. Good, now we know what to work on. Sit down, and I'll show you which round it was." };
  if (testDue(save, night).length) return { id: 'test', args: { test: 1 }, ask: 'SURPRISE TEST', say: 'Put the tea down. Surprise test. Six questions, a clock, and I say nothing at all.' };
  if (debriefDue(save, night)) return { id: 'debrief', args: { debrief: 1 }, ask: "TONIGHT'S DEBRIEF", say: "Before you go. One thing you did well, one to fix. Two minutes." };
  return null;
}
export { habitOf };
