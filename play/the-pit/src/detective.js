// BACKTEST DETECTIVE: an interview room at 2am. People sit down with a strategy that looks brilliant; Cass Andra leans in the dark while you
// find out what is wrong with it. Every number and every curve comes from detective-rules.js. This file is the room, the wall and the talking.
//   args: { level } starts a go at that level. A first visit starts with one worked case.
import { THREE, V, tex, fitted, mat, box, cyl, ball, torus, plane, limb, group, at, OL, bake, fx, point, spot, pool, beam, specks, reseed, rr, rnd, lerp, clamp, project, cam, T, free, put } from './kit.js';
import { make, TEN } from './cast.js';
import { POSES } from './rig.js';
import { text, tape, rect, wrap, width, ticket, bubble, C } from './hud.js';
import { TOUCH } from './touch.js';
import { chip } from './vending.js';
import { _lab } from './audio.js';
import * as D from './detective-rules.js';

const HOT = '#ff6a3d', HOT2 = '#ff9a70', ICE = '#dfe9ff', DIM = '#9db3e6', NAVY = '#0d1636', NIGHT = '#0a1026', EDGE = '#3a539e', pct = D.pct, num = x => String(Math.round(x * 100) / 100), TAU = Math.PI * 2;
const HELLO = ['Come in. Everyone here has a brilliant line. That is what worries me.', 'Sit. The lamp is on, the liars are early.', 'I said it would all go wrong. Tonight I get to check.', 'Four more. They all smile at first.'];
const TALK = { // what each of them says when a test lands, and when you are wrong about them
  moe: { broken: 'Bro. The line. My LINE.', holds: 'Told you. Moon.', hurt: 'Bro, that was my real one.', caught: 'OK. But it FELT real.' },
  lenny: { broken: 'Ha. Funny. The wall must be faulty.', holds: 'See? Lunch is on me.', hurt: 'The one time. The ONE time.', caught: 'Let us not put that in writing.' },
  nano: { broken: 'That is... rerun it. Rerun it.', holds: 'Obviously.', hurt: 'It was clean. I checked. Twice.', caught: 'Fine. It was a time bug.' },
  polly: { broken: 'But it fitted! It fitted so WELL!', holds: 'Ooh, lovely. Can I keep that chart?', hurt: 'I even left the bad days in...', caught: 'I will add a footnote.' },
  jack: { broken: 'WHO TOUCHED MY LINE?', holds: 'HA! STILL GOT IT.', hurt: 'Forty years. Never fiddled a ticket.', caught: 'We called it something else in my day.' },
  max: { broken: 'I KNEW it. I knew it. I said so.', holds: 'It held. Do not touch it.', hurt: 'I checked it nine times...', caught: 'Take it away. Lock it up.' },
  lemma: { broken: 'Oh. That is my mistake, not the wall.', holds: 'Thank you. I thought so.', hurt: 'But I showed my working.', caught: 'I will write it out ten times.' },
  river: { broken: 'Good read. Annoying.', holds: 'Your move.', hurt: 'That was the nuts, and you folded.', caught: 'You had me from the first line.' },
};
const SAYS = { // what a test found, in words. after a break, then after it holds
  wait: ['Take away the head start and it has nothing.', 'A day late, and it still works.'], fees: ['The fees eat all of it.', 'It can pay its fees.'], dead: ['The bust firms were missing. Now they are back.', 'Nobody was missing.'],
  best: ['One day was carrying the whole thing.', 'It never needed that day.'], back: ['There it is. The bill for all those quiet years.', 'The early years hold up.'], years: ['New years, no money. It was luck.', 'Works on years it never saw.'],
  tried: ['Luck does this well with that many tries.', 'Better than luck would do.'], size: ['His own order moves the price against him.', 'The shares are big enough for the order.'],
};
const sit = { hip: .62, L: [.34, .98, .62], R: [-.34, .98, .62], fL: [.2, 0, .55], fR: [-.2, 0, .55], knee: 1 };
const MOOD = {
  calm: [{ ...sit, L: [.2, 1.0, .66], R: [-.2, 1.0, .66] }, 'idle'], smug: [{ ...sit, L: [-.14, 1.04, .42], R: [.14, .98, .42], bend: [.3, -.06, .08], lean: -.12, nod: -.12, tilt: .05 }, 'smug'], talk: [{ ...sit, L: [.42, 1.12, .6], R: [-.2, 1.0, .64], lean: .06 }, 'idle'],
  sweat: [{ ...sit, L: [.24, 1.0, .64], R: [-.3, 1.42, .5], bend: [.2, -.1, 0], lean: .02, tilt: -.08, nod: .05 }, 'worry'], caught: [{ ...sit, L: [.36, 1.36, .4], R: [-.36, 1.36, .4], bend: [.22, -.12, .05], lean: .12, nod: .26 }, 'shock'], hurt: [{ ...sit, L: [.12, .98, .62], R: [-.12, .98, .62], lean: .04, tilt: .16, nod: .3 }, 'tired'],
};

// ---------- the room
const TW = 512, TH = 200, WALL = { x: 1.42, y: 1.9, z: -2.9, w: 4.7, h: 1.84 };
function room() {
  reseed(77); const g = new THREE.Group(), wallTex = T.concrete(['#24305c', '#273462', '#222d56']);
  g.add(plane(18, 12, mat('#fff', { map: T.check('#1c2550', '#141b3e', 16) }), 0, 0, 0, [-Math.PI / 2, 0, 0]), plane(18, 6.4, mat('#fff', { map: wallTex }), 0, 3.2, -3));
  g.add(plane(12, 6.4, mat('#fff', { map: wallTex }), -4.3, 3.2, 1, [0, Math.PI / 2, 0]), plane(12, 6.4, mat('#fff', { map: wallTex }), 5.2, 3.2, 1, [0, -Math.PI / 2, 0]));
  g.add(OL(group(box(9.6, .9, .1, '#1b2450', .4, .45, -2.92), box(9.6, .07, .16, '#3a4a8a', .4, .92, -2.9)), true)); // panelling
  for (const x of [-4.1, -1.35, 4.35]) g.add(OL(box(.24, 6.4, .24, '#1a2248', x, 3.2, -2.9), true)); g.add(OL(group(limb([-4.2, 3.75, -2.6], [5.2, 3.75, -2.6], .08, .08, '#33427e', 7), limb([-4.2, 3.95, -2.45], [5.2, 3.95, -2.45], .05, .05, '#4a5a9a', 6)), true));
  // the window: the sign over the road, seen through blinds
  g.add(OL(group(box(1.9, .1, .2, '#34437e', -2.72, 1.2, -2.86), box(1.9, .12, .24, '#4a5a9a', -2.72, 3.1, -2.84), box(.1, 1.9, .16, '#34437e', -3.66, 2.15, -2.86), box(.1, 1.9, .16, '#34437e', -1.78, 2.15, -2.86)), true));
  g.add(OL(group(...Array.from({ length: 13 }, (_, i) => box(1.76, .075, .06, i === 7 ? '#5a6cb4' : '#3f4f92', -2.72, 1.32 + i * .138, -2.74, [.5, 0, i === 7 ? .05 : 0])), limb([-3.4, 3.1, -2.7], [-3.4, 1.15, -2.7], .008, .008, '#8fa0dc', 3)), true));
  // the table: paper, a cup, a tape recorder, and one hot folder
  g.add(OL(group(box(2.5, .1, 1.1, '#2f3f7c', -.75, .84, .5), box(2.52, .03, 1.12, '#6478c0', -.75, .885, .5), box(.1, .8, .9, '#1c2650', -1.88, .4, .5), box(.1, .8, .9, '#1c2650', .38, .4, .5))), OL(group(cyl(.075, .06, .15, 9, '#e6ecff', -1.62, .975, .55), torus(.05, .015, '#e6ecff', -1.54, .98, .55, [0, 0, 0], 8), cyl(.066, .066, .02, 9, '#3a2220', -1.62, 1.045, .55)), true));
  g.add(OL(group(box(.4, .02, .3, '#e8edff', -.8, .915, .72, [0, .1, 0]), box(.4, .02, .3, '#cfd9ff', -.72, .932, .7, [0, -.14, 0]), box(.42, .03, .3, HOT, -.18, .92, .8, [0, .2, 0]), box(.5, .16, .32, '#20284e', .12, .98, .36), box(.44, .02, .1, '#8fa0dc', .12, 1.065, .46)), true));
  // a chair back, a filing cabinet, a plant that gave up, the pinned board with string
  g.add(OL(group(box(.72, .8, .08, '#1a2248', -1.05, 1.0, -.62), box(.07, 1.1, .07, '#4a5a9a', -1.4, .75, -.62), box(.07, 1.1, .07, '#4a5a9a', -.7, .75, -.62), box(.6, .08, .6, '#1a2248', -1.05, .52, -.3)), true));
  g.add(OL(group(box(.72, 1.5, .6, '#33437e', 4.55, .75, -2.3), ...[.3, .75, 1.2].flatMap(y => [box(.6, .38, .02, '#40529a', 4.55, y, -1.99), box(.2, .04, .04, '#aebcf0', 4.55, y + .06, -1.96)])), true), OL(group(cyl(.14, .1, .22, 8, '#4a5a9a', 4.5, 1.62, -2.3), limb([4.5, 1.7, -2.3], [4.32, 2.0, -2.2], .012, .008, '#5a7a7a', 4), limb([4.5, 1.7, -2.3], [4.72, 1.9, -2.3], .012, .008, '#5a7a7a', 4), ball(.05, '#6a8a80', 4.3, 1.98, -2.2, [1.6, .6, 1], 5, 4), ball(.05, '#6a8a80', 4.74, 1.88, -2.3, [1.6, .6, 1], 5, 4)), true));
  g.add(plane(1.5, 1.05, fitted(tex(60, 42, x => { x.fillStyle = '#4a3a4e'; x.fillRect(0, 0, 60, 42); x.fillStyle = '#5a4860'; for (let i = 0; i < 60; i++) x.fillRect(rnd() * 60 | 0, rnd() * 42 | 0, 1, 1); for (const [a, b, c] of [[4, 5, '#e8edff'], [22, 3, '#cfd9ff'], [42, 7, '#e8edff'], [8, 25, '#cfd9ff'], [30, 24, '#e8edff'], [46, 26, '#cfd9ff']]) { x.fillStyle = c; x.fillRect(a, b, 11, 12); x.fillStyle = '#6a7ab8'; x.fillRect(a + 2, b + 3, 7, 1); x.fillRect(a + 2, b + 6, 5, 1); } x.strokeStyle = HOT; x.lineWidth = 1; x.beginPath(); x.moveTo(9, 6); x.lineTo(28, 5); x.lineTo(47, 9); x.lineTo(36, 26); x.lineTo(13, 27); x.lineTo(52, 28); x.stroke(); })), -4.24, 2.0, .2, [0, Math.PI / 2, 0]));
  return bake(g);
}
/** The overhead projector: a glowing box on a trolley, an arm, and a mirror that throws the line at the wall. */
const projector = () => bake(OL(group(box(.9, .05, .7, '#33437e', 0, .62, 0), ...[[-.4, -.3], [.4, -.3], [-.4, .3], [.4, .3]].map(([x, z]) => box(.05, .62, .05, '#4a5a9a', x, .31, z)), box(.7, .3, .56, '#cfd9ff', 0, .8, 0), box(.58, .02, .44, mat('#ffe9d8', { glow: 1.6 }), 0, .96, 0), limb([.3, .9, .2], [.3, 1.62, .2], .025, .025, '#8fa0dc', 6), limb([.3, 1.6, .2], [0, 1.6, 0], .025, .02, '#8fa0dc', 6), box(.24, .13, .2, '#2a3870', 0, 1.6, 0), cyl(.07, .08, .1, 9, '#aebcf0', 0, 1.5, 0), box(.2, .02, .2, mat('#fff2e6', { glow: 1 }), 0, 1.71, -.06, [-.7, 0, 0])), true));
/** Cass, off duty: no sign tonight, a long coat and a hat. */
const cassCoat = () => make('cass', { hands: 'bare', x: [], pose: 'idle', top: '#33407a', sleeve: '#33407a', legs: '#161b38', topTex: undefined, add: ({ body, head, r }) => {
  const coat = '#33407a', trim = '#1f2950', c = cyl(.27, .43, .86, 10, coat, 0, -.24, 0); c.scale.z = .84; body.add(c, cyl(.262, .275, .09, 10, trim, 0, .1, 0), box(.09, .08, .04, HOT, 0, .1, .23), box(.025, .8, .02, trim, 0, -.24, .33, [-.14, 0, 0]));
  for (const s of [1, -1]) body.add(box(.14, .3, .05, trim, s * .12, .47, .235, [-.1, s * .3, s * .32]), box(.2, .16, .08, coat, s * .17, .68, .06, [0, s * .5, s * -.4])); for (const y of [.02, -.2, -.42]) body.add(ball(.022, '#8fa0dc', .07, y, .3 - y * .13, 1, 5, 4));
  const hat = group(cyl(r * 1.02, r * 1.12, .24, 12, trim, 0, r * .98, -.02), cyl(r * 1.13, r * 1.13, .06, 12, HOT, 0, r * .74, -.02), cyl(r * 1.7, r * 1.66, .035, 14, trim, 0, r * .66, .0)); hat.rotation.x = -.1; hat.rotation.z = .06; head.add(hat);
} });

export function createDetective(ctx, args = {}) {
  const { sfx, save } = ctx, hot = [], scene = new THREE.Scene(), camera = cam(34, [0, 1.6, 6], [0, 1.4, 0]);
  const mine = () => save.data.rooms.detective || {}, keep = change => save.put({ rooms: { ...save.data.rooms, detective: { ...mine(), ...change } } }), top = () => mine().level || 1;
  // ---------- light: the swinging lamp, the sign in the window, the wall
  const shade = new THREE.Group(), LX = -.98, LZ = .1, HANG = 4.5;
  shade.add(bake(OL(group(new THREE.Mesh(new THREE.CylinderGeometry(.12, .5, .3, 14, 1, true), mat('#d94a22', { side: 2 })), ball(.13, mat('#ffe9c8', { glow: 3 }), 0, -.09, 0, 1, 8, 6), cyl(.06, .12, .12, 8, '#20284e', 0, .2, 0), limb([0, .2, 0], [0, 2.3, 0], .016, .016, '#0a1026', 5)), true)), fx(beam([0, -.12, 0], [0, -2.05, 0], .44, 1.45, '#ffb98a', .17)));
  shade.children.forEach(o => { o.position.y = -(HANG - 2.92); }); shade.position.set(LX, HANG, LZ);
  const lamp = spot('#ffc79a', 32, [LX, 3.35, 2.3], [LX, .95, -.1], .6, true, .65), sign = fx(plane(1.76, 1.8, new THREE.MeshBasicMaterial({ map: tex(44, 45, x => { x.fillStyle = '#1a2560'; x.fillRect(0, 0, 44, 45); for (let i = 0; i < 40; i++) { x.fillStyle = ['#33479a', '#6a84d8', '#ffb98a'][rnd() * 3 | 0]; x.fillRect(rnd() * 43 | 0, rnd() * 44 | 0, 1, 2); } x.fillStyle = HOT; x.font = '11px "Press Start 2P"'; x.fillText('BAR', 6, 22); x.fillRect(5, 27, 34, 2); x.fillRect(5, 7, 34, 2); x.font = '8px "Press Start 2P"'; x.fillText('2AM', 10, 39); }, 1.76, 1.8), color: '#fff' }), -2.72, 2.15, -2.95));
  const neon = point(HOT, 9, -2.9, 2.2, -1.9, 6), wallLight = point('#8fb0ff', 4, 1.6, 1.9, -1.9, 6);
  // ---------- the money curve on the wall
  const paint = document.createElement('canvas'); paint.width = TW; paint.height = TH; const px = paint.getContext('2d'), film = new THREE.CanvasTexture(paint); film.colorSpace = THREE.SRGBColorSpace; film.minFilter = film.magFilter = THREE.LinearFilter; film.generateMipmaps = false;
  const wall = fx(new THREE.Mesh(new THREE.PlaneGeometry(WALL.w, WALL.h), new THREE.MeshBasicMaterial({ map: film }))); wall.position.set(WALL.x, WALL.y, WALL.z); wall.layers.set(0);
  const box3 = projector(); box3.position.set(1.95, 0, 1.0); box3.rotation.y = -.25; const ray = fx(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#a8c0ff', transparent: true, opacity: .055, blending: THREE.AdditiveBlending, depthWrite: false, side: 2 })));
  { const o = [1.95, 1.72, .95], c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [WALL.x + a * WALL.w / 2, WALL.y + b * WALL.h / 2, WALL.z + .02]), v = []; for (let i = 0; i < 4; i++) v.push(...o, ...c[i], ...c[(i + 1) % 4]); ray.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); }
  const reels = [-.1, .1].map(x => { const m = bake(OL(group(cyl(.075, .075, .02, 10, '#cfd9ff', 0, 0, 0), box(.13, .024, .025, '#20284e', 0, .003, 0)), true)); m.position.set(.12 + x, 1.07, .32); return m; });
  const cass = cassCoat(); cass.root.position.set(-2.2, 0, -.75); cass.root.rotation.y = .5; const LEAN = { L: [.27, .72, .2], R: [-.27, .72, .2], bend: [.26, 0, -.06], tilt: -.07, nod: .04 }, NOTE = { L: [.27, .72, .2], R: [-.34, 1.24, .56], bend: [.2, -.06, 0], tilt: -.04 }; cass.pose(LEAN);
  const drip = pool(LX, .02, .5, 1.7, '#ffb98a', .24); scene.add(room(), shade, lamp, sign, neon, wallLight, wall, box3, ray, ...reels, cass.root, drip, new THREE.HemisphereLight('#5a72d8', '#241c40', .95), point('#ffb890', 2.6, -.8, 1.45, 1.9, 4), point('#5a7aff', 7, 2.6, 2.2, 3.6, 9), specks(44, [-2.4, .8, .8, 2.6, -.8, 1.4], ['#ffd0a8', '#ffb98a'], .022, .55)); scene.fog = new THREE.Fog('#0a1026', 9, 22);
  let man = null, coming = 1; const seat = key => { if (man) { scene.remove(man.root); const g = new THREE.Group(); g.add(man.root); free(g); man = null; } if (!key) return; man = make(key, { hands: 'bare', pose: MOOD.calm[0] }); man.key = key; man.root.position.set(1.7, 0, -.75); man.root.rotation.y = -1.45; coming = 0; man.pose('idle').walk(1); man.root.scale.setScalar(key === 'lemma' ? 1.12 : 1); scene.add(man.root); };
  let mood = 'calm'; const feel = m => { mood = m; if (coming < 1) return; man?.pose(MOOD[m][0], 9); man?.face(MOOD[m][1]); };

  // ---------- a go
  let mode = 'menu', level = args.level || top(), row = 0, plan = [], nth = 0, c = null, left = 3, asked = [], sel = 0, view = null, before = null, k = 1, said = [], out = null, why = '', nag = 0, sum = null, typed = '', marks = [], exact = [], age = 0, now = 0, guide = null, step = 0, first = false, from = 'menu', page = 0, earned = null, test = null, calls = 0, hits = 0, zoom = 0, line = '', n = 0, who = 'cass', firstPick = null, jolt = 0, shake = 0, flash = 0, wide = true;
  const say = (s, by = 'cass') => { line = by === 'cass' ? his(s) : s; n = 0; who = by; }, typing = () => n < line.length, any = a => a[Math.random() * a.length | 0], tray = () => D.trayFor(level), list = () => [...tray(), 'clean'];
  const nameOf = key => TEN[key].name.split(' ').at(key === 'polly' ? 1 : key === 'jack' ? 1 : key === 'moe' ? 1 : 0), SHE = ['nano', 'polly', 'lemma'], his = s => (SHE.includes(c?.who) ? s.replace(/\bhe\b/g, 'she').replace(/\bHe\b/g, 'She').replace(/\bHE\b/g, 'SHE').replace(/\bhis\b/g, 'her').replace(/\bHis\b/g, 'Her').replace(/\bHIS\b/g, 'HER').replace(/\bhim(self)?\b/g, 'her$1').replace(/\bHIM\b/g, 'HER') : s);
  function begin() { first = !mine().taught; const seed = (args.seed ?? ctx.seed) + (mine().goes || 0) * 7717; if (first) level = 1; plan = D.planGo(level, seed % 1000003, first); nth = 0; marks = []; exact = []; calls = hits = 0; sfx('door'); next(); }
  function next() {
    if (nth >= plan.length) return finish(); c = D.makeCase(plan[nth]); left = D.questionsFor(level); asked = []; sel = 0; said = []; out = sum = null; typed = ''; firstPick = null; guide = first && nth === 0 ? steps() : first && nth === 1 ? nudge() : null; step = 0;
    seat(c.who); feel('talk'); show(c.own); before = null; k = 1; mode = 'pitch'; wide = true; age = 0; say(`${c.opener} ${c.pitch}`, c.who); sfx('step'); cass.pose(LEAN);
  }
  const steps = () => { const o = c.own; return [
    { mark: 'wall', say: `This is a BACKTEST: what his rule would have made on old prices. £100 turned into £${Math.round(o.curve.at(-1))}. Lovely, isn't it? That's what worries me.` },
    { mark: 'figures', say: `${pct(o.year)} a year is the speed. SHARPE is yearly gain over yearly wobble (standard deviation). 1 is good. ${o.sharpe.toFixed(1)} is a smell. WORST FALL is the biggest drop from a top.` },
    { lines: [0, 1], say: 'His rule sheet. The clue is always on it, in plain words. Read lines 1 and 2, slowly. When does he know? What does he pay?' },
    { lines: [0, 1], say: "He finds out who won at the END of Monday. He pays the price from the START of Monday. He has tomorrow's paper." },
    { lines: [2, 3], say: 'Lines 3 and 4 are fine. Firms that went bust still count, and a VERSION is one go at the rule. One or two is fine. A hundred would find a lucky one.' },
    { lines: [4], say: `Last line. One TRADE is the whole pot bought or sold, and costs 0.05%. ${c.P.trades} of them is ${num(c.P.trades * .05)}% a year${c.P.counted ? ', already taken off' : '. He forgot. It still survives'}.` },
    { ask: 'wait', say: "Now prove it. WAIT A DAY keeps his picks, but he pays the next day's price. Press ENTER, and watch the wall." }]; };
  const nudge = () => [{ lines: [0, 1, 2, 3, 4], say: `Your turn. You have ${left} questions. Read all five lines first: a good reader spends one, and spare questions earn marks.` }, { say: 'And some of them are honest. Accuse an honest one and it costs you. Not everyone is lying. I checked.' }];
  function show(run) { view = run; draw(); }
  // before the wall moves: what do you think it will do? Guessing first is how a test teaches you something either way
  const CALLS = [['broken', 'IT BREAKS', 'The money was never there.'], ['weaker', 'WEAKER', 'He keeps some of it, not all.'], ['holds', 'IT HOLDS', 'Nothing much changes.']];
  function ask(t) { if (asked.find(a => a.test === t) || left < 1 || (first && nth === 0)) return run(t); test = t; mode = 'call'; sel = 0; age = 0; guide = null; sfx('select'); cass.pose(LEAN); say(t === 'tried' ? 'Two hundred random rules. Is his any better than the luckiest of them? Say it before you see it.' : `${D.TRAY[t].name[0]}${D.TRAY[t].name.slice(1).toLowerCase()}. What will it do to him? Say it before you see it.`); }
  function call(i) { const was = CALLS[i][0]; calls++; run(test); view.said = was; view.hit = was === view.state; if (view.hit) hits++; }
  function run(t) {
    const old = asked.find(a => a.test === t); if (old) { before = c.own; view = old; k = .999; mode = 'run'; age = 0; return void sfx('select', { vol: .5 }); } if (left < 1) return void sfx('back'); const q = D.probe(c, t); left--; asked.push(q); before = c.own; view = q; k = 0; mode = 'run'; age = 0; sfx('projector', { vol: .8 }); jolt = 1; guide = null; feel(q.broken ? 'sweat' : 'smug');
    const a = pct(c.own.year), b = pct(q.year); q.line = t === 'tried' ? `He tried ${c.P.tried}. The luckiest of ${c.P.tried} random rule${c.P.tried > 1 ? 's makes' : 's makes'} about ${pct(q.luck)} a year. He makes ${a}. ${SAYS.tried[q.broken ? 0 : 1]}` : t === 'fees' && c.P.counted ? 'He had already taken them off. Nothing changes.' : t === 'dead' && !q.broken ? 'His list already had the failures in. Nothing changes.' : `${a === b ? `Still ${a} a year.` : `${a} a year is now ${b}.`} ${q.state === 'weaker' ? 'Weaker, but alive.' : SAYS[t][q.broken ? 0 : 1]}`;
  }
  function settle() { const q = view; k = 1; draw(); sfx(q.broken ? 'stamp' : 'tick', { vol: .8 }); if (q.broken) { feel('caught'); shake = .5; flash = .3; cass.face('happy', 2); } else feel('smug'); say(TALK[c.who][q.broken ? 'broken' : 'holds'], c.who); }
  function accuse(id) {
    if (level >= 5 && id !== 'clean' && !said.length && mode === 'accuse') { said = [id]; mode = 'second'; sel = 0; say('Anything else? Some of them do it twice.'); return sfx('confirm'); }
    if (id !== 'clean' && id !== 'all') said = [...said, id]; out = D.mark(c, said, { used: asked.length }); mode = 'verdict'; age = 0; before = null; why = wrongId() ? D.whyNot(c, wrongId()) : ''; const L = TALK[c.who], guilty = c.flaws.map(f => D.FLAWS[f]);
    exact.push(out.exact); const seen = { ...(mine().found || {}) }; if (out.hit) for (const f of said) if (c.flaws.includes(f)) seen[f] = (seen[f] || 0) + 1; if (out.exact && !c.flaws.length) seen.clean = (seen.clean || 0) + 1; keep({ found: seen });
    if (out.exact) { sfx('levelup', { vol: .6 }); feel(c.flaws.length ? 'caught' : 'smug'); say(c.flaws.length ? L.caught : any(['Thank you. Nobody ever says that.', 'Told you. I will be at the snacks.', 'Honest? Me? I must ring my mum.', 'You read it. You really read it.']), c.who); }
    else { sfx('sad', { vol: .7 }); shake = .4; if (!c.flaws.length) { feel('hurt'); say(L.hurt, c.who); } else { feel('smug'); say(out.hit ? 'Half of it. I will settle for half.' : said.length ? any(['Not that. But keep going, I am enjoying it.', 'Wrong drawer. Nice try.', 'Cold. Very cold. May I go?']) : 'Clean? Me? ...Yes. Clean. Goodbye.', c.who); }
      ctx.miss?.({ skill: 'stats', q: `Rule sheet: ${c.sheet[c.clue[0] ?? 0]} What is wrong with it?`.slice(0, 90), yours: (said.map(s => D.FLAWS[s].name).join(', ') || 'CLEAN').slice(0, 30), right: (guilty.map(g => g.name).join(', ') || 'CLEAN').slice(0, 30), why: (guilty[0] ? `${guilty[0].proper}: ${guilty[0].def} ${his(why)}` : c.odd || 'It survives every test, for a plain reason.').slice(0, 160) }); }
    if (c.flaws.length) { const f = c.flaws.find(q => asked.some(a => a.test === q)) || c.flaws[0]; view = D.probe(c, f); before = c.own; k = asked.some(a => a.test === f) ? 1 : 0; draw(); } // show the proof on the wall, whether or not he asked for it
  }
  const wrongId = () => (out && !out.exact ? (said.length ? said.find(s => !c.flaws.includes(s)) : c.flaws.length ? 'clean' : null) : null);
  function sums() { sum = D.sumFor(c); typed = ''; mode = 'sum'; feel(mood === 'hurt' ? 'hurt' : 'calm'); say('One sum before he goes.'); sfx('paper'); }
  function tell() { const v = parseFloat(typed); if (!Number.isFinite(v)) { nag = 1.6; return void sfx('back'); } const ok = D.near(v, sum.answer); sum.ok = ok; sum.given = v; mode = 'told'; sfx(ok ? 'combo' : 'back'); say(ok ? any(['Yes.', 'Quick. I like quick.', 'Right. Sadly.']) : 'No. Look.'); if (!ok) ctx.miss?.({ skill: 'market', q: sum.ask.slice(0, 90), yours: num(v), right: num(sum.answer), why: sum.why.slice(0, 160) }); }
  const missed = () => D.FLAWS[c.flaws.find(f => !said.includes(f)) || c.flaws[0]]; // teach the one that got away
  function lesson() { mode = 'lesson'; if (!mine().taught) keep({ taught: 1 }); marks.push(D.mark(c, said, { used: asked.length, sum: sum.ok }).marks); cass.pose(NOTE); say((missed() || D.CLEAN).spot); sfx('paper'); }
  function finish() {
    const good = exact.filter(Boolean).length, was = level; earned = D.pay(marks); earned.coins += hits; level = D.nextLevel(level, good); keep({ level: Math.max(top(), level), last: level, goes: (mine().goes || 0) + 1, taught: 1, best: Math.max(mine().best || 0, good) });
    ctx.record({ ...earned, best: { detective: good } }); mode = 'end'; wide = true; seat(null); c = view = before = null; draw(); cass.pose(LEAN); earned.good = good; earned.up = level - was; sfx(good >= 3 ? 'levelup' : 'paper'); say(good === 4 ? 'All four. I have never been so nearly cheerful.' : good === 3 ? 'Three. The other one is telling everybody about you.' : good === 2 ? 'Two. Read the sheet before you touch a button. It is all on the sheet.' : 'They walked. Do not guess. Read WHEN he knew and WHAT he paid, line by line.'); if (calls) line += ` You called ${hits} of ${calls} tests before you saw them.`;
  }

  // ---------- painting the wall
  function draw() {
    const x = px, q = view; x.fillStyle = '#101c4a'; x.fillRect(0, 0, TW, TH); const L = 14, R = TW - 14, B = TH - 34, U = 40, g = x.createRadialGradient(TW / 2, TH / 2, 20, TW / 2, TH / 2, TW * .62); g.addColorStop(0, 'rgba(90,120,230,.42)'); g.addColorStop(1, 'rgba(20,30,90,0)'); x.fillStyle = g; x.fillRect(0, 0, TW, TH);
    if (!q) { film.needsUpdate = true; return; } const more = q.test === 'years', older = q.test === 'back', yrs = more || older ? 8 : 4, off = more ? 4 : 0;
    const own = c.own.curve, cur = more ? q.curve.map(v => v * own.at(-1) / 100) : q.curve, all = [[cur, off]]; if (before && !older) all.push([own, 0]); if (q.swarm) all.push(...q.swarm.rules.map(s => [s.line, 0]));
    let hi = 0, lo = 1e9; for (const [a] of all) for (const v of a) { if (v > hi) hi = v; if (v < lo) lo = v; } lo = Math.min(lo, 96); const at = yr => L + (R - L) * yr / yrs, up = v => B - (B - U) * (v - lo) / (hi - lo);
    x.strokeStyle = 'rgba(150,175,255,.28)'; x.lineWidth = 1.5; for (let i = 0; i <= yrs; i++) { x.beginPath(); x.moveTo(at(i), U - 8); x.lineTo(at(i), B); x.stroke(); } x.setLineDash([5, 5]); x.beginPath(); x.moveTo(L, up(100)); x.lineTo(R, up(100)); x.stroke(); x.setLineDash([]);
    const trace = (a, start, col, w, upto = 1) => { const m = a.length - 1, len = q.swarm && m < 200 ? 4 : m / D.DAYS; x.strokeStyle = col; x.lineWidth = w; x.lineJoin = 'round'; x.beginPath(); const jump = Math.max(1, Math.floor(m / 260)); let X = 0, Y = 0; for (let i = 0; i <= m * upto; i += jump) { X = at(start + i / m * len); Y = up(a[i]); i ? x.lineTo(X, Y) : x.moveTo(X, Y); } if (upto >= 1) { X = at(start + len); Y = up(a[m]); x.lineTo(X, Y); } x.stroke(); return [X, Y]; };
    if (q.swarm) { q.swarm.rules.forEach((s, i) => { if (i < 200 * Math.min(1, k * 1.6)) trace(s.line, 0, 'rgba(150,180,255,.2)', 1.3); }); const Y = up(100 * (1 + q.luck) ** 4); if (k > .7) { x.strokeStyle = '#e8edff'; x.lineWidth = 3; x.setLineDash([9, 6]); x.beginPath(); x.moveTo(at(2.6), Y); x.lineTo(R, Y); x.stroke(); x.setLineDash([]); } }
    if (before && !older && !q.swarm) trace(own, 0, more ? HOT : '#7f9cf0', more ? 5 : 3.5);
    const w = 5.5, e = q.swarm ? 1 : k, end = trace(cur, off, q.broken && k >= 1 && !q.swarm ? '#ffd9c4' : HOT, w, e); if (k < 1 || !before) { x.fillStyle = '#fff'; x.beginPath(); x.arc(end[0], end[1], 6, 0, TAU); x.fill(); }
    if (older && k > .5) { x.strokeStyle = '#e8edff'; x.lineWidth = 3; x.setLineDash([4, 5]); x.beginPath(); x.moveTo(at(4), U - 8); x.lineTo(at(4), B); x.stroke(); x.setLineDash([]); } film.needsUpdate = true;
  }
  const spotOn = (yr, yrs) => project(camera, WALL.x - WALL.w / 2 + WALL.w * (14 + (TW - 28) * yr / yrs) / TW, WALL.y - WALL.h / 2 + .1, WALL.z);
  function wallWords(x) { // read off the wall, but drawn sharp
    if (!view || !c) return; const q = view, yrs = ['years', 'back'].includes(q.test) ? 8 : 4, y0 = q.test === 'back' ? 1 : 5, [X0, Y0] = project(camera, WALL.x - WALL.w / 2, WALL.y + WALL.h / 2, WALL.z), [X1, Y1] = project(camera, WALL.x + WALL.w / 2, WALL.y - WALL.h / 2, WALL.z), dn = wide ? Y1 - 3 : Math.min(Y1 - 3, 90);
    for (let i = 0; i < yrs; i++) { const [X] = spotOn(i + .5, yrs); text(x, yrs === 8 ? y0 + i : `YEAR ${y0 + i}`, X, dn, { col: i + y0 < 5 || i + y0 > 8 ? HOT2 : DIM, align: 'center', out: NIGHT }); }
    const f = q.test && q.test !== 'tried' && k >= 1 ? q : c.own, lit = guide?.[step]?.mark === 'figures' && Math.sin(now * 7) > -.3; let X = Math.max(4, X0 + 6); const Y = Math.max(14, Y0 + 13);
    const big = f !== c.own ? (pct(f.year) === pct(c.own.year) ? `STILL ${pct(f.year)}` : `${pct(c.own.year)} > ${pct(f.year)}`) : pct(f.year); X += text(x, big, X, Y + 2, { f: 'big', col: f.broken ? '#fff' : HOT2, out: NIGHT, out2: lit ? HOT : undefined }) + 5; X += text(x, 'A YEAR', X, Y, { col: ICE, out: NIGHT }) + 12; if (wide) return; X += text(x, `SHARPE ${f.sharpe.toFixed(1)}`, X, Y, { col: lit ? '#fff' : ICE, out: lit ? HOT : NIGHT }) + 12; if (f === c.own && X < 330 && !wide) text(x, `WORST FALL ${f.fall < .01 ? '1%' : pct(f.fall)}`, Math.min(X, X1 - 4 - width(`WORST FALL ${f.fall < .01 ? '1%' : pct(f.fall)}`)), Y, { col: DIM, out: NIGHT });
    if (q.swarm && k > .75) { const s = `LUCK OF ${c.P.tried}: ${pct(q.luck)}`; tape(x, s, X1 - 5, Y + 6, { align: 'right', col: '#e8edff' }); }
  }

  // ---------- panels
  const panel = (x, X, Y, w, h, edge = EDGE) => { rect(x, 'rgba(4,7,20,.55)', X + 2, Y + 3, w, h); rect(x, NIGHT, X - 1, Y - 1, w + 2, h + 2); rect(x, edge, X, Y, w, h); rect(x, NAVY, X + 1, Y + 1, w - 2, h - 2); rect(x, 'rgba(150,180,255,.07)', X + 1, Y + 1, w - 2, 12); };
  const PX = 252, PY = 98, PW = 143, PH = 105;
  function sheet(x) {
    ticket(x, 5, PY, 241, PH, { head: `${nameOf(c.who)}'S RULES`, headCol: '#24377c' }); text(x, `CASE ${nth + 1} OF ${plan.length}`, 240, PY + 9, { col: '#dfe9ff', align: 'right' }); let y = PY + 23; const G = guide?.[step]?.lines, clue = ['verdict', 'sum', 'told'].includes(mode) ? c.clue : null, rows = c.sheet.map(s => wrap(his(s), 216)), total = rows.reduce((a, r) => a + r.length, 0), lh = total > 7 ? 10.2 : 11, gap = clamp((84 - total * lh) / 5, 0, 4.5);
    rows.forEach((r, i) => { const on = G?.includes(i) || clue?.includes(i); if (on) { rect(x, clue ? '#ffb599' : '#ffe08a', 9, y - 9, 233, r.length * lh + 1); rect(x, HOT, 9, y - 9, 2.5, r.length * lh + 1); } text(x, i + 1, 14, y, { col: '#a8431f' }); r.forEach(l => { text(x, l, 24, y, { f: 'txt', col: C.ink }); y += lh; }); y += gap; });
  }
  function lamps(x) { const W1 = 34 + D.questionsFor(level) * 15 + 38; rect(x, NIGHT, PX + 5, PY - 7, W1, 13); rect(x, EDGE, PX + 6, PY - 6, W1 - 2, 11); text(x, 'ASK', PX + 10, PY + 3, { col: '#fff' }); for (let i = 0; i < D.questionsFor(level); i++) { rect(x, NIGHT, PX + 32 + i * 15, PY - 5, 11, 9); rect(x, i < left ? '#ffd9a8' : '#22305f', PX + 33 + i * 15, PY - 4, 9, 7); if (i < left) rect(x, HOT, PX + 33 + i * 15, PY + 1, 9, 2); } text(x, `${left} LEFT`, PX + 36 + D.questionsFor(level) * 15, PY + 3, { col: '#fff' }); }
  function pickList(x, rows, sub) { // rows: [id, name, note, dead]
    panel(x, PX, PY, PW, PH); const ds = sub ? wrap(sub, PW - 14) : [], pitch = Math.min(11.5, (PH - 13 - ds.length * 11) / rows.length); let y = PY + 8; sel = clamp(sel, 0, rows.length - 1);
    rows.forEach(([id, name, note, dead], i) => { const on = i === sel, h = pitch + (on ? ds.length * 11 + 1 : 0); if (on) { rect(x, HOT, PX + 3, y, PW - 6, h); rect(x, '#fff', PX + 3, y, 2, h); } text(x, name, PX + 8, y + pitch - 2, { col: on ? NIGHT : dead ? '#6a7fbe' : ICE }); if (note) text(x, note, PX + PW - 6, y + pitch - 2, { align: 'right', col: on ? NIGHT : note === 'BROKE' ? HOT2 : DIM }); if (on) ds.forEach((l, j) => text(x, l, PX + 8, y + pitch + 8 + j * 10, { f: 'txt', col: NIGHT })); hot.push({ x: PX, y, w: PW, h, act: () => { if (sel === i) confirm(); else { sel = i; sfx('move'); } } }); y += h; });
  }
  const speech = (x, s, by, big) => { panel(x, PX, PY, PW, PH, by === 'cass' ? '#7f9cf0' : HOT); tape(x, by === 'cass' ? 'CASS' : nameOf(by), PX + 6, PY - 7, { col: by === 'cass' ? '#b9c8ff' : '#ffb599' }); const ls = wrap(s, PW - 14); let q = Math.floor(n); ls.forEach((l, i) => { text(x, l.slice(0, Math.max(0, q)), PX + 7, PY + 18 + i * (ls.length > 8 ? 9.8 : 10.8), { f: 'txt', col: ICE }); q -= l.length; }); hot.push({ x: PX, y: PY, w: PW, h: PH, act: confirm }); void big; };
  function result(x) { // what the test did
    const q = view, done = k >= 1; panel(x, PX, PY, PW, PH, q.broken && done ? HOT : EDGE); tape(x, D.TRAY[q.test].name, PX + 6, PY - 7, { col: '#ffb599' }); if (!done) { text(x, 'RUNNING IT AGAIN', PX + PW / 2, PY + 46, { align: 'center', col: ICE }); rect(x, '#22305f', PX + 20, PY + 54, PW - 40, 6); rect(x, HOT, PX + 20, PY + 54, (PW - 40) * k, 6); text(x, 'MADE-UP PRICES', PX + PW / 2, PY + 76, { align: 'center', col: DIM }); return; }
    const word = q.broken ? 'IT BREAKS' : q.state === 'weaker' ? 'WEAKER' : 'IT HOLDS'; text(x, word, PX + PW / 2, PY + 24, { f: 'big', align: 'center', col: q.broken ? HOT2 : ICE }); wrap(his(q.line), PW - 14).forEach((l, i) => text(x, l, PX + 7, PY + 37 + i * 10.4, { f: 'txt', col: ICE }));
    hot.push({ x: PX, y: PY, w: PW, h: PH, act: confirm });
  }
  function verdict(x) {
    const good = out.exact, F = c.flaws.map(f => D.FLAWS[f]); panel(x, PX, PY, PW, PH, good ? '#7f9cf0' : HOT); const t = good ? (F.length ? 'GOT HIM' : 'HONEST') : out.hit ? 'HALF RIGHT' : out.close ? 'CLOSE' : F.length ? 'HE WALKED' : 'HE WAS CLEAN'; text(x, his(t), PX + PW / 2, PY + 19, { f: 'big', align: 'center', col: good ? ICE : HOT2, scale: 1 }); let y = PY + 32;
    if (F.length) F.forEach(f => { text(x, f.name, PX + 7, y, { col: '#fff' }); y += 10.5; text(x, f.proper, PX + 7, y, { col: HOT2 }); y += 11; if (F.length < 2) wrap(f.def, PW - 14).forEach(l => { text(x, l, PX + 7, y, { f: 'txt', col: ICE }); y += 10; }); }); else wrap(his(c.odd) || 'I tried to break it. It has a plain reason, few trades, and new years do not hurt it.', PW - 14).forEach(l => { text(x, l, PX + 7, y, { f: 'txt', col: ICE }); y += 10; });
    if (!out.exact && wrongId() && F.length < 2) text(x, 'YOU SAID ' + (D.FLAWS[wrongId()]?.name || 'CLEAN'), PX + PW - 6, PY + PH - 4, { align: 'right', col: DIM }); hot.push({ x: PX, y: PY, w: PW, h: PH, act: confirm });
  }
  function sumPanel(x) {
    const told = mode === 'told'; panel(x, PX, PY, PW, PH, told ? (sum.ok ? '#7f9cf0' : HOT) : EDGE); tape(x, 'ONE SUM', PX + 6, PY - 7, { col: '#b9c8ff' }); const ls = wrap(his(told ? sum.why : sum.ask), PW - 14); ls.forEach((l, i) => text(x, l, PX + 7, PY + 18 + i * 10.3, { f: 'txt', col: ICE }));
    const y = PY + PH - 24; if (told) { text(x, sum.ok ? 'RIGHT' : `YOU: ${num(sum.given)}`, PX + 8, y + 14, { col: sum.ok ? ICE : DIM }); text(x, num(sum.answer), PX + PW - 8, y + 16, { f: 'big', align: 'right', col: HOT2 }); }
    else { rect(x, NIGHT, PX + 26, y - 1, 92, 22); rect(x, '#fffdf6', PX + 27, y, 90, 20); if (nag > 0 && !typed) text(x, 'TYPE A NUMBER', PX + 72, y + 13, { align: 'center', col: '#a8431f' }); else text(x, typed + (typed.length < 7 && Math.sin(now * 6) > 0 ? '_' : ' '), PX + 72, y + 16, { f: 'big', align: 'center', col: C.ink }); }
  }
  function lessonPanel(x) {
    const F = c.flaws.map(f => D.FLAWS[f]), f = missed() || D.CLEAN; panel(x, 5, PY, 390, PH, '#7f9cf0'); tape(x, 'CASS', 12, PY - 7, { col: '#b9c8ff' }); text(x, F.length ? F.map(q => q.name).join(' AND ') : 'CLEAN', 14, PY + 18, { col: '#fff' }); if (F.length) text(x, F.map(q => q.proper).join(' and '), 389, PY + 18, { align: 'right', col: HOT2 }); let y = PY + 31, q = Math.floor(n); const bad = wrongId(); if (bad) for (const l of wrap(`${bad === 'clean' ? 'Not clean' : `Not ${D.SHORT[bad].toLowerCase()}`}. ${his(why)}`, 372)) { text(x, l, 14, y, { f: 'txt', col: HOT2 }); y += 11; } for (const l of wrap(his(f.spot), 372)) { text(x, l.slice(0, Math.max(0, q)), 14, y, { f: 'txt', col: ICE }); q -= l.length; y += 11; }
    y += bad ? 2 : 5; text(x, 'IN AN INTERVIEW', 14, y, { col: HOT2 }); y += 11; for (const l of wrap(f.talk, 372)) { text(x, l, 14, y, { f: 'txt', col: '#fff' }); y += 11; } hot.push({ x: 5, y: PY, w: 390, h: PH, act: confirm });
  }
  function book(x) {
    rect(x, 'rgba(6,10,28,.72)', 0, 0, 400, 225); const found = mine().found || {}, ids = D.TESTS, id = ids[page], F = D.FLAWS[id], X = 12, Y = 10, W1 = 376, H1 = 190; rect(x, 'rgba(4,7,20,.6)', X + 4, Y + 5, W1, H1); rect(x, '#24377c', X, Y, W1, H1); rect(x, '#f3ecd8', X + 5, Y + 5, W1 / 2 - 7, H1 - 10); rect(x, '#fbf5e4', X + W1 / 2 + 2, Y + 5, W1 / 2 - 7, H1 - 10); rect(x, '#b9ab8a', X + W1 / 2 - 2, Y + 5, 4, H1 - 10);
    text(x, 'CASE BOOK', X + 14, Y + 24, { f: 'big', col: '#24377c' }); ids.forEach((f, i) => { const y = Y + 32 + i * 17.5, on = i === page, m = found[f] || 0; if (on) rect(x, HOT, X + 9, y, W1 / 2 - 15, 16); text(x, D.FLAWS[f].name, X + 15, y + 11.5, { col: C.ink }); text(x, m || '-', X + W1 / 2 - 11, y + 11.5, { align: 'right', col: on ? NIGHT : m ? '#a8431f' : '#7a6f58' }); hot.push({ x: X + 9, y, w: 172, h: 17, act: () => { page = i; sfx('move'); } }); });
    const R1 = X + W1 / 2 + 12, w = W1 / 2 - 26; let y = Y + 24; text(x, F.proper, R1, y, { col: '#a8431f' }); y += 15; const put1 = (s, col = C.ink) => { for (const l of wrap(s, w)) { text(x, l, R1, y, { f: 'txt', col }); y += 11; } y += 4; }; put1(F.def); text(x, 'TEST: ' + D.TRAY[id].name, R1, y + 2, { col: '#24377c' }); y += 16; put1(F.talk, '#24377c'); put1(F.spot);
  }
  function menu(x) {
    const X = 222, W1 = 172, Y = 26, H1 = 150; panel(x, X, Y, W1, H1, '#7f9cf0'); text(x, 'TONIGHT', X + 12, Y + 22, { f: 'big', col: '#fff' }); const rows = [['START', mine().taught ? `LEVEL ${level}` : 'FIRST NIGHT', mine().taught ? '4 cases, about 6 minutes' : 'Cass does one with you'], ['CASE BOOK', `${Object.keys(mine().found || {}).filter(f => D.FLAWS[f]).length} OF 8`, 'The flaws, by name'] ];
    rows.forEach(([a, b, d], i) => { const y = Y + 32 + i * 34, on = row === i; rect(x, on ? HOT : '#1a2756', X + 7, y, W1 - 14, 31); if (on) rect(x, '#fff', X + 7, y, 3, 31); text(x, a, X + 15, y + 12, { col: on ? NIGHT : '#fff' }); text(x, b, X + W1 - 13, y + 12, { align: 'right', col: on ? NIGHT : HOT2 }); text(x, d, X + 15, y + 25, { f: 'txt', col: on ? NIGHT : ICE }); hot.push({ x: X + 7, y, w: W1 - 14, h: 31, act: () => { if (row === i) confirm(); else { row = i; sfx('move'); } } }); });
    for (let i = 0; i < D.LEVELS; i++) { const a = X + 13 + i * 25; rect(x, i < level ? HOT : i < top() ? '#4a64b8' : '#1a2756', a, Y + 106, 21, 13); text(x, i + 1, a + 10.5, Y + 116, { align: 'center', col: i < level ? NIGHT : i < top() ? '#fff' : '#6a7fbe' }); hot.push({ x: a, y: Y + 104, w: 23, h: 17, act: () => { if (i < top()) { level = i + 1; sfx('move'); } } }); } text(x, 'ALL PRICES ARE MADE UP', X + W1 / 2, Y + 140, { align: 'center', col: DIM });
  }
  function ending(x) {
    const X = 206, W1 = 188, Y = 18, H1 = 176; panel(x, X, Y, W1, H1, '#7f9cf0'); text(x, `${earned.good} OF ${plan.length}`, X + W1 / 2, Y + 34, { f: 'big', scale: 2, align: 'center', col: '#fff' }); plan.forEach((p, i) => { const y = Y + 46 + i * 21; rect(x, '#1a2756', X + 8, y, W1 - 16, 19); rect(x, exact[i] ? '#7f9cf0' : HOT, X + 8, y, 3, 19); text(x, nameOf(p.who), X + 16, y + 12.5, { col: '#fff' }); text(x, (p.flaws.length > 1 ? p.flaws.map(f => D.SHORT[f]).join(' + ') : p.flaws.map(f => D.FLAWS[f].name)[0]) || 'CLEAN', X + W1 - 13, y + 12.5, { align: 'right', col: exact[i] ? ICE : HOT2 }); });
    text(x, `+${earned.xp} XP   +${earned.coins} COINS`, X + W1 / 2, Y + 146, { align: 'center', col: HOT2 }); text(x, earned.up > 0 ? `LEVEL ${level} IS OPEN` : earned.up < 0 ? `BACK TO LEVEL ${level}` : `LEVEL ${level} AGAIN`, X + W1 / 2, Y + 163, { align: 'center', col: ICE });
  }
  const sweat = (x, t) => { if (!man || !['sweat', 'caught'].includes(mood) || wide) return; const h = man.headAt(), [X, Y] = project(camera, h.x, h.y, h.z); for (let i = 0; i < 3; i++) { const f = (t * 1.3 + i / 3) % 1, a = X + [-19, 20, 15][i], b = Y - 10 + f * 22; rect(x, NIGHT, a - .5, b - .5, 3, 4.5); rect(x, '#bfe0ff', a, b, 2, 3.5); } };

  // ---------- keys
  function confirm() {
    if (mode !== 'run' && ['menu', 'pitch', 'end', 'lesson'].includes(mode) && typing()) { n = line.length; return; } if (mode === 'menu') return row === 1 ? openBook() : begin(); if (mode === 'book') return void back();
    if (mode === 'pitch') { mode = 'work'; wide = false; age = 0; feel('smug'); sfx('select'); if (guide) say(guide[0].say); return; }
    if (mode === 'work') { const g = guide?.[step]; if (g) { if (typing()) { n = line.length; return; } if (g.ask) return ask(g.ask); step++; sfx('select', { vol: .5 }); if (step < guide.length) return say(guide[step].say); guide = null; return; } return left || asked.some(a => a.test === tray()[sel]) ? ask(tray()[sel]) : openAccuse(); }
    if (mode === 'call') return age < .35 ? undefined : call(sel);
    if (mode === 'run') { if (k < 1) { k = .999; return; } mode = 'work'; const L = tray(); before = null; show(c.own); feel(view.broken ? 'sweat' : 'smug'); if ((first && nth === 0) || (view.broken && level < 5)) return openAccuse(); sel = Math.max(0, L.findIndex(t => !asked.some(a => a.test === t))); return void sfx('select', { vol: .5 }); }
    if (mode === 'accuse') return age < .35 ? undefined : accuse(list()[sel]); if (mode === 'second') return accuse([...tray().filter(t => t !== said[0]), 'all'][sel]); if (mode === 'verdict') { if (k < 1) { k = .999; return; } return sums(); } if (mode === 'sum') return tell(); if (mode === 'told') return lesson(); if (mode === 'lesson') { nth++; return next(); }
    if (mode === 'end') { mode = 'menu'; c = view = null; draw(); row = 0; say(any(HELLO)); sfx('paper'); }
  }
  function openAccuse() { mode = 'accuse'; sel = first && nth === 0 ? 1 : 0; const proof = asked.find(a => a.broken); if (proof) { before = c.own; k = 1; show(proof); } said = []; age = 0; feel(asked.some(a => a.broken) ? 'sweat' : 'calm'); say(first && nth === 0 ? 'Now say it out loud. What did he do?' : 'So. What did he do?'); sfx('confirm'); }
  const q0 = () => view?.broken && level < 5 && !(first && nth === 0);
  function openBook() { from = mode; mode = 'book'; sfx('paper'); }
  function back() { if (mode === 'book') { mode = from; sfx('back'); return true; } if (mode === 'call') { mode = 'work'; sel = Math.max(0, tray().indexOf(test)); sfx('back'); return true; } if (mode === 'second') { mode = 'accuse'; said = []; sfx('back'); return true; } if (mode === 'accuse' && !(first && nth === 0)) { mode = 'work'; sel = 0; before = null; k = 1; show(c.own); sfx('back'); return true; } if (mode === 'menu') { ctx.exit(); return true; } return false; }
  const rows = () => (mode === 'call' ? 3 : mode === 'work' && !guide ? tray().length : mode === 'accuse' ? list().length : mode === 'second' ? tray().length : 0);

  const A = [V(.05, 1.72, 5.75), V(.05, 1.42, 0)], Z = [V(0, 1.3, 4.75), V(0, .9, 0)], eye = V(0, 0, 0), look = V(0, 0, 0), HEAD = V(0, 0, 0); let tuned = false; draw(); say(mine().seen ? any(HELLO) : 'I am Cass. I can tell when things will go wrong. Brilliant lines keep sitting in that chair. Help me find the catch.'); if (!mine().seen) keep({ seen: 1 }); if (args.level) begin();
  const grade = { exposure: 1.1, vignette: .42, bloom: .85, sat: 1.05, flash: 0 };
  return {
    scene, camera, hot, bg: '#070c20', grade,
    ui: { get mode() { return mode; }, get c() { return c; }, get left() { return left; }, get asked() { return asked; }, get sum() { return sum; }, get marks() { return marks; }, get plan() { return plan; }, get k() { return k; }, get sel() { return sel; }, set sel(v) { sel = v; }, get level() { return level; }, set level(v) { level = v; }, tray, list, ask, openAccuse, accuse, begin, type(s) { typed = s; }, load(p, i = 1) { plan = Array(4).fill(p); nth = i; first = false; level = p.level; next(); } },
    update(dt, t, beat) {
      if (!tuned) { tuned = true; if (!_lab.FORM.detective) ctx.audio.music?.('hall', { fade: 1 }); } now += dt; age += dt; nag -= dt; if (dt && k < 1 && ['run', 'verdict'].includes(mode)) { const was = k; k = Math.min(1, k + dt / (view.swarm ? 1.9 : 1.5)); if (k >= 1) { if (mode === 'run') settle(); else draw(); } else draw(); if (Math.floor(was * 18) !== Math.floor(k * 18)) sfx('tick', { vol: .25, pitch: .8 + k * .6 }); }
      if (dt && typing()) { const f = n; n = Math.min(line.length, n + dt * 60); ctx.audio.speak?.(who, line, f, n, { vol: .7 }); } cass.talking = typing() && who === 'cass'; if (man) man.talking = typing() && who !== 'cass';
      zoom = lerp(zoom, wide ? 0 : 1, 1 - Math.exp(-4.5 * dt)); shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt * 1.4); grade.flash = flash; jolt = Math.max(0, jolt - dt * .8); eye.lerpVectors(A[0], Z[0], zoom); look.lerpVectors(A[1], Z[1], zoom); camera.position.copy(eye); camera.position.x += Math.sin(t * .21) * .03 + Math.sin(t * 60) * shake * .03; camera.lookAt(look); camera.updateMatrixWorld();
      const sw = Math.sin(t * 1.25) * (.045 + shake * .12) + Math.sin(t * .4) * .012; shade.rotation.z = sw; shade.rotation.x = Math.cos(t * 1.1) * .02; const lx = LX + Math.sin(sw) * 2.2; lamp.children[0].position.x = lx; lamp.children[1].position.x = LX + sw * 7; drip.position.x = LX + sw * 7; const fl = 1 - jolt * .45 * (Math.sin(t * 47) > 0 ? 1 : .3); lamp.children[0].intensity = 32 * fl;
      const bz = Math.sin(t * 1.9) + Math.sin(t * 5.3) > -1.55 ? 1 : .35; neon.intensity = 9 * bz; sign.material.color.setScalar(.65 + bz * .75); wallLight.intensity = view ? 4 + jolt * 3 : 1.4; reels.forEach(m => { m.rotation.y = -t * 1.6; }); box3.position.x = lerp(1.95, 3.6, zoom); ray.material.opacity = view ? .05 + jolt * .05 + Math.sin(t * 31) * .004 : .02;
      if (man && coming < 1 && dt) { coming = Math.min(1, coming + dt / 1.15); const e = coming < .85 ? coming / .85 : 1; man.root.position.set(lerp(1.7, -1.05, e), 0, coming < .85 ? -.75 : lerp(-.75, -.3, (coming - .85) / .15)); if (coming >= .8) man.walk(0); man.root.rotation.y = lerp(-1.45, .12, clamp((coming - .7) / .3)); if (coming >= 1) { feel(mood); sfx('clunk', { vol: .4 }); jolt = Math.max(jolt, .35); } }
      if (man) man.watch = who === 'cass' && typing() ? cass : null; if (man) { man.headAt(HEAD); cass.watch = HEAD; } else cass.watch = camera.position; cass.update(dt, t, beat?.phase || 0); man?.update(dt, t, beat?.phase || 0);
    },
    draw(x, t) {
      hot.length = 0; let X = 6; const add = (key1, s, act, col) => { X += chip(x, hot, key1, s, X, 205, act, col) + 4; }, move = () => { const m = rows(); if (m) { sel = (sel + 1) % m; sfx('move'); } };
      const sayAt = (p, w, X0, Y0) => { const h = p.headAt(), [hx, hy] = project(camera, h.x, h.y + .42, h.z), L = wrap(line, w); bubble(x, L, X0, Y0, hx, Math.max(hy, Y0 + L.length * 11 + 14), { shown: n }); };
      if (mode === 'menu' || mode === 'end') { if (mode === 'menu') { tape(x, 'BACKTEST DETECTIVE', 7, 7, { col: '#ffb599' }); menu(x); } else ending(x); sayAt(cass, mode === 'menu' ? 196 : 184, 7, mode === 'menu' ? 24 : 7); if (mode === 'menu') { add('UP DOWN', 'PICK', () => { row = 1 - row; }); if (top() > 1) add('LEFT RIGHT', 'LEVEL', () => { level = level % top() + 1; }); } add('ENTER', mode === 'end' ? 'BACK TO THE DESK' : row ? 'OPEN IT' : 'SEND THEM IN', confirm, HOT2); if (mode === 'menu') add('Q', 'LEAVE', () => ctx.exit()); return; }
      if (mode === 'book') { book(x); add('UP DOWN', 'TURN', () => { page = (page + 1) % 8; }); add('Q', 'CLOSE', back, HOT2); return; }
      if (mode === 'pitch') { tape(x, `CASE ${nth + 1} OF ${plan.length}`, 7, 7, { col: '#ffb599' }); tape(x, `LEVEL ${level}`, 7, 22, { col: '#b9c8ff' }); panel(x, 5, 158, 390, 44, HOT); tape(x, TEN[c.who].name, 12, 151, { col: '#ffb599' }); let q = Math.floor(n); wrap(line, 372).slice(0, 3).forEach((l, i) => { text(x, l.slice(0, Math.max(0, q)), 14, 175 + i * 11.5, { f: 'txt', col: '#fff' }); q -= l.length; }); hot.push({ x: 5, y: 150, w: 390, h: 52, act: confirm }); add('ENTER', his('SEE HIS RULES'), confirm, HOT2); text(x, 'ALL PRICES ARE MADE UP', 393, 217, { align: 'right', col: DIM, out: NIGHT }); if (zoom < .1) wallWords(x); return; }
      wallWords(x); sweat(x, t); if (mode === 'lesson') { lessonPanel(x); add('ENTER', nth + 1 < plan.length ? 'NEXT ONE' : 'FINISH', confirm, HOT2); const m = marks.at(-1); text(x, `MARKS: ${m} OF 100`, 393, 217, { align: 'right', col: m > 0 ? ICE : HOT2, out: NIGHT }); return; } sheet(x);
      if (mode === 'work' && guide) { speech(x, line, 'cass'); add('ENTER', guide[step].ask ? 'WAIT A DAY' : 'GO ON', confirm, HOT2); }
      else if (mode === 'work') { pickList(x, tray().map(id => { const a = asked.find(q => q.test === id); return [id, D.TRAY[id].name, a ? (a.broken ? 'BROKE' : a.state === 'weaker' ? 'WEAKER' : 'HELD') : '', !!a || !left]; }), his(D.TRAY[tray()[sel]]?.does || '')); lamps(x); add('UP DOWN', 'PICK', move); const again = asked.some(a => a.test === tray()[sel]); add('ENTER', again ? 'SEE IT AGAIN' : left ? 'ASK' : 'ACCUSE', confirm, HOT2); if (left || again) add('A', 'ACCUSE', openAccuse, HOT2); add('B', 'BOOK', openBook); }
      else if (mode === 'call') { pickList(x, CALLS.map(([id, name]) => [id, name, '', false]), CALLS[clamp(sel, 0, 2)][2]); tape(x, `${D.TRAY[test].name}: YOUR CALL?`, PX + 6, PY - 7, { col: '#ffb599' }); if (TOUCH.on) add('UP DOWN', 'PICK', move); add('ENTER', 'THAT IS MY CALL', confirm, HOT2); add('Q', 'BACK', back); saidBy(x, X); }
      else if (mode === 'run') { result(x); if (k >= 1 && view.said) tape(x, view.hit ? 'YOU CALLED IT' : `YOU SAID: ${CALLS.find(a => a[0] === view.said)[1]}`, PX + PW - 5, PY - 7, { align: 'right', col: view.hit ? '#8bff9a' : '#ffcf4a' }); if (k >= 1) add('ENTER', q0() ? 'ACCUSE' : 'GO ON', confirm, HOT2); if (k >= 1) saidBy(x, X); }
      else if (mode === 'accuse' || mode === 'second') { const L = mode === 'accuse' ? list() : [...tray().filter(q => q !== said[0]), 'all']; pickList(x, L.map(id => [id, id === 'clean' ? 'NOTHING. CLEAN' : id === 'all' ? 'THAT IS ALL' : D.FLAWS[id].name, '', false])); tape(x, mode === 'accuse' ? his('WHAT DID HE DO?') : 'ANYTHING ELSE?', PX + 6, PY - 7, { col: '#ffb599' }); if ((first && nth === 0) || TOUCH.on) add('UP DOWN', 'PICK', move); add('ENTER', 'THAT', confirm, HOT2); if (!(first && nth === 0)) add('Q', 'BACK', back); const id = L[clamp(sel, 0, L.length - 1)], d = id === 'clean' ? 'It is honest. Let him go.' : id === 'all' ? 'One flaw is enough for one evening.' : D.HINT[id]; wrap(his(d), 390 - X).slice(0, 2).forEach((l, i, a) => text(x, l, X + 6, (a.length > 1 ? 213 : 217) + i * 10, { f: 'txt', col: '#fff', out: NIGHT })); }
      else if (mode === 'verdict') { verdict(x); add('ENTER', 'ONE SUM', confirm, HOT2); saidBy(x, X); }
      else { sumPanel(x); if (mode === 'sum') { add('0-9 .', 'TYPE IT', () => { nag = 1.6; }); if (sum.signed) add('-', 'BELOW ZERO', () => { typed = typed[0] === '-' ? typed.slice(1) : '-' + typed; }); } add('ENTER', mode === 'sum' ? 'THAT ONE' : 'GO ON', confirm, HOT2); }
    },
    confirm, press(code, repeat) {
      const d = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code]; if (mode === 'menu') { if (d) { row = 1 - row; sfx('move'); return true; } if (code === 'ArrowLeft' || code === 'ArrowRight') { level = clamp(level + (code === 'ArrowLeft' ? -1 : 1), 1, top()); sfx('move'); return true; } if (code === 'KeyB') { openBook(); return true; } return false; }
      if (mode === 'book') { if (d) { page = (page + d + 8) % 8; sfx('move'); return true; } if (code === 'KeyB' && !repeat) return back(); return false; }
      if (mode === 'sum') { const m = /^(?:Digit|Numpad)(\d)$/.exec(code); if (m) { if (typed.length < 7) typed += m[1]; sfx('tick', { vol: .4 }); return true; } if (code === 'Minus' || code === 'NumpadSubtract') { typed = typed[0] === '-' ? typed.slice(1) : '-' + typed; return true; } if (['Period', 'NumpadDecimal', 'Comma'].includes(code)) { if (!typed.includes('.')) typed += '.'; return true; } if (code === 'Backspace') { typed = typed.slice(0, -1); return true; } return false; }
      const m = rows(); if (m) { if (d) { sel = (sel + d + m) % m; sfx('move'); return true; } const g = /^Digit([1-9])$/.exec(code); if (g && +g[1] <= m) { sel = +g[1] - 1; sfx('move'); return true; } }
      if (mode === 'work' && !guide && !repeat) { if (code === 'KeyA') { openAccuse(); return true; } if (code === 'KeyB') { openBook(); return true; } } if (mode === 'work' && guide && code === 'KeyX' && !repeat && !guide[step].ask) { guide = nth === 0 ? guide.slice(-1) : null; step = 0; if (guide) say(guide[0].say); return true; } return false;
    },
    back,
  };
  function saidBy(x, X) { // the suspect's line, along the bottom: never over a face or the curve
    const w = tape(x, who === 'cass' ? 'CASS' : nameOf(who), X + 3, 208, { col: who === 'cass' ? '#b9c8ff' : '#ffb599' }); text(x, line.slice(0, Math.floor(n)), X + w + 9, 217, { f: 'txt', col: '#fff', out: NIGHT });
  }
}
