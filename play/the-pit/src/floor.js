// The trading floor: behind the boards, one row of screens never got switched off. Floor Jack, who shouted for a living, and Nano,
// who wrote the program that replaced him, run it together and agree on nothing. Three games: THE LADDER (an order book), THE TWINS
// (two linked prices) and SMILE WALL (option prices that break a rule). The maths is in floor-rules.js.
import { THREE, T, mat, box, cyl, ball, plane, limb, group, at, OL, bake, fitted, tex, point, pool, beam, specks, cam, torus, project, clamp, lerp, reseed, rnd, rr } from './kit.js';
import { make } from './cast.js';
import * as P from './props.js';
import { text, tape, ticket, rect, wrap, dark, width, key, bubble, C } from './hud.js';
import { dice } from './goals.js';
import { chip } from './vending.js';
import { TOUCH } from './touch.js';
import * as R from './floor-rules.js';

const GREEN = '#5affa0', RED = '#ff7a72', GOLD = '#ffd45a', BLUE = '#7fd4ff', DIM = '#b3a9cc', WHITE = '#fff7e2';
const WHO = { jack: { name: 'FLOOR JACK', col: '#5fd39a' }, nano: { name: 'NANO', col: '#35e0c0' } };
const GAMES = [
  { id: 'ladder', name: 'THE LADDER', sub: 'BUY LOW, SELL HIGH', levels: R.LADDERS },
  { id: 'twins', name: 'THE TWINS', sub: 'TWO PRICES, ONE FAMILY', levels: R.TWINS },
  { id: 'wall', name: 'SMILE WALL', sub: 'FIND THE WRONG PRICE', levels: R.WALLS },
];
const HELLO = [[['jack', 'You heard the screens humming? They never switched us off!'], ['nano', 'I switched you off in 2005. You kept turning up.']], [['nano', "He's been shouting at a printer."], ['jack', 'The printer started it.']], [['jack', 'BUY! SELL! Ahh. Still got it.'], ['nano', '*sigh*']], [['nano', 'My code trades in 300 nanoseconds.'], ['jack', "I've had sneezes slower than that. And better."]], [['jack', 'A phone! ANSWER THE PHONE!'], ['nano', "It's not plugged in, Jack."]]];
const CHAT = { // said over the ladder and the twins, to nobody in particular
  buy: ['BOUGHT!', "YOURS! I mean MINE!", 'You own it now, son!'], sell: ['SOLD!', 'Off it goes!', 'SOLD to the bloke in the vest!'], stale: ['Old price. Ouch.', 'Stale. I felt that.', '*sigh* Move your quotes.'], full: ["That's five. No more.", 'Limit. Turn round.'],
  idle: [['jack', 'Paper everywhere. Lovely.'], ['nano', '*sigh*'], ['jack', "Louder! They can't hear you!"], ['nano', "They're computers, Jack."], ['jack', 'My knees say UP.'], ['nano', 'His knees are long. Ignore them.'], ['jack', 'Who moved my sandwich?'], ['nano', '2005 moved it.'], ['jack', 'In my day this was forty men and a bell!'], ['nano', 'Now it is me and a fan.']],
};
const nth = n => n + (n === 1 ? 'ST' : n === 2 ? 'ND' : n === 3 ? 'RD' : 'TH');
const f1 = v => (Math.abs(v) < .05 ? '0' : Math.abs(v % 1) < .05 ? String(Math.round(v)) : v.toFixed(1)), sg = v => (v > .049 ? '+' : '') + f1(v), money = v => (v > .049 ? GREEN : v < -.049 ? RED : WHITE);

// ---------- the room
function live(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return { x: c.getContext('2d'), t, w, h }; }
function room() {
  reseed(2005); const g = new THREE.Group(), wall = mat('#fff', { map: T.brick('#33405a', '#3c4a68', '#1c2438') }), wood = '#6a4632', met = '#454a60';
  g.add(plane(34, 34, mat('#fff', { map: T.planks(['#3e4458', '#464d64', '#383d50'], '#20242f') }), 0, 0, -11, [-Math.PI / 2, 0, 0]), box(34, 9, .3, '#101a24', 0, 4.5, -27));
  // the dead part of the hall: rows of desks and blind screens going back into the fog, columns, and one EXIT sign that still works
  for (let r = 0; r < 5; r++) for (let i = -4; i <= 4; i++) { const x = i * 2.6 + (r % 2) * .8, z = -6 - r * 3.4; g.add(box(2.1, .1, .9, mat('#5a5a60', { glow: .35 }), x, .82, z), box(.1, .8, .8, '#2a3040', x - .9, .4, z), box(.1, .8, .8, '#2a3040', x + .9, .4, z), box(.75, .55, .45, mat('#4a5a68', { glow: .35 }), x - .4, 1.18, z, [0, (i * 3 + r) % 5 * .1 - .2, 0]), box(.75, .55, .45, mat('#4a5a68', { glow: .35 }), x + .45, 1.18, z), ...((i * 5 + r * 3 + 40) % 7 < 2 ? [box(.55, .36, .03, mat((i + r) % 2 ? '#5affa0' : '#ff5a4a', { glow: 1 }), x + .45, 1.2, z + .24)] : [])); if ((i * 7 + r * 5) % 4 === 0) g.add(box(.5, .08, .5, '#5a4038', x, 1.0, z + .9), box(.5, .6, .08, '#5a4038', x, 1.3, z + 1.15)); }
  for (const x of [-7.2, 7.2]) for (let r = 0; r < 4; r++) g.add(box(.9, 9, .9, mat('#3a5060', { glow: .3 }), x, 4.5, -5 - r * 5), box(1.2, .3, 1.2, '#4a5a70', x, .15, -5 - r * 5)); for (let r = 0; r < 4; r++) g.add(box(26, .3, .4, '#1c2638', 0, 5.6, -5 - r * 5));
  g.add(box(1.5, .5, .1, mat('#ff4a4a', { glow: 2 }), 4.6, 3.1, -16), box(1.1, .1, .1, mat('#ff4a4a', { glow: 1.4 }), -5.5, .1, -12));
  // the opening bell, brass, the size of a man
  g.add(OL(group(box(.14, 3, .14, '#6a4632', 3.55, 1.5, -1.9), box(.14, 3, .14, '#6a4632', 5.25, 1.5, -1.9), box(2, .18, .2, '#6a4632', 4.4, 3, -1.9), cyl(.22, .42, .55, 12, '#e0a030', 4.4, 2.5, -1.9), cyl(.42, .66, .4, 12, '#e0a030', 4.4, 2.05, -1.9), torus(.66, .05, '#ffd060', 4.4, 1.86, -1.9, [Math.PI / 2, 0, 0], 14), ball(.13, '#7a4a20', 4.4, 1.76, -1.9), limb([4.4, 1.7, -1.9], [4.4, 1.0, -1.9], .03, .03, '#d8324a', 5)), true));
  for (const x of [-3, 3]) g.add(limb([x, 4.5, -4], [x, 6, -4], .03, .03, '#17131f', 4));
  g.add(box(.3, 6, 6, wall, -6.4, 3, 2.4), box(.3, 6, 6, wall, 6.4, 3, 2.4), limb([-6.3, 4.8, -3.4], [6.3, 4.9, -3.4], .12, .12, '#5a6078', 7));
  for (const x of [-4.8, -2.4, 0, 2.4, 4.8]) { g.add(at(P.desk(2.2, wood, met, .95), x, 0, -2.6)); } // the last row of desks
  for (const [x, c, ry] of [[-5.3, '#5affb0', .3], [-4.4, '#ffb627', -.1], [2.4, '#7fd4ff', .1], [3.1, '#ff5a4a', -.2]]) g.add(at(P.crt(c), x, .87, -2.7, ry));
  for (const x of [-3.0]) g.add(OL(group(box(.5, .5, .5, '#c9ccd8', x, 1.12, -2.7), box(.4, .05, .3, '#8f94a8', x, 1.39, -2.7)), true)); // the printer that started it
  g.add(at(P.crate('#7a5638', .75), -5.6, 0, -.7, .3), at(P.crate('#8a6040', .6), -5.5, .75, -.75, -.1), at(P.crate('#7a5638', .8), 5.6, 0, -.5, -.2), P.papers(150, -5.8, 5.8, -3.6, 3.6));
  return bake(g);
}

export function createFloor(ctx) {
  const { save, sfx } = ctx, rand = dice('floor ' + ctx.seed), hot = [], mem = () => save.data.rooms?.floor || {};
  const keep = more => save.put({ rooms: { ...save.data.rooms, floor: { ...mem(), ...more } } }), my = id => ({ lv: 1, best: [], ...mem()[id] }), put = (id, more) => keep({ [id]: { ...my(id), ...more } });
  const scene = new THREE.Scene(), camera = cam(34, [0, 3.3, 7.7], [0, 1.72, -1.2]), home = camera.position.clone();
  scene.fog = new THREE.Fog('#12303a', 9, 30);
  scene.add(room(), new THREE.HemisphereLight('#8fb0c8', '#34383c', 1.75), point('#5affa0', 30, 0, 2.4, -1), point('#ffd09a', 24, -3, 3.6, 2.8), point('#ff8a6a', 24, 5.4, 3.2, 2.4), beam([0, 5.6, -1.6], [0, 0, -1.6], .3, 3, '#8affc8', .1), pool(0, .03, -.6, 3.4, '#5affa0', .24), specks(50, [-4, 4, .5, 4, -2, 3], ['#ffe9b0', '#c9ccd8'], .025, .5));
  // live things: a big board, two screens, telephones that will not stop, and paper in the draught
  const wide = live(150, 26), big = plane(6.6, 1.15, fitted(wide.t, 1.25), 0, 3.95, -3.95), crts = [-1.25, 0, 1.25].map(x => { const s = live(40, 28), m = plane(.86, .6, fitted(s.t, 1.4), x, 1.42, -2.28); scene.add(m, at(bake(OL(group(box(1.02, .78, .5, '#2a2f44', 0, 0, 0), box(.5, .16, .4, '#2a2f44', 0, -.45, 0)), true)), x, 1.42, -2.56)); return s; });
  scene.add(big, box(6.9, 1.4, .1, '#141828', 0, 3.95, -4.03));
  const phones = [[-2.1, '#d8324a'], [2.0, '#ffb627']].map(([x, c]) => { const p = at(P.phone(c), x, .87, -2.35), bulb = ball(.05, mat('#ff4a5a', { glow: 2.4 }), x + .1, 1.02, -2.2, 1, 6, 5); scene.add(p, bulb); return { p, bulb, on: 0, x }; });
  const sheets = Array.from({ length: 16 }, (_, i) => { const m = plane(.2, .27, mat(['#efe4c8', '#d9cba6', '#f2b8b0', '#bcd9e8'][i % 4], { side: 2 }), 0, 0, 0); m.castShadow = false; scene.add(m); return { m, a: rnd() * 7, r: rr(1, 4.6), h: rr(.2, 3.4), v: rr(.12, .4), w: rr(1, 3) }; });
  const cast = { jack: make('jack', { pose: 'hips' }), nano: make('nano', { pose: 'fold' }) }; cast.jack.root.position.set(-2.95, 0, .9); cast.jack.root.rotation.y = .45; cast.nano.root.position.set(2.95, 0, .9); cast.nano.root.rotation.y = -.45; scene.add(cast.jack.root, cast.nano.root);

  // ===== talk. Two short bubbles, one each. In a lesson the coach's words sit in a strip at the bottom and wait for you.
  const lines = { jack: null, nano: null }; let mood = {}, coachAt = 0, quiet = 0;
  function say(who, s, hold = 1.6) { lines[who] = { s, n: 0, rows: wrap(s, state === 'end' ? 56 : 82), left: hold }; quiet = 0; }
  const act = (who, pose, secs = .9, back) => { cast[who].pose(pose); mood[who] = { t: secs, back: back || (who === 'jack' ? 'hips' : 'fold') }; };
  const hush = () => { lines.jack = lines.nano = null; };
  let state = 'home', age = 0, pick = 0, lv = my('ladder').lv, shake = 0, flash = 0, banter = HELLO[(mem().visits || 0) % HELLO.length], result = null, seedNo = 0, slow = 0;
  const set = s => { state = s; age = 0; }, first = !mem().visits; keep({ visits: (mem().visits || 0) + 1 });
  const fresh = () => Math.floor(rand() * 1e9) + ++seedNo, game = () => GAMES[pick].id;
  say(...banter[0], 2.6); let second = 1.8;

  // ===== the end of any game: pay it, save it, open the next level
  function finish(id, mark, score, r) {
    const was = my(id), old = was.best[lv - 1], best = [...was.best]; best[lv - 1] = Math.max(old ?? -999, Math.round(score * 10) / 10); const up = mark >= .6 && lv === was.lv && lv < 5;
    put(id, { best, lv: up ? lv + 1 : was.lv, plays: (was.plays || 0) + 1, taught: 1 }); const best1 = mark >= .75;
    ctx.record({ xp: r.idle ? 0 : Math.round(25 + mark * 80 + lv * 3), // nothing for sitting and watching
      won: mark >= .6, skill: id === 'ladder' ? { market: mark } : id === 'twins' ? { stats: mark, bets: mark } : { options: mark }, best: { [GAMES.find(q => q.id === id).name.toLowerCase()]: best[lv - 1] } });
    result = { id, mark, score, up, record: old != null && best[lv - 1] > old, ...r }; set('end'); hush(); sfx('bell3'); ctx.audio.intensity?.(0); act('jack', best1 ? 'cheer' : 'shrug', 2.5); act('nano', best1 ? 'fist' : 'fold', 2.5);
    say('jack', best1 ? 'THAT is a trader!' : mark >= .6 ? 'Not bad, kid!' : 'Ouch. Go again!', 3); say('nano', best1 ? 'Fine. More than fine.' : mark >= .6 ? 'Will do.' : 'Read the tip.', 3);
  }

  // ===== 1. THE LADDER
  let g = null, clock = 0, half = false, off = 0, view = 100, pops = [], les = null, script = [], lastTape = null, warned = 0;
  function startLadder() { g = R.ladder(fresh(), lv); clock = 0; half = false; off = 0; view = g.mid; pops = []; lastTape = null; script = []; if (!my('ladder').taught) { lesson(LADDER_LESSON()); g.qb = 4; g.qa = 3; off = 2; } else { les = null; lv === 5 ? say('nano', 'The leader moves first. We follow three beats later.', 3) : say('jack', lv === 4 ? "I'll shout when there's news!" : lv === 3 ? 'Thin tonight! Wide and jumpy!' : 'And... OPEN!', 2); sfx('bell'); } set('ladder'); }
  function filled(f, by) {
    const mine = f.how !== 'take', stale = f.how === 'stale'; pops.push({ s: `${f.side > 0 ? 'BOUGHT' : 'SOLD'} ${f.price}`, p: f.price, side: f.side, a: 0, col: stale ? RED : mine ? GREEN : GOLD }); if (stale) { shake = .18; sfx('hurt', { vol: .6 }); act('nano', 'fold'); cast.nano.face('worry', 1.2); if (rand() < .7) say('nano', pickOne(CHAT.stale)); }
    else { sfx(mine ? 'coin' : 'stamp', { vol: .7 }); act('jack', f.side > 0 ? 'fist' : 'wave', .6); if (rand() < .3 && !les) say('jack', pickOne(CHAT[f.side > 0 ? 'buy' : 'sell']), .9); }
  }
  const pickOne = a => a[Math.floor(rand() * a.length)];
  const took = q => { if (q?.fill) { filled(q.fill); return true; } if (q?.why) { sfx('whiff'); if (q.why === 'full') say('nano', pickOne(CHAT.full)); if (q.why === 'self') say('nano', "You can't trade with yourself."); } return !!q?.order; };
  function post(side) { const p = g.mid + off, k = side > 0 ? 'bid' : 'ask'; if (g[k]?.price === p) { g.cancel(side); sfx('back', { vol: .5 }); return false; } const ok = took(g.post(side, p)); if (ok) sfx('select', { vol: .6 }); return ok; }
  function both() { const b = g.best; for (const [s, p, k] of [[1, b.bid, 'bid'], [-1, b.ask, 'ask']]) if (g[k]?.price !== p) { g.cancel(s); } for (const [s, p, k] of [[1, b.bid, 'bid'], [-1, b.ask, 'ask']]) if (!g[k]) g.post(s, p); sfx('select', { vol: .7 }); }
  const pull = () => { g.cancel(1); g.cancel(-1); sfx('back', { vol: .6 }); };
  function hitNow(q) { if (!q) return; lastTape = { ...q, a: 0 }; if (q.fill) filled(q.fill, q); else sfx('tick', { vol: .35, pitch: q.side > 0 ? 1.2 : .8 }); }
  function moved(m) { if (!m) return; m.fills?.forEach(q => filled(q)); if (m.step) sfx('move', { vol: Math.abs(m.step) > 1 ? .5 : .25, pitch: m.step > 0 ? 1.3 : .75 }); if (Math.abs(m.step) > 3) shake = .15; if (m.news === 'soon') { say('jack', 'NEWS COMING! PULL YOUR ORDERS!', 2.4); act('jack', 'cheer', 1.6); sfx('crowdOoh', { vol: .6 }); } if (m.news === 'now') { say('jack', m.step > 0 ? 'GOOD NEWS! UP SHE GOES!' : 'BAD NEWS! LOOK OUT BELOW!', 1.8); sfx('ko', { vol: .5 }); } }
  function endLadder() {
    const s = R.split(g), mark = R.ladderMark(g); if (s.stale > 2) ctx.miss?.({ skill: 'market', q: 'Your ask is at 102. The middle jumps from 100 to 104. What happens?', yours: `Left ${s.stale} old orders up`, right: 'You sell at 102, worth 104', why: 'An old order is a gift to whoever sees the move first. When the middle moves, move your orders with it.' });
    finish('ladder', mark, g.pnl, { rows: [['SPREAD', s.spread, 'WAITING EARNS IT, TAKING PAYS IT'], ['PICKED OFF', s.picked, 'THE MOVE STRAIGHT AFTER'], ['HOLDING', s.holding, 'LATER MOVES. MOSTLY LUCK']], tip: R.ladderTip(g), idle: !g.fills.length, path: g.mids, fills: g.fills, head: `${g.fills.length} TRADES, MOST HELD ${g.peak}` });
  }

  // ===== 2. THE TWINS
  let tw = null, pair = 0, done = [], bench = [], seeds = [];
  function startTwins() { pair = 0; done = []; bench = []; script = []; if (!my('twins').taught) { let s = 1; for (; s < 9999; s++) { const q = R.twins(s, 1), z = q.z; if (z < 1.9 || z > 2.5) continue; let ok = false; for (let i = 0; i < 14 && !ok; i++) { q.step(); ok = q.z < .25 && q.z > -.6; } if (ok) break; } tw = R.twins(s, 1); lesson(TWINS_LESSON()); set('twins'); return; } les = null; nextPair(); }
  function nextPair() { const s = fresh(); tw = R.twins(s, lv); bench.push(R.twinBench({ seed: s, level: lv })); clock = 0; hush(); if (tw.o.betas.length > 1) { set('hedge'); sfx('paper'); } else { tw.h = 1; openPair(); } }
  function openPair() { set('twins'); clock = -.6; sfx('bell'); say(pair ? 'nano' : 'jack', pair ? 'Second pair. Same rules.' : 'Twins! One goes, the other follows!', 1.8); }
  function hedge(k) { const h = tw.hedges()[k]; if (state !== 'hedge' || h == null) return; tw.h = h; sfx('stamp'); if (h !== tw.beta) ctx.miss?.({ skill: 'stats', q: `When A moves 10, B moves ${tw.beta * 10}. You sell 1 B. How many A do you buy?`, yours: String(h), right: String(tw.beta), why: `B moves ${tw.beta} for every 1 in A, so ${tw.beta} A cancels 1 B. What is left is only the gap.` }); openPair(); }
  function gap(dir) { const q = tw.trade(dir); if (!q) { sfx('whiff', { vol: .5 }); if (dir) say('nano', 'Three units is the limit.'); return false; } sfx(dir ? 'stamp' : 'coin'); act(dir < 0 ? 'jack' : 'nano', 'fist', .6); if (!dir) say('jack', tw.pnl > 0 ? 'Banked!' : 'Out. Good. Next!', 1); else if (Math.abs(tw.z) > R.STOP_Z && !les) say('nano', "That's further than it ever goes.", 1.6); return true; }
  function endPair() {
    if (tw.u) tw.trade(0); if (tw.breakAt < R.TWIN_DAYS) { const last = tw.trades.at(-1); tw.note = `PAIR ${pair + 1} SPLIT UP ON DAY ${tw.breakAt}${tw.late > 3 && last ? `. YOU LEFT ${tw.late} DAYS LATE` : ''}`; } done.push(tw); if (++pair < 2) return nextPair();
    const sum = k => done.reduce((a, q) => a + q[k], 0), mark = R.twinMark(done, bench), tr = done.flatMap(q => q.trades), good = tr.filter(t => t.worth > 0).length, late = Math.max(...done.map(q => q.late));
    if (late > 4) ctx.miss?.({ skill: 'stats', q: 'A gap that never passes 3 swings is at 4. You bet that it closes. Now what?', yours: `Held it ${late} days`, right: 'Close it', why: 'Four swings almost never happens by chance. The likely story is that the link broke, and a broken gap has no reason to come home.' });
    const wrongH = done.some(q => q.h !== q.beta && q.trades.length);
    finish('twins', mark, sum('pnl'), { rows: [['EDGE', sum('edge'), 'EARNED ON AVERAGE'], ['COSTS', -sum('costs'), 'GETTING IN AND OUT'], ...(wrongH ? [['WRONG HEDGE', sum('hedge'), 'A BLIND BET ON A']] : []), ['LUCK', sum('luck'), 'THE REST. IT FADES']], tip: R.twinTip(done, mark), idle: !tr.length, head: tr.length ? `${good} OF ${tr.length} TRADES HAD AN EDGE AT THE START` : 'NO TRADES', notes: done.map(q => q.note).filter(Boolean) });
  }

  // ===== 3. SMILE WALL
  let w = null, round = 0, col = 0, tries = 0, got = [], run = 0, choice = -1, spent = 0, newRule = false, bad = [];
  function startWall() { les = null; run = fresh(); round = 0; got = []; nextWall(); }
  function nextWall() { w = R.wall(run, lv, round); col = Math.floor(w.K.length / 2); tries = 0; choice = -1; bad = []; spent = 0; newRule = !my('wall').met?.[w.kind]; hush(); if (newRule) { set('rule'); sfx('paper'); } else { set('find'); sfx('move'); } }
  const limit = () => (newRule ? Infinity : w.secs);
  function lost(why) { got.push({ find: 0, trade: 0 }); missWall(why); choice = -2; set('shown'); sfx('hurt'); cast.jack.face('worry', 1.5); }
  function missWall(yours) { const i = w.cols[0], q = w.kind === 'parity' ? `Share ${w.S}. Strike ${w.K[i]}: call ${w.C[i]}, put ${w.P[i]}. Is that fair?` : w.kind === 'time' ? `Strike ${w.K[i]}: sooner call ${w.C[i]}, later call ${w.C2[i]}. Is that fair?` : `Calls at ${w.cols.map(c => w.K[c]).join(', ')} cost ${w.cols.map(c => w.C[c]).join(', ')}. What is the free trade?`; ctx.miss?.({ skill: 'options', q, yours, right: R.say(w, w.trades[w.right].legs).join(', ').toLowerCase().slice(0, 60), why: w.why.slice(0, 160) }); }
  function find(c) { if (state !== 'find' || bad.includes(c)) return; if (w.ok.includes(c)) { if (c !== w.col) say('nano', `That pair, yes. The ${w.K[w.col]} is the liar.`, 2.2); col = w.col; sfx('combo'); set('trade'); act('nano', 'point', .8); return; } col = c; tries++; bad.push(c); shake = .15; sfx('whiff'); if (tries > 1) lost(`Picked ${w.K[c]}`); else say('jack', 'Not that one! One more look!', 1.6); }
  function deal(k) { if (state !== 'trade') return; choice = k; const ok = k === w.right; got.push({ find: tries ? .5 : 1, trade: ok ? 1 : 0, fast: ok && !newRule && spent < w.secs / 2 }); if (ok) { sfx('coin'); flash = .08; act('jack', 'cheer', 1); say('jack', 'FREE MONEY!', 1.4); } else { sfx('hurt'); shake = .2; missWall(R.say(w, w.trades[k].legs).join(', ').toLowerCase()); say('nano', '*sigh*', 1.4); } set('shown'); }
  const wallMark = () => clamp(got.reduce((a, q) => a + q.find * .4 + q.trade * .5 + (q.fast || 0) * .1, 0) / R.WALL_ROUNDS);
  function onWall() { put('wall', { met: { ...my('wall').met, [w.kind]: 1 } }); if (++round < R.WALL_ROUNDS) return nextWall(); const n = got.filter(q => q.find === 1).length, t = got.filter(q => q.trade).length, f = got.filter(q => q.fast).length; const tip = t < n - 1 ? 'You see the crack but pick the wrong trade. Ask one question: which ticket is too cheap? Buy that one, sell the dear one next to it.' : n < 6 ? 'Read along the row once and say the falls out loud: 6, 4, 9, 2. They must shrink. The odd one out sits next to the bad brick.' : f < 4 ? 'You are right, so now be quick. Check the falls between calls first. Only then call minus put, then the later row.' : 'That is a proper eye. Go up a level, or do it with the falls in your head.'; finish('wall', wallMark(), t, { rows: [['FOUND FIRST TIME', n, `OF ${R.WALL_ROUNDS} BAD PRICES`], ['PROFIT LOCKED', t, `OF ${R.WALL_ROUNDS} TRADES`], ['QUICK ONES', f, 'IN UNDER HALF THE TIME']], tip, head: t > 5 ? 'THE WALL IS MENDED' : t > 2 ? 'THE WALL STILL LEANS' : 'MIND THE FALLING BRICKS', plain: true }); }

  // ===== lessons: a list of { who, say, want, go }. want: what the player must do. go: what happens then.
  function lesson(steps) { les = { steps, i: 0 }; coachAt = 0; hush(); }
  const step = () => les?.steps[les.i], busy = () => script.length > 0;
  function did(what) { if (!les || busy() || step().want !== what) return; const s = step(); s.go?.(); const on = () => { les.i++; coachAt = 0; if (!les.steps[les.i]) { les = null; put(game(), { taught: 1 }); START[pick](); } else sfx('select', { vol: .4 }); }; if (script.length) script.push([.5, on]); else on(); }
  const LADDER_LESSON = () => [
    { who: 'jack', say: 'This is an ORDER BOOK. Green: what buyers will pay, and how many they want. Red: what sellers ask. The hole in the middle is the SPREAD.', want: 'enter' },
    { who: 'nano', say: 'In a hurry? You TAKE. Press 2 to buy now, at the best red price.', want: 'take', only: 'Digit2' },
    { who: 'nano', say: 'You paid 102, and the middle is 100. Hurrying cost you 2. So wait instead: MAKE. The marker is on 102. Press D to sell there.', want: 'ask', only: 'KeyD' },
    { who: 'jack', say: "You're in the QUEUE. First come, first served, three ahead of you. ENTER, and watch the buyers turn up.", want: 'enter', go: () => { script = [[.6, () => hitNow(g.hit(1, 2))], [1, () => hitNow(g.hit(1, 3))]]; } },
    { who: 'jack', say: 'SOLD at 102! That time somebody else was in the hurry. ENTER puts you on both sides at once.', want: 'enter', go: () => { both(); script = [[.8, () => hitNow(g.hit(1, 9))], [1, () => hitNow(g.hit(-1, 9))]]; } },
    { who: 'jack', say: "Sold at 102, bought at 98. That's 4, and you never guessed where the price was going. That's the whole job!", want: 'enter', go: () => { g.qb = 9; g.qa = 1; g.cancel(1); g.post(-1, 102); } },
    { who: 'nano', say: 'Except when it moves. 9 buyers, 1 seller: it tends to go UP from here. Your 102 will soon be too cheap. Press X to pull it.', want: 'pull', only: 'KeyX', go: () => { script = [[.7, () => { g.pend = [4]; moved(g.move()); g.qa = 4; }]]; } },
    { who: 'nano', say: "104. Leave the old order up and someone who KNEW takes it. That's being PICKED OFF. Two minutes on the clock. ENTER to open.", want: 'enter' },
  ];
  const TWINS_LESSON = () => [
    { who: 'jack', say: 'Two prices, same family. Below them is the GAP, measured in its own usual swings. That number is called z. At 0 all is normal.', want: 'enter' },
    { who: 'nano', say: 'z is about 2. It is rarely that wide, and something pulls it home. Press S to SELL THE GAP: sell B, buy A.', want: 'sell', only: 'KeyS', go: () => { let n = 0; const day = () => { tw.step(); sfx('tick', { vol: .3 }); if (tw.z > .25 && n++ < 20) script.push([.22, day]); }; script = [[.4, day]]; } },
    { who: 'nano', say: 'Home. Press ENTER to close the trade and keep the money.', want: 'enter', go: () => gap(0) },
    { who: 'jack', say: 'Both prices can go anywhere they like. You only bet on the gap! W does the same from below: BUY it when it is low.', want: 'enter' },
    { who: 'nano', say: 'Sometimes a family falls out for good. Past the red line at 3.5, stop hoping and get out. You are marked on your bets, not your luck.', want: 'enter' },
  ];
  const START = [startLadder, startTwins, startWall];
  const begin = () => { hush(); lv = clamp(lv, 1, my(game()).lv); START[pick](); }, goHome = () => { hush(); les = null; script = []; set('home'); sfx('back'); ctx.audio.intensity?.(0); say(...pickOne(CHAT.idle)); };

  // ===== keys
  const scr = {
    scene, camera, bg: '#12303a', grade: { exposure: 1.05, vignette: .45, sat: 1.05, bloom: .9 }, hot,
    confirm() {
      if (state === 'home') return begin(); if (state === 'end') { if (age > 1.2) begin(); return; } // nobody restarts by mashing ENTER at the bell
      if (les) { if (age > .2) did('enter'); return; } if (state === 'ladder') return both(); if (state === 'twins') { if (tw.u) gap(0); return; }
      if (state === 'rule') { sfx('select'); return set('find'); } if (state === 'find') return find(col); if (state === 'shown' && age > .4) onWall();
    },
    press(c, again) {
      const n = c.match(/^(?:Digit|Numpad)(\d)$/)?.[1], up = c === 'ArrowUp' || c === 'KeyW', down = c === 'ArrowDown' || c === 'KeyS', left = c === 'ArrowLeft' || c === 'KeyA', right = c === 'ArrowRight' || c === 'KeyD';
      if (state === 'home') { if (again) return false; const max = my(game()).lv; if (up || down) { pick = (pick + (down ? 1 : 2)) % 3; lv = my(game()).lv; sfx('move'); return true; } if (left || right) { const to = clamp(lv + (right ? 1 : -1), 1, max); sfx(to === lv ? 'whiff' : 'move', { vol: .6 }); lv = to; return true; } if (n > 0 && n < 4) { pick = n - 1; lv = my(game()).lv; begin(); return true; } return false; }
      if (state === 'end') { if (c === 'KeyB') { goHome(); return true; } if (c === 'KeyN' && lv < my(result.id).lv && age > .3) { lv++; begin(); return true; } return false; }
      if (les) { if (again || busy()) return true; const s = step(); if (!s.only) return false; if (s.only !== c && !(s.only === 'KeyD' && right) && !(s.only === 'KeyS' && down) && !(s.only === 'Digit2' && n === '2')) return false; if (s.want === 'take') took(g.take(1)); if (s.want === 'ask') { off = 102 - g.mid; post(-1); } if (s.want === 'pull') pull(); if (s.want === 'sell') gap(-1); did(s.want); return true; }
      if (state === 'ladder') { if (up || down) { off = clamp(off + (up ? 1 : -1), -5, 5); sfx('tick', { vol: .3 }); return true; } if (again) return false; if (left) { post(1); return true; } if (right) { post(-1); return true; } if (c === 'KeyX') { pull(); return true; } if (n === '1') { took(g.take(-1)); return true; } if (n === '2') { took(g.take(1)); return true; } return false; }
      if (again && state !== 'find') return false;
      if (state === 'hedge' && n > 0 && n < 4) { hedge(n - 1); return true; } if (state === 'twins') { if (down) { gap(-1); return true; } if (up) { gap(1); return true; } return false; }
      if (state === 'find') { if (left || right) { col = clamp(col + (right ? 1 : -1), 0, w.K.length - 1); sfx('tick', { vol: .4 }); return true; } if (n > 0 && n <= w.K.length && !again) { find(n - 1); return true; } } if (state === 'trade' && n > 0 && n < 4) { deal(n - 1); return true; } return false;
    },
    back() { if (state === 'home') return false; goHome(); return true; }, leave() { ctx.audio.intensity?.(0); },
    update(dt, t, beat) {
      const b = (beat?.beat || 0) + (beat?.phase || 0); age += dt; coachAt += dt * 46; quiet += dt; for (const k of ['jack', 'nano']) { const l = lines[k]; let typing = false; if (l) { const was = l.n; l.n = Math.min(l.s.length, l.n + dt * 38); typing = l.n < l.s.length; if (typing || was < l.n) ctx.audio.speak?.(k, l.s, Math.floor(was), Math.floor(l.n), { vol: .6 }); if (!typing && (l.left -= dt) < 0) lines[k] = null; } if (les && step()?.who === k && coachAt < step().say.length) { typing = true; ctx.audio.speak?.(k, step().say, Math.floor(coachAt - dt * 46), Math.floor(coachAt), { vol: .6 }); } cast[k].talking = typing; if (mood[k] && (mood[k].t -= dt) < 0) { cast[k].pose(mood[k].back); mood[k] = null; } cast[k].nodBeat = .7; cast[k].update(dt, t, b); }
      shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt * .5); scr.grade.flash = flash; camera.position.set(home.x + Math.sin(t * .3) * .06 + (shake ? rr(-.35, .35) * shake : 0), home.y + (shake ? rr(-.35, .35) * shake : 0), home.z);
      for (const s of sheets) { const a = s.a + t * s.v; s.m.position.set(Math.cos(a) * s.r * 1.25, s.h + Math.sin(t * s.w * .5 + s.a) * .5, -1 + Math.sin(a) * s.r * .55); s.m.rotation.set(t * s.w * .7, a * 2, t * s.w * .4); }
      for (const p of phones) { p.bulb.visible = p.on > 0 && Math.sin(t * 22) > 0; p.p.rotation.z = p.on > 0 ? Math.sin(t * 60) * .05 : 0; p.on -= dt; } slow -= dt; if (slow < 0) { slow = .12; screens(t); } if (!dt) return;
      if (rnd() < dt / 14 && phones[0].on < 0 && phones[1].on < 0) { phones[rnd() < .5 ? 0 : 1].on = 1.4; sfx('bell', { vol: .1, pitch: 1.9 }); }
      if (second > 0 && (second -= dt) <= 0 && state === 'home') say(...banter[1], 2.6); if (quiet > 13 && !les && !['find', 'trade'].includes(state)) say(...CHAT.idle[Math.floor(rand() * CHAT.idle.length)], 2);
      if (script.length && (script[0][0] -= dt) <= 0) script.shift()[1](); for (const p of pops) p.a += dt; pops = pops.filter(p => p.a < 1.1); if (lastTape) lastTape.a += dt;
      if (state === 'ladder') { view = lerp(view, g.mid, 1 - Math.exp(-dt * 12)); if (!les) { clock += dt; const T1 = g.o.beat; if (!half && clock > T1 * .5) { half = true; hitNow(g.flow()); } if (clock > T1) { clock -= T1; half = false; moved(g.move()); if (g.over) { endLadder(); return; } const left = (g.beats - g.t) * T1; ctx.audio.intensity?.(clamp(g.t / g.beats)); if (left < 10 && left > 0) sfx('tick', { vol: .5, pitch: 1.6 }); } } }
      if (state === 'twins' && !les) { clock += dt; if (clock > tw.o.day) { clock -= tw.o.day; const was = Math.abs(tw.z); tw.step(); if (was < R.STOP_Z && Math.abs(tw.z) >= R.STOP_Z) { sfx('crowdOoh', { vol: .5 }); if (lv < 3) say('nano', 'Past the red line. Ask why.', 1.8); } ctx.audio.intensity?.(clamp(Math.abs(tw.z) / 4)); if (tw.over) endPair(); } }
      if (state === 'find' || state === 'trade') { spent += dt; if (limit() - spent < 5 && Math.floor(spent) !== warned) { warned = Math.floor(spent); sfx('tick'); } if (spent > limit()) lost('Out of time'); }
    },
    draw(x, t) { hot.length = 0; DRAW[state](x, t); talk(x); },
    get peek() { return { state, g, tw, w, les: les && { i: les.i, want: step()?.want, busy: busy() }, off, pick, lv, result, col, round, got, age, pair }; }, _lv: n => { lv = n; }, _skip: () => { les = null; script = []; },
  };
  /** What the row of screens shows: real numbers from whatever you are playing. */
  function screens(t) {
    const { x, w: W1, h } = wide; x.fillStyle = '#0a0f1c'; x.fillRect(0, 0, W1, h); x.font = '8px "Press Start 2P"'; const s = state === 'ladder' ? `MID ${g.mid}   P&L ${sg(g.pnl)}   ` : state === 'twins' ? `Z ${tw.z.toFixed(1)}   DAY ${tw.t}   ` : 'PIT 100 +2   GRY 98 -1   VOL 21 +4   JACK 0   '; const L = s.length * 8, o = Math.floor(t * 26) % L; for (let k = 0; k < 4; k++) { x.fillStyle = k % 2 ? '#ffb627' : '#5affb0'; x.fillText(s, k * L - o, 17); } wide.t.needsUpdate = true;
    crts.forEach((q, i) => { q.x.fillStyle = '#071a18'; q.x.fillRect(0, 0, q.w, q.h); q.x.fillStyle = ['#5affb0', '#ffb627', '#7fd4ff'][i]; for (let k = 0; k < 40; k++) q.x.fillRect(k, Math.round(14 + Math.sin((k + t * 8) * .21 + i * 2) * 5 + Math.sin((k + t * 8) * .57 + i) * 4), 1, 2); q.t.needsUpdate = true; });
  }

  // ===== drawing. Panels stay between x 104 and 296, so that Jack and Nano always have a side each.
  const cap = (x, s, X, Y, col = WHITE, align = 'center') => text(x, s, X, Y, { col, align }), head = (x, s, X, Y, col = WHITE, scale = 1, align = 'center') => text(x, s, X, Y, { f: 'big', scale, col, align });
  const para = (x, s, X, Y, max, col = WHITE, align = 'left', lh = 11) => { const r = wrap(s, max); r.forEach((l, q) => text(x, l, X, Y + q * lh, { f: 'txt', col, align })); return r.length * lh; };
  function talk(x) { if (les) return coach(x); for (const [k, tx, ty] of [['jack', 56, 0], ['nano', 344, 0]]) { const l = lines[k]; if (!l) continue; const p = project(camera, cast[k].root.position.x, 2.35, .9), hh = l.rows.length * 11 + 8, w1 = Math.max(...l.rows.map(s => width(s, 'txt'))) + 12; bubble(x, l.rows, k === 'jack' ? 5 : 395 - w1, Math.max(27, p[1] - hh - 8), p[0], p[1], { shown: l.n }); } }
  function coach(x) { const s = step(); if (!s) return; const waiting = busy(), r = waiting ? [''] : wrap(s.say, 268), hh = r.length * 11 + 14, Y = 222 - hh; ticket(x, 58, Y, 284, hh, { perf: 'lr' }); tape(x, WHO[s.who].name, 66, Y - 6, { col: WHO[s.who].col }); if (waiting) TOUCH.chip('Q', 'MENU'); if (waiting) return void cap(x, 'WATCH THE SCREEN...', 200, Y + 17, C.ink); let left = Math.floor(coachAt); r.forEach((l, i) => { text(x, l.slice(0, Math.max(0, left)), 66, Y + 16 + i * 11, { f: 'txt', col: C.ink }); left -= l.length; }); const k = s.want === 'enter' ? 'ENTER' : s.only.replace(/Digit|Key/, ''); hot.push({ x: 58, y: Y - 6, w: 284, h: hh + 6, act: () => { if (s.want === 'enter') scr.confirm(); else scr.press(s.only); } }); if (TOUCH.chip(k, { ENTER: 'NEXT', 2: 'BUY NOW', D: 'ASK', X: 'PULL', S: 'SELL THE GAP' }[k])) return; const w1 = width(k) + 7; key(x, k, 336 - w1, Y - 5 + (Math.sin(age * 6) > 0 ? 0 : 1)); }
  const title = (x, s, right) => { tape(x, s, 7, 6, { col: '#9fd8ff' }); if (right) tape(x, right, 393, 6, { col: '#ffcf4a', align: 'right' }); };
  function rowOf(x, items) { const w1 = items.reduce((a, [k, l]) => a + Math.ceil(width(k) + width(l)) + 19 + 4, -4); let X = Math.round(200 - w1 / 2); for (const [k, l, f, c] of items) X += chip(x, hot, k, l, X, 203, f, c) + 4; }
  const LV = (x, X, Y, id) => { for (let k = 0; k < 5; k++) { const open = k < my(id).lv; rect(x, open ? (k + 1 === lv && id === game() ? GOLD : '#7d8bb8') : '#2c3148', X + k * 9, Y, 7, 7); } };
  const DRAW = {
    home(x) {
      // the menu is on the big screen that hangs from the ceiling, so the room under it stays in view
      title(x, 'THE TRADING FLOOR'); for (const a of [122, 276]) rect(x, '#17131f', a, 0, 3, 7); rect(x, '#2a3150', 101, 5, 198, 88); rect(x, '#4a5688', 101, 5, 198, 1); rect(x, '#0a0f1c', 104, 8, 192, 82); GAMES.forEach((q, i) => {
        const Y = 9 + i * 27, on = pick === i, m = my(q.id); if (on) { rect(x, '#243056', 104, Y, 192, 26); rect(x, GOLD, 104, Y, 3, 26); } key(x, String(i + 1), 111, Y + 6); head(x, q.name, 128, Y + 12, on ? GOLD : WHITE, 1, 'left'); cap(x, q.sub, 128, Y + 22, DIM, 'left'); LV(x, 246, Y + 4, q.id); const b = m.best[(on ? lv : m.lv) - 1]; cap(x, m.plays ? `BEST ${b == null ? '-' : f1(b)}` : 'NEW', 290, Y + 22, m.plays ? WHITE : GREEN, 'right'); hot.push({ x: 104, y: Y, w: 192, h: 26, act: () => { if (pick === i) begin(); else { pick = i; lv = m.lv; sfx('move'); } } });
      });
      const o = GAMES[pick].levels[lv - 1]; dark(x, 88, 170, 224, 29, '#46507a', .93); cap(x, `LEVEL ${lv}: ${o.name}`, 200, 181, GOLD); para(x, o.note, 200, 193, 218, WHITE, 'center'); if (my(game()).lv > 1) rowOf(x, [['ENTER', 'PLAY', begin], ['< >', 'LEVEL', () => { lv = lv % my(game()).lv + 1; sfx('move'); }], ...(TOUCH.on ? [['W S', 'CHOOSE']] : [])]); else rowOf(x, [['ENTER', 'PLAY', begin], ['W S', 'CHOOSE', () => scr.press('KeyS')]]);
    },
    ladder(x) {
      const X0 = 108, W0 = 184, Y0 = 26, RH = 12, rows = 11, top = Y0 + 13, CX = 200, b = g.best; dark(x, X0, Y0, W0, 13 + rows * RH + 2, '#46507a', .95); cap(x, 'BUYERS', 144, Y0 + 10, GREEN); cap(x, 'PRICE', CX, Y0 + 10, DIM); cap(x, 'SELLERS', 256, Y0 + 10, RED);
      x.save(); x.beginPath(); x.rect(X0 + 1, top, W0 - 2, rows * RH); x.clip(); const yOf = p => top + (5 - (p - view)) * RH;
      for (let p = Math.round(view) + 6; p >= Math.round(view) - 6; p--) {
        const y = Math.round(yOf(p)), deep = 2 + ((p * 7919) % 5 + 5) % 5, q = p === b.bid ? g.qb : p < b.bid ? Math.max(1, deep + g.o.depth - 4) : 0, a = p === b.ask ? g.qa : p > b.ask ? Math.max(1, deep + g.o.depth - 4) : 0, best = p === b.bid || p === b.ask;
        if (q) { const n = Math.min(58, q * 6); rect(x, best ? '#1f8a5a' : '#174a38', 178 - n, y + 1, n, RH - 2); cap(x, String(q), 175, y + 9, best ? '#fff' : '#a5d8bf', 'right'); }
        if (a) { const n = Math.min(58, a * 6); rect(x, best ? '#b83a48' : '#5a2434', 222, y + 1, n, RH - 2); cap(x, String(a), 225, y + 9, best ? '#fff' : '#e8b0b8', 'left'); }
        if (!q && !a) rect(x, 'rgba(255,212,90,.07)', X0 + 1, y, W0 - 2, RH); cap(x, String(p), CX, y + 9, best ? '#fff' : p === g.mid ? GOLD : '#c3c9e6');
        for (const [k, bx] of [['bid', X0 + 3], ['ask', 251]]) { const m = g[k]; if (m?.price === p) { const w1 = 38; rect(x, C.amber, bx, y + 1, w1, RH - 2); text(x, `YOU ${nth(m.ahead + 1)}`, bx + w1 / 2, y + 9, { col: C.ink, align: 'center' }); } }
      }
      const cy = Math.round(top + (5 - off) * RH); for (const [a, bb, c, d] of [[X0 + 1, cy, W0 - 2, 1], [X0 + 1, cy + RH - 1, W0 - 2, 1]]) rect(x, GOLD, a, bb, c, d); rect(x, GOLD, 180, cy, 1, RH); rect(x, GOLD, 219, cy, 1, RH);
      for (const p of pops) text(x, p.s, p.side > 0 ? 146 : 254, yOf(p.p) + 9 - p.a * 14, { col: p.col, align: 'center', out: '#0c0913' }); x.restore();
      const secs = Math.max(0, Math.ceil((g.beats - g.t) * g.o.beat - clock)); title(x, `LADDER ${lv}: ${g.o.name}`, les ? 'LESSON' : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`);
      if (les) return; const u = clamp(clock / g.o.beat); rect(x, '#1a2036', X0, 175, W0, 2); rect(x, '#5a6aa8', X0, 175, W0 * u, 2);
      dark(x, X0, 179, W0, 20, '#46507a', .95); cap(x, 'P&L', 114, 192, DIM, 'left'); head(x, sg(g.pnl), 134, 193, money(g.pnl), 1, 'left'); const held = g.pos ? `${g.pos > 0 ? 'YOU OWN' : 'YOU OWE'} ${Math.abs(g.pos)}` : 'HOLDING 0'; cap(x, held, 286, 192, Math.abs(g.pos) > 3 ? RED : WHITE, 'right'); for (let k = -R.MAX_POS; k <= R.MAX_POS; k++) rect(x, k === 0 ? WHITE : g.pos && Math.sign(k) === Math.sign(g.pos) && Math.abs(k) <= Math.abs(g.pos) ? C.amber : '#333b5c', 200 + k * 4 - 1, 196, 3, 2);
      if (g.newsIn != null) { dark(x, 302, 26, 92, 37, RED, .95); cap(x, 'NEWS LANDS IN', 348, 37, WHITE); head(x, String(g.newsIn), 348, 58, RED, 2); }
      if (g.o.leader) { const d = g.fair - g.mid; dark(x, 302, 26, 92, 30, '#46507a', .95); cap(x, 'THE LEADER', 348, 37, BLUE); head(x, `${g.fair}${d > 0 ? ' UP' : d < 0 ? ' DOWN' : ''}`, 348, 51, d > 0 ? GREEN : d < 0 ? RED : WHITE); }
      if (TOUCH.on) { TOUCH.chip('UP DOWN', 'PRICE'); TOUCH.chip('1', 'SELL NOW', 'left'); TOUCH.chip('2', 'BUY NOW', 'left'); return rowOf(x, [['ENTER', 'BOTH'], ['X', 'PULL'], ['D', 'ASK'], ['A', 'BID']]); }
      rowOf(x, [['ENTER', 'BOTH', both], ['A', 'BID', () => post(1), GREEN], ['D', 'ASK', () => post(-1), RED], ['X', 'PULL', pull], ['1', 'SELL NOW', () => took(g.take(-1))], ['2', 'BUY NOW', () => took(g.take(1))]]);
    },
    hedge(x) {
      title(x, `TWINS ${lv}: ${tw.o.name}`, `PAIR ${pair + 1} OF 2`); dark(x, 104, 26, 192, 172, '#46507a', .95); cap(x, 'HOW FAR DOES B MOVE WHEN A MOVES 1?', 200, 39, GOLD); const m = tw.moves(36), X = 200, Y = 87, kx = 22, ky = 8; rect(x, '#39426a', 126, Y, 148, 1); rect(x, '#39426a', X, 45, 1, 84); cap(x, 'A UP', 291, Y + 11, DIM, 'right'); cap(x, 'B UP', X - 4, 51, DIM, 'right');
      tw.hedges().forEach((h, i) => { const len = Math.min(68 / kx, 40 / (ky * h)), col = ['#ff9a7a', '#c9b8ff', '#8fe0a0'][i]; for (let k = -len; k <= len; k += .09) rect(x, col, Math.round(X + k * kx), Math.round(Y - k * h * ky), 1, 1); cap(x, String(i + 1), X + len * kx + 6, Y - len * h * ky + 6, col); });
      for (const [a, b] of m) { const px = X + a * kx, py = Y - b * ky; if (px > 108 && px < 292 && py > 44 && py < 130) rect(x, BLUE, Math.round(px) - 1, Math.round(py) - 1, 3, 3); }
      for (let i = -3; i <= 3; i++) if (i) { rect(x, '#8c96c0', X + i * kx, Y - 1, 1, 3); if (Y - i * ky > 46) rect(x, '#8c96c0', X - 1, Y - i * ky, 3, 1); } para(x, 'Each dot is a day. Which line fits them best? Buy that many A for every 1 B you sell.', 112, 142, 178); tw.hedges().forEach((h, i) => { const bx = 112 + i * 60; dark(x, bx, 174, 56, 20, '#7d8bb8', 1); key(x, String(i + 1), bx + 5, 178); head(x, String(h), bx + 36, 189, GOLD); hot.push({ x: bx, y: 174, w: 56, h: 20, act: () => hedge(i) }); }); if (TOUCH.on) return void tw.hedges().forEach((h, i) => TOUCH.chip(String(i + 1), `${h} A`)); rowOf(x, [['1 2 3', 'CHOOSE YOUR HEDGE', () => {}]]);
    },
    twins(x) {
      title(x, `TWINS ${lv}: ${tw.o.name}`, les ? 'LESSON' : `PAIR ${pair + 1}: ${R.TWIN_DAYS - tw.t} DAYS`); const X0 = 104, W0 = 192, N = 40, dx = 4; dark(x, X0, 26, W0, les ? 142 : 146, '#46507a', .95); const i1 = tw.i, i0 = i1 - N + 1, A = [], B = []; for (let i = i0; i <= i1; i++) { const [a, b] = tw.price(i); A.push(tw.beta * a + 40); B.push(b); }
      const lo = Math.min(...A, ...B), hi = Math.max(...A, ...B), y1 = v => 88 - (v - lo) / Math.max(8, hi - lo) * 46, line = (vals, f, col, th = 2) => { for (let k = 1; k < vals.length; k++) { const a = Math.round(f(vals[k - 1])), b = Math.round(f(vals[k])); rect(x, col, X0 + 6 + k * dx - dx, a, dx, th); rect(x, col, X0 + 6 + k * dx - 1, Math.min(a, b), 1, Math.abs(b - a) + th); } };
      line(A, y1, BLUE); line(B, y1, GOLD); const yA = y1(A.at(-1)), yB = y1(B.at(-1)), sep = Math.abs(yA - yB) < 9 ? (yA < yB ? -5 : 5) : 0; cap(x, `A${tw.beta === 1 ? '' : ' x' + tw.beta}`, 272, yA + 4 + sep, BLUE, 'left'); cap(x, 'B', 272, yB + 4 - sep, GOLD, 'left'); cap(x, 'THE TWINS', 110, 37, DIM, 'left');
      const zy = z => 128 - clamp(z, -4.6, 4.6) * 6.4; rect(x, '#46507a', X0, 93, W0, 1); for (const [z, c, s] of [[0, '#8c96c0', '0'], [1.5, '#3d6a58', '1.5'], [-1.5, '#3d6a58', ''], [R.STOP_Z, '#a83a48', '3.5'], [-R.STOP_Z, '#a83a48', '']]) { for (let k = 0; k < 166; k += z ? 5 : 1) rect(x, c, X0 + 6 + k, Math.round(zy(z)), z ? 3 : 1, 1); if (s) cap(x, s, 276, Math.round(zy(z)) + 4, DIM, 'left'); }
      const Z = []; for (let i = i0; i <= i1; i++) Z.push(tw.path[i] / tw.sd); line(Z, zy, Math.abs(tw.z) > R.STOP_Z ? RED : WHITE); const ez = Math.round(zy(tw.z)); rect(x, GOLD, X0 + 6 + (N - 1) * dx - 1, ez - 2, 5, 5); cap(x, 'THE GAP, IN USUAL SWINGS', 110, 168, DIM, 'left'); head(x, `z ${sg(+tw.z.toFixed(1))}`, 290, 168, Math.abs(tw.z) > R.STOP_Z ? RED : Math.abs(tw.z) > 1.5 ? GREEN : WHITE, 1, 'right');
      if (les) return; dark(x, X0, 175, W0, 25, '#46507a', .95); cap(x, 'P&L', 110, 186, DIM, 'left'); head(x, sg(tw.pnl + done.reduce((a, q) => a + q.pnl, 0)), 130, 187, money(tw.pnl + done.reduce((a, q) => a + q.pnl, 0)), 1, 'left'); const n = Math.abs(tw.u); cap(x, n ? `${tw.u < 0 ? 'SOLD' : 'BOUGHT'} THE GAP x${n}` : 'NO TRADE ON', 290, 186, n ? GOLD : DIM, 'right'); cap(x, n ? `${tw.u < 0 ? '-' : '+'}${n} B, ${tw.u < 0 ? '+' : '-'}${f1(n * tw.h)} A` : `EACH TRADE COSTS ${tw.o.cost}`, 200, 197, n ? WHITE : DIM);
      rowOf(x, [['S', 'SELL THE GAP', () => gap(-1), RED], ['W', 'BUY THE GAP', () => gap(1), GREEN], ['ENTER', 'CLOSE', () => scr.confirm()]]);
    },
    rule(x) { title(x, `WALL ${lv}: ${w.K.length ? R.WALLS[lv - 1].name : ''}`, 'NEW RULE'); ticket(x, 104, 30, 192, 160, { head: 'A RULE NO PRICE MAY BREAK', headCol: '#2f6a9a' }); head(x, R.RULES[w.kind].name, 200, 62, C.red); let y = 78; y += para(x, R.RULES[w.kind].teach, 113, y, 176, C.ink) + 5; if (round === 0 && !my('wall').plays) y += para(x, 'One price on the wall is wrong. Find its column, then pick the trade that cannot lose.', 113, y, 176, '#5a3a20'); text(x, 'No clock on this one.', 200, 184, { f: 'txt', col: '#5a3a20', align: 'center' }); rowOf(x, [['ENTER', 'SHOW ME THE WALL', () => scr.confirm()]]); },
    find(x) { wallOf(x); dark(x, 104, 126, 192, 72, '#46507a', .95); cap(x, 'WHICH COLUMN HAS THE BAD PRICE?', 200, 138, GOLD); if (newRule) para(x, `Hint: ${R.RULES[w.kind].short}`, 200, 152, 180, WHITE, 'center'); else { const ks = Object.keys(R.RULES).filter(k => R.WALLS[lv - 1].kinds.includes(k)); ks.slice(0, 5).forEach((k, i) => cap(x, { fall: 'CALLS FALL AS THE STRIKE RISES', gap: `NEIGHBOURS WITHIN ${w.step} OF EACH OTHER`, fly: 'NO HUMPS: THE FALLS MUST SHRINK', parity: 'CALL - PUT = SHARE - STRIKE', time: 'LATER NEVER COSTS LESS' }[k], 200, 150 + i * 11, lv > 3 ? DIM : WHITE)); } rowOf(x, [['< >', 'LOOK', () => {}], ['ENTER', "THAT'S THE ONE", () => find(col)]]); },
    trade(x) { wallOf(x); dark(x, 104, 126, 192, 74, '#46507a', .95); cap(x, 'WHICH TRADE CANNOT LOSE?', 200, 137, GOLD); w.trades.forEach((q, i) => tradeRow(x, q, i, 141 + i * 19)); if (TOUCH.on) return void w.trades.forEach((q, i) => TOUCH.chip(String(i + 1), `TRADE ${i + 1}`)); rowOf(x, [['1 2 3', 'MAKE THE TRADE', () => {}]]); },
    shown(x) {
      wallOf(x, true); const ok = choice === w.right, legs = w.trades[w.right].legs; const Y = w.kind === 'parity' || w.kind === 'time' ? 104 : 82; dark(x, 104, Y, 192, 200 - Y, ok ? GREEN : RED, .96); chart(x, legs, 108, Y + 4, 48, 192 - Y); const top = choice === -2 ? `IT WAS THE ${w.K[w.col]}` : ok ? `LOCKED IN: +${f1(w.trades[w.right].lock)}` : `THAT ONE CAN LOSE ${f1(Math.max(0, -Math.max(-999, w.trades[choice].lock)))}`; const lose = choice >= 0 && !ok && w.trades[choice].lock < -900; cap(x, lose ? 'THAT ONE CAN LOSE ANYTHING' : top, 161, Y + 12, ok ? GREEN : RED, 'left'); para(x, w.why, 161, Y + 24, 132, WHITE, 'left', 10.5); rowOf(x, [['ENTER', round + 1 < R.WALL_ROUNDS ? 'NEXT WALL' : 'ADD IT UP', () => scr.confirm()]]);
    },
    end(x) {
      const r = result, X = 76, wd = 248; title(x, `${GAMES.find(q => q.id === r.id).name} ${lv}`, r.up ? `LEVEL ${lv + 1} IS OPEN` : r.record ? 'YOUR BEST YET' : null); dark(x, X, 24, wd, 175, GOLD, .96); if (r.plain) head(x, `${r.score} OF ${R.WALL_ROUNDS}`, 200, 45, GOLD, 2); else head(x, sg(r.score), 200, 45, money(r.score), 2); cap(x, r.head, 200, 57, DIM);
      let y = 69; const top = Math.max(1, ...r.rows.map(q => Math.abs(q[1]))); for (const [n, v, s] of r.rows) { const nw = cap(x, n, X + 8, y, WHITE, 'left'); if (!r.plain) cap(x, s, X + 14 + nw, y, DIM, 'left'); cap(x, r.plain ? `${v} ${s}` : sg(v), X + wd - 8, y, r.plain ? GOLD : money(v), 'right'); if (!r.plain) { rect(x, '#2a3150', 200, y + 2, 1, 3); const n1 = Math.round(Math.abs(v) / top * 114); rect(x, v < 0 ? '#c0424e' : '#2f9a68', v < 0 ? 200 - n1 : 201, y + 2, n1, 3); } y += 15; }
      for (const s of (r.notes || []).slice(-(r.rows.length > 3 ? 1 : 2))) { cap(x, s, X + 8, y + 1, GOLD, 'left'); y += 11; } rect(x, '#46507a', X + 8, y - 5, wd - 16, 1); cap(x, 'DO THIS NEXT TIME', X + 8, y + 7, GOLD, 'left'); y += 18 + para(x, r.tip, X + 8, y + 18, wd - 16, WHITE, 'left', 10.5); if (r.path && y < 170) track(x, r, X + 8, y - 4, wd - 16, 195 - y);
      rowOf(x, [['ENTER', 'AGAIN', () => scr.confirm()], ...(lv < my(r.id).lv ? [['N', 'NEXT LEVEL', () => scr.press('KeyN')]] : []), ['B', 'BACK TO THE DESK', goHome]]);
    },
  };
  function wallOf(x, open = false) {
    title(x, `WALL ${lv}: ${R.WALLS[lv - 1].name}`, `${round + 1} OF ${R.WALL_ROUNDS}`); const n = w.K.length, rows = [['CALL', w.C, '#e0a34a'], ...(w.P && (!open || w.kind === 'parity') ? [['PUT', w.P, '#9ab8e8']] : []), ...(w.C2 && (!open || w.kind === 'time') ? [['LATER', w.C2, '#d49ae0']] : [])], cw = Math.min(32, Math.floor(156 / n)), X0 = 292 - n * cw, h = open ? 21 : [40, 31, 21][rows.length - 1]; dark(x, 104, 24, 192, open ? 34 + rows.length * 22 : 99, '#46507a', .95); cap(x, `SHARE ${w.S}`, 110, 36, GOLD, 'left'); cap(x, 'STRIKES', 288, 36, DIM, 'right');
    w.K.forEach((k, i) => { const X = X0 + i * cw, on = i === col && !open && state === 'find', hit = (open || state === 'trade') && w.cols.includes(i); cap(x, String(k), X + cw / 2, 48, on ? GOLD : WHITE); rows.forEach(([, v, c], q) => { const Y = 52 + q * (h + 1), wrong = (open || state === 'trade') && i === w.col && (w.row === 'C' ? q === 0 : w.row === 'P' ? q === 1 : q === rows.length - 1); rect(x, '#0c0913', X, Y, cw - 1, h); rect(x, wrong ? '#ff6a5a' : bad.includes(i) ? '#5a5468' : c, X + 1, Y + 1, cw - 3, h - 2); rect(x, 'rgba(255,255,255,.3)', X + 1, Y + 1, cw - 3, 1); head(x, String(v[i]), X + cw / 2 + .5, Y + Math.round(h / 2) + 5, C.ink); }); if (on || hit) { const c = on ? GOLD : '#fff', H = rows.length * (h + 1) + 14; rect(x, c, X - 1, 39, cw + 1, 1); rect(x, c, X - 1, 39 + H, cw + 1, 1); rect(x, c, X - 1, 39, 1, H); rect(x, c, X + cw - 1, 39, 1, H); } hot.push({ x: X, y: 38, w: cw, h: 84, act: () => { if (state === 'find') { if (col === i) find(i); else { col = i; sfx('tick'); } } } }); });
    rows.forEach(([s], q) => cap(x, s, 110, 56 + h / 2 + q * (h + 1), DIM, 'left')); if (!open && !newRule) { const k = clamp(1 - spent / w.secs); rect(x, '#1a2036', 104, 123, 192, 3); rect(x, k > .5 ? GREEN : k > .25 ? GOLD : RED, 104, 123, 192 * k, 3); }
  }
  function tradeRow(x, q, i, Y) { const s = R.say(w, q.legs); rect(x, '#232b4a', 108, Y, 184, 18); key(x, String(i + 1), 111, Y + 3); s.forEach((l, k) => cap(x, l, 126, Y + (s.length > 1 ? 8 + k * 8.5 : 12), l.startsWith('BUY') ? GREEN : RED, 'left')); hot.push({ x: 108, y: Y, w: 184, h: 18, act: () => deal(i) }); }
  /** The middle price over the session, with a mark for each of your trades: green where you bought, red where you sold. */
  function track(x, r, X, Y, wd, h) { const lo = Math.min(...r.path) - 3, hi = Math.max(...r.path) + 3, px = i => Math.round(X + i / (r.path.length - 1) * (wd - 3)), py = v => Math.round(Y + h - (v - lo) / (hi - lo) * h); rect(x, '#101628', X, Y, wd, h); r.path.forEach((v, i) => { if (i) { const a = py(r.path[i - 1]), b = py(v); rect(x, '#8c96c0', px(i - 1), a, px(i) - px(i - 1) + 1, 1); rect(x, '#8c96c0', px(i), Math.min(a, b), 1, Math.abs(a - b) + 1); } }); for (const f of r.fills) rect(x, f.side > 0 ? GREEN : RED, px(f.t) - 1, py(f.price) - 1, 3, 3); cap(x, 'YOUR TRADES ON THE MIDDLE PRICE', X + 3, Y + 9, DIM, 'left'); }
  /** Profit against where the share ends. The dashed line is zero: the whole curve is above it. */
  function chart(x, legs, X, Y, wd, h) { const lo = w.K[0] - 15, hi = w.K.at(-1) + 15, c = R.costOf(w, legs), v = Array.from({ length: wd }, (_, i) => R.payAt(w, legs, lo + (hi - lo) * i / (wd - 1)) - c), top = Math.max(...v, 1) * 1.1, y = q => Y + h - 12 - q / top * (h - 24); rect(x, '#101628', X, Y, wd, h); v.forEach((q, i) => { const a = Math.round(y(q)); rect(x, 'rgba(90,255,160,.28)', X + i, a, 1, Math.round(y(0)) - a); rect(x, GREEN, X + i, a, 1, 2); }); for (let i = 0; i < wd; i += 4) rect(x, WHITE, X + i, Math.round(y(0)), 2, 1); cap(x, '0', X + 2, y(0) + 9, DIM, 'left'); cap(x, choice === w.right ? 'PROFIT' : 'THE FIX', X + 2, Y + 8, DIM, 'left'); cap(x, 'SHARE', X + wd - 2, Y + h - 2, DIM, 'right'); }
  return scr;
}
