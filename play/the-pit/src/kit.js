// Rendering kit: low-resolution 3D with handheld-style edge marking, dithering and 5-bit colour.
import * as THREE from 'three';
export { THREE };
export const W = 400, H = 225;
export const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// ---------- seeded random, so every render is repeatable ----------
let seed = 1;
export const reseed = s => { seed = s; };
export const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export const rr = (a, b) => a + (b - a) * rnd();
export const pick = a => a[Math.floor(rnd() * a.length)];

// ---------- pixel textures ----------
export function tex(w, h, draw, tw = w / 16, th = h / 16) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.userData = { tw, th };           // size in world units, used by wbox/plane tiling
  return t;
}
export function speckle(x, w, h, colours, n = 1) {
  for (let j = 0; j < h; j += n) for (let i = 0; i < w; i += n) { x.fillStyle = pick(colours); x.fillRect(i, j, n, n); }
}
export const T = {
  brick: (a, b, m) => tex(64, 64, (x, w, h) => {
    x.fillStyle = m; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) {
      x.fillStyle = pick([a, a, b]); const ox = c * 16 + (r % 2) * 8;
      x.fillRect(ox + 1, r * 8 + 1, 15, 7);
      x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(ox + 1, r * 8 + 1, 15, 1);
      if (rnd() < .3) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(ox + 1 + rr(0, 9) | 0, r * 8 + 4, 5, 2); }
    }
  }, 3, 3),
  planks: (cols, line) => tex(64, 64, (x, w, h) => {
    for (let r = 0; r < 8; r++) {
      x.fillStyle = pick(cols); x.fillRect(0, r * 8, w, 8);
      for (let k = 0; k < 5; k++) { x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(rr(0, 54) | 0, r * 8 + 1 + (rnd() * 6 | 0), rr(4, 18) | 0, 1); }
      x.fillStyle = line; x.fillRect(0, r * 8, w, 1); x.fillRect((r * 29) % 64, r * 8, 1, 8);
    }
  }, 4, 4),
  concrete: (cols) => tex(64, 64, (x, w, h) => {
    speckle(x, w, h, cols, 2);
    x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(0, 0, w, 1); x.fillRect(0, 0, 1, h);
    let px = 10, py = 4; for (let i = 0; i < 40; i++) { x.fillRect(px, py, 1, 1); px += rnd() < .5 ? 1 : 0; py += 1; }
  }, 3, 3),
  check: (a, b, s = 16) => tex(s * 2, s * 2, (x) => {
    x.fillStyle = a; x.fillRect(0, 0, s * 2, s * 2); x.fillStyle = b; x.fillRect(0, 0, s, s); x.fillRect(s, s, s, s);
    x.fillStyle = 'rgba(255,255,255,.18)'; for (const [i, j] of [[0, 0], [s, 0], [0, s], [s, s]]) { x.fillRect(i, j, s, 1); x.fillRect(i, j, 1, s); }
  }, 2.4, 2.4),
  stripes: (cols, s = 8, vertical = true) => tex(s * cols.length, s * cols.length, (x, w, h) => {
    cols.forEach((c, i) => { x.fillStyle = c; vertical ? x.fillRect(i * s, 0, s, h) : x.fillRect(0, i * s, w, s); });
  }, cols.length * .4, cols.length * .4),
};

// ---------- materials ----------
export function mat(color, o = {}) {
  const m = new THREE.MeshLambertMaterial({ color: o.map ? (color ?? '#fff') : color, map: o.map || null, flatShading: o.flat ?? true, side: o.side ?? THREE.FrontSide });
  if (o.glow) { m.emissive = new THREE.Color(o.map ? '#fff' : color); m.emissiveMap = o.map || null; m.emissiveIntensity = o.glow; }
  if (o.alpha) { m.alphaTest = .5; m.transparent = false; }
  if (o.opacity != null) { m.transparent = true; m.opacity = o.opacity; }
  return m;
}
const M = c => (c && c.isMaterial) ? c : mat(c);

// ---------- geometry helpers ----------
export function put(geo, material, x = 0, y = 0, z = 0, r = [0, 0, 0], s = 1) {
  const m = new THREE.Mesh(geo, M(material));
  m.position.set(x, y, z); m.rotation.set(...r);
  Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s);
  m.castShadow = m.receiveShadow = true; return m;
}
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
// box whose texture tiles at a constant world scale
export function box(w, h, d, material, x, y, z, r, s) {
  const g = new THREE.BoxGeometry(w, h, d); material = M(material);
  const t = material.map;
  if (t && t.userData.tw && !material.userData.fit) {
    const uv = g.attributes.uv, { tw, th } = t.userData, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / tw, uv.getY(k) * dims[f][1] / th); }
  }
  return put(g, material, x, y, z, r, s);
}
export function plane(w, h, material, x, y, z, r, s) {
  const g = new THREE.PlaneGeometry(w, h); material = M(material); const t = material.map;
  if (t && t.userData.tw && !material.userData.fit) { const uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w / t.userData.tw, uv.getY(i) * h / t.userData.th); }
  return put(g, material, x, y, z, r, s);
}
// How finely round things are cut. detail(.7, build) runs build() with fewer sides, for things that are always small on the screen.
let fine = 1;
export function detail(k, build) { const was = fine; fine = k; try { return build(); } finally { fine = was; } }
const cut = (n, least) => fine === 1 ? n : Math.min(n, Math.max(least, Math.round(n * fine)));
// eight sides or fewer is a chosen shape (the ring, the tables), so it stays
export const cyl = (rt, rb, h, seg, m, x, y, z, r, s) => put(new THREE.CylinderGeometry(rt, rb, h, cut(seg, 8)), m, x, y, z, r, s);
export const ball = (r, m, x, y, z, s, ws = 10, hs = 8) => put(new THREE.SphereGeometry(r, cut(ws, 6), cut(hs, 4)), m, x, y, z, [0, 0, 0], s);
export const gem = (r, d, m, x, y, z, s) => put(new THREE.IcosahedronGeometry(r, d), m, x, y, z, [0, 0, 0], s);
export const torus = (r, t, m, x, y, z, rot, seg = 14, arc = Math.PI * 2) => put(new THREE.TorusGeometry(r, t, cut(5, 4), cut(seg, 8), arc), m, x, y, z, rot);
export function limb(a, b, ra, rb, m, seg = 7) {          // tapered cylinder from a to b
  a = a.isVector3 ? a : V(...a); b = b.isVector3 ? b : V(...b);
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(rb, ra, d.length(), cut(seg, 5)); g.rotateY(Math.PI);
  const mesh = put(g, m); mesh.position.copy(a).addScaledVector(d, .5);
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return mesh;
}
export function fitted(map, glow, o = {}) { const m = mat('#fff', { map, glow, ...o }); m.userData.fit = true; return m; }
export const group = (...kids) => { const g = new THREE.Group(); for (const k of kids.flat()) if (k) g.add(k); return g; };
export const at = (o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.multiplyScalar(s); return o; };

// ---------- edge marking: actor id = outer line, part id = softer inner line ----------
let actor = 0;
export function OL(g, merge = false) {
  actor = actor % 250 + 1; let p = 0;
  g.traverse(o => { if (o.isMesh && !o.userData.ol) o.userData.ol = [actor, merge ? 1 : (p = p % 250 + 1)]; });
  return g;
}
// ---------- light effects, on layer 1 so they are never outlined ----------
export function fx(o) { o.traverse(k => { k.layers.set(1); k.castShadow = k.receiveShadow = false; }); return o; }
const fadeTex = () => tex(4, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#555'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
export function beam(from, to, r0, r1, color, o = .25) {
  const m = limb(to, from, r1, r0, new THREE.MeshBasicMaterial({ color, map: fadeTex(), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 14);
  m.geometry.dispose(); const L = V(...from).distanceTo(V(...to)); m.geometry = new THREE.CylinderGeometry(r0, r1, L, 14, 1, true);
  return fx(m);
}
export function pool(x, y, z, r, color, o = .4) {         // soft disc of light on a surface
  const t = tex(32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); });
  t.magFilter = THREE.LinearFilter;
  return fx(put(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ color, map: t, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }), x, y, z, [-Math.PI / 2, 0, 0]));
}
/** Floating dust: n little squares in one draw call. */
export function specks(n, bx, colours, size = .05, o = .9) {
  const flecks = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.PlaneGeometry(size * rr(.6, 1.6), size * rr(.6, 1.6)).toNonIndexed(), c = new THREE.Color(pick(colours));
    const where = V(rr(bx[0], bx[1]), rr(bx[2], bx[3]), rr(bx[4], bx[5])), turn = new THREE.Euler(rr(0, 6), rr(0, 6), rr(0, 6));
    g.applyMatrix4(new THREE.Matrix4().compose(where, new THREE.Quaternion().setFromEuler(turn), V(1, 1, 1)));
    flecks.push([g.attributes.position.array, c]);
  }
  const pos = new Float32Array(n * 18), col = new Float32Array(n * 18);
  flecks.forEach(([p, c], i) => { pos.set(p, i * 18); for (let v = 0; v < 6; v++) col.set([c.r, c.g, c.b], i * 18 + v * 3); });
  const all = new THREE.BufferGeometry();
  all.setAttribute('position', new THREE.BufferAttribute(pos, 3)); all.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return fx(put(all, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false })));
}
export function rain(n, bx, color = '#9fc4ff', o = .35, len = .7) {
  const p = []; for (let i = 0; i < n; i++) { const x = rr(bx[0], bx[1]), y = rr(bx[2], bx[3]), z = rr(bx[4], bx[5]), l = len * rr(.6, 1.3); p.push(x, y, z, x - l * .12, y - l, z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return fx(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false })));
}
export function point(color, i, x, y, z, dist = 0) { const l = new THREE.PointLight(color, i, dist, 1.6); l.position.set(x, y, z); return l; }
export function spot(color, i, from, to, angle, shadow = false, pen = .35) {
  const l = new THREE.SpotLight(color, i, 0, angle, pen, 1.4); l.position.set(...from); l.target.position.set(...to);
  if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.002; l.shadow.normalBias = .03; l.shadow.camera.near = 1; l.shadow.camera.far = 60; }
  return group(l, l.target);
}
/** shadow: false, true (a 2048 map) or the size of the map. */
export function sun(color, i, from, to = [0, 0, 0], ext = 12, shadow = true) {
  const l = new THREE.DirectionalLight(color, i); l.position.set(...from); l.target.position.set(...to);
  if (shadow) { l.castShadow = true; const c = l.shadow.camera; c.left = c.bottom = -ext; c.right = c.top = ext; c.near = .5; c.far = 80; l.shadow.mapSize.setScalar(shadow === true ? 2048 : shadow); l.shadow.bias = -.0015; l.shadow.normalBias = .03; }
  return group(l, l.target);
}
// mirrored copy under a see-through floor, for wet or polished ground
export function reflect(g) { const c = g.clone(); c.scale.y *= -1; c.traverse(o => { if (o.isMesh) { o.userData = { ...o.userData, ol: null, ghost: true }; o.castShadow = false; } if (o.isLight) o.intensity = 0; }); return c; }


// ---------- baking: hundreds of little meshes become one, with colour, glow and outline ids stored per vertex ----------
const baked = new THREE.MeshLambertMaterial({ vertexColors: true });
baked.onBeforeCompile = s => {
  s.vertexShader = 'attribute float glow; varying float vGlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
  s.fragmentShader = 'varying float vGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;');
};
const bakedTwo = baked.clone(); bakedTwo.side = THREE.DoubleSide; bakedTwo.onBeforeCompile = baked.onBeforeCompile;
baked.userData.shared = bakedTwo.userData.shared = true; // one pair for the whole game: free() leaves them alone
const ids = (g, ol, n = g.attributes.position.count) => { const a = new Float32Array(n * 2), [p, q] = ol || [0, 0]; for (let i = 0; i < n; i++) { a[i * 2] = p / 255; a[i * 2 + 1] = q / 255; } g.setAttribute('olid', new THREE.BufferAttribute(a, 2)); };
const plain = o => o.isMesh && o.layers.mask === 1 && o.material.isMeshLambertMaterial && !o.material.map && !o.material.transparent && !o.material.alphaTest && !o.userData.keep;
/* Merge everything plain under `root` into at most two meshes. Textured, see-through and `keep` meshes stay as they are. */
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), lots = new Map(), gone = [];
  root.traverse(o => {
    if (!o.isMesh || o.layers.mask !== 1) return;
    if (!plain(o)) { if (!o.geometry.attributes.olid) ids(o.geometry, o.userData.ol); return; }
    const two = o.material.side === THREE.DoubleSide, k = (two ? 2 : 0) + (o.castShadow ? 1 : 0);
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const m = inv.clone().multiply(o.matrixWorld);
    if (o.material.flatShading) g.computeVertexNormals();
    g.applyMatrix4(m);
    if (m.determinant() < 0) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i += 3) for (const a of [p, n]) { const t = [a.getX(i), a.getY(i), a.getZ(i)]; a.setXYZ(i, a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)); a.setXYZ(i + 1, ...t); } }
    if (!lots.has(k)) lots.set(k, []);
    lots.get(k).push([g, o.material.color, o.material.emissiveIntensity * (o.material.emissive.r + o.material.emissive.g + o.material.emissive.b > 0 ? 1 : 0), o.userData.ol || [0, 0]]); gone.push(o);
  });
  gone.forEach(o => { o.parent.remove(o); o.geometry.dispose(); });
  for (const [k, list] of lots) {
    const n = list.reduce((a, [g]) => a + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), glow = new Float32Array(n), id = new Float32Array(n * 2);
    let at = 0;
    for (const [g, c, e, [a, p]] of list) {
      const m = g.attributes.position.count; pos.set(g.attributes.position.array, at * 3); nor.set(g.attributes.normal.array, at * 3);
      for (let i = at; i < at + m; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; glow[i] = e; id[i * 2] = a / 255; id[i * 2 + 1] = p / 255; }
      at += m; g.dispose();
    }
    const g = new THREE.BufferGeometry();
    for (const [name, arr, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['glow', glow, 1], ['olid', id, 2]]) g.setAttribute(name, new THREE.BufferAttribute(arr, s));
    const mesh = new THREE.Mesh(g, k & 2 ? bakedTwo : baked); mesh.castShadow = !!(k & 1); mesh.receiveShadow = true; root.add(mesh);
  }
  return root;
}
// One material for baked people whose parts move on bones: three keeps a separate shader for those, so they get their own copy.
const bony = [baked, bakedTwo].map(m => { const c = m.clone(); c.onBeforeCompile = baked.onBeforeCompile; c.userData.shared = true; return c; });
/**
 * Draw a jointed figure in one or two calls instead of twenty: every baked part under `root` goes into one mesh, and the group it
 * hung on becomes a bone. The groups still move exactly as before. Textured parts (the face, a patterned shirt) stay as they are.
 * Call it last, when nothing more will be added. Do not mirror a fused figure with reflect().
 */
export function fuse(root) {
  root.updateMatrixWorld(true);
  const lots = [[], []]; root.traverse(o => { const k = o.isMesh && !o.isSkinnedMesh ? [baked, bakedTwo].indexOf(o.material) : -1; if (k >= 0) lots[k].push(o); });
  lots.forEach((list, k) => {
    if (list.length < 2) return;
    const n = list.reduce((a, o) => a + o.geometry.attributes.position.count, 0), g = new THREE.BufferGeometry(), bones = list.map(o => o.parent);
    for (const name of ['position', 'normal', 'color', 'glow', 'olid']) {
      const s = list[0].geometry.attributes[name].itemSize, all = new Float32Array(n * s); let at = 0;
      for (const o of list) { all.set(o.geometry.attributes[name].array, at); at += o.geometry.attributes[name].array.length; }
      g.setAttribute(name, new THREE.BufferAttribute(all, s));
    }
    const which = new Uint16Array(n * 4), full = new Float32Array(n * 4); let at = 0;
    list.forEach((o, b) => { for (let i = o.geometry.attributes.position.count; i--; at++) { which[at * 4] = b; full[at * 4] = 1; } });
    g.setAttribute('skinIndex', new THREE.BufferAttribute(which, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(full, 4));
    const mesh = new THREE.SkinnedMesh(g, bony[k]), bone = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4()));
    mesh.castShadow = list.some(o => o.castShadow); mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData.owned = [bone];
    root.add(mesh); mesh.bind(bone, new THREE.Matrix4());
    for (const o of list) { o.parent.remove(o); o.geometry.dispose(); }
  });
  return root;
}
export function fadeDisc(r, o = .45) {                     // soft contact shadow that grounds a character
  const t = tex(16, 16, c => { const g = c.createRadialGradient(8, 8, 1, 8, 8, 8); g.addColorStop(0, 'rgba(8,3,18,1)'); g.addColorStop(.55, 'rgba(8,3,18,.75)'); g.addColorStop(1, 'rgba(8,3,18,0)'); c.fillStyle = g; c.fillRect(0, 0, 16, 16); });
  return fx(put(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: o, depthWrite: false }), 0, .02, 0, [-Math.PI / 2, 0, 0]));
}

// ---------- giving memory back ----------
/**
 * Release everything a scene put on the graphics card: geometry, materials, their textures and shadow maps.
 * Skips anything with userData.shared. An object can own things that are not on show just now (a spare face, a swapped material):
 * list them in obj.userData.owned, an array or Set of textures and materials.
 */
export function free(scene) {
  const done = new Set();
  const drop = x => {
    if (!x || done.has(x) || x.userData?.shared) return;
    done.add(x);
    if (x.isMaterial) for (const v of Object.values(x)) if (v?.isTexture) drop(v);
    x.dispose?.();
  };
  scene.traverse(o => {
    drop(o.geometry);
    for (const m of [o.material].flat()) drop(m);
    for (const x of o.userData.owned || []) drop(x);
    if (o.isLight) o.dispose();
  });
  scene.clear();
}

// ---------- renderer and post-processing ----------
const vs = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const sh = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader, uniforms, depthTest: false, depthWrite: false });
const DEF = { bloom: .8, thresh: .75, exposure: 1, sat: 1.08, contrast: 1.04, tint: '#ffffff', lift: '#000000', levels: 31, dither: 1, vignette: .25, ink: .22, inner: .55, fade: 0, flash: 0 };
export function createRenderer(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); R.setPixelRatio(1); R.setSize(W, H, false);
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.BasicShadowMap;
  const o = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  const rtMain = new THREE.WebGLRenderTarget(W, H, { ...o, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType) });
  const rtId = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const l = { type: THREE.HalfFloatType }, rtA = new THREE.WebGLRenderTarget(W / 2, H / 2 | 0, l), rtB = rtA.clone();
  const qs = new THREE.Scene(), qcam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
  const pass = (m, rt) => { quad.material = m; R.setRenderTarget(rt); R.render(qs, qcam); };
  const idMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'attribute vec2 olid; varying vec2 i; \n#include <skinning_pars_vertex>\nvoid main(){ i=olid;\n#include <skinbase_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\ngl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.); }', fragmentShader: 'varying vec2 i; void main(){ gl_FragColor=vec4(i,0.,1.); }' });
  const black = new THREE.Color(0, 0, 0);
  const bright = sh(`uniform sampler2D t; uniform float th; varying vec2 v; void main(){ vec3 c=texture2D(t,v).rgb; float m=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(min(c*max(0.,m-th)/max(m,.001),vec3(3.)),1.); }`, { t: { value: rtMain.texture }, th: { value: 0 } });
  const blurM = sh(`uniform sampler2D t; uniform vec2 d; varying vec2 v; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=-6;i<=6;i++){ float k=exp(-float(i*i)/14.); c+=texture2D(t,v+d*float(i)).rgb*k; w+=k; } gl_FragColor=vec4(c/w,1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
  const blur = (src, dst, x, y) => { blurM.uniforms.t.value = src.texture; blurM.uniforms.d.value.set(x, y); pass(blurM, dst); };
  const U = { t: rtMain.texture, b: rtA.texture, id: rtId.texture, dp: rtMain.depthTexture, px: new THREE.Vector2(1 / W, 1 / H), nf: new THREE.Vector2(), bloom: 0, ex: 0, sat: 0, con: 0, lv: 0, di: 0, vg: 0, ink: 0, inner: 0, fade: 0, flash: 0, tint: new THREE.Color(), lift: new THREE.Color() };
  for (const k in U) U[k] = { value: U[k] };
  const final = sh(`
    uniform sampler2D t,b,id,dp; uniform vec2 px,nf; uniform float bloom,ex,sat,con,lv,di,vg,ink,inner,fade,flash; uniform vec3 tint,lift; varying vec2 v;
    float z(vec2 u){ float d=texture2D(dp,u).r; return nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); }
    float by(vec2 p){ ivec2 q=ivec2(mod(p,4.)); int i=q.x+q.y*4; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i])+.5)/16.-.5; }
    vec3 enc(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); }
    void main(){
      vec3 c=texture2D(t,v).rgb; vec2 me=floor(texture2D(id,v).rg*255.+.5); float zm=z(v), k=1.;
      if(me.x>0.) for(int i=0;i<4;i++){ vec2 o=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1); vec2 u=v+o*px; vec2 n=floor(texture2D(id,u).rg*255.+.5); float zn=z(u);
        if(n.x!=me.x && zn>zm-.02) k=min(k,ink); else if(n.x==me.x && n.y!=me.y && zn>zm+.02) k=min(k,inner); }
      c*=k; c+=texture2D(b,v).rgb*bloom; c*=ex*tint; c=c/(1.+max(vec3(0.),c-.8)*.55); c+=lift;
      vec3 s=enc(clamp(c,0.,1.)); float l=dot(s,vec3(.3,.59,.11)); s=mix(vec3(l),s,sat); s=(s-.5)*con+.5;
      vec2 q=v-.5; s*=1.-vg*smoothstep(.25,.75,length(q*vec2(1.1,1.)));
      s=mix(s,vec3(1.,.96,.86),flash);
      s=floor(clamp(s,0.,1.)*lv+.5+by(gl_FragCoord.xy)*di)/lv;
      if(fade>0. && by(floor(gl_FragCoord.xy/4.))+.5<fade*1.07) s=vec3(.03,.02,.06);
      gl_FragColor=vec4(s,1.);
    }`, U);
  let pictures = 0;
  return {
    three: R,
    /** 0: everything. 1 and up, for slow phones: shadows drawn every third picture, then none at all. */
    lite: 0,
    /** Size of the 3D picture in its own pixels. Scenes and text never see it: they work in W x H units (400 x 225). */
    size(w, h) {
      if (rtMain.width === w && rtMain.height === h) return;
      R.setSize(w, h, false); rtMain.setSize(w, h); rtId.setSize(w, h); rtA.setSize(w >> 1, h >> 1); rtB.setSize(w >> 1, h >> 1); U.px.value.set(1 / w, 1 / h);
    },
    /* view = { scene, camera, bg, grade } */
    draw({ scene, camera, bg = '#000', grade = {} }) {
      const G = { ...DEF, ...grade }, back = scene.userData.bg || (scene.userData.bg = new THREE.Color(bg));
      scene.background = back; camera.layers.enableAll();
      if (this.lite > 1 && !scene.userData.flat) { scene.userData.flat = true; scene.traverse(q => { if (q.isLight) q.castShadow = false; }); }
      R.shadowMap.autoUpdate = !this.lite || pictures++ % 3 === 0; R.setRenderTarget(rtMain); R.render(scene, camera);
      const fog = scene.fog; scene.background = black; scene.fog = null; scene.overrideMaterial = idMat; camera.layers.set(0);
      R.shadowMap.autoUpdate = false; R.setRenderTarget(rtId); R.render(scene, camera); R.shadowMap.autoUpdate = true;
      scene.overrideMaterial = null; scene.background = back; scene.fog = fog; camera.layers.enableAll();
      bright.uniforms.th.value = G.thresh; pass(bright, rtA);
      blur(rtA, rtB, 2 / W, 0); blur(rtB, rtA, 0, 2 / H); blur(rtA, rtB, 4 / W, 0); blur(rtB, rtA, 0, 4 / H);
      U.nf.value.set(camera.near, camera.far); U.bloom.value = G.bloom; U.ex.value = G.exposure; U.sat.value = G.sat; U.con.value = G.contrast; U.lv.value = G.levels; U.di.value = G.dither; U.vg.value = G.vignette; U.ink.value = G.ink; U.inner.value = G.inner; U.fade.value = G.fade; U.flash.value = G.flash; U.tint.value.set(G.tint); U.lift.value.set(G.lift);
      pass(final, null);
    }
  };
}
export function cam(fov, from, to) { const c = new THREE.PerspectiveCamera(fov, W / H, .3, 120); c.position.set(...from); c.lookAt(...to); c.updateMatrixWorld(); return c; }
const pv = V(0, 0, 0);
export function project(c, x, y, z) { const p = pv.set(x, y, z).project(c); return [Math.round((p.x + 1) / 2 * W), Math.round((1 - p.y) / 2 * H)]; }
