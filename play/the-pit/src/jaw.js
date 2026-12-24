// GLASS JAW: a boxing match where mental arithmetic is the punch, and THE EIGHTY: a plain practice arithmetic test.
// The rules and all the maths are in jaw-rules.js, the ring and the fighters come from ring.js. This file is the show.
// Each opponent is opened as a fresh screen (ctx.go); a rematch restarts in place, so the next bell is about a second away.
import { THREE, cam, clamp } from './kit.js';
import { text, tape, key, dark, rect, bubble, width, wrap, C } from './hud.js';
import { TOUCH, phone } from './touch.js';
import { createStage } from './ring.js';
import { who } from './cast.js';
import { parseEntry, typeKey } from './weights-rules.js';
import * as J from './jaw-rules.js';

const GOLD = ['#fffbe0', '#ffe06a', '#ff9a3a'], ICE = ['#ffffff', '#a8e8ff', '#5ab0f0'], HOT = ['#ffe0d0', '#ff8a7a', '#e2374f'];
const SOFT = '#66543f', GOOD = '#14693f', BAD = '#ab1c35', PALE = '#d9cfee'; // on paper, all at least 4.5 to 1; PALE is for dark boxes
// The fight and its menu are chalk on a school blackboard under daylight lamps. On the board, all at least 4.5 to 1:
const CHALK = '#f8f4e2', DUST = '#bcd2c2', YES = '#93f2ae', NO = '#ffa59a', LAMP = '#ffd84a', BOARD = '#1f4238', SLAB = '#17342c';
/** A framed blackboard: worn smears, a chalk rule under the heading, and a wooden edge. */
function slate(x, X, Y, w, h, { head, headCol, rail = true } = {}) {
  rect(x, 'rgba(8,10,14,.5)', X + 1, Y + 4, w + 2, h + 1); rect(x, '#2c1a10', X - 4, Y - 4, w + 8, h + 8); rect(x, '#b07c42', X - 3, Y - 3, w + 6, h + 6); rect(x, '#d8a460', X - 3, Y - 3, w + 6, 1); rect(x, '#7c5228', X - 3, Y + h + 2, w + 6, 1); rect(x, '#2c1a10', X - 1, Y - 1, w + 2, h + 2); rect(x, BOARD, X, Y, w, h);
  for (let i = 0; i < 7; i++) { const a = X + 4 + (i * 53) % Math.max(8, w - 60), b = Y + 6 + (i * 37) % Math.max(6, h - 12); rect(x, 'rgba(236,244,226,.035)', a, b, Math.min(56, w - 8), 5); rect(x, 'rgba(236,244,226,.03)', a + 6, b + 2, Math.min(38, w - 16), 6); }
  if (head) { if (headCol) { rect(x, headCol, X, Y, w, 13); rect(x, 'rgba(255,255,255,.22)', X, Y, w, 1); } text(x, head, X + 6, Y + 10, { col: headCol ? '#fffaf0' : LAMP }); chalkLine(x, X + 4, Y + 14, w - 8); }
  if (rail && w > 100) { rect(x, '#fffaf0', X + w - 26, Y + h + 1, 9, 2); rect(x, LAMP, X + w - 13, Y + h + 1, 6, 2); } // chalk left on the ledge
}
const chalkLine = (x, X, Y, w, c = 'rgba(248,244,226,.55)') => { x.fillStyle = c; for (let i = 0; i < w; i += 1) if ((i * 7919 + (Y | 0)) % 11 > 1) x.fillRect(X + i, Y + ((i * 31) % 17 > 13 ? .5 : 0), 1, 1); };
const KIND = { jab: '#1f5a98', hook: '#8a4c00', upper: '#ab1c35', feint: '#6a3a98', hay: '#14693f' };
const LETTERS = 44, WIND = .5;
// wind-ups you can tell apart: the camera sees them from their left, so the left glove does the talking
const POSE = {
  jab: { L: [.34, 1.3, -.02], R: [-.16, 1.12, .4], fL: [.18, 0, .1], fR: [-.2, 0, -.24], lean: -.12, hip: .54, z: -.12 },
  hook: { L: [1.0, 1.34, .02], R: [-.16, 1.12, .4], fL: [.28, 0, .1], fR: [-.24, 0, -.3], lean: -.1, tilt: -.16, hip: .5, z: -.16 },
  upper: { L: [.5, .3, -.1], R: [-.2, 1.1, .4], fL: [.24, 0, .24], fR: [-.24, 0, -.26], lean: .22, hip: .36, nod: .15, z: -.05 },
  feint: { L: [.62, 1.62, .3], R: [-.62, 1.62, .3], fL: [.3, 0, .1], fR: [-.3, 0, -.1], tilt: .3, hip: .5 },
  hay: 'dazed',
}, FACE = { jab: 'idle', hook: 'grin', upper: 'ow', feint: 'sly', hay: 'worry' };
const digit = code => /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1];
const TYPED = { Period: '.', NumpadDecimal: '.', Minus: '-', NumpadSubtract: '-', Slash: '/', NumpadDivide: '/', Backspace: 'back' };
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '~' : s);
const secs = s => `${s.toFixed(1)}s`, clockText = s => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`, one = l => l[Math.random() * l.length | 0];
const pct = x => `${Math.round(x * 100)}%`;

const LINES = {
  max: {
    intro: "I've filled in the risk form. You're the risk.", land: ['Contained!', 'As per the plan!', 'Is your mouthguard certified?'], hurt: ['That was in the register!', 'Ow. Within limits. Ow.', 'My other helmet...'],
    down: 'Man down! I am the man!', up: 'Back up. Under protest.', win: 'Nobody got hurt. Except you.', lose: 'I had a stop loss. I did not stop.', trap: 'Trip hazard! I did put a sign up.',
  },
  cass: {
    intro: "It ends in the last fifteen seconds. It always does.", land: ['I did warn you.', 'The signs were there.', 'Down only.'], hurt: ['I saw that coming.', 'Priced in.', 'This changes nothing.'],
    down: 'Finally. The bottom.', up: 'A dead cat bounce. I am the cat.', win: 'I called it. Again.', lose: 'I predicted this too. Check the board.', trap: 'It looked like a bargain. It never is.',
  },
  polly: {
    intro: 'I modelled this fight. You lose, to nine decimal places.', land: ['Statistically significant!', 'As the model said!', 'Peer reviewed!'], hurt: ['An outlier!', 'Not in my sample!', 'I shall drop that point.'],
    down: 'The floor... is a good fit.', up: 'I have added a term for that.', win: 'R squared equals one!', lose: 'I need a bigger model.', trap: 'You assumed! Never assume!',
  },
  lemma: {
    intro: "Hello! I've never lost. Shall we begin? Please.", land: ['Sorry! Was that too quick?', 'You were very close.', 'So sorry. Do carry on.'], hurt: ['Oh! Well done, you.', 'That was lovely, thank you.', 'May I ask how you did it?'],
    down: 'Goodness. So this is the floor.', up: "I'm quite all right, thank you.", win: 'Thank you for having me.', lose: 'Is this losing? How interesting!', trap: 'Oh dear. That one gets grown-ups.',
  },
};

export function createJaw(ctx, args = {}) { return args.mode === 'eighty' ? eighty(ctx, args) : bout(ctx, args); }

const mine = ctx => ({ level: 1, ease: 1.1, beaten: {}, best: {}, full: [], short: [], ...(ctx.save.data.rooms?.jaw || {}) });
const keep = (ctx, change) => ctx.save.put({ rooms: { ...ctx.save.data.rooms, jaw: { ...mine(ctx), ...change } } });
const missed = (ctx, q, yours, extra = '') => ctx.miss?.({ skill: 'mental', q: clip(q.text, 90), yours: clip(String(yours ?? 'no answer'), 30), right: clip(q.show, 30), why: clip(J.stepsOf(q).join('. ') + extra, 160) });
const flashTape = (x, t, s, X, Y) => { if (TOUCH.chip('ENTER', s.replace('ENTER: ', ''))) return; if (Math.sin(t * 6) > -.3) tape(x, s, X, Y, { align: 'center', col: '#ffb627' }); };

// =====================================================================
// THE FIGHT
// =====================================================================
function bout(ctx, args) {
  const { sfx, audio } = ctx, saved = mine(ctx), open = i => i === 0 || !!mine(ctx).beaten[J.ORDER[i - 1]];
  const next = J.ORDER.find(k => !saved.beaten[k]) || 'lemma', opp = J.ORDER.includes(args.opp) ? args.opp : next, L = LINES[opp], Me = who(ctx.hero), Them = who(opp);
  const S = createStage({ hero: ctx.hero, rival: opp }), cx = 200, HX = 120, hot = []; // HX: where the big words go, clear of their speech bubble
  S.camera.setViewOffset(400, 225, -66, 0, 400, 225); S.camera.updateProjectionMatrix(); // both fighters in the middle of the picture
  const MENU = [...J.ORDER.map(k => ({ k, name: who(k).name })), { t: 'full', name: 'THE EIGHTY' }, { t: 'short', name: 'THE SHORT ONE' }];
  let mode = 'board', at = args.at ?? J.ORDER.indexOf(opp), slide = at, clock = 0, waitFor = 0, g = null, entry = '', used = 0, note = null, say = null, quietTill = 0, shown = { you: 1, them: 1 }, ghostHp = { you: 1, them: 1 };
  let after = null, card = null, end = null, paused = false, lastTick = 0, seed = ctx.seed, bump = 0, wasAhead = null, now = 0;
  const pops = [];

  const pop = (s, x, y, o = {}) => pops.push({ s, x, y, t: 0, life: 1, ...o });
  const go = (m, secs = 0, then = null) => { mode = m; clock = 0; waitFor = secs; after = then; };
  const speak = (s, must) => { if (!must && now < quietTill) return; say = { s, n: 0, until: 1e9, lines: wrap(s, 150) }; quietTill = now + 6; };

  // ---------- the menu
  function choose(i) {
    const m = MENU[i]; at = i;
    if (m.t) { sfx('confirm'); return ctx.go('jaw', { mode: 'eighty', size: m.t }); }
    if (!open(i)) { sfx('back'); bump = .3; return; }
    sfx('confirm'); if (m.k !== opp) return ctx.go('jaw', { opp: m.k, fight: true }); walkOn();
  }
  function walkOn() {
    if (!mine(ctx).how) return go('how');
    go('vs', Infinity); S.calm(); S.sweepIn(); S.zoom(0); S.focus(0); S.walkOn(); audio.intensity(.3); sfx('crowdUp', { vol: .7 }); speak(L.intro, true);
  }
  /** A fresh bout with the same two people. Also the rematch, so it has to be quick. */
  function start() {
    const d = mine(ctx); g = J.createBout(seed, opp, { level: d.level, ease: d.ease, ghost: d.best[opp] || null }); seed = (seed * 31 + 7) >>> 0;
    say = null; end = null; note = null; shown = { you: 1, them: 1 }; ghostHp = { you: 1, them: 1 }; pops.length = 0; wasAhead = null; S.settle(); S.calm(); S.zoom(0); S.focus(0);
    S.you.pose('guard'); S.them.pose('guard'); S.you.face('idle'); S.them.face('idle'); ringBell();
  }
  function ringBell() { sfx('bell'); S.cheer(.8); audio.intensity([.4, .65, .9][g.round - 1]); entry = ''; go('round', g.round === 1 ? .8 : 1.1, wind); }

  // ---------- one exchange
  function wind() {
    g.deal(); const { kind } = g.punch; entry = ''; used = 0; note = null; lastTick = 0; go('wind', WIND, () => go('sum'));
    if (kind === 'feint') S.them.play([[POSE.jab, .13], [POSE.hook, .13], [POSE.upper, .13], [POSE.feint, .11]], POSE.feint); else S.them.pose(POSE[kind], 11);
    S.them.face(FACE[kind]); S.you.face(g.you < 30 ? 'tired' : 'focus'); if (kind === 'hay') { S.you.play([['windUpper', .3]], 'windUpper'); S.zoom(.5); sfx('crowdUp', { vol: .5 }); }
    sfx('whoosh', { vol: .35, pitch: { jab: 1.3, hook: 1, upper: .7, feint: 1.6, hay: .6 }[kind] });
  }
  function send() {
    const x = parseEntry(entry); if (x === null) { if (entry) { sfx('back', { vol: .5 }); bump = .25; } return; }
    const typed = entry; entry = '';
    if (mode === 'count') return rise(x, typed); if (mode !== 'sum') return;
    const p = g.punch; settle(p, g.answer(x, used), typed);
  }
  function hpNow() { return { you: g.you / 100, them: g.them / g.O.hp }; }
  function settle(p, r, typed) {
    S.zoom(0); if (!r.right) { missed(ctx, p.q, typed, r.bit ? ' That one was a trap.' : ''); note = { q: p.q, bad: true, bit: r.bit, slow: r.slow }; }
    if (r.right) return mineLands(p, r);
    if (r.hay) { S.miss('you'); sfx('whoosh'); sfx('whiff'); pop(r.slow ? 'TOO SLOW' : 'SWING AND A MISS', HX, 68, { f: 'big', col: ICE, life: 1.3 }); S.them.face('grin', 1); return go('show', 1.8, carryOn); }
    sfx('whoosh', { vol: .7 }); const kind = p.kind === 'feint' ? 'hook' : p.kind;
    S.punch('them', kind, clamp(r.dmg / 26, .15, 1), () => {
      if (r.slow && !r.down) { S.you.play([['block', .04], ['block', .4], ['guard', .25]]); sfx('block'); sfx('hurt', { vol: .5 }); } else { sfx(kind === 'upper' ? 'heavy' : kind); sfx('hurt', { vol: .8 }); sfx('crowdOoh', { vol: .5 }); }
      pop(`-${r.dmg}`, HX, 97, { f: 'big', col: HOT, life: 1.3, size: 2 }); pop(r.bit ? 'FELL FOR IT!' : r.slow ? 'BLOCKED, LATE' : r.crash ? 'CRASH! DOUBLE' : 'WRONG!', HX, 68, { f: 'big', col: HOT, life: 1.2 });
      if (r.down) { sfx('ko'); S.floor('you'); } else speak(r.bit ? L.trap : one(L.land));
    }, { last: r.ko });
    go('show', r.ko ? 2 : r.down ? 1.9 : r.slow ? 1.5 : 1.8, r.ko ? finish : r.down ? countMe : carryOn);
  }
  function mineLands(p, r) {
    const quick = r.left > .6, kind = r.hay ? 'upper' : p.kind === 'upper' ? 'upper' : quick ? 'hook' : 'jab', big = r.hay || r.down ? 1 : clamp(.12 + r.dmg / 18, .15, .9);
    note = { q: p.q }; sfx('whoosh', { vol: .7 }); sfx('confirm', { vol: .4 });
    S.punch('you', kind, big, () => {
      sfx(r.hay || r.down ? 'heavy' : r.bounced ? 'block' : kind === 'upper' ? 'heavy' : kind); sfx('combo', { vol: .5, pitch: 1 + Math.min(g.streak, 12) * .06 });
      if (!r.hay) pop(`-${r.dmg}`, HX, 97, { f: 'big', col: GOLD, life: 1.2, size: 2 });
      pop(r.hay ? 'HAYMAKER!' : r.bounced ? 'CLONK! HALF' : r.crash ? 'CRASH! DOUBLE' : r.left > .75 ? 'LIGHTNING!' : quick ? 'COUNTER!' : 'HIT!', HX, 68, { f: 'big', col: r.bounced ? ICE : GOLD, life: 1 });
      if (g.streak && g.streak % 5 === 0) { pop(`${g.streak} IN A ROW`, HX, 122, { col: '#7dffb8', life: 1.2 }); sfx('crowdUp', { vol: .6 }); S.cheer(1); }
      if (g.meter === J.METER && !r.hay && !r.down) pop('HAYMAKER READY', HX, 134, { col: '#ffe06a', life: 1.2 });
      if (r.down) { S.zoom(.5); S.focus(1); sfx('ko'); sfx('crowdUp'); S.coins('them'); S.floor('them'); } else if (big > .5) speak(one(L.hurt));
    }, { last: r.ko });
    if (r.ko) return go('show', 1.7, () => { note = null; card = { n: 0, to: 10 }; go('countThem', 2.6, finish); }); if (r.down) return go('show', 1.5, countThem); go('show', .85, carryOn);
  }
  const carryOn = () => { note = null; if (!g.left) return corner(); wind(); };
  function corner() {
    if (!g.nextRound()) return finish(); sfx('bell'); say = null; S.you.pose('idle'); S.them.pose('idle'); audio.intensity(.2);
    speak(g.dealt > g.taken ? one(L.hurt) : one(L.land), true); go('corner', 25, back2);
  }
  const back2 = () => { say = null; S.you.pose('guard'); S.them.pose('guard'); ringBell(); };

  // ---------- on the floor
  function countThem() { note = null; speak(L.down, true); const n = opp === 'lemma' && g.downs.them > 1 ? 9 : 7; card = { n: 0, to: n }; go('countThem', n * .33, () => { card = null; g.themUp(); S.zoom(0); S.focus(0); S.them.play([['sit', .2], ['dazed', .3]], 'guard'); S.them.face('idle'); speak(L.up, true); carryOn(); }); }
  function countMe() { note = null; entry = ''; g.startCount(); lastTick = 0; S.focus(-1); audio.intensity(.1); go('count'); }
  function rise(x, typed) {
    const q = g.count.q, r = g.rise(x); if (r === 'wrong') { missed(ctx, q, typed); sfx('whiff'); bump = .3; pop(`${q.text} = ${q.show}`, cx, 126, { col: '#ffc0b4', life: 1.4 }); return; }
    sfx('combo', { pitch: r === 'up' ? 1.6 : 1.1 }); if (r !== 'up') return;
    S.focus(0); S.you.play([['sit', .15], ['dazed', .25]], 'guard'); S.you.face('idle'); sfx('crowdUp'); S.cheer(1); pop('BACK UP!', HX, 68, { f: 'big', col: GOLD }); audio.intensity(.8); go('show', .8, carryOn);
  }

  // ---------- the end
  function finish() {
    const r = g.result(), d = mine(ctx), i = J.ORDER.indexOf(opp), old = d.best[opp], best = J.betterRun(old, { p: r.p, t: r.t, line: r.line }), first = r.won && !d.beaten[opp];
    keep(ctx, { level: g.level, ease: Number(g.ease.toFixed(3)), best: { ...d.best, [opp]: best }, beaten: r.won ? { ...d.beaten, [opp]: 1 } : d.beaten });
    const xp = r.won ? Math.min(120, 55 + i * 12 + r.right + (first ? 15 : 0)) : r.right ? Math.min(40, 8 + r.right) : 0;
    ctx.record({ xp, won: r.won, skill: { mental: r.accuracy * (.45 + .055 * g.level) }, best: { [`jaw-${opp}`]: Math.round(r.p * 100) }, say: first ? (opp === 'lemma' ? 'Lemma lost. She asked for your autograph.' : `${Them.name} is beaten. ${who(J.ORDER[i + 1]).name} is next.`) : undefined });
    end = { ...r, xp, old, record: !!old && best !== old, first, i }; note = null; card = null; if (!r.won || r.by !== 'ko') { S.focus(0); S.zoom(.4); } sfx('bell3'); audio.intensity(.15);
    if (r.won) { S.party('you'); S.focus(2.6); S.confetti(); sfx('crowdUp'); sfx('levelup'); if (r.by !== 'ko') S.them.pose('dazed'); } else { S.party('them'); S.focus(-1); if (r.by === 'points') S.you.pose('dazed'); sfx('crowdOoh'); }
    speak(r.won ? L.lose : L.win, true); go('over');
  }

  // ---------- keys
  function confirm() {
    if (mode === 'board') return choose(at);
    if (mode === 'how') { keep(ctx, { how: 1 }); sfx('confirm'); return walkOn(); }
    if (mode === 'vs') { if (clock > .3) { sfx('confirm'); start(); } return; }
    if (mode === 'corner') { if (clock > .4) back2(); return; }
    if (mode === 'sum' || mode === 'count') return send();
    if (mode === 'countThem' && card.to === 10 && clock > .3) { waitFor = 0.001; return; } // ten is ten
    if (mode === 'show' && note?.bad && clock > .45) { waitFor = .001; return; } // seen it: get on with it. Never 0: that means nothing to wait for, and the bout would stop dead
    if (mode === 'over' && clock > .35) { sfx('confirm'); if (end.won && opp !== 'lemma') return ctx.go('jaw', { opp: J.ORDER[end.i + 1], fight: true }); start(); }
  }
  function press(code, repeat) {
    if (mode === 'board') {
      const d = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code], k = digit(code);
      if (d) { const i = at + d; if (i >= 0 && i < MENU.length) { at = i; sfx('move'); } return true; }
      if (k >= 1 && k <= MENU.length) { if (!repeat) choose(k - 1); return true; } return false;
    }
    if (mode === 'over' && code === 'KeyR' && clock > .35 && !repeat) { sfx('confirm'); start(); return true; }
    if (mode !== 'sum' && mode !== 'count') return digit(code) !== undefined; // too early: do not let the key do anything else
    const ch = digit(code) ?? TYPED[code]; if (ch === undefined) return false;
    if (!repeat || ch === 'back') { entry = typeKey(entry, ch); sfx('tick', { vol: .5 }); } return true;
  }
  function back() {
    if (mode === 'board') { sfx('back'); ctx.exit(); return true; }
    if (mode === 'over' || mode === 'vs' || mode === 'how') { sfx('back'); say = null; S.settle(); S.calm(); S.zoom(0); at = J.ORDER.indexOf(opp); go('board'); S.you.pose('guard'); S.them.pose('guard'); S.them.face('idle'); S.you.face('idle'); return true; }
    return false;
  }

  // ---------- every frame
  function update(dt, t, beat) {
    paused = dt === 0; now += dt; S.update(dt, t, beat); if (paused) return; clock += dt; bump = Math.max(0, bump - dt);
    for (let i = pops.length - 1; i >= 0; i--) if ((pops[i].t += dt) > pops[i].life) pops.splice(i, 1);
    if (say) { const a = say.n; if (a < say.s.length) { say.n = Math.min(say.s.length, a + dt * LETTERS); audio.speak(opp, say.s, a, say.n, { vol: .8, pan: .3 }); if (say.n >= say.s.length) say.until = now + 1.3; } S.them.talking = say.n < say.s.length; if (now > say.until && mode !== 'vs' && mode !== 'over') say = null; } else S.them.talking = false;
    if (g) { const h = hpNow(); for (const k of ['you', 'them']) { shown[k] += (h[k] - shown[k]) * (1 - Math.exp(-22 * dt)); if (mode !== 'show' || clock > .5) ghostHp[k] = Math.max(shown[k], ghostHp[k] - dt * .5); if (ghostHp[k] < shown[k]) ghostHp[k] = shown[k]; } }
    if (['wind', 'sum', 'show'].includes(mode)) {
      const wasLeft = g.left, rang = g.run(dt); if (g.left && g.left <= 10 && Math.ceil(g.left) !== Math.ceil(wasLeft)) sfx('tick', { vol: .6 });
      if (opp === 'cass' && wasLeft > J.CRASH && g.left <= J.CRASH) { pop('THE CRASH: ALL DOUBLE', cx, 96, { col: '#ffc0b4', life: 1.6 }); sfx('thunder', { vol: .6 }); S.grade.flash = .25; }
      if (rang === 'bell' && mode !== 'show') { g.cancel(); entry = ''; S.zoom(0); pop('SAVED BY THE BELL', HX, 68, { col: '#fff4dc' }); return corner(); }
      race();
    }
    if (mode === 'sum') {
      used += dt; const left = g.punch.secs - used, n = Math.ceil(left * 2);
      if (left < 2 && n !== lastTick) { lastTick = n; sfx('tick', { vol: .35, pitch: 1.3 }); }
      if (left <= 0) { const p = g.punch, typed = entry || null; entry = ''; settle(p, g.late(used), typed); }
      return;
    }
    if (mode === 'count') { const n = Math.floor(g.count.n); if (g.tickCount(dt) === 'out') { S.focus(0); return finish(); } if (Math.floor(g.count.n) !== n) sfx('stamp', { vol: .7 }); return; }
    if (mode === 'countThem') { const n = Math.min(card.to, Math.floor(clock / (card.to === 10 ? .22 : .33)) + 1); if (n !== card.n) { card.n = n; sfx('stamp', { vol: .7 }); if (n === 10) sfx('crowdUp'); } }
    if (waitFor && clock >= waitFor && after) { const f = after; after = null; f(); }
  }
  /** Say so when you pass your best run, or it passes you. */
  function race() { const b = g.ghostAt(); if (b === null || g.clock < 8) return; const a = g.done >= b; if (wasAhead !== null && a !== wasAhead) { pop(a ? 'PAST YOUR BEST' : 'YOUR BEST GOES BY', cx, 62, { col: a ? '#7dffb8' : PALE, life: 1.1 }); if (a) sfx('combo', { vol: .5, pitch: 1.5 }); } wasAhead = a; }

  // ---------- drawing
  const btn = (x, y, w, h, act) => hot.push({ x, y, w, h, act });
  function health(x, t) {
    for (let j = 0; j < 54; j += 2) rect(x, `rgba(10,16,16,${(.6 * (1 - j / 54)).toFixed(3)})`, 0, j, 400, 2);
    tape(x, Me.name, 6, 5); tape(x, Them.name, 394, 5, { align: 'right', col: Them.col });
    for (const [k, X, c] of [['you', 7, '#4ae08a'], ['them', 263, '#ff4f6a']]) {
      const w = 134, X1 = k === 'you' ? 7 : 259, v = clamp(shown[k], 0, 1), n = Math.round(w * v), gh = Math.round(w * clamp(ghostHp[k], 0, 1)), flip = k === 'them', low = v < .3 && Math.sin(t * 10) > 0, Y = 20 + (gh > n + 1 ? Math.round(Math.sin(t * 70)) : 0), at = q => flip ? X1 + w - q : X1;
      rect(x, '#0c0913', X1 - 2, Y - 1, w + 4, 11); rect(x, '#0c0913', X1 - 1, Y - 2, w + 2, 13); rect(x, LAMP, X1 - 1, Y - 1, w + 2, .5); rect(x, '#24322e', X1, Y, w, 9); rect(x, '#fff4dc', at(gh), Y, gh, 9); rect(x, low ? '#ffcf4a' : c, at(n), Y, n, 9); rect(x, 'rgba(20,0,30,.28)', at(n), Y + 6, n, 3); rect(x, 'rgba(255,255,255,.55)', at(n), Y + 1, n, 1.5); for (let i = X1 + 10; i < X1 + w; i += 10) rect(x, 'rgba(12,9,19,.35)', i, Y, 1, 9);
    }
    for (let i = 0; i < J.METER; i++) { const on = i < g.meter, full = g.meter >= J.METER; rect(x, '#0c0913', 7 + i * 10, 32, 9, 7); rect(x, on ? (full && Math.sin(t * 12 + i) > 0 ? '#fff2b0' : '#ffb627') : '#2a2338', 8 + i * 10, 33, 7, 5); }
    rect(x, 'rgba(12,9,19,.72)', 68, 31, width(g.meter >= J.METER ? 'HAYMAKER!' : 'HAYMAKER') + 6, 10); text(x, g.meter >= J.METER ? 'HAYMAKER!' : 'HAYMAKER', 71, 39, { col: g.meter >= J.METER ? '#ffcf4a' : PALE, shadow: '#120c1c' });
    // how many more times each of you can be floored before it is over
    const lives = (n, X, right, col) => { const w = width('LIVES') + n * 8 + 3, L = right ? X - w : X; dark(x, L - 4, 5, w + 7, 12); text(x, 'LIVES', L, 14, { col: PALE }); for (let i = 0; i < n; i++) rect(x, col, L + w - n * 8 + i * 8, 8, 6, 6); };
    lives(Math.max(0, J.MY_UPS.length + 1 - g.downs.you), 14 + width(Me.name) + 10, false, '#4ae08a'); lives(Math.max(0, g.O.ups.length + 1 - g.downs.them), 386 - width(Them.name) - 10, true, '#ff4f6a');
    const crash = g.crash, c = Math.ceil(g.left); slate(x, 173, 5, 54, 23, { rail: false }); text(x, String(c), 200, 19, { f: 'big', align: 'center', col: crash || c <= 10 ? '#ff8a7a' : '#fff6d8' }); text(x, `ROUND ${g.round}`, 200, 28, { align: 'center', col: DUST });
    // the race: how much of their whole health is gone, against your best run at this same second
    const X = 150, w = 100, b = g.ghostAt(); rect(x, '#0c0913', X - 1, 32, w + 2, 7); rect(x, '#2a2338', X, 33, w, 5); if (b !== null) rect(x, '#8a7ab8', X, 33, Math.round(w * b), 5); rect(x, '#ffb627', X, 34, Math.round(w * g.done), 3);
    if (b !== null) { rect(x, '#fff', X + Math.min(w - 1, Math.round(w * b)), 31, 2, 9); const d = Math.round((g.done - b) * 100); rect(x, 'rgba(12,9,19,.72)', 138, 41, 124, 10); text(x, d > 0 ? `${d}% AHEAD OF YOUR BEST` : d < 0 ? `${-d}% BEHIND YOUR BEST` : 'LEVEL WITH YOUR BEST', 200, 49, { align: 'center', col: d >= 0 ? '#7dffb8' : '#ffc0b4', shadow: '#120c1c' }); } else { const nw = width('NO BEST RUN YET') + 8; rect(x, 'rgba(12,9,19,.72)', 200 - nw / 2, 41, nw, 10); text(x, 'NO BEST RUN YET', 200, 49, { align: 'center', col: PALE, shadow: '#120c1c' }); }
  }
  function sumBox(x, t) {
    const p = g.punch, kind = p?.kind, count = mode === 'count', q = count ? g.count.q : note?.q || p?.q; if (!q && mode !== 'wind') return;
    const w = 212, X = cx - w / 2, h = 72, Y = 150, col = count ? BAD : note ? (note.bad ? BAD : GOOD) : KIND[kind], ink = count ? NO : note ? (note.bad ? NO : YES) : CHALK;
    const head = count ? `GET UP: ${g.count.got} OF 3` : note ? (note.bit ? 'THE TRAP GOT YOU' : note.slow ? 'TOO LATE. IT WAS' : note.bad ? 'IT WAS' : 'RIGHT') : `${J.KINDS[kind].name}: ${kind === 'hook' && opp === 'polly' ? 'TIMES, THEN ONE MORE' : J.KINDS[kind].what}`;
    slate(x, X + (bump ? Math.sin(t * 60) * 3 | 0 : 0), Y, w, h, { head, headCol: col });
    if (paused) return text(x, 'SUM COVERED WHILE PAUSED', cx, Y + 40, { align: 'center', col: CHALK });
    if (mode === 'wind') return text(x, 'HERE IT COMES', cx, Y + 40, { align: 'center', col: DUST });
    if (note) {
      const s = /what\?|squared/.test(q.text) ? `${q.text}  ${q.show}` : `${q.text} = ${q.show}`, sc = width(s, 'big') < 196 ? 1 : 0;
      if (sc) text(x, s, cx, Y + 33, { f: 'big', align: 'center', col: ink }); else text(x, s, cx, Y + 32, { f: 'txt', align: 'center', col: ink });
      if (note.bad) J.stepsOf(q).flatMap(l => wrap(l, w - 16)).slice(0, 3).forEach((l, i) => text(x, l, cx, Y + 45 + i * 12, { f: 'txt', align: 'center', col: CHALK })); return;
    }
    const hide = J.OPPONENTS[opp].twist === 'once' && !count && kind !== 'hay' && used > p.secs * J.SEEN && used > 1.6, s = hide ? 'HOLD IT...' : q.text, big = width(s, 'big');
    text(x, s, cx, Y + (big < 98 ? 38 : 33), { f: 'big', scale: big < 98 ? 2 : 1, align: 'center', col: hide ? DUST : CHALK });
    rect(x, '#0e2620', cx - 45, Y + 42, 90, 20); rect(x, '#fffdf2', cx - 44, Y + 43, 88, 18); rect(x, col, cx - 44, Y + 59, 88, 2); text(x, entry, cx, Y + 57, { f: 'big', align: 'center', col: C.ink }); const e = width(entry, 'big') / 2; if (Math.sin(t * 8) > 0) rect(x, C.ink, cx + e + 1, Y + 46, 2, 12);
    if (!entry && !TOUCH.on) { const k = width('ENTER') + 7; key(x, 'ENTER', X + w - k - 6, Y + 46); }
    if (count) { for (let i = 0; i < 3; i++) rect(x, i < g.count.got ? YES : '#3f6a5c', X + 10 + i * 12, Y + 48, 9, 9); return; }
    // the glove on its way: when it reaches the end of the bar, it lands
    const k = clamp(1 - used / p.secs, 0, 1), bw = w - 12; rect(x, '#0e2620', X + 5, Y + h - 8, bw + 2, 6); rect(x, k < .25 ? '#ff5a6a' : k < .5 ? '#ffb627' : '#5ae08a', X + 6, Y + h - 7, Math.round(bw * k), 4); rect(x, 'rgba(255,255,255,.4)', X + 6, Y + h - 7, Math.round(bw * k), 1); if (opp === 'max' && kind !== 'hay') rect(x, CHALK, X + 6 + bw / 2, Y + h - 9, 1, 8);
    glove(x, X + 6 + Math.round(bw * k), Y + h - 5 + Math.sin(t * 14) * .7, Them.col);
  }
  /** A little boxing glove, fist to the left. */
  function glove(x, X, Y, c) { const r = (k, a, b, w, h) => rect(x, k, X + a, Y + b, w, h); r('#0c0913', -7, -5, 12, 11); r('#0c0913', -6, -7, 9, 14); r('#0c0913', 4, -4, 6, 9); r(c, -6, -4, 10, 8); r(c, -5, -6, 7, 12); r('#fffaf0', 5, -3, 4, 7); r('rgba(255,255,255,.55)', -4, -5, 4, 2); r('rgba(0,0,0,.3)', -2, 2, 6, 1); }
  function sayBox(x, minX = 200, atY = 0) {
    if (!say) return; const [hx, hy] = S.spot(S.them, .5), w = Math.max(...say.lines.map(l => width(l, 'txt'))) + 12, h = say.lines.length * 11 + 8, Y = atY || clamp(hy - h - 12, 52, 90);
    bubble(x, say.lines, clamp(hx - w * .3, minX, 394 - w), Y, hx, Math.max(hy, Y + h + 5), { shown: say.n });
  }
  function board(x, t) {
    for (let j = 0; j < 40; j++) rect(x, `rgba(10,18,16,${(.55 * (1 - j / 40)).toFixed(3)})`, j * 6, 0, 6, 225);
    slate(x, 12, 12, 176, 176); const d = mine(ctx), rowY = i => 33 + i * 24.5 + (i > 3 ? 6 : 0); text(x, 'GLASS JAW', 20, 27, { f: 'big', col: LAMP, shadow: '#0e2620' }); text(x, 'SUMS THAT HIT BACK', 184, 26, { align: 'right', col: DUST }); chalkLine(x, 17, 30, 166);
    slide += (at - slide) * Math.min(1, .3); if (Math.abs(at - slide) < .01) slide = at; const lo = Math.floor(slide), y0 = rowY(lo) + (rowY(Math.min(MENU.length - 1, lo + 1)) - rowY(lo)) * (slide - lo); // the marker slides to the line you pick
    rect(x, LAMP, 14, y0 - 1, 172, 24); rect(x, '#fff2b0', 14, y0 - 1, 172, 1); rect(x, '#b8902a', 14, y0 + 22, 172, 1); glove(x, 196 + Math.sin(t * 5) * 2, y0 + 11, '#e2374f');
    MENU.forEach((m, i) => {
      const y = rowY(i), on = i === at && Math.abs(slide - i) < .5, shut = i < 4 && !open(i), b = i < 4 && d.best[m.k], done = i < 4 && d.beaten[m.k], list = m.t && d[m.t], c1 = on ? C.ink : shut ? DUST : CHALK, c2 = on ? '#5a4410' : done ? YES : DUST;
      text(x, `${i + 1}`, 21, y + 10, { col: on ? '#5a4410' : LAMP }); text(x, m.name, 33, y + 10, { col: c1 }); if (done) text(x, 'BEATEN', 181, y + 10, { align: 'right', col: on ? '#0f5a35' : YES }); else if (shut) { rect(x, on ? '#5a4410' : DUST, 173, y + 4, 8, 6); rect(x, on ? '#5a4410' : DUST, 174.5, y + 1, 1, 3); rect(x, on ? '#5a4410' : DUST, 178.5, y + 1, 1, 3); rect(x, on ? '#5a4410' : DUST, 174.5, y + .5, 5, 1); }
      const sub = shut ? `BEAT ${who(J.ORDER[i - 1]).name} FIRST` : i < 4 ? (done ? (b?.p >= 1 ? `BEST K.O. ${clockText(b.t)}` : 'ON POINTS') : b ? `BEST: ${pct(b.p)} OF THE WAY` : J.OPPONENTS[m.k].twistName) : list.length ? `BEST ${Math.max(...list)} OF ${J.TESTS[m.t].count}` : m.t === 'full' ? '80 SUMS, 8 MINUTES' : '20 SUMS, 2 MINUTES';
      text(x, sub, 33, y + 19.5, { col: c2 }); btn(14, y - 1, 172, 24, () => (at === i ? choose(i) : ((at = i), sfx('move'))));
    });
    chalkLine(x, 18, 135, 164); const m = MENU[at], lines = wrap(m.t ? (m.t === 'full' ? 'The arithmetic test trading firms like, for practice. No punching.' : 'A quarter of the test, for when you have two minutes.') : open(at) ? J.OPPONENTS[m.k].rule : 'Still warming up.', 166);
    slate(x, 216, 10, 174, 22 + lines.length * 12); text(x, m.t ? m.name : `${m.name}: ${J.OPPONENTS[m.k].twistName}`, 223, 21, { col: LAMP }); lines.forEach((l, i) => text(x, l, 223, 34 + i * 12, { f: 'txt', col: CHALK }));
    keysLine(x, [['ENTER', 'GO'], ...(TOUCH.on ? [['UP DOWN', 'CHOOSE']] : [['W', ''], ['S', 'CHOOSE']]), ['Q', 'LEAVE']], 8, 200); btn(8, 200, 60, 18, confirm);
  }
  function keysLine(x, list, X, Y) { if (TOUCH.on) return void list.forEach(([k, s]) => TOUCH.chip(k, s)); const w = list.reduce((a, [k, s]) => a + width(k) + 7 + (s ? width(s) + 11 : 2), 8); dark(x, X, Y, w, 18); let p = X + 5; for (const [k, s] of list) { p += key(x, k, p, Y + 3) + (s ? 4 : 2); if (s) p += text(x, s, p, Y + 12, { col: PALE }) + 7; } }
  function how(x, t) {
    rect(x, 'rgba(12,8,24,.6)', 0, 0, 400, 225); slate(x, 50, 14, 300, 196, { head: 'HOW TO HIT SOMEBODY WITH A SUM' });
    wrap('A sum comes up. Type the answer, then Enter, before the glove lands. Faster hits harder. Wrong gets you hit.', 282).slice(0, 3).forEach((l, i) => text(x, l, 60, 40 + i * 12, { f: 'txt', col: CHALK }));
    [['jab', 'Quick. Plus and minus.'], ['hook', 'Swings wide. Times.'], ['upper', 'Drops low. Slow, but it hurts.'], ['feint', 'Wobbles. Expect a trap.']].forEach(([k, s], i) => { rect(x, '#0e2620', 59, 73 + i * 17, 60, 15); rect(x, KIND[k], 60, 74 + i * 17, 58, 13); rect(x, 'rgba(255,255,255,.25)', 60, 74 + i * 17, 58, 1); text(x, J.KINDS[k].name, 89, 84 + i * 17, { align: 'center', col: '#fff6e0' }); text(x, s, 125, 84 + i * 17, { f: 'txt', col: CHALK }); });
    [`${J.METER} right: a HAYMAKER sum, worth a knockdown.`, 'Knocked down? Three quick sums get you up.'].forEach((l, i) => text(x, l, 60, 153 + i * 12, { f: 'txt', col: CHALK }));
    flashTape(x, t, 'ENTER: GLOVES ON', 200, 184); btn(50, 14, 300, 196, confirm);
  }
  function vs(x, t) {
    const k = clamp(clock / .3), d = (1 - k * (2 - k)) * 260, rule = wrap(J.OPPONENTS[opp].rule, 330);
    rect(x, '#0c0913', -d, 8, 400, 38); rect(x, SLAB, -d, 11, 400, 32); rect(x, LAMP, -d, 9.5, 400, 1.5); rect(x, LAMP, -d, 43, 400, 1.5); for (let i = 0; i < 30; i++) for (let j = 0; j < 3; j++) { const z = Math.max(0, 5 - Math.abs(i - 14.5) * .42); if (82 + i * 8 < 370 - width(Them.name, 'big')) rect(x, Them.col, 82 + i * 8 + (j % 2) * 4 - d - z / 2, 18 + j * 9 - z / 2, z, z); } text(x, Me.name, 16 - d, 28, { f: 'big', col: '#fff6d8', out: '#160a24' }); text(x, Me.role, 16 - d, 39, { col: '#ffe9b0' }); text(x, Them.name, 384 + d, 28, { f: 'big', col: '#fff6d8', out: '#160a24', align: 'right' }); text(x, Them.role, 384 + d, 39, { col: '#ffe9b0', align: 'right' });
    slate(x, 26, 160, 348, 22 + rule.length * 12); text(x, J.OPPONENTS[opp].twistName, 200, 173, { align: 'center', col: '#ffcf4a' }); rule.forEach((l, i) => text(x, l, 200, 186 + i * 12, { f: 'txt', align: 'center', col: '#fff6e0' })); flashTape(x, t, 'ENTER: RING THE BELL', 200, 210); btn(24, 160, 352, 62, confirm); sayBox(x);
  }
  function over(x, t) {
    const r = end, X = end.won ? 184 : 8, mid = X + 104, w = 208, k = clamp(clock / .2), Y = 52 + (1 - k) * 30 | 0, h = 130; slate(x, X, Y, w, h, { head: r.won ? (r.by === 'ko' ? `K.O. IN ${clockText(r.t)}` : 'WIN ON POINTS') : r.by === 'points' ? 'LOST ON POINTS' : r.by === 'ko' ? 'COUNTED OUT' : 'STOPPED: DOWN THREE TIMES', headCol: r.won ? GOOD : BAD });
    text(x, r.won ? (opp === 'lemma' ? 'CHAMPION' : 'YOU WIN') : 'YOU LOSE', X + 10, Y + 32, { f: 'big', col: r.won ? YES : NO }); text(x, `+${r.xp} XP`, X + w - 10, Y + 30, { align: 'right', col: CHALK });
    text(x, `${r.right} of ${r.asked} right${r.secs ? `, ${secs(r.secs)} each` : ''}.`, X + 10, Y + 47, { f: 'txt', col: CHALK });
    text(x, r.record ? 'A new best run!' : r.old ? `Best run: ${pct(r.old.p)}. This one: ${pct(r.p)}.` : `First run: ${pct(r.p)} of the way.`, X + 10, Y + 59, { f: 'txt', col: r.record ? YES : DUST });
    costList(x, J.costly(g.log), X + 10, Y + 70, w - 20);
    flashTape(x, t, r.won && opp !== 'lemma' ? `ENTER: ${who(J.ORDER[r.i + 1]).name}` : 'ENTER: NEXT BELL', mid, 186); btn(mid - 90, 184, 180, 16, confirm); keysLine(x, r.won && opp !== 'lemma' ? [['R', 'REMATCH'], ['Q', 'THE CARD']] : [['Q', 'THE CARD']], mid - (r.won && opp !== 'lemma' ? 62 : 37), 203); sayBox(x, 222, r.won ? 14 : 0);
  }
  function draw(x, t) {
    hot.length = 0; if (mode === 'board') return board(x, t); if (mode === 'how') return how(x, t); if (mode === 'vs') return vs(x, t);
    if (mode === 'over') { over(x, t); return drawPops(x); }
    health(x, t); if (TOUCH.on && mode !== 'corner') { TOUCH.chip('0-9 - /'); TOUCH.chip('ENTER', 'HIT'); }
    if (mode === 'round') { text(x, `ROUND ${g.round}`, cx, 100, { f: 'big', scale: 2, align: 'center', col: GOLD, out: '#2a1030' }); text(x, g.round === 3 ? 'LAST ONE' : 'GLOVES UP', cx, 116, { align: 'center', col: '#fff4dc', out: '#2a1030' }); }
    if (mode === 'corner') cornerCard(x, t);
    if (mode === 'count' || mode === 'countThem') { const n = mode === 'count' ? Math.min(10, Math.floor(g.count.n) + 1) : card.n; text(x, String(n), mode === 'count' ? 200 : 120, 112, { f: 'big', scale: 4, align: 'center', col: mode === 'count' ? HOT : GOLD, out: '#2a1030' }); }
    if (['wind', 'sum', 'show', 'count'].includes(mode)) sumBox(x, t);
    if (mode !== 'count') sayBox(x); drawPops(x);
  }
  function cornerCard(x, t) {
    const all = g.last || [], ok = all.filter(l => l.right).length, up = g.dealt - g.taken, X = 82, w = 236, Y = 96; slate(x, X, Y, w, 112, { head: `BELL! ROUND ${g.round} IS NEXT` });
    text(x, `${ok} of ${all.length} right. ${up > 0 ? `Ahead by ${up}` : up < 0 ? `Behind by ${-up}` : 'Level'}.`, X + 8, Y + 25, { f: 'txt', col: up >= 0 ? YES : NO }); text(x, 'WATER: +12', X + w - 8, Y + 12, { align: 'right', col: YES });
    costList(x, J.costly(all), X + 8, Y + 39, w - 16); flashTape(x, t, 'ENTER: GO', 200, 206); btn(X, Y, w, 126, confirm);
  }
  /** The two sums that cost the most, each with the quick way to do it. */
  function costList(x, list, X, Y, w) {
    text(x, list.length ? list.some(l => !l.right) ? 'WHAT COST YOU MOST, AND THE QUICK WAY' : 'YOUR SLOWEST, AND THE QUICK WAY' : 'NOTHING COST YOU. NOT ONE.', X, Y, { col: LAMP });
    let y = Y + 12; for (const l of list) {
      const s = /what\?|squared/.test(l.q.text) ? `${l.q.text}  ${l.q.show}` : `${l.q.text} = ${l.q.show}`; text(x, s, X, y, { f: 'txt', col: CHALK }); text(x, l.right ? `${l.secs.toFixed(1)} S` : l.kind === 'hay' ? 'HAYMAKER' : `-${l.cost}`, X + w, y, { align: 'right', col: NO });
      for (const row of wrap(J.quickWay(l.q), w).slice(0, 2)) { y += 11; text(x, row, X, y, { f: 'txt', col: YES }); } y += 13;
    }
    return y;
  }
  /** Punch words sit on their own dark plate: the wall behind them is a blackboard full of sums. */
  function drawPops(x) { for (const p of pops) if (p.f === 'big') { const up = 12 * (1 - (1 - Math.min(1, p.t / p.life * 2)) ** 2), w = width(p.s, 'big') * (p.size || 1) + 14, h = 11 * (p.size || 1) + 8, X = clamp(p.x, 40, 360) - w / 2, Y = p.y - up - h + 5; if (p.t / p.life <= .8) { rect(x, '#0c0913', X + 1, Y, w - 2, h); rect(x, '#0c0913', X, Y + 1, w, h - 2); rect(x, Array.isArray(p.col) ? p.col[1] : p.col, X + 2, Y + h - 2, w - 4, 1); } } for (const p of pops) { const k = p.t / p.life; if (k > .8 && Math.sin(p.t * 60) > 0) continue; text(x, p.s, clamp(p.x, 40, 360), p.y - 12 * (1 - (1 - Math.min(1, k * 2)) ** 2), { f: p.f || 'cap', align: 'center', col: p.col, out: p.out || '#1a0f28', scale: p.size || (p.f === 'big' && p.t < .08 ? 2 : 1) }); } }

  if (args.fight && open(J.ORDER.indexOf(opp))) walkOn(); else audio.intensity(.25);
  return {
    scene: S.scene, camera: S.camera, bg: S.bg, grade: S.grade, hot, update, draw, confirm, press, back, leave() {},
    get mode() { return mode; }, get game() { return g; }, get stage() { return S; }, get used() { return used; }, get end() { return end; },
  };
}

// =====================================================================
// THE EIGHTY: plain on purpose
// =====================================================================
function eighty(ctx, args) {
  const size = args.size === 'short' ? 'short' : 'full', T = J.TESTS[size], { sfx, audio } = ctx, scene = new THREE.Scene(), camera = cam(30, [0, 0, 5], [0, 0, 0]), hot = [];
  let mode = 'intro', g = null, clock = 0, held = 0, page = 0, rep = null, past = null, paused = false, picked = null;
  audio.music(null, { fade: .6 });
  const btn = (x, y, w, h, act) => hot.push({ x, y, w, h, act });
  function start() { g = J.createTest(ctx.seed, size); mode = 'test'; sfx('bell', { vol: .5 }); clock = 0; }
  function choose(i) {
    if (mode !== 'test' || held > 0 || g.over) return; const q = g.q, was = g.pick(i); held = .12; picked = { i, t: 0 }; sfx(i === null ? 'paper' : 'select', { vol: .5 });
    if (was === 'wrong') missed(ctx, q, q.choices[i]); if (g.over) finish();
  }
  function finish() {
    rep = J.testReport(g); mode = 'report'; page = 0; clock = 0; sfx('bell3', { vol: .6 });
    past = mine(ctx)[size]; const best = Math.max(-99, ...past), list = [...past, rep.score].slice(-20); keep(ctx, { [size]: list }); rep.first = !past.length; rep.best = best; rep.record = past.length > 0 && rep.score > best; rep.list = list;
    ctx.record({ xp: rep.seen < T.count / 4 ? 0 : size === 'full' ? Math.min(120, 25 + Math.max(0, rep.score) * 1.3) : Math.min(40, 8 + Math.max(0, rep.score) * 1.6), skill: { mental: Math.max(0, rep.score) / T.count }, best: { [`jaw-${size}`]: rep.score }, say: rep.record ? `${T.name}: a new best of ${rep.score}.` : undefined });
  }
  function confirm() {
    if (mode === 'intro') { sfx('confirm'); return start(); } if (mode !== 'report' || clock < .5) return;
    sfx('confirm'); if (page < 1) { page += 1; clock = .3; } else ctx.go('jaw', { mode: 'eighty', size });
  }
  function press(code, repeat) {
    if (mode === 'report') { if (code === 'ArrowLeft' || code === 'ArrowRight') { page = code === 'ArrowRight' ? 1 : 0; sfx('paper'); return true; } return false; }
    if (mode !== 'test') return false; const n = digit(code), a = { KeyA: 0, KeyB: 1, KeyC: 2, KeyD: 3 }[code], i = n >= 1 && n <= 4 ? n - 1 : a;
    if (i !== undefined) { if (!repeat) choose(i); return true; } if (code === 'KeyS' || code === 'ArrowRight') { if (!repeat) choose(null); return true; } return n !== undefined;
  }
  function back() { if (mode === 'test') return false; sfx('back'); ctx.go('jaw', { at: size === 'full' ? 4 : 5 }); return true; }
  function update(dt) { paused = dt === 0; clock += dt; held = Math.max(0, held - dt); if (picked && (picked.t += dt) > .15) picked = null; if (mode === 'test' && g.update(dt) === 'over') finish(); }

  // ---------- drawing: one sheet of paper
  const INK = C.ink;
  function draw(x, t) { hot.length = 0; rect(x, '#d8cba6', 0, 0, 400, 225); rect(x, '#f7efd9', 12, 8, 376, 209); ({ intro, test, report: page ? kinds : summary })[mode](x, t); }
  function intro(x, t) {
    text(x, T.name, 28, 36, { f: 'big', col: INK }); const worth = 'A blind guess loses half a point on average. Rule out two of the four and a guess costs nothing. Rule out three and it is not a guess.';
    [`${T.count} sums in ${T.secs / 60} minutes. That is ${T.secs / T.count} seconds each.`, 'Four choices. Press 1, 2, 3 or 4. One key, no taking it back.', '+1 for right, -1 for wrong, 0 for a skip. S skips.', 'No pen, no calculator. Nothing is marked until the end.', '', ...wrap(worth, 340)].forEach((l, i) => text(x, phone(l), 28, 60 + i * 13, { f: 'txt', col: i > 4 ? GOOD : INK }));
    flashTape(x, t, 'ENTER: START THE CLOCK', 200, 182); btn(100, 176, 200, 22, confirm); if (!TOUCH.chip('Q', 'BACK')) text(x, 'Q: BACK', 28, 206, { col: SOFT }); btn(20, 194, 60, 18, back);
  }
  function test(x, t) {
    const q = g.q, X = 28, w = 344, k = g.at / T.count, due = (T.secs - g.left) / T.secs, gap = g.at + 1 - g.due;
    text(x, `${g.at + 1} OF ${T.count}`, X, 26, { col: INK }); text(x, clockText(g.left), 372, 28, { f: 'big', align: 'right', col: g.left < 30 ? BAD : INK });
    rect(x, '#d9cba4', X, 34, w, 6); rect(x, '#1f5a98', X, 34, Math.round(w * k), 6); rect(x, BAD, X + Math.min(w - 2, Math.round(w * due)), 31, 2, 12); // blue: how far you are. Red mark: where the clock is
    text(x, gap > 0 ? `${gap} AHEAD OF THE CLOCK` : gap < 0 ? `${-gap} BEHIND THE CLOCK` : 'ON TIME', X, 54, { col: gap >= 0 ? GOOD : BAD });
    if (paused) return text(x, 'Covered while paused.', 200, 110, { f: 'txt', align: 'center', col: SOFT });
    text(x, q.text, 200, 100, { f: 'big', scale: width(q.text, 'big') < 170 ? 2 : 1, align: 'center', col: INK });
    q.choices.forEach((c, i) => { const bx = X + i * 87, on = picked?.i === i; rect(x, INK, bx, 126, 83, 40); rect(x, on ? '#ffe08a' : '#fffaf0', bx + 1, 127, 81, 38); text(x, String(i + 1), bx + 5, 138, { col: SOFT }); text(x, c, bx + 43, 153, { f: 'big', align: 'center', col: INK }); btn(bx, 126, 83, 40, () => choose(i)); });
    if (TOUCH.on) { q.choices.forEach((c, i) => TOUCH.chip(String(i + 1), c)); TOUCH.chip('S', 'SKIP', 'left'); }
    else rect(x, '#d9cba4', 150, 178, 100, 18); if (!TOUCH.on) text(x, 'S: SKIP', 200, 190, { align: 'center', col: INK }); btn(150, 178, 100, 18, () => choose(null)); text(x, '+1 RIGHT   -1 WRONG   0 SKIP', 200, 209, { align: 'center', col: SOFT });
  }
  function summary(x, t) {
    const r = rep; text(x, T.name, 28, 26, { col: SOFT }); text(x, String(r.score), 28, 62, { f: 'big', scale: 2, col: r.score > 0 ? INK : BAD }); const sw = width(String(r.score), 'big') * 2; text(x, `OUT OF ${T.count}`, 34 + sw, 61, { col: SOFT }); if (r.record) text(x, 'A NEW BEST', 34 + sw, 49, { col: GOOD }); else if (!r.first) text(x, `BEST ${r.best}`, 34 + sw, 49, { col: SOFT });
    [[r.right, 'right', GOOD], [r.wrong, 'wrong', BAD], [r.skipped, 'skipped', SOFT], [r.unseen, 'not reached', SOFT]].forEach(([n, s, col], i) => { text(x, String(n), 50, 82 + i * 13, { f: 'txt', align: 'right', col }); text(x, s, 57, 82 + i * 13, { f: 'txt', col: INK }); });
    const reach = r.secsEach ? Math.floor(T.secs / r.secsEach) : 0, pace = !r.secsEach ? 'No sums answered.' : r.unseen ? `${secs(r.secsEach)} a sum. The clock allows ${secs(r.target)}. At that speed you see ${reach} of ${T.count}.` : `${secs(r.secsEach)} a sum, and the clock allows ${secs(r.target)}. You finished with ${clockText(T.secs - r.used)} to spare.`;
    text(x, 'PACE', 28, 142, { col: SOFT }); wrap(pace, 150).slice(0, 4).forEach((l, i) => text(x, l, 28, 154 + i * 12, { f: 'txt', col: INK })); chart(x, 200, 34, 172, 118, r.list);
    wrap(!(r.right + r.wrong) ? 'Nothing answered, so nothing to mark. Try the first five.' : r.accuracy < .85 && r.wrong > 2 ? 'Slow down a touch: each miss costs two.' : r.unseen > T.count * .15 ? 'Accurate. Now quicker: skip sooner.' : 'Good shape. Same again tomorrow.', 170).forEach((l, i) => text(x, l, 200, 167 + i * 12, { f: 'txt', col: GOOD }));
    TOUCH.chip('Q', 'BACK'); flashTape(x, t, 'ENTER: BY TYPE', 286, 190); btn(210, 186, 160, 22, confirm); 
  }
  /** Your last scores, oldest first. The dashed line is your best. */
  function chart(x, X, Y, w, h, list) {
    text(x, `YOUR LAST ${list.length > 1 ? list.length + ' SCORES' : 'SCORE'}`, X, Y, { col: SOFT }); const top = Y + 14, low = Math.min(0, ...list), high = Math.max(T.count / 4, ...list), y = v => Math.round(top + (h - (low < 0 ? 24 : 14)) * (high - v) / (high - low)), step = Math.min(24, Math.floor(w / list.length)), best = Math.max(...list);
    x.fillStyle = '#b9a98a'; for (let i = 0; i < w; i += 6) x.fillRect(X + i, y(best), 3, 1);
    list.forEach((v, i) => { const last = i === list.length - 1, bx = X + i * step, a = Math.min(y(v), y(0)), b = Math.max(1, Math.abs(y(v) - y(0))); rect(x, last ? '#1f5a98' : '#a9b8c8', bx, a, Math.max(3, step - 3), b); if (last || (v === best && step > 13)) text(x, String(v), bx + (step - 3) / 2, a - 3 + (v < 0 ? b + 11 : 0), { align: 'center', col: INK }); }); rect(x, INK, X, y(0), w, 1);
  }
  function kinds(x, t) {
    const r = rep; text(x, 'BY TYPE', 28, 26, { col: SOFT }); text(x, 'RIGHT', 196, 26, { align: 'right', col: SOFT }); text(x, 'SECONDS EACH', 372, 26, { align: 'right', col: SOFT }); const most = Math.max(r.target, ...r.kinds.map(k => k.secs || 0));
    r.kinds.forEach((k, i) => {
      const y = 38 + i * 13, slow = k.k === r.slowest?.k; if (slow) rect(x, '#ffe08a', 24, y - 9, 352, 12); text(x, J.GROUPS[k.k], 28, y, { col: INK }); text(x, k.tried ? `${k.right} OF ${k.tried}` : k.count ? 'ALL SKIPPED' : '-', 196, y, { align: 'right', col: !k.tried ? SOFT : k.accuracy < .7 ? BAD : INK });
      if (k.secs !== null) { rect(x, slow ? '#b86a00' : '#8aa4c0', 212, y - 6, Math.max(1, Math.round(126 * k.secs / most)), 6); text(x, k.secs.toFixed(1), 372, y, { align: 'right', col: INK }); }
    });
    rect(x, BAD, 212 + Math.round(126 * r.target / most), 30, 1, 102); text(x, `RED LINE: ${r.target} SECONDS`, 372, 141, { align: 'right', col: BAD });
    if (r.slowest) { text(x, `SLOWEST: ${J.GROUPS[r.slowest.k]}`, 28, 141, { col: SOFT }); const tip = wrap(r.tip, 344).slice(0, 2), Y = 154 + (tip.length - 1) * 11 + 13; tip.forEach((l, i) => text(x, l, 28, 154 + i * 11, { f: 'txt', col: GOOD })); text(x, `${r.example.text}${r.example.text.includes('?') ? ' : ' : ' = '}${r.example.show}`, 28, Y, { f: 'txt', col: INK }); r.steps.slice(0, 4).forEach((s, i) => text(x, s, 170, Y + i * 12, { f: 'txt', col: INK })); }
    flashTape(x, t, 'ENTER: AGAIN', 90, 202); btn(40, 198, 100, 18, confirm); if (!TOUCH.chip('Q', 'BACK')) text(x, 'Q: BACK', 372, 212, { align: 'right', col: SOFT }); TOUCH.chip('LEFT RIGHT', 'PAGE'); btn(320, 202, 60, 14, back);
  }
  return { keys: ['1 2 3 4: PICK AN ANSWER     S: SKIP'], scene, camera, bg: '#d8cba6', grade: { exposure: 1, vignette: 0, sat: 1, flash: 0 }, hot, update, draw, confirm, press, back, leave() {}, get mode() { return mode; }, get game() { return g; }, get report() { return rep; } };
}
