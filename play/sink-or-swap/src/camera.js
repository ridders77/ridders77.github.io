// The camera: a high seat like The Pit's by default, with short cuts to whatever matters. Follow mode sits in front of one bot.
import { THREE, V, lerp, clamp, smooth } from './kit.js';
export function createCamera(W) {
  const c = new THREE.PerspectiveCamera(40, 1, .3, 400), pos = V(0, 16, 30), look = V(0, 3, 0), P = V(), L = V(), api = { cam: c, mode: 'high', follow: null, cuts: true, hot: false }; let shot = null, shake = 0, asp = 1, w = 1, h = 1, intro = 1, base = 40; const ofs = [0, 0];
  api.hero = null;   // { id, d, up, side, x, y }: hold on one bot, shifted by x and y of the screen to leave room for a panel
  api.size = (W2, H2) => { w = W2; h = H2; asp = w / h; const tall = asp < 1.15; W.layout(tall); base = clamp(2 * Math.atan(tall ? .272 / asp : .40 / Math.max(asp, 1.15)) * 57.3, 39, 58); c.aspect = asp; c.fov = base; };
  api.shot = (fn, secs, fast = 3) => { if (api.mode === 'high' && api.cuts && !api.follow) shot = { fn, t: secs, fast }; }; api.busy = () => !!shot || !!api.hero; api.shake = k => { shake = Math.max(shake, k); }; api.intro = v => { intro = v; }; api.clear = () => { shot = null; api.hero = null; };
  api.near = (p, d = 6, up = 1.7, side = 0) => { if (p.z < -1 && Math.abs(p.x) < 3.4) side += p.x < 0 ? .6 : -.6;   // step round the price tower, which stands right in front of the back row
    const a = Math.atan2(-p.x * .55, 13 - p.z) + side; P.set(p.x + Math.sin(a) * d, p.y + up, p.z + Math.cos(a) * d); L.set(p.x, p.y + 1.15, p.z); };
  api.update = (dt, t, botPos) => {
    const tall = asp < 1.15; let k = 2.2, fov = base;
    if (shot && (shot.t -= dt) <= 0) shot = null;
    if (api.hero) { const H = api.hero; api.near(botPos(H.id), H.d, H.up, H.side + Math.sin(t * .28) * .1); k = 3; fov = H.fov || 38; }
    else if (api.follow) { api.near(botPos(api.follow), tall ? 6.6 : 5.6, 1.9, Math.sin(t * .22) * .35); k = 3.4; fov = tall ? 46 : 40; }
    else if (shot) { shot.fn(P, L); k = shot.fast; }
    else if (api.mode === 'roam') { const a = Math.sin(t * .09) * .95, r = tall ? 21 : 17; P.set(Math.sin(a) * r, 7 + Math.sin(t * .13) * 2.6 + W.tide, Math.cos(a) * r); L.set(0, 3.7, -1); }
    else if (tall) { P.set(Math.sin(t * .11) * 1.2, api.hot ? 14 : 15.2, api.hot ? 22.4 : 21.6); L.set(0, api.hot ? 3.4 : 2.9, -.8); }
    else { P.set(Math.sin(t * .11) * 1.7, (api.hot ? 10.2 : 11.6) + Math.sin(t * .07) * .4, api.hot ? 21.2 : 20.4); L.set(Math.sin(t * .11) * .3, api.hot ? 4.9 : 4.35, -1.8); }
    if (intro > 0 && !api.hero) { const q = smooth(intro); P.lerp(V(Math.sin(t * .1) * 20, 8.5, tall ? 30 : 23), q); L.lerp(V(0, 4.6, -3), q); }
    const e = 1 - Math.exp(-k * dt); pos.lerp(P, e); look.lerp(L, e); shake *= Math.exp(-3.2 * dt); c.position.copy(pos); if (shake > .005) { c.position.x += (Math.sin(t * 47) + Math.sin(t * 31)) * shake * .16; c.position.y += (Math.sin(t * 53) + Math.sin(t * 37)) * shake * .16; } c.lookAt(look); c.fov = lerp(c.fov, fov, e); const H = api.hero, ox = H ? w * H.x : tall ? 0 : h < 500 ? w * .015 : clamp(w * .06, 0, 90), oy = H ? h * H.y : tall ? h * (api.follow ? .16 : shot ? .1 : .055) : -h * .02; ofs[0] += (ox - ofs[0]) * e; ofs[1] += (oy - ofs[1]) * e; c.setViewOffset(w, h, -ofs[0], ofs[1], w, h); c.updateProjectionMatrix(); c.updateMatrixWorld();
  };
  api.jump = () => { pos.copy(P); look.copy(L); }; api.project = v => { v.project(c); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h, v.z < 1]; }; return api;
}
