// THE CRASH ROOM, AUTUMN 1998: the sums and the words. Nothing here draws. Money is in millions of pounds, gaps are in per cent a year.
//
// One idea behind all of it. You own E and hold H pounds of bonds, so you have borrowed H - E. LEVERAGE is L = H / E.
//   If what you hold moves by r, you gain H x r. Measured against your own money that is H x r / E = L x r: the move, times L.
//   After a loss H and E both shrink by the same pounds, and E is the small one, so L goes UP although you did nothing:  L' = L(1 - x) / (1 - Lx).
// The gaps are real (see FACTS). Your pot, your lender, the crowd and every cost are made up, and each follows a rule the player is shown.
import { random, shuffle } from './crash-rules.js';
export { random, shuffle };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), round2 = v => Math.round(v * 100) / 100;

/** The dates on the board. gap: Moody's Baa company bond yield minus the 10-year US Treasury yield (FRED, BAA10Y). calls: you choose here. */
export const DATES = [
  { id: 'JUL1', day: '1 JUL', year: 1998, on: '1998-07-01', gap: 1.67, calls: true }, { id: 'JUL31', day: '31 JUL', year: 1998, on: '1998-07-31', gap: 1.71, calls: true },
  { id: 'AUG17', day: '17 AUG', year: 1998, on: '1998-08-17', gap: 1.74, calls: true }, { id: 'AUG21', day: '21 AUG', year: 1998, on: '1998-08-21', gap: 1.80, calls: true },
  { id: 'AUG31', day: '31 AUG', year: 1998, on: '1998-08-31', gap: 2.06, calls: true }, { id: 'SEP10', day: '10 SEP', year: 1998, on: '1998-09-10', gap: 2.25, calls: true },
  { id: 'SEP23', day: '23 SEP', year: 1998, on: '1998-09-23', gap: 2.38, calls: true }, { id: 'OCT8', day: '8 OCT', year: 1998, on: '1998-10-08', gap: 2.65, calls: true },
  { id: 'OCT16', day: '16 OCT', year: 1998, on: '1998-10-16', gap: 2.77, calls: true }, { id: 'NOV30', day: '30 NOV', year: 1998, on: '1998-11-30', gap: 2.45, calls: true },
  { id: 'DEC31', day: '31 DEC', year: 1998, on: '1998-12-31', gap: 2.58, calls: false }, { id: 'FEB26', day: '26 FEB', year: 1999, on: '1999-02-26', gap: 2.24, calls: false },
  { id: 'MAR31', day: '31 MAR', year: 1999, on: '1999-03-31', gap: 2.31, calls: false },
];
export const CALLS = DATES.filter(d => d.calls).length, LAST = DATES.length - 1;
const days = i => Math.round((Date.parse(DATES[i].on) - Date.parse(DATES[i - 1].on)) / 864e5);

export const POT = 10, TARGET = 0, GONE = 2;        // your investors' money, what they want on top of it by March, and the point where the lenders take the keys
export const PER = 7;                               // a gap 1.00 wider takes 7% off a 10-year company bond against the government one (rounded): 7p per £100 for each 0.01
export const CALM = 30, RUSH = 15;                  // the most the lender allows for each £1 of yours: in calm, and when three or more heads are at the door
export const THIN = 2, WIDE = 2.5;                  // Vega's two lines
export const SMALL = [2, 3], BIG = 7;
export const NEXT = 26;                            // the made-up desk beside yours: the same trade, bigger, never touched
export const IDLE = 4;                              // this many dates running under 2 to 1, and your investors leave: they could do that at home

// ---------- the four rules the player is shown
/** What £100 of the trade gains, as a fraction, while the gap goes from a to b over n days: the gap itself as pay, less PER for each 1.00 it opens. */
export const earns = (a, b, n) => a / 100 * n / 365 - PER / 100 * (b - a);
/** Heads at the door, 1 to 5: one, and one more for every 0.06 the gap opened since the last date. */
export const heads = (a, b) => clamp(1 + Math.floor(round2(b - a) / .06 + 1e-9), 1, 5);
/** Selling costs 10p per £100 for each head at the door. Buying is always 5p: you are the only one. When the lender sells for you, double. */
export const cost = (pounds, h, forced = false) => (pounds >= 0 ? pounds * .0005 : -pounds * .001 * h * (forced ? 2 : 1));
export const allows = h => (h >= 3 ? RUSH : CALM);

/** Leverage after the gap opens by g, if you do nothing. x is the fall in what you hold. Infinity: your own money is gone. */
export const after = (L, g) => { const x = PER / 100 * g; return L * x >= 1 ? Infinity : L * (1 - x) / (1 - L * x); };
/** A bad move, for Vega's test: 0.20, or one and a half times the worst seen so far if that is more. */
export const badMove = worst => round2(Math.max(.2, worst * 1.5));
/** The most that passes her test: after a bad move you are still inside the lender's 15.  L(1-x)/(1-Lx) <= 15  gives  L <= 15 / (1 + 14x). */
export const most = worst => RUSH / (1 + (RUSH - 1) * PER / 100 * badMove(worst));
/** How far the gap can open before your own money is all gone: 1 / L of what you hold, turned back into gap. */
export const edge = L => 1 / L / (PER / 100);

// ---------- one autumn
export const real = () => DATES.map(d => d.gap);
export const moves = () => real().slice(1).map((v, i) => round2(v - DATES[i].gap));
/** Another autumn: the real moves in blocks of two neighbours (big ones came together), drawn in a new order. The average move is taken out,
 *  so on average the gap goes nowhere, and what happens to you there is luck. */
export function shuffled(seed) {
  const mv = moves(), avg = mv.reduce((a, b) => a + b, 0) / mv.length, r = random(Math.imul(seed, 2654435761) + 7), out = [DATES[0].gap];
  while (out.length < DATES.length) { const s = Math.floor(r() * mv.length); for (const k of [s, (s + 1) % mv.length]) if (out.length < DATES.length) out.push(Math.max(.4, out.at(-1) + mv[k] - avg)); }
  return out.map(round2);
}
/** An invented autumn worth playing: the gap goes over Vega's upper line while you can still choose, and never closes to nothing. */
export function invented(seed) { for (let k = 0; k < 4000; k++) { const p = shuffled(seed % 100000 + k * 13 + 1); if (Math.min(...p) > 1.4 && p.slice(3, 9).some(v => v > WIDE + .05) && p.slice(0, 3).every(v => v < THIN)) return p; } return shuffled(1); }

/** Play it. choose(i) gives a whole number of pounds held for each £1 of your own, or null to leave it alone. */
export function createPot({ path = real() } = {}) {
  const S = { path, i: 0, own: POT, held: POT, worst: 0, calls: [], rings: [], loaded: false, fell: null, left: null, idle: 0, log: [{ i: 0, own: POT, L: 1, gap: path[0] }], spent: 0 };
  S.L = () => S.held / S.own; S.heads = () => (S.i ? heads(path[S.i - 1], path[S.i]) : 1); S.allows = () => allows(S.heads()); S.most = () => most(S.worst); S.bad = () => badMove(S.worst); S.gap = () => path[S.i];
  /** Trade until you hold L for each £1 of your own, after paying for the trade.  (held + t) = L x (own - cost(t)). */
  const plan = (L, forced = false) => { const h = S.heads(), k = L >= S.L() ? .0005 : -.001 * h * (forced ? 2 : 1), t = (L * S.own - S.held) / (1 + L * k); return { trade: t, cost: cost(t, h, forced) }; };
  S.plan = plan;
  const to = (L, forced) => { const p = plan(L, forced); S.held += p.trade; S.own -= p.cost; S.spent += p.cost; return p; };
  /** Your choice. Marked by what you could see at the time, never by what the gap did next. */
  S.choose = L => {
    const was = S.L(), m = { i: S.i, was, L: L === null ? was : clamp(Math.round(L), 1, S.allows()), trade: 0, cost: 0 }; if (L !== null && L !== undefined) { const p = to(m.L, false); m.trade = p.trade; m.cost = p.cost; } else m.L = was;
    m.asked = L === undefined ? null : L; Object.assign(m, judge({ i: S.i, gap: S.gap(), L: S.L(), worst: S.worst, bought: m.trade > .01, more: S.L() - was, loaded: S.loaded })); if (m.zone === 'wide' && m.size === 1) S.loaded = true; S.idle = S.L() < 2 - .05 ? S.idle + (S.i ? 1 : 0) : 0; if (S.idle >= IDLE) S.left = S.i; m.idle = S.idle; S.calls.push(m); S.log.push({ i: S.i, own: S.own, L: S.L(), gap: S.gap() }); return m;
  };
  /** On to the next date. Returns what happened, the lender's ring included. */
  S.next = () => {
    const a = path[S.i], L0 = S.L(), own0 = S.own, held0 = S.held; S.i++; const b = path[S.i], n = days(S.i), pay = held0 * a / 100 * n / 365, move = -held0 * PER / 100 * (b - a); S.held += move; S.own += pay + move; S.worst = Math.max(S.worst, round2(b - a));
    const e = { from: a, to: b, days: n, pay, move, change: S.own - own0, own0, L0, L1: S.own > 0 ? S.L() : Infinity, heads: S.heads(), allows: S.allows(), ring: null, sale: null, after: S.own, fell: false };
    if (S.own <= GONE) e.fell = true; else if (S.L() > e.allows + 1e-9) { const p = plan(e.allows, true); if (S.own - p.cost <= GONE) { e.sale = { sold: -p.trade, cost: p.cost }; e.fell = true; } // the sale itself would eat what is left: nobody can sell that much in a rush
      else { to(e.allows, true); e.ring = { from: e.L1, to: e.allows, sold: -p.trade, cost: p.cost, i: S.i }; S.rings.push(e.ring); } }
    if (e.fell) { S.fell = S.i; S.own = Math.max(0, S.own); } S.log.push({ i: S.i, own: S.own, L: S.fell ? null : S.L(), gap: b }); return e;
  };
  S.keep = () => S.calls.map(c => c.asked);
  return S;
}
/** The desk beside yours: 26 to 1 on the first day, and then it waits. */
export const nextDesk = (path = real()) => replay([NEXT], path);
/** Carry the same choices (whole numbers, or null for "leave it") through any autumn. */
export function replay(choices, path = real()) { const S = createPot({ path }); for (let i = 0; i < LAST && !S.fell && !S.left; i++) { if (i < choices.length) S.choose(choices[i]); if (!S.left) S.next(); } return S; }
/** The same choices in n other autumns: how many fell, how many lived, how many reached the target. Sorted by what was left. */
export function others(choices, n = 200) { let made = 0; const ends = Array.from({ length: n }, (_, k) => { const S = replay(choices, shuffled(k + 1)); if (!S.fell && !S.left && S.own >= POT * (1 + TARGET)) made++; return S.fell ? 0 : S.own; }).sort((a, b) => a - b); return { ends, fell: ends.filter(v => !v).length, made, middle: ends[n >> 1] }; }

// ---------- marks
/** safe: passes Vega's test, a bad move leaves you inside the lender's 15 (half marks up to 20, and half marks for hiding under 2: there is nothing to keep safe).
 *  size: 2 or 3 while the gap is thin; when it is wide, 7 or more that you BOUGHT, and that passes the test; between the two lines, anything safe that you did not add to. */
export function judge({ i, gap, L, worst, bought, more = 0, loaded = false }) {
  const then = after(L, badMove(worst)), pass = then <= RUSH + .05, safe = L < 1.95 ? .5 : pass ? 1 : then <= 20 ? .5 : 0, zone = gap < THIN ? 'thin' : gap > WIDE ? 'wide' : 'middle';
  const size = zone === 'thin' ? (L >= SMALL[0] - .05 && L <= SMALL[1] + .55 ? 1 : L >= 1.45 && L <= 6.05 ? .35 : 0) : zone === 'wide' ? (L >= BIG - .05 && pass ? (bought || loaded ? 1 : .35) : 0) : L >= SMALL[0] - .05 && pass && (loaded || more < .6 || L <= SMALL[1] + .55) ? 1 : 0;
  return { then, bad: badMove(worst), pass, safe, size, zone, marked: i >= 1, sized: i >= 2 };
}
const mean = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
/** craft, 0 to 1: SAFE 25%, SIZES 50% (patient until the gap is wide, and bigger then: doing only one of the two is worth 40% of its half), never rung 10%, sums 15%. Money is kept apart. */
export function result(S, sums = []) {
  const m = S.calls, safe = mean(m.filter(c => c.marked).map(c => c.safe)), thin = mean(m.filter(c => c.sized && c.zone !== 'wide').map(c => c.size)), w = m.filter(c => c.zone === 'wide').map(c => c.size), wide = w.length ? Math.max(...w) : 0;
  const fit = (thin + wide) / 2 * (Math.min(thin, wide) >= .5 ? 1 : .4), out = S.fell || S.left, free = S.fell ? 0 : Math.max(0, 1 - S.rings.length * .5), ok = mean(sums.map(Number)); let craft = safe * .25 + fit * .5 + free * .1 + ok * .15; if (out) craft = Math.min(craft, .44);
  const own = S.fell ? 0 : S.own; return { craft, grade: craft >= .94 ? 'A' : craft >= .78 ? 'B' : craft >= .62 ? 'C' : craft >= .45 ? 'D' : 'E', safe, thin, wide, fit, free, sums: ok, own, gain: own / POT - 1, made: !out && own >= POT * (1 + TARGET), fell: S.fell, left: S.left, rings: S.rings.length };
}
export const pay = r => ({ xp: r.left ? 10 : r.fell ? 25 : Math.round(40 + 60 * clamp((r.craft - .3) / .6, 0, 1)), won: !r.fell && !r.left && r.craft >= .62, skill: { bets: r.craft, market: (r.thin + r.wide) / 2, mental: r.sums }, best: { crash98: Math.round(r.craft * 100) } });

// ---------- the three sums, each asked when it matters. ask: whole question for the Film Room as well (never cut)
export const SUMS = {
  JUL1: { id: 'lev', head: 'THE FUND, END OF 1997', q: 'It has $4.8 billion of its own, and holds $129 billion of investments. Roughly how many dollars held for each $1 of its own?', answer: 129 / 4.8, lo: 25, hi: 29, shown: 'about 27', why: '129 / 4.8 is about 27. That number is called LEVERAGE. It was reported as 28 to 1.' },
  JUL31: { id: 'one', head: 'SAY YOU HELD 25', q: 'You hold £25 for each £1 of your own. What you hold falls 1%. What % of your own money is gone?', answer: 25, lo: 25, hi: 25, shown: '25', why: '1% of £25 is 25p, out of your own £1: 25%. The move, times the leverage. A 4% fall and all of it is gone.' },
  AUG31: { id: 'self', head: 'THE FUND, END OF AUGUST', q: 'It now has $2.3 billion of its own and still holds $125 billion. Roughly how many dollars held for each $1 now?', answer: 125 / 2.3, lo: 50, hi: 58, shown: 'about 54', why: '125 / 2.3 is about 54. In July it was about 30. It bought nothing: its own money shrank, so its leverage rose by itself.' },
};
export const right = (s, v) => Number.isFinite(v) && v >= s.lo && v <= s.hi;

// ---------- the fund's own tower, at the dates we have figures for ($ billion, source P; the division is ours)
export const FUND = { JUL1: { own: 4.8, held: 129, when: 'END OF 1997' }, JUL31: { own: 4.1, held: 125, when: '31 JULY' }, AUG31: { own: 2.3, held: 125, when: '31 AUGUST' } };

// ---------- the script. news: real, and known by that day. say: Vega, made up. once: only on the first go
export const NEWS = {
  JUL1: ['A big fund in Connecticut made about 40% a year in 1995 and 1996, with this kind of trade.', 'P'], JUL31: ['Reported: a big Wall Street bank is closing its own desk of trades like yours.', 'W'],
  AUG17: ['Russia lets its currency fall, and stops paying some of its debts.', 'P'], AUG21: ['Russia has frightened everyone. They want only the safest things to hold.', 'P'],
  AUG31: ['Everyone runs for what is safest and easiest to sell. Gaps open in many countries at once.', 'P'], SEP10: ['The fund told its investors: down 52% this year. It asked them for new money.', 'N'],
  SEP23: ['14 firms put about $3.6 billion into the fund, for 90% of it. The Fed, the US central bank, was the host.', 'P, N'], OCT8: ['The Fed has cut its interest rate, from 5.50% to 5.25%, to calm things down.', 'F'],
  OCT16: ['The Fed cut its rate again yesterday, to 5.00%.', 'F'], NOV30: ['A third cut came on 17 November, to 4.75%.', 'F'], MAR31: ['The gap is 2.31. From 2.77, it came nearly half way back, not all the way.', 'F'],
};
export const INTRO = [
  "July 1998. This very room, before the ring. Four hundred people, my cardigan, my pager, and that's little Cass by the cake. She's six.",
  'A BOND is a loan that you can buy and sell. Companies pay more to borrow than the government does: today, 1.67% a year more. We call that THE GAP.',
  'The trade: buy company bonds, and sell government ones that you borrow. Then only the gap matters. It pays you while you wait, and more if it closes.',
  'If it opens, new bonds pay more than yours, so yours are worth less: you lose 7 pence on every £100 for each 0.01. It usually closes again. Watch that word, usually.',
  "Investors hand you £10 million until the end of March. Then they want every penny back, or they leave. Gold is that £10 million, your own money. Grey is borrowed.",
];
export const SAY = {
  JUL1: ['Your turn. How much will you hold for each £1 of your own? The next desk went in at 26, and has already chosen a boat. I am not marking July, so try what you like.'],
  JUL31: L => [L < 2 ? "You'd need glasses to see a move that small. At 1 to 1 your money hardly noticed. Now watch what borrowing does to a small move." : `You'd need glasses to see a move that small. Your own money noticed, though, because you hold ${times(L)} times as much. That's borrowing for you.`],
  JUL31b: ["Here's MY TEST. Say the gap opens 0.20 by the next date. Would you still be under 15 to 1? Over that, in a rush, the lender rings and sells for you."],
  AUG17: ['And MY SIZES. Gap under 2.00: little pay, a long way to fall, so hold 2 or 3. Over 2.50: good pay, so buy, 7 or more, if it passes my test. In between, sit still.'],
  AUG21: ['See the heads by the door? They hold what you hold, and they want out. Each head makes it dearer to sell. Three heads, and the lender gets nervous.'],
  AUG31: ['Look at the bottom of its tower. It did nothing, and it is standing on a biscuit. And 0.26 has happened now, so my test gets harder: half as much again, 0.39.'],
  NEXT: (L, sold) => [`That was the next desk. Same bonds as you, same idea, ${times(L)} to 1 by the end. They had to sell ${pounds(sold)}, and everybody else was selling too. There was nobody to sell it to.`],
  SEP10: ["Asking is honest. But now the whole street knows it must sell, so they sit and wait for a lower price."],
  SEP23: ['So the Fed lent a room and some coffee. The firms lent the money.'],
  OCT8: ["It's gone quiet on this floor too. But look what the gap pays now. This is what being small was FOR. Buy, but pass my test: nobody rings a bell when it's at its widest."],
  OCT16: ["We shut last Friday. Ours was wheat and bread; that is another story. One screen's still on. So: has anybody got money left?"],
  NOV30: ['Last choice. Then you hold it to the end of March, whatever comes. 2.45 is between my two lines. So what do we do between the lines?'],
};
export const REAL = ['Every gap on the board', 'Every line of news', 'What the fund had, and held', '14 firms, $3.6 billion', 'The three Fed cuts', 'About 7% for each 1.00', 'Others in the same trade', 'Closed nearly half by March'];
export const MADE = ['Nana Vega, Cass, the cake', 'Your £10M, the next desk', 'The lender: 30, or 15', 'The heads at the door', 'What it costs to sell', '7p exactly: it is rounded', 'The 200 other autumns', 'Any day between the dates'];
export const SOURCES = ["P  President's Working Group, Hedge Funds, Leverage, and the Lessons of Long-Term Capital Management, April 1999.", 'N  New York Fed president, testimony, 1 October 1998.   G  GAO/GGD-00-3.   H  federalreservehistory.org.', "F  FRED: BAA10Y, Moody's Baa company bond yield minus the 10-year US Treasury yield, and DFEDTAR, the Fed's target.", 'W  Wikipedia, where the page says "reported". 54 to 1 is our own division: 125 / 2.3.'];
export const TELL = [
  { ask: 'WHAT WAS IT?', tab: ['WHAT', 'WAS IT'], say: 'LTCM, Long-Term Capital Management, was a hedge fund: a private fund for rich investors. It bet that gaps between similar things, mostly bonds, would close. Each bet paid very little, so it borrowed: about 28 dollars held for each dollar of its own.', cards: [
    { text: 'It bet gaps would close, holding $28 for each $1 of its own.', ok: true }, { text: 'A fund that bet everything on Russia.', why: 'A myth. Russia was the trigger, but reported as only a small part of the loss.' }, { text: 'One rogue trader, hiding his losses.', why: 'A myth. It was the whole fund: tens of thousands of trades, the same bet at heart.' }] },
  { ask: 'WHAT WENT WRONG?', tab: ['WHAT WENT', 'WRONG'], say: 'In August 1998 Russia stopped paying some debts, and everyone ran for safety. Gaps opened everywhere at once. The fund lost 44 per cent in August, so its leverage jumped to over 50, although it had not grown.', cards: [
    { text: 'All its gaps opened at once, and losing money raised its leverage.', ok: true }, { text: 'Bad luck in one trade. The other thousands were safely spread out.', why: 'A myth. They were the same bet at heart, so they all moved together.' }, { text: 'The models were simply stupid.', why: 'Too easy. They had seen only calm years, and left out that others held the same trades.' }] },
  { ask: 'WHY NOT JUST SELL?', tab: ['WHY NOT', 'SELL'], say: 'It could not simply sell. Others held the same trades and were selling too, with few buyers. Each sale pushed the price further against whoever was left.', cards: [
    { text: 'Everyone in the same trade was selling, and hardly anyone was buying.', ok: true }, { text: 'It was against the law to sell.', why: 'No. It could sell, but only at prices that made its own losses worse.' }, { text: 'It never noticed it was losing.', why: 'It knew. On 2 September it told its investors, and asked for new money.' }] },
  { ask: 'HOW DID IT END?', tab: ['HOW DID', 'IT END'], say: 'On 23 September, 14 firms put in about 3.6 billion dollars for 90 per cent of it. The Fed hosted the meeting, but no public money was spent. By the end of 1999 the firms had their money back. The idea was not mad. The borrowing was.', cards: [
    { text: '14 firms paid about $3.6 billion for 90%. No public money.', ok: true }, { text: 'The government bailed it out with public money.', why: 'The myth to avoid. The Fed lent a room. Fourteen firms put in the money.' }, { text: 'It shut that day and every trade was worthless.', why: 'No. The trades were sold off slowly, and by the end of 1999 the firms had their money back.' }] },
];
export const answer = () => TELL.map(t => t.say);
export const pounds = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a < .0005 ? '£0' : a >= 9.995 ? `${s}£${a.toFixed(a >= 99.5 ? 0 : 1)}M` : a >= .9995 ? `${s}£${a.toFixed(2)}M` : `${s}£${Math.round(a * 1000)}K`; };
export const times = L => (Number.isFinite(L) ? (Math.abs(L - Math.round(L)) < .05 ? String(Math.round(L)) : L.toFixed(1)) : 'NONE LEFT');
