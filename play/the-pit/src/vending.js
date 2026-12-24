// The vending machine, and everything that comes out of it: clothes for you, repairs for the hall, tapes, snacks and capsule toys.
// What things cost and what buying does is in goals.js. Here: how they look.  wear(), prop(), SPOTS and toy() are used elsewhere too.
import { THREE, V, T, mat, box, cyl, ball, torus, limb, plane, put, group, at, OL, bake, tex, fitted, point, spot, sun, pool, specks, cam, project,
  clamp, lerp, free, fx, reflect } from './kit.js';
import { torso } from './rig.js';
import { cat } from './title.js';
import { make } from './cast.js';
import * as P from './props.js';
import { text, ticket, key, dark, bubble, wrap, width, rect, C } from './hud.js';
import { TOUCH } from './touch.js';
import { treat } from './treats.js';
import { SHOP, TOYS, CAPSULE, buy, toggleWear, capsule, collected, owns, worn, dice, dataOf } from './goals.js';

// ---------- one person talking, a line at a time, with a voice. Shared by the machine, the roof, the notebook and the Film Room.
export function chatter(ctx, who, speed = 38) {
  let lines = [], i = 0, n = 0, then = null;
  const line = () => lines[i] || '';
  return {
    get busy() { return i < lines.length; }, get typing() { return n < line().length; },
    say(what, after = null) { lines = [what].flat(); i = 0; n = 0; then = after; },
    /** Enter: finish the line, then the next one. Returns false if nobody was talking. */
    next() {
      if (i >= lines.length) return false;
      if (n < line().length) { n = line().length; return true; }
      i++; n = 0; ctx.sfx('select', { vol: .5 });
      if (i >= lines.length) { const f = then; then = null; f?.(); }
      return true;
    },
    update(dt) {
      if (n >= line().length || !dt) return;
      const from = n; n = Math.min(line().length, n + dt * speed); ctx.audio.speak?.(who, line(), from, n, { vol: .85 });
    },
    draw(x, X, Y, tx, ty, max = 170) { if (line()) bubble(x, wrap(line(), max), X, Y, tx, ty, { shown: n }); },
  };
}
/** A key and what it does, in a dark box that can be clicked. Returns its width. */
export function chip(x, hot, k, label, X, Y, act, col = '#fff') {
  if (TOUCH.chip(k, label)) return 0;
  const w = Math.ceil(width(k) + width(label)) + 19;
  dark(x, X, Y, w, 18); const n = key(x, k, X + 4, Y + 3); text(x, label, X + n + 8, Y + 12, { col });
  hot.push({ x: X, y: Y, w, h: 18, act }); return w;
}

// ---------- clothes. add: extra parts for the head or body. to: changes to the recipe. bare: x parts that would poke through.
const front = (paint) => () => torso(x => { const r = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); }; paint(r); });
const shell = (r, c, cut = .46, tilt = -.3) => put(new THREE.SphereGeometry(r, 12, 7, 0, Math.PI * 2, 0, Math.PI * cut), c, 0, 0, 0, [tilt, 0, 0]);
const robe = (main, dark_, trim, stars) => ({
  top: main, sleeve: main, cuff: trim, belt: 0, short: 0, x: [],
  topTex: front(r => {
    r(main, 0, 0, 64, 32); r(dark_, 31.6, 20, .9, 12); r('#fff4dc', 27, 0, 10, 2); r('#fff4dc', 28.5, 2, 7, 3); r('#fff4dc', 30, 5, 4, 4);
    for (let j = 0; j < 44; j++) { const k = (44 - j) * .19; r(trim, 30.6 - k, j / 2, 2.6, .6); r(trim, 30.8 + k, j / 2, 2.6, .6); }
    if (stars) for (let i = 0; i < 16; i++) { const a = (i * 23) % 62, b = (i * 13) % 30; r('#ffe9a0', a, b + .6, 1.8, .6); r('#ffe9a0', a + .6, b, .6, 1.8); }
  }),
});
/** The part of a robe below the sash: flared, with a gold hem, deep enough front to back that a boxer's stance stays inside it. */
const skirts = (main, trim, sash, stars) => ({ body, w }) => {
  const s = cyl(.29 * w, .405 * w, .44, 12, main, 0, -.2, 0), h = cyl(.408 * w, .418 * w, .065, 12, trim, 0, -.42, 0), b = cyl(.292 * w, .292 * w, .12, 12, sash, 0, .03, 0); s.scale.z = h.scale.z = 1.04; b.scale.z = .86; body.add(s, h, b);
  body.add(ball(.07, sash, .06, .02, .26 * w, [1.2, .9, .8], 7, 5), limb([.05, 0, .27 * w], [.02, -.28, .4 * w], .035, .045, sash, 5), limb([.08, 0, .27 * w], [.15, -.23, .37 * w], .035, .045, sash, 5));
  if (stars) for (let i = 0; i < 9; i++) { const a = i * .7 + .35, y = -.1 - (i % 3) * .1, q = (.29 + (.02 - y) / .44 * .115) * w + .004; body.add(box(.05, .05, .012, mat('#ffe9a0', { glow: .5 }), Math.sin(a) * q, y, Math.cos(a) * q * 1.04, [0, a, .78])); }
};
/** Flat hair for under a hat: the same cap and sideburns as in rig.js, without the fringe that would poke through. */
const hatHair = col => ({ head, r }) => { const m = mat(col); head.add(put(new THREE.SphereGeometry(r * 1.05, 12, 7, 0, Math.PI * 2, 0, Math.PI * .44), m, 0, 0, 0, [-.36, 0, 0])); for (const s of [1, -1]) head.add(box(.05, .2, .1, m, s * r * .97, .06, .1, [0, 0, s * .06])); };
/** A small pigeon, s about 1 for hat size. */
export const bird = (s, col = '#8b93a8') => group(
  ball(.2 * s, col, 0, .14 * s, 0, [.85, .8, 1.25], 9, 7), ball(.115 * s, '#7c86a0', 0, .36 * s, .17 * s, 1, 8, 6), cyl(.08 * s, .11 * s, .1 * s, 8, '#3aa78a', 0, .26 * s, .13 * s),
  put(new THREE.ConeGeometry(.035 * s, .11 * s, 5), '#3a3648', 0, .35 * s, .31 * s, [Math.PI / 2, 0, 0]), box(.14 * s, .04 * s, .24 * s, '#4b5268', 0, .15 * s, -.28 * s, [.3, 0, 0]),
  ...[1, -1].map(k => ball(.028 * s, '#ff8a2a', k * .085 * s, .39 * s, .24 * s, 1, 5, 4)));
const WEAR = {
  cone: { slot: 'hat', add: ({ head, r }) => { const k = r * .56, o = '#ff6a1a'; head.add(box(r * 2.0, .055, r * 2.0, '#e8551a', 0, k, -.02), cyl(r * .86, r * .9, .06, 12, o, 0, k + .05, -.02), cyl(.045, r * .8, .82, 12, o, 0, k + .46, -.02), ...[[.26, .17], [.56, .11]].map(([d, h]) => cyl(r * .8 - (d + h) * .315 + .013, r * .8 - d * .315 + .013, h, 12, '#fffaf0', 0, k + .05 + d + h / 2, -.02))); } },
  bobble: { slot: 'hat', add: ({ head, r }) => { const tilt = [-.2, 0, 0]; head.add(put(new THREE.SphereGeometry(r * 1.17, 14, 8, 0, Math.PI * 2, 0, Math.PI * .44), '#3a7ae0', 0, .01, 0, tilt)); const band = (y, h, c, k) => { const g = group(cyl(r * k, r * (k + .03), h, 16, c, 0, y, 0)); g.rotation.set(...tilt); head.add(g); }; band(r * .3, .13, '#fffaf0', 1.18); band(r * .62, .05, '#e2374f', 1.035); band(r * .78, .04, '#fffaf0', .93);
    for (let i = 0; i < 16; i += 2) { const a = i * Math.PI / 8, y = r * .3; const m = box(.035, .125, .03, '#d8cdb8', Math.sin(a) * r * 1.19, y, Math.cos(a) * r * 1.19, [0, a, 0]), g = group(m); g.rotation.set(...tilt); head.add(g); } head.add(ball(.14, '#e2374f', 0, r * 1.3, -.09, 1, 8, 6), ball(.09, '#ff6a7a', .04, r * 1.36, -.04, 1, 6, 5)); } },
  loaf: { slot: 'hat', add: ({ head, r }) => { head.add(ball(r * .92, '#c9783a', 0, r * 1.0, -.01, [1.28, .56, .92], 12, 8), cyl(r * .8, r * .7, .08, 12, '#e6b070', 0, r * .84, -.01, [0, 0, 0], [1.28, 1, .9]));
    for (const s of [-1, 0, 1]) head.add(box(.075, .05, r * .8, '#ffe0ae', s * r * .5, r * 1.49 - Math.abs(s) * .045, 0, [0, .5, -s * .28])); } },
  nest: { slot: 'hat', add: ({ head, r }) => { head.add(torus(r * .62, .1, '#8a6238', 0, r * .92, -.02, [Math.PI / 2, 0, 0], 10), torus(r * .7, .055, '#b08a52', 0, r * 1.02, -.02, [Math.PI / 2 + .12, 0, .5], 8), cyl(r * .6, r * .6, .06, 9, '#6e4a28', 0, r * .92, -.02)); for (let i = 0; i < 9; i++) { const a = i * 2.4; head.add(limb([Math.sin(a) * r * .55, r * .9, Math.cos(a) * r * .55 - .02], [Math.sin(a + .5) * r * .95, r * (1.0 + (i % 3) * .08), Math.cos(a + .5) * r * .95 - .02], .014, .008, i % 2 ? '#c9a066' : '#8a6238', 3)); } head.add(at(bird(1.2), 0, r * .98, -.03)); } },
  crown: { slot: 'hat', add: ({ head, r }) => { const gold = mat('#ffc83a', { glow: .2 }), dk = '#d8941a', y = r * .66; head.add(cyl(r * 1.0, r * .96, .2, 14, gold, 0, y, -.02), cyl(r * 1.02, r * 1.0, .045, 14, dk, 0, y - .09, -.02), cyl(r * .9, r * .9, .06, 12, '#8a2a5a', 0, y + .08, -.02));
    for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7, sx = Math.sin(a), cz = Math.cos(a); head.add(put(new THREE.ConeGeometry(.115, .26, 4), gold, sx * r * .93, y + .21, cz * r * .93 - .02, [cz * .16, 0, -sx * .16]), ball(.035, '#fff4dc', sx * r * .985, y + .345, cz * r * .985 - .02, 1, 5, 4), ball(.042, i % 2 ? '#e2374f' : '#3fe0c0', sx * r * 1.01, y, cz * r * 1.01 - .02, 1, 6, 5)); } } },
  'gloves-green': { slot: 'gloves', to: { glove: '#23c26a', cuff: '#fffaf0' } }, 'gloves-pink': { slot: 'gloves', to: { glove: '#ff4fa8', cuff: '#fff27a' } },
  'gloves-gold': { slot: 'gloves', to: { glove: '#ffc22a', cuff: '#7a4a12' } },
  hivis: { slot: 'body', to: { top: '#d8f03a', belt: 0, x: [], topTex: front(r => { r('#d8f03a', 0, 0, 64, 32); r('#e9eef6', 0, 17, 64, 5); r('#e9eef6', 22, 0, 4, 32); r('#e9eef6', 38, 0, 4, 32); r('#8aa022', 32, 0, 1, 32); }) } },
  'robe-red': { slot: 'body', to: robe('#c02238', '#7a1226', '#ffcf4a'), add: skirts('#c02238', '#ffcf4a', '#ffb627') }, 'robe-silk': { slot: 'body', to: robe('#34329a', '#1c1a5a', '#c9d2ff', true), add: skirts('#34329a', '#c9d2ff', '#8a9aff', true) },
  tash: { slot: 'face', to: { tache: '#1c1210', tacheBig: .86 }, add: ({ head, r }) => { for (const s of [1, -1]) head.add(torus(.045, .02, '#1c1210', s * .245, -.085, r * .8, [0, s * .7, s > 0 ? -2.2 : 2.2 + Math.PI / 2], 7, 4.2)); } },
  // the monocle needs the eye to itself: glasses and shades come off (see wear)
  monocle: { slot: 'face', add: ({ head, r }) => { const gold = mat('#ffc83a', { glow: .25 }); head.add(torus(.125, .025, gold, .135, .015, r * .97, [0, .32, 0], 14), put(new THREE.CircleGeometry(.115, 12), mat('#dff4ff', { opacity: .16 }), .138, .015, r * .975, [0, .32, 0]), box(.05, .02, .02, '#fffaf0', .1, .065, r * 1.0, [0, .32, .7])); const q = [[.25, -.02, r * .88], [.29, -.16, r * .82], [.27, -.3, r * .72], [.2, -.43, r * .62]]; for (let i = 0; i < 3; i++) head.add(limb(q[i], q[i + 1], .012, .012, '#ffc83a', 4)); } },
  duck: { slot: 'extra', add: ({ body, w }) => { const y = .24, R = .315 * w, g = group(put(new THREE.TorusGeometry(R, .105, 8, 16), '#ffd23a', 0, 0, 0, [Math.PI / 2, 0, 0])); for (const a of [.9, 2.2, 4.0, 5.3]) g.add(box(.1, .216, .216, '#fff4dc', Math.sin(a) * R, 0, Math.cos(a) * R, [0, a, 0])); g.scale.z = .92; g.position.y = y; body.add(g, limb([0, y + .02, R + .02], [0, y + .17, R + .07], .075, .06, '#ffd23a', 7), ball(.125, '#ffd23a', 0, y + .22, R + .09, 1, 10, 8), ball(.05, '#ffe27a', 0, y + .33, R + .03, [.6, .8, 1.2], 5, 4), ball(.065, '#ff8a2a', 0, y + .19, R + .215, [1.25, .45, 1], 7, 5), ...[1, -1].map(s => ball(.024, '#17131c', s * .065, y + .255, R + .19, 1, 5, 4)), ball(.09, '#ffd23a', 0, y + .06, -R - .08, [.7, 1.1, .9], 6, 5)); } },
  cape: { slot: 'extra', add: ({ body, w }) => { const top = .6, zt = -.24, n = 7; body.add(torus(.215 * w, .045, '#ffcf4a', 0, .64, .01, [1.5, 0, 0], 12), ball(.05, mat('#ffcf4a', { glow: .3 }), 0, .6, .225 * w, 1, 7, 5));
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) / ((n - 1) / 2), a = [u * .27 * w, top, zt + u * u * .1 - (i % 2) * .015], b = [u * .47 * w, -.42, -.42 + u * u * .12 - (i % 2) * .05]; const m = limb(a, b, .055, .105, i % 2 ? '#1c8272' : '#2cb89e', 5); body.add(m); body.add(ball(.105, '#ffcf4a', b[0], b[1], b[2], [1, .35, 1], 5, 4)); } } },
};
/**
 * Dress a person. recipe: a rig.js recipe (see cast.js). itemIds: shop ids; unknown ones are ignored. Returns a new recipe and
 * leaves the old one alone. Safe to call on a recipe that is already dressed: it starts again from the plain one.
 * topTex comes back as a function, as in cast.js: call it before passing the recipe to person() (make() does that itself).
 */
export function wear(recipe, itemIds = []) {
  const plain = recipe.plain || recipe, out = { ...plain, plain }, adds = [plain.add];
  for (const id of itemIds) {
    const w = WEAR[id]; if (!w) continue;
    if (w.slot === 'hat') { out.hat = undefined; if (['short', 'slick'].includes(out.style)) { out.style = 'flat'; adds.push(hatHair(out.hair)); } }
    if (id === 'hivis') out.sleeve = plain.sleeve || plain.top; // it goes over your own sleeves
    if (w.slot === 'body' && id !== 'hivis' && out.hat === 'hood') out.hatCol = w.to.top; // a robe brings its own hood
    Object.assign(out, w.to); adds.push(w.add);
    if (w.to?.x) out.x = [...(plain.x || []).filter(k => ['glasses', 'phones', 'shades', 'headset'].includes(k)), ...w.to.x];
  }
  if (itemIds.includes('monocle')) out.x = (out.x || []).filter(k => k !== 'glasses' && k !== 'shades');
  if (itemIds.includes('monocle') && plain.eyes === 'happy') out.eyes = 'dot';
  const parts = adds.filter(Boolean); out.add = parts.length ? o => parts.forEach(f => f(o)) : undefined;
  return out;
}
/** A person from cast.js in these clothes, whatever the cast already put on them. */
function dressed(who, ids, o) {
  const probe = make(who), was = probe.recipe, r = wear(was, ids); free(probe.root);
  if (typeof r.topTex === 'function') r.topTex = r.topTex(); // (a texture that was freed comes back when it is next drawn)
  return make(who, { hat: undefined, add: undefined, belt: undefined, tache: undefined, ...r, ...o });
}

// ---------- repairs for the hall
/** Where each one stands in the hall. hit: circles or a box for the walking code: { r } or { half: [x, z] }; none = walk over it. */
export const SPOTS = {
  heater: { x: -8.95, z: 2.55, ry: Math.PI / 2, hit: { half: [.25, .6] } }, plant: { x: 8.45, z: 2.65, ry: 0, hit: { r: .35 } },
  rug: { x: .6, z: 4.35, ry: 0, hit: null }, poster: { x: 4.72, z: -5.95, y: 3.1, ry: 0, hit: null },
  lamp: { x: -6.75, z: 5.3, ry: 0, hit: { r: .25 } }, fishtank: { x: 6.1, z: 5.0, ry: 0, hit: { half: [.6, .3] } },
};
const catPoster = () => tex(28, 36, x => {
  const r = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  r('#8fd4c8', 0, 0, 28, 36); r('#c9853a', 0, 4, 28, 2); r('#ff9a4a', 9, 8, 10, 9); r('#ff9a4a', 9, 6, 2, 2); r('#ff9a4a', 17, 6, 2, 2); r('#17131c', 11, 11, 2, 2); r('#17131c', 15, 11, 2, 2);
  r('#ff9a4a', 10, 17, 8, 9); r('#ff9a4a', 8, 4, 2, 6); r('#ff9a4a', 18, 4, 2, 6); r('#fff4dc', 12, 18, 4, 7); r('#2a2030', 3, 29, 22, 1); r('#2a2030', 6, 32, 16, 1);
});
const PROPS = {
  heater: () => { const g = group(box(1.1, .1, .3, '#3a3a4c', 0, .1, 0), box(1.1, .08, .26, '#c9ccd8', 0, .86, 0)); for (let i = 0; i < 6; i++) g.add(box(.13, .7, .22, mat(i % 2 ? '#ff7a3a' : '#ff9a4a', { glow: .7 }), -.42 + i * .17, .48, 0)); return g; },
  plant: () => { const g = group(cyl(.26, .19, .4, 9, '#c4582a', 0, .2, 0), cyl(.23, .23, .03, 9, '#3a2418', 0, .4, 0)); for (let i = 0; i < 9; i++) { const a = i * 2.4, k = .25 + (i % 3) * .12; g.add(limb([0, .4, 0], [Math.sin(a) * k, .85 + (i % 4) * .17, Math.cos(a) * k], .025, .02, '#2f7a4a', 4),
    ball(.13, i % 2 ? '#3fae5a' : '#58c86a', Math.sin(a) * k, .9 + (i % 4) * .17, Math.cos(a) * k, [1, .55, 1.3], 6, 5)); } return g; },
  rug: () => { const t = tex(48, 28, x => { ['#7a2a4a', '#ffb627', '#2a5a7a', '#e9dfc6', '#2a5a7a'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * 2, i * 2, 48 - i * 4, 28 - i * 4); }); x.fillStyle = '#7a2a4a'; for (let i = 0; i < 5; i++) x.fillRect(13 + i * 5, 12, 2, 4); });
    const m = plane(3.0, 1.7, fitted(t), 0, .03, 0, [-Math.PI / 2, 0, 0]); m.castShadow = false; return group(m); },
  poster: () => group(box(1.0, 1.26, .06, '#5a3a26', 0, 0, 0), plane(.86, 1.1, fitted(catPoster(), .35), 0, 0, .04)),
  lamp: () => group(cyl(.24, .28, .06, 9, '#3a2a24', 0, .03, 0), cyl(.03, .03, 1.7, 6, '#c9a05a', 0, .9, 0), put(new THREE.CylinderGeometry(.2, .36, .4, 9, 1, true), mat('#ffb060', { glow: .9, side: 2 }), 0, 1.8, 0), ball(.1, mat('#fff0c0', { glow: 2 }), 0, 1.76, 0, 1, 7, 5)),
  fishtank: () => group(box(1.15, .55, .5, '#4a2f22', 0, .28, 0), box(1.1, .55, .44, mat('#3aa8e0', { glow: .45, opacity: .75 }), 0, .84, 0), box(1.14, .06, .48, '#241a36', 0, 1.14, 0), box(1.06, .06, .4, '#e9c98a', 0, .6, 0),
    ball(.09, mat('#ff8a2a', { glow: .6 }), -.25, .92, .1, [1.5, .9, .5], 7, 5), ball(.05, mat('#ff8a2a', { glow: .6 }), -.42, .92, .1, [.7, 1.2, .4], 5, 4), ball(.07, mat('#ff5ad0', { glow: .6 }), .25, .78, .1, [1.2, 1, .5], 7, 5), limb([.42, .6, 0], [.38, 1.0, .05], .03, .02, '#3fae5a', 4)),
};
/** A repair as a small three.js group standing at the origin. Put it at SPOTS[id]. */
export const prop = id => OL(PROPS[id](), true);

// ---------- capsule toys: sixteen desk animals built from one simple recipe
const BEASTS = [
  { c: '#8a4a2a', horns: '#fff4dc', tie: '#e2374f' }, { c: '#6a4a34', ears: 'round', brolly: 1 }, { c: '#a8784a', spikes: '#4a3426', snout: 1 }, { c: '#6ab04a', shell: '#8a6a3a', leg: .1 },
  { c: '#e2573a', claws: 1, long: .7, wide: 1.5, leg: .14 }, { c: '#b05ad8', arms: 8, big: 1.3 }, { c: '#23202e', beak: '#e2374f', neck: .5, wings: '#17131c', leg: 0 },
  { c: '#f0b03a', neck: .95, spots: '#a8602a', horns: '#a8602a', leg: .42 }, { c: '#a8583a', long: 2.1, leg: .1, ears: 'flop' }, { c: '#9a8468', mask: '#e8d8b8', claws: 1, ears: 'none', leg: .16 },
  { c: '#3a7ae0', long: 1.5, tail: 'fluke', belly: '#cfe2f5', leg: 0, big: 1.2, spout: 1 }, { c: '#5ac84a', topEyes: 1, wide: 1.3, finger: 1, leg: .12 }, { c: '#ff8a2a', ears: 'point', snout: 1, tail: 'brush' },
  { c: '#8a6a4a', ears: 'point', mask: '#f0dcb0', beak: '#ffb627', wings: '#6a4a34', leg: .06, bigEyes: 1 }, { c: '#ffd23a', beak: '#ff8a2a', wings: '#f0b820', leg: .1 }, { c: '#ffc22a', beak: '#a8761a', wings: '#e0a010', leg: .16, glow: .5 },
];
/** Toy number id (see TOYS), about 1.4 tall, on a little stand. */
export function toy(id) {
  const o = { long: 1.1, wide: 1, leg: .24, neck: .12, big: 1, ...BEASTS[id] }, m = mat(o.c, { flat: false, glow: o.glow || 0 }), g = group(cyl(.62, .68, .1, 14, '#3a2a44', 0, .05, 0)), y = .1 + o.leg + .26;
  g.add(ball(.32, m, 0, y, -.05, [o.wide, .88, o.long], 10, 8)); const hy = y + .26 + o.neck, hz = .16 + (o.long - 1) * .3 + (o.neck > .3 ? .04 : .1), hr = .27 * o.big;
  if (o.leg) for (const s of [1, -1]) for (const z of o.beak ? [0] : [.2, -.24]) g.add(limb([s * .17 * o.wide, y, z * o.long], [s * .19 * o.wide, .1, z * o.long], .075, .07, o.beak ? '#ff8a2a' : m, 6));
  if (o.neck > .2) g.add(limb([0, y + .1, .1], [0, hy, hz], .14, .1, m, 7)); g.add(ball(hr, m, 0, hy, hz, 1, 10, 8));
  if (o.mask) g.add(ball(hr * .86, o.mask, 0, hy - .01, hz + hr * .25, [1, .9, .9], 9, 7)); if (o.belly) g.add(ball(.3, o.belly, 0, y - .08, .04, [.9, .7, o.long], 9, 7));
  for (const s of [1, -1]) {
    const e = o.topEyes ? [s * .16, hy + hr * .9, hz + .06] : [s * hr * .42, hy + .05, hz + hr * .88], big = o.bigEyes || o.topEyes ? .095 : .05;
    if (big > .06) g.add(ball(big, '#fffaf0', ...e, 1, 7, 6)); g.add(ball(.045, '#17131c', e[0], e[1], e[2] + (big > .06 ? big * .75 : 0), 1, 6, 5));
    if (o.horns) g.add(limb([s * .15, hy + hr * .75, hz], [s * (o.neck > .5 ? .13 : .34), hy + hr * 1.5, hz], .05, .02, o.horns, 5));
    if (o.ears === 'round') g.add(ball(.1, m, s * .2, hy + hr * .85, hz, [1, 1, .6], 7, 5)); if (o.ears === 'point') g.add(put(new THREE.ConeGeometry(.1, .24, 4), m, s * .16, hy + hr * 1.05, hz));
    if (o.ears === 'flop') g.add(ball(.11, '#6a3420', s * .27, hy - .04, hz, [.45, 1.5, 1], 7, 5)); if (o.wings) g.add(ball(.24, o.wings, s * .29, y + .02, -.1, [.35, .75, 1.25], 8, 6));
    if (o.claws) g.add(limb([s * .3 * o.wide, y, .1], [s * .5, y + .2, .38], .05, .05, m, 5), ball(.13, m, s * .5, y + .24, .42, [1, 1.2, .8], 7, 5));
  }
  if (o.beak) g.add(put(new THREE.ConeGeometry(.09, .22, 5), o.beak, 0, hy - .04, hz + hr + .07, [Math.PI / 2, 0, 0])); if (o.snout) g.add(ball(.12, '#fff0dc', 0, hy - .07, hz + hr * .9, [1, .8, 1.3], 7, 5), ball(.04, '#17131c', 0, hy - .04, hz + hr + .13, 1, 5, 4));
  if (o.tie) g.add(box(.09, .24, .03, o.tie, 0, y + .02, .32, [-.2, 0, 0])); if (o.shell) g.add(ball(.4, o.shell, 0, y + .08, -.1, [1, .75, 1.05], 8, 6)); if (o.tail === 'brush') g.add(limb([0, y, -.35], [.1, y + .4, -.62], .07, .15, m, 6), ball(.12, '#fff0dc', .11, y + .46, -.64, 1, 6, 5));
  if (o.tail === 'fluke') g.add(limb([0, y, -.4], [0, y + .32, -.75], .16, .06, m, 6), box(.5, .05, .18, m, 0, y + .36, -.78)); if (o.spout) for (const s of [1, -1]) g.add(limb([0, hy + hr, hz], [s * .14, hy + hr + .28, hz], .025, .04, '#bfeaff', 5));
  if (o.arms) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2; g.add(limb([Math.sin(a) * .2, y - .1, Math.cos(a) * .2], [Math.sin(a) * .52, .14, Math.cos(a) * .52], .08, .04, m, 5)); }
  if (o.brolly) g.add(limb([.42, y - .1, .1], [.42, y + .95, .1], .02, .02, '#c9ccd8', 4), put(new THREE.ConeGeometry(.55, .26, 8), '#3a7ae0', .42, y + 1.0, .1)); if (o.finger) g.add(limb([.35, y, .15], [.42, y + .3, .45], .07, .15, m, 7));
  if (o.spots) for (let i = 0; i < 7; i++) g.add(ball(.07, o.spots, Math.sin(i * 2.3) * .28, y + Math.cos(i * 1.7) * .2, -.05 + Math.cos(i * 2.3) * .3, 1, 5, 4)); if (o.spikes) for (let i = 0; i < 16; i++) { const a = i * 2.4, k = .3 + (i % 4) * .22; g.add(put(new THREE.ConeGeometry(.05, .2, 4), o.spikes, Math.sin(a) * .32 * Math.sin(k + .5), y + .16 + Math.cos(k) * .16, -.18 - Math.abs(Math.cos(a)) * .22, [-k, 0, -Math.sin(a) * .7])); }
  return bake(OL(g, true));
}

// ---------- the machine
const TABS = [['WEAR', 'wear'], ['TAPES', 'tape'], ['REPAIRS', 'prop'], ['BIG', 'big'], ['SNACKS', 'snack'], ['TOYS', 'toy']], COLS = 5, ROWS = 3;
const CANDY = ['#ff5a6a', '#ffcf4a', '#5affd0', '#ff8ae0', '#8fc4ff', '#ffa04a'];
const slotAt = i => V(-1.46 + (i % COLS) * .58, 3.33 - Math.floor(i / COLS) * .86, .12); // inside the machine, from its own middle
/** Scale a model to fit a slot of the machine, standing on its shelf. */
function fit(g, size) {
  const b = new THREE.Box3().setFromObject(g), d = b.getSize(V(0, 0, 0)), k = size / Math.max(d.x, d.y, d.z), c = b.getCenter(V(0, 0, 0));
  g.position.set(-c.x * k, -b.min.y * k, -c.z * k); g.scale.multiplyScalar(k); return group(g);
}
function goods(it, i) {
  if (it.kind === 'toy') return fit(group(ball(.3, mat(CANDY[i % 6], { flat: false }), 0, .3, 0, [1, .98, 1], 10, 8), put(new THREE.SphereGeometry(.31, 10, 6, 0, 7, 0, 1.5), mat('#dff6ff', { flat: false }), 0, .3, 0)), .42);
  if (it.kind === 'prop') { const g = prop(it.id); if (it.id === 'rug') g.rotation.x = 1.25; return fit(group(g), .5); } // the rug stands up, or you would never see it
  if (it.kind === 'big') { const g = treat(it.id); if (['carpet', 'hoover', 'disco'].includes(it.id)) g.rotation.x = 1.15; return fit(group(g), .5); } // flat things stand up too
  if (it.kind === 'tape') return fit(group(box(.6, .4, .1, CANDY[(i * 2 + 1) % 6], 0, .2, 0), box(.46, .16, .02, '#fffaf0', 0, .27, .055), ...[-.1, .1].map(s => cyl(.045, .045, .04, 8, '#17131c', s, .15, .05, [Math.PI / 2, 0, 0]))), .46);
  if (it.kind === 'snack') return fit(group(it.id === 'fizz' || it.id === 'soup' ? cyl(.14, .14, .4, 10, CANDY[i], 0, .2, 0) : box(.32, .42, .12, CANDY[i], 0, .21, 0, [0, .2, 0]), box(.2, .1, .3, '#fffaf0', 0, .22, 0)), .42);
  const w = WEAR[it.id], g = new THREE.Group(), c = w.to?.glove || w.to?.top;
  if (w.to?.glove) for (const s of [1, -1]) g.add(ball(.17, mat(c, { flat: false }), s * .2, .3, 0, [1, 1.1, .95], 8, 7), limb([s * .2, .02, 0], [s * .2, .14, 0], .11, .12, w.to.cuff, 8));
  else if (w.slot === 'body') g.add(cyl(.2, .3, .6, 9, c, 0, .3, 0), ...[1, -1].map(s => limb([s * .18, .55, 0], [s * .4, .22, 0], .09, .08, c, 6)), box(.06, .6, .05, w.to.cuff || '#e9eef6', 0, .3, .26, [-.16, 0, 0]));
  else w.add({ head: g, body: g, r: .38, w: 1 });
  if (it.id === 'tash') g.add(...[1, -1].map(s => limb([0, -.1, .38], [s * .2, -.15, .33], .055, .03, '#1c1210', 6)));
  return fit(g, .5);
}
const pix = (w, h, draw) => { const t = tex(w, h, draw); t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
const flat = (map, glow = 1, o = {}) => { const m = new THREE.MeshBasicMaterial({ map, ...o }); m.color.setScalar(glow); return m; };
const TEAL = '#1f8a86', DEEP = '#135058', CHROME = '#b8c8d4', HATCH = { x: -.3, y: .6, w: 2.1, h: .56 };
/** The cabinet: an open front with three glass shelves, a panel of buttons down the right, and a hatch at the bottom you can see into. */
function machine() {
  const g = new THREE.Group();
  g.add(box(4.6, .2, 1.6, DEEP, 0, .1, 0), box(4.6, .62, 1.6, DEEP, 0, 4.62, 0), box(4.7, .08, 1.7, CHROME, 0, 4.96, 0), box(4.7, .07, 1.7, CHROME, 0, 4.3, 0), box(4.4, 4.2, .2, TEAL, 0, 2.3, -.7), box(.36, 4.1, 1.5, TEAL, -2.05, 2.25, 0), box(.96, 4.1, 1.5, TEAL, 1.76, 2.25, 0), box(.07, 4.1, .08, CHROME, -1.85, 2.25, .74), box(.07, 4.1, .08, CHROME, 1.26, 2.25, .74));
  // the front below the glass is a frame round the hatch, with a dark tray behind it
  g.add(box(3.1, .14, .12, TEAL, HATCH.x, 1.0, .68), box(3.1, .14, .12, TEAL, HATCH.x, .25, .68), box(.5, .75, .12, TEAL, -1.6, .62, .68), box(.5, .75, .12, TEAL, 1.0, .62, .68), box(3.0, .05, 1.2, '#24485a', HATCH.x, .31, .05), box(3.0, .8, .05, '#0f2834', HATCH.x, .62, -.3), box(2.2, .05, .16, CHROME, HATCH.x, .29, .72));
  for (let r = 0; r < ROWS; r++) g.add(box(3.05, .05, .98, '#5a7a94', -.3, 1.565 + r * .86, -.12)); for (let r = 0; r < ROWS; r++) g.add(box(3.0, .05, .06, mat('#ffe0b0', { glow: .9 }), -.3, 4.22 - r * .86, .3));
  // buttons, slots, stickers
  g.add(box(.72, .58, .05, '#0c1820', 1.76, 3.72, .76), box(.62, .78, .05, '#0f2a34', 1.76, 2.92, .76), box(.62, .3, .06, '#c0304a', 1.76, 2.28, .77), box(.32, .05, .03, '#0c1820', 1.76, 2.3, .81), box(.5, .14, .06, CHROME, 1.76, 1.86, .77), box(.05, .1, .03, '#0c1820', 1.88, 1.86, .81), ball(.05, mat('#6dffb0', { glow: 1.6 }), 1.58, 1.86, .8, 1, 6, 5));
  for (let i = 0; i < 12; i++) g.add(box(.13, .12, .05, i === 11 ? '#e2374f' : i === 9 ? '#23c26a' : '#e9dfc6', 1.58 + (i % 3) * .18, 3.17 - (i / 3 | 0) * .165, .79));
  for (const s of [1, -1]) g.add(box(.3, .12, .5, '#17131c', s * 1.9, -.02, .3));
  bake(OL(g, true));
  const note = (lines, bg, ink, w, h) => fitted(pix(w, h, x => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = ink; x.font = '8px Silkscreen'; x.textAlign = 'center'; lines.forEach((l, i) => x.fillText(l, w / 2, 9 + i * 8)); }), .2);
  g.add(plane(.68, .74, note(['OUT', 'OF', 'TEA'], '#f2d14a', '#2a1030', 24, 27), 1.74, 1.38, .77), plane(.72, .5, note(['KICK', 'HERE'], '#e9dfc6', '#a01c38', 27, 19), 1.78, .62, .77));
  const back = pix(62, 60, x => { for (let j = 0; j < 60; j++) { const k = Math.min(1, j % 20 / 20); x.fillStyle = ['#7a3a86', '#6a3480', '#5a2c74', '#4c2668', '#40205c'][Math.min(4, k * 5 | 0)]; x.fillRect(0, j, 62, 1); } x.fillStyle = 'rgba(255,190,220,.16)'; for (let j = 4; j < 60; j += 8) for (let i = (j / 8 | 0) % 2 * 4 + 2; i < 62; i += 8) { x.fillRect(i, j, 1, 3); x.fillRect(i - 1, j + 1, 3, 1); } });
  g.add(plane(3.1, 2.75, fitted(back, .42), -.3, 2.88, -.58));
  const sign = P.neon('SNACKS & REGRETS', '#ff8ad0', 4.1, .5, 134, 14, 8, 1.8); sign.position.set(.08, 4.6, .83); g.add(sign); return { g, sign };
}
/** One wire spiral, seen from the end. Every slot has one; the one that sells you something turns. */
function spiral() { class Helix extends THREE.Curve { getPoint(u, v = new THREE.Vector3()) { const a = u * Math.PI * 7; return v.set(Math.sin(a) * .2, -Math.cos(a) * .2, u * .74 - .41); } } return new THREE.TubeGeometry(new Helix(), 46, .012, 3); }
/** The machine has a small green face. mood: idle, talk, blink, happy, sad, eat. */
function drawFace(x, mood, gaze) {
  x.fillStyle = '#06241e'; x.fillRect(0, 0, 32, 24); x.fillStyle = '#0a3a2e'; for (let j = 0; j < 24; j += 2) x.fillRect(0, j, 32, 1); x.fillStyle = '#6dffb0'; const r = (a, b, w, h) => x.fillRect(a, b, w, h);
  for (const a of [7, 20]) { const g = a + gaze; if (mood === 'blink') r(a, 9, 5, 1); else if (mood === 'happy') { r(a, 8, 1, 2); r(a + 1, 7, 1, 2); r(a + 2, 6, 1, 2); r(a + 3, 7, 1, 2); r(a + 4, 8, 1, 2); } else if (mood === 'eat') { const s = a < 16 ? 1 : -1, b = a < 16 ? a : a + 4; r(b, 5, 1, 1); r(b + s, 6, 1, 1); r(b + s * 2, 7, 1, 2); r(b + s, 9, 1, 1); r(b, 10, 1, 1); } else { r(g, 5, 4, 6); x.fillStyle = '#06241e'; r(g + 2, 6, 1, 2); x.fillStyle = '#6dffb0'; if (mood === 'sad') { x.fillStyle = '#06241e'; r(g - 1, 4, 6, 2); x.fillStyle = '#6dffb0'; r(a < 16 ? g : g + 2, 5, 2, 1); } } }
  if (mood === 'talk') { r(12, 14, 8, 5); x.fillStyle = '#06241e'; r(13, 15, 6, 2); } else if (mood === 'happy') { r(10, 14, 1, 2); r(21, 14, 1, 2); r(11, 16, 10, 2); } else if (mood === 'sad') { r(11, 17, 1, 2); r(20, 17, 1, 2); r(12, 15, 8, 2); } else if (mood === 'eat') { for (let i = 0; i < 5; i++) r(10 + i * 2, 15 + i % 2, 2, 2); } else r(12, 15, 8, 2);
}
/** Where it lives: the end of a service corridor. Brick and pipes on the left, and a long way down on the right, a door. */
function corridor() {
  const g = new THREE.Group(), brick = mat('#fff', { map: T.brick('#3a3c6e', '#44467a', '#1f2048') }), tile = mat('#fff', { map: T.brick('#2f4a66', '#365474', '#1a2c48') });
  g.add(plane(9.0, 7, brick, -2.8, 3, -.95), box(.4, 7, .5, '#4a4c84', 1.75, 3, -1.1), plane(14, 7, tile, 1.95, 3, -8.1, [0, Math.PI / 2, 0]), plane(22, 7, tile, 6.4, 3, -3.5, [0, -Math.PI / 2, 0]), plane(6, 7, brick, 4.4, 3, -14.5), plane(20, 24, mat('#23244e'), 0, 5.7, -3, [Math.PI / 2, 0, 0]));
  for (const x of [2.5, 6.35]) g.add(box(.08, .5, 13, '#1a2448', x, .25, -8)); g.add(box(4.0, .14, .14, '#5a5c94', 4.4, 5.3, -3), box(4.0, .14, .14, '#5a5c94', 4.4, 5.3, -7), box(4.0, .14, .14, '#5a5c94', 4.4, 5.3, -11));
  for (const [y, z, q, c] of [[5.1, -.7, .13, '#a8583a'], [4.8, -.75, .08, '#7a86a8']]) g.add(limb([-7, y, z], [1.6, y, z], q, q, c, 7)); for (const x of [-5.4, -4.5]) g.add(cyl(.08, .08, 5, 7, '#7a86a8', x, 2.5, -.72)); g.add(cyl(.12, .12, 22, 7, '#a8583a', 6.05, 4.9, -3.5, [Math.PI / 2, 0, 0]), cyl(.07, .07, 22, 6, '#7a86a8', 5.8, 5.15, -3.5, [Math.PI / 2, 0, 0]));
  // the fire door at the far end
  g.add(OL(group(box(2.5, 3.5, .2, '#2a3a5c', 4.4, 1.7, -14.3), box(1.05, 3.1, .12, '#c04a3a', 3.86, 1.55, -14.15), box(1.05, 3.1, .12, '#c04a3a', 4.94, 1.55, -14.15), box(.5, .8, .06, mat('#ffe0a0', { glow: 1.3 }), 3.86, 2.2, -14.05), box(.5, .8, .06, mat('#ffe0a0', { glow: 1.3 }), 4.94, 2.2, -14.05), box(1.7, .1, .2, CHROME, 4.4, 1.3, -14), box(1.7, .5, .1, mat('#3adf8a', { glow: 1.2 }), 4.4, 3.95, -14.1), box(.9, .12, .04, '#eafff4', 4.4, 3.95, -14.02)), true));
  for (const z of [-4.5, -10]) g.add(OL(group(box(.12, 2.6, 1.3, '#4a3a5c', 6.3, 1.3, z), box(.05, .5, .5, mat('#8fd8ff', { glow: .6 }), 6.22, 1.95, z)), true)); // doors nobody has the key to
  g.add(OL(group(limb([2.75, 0, -.2], [2.95, 1.05, -.5], .22, .05, '#ffd23a', 4), limb([3.15, 0, -.75], [2.95, 1.05, -.5], .22, .05, '#f0b820', 4)), true)); // wet floor
  g.add(OL(at(group(cyl(.26, .2, .5, 9, '#c0304a', 0, .27, 0), cyl(.22, .22, .02, 9, '#3a5a7a', 0, .5, 0), limb([.05, .4, 0], [.35, 2.3, -.35], .03, .03, '#c9a05a', 5), ball(.17, '#d8d4c8', .02, .5, 0, [1, .6, 1], 7, 5)), -4.95, 0, .3), true)); // the mop
  g.add(OL(group(box(1.0, 3.4, .8, '#4a5a86', -5.7, 1.7, .5), box(.04, 3.2, .02, '#2a3560', -5.7, 1.7, .92), box(.3, .04, .02, '#2a3560', -5.4, 2.9, .92), box(.3, .04, .02, '#2a3560', -5.4, 2.75, .92)), true));
  g.add(OL(group(box(1.5, .09, .22, '#c9ccd8', 4.4, 5.25, -1.0), box(1.4, .06, .1, mat('#d8f4ff', { glow: 1.5 }), 4.4, 5.18, -1.0)), true));
  const bill = (l, bg, ink) => fitted(pix(38, 44, x => { x.fillStyle = bg; x.fillRect(0, 0, 38, 44); x.fillStyle = ink; x.fillRect(3, 1, 32, 1); x.fillRect(3, 42, 32, 1); x.font = '8px Silkscreen'; x.textAlign = 'center'; l.forEach((q, i) => x.fillText(q, 19, 11 + i * 9 + (l.length < 4 ? 4 : 0))); }), .3);
  g.add(plane(1.08, 1.25, bill(['BUY', 'LOW', 'CRISPS'], '#e9dfc6', '#8a1c34'), .95, 3.95, -.93), plane(1.08, 1.25, bill(['SEEN', 'MY', 'TEA?'], '#8fd8ff', '#1a2448'), .93, 2.5, -.93)); return bake(g);
}
/** A long mirror on a stand. What it shows is a second, flattened you, kept in step. */
function mirrorFrame() {
  const g = group(box(1.62, 2.86, .1, '#c98a3a', 0, 1.6, -.1), box(1.4, 2.62, .06, '#2a3f78', 0, 1.6, -.05), box(1.7, .12, .3, '#8a5a24', 0, .12, -.05), ball(.12, '#ffcf4a', 0, 3.08, -.08, [1.6, 1, .6], 8, 6)); for (const s of [1, -1]) g.add(limb([s * .78, .1, .22], [s * .82, 3.1, -.12], .045, .045, '#8a5a24', 5), ball(.08, '#ffcf4a', s * .82, 3.12, -.12, 1, 6, 5)); bake(OL(g, true));
  const sheen = pix(36, 66, x => { x.clearRect(0, 0, 36, 66); x.fillStyle = 'rgba(190,220,255,.26)'; for (let j = 0; j < 66; j++) { x.fillRect(38 - j, j, 5, 1); x.fillRect(50 - j, j, 2, 1); } x.fillStyle = 'rgba(220,240,255,.7)'; let a = 25, b = 65; for (let i = 0; i < 16; i++) { x.fillRect(a, b, 1, 1); a += i % 3 ? 0 : 1; b--; if (i > 7) x.fillRect(a - (i - 7), b, 1, 1); } }); // with a crack in the corner
  g.add(fx(put(new THREE.PlaneGeometry(1.4, 2.62), new THREE.MeshBasicMaterial({ map: sheen, transparent: true, opacity: .8, depthWrite: false }), 0, 1.6, .02))); return g;
}

export function createVending(ctx) {
  const { save, sfx } = ctx, d = () => save.data, scene = new THREE.Scene(), hot = [], random = dice('capsule' + ctx.seed + d().coins), camera = cam(30, [.25, 2.75, 12.2], [0, 2.42, 0]);
  scene.fog = new THREE.Fog('#141a40', 13, 34); scene.add(corridor());
  const M = new THREE.Group(), box_ = machine(); M.add(box_.g); M.position.set(-2.1, 0, 0); M.rotation.y = .1; const shine_ = reflect(M); scene.add(shine_, M);
  const glossy = mat('#fff', { map: T.check('#343a70', '#262a58') }); glossy.transparent = true; glossy.opacity = .8; const floor = plane(30, 26, glossy, 0, 0, -4, [-Math.PI / 2, 0, 0]); floor.castShadow = false; scene.add(floor);
  // spirals, price tags, the face, the glass and the flap
  const coilGeo = spiral(), coilMat = mat('#8a9ac0', { flat: false }), coils = Array.from({ length: COLS * ROWS }, (_, i) => { const p = slotAt(i), m = fx(put(coilGeo, coilMat, p.x, p.y + .215, -.14)); M.add(m); return m; });
  M.add(bake(group(...[0, 1, 2].map(r => box(3.05, .21, .04, '#1a0e22', -.3, 3.33 - r * .86 - .125, .39)))));
  const faceTex = pix(32, 24, x => drawFace(x, 'idle', 0)), screen = put(new THREE.PlaneGeometry(.64, .5), flat(faceTex, 1.25), 1.76, 3.72, .792); M.add(screen);
  const glare = pix(62, 64, x => { x.clearRect(0, 0, 62, 64); for (let j = 0; j < 64; j++) { x.fillStyle = 'rgba(200,240,255,.055)'; x.fillRect(58 - j * .5 | 0, j, 9, 1); x.fillRect(42 - j * .5 | 0, j, 3, 1); x.fillRect(22 - j * .5 | 0, j, 14, 1); } }); M.add(fx(put(new THREE.PlaneGeometry(3.05, 3.2), new THREE.MeshBasicMaterial({ map: glare, transparent: true, depthWrite: false }), -.3, 2.66, .73)));
  const flap = new THREE.Group(), pane = pix(42, 12, x => { x.clearRect(0, 0, 42, 12); x.fillStyle = 'rgba(150,220,235,.24)'; x.fillRect(0, 0, 42, 12); x.fillStyle = 'rgba(230,250,255,.4)'; for (let j = 0; j < 12; j++) x.fillRect(30 - j, j, 3, 1); }); flap.position.set(HATCH.x, HATCH.y + HATCH.h / 2 + .03, .75); M.add(flap);
  flap.add(bake(OL(group(...[1, -1].map(s => box(.05, HATCH.h, .04, CHROME, s * (HATCH.w / 2 - .02), -HATCH.h / 2, 0)), box(HATCH.w, .05, .05, CHROME, 0, 0, 0), box(HATCH.w, .06, .06, CHROME, 0, -HATCH.h, 0), box(.82, .28, .05, '#c0304a', 0, -.02, .02)), true)), plane(.76, .23, fitted(pix(30, 9, x => { x.fillStyle = '#c0304a'; x.fillRect(0, 0, 30, 9); x.fillStyle = '#ffe9c0'; x.font = '8px Silkscreen'; x.fillText('PUSH', 1, 7); }), .5), 0, -.02, .05), fx(put(new THREE.PlaneGeometry(HATCH.w, HATCH.h), new THREE.MeshBasicMaterial({ map: pane, transparent: true, depthWrite: false, side: 2 }), 0, -HATCH.h / 2, .01)));
  const tube = point('#a8d8ff', 26, 4.4, 4.6, -.9, 12), inside = point('#ffe0c0', 5.5, -.3, 2.9, 2.0, 6); M.add(inside);
  scene.add(new THREE.HemisphereLight('#7a86dc', '#4a2a5c', 1.85), sun('#ffd8b8', 2.5, [-1.5, 4.6, 10], [1, 1, 0], 8, 1024), point('#ff5ab0', 20, -1.6, 4.5, 2.4, 9), tube, point('#7affc0', 24, 4.4, 3.2, -12.2, 9), pool(-2.2, .04, 2.0, 2.6, '#ffb0c8', .3), pool(1.05, .04, 2.4, 1.3, '#ffe0a8', .34), pool(4.4, .04, -1, 2.4, '#7ab8ff', .22), specks(34, [-4, 5, .5, 5, .8, 5], ['#ffe9b0', '#ffb0e0', '#9fe0ff'], .028, .6));
  const lampSel = point('#fff2d0', 3.2, 0, 0, 1.0, 2.0); M.add(lampSel);
  // the mirror, and the you in it: seen through a group turned back to front and pressed nearly flat
  const glass = mirrorFrame(), inMirror = new THREE.Group(); inMirror.scale.set(.98, .98, -.2); inMirror.position.set(0, .22, .05); glass.add(inMirror); at(glass, 3.62, 0, 1.15, -.16); scene.add(glass);
  const puss = cat('#2a2238'); puss.root.position.set(2.45, 0, 1.25); puss.root.rotation.y = .5; scene.add(puss.root);
  const burst = pix(96, 96, x => { x.clearRect(0, 0, 96, 96); for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? 'rgba(255,220,120,.55)' : 'rgba(255,140,200,.4)'; const a = i * Math.PI / 6; x.beginPath(); x.moveTo(48, 48); x.lineTo(48 + Math.cos(a) * 48, 48 + Math.sin(a) * 48); x.lineTo(48 + Math.cos(a + .3) * 48, 48 + Math.sin(a + .3) * 48); x.fill(); } }), rays = fx(put(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: burst, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), -1.1, 2.35, 4.2)); rays.visible = false; scene.add(rays);
  let twin = null, spin = 9, kick = 0, flapV = 0, mood = '', feel = null, feelT = 0; const feels = (m, s) => { feel = m; feelT = s; };
  let tab = 0, at_ = 0, shelf = [], hero = null, look = '', lookIn = 0, fall = null, shake = 0, shine = null, note = null, noteT = 0;
  const talk = chatter(ctx, 'dot', 34);
  const list = () => (TABS[tab][1] === 'toy' ? Array.from({ length: 15 }, (_, i) => ({ id: 'toy', kind: 'toy', name: 'Capsule toy', price: CAPSULE, line: 'A desk animal. Which one? Quite.', i })) : SHOP.filter(i => i.kind === TABS[tab][1]));
  const now = () => list()[at_];
  const outfit = () => { const w = worn(d()), it = now(); return it?.kind === 'wear' && !owns(d(), it.id) ? [...w.filter(k => SHOP.find(s => s.id === k).slot !== it.slot), it.id] : w; };

  /** The little lit prices along the front of each shelf. */
  function drawPrices(x) {
    list().forEach((it, i) => { const mine = it.kind !== 'snack' && it.kind !== 'toy' && fall?.it.id !== it.id && owns(d(), it.id), on = worn(d()).includes(it.id) || d().rooms.vending?.tape === it.id, p = M.localToWorld(slotAt(i)), [a, b] = project(camera, p.x, p.y - .125, p.z + .3);
      text(x, mine ? (on ? 'ON' : 'OWN') : it.price, a, b + 3, { align: 'center', col: mine ? (on ? '#ff9ad8' : '#6dffb0') : d().coins >= it.price ? '#ffc84a' : '#ff7a6a' }); });
  }
  function stock() {
    for (const s of shelf) { free(s); M.remove(s); }
    shelf = list().map((it, i) => { const g = goods(it, i); bake(OL(g, true)); g.position.copy(slotAt(i)); g.visible = it.kind === 'toy' || it.kind === 'snack' || !owns(d(), it.id); M.add(g); return g; });
  }
  function dress() {
    const ids = outfit(), k = ids.join(); lookIn = 0; if (k === look && hero) return;
    look = k; const pose = hero ? 'hips' : 'idle', fresh = dressed(ctx.hero, ids, { pose }); if (hero) { spin = 0; free(hero.root); scene.remove(hero.root); free(twin.root); inMirror.remove(twin.root); }
    hero = fresh; hero.root.position.set(1.05, 0, 2.4); hero.root.scale.setScalar(1.12); scene.add(hero.root); twin = dressed(ctx.hero, ids, { pose }); twin.root.traverse(o => { o.castShadow = o.receiveShadow = false; }); inMirror.add(twin.root);
    const act = hero.play; hero.play = (...a) => { twin.play(...a); return act(...a); }; const show = hero.face; hero.face = (...a) => { twin.face(...a); return show(...a); }; // it does what you do
  }
  const say = s => { note = s; noteT = 0; };
  const move = (i, t = tab) => { if (fall || shine) return; const n = t !== tab; tab = (t + TABS.length) % TABS.length; const len = list().length; at_ = clamp(i, 0, len - 1); lookIn = .1; note = null; sfx(n ? 'paper' : 'move'); if (n) stock(); };
  function go() {
    if (shine) { free(shine.g); scene.remove(shine.g); shine = null; sfx('select'); return; }
    if (talk.next() || fall) return;
    const it = now();
    if (it.kind === 'wear' && owns(d(), it.id)) { save.put(toggleWear(d(), it.id).change); sfx('paper'); dress(); feels('happy', 1); hero.play([['cheer', .16], ['cheer', .3]], 'hips'); return; }
    if (it.kind === 'tape' && owns(d(), it.id)) { const v = d().rooms.vending; save.put({ rooms: { ...d().rooms, vending: { ...v, tape: v.tape === it.id ? null : it.id } } }); sfx('tick'); return; }
    const r = it.kind === 'toy' ? capsule(d(), random) : buy(d(), it.id);
    if (r.why) { sfx('sad', { vol: .6 }); shake = .12; feels('sad', 1.6); hero.play([['shrug', .15], ['shrug', .6]], 'hips'); hero.face('worry', 1); return say(`${r.why} Fights and rooms pay.`); }
    save.put(r.change); sfx('coin'); fall = { g: shelf[at_], from: shelf[at_].position.clone(), v: 0, t: 0, r, it, hits: 0, coil: coils[at_], done: 0 }; feels('eat', 3); sfx('tick');
  }
  function landed() {
    const { it, r } = fall; fall = null; feels('happy', 2.2); flapV = -9; dress(); stock(); hero.face('grin', 1.6);
    if (it.kind === 'toy') { const g = group(toy(r.toy.id)); g.position.set(-1.1, 1.75, 5.4); scene.add(g); shine = { g, t: 0, a: r.toy.name, b: r.toy.line, c: r.double ? 'A double: 4 coins back.' : `${collected(d()).length} of ${TOYS.length} collected` }; sfx('pop'); sfx('levelup'); return hero.play([['cheer', .15], ['cheer', .8]], 'hips'); }
    if (it.kind === 'snack') { sfx(it.id === 'fizz' ? 'cork' : 'pop'); say(it.line); return hero.play([['phone', .2], ['laugh', .2], ['laugh', .9]], 'hips'); }
    sfx('crowdUp', { vol: .3 }); hero.play([['cheer', .15], ['cheer', .7]], 'hips');
    say(it.kind === 'prop' || it.kind === 'big' ? 'Bought! It will be in the hall when you get back.' : it.kind === 'tape' ? 'New tape, straight into the deck.' : 'It suits you. Legally I have to say that.');
  }
  /** The spiral turns, the thing creeps to the edge, thinks about it, and goes: past the glass, clunk, and it lies there behind the flap. */
  function dropping(dt) {
    fall.t += dt; const g = fall.g, p = g.position, T1 = .62, T2 = .86, floor_ = .36;
    if (fall.t < T1) { const k = fall.t / T1; fall.coil.rotation.z = -k * Math.PI * 2; p.z = lerp(fall.from.z, .47, k * k * (3 - 2 * k)); p.y = fall.from.y + Math.abs(Math.sin(k * 14)) * .012; g.rotation.y *= .9; return; }
    fall.coil.rotation.z = 0; if (fall.t < T2) { const k = (fall.t - T1) / (T2 - T1); g.rotation.x = k * k * .7; return; }
    g.scale.setScalar(lerp(g.scale.x, 1.55, 1 - Math.exp(-7 * dt)));
    if (fall.done) { if ((fall.done += dt) > .5) landed(); return; }
    fall.v -= 24 * dt; p.y += fall.v * dt; p.x = lerp(p.x, HATCH.x + (at_ % COLS - 2) * .17, 1 - Math.exp(-6 * dt)); p.z = lerp(p.z, .34, 1 - Math.exp(-5 * dt)); g.rotation.x += dt * (fall.hits ? 1.5 : 5);
    if (p.y < floor_) { p.y = floor_; fall.hits++; if (fall.hits === 1) { sfx('clunk'); shake = .26; kick = 1; flapV = -5.5; } else shake = Math.max(shake, .05); fall.v *= -.3; if (fall.hits > 2) { fall.done = .01; g.rotation.x = 0; g.rotation.z = .12; } }
  }
  stock(); dress();
  if (!d().rooms.vending?.met) {
    talk.say(['HELLO. I AM A VENDING MACHINE. I ATE A FIVER IN 2003. IT WAS DELICIOUS.', 'I SELL HATS, TAPES, SNACKS, REPAIRS FOR THIS SAD GYM, AND BIG SILLY THINGS.', 'COINS COME FROM FIGHTS AND ROOMS. ARROWS TO BROWSE, ENTER TO BUY.'], () => save.put({ rooms: { ...d().rooms, vending: { ...d().rooms.vending, met: 1 } } }));
  }
  const scr = {
    scene, camera, bg: '#141a40', grade: { exposure: 1.16, vignette: .4, sat: 1.12 }, hot, confirm: go,
    back() { if (shine) { go(); return true; } if (fall) return true; ctx.exit(); return true; },
    press(code, repeat) {
      const m = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[code], n = /^Digit([1-6])$/.exec(code);
      if (n && !repeat) { move(0, n[1] - 1); return true; } if (!m) return false; if (talk.busy) return true;
      const col = at_ % COLS, row = Math.floor(at_ / COLS), len = list().length;
      if (m[0]) { if (m[0] < 0 && col === 0) move(row * COLS + 4, tab - 1); else if (m[0] > 0 && (col === COLS - 1 || at_ === len - 1)) move(row * COLS, tab + 1); else move(at_ + m[0]); } else if (at_ + m[1] * COLS >= 0 && at_ + m[1] * COLS < len) move(at_ + m[1] * COLS);
      return true;
    },
    update(dt, t, beat) {
      talk.update(dt); noteT += dt; if (lookIn > 0 && (lookIn -= dt) <= 0) dress(); if (fall) dropping(dt);
      shake *= Math.exp(-7 * dt); camera.position.set(.25 + Math.sin(t * .19) * .22 + Math.sin(t * 71) * shake * .7, 2.75 + Math.sin(t * .27) * .05 + Math.sin(t * 93) * shake * .7, 12.2);
      kick *= Math.exp(-5 * dt); M.rotation.z = Math.sin(t * 38) * kick * .018; M.position.y = Math.abs(Math.sin(t * 30)) * kick * .05;
      flapV += (-flap.rotation.x * 90 - flapV * 5) * dt; flap.rotation.x = clamp(flap.rotation.x + flapV * dt, -1.2, .06); // it hangs from the top and swings
      const dip = Math.sin(t * 23) * Math.sin(t * 3.7) > .8 || Math.sin(t * .9) > .985 ? .35 : 1; tube.intensity = 26 * dip; inside.intensity = 5.5 * (kick > .15 && Math.sin(t * 60) > 0 ? .3 : 1); box_.sign.material.color.setScalar(Math.sin(t * 11) * Math.sin(t * 1.9) > .9 ? .4 : 1);
      feelT -= dt; const m = feelT > 0 ? feel : talk.typing ? (Math.floor(t * 9) % 2 ? 'talk' : 'idle') : t % 4.1 < .13 ? 'blink' : 'idle', gz = talk.busy ? 2 : at_ % COLS < 2 ? -2 : -1; if (mood !== m + gz) { mood = m + gz; drawFace(faceTex.image.getContext('2d'), m, gz); faceTex.needsUpdate = true; }
      puss.update(t); rays.visible = !!shine; if (shine) { rays.rotation.z = t * .35; rays.scale.setScalar(Math.min(1, shine.t * 4) * (1 + Math.sin(t * 3) * .04)); }
      shelf.forEach((g, i) => { if (fall?.g === g) return; const on = i === at_; g.rotation.y = on ? t * 2.2 : Math.sin(t * 1.1 + i) * .12; g.position.z = lerp(g.position.z, on ? .24 : .12, 1 - Math.exp(-14 * dt)); g.scale.setScalar(lerp(g.scale.x, on ? 1.22 : 1, 1 - Math.exp(-14 * dt))); });
      const p = slotAt(at_); lampSel.position.set(p.x, p.y + .35, .95); lampSel.intensity = now()?.kind === 'tape' ? 1 : 2.3; lampSel.distance = 2; if (fall && fall.t > .86) { lampSel.position.set(HATCH.x, .95, 1.15); lampSel.intensity = 2.6; } if (shine) { M.worldToLocal(lampSel.position.set(-.3, 3.0, 7.4)); lampSel.intensity = 17; lampSel.distance = 9; }
      if (shine) { shine.t += dt; shine.g.rotation.y = .25 + Math.sin(shine.t * 1.1) * .9; shine.g.scale.setScalar(.95 * Math.min(1, shine.t * 5) * (1 + Math.max(0, .3 - shine.t) * .8)); }
      hero.nodBeat = twin.nodBeat = .8; spin = Math.min(9, spin + dt); const q = clamp(spin / .75), turn = (1 - (1 - q) ** 3) * Math.PI * 2; hero.root.rotation.y = -.1 + turn + (spin > .9 ? Math.sin((spin >= 9 ? t : spin - .9) * .8) * .55 * clamp((spin - .9) * 2) : 0); twin.root.rotation.y = Math.PI * 0 + hero.root.rotation.y; hero.update(dt, t, beat.phase); twin.update(dt, t, beat.phase);
    },
    draw(x, t) {
      hot.length = 0; const v = d(), it = now(), on = worn(v).includes(it.id), mine = it.kind !== 'snack' && it.kind !== 'toy' && owns(v, it.id);
      const nCoins = String(v.coins); dark(x, 372 - width(nCoins), 6, width(nCoins) + 22, 14, '#ffb627'); rect(x, '#8f5a14', 377 - width(nCoins), 9, 6, 8); rect(x, '#ffcf4a', 378 - width(nCoins), 10, 4, 6); text(x, nCoins, 389, 16, { align: 'right', col: '#ffe9b0' });
      if (shine) return drawShine(x);
      drawPrices(x); if (!fall) list().forEach((_, i) => { const p = M.localToWorld(slotAt(i)), [a, b] = project(camera, p.x, p.y + .22, p.z + .1); hot.push({ x: a - 12, y: b - 14, w: 24, h: 30, act: () => (i === at_ ? go() : move(i)) }); if (i === at_) { const e = 12 + Math.round(Math.max(0, Math.sin(t * 6))), mid = b - 4; for (const [m, n] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (const [col, g] of [['#1a0a24', 1], ['#fff0a8', 0]]) { const cx = Math.round(a + m * e) - (m > 0 ? 2 : 0), cy = Math.round(mid + n * e) - (n > 0 ? 2 : 0); rect(x, col, (m > 0 ? cx - 4 : cx) - g, cy - g, 6 + g * 2, 2 + g * 2); rect(x, col, cx - g, (n > 0 ? cy - 4 : cy) - g, 2 + g * 2, 6 + g * 2); } } });
      let X = 6; TABS.forEach(([name], i) => { const w = width(name) + 18; dark(x, X, 6, w, 15, i === tab ? '#ffcf4a' : '#4b4362'); key(x, String(i + 1), X + 2, 8); text(x, name, X + 15, 16, { col: i === tab ? '#ffe06a' : '#cdbff2' }); hot.push({ x: X, y: 6, w, h: 15, act: () => move(0, i) }); X += w + 3; });
      const rows = wrap(note || it.line, 106), name = wrap(it.name, 106), h = 32 + (name.length + rows.length) * 12, Y = 26; ticket(x, 276, Y, 118, h, { head: it.kind === 'toy' ? `TOYS ${collected(v).length}/${TOYS.length}` : fall ? 'MIND THE FLAP' : mine ? 'YOURS' : `${it.price} COIN${it.price === 1 ? '' : 'S'}`, headCol: mine && !fall ? C.green : v.coins >= it.price ? '#7a3a1a' : C.red });
      name.forEach((l, i) => text(x, l, 282, Y + 25 + i * 12, { f: 'txt', col: C.red })); rows.forEach((l, i) => text(x, l, 282, Y + 26 + (name.length + i) * 12, { f: 'txt', col: C.ink }));
      if (talk.busy) { talk.draw(x, 20, 150, 60, 130, 190); chip(x, hot, 'ENTER', 'NEXT', 322, 203, go); return; }
      const act = it.kind === 'wear' && mine ? (on ? 'TAKE IT OFF' : 'PUT IT ON') : it.kind === 'tape' && mine ? (v.rooms.vending.tape === it.id ? 'STOP THE TAPE' : 'PLAY IT IN THE HALL') : mine ? null : it.kind === 'toy' ? `TURN THE HANDLE: ${it.price}` : `BUY FOR ${it.price}`;
      let k = 6 + chip(x, hot, 'ARROWS', 'BROWSE', 6, 203, () => {}, '#d9cfee') + 4; if (act && !fall) k += chip(x, hot, 'ENTER', act, k, 203, go) + 4; const w = width('Q') + width('OUT') + 19; chip(x, hot, 'Q', 'OUT', 394 - w, 203, scr.back, '#d9cfee');
    },
  };
  function drawShine(x) {
    ticket(x, 226, 34, 160, 62, { head: 'IT IS A...', headCol: '#7a22a8' }); text(x, shine.a, 233, 59, { f: 'txt', col: C.red }); wrap(shine.b, 148).forEach((l, i) => text(x, l, 233, 71 + i * 11, { f: 'txt', col: C.ink }));
    text(x, shine.c, 306, 110, { align: 'center', col: '#ffe06a', out: '#2a1030' }); chip(x, hot, 'ENTER', shine.c.startsWith('You have') ? 'OH WELL' : 'LOVELY', 8, 203, go);
  }
  return scr;
}
