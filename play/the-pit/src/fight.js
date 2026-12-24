// One fight from walk-out to review: the script, the quote pad and the on-screen reactions. All the maths is in rules.js,
// everything about the rival is in rivals.js. The screen interface is described in ARCHITECTURE.md.
import { W, H, clamp } from './kit.js';
import { text, ticket, tape, key, C, rect, bubble, dark, width, wrap } from './hud.js';
import { TOUCH } from './touch.js';
import { createFight, RIVALS, recordFor } from './rules.js';
import { createStage } from './ring.js';
import { who as whoIs } from './cast.js';
import { replay, worst as dearest } from './corner-rules.js';
import { COACH, TERMS, REASON, WHY, LEAK } from './lines.js';
import { DRILL_FOR, DRILL_NAMES, nightOf } from './goals.js';
import { countLeaks } from './coach-rules.js';

const f1 = x => Number.isInteger(x) ? String(x) : x.toFixed(1);
const sg = x => (x > 0 ? '+' : x < 0 ? '-' : '') + f1(Math.abs(Math.round(x * 2) / 2));
const pick = a => a[Math.random() * a.length | 0], lotsOf = n => n + (n > 1 ? ' LOTS' : ' LOT');
const proper = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()); // FLOOR JACK in a sentence is Floor Jack
const GOLD = ['#fffbe0', '#ffe06a', '#ff9a3a'], ICE = ['#ffffff', '#a8e8ff', '#5ab0f0'], HOT = ['#ffe0d0', '#ff8a7a', '#e2374f'];
// Colours for words on paper: all at least 4.5 to 1.
const SOFT = '#66543f', GOOD = '#14693f', BAD = '#ab1c35', BUTTON = '#c4263f', BUTTON2 = '#a81d34';
const NOTHING = { snub: 'HANGS UP', tide: 'NEXT DOOR', full: 'NO ROOM', pulled: 'PULLED' };
const poly = (x, c, ...q) => { x.fillStyle = c; x.beginPath(); q.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.fill(); };
const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] };
/** One die, 16 wide: rounded corners, a lit top edge, a shaded side and round pips. n = 0 is a die still face down. spin and squash are for rolling. */
function die(x, n, X, Y, { spin = 0, squash = 0, turn = 1 } = {}) {
  x.save(); x.translate(X + 8, Y + 8 + squash * 3); if (spin) x.rotate(spin); x.scale(turn * (1 + squash * .25), 1 - squash * .3); const r = (c, a, b, w, h) => rect(x, c, a - 8, b - 8, w, h);
  const [edge, side, face, lit] = n ? ['#4a3a4e', '#c9b78e', '#fffaf0', '#ffffff'] : ['#140f22', '#2b2148', '#54458a', '#8a78c8'];
  r('rgba(20,8,24,.3)', 1.5, 2.5, 16, 16); r(edge, 1, -.5, 14, 17); r(edge, -.5, 1, 17, 14); r(edge, 0, 0, 16, 16); r(side, 1, .5, 14, 15); r(side, .5, 1, 15, 14); r(face, 1, .5, 14, 12.5); r(face, .5, 1, 15, 11.5); r(lit, 1.5, .5, 13, 1); r(lit, .5, 1.5, 1, 9);
  if (n) for (const [i, j] of PIPS[n]) { const a = 2.5 + i * 4, b = 1.75 + j * 3.75, c = n === 1 ? '#d8324a' : C.ink; r(c, a + .5, b, 2, 3); r(c, a, b + .5, 3, 2); r('rgba(255,255,255,.4)', a + .5, b + 2, 1.5, .5); }
  else text(x, '?', 0, 4, { align: 'center', col: '#e6dcff' });
  x.restore();
}
/** Nana Vega, looking over the top of her box. blink and talk are true or false. */
function vegaHead(x, X, Y, talk, blink) {
  const r = (c, a, b, w, h) => rect(x, c, X + a, Y + b, w, h), K = '#1a0e18';
  r(K, 7, -5, 10, 8); r('#eceef6', 8, -4, 8, 6); r(K, 1, 1, 22, 20); r(K, 3, 0, 18, 22); r('#d9dbe6', 3, 1, 18, 9); r('#eceef6', 5, 2, 12, 3); r('#d9dbe6', 2, 4, 3, 11); r('#d9dbe6', 19, 4, 3, 11); r('#f0c3a0', 5, 7, 14, 13); r('#e79a86', 5, 15, 3, 2); r('#e79a86', 16, 15, 3, 2);
  for (const a of [5, 13]) { r('#ffcf4a', a, 9, 6.5, 6); r('#fffaf0', a + 1, 10, 4.5, 4); if (blink) r('#f0c3a0', a + 1, 10, 4.5, 3); else { r(K, a + 2, 10.5, 2, 3); r('#fff', a + 2, 10.5, 1, 1); } } r('#ffcf4a', 11, 11, 2, 1); r('#e0a888', 11, 13, 2, 2.5);
  if (talk) { r('#a8324e', 9.5, 17, 5, 2.5); r('#4a1020', 10.5, 17.5, 3, 1.5); } else r('#a8324e', 9.5, 17.5, 5, 1);
}
const LETTERS = 40, COACH_LETTERS = 46; // letters typed per second

/** Name, job and colour. A rival's own record wins, so that a boss needs no place in cast.js. */
const who = k => { const { name, role, col } = RIVALS[k] || {}, c = whoIs(k) || {}; return { ...c, name: name || c.name, role: role || c.role, col: col || c.col }; };

export function createFightScreen(ctx, { rival = 'lenny', demo = false } = {}) {
  demo = demo && !!RIVALS[rival].demo; // only Lenny's first fight is coached
  // How sharp he is tonight. Kept in rooms.ring: { lenny: { stars: beaten at this many, level: next fight, lost: losses in a row } }
  const ring = () => ctx.save?.data?.rooms?.ring || {}, beaten = ctx.save?.data?.wins?.[rival] || 0;
  const mine = () => ring()[rival] || { stars: 0, level: Math.min(1, Math.max(0, beaten - (rival === 'lenny' ? 1 : 0))), lost: 0 }, level = demo ? 0 : clamp(Math.round(+mine().level) || 0, 0, 3);
  const { audio, sfx, hero } = ctx, R = demo ? RIVALS[rival] : recordFor(rival, level), HE = rival === 'nano' ? 'SHE' : 'HE', plain = !R.hooks, F = createFight({ rival, seed: ctx.seed, demo, level }), S = createStage({ hero, rival, boss: R.boss });
  const gift = (bid, ask, fair) => (R.live || R.crowd || R.tideMax ? '' : ask < fair ? 'YOUR ASK WAS UNDER FAIR: A GIFT' : bid > fair ? 'YOUR BID WAS OVER FAIR: A GIFT' : ''); // not greed: the wrong side of fair
  const drillFor = k => (k && (plain || R.crowd) ? DRILL_FOR[k.reason] : null);
  const word = (reason, i) => R.words?.[reason]?.[i] ?? [REASON[reason], WHY[reason], ...(LEAK[reason] || [])][i]; // badge, why, leak title, leak advice
  const tellCount = {}; // how often each line of coaching has been used
  let st = F.state(), dead = false, now = 0, waits = [], pressed = null, send = null, openedAt = 0, nextTell = 0;
  const full = st.full, first = !demo && !level, hot = []; // first: he has not been beaten yet, so a little more help is allowed
  const u = {
    bid: 0, ask: 0, open: false, locked: false, clock: 0, clockOn: false,       // the pad
    hp: { ...st.hp }, ghost: { ...st.hp }, combo: 0, heavy: false, beats: [],   // along the top
    coach: null, coachN: 0, more: false, say: null, pops: [], badge: null,      // words
    trades: [], dice: st.dice.map(() => 0), roll: 0, flip: null, steps: null,
    card: null, intro: true, review: null, page: 0, paused: false, hurry: false, glint: null, live: false, pushes: [],
  };

  // ---------- small tools for the script
  const wait = (s, skip = false) => new Promise(done => waits.push({ at: now + s, done, skip }));
  const later = (s, f) => { waits.push({ at: now + s, done: f, skip: false }); };
  const press = () => new Promise(r => { pressed = r; });
  const pop = (s, x, y, o = {}) => u.pops.push({ s, x, y, t: 0, life: 1.1, ...o });
  const say = (whose, s, secs = 0) => { u.say = { who: whose, s, n: 0, until: secs ? now + secs : 0, lines: wrap(s, R.boss && whose === 'them' ? 98 : 150) }; };
  const coach = s => { u.coach = s; u.coachN = 0; sfx('paper', { vol: .5 }); };
  const crowded = () => u.pops.some(p => p.y > 55 && p.y < 80); // the news of the last price is still up there: the next line waits for it
  const typing = () => !!u.say && u.say.n < u.say.s.length;
  const told = () => ctx.save?.data?.rooms?.fight || {};
  const remember = k => { const d = ctx.save?.data; if (d) ctx.save.put({ rooms: { ...d.rooms, fight: { ...told(), [k]: 1 } } }); };

  // ---------- the pad
  function setQuote(b, a, side) {
    [b, a] = F.fit(b, a, side);
    if (b === u.bid && a === u.ask) return;
    u.bid = b; u.ask = a; sfx('select', { vol: .5, pitch: side === 'bid' ? .9 : 1.1 });
  }
  function nudge(side, d) {
    if (!u.open) return;
    if (side === 'bid') return setQuote(u.bid + d * .5, u.ask, 'bid');
    if (side === 'ask') return setQuote(u.bid, u.ask + d * .5, 'ask');
    if (F.check(u.bid + d * .5, u.ask + d * .5)) return; // both together: stop at the ends, don't squash the market
    u.bid += d * .5; u.ask += d * .5; sfx('select', { vol: .5 });
  }
  const resetPad = () => { [u.bid, u.ask] = F.opening(); };
  resetPad();

  // ---------- the script
  async function run() {
    audio.intensity(.15); S.sweepIn(); S.them.pose('phone');
    u.card = { kind: 'vs' }; S.walkOn(); sfx('crowdUp', { vol: .8 }); u.hurry = false; if (R.boss) sfx('thunder', { vol: .4 }); await wait(1.85, true); S.settle(); u.hurry = false; u.card = null; u.intro = false; S.them.pose('guard');
    if (demo) await speech(["I'm in your corner for this one. After tonight you're on your own."]);
    else if (R.intro && !told()[plain ? 'intro' : 'intro-' + rival]) { remember(plain ? 'intro' : 'intro-' + rival); await speech(R.intro); }
    if (level && !dead) await speech([sharper()]);
    while (!dead && F.state().phase !== 'over') await round();
    if (!dead) await finish();
  }
  /** What a star means tonight, in one box. */
  const sharper = () => `${['', 'One star', 'Two stars', 'Three stars'][level]}: ${HE === 'SHE' ? 'she' : 'he'} starts on ${st.full.them} health and you get ${st.clock} seconds${R.live ? `, ${R.live} once a die turns` : ''}. ${R.more || 'Same trick, sharper.'}`;
  /** Vega says something, box by box, with the pad shut. */
  async function speech(pages) { for (const s of pages) { coach(s); u.more = true; await press(); u.more = false; } u.coach = null; }

  async function round() {
    st = F.state(); const n = st.round;
    u.trades = []; u.beats = []; u.pushes = []; u.dice = st.dice.map(() => 0); u.badge = null; resetPad();
    u.card = { kind: 'round', a: 'ROUND ' + (n + 1), b: `${st.contract.title.toUpperCase()}. UP TO ${st.contract.width} WIDE` }; sfx('bell'); S.cheer(.8); audio.intensity([.2, .5, .8][n]);
    await wait(1.5); u.card = null;
    st.dice.forEach((d, i) => { if (d.up) u.dice[i] = d.v; }); u.roll = .45; sfx('dice'); await wait(.5);
    let over = false; while (!over && !dead) over = await beat();
    if (dead || F.state().phase === 'over') return;
    // the bell: the last die turns over and the position settles
    u.open = false; sfx('bell'); u.say = null; u.coach = null; const b = F.bell(); await wait(.4);
    if (R.redeal) { /* these dice are up already */ } else u.dice = b.dice.slice();
    if (!R.redeal) u.flip = { i: b.dice.length - 1, t: .3 }; sfx('dice'); await wait(.6);
    if (R.crowd) await heavyBag(b);
    u.badge = null; u.card = { kind: 'bell', b }; sfx('stamp'); await press(); sfx('confirm', { vol: .6 }); u.card = null;
  }

  /** The crowd's rival: what you still hold at the bell comes out of your health. */
  async function heavyBag(b) {
    if (!b.pain) { pop(b.pos ? 'NEARLY FLAT. NO HARM DONE' : 'FLAT AT THE BELL. LOVELY', 134, 72, { col: '#7dffb8', out: '#122a20' }); sfx('combo'); return wait(.9); }
    sfx('whoosh', { vol: .6 });
    await new Promise(done => S.punch('them', b.pain > 9 ? 'hook' : 'jab', clamp(b.pain / 24, .1, 1), () => {
      sfx(b.pain > 9 ? 'hook' : 'jab'); sfx('hurt', { vol: .7 }); u.hp = { ...b.hp };
      pop('-' + b.pain, 34, 62, { col: HOT, f: 'big', up: 6 }); pop(`STUCK WITH ${Math.abs(b.pos)} LOTS`, 134, 72, { col: '#ffc0b4', out: '#2a1018' }); done();
    }, { last: !!b.ko }));
    if (b.ko) { S.zoom(1); sfx('ko'); }
    await wait(1);
  }

  /** He plays his tell, and plays it again every few seconds while you think. */
  function playTell(kind, loud = 1) {
    const T = R.show[kind], them = S.them; nextTell = now + 2.6; if (!T?.tugs) S.untug();
    if (!T) { them.pose('guard'); them.face('idle'); return; }
    them.face(T.face);
    if (T.word) { them.pose(T.pose); if (loud === 1) { pop(T.word, 214, 112, { col: '#ffe06a', life: 1.4 }); sfx('select', { vol: .4, pitch: T.spray ? .4 : 1.7 }); } if (T.spray) S.spout?.(); }
    if (T.drips) { them.pose(T.pose); for (let i = 0; i < T.drips; i++) later(i * .4, () => u.open && S.drip()); if (loud === 1) sfx('select', { vol: .35, pitch: .55 }); }
    if (T.tugs) {
      S.tug(T.tugs);
      for (let i = 0; i < T.tugs; i++) later(.24 + i * .42, () => { if (!u.open) return; sfx('whoosh', { vol: .3 * loud, pitch: 1.9 + i * .2 }); if (loud === 1) pop('TUG!', 232, 118 + i * 12, { col: '#ffd0f0', life: .7 }); });
      later(.24 + T.tugs * .42, () => { if (!u.open) return; u.glint = { t: 0 }; sfx('combo', { vol: .35 * loud, pitch: 2 }); });
    }
  }

  /** What Vega says about this price, as boxes. At most one new word is explained at a time, and the advice always comes last. */
  function coaching(last) {
    const pages = F.hints().flatMap(h => COACH[h.key](h.vars, st.round, tellCount[h.key] = (tellCount[h.key] || 0) + 1));
    const term = last && TERMS.find(t => !tellCount['term:' + t.key] && t.when(last)); if (!term) return pages;
    tellCount['term:' + term.key] = 1; return [term.say(last, F), ...pages];
  }

  let last = null; // the result of the last price this round
  async function beat() {
    st = F.state(); const them = S.them, fresh = st.call.fresh; if (st.beat === 0) last = null;
    if (R.redeal) { u.dice = st.dice.map(d => d.up ? d.v : 0); u.roll = .4; u.trades = []; sfx('dice', { vol: .7 }); }
    u.steps = demo && st.round === 0; u.hurry = false; if (u.badge && !demo) u.badge.t = Math.max(u.badge.t, 1); else u.badge = null; // the reason stays up while you start thinking
    say('them', pick(fresh && st.call.index ? R.lines.fresh : fresh ? R.lines.ask : R.lines.again));
    if (plain && fresh && st.call.index) { them.pose('phone'); pop('NEW CLIENT ON THE LINE', 134, 84, { col: '#ffe06a', life: 1.6 }); sfx('door', { vol: .5 }); await wait(.55); }
    u.open = true; openedAt = now; u.clock = st.clock; playTell(st.tell);
    const sent = new Promise(r => { send = r; });
    if (demo) {
      const pages = coaching(last); u.locked = true;
      for (let i = 0; i < pages.length - 1; i++) { coach(pages[i]); u.more = true; await press(); u.more = false; }
      if (pages.length) coach(pages.at(-1)); u.locked = false;
    }
    u.clockOn = true; const late = await sent === 'late'; u.clockOn = false; u.open = false;
    const pulled = R.live ? await liveWindow() : false;
    if (!late && F.check(u.bid, u.ask)) [u.bid, u.ask] = Number.isFinite(u.bid) && Number.isFinite(u.ask) ? F.fit(u.bid, u.ask) : F.opening(); // a key that slipped in after SEND
    const r = last = F.quote(u.bid, u.ask, { timedOut: late, pulled }); u.bid = r.bid; u.ask = r.ask;
    await exchange(r); st = F.state(); if (r.ko) return true;
    if (r.turned !== null) {
      const v = st.dice[r.turned].v; u.dice[r.turned] = v; u.flip = { i: r.turned, t: .3 }; sfx('dice'); pop(`A ${v} TURNS UP`, 134, 72, { col: '#fff4dc' });
      await wait(.35, true);
    }
    return r.roundOver;
  }

  /** The price is up. If a die turns under it you have R.live seconds to slide it, or pull it. Resolves true if you pulled. */
  async function liveWindow() {
    const news = F.live(u.bid, u.ask); u.live = true; say('you', `${f1(u.bid)} at ${f1(u.ask)}!`, 1); S.you.pose('point', 14); sfx('stamp', { vol: .7 });
    pop('PRICE IS LIVE', 134, 84, { col: ICE, life: .8 }); await wait(.45 + Math.random() * .5); S.you.pose('guard', 14);
    if (!news) { u.live = false; return false; }
    st = F.state(); u.dice[news.i] = news.v; u.flip = { i: news.i, t: .3 }; sfx('dice'); sfx('tick', { pitch: 1.4 }); pop(`A ${news.v} TURNS UP!`, 134, 72, { col: HOT, f: 'big', life: 1 });
    u.open = true; openedAt = now; u.clock = R.live; u.liveClock = true; u.news = { v: news.v, from: u.bid + u.ask };
    const how = await new Promise(done => { send = done; });
    u.live = u.liveClock = u.open = false; return how === 'pull';
  }

  /** You call your price, he answers, somebody gets hit. Enter hurries the tail. */
  async function exchange(r) {
    const { them, you } = S, amt = r.damage.amount, heavy = r.damage.heavy, big = heavy ? 1 : clamp(amt / 24, .1, .8), hits = r.lots >= 3 || amt > 9 ? 'hook' : 'jab';
    u.coach = null; u.glint = null; u.hurry = false; S.untug(); them.pose('guard'); them.face('idle');
    if (!R.live) { say('you', `${f1(r.bid)} at ${f1(r.ask)}!`); sfx('stamp', { vol: .7 }); you.pose('point', 14); }
    if (r.timedOut) pop(r.stood ? 'TOO SLOW: OLD PRICE STANDS' : 'TIME! PAD SENT', 134, 150, { col: HOT });
    await wait(.34, true); you.pose('guard', 14);
    const lines = r.fills?.length ? R.lines.trades : R.lines[r.outcome] && !plain ? R.lines[r.outcome] : r.side > 0 ? R.lines.bought : r.side < 0 ? R.lines.sold : R.lines[r.outcome] || R.lines.walks;
    say('them', pick(lines).replace('{p}', r.price != null ? f1(r.price) : ''), 1.5); await wait(.4, true);

    const title = (s, col) => pop(s, 134, 60, { col, f: 'big' }), sub = (s, col, out) => pop(s, 134, 72, { col, out });
    const trade = R.tideMax && r.fills?.length ? r.fills.map(f => `${f.who} ${f.side > 0 ? 'BUYS' : 'SELLS'} ${f.lots}`).join(', ') : r.fills?.length ? `${r.fills.length} OF ${r.shouts.length} TRADE. YOU: ${sg(-r.side * r.lots) || 'FLAT'}` : r.side ? `${HE} ${r.side > 0 ? 'BUYS' : 'SELLS'} ${r.lots}. YOU: ${sg(-r.side * r.lots)}` : '';
    const land = () => {
      u.say = null; u.hp = { ...r.hp }; S.you.face(r.hp.you < full.you * .3 ? 'tired' : 'idle'); u.trades.unshift(r); st.pos = r.pos;
      if (r.damage.to && amt) pop('-' + amt, r.damage.to === 'them' ? 232 : 34, 62, { col: r.damage.to === 'them' ? GOLD : HOT, f: 'big', up: 6 });
      if (trade) { sub(trade, '#ffffff', '#2a1030'); pop(r.fills ? `EDGE ${sg(r.edge) || 0} ALL TOLD${R.tideMax ? `. YOU HOLD ${sg(r.pos) || 0}` : ''}` : `EDGE ${sg(r.edge) || 0} x ${lotsOf(r.lots)}`, 134, 83, r.edge > 0 ? { col: '#7dffb8', out: '#122a20' } : { col: '#ff9a8a', out: '#2a1018' }); }
      const near = r.outcome === 'hit' && !r.clean; // it landed, but it could have been better
      if (r.clean || demo) u.badge = { s: r.clean ? (r.edge < 0 ? 'CLEAN READ ANYWAY' : 'CLEAN READ') : near && r.reason === 'lean' ? 'GOOD, LEAN MORE' : word(r.reason, 0), tone: r.clean ? 'good' : near ? 'near' : 'bad', t: 0 };
      else u.badge = { s: near && r.reason === 'lean' ? 'GOOD, LEAN MORE' : (r.reason === 'greedy' && r.edge < 0 && gift(r.bid, r.ask, r.fair.pub)) || word(r.reason, 1), tone: near ? 'near' : 'bad', t: 0 };
      if (r.flow) {
        u.pushes.push(r.flow); st.tide = r.tide + r.flow; pop(`HE PUSHES FAIR ${r.flow > 0 ? 'UP' : 'DOWN'} 1`, 134, 118, { col: ICE, life: 1.5 });
        const drift = r.pos * r.flow; if (drift) pop(`PUSH ON YOUR ${sg(r.pos)}: ${sg(drift)}`, 134, 94, { col: drift > 0 ? '#7dffb8' : '#ff9a8a', out: '#10203a' });
      }
      u.beats.push(r.clean ? 'good' : near ? 'near' : 'bad');
      const ready = r.heavyReady && !u.heavy; u.heavy = r.heavyReady; u.combo = r.heavyReady ? 3 : r.combo;
      if (r.clean) sfx('combo', { vol: .5, pitch: 1 + u.combo * .12 });
      if (ready) pop('NEXT PUNCH IS HEAVY', 134, r.flow ? 105 : 96, { col: GOLD });
      if (r.ko) { S.zoom(1); sfx('ko'); }
    }, last = { last: !!r.ko };
    if (r.damage.to === 'them') {
      if (r.outcome === 'whiff') { S.miss('them'); sfx('whiff'); await wait(.4); }
      const kind = heavy ? 'upper' : r.outcome === 'whiff' ? 'jab' : hits; sfx('whoosh', { vol: .6 });
      await new Promise(done => S.punch('you', kind, big, () => {
        sfx(heavy ? 'heavy' : kind); land(); title(heavy ? 'HEAVY!' : r.outcome === 'whiff' ? 'COUNTER!' : r.outcome === 'tide' ? 'THE TIDE IS WITH YOU' : kind === 'hook' ? 'BIG HIT!' : 'HIT!', r.outcome === 'whiff' ? ICE : GOLD);
        if (r.outcome === 'whiff') sub('HE KNOWS, AND FOUND NOTHING', '#a8e8ff', '#10203a');
        if (heavy) { sfx('crowdUp'); S.coins('them'); if (!r.ko) { S.zoom(.5); later(.8, () => S.zoom(0)); } }
        done();
      }, last));
      if (heavy && amt >= 12 && !r.ko) await knockdown();
    } else if (r.damage.to === 'you') {
      const soft = ['snub', 'full', 'pulled'].includes(r.outcome);
      sfx('whoosh', { vol: .6 });
      await new Promise(done => S.punch('them', soft ? 'jab' : hits, big, () => {
        sfx(soft ? 'jab' : hits); sfx('hurt', { vol: .7 }); sfx('crowdOoh', { vol: .5 }); land();
        title({ snub: 'TOO WIDE!', sniped: 'SNIPED!', full: 'OUT OF ROOM!', pulled: 'PULLED IT', tide: 'THE TIDE HURTS' }[r.outcome] || (r.edge < 0 || r.flow === undefined ? 'PICKED OFF' : 'THE TIDE HURTS'), HOT);
        if (r.outcome === 'pulled') sub('AN EMPTY BOOK COSTS YOU', '#ffc0b4', '#2a1018');
        if (r.outcome === 'full') sub('NO ROOM FOR IT: 8 LOTS IS THE LIMIT', '#ffc0b4', '#2a1018');
        if (r.outcome === 'snub') sub(plain ? 'HE NEEDED IT, AND HUNG UP' : 'THE CLIENT HUNG UP', '#ffc0b4', '#2a1018');
        done();
      }, last));
    } else if (r.outcome === 'whiff') {
      S.miss('them'); sfx('whiff'); await wait(.35); land(); u.say = null; sub(plain ? 'HE KNOWS, AND FOUND NOTHING' : 'THIS ONE KNEW, AND FOUND NOTHING', '#a8e8ff', '#10203a'); if (plain) pop('TOO WIDE TO COUNTER', 134, 83, { col: '#d9cfee' });
    } else {
      S.them.play([['shrug', .12], ['shrug', .5], ['guard', .25]]); sfx('back', { vol: .5 }); land(); if (r.outcome === 'walks') pop(plain ? 'HE WALKS' : 'NOBODY TRADES', 134, 104, { col: '#d9cfee' }); if (r.outcome === 'tide') pop('THEY BOTH WENT NEXT DOOR', 134, 104, { col: '#d9cfee' });
      say('them', pick(lines).replace('{p}', r.price != null ? f1(r.price) : ''), .9);
    }
    if (r.dice) { u.dice = r.dice.slice(); u.flip = { i: r.dice.length - 1, t: .3 }; sfx('dice'); pop(`IT SETTLES AT ${r.total}`, 134, 109, { col: '#fff4dc', life: 1.4 }); if (!r.ko) await wait(.45, true); }
    await wait(r.ko ? .6 : r.clean ? .72 : demo ? .95 : 1.15, !r.ko);
  }
  /** A heavy that really lands puts him on the canvas for a moment. He always gets up from these. */
  async function knockdown() {
    u.hurry = false; S.floor('them'); S.focus(R.boss ? 0 : 1.8); await wait(.6); for (let n = 1; n <= 4; n++) { u.count = { n, t: 0 }; sfx('stamp', { vol: .7 }); await wait(.3, true); }
    u.count = null; S.rise('them'); S.focus(0); await wait(.4, true);
  }
  /** The count that nobody beats. Enter skips to ten. */
  async function countOut(loser) {
    u.hurry = false; S.floor(loser); S.focus(R.boss ? 0 : loser === 'them' ? 3.4 : -1.3); await wait(.8); sfx(loser === 'them' ? 'crowdUp' : 'crowdOoh');
    for (let n = 1; n <= 10; n++) { if (u.hurry && n < 9) continue; u.count = { n, t: 0 }; sfx('stamp', { vol: .8, pitch: n === 10 ? .8 : 1 }); S.cheer(1); await wait(n > 7 ? .34 : .2, n < 9); }
    u.count = null;
  }

  async function finish() {
    const res = F.result(), won = res.winner === 'you', draw = res.winner === 'draw', loser = won ? S.them : S.you;
    u.say = null; u.coach = null; u.badge = null; audio.music(null, { fade: .8 });
    if (res.by === 'ko') { await countOut(won ? 'them' : 'you'); u.card = { kind: 'big', s: 'K.O.!' }; sfx('bell3'); await wait(1.1); }
    else { sfx('bell3'); u.card = { kind: 'big', s: draw ? 'DRAW' : 'DECISION' }; await wait(1.7); }
    u.card = null; S.zoom(.55);
    if (draw) { S.you.pose('shrug'); S.them.pose('shrug'); } else { S.party(won ? 'you' : 'them'); if (res.by !== 'ko') loser.pose('dazed'); }
    if (won) { S.confetti(); sfx('crowdUp'); sfx('levelup'); } else sfx('crowdOoh');
    const L = R.lines; say('them', draw ? L.draw : won ? (res.by === 'ko' ? L.ko : L.lose) : L.win, 2.2); S.cheer(1); u.hurry = false; await wait(2.4, true);
    // A poor night: Vega will go over your own worst prices with you, untimed, in her corner. She gets the seed and your prices.
    const cool = { rival, demo, level, seed: ctx.seed, quotes: res.beats.map(b => [b.bid, b.ask, b.timedOut, b.outcome === 'pulled']) };
    if (ctx.go && (res.winner === 'them' || 'CD'.includes(res.grade)) && dearest(replay(cool)).length) u.cool = cool;
    if (!demo) saveStars(won, draw); u.review = res; u.lesson = lesson(res); sfx('paper'); audio.music('title', { fade: 1.5 });
    // Saved as soon as the review is up, so nothing is lost by leaving from here.
    const out = { winner: res.winner, by: res.by, grade: res.grade, demo, cleanRate: res.cleanRate, skill: { market: res.cleanRate } };
    ctx.record?.(out);
    if (!demo && ctx.save?.data && (plain || R.crowd)) ctx.save.put({ rooms: { ...ctx.save.data.rooms, fight: { ...told(), leak: drillFor(res.leaks[0]) ? res.leaks[0].reason : '', leaks: countLeaks(told().leaks, res.leaks), leakAt: nightOf() } } }); // the notebook sends you to that drill, and Vega the coach counts them
    for (u.page = 0; ; u.page++) { await press(); if (u.page === 2) break; sfx('paper'); }
    sfx('confirm'); ctx.exit(out);
  }
  /** A win brings him back a star sharper. Two defeats in a row and he eases off by one. */
  function saveStars(won, draw) {
    const m = mine(), lost = won ? 0 : draw ? m.lost || 0 : (m.lost || 0) + 1, down = lost >= 2 && level > 0;
    const next = won ? Math.min(3, level + 1) : down ? level - 1 : level; u.next = { level: next, won, down };
    const d = ctx.save?.data; if (d) ctx.save.put({ rooms: { ...d.rooms, ring: { ...ring(), [rival]: { stars: won ? Math.max(m.stars || 0, level) : m.stars || 0, level: next, lost: down ? 0 : lost } } } });
  }

  // ---------- drawing
  const btn = (x, y, w, h, act) => hot.push({ x, y, w, h, act });
  /** A key cap with an arrow on it: u, d, l or r. */
  function arrow(x, X, Y, dir) {
    rect(x, '#0c0913', X, Y, 12, 12); rect(x, '#fff7e2', X + 1, Y + 1, 10, 9); rect(x, '#b9a98a', X + 1, Y + 9, 10, 2); x.fillStyle = C.ink;
    for (let i = 0; i < 3; i++) {
      if (dir === 'u') x.fillRect(X + 5 - i, Y + 3 + i, i * 2 + 2, 1);
      if (dir === 'd') x.fillRect(X + 5 - i, Y + 6 - i, i * 2 + 2, 1);
      if (dir === 'l') x.fillRect(X + 4 + i, Y + 5 - i, 1, 1 + i * 2);
      if (dir === 'r') x.fillRect(X + 7 - i, Y + 5 - i, 1, 1 + i * 2);
    }
  }
  /** The board the pad is clipped to, the paper, and a wide red heading. */
  function clipboard(x, t) {
    rect(x, 'rgba(8,4,18,.5)', 270, 8, 126, 214); rect(x, '#3a2218', 267, 5, 128, 215); rect(x, '#7a4a2c', 268, 6, 126, 213); rect(x, '#8f5a36', 268, 6, 126, 1); for (let j = 14; j < 216; j += 9) rect(x, 'rgba(50,24,14,.18)', 269, j, 124, 1);
    ticket(x, 273, 13, 116, 201, { perf: 'b' }); rect(x, C.red, 273, 12, 116, 14); rect(x, '#e8586c', 273, 12, 116, 1); rect(x, '#a81d34', 273, 25, 116, 1);
    text(x, 'QUOTE PAD', 280, 22.5, { col: '#fff6e0' }); rect(x, '#8a1428', 355, 13.5, 29, 11); text(x, `R${st.round + 1}`, 369.5, 22.5, { align: 'center', col: '#ffe06a' });
    rect(x, '#1c1622', 312, 3, 38, 8); rect(x, '#aeb4c6', 313, 3, 36, 7); rect(x, '#e4e8f2', 313, 3, 36, 1.5); rect(x, '#6c7288', 313, 9, 36, 1.5); rect(x, '#1c1622', 327, 5, 8, 3);  // the clip
  }
  /** Where die i is in its roll: k runs from 0 (thrown) to 1 (still), each a little later than the last. */
  const tumble = i => { const k = clamp((1 - u.roll / .45) * 1.35 - i * .06); return u.roll > 0 && k < 1 ? { k, spin: (1 - k) ** 2 * (i % 2 ? -9 : 9), up: Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k) * 20, squash: k > .9 ? (1 - k) * 8 : 0 } : null; };
  function pad(x, t) {
    const I = 281, on = u.open && !u.locked; clipboard(x, t);
    if (u.paused) { text(x, 'PAD COVERED', 331, 100, { align: 'center', col: C.ink }); text(x, 'WHILE PAUSED', 331, 112, { align: 'center', col: C.ink }); return; }
    text(x, R.tideMax ? `${st.contract.n} dice, TIDE ${sg(st.tide) || 0}` : st.contract.title, I - 1, 38.5, { f: 'txt', col: C.ink });
    const gap = Math.max(...st.mults) > 1 ? 36 : u.dice.length > 5 ? 17.3 : 20.5;
    u.dice.forEach((n, i) => {
      const flip = u.flip?.i === i && u.flip.t > 0, X = I - 1 + i * gap, m = st.mults[i], r = tumble(i);
      if (m > 1) { rect(x, '#8a5a00', X - 2, 41, 34, 21); rect(x, Math.sin(t * 4 + i) > .92 ? '#ffe9a0' : '#ffb627', X - 2, 41, 34, 20); text(x, 'x' + m, X + 24, 55, { align: 'center', col: C.ink }); }
      if (n && st.justTurned === i && u.open && Math.sin(t * 9) > 0) rect(x, C.red, X - 2, 41, 20, 20);
      if (r) die(x, n ? 1 + Math.floor(t * 18 + i * 3) % 6 : 0, X, 43 - r.up, r); else if (flip) { const k = clamp(1 - u.flip.t / .3); die(x, k < .5 ? 0 : n, X, 43 - Math.sin(k * Math.PI) * 9, { turn: Math.max(.08, Math.abs(Math.cos(k * Math.PI))), squash: k > .85 ? .5 : 0 }); } else die(x, n, X, 43);
    });
    for (const [label, v, y, ink, tint, side] of [['BID', u.bid, 65, GOOD, '#d3ecd6', 'bid'], ['ASK', u.ask, 90, BAD, '#f8d6d2', 'ask']]) {
      rect(x, 'rgba(60,30,20,.25)', I - 4, y + 1.5, 77, 22); rect(x, ink, I - 5, y, 77, 22); rect(x, on ? '#fffdf6' : '#eadcb8', I + 21, y + 1.5, 49.5, 19); if (on) rect(x, tint, I + 21, y + 15, 49.5, 5.5);
      text(x, label, I + 8.5, y + 14, { align: 'center', col: '#fffaf0' }); text(x, f1(v), I + 46, y + 15, { f: 'big', align: 'center', col: on ? C.ink : SOFT });
      if (TOUCH.on) { if (on) text(x, side === 'bid' ? 'I BUY' : 'I SELL', I + 90, y + 15, { align: 'center', col: ink }); } else if (side === 'bid') { key(x, 'S', I + 74, y + 5); key(x, 'W', I + 89, y + 5); } else { arrow(x, I + 75, y + 5, 'd'); arrow(x, I + 90, y + 5, 'u'); }
      btn(I + 73, y, 15, 22, () => nudge(side, -1)); btn(I + 88, y, 17, 22, () => nudge(side, 1));
    }
    const wide = u.ask - u.bid, max = st.contract.width;
    const race = u.liveClock; // a die has turned under your price
    text(x, `WIDTH ${f1(wide)}`, I - 4, 122, { col: wide > max ? BAD : C.ink }); text(x, `MAX ${max}`, I + 103, 122, { align: 'right', col: wide > max ? BAD : SOFT });
    const hot1 = on && Math.sin(t * 5) > 0, press1 = on ? 0 : 1; rect(x, on ? '#6e1022' : '#4a3a2c', I - 5, 126, 110, 17); rect(x, on ? (hot1 ? '#d63450' : BUTTON) : SOFT, I - 5, 125 + press1, 110, 15); if (on) rect(x, '#f0788a', I - 5, 125, 110, 1);
    text(x, race ? 'X: PULL IT' : u.live ? 'LIVE!' : on ? 'ENTER: SEND IT' : u.locked ? 'LISTEN UP' : '...', I + 50, 136 + press1, { align: 'center', col: '#fff6e0' }); btn(I - 5, 124, 110, 18, race ? pull : confirm);
    if (u.clockOn || race) { // a fuse, with a spark on the end
      const k = clamp(u.clock / (race ? R.live : st.clock)), w = Math.round(110 * k), c = k < .25 ? C.red : k < .5 ? '#b86a00' : C.green; rect(x, '#4a3a2c', I - 5, 144.5, 110, 4); rect(x, '#d9c59a', I - 4.5, 145, 109, 3); rect(x, c, I - 4.5, 145, Math.max(0, w - 1), 3); rect(x, 'rgba(255,255,255,.45)', I - 4.5, 145, Math.max(0, w - 1), 1);
      const f = Math.floor(t * 14) % 3; rect(x, '#ff8a2a', I - 6 + w - f * .5, 143.5, 3 + f, 6); rect(x, '#fff2b0', I - 5 + w, 142.5 + f * .5, 1.5, 8 - f);
    }
    text(x, { crowd: 'THE CROWD', moe: 'THIS COIN' }[R.crowd ? 'crowd' : rival] || (HE === 'SHE' ? 'TRADES' : 'HIS TRADES'), I - 4, 159, { col: SOFT }); { const c = st.pos ? (st.pos > 0 ? '#1f5a98' : '#8a4c00') : '#6a5a4a', s1 = `POS ${st.pos > 0 ? '+' : ''}${st.pos}`, w = width(s1) + 7; rect(x, c, I + 105 - w, 150.5, w, 11); text(x, s1, I + 105 - w / 2, 159, { align: 'center', col: '#fffaf0' }); }
    u.trades.slice(0, 3).forEach((r, i) => {
      const y = 170 + i * 8.5, to = r.damage.to;
      if (to) rect(x, to === 'them' ? C.green : C.red, I - 6, y - 6, 2, 7);
      text(x, R.tideMax && r.fills.length ? r.fills.map(f => `${f.who === 'FISH' ? 'FISH' : 'HE'} ${f.side > 0 ? 'BUYS' : 'SELLS'} ${f.lots}`).join(', ') : R.crowd ? `${r.fills.length} OF ${r.shouts.length} TRADE` : r.side ? `${r.side > 0 ? 'BUYS' : 'SELLS'} ${r.lots} AT ${f1(r.price)}` : NOTHING[r.outcome] || 'PASSES', I - 2, y, { col: i ? SOFT : C.ink });
      if (r.side && !(R.tideMax && r.fills.length > 1)) text(x, `${r.fills ? '' : 'YOU '}${sg(-r.side * r.lots)}`, I + 104, y, { align: 'right', col: i ? SOFT : C.ink });
    });
    if (!u.trades.length) text(x, 'NONE YET', I - 4, 170, { col: SOFT });
    rect(x, 'rgba(60,30,20,.3)', I - 5, 190.5, 111, 22); rect(x, '#ffe08a', I - 6, 189, 112, 22); rect(x, '#fff0b8', I - 6, 189, 112, 1); poly(x, '#e0b04a', [I + 106, 205], [I + 100, 211], [I + 106, 211]); poly(x, '#fff6d0', [I + 106, 205], [I + 100, 211], [I + 100, 205]); // a sticky note
    const up = st.dice.filter(d => d.up).reduce((a, d) => a + d.v, 0), hidden = st.dice.filter(d => !d.up).length;
    const foot = u.steps ? [`${up} + ${hidden} x 3.5`, `FAIR = ${f1(up + 3.5 * hidden)}`] : demo ? ['FAIR = SHOWING +', '3.5 PER HIDDEN DIE'] : u.liveClock && first && st.round < 2 ? slideHelp() : R.redeal && first && !st.round && u.open ? goldHelp() : R.crowd && first && st.round < 2 && Math.abs(st.pos) > 1 ? [`${st.pos > 0 ? 'LONG' : 'SHORT'} ${Math.abs(st.pos)}: BOTH ${st.pos > 0 ? 'DOWN' : 'UP'}`, `BELL WOULD COST ${st.pain}`] : R.crowd ? [`HOLDING ${sg(st.pos) || 0}`, `BELL WOULD COST ${Math.round(R.pain * st.pos * st.pos)}`] : !plain ? R.footer : [st.call.count > 1 ? `CLIENT ${st.call.index + 1} OF ${st.call.count}` : R.footer[0], R.footer[1]];
    foot.forEach((s, i) => text(x, s, I - 2, 198 + i * 10, { col: u.steps ? C.ink : '#5a4420' }));
  }
  /** Nano's first two rounds: what the new die did to fair, and how many taps are left. */
  function slideHelp() {
    const { v, from } = u.news, left = Math.round((v - 3.5) * 2 - (u.bid + u.ask - from));
    return [`${v} - 3.5 = ${sg(v - 3.5)}`, left ? `SLIDE ${Math.abs(left)} ${left > 0 ? 'RIGHT' : 'LEFT'}` : 'THERE. ENTER'];
  }
  /** Moe's first round: what the hidden dice are worth. */
  const goldHelp = () => [`HIDDEN: ${st.dice.map((d, i) => d.up ? 0 : 3.5 * st.mults[i]).filter(Boolean).map(f1).join(' + ')}`, `FAIR = ${f1(st.fair)}`];
  /** Along the bottom of the ring: who is shouting (Jack), or which way every trade has pushed (the Whale). */
  function strip(x) {
    if (u.paused) return;
    if (R.crowd && u.open) st.shouts.forEach((c, i) => {
      const X = 10 + i * 62, buys = c.side > 0; rect(x, '#0c0913', X, 172, 58, 25); rect(x, buys ? '#d8f5e2' : '#fbdcdc', X + 1, 173, 56, 23);
      text(x, `${buys ? 'BUY' : 'SELL'} ${c.lots}!`, X + 29, 183, { align: 'center', col: buys ? GOOD : BAD }); text(x, buys ? 'SEES ASK' : 'SEES BID', X + 29, 193, { align: 'center', col: SOFT });
    });
    if (R.tideMax) {
      dark(x, 6, 184, 118, 16); text(x, 'PUSHES', 11, 195, { col: '#d9cfee' });
      for (let i = 0; i < st.beats; i++) { const f = u.pushes[i], X = 52 + i * 12; if (f) arrow(x, X, 186, f > 0 ? 'u' : 'd'); else rect(x, '#4b4362', X + 4, 191, 4, 2); }
    }
  }
  function star(x, ix, iy, r1, r2, c, points = 4) {
    x.fillStyle = c;
    for (let j = -r1; j <= r1; j++) for (let i = -r1; i <= r1; i++) {
      const d = Math.hypot(i, j), a = Math.atan2(j, i) / Math.PI * points, k = Math.abs(((a % 1) + 1) % 1 * 2 - 1);
      if (d <= r2 + (r1 - r2) * k) x.fillRect(ix + i, iy + j, 1, 1);
    }
  }
  /** Gold stars, for how sharp he is. */
  function stars(x, X, Y, n) { 
    const rows = [[3, 1], [3, 1], [0, 7], [1, 5], [1, 5], [1, 2], [5, 1]];
    for (let i = 0; i < n; i++) for (const [c, d] of [['#2a1030', 1], ['#ffcf4a', 0]]) rows.forEach(([a, w], j) => { rect(x, c, X + 1 + i * 9 + a - d, Y + 1 + j - d, w + d * 2, 1 + d * 2); if (j > 4) rect(x, c, X + 1 + i * 9 + (j > 5 ? 1 : 4) - d, Y + 1 + j - d, (j > 5 ? 1 : 2) + d * 2, 1 + d * 2); });
  }
  function scores(x, t) {
    for (let j = 0; j < 46; j += 2) rect(x, `rgba(12,6,24,${(.62 * (1 - j / 46)).toFixed(3)})`, 0, j, 266, 2); // so that the bars read against any backdrop
    const shake = k => u.ghost[k] > u.hp[k] + .5 ? Math.round(Math.sin(t * 70) * 1.5) : 0;
    for (const [k, X, c, dkc, right] of [['you', 7, '#4ae08a', '#1f8a56', 0], ['them', 163, '#ff4f6a', '#a81d3c', 1]]) {
      const w = 98, v = clamp(u.hp[k] / full[k]), gh = clamp(u.ghost[k] / full[k]), Y = 20 + shake(k), low = v < .3 && Math.sin(t * 10) > 0, n = Math.round(w * v), g = Math.round(w * gh), at = q => right ? X + w - q : X; // both bars drain towards the outside
      rect(x, '#0c0913', X - 2, Y - 1, w + 4, 11); rect(x, '#0c0913', X - 1, Y - 2, w + 2, 13); rect(x, '#fff4dc', X - 1, Y - 1, w + 2, .5); rect(x, '#2a2040', X, Y, w, 9); rect(x, '#fff4dc', at(g), Y, g, 9); rect(x, low ? '#ffcf4a' : c, at(n), Y, n, 9); rect(x, low ? '#d8902a' : dkc, at(n), Y + 6, n, 3); rect(x, 'rgba(255,255,255,.55)', at(n), Y + 1, n, 1.5);
      for (let i = X + 9; i < X + w; i += 10) rect(x, 'rgba(12,9,19,.38)', i, Y, 1, 9);
    }
    tape(x, `${who(hero).name}  ${u.hp.you}`, 6, 4); const tw = tape(x, `${who(rival).name}  ${u.hp.them}`, 263, 4, { align: 'right', col: who(rival).col }); stars(x, 263 - tw - 3 - level * 9, 6, level);
    for (let i = 0; i < 3; i++) { // clean reads in a row: three lamps
      const on = i < u.combo, X = 6 + i * 11, c = on ? (u.heavy ? (Math.sin(t * 12 + i) > 0 ? '#fff2b0' : '#ff8a2a') : '#ffcf4a') : '#372c50'; rect(x, '#0c0913', X + 1, 33, 8, 9); rect(x, '#0c0913', X, 34, 10, 7); rect(x, c, X + 2, 34, 6, 7); rect(x, c, X + 1, 35, 8, 5); if (on) rect(x, '#fffbe0', X + 3, 35, 2, 2);
    }
    rect(x, 'rgba(12,9,19,.72)', 39, 33, width(u.heavy ? 'HEAVY READY' : 'CLEAN READS') + 6, 10); text(x, u.heavy ? 'HEAVY READY' : 'CLEAN READS', 42, 41, { col: u.heavy ? '#ffcf4a' : '#cdbff2', shadow: '#120c1c' });
    for (let i = 0; i < st.beats; i++) { // the prices of this round
      const c = u.beats[i], X = 134 - st.beats * 4 + i * 8, now1 = i === u.beats.length, lift = now1 ? Math.round(Math.sin(t * 6)) * .5 : 0; rect(x, '#0c0913', X, 21 + lift, 7, 8);
      rect(x, c ? { good: '#4ae08a', near: '#ffb627', bad: '#ff5a6a' }[c] : now1 ? '#fff4dc' : '#4b4362', X + 1, 22 + lift, 5, 6); if (c) rect(x, 'rgba(255,255,255,.5)', X + 1, 22, 5, 1);
    }
  }
  function coachBox(x, t) {
    const X = 6, Y = 173, w = 260, h = 47, L = wrap(u.coach, w - 16); let left = Math.floor(u.coachN);
    vegaHead(x, X + 5, Y - 19, u.coachN < u.coach.length && Math.sin(t * 26) > 0, t % 3.7 < .13); rect(x, 'rgba(10,6,20,.5)', X + 2, Y + 3, w, h); rect(x, '#1a0e18', X - 1, Y - 1, w + 2, h + 2); rect(x, '#c04a86', X, Y, w, h); rect(x, '#fffaf0', X + 3, Y + 2, w - 5, h - 4); tape(x, 'VEGA', X + 31, Y - 8, { col: '#ff9ac8' });
    L.slice(0, 3).forEach((l, i) => { text(x, l.slice(0, Math.max(0, left)), X + 9, Y + 15 + i * 12, { f: 'txt', col: C.ink }); left -= l.length; });
    if (!TOUCH.on && u.coachN >= u.coach.length && u.more && Math.sin(t * 7) > -.2) { const k = width('ENTER') + 7; key(x, 'ENTER', X + w - k - 4, Y + h - 14); }
    btn(X, Y, w, h, nextBox);
  }
  function speechBubble(x) {
    const p = u.say.who === 'you' ? S.you : S.them, [hx, hy] = S.spot(p, .45), L = u.say.lines, w = Math.max(...L.map(l => width(l, 'txt'))) + 12;
    const X = u.say.who === 'you' ? clamp(hx - w / 2, 6, 262 - w) : clamp(hx - w + (R.boss ? -16 : 14), 6, 262 - w);
    bubble(x, L, X, 44, clamp(hx, 12, 256), Math.max(hy, 44 + L.length * 11 + 14), { shown: u.say.n });
  }
  function keyHelp(x) {
    if (TOUCH.on) return;
    dark(x, 6, 204, u.liveClock ? 226 : 184, 16); let k = 10; const label = (s, gap = 6) => { k += text(x, s, k, 215, { col: '#d9cfee' }) + gap; };
    k += key(x, 'W', k, 206); k += key(x, 'S', k, 206) + 3; label('BID'); arrow(x, k, 206, 'u'); arrow(x, k + 12, 206, 'd'); k += 27; label('ASK'); arrow(x, k, 206, 'l'); arrow(x, k + 12, 206, 'r'); k += 27; label('BOTH'); if (u.liveClock) { k += key(x, 'X', k, 206) + 3; label('PULL'); }
  }
  /** On a phone: the buttons beside the ring. The bid and the ask for one thumb, sliding both and sending for the other. */
  function thumbs() {
    if (!TOUCH.on || u.paused) return; const live = u.open && !u.locked, c = u.card;
    if (live) { TOUCH.pair('BID', 'KeyS', 'KeyW'); TOUCH.pair('ASK', 'ArrowDown', 'ArrowUp'); TOUCH.pair('BOTH', 'ArrowLeft', 'ArrowRight', { side: 'right', glyph: 'sides' }); }
    if (u.liveClock && live) { TOUCH.chip('ENTER', 'KEEP IT'); TOUCH.chip('X', 'PULL IT'); return; }
    TOUCH.chip('ENTER', u.coach && (u.more || u.coachN < u.coach.length) ? 'GO ON' : u.review || c?.kind === 'bell' ? 'NEXT' : live ? 'SEND IT' : 'SKIP');
  }
  function vsCard(x) {
    const c = u.card, k = clamp((c.t || 0) / .25), o = clamp((c.t - 1.55) / .3), d = (1 - k * (2 - k)) * 240 + o * o * 240;
    for (const [y, h, name, col, dir] of [[8, 34, hero, rival === 'whale' ? '#8a1e44' : '#2f4a9a', -1], [170, 34, rival, { lenny: '#8a4a12', jack: '#1f5c38', nano: '#0f5a63', moe: '#8a1e6a', whale: '#1b2c6e' }[rival] || '#8a1e44', 1]]) {
      const q = dir < 0 ? 0 : 1, edge = who(name).col; poly(x, '#0c0913', [dir * d - 4, y - 5 - q * 5], [dir * d + W + 4, y - (q ? 1 : 5) - 4 + q * 5], [dir * d + W + 4, y + h + 9 - q * 4], [dir * d - 4, y + h + (q ? 5 : 1) + 4]); rect(x, col, dir * d, y, W, h); for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) { const X1 = (dir < 0 ? W - 12 - i * 8 : 4 + i * 8) + dir * d + (j % 2) * 4, z = Math.max(0, 4 - i * .16); rect(x, edge, X1 - z / 2, y + 5 + j * 8 - z / 2, z, z); } rect(x, edge, dir * d, dir < 0 ? y + h - 2 : y, W, 2); const X = dir < 0 ? 20 - d : 380 + d, align = dir < 0 ? 'left' : 'right';
      text(x, who(name).name, X, y + 17, { f: 'big', col: '#fff6d8', out: '#160a24', align }); text(x, who(name).role, X, y + 29, { col: '#ffe9b0', align }); if (dir > 0) stars(x, X - width(who(name).name, 'big') - 6 - level * 9, y + 7, level);
    }
    if (c.t > .3 && c.t < 1.5) text(x, 'ENTER: SKIP', 394, 219, { align: 'right', col: '#cdbff2', shadow: '#120c1c' });
    if (c.t > .4 && c.t < 1.55) text(x, 'VS', 200, 72, { f: 'big', scale: 2, align: 'center', col: GOLD, out: '#2a1030' });
  }
  const kindOf = c => !plain && R.kinds?.[c.mode] === 'WHALE' ? `was ${c.side > 0 ? 'BUYING' : 'SELLING'}, ${c.slices} slices` : c.mode === 'needs' ? `NEEDED to ${c.side > 0 ? 'buy' : 'sell'}` : 'KNEW the total', kindCol = c => R.show[c.mode === 'needs' ? 'sweat' : 'tie']?.col || (plain ? C.ink : '#1f5a98');
  const enterTape = (x, t, s, X, Y) => { if (Math.sin(t * 6) > -.3) tape(x, s, X, Y, { align: 'center', col: '#ffb627' }); };
  const raw = k => +(R.pain * k * k).toFixed(2); // before it is rounded to a whole number of health
  /** One or two lines on what this rival's round was about. */
  function bellNotes(b) {
    if (R.crowd) return [[b.pos ? `${Math.abs(b.pos)} x ${Math.abs(b.pos)} x ${R.pain} = ${raw(b.pos)}: ${b.pain} damage.` : 'Holding nothing costs nothing.', b.pain > 4 ? BAD : GOOD]];
    if (R.boss) return [[`He was ${b.clients[0].side > 0 ? 'BUYING' : 'SELLING'}, in ${b.clients[0].slices} slices.`, '#1f5a98']];
    const n = k => b.clients.filter(c => c.mode === k).length, late = u.trades.filter(r => r.outcome === 'sniped').length;
    if (R.redeal) return [[`${n('knows')} of ${b.clients.length} clients had seen the dice.`, n('knows') ? BAD : GOOD]];
    return [[late ? `She sniped ${late} stale ${late > 1 ? 'prices' : 'price'}.` : 'Not one stale price. She is livid.', late ? BAD : GOOD]];
  }
  function bellCard(x, t) {
    const b = u.card.b, X = 34, w = 204, notes = plain ? b.clients.map((c, i) => [`${b.clients.length > 1 ? 'Client ' + (i + 1) : 'This client'} ${kindOf(c)}.`, kindCol(c)]) : bellNotes(b), h = 112 + notes.length * 12;
    ticket(x, X, 52, w, h, { head: b.V == null ? 'BELL! EVERY COIN SETTLED' : `BELL! IT SETTLES AT ${b.V}` });
    text(x, b.pos ? `You ended ${b.pos > 0 ? 'long' : 'short'} ${Math.abs(b.pos)}: net ${b.pos > 0 ? 'bought' : 'sold'}.` : R.redeal ? 'Each coin paid out on the spot.' : 'You finished flat: nothing held.', X + 9, 78, { f: 'txt', col: C.ink });
    [['EDGE', b.edge, 'PRICE v TRUE FAIR'], ['LUCK', b.luck, 'THE HIDDEN DICE'], ['PNL', b.pnl, 'THE TWO TOGETHER']].forEach(([a, v, n], i) => {
      text(x, a, X + 9, 92 + i * 11, { col: SOFT }); text(x, sg(v) || '0', X + 66, 92 + i * 11, { align: 'right', col: v >= 0 ? GOOD : BAD }); text(x, n, X + 74, 92 + i * 11, { col: SOFT });
    });
    notes.forEach(([s, col], i) => text(x, s, X + 9, 130 + i * 12, { f: 'txt', col }));
    if (!TOUCH.on) enterTape(x, t, 'ENTER', X + w / 2, 52 + h - 18); btn(X, 52, w, h, confirm);
  }
  function review(x, t) {
    const r = u.review, won = r.winner === 'you', lost = r.winner === 'them';
    rect(x, 'rgba(12,8,24,.66)', 0, 0, W, H); if (u.pageWas !== u.page) { u.pageWas = u.page; u.pageAt = t; } const inn = (1 - clamp((t - u.pageAt) / .22)) ** 3; x.save(); x.translate(0, Math.round(inn * 60)); rect(x, 'rgba(8,4,18,.5)', 38, 12, 330, 211); rect(x, '#3a2218', 33, 3, 334, 219); rect(x, '#7a4a2c', 34, 4, 332, 217); rect(x, '#8f5a36', 34, 4, 332, 1); if (u.page < 2) rect(x, '#d8c79c', 42, 11, 320, 209); ticket(x, 40, 8, 320, 209, { head: ['FIGHT REVIEW', 'THE LESSON, WITH YOUR OWN NUMBERS', 'THE TAPE: EVERY PRICE YOU MADE'][u.page], headCol: won ? '#8a4c00' : lost ? BAD : '#4b4362', perf: 'tb' });
    if (!u.page && u.next && (u.next.won || u.next.down)) { text(x, u.next.won ? `COMES BACK WITH ${u.next.level}` : `EASES OFF TO ${u.next.level}`, 345, 17, { align: 'right', col: C.paper }); stars(x, 346, 9, 1); }
    if (u.page === 2) tapePage(x, r); else if (u.page) lessonPage(x); else summary(x, r, won);
    const s = ['ENTER: WHY', 'ENTER: SEE THE TAPE', 'ENTER: BACK TO THE GYM'][u.page]; enterTape(x, t, s, u.cool ? 263 : 200, 208); if (u.cool) { tape(x, 'V: GO OVER IT WITH VEGA', 45, 208, { col: '#ff9ac8' }); btn(43, 204, 124, 18, withVega); } for (let i = 0; i < 3; i++) { rect(x, i === u.page ? BAD : '#b9a06a', 326 + i * 9, 206, 6, 6); } x.restore(); btn(u.cool ? 190 : 120, 204, u.cool ? 136 : 160, 20, confirm);
  }
  /** Off to Vega's corner with this fight. The result is saved already. */
  function withVega() { if (!u.review || !u.cool) return false; sfx('confirm'); ctx.go('corner', { cool: u.cool }); return true; }
  /** This rival's own lesson, worked through on one of your prices: the dearest mistake, or a good one if there were none. */
  function lesson(r) {
    const worst = (ok = () => true) => r.beats.filter(ok).sort((a, b) => b.cost - a.cost)[0], n = Math.abs, l = k => `${k} ${k === 1 ? 'lot' : 'lots'}`;
    const steps = b => { const up = b.showing.reduce((a, v, i) => a + v * (b.mults?.[i] || 1), 0), hid = b.hidden; return `Showing ${up}, plus ${hid} hidden x 3.5${b.tide ? `, tide ${sg(b.tide)}` : ''}: fair is ${f1(b.fair.pub)}.`; };
    const mid = b => { const m = (b.bid + b.ask) / 2, best = (b.best.bid + b.best.ask) / 2, w = b.ask - b.bid, bw = b.best.ask - b.best.bid; return m !== best ? `Your middle was ${+m.toFixed(2)}. The best was ${+best.toFixed(2)}.` : w !== bw ? `Right middle. You went ${f1(w)} wide, and the best was ${f1(bw)}.` : 'And you had exactly the best price.'; };
    if (R.crowd) {
      const b = worst(e => n(e.posBefore) > 1) || worst(), h = n(b.posBefore), c = k => Math.round(R.pain * k * k);
      return { head: 'JACK: WHAT YOU HOLD HURTS', b, lines: h > 1 ? [`You held ${sg(b.posBefore)}. At the bell that costs ${h} x ${h} x ${R.pain} = ${raw(h)}, so ${c(h)} health.`, `Hold one lot less and it costs ${c(h - 1)}. So losing one lot is worth ${c(h) - c(h - 1)}.`, steps(b), `You were ${b.posBefore > 0 ? 'long, so shade both prices down: buyers come, sellers stay away.' : 'short, so shade both prices up: sellers come, buyers stay away.'}`, mid(b)]
        : ['You never held more than one lot. That is the whole lesson, done.', `Six lots would have cost 6 x 6 x ${R.pain} = ${raw(6)}, so ${c(6)} health at the bell.`, steps(b), 'Flat means no shade: put the middle on fair.', mid(b)] };
    }
    if (R.live) {
      const b = worst(e => e.live); if (!b) return { head: 'NANO: A PRICE IS A PROMISE', b: worst(), lines: ['No die turned under your price this time.', 'When one does, slide both prices by the die minus 3.5.'] };
      const v = b.showing.at(-1), d = v - 3.5, f = b.fair.pub;
      return { head: 'NANO: A PRICE IS A PROMISE', b, lines: [`A ${v} turned up while your price was live. Fair had counted that die as 3.5.`, `${v} - 3.5 = ${sg(d)}, so fair went from ${f1(f - d)} to ${f1(f)}. That is ${n(d * 2)} ${n(d * 2) === 1 ? 'tap' : 'taps'} ${d > 0 ? 'right' : 'left'}.`,
        b.outcome === 'sniped' ? `You were on ${f1(b.bid)} at ${f1(b.ask)}, so she ${b.side > 0 ? 'bought' : 'sold'} at ${f1(b.price)}: ${f1(n(b.edge))} wrong, x 3 lots.` : b.outcome === 'pulled' ? 'You pulled it. Safe, but it costs 4. A slide in time would have earned.' : `You got to ${f1(b.bid)} at ${f1(b.ask)} in time. Nothing for her there.`, 'Move first, admire the die later.'] };
    }
    if (R.redeal) {
      const b = worst(e => !e.clean && ['tight', 'wide'].includes(e.reason)) || worst(), m = b.mults.slice(b.showing.length), sd = Math.sqrt(35 / 12 * m.reduce((a, k) => a + k * k, 0)), lo = m.reduce((a, k) => a + k, 0);
      return { head: 'MOE: WILDER DICE, WIDER PRICE', b, lines: [`Hidden: ${m.map(k => k > 1 ? 'a x' + k : 'a plain die').join(' and ')}. Worth ${f1(3.5 * lo)} on average, but anything from ${lo} to ${6 * lo}.`, `Fair was ${f1(b.fair.pub)}. A typical miss from there is about ${sd.toFixed(1)} points.`,
        b.tell === 'moon' ? 'He yelled MOON: 5 times in 6 he buys at any price. Push the ask up.' : `You went ${f1(b.ask - b.bid)} wide. The best was ${f1(b.best.ask - b.best.bid)} wide.`, `Your middle was ${(b.bid + b.ask) / 2}. The best was ${(b.best.bid + b.best.ask) / 2}.`, 'One plain die misses by 1.7. A x3 misses by 5.1. Three times the miss, far wider price.'] };
    }
    if (R.boss) {
      const b = worst(e => e.beat > 0) || worst(), c = r.rounds[b.round].clients[0], f = r.beats.filter(e => e.round === b.round && e.beat < b.beat).map(e => e.flow > 0 ? 'up' : 'down'), net = f.reduce((a, d) => a + (d === 'up' ? 1 : -1), 0), lean = (b.best.bid + b.best.ask) / 2 - b.fair.pub;
      return { head: 'THE WHALE: TRADES ARE NEWS', b, lines: [f.length ? `Pushes before this price: ${f.join(', ')}. He was ${c.side > 0 ? 'BUYING' : 'SELLING'}.` : 'This was the first price: no pushes to read yet.', steps(b), `You held ${sg(b.posBefore) || 'nothing'}. ${b.posBefore ? `A push ${b.posBefore > 0 ? 'up' : 'down'} pays you ${n(b.posBefore)}, the other way costs you ${n(b.posBefore)}.` : 'Nothing held, so his push paid you nothing.'}`,
        mid(b), n(b.posBefore) >= 4 && lean * b.posBefore < 0 ? `You had used ${n(b.posBefore)} of your 8 lots of room, so the best price leaned back to free some.` : lean * net > 0 ? `Mostly ${net > 0 ? 'up' : 'down'} so far, so lean ${net > 0 ? 'up' : 'down'}: own some before he pushes again.` : 'No clear pattern yet, so stay close to fair and wait for one.'] };
    }
    const b = worst(), c = r.rounds[b.round].clients.findLast(q => q.from <= b.beat), V = r.rounds[b.round].V, p = c.side > 0 ? b.ask : b.bid, off = c.side * (p - b.fair.pub), guess = Math.max(b.belief.buy, b.belief.sell) < .8;
    return { head: 'LENNY: WHO IS ASKING?', b, lines: c.mode === 'needs' && b.side === -c.side ? [steps(b), `This client NEEDED to ${c.side > 0 ? 'buy' : 'sell'}. But your ${b.side > 0 ? 'ask' : 'bid'} was ${f1(b.price)}, on the wrong side of fair.`, `So they ${b.side > 0 ? 'bought from' : 'sold to'} you instead: ${f1(n(b.edge))} a lot for nothing, x ${l(b.lots)}. Anybody would.`, 'Bid below fair, ask above it. Always check both.', mid(b)]
      : c.mode === 'needs' ? [steps(b), `This client NEEDED to ${c.side > 0 ? 'buy, so only your ask' : 'sell, so only your bid'} matters to them.`, `Yours was ${f1(p)}: ${off ? `${f1(n(off))} ${off > 3 ? 'beyond fair, and past about 2.5 they mostly walk' : off > 0 ? 'beyond fair, which is what they pay you' : 'the wrong side of fair, so you paid them'}` : 'exactly fair, so you earned nothing'}.`, guess ? 'You could not know which way yet. So: 2 wide, round fair.' : 'You had seen which way they go. So lean: they pay about 2 beyond fair.']
      : [steps(b), `This client KNEW it settles at ${V}.`, b.side ? `They ${b.side > 0 ? 'bought' : 'sold'} at ${f1(b.price)}: ${f1(n(b.edge))} a lot to them, x 3 lots.` : 'Your price had the total inside it, so there was nothing to take.', b.side && b.beat === c.from ? 'First price to someone who knows: go wide.' : 'Every trade is a clue. Move your middle to where they trade.', mid(b)] };
  }
  function lessonPage(x) {
    const L = u.lesson; text(x, L.head, 52, 36, { col: BAD }); let y = 50;
    for (const s of L.lines) { for (const l of wrap(s, 292)) { text(x, l, 52, y, { f: 'txt', col: C.ink }); y += 12; } y += 2; }
    quoteBox(x, 168, { ...L.b, quote: [L.b.bid, L.b.ask] }, L.b.clean ? null : [L.b.best.bid, L.b.best.ask]); L.bottom = y;
  }
  function quoteBox(x, y, q, best) {
    rect(x, '#ffe08a', 52, y, 296, 31); [...q.showing, ...Array(q.hidden).fill(0)].forEach((n, i, all) => {
      const X = 57 + i * (all.length > 4 ? 15.5 : q.mults && R.redeal ? (all.length > 3 ? 28 : 31) : 18); die(x, n, X, y + 7); if (q.mults?.[i] > 1) text(x, 'x' + q.mults[i], X + 17, y + 19, { col: BAD });
    });
    text(x, `YOU ${f1(q.quote[0])} AT ${f1(q.quote[1])}`, q.showing.length + q.hidden > 4 || R.redeal ? 156 : 140, y + (best ? 13 : 19), { col: best ? '#96142c' : '#0f5a35' });
    if (best) text(x, `BEST ${f1(best[0])} AT ${f1(best[1])}`, q.showing.length + q.hidden > 4 || R.redeal ? 156 : 140, y + 24, { col: '#0f5a35' });
    text(x, `R${q.round + 1}, PRICE ${q.beat + 1}${R.crowd || R.tideMax ? `, HELD ${sg(q.posBefore) || 0}` : ''}`, 342, y + 13, { align: 'right', col: '#5a4420' });
    const note = q.tell ? R.show[q.tell].what || (q.tell === 'tie' ? 'HE TUGGED HIS TIE' : 'HE WAS SWEATING') : '';
    if (note) text(x, note, 342, y + 24, { align: 'right', col: '#5a4420' });
  }
  function summary(x, r, won) {
    const by = r.by === 'ko', edge = r.rounds.reduce((a, q) => a + q.edge, 0), luck = r.rounds.reduce((a, q) => a + q.luck, 0), k = r.leaks[0], m = r.moment, end = r.rounds.at(-1).clients.at(-1);
    text(x, won ? (by ? 'WIN BY K.O.' : 'WIN ON POINTS') : r.winner === 'draw' ? 'A DRAW' : by ? 'KNOCKED OUT' : 'LOST ON POINTS', 52, 38, { f: 'big', col: C.ink });
    { // the grade, stamped on
      const k = clamp((now - (u.stampAt ??= now)) / .2), z = 1 + (1 - k) ** 2 * 1.6, ink = r.grade === 'S' || r.grade === 'A' ? '#8a4c00' : won ? GOOD : BAD; x.save(); x.translate(328, 43); x.scale(z, z); x.rotate(-.12); for (const [R1, c] of [[21, ink], [19, C.paper], [17.5, ink], [16.5, r.grade === 'S' || r.grade === 'A' ? '#ffcf4a' : '#fbf0d4']]) { x.fillStyle = c; x.beginPath(); x.arc(0, 0, R1, 0, 7); x.fill(); } x.restore(); text(x, r.grade, 329.5, 56, { f: 'big', scale: 3, align: 'center', col: ink }); }
    text(x, `${Math.round(r.cleanRate * 100)}% clean reads. That's your skill.`, 52, 54, { f: 'txt', col: C.ink });
    [['EDGE', edge, 'PRICE v TRUE FAIR'], ['LUCK', luck, 'THE HIDDEN DICE'], ['PNL', edge + luck, 'PROFIT, ADDED UP']].forEach(([a, v, b], i) => {
      text(x, a, 52, 68 + i * 10, { col: SOFT }); text(x, sg(v) || '0', 118, 68 + i * 10, { align: 'right', col: v >= 0 ? GOOD : BAD }); text(x, b, 130, 68 + i * 10, { col: SOFT });
    });
    const side = plain ? ['LAST CLIENT', kindOf(end), kindCol(end)] : sideNote(r); text(x, side[0], 236, 78, { col: SOFT }); text(x, side[1], 236, 88, { col: side[2] });
    rect(x, 'rgba(120,90,40,.4)', 52, 95, 296, 1);
    if (k) {
      const g = k.reason === 'greedy' && gift(...k.example.quote, k.example.fair.pub), drill = drillFor(k);
      text(x, 'BIGGEST LEAK', 52, 107, { col: BAD }); if (drill) text(x, `DRILL: VEGA'S CORNER, ${DRILL_NAMES[drill]}`, 348, 107, { align: 'right', col: GOOD });
      text(x, g ? 'You traded on the wrong side of fair' : word(k.reason, 2), 52, 120, { f: 'txt', col: C.ink });
      wrap(g ? 'Your ask goes above fair and your bid below it. Cross over and you pay him to trade with you.' : word(k.reason, 3), 292).forEach((s, i) => text(x, s, 52, 133 + i * 12, { f: 'txt', col: SOFT })); quoteBox(x, 164, k.example, k.example.best);
    } else if (m) {
      text(x, 'NO LEAKS. BEST MOMENT', 52, 107, { col: GOOD });
      text(x, m.outcome === 'whiff' ? 'He knew the total, looked, and found nothing to take.' : !plain ? `R${m.round + 1}, price ${m.beat + 1}: the right price at the right moment.` : `He needed it, and you charged him ${f1(Math.abs(m.edge))} for it.`, 52, 120, { f: 'txt', col: C.ink });
      wrap(m.outcome === 'whiff' ? `${m.heavy ? 'A HEAVY' : 'Your'} counter did ${m.amount} damage. That's what reading him is worth.` : !plain ? `${m.heavy ? 'A HEAVY punch' : 'A clean hit'} for ${m.amount}. ${proper(who(rival).name)} will be telling people about that one.` : `${m.lots} ${m.lots > 1 ? 'lots' : 'lot'} at ${f1(m.price)}, ${m.heavy ? 'a HEAVY punch' : 'a clean hit'} for ${m.amount}. That's the job.`, 292).forEach((s, i) => text(x, s, 52, 133 + i * 12, { f: 'txt', col: SOFT }));
      quoteBox(x, 164, m, null);
    } else text(x, 'No leaks. Vega is speechless.', 52, 116, { f: 'txt', col: C.ink });
  }
  /** The number that sums up this rival's lesson: a heading, the figure, its colour. */
  function sideNote(r) {
    if (R.crowd) { const p = r.rounds.reduce((a, b) => a + (b.pain || 0), 0); return ['HELD AT THE BELLS', `${p} DAMAGE IN ALL`, p > 15 ? BAD : GOOD]; }
    if (R.live) { const all = r.beats.filter(b => b.live), ok = all.filter(b => b.outcome !== 'sniped').length; return ['DICE THAT TURNED LIVE', `YOU BEAT ${ok} OF ${all.length}`, ok > all.length * .7 ? GOOD : BAD]; }
    if (R.redeal) return ['YOUR AVERAGE WIDTH', `${f1(Math.round(r.beats.reduce((a, b) => a + b.ask - b.bid, 0) / r.beats.length * 2) / 2)} (BEST ${f1(Math.round(r.beats.reduce((a, b) => a + b.best.ask - b.best.bid, 0) / r.beats.length * 2) / 2)})`, C.ink];
    const end = r.rounds.at(-1).clients.at(-1); return ['LAST ROUND, HE', kindOf(end), '#1f5a98'];
  }
  function tapePage(x, r) {
    const cols = { r: 48, dice: 58, tell: 104, was: 136, you: 174, best: 220, he: 266, verdict: 304 };
    for (const [s, X] of [['R', cols.r], ['DICE', cols.dice], ['TELL', cols.tell], [plain ? 'HE' : R.crowd ? 'HELD' : '', cols.was], ['YOU', cols.you], ['BEST', cols.best], ['TRADE', cols.he], ['VERDICT', cols.verdict]]) text(x, s, X, 31, { col: SOFT });
    r.beats.forEach((b, i) => {
      const y = 41 + i * 9, c = r.rounds[b.round].clients.findLast(q => q.from <= b.beat), put = (s, k, col = C.ink) => text(x, s, cols[k], y, { col });
      if (i % 2) rect(x, 'rgba(120,90,40,.1)', 46, y - 7, 308, 9);
      put(b.round + 1, 'r'); put(b.showing.map((v, i) => R.redeal && b.mults[i] > 1 ? `${v}x${b.mults[i]}` : v).join(' ') + (R.redeal ? b.mults.slice(b.showing.length).map(m => m > 1 ? ` ?x${m}` : ' ?').join('') : ' ?'.repeat(b.hidden)), 'dice'); put(b.tell ? b.tell.toUpperCase() : '-', 'tell', b.tell ? R.show[b.tell].col : SOFT);
      put(R.kinds?.[c.mode] && !R.boss ? R.kinds[c.mode] : R.crowd ? `POS ${sg(b.posBefore) || 0}` : R.boss ? `TIDE ${sg(b.tide) || 0}` : b.live ? 'LIVE' : '-', 'was', plain ? kindCol(c) : SOFT); put(`${f1(b.bid)}/${f1(b.ask)}`, 'you'); put(`${f1(b.best.bid)}/${f1(b.best.ask)}`, 'best', SOFT);
      put(b.side > 0 ? 'BUY ' + b.lots : b.side < 0 ? 'SELL ' + b.lots : b.outcome === 'pulled' ? 'PULLED' : b.outcome === 'tide' ? 'GONE' : b.fills?.length ? 'EVEN' : 'PASS', 'he'); put(b.clean ? 'CLEAN' : b.reason === 'fair' ? 'FAIR OFF' : b.reason.toUpperCase(), 'verdict', b.clean ? GOOD : BAD);
    });
  }

  // ---------- keys
  /** Finish the box that is being typed, or turn to the next one. True if there was something to do. */
  function nextBox() {
    if (!u.coach) return false;
    if (u.coachN < u.coach.length) { if (u.say) u.say.n = u.say.s.length; u.coachN = u.coach.length; return true; }
    if (u.more && pressed) { const p = pressed; pressed = null; p(); return true; }
    return false;
  }
  function confirm() {
    if (nextBox()) return;
    if (pressed) { const p = pressed; pressed = null; return p(); }
    if (u.open && !u.locked && (u.clockOn || u.liveClock) && now - openedAt > (u.liveClock ? .7 : .2)) { const s = send; send = null; return s?.('sent'); } // live: a second Enter by habit must not send an old price
    if (!u.open) u.hurry = true; // skip the walk-on, the count, or the rest of the exchange
  }
  /** Take the price down while it is live. */
  function pull() { if (!u.liveClock || !send) return false; const s = send; send = null; sfx('back'); s('pull'); return true; }
  const KEYS = { KeyW: ['bid', 1], KeyS: ['bid', -1], ArrowUp: ['ask', 1], ArrowDown: ['ask', -1], ArrowRight: ['both', 1], KeyD: ['both', 1], ArrowLeft: ['both', -1], KeyA: ['both', -1] };

  run().catch(e => { if (!dead) { console.error(e); dead = true; ctx.exit(null); } });
  return {
    scene: S.scene, camera: S.camera, bg: S.bg, grade: S.grade, hot, ui: u, rules: F, stage: S, nudge, confirm, lesson, sharper, // lesson and sharper: for tests
    press(code) { if (code === 'KeyV') return withVega(); if (code === 'KeyX' || code === 'Backspace') return pull(); const k = KEYS[code]; if (!k) return false; nudge(...k); return true; },
    back: () => false, // Q opens the pause menu
    leave() { dead = true; waits = []; pressed = send = null; },
    paused(on) { u.paused = on; },
    update(dt, t, beat) {
      now += dt; const due = waits.filter(w => now >= w.at || (w.skip && u.hurry)); if (due.length) { waits = waits.filter(w => !due.includes(w)); for (const w of due) w.done(); }
      if ((u.clockOn || u.liveClock) && u.open) {
        const was = u.clock; u.clock -= dt; if (u.clock < 5 && u.clock > 0 && Math.ceil(u.clock) !== Math.ceil(was)) sfx('tick', { pitch: u.clock < 2 ? 1.3 : 1 });
        if (u.clock <= 0 && send) { sfx('door', { vol: .4 }); const s = send; send = null; s('late'); }
      }
      if (u.open && now > nextTell && !u.locked) { if (u.liveClock) nextTell = now + 9; else playTell(st.tell, .5); }
      for (const k of ['you', 'them']) u.ghost[k] = u.ghost[k] > u.hp[k] ? Math.max(u.hp[k], u.ghost[k] - dt * full[k] * .26) : u.hp[k];
      // One voice at a time: Vega waits until he has finished his line.
      if (typing() && crowded()) { /* he waits his turn */ } else if (typing()) { const a = u.say.n; u.say.n += dt * LETTERS; audio.speak(u.say.who === 'you' ? hero : R.voice || rival, u.say.s, a, u.say.n, { vol: .8, pan: u.say.who === 'you' ? -.3 : .3 }); }
      else if (u.coach && u.coachN < u.coach.length) { const a = u.coachN; u.coachN += dt * COACH_LETTERS; audio.speak('vega', u.coach, a, u.coachN, { vol: .8 }); }
      if (u.say?.until && now > u.say.until) u.say = null;
      S.you.talking = u.say?.who === 'you' && typing(); S.them.talking = u.say?.who === 'them' && typing();
      for (const p of u.pops) p.t += dt; u.pops = u.pops.filter(p => p.t < p.life);
      if (u.flip) u.flip.t -= dt; if (u.roll > 0) u.roll -= dt; if (u.badge) { u.badge.t += dt; if (u.badge.t > 4.5) u.badge = null; } if (u.count) u.count.t += dt; if (u.card) u.card.t = (u.card.t || 0) + dt;
      if (u.glint && (u.glint.t += dt) > .5) u.glint = null;
      S.update(dt, t, beat);
    },
    draw(x, t) {
      hot.length = 0; thumbs(); if (u.review) return review(x, t);
      if (u.card?.kind === 'vs') return vsCard(x);
      if (u.intro) return;
      if (S.impact) {
        const i = S.impact, [ix, iy] = S.project(i.p), k = (1 + i.big * .6) * (i.t > .16 ? 1 : .75);
        if (i.big > .6 && i.t > .2) for (let q = 0; q < 22; q++) { const a = q * .2856 + (q % 3) * .07, r0 = 42 + (q * 17) % 22, r1 = r0 + 60 + (q * 31) % 90, w = .018 + (q % 4) * .006; poly(x, q % 2 ? 'rgba(255,250,235,.85)' : 'rgba(26,14,34,.8)', [ix + Math.cos(a) * r0, iy + Math.sin(a) * r0], [ix + Math.cos(a - w) * r1, iy + Math.sin(a - w) * r1], [ix + Math.cos(a + w) * r1, iy + Math.sin(a + w) * r1]); } // speed lines
        if (ix < 262 && i.t > .1) for (const [a, b, c] of [[21, 10, '#2a1030'], [18, 8, '#ff8a2a'], [13, 6, '#fff2b0']]) star(x, ix, iy, a * k | 0, b * k | 0, c);
      }
      pad(x, t); scores(x, t); if (!plain) strip(x);
      if (u.glint) { const [gx, gy] = S.tieSpot(), s = Math.sin(clamp(u.glint.t / .5) * 3.14); star(x, gx, gy, 11 * s | 0, 1, '#ff7ad8', 2); star(x, gx, gy, 9 * s | 0, 1, '#ffffff', 2); }
      if (u.say && !crowded()) speechBubble(x);
      for (const p of u.pops) {
        const k = clamp(p.t / .1), y = p.y - (p.up ? clamp(p.t / .5) * p.up : 0) + (1 - k) * 6; if (p.life - p.t < .2 && Math.floor(t * 30) % 2) continue;
        text(x, p.s, p.x, y, { f: p.f || 'cap', align: 'center', col: p.col || '#fff', out: p.out || '#2a1030' });
      }
      if (u.badge && !u.card && !u.count && !u.liveClock) tape(x, u.badge.s, 134, u.badge.t < .1 ? 162 : 158, { align: 'center', col: { good: '#7dffb8', near: '#ffc24a', bad: '#ff9a8a' }[u.badge.tone] });
      if (u.coach) coachBox(x, t); else if (u.open && !demo) keyHelp(x);
      if (u.liveClock && !u.paused) tape(x, `SLIDE BOTH PRICES: ${Math.max(0, u.clock).toFixed(1)}s`, 134, 158, { align: 'center', col: u.clock < 1.5 ? '#ff9a8a' : '#ffcf4a' });
      const c = u.card; if (u.count) text(x, String(u.count.n), 134, 130 - (1 - clamp(u.count.t / .1)) * 14, { f: 'big', scale: 4, align: 'center', col: GOLD, out: '#2a1030', out2: '#fff4dc' });
      if (c?.kind === 'round') { // a ribbon across the ring
        const k = 1 - (1 - clamp((c.t || 0) / .22)) ** 3, o = clamp(((c.t || 0) - 1.3) / .2) ** 2 * 280, X = (k - 1) * 280 + o; poly(x, '#0c0913', [X - 20, 78], [X + 268, 70], [X + 258, 126], [X - 20, 132]); poly(x, who(rival).col, [X - 20, 81], [X + 264, 73], [X + 263, 77], [X - 20, 85]); poly(x, who(rival).col, [X - 20, 125], [X + 256, 119], [X + 255, 123], [X - 20, 129]);
        text(x, c.a, X + 133, 107, { f: 'big', scale: 2, align: 'center', col: GOLD, out: '#2a1030' }); text(x, c.b, X + 133, 118, { align: 'center', col: '#fff4dc' }); }
      if (c?.kind === 'big') text(x, c.s, 200, 112 + (1 - clamp(c.t / .12)) * -30, { f: 'big', scale: c.s.length > 6 ? 3 : 5, align: 'center', col: GOLD, out: '#2a1030', out2: '#fff4dc' });
      if (c?.kind === 'bell') bellCard(x, t);
    },
  };
}
