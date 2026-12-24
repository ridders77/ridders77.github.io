// The main hall: the walkable room that every other room opens off. What is where lives in the two tables below.
import { vegaStand } from './crash.js';
import {
  THREE, T, V, mat, box, plane, cyl, ball, put, group, at, spot, point, beam, pool, specks, cam, tex, fitted, OL, limb, rr, rnd, reseed, bake, fuse, detail, fx,
    lerp, clamp, project, pick, torus,
} from './kit.js';
import { text, width, rect } from './hud.js';
import { cat } from './title.js';
import { summon } from './cast.js';
import * as P from './props.js';
import { filmOf } from './goals.js';
import { RIVAL_CARDS } from './rivals.js';
import { prop, SPOTS } from './vending.js';
import { makeWhale } from './whale.js';
import { createTreats, noticed } from './treats.js';

/**
 * Things you walk up to. E opens `screen` (a key of SCREENS in screens.js) with `args`, once the screen exists and the needs are met.
 *   needRank: the job you must hold, 1 intern to 7 partner.   needs(save): or any other test. Return null if met, else a short reason.
 *   x, z, r: where you stand and how close.   sign: [x, y, z] of the lit sign.   door: [x, z, turn] builds a door that is boarded up until then.
 */
export const PLACES = [
  { id: 'cards', label: 'CARD TABLES', short: 'CARDS', screen: 'cards', needRank: 2,
    x: -6.4, z: 3.3, r: 1.1, sign: [-7.35, .95, 3.8], post: true, col: '#6dffb0' },
  { id: 'weights', label: 'WEIGHTS ROOM', short: 'WEIGHTS', screen: 'weights', needRank: 1,
    x: 7.4, z: -3.8, r: 1.1, sign: [7, 1.95, -4.75], col: '#ff8a5a' },
  { id: 'options', label: 'OPTIONS RACK', short: 'OPTIONS', screen: 'options', needRank: 2,
    x: 8.9, z: 1.6, r: 1.1, sign: [8, 2.95, 1.6], door: [9.12, 1.6, -Math.PI / 2], col: '#ff8ae0' },
  { id: 'roof', label: 'FIRE ESCAPE', short: 'ROOF', screen: 'roof', needRank: 2,
    x: 8.8, z: -2.8, r: 1.1, sign: [8.3, 2.95, -2.8], door: [9.12, -2.8, -Math.PI / 2], col: '#8fe8ff' },
  { id: 'lab', label: 'RESEARCH LAB', short: 'LAB', screen: 'lab', needRank: 3,
    x: -8.9, z: -1.5, r: 1.1, sign: [-8.5, 2.95, -1.6], door: [-9.12, -1.6, Math.PI / 2], col: '#8bd4ff' },
  { id: 'office', label: 'THE OFFICE', short: 'OFFICE', screen: 'office', needRank: 4,
    x: -8.9, z: .8, r: 1.1, sign: [-8.2, 2.95, .7], door: [-9.12, .7, Math.PI / 2], col: '#ffcf4a' },
  { id: 'arcade', label: 'ARCADE', short: 'ARCADE', screen: 'arcade', needRank: 1,
    x: -5.2, z: -2.2, r: 1.0, col: '#ff5ad0' },
  { id: 'vending', label: 'VENDING MACHINE', short: 'SNACKS', screen: 'vending', needRank: 1,
    x: 2.35, z: -4.6, r: 1.0, col: '#5affd0' },
  { id: 'film', label: 'FILM ROOM', short: 'FILM', screen: 'film', needRank: 1, needs: d => (filmOf(d).length ? null : 'Nothing on film yet. It plays back your mistakes.'),
    x: 8.8, z: 4.75, r: 1.0, sign: [8.2, 2.95, 4.7], door: [9.12, 4.7, -Math.PI / 2], col: '#ffe06a' },
  { id: 'floor', label: 'THE TRADING FLOOR', short: 'FLOOR', screen: 'floor', needRank: 3, // it was behind the boards all along
    x: 4.35, z: -4.95, r: 1.0, sign: [4.5, 2.6, -5.6], door: [4.35, -5.9, 0], col: '#9fd8ff' },
  { id: 'basement', label: 'DEAD PHONE', screen: 'basement', needRank: 1, secret: true, // a wall phone with no wire. After two wins it rings
    needs: d => (Object.values(d.wins).reduce((a, b) => a + b, 0) >= 2 ? null : 'A phone. No wire, no dial tone. Dead since 1998.'),
    x: -8.7, z: 2.35, r: .95, col: '#ff6a5a' },
  { id: 'crash', label: "NANA VEGA'S JACKET", short: '1987', screen: 'crash', needRank: 1, needs: d => (d.met.vega ? null : 'A very loud jacket. Say hello to Nana Vega first.'),
    x: 3.4, z: 4.35, r: .9, sign: [3.4, 2.5, 3.5], col: '#ff8ac0' },
  { id: 'desk', label: 'YOUR DESK', short: 'DESK', screen: 'desk', needRank: 1,
    x: -4.6, z: 4.35, r: .95, sign: [-4.6, 1.2, 5.0], col: '#ffb627' },
];
/**
 * People who open a screen when you have talked to them (first the chat, then ENTER). role: who in the hall.
 *   args: an object, or a function of the save.   needs(save): null when ready, or the key of the HALL lines to say instead.
 *   lines(save): the key of the HALL lines for the chat before it, one line picked in turn if it ends in '*'.   ask: the words on the ENTER chip.
 */
/** What Vega offers at the end of a chat, once you have been in the ring: see talkToVega in main.js. */
export const CORNER = { screen: 'corner', ask: "VEGA'S CORNER" }, COACH = { screen: 'corner', args: { coach: 1 }, ask: "TONIGHT'S FIVE" };
const NAMED = { jack: 'Jack', nano: 'Nano', moe: 'Moe', whale: 'The Whale' };
const SPAR = { jack: 'ringA', nano: 'ringB' }; // these two are in the ring: talk to them from the ropes
export const NPCS = [
  {
    role: 'lenny', screen: 'fight', ask: 'IN THE RING',
    args: d => ({ rival: 'lenny', demo: !d.wins.lenny }),
    needs: d => (d.met.vega ? null : 'lennyWait'),
    lines: d => (d.wins.lenny ? noticed('lenny', d) || 'lennyRematch*' : d.losses.lenny ? 'lennyAgain*' : 'lennyFirst'),
  },
  ...RIVAL_CARDS.map(c => ({ role: SPAR[c.key] || c.key, key: c.key, screen: 'fight', ask: 'IN THE RING', args: { rival: c.key },
    needs: d => (d.wins.lenny ? c.needs(d) && [...c.ask.slice(0, 1), c.needs(d)] : [`Beat Lenny first. ${NAMED[c.key]} doesn't do warm-ups.`]),
    lines: d => ((d.wins[c.key] || d.losses[c.key]) && noticed(c.key, d)) || (d.wins[c.key] ? c.win : d.losses[c.key] ? c.lose : c.ask) })),
  { role: 'lemma', screen: 'jaw', ask: 'GLASS JAW',
    needs: d => (d.wins.lenny ? null : ["Hello! I box with sums. Please beat Lenny first. It's only polite."]),
    lines: d => noticed('lemma', d) || (d.rooms?.jaw?.beaten?.lemma ? ['You beat me. I told my mum. Again, please?'] : ['I box with sums. I have never lost. Would you like a go? Please say yes.']) },
  { role: 'cass', screen: 'detective', ask: 'INTERVIEW ROOM',
    needs: d => (d.rank >= 2 ? null : ["It's all coming down. Come back when you're an analyst. If we're still here."]),
    lines: d => noticed('cass', d) || (!d.rooms?.detective?.goes ? ['People keep showing me a line that only goes up. I have never felt so unwell.', 'I have a room, a lamp and four suspects. Come and find what is wrong with them.']
      : (d.rooms.detective.best || 0) >= 4 ? ['You got all four. I told people. They did not believe me. They never do.', 'Four more are waiting outside. One of them is wearing sunglasses. Indoors.']
        : ['Four new brilliant lines tonight. Statistically, that is a cry for help.', 'The lamp is on. Bring the part of you that reads the small print.']) },
  // the people who run the rooms take you there themselves
  ...[['biglot', 'weights'], ['river', 'cards'], ['max', 'options'], ['polly', 'lab'], ['dot', 'arcade'], ['gary', 'roof']].map(([role, place]) => (
    { role, place, lines: d => noticed(role, d), screen: PLACES.find(p => p.id === place).screen, ask: PLACES.find(p => p.id === place).label })),
];

/** Where each sign hangs. draw() keeps them inside the picture and off each other. */
const SIGN_AT = { crash: [3.4, 2.45, 3.5],
  cards: [-6.7, .95, 3.15], weights: [6.6, 2.75, -5.6], options: [8.7, 2.9, 1.6], roof: [8.9, 2.9, -2.8], lab: [-8.9, 2.9, -1.6], office: [-8.9, 2.9, .7], arcade: [-5.2, 2.5, -3.2],
  vending: [2.35, 1.5, -5.5], film: [8.8, 2.9, 4.7], floor: [4.35, 3.0, -5.9], desk: [-4.6, 1.35, 5.15],
};
const RING = { x: 0, z: -1.2, r: 3.72 }, EDGE = { x0: -8.85, x1: 8.85, z0: -5.4, z1: 5.6 };
// what you bump into: [x, z, radius] and [left, back, right, front]
const ROUND = [
  [RING.x, RING.z, RING.r], [-6.4, 2.2, 1.2], [-6.4, .75, .4], [-7.95, 2.7, .32], [-5.5, 3.7, .32], [7.1, 3.6, .45], [5.95, 3.7, .45], [6.4, -2.4,
    .7],
  [2.3, 3.7, .4], [-3.5, 3.0, .4], [4.35, 1.75, .45], [7.4, 1.0, .4], [-8.3, -2.6, .5], [4.9, 5.2, .3], [8.3, 3.6, .4], [-7.35, 3.8, .2],
];
const SQUARE = [
  [-8.6, -6, -6.2, -3.8], [-5.5, -6, -2.3, -3.95], [5.7, -6, 8.4, -4.2], [7.7, -1.6, 8.8, .4], [-9.3, 4.1, -7.6, 6.8],
  [-5.65, -3.6, -4.75, -2.8], [1.75, -6, 2.95, -5.1], [2.95, -6, 3.7, -4.95], [-5.1, 4.8, -4.1, 5.3],
];
const freeOf = (squares, x, z) => !squares.some(([a, b, c, d]) => x > a - .25 && x < c + .25 && z > b - .25 && z < d + .25);
const turnTo = angle => Math.atan2(Math.sin(angle), Math.cos(angle)); // the short way round

// ---------- the room ----------
const crisp = (t, glow) => { t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return fitted(t, glow); };
const BACK = -8.8, DECK = 2.5; // the upper back wall, and the height of the iron gallery in front of it
/** One big painted floor, 24 x 20 metres at 32 dots a metre: boards, and a patch of colour for each part of the gym. */
function floorTex(rank) {
  const S = 32, X = x => (x + 12) * S, Z = z => (z + 8) * S;
  return crisp(tex(24 * S, 20 * S, (c, w, h) => {
    const r = (col, x0, z0, x1, z1) => { c.fillStyle = col; c.fillRect(X(x0) | 0, Z(z0) | 0, (x1 - x0) * S | 0, (z1 - z0) * S | 0); };
    const poly = (col, x, z, R, n = 8, turn = Math.PI / 8, sy = 1) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n; i++) { const a = turn + i * Math.PI * 2 / n; c.lineTo(X(x + Math.cos(a) * R) | 0, Z(z + Math.sin(a) * R * sy) | 0); } c.fill(); };
    const wood = rank > 6 ? ['#74503c', '#805a42', '#6b4a38'] : rank > 3 ? ['#664638', '#714e3e', '#5c4034'] : ['#554038', '#5f483e', '#4b3832'];
    for (let j = 0; j < h; j += 14) {
      let x = -((j * 37) % 90);
      while (x < w) { const n = 70 + rnd() * 90 | 0; c.fillStyle = pick(wood); c.fillRect(x, j, n, 14); c.fillStyle = 'rgba(255,220,180,.07)'; c.fillRect(x, j + 1, n, 1);
        c.fillStyle = 'rgba(20,8,20,.16)'; for (let k = 0; k < 3; k++) c.fillRect(x + rnd() * n | 0, j + 3 + rnd() * 9 | 0, 8 + rnd() * 24 | 0, 1);
        c.fillStyle = '#291a22'; c.fillRect(x, j, 1, 14); c.fillRect(x + 4, j + 6, 1, 1); c.fillRect(x + n - 4, j + 6, 1, 1); x += n; }
      c.fillStyle = '#2a1b22'; c.fillRect(0, j, w, 1);
    }
    // the ring has worn a path round itself
    for (let k = 0; k < 260; k++) { const a = rnd() * 6.3, R = 4 + rnd() * .9; c.fillStyle = 'rgba(255,214,160,.10)'; c.fillRect(X(Math.cos(a) * R), Z(-1.2 + Math.sin(a) * R), 10 + rnd() * 14, 2); }
    // cards: a green carpet
    poly('#0f3a30', -6.4, 2.2, 2.32); poly(rank > 3 ? '#c9a04a' : '#7a7a4a', -6.4, 2.2, 2.2); poly('#17614c', -6.4, 2.2, 2.08); c.fillStyle = '#1f7a5c'; for (let i = -6; i < 7; i++) for (let j = -6; j < 7; j++) if ((i + j) % 2 === 0 && Math.hypot(i, j) < 6.2) c.fillRect(X(-6.4 + i * .3) | 0, Z(2.2 + j * .3) | 0, 4, 4);
    // weights: orange rubber tiles
    r('#2a1a1e', 4.95, -5.95, 9.1, -.55); for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) if (i || j < 6) r((i + j) % 2 ? '#7a3524' : '#8c4028', 5 + i * .81, -5.9 + j * .76, 5.77 + i * .81, -5.18 + j * .76); c.fillStyle = 'rgba(255,190,120,.35)'; for (let k = 0; k < 240; k++) c.fillRect(X(5 + rnd() * 4), Z(-5.9 + rnd() * 5.2), 2, 1);
    // the wet end by the fire escape
    poly('#1c4a5e', 9.3, -2.8, 1.25, 10, 0, .8); poly('#2f7a90', 9.3, -2.8, 1.05, 10, 0, .8); c.fillStyle = '#8fe8ff'; for (let k = 0; k < 9; k++) c.fillRect(X(8.4 + rnd() * .7), Z(-3.4 + rnd() * 1.2), 8, 1);
    // options: a pink rug with a payoff diagram on it
    poly('#4a1a48', 9.0, 1.6, 1.75, 12, 0, .82); poly('#ff8ae0', 9.0, 1.6, 1.62, 12, 0, .82); poly('#7a2a70', 9.0, 1.6, 1.5, 12, 0, .82); c.fillStyle = '#ffb0ec'; for (let k = 0; k < 16; k++) c.fillRect(X(7.75) + k * 2, Z(1.95) - Math.max(0, k - 7) * 3, 3, 4);
    // the bag corner: purple mats
    r('#241636', 5.3, 2.75, 9.2, 4.45); for (let i = 0; i < 3; i++) r(i % 2 ? '#4a2f74' : '#573884', 5.36 + i * 1.27, 2.81, 6.57 + i * 1.27, 4.39);
    // film: yellow lino, a strip of film round it
    poly('#ffe06a', 9.2, 4.75, 1.15, 12, 0, .75); poly('#6e5a1e', 9.2, 4.75, 1.02, 12, 0, .75);
    // lab: blue tiles. office: a gold runner. between them a gap of plain boards
    r('#1c3458', -9.4, -2.95, -7.55, -.45); for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) r((i + j) % 2 ? '#2f6a9e' : '#5aa4cc', -9.4 + i * .36, -2.9 + j * .35, -9.07 + i * .36, -2.58 + j * .35);
    r('#5a3c14', -9.4, 0, -7.5, 1.5); r('#c9962e', -9.4, .08, -7.58, 1.42); r('#7a5418', -9.4, .2, -7.7, 1.3); c.fillStyle = '#ffcf4a'; for (let k = 0; k < 5; k++) c.fillRect(X(-9.2 + k * .32) | 0, Z(.7) | 0, 5, 5);
    // arcade: the carpet every arcade has
    r('#1c1440', -6.2, -3.7, -4.1, -1.5); for (let k = 0; k < 46; k++) { c.fillStyle = pick(['#ff5ad0', '#5affd0', '#ffcf4a', '#8a6aff']); const x = X(-6.1 + rnd() * 1.9) | 0, z = Z(-3.6 + rnd() * 2) | 0; c.fillRect(x, z, 5, 2); if (k % 2) c.fillRect(x + 3, z + 2, 2, 4); }
    // the trading floor door: hazard stripes. the snack machine: a mint mat. your desk: an amber rug
    r('#17131c', 3.5, -5.95, 5.15, -5.0); for (let k = 0; k < 7; k++) r(k % 2 ? '#17131c' : '#6fc4f0', 3.55 + k * .225, -5.2, 3.76 + k * .225, -5.04); r('#1f6a60', 1.75, -5.1, 2.95, -4.3); r('#2f8a7a', 1.82, -5.03, 2.88, -4.37);
    poly('#5a3a14', -4.6, 4.8, 1.5, 14, 0, .72); poly('#c98a24', -4.6, 4.8, 1.38, 14, 0, .72); poly('#8a5a1c', -4.6, 4.8, 1.24, 14, 0, .72);
    // wear and tear, mended as you climb
    for (let k = 0; k < (rank < 2 ? 9 : rank < 4 ? 5 : 0); k++) { const a = rnd() * 6.3, x = X(Math.cos(a) * (4.4 + rnd() * 1.1)) | 0, z = Math.floor(Z(-.4 + Math.sin(a) * 4.6) / 14) * 14, n = 20 + rnd() * 40 | 0; c.fillStyle = '#1c121c'; c.fillRect(x, z + 1, n, 13); c.fillStyle = '#33222a'; for (let q = 6; q < n; q += 22) c.fillRect(x + q, z + 1, 5, 13); c.fillStyle = '#8a6a50'; for (let q = 0; q < 4; q++) { c.fillRect(x - 2, z + 1 + q * 3, 2 + rnd() * 7, 2); c.fillRect(x + n - rnd() * 7, z + 2 + q * 3, 8, 2); } }
    c.fillStyle = 'rgba(243,230,196,.55)'; for (const [x, z] of [[-2.2, 4.2], [2.9, 4.6], [5.1, .9]]) for (let k = -5; k < 6; k++) { c.fillRect(X(x) + k, Z(z) + k, 2, 2); c.fillRect(X(x) + k, Z(z) - k, 2, 2); } // tape marks
    if (rank > 6) for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4, b = a + Math.PI / 4; c.strokeStyle = '#ffcf4a'; c.lineWidth = 4; c.beginPath(); c.moveTo(X(Math.cos(a) * 4), Z(-1.2 + Math.sin(a) * 4)); c.lineTo(X(Math.cos(b) * 4), Z(-1.2 + Math.sin(b) * 4)); c.stroke(); }
  }, 24, 20));
}
/** Tall arched windows with the City outside. The glass is one texture; cracked panes are only for the early days. */
const cityTex = () => crisp(tex(48, 60, c => {
  const g = c.createLinearGradient(0, 0, 0, 60); g.addColorStop(0, '#101a4a'); g.addColorStop(.6, '#2b3f94'); g.addColorStop(1, '#7a4a9a'); c.fillStyle = g; c.fillRect(0, 0, 48, 60);
  c.fillStyle = '#ffe9b8'; c.beginPath(); c.arc(37, 13, 5, 0, 7); c.fill(); c.fillStyle = '#152058'; c.beginPath(); c.arc(35, 11, 4, 0, 7); c.fill();
  for (let i = 0; i < 9; i++) { const n = 14 + (i * 13) % 27, x = i * 6 - 3; c.fillStyle = i % 2 ? '#0c1338' : '#121b4a'; c.fillRect(x, 60 - n, 7, n); if (i === 4) for (let k = 0; k < 10; k++) c.fillRect(x + 3 - (k >> 2), 50 - n + k, 1 + (k >> 1), 1); c.fillStyle = '#ffcf6a'; for (let k = 0; k < 9; k++) c.fillRect(x + 1 + (rnd() * 5 | 0), 62 - n + (rnd() * (n - 4) | 0), 1, 1); }
}), 1);
const WINDOWS = [-8.0, -6.15, 6.15, 8.0], WIN = { w: 1.5, y: 2.62, h: 1.2 }; // straight sides of height h, then a round head
function archWindow(x, glass, boarded) {
  const { w, y, h } = WIN, g = group(), f = '#4a4468', R = w / 2, z = BACK + .22, shape = new THREE.Shape(); shape.moveTo(-R, 0); shape.lineTo(-R, h); shape.absarc(0, h, R, Math.PI, 0, true); shape.lineTo(R, 0);
  const geo = new THREE.ShapeGeometry(shape, 6), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + R) / w, uv.getY(i) / (h + R));
  const pane = put(geo, glass, x, y, z); pane.castShadow = false;
  g.add(box(w + .3, .16, .3, '#6a6288', x, y, z + .05), box(.12, h, .16, f, x - R, y + h / 2, z), box(.12, h, .16, f, x + R, y + h / 2, z), torus(R, .08, f, x, y + h, z, [0, 0, 0], 10, Math.PI), box(.06, h + R, .08, f, x, y + (h + R) / 2, z + .03), box(w, .06, .08, f, x, y + h, z + .03), box(w, .05, .08, f, x, y + h * .5, z + .03));
  if (boarded) g.add(box(w + .4, .22, .08, '#7a5030', x, y + .55, z + .12, [0, 0, .16]), box(w + .5, .22, .08, '#8a5c38', x, y + 1.05, z + .14, [0, 0, -.2]), box(w + .2, .2, .08, '#6a4428', x, y + 1.5, z + .12, [0, 0, .07]));
  return [OL(g, true), pane];
}
const cable = (a, b, sag, c = '#17131f', n = 6, r = .025) => { const g = group(), P = k => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * sag, lerp(a[2], b[2], k)]; for (let i = 0; i < n; i++) { const m = limb(P(i / n), P((i + 1) / n), r, r, c, 4); m.castShadow = false; g.add(m); } return g; };
const deadScreen = (x, y, z, ry = 0, c = '#a89c80') => at(OL(group(box(.72, .58, .5, c, 0, .36, 0), box(.5, .42, .3, c, 0, .34, -.35), box(.56, .42, .02, '#141a24', 0, .38, .255), box(.2, .03, .01, '#3a4a58', -.1, .47, .27, [0, 0, .5])), true), x, y, z, ry);
const cup = (x, y, z, k = 1, c = '#ffcf4a') => OL(group(cyl(.15 * k, .08 * k, .22 * k, 8, mat(c, { glow: .35 }), x, y + .3 * k, z), cyl(.03 * k, .03 * k, .12 * k, 5, c, x, y + .14 * k, z), box(.2 * k, .08 * k, .2 * k, '#2a1a24', x, y + .04 * k, z), torus(.14 * k, .02 * k, c, x, y + .32 * k, z, [0, 0, 0], 8)), true);
function buildRoom(fixed, rank) {
  const wall = mat('#fff', { map: T.brick('#5a3a4a', '#674454', '#33203a') }), side = mat('#fff', { map: T.brick('#4c3448', '#583c52', '#2c1c34') }), up = mat('#fff', { map: T.brick('#3a3260', '#443a6c', '#241e44') });
  const low = '#33284a', trim = '#241a36', iron = '#4c4670', dark = '#2a2444', gold = rank > 6 ? mat('#ffcf4a', { glow: .3 }) : '#7a6a5a';
  fixed.add(plane(24, 20, floorTex(rank), 0, 0, 2, [-Math.PI / 2, 0, 0]));
  // the back wall comes up to the gallery; above it the room goes on, deeper, to the windows
  fixed.add(box(24, DECK, .4, wall, 0, DECK / 2, -6.2), box(24, 1, .5, low, 0, .5, -6.1), box(24, .14, .6, trim, 0, 1.05, -6.08), box(24, 8, .3, up, 0, 6, BACK));
  fixed.add(box(.4, 9, 24, side, -9.4, 4.5, 2), box(.4, 9, 24, side, 9.4, 4.5, 2), box(.5, 1, 20, low, -9.3, .5, 3), box(.5, 1, 20, low, 9.3, .5, 3), box(.56, .1, 20, trim, -9.3, 1.03, 3), box(.56, .1, 20, trim, 9.3, 1.03, 3));
  const steel = group(box(24, .12, 2.7, '#3a3458', 0, DECK, -7.4), box(24, .34, .14, iron, 0, DECK - .06, -5.98), box(24, .06, .26, gold, 0, DECK + .12, -5.98));
  for (const s of [-1, 1]) { // rails, posts, brick piers, columns and the knee braces of the roof
    for (const y of [.55, 1.0]) steel.add(box(5.5, .06, .06, y > .9 ? gold : iron, s * 6.75, DECK + y, -6.0)); for (let i = 0; i < 9; i++) steel.add(box(.05, .95, .05, iron, s * (4.1 + i * .66), DECK + .55, -6.0));
    fixed.add(box(1.25, 6, .3, wall, s * 4.72, DECK + 3.1, -6.2));
    for (const z of [-4.75, 3.35]) steel.add(box(.3, 7, .3, iron, s * 9.1, 3.5, z), box(.44, .3, .44, dark, s * 9.1, 1.2, z)); steel.add(limb([s * 9.1, 4.1, -4.75], [s * 7.2, 5.9, -4.75], .1, .1, iron, 4));
    steel.add(limb([s * 9.05, 3.45, -5.5], [s * 9.05, 3.45, 6], .09, .09, '#7a4a3a', 6), limb([s * 9.05, 3.2, -5.5], [s * 9.05, 3.2, 6], .05, .05, '#4a7a7a', 5));
  }
  steel.add(box(19, .2, .2, iron, 0, 5.98, -4.2), box(19, .16, .16, iron, 0, 6.9, -4.2)); for (let i = -9; i < 9; i++) steel.add(limb([i, i % 2 ? 6 : 6.9, -4.2], [i + 1, i % 2 ? 6.9 : 6, -4.2], .05, .05, iron, 4)); // the roof truss
  steel.add(box(6.5, .1, .1, iron, 0, 3.72, -5.9), box(6.5, .1, .1, iron, 0, 4.98, -5.9), box(.1, 1.5, .1, iron, -3.2, 4.3, -5.9), box(.1, 1.5, .1, iron, 3.2, 4.3, -5.9), box(6.3, 1.2, .06, '#150e20', 0, 4.35, -5.95)); // the frame that holds the sign
  steel.traverse(o => { o.castShadow = false; }); fixed.add(OL(steel, true));
  const glass = cityTex(); WINDOWS.forEach((x, i) => fixed.add(...archWindow(x, glass, rank < 2 ? i % 3 === 1 || i === 3 : rank < 4 && i === 1)));
  for (const s of [-1, 1]) fixed.add(at(deadScreen(0, 0, 0, .3), s * 5.0, DECK + .06, -7.6), at(deadScreen(0, 0, 0, -.4, '#8f8672'), s * 9.0, DECK + .06, -7.2)); // the old desks were carried up here and forgotten
  // the clock of the old trading floor. It stopped at two
  const face = crisp(tex(32, 32, c => { c.fillStyle = '#f3e6c4'; c.beginPath(); c.arc(16, 16, 16, 0, 7); c.fill(); c.fillStyle = '#2a2030'; for (let i = 0; i < 12; i++) c.fillRect(15 + Math.sin(i * Math.PI / 6) * 13 | 0, 15 - Math.cos(i * Math.PI / 6) * 13 | 0, 2, 2); c.lineWidth = 2; c.strokeStyle = '#2a2030'; c.beginPath(); c.moveTo(16, 16); c.lineTo(16, 5); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(16, 16); c.lineTo(23, 12); c.stroke(); c.strokeStyle = 'rgba(80,60,90,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(4, 9); c.lineTo(12, 13); c.lineTo(10, 21); c.lineTo(19, 27); c.stroke(); }), .75);
  fixed.add(OL(group(cyl(.62, .62, .16, 14, rank > 6 ? '#ffcf4a' : '#8a5a34', -4.72, 3.62, -5.95, [Math.PI / 2, 0, 0]), put(new THREE.CircleGeometry(.52, 14), face, -4.72, 3.62, -5.86)), true));
  // cables and dead screens, 1998
  fixed.add(OL(group(cable([-9, 3.3, -3.6], [-7.9, 1.5, -4.6], .5), cable([-5.4, 2.4, -5.9], [-7.0, 1.4, -4.7], .35, '#5a2a3a'), cable([-8.6, 2.45, -5.9], [-5.4, 2.45, -5.9], .5), cable([-5.4, 2.45, -5.9], [-3.4, 2.45, -5.9], .35, '#2a4a5a'), cable([5.2, 2.45, -5.9], [8.9, 2.45, -5.9], .35), cable([9, 3.3, -1], [9, 3.2, 1], .6), cable([-9, 3.3, -.4], [-9, 3.2, 2.9], .7)), true));
  fixed.add(deadScreen(1.15, 1.3, -5.75, .25), deadScreen(-7.35, 1.45, -4.55, .1, '#8f8672'));
  // trophies: one for every job you have held
  fixed.add(OL(group(box(3.0, .1, .36, '#8a5a34', -5.05, 1.92, -5.84), box(.08, .26, .24, '#3a2a24', -6.3, 1.76, -5.9), box(.08, .26, .24, '#3a2a24', -3.8, 1.76, -5.9)), true)); for (let i = 0; i < rank; i++) fixed.add(cup(-6.3 + i * .41, 1.97, -5.82, i === 6 ? 1.5 : 1.2, i % 3 === 1 ? '#d8dcec' : i % 3 ? '#e09a5a' : '#ffcf4a'));
  // banners over the rail: rags at first, then colours, then gold
  const flag = (x, c, k) => { const b = group(box(.86, k, .04, c, x, DECK - k / 2 + .5, -5.86), box(.86, .1, .05, rank > 6 ? mat('#ffcf4a', { glow: .4 }) : '#d9cba6', x, DECK - k + .56, -5.85), box(.34, .34, .05, rank > 6 ? mat('#ffcf4a', { glow: .4 }) : '#f3e6c4', x, DECK + .1, -5.84, [0, 0, Math.PI / 4]), box(1.0, .07, .07, '#8a5c38', x, DECK + .52, -5.88)); return OL(b, true); };
  if (rank < 3) fixed.add(OL(group(box(.6, .5, .04, '#5a4a52', -8.6, DECK + .2, -5.86, [0, 0, .12]), box(.34, .8, .04, '#6a4a4a', 8.75, DECK + .1, -5.86, [0, 0, -.1])), true));
  else [[-8.75, '#2f6ad0'], [-7.1, '#a8323e'], [5.75, '#1f7a56'], [8.75, '#7a3ab8']].slice(rank < 4 ? 2 : 0).forEach(([x, c]) => fixed.add(flag(x, c, rank > 6 ? 1.25 : .95)));
  if (rank > 4) for (const [a, b] of [[[-9, 4.6, -5], [-3.3, 5.0, -5.8]], [[9, 4.6, -5], [3.3, 5.0, -5.8]]]) { const line = group(cable(a, b, .5, '#f3e6c4', 8, .015)); for (let i = 1; i < 12; i++) { const k = i / 12, f = put(new THREE.ConeGeometry(.15, .32, 3), ['#e2374f', '#ffb627', '#3a7ae0', '#2fa36b'][i % 4], lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * .5 - .17, lerp(a[2], b[2], k), [Math.PI, 0, 0], [1, 1, .3]); f.castShadow = false; line.add(f); } fixed.add(OL(line, true)); }
  // the furniture that was always here
  const wood = '#6e4630', met = '#4a4a5e';
  const ring = at(P.pit({ r: 2.55, matTex: P.ringTex('#c9bda6', '#8a2a3a', '#7a2434') }), 0, 0, -1.2); ring.traverse(o => { o.userData.casts = true; }); fixed.add(ring);
  fixed.add(at(P.cardTable('#1f7a56', '#5a3322'), -6.4, 0, 2.2), at(P.lamp('#2fa36b', 3.3, 7), -6.4, 0, 2.2));
  fixed.add(at(P.stool(), -7.95, 0, 2.7), at(P.stool(), -5.5, 0, 3.7), at(P.stool(), -6.4, 0, .75));
  fixed.add(at(P.rack('#3a3a4c'), 7.0, 0, -4.6), at(P.bench('#a8323e'), 8.2, 0, -.6, .3), at(P.gallows(met), 8.3, 0, 3.6, Math.PI));
  fixed.add(at(P.desk(2, wood, met), -7.4, 0, -4.4), at(P.phone(), -7.3, .87, -4.2));
  fixed.add(at(P.crt(), -7.95, .87, -4.4, Math.PI - .5), at(P.crt('#ffb627'), -6.75, .87, -4.4, .3));
  fixed.add(at(P.decks(), -4.2, 0, -4.6, .1), at(P.speaker(), -2.85, 0, -5.1));
  fixed.add(at(P.crate('#8a5c38', .8), 3.3, 0, -5.3, -.1)); // Lemma's seat
  fixed.add(at(P.crate(), 1.15, 0, -5.75, .2), at(P.crate('#7a5030', .6), 1.1, .8, -5.75, -.1), P.papers(rank > 3 ? 46 : 100, -8.8, 8.8, -5, 6.6));
  const sofa = OL(P.sofa(), true); at(sofa, -8.3, 0, 5.4, 1.4); fixed.add(sofa);
  if (rank < 7) fixed.add(OL(group(cyl(.24, .18, .36, 9, '#5a7a9a', 4.9, .18, 5.2), cyl(.2, .2, .02, 9, '#8fc4ff', 4.9, .34, 5.2)), true)); // the drip bucket
  // fight bills down the side walls
  const bill = (a, b, paper, ink) => crisp(tex(36, 48, c => { c.fillStyle = paper; c.fillRect(0, 0, 36, 48); c.fillStyle = ink; c.fillRect(2, 2, 32, 9); c.fillRect(2, 37, 32, 1); c.beginPath(); c.arc(12, 24, 6, 0, 7); c.arc(24, 24, 6, 0, 7); c.fill(); c.font = '8px Silkscreen'; c.textAlign = 'center'; c.fillText(b, 18, 45); c.fillStyle = paper; c.fillText(a, 18, 9); }), .25);
  fixed.add(plane(.8, 1.05, bill('BID', 'V ASK', '#f3e6c4', '#c0203a'), -9.17, 2.0, -3.4, [0, Math.PI / 2, .05]), plane(.8, 1.05, bill('1998', 'FINAL', '#ffcf4a', '#2a2030'), 9.17, 2.1, -.2, [0, -Math.PI / 2, -.04]));
}

// ---------- light you can see, and the people in the shadows ----------
/** Tin lamps on long flexes: [x, z, colour, how tall, how wide, the first rank at which it works]. */
const LAMPS = [[6.5, -3.0, '#ff9a5a', 3.9, 1.7, 1], [-5.1, -2.9, '#ff6ad8', 3.7, 1.35, 2]];
function hangingLamps(rank) {
  const still = new THREE.Group(), cones = [];
  for (const [x, z, c, y, r, from] of LAMPS) {
    const on = rank >= from, g = group(put(new THREE.CylinderGeometry(.1, .36, .24, 9, 1, true), mat(on ? '#3f5a52' : '#33304a', { side: 2 }), x, y, z, on ? [0, 0, 0] : [.3, 0, .35]), limb([x, y + .1, z], [x, 9, z], .014, .014, '#120e1a', 4));
    if (on) g.add(ball(.11, mat(c, { glow: 2 }), x, y - .1, z, 1, 6, 4)); g.traverse(o => { o.castShadow = false; }); still.add(OL(g, true));
    if (on) { const b = beam([x, y - .1, z], [x, .02, z], .12, r, c, .13); cones.push([b, from === rank && rank < 4]); still.add(b, pool(x, .034, z, r * 1.25, c, .42)); }
  }
  bake(still);
  return { still, update(t) { for (const [b, weak] of cones) b.material.opacity = weak && Math.sin(t * 17) * Math.sin(t * 4.1) > .62 ? .03 : .13; } };
}
/** Somebody in the half dark: one mesh, a few boxes, no face to speak of. */
function extra(shirt, hair, skin) { return bake(OL(group(box(.34, .44, .22, shirt, 0, .82, 0), limb([-.09, .62, 0], [-.1, .04, 0], .08, .07, '#2a2444', 5), limb([.09, .62, 0], [.1, .04, 0], .08, .07, '#2a2444', 5), ball(.24, skin, 0, 1.28, 0, 1, 8, 6), put(new THREE.SphereGeometry(.26, 8, 5, 0, 7, 0, 1.5), hair, 0, 1.31, -.02), limb([.18, 1.0, 0], [.3, .74, .16], .055, .05, skin, 5), limb([-.18, 1.0, 0], [-.3, .74, .16], .055, .05, skin, 5)))); }
/** Up on the gallery: someone who never stops skipping, and from the fourth job on, a crowd. */
function gallery(rank) {
  const all = new THREE.Group(), skip = extra('#e2574a', '#2a1a24', '#b8784a'), rope = OL(torus(.78, .022, mat('#ffe9b0', { glow: .5 }), 0, 0, 0, [0, 0, 0], 14, Math.PI)), hinge = new THREE.Group(); rope.rotation.z = 0; hinge.add(rope);
  skip.position.set(-5.95, DECK + .07, -7.0); hinge.position.set(-5.95, DECK + .82, -6.9); all.add(skip, hinge);
  const crowd = [], n = rank < 4 ? 0 : rank < 6 ? 3 : 7, dress = [['#3a7ae0', '#17131c', '#8a5a3a'], ['#ffb627', '#5a2a1a', '#e8b08a'], ['#2fa36b', '#c9ccd8', '#d89a70'], ['#b05ad8', '#17131c', '#6a4028']];
  [7.1, -7.4, 5.5, 6.3, -8.4, 7.9, 8.7].slice(0, n).forEach((x, i) => { const p = extra(...dress[i % 4]); p.position.set(x, DECK + .07, -6.45); p.rotation.y = -x * .06; all.add(p); crowd.push(p); });
  return { all, update(t) {
    const k = (t * 1.9) % 1, up = Math.max(0, Math.sin(k * Math.PI * 2)) * .2; skip.position.y = DECK + .07 + up; skip.scale.y = 1 - (up < .01 ? .05 : 0); hinge.rotation.x = k * Math.PI * 2 - Math.PI / 2;
    crowd.forEach((p, i) => { p.position.y = DECK + .07 + Math.abs(Math.sin(t * (2.4 + i * .17) + i * 2)) * .07; p.rotation.z = Math.sin(t * 1.3 + i) * .05; });
  } };
}
/** Moths round the lamp over the cards. They have been told. */
function moths() {
  const geo = new THREE.PlaneGeometry(.1, .07), m = new THREE.MeshBasicMaterial({ color: '#fff2c8', side: 2 }), list = [0, 1, 2].map(() => fx(put(geo, m)));
  return { list, update(t) { list.forEach((q, i) => { const a = t * (2.1 + i * .6) + i * 2, r = .5 + Math.sin(t * 1.7 + i * 3) * .22; q.position.set(-6.4 + Math.cos(a) * r, 3.05 + Math.sin(t * 3.3 + i * 2) * .22, 2.35 + Math.sin(a) * r); q.scale.x = .25 + Math.abs(Math.sin(t * 26 + i)); q.rotation.z = a; }); } };
}

const liveTexture = (w, h, canvas = document.createElement('canvas')) => {
  canvas.width = w; canvas.height = h;
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  return t;
};

/** The ticker over the ring. news: two lines that take it over. */
function tickerBoard() {
  const map = liveTexture(100, 21), x = map.image.getContext('2d', { willReadFrequently: true });
  map.colorSpace = THREE.SRGBColorSpace;
  const names = ['WHL', 'GRY', 'PIT', 'VOL', 'BRD', 'COF', 'ZZZ', 'LNY'], size = names.map((_, i) => (i * 37 % 9) + 1.3);
  let news = null, page = -1;
  const mesh = OL(group(box(7.6, 2.05, .3, '#1a1426', 0, 2.55, -5.85), plane(7.2, 1.75, fitted(map, 1), 0, 2.55, -5.69)), true);
  const line = (s, col, a, b, align = 'left') => { x.fillStyle = col; x.textAlign = align; x.fillText(s, a, b); };
  return {
    mesh, say(a, b) { news = a ? [a, b] : null; page = -1; },
    update(t) {
      const p = news ? 9 : Math.floor(t / 3.2) % 2;
      if (p === page) return;
      page = p; x.fillStyle = '#0a0812'; x.fillRect(0, 0, 100, 21); x.font = '8px Silkscreen';
      if (news) { line(news[0], '#ffcf4a', 50, 9, 'center'); line(news[1], '#4ae08a', 50, 18, 'center'); }
      else for (let i = 0; i < 4; i++) {
        const k = p * 4 + i, d = Math.sin(k * 5 + t) * size[k];
        line(`${names[k]} ${d > 0 ? '+' : '-'}${Math.abs(d).toFixed(1)}`, d > 0 ? '#4ae08a' : '#ff5a4a', 4 + (i % 2) * 49, 9 + (i >> 1) * 9);
      }
      const im = x.getImageData(0, 0, 100, 21), d = im.data; // no half-lit pixels
      for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 200) { d[i] = 10; d[i + 1] = 8; d[i + 2] = 18; }
      x.putImageData(im, 0, 0); map.needsUpdate = true;
    },
  };
}

/** The sign: broken until Lenny is beaten, then it stutters back to life. */
function neonSign(lit) {
  const on = P.neon('THE PIT', '#ff4f7a', 6, 1.22), off = P.neon('T E P T', '#ff4f7a', 6, 1.22), dead = P.neon('THE PIT', '#c2688c', 6, 1.22, 59, 12,
    8, 1.05); // out, but you must still be able to read them
  for (const n of [on, off, dead]) { n.position.set(0, 4.3, n === dead ? -5.82 : -5.8); fx(n); }
  const lamp = point('#ff3f6a', 34, 0, 4.2, -4.6);
  let state = lit ? 'lit' : 'broken', since = 0;
  return {
    parts: [on, off, dead, lamp], get lit() { return state === 'lit'; }, fix() { state = 'waking'; since = 0; },
    update(dt, t) {
      let glow = 1, whole = state === 'lit';
      if (state === 'broken') glow = Math.sin(t * 13) * Math.sin(t * 7.3) * Math.sin(t * 2.1) > .55 ? .25 : 1;
      if (state === 'waking') {
        since += dt; whole = since > 1.6 || (since > .25 && Math.sin(since * 41) + Math.sin(since * 23) > .4);
        glow = whole ? 1.5 : .4; if (since > 1.6) state = 'lit';
      }
      on.visible = whole; off.visible = !whole; off.material.color.setScalar(1.8 * glow); lamp.intensity = state === 'lit' ? 40 : 18 * glow;
    },
  };
}

/** Two windows, rain running down them, and a storm that lights the room now and then. */
function weather() {
  const map = liveTexture(44, 48), x = map.image.getContext('2d'), drops = [...Array(34)].map(() => [rnd() * 44, rnd() * 48, rr(20, 60), rr(2, 6)]);
  const glass = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), lamps = [], parts = [];
  for (const wx of WINDOWS) parts.push(fx(put(new THREE.PlaneGeometry(WIN.w - .1, WIN.h + WIN.w * .4), glass, wx, WIN.y + .92, BACK + .3)));
  for (const wx of [-7, 7]) { const l = point('#4a8aff', 26, wx, 3.6, -5.2); lamps.push(l); parts.push(l); }
  let next = 9, flash = 0, boom = 0, step = -1;
  return {
    parts,
    /** returns how bright the lightning is, 0 to 1 */
    update(dt, t, sfx) {
      if (Math.floor(t * 14) !== step) {
        step = Math.floor(t * 14); x.clearRect(0, 0, 44, 48); x.fillStyle = 'rgba(170,205,255,.8)';
        for (const d of drops) { d[1] += d[2] / 14; if (d[1] > 48) { d[1] = -6; d[0] = Math.random() * 44; } x.fillRect(d[0] | 0, d[1] | 0, 1,
          d[3] | 0); }
        map.needsUpdate = true;
      }
      next -= dt; if (next < 0) { next = 16 + Math.random() * 26; flash = 1; boom = .5; }
      if (boom > 0 && (boom -= dt) <= 0) sfx('thunder', { vol: .5 });
      flash *= Math.exp(-5 * dt);
      const now = flash > .5 || (flash > .2 && flash < .3) ? 1 : flash * .4;
      for (const l of lamps) l.intensity = 26 + now * 190;
      return now;
    },
  };
}

// ---------- places ----------
function signTexture(label, ink, paper) {
  const pen = document.createElement('canvas').getContext('2d'); pen.font = '8px Silkscreen';
  const w = Math.ceil(pen.measureText(label).width) + 7;
  return tex(w, 13, c => {
    c.fillStyle = ink; c.fillRect(0, 0, w, 13); c.fillStyle = paper; c.fillRect(1, 1, w - 2, 11);
    c.fillStyle = ink; c.font = '8px Silkscreen'; c.fillText(label, 4, 9);
  });
}
/** An original cabinet: LAST TICK. Returns the box, and the parts that light up or go dark. */
function arcade() {
  const body = OL(group(
    box(.9, 1.0, .74, '#4a2a78', 0, .5, 0), box(.9, .95, .5, '#4a2a78', 0, 1.42, -.12), box(.06, 1.95, .8, '#ff5ad0', .47, .97, 0), box(.06, 1.95, .8,
      '#ff5ad0', -.47, .97, 0),
    box(.88, .08, .36, '#241a36', 0, 1.0, .3, [.18, 0, 0]), limb([-.2, 1.04, .32], [-.2, 1.2, .3], .02, .02, '#c9ccd8', 5), ball(.055, '#e2374f', -.2,
      1.22, .3, 1, 7, 5),
    cyl(.04, .04, .05, 7, '#ffcf4a', .1, 1.06, .32), cyl(.04, .04, .05, 7, '#5affd0', .24, 1.06, .32), box(.2, .22, .02, '#1a1426', 0, .5, .38),
      box(.88, .26, .44, '#241a36', 0, 1.86, -.02)));
  const game = tex(24, 20, c => { // a falling price, a small brave square, and the bid underneath
    c.fillStyle = '#0a1430'; c.fillRect(0, 0, 24, 20); c.fillStyle = '#ff5a6a';
    [3, 4, 4, 6, 5, 7, 9, 8, 10, 12].forEach((y, i) => c.fillRect(2 + i * 2, y, 2, 2));
    c.fillStyle = '#5affd0'; c.fillRect(3, 16, 7, 2); c.fillStyle = '#ffcf4a'; c.fillRect(18, 5, 3, 3);
  });
  const shine = group(plane(.74, .6, fitted(game, 1.3), 0, 1.4, .14, [-.12, 0, 0]), plane(.84, .24, fitted(signTexture('ARCADE', '#2a1030',
    '#ff8ae0'), 1.2), 0, 1.86, .21));
  const dull = group(plane(.74, .6, mat('#151022'), 0, 1.4, .14, [-.12, 0, 0]), box(.6, .16, .01, '#e9dfc6', 0, 1.4, .17, [-.12, 0, .16]), plane(.84,
    .24, mat('#3a2a44'), 0, 1.86, .21));
  return { body, shine, dull };
}
function vending() {
  const body = OL(group(
    box(1.15, 2.05, .75, '#1f7a7a', 0, 1.03, 0), box(1.2, .1, .8, '#17464e', 0, 2.07, 0), box(1.2, .14, .8, '#17464e', 0, .07, 0), box(.2, .7, .02,
      '#17303a', .42, 1.25, .385),
    box(.1, .06, .03, '#ffcf4a', .42, 1.42, .4), box(.7, .2, .03, '#17303a', -.12, .36, .385)));
  const cols = ['#ff5a6a', '#ffcf4a', '#5affd0', '#ff8ae0', '#8fc4ff', '#ffa04a'];
  const shelf = bright => tex(24, 36, c => {
    c.fillStyle = bright ? '#dff6ee' : '#1a2a34'; c.fillRect(0, 0, 24, 36);
    for (let j = 0; j < 4; j++) {
      c.fillStyle = bright ? '#5a8a8a' : '#101a22'; c.fillRect(0, j * 9 + 8, 24, 1);
      for (let i = 0; i < 4; i++) { c.fillStyle = bright ? cols[(i * 2 + j) % 6] : '#2a3a48'; c.fillRect(2 + i * 6, j * 9 + 3, 3, 5); }
    }
  });
  const shine = group(plane(.78, 1.2, fitted(shelf(true), .9), -.12, 1.2, .39));
  const dull = group(plane(.78, 1.2, fitted(shelf(false)), -.12, 1.2, .39), box(.6, .16, .01, '#e9dfc6', -.12, 1.3, .41, [0, 0, -.14]));
  for (const part of [body, shine, dull]) part.scale.setScalar(.8); // low enough to leave the ticker readable
  return { body, shine, dull };
}
/** The dead phone. The receiver hangs on its own group, so that it can rattle. */
function deadPhone(p, fixed, scene) {
  const X = -9.04, cup = bake(OL(group(limb([.1, 1.86, -.26], [.1, 1.86, .26], .06, .06, '#ff5a4a', 7), ball(.1, '#ff5a4a', .1, 1.84, -.26, 1, 7, 5), ball(.1, '#ff5a4a', .1, 1.84, .26, 1, 7, 5)), true));
  fixed.add(OL(group(box(.16, .78, .56, '#1f1a2c', X, 1.6, p.z), box(.06, .3, .34, '#c9ccd8', X + .1, 1.45, p.z), limb([X, 1.2, p.z], [X + .06, .85, p.z + .08], .02, .02, '#ff5a4a', 4)), true));
  cup.position.set(X, 0, p.z); scene.add(cup); return cup;
}
/** Everything drawn for one entry of PLACES. set(true) takes the boards down and turns the lights on. */
function buildPlace(p, scene, fixed) {
  const open = new THREE.Group(), shut = new THREE.Group();
  if (p.door) {
    const [x, z, ry] = p.door;
    fixed.add(at(OL(group(box(1.5, 2.5, .12, '#4a3040', 0, 1.25, 0), box(1.7, .14, .2, '#241a36', 0, 2.55, 0), ball(.07, '#ffcf4a', .52, 1.15, .1, 1,
      7, 5)), true), x, 0, z, ry));
    shut.add(at(OL(group(box(1.9, .2, .1, '#8a5c38', 0, 1.0, .14, [0, 0, .22]), box(1.9, .2, .1, '#7a5030', 0, 1.7, .14, [0, 0, -.18])), true), x, 0,
      z, ry));
    open.add(at(group(box(.5, .5, .02, mat(p.col, { glow: .9 }), 0, 1.85, .07), box(1.4, .05, .03, mat(p.col, { glow: 1.2 }), 0, .04, .09),
      box(.5, .12, .22, '#2a2444', 0, 2.78, .14), box(.4, .1, .18, mat(p.col, { glow: 1.8 }), 0, 2.7, .16)), x, 0, z, ry)); // light in the window, under the door and over it
    const f = [Math.sin(ry), Math.cos(ry)]; open.add(beam([x + f[0] * .2, 2.68, z + f[1] * .2], [x + f[0] * .95, .03, z + f[1] * .95], .12, .95, p.col, .2), pool(x + f[0] * 1.0, .037, z + f[1] * 1.0, 1.5, p.col, .4));
  }
  const prop = p.id === 'arcade' ? at(group(), -5.2, 0, -3.2, .12) : at(group(), 2.35, 0, -5.6);
  if (p.id === 'arcade' || p.id === 'vending') {
    const made = p.id === 'arcade' ? arcade() : vending();
    for (const [part, home] of [[made.body, fixed], [made.shine, open], [made.dull, shut]]) home.add(at(part, prop.position.x, 0, prop.position.z,
      prop.rotation.y));
  }
  if (p.id === 'desk') fixed.add(OL(group(box(1.1, .08, .6, '#a87848', -4.6, .72, 5.05), ...[-.46, .46].flatMap(a => [-.22, .22].map(b => box(.08, .7, .08, '#5a3a26', -4.6 + a, .35, 5.05 + b))), box(.42, .03, .26, '#c9ccd8', -4.75, .78, 5.0), box(.42, .28, .03, '#5a5a6c', -4.75, .92, 5.15, [.25, 0, 0]), box(.2, .06, .26, '#f3e6c4', -4.24, .79, 5.05), cyl(.03, .03, .4, 6, '#3a2a24', -4.6, .95, 5.2)), true));
  const cup = p.id === 'basement' ? deadPhone(p, fixed, scene) : null;
  if (p.id === 'crash') scene.add(at(vegaStand().root, p.x, 0, 3.5, .25));
  if (p.post) fixed.add(OL(group(box(.08, p.sign[1], .08, '#3a2a24', p.sign[0], p.sign[1] / 2, p.sign[2]), box(.5, .06, .34, '#3a2a24', p.sign[0], .03, p.sign[2])), true));
  open.add(pool(p.x, .035, p.z, 1.15, p.col, .3)); bake(open); bake(shut); scene.add(open, shut);
  return { cup, set(yes) { open.visible = yes; shut.visible = !yes; } };
}

const WHALE = { x: -1.2, z: -5.55, rank: 4 };
// ---------- the people who live here ----------
/** Leak night: three buckets, and drops that fall into them. */
function leaks() {
  const spots = [[-2.2, 4.9], [4.6, 3.6], [-7.6, -.4]], drops = [];
  const parts = spots.map(([x, z], i) => {
    const g = group(cyl(.24, .17, .34, 10, '#c9ccd8', x, .17, z), cyl(.21, .21, .02, 10, mat('#4aa8e0', { glow: .5 }), x, .3, z)); OL(g);
    const d = ball(.05, mat('#9fd8ff', { glow: .9 }), x, 6, z, [1, 1.8, 1], 6, 5); d.castShadow = false; drops.push([d, i * .37]); return group(g, d, pool(x, .03, z, .55, '#4aa8e0', .3));
  });
  return { parts, update(t, sfx) { drops.forEach((q, i) => { const k = (t * .8 + q[1]) % 1; if (k < q[2]) sfx('tick', { vol: .05, pitch: .5 + i * .1 }); q[2] = k; q[0].position.y = 6 - 5.7 * k * k; }); } };
}
const FAR = ['polly', 'lemma', 'dot', 'cass']; // small on the screen: fewer corners will do
function addPeople(scene, npcs, rank) {
  const add = (role, key, x, z, ry, o = {}) => {
    const p = detail(FAR.includes(role) ? .35 : .55, () => summon(key, o)); p.root.position.set(x, o.y || 0, z); p.root.rotation.y = ry; p.home = ry; p.role = role;
    scene.add(p.root); npcs[role] = p;
  };
  add('ringA', 'jack', -.72, -1.35, Math.PI / 2 - .15, { pose: 'guard', y: .9 });
  add('ringB', 'nano', .78, -1.35, -Math.PI / 2 + .15, { pose: 'guard', y: .9 });
  add('river', 'river', -6.4, .75, 0, { pose: 'sit', hands: 'bare' });
  add('biglot', 'biglot', 6.4, -2.4, -.25, { pose: 'liftLow' });
  add('moe', 'moe', 5.95, 3.7, Math.PI / 2, { pose: 'guard' });
  add('polly', 'polly', -7.9, -5.25, 0, { pose: 'type', hands: 'bare' });
  add('lemma', 'lemma', 3.3, -5.15, -.2, { pose: 'sit', y: .32 });
  add('cass', 'cass', -8.3, -2.6, 1.15, { pose: 'idle' });
  add('max', 'max', 7.4, 1.0, -1.2, { pose: 'idle' });
  add('dot', 'dot', -4.2, -5.3, .1);
  add('gary', 'gary', 4.35, 1.75, -.7);
  add('vega', 'vega', 2.3, 3.7, -.9, { pose: 'hips' });
  add('lenny', 'lenny', -3.5, 3.0, .7, { pose: 'phone' });
  if (rank < WHALE.rank) return;
  const w = Object.assign(detail(.4, makeWhale), { key: 'whale', role: 'whale', home: .35 }); // he turns up once you are worth his time
  w.root.position.set(WHALE.x, 0, WHALE.z); w.root.rotation.y = .35; w.root.scale.setScalar(.52); scene.add(w.root); npcs.whale = w;
}
const REACH = { river: 2.9, polly: 2.4, dot: 2, ringA: 1.1, ringB: 1.1, whale: 1.2 }, ROPES = { ringA: [-1.3, 3.0], ringB: [1.1, 3.0], whale: [-2.9, -3.6] };
// ---------- small signs over anyone (or anything) with news for you, and the old ticket on the floor
const oldTicket = () => { const m = put(new THREE.PlaneGeometry(.42, .3), fitted(tex(20, 14, x => { x.fillStyle = '#fff6da'; x.fillRect(0, 0, 20, 14); x.fillStyle = '#d8324a'; x.fillRect(0, 0, 20, 3); x.fillStyle = '#8c7a58'; for (let j = 6; j < 13; j += 3) x.fillRect(2, j, 14, 1); }), .9), 0, .28, 0, [-.7, 0, .15]); m.castShadow = false; return group(m, pool(0, .04, 0, .6, '#fff0b0', .55)); };
const SEATED = ['river', 'polly', 'moe', 'lemma', 'ringA', 'ringB']; // these do not turn round to talk

/** What everyone gets up to while you are not talking to them. */
function busyWork(npcs, bag) {
  const { ringA, ringB, moe, biglot, polly, river } = npcs;
  let sparIn = 0, round = 0, hitAt = 0, swing = 0, lifted = null, typed = -1, dealt = -1;
  const spar = sfx => {
    sparIn = 1.1 + Math.random() * 1.3;
    const [a, b] = round++ % 2 ? [ringA, ringB] : [ringB, ringA], big = Math.random() < .35;
    a.play(big ? [['windHook', .22], ['hook', .09, 'in'], ['hook', .12], ['guard', .3]] : [['wind', .13], ['jab', .07, 'in'], ['jab', .08], ['guard',
      .25]]);
    b.play([['guard', big ? .28 : .17], [Math.random() < .5 ? 'block' : big ? 'hit' : 'dodge', .08], [big ? 'hit' : 'block', .16], ['guard', .3]]);
    sfx('jab', { vol: .1, pitch: 1.1 });
  };
  const bagWork = (dt, t, beat, sfx, talking) => {
    const n = beat.beat ?? 0;
    if (!talking && !moe.busy() && n % 2 === 0 && beat.phase < .2) {
      moe.play(n ? [['windHook', .16], ['hook', .08, 'in'], ['hook', .06], ['guard', .26]] : [['wind', .12], ['jab', .07, 'in'], ['jab', .05],
        ['guard', .26]]);
      hitAt = t + (n ? .23 : .18);
    }
    if (hitAt && t > hitAt) { hitAt = 0; swing += 1.6; sfx('jab', { vol: .07, pan: .5, pitch: .7 }); }
    swing = (swing - bag.rotation.z * 26 * dt) * Math.exp(-1.6 * dt); bag.rotation.z += swing * dt;
  };
  return (dt, t, beat, sfx, talkTo) => {
    sparIn -= dt; if (sparIn < 0) spar(sfx);
    bagWork(dt, t, beat, sfx, talkTo === moe);
    const up = (beat.bar || 0) % 2 === 0; if (lifted !== up) { lifted = up; biglot.pose(up ? 'lift' : 'liftLow', 5); }
    const key = Math.floor(t * 7), card = Math.floor(t / 1.9);
    if (key !== typed) { typed = key; if (talkTo !== polly) polly.pose(key % 2 ? 'type' : 'type2', 26); }
    if (card !== dealt) { dealt = card; river.pose(card % 2 ? 'sitDeal' : 'sit', 9); }
  };
}

/** Bake the loose plain meshes of each joint where they hang, so that fuse() can take them too. */
function ownParts(root) {
  const joints = new Map(); root.traverse(o => { if (o.isMesh && o.layers.mask === 1 && !o.material.map && !o.material.transparent && !o.geometry.attributes.glow) joints.set(o.parent, [...joints.get(o.parent) || [], o]); });
  for (const [joint, list] of joints) { const g = new THREE.Group(); joint.add(g); g.add(...list); bake(g); for (const m of [...g.children]) joint.add(m); joint.remove(g); }
}
/** The one shadow lamp hangs over the ring and lights nothing else, so nothing outside the ropes needs to be drawn for it. */
const noShadow = g => g.traverse(o => { if (o.isMesh && !o.userData.casts) o.castShadow = false; });
/** rank: your job. repairs: ids of things bought for the hall. night: effects of tonight's event, see goals.js. */
export function createHall({ hero = 'you1', lit = false, rank = 1, repairs = [], night = {}, save = null } = {}) {
  reseed(9);
  const s = new THREE.Scene(), fixed = new THREE.Group(), npcs = {}, places = {}; s.add(fixed);
  detail(.6, () => buildRoom(fixed, rank)); // the camera never comes near these
  for (const p of PLACES) places[p.id] = { ...p, verb: 'LOOK', open: false, why: '', ...buildPlace(p, s, fixed) };
  noShadow(fixed); bake(fixed);
  const board = tickerBoard(), sign = neonSign(lit), storm = weather(); s.add(board.mesh, ...sign.parts, ...storm.parts);
  const lamps = hangingLamps(rank), upstairs = detail(.5, () => gallery(rank)), wings = moths(), puss = cat('#e08a3a', '#8affc0'); puss.root.position.set(-7.95, .68, 2.7); puss.root.rotation.y = .9;
  s.add(lamps.still, upstairs.all, ...wings.list, puss.root);
  const bag = new THREE.Group(), sack = P.bag('#a8323e'); sack.position.y = -3.2; bag.add(sack); bake(sack); bag.position.set(7.1, 3.2, 3.6);
  const bar = P.barbell(0); bake(bar); s.add(bag, bar);
  const bright = 1.2 + rank * .09; // the gym gets lighter as you rise
  const hemi = new THREE.HemisphereLight('#5a62b8', '#4a2434', bright), dust = specks(60, [-5, 5, 1, 6, -4, 3], ['#ffe9b0'], .03, .6);
  s.add(hemi, spot('#ffe2a8', night.dark ? 26 : 95, [0, 9, -.6], [0, 0, -1.2], .42, true, .3), beam([0, 8.6, -.9], [0, .9, -1.2], .25, 3.1, '#ffdf9a', .1), dust);
  s.add(point('#ffd27a', 24, -6.4, 2.9, 2.2), beam([-6.4, 3.2, 2.2], [-6.4, .9, 2.2], .2, 1.5, '#ffd27a', .16), pool(-6.4, .036, 2.2, 2.4, '#ffb85a', .3), point('#ff6a9a', 10 + rank * 2, 7.6, 3, 1.4), point('#ffc890', 14 + rank * 3, .6, 4.6, 5.6));

  addPeople(s, npcs, rank);
  const you = summon(hero, { pose: 'idle' }), people = [...Object.values(npcs), you], work = busyWork(npcs, bag);
  for (const p of [...people, { root: bag }, { root: upstairs.all }, { root: puss.root }]) if (!p.role?.startsWith('ring')) noShadow(p.root);
  if (npcs.whale) ownParts(npcs.whale.root);
  for (const p of people) fuse(p.root); // each of them in one or two draw calls instead of twenty
  you.root.position.set(-.9, 0, 4.9); you.root.rotation.y = Math.PI; s.add(you.root);
  const arrow = fx(put(new THREE.ConeGeometry(.24, .46, 4), new THREE.MeshBasicMaterial({ color: '#ffcf4a' }), 0, 3, 0, [Math.PI, 0, 0]));
    // over whoever matters next
  const lampYou = point('#ffdcae', night.dark ? 14 : 3.2, 0, 2.6, 0, 7), spotYou = pool(0, .03, 0, .75, '#ffcf4a', .4); s.add(arrow, lampYou, spotYou);
    // so you can always find yourself
  const talk = Object.values(npcs).map(p => {
    const [x, z] = ROPES[p.role] || [p.root.position.x, p.root.position.z];
    return { id: p.role, who: p, verb: 'TALK', x, z, r: REACH[p.role] || 1.55 };
  });
  const round = [...ROUND], square = [...SQUARE], clear = (x, z) => freeOf(square, x, z);
  if (npcs.whale) round.push([WHALE.x, WHALE.z, .7]);
  const mended = new THREE.Group(); s.add(mended);
  for (const id of repairs.filter(k => SPOTS[k])) { // things from the vending machine
    const { x, y = 0, z, ry, hit } = SPOTS[id], g = prop(id); g.position.set(x, y, z); g.rotation.y = ry; mended.add(g);
    if (hit?.r) round.push([x, z, hit.r]);
    if (hit?.half) { const [a, b] = Math.abs(Math.sin(ry)) > .7 ? [...hit.half].sort((p, q) => p - q) : hit.half; square.push([x - a, z - b, x + a, z + b]); }
  }
  noShadow(mended); bake(mended);
  const treats = detail(.6, () => createTreats({ ids: repairs, hero, save, extra })); noShadow(treats.all); s.add(treats.all); round.push(...treats.round); square.push(...treats.square);
  const drips = night.leak ? leaks() : null; if (drips) s.add(...drips.parts);
  const things = [...talk, ...Object.values(places), ...treats.targets];

  const camera = cam(35, [0, 11.6, 14.6], [0, 1.05, -.75]), lean = { x: 0, z: 0, close: 0 };
  let vx = 0, vz = 0, stepAcc = 0, stride = 0, frozen = false, intro = 0;
  const face = (p, x, z, k) => { p.root.rotation.y += turnTo(Math.atan2(x - p.root.position.x, z - p.root.position.z) - p.root.rotation.y) * k; };

  function walk(dt, mx, mz, sfx) {
    const p = you.root.position, m = Math.hypot(mx, mz) || 1, k = 1 - Math.exp(-14 * dt);
    vx = lerp(vx, mx / m * 4.1 * treats.state.pace, k); vz = lerp(vz, mz / m * 4.1 * treats.state.pace, k);
    let nx = clamp(p.x + vx * dt, EDGE.x0, EDGE.x1), nz = clamp(p.z + vz * dt, EDGE.z0, EDGE.z1);
    if (!clear(nx, p.z)) nx = p.x;
    if (!clear(nx, nz)) nz = p.z;
    for (const [cx, cz, r] of round) {
      const dx = nx - cx, dz = nz - cz, d = Math.hypot(dx, dz), R = r + .3;
      if (d < R && d > 1e-4) { nx = cx + dx / d * R; nz = cz + dz / d * R; }
    }
    if (!clear(nx, nz)) { nx = p.x; nz = p.z; }
    nx = clamp(nx, EDGE.x0, EDGE.x1); nz = clamp(nz, EDGE.z0, EDGE.z1);
    const v = Math.hypot(nx - p.x, nz - p.z) / Math.max(dt, .001); p.x = nx; p.z = nz;
    stride = lerp(stride, Math.min(1, v / 4), .3); you.walk(stride);
    if (mx || mz) face(you, p.x + mx, p.z + mz, k);
    stepAcc += v * dt; if (stepAcc > 1.25) { stepAcc = 0; sfx('step', { vol: .5, pan: p.x / 12, pitch: .92 + Math.random() * .16 }); }
  }
  const marks = new Map(), slip = oldTicket(); let slipAt = null; slip.visible = false; s.add(slip);
  /** keys: who has something new to say ('jack'...), and 'desk' for unread post. */
  function setNews(keys) {
    for (const k of [...marks.keys()]) if (!keys.includes(k)) marks.delete(k);
    for (const k of keys) if (!marks.has(k)) marks.set(k, V(0, 0, 0));
  }
  /** The old ticket on the floor: { id, x, z } or null. */
  function setSlip(q) { slip.visible = !!q; slipAt = q && { id: 'slip', label: 'AN OLD TICKET', verb: 'PICK IT UP', x: q.x, z: q.z, r: .9, open: true, col: '#ffe9b0' }; if (q) slip.position.set(q.x, 0, q.z); }
  function markNews(t) {
    for (const [k, m] of marks) {
      const q = npcs[SPAR[k] || k], at = q ? q.root.position : k === 'bidwell' ? places.basement : places.desk;
      m.set(at.x, q ? at.y + (q.height || 2) + .2 : k === 'desk' ? 1.45 : 2.2, k === 'desk' ? 5.1 : at.z);
    }
    if (slipAt) { slip.children[0].position.y = .3 + Math.sin(t * 2.2) * .06; slip.children[0].rotation.z = Math.sin(t * 1.3) * .25; }
  }
  function nearest() {
    const p = you.root.position; let best = 9, found = null;
    if (slipAt && Math.hypot(slipAt.x - p.x, slipAt.z - p.z) < .6) return slipAt; // right on top of it: it wins
    for (const q of slipAt ? [...things, slipAt] : things) { const d = Math.hypot(q.x - p.x, q.z - p.z), k = q.who ? d - .35 : d; if (d < q.r && k < best) { best = k; found = q; } } // people beat machines when it is close
    return found;
  }
  const DANCE = { lenny: 'phone', vega: 'hips', max: 'idle', cass: 'idle' }, danced = new Set();
  /** Disco on: whoever is standing about dances. A gong: everybody jumps. */
  function groove(q, t) {
    const { party, jump } = treats.state, i = people.indexOf(q); q.ground ??= q.root.position.y;
    q.root.position.y = q.ground + (jump > .4 ? Math.sin((1 - jump) / .6 * Math.PI) * .35 : 0) + (party && !SEATED.includes(q.role) ? Math.abs(Math.sin(t * 5.2 + i)) * .09 : 0);
    if (!DANCE[q.role]) return; const step = party ? (Math.floor(t * 1.3 + i * .5) % 2 ? 'cheer' : DANCE[q.role]) : danced.has(q) ? DANCE[q.role] : null;
    if (party) { danced.add(q); q.root.rotation.y += Math.sin(t * 5.2 + i * 2) * .06; } else danced.delete(q);
    if (step && step !== q.step) q.pose(step, 9); q.step = step;
  }
  function moveCrowd(dt, t, phase) {
    const p = you.root.position;
    for (const q of people) {
      const talking = hall.talkTo === q;
      q.talking = talking && hall.speaking; if (q !== you) q.nodBeat = .8;
      if (talking) { if (!SEATED.includes(q.role)) face(q, p.x, p.z, .16); face(you, q.root.position.x, q.root.position.z, .16); }
      else if (q !== you && !q.role.startsWith('ring')) q.root.rotation.y += turnTo(q.home - q.root.rotation.y) * .08;
      if (q !== you && !talking) groove(q, t);
      q.update(dt, t, phase);
    }
    const l = npcs.biglot.handAt(1, V(0, 0, 0)), r = npcs.biglot.handAt(-1, V(0, 0, 0));
    bar.position.copy(l).add(r).multiplyScalar(.5); bar.rotation.y = npcs.biglot.root.rotation.y;
  }
  function markers(t) {
    const p = you.root.position, g = npcs[SPAR[hall.goal] || hall.goal];
    you.root.visible = spotYou.visible = intro < .75; lampYou.position.set(p.x, 2.6, p.z + 1.6); spotYou.position.set(p.x, .03, p.z);
    arrow.visible = !!g && !frozen && intro < .3; if (!g) return;
    arrow.position.copy(g.root.position); arrow.position.y += (g.height || 2) + .55 + Math.abs(Math.sin(t * 4)) * .18; arrow.rotation.y = t * 2.5;
  }
  /** The wide view, leaning a little towards you, closer in a chat. intro 1 = the title shot, low and close to the ring. */
  function moveCamera(dt, t) {
    const p = you.root.position, slow = 1 - Math.exp(-3 * dt);
    lean.x = lerp(lean.x, p.x, slow); lean.z = lerp(lean.z, p.z, slow); lean.close = lerp(lean.close, frozen && hall.talkTo ? 1 : 0,
      1 - Math.exp(-4 * dt));
    const k = intro * intro * (3 - 2 * intro), ox = lean.x * .2, oz = (lean.z - 4.4) * .16, z = lean.close * .13;
    const cx = lerp(ox, p.x, z), cy = lerp(11.6, 1.4, z), cz = lerp(14.6 + oz, p.z, z);
    camera.position.set(lerp(cx, Math.sin(t * .12) * 1.6, k), lerp(cy, 2.7, k), lerp(cz, 9.2, k));
    camera.lookAt(lerp(ox * .9, 0, k), lerp(1.05, 2.75, k), lerp(-.75 + oz, -4, k)); camera.updateMatrixWorld();
  }

  // ---------- signs, notes and the prompt, drawn over the picture so that they are always whole and always readable
  const KEEP = { l: 4, r: 396, t: 38, b: 199 }, spotOf = (v, up = 0) => project(camera, v[0], v[1] + up, v[2]);
  let signs = [], ask = null; // ask: where the prompt was last drawn. Nothing else may sit on it
  const free4 = (x, y, w, h) => !ask || x > ask[0] + ask[2] + 2 || x + w + 2 < ask[0] || y > ask[1] + 24 || y + h + 2 < ask[1];
  /** Where every sign goes this frame: near its door, inside the picture, and clear of the others. */
  function layoutSigns() {
    signs = Object.values(places).filter(p => p.short && p.tag !== false).map(p => {
      const v = SIGN_AT[p.id], [ax, ay] = spotOf(v), w = Math.ceil(width(p.short)) + 11, h = 13;
      return { p, w, h, ax, ay, x: Math.round(clamp(ax - w / 2, KEEP.l, KEEP.r - w)), y: Math.round(clamp(ay - h / 2, KEEP.t, KEEP.b - h)) };
    });
    for (let n = 0; n < 6; n++) for (const a of signs) for (const b of signs) {
      if (a === b || a.ay > b.ay || (a.ay === b.ay && a.p.id > b.p.id)) continue;
      const dx = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + 2, dy = a.y + a.h + 2 - b.y; if (dx > 0 && dy > 0 && dy < 28) { const y = b.y + dy; b.y = Math.min(KEEP.b - b.h, y); a.y -= y - b.y; } // no room below: the upper one gives way
    }
    return signs;
  }
  function drawSign(x, q, t, near) {
    const { p, w, h } = q, c = p.open ? p.col : '#8d84a0', X = q.x, Y = q.y, off = q.ax < X ? -1 : q.ax > X + w ? 1 : 0;
    rect(x, 'rgba(10,6,20,.5)', X + 1, Y + 2, w, h); if (p.open) { x.globalAlpha = near ? .4 : .2 + .05 * Math.sin(t * 2 + X); rect(x, c, X - 2, Y - 2, w + 4, h + 4); x.globalAlpha = 1; }
    rect(x, c, X, Y, w, h); rect(x, p.open ? '#1a1228' : '#2a243a', X + 1, Y + 1, w - 2, h - 2); if (p.open) rect(x, c, X + 1, Y + h - 3, w - 2, 1);
    if (off) for (let i = 0; i < 4; i++) rect(x, c, off > 0 ? X + w + i - 1 : X - i, Y + 3 + i, 1, 7 - i * 2); else { const m = Math.round(clamp(q.ax, X + 5, X + w - 5)); rect(x, c, m - 2, Y + h, 5, 1); rect(x, c, m - 1, Y + h + 1, 3, 1); rect(x, c, m, Y + h + 2, 1, 1); }
    text(x, p.short, X + 6, Y + 9, { col: p.open ? '#fff8e8' : '#a89fbc' });
    if (!p.open) { rect(x, '#7a5030', X - 2, Y + 2, 5, 2); rect(x, '#8a5c38', X + w - 3, Y + h - 4, 5, 2); }
  }
  /** Where a 12 x 14 note may hang without covering a sign: where it was, or the shortest step left, right or up from there. */
  function offSigns(x, y) {
    const over = (a, b) => signs.find(q => a - 3 < q.x + q.w + 2 && a + 15 > q.x - 2 && b - 7 < q.y + q.h + 4 && b + 18 > q.y - 2);
    for (let n = 0, q; n < 4 && (q = over(x, y)); n++) {
      const ways = [[q.x - 18, y], [q.x + q.w + 6, y], [x, q.y - 21]].filter(([a, b]) => a >= 4 && a <= 384 && b >= 38), ok = ways.filter(w => !over(...w));
      const to = (ok.length ? ok : ways).sort((v, w) => Math.hypot(v[0] - x, v[1] - y) - Math.hypot(w[0] - x, w[1] - y))[0]; if (!to) break; [x, y] = to;
    }
    return [x, y];
  }
  /** A folded note on a string of light: this one has something new to say. */
  function drawMark(x, k, v, t, i) {
    let [a, b] = project(camera, v.x, v.y, v.z); const s = k === 'desk' && signs.find(q => q.p.id === k); if (s) { a = s.x + s.w + 11; b = s.y + 18; } // beside the sign, not on it
    const hop = Math.abs(Math.sin(t * 3 + i)), up = Math.round(hop * 4), sq = hop < .12 ? 1 : 0, [mx, my] = offSigns(Math.round(clamp(a, 12, 388)) - 6, Math.round(clamp(b - 17, 38, 180))), X = mx - sq, Y = my - up + sq * 2, w = 12 + sq * 2, h = 14 - sq * 2;
    if (!free4(X, Y, w, h + 2)) return;
    x.globalAlpha = .16; rect(x, '#ffe06a', X - 3, Y - 1, w + 6, h + 2); rect(x, '#ffe06a', X - 1, Y - 3, w + 2, h + 6); x.globalAlpha = 1;
    rect(x, '#2a1030', X - 1, Y, w + 2, h); rect(x, '#2a1030', X, Y - 1, w, h + 2); rect(x, '#ffcf4a', X, Y, w, h); rect(x, '#fff2b0', X, Y, w, 2); rect(x, '#d08a1e', X, Y + h - 2, w, 2);
    rect(x, '#2a1030', X + w / 2 - 3, Y + h, 6, 2); rect(x, '#ffcf4a', X + w / 2 - 2, Y + h, 4, 1); rect(x, '#2a1030', X + w / 2 - 2, Y + h + 2, 4, 1);
    rect(x, '#c0203a', X + w / 2 - 1.5, Y + 3, 3, 5); rect(x, '#c0203a', X + w / 2 - 1.5, Y + 9.5, 3, 2.5);
  }
  /** Top left corner of a prompt w wide for this target. A place that has a sign lends it the spot. */
  function promptAt(q, w) {
    const s = signs.find(k => k.p === q), h = 24; let a, b;
    if (s) { a = s.x + s.w / 2; b = s.y - 3; } else if (q.who) { const v = q.who.headAt(); [a, b] = project(camera, v.x, v.y + .42, v.z); b -= h + (marks.has(q.who.key) ? 23 : 0); } else { [a, b] = project(camera, q.x, q.id === 'slip' ? .7 : 2.3, q.z); b -= h; }
    a = Math.round(clamp(a - w / 2, 5, 394 - w)); b = Math.round(clamp(b, 40, 178)); ask = [a, b, w]; return [a, b];
  }
  function draw(x, t, quiet) {
    if (!hall.target) ask = null; if (intro > .3) return; layoutSigns(); if (quiet) return;
    for (const q of signs) if (q.p !== hall.target && free4(q.x, q.y, q.w, q.h)) drawSign(x, q, t, false);
    [...marks].forEach(([k, v], i) => drawMark(x, k, v, t, i));
  }

  /** Which bit of floor, or which person, is under this point of the picture. */
  function floorAt(x, y) {
    const o = camera.position, d = V(x / 200 - 1, 1 - y / 112.5, .5).unproject(camera).sub(o); if (d.y > -.05 * d.length()) return null;
    const at = h => { const k = (h - o.y) / d.y; return [o.x + d.x * k, o.z + d.z * k]; }, [mx, mz] = at(.9), [fx, fz] = at(0);
    const who = talk.map(q => [Math.hypot(q.x - mx, q.z - mz), q]).sort((a, b) => a[0] - b[0])[0]; if (who && who[0] < .75) return { x: who[1].x, z: who[1].z, id: who[1].id };
    return { x: clamp(fx, EDGE.x0, EDGE.x1), z: clamp(fz, EDGE.z0, EDGE.z1) };
  }

  let rang = 0;
  /** Two short rings, then five quiet seconds. Louder as you get near. */
  function ring(t, sfx) {
    const q = places.basement, k = t % 6.4, on = q.open && hall.ringing && !frozen && (k < .55 || (k > .8 && k < 1.35)), n = Math.floor(t * 13);
    q.cup.rotation.x = on ? Math.sin(t * 60) * .035 : 0; if (!on || n === rang) return;
    rang = n; const p = you.root.position, far = Math.hypot(p.x - q.x, p.z - q.z); sfx('bell', { vol: .03 + .22 * clamp(1 - far / 9), pitch: n % 2 ? 2.3 : 2.05, pan: clamp((q.x - p.x) / 9, -1, 1) });
  }
  const hall = {
    scene: s, camera, npcs, places, you, bg: '#0b0816', grade: night.dark ? { exposure: .74, vignette: .62, sat: .95 } : { exposure: .97 + rank * .036, vignette: .4, sat: 1.12 }, target: null, talkTo: null,
      speaking: false, goal: null, ringing: false,
    place(x, z, ry = 0) { you.root.position.set(x, 0, z); you.root.rotation.y = ry; lean.x = x; lean.z = z; vx = vz = 0; },
    freeze(b) { if (b && !frozen) { vx = vz = stride = 0; you.walk(0); } frozen = b; },
    fixSign: sign.fix, get signLit() { return sign.lit; }, say: board.say, intro(v) { intro = v; }, setNews, setSlip, draw, promptAt, floorAt, get signs() { return layoutSigns(); },
    /** Ask for each place: test(place) returns null if it is open, or a short reason. */
    openPlaces(test) { for (const p of Object.values(places)) { p.why = test(p) || ''; p.open = !p.why; p.verb = p.open ? p.label : 'LOOK';
      p.set(p.open); } },
    update(dt, t, { mx = 0, mz = 0 } = {}, beat = { phase: 0, bar: 0, beat: 0 }, sfx = () => {}) {
      if (!frozen) walk(dt, mx, mz, sfx);
      hall.target = frozen ? null : nearest();
      work(dt, t, beat, sfx, hall.talkTo); moveCrowd(dt, t, beat.phase); markers(t); markNews(t);
      const at_ = you.root.position; treats.update(dt, t, beat, sfx, at_, Math.hypot(vx, vz)); if (treats.state.cat) { const c = treats.state.cat; puss.root.position.set(c.x, .12, c.z); }
      board.update(t); sign.update(dt, t); drips?.update(t, sfx); hemi.intensity = (night.dark ? .7 : bright) + storm.update(dt, t, sfx) * .9;
      lamps.update(t); upstairs.update(t); wings.update(t); puss.update(t);
      dust.rotation.y = Math.sin(t * .07) * .2; dust.position.y = Math.sin(t * .23) * .3;
      moveCamera(dt, t); ring(t, sfx);
    },
  };
  hall.openPlaces(() => 'shut');
  return hall;
}
