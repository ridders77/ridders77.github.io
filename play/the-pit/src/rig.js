// Animated people. person(recipe) builds a chunky low-poly boxer out of about 18 baked parts and poses them by moving
// two hands, two feet, the hips and the chest; elbows and knees follow. Poses are plain numbers, so they blend.
import { THREE, V, mat, put, box, cyl, ball, gem, torus, limb, group, OL, tex, fitted, bake, fadeDisc, lerp, clamp } from './kit.js';

// L/R hands, fL/fR feet (left is +x, forward is +z), hip height, lean forward, tilt sideways, bend of the elbows
const BASE = { L: [.46, .66, .12], R: [-.46, .66, .12], fL: [.15, 0, .04], fR: [-.15, 0, .04], hip: .6, lean: 0, tilt: 0, bend: [.13, -.08, -.08], nod: 0, look: 0, knee: 0, y: 0, z: 0 };
export const POSES = {
  idle: {},
  hips: { L: [.3, .74, .16], R: [-.3, .74, .16], bend: [.3, 0, -.05] },
  guard: { L: [.2, 1.14, .46], R: [-.2, 1.06, .38], fL: [.18, 0, .2], fR: [-.2, 0, -.16], hip: .57 },
  wind: { L: [.3, 1.0, .1], R: [-.16, 1.12, .4], fL: [.18, 0, .1], fR: [-.2, 0, -.24], lean: -.1, hip: .54, z: -.12 },
  jab: { L: [.06, 1.18, 1.0], R: [-.2, 1.1, .32], fL: [.16, 0, .34], fR: [-.2, 0, -.3], lean: .16, z: .32 },
  windHook: { L: [.18, 1.12, .4], R: [-.62, .92, -.16], fL: [.2, 0, .2], fR: [-.24, 0, -.3], lean: -.14, hip: .5, tilt: -.14, look: -.3, z: -.16 },
  hook: { L: [.16, 1.1, .4], R: [.06, 1.34, .98], fL: [.18, 0, .28], fR: [-.24, 0, -.34], lean: .2, tilt: .12, z: .42 },
  windUpper: { L: [.2, 1.14, .4], R: [-.4, .4, .1], fL: [.2, 0, .24], fR: [-.24, 0, -.26], lean: .1, hip: .42, tilt: -.1, nod: .2, z: -.05 },
  upper: { L: [.24, 1.0, .3], R: [-.02, 1.78, .72], fL: [.18, 0, .28], fR: [-.2, 0, -.2], lean: .02, hip: .68, nod: -.3, z: .4, y: .12 },
  hit: { L: [.5, 1.05, .25], R: [-.5, 1.2, .2], fL: [.24, 0, .1], fR: [-.2, 0, -.2], lean: -.24, tilt: -.25, nod: -.3, z: -.28 },
  hitBig: { L: [.62, 1.3, -.05], R: [-.6, 1.45, 0], fL: [.26, 0, .24], fR: [-.2, .1, -.3], lean: -.4, tilt: -.2, nod: -.6, z: -.62, y: .06 },
  dodge: { L: [.26, 1.0, .36], R: [-.18, .96, .34], fL: [.28, 0, .16], fR: [-.26, 0, -.2], lean: -.1, tilt: -.5, hip: .46, z: -.2 },
  block: { L: [.13, 1.36, .36], R: [-.13, 1.34, .36], fL: [.18, 0, .16], fR: [-.2, 0, -.22], lean: -.08, hip: .52, z: -.1 },
  miss: { L: [.5, .84, .5], R: [.42, 1.08, .86], fL: [.14, 0, .4], fR: [-.3, .06, -.4], lean: .34, tilt: .3, nod: .2, z: .44 },
  // the camera sees him side on, from his left: left glove to the collar, right glove out of the way, face turned to us
  tie: { L: [.13, 1.27, .46], R: [-.42, .74, .1], fL: [.18, 0, .12], fR: [-.18, 0, -.1], bend: [.24, -.02, -.1], nod: -.12, look: .85, tilt: .05, hip: .62 },
  tieTug: { L: [.34, .98, .62], R: [-.42, .7, .06], fL: [.18, 0, .12], fR: [-.18, 0, -.1], bend: [.2, -.04, -.1], nod: .1, look: .85, tilt: .12, hip: .59 },
  sweat: { L: [.3, .84, .34], R: [-.16, 1.62, .4], bend: [.2, -.06, 0], nod: .12, lean: -.05, tilt: -.08 },
  phone: { L: [.3, .9, .3], R: [-.36, 1.52, .12], bend: [.2, -.12, 0], tilt: -.08 },
  laugh: { L: [.2, .86, .32], R: [-.2, .86, .32], bend: [.26, 0, 0], nod: -.35, lean: -.12 },
  shrug: { L: [.56, 1.06, .3], R: [-.56, 1.06, .3], bend: [.06, -.16, 0], tilt: .08 },
  cheer: { L: [.5, 2.02, .06], R: [-.5, 2.02, .06], bend: [.18, 0, 0] },
  fist: { L: [.46, .7, .12], R: [-.34, 2.12, .1], bend: [.12, 0, 0] },
  wave: { L: [.46, .68, .12], R: [-.62, 1.72, .15], bend: [.1, -.1, 0] },
  wave2: { L: [.46, .68, .12], R: [-.4, 1.86, .15], bend: [.12, -.1, 0] },
  point: { L: [.3, .74, .16], R: [-.3, 1.2, .72], bend: [.2, -.05, 0] },
  lift: { L: [.55, 2.2, .1], R: [-.55, 2.2, .1], fL: [.28, 0, 0], fR: [-.28, 0, 0], bend: [.18, 0, 0] },
  liftLow: { L: [.55, 1.24, .3], R: [-.55, 1.24, .3], fL: [.28, 0, 0], fR: [-.28, 0, 0], hip: .5, bend: [.14, -.16, -.1] },
  sit: { hip: .62, L: [.34, .98, .62], R: [-.34, .98, .62], fL: [.2, 0, .55], fR: [-.2, 0, .55], knee: 1 },
  sitDeal: { hip: .62, L: [.3, .98, .5], R: [-.1, 1.06, .86], fL: [.2, 0, .55], fR: [-.2, 0, .55], knee: 1, lean: .1 },
  fold: { L: [-.16, 1.0, .36], R: [.16, .94, .36], bend: [.34, -.08, .1] },
  type: { L: [.16, 1.0, .56], R: [-.16, 1.03, .56], bend: [.16, -.12, 0], nod: .16 },
  type2: { L: [.16, 1.04, .56], R: [-.16, .99, .56], bend: [.16, -.12, 0], nod: .16 },
  dazed: { L: [.4, .7, .24], R: [-.38, .74, .2], fL: [.26, 0, .16], fR: [-.2, 0, -.1], hip: .5, lean: .12, tilt: .2, nod: .3 },
  down: { hip: .2, L: [.86, .5, -.5], R: [-.86, .5, -.6], fL: [.3, .04, .86], fR: [-.26, .1, .8], lean: -.95, nod: -.7, z: -.7, bend: [.05, .05, 0] },
};
export const full = p => ({ ...BASE, ...(typeof p === 'string' ? POSES[p] : p) });
const mix = (a, b, k) => { const o = {}; for (const q in BASE) o[q] = Array.isArray(BASE[q]) ? BASE[q].map((_, i) => lerp(a[q][i], b[q][i], k)) : lerp(a[q], b[q], k); return o; };

// Faces are painted on a 128x128 canvas that wraps the FRONT HALF of the head only, in units of 64x64 with the nose at (32,32).
// eyes, brow and mouth name a shape; gaze is -1, 0 or 1 (which way the pupils point) and shut closes the lids for a blink.
const INK = '#1a0e18';
const EYES = { // rx, ry: half size. lid: how much of the top is covered. slant: + is cross, - is sad. pupil: size of the coloured part
  dot: { rx: 4.6, ry: 5.6, lid: .1, slant: 0, pupil: 1 }, fierce: { rx: 5, ry: 4.8, lid: .34, slant: 2.6, pupil: .92 }, sleepy: { rx: 5, ry: 5, lid: .52, slant: -.6, pupil: .95 },
  wide: { rx: 5.4, ry: 6.6, lid: 0, slant: 0, pupil: .66 }, tired: { rx: 4.8, ry: 5, lid: .56, slant: -2, pupil: .9 }, smug: { rx: 5, ry: 4.8, lid: .48, slant: 1, pupil: .95 },
};
const BROWS = { flat: [0, 0], cross: [3.2, 1.8], worry: [-3.2, -1.2], up: [0, -3], smug: [1.2, -.4], tired: [-1.6, .8] }; // slant, drop
const shade = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color(k < 0 ? '#2a0f22' : '#fff2d8'), Math.abs(k)).getHexString();
export function face(o) {
  return Object.assign(tex(128, 128, (x) => {
    x.imageSmoothingEnabled = true; x.fillStyle = o.skin; x.fillRect(0, 0, 128, 128); x.scale(2, 2); x.lineCap = 'round'; x.lineJoin = 'round';
    const br = o.browCol || o.hair || '#2a1a14', lip = o.lips || '#5a1c28', e = o.shut && !['happy', 'squeeze', 'cross', 'shut', 'none'].includes(o.eyes) ? 'shut' : o.eyes || 'dot';
    const oval = (c, a, b, rx, ry) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, rx, ry, 0, 0, 7); x.fill(); };
    const line = (c, w, ...q) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(q[0], q[1]); q.length === 6 ? x.quadraticCurveTo(q[2], q[3], q[4], q[5]) : x.lineTo(q[2], q[3]); x.stroke(); };
    // skin: a warm cheek each side and a shadow under the lip, so that the head is not one flat ball
    for (const s of [-1, 1]) { x.globalAlpha = o.blush ? .75 : .22; oval(o.blush || '#e8604a', 32 + s * 13.5, 40, 4.2, 2.6); } x.globalAlpha = 1;
    if (o.stubble) { x.globalAlpha = .8; x.fillStyle = o.stubble; x.beginPath(); x.moveTo(14, 38); x.quadraticCurveTo(18, 62, 32, 62); x.quadraticCurveTo(46, 62, 50, 38); x.quadraticCurveTo(44, 41, 39, 39.5); x.quadraticCurveTo(32, 36.5, 25, 39.5); x.quadraticCurveTo(20, 41, 14, 38); x.fill(); x.globalAlpha = 1; }
    if (o.wrinkles) for (const s of [-1, 1]) { line(shade(o.skin, -.28), .8, 32 + s * 15, 30, 32 + s * 17.5, 29); line(shade(o.skin, -.28), .8, 32 + s * 15, 32.5, 32 + s * 17.5, 33.5); line(shade(o.skin, -.28), .9, 32 + s * 9, 38, 32 + s * 11, 41, 32 + s * 10, 45); }
    if (o.freckles) for (const [a, b] of [[-11, 37], [-8, 39], [-13, 40], [11, 37], [8, 39], [13, 40]]) oval(shade(o.skin, -.3), 32 + a, b, .7, .7);
    for (const s of [-1, 1]) {
      const cx = 32 + s * 8.2, cy = 30.5, q = EYES[e], g = (o.gaze || 0) * 1.7;
      if (q) {
        if (o.bags || e === 'tired') { line(o.bags || shade(o.skin, -.35), 1.4, cx - 3.6, cy + q.ry + 1.2, cx, cy + q.ry + 3, cx + 3.6, cy + q.ry + 1.2); }
        if (o.liner) oval(o.liner, cx, cy, q.rx + 1.8, q.ry + 1.6);
        oval(INK, cx, cy, q.rx + .9, q.ry + .9); x.save(); x.beginPath(); x.ellipse(cx, cy, q.rx, q.ry, 0, 0, 7); x.clip();
        x.fillStyle = '#fffaf0'; x.fillRect(cx - 8, cy - 9, 16, 18); x.fillStyle = 'rgba(90,70,130,.28)'; x.fillRect(cx - 8, cy - 9, 16, 9 - q.ry + 2.6 + q.ry * 2 * q.lid);
        const px = cx + g - s * .5, py = cy + .8, pr = 3.3 * q.pupil; oval(INK, px, py, pr, pr * 1.28); oval(o.iris || '#7a4a2a', px, py + 1, pr * .74, pr * .84); oval(INK, px, py, pr * .5, pr * .66); oval('#fff', px - 1.1, py - 1.9, 1.15, 1.25); oval('rgba(255,255,255,.7)', px + 1.2, py + 1.8, .6, .6);
        const y = cy - q.ry + q.ry * 2 * q.lid, a = y - q.slant * s * .5, b = y + q.slant * s * .5; // the upper lid: skin, then a dark lash line. slant drops the end nearer the nose
        if (q.lid) { x.fillStyle = o.liner || shade(o.skin, -.16); x.beginPath(); x.moveTo(cx - 8, cy - 10); x.lineTo(cx + 8, cy - 10); x.lineTo(cx + 6, b + (s > 0 ? -q.slant : 0)); x.lineTo(cx - 6, a + (s > 0 ? q.slant : 0)); x.fill(); line(INK, 1.7, cx - 6, a + (s > 0 ? q.slant : 0), cx + 6, b + (s > 0 ? -q.slant : 0)); }
        x.restore(); if (o.lashes) { line(INK, 1.3, cx + s * q.rx, cy - 2, cx + s * (q.rx + 2.4), cy - 4.4); line(INK, 1.2, cx + s * q.rx, cy, cx + s * (q.rx + 2.6), cy - 1.4); }
      }
      if (e === 'happy') line(INK, 2.4, cx - 4.4, cy + 2, cx, cy - 5, cx + 4.4, cy + 2);
      if (e === 'shut') { line(INK, 2.2, cx - 4.6, cy + .6, cx, cy + 4.4, cx + 4.6, cy + .6); if (o.bags) line(o.bags, 1.3, cx - 3, cy + 6, cx + 3, cy + 6); }
      if (e === 'squeeze') { line(INK, 2.4, cx + s * 4, cy - 4, cx - s * 3.4, cy); line(INK, 2.4, cx - s * 3.4, cy, cx + s * 4, cy + 4); }
      if (e === 'cross') { line(INK, 2.4, cx - 3.6, cy - 4, cx + 3.6, cy + 4); line(INK, 2.4, cx + 3.6, cy - 4, cx - 3.6, cy + 4); }
      const kind = o.brow || (e === 'fierce' || e === 'squeeze' ? 'cross' : e === 'wide' ? 'up' : e === 'smug' ? 'smug' : e === 'tired' ? 'tired' : 'flat'), [sl, dr] = BROWS[kind] || BROWS.flat;
      const by = (o.browY ?? 21.4) + dr - (kind === 'smug' && s > 0 ? 2.6 : 0), bw = (o.browW || 2.4), inn = cx - s * 4.6, out = cx + s * 5.4;
      x.fillStyle = br; x.beginPath(); x.moveTo(inn, by + sl * .55 - bw * .6); x.quadraticCurveTo(cx, by - 1.4 - bw * .6, out, by - sl * .55 + .4); x.quadraticCurveTo(cx, by + bw * .55, inn, by + sl * .55 + bw * .6); x.fill(); x.strokeStyle = br; x.lineWidth = .8; x.stroke();
    }
    const m = o.mouth || 'smile', my = 44.5, open = (rx, ry, y = my, teeth = 0, tongue = 1) => { oval(lip, 32, y, rx + .9, ry + .9); x.save(); x.beginPath(); x.ellipse(32, y, rx, ry, 0, 0, 7); x.clip(); x.fillStyle = '#3a0c1c'; x.fillRect(16, 32, 32, 28); if (tongue) oval('#e0607a', 32, y + ry * .95, rx * .72, ry * .6); if (teeth) { x.fillStyle = '#fffaf0'; x.fillRect(16, y - ry, 32, teeth); } x.restore(); };
    if (m === 'smile') { line(lip, 2, 26.5, 43, 32, 48, 37.5, 43); line(lip, 1.6, 25.6, 42, 26.8, 43.6); line(lip, 1.6, 38.4, 42, 37.2, 43.6); }
    if (m === 'smug') { line(lip, 2, 27, 45.4, 34, 47, 39, 41.6); line(lip, 1.6, 38.2, 40.6, 40, 42.4); }
    if (m === 'flat') { line(lip, 2, 27, 44.6, 37, 44.6); x.globalAlpha = .35; line(lip, 1.2, 29.5, 47.6, 34.5, 47.6); x.globalAlpha = 1; }
    if (m === 'frown') { line(lip, 2.1, 26.6, 47, 32, 41.4, 37.4, 47); }
    if (m === 'tired') { line(lip, 1.9, 27, 45.6, 32, 43.4, 37, 46.6); }
    if (m === 'grin') {
      x.fillStyle = lip; x.beginPath(); x.moveTo(22.4, 40); x.quadraticCurveTo(32, 43, 41.6, 40); x.quadraticCurveTo(40.6, 51.6, 32, 51.6); x.quadraticCurveTo(23.4, 51.6, 22.4, 40); x.fill(); x.save(); x.beginPath(); x.moveTo(24, 41.6); x.quadraticCurveTo(32, 44, 40, 41.6); x.quadraticCurveTo(39, 50.2, 32, 50.2); x.quadraticCurveTo(25, 50.2, 24, 41.6); x.clip();
      x.fillStyle = '#3a0c1c'; x.fillRect(20, 38, 24, 14); x.fillStyle = '#fffaf0'; x.fillRect(20, 40, 24, 5.6); x.fillStyle = 'rgba(60,30,60,.35)'; for (const a of [28, 32, 36]) x.fillRect(a - .3, 41, .6, 5); if (o.goldtooth) { x.fillStyle = '#ffc83a'; x.fillRect(28.3, 41, 3.4, 4.8); x.fillStyle = '#fff2b0'; x.fillRect(28.8, 42, 1, 1.6); } oval('#e0607a', 32, 51, 5, 2.6); x.restore();
    }
    if (m === 'talk') open(4.6, 4.2, 45, 2); if (m === 'talk2') open(6.4, 2.6, 44.6, 2.4, 0); if (m === 'talk3') open(2.8, 3.4, 45, 0, 0); if (m === 'shout') open(6.6, 6.2, 46, 2.4); if (m === 'ow') open(4.4, 5.2, 45.6, 1.8);
    if (m === 'grit') { x.fillStyle = lip; x.fillRect(24.4, 40.8, 15.2, 7.6); x.fillStyle = '#fffaf0'; x.fillRect(25.6, 42, 12.8, 5.2); x.fillStyle = INK; x.fillRect(25.6, 44.3, 12.8, .6); for (const a of [28.6, 31.8, 35]) x.fillRect(a, 42, .6, 5.2); }
    if (m === 'wobble') { x.strokeStyle = lip; x.lineWidth = 2; x.beginPath(); x.moveTo(25, 45); for (let i = 0; i < 4; i++) x.quadraticCurveTo(26.8 + i * 3.5, 45 + (i % 2 ? 4 : -4), 28.5 + i * 3.5, 45); x.stroke(); }
  }), { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}
/** A shirt, wrapped round the body: draw in units of 64x32, front centre at x = 32. Painted three times finer than that. */
export const torso = draw => fitted(tex(192, 96, x => { x.scale(3, 3); draw(x); }));
const LOOKS = {
  idle: {}, blink: { eyes: 'shut' }, talk: { mouth: 'talk' }, ow: { eyes: 'squeeze', mouth: 'ow' }, ko: { eyes: 'cross', mouth: 'wobble' }, grin: { mouth: 'grin' }, worry: { brow: 'worry', eyes: 'wide', mouth: 'wobble' }, sly: { eyes: 'smug', mouth: 'smug' },
  shock: { eyes: 'wide', mouth: 'ow', brow: 'up' }, cross: { eyes: 'fierce', mouth: 'frown', brow: 'cross' }, happy: { eyes: 'happy', mouth: 'grin', brow: 'up' },
  surprise: { eyes: 'wide', mouth: 'talk3', brow: 'up' }, wince: { eyes: 'squeeze', mouth: 'grit' }, smug: { eyes: 'smug', mouth: 'smug' }, tired: { eyes: 'tired', mouth: 'tired', brow: 'tired' }, focus: { eyes: 'fierce', mouth: 'flat', brow: 'cross' }, effort: { eyes: 'fierce', mouth: 'grit', brow: 'cross' },
};
let voice = null; // whoever spoke last: people standing near turn their heads

const UP = V(0, 1, 0), t1 = V(0, 0, 0), t2 = V(0, 0, 0), t3 = V(0, 0, 0), t4 = V(0, 0, 0), t5 = V(0, 0, 0), dir = V(0, 0, 0);
function span(o, a, b, len) { dir.subVectors(b, a); const d = dir.length() || .001; o.position.copy(a); o.quaternion.setFromUnitVectors(UP, dir.multiplyScalar(1 / d)); o.scale.set(1, d / len, 1); }

export function person(o) {
  const root = new THREE.Group(), g = new THREE.Group(), w = o.w ?? 1; root.add(g);
  const skin = mat(o.skin, { flat: false }), legs = mat(o.legs || '#2b3350'), shoe = mat(o.shoes || '#e8e4da'), glove = mat(o.glove || '#d8324a', { flat: false });
  const sole = mat(o.sole || '#f4ead2'), toe = mat(shade(o.shoes || '#e8e4da', .14)), dk = mat(shade(o.legs || '#2b3350', -.35));
  const top = o.topTex || mat(o.top || '#d85a3a'), sleeve = o.sleeve === 'skin' ? skin : mat(o.sleeve || o.top || '#d85a3a'), fore = o.short ? skin : sleeve;
  const part = (...k) => { const p = group(...k); g.add(p); return p; }, UL = .3, pt = (x, y, z) => V(x, y, z);
  // body: hips at the origin, chest .56 above
  const trunk = limb([0, -.06, 0], [0, .575, 0], .235 * w, .3 * w, top, 10); trunk.scale.z = o.deep ?? .78;
  const body = part(trunk, ball(.29 * w, top.map ? mat(o.top || '#888') : top, 0, .6, 0, [1.07, .44, .88], 10, 5));
  if (o.belly) body.add(ball(.3 * w, top.map ? mat(o.top) : top, 0, .2, .08, [1, .85, .9]));
  if (o.belt) { const b = cyl(.255 * w, .245 * w, .11, 10, o.belt, 0, .01, 0); b.scale.z = .84; body.add(b, box(.13, .1, .05, '#ffcf4a', 0, .01, .22 * w)); }
  else if (!o.x?.includes('coat')) { const b = cyl(.247 * w, .24 * w, .07, 10, dk, 0, -.01, 0); b.scale.z = .84; body.add(b); }
  if (o.pads) for (const s of [1, -1]) body.add(ball(.15 * o.pads, mat(o.top), s * .3 * w, .63, 0, [1.25, .62, 1.05], 8, 5));
  const a = (o.arm ?? 1) * .095; for (const s of [1, -1]) body.add(ball(a * 1.25, sleeve, s * .3 * w, .58, 0, 1, 8, 6));
  // head
  const H = new THREE.Group(), hr = .36 * (o.head ?? 1); g.add(H);
  const faces = new Map(), look = (n, mouth = '', shut = false, gaze = 0) => { const k = n + mouth + shut + gaze; if (!faces.has(k)) faces.set(k, face({ ...o, ...LOOKS[n], ...(o.looks?.[n] || {}), ...(mouth && { mouth }), shut, gaze })); return faces.get(k); };
  const sg = new THREE.SphereGeometry(hr, 14, 10), uv = sg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, clamp(uv.getX(i) * 2, 0, 1)); // the picture covers the front half; the back takes its edge, plain skin
  const skull = put(sg, mat('#fff', { map: look('idle'), flat: false }), 0, 0, 0, [0, 0, 0], o.headShape || [1, 1.02, .95]); H.add(skull);
  if (o.nose !== 0) H.add(ball(.06 * (o.nose || 1), mat(o.noseCol || o.skin, { flat: false }), 0, -.03, hr * .97, [1, .9, 1], 7, 5));
  if (!o.noEars) for (const s of [1, -1]) H.add(ball(.08, skin, s * hr * .99, -.02, -.01, [.55, 1.05, .85], 6, 5));
  hair(H, o, hr); hat(H, o, hr); extras(body, H, o, hr, w);
  o.add?.({ body, head: H, r: hr, w });
  // limbs
  const arm = [], leg = [];
  for (const s of [1, -1]) {
    const gl = o.hands === 'bare' ? part(ball(.085, skin, 0, .02, 0, [1, 1.05, .72], 7, 6), box(.125, .1, .07, skin, 0, .1, .02, [.35, 0, 0]), box(.012, .1, .075, mat(shade(o.skin, -.3)), 0, .1, .021, [.35, 0, 0]), limb([-s * .06, .02, .02], [-s * .105, .09, .06], .034, .026, skin, 5), limb([0, -.08, 0], [0, -.03, 0], a * .98, a * .98, o.cuff || sleeve, 7))
      : part(ball(.178 * (o.gs ?? 1), glove, 0, .08, .005, [1.02, 1.05, .95], 9, 7), ball(.088, glove, -s * .115, .05, .075, [.85, 1.25, .9], 6, 5), limb([0, -.15, 0], [0, -.03, 0], .118, .128, o.cuff || '#f4efe2', 8), limb([0, -.1, 0], [0, -.065, 0], .131, .131, mat(shade(o.glove || '#d8324a', -.3)), 8));
    if (o.hold && s === (o.hold.side || 1)) gl.add(o.hold.make());
    arm.push({ s, up: part(limb([0, 0, 0], [0, UL, 0], a * 1.1, a, sleeve)), lo: part(limb([0, 0, 0], [0, UL, 0], a, a * .85, fore)), el: part(ball(a, fore, 0, 0, 0, 1, 7, 5)), hand: gl, was: V(0, 0, 0), z: 0 });
    leg.push({ s, th: part(limb([0, 0, 0], [0, UL, 0], .14 * w, .12 * w, legs)), sh: part(limb([0, 0, 0], [0, UL, 0], .12 * w, .1 * w, o.shorts ? skin : legs), limb([0, UL - .07, 0], [0, UL - .01, 0], .115 * w, .118 * w, o.shorts ? '#f4efe2' : dk, 7)),
      foot: part(ball(.13, sole, 0, .032, .06, [1.12, .3, 1.66], 7, 3), ball(.125, shoe, 0, .09, .045, [.98, .8, 1.42], 8, 5), ball(.09, toe, 0, .085, .165, [1.08, .72, .95], 5, 4)) });
  }
  if (o.scale) g.scale.setScalar(o.scale);
  OL(g); for (const p of [...g.children]) bake(p);
  root.add(fadeDisc(.55 * w * (o.scale || 1), .5));

  const me = { root, recipe: o, cur: full(o.pose), hr, height: 0 };
  let goal = full(o.pose), speed = 10, queue = [], from = null, seg = 0, faceTemp = 'idle', faceFor = 0, faceBase = 'idle', blink = 1 + Math.random() * 3, walk = 0, stride = 0, seed = Math.random() * 9, turn = 0, gaze = 0, glance = 0, glanceFor = 1 + Math.random() * 3;
  const M = { rate: 2.1, breath: 1, sway: 1, swayRate: .8, bounce: 0, ...o.move }, aim = V(0, 0, 0); // how this person breathes, shifts their weight and bounces
  const paint = (mouth, shut) => { const m = look(faceFor > 0 ? faceTemp : faceBase, mouth, shut, gaze); if (skull.material.map !== m) skull.material.map = m; };
  me.pose = (p, sp = 10) => { goal = full(p); speed = sp; queue = []; return me; };
  /* play([[pose, seconds, ease?], ...], thenPose): exact timing, for punches and gestures */
  me.play = (list, then = 'guard') => { queue = list.map(([p, d, e]) => ({ p: full(p), d, e })); from = me.cur; seg = 0; goal = full(then); speed = 9; return me; };
  me.busy = () => queue.length > 0;
  me.face = (n, secs = 0) => { if (!LOOKS[n] && !o.looks?.[n]) n = 'idle'; if (secs) { faceFor = secs; faceTemp = n; } else faceBase = n; paint(); return me; };
  me.walk = (amount) => { walk = amount; return me; };           // 0 standing, 1 full stride
  me.bob = 0; me.nodBeat = 0; me.breathe = 1; me.talking = false;
  me.watch = null;                                               // look at this: a point in the world, or anybody with headAt()
  /** Where to turn the head: whatever we were told to watch, else whoever is talking close by, else a glance about now and then. */
  function attend(dt, t) {
    if (me.talking) voice = { me, t }; let yaw = null;
    const v = me.watch || (voice && voice.me !== me && Math.abs(t - voice.t) < .5 && voice.me.root.parent === root.parent && root.parent && voice.me.root.position.distanceToSquared(root.position) < 40 ? voice.me : null);
    if (v) { v.headAt ? v.headAt(aim) : aim.copy(v); root.worldToLocal(aim); yaw = Math.atan2(aim.x, aim.z); if (Math.abs(yaw) > 1.9) yaw = null; }
    if (yaw === null) { if ((glanceFor -= dt) < 0) { glance = glance ? 0 : (Math.random() < .5 ? -1 : 1) * (.18 + Math.random() * .22); glanceFor = glance ? .5 + Math.random() * 1.2 : 1.6 + Math.random() * 4; } yaw = glance; }
    const free = Math.abs(me.cur.look) > .3 || walk > .5 || me.cur.hip < .3 ? 0 : 1; turn = lerp(turn, clamp(yaw, -.7, .7) * .8 * free, 1 - Math.exp(-7 * dt));
    const off = (yaw - turn) * free; gaze = off > .1 ? 1 : off < -.1 ? -1 : 0;
  }
  me.update = (dt, t, beat = 0) => {
    if (queue.length) {
      seg += dt; while (queue.length && seg >= queue[0].d) { from = queue[0].p; me.cur = from; seg -= queue[0].d; queue.shift(); }
      if (queue.length) { let k = seg / queue[0].d; k = queue[0].e === 'in' ? k * k : queue[0].e === 'line' ? k : 1 - (1 - k) ** 3; me.cur = mix(from, queue[0].p, k); }
    } else me.cur = mix(me.cur, goal, 1 - Math.exp(-speed * dt));
    if (dt > 0) attend(dt, t);
    if (faceFor > 0 && (faceFor -= dt) < 0) faceFor = 0;
    blink -= dt; const shut = blink < 0; if (blink < -.12) blink = Math.random() < .2 ? .12 : (o.blinks || 1.5) + Math.random() * 3.5; // sometimes twice in a row
    paint(me.talking && !(faceFor > 0) ? ['talk', '', 'talk2', 'talk3', 'talk2', ''][Math.floor(t * 10 + seed) % 6] : '', shut);
    stride += dt * 10.5 * walk; draw(t, beat, dt);
  };
  function draw(t, beat, dt = 0) {
    const P = me.cur, c = Math.sin(stride), d = Math.cos(stride), k = walk, br = Math.sin(t * M.rate + seed) * .014 * M.breath * me.breathe, still = (1 - k) * (1 - P.knee) * (P.hip > .38 ? 1 : 0), sw0 = Math.sin(t * M.swayRate + seed) * .034 * M.sway * still, hopY = M.bounce ? Math.abs(Math.sin(t * 5.2 + seed)) * .03 * M.bounce * still : 0, nod = me.nodBeat * (Math.cos(beat * Math.PI * 2) * .5 + .5);
    const drop = -nod * .035 + Math.abs(d) * .05 * k + hopY - Math.abs(sw0) * .25;
    g.position.set(0, P.y, P.z);
    const hip = t1.set(sw0, P.hip + drop, 0), lean = P.lean + .08 * k + br * .8, tilt = P.tilt + c * .05 * k - sw0 * .5;
    const chest = t2.set(sw0 * .7 + tilt * .3, P.hip + .56 + drop + br - Math.max(0, Math.abs(P.lean) - .3) * .5, lean);
    span(body, hip, chest, .56); body.scale.y = Math.min(1.1, body.scale.y); body.scale.x = 1 + br * .9; body.scale.z = 1 + br * 1.6; body.rotateY(c * .18 * k + sw0 * .8);
    H.position.set(chest.x + tilt * .25, chest.y + .12 + hr * .92, chest.z + lean * .25 + .03); H.rotation.set(P.nod + nod * .13 - .05 * k - br * .8, P.look + turn, tilt + sw0 * .9 + Math.sin(stride) * .04 * k);
    for (const A of arm) {
      const h = A.s > 0 ? P.L : P.R, sw = A.s * c, sh = t3.set(chest.x + A.s * .3 * w, chest.y + .02, chest.z);
      const hd = t4.set(lerp(h[0], A.s * .36, k) * Math.max(1, w * .92), lerp(h[1], .84 + Math.abs(sw) * .08, k) + drop * .8 + br, lerp(h[2], .06 - sw * .4, k));
      const el = t5.copy(sh).lerp(hd, .5); el.x += A.s * P.bend[0]; el.y += P.bend[1]; el.z += P.bend[2] - .06 * k;
      span(A.up, sh, el, UL); span(A.lo, el, hd, UL); A.el.position.copy(el); if (dt > 0) { const v = Math.min(14, A.was.distanceTo(hd) / Math.max(dt, .015)), z = o.hands === 'bare' ? 0 : clamp((v - 3) * .05, 0, .5); A.z = lerp(A.z, z, z > A.z ? .8 : 1 - Math.exp(-16 * dt)); A.hand.scale.set(1 - A.z * .22, 1 + A.z, 1 - A.z * .22); } A.was.copy(hd); // a fast glove stretches
      A.hand.position.copy(hd); A.hand.quaternion.copy(A.lo.quaternion);
    }
    for (const A of leg) {
      const f = A.s > 0 ? P.fL : P.fR, sw = A.s * c, up = Math.max(0, A.s * d);
      const ft = t3.set(lerp(f[0], A.s * .12, k) * w, lerp(f[1], up * .16, k) - P.y * .8, lerp(f[2], .04 + sw * .34, k)), h = t4.set(hip.x + A.s * .13 * w, hip.y + .02, 0);
      const kn = t5.copy(h).lerp(ft, .5); kn.x += A.s * .03; kn.y += .06; kn.z += .08 + up * .1 * k;
      if (P.knee > 0) kn.lerp(dir.set(h.x * 1.3, P.hip + .04, .5), P.knee);
      A.foot.position.copy(ft); A.foot.rotation.x = up * .4 * k - (P.hip < .35 ? .9 : 0); ft.y += .12; const kx = kn.x, ky = kn.y, kz = kn.z;
      span(A.th, h, kn, UL); kn.set(kx, ky, kz); span(A.sh, kn, ft, UL);
    }
    me.height = H.position.y + hr * 1.2;
  }
  me.headAt = (v = new THREE.Vector3()) => H.getWorldPosition(v);
  me.handAt = (s = 1, v = new THREE.Vector3()) => arm[s > 0 ? 0 : 1].hand.getWorldPosition(v);
  for (const n of ['', 'talk']) look('idle', n); draw(0, 0); return me;
}

const dome = (r, m, cut = .55) => put(new THREE.SphereGeometry(r, 12, 7, 0, Math.PI * 2, 0, Math.PI * cut), m, 0, 0, 0);
function hair(H, o, r) {
  const m = mat(o.hair || '#2a1a14'), k = o.style, lid = ['hardhat', 'cap', 'hood'].includes(o.hat); // under a hat only the cap of hair shows
  const cap = (cut, tiltx) => { const d = dome(r * 1.09, m, cut); d.rotation.x = tiltx; H.add(d); };
  const lock = (x, y, z, r0, len, rot, sq = [1, 1, .55]) => H.add(put(new THREE.ConeGeometry(r0, len, 5), m, x, y, z, rot, sq)), burns = () => { for (const s of [1, -1]) H.add(box(.05, .2, .1, m, s * r * .97, .06, .1, [0, 0, s * .06])); };
  if (k === 'short') { cap(.46, -.34); burns(); if (!lid) H.add(put(new THREE.SphereGeometry(r * .62, 7, 5), m, .04, r * .82, r * .42, [.5, 0, -.12], [1.25, .5, .8])); if (!lid && o.hat !== 'band') { lock(-.14, r * .78, r * .82, .08, .2, [2.3, 0, -.5]); lock(.02, r * .76, r * .9, .08, .18, [2.3, 0, -.3]); } }
  if (k === 'slick') { // a proper quiff: three rolls going back, and a widow's peak
cap(.48, -.42); burns(); H.add(put(new THREE.SphereGeometry(.2, 7, 5), m, .05, r * 1.0, r * .66, [.2, 0, -.22], [1.35, .78, .8]), put(new THREE.SphereGeometry(.21, 7, 5), m, .02, r * .98, r * .2, [-.35, 0, -.1], [1.4, .62, 1.3]), put(new THREE.SphereGeometry(.2, 7, 5), m, 0, r * .7, -r * .6, [-.7, 0, 0], [1.45, .7, 1.2]), put(new THREE.ConeGeometry(.1, .24, 5), m, .24, r * 1.02, r * .78, [.3, 0, -1.5], [1, 1, .8]));
    const g = mat(shade(o.hair || '#2a1a14', .28)); for (const x of [-.12, 0, .12]) H.add(limb([x + .04, r * 1.2, r * .86], [x * 1.1 + .02, r * 1.2, r * .1], .012, .016, g, 4));
  }
  if (k === 'flattop') { cap(.42, -.28); H.add(cyl(r * 1.02, r * .92, .34, 10, m, 0, r * .98, -.03)); }
  if (k === 'bun') { cap(.5, -.45); burns(); H.add(gem(.21, 1, m, 0, r * 1.18, -.1), torus(.14, .03, o.tie || '#c04a86', 0, r * 1.0, -.07, [Math.PI / 2, 0, 0], 9), put(new THREE.SphereGeometry(r * .55, 7, 4), m, .12, r * .72, r * .5, [.5, 0, -.5], [1.2, .5, .8]), put(new THREE.SphereGeometry(r * .55, 7, 4), m, -.12, r * .72, r * .5, [.5, 0, .5], [1.2, .5, .8])); }
  if (k === 'messy') { cap(.52, -.42); burns(); H.add(gem(.27, 0, m, .05, r * 1.02, -.14)); for (const [x, y, z, rx, rz, l] of [[.24, .36, .06, .2, -.6, .34], [-.28, .33, .02, .1, .8, .36], [.06, .46, .1, .5, -.1, .34], [-.12, .44, -.12, -.5, .3, .38], [-.36, .14, -.14, -.2, 1.3, .3], [.36, .16, -.14, -.2, -1.2, .32], [.14, .32, .24, 1.0, -.4, .26], [-.06, .34, .26, 1.1, .3, .24], [0, .1, -.4, -1.7, 0, .3]]) lock(x, y, z, .1, l, [rx, 0, rz], [1, 1, .8]); }
  if (k === 'mohawk') { for (let i = 0; i < 7; i++) { const a = -.95 + i * .4, l = .34 + Math.sin(i / 6 * Math.PI) * .22; H.add(put(new THREE.ConeGeometry(.13, l, 4), i % 2 ? m : mat(shade(o.hair, .25)), 0, Math.cos(a) * r * (.95 + l * .8), -Math.sin(a) * r * (.95 + l * .8), [-a, .785, 0].map((v, j) => j === 1 ? 0 : v), [.85, 1, 1.45])); } H.add(put(new THREE.SphereGeometry(r * 1.02, 12, 7, 0, 7, 0, 1.5), mat(shade(o.skin, -.3)), 0, .012, -.02, [-.4, 0, 0])); }
  if (k === 'afro') { H.add(gem(r * 1.3, 1, m, 0, r * .42, -.16)); }
  if (k === 'puffs') { cap(.48, -.4); H.add(box(.03, .05, r * 1.2, mat(shade(o.skin, -.1)), 0, r * 1.04, .0, [-.25, 0, 0])); for (const s of [1, -1]) H.add(gem(.27, 1, m, s * r * .92, r * 1.02, -.08), torus(.13, .035, o.tie || '#35e0c0', s * r * .7, r * .72, -.05, [1.2, s * .6, 0], 8)); }
  if (k === 'pony') { cap(.5, -.4); H.add(limb([0, r * .55, -r * .95], [0, -.15, -r * 1.75], .13, .05, m), torus(.1, .04, o.tie || '#ff5a7a', 0, r * .5, -r * 1.02, [.4, 0, 0], 8)); }
  if (k === 'pigtails') { cap(.5, -.42); for (const x of [-.18, -.06, .06, .18]) H.add(box(.115, .15, .07, m, x, r * .62, r * .86 - Math.abs(x) * .35, [-.35, x * 1.4, 0])); for (const s of [1, -1]) H.add(limb([s * r * .95, r * .34, -.08], [s * r * 1.62, .06, -.12], .1, .14, m), limb([s * r * 1.62, .06, -.12], [s * r * 1.78, -.3, -.1], .14, .03, m), ball(.075, mat(o.tie || '#ff5a7a', { flat: false }), s * r * 1.02, r * .36, -.07, 1, 7, 5)); }
  if (k === 'long') { cap(.5, -.42); for (const s of [1, -1]) H.add(limb([s * .1, r * .95, r * .55], [s * r * .92, -.12, r * .48], .1, .07, m, 5), limb([s * r * .92, -.12, r * .48], [s * r * .86, -r * 1.5, r * .3], .08, .03, m, 5)); H.add(put(new THREE.CylinderGeometry(r * 1.06, r * 1.2, r * 2.1, 12, 1, true, Math.PI * .34, Math.PI * 1.32), mat(o.hair, { side: 2 }), 0, -r * .72, -.02)); }
  if (o.beard) H.add(put(new THREE.SphereGeometry(r * .92, 10, 6), mat(o.beard), 0, -r * .52, r * .26, [0, 0, 0], [.95, .72, .82]));
  if (o.tache) for (const s of [1, -1]) { const k = o.tacheBig || 1; H.add(limb([0, -.1, r * 1.01], [s * .17 * k, -.14, r * .9], .055 * k, .045 * k, mat(o.tache), 6), limb([s * .17 * k, -.14, r * .9], [s * .27 * k, -.15 + .1 * (k - .6), r * .72], .045 * k, .012, mat(o.tache), 6)); }
}
function hat(H, o, r) {
  const c = mat(o.hatCol || '#333'), k = o.hat;
  if (k === 'band') H.add(cyl(r * 1.07, r * 1.07, .1, 14, c, 0, r * .42, 0, [-.1, 0, 0]));
  if (k === 'visor') H.add(cyl(r * 1.08, r * 1.08, .08, 14, c, 0, r * .4, 0), put(new THREE.CylinderGeometry(r * 1.55, r * 1.55, .03, 12, 1, false, -.95, 1.9), c, 0, r * .36, r * .1, [.12, 0, 0]));
  if (k === 'hood') H.add(put(new THREE.SphereGeometry(r * 1.24, 12, 8, 0, 7, 0, Math.PI * .54), c, 0, 0, -.05, [-.62, 0, 0]), put(new THREE.SphereGeometry(r * 1.2, 12, 8), c, 0, -.02, -.15, [0, 0, 0], [1, 1, .85]));
  if (k === 'hardhat') { const d = dome(r * 1.2, c, .42); d.rotation.x = -.12; H.add(d, cyl(r * 1.36, r * 1.36, .05, 14, c, 0, r * .34, .05, [-.12, 0, 0]), box(.1, .07, r * 2.1, '#fff4dc', 0, r * 1.18, 0, [-.12, 0, 0])); }
  if (k === 'cap') { const d = dome(r * 1.14, c, .44); d.rotation.x = -.3; H.add(d, box(.36, .04, .28, c, 0, r * .4, -r * 1.25, [.25, 0, 0])); }
}
function extras(g, H, o, r, w) {
  const x = o.x || [], cy = .56;
  if (x.includes('phones')) { H.add(torus(r * 1.2, .04, '#20242e', 0, .02, -.02, [0, 0, 0], 12, Math.PI)); for (const s of [1, -1]) H.add(cyl(.14, .14, .12, 9, mat(o.phoneCol || '#ff5a3a', { glow: .4 }), s * r * 1.17, -.02, -.01, [0, 0, Math.PI / 2])); }
  if (x.includes('glasses')) { const q = o.lens || 1; for (const s of [1, -1]) H.add(torus(.105 * q, .024, o.frame || '#20242e', s * .13 * q, .03, r * .97, [0, s * .3, 0], 9), cyl(.095 * q, .095 * q, .015, 9, mat('#bfeaff', { opacity: .06 }), s * .13 * q, .03, r * .96, [Math.PI / 2, 0, 0])); H.add(box(.07, .025, .03, o.frame || '#20242e', 0, .04, r * 1.02)); for (const s of [1, -1]) H.add(limb([s * .235 * q, .05, r * .9], [s * r * 1.02, .03, 0], .014, .014, o.frame || '#20242e', 4)); }
  if (x.includes('shades')) H.add(box(.56, .15, .1, o.shade || '#14121c', 0, .04, r * .92), box(.18, .03, .03, o.shine || '#6b5cff', -.13, .08, r * 1.04));
  if (x.includes('laser')) H.add(box(.58, .16, .1, '#1a1018', 0, .04, r * .92), box(.5, .06, .04, mat('#ff2a4a', { glow: 2 }), 0, .045, r * 1.03));
  if (x.includes('chain')) g.add(torus(.2 * w, .03, mat('#ffc83a', { glow: .15 }), 0, cy + .02, .1, [1.15, 0, 0], 12), cyl(.08 * (o.coin || 1), .08 * (o.coin || 1), .03, 9, mat('#ffc83a', { glow: .25 }), 0, cy - .14, .3 * w, [Math.PI / 2 - .2, 0, 0]));
  if (x.includes('medals')) for (const [s, c] of [[-1, '#ffc83a'], [1, '#ffc83a'], [0, '#cfd6e2']]) g.add(limb([s * .16, cy + .08, .14], [s * .09, cy - .2, .25], .018, .018, '#e2374f', 4), cyl(.07, .07, .025, 9, mat(c, { glow: .25 }), s * .1, cy - .24 - (s ? 0 : .06), .27, [Math.PI / 2, 0, 0]));
  if (x.includes('towel')) g.add(torus(.22 * w, .07, '#eef2f4', 0, cy + .08, -.02, [1.35, 0, 0], 10), limb([.17, cy + .06, .2], [.2, cy - .32, .27], .07, .08, '#eef2f4', 5));
  if (x.includes('bag')) g.add(limb([.24, cy + .1, .1], [-.24, .06, .22], .03, .03, '#5b4030', 5), box(.3, .24, .14, '#7a5638', -.36, .02, .06, [0, .3, 0]), box(.2, .06, .02, '#ffe9a8', -.36, .06, .14, [0, .3, 0]));
  if (x.includes('lanyard')) g.add(limb([.14, cy + .08, .14], [0, cy - .2, .26], .015, .015, '#e2374f', 4), limb([-.14, cy + .08, .14], [0, cy - .2, .26], .015, .015, '#e2374f', 4), box(.13, .17, .02, '#fffaf0', 0, cy - .28, .27), box(.07, .07, .02, '#3a6ee0', 0, cy - .25, .28));
  if (x.includes('coat')) { const c = cyl(.27, .42, .55, 9, mat(o.top), 0, -.12, 0); c.scale.z = .85; g.add(c); }
  if (x.includes('skirt')) g.add(cyl(.25, .37, .3, 9, mat(o.legs), 0, -.04, 0));
  if (x.includes('tie')) g.add(box(.09, .34, .03, o.tieCol || '#e84a5f', 0, cy - .17, .27 * w, [-.08, 0, 0]), box(.1, .07, .05, o.tieCol || '#e84a5f', 0, cy + .03, .25 * w));
  if (x.includes('headset')) H.add(torus(r * 1.14, .025, '#20242e', 0, .02, -.02, [0, 0, 0], 12, Math.PI), cyl(.1, .1, .08, 8, '#20242e', r * 1.12, -.02, 0, [0, 0, Math.PI / 2]), limb([r * 1.12, -.04, .04], [r * .55, -.2, r * .98], .015, .015, '#20242e', 4), ball(.035, '#20242e', r * .52, -.2, r * .99, 1, 6, 5));
}
