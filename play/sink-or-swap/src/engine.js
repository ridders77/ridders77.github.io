// The market. Pure maths, no drawing, so it can be tested on its own (tests/engine.test.mjs).
//
// One share, SQUID, trades in a real order book: every trade has a buyer and a seller, best price first.
// Behind the price is a hidden fair value V. Nobody sees V. The price drifts towards it because the crowd slowly works it out.
//   V moves by   V <- V + sigma * noise + jumps   (small headlines, big news crates)
//   Headlines come at random, about every 13 seconds, and one always comes if nothing at all has happened for 13 seconds.
// Who trades each tick, in this order:
//   1. the crowd's market makers post a ladder of quotes around their own guess, R
//   2. bots that quote post theirs, and the other bots send orders, in a shuffled order so nobody is always first
//   3. the crowd sends orders: some random, some following the herd, some informed (they pick off prices that are far from V)
// A bot is worth   equity = cash + shares * mid.   If equity falls below the margin line it is liquidated: its whole position is
// sold (or bought back) in the market at whatever price is there, and it is out.
import { makeBots } from './bots.js';

export const TICK = .05, START = 10000, TICKS = 640, PER_SECOND = 4;
export const rng = seed => { let a = seed >>> 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.n = () => Math.sqrt(-2 * Math.log(1 - f())) * Math.cos(6.283185307 * f()); f.int = n => Math.floor(f() * n); f.pick = a => a[Math.floor(f() * a.length)]; return f; };
const snap = p => Math.round(p / TICK) * TICK, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** The margin line at tick t: flat for the first stretch, then rising to just below the money everyone started with. */
export const line = t => { const k = clamp((t / TICKS - .1) / .86, 0, 1); return 8700 + 1150 * k ** 1.2; };

/** script: [{ at: tick, type }]. The types:
 *   crate     big news: the fair value V jumps and stays there
 *   whale     one buyer or seller with far too much to do. V does not move, so the price drifts back afterwards
 *   blackout  bots see frozen prices
 *   crash     buyers vanish, a wave of selling
 *   rumour    a false headline. The crowd believes it, V does not move, and then it is denied
 *   finger    a mistyped order twenty-odd times too big, all in one tick. V does not move
 *   rate      a decision everyone knows is coming: quotes thin out first, then V jumps, then a smaller second move
 *   freeze    a trading halt: nobody can trade, but V still moves, so the price opens somewhere else
 *   squeeze   sellers vanish and a wave of forced buying: the crash upside down, and it does not last
 *   bubble    the crowd talks itself into a higher and higher price while V does not move. Nobody knows when it pops
 *   surge     the margin line jumps up for ten seconds: the exchange wants everyone to hold a bigger cushion
 *   offer     somebody bids for the whole company, so the price sits at the offer. Then the deal happens, or it does not
 *   index     every index fund has to buy (or sell) at the same announced moment, whatever the price. V does not move
 *   erupt     V jumps up and down hard for twenty seconds. No direction, just very big moves */
export function createMatch({ seed = 1, script = [], bots = null } = {}) {
  const R = rng(seed), B = rng(seed ^ 0x5bd1e995), minds = bots || makeBots(rng(seed ^ 0x2545f491));
  const all = minds.map(b => ({ id: b.id, mind: b, cash: START, pos: 0, equity: START, out: null, place: null, peak: START, low: START, trades: 0, thought: '', lastAct: -99, hist: [START] }));
  const crowd = { id: 'crowd', cash: 0, pos: 0 }, makers = { id: 'makers', cash: 0, pos: 0 },   // the public: people who send orders, people who post quotes
     by = Object.fromEntries(all.map(b => [b.id, b])); by.crowd = crowd; by.makers = makers;
  let t = 0, V = 100, ref = 100, herd = 0, book = { bids: [], asks: [] }, mid = 100, bid = 99.9, ask = 100.1, over = false, events = [], frozenView = null, lastLead = null, lastBig = 0;
  const mids = [100], fairs = [100], lines = [line(0)], headlines = [], act = { burst: null, whale: null, blackout: 0, crash: 0, crate: null, rumour: null, finger: null, rate: null, freeze: null, squeeze: 0, bubble: null, surge: null, offer: null, index: null, erupt: 0 }, todo = [...script], log = [];
  const live = () => all.filter(b => !b.out), say = (type, o = {}) => { if (type !== 'trade' && type !== 'leader') lastBig = t; events.push({ type, t, ...o }); };

  /** The margin line now, including a surge: it covers 42% of the gap up to the money everyone started with. */
  const water = () => { const l = line(t), s = act.surge; return s && t >= s.at ? l + .42 * (START - l) * clamp(Math.min((t - s.at + 1) / 5, (s.at + 44 - t) / 8), 0, 1) : l; };
  const busy = () => !!(act.whale || act.crate || act.crash || act.blackout || act.rumour || act.finger || act.rate || act.freeze || act.squeeze || act.bubble || act.surge || act.offer || act.index || act.erupt);
  const post = (owner, side, px, qty) => { if (qty > 0) (side > 0 ? book.bids : book.asks).push({ owner, px: snap(px), qty }); };
  const sortBook = () => { book.bids.sort((a, b) => b.px - a.px); book.asks.sort((a, b) => a.px - b.px); };
  /** A market order: eat the other side of the book from the best price down, until filled. Nobody trades with themselves. */
  function take(who, side, qty, tag) {
    const q = side > 0 ? book.asks : book.bids, me = by[who]; let left = Math.round(qty), paid = 0; const from = {};
    for (let i = 0; i < q.length && left > 0;) {
      const o = q[i]; if (o.owner === who) { i++; continue; }
      const n = Math.min(left, o.qty), m = by[o.owner]; me.cash -= side * n * o.px; me.pos += side * n; m.cash += side * n * o.px; m.pos -= side * n;
      if (m.trades != null) m.trades++; paid += n * o.px; left -= n; o.qty -= n; from[o.owner] = (from[o.owner] || 0) + n; if (o.qty <= 0) q.splice(i, 1);
    }
    const done = Math.round(qty) - left; if (!done) return 0;
    if (me.trades != null) me.trades++;
    ref += side * done * (who === 'crowd' ? .0015 : .0006);                 // the crowd nudges its guess after every trade
    if (who !== 'crowd' || Object.keys(from).some(k => k !== 'makers') || tag) say('trade', { who, side, qty: done, px: paid / done, from, tag });
    return done;
  }
  function quoteMakers() {
    const tense = act.rate && !act.rate.done && t > act.rate.at - 18, thin = act.crash > 0 ? .22 : tense ? .5 : act.erupt > 0 ? .45 : 1, wide = (act.crash > 0 ? 3 : act.erupt > 0 ? 2 : 1) * (act.blackout > 0 ? 1.6 : 1) * (tense ? 1.8 : 1);
    const sellers = act.squeeze > 0 ? .2 : 1; if (act.offer) for (const s of [1, -1]) post('makers', s, act.offer.px - s * .15, 500);   // the bidder takes whatever is sold near the offer
    for (let i = 0; i < 14; i++) for (const s of [1, -1]) post('makers', s, ref - s * (.15 + i * .07) * wide * (s < 0 && act.squeeze > 0 ? 2.4 : 1), Math.max(1, Math.round((34 + i * 6 + R() * 22) * thin * (s < 0 ? sellers : 1))));
  }
  const touch = () => { sortBook(); if (book.bids[0]) bid = book.bids[0].px; if (book.asks[0]) ask = book.asks[0].px; mid = (bid + ask) / 2; };

  function start(e) {
    const s = R() < .5 ? -1 : 1;
    if (e.type === 'crate') act.crate = { open: t + 14, side: s, size: 1.6 + R() * 1.6 };
    if (e.type === 'whale') act.whale = { from: t + 18, to: t + 62, side: s, qty: 24 };
    if (e.type === 'blackout') act.blackout = 52;
    if (e.type === 'crash') act.crash = 74;
    if (e.type === 'rumour') { act.rumour = { side: s, from: t, deny: t + 40, size: 1 }; headlines.push({ t, side: s, size: 1.5, big: true }); }
    if (e.type === 'finger') act.finger = { side: s, at: t + 12, qty: 1100 };
    if (e.type === 'rate') act.rate = { at: t + 44, side: s, size: 1.7 + R() * 1.4, after: (R() < .5 ? -1 : 1) * (.7 + R() * .7), done: false };
    if (e.type === 'freeze') act.freeze = { left: 44, side: s, size: 1.4 + R() * 1.5 };
    if (e.type === 'squeeze') act.squeeze = 78;
    if (e.type === 'bubble') act.bubble = { from: t, pop: t + 46 + R.int(24), size: 2.8 + R() * 1.6 };
    if (e.type === 'surge') act.surge = { at: t + 12 };
    if (e.type === 'offer') { act.offer = { px: snap(mid + 2 + R() * 1.4), was: V, until: t + 46, deal: R() < .5 }; headlines.push({ t, side: 1, size: 2.5, crate: true }); }
    if (e.type === 'index') act.index = { at: t + 36, side: s };
    if (e.type === 'erupt') act.erupt = 84;
    say(e.type, { ...(e.type === 'offer' ? { px: act.offer.px } : {}), side: ['rumour', 'finger', 'index'].includes(e.type) ? s : ['whale', 'crate', 'rate', 'freeze', 'surge', 'erupt'].includes(e.type) ? 0 : ['squeeze', 'bubble', 'offer'].includes(e.type) ? 1 : -1 });
  }
  function world() {
    V += .06 * R.n();
    while (todo.length && todo[0].at <= t) start(todo.shift());
    if ((R() < 1 / 52 || t - lastBig >= 52) && !act.crash && !act.freeze && !act.squeeze && !act.bubble && !act.offer && !act.erupt) { const s = R() < .5 ? -1 : 1, j = s * (.35 + R() * .75); V += j; headlines.push({ t, side: s, size: Math.abs(j) }); say('headline', { side: s, size: Math.abs(j) }); }
    if (act.crate && t >= act.crate.open) { const { side, size } = act.crate; V += side * size; headlines.push({ t, side, size, crate: true }); say('crateOpen', { side, size }); act.crate = null; }
    if (act.whale && t === act.whale.from) say('whaleTrade', { side: act.whale.side }); if (act.whale && t >= act.whale.to) { say('whaleGone', { side: act.whale.side }); act.whale = null; }
    if (act.crash === 74) V -= 1.2; if (act.crash > 0 && --act.crash === 0) say('crashOver'); if (act.crash === 40) say('crashTurn');
    if (act.rumour && t >= act.rumour.deny) { const { side } = act.rumour; headlines.push({ t, side: -side, size: 1.5, big: true }); say('rumourDenied', { side: -side }); act.rumour = null; }
    if (act.finger && t > act.finger.at + 14) { say('fingerGone', { side: act.finger.side }); act.finger = null; }
    if (act.rate && t === act.rate.at) { const { side, size } = act.rate; V += side * size; headlines.push({ t, side, size, crate: true }); act.rate.done = true; say('rateOut', { side, size }); }
    if (act.rate && t === act.rate.at + 26) { V += act.rate.after; say('ratePress', { side: Math.sign(act.rate.after) }); act.rate = null; }
    if (act.freeze) { if (act.freeze.left === 22) { V += act.freeze.side * act.freeze.size; headlines.push({ t, side: act.freeze.side, size: act.freeze.size }); say('freezeNews', { side: act.freeze.side }); } if (--act.freeze.left <= 0) { const from = mid; ref += .8 * (V - ref); act.freeze = null; say('thaw', { side: Math.sign(ref - from), from }); } }
    if (act.squeeze === 78) V += .8; if (act.squeeze > 0 && --act.squeeze === 0) say('squeezeOver'); if (act.squeeze === 42) say('squeezeTurn');
    if (act.bubble) { const b = act.bubble; if (t === b.pop) say('bubblePop', { from: mid }); if (t >= b.pop + 16) act.bubble = null; }
    if (act.surge) { if (t === act.surge.at) say('surgeUp', { to: line(t) + .42 * (START - line(t)) }); if (t >= act.surge.at + 44) { act.surge = null; say('surgeOver'); } }
    if (act.offer) { const o = act.offer; V = o.px; if (t >= o.until) { act.offer = null; if (o.deal) say('offerDone', { px: o.px }); else { V = o.was - .4; headlines.push({ t, side: -1, size: 2.5, crate: true }); say('offerOff', { px: o.px }); } } }
    if (act.index) { if (t === act.index.at) say('indexGo', { side: act.index.side }); if (t >= act.index.at + 22) { say('indexDone', { side: act.index.side }); act.index = null; } }
    if (act.erupt > 0) { if (act.erupt % 7 === 0) { const s = R() < .5 ? -1 : 1, j = .7 + R() * 1.1; V += s * j; if (act.erupt < 84) say('bomb', { side: s, size: j }); } if (--act.erupt === 0) say('eruptOver'); else if (act.erupt === 40) say('eruptTurn'); }
    if (act.blackout === 52) frozenView = { mid, bid, ask, mids: mids.slice(-60), headlines: headlines.slice() }; if (act.blackout > 0 && --act.blackout === 0) { frozenView = null; say('lightsOn'); }
    V = clamp(V, 60, 150); const b = act.bubble, up = b ? (t - b.from) / (b.pop - b.from) : 0, dream = b && t < b.pop ? b.size * up * Math.sqrt(up) : 0, pull = act.offer ? .5 : dream || (b && t >= b.pop) ? .16 : act.erupt > 0 ? .14 : .05;   // how fast the crowd's guess moves, and towards what
    ref += pull * (V + dream - ref) + .02 * R.n(); herd = herd * .92 + .3 * R.n();
  }
  const rankNow = () => [...all].sort((a, b) => (a.out ? 1 : 0) - (b.out ? 1 : 0) || (a.out && b.out ? b.out.t - a.out.t || b.equity - a.equity : b.equity - a.equity));
  function botsAct() {
    const lead = rankNow()[0], order = live(); for (let i = order.length - 1; i > 0; i--) { const j = B.int(i + 1);[order[i], order[j]] = [order[j], order[i]]; }
    const base = { t, left: TICKS - t, mid, bid, ask, mids, headlines, line: water(), dark: act.blackout > 0 }, seen = frozenView ? { ...base, ...frozenView } : base, sends = [];
    for (const b of order) {
      const view = { ...seen, me: { cash: b.cash, pos: b.pos, equity: b.equity }, leader: lead.id === b.id ? null : { id: lead.id, pos: lead.pos }, guessFair: () => V };
      if (b.id !== 'brass' && !b.mind.homework) delete view.guessFair;         // only Old Brass (and a bot you build) does the homework, and its answer is noisy and late
      const a = b.mind.decide(view) || {}; if (a.thought) b.thought = a.thought;
      if (a.quote) { post(b.id, 1, Math.min(a.quote.bid, a.quote.ask - TICK), a.quote.bidQty); post(b.id, -1, a.quote.ask, a.quote.askQty); }
      if (a.trade) sends.push([b, a.trade]);
    }
    sortBook(); for (const [b, n] of sends) { b.lastAct = t; take(b.id, Math.sign(n), Math.abs(n)); }
  }
  function crowdActs() {
    const wild = act.crash > 0 || act.squeeze > 0 || act.erupt > 0 ? 2 : 1; let n = 0, p = Math.exp(-1.7 * wild), k = R(); while (k > p && n < 8) { n++; k *= R(); }
    for (let i = 0; i < n; i++) take('crowd', R() < .5 + .34 * Math.tanh(herd) ? 1 : -1, 6 + R.int(28));
    if (!act.rumour && !(act.bubble && t < act.bubble.pop)) for (let i = 0; i < 2; i++) if (R() < .5) { const a = book.asks[0], b = book.bids[0]; if (a && a.px < V - .22) take('crowd', 1, 10 + R.int(24)); else if (b && b.px > V + .22) take('crowd', -1, 10 + R.int(24)); }
    if (!act.burst && R() < 1 / 32) act.burst = { side: R() < .5 ? -1 : 1, until: t + 6 };   // somebody clumsy: a big order with no reason behind it
    if (act.burst) { take('crowd', act.burst.side, 80); if (t >= act.burst.until) act.burst = null; }
    if (act.whale && t >= act.whale.from) take('crowd', act.whale.side, act.whale.qty, 'whale');
    if (act.crash > 54) take('crowd', -1, 34, 'crash');
    if (act.squeeze > 52) take('crowd', 1, 40, 'squeeze');
    if (act.rumour && t < act.rumour.from + 26) take('crowd', act.rumour.side, 34, 'rumour');
    if (act.bubble) { if (t < act.bubble.pop) take('crowd', 1, 14, 'bubble'); else if (t < act.bubble.pop + 8) take('crowd', -1, 50, 'pop'); }
    if (act.index && t >= act.index.at) take('crowd', act.index.side, 95, 'index');
    if (act.finger && t === act.finger.at) { take('crowd', act.finger.side, act.finger.qty, 'finger'); say('fingerPress', { side: act.finger.side }); }
  }
  function settle() {
    if (act.freeze) return;                                                   // halted: nobody can be sold up, because nobody can sell
    const mark = () => live().forEach(b => { b.equity = b.cash + b.pos * mid; }); mark();
    for (;;) {                                                                // one liquidation can move the price enough to sink the next bot, so keep checking
      const b = live().sort((x, y) => x.equity - y.equity)[0]; if (b.equity >= water() || live().length < 2) break;
      const pos = b.pos; if (pos) take(b.id, -Math.sign(pos), Math.abs(pos), 'forced'); if (b.pos) { const s = -Math.sign(b.pos), n = Math.abs(b.pos), px = mid + s * 2; b.cash -= s * n * px; b.pos = 0; crowd.cash += s * n * px; crowd.pos -= s * n; }
      b.equity = b.cash; b.place = live().length; b.out = { t, equity: b.equity, pos }; say('out', { who: b.id, place: b.place, pos }); touch(); mark();
    }
    for (const b of live()) { b.peak = Math.max(b.peak, b.equity); b.low = Math.min(b.low, b.equity); }
    const l = rankNow()[0]; if (l.id !== lastLead) { if (lastLead) say('leader', { who: l.id, was: lastLead }); lastLead = l.id; }
  }
  const m = {
    bots: all, by, crowd, makers, get t() { return t; }, get over() { return over; }, get mid() { return mid; }, get bid() { return bid; }, get ask() { return ask; }, get fair() { return V; }, get book() { return book; }, mids, fairs, get act() { return act; }, get line() { return water(); }, lines, rank: rankNow, headlines, log, script,
    /** Throw in an event by hand (the director's buttons). */
    trigger(type) { todo.unshift({ at: t, type }); todo.sort((a, b) => a.at - b.at); m.directed = true; }, directed: false, busy,
    step() {
      if (over) return []; events = []; t++; world(); if (!act.freeze) { book = { bids: [], asks: [] }; quoteMakers(); touch(); botsAct(); crowdActs(); touch(); } settle(); mids.push(mid); fairs.push(V); lines.push(water()); for (const b of all) b.hist.push(b.equity);
      if (t >= TICKS || live().length === 1) { over = true; for (const b of live()) if (b.pos) { take(b.id, -Math.sign(b.pos), Math.abs(b.pos)); b.equity = b.cash + b.pos * mid; } live().sort((a, b) => b.equity - a.equity).forEach((b, i) => { b.place = i + 1; }); for (const b of all) b.hist[b.hist.length - 1] = b.equity; say('bell', { who: rankNow()[0].id }); }
      for (const e of events) if (e.type !== 'trade') log.push(e); return events;
    }
  };
  return m;
}
