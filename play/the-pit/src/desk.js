// Your own desk: a mop cupboard at first, a ridiculous partner's desk in the end. On it: the post, what people have given you, the old
// tickets from 1998, and who has told you what. Toys, gifts and cups stand about in 3D; the reading is on a sheet of paper beside them.
import { THREE, T, V, mat, box, plane, cyl, ball, torus, limb, put, group, at, OL, bake, tex, fitted, point, sun, pool, beam, rain, specks, cam, lerp, free } from './kit.js';
import { make, who } from './cast.js';
import * as P from './props.js';
import { text, tape, rect, wrap, ticket, width, key, dark, C } from './hud.js';
import { chip, toy } from './vending.js';
import { deskTreats } from './treats.js';
import { TROPHIES, TOYS, hasTrophy, collected, dataOf } from './goals.js';
import { ARCS, PEOPLE, DESKS, TICKETS, keepsakes, tickets, friends, inbox, unread, opened, solve, heard, post } from './story.js';

const TABS = ['DESK', 'POST', 'GIFTS', 'TICKETS', 'PEOPLE'], SHEET = { x: 160, y: 25, w: 234, h: 173 }, PEN = '#27408a', RED = '#b8283c', GREEN = '#147044', PENCIL = '#665a4a';
const nameOf = k => (k === 'bidwell' ? 'MR. BIDWELL' : who(k).name), GOLD = () => mat('#ffc83a', { glow: .35 });

// ---------- what people give you, each about .5 tall, standing at the origin
const crisp = t => { t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
const label = (lines, bg, ink, w = 40, h = 28, glow = .25) => fitted(crisp(tex(w, h, x => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = ink; x.font = '8px Silkscreen'; x.textAlign = 'center'; lines.forEach((l, i) => x.fillText(l, w / 2, h / 2 - lines.length * 4.5 + 8 + i * 9)); })), glow);
const GIFTS = {
  vega: () => [limb([0, .5, 0], [0, .16, 0], .03, .04, GOLD(), 7), ball(.13, GOLD(), 0, .14, 0), torus(.06, .02, GOLD(), 0, .55, 0, [0, 0, 0], 9)],
  lenny: () => [box(.62, .4, .03, '#ffc83a', 0, .24, 0, [-.2, 0, 0]), put(new THREE.PlaneGeometry(.56, .34), label(["I DON'T", 'KNOW'], '#fffaf0', '#7a22a8', 44, 27), 0, .245, .022, [-.2, 0, 0])],
  jack: () => [box(.5, .4, .04, '#2fa36b', 0, .26, 0, [-.15, 0, 0]), put(new THREE.PlaneGeometry(.42, .32), label(['JAK', '212'], '#f2d14a', '#2a2030', 26, 22), 0, .265, .03, [-.15, 0, 0])],
  nano: () => [cyl(.16, .16, .04, 9, '#6a3ad8', 0, .02, 0), cyl(.16, .16, .04, 9, '#6a3ad8', 0, .5, 0), cyl(.13, .03, .22, 9, '#d8f6ff', 0, .37, 0), cyl(.03, .13, .22, 9, mat('#35e0c0', { glow: .5 }), 0, .15, 0)],
  moe: () => [ball(.2, mat('#ff9ac0', { flat: false }), 0, .28, 0, [1.25, 1, 1]), cyl(.07, .07, .08, 8, '#ff7aa8', .26, .27, .03, [0, 0, Math.PI / 2]), ...[-.12, .12].flatMap(x => [-.08, .08].map(z => cyl(.04, .04, .14, 6, '#ff7aa8', x, .07, z))), ...[0, 1, 2, 3].map(i => put(new THREE.ConeGeometry(.04, .16, 4), '#4a2ad0', -.12 + i * .08, .52, 0)), ball(.03, '#17131c', .17, .35, .14, 1, 5, 4)],
  river: () => [box(.24, .36, .02, '#d8324a', -.1, .2, 0, [-.25, 0, .16]), box(.24, .36, .02, '#d8324a', .1, .2, .04, [-.25, 0, -.16]), box(.16, .26, .021, '#fffaf0', -.1, .2, .002, [-.25, 0, .16]), box(.16, .26, .021, '#fffaf0', .1, .2, .042, [-.25, 0, -.16])],
  max: () => [put(new THREE.SphereGeometry(.24, 11, 6, 0, 7, 0, 1.5), '#e2374f', 0, .08, 0), cyl(.29, .29, .04, 12, '#e2374f', 0, .08, .03), box(.05, .06, .4, '#ffd23a', 0, .31, 0)],
  polly: () => [box(.1, .62, .03, '#e0b060', 0, .32, 0, [0, 0, -.12]), ...[0, 1, 2, 3, 4, 5].map(i => box(i % 2 ? .03 : .05, .012, .032, '#2a2030', .03 + (i - 2.5) * -.012, .1 + i * .09, .002)), box(.24, .06, .16, '#8a5c38', 0, .03, 0)],
  lemma: () => [limb([-.12, .56, 0], [0, .28, 0], .03, .03, '#3a7ae0', 4), limb([.12, .56, 0], [0, .28, 0], .03, .03, '#e2374f', 4), cyl(.16, .16, .04, 12, mat('#dfe6f0', { glow: .3 }), 0, .2, .03, [Math.PI / 2, 0, 0]), box(.3, .04, .2, '#3a2a24', 0, .02, 0)],
  cass: () => [box(.6, .46, .04, '#8a5c38', 0, .3, 0, [-.12, 0, 0]), put(new THREE.PlaneGeometry(.54, .4), label(['MIGHT', 'BE FINE', '70%'], '#f3e6c4', '#5a2a7a', 40, 32), 0, .305, .03, [-.12, 0, 0]), limb([0, .3, -.03], [0, 0, -.2], .02, .02, '#8a5c38', 4)],
  dot: () => [box(.54, .34, .09, '#2a2238', 0, .19, 0, [-.12, 0, 0]), put(new THREE.PlaneGeometry(.44, .16), label(['NIGHT 98'], '#fffaf0', '#c4401a', 46, 14), 0, .25, .045, [-.12, 0, 0]), ...[-.1, .1].map(x => cyl(.045, .045, .03, 8, '#fffaf0', x, .11, .065, [Math.PI / 2 - .12, 0, 0]))],
  gary: () => [cyl(.26, .28, .06, 12, '#5a3a26', 0, .03, 0), ball(.13, '#c98a4a', 0, .14, 0, [1.4, .7, .9], 7, 5), ball(.09, '#f0dcb0', .12, .15, .02, [.6, .8, 1], 6, 5), torus(.23, .012, mat('#d8f6ff', { glow: .4 }), 0, .09, 0, [Math.PI / 2, 0, 0], 14), torus(.22, .012, mat('#d8f6ff', { glow: .4 }), 0, .1, 0, [0, 0, 0], 12, Math.PI), torus(.22, .012, mat('#d8f6ff', { glow: .4 }), 0, .1, 0, [0, Math.PI / 2, 0], 12, Math.PI)],
  bidwell: () => [box(.44, .58, .04, '#4a2f22', 0, .3, 0, [-.12, 0, 0]), put(new THREE.PlaneGeometry(.36, .5), fitted(tex(26, 36, x => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 26, 36); x.fillStyle = '#2a4a7a'; for (let j = 0; j < 5; j++) x.fillRect(4, 14 + j * 4, j === 4 ? 9 : 18, 1); x.fillStyle = '#c4401a'; x.font = '8px Silkscreen'; x.fillText('9', 11, 10); }), .3), 0, .305, .025, [-.12, 0, 0])],
};
/** A keepsake as a small model. */
export const gift = k => bake(OL(group(GIFTS[k]()), true));
const cup = () => group(box(.2, .08, .2, '#3a2a24', 0, .04, 0), cyl(.03, .05, .1, 7, GOLD(), 0, .13, 0), cyl(.12, .05, .17, 9, GOLD(), 0, .26, 0), torus(.06, .014, GOLD(), .13, .27, 0, [0, 0, 0], 8), torus(.06, .014, GOLD(), -.13, .27, 0, [0, 0, 0], 8));

// ---------- the seven desks. top: height of the desk top. w: how much of it can be stood on
const laptop = () => group(box(.7, .04, .46, '#5a5a6c', 0, .02, 0), box(.7, .46, .04, '#5a5a6c', 0, .26, -.24, [-.2, 0, 0]), put(new THREE.PlaneGeometry(.6, .36), label(['HELP?'], '#0a2a22', '#6dffb0', 32, 20, .9), 0, .27, -.21, [-.2, 0, 0]), box(.2, .1, .02, '#e9dfc6', .24, .42, -.24, [-.2, 0, .5]));
const screens = (g, n, y, z) => { const cols = Math.ceil(n / 2), rows = n > 3 ? 2 : 1, k = rows > 1 ? cols : n; for (let i = 0; i < n; i++) { const c = i % k, r = i / k | 0, x = (c - (k - 1) / 2) * .84, m = group(box(.8, .52, .06, '#23202e', 0, 0, 0), plane(.72, .44, label([['WHL', 'BRD', 'ZZZ', 'COF', 'GRY', 'VOL'][i], ['+2.1', '-4.0', '0.0', '+9.3', '+1.7', '?'][i]], '#0a1420', ['#4ae08a', '#ff5a4a', '#8fc4ff', '#ffcf4a'][i % 4], 32, 20, .9), 0, 0, .035)); g.add(at(m, x, y + .42 + r * .56, z, -x * .12), box(.06, .3, .06, '#4a4a5e', x, y + .14, z - .04)); } };
const phone = () => P.phone('#d8324a'), mug = c => group(cyl(.09, .08, .18, 9, c, 0, .09, 0), torus(.05, .015, c, .1, .09, 0, [0, 0, 0], 8));
function bicycle() { const g = group(), m = '#e2374f'; for (const x of [-.5, .5]) g.add(torus(.34, .03, '#17131f', x, 0, 0, [0, 0, 0], 16), cyl(.05, .05, .05, 7, '#c9ccd8', x, 0, 0, [Math.PI / 2, 0, 0])); for (const [a, b] of [[[-.5, 0], [-.18, .42]], [[-.18, .42], [.34, .46]], [[.34, .46], [0, 0]], [[0, 0], [-.18, .42]], [[-.5, 0], [0, 0]], [[.5, 0], [.32, .58]]]) g.add(limb([...a, 0], [...b, 0], .03, .03, m, 5)); g.add(box(.24, .05, .1, '#17131f', -.2, .5, 0), limb([.2, .62, 0], [.42, .6, 0], .025, .025, '#c9ccd8', 5)); return g; }
const wallOf = (map, floor) => group(plane(26, 12, mat('#fff', { map }), 0, 4, -1.7), plane(26, 14, mat('#fff', { map: floor }), 0, 0, 4, [-Math.PI / 2, 0, 0]));
function buildDesk(rank) {
  const g = group(), wood = '#7a4a30'; let top = .87, w = 1.8, lamp = '#ffe2b0';
  if (rank === 1) { // the mop cupboard
    g.add(wallOf(T.brick('#4a3c4a', '#544454', '#2c2230'), T.planks(['#4c3a38', '#54403c', '#463430'], '#2a1c1c')), at(P.crate('#8a5c38', .82), -.42, 0, 0), at(P.crate('#7a5030', .82), .42, 0, .02), box(1.8, .05, .8, '#a87848', 0, .845, 0));
    g.add(at(laptop(), 0, .87, -.1), limb([1.75, .1, -1.1], [1.5, 2.5, -1.5], .03, .03, '#c9a05a', 5), ball(.2, '#e9e4d6', 1.76, .12, -1.05, [1.2, .7, 1], 7, 5), cyl(.3, .22, .42, 10, '#3a7ae0', 2.3, .21, -.7), box(.5, .3, .3, '#ffcf4a', 2.3, .56, -.72)); lamp = '#ffd890';
  }
  if (rank === 2 || rank === 3) {
    w = rank === 2 ? 1.7 : 2.7; g.add(wallOf(T.check('#4a5a74', '#465670'), T.check('#3a3650', '#343048')), at(P.desk(rank === 2 ? 3.2 : 2.9, '#c9b48a', '#6a6a7c'), rank === 2 ? .75 : 0, 0, 0));
    if (rank === 2) g.add(box(.05, .6, 1, '#8a94ac', .92, 1.16, 0), at(mug('#8a5a3a'), 1.9, .87, .1), box(.1, .02, .08, '#c98a4a', 1.4, .88, .2), box(.06, .02, .07, '#c98a4a', 1.55, .88, .3), at(laptop(), 0, .87, -.1)); else { screens(g, 2, .87, -.2); g.add(at(phone(), 1.15, .87, -.1)); }
  }
  if (rank === 4 || rank === 5) {
    w = rank === 4 ? 3 : 3.3; g.add(wallOf(T.brick('#2c3a58', '#324264', '#1c2740'), T.check('#2c2a44', '#28263e')), at(P.desk(rank === 4 ? 3.2 : 3.5, '#3a3a4c', '#23202e'), 0, 0, 0)); screens(g, rank === 4 ? 4 : 6, .87, -.25); g.add(at(phone(), rank === 4 ? 1.3 : 1.5, .87, .1), at(mug('#fffaf0'), rank === 4 ? -1.35 : -1.5, .87, -.1));
    if (rank === 5) g.add(at(bicycle(), -3.5, 2.95, -1.55, 0, 1));
  }
  if (rank === 6) {
    w = 3.4; g.add(wallOf(T.planks(['#5a3322', '#643a26', '#52301f'], '#2e1810'), T.check('#5a2a3a', '#522434')), box(3.8, .12, 1.15, '#8a4a2a', 0, .87, 0), box(1, .82, 1, '#6e3a22', -1.3, .41, 0), box(1, .82, 1, '#6e3a22', 1.3, .41, 0), box(3.4, .6, .06, '#5a2e1a', 0, .5, -.4), at(P.lamp('#2fa36b', 1.5, 1.7), 1.45, 0, -.2), at(phone(), .9, .93, -.2), at(mug('#ffcf4a'), .5, .93, -.2));
    g.add(at(P.windowPit(1.5, 1.8), -3.6, 3, -1.6), box(1.5, .06, .04, '#2a1810', 2.7, .9, -1.5)); top = .93; screens(g, 1, .93, -.3);
  }
  if (rank >= 7) { // far too much
    w = 5; top = 1.05; const gold = GOLD(), marble = '#f3eee6'; g.add(wallOf(T.check('#7a1a34', '#701630'), T.check('#e6ded0', '#2a2438')), box(5.6, .16, 1.5, marble, 0, .97, 0), box(5.7, .06, 1.6, gold, 0, .87, 0));
    for (const x of [-2.3, -.8, .8, 2.3]) g.add(cyl(.16, .24, .78, 8, gold, x, .4, .45), ball(.2, gold, x, .12, .5)); for (const x of [-4.3, 4.6]) g.add(cyl(.32, .36, 5.4, 10, marble, x, 2.7, -1.2), box(.95, .22, .95, gold, x, .11, -1.2));
    g.add(at(phone(), 1.9, 1.05, -.3), ball(.16, '#8b93a8', -1.1, 1.35, -.45), ball(.11, '#8b93a8', -1.0, 1.55, -.4), put(new THREE.ConeGeometry(.04, .12, 5), gold, -.88, 1.54, -.38, [0, 0, -Math.PI / 2]), cyl(.2, .24, .16, 9, gold, -1.1, 1.13, -.45)); // a gold stand for a stone pigeon
    g.add(torus(.7, .05, gold, 0, 4.55, .2, [Math.PI / 2, 0, 0], 16)); for (let i = 0; i < 8; i++) g.add(cyl(.03, .03, .16, 5, '#fffaf0', Math.sin(i * .785) * .7, 4.66, .2 + Math.cos(i * .785) * .7), ball(.05, mat('#ffe9b0', { glow: 2 }), Math.sin(i * .785) * .7, 4.8, .2 + Math.cos(i * .785) * .7, 1, 5, 4));
  }
  return { g: bake(OL(g, true)), top, w, lamp };
}

// ---------- the seven rooms round the desks. Each has its own two colours: [sky, ground, sun, lamp, side light, where it stands]
const LOOK = {
  1: ['#6a7a58', '#3a2a20', '#ffd08a', '#ffb85a', '#5affa0', [-4.6, 1.2, 1]], 2: ['#8aa0b8', '#3a3a44', '#d8f0ff', '#e8f6ff', '#ffb040', [4.6, 3.6, 3]], 3: ['#6a86c8', '#4a3428', '#ffd8a0', '#ffc070', '#5a9aff', [4.4, 3.6, 3]],
  4: ['#5a4ac0', '#1a2a3a', '#a8c0ff', '#5affd8', '#ff3a9a', [-4.8, 3, .4]], 5: ['#d07850', '#2a3a50', '#ffc890', '#ff9a4a', '#3ad8d0', [4.6, 2.4, 2]], 6: ['#8a6a50', '#3a1a14', '#ffd090', '#ffb04a', '#4aa86a', [-4.6, 2.6, .6]], 7: ['#c07090', '#5a2a20', '#ffe6b0', '#ffd070', '#8a5aff', [4.8, 3, .4]],
};
const sign = (lines, bg, ink, w, h, x, y, z, r = 0, glow = .1) => plane(w, h, label(lines, bg, ink, Math.round(w * 40), Math.round(h * 40), glow), x, y, z, [0, 0, r]);
const skyline = (w, h, top, low, lit) => plane(w, h, fitted(crisp(tex(160, 100, x => {
  const g = x.createLinearGradient(0, 0, 0, 100); g.addColorStop(0, top); g.addColorStop(1, low); x.fillStyle = g; x.fillRect(0, 0, 160, 100);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 13; i++) { const a = (i * 37 + k * 19) % 160, b = 9 + (i * 7) % 9, t = 24 + k * 16 + (i * 29 + k * 11) % 34; x.fillStyle = ['#2a2a58', '#1c1c40', '#10122a'][k]; x.fillRect(a, t, b, 100 - t); for (let r = t + 3; r < 97; r += 4) for (let c = a + 2; c < a + b - 1; c += 3) if ((r * 31 + c * 17 + k * 7) % 11 < 3) { x.fillStyle = lit[(r + c) % lit.length]; x.fillRect(c, r, 1, 2); } }
})), .9), 0, 0, 0);
const bars = (w, h, nx, ny, c, z = .05) => [...Array(nx + 1)].map((_, i) => box(.1, h, .14, c, -w / 2 + i * w / nx, 0, z)).concat([...Array(ny + 1)].map((_, i) => box(w + .1, .1, .14, c, 0, -h / 2 + i * h / ny, z)));
/** Everything that is not the desk. Returns the still part, what moves, and update(t). */
function dress(rank) {
  const g = group(), m = group(), ups = [], add = (...a) => g.add(...a), wet = (x0, x1, y0, y1, z, n = 40) => { const r = rain(n, [x0, x1, y0, y1, z, z + .05], '#a8ccff', .5, .4); m.add(r); ups.push(t => { r.position.y = -(t * 3 % .5); }); };
  const steam = (x, y, z) => { const p = [0, 1, 2].map(() => { const b = ball(.07, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .2, depthWrite: false }), x, y, z, 1, 6, 5); b.layers.set(1); b.castShadow = false; m.add(b); return b; }); ups.push(t => p.forEach((b, i) => { const k = (t * .4 + i / 3) % 1; b.position.set(x + Math.sin(t + i * 2) * .06, y + k * .7, z); b.scale.setScalar(.5 + k); b.material.opacity = .28 * (1 - k); })); };
  const blink = (x, y, z, c, f) => { const b = ball(.05, mat(c, { glow: 2.2 }), x, y, z, 1, 5, 4); m.add(b); ups.push(t => { b.visible = Math.sin(t * f + x * 9) > -.2; }); };
  if (rank === 1) { // walls you can touch both of, a hot pipe, a door that lets in the party next door
    for (const x of [-4.7, 5]) add(box(.3, 9, 6, '#4a4038', x, 4, 1)); for (const [y, r, c] of [[4.65, .16, '#a8603a'], [4.3, .09, '#5a7a72']]) add(limb([-5, y, -1.3], [5.4, y, -1.3], r, r, c, 8)); add(limb([-3.9, 0, -1.4], [-3.9, 4.7, -1.4], .13, .13, '#a8603a', 8), torus(.24, .05, '#d8324a', -3.9, 2.5, -1.2, [0, 0, 0], 10));
    add(box(1.9, .07, .55, '#8a6a48', -3.6, 1.55, -1.3)); ['#5ad0ff', '#ff8ac0', '#ffe05a', '#7aff9a'].forEach((c, i) => add(cyl(.12, .14, .42, 8, c, -4.2 + i * .38, 1.8, -1.3), cyl(.05, .07, .13, 6, '#fffaf0', -4.2 + i * .38, 2.07, -1.3)));
    add(box(1.5, 3.3, .1, '#3a2a24', 3.9, 1.65, -1.6), box(.24, 3.1, .12, mat('#ffb050', { glow: 1.8 }), 3.3, 1.6, -1.52), ball(.08, GOLD(), 3.65, 1.55, -1.45, 1, 6, 5)); m.add(sign(['STAFF', 'ONLY'], '#e9dfc6', '#a82234', 1, .62, 4, 2.45, -1.52, .06));
    m.add(sign(['EMPLOYEE', 'OF THE', 'CUPBOARD'], '#ffcf4a', '#2a2030', 1.4, .85, -3.2, 3.35, -1.62, -.05)); add(cyl(.42, .34, .1, 12, '#6fa8b8', 1.05, .05, 2.3), P.papers(9, -3, 3, .8, 3));
    const b = group(limb([0, 0, 0], [0, -1.15, 0], .015, .015, '#17131f', 4), ball(.15, mat('#ffe9a8', { glow: 3 }), 0, -1.25, 0, 1, 8, 6), beam([0, -1.2, 0], [0, -4.6, 0], .15, 2.4, '#ffc870', .16)); b.position.set(.2, 5.2, .7); m.add(b); ups.push(t => { b.rotation.z = Math.sin(t * 1.3) * .09; });
    const d = ball(.05, mat('#8fd8ff', { glow: .8 }), -3, 4, -1.1, [.8, 1.4, .8], 5, 4); m.add(d); ups.push(t => { d.position.y = 4.2 - (t * .7 % 1) ** 2 * 4.2; });
  }
  if (rank === 2) { // Colin is behind the partition, and so is most of the desk
    for (const x of [-4.6, 0, 4.6]) add(box(4.4, 1.9, .14, '#5f7898', x, .95, -1.35), box(4.5, .1, .2, '#c9ccd8', x, 1.93, -1.35)); for (const x of [-3, 3]) add(box(3, .12, .5, mat('#e8f8ff', { glow: 1.6 }), x, 5.05, -.6));
    add(box(.06, .015, 5, '#d8324a', .92, .02, 2), box(.07, .03, 1, '#d8324a', .92, 1.48, 0)); m.add(sign(["COLIN'S", 'SIDE ->'], '#d8c8a0', '#a82234', 1.5, .7, 3.45, 1.35, -1.26, -.04), sign(['YOURS'], '#ffcf4a', '#2a2030', .95, .34, -.1, 1.5, -1.26, .05), sign(['40 YEARS OF', 'COLIN'], '#2c4a6a', '#ffe06a', 2, .7, -3.9, 3.35, -1.62, 0));
    for (let i = 0; i < 9; i++) add(box(.62, .07, .46, i % 2 ? '#fffaf0' : '#d8b98a', 2.2, .91 + i * .075, -.15, [0, i * .7, 0])); const c = group(ball(.42, '#d8a07a', 0, 0, 0, 1, 9, 7), ball(.44, '#8a7a6a', 0, .1, -.05, [1.02, .85, 1], 9, 6), box(.2, .06, .05, '#17131f', -.16, .07, .4), box(.2, .06, .05, '#17131f', .16, .07, .4)); c.position.set(3.6, 1.9, -1.9); m.add(OL(c)); ups.push(t => { c.position.y = 1.86 + Math.max(0, Math.sin(t * .6)) * .42; });
    add(box(.9, 1.2, .8, '#8a94ac', -4.4, .6, -.6), box(.3, .05, .04, '#2a2030', -4.4, .85, -.18), box(.3, .05, .04, '#2a2030', -4.4, .4, -.18)); steam(1.9, 1.1, .1);
  }
  if (rank === 3) { // every note on the wall is for Colin
    const w = skyline(3.2, 2.5, '#101c48', '#3a5aa0', ['#ffcf6a', '#fff0c0']); w.position.set(-3.7, 3.1, -1.6); m.add(w); add(at(group(...bars(3.2, 2.5, 2, 2, '#d8cdb0')), -3.7, 3.1, -1.6), box(3.6, .14, .5, '#d8cdb0', -3.7, 1.8, -1.45)); wet(-5.2, -2.2, 2, 4.4, -1.45);
    ['FOR COLIN', 'COLIN?', 'RING HIM', 'COLIN!', 'COLIN X3', 'WHO?'].forEach((q, i) => m.add(sign([q], ['#ffe06a', '#ff9ac0', '#8fe0ff'][i % 3], '#2a2030', 1.3, .46, 3 + (i % 2) * 1.45, 1.0 + (i / 2 | 0) * .56, -1.6, ((i * 5) % 7 - 3) * .03)));
    add(box(1, 2, .8, '#6a7a8a', -4.6, 1, -.7), ...[.4, 1, 1.6].flatMap(y => [box(.86, .5, .04, '#8494a4', -4.6, y, -.28), box(.3, .06, .06, '#2a2030', -4.6, y + .1, -.24)]), cyl(.22, .16, .3, 8, '#c96a4a', 2.35, .15, .9), limb([2.35, .3, .9], [2.6, .95, 1], .03, .02, '#8a7a3a', 5), ball(.12, '#a8923a', 2.66, .9, 1, [1.4, .5, 1], 6, 5));
    const l = [0, 1, 2].map(i => { const a = torus(.2 + i * .12, .018, mat('#ffcf4a', { glow: 2 }), 1.15, 1.25, .1, [0, 0, .8], 8, 1.6); m.add(a); return a; }); ups.push(t => l.forEach((a, i) => { a.visible = t % 3 < 1.4 && Math.sin(t * 16 - i) > 0; })); add(P.papers(18, -4, 4, .9, 3));
  }
  if (rank === 4) { // a machine room with a chair in it
    for (const x of [-4.5, -3.4, 3.3, 4.4]) { add(box(1, 3.3, .8, '#1a1c30', x, 1.65, -1.2)); for (let i = 0; i < 6; i++) { add(box(.86, .38, .05, '#2c3050', x, .4 + i * .5, -.78)); if (i % 2) blink(x + .3, .4 + i * .5, -.73, ['#5affb0', '#ff4a8a', '#5ac8ff'][i % 3], 5 + i); else add(box(.4, .05, .06, mat('#5affd8', { glow: 1.3 }), x - .15, .4 + i * .5, -.76)); } }
    for (let i = 0; i < 9; i++) { const a = -5 + i * 1.2; add(limb([a, 5.2, -1], [a + .6, 4.45 - i % 3 * .15, -1], .045, .045, ['#ff4a8a', '#3ad8ff', '#ffcf4a'][i % 3], 5), limb([a + .6, 4.45 - i % 3 * .15, -1], [a + 1.2, 5.2, -1], .045, .045, ['#ff4a8a', '#3ad8ff', '#ffcf4a'][i % 3], 5)); }
    for (let i = 0; i < 6; i++) add(box(.8, .09, .8, i % 2 ? '#d8b98a' : '#c4401a', 2.35, .05 + i * .1, 1.1, [0, i * .3, 0])); m.add(sign(['DO NOT', 'UNPLUG'], '#ffcf4a', '#2a2030', 1.15, .62, -3.95, 3.75, -1.1, .05)); add(limb([-1.4, .03, .6], [-4, .03, 2.4], .05, .05, '#ff4a8a', 5), limb([1.2, .03, .6], [3.6, .03, 2], .05, .05, '#3ad8ff', 5));
  }
  if (rank === 5) { // a loft with a sunrise nobody has looked at
    const w = skyline(5.6, 3.5, '#4a2a6a', '#ff8a5a', ['#ffe0a0', '#ff9a5a']); w.position.set(3.6, 2.9, -1.62); m.add(w); add(at(group(...bars(5.6, 3.5, 4, 3, '#23202e')), 3.6, 2.9, -1.6)); add(at(P.bag('#d8324a', 1.3, 1.3, 5), 3.7, 0, .1), box(2.2, .16, .9, '#23202e', -4, .08, -.6), box(.1, 1.3, .1, '#8f94a8', -4.9, .7, -.9), box(.1, .5, .8, '#5a6078', -4.9, 1.4, -.6));
    m.add(sign(['BIKE: 0 KM'], '#ffcf4a', '#2a2030', 1.4, .4, -3.5, 2.2, -1.6), sign(['NOT A', 'COAT RACK'], '#fffaf0', '#a82234', 1.3, .62, -4.75, 2.75, -1.6)); m.add(beam([-3.5, 5.2, .5], [-3.5, 2.6, -1.4], .1, .9, '#ffe0b0', .25)); steam(-1.5, 1.1, -.1);
  }
  if (rank === 6) { // the hinges are still there
    add(box(.2, 3.9, .3, '#3a1c10', 2.8, 1.95, -1.5), box(.2, 3.9, .3, '#3a1c10', 4.7, 1.95, -1.5), box(2.2, .24, .34, '#3a1c10', 3.75, 3.95, -1.5), box(1.7, 3.8, .04, mat('#ffd890', { glow: .7 }), 3.75, 1.9, -1.62)); for (const y of [.8, 2.9]) add(box(.12, .3, .1, GOLD(), 2.95, y, -1.32)); m.add(sign(['DOOR', 'WAS HERE'], '#fffaf0', '#2a2030', 1.2, .6, 3.75, 1.5, -1.55, -.06));
    add(box(1.9, 1.9, .5, '#4a2414', -4.1, .95, -1.35)); for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) add(box(.14, .55 + (i * 3 % 4) * .05, .3, ['#a8323e', '#2f6a5a', '#c9983a', '#3a4a8a'][(i + r) % 4], -4.8 + i * .18, .45 + r * .85, -1.08)); add(cyl(2.6, 2.6, .03, 20, '#a8323e', 0, .02, 1.3), cyl(2.3, 2.3, .035, 20, '#d8a04a', 0, .025, 1.3), cyl(2.15, 2.15, .04, 20, '#7a1a34', 0, .03, 1.3)); wet(-4.3, -2.9, 2.2, 3.8, -1.45, 24); steam(.5, 1.15, -.2);
  }
  if (rank >= 7) { // curtains, a view, and a bull with the price still on
    const w = skyline(9.4, 3.7, '#1a1048', '#a04a8a', ['#ffe08a', '#ff8ac0', '#8fe0ff']); w.position.set(0, 3.1, -1.64); m.add(w); add(at(group(...bars(9.4, 3.7, 6, 1, '#c9983a')), 0, 3.1, -1.64)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(cyl(.2, .3, 4.9, 7, i % 2 ? '#a81a3a' : '#d8324a', s * (5.6 - i * .34), 2.6, -1.0 + i % 2 * .1)); add(box(13, .55, .5, '#a81a3a', 0, 5.15, -1), box(13, .08, .55, GOLD(), 0, 4.86, -1));
    const b = group(ball(.62, '#5a3020', 0, 1.25, 0, [1.55, .95, .9], 10, 8), ball(.4, '#6a3a26', -.95, 1.6, .1, 1, 9, 7), ball(.2, '#d8a07a', -1.25, 1.48, .16, [1, .8, 1], 7, 5), ball(.06, '#fff', -1.12, 1.74, .4, 1, 6, 5)); for (const x of [-.55, .55]) for (const z of [-.25, .25]) b.add(cyl(.12, .1, .8, 6, '#4a2418', x, .5, z)); for (const s of [-.3, .5]) b.add(limb([-.95, 1.85, s], [-1.1, 2.2, s * 1.4], .08, .02, '#fffaf0', 6)); b.add(cyl(1.1, 1.2, .14, 12, GOLD(), 0, .07, 0)); add(at(b, 4.0, 0, .3, 0, .95)); m.add(sign(['SALE', '9.99'], '#fffaf0', '#a82234', .8, .55, 3.9, .98, 1.05, .12));
    add(box(3.4, .02, 6, '#a81a3a', 0, .02, 3), box(.1, .03, 6, GOLD(), -1.7, .02, 3), box(.1, .03, 6, GOLD(), 1.7, .02, 3)); wet(-4.4, 4.4, 1.6, 4.7, -1.5, 60);
  }
  return { g: bake(OL(g, true)), m, update: t => ups.forEach(f => f(t)) };
}

export function createDesk(ctx, { tab: first = 0 } = {}) {
  const { save, sfx } = ctx, rank = Math.max(1, Math.min(7, ctx.rank || 1)), scene = new THREE.Scene(), hot = [], camera = cam(30, [0, 2.7, 10.4], [0, 1.95, 0]), d = dataOf(save);
  const arrivals = post(save, 3); if (arrivals) save.put(arrivals.change); // nothing waits in the pipe while you are sitting here
  const desk = buildDesk(rank), mine = keepsakes(save), zoo = collected(save), won = TROPHIES.filter(t => hasTrophy(save, t)).length;
  const set = dress(rank), look = LOOK[rank];
  scene.add(desk.g, new THREE.HemisphereLight(look[0], look[1], 1.5), sun(look[2], 1.35, [-4, 8, 8], [0, 1, 0], 8, 1024), point(look[3], 26, .3, 3.6, 1.8), point(look[4], 26, ...look[5]), set.g, set.m, specks(24, [-4, 4, .5, 4, 0, 3], ['#ffe9b0'], .03, .5), pool(0, .03, 1.2, 2.4, '#ffcf80', .2));
  // two shelves for the zoo, one for the cups
  const shelves = group(), shelfCol = rank >= 7 ? '#c9983a' : rank === 6 ? '#8a4a2a' : '#8a5c38';
  if (zoo.length) { shelves.add(box(4.6, .07, .5, shelfCol, 0, 2.55, -1.4)); if (zoo.some(t => t.id >= 8)) shelves.add(box(4.6, .07, .5, shelfCol, 0, 3.15, -1.4)); }
  if (won) shelves.add(box(4.6, .07, .4, shelfCol, 0, 3.75, -1.4)); for (let i = 0; i < Math.min(12, Math.ceil(won / 4)); i++) shelves.add(at(cup(), (i - (Math.min(12, Math.ceil(won / 4)) - 1) / 2) * .37, 3.785, -1.35));
  const gap = rank >= 7 ? .37 : .42, fits = Math.min(13, Math.floor(desk.w / gap)), extra = Math.max(0, mine.length - fits), LONG = 2.05; if (extra) shelves.add(box(4.6, .07, .5, shelfCol, 0, LONG, -1.4)); // what will not fit on the desk goes on a long shelf under the zoo
  scene.add(bake(OL(shelves, true)));
  zoo.forEach(t => scene.add(at(toy(t.id), ((t.id % 8) - 3.5) * .56, (t.id < 8 ? 2.59 : 3.19), -1.32, .1, .3)));
  mine.forEach((k, i) => { const j = i - fits, m = gift(k.who), n = Math.min(fits, mine.length); m.scale.setScalar(.62); m.position.set(...(i < fits ? [rank < 3 ? [-.78, .78, -.46, .46][i] : (i - (n - 1) / 2) * gap, desk.top + .01, .3] : [(j - (extra - 1) / 2) * .5, LONG + .04, -1.3])); scene.add(m); });
  const hero = make(ctx.hero, { pose: 'hips' }); hero.root.position.set(-Math.max(1.75, desk.w / 2 + .85), 0, .5); hero.root.rotation.y = .35; scene.add(hero.root);
  for (const [id, m] of deskTreats(save)) scene.add(id === 'throne' ? at(m, hero.root.position.x - .5, 0, -.75, .3, 1.25) : at(m, desk.w / 2 + (rank === 2 ? 1.95 : rank === 7 ? -1.1 : .75), 0, rank === 7 ? -1.1 : -.45, 0, rank === 7 ? 1.4 : 1.15));

  let tab = first, pos = TABS.map(() => 0), open = null, retell = null, choice = 0, answer = null, slide = first ? 1 : 0, show = null, shown = '', age = 0;
  let mailList = inbox(save); const slips = tickets(save), pals = friends(save), cur = () => pos[tab];
  const count = () => [0, mailList.length, PEOPLE.length, TICKETS.length, PEOPLE.length][tab];
  /** The chosen gift, large, in front of the desk. */
  function spotlight() {
    const k = tab === 2 && heard(save, PEOPLE[cur()]) >= 4 ? PEOPLE[cur()] : ''; if (k === shown) return; shown = k;
    if (show) { free(show); scene.remove(show); show = null; } if (k) { show = gift(k); show.scale.setScalar(2.1); show.position.set(.35, 1.35, 3.2); scene.add(show); }
  }
  const flip = n => { tab = (n + TABS.length) % TABS.length; open = retell = answer = null; age = 0; sfx('paper'); spotlight(); };
  const move = n => { const to = Math.max(0, Math.min(count() - 1, n)); if (to !== cur()) { pos[tab] = to; sfx('move'); spotlight(); } };
  function readMail(i) { pos[1] = i; open = mailList[i]; answer = null; choice = 0; sfx('paper'); if (open.fresh) { save.put(opened(save, open.id)); mailList = inbox(save); } }
  function nextMail() { const i = mailList.findIndex(m => m.fresh); if (i >= 0) readMail(i); else { open = null; sfx('back'); } }
  function reply(i) { choice = i; answer = solve(save, open.id, i); if (!answer) return; save.put(answer.change); mailList = inbox(save); open = mailList.find(m => m.id === open.id); if (answer.miss) ctx.miss?.(answer.miss); sfx(answer.right ? 'coin' : 'whiff'); hero.play(answer.right ? [['cheer', .15], ['cheer', .5]] : [['shrug', .15], ['shrug', .5]], 'hips'); }
  function tell(n) { const k = PEOPLE[pos[4]]; if (n > heard(save, k)) { retell = null; sfx('back'); } else { retell = { k, n }; sfx('paper'); } }
  function confirm() {
    if (tab === 0) return flip(1);
    if (tab === 1) { if (!open) { if (mailList.length) readMail(cur()); return; } if (open.ask && !open.solved) return reply(choice); return nextMail(); }
    if (tab === 4) { if (retell) return tell(retell.n + 1); if (heard(save, PEOPLE[cur()])) tell(1); else sfx('whiff', { vol: .5 }); return; }
    move(cur() + 1 < count() ? cur() + 1 : 0);
  }
  const scr = {
    scene, camera, bg: '#120e1e', grade: { exposure: 1.15, vignette: .38 }, hot, confirm,
    back() { if (open) { open = null; sfx('back'); } else if (retell) { retell = null; sfx('back'); } else ctx.exit(); return true; },
    press(code) {
      const s = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[code], v = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code], n = /^(?:Digit|Numpad)([1-5])$/.exec(code), asking = open?.ask && !open.solved;
      if (asking && n && n[1] <= 3) { reply(n[1] - 1); return true; } if (asking && v) { choice = (choice + v + 3) % 3; sfx('move'); return true; }
      if (n) { flip(n[1] - 1); return true; } if (s) { flip(tab + s); return true; } if (v && open) { readMail((cur() + v + mailList.length) % mailList.length); return true; } if (v && !retell && count()) move(cur() + v); return !!v;
    },
    update(dt, t, beat) {
      age += dt; slide = lerp(slide, tab ? 1 : 0, 1 - Math.exp(-7 * dt)); camera.position.set(slide * 2.3 + (1 - slide) * .25, 2.7 - slide * .1, 10.4 - slide * .5); camera.lookAt(slide * 2.3 + (1 - slide) * .25, 1.95, 0);
      set.update(t); hero.nodBeat = .7; hero.update(dt, t, beat?.phase || 0); if (show) show.rotation.y = Math.sin(t * .9) * .7;
    },
    draw(x) {
      hot.length = 0; let X = 6; const fresh = unread(save);
      TABS.forEach((s, i) => { const name = i === 1 && fresh ? `${s} (${fresh})` : s, w = width(name) + 18; dark(x, X, 5, w, 15, i === tab ? '#ffcf4a' : '#4b4362'); key(x, String(i + 1), X + 2, 7); text(x, name, X + 15, 15, { col: i === tab ? '#ffe06a' : i === 1 && fresh ? '#8affc0' : '#cdbff2' }); hot.push({ x: X, y: 5, w, h: 15, act: () => flip(i) }); X += w + 3; });
      const asking = open?.ask && !open.solved; [front, mailPage, giftPage, slipPage, palPage][tab](x);
      let k = 6; if (!asking) k += chip(x, hot, 'LEFT RIGHT', 'TURN', k, 203, () => flip(tab + 1), '#d9cfee') + 4; if (count() > 1 && !retell) k += chip(x, hot, 'UP DOWN', asking ? 'CHOOSE' : 'LOOK', k, 203, () => (asking ? scr.press('ArrowDown') : move((cur() + 1) % count())), '#d9cfee') + 4;
      const go = tab === 0 ? (fresh ? 'READ THE POST' : 'THE POST') : tab === 1 ? (asking ? 'ANSWER' : open ? (fresh ? 'NEXT LETTER' : 'DONE') : mailList.length ? 'OPEN' : '') : tab === 4 ? (retell ? 'GO ON' : heard(save, PEOPLE[cur()]) ? 'HEAR IT AGAIN' : '') : 'NEXT';
      if (go) chip(x, hot, 'ENTER', go, k, 203, confirm); const out = open || retell ? 'BACK' : 'LEAVE', w = width('Q') + width(out) + 19; chip(x, hot, 'Q', out, 394 - w, 203, scr.back, '#d9cfee');
    },
    get peek() { return { tab, open, retell, pos: cur(), mail: mailList }; },
  };

  // ---------- the sheets of paper
  const L = SHEET.x + 9, R = SHEET.x + SHEET.w - 9, wide = SHEET.w - 18, say = (x, s, a, b, col = C.ink) => text(x, s, a, b, { f: 'txt', col });
  const para = (x, s, y, col, max = wide) => { for (const l of wrap(s, max)) { say(x, l, L, y, col); y += 11; } return y; }, sheet = (x, head, col = C.red) => ticket(x, SHEET.x, SHEET.y, SHEET.w, SHEET.h, { head, headCol: col });
  const row = (x, y, i) => { if (i === cur()) rect(x, 'rgba(255,206,70,.75)', L - 4, y - 9, wide + 8, 12); hot.push({ x: L - 4, y: y - 10, w: wide + 8, h: 13, act: () => { if (i === cur()) confirm(); else move(i); } }); };
  function front(x) {
    const [name, line] = DESKS[rank - 1], rows = wrap(line, 100), w = Math.max(width(name) + 14, ...rows.map(l => width(l, 'txt') + 14)), X = 394 - w; // the wall to the right of the shelves
    ticket(x, X, 25, w, 21 + rows.length * 11, { head: name }); rows.forEach((l, i) => say(x, l, X + 7, 48 + i * 11));
    let a = 6; [`GIFTS ${mine.length}/${PEOPLE.length}`, `TICKETS ${slips.length}/${TICKETS.length}`, `DESK ZOO ${zoo.length}/${TOYS.length}`, `CUPS ${won}/${TROPHIES.length}`].forEach((s, i) => { a += tape(x, s, a, 187, { col: ['#ffb627', '#f3e6c4', '#8fd8ff', '#ffcf4a'][i] }) + 4; });
  }
  function mailPage(x) {
    if (open) return letterPage(x); sheet(x, `POST: ${mailList.length} LETTER${mailList.length === 1 ? '' : 'S'}`); const n = 7, from = Math.max(0, Math.min(mailList.length - n, cur() - 3));
    if (!mailList.length) return para(x, 'Nothing yet. Post arrives while you are out fighting. Go and do something worth writing about.', SHEET.y + 28, PENCIL);
    mailList.slice(from, from + n).forEach((m, j) => { const y = SHEET.y + 24 + j * 21, i = from + j; if (i === cur()) rect(x, 'rgba(255,206,70,.75)', L - 4, y - 9, wide + 8, 21); hot.push({ x: L - 4, y: y - 9, w: wide + 8, h: 21, act: () => readMail(i) }); text(x, m.from, L + 8, y, { col: m.fresh ? RED : PENCIL }); if (m.ask) text(x, m.solved === 'right' ? 'SOLVED' : m.solved ? 'READ THE WHY' : 'PUZZLE', R, y, { align: 'right', col: m.solved === 'right' ? GREEN : '#7a22a8' }); if (m.fresh) rect(x, RED, L, y - 6, 5, 5); say(x, m.subject, L + 8, y + 10, m.fresh ? C.ink : PENCIL); });
    if (from > 0) text(x, '^', R + 5, SHEET.y + 20, { col: RED }); if (from + n < mailList.length) text(x, 'v', R + 5, SHEET.y + SHEET.h - 6, { col: RED });
  }
  function letterPage(x) {
    const q = open.ask; sheet(x, `FROM: ${open.from}`, '#23405a'); let y = para(x, open.subject, SHEET.y + 23, RED) + 3; y = para(x, open.body, y, C.ink) + 2; if (!q) return;
    if (open.solved) { rect(x, open.solved === 'right' ? GREEN : RED, L, y - 7, wide, 1); y = para(x, `${open.solved === 'right' ? 'Right!' : 'No.'} ${answer?.right ? '3 coins. ' : ''}It is: ${q.choices[q.right]}.`, y + 5, open.solved === 'right' ? GREEN : RED) + 1; para(x, q.why, y, PEN); return; }
    if (y + 11 * wrap(q.q, wide).length + 42 <= SHEET.y + SHEET.h) y = para(x, q.q, y + 2, PEN); y += 1;
    q.choices.forEach((c, i) => { const Y = y + i * 13; if (i === choice) rect(x, 'rgba(255,206,70,.85)', L - 4, Y - 9, wide + 8, 13); key(x, String(i + 1), L, Y - 8); say(x, c, L + 16, Y + 1, C.ink); hot.push({ x: L - 4, y: Y - 9, w: wide + 8, h: 13, act: () => reply(i) }); });
  }
  function giftPage(x) {
    sheet(x, `GIVEN TO YOU: ${mine.length} OF ${PEOPLE.length}`, '#7a3a1a'); PEOPLE.forEach((k, i) => { const y = SHEET.y + 21 + i * 10, got = heard(save, k) >= 4; if (i === cur()) rect(x, 'rgba(255,206,70,.75)', L - 4, y - 8, wide + 8, 10); hot.push({ x: L - 4, y: y - 8, w: wide + 8, h: 10, act: () => move(i) }); text(x, got ? ARCS[k].gift.name : '? ? ?', L, y, { col: got ? C.ink : PENCIL }); });
    const k = PEOPLE[cur()], got = heard(save, k) >= 4; para(x, got ? `${ARCS[k].gift.line} From ${title(nameOf(k))}.` : `From ${title(nameOf(k))}, when you have heard the whole story.`, SHEET.y + 154, got ? GREEN : PENCIL);
  }
  const title = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase());
  function slipPage(x) {
    sheet(x, `FRIDAY 9 OCTOBER 1998: ${slips.length} OF ${TICKETS.length}`, '#2f5a4a'); TICKETS.forEach((s, i) => { const a = L + (i % 7) * 31, b = SHEET.y + 18 + (i / 7 | 0) * 19, got = slips.includes(s); rect(x, i === cur() ? RED : '#b9a67c', a - 1, b - 1, 28, 17); rect(x, got ? '#fffaf0' : '#dccda0', a, b, 26, 15); text(x, got ? String(s.id) : '?', a + 13, b + 11, { align: 'center', col: got ? PEN : PENCIL }); hot.push({ x: a, y: b, w: 28, h: 17, act: () => move(i) }); });
    const s = TICKETS[cur()], y = SHEET.y + 64; if (!slips.includes(s)) { para(x, slips.length ? 'Not found yet. They turn up on the hall floor, one at a time, as you train. Look for the glow.' : 'Old order tickets turn up on the hall floor, one at a time, as you train. Look for the glow.', y + 14, PENCIL); return; }
    rect(x, 'rgba(40,30,20,.3)', L + 5, y + 2, wide - 8, 96); rect(x, '#fff6da', L + 3, y, wide - 8, 96); rect(x, '#d8324a', L + 3, y, 4, 96); text(x, s.time, L + 14, y + 19, { f: 'big', col: RED }); text(x, `SIGNED: ${s.by}`, R - 12, y + 17, { align: 'right', col: PENCIL }); wrap(s.text, wide - 30).forEach((l, i) => say(x, l, L + 14, y + 38 + i * 12, PEN));
  }
  function palPage(x) {
    if (retell) { const { k, n } = retell; sheet(x, `${nameOf(k)}: ${n} OF 4`, '#5a2a7a'); let y = SHEET.y + 25; for (const l of ARCS[k].chapters[n - 1].lines) y = para(x, l, y, C.ink) + 4; return; }
    sheet(x, 'WHO HAS TOLD YOU WHAT', '#5a2a7a'); pals.forEach((p, i) => { const y = SHEET.y + 21 + i * 10; if (i === cur()) rect(x, 'rgba(255,206,70,.75)', L - 4, y - 8, wide + 8, 10); hot.push({ x: L - 4, y: y - 8, w: wide + 8, h: 10, act: () => (i === cur() ? confirm() : move(i)) }); text(x, nameOf(p.who), L, y, { col: p.heard ? C.ink : PENCIL }); if (p.ready) text(x, 'WANTS A WORD', R - 50, y, { align: 'right', col: RED }); for (let j = 0; j < 4; j++) { rect(x, C.ink, R - 40 + j * 10, y - 7, 8, 7); rect(x, j < p.heard ? '#ffb627' : '#e2cf9f', R - 39 + j * 10, y - 6, 6, 5); } });
    const p = pals[cur()]; para(x, p.ready ? `${title(nameOf(p.who))} has something to tell you. ${p.who === 'bidwell' ? 'Go down to the basement.' : 'Go and say hello.'}` : p.hint ? `Next: ${p.hint}.` : 'You have heard it all. ENTER to hear it again.', SHEET.y + 154, p.hint ? PEN : GREEN);
  }
  spotlight(); return scr;
}
