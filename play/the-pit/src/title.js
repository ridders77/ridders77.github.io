// The title: outside the gym at 2am. A wet back alley, a side door left ajar, and the sign that gives the game its name.
import {
  THREE, T, V, mat, box, plane, cyl, ball, gem, limb, put, group, at, point, spot, pool, beam, rain, cam, tex, fitted, reflect, OL, rr, rnd, pick, reseed,
  bake, fx, clamp, lerp, speckle,
} from './kit.js';
import { summon, you } from './cast.js';
import { text, tape } from './hud.js';

const smooth = k => k * k * (3 - 2 * k);
const DOOR = { x: -.2, z: -4 }, WALK = 1.5; // seconds from ENTER to the hall
const crisp = (t, glow, o) => { t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return fitted(t, glow, o); };

// ---------- small shared things (the hall borrows the cat)
/** A cat, sitting. Returns { root, update(t) }: the tail sways, the head looks about, an ear flicks. */
export function cat(col = '#1b1626', eyes = '#ffe06a') {
  const c = mat(col), root = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group();
  const body = OL(group(ball(.2, c, 0, .2, -.04, [.85, 1.05, 1.1], 8, 6), ball(.15, c, 0, .36, .06, [.85, 1.2, .8], 7, 5), box(.07, .2, .08, '#f3e6c4', .07, .1, .15), box(.07, .2, .08, c, -.07, .1, .15)), true);
  head.add(OL(group(ball(.15, c, 0, 0, 0, [1.1, .92, .95], 8, 6), put(new THREE.ConeGeometry(.055, .12, 4), c, .09, .15, 0), put(new THREE.ConeGeometry(.055, .12, 4), c, -.09, .15, 0),
    ball(.028, mat(eyes, { glow: 1.6 }), .06, .02, .13, 1, 5, 4), ball(.028, mat(eyes, { glow: 1.6 }), -.06, .02, .13, 1, 5, 4)), true)); head.position.set(0, .58, .1);
  tail.add(OL(group(limb([0, 0, 0], [.2, .04, -.1], .045, .04, c, 5), limb([.2, .04, -.1], [.34, .2, -.06], .04, .025, c, 5)), true)); tail.position.set(.08, .07, -.16);
  [body, head, tail].forEach(bake); root.add(body, head, tail);
  return { root, update(t) { const k = Math.floor(t * .45) % 5; head.rotation.y = lerp(head.rotation.y, [0, .7, .7, -.6, 0][k], .06); head.rotation.z = Math.sin(t * .8) * .06; tail.rotation.y = Math.sin(t * 1.7) * .4; body.scale.y = 1 + Math.sin(t * 2.1) * .02; } };
}
/** Letters bent out of glass tube. Strokes are on a grid 4 wide and 6 tall. */
const STROKES = {
  T: [[0, 6, 4, 6], [2, 6, 2, 0]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]], E: [[4, 6, 0, 6], [0, 6, 0, 0], [0, 0, 4, 0], [0, 3, 3.2, 3]],
  P: [[0, 0, 0, 6], [0, 6, 3, 6], [3, 6, 4, 5], [4, 5, 4, 3.8], [4, 3.8, 3, 2.8], [3, 2.8, 0, 2.8]], I: [[1, 6, 3, 6], [2, 6, 2, 0], [1, 0, 3, 0]],
};
function tubes(ch, w, h, r) {
  const g = group(), P = (x, y) => [(x - 2) * w / 4, y * h / 6, 0];
  for (const [a, b, c, d] of STROKES[ch]) { g.add(limb(P(a, b), P(c, d), r, r, '#fff', 6)); for (const q of [P(a, b), P(c, d)]) g.add(ball(r, '#fff', ...q, 1, 6, 4)); }
  bake(g); return g.children[0].geometry;
}
/** One letter: a fat coloured tube, a hot core in front of it, and a dark tin tray behind. glow(k) sets how alight it is. */
function neonLetter(ch, x, y, z, w, h, r, col) {
  const outer = new THREE.MeshBasicMaterial({ color: col }), core = new THREE.MeshBasicMaterial({ color: '#fff' }), full = new THREE.Color(col), dead = new THREE.Color(col).multiplyScalar(.5).add(new THREE.Color('#33202e'));
  const g = fx(group(put(tubes(ch, w, h, r), outer, x, y, z), put(tubes(ch, w, h, r * .36), core, x, y, z + r * .85)));
  return { g, glow(k) { outer.color.copy(dead).lerp(full, Math.min(1, k)).multiplyScalar(1 + k * .9); core.color.setRGB(1, .72, .8).multiplyScalar(.42 + k * 1.8); } };
}

// ---------- the alley
const windows = (n, m, cols, dark, part) => tex(n * 8, m * 10, (x, w, h) => { x.fillStyle = dark; x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { x.fillStyle = rnd() < part ? pick(cols) : '#10142e'; x.fillRect(i * 8 + 2, j * 10 + 2, 4, 6); } });
/** A flyer you can read from across the alley: a glove or a cat, and one line. */
const flyer = (paper, ink, line, puss) => crisp(tex(26, 34, x => {
  const r = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); }; r(paper, 0, 0, 26, 34); r(ink, 2, 2, 22, 1); r(ink, 2, 31, 22, 1);
  if (puss) { r(ink, 8, 8, 10, 8); r(ink, 8, 5, 3, 3); r(ink, 15, 5, 3, 3); r(ink, 9, 16, 8, 4); r(paper, 10, 10, 2, 2); r(paper, 14, 10, 2, 2); } else { r(ink, 7, 5, 11, 10); r(ink, 5, 8, 3, 5); r(ink, 9, 15, 8, 5); r(paper, 9, 16, 8, 1); r(paper, 9, 7, 5, 1); }
  x.fillStyle = ink; x.font = '8px Silkscreen'; x.textAlign = 'center'; x.fillText(line, 13, 29);
}), .24);
function sash(on) { // a London sash window
  const g = group(box(1.3, 1.9, .1, '#1c1830', 0, 0, 0), plane(1.06, 1.66, mat(on || '#1a2348', { glow: on ? .95 : .5 }), 0, 0, .06), box(1.1, .07, .08, '#cfc4d8', 0, 0, .09), box(.06, 1.66, .07, '#cfc4d8', 0, 0, .08), box(1.6, .14, .3, '#8a7f9c', 0, -1.0, .1), box(1.5, .2, .14, '#6e6484', 0, 1.02, .05));
  return OL(g, true);
}
function escape() { // iron stairs down a wall; it faces +z
  const g = group(), c = '#4c4668', d = '#2c2742';
  for (const [i, y] of [3.1, 5.9, 8.7].entries()) {
    g.add(box(4.2, .1, 1.1, d, 0, y, .6), box(4.2, .06, .06, c, 0, y + .95, 1.13), box(4.2, .05, .05, c, 0, y + .5, 1.13));
    for (let k = 0; k <= 7; k++) g.add(box(.04, .95, .04, c, -2.1 + k * .6, y + .48, 1.13));
    if (i < 2) { g.add(limb([-1.7, y, .95], [1.3, y + 2.8, .95], .05, .05, c, 4), limb([-1.7, y, .45], [1.3, y + 2.8, .45], .05, .05, c, 4)); for (let k = 0; k < 9; k++) g.add(box(.3, .05, .55, d, -1.5 + k * .33, y + .2 + k * .31, .7)); }
  }
  for (let k = 0; k < 6; k++) g.add(box(.5, .05, .05, c, 1.6, .9 + k * .38, 1.1)); g.add(box(.05, 2.4, .05, c, 1.35, 1.95, 1.1), box(.05, 2.4, .05, c, 1.85, 1.95, 1.1)); // the drop ladder
  return OL(g, true);
}
const wheelie = (c, lid) => OL(group(box(.72, .95, .66, c, 0, .56, 0), box(.8, .1, .76, lid, 0, 1.08, .02, [.05, 0, 0]), cyl(.12, .12, .06, 8, '#17131c', .32, .12, -.26, [0, 0, Math.PI / 2]), cyl(.12, .12, .06, 8, '#17131c', -.32, .12, -.26, [0, 0, Math.PI / 2]), box(.34, .26, .02, '#e9dfc6', 0, .62, .34)), true);
const sack = (s, c = '#231d33') => OL(group(ball(.36 * s, c, 0, .28 * s, 0, [1.1, .85, 1], 7, 5), ball(.09 * s, c, .03, .62 * s, 0, [1, 1.4, 1], 5, 4)), true);

/** What you see through the open door: warm light, a rope or two, somebody at the bag. */
const insideTex = () => tex(64, 80, x => {
  const g = x.createLinearGradient(0, 0, 0, 80); g.addColorStop(0, '#7a2a18'); g.addColorStop(.45, '#ffb04a'); g.addColorStop(.8, '#ffe0a0'); g.addColorStop(1, '#c9702a'); x.fillStyle = g; x.fillRect(0, 0, 64, 80);
  x.fillStyle = '#fff6d0'; x.fillRect(24, 6, 14, 5); x.fillStyle = '#5a1f14'; x.fillRect(30, 0, 2, 6);
  x.fillStyle = '#8a2a20'; x.fillRect(4, 40, 3, 34); x.fillRect(56, 40, 3, 34); x.fillRect(4, 46, 54, 2); x.fillRect(4, 54, 54, 2); x.fillRect(4, 62, 54, 2);
  x.fillStyle = '#6a2016'; x.fillRect(26, 34, 8, 8); x.fillRect(24, 42, 11, 14); x.fillRect(34, 43, 9, 4); x.fillRect(24, 56, 4, 14); x.fillRect(32, 56, 4, 14); // a shadow boxer
});
/** The ground: old setts, with puddles you can see the sign in (they are thin places in the texture). */
function ground() {
  return tex(256, 256, (x) => {
    x.fillStyle = '#1a1830'; x.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 32; j++) for (let i = -1; i < 16; i++) { x.fillStyle = pick(['#3b3857', '#413d5e', '#35324f', '#464264']); const a = i * 16 + (j % 2) * 8; x.fillRect(a + 1, j * 8 + 1, 15, 7); x.fillStyle = 'rgba(190,180,255,.10)'; x.fillRect(a + 1, j * 8 + 1, 15, 1); }
    const im = x.getImageData(0, 0, 256, 256), d = im.data, lakes = [[128, 118, 62, 30], [92, 164, 44, 22], [166, 186, 52, 26], [122, 226, 60, 22], [206, 128, 26, 14], [48, 214, 24, 14], [128, 72, 44, 10]];
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
      const wob = Math.sin(i * .21) * 3 + Math.sin(j * .33 + i * .07) * 3, near = Math.min(...lakes.map(([a, b, p, q]) => Math.hypot((i - a + wob) / p, (j - b + wob * .5) / q))), k = (j * 256 + i) * 4;
      if (near < 1) { d[k] = 20; d[k + 1] = 18; d[k + 2] = 44; d[k + 3] = 70; } else if (near < 1.07) { d[k] = 120; d[k + 1] = 112; d[k + 2] = 170; d[k + 3] = 200; } else d[k + 3] = 205;
    }
    x.putImageData(im, 0, 0);
  }, 16, 16);
}

/** The outside of the gym and everything round it that stands still. */
function buildAlley(w, lit, rank) {
  const red = mat('#fff', { map: T.brick('#6a3a4a', '#7a4654', '#33203a') }), blue = mat('#fff', { map: T.brick('#3f4470', '#4a507e', '#23274a') }), plum = mat('#fff', { map: T.brick('#4c3560', '#5a3f6e', '#2a1c40') });
  const still = new THREE.Group(), { x: X, z: Z } = DOOR;
  // the gym: brick, a stone band, a parapet, the doorway
  still.add(OL(group(box(3.75, 7, .6, red, X - 3.0, 3.5, Z - .3), box(4.55, 7, .6, red, X + 3.4, 3.5, Z - .3), box(2.3, 4.2, .6, red, X, 4.9, Z - .3)), true));
  still.add(OL(group(box(10.2, .3, .9, '#8a7f9c', X + .4, 7.0, Z - .25), box(10.2, .16, .74, '#5c5274', X + .4, 2.78, Z - .22), box(10.2, .7, .7, '#2c2440', X + .4, .35, Z - .22)), true));
  still.add(OL(group(box(.22, 2.75, .8, '#cfae7a', X - 1.18, 1.37, Z - .1), box(.22, 2.75, .8, '#cfae7a', X + 1.18, 1.37, Z - .1), box(2.7, .26, .95, '#cfae7a', X, 2.82, Z - .05), box(2.9, .16, 1.2, '#7a7090', X, .08, Z + .35), box(2.5, .1, 1.3, '#b8324a', X, 3.0, Z + .3, [.16, 0, 0])), true));
  // two arched windows with the lights on behind dirty glass
  const pane = tex(20, 24, x => { x.fillStyle = '#ffa84a'; x.fillRect(0, 0, 20, 24); x.fillStyle = '#ffcf7a'; x.fillRect(0, 0, 20, 9); x.fillStyle = '#8a4a2a'; x.fillRect(3, 14, 5, 10); x.fillRect(12, 10, 4, 14); x.fillStyle = '#2a1c30'; for (const i of [6, 13]) x.fillRect(i, 0, 1, 24); for (const j of [7, 15]) x.fillRect(0, j, 20, 1); });
  for (const a of [-3.35, 3.35]) still.add(OL(group(box(1.7, 1.5, .1, '#1f1830', X + a, 1.75, Z + .02), plane(1.44, 1.24, fitted(pane, lit ? .95 : .55), X + a, 1.75, Z + .08), box(1.9, .14, .3, '#8a7f9c', X + a, .97, Z + .1), box(1.9, .2, .2, '#8a7f9c', X + a, 2.56, Z + .06)), true));
  for (let i = 0; i < 4; i++) still.add(box(.05, 1.3, .05, '#2a2038', X + 3.35 - .54 + i * .36, 1.75, Z + .2));
  // left: a tall terrace, close by, with the fire escape
  still.add(box(5, 13, 16, plum, -7.6, 6.5, 2), box(5.2, .5, 16, '#2c2440', -7.6, .25, 2)); still.add(at(escape(), -5.1, 0, 0, Math.PI / 2));
  for (const [z, y, on] of [[-2, 4.6, '#ffb45a'], [1.4, 4.6, 0], [1.4, 7.4, '#ff8ac0'], [-2, 7.4, 0], [4.6, 5.2, '#ffcf7a']]) still.add(at(sash(on), -5.06, y, z, Math.PI / 2));
  // right: a low wall with a gate, then the end of another building near us
  still.add(box(9, 2.7, .5, blue, 9.6, 1.35, Z - .5), OL(box(9.2, .2, .7, '#6e6484', 9.6, 2.76, Z - .5)));
  still.add(box(5, 13, 8, blue, 9.3, 6.5, 5.4), box(5.2, .5, 8.1, '#241f3a', 9.3, .25, 5.4)); for (const [z, y, on] of [[3, 4.4, '#8fe0ff'], [5.2, 4.4, 0]]) still.add(at(sash(on), 6.76, y, z, -Math.PI / 2));
  still.add(OL(group(cyl(.09, .09, 12, 7, '#2c2742', 6.66, 6, 1.7), box(.3, .1, .3, '#4c4668', 6.66, 3, 1.7), box(.3, .1, .3, '#4c4668', 6.66, 6, 1.7)), true), OL(group(cyl(.09, .09, 6, 7, '#4a3350', X + 5.2, 3.2, Z + .1), cyl(.09, .09, 6, 7, '#4a3350', X - 4.3, 3.2, Z + .1)), true));
  // things people left out
  still.add(at(wheelie('#2f6a5a', '#24503f'), -3.55, 0, -2.6, .25), at(wheelie('#3a4a8a', '#2c3868'), -4.35, 0, -1.7, .5), at(sack(1.1), -3.0, 0, -1.7), at(sack(.9, '#2c2440'), -3.75, 0, -1.15), at(sack(1), 4.9, 0, -3.1), at(wheelie('#7a2f42', '#5a2232'), 5.5, 0, -2.3, -.5));
  still.add(OL(group(box(1.0, .62, .8, '#8a5c38', 5.9, .31, .1), box(.8, .5, .7, '#a87848', 6.0, .87, .05), box(1.02, .1, .3, '#cfae7a', 5.9, .4, .41)), true));
  for (const a of [-1.9, 1.9]) still.add(OL(group(cyl(.13, .16, .95, 8, '#2a2440', X + a, .47, -2.5), ball(.16, '#2a2440', X + a, .98, -2.5, [1, .7, 1], 8, 5), cyl(.15, .15, .1, 8, mat('#fff0d0', { glow: .3 }), X + a, .74, -2.5)), true)); // bollards
  still.add(OL(group(box(.09, 3.9, .09, '#2a2440', 4.35, 1.95, -.6), box(.5, .08, .5, '#2a2440', 4.35, 4.6, -.6), box(.36, .5, .36, mat('#ffe0a0', { glow: 1.5 }), 4.35, 4.25, -.6), box(.46, .08, .46, '#2a2440', 4.35, 3.96, -.6), box(.7, .05, .05, '#2a2440', 4.35, 3.6, -.6)), true)); // an old street lamp
  still.add(OL(group(box(1.3, .85, .9, '#6e6a8a', X + 3.5, 3.6, Z + .45), cyl(.32, .32, .06, 10, '#1c1830', X + 3.5, 3.6, Z + .92, [Math.PI / 2, 0, 0]), box(.06, .6, .06, '#4c4668', X + 3.0, 3.1, Z + .5), box(.06, .6, .06, '#4c4668', X + 4.0, 3.1, Z + .5)), true)); // the extractor
  for (const [lines, paper, ink, x, y, r] of [['2AM', '#ffcf4a', '#2a1030', X - 1.92, 1.75, .05], ['LOST', '#cbbfe0', '#3a1c40', X + 1.92, 1.85, -.05]]) still.add(plane(.76, 1.0, flyer(paper, ink, lines, lines === 'LOST'), x, y, Z + .03, [0, 0, r]));
  const plate = crisp(tex(78, 14, x => { x.fillStyle = '#f0ead8'; x.fillRect(0, 0, 78, 14); x.strokeStyle = '#17131c'; x.strokeRect(1.5, 1.5, 75, 11); x.fillStyle = '#17131c'; x.font = '8px Silkscreen'; x.fillText('TICKER LANE', 5, 10); x.fillStyle = '#c0203a'; x.fillRect(66, 4, 7, 6); }), .35);
  still.add(plane(2.9, .52, plate, 7.5, 2.05, Z - .23));
  w.add(bake(still));
}
/** The sign on its iron frame. Broken until Lenny has been beaten: the H and the I have gone, and try to come back. */
function buildSign(w, lit) {
  const { x: X, z: Z } = DOOR, z = Z + .5, frame = group();
  frame.add(box(6.5, .1, .1, '#2c2742', X, 3.32, z - .22), box(6.5, .1, .1, '#2c2742', X, 5.42, z - .22), box(.1, 3.1, .1, '#2c2742', X - 3.1, 4.7, z - .22), box(.1, 3.1, .1, '#2c2742', X + 3.1, 4.7, z - .22), box(6.3, 2.0, .06, '#150e20', X, 4.37, z - .24), box(3.9, .92, .06, '#150e20', X, 5.96, z - .24));
  for (const a of [-2.4, 0, 2.4]) frame.add(limb([X + a, 5.4, z - .2], [X + a * 1.1, 6.95, Z], .03, .03, '#2c2742', 4));
  w.add(bake(OL(frame, true)));
  const L = [];
  [...'THE'].forEach((ch, i) => L.push(neonLetter(ch, X - 1.3 + i * 1.3, 5.64, z, .82, .62, .062, '#ffb04a')));
  [...'PIT'].forEach((ch, i) => L.push(neonLetter(ch, X - 2.02 + i * 2.02, 3.62, z, 1.5, 1.5, .115, '#ff2f6a')));
  for (const l of L) { w.add(l.g); l.g.userData.neon = true; }
  const lamp = point('#ff3f6a', 60, X, 4.3, Z + 2.4), sparks = [...Array(6)].map(() => { const m = fx(ball(.045, new THREE.MeshBasicMaterial({ color: '#ffe9b0' }), 0, -9, 0, 1, 4, 3)); m.material.color.multiplyScalar(2); w.add(m); return { m, v: V(0, 0, 0) }; });
  let popIn = 2.2, buzz = 0, hum = 0;
  return { lamp, update(dt, t, sfx) {
    const shiver = .92 + .08 * Math.sin(t * 40) * Math.sin(t * 3.1); popIn -= dt; hum = Math.max(0, hum - dt);
    if (!lit && popIn < 0) { popIn = 3.2 + rnd() * 4; buzz = .75; const a = rnd() < .5 ? [X, 5.9] : [X, 4.6]; for (const q of sparks) { q.m.position.set(a[0] + rr(-.2, .2), a[1], z + .2); q.v.set(rr(-1.2, 1.2), rr(.5, 2.4), rr(.3, 1.6)); } if (!hum) { sfx('neon', { vol: .22 }); hum = 6; } }
    buzz = Math.max(0, buzz - dt); const try1 = buzz > 0 && Math.sin(t * 61) + Math.sin(t * 27) > .2 ? .9 : 0;
    L.forEach((l, i) => l.glow(lit || (i !== 1 && i !== 4) ? (i === 2 && !lit && Math.sin(t * 13) * Math.sin(t * 5.3) > .72 ? .3 : shiver) : try1 * (i === 1 ? 1 : .8)));
    for (const q of sparks) { q.v.y -= 9 * dt; q.m.position.addScaledVector(q.v, dt); }
    lamp.intensity = (lit ? 74 : 50 + try1 * 26) * shiver;
  } };
}
/** Behind it all: the railway arches, a late train, and the City with its lights left on. */
function buildCity(s) {
  const sky = crisp(tex(8, 90, x => { const g = x.createLinearGradient(0, 0, 0, 90); g.addColorStop(0, '#0d0f34'); g.addColorStop(.45, '#232058'); g.addColorStop(.75, '#5a2f78'); g.addColorStop(1, '#b8547a'); x.fillStyle = g; x.fillRect(0, 0, 8, 90); }), 1); sky.fog = false; sky.color.set('#000');
  const back = fx(plane(170, 34, sky, 10, 16, -60)); s.add(back);
  const far = new THREE.Group(), arch = new THREE.Group();
  const T1 = (x, h, z, w, c, part = .3) => far.add(box(w, h, 2, fitted(windows(Math.max(3, Math.round(w * 1.6)), Math.round(h * .9), ['#ffcf7a', '#8fc4ff', '#ffb0d0'], c, part), .95), x, h / 2, z));
  for (const [x, h, z, w] of [[-3, 21, -40, 5], [3.5, 17, -36, 4], [9, 24, -42, 5.4], [15.5, 14, -34, 5], [21, 22, -40, 5], [27, 16, -38, 5], [33, 20, -42, 6], [-9, 15, -36, 5]]) T1(x, h, z, w, '#262a62');
  far.add(put(new THREE.ConeGeometry(2.6, 30, 4), fitted(windows(14, 20, ['#a8d4ff', '#ffe0a0'], '#2c3a7a', .4), .95), 13, 15, -46), put(new THREE.SphereGeometry(2.7, 12, 10), fitted(windows(16, 14, ['#ffd98a', '#9fe0ff'], '#28366e', .4), .95), 19.6, 13, -45, [0, 0, 0], [1, 3.4, 1])); // two towers, any resemblance is the skyline's
  far.add(fx(ball(.16, new THREE.MeshBasicMaterial({ color: '#ff5a5a' }), 13, 30.2, -46)));
  const k = '#3a3560'; arch.add(box(44, 1.1, 2.4, k, 12, 4.6, -14), box(44, .16, 2.7, '#5a5486', 12, 5.2, -14), box(44, .5, .12, '#4a4574', 12, 5.5, -12.9));
  for (let i = 0; i < 9; i++) arch.add(box(1.0, 4.4, 2.2, k, -8 + i * 5, 2.2, -14), box(1.3, .2, 2.4, '#5a5486', -8 + i * 5, 3.5, -14)); OL(arch, true); bake(arch);
  const train = new THREE.Group(); for (let c = 0; c < 4; c++) { train.add(box(7.4, 1.5, 1.7, '#d8dcec', c * 7.8, 6.25, -14), box(7.42, .3, 1.72, '#e2374f', c * 7.8, 5.65, -14)); for (let i = 0; i < 6; i++) train.add(box(.8, .62, 1.74, mat('#ffe6a0', { glow: 1.5 }), c * 7.8 - 2.9 + i * 1.16, 6.4, -14)); } bake(train); train.position.x = -60;
  s.add(far, arch, train); let go = 3.5;
  return { update(dt, sfx) { go -= dt; if (go < 0) { go = 17; train.position.x = 34; sfx('whoosh', { vol: .1, pitch: .45, pan: .5 }); } if (train.position.x > -60) train.position.x -= 15 * dt; } };
}

/** lit: has the sign been mended. rank: your job, which picks what you wear. night: the hall's event effects. */
export function createTitle({ lit = false, rank = 1, night = {} } = {}) {
  reseed(23);
  const s = new THREE.Scene(), w = new THREE.Group(), { x: X, z: Z } = DOOR; s.fog = new THREE.Fog('#2a2458', 18, 95);
  buildAlley(w, lit, rank); const sign = buildSign(w, lit), city = buildCity(s);
  // the doorway: light, and one leaf on a hinge
  const inside = new THREE.MeshBasicMaterial({ map: insideTex() }); inside.color.setScalar(1.25); w.add(put(new THREE.PlaneGeometry(2.2, 2.66), inside, X, 1.34, Z - .5));
  const hinge = (side) => { const g = new THREE.Group(); g.add(box(1.05, 2.5, .1, '#a8323e', -side * .52, 1.3, 0), box(.5, .55, .12, mat('#ffcf7a', { glow: 1.1 }), -side * .52, 1.85, 0), box(.9, .2, .13, '#c9ccd8', -side * .52, .3, 0), box(.5, .07, .2, '#ffcf4a', -side * .6, 1.2, .04)); OL(g, true); bake(g); g.position.set(X + side * 1.06, 0, Z + .1); return g; };
  const left = hinge(-1), right = hinge(1); w.add(left, right);
  // you, looking up at it; a pigeon who has seen every opening night; a cat who has not paid
  const me = summon(you(rank), { pose: 'idle', hands: 'bare' }); me.root.position.set(.95, 0, -.35); me.root.rotation.y = Math.PI + .22; w.add(me.root);
  const puss = cat(); puss.root.position.set(-3.55, 1.12, -2.55); puss.root.rotation.y = .7; w.add(puss.root);
  const bird = summon('gary'); bird.root.scale.setScalar(.62); bird.root.position.set(X + 3.5, 4.03, Z + .45); bird.root.rotation.y = -.35; w.add(bird.root);
  s.add(w);
  // the same again upside down, seen through the puddles; the pairs keep the moving parts in step
  const m = reflect(w), pairs = []; m.scale.y = -.74; m.traverse(o => { delete o.userData.owned; }); s.add(m);
  (function pair(a, b) { a.children.forEach((c, i) => { pairs.push([c, b.children[i]]); pair(c, b.children[i]); }); })(w, m);
  for (const [a, b] of pairs) if (a.userData.neon) b.position.y = -1.05; // a small cheat: the puddle brings the sign nearer
  const live = pairs.filter(([a]) => { for (let o = a; o; o = o.parent) if ([me.root, puss.root, left, right].includes(o)) return true; return false; });
  const wet = mat('#fff', { map: ground() }); wet.transparent = true; s.add(plane(20, 20, wet, 1, 0, 4, [-Math.PI / 2, 0, 0], 1));
  s.children.at(-1).castShadow = false;
  // light: cold from the sky, pink from the sign, gold from the door
  s.add(new THREE.HemisphereLight('#6a78d8', '#3a2450', night.dark ? 1.2 : 1.75), sign.lamp, point('#ffb45a', 26, X, 1.5, Z + 1.3), point('#ffcf8a', 26, 4.1, 3.9, .4), point('#5ab8ff', 20, 7, 4, -1), spot('#a8b8ff', 90, [7, 13, 10], [0, 0, -2], .6, true, .5));
  const spill = tex(48, 64, x => { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = '#000'; x.fillRect(0, 0, 48, 64); x.fillStyle = g; x.beginPath(); x.moveTo(17, 0); x.lineTo(31, 0); x.lineTo(46, 64); x.lineTo(2, 64); x.fill(); }); spill.magFilter = THREE.LinearFilter;
  const carpet = fx(put(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: spill, color: '#ffb050', transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false }), X, .02, Z + 3.4, [-Math.PI / 2, 0, 0])); s.add(carpet);
  s.add(beam([4.35, 4.1, -.6], [4.35, 0, -.6], .14, 1.7, '#ffd89a', .16), pool(4.35, .03, -.6, 2.0, '#ffc87a', .34), pool(X, .03, Z + 2, 4, '#ff3f6a', .2));
  // weather
  const drops = [rain(230, [-7, 9, 0, 11, -5, 8.5], '#b8ccff', .34, .6)]; drops.push(drops[0].clone()); s.add(...drops);
  const puffGeo = new THREE.IcosahedronGeometry(1, 0), puffs = [...Array(11)].map((_, i) => { const p = fx(put(puffGeo, new THREE.MeshBasicMaterial({ color: '#c9b8ee', transparent: true, opacity: 0, depthWrite: false }))); p.userData.k = i / 11; s.add(p); return p; });
  const ringGeo = new THREE.RingGeometry(.8, 1, 10), rings = [...Array(9)].map((_, i) => { const p = fx(put(ringGeo, new THREE.MeshBasicMaterial({ color: '#cfd8ff', transparent: true, opacity: 0, depthWrite: false }), 0, .025, 0, [-Math.PI / 2, 0, 0])); p.userData.k = i / 9; s.add(p); return p; });

  const camera = cam(54, [1.1, 1.5, 6.9], [.7, 1.9, -4]), from = V(0, 0, 0), look = V(0, 0, 0);
  let walk = 0, going = false, done = false, start = 0;
  const title = {
    scene: s, camera, bg: '#141640', grade: { exposure: 1.16, vignette: .34, sat: 1.16, bloom: .8 }, ready: true,
    /** Go in: the door swings, the camera follows. `done` turns true WALK seconds later, or at once after skip(). */
    enter() { going = true; }, skip() { done = true; }, get going() { return going; }, get done() { return done; }, get k() { return walk; },
    update(dt, t, beat = { phase: 0 }, sfx = () => {}) {
      start += dt; if (going) { walk = Math.min(1, walk + dt / WALK); if (walk >= 1) done = true; }
      const k = smooth(walk), open = clamp(walk / .55), swing = 1 - (1 - open) ** 3 + Math.sin(open * Math.PI) * .08;
      left.rotation.y = -(1.05 + Math.sin(t * .6) * .03 + swing * .75); right.rotation.y = .12 + swing * 1.7;
      me.walk(going && walk < .9 ? 1 : 0); me.root.position.set(lerp(.95, X, clamp(k * 1.5)), 0, lerp(-.35, Z - .2, k)); me.root.rotation.y = Math.PI + lerp(.22, going ? -.25 * (1 - k) : 0, k); me.root.visible = walk < .86;
      me.update(dt, t, beat.phase); puss.update(t); bird.update(dt, t, beat.phase); sign.update(dt, t, sfx); city.update(dt, sfx);
      for (const [a, b] of live) { b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.scale.copy(a.scale); b.visible = a.visible; }
      const fall = (t * 13) % 11; drops[0].position.y = -fall; drops[1].position.y = 11 - fall;
      for (const p of puffs) { const q = (t * .16 + p.userData.k) % 1; p.position.set(X + 3.5 + Math.sin(q * 5 + p.userData.k * 9) * .22 * q - q * .9, 3.6 + q * 3.1, Z + 1.1 + q * .4); p.scale.setScalar(.14 + q * .62); p.rotation.z = q * 3; p.material.opacity = .2 * Math.sin(Math.min(1, q * 1.15) * Math.PI); }
      for (const p of rings) { const q = t * 1.5 + p.userData.k, n = Math.floor(q), a = q - n, h = Math.sin(n * 12.9 + p.userData.k * 78) * 43758.5; p.position.x = -2 + (h - Math.floor(h)) * 6; p.position.z = -2 + (h * 7 - Math.floor(h * 7)) * 7; p.scale.setScalar(.04 + a * .2); p.material.opacity = .5 * (1 - a); }
      carpet.material.opacity = .5 + k * .3; inside.color.setScalar(1.25 + k * .5);
      const drift = Math.sin(t * .22) * .28, settle = (1 - clamp(start / 2.4)) ** 3;
      from.set(lerp(1.1 + drift, X, k), lerp(1.5 + settle * 1.1 + Math.sin(t * .31) * .05, 1.45, k) + (going ? Math.abs(Math.sin(walk * 13)) * .05 : 0), lerp(6.9 + settle * 1.6, Z + .9, k * k * .5 + k * .5));
      look.set(lerp(.7 + drift * .4, X, clamp(k * 1.4)), lerp(1.78 + settle * .8, 1.4, k), -5.2); camera.position.copy(from); camera.lookAt(look); camera.updateMatrixWorld();
    },
    /** prompt: what to press, or nothing. */
    draw(x, t, prompt = 'PRESS ENTER') {
      if (going) return;
      text(x, 'THE PIT', 389, 189, { f: 'big', scale: 2, align: 'right', col: ['#fffbe0', '#ffe06a', '#ff9a3a'], out: '#2a1030', out2: '#ff4f7a' });
      text(x, 'AN AFTER-HOURS TRADING GYM', 389, 202, { align: 'right', col: '#fff4dc', out: '#120c1c' });
      if (Math.sin(t * 4) > -.7) tape(x, prompt, 390, 207, { align: 'right', col: '#ffb627' });
    },
  };
  title.update(0, 0); return title;
}
