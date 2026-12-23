// Drawing helpers: shapes, one shared material, and the renderer with its glow and colour grading.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
export { THREE };
export const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 7; export const reseed = s => { seed = s; }; export const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export const rr = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)];

// ---------- a finish is a colour plus how rough, how metallic and how bright it is ----------
export const paint = (c, r = .55, m = 0, g = 0) => ({ c, r, m, g });
export const metal = (c, r = .32) => paint(c, r, .85), glow = (c, g = 1.6) => paint(c, .5, 0, g), matte = c => paint(c, .9);
const fin = f => typeof f === 'string' ? paint(f) : f;
const stand = new THREE.MeshBasicMaterial();
export function mesh(geo, f, x = 0, y = 0, z = 0, r = [0, 0, 0], s = 1) { const m = new THREE.Mesh(geo, f?.isMaterial ? f : stand); if (!f?.isMaterial) m.userData.fin = fin(f); m.position.set(x, y, z); m.rotation.set(...r); Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s); return m; }
export const rbox = (w, h, d, rad, f, x, y, z, r, s) => mesh(new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) < .3 ? 1 : 2, Math.min(rad, w / 2.01, h / 2.01, d / 2.01)), f, x, y, z, r, s);
export const box = (w, h, d, f, x, y, z, r, s) => mesh(new THREE.BoxGeometry(w, h, d), f, x, y, z, r, s);
export const cyl = (rt, rb, h, f, x, y, z, r, s, seg = 20) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), f, x, y, z, r, s);
export const ball = (rad, f, x, y, z, s = 1, ws = 18, hs = 12) => mesh(new THREE.SphereGeometry(rad, ws, hs), f, x, y, z, [0, 0, 0], s);
export const ring = (rad, t, f, x, y, z, r, seg = 28, arc = Math.PI * 2) => mesh(new THREE.TorusGeometry(rad, t, 8, seg, arc), f, x, y, z, r);
export const cone = (rad, h, f, x, y, z, r, s, seg = 16) => mesh(new THREE.ConeGeometry(rad, h, seg), f, x, y, z, r, s);
export function bar(a, b, ra, rb, f, seg = 10) { a = V(...a); b = V(...b); const d = b.clone().sub(a), g = new THREE.CylinderGeometry(rb, ra, d.length(), seg), m = mesh(g, f); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; }
export function spring(rad, h, turns, t, f, seg = 90) { const pts = []; for (let i = 0; i <= seg; i++) { const a = i / seg * turns * Math.PI * 2; pts.push(V(Math.cos(a) * rad, i / seg * h, Math.sin(a) * rad)); } return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, t, 7), f); }
export const group = (...k) => { const g = new THREE.Group(); for (const q of k.flat(2)) if (q) g.add(q); return g; };
export const at = (o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.multiplyScalar(s); return o; };

// ---------- baking: many small shapes become one mesh, with colour and finish stored on each corner ----------
export const rim = { value: new THREE.Color('#bfe6ff') }, rimK = { value: .35 }, snowOn = { value: 0 };
export function finish(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = s => { s.uniforms.uRim = rim; s.uniforms.uRimK = o.userData?.rim === 0 ? { value: 0 } : rimK; s.uniforms.uSnow = o.userData?.snow ? snowOn : { value: 0 };
    s.vertexShader = 'attribute vec3 pbr; varying vec3 vP; varying float vUp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = pbr; vUp = normalize(mat3(modelMatrix) * normal).y;');
    s.fragmentShader = 'varying vec3 vP; varying float vUp; uniform vec3 uRim; uniform float uRimK, uSnow;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .95, 1.), smoothstep(.45, .8, vUp) * uSnow);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vP.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vP.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vP.z + uRim * uRimK * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.) * (normal.y * .5 + .6);'); };
  m.customProgramCacheKey = () => 'finish'; return m;
}
export const shiny = finish(), dull = finish({ userData: { rim: 0, snow: 1 } }), snowy = finish({ userData: { snow: 1 } });
export function merge(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), list = [], gone = [], C = new THREE.Color();
  root.traverse(o => { if (!o.isMesh || !o.userData.fin) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); const m = inv.clone().multiply(o.matrixWorld); g.applyMatrix4(m);
    if (m.determinant() < 0) for (const a of [g.attributes.position, g.attributes.normal]) for (let i = 0; i < a.count; i += 3) { const t = [a.getX(i), a.getY(i), a.getZ(i)]; a.setXYZ(i, a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)); a.setXYZ(i + 1, ...t); }
    list.push([g, o.userData.fin]); gone.push(o); });
  const n = list.reduce((a, [g]) => a + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), pbr = new Float32Array(n * 3); let k = 0;
  for (const [g, f] of list) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, k * 3); nor.set(g.attributes.normal.array, k * 3); C.set(f.c); for (let i = k; i < k + c; i++) { col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b; pbr[i * 3] = f.r; pbr[i * 3 + 1] = f.m; pbr[i * 3 + 2] = f.g; } k += c; g.dispose(); }
  gone.forEach(o => { o.parent.remove(o); o.geometry.dispose(); });
  const g = new THREE.BufferGeometry(); for (const [name, a] of [['position', pos], ['normal', nor], ['color', col], ['pbr', pbr]]) g.setAttribute(name, new THREE.BufferAttribute(a, 3)); return g;
}
/** Bake everything painted under root into one mesh. Meshes with their own material stay separate. */
export function bake(root, material = shiny, shadow = true) { const g = merge(root), m = new THREE.Mesh(g, material); m.castShadow = shadow; m.receiveShadow = true; root.add(m); return root; }

// ---------- canvas pictures ----------
export function screen(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const s = { x, t, w, h, redraw(...a) { draw(x, w, h, ...a); t.needsUpdate = true; return s; } }; return s; }
export const lit = (map, k = 1, o = {}) => { const m = new THREE.MeshBasicMaterial({ map, ...o }); m.color.setScalar(k); return m; };
export const soft = (() => { let t; return () => t || (t = screen(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }).redraw().t); })();
export const add = (color, o = 1, map = null) => new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

// ---------- renderer ----------
const vs = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const sh = (fragmentShader, u) => { for (const k in u) u[k] = { value: u[k] }; return new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader, uniforms: u, depthTest: false, depthWrite: false }); };
export function createRenderer(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping;
  const small = Math.min(screen_().w, screen_().h) < 700, main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 2 : 4 }), A = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), B = A.clone(), C = A.clone(), D = A.clone();
  const qs = new THREE.Scene(), qc = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
  const pass = (m, rt) => { quad.material = m; R.setRenderTarget(rt); R.render(qs, qc); };
  const bright = sh('uniform sampler2D t; varying vec2 v; void main(){ vec3 c=min(texture2D(t,v).rgb,vec3(6.)); float m=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(1.05,2.,m),1.); }', { t: null });
  const blur = sh('uniform sampler2D t; uniform vec2 d; varying vec2 v; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=-5;i<=5;i++){ float k=exp(-float(i*i)/11.); c+=texture2D(t,v+d*float(i)).rgb*k; w+=k; } gl_FragColor=vec4(c/w,1.); }', { t: null, d: new THREE.Vector2() });
  const final = sh(`uniform sampler2D t,b,c2; uniform float ex,sat,vg,fl,gl,time; uniform vec3 tint; varying vec2 v;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    vec3 enc(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); }
    float h(float n){ return fract(sin(n*91.7)*4358.5); }
    void main(){ vec2 u=v; if(gl>0.){ float r=floor(v.y*40.+time*30.); u.x+=(h(r)-.5)*.05*gl*step(.8,h(r+7.)); }
      vec3 c=vec3(texture2D(t,u+vec2(.004*gl,0.)).r,texture2D(t,u).g,texture2D(t,u-vec2(.004*gl,0.)).b); c+=texture2D(b,u).rgb*.5+texture2D(c2,u).rgb*.45; c*=ex*tint; c=aces(c*.82);
      float l=dot(c,vec3(.25,.65,.1)); c=mix(vec3(l),c,sat); vec3 s=enc(clamp(c,0.,1.)); vec2 q=v-.5; s*=1.-vg*smoothstep(.28,.8,length(q)); gl_FragColor=vec4(mix(s,vec3(1.),fl),1.); }`, { t: null, b: null, c2: null, ex: 1, sat: 1.16, vg: .28, fl: 0, gl: 0, time: 0, tint: new THREE.Color('#fff') });
  const black = new THREE.DataTexture(new Uint8Array(4), 1, 1); black.needsUpdate = true;
  const api = { three: R, grade: final.uniforms, w: 1, h: 1, scale: 1,
    size(w, h, dpr) { api.w = w; api.h = h; const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); R.setPixelRatio(1); R.setSize(W, H, false); main.setSize(W, H); A.setSize(W >> 1, H >> 1); B.setSize(W >> 1, H >> 1); C.setSize(W >> 3, H >> 3); D.setSize(W >> 3, H >> 3); },
    /** Simple mode drops shadows and the glow, for machines that cannot keep up. */
    simple(v) { if (api.plain === !!v) return; api.plain = !!v; R.shadowMap.autoUpdate = !v; R.shadowMap.enabled = !v; R.shadowMap.needsUpdate = true; api.scene?.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); },
    draw(scene, camera) {
      if (!api.scene) { api.scene = scene; } if (api.plain) { R.setRenderTarget(main); R.render(scene, camera); final.uniforms.t.value = main.texture; final.uniforms.b.value = final.uniforms.c2.value = black; return pass(final, null); }
      R.setRenderTarget(main); R.render(scene, camera); bright.uniforms.t.value = main.texture; pass(bright, A);
      const bl = (s, d, x, y) => { blur.uniforms.t.value = s.texture; blur.uniforms.d.value.set(x, y); pass(blur, d); }; bl(A, B, 1 / A.width, 0); bl(B, A, 0, 1 / A.height); bl(A, D, 1 / C.width, 0); bl(D, C, 0, 1.4 / C.height); bl(C, D, 1.6 / C.width, 0); bl(D, C, 0, 1.6 / C.height);
      final.uniforms.t.value = main.texture; final.uniforms.b.value = A.texture; final.uniforms.c2.value = C.texture; pass(final, null);
    } };
  return api;
}
const screen_ = () => ({ w: innerWidth, h: innerHeight });
