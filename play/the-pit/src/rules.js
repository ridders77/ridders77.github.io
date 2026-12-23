/* THE PIT: fight rules. Pure maths, no page code, same seed = same fight. Who you fight, and all his numbers: rivals.js.
 *
 * VEGA'S RULE: "Tight for the needy, wide for the ones who know."
 *   A client who NEEDS to trade pays up to about 2 beyond fair, but hangs up on a market more than 2 wide (and that costs you).
 *   A client who KNOWS has seen every die. He trades only when your price is wrong, always takes 3 lots, and hits more than twice as hard.
 *   His tell says which he probably is before he acts: sweat for needs, a straightened tie for knows, honest 90% of the time.
 *   Why a real market maker thinks this way: the spread is what you charge for the risk that the other side knows more than you.
 *   Little risk, tight price, win the business. Big risk, wide price, then learn from which side he takes.
 *
 * THREE NUMBERS TO KEEP APART
 *   pub    fair value from the dice showing: sum of what's up + 3.5 for each hidden die.
 *   total  what the contract will settle at. Fixed from the start of the round. A client who KNOWS knows it.
 *   bayes  fair value given the dice AND everything the client has done: P(needs) x pub + P(knows) x E[total | evidence].
 *
 * WHAT THE PLAYER KNOWS. This client is one of these "worlds": needs to buy, needs to sell, or knows that the total is n ... 6n.
 * The probability of a world is prior x likelihood, scaled to add to 1:
 *   prior        needs to buy 1/3, needs to sell 1/3, knows that the total is V: 1/3 x (chance that the hidden dice add up to V - showing)
 *                (redone when a die turns, which is all it takes to learn from the new die)
 *   likelihood   the product over this client's prices so far of: chance of the tell, and chance of what the player saw him do
 *                (side, lots, and who got hurt by how much: damage is on the screen, so it is evidence)
 * Likelihoods start again at 1 when a new client comes on the line. The demo's script and its honest tells are never used.
 *
 * A QUOTE'S VALUE = expected damage dealt minus taken this beat, averaged over the worlds. It looks one beat ahead only, and
 * ignores the HEAVY bonus, so the right quote never depends on the combo.
 *
 * REASONS (one per quote that isn't clean, see reasonFor)
 *   clean   value within `tolerance` of the best allowed quote
 *   stale   an old price was left up: the clock ran out on it, or it was posted again after a die turned
 *   fair    the middle is on the wrong number for the information shown
 *   lean    he needs to trade one way and you didn't shift (far enough) to charge him for it
 *   greedy  you shifted the right way, but too far: he often walks, or your other price is a gift
 *   follow  he looks informed, and your middle isn't where his trades and passes point
 *   chase   he looks informed, you moved the right way, but past what he has told you
 *   tight   the middle is fine, a wider market was worth more
 *   wide    the middle is fine, a narrower market was worth more
 *
 * HINTS (demo only). fight.hint() is the one thing to say now; fight.hints() is everything worth saying now, in order.
 * Every hint is true when it is given, whatever the hidden dice are: tests/rules.test.mjs checks each against the dice.
 * Every hint carries these vars, and bid/ask is always the best quote by the maths above:
 *   { showing: total of dice up, hidden: how many are hidden, hiddenWorth: 3.5 x hidden, fair: showing + hiddenWorth,
 *     worth: bayes to 2dp, width: widest allowed, spread: ask - bid, bid, ask, times: how often this key has come up this round }
 * and some carry more:
 *   market      first beat: what a bid and an ask are            { n: dice in the contract }
 *   fair        first beat: working out fair                     -
 *   around      put the market around fair, direction unknown    { traded: has he traded yet (then the evidence is mixed) }
 *   slow        the clock ran out                                { stood: true if an old price stood, false if the pad was sent }
 *   fairAgain   last quote's middle was on the wrong number      { yours: your middle, was: fair then, turned: has a die turned since }
 *   turned      a die just turned, so work fair out again        { die, was: old fair, knew: true if this client has seen it already }
 *   newClient   rounds 2 and 3: forget the last one, start again { round: 2|3 }
 *   sweat, tie  that tell is showing: what it means              -
 *   wide        he probably knows, no trade yet: go wide         -
 *   lean        he only trades one way: shift towards it         { dir: 1 he buys | -1 he sells, guess: true if he hasn't traded yet, last: 'traded'|'passed', further: is that further than last time, only: has he traded no other way }
 *   flip        the same, first time it's the other way from last round
 *   gift        he traded the other way because your price was past fair, so he probably leans the other way { dir: likely side, side: what he did }
 *   greedy      right way, but you leaned too far                { dir, how: 'walked' | 'crossed' (your other price went past fair) | 'paid', back: is the best middle nearer fair than yours was }
 *   follow      he knows and traded: centre on what that says    { dir: 1 he bought | -1 he sold, price, limit: the total is this or beyond, lo, hi, move: 1|-1|0 best middle against your last }
 *   tighten     he knows and found nothing                       { lo, hi: the total is in here, lucky: that market was too tight at the time }
 *   good        that was right, same again                       { combo, heavy: is the next punch heavy, outcome: of last beat }
 *
 * ADDED TO THE BLUEPRINT'S INTERFACE
 *   state():  demo, priorKnows, call: { index, count, fresh } which client of the round this is, and is this his first price
 *   quote():  round, beat, bid, ask, timedOut, stood, tell, showing (dice up), hidden (count), off (your middle - pub), pos,
 *             cost (best value - yours), fresh (a new client is next), after: { bayes, belief } once his action is taken into account
 *   quote() throws, with check()'s reason, if the quote isn't allowed. fight.fit(bid, ask, side) makes any pair allowed.
 *   ko is whoever got knocked out. belief: buy + sell = needs, and needs + knows = 1.
 *   outcome 'whiff': he knows and found nothing. No damage if you were 3 or more wide, but the player can still tell him from someone
 *   who needs it: a needy client never passes quietly on a market that wide, he hangs up.
 *   outcome 'snub': he needed to trade, your market was too wide, he hung up.
 *   bell(), and result().rounds: mode and side of the last client, and clients: [{ mode, side, from }] for all of them.
 *   edge is per lot, + in your favour, against fair for a client who needs to trade and against the total for one who knows.
 *   After a KO there is no bell to ring, but bell() still returns the settled round.
 *   fight.best(): the best quote now, from public information only. result().moment: the best thing you did, or null.
 *
 * RIVALS WITH THEIR OWN RULES (Jack, Nano, Moe, the Whale). The engine is the same: a list of worlds, a tell, the best price by trying
 * them all. What differs is in rivals.js, as switches and hooks, and state() and quote() carry a few more public facts:
 *   crowd    state().shouts: who is shouting, [{ side, lots }].  e.fills: who traded.  At the bell your position hurts: bell().pain
 *   live     after a price is sent, fight.live() may turn a die. Then the price can move, or be pulled: quote(b, a, { pulled })
 *   redeal   new dice for every price, some of them worth double or triple (state().mults), settled at once: e.dice, e.total
 *   tide     every trade moves fair by one: state().tide.  e.flow is the side that traded, with you or next door
 */
import { RIVALS } from './rivals.js';
export { RIVALS };

const TICK = 0.5, EPS = 1e-9, DIE = 3.5, SIZE_P = [0.5, 0.3, 0.2];

/* One uniform number per (seed, labels...), so every choice of quotes meets the same dice, tells and moods. */
function unif(seed, ...keys) {
  let h = Math.imul(seed >>> 0, 0x9e3779b1);
  for (const k of keys) {
    h = Math.imul(h ^ (k + 0x9e3779b9), 0x85ebca6b); h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  }
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const sum = a => a.reduce((x, y) => x + y, 0);
const r2 = x => Math.round(x * 100) / 100;

// ---------- the client
/* Everyone this round's client could be: needs to buy, needs to sell, or knows that the total is n, n+1, ..., 6n. */
export const worldsFor = n => [{ mode: 'needs', side: 1 }, { mode: 'needs', side: -1 },
  ...Array.from({ length: 5 * n + 1 }, (_, i) => ({ mode: 'knows', side: 0, total: n + i }))];

/* Chance that `hidden` dice add up to `total`, built up one die at a time. */
const WAYS = [[1]];
export function chanceOfSum(hidden, total) {
  while (WAYS.length <= hidden) {
    const was = WAYS.at(-1), now = Array(was.length + 6).fill(0);
    was.forEach((p, i) => { for (let v = 1; v <= 6; v++) now[i + v] += p / 6; });
    WAYS.push(now);
  }
  return WAYS[hidden][total] || 0;
}

/* Chance that a client who needs to trade accepts a price d points beyond fair. */
export const needsProb = (d, P = RIVALS.lenny) => 1 / (1 + Math.exp((d - P.m) / P.s));
/* Everything this client might do to a quote, with probabilities adding to 1.
   Each entry: { p, side, lots, price, edge (per lot, + good for you), dmg (+ dealt, - taken) } */
export function outcomes(world, bid, ask, pub, P = RIVALS.lenny) {
  const deal = (p, side, lots, ref, hard = 1) => {
    const price = side > 0 ? ask : bid, edge = side * (price - ref) + 0; // + 0 turns -0 into 0
    return { p, side, lots, price, edge, dmg: Math.sign(edge) * Math.min(P.maxHit, Math.round(Math.abs(edge) * lots * P.scale * hard)) };
  };
  const pass = (p, dmg) => ({ p, side: 0, lots: 0, price: null, edge: 0, dmg });
  if (world.mode === 'knows') {
    const buy = world.total - ask, sell = bid - world.total; // what he gains per lot each way
    if (Math.max(buy, sell) < P.minEdge - EPS) return [pass(1, P.counter[(ask - bid) / TICK - 1])];
    return [buy > sell ? deal(1, 1, 3, world.total, P.knowsX) : deal(1, -1, 3, world.total, P.knowsX)];
  }
  const own = world.side, d = own > 0 ? ask - pub : pub - bid, gift = own > 0 ? bid - pub : pub - ask;
  // If the price on his other side is wrong by half a point he takes the free money instead, all 3 lots of it.
  if (gift >= P.gift - EPS) return [deal(1, -own, 3, pub)];
  if (ask - bid > P.needsWidth + EPS) return [pass(1, -P.snub)]; // too wide: he hangs up
  const p = needsProb(d, P), list = SIZE_P.map((q, i) => deal(p * q, own, i + 1, pub));
  list.push(pass(1 - p, 0));
  return list;
}
/* What he does, by this rival's own rule if he has one (see hooks in rivals.js). view = { post, W, pub, max, width, P, round, beat, pos, last } */
const acts = (view, w, bid, ask) => view.P.hooks?.outcomes ? view.P.hooks.outcomes(outcomes, w, bid, ask, view.pub, view.P, view) : outcomes(w, bid, ask, view.pub, view.P);

/* Expected damage of a quote, split into the part from "needs" worlds and the part from "knows" worlds. */
export function quoteValue(view, bid, ask) {
  const v = { needs: 0, knows: 0, total: 0 };
  view.W.forEach((w, i) => { const q = view.post[i]; if (q) for (const o of acts(view, w, bid, ask)) v[w.mode === 'knows' ? 'knows' : 'needs'] += q * o.p * (o.dmg + (o.later || 0)); }); // later: what the position left behind is worth
  v.total = v.needs + v.knows;
  return v;
}
const lastShift = view => view.P.hooks?.shift ? view.P.hooks.shift(view) : plainShift(view); // bayes - pub
const plainShift = ({ W, post, pub }) => sum(W.map((w, i) => w.mode === 'knows' ? post[i] * (w.total - pub) : 0));
const beliefOf = ({ W, post }) => {
  const of = test => sum(post.filter((_, i) => test(W[i])));
  return { needs: of(w => w.mode !== 'knows'), knows: of(w => w.mode === 'knows'), buy: of(w => w.mode !== 'knows' && w.side > 0), sell: of(w => w.mode !== 'knows' && w.side < 0) };
};

/* The best quote among those allowed by `ok`, by trying them all. Ties go to the middle nearest bayes. */
export function search(view, ok = () => true) {
  const { pub, width } = view, bayes = pub + lastShift(view), low = Math.max(0, pub - width - 9), high = Math.min(view.max, pub + 9 + width);
  let top = null;
  for (let bid = Math.ceil(low / TICK) * TICK; bid < high; bid += TICK) for (let ask = bid + TICK; ask <= Math.min(high, bid + width) + EPS; ask += TICK) {
    if (!ok(bid, ask)) continue;
    const v = quoteValue(view, bid, ask), far = Math.abs((bid + ask) / 2 - bayes);
    if (!top || v.total > top.value + EPS || (v.total > top.value - EPS && far < top.far - EPS)) top = { bid, ask, value: v.total, v, far };
  }
  return top;
}

/* The single most useful criticism. Try two one-step repairs:
     move the middle, keeping the width      -> fair / lean / greedy / follow / chase
     change the width, keeping the middle    -> tight / wide   (middle may shift a quarter point, to stay on half-point prices)
   First of all: a market so wide that a client who probably needs to trade will hang up is simply wide.
   The bigger gain is the criticism, except that a middle which gains more than the tolerance always comes first, unless the
   width gains twice as much. A middle repair is then named by which clients the gain comes from, and by where your middle is
   compared with pub and the repaired middle ("aim"):
     on the far side of pub, by more than aim is on its side  -> fair, or follow if a client who knows was pointing the other way
     short of aim    -> lean if the gain comes from clients who need to trade, follow if from clients who know
                        (with no evidence pointing that way, the shift is only a half-point rounding quirk, so the width is named)
     beyond aim      -> greedy if he needs to trade and you know which way, chase if he knows and pointed that way, otherwise fair */
export function reasonFor(view, bid, ask, best = search(view)) {
  if (view.P.hooks?.reason) return view.P.hooks.reason(view, bid, ask, best);
  const { post, pub, P } = view, mid = (bid + ask) / 2, spread = ask - bid, now = quoteValue(view, bid, ask), b = beliefOf(view), shift = lastShift(view);
  let move = search(view, (x, y) => Math.abs(y - x - spread) < EPS);
  const size = search(view, (x, y) => Math.abs((x + y) / 2 - mid) < 0.25 + EPS) || { value: -Infinity };
  if (b.needs > 0.5 && spread > P.needsWidth + EPS && best.ask - best.bid <= P.needsWidth + EPS) return 'wide'; // he hangs up, whatever else is wrong
  const byMove = move.value - now.total, bySize = size.value - now.total;
  if (bySize > byMove + EPS && (byMove <= P.tolerance + EPS || bySize > 2 * byMove)) return size.ask - size.bid > spread ? 'tight' : 'wide';
  if (byMove < EPS) move = best; // neither repair helps alone: compare with the best quote
  const aim = (move.bid + move.ask) / 2 - pub, off = mid - pub, dir = Math.sign(aim);
  const widthWord = best.ask - best.bid > spread ? 'tight' : 'wide', told = b.knows > 0.5 && dir * shift >= 0.5;
  if (Math.abs(aim - off) < EPS) return widthWord;
  if (dir * off <= 0 && Math.abs(off) > Math.abs(aim) - EPS) return told ? 'follow' : 'fair';
  const fromNeeds = move.v.needs - now.needs > move.v.knows - now.knows;
  if (dir * off < dir * aim) {
    if (fromNeeds) return dir * (post[0] - post[1]) > EPS ? 'lean' : widthWord;
    return dir * shift > EPS ? 'follow' : widthWord;
  }
  if (!fromNeeds) return told ? 'chase' : 'fair';
  return Math.max(b.buy, b.sell) > 0.75 * b.needs ? 'greedy' : 'fair';
}

// ---------- how sharp he is
/* Level 0 is the first try, and Lenny's first rematch. Every win brings him back one star sharper, up to three.
   hpThem is his health (yours never changes) and the clock gets shorter. `more` is what else is new, in words for the card before the fight.
   Health and time are not in the value of a quote, so the best price at every level is worked out in exactly the same way. */
export const SHARP = {
  lenny: [{ hpThem: 70, clock: 18 }, { hpThem: 80, clock: 16 }, { hpThem: 86, clock: 14, tells: { needs: { sweat: .78, tie: .08, none: .14 }, knows: { sweat: .08, tie: .78, none: .14 } }, more: 'He fakes his tells more.' }, { hpThem: 94, clock: 12, tells: { needs: { sweat: .7, tie: .12, none: .18 }, knows: { sweat: .12, tie: .7, none: .18 } }, more: 'He fakes his tells a lot.' }],
  jack: [{ hpThem: 100, clock: 24 }, { hpThem: 106, clock: 18 }, { hpThem: 112, clock: 15, pain: .8, more: 'Holding hurts more.' }, { hpThem: 120, clock: 12, pain: 1, more: 'Holding hurts a lot more.' }],
  nano: [{ hpThem: 75, clock: 18, live: 5 }, { hpThem: 84, clock: 15, live: 3.8 }, { hpThem: 94, clock: 12, live: 3, snipeX: 2.8, more: 'Stale prices hurt more.' }, { hpThem: 104, clock: 10, live: 2.4, snipeX: 3.4, more: 'Stale prices hurt a lot more.' }],
  moe: [{ hpThem: 125, clock: 24 }, { hpThem: 135, clock: 18 }, { hpThem: 140, clock: 15, priorKnows: .5, more: 'More mates have seen the dice.' }, { hpThem: 150, clock: 12, priorKnows: .55, more: 'Most mates have seen the dice.' }],
  whale: [{ hpThem: 60, clock: 25 }, { hpThem: 66, clock: 20 }, { hpThem: 74, clock: 16 }, { hpThem: 84, clock: 13 }],
};
/** The record of a rival at this level: rivals.js with the changes above. */
export const recordFor = (rival, level = 0) => ({ ...RIVALS[rival], ...RIVALS[rival].rematch, ...SHARP[rival]?.[Math.min(3, Math.max(0, level))] });

// ---------- the fight
export function createFight({ rival = 'lenny', seed = 1, demo = false, level = 0 } = {}) {
  const setup = demo ? RIVALS[rival].demo : RIVALS[rival].rematch, P = demo ? { ...RIVALS[rival], ...setup } : recordFor(rival, level);
  const full = { you: P.hp, them: P.hpThem || P.hp }, hp = { ...full }, log = [], rounds = [];
  let round = 0, beat = 0, phase = 'quote', combo = 0, heavy = false;
  let n, dice, clients, pos, cash, edgeSum, quote, tell, W, like, told, hinted;
  let mults, shouts, tide, turns, turned, sent, settled; // only for rivals with their own rules, see the top of this file
  const H = P.hooks || {};

  const upAt = b => P.redeal ? deal().up : P.live ? 1 + turns.slice(0, b).filter(Boolean).length + (b === beat && turned ? 1 : 0) : P.rounds[round].up[b];
  const deal = () => { const d = P.rounds[round].deals; return d[Math.floor(d.length * unif(seed, 7, round, beat))]; };
  const worth = (v, i) => v * mults[i], total = () => sum(dice.map(worth)) + tide; // what the contract is worth once every die is up
  const most = () => 6 * sum(mults) + (P.tideMax || 0);
  const beats = () => P.rounds[round].up.length;
  const up = (b = beat) => dice.slice(0, upAt(b));
  const pubAt = b => sum(up(b).map(worth)) + DIE * sum(mults.slice(upAt(b))) + tide;
  const turnedAt = b => P.redeal ? null : P.live ? (turned ? upAt(b) - 1 : null) : b > 0 && upAt(b) > upAt(b - 1) ? upAt(b) - 1 : null;
  const client = () => clients[clients.length - 1], freshAt = b => P.calls.includes(b);
  const roundLog = () => log.filter(e => e.round === round), callLog = () => roundLog().filter(e => e.beat >= client().from);

  /* Everything public: the beliefs (prior x likelihood, scaled to add to 1), fair from the dice, and the widest market allowed. */
  function look() {
    const shown = sum(up()), hidden = n - upAt(beat);
    const w = W.map((x, i) => like[i] && like[i] * (x.p !== undefined ? x.p : x.mode === 'knows' ? P.priorKnows * chanceOfSum(hidden, x.total - shown) : (1 - P.priorKnows) / 2)), t = sum(w);
    return { W, post: w.map(x => x / t), pub: pubAt(beat), max: most(), width: P.width[round], P, round, beat, pos, last: roundLog().at(-1) || null,
      beats: beats(), shouts, tide, sd: Math.sqrt(35 / 12 * sum(mults.slice(upAt(beat)).map(m => m * m))) };
  }
  const learn = f => { like = like.map((p, i) => p && p * f(W[i])); const t = Math.max(...like); like = like.map(x => x / t); };

  function drawTell() {
    if (H.tells) { // chances by name, for this client and moment
      const odds = H.tells(client(), { beat, turning: P.live && turns[beat] }); let u = unif(seed, 4, round, beat); tell = null;
      for (const [k, p] of Object.entries(odds)) { if (u < p) { tell = k === 'none' ? null : k; break; } u -= p; }
      return learn(w => H.tells(w, { beat, turning: false })[tell || 'none']);
    }
    const t = P.tells[client().mode], u = unif(seed, 4, round, beat);
    if (setup.honest) tell = beat === 0 || u < Math.max(t.sweat, t.tie) ? (t.sweat > t.tie ? 'sweat' : 'tie') : null;
    else tell = u < t.sweat ? 'sweat' : u < t.sweat + t.tie ? 'tie' : null;
    learn(w => P.tells[w.mode][tell || 'none']);
  }
  function newClient() {
    if (H.worlds) { // he is one of these worlds, drawn with the same chances the player is told
      W = H.worlds({ P, round, mults, up: upAt(beat), showing: sum(up().map(worth)), hidden: mults.slice(upAt(beat)) });
      let u = unif(seed, 2, round, beat), i = 0; while (i < W.length - 1 && u >= W[i].p) u -= W[i++].p;
      clients.push({ ...W[i], from: beat }); like = W.map(() => 1); told = {}; hinted = null; return;
    }
    const c = setup.script ? setup.script[round] : unif(seed, 2, round, beat) < P.priorKnows ? { mode: 'knows', side: 0 } : { mode: 'needs', side: unif(seed, 3, round, beat) < 0.5 ? 1 : -1 };
    clients.push({ mode: c.mode, side: c.side, from: beat }); like = W.map(() => 1); told = {}; hinted = null;
  }
  /** New dice for one price, with some of them worth more. */
  function redeal() {
    ({ mults } = deal()); n = mults.length; dice = mults.map((_, i) => 1 + Math.floor(6 * unif(seed, 8, round, beat * 10 + i)));
  }
  /** The start of a price for a rival with his own rules: who is shouting, and new dice if he deals every time. */
  function startBeat() {
    turned = false; sent = null; if (P.redeal) redeal();
    if (P.crowd) shouts = Array.from({ length: P.rounds[round].crowd }, (_, i) => {
      const u = unif(seed, 10, round, beat * 10 + i); return { side: unif(seed, 9, round, beat * 10 + i) < .5 ? 1 : -1, lots: u < .4 ? 1 : u < .7 ? 2 : 3 };
    });
  }
  function startRound() {
    tide = 0; shouts = null; turns = []; settled = 0; mults = Array(P.rounds[round].n).fill(1);
    if (P.live) { // dice 2 to n-1 turn while a price is live, at random moments: the last one waits for the bell
      let left = P.rounds[round].n - 2; for (let b = 0; b < beats(); b++) { const go = unif(seed, 11, round, b) < left / (beats() - b); turns.push(go); left -= go; }
    }
    n = P.rounds[round].n; beat = 0; pos = 0; cash = 0; edgeSum = 0; quote = null; phase = 'quote'; clients = [];
    dice = Array.from({ length: n }, (_, i) => 1 + Math.floor(6 * unif(seed, 1, round, i)));
    const ends = setup.script?.[round].ends; if (ends) dice.splice(n - 2, 2, ...ends[Math.floor(ends.length * unif(seed, 5, round))]);
    if (P.hooks?.deal) dice = P.hooks.deal(dice, round, demo);
    startBeat(); W = worldsFor(n); newClient(); drawTell();
  }
  /* pnl = cash + pos x V. Edge was fixed when each trade was done; luck is what the hidden dice added.
     Luck averages zero because each trade's reference value is the true mean of V given all that the trade depended on.
     (Trades with a client who knows are measured against V itself, so they add no luck at all.) */
  function settle() {
    const V = P.redeal ? null : total(), pnl = P.redeal ? cash + settled : cash + pos * V, { mode, side } = client();
    const r = { dice: dice.slice(), V, pos, pnl, edge: edgeSum, luck: pnl - edgeSum, mode, side, clients: structuredClone(clients) };
    if (P.crowd) { // what you are still holding has to go over the side, and the more it is the worse the price: lots squared
      r.pain = phase === 'over' ? 0 : Math.round(P.pain * pos * pos); hp.you = Math.max(0, hp.you - r.pain); r.hp = { ...hp }; r.ko = hp.you === 0;
    }
    rounds.push({ round, title: title(), ...r });
    return r;
  }
  const title = () => `Sum of ${n} dice`;
  /* The best thing you did: the clean read that dealt the most, or failing that the punch that did. */
  function moment() {
    const landed = log.filter(e => e.damage.to === 'them'), pool = landed.some(e => e.clean) ? landed.filter(e => e.clean) : landed;
    const e = pool.reduce((a, b) => !a || b.damage.amount > a.damage.amount ? b : a, null); if (!e) return null;
    if (H.outcomes) return { ...structuredClone(e), quote: [e.bid, e.ask], amount: e.damage.amount, heavy: e.damage.heavy };
    const { round, beat, showing, hidden, tell, side, lots, price, edge, outcome, clean } = e;
    return { round, beat, showing, hidden, tell, side, lots, price, edge, outcome, clean, quote: [e.bid, e.ask], amount: e.damage.amount, heavy: e.damage.heavy, mode: rounds[round].clients.findLast(c => c.from <= beat).mode };
  }

  const fight = {
    state: () => ({
      round, beat, beats: beats(), contract: { title: title(), n, width: P.width[round] },
      dice: dice.map((v, i) => ({ up: i < upAt(beat), v: i < upAt(beat) ? v : null })),
      hp: { ...hp }, combo, heavy, pos, quote: quote && quote.slice(), tell, justTurned: phase === 'quote' ? turnedAt(beat) : null,
      call: { index: clients.length - 1, count: P.calls.length, fresh: phase === 'quote' && client().from === beat },
      clock: P.clock, full: { ...full }, live: P.live || 0, level, phase, demo, priorKnows: P.priorKnows, mults: mults.slice(), shouts: structuredClone(shouts), tide, fair: pubAt(beat), pain: P.crowd ? Math.round(P.pain * pos * pos) : 0,
    }),

    /** Live rivals only: the price goes up on the board, and a die may turn under it. Returns { i, v } or null. */
    live(bid, ask) {
      if (!P.live || sent) return null;
      sent = [bid, ask]; turned = turns[beat]; const i = upAt(beat) - 1; return turned ? { i, v: dice[i] } : null;
    },

    check(bid, ask) {
      const width = P.width[round], max = most();
      if (!Number.isFinite(bid) || !Number.isFinite(ask)) return 'Enter both a bid and an ask.';
      if (!Number.isInteger(bid / TICK) || !Number.isInteger(ask / TICK)) return 'Prices move in steps of 0.5.';
      if (bid < 0 || ask > max) return P.hooks ? `Stay between 0 and ${max}.` : `${n} dice add up to ${max} at most. Stay between 0 and ${max}.`;
      if (ask <= bid) return 'The ask has to be above the bid.';
      if (ask - bid > width) return `Too wide. The most you can show is ${width}.`;
      return null;
    },
    /* The nearest allowed quote. The price on `side` ('bid' or 'ask') is the one just changed: the other gives way. */
    fit(bid, ask, side = 'bid') {
      const width = P.width[round], max = most(), snap = (x, lo, hi) => Math.min(hi, Math.max(lo, Math.round((Number.isFinite(x) ? x : lo) / TICK) * TICK));
      if (side === 'bid') { bid = snap(bid, 0, max - TICK); ask = snap(ask, bid + TICK, Math.min(max, bid + width)); }
      else { ask = snap(ask, TICK, max); bid = snap(bid, Math.max(0, ask - width), ask - TICK); }
      return [bid, ask];
    },
    /* Where the pad starts each round: 2 wide around 3.5 a die, before looking at anything. */
    opening() { const w = Math.min(2, P.width[round]), b = Math.round((DIE * sum(mults) - w / 2) / TICK) * TICK; return [b, b + w]; },

    best() { const b = search(look()); return { bid: b.bid, ask: b.ask, value: b.value }; },

    /* If the clock ran out, your last price this round stands and the arguments are ignored. With no price sent yet this round,
       what is on the pad is sent (bid and ask, made to fit), or the opening market if there is nothing on it. */
    quote(bid, ask, { timedOut = false, pulled = false } = {}) {
      if (phase !== 'quote') throw new Error('No quote is wanted now');
      const stood = timedOut && !!quote && !P.redeal && !P.live; if (P.live && !sent) fight.live(bid, ask);
      if (stood) [bid, ask] = quote; else if (timedOut) [bid, ask] = Number.isFinite(bid) && Number.isFinite(ask) ? fight.fit(bid, ask) : fight.opening();
      const bad = fight.check(bid, ask);
      if (bad) throw new Error(bad);

      // Judge the quote before he acts, on what the player could know.
      const view = look(), pub = view.pub, top = search(view), value = pulled ? -P.pullCost : quoteValue(view, bid, ask).total, cost = Math.max(0, top.value - value);
      const clean = cost <= P.tolerance + EPS, reposted = P.live ? turned && sent[0] === bid && sent[1] === ask : turnedAt(beat) !== null && quote && quote[0] === bid && quote[1] === ask;
      const reason = clean ? 'clean' : pulled ? 'pulled' : stood || reposted ? 'stale' : reasonFor(view, bid, ask, top);
      const fair = { pub, bayes: pub + lastShift(view) }, belief = beliefOf(view), me = client();

      // He acts.
      const list = pulled ? [{ p: 1, side: 0, lots: 0, price: null, edge: 0, dmg: -P.pullCost, outcome: 'pulled' }] : acts(view, { ...me, total: sum(dice.map(worth)) }, bid, ask);
      let u = unif(seed, 6, round, beat), i = 0;
      while (i < list.length - 1 && u >= list[i].p) u -= list[i++].p;
      const act = list[i];
      if (!act.fills) { pos -= act.side * act.lots; cash += act.side * act.lots * (act.price || 0); } edgeSum += act.gain ?? act.edge * act.lots;
      if (act.fills) for (const f of act.fills) { pos -= f.side * f.lots; cash += f.side * f.lots * f.price; }
      if (P.redeal) { settled += pos * sum(dice.map(worth)); pos = 0; }
      tide += act.flow || 0;

      // The player sees the side, the lots and the damage, and so do the beliefs.
      if (!pulled) learn(w => sum(acts(view, w, bid, ask).filter(o => o.flow === act.flow && o.side === act.side && o.lots === act.lots && Math.abs(o.dmg - act.dmg) < EPS).map(o => o.p)));

      // Punches. A heavy lasts until it lands. A quote left up by the clock doesn't build the combo.
      const to = act.dmg > EPS ? 'them' : act.dmg < -EPS ? 'you' : null, isHeavy = to === 'them' && heavy;
      const damage = { to, amount: Math.abs(act.dmg) * (isHeavy ? P.heavyX : 1), heavy: isHeavy };
      if (to) hp[to] = Math.max(0, hp[to] - damage.amount);
      if (isHeavy) heavy = false;
      combo = clean ? combo + (timedOut ? 0 : 1) : 0;
      if (combo >= P.comboFor) { combo = 0; heavy = true; }
      const ko = to && hp[to] === 0 ? to : null, now = look();

      const e = {
        round, beat, bid, ask, timedOut, stood, tell, showing: up(), hidden: n - upAt(beat),
        side: act.side, lots: act.lots, price: act.price, edge: act.edge, damage,
        outcome: act.outcome || (act.side ? (act.edge > 0 ? 'hit' : act.edge < 0 ? 'picked' : 'flat') : to === 'you' ? 'snub' : me.mode === 'knows' ? 'whiff' : 'walks'),
        clean, value, best: { bid: top.bid, ask: top.ask, value: top.value }, cost, reason, off: (bid + ask) / 2 - pub, fair, belief,
        after: { bayes: pub + lastShift(now), belief: beliefOf(now) },
        hp: { ...hp }, pos, combo, heavyReady: heavy, ko, turned: null, fresh: false, roundOver: !!ko || beat === beats() - 1
      };
      if (H.outcomes) Object.assign(e, { mults: mults.slice(), fills: act.fills, flow: act.flow, swell: act.swell, gain: act.gain, kind: me.mode, live: P.live && turned,
        posBefore: view.pos, shouts, tide: tide - (act.flow || 0), ...(P.redeal && { dice: dice.slice(), total: total() }) });
      log.push(e); quote = [bid, ask];
      if (ko) { settle(); phase = 'over'; } else if (e.roundOver) phase = 'bell';
      else { beat++; if (P.hooks) startBeat(); e.turned = turnedAt(beat); e.fresh = freshAt(beat); if (e.fresh) newClient(); drawTell(); }
      return structuredClone(e);
    },

    bell() {
      if (phase === 'over') { const { round: _, title: __, ...r } = rounds[rounds.length - 1]; return structuredClone(r); }
      if (phase !== 'bell') throw new Error('The round is not over');
      const r = settle(); if (r.ko) { phase = 'over'; return r; }
      if (round < P.rounds.length - 1) { round++; startRound(); } else phase = 'over';
      return r;
    },

    result() {
      if (phase !== 'over') return null;
      const gap = hp.you / full.you - hp.them / full.them, winner = Math.abs(gap) < EPS ? 'draw' : gap > 0 ? 'you' : 'them'; // by the bars on the screen: share of health left
      const by = hp.you && hp.them ? 'points' : 'ko', cost = sum(log.map(e => e.cost)) / log.length, leaks = {};
      for (const e of log) if (!e.clean) {
        const l = leaks[e.reason] ||= { reason: e.reason, count: 0, cost: 0, example: null };
        l.count++; l.cost += e.cost;
        if (!l.example || e.cost > l.example.cost) l.example = {
          round: e.round, beat: e.beat, showing: e.showing, hidden: e.hidden, tell: e.tell, quote: [e.bid, e.ask],
          best: [e.best.bid, e.best.ask], fair: e.fair, belief: e.belief, cost: e.cost, mults: e.mults, posBefore: e.posBefore, tide: e.tide, shouts: e.shouts };
      }
      // The grade is on the average damage points given away per beat, never on the dice.
      const grade = cost <= 0.25 ? 'S' : cost <= 1 ? 'A' : cost <= 2.2 ? 'B' : cost <= 4 ? 'C' : 'D';
      return structuredClone({ winner, by, hp, full, level, rounds, beats: log, cleanRate: log.filter(e => e.clean).length / log.length,
        costPerBeat: cost, leaks: Object.values(leaks).sort((a, b) => b.cost - a.cost), moment: moment(), grade });
    },

    hint: () => fight.hints()[0] || null,

    hints() {
      if (!demo || phase !== 'quote') return [];
      if (hinted?.beat === beat) return structuredClone(hinted.out); // asked twice about the same price: same answer
      const view = look(), pub = view.pub, out = [], b = beliefOf(view), q = search(view), last = callLog().at(-1), hidden = n - upAt(beat), turned = turnedAt(beat);
      const base = { showing: sum(up()), hidden, hiddenWorth: DIE * hidden, fair: pub, worth: r2(pub + lastShift(view)), width: view.width, bid: q.bid, ask: q.ask, spread: q.ask - q.bid };
      const say = (key, more) => out.push({ key, vars: { ...base, times: (told[key] = (told[key] || 0) + 1), ...more } });
      const dir = b.buy > 0.8 ? 1 : b.sell > 0.8 ? -1 : 0, knows = b.knows > 0.8, traded = callLog().filter(e => e.side), final = traded.at(-1);
      const totals = W.filter((w, i) => w.mode === 'knows' && view.post[i] > 0).map(w => w.total), lo = Math.min(...totals), hi = Math.max(...totals);

      if (!last && round === 0) { say('market', { n }); say('fair'); }
      else if (!last) say('newClient', { round: round + 1 });
      else {
        if (last.timedOut) say('slow', { stood: last.stood });
        if (last.reason === 'fair') say('fairAgain', { yours: (last.bid + last.ask) / 2, was: last.fair.pub, turned: turned !== null });
        if (turned !== null) say('turned', { die: dice[turned], was: last.fair.pub, knew: knows });
      }
      // A tell is explained the first time it shows and agrees with everything else (never on the very first price: one thing at a time).
      if (tell && round + beat > 0 && (tell === 'sweat' ? b.needs : b.knows) > 0.5 && !seen.has(tell)) { seen.add(tell); say(tell); }

      if (dir) {
        const more = { dir, guess: !final, last: last.side ? 'traded' : 'passed', only: traded.every(e => e.side === dir), further: dir * ((q.bid + q.ask) / 2 - pub) > dir * last.off + EPS }, before = rounds[round - 1], knewAlready = Math.max(last.belief.buy, last.belief.sell) > 0.8;
        if (last.reason === 'greedy' && dir * last.off > 0) say('greedy', { ...more, back: dir * ((q.bid + q.ask) / 2 - pub) < dir * last.off - EPS, how: last.side === 0 ? 'walked' : last.edge < 0 ? 'crossed' : 'paid' });
        else if (final && final.side !== dir) say('gift', { ...more, side: final.side });
        else if (last.clean && knewAlready) say('good', { combo, heavy, outcome: last.outcome });
        else say(!knewAlready && final && before && before.side === -dir ? 'flip' : 'lean', more);
      } else if (last && knows) {
        const move = Math.sign((q.bid + q.ask) / 2 - (last.bid + last.ask) / 2);
        if (last.side) say('follow', { dir: last.side, price: last.price, limit: last.side > 0 ? Math.ceil(last.price + TICK) : Math.floor(last.price - TICK), lo, hi, move, chased: last.reason === 'chase' });
        else say('tighten', { lo, hi, lucky: last.reason === 'tight' });
      } else if (knows) say('wide');
      else say('around', { traded: traded.length > 0 });
      hinted = { beat, out };
      return structuredClone(out);
    }
  };
  const seen = new Set();
  startRound();
  return fight;
}

export const explain = {
  /* Fair value from the dice showing, in short steps. Takes fight.state(). */
  fairSteps({ dice }) {
    const shown = dice.filter(d => d.up).map(d => d.v), hidden = dice.length - shown.length, total = sum(shown), steps = [];
    if (shown.length) steps.push('Showing: ' + shown.join(' + ') + (shown.length > 1 ? ' = ' + total : ''));
    if (hidden) steps.push(`${hidden} hidden x 3.5 = ${hidden * DIE}`);
    steps.push('Fair = ' + (total + hidden * DIE));
    return steps;
  }
};
