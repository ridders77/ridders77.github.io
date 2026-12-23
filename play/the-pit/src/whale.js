// THE WHALE: a trader so big he moves the market by breathing. Same handles as a person from rig.js (pose, play, face, headAt and
// so on), so the ring can treat him like anybody else, but he is one great body with two swinging arms.
import { THREE, V, mat, put, box, cyl, ball, torus, limb, group, at, OL, tex, fitted, speckle, reseed, bake, fadeDisc, lerp } from './kit.js';

// lean: forwards. tilt: sideways. L and R: how far each glove is pushed out, and up. y: a hop. squash: a heavy breath
const REST = { lean: 0, tilt: 0, L: [0, 0], R: [0, 0], y: 0, z: 0, squash: 0 };
const POSES = {
  wind: { R: [-.5, .1], lean: -.05 }, windHook: { R: [-.8, .3], lean: -.08, tilt: -.06 }, windUpper: { R: [-.6, -.7], lean: .08 },
  jab: { R: [1.3, -.1], lean: .1, z: .4 }, hook: { R: [1.7, .1], lean: .18, tilt: .08, z: .7 }, upper: { R: [1.2, 1.3], lean: -.05, z: .5 }, miss: { R: [1.5, -.6], lean: .24, tilt: .12, z: .5 },
  hit: { lean: -.1, tilt: -.06, z: -.2, squash: .05 }, hitBig: { lean: -.22, tilt: -.1, L: [-.4, .8], R: [-.4, .9], z: -.5, squash: .08 },
  dodge: { tilt: .12, squash: .1 }, phone: { L: [-.3, 1], tilt: -.04, squash: -.05 }, shrug: { L: [0, .7], R: [0, .7] }, cheer: { L: [-.4, 2.1], R: [-.4, 2.1], y: .1 },
  dazed: { tilt: .12, lean: .1, L: [-.5, -.7], R: [-.5, -.7] }, down: { lean: -1.15, z: -1.4, y: .1, L: [-.6, 1], R: [-.6, 1] },
};
const full = n => ({ ...REST, ...POSES[n] });
const mix = (a, b, k) => Object.fromEntries(Object.keys(REST).map(q => [q, Array.isArray(REST[q]) ? REST[q].map((_, i) => lerp(a[q][i], b[q][i], k)) : lerp(a[q], b[q], k)]));

export function makeWhale() {
  reseed(77);
  const root = new THREE.Group(), g = new THREE.Group(), gl = mat('#d02a40', { flat: false }); root.add(g);
  const skin = tex(256, 128, (x) => {
    speckle(x, 256, 128, ['#2c4a86', '#2a4680', '#30508e'], 2);
    // wide mouth, then a pale grooved throat below it; front centre at x=128
    for (let j = 50; j < 128; j++) { const w = Math.round(Math.max(20, 46 - (j - 50) * .5)); x.fillStyle = '#a9bfd0'; x.fillRect(128 - w, j, w * 2, 1); x.fillStyle = '#5f7fa6'; for (let k = -40; k <= 40; k += 8) if (Math.abs(k) < w) x.fillRect(128 + k, j, 2, 1); }
    x.fillStyle = '#0c1430'; x.fillRect(80, 44, 96, 6); x.fillRect(75, 41, 7, 5); x.fillRect(174, 41, 7, 5); x.fillStyle = '#f3e6c4'; for (let k = 0; k < 11; k++) x.fillRect(86 + k * 8, 44, 5, 3); x.fillStyle = '#ffcf4a'; x.fillRect(118, 44, 5, 3);
    x.fillStyle = '#3f63a6'; for (const [a, b, c] of [[96, 22, 26], [140, 18, 18], [104, 30, 12], [146, 32, 14]]) x.fillRect(a, b, c, 2);
    // pinstripe suit from the chest down, open at the front
    for (let j = 74; j < 128; j++) { const open = Math.max(0, Math.round((112 - j) * .62)); for (const s of [-1, 1]) { x.fillStyle = '#1b1b2c'; s < 0 ? x.fillRect(0, j, 128 - open, 1) : x.fillRect(128 + open, j, 128 - open, 1); x.fillStyle = '#5c628a'; for (let k = 0; k < 128; k += 9) if (k >= open) x.fillRect(128 + s * k, j, 1, 1); x.fillStyle = '#3a3c58'; x.fillRect(128 + s * open - (s < 0 ? 5 : 0), j, 5, 1); } }
    x.fillStyle = '#7f93b8'; for (const [a, b] of [[60, 20], [66, 25], [54, 27], [196, 16], [203, 22]]) { x.fillRect(a, b, 5, 4); x.fillStyle = '#c8d3de'; x.fillRect(a + 1, b + 1, 3, 2); x.fillStyle = '#7f93b8'; }
    x.fillStyle = '#8fa3c4'; for (let i = 0; i < 12; i++) x.fillRect(160 + i, 8 + i, 2, 1);    // scar
  });
  const prof = [[.02, 0], [1.0, .02], [1.35, .45], [1.5, 1.1], [1.46, 1.8], [1.42, 2.4], [1.52, 2.95], [1.58, 3.6], [1.42, 4.3], [.95, 4.75], [.01, 4.95]].map(p => new THREE.Vector2(...p));
  const bg = new THREE.LatheGeometry(prof, 18); bg.rotateY(Math.PI); const m = fitted(skin); m.flatShading = false;
  const body = put(bg, m, 0, .75, 0, [0, 0, 0], [1, 1, .88]); g.add(body);
  const eyes = new THREE.Group(), brows = new THREE.Group(); eyes.position.y = 4.55; brows.position.y = 4.8; // these move on their own: he blinks, glares and winces
  for (const s of [1, -1]) {
    g.add(limb([s * .62, 1.0, 0], [s * .72, .3, .1], .55, .42, '#1b1b2c', 9), ball(.46, '#0f0d16', s * .74, .2, .28, [1, .55, 1.5], 9, 6));
    g.add(ball(.225, mat('#0c1430', { flat: false }), s * .84, 4.55, 1.09, [1.18, 1, .7], 9, 7)); eyes.add(ball(.2, mat('#f6f2e4', { flat: false }), s * .84, 0, 1.13, [1.15, .95, .7]), ball(.1, mat('#e8203a', { glow: 1.3 }), s * .8, -.03, 1.27, 1, 7, 6), ball(.035, mat('#fff6e0', { glow: 1 }), s * .8 - .04, .03, 1.36, 1, 5, 4)); brows.add(box(.66, .18, .28, '#16284f', s * .84, 0, 1.14, [.1, s * .45, s * .36]));
    for (let i = 0; i < 3; i++) g.add(ball(.05 + i * .02, i % 2 ? '#7f93b8' : '#c8d3de', s * (1.18 + i * .07), 4.2 - i * .28, 1.0 - i * .1, [1, 1, .5], 6, 4)); // barnacles
  }
  // bow tie, watch chain, tiny bowler
  g.add(put(new THREE.ConeGeometry(.24, .42, 5), '#e8b02a', .26, 3.2, 1.42, [0, 0, Math.PI / 2]), put(new THREE.ConeGeometry(.24, .42, 5), '#e8b02a', -.26, 3.2, 1.42, [0, 0, -Math.PI / 2]), ball(.12, '#b87c12', 0, 3.2, 1.5, 1, 7, 5));
  g.add(torus(.5, .045, mat('#ffcf4a', { glow: .25 }), .32, 1.95, 1.22, [.1, .1, Math.PI], 12, Math.PI));
  const hat = group(cyl(.46, .46, .06, 14, '#17151f', 0, 0, 0), put(new THREE.SphereGeometry(.32, 11, 7, 0, 7, 0, 1.6), '#17151f', 0, .02, 0, [0, 0, 0], [1, 1.15, 1]), cyl(.33, .33, .09, 12, '#d02a40', 0, .07, 0)); at(hat, .3, 5.6, .1, 0, 1.15); hat.rotation.z = -.2; g.add(hat);
  // tail flukes behind
  g.add(limb([0, 1.3, -1.1], [0, .9, -2.4], .6, .25, '#2c4a86', 8), put(new THREE.SphereGeometry(.6, 8, 5), '#2c4a86', .6, 1.05, -2.6, [0, .5, .2], [1.2, .2, .6]), put(new THREE.SphereGeometry(.6, 8, 5), '#2c4a86', -.6, 1.05, -2.6, [0, -.5, -.2], [1.2, .2, .6]));
  OL(g); bake(g); eyes.traverse(m => { m.castShadow = false; }); brows.traverse(m => { m.castShadow = false; }); for (const p of [eyes, brows]) { OL(p); g.add(p); }
  // each arm hangs from its shoulder, so that it can swing on its own
  const arms = [1, -1].map(s => {
    const from = V(s * 1.38, 2.85, .1), hand = V(s > 0 ? 1.75 : -2, s > 0 ? 2.35 : 2.75, s > 0 ? 1.5 : 1.3).sub(from), o = V(0, 0, 0);
    const elbow = hand.clone().multiplyScalar(.45).add(V(s * .62, -.4, -.1)), n = hand.clone().sub(elbow).normalize(), c = hand.clone().addScaledVector(n, .42);
    const arm = group(ball(.5, '#1b1b2c', 0, 0, 0, 1, 9, 7), limb(o, elbow, .46, .4, '#1b1b2c', 9), limb(elbow, hand, .4, .32, '#1b1b2c', 9), ball(.42, '#1b1b2c', elbow.x, elbow.y, elbow.z, 1, 8, 6),
      limb(hand.clone().addScaledVector(n, -.18), hand.clone().addScaledVector(n, .16), .42, .46, '#f4efe2', 10), ball(.72, gl, c.x, c.y, c.z, [1, .95, 1.05], 11, 9), ball(.3, gl, c.x - s * .5, c.y + .35, c.z + .2, 1, 8, 6));
    arm.position.copy(from); OL(arm); bake(arm); g.add(arm); return { s, arm, from, hand: c };
  });
  root.add(fadeDisc(1.9, .6));

  const me = { root, key: 'whale', recipe: { pose: 'guard' }, height: 5.6, nodBeat: 0, talking: false };
  let cur = full('guard'), goal = cur, speed = 7, queue = [], from = cur, seg = 0, jaw = 0, mood = 'idle', moodFor = 0, base = 'idle', blink = 2, lid = 1, brow = 0;
  const MOOD = { idle: [1, 0], ow: [.18, -.1], wince: [.3, -.08], ko: [.08, .1], effort: [.7, -.09], smug: [.55, .04], happy: [.4, .12], surprise: [1.25, .2], shock: [1.25, .2], worry: [1.15, .16], cross: [.75, -.1], tired: [.45, .02] };
  me.pose = (p, sp = 7) => { goal = full(p); speed = sp; queue = []; return me; };
  me.play = (list, then = 'guard') => { queue = list.map(([p, d, e]) => ({ p: full(p), d, e })); from = cur; seg = 0; goal = full(then); speed = 6; return me; };
  me.busy = () => queue.length > 0; me.face = (n, secs = 0) => { if (secs) { mood = n; moodFor = secs; } else base = n; return me; }; me.walk = () => me;
  me.update = (dt, t, beat = 0) => {
    if (queue.length) {
      seg += dt; while (queue.length && seg >= queue[0].d) { from = cur = queue[0].p; seg -= queue[0].d; queue.shift(); }
      if (queue.length) { let k = seg / queue[0].d; k = queue[0].e === 'in' ? k * k : 1 - (1 - k) ** 3; cur = mix(from, queue[0].p, k); }
    } else cur = mix(cur, goal, 1 - Math.exp(-speed * dt));
    moodFor = Math.max(0, moodFor - dt); blink -= dt; if (blink < -.13) blink = 2 + Math.random() * 4; const [el, br] = MOOD[moodFor ? mood : base] || MOOD.idle, kk = 1 - Math.exp(-18 * dt); lid = lerp(lid, blink < 0 ? .08 : el, kk); brow = lerp(brow, br + (me.talking ? Math.sin(t * 9) * .03 : 0), kk); eyes.scale.y = Math.max(.08, lid); brows.position.y = 4.8 + brow;
    const breath = Math.sin(t * 1.3) * .018, nod = me.nodBeat * (Math.cos(beat * Math.PI * 2) * .5 + .5) * .03; jaw = lerp(jaw, me.talking ? Math.abs(Math.sin(t * 13)) * .035 : 0, .4);
    g.position.set(0, cur.y, cur.z); g.rotation.set(cur.lean, 0, cur.tilt + Math.sin(t * .7) * .012); const sq = cur.squash + nod - breath - jaw; g.scale.set(1 + sq * .6, 1 - sq, 1 + sq * .6);
    for (const { s, arm, from: f } of arms) { const [out, up] = s > 0 ? cur.L : cur.R; arm.position.set(f.x + (out > .5 ? -s * out * .5 : 0), f.y + Math.sin(t * 1.3 + s) * .05, f.z + out); arm.rotation.x = -up * .8; }
  };
  me.headAt = (v = new THREE.Vector3()) => g.localToWorld(v.set(0, 4.4, .9));
  me.handAt = (s = 1, v = new THREE.Vector3()) => { const a = arms[s > 0 ? 0 : 1]; return a.arm.localToWorld(v.copy(a.hand)); };
  me.update(0, 0); return me;
}
