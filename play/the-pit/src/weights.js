// The weights room. Big Lot runs a board with three lifts: a speed bench (mental arithmetic), a swinging bag (number sequences)
// and heavy sets (five from the question bank). The rules and all the maths are in weights-rules.js; this file is the show.
// Each lift is opened as a fresh screen (ctx.go), so every go is recorded once and starts clean.
import { THREE, T, tex, fitted, mat, box, plane, cyl, limb, group, sun, point, specks, rain, cam, project, bake, pool, beam, lerp, clamp, OL } from './kit.js';
import { make } from './cast.js';
import { bag, rack, bench, crate, stool, neon, boombox } from './props.js';
import { text, width, wrap, rect, ticket, tape, dark, bar, bubble, key, C } from './hud.js';
import { TOUCH } from './touch.js';
import * as W from './weights-rules.js';

const GOLD = ['#fff6d8', '#ffd45a', '#ff9a3a'], PLATE = ['#e2374f', '#3a7ae0', '#ffb627', '#2fa36b', '#f0e6cc'], LETTERS = 40;
const LIFTS = [
  { id: 'speed', name: 'SPEED BENCH', line: 'Two minutes of quick sums. Every right answer is a rep.' },
  { id: 'bell', name: 'NEXT ON THE BELL', line: 'Ten bags, ten number patterns. Hit the next number.' },
  { id: 'sets', name: 'HEAVY SETS', line: 'Five hard questions. Pick what to train.' },
];
const HELLO = [
  'Big Lot. I run the weights. Two in the morning is leg day.',
  'In here the sum IS the lift. Get it right and the bar goes up.',
  'Three lifts on the board. Pick one.',
];
const LESSON = {
  speed: [
    { say: 'Right answers push the bar up. Type this one, then Enter.', q: { text: '7 x 8', answer: 56, how: '7 x 10 is 70. Take off two 7s.' } },
    { say: "Quick way: go round, then fix it. 46 + 20 is 66. That's 1 too many.", q: { text: '46 + 19', answer: 65, how: '46 + 20 = 66. Take 1 back.' } },
    { say: 'Stop to think and the bar sinks. See it go?', sink: true },
    { say: 'A wrong one drops it. Three right in a row: more weight, harder sums.' },
    { say: 'Two minutes. Breathe out on the hard bit.' },
  ],
  bell: [
    { say: 'Every bag has a pattern. Hit it with the number that comes next.', q: { terms: [3, 6, 9, 12, 15], answer: 18, rule: 'Every step is +3.' } },
    { say: 'Stuck? Look at the gaps. Here they go 3, 4, 5, 6. So the next gap is...', q: { terms: [2, 5, 9, 14, 20], answer: 27, rule: 'The next gap is 7. 20 + 7.' } },
    { say: 'The lights count its swings. When they are out, it hits you.', lights: true },
    { say: 'A wrong number burns two swings. Later on, look for times, squares, or two patterns taking turns.', lights: true },
  ],
  sets: [
    { say: 'Five interview questions. Each right answer is a plate on your bar.' },
    { say: "The clock's only company. Slow is fine. Use paper." },
    { say: 'Miss one and we walk through it together.' },
  ],
};
const PLACE = { board: 0, speed: -4.6, sets: 0, bell: 4.6 }; // where each lift stands along the room
const VIEW = {                                               // camera: from, to (from the lift's own spot), how far right the lift sits
  board: { fov: 30, from: [0, 3.1, 11.2], to: [0, 1.5, 0], push: 0 },
  speed: { fov: 30, from: [4.1, 2.9, 5.6], to: [0, 1.15, -.2], push: 92 },
  bell: { fov: 30, from: [.4, 2.1, 7.6], to: [0, 1.55, 0], push: 112 },
  sets: { fov: 30, from: [.7, 1.9, 8.2], to: [0, 1.5, 0], push: 130 },
};
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '~' : s);
const digit = code => /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1];
const TYPED = { Period: '.', NumpadDecimal: '.', Minus: '-', NumpadSubtract: '-', Slash: '/', NumpadDivide: '/', Backspace: 'back' };

// ---------- the room: three glazed arches under the railway, with the line running past outside
const ARCHES = [-6.3, 0, 6.3], AR = 2.55, SPRING = 1.55;
function room() {
  const g = new THREE.Group(), brick = mat('#fff', { map: T.brick('#74443c', '#844c40', '#38222e') }), floor = mat('#fff', { map: T.concrete(['#403a48', '#4a4250', '#383242']) });
  const rubber = mat('#fff', { map: T.check('#2a2636', '#322d40', 16) }), iron = '#23202e';
  const wall = new THREE.Shape(); wall.moveTo(-13, 0); wall.lineTo(13, 0); wall.lineTo(13, 9); wall.lineTo(-13, 9); wall.closePath();
  for (const x of ARCHES) { const h = new THREE.Path(); h.moveTo(x - AR, .75); h.lineTo(x + AR, .75); h.lineTo(x + AR, SPRING); h.absarc(x, SPRING, AR, 0, Math.PI, false); h.closePath(); wall.holes.push(h); }
  const sheet = new THREE.ShapeGeometry(wall, 10), uv = sheet.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
  const front = new THREE.Mesh(sheet, brick); front.position.z = -3.5; front.receiveShadow = true; g.add(front, plane(16, 9, brick, -9.2, 4.5, 4.4, [0, Math.PI / 2, 0]), plane(26, 16, floor, 0, 0, 3, [-Math.PI / 2, 0, 0]));
  for (const x of ARCHES) {
    for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; g.add(box(.42, .52, .34, i % 2 ? '#b8704a' : '#9a5638', x + Math.cos(a) * (AR + .18), SPRING + Math.sin(a) * (AR + .18), -3.4, [0, 0, a])); } // the ring of the arch
    g.add(box(AR * 2 + .5, .16, .5, '#6a4038', x, .72, -3.35), box(AR * 2, .09, .1, iron, x, SPRING, -3.6));
    for (const d of [-1.55, -.52, .52, 1.55]) { const top = SPRING + Math.sqrt(AR * AR - d * d); g.add(box(.07, top - .75, .08, iron, x + d, (top + .75) / 2, -3.6)); }
  }
  for (const x of [-3.15, 3.15]) { // the piers, a stripe of paint and a lamp on each
    g.add(box(1.0, .9, .5, '#2f5a60', x, .45, -3.3), box(1.04, .07, .54, '#ffb627', x, .92, -3.3), limb([x, 3.75, -3.4], [x, 3.75, -2.75], .04, .04, iron, 5),
      cyl(.09, .36, .26, 9, '#2f5a60', x, 3.64, -2.7), cyl(.2, .24, .07, 9, mat('#ffb65a', { glow: 2.4 }), x, 3.5, -2.7));
  }
  for (const x of [PLACE.speed, PLACE.sets, PLACE.bell]) g.add(box(3.6, .06, 3.2, rubber, x, .03, -.1));
  for (const x of [-7.4, 2.75, -2.75]) { const r = rack(); r.position.set(x, 0, -2.75); r.scale.setScalar(.86); g.add(r); }
  const b = bench(); b.position.x = PLACE.speed; g.add(b);
  for (const [x, z, s] of [[7.7, -2.5, .9], [7.0, -2.7, .7], [-8.6, -1.4, .9]]) { const c = crate('#8a5c38', s); c.position.set(x, 0, z); g.add(c); }
  const radio = boombox(); radio.position.set(7.7, .9, -2.5); const seat = stool(); seat.position.set(1.9, 0, -1.9); g.add(radio, seat);
  const stack = (x, z, n, r) => { for (let i = 0; i < n; i++) { const k = r - (i * 7 % 3) * .05, X = x + Math.sin(i * 2.3) * .05; g.add(OL(group(cyl(k, k, .15, 14, PLATE[(i * 3 + n) % 5], X, .1 + i * .16, z), cyl(k * .72, k * .72, .02, 14, '#2a2434', X, .185 + i * .16, z), cyl(.12, .12, .03, 8, '#e9e4d6', X, .2 + i * .16, z)))); } };
  stack(-3.75, -1.2, 15, .62); stack(3.7, -1.3, 11, .66); stack(5.9, -2, 7, .55); stack(-6.6, -2.1, 8, .6); // the iron
  g.add(limb([PLACE.bell, 3.35, 0], [PLACE.bell, 6, 0], .05, .05, '#4a4a5e'));
  return bake(g);
}
/** Outside: a wet blue city, a viaduct and a late train with its lights on. */
function outside() {
  const sky = fitted(tex(256, 64, (x, w, h) => {
    const k = x.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#142a6a'); k.addColorStop(1, '#3f78c8'); x.fillStyle = k; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 34; i++) { const bh = 14 + (i * 37) % 26; x.fillStyle = i % 2 ? '#101c4c' : '#16265e'; x.fillRect(i * 8 - 2, h - bh, 9, bh); x.fillStyle = i % 3 ? '#ffcf6a' : '#7fd4ff'; for (let j = 0; j < 4; j++) x.fillRect(i * 8 + (i * j * 3) % 5, h - bh + 3 + (j * 5) % (bh - 3), 1, 2); }
  }), .85);
  const line = bake(group(box(30, .32, .5, '#0e1230', 0, 2.55, -5.2), ...[-9, -6, -3, 0, 3, 6, 9].map(x => box(.4, 2.6, .4, '#0e1230', x + 1.2, 1.2, -5.3))));
  const cars = new THREE.Group(); for (let c = 0; c < 4; c++) { cars.add(box(3.7, 1.0, .5, '#7a2638', c * 3.9, 3.25, -5), box(3.7, .12, .54, '#f0e6cc', c * 3.9, 2.95, -5)); for (let i = 0; i < 5; i++) cars.add(box(.46, .4, .05, mat('#ffd98a', { glow: 1.7 }), c * 3.9 - 1.4 + i * .7, 3.38, -4.72)); }
  const train = group(bake(cars)); train.position.x = -40;
  return { root: group(plane(30, 7, sky, 0, 3, -6.5), line, train), train };
}
/** A bar with up to six plates a side that can be loaded one by one. */
function loadedBar() {
  const g = OL(group(limb([-1.45, 0, 0], [1.45, 0, 0], .035, .035, '#d9dce6', 6))), plates = [];
  for (let i = 0; i < 6; i++) {
    const r = .44 - i * .035, col = PLATE[i % 5], pair = new THREE.Group();
    for (const s of [1, -1]) {
      const x = s * (.86 + i * .1);
      pair.add(cyl(r, r, .085, 12, col, x, 0, 0, [0, 0, Math.PI / 2]), cyl(r * .3, r * .3, .1, 8, '#e9e4d6', x, 0, 0, [0, 0, Math.PI / 2]));
    }
    OL(pair); pair.visible = false; plates.push(pair); g.add(pair);
  }
  return { root: g, plates, load: n => plates.forEach((p, i) => { p.visible = i < n; }) };
}
/** Hands for a bar at height h (0 on the chest, 1 locked out): lying on the bench, or standing under it. */
const lying = h => ({ L: [.5, 1.2, lerp(.36, .98, h)], R: [-.5, 1.2, lerp(.36, .98, h)], fL: [.36, -.2, -.74], fR: [-.36, -.2, -.74], bend: [.2, 0, -.12], hip: .6 });
const standing = h => ({
  L: [.55, lerp(1.22, 2.2, h), lerp(.32, .1, h)], R: [-.55, lerp(1.22, 2.2, h), lerp(.32, .1, h)],
  fL: [.28, 0, 0], fR: [-.28, 0, 0], hip: lerp(.52, .6, h), bend: [.16, lerp(-.14, 0, h), lerp(-.1, 0, h)],
});

export function createWeights(ctx, args = {}) {
  const lift = LIFTS.some(l => l.id === args.lift) ? args.lift : 'board', X0 = PLACE[lift], { sfx, audio } = ctx, hot = [];
  const mine = () => ({ speedLevel: 1, bellLevel: 1, sets: {}, best: {}, met: false, taught: {}, seen: [], ...(ctx.save.data.rooms?.weights || {}) });
  const keep = change => ctx.save.put({ rooms: { ...ctx.save.data.rooms, weights: { ...mine(), ...change } } });
  const saved = mine();

  // ---------- the scene
  const scene = new THREE.Scene(), v = VIEW[lift];
  const from = [X0 + v.from[0], v.from[1], v.from[2]], to = [X0 + v.to[0], v.to[1], v.to[2]], camera = cam(v.fov, from, to);
  if (v.push) { camera.setViewOffset(400, 225, -v.push, 0, 400, 225); camera.updateProjectionMatrix(); }
  scene.fog = new THREE.Fog('#141a3c', 14, 34);
  const drops = group(ARCHES.map(x => rain(26, [x - 2.2, x + 2.3, 1.1, 4.0, -4.2, -3.7], '#bfe0ff', .6, .34))), sign = neon('NO EASY REPS', '#ff4f7a', 3.1, .4, 99, 12), yard = outside();
  sign.position.set(0, 4.33, -3.1);
  scene.add(room(), yard.root, drops, sign, new THREE.HemisphereLight('#6a86e8', '#5a3020', 1.7), sun('#ffc48a', 2.5, [X0 - 4, 9, 9], [X0, 0, 0], 8, 1024),
    point('#ff8a2a', 16, -3.15, 3.3, -2), point('#ff8a2a', 16, 3.15, 3.3, -2), point('#4a8aff', 20, X0 + 3.4, 3.4, -1.6), pool(X0, .08, 0, 2.3, '#ffb65a', .5), beam([X0, 6, .1], [X0, .1, .1], .3, 2.1, '#ffb65a', .13),
    specks(30, [X0 - 5, X0 + 5, .5, 4, -2, 3], ['#ffe9b0', '#ffb07a', '#8fc8ff'], .03, .5));
  const me = make(ctx.hero, { pose: lift === 'bell' ? 'guard' : 'idle' }), lot = make('biglot', { pose: 'fold' }), iron = loadedBar(), pivot = new THREE.Group();
  const sack = bag('#a8323e', 1.5, 1.0, 3.35); sack.position.y = -3.35; pivot.add(sack); pivot.position.set(PLACE.bell, 3.35, 0);
  scene.add(me.root, lot.root, iron.root, pivot);
  if (lift === 'speed') { me.root.rotation.x = -Math.PI / 2; me.root.position.set(X0, .9, .75); me.root.children.at(-1).visible = false; lot.root.position.set(X0 - .45, .06, -1.75); lot.pose('hips'); }
  if (lift === 'sets') { me.root.position.set(X0, .06, 0); lot.root.position.set(X0 + 1.75, .06, -1.1); lot.root.rotation.y = -.5; }
  if (lift === 'bell') { me.root.position.set(X0 - 1.05, .06, .05); me.root.rotation.y = Math.PI / 2; lot.root.position.set(X0 + 1.25, .06, -1.1); lot.root.rotation.y = -.75; }
  if (lift === 'board') { me.root.position.set(-2.1, 0, 1.1); me.root.rotation.y = .7; lot.root.position.set(0, .06, .3); }

  // ---------- state
  const level0 = lift === 'speed' ? Math.max(1, saved.speedLevel - 1) : saved.bellLevel; // the bench starts one easier than you left it
  let g = lift === 'speed' ? W.createSpeed(ctx.seed, level0) : lift === 'bell' ? W.createBell(ctx.seed, level0)
    : lift === 'sets' ? W.createSets(ctx.seed, args.skill || W.MIXED, saved.sets, saved.seen) : null;
  let mode = 'board', entry = '', at = Math.max(0, LIFTS.findIndex(l => l.id === args.last)), skillAt = 0, wait = 0, clock = 0, count = 0;
  let talk = null, note = null, result = null, shake = 0, height = .62, kick = 0, bumped = 0, rumble = 0, lastBeat = 0, demo = false;
  const steps = lift !== 'board' && !saved.taught[lift] ? LESSON[lift] : null;
  let step = 0; const rise = LIFTS.map((_, i) => (i === at ? 1 : 0));

  const scr = {
    scene, camera, bg: '#0d0a1a', grade: { exposure: 1.25, vignette: .35, flash: 0, sat: 1.1 }, hot,
    get mode() { return mode; }, get game() { return g; }, get entry() { return entry; }, get result() { return result; }, get lesson() { return steps && mode === 'lesson' ? steps[step] : null; },
    confirm, press, back, update, draw,
  };
  const flash = k => { scr.grade.flash = k; }, say = s => { talk = { s, n: 0 }; };
  const tell = (s, col, how) => { note = { s, col, t: 0, how }; };

  // ---------- starting
  if (lift === 'board' && !saved.met) { mode = 'hello'; say(HELLO[0]); }
  else if (steps) { mode = 'lesson'; startStep(); }
  else if (lift !== 'board') start();
  function startStep() { say(steps[step].say); entry = ''; demo = !!steps[step].sink; }
  function nextStep() {
    step += 1; if (step < steps.length) return startStep();
    keep({ taught: { ...mine().taught, [lift]: true } }); start();
  }
  function start() {
    talk = null; entry = ''; demo = false;
    if (lift === 'sets') { mode = 'play'; sfx('plate'); return; }
    mode = 'ready'; count = 3; wait = .7; sfx('tick');
  }
  function countDown(dt) {
    wait -= dt; if (wait > 0) return;
    count -= 1; wait = .7; if (count) return sfx('tick');
    mode = 'play'; sfx('bell');
  }

  // ---------- keys
  function confirm() {
    if (mode === 'hello' || mode === 'lesson') return talkOn();
    if (mode === 'board') return choose(at);
    if (mode === 'skills') return goSets(skillAt);
    if (mode === 'play') return send();
    if (mode === 'show') return moveOn();
    if (mode === 'over' && clock > .8) { sfx('confirm'); ctx.go('weights', { lift, skill: args.skill }); }
  }
  function talkOn() {
    const s = steps && mode === 'lesson' ? steps[step] : null;
    if (s?.q && entry) return practise(s.q);
    if (talk.n < talk.s.length) { talk.n = talk.s.length; return; }
    sfx('select'); if (s) return nextStep();
    step += 1; if (step < HELLO.length) return say(HELLO[step]);
    keep({ met: true }); talk = null; mode = 'board';
  }
  function practise(q) {
    const x = W.parseEntry(entry); entry = '';
    if (x === q.answer) { height = Math.min(1, height + .36); if (lift === 'bell') punch(); else lifted(); sfx('combo', { vol: .6 }); return nextStep(); }
    sfx('whiff'); say(`Not quite. ${lift === 'bell' ? `${q.rule} So it's ${q.answer}.` : `${q.how} So it's ${q.answer}.`} Type ${q.answer}.`);
  }
  function press(code, repeat) {
    if (mode === 'board') return pickWith(code, LIFTS.length, 1, at, i => { at = i; }, choose);
    if (mode === 'skills') return pickWith(code, skills.length, 3, skillAt, i => { skillAt = i; }, null);
    const typing = mode === 'play' || (mode === 'lesson' && steps[step].q); if (!typing) return false;
    const q = mode === 'play' ? g.q : null;
    if (q?.choices) { const n = digit(code) - 1; if (n >= 0 && n < q.choices.length && !repeat) sendChoice(n); return n >= 0; }
    const ch = digit(code) ?? TYPED[code]; if (ch === undefined) return false;
    if (!repeat || ch === 'back') { entry = W.typeKey(entry, ch); sfx('tick', { vol: .5 }); }
    return true;
  }
  /** Arrow keys over a grid with `wide` columns; number keys go straight there. */
  function pickWith(code, n, wide, now, set, go) {
    const d = { ArrowUp: -wide, KeyW: -wide, ArrowDown: wide, KeyS: wide, ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[code], k = digit(code);
    if (d) { const i = now + d; if (i >= 0 && i < n) { set(i); sfx('move'); } return true; }
    if (go && k >= 1 && k <= n) { set(k - 1); go(k - 1); return true; }
    return false;
  }
  function back() {
    if (mode === 'skills') { mode = 'board'; sfx('back'); return true; }
    if (mode === 'over') { sfx('back'); ctx.go('weights', { last: lift }); return true; }
    if (mode === 'board' || mode === 'hello') { sfx('back'); ctx.exit(); return true; }
    return false; // in the middle of a lift: the pause menu, which stops the clock
  }
  const skills = [W.MIXED, ...W.SKILL_LIST];
  function choose(i) {
    at = i; sfx('confirm'); if (LIFTS[i].id === 'sets') { mode = 'skills'; return; }
    ctx.go('weights', { lift: LIFTS[i].id });
  }
  function goSets(i) { sfx('confirm'); ctx.go('weights', { lift: 'sets', skill: skills[i] }); }

  // ---------- playing
  // The Film Room keeps the whole question, or none of it: half a question cannot be answered.
  const wrongNote = (q, yours, right, why) => {
    const asked = q.prompt ? W.filmPrompt(q) : q.text || `What comes next: ${q.terms.join(', ')}, ?`; if (!asked) return;
    ctx.miss?.({ skill: lift === 'sets' ? W.TRAINS[q.skill] : 'mental', q: asked, yours: clip(String(yours ?? 'no answer'), 70), right: clip(String(right), 70), why: clip(why, 210) });
  };
  let blanks = 0; // sums let go by without an answer: a few go on film, but walking away from the bench must not fill the tin
  function send() {
    if (g.q.choices) return;
    const x = W.parseEntry(entry); if (x === null) { if (entry) { sfx('back', { vol: .5 }); shake = .1; } return; }
    const typed = entry; entry = '';
    if (lift === 'speed') speedAnswer(x, typed); if (lift === 'bell') bellAnswer(x); if (lift === 'sets') setsAnswer(x);
  }
  function sendChoice(n) { if (mode === 'play' && !g.waiting) setsAnswer(n); }

  function lifted(hard = false) { sfx('lift', { vol: hard ? 1 : .7 }); if (hard) sfx('plate'); else sfx('stamp', { vol: .4 }); shake = hard ? .35 : .14; me.face('ow', .22); }
  function speedAnswer(x, typed) {
    const q = g.q, was = g.answer(x);
    if (was === 'wrong') { sfx('hurt'); shake = .4; me.face('worry', .6); speedMiss(q, typed); return; }
    lifted(was === 'plate'); sfx('combo', { pitch: 1 + Math.min(g.streak, 12) * .05, vol: .6 }); tell(`${q.text} = ${q.show}`, '#8ff0b8');
    if (was !== 'plate') return;
    sfx('confirm'); flash(.2); lot.play([['cheer', .15], ['cheer', .5]], 'hips'); lot.face('grin', .8);
  }
  function speedMiss(q, typed) {
    tell(`${typed === null ? 'Too slow. ' : ''}${q.text} = ${q.show}`, '#ff9aa8', W.quick(q)); if (typed !== null || ++blanks <= 3) wrongNote(q, typed, q.show, W.shortcut(q).join('. '));
  }
  function speedStep(dt) {
    const q = g.q, was = g.update(dt), left = Math.ceil(g.left);
    if (left <= 10 && left !== lastBeat && !g.over) { lastBeat = left; sfx('tick'); }
    if (was === 'spot') {
      sfx('heavy'); sfx('crowdOoh', { vol: .4 }); shake = .5; entry = ''; speedMiss(q, null); me.face('ow', .7);
      lot.play([['liftLow', .12], ['liftLow', .5]], 'hips');
    }
    height = g.height; if (was === 'over') finish();
  }

  function punch() {
    const big = (g.landed || 0) % 3 === 0; sfx(big ? 'heavy' : 'hook'); shake = big ? .5 : .3; kick = big ? 1.1 : .8; flash(.15);
    me.play(big ? [['windUpper', .07], ['upper', .08], ['upper', .25]] : [['windHook', .07], ['hook', .08], ['hook', .22]]);
  }
  function bellAnswer(x) {
    const q = g.q, was = g.answer(x);
    if (was === 'land') { punch(); sfx('combo', { pitch: 1 + g.row * .06 }); tell(`${q.answer}. ${q.rule}`, '#8ff0b8'); mode = 'show'; wait = 1.5; lot.face('grin', 1); return; }
    if (was === 'hit') return bagHits();
    sfx('whiff'); shake = .15; me.play([['miss', .12], ['miss', .15]]); tell(`Not ${x}. Two swings gone.`, '#ff9aa8');
  }
  function bagHits() {
    const { q, yours } = g.log.at(-1); entry = ''; mode = 'show'; wait = Infinity; clock = 0; bumped = 1;
    sfx('heavy'); sfx('hurt'); shake = .6; flash(.25); me.play([['hitBig', .12], ['hitBig', .5]]); me.face('ow', 1); lot.face('worry', 1.2);
    wrongNote(q, yours, q.answer, q.rule);
  }
  function bellStep(dt) { const was = g.update(dt); if (was === 'back') sfx('whoosh', { vol: .3 }); if (was === 'hit') bagHits(); }

  function setsAnswer(x) {
    const q = g.q, right = g.answer(x); entry = ''; mode = 'show'; clock = 0;
    wait = right ? 1.8 : Infinity;
    if (right) { iron.load(g.log.filter(l => l.right).length); lifted(true); sfx('crowdUp', { vol: .5 }); lot.pose('cheer'); lot.face('grin', 1.5); flash(.2); return; }
    sfx('heavy'); sfx('hurt', { vol: .6 }); shake = .4; me.face('worry', 1.5);
    wrongNote(q, W.showAnswer(q, x), W.showAnswer(q), q.steps.join('. '));
  }
  /** On from the answer to the next question, or to the end. */
  function moveOn() {
    if (lift === 'sets' && clock < .35) return;
    if (lift === 'sets') lot.pose('fold');
    g.next(); if (g.over) return finish();
    note = null; entry = ''; mode = 'play'; sfx('paper');
  }

  // ---------- the end
  function finish() {
    mode = 'over'; clock = 0; sfx('bell3'); entry = ''; note = null;
    result = { speed: endSpeed, bell: endBell, sets: endSets }[lift]();
    if (!result.best && !(g.reps || g.landed || g.kg)) sfx('sad');
    if (result.best) { sfx('levelup'); flash(.4); lot.pose('cheer'); }
    if (lift === 'bell') me.pose(g.landed > 5 ? 'cheer' : 'dazed');
  }
  function endSpeed() {
    const r = W.speedReview(g), old = mine().best, best = r.reps > (old.speed || 0);
    keep({ speedLevel: g.level, best: { ...old, speed: Math.max(r.reps, old.speed || 0), kg: Math.max(g.kg, old.kg || 0) } });
    ctx.record({
      xp: r.reps ? Math.min(120, Math.round(15 + g.kg / 22)) : 0, skill: { mental: r.accuracy * (.4 + .06 * g.topLevel) }, best: { 'weights-speed': r.reps },
      say: best ? `Speed bench: a new best of ${r.reps} reps.` : undefined,
    });
    return { ...r, best, old: old.speed };
  }
  function endBell() {
    const old = mine().best, best = g.landed > (old.bell || 0), top = Math.max(...g.log.map(l => l.q.level));
    keep({ bellLevel: g.level, best: { ...old, bell: Math.max(g.landed, old.bell || 0) } });
    ctx.record({
      xp: Math.min(120, g.log.reduce((a, l) => a + (l.right ? 6 + l.q.level : 1), 0)), skill: { mental: g.landed / g.rounds * (.4 + .075 * top) },
      best: { 'weights-bell': g.landed },
    });
    return { best, old: old.bell, missed: g.log.filter(l => !l.right), secs: g.log.reduce((a, l) => a + l.secs, 0) / g.log.length };
  }
  function endSets() {
    const was = mine(), id = `sets-${g.skill}`, best = g.kg > (was.best[id] || 0), scores = {};
    for (const l of g.log) (scores[W.TRAINS[l.q.skill]] ||= []).push(l.right ? .4 + .12 * l.q.level : 0);
    for (const k in scores) scores[k] = scores[k].reduce((a, b) => a + b, 0) / scores[k].length;
    keep({ sets: g.levels, seen: [...was.seen, ...g.log.map(l => l.q.id)].slice(-20), best: { ...was.best, [id]: Math.max(g.kg, was.best[id] || 0) } });
    ctx.record({ xp: !g.kg ? 0 : Math.min(120, 5 + g.log.reduce((a, l) => a + (l.right ? 9 + 3 * l.q.level : 2), 0)), skill: scores, best: { [`weights-${id}`]: g.kg } });
    return { best, old: was.best[id], right: g.log.filter(l => l.right).length };
  }

  // ---------- every frame
  function update(dt, t, beat) {
    clock += dt; scr.grade.flash *= Math.exp(-6 * dt); shake *= Math.exp(-7 * dt); if (note) note.t += dt;
    if (talk) { const n = talk.n; talk.n = Math.min(talk.s.length, n + dt * LETTERS); audio.speak('biglot', talk.s, n, talk.n); }
    lot.talking = !!talk && talk.n < talk.s.length;
    if (mode === 'ready') countDown(dt);
    if (mode === 'play' && lift === 'speed') speedStep(dt);
    if (mode === 'play' && lift === 'bell') bellStep(dt);
    if (lift === 'sets') g.update(mode === 'play' ? dt : 0);
    if (mode === 'show') { wait -= dt; if (wait <= 0) moveOn(); }
    if (demo) height = Math.max(.12, height - dt * .16);
    moveBodies(dt, t, beat);
    camera.position.set(from[0] + Math.sin(t * 61) * shake * .25 + Math.sin(t * .3) * .05, from[1] + Math.sin(t * 47) * shake * .25, from[2]);
    const run = (t + 4) % 16, near = clamp(1 - Math.abs(run - 5) / 3.5); yard.train.position.x = run * 7 - 41; rumble = near * near * .5; // a train every 16 seconds
    camera.position.y += Math.sin(t * 55) * rumble * .035; if (rumble > .02) iron.root.position.y += Math.sin(t * 63) * rumble * .02;
    drops.position.y = -((t * 3.2) % .35); sign.visible = lift === 'board' && Math.sin(t * 1.7) + Math.sin(t * 9.1) > -1.75;
  }
  let shownH = .62, handsAt = null;
  function moveBodies(dt, t, beat) {
    const goal = lift === 'speed' ? (mode === 'over' ? .95 : height) : lift === 'sets' ? (mode === 'show' && wait < 9 || mode === 'over' ? 1 : .04) : (beat.bar || 0) % 2 ? .95 : 0;
    shownH = lerp(shownH, goal, 1 - Math.exp(-(goal > shownH ? 14 : 9) * dt));
    const tremble = lift === 'speed' && mode === 'play' && height < .3 ? Math.sin(t * 50) * .02 : 0;
    if (lift === 'speed') { me.pose(lying(shownH + tremble), 60); iron.load(clamp(Math.ceil(g.level / 2) + 1, 1, 6)); }
    if (lift === 'sets') me.pose(standing(shownH), 60);
    if (lift === 'board') { lot.pose(standing(shownH), 60); iron.load(3); me.nodBeat = .8; }
    me.update(dt, t, beat.phase); lot.update(dt, t, beat.phase); scene.updateMatrixWorld();
    const who = lift === 'board' ? lot : me; iron.root.visible = lift !== 'bell';
    handsAt = who.handAt(1, handsAt || undefined); const right = who.handAt(-1);
    iron.root.position.copy(handsAt).add(right).multiplyScalar(.5); if (lift === 'speed') iron.root.position.y += .06;
    swingBag(dt);
  }
  /** Out and back once every SWING seconds, wider as the swings run out. A punch throws it; the last swing goes through you. */
  function swingBag(dt) {
    kick *= Math.exp(-2.2 * dt); bumped *= Math.exp(-2 * dt);
    if (lift !== 'bell') { pivot.rotation.z = Math.sin(clock) * .03; return; }
    const live = mode === 'play', wide = live ? .12 + .3 * (1 - g.left / W.swingsFor(g.q.level)) : .05;
    const out = (1 - Math.cos(2 * Math.PI * (live ? g.clock : clock) / W.SWING)) / 2;
    pivot.rotation.z = out * wide + kick * Math.abs(Math.cos(clock * 3.2)) * .7 - bumped * .28;
  }

  // ---------- drawing
  function chip(x, k, label, X, Y, act, col = '#fff') {
    if (TOUCH.chip(k, label)) return X;
    const w = Math.ceil(width(k) + width(label)) + 19; dark(x, X, Y, w, 18); const n = key(x, k, X + 4, Y + 3);
    text(x, label, X + n + 8, Y + 12, { col }); if (act) hot.push({ x: X, y: Y, w, h: 18, act }); return X + w + 4;
  }
  const line = (x, s, X, Y, col = C.ink, more = {}) => text(x, s, X, Y, { f: 'txt', col, ...more });
  const para = (x, s, X, Y, w, col = C.ink, lh = 12) => { const rows = wrap(s, w); rows.forEach((l, i) => line(x, l, X, Y + i * lh, col)); return Y + rows.length * lh; };
  /** The box you type into, with a blinking cursor. */
  function entryBox(x, X, Y, w, t) {
    rect(x, '#0c0913', X - 1, Y - 1, w + 2, 22); rect(x, '#fffaf0', X, Y, w, 20);
    const n = text(x, entry, X + 6, Y + 18, { f: 'big', scale: 2, col: C.ink }); if (Math.sin(t * 7) > -.2) rect(x, C.red, X + 7 + n, Y + 3, 2, 14);
  }
  const bigAs = (x, s, X, Y, w, col) => { const k = width(s, 'big') * 2 <= w ? 2 : 1; text(x, s, X, Y - (k === 1 ? 3 : 0), { f: 'big', scale: k, col, align: 'center' }); };

  function draw(x, t) {
    hot.length = 0;
    if (lift === 'board') drawBoard(x, t); else if (mode === 'over') drawOver(x); else { ({ speed: drawSpeed, bell: drawBell, sets: drawSets })[lift](x, t); }
    if (mode === 'ready') text(x, String(count), 104, 110, { f: 'big', scale: 5, align: 'center', col: GOLD, out: '#2a1030', out2: '#ff4f7a' });
    if (talk) drawTalk(x, t);
  }
  function drawTalk(x, t) {
    const p = lot.headAt(), [a, b] = project(camera, p.x, p.y + .5, p.z), rows = wrap(talk.s, 160);
    const Y = Math.max(lift === 'speed' ? 5 : 22, b - rows.length * 11 - 19); bubble(x, rows, lift === 'board' ? a + 10 : 224, Y, a, b, { shown: talk.n });
    if (mode === 'lesson' && steps[step].q && talk.n >= talk.s.length && !entry && Math.sin(t * 6) > 0) return;
    chip(x, 'ENTER', mode === 'lesson' && steps[step].q ? (entry ? 'PUSH' : 'SKIP') : 'NEXT', 8, 203, confirm);
  }
  function drawBoard(x) {
    tape(x, 'THE WEIGHTS ROOM  02:00', 7, 7); if (mode === 'hello') return chip(x, 'Q', 'LEAVE', 338, 203, back, '#d9cfee');
    if (mode === 'skills') return drawSkills(x);
    const best = mine().best, records = [best.speed ? `BEST ${best.speed} REPS` : 'NEW', best.bell ? `BEST ${best.bell} OF 10` : 'NEW', 'FIVE PLATES'];
    LIFTS.forEach((l, i) => { // the one you are looking at stands up; the others wait at floor level, out of the way of the room
      const on = i === at; rise[i] += ((on ? 1 : 0) - rise[i]) * .4; const k = rise[i], X = 8 + i * 129, h = Math.round(lerp(28, 62, k)), Y = Math.round(196 - h - Math.sin(k * Math.PI) * 5);
      ticket(x, X, Y, 126, h, { head: `${i + 1}  ${l.name}`, headCol: on ? C.red : '#5b4a72', col: on ? C.paper : C.paper2 });
      if (k > .8) para(x, l.line, X + 6, Y + 23, 116, C.ink, 11); if (k > .8 || k < .3) text(x, records[i], X + 120, Y + h - 5, { align: 'right', col: on ? '#a01f38' : '#5a4630' });
      hot.push({ x: X, y: Y, w: 126, h, act: () => (on ? choose(i) : (at = i, sfx('move'))) });
    });
    let k = chip(x, 'ENTER', 'LIFT', 8, 204, confirm); k = chip(x, 'LEFT RIGHT', 'LOOK', k, 204); chip(x, 'Q', 'LEAVE', 338, 204, back, '#d9cfee');
  }
  function drawSkills(x) {
    rect(x, 'rgba(12,8,24,.6)', 0, 22, 400, 178); ticket(x, 40, 34, 320, 156, { head: 'HEAVY SETS: WHAT ARE WE TRAINING?' });
    const s = mine();
    skills.forEach((k, i) => {
      const X = 48 + (i % 3) * 102, Y = 54 + Math.floor(i / 3) * 33, on = i === skillAt, level = Math.floor(s.sets[k] || 1), best = s.best[`sets-${k}`];
      rect(x, on ? '#ffe08a' : 'rgba(120,90,40,.14)', X, Y, 100, 29); text(x, k.replace('-', ' '), X + 5, Y + 11, { col: C.ink });
      if (k === W.MIXED) line(x, best ? `best ${best} kg` : 'one of each', X + 5, Y + 24, '#5a4630');
      else { for (let j = 0; j < 5; j++) rect(x, j < level ? PLATE[j === 4 ? 1 : j % 4] : '#c9b68a', X + 5 + j * 6, Y + 15, 4, 9); if (best) line(x, `${best} kg`, X + 95, Y + 24, '#5a4630', { align: 'right' }); }
      hot.push({ x: X, y: Y, w: 100, h: 29, act: () => (on ? goSets(i) : (skillAt = i, sfx('move'))) });
    });
    let k = chip(x, 'ENTER', 'LOAD THE BAR', 8, 204, confirm); chip(x, 'ARROWS', 'CHOOSE', k, 204); chip(x, 'Q', 'BACK', 344, 204, back, '#d9cfee');
  }

  function drawNote(x, Y) {
    if (!note || note.t > (note.how ? 7 : 2.6)) return; const w = Math.ceil(width(note.s, 'txt')) + 12, pop = note.t < .08 ? 2 : 0;
    if (note.how) { // a miss: the answer, and the quick way to it, until you get the next one
      const rows = wrap(note.how, 184), W2 = Math.max(192, w); dark(x, 8, Y - pop, W2, 28 + rows.length * 12, note.col, .95); line(x, note.s, 14, Y + 12 - pop, note.col); text(x, 'QUICK WAY', 14, Y + 23 - pop, { col: '#ffcf4a' }); rows.forEach((l, i) => line(x, l, 14, Y + 35 + i * 12 - pop, '#fff4dc')); return;
    }
    dark(x, 8, Y - pop, w, 16, note.col); line(x, note.s, 14, Y + 12 - pop, note.col);
  }
  const typeChips = (x, label) => { const k = chip(x, 'ENTER', label, 8, 204, confirm); chip(x, '0-9 . - /', 'TYPE', k, 204); };
  function drawSpeed(x, t) {
    const lesson = mode === 'lesson', q = lesson ? steps[step].q : mode === 'play' ? g.q : null, s = Math.ceil(g.left), low = s <= 10 && mode === 'play';
    tape(x, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 7, 7, { col: low ? '#ff6a78' : C.tape }); tape(x, `REPS ${g.reps}`, 38, 7, { col: '#ffb627' });
    if (!lesson) tape(x, `${W.kilos(g.level)} KG`, 393, 7, { align: 'right' }); if (g.streak > 1) tape(x, `${g.streak} IN A ROW`, 340, 7, { align: 'right', col: '#8ff0b8' });
    if (mode === 'ready') return;
    ticket(x, 8, 40, 192, 74, { head: q ? 'PUSH' : 'SPEED BENCH' }); if (q) { bigAs(x, q.text, 104, 78, 180, C.ink); entryBox(x, 16, 87, 176, t); }
    dark(x, 8, 120, 192, 16); text(x, 'BAR', 13, 131, { col: '#d9cfee' }); bar(x, 38, 126, 156, clamp(height), height < .3 ? '#ff5a6a' : height > .7 ? '#4ae08a' : '#ffb627');
    drawNote(x, 142); if (!lesson) typeChips(x, 'PUSH');
  }
  function drawBell(x, t) {
    const lesson = mode === 'lesson', q = lesson ? steps[step].q : mode === 'ready' ? null : g.q, last = mode === 'show' ? g.log.at(-1) : null;
    if (lesson && steps[step].lights) drawLights(x, 32, 8 - Math.floor(clock / .6) % 9);
    tape(x, `BAG ${g.round} OF ${g.rounds}`, 7, 7); tape(x, `LANDED ${g.landed}`, 82, 7, { col: '#ffb627' }); tape(x, `LEVEL ${g.level}`, 393, 7, { align: 'right' });
    if (!q) return;
    ticket(x, 8, 32, 212, 88, { head: 'WHAT COMES NEXT?' }); drawTerms(x, q, last);
    if (!last) entryBox(x, 16, 94, 196, t);
    else text(x, last.right ? 'LANDED' : `IT WAS ${q.answer}`, 114, 109, { f: 'big', align: 'center', col: last.right ? C.green : C.red });
    if (last && !last.right) { ticket(x, 8, 126, 216, 66, { head: 'THE RULE', headCol: '#5b4a72' }); para(x, q.rule, 15, 150, 202); return void chip(x, 'ENTER', 'NEXT BAG', 8, 204, confirm); }
    if (last) { dark(x, 8, 122, 216, 8 + 12 * wrap(q.rule, 202).length, '#8ff0b8'); para(x, q.rule, 15, 134, 202, '#8ff0b8'); return; }
    if (!lesson) { drawLights(x); drawNote(x, 146); typeChips(x, 'HIT'); }
  }
  function drawTerms(x, q, last) {
    const all = [...q.terms, last ? q.answer : '?'], rows = [all.slice(0, 4), all.slice(4)];
    rows.forEach((row, j) => row.forEach((n, i) => text(x, String(n), 35 + i * 52, 67 + j * 18, { f: 'big', scale: String(n).length > 3 ? 1 : 2, align: 'center', col: n === '?' || (last && j === 1 && i === row.length - 1) ? C.red : C.ink })));
  }
  function drawLights(x, Y = 122, left = g.left) {
    const all = W.swingsFor(g.q.level); dark(x, 8, Y, 216, 18); text(x, 'SWINGS', 14, Y + 12, { col: '#d9cfee' });
    for (let i = 0; i < all; i++) rect(x, i < left ? (left <= 3 ? '#ff5a6a' : '#ffcf4a') : '#3a3150', 54 + i * 10, Y + 5, 7, 8);
  }

  function drawSets(x, t) {
    const q = g.q, last = mode === 'show' ? g.log.at(-1) : null, secs = Math.floor(g.secs), target = W.setTarget(q.level);
    tape(x, `PLATE ${g.n} OF ${g.count}`, 7, 7); tape(x, `${g.kg} KG UP`, 393, 7, { align: 'right', col: '#ffb627' }); if (mode === 'lesson') return;
    const rows = wrap(q.prompt, 236), picks = q.choices && !last ? q.choices.map((c, i) => wrap(c, 214)) : [], pickH = picks.reduce((a, p) => a + p.length * 11 + 5, 0);
    const h = 22 + rows.length * 12 + (last ? 0 : q.choices ? pickH + 4 : 30);
    ticket(x, 8, 24, 250, h, { head: `${q.skill.replace('-', ' ')}   ${W.plateKg(q.level)} KG A SIDE` }); let Y = para(x, q.prompt, 15, 47, 236);
    if (last) return drawWorking(x, q, last, 24 + h + 4);
    text(x, `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 252, 33, { align: 'right', col: secs > target ? '#ffd0a0' : C.paper });
    if (!q.choices) { entryBox(x, 15, Y - 5, 150, t); if (q.unit) text(x, q.unit === '$' ? 'IN $' : q.unit, 172, Y + 8, { col: '#5a4630' }); return typeChips(x, 'LIFT'); }
    Y -= 6;
    picks.forEach((p, i) => {
      const ph = p.length * 11 + 3; rect(x, 'rgba(120,90,40,.16)', 14, Y, 238, ph); key(x, String(i + 1), 17, Y + 1); p.forEach((l, j) => line(x, l, 32, Y + 11 + j * 11));
      hot.push({ x: 14, y: Y, w: 238, h: ph, act: () => sendChoice(i) }); Y += ph + 2;
    });
    chip(x, picks.map((_, i) => i + 1).join(' '), 'PICK ONE', 8, 204);
  }
  /** What it was and how to get there, after every question. */
  function drawWorking(x, q, last, Y) {
    const good = last.right, edge = good ? '#8ff0b8' : '#ff9aa8', out = [];
    if (good) out.push([`Up it goes: ${W.showAnswer(q)}`, edge]);
    else { wrap(`It was ${W.showAnswer(q)}. You said ${W.showAnswer(q, last.yours)}.`, 236).forEach(s => out.push([s, edge])); q.steps.forEach(s => wrap(s, 236).forEach(l => out.push([l, '#fff4dc']))); if (q.trap) wrap(q.trap, 236).forEach(l => out.push([l, '#ffcf4a'])); }
    const lh = Math.min(12, Math.floor((200 - Y - 6) / out.length)); dark(x, 8, Y, 250, out.length * lh + 8, edge, .95);
    out.forEach(([s, col], i) => line(x, s, 15, Y + 13 + i * lh, col)); chip(x, 'ENTER', g.n < g.count ? 'NEXT PLATE' : 'RACK IT', 8, 204, confirm);
  }

  // ---------- the review
  function drawOver(x) {
    rect(x, 'rgba(12,8,24,.72)', 0, 0, 400, 225);
    const title = { speed: `${g.reps} ${g.reps === 1 ? 'REP' : 'REPS'}`, bell: `${g.landed} OF ${g.rounds} LANDED`, sets: `${g.kg} KG LIFTED` }[lift];
    text(x, title, 200, 30, { f: 'big', scale: 2, align: 'center', col: GOLD, out: '#2a1030' });
    const sub = result.best ? 'A NEW PERSONAL BEST' : result.old ? `YOUR BEST: ${result.old}` : 'EVERYONE STARTS SOMEWHERE';
    text(x, sub, 200, 44, { align: 'center', col: result.best ? '#8ff0b8' : '#d9cfee' });
    ({ speed: overSpeed, bell: overBell, sets: overSets })[lift](x);
    const k = chip(x, 'ENTER', 'AGAIN', 8, 204, confirm); chip(x, 'Q', 'BACK TO THE BOARD', k, 204, back, '#d9cfee');
  }
  function overSpeed(x) {
    const facts = [`${result.perMinute.toFixed(1)} A MINUTE`, `${Math.round(result.accuracy * 100)}% RIGHT`, `${g.kg} KG IN ALL`, `BEST RUN ${g.bestStreak}`];
    facts.forEach((s, i) => tape(x, s, 56 + i * 96, 50, { align: 'center' }));
    if (!result.slowest.length) return line(x, 'The bar never moved. Type the answer, then press Enter.', 200, 100, '#fff4dc', { align: 'center' });
    result.slowest.forEach((s, i) => {
      const X = 8 + i * 194, q = s.worst.q, r = s.worst; ticket(x, X, 68, 190, 130, { head: `${i ? 'THEN' : 'WORK ON'}: ${W.typeName(s.type)}`, headCol: i ? '#5b4a72' : C.red });
      line(x, s.missed ? `Missed ${s.missed} of ${s.count}. Good is ${s.par.toFixed(0)} s each.` : `${s.secs.toFixed(1)} s each. Good is ${s.par.toFixed(0)} s.`, X + 7, 92, '#5a4630'); let Y = para(x, W.TIPS[s.type], X + 7, 105, 176) + 2;
      text(x, `${q.text}${r.right ? '' : '  (MISSED)'}`, X + 7, Y, { col: '#a01f38' }); Y += 12;
      W.shortcut(q).slice(0, Math.floor((196 - Y) / 11) + 1).forEach((l, j) => line(x, l, X + 7, Y + j * 11));
    });
  }
  function overBell(x) {
    tape(x, `${result.secs.toFixed(0)} S A BAG`, 150, 50, { align: 'center' }); tape(x, `LEVEL ${g.level} NEXT TIME`, 250, 50, { align: 'center' });
    ticket(x, 8, 68, 384, 130, { head: result.missed.length ? 'THE ONES THAT HIT YOU' : 'NOTHING HIT YOU. YOUR SLOWEST BAGS:' }); let Y = 92;
    for (const { q } of result.missed.length ? result.missed : [...g.log].sort((a, b) => b.secs - a.secs).slice(0, 3)) {
      const rows = wrap(q.rule, 368); if (Y + 12 * rows.length > 164) break;
      text(x, `${q.terms.join('  ')}  >  ${q.answer}`, 15, Y, { col: '#a01f38' }); Y = para(x, q.rule, 15, Y + 12, 368) + 3;
    }
    para(x, 'Fast way: write the gaps, then the gaps of the gaps. Still odd? Try every other number, then a times.', 15, 179, 368, '#1d5a3c');
  }
  function overSets(x) {
    ticket(x, 8, 56, 384, 142, { head: `${result.right} OF ${g.count} UP` });
    g.log.forEach(({ q, right, secs, yours }, i) => {
      const Y = 80 + i * 24; rect(x, right ? C.green : C.red, 14, Y - 9, 5, 19); const ask = wrap(q.prompt, 322); line(x, ask.length > 1 ? `${ask[0]}...` : ask[0], 25, Y, C.ink);
      text(x, `${Math.floor(secs)} S`, 384, Y, { align: 'right', col: '#5a4630' });
      const s = right ? `Clean lift: ${W.showAnswer(q)}` : `It was ${W.showAnswer(q)}. You said ${W.showAnswer(q, yours)}.`; // the full working goes to the Film Room
      line(x, wrap(s, 352)[0], 25, Y + 11, right ? '#1d5a3c' : '#8a1f34');
    });
  }
  moveBodies(0, 0, { phase: 0, bar: 0 });
  return scr;
}
