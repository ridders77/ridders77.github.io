// The corporate ladder is a lift. The building is cut open like a doll's house: seven floors, one for each job, with you on every floor
// you have earned and only a shape in the dark on the others. Being promoted is a ride up one floor, with the press waiting.
import { THREE, W, H, V, mat, box, plane, cyl, ball, torus, limb, put, group, sun, point, specks, rain, tex, fitted, cam, project, bake, OL, pool, lerp, clamp } from './kit.js';
import { LADDER, make, you } from './cast.js';
import { text, ticket, key, rect, C, wrap, width } from './hud.js';
import { chip } from './vending.js';
import { TOUCH } from './touch.js';

const N = LADDER.length, POSE = ['wave', 'idle', 'point', 'shrug', 'fold', 'phone', 'cheer'], DARK = new THREE.Color('#0b0818');
const GOLD = ['#fff6d8', '#ffd45a', '#ff9a3a'];
const TALL = 2.75, SPOT = -1.15, SHAFT = -4.15; // height of a floor, where you stand on it, and the middle of the lift shaft
const Y = i => i * TALL, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };

/** Paint a person (or a whole floor) as a silhouette (k = 1), or give the colours back (k = 0). In between: the lights are low. */
function shade(root, k) {
  root.traverse(o => {
    if (!o.isMesh || o.material.transparent) return;
    const colour = o.geometry.attributes.color, glow = o.geometry.attributes.glow;
    if (colour) return shadeBaked(o, colour, glow, k);
    if (!o.userData.lit) {
      o.userData.lit = o.material;
      o.userData.dim = new THREE.MeshLambertMaterial({ color: DARK, side: o.material.side });
      o.userData.owned = [o.userData.lit, o.userData.dim];
    }
    o.material = k ? o.userData.dim : o.userData.lit;
  });
}
function shadeBaked(o, colour, glow, k) {
  const [c0, g0] = o.userData.keep ||= [colour.array.slice(), glow?.array.slice()], to = [DARK.r, DARK.g, DARK.b];
  for (let i = 0; i < colour.array.length; i++) colour.array[i] = lerp(c0[i], to[i % 3], k);
  colour.needsUpdate = true;
  if (!glow) return;
  for (let i = 0; i < glow.array.length; i++) glow.array[i] = g0[i] * (1 - k);
  glow.needsUpdate = true;
}

// ---------- the seven floors: [wall, lower wall, carpet, lamp, furniture]. Furniture stands from x = 0 to 4.4, with its back to z = -2.6.
const lit = (c, g = 1) => mat(c, { glow: g }), screen = (x, y, c, w = .7, h = .46, z = -1.5) => [box(w + .1, h + .1, .08, '#17131f', x, y, z), box(w, h, .02, lit(c, .9), x, y, z + .05), box(w * .6, .03, .02, lit('#ffffff', .9), x - .05, y + h * .15, z + .065), box(w * .35, .03, .02, lit('#ffffff', .9), x - .12, y - h * .1, z + .065)];
const table = (x, w, c, leg = '#2a2238', h = .82) => [box(w, .1, .8, c, x, h, -1.4), box(.1, h, .7, leg, x - w / 2 + .1, h / 2, -1.4), box(.1, h, .7, leg, x + w / 2 - .1, h / 2, -1.4)];
const plant = (x, z, pot = '#d8743a') => [cyl(.2, .15, .34, 8, pot, x, .17, z), ...[0, 1, 2, 3, 4].map(i => limb([x, .3, z], [x + Math.sin(i * 1.26) * .32, .85 + (i % 2) * .25, z + Math.cos(i * 1.26) * .2], .06, .015, i % 2 ? '#3aa86a' : '#2a8a54', 5))];
const FLOORS = [
  ['#66705a', '#4a5444', '#5a5248', '#ffe0a0', () => [ // the post room
    ...[.9, 1.6].map(y => box(2.5, .08, .6, '#8a6a4a', 1.5, y, -2.2)), ...[.3, 2.7].map(x => box(.08, 2, .6, '#6a4e38', x, 1, -2.2)), ...[[.6, 1.14, '#c89858'], [1.2, 1.1, '#b07a44'], [1.9, 1.17, '#d8a868'], [2.4, 1.08, '#a87040'], [.8, 1.82, '#d8a868'], [1.5, 1.8, '#c89858'], [2.2, 1.85, '#b07a44']].map(([x, y, c]) => box(.42, .4, .4, c, x, y, -2.15)),
    box(1.1, .5, .8, '#c89858', 1, .25, -1.2), box(.12, .51, .81, '#e9dfc6', 1, .255, -1.2), box(.7, .42, .6, '#d8a868', .9, .71, -1.2, [0, .3, 0]), ...[0, 1, 2, 3, 4, 5, 6].map(i => cyl(.09, .07, .16, 8, i % 2 ? '#fffaf0' : '#f0dcc0', 2.15 + Math.sin(i * 2) * .03, .08 + i * .15, -.9)), ...[0, 1, 2].map(i => cyl(.09, .07, .16, 8, '#fffaf0', 2.42, .08 + i * .15, -.75))]],
  ['#7f9aa8', '#5f7a8c', '#4a5a70', '#e8f8ff', () => [ // the cubicles
    ...table(1.2, 2.1, '#e9e4d6'), ...[.6, 1.7].flatMap(x => [box(.56, .46, .4, '#d8cdb4', x, 1.13, -1.5), box(.42, .3, .02, lit('#5affb0', .8), x, 1.15, -1.29)]), box(.06, .7, .9, '#4a86a8', 1.15, 1.2, -1.5), box(2.5, 1.25, .08, '#4a86a8', 1.2, .85, -2),
    cyl(.17, .17, .8, 8, '#fffaf0', 2.75, .4, -1.7), cyl(.2, .16, .46, 10, lit('#6ac8ff', .5), 2.75, 1.04, -1.7), box(.8, .6, .03, '#fffaf0', .3, 1.95, -2.55), limb([0, 1.78, -2.52], [.6, 2.12, -2.52], .03, .03, '#d8324a', 4)]],
  ['#3f6296', '#2c4670', '#40384e', '#ffd890', () => [ // your first own book
    ...table(1.3, 2, '#a8683a'), ...screen(.85, 1.3, '#35e07a'), ...screen(1.7, 1.3, '#ffb03a'), box(.7, .05, .26, '#e9dfc6', 1.2, .9, -1.12), box(1.5, .8, .05, '#fffaf0', 1.3, 2.05, -2.55), limb([.7, 1.85, -2.5], [1.1, 2.1, -2.5], .025, .025, '#2a6ae0', 4), limb([1.1, 2.1, -2.5], [1.4, 1.95, -2.5], .025, .025, '#2a6ae0', 4), limb([1.4, 1.95, -2.5], [1.9, 2.3, -2.5], .025, .025, '#2a6ae0', 4),
    ...[0, 1, 2, 3].map(i => box(.6, .08, .6, i % 2 ? '#e9dfc6' : '#d8442c', 2.75, .04 + i * .085, -1.1, [0, i * .2, 0])), cyl(.1, .08, .2, 8, '#d8443c', 2.1, .97, -1.15)]],
  ['#452c7a', '#2f1c5a', '#241c40', '#ffb0dc', () => [ // too many screens
    ...[0, 1, 2].flatMap(i => screen(.55 + i * .85, 1.95, ['#ff3a9a', '#35e0c0', '#ffcf4a'][i], .7, .46, -2.4)), ...[0, 1, 2].flatMap(i => screen(.55 + i * .85, 1.35, ['#35e0c0', '#ff3a9a', '#6a8aff'][i], .7, .46, -2.2)), ...table(1.4, 2.5, '#17131f', '#ff3a9a'), box(2.4, .04, .04, lit('#35e0c0', 1.6), 1.4, .76, -.99), box(.7, .05, .26, '#c9ccd8', 1.2, .9, -1.12), ...plant(2.95, -1.2, '#35e0c0')]],
  ['#c4683e', '#8a402c', '#33505a', '#ffc48a', () => [ // the bike has its own wall
    ...[.75, 2.05].map(x => torus(.42, .045, '#1c1a26', x, 1.65, -2.4, [0, 0, 0], 16)), limb([.75, 1.65, -2.36], [1.2, 2.15, -2.36], .04, .04, '#35d0c8', 6), limb([1.2, 2.15, -2.36], [1.85, 2.15, -2.36], .04, .04, '#35d0c8', 6), limb([1.2, 2.15, -2.36], [1.4, 1.6, -2.36], .04, .04, '#35d0c8', 6), limb([1.4, 1.6, -2.36], [1.85, 2.15, -2.36], .04, .04, '#35d0c8', 6), limb([.75, 1.65, -2.36], [1.4, 1.6, -2.36], .035, .035, '#35d0c8', 6), limb([2.05, 1.65, -2.36], [1.82, 2.3, -2.36], .04, .04, '#35d0c8', 6), box(.3, .07, .14, '#1c1a26', 1.17, 2.25, -2.36), limb([1.7, 2.32, -2.36], [2, 2.32, -2.36], .035, .035, '#1c1a26', 5),
    ...table(1.5, 1.7, '#e8c890', '#e9e4d6', .98), box(.7, .5, .45, '#c9ccd8', 1.1, 1.28, -1.4), box(.5, .1, .02, lit('#ff5a4a', 1), 1.1, 1.42, -1.17), cyl(.09, .07, .13, 8, '#fffaf0', 1.75, 1.1, -1.2), ...plant(2.85, -1.3, '#fffaf0'), ball(.2, '#3a3a4c', .35, .2, -.8, 1, 8, 6), torus(.12, .04, '#3a3a4c', .35, .42, -.8, [0, 0, 0], 8)]],
  ['#6a3426', '#4a2018', '#1f4a3a', '#ffc070', () => [ // wood, leather, a globe
    ...[0, 1, 2, 3].map(i => box(.06, 2.5, .04, '#4a2018', -.1 + i * 1.05, 1.3, -2.57)), box(2.1, .7, .9, '#5a2a1a', 1.35, .42, -1.3), box(2.3, .1, 1, '#7a3c22', 1.35, .82, -1.3), box(.9, 1.1, .3, '#1f5a40', 1.35, 1.1, -2.1), cyl(.05, .1, .34, 7, '#d8a83a', .7, 1.04, -1.2), box(.46, .14, .2, lit('#3ae08a', .8), .7, 1.26, -1.2), ball(.3, '#3a7ae0', 2.85, .95, -1.3, 1, 10, 8), ball(.2, '#3aa86a', 2.92, 1, -1.12, [1, 1.1, .7], 7, 5), torus(.34, .03, '#d8a83a', 2.85, .95, -1.3, [0, .4, .3], 14), cyl(.05, .24, .6, 7, '#7a3c22', 2.85, .3, -1.3),
    ...[.55, 2.25].flatMap(x => [box(.62, .74, .05, '#d8a83a', x, 1.98, -2.52), box(.48, .6, .03, '#2a3a4a', x, 1.98, -2.48), ball(.13, '#e8b88e', x, 2.05, -2.46, [1, 1.1, .3], 7, 6), box(.34, .2, .03, '#1d1a2c', x, 1.8, -2.45)])]],
  ['#8a1c4a', '#5a1034', '#c02a3a', '#ffdc80', () => [ // far too much
    ...[.15, 3.1].flatMap(x => [cyl(.18, .2, 2.4, 10, '#fff4dc', x, 1.25, -2.1), box(.55, .14, .55, '#ffc83a', x, .08, -2.1), box(.55, .14, .55, '#ffc83a', x, 2.5, -2.1)]), cyl(.7, .8, .3, 14, '#fff4dc', 1.6, .15, -1.6), ball(.42, lit('#ffc22a', .25), 1.65, 1, -1.6, [1.5, .95, .9], 10, 8), ball(.27, lit('#ffc22a', .25), .98, 1.3, -1.5, 1, 9, 7), ...[-1, 1].map(s => limb([.95, 1.48, -1.5 + s * .15], [.78, 1.78, -1.5 + s * .3], .06, .015, '#fff4dc', 5)), ...[1.2, 2.1].flatMap(x => [-1.8, -1.4].map(z => limb([x, .85, z], [x, .3, z], .11, .09, '#e8a81a', 6))), limb([2.25, 1.15, -1.6], [2.6, .7, -1.6], .04, .02, '#e8a81a', 5),
    torus(.5, .04, '#ffc83a', 1.6, 2.36, -1, [Math.PI / 2, 0, 0], 14), ...[0, 1, 2, 3, 4, 5].map(i => ball(.07, lit('#fff0b0', 2), 1.6 + Math.sin(i * 1.05) * .5, 2.46, -1 + Math.cos(i * 1.05) * .5, 1, 6, 5)), box(3.6, .02, 1, '#ffc83a', -.9, .012, -.8), box(3.6, .02, .86, '#d8324a', -.9, .022, -.8)]],
];
function floorOf(i) {
  const [wall, low, rug, , stuff] = FLOORS[i], g = group(box(9.4, .2, 3, '#2a2036', .5, -.1, -1.3), box(8, .03, 2.7, rug, .75, .005, -1.3), box(8, TALL - .2, .1, wall, .75, TALL / 2 - .1, -2.7), box(8, .8, .06, low, .75, .4, -2.63), box(8, .06, .1, '#e9dfc6', .75, .82, -2.61), box(.12, TALL - .2, 2.8, low, -3.2, TALL / 2 - .1, -1.4), box(.2, TALL, 3, '#3a2a48', 4.8, TALL / 2 - .1, -1.3), box(9.4, .16, .08, '#ffb627', .5, -.1, .22));
  g.add(box(1.5, .06, .3, '#17131f', SPOT + .3, TALL - .26, -1), box(1.3, .04, .24, lit(FLOORS[i][3], 1.4), SPOT + .3, TALL - .3, -1), box(1.2, 1.2, .04, lit('#24348a', .5), 4, 1.55, -2.62), ...[[3.7, 1.3], [4.1, 1.7], [4.3, 1.2], [3.8, 1.9]].map(([x, y]) => box(.1, .14, .02, lit('#ffe08a', 1), x, y, -2.59)), box(.06, 1.2, .08, '#e9dfc6', 4, 1.55, -2.58), box(1.2, .06, .08, '#e9dfc6', 4, 1.55, -2.58));
  const plate = fitted(tex(20, 20, x => { x.fillStyle = '#ffc83a'; x.fillRect(0, 0, 20, 20); x.fillStyle = '#17131f'; x.fillRect(1, 1, 18, 18); x.fillStyle = '#ffe9a8'; x.font = 'bold 15px sans-serif'; x.textAlign = 'center'; x.fillText(i + 1, 10, 15.5); }), .35);
  g.add(plane(.62, .62, plate, -2.45, 1.95, -2.62), ...stuff()); OL(g); g.position.y = Y(i); return bake(g);
}
/** The outside: the city, the shaft with its cables, the roof and the street. */
function outside() {
  const sky = fitted(tex(256, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0e1034'); g.addColorStop(.7, '#2a2a78'); g.addColorStop(1, '#7a3a90'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) { const a = (i * 47 + k * 23) % 246, b = 12 + (i * 7) % 11, t = 60 + k * 40 + (i * 37 + k * 13) % 60; x.fillStyle = ['#262a68', '#1c1e4e', '#121434'][k]; x.fillRect(a, t, b, h); for (let r = t + 4; r < h; r += 6) for (let c = a + 2; c < a + b - 2; c += 3) if ((r * 31 + c * 17 + k * 7) % 11 < 3) { x.fillStyle = ['#ffe08a', '#ff9ac8', '#8fe8ff'][(r + c) % 3]; x.fillRect(c, r, 1, 2); } }
  }), .8), top = Y(N), g = group(box(1.9, top, .1, '#1a1830', SHAFT, top / 2 - .1, -2.6), box(.16, top, 3, '#3a2a48', -5.1, top / 2 - .1, -1.3), ...[-4.75, -3.55].map(x => limb([x, 0, -2.4], [x, top, -2.4], .04, .04, '#6a6488', 5)), box(10.4, .3, 3.4, '#4a3258', -.15, top, -1.3), box(10.4, .5, .2, '#6a4470', -.15, top + .3, .3), box(1.8, 1, 1.6, '#3a2a48', SHAFT, top + .6, -1.6), cyl(.8, .8, 1.3, 10, '#8a4a34', 2.8, top + 1.5, -1.6), put(new THREE.ConeGeometry(.95, .5, 10), '#5a2a24', 2.8, top + 2.4, -1.6), ...[-.5, .5].map(x => box(.1, .9, .1, '#2a2036', 2.8 + x, top + .5, -1.4)), box(40, .4, 12, '#241c38', 0, -.5, -1));
  for (let i = 1; i < 5; i++) g.add(box(.03, top, .03, '#3a3658', SHAFT - .1 + i * .05, top / 2, -2.45)); return group(plane(64, 50, sky, 0, 12, -16), bake(OL(g, true)));
}
/** The lift: a lit box that rides in the shaft, and two brass doors. open(0) is shut. */
function lift() {
  const cage = bake(OL(group(box(1.6, .1, 1.7, '#7a4a30', 0, .02, -1.25), box(1.6, .1, 1.7, '#d8a83a', 0, 2.38, -1.25), box(1.6, 2.3, .06, '#a83248', 0, 1.2, -2.1), box(1.3, .05, .08, '#ffc83a', 0, .95, -2.02), box(.06, 2.3, 1.7, '#8a2438', -.8, 1.2, -1.25), box(.06, 2.3, .3, '#d8a83a', .8, 1.2, -1.95), box(1, .05, .7, lit('#fff0c0', 1.6), 0, 2.32, -1.3)), true));
  const doors = [-1, 1].map(s => bake(OL(group(box(.76, 2.26, .06, '#c08a30', 0, 1.18, 0), box(.5, .9, .02, '#9a6a22', 0, .65, .04), box(.3, .5, .02, lit('#ffd890', .55), 0, 1.68, .04), box(.05, .5, .04, '#fff0c0', -s * .3, 1.1, .06)), true)));
  const g = group(cage, ...doors); g.position.x = SHAFT; return { g, open(k) { doors.forEach((d, i) => { const s = i ? 1 : -1; d.scale.x = lerp(1, .2, k); d.position.set(s * lerp(.39, .72, k), 0, -.36); }); } };
}
/** The press: the backs of heads and raised cameras along the bottom of the picture. */
const press = () => bake(OL(group([-3, -1.75, -.35, 1.1, 2.4].flatMap((x, i) => [ball(.3, ['#2a1a34', '#3a2030', '#1e2040'][i % 3], x, .1 + (i % 2) * .16, 0, 1, 9, 7), ball(.42, ['#4a2a5a', '#2a4a5a', '#5a2a3a'][i % 3], x, -.55 + (i % 2) * .16, 0, [1.2, .9, .7], 9, 7), box(.5, .3, .22, '#3a3a4c', x + .3, .56 + (i % 2) * .12, -.1), box(.5, .06, .23, '#5a5a74', x + .3, .68 + (i % 2) * .12, -.1), box(.2, .16, .12, lit('#fffbe8', 1), x + .42, .8 + (i % 2) * .12, -.1), limb([x + .62, -.4, .05], [x + .56, .5 + (i % 2) * .12, .02], .13, .08, ['#4a2a5a', '#2a4a5a', '#5a2a3a'][i % 3], 6), ball(.1, '#c98a62', x + .54, .52 + (i % 2) * .12, .04, 1, 6, 5)])), true));

const BITS = ['#ff4f9a', '#ffcf4a', '#35e0c0', '#6a8aff', '#fff6d8', '#ff7a3a'];
// The promotion, second by second: into the lift, doors, up, doors, out you come, and then the noise.
const CUE = { ding: .35, walk: .5, shut: 1.15, rise: 1.45, stop: 2.75, open: 2.95, out: 3.35, there: 3.95, badge: 4.45, ready: 4.8 };

/** The screen. args.promoted: ride up from the floor below. */
export function createCareer(ctx, { promoted = false } = {}) {
  const { rank, sfx } = ctx, d = ctx.save?.data || {}, scene = new THREE.Scene(), camera = cam(25, [-.3, 3, 13], [-.3, 1.2, -1]), hot = []; promoted &&= rank > 1;
  const floors = LADDER.map((_, i) => floorOf(i)), car = lift(), wet = rain(140, [-14, 14, -2, 26, -9, -6], '#a8ccff', .5, .9), crowd = press(); scene.add(outside(), ...floors, car.g, wet, crowd);
  const people = LADDER.map((_, i) => { const p = make(you(i + 1), { pose: 'idle' }); p.root.position.set(SPOT, Y(i) + .02, -.9); scene.add(p.root); return p; });
  const day = sun('#ffe2c0', 2, [-4, 7, 12], [0, 1, -1.5], 7, 1024), lamp = point('#ffd890', 15, SPOT + 1, 0, 1.7, 10), side = point('#8fb0ff', 12, 3.8, 0, .4, 7), glow = point('#fff0c0', 5, SHAFT, 0, -.9, 4), disc = pool(SPOT, 0, -.9, .95, '#ffe2a0', .55);
  scene.add(new THREE.HemisphereLight('#7a78d8', '#5a2c40', 1.7), day, lamp, side, glow, disc, specks(40, [-5, 5, 0, Y(N), -2, 1.5], ['#ffe9b0', '#ff9ac8', '#8fe8ff'], .035, .7));

  let at = promoted ? rank - 2 : rank - 1, age = 0, ride = at, eye = at, stepped = !promoted, quiet = false, away = promoted ? 0 : 1.3, badge = 0, boom = -1, gone = false; crowd.visible = false;
  const old = people[rank - 2], me = people[rank - 1], earned = j => j < (stepped ? rank : rank - 1), ready = () => !promoted || age >= CUE.ready, noise = (...a) => { if (!quiet) sfx(...a); };
  const pose = () => people.forEach((p, j) => { const on = j === at && earned(j); p.pose(on ? POSE[j] : 'idle', 12); p.face(on ? 'grin' : 'idle'); });
  const lights = () => floors.forEach((f, j) => shade(f, earned(j) ? 0 : j === rank ? .7 : .86)); lights(); people.forEach((p, j) => { if (!earned(j)) shade(p.root, 1); }); pose();
  const look = i => { i = clamp(i, 0, N - 1); if (promoted || i === at) return; at = i; away = Math.min(away, .4); pose(); sfx('lift', { vol: .5 }); };
  const done = () => { if (ready()) return ctx.exit(); if (age < CUE.there) { quiet = true; while (cues.length && cues[0][0] <= CUE.there) { age = cues[0][0]; cues.shift()[1](); } quiet = false; age = CUE.there; } };

  const cues = !promoted ? [] : [
    [CUE.ding, () => noise('bell', { vol: .5 })], [CUE.walk, () => old.pose('idle')], [CUE.shut, () => noise('door')], [CUE.rise, () => noise('lift')],
    [(CUE.rise + CUE.stop) / 2, () => { shade(me.root, 0); old.root.visible = false; gone = true; me.pose('fold', 30); }], [CUE.stop, () => noise('bell')],
    [CUE.open, () => { at = rank - 1; stepped = true; lights(); noise('door'); noise('crowdOoh', { vol: .5 }); scr.grade.flash = .35; me.face('grin'); }], [CUE.out, () => me.pose('wave', 10)],
    [CUE.there, () => { boom = 0; pose(); me.play([['guard', .1], ['windUpper', .18], ['upper', .1], ['upper', .4]], 'cheer'); me.face('grin'); scr.grade.flash = .55; sfx('levelup'); sfx('crowdUp', { vol: .7 }); }], [CUE.badge, () => { badge = .001; sfx('stamp'); }],
  ];
  /** Where the lift and its rider are, a function of the clock alone. */
  function ceremony(dt, t) {
    while (cues.length && age >= cues[0][0]) cues.shift()[1]();
    const into = ease((age - CUE.walk) / .6), up = ease((age - CUE.rise) / (CUE.stop - CUE.rise)), out = ease((age - CUE.out) / (CUE.there - CUE.out)), swap = age > (CUE.rise + CUE.stop) / 2;
    ride = rank - 2 + up; eye = ride; car.open(age < CUE.shut + .3 ? 1 - ease((age - CUE.shut) / .28) : ease((age - CUE.open) / .35)); const shake = up > 0 && up < 1 ? Math.sin(t * 60) * .012 : 0;
    const walk = (p, k, y) => { p.root.position.set(lerp(SPOT, SHAFT, k), y + .02 + Math.abs(Math.sin(k * Math.PI * 3)) * .1 * (k > 0 && k < 1), lerp(-.7, -1.2, k)); p.root.scale.setScalar(lerp(1.08, 1, k)); };
    walk(old, swap ? 0 : into, swap ? Y(rank - 2) : Y(ride) + shake + .06 * into); old.root.rotation.y = into > 0 && into < 1 ? -1.1 : 0; walk(me, swap ? 1 - out : 0, swap ? Y(ride) + shake + .06 * (1 - out) : Y(rank - 1)); me.root.rotation.y = out > 0 && out < 1 ? 1 : 0;
    if (badge) badge = Math.min(1, badge + dt * 5); if (boom >= 0) boom += dt; crowd.visible = age > CUE.open - .3; crowd.position.set(SPOT + .1, Y(rank - 1) - 1.5 + ease((age - CUE.open + .3) / .4) * .72 + Math.abs(Math.sin(t * 7)) * .05, 3);
    return stepped ? 1 : 0;
  }

  const scr = {
    scene, camera, bg: '#0d0a1a', grade: { exposure: 1.2, vignette: .32, flash: 0 }, hot, promoted, get ready() { return ready(); },
    confirm: done, back() { if (!promoted || ready()) ctx.exit(); else done(); return true; },
    press(code) {
      const v = { ArrowLeft: -1, KeyA: -1, ArrowDown: -1, KeyS: -1, ArrowRight: 1, KeyD: 1, ArrowUp: 1, KeyW: 1 }[code], n = /^Digit([1-7])$/.exec(code);
      if (v) look(at + v); if (n) look(n[1] - 1); return !!(v || n);
    },
    update(dt, t, beat) {
      age += dt; scr.grade.flash *= Math.exp(-6 * dt); if (boom >= 0 && boom < 2.6 && Math.sin(boom * 9.7) * Math.sin(boom * 23) > .8) scr.grade.flash = Math.max(scr.grade.flash, .22);
      const k = 1 - Math.exp(-7 * dt); wet.position.y = -(t * 9 % 2);
      if (promoted) ceremony(dt, t); else { ride = lerp(ride, at, k); eye = lerp(eye, at, k); away = Math.max(0, away - dt / 1.25); car.open(earned(at) ? ease(1 - Math.abs(ride - at) * 7) : 0); }
      people.forEach((p, j) => {
        const on = j === at; p.nodBeat = earned(j) ? .8 : 0;
        if (!promoted) { p.root.position.z = lerp(p.root.position.z, on ? -.6 : -1, k); p.root.scale.setScalar(lerp(p.root.scale.x, on ? 1.1 : .98, k)); }
        p.root.visible = away > 0 || Math.abs(j - eye) < 1.9; if (gone && p === old) p.root.visible = false; p.update(earned(j) || (promoted && p === me && age > 2) ? dt : 0, t, beat.phase);
      });
      const y = Y(ride), i = promoted ? Math.round(eye) : at, on = earned(i); car.g.position.y = y; glow.position.y = y + 1.6; lamp.position.y = Y(eye) + 2; side.position.y = Y(eye) + 1.4; day.position.y = Y(eye); disc.position.y = Y(i) + .05; disc.visible = on;
      lamp.color.set(FLOORS[i][3]); lamp.intensity = lerp(lamp.intensity, on ? 15 : 4, k);
      const far = ease(away), cy = lerp(Y(eye) + 1.12, 10.2, far); camera.position.set(-.3, cy + 1.1, lerp(13, 49, far)); camera.lookAt(-.3, cy, -1);
    },
    draw(x, t) {
      hot.length = 0; const job = LADDER[at], got = earned(at), next = LADDER[rank];
      if (promoted) return party(x, t);
      if (away > .45) { text(x, 'THE', 76, 78, { f: 'big', scale: 2, col: GOLD, out: '#2a1030', align: 'center' }); text(x, 'LADDER', 76, 102, { f: 'big', scale: 2, col: GOLD, out: '#2a1030', align: 'center' }); text(x, 'SEVEN FLOORS. ONE LIFT.', 76, 118, { align: 'center', col: '#e6dcff', out: '#120c1c' }); return; }
      panel(x, t);
      // the job on this floor
      const lines = wrap(got ? job.line : at === rank ? `Next job. To get it: ${job.need.charAt(0).toLowerCase() + job.need.slice(1)}.` : 'A few promotions away.', 116), h = 23 + lines.length * 12;
      ticket(x, 266, 12, 128, h, { head: `${at + 1}  ${got ? job.title : '? ? ?'}`, headCol: got ? C.red : '#4b4362' }); lines.forEach((l, n) => text(x, l, 272, 36 + n * 12, { f: 'txt', col: C.ink }));
      if (at === rank - 1) { rect(x, '#ffb627', 352, 9 + h, 38, 12); text(x, 'YOU', 371, 18 + h, { align: 'center', col: C.ink }); }
      // the way up, always in the same place
      const Y0 = 142; ticket(x, 266, Y0, 128, 58, { head: next ? `NEXT: ${next.title}` : 'THE TOP FLOOR', headCol: '#147a52' });
      if (next) {
        const [have, want, unit] = next.wins ? [Object.keys(next.wins).reduce((s, k) => s + Math.min(next.wins[k], d.wins?.[k] || 0), 0), Object.values(next.wins).reduce((a, b) => a + b, 0), 'WINS'] : [d.xp || 0, next.xp, 'XP'];
        const need = wrap(next.need, 116); need.forEach((l, n) => text(x, l, 272, Y0 + 24 + n * 11, { f: 'txt', col: C.ink })); const X = 272, w = 116, by = Y0 + 47, n = Math.round((w - 2) * clamp(have / want)); if (need.length < 2) text(x, `${Math.min(have, want)} OF ${want} ${unit}`, X, by - 5, { col: '#6a5a44' });
        rect(x, C.ink, X, by - 2, w, 8); rect(x, '#d9c89a', X + 1, by - 1, w - 2, 6); rect(x, '#1f9a62', X + 1, by - 1, n, 6); rect(x, 'rgba(255,255,255,.4)', X + 1, by - 1, n, 1);
      } else wrap('No more lift. There is a pigeon on the roof.', 116).forEach((l, n) => text(x, l, 272, Y0 + 24 + n * 11, { f: 'txt', col: C.ink }));
      chip(x, hot, 'UP DOWN', TOUCH.on ? 'LIFT' : 'RIDE THE LIFT', 28, 204, () => look(at + 1 < N ? at + 1 : 0), '#d9cfee'); chip(x, hot, 'Q', 'BACK', 346, 204, done, '#d9cfee');
      people.forEach((p, j) => { const [X, y0] = project(camera, SPOT, Y(j) + 2.2, -.8), y1 = project(camera, SPOT, Y(j), -.4)[1]; if (y1 > 0 && y0 < 200) hot.push({ x: X - 26, y: y0, w: 52, h: y1 - y0, act: () => look(j) }); });
    },
  };
  /** The brass buttons in the lift, one for each floor. */
  function panel(x, t) {
    rect(x, 'rgba(10,6,20,.5)', 7, 33, 20, 160); rect(x, '#b8862c', 5, 30, 20, 160); rect(x, '#ffd870', 5, 30, 20, 1); rect(x, '#7a5418', 5, 189, 20, 1); rect(x, '#17131f', 7, 33, 16, 13); text(x, String(Math.round(ride) + 1), 15, 43, { align: 'center', col: '#ff6a4a' });
    for (let j = 0; j < N; j++) { const y = 169 - j * 19.5, on = j === at, yes = earned(j), up = j === rank && Math.sin(t * 5) > 0; if (on) rect(x, '#fffaf0', 6.5, y - 1.5, 17, 17); rect(x, '#17131f', 7.5, y - .5, 15, 15); rect(x, yes ? '#ffe08a' : up ? '#6dffb0' : '#5a4a6a', 8.5, y + .5, 13, 13); text(x, String(j + 1), 15, y + 11, { align: 'center', col: yes || up ? C.ink : '#d9cfee' }); hot.push({ x: 5, y: y - 2, w: 20, h: 18, act: () => look(j) }); }
  }
  /** Everything flat about a promotion: the headline, flashbulbs, paper falling, and a new badge. */
  function party(x, t) {
    const job = LADDER[rank - 1]; hot.push({ x: 0, y: 0, w: W, h: H, act: done }); if (boom < 0) { rect(x, '#17131f', 181, 7, 38, 20); rect(x, '#b8862c', 181, 7, 38, 1.5); rect(x, '#b8862c', 181, 25.5, 38, 1.5); const go = ride > rank - 2 + .02 && ride < rank - 1.02; text(x, String(Math.round(ride) + 1), 196, 21, { f: 'big', align: 'center', col: '#ff6a4a' }); if (!go || Math.sin(t * 16) > 0) for (let i = 0; i < 4; i++) rect(x, go ? '#6dffb0' : '#4b4362', 210 - i, 13 + i * 1.5, 1 + i * 2, 1.5); return; }
    for (let i = 0; i < 6; i++) { const k = (boom * 1.9 + i * .37) % 1; if (k < .13 && boom < 3.4) { const [a, b] = project(camera, SPOT + .52 + [-3, -.35, 2.4, -1.75, 1.1, -.35][i], Y(rank - 1) - .02 + [0, 0, 0, .12, .12, 0][i], 3), r = 26 * (1 - k * 5); for (const [w, h] of [[r * 2, 2], [2, r * 2], [r, 5], [5, r]]) rect(x, 'rgba(255,255,245,.9)', a - w / 2, b - h / 2, w, h); } }
    for (let i = 0; i < 130; i++) { const s = Math.sin(i * 91.7) * 1000, u = s - Math.floor(s), k = boom * (50 + u * 45) - (i % 30) * 5, y = -8 + k; if (k < 0 || y > 230) continue; const turn = Math.cos(boom * (5 + u * 6) + i); rect(x, BITS[i % 6], (i * 53.7) % 400 + Math.sin(boom * 2 + i) * 9, y, 1 + Math.abs(turn) * 5, 3.5); }
    const pop = 1 + Math.max(0, .35 - boom) * 2; x.save(); x.translate(200, 22); x.scale(pop, pop); text(x, 'PROMOTED!', 0, 8, { f: 'big', scale: 2, col: GOLD, out: '#d8324a', out2: '#2a1030', align: 'center' }); x.restore();
    if (badge) {
      const about = wrap(job.line, 120), tall = 61 + about.length * 11.5, k = badge, s = 1 + (1 - k) ** 2 * 1.4, swing = Math.sin(boom * 5) * Math.exp(-boom * 1.4) * .16; x.save(); x.translate(322, 50); x.rotate(swing); x.scale(s, s); x.translate(-322, -50);
      rect(x, '#d8324a', 304, 36, 5, 26); rect(x, '#b8283c', 335, 36, 5, 26); rect(x, '#c9ccd8', 312, 55, 20, 6); rect(x, 'rgba(10,6,20,.45)', 261, 63, 130, tall); rect(x, '#fffaf0', 257, 59, 130, tall); rect(x, C.red, 257, 59, 130, 17); rect(x, C.hole, 314, 62, 16, 3); text(x, 'HELLO, I AM NOW', 322, 73, { align: 'center', col: '#fffaf0' });
      const size = width(job.title, 'big') > 122 ? 'cap' : 'big'; text(x, job.title, 322, 93, { f: size, col: C.ink, align: 'center' }); about.forEach((l, n) => text(x, l, 322, 108 + n * 11.5, { f: 'txt', col: '#4a3a50', align: 'center' })); for (let i = 0; i < 38; i++) rect(x, C.ink, 265 + i * 3, 49 + tall, 1 + (i * 7 % 3) * .5, 6); x.restore();
    }
    if (ready()) TOUCH.chip('ENTER', 'GO'); if (ready() && Math.sin(t * 6) > -.4) { if (TOUCH.on) return; const k = 342 + key(x, 'ENTER', 338, 206) - 1; text(x, 'GO', k + 3, 215, { col: '#fff', out: '#120c1c' }); }
  }
  return scr;
}
