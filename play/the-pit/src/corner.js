// VEGA'S CORNER: a quiet, untimed place to learn the craft behind the ring fights. Four drills, a mixed round of six prices, and the
// cool-down: your own worst prices from a fight, one at a time. All the maths is in corner-rules.js, which takes it from the ring's own
// rules; this file is the room, the chalk board and the talking.   args: { cool: { rival, seed, demo, level, quotes } } for the cool-down.
import { THREE, V, tex, fitted, mat, box, cyl, ball, torus, plane, limb, group, at, OL, bake, fx, point, spot, pool, beam, specks, reseed, rr, rnd, lerp, clamp, project, cam, T, speckle } from './kit.js';
import { make } from './cast.js';
import * as P from './props.js';
import { text, tape, rect, wrap, width, key, die, bubble, dark, C } from './hud.js';
import { TOUCH } from './touch.js';
import { chip } from './vending.js';
import * as K from './corner-rules.js';
import { RIVALS } from './rivals.js';

const CHALK = '#f2f6ee', DIM = '#a9bdb2', SLATE = '#1f302c', GOLD = '#ffd45a', RED = '#ff7a6a', GREEN = '#7dffb4', BLUE = '#8fd4ff', NIGHT = '#120c1c', num = K.show;
const ITEMS = [
  { id: 'fair', name: 'FAIR', line: 'What is the total worth?' }, { id: 'wide', name: 'WIDE OR TIGHT', line: 'He may have seen the dice.' },
  { id: 'lean', name: 'LEAN', line: 'You are holding too much.' }, { id: 'follow', name: 'FOLLOW', line: 'He bought. Now what?' }, { id: 'six', name: 'SIX PRICES', line: 'All of it at once, no clock.' },
];
const HELLO = ["Sit down. The bell can't find you here.", 'No clock, no crowd. Just you, me and six-sided liars.', "Kettle's on. It's always on. Pick something.", 'Nobody ever lost a fight on that stool. Sit.', 'Take your time. I mean it. I charge nothing for time.'];
const YES = ['Yes.', "That's it.", 'Clean.', 'Good. Again.', "I'd have said the same, but slower."], NO = ['Not yet.', 'Close the eyes, look again.', "No. That's why there's a kettle.", 'Everyone does that once.'], CLOSE = ['Nearly.', 'Warm. Not hot.'];
const ASKS = 6, sign = x => (x > .05 ? '+' : x < -.05 ? '-' : '') + num(Math.round(Math.abs(x) * 10) / 10);

// ---------- the room: an old ring corner, a stool, and a warm lamp in a dark hall
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const faceTex = n => fitted(tex(24, 24, x => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 24, 24); x.fillStyle = '#d9ccb0'; x.fillRect(0, 22, 24, 2); x.fillRect(22, 0, 2, 24); x.fillStyle = n === 1 ? '#d8324a' : '#2a2030'; for (const p of PIPS[n]) x.fillRect(3 + p % 3 * 7, 3 + (p / 3 | 0) * 7, 4, 4); }));
/** Dice for the crate: the number is on top and on the front. A hidden one sits under a tin mug. */
function diceOn(M) {
  const faces = [1, 2, 3, 4, 5, 6].map(faceTex), side = faceTex(2), all = Array.from({ length: 6 }, (_, i) => { // material order: right, left, top, bottom, front, back
    const d = new THREE.Mesh(new THREE.BoxGeometry(.24, .24, .24), [side, side, faces[0], side, faces[0], side]); d.castShadow = true; d.userData.ol = [201 + i, 1];
    const mug = bake(OL(group(cyl(.17, .15, .3, 9, '#c9ccd8', 0, .15, 0), cyl(.175, .175, .03, 9, '#e9ecf4', 0, .02, 0), torus(.08, .02, '#9aa0b4', .19, .16, 0, [0, 0, 0], 8)), true)); M.add(d, mug); return { d, mug, v: 0, show: false, t: 0 }; });
  M.userData.owned = [...faces, side];
  return {
    set(up, hidden) { const n = up.length + hidden; all.forEach((q, i) => { q.show = i < n; q.v = up[i] || 0; q.t = -.07 * i; q.x = (i - (n - 1) / 2) * Math.min(.36, 1.5 / n); q.z = (i % 2) * .1; if (q.v) { const m = q.d.material; q.d.material = [m[0], m[1], faces[q.v - 1], m[3], faces[q.v - 1], m[5]]; } }); },
    update(dt) { for (const q of all) { q.t += dt; const k = clamp(q.t / .5), h = Math.abs(Math.cos(k * Math.PI * 1.5)) * (1 - k) * .7; q.d.visible = q.show && !!q.v; q.mug.visible = q.show && !q.v; if (!q.show) continue; q.d.position.set(q.x, .12 + h, q.z); q.d.rotation.set((1 - k) * 7, .25 - q.x * .3, (1 - k) * 5); q.mug.position.set(q.x, h * .5, q.z); } },
  };
}
function room() {
  reseed(41); const g = new THREE.Group(), canvas = fitted(tex(96, 96, (x, w, h) => { speckle(x, w, h, ['#6e6a72', '#75707a', '#67636c'], 3); x.fillStyle = 'rgba(40,20,40,.25)'; for (let i = 0; i < 9; i++) x.fillRect(rnd() * 90 | 0, rnd() * 90 | 0, 3 + rnd() * 9 | 0, 2); x.fillStyle = '#8a2f42'; x.fillRect(0, 88, 96, 3); }));
  g.add(plane(30, 18, mat('#fff', { map: T.planks(['#4a3440', '#523a44', '#43303c'], '#241822') }), 0, -.5, -4, [-Math.PI / 2, 0, 0]));
  g.add(box(9, .5, 5.2, '#5a2a3c', -.6, -.26, .4), plane(9, 5.2, canvas, -.6, .005, .4, [-Math.PI / 2, 0, 0]));
  // the post, its red pads, and three ropes going off both ways
  const px = -3.45, pz = -1.55; g.add(OL(group(cyl(.13, .15, 2.5, 8, '#8f8aa0', px, 1.2, pz), ball(.18, '#ffcf4a', px, 2.5, pz, 1, 8, 6)), true));
  [[.72, '#f2ead8'], [1.24, '#e2374f'], [1.76, '#3a6ee0']].forEach(([y, c]) => { g.add(OL(group(box(.3, .4, .3, '#c22f48', px + .17, y, pz + .17, [0, Math.PI / 4, 0]), box(.31, .05, .31, '#fffaf0', px + .17, y + .1, pz + .17, [0, Math.PI / 4, 0])), true), OL(group(limb([px, y, pz], [5, y - .05, pz], .04, .04, c, 6), limb([px, y, pz], [px, y - .04, 3.4], .04, .04, c, 6)), true)); });
  g.add(OL(group(box(.62, .05, .16, '#fffaf0', -1.12, 1.8, pz), box(.62, .7, .04, '#fffaf0', -1.12, 1.48, pz + .08, [-.04, 0, .02]), box(.62, .07, .045, '#e2374f', -1.12, 1.24, pz + .095)), true)); // the towel
  g.add(OL(group(cyl(.28, .2, .4, 11, '#9fb0c4', -4.0, .2, 1.05), torus(.29, .025, '#dfe6f0', -4.0, .4, 1.05, [Math.PI / 2, 0, 0], 12), cyl(.25, .25, .02, 11, mat('#4aa8e0', { glow: .4 }), -4.0, .34, 1.05), ball(.14, '#ffcf4a', -3.93, .4, 1.1, [1.2, .7, 1], 7, 5)), true)); // the bucket and a sponge
  g.add(at(P.crate('#8a5c38', .72), -1.18, 0, .95, .12), at(P.crate('#7a5030', .62), -.62, 0, -.35, -.2));
  // a ring to boil on, and the kettle
  g.add(OL(group(cyl(.2, .22, .08, 10, '#2a2030', -.62, .66, -.35), cyl(.15, .15, .02, 10, mat('#ff6a2a', { glow: 2 }), -.62, .71, -.35)), true), OL(group(cyl(.13, .2, .26, 10, '#3f9a8a', -.62, .86, -.35), ball(.13, '#3f9a8a', -.62, .98, -.35, [1, .5, 1], 9, 5), ball(.035, '#2a2030', -.62, 1.07, -.35, 1, 6, 5), limb([-.46, .84, -.35], [-.26, 1.0, -.35], .05, .03, '#3f9a8a', 6), torus(.13, .022, '#2a2030', -.62, 1.04, -.35, [0, 0, 0], 9, Math.PI)), true));
  // two mugs, a tin of plasters, chalk
  g.add(OL(group(cyl(.07, .06, .14, 8, '#ffcf4a', -.93, .8, .72), cyl(.06, .06, .02, 8, '#5a3322', -.93, .865, .72)), true));
  // the hall behind: another ring asleep under a sheet of blue light, windows, a row of dark lamps, lockers
  g.add(plane(32, 9, mat('#fff', { map: T.brick('#3a2a52', '#42305c', '#251a38') }), 0, 3.4, -11));
  for (const x of [-9, -5.4, 1.6, 5.2, 8.8]) g.add(plane(1.7, 2.6, fitted(tex(34, 52, (c, w, h) => { c.fillStyle = '#141c44'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { c.fillStyle = ['#ffd98a', '#6a8ae8', '#ff8ac0', '#2a3a7a'][rnd() * 4 | 0]; c.fillRect(rnd() * 32 | 0, 16 + rnd() * 34 | 0, 2, 2); } c.fillStyle = '#1a1230'; c.fillRect(16, 0, 2, h); c.fillRect(0, 25, w, 2); }), .85), x, 4.1, -10.9));
  g.add(OL(group(box(5.6, .9, 3.4, '#3c2850', -2.4, -.05, -7.6), box(5.7, .1, 3.5, '#6a5a8a', -2.4, .42, -7.6), ...[-5, .2].flatMap(x => [-9.1, -6.1].map(z => cyl(.09, .09, 1.7, 6, '#5a5478', x, 1.2, z))), ...[.95, 1.35, 1.75].flatMap(y => [limb([-5, y, -6.1], [.2, y, -6.1], .03, .03, '#8a7ab8', 4), limb([-5, y, -9.1], [.2, y, -9.1], .03, .03, '#6a5a98', 4)])), true));
  for (let i = 0; i < 7; i++) g.add(box(.62, 1.9, .5, i % 2 ? '#33466a' : '#2c3c5e', 3.4 + i * .68, .45, -8.2), box(.3, .03, .03, '#8fa4d0', 3.4 + i * .68, 1.1, -7.93));
  g.add(at(P.bag('#7a2f42'), 1.9, -.5, -4.6), at(P.stool('#c22f48'), -3.32, 0, .5));
  return bake(g);
}

export function createCorner(ctx, args = {}) {
  const { sfx, save } = ctx, hot = [], scene = new THREE.Scene(), camera = cam(34, [0, 1.75, 7.2], [0, 1.5, 0]);
  const mine = () => save.data.rooms.corner || {}, keep = change => save.put({ rooms: { ...save.data.rooms, corner: { ...mine(), ...change } } });
  const levelOf = id => mine()[id]?.level || 1;
  // people and light
  const vega = make('vega', { pose: 'hips' }), you = make(ctx.hero, { pose: 'sit' }), crateDice = new THREE.Group(), D = diceOn(crateDice);
  vega.root.position.set(-2.05, 0, .1); vega.root.rotation.y = .42; you.root.position.set(-3.32, 0, .5); you.root.rotation.y = .75; crateDice.position.set(-1.18, .73, .95); you.watch = vega;
  const shade = new THREE.Group(); shade.add(bake(OL(group(new THREE.Mesh(new THREE.CylinderGeometry(.14, .52, .34, 12, 1, true), mat('#c8783a', { side: 2 })), ball(.14, mat('#fff0c0', { glow: 3 }), 0, -.08, 0, 1, 8, 6), limb([0, .16, 0], [0, 3, 0], .018, .018, '#17131f', 5)), true)), fx(beam([0, -.1, 0], [0, -3.3, 0], .45, 2.1, '#ffcf8a', .16))); shade.position.set(-2.05, 3.42, .75);
  const lamp = spot('#ffd49a', 44, [-2.0, 4.3, 3.0], [-2.15, .5, .1], .62, true, .7), steam = Array.from({ length: 5 }, () => fx(new THREE.Mesh(new THREE.PlaneGeometry(.13, .13), new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: .2, depthWrite: false }))));
  scene.add(room(), vega.root, you.root, crateDice, shade, lamp, ...steam, new THREE.HemisphereLight('#6a6ac0', '#5a3040', .85), point('#ffb080', 7, -2.5, 1.5, 3.4, 8), point('#4a7aff', 26, -2.4, 4.6, -6.6, 13), point('#ff4f9a', 9, 1.5, 2.6, -2.4, 9), pool(-2.05, .02, .6, 2.1, '#ffb870', .3), specks(46, [-4.4, .4, .3, 3.3, -1, 2.2], ['#ffe2a8', '#ffcf8a'], .025, .6));
  scene.fog = new THREE.Fog('#1a1030', 8, 24);

  // ---------- what is on the board
  let mode = args.cool ? 'wait' : 'menu', pickN = ITEMS.findIndex(q => q.id === args.drill); if (pickN < 0) pickN = Math.max(0, ITEMS.findIndex(q => q.id !== 'six' && !mine()[q.id])); // the first one you have not done
  let job = null, q = null, bid = 0, ask = 0, typed = '', out = null, view = null, step = 0, shown = 0, age = 0, now = 0, marks = [], moved = false, zoom = mode === 'menu' ? 0 : 1, stay = 0;
  let line = '', n = 0;
  const say = s => { line = s; n = 0; }, typing = () => n < line.length, pickOf = a => a[Math.random() * a.length | 0];
  const deal = (up, hidden) => { D.set(up, hidden); sfx('dice', { vol: .5 }); }, react = (pose, face, secs = 1.6) => { vega.pose(pose); vega.face(face, secs); stay = secs; };
  const open = (b, a) => { [bid, ask] = K.fit(view, b, a); };
  const middle = () => { const b = Math.round((view.pub - 1) * 2) / 2; open(b, b + 2); }; // the ring's opening: 2 wide

  // ---------- Vega's worked examples. Every number is asked for, never typed in. do: what the board shows. until: your turn, go on when it is true
  function example(id) {
    const r = K.random(ctx.seed + 5), d = () => 1 + Math.floor(r() * 6), up = [d(), d()], s = up[0] + up[1];
    if (id === 'fair') {
      const all = { up, hidden: 1, bars: K.average(1), answer: s + 3.5 }, hi = K.average(1, v => v[0], v => v[0] > 3), set = a => Object.entries(a.at).map(([v, k]) => ({ total: s + +v, p: k / a.ways }));
      return [{ up, hidden: 1, say: `Two dice up: ${up[0]} and ${up[1]}. That's ${s}. Nobody argues with ${s}. The third is under a mug.` }, { up, hidden: 1, bars: set(all.bars), say: `Under there is 1, 2, 3, 4, 5 or 6, all as likely. (1 + 2 + 3 + 4 + 5 + 6) / 6 = 3.5. These are the totals it can make.` },
        { up, hidden: 1, bars: set(all.bars), answer: s + 3.5, say: `So the total is worth ${s} + 3.5 = ${num(s + 3.5)}. It never lands there. It BALANCES there. That's fair.` },
        { up, hidden: 1, bars: set(hi), answer: s + hi.mean, say: `Now somebody whispers: the hidden one is over 3. Then it's 4, 5 or 6, which average ${num(hi.mean)}. Fair jumps to ${num(s + hi.mean)}.` },
        { up, hidden: 1, bars: set(hi), answer: s + hi.mean, say: "Two rules. If you can see it, add it. If you can't, average what is still possible. The nearest half will do. Off you go." }];
    }
    if (id === 'wide') {
      const v = K.lennyView({ up, hidden: 1, tell: 'tie' }), f = v.pub, two = K.split(v, f - 1, f + 1), needs = K.lennyView({ up, hidden: 1, tell: 'sweat' }), v2 = K.lennyView({ up: [up[0]], hidden: 2, tell: 'tie' }), b2 = K.best(v2), a2 = K.split(v2, v2.pub - 1, v2.pub + 1), c2 = K.split(v2, b2.bid, b2.ask), a14 = K.perPoint(v), off = K.offBy(v, f - 1, f + 1);
      return [{ view: needs, at: [f - 1, f + 1], say: `Fair is ${num(f)}. Ask ${num(f + 1)} less bid ${num(f - 1)} is 2, so you are 2 WIDE. He's sweating: he NEEDS to trade, and pays up to 2 past fair. On average each price takes ${num(Math.round(K.split(needs, f - 1, f + 1).needs * 10) / 10)} off his health.` },
        { view: v, at: [f - 1, f + 1], paint: true, say: `This one straightened his tie. He has SEEN the dice. Total above your ask? He buys. Below your bid? He sells. Red is how far out you were: each point costs you ${num(a14)} health.` },
        { view: v, at: [f - 1, f + 1], paint: true, sums: true, say: `The bars average ${num(off)} points wrong, and ${num(off)} x ${num(a14)} is ${num(Math.round(off * a14 * 10) / 10)} health. On green he misses and you tap him back, so it's ${sign(two.knows)} a go. That is being PICKED OFF.` },
        { view: v, at: [f - 1, f + 1], paint: true, sums: true, live: true, until: () => K.split(view, bid, ask).knows > -.01, say: 'Your turn. Pull the prices apart until nothing is red: S drops the bid, UP lifts the ask. The small chart on the right scores every width. Yours is gold.', done: 'There. Every total is inside your price. He knows everything, and he can do nothing.' },
        { view: needs, at: [f - 2.5, f + 2.5], sums: true, say: `So why not always go 5 wide? Because one who NEEDS it hangs up on you past 2 wide, and that costs you 6 health. Tight for the needy. Wide for the ones who know.` },
        { view: v2, at: [b2.bid, b2.ask], paint: true, sums: true, say: `Two hidden and even 5 wide leaks: ${sign(c2.knows)} a go. But 2 wide loses ${num(Math.abs(Math.round(a2.knows * 10) / 10))}. Least bad is still best. Watch his hands, then set your width.` }];
    }
    if (id === 'lean') {
      const shouts = [{ side: 1, lots: 2 }, { side: -1, lots: 2 }], v = K.jackView({ up, hidden: 1, pos: 5, shouts }), f = v.pub, b = K.best(v), L = K.ledger(v, b.bid, b.ask), M = K.ledger(v, f - 1.5, f + 1.5), yes = x => `${Math.round(K.sayYes(v, 1, x) * 100)}%`;
      return [{ view: v, at: [f - 1.5, f + 1.5], say: `This is Jack's crowd. You are LONG 5: you've bought 5 more than you sold. The bell ends the round, and you pay for them: 5 x 5 x 0.65 = ${num(K.bellCost(5))} health. SHORT means sold too many.` },
        { view: v, at: [f - 1.5, f + 1.5], say: `Look at the last block. Going from 5 to 4 saves ${num(K.bellCost(5) - K.bellCost(4))}. Going from 1 to none saves ${num(K.bellCost(1))}. The more you hold, the more the next one is worth losing.` },
        { view: v, at: [f - 1.5, f + 1.5], sums: true, say: `Fair is ${num(f)}. Round fair, a buyer and a seller are as likely as each other. One takes 2 off you, the other hands you 2 more. All told: ${sign(M.all)} a go.` },
        { view: v, at: [f - 1.5, f + 1.5], sums: true, say: `So make buyers come. How far do you have to go? At ${num(f + 1.5)}, ${yes(f + 1.5)} of them say yes. At ${num(f + .5)}, half a point over fair, it is ${yes(f + .5)}. Cheaper than that is just giving it away.` },
        { view: v, at: [f - 1.5, f + 1.5], sums: true, live: true, until: () => ask === f + .5 && ask - bid > view.width - .25, say: `Your turn. LEFT slides both: get the ask to ${num(f + .5)}. Then S drops the bid on its own: take it down until they stop you, so no seller wants it.`, done: `That's it: ${num(b.bid)} at ${num(b.ask)}. ${sign(L.made)} on the trades and ${sign(L.saved)} on what you hold. You give up a bit on the price to save a lot at the bell.` },
        { view: v, at: [b.bid, b.ask], sums: true, say: 'Long: ask half a point over fair, bid right down. Short: bid half under, ask right up. Holding none: middle on fair. That is SHADING. Jack charges for holding, Lenny never does.' }];
    }
    const v = K.lennyView({ up: [up[0]], hidden: 2, tell: 'tie' }), f = v.pub, B = f - 2, A = f + 2, hits = K.picture(v, B, A).filter(h => h.side > 0), p = hits.reduce((a, h) => a + h.p, 0), m = hits.reduce((a, h) => a + h.p * h.total, 0) / p, t = hits[1], v3 = K.lennyView({ up: [up[0]], hidden: 2, tell: 'tie', past: [{ bid: B, ask: A, side: 1, lots: 3, dmg: t.dmg, tell: 'tie', up: [up[0]] }] }), b3 = K.best(v3);
    return [{ view: v, at: [B, A], say: `One up, two hidden. Fair is ${num(f)}, and you show ${num(B)} at ${num(A)}. He has seen the dice, and he BUYS at ${num(A)}. What did he just tell you?` },
      { view: v, at: [B, A], left: hits.map(h => h.total), say: `He only trades for half a point or more, so the total is ${num(A + .5)} or up. Rub out the rest. ${Math.round(p * 36)} throws of 36 are left.` },
      { view: v, at: [B, A], left: hits.map(h => h.total), answer: m, say: `Those ${Math.round(p * 36)} average ${num(m)}. So fair isn't ${num(f)} any more, it's ${num(m)}. He bought, so you believe a bigger number. That is all 'follow' means.` },
      { view: v3, at: [B, A], paint: true, live: true, until: () => K.judge(view, bid, ask).clean, say: `In the ring you see the damage too: 14 health for each point you were wrong. He hit you for ${-t.dmg}, and ${-t.dmg} / 14 = ${num(-t.dmg / 14)}, so the total is ${t.total}. Your turn: a tight price round ${t.total}.`, done: `${t.total} is inside your price. He looks, and finds nothing to take. That is following.` },
      { view: v3, at: [b3.bid, b3.ask], sums: true, paint: true, say: 'If he sells, believe less. If he passes, it is between your prices. Never argue with a man who has seen the dice. Your turn.' }];
  }

  // ---------- the way through a go
  function start(id) {
    marks = []; shown = 0; out = null; zoomTo = 1; sfx('confirm');
    if (id === 'six') { job = { id, of: 6, game: K.sixPrices(ctx.seed + (mine().six?.goes || 0) * 977 + 13) }; return next(); }
    job = { id, of: ASKS, steps: example(id), ...{ level: levelOf(id), run: 0 } }; step = 0; mode = 'show'; showStep();
  }
  function cool() {
    const list = K.worst(K.replay(args.cool)); if (!list.length) { mode = 'menu'; return say(pickOf(HELLO)); }
    marks = []; job = { id: 'cool', of: list.length, list, rival: RIVALS[args.cool.rival] }; mode = 'intro'; zoomTo = 1; view = list[0].view; open(list[0].e.bid, list[0].e.ask);
    q = { kind: 'price', view, up: view.up, hidden: view.hidden, tell: view.tell }; deal(view.up, view.hidden); react('hips', 'talk', .1);
    say(`Towel. Water. Now, ${list.length > 1 ? `the ${list.length === 2 ? 'two' : 'three'} that cost you most` : 'the one that cost you most'}. Not to be cruel: it's the cheapest lesson in the building.`);
  }
  let zoomTo = zoom;
  function showStep() {
    const s = job.steps[step], last = q; q = { ...s, kind: 'show', up: s.up || s.view.up, hidden: s.hidden ?? s.view.hidden, tell: s.view?.tell, sameDice: last?.kind === 'show' && String(last.up) === String(s.up || s.view.up) && last.hidden === (s.hidden ?? s.view.hidden) }; view = s.view || null; out = null; moved = false; if (!q.sameDice) { age = 0; deal(q.up, q.hidden); }
    if (s.at) open(...s.at); say(s.say); react('point', 'idle', .1);
  }
  function next() {
    typed = ''; out = null; age = 0; moved = false;
    if (marks.length >= job.of) return finish();
    const i = marks.length;
    if (job.id === 'six') { view = job.game.now(); q = { kind: 'price', view, up: view.up, hidden: view.hidden, tell: view.tell, ask: `${job.game.fresh ? (i ? 'A NEW client on the line.' : 'First client.') : `Same client. ${K.history(view)}`} ${{ tie: 'He straightens his tie.', sweat: 'He is sweating.' }[view.tell] || 'No tell.'} Your price?` }; }
    else if (job.id === 'cool') { const { view: v, e } = job.list[i]; view = v; q = { kind: 'price', view, up: v.up, hidden: v.hidden, tell: v.tell, was: e, ask: `Round ${v.round + 1}, price ${v.beat + 1}. ${K.history(v)} ${K.history(v) ? 'Then you' : 'You'} said ${num(e.bid)} at ${num(e.ask)}. ${toldYou(e)} What should it have been?`.replace('  ', ' ') }; }
    else { q = K.question(job.id, job.level, ctx.seed + 101 * (i + 1) + 7 * (mine()[job.id]?.goes || 0), i); view = q.view || null; }
    if (view) { if (q.was) open(q.was.bid, q.was.ask); else middle(); }
    mode = 'ask'; deal(q.up, q.hidden); say(q.ask); react('hips', 'idle', .1);
  }
  const toldYou = e => { const d = e.damage; return d.to === 'you' ? `It cost you ${d.amount}.` : d.to === 'them' ? `It landed for ${d.amount}, but there was more in it.` : 'Nobody traded.'; };
  function answer() {
    let ok, soft = false;
    if (q.kind === 'price') {
      const j = job.id === 'six' ? job.game.send(bid, ask) : K.judge(view, bid, ask); ok = j.clean; soft = !ok && j.cost <= view.P.tolerance + 1.2; out = { ok, j, why: K.why(view, bid, ask) };
      if (job.id === 'six') out.did = j.side ? `${j.side > 0 ? 'BUYS' : 'SELLS'} ${j.lots} AT ${num(j.price)}` : j.dmg < 0 ? 'HANGS UP' : 'PASSES';
      if (!ok) ctx.miss?.({ skill: 'market', q: `${tellWords(q.tell)} Showing ${q.up.join(' and ')}, ${q.hidden} more hidden${view.pos ? `, you hold ${sign(view.pos)}` : ''}${view.past.length ? ', he has traded before' : ''}. Price?`.slice(0, 90), yours: `${num(bid)} at ${num(ask)}`, right: `${num(j.best.bid)} at ${num(j.best.ask)}`, why: out.why.slice(0, 160) });
    } else {
      const v = parseFloat(typed); if (!Number.isFinite(v)) { sfx('back'); return; } ok = K.right(q.answer, v); soft = !ok && Math.abs(v - q.answer) <= 1; out = { ok, given: v, why: q.why };
      if (!ok) ctx.miss?.({ skill: 'market', q: `Showing ${q.up.join(' and ')}, ${q.hidden} more hidden. ${q.ask}`.slice(0, 90), yours: num(v), right: num(q.answer), why: q.why.slice(0, 160) });
    }
    marks.push(ok); out.soft = soft; mode = 'told'; age = Math.min(age, 9); out.t = 0; const words = (ok ? YES : soft ? CLOSE : NO).map(s => `${s} ${out.why}`).filter(s => wrap(s, 368).length < 4); say(words.length ? pickOf(words) : out.why);
    if (ok) { sfx('combo', { pitch: 1 + marks.filter(Boolean).length * .06 }); react('fist', 'happy'); you.face('happy', 1.4); } else { sfx('stamp', { vol: .5 }); react('shrug', soft ? 'smile' : 'idle'); }
    if (job.level) { const was = job.level; Object.assign(job, K.adapt(job, ok)); out.up = job.level - was; if (out.up > 0) sfx('levelup', { vol: .4 }); }
  }
  const KEEP = { fair: 'Add what shows, then 3.5 for each hidden die.', wide: 'Sweating: 2 wide. Straight tie: as wide as they let you. Both round fair.', lean: 'The side you want: half a point past fair. The other side: as far away as they let you.', follow: 'He bought: the total is over your ask. He sold: under your bid. Each 14 of damage is one point.' };
  function finish() {
    const good = marks.filter(Boolean).length, old = mine()[job.id] || {}, earned = K.pay(good, job.of); mode = 'end';
    if (job.id !== 'cool') keep({ [job.id]: { level: job.level || 0, best: Math.max(old.best || 0, good), goes: (old.goes || 0) + 1 } }); else keep({ cool: { goes: (old.goes || 0) + 1 } });
    ctx.record({ ...earned, ...(job.id === 'six' ? { best: { cornerSix: good } } : {}) }); job.earned = earned; job.good = good; sfx(good >= job.of * .7 ? 'levelup' : 'paper', { vol: .7 }); react(good >= job.of * .7 ? 'fist' : 'hips', good >= job.of * .7 ? 'happy' : 'idle', 2.4);
    const bad = job.of - good; say(job.id === 'cool' ? (bad ? 'You looked. Most people never do. Have a tea, then go and be difficult for somebody.' : "All of them, second time round. So you DO know it. You just have to know it with someone shouting.")
      : !bad ? `${good} out of ${job.of}. I'd say well done, but my knee's playing up.` : good >= job.of * .6 ? `${good} of ${job.of}. Lenny would be loosening his collar.` : KEEP[job.id] ? `${good} of ${job.of}. Keep one thing. ${KEEP[job.id]} Go again while the stool's warm.` : `${good} of ${job.of}. The stool doesn't mind. Go again while it's warm.`);
  }
  const tellWords = t => ({ tie: 'Straightens his tie.', sweat: 'Sweating.', ear: 'Hand on his ear.', taps: 'Typing.', moon: 'Yelled MOON.', spout: 'Spouting.' }[t] || 'No tell.');

  // ---------- chalk
  const BX = 136, BW = 258, cap = (x, s, X, Y, col = CHALK, align = 'center') => text(x, s, X, Y, { col, align });
  function slate(x, X, Y, w, h) {
    rect(x, 'rgba(8,4,18,.5)', X + 3, Y + 4, w, h); rect(x, '#3a2218', X - 1, Y - 1, w + 2, h + 2); rect(x, '#8a5a34', X, Y, w, h); rect(x, '#a8744a', X, Y, w, 1); rect(x, SLATE, X + 4, Y + 4, w - 8, h - 8); rect(x, 'rgba(255,255,255,.03)', X + 14, Y + 10, w * .4, h * .3); rect(x, 'rgba(255,255,255,.025)', X + w * .5, Y + h * .5, w * .42, h * .34);
    rect(x, '#5c3a22', X + 20, Y + h - 1, w - 40, 3); rect(x, '#fffaf0', X + 34, Y + h - 3, 9, 2); rect(x, '#ff9ac8', X + 47, Y + h - 3, 6, 2);
  }
  /** Every total, how likely it is, and what a client who has seen the dice would do about it. */
  function totals(x, X, Y, w, h) {
    const priced = !!view && (q.kind !== 'left'), known = view && K.chanceKnows(view) > .5 && view.past.length, plain = view?.mults?.some(m => m > 1);
    let list = q.bars || (plain ? K.picture(view, bid, ask) : known ? K.picture(view, bid, ask) : K.spread(q.up, q.hidden)); if (!list.length) return;
    const all = known && !plain ? K.spread(q.up, q.hidden) : list, left = q.kind === 'left' ? (mode === 'told' ? q.left : null) : q.left, lows = priced || q.kind === 'left' ? q.kind === 'left' ? q.quote : [bid, ask] : [];
    const flags = q.kind === 'left' ? q.quote : priced ? [bid, ask] : null, b2 = mode === 'told' && out?.j && !out.ok ? [out.j.best.bid, out.j.best.ask] : null;
    const lo = Math.min(all[0].total, ...(q.answer !== undefined && mode === 'told' ? [q.answer] : []), ...lows, ...(b2 || [])) - .8, hi = Math.max(all.at(-1).total, ...lows, ...(b2 || [])) + .8, u = w / (hi - lo), at = v => X + (v - lo) * u, base = Y + h - 11, top = Math.max(...list.map(b => b.p)), step1 = list.length > 1 ? Math.min(...list.slice(1).map((b, i) => b.total - list[i].total)) : 1, bw = Math.max(2, Math.min(15, u * step1 - 2)), room = h - 32, grow = clamp(age * 2.5);
    const paint = priced && K.chanceKnows(view) > .5 && (q.paint || mode === 'told' || (mode === 'ask' && (job.level || 9) < 3)) ;
    if (flags) { const [a, b] = flags; rect(x, paint ? 'rgba(125,255,180,.13)' : 'rgba(255,255,255,.07)', at(a), Y + 10, at(b) - at(a), base - Y - 10); const s1 = `BID ${num(a)}`, s2 = `ASK ${num(b)}`, n1 = width(s1), n2 = width(s2); let x1 = at(a) + 1 - n1, x2 = at(b) - 1; x1 = Math.max(X, x1); x2 = Math.max(x1 + n1 + 5, x2); x2 = Math.min(X + w - n2, x2); x1 = Math.min(x1, x2 - n1 - 5); // the names never touch, even right at the edge
      for (const v of [a, b]) rect(x, v === a ? BLUE : GOLD, Math.round(at(v)) - .5, Y + 8, 1.5, base - Y - 8); cap(x, s1, x1, Y + 6, BLUE, 'left'); cap(x, s2, x2, Y + 6, GOLD, 'left'); }
    const mean = q.answer !== undefined && (q.kind === 'show' || mode === 'told') ? q.answer : null, gone = b => left && !left.includes(b.total);
    if (all !== list) for (const b of all) if (!list.some(a => a.total === b.total)) { rect(x, '#3a4c47', at(b.total) - bw / 2, base - 6, bw, 6); }
    for (const b of list) {
      const o = view && paint && !q.bars ? K.ifKnown(view, b.total, bid, ask) : null, H = Math.max(2, Math.round(b.p / top * room * grow)), out1 = gone(b), col = out1 ? '#3a4c47' : o && paint ? (o.side ? RED : GREEN) : CHALK, L = at(b.total) - bw / 2;
      rect(x, col, L, base - H, bw, H); rect(x, 'rgba(20,40,34,.25)', L + bw * .7, base - H, bw * .3, H); if (out1) { for (let k = 0; k < bw; k++) rect(x, RED, L + k, base - 2 - k * .5, 1.5, 1.5); }
      if (o?.side && paint && u > 15 && !out1) cap(x, num(o.edge), at(b.total) + .5, base - H - 2, RED);
      if (mean !== null && Math.abs(at(b.total) - at(mean)) < 8) continue; if (u * step1 > 11 || (b.total - list[0].total) % (u * step1 > 6 ? 2 : 4) === 0) cap(x, num(b.total), at(b.total) + .5, base + 9, out1 ? '#6f8a82' : DIM);
    }
    rect(x, CHALK, X, base, w, 1);
    if (priced && !paint && !q.answer && (mode === 'told' || q.sums) && Number.isInteger(view.pub * 2)) { const F = at(view.pub); for (let k = Y + 10; k < base; k += 4) rect(x, GOLD, F - .5, k, 1.5, 2); cap(x, 'FAIR', F, base - 3, C.ink); rect(x, GOLD, F - 11, base - 12, 22, 11); cap(x, 'FAIR', F + .5, base - 3, C.ink); }
    if (mean !== null) { // the point it all balances on
      const slide = clamp((mode === 'told' ? out.t : now - stepAt) * 1.8), M = lerp(X + 6, at(mean), 1 - (1 - slide) ** 3); for (let i = 0; i < 6; i++) rect(x, GOLD, M - i, base + 1 + i, i * 2 + 1, 1); if (slide >= 1) { rect(x, GOLD, M - .5, Y + 14, 1, base - Y - 14); const s = num(mean), W1 = width(s) + 8; rect(x, GOLD, clamp(M - W1 / 2, X, X + w - W1), Y + 10, W1, 11); cap(x, s, clamp(M, X + W1 / 2, X + w - W1 / 2), Y + 19, C.ink); } }
    if (b2) { const y = base - 3; rect(x, GREEN, at(b2[0]), y, at(b2[1]) - at(b2[0]), 2); for (const v of b2) rect(x, GREEN, at(v) - .5, y - 6, 1.5, 9); }
  }
  /** A row of small bars, one for each width or each slide: what the price is worth, so you can see where the best is. */
  function curve(x, X, Y, w, h, slide) {
    const list = slide ? K.bySlide(view, bid, ask) : K.byWidth(view, bid, ask); if (!list.length) return; const vals = list.map(a => a.value), hi = Math.max(0, ...vals), lo = Math.min(0, ...vals), span = hi - lo || 1, room = h - 22, z = Y + 11 + hi / span * room, u = w / list.length, best = Math.max(...vals), mid = (bid + ask) / 2 - view.pub;
    cap(x, slide ? 'SLIDE BOTH' : 'EVERY WIDTH', X + w / 2, Y + 7, DIM);
    list.forEach((a, i) => { const me = slide ? Math.abs(a.at - mid) < .01 : Math.abs(a.at - (ask - bid)) < .01, H = a.value / span * room, col = me ? GOLD : a.value > best - 1e-6 ? GREEN : a.value < 0 ? '#a85a54' : '#5f8f7c'; rect(x, col, X + i * u + .5, H > 0 ? z - H : z, Math.max(1.5, u - 1), Math.max(1.5, Math.abs(H))); if (!slide && a.at % 1 === 0 && (list.length > 12 ? a.at % 4 === 1 : a.at % 2 === 1 || w > 100)) cap(x, a.at, X + i * u + u / 2 + .5, Y + h, me ? GOLD : DIM); });
    rect(x, CHALK, X, z, w, .5); if (slide) { cap(x, 'DOWN', X, Y + h, DIM, 'left'); cap(x, 'UP', X + w, Y + h, DIM, 'right'); }
  }
  /** What holding costs at the bell: one column for each number of lots, yours in gold, and the block you would lose next in red. */
  function tower(x, X, Y, w, h) {
    const p = Math.abs(view.pos), most = Math.max(6, p + 1), top = K.bellCost(most, view.P), u = w / (most + 1), base = Y + h - 11, room = h - 26; cap(x, 'HOLDING COSTS, AT THE BELL', X, Y + 6, DIM, 'left');
    for (let i = 0; i <= most; i++) { const H = K.bellCost(i, view.P) / top * room * clamp(age * 2.5), me = i === p, L = X + i * u + 2, was = i ? K.bellCost(i - 1, view.P) / top * room : 0; rect(x, me ? GOLD : '#4f7468', L, base - H, u - 4, Math.max(1, H)); if (me && i) rect(x, RED, L, base - H, u - 4, Math.max(1, H - was)); cap(x, i, L + u / 2 - 1.5, base + 9, me ? GOLD : DIM); }
    if (p) { const H = K.bellCost(p, view.P) / top * room * clamp(age * 2.5), s = `LAST ONE: ${num(K.bellCost(p, view.P) - K.bellCost(p - 1, view.P))}`; cap(x, s, X + p * u - 3, Math.max(Y + 18, base - H + 7), RED, p > 2 ? 'right' : 'left'); }
    rect(x, CHALK, X, base, w, 1);
  }
  let stepAt = 0;
  const cell = (x, label, v, X, col, tint, on, side) => {
    rect(x, '#120c1c', X - 1, 119, 70, 24); rect(x, col, X, 120, 68, 22); rect(x, on ? '#fffdf6' : '#d9cfae', X + 25, 121.5, 41, 19); text(x, label, X + 13, 134, { align: 'center', col: C.ink }); text(x, num(v), X + 46, 135.5, { f: 'big', align: 'center', col: C.ink }); void tint;
    if (on) for (const [k, d, dx] of side === 'bid' ? [['S', -1, 0], ['W', 1, 13]] : [['v', -1, 0], ['^', 1, 13]]) { arrowKey(x, k, X + 71 + (dx ? 13 : 0), 125); hot.push({ x: X + 70 + dx, y: 118, w: 13, h: 26, act: () => nudge(side, d) }); }
  };
  function arrowKey(x, k, X, Y) { if (k !== 'v' && k !== '^') return void key(x, k, X, Y); rect(x, '#0c0913', X, Y, 12, 12); rect(x, '#fff7e2', X + 1, Y + 1, 10, 9); rect(x, '#b9a98a', X + 1, Y + 9, 10, 2); for (let i = 0; i < 3; i++) rect(x, C.ink, X + 5 - i, k === '^' ? Y + 3 + i : Y + 6 - i, i * 2 + 2, 1); }
  function board(x) {
    slate(x, BX, 6, BW, 146); const L = BX + 12, R = BX + BW - 12, live = mode === 'ask' || (q.live && !q.finished), crowd = view?.P.crowd, line1 = !crowd && view && !['totals'].includes('') && (view.P.live || view.P.tideMax);
    // the dice, what he is doing, and how you are getting on
    let X = L; [...q.up, ...Array(q.hidden).fill(0)].forEach((v, i) => { const m = (q.mults || view?.mults)?.[i] || 1; if (m > 1) rect(x, '#ffb627', X - 1.5, 12.5, 33, 18); die(x, v, X, 14); X += 19; if (m > 1) { cap(x, `x${m}`, X + 5, 25, C.ink); X += 15; } });
    let W1 = 0; if (q.tell || view) { const t = { tie: 'STRAIGHT TIE', sweat: 'SWEATING', ear: 'HAND ON EAR', taps: 'TYPING', moon: 'MOON!', spout: 'SPOUTING' }[q.tell] || 'NO TELL'; W1 = tape(x, t, X + 4, 15, { col: { tie: '#d9a8ff', sweat: '#8fd4ff', ear: '#ffc08a' }[q.tell] || '#b9c8c0' }); }
    if (crowd || (view?.pos && view.P.tideMax)) { const s = view.pos ? `${view.pos > 0 ? 'LONG' : 'SHORT'} ${Math.abs(view.pos)}` : 'FLAT'; tape(x, s, X + 4 + W1 + 4, 15, { col: view.pos ? '#ffcf4a' : '#b9c8c0' }); }
    if (job && q.kind !== 'show') for (let i = 0; i < job.of; i++) { const m = marks[i], k = R - (job.of - i) * 9 + 2; rect(x, m === undefined ? '#40564f' : m ? GREEN : RED, k, 18, 7, 7); if (i === marks.length - (mode === 'told' ? 1 : 0)) rect(x, GOLD, k, 27, 7, 1.5); }
    // the picture
    const told = mode === 'told', side = view && (told || q.sums), w1 = side ? 164 : R - L; // the small chart gives the answer away, so it waits
    if (crowd) { tower(x, L, 38, side ? 150 : 158, 76); if (side) curve(x, L + 168, 38, R - L - 168, 76, true); else view.shouts.forEach((c, i) => { rect(x, c.side > 0 ? '#1f5a40' : '#6a2a34', L + 172, 40 + i * 24, 60, 20); cap(x, `${c.side > 0 ? 'BUY' : 'SELL'} ${c.lots}!`, L + 202, 53 + i * 24, c.side > 0 ? GREEN : '#ffb0a4'); }); }
    else if (line1) { if (told) curve(x, L, 38, R - L, 74, true); else { cap(x, `FAIR NOW: ${num(view.pub)}`, (L + R) / 2, 70, CHALK); cap(x, view.P.live ? (q.was?.live ? 'A DIE TURNED UNDER YOUR PRICE' : 'NO NEWS. JUST A PRICE') : `YOU HELD ${sign(view.pos) || 0}. PUSHES SO FAR: ${sign(view.tide) || 0}`, (L + R) / 2, 86, DIM); } }
    else if (q.kind === 'answer' || (job.id === 'fair' && mode === 'ask' && job.level > 1)) { cap(x, q.twice ? 'PAYS DOUBLE THE TOTAL' : q.kind === 'gold' ? 'GOLD COUNTS MORE' : q.kind === 'pair' || q.kind === 'face' ? 'SOMEBODY LET SOMETHING SLIP' : 'ADD WHAT YOU SEE, AVERAGE THE REST', (L + R) / 2, 70, DIM); text(x, '?', (L + R) / 2, 108, { f: 'big', scale: 2, align: 'center', col: '#40564f' }); }
    else if (q.kind === 'show' && !q.view && !q.bars) { cap(x, 'WHAT IS ALL THREE WORTH?', (L + R) / 2, 78, DIM); }
    else { totals(x, L, 38, w1, 76); if (side) curve(x, L + 172, 38, R - L - 172, 76, false); }
    // the bottom row: your price, or your number, or how the two compare
    if (q.finished || (q.kind === 'show' && view && !q.live)) { const s = K.split(view, bid, ask), l = crowd && K.ledger(view, bid, ask); if (q.sums) sums(x, crowd ? [['ON TRADES', l.made], ['AT THE BELL', l.saved], ['ALL TOLD', l.all]] : s.chance > .5 ? [['HE HAS SEEN THEM', s.knows], ['HE TRADES', `${Math.round(s.trades * 100)}%`]] : [['HE NEEDS IT', s.needs], ['WIDTH', num(ask - bid)]], L, R); else cap(x, `${num(bid)} AT ${num(ask)}`, (L + R) / 2, 135, GOLD); }
    else if (q.live || (mode === 'ask' && q.kind === 'price')) { cell(x, 'BID', bid, L, BLUE, 0, live, 'bid'); cell(x, 'ASK', ask, L + 112, GOLD, 0, live, 'ask'); if (q.live && !crowd) cap(x, sign(K.split(view, bid, ask).knows) || '0', R + 2, 128, RED, 'right'); if (q.live && !crowd) cap(x, 'A GO', R + 2, 140, DIM, 'right'); }
    else if (mode === 'ask') { const s = typed || '', blink = Math.sin(now * 6) > 0 ? '_' : ' '; cap(x, 'YOUR NUMBER', L, 134, DIM, 'left'); rect(x, '#120c1c', L + 74, 118, 90, 25); rect(x, '#fffdf6', L + 75, 119, 88, 23); text(x, s + (s.length < 6 ? blink : ''), L + 119, 137, { f: 'big', align: 'center', col: C.ink }); }
    else if (told) {
      const pop = clamp(out.t / .15), word = out.ok ? 'CLEAN READ' : out.soft ? 'CLOSE' : 'NOT CLEAN';
      if (out.j) { const j = out.j; cap(x, `YOU  ${num(j.bid)} AT ${num(j.ask)}`, L, 129, out.ok ? GREEN : RED, 'left'); cap(x, sign(j.value) || '0', L + 122, 129, out.ok ? GREEN : RED, 'right'); cap(x, `BEST  ${num(j.best.bid)} AT ${num(j.best.ask)}`, L, 142, GREEN, 'left'); cap(x, sign(j.best.value) || '0', L + 122, 142, GREEN, 'right'); cap(x, 'HEALTH', L + 127, 129, DIM, 'left'); cap(x, 'A GO', L + 127, 142, DIM, 'left'); if (out.did) cap(x, `HE ${out.did}`, R, 143, CHALK, 'right'); }
      else { cap(x, `YOU  ${num(out.given)}`, L, 129, out.ok ? GREEN : RED, 'left'); cap(x, `EXACT  ${num(q.answer)}`, L, 142, GREEN, 'left'); }
      tape(x, out.j ? word : out.ok ? 'RIGHT' : out.soft ? 'CLOSE' : 'NOT YET', R, out.did ? 121 : 125 - (1 - pop) * 6, { align: 'right', col: out.ok ? '#7dffb8' : out.soft ? '#ffc24a' : '#ff9a8a' });
      if (out.up) tape(x, out.up > 0 ? `LEVEL ${job.level}` : `BACK TO ${job.level}`, R - 74, 125, { align: 'right', col: '#ffcf4a' });
    }
  }
  const sums = (x, list, L, R) => { const w = (R - L) / list.length; list.forEach(([s, v], i) => { const X = L + w * i + w / 2; cap(x, s, X, 127, DIM); text(x, typeof v === 'number' ? sign(v) || '0' : v, X, 143, { f: 'big', align: 'center', col: typeof v !== 'number' ? CHALK : v < -.05 ? RED : v > .05 ? GREEN : CHALK }); }); };
  function talk(x, more) { // Vega's words, always in the same place
    rect(x, 'rgba(8,4,18,.5)', 9, 162, 384, 43); rect(x, '#1a0e18', 5, 157, 390, 45); rect(x, '#c04a86', 6, 158, 388, 43); rect(x, '#fffaf0', 9, 160, 383, 39); tape(x, 'VEGA', 14, 150, { col: '#ff9ac8' }); let left = Math.floor(n);
    wrap(line, 368).slice(0, 3).forEach((l, i) => { text(x, l.slice(0, Math.max(0, left)), 16, 173 + i * 11.5, { f: 'txt', col: C.ink }); left -= l.length; }); hot.push({ x: 6, y: 158, w: 388, h: 43, act: confirm }); void more;
  }
  function menu(x) {
    const X = 206, W2 = 188; slate(x, X, 22, W2, 176); text(x, 'THE CRAFT', X + 12, 41, { f: 'big', col: CHALK }); cap(x, 'NO CLOCK', X + W2 - 12, 40, GOLD, 'right');
    ITEMS.forEach((it, i) => {
      const y = 48 + i * 28.5, on = i === pickN, m = mine()[it.id], lv = m?.level || 0; if (on) { rect(x, '#ffd45a', X + 8, y, W2 - 16, 27); rect(x, '#d8324a', X + 8, y, 3, 27); }
      text(x, it.name, X + 16, y + 10.5, { col: on ? C.ink : GOLD }); text(x, it.line, X + 16, y + 22.5, { f: 'txt', col: on ? C.ink : CHALK });
      if (it.id === 'six') cap(x, m ? `BEST ${m.best}/6` : 'NEW', X + W2 - 13, y + 10.5, on ? '#8a1c30' : GREEN, 'right'); else for (let k = 0; k < 5; k++) { const c = k < lv ? (on ? '#8a4c00' : GOLD) : on ? '#d8b04a' : '#40564f'; rect(x, c, X + W2 - 48 + k * 7.5, y + 4, 5.5, 6); }
      hot.push({ x: X + 8, y, w: W2 - 16, h: 27, act: () => { if (pickN === i) confirm(); else { pickN = i; sfx('move'); } } });
    });
  }
  function ending(x) {
    slate(x, BX, 6, BW, 146); const M = BX + BW / 2, it = ITEMS.find(a => a.id === job.id); cap(x, it ? it.name : 'GONE OVER WITH VEGA', M, 26, GOLD); text(x, `${job.good} OF ${job.of}`, M, 62, { f: 'big', scale: 2, align: 'center', col: CHALK });
    for (let i = 0; i < job.of; i++) rect(x, marks[i] ? GREEN : RED, M - job.of * 8 + i * 16 + 2, 72, 12, 8);
    if (job.level) { cap(x, `YOUR LEVEL: ${job.level} OF 5`, M, 98, CHALK); for (let k = 0; k < 5; k++) rect(x, k < job.level ? GOLD : '#40564f', M - 45 + k * 18.5, 103, 15, 7); } else if (job.id === 'six') cap(x, `THE DICE CAME TO ${job.game.total}. CLIENTS: ${[0, 3].map(i => job.game.log[i].mode === 'knows' ? 'KNEW' : 'NEEDED').join(', ')}`, M, 100, DIM);
    cap(x, `+${job.earned.xp} XP   +${job.earned.coins} COINS`, M, 134, GOLD);
  }

  // ---------- keys
  function nudge(side, d) {
    if (!(mode === 'ask' && q.kind === 'price') && !(q?.live && !q.finished)) return; const was = bid + '/' + ask;
    if (side === 'both') { if (K.allowed(view, bid + d * .5, ask + d * .5)) { bid += d * .5; ask += d * .5; } } else[bid, ask] = side === 'bid' ? K.fit(view, bid + d * .5, ask, 'bid') : K.fit(view, bid, ask + d * .5, 'ask');
    if (was !== bid + '/' + ask) { sfx('select', { vol: .5, pitch: side === 'bid' ? .9 : 1.1 }); moved = true; } if (q.live && !q.finished && q.until()) { q.finished = true; say(q.done); sfx('combo'); react('fist', 'happy'); }
  }
  function confirm() {
    if (typing()) { n = line.length; return; }
    if (mode === 'menu') return start(ITEMS[pickN].id);
    if (mode === 'show') { if (q.live && !q.finished) return void sfx('back'); step++; stepAt = now; sfx('select', { vol: .5 }); return step < job.steps.length ? showStep() : next(); }
    if (mode === 'intro') return next(); if (mode === 'ask') return answer(); if (mode === 'told') return next();
    if (mode === 'end') { if (job.id === 'cool') return ctx.exit(); mode = 'menu'; zoomTo = 0; const i = ITEMS.findIndex(a => a.id === job.id); if (job.good >= job.of * .6) pickN = Math.min(i + 1, ITEMS.length - 1); job = q = view = null; say(pickOf(HELLO)); sfx('paper'); }
  }
  const skip = () => { if (mode !== 'show') return false; sfx('paper'); next(); return true; };
  const KEYS = { KeyW: ['bid', 1], KeyS: ['bid', -1], ArrowUp: ['ask', 1], ArrowDown: ['ask', -1], ArrowRight: ['both', 1], KeyD: ['both', 1], ArrowLeft: ['both', -1], KeyA: ['both', -1] };
  if (args.cool) cool(); else { say(mine().seen ? pickOf(HELLO) : "This is my corner. No clock, nobody watching. I show you one, then you do six. Start at the top."); if (!mine().seen) keep({ seen: 1 }); D.set([5, 2], 1); if (args.drill) start(args.drill); }

  const A = [new THREE.Vector3(-.2, 1.75, 7.1), new THREE.Vector3(-.2, 1.42, 0)], Z = [new THREE.Vector3(-.25, 1.62, 5.0), new THREE.Vector3(-.25, 1.02, 0)], eye = V(0, 0, 0), look = V(0, 0, 0);
  return {
    scene, camera, hot, bg: '#120b22', grade: { exposure: 1.08, vignette: .5, bloom: .75 }, ui: { get mode() { return mode; }, get q() { return q; }, get view() { return view; }, get job() { return job; }, get price() { return [bid, ask]; }, get out() { return out; }, set(b, a) { bid = b; ask = a; }, type(s) { typed = s; }, get line() { return line; } },
    update(dt, t, beat) {
      now += dt; age += dt; if (out) out.t += dt; if (stay > 0 && (stay -= dt) <= 0) vega.pose(mode === 'show' ? 'point' : 'hips');
      if (dt && typing()) { const f = n; n = Math.min(line.length, n + dt * 62); ctx.audio.speak?.('vega', line, f, n, { vol: .7 }); } vega.talking = typing();
      zoom = lerp(zoom, zoomTo, 1 - Math.exp(-5 * dt)); eye.lerpVectors(A[0], Z[0], zoom); look.lerpVectors(A[1], Z[1], zoom); camera.position.copy(eye); camera.position.x += Math.sin(t * .23) * .03; camera.lookAt(look); camera.updateMatrixWorld();
      vega.update(dt, t, beat?.phase || 0); you.update(dt, t, beat?.phase || 0); D.update(dt); shade.rotation.z = Math.sin(t * .8) * .025;
      steam.forEach((m, i) => { const k = (t * .35 + i / steam.length) % 1; m.position.set(-.24 + Math.sin(t + i * 2) * .06 * k + k * .12, 1.03 + k * .8, -.35); m.scale.setScalar(.35 + k * 1.3); m.rotation.z = i + t * .4; m.material.opacity = .2 * Math.sin(k * Math.PI); });
    },
    draw(x, t) {
      hot.length = 0; let X = 6; const add = (k, s, act, col) => { X += chip(x, hot, k, s, X, 205, act, col) + 4; };
      if (mode === 'menu') {
        tape(x, "VEGA'S CORNER", 7, 7); menu(x); const p = vega.headAt(), [hx, hy] = project(camera, p.x, p.y + .4, p.z), L = wrap(line, 150); bubble(x, L, 8, 26, hx, Math.max(hy, 26 + L.length * 11 + 16), { shown: n });
        add('UP DOWN', 'PICK', () => { pickN = (pickN + 1) % ITEMS.length; }); add('ENTER', 'SIT DOWN', confirm, GREEN); add('Q', 'LEAVE', () => ctx.exit()); return;
      }
      if (mode === 'end') { ending(x); talk(x); add('ENTER', job.id === 'cool' ? 'BACK TO THE GYM' : 'BACK TO THE BOARD', confirm, GREEN); return; }
      const it = ITEMS.find(a => a.id === job.id); tape(x, it ? it.name : 'YOUR OWN PRICES', 7, 7); if (job.level) tape(x, `LEVEL ${job.level}`, 7, 22, { col: '#ffcf4a' }); if (mode === 'intro') tape(x, `V ${job.rival === RIVALS.lenny ? 'LENNY' : job.rival === RIVALS.moe ? 'MOE' : job.rival === RIVALS.jack ? 'JACK' : job.rival === RIVALS.nano ? 'NANO' : 'THE WHALE'}`, 7, 22, { col: '#ffcf4a' });
      board(x); talk(x); const pricing = (mode === 'ask' && q.kind === 'price') || (q.live && !q.finished);
      if (TOUCH.on && (pricing || (q.live && !q.finished))) { TOUCH.pair('BID', 'KeyS', 'KeyW'); TOUCH.pair('ASK', 'ArrowDown', 'ArrowUp'); }
      if (q.live && !q.finished) add('LEFT RIGHT', 'BOTH', () => {}); else if (mode === 'ask' && q.kind !== 'price') { add('0-9', 'TYPE IT', () => {}); add('ENTER', 'THAT ONE', confirm, GREEN); } else { if (pricing) add('LEFT RIGHT', 'BOTH', () => nudge('both', 1)); add('ENTER', mode === 'ask' ? "THAT'S MY PRICE" : mode === 'told' ? (marks.length >= job.of ? 'FINISH' : 'NEXT') : 'GO ON', confirm, GREEN); }
      if (mode === 'show') add('X', 'SKIP THE LESSON', skip, '#d9cfee');
      if (pricing) text(x, `${num(ask - bid)} WIDE, MOST ${view.width}`, 392, 217, { align: 'right', col: '#ffe06a', out: NIGHT });
    },
    confirm, press(c, repeat) {
      if (mode === 'menu') { const d = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[c]; if (d) { pickN = (pickN + d + ITEMS.length) % ITEMS.length; sfx('move'); return true; } if (/^Digit[1-5]$/.test(c)) { pickN = +c[5] - 1; sfx('move'); return true; } return false; }
      if (c === 'KeyX' && !repeat) return skip();
      if (mode === 'ask' && q.kind !== 'price') { const m = /^(?:Digit|Numpad)(\d)$/.exec(c); if (m) { if (typed.length < 5) typed += m[1]; sfx('tick', { vol: .4 }); return true; } if (c === 'Period' || c === 'NumpadDecimal' || c === 'Comma') { if (!typed.includes('.')) typed += '.'; return true; } if (c === 'Backspace') { typed = typed.slice(0, -1); return true; } return false; }
      if (KEYS[c]) { nudge(...KEYS[c]); return true; } return false;
    },
    back() { if (mode === 'menu') { ctx.exit(); return true; } if (mode === 'end' || job?.id === 'cool') return false; mode = 'menu'; zoomTo = 0; job = q = view = out = null; say('Leave it there, then. It keeps.'); sfx('back'); return true; },
  };
}
