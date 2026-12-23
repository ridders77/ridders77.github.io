// THE CRASH ROOM, the sums: nothing here draws. Prices are index points, money is dollars, pos is contracts (+ bought, - sold).
// The one idea behind all of it: before you say how many, work out what a bad half hour would cost, and keep the clerk's deposit as well.
import { DAYS } from './crash-days.js';

/** A small seeded random number maker, so a go can be played again exactly. */
export function random(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), half = v => Math.round(v * 2) / 2;
export const POINT = 500, OUT_COST = 2, LOAN = 50000; // dollars a point; points to hand a contract back to the pit (made up); what Vega borrows if she is wiped out (made up)

// ---------- money
/** Holding pos contracts while the price goes from a to b: pos x (b - a) x $500. */
export const gain = (pos, a, b) => pos * (b - a) * POINT;
/** Trading `lots` at `price` when the board says `board`. side +1: the customer buys from you. You gain what you got above the board, or paid under it. */
export const edge = (side, lots, price, board) => side * (price - board) * lots * POINT;
export const needs = (pos, margin) => Math.abs(pos) * margin;
/**
 * The most contracts that can go through one more move as bad as `move` and still leave the clerk his margin.
 *   After the move: account - n x move x 500  must be at least  n x margin,   so   n = account / (margin + move x 500), rounded down.
 */
export const safeSize = (account, margin, move) => Math.max(0, Math.floor(account / (margin + move * POINT) + 1e-9));

// ---------- the day
const at = (day, id) => day.ticks.findIndex(t => t.id === id);
export const tickOf = (day, id) => day.ticks[at(day, id)];
/** The last futures price at or before this tick: while the pit is shut there is only the old one. */
export const lastPrice = (day, i) => { while (i > 0 && day.ticks[i].fut === null) i--; return day.ticks[i].fut; };
/** The biggest half-hour move seen up to and including tick i. Nights and the 15 minutes after the close are not half hours. */
export function worstHalfHour(day, i) {
  let worst = 0; const T = day.ticks, timed = t => /^\d/.test(t.clock) && t.fut !== null && t.id !== 'MCLOSE';
  for (let k = 1; k <= i; k++) if (timed(T[k]) && timed(T[k - 1]) && T[k].day === T[k - 1].day) worst = Math.max(worst, Math.abs(T[k].fut - T[k - 1].fut));
  return worst;
}
/** The last night's move known on Monday afternoon: Friday's close to the first price on Monday. */
export const lastNight = day => Math.abs(day.ticks[1].fut - day.ticks[0].fut);

// ---------- the sums. right(answer, given): exact for whole sums, 4% either way where the question says "about"
export function ruleSums(day, short = false) { // short: the first go stops at two sums, and is told the third
  const { run, fall, sell, done, at: price } = day.insurance, all = run * sell / 100, left = all - done, one = price * POINT, lots = left * 1e9 / one;
  const list = [
    { id: 'all', q: `$${run} billion is run by the rule. Prices are down ${fall}%, so it says: sell ${sell}%. How many $ billion is that?`, film: `October 1987. $${run} billion is run by a rule. Prices are down ${fall}%, so the rule says: sell ${sell}%. How many $ billion is that?`, unit: '$ BILLION', answer: all, near: 0, why: `${sell}% of ${run} is ${run} x ${sell / 100} = ${all}. That is $${all} billion.` },
    { id: 'left', q: `By Friday night, under $${done} billion of that $${all} billion had been sold. How many $ billion, at least, is still to come?`, film: `A rule says $${all} billion of shares must be sold. Less than $${done} billion has been sold so far. How many $ billion, at least, is still to come?`, unit: '$ BILLION', answer: left, near: 0, why: `${all} - ${done} = ${left}. ${short ? `That is about ${Math.round(lots / 1000)},000 contracts still to sell. ` : ''}And everyone in the pit could do that sum.` },
    { id: 'lots', q: `One contract is $${one.toLocaleString('en-GB')}. So $${left} billion is about how many THOUSAND contracts?`, unit: 'THOUSAND', answer: lots / 1000, near: .06, why: `8,000,000,000 / 141,000 is about ${Math.round(lots / 1000)},000 contracts, all wanting to sell.` },
  ]; return short ? list.slice(0, 2) : list;
}
export const LOOP = [
  { q: 'All that selling arrives. What does it do to the price?', picks: [{ text: 'Pushes it down', ok: true }, { text: 'Nothing at all', why: 'Somebody has to buy it all, and they only do that lower down.' }, { text: 'Holds it steady', why: 'More sellers than buyers means the price has to fall until somebody will buy.' }], film: 'October 1987. Many big funds follow one rule and all sell at once. What does that do to the price?', node: 'PRICE FALLS', why: 'More sellers than buyers, so the price drops until someone steps in.' },
  { q: 'The price has fallen. So what does the rule say now?', picks: [{ text: 'Sell more', ok: true }, { text: 'Stop now', why: 'The rule has no "enough". It only knows: prices fell, so sell some.' }, { text: 'Buy it back', why: 'The rule never looks for bargains. Prices fell, so it sells.' }], film: 'October 1987. Big funds follow a rule: prices fall, so sell some. All that selling pushes the price down. What does the rule say now?', node: 'RULE SAYS SELL', why: 'And round it goes. Each lap makes the next one. That is the loop.' },
];
/** The first go is told the first half of the loop and asked the second. i keeps its place in LOOP, for the drawing. */
export const loopFor = short => (short ? [{ ...LOOP[1], i: 1, q: 'That pushes the price down. What does the rule say now?' }] : LOOP.map((l, i) => ({ ...l, i })));
/** What the gap looks like it is worth: (index - futures) x $500 for one contract. */
export function gapSum(day, id) { const t = tickOf(day, id), gap = t.index - t.fut; return { id: 'gap', q: `Index ${t.index}, futures ${t.fut}. On one contract, how many dollars does that gap look worth?`, unit: 'DOLLARS', answer: gap * POINT, near: .05, why: `${t.index} - ${t.fut} = ${+gap.toFixed(2)} points. Times $500 is $${Math.round(gap * POINT).toLocaleString('en-GB')} a contract.` }; }
/** The same rule as for a price, asked straight out while the pit is shut. */
export function haltSum(account, margin, move) { const each = margin + move * POINT, a = safeSize(account, margin, move); return { id: 'halt', q: `You have ${money(account)}. A bad half hour is ${move} points. The clerk wants ${money(margin)} a contract. What is the most you can hold and live?`, unit: 'CONTRACTS', answer: a, near: 0, why: `${move} x $500 + ${money(margin)} = ${money(each)} behind each contract. ${money(account)} / ${money(each)} gives ${a}, rounded down.` }; }
/** A whole question for the Film Room about a price in the pit: everything you need to answer it again. (The Film Room keeps 170 letters.) */
export const priceAsked = v => `Pit, 1987. Board ${show(v.board)}. Worst half hour ${show(v.move)} points. You hold ${v.pos ? `${Math.abs(v.pos)} ${v.pos > 0 ? 'long' : 'short'}` : 'none'}. Account ${money(v.account)}, deposit ${money(v.margin)} each. What price, for how many?`;
/**
 * The same trade with the move going the other way: what a coin flip would have done. next is the price that really came. If that move was
 * under half of the worst half hour, the worst one is used instead, and said so. Nothing here changes the account.
 */
export function flip({ account, margin, move }, { held, price, lots, side, board, next, other = false }) {
  const real = Math.abs(next - board), same = real >= move / 2, by = same ? real : move, start = account + edge(side, lots, price, board), loss = Math.abs(held) * by * POINT, left = start - loss, need = needs(held, margin);
  return { held, other, by, same, start, loss, left, need, over: left < need, broke: left <= 0 };
}
/** Which trade to flip: the one that happened, or, if that one made you smaller, the customer who would have made you bigger. */
export function worst(v, q, side, next, yes) {
  const got = v.pos - side * q.lots, full = Math.abs(v.pos) + q.lots, other = !yes || Math.abs(got) < full, s = Math.abs(got) < full ? -side : side;
  return flip(v, { held: v.pos - s * q.lots, price: s > 0 ? q.ask : q.bid, lots: q.lots, side: s, board: v.board, next, other });
}
export const right = (sum, v) => { if (sum.id === 'lots' && v > 1000) v /= 1000; /* 57000 typed in full is still right */ return Number.isFinite(v) && Math.abs(v - sum.answer) <= Math.max(1e-6, Math.abs(sum.answer) * sum.near); };
export const money = v => `${v < 0 ? '-' : ''}$${Math.abs(Math.round(v)).toLocaleString('en-GB')}`;

// ---------- a price in the pit
/** The calm-day price still written on her card: 1 wide, for 10. Never right on this day, so pressing ENTER is never enough. */
export const calm = board => ({ bid: half(board - .5), ask: half(board + .5), lots: 10 });
/** What is on the pad when somebody asks. The card's 10 is only there for the first price: after that how many is up to you, starting from 1. */
export const fresh = (board, firstPrice) => ({ ...calm(board), lots: firstPrice ? 10 : 1 });
export const LIMIT = { lots: 12, wide: 2 }; // the widest price allowed is twice the worst half hour
export function fit(board, move, q, most = LIMIT.lots) { const far = half(move * 1.5); let bid = clamp(half(q.bid), board - far, board + far), ask = clamp(half(q.ask), board - far, board + far); if (ask - bid < .5) ask = bid + .5; return { bid, ask, lots: clamp(Math.round(q.lots), 1, most) }; }
/**
 * Marks for a price, by craft alone: nothing here looks at what the price did next.
 *   size (40%):  bought or sold, you must still be inside safeSize. Under two fifths of the room you have is a bit shy, so half marks.
 *   width (35%): between half the worst half hour and all of it.
 *   lean (25%):  holding none, stay in the middle (or up to a quarter of a worst move the way a customer who has told you his side will pay). Holding some, slide so that they go: down if long, up if short, but not past the board.
 */
export function judge({ bid, ask, lots }, { board, pos, account, margin, move, sells = null }) {
  const safe = safeSize(account, margin, move), room = Math.max(1, safe - Math.abs(pos)), shy = Math.ceil(room * .4), wide = ask - bid, mid = (bid + ask) / 2 - board, want = -Math.sign(pos) || 0, slid = mid * (want || 1), M = move;
  const size = lots <= room ? (lots >= shy ? 1 : .5) : (Math.abs(pos) + lots) * (margin + move * POINT) <= account * 1.34 ? .4 : 0;
  const width = wide >= M / 2 - .01 && wide <= M + .01 ? 1 : wide >= M / 4 && wide <= M * 1.5 ? .5 : 0;
  const told = !want && sells !== null ? mid * (sells ? -1 : 1) : 0, cute = told > Math.max(.5, M / 8) && told <= M / 4 + .01;
  const lean = cute ? 1 : !want ? (Math.abs(mid) <= Math.max(.5, M / 8) ? 1 : Math.abs(mid) <= M / 4 ? .5 : 0) : slid <= -.01 ? 0 : slid < .5 ? .25 : slid <= wide / 2 + .01 ? 1 : .5;
  const why = {
    size: safe <= Math.abs(pos) ? `You already hold ${Math.abs(pos)}. Safe is ${safe}.` : size === 1 ? `${lots} is safe: the most is ${room}.` : lots < shy ? `${lots} is shy. You had room for ${room}.` : `${lots} is too many. The most was ${room}.`,
    width: width === 1 ? `${show(wide)} wide suits a ${show(M)}-point move.` : `Too ${wide < M / 2 ? 'tight' : 'wide'}: ${show(Math.ceil(M) / 2)} to ${show(M)} is right.`,
    lean: cute ? `None held, and he ${sells ? 'sells: a bit low' : 'buys: a bit high'} is fair.` : !want ? (lean === 1 ? 'Holding none, and in the middle.' : 'You leaned, holding none. A guess.') : lean === 1 ? `${pos > 0 ? 'Long' : 'Short'} ${Math.abs(pos)}, so you leaned ${pos > 0 ? 'down' : 'up'}.` : lean === .5 ? 'Leaned past the board: a gift.' : `${pos > 0 ? 'Long' : 'Short'} ${Math.abs(pos)}: slide ${pos > 0 ? 'down' : 'up'} to lose some.`,
  };
  return { size, width, lean, score: size * .4 + width * .35 + lean * .25, safe, room, why };
}
export const show = v => String(Math.round(v * 100) / 100);
/** The price Vega would say: a full three quarters of the worst half hour wide, a bit over half of the size that is safe, leaning if she holds some. */
export function best({ board, pos, account, margin, move }) { const w = Math.max(.5, half(move * .75)), slide = pos ? -Math.sign(pos) * half(Math.min(w / 2, move / 5)) : 0, bid = half(board - w / 2 + slide); return { bid, ask: bid + w, lots: Math.ceil(Math.max(1, safeSize(account, margin, move) - Math.abs(pos)) * .6) }; }

// ---------- the go
/** Who comes at each price. The first go is always the same story; later the same people turn up in another order. */
export function cast(day, seed, goes) {
  const quotes = day.beats.filter(b => b.kind === 'quote'), r = random(seed + 17), list = quotes.map(b => b.who);
  if (goes > 0) for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return Object.fromEntries(quotes.map((b, i) => { const c = day.customers[list[i]]; return [b.id, { ...c, key: list[i], side: c.sells === null ? (goes > 0 && r() < .5 ? 1 : -1) : c.sells ? -1 : 1 }]; })); // side +1: buys from you
}
/** What changes on later goes: the help goes first, then the calm (a clock), then some of the money. */
export const rung = goes => ({ help: goes === 0, clock: goes >= 2 ? 45 : 0, stake: goes >= 3 ? 80000 : 100000 });
const KEPT = ['account', 'pos', 'i', 'borrowed', 'closed', 'moved', 'big', 'pad'];
export const MONDAY = 20; // XP paid at Monday's bell on a first go, out of the 40 for seeing it through
const WEIGHT = { rule: 1.5, gap: 1.2, quote: 1, night: .8, halt: .8, alive: 1.5 };

/** from: a place kept with S.keep(), to carry on from. */
export function createGo({ id = 'monday87', seed = 1, goes = 0, from = null } = {}) {
  const day = DAYS[id], R = rung(goes), beats = day.beats.filter(b => goes > 0 || !b.skipFirst), who = cast(day, seed, goes), marks = [], trades = [], path = [];
  const S = { day, beats, rung: R, who, account: R.stake, pos: 0, i: 0, borrowed: 0, closed: 0, moved: 0, big: 0, pad: false, marks, trades, path }; // big: how often the size was far too big. pad: Vega holds the pad for the next price
  if (from) { for (const k of KEPT) S[k] = from[k] ?? S[k]; marks.push(...from.marks); trades.push(...from.trades); }
  S.keep = () => ({ ...Object.fromEntries(KEPT.map(k => [k, S[k]])), marks: marks.map(m => ({ ...m })), trades: trades.map(m => ({ ...m })) });
  const price = () => lastPrice(day, S.i), margin = () => day.margin[day.ticks[S.i].day] || day.margin[day.ticks[1].day], move = () => worstHalfHour(day, S.i);
  S.view = () => ({ board: price(), pos: S.pos, account: S.account, margin: margin(), move: move() });
  /** Let the clock run to a tick, paying or being paid at every mark on the way. The clerk looks at every mark. */
  S.runTo = to => {
    const stop = at(day, to), events = [];
    while (S.i < stop) {
      const was = price(), oldMargin = margin(); S.i++; const now = price(), up = gain(S.pos, was, now); S.account += up; S.moved += up; const t = day.ticks[S.i];
      if (S.pos && S.account < needs(S.pos, margin())) {
        if (margin() > oldMargin && S.account >= needs(S.pos, oldMargin)) { const keep = Math.sign(S.pos) * Math.max(0, Math.floor(S.account / margin())); events.push({ kind: 'trim', tick: t, from: S.pos, to: keep }); trade(keep - S.pos, now, 'trim'); }
        else { events.push({ kind: 'closed', tick: t, pos: S.pos, left: S.account, need: needs(S.pos, margin()) }); trade(-S.pos, now, 'closed'); S.closed++; }
      }
      if (goes === 0 && day.beats.some(b => b.skipFirst && b.at === t.id)) cut(events); // a price the first go leaves out was also a chance to hand some back
      path.push({ id: t.id, account: S.account, pos: S.pos });
    }
    if (!S.pos && safeSize(S.account, margin(), Math.max(8.5, move())) < 1) { const add = LOAN - S.account; S.account += add; S.borrowed += add; events.push({ kind: 'loan', add }); }
    return events;
  };
  const trade = (n, at$, kind) => { if (!n) return; S.pos += n; trades.push({ tick: S.i, n, price: at$, kind }); };
  /** Vega gets you down to what is still safe, at the board's price, at the two times nobody asks you. */
  const cut = events => { const most = safeSize(S.account, margin(), move()), from = S.pos; if (Math.abs(from) <= most) return; const to = Math.sign(from) * most || 0; events.push({ kind: 'cut', tick: day.ticks[S.i], from, to }); trade(to - from, price(), 'back'); };
  const mark = (beat, kind, score, more = {}) => { marks.push({ beat: beat.id, kind, score, ...more }); };
  /** A customer has your price. They trade if it is close enough to the board, then the real next price arrives. */
  S.quote = (beat, q) => {
    const v = S.view(), c = who[beat.id], hers = S.pad, j = judge(q, { ...v, sells: c.sells }), b = best(v), off = c.side > 0 ? q.ask - v.board : v.board - q.bid, yes = off <= c.reach * v.move + 1e-9, start = S.account;
    // no deposit, no trade: the clerk lets through only what the account could put a deposit behind before the price moves
    const lots = yes ? q.lots - Math.min(q.lots, Math.max(0, Math.abs(S.pos - c.side * q.lots) - Math.max(Math.abs(S.pos), Math.floor(S.account / v.margin)))) : q.lots, refused = q.lots - lots;
    if (yes && lots) { const p = c.side > 0 ? q.ask : q.bid; S.account += edge(c.side, lots, p, v.board); trade(-c.side * lots, p, 'customer'); }
    if (hers) { j.score -= Math.max(0, j.size - .5) * .4; j.size = Math.min(.5, j.size); j.why.size = `${q.lots}, but Vega chose the most.`; }
    S.pad = false; if (j.size === 0) { S.big++; if (S.big >= 2) S.pad = true; }
    const held = S.pos, events = S.runTo(beat.to); mark(beat, 'quote', j.score, { size: j.size, width: j.width, lean: j.lean, closed: events.some(e => e.kind === 'closed') });
    return { ...j, lots, asked: q.lots, refused, view: v, who: c, yes, off, price: c.side > 0 ? q.ask : q.bid, held, change: S.account - start - events.filter(e => e.kind === 'loan').reduce((a, e) => a + e.add, 0), next: price(), best: b, events, hers, tooBig: j.size === 0, flip: worst(v, { ...q, lots }, c.side, price(), yes && lots > 0) };
  };
  /** The most she lets you offer while she holds the pad. */
  S.capped = () => { const v = S.view(); return Math.min(LIMIT.lots, best(v).lots); };
  /** Hand n contracts back to the pit, at OUT_COST points each. */
  S.handBack = n => { n = Math.min(Math.abs(S.pos), n); if (n <= 0) return 0; const cost = n * OUT_COST * POINT; S.account -= cost; trade(-Math.sign(S.pos) * n, price(), 'back'); return cost; };
  /** The most you could hold now and still live through one more bad half hour. */
  S.most = () => { const v = S.view(); return safeSize(v.account, v.margin, v.move); };
  const lent = list => list.filter(e => e.kind === 'loan').reduce((a, e) => a + e.add, 0); // borrowed money is never shown as a gain
  S.night = (beat, n) => {
    const v = S.view(), safe = safeSize(v.account, v.margin, lastNight(day)), k = Math.abs(n), score = k <= safe ? 1 : k <= safe * 1.5 ? .5 : 0; trade(n - S.pos, v.board, 'night'); const start = S.account, events = S.runTo(beat.via), mid = S.account, more = S.runTo(beat.to); cut(more);
    mark(beat, 'night', score); return { score, safe, carried: n, close: mid - start - lent(events), open: S.account - mid - lent(more), events: [...events, ...more] };
  };
  S.rule = (beat, hits) => mark(beat, 'rule', hits.filter(Boolean).length / hits.length);
  S.gap = (beat, sumOk, pickOk) => mark(beat, 'gap', sumOk === null ? +pickOk : (sumOk ? .25 : 0) + (pickOk ? .75 : 0)); // null: the sum was not asked
  S.halt = (beat, ok) => mark(beat, 'halt', ok ? 1 : 0);
  S.end = () => { if (S.pos) trade(-S.pos, price(), 'home'); return S.result(); };
  /** craft: 0 to 1. profit is shown apart from it. flipped: the same trades if every price move had gone the other way, so luck can be seen. */
  S.result = () => {
    const alive = S.closed ? Math.max(0, .4 - .2 * S.closed) : 1; let got = alive * WEIGHT.alive, of = WEIGHT.alive; for (const m of marks) { got += m.score * WEIGHT[m.kind]; of += WEIGHT[m.kind]; }
    const q = marks.filter(m => m.kind === 'quote'), avg = k => q.reduce((a, m) => a + m[k], 0) / (q.length || 1), of1 = k => marks.filter(m => m.kind === k).reduce((a, m, _, l) => a + m.score / l.length, 0);
    const craft = got / of; return { craft, grade: gradeOf(S.closed ? Math.min(craft, S.closed > 1 ? .7 : .85) : craft), profit: S.account - S.borrowed - R.stake, flipped: S.account - S.borrowed - R.stake - 2 * S.moved, closed: S.closed, size: avg('size'), width: avg('width'), lean: avg('lean'), sums: (of1('rule') + of1('halt')) / 2, gaps: of1('gap'), alive };
  };
  return S;
}
/** Anyone the clerk had to close out gets a B at best, and a C the second time. */
export const gradeOf = c => c >= .9 ? 'A' : c >= .78 ? 'B' : c >= .62 ? 'C' : c >= .45 ? 'D' : 'E';
/** 40 XP for seeing it through, up to 100 for the craft of the two days. Telling it afterwards is worth up to 20 more. */
export const pay = r => ({ xp: Math.round(40 + 60 * clamp((r.craft - .3) / .6, 0, 1)), won: r.craft >= .62, skill: { market: r.craft, stats: (r.sums + r.gaps) / 2 }, best: { crash: Math.round(r.craft * 100) } });
export const payTell = firstTry => ({ xp: 5 * firstTry });
/** The whole answer, and how long it takes to say at a calm 150 words a minute. */
export const answer = day => day.tell.map(t => t.say);
export const seconds = parts => Math.round(parts.join(' ').split(/\s+/).length / 150 * 60);
/** The same list in another order, the same for the same seed: so "always the first one" is never a plan. */
export function shuffle(list, seed) { const r = random(seed), a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
