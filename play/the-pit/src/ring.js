// The fight stage: side-on ring, two fighters, a crowd, and everything that makes a punch feel like a punch.
import { THREE, T, V, mat, ball, torus, rain, box, plane, cyl, put, group, at, spot, point, sun, beam, specks, cam, project, tex, fitted, reseed, bake, fx, lerp, clamp, rnd, rr, pick, gem, limb, pool as glow, OL } from './kit.js';
import { summon } from './cast.js';
import { makeWhale } from './whale.js';
import * as P from './props.js';


// Where everybody stands. The normal fight is seen side on. A boss is seen from over your shoulder, and the picture is shifted
// left by `shift` pixels so that he fills the part of the screen that the quote pad leaves free.
const SIDE = { you: [-1.18, .7, Math.PI / 2 - .3, 1.18], them: [1.14, .55, -Math.PI / 2 + .5, 1.18] };
const BEHIND = { you: [-1.62, 2.7, Math.PI - .5, .84], them: [1.05, -1.7, -.2, .93], eye: [-2.9, 3.5, 8.6], look: [.4, 2.95, -1.4], shift: 64 };

// ---------- the places. Every rival brings their own: a backdrop, two colours of light, a crowd and a way in.
const SKINS = ['#6a4a5a', '#8a6060', '#4a3448', '#a87a68', '#5a3a3a'];
/** Rows of people in the dark, one baked mesh a row, so that a full house costs a handful of draw calls. extra(kind) may hand one of them something to hold. */
function stand(s, { rows = 3, n = 15, z = -6.1, y = .35, gap = 1.12, deep = 1.15, rise = .62, cols, bow = 0, x0 = 0, extra, arms = .25, size = 1 }) {
  const out = [];
  for (let r = 0; r < rows; r++) {
    const row = new THREE.Group();
    for (let i = 0; i < n; i++) {
      const x = x0 + (i - (n - 1) / 2) * gap + (r % 2) * gap * .5 + rr(-.16, .16), c = pick(cols), sk = pick(SKINS), k = rr(.9, 1.12) * size, g = group(cyl(.24, .4, .95, 6, c, 0, .42, 0), gem(.29, 1, sk, 0, 1.16, 0));
      const top = rnd(); if (top < .35) g.add(put(new THREE.SphereGeometry(.31, 6, 3, 0, 7, 0, 1.5), pick(cols), 0, 1.2, -.03)); else if (top < .7) g.add(gem(.28, 0, pick(['#1c1420', '#3a2430', '#5a3a2a']), 0, 1.3, -.08));
      if (rnd() < arms) { const h = rnd() < .5 ? 1 : -1; g.add(limb([h * .28, .75, 0], [h * .46, 1.55, .1], .09, .07, c, 5), extra ? extra(h) : gem(.1, 0, sk, h * .46, 1.62, .1)); }
      row.add(at(OL(g, true), x, y + r * rise, z - r * deep + Math.abs(x) * bow, rr(-.25, .25), k));
    }
    row.traverse(m => { m.castShadow = false; }); bake(row); row.userData.off = r * 1.9; s.add(row); out.push(row);
  }
  return out;
}
const cloth = (a, b, w = 64, h = 64) => tex(w, h, x => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b; for (let i = 0; i < w; i += 8) x.fillRect(i, 0, 3, h); });
/** The canvas: boards showing through, scuffs, tape, a painted ring and whatever emblem the night calls for. */
const mats = (bg, line, spotCol, emblem) => { const t = tex(256, 256, x => {
  x.fillStyle = bg; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 16; i++) { x.fillStyle = `rgba(60,30,50,${i % 2 ? .05 : .02})`; x.fillRect(0, i * 16, 256, 16); }
  for (let i = 0; i < 170; i++) { x.fillStyle = i % 4 ? 'rgba(70,40,50,.09)' : 'rgba(255,255,255,.10)'; x.save(); x.translate(rnd() * 256, rnd() * 256); x.rotate(rr(-.5, .5)); x.fillRect(0, 0, rr(3, 22), rr(1, 3)); x.restore(); }
  x.strokeStyle = line; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 76, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(128, 128, 84, 0, 7); x.stroke(); x.fillStyle = spotCol; x.beginPath(); x.arc(128, 128, 58, 0, 7); x.fill(); emblem?.(x);
  x.fillStyle = 'rgba(255,255,255,.35)'; for (const [a, b, r] of [[60, 190, .7], [196, 64, -.8], [206, 186, .2]]) { x.save(); x.translate(a, b); x.rotate(r); x.fillRect(-10, -2, 20, 4); x.fillRect(-2, -10, 4, 20); x.restore(); }
  for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(70,30,60,.16)'; x.beginPath(); x.arc(rr(50, 206), rr(70, 200), rr(1, 3), 0, 7); x.fill(); } // drips
}); return t; };
const sky = (stops, draw, w = 128, h = 72, glow = .95) => fitted(tex(w, h, x => { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([k, c]) => g.addColorStop(k, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); draw?.(x, w, h); }), glow);
const lampAt = (x, y, z, c, r = .5) => OL(group(put(new THREE.CylinderGeometry(.1, r, r * .62, 10, 1, true), mat(c, { side: 2 }), x, y, z), ball(r * .34, mat('#fff0c0', { glow: 2.2 }), x, y - .12, z, 1, 7, 5), limb([x, y + .2, z], [x, 10, z], .02, .02, '#1a1420', 4)));

const PLACES = {
  // LENNY: a product launch nobody asked for. Gold curtain, marquee bulbs, chandeliers and a wall of photographers.
  lenny: (s, f) => {
    const gold = ['#b9791c', '#d2952a', '#9a5f16', '#c98a22'];
    for (let i = 0; i < 46; i++) f.add(cyl(.34, .4, 10, 6, gold[i % 4], -13 + i * .58, 5, -10.4 + (i % 2) * .14)); // pleats
    for (let i = 0; i < 9; i++) f.add(put(new THREE.SphereGeometry(1.75, 10, 5, 0, 7, 1.57, 1.57), i % 2 ? '#7a2468' : '#8f2c78', -12.4 + i * 3.1, 9.6, -9.8, [0, 0, 0], [1, 1.05, .3])); // swags
    const sign = fitted(tex(160, 64, x => { x.fillStyle = '#4a1440'; x.fillRect(0, 0, 160, 64); x.fillStyle = '#2c0a2a'; x.fillRect(7, 7, 146, 50); x.fillStyle = '#ffd76a'; for (let i = 0; i < 20; i++) { x.fillRect(4 + i * 8, 2, 3, 3); x.fillRect(4 + i * 8, 59, 3, 3); } for (let i = 1; i < 7; i++) { x.fillRect(2, 1 + i * 8, 3, 3); x.fillRect(155, 1 + i * 8, 3, 3); } x.font = '32px "Press Start 2P"'; x.textAlign = 'center'; x.fillStyle = '#ff9a2a'; x.fillText('LIFT', 82, 52); x.fillStyle = '#fff2b8'; x.fillText('LIFT', 80, 50); }), 1.15);
    f.add(box(6.6, 2.9, .2, '#6a1c58', -2.1, 6.2, -9.7), plane(6.3, 2.6, sign, -2.1, 6.2, -9.58));
    const ban = fitted(tex(128, 48, x => { x.fillStyle = '#fff4dc'; x.fillRect(0, 0, 128, 48); x.font = '8px Silkscreen'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = (i + j) % 2 ? '#8a2be0' : '#c9831a'; x.fillText((i + j) % 2 ? 'LUNCH' : 'LIFT', 3 + i * 33, 10 + j * 12); } }));
    f.add(plane(13, 3.2, ban, -1, 2.9, -9.55));
    for (const [X, Y] of [[-6.4, 6.3], [4.9, 6.9]]) { const g = group(torus(.95, .05, mat('#ffcf4a', { glow: .4 }), X, Y, -6.6, [1.57, 0, 0], 12), torus(.55, .04, mat('#ffcf4a', { glow: .4 }), X, Y + .45, -6.6, [1.57, 0, 0], 10), limb([X, Y, -6.6], [X, 11, -6.6], .03, .03, '#ffcf4a', 4)); for (let i = 0; i < 8; i++) { const a = i * .785; g.add(ball(.13, mat('#ffe9a8', { glow: 1.9 }), X + Math.cos(a) * .95, Y + .14, -6.6 + Math.sin(a) * .95, 1, 6, 4), put(new THREE.ConeGeometry(.07, .24, 4), mat('#ffe9c8', { glow: .6 }), X + Math.cos(a) * .7, Y - .22, -6.6 + Math.sin(a) * .7, [3.14, 0, 0])); } f.add(g); }
    return { fog: ['#4a2030', 13, 34], canvas: mats('#e6d2a4', '#b0701a', '#7a2468', x => { x.font = '40px "Press Start 2P"'; x.textAlign = 'center'; x.fillStyle = '#d2952a'; x.fillText('$', 131, 148); }), ropes: ['#ffd76a', '#8f2c78', '#ffd76a'], posts: ['#8a2be0', '#e8a92a'], step: ['#5a2438', '#6e2e44', '#ffcf4a'],
      crowd: { cols: ['#4a2236', '#5a2a48', '#6a3a2c', '#3a1c3a', '#7a4a2a'], arms: .62, extra: h => group(box(.32, .22, .16, '#1a1420', h * .46, 1.66, .14), cyl(.08, .08, .1, 7, '#c9ccd8', h * .46, 1.66, .26, [1.57, 0, 0])) }, who: [['vega', .1, 0], ['biglot', -2.3, .2], ['river', 3.5, -.3], ['dot', -5.6, .4]],
      hemi: ['#a86a9a', '#6a3420', 1.5], key: ['#ffdf9a', 92], rim: [['#ff5ab0', 1.7], ['#ffb23a', 1.9]], back: ['#ffb84a', 34, 0, 4.4, -7.4], fill: ['#ffe2b0', 30], beams: [['#ffe2a0', -5, -1.6], ['#ff8ad0', 4.5, 1.6]], dust: '#ffe9b0', flash: 2.6, grade: { exposure: 1.06, sat: 1.12, vignette: .42 } };
  },
  // JACK: the old floor, still running because nobody has told it. Sepia boards, green screens, paper coming down like snow.
  jack: (s, f) => {
    f.add(plane(44, 14, mat('#fff', { map: T.planks(['#4a3a22', '#54422a', '#3f311e'], '#241a10') }), 0, 5, -11));
    const rows = tex(256, 96, x => { x.fillStyle = '#0a1a12'; x.fillRect(0, 0, 256, 96); x.font = '8px Silkscreen'; const n = ['CORN', 'WHT', 'OATS', 'GOLD', 'TIN', 'TEA', 'PORK', 'WOOL', 'COAL', 'RYE']; for (let j = 0; j < 9; j++) for (let i = 0; i < 3; i++) { const X = 6 + i * 84, Y = 15 + j * 10, up = rnd() < .5; x.fillStyle = '#e8c878'; x.fillText(n[(j * 3 + i * 7) % 10], X, Y); x.fillStyle = up ? '#6dff9a' : '#ffb04a'; x.fillText((rr(10, 99)).toFixed(1), X + 32, Y); x.fillText(up ? '+' : '-', X + 60, Y); } x.fillStyle = 'rgba(0,0,0,.4)'; for (let j = 0; j < 96; j += 10) x.fillRect(0, j + 6, 256, 1); });
    f.add(box(13.4, 4.7, .3, '#6a4a24', -1.1, 6.1, -10.6), plane(12.9, 4.2, fitted(rows, .95), -1.1, 6.1, -10.42), box(4.4, .62, .2, '#8a6a34', -1.1, 8.75, -10.4));
    const clock = fitted(tex(32, 32, x => { x.fillStyle = '#241a10'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#f3e6c4'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill(); x.fillStyle = '#241a10'; for (let i = 0; i < 12; i++) x.fillRect(15.5 + Math.cos(i * .524) * 11.5, 15.5 + Math.sin(i * .524) * 11.5, 1.6, 1.6); x.fillRect(15, 6, 2, 11); x.fillRect(15, 15, 8, 2); }), .5); f.add(put(new THREE.CircleGeometry(.95, 14), clock, 7.1, 6.8, -10.4));
    // towers of old terminals either side
    const scr = [0, 1, 2].map(k => fitted(tex(24, 18, x => { x.fillStyle = '#06281a'; x.fillRect(0, 0, 24, 18); x.fillStyle = '#6dffa0'; if (k === 0) { let y = 10; for (let i = 2; i < 22; i++) { y = clamp(y + pick([-2, -1, 0, 1, 1]), 3, 15); x.fillRect(i, y, 1, 2); } } else for (let j = 0; j < 6; j++) x.fillRect(2, 2 + j * 2.6, k === 1 ? rr(5, 19) : rr(3, 10), 1.2); }), 1.25));
    for (const [X, Z, r, n] of [[-7.6, -5.2, .5, 4], [-6.2, -7.4, .3, 5], [7.7, -6, -.5, 5]]) for (let i = 0; i < n; i++) for (const d of i < n - 1 ? [-.5, .5] : [0]) f.add(at(group(box(.94, .78, .7, i % 2 ? '#b8a67c' : '#a8956a', 0, .4, 0), plane(.7, .54, pick(scr), 0, .43, .36), box(.3, .03, .02, '#5a4a30', 0, .07, .36)), X + d * Math.cos(r) + rr(-.05, .05), i * .8, Z - d * Math.sin(r), r + rr(-.12, .12)));
    for (const X of [-4.6, .3, 5.0]) f.add(lampAt(X, 6.4, -4.6, '#2a6a48', .7));
    return { fog: ['#2c2414', 13, 32], canvas: mats('#dcc48e', '#7a5a2a', '#2f6a48', x => { x.font = '30px "Press Start 2P"'; x.textAlign = 'center'; x.fillStyle = '#e8c878'; x.save(); x.translate(130, 152); x.scale(1, 1.5); x.fillText("'87", 0, 0); x.restore(); }), ropes: ['#f0dca8', '#2fa36b', '#f0dca8'], posts: ['#2a6a48', '#b8862a'], step: ['#4a3420', '#5c4228', '#d8a83a'],
      crowd: { cols: ['#8a3a2a', '#b08a2a', '#2f6a48', '#3a4a6a', '#8a6a3a'], arms: .6, extra: h => box(.2, .3, .02, pick(['#f3e6c4', '#f2b8b0', '#bcd9e8']), h * .47, 1.76, .12) }, who: [['vega', .3, 0], ['gary', 2.0, -.2], ['biglot', -2.2, .2], ['lemma', 3.6, -.3]],
      hemi: ['#8a8a5a', '#4a3018', 1.55], key: ['#ffdca0', 86], rim: [['#5aff9a', 1.7], ['#ff9a3a', 1.5]], back: ['#5aff9a', 24, -5.5, 3, -4.6], fill: ['#ffdca8', 30], beams: [['#ffd890', .3, 0], ['#ffd890', -4.6, -3]], dust: '#f3e6c4', paper: 46, grade: { exposure: 1.08, sat: .98, vignette: .45, tint: '#fff4dc' } };
  },
  // NANO: the coldest room in the building. Aisles of servers, light in strips, frost on the floor.
  nano: (s, f) => {
    f.add(plane(44, 14, '#0c1a26', 0, 5, -13)); const face = [0, 1, 2].map(() => fitted(tex(32, 80, x => { x.fillStyle = '#0a1620'; x.fillRect(0, 0, 32, 80); for (let j = 0; j < 15; j++) { x.fillStyle = '#142836'; x.fillRect(2, 2 + j * 5.2, 28, 4); for (let i = 0; i < 8; i++) if (rnd() < .5) { x.fillStyle = pick(['#35e0c0', '#35e0c0', '#6ab8ff', '#bffff0', '#ff4a6a']); x.fillRect(4 + i * 3.2, 3.4 + j * 5.2, 1.6, 1.4); } } }), 1.35));
    for (const [X, Z, r] of [[-9.6, -4.4, .85], [-8.4, -6.6, .7], [-7, -8.6, .5], [-5, -10, .25], [-2.8, -10.6, .1], [-.5, -10.8, 0], [1.8, -10.6, -.1], [4.1, -10, -.25], [6.2, -8.6, -.5], [7.8, -6.6, -.7]]) f.add(at(group(box(2, 5.6, 1.1, '#12222e', 0, 2.8, 0), plane(1.8, 5.2, pick(face), 0, 2.8, .56), box(1.9, .08, .1, mat('#7afff0', { glow: 1.8 }), 0, 5.66, .5)), X, 1, Z, r));
    for (let i = 0; i < 5; i++) f.add(box(26, .1, .22, mat(i % 2 ? '#8ae8ff' : '#7afff0', { glow: 1.7 }), 0, 8.2 - i * .06, -9 + i * 2.6)); // strips in the ceiling
    for (let i = 0; i < 12; i++) { const x = -9 + i * 1.6; f.add(limb([x, 7.7, -9.2], [x + rr(-.6, .6), 6.6, -9.4], .05, .05, pick(['#1fa890', '#3a6ee0', '#2a3a4a', '#e2374f']), 4)); } f.add(box(24, .16, .8, '#1c303e', 0, 7.7, -9.2));
    return { fog: ['#0c2434', 12, 30], canvas: mats('#a9c6cc', '#1f8a90', '#16404e', x => { x.strokeStyle = '#35e0c0'; x.lineWidth = 3; for (const a of [0, 1.57, 3.14, 4.71]) { x.save(); x.translate(128, 128); x.rotate(a); x.strokeRect(-14, -14, 28, 28); x.beginPath(); x.moveTo(-6, -14); x.lineTo(-6, -40); x.lineTo(8, -52); x.moveTo(6, -14); x.lineTo(6, -34); x.stroke(); x.restore(); } }), ropes: ['#bffff0', '#35e0c0', '#bffff0'], posts: ['#1f8a90', '#6a3ad8'], step: ['#16303e', '#1c3c4c', '#35e0c0'],
      crowd: { rows: 2, cols: ['#1c3444', '#243a5a', '#2a2a52', '#1a4a50'], arms: .4, extra: h => box(.18, .28, .03, mat('#7afff0', { glow: 1.5 }), h * .47, 1.76, .12) }, who: [['vega', .3, 0], ['dot', -3.9, .3], ['gary', -2, .2], ['polly', 3.6, -.3]],
      hemi: ['#5ab0d0', '#1c2a4a', 1.45], key: ['#dffaff', 84], rim: [['#35e0ff', 2.3], ['#8a5aff', 1.9]], back: ['#35e0c0', 30, 0, 3.4, -6], fill: ['#d8ecff', 28], beams: [['#9afff0', -.4, .4]], dust: '#bffff0', mist: '#6af0ff', grade: { exposure: 1.05, sat: 1.1, vignette: .42, tint: '#f0fbff' } };
  },
  // MOE: a rooftop, a rocket, an enormous moon and a chart that only goes up.
  moe: (s, f) => {
    f.add(plane(48, 24, sky([[0, '#160a3a'], [.45, '#4a1a7a'], [.72, '#c02a8a'], [1, '#ff7a6a']], (x, w, h) => { for (let i = 0; i < 70; i++) { x.fillStyle = rnd() < .3 ? '#ffe9ff' : '#b08ae0'; x.fillRect(rnd() * w | 0, rnd() * h * .6 | 0, 1, 1); } }, 192, 96, .9), 0, 7, -17));
    const moon = fitted(tex(64, 64, x => { x.fillStyle = '#fff0c8'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#f0c8a8'; for (const [a, b, r] of [[20, 22, 8], [42, 16, 5], [38, 42, 10], [16, 46, 5], [52, 34, 4]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } }), 1.05); f.add(put(new THREE.CircleGeometry(3.1, 26), moon, -4.4, 7.2, -16));
    for (let i = 0; i < 17; i++) { const h = rr(2.4, 6.2), w = rr(1.4, 2.4), X = -15 + i * 1.95; f.add(box(w, h, 1, pick(['#241246', '#2c1450', '#1c0e3a']), X, h / 2, -14.2 + (i % 3) * .4)); for (let k = 0; k < 7; k++) f.add(box(.16, .2, .02, mat(pick(['#ffcf4a', '#ff7ac0', '#7ae0ff']), { glow: 1.2 }), X + rr(-w * .38, w * .38), rr(1.4, h - .3), -13.1)); }
    // the chart: neon candles, all going the right way
    let y = 2.9; for (let i = 0; i < 12; i++) { const up = i % 4 !== 2, h = rr(.35, 1.0); y += up ? h * .62 : -h * .5; const c = mat(up ? '#4affc0' : '#ff3f8e', { glow: 1.5 }); f.add(box(.34, h, .1, c, -8.6 + i * .78, y, -11), box(.07, h + .7, .06, c, -8.6 + i * .78, y, -11)); }
    const pk = mat('#ff3f8e', { glow: 1.7 }), rk = group(cyl(.75, .85, 3.4, 10, '#e8dcf4', 0, 3.2, 0), put(new THREE.ConeGeometry(.76, 1.6, 10), '#ff3f8e', 0, 5.7, 0), cyl(.55, .8, .5, 9, '#4a3a6a', 0, 1.3, 0), torus(.8, .06, pk, 0, 4.7, 0, [1.57, 0, 0], 12), torus(.86, .06, pk, 0, 2.0, 0, [1.57, 0, 0], 12), cyl(.36, .36, .1, 12, '#ffcf4a', 0, 3.7, .74, [1.57, 0, 0]), cyl(.26, .26, .12, 12, mat('#7ae0ff', { glow: 1.1 }), 0, 3.7, .76, [1.57, 0, 0]));
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + .5; rk.add(box(.12, 1.5, .8, '#8a2be0', Math.cos(a) * 1.05, 1.5, Math.sin(a) * 1.05, [0, -a + 1.57, 0])); } at(OL(rk), 5.4, .8, -9.6, 0, 1.28); rk.rotation.z = -.08; f.add(rk);
    f.add(box(40, .5, .5, '#2a1648', 0, 1.6, -11.8));
    return { fog: ['#3a1860', 16, 46], canvas: mats('#e8c8e0', '#ff3f8e', '#4a2ad0', x => { x.fillStyle = '#ffcf4a'; x.beginPath(); x.arc(128, 128, 34, 0, 7); x.fill(); x.fillStyle = '#4a2ad0'; x.beginPath(); x.arc(142, 120, 30, 0, 7); x.fill(); }), ropes: ['#ff7ac0', '#7ae0ff', '#ff7ac0'], posts: ['#ff3f8e', '#4a2ad0'], ropeGlow: .7, step: ['#3a1a5a', '#4a2270', '#ff3f8e'],
      crowd: { rows: 2, cols: ['#5a2a7a', '#7a2a6a', '#3a2a8a', '#2a4a8a', '#8a3a5a'], arms: .5, extra: h => limb([h * .46, 1.6, .1], [h * .5, 2.1, .1], .035, .035, mat(pick(['#7affe0', '#ff7ac0', '#ffe06a']), { glow: 1.9 }), 4) }, who: [['vega', .3, 0], ['dot', -4.0, .3], ['lenny', 2.0, -.2], ['lemma', 3.6, -.3]],
      hemi: ['#a86ae0', '#7a2a5a', 1.6], key: ['#ffe0f0', 80], rim: [['#3ad8ff', 2.4], ['#ff3f9a', 2.3]], back: ['#ff5aa8', 40, 4.6, 2.2, -7], fill: ['#ffd8e8', 28], beams: [['#ff8ad8', -5, -2], ['#7ae0ff', 4, 1.4]], dust: '#ffc0f0', smoke: [5.4, .9, -8.6], grade: { exposure: 1.06, sat: 1.18, vignette: .36 } };
  },
  // GLASS JAW: the training room. Chalk sums right up the wall, yellow daylight lamps in a row, wall bars.
  gym: (s, f) => {
    f.add(plane(44, 14, mat('#fff', { map: T.brick('#58695e', '#64766a', '#2c3a38') }), 0, 5, -10));
    const chalk = tex(256, 104, x => {
      x.fillStyle = '#23483f'; x.fillRect(0, 0, 256, 104); for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(230,240,220,.05)'; x.beginPath(); x.ellipse(rnd() * 256, rnd() * 104, rr(10, 40), rr(4, 12), rr(-.3, .3), 0, 7); x.fill(); }
      x.font = '8px Silkscreen'; const L = ['17 x 6 = 102', '144 / 12', '25% OF 80', '9 x 9 = 81', '3/8 = .375', '63 + 48', '15 x 15 = 225', '1000 - 377', '7 x 13 = 91', '2^10 = 1024', '.2 x .3', '11 x 12']; L.forEach((l, i) => { x.save(); x.translate(8 + (i % 3) * 84, 16 + (i / 3 | 0) * 25); x.rotate(rr(-.05, .05)); x.fillStyle = i % 4 === 1 ? '#ffe06a' : i % 5 === 3 ? '#ffb0b8' : '#eef4e4'; x.fillText(l, 0, 0); if (i % 3 === 0) x.fillRect(0, 3, 50, 1); x.restore(); });
      x.strokeStyle = '#eef4e4'; x.lineWidth = 1.6; x.beginPath(); x.arc(226, 88, 10, 0, 7); x.moveTo(218, 80); x.lineTo(234, 96); x.stroke();
    });
    f.add(box(13.2, 5.5, .2, '#8a6236', -.7, 5.5, -9.8), plane(12.6, 5, fitted(chalk, .3), -.7, 5.5, -9.66), box(12.8, .14, .36, '#a87a48', -.7, 2.86, -9.5)); for (let i = 0; i < 6; i++) f.add(box(.3, .08, .08, pick(['#fffaf0', '#ffe06a', '#ffb0b8']), -5 + i * 1.7, 2.98, -9.4));
    for (const X of [-9, 8.4]) { for (let i = 0; i < 9; i++) f.add(limb([X - 1.1, 1 + i * .62, -9.5], [X + 1.1, 1 + i * .62, -9.5], .06, .06, '#d2a060', 5)); for (const d of [-1.15, 0, 1.15]) f.add(box(.14, 6, .3, '#a87a48', X + d, 3.4, -9.7)); }
    for (let i = 0; i < 4; i++) f.add(lampAt(-6.3 + i * 4.1, 6.9, -3.6, '#ffc928', .85));
    f.add(at(P.bag('#c8452e'), 6.6, 0, -5.2), at(P.gallows(), 7.6, 0, -5.2, Math.PI), at(P.bag('#3a6a8a'), -7.4, 0, -5), at(P.gallows(), -8.4, 0, -5));
    return { fog: ['#2a3a34', 14, 36], canvas: mats('#efe4c4', '#3a7a6a', '#e8b42a', x => { x.font = '20px "Press Start 2P"'; x.textAlign = 'center'; x.fillStyle = '#5a3a10'; x.fillText('1+1', 130, 138); }), ropes: ['#fff4dc', '#ffc928', '#fff4dc'], posts: ['#3a7a6a', '#d8502e'], step: ['#5a4630', '#6c5438', '#ffc928'],
      crowd: { rows: 2, cols: ['#3a5a5a', '#6a5a3a', '#7a4a3a', '#44607a'], arms: .4, extra: h => box(.34, .3, .02, '#fffaf0', h * .47, 1.76, .12) }, who: [['vega', .2, 0], ['biglot', -2.2, .2], ['gary', 2, -.2], ['river', 3.6, -.3]],
      hemi: ['#b8c8b0', '#6a5030', 1.5], key: ['#fff0b8', 92], rim: [['#6ad8c8', 1.5], ['#ffb84a', 1.7]], back: ['#ffd86a', 26, 0, 4.6, -6.4], fill: ['#ffedc8', 28], beams: [['#ffe48a', -6.3, -5.6], ['#ffe48a', -2.2, -1.8], ['#ffe48a', 1.9, 1.7], ['#ffe48a', 6, 5.4]], dust: '#fff4d0', grade: { exposure: 1.03, sat: 1.06, vignette: .34, tint: '#fffbea' } };
  },
};

/** The big night: a drowned arena. One white light, a great deal of blue, and you, small, at the front of it. */
function bossSet(s, fixed) {
  const night = { fog: ['#071a44', 11, 34], grade: { exposure: 1.08, sat: 1.1, vignette: .5 }, bubbles: true };
  fixed.add(plane(60, 60, '#081430', 0, 0, 0, [-Math.PI / 2, 0, 0]), plane(60, 26, '#0a2050', 0, 9, -17));
  fixed.add(P.pit({ r: 5, matTex: mats('#9ab4d8', '#1c4a9a', '#12306e', x => { x.fillStyle = '#6a9ae0'; x.beginPath(); x.ellipse(122, 130, 34, 17, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(150, 128); x.lineTo(176, 108); x.lineTo(172, 130); x.lineTo(178, 148); x.fill(); x.fillStyle = '#0c1c44'; x.fillRect(100, 124, 4, 4); }), skipRopes: [0, 1, 2, 7], skipPosts: [0, 1, 2, 3], ropes: ['#dff0ff', '#4a8aff', '#dff0ff'], posts: ['#2a5ac8', '#dff0ff'], step: '#122a5a', step2: '#183468', trim: '#4a9aff' }));
  // portholes, with something large going past outside
  for (const X of [-9, -3.4, 2.2, 7.8]) { const w = fitted(tex(48, 48, x => { const g = x.createRadialGradient(24, 12, 2, 24, 24, 30); g.addColorStop(0, '#9ae8ff'); g.addColorStop(.5, '#2a7ad0'); g.addColorStop(1, '#0a2a6a'); x.fillStyle = g; x.fillRect(0, 0, 48, 48); x.fillStyle = 'rgba(8,24,70,.75)'; const k = rr(8, 30); x.beginPath(); x.ellipse(k, 32, 12, 4, .2, 0, 7); x.fill(); x.fillRect(k + 10, 28, 5, 8); }), 1.0); fixed.add(put(new THREE.CircleGeometry(1.9, 18), w, X, 8.6, -16.2), torus(2, .22, '#3a5a9a', X, 8.6, -16.1, [0, 0, 0], 16)); for (let i = 0; i < 8; i++) fixed.add(ball(.1, '#8ab0e8', X + Math.cos(i * .785) * 2, 8.6 + Math.sin(i * .785) * 2, -15.85, 1, 5, 3)); }
  const rows = stand(s, { rows: 6, n: 22, x0: 2.2, z: -8, y: .6, gap: 1.2, deep: 1.3, rise: 1, bow: .12, cols: ['#14306a', '#1a3a7a', '#102654', '#22407e', '#1a2a62'], arms: .3, extra: h => rnd() < .5 ? box(.16, .26, .03, mat('#bfe8ff', { glow: 1.6 }), h * .47, 1.76, .12) : box(.24, .3, .02, '#9ab8d8', h * .47, 1.76, .12) });
  fixed.add(box(16, .18, .18, '#1c3468', 0, 8.3, -3.6), box(16, .18, .18, '#1c3468', 0, 8.9, -3.6));
  for (const X of [-7.6, 7.4]) for (let i = 0; i < 9; i++) fixed.add(torus(.24, .07, '#2a4888', X + (i % 2) * .05, 9 - i * .52, -6.2, [0, (i % 2) * 1.57, 0], 7));
  s.add(new THREE.HemisphereLight('#3a78e8', '#0e2a6a', 1.5), spot('#f4f8ff', 130, [1.2, 13, 6], [.7, 2, -1.7], .42, true, .35), sun('#4fc8ff', 2.6, [-10, 7, -7], [0, 2, 0], 10, false), sun('#3a6aff', 2.2, [11, 5, -6], [0, 2, 0], 10, false), point('#ffd8a0', 17, -2.4, 3.6, 5.6));
  for (const [x, c, to, o] of [[-6, '#4a9aff', -2.5, .16], [.8, '#eaf6ff', .8, .26], [6, '#4a9aff', 3, .16]]) s.add(beam([x, 8.4, -3.2], [to, .9, -1.2], .16, x === .8 ? 2.3 : 1.4, c, o));
  s.add(glow(.6, .95, -.8, 4.4, '#cfe8ff', .26)); return { ...night, rows };
}

/** Ropes you can shake. One mesh: three ropes on every side that is not open to the camera, bent a little further each frame. */
function makeRopes(sides, r, y, cols, glowing = 0) {
  const R8 = Math.PI / 8, SEG = 7, RAD = .042, pt = i => { const a = R8 + (i % 8) * Math.PI / 4; return [Math.cos(a) * r, Math.sin(a) * r]; }, list = [];
  for (const i of sides) cols.forEach((c, j) => list.push({ a: pt(i), b: pt(i + 1), y: y + .5 + j * .42, c: new THREE.Color(c), mid: R8 + (i + .5) * Math.PI / 4, j, id: i * 3 + j + 1 }));
  const n = list.length * (SEG + 1) * 4, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), ol = new Float32Array(n * 2), idx = [];
  list.forEach((q, k) => { for (let s = 0; s <= SEG; s++) for (let v = 0; v < 4; v++) { const o = (k * (SEG + 1) + s) * 4 + v; col.set([q.c.r, q.c.g, q.c.b], o * 3); ol.set([251 / 255, q.id / 255], o * 2); const a = v * Math.PI / 2 + .785; nor.set([Math.cos(q.mid) * Math.cos(a), Math.sin(a), Math.sin(q.mid) * Math.cos(a)], o * 3); if (s < SEG) { const w = (k * (SEG + 1) + s) * 4 + (v + 1) % 4; idx.push(o, o + 4, w, w, o + 4, w + 4); } } });
  const g = new THREE.BufferGeometry(); for (const [name, arr, z] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['olid', ol, 2]]) g.setAttribute(name, new THREE.BufferAttribute(arr, z)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: glowing * .35 })); m.frustumCulled = false; m.castShadow = true;
  /** push: how far each side bulges out just now, by direction: x and z. */
  const bend = (t, px, pz, buzz) => {
    list.forEach((q, k) => { const nx = Math.cos(q.mid), nz = Math.sin(q.mid), out = Math.max(-.3, px * nx + pz * nz) * (1.15 - Math.abs(q.j - 1) * .25); for (let s = 0; s <= SEG; s++) { const u = s / SEG, w = Math.sin(u * Math.PI), wob = Math.sin(u * 9.4 + t * 31 + q.j * 2) * buzz * w, d = out * w + wob, X = q.a[0] + (q.b[0] - q.a[0]) * u + nx * d, Z = q.a[1] + (q.b[1] - q.a[1]) * u + nz * d, Y = q.y - w * .05 + Math.sin(t * 1.3 + q.j + k) * .008 * w + wob * .6; for (let v = 0; v < 4; v++) { const o = ((k * (SEG + 1) + s) * 4 + v) * 3; pos[o] = X + nor[o] * RAD; pos[o + 1] = Y + nor[o + 1] * RAD; pos[o + 2] = Z + nor[o + 2] * RAD; } } });
    g.attributes.position.needsUpdate = true;
  }; bend(0, 0, 0, 0); return { mesh: m, bend };
}
/** The front row, seen from behind: dark heads along the bottom edge of the picture. */
function frontRow(cols) {
  const g = new THREE.Group(); for (const [x, y, z, k] of [[-.78, 1.62, 5.7, 1], [-.02, 1.46, 5.9, .92], [.8, 1.52, 5.7, 1.02], [1.62, 1.44, 5.9, .95], [2.4, 1.6, 5.7, 1], [3.2, 1.5, 5.8, .95]]) {
    const c = '#' + new THREE.Color(pick(cols)).multiplyScalar(.16).getHexString(); g.add(at(group(cyl(.2, .4, .5, 7, c, 0, -.4, 0), ball(.27, '#120a16', 0, .05, 0, 1, 9, 7), ...(k > .97 ? [cyl(.3, .32, .1, 9, c, 0, .16, 0)] : [ball(.075, '#1c1018', .27, 0, 0, 1, 5, 4), ball(.075, '#1c1018', -.27, 0, 0, 1, 5, 4)])), x, y, z, 0, k)); }
  g.traverse(m => { m.castShadow = false; }); return bake(OL(g));
}

export function createStage({ hero = 'you1', rival = 'lenny', boss = false } = {}) {
  reseed(31); const spots = boss ? BEHIND : SIDE; const s = new THREE.Scene(), fixed = new THREE.Group(); s.add(fixed); s.fog = new THREE.Fog('#1d1338', 12, 30);
const look = boss ? bossSet(s, fixed) : (PLACES[rival] || PLACES.gym)(s, fixed); let rows = look.rows || [], ropes = null; s.fog = new THREE.Fog(...look.fog);
  if (!boss) {
    fixed.add(plane(44, 34, mat('#fff', { map: T.planks([look.step[0], look.step[1], look.step[0]], '#1a1018') }), 0, 0, 0, [-Math.PI / 2, 0, 0]));
    fixed.add(P.pit({ r: 3.9, matTex: look.canvas, skipRopes: [0, 1, 2, 3, 4, 5, 6, 7], skipPosts: [1, 2], posts: look.posts, step: look.step[0], step2: look.step[1], trim: look.step[2] }));
    ropes = makeRopes([3, 4, 5, 6, 7], 3.9, .9, look.ropes, look.ropeGlow); s.add(ropes.mesh); rows = stand(s, look.crowd);
  }
  bake(fixed); const front = boss ? null : frontRow(look.crowd.cols); if (front) s.add(front);
  const crowd = []; const watch = (k, x, z, ry, sc, o) => { if (k === rival) k = 'moe'; const p = summon(k, o); p.root.position.set(x, 0, z); p.root.rotation.y = ry; p.root.scale.setScalar(sc); p.root.traverse(m => { m.castShadow = false; }); p.off = Math.random(); s.add(p.root); crowd.push(p); return p; };
  if (!boss) for (const [k, x, ry] of look.who) watch(k, x, k === 'dot' ? -5.6 : -5.2, ry, 1.12, k === 'vega' ? { pose: 'hips' } : k === 'dot' || k === 'gary' ? undefined : { pose: 'fold', hands: 'bare' });
  const Y = .92, you = summon(hero, { pose: 'guard' }), them = rival === 'whale' ? makeWhale() : summon(rival, { pose: 'guard' });
  for (const [p, [x, z, turn, size]] of [[you, spots.you], [them, spots.them]]) at(p.root, x, Y, z, turn, size); s.add(you.root, them.root);
  if (!boss) {
    const L = look; s.add(new THREE.HemisphereLight(...L.hemi), spot(L.key[0], L.key[1], [0, 9, 4], [0, 1, 0], .5, true, .4), sun(L.rim[1][0], L.rim[1][1], [8, 5, -5], [0, 1, 0], 8, false), sun(L.rim[0][0], L.rim[0][1], [-8, 5, -5], [0, 1, 0], 8, false), point(L.back[0], L.back[1], ...L.back.slice(2)), point(L.fill[0], L.fill[1], -1.4, 3.4, 5.2));
    s.add(beam([-.4, 9, .4], [0, .9, .4], .3, 2.6, L.key[0], .11), glow(0, .95, .2, 3.6, L.key[0], .14)); for (const [c, x, to] of L.beams) s.add(beam([x, 8.6, -4.6], [to, .9, -4.4], .2, 1.5, c, .13));
  }
  const dust = specks(boss ? 60 : 34, boss ? [-7, 7, 1, 9, -6, 3] : [-4, 4, 1.4, 6, -4, 2.4], [look.dust || '#bfe8ff'], boss ? .07 : .035, .7); s.add(dust);
  // slow things in the air: paper for Jack, frost for Nano, rocket smoke for Moe
  const paper = look.paper ? [0, 1].map(k => { const m = specks(look.paper / 2, [-9, 9, 0, 9, -8, -3.4], ['#f3e6c4', '#efe4c8', '#f2b8b0', '#d8e4d0'], .26, 1); m.position.y = k * 9; s.add(m); return m; }) : [];
  const puffs = (look.smoke ? [0, 1, 2, 3, 4, 5] : look.mist ? [0, 1, 2, 3] : []).map(k => { const m = glow(0, 0, 0, look.mist ? 4 : 1.3, look.mist || '#ff9ad0', look.mist ? .1 : .3); if (look.smoke) m.rotation.x = 0; else m.position.set(-6 + k * 4, .25, -3.8 - (k % 2) * 1.5); s.add(m); return m; });
  // a hit throws a ragged star of light at the camera for a few frames
  const pow = fx(put(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex(96, 96, x => { x.translate(48, 48); for (const [r1, r2, c] of [[47, 17, '#ffb04a'], [38, 14, '#fff0b0'], [27, 11, '#ffffff']]) { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, r = i % 2 ? r2 : r1 * (.68 + .32 * Math.abs(Math.sin(i * 2.3))); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); } }), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }))); pow.visible = false; s.add(pow); let powT = 0, powK = 1;
  // particles: sweat, order slips, coins
  const bits = [], pool = [...Array(90)].map(() => { const m = fx(put(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide }))); m.visible = false; s.add(m); return m; });
  const burst = (at, n, cols, o = {}) => { for (let i = 0; i < n; i++) { const m = pool.find(q => !q.visible); if (!m) return; m.visible = true; m.position.copy(at); m.material.color.set(cols[Math.random() * cols.length | 0]); const sz = (o.size || .07) * (.6 + Math.random()); m.scale.set(sz, sz * (o.tall || 1), 1); const a = Math.random() * 6.28, sp = (o.speed || 3) * (.4 + Math.random()); bits.push({ m, v: V(Math.cos(a) * sp * .8 + (o.dx || 0), Math.abs(Math.sin(a)) * sp + (o.up || 0), (Math.random() - .3) * sp * .7), life: o.life || .7, g: o.g ?? 9, spin: Math.random() * 12 - 6 }); } };
  // a long bright tie that hangs from his collar to his glove while he tugs it. Hidden otherwise
  const silk = put(new THREE.PlaneGeometry(1, 1), mat('#ff1f5a', { side: 2, glow: .25 })), stripe = put(new THREE.PlaneGeometry(1, 1), mat('#ffe9a8', { side: 2, glow: .3 })), knot = box(.17, .13, .1, mat('#ff1f5a', { glow: .25 })), tieOut = new THREE.Group();
  tieOut.add(silk, stripe, knot); tieOut.visible = false; s.add(tieOut); let tugging = false; const from = V(0, 0, 0), to = V(0, 0, 0);
  function hangTie() {
    tieOut.visible = tugging; if (!tugging) return;
    them.headAt(from); from.x -= .1; from.y -= .47; from.z += .34; them.handAt(1, to); to.z += .24; to.y -= .42; to.x -= .06;
    knot.position.copy(from); const dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx, dy) + .16, a = Math.atan2(dy, dx) + Math.PI / 2;
    for (const [m, w, k, z] of [[silk, .24, 1, .02], [stripe, .07, .86, .05]]) { m.position.set(from.x + dx * .55, from.y + dy * .55, Math.max(from.z, to.z) + z); m.rotation.z = a; m.scale.set(w, len * k, 1); }
  }
  const camera = cam(33, [1.25, 3.0, 9.4], [1.25, 2.0, 0]), base = { vignette: .35, exposure: 1.1, sat: 1.12, contrast: 1.04, flash: 0, ...look.grade }; if (boss) { camera.fov = 43; camera.setViewOffset(400, 225, BEHIND.shift, 0, 400, 225); camera.updateProjectionMatrix(); }
  let shake = 0, zoom = 0, zoomTo = 0, hold = 0, focus = 0, focusTo = 0, sweep = 1, hype = 0, near = 0, frame = 0, ropeX = 0, ropeV = 0, buzz = 0, bulbs = 1, dark = 0, side = 0, sideTo = 0, kickX = 0, kickV = 0, entry = null, party = null; const tmp = V(0, 0, 0), home = { you: you.root.position.clone(), them: them.root.position.clone() }, face = { you: you.root.rotation.y, them: them.root.rotation.y };
  const PUNCH = { jab: [['wind', .14], ['jab', .055, 'in'], ['jab', .13], ['guard', .28]], hook: [['windHook', .2], ['hook', .07, 'in'], ['hook', .16], ['guard', .32]], upper: [['windUpper', .3], ['upper', .08, 'in'], ['upper', .24], ['guard', .36]] }, AT = { jab: .185, hook: .26, upper: .37 };
  const later = [], eyeA = V(0, 0, 0), eyeB = V(0, 0, 0);
  /** Cameras going off in the crowd. */
  const flashes = (n = 5) => { for (let i = 0; i < n; i++) later.push([Math.random() * .5, () => burst(tmp.set(rr(-5, 5) + (boss ? 1 : 0), rr(1.8, 3.3), boss ? -8.5 : -4.6 - Math.random() * 2.4), 1, ['#ffffff', '#dff4ff'], { size: .3, speed: 0, g: 0, life: .09 })]); };
  /* How each rival comes in. k runs from 0 to 1. Everybody ends on the spot where the fight starts. */
  const WAY = { nano: 'dash', polly: 'dash', moe: 'hop', lemma: 'hop', jack: 'stomp', max: 'stomp', whale: 'rise' }, ENTER = { lenny: 'phone', jack: 'cheer', moe: 'cheer', max: 'shrug', cass: 'fold', lemma: 'wave' };
  function walkIn(dt) {
    entry.t += dt; const k = Math.min(1, entry.t / entry.d), way = entry.way, at = them.root.position, ease = 1 - (1 - k) ** 2; at.copy(home.them);
    if (way === 'rise') at.y = home.them.y - 5.6 * (1 - ease);
    else {
      const go = way === 'dash' ? clamp((k - .55) / .16) : way === 'stomp' ? ease : k; at.x = lerp(home.them.x + 4.9, home.them.x, go); // in over the top rope
      if (at.x > 3.2) at.y += Math.sin(clamp((at.x - 3.2) / 2.8) * Math.PI) * 1.2; else if (way === 'hop') at.y += Math.abs(Math.sin(k * 14)) * .4;
      them.root.rotation.y = lerp(-Math.PI / 2, face.them, clamp((k - .7) / .3)); them.walk(way === 'dash' ? 0 : go < 1 ? .9 : 0);
    }
    const step = Math.floor(k * (way === 'rise' ? 4 : 5)); if (step !== entry.step) { entry.step = step; if (way === 'stomp' || way === 'rise') shake = way === 'rise' ? .3 : .14; if (way === 'dash' && step === 3) { shake = .2; st.grade.flash = .18; } if (way !== 'rise' && step === 1) { ropeV -= 3.4; buzz = .05; }
      if (rival === 'jack') burst(tmp.set(at.x, 3.2, 0), 9, ['#f3e6c4', '#f2b8b0', '#bcd9e8'], { size: .2, tall: 1.4, g: 2.2, life: 1.8, up: 2, speed: 2.4 }); if (rival === 'moe') burst(tmp.set(5, 2, -7), 10, ['#ff7ac0', '#ffe06a', '#ffffff'], { size: .3, g: -2, life: 1, speed: 3 }); if (rival === 'nano') { st.grade.flash = .1; burst(tmp.set(at.x + .5, 1.6, .2), 8, ['#7afff0', '#ffffff'], { size: .12, g: 0, life: .4, speed: 3 }); } }
    if (k >= 1) st.settle();
  }
  const st = {
    scene: s, camera, you, them, crowd, bg: look.fog[0], grade: { ...base }, impact: null, slow: 0,
    /* one punch. big 0..1 sets how much of everything. onHit fires on contact */
    punch(who, kind, big, onHit, { last = false } = {}) {
      const a = who === 'you' ? you : them, b = who === 'you' ? them : you; a.play(PUNCH[kind]); const land = true;
      if (big > .55 || last) { sideTo = who === 'you' ? .75 : -.3; later.push([AT[kind] + .5 + big * .4, () => { sideTo = 0; }]); } // lean the camera towards whoever is about to be hit, so that the pad never hides it
      if (last) { zoomTo = .8; later.push([AT[kind] - .045, () => { st.slow = .42; }]); } // the punch that ends it: time stretches just before it lands
      later.push([AT[kind], () => {
        if (!land) { b.play([['dodge', .08], ['dodge', .26], ['guard', .25]]); onHit?.(); return; }
        b.play([[big > .6 ? 'hitBig' : 'hit', .06], [big > .6 ? 'hitBig' : 'hit', .16 + big * .3], ['guard', .3 + big * .2]]); b.face(big > .6 ? 'ow' : 'wince', .45 + big * .45); a.face?.('effort', .2); if (who === 'them') a.face?.('smug', .5); if (big > .5) for (const p of crowd) if (p.key !== 'dot' && p.key !== 'gary') p.face('surprise', .9); hold = last ? .24 : .05 + big * .11; shake = .06 + big * .2; kickV = (who === 'you' ? 1 : -1) * (1.6 + big * 5.5); if (big > .7) flashes(last ? 14 : 6); near = Math.max(near, .08 + big * .2); if (big > .55 || last) frame = last ? .13 : .06; ropeV += (who === 'you' ? 1 : -1) * (1.6 + big * 6); buzz = Math.max(buzz, big * .06); st.grade.flash = .08 + big * .24; hype = Math.min(1, hype + .3 + big * .5);
        b.headAt(tmp); const dx = who === 'you' ? 1 : -1; tmp.x -= dx * .3; tmp.z += .3; st.impact = { t: .22 + big * .12, big, p: tmp.clone() }; pow.position.copy(tmp).z += .3; powT = .16; powK = .9 + big * 1.7; pow.rotation.z = Math.random() * 3; const foot = b.root.position; burst(V(foot.x + dx * .3, .98, foot.z + .2), 4 + big * 8 | 0, ['#efe4c8', '#d8c8a8', '#c0a890'], { size: .13, speed: 1.3, dx: dx * 1.4, up: .4, g: 1.6, life: .6 });
        burst(tmp, 8 + big * 14 | 0, ['#bfeaff', '#ffffff'], { dx: dx * 2.2, speed: 2.6 + big * 2 }); if (big > .3) burst(tmp, big * 18 | 0, ['#efe4c8', '#f2b8b0', '#bcd9e8'], { size: .16, tall: 1.4, g: 3, life: 1.6, up: 1.5, speed: 3 });
        onHit?.();
      }]);
      return AT[kind];
    },
    miss(who) { const a = who === 'you' ? you : them, b = who === 'you' ? them : you; a.play([['windHook', .2], ['miss', .12, 'in'], ['miss', .3], ['guard', .35]]); later.push([.2, () => b.play([['dodge', .1], ['dodge', .28], ['guard', .2]])]); },
    drip() { them.headAt(tmp); tmp.x -= .2; tmp.y += .25; tmp.z += .25; burst(tmp, 4, ['#bfeaff'], { speed: 1, up: 1, life: .5, size: .08 }); },
    /** Water out of the top of the Whale's hat. */
    spout() { them.headAt(tmp); tmp.y += 1.5; burst(tmp, 16, ['#bfeaff', '#ffffff', '#6ab0ff'], { speed: 1.6, up: 3.4, life: 1, size: .16, tall: 1.4 }); },
    /* the tie: glove to the collar, `n` hard tugs, then he holds it there and looks at you */
    tug(n = 2) { tugging = true; const list = [['tie', .22]]; for (let i = 0; i < n; i++) list.push(['tieTug', .12, 'in'], ['tieTug', .1], ['tie', .2]); them.play(list, 'tie'); },
    untug() { tugging = false; },
    tieSpot: () => { const v = tugging ? knot.position : them.headAt(tmp); return project(camera, v.x, v.y, v.z + .1); },
    coins(who) { (who === 'you' ? you : them).headAt(tmp); tmp.y -= .6; burst(tmp, 9, ['#ffcf4a', '#ffe99a'], { speed: 2.4, up: 2.5, size: .11, life: .9 }); },
    confetti() { for (let i = 0; i < 6; i++) burst(tmp.set(-3 + i * 1.2, 5.2, 1), 8, ['#ff4f7a', '#ffcf4a', '#3fe0c0', '#fff4dc'], { speed: 1.4, g: 1.6, life: 3, size: .13, tall: 1.5 }); },
    /** His entrance, about a second and a half. settle() puts him on his spot at once. */
    walkOn() { const way = WAY[rival] || 'stroll'; entry = { t: 0, d: 1.55, way, step: 0 }; them.pose(ENTER[rival] || 'guard'); hype = 1; dark = 1; flashes(rival === 'lenny' ? 26 : 6); walkIn(0); },
    settle() { if (!entry) return; entry = null; dark = 0; st.grade.exposure = base.exposure; them.root.position.copy(home.them); them.root.rotation.y = face.them; them.walk(0); them.pose('guard'); sweep = Math.max(sweep, .75); },
    get entering() { return !!entry; },
    /** Down on the canvas. rise() is getting up again. */
    floor(who) { const p = who === 'you' ? you : them; p.play([['hitBig', .1], ['hitBig', .2], ['down', .42, 'in']], 'down'); p.face('ko'); later.push([.7, () => { shake = Math.max(shake, .22); burst(p.root.getWorldPosition(tmp).setY(1.1), 12, ['#efe4c8', '#d8c8a8'], { size: .16, speed: 2, g: 3, life: .8 }); }]); },
    rise(who) { const p = who === 'you' ? you : them; p.play([['sit', .22], ['dazed', .3]], 'guard'); p.face('idle'); },
    /** The winner faces the camera, arms up, and jumps about. */
    party(who) { party = { p: who === 'you' ? you : them, at: home[who], from: face[who], t: 0 }; party.p.pose('cheer', 12); party.p.face('happy'); focusTo = who === 'you' ? -.8 : .9; flashes(16); },
    calm() { if (!party) return; party.p.root.position.copy(party.at); party.p.root.rotation.y = party.from; party = null; }, flashes,
    zoom(v) { zoomTo = v; }, focus(v) { focusTo = v; }, sweepIn() { sweep = 0; }, cheer(v = 1) { hype = v; },
    update(rdt, t, beat) {
      let dt = rdt; if (hold > 0) { hold -= rdt; dt = rdt * .04; } if (st.slow > 0) { st.slow -= rdt; dt *= .25; }
      for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) { const f = later[i][1]; later.splice(i, 1); f(); }
      if (entry) walkIn(rdt);
      if (party) { party.t += rdt; const k = clamp(party.t / .35), hop = Math.max(0, 1 - party.t / 5); party.p.root.rotation.y = lerp(party.from, rival === 'whale' && party.p === them ? 0 : .12, k); party.p.root.position.y = party.at.y + Math.abs(Math.sin(party.t * 6.5)) * .34 * hop; if (hop > 0 && Math.random() < rdt * 3) flashes(1); }
      kickV += (-160 * kickX - 17 * kickV) * Math.min(rdt, .034); kickX += kickV * Math.min(rdt, .034);
      const ph = beat.phase || 0; you.nodBeat = them.nodBeat = .45; you.update(dt, t, ph); them.update(dt, t, ph); hangTie();
      hype = Math.max(0, hype - rdt * .45); for (const p of crowd) { p.nodBeat = 1; p.root.position.y = hype * Math.abs(Math.sin(t * 9 + p.off * 6)) * .28; if (p.recipe && p.key !== 'vega') { const c = hype > .35; if (p.up !== c) { p.up = c; p.pose(c ? 'cheer' : p.recipe.pose || 'idle', 9); } } p.update(rdt, t, ph); }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.v.y -= b.g * dt; b.m.position.addScaledVector(b.v, dt); if (b.g < 5) b.v.multiplyScalar(1 - 1.4 * dt); b.m.rotation.x += b.spin * dt; b.m.rotation.z += b.spin * dt * .7; b.life -= dt; if (b.life <= 0 || b.m.position.y < .93) { b.m.visible = false; bits.splice(i, 1); } }
      rows.forEach((r, i) => { r.position.y = Math.abs(Math.sin(t * (1.6 + hype * 6) + r.userData.off)) * (.035 + hype * .22); r.position.x = Math.sin(t * .5 + i * 1.7) * .06; }); if (front) { front.position.y = Math.abs(Math.sin(t * (1.4 + hype * 6))) * (.02 + hype * .08); }
      if (look.flash && (bulbs -= rdt * look.flash) < 0) { bulbs = .4 + Math.random(); flashes(1); } // photographers never stop
      for (const m of paper) { m.position.y -= dt * .55; if (m.position.y < -9) m.position.y += 18; m.position.x = Math.sin(t * .4) * .5; }
      puffs.forEach((m, k) => { if (look.mist) { m.position.x += Math.sin(t * .2 + k) * rdt * .25; return; } const u = (t * .22 + k / puffs.length) % 1; m.position.set(look.smoke[0] + (k % 2 ? 1 : -1) * u * 2.6, look.smoke[1] + u * 1.1, look.smoke[2] + .6); m.scale.setScalar(.5 + u * 1.5); m.material.opacity = .34 * (1 - u); });
      if (powT > 0) { powT -= rdt; const k = 1 - powT / .16; pow.visible = powT > 0; pow.scale.setScalar(powK * (.7 + k * .75)); pow.material.opacity = 1 - k * k; }
      ropeV += (-170 * ropeX - 9 * ropeV) * Math.min(rdt, .03); ropeX += ropeV * Math.min(rdt, .03); buzz *= Math.exp(-3.2 * rdt); ropes?.bend(t, clamp(ropeX, -.6, .6), clamp(Math.abs(ropeX) * -.5, -.3, .3), buzz);
      you.watch = them.headAt(eyeA); eyeA.z += party ? 6 : 1.7; if (them.recipe?.skin) { them.watch = you.headAt(eyeB); eyeB.z += party ? 6 : 1.7; }
      near *= Math.exp(-2.6 * rdt); if (dark > 0 && entry) st.grade.exposure = base.exposure * lerp(.5, 1, clamp(entry.t / entry.d * 1.3 - .3)); 
      if (frame > 0) { frame -= rdt; const on = frame > 0; st.grade.contrast = on ? 1.75 : base.contrast; st.grade.sat = on ? .25 : base.sat; } // the impact frame: colour drops out for a blink
      dust.position.y = boss ? (t * .35) % 2 : Math.sin(t * .3) * .2; dust.position.x = Math.sin(t * .23) * .15; shake *= Math.exp(-7 * rdt); st.grade.flash *= Math.exp(-14 * rdt); if (st.grade.flash < .01) st.grade.flash = 0; if (st.impact && (st.impact.t -= rdt) <= 0) st.impact = null;
      zoom = lerp(zoom, zoomTo, 1 - Math.exp(-5 * rdt)); side = lerp(side, sideTo, 1 - Math.exp(-9 * rdt)); const zz = Math.min(1, zoom + near), breathe = Math.sin(t * .8) * .035; focus = lerp(focus, focusTo, 1 - Math.exp(-4 * rdt)); sweep = Math.min(1, sweep + rdt / 2.6); const e = 1 - (1 - sweep) ** 3;
      const sx = (Math.random() - .5) * shake + kickX, sy = (Math.random() - .5) * shake, sway = Math.sin(t * .5) * .1;
      if (boss) {
        const [a, b, c] = BEHIND.eye, [p, q, r] = BEHIND.look;
        camera.position.set(lerp(-5, a + sway + zz * .9, e) + sx, lerp(1.4, b - zz * .2 + breathe, e) + sy, lerp(9.5, c - zz * 2, e)); camera.lookAt(p + sx * .6, q + sy * .6, r); return;
      }
      camera.position.set(lerp(-5.5, 1.25 + sway - zz * 1.0 + focus * .5 + side, e) + sx, lerp(1.7, 3.2 - zz * .35 + breathe, e) + sy, lerp(6.4, 9.4 - zz * 2.5, e)); camera.lookAt(lerp(1, 1.25 - zz * .95 + focus * .5 + side, e) + sx * .6, 2.28 + sy * .6 - zz * .1, 0);
    },
    spot: (p, dy = 0) => { p.headAt(tmp); return project(camera, tmp.x, tmp.y + dy, tmp.z); }, project: p => project(camera, p.x, p.y, p.z)
  };
  return st;
}
