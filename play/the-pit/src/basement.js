// The basement: a concrete ring under one bulb, chalk on every wall, and Mr. Bidwell the night cleaner, who says very little and is
// the best trader in the building. Two games: THE LONG COUNT (five-second drills, three knockdowns) and EDGE OR WALK (strange games
// at a price). The maths is all in basement-rules.js; this file is the room, the pictures and the timing.
import { THREE, V, T, tex, fitted, mat, box, cyl, ball, plane, spot, limb, torus, group, at, OL, bake, point, pool, beam, specks, cam, clamp, reseed, rnd, rr } from './kit.js';
import { make } from './cast.js';
import { person, torso } from './rig.js';
import * as P from './props.js';
import { text, tape, ticket, rect, wrap, dark, width, key, die, C } from './hud.js';
import { nightOf, dice } from './goals.js';
import { chapter } from './story.js';
import { TOUCH } from './touch.js';
import { chatter, chip } from './vending.js';
import { drillAt, limit, regulars, num, offerAt, twist, judgeOffer, chance, value, weigh } from './basement-rules.js';

export const CLEANER = { name: 'MR. BIDWELL', role: 'NIGHT CLEANER', col: '#9fd6c8', voice: 'bidwell' };
const CHALK = '#eef3ea', DIM = '#9db3a8', SLATE = '#1d2a28', GOLD = '#ffd45a', RED = '#ff7a6a', GREEN = '#7dffb4', BLUE = '#8fd4ff';
const RUN = 10, PURSE = 100; // offers in a run of EDGE OR WALK, and what you bring to it
const INTRO = ['Shut the door. Heat gets out.', 'You heard the phone. Most people walk past.', "Two games. The long count: small sums, five seconds each. Three knockdowns and you're out.", 'Edge or walk: I name a game and a price. Good price, take it. Bad price, walk.', "Same count for everybody tonight. Tomorrow, a new one. That's all. Mind the wet bit."];
const HELLO = ['Floor is wet.', "Phone's for you.", 'Late again. Good.', 'I found a pound under the ring. Fair value: a pound.', 'You drop chalk, you sweep chalk.', 'They bin a lot of good ideas upstairs. I read them.'];
const TEACH = ['Your call. What is this worth, on average?', 'Cheaper than that: take it. Dearer: walk. Or name your own price, once.', 'I might change the rules halfway. Same question every time.'];

// ---------- the cleaner: overalls, a grey moustache, enormous headphones, rubber gloves
export function bidwell(o = {}) {
  const overalls = () => torso(x => {
    x.fillStyle = '#d9cdb0'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#3f7a78'; x.fillRect(0, 11, 64, 21); x.fillRect(22, 0, 4, 14); x.fillRect(38, 0, 4, 14);
    x.fillStyle = '#ffcf4a'; x.fillRect(23, 11, 2, 2); x.fillRect(39, 11, 2, 2); x.fillStyle = '#2c5a5a'; x.fillRect(28, 16, 8, 7); x.fillStyle = '#fffaf0'; x.fillRect(30, 13, 1, 5); // chalk in the pocket
  });
  const me = person({
    skin: '#8d5a3c', hair: '#c9ccd2', style: 'short', eyes: 'sleepy', mouth: 'flat', tache: '#d6d9de', browCol: '#c9ccd2', bags: '#74462e', top: '#d9cdb0', topTex: overalls(), sleeve: '#d9cdb0', short: 1,
    legs: '#3f7a78', shoes: '#c2a03a', glove: '#ffd23a', cuff: '#f2b51e', x: ['phones'], phoneCol: '#ff8a4a', head: 1.06, w: 1.04, belt: '#2a2030', pose: 'idle', ...o,
    add: ({ body }) => body.add(torus(.09, .016, '#c9ccd8', -.3, -.1, .16, [0, .3, 0], 9), box(.03, .13, .02, '#ffcf4a', -.32, -.24, .17), box(.03, .11, .02, '#c9ccd8', -.27, -.23, .17, [0, 0, .3])), // too many keys
  });
  // the mop follows his hands, so that he can sweep, lean on it, or point with it
  const strands = Array.from({ length: 9 }, (_, i) => limb([0, .1, 0], [Math.cos(i * .7) * .22, .01, Math.sin(i * .7) * .16], .035, .05, i % 2 ? '#e9e4d6' : '#c9c4b4', 5));
  const mop = bake(OL(group(limb([0, .1, 0], [0, 1.75, 0], .025, .025, '#b0824a', 6), box(.2, .07, .1, '#d8324a', 0, .13, 0), ...strands), true)); me.root.add(mop);
  // person() shows faces by swapping one material's map: remember each, so that free() can release them all
  const owned = me.root.userData.owned = new Set(); let head = null; me.root.traverse(m => { if (m.isMesh && m.material.map?.image?.width === 128) head = m.material; });
  const update = me.update, up = V(0, 1, 0), a = V(0, 0, 0), b = V(0, 0, 0); me.sweeping = true;
  me.update = (dt, t, beat) => {
    const s = me.sweeping ? Math.sin(t * 2.4) : 0;
    if (me.sweeping) me.pose({ L: [.18 + s * .1, 1.02, .42], R: [-.1 + s * .16, .72, .48], lean: .14, tilt: s * .06, look: s * .15, nod: .18, bend: [.2, -.08, 0] }, 14);
    update(dt, t, beat); if (head) owned.add(head.map);
    me.root.worldToLocal(me.handAt(1, a)); me.root.worldToLocal(me.handAt(-1, b));
    if (me.sweeping) { mop.position.set(b.x + s * .35, 0, .95 - Math.abs(s) * .08); a.sub(mop.position).normalize(); } else { mop.position.set(-.62, 0, .24); a.set(.05, 1, -.06).normalize(); }
    mop.quaternion.setFromUnitVectors(up, a);
  };
  return Object.assign(me, { key: 'bidwell' });
}

// ---------- the room
function chalkWall(seed, w, h) { // nobody has ever wiped it: tallies, sums, circled numbers and small drawings
  return fitted(tex(w, h, x => {
    reseed(seed); x.fillStyle = '#4a4f58'; x.fillRect(0, 0, w, h); for (let i = 0; i < w * h / 26; i++) { x.fillStyle = rnd() < .5 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.05)'; x.fillRect(rnd() * w | 0, rnd() * h | 0, 2, 2); }
    x.fillStyle = 'rgba(0,0,0,.3)'; for (let j = 0; j < h; j += 32) x.fillRect(0, j, w, 1); for (let i = 0; i < w; i += 48) x.fillRect(i, 0, 1, h);
    x.font = '8px Silkscreen'; const words = ['17', '3.5', '21-20', 'NO', '1/6', 'FAIR?', '91/36', '4.47', '0.5', 'WALK', '12', '7!', 'EV', '26', 'BID', '161/36', 'EDGE', '2 UP', '35', '8'];
    for (let j = 6; j < h - 10; j += 13) for (let i = 4 + rnd() * 10; i < w - 30; i += 26 + rnd() * 16) {
      const k = rnd(); x.fillStyle = x.strokeStyle = `rgba(238,243,234,${.35 + rnd() * .5})`;
      if (k < .45) { for (let n = 0; n < 4; n++) x.fillRect(i + n * 3 | 0, j | 0, 1, 7); if (rnd() < .8) for (let n = 0; n < 13; n++) x.fillRect((i - 2 + n) | 0, (j + 6 - n * .45) | 0, 1, 1); }
      else if (k < .9) x.fillText(words[rnd() * words.length | 0], i | 0, (j + 7) | 0); else { x.beginPath(); x.arc(i + 7, j + 4, 5, 0, 7); x.stroke(); x.fillRect(i + 5 | 0, j + 3 | 0, 1, 1); x.fillRect(i + 9 | 0, j + 3 | 0, 1, 1); }
    }
  }), .28);
}
function room() {
  reseed(77); const g = new THREE.Group(), floor = mat('#fff', { map: T.concrete(['#4a4a56', '#53525e', '#444350']) }), grey = '#6e6e7c', dk = '#3a3a48', R8 = Math.PI / 8;
  g.add(plane(18, 13, floor, 0, 0, 1.6, [-Math.PI / 2, 0, 0]), plane(10.4, 4.6, chalkWall(5, 384, 170), 0, 2.3, -3.4));
  g.add(plane(9, 4.6, chalkWall(9, 330, 170), -5.2, 2.3, .8, [0, Math.PI / 2, 0]), plane(9, 4.6, chalkWall(13, 330, 170), 5.2, 2.3, .8, [0, -Math.PI / 2, 0]));
  // the ring: concrete posts and old rope, only the back half is left
  g.add(cyl(3.05, 3.15, .14, 8, '#7b7986', 0, .07, 0, [0, R8, 0]), torus(1.15, .02, '#e8ece4', 0, .15, .2, [Math.PI / 2, 0, 0], 24));
  const posts = Array.from({ length: 8 }, (_, i) => [Math.cos(R8 + i * Math.PI / 4) * 2.95, Math.sin(R8 + i * Math.PI / 4) * 2.95]);
  posts.forEach(([x, z], i) => { if (i > 3) g.add(OL(group(box(.34, 1.25, .34, grey, x, .62, z), box(.38, .1, .38, '#d8b13a', x, 1.24, z)), true)); if (i > 3 && i < 7) { const q = posts[(i + 1) % 8]; for (const y of [.62, 1.02]) g.add(limb([x, y, z], [q[0], y - .02, q[1]], .035, .035, '#b59a6a', 5)); } });
  g.add(limb([-5.2, 4.0, -3.0], [5.2, 4.1, -3.0], .11, .11, '#7a4a3a', 7), limb([-5.2, 3.7, -3.1], [5.2, 3.8, -3.1], .06, .06, '#5a6a72', 6), limb([3.7, 0, -3.05], [3.7, 3.8, -3.05], .1, .1, '#5a6a72', 7), box(.3, .3, .2, '#d8324a', 3.7, 2.1, -2.95));
  g.add(OL(group(cyl(.62, .62, 1.9, 12, '#8a4a3a', -4.35, .95, -2.6), ball(.62, '#8a4a3a', -4.35, 1.9, -2.6, [1, .4, 1]), cyl(.15, .15, .06, 10, '#f4efe2', -4.2, 1.5, -1.98, [Math.PI / 2, 0, 0]), box(.34, .26, .1, mat('#ff8a3a', { glow: 1.6 }), -4.25, .5, -2.02)), true));
  g.add(OL(group(cyl(.3, .24, .42, 10, '#e8b72a', 1.62, .36, 1.75), cyl(.27, .27, .02, 10, '#6fa8b8', 1.62, .55, 1.75), box(.2, .16, .24, '#d8324a', 1.62, .62, 1.62)), true)); // his bucket
  g.add(OL(group(box(.42, .78, .03, '#ffd23a', -3.70, .5, 1.30, [-.2, .35, 0]), box(.07, .26, .02, '#2a2030', -3.68, .55, 1.34, [-.2, .35, 0]), box(.07, .07, .02, '#2a2030', -3.68, .3, 1.39, [-.2, .35, 0])), true));
  // the phone that rang: its wire was cut years ago
  g.add(OL(group(box(.34, .5, .16, '#1f1a2c', 2.95, 1.85, -3.3), box(.2, .16, .04, '#c9ccd8', 2.95, 1.75, -3.2), limb([2.75, 2.12, -3.18], [3.15, 2.12, -3.18], .055, .055, '#d8324a', 6)), true), limb([2.95, 1.6, -3.3], [2.8, 1.15, -3.25], .015, .015, '#d8324a', 4));
  for (let i = 0; i < 5; i++) g.add(at(P.crate('#7a5638', .7), 4.5, i % 3 * .7 + .02, -1.8 + Math.floor(i / 3) * .85, rnd()));
  // a brick vault: ribs overhead, thick piers, and the boiler's open mouth
  for (const z of [-3.1, -.6, 1.9]) { for (let i = 0; i < 13; i++) { const a = Math.PI * i / 12; g.add(box(.42, 1.16, .55, ['#8a4a3a', '#7a4034', '#96543f'][i * 5 % 3], Math.cos(a) * 4.85, 2.35 + Math.sin(a) * 2.35, z, [0, 0, Math.atan2(Math.cos(a) * 2.35, -Math.sin(a) * 4.85) - Math.PI / 2])); } for (const s of [-1, 1]) for (let j = 0; j < 5; j++) g.add(box(.62, .44, .62, ['#7a4034', '#8a4a3a', '#6e3a30'][(j + (s > 0)) % 3], s * 4.95, .24 + j * .47, z)); }
  g.add(OL(group(box(1.05, .8, .1, '#2a2030', -3.95, .72, -1.95), box(.85, .6, .1, mat('#ff7a2a', { glow: 2.2 }), -3.95, .72, -1.92), ...[-.25, 0, .25].map(x => box(.06, .62, .06, '#2a2030', -3.95 + x, .72, -1.85)), torus(.64, .05, '#d8a04a', -4.35, 1.35, -2.6, [Math.PI / 2, 0, 0], 12)), true));
  for (let i = 0; i < 16; i++) g.add(ball(rr(.1, .2), i % 3 ? '#1a1820' : '#2c2832', rr(-3.2, -2.5), rr(.05, .22), rr(-2.6, -1.8), 1, 5, 4));
  g.add(P.papers(12, -4, 4, 1.6, 3.4, ['#d9cba6', '#bcc6c0']), at(P.stool('#3f7a78'), -3.6, 0, .3), box(10.6, .2, .4, dk, 0, 4.7, -2.6)); return bake(g);
}

// ---------- small chalk drawing tools (400 x 225 units)
const big = (x, s, X, Y, scale = 1, col = CHALK, align = 'center') => text(x, s, X, Y, { f: 'big', scale, col, align });
const cap = (x, s, X, Y, col = CHALK, align = 'center') => text(x, s, X, Y, { col, align });
const frame = (x, X, Y, w, h, col = CHALK) => { rect(x, col, X, Y, w, 1); rect(x, col, X, Y + h - 1, w, 1); rect(x, col, X, Y, 1, h); rect(x, col, X + w - 1, Y, 1, h); };
const slab = (x, X, Y, w, h, col = '#273735', edge = '#5c7770') => { rect(x, col, X, Y, w, h); frame(x, X, Y, w, h, edge); };
const disc = (x, X, Y, r, col) => { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); rect(x, col, X - w, Y + j, w * 2 + 1, 1); } };
const man = (x, X, Y, col = CHALK, up = 0) => { disc(x, X, Y - 16, 4, col); rect(x, col, X - 1, Y - 12, 3, 8); rect(x, col, X - 6, Y - 10 - up, 5, 2); rect(x, col, X + 2, Y - 10 - up, 5, 2); rect(x, col, X - 4, Y - 4, 2, 5); rect(x, col, X + 3, Y - 4, 2, 5); };
const L = 151, M = 200, Rr = 249; // middles of the left card, the board and the right card
const pair = x => { slab(x, 104, 58, 94, 70); slab(x, 202, 58, 94, 70); };
const big1 = (s, room, most = 3) => Math.max(1, Math.min(most, Math.floor(room / width(s, 'big')))); // the largest whole size that fits

/** One picture for each drill. a: seconds since it appeared. Everything here must be readable in half a second. */
const PICTURE = {
  ev(x, d) { pair(x); d.bets.forEach((b, i) => { const X = i ? Rr : L; big(x, `${b.p}%`, X, 82, 2, GOLD); rect(x, '#101817', X - 40, 88, 80, 6); rect(x, GOLD, X - 40, 88, .8 * b.p, 6); cap(x, 'WINS', X - 22, 113, DIM); big(x, String(b.w), X + 16, 118, 2); }); },
  crossed(x, d) { d.quotes.forEach((q, i) => { const X = i ? Rr : L; slab(x, X - 47, 58, 94, 70); for (let k = 0; k < 8; k++) rect(x, k % 2 ? '#d8324a' : CHALK, X - 47 + k * 11.75, 54, 12, 8); cap(x, 'BUYS AT', X - 42, 82, DIM, 'left'); big(x, String(q[0]), X + 42, 85, 2, GREEN, 'right'); cap(x, 'SELLS AT', X - 42, 112, DIM, 'left'); big(x, String(q[1]), X + 42, 115, 2, RED, 'right'); }); },
  payoff(x, d, a) {
    slab(x, 104, 58, 86, 70, '#3a2f1a', '#ffb627'); cap(x, 'RIGHT TO', 147, 71, DIM); big(x, d.call ? 'BUY' : 'SELL', 147, 94, 2, d.call ? GREEN : RED); cap(x, `AT ${d.K}`, 147, 109); cap(x, d.call ? '(CALL)' : '(PUT)', 147, 122, DIM);
    slab(x, 210, 58, 86, 70); cap(x, 'PRICE NOW', 253, 73, DIM); big(x, String(d.S), 253, 104, 3, GOLD); const y = 118 + Math.round(Math.sin(a * 6)); for (let i = 0; i < 9; i++) rect(x, BLUE, 226 + i * 6, y - (i * 7 % 5), 5, 2);
  },
  term(x, d, a) { d.terms.forEach((v, i) => { const X = 108 + i * 38, y = 92 + Math.round(Math.sin(a * 7 + i) * 3), s = String(v); disc(x, X + 16, y - 6, 17, '#2f4a45'); big(x, s, X + 16, y - (s.length < 2 ? 0 : 2), big1(s, 34, 2)); }); const y = 92 + Math.round(Math.sin(a * 7 + 4) * 3); disc(x, 276, y - 6, 17, '#7a5a10'); big(x, '?', 277, y, 2, GOLD); },
  sums(x, d, a) { pair(x); d.sums.forEach((s, i) => { const X = i ? Rr : L; big(x, String(s), X, 98, 3, GOLD); const low = Math.max(1, s - 6), high = Math.min(6, s - 1), one = low + Math.floor(a * 1.6) % (high - low + 1); die(x, one, X - 20, 106); die(x, s - one, X + 5, 106); }); }, // real throws that make this total, one after another
  hidden(x, d, a) { const n = d.show.length + d.h, w = 26, X0 = M - n * w / 2 + 2; for (let i = 0; i < n; i++) { const X = X0 + i * w, v = d.show[i]; if (v) bigDie(x, v, X, 78, 22); else { const y = 78 + Math.round(Math.sin(a * 9 + i) * 1.5); rect(x, '#c0572f', X + 1, y, 20, 22); rect(x, '#e8793f', X - 1, y + 18, 24, 5); big(x, '?', X + 11, y + 15, 1); } } cap(x, `${d.h} UNDER THE CUP${d.h > 1 ? 'S' : ''}`, M, 121, DIM); },
  hedge(x, d, a) {
    const tilt = Math.round(Math.sin(a * 3) * 3), s = d.call ? 1 : -1; big(x, `${d.n} ${d.call ? 'CALLS' : 'PUTS'}`, M, 72, 1); cap(x, `DELTA ${d.call ? '' : '-'}0.${d.d / 10} EACH`, M, 85, GOLD);
    for (let i = -70; i <= 70; i++) rect(x, CHALK, M + i, 108 + Math.round(i * tilt / 60) + Math.round(i * .12 * s), 1, 3); for (let i = 0; i < 12; i++) rect(x, DIM, M - i, 111 + i, i * 2 + 1, 1);
    man(x, 252, 107 + Math.round((52 * tilt) / 60 + 6 * s), RED); cap(x, '?', 146, 104 - Math.round((54 * tilt) / 60 + 6 * s), GOLD);
  },
  fraction(x, d) { pair(x); d.fr.forEach(([p, q], i) => { const X = i ? Rr : L; big(x, String(p), X, 84, 2, GOLD); rect(x, CHALK, X - 24, 90, 48, 3); big(x, String(q), X, 114, 2); }); },
  sharpe(x, d, a) { pair(x); d.funds.forEach((f, i) => { const X = i ? Rr : L; for (let k = 0; k < 84; k++) { const y = 80 - k * f.m * .012 + Math.sin(k * .32 + a * 6) * f.s * .7; rect(x, i ? BLUE : GREEN, X - 42 + k, clamp(Math.round(y), 61, 98), 2, 2); } cap(x, 'MAKES', X - 42, 111, DIM, 'left'); big(x, String(f.m), X + 40, 112, 1, GOLD, 'right'); cap(x, 'WOBBLES', X - 42, 124, DIM, 'left'); big(x, String(f.s), X + 40, 125, 1, RED, 'right'); }); },
  linked(x, d) { [[d.A, 52, GOLD], [d.B, 83, BLUE]].forEach(([[name, set], y, col]) => { cap(x, name, 104, y + 18, col, 'left'); for (let v = 1; v < 7; v++) { const on = set.includes(v), X = 164 + v * 20 - 16; slab(x, X, y + 4, 18, 22, on ? col : '#1a2422', on ? col : '#41544f'); big(x, String(v), X + 9.5, y + 19, 1, on ? C.ink : '#6f8a82'); } }); cap(x, 'ONE DIE, ONE ROLL', M, 124, DIM); },
  hitit(x, d) { cap(x, 'YOU SAY IT IS WORTH', 196, 74, DIM, 'right'); big(x, num(d.fair), 206, 78, 2, GOLD, 'left'); slab(x, 112, 87, 84, 42, '#1c3a2c', GREEN); slab(x, 204, 87, 84, 42, '#3a201e', RED); cap(x, 'HE BUYS AT', 154, 99, DIM); cap(x, 'HE SELLS AT', 246, 99, DIM); big(x, String(d.bid), 154, 123, 2, GREEN); big(x, String(d.sells), 246, 123, 2, RED); },
  back(x, d, a) { const k = clamp(a * 2), up = d.move > 0, end = 100 + d.move, h = v => clamp(v / (up ? end : 100)) * 54; rect(x, DIM, 118, 124 - h(100), 26, h(100)); const now = h(100 + d.move * k); rect(x, up ? GREEN : RED, 158, 124 - now, 26, now); rect(x, CHALK, 104, 124, 100, 1); big(x, `${up ? '+' : '-'}${Math.abs(d.move)}%`, 252, 86, 2, up ? GREEN : RED); cap(x, 'THEN BACK TO', 252, 104, DIM); cap(x, 'THE START', 252, 116, DIM); },
  percent(x, d, a) { big(x, `${d.p}%`, 146, 100, 3 - (d.p > 99), GOLD); cap(x, 'OF', M, 96, DIM); big(x, String(d.n), 252, 100, big1(String(d.n), 88, 3)); rect(x, '#101817', 110, 112, 180, 8); rect(x, GOLD, 110, 112, 1.8 * d.p * clamp(a * 3), 8); },
  kelly(x, d, a) { big(x, `${d.p}%`, 150, 92, 3, GREEN); cap(x, 'YOU WIN', 150, 108); cap(x, 'DOUBLE OR NOTHING', 156, 122, DIM); const y = 86 + Math.round(Math.abs(Math.sin(a * 5)) * -4); disc(x, 254, y, 17, '#e88a9a'); disc(x, 271, y - 2, 7, '#e88a9a'); rect(x, '#5a2030', 273, y - 5, 2, 2); rect(x, '#b85a6a', 276, y - 2, 4, 4); rect(x, '#5a2030', 249, y - 17, 10, 2); rect(x, '#b85a6a', 243, y + 15, 5, 6); rect(x, '#b85a6a', 260, y + 15, 5, 6); },
  breakeven(x, d) { const n = d.risk + d.win, w = 184, r = Math.round(w * d.risk / n); rect(x, RED, 108, 100, r, 18); rect(x, GREEN, 108 + r, 100, w - r, 18); cap(x, 'YOU RISK', 150, 68, DIM); big(x, String(d.risk), 150, 92, 2, RED); cap(x, 'TO WIN', 250, 68, DIM); big(x, String(d.win), 250, 92, 2, GREEN); },
  heads(x, d, a) { const w = 28, X0 = M - (d.n - 1) * w / 2; for (let i = 0; i < d.n; i++) { const s = Math.abs(Math.sin(a * 5 + i)), X = X0 + i * w, r = 11; for (let j = -r; j <= r; j++) { const q = Math.round(Math.sqrt(r * r - j * j) * Math.max(.15, s)); rect(x, '#e8b72a', X - q, 78 + j, q * 2 + 1, 1); } if (s > .6) cap(x, 'H?', X + 1, 82, C.ink); } cap(x, `${2 ** d.n} WAYS TO LAND`, M, 104, DIM); big(x, d.least ? '1 HEAD OR MORE' : `EXACTLY ${d.k} HEAD${d.k > 1 ? 'S' : ''}`, M, 122, 1, GOLD); },
  skew(x, d, a) { const top = Math.max(...d.vals); d.vals.forEach((v, i) => { const h = Math.round(v / top * 40 * clamp(a * 4)), X = 112 + i * 38; rect(x, i % 2 ? BLUE : GREEN, X, 114 - h, 22, h); cap(x, String(v), X + 11, 111 - h); }); rect(x, CHALK, 106, 114, 188, 1); cap(x, 'MEAN: SHARE OUT.  MEDIAN: MIDDLE ONE', M, 127, DIM); },
  fluke(x, d) { big(x, String(d.h), 140, 92, 3, GOLD); cap(x, 'HEADS', 140, 106); cap(x, `IN ${d.n} FLIPS`, 140, 120, DIM); const f = d.h / d.n; rect(x, '#101817', 196, 78, 92, 18); rect(x, GOLD, 196, 78, Math.round(92 * f), 18); rect(x, CHALK, 242, 72, 1, 30); cap(x, 'HALF', 242, 113, DIM); },
  dearer(x, d) { pair(x); d.tickets.forEach((t, i) => { const X = i ? Rr : L; cap(x, d.call ? 'CALL: BUY AT' : 'PUT: SELL AT', X, 73, d.call ? GREEN : RED); big(x, String(t.K), X, 96, 2, GOLD); big(x, `${t.T} DAYS`, X, 118, 1); }); },
};
function bigDie(x, n, X, Y, s) { // the same faces as hud.die, at any size
  rect(x, 'rgba(10,6,20,.45)', X + 1, Y + 2, s, s); rect(x, '#fffaf0', X, Y, s, s); rect(x, '#d9ccb0', X, Y + s - 2, s, 2); const q = [s * .24, s * .5, s * .76], dot = Math.max(3, Math.round(s * .18));
  const at = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n]; for (const p of at) rect(x, C.ink, Math.round(X + q[p % 3] - dot / 2), Math.round(Y + q[p / 3 | 0] - dot / 2 - 1), dot, dot);
}
function arrow(x, X, Y, way) { rect(x, '#0c0913', X, Y, 14, 12); rect(x, '#fff7e2', X + 1, Y + 1, 12, 9); rect(x, '#b9a98a', X + 1, Y + 9, 12, 2); for (let i = 0; i < 4; i++) rect(x, C.ink, way < 0 ? X + 3 + i : X + 10 - i, Y + 5 - i, 1, i * 2 + 1); rect(x, C.ink, way < 0 ? X + 6 : X + 3, Y + 4, 5, 3); }

// ---------- the screen
export function createBasement(ctx) {
  const { save, sfx } = ctx, rand = dice('basement ' + ctx.seed), night = nightOf(), hot = [];
  const mem = () => save.data.rooms.basement || {}, keep = more => save.put({ rooms: { ...save.data.rooms, basement: { ...mem(), ...more } } });
  const scene = new THREE.Scene(), camera = cam(33, [0, 2.35, 8.4], [0, 1.62, -.4]), home = camera.position.clone();
  const bulb = group(ball(.13, mat('#ffe9b0', { glow: 3 }), 0, -1.25, 0, 1, 8, 6), cyl(.06, .08, .14, 7, '#2a2030', 0, -1.08, 0), limb([0, -1.05, 0], [0, .6, 0], .012, .012, '#17131f', 4)); bulb.position.set(0, 5.0, -.2);
  const lamp = spot('#ffdca0', 34, [0, 3.9, .1], [0, 0, .3], 1.15, true, .6), light = point('#ffdca0', 26, 0, 3.7, .4), fire = point('#ff6a1a', 22, -3.6, 1, -1), cone = beam([0, 3.7, -.2], [0, .1, -.2], .15, 2.7, '#ffd890', .13);
  const drip = ball(.045, mat('#8fd8ff', { glow: .9 }), 3.1, 4, -1.4, [.8, 1.5, .8], 5, 4), ring = torus(.2, .015, mat('#8fd8ff', { glow: .6 }), 3.1, .03, -1.4, [Math.PI / 2, 0, 0], 12); drip.castShadow = ring.castShadow = false;
  scene.add(room(), bulb, light, lamp, fire, drip, ring, cone, pool(0, .17, .1, 3, '#ffcf80', .26), new THREE.HemisphereLight('#6a7ab0', '#3a2a30', 1.15), point('#6ab0ff', 14, 4.4, 3, 2.6), specks(50, [-3, 3, .4, 3.6, -2, 2.5], ['#ffe9b0', '#c9ccd8'], .025, .5));
  const cleaner = bidwell(), hero = make(ctx.hero, { pose: 'hips' }); cleaner.root.position.set(-2.55, .14, .75); cleaner.root.rotation.y = .4; hero.root.position.set(-.5, .14, .9); hero.root.rotation.y = -.5; scene.add(cleaner.root, hero.root);
  const talk = chatter(ctx, CLEANER.voice, 34), first = !mem().visits; keep({ visits: (mem().visits || 0) + 1 });
  let state = 'home', age = 0, pick = 0, shake = 0, flash = 0, page = 0;
  const side = x => { hero.root.position.x = x; }; // he steps aside for the wide ticket
  const set = s => { state = s; age = 0; }, mop = on => { cleaner.sweeping = on; if (!on) cleaner.pose({ L: [.3, .74, .16], R: [-.55, 1.05, .34], bend: [.2, -.05, 0] }); };
  const tale = first ? null : chapter(save, 'bidwell'); // his own story, a chapter a visit
  let lesson = first || !!tale; talk.say(first ? INTRO : tale ? tale.lines : HELLO[mem().visits % HELLO.length], () => { lesson = false; if (tale) { save.put(tale.change); if (tale.note) talk.say(tale.note); } });

  // ===== THE LONG COUNT
  let d = null, n = 0, score = 0, down = [], typed = '', tries = {}, last = -1, wasBest = 0, fresh = false, coming = null;
  const tonight = () => mem().nights?.[night] || 0, played = () => mem().nights && night in mem().nights, crowd = regulars(night), faster = () => n && n % 7 === 0;
  function begin() { side(2.5); n = score = 0; down = []; tries = {}; wasBest = tonight(); fresh = !played(); mop(false); hero.pose('guard'); sfx('bell'); ctx.audio.intensity?.(.2); deal(); }
  function deal() { d = drillAt(night, n); fresh1 = !mem().met?.[d.kind]; typed = ''; last = -1; hero.pose('guard'); set('card'); sfx('paper', { vol: .6 }); if (faster()) sfx('levelup', { vol: .5 }); }
  let more = 0, fresh1 = false; // the first time you ever see a drill, its card stays up and gives the trick
  const cardTime = () => (fresh1 ? 40 : 1);
  const secs = () => limit(d) + (fresh1 ? 3 : 0); // and three seconds more
  function open() { if (fresh1) keep({ met: { ...mem().met, [d.kind]: 1 } }); set('drill'); sfx('move', { vol: .5 }); }
  function answer(v) {
    if (state !== 'drill') return; const ok = v != null && Math.abs(v - d.ans) < 1e-6; (tries[d.skill] ||= []).push(ok ? 1 : 0);
    if (ok) { score++; flash = .1; set('hit'); const passed = crowd.find(c => c.score === score - 1); coming = passed ? `YOU PASSED ${passed.name}` : score === wasBest + 1 && wasBest ? 'NEW BEST TONIGHT' : null; hero.play([['wind', .05], [n % 3 ? 'jab' : 'hook', .08], [n % 3 ? 'jab' : 'hook', .12]], 'guard'); sfx(n % 3 ? 'jab' : 'hook'); if (coming || score % 5 === 0) sfx('combo'); return; }
    const said = v == null ? 'too slow' : d.opts ? d.opts[v].toLowerCase() : num(v); down.push({ d, said }); ctx.miss?.({ skill: d.skill, q: d.q, yours: said, right: d.right, why: d.why });
    shake = .3; hero.play([['hitBig', .12], ['down', .3]], 'down'); hero.face('ko', 1.6); sfx('hurt'); set('down'); if (down.length > 2) { sfx('ko'); cleaner.face('worry', 2); } else sfx('crowdOoh', { vol: .5 });
  }
  function onward() { hero.pose('guard'); if (down.length > 2) return finish(); n++; deal(); }
  function finish() {
    const nights = Object.fromEntries(Object.entries({ ...mem().nights, [night]: Math.max(tonight(), score) }).slice(-14)); keep({ nights, best: Math.max(mem().best || 0, score), runs: (mem().runs || 0) + 1 });
    const full = Math.min(120, 25 + score * 5), paid = fresh ? full : Math.min(120, 10 + score + Math.max(0, score - wasBest) * 4); // the same drills twice are worth less
    ctx.record({ xp: paid, skill: Object.fromEntries(Object.entries(tries).map(([k, v]) => [k, v.reduce((a, b) => a + b) / v.length])), best: { 'long count': score } });
    page = 0; set('out'); sfx('bell3'); hero.pose(score > wasBest ? 'fist' : 'hips'); mop(true); ctx.audio.intensity?.(0);
    const beat = crowd.filter(c => c.score < score).length; talk.say(score > 26 ? "Hm. That's a real number." : beat > 3 ? 'You beat them all. I will need more chalk.' : beat ? `${beat} of them below you. They will say it was the light.` : 'Again. Same drills until five in the morning.');
  }

  // ===== EDGE OR WALK
  let run = 0, i = 0, o = null, v = null, node = null, shown = [], purse = PURSE, edge = 0, log = [], tw = null, wantTwist = false, twisted = null, taught = false, got = 0, level = 1;
  function startEdge() { side(3.3); run = Math.floor(rand() * 1e9); i = 0; purse = PURSE; edge = 0; log = []; level = clamp(mem().level || 1, 1, 5); taught = !!mem().edgeRuns; mop(false); sfx('bell'); offer(); if (!taught) { lesson = true; talk.say(TEACH, () => { lesson = false; }); } }
  function offer() { o = offerAt(run, i, level); typed = ''; v = tw = twisted = null; shown = []; got = 0; wantTwist = rand() < (i < 1 ? 0 : .6); node = o.root; hero.pose('fold'); cleaner.face('idle'); set('offer'); sfx('paper'); if (taught || i) talk.say(`${num(o.ask)} a go.`); }
  function act(what, price) {
    if (state !== 'offer' && state !== 'name') return; v = judgeOffer(o, what, price); log.push({ good: v.good, line: `${o.name}, asked ${num(o.ask)}, worth ${num(o.fair)}. You ${what === 'walk' ? 'walked' : what === 'take' ? 'took it' : `said ${num(price)}`}.`, why: o.why }); edge += v.edge;
    if (!v.good) ctx.miss?.({ skill: 'prob', q: `${o.rules} Fair price?`.slice(0, 118), yours: what === 'walk' ? `walked at ${num(o.ask)}` : `paid ${num(v.pay ?? price)}`, right: num(o.fair), why: o.why });
    if (!v.deal) { set('settle'); sfx(what === 'walk' ? 'door' : 'whiff'); talk.say(what === 'walk' ? (v.good ? 'Hm. Good legs.' : 'Shame. That one was cheap.') : 'No.'); return; }
    purse -= v.pay; sfx('stamp'); talk.say(what === 'name' ? 'Hm. Done.' : 'Done.'); hero.pose('hips'); go(o.root);
  }
  const midway = () => shown.length > 0 || (node.outs && node.outs.every(q => 'end' in q.next())); // a one-roll game can only change before the roll
  function go(to) {
    node = to;
    if ('end' in node) { got = node.end; purse += got; set('settle'); sfx(got > (v.pay || 0) ? 'crowdUp' : 'whiff', { vol: .7 }); hero.pose(got > v.pay ? 'cheer' : 'shrug'); return; }
    if (wantTwist && midway()) { tw = twist(node, rand); if (tw) { wantTwist = false; set('twist'); sfx('bell'); cleaner.face('sly', 2); talk.say(tw.say); return; } }
    set(node.outs ? 'roll' : 'choose'); if (node.opts) sfx('select');
  }
  function land() { const q = chance(node, rand()); shown.push(q.show); shake = .05; sfx(q.show.die ? 'dice' : q.show.coin ? 'coin' : 'paper'); go(q.next()); }
  function twistAnswer(yes) {
    if (state !== 'twist') return; const good = yes === (tw.yes > tw.no); twisted = { good, yes, why: tw.why }; log.push({ good, line: `${tw.say} You said ${yes ? 'yes' : 'no'}.`, why: tw.why }); edge += yes ? tw.yes - tw.no : 0;
    if (!good) ctx.miss?.({ skill: ['net', 'lid'].includes(tw.kind) ? 'options' : 'market', q: `${o.name}, halfway, worth ${num(tw.no)}. "${tw.say}"`.slice(0, 118), yours: yes ? 'yes' : 'no', right: yes ? 'No' : 'Yes', why: tw.why });
    sfx(yes ? 'stamp' : 'back'); if (yes) { purse += tw.cash; go(tw.node); } else set(node.outs ? 'roll' : 'choose');
  }
  function choose(k) {
    if (state !== 'choose' || !node.opts[k]) return; const w = weigh(node), good = w.best - w.v[k] < 1e-9, said = node.opts[k].label.toLowerCase(), right = node.opts[w.i].label.toLowerCase(), line = `Worth ${num(w.v[0])} to ${node.opts[0].label.toLowerCase()}, ${num(w.v[1])} to ${node.opts[1].label.toLowerCase()}.`;
    log.push({ good, line: `${o.name}: you chose to ${said}.`, why: line }); edge -= w.best - w.v[k]; if (!good) ctx.miss?.({ skill: 'prob', q: `${o.name}: ${node.opts.map(q => q.label.toLowerCase()).join(' or ')}?`, yours: said, right, why: `${line} ${o.why}`.slice(0, 160) });
    sfx('confirm'); go(node.opts[k].next());
  }
  function nextOffer() { if (++i < RUN) return offer(); const good = log.filter(l => l.good).length / log.length; ctx.record({ xp: Math.round(20 + 90 * good), skill: { prob: good, bets: good, market: good }, best: { 'edge or walk': Math.round(edge * 10) / 10 } }); keep({ edgeRuns: (mem().edgeRuns || 0) + 1, level: clamp(level + (good >= .8 ? 1 : good < .55 ? -1 : 0), 1, 5), edgeBest: Math.max(mem().edgeBest ?? -99, edge) }); page = 0; set('tally'); sfx('bell3'); mop(true); hero.pose(good >= .8 ? 'fist' : 'hips'); talk.say(good >= .9 ? 'You can lock up tonight.' : good >= .7 ? 'Good. You walked when it mattered.' : "Price first. Then the fun. You did it backwards."); }

  // ===== keys
  const START = [begin, startEdge].map(f => () => { lesson = false; talk.say([]); f(); }), typing = () => state === 'name' || (state === 'drill' && d.pad === 'num');
  function submit() { if (!typed || !Number.isFinite(+typed)) { sfx('whiff'); shake = .06; return; } if (state === 'name') { if (+typed <= 0) { sfx('whiff'); return; } act('name', +typed); } else answer(+typed); }
  const bad = list => list.filter(l => !l.good), lastPage = () => Math.max(0, Math.ceil(bad(log).length / 2) - 1);
  const scr = {
    scene, camera, bg: '#0b0a12', grade: { exposure: 1.02, vignette: .5, sat: 1.05, bloom: .9 }, hot,
    confirm() {
      if (talk.busy && lesson) { talk.next(); return; } // a lesson waits for you, small talk does not
      if (state === 'home') return START[pick](); if (state === 'card') { if (age > .15) open(); return; } if (state === 'drill') { if (typing()) submit(); return; }
      if (state === 'down') { if (age > .35) onward(); return; } if (state === 'out') { if (age > .4) begin(); return; }
      if (state === 'offer') return act('take'); if (state === 'name') return submit(); if (state === 'settle') { if (age > .3) nextOffer(); return; }
      if (state === 'tally') { if (page < lastPage()) { page++; sfx('paper'); } else START[1](); }
    },
    press(c, again) {
      const dgt = c.match(/^(?:Digit|Numpad)(\d)$/)?.[1], left = c === 'ArrowLeft' || c === 'KeyA', right = c === 'ArrowRight' || c === 'KeyD', k = dgt ? +dgt - 1 : left ? 0 : right ? 1 : -1;
      if (c === 'Backspace' && typing()) { typed = typed.slice(0, -1); return true; } if (again) return false;
      if (typing()) { const ch = dgt ?? (['Period', 'NumpadDecimal', 'Comma'].includes(c) && !typed.includes('.') ? '.' : ''); if (!ch || typed.length > 4) return !!ch; typed += ch; sfx('tick', { vol: .6 }); if (state === 'drill' && +typed === d.ans) answer(+typed); return true; }
      if (state === 'home') { if (dgt === '1' || dgt === '2') { pick = +dgt - 1; START[pick](); return true; } if (/Arrow|Key[WASD]/.test(c)) { pick = 1 - pick; sfx('move'); return true; } }
      if (state === 'drill' && k >= 0 && k < d.opts.length && !(d.pad === 'three' && !dgt)) { answer(k); return true; }
      if (state === 'offer') { if (c === 'KeyW' || dgt === '2') { act('walk'); return true; } if (c === 'KeyN' || dgt === '3') { typed = ''; set('name'); sfx('move'); return true; } if (dgt === '1') { act('take'); return true; } }
      if (state === 'twist' && k >= 0 && k < 2) { twistAnswer(!k); return true; } if (state === 'choose' && k >= 0 && k < 2) { choose(k); return true; }
      if (state === 'out' && c === 'KeyM') { page = more; sfx('paper'); return true; } if (state === 'out' && c === 'KeyB') { goHome(); return true; } if (state === 'tally' && c === 'KeyB') { goHome(); return true; } return false;
    },
    back() { if (state === 'name') { set('offer'); return true; } if (state === 'out' || state === 'tally') { goHome(); return true; } return false; }, leave() { ctx.audio.intensity?.(0); },
    update(dt, t, beat) {
      age += dt; talk.update(dt); cleaner.talking = talk.typing; cleaner.nodBeat = .8; const b = (beat?.beat || 0) + (beat?.phase || 0); cleaner.update(dt, t, b); hero.update(dt, t, b);
      const sw = Math.sin(t * 1.1) * .13 + (shake > 0 ? Math.sin(t * 30) * .03 : 0); bulb.rotation.z = sw; light.position.x = Math.sin(sw) * 9; { const k = t * .55 % 1.6; drip.position.y = 4.2 - Math.min(1, k) ** 2 * 4.2; drip.visible = k < 1; ring.visible = k > 1; ring.scale.setScalar(.4 + (k - 1) * 3); } fire.intensity = 22 + Math.sin(t * 9) * 3 + Math.sin(t * 23) * 2; cone.rotation.z = sw * .8; lamp.children[0].position.x = Math.sin(sw) * 6; lamp.children[0].intensity = light.intensity * 1.3; light.intensity = 26 * (Math.sin(t * 13.7) + Math.sin(t * 31) > 1.85 ? .72 : 1); cone.material.opacity = .13 * light.intensity / 26;
      shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt * .6); scr.grade.flash = flash; camera.position.set(home.x + (shake ? rr(-.4, .4) * shake : 0), home.y + (shake ? rr(-.4, .4) * shake : 0), home.z); if (!dt) return;
      if (state === 'card' && age > cardTime()) open(); if (state === 'hit' && age > (coming ? .8 : .42)) { n++; deal(); } if (state === 'down' && age > 6) onward();
      if (state === 'drill') { const T = secs(), s = Math.floor(age); if (age > T - 2.01 && s !== last) { last = s; sfx('tick'); } ctx.audio.intensity?.(clamp(.2 + n / 30 + age / T * .3)); if (age > T) answer(null); }
      if (state === 'roll' && age > .75) land();
    },
    draw(x, t) { hot.length = 0; tape(x, 'THE BASEMENT', 7, 7, { col: CLEANER.col }); DRAW[state](x, t); if (!['card', 'drill', 'hit', 'down'].includes(state)) speech(x); },
    // for tests
    get peek() { return { state, d, n, score, down: down.length, o, node, tw, purse, edge, log, i, typed, age, talk: talk.busy, limit: d && limit(d) }; }, _set: q => { if (q.n != null) n = q.n - 1; if (q.d) { d = q.d; fresh1 = !!q.first; typed = ''; set(q.state || 'drill'); } },
  };
  function goHome() { side(-.5); mop(true); hero.pose('hips'); set('home'); sfx('back'); }
  function speech(x) { if (talk.busy) { talk.draw(x, 8, state === 'home' ? 26 : 24, 62, 92, state === 'home' ? 150 : 92); tapeName(x); } }
  const tapeName = x => { tape(x, CLEANER.name, 12, 190, { col: CLEANER.col }); };

  // ===== drawing
  const board = (x, X = 96, Y = 24, w = 208, h = 154) => { rect(x, 'rgba(6,5,12,.5)', X + 2, Y + 3, w, h); rect(x, '#6a4a2c', X, Y, w, h); rect(x, '#8f6a40', X, Y, w, 1); rect(x, SLATE, X + 3, Y + 3, w - 6, h - 6); for (let k = 0; k < 7; k++) rect(x, 'rgba(238,243,234,.035)', X + 8 + k * 27, Y + 8 + k * 17 % 60, 46, 9); };
  const lines = (x, s, X, Y, max, col = CHALK, align = 'left', f = 'txt') => { const r = wrap(s, max, f); r.forEach((l, q) => text(x, l, X, Y + q * 11, { f, col, align })); return r.length * 11; };
  function status(x) { // score, the next name to beat, and three lamps for the knockdowns
    const next = [...crowd].reverse().find(c => c.score >= score); dark(x, 5, 24, 84, 50, '#5c7770'); big(x, String(score), 47, 49, 2, GOLD); cap(x, next ? `${next.name}: ${next.score}` : 'NOBODY LEFT', 47, 66, DIM);
    for (let k = 0; k < 3; k++) { const on = k < 3 - down.length; disc(x, 330 + k * 22, 34, 8, '#120f1a'); disc(x, 330 + k * 22, 34, 6, on ? GOLD : '#4a2a2c'); if (!on) cap(x, 'X', 331 + k * 22, 38, RED); }
  }
  function buttons(x, mark) {
    if (d.pad === 'num') { TOUCH.chip('0-9'); TOUCH.chip('ENTER', 'SAY IT'); } else d.opts.forEach((s, k) => TOUCH.chip(d.pad === 'three' ? String(k + 1) : k ? 'RIGHT' : 'LEFT', s));
    if (d.pad === 'num') { dark(x, 156, 138, 88, 28, GOLD, 1); big(x, typed || '?', 200, 160, 2, typed ? CHALK : '#6f8a82'); if (state === 'drill') { if (!TOUCH.on) key(x, 'ENTER', 252, 146); cap(x, 'TYPE IT', 128, 155, DIM); } return; }
    const three = d.pad === 'three', w = three ? 62 : 94, step = three ? 65 : 98, X0 = 104; d.opts.forEach((s, k) => { const X = X0 + k * step, on = mark === k; slab(x, X, 134, w, three ? 38 : 34, on ? '#1f7a4c' : '#30433f', on ? GREEN : '#8fb0a6'); if (three) { key(x, String(k + 1), X + w / 2 - 6, 138); cap(x, s, X + w / 2, 164); } else { arrow(x, X + (k ? w - 18 : 4), 145, k ? 1 : -1); cap(x, s, X + w / 2 + (k ? -7 : 7), 155); } hot.push({ x: X, y: 134, w, h: 38, act: () => answer(k) }); });
  }
  const DRAW = {
    home(x) {
      const X = 206; board(x, X, 24, 187, 126); cap(x, 'THE LONG COUNT, TONIGHT', X + 93, 39, GOLD); const mine = tonight(), rows = [...crowd, { name: 'YOU', score: mine, me: 1 }].sort((a, b) => b.score - a.score || (a.me ? 1 : -1));
      cap(x, 'MR. BIDWELL', X + 12, 53, DIM, 'left'); rect(x, 'rgba(238,243,234,.3)', X + 146, 45, 26, 8); // he always rubs his out
      rows.forEach((r, q) => { const y = 66 + q * 13; if (r.me) rect(x, 'rgba(255,212,90,.18)', X + 7, y - 9, 173, 12); cap(x, r.name, X + 12, y, r.me ? GOLD : CHALK, 'left'); cap(x, r.me && !played() ? '-' : String(r.score), X + 172, y, r.me ? GOLD : CHALK, 'right'); });
      cap(x, `YOUR BEST EVER: ${mem().best || 0}`, X + 93, 141, DIM); if (lesson) return hint(x); TOUCH.chip('UP DOWN', 'CHOOSE'); TOUCH.chip('ENTER', 'GO');
      [['1', 'THE LONG COUNT', '3 KNOCKDOWNS. NEW EVERY NIGHT'], ['2', 'EDGE OR WALK', 'TEN ODD GAMES. RIGHT PRICE?']].forEach(([k, name, sub], q) => { const Y = 156 + q * 27, on = pick === q; dark(x, X, Y, 187, 25, on ? GOLD : '#4b4362'); key(x, k, X + 5, Y + 6); cap(x, name, X + 22, Y + 11, on ? GOLD : '#fff', 'left'); text(x, sub, X + 22, Y + 21, { col: '#d9cfee' }); hot.push({ x: X, y: Y, w: 187, h: 25, act: () => { pick = q; START[q](); } }); });
    },
    card(x) {
      status(x); board(x); if (faster()) tape(x, 'FASTER NOW', 200, 30, { align: 'center', col: '#ff8a5a' }); const k = clamp(age / .12), ask = wrap(d.ask, 180, 'big'); ask.forEach((l, q) => big(x, l, M, 78 + q * 14 - (1 - k) * 12, 1, GOLD));
      const y = 86 + ask.length * 14; if (!fresh1) return void lines(x, d.gag, M, y + 6, 180, DIM, 'center'); const h = lines(x, d.how, M, y, 184, CHALK, 'center'); if (y + h < 156) lines(x, d.gag, M, y + h + 4, 184, DIM, 'center'); cap(x, 'NEW ONE. TAKE A LOOK.', M, 50, BLUE); chip(x, hot, 'ENTER', 'READY', 160, 182, open);
    },
    drill(x) { status(x); board(x); cap(x, d.ask, M, 49, GOLD); PICTURE[d.kind](x, d, age); buttons(x); const k = 1 - age / secs(), w = Math.round(200 * clamp(k)); rect(x, '#0d1413', 100, 28, 200, 6); rect(x, k > .5 ? GREEN : k > .25 ? GOLD : RED, 100, 28, w, 6); if (d.pad === 'num') hot.push({ x: 250, y: 142, w: 44, h: 20, act: submit }); },
    hit(x) { status(x); board(x); cap(x, d.ask, M, 49, GOLD); PICTURE[d.kind](x, d, 9); buttons(x, d.ans); const up = clamp(age * 5) * 8; if (coming) tape(x, coming, M, 98 - up, { align: 'center', col: '#ffb627' }); else text(x, '+1', M, 100 - up, { f: 'big', scale: 3, align: 'center', col: GREEN, out: '#0c0913' }); },
    down(x) { status(x); board(x); text(x, down.length > 2 ? 'OUT!' : 'DOWN!', M, 62, { f: 'big', scale: 3, align: 'center', col: RED, out: '#0c0913' }); const l = down.at(-1); cap(x, `${l.said === 'too slow' ? 'TOO SLOW' : `YOU SAID ${l.said}`}. THE ANSWER:`, M, 79, DIM); const r = wrap(d.right, 184, 'big'); r.forEach((s, q) => big(x, s, M, 96 + q * 12, 1, GREEN)); lines(x, d.why, M, 98 + r.length * 12, 188, CHALK, 'center'); chip(x, hot, 'ENTER', down.length > 2 ? 'STAY DOWN' : 'GET UP', 162, 182, () => scr.confirm()); },
    out(x) {
      board(x, 118, 18, 276, 178); big(x, `${score} STANDING`, 256, 40, 1, GOLD); cap(x, score > wasBest ? 'YOUR BEST TONIGHT' : `BEST TONIGHT ${tonight()}   EVER ${mem().best}`, 256, 54, score > wasBest ? GREEN : DIM); cap(x, 'WHAT FLOORED YOU', 256, 67, RED);
      let y = 79, k = page; for (; k < down.length; k++) { const { d: q, said } = down[k], all = 11 * (wrap(q.q, 260).length + wrap(`You said ${said}. Answer: ${q.right}. ${q.why}`, 260).length); if (k > page && y + all > 202) break; const h = lines(x, q.q, 126, y, 260, GOLD); const rest = `${said === 'too slow' ? 'Too slow. ' : `You said ${said}. `}Answer: ${q.right}. ${q.why}`; y += h + lines(x, rest, 126, y + h, 260) + 3; }
      chip(x, hot, 'ENTER', 'AGAIN', 134, 202, () => { if (state === 'out') begin(); }); chip(x, hot, 'B', 'THE BOARD', 212, 202, goHome); more = k < down.length ? k : 0; if (more || page) chip(x, hot, 'M', 'MORE', 308, 202, () => scr.press('KeyM'));
    },
    offer(x) { sheet(x); if (lesson) return hint(x); chip(x, hot, 'ENTER', `PAY ${num(o.ask)}`, 118, 200, () => act('take')); chip(x, hot, 'W', 'WALK', 208, 200, () => act('walk')); chip(x, hot, 'N', 'NAME A PRICE', 268, 200, () => scr.press('KeyN')); },
    name(x) { sheet(x); dark(x, 187, 140, 100, 26, GOLD, 1); big(x, typed || '?', 237, 160, 2, typed ? CHALK : '#6f8a82'); cap(x, 'ONE TRY. HE SAYS YES OR NO.', 237, 180, C.ink); TOUCH.chip('0-9'); chip(x, hot, 'ENTER', 'SAY IT', 170, 200, submit); chip(x, hot, 'Q', 'BACK', 252, 200, () => scr.back()); },
    roll(x) { sheet(x); },
    choose(x) { sheet(x); two(x, node.opts.map(q => q.label), choose); },
    twist(x) { sheet(x); ticket(x, 134, 132, 206, 58, { head: 'NEW RULE', headCol: '#c0572f' }); lines(x, tw.say.replace('New rule. ', ''), 142, 158, 190, C.ink); two(x, ['YES', 'NO'], k => twistAnswer(!k)); },
    settle(x) {
      sheet(x); const y = 136; if (v.deal) { cap(x, `PAID OUT ${num(got)}`, 142, y + 4, C.ink, 'left'); }
      cap(x, `WORTH ${num(o.fair)}`, 237, y + 4, C.green); cap(x, v.good ? 'GOOD CALL' : v.deal ? 'TOO DEAR' : 'IT WAS CHEAP', 332, y + 4, v.good ? C.green : C.red, 'right'); lines(x, twisted && !twisted.good ? twisted.why : o.why, 142, y + 15, 190, C.ink); chip(x, hot, 'ENTER', i + 1 < RUN ? 'NEXT GAME' : 'ADD IT UP', 193, 200, () => scr.confirm());
    },
    tally(x) {
      const wrong = bad(log), good = log.length - wrong.length; board(x, 118, 18, 276, 178); big(x, `${good} OF ${log.length} GOOD CALLS`, 256, 38, 1, GOLD); cap(x, `EDGE ${edge >= 0 ? '+' : ''}${num(edge, 1)}`, 128, 53, edge >= 0 ? GREEN : RED, 'left'); const luck = purse - PURSE - edge; cap(x, `LUCK ${luck >= 0 ? '+' : ''}${num(luck, 1)}`, 256, 53, DIM); cap(x, `PURSE ${num(purse, 1)}`, 384, 53, CHALK, 'right');
      let y = 68; if (!wrong.length) lines(x, 'Nothing wrong. Edge is what you earn on average. Luck is the rest, and it fades the more you play.', 126, y, 260);
      for (const l of wrong.slice(page * 2, page * 2 + 2)) { y += lines(x, l.line, 126, y, 260, GOLD); y += lines(x, l.why, 126, y, 260) + 5; }
      chip(x, hot, 'ENTER', page < lastPage() ? 'MORE' : 'AGAIN', 166, 202, () => scr.confirm()); chip(x, hot, 'B', 'THE BOARD', 252, 202, goHome);
    },
  };
  const hint = x => { chip(x, hot, 'ENTER', 'GO ON', 8, 204, () => talk.next()); };
  const two = (x, labels, f) => { if (TOUCH.on) return void labels.forEach((s, k) => TOUCH.chip(k ? 'RIGHT' : 'LEFT', s)); const w = labels.map(s => width(s) + 30), X = 237 - (w[0] + w[1] + 8) / 2; labels.forEach((s, k) => { const Y = 200, a = X + (k ? w[0] + 8 : 0); dark(x, a, Y, w[k], 18); arrow(x, a + 4, Y + 3, k ? 1 : -1); cap(x, s, a + 22, Y + 12, '#fff', 'left'); hot.push({ x: a, y: Y, w: w[k], h: 18, act: () => f(k) }); }); };
  /** The order ticket for the game on offer: its rules, what has come up so far, and the price. */
  function sheet(x) {
    ticket(x, 134, 24, 206, 166, { head: `${i + 1} OF ${RUN}  ${o.name}`, headCol: '#2c5a5a' }); lines(x, o.rules, 142, 51, 190, C.ink); dark(x, 5, 158, 100, 26, '#5c7770'); cap(x, 'PURSE', 11, 174, DIM, 'left'); big(x, num(purse, 1), 100, 176, 1, purse < 0 ? RED : GOLD, 'right');
    const list = shown.slice(-6), rolling = state === 'roll', X0 = 237 - (list.length + (rolling ? 1 : 0)) * 14.5; list.forEach((s, k) => token(x, s, X0 + k * 29, 95)); if (rolling) token(x, node.outs[Math.floor(age * 14) % node.outs.length].show, X0 + list.length * 29, 95 - Math.round(Math.abs(Math.sin(age * 9)) * 8));
    if (!v) { cap(x, 'HIS PRICE', 237, 98, '#6a5230'); if (state === 'offer') big(x, num(o.ask), 237, 130, 3, C.red); else big(x, num(o.ask), 237, 120, 2, C.red); }
    if (state === 'offer') { const from = (o.root.outs ? o.root : o.root.opts[1].next()).outs, q = Math.floor(age * 1.6); token(x, from[q * 5 % from.length].show, 146, 104); token(x, from[(q * 7 + 1) % from.length].show, 304, 104); } // what it is played with
    if (v?.deal && ['roll', 'choose'].includes(state)) cap(x, `YOU PAID ${num(v.pay)}`, 237, 180, '#6a5230');
  }
  function token(x, s, X, Y) {
    if (s.die) return bigDie(x, s.die, X, Y, 25);
    if (s.coin) { disc(x, X + 13, Y + 13, 12, '#8f5a14'); disc(x, X + 13, Y + 12, 11, s.coin === 'H' ? '#ffcf4a' : '#c9ccd8'); return void big(x, s.coin, X + 13.5, Y + 17, 1, C.ink); }
    if (s.cup != null) { rect(x, '#c0572f', X + 2, Y, 21, 16); rect(x, '#e8793f', X, Y + 13, 25, 4); return void big(x, String(s.cup), X + 13, Y + 30, 1, C.ink); }
    const red = s.card === 'RED', plain = typeof s.card === 'string'; rect(x, 'rgba(10,6,20,.4)', X + 3, Y + 1, 21, 29); rect(x, plain ? (red ? '#d8324a' : '#2a2030') : '#fffaf0', X + 2, Y - 1, 21, 29); frame(x, X + 2, Y - 1, 21, 29, '#8c7a58'); if (plain) disc(x, X + 12, Y + 13, 5, '#fffaf0'); else big(x, String(s.card), X + 13, Y + 18, 1, C.ink);
  }
  return scr;
}
