// THE CRASH ROOM: Nana Vega remembers 19 and 20 October 1987. The prices, clock times and news are real and live in crash-days.js; the
// sums and the marking are in crash-rules.js. This file is the pit in daylight, the flap board, and the talking.
// It opens in the hall at 2am by her old jacket, goes to Chicago for two days, and comes back with a chart and an answer you can say aloud.
import { THREE, V, tex, fitted, mat, box, cyl, ball, torus, plane, limb, group, at, OL, bake, fuse, fx, point, spot, pool, beam, specks, reseed, rr, rnd, pick, lerp, clamp, cam, T, W, detail } from './kit.js';
import { person, torso } from './rig.js';
import { make } from './cast.js';
import * as P from './props.js';
import { text, tape, rect, wrap, width, key, dark, ticket, bubble, C } from './hud.js';
import { TOUCH } from './touch.js';
import { chip } from './vending.js';
import * as K from './crash-rules.js';
import { DAYS } from './crash-days.js';
import { _lab } from './audio.js';
import { createCrash98, vegaCardigan } from './crash98.js';
import { createCrash10, fleeceGilet } from './crash10.js';
import { createCrash20, yellowOilskin } from './crash20.js';
import { createCrash21, dressingGown } from './crash21.js';

const RED = '#c0243c', GREEN = '#14734a', LIT = '#7dffb4', GOLD = '#ffcf4a', BLUE = '#1f5f9e', PINK = '#ff9ac8', INK = C.ink, SOFT = '#6b5636', NIGHT = '#120c1c', num = K.show, cash = K.money;
const signed = v => (v > 0 ? '+' : '') + cash(v), hold = n => (n ? `${n > 0 ? 'LONG' : 'SHORT'} ${Math.abs(n)}` : 'HOLDING NONE');

// ---------- people of 1987
const poly = (x, c, ...q) => { x.fillStyle = c; x.beginPath(); q.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.fill(); };
/** Her trading jacket: magenta, yellow and teal, so that a clerk could find her from the far side of the pit. */
const jacketArt = x => {
  x.fillStyle = '#d8327e'; x.fillRect(0, 0, 64, 32); for (let i = 0; i < 64; i += 8) { x.fillStyle = '#ffcf4a'; x.fillRect(i, 0, 3, 32); x.fillStyle = '#1fa8a0'; x.fillRect(i + 5, 0, 1.4, 32); } x.fillStyle = 'rgba(255,255,255,.22)'; for (let j = 2; j < 32; j += 8) x.fillRect(0, j, 64, 2);
  poly(x, '#fffaf0', [24, 0], [40, 0], [32, 18]); for (const s of [-1, 1]) poly(x, '#8a1a52', [32 + s * 7, 0], [32 + s * 13, 0], [32 + s * 11, 8], [32, 21]);
  x.fillStyle = '#fffaf0'; x.fillRect(40, 9, 9, 7); x.fillStyle = '#17131c'; x.fillRect(41, 11, 7, 1.2); x.fillRect(41, 13.4, 5, 1.2); x.fillStyle = '#ffcf4a'; x.fillRect(12, 22, 9, 6); x.fillRect(43, 22, 9, 6); x.fillStyle = '#fffaf0'; x.fillRect(14, 19, 5, 5); };
/** A person swaps pictures for faces: remember each one, so that free() can give them all back (cast.js does the same). */
export const keepFaces = p => { const all = p.root.userData.owned = new Set(); let head = null; p.root.traverse(m => { if (m.isMesh && m.material.map?.image?.width === 128) head = m.material; }); const up = p.update; p.update = (...a) => { up(...a); if (head) all.add(head.map); }; return p; };
const youngVega = () => keepFaces(person({ skin: '#f0c3a0', hair: '#3a1c1a', style: 'long', eyes: 'dot', iris: '#3f6aa8', mouth: 'smile', lips: '#c8324e', blush: '#e79a86', lashes: 1, browCol: '#2a1414', move: { rate: 2.6, sway: 1.1 }, top: '#d8327e', topTex: torso(jacketArt), sleeve: '#d8327e', cuff: '#ffcf4a', legs: '#2f3f6e', shoes: '#fffaf0', x: ['glasses'], frame: '#ffcf4a', pads: 1.35, scale: .95, hands: 'bare', pose: 'hips',
  add: ({ head, body, r }) => { const h = '#3a1c1a'; for (const [x, y, z, s] of [[-.2, 1.0, .1, .2], [.18, 1.04, .12, .21], [0, 1.16, -.12, .24], [.32, .62, -.1, .2], [-.34, .6, -.1, .2], [.1, .9, .55, .13], [-.12, .92, .52, .13], [.36, .1, -.22, .2], [-.37, .1, -.22, .2]]) head.add(ball(s, h, x, r * y, z * r * 1.6, 1, 6, 5)); // a perm nobody regrets, much
    head.add(torus(r * 1.03, .035, '#1fa8a0', 0, r * .42, -.02, [Math.PI / 2 - .35, 0, 0], 12)); for (const s of [1, -1]) head.add(torus(.07, .016, mat('#ffcf4a', { glow: .3 }), s * r * 1.03, -.17, 0, [0, Math.PI / 2, 0], 9)); body.add(limb([.12, .5, .25], [.2, .62, .27], .014, .014, '#ffcf4a', 4)); } }));
const LOUD = ['#e8a01e', '#d8443c', '#2f8f5b', '#3a6ee0', '#e06aa8', '#f2d14a', '#1fa8a0', '#8a4ab8', '#ff7a3a', '#c8d8e8'];
/** One trader in the crowd: three moving parts, and all of them together end up as one drawing (see fuse in kit.js). */
export function trader(i) {
  const c = LOUD[i * 7 % 10], c2 = LOUD[(i * 3 + 4) % 10], skin = ['#f0c3a0', '#c98a62', '#8a5636', '#e8b088', '#6b4230'][i * 5 % 5], hair = ['#2a1a14', '#5a3a22', '#1a1418', '#b08a4a', '#8a8f9a'][i * 3 % 5], b = group(), arms = [];
  b.add(cyl(.27, .2, .62, 6, c, 0, .98, 0), box(.36, .5, .28, '#3a3f55', 0, .45, 0), box(.16, .34, .03, '#fffaf0', 0, 1.1, .225), box(.05, .28, .035, c2, 0, 1.08, .235)); if (i % 2) b.add(...[-.15, .15].map(x => box(.05, .5, .03, c2, x, 1.0, .215, [0, x * 1.4, 0]))); if (i % 3 === 0) b.add(box(.12, .09, .03, '#fffaf0', .15, 1.12, .23));
  b.add(ball(.19, skin, 0, 1.5, .01, [1, 1.08, 1], 7, 5), ball(.205, hair, 0, 1.56, -.04, [1.02, .92, 1], 7, 5), box(.035, .05, .02, '#1a0e18', -.07, 1.51, .185), box(.035, .05, .02, '#1a0e18', .07, 1.51, .185), box(.1, i % 4 ? .07 : .03, .02, '#5a1c28', 0, 1.415, .18)); if (i % 5 === 1) b.add(box(.18, .05, .03, hair, 0, 1.45, .19));
  for (const s of [1, -1]) { const a = group(limb([0, 0, 0], [0, .46, 0], .085, .07, c, 5), box(.13, .15, .05, skin, 0, .55, 0)); if ((i + s) % 5 === 0) a.add(box(.17, .22, .015, ['#fffaf0', '#ffe28a', '#f2b8b0'][i % 3], .02, .68, .03)); a.position.set(s * .27, 1.2, 0); arms.push(a); }
  const g = group(b, ...arms); OL(g, true); bake(b); arms.forEach(bake); return { g, arms, seed: i * 1.7 % 6.3, up: 0, on: 1, want: 1 };
}
function crowd() {
  const g = new THREE.Group(), all = []; let i = 0;
  for (const [r, y, n] of [[3.0, .12, 8], [4.1, .52, 11], [5.2, .92, 13], [6.3, 1.32, 13]]) for (let k = 0; k < n; k++) { const a = Math.PI * (1.0 + (k + .5) / n) + (i * 37 % 10 - 5) * .008, p = trader(i++); p.g.position.set(CX + Math.cos(a) * r * 1.18, y, CZ + Math.sin(a) * r * .92); p.g.rotation.y = Math.atan2(CX - p.g.position.x, CZ + 3 - p.g.position.z); p.y = y; p.rank = (i * 29 % 48) / 48; all.push(p); g.add(p.g); }
  for (const [x, z, ry] of [[-.1, 1.0, .5], [1.0, 1.7, .15], [2.3, 1.1, -.1], [3.5, 1.75, .1], [4.7, 1.2, -.3], [5.9, 1.6, -.5]]) { const p = trader(i++); p.g.position.set(x, .02, z); p.g.rotation.y = Math.PI + ry; p.y = .02; p.rank = (i * 17 % 30) / 48 + .2; all.push(p); g.add(p.g); } // our side of the pit, seen from behind
  fuse(g); return { g, update(dt, t, many, mood) { for (const p of all) { p.want = p.rank < many ? 1 : 0; p.on = lerp(p.on, p.want, 1 - Math.exp(-2.4 * dt)); const e = mood * (.6 + p.rank * .6), hop = Math.abs(Math.sin(t * (3 + p.rank * 3) + p.seed)); p.g.visible = true; p.g.scale.setScalar(p.on < .02 ? .0001 : Math.min(1, p.on * 1.15) * (1.22 + p.rank * .14)); p.g.position.y = p.y + hop * .13 * e - (1 - p.on) * .5; p.g.rotation.z = Math.sin(t * 1.9 + p.seed) * .06 * (.4 + e);
    p.arms.forEach((a, k) => { const s = k ? -1 : 1, wave = Math.sin(t * (6 + p.rank * 4) + p.seed + k * 2.1); const q = clamp((mood * 1.25 - ((p.rank * 7 + k * .37) % 1)) * 4); a.rotation.z = lerp(s * -2.8, s * (-.3 + wave * .38), q * q * (3 - 2 * q)); a.rotation.x = .3 + wave * .2 * e; }); } } };
}

// ---------- the flap board: every letter is a little pair of cards that clatters round until it is right
const CX = 1.6, CZ = -3.3, BW = 660, BH = 208, FLIP = ' 0123456789.-+ABDEFHIKLMNORSTU:';
function flapBoard() {
  const cv = document.createElement('canvas'); cv.width = BW; cv.height = BH; const x = cv.getContext('2d'), map = tex(4, 4, () => {}); map.image = cv; map.generateMipmaps = true; map.anisotropy = 4; map.minFilter = THREE.LinearMipmapLinearFilter;
  const face = new THREE.MeshBasicMaterial({ map, fog: false }), cells = [], rows = {};
  x.fillStyle = '#191615'; x.fillRect(0, 0, BW, BH); x.fillStyle = '#26211f'; x.fillRect(0, 0, BW, 48); x.fillStyle = '#ffcf4a'; x.fillRect(0, 48, BW, 3);
  const label = (s, X, Y, c = '#f3e6c4', size = 30) => { x.font = `${size}px "Jersey 20"`; x.fillStyle = c; x.fillText(s, X, Y); };
  const row = (id, n, X, Y, w, h, col) => { rows[id] = Array.from({ length: n }, (_, i) => { const c = { x: X + i * (w + 4), y: Y, w, h, col, ch: ' ', to: ' ', left: 0, wait: 0 }; cells.push(c); return c; }); };
  row('day', 10, 10, 8, 19, 33, '#fffaf0'); label('NEW YORK', 268, 24, '#ffcf4a', 22); label('TIME', 268, 42, '#ffcf4a', 22); row('clock', 6, 502, 8, 21, 33, '#ffcf4a'); 
  label('FUTURES', 14, 82, '#ffcf4a', 32); label('DEC S&P', 14, 108, '#cbb890', 26); row('fut', 6, 150, 60, 48, 76, '#fffaf0'); row('chg', 6, 472, 76, 26, 44, '#ff8a7a');
  label('INDEX', 14, 166, '#ffcf4a', 32); label('500 SHARES', 14, 190, '#cbb890', 24); row('index', 6, 150, 146, 30, 50, '#cfe6ff'); label('SHARES SHUT', 372, 180, '#cbb890', 28); row('shut', 3, 530, 146, 34, 50, '#ffcf4a');
  const draw = (c, half) => { x.fillStyle = '#0f0e0e'; x.fillRect(c.x - 1, c.y - 1, c.w + 2, c.h + 2); x.fillStyle = '#383432'; x.fillRect(c.x, c.y, c.w, c.h / 2 - 1); x.fillStyle = '#2c2927'; x.fillRect(c.x, c.y + c.h / 2, c.w, c.h / 2); x.font = `${Math.round(c.h * 1.12)}px "Jersey 25"`; x.textAlign = 'center'; x.fillStyle = c.col; x.fillText(c.ch, c.x + c.w / 2, c.y + c.h * .86); x.textAlign = 'left'; x.fillStyle = 'rgba(8,6,6,.85)'; x.fillRect(c.x, c.y + c.h / 2 - 1, c.w, 2); if (half) { x.fillStyle = 'rgba(255,240,210,.28)'; x.fillRect(c.x, c.y + c.h * .3, c.w, c.h * .22); } };
  cells.forEach(c => draw(c)); let busy = 0, clack = 0;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 4.28), face); mesh.userData.ol = [240, 1];
  return { mesh, busy: () => busy > 0,
    set(v, now = false) { for (const [id, s] of Object.entries(v)) { const r = rows[id], str = String(s).slice(0, r.length)[id === 'day' ? 'padEnd' : 'padStart'](r.length, ' '); r.forEach((c, i) => { if (id === 'chg') { const col = str.includes('-') ? '#ff8a7a' : '#7dffb4'; if (col !== c.col) { c.col = col; draw(c); map.needsUpdate = true; } } if (c.to !== str[i] || now) { c.to = str[i]; c.left = now ? 0 : 4 + (i * 5 + r.length * 3) % 9; c.wait = 0; if (now) { c.ch = c.to; draw(c); map.needsUpdate = true; } } }); } },
    update(dt, sfx) { busy = 0; let any = false; for (const c of cells) if (c.ch !== c.to || c.left > 0) { busy++; c.wait -= dt; if (c.wait > 0) continue; c.wait = .055; c.left--; c.ch = c.left <= 0 ? c.to : FLIP[Math.floor(Math.random() * FLIP.length)]; draw(c, c.left > 0); any = true; } if (any) { map.needsUpdate = true; clack -= dt; if (clack <= 0) { sfx('tick', { vol: .22, pitch: .7 + Math.random() * .5 }); clack = .05; } } },
  };
}

// ---------- the pit in Chicago
function hall87() {
  reseed(87); const g = new THREE.Group(), R8 = Math.PI / 8, plank = mat('#fff', { map: T.planks(['#b98a56', '#c4965f', '#ad7f4e'], '#8a6038') }), steps = ['#9a6a3e', '#b07c4a', '#a37144', '#bb8852'];
  g.add(plane(44, 34, plank, 0, 0, -4, [-Math.PI / 2, 0, 0]));
  // eight-sided steps going up all round: the far half of the pit, seen from the near side
  [[7.6, 1.3], [6.4, .9], [5.3, .5], [4.2, .1]].forEach(([r], i) => { const h = 1.3 - i * .4, ring = new THREE.RingGeometry((r - 1.25) * 1.0, r, 8, 1, R8 + Math.PI, Math.PI * 2); const top = new THREE.Mesh(ring, mat(steps[i])); top.rotation.x = -Math.PI / 2; top.position.set(CX, h, CZ); top.scale.set(1.18, .92, 1); top.receiveShadow = true; const wall = new THREE.Mesh(new THREE.CylinderGeometry(r - 1.25, r - 1.25, .4, 8, 1, true, R8), mat(i % 2 ? '#7a4e2c' : '#84562f', { side: 2 })); wall.position.set(CX, h - .2, CZ); wall.scale.set(1.18, 1, .92); const lip = torus(r - 1.25, .035, '#ffcf4a', CX, h + .01, CZ, [Math.PI / 2, 0, R8], 8); lip.scale.set(1.18, .92, 1); g.add(top, wall, lip); });
  { const rail = (h0, h1, c, k = 1) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(7.6 * k, 7.6 * k, h1 - h0, 8, 1, true, R8), mat(c, { side: 2 })); m.position.set(CX, (h0 + h1) / 2, CZ); m.scale.set(1.18, 1, .92); m.castShadow = m.receiveShadow = true; return m; }; g.add(rail(0, 1.3, '#7d5230'), rail(0, .22, '#4e3220', 1.006), rail(.95, 1.03, '#e0a83a', 1.006)); }
  // the wall, tall windows with the sun in them, pillars, the long desk of phones under the board
  g.add(plane(44, 13, mat('#fff', { map: T.brick('#d9b27c', '#cfa670', '#b98f5c') }), 0, 6.4, -11.2));
  const pane = fitted(tex(48, 96, (x, w, h) => { const s = x.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#fff3d0'); s.addColorStop(.7, '#ffe3a4'); s.addColorStop(1, '#ffc97a'); x.fillStyle = s; x.fillRect(0, 0, w, h); x.fillStyle = '#e8bd86'; for (const [a, b, c] of [[0, 60, 10], [9, 44, 9], [20, 52, 12], [31, 36, 8], [39, 58, 9]]) x.fillRect(a, b, c, h - b); x.fillStyle = '#8a6038'; for (const a of [0, 15, 31, 46]) x.fillRect(a, 0, 2, h); for (const b of [0, 24, 48, 72, 94]) x.fillRect(0, b, w, 2); }), 1.25);
  for (const x of [-10.2, -7.1, 10.6]) g.add(plane(2.3, 5.6, pane, x, 5.8, -11.1), OL(group(box(2.6, .2, .3, '#8a6038', x, 2.95, -11), box(2.6, .2, .3, '#8a6038', x, 8.65, -11)), true));
  for (const x of [-11.9, -8.65, -5.4]) g.add(OL(group(box(.55, 11, .5, '#c89a62', x, 5.4, -10.9), box(.75, .3, .7, '#e8c58c', x, 8.9, -10.85)), true));
  const boothRow = group(box(15, .16, .9, '#7a4e2c', 3.2, 2.62, -10.4), box(15, 1.2, .2, '#94643a', 3.2, 2.0, -10.05)); for (let i = 0; i < 9; i++) { const x = -3.4 + i * 1.65; boothRow.add(box(.08, 1.1, .8, '#7a4e2c', x - .7, 3.1, -10.5), box(.34, .12, .28, ['#d8324a', '#1a1626', '#ffcf4a'][i % 3], x, 2.77, -10.2), limb([x - .17, 2.88, -10.2], [x + .17, 2.88, -10.2], .05, .05, '#1a1626', 5)); if (i % 2) boothRow.add(box(.5, .4, .36, '#d8cdb4', x + .32, 2.93, -10.6), box(.4, .3, .02, mat('#6dffb0', { glow: .9 }), x + .32, 2.93, -10.4)); } g.add(OL(boothRow, true));
  // the frame the board hangs in
  g.add(OL(group(box(14.3, 5.0, .4, '#5a3a22', BX, BY, -10.2), box(14.6, .22, .6, '#ffcf4a', BX, BY + 2.5, -10.1), box(14.6, .22, .6, '#ffcf4a', BX, BY - 2.5, -10.1), ...[-5, 0, 5].map(x => limb([BX + x, BY + 2.5, -10.2], [BX + x, 14, -10.2], .07, .07, '#4a3a2e', 5))), true));
  // where she stands: the near step, a brass rail, a desk with her things
  g.add(OL(group(box(5.2, 1.08, 3.0, '#a37144', -3.5, .54, 3.5), box(5.3, .08, .1, '#ffcf4a', -3.5, 1.08, 2.0)), true));
  g.add(at(OL(group(box(1.1, .1, .7, '#7a4e2c', -3.55, 1.52, 2.55), box(.1, .8, .5, '#5a3a22', -3.9, 1.1, 2.55), cyl(.08, .07, .17, 8, '#fffaf0', -3.35, 1.65, 2.7), box(.3, .03, .22, '#ffe28a', -3.75, 1.59, 2.7, [0, .3, 0]), limb([-3.6, 1.6, 2.5], [-3.4, 1.62, 2.4], .02, .02, '#d8324a', 4)), true), 0, .34, 0));
  g.add(OL(group(limb([1.2, 1.32, 5.2], [8, 1.32, 4.6], .05, .05, '#ffcf4a', 6), limb([2.6, 0, 5.1], [2.6, 1.32, 5.1], .045, .045, '#d89a2a', 6), limb([4.6, 0, 4.9], [4.6, 1.32, 4.9], .045, .045, '#d89a2a', 6)), true));
  return bake(g);
}
const BX = 3.35, BY = 6.95;
const litter = n => { reseed(90 + n); const g = new THREE.Group(); for (let i = 0; i < 70; i++) { const a = rr(0, 6.3), r = rr(.2, 3.4); const m = plane(rr(.12, .24), rr(.18, .3), mat(pick(['#fffaf0', '#ffe9b0', '#f6c6bc', '#cfe0ea'])), CX + Math.cos(a) * r * 1.1, .12 + n * .012 + i * .0006, CZ + .4 + Math.sin(a) * r, [-Math.PI / 2, 0, rr(0, 6)]); m.castShadow = false; g.add(m); } for (let i = 0; i < 26; i++) { const m = plane(.2, .26, mat(pick(['#fffaf0', '#ffe9b0', '#f6c6bc'])), rr(-5.6, 8), .02 + (i % 2 ? 1.08 : 0) * (i % 3 ? 0 : 1), rr(1.4, 4.4), [-Math.PI / 2, 0, rr(0, 6)]); m.castShadow = false; g.add(m); } OL(g, true); return bake(g); };

/**
 * Nana Vega's old trading jacket on a hook, with a photograph and a small brass lamp: the way into this room. About 1.2 wide and 2.4 high,
 * back to the wall at z = 0, facing +z. For the hall: const j = vegaJacket(); at(j.root, x, 0, z, turn); call j.update(t) for the sway.
 */
export function vegaJacket() {
  const root = new THREE.Group(), wall = group(box(1.25, .16, .1, '#5a3322', 0, 2.12, .05), ...[-.45, 0, .45].map(x => limb([x, 2.12, .1], [x, 2.16, .27], .025, .025, '#ffcf4a', 5)), ...[-.45, .45].map(x => ball(.035, '#ffcf4a', x, 2.17, .28, 1, 6, 5)), box(.44, .54, .05, '#8a5a34', .62, 1.5, .04, [0, 0, .05]));
  const photo = plane(.36, .46, fitted(tex(24, 30, x => { x.fillStyle = '#ffe3a4'; x.fillRect(0, 0, 24, 30); x.fillStyle = '#c89a62'; x.fillRect(0, 20, 24, 10); for (let i = 0; i < 14; i++) { x.fillStyle = LOUD[i % 10]; x.fillRect(i * 5 % 22, 14 + i * 7 % 10, 3, 5); } x.fillStyle = '#22201f'; x.fillRect(4, 3, 16, 7); x.fillStyle = '#d8327e'; x.fillRect(9, 17, 6, 9); x.fillStyle = '#3a1c1a'; x.fillRect(9, 11, 6, 6); x.fillStyle = '#f0c3a0'; x.fillRect(10, 13, 4, 4); }), .5), .62, 1.5, .07, [0, 0, .05]);
  const coat = new THREE.Group(), art = torso(jacketArt), body = new THREE.Mesh(new THREE.CylinderGeometry(.27, .36, .92, 10), art); body.scale.z = .42; body.position.y = -.58; body.castShadow = true; const plainCoat = group(ball(.26, '#d8327e', 0, -.14, 0, [1.15, .34, .5], 9, 5), torus(.09, .022, '#8a1a52', 0, -.03, .02, [.3, 0, 0], 9), ...[1, -1].flatMap(s => [limb([s * .27, -.16, 0], [s * .4, -.86, .05], .1, .085, '#d8327e', 7), limb([s * .39, -.8, .05], [s * .405, -.9, .055], .095, .095, '#ffcf4a', 7)])); OL(group(body, plainCoat), true); bake(plainCoat); coat.add(body, plainCoat); coat.position.set(-.05, 2.14, .25); body.userData.keep = true;
  OL(wall, true); OL(photo); root.add(bake(wall), photo, coat); return { root, coat, update(t) { coat.rotation.z = Math.sin(t * .8) * .025; coat.rotation.y = Math.sin(t * .5) * .06; } };
}

/** The same jacket on a brass coat stand, for the middle of a floor: about 1 wide and 2.1 high, looking along +z. update(t) sways it. */
export function vegaStand() {
  const j = vegaJacket(), root = new THREE.Group(), pole = OL(group(cyl(.3, .36, .07, 10, '#7a4e2c', 0, .04, 0), cyl(.035, .045, 2.0, 7, '#c89a3a', 0, 1.05, 0), ball(.07, '#ffcf4a', 0, 2.1, 0, 1, 7, 5), limb([-.34, 1.93, 0], [.34, 1.93, 0], .025, .025, '#ffcf4a', 5), ...[-.36, .36].map(x => ball(.04, '#ffcf4a', x, 1.96, 0, 1, 6, 5))), true); bake(pole); j.root.remove(j.coat); j.coat.position.set(0, 1.93, .1); root.add(pole, j.coat); j.root.traverse(o => { o.geometry?.dispose(); if (o.material && !o.material.userData.shared) { o.material.map?.dispose(); o.material.dispose(); } }); return { root, update: j.update };
}
const HOOKS = [['OCTOBER 1987', 'BLACK MONDAY', 'In a storm.', 'That jacket? Mind the sleeve: mustard, October 1987. I stood in another pit then, in Chicago.', '#d8327e'], ['AUTUMN 1998', 'THE TOWER', 'On credit.', "My cardigan, and the pager. 1998, this very room. The autumn everybody had borrowed too much.", '#2f8f86'], ['6 MAY 2010', 'THE SHAFT', 'Quote or go?', "My gilet, with the key card. 2010: they filled this hall with machines, and one afternoon the floor fell out of the price.", '#ff7a3a'], ['20 APRIL 2020', 'UNDER ZERO', 'No tank.', "My oilskin. April 2020: I had bought oil, because it was so cheap. Then it got cheaper than nothing.", '#d8a02a'], ['JANUARY 2021', 'THE BALLOON', 'Let go?', "My dressing gown. January 2021: I ran this place from my kitchen, and one share went mad.", '#e0488a']], DAY_IDS = ['monday87', 'autumn98', 'may10', 'april20', 'january21'], BESTS = ['best', 'best98', 'best10', 'best20', 'best21'], PARTS = ['', 'part98', 'part10', 'part20', 'part21'], GOES = ['goes', 'goes98', 'goes10', 'goes20', 'goes21'];
const IDLE = ['That jacket? Mind the sleeve: mustard, October 1987. I stood in another pit then, in Chicago.', 'Come and stand in my shoes for two days. The prices are real, and so is the news. The customers I made up.'];

export function createCrash(ctx, args = {}) {
  if (args.day === 'autumn98') return createCrash98(ctx, args); // the other things on the hook have their own files
  if (args.day === 'may10') return createCrash10(ctx, args);
  if (args.day === 'april20') return createCrash20(ctx, args);
  if (args.day === 'january21') return createCrash21(ctx, args);
  const { sfx, save, audio } = ctx, hot = [], day = DAYS[args.day] || DAYS.monday87, scene = new THREE.Scene(), camera = cam(38, [0, 2.35, 8.2], [0, 2.9, -3]);
  const mine = () => save.data.rooms.crash || {}, keep = change => save.put({ rooms: { ...save.data.rooms, crash: { ...mine(), ...change } } });
  const say1 = a => a[Math.floor(Math.random() * a.length)];

  // ---------- then: Chicago
  const past = new THREE.Group(), board = flapBoard(), people = crowd(), young = youngVega(), snow = [0, 1].map(k => { reseed(5 + k); const s = specks(110, [-7, 9, 0, 8, -9, 4], ['#fffaf0', '#ffe9b0', '#f6c6bc', '#cfe0ea'], .1, .95); s.position.y = k * 8; return s; }), mess = [0, 1, 2].map(litter);
  board.mesh.position.set(BX, BY, -9.96); young.root.position.set(-2.12, 1.08, 3.1); young.root.rotation.y = .42; young.watch = V(BX, BY, -9);
  const rays = [[-10.2, -5.2], [-7.1, -1.4]].map(([a, b]) => { const r = beam([a, 8.2, -10.8], [b, 0, -2.4], .9, 2.0, '#ffe0a0', .15); return r; });
  // two pairs of raised hands right in front of us
  const near = [[1.62, 5.0, '#1fa8a0', '#8a5636'], [.95, 5.5, '#e8a01e', '#f0c3a0']].map(([x, z, c, s], i) => { const a = bake(OL(group(limb([0, -.6, 0], [0, .5, 0], .13, .1, c, 7), cyl(.105, .105, .07, 7, '#fffaf0', 0, .5, 0), box(.2, .22, .08, s, 0, .67, 0), ...[-.075, -.025, .025, .075].map((f, k) => limb([f, .76, 0], [f * 1.5, .98 - Math.abs(k - 1.5) * .03, 0], .026, .022, s, 5)), limb([-.09, .62, .02], [-.19, .74, .04], .03, .024, s, 5), ...(i ? [box(.3, .38, .015, '#fffaf0', .03, .98, .05)] : [])), true)); a.position.set(x, 1.0, z); return a; });
  past.add(hall87(), board.mesh, people.g, young.root, ...snow, ...mess, ...rays, ...near, pool(CX, .16, CZ, 3.6, '#ffdc9a', .22));
  // ---------- now: the hall at 2am
  const now2 = new THREE.Group(), nana = make('vega', { pose: 'hips' }), you = make(ctx.hero, { pose: 'idle' }), jacket = vegaJacket(), cardigan = vegaCardigan(), gown = dressingGown(), gilet = fleeceGilet(), oilskin = yellowOilskin(); now2.position.x = 60; nana.root.position.set(-1.05, 0, .55); nana.root.rotation.y = .35; you.root.position.set(-2.1, 0, .9); you.root.rotation.y = .75; you.watch = nana; at(jacket.root, -.02, -.35, -1.18, 0, 1.15);
  reseed(12); const wall = bake(group(plane(14, 6, mat('#fff', { map: T.brick('#4a2f52', '#53365c', '#2c1c38') }), 0, 3, -1.2), plane(14, 8, mat('#fff', { map: T.planks(['#4a3440', '#523a44', '#43303c'], '#241822') }), 0, 0, 2, [-Math.PI / 2, 0, 0]), at(P.crate('#7a5030', .7), 2.95, 0, -.5, .2), OL(group(box(.1, 6, .1, '#3a2850', 3.0, 3, -1.1), box(1.3, .9, .05, '#2a2044', 3.2, 2.2, -1.13), box(1.1, .7, .02, '#1a2350', 3.2, 2.2, -1.1), ...Array.from({ length: 22 }, (_, i) => box(.045, .045, .01, mat(['#ffd98a', '#8fb0ff', '#ff8ac0'][i % 3], { glow: 1.4 }), 2.72 + (i * 37 % 20) * .05, 1.9 + (i * 53 % 11) * .05, -1.085)), limb([-4, 3.4, -1.05], [5, 3.2, -1.05], .04, .04, '#1c1426', 5)), true), OL(P.lamp('#c8783a', 3.25, 5), true)));
  wall.children.at(-1); at(cardigan.root, .72, -.35, -1.18, 0, 1.06); at(gilet.root, 1.44, -.35, -1.18, 0, 1.06); at(oilskin.root, 2.16, -.35, -1.18, 0, 1.06); at(gown.root, 2.88, -.35, -1.18, 0, 1.06); now2.add(wall, nana.root, you.root, jacket.root, cardigan.root, gilet.root, oilskin.root, gown.root, pool(.4, .02, .1, 1.8, '#ffb870', .3), beam([.5, 3.1, .1], [.5, 0, -.2], .4, 1.7, '#ffcf8a', .15), specks(30, [-2, 2.5, .3, 3, -1, 1.5], ['#ffe2a8'], .02, .6));
  // light: one sun for then, one lamp for now, never both
  const sky = new THREE.HemisphereLight('#ffeccb', '#a87446', 1.5), sun = new THREE.DirectionalLight('#ffd894', 3.2); sun.position.set(-11, 9, 3.5); sun.target.position.set(1, 0, -4); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -9, near: .5, far: 50 }); sun.shadow.mapSize.setScalar(1024); sun.shadow.bias = -.002; sun.shadow.normalBias = .04;
  const lamp = point('#ffc88a', 17, 60.0, 2.7, 2.0, 8), cold = point('#5a7aff', 9, 63, 2.6, .6, 6), rim = point('#ff4f9a', 7, 57.2, 2.2, -.4, 6), warm = point('#ffb060', 10, -3.6, 3.0, 5.2, 7);
  scene.add(past, now2, sky, sun, sun.target, lamp, cold, rim, warm); scene.fog = new THREE.Fog('#efcf98', 13, 34); scene.userData.bg = new THREE.Color('#efcf98');
  // then: k 0 is a bright morning, 1 is the end of the day. many: how full the pit is. mood: how loud
  const LOOK = { rule: [0, 1, .5], gap1: [0, 1, .95], q1: [.05, 1, 1], q2: [.12, .96, .9], q3: [.25, .9, .75], gap2: [.45, .8, 1], q4: [.62, .66, .7], night: [.92, .34, .15], q5: [.05, .82, 1], q6: [.3, .62, .9], halt: [.55, .2, 0], q7: [.5, .42, .55], end: [.85, .1, 0] };
  const sunny = new THREE.Color('#ffd894'), low = new THREE.Color('#ff8f4a'), hazeA = new THREE.Color('#efcf98'), hazeB = new THREE.Color('#5c4650'), skyA = new THREE.Color('#cfdcff'), skyB = new THREE.Color('#8f86b0');
  let slam = 0, heard = -1, era = 'now', dim = 0, many = 1, mood = .5, look = LOOK.rule, flash = 0, turning = null;
  const grade = { exposure: 1, tint: '#ffffff', lift: '#000000', vignette: .3, sat: 1.05, bloom: .7, flash: 0, contrast: 1.04 };
  function setEra(e) { era = e; past.visible = e === 'then'; now2.visible = e === 'now'; for (const l of [lamp, cold, rim]) l.visible = e === 'now'; sun.visible = warm.visible = e === 'then'; if (e === 'now') { sky.color.set('#6a6ac0'); sky.groundColor.set('#4a2a3a'); sky.intensity = .7; scene.fog.color.set('#150d26'); scene.userData.bg.set('#150d26'); Object.assign(grade, { tint: '#ffffff', lift: '#000000', exposure: 1.05, sat: 1.08, vignette: .4 }); camera.position.set(60 - .1, 1.75, 6.3); camera.lookAt(60 - .1, 1.45, 0); camera.fov = 34; } else { sky.groundColor.set('#a87446'); Object.assign(grade, { tint: '#fffaf0', lift: '#100a08', sat: .97, vignette: .34, contrast: 1.1 }); camera.fov = 38; } camera.updateProjectionMatrix(); }
  /** Go to the other time in a flash of old film. */
  const cross = (e, then) => { turning = { e, then, t: 0 }; sfx('whoosh', { vol: .6 }); };

  // ---------- the way through
  let hookN = args.day ? 0 : 1, seed = ctx.seed >>> 0, go = null, steps = [], n = -1, step = null, mode = 'open', line = '', shown = 0, now = 0, typed = '', pickN = 0, q = null, out = null, left = 0, secs = 0, back = 0, looked = new Set(), hits = [], page = 0, menuN = 0, list = [], tellN = 0, firstTry = [], tried = new Set(), result = null, reading = -1, strip = null, busyFor = 0, acc = 0, started = false, held = 0, gapOk = false;
  const say = s => { line = s; shown = 0; }, typing = () => shown < line.length, react = (p, f, s = 1.6) => { young.pose(p); young.face(f, s); };
  const tickNow = () => day.ticks[go.i];
  function showTick(quick) {
    const t = tickNow(), was = go.i ? K.lastPrice(day, go.i - 1) : t.fut, fri = t.id === 'FRI'; const f = v => (v === null || v === undefined ? '----' : v.toFixed(2));
    board.set({ day: t.day, clock: t.clock, fut: t.fut === null ? 'SHUT' : fri ? '282' : f(t.fut), chg: t.fut === null || go.i === 0 ? '' : `${t.fut >= was ? '+' : ''}${(t.fut - was).toFixed(1)}`, index: f(t.index), shut: t.shut === null ? '--' : String(t.shut) }, quick);
  }
  /** Where you are, kept at every new time on the board: leave when you like and carry on from there. */
  const keepPart = beat => keep({ part: { day: day.id, seed, goes: mine().goes || 0, beat, ...go.keep() } });
  const canGoOn = () => { const a = mine().part; return a && a.day === day.id && a.goes === (mine().goes || 0) && Array.isArray(a.marks) && Array.isArray(a.trades) && day.beats.some(b => b.id === a.beat) ? a : null; };
  function begin(from = null) {
    const goes = mine().goes || 0; seed = from ? from.seed : ctx.seed >>> 0; go = K.createGo({ id: day.id, seed, goes, from }); acc = go.account; hits = []; steps = []; result = null;
    for (const b of go.beats) {
      steps.push({ k: 'turn', b }, ...(goes && ['q1', 'q2', 'rule'].includes(b.id) ? b.say.slice(0, 1) : b.say).map(s => ({ k: 'talk', s, b })));
      if (b.kind === 'rule') K.ruleSums(day, !goes).forEach((s, i) => steps.push({ k: 'sum', s, b, i, kind: 'rule' })), K.loopFor(!goes).forEach(l => steps.push({ k: 'pick', b, i: l.i, ask: l.q, picks: K.shuffle(l.picks, seed + l.i), why: l.why, kind: 'loop' }));
      if (b.kind === 'gap') steps.push(...(goes || !b.real ? [{ k: 'sum', s: K.gapSum(day, b.at), b, kind: 'gap' }] : []), { k: 'gap', b, picks: K.shuffle(b.picks, seed + b.id.length + b.at.charCodeAt(2)) });
      if (b.id === 'q1' && !goes) steps.push({ k: 'show', b }); if (b.kind === 'quote' || b.kind === 'night') steps.push({ k: b.kind, b });
      if (b.kind === 'halt') steps.push({ k: 'halt', b });
      if (b.after) steps.push({ k: b.kind === 'night' && !goes ? 'pause' : 'after', b });
    }
    steps.push({ k: 'bye' }); n = from ? steps.findIndex(s => s.k === 'turn' && s.b.id === from.beat) - 1 : -1; if (from) { hits = []; look = LOOK[from.beat]; } cross('then', () => { mode = 'play'; if (!from) look = LOOK.rule; dim = from ? look[0] : 0; many = 1; next(); });
  }
  function next() {
    n++; step = steps[n]; if (step.k === 'quote' && go.pad && !step.told) { step.told = true; const v = go.view(); steps.splice(n, 0, { k: 'talk', b: step.b, s: `Give me that pad. ${cash(v.account)} / (${cash(v.margin)} + ${num(v.move)} x $500) is ${K.safeSize(v.account, v.margin, v.move)}, the very most.${v.pos ? ` You hold ${Math.abs(v.pos)}.` : ''} Never go right to the edge. I'll let you offer ${go.capped()} this time, no more.` }); step = steps[n]; } out = null; typed = ''; pickN = 0; q = null; strip = null; const b = step.b;
    if (step.k === 'turn') { if (b.id !== 'rule') keepPart(b.id); const i = go.i; const ev = b.id === 'rule' ? [] : go.runTo(b.at), gone = ev.find(e => e.kind === 'closed'), loan = ev.find(e => e.kind === 'loan'), less = ev.find(e => e.kind === 'cut'); if (less) steps.splice(n + 1, 0, { k: 'talk', b, s: `At ${less.tick.clock} ${hold(less.from).toLowerCase()} was too many for your account. So I handed some back, and ${less.to ? `kept you ${hold(less.to).toLowerCase()}` : 'you hold none'}: the most that was still safe.` }); if (gone || loan) { steps.splice(n + 1, 0, { k: 'talk', b, s: gone ? `At ${gone.tick.clock} your ${Math.abs(gone.pos)} ${Math.abs(gone.pos) === 1 ? 'contract' : 'contracts'} needed ${cash(gone.need)} and you had ${cash(gone.left)}, so the clerk closed you out. Hand some back sooner. ${loan ? `I borrowed ${cash(loan.add)} so you can go on.` : ''}`.trim() : `Your account was too small to hold even one contract. I borrowed ${cash(loan.add)} so you can go on.` }); if (gone) sfx('ko', { vol: .6 }); } look = LOOK[b.id]; showTick(); strip = { text: b.news, src: b.src }; busyFor = 1.2; line = ''; young.face({ rule: 'idle', gap1: 'surprise', q1: 'focus', q2: 'idle', q3: 'focus', gap2: 'cross', q4: 'worry', night: 'tired', q5: 'idle', q6: 'worry', halt: 'tired', q7: 'tired' }[b.id]); sfx(b.id === 'halt' ? 'bell' : i ? 'crowdUp' : 'bell', { vol: .35 }); young.pose('idle'); you.pose('idle'); if (b.id === 'q5' || b.id === 'gap1') sfx('bell', { vol: .6 }); }
    else if (step.k === 'talk') { strip = { text: b.news, src: b.src }; say(step.s); young.pose(b.id === 'halt' || b.id === 'night' ? 'fold' : ['hips', 'point', 'hips'][n % 3]); }
    else if (step.k === 'after') { strip = { text: b.after, src: b.afterSrc }; young.pose('fold'); say({ q3: "Nineteen points in half an hour. The remark was only part of it.", night: 'I slept in my shoes that night. Do not recommend it.' }[b.id] || ''); }
    else if (step.k === 'halt') { const v = go.view(); step.s = K.haltSum(v.account, v.margin, v.move); step.kind = 'halt'; }
    else if (step.k === 'gap') { looked = new Set(); if (steps[n - 1].kind !== 'gap') gapOk = null; }
    else if (step.k === 'flip') { busyFor = 1.5; step.t = 0; step.hit = false; react('hips', 'worry', 4); sfx('whoosh', { vol: .6 }); }
    else if (step.k === 'show') { step.t = 0; react('point', 'smile', 3); sfx('paper'); }
    else if (step.k === 'quote') { q = K.fit(go.view().board, go.view().move, K.fresh(go.view().board, !go.marks.some(m => m.kind === 'quote')), go.pad ? go.capped() : undefined); secs = go.rung.clock; react('type', 'focus', 2); sfx('phone', { vol: .25 }); }
    else if (step.k === 'pause') { strip = { text: b.after, src: b.afterSrc }; line = ''; keepPart('q5'); ctx.record({ xp: K.MONDAY, say: 'Crash Room: you lived through Monday' }); react('hips', 'smile', 3); }
    else if (step.k === 'night') { q = { n: go.pos }; react('fold', 'worry', 3); }
    else if (step.k === 'bye') { look = LOOK.end; const goes = mine().goes || 0; result = go.end(); go.runTo('T1600'); showTick(); strip = null; say(day.ending[0]); const won = K.pay(result); if (!goes) won.xp -= K.MONDAY; ctx.record({ ...won, say: `Crash Room: ${Math.round(result.craft * 100)}% craft` }); keep({ part: null, goes: goes + 1, best: Math.max(mine().best || 0, Math.round(result.craft * 100)), last: { craft: result.craft, profit: result.profit } }); react('wave', 'smile', 3); }
  }
  const miss = (skill, ask, yours, right, why) => ctx.miss?.({ skill, q: ask, yours: String(yours), right: String(right), why }); // whole sentences, never cut here: goals.js has room for 170, 70, 70 and 210 letters
  const told = (ok, why, more = {}) => { out = { ok, why, t: 0, ...more }; if (ok) { sfx('combo', { vol: .7 }); react('fist', 'happy'); } else { sfx('stamp', { vol: .5 }); react('shrug', 'idle'); } };
  function answer() {
    const b = step.b;
    if (step.k === 'sum' || step.k === 'halt') { const v = parseFloat(typed); if (!Number.isFinite(v)) return sfx('back'); const s = step.s, ok = K.right(s, v), exact = s.id === 'lots' ? '57' : num(s.answer); told(ok, s.why, { given: v }); if (!ok) miss('stats', s.film || s.q, v, exact, s.why); if (step.kind === 'rule') hits.push(ok); if (step.kind === 'gap') gapOk = ok; if (step.k === 'halt') go.halt(b, ok); }
    else if (step.k === 'pick') { const p = step.picks[pickN]; told(!!p.ok, p.ok ? step.why : p.why); hits.push(!!p.ok); if (!p.ok) miss('market', K.LOOP[step.i].film, p.text, step.picks.find(a => a.ok).text, p.why); if (step.i === 1) go.rule(b, hits); }
    else if (step.k === 'gap') { const p = step.picks[pickN], r = step.picks.find(a => a.ok); told(!!p.ok, p.ok ? b.why : `${p.why} ${b.why}`); go.gap(b, gapOk, !!p.ok); if (!p.ok) miss('stats', `October 1987. The index says ${tickNow().index}, the futures ${tickNow().fut}. ${tickNow().shut} of the 500 shares are not trading yet. Is the gap free money?`, p.text, b.real ? 'Real, but too late to sell' : 'No. The index is old', p.why); }
    else if (step.k === 'quote') { const i = go.trades.length, r = go.quote(b, q); showTick(); out = { ...r, t: 0, traded: go.trades.length > i, quoted: { ...q } }; back = 0; if (r.tooBig && !r.events.some(e => e.kind === 'closed')) steps.splice(n + 1, 0, { k: 'flip', b, r, again: go.big > 1 }); busyFor = .9; const fine = r.score >= .75, sore = r.change < -20000; sfx(r.events.some(e => e.kind === 'closed') ? 'ko' : r.change < 0 ? 'crowdOoh' : 'coin', { vol: .6 }); react(sore ? 'hips' : fine ? 'fist' : 'shrug', r.events.some(e => e.kind === 'closed') ? 'shock' : sore ? 'wince' : fine ? 'happy' : 'worry', 2.4); if (r.score < .7) { const w = ['size', 'width', 'lean'].sort((a, c) => r[a] - r[c])[0]; miss('market', K.priceAsked(r.view), `${num(q.bid)} at ${num(q.ask)}, ${q.lots}`, `${num(r.best.bid)} at ${num(r.best.ask)}, ${r.best.lots}`, r.why[w]); } }
    else if (step.k === 'night') { const r = go.night(b, q.n); showTick(); look = LOOK.q5; out = { ...r, t: 0, night: true }; busyFor = .9; sfx('bell', { vol: .5 }); if (r.score < 1) miss('market', `You have ${cash(acc)}. The deposit is $10,000 a contract, and last night the price moved 20.5 points. How many contracts can you safely carry home?`, r.carried, `${r.safe} or fewer`, `Each needs $10,000 plus 20.5 x $500 = $20,250 behind it. More than ${r.safe} and one bad night ends you.`); }
  }
  function confirm() {
    if (turning || mode === 'fade') return; if (busyFor > .35 && step?.k !== 'turn') return;
    if (mode === 'hook') { sfx('confirm'); if (hookN) return ctx.go('crash', { day: DAY_IDS[hookN] }); if (mine().goes || canGoOn()) { mode = 'menu'; menuN = 0; line = ''; say(say1(['It still smells of mustard and panic. Go on.', 'Still hanging there. So am I.', 'Try it on. It is heavier than it looks.'])); } else { mode = 'open'; n = 1; say(IDLE[1]); nana.pose('point'); } return; }
    if (mode === 'open') { if (typing()) { shown = line.length; return; } if (++n < IDLE.length) { say(IDLE[n]); nana.pose(n === 1 ? 'point' : 'hips'); return sfx('move'); } sfx('confirm'); return begin(); }
    if (mode === 'home') { if (typing()) { shown = line.length; return; } sfx('paper'); mode = 'after'; page = 0; return; }
    if (mode === 'menu') { sfx('confirm'); return menuItems()[menuN][2](); }
    if (mode === 'after') { sfx('paper'); if (!result) { mode = 'menu'; return; } if (page < 2) { page++; return; } return tellStart(); }
    if (mode === 'tell') { if (out) { if (!out.ok) { out = null; return; } tellN++; if (tellN < day.tell.length) return tellNext(); keep({ answer: K.answer(day), told: firstTry.filter(Boolean).length }); ctx.record(K.payTell(firstTry.filter(Boolean).length)); sfx('levelup'); mode = 'answer'; out = null; reading = -1; return; } return tellPick(); }
    if (mode === 'answer') { if (reading < 0) { reading = 0; sfx('confirm'); } else reading = -1; return; }
    if (typing()) { shown = line.length; return; }
    if (step.k === 'turn') { if (board.busy() && busyFor > 0) return; return next(); }
    if (step.k === 'talk' || step.k === 'after' || step.k === 'pause' || step.k === 'flip') return sfx('move'), next();
    if (step.k === 'show') { if (step.t < 5) { step.t = 5; return; } sfx('move'); return next(); }
    if (step.k === 'bye') { return cross('now', () => { mode = 'home'; say(day.ending[1]); nana.pose('hips'); }); }
    if (out) { if (step.k === 'quote' && back) { go.handBack(back); sfx('paper'); } back = 0; sfx('move'); return next(); }
    answer();
  }
  function tellStart() { mode = 'tell'; tellN = 0; firstTry = []; tellNext(); }
  function tellNext() { out = null; tried = new Set(); pickN = 0; list = K.shuffle(day.tell[tellN].cards, ctx.seed + 31 * tellN + (mine().goes || 0)); }
  function tellPick() { const c = list[pickN], t = day.tell[tellN]; if (tried.has(pickN)) return sfx('back'); if (!tried.size) firstTry[tellN] = !!c.ok; out = { ok: !!c.ok, why: c.ok ? t.say : c.why, t: 0 }; if (c.ok) { sfx('combo', { pitch: 1 + tellN * .08 }); nana.pose('fist'); nana.face('happy', 1.5); } else { tried.add(pickN); sfx('stamp', { vol: .5 }); nana.pose('shrug'); miss('stats', `Black Monday, October 1987: ${t.ask.toLowerCase()}`, c.text, list.find(a => a.ok).text, c.why); } }

  // ---------- keys
  function nudge(what, d, repeat) {
    if (step?.k !== 'quote' || out || !q) return false; held = repeat ? held + 1 : 0; const by = d * (held > 8 ? 1 : .5), v = go.view(), o = { ...q }; if (what === 'bid' || what === 'both') o.bid += by; if (what === 'ask' || what === 'both') o.ask += by; if (what === 'lots') o.lots += d; const most = go.pad ? go.capped() : undefined; if (go.pad && what === 'lots' && o.lots > most) sfx('back', { vol: .5 }); const f = K.fit(v.board, v.move, o, most); if (what === 'both' && (f.ask - f.bid !== q.ask - q.bid)) return true; if (what === 'bid' && o.bid >= q.ask || what === 'ask' && o.ask <= q.bid) return true; q = f; sfx('tick', { vol: .35, pitch: what === 'lots' ? .8 : 1.1 }); return true; }
  const QUOTE = { KeyW: ['bid', 1], KeyS: ['bid', -1], ArrowUp: ['ask', 1], ArrowDown: ['ask', -1], ArrowLeft: ['both', -1], ArrowRight: ['both', 1], KeyA: ['lots', -1], KeyD: ['lots', 1] }, UPDOWN = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }, SIDE = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
  const choose = (d, len) => { pickN = (pickN + d + len) % len; sfx('move'); return true; }, giveBack = d => { const m = Math.abs(go.pos); if (!m) return false; back = clamp(back + d, 0, m); sfx('tick', { vol: .4 }); return true; }, carry = d => { q.n = clamp(q.n + d, -10, 10); sfx('tick', { vol: .4 }); return true; }, peek = i => { if (!looked.has(i)) { looked.add(i); sfx('card', { vol: .6 }); } return true; };
  function press(c, repeat) {
    const dg = /^(?:Digit|Numpad)(\d)$/.exec(c)?.[1];
    if (mode === 'hook') { const d = SIDE[c] ? clamp(hookN + Math.sign(SIDE[c]), 0, HOOKS.length - 1) : dg >= '1' && dg <= String(HOOKS.length) ? +dg - 1 : null; if (d === null) return false; if (d !== hookN) { hookN = d; sfx('move'); say(HOOKS[d][3]); } return true; }
    if (mode === 'menu') { const m = menuItems().length; if (UPDOWN[c]) { menuN = (menuN + UPDOWN[c] + m) % m; sfx('move'); return true; } if (dg && +dg >= 1 && +dg <= m) { menuN = +dg - 1; sfx('move'); return true; } return false; }
    if (mode === 'after' && SIDE[c]) { page = clamp(page + SIDE[c], result ? 0 : 2, 2); sfx('paper', { vol: .5 }); return true; }
    if (mode === 'tell' && !out) { if (UPDOWN[c]) return choose(UPDOWN[c], list.length); if (dg >= 1 && dg <= 3) { pickN = +dg - 1; sfx('move'); return true; } return false; }
    if (mode !== 'play' || !step) return false;
    if (step.k === 'talk' && c === 'KeyX' && !repeat) { while (steps[n + 1]?.k === 'talk') n++; sfx('whoosh', { vol: .4 }); next(); return true; }
    if ((step.k === 'sum' || step.k === 'halt') && !out) { if (dg) { if (typed.length < 7) typed += dg; sfx('tick', { vol: .4 }); return true; } if (['Period', 'NumpadDecimal'].includes(c)) { if (!typed.includes('.')) typed += '.'; return true; } if (c === 'Backspace') { typed = typed.slice(0, -1); return true; } return false; }
    if (step.k === 'quote') { if (out) return SIDE[c] ? giveBack(SIDE[c]) : false; return QUOTE[c] ? nudge(...QUOTE[c], repeat) : false; }
    if (step.k === 'night' && !out && SIDE[c]) return carry(SIDE[c]);
    if ((step.k === 'pick' || step.k === 'gap') && !out) { if (UPDOWN[c]) return choose(UPDOWN[c], step.picks.length); if (dg >= 1 && dg <= 3) { if (step.k === 'gap') return peek(+dg - 1); pickN = +dg - 1; sfx('move'); return true; } }
    return false;
  }
  const menuItems = () => { const a = canGoOn(), t = a && K.tickOf(day, day.beats.find(b => b.id === a.beat).at), done = mine().goes; return [
    ...(a ? [[`GO ON: ${t.day.startsWith('MON') ? 'MONDAY' : 'TUESDAY'}, ${t.clock}`, 'She kept your place.', () => begin(a)]] : []),
    [a ? 'START AGAIN' : 'THE TWO DAYS', mine().best !== undefined ? `Best ${mine().best}%. ${K.rung(done || 0).clock ? 'With a clock' : 'Less help'}.` : 'From Friday night.', () => begin()],
    ...(done && !mine().answer ? [['TELL IT TO VEGA', 'Build your own answer.', () => { result = null; tellStart(); }]] : []),
    ...(mine().answer ? [['MY 60-SECOND ANSWER', 'Read it, or say it aloud.', () => { mode = 'answer'; reading = -1; }], ['REAL, AND MADE UP', 'And who says so.', () => { result = null; page = 2; mode = 'after'; }]] : [])]; };

  // ---------- drawing
  const PX = 128, PW = 266, cap = (x, s, X, Y, col = INK, align = 'left') => text(x, s, X, Y, { col, align }), para = (x, s, X, Y, max, col = INK, most = 9, lh = 11) => { const L = wrap(s, max).slice(0, most); L.forEach((l, i) => text(x, l, X, Y + i * lh, { f: 'txt', col })); return L.length; };
  const pad = (x, head, Y, h, tag, col = RED) => { rect(x, 'rgba(40,18,6,.45)', PX + 3, Y + 4, PW, h); ticket(x, PX, Y, PW, h, { head, headCol: col, perf: '' }); if (tag) { const w = width(tag) + 8; rect(x, tag === 'REAL' ? LIT : PINK, PX + PW - w - 3, Y + 1.5, w, 9); cap(x, tag, PX + PW - w + 1, Y + 9, INK); } };
  function btn(x, s, X, Y, w, h, on, act) { rect(x, INK, X, Y, w, h); rect(x, on ? GOLD : '#fffaf0', X + 1, Y + 1, w - 2, h - 2); cap(x, s, X + w / 2, Y + h / 2 + 3.5, INK, 'center'); hot.push({ x: X, y: Y, w, h, act }); }
  function entry(x, X, Y, unit) { rect(x, INK, X, Y, 92, 22); rect(x, '#fffdf6', X + 1, Y + 1, 90, 20); text(x, typed + (Math.sin(now * 6) > 0 && typed.length < 7 ? '_' : typed ? '' : ' '), X + 46, Y + 17, { f: 'big', align: 'center', col: INK }); cap(x, unit, X + 98, Y + 15, SOFT); }
  function stats(x) {
    const v = go.view(), early = !go.rung.help ? false : go.i < 2, short = v.account < K.needs(v.pos, v.margin) * 1.25 && v.pos, moving = Math.abs(acc - go.account) > 1; dark(x, 6, 6, 114, early ? 32 : 54, '#8a6038', .82); // the deposit is only shown once she has explained it
     cap(x, 'ACCOUNT', 11, 17, '#e8c58c'); text(x, cash(acc), 11, 34, { f: 'big', scale: 1, col: moving ? (go.account > acc ? LIT : '#ff9a8a') : '#fffaf0' });
    if (!early) { cap(x, hold(v.pos), 11, 45, v.pos ? GOLD : '#fffaf0'); cap(x, 'CLERK WANTS', 11, 56, '#e8c58c'); cap(x, cash(K.needs(v.pos, v.margin)), 116, 56, short ? '#ff9a8a' : '#fffaf0', 'right'); cap(x, v.margin === 20000 ? '20K EACH' : '10K EACH', 116, 45, '#e8c58c', 'right'); }
    const done = go.beats.findIndex(b => b === step?.b), top = early ? 41 : 63; go.beats.forEach((b, i) => { const m = go.marks.find(a => a.beat === b.id); rect(x, NIGHT, 6 + i * 9.6, top, 8, 6); rect(x, m ? (m.score >= .75 ? LIT : m.score >= .4 ? GOLD : '#ff8a7a') : i === done ? '#fffaf0' : '#7a5c3a', 7 + i * 9.6, top + 1, 6, 4); });
  }
  function newsStrip(x, Y) { if (!strip) return; const L = wrap(strip.text, 210), h = L.length * 11 + 9; rect(x, 'rgba(40,18,6,.45)', PX + 3, Y + 4, PW, h); rect(x, '#fffdf4', PX, Y, PW, h); rect(x, GREEN, PX, Y, 40, h); cap(x, 'REAL', PX + 20, Y + h / 2 + (L.length > 1 ? -1 : 3), '#fffaf0', 'center'); if (L.length > 1) cap(x, strip.src, PX + 20, Y + h / 2 + 9, '#bff0d4', 'center'); L.forEach((l, i) => text(x, l, PX + 46, Y + 13 + i * 11, { f: 'txt', col: INK })); return h; }
  function talk(x, who = 'VEGA, LOOKING BACK') { if (!line) return; rect(x, 'rgba(30,12,4,.5)', 9, 162, 384, 43); rect(x, '#1a0e18', 5, 157, 390, 45); rect(x, '#d8327e', 6, 158, 388, 43); rect(x, '#fffaf0', 9, 160, 383, 39); tape(x, who, 14, 150, { col: PINK }); let l = Math.floor(shown); wrap(line, 368).slice(0, 3).forEach((s, i) => { text(x, s.slice(0, Math.max(0, l)), 16, 173 + i * 11.5, { f: 'txt', col: INK }); l -= s.length; }); hot.push({ x: 6, y: 158, w: 388, h: 43, act: confirm }); }
  const verdict = (x, ok, Y) => tape(x, ok ? 'RIGHT' : 'NOT QUITE', PX + PW - 6, Y, { align: 'right', col: ok ? '#7dffb8' : '#ffb0a0' });

  function sumPad(x) {
    const s = step.s, L = wrap(s.q, PW - 16), bars = step.kind === 'rule' && step.i < 2, h = out ? 102 : 26 + L.length * 11 + 28 + (bars ? 16 : 0), Y = 202 - h; pad(x, step.kind === 'halt' ? 'THE PIT IS SHUT' : step.kind === 'gap' ? 'HOW BIG IS THE GAP?' : 'THE RULE', Y, h, step.kind === 'halt' ? '' : 'REAL');
    const blocks = y => { const seen = step.i > 0 || out; for (let i = 0; i < 12; i++) { rect(x, INK, PX + 8 + i * 15, y, 13, 10); rect(x, !seen ? '#e2cf9f' : step.i && i < 4 ? '#d9c79c' : '#e2374f', PX + 9 + i * 15, y + 1, 11, 8); } cap(x, !seen ? '?' : step.i ? '8 TO COME' : '$12 BILLION', PX + 192, y + 8, RED); };
    if (!out) { L.forEach((l, i) => text(x, l, PX + 8, Y + 24 + i * 11, { f: 'txt', col: INK })); let y = Y + 20 + L.length * 11; if (bars) { blocks(y); y += 16; } entry(x, PX + 8, y + 1, s.unit); if (!TOUCH.on) [...'12345<67890.'].forEach((d, i) => btn(x, d, PX + 158 + i % 6 * 17, y + (i > 5 ? 12.5 : 0), 16, 11.5, false, () => press(d === '<' ? 'Backspace' : d === '.' ? 'Period' : 'Digit' + d))); return; } // the same keys, for a mouse
    [['YOU SAID', num(out.given), out.ok ? GREEN : RED], ['ANSWER', s.id === 'lots' ? '57' : num(s.answer), GREEN]].forEach(([a, v, col], i) => { cap(x, a, PX + 8 + i * 84, Y + 23, SOFT); text(x, v, PX + 8 + i * 84, Y + 40, { f: 'big', col }); }); verdict(x, out.ok, Y + 17); if (s.unit !== 'DOLLARS') cap(x, s.unit, PX + 176, Y + 39, SOFT); if (bars) blocks(Y + 48); para(x, s.why, PX + 8, Y + (bars ? 72 : 58), PW - 16, INK, 4);
  }
  function loopArt(x, X, Y, lap) { // the loop, drawn as a loop: each part appears once you have worked it out
    const R = 29, nodes = [['FUTURES SOLD', -Math.PI / 2, 1], ['PRICE FALLS', Math.PI * .17, 1 <= lap], ['RULE: SELL', Math.PI * .83, 2 <= lap]]; for (let a = 0; a < 36; a++) { const u = a / 36 * Math.PI * 2 - Math.PI / 2, on = lap >= 2 || (a < 12 && lap >= 1) || (a < 24 && lap >= 2); rect(x, on ? RED : '#cdb88a', X + Math.cos(u) * R * 1.2 - 1, Y + Math.sin(u) * R - 1, 2.5, 2.5); }
    if (lap >= 2) for (let k = 0; k < 3; k++) { const u = now * 2.4 + k * 2.094; rect(x, '#e2374f', X + Math.cos(u) * R * 1.2 - 3, Y + Math.sin(u) * R - 3, 6, 6); } for (const [s, a, on] of nodes) { const w = width(on ? s : '?') + 8, nx = X + Math.cos(a) * R * 1.2, ny = Y + Math.sin(a) * R; rect(x, INK, nx - w / 2 - 1, ny - 7, w + 2, 14); rect(x, on ? GOLD : '#fffaf0', nx - w / 2, ny - 6, w, 12); cap(x, on ? s : '?', nx, ny + 3.5, INK, 'center'); }
  }
  function picks(x, X, Y, w, gap = 14) { step.picks.forEach((p, i) => { const on = i === pickN, y = Y + i * gap; if (on) { rect(x, INK, X, y, w, gap - 1); rect(x, GOLD, X + 1, y + 1, w - 2, gap - 3); } text(x, p.text, X + 5, y + 10, { f: 'txt', col: INK }); hot.push({ x: X, y, w, h: gap - 1, act: () => { if (pickN === i) confirm(); else { pickN = i; sfx('move'); } } }); }); }
  function pickPad(x) { const h = 108, Y = 94; pad(x, 'THE RULE, GOING ROUND', Y, h, 'REAL'); loopArt(x, PX + 196, Y + 58, step.i + (out ? 1 : 0)); if (!out) { const L = para(x, step.ask, PX + 8, Y + 24, 118); picks(x, PX + 5, Y + 26 + L * 11, 118); } else { verdict(x, out.ok, Y + h - 13); para(x, out.why, PX + 8, Y + 24, 118, INK, 7); } }
  function gapPad(x) {
    const b = step.b, h = 110, Y = 92; pad(x, `INDEX ${num(tickNow().index)}, FUTURES ${num(tickNow().fut)}: FREE MONEY?`, Y, h, out ? '' : 'REAL');
    if (out) { const k = para(x, out.why, PX + 8, Y + 25, PW - 16, INK, 7); if (out.ok) para(x, b.later, PX + 8, Y + 29 + k * 11, PW - 16, SOFT, 3); return verdict(x, out.ok, Y); }
    b.looks.forEach((l, i) => { const X = PX + 5 + i * 86.5, on = looked.has(i); rect(x, INK, X, Y + 15, 83.5, 50); rect(x, on ? '#fffdf6' : '#d8327e', X + 1, Y + 16, 81.5, 48); if (on) { text(x, l.big, X + 42, Y + 26, { col: RED, align: 'center' }); wrap(l.line, 77).slice(0, 3).forEach((s, k) => text(x, s, X + 4, Y + 37 + k * 10.5, { f: 'txt', col: INK })); } else { cap(x, l.name, X + 42, Y + 34, '#fffaf0', 'center'); if (TOUCH.on) cap(x, 'TAP TO LOOK', X + 42, Y + 52, '#ffd9ec', 'center'); else key(x, String(i + 1), X + 36, Y + 43); } hot.push({ x: X, y: Y + 15, w: 83.5, h: 50, act: () => peek(i) }); });
    picks(x, PX + 5, Y + 67.5, PW - 10, 14);
  }
  function quotePad(x) {
    const v = go.view(), c = go.who[step.b.id], h = 110, Y = 92, help = go.rung.help, first = step.b.id === 'q1'; pad(x, `${c.name} WANTS A PRICE`, Y, h, 'MADE UP', '#a01f5c'); text(x, c.line, PX + 8, Y + 23, { f: 'txt', col: INK });
    // the ladder: where your two prices sit round the board
    const far = v.move * 1.5, X = PX + 12, w = PW - 24, u = p => X + w / 2 + (p - v.board) / far * (w / 2 - 6), y = Y + 43; rect(x, '#d9c79c', X, y - 4, w, 8); if (help) { rect(x, '#f4d488', u(v.board - v.move / 2), y - 4, u(v.board + v.move / 2) - u(v.board - v.move / 2), 8); } rect(x, INK, X, y, w, 1); for (let p = Math.ceil(v.board - far); p <= v.board + far; p++) rect(x, SOFT, u(p), y - 1, .5, 3);
    rect(x, 'rgba(31,95,158,.25)', u(q.bid), y - 4, u(q.ask) - u(q.bid), 8); rect(x, RED, u(v.board) - 1, y - 7, 2, 14); cap(x, num(v.board), u(v.board), y + 15, RED, 'center'); for (const [p, col, s, dir] of [[q.bid, BLUE, 'BID', -1], [q.ask, '#8a4c00', 'ASK', 1]]) { rect(x, col, u(p) - 1, y - 9, 2, 14); const d = Math.abs(u(p) - X - w / 2) > w / 2 - 22 ? -Math.sign(u(p) - X - w / 2) : dir; cap(x, s, u(p) + d * 2, y - 6, col, d < 0 ? 'right' : 'left'); }
    [['BID', 'W S', q.bid, BLUE, 'bid'], ['ASK', 'UP DOWN', q.ask, '#8a4c00', 'ask'], [go.pad ? `MOST ${go.capped()}` : 'CONTRACTS', 'A D', q.lots, go.pad ? '#a01f5c' : INK, 'lots']].forEach(([s, k, val, col, id], i) => { const cx = PX + 6 + i * 86, cy = Y + 62; cap(x, s, cx + 2, cy + 7, col); if (!TOUCH.on) cap(x, k, cx + 81, cy + 7, SOFT, 'right'); rect(x, col, cx, cy + 9, 82, 17); rect(x, '#fffdf6', cx + 16, cy + 10, 50, 15); cap(x, '-', cx + 8, cy + 21, '#fffaf0', 'center'); cap(x, '+', cx + 74, cy + 21, '#fffaf0', 'center'); text(x, num(val), cx + 41, cy + 24, { f: 'big', align: 'center', col: INK }); hot.push({ x: cx, y: cy + 8, w: 20, h: 18, act: () => nudge(id, -1) }, { x: cx + 62, y: cy + 8, w: 20, h: 18, act: () => nudge(id, 1) }); });
    const bad = v.account - (Math.abs(v.pos) + q.lots) * v.move * 500, want = (Math.abs(v.pos) + q.lots) * v.margin, ok = bad >= want; if (help && ['q1', 'q2'].includes(step.b.id)) cap(x, `A BAD HALF HOUR LEAVES ${cash(bad)}. CLERK WANTS ${cash(want)}`, PX + 8, Y + 98, ok ? GREEN : RED); else cap(x, `DEPOSIT ${cash(v.margin)} A CONTRACT`, PX + 8, Y + 98, SOFT);
    cap(x, `WORST HALF HOUR: ${num(v.move)} POINTS`, PX + 8, Y + 107, RED); cap(x, `${num(q.ask - q.bid)} WIDE`, PX + PW - 8, Y + 107, first && help && (q.ask - q.bid < v.move / 2 || q.ask - q.bid > v.move) ? RED : INK, 'right'); if (go.rung.clock) { const s = Math.ceil(secs); tape(x, `${s}`, PX + PW - 6, Y - 14, { align: 'right', col: s < 10 ? '#ff9a8a' : GOLD }); }
  }
  /** The same trade, with the move going the other way: the account crashes down to the clerk's line and his hand comes down on it. */
  function flipPad(x) {
    const r = step.r, f = r.flip, h = 132, Y = 70, t = step.t || 0, fall = clamp(t / 1.1), ease = 1 - (1 - fall) ** 3, val = lerp(f.start, f.left, ease), hit = t > 1.1; pad(x, !r.yes ? 'HE WALKED OFF. SAY HE HAD NOT' : r.change >= 0 ? 'THAT WAS LUCK. NOW FLIP THE COIN' : 'AND ONE MORE MOVE LIKE THAT?', Y, h, '', RED); const top = Math.max(f.start, f.need) * 1.08, X = PX + 10, y0 = Y + 112, tall = 74, u = v => clamp(v / top) * tall;
    para(x, `${f.other ? `Say he ${f.held > 0 ? 'sells to you' : 'buys'}, so you hold ${Math.abs(f.held)}` : `You ${f.held > 0 ? 'bought' : 'sold'}, and hold ${Math.abs(f.held)}`}. Now it goes ${f.held > 0 ? 'DOWN' : 'UP'} ${num(f.by)}${f.same ? '' : ', the worst half hour so far'}.`, X + 98, Y + 25, PW - 114, INK, 4);
    rect(x, '#d9c79c', X + 4, y0 - tall, 46, tall); rect(x, val < f.need ? '#e2374f' : '#2fa36b', X + 4, y0 - u(val), 46, u(val)); rect(x, INK, X, y0, 54, 1.5); const ly = y0 - u(f.need); rect(x, INK, X - 2, ly - .75, 66, 1.5); cap(x, 'CLERK', X + 66, ly - 1, INK); cap(x, 'WANTS', X + 66, ly + 9, INK);
    { const d = hit ? 0 : 1 - clamp((t - .75) / .35), hy = Math.max(Y + 16, ly - 15 - d * 60), hx = X + 13; if (t > .7) { rect(x, INK, hx - 1, hy - 1, 30, 15); rect(x, '#3a4a8a', hx, Math.max(Y + 12, hy - 24), 28, Math.max(0, hy - Math.max(Y + 12, hy - 24))); rect(x, '#fffaf0', hx, hy - 4, 28, 4); rect(x, '#f0c3a0', hx, hy, 28, 13); for (let i = 1; i < 4; i++) rect(x, '#8a5636', hx + i * 7, hy + 4, 1, 9); } }
    text(x, val < 0 ? cash(val) : cash(Math.max(0, val)), X + 98, Y + 80, { f: 'big', col: val < f.need ? RED : INK }); cap(x, `HE WANTS ${cash(f.need)}`, X + 98, Y + 92, SOFT);
    if (hit) { const L = f.broke ? 'ALL GONE, AND YOU OWE' : f.over ? 'CLOSED OUT. ONE COIN FLIP FROM OVER' : `${Math.round(f.loss / f.start * 100)}% OF YOUR MONEY, ON ONE FLIP`; wrap(L, PW - 114, 'cap').forEach((l, i) => cap(x, l, X + 98, Y + 104 + i * 10, RED)); }
    cap(x, `${Math.abs(f.held)} x ${num(f.by)} x $500 = ${cash(f.loss)}`, PX + 8, Y + 126, INK);
  }
  const SHOWN = { board: 300, pos: 0, account: 100000, margin: 10000, move: 6 }; // a made-up quiet morning, so that it is never the answer to the next price
  function showPad(x) {
    const v = SHOWN, b = K.best(v), t = step.t || 0, k = t < 1.2 ? 0 : t < 2.6 ? 1 : t < 4 ? 2 : 3, h = 128, Y = 74, X = PX + 12, w = PW - 24, y = Y + 44, u = p => X + w / 2 + (p - v.board) / 9 * (w / 2 - 6); pad(x, 'VEGA DOES ONE FIRST', Y, h, 'MADE UP', '#a01f5c'); cap(x, 'BOARD 300. WORST HALF HOUR 6 POINTS. HOLDING NONE', PX + 8, Y + 24, INK);
    rect(x, '#d9c79c', X, y - 4, w, 8); rect(x, '#f4d488', u(297), y - 4, u(303) - u(297), 8); rect(x, INK, X, y, w, 1); rect(x, RED, u(300) - 1, y - 7, 2, 14); cap(x, '300', u(300), y + 15, RED, 'center'); if (k >= 2) { rect(x, 'rgba(31,95,158,.3)', u(b.bid), y - 4, u(b.ask) - u(b.bid), 8); for (const [p, col, s, d] of [[b.bid, BLUE, `BID ${num(b.bid)}`, 'right'], [b.ask, '#8a4c00', `ASK ${num(b.ask)}`, 'left']]) { rect(x, col, u(p) - 1, y - 9, 2, 14); cap(x, s, u(p) + (d === 'right' ? -4 : 4), y - 6, col, d); } }
    [['HOW MANY', `6 x $500 + $10,000 = $13,000 each. Room for ${K.safeSize(v.account, v.margin, v.move)}: offer ${b.lots}.`], ['WIDTH', `${num(b.ask - b.bid)} wide: between 3 and 6.`], ['WHERE', 'Holding none: the middle.']].forEach(([a, c], i) => { if (k < i + 1) return; const yy = Y + 72 + (i ? 11 + i * 12 : 0); cap(x, a, PX + 8, yy, RED); wrap(c, PW - 70).slice(0, 2).forEach((l, j) => text(x, l, PX + 58, yy + j * 11, { f: 'txt', col: INK })); });
  }
  const ROW = [['size', 'SIZE'], ['width', 'WIDTH'], ['lean', 'LEAN']];
  function quoteTold(x) {
    const r = out, h = 110, Y = 92, shut = r.events.find(e => e.kind === 'closed'), L = shut ? 'THE CLERK CLOSES YOU OUT' : r.yes ? `${r.who.side > 0 ? 'BUYS' : 'SELLS'} ${r.lots}${r.refused ? ` OF ${r.asked}` : ''} AT ${num(r.price)}` : 'WALKS OFF. TOO FAR AWAY'; pad(x, `${r.yes || shut ? '' : r.who.name + ' '}${shut ? '' : r.yes ? r.who.name + ' ' : ''}${L}`.trim(), Y, h, '', shut ? RED : '#a01f5c');
    text(x, signed(Math.round(r.change)), PX + 8, Y + 30, { f: 'big', col: r.change < 0 ? RED : r.change > 0 ? GREEN : INK }); cap(x, `BOARD ${num(r.view.board)} TO ${num(r.next)}`, PX + PW - 8, Y + 22, INK, 'right'); cap(x, r.refused ? `THE CLERK LETS YOU HOLD ${Math.abs(r.held)}, NOT ${Math.abs(r.held) + r.refused}` : 'PRICE MOVE IS LUCK. THIS IS CRAFT:', PX + PW - 8, Y + 32, r.refused ? RED : SOFT, 'right');
    ROW.forEach(([k, s], i) => { const y = Y + 44 + i * 11.5, m = r[k]; rect(x, m === 1 ? '#2fa36b' : m > 0 ? '#e8a92a' : '#e2374f', PX + 8, y - 7, 8, 8); cap(x, s, PX + 20, y, INK); text(x, r.why[k], PX + 50, y, { f: 'txt', col: INK }); });
    if (r.score < .75 && !r.late) tape(x, `VEGA: ${num(r.best.bid)} AT ${num(r.best.ask)}, FOR ${r.best.lots}. YOU: ${num(r.quoted.bid)} AT ${num(r.quoted.ask)}, FOR ${r.asked}`, PX, Y - 14, { col: '#ffb8dc' });
    if (r.late) tape(x, 'OUT OF TIME', PX + PW - 6, Y - 14, { align: 'right', col: '#ff9a8a' });
    const p = Math.abs(go.pos), y = Y + 78; rect(x, '#cdb88a', PX + 8, y, PW - 16, 1);
    if (shut) para(x, `${Math.abs(shut.pos)} needed ${cash(shut.need)} of deposit. You had ${cash(shut.left)}, so he closed them all.${r.events.some(e => e.kind === 'loan') ? ' I borrowed some to go on.' : ''}`, PX + 8, y + 12, PW - 16, RED, 2); else if (!p) cap(x, 'YOU HOLD NONE. NOTHING CAN HURT YOU.', PX + 8, y + 16, GREEN);
    else { const m = go.most(), left = p - back; cap(x, `${step.b.id === 'q1' && go.rung.help ? `YOU ${go.pos > 0 ? 'BOUGHT' : 'SOLD'} ${p}: THAT IS CALLED ${go.pos > 0 ? 'LONG' : 'SHORT'}` : `YOU ARE ${hold(go.pos)}`}. SAFE NOW: ${m}${step.b.id === 'q1' && go.rung.help ? '' : ' OR FEWER'}`, PX + 8, y + 11, left > m ? RED : GREEN); cap(x, `HAND BACK ${back}`, PX + 8, y + 25, INK); btn(x, '-', PX + 78, y + 15, 16, 13, false, () => giveBack(-1)); btn(x, '+', PX + 97, y + 15, 16, 13, false, () => giveBack(1)); cap(x, back ? `COSTS ${cash(back * K.OUT_COST * 500)}. KEEP ${left}` : `2 POINTS EACH: ${cash(K.OUT_COST * 500)}`, PX + 120, y + 25, SOFT); }
  }
  function nightPad(x) {
    const v = out ? null : go.view(), h = 104, Y = 98; pad(x, out ? 'TUESDAY, THE FUTURES OPEN' : 'HOW MANY DO YOU CARRY HOME?', Y, h, out ? '' : 'YOUR CALL', '#3a4a8a');
    if (out) { cap(x, out.carried ? `YOU CARRIED ${hold(out.carried)}` : 'YOU CARRIED NONE', PX + 8, Y + 25, INK); [['LAST 15 MINUTES: 219 TO 201.5', out.close], ['OVERNIGHT: 201.5 TO 223', out.open]].forEach(([s, a], i) => { cap(x, s, PX + 8, Y + 38 + i * 12, SOFT); cap(x, signed(Math.round(a)), PX + PW - 8, Y + 38 + i * 12, a < 0 ? RED : GREEN, 'right'); }); const e = out.events.find(a => a.kind === 'closed') || out.events.find(a => a.kind === 'cut') || out.events.find(a => a.kind === 'trim'); para(x, e?.kind === 'closed' ? `${Math.abs(e.pos)} needed ${cash(e.need)}. You had ${cash(e.left)}, so the clerk closed them all. ${out.safe} was the most that was safe.${out.events.some(a => a.kind === 'loan') ? ' I borrowed to go on.' : ''}` : e ? `The deposit doubled overnight, so you are cut to ${Math.abs(e.to)}, the most that is safe now.` : out.score === 1 ? `Safe: with your account, ${out.safe} was the most that could live through another night like the last one.` : `Too many: ${out.safe} was the most that could live through another night like the last one.`, PX + 8, Y + 66, PW - 16, INK, 3); return tape(x, out.score === 1 ? 'SAFE' : 'TOO MANY', PX + PW - 6, Y + h - 13, { align: 'right', col: out.score === 1 ? '#7dffb8' : '#ffb0a0' }); }
    btn(x, '-', PX + 10, Y + 20, 22, 24, false, () => carry(-1)); rect(x, INK, PX + 36, Y + 18, 92, 28); rect(x, '#fffdf6', PX + 37, Y + 19, 90, 26); text(x, q.n ? `${q.n > 0 ? '+' : ''}${q.n}` : '0', PX + 82, Y + 40, { f: 'big', align: 'center', col: q.n > 0 ? BLUE : q.n < 0 ? RED : INK }); btn(x, '+', PX + 132, Y + 20, 22, 24, false, () => carry(1)); cap(x, q.n ? hold(q.n) : 'CARRY NONE', PX + 162, Y + 30, INK); cap(x, 'ACCOUNT ' + cash(v.account), PX + 162, Y + 42, SOFT); const mv = K.lastNight(day), bad = v.account - Math.abs(q.n) * mv * 500, want = Math.abs(q.n) * v.margin; cap(x, 'ANOTHER NIGHT LIKE THE LAST ONE: 20.5 POINTS', PX + 8, Y + 60, RED); if (go.rung.help) cap(x, `LEAVES ${cash(bad)}. CLERK WANTS ${cash(want)}`, PX + 8, Y + 72, bad >= want ? GREEN : RED); else cap(x, `DEPOSIT ${cash(v.margin)} A CONTRACT`, PX + 8, Y + 72, SOFT); para(x, 'No way out until the morning.', PX + 8, Y + 88, PW - 16, SOFT, 1);
  }

  // ---------- the morning after
  const sheet = (x, head, col = RED) => { rect(x, 'rgba(8,4,18,.55)', 0, 0, 400, 225); rect(x, 'rgba(8,4,18,.6)', 11, 12, 384, 190); ticket(x, 8, 8, 384, 192, { perf: '' }); rect(x, col, 8, 8, 384, 17); text(x, head, 15, 21, { f: 'big', col: '#fffaf0' }); }, tiny = (x, s, X, Y, col = SOFT, size = 7.6) => { x.font = `${size}px "Jersey 20"`; x.fillStyle = col; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText(s, X, Y); };
  function resultPage(x) {
    const r = result; sheet(x, 'THE MORNING AFTER'); cap(x, `${page + 1} OF 3`, 386, 20, '#ffd8d0', 'right'); text(x, r.grade, 52, 78, { f: 'big', scale: 3, align: 'center', col: r.craft >= .62 ? GREEN : RED }); cap(x, `CRAFT ${Math.round(r.craft * 100)}%`, 52, 94, INK, 'center');
    [['SIZE', r.size], ['WIDTH', r.width], ['LEAN', r.lean], ['SUMS', r.sums], ['THE TWO GAPS', r.gaps], ['NEVER CLOSED OUT', r.alive]].forEach(([s, v], i) => { const X = 110 + (i % 2) * 140, y = 40 + (i >> 1) * 22; cap(x, s, X, y, INK); cap(x, `${Math.round(v * 100)}%`, X + 126, y, v >= .75 ? GREEN : v >= .45 ? '#8a4c00' : RED, 'right'); rect(x, '#cdb88a', X, y + 3, 126, 5); rect(x, v >= .75 ? '#2fa36b' : v >= .45 ? '#e8a92a' : '#e2374f', X, y + 3, 126 * v, 5); });
    rect(x, '#cdb88a', 16, 104, 368, 1); cap(x, 'AND THE MONEY, WHICH IS MOSTLY LUCK', 16, 117, SOFT); cap(x, 'YOU MADE', 16, 133, INK); text(x, signed(Math.round(r.profit)), 384, 135, { f: 'big', align: 'right', col: r.profit < 0 ? RED : GREEN }); cap(x, 'SAME TRADES, MARKET TURNED UPSIDE DOWN', 16, 149, INK); text(x, signed(Math.round(r.flipped)), 384, 151, { f: 'big', align: 'right', col: r.flipped < 0 ? RED : GREEN });
    const weak = [['size', 'work out the size first: account / (deposit + worst move x $500)'], ['width', 'between half the worst half hour and all of it wide'], ['lean', 'holding some? Slide both prices so the next customer takes them']].sort((a, b) => r[a[0]] - r[b[0]])[0]; para(x, r.closed ? `The clerk closed you out ${r.closed === 1 ? 'once' : `${r.closed} times`}. Surviving is the whole job. Next time: work out the size first, account / (deposit + worst move x $500).` : r[weak[0]] > .9 ? 'Good either way up would be the dream. Living through both days, with every price a sensible one: that is the job, and you did it.' : `You lived through both days. Next time, ${weak[1]}.`, 16, 167, 366, INK, 3);
  }
  function chartPage(x) {
    sheet(x, 'TWO DAYS, AND YOU'); cap(x, '2 OF 3', 386, 20, '#ffd8d0', 'right'); const X = 40, Y = 34, w = 330, h = 128, tk = day.ticks.slice(1), split = tk.findIndex(t => t.id === 'TOPEN'), u = i => X + (i + (i >= split ? 1.2 : 0)) / (tk.length + .2) * w, v = p => Y + (280 - p) / (280 - 185) * h;
    for (const p of [200, 220, 240, 260, 280]) { rect(x, '#d3c094', X, v(p), w, .5); cap(x, String(p), X - 4, v(p) + 3, SOFT, 'right'); } const a = tk.findIndex(t => t.id === 'T1200'), z = tk.findIndex(t => t.id === 'T1300'); rect(x, 'rgba(58,74,138,.18)', u(a) - 6, Y, u(z) - u(a) + 12, h); cap(x, 'SHUT', (u(a) + u(z)) / 2, Y + 9, '#3a4a8a', 'center'); rect(x, '#8c7a58', (u(split - 1) + u(split)) / 2, Y, .5, h);
    const drawn = clamp(pageAge * .9) * tk.length, series = (k, col, th) => { x.strokeStyle = col; x.lineWidth = th; x.lineJoin = 'round'; x.beginPath(); let pen = false; tk.forEach((t, i) => { if (i > drawn) return; if (t[k] === null || (i === split)) pen = false; if (t[k] === null) return; pen ? x.lineTo(u(i), v(t[k])) : x.moveTo(u(i), v(t[k])); pen = true; }); x.stroke(); tk.forEach((t, i) => { if (i <= drawn && t[k] !== null) rect(x, col, u(i) - 1, v(t[k]) - 1, 2, 2); }); };
    series('index', BLUE, 1); series('fut', '#d8243c', 2); cap(x, 'INDEX', u(5) - 4, v(262) - 8, BLUE); cap(x, 'FUTURES', u(9) - 50, v(219), RED, 'right'); cap(x, 'MONDAY', X + 2, Y + h + 11, SOFT); cap(x, 'TUESDAY', u(split), Y + h + 11, SOFT); cap(x, 'NEW YORK TIME', u(split - 1) - 4, Y + h + 11, SOFT, 'right');
    for (const t of go.trades) { const i = t.tick - 1; if (i < 0 || i > drawn || t.kind === 'home') continue; const X1 = u(i), y = v(t.price), up = t.n > 0, col = t.kind === 'closed' || t.kind === 'trim' ? INK : up ? '#14734a' : '#8a1a52'; for (let k = 0; k < 6; k++) rect(x, col, X1 - k * .8, up ? y + 3 + k : y - 3 - k, k * 1.6 + 1, 1); if (t.kind !== 'back') cap(x, `${Math.abs(t.n)}`, X1, up ? y + 18 : y - 10, col, 'center'); }
    cap(x, 'GREEN UP: YOU BOUGHT.  PURPLE DOWN: YOU SOLD.  BLACK: THE CLERK DID.', 16, 184, INK); cap(x, 'WE ONLY HAVE A PRICE EVERY HALF HOUR, SO THE LINES BETWEEN ARE JUST LINES.', 16, 195, SOFT);
  }
  function factsPage(x) {
    sheet(x, 'WHAT IS REAL HERE?', GREEN); if (result) cap(x, '3 OF 3', 386, 20, '#d0ffe4', 'right');
    [[day.real, 14, 'REAL', '#1f8a56'], [day.made, 203, 'MADE UP', '#b3235f']].forEach(([l, X, s, col]) => { rect(x, col, X, 30, 183, 13); cap(x, s, X + 5, 40, '#fffaf0'); rect(x, 'rgba(255,255,255,.5)', X, 43, 183, 100); l.forEach((f, i) => { rect(x, col, X + 4, 50.5 + i * 11.6, 3.5, 3.5); text(x, f, X + 11, 55.5 + i * 11.6, { f: 'txt', col: INK }); }); });
    cap(x, 'WHERE THE REAL PART COMES FROM', 14, 156, GREEN); day.sources.forEach((s, i) => tiny(x, s, 14, 164.5 + i * 7.6, INK));
  }
  function tellPage(x) {
    const t = day.tell[tellN], X0 = PX, w = PW; tape(x, 'VEGA, PLAYING THE INTERVIEWER', 7, 7, { col: PINK }); { const p = nana.headAt(), L = wrap('Tell me about Black Monday.', 92); bubble(x, L, 12, 26, 60, 90); void p; }
    day.tell.forEach((p, i) => { const X = X0 + i * 66.7, done = i < tellN || (i === tellN && out?.ok), on = i === tellN; rect(x, NIGHT, X, 24, 65, 26); rect(x, done ? '#2fa36b' : on ? GOLD : '#4b4362', X + 1, 25, 63, 24); p.tab.forEach((l, k) => cap(x, l, X + 32.5, 35 + k * 10, done ? '#fffaf0' : on ? INK : '#d9cfee', 'center')); });
    rect(x, 'rgba(8,4,18,.5)', X0 + 3, 58, w, 144); ticket(x, X0, 54, w, 145, { head: t.ask, headCol: '#3a4a8a', perf: '' });
    if (!out || !out.ok) list.forEach((c, i) => { const y = 69 + i * 32, on = i === pickN, dead = tried.has(i); rect(x, INK, X0 + 5, y, w - 10, 30); rect(x, dead ? '#cdb88a' : on ? GOLD : '#fffdf6', X0 + 6, y + 1, w - 12, 28); key(x, String(i + 1), X0 + 9, y + 8); wrap(c.text, w - 40).slice(0, 2).forEach((l, k, a) => text(x, l, X0 + 26, y + (a.length > 1 ? 12.5 : 18) + k * 11, { f: 'txt', col: dead ? '#6b5a38' : INK })); hot.push({ x: X0 + 5, y, w: w - 10, h: 30, act: () => { if (out) return confirm(); if (pickN === i) confirm(); else { pickN = i; sfx('move'); } } }); });
    if (!out) { cap(x, 'PICK THE LINE YOU WOULD SAY. BEWARE OF MYTHS', X0 + 8, 180, SOFT); if (tried.size) cap(x, 'TRY ANOTHER ONE', X0 + 8, 192, RED); }
    else if (!out.ok) para(x, out.why, X0 + 8, 173, w - 14, RED, 3, 10.5);
    else { cap(x, 'SAID ALOUD:', X0 + 8, 82, GREEN); tape(x, 'IN YOUR ANSWER', X0 + w - 6, 72, { align: 'right', col: '#7dffb8' }); para(x, out.why, X0 + 8, 98, w - 16, INK, 9, 12); }
  }
  function answerPage(x) {
    const parts = mine().answer || K.answer(day), total = K.seconds(parts); sheet(x, 'MY 60-SECOND ANSWER', '#3a4a8a'); cap(x, '"TELL ME ABOUT BLACK MONDAY."', 386, 20, '#d8e4ff', 'right'); let y = 36, words = 0; const all = parts.join(' ').split(/\s+/).length, saidTo = reading >= 0 ? reading / total * all : -1; // the words light up at the speed to say them
    for (const p of parts) { for (const l of wrap(p, 366)) { const c = l.split(' ').length, on = saidTo >= words && saidTo < words + c; if (on) rect(x, GOLD, 13, y - 8.2, 374, 10.8); text(x, l, 16, y, { f: 'txt', col: saidTo > words + c ? SOFT : INK }); words += c; y += 10.6; } y += 2.4; }
    if (reading >= 0) { rect(x, '#cdb88a', 16, 195, 340, 3); rect(x, '#3a4a8a', 16, 195, 340 * clamp(reading / total), 3); cap(x, `${Math.min(total, Math.floor(reading))}S`, 384, 197, INK, 'right'); }
  }
  let pageAge = 0, lastPage = '';

  setEra('now'); if (mine().goes || canGoOn()) { mode = 'menu'; camera.position.x = 60.95; menuN = 0; } if (args.day !== 'monday87') { mode = 'hook'; { const part = [4, 3, 2, 1].find(i => mine()[PARTS[i]]), fresh = GOES.findIndex(g => !mine()[g]); hookN = part ?? (canGoOn() ? 0 : Math.max(0, fresh)); } camera.position.x = 60.6; say(HOOKS[hookN][3]); } else if (mode === 'open') { n = 1; say(IDLE[1]); } else say('Still hanging there. So am I.'); if (args.answer && mine().answer) mode = 'answer';
  board.set({ day: 'FRI 16 OCT', clock: 'CLOSE', fut: '282', chg: '', index: '282.70', shut: '--' }, true);

  return {
    scene, camera, bg: '#150d26', grade, hot, confirm, press,
    /** For the tests in the page. */
    get state() { return { hookN, mode, list, day, step, out, go, n, result, busyFor, page, era, q }; },
    update(dt, t) {
      now = t; if (!started && dt) { started = true; if (!_lab.FORM.crash) audio.music('corner', { fade: .8 }); } // until the composer's tune is in
      busyFor = Math.max(0, busyFor - dt); if (out) out.t += dt; const pg = mode + page; if (pg !== lastPage) { lastPage = pg; pageAge = 0; } pageAge += dt; if (reading >= 0) { reading += dt; if (reading > 90) reading = -1; }
      if (dt && typing()) { const f = shown; shown = Math.min(line.length, shown + dt * 62); audio.speak?.('vega', line, f, shown, { vol: .7 }); }
      if (turning) { turning.t += dt; grade.flash = turning.t < .5 ? (turning.t / .5) ** 2 : Math.max(0, 1 - (turning.t - .5) / .9); if (turning.t >= .5 && !turning.done) { turning.done = true; setEra(turning.e); turning.then(); } if (turning.t > 1.4) { turning = null; grade.flash = 0; } }
      if (era === 'now') { nana.talking = typing(); nana.update(dt, t); you.update(dt, t); for (const [c, i] of [[jacket, 0], [cardigan, 1], [gilet, 2], [oilskin, 3], [gown, 4]]) { c.update(t); const on = mode === 'hook' && hookN === i; c.coat.position.z = lerp(c.coat.position.z, on ? .5 : .25, 1 - Math.exp(-7 * dt)); c.coat.scale.setScalar(lerp(c.coat.scale.x, on ? 1.12 : 1, 1 - Math.exp(-7 * dt))); } lamp.position.x = lerp(lamp.position.x, mode === 'hook' ? 60.2 + hookN * .72 : 60.5, 1 - Math.exp(-4 * dt)); camera.position.x = lerp(camera.position.x, (mode === 'tell' ? 61.0 : mode === 'menu' ? 60.95 : mode === 'hook' ? 60.6 : 59.9) + Math.sin(t * .3) * .05, 1 - Math.exp(-4 * dt)); return; }
      const e = 1 - Math.exp(-1.1 * dt); dim = lerp(dim, look[0], e); if (Math.abs(dim - heard) > .04) ctx.audio?.intensity(clamp(heard = dim)); // the band thins out as the day does
      many = lerp(many, look[1], e * 1.6); mood = lerp(mood, look[2], e * 1.6); if (go) { acc = lerp(acc, go.account, 1 - Math.exp(-5 * dt)); if (Math.abs(acc - go.account) < 2) acc = go.account; }
      sun.color.copy(sunny).lerp(low, clamp(dim * 1.3)); sun.intensity = lerp(4.2, .8, dim); sky.color.copy(skyA).lerp(skyB, dim); sky.intensity = lerp(1.5, .8, dim); scene.fog.color.copy(hazeA).lerp(hazeB, dim); scene.userData.bg.copy(scene.fog.color); grade.exposure = lerp(1.32, .8, dim); warm.intensity = lerp(13, 15, dim); rays.forEach((r, i) => { r.material.opacity = lerp(.16, .05, dim) * (1 + Math.sin(t * .7 + i * 2) * .15); });
      mess.forEach((m, i) => { m.visible = !!go && go.i >= [3, 8, 13][i]; }); people.update(dt, t, many, mood); snow.forEach((s, k) => { s.position.y = ((k * 8 - t * (.35 + mood * .5)) % 16 + 16) % 16 - 6; s.position.x = Math.sin(t * .5 + k) * .3; s.visible = many > .25 || dim < .6; }); near.forEach((a, i) => { a.position.y = 1.32 + Math.sin(t * (4.6 + i) + i * 2) * .12 * mood - (1 - clamp(mood * 2)) * 1.4; a.rotation.z = Math.sin(t * 5.2 + i) * .16 * mood; }); young.talking = false; young.update(dt, t); board.update(dt, sfx);
      if (step && (step.k === 'flip' || step.k === 'show')) { step.t = (step.t || 0) + dt; if (step.k === 'flip' && !step.hit && step.t > 1.1) { step.hit = true; slam = 1; sfx('ko', { vol: .8 }); sfx('stamp', { vol: .8 }); young.face('shock', 3); } } slam = Math.max(0, slam - dt * 2.2);
      camera.position.set(Math.sin(t * .23) * .1 + Math.sin(t * 47) * slam * .16, 2.35 + Math.sin(t * .31) * .04, 8.2); camera.lookAt(0, 2.9, -3);
      if (mode === 'play' && step?.k === 'turn' && busyFor <= 0 && !board.busy() && out === null && step.b.say.length && (step.wait = (step.wait || 0) + dt) > 1.3) next();
      if (mode === 'play' && step?.k === 'quote' && !out && go.rung.clock && dt) { secs -= dt; if (secs <= 0) { answer(); out.late = true; } }
    },
    draw(x) {
      hot.length = 0; let X = 6; const add = (k, s, act, col) => { X += chip(x, hot, k, s, X, 205, act, col) + 4; }; if (turning && turning.t < .9) return;
      if (mode === 'hook') {
        tape(x, "NANA VEGA'S HOOK", 7, 7); { const L = wrap(line, 150); bubble(x, L, 8, 28, 78, 96, { shown }); }
        HOOKS.forEach(([a, b, c, , col], i) => { const X0 = 3 + i * 79.4, on = i === hookN, m = mine(), best = m[BESTS[i]], held2 = i ? m[PARTS[i]] : canGoOn(); rect(x, 'rgba(8,4,18,.55)', X0 + 3, 150, 76, 49); rect(x, on ? GOLD : '#fffaf0', X0, 146, 76, 49); rect(x, col, X0, 146, 76, 13); cap(x, a, X0 + 4, 156, '#fffaf0'); if (best !== undefined) cap(x, `BEST ${best}%`, X0 + 73, 143, GOLD, 'right'); cap(x, b, X0 + 4, 173, INK); text(x, held2 ? 'Place kept.' : c, X0 + 4, 189, { f: 'txt', col: on ? INK : SOFT }); hot.push({ x: X0, y: 146, w: 76, h: 49, act: () => { if (hookN === i) confirm(); else { hookN = i; sfx('move'); say(HOOKS[i][3]); } } }); });
        add('LEFT RIGHT', 'WHICH ONE', () => { hookN = (hookN + 1) % HOOKS.length; sfx('move'); say(HOOKS[hookN][3]); }); add('ENTER', 'TRY IT ON', confirm, LIT); add('Q', 'LEAVE', () => ctx.exit()); return;
      }
      if (mode === 'open' || mode === 'menu' || mode === 'home') {
        tape(x, "NANA VEGA'S JACKET", 7, 7); if (mode === 'menu') { const L = menuItems(), many4 = L.length > 3; L.forEach(([a, b], i) => { const y = many4 ? 15 + i * 33 : 34 + i * 35, on = i === menuN; rect(x, 'rgba(8,4,18,.5)', 233, y + 3, 160, 31); rect(x, on ? GOLD : '#fffaf0', 230, y, 160, 31); rect(x, '#d8327e', 230, y, 4, 31); cap(x, a, 240, y + 12, INK); text(x, b, 240, y + 25, { f: 'txt', col: on ? INK : SOFT }); hot.push({ x: 230, y, w: 160, h: 31, act: () => { if (menuN === i) confirm(); else { menuN = i; sfx('move'); } } }); }); add('UP DOWN', 'PICK', () => { menuN = (menuN + 1) % menuItems().length; }); add('ENTER', 'GO', confirm, LIT); add('Q', 'BACK', () => this.back()); } else add('ENTER', mode === 'home' ? 'THE MORNING AFTER' : n < IDLE.length - 1 ? 'GO ON' : 'TRY IT ON', confirm, LIT);
        return talk(x, 'NANA VEGA');
      }
      if (mode === 'after') { [resultPage, chartPage, factsPage][page](x); if (result) add('LEFT RIGHT', 'PAGES', () => press('ArrowRight')); add('ENTER', !result ? 'BACK' : page < 2 ? 'NEXT' : 'NOW TELL IT', confirm, LIT); return; }
      if (mode === 'tell') { tellPage(x); if (!out) add('UP DOWN', 'PICK', () => choose(1, 3)); add('ENTER', !out ? 'SAY THIS' : out.ok ? 'GO ON' : 'TRY AGAIN', confirm, LIT); return; }
      if (mode === 'answer') { answerPage(x); add('ENTER', reading >= 0 ? 'STOP' : 'SAY IT ALOUD WITH ME', confirm, LIT); add('Q', 'DONE', () => this.back()); return; }
      if (mode !== 'play' || !step) return; stats(x);
      if (step.k === 'turn') { newsStrip(x, 94); if (busyFor <= 0) add('ENTER', 'GO ON', confirm, LIT); return; }
      if (step.k === 'talk' || step.k === 'after' || step.k === 'bye') { newsStrip(x, 94); talk(x); add('ENTER', 'GO ON', confirm, LIT); if (steps[n + 1]?.k === 'talk') add('X', 'SKIP THE TALK', () => press('KeyX'), '#ffe9c8'); return; }
      if (step.k === 'sum' || step.k === 'halt') { sumPad(x); if (!out) add('0-9', 'TYPE IT', () => {}); add('ENTER', out ? 'GO ON' : 'THAT ONE', confirm, LIT); return; }
      if (step.k === 'pick') { pickPad(x); if (!out) add('UP DOWN', 'PICK', () => choose(1, 3)); add('ENTER', out ? 'GO ON' : 'THAT ONE', confirm, LIT); return; }
      if (step.k === 'gap') { gapPad(x); if (!out) { add('1 2 3', 'LOOK', () => peek([0, 1, 2].find(i => !looked.has(i)) ?? 0), GOLD); add('UP DOWN', 'PICK', () => choose(1, 3)); } add('ENTER', out ? 'GO ON' : 'DECIDE', confirm, LIT); return; }
      if (step.k === 'quote') { if (out) { if (busyFor <= 0) quoteTold(x); if (go.pos) add('LEFT RIGHT', 'HAND BACK', () => giveBack(1)); add('ENTER', 'GO ON', confirm, LIT); } else { quotePad(x); if (TOUCH.on) { TOUCH.pair('BID', 'KeyS', 'KeyW'); TOUCH.pair('ASK', 'ArrowDown', 'ArrowUp'); TOUCH.pair('HOW MANY', 'KeyA', 'KeyD', { side: 'right' }); TOUCH.pair('BOTH', 'ArrowLeft', 'ArrowRight', { glyph: 'sides' }); } else add('LEFT RIGHT', 'SLIDE BOTH', () => nudge('both', 1)); add('ENTER', "THAT'S MY PRICE", confirm, LIT); } return; }
      if (step.k === 'flip') { flipPad(x); add('ENTER', step.again ? 'TAKE THE PAD, THEN' : 'I SEE', confirm, LIT); return; }
      if (step.k === 'show') { showPad(x); add('ENTER', step.t < 5 ? 'ALL AT ONCE' : 'NOW ME', confirm, LIT); return; }
      if (step.k === 'pause') { newsStrip(x, 94); pad(x, 'THAT WAS MONDAY', 142, 60, '', '#3a4a8a'); para(x, `${go.closed ? 'The clerk caught you, but here you still are.' : 'And you are still standing.'} Your place is kept. Stop here and come back for Tuesday, or go straight on.`, PX + 8, 165, PW - 16, INK, 4); add('ENTER', 'GO ON TO TUESDAY', confirm, LIT); add('Q', 'STOP HERE', () => ctx.exit()); return; }
      if (step.k === 'night') { if (!out || busyFor <= 0) nightPad(x); if (!out) add('LEFT RIGHT', 'HOW MANY', () => carry(1)); add('ENTER', out ? 'GO ON' : 'CARRY THESE HOME', confirm, LIT); }
    },
    back() { if (mode === 'play' && step?.k === 'pause' && !turning) { ctx.exit(); return true; } if (mode === 'answer') { mode = 'menu'; menuN = 0; line = ''; say('Say it twice in the bath and once to a friend. Then it is yours.'); sfx('back'); if (result) result = null; return true; } if (mode === 'after' && !result) { mode = 'menu'; return true; } if (mode === 'menu') { mode = 'hook'; hookN = 0; say(HOOKS[0][3]); sfx('back'); return true; } if (mode === 'hook') { ctx.exit(); return true; } return false; },
    leave() {},
  };
}
