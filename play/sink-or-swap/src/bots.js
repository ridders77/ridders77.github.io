// Ten trading ideas, one per bot. Eight play at a time: the first eight in seasons 1 to 3, and CAST4 in season 4. Each decide() sees only what a trader could see and returns what it wants to do:
//   { trade: +n buys, -n sells }  or  { quote: { bid, ask, bidQty, askQty } },  plus a thought for the screen.
// `target` bots work out the position they want, then trade towards it in chunks, so big moves take several orders.
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), side = n => n > 0 ? 'long' : n < 0 ? 'short' : 'flat', money = x => '$' + x.toFixed(2);
const towards = (want, pos, chunk, gap = 10) => { const d = Math.round(want - pos); return Math.abs(d) < gap ? 0 : clamp(d, -chunk, chunk); };

export const CLASSIC = ['penny', 'turbo', 'sproing', 'brass', 'dish', 'copycat', 'flip', 'marty'], CAST4 = ['penny', 'turbo', 'zip', 'brass', 'dish', 'wick', 'flip', 'marty'];
export function makeBots(R, cast = null) {
  const every = (n, off = 0) => t => (t + off) % n === 0;
  const all = [
    { id: 'penny', decide({ mid, mids, me }) {                                // market maker: buy a bit below, sell a bit above, lean away from what it holds
      const fair = mid, wob = mids.length > 12 ? sd(mids.slice(-12)) : .1, half = .04 + .1 * wob, lean = -me.pos * .0005, n = 8;
      return { quote: { bid: fair - half + lean, ask: fair + half + lean, bidQty: me.pos > 260 ? 0 : n, askQty: me.pos < -260 ? 0 : n }, thought: Math.abs(me.pos) > 120 ? `Holding ${Math.abs(me.pos)} too many ${me.pos > 0 ? 'longs' : 'shorts'}. Leaning my prices to shift them.` : `Buying at ${money(fair - half + lean)}, selling at ${money(fair + half + lean)}. The gap is my wage.` }; } },
    (() => { let want = 0; const tick = every(4, 1); return { id: 'turbo', decide({ t, mids, me, mid }) {   // momentum: whatever moved keeps moving
      if (mids.length < 16 || !tick(t)) return {}; const run = mid - mids[mids.length - 13];
      if (Math.abs(run) > 1.2) want = Math.sign(run) * 560; else if (want * run < -.2 * Math.abs(want)) want = 0;
      return { trade: towards(want, me.pos, 420), thought: want ? `Price has moved ${run > 0 ? '+' : '-'}${money(Math.abs(run))}. Chasing it.` : 'Nothing is moving. Engine idling.' }; } }; })(),
    (() => { let want = 0; const tick = every(4, 2); return { id: 'sproing', decide({ t, mids, me, mid, headlines }) { // mean reversion: a move with no news behind it snaps back
      if (mids.length < 26 || !tick(t)) return {}; const w = mids.slice(-32), gap = mid - mean(w), fresh = headlines.length && t - headlines.at(-1).t < 30;
      if (fresh) { if (want * headlines.at(-1).side < 0) want = 0; } else if (Math.abs(gap) > .6) want = -Math.sign(gap) * 340; else if (want * gap > -.06 * Math.abs(want)) want = 0;
      return { trade: towards(want, me.pos, 140), thought: want ? `Stretched ${money(Math.abs(gap))} from normal with no news. It will snap back.` : fresh ? 'There was real news. Not standing in front of that.' : 'Price looks normal. Waiting for a stretch.' }; } }; })(),
    (() => { let est = 100, off = 0, want = 0; const tick = every(16, 5); return { id: 'brass', decide({ t, mid, me, guessFair }) { // value: does the homework, slowly
      if (tick(t)) { off = off * .8 + .55 * R.n(); est = guessFair() + off; const d = est - mid; if (Math.abs(d) > .6) want = Math.sign(d) * 100; else if (want * d < 0) want = 0; }
      return { trade: t % 4 === 1 ? towards(want, me.pos, 60) : 0, thought: `I make it worth ${money(est)}. ${est - mid > .55 ? 'Cheap. Buying.' : mid - est > .55 ? 'Dear. Selling.' : 'Price is about right. Waiting.'}` }; } }; })(),
    (() => { let want = 0, until = 0, seen = 0; return { id: 'dish', decide({ t, headlines, me }) {         // news: first to read it, holds for a while, gets out
      while (seen < headlines.length) { const h = headlines[seen++]; if (t - h.t > 6) continue; const s = R() < .74 ? h.side : -h.side; want = s * (h.crate || h.big ? 240 : 150); until = t + (h.crate ? 46 : 26); return { trade: towards(want, me.pos, 260), thought: `${h.crate || h.big ? 'Big news' : 'News'} just landed. ${s > 0 ? 'Sounds good. Buying.' : 'Sounds bad. Selling.'}` }; }
      if (want && t > until) want = 0; return { trade: t % 3 === 0 ? towards(want, me.pos, 90) : 0, thought: want ? 'Holding until everyone else has read it.' : 'Scanning. Nothing on the wires.' }; } }; })(),
    (() => { const tick = every(18, 3); return { id: 'copycat', decide({ t, leader, me }) {                  // copies whoever is winning, a bit late
      if (!tick(t) || t < 60) return t < 60 ? { thought: 'Watching to see who is good at this.' } : {}; if (!leader) return { trade: 0, thought: "I'm winning? Who do I copy now?" };
      return { trade: towards(leader.pos * 2, me.pos, 200, 60), thought: `Copying ${NAMES[leader.id]}, who is ${side(leader.pos)}.` }; } }; })(),
    (() => { let want = 0; const tick = every(60, 9); return { id: 'flip', decide({ t, me }) {              // pure luck: the control in the experiment
      if (tick(t)) want = (R() < .5 ? 1 : -1) * 240; return { trade: t % 4 === 2 ? towards(want, me.pos, 240) : 0, thought: want ? `${want > 0 ? 'Heads. Long' : 'Tails. Short'}. That is the whole plan.` : 'Warming up the coin.' }; } }; })(),
    (() => { let bet = 120, dir = R() < .5 ? 1 : -1, from = null, streak = 0; const tick = every(52, 30); return { id: 'marty', decide({ t, me }) { // martingale: double after every loss, and switch sides
      if (tick(t)) { if (from != null) { if (me.equity < from) { bet = Math.min(960, bet * 2); streak++; dir = -dir; } else { bet = 120; streak = 0; } } from = me.equity; }
      return { trade: from == null ? 0 : t % 3 === 0 ? towards(dir * bet, me.pos, 200) : 0, thought: streak ? `Lost ${streak} in a row. Doubling to ${bet} shares. Due a win.` : 'Small bet. Easy money.' }; } }; })(),
    (() => { let want = 0, until = 0; return { id: 'zip', decide({ t, mids, mid, me }) {                      // speed: jumps on any sharp move the moment it happens, and is gone three seconds later
      if (mids.length < 4) return {}; const run = mid - mids[mids.length - 3];
      if (Math.abs(run) > .5) { want = Math.sign(run) * 400; until = t + 12; } else if (t > until) want = 0;
      return { trade: towards(want, me.pos, 260), thought: want ? `It moved ${money(Math.abs(run))} just now. I am already on it.` : 'Waiting. I have been waiting for a WHOLE SECOND.' }; } }; })(),
    (() => { let want = 0; const tick = every(4); return { id: 'wick', decide({ t, flow, me }) {              // order flow: adds up who is trading and stands on the other side. It never looks at the price, so it does not mind the dark
      if (flow.length < 40 || !tick(t)) return {}; let sum = 0; for (const n of flow.slice(-40)) sum += n;
      if (Math.abs(sum) > 300) want = -Math.sign(sum) * 240; else if (want * sum > 0) want = 0;
      return { trade: towards(want, me.pos, 80), thought: want ? `I hear a rush to ${want > 0 ? 'sell' : 'buy'}. When it stops, the price comes back.` : 'Shh. I am listening.' }; } }; })(),
  ];
  return (cast || CLASSIC).map(id => all.find(b => b.id === id));
}
export const NAMES = { penny: 'Penny', turbo: 'Turbo', sproing: 'Sproing', brass: 'Old Brass', dish: 'Dish', copycat: 'Copycat', flip: 'Flip', marty: 'Marty', zip: 'Zip', wick: 'Wick' };
