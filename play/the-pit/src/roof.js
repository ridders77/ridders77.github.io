// The roof: rain, the city, Gary the pigeon, and a sealed auction for bread. The maths of the auction is at the end of goals.js.
// Two lessons. Your own bread: bid exactly what it is worth, because the second highest bid sets the price. A bag that is worth
// the same to everybody: winning means that you were the most hopeful, so bid less than you saw.
import { THREE, V, T, tex, fitted, mat, box, cyl, ball, plane, limb, put, group, at, OL, bake, fx, reflect, rain, beam, spot, point, sun, pool, cam, project, clamp, lerp, reseed, rnd, rr, pick } from './kit.js';
import { make, summon } from './cast.js';
import * as P from './props.js';
import { text, tape, ticket, rect, wrap, dark, width, C } from './hud.js';
import { dealOwn, dealBag, sell, judge, dice, worn, PIGEONS } from './goals.js';
import { chatter, chip, bird } from './vending.js';

const JOKES = [
  'Coo. Once saw a man swap a house for a tulip. Lovely tulip. Dead by Thursday.', "Everyone said railways couldn't lose. I sat on the station. No trains came. Good crumbs, though.",
  "They told me this time it's different. It was. It was a different roof.", 'In every boom somebody buys a boat. In every bust I sleep on a boat.', "I diversified once. Half a bun here, half a bun there. Same bakery.",
  "My uncle bought the dip. It was hummus. He's fine.", "A fund once promised twelve percent, every year, rain or shine. I'm a pigeon and I still asked questions.", 'I remember when a loaf cost a penny. I remember when a penny cost a pound. Bad week.',
  'Markets always come back. So do I. Neither of us says when.', "A crowd ran past me shouting SELL. I asked why. They said, 'Because of the crowd.'", "Two bubbles walk into a bar. Everybody says it's a new kind of bar.", "The chart looked like a staircase. Up slowly. Then, you know. Stairs. All of them.",
];
const BIRDS = [[-2.0, '#8b93a8', 'KEVIN'], [-.85, '#c9b8a8', 'DEBS'], [.3, '#5a6278', 'BIG SUE']];
const TALK = {
  own: ["Bread auction, then. Everybody writes ONE bid in secret. Highest bid gets the bread.", "But here's the good bit. You pay the SECOND highest bid. Not yours.", "So first: what is it worth, on average? Each chance times its crumbs, added up. That's your bid."],
  why: ["See? Your bid decides IF you win. The next pigeon decides what you PAY.", "Bid under what it's worth and you miss bargains. Over, and you win things you wish you hadn't."],
  bag: ["New game. One bag, worth the SAME to all of us. Nobody knows how much.", "Each of us gets one peek. A bad one: off by up to a few crumbs, either way.", "Think. If you win, you saw the most out of four. So your peek was probably too high.", "That's the winner's curse. Against three pigeons, knock off HALF of how far off a peek can be. We all do."],
};

// ---------- the view. Everything beyond the parapet is painted on three big sheets at different depths, with warm haze between them.
const RED = '#ff4a4a', WARM = ['#ffcf6a', '#ffb04a', '#ffe6a8', '#8fd8ff'];
const paint = (w, h, draw) => { const t = tex(w, h, x => { draw((c, a, b, p, q) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(h - b - q), Math.round(p), Math.round(q)); }, x, w, h); }); t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
/** A flat painted sheet that ignores lights and fog. bright: how strongly it shines. */
const sheet = (map, w, h, x, y, z, bright = 1) => { const m = new THREE.MeshBasicMaterial({ map, alphaTest: .5, fog: false }); m.color.setScalar(bright); return fx(put(new THREE.PlaneGeometry(w, h), m, x, y, z)); };
const lit = (r, x, y, w, h, part, sx = 5, sy = 6, cols = WARM, dx = 2, dy = 3) => { for (let j = y + 3; j < y + h - 3; j += sy) for (let i = x + 2; i < x + w - 2; i += sx) if (rnd() < part) r(pick(cols), i, j, dx, dy); };
const skyTex = () => tex(320, 180, (x, w, h) => {
  const bands = ['#0b1038', '#0f1544', '#151b52', '#1e2160', '#2c276c', '#432d76', '#61347a', '#85407a', '#ab5074', '#cc6a6a']; const n = bands.length;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i += 2) { const k = Math.pow(j / h, 1.15) * (n - 1) + ((i / 2 + j) % 2 ? .3 : -.3); x.fillStyle = bands[clamp(Math.round(k), 0, n - 1)]; x.fillRect(i, j, 2, 1); }
  for (let i = 0; i < 60; i++) { x.fillStyle = rnd() < .3 ? '#fff' : '#8a96e0'; x.fillRect(rnd() * w | 0, rnd() * 70 | 0, 1, 1); }
  const X = 138, Y = 77; x.fillStyle = 'rgba(255,240,200,.10)'; for (const r of [34, 25, 18]) { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); } x.fillStyle = '#fff2cc'; x.beginPath(); x.arc(X, Y, 11, 0, 7); x.fill(); x.fillStyle = '#e8d4a4'; for (const [a, b, r] of [[-4, -2, 2.5], [3, 3, 3], [2, -5, 1.6]]) { x.beginPath(); x.arc(X + a, Y + b, r, 0, 7); x.fill(); }
  for (const [a, b, s, c] of [[176, 74, 1.1, '#2b2a6a'], [96, 50, 1.3, '#2b2a6a'], [190, 30, 1.5, '#1c2158'], [30, 68, 1.8, '#35306e'], [250, 78, 2, '#4a3676'], [140, 92, 1.7, '#5a3b7c']]) for (let i = 0; i < 9; i++) { x.fillStyle = c; x.fillRect((a - 30 * s + i * 7 * s) | 0, (b - Math.sin(i / 8 * Math.PI) * 5 * s + (i % 3)) | 0, 13 * s | 0, 4 * s | 0); }
});
/** The far bank: a cathedral dome, a clock tower, a glass splinter, a gherkinish thing, a big wheel, cranes and a tower with a doughnut on it. */
const farTex = () => paint(800, 240, (r, x, w, h) => {
  const c = '#4a3f86', d = '#3b3576', e = '#5e4c94', win = ['#ffd890', '#ffc06a', '#b8e2ff'];
  for (let i = 0; i < 64; i++) { const b = 26 + rnd() * 34, p = 10 + rnd() * 14; r(i % 3 ? d : c, i * 12.6 - 4, 0, p, b); lit(r, i * 12.6 - 4, 6, p, b, .16, 4, 5, win, 1, 2); }
  const poly = (col, ...q) => { x.fillStyle = col; x.beginPath(); q.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, h - b)); x.fill(); };
  // the dome
  r(c, 226, 0, 74, 52); r(e, 226, 50, 74, 3); for (let i = 0; i < 9; i++) r(d, 230 + i * 8, 8, 3, 38); r(c, 242, 52, 42, 14); for (let i = 0; i < 7; i++) r('#ffd890', 245 + i * 5.6, 55, 2, 8); x.fillStyle = e; x.beginPath(); x.ellipse(263, h - 66, 20, 26, 0, Math.PI, 0); x.fill(); x.fillStyle = c; x.beginPath(); x.ellipse(268, h - 66, 14, 25, 0, Math.PI, 0); x.fill(); r(e, 259, 90, 8, 9); r('#ffd890', 262, 98, 2, 12); r('#ffd890', 259, 104, 8, 2);
  // the clock tower
  r(c, 372, 0, 18, 92); r(e, 372, 0, 4, 92); r(d, 370, 90, 22, 4); r(c, 371, 94, 20, 20); r('#fff0b8', 375, 97, 12, 12); r(d, 380, 102, 2, 6); r(d, 380, 102, 5, 2); poly(e, [370, 114], [392, 114], [381, 142]); r('#ffd890', 380, 140, 2, 7); lit(r, 374, 4, 14, 82, .3, 5, 9, win, 1, 4);
  // the splinter, a gherkin, a flat-topped pair
  poly(c, [520, 0], [566, 0], [545, 196], [541, 190]); poly(e, [520, 0], [537, 0], [543, 192], [541, 190]); for (let j = 6; j < 180; j += 6) { const s = 46 * (1 - j / 196); for (let i = 0; i < s - 6; i += 5) if (rnd() < .42) r(pick(win), 523 + j * .112 + i, j, 2, 2); } r(RED, 542, 196, 2, 3);
  x.fillStyle = c; x.beginPath(); x.ellipse(628, h - 46, 23, 92, 0, 0, 7); x.fill(); x.strokeStyle = e; x.lineWidth = 1; for (let i = -5; i < 9; i++) { x.beginPath(); x.moveTo(606, h - i * 16); x.lineTo(650, h - i * 16 - 32); x.moveTo(650, h - i * 16); x.lineTo(606, h - i * 16 - 32); x.stroke(); } for (let j = 8; j < 128; j += 7) { const s = 21 * Math.sqrt(Math.max(0, 1 - ((j - 46) / 92) ** 2)); for (let i = -s + 3; i < s - 3; i += 6) if (rnd() < .4) r(pick(win), 628 + i, j, 2, 2); }
  r(d, 668, 0, 34, 118); r(c, 706, 0, 28, 96); lit(r, 668, 0, 34, 118, .4, 5, 6, win, 2, 2); lit(r, 706, 0, 28, 96, .35, 5, 6, win, 2, 2); r(RED, 684, 118, 2, 4);
  // the wheel
  x.strokeStyle = '#8a6ac0'; x.lineWidth = 2; x.beginPath(); x.arc(140, h - 66, 46, 0, 7); x.stroke(); x.lineWidth = 1; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; x.beginPath(); x.moveTo(140, h - 66); x.lineTo(140 + Math.cos(a) * 46, h - 66 + Math.sin(a) * 46); x.stroke(); r(i % 2 ? '#ff8ae0' : '#8fe8ff', 138 + Math.cos(a) * 47, 64 + Math.sin(a) * 47, 4, 4); } poly(e, [136, 0], [140, 68], [144, 0]); poly(e, [118, 0], [140, 68], [126, 0]);
  // the doughnut tower and three cranes
  r(c, 448, 0, 8, 134); r(e, 448, 0, 2, 134); r(c, 441, 104, 22, 18); r('#ffb04a', 441, 112, 22, 2); r('#8fe8ff', 441, 106, 22, 2); r(d, 451, 134, 2, 24); r(RED, 451, 158, 2, 3);
  for (const [a, b, s] of [[40, 104, 1], [330, 86, -1], [764, 132, -1]]) { r(d, a, 0, 3, b); r(d, a - (s > 0 ? 12 : 44), b - 8, 58, 2); poly(d, [a, b + 8], [a + 3, b + 8], [a + s * 44, b - 6], [a + s * 40, b - 6]); r(RED, a, b + 7, 3, 3); r(d, a + s * 30, b - 30, 1, 22); }
});
/** Nearer: offices with people still in them, flats with the telly on, water tanks and dishes. */
const midTex = () => paint(800, 200, (r) => {
  const cs = ['#1c2258', '#232764', '#181d4c', '#2a2a68'];
  for (const [i, [a, w, b]] of [[0, 62, 92], [58, 44, 66], [104, 70, 112], [176, 40, 58], [214, 76, 44], [290, 48, 78], [340, 66, 36], [404, 50, 52], [452, 74, 88], [528, 44, 60], [570, 66, 104], [638, 52, 74], [690, 60, 122], [748, 60, 86]].entries()) {
    const c = cs[i % 4]; r(c, a, 0, w, b); r('#3a3a80', a, b - 2, w, 2); r('#12163c', a + w - 5, 0, 5, b - 2); const flats = i % 3 === 0; lit(r, a + 1, 0, w - 8, b - 5, flats ? .3 : .44, flats ? 8 : 6, flats ? 9 : 7, i % 4 === 2 ? ['#8fd8ff', '#5ab0ff', '#ffcf6a'] : WARM, flats ? 4 : 3, flats ? 4 : 3);
    if (i % 2) { r('#12163c', a + 8, b, 12, 7); r('#12163c', a + 11, b + 7, 1, 14); r(RED, a + 11, b + 20, 1, 2); } else { r('#12163c', a + w - 22, b, 14, 4); r('#12163c', a + w - 20, b + 4, 10, 8); r('#3a3a80', a + w - 20, b + 11, 10, 1); }
  }
});
const hazeTex = () => { const t = tex(4, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#000'); g.addColorStop(.75, '#fff'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.fillRect(0, 0, w, h); }); t.magFilter = THREE.LinearFilter; return t; };
const haze = (c, o, w, h, y, z) => fx(put(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, map: hazeTex(), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 0, y, z));
/** Sky, three depths of city, a viaduct with a late train, and an aeroplane. */
function city(scene) {
  reseed(31); const sky = sheet(skyTex(), 60, 22, 0, 8.2, -34, 1); scene.add(sky, sheet(farTex(), 42, 12.6, 0, 5.2, -26, 1.02), haze('#ff7a5a', .34, 60, 7, 1.6, -25), sheet(midTex(), 32, 8, 0, 3.0, -17, 1.05), haze('#b04a9a', .3, 50, 4.4, .7, -16));
  const v = '#2a2858', arch = new THREE.Group(); arch.add(box(40, .5, 1, v, 0, 1.0, -13), box(40, .08, 1.2, '#6a62a8', 0, 1.28, -13)); for (let i = -8; i < 9; i++) arch.add(box(.7, 3, .9, v, i * 2.3, -.4, -13)); for (let i = -6; i < 7; i++) arch.add(box(.05, .8, .05, '#6a62a8', i * 3.1, 1.7, -13), box(.4, .04, .04, '#6a62a8', i * 3.1 + .18, 2.08, -13)); OL(arch, true); scene.add(bake(arch));
  const train = new THREE.Group(); for (let c = 0; c < 5; c++) { train.add(box(3.5, .62, .7, '#c9cfe4', c * 3.62, 1.64, -13), box(3.52, .12, .72, '#e2374f', c * 3.62, 1.4, -13)); for (let i = 0; i < 7; i++) train.add(box(.3, .28, .74, mat('#ffe6a0', { glow: 1.5 }), c * 3.62 - 1.44 + i * .48, 1.72, -13)); } OL(train, true); bake(train); train.position.x = -60; scene.add(train);
  const lamps = [new THREE.MeshBasicMaterial({ color: '#fff', fog: false }), new THREE.MeshBasicMaterial({ color: RED, fog: false })], jet = group(fx(ball(.07, lamps[0], 0, 0, 0, 1, 5, 4)), fx(ball(.06, lamps[1], .34, .03, 0, 1, 5, 4)), fx(box(.34, .03, .03, new THREE.MeshBasicMaterial({ color: '#7a86c8', fog: false }), .16, .02, 0))); jet.position.set(-14, 9.6, -24); scene.add(jet);
  let go = 2.5; return (dt, t) => { go -= dt; if (go < 0) { go = 15; train.position.x = -27; } if (train.position.x < 26) train.position.x += 7.5 * dt; jet.position.x = -14 + (t * .55) % 28; jet.position.y = 8.3 + (t * .55 % 28) * .05; lamps[0].color.setScalar(t % 1.1 < .14 ? 3 : .5); lamps[1].color.set(RED).multiplyScalar(t % 1.6 < .5 ? 2.2 : .25); };
}
/** Roofing felt with seams and patches; the puddles are thin places you can see the reflections through. */
const feltTex = () => tex(256, 256, (x) => {
  for (let j = 0; j < 256; j += 2) for (let i = 0; i < 256; i += 2) { x.fillStyle = pick(['#3a4068', '#3f456e', '#363c62', '#444a74']); x.fillRect(i, j, 2, 2); }
  x.fillStyle = 'rgba(12,12,40,.6)'; for (let j = 0; j < 256; j += 42) x.fillRect(0, j, 256, 1); for (let i = 0; i < 6; i++) x.fillRect(i * 44 + 12, (i % 3) * 84, 1, 42); x.fillStyle = 'rgba(160,170,240,.16)'; for (let j = 1; j < 256; j += 42) x.fillRect(0, j, 256, 1); x.fillStyle = '#2c3156'; x.fillRect(150, 130, 34, 22); x.fillRect(60, 190, 26, 18);
  const im = x.getImageData(0, 0, 256, 256), d = im.data, lakes = [[118, 108, 46, 20], [176, 152, 40, 17], [76, 158, 38, 15], [150, 60, 52, 12], [60, 84, 26, 13], [214, 100, 26, 16], [126, 204, 60, 15]];
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const wob = Math.sin(i * .19) * 3 + Math.sin(j * .31 + i * .08) * 3, near = Math.min(...lakes.map(([a, b, p, q]) => Math.hypot((i - a + wob) / p, (j - b + wob * .5) / q))), k = (j * 256 + i) * 4; if (near < 1) { d[k] = 22; d[k + 1] = 24; d[k + 2] = 62; d[k + 3] = 74; } else if (near < 1.08) { d[k] = 128; d[k + 1] = 130; d[k + 2] = 196; d[k + 3] = 210; } else d[k + 3] = 214; }
  x.putImageData(im, 0, 0);
}, 20, 14);
const handSign = (s, bg, ink, w = 64, h = 20) => { const t = tex(w, h, x => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.22)'; for (let j = 5; j < h; j += 7) x.fillRect(0, j, w, 1); x.fillStyle = ink; x.font = '8px Silkscreen'; x.textAlign = 'center'; s.forEach((l, i) => x.fillText(l, w / 2, 11 + i * 9)); }); t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return fitted(t, .85); };
/** Four thin slats on corner posts, with room for loaves. */
const breadCrate = (x, y, z, c = '#c9853a', ry = 0, full = 0) => { const g = group(box(1.0, .06, .7, c, 0, .03, 0)); for (const s of [1, -1]) { for (const h of [.13, .3]) g.add(box(1.0, .11, .05, c, 0, h, s * .34), box(.05, .11, .66, c, s * .49, h, 0)); for (const q of [1, -1]) g.add(box(.08, .4, .08, '#8a5428', s * .46, .2, q * .31)); } for (let i = 0; i < full; i++) g.add(ball(.17, ['#d9964a', '#c47a34', '#e6ac60'][i % 3], -.32 + i * .32, .3, (i % 2) * .1, [1, .7, 1.4], 7, 5)); return at(g, x, y, z, ry); };
function aerial(x, y, z, h, ry = .3) { const g = group(limb([0, 0, 0], [0, h, 0], .03, .025, '#7a78a0', 4), limb([0, h - .1, -.5], [0, h - .1, .5], .018, .018, '#a8a6c8', 3)); for (let i = 0; i < 5; i++) g.add(limb([-.34 + i * .03, h - .1, -.44 + i * .21], [.34 - i * .03, h - .1, -.44 + i * .21], .014, .014, '#a8a6c8', 3)); return at(g, x, y, z, ry); }
/** The near side of the parapet and everything Gary has dragged up here. */
function roofTop() {
  const g = new THREE.Group(), wall = mat('#fff', { map: T.brick('#5c4068', '#694a74', '#30244a') }), felt = '#343a62';
  g.add(box(22, .95, .5, wall, 0, .475, -2.3), OL(group(box(22, .14, .74, '#8a86b0', 0, 1.02, -2.3)), true));
  // the roofs next door: chimneys, pots, a dormer with somebody still up
  for (const [x, w, h, z] of [[-7.6, 4.6, 1.5, -6.2], [-2.6, 3.4, .9, -6.8], [1.9, 3.8, 1.35, -6.4], [7.2, 4.4, 1.1, -6]]) { const s = put(new THREE.CylinderGeometry(.02, w * .62, h, 4, 1), '#2c2c5e', x, h / 2 + .1, z, [0, Math.PI / 4, 0], [1, 1, .7]); g.add(OL(group(s, box(.7, 1.7, .5, '#46305c', x + w * .3, h * .5 + .5, z), box(.84, .1, .62, '#6a5488', x + w * .3, h * .5 + 1.36, z), cyl(.09, .12, .3, 6, '#a8583a', x + w * .3 - .16, h * .5 + 1.55, z), cyl(.09, .12, .3, 6, '#a8583a', x + w * .3 + .16, h * .5 + 1.55, z)), true)); }
  g.add(OL(group(box(.8, .7, .5, '#3a3a70', 1.5, .95, -5.4), box(.5, .42, .06, mat('#ffcf6a', { glow: 1.3 }), 1.5, .95, -5.13), box(.04, .42, .08, '#3a3a70', 1.5, .95, -5.12), box(1, .1, .7, '#5a5488', 1.5, 1.34, -5.36)), true), aerial(-3.5, 1.0, -5.8, 2.1), aerial(3.0, 1.1, -5.9, 1.7, -.4), aerial(-1.35, 1.0, -2.45, 1.5, .5));
  // the water tank: staves, iron hoops, a ladder
  const X = 4.75, Z = -3.5, tank = group(put(new THREE.ConeGeometry(1.35, .8, 12), '#4a3a5c', X, 4.7, Z), ball(.09, '#8a86b0', X, 5.12, Z, 1, 6, 5)); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; tank.add(box(.5, 1.75, .12, i % 3 ? '#8a4a34' : '#7a3e2e', X + Math.sin(a) * 1.05, 3.45, Z + Math.cos(a) * 1.05, [0, a, 0])); } for (const y of [2.75, 3.4, 4.1]) tank.add(cyl(1.15, 1.15, .07, 14, '#5a5a7c', X, y, Z)); tank.add(cyl(1.25, 1.25, .12, 12, '#3a3a5a', X, 2.5, Z));
  for (const [a, b] of [[-.8, .8], [.8, .8], [-.8, -.8], [.8, -.8]]) tank.add(limb([X + a * 1.15, 0, Z + b * 1.15], [X + a, 2.5, Z + b], .07, .07, '#4a4a6e', 5)); tank.add(limb([X - .85, .5, Z + .9], [X + .85, 2.3, Z + .9], .03, .03, '#4a4a6e', 4), limb([X + .85, .5, Z + .9], [X - .85, 2.3, Z + .9], .03, .03, '#4a4a6e', 4)); for (let i = 0; i < 9; i++) tank.add(box(.34, .035, .035, '#a8a6c8', X - .55, .5 + i * .42, Z + 1.24)); for (const s of [1, -1]) tank.add(box(.035, 3.9, .035, '#a8a6c8', X - .55 + s * .17, 2.1, Z + 1.24)); g.add(OL(tank, true));
  // the shanty: bread crates for walls, a tin roof, a tarp, an armchair
  const tin = group(); for (let i = 0; i < 9; i++) tin.add(box(.34, .06, 2.1, i % 2 ? '#7a86a8' : '#96a2c0', -5.35 + i * .33, 2.32 + (i % 2) * .03 + i * .035, -1.2, [.16, 0, .1])); g.add(OL(tin, true));
  g.add(OL(group(breadCrate(-5.0, 0, -1.7, '#c9853a', .05), breadCrate(-5.05, .42, -1.68, '#3a8ac0', -.04), breadCrate(-4.95, .84, -1.72, '#d8a03a', .03, 3), breadCrate(-5.0, 1.36, -1.7, '#c04a4a', -.05, 2), breadCrate(-3.05, 0, -1.75, '#3aa07a', -.08), breadCrate(-3.0, .42, -1.74, '#c9853a', .06, 3), limb([-2.55, 0, -.35], [-2.5, 2.5, -.4], .05, .05, '#8a5c38', 5), limb([-5.3, 0, -.3], [-5.3, 2.15, -.35], .05, .05, '#8a5c38', 5)), true));
  g.add(OL(group(box(1.9, 1.75, .06, '#2f6ab0', -4.05, 1.35, -2.0, [0, 0, .02]), box(.3, 1.75, .08, '#3f80cc', -4.3, 1.35, -1.98), box(.24, 1.75, .08, '#275a9a', -3.6, 1.35, -1.98)), true), OL(group(box(.95, .34, .8, '#8a3a4c', -4.05, .32, -1.0), box(.95, .85, .24, '#a04458', -4.05, .72, -1.42), box(.2, .55, .85, '#a04458', -4.58, .4, -1.0), box(.2, .55, .85, '#a04458', -3.52, .4, -1.0), box(.6, .12, .55, '#e0a04a', -4.05, .54, -.92, [0, .2, 0])), true));
  g.add(OL(at(group(box(.5, .06, .4, '#8a5c38', 0, .42, 0), box(.06, .42, .34, '#6a4428', .2, .2, 0), box(.06, .42, .34, '#6a4428', -.2, .2, 0), cyl(.12, .15, .2, 8, '#c9ccd8', 0, .56, 0), limb([.12, .56, 0], [.25, .66, 0], .03, .02, '#c9ccd8', 4)), -4.95, 0, -.25, .3), true)); // the kettle
  g.add(at(plane(1.5, .47, handSign(["GARY'S PLACE"], '#6a3a20', '#ffe9b0', 72, 16), 0, 0, 0), -3.75, 2.42, -.1, 0), OL(group(box(1.6, .56, .05, '#5a3a22', -3.75, 2.42, -.14)), true));
  // a skylight over the gym, and the stairs down
  g.add(OL(group(box(1.7, .22, 1.1, '#6a668e', 3.75, .11, -.9), box(1.5, .04, .92, mat('#e8903a', { glow: .55 }), 3.75, .25, -.9), box(.3, .045, .92, mat('#ffd080', { glow: .8 }), 3.3, .251, -.9), box(.05, .07, .95, '#4a4a6e', 3.75, .27, -.9), box(1.55, .07, .05, '#4a4a6e', 3.75, .27, -.9)), true), OL(group(box(.06, .06, 1.8, felt, 1.4, .03, -1), cyl(.05, .05, 1.0, 5, '#7a78a0', 1.35, .5, -1.7), cyl(.16, .1, .12, 6, '#7a78a0', 1.35, 1.05, -1.7)), true));
  // the block: a crate in a red cloth with a gold edge
  const k = OL(group(box(.95, .8, .8, '#8a5c38', 0, .4, 0), box(1.05, .06, .9, '#c0304a', 0, .83, 0), box(.5, .5, .92, '#a8263e', 0, .6, 0), box(.5, .05, .94, '#ffcf4a', 0, .35, 0)), true); g.add(at(k, -.35, 0, .35, .12));
  return bake(g);
}
/** Lights on a wire between a and b, with a sag. Bulbs in three colours. */
function fairy(a, b, n, sag) { const g = new THREE.Group(), p = i => V(...a).lerp(V(...b), i / n).add(V(0, -Math.sin(i / n * Math.PI) * sag, 0)); for (let i = 0; i < n; i++) { g.add(limb(p(i), p(i + 1), .012, .012, '#1a1a34', 3)); if (i) g.add(ball(.065, mat(['#ffcf5a', '#ff7ad0', '#7ae0ff', '#8aff9a'][i % 4], { glow: 2 }), p(i).x, p(i).y - .07, p(i).z, 1, 5, 4)); } return bake(g); }
/** What is under the hammer. Five breads and a sealed sack, each with its own plinth or paper. */
const BREADS = [
  () => { const g = group(cyl(.5, .46, .05, 14, '#dfe4f0', 0, .025, 0), ball(.34, '#c9782e', 0, .22, 0, [1.35, .68, .82], 12, 8)); for (const s of [-1, 0, 1]) g.add(box(.06, .05, .36, '#ffdca0', s * .21, .445 - Math.abs(s) * .05, 0, [0, .5, -s * .3])); return g; },                                   // a bloomer
  () => { const g = group(cyl(.46, .42, .05, 12, '#8a5c38', 0, .025, 0), ball(.36, '#b86a2a', 0, .22, 0, [1, .62, 1], 10, 7), ball(.22, '#d08a40', 0, .52, 0, [1, .75, 1], 9, 6)); for (let i = 0; i < 6; i++) g.add(ball(.03, '#fff0cc', Math.sin(i * 1.05) * .24, .42, Math.cos(i * 1.05) * .24, 1, 4, 3)); return g; }, // a cottage loaf
  () => { const g = group(cyl(.24, .19, .5, 9, '#b08a52', 0, .25, 0), cyl(.26, .26, .06, 9, '#8a6238', 0, .5, 0)); for (const [x, z, a, b] of [[-.08, .03, .12, .18], [.08, .05, .05, -.2], [0, -.08, -.12, .02]]) g.add(at(limb([0, .1, 0], [b * -1.6, 1.0, a], .075, .06, '#d8924a', 7), x, 0, z)); return g; },       // sticks in a basket
  () => { const g = group(cyl(.5, .46, .05, 14, '#e8a0b8', 0, .025, 0)); for (const [x, y, z, r] of [[-.2, .14, .08, .3], [.2, .14, .1, -.4], [0, .14, -.2, 1.2], [0, .36, .02, .1]]) for (let i = -2; i <= 2; i++) g.add(ball(.12 - Math.abs(i) * .025, i % 2 ? '#e0a050' : '#c9782e', x + Math.cos(r) * i * .085, y, z + Math.sin(r) * i * .085 + i * i * .02, 1, 6, 5)); return g; }, // croissants
  () => { const g = group(box(.86, .05, .5, '#5a3a22', 0, .025, 0), box(.7, .3, .34, '#c47a34', 0, .2, 0), ball(.2, '#a85c22', 0, .36, 0, [1.85, .62, .92], 10, 6)); g.add(box(.1, .32, .345, '#ffe0b0', -.36, .2, 0), box(.09, .3, .32, '#ffe0b0', -.52, .17, 0, [0, 0, .45])); return g; },                    // a tin loaf, sliced
].map(f => () => bake(OL(f(), true)));
const sack = () => { const g = group(ball(.38, '#c09a5c', 0, .32, 0, [1.05, .9, .92], 10, 8), ball(.2, '#a87e44', .22, .14, .2, [1, .7, 1], 6, 5), cyl(.24, .12, .24, 9, '#a87e44', 0, .74, 0), cyl(.14, .14, .07, 9, '#e2374f', 0, .63, 0), cyl(.11, .11, .04, 9, '#d8243c', 0, .4, .35, [Math.PI / 2 - .1, 0, 0]), limb([.1, .62, .1], [.34, .5, .26], .014, .014, '#fff0cc', 3)); const tag = tex(12, 16, x => { x.fillStyle = '#fff4dc'; x.fillRect(0, 0, 12, 16); x.fillStyle = '#4a2a8a'; x.font = '8px "Press Start 2P"'; x.fillText('?', 2, 13); }); g.add(put(new THREE.PlaneGeometry(.2, .27), fitted(tag, .3, { side: 2 }), .37, .38, .3, [0, .2, -.2])); return bake(OL(g, true)); };

export function createRoof(ctx) {
  const { save, sfx } = ctx, mem = save.data.rooms.roof || {}, rand = dice('roof' + ctx.seed), visits = mem.visits || 0, first = !mem.played, scene = new THREE.Scene(), hot = [], camera = cam(34, [0, 2.6, 9], [0, 2.0, -1.4]);
  scene.fog = new THREE.Fog('#2a2a66', 14, 42); const view = city(scene), world = new THREE.Group(), swing = new THREE.Group();
  world.add(roofTop()); swing.add(fairy([-2.5, 2.55, -.4], [-5.35, 2.2, -.3], 9, .22), fairy([-2.5, 2.5, -.4], [4.0, 3.5, -2.4], 17, .85)); world.add(swing);
  const bread = P.neon('BREAD', '#ff8a4a', 2.7, .75, 46, 12, 8, 1.7); bread.position.set(2.52, 2.75, -6.6); scene.add(bread, OL(group(box(2.9, .9, .06, '#17143a', 2.52, 2.75, -6.68), limb([1.42, 2.3, -6.7], [1.42, .6, -6.7], .04, .04, '#3a3a70', 4), limb([3.62, 2.3, -6.7], [3.62, .6, -6.7], .04, .04, '#3a3a70', 4)), true));
  const drops = rain(190, [-7, 7, 0, 11, -3, 5], '#b8d0ff', .36, .5), back = rain(190, [-14, 14, -2, 11, -12, -4], '#7a9aea', .32, .8);
  const lotLamp = spot('#ffd08a', 44, [-1.1, 5.2, 3.2], [-.35, .8, .35], .26, false, .6);
  scene.add(drops, back, new THREE.HemisphereLight('#7484ea', '#4a3464', 2.05), sun('#aebcff', 1.35, [5, 9, 6], [0, 0, 0], 7, 1024), lotLamp, point('#ffb055', 26, -3.7, 1.9, -.1, 7), point('#ff7ac0', 9, 2.6, 2.6, -1.6, 9), point('#ffa040', 8, 3.7, .9, -.3, 4), pool(-.35, .03, .8, 1.7, '#ffc06a', .34), pool(-3.7, .03, -.1, 2.0, '#ff9a4a', .28), beam([-1.1, 5.2, 3.2], [-.35, .1, .35], .05, 1.0, '#ffd89a', .07));
  const gary = summon('gary'); gary.root.position.set(-2.55, 0, .75); gary.root.rotation.y = .5; world.add(gary.root); const hero = make(ctx.hero, { pose: 'hips' }); hero.root.position.set(2.0, 0, 1.0); hero.root.rotation.y = -.45; world.add(hero.root);
  const flock = BIRDS.map(([x, c, name], i) => { const g = bake(OL(bird([1.75, 1.6, 2.15][i], c), true)), o = group(g); o.position.set(x, 1.09, -2.2); world.add(o); return { o, name, hop: 0, peck: 0, home: o.position.clone(), i }; });
  const breads = { bag: sack() }, sorts = BREADS.map(f => f()); breads.own = sorts[0]; for (const b of [breads.bag, ...sorts]) { b.visible = false; world.add(b); }
  scene.add(world); // and again upside down, seen through the puddles
  const mirror = reflect(world), pairs = []; mirror.traverse(o => { delete o.userData.owned; }); (function pair(a, b) { a.children.forEach((c, i) => { pairs.push([c, b.children[i]]); pair(c, b.children[i]); }); })(world, mirror); scene.add(mirror);
  const live = pairs.filter(([a]) => { for (let o = a; o; o = o.parent) if (o === gary.root || o === hero.root || o === swing || flock.some(f => f.o === o) || o === breads.bag || sorts.includes(o)) return true; return false; });
  const felt = mat('#fff', { map: feltTex() }); felt.transparent = true; const floor = plane(20, 14, felt, 0, 0, 2.4, [-Math.PI / 2, 0, 0]); floor.castShadow = false; scene.add(floor);
  const feathers = Array.from({ length: 16 }, (_, i) => { const m = put(new THREE.PlaneGeometry(.09, .2), mat(i % 3 ? '#c9d0e0' : '#8b93a8', { side: 2 })); m.visible = false; scene.add(m); return { m, v: V(0, 0, 0), t: 9 }; });
  const puffGeo = new THREE.IcosahedronGeometry(1, 0), puffs = Array.from({ length: 10 }, (_, i) => { const m = fx(put(puffGeo, new THREE.MeshBasicMaterial({ color: '#cfc4f0', transparent: true, opacity: 0, depthWrite: false }))); scene.add(m); return { m, k: i / 5 % 1, src: i < 5 ? [-4.7, .75, -.2, .5] : [-6.05, 2.2, -6.2, 1.3] }; });
  const ringGeo = new THREE.RingGeometry(.8, 1, 10), rings = Array.from({ length: 9 }, (_, i) => { const m = fx(put(ringGeo, new THREE.MeshBasicMaterial({ color: '#d4dcff', transparent: true, opacity: 0, depthWrite: false }), 0, .03, 0, [-Math.PI / 2, 0, 0])); scene.add(m); return { m, k: i / 9 }; });
  save.put({ rooms: { ...save.data.rooms, roof: { ...mem, visits: visits + 1, ...(worn(save).includes('loaf') ? { loaf: 1 } : {}) } } });

  const talk = chatter(ctx, 'gary'), kinds = first ? ['own', 'own', 'own', 'bag', 'bag', 'bag'] : ['own', 'bag', 'own', 'bag', 'own', 'bag', 'own', 'bag'], level = clamp(mem.level || 1, 1, 5);
  let state = 'rest', n = 0, lot = null, typed = '', age = 0, purse = 0, shown = 0, sale = null, verdict = null, fly = null, shake = 0, told = visits; const log = [];
  const set = s => { state = s; age = 0; };
  talk.say(visits ? JOKES[told % JOKES.length] : ["Coo. Mind the puddle. That's my puddle.", "I'm Gary. I've watched every crash from up here. Best seat in the house.", JOKES[0], 'Stay as long as you like. Or bid for some bread. No pressure. It is quite good bread.']);
  const joke = () => { if (talk.busy || state !== 'rest') return; talk.say(JOKES[++told % JOKES.length]); sfx('pigeon'); };

  const BLOCK = .86;
  function deal() {
    lot = kinds[n] === 'own' ? dealOwn(rand, level) : dealBag(rand, level); typed = ''; sale = verdict = null; set('bid'); sfx('paper');
    breads.own = sorts[n % sorts.length]; for (const b of [breads.bag, ...sorts]) { b.visible = b === breads[lot.kind]; b.position.set(-.35, BLOCK, .35); b.rotation.set(0, 0, 0); } hero.pose('fold');
    if (first && n === 0) talk.say(TALK.own); if (first && n === 3) talk.say(TALK.bag);
  }
  function send() {
    if (!typed) { sfx('whiff'); shake = .08; return; }
    sale = sell(+typed, lot.pigeons); verdict = judge(lot, +typed); set('open'); hero.play([['wind', .1], ['point', .1], ['point', .5]], 'point'); sfx('stamp');
  }
  /** The bid cards have turned over: the bread flies to whoever won it. */
  function knockDown() {
    const to = sale.you ? V(1.02, .02, .75) : flock[sale.winner].home.clone().add(V(.1, 0, .3)); fly = { small: sale.you ? 1 : .62, from: breads[lot.kind].position.clone(), to, t: 0 }; sfx('bell'); sfx('whoosh');
  }
  function settled() {
    set('result'); shake = .12; const profit = sale.you ? lot.turned - sale.pays : 0; purse += profit; log.push({ lot, bid: +typed, profit, ...verdict });
    if (sale.you) { sfx('coin'); sfx(profit > 0 ? 'crowdUp' : profit < 0 ? 'hurt' : 'block', { vol: .6 }); hero.play(profit >= 0 ? [['cheer', .15], ['cheer', .7]] : [['hit', .1], ['shrug', .3], ['shrug', .6]], 'hips'); hero.face(profit >= 0 ? 'happy' : 'ow', 1.4); } else { puff(flock[sale.winner].home); sfx('pigeon'); hero.pose('hips'); }
    if (verdict.good) sfx('combo', { vol: .6 }); else ctx.miss?.(missOf(lot, +typed)); if (first && n === 0) talk.say(TALK.why);
  }
  function puff(p) { feathers.forEach((f, i) => { f.t = 0; f.m.visible = true; f.m.position.copy(p).add(V(0, .3, .2)); f.v.set(Math.sin(i * 2.4) * 1.6, 1.4 + (i % 4) * .5, Math.cos(i * 2.4) * .8); }); for (const b of flock) b.hop = .5 + b.i * .1; }
  function next() { if (++n < kinds.length) return deal(); finish(); }
  function finish() {
    set('end'); const part = k => { const l = log.filter(q => q.lot.kind === k); return l.filter(q => q.good).length / l.length; }, good = log.filter(q => q.good).length, share = good / log.length;
    const now = save.data.rooms.roof, up = clamp(level + (share >= .75 ? 1 : share < .5 ? -1 : 0), 1, 5); save.put({ rooms: { ...save.data.rooms, roof: { ...now, level: up, played: (now.played || 0) + 1 } } });
    ctx.record({ xp: 30 + good * 9, skill: { prob: part('own'), bets: part('bag') }, best: { roofCrumbs: Math.max(0, purse) } }); sfx(share >= .75 ? 'levelup' : 'bell3'); hero.play([['cheer', .2], ['cheer', .6]], 'hips');
  }
  function confirm() {
    if (talk.next()) return; if (state === 'rest') { sfx('confirm'); deal(); } else if (state === 'bid') send(); else if (state === 'open' && !fly) age = 9; else if (state === 'result' && age > .3) next(); else if (state === 'end' && age > .3) ctx.exit();
  }
  const digit = c => /^(?:Digit|Numpad)(\d)$/.exec(c)?.[1];
  const scr = {
    scene, camera, bg: '#0b1038', grade: { exposure: 1.16, vignette: .34, sat: 1.12 }, hot, confirm, get state() { return state; }, get lot() { return lot; }, get log() { return log; },
    back() { if (state === 'rest' || state === 'end') { ctx.exit(); return true; } return false; },
    press(code, repeat) {
      if (state === 'rest' && code === 'KeyT') { if (!repeat) joke(); return true; } if (state !== 'bid') return false;
      if (code === 'Backspace') { typed = typed.slice(0, -1); sfx('back', { vol: .5 }); return true; } const k = digit(code); if (k == null) return false; if (typed.length < 2) { typed = String(+(typed + k)); sfx('tick'); } return true;
    },
    update(dt, t, beat) {
      age += dt; talk.update(dt); shown = lerp(shown, purse, 1 - Math.exp(-6 * dt)); drops.position.y = -(t * 11 % 2); back.position.y = -(t * 8 % 2.4); shake *= Math.exp(-7 * dt); camera.position.set(Math.sin(t * .17) * .2 + Math.sin(t * 77) * shake, 2.6 + Math.sin(t * .23) * .05 + Math.sin(t * 91) * shake, 9);
      view(dt, t); swing.rotation.z = Math.sin(t * .9) * .006; swing.position.y = Math.sin(t * 1.3) * .02; bread.material.color.setScalar(Math.sin(t * 9) * Math.sin(t * 2.3) > .86 ? .35 : 1);
      for (const p of puffs) { const q = (t * .22 + p.k) % 1, [a, b, c, s] = p.src; p.m.position.set(a + q * q * .9 * s, b + q * 1.5 * s, c); p.m.scale.setScalar((.05 + q * .24) * s); p.m.rotation.z = q * 3; p.m.material.opacity = .26 * Math.sin(Math.min(1, q * 1.1) * Math.PI); }
      for (const p of rings) { const q = t * 1.5 + p.k, i = Math.floor(q), a = q - i, h = Math.sin(i * 12.9 + p.k * 78) * 43758.5, r = h - Math.floor(h); p.m.position.x = -4 + r * 8; p.m.position.z = -1.6 + (r * 37 % 1) * 4.2; p.m.scale.setScalar(.03 + a * .18); p.m.material.opacity = .55 * (1 - a); }
      if (state === 'open') { const cards = Math.floor(age / .38), before = Math.floor((age - dt) / .38); if (cards !== before && cards <= PIGEONS && cards > 0) { sfx('paper'); flock[cards - 1].hop = .45; } if (age > .38 * (PIGEONS + 1.6) && !fly) knockDown(); }
      if (fly) { fly.t += dt * 1.7; const b = breads[lot.kind], k = Math.min(1, fly.t); b.position.lerpVectors(fly.from, fly.to, k); b.position.y += Math.sin(k * Math.PI) * 1.3; b.rotation.z = k * Math.PI * 2; b.rotation.y = 0; b.scale.setScalar(lerp(1.3, fly.small, k)); if (k === 1) { fly = null; b.rotation.z = 0; settled(); } }
      if (lot && !fly && (state === 'bid' || state === 'open')) { const b = breads[lot.kind], k = clamp(age * 3); b.rotation.y = t * .7; b.scale.setScalar(1.3 * (state === 'bid' ? k + Math.sin(k * Math.PI) * .22 : 1)); b.position.y = BLOCK + (state === 'bid' ? (1 - k) * (1 - k) * .8 : 0); }
      for (const b of flock) { b.hop = Math.max(0, b.hop - dt); const idle = Math.sin(t * 1.7 + b.i * 2) > .96 ? .05 : 0; b.o.position.y = b.home.y + Math.abs(Math.sin(b.hop * 14)) * .3 * (b.hop > 0) + idle; b.o.rotation.y = Math.sin(t * .8 + b.i * 2.1) * .5; }
      for (const f of feathers) if (f.t < 2) { f.t += dt; f.v.multiplyScalar(Math.exp(-1.6 * dt)); f.v.y -= 1.1 * dt; f.m.position.addScaledVector(f.v, dt); f.m.rotation.set(t * 3 + f.v.x, t * 2, f.v.x * 4); f.m.visible = f.t < 2; }
      hero.nodBeat = .4; hero.update(dt, t, beat.phase); gary.update(dt, t, beat.phase); gary.root.position.y = talk.typing ? Math.abs(Math.sin(t * 9)) * .035 : 0;
      for (const [a, b] of live) { b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.scale.copy(a.scale); b.visible = a.visible; }
    },
    draw(x) {
      hot.length = 0; tape(x, 'THE ROOF  RAINING', 7, 7); if (state !== 'rest') { tape(x, `CRUMBS ${Math.round(shown)}`, 393, 7, { align: 'right', col: C.amber }); if (state !== 'end') tape(x, `LOT ${n + 1} OF ${kinds.length}`, 200, 7, { align: 'center' }); }
      if (lot && state !== 'end' && state !== 'rest') { drawBids(x); drawLot(x); } if (state === 'end') drawEnd(x);
      if (talk.busy) { const [a, b] = project(camera, -2.9, 2.05, 1); talk.draw(x, 12, state === 'rest' ? b - 58 : 24, a, b, 200); chip(x, hot, 'ENTER', 'NEXT', 6, 203, confirm); return; }
      if (state === 'rest') { let k = 6; k += chip(x, hot, 'ENTER', 'BID FOR BREAD', k, 203, confirm) + 4; k += chip(x, hot, 'T', 'ANOTHER JOKE', k, 203, joke) + 4; chip(x, hot, 'Q', 'BACK INSIDE', k, 203, scr.back, '#d9cfee'); }
      if (state === 'bid') { let k = 6; k += chip(x, hot, '0-9', 'YOUR BID', k, 203, () => {}, '#d9cfee') + 4; chip(x, hot, 'ENTER', 'SEND IT', k, 203, confirm, typed ? '#ffe06a' : '#8a80a8'); }
      if (state === 'result') chip(x, hot, 'ENTER', n + 1 < kinds.length ? 'NEXT LOT' : 'COUNT UP', 6, 203, confirm); if (state === 'end') chip(x, hot, 'ENTER', 'BACK INSIDE', 146, 203, confirm);
    },
  };
  /** Four bid cards: the pigeons' above their heads, yours over yours. */
  function drawBids(x) {
    const open = state === 'bid' ? 0 : state === 'open' ? Math.floor(age / .38) : 9;
    flock.forEach((b, i) => { const [a, y] = project(camera, b.home.x, 2.42, -2.1), up = open > i, win = sale && !sale.you && sale.winner === i && open > PIGEONS; card(x, a, y, up ? lot.pigeons[i] : '?', win); text(x, b.name, a, y + 9, { align: 'center', col: '#d9cfee', out: '#141b3e' }); });
    const [a, y] = project(camera, 3.1, 1.3, 1.0); text(x, 'YOUR BID', a, y + 9, { align: 'center', col: '#ffe06a', out: '#141b3e' }); card(x, a, y, typed || (Math.floor(age * 2.5) % 2 ? '' : '_'), sale?.you && open > PIGEONS, true);
  }
  function card(x, a, y, s, win, mine) { const w = 30; rect(x, 'rgba(10,6,20,.5)', a - w / 2 + 1, y - 18, w, 19); rect(x, win ? '#ffcf4a' : mine ? '#fffaf0' : C.paper2, a - w / 2, y - 20, w, 19); text(x, String(s), a, y - 4, { f: 'big', align: 'center', col: win ? '#8a2a1a' : C.ink }); }
  function drawLot(x) {
    const X = 238, w = 156, own = lot.kind === 'own', rows = own ? lot.cuts.map((c, i) => `${c} in ${lot.of}: ${lot.values[i]} crumbs`) : ['Same bag for all of us.', `You peeked: ${lot.saw} crumbs.`, `Peeks: up to ${lot.a} out,`, 'either way.'];
    if (state === 'result') return drawResult(x, X, w); ticket(x, X, 26, w, 20 + rows.length * 12, { head: own ? 'LUCKY DIP LOAF' : 'ONE SEALED BAG', headCol: own ? '#7a3a1a' : '#4a2a8a' }); rows.forEach((s, i) => text(x, s, X + 7, 50 + i * 12, { f: 'txt', col: C.ink }));
  }
  function drawResult(x, X, w) {
    const last = log.at(-1), own = lot.kind === 'own', lines = [sale.you ? `You pay ${sale.pays}. It held ${lot.turned}.` : `${flock[sale.winner].name} pays ${sale.pays}. It held ${lot.turned}.`, own ? `Worth on average: ${lot.worth}.` : `Best bid: ${lot.saw} - ${lot.a / 2} = ${lot.best}.`, verdict.good ? 'Good bid, win or lose.' : `Your bid was ${Math.abs(Math.round(verdict.off))} too ${verdict.off > 0 ? 'high' : 'low'}.`];
    const all = lines.flatMap((s, i) => wrap(s, w - 14).map(l => [l, i === 2 ? (verdict.good ? C.green : C.red) : C.ink])); ticket(x, X, 26, w, 20 + all.length * 12, { head: sale.you ? `YOU WON IT: ${last.profit > 0 ? '+' : ''}${last.profit}` : 'NOT YOURS', headCol: sale.you ? (last.profit >= 0 ? C.green : C.red) : '#4b4362' }); all.forEach(([s, col], i) => text(x, s, X + 7, 50 + i * 12, { f: 'txt', col }));
  }
  function drawEnd(x) {
    const good = log.filter(q => q.good).length, bad = k => log.filter(q => q.lot.kind === k && !q.good), own = bad('own'), bag = bad('bag'), high = l => l.filter(q => q.off > 0).length * 2 >= l.length;
    const tips = []; if (own.length) tips.push(`Lucky dips: you bid too ${high(own) ? 'high, so you could win at a loss' : 'low, so you missed bargains'}. Fast way: chance x crumbs, add up, bid exactly that.`);
    if (bag.length) tips.push(`Sealed bags: too ${high(bag) ? "high. That's the winner's curse" : 'low, even allowing for the curse'}. Fast way: your peek, minus half of the "up to" number.`);
    if (!tips.length) tips.push('Every bid was the right one. Luck did the rest. Gary is telling everyone.'); const rows = tips.flatMap(s => [...wrap(s, 246), '']).slice(0, -1), h = 48 + rows.length * 12;
    ticket(x, 68, 26, 264, h, { head: 'CRUMBS COUNTED' }); text(x, `${good} OF ${log.length} GOOD BIDS`, 77, 53, { col: good / log.length >= .7 ? C.green : C.red }); text(x, `${purse} CRUMB${Math.abs(purse) === 1 ? '' : 'S'}`, 323, 53, { align: 'right', col: C.ink }); rows.forEach((s, i) => text(x, s, 77, 68 + i * 12, { f: 'txt', col: C.ink }));
  }
  return scr;
}
/** One bad bid, written down for the Film Room. */
function missOf(lot, bid) {
  if (lot.kind === 'own') return { skill: 'prob', q: `Sealed bids, winner pays 2nd price. ${lot.cuts.map((c, i) => `${c}/${lot.of}: ${lot.values[i]}`).join(', ')}. Bid?`, yours: String(bid), right: String(lot.worth), why: `Bid what it is worth on average: (${lot.cuts.map((c, i) => `${c} x ${lot.values[i]}`).join(' + ')}) / ${lot.of} = ${lot.worth}. The second bid sets the price.` };
  return { skill: 'bets', q: `One bag, 4 bidders. Peeks are off by up to ${lot.a}. You saw ${lot.saw}. Winner pays 2nd. Bid?`, yours: String(bid), right: String(lot.best), why: `Winning means yours was the highest peek, so probably too high. Take off half of ${lot.a}: ${lot.saw} - ${lot.a / 2} = ${lot.best}.` };
}
