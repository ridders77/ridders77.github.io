// The ten robots, eight at a time: how each one is built, how they move, and what their faces do.
import { THREE, V, paint, metal, glow, matte, mesh, rbox, box, cyl, ball, ring, cone, bar, spring, group, at, bake, screen, lit, lerp, clamp, soft } from './kit.js';

const DARK = paint('#23262e', .5, .3), STEEL = metal('#aab4bf', .35), GOLD = metal('#ffc53d', .28), RUB = matte('#2b2d34');
/* col: the bot's colour everywhere on screen. idea: its trading idea in plain words. py: the same rule as short Python. */
export const CAST = {
  penny: { name: 'Penny', job: 'Market maker', col: '#2fc7a0', idea: 'Always offers to buy a little below the price and sell a little above it. Earns the gap, over and over. Gets hurt when someone who knows more trades with it.', py: `def decide(market, me):\n    lean = -0.0005 * me.position\n    return Quote(bid=market.mid - gap + lean,\n                 ask=market.mid + gap + lean)` },
  turbo: { name: 'Turbo', job: 'Momentum', col: '#f0382f', idea: 'If the price is moving, assume it keeps moving. Great in a stampede, terrible when things calm down.', py: `def decide(market, me):\n    run = market.mids[-1] - market.mids[-13]\n    if run > 1.2:  return Target(+560)\n    if run < -1.2: return Target(-560)` },
  sproing: { name: 'Sproing', job: 'Mean reversion', col: '#ffc219', idea: 'If the price stretches away from normal and there is no news, bet that it snaps back.', py: `def decide(market, me):\n    gap = market.mid - np.mean(market.mids[-32:])\n    if market.recent_news: return Hold()\n    if abs(gap) > 0.6:\n        return Target(-340 * np.sign(gap))` },
  brass: { name: 'Old Brass', job: 'Value', col: '#c98b3c', idea: 'Works out what the share is really worth, slowly, and trades when the price is wrong. Often right. Often early.', py: `def decide(market, me):\n    worth = my_estimate(market)   # slow, a bit off\n    if worth - market.mid > 0.6: return Target(+100)\n    if market.mid - worth > 0.6: return Target(-100)` },
  dish: { name: 'Dish', job: 'News', col: '#ff7d26', idea: 'Reads headlines before anyone else and trades on them instantly. Misreads about one in four.', py: `def decide(market, me):\n    if market.new_headline:\n        good = read(market.new_headline)\n        return Target(+150 if good else -150)` },
  copycat: { name: 'Copycat', job: 'Copies the leader', col: '#ff5c9e', idea: 'Finds whoever is winning and does the same thing, bigger and later.', py: `def decide(market, me):\n    leader = market.leader\n    if leader is me: return Hold()\n    return Target(2 * leader.position)` },
  flip: { name: 'Flip', job: 'Pure luck', col: '#3a8bf0', idea: 'Flips a coin. It is here to check whether the clever ones are clever.', py: `def decide(market, me):\n    if market.tick % 60 == 0:\n        return Target(random.choice([+240, -240]))` },
  marty: { name: 'Marty', job: 'Doubles after losing', col: '#9a4be0', idea: 'Doubles the bet after every loss, because a win must be coming. Looks like a genius until the day it does not.', py: `def decide(market, me):\n    if lost_last_bet:\n        bet, side = bet * 2, -side\n    else:\n        bet = 120\n    return Target(side * bet)` },
  zip: { name: 'Zip', job: 'Speed', col: '#9be22d', idea: 'Sees a sharp move and is in on it before anyone else, then out again three seconds later. All it needs is a screen that tells the truth.', py: `def decide(market, me):\n    run = market.mids[-1] - market.mids[-3]\n    if abs(run) > 0.5:\n        return Target(400 * np.sign(run))\n    if three_seconds_later: return Target(0)` },
  wick: { name: 'Wick', job: 'Listens to orders', col: '#ff6aa9', idea: 'Never looks at the price. It counts who is buying and who is selling, and takes the other side of a rush, because rushes run out. The dark does not bother it.', py: `def decide(market, me):\n    rush = sum(market.crowd_buys[-40:])\n    if abs(rush) > 300:\n        return Target(-240 * np.sign(rush))` },
};
export const ALL = Object.keys(CAST);
/** The eight playing now, in seat order. The array stays the same and what is in it changes: see cast() in main.js. */
export const IDS = ALL.slice(0, 8);
/** The bot you build. It borrows the colour of whoever it replaces, so every chart and tag still matches. */
export const ROOKIE = { job: 'Your bot', idea: 'Built by you in the workshop.' };

// ---------- faces: drawn on a little screen ----------
const FACES = {
  calm: ['dot', 'smile'], happy: ['arc', 'grin'], smug: ['half', 'smirk'], worry: ['tilt', 'wave'], panic: ['big', 'shout'], shock: ['ring', 'o'], sad: ['droop', 'frown'], dead: ['cross', 'flat'], rich: ['money', 'grin'], angry: ['fierce', 'frown'], focus: ['line', 'flat'], blink: ['line', 'smile'], talk: ['dot', 'o'], dizzy: ['spiral', 'wave'], wink: ['wink', 'smirk'], off: ['off', ''],
};
function drawFace(x, w, h, name, col, shape) {
  x.clearRect(0, 0, w, h); x.fillStyle = '#0b1016'; x.beginPath(); shape === 'round' ? x.arc(w / 2, h / 2, h / 2 - 1, 0, 7) : x.roundRect(1, 1, w - 2, h - 2, 26); x.fill();
  x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 4; i < h; i += 6) x.fillRect(12, i, w - 24, 2);
  const [eye, mouth] = FACES[name] || FACES.calm, y = h * .42, k = shape === 'round' ? .8 : 1; x.fillStyle = x.strokeStyle = col; x.lineWidth = 8; x.lineCap = x.lineJoin = 'round';
  if (eye === 'off') { x.strokeStyle = '#6b7480'; x.lineWidth = 7; x.beginPath(); x.roundRect(w / 2 - 36, h / 2 - 20, 64, 40, 8); x.stroke(); x.fillStyle = '#6b7480'; x.fillRect(w / 2 + 32, h / 2 - 9, 9, 18); x.fillStyle = '#ff5a45'; x.fillRect(w / 2 - 28, h / 2 - 12, 10, 24); return; }
  for (const s of [-1, 1]) { const cx = w / 2 + s * 33 * k; x.save(); x.translate(cx, y); x.beginPath();
    const e = eye === 'wink' ? (s > 0 ? 'line' : 'half') : eye;
    if (e === 'dot') { x.roundRect(-9, -15, 18, 30, 9); x.fill(); }
    if (e === 'big') { x.arc(0, 0, 18, 0, 7); x.fill(); x.fillStyle = '#0b1016'; x.beginPath(); x.arc(0, 2, 6, 0, 7); x.fill(); }
    if (e === 'ring') { x.arc(0, 0, 15, 0, 7); x.stroke(); }
    if (e === 'arc') { x.arc(0, 8, 14, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    if (e === 'half') { x.arc(0, -4, 15, 0, Math.PI); x.fill(); }
    if (e === 'tilt') { x.rotate(s * .28); x.roundRect(-9, -10, 18, 24, 9); x.fill(); x.fillRect(-13, -21, 26, 5); }
    if (e === 'droop') { x.rotate(s * .35); x.roundRect(-13, -4, 26, 14, 7); x.fill(); }
    if (e === 'fierce') { x.rotate(-s * -.3); x.arc(0, -3, 15, 0, Math.PI); x.fill(); }
    if (e === 'line') { x.moveTo(-13, 0); x.lineTo(13, 0); x.stroke(); }
    if (e === 'cross') { x.moveTo(-11, -11); x.lineTo(11, 11); x.moveTo(11, -11); x.lineTo(-11, 11); x.stroke(); }
    if (e === 'spiral') { for (let a = 0; a < 13; a += .4) x.lineTo(Math.cos(a) * a * 1.3, Math.sin(a) * a * 1.3); x.lineWidth = 5; x.stroke(); }
    if (e === 'money') { x.font = '900 46px "Barlow Condensed"'; x.textAlign = 'center'; x.fillText('$', 0, 16); }
    x.restore(); }
  const m = h * .75, c = w / 2; x.lineWidth = 7; x.beginPath();
  if (mouth === 'smile') { x.arc(c, m - 10, 15, .5, Math.PI - .5); x.stroke(); } if (mouth === 'smirk') { x.moveTo(c - 12, m); x.quadraticCurveTo(c + 6, m + 6, c + 18, m - 7); x.stroke(); }
  if (mouth === 'grin') { x.moveTo(c - 20, m - 7); x.lineTo(c + 20, m - 7); x.quadraticCurveTo(c, m + 24, c - 20, m - 7); x.fill(); } if (mouth === 'flat') { x.moveTo(c - 13, m); x.lineTo(c + 13, m); x.stroke(); }
  if (mouth === 'frown') { x.arc(c, m + 12, 15, Math.PI + .5, -.5); x.stroke(); } if (mouth === 'o') { x.ellipse(c, m, 8, 10, 0, 0, 7); x.fill(); }
  if (mouth === 'shout') { x.roundRect(c - 18, m - 11, 36, 20, 8); x.fill(); } if (mouth === 'wave') { for (let i = -18; i <= 18; i += 3) x.lineTo(c + i, m + Math.sin(i * .55) * 4); x.stroke(); }
}

// ---------- poses: hands, feet, hips. left is +x, forward is +z ----------
const BASE = { L: [.66, .72, .16], R: [-.66, .72, .16], fL: [.23, 0, .06], fR: [-.23, 0, .0], hip: .74, lean: 0, tilt: 0, nod: 0, look: 0, twist: 0, y: 0 };
export const POSES = {
  idle: {}, hips: { L: [.42, .84, .12], R: [-.42, .84, .12] }, fold: { L: [-.14, 1.1, .5], R: [.14, 1.02, .5], tilt: .03 },
  ready: { L: [.46, 1.02, .5], R: [-.46, 1.02, .5], hip: .66, lean: .1 }, wind: { L: [.5, 1.0, .5], R: [-.72, 1.55, -.3], hip: .66, lean: -.1, twist: .5 }, chuck: { L: [.6, .8, -.1], R: [-.12, 1.35, 1.02], hip: .68, lean: .24, twist: -.45, fL: [.24, 0, .3], fR: [-.24, 0, -.24] },
  cheer: { L: [.62, 2.2, .1], R: [-.62, 2.2, .1], nod: -.2 }, cheerLow: { L: [.72, 1.5, .3], R: [-.72, 1.5, .3], hip: .6 }, fist: { L: [.44, .86, .2], R: [-.44, 2.3, .16], nod: -.15 },
  dance1: { L: [.72, 1.75, .3], R: [-.3, .9, .5], tilt: .2, hip: .66, look: .3 }, dance2: { L: [.3, .9, .5], R: [-.72, 1.75, .3], tilt: -.2, hip: .66, look: -.3 },
  panic1: { L: [.4, 1.95, .28], R: [-.4, 1.8, .28], lean: .06, hip: .66, look: .5 }, panic2: { L: [.4, 1.8, .28], R: [-.4, 1.95, .28], lean: .06, hip: .66, look: -.5 },
  facepalm: { L: [.4, .86, .2], R: [-.1, 1.66, .52], nod: .32, lean: .08 }, slump: { L: [.5, .56, .34], R: [-.5, .56, .34], lean: .26, nod: .45, hip: .64 },
  peek: { L: [.7, 1.1, -.1], R: [-.7, 1.1, -.1], lean: .34, nod: .55, hip: .62 }, point: { L: [.42, .84, .12], R: [-.35, 1.42, .98] }, up: { L: [.5, .8, .2], R: [-.3, 1.72, .5], nod: -.42, look: 0 }, shrug: { L: [.82, 1.24, .4], R: [-.82, 1.24, .4], tilt: .1 },
  gasp: { L: [.24, 1.5, .5], R: [-.24, 1.5, .5], lean: -.14, nod: -.1 }, wave1: { L: [.5, .76, .16], R: [-.86, 1.9, .2] }, wave2: { L: [.5, .76, .16], R: [-.52, 2.1, .2] }, think: { L: [-.1, 1.0, .46], R: [-.14, 1.46, .5], nod: .12, tilt: .06 }, tiptoe: { L: [.8, 1.36, 0], R: [-.8, 1.36, 0], hip: .86, fL: [.12, .1, .05], fR: [-.12, .1, .05], nod: .5 },
  fall: { L: [.86, 2.0, -.2], R: [-.86, 1.9, .1], fL: [.4, .3, .4], fR: [-.36, .1, -.3], lean: -.3, nod: -.4 }, float: { L: [.74, 1.12, .1], R: [-.74, 1.12, .1], hip: .6, fL: [.2, 0, .2], fR: [-.2, 0, .2] }, signs: { L: [.62, 1.36, .46], R: [-.62, 1.16, .46] }, lever: { L: [.7, 1.7, .1], R: [-.44, .9, .3], tilt: -.1 },
};
const full = p => ({ ...BASE, ...(typeof p === 'string' ? POSES[p] : p) });
const mixP = (a, b, k) => { const o = {}; for (const q in BASE) o[q] = Array.isArray(BASE[q]) ? BASE[q].map((_, i) => lerp(a[q][i], b[q][i], k)) : lerp(a[q], b[q], k); return o; };

// ---------- how each one is built. Body: origin at the hips, neck at .62. Head: origin at its centre ----------
const eyesOn = (w = .62, h = .44, z = .31, y = 0) => ({ w, h, z, y });
const BUILD = {
  penny: { a: '#35c9a4', b: '#fff0d2', dark: '#1d6f66', face: eyesOn(.56, .4, .316), eye: '#8dffe0', pose: 'signs',
    body: () => [rbox(.74, .62, .52, .12, '#35c9a4', 0, .3, 0), rbox(.5, .34, .06, .05, '#fff0d2', 0, .33, .25), box(.4, .03, .05, '#1d6f66', 0, .4, .28), box(.4, .03, .05, '#1d6f66', 0, .3, .28), cyl(.05, .05, .06, GOLD, .14, .22, .28, [Math.PI / 2, 0, 0]), rbox(.8, .1, .56, .05, '#fff0d2', 0, .0, 0)],
    head: () => [rbox(.78, .6, .6, .14, '#35c9a4', 0, 0, 0), rbox(.64, .48, .06, .1, DARK, 0, 0, .28), ...[0, 1, 2, 3, 4, 5, 6].map(i => rbox(.142, .07, .52, .03, i % 2 ? '#fff4dc' : '#ff6a4d', -.426 + i * .142, .35, .2, [.34, 0, 0])), ...[0, 1, 2, 3, 4, 5, 6].map(i => ball(.071, i % 2 ? '#fff4dc' : '#ff6a4d', -.426 + i * .142, .255, .44, [1, .8, .5], 10, 8)), rbox(.98, .06, .1, .03, '#1d6f66', 0, .43, -.05)] },
  turbo: { a: '#ee3a30', b: '#ffffff', dark: '#7e1512', face: eyesOn(.62, .34, .475, -.02), eye: '#ffe27a', pose: 'ready',
    body: () => [mesh(new THREE.CapsuleGeometry(.31, .26, 6, 18), '#ee3a30', 0, .32, 0, [0, 0, 0], [1.12, 1, .84]), box(.13, .6, .02, '#fff', 0, .34, .265, [-.02, 0, 0], [1, .8, 1]), ...[1, -1].map(s => group(cyl(.09, .07, .42, STEEL, s * .2, .4, -.32, [.5, 0, 0]), cyl(.075, .075, .02, glow('#ff8a2a', 2.5), s * .2, .21, -.425, [.5, 0, 0]))), rbox(.6, .1, .46, .05, DARK, 0, .02, 0)],
    head: () => [mesh(new THREE.SphereGeometry(.4, 24, 16), '#ee3a30', 0, .02, 0, [0, 0, 0], [1, .84, 1.06]), rbox(.7, .42, .2, .1, DARK, 0, -.02, .37), box(.13, .04, .74, '#fff', 0, .345, -.02), mesh(new THREE.ConeGeometry(.3, .5, 4), '#b8241d', 0, .3, -.3, [-1.05, Math.PI / 4 * 0, 0], [.2, 1, 1]), ...[1, -1].map(s => mesh(new THREE.ConeGeometry(.11, .5, 4), '#fff', s * .37, .12, -.16, [-1.25, 0, s * .2], [.35, 1, 1]))] },
  sproing: { a: '#ffc219', b: '#2c3b8f', dark: '#8a5c00', face: eyesOn(.52, .4, .425), eye: '#7ee8ff', springy: true,
    body: () => [at(spring(.23, .5, 4.5, .045, STEEL), 0, .06, 0), cyl(.27, .3, .13, '#2c3b8f', 0, .02, 0), cyl(.38, .3, .15, '#ffc219', 0, .6, 0)],
    head: () => [mesh(new THREE.SphereGeometry(.42, 24, 18), '#ffc219', 0, .02, 0, [0, 0, 0], [1.02, .92, .92]), rbox(.62, .48, .2, .1, DARK, 0, 0, .32), at(spring(.05, .22, 4, .014, STEEL, 40), 0, .38, 0), ball(.085, glow('#ff5a3c', .7), 0, .66, 0), ...[1, -1].map(s => cyl(.13, .13, .08, '#2c3b8f', s * .42, .02, 0, [0, 0, Math.PI / 2]))] },
  brass: { a: '#c08a45', b: '#5f9e8e', dark: '#5d4022', face: { ...eyesOn(.52, .52, .485), round: true }, eye: '#ffcf70', w: 1.1, slow: true, am: metal('#b98242', .38), pose: 'idle',
    body: () => [mesh(new THREE.CapsuleGeometry(.36, .2, 6, 18), paint('#7b5a3c', .85), 0, .3, 0, [0, 0, 0], [1.08, 1, .88]), cyl(.42, .46, .16, metal('#c89149', .3), 0, .56, 0), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ball(.035, GOLD, Math.sin(i * .785) * .44, .56, Math.cos(i * .785) * .44, 1, 8, 6)), rbox(.66, .13, .56, .05, paint('#3d2b1e', .8), 0, .04, 0), rbox(.2, .16, .08, .03, GOLD, 0, .05, .29), cyl(.13, .13, .5, metal('#5f9e8e', .5), .17, .4, -.36), cyl(.13, .13, .5, metal('#5f9e8e', .5), -.17, .4, -.36)],
    head: () => [mesh(new THREE.SphereGeometry(.45, 26, 20), metal('#c89149', .26), 0, .02, 0), ring(.31, .055, metal('#e0ac5c', .22), 0, 0, .44), cyl(.3, .3, .16, DARK, 0, 0, .4, [Math.PI / 2, 0, 0], 1, 26), ...[0, 1, 2, 3, 4, 5].map(i => ball(.032, STEEL, Math.cos(i * 1.047 + .5) * .31, Math.sin(i * 1.047 + .5) * .31, .49, 1, 8, 6)), ...[1, -1].map(s => group(cyl(.15, .15, .08, metal('#e0ac5c', .25), s * .45, .04, 0, [0, 0, Math.PI / 2]), cyl(.1, .1, .1, metal('#5f9e8e', .5), s * .46, .04, 0, [0, 0, Math.PI / 2]))), cyl(.09, .12, .14, metal('#5f9e8e', .5), 0, .5, -.02), bar([0, .5, -.2], [.0, .1, -.62], .04, .04, RUB)] },
  dish: { a: '#f6f4ee', b: '#ff7d26', dark: '#8a8f98', face: eyesOn(.52, .38, .29), eye: '#ffb066',
    body: () => [rbox(.6, .6, .46, .16, '#f6f4ee', 0, .32, 0), rbox(.42, .22, .08, .04, DARK, 0, .4, .22), ...[0, 1, 2, 3, 4].map(i => box(.045, .05 + (i * 37 % 5) * .022, .02, glow(i % 2 ? '#7dffb0' : '#ff9a4a', 1.2), -.14 + i * .07, .39, .268)), rbox(.64, .1, .5, .05, '#ff7d26', 0, .04, 0), ...[1, -1].map(s => rbox(.05, .5, .3, .02, '#2f6fb5', s * .43, .5, -.24, [0, 0, s * -.5]))],
    head: () => [rbox(.7, .54, .54, .16, '#f6f4ee', 0, 0, 0), rbox(.6, .44, .06, .1, DARK, 0, 0, .26), rbox(.74, .1, .4, .05, '#ff7d26', 0, -.23, -.02), cyl(.05, .07, .16, STEEL, 0, .32, -.02)],
    top: () => { const p = []; for (let i = 0; i <= 10; i++) { const r = i / 10 * .42; p.push(new THREE.Vector2(r, r * r * 1.1)); } const d = mesh(new THREE.LatheGeometry(p, 28), '#fbfaf6'), e = mesh(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q.x + .012, q.y - .03)).reverse(), 28), '#ff7d26'); const g = group(d, e, ring(.42, .022, '#ff7d26', 0, .194, 0, [Math.PI / 2, 0, 0]), bar([0, 0, 0], [0, .34, 0], .018, .018, STEEL), ball(.05, glow('#ff5a3c', 1.6), 0, .36, 0)); g.rotation.x = 1.0; return at(group(g), 0, .46, -.02); } },
  copycat: { a: '#333644', b: '#ff5c9e', dark: '#1b1d26', face: eyesOn(.62, .42, .30), eye: '#ff9cc6', pose: 'hips',
    body: () => [mesh(new THREE.CapsuleGeometry(.27, .3, 6, 18), '#333644', 0, .32, 0, [0, 0, 0], [1.05, 1, .84]), mesh(new THREE.SphereGeometry(.2, 16, 12), '#ff9cc6', 0, .3, .14, [0, 0, 0], [.95, 1.2, .55]), ring(.23, .04, '#ff5c9e', 0, .6, 0, [Math.PI / 2, 0, 0]), ball(.07, GOLD, 0, .54, .24)],
    head: () => [rbox(.82, .6, .56, .22, '#333644', 0, 0, 0), rbox(.7, .48, .06, .12, DARK, 0, 0, .27), ...[1, -1].map(s => group(mesh(new THREE.ConeGeometry(.17, .32, 4), '#333644', s * .27, .4, 0, [0, Math.PI / 4, s * -.16], [1, 1, .6]), mesh(new THREE.ConeGeometry(.1, .2, 4), '#ff5c9e', s * .27, .38, .06, [0, Math.PI / 4, s * -.16], [1, 1, .6]))), ...[1, -1].map(s => [0, 1].map(i => bar([s * .38, -.08 - i * .07, .28], [s * .6, -.05 - i * .11, .3], .01, .006, '#ffd7e6', 5)))],
    tail: true },
  flip: { a: '#3a8bf0', b: '#ffffff', dark: '#1b4f9c', face: { ...eyesOn(.62, .62, .1), round: true }, eye: '#ffe27a', coin: true, pose: 'hips',
    body: () => [mesh(new THREE.CapsuleGeometry(.28, .3, 6, 18), '#3a8bf0', 0, .32, 0, [0, 0, 0], [1.05, 1, .82]), mesh(new THREE.ConeGeometry(.17, .42, 3), '#fff', 0, .42, .17, [Math.PI + .1, Math.PI / 6 * 0, 0], [1, 1, .5]), ...[1, -1].map(s => mesh(new THREE.ConeGeometry(.08, .17, 10), '#ff5a3c', s * .085, .56, .27, [0, 0, s * 1.57])), ball(.045, '#ff5a3c', 0, .56, .28), ball(.03, GOLD, 0, .26, .26), ball(.03, GOLD, 0, .16, .26), cyl(.05, .07, .14, STEEL, 0, .7, 0)],
    head: () => [cyl(.46, .46, .13, GOLD, 0, 0, 0, [Math.PI / 2, 0, 0], 1, 40), ring(.44, .045, metal('#ffdb70', .2), 0, 0, .06), ring(.44, .045, metal('#ffdb70', .2), 0, 0, -.06), cyl(.36, .36, .15, DARK, 0, 0, 0, [Math.PI / 2, 0, 0], 1, 36)] },
  marty: { a: '#9345dc', b: '#ffc53d', dark: '#4c1d80', face: eyesOn(.54, .36, .305, .02), eye: '#ffe27a', w: 1.05,
    body: () => [rbox(.8, .66, .54, .14, '#9345dc', 0, .32, 0), rbox(.62, .3, .06, .05, GOLD, 0, .36, .26), rbox(.54, .22, .06, .03, '#fffaf0', 0, .36, .275), ...[-.18, 0, .18].map((x, i) => i === 1 ? rbox(.1, .13, .03, .02, '#ef3b3b', x, .36, .305) : ball(.055, i ? '#ef3b3b' : '#35b56a', x, .35, .3, [1, 1, .4])), rbox(.5, .08, .2, .03, GOLD, 0, .06, .26), cyl(.08, .08, .1, STEEL, .44, .36, 0, [0, 0, Math.PI / 2])],
    head: () => [rbox(.74, .54, .56, .14, '#9345dc', 0, 0, 0), rbox(.62, .44, .06, .1, DARK, 0, .02, .275), rbox(.8, .09, .62, .04, GOLD, 0, .28, 0), ...[-.27, -.09, .09, .27].map((x, i) => ball(.05, glow(i % 2 ? '#ff6ad0' : '#ffe27a', 1.1), x, .36, .22, 1, 10, 8)), cyl(.24, .24, .3, '#4c1d80', 0, .48, -.06, [0, 0, -.1]), cyl(.38, .38, .04, '#4c1d80', 0, .33, -.06, [0, 0, -.1]), cyl(.245, .245, .07, '#ff5a3c', .005, .38, -.06, [0, 0, -.1])] },
  // a battery with a plug for a head
  zip: { a: '#9be22d', b: '#f4ffe0', dark: '#3f6410', face: eyesOn(.6, .36, .40, -.03), eye: '#e8ff9a', w: .96, pose: 'ready',
    body: () => [cyl(.33, .33, .5, '#23262e', 0, .34, 0, [0, 0, 0], [1.08, 1, .84], 26), cyl(.35, .35, .12, '#9be22d', 0, .07, 0, [0, 0, 0], [1.08, 1, .84], 26), cyl(.35, .35, .1, GOLD, 0, .6, 0, [0, 0, 0], [1.02, 1, .8], 26), ...[0, 1, 2].map(i => rbox(.36, .085, .05, .03, glow('#b9ff3d', 1.5), 0, .2 + i * .125, .27)), at(spring(.1, .5, 6, .028, '#9be22d', 70), 0, .06, -.36)],
    head: () => [rbox(.8, .52, .62, .2, '#9be22d', 0, -.02, 0), rbox(.68, .42, .16, .1, DARK, 0, -.03, .31), rbox(.56, .2, .44, .08, '#f4ffe0', 0, .3, 0), ...[1, -1].map(s => rbox(.09, .4, .2, .03, metal('#e3c25a', .25), s * .16, .56, 0)), ...[1, -1].map(s => cyl(.045, .045, .1, DARK, s * .16, .66, 0, [Math.PI / 2, 0, 0], 1, 10))] },
  // a paper lantern with two ear trumpets
  wick: { a: '#ff6aa9', b: '#fff0d6', dark: '#7a2350', face: eyesOn(.5, .38, .47), eye: '#ffe9a8', slow: true, pose: 'fold',
    body: () => [mesh(new THREE.CapsuleGeometry(.29, .28, 6, 18), '#7a2350', 0, .32, 0, [0, 0, 0], [1.1, 1, .88]), rbox(.12, .58, .05, .02, '#fff0d6', .0, .34, .26), ...[.2, .34, .48].map(y => ball(.032, GOLD, 0, y, .3, 1, 8, 6)), ring(.3, .05, '#ff6aa9', 0, .07, 0, [Math.PI / 2, 0, 0]), at(group(bar([0, 0, 0], [0, -.14, 0], .02, .02, GOLD, 6), cone(.06, .18, '#ff6aa9', 0, -.22, 0)), .3, .16, .2)],
    head: () => [mesh(new THREE.SphereGeometry(.46, 28, 18), glow('#ff6aa9', .4), 0, 0, 0, [0, 0, 0], [1.02, .84, .96]), ...[-.24, -.12, 0, .12, .24].map(y => ring(.46 * Math.sqrt(1 - (y / .4) ** 2) + .004, .014, '#c93c7c', 0, y, 0, [Math.PI / 2, 0, 0], 30)), rbox(.6, .46, .12, .1, DARK, 0, 0, .4), cyl(.24, .28, .1, '#7a2350', 0, .38, 0), cyl(.26, .22, .09, '#7a2350', 0, -.37, 0), ring(.11, .025, GOLD, 0, .5, 0), ...[1, -1].map(s => group(bar([s * .42, .02, 0], [s * .58, .1, 0], .05, .05, GOLD, 8), mesh(new THREE.CylinderGeometry(.21, .05, .3, 18, 1, true), metal('#ffcf5a', .3), s * .68, .17, .03, [.15, 0, s * -1.05]), ring(.21, .025, GOLD, s * .81, .245, .05, [Math.PI / 2 + .15, s * -.52, 0], 20)))] },
};

// a learner: boxy, keen, and wearing an L plate
const learner = c => ({ a: c, b: '#fff6e4', dark: '#2b3a44', face: eyesOn(.6, .44, .33), eye: '#c9ff7a', pose: 'hips',
  body: () => [rbox(.7, .62, .5, .13, c, 0, .31, 0), rbox(.4, .4, .05, .03, '#ffffff', 0, .33, .26), box(.075, .26, .02, '#e02b20', -.07, .34, .293), box(.2, .075, .02, '#e02b20', -.005, .245, .293), rbox(.76, .1, .54, .05, '#2b3a44', 0, .02, 0), rbox(.44, .46, .2, .08, '#8a5a34', 0, .36, -.32), rbox(.3, .16, .06, .03, '#b57a48', 0, .28, -.43)],
  head: () => [rbox(.76, .6, .6, .18, c, 0, 0, 0), rbox(.68, .5, .06, .12, DARK, 0, 0, .29), ...[1, -1].map(s => cyl(.11, .11, .08, '#fff6e4', s * .41, 0, 0, [0, 0, Math.PI / 2])), mesh(new THREE.SphereGeometry(.31, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#fff6e4', 0, .27, 0, [0, 0, 0], [1, .55, 1]), cyl(.03, .03, .16, STEEL, 0, .5, 0), ball(.05, '#ffd12e', 0, .59, 0)],
  spinner: () => [1, -1].map(s => rbox(.34, .025, .1, .012, s > 0 ? '#ff5a45' : '#3a8bf0', s * .18, 0, 0, [s * .4, 0, 0])) });

const UP = V(0, 1, 0), d = V(), a1 = V(), a2 = V(), a3 = V();
const span = (o, a, b, len) => { d.subVectors(b, a); const l = d.length() || .001; o.position.copy(a); o.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / l)); o.scale.set(1, l / len, 1); };

export function robot(id, seat = id) {
  const c = CAST[seat], B = BUILD[id] || learner(c.col), root = new THREE.Group(), g = new THREE.Group(); root.add(g); const part = k => { const p = group(k); g.add(p); return p; };
  const main = B.am || B.a, w = B.w || 1, body = part(B.body()), head = part([]), shell = group(B.head()), spin = group(shell); head.add(spin);
  body.add(cyl(.09, .09, .16, RUB, 0, .7, 0)); bake(body); bake(shell);
  const F = B.face, sc = screen(160, F.round ? 160 : 112, (x, w2, h2, n) => drawFace(x, w2, h2, n, B.eye, F.round ? 'round' : 'box')), mat = lit(sc.t, 1.75, { transparent: true });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(F.w, F.h), mat); plate.position.set(0, F.y, F.z); spin.add(plate); if (B.coin) { const p2 = plate.clone(); p2.rotation.y = Math.PI; p2.position.z = -F.z; spin.add(p2); }
  let top = null, tail = null; if (B.top) { top = B.top(); head.add(top); bake(top); }
  let prop = null; if (B.spinner) { prop = group(B.spinner()); prop.position.y = .6; bake(prop); shell.add(prop); }
  if (B.tail) { tail = new THREE.Group(); let q = tail; for (let i = 0; i < 5; i++) { const s = group(bar([0, 0, 0], [0, .2, 0], .055, .05, i > 3 ? '#ff5c9e' : '#333644')); bake(s); s.position.y = i ? .19 : 0; q.add(s); q = s; } tail.position.set(0, .1, -.24); body.add(tail); }
  const arms = [], legs = [];
  for (const s of [1, -1]) {
    const up = part([ball(.15, main, 0, 0, 0, 1, 14, 10), bar([0, .06, 0], [0, .36, 0], .075, .07, RUB)]), lo = part([ball(.09, RUB, 0, 0, 0, 1, 10, 8), bar([0, .05, 0], [0, .32, 0], .095, .15, main), ring(.13, .025, B.b, 0, .3, 0, [Math.PI / 2, 0, 0], 18)]);
    const hand = part([rbox(.24, .24, .2, .08, B.b === '#ffffff' || id === 'dish' ? '#f6f4ee' : B.b, 0, .1, 0), rbox(.09, .16, .1, .04, B.b, -s * .13, .1, .07, [0, 0, s * .5]), ...[-.07, 0, .07].map(x => rbox(.065, .12, .16, .03, B.b, x, .2, .05))]);
    const th = part([bar([0, 0, 0], [0, .34, 0], .1, .09, RUB)]), sh = part([ball(.11, main, 0, 0, 0, 1, 12, 8), bar([0, 0, 0], [0, .3, 0], .1, .16, main)]), foot = part([rbox(.3, .2, .46, .09, B.dark, 0, .1, .06), rbox(.32, .07, .5, .03, RUB, 0, .035, .06), rbox(.24, .08, .16, .04, main, 0, .2, .14)]);
    for (const p of [up, lo, hand, th, sh, foot]) bake(p); arms.push({ s, up, lo, hand }); legs.push({ s, th, sh, foot });
  }
  // things in its hands
  let signs = null; if (id === 'penny') { signs = [1, -1].map((s, i) => { const p = screen(128, 80, (x, W, H, price = '') => { x.fillStyle = '#fff4dc'; x.fillRect(0, 0, W, H); x.fillStyle = i ? '#12855f' : '#d5382c'; x.fillRect(0, 0, W, 28); x.fillStyle = '#fff'; x.font = '900 27px "Barlow Condensed"'; x.textAlign = 'center'; x.fillText(i ? 'I BUY' : 'I SELL', W / 2, 23); x.fillStyle = '#1c2a33'; x.font = '900 48px "Barlow Condensed"'; x.fillText(price, W / 2, 71); }).redraw(); const k = group(rbox(.62, .42, .05, .03, '#1d6f66', 0, .42, 0), bar([0, 0, 0], [0, .24, 0], .025, .025, '#fff0d2')); bake(k); const f = new THREE.Mesh(new THREE.PlaneGeometry(.57, .37), lit(p.t, 1)); f.position.set(0, .42, .03); k.add(f); g.add(k); k.pic = p; return k; }); }
  let lever = null; if (id === 'marty') { lever = group(bar([0, 0, 0], [0, .42, 0], .03, .03, STEEL), ball(.08, '#ef3b3b', 0, .45, 0)); lever.position.set(.52, .36, 0); bake(lever); body.add(lever); }

  let lamp = null; if (id === 'wick') { lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: '#ff9a7a', transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); lamp.scale.setScalar(3.4); head.add(lamp); }

  const base = B.pose || 'idle', me = { id, root, head, body, spin, col: c.col, height: 2.3, base };
  let cur = full(base), goal = full(base), speed = 9, queue = [], from = cur, seg = 0, look = 'calm', hold = 0, rest = 'calm', shown = '', blink = 2, turn = 0, spinV = 0, loop = null, loopT = 0, hop = 0, hopV = 0, sq = 0, sqV = 0, k0 = Math.random() * 9, talkT = 0, leverT = 0;
  const show = n => { if (n !== shown) { shown = n; sc.redraw(n); } }; show('calm');
  me.pose = (p, sp = 9) => { goal = full(p); speed = sp; queue = []; loop = null; return me; };
  /** Exact timing: [[pose, seconds], ...], then settle into `then`. */
  me.play = (list, then = base) => { queue = list.map(([p, s, e]) => [full(p), s, e]); from = cur; seg = 0; goal = full(then); speed = 8; loop = null; return me; };
  /** Swap between two poses for a while, for dancing and panicking. */
  me.loop = (a, b, rate, secs, then = base) => { loop = [full(a), full(b), rate, secs, then]; loopT = 0; queue = []; speed = 16; return me; };
  me.busy = () => queue.length > 0 || !!loop; me.face = (n, secs = 0) => { if (secs) { look = n; hold = secs; } else rest = n; return me; }; me.jump = v => { if (hop <= 0) { hopV = v; } return me; }; me.squash = v => { sqV -= v; return me; };
  me.flip = () => { spinV = 26; return me; }; me.say = s => { talkT = s; }; me.pull = () => { leverT = .7; }; me.quote = (b, a) => { if (!signs) return; signs[1].pic.redraw(b.toFixed(2)); signs[0].pic.redraw(a.toFixed(2)); };
  me.update = (dt, t) => {
    if (loop) { loopT += dt; goal = Math.floor(loopT * loop[2]) % 2 ? loop[1] : loop[0]; if (loopT > loop[3]) { goal = full(loop[4]); speed = 8; loop = null; } }
    if (queue.length) { seg += dt; while (queue.length && seg >= queue[0][1]) { from = cur = queue[0][0]; seg -= queue[0][1]; queue.shift(); } if (queue.length) { let k = seg / queue[0][1]; k = queue[0][2] === 'in' ? k * k : 1 - (1 - k) ** 3; cur = mixP(from, queue[0][0], k); } } else cur = mixP(cur, goal, 1 - Math.exp(-(B.slow ? .6 : 1) * speed * dt));
    if (hold > 0) { hold -= dt; show(look); } else if (talkT > 0) show(Math.sin(t * 24) > 0 ? 'talk' : rest); else { blink -= dt; if (blink < 0) { show('blink'); if (blink < -.12) blink = 1.6 + Math.random() * 4; } else show(rest); } talkT -= dt;
    if (hopV || hop > 0) { hop += hopV * dt; hopV -= 14 * dt; if (hop <= 0) { hop = 0; if (hopV < -1) sqV -= Math.min(3, -hopV * .5); hopV = 0; } } sqV += (-sq * 160 - sqV * 11) * dt; sq += sqV * dt; const st = clamp(1 + sq + (B.springy ? Math.sin(t * 3.2 + k0) * .035 : 0), .72, 1.3);
    if (B.coin) { turn += spinV * dt; if (spinV > 0) { spinV -= 15 * dt; if (spinV < 3) { const T = Math.ceil(turn / (Math.PI * 2)) * Math.PI * 2; turn = lerp(turn, T, 1 - Math.exp(-6 * dt)); if (T - turn < .02) { turn = 0; spinV = 0; } } } spin.rotation.y = turn; } if (prop) prop.rotation.y = t * (hop > 0 ? 26 : 5); if (top) top.rotation.y = Math.sin(t * .7 + k0) * 1.2;
    if (tail) { let q = tail; for (let i = 0; i < 5; i++) { q = q.children.find(o => o.isGroup) || q; q.rotation.set(i ? .34 : -.9, 0, Math.sin(t * 2.6 - i * .6 + k0) * .22); } }
    const P = cur, br = Math.sin(t * 2 + k0) * .014, sway = Math.sin(t * .9 + k0) * .02; g.position.y = P.y + hop; g.rotation.y = P.twist; g.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
    const hip = a1.set(sway, P.hip + br, 0), neck = a2.set(P.tilt * .45 + sway * 1.6, P.hip + .62 + br * 1.6 - Math.abs(P.lean) * .1, P.lean * .75); span(body, hip, neck, .62);
    head.position.set(neck.x + P.tilt * .3, neck.y + .47, neck.z + P.lean * .3); head.rotation.set(P.nod + Math.sin(t * 1.3 + k0) * .02, P.look, -P.tilt * .8); me.height = head.position.y + .55; const nx = neck.x, ny = neck.y, nz = neck.z, hx = hip.x, hy = hip.y;
    for (const A of arms) { const h = A.s > 0 ? P.L : P.R, S = a1.set(nx + A.s * .44 * w, ny - .1, nz), H = a2.set(h[0] * w, h[1] + br, h[2]); d.subVectors(H, S); const D = Math.min(d.length(), .74); H.copy(S).addScaledVector(d.normalize(), D); const E = a3.copy(S).lerp(H, .5), out = Math.sqrt(Math.max(0, .37 ** 2 - (D / 2) ** 2)); E.x += A.s * out * .72; E.y -= out * .55; E.z -= out * .42; span(A.up, S, E, .36); span(A.lo, E, H, .34); A.hand.position.copy(H); A.hand.quaternion.copy(A.lo.quaternion); }
    for (const A of legs) { const f = A.s > 0 ? P.fL : P.fR, H = a1.set(hx + A.s * .19 * w, hy - .02, 0), T = a2.set(f[0] * w, f[1] + .16, f[2] - .02), K = a3.copy(H).lerp(T, .5); K.z += .1 + Math.max(0, .74 - P.hip) * .8; K.x += A.s * .03; span(A.th, H, K, .3); span(A.sh, K, T, .3); A.foot.position.set(f[0] * w, f[1], f[2]); }
    if (signs) signs.forEach((q, i) => { q.position.copy(arms[i].hand.position); q.rotation.set(-.1, i ? .12 : -.12, i ? .06 : -.06); }); if (lever) { leverT = Math.max(0, leverT - dt); lever.rotation.x = Math.sin(clamp(leverT / .7) * Math.PI) * 1.5; }
  };
  /** Wick's lantern: brighter when everything else is dark. */
  me.glow = k => { if (lamp) lamp.material.opacity = .14 + k * .62; };
  me.headAt = (v = V()) => head.getWorldPosition(v); me.handAt = (v = V()) => arms[1].hand.getWorldPosition(v);
  me.update(0, 0); return me;
}
