// Gym furniture. Most builders take a theme so the same room can be dressed two ways.
import { THREE, V, T, mat, box, plane, cyl, ball, gem, torus, limb, put, group, at, tex, fitted, speckle, OL, rr, rnd, pick, beam, pool, fx } from './kit.js';

const crisp = (t, glow) => { t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return fitted(t, glow); };
export const board = (rows, glow = 1.25, w = 256, h = 64, bg = '#0a0812') => crisp(tex(w, h, (x) => {
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.textBaseline = 'alphabetic';
  for (const [s, a, b, c, size = 8, f = 'Silkscreen'] of rows) { x.font = `${size}px ${f}`; x.fillStyle = c; x.fillText(s, a, b); }
  
}, w / 16, h / 16), glow);
export const quotes = (cols = ['#ff5a4a', '#4ae08a']) => ['WHL', 'GRY', 'PIT', 'VOL'].map((s, i) => { const up = i % 3 !== 0; return [`${s} ${up ? '+' : '-'}${(i * 37 % 9) + 1}.${i * 3 % 10}`, 4 + (i % 2) * 49, 9 + Math.floor(i / 2) * 9, up ? cols[1] : cols[0], 8]; });

export function crt(col = '#5affb0', body = '#cfc3a6', draw) {
  const scr = fitted(tex(24, 18, (x) => { x.fillStyle = '#08201c'; x.fillRect(0, 0, 24, 18); x.fillStyle = col; if (draw) draw(x); else { let y = 12; for (let i = 2; i < 22; i++) { y = Math.max(3, Math.min(15, y + pick([-2, -1, 0, 1, 1]) * -1)); x.fillRect(i, y, 1, 2); } } }), 1.3);
  return OL(group(box(.72, .58, .5, body, 0, .36, 0), box(.5, .42, .3, body, 0, .34, -.35), plane(.56, .42, scr, 0, .38, .256), box(.44, .07, .36, body, 0, .035, 0)));
}
export function desk(w = 1.8, top = '#7a4a30', leg = '#4a3a4e', z = .85) { return OL(group(box(w, .1, z, top, 0, .82, 0), box(.1, .8, z * .9, leg, w / 2 - .1, .4, 0), box(.1, .8, z * .9, leg, -w / 2 + .1, .4, 0), box(w * .4, .3, .7, leg, w * .25, .62, 0))); }
export function phone(c = '#d8324a') { return OL(group(box(.3, .1, .26, c, 0, .05, 0), limb([-.17, .16, 0], [.17, .16, 0], .05, .05, c, 6)), true); }
export function bag(c = '#a8323e', h = 1.5, y = 1.05, top = 3.2) {
  return OL(group(cyl(.34, .36, h, 10, mat(c), 0, y + h / 2, 0), cyl(.355, .355, .14, 10, '#f0e6cc', 0, y + h * .72, 0), cyl(.365, .375, .14, 10, '#f0e6cc', 0, y + h * .3, 0), limb([0, y + h, 0], [0, top, 0], .035, .035, '#8f8aa0', 5)));
}
export function gallows(c = '#4a4a5e') { return OL(group(box(.14, 3.3, .14, c, 0, 1.65, 0), box(1.4, .14, .14, c, .65, 3.25, 0), limb([0, 2.5, 0], [.7, 3.2, 0], .05, .05, c, 5), box(.9, .1, .9, c, 0, .05, 0)), true); }
export function barbell(y = 0, plates = [['#e2374f', .42], ['#3a7ae0', .34]], len = 2.3, glyphs) {
  const g = group(limb([-len / 2, y, 0], [len / 2, y, 0], .035, .035, '#c9ccd8', 6));
  for (const s of [1, -1]) plates.forEach(([c, r], i) => { const X = s * (len / 2 - .12 - i * .15); g.add(cyl(r, r, .12, 12, c, X, y, 0, [0, 0, Math.PI / 2]), cyl(r * .3, r * .3, .14, 8, '#e9e4d6', X, y, 0, [0, 0, Math.PI / 2])); });
  return OL(g);
}
export function rack(c = '#3a3a4c', cols = ['#e2374f', '#ffb627', '#3a7ae0', '#2fa36b']) {
  const g = group(box(.12, 1.3, .5, c, -1.2, .65, 0), box(.12, 1.3, .5, c, 1.2, .65, 0)); for (const y of [.35, .85, 1.28]) g.add(box(2.4, .07, .5, c, 0, y, 0));
  for (const [r, y] of [[0, .5], [1, 1.0], [2, 1.43]]) for (let i = 0; i < 4; i++) { const X = -.88 + i * .58, k = cols[(i + r) % 4]; g.add(limb([X, y, -.2], [X, y, .22], .04, .04, '#c9ccd8', 5), cyl(.14, .14, .13, 6, k, X, y, .25, [Math.PI / 2, 0, 0]), cyl(.14, .14, .13, 6, k, X, y, -.2, [Math.PI / 2, 0, 0])); }
  return OL(g, true);
}
export function bench(c = '#a8323e') { return OL(group(box(.6, .14, 1.7, c, 0, .52, 0), box(.1, .5, .1, '#4a4a5e', .2, .25, .6), box(.1, .5, .1, '#4a4a5e', -.2, .25, .6), box(.1, 1.2, .1, '#4a4a5e', .5, .6, -.6), box(.1, 1.2, .1, '#4a4a5e', -.5, .6, -.6))); }
export function boombox(c = '#d8443c') { const g = group(box(1.1, .52, .3, c, 0, .28, 0), box(.36, .16, .02, '#1a1626', 0, .38, .16), box(.3, .05, .02, mat('#ffcf4a', { glow: 1 }), 0, .2, .16), limb([-.4, .54, 0], [-.4, .72, 0], .025, .025, '#ddd', 5), limb([.4, .54, 0], [.4, .72, 0], .025, .025, '#ddd', 5), limb([-.4, .72, 0], [.4, .72, 0], .03, .03, '#ddd', 5)); for (const s of [1, -1]) g.add(cyl(.19, .19, .04, 10, '#1a1626', s * .35, .26, .16, [Math.PI / 2, 0, 0]), cyl(.08, .08, .05, 8, '#c9ccd8', s * .35, .26, .17, [Math.PI / 2, 0, 0])); return OL(g); }
export function decks() { const g = group(box(2.1, .85, .8, '#2a2238', 0, .43, 0), box(2.2, .1, .9, '#5c4a7a', 0, .9, 0), box(.36, .1, .5, '#17131f', 0, 1.0, 0)); for (const s of [1, -1]) g.add(box(.8, .1, .7, '#c9ccd8', s * .64, 1.0, 0), cyl(.3, .3, .04, 14, '#17131f', s * .64, 1.07, 0), cyl(.1, .1, .05, 8, s > 0 ? '#ff5a4a' : '#3fe0c0', s * .64, 1.08, 0), limb([s * .64 + .28, 1.12, -.25], [s * .64 + .12, 1.12, .12], .02, .02, '#fff', 4)); for (let i = 0; i < 3; i++) g.add(ball(.03, mat(['#ff4a5a', '#ffd23a', '#4ae08a'][i], { glow: 1.4 }), -.09 + i * .09, 1.07, .12, 1, 5, 4)); return OL(g); }
export function speaker(h = 1.5) { return OL(group(box(.8, h, .6, '#1f1a2c', 0, h / 2, 0), cyl(.28, .28, .04, 12, '#4a4260', 0, h * .32, .31, [Math.PI / 2, 0, 0]), cyl(.12, .12, .06, 10, '#c9ccd8', 0, h * .32, .32, [Math.PI / 2, 0, 0]), cyl(.17, .17, .04, 10, '#4a4260', 0, h * .74, .31, [Math.PI / 2, 0, 0]))); }
export function crate(c = '#8a5c38', s = .8) { const t = tex(16, 16, (x) => { x.fillStyle = c; x.fillRect(0, 0, 16, 16); x.fillStyle = 'rgba(0,0,0,.3)'; for (let j = 0; j < 16; j += 5) x.fillRect(0, j, 16, 1); x.fillStyle = 'rgba(255,240,200,.25)'; x.fillRect(0, 0, 2, 16); x.fillRect(14, 0, 2, 16); }); return OL(group(box(s, s, s, fitted(t), 0, s / 2, 0)), true); }
export function cardTable(felt = '#1f7a56', rim = '#5a3322', r = 1.15) {
  const g = group(cyl(r, r, .12, 8, rim, 0, .82, 0), cyl(r - .14, r - .14, .04, 8, felt, 0, .89, 0), cyl(.16, .3, .8, 8, rim, 0, .4, 0), cyl(.5, .55, .08, 8, rim, 0, .04, 0));
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + .3; g.add(box(.17, .015, .25, i % 2 ? '#fffaf0' : '#d8443c', Math.cos(a) * .55, .92, Math.sin(a) * .55, [0, -a, 0])); }
  for (let i = 0; i < 4; i++) g.add(cyl(.09, .09, .08 + i * .06, 8, ['#e2374f', '#3a7ae0', '#ffb627', '#fffaf0'][i], -.15 + i * .2, .93 + i * .03, .05 + (i % 2) * .18)); return OL(g);
}
export function stool(c = '#a8323e') { return OL(group(cyl(.27, .27, .12, 9, c, 0, .62, 0), cyl(.05, .05, .6, 6, '#8f8aa0', 0, .3, 0), cyl(.24, .26, .05, 8, '#4a4a5e', 0, .03, 0)), true); }
export function sofa(c = '#7a3a2e') { return OL(group(box(2.4, .5, .95, c, 0, .28, 0), box(2.4, .8, .3, c, 0, .6, -.42), box(.32, .75, .95, c, 1.2, .38, 0), box(.32, .75, .95, c, -1.2, .38, 0), box(.95, .14, .7, c, -.5, .58, .08), box(.95, .14, .7, c, .5, .58, .08))); }
export function papers(n, x0, x1, z0, z1, cols = ['#efe4c8', '#d9cba6', '#f2b8b0', '#bcd9e8']) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const m = plane(rr(.14, .26), rr(.2, .34), mat(pick(cols)), rr(x0, x1), .02 + i * .0004, rr(z0, z1), [-Math.PI / 2, 0, rr(0, 6)]); m.castShadow = false; g.add(m); } return g; }

// eight-sided ring, because real trading pits were eight-sided
export function pit(o = {}) {
  const c = { step: '#5a3a2c', step2: '#6b4634', trim: '#ffb627', mat: '#d9cfb8', matTex: null, posts: ['#d8324a', '#3a6ee0'], ropes: ['#e9e4d6', '#d8324a', '#e9e4d6'], r: 3, y: .9, trimGlow: .5, ...o };
  const g = new THREE.Group(), R8 = Math.PI / 8, r = c.r, rot = [0, R8, 0];
  g.add(cyl(r + 1.0, r + 1.0, .3, 8, c.step, 0, .15, 0, rot), cyl(r + .55, r + .55, .3, 8, c.step2, 0, .45, 0, rot), cyl(r + .15, r + .15, .3, 8, c.step, 0, .75, 0, rot));
  for (const [k, y] of [[1.0, .3], [.55, .6], [.15, .9]]) g.add(torus((r + k), .035, mat(c.trim, { glow: c.trimGlow }), 0, y, 0, [Math.PI / 2, 0, R8], 8));
  const top = put(new THREE.CircleGeometry(r + .1, 8, R8), c.matTex ? fitted(c.matTex) : c.mat, 0, c.y + .012, 0, [-Math.PI / 2, 0, 0]); g.add(top);
  const ps = []; for (let i = 0; i < 8; i++) { const a = R8 + i * Math.PI / 4; ps.push([Math.cos(a) * r, Math.sin(a) * r]); }
  ps.forEach(([x, z], i) => { if (c.skipPosts?.includes(i)) return; g.add(cyl(.09, .09, 1.5, 7, c.posts[i % c.posts.length], x, c.y + .75, z), ball(.13, mat(c.posts[i % c.posts.length], { flat: false }), x, c.y + 1.52, z, 1, 7, 5)); });
  const gapAt = c.gap ?? 1;
  ps.forEach((p, i) => { if (i === gapAt || c.skipRopes?.includes(i)) return; const q = ps[(i + 1) % 8]; c.ropes.forEach((k, j) => g.add(limb([p[0], c.y + .5 + j * .42, p[1]], [q[0], c.y + .5 + j * .42, q[1]], .035, .035, k, 5))); });
  return OL(g);
}
export const ringTex = (bg, line, spot, label = '') => tex(128, 128, (x) => { x.fillStyle = bg; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 90; i++) { x.fillStyle = 'rgba(90,50,40,.10)'; x.fillRect(rnd() * 128 | 0, rnd() * 128 | 0, rr(1, 6) | 0, rr(1, 3) | 0); } x.strokeStyle = line; x.lineWidth = 4; x.beginPath(); x.arc(64, 64, 36, 0, 7); x.stroke(); x.fillStyle = spot; x.beginPath(); x.arc(64, 64, 26, 0, 7); x.fill(); x.fillStyle = bg; x.font = '16px "Press Start 2P"'; x.textAlign = 'center'; x.fillText(label, 65, 73); });

export function windowPit(w = 2.2, h = 2.4) {
  const t = fitted(tex(44, 48, (x) => { const g = x.createLinearGradient(0, 0, 0, 48); g.addColorStop(0, '#0f1a3e'); g.addColorStop(1, '#2c3f86'); x.fillStyle = g; x.fillRect(0, 0, 44, 48); for (let i = 0; i < 7; i++) { const bh = 10 + rnd() * 22 | 0; x.fillStyle = '#0a1026'; x.fillRect(i * 7 - 2, 48 - bh, 6, bh); x.fillStyle = '#ffcf6a'; for (let k = 0; k < 5; k++) x.fillRect(i * 7 - 1 + (rnd() * 4 | 0), 48 - bh + 2 + (rnd() * (bh - 3) | 0), 1, 1); } x.fillStyle = '#9fc4ff'; for (let i = 0; i < 26; i++) x.fillRect(rnd() * 44 | 0, rnd() * 48 | 0, 1, rr(2, 6) | 0); }), .9);
  return OL(group(plane(w, h, t, 0, 0, .02), box(w + .2, .12, .16, '#2a2036', 0, h / 2, .04), box(w + .2, .16, .3, '#2a2036', 0, -h / 2, .08), box(.12, h, .16, '#2a2036', w / 2, 0, .04), box(.12, h, .16, '#2a2036', -w / 2, 0, .04), box(.07, h, .1, '#2a2036', 0, 0, .04), box(w, .07, .1, '#2a2036', 0, 0, .04)), true);
}
export function windowToy(w = 2.2, h = 2.4) {
  const t = fitted(tex(44, 48, (x) => { x.fillStyle = '#7fd4ff'; x.fillRect(0, 0, 44, 48); x.fillStyle = '#a9e6ff'; x.fillRect(0, 24, 44, 24); x.fillStyle = '#ffd95a'; x.beginPath(); x.arc(33, 10, 6, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(5, 13, 16, 4); x.fillRect(8, 10, 9, 4); x.fillRect(24, 26, 14, 3); ['#ff8a7a', '#ffc24a', '#8a7aff', '#ff8ac0', '#4ac8b0'].forEach((c, i) => { const bh = 10 + (i * 7) % 12; x.fillStyle = c; x.fillRect(i * 9, 48 - bh, 8, bh); x.fillStyle = '#fff6d8'; x.fillRect(i * 9 + 2, 50 - bh, 2, 2); x.fillRect(i * 9 + 5, 50 - bh, 2, 2); }); }), .75);
  return OL(group(plane(w, h, t, 0, 0, .02), box(w + .3, .2, .2, '#fff4dc', 0, h / 2, .04), box(w + .4, .22, .34, '#ff7a6a', 0, -h / 2, .08), box(.2, h, .2, '#fff4dc', w / 2, 0, .04), box(.2, h, .2, '#fff4dc', -w / 2, 0, .04), box(.1, h, .12, '#fff4dc', 0, 0, .04), box(w, .1, .12, '#fff4dc', 0, 0, .04)), true);
}
export function neon(str, col, w, h, tw = 59, th = 12, size = 8, glow = 1.8) { const t = tex(tw, th, (x) => { x.font = `${size}px "Press Start 2P"`; x.textAlign = 'left'; x.fillStyle = col; x.fillText(str, 2, 10); }); t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .5 }); m.color.setScalar(glow); return put(new THREE.PlaneGeometry(w, h), m); }
export function lamp(col = '#2fa36b', y = 3, top = 5) { return OL(group(put(new THREE.CylinderGeometry(.12, .55, .32, 10, 1, true), mat(col, { side: 2 }), 0, y, 0), ball(.13, mat('#fff0c0', { glow: 2.5 }), 0, y - .1, 0, 1, 7, 5), limb([0, y + .16, 0], [0, top, 0], .02, .02, '#17131f', 4)), true); }
