// Your notebook: skills, Vega's plan, trophies, what you know about the rivals, the capsule toys and your records.
// It lies open on a table by the window. The writing is drawn flat, on two pages; the photographs are holes cut in the paper, through
// which you see real people standing in front of a painted sheet (see `booth`). Reads the save, changes nothing.
import { THREE, T, W, H, mat, box, cyl, torus, plane, limb, ball, group, at, OL, fx, put, bake, point, sun, specks, rain, fitted, tex, cam, free, lerp } from './kit.js';
import { make, who } from './cast.js';
import { RIVALS } from './rivals.js';
import { text, tape, rect, wrap, width, C } from './hud.js';
import { SKILL_NAMES, TROPHIES, TOYS, hasTrophy, tonight, event, nightOf, collected, filmOf, dataOf, NEED_RANK, trainAt } from './goals.js';
import { chip, toy } from './vending.js';

const TABS = ['SKILLS', 'TONIGHT', 'CUPS', 'RIVALS', 'TOYS', 'RECORDS'], TAB_COL = ['#ffb627', '#6dffb0', '#ffcf4a', '#ff8a9a', '#8fd8ff', '#d9a8ff'];
const PEN = '#27408a', RED = '#b8283c', GREEN = '#147044', PENCIL = '#665a4a', ROWS = 9;
// The open book: two pages either side of the fold, in overlay units. A, B: where the writing starts on each. WIDE: room for a line.
const TOP = 43, LOW = 201, LEFT = 70, FOLD = 229, RIGHT = 388, A = 79, B = 240, WIDE = 141;
// What you have worked out about each rival: one more line every time you fight.
const HABITS = {
  lenny: ['Sweats when his client NEEDS the trade. Go 2 wide and lean.', 'Straightens his tie when the client KNOWS. Go wide, then follow.', 'His patter means nothing at all. Watch his hands.'],
  jack: ['A whole crowd, one price. Everything you hold costs you.', 'Holding too much? Move both prices so they take it off you.', 'Cups his ear when the crowd is keen. Charge more.'],
  nano: ['Your price stays live. A die turns, and she hits the old one.', 'Types just before the news. Fingers on the arrows.', 'A new die moves fair by the die minus 3.5. Lost? Pull it.'],
  moe: ['Gold dice count double or triple. Multiply first, then add.', 'The more is hidden, the wider you go.', 'Rocket face means he usually buys anything. Charge him.'],
  whale: ['One huge order, cut into slices. Each one pushes fair by 1.', 'Water spout: more slices are coming. Get ahead of them.', 'Keep room for his next slice. A full book cannot trade.'],
};
const nameOf = k => who(k)?.name || RIVALS[k]?.name || `THE ${k.toUpperCase()}`;
const RECORD = { arcade_net: 'NET ZERO: SCORE', arcade_stale: 'STALE: SCORE', arcade_phones: 'TWO PHONES: SCORE', roofCrumbs: 'ROOF: CRUMBS', day_zip: 'DAY AT ZIPWHISTLE', day_pon: 'DAY AT PONDERBY', day_bro: 'DAY AT BROLLYWICK', crash: 'BLACK MONDAY 1987', crash98: 'AUTUMN 1998', crash10: '6 MAY 2010', crash20: '20 APRIL 2020', crash21: 'JANUARY 2021' };
const pretty = k => RECORD[k] || String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[._-]+/g, ' ').trim();

const SHORT = { market: 'MARKET', mental: 'SUMS', prob: 'CHANCE', options: 'OPTIONS', stats: 'STATS', bets: 'BETS' };
const NICK = { lenny: 'LEN', jack: 'JACK', nano: 'NANO', moe: 'MOE', whale: 'WHL' }, POSTER = { lenny: '#ffc94a', jack: '#7fd6a0', nano: '#c3a2ff', moe: '#ff9ac0', whale: '#8ebcff' };

// ---------- stickers. Each trophy has its own, 22 x 22 dots: c circle, r rectangle, p shape, l line, t letters.
const o9 = c => ['c', c, 11, 11, 9], sq = c => ['r', c, 3, 3, 16, 16], K = '#2a2030', Wh = '#fffaf0', Go = '#ffc22a', Re = '#e2374f', Bl = '#3a7ae0', Gr = '#2fa36b', Pk = '#ff7aa8', Br = '#8a5a3a', Pu = '#8a55d8', Sk = '#8fd8ff';
const shieldOf = c => ['p', c, 3, 3, 19, 3, 19, 12, 11, 20, 3, 12], starOf = c => ['p', c, 11, 1, 14, 8, 21, 8, 15, 13, 18, 20, 11, 16, 4, 20, 7, 13, 1, 8, 8, 8];
const ICONS = {
  crash3: [['c', Pk, 11, 8, 7], ['p', Pk, 5, 11, 17, 11, 13, 17, 9, 17], ['p', Go, 9, 1.4, 13, 1.4, 14, 15, 8, 15], ['r', Br, 8.5, 18, 5, 3]],
  day1: [['r', Wh, 2, 6, 18, 12], ['l', K, 2, 6, 11, 13, 1.4], ['l', K, 20, 6, 11, 13, 1.4], ['c', Gr, 16, 16, 4.5], ['l', Wh, 14, 16, 15.6, 18, 1.4], ['l', Wh, 15.6, 18, 18.4, 14, 1.4]], day3: [['r', '#c8e020', 2, 3, 5, 9], ['r', '#ffb45a', 8.5, 3, 5, 9], ['r', '#7ab8ff', 15, 3, 5, 9], ['r', Br, 6, 13, 10, 3], ['l', K, 7, 16, 5, 21, 1.6], ['l', K, 15, 16, 17, 21, 1.6]],
  signed: [['r', Br, 5, 2, 12, 18], ['r', '#6a4028', 7, 10, 8, 8], ['r', Go, 7, 5, 8, 3], ['c', Go, 14.5, 12, 1]], first: [['c', Re, 11, 9, 7], ['c', Re, 5, 11, 3], ['r', Wh, 7, 15, 8, 5], ['l', '#ff9aa8', 8, 6, 12, 5, 2]],
  lost: [['c', '#f0c3a0', 11, 11, 9], ['c', Pu, 14.5, 9, 3.5], ['c', K, 14.5, 9, 1], ['c', K, 7, 9, 1.4], ['l', K, 7, 16, 15, 15, 1.4]], comeback: [o9(Sk), ['l', K, 6, 8, 15, 8, 2], ['p', K, 14, 4, 19, 8, 14, 12], ['l', Re, 7, 14, 16, 14, 2], ['p', Re, 8, 10, 3, 14, 8, 18]],
  wins5: [['r', Go, 6, 9, 11, 9], ['l', Go, 7, 3, 7, 10, 2.4], ['l', Go, 10, 1, 10, 10, 2.4], ['l', Go, 13, 2, 13, 10, 2.4], ['l', Go, 16, 4, 16, 10, 2.4], ['l', Go, 3, 9, 7, 14, 3], ['r', Re, 6, 17, 11, 3]], wins15: [['r', Wh, 1, 5, 20, 13], ['c', Re, 5, 9, 1.8], ['c', Re, 11, 9, 1.8], ['c', Re, 17, 9, 1.8], ['c', Re, 5, 14, 1.8], ['c', Re, 11, 14, 1.8], ['c', '#cdbb90', 17, 14, 1.8]],
  wins40: [starOf(Re), ['t', Wh, '40', 9]], lenny3: [['r', K, 6, 1, 10, 20], ['r', Sk, 7, 4, 8, 12], ['l', Re, 3, 4, 19, 18, 3], ['l', Re, 19, 4, 3, 18, 3]], rivals3: [['c', Gr, 5, 8, 4], ['c', Pk, 17, 8, 4], ['c', Go, 11, 13, 6], ['c', K, 9, 12, 1], ['c', K, 13, 12, 1], ['l', K, 9, 16, 13, 16, 1.2]],
  rivals6: [['p', Pu, 11, 1, 18, 17, 4, 17], ['l', Go, 8, 9, 14, 7, 2], ['l', Go, 6, 14, 16, 12, 2], ['c', Pk, 11, 2, 2.4], ['r', Wh, 3, 16, 16, 3]], rivals9: [['r', Bl, 2, 8, 18, 11], ['l', K, 7, 7, 7, 4, 2], ['l', K, 7, 4, 15, 4, 2], ['l', K, 15, 4, 15, 7, 2], ['r', Go, 9, 11, 4, 3], ['r', '#24509a', 2, 12, 18, 1]],
  gradeA: [o9(Gr), ['t', Wh, 'A', 15]], gradeS: [starOf(Go), ['t', K, 'S', 11]], best5: [['p', Re, 5, 1, 11, 11, 17, 1], ['c', Go, 11, 14, 7], ['t', K, '5', 10, 3.4]], rank2: [['p', '#27406e', 4, 3, 9, 2, 11, 6, 13, 2, 18, 3, 18, 20, 4, 20], ['l', Go, 11, 7, 11, 20, 1.4], ['r', Wh, 13, 9, 3, 3]],
  rank4: [o9(Pk), ['r', K, 3, 8, 7, 5], ['r', K, 12, 8, 7, 5], ['r', K, 3, 8, 16, 2], ['l', Wh, 5, 12, 7, 9, 1], ['l', Wh, 14, 12, 16, 9, 1]], rank6: [['r', '#dfe9f7', 3, 2, 16, 18], ['r', Re, 5, 2, 3, 18], ['r', Re, 14, 2, 3, 18], ['c', Go, 6.5, 13, 1.6], ['c', Go, 15.5, 13, 1.6]], rank7: [['r', K, 6, 2, 10, 13], ['r', Re, 6, 11, 10, 3], ['r', K, 1, 15, 20, 3], ['t', Go, '?', 8, -4]],
  'skill-market': [shieldOf(Gr), ['p', Wh, 4, 9, 9, 5, 9, 13], ['p', Wh, 18, 9, 13, 5, 13, 13]], 'skill-mental': [['c', Pk, 7, 9, 5], ['c', Pk, 14, 8, 6], ['c', Pk, 11, 13, 6], ['l', '#c03a78', 11, 3, 11, 18, 1.2], ['l', '#c03a78', 5, 8, 8, 10, 1.2], ['l', '#c03a78', 14, 7, 17, 10, 1.2], ['l', Wh, 13, 13, 17, 16, 2]], 'skill-prob': [sq(Wh), ['c', Re, 7, 7, 1.9], ['c', Re, 15, 7, 1.9], ['c', Re, 11, 11, 1.9], ['c', Re, 7, 15, 1.9], ['c', Re, 15, 15, 1.9]],
  'skill-options': [['l', Br, 11, 20, 11, 11, 3], ['l', Br, 11, 12, 5, 5, 3], ['l', Br, 11, 12, 17, 5, 3], ['c', Gr, 5, 5, 4], ['c', Go, 17, 5, 4]], 'skill-stats': [sq('#dff6ff'), ['l', Bl, 3, 17, 7, 15, 2], ['l', Bl, 7, 15, 11, 5, 2], ['l', Bl, 11, 5, 15, 15, 2], ['l', Bl, 15, 15, 19, 17, 2]], 'skill-bets': [['r', Re, 4, 15, 14, 4], ['r', Wh, 4, 11, 14, 4], ['r', Bl, 4, 7, 14, 4], ['r', Go, 4, 3, 14, 4], ['r', Wh, 9, 4, 4, 2], ['r', Wh, 9, 8, 4, 2]],
  even: [['r', Re, 3, 5, 16, 4], ['l', Br, 5, 9, 3, 20, 2.4], ['l', Br, 9, 9, 8, 20, 2.4], ['l', Br, 13, 9, 14, 20, 2.4], ['l', Br, 17, 9, 19, 20, 2.4]], master: [['c', Bl, 5, 6, 4], ['c', Gr, 11, 4, 4], ['c', Bl, 17, 6, 4], ['c', Go, 5, 6, 1.6], ['c', Go, 11, 4, 1.6], ['c', Go, 17, 6, 1.6], ['p', '#2a4a9a', 9, 20, 13, 20, 12, 9, 10, 9], ['c', '#2a4a9a', 11, 10, 2.6], ['c', Wh, 12, 10, .8]],
  rooms3: [['p', '#f0b088', 9, 2, 13, 2, 18, 15, 4, 15], ['c', '#f0b088', 6, 15, 3.4], ['c', '#f0b088', 16, 15, 3.4], ['c', K, 8, 16, 1.3], ['c', K, 14, 16, 1.3]], rooms6: [['c', Go, 7, 7, 5], ['c', '#6a4a10', 7, 7, 2], ['l', Go, 10, 10, 19, 19, 3], ['l', Go, 16, 16, 19, 13, 2.4], ['l', Go, 13, 13, 16, 10, 2.4]],
  coins100: [['r', Gr, 3, 8, 16, 11], ['r', '#1c6a44', 3, 6, 16, 3], ['r', K, 8, 7, 6, 1], ['c', Go, 11, 3.5, 2.6]], coins300: [['c', Go, 6, 16, 4], ['c', Go, 16, 16, 4], ['c', '#ffdc6a', 11, 15, 4], ['c', Go, 8, 9, 4], ['c', '#ffdc6a', 14, 9, 4], ['c', Go, 11, 4, 3]], plan1: [['r', Wh, 4, 1, 14, 20], ['l', Gr, 6, 6, 8, 8, 2], ['l', Gr, 8, 8, 12, 3, 2], ['l', PENCIL, 7, 12, 15, 12, 1.4], ['l', PENCIL, 7, 16, 13, 16, 1.4]],
  plan7: [['c', Re, 8, 13, 6], ['c', Re, 14, 13, 6], ['l', Br, 11, 8, 12, 3, 2], ['c', Gr, 15, 4, 2.4], ['c', '#ff9aa8', 7, 11, 1.4]], streak3: [['p', '#ff7a2a', 11, 0, 18, 11, 16, 19, 6, 19, 4, 11, 8, 8], ['p', Go, 11, 9, 14, 15, 13, 19, 9, 19, 8, 15]], streak7: [['r', Wh, 3, 4, 16, 16], ['r', Re, 3, 4, 16, 5], ['l', K, 7, 2, 7, 6, 1.6], ['l', K, 15, 2, 15, 6, 1.6], ['t', K, '7', 9, 3.4]],
  film1: [['r', K, 2, 9, 18, 11], ['p', Wh, 2, 5, 19, 1, 20, 5, 3, 9], ['l', K, 7, 8, 8, 3, 2], ['l', K, 13, 7, 14, 2, 2], ['r', Wh, 5, 12, 8, 1.6], ['r', Wh, 5, 16, 11, 1.6]], film10: [['p', Wh, 4, 7, 18, 7, 16, 20, 6, 20], ['p', Re, 7, 7, 10, 7, 10, 20, 8, 20], ['p', Re, 13, 7, 16, 7, 14, 20, 12, 20], ['c', '#ffe9a0', 6, 5, 2.4], ['c', '#ffe9a0', 15, 4, 2.4]],
  repair: [['l', Br, 5, 19, 13, 8, 3], ['p', '#8f95a8', 8, 2, 19, 8, 17, 12, 6, 6]], toys8: [['c', Br, 11, 14, 5], ['c', Br, 4, 9, 2.4], ['c', Br, 9, 5, 2.4], ['c', Br, 14, 5, 2.4], ['c', Br, 18, 9, 2.4]], toys16: [['r', Br, 2, 6, 18, 13], ['r', '#6a4028', 2, 6, 18, 3], ['c', Go, 16, 13, 2], ['l', PENCIL, 7, 3, 9, 1, 1.4], ['l', PENCIL, 11, 3, 13, 1, 1.4]],
  snacks: [['c', '#e8a860', 11, 11, 9], ['c', Pk, 11, 10.5, 7.6], ['c', '#fff0d8', 11, 11, 2.8], ['r', Bl, 6, 7, 2, 1], ['r', Go, 13, 5, 2, 1], ['r', Wh, 15, 12, 2, 1], ['r', Gr, 7, 14, 2, 1]], outfit: [['p', Go, 2, 15, 20, 15, 17, 19, 5, 19], ['r', Pu, 6, 6, 10, 9], ['r', Gr, 6, 11, 10, 3], ['l', Re, 15, 8, 19, 1, 2.4]], loafer: [['c', '#d89048', 6, 11, 5], ['c', '#d89048', 16, 11, 5], ['r', '#d89048', 5, 6, 12, 11], ['l', '#f8d898', 7, 7, 6, 12, 1.6], ['l', '#f8d898', 12, 7, 11, 12, 1.6], ['l', '#f8d898', 17, 7, 16, 12, 1.6]],
  unlucky: [['p', K, 5, 4, 8, 7, 14, 7, 17, 4, 18, 13, 11, 19, 4, 13], ['c', '#8dff6a', 8, 11, 1.5], ['c', '#8dff6a', 14, 11, 1.5], ['c', Pk, 11, 14, 1]], broke: [['c', '#b8a888', 6, 8, 5], ['c', '#b8a888', 16, 8, 5], ['c', '#b8a888', 7, 15, 3], ['c', '#b8a888', 15, 15, 3], ['l', K, 11, 6, 11, 18, 2.4], ['c', Go, 6, 8, 1.6], ['c', Go, 16, 8, 1.6], ['l', K, 10, 5, 8, 2, 1], ['l', K, 12, 5, 14, 2, 1]],
};
const stickers = new Map(), brush = document.createElement('canvas'); brush.width = brush.height = 22;
/** A sticker as a 26 x 26 picture: its shapes snapped to whole dots, with a white (or, not won yet, pencilled) edge. */
function sticker(id, won) {
  const key = id + won; if (stickers.has(key)) return stickers.get(key);
  const x = brush.getContext('2d', { willReadFrequently: true }), dots = new Uint32Array(26 * 26), paint = document.createElement('canvas'); paint.width = paint.height = 26;
  for (const [op, col, ...q] of ICONS[id] || [o9(Go), ['t', K, '!', 11]]) {
    x.clearRect(0, 0, 22, 22); x.fillStyle = x.strokeStyle = '#000'; x.beginPath();
    if (op === 'c') { x.arc(q[0], q[1], q[2], 0, 7); x.fill(); } else if (op === 'r') x.fillRect(...q); else if (op === 'l') { x.lineWidth = q[4]; x.lineCap = 'round'; x.moveTo(q[0], q[1]); x.lineTo(q[2], q[3]); x.stroke(); }
    else if (op === 'p') { for (let i = 0; i < q.length; i += 2) x.lineTo(q[i], q[i + 1]); x.fill(); } else { x.font = `bold ${q[1]}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q[0], 11, 11.6 + (q[2] || 0)); }
    const d = x.getImageData(0, 0, 22, 22).data, c = new THREE.Color(col), to = v => Math.round(v * 255); c.convertLinearToSRGB();
    const v = (255 << 24 | to(c.b) << 16 | to(c.g) << 8 | to(c.r)) >>> 0; for (let i = 0; i < 484; i++) if (d[i * 4 + 3] > 120) dots[(2 + (i / 22 | 0)) * 26 + 2 + i % 22] = v;
  }
  const p = paint.getContext('2d'), img = p.createImageData(26, 26), out = new Uint32Array(img.data.buffer), on = (a, b) => a >= 0 && b >= 0 && a < 26 && b < 26 && dots[b * 26 + a];
  for (let b = 0; b < 26; b++) for (let a = 0; a < 26; a++) {
    let near = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) near ||= on(a + i, b + j);
    const v = on(a, b); out[b * 26 + a] = v ? (won ? v : 0) : near ? (won ? 0xffffffff : (a + b) % 3 ? 0xff8aa0aa : 0) : 0;
  }
  p.putImageData(img, 0, 0); stickers.set(key, paint); return paint;
}

// ---------- the table by the window
const city = () => fitted(tex(256, 96, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#141a4a'); g.addColorStop(.6, '#2c3a8a'); g.addColorStop(1, '#6a4aa0'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 16; i++) { const a = (i * 53 + k * 21) % 250, b = 12 + (i * 7) % 12, t = 18 + k * 22 + (i * 29 + k * 13) % 36; x.fillStyle = ['#26306c', '#141838'][k]; x.fillRect(a, t, b, h); for (let r = t + 3; r < h; r += 5) for (let c = a + 2; c < a + b - 2; c += 4) if ((r * 31 + c * 17 + k * 7) % 13 < 4) { x.fillStyle = ['#ffe08a', '#ff9ac8', '#8fe8ff'][(r + c) % 3]; x.fillRect(c, r, 2, 2); } }
}), 1);
/** The room round the book. Returns the group and what moves in it. */
function table(d) {
  const g = group(), still = group(), wood = mat('#fff', { map: T.planks(['#7a4a30', '#86543a', '#6e402a'], '#3a2018') }), wall = '#4a2a4a', bar = '#241a34';
  g.add(box(26, .4, 9.6, wood, 0, -.2, 1.6), plane(26, 9, city(), 0, 3.4, -8.4));
  still.add(box(26, .5, .4, wall, 0, .55, -4.2), box(26, .16, .9, '#7a4a5a', 0, .86, -4), box(26, 2, .4, wall, 0, 5.6, -4.2)); for (const x of [-9, -5.4, -1.8, 1.8, 5.4, 9]) still.add(box(.16, 5, .16, bar, x, 3, -4.2)); still.add(box(26, .12, .14, bar, 0, 2.9, -4.2));
  // mug, pencils in a tin, tape, a torn ticket, the lamp, two hand wraps
  still.add(OL(group(cyl(.4, .36, .8, 14, '#e2473c', -4.0, .4, 1.75), cyl(.405, .4, .12, 14, '#fff0dc', -4.0, .42, 1.75), cyl(.33, .33, .04, 14, '#2a1610', -4.0, .8, 1.75), torus(.2, .065, '#e2473c', -4.42, .42, 1.95, [0, .5, 0], 10)), true));
  still.add(OL(group(cyl(.34, .3, .8, 10, '#3a9a9a', -5, .4, -1.6), ...[['#ffcf4a', -.12, .1], ['#e2374f', .08, -.12], ['#8fd8ff', .14, .12]].map(([c, a, b]) => limb([-5 + a * .4, .5, -1.6 + b * .4], [-5 + a * 2, 1.5, -1.6 + b], .045, .045, c, 5))), true));
  still.add(OL(group(torus(.3, .12, '#e9dfc6', -3.75, .12, 3.6, [Math.PI / 2, 0, 0], 12), torus(.2, .05, '#a8906a', -3.75, .13, 3.6, [Math.PI / 2, 0, 0], 12)), true));
  still.add(OL(group(limb([-6.2, 0, -2.4], [-6.4, 2.4, -2.6], .07, .07, '#2fa36b', 6), limb([-6.4, 2.4, -2.6], [-4.4, 3.2, -1.6], .07, .07, '#2fa36b', 6), cyl(.18, .72, .7, 12, '#2fa36b', -4.0, 2.95, -1.3, [.25, 0, .5]), ball(.24, mat('#fff0b0', { glow: 2 }), -3.88, 2.7, -1.22, 1, 8, 6), cyl(.6, .66, .12, 12, '#1c6a48', -6.2, .06, -2.4)), true));
  still.add(OL(group(limb([5.35, .07, 1.2], [5.0, .07, 3.4], .07, .07, '#27408a', 6), limb([5.0, .07, 3.4], [4.96, .07, 3.6], .06, .01, '#c9ccd8', 6)), true));
  g.add(bake(still));
  const paper = fitted(tex(64, 40, x => { x.fillStyle = '#f3e6c4'; x.fillRect(0, 0, 64, 40); x.fillStyle = '#d8324a'; x.fillRect(0, 0, 64, 9); x.fillStyle = '#8c7a58'; for (let i = 0; i < 4; i++) x.fillRect(5, 14 + i * 6, 46 - i * 9, 2); for (let i = 0; i < 40; i += 4) { x.clearRect(60 + i % 3, i, 6, 4); } }), 0, { alpha: true });
  g.add(plane(1.35, .85, paper, -4.75, .02, .15, [-Math.PI / 2, 0, .5]));
  const ring = fitted(tex(64, 64, x => { x.strokeStyle = '#3a1c10'; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 26, .5, 6.1); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(36, 30, 22, 2, 4); x.stroke(); }), 0, { alpha: true }); g.add(plane(1.1, 1.1, ring, -3.5, .012, 2.1, [-Math.PI / 2, 0, 0]), plane(1, 1, ring, -5.2, .012, 3.1, [-Math.PI / 2, 0, 2]));
  const wet = rain(110, [-9, 9, 0, 6, -7, -5], '#a8ccff', .6, .6); g.add(wet);
  const puff = tex(16, 16, x => { const s = x.createRadialGradient(8, 8, 0, 8, 8, 8); s.addColorStop(0, '#fff'); s.addColorStop(1, '#000'); x.fillStyle = s; x.fillRect(0, 0, 16, 16); });
  const steam = [0, 1, 2, 3].map(() => { const b = fx(put(new THREE.PlaneGeometry(.7, .8), new THREE.MeshBasicMaterial({ color: '#ffd8c0', map: puff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, 0, [-.55, 0, 0])); g.add(b); return b; });
  return { g, update(t) { wet.position.y = -(t * 6 % 1.4); steam.forEach((b, i) => { const k = (t * .3 + i / 4) % 1; b.position.set(-4 + Math.sin(t + i * 2) * .1, .95 + k * 1.5, 1.7); b.scale.setScalar(.5 + k * .9); b.material.opacity = .34 * Math.sin(Math.PI * k); }); } };
}

export function createNotebook(ctx, { tab: first = 0 } = {}) {
  const { sfx } = ctx, d = dataOf(ctx.save), night = nightOf(), plan = tonight(d, night), on = event(night), have = collected(d), rivals = Object.keys(RIVALS);
  const met = k => (d.wins[k] || 0) + (d.losses[k] || 0), got = t => hasTrophy(d, t), cupsWon = TROPHIES.filter(got).length, records = Object.entries(d.best), skillKeys = Object.keys(SKILL_NAMES), level = k => d.skills[k] || 0;
  const scene = new THREE.Scene(), hot = [], camera = cam(38, [0, 5.4, 8.2], [0, .75, 0]), room = table(d);
  const lamp = point('#ffc27a', 46, -3.7, 2.5, .1), shine = point('#fff0d8', 9, 0, 0, 0, 7);
  scene.add(room.g, new THREE.HemisphereLight('#6a78d8', '#5a3428', 1.5), sun('#8fa8ff', 1.1, [4, 8, -6], [0, 0, 0], 7, 1024), lamp, shine, specks(26, [-6, 5, .4, 4, -3, 4], ['#ffe9b0'], .03, .6));
  // The photo booth floats in front of the camera, square on to it, so that a hole at any place in the paper can look into it.
  const FAR = 4, unit = 2 * FAR * Math.tan(camera.fov * Math.PI / 360) / H, booth = group(); booth.position.copy(camera.position); booth.quaternion.copy(camera.quaternion); scene.add(booth);
  let tab = first, was = first, way = 1, pos = TABS.map((_, i) => i === 2 ? Math.max(0, TROPHIES.findIndex(got)) : 0), sheet = null, figure = null, shown = '', turn = 0, age = 0, hop = 0;
  const count = () => [skillKeys.length, 0, TROPHIES.length, rivals.length, TOYS.length, Math.max(0, records.length - ROWS + 1)][tab], cur = () => pos[tab];
  // the photograph on each page: [x, y, w, h, the colour of the sheet behind]
  const photo = () => [null, [80, 50, 62, 70, '#3a9a8a'], null, [86, 66, 126, 88, POSTER[rivals[pos[3]]]], [262, 62, 98, 72, '#4a9ac8'], [82, 50, 72, 84, '#d8842a']][tab];

  /** Who or what is in the photograph on this page. */
  function subject() {
    if (tab === 1) return 'vega'; if (tab === 4) return have.includes(TOYS[cur()]) ? 'toy' + cur() : 'none'; if (tab === 5) return ctx.hero;
    if (tab === 3) { const k = rivals[cur()]; return met(k) ? (k === 'whale' ? 'toy10' : k) : 'none'; } return '';
  }
  function show() {
    const k = subject(), id = k + tab; if (id === shown) return; shown = id;
    if (sheet) { free(sheet); booth.remove(sheet); } sheet = figure = null; const f = photo(); if (!f) return;
    const [X, Y, w, h, col] = f, dark_ = k === 'none'; sheet = group(); booth.add(sheet); sheet.position.set((X + w / 2 - W / 2) * unit, (H / 2 - Y - h) * unit, -FAR);
    const deep = .75, grow = 1 + deep / FAR, off = [sheet.position.x * deep / FAR, (sheet.position.y + h * unit / 2) * deep / FAR]; // further back looks smaller and nearer the middle: undo that
    const back = plane(w * unit * grow * 1.06, h * unit * grow * 1.06, dark_ ? '#2a2238' : mat(col, { glow: .25 }), off[0], h * unit / 2 + off[1], -deep), floor = plane(w * unit * 1.1, .8, dark_ ? '#1c1628' : mat(col), off[0] / 2, .02, -.35, [-Math.PI / 2 + .1, 0, 0]);
    sheet.add(back, floor); shine.position.copy(booth.localToWorld(new THREE.Vector3(sheet.position.x - .5, sheet.position.y + h * unit * 1.1, -FAR + 1.5))); if (dark_) return;
    const person = !k.startsWith('toy'), tall = person ? tab === 5 ? 1.8 : 1.36 : 1.75; // tall: how much of them fits in the frame
    if (person) { figure = make(k, { pose: tab === 1 ? 'hips' : tab === 5 ? 'fist' : 'guard' }); figure.face(tab === 3 ? 'idle' : 'grin'); } else figure = { root: group(toy(+k.slice(3))), spin: true };
    const s = h * unit / tall; figure.size = s; figure.root.scale.setScalar(s); figure.root.position.set(0, person ? (tab === 5 ? -.62 : tab === 1 ? -.66 : -.8) * s : .06, -.3); sheet.add(figure.root); sheet.traverse(o => { o.castShadow = false; });
  }
  const flip = n => { const to = (n + TABS.length) % TABS.length; if (to === tab) return; was = tab; way = n > tab ? 1 : -1; tab = to; turn = 1; age = 0; sfx('paper'); show(); };
  const go = n => { const to = Math.max(0, Math.min(count() - 1, n)); if (to !== cur()) { pos[tab] = to; hop = 1; sfx('move'); show(); } };
  const leave = () => { ctx.exit(); return true; };
  show();

  // ---------- drawing by hand
  const say = (x, s, a, b, col = PEN, o = {}) => text(x, s, a, b, { f: 'txt', col, ...o }), title = (x, s, X = B) => { const w = text(x, s, X, 58, { f: 'big', col: RED }); for (let i = 0; i < w; i += 2) rect(x, RED, X + i, 61 + (i >> 4) % 2, 2, .5); };
  /** Several lines of writing. Returns where the next line goes. */
  const para = (x, s, X, y, w = WIDE, col = PEN, step = 11.5) => { for (const l of wrap(s, w)) { say(x, l, X, y, col); y += step; } return y; };
  const ink = (x, col, a, b, c, e, w = 1) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(c - a), Math.abs(e - b)) * 2)); x.fillStyle = col; for (let i = 0; i <= n; i++) x.fillRect(Math.round(lerp(a, c, i / n) * 2) / 2, Math.round(lerp(b, e, i / n) * 2) / 2, w, w); };
  const path = (x, col, w, ...q) => { for (let i = 0; i + 3 < q.length; i += 2) ink(x, col, q[i], q[i + 1], q[i + 2], q[i + 3], w); };
  const ringOf = (x, col, X, Y, r, ry = r, w = 1, from = 0, to = 6.5) => { x.fillStyle = col; for (let a = from; a < to; a += .6 / Math.max(r, ry)) x.fillRect(Math.round((X + Math.cos(a) * r) * 2) / 2, Math.round((Y + Math.sin(a) * ry * (1 + a * .006)) * 2) / 2, w, w); };
  const tick = (x, a, b, yes) => { path(x, PEN, 1, a, b - 8, a + 8, b - 9, a + 9, b, a, b + 1, a, b - 8); if (yes) path(x, GREEN, 2, a + 1, b - 5, a + 4, b - 1, a + 12, b - 11); };
  const strip = (x, X, y, w, col = 'rgba(255,236,170,.75)') => { rect(x, col, X, y, w, 7); for (let j = 0; j < 7; j += 2) { rect(x, col, X - 1, y + j, 1, 1); rect(x, col, X + w, y + j, 1, 1); } };
  /** A photograph taped to the page: a white frame round a hole, or a painted square while the page is moving. */
  function frame(x, mine, cap) {
    const [X, Y, w, h, col] = [, [80, 50, 62, 70, '#3a9a8a'], , , [262, 62, 98, 72, '#4a9ac8'], [82, 50, 72, 84, '#d8842a']][mine], low = cap ? 14 : 4;
    rect(x, 'rgba(60,40,30,.35)', X - 2, Y - 2, w + 7, h + low + 5); rect(x, '#fffaf0', X - 4, Y - 4, w + 8, h + low + 4); hole(x, mine, X, Y, w, h, col); if (cap) text(x, cap, X + w / 2, Y + h + 10, { align: 'center', col: C.ink }); strip(x, X + w / 2 - 12, Y - 7, 24);
  }
  const hole = (x, mine, X, Y, w, h, col) => { if (mine === tab) x.clearRect(X, Y, w, h); else rect(x, col, X, Y, w, h); if (mine === tab && shown.startsWith('none')) text(x, '?', X + w / 2, Y + h / 2 + 14, { f: 'big', scale: 4, align: 'center', col: '#8a80a8' }); };
  const row = (x, y, i, X = B, w = WIDE) => { if (i === cur()) { rect(x, 'rgba(255,214,60,.65)', X - 3, y - 9.5, w + 6, 12); rect(x, 'rgba(255,214,60,.65)', X - 5, y - 7, w + 9, 7); } hot.push({ x: X - 4, y: y - 10, w: w + 8, h: 12.5, act: () => go(i) }); };

  // ---------- the six openings: [left page, right page]
  // Where to train each skill, down to the drill by name. An empty notebook sends you to the first drill in the corner.
  const needs = k => NEED_RANK[trainAt(d, k).screen] || 1, train = k => { const to = trainAt(d, k); if (d.rank >= needs(k)) { sfx('confirm'); ctx.go(to.screen, to.args); } else sfx('block', { vol: .4 }); };
  const weak = skillKeys.filter(k => d.rank >= needs(k)).sort((a, b) => level(a) - level(b))[0] || 'market';
  function web(x) {                                         // six skills as a spider's web, inked in as far as you have got
    const X = 149, Y = 101, R = 38, a = i => -Math.PI / 2 + i * Math.PI / 3, at_ = (i, k) => [X + Math.cos(a(i)) * R * k, Y + Math.sin(a(i)) * R * k], loop = k => [0, 1, 2, 3, 4, 5, 6].flatMap(i => at_(i % 6, typeof k === 'number' ? k : k(i % 6)));
    for (const k of [.33, .66, 1]) path(x, k === 1 ? '#a8987a' : '#d6c69e', k === 1 ? 1 : .5, ...loop(k)); for (let i = 0; i < 6; i++) ink(x, '#d6c69e', X, Y, ...at_(i, 1), .5);
    const grow = 1 - (1 - Math.min(1, tab ? 1 : age * 1.8)) ** 3, q = i => Math.max(.05, level(skillKeys[i]) / 100 * grow), pts = loop(q);
    x.fillStyle = 'rgba(58,122,224,.28)'; x.beginPath(); for (let i = 0; i < 12; i += 2) x.lineTo(pts[i], pts[i + 1]); x.fill(); path(x, PEN, 1.5, ...pts);
    skillKeys.forEach((k, i) => { const [p, r] = at_(i, q(i)), [u, v] = at_(i, 1), me = i === cur(), c = Math.cos(a(i)); rect(x, me ? RED : PEN, p - 1.5, r - 1.5, 4, 4); text(x, SHORT[k], u + c * 5, v + (i === 0 ? -5 : i === 3 ? 11 : 3), { align: Math.abs(c) < .1 ? 'center' : c > 0 ? 'left' : 'right', col: me ? RED : PENCIL }); });
  }
  const skills = [x => {
    web(x); const y = 160, none = skillKeys.every(k => !level(k)), n = Math.sin(age * 5) * .6; rect(x, 'rgba(60,40,30,.3)', A, y + 2, 146, 35); rect(x, '#ffe06a', A - 2, y, 146, 35); rect(x, '#f0c848', A - 2, y, 146, 3);
    text(x, `TRAIN NEXT: ${none ? 'ANYTHING' : SKILL_NAMES[weak][0]}`, A + 6, y + 14, { col: RED }); text(x, trainAt(d, weak).go.toUpperCase(), A + 6, y + 27, { col: C.ink }); hot.push({ x: A - 2, y, w: 146, h: 35, act: () => train(weak) }); path(x, RED, 1.5, A + 128 + n, y + 10, A + 139 + n, y + 10, A + 135 + n, y + 6, A + 139 + n, y + 10, A + 135 + n, y + 14);
  }, x => {
    title(x, 'HOW AM I DOING?'); skillKeys.forEach((k, i) => { const y = 77 + i * 13, v = level(k); row(x, y, i); text(x, SKILL_NAMES[k][0], B, y, { col: C.ink }); const X = B + 74, w = 42, n = Math.round(w * v / 100 * Math.min(1, age * 2)); path(x, '#a8987a', .5, X, y - 7, X + w, y - 7, X + w, y, X, y, X, y - 7); for (let j = 0; j < n; j += 2) ink(x, i === cur() ? RED : PEN, X + j, y - 1, X + Math.min(n, j + 3), y - 6.5, 1); text(x, String(Math.round(v)), B + WIDE, y, { align: 'right', col: C.ink }); });
    para(x, SKILL_NAMES[skillKeys[cur()]][1], B, 160, WIDE, GREEN); const k = skillKeys[cur()], ok = d.rank >= needs(k), to = trainAt(d, k).go.toUpperCase(); text(x, ok ? 'TRAIN IT AT' : 'OPENS WHEN YOU GO UP A JOB', B, 185, { col: PENCIL }); text(x, to, B, 196, { col: ok ? RED : PENCIL }); if (width(to) < 112) lifter(x, 372, 199);
  }];
  const lifter = (x, X, Y) => { const u = Math.abs(Math.sin(age * 2)) * 4; ringOf(x, PENCIL, X, Y - 13, 3); path(x, PENCIL, 1, X, Y - 10, X, Y - 4, X - 4, Y + 2); ink(x, PENCIL, X, Y - 4, X + 4, Y + 2); path(x, PENCIL, 1, X, Y - 9, X - 6, Y - 14 - u); ink(x, PENCIL, X, Y - 9, X + 6, Y - 14 - u); ink(x, PENCIL, X - 11, Y - 15 - u, X + 11, Y - 15 - u); rect(x, RED, X - 13, Y - 19 - u, 3, 9); rect(x, RED, X + 11, Y - 19 - u, 3, 9); };
  const bout = (x, X, Y) => {                               // two matchstick boxers
    const u = Math.max(0, Math.sin(age * 4)) * 8; path(x, PENCIL, 1, X - 50, Y - 34, X - 50, Y + 2, X + 50, Y + 2, X + 50, Y - 34); for (const k of [30, 18]) ink(x, '#c8b488', X - 50, Y - k, X + 50, Y - k);
    for (const s of [-1, 1]) { const a = X + s * 16, f = s < 0 ? u : 0; ringOf(x, PENCIL, a + s * u * .3, Y - 28, 4); path(x, PENCIL, 1, a, Y - 24, a, Y - 11, a + s * 6, Y); ink(x, PENCIL, a, Y - 11, a - s * 5, Y); ink(x, PENCIL, a, Y - 20, a - s * (8 + f), Y - 22); ringOf(x, s < 0 ? PEN : RED, a - s * (10 + f), Y - 22, 2.5, 2.5, 2); }
  };
  const nightly = [x => {
    frame(x, 1, 'NANA'); text(x, 'NIGHTS', 184, 58, { align: 'center', col: PENCIL }); text(x, 'IN A ROW', 184, 69, { align: 'center', col: PENCIL });
    text(x, String(plan.streak), 184, 101, { f: 'big', scale: 3, align: 'center', col: RED }); for (let i = 0; i < Math.min(10, plan.streak); i++) { const a = 158 + i * 5 + (i > 4 ? 6 : 0); if (i % 5 === 4) ink(x, PEN, a - 21, 121, a - 2, 110); else ink(x, PEN, a, 110, a + 1, 121); } if (!plan.streak) text(x, 'STARTS NOW', 184, 119, { align: 'center', col: PENCIL });
    const lines = wrap(on ? on.line : 'No event tonight. Just you, the rain and the sums.', 128), h = 19 + lines.length * 11; const y = 197 - h; rect(x, 'rgba(60,40,30,.3)', A + 2, y + 2, 138, h); rect(x, on ? '#ffd24a' : '#e6d6ac', A - 1, y, 139, h); for (let i = 0; i < 139; i += 6) rect(x, '#f6ebcb', A - 1 + i, y + h - 2 + (i % 4) / 2, 3, 2);
    text(x, on ? `TONIGHT: ${on.name}` : 'A QUIET ONE', A + 4, y + 11, { col: RED }); lines.forEach((s, i) => say(x, s, A + 4, y + 22 + i * 11, C.ink));
  }, x => {
    title(x, "VEGA'S PLAN"); let y = 78; for (const t of plan.tasks) { tick(x, B, y, t.done); const from = y; y = para(x, t.text, B + 16, y, WIDE - 16, t.done ? PENCIL : PEN); if (t.done) wrap(t.text, WIDE - 16).forEach((s, i) => ink(x, PENCIL, B + 15, from - 3 + i * 11.5, B + 17 + width(s, 'txt'), from - 4 + i * 11.5)); y += 5; }
    para(x, plan.complete ? `All done! ${plan.bonus} coins, from the biscuit tin.` : `All ${plan.tasks.length} done: ${plan.bonus} extra coins.`, B, Math.max(y + 2, 176), WIDE - 16, plan.complete ? GREEN : RED);
    ringOf(x, PENCIL, 374, 53, 7, 7, 1, .9, 5.6); ringOf(x, PENCIL, 378, 52, 6, 6, 1, 1.7, 4.9); text(x, 'z', 360, 57, { f: 'txt', col: PENCIL });
  }];
  const cups = [x => {
    TROPHIES.forEach((t, i) => { const X = LEFT + 5 + (i % 7) * 21.5, y = 45 + Math.floor(i / 7) * 21.8, won = got(t), me = i === cur(); if (me) { ringOf(x, RED, X + 11.5, y + 11.5, 12.5, 11.5, 1.5); }
      const s = me ? 24 + hop * 3 : 22; x.drawImage(sticker(t.id, won), 0, 0, 26, 26, X + 11.5 - s / 2, y + 11.5 - s / 2, s, s); if (!won) text(x, t.secret ? '?' : '', X + 11.5, y + 15, { align: 'center', col: PENCIL }); hot.push({ x: X, y, w: 21, h: 21, act: () => go(i) }); });
  }, x => {
    const t = TROPHIES[cur()], won = got(t), hid = t.secret && !won; title(x, `TROPHIES ${cupsWon}/${TROPHIES.length}`); const s = 72 + hop * 8, X = 310, Y = 104; if (won) for (let i = 0; i < 12; i++) { const a = i * .5236 + age * .25; ink(x, '#ffb627', X + Math.cos(a) * 42, Y + Math.sin(a) * 36, X + Math.cos(a) * 48, Y + Math.sin(a) * 40, 1.5); }
    x.drawImage(sticker(t.id, won), X - s / 2, Y - s / 2, s, s); if (!won && !hid) rect(x, '#f8eed0', X - 22, Y - 6, 44, 13); if (!won) text(x, hid ? '?' : 'NOT YET', X, Y + (hid ? 10 : 4), { align: 'center', f: hid ? 'big' : 'cap', scale: hid ? 3 : 1, col: PENCIL });
    let y = 156; for (const l of wrap(hid ? '? ? ?' : t.name, WIDE, 'cap').slice(0, 2)) { text(x, l, X, y, { align: 'center', col: won ? RED : C.ink }); y += 11; } y += 2; for (const l of wrap(hid ? 'A secret one. Keep being strange.' : t.line[0].toUpperCase() + t.line.slice(1), WIDE)) { say(x, l, X, y, GREEN, { align: 'center' }); y += 11; }
  }];
  const people = [x => {
    const k = rivals[cur()], n = met(k), col = POSTER[k]; rect(x, 'rgba(60,40,30,.35)', 80, 49, 143, 148); rect(x, n ? col : '#cbbd98', 77, 46, 143, 148); rect(x, C.ink, 80, 49, 137, 13); 
    rivals.forEach((r, i) => { const X = 83 + i * 26.6, m = met(r), me = i === cur(); if (me) rect(x, '#fff7e2', X - 1.5, 49, 27, 13); rect(x, m ? POSTER[r] : '#8a80a0', X, 50.5, 24, 10); text(x, m ? NICK[r] : '?', X + 12, 58.5, { align: 'center', col: C.ink }); hot.push({ x: X - 1, y: 47, w: 26, h: 16, act: () => go(i) }); });
    rect(x, C.ink, 84, 64, 130, 92); hole(x, 3, 86, 66, 126, 88, n ? col : '#2a2238'); const name = n ? nameOf(k) : '? ? ?'; text(x, name, 149, 171, { f: 'big', col: C.ink, align: 'center' }); text(x, n ? who(k)?.role || '' : 'NOT MET YET', 149, 181, { align: 'center', col: '#4a2a3a' });
    text(x, `WON ${d.wins[k] || 0}`, 84, 191, { col: '#0f5a36' }); text(x, `LOST ${d.losses[k] || 0}`, 214, 191, { align: 'right', col: '#9a1830' }); for (const [a, b] of [[80, 49], [216, 49], [80, 191], [216, 191]]) rect(x, '#fff7e2', a - 1, b - 1, 3, 3);
    if (d.wins[k]) { x.save(); x.translate(196, 74); x.rotate(-.25); text(x, 'BEAT', 0, 6, { f: 'big', col: Re, out: '#fff7e2', align: 'center' }); x.restore(); } strip(x, 88, 43, 20); strip(x, 190, 43, 20);
  }, x => {
    const k = rivals[cur()], n = met(k), all = HABITS[k] || []; title(x, 'KNOW THEM'); let y = 75; if (!n) y = para(x, 'Never fought. No notes. Bit scared.', B, y, WIDE, PENCIL);
    all.slice(0, n).forEach(h => { ringOf(x, RED, B + 3, y - 4, 2, 2, 1.5); y = para(x, h, B + 9, y, WIDE - 7, PEN, 10.9); y += 2; }); if (n < all.length && y < 178) para(x, n ? 'Fight again to learn more.' : 'Fight them once and I will know one thing.', B, y + 1, WIDE, PENCIL); if (n < 2) bout(x, 312, 190);
  }];
  const paw = (x, X, Y, c = '#c8b488') => { rect(x, c, X, Y, 5, 4); rect(x, c, X - 2, Y - 3, 2, 2); rect(x, c, X + 1.5, Y - 4, 2, 2); rect(x, c, X + 5, Y - 3, 2, 2); };
  const toys = [x => {
    title(x, `DESK ZOO ${have.length}/${TOYS.length}`, A); TOYS.forEach((t, i) => { const a = A + (i % 4) * 35, b = 66 + (i >> 2) * 32, yes = have.includes(t), me = i === cur(); rect(x, 'rgba(60,40,30,.25)', a + 1, b + 1, 32, 29); rect(x, me ? RED : '#a8987a', a - 1, b - 1, 32, 29); rect(x, yes ? ['#bfe6d8', '#ffd9a8', '#d8ccff', '#ffc8d8'][(i + (i >> 2)) % 4] : '#dccda0', a, b, 30, 27); if (yes) paw(x, a + 12, b + 9, PEN); text(x, yes ? String(i + 1) : '?', a + 15, b + (yes ? 24 : 18), { align: 'center', col: yes ? PEN : PENCIL }); hot.push({ x: a, y: b, w: 32, h: 30, act: () => go(i) }); });
  }, x => {
    const t = TOYS[cur()], yes = have.includes(t); frame(x, 4, `No. ${cur() + 1}`); text(x, yes ? t.name : 'STILL IN THE MACHINE', 310, 163, { align: 'center', col: RED }); let y = 176; for (const l of wrap(yes ? t.line : 'Eight coins a turn, never the same one twice.', WIDE)) { say(x, l, 310, y, PEN, { align: 'center' }); y += 11; } paw(x, 246, 66); paw(x, 252, 80); paw(x, 244, 94); paw(x, 374, 116); paw(x, 380, 130);
  }];
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0), best = [x => {
    frame(x, 5, 'ME, 2AM'); [['WON', sum(d.wins), '#147044'], ['LOST', sum(d.losses), RED]].forEach(([s, n, c], i) => { text(x, s, 194, 62 + i * 40, { align: 'center', col: PENCIL }); text(x, String(n), 194, 86 + i * 40, { f: 'big', scale: 2, align: 'center', col: c }); });
    para(x, filmOf(d).length ? `${filmOf(d).length} mistakes on film, waiting to be watched.` : 'No mistakes on film. Suspicious.', A, 168, WIDE, GREEN); path(x, PENCIL, 1, 168, 148, 178, 143, 184, 146, 196, 134, 203, 138, 216, 126, 211, 126, 216, 126, 216, 131);
  }, x => {
    title(x, 'PERSONAL BESTS'); if (!records.length) { const y = para(x, 'Nothing yet. This page is very clean. Too clean.', B, 78); ringOf(x, '#cdbb90', 310, y + 34, 22, 18); text(x, '0', 310, y + 42, { f: 'big', scale: 2, align: 'center', col: '#cdbb90' }); }
    records.slice(cur(), cur() + ROWS).forEach(([k, v], i) => { const y = 77 + i * 13; text(x, RIVALS[k] ? `${nameOf(k)}: GRADE` : pretty(k), B, y, { col: C.ink }); text(x, String(Number.isFinite(v) ? Math.round(v * 10) / 10 : v), B + WIDE, y, { align: 'right', col: RED }); for (let j = 0; j < WIDE; j += 4) rect(x, '#cdbb90', B + j, y + 2, 2, .5); });
    if (records.length && records.length < 6) for (const [X, h, n] of [[266, 16, '2'], [296, 26, '1'], [326, 10, '3']]) { path(x, PENCIL, 1, X, 192, X, 192 - h, X + 30, 192 - h, X + 30, 192, X, 192); text(x, n, X + 15, 190, { align: 'center', col: PENCIL }); if (n === '1') { const u = Math.abs(Math.sin(age * 3)) * 3; ringOf(x, PENCIL, X + 15, 152 - u, 3); path(x, PENCIL, 1, X + 15, 155 - u, X + 15, 161 - u, X + 11, 165 - u); ink(x, PENCIL, X + 15, 161 - u, X + 19, 165 - u); path(x, PENCIL, 1, X + 9, 151 - u, X + 15, 157 - u, X + 21, 151 - u); } }
    if (count() > 1) text(x, `${cur() + 1}/${count()}`, B, 197, { col: PENCIL });
  }];
  const PAGES = [skills, nightly, cups, people, toys, best], STAIN = [null, null, [192, 188], null, null, null];

  // ---------- the book itself
  const quad = (x, col, ...q) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < q.length; i += 2) x.lineTo(q[i], q[i + 1]); x.fill(); };
  function book(x) {
    quad(x, 'rgba(12,6,20,.45)', LEFT - 8, TOP + 6, RIGHT + 7, TOP + 6, 400, LOW + 10, LEFT - 14, LOW + 10); quad(x, '#7a1c34', LEFT - 4, TOP - 3, RIGHT + 4, TOP - 3, RIGHT + 9, LOW + 6, LEFT - 9, LOW + 6); quad(x, '#a8324a', LEFT - 9, LOW + 4, RIGHT + 9, LOW + 4, RIGHT + 9, LOW + 6, LEFT - 9, LOW + 6);
    for (let i = 3; i > 0; i--) { const c = i % 2 ? '#cdb98a' : '#e6d6ac'; quad(x, c, LEFT - i, TOP, FOLD, TOP, FOLD, LOW + i, LEFT - i * 1.6, LOW + i); quad(x, c, FOLD, TOP, RIGHT + i, TOP, RIGHT + i * 1.6, LOW + i, FOLD, LOW + i); }
  }
  function leaf(x, side, n) {                               // the paper of one page and what is written on it
    const X = side ? FOLD : LEFT, w = side ? RIGHT - FOLD : FOLD - LEFT; rect(x, side ? '#f8eed0' : '#f3e7c6', X, TOP, w, LOW - TOP); for (let y = TOP + 22; y < LOW - 3; y += 11.5) rect(x, 'rgba(70,110,170,.16)', X, y, w, .5); if (side) rect(x, 'rgba(210,60,80,.35)', X + 7, TOP, .5, LOW - TOP);
    if (STAIN[n] && side === (STAIN[n][0] > FOLD ? 1 : 0)) { ringOf(x, 'rgba(130,80,40,.2)', ...STAIN[n], 17, 17, 1.5, .4, 6); ringOf(x, 'rgba(130,80,40,.12)', STAIN[n][0] + 2, STAIN[n][1] - 1, 15, 15, 1, 2, 5); }
    PAGES[n][side](x);
    const s = side ? 1 : -1; [.26, .17, .1, .05].forEach((a, i) => rect(x, `rgba(70,40,50,${a})`, side ? FOLD + i * 3 : FOLD - 3 - i * 3, TOP, 3, LOW - TOP));
    if (side) { quad(x, '#7a1c34', RIGHT - 9, LOW, RIGHT, LOW - 9, RIGHT, LOW); quad(x, '#d9c89a', RIGHT - 9, LOW, RIGHT, LOW - 9, RIGHT - 8, LOW - 8); }
  }
  function flap(x, p) {                                     // the page in the air. p: 0 on the side it comes from, 1 on the side it lands
    const k = Math.cos(p * Math.PI) * way, w = k * (RIGHT - FOLD), up = Math.sin(p * Math.PI) * 15, X = FOLD + w; quad(x, 'rgba(30,14,30,.22)', FOLD, TOP, X + 10 * Math.sign(w), TOP + 4, X + 10 * Math.sign(w), LOW, FOLD, LOW);
    quad(x, k > 0 ? '#e9dab0' : '#fbf3da', FOLD, TOP, FOLD + w * .5, TOP - up * .8, X, TOP - up, X, LOW - up * .4, FOLD + w * .5, LOW - up * .6, FOLD, LOW); for (let i = 1; i < 12; i++) ink(x, 'rgba(70,110,170,.25)', FOLD, TOP + 10 + i * 11.5, X, TOP + 10 + i * 11.5 - up * .7, .5);
    for (let i = 2; i < 11; i += 1 + i % 2) for (let j = 1; j < 8 - i % 3; j++) ink(x, 'rgba(39,64,138,.4)', FOLD + w * j * .11, TOP + 7 + i * 11.5 - up * j * .08, FOLD + w * (j * .11 + .07), TOP + 6 + i * 11.5 - up * j * .085, 1.5); // writing showing through
  }
  /** Lamplight on the left, shadows of the window bars and of the rain across the paper. */
  function light(x, t) {
    const g = x.createRadialGradient(90, 20, 20, 150, 60, 330); g.addColorStop(0, 'rgba(255,190,90,.2)'); g.addColorStop(.45, 'rgba(255,190,90,0)'); g.addColorStop(1, 'rgba(40,20,80,.34)'); x.fillStyle = g; for (const [a, b, w, h] of lit()) x.fillRect(a, b, w, h);
  }
  function lit() { const f = photo(), T0 = TOP, all = [LEFT, T0, RIGHT - LEFT, LOW - T0]; if (!f) return [all]; const [X, Y, w, h] = f; return [[LEFT, T0, RIGHT - LEFT, Y - T0], [LEFT, Y, X - LEFT, h], [X + w, Y, RIGHT - X - w, h], [LEFT, Y + h, RIGHT - LEFT, LOW - Y - h]]; }
  return {
    scene, camera, bg: '#140e20', grade: { exposure: 1.15, vignette: .3 }, hot, confirm: () => (tab ? flip(tab + 1) : train(skillKeys[cur()])), back: leave,
    press(code) {
      const s = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[code], v = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code], n = /^Digit([1-6])$/.exec(code); if (n) { flip(n[1] - 1); return true; }
      const cols = tab === 2 ? 7 : tab === 4 ? 4 : 0; // sheets of things: arrows walk about on them, and turn the page at the edge
      if (cols && (s || v)) { const to = cur() + (s || v * cols), inside = to >= 0 && to < count(); if (s && inside && Math.floor(to / cols) === Math.floor(cur() / cols)) go(to); else if (s) flip(tab + s); else if (inside) go(to); return true; }
      if (s) flip(tab + s); if (v) go(cur() + v); return !!(s || v);
    },
    update(dt, t, beat) {
      age += dt; turn = Math.max(0, turn - dt * 3.2); hop = Math.max(0, hop - dt * 6); room.update(t); lamp.intensity = 46 + Math.sin(t * 11) * 1.5; if (!figure) return;
      if (figure.spin) figure.root.rotation.y = Math.sin(t * .9) * .7; else { figure.nodBeat = .7; const s = figure.size; figure.update(dt, t, beat.phase); figure.root.scale.setScalar(s); }
    },
    draw(x, t) {
      hot.length = 0; const w = 52; book(x);
      TABS.forEach((s, i) => { const a = LEFT + 2 + i * (w + 1), up = i === tab ? 0 : 3; rect(x, 'rgba(12,6,20,.4)', a + 2, 28 + up, w, 15 - up); rect(x, TAB_COL[i], a, 27 + up, w, TOP - 27 - up); rect(x, 'rgba(255,255,255,.4)', a, 27 + up, w, 1); if (i !== tab) rect(x, 'rgba(30,16,40,.28)', a, 27 + up, w, TOP - 27 - up); text(x, s, a + w / 2, 39, { align: 'center', col: C.ink }); hot.push({ x: a, y: 26, w, h: 17, act: () => flip(i) }); });
      const p = 1 - turn, e = p * p * (3 - 2 * p); leaf(x, 0, turn && way > 0 ? was : tab); leaf(x, 1, turn && way < 0 ? was : tab); if (turn) flap(x, e); else light(x, t);
      tape(x, 'PRIVATE. MOSTLY.', 393, 6, { align: 'right' });
      let k = 70; k += chip(x, hot, 'LEFT RIGHT', 'PAGE', k, 206, () => flip(tab + 1), '#d9cfee') + 4; if (count() > 1) k += chip(x, hot, 'UP DOWN', 'LOOK', k, 206, () => go((cur() + 1) % count()), '#d9cfee') + 4; if (tab === 0) chip(x, hot, 'ENTER', 'TRAIN IT', k, 206, () => train(skillKeys[cur()]), '#ffe06a'); chip(x, hot, 'Q', 'CLOSE', 342, 206, leave, '#d9cfee');
    },
  };
}
