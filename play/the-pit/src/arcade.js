// The arcade: three cabinets in a neon corner, looked after by Dot. Choose one, the camera dives into the screen, and the game
// fills it as flat pixel art. The rules are in arcade-rules.js; this file is the room, the drawing, the sound and the menus.
import { THREE, mat, box, plane, cyl, limb, ball, sun, point, specks, cam, project, bake, pool, beam, tex, fitted, OL, group, lerp, clamp, W, H } from './kit.js';
import { make, summon } from './cast.js';
import { neon, stool, crate } from './props.js';
import { text, width, wrap, rect, dark, bar, key, C, FINE } from './hud.js';
import { TOUCH } from './touch.js';
import * as A from './arcade-rules.js';

const { signed } = A, ORDER = ['net', 'stale', 'phones'], X = i => i * 1.74 - 2.5, SCREEN = [1.62, -.52]; // height and depth of a screen
const GOLD = ['#fffbe0', '#ffe06a', '#ff9a3a'], ICE = ['#ffffff', '#a5e6ff', '#ff9a4a'], CRUST = ['#fff4d0', '#ffcf5a', '#f08a3a'];

// ---------- small drawing helpers
/** Anything that does not move is painted once, at two dots a unit, and kept. The list of names is short and fixed, so it cannot grow. */
const kept = new Map();
function once(name, w, h, paint, solid = false) {
  let c = kept.get(name); if (!c) { c = document.createElement('canvas'); c.width = w * FINE; c.height = h * FINE; const x = c.getContext('2d', { alpha: !solid }); x.scale(FINE, FINE); paint(x); kept.set(name, c); }
  return c;
}
/** A whole painted backdrop, 8 units bigger on every side so that a shake never shows the edge. */
function backdrop(x, name, paint) {
  x.imageSmoothingEnabled = false; x.drawImage(once(name, W + 16, H + 16, y => { y.translate(8, 8); paint(y); }, true), -8, -8, W + 16, H + 16);
}
/** Pixel art from strings: each letter is a colour in `pal`, a space is see-through. */
const stamps = new WeakMap();
function art(x, rows, pal, X0, Y0, s = 1, flip = false) {
  let mine = stamps.get(rows); if (!mine) stamps.set(rows, mine = new Map());
  const id = JSON.stringify(pal) + flip; let c = mine.get(id);
  if (!c) {
    c = document.createElement('canvas'); c.width = Math.max(...rows.map(r => r.length)); c.height = rows.length; const y = c.getContext('2d');
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (pal[row[i]]) rect(y, pal[row[i]], flip ? c.width - 1 - i : i, j, 1, 1); }); mine.set(id, c);
  }
  x.imageSmoothingEnabled = false; x.drawImage(c, X0, Y0, c.width * s, c.height * s);
}
/** Bands of colour from top to bottom, with a few rows of dots where two bands meet. */
function sky(x, cols, Y0, Y1) {
  const n = cols.length, h = (Y1 - Y0) / n; cols.forEach((c, i) => rect(x, c, -8, Y0 + i * h, W + 16, h + 1));
  for (let i = 1; i < n; i++) for (let r = 0; r < 6; r++) { // the lower colour thins out as it climbs into the one above
    const y = Math.round(Y0 + i * h) - 1 - r, gap = [1, 2, 2, 4, 4, 8][r]; x.fillStyle = cols[i]; for (let a = -8 + (r % 2) * gap; a < W + 8; a += gap * 2) x.fillRect(a, y, gap > 1 ? 1 : 1, 1);
  }
}
const noise = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }; // the same "random" number for the same i, every time
/** A plate to put words on: dark, bevelled, with a coloured lip. */
function plate(x, X0, Y0, w, h, edge, fill = 'rgba(9,8,26,.86)') {
  rect(x, 'rgba(0,0,0,.35)', X0 + 1.5, Y0 + 2, w, h); rect(x, edge, X0 + 1, Y0, w - 2, h); rect(x, edge, X0, Y0 + 1, w, h - 2);
  rect(x, '#0a0920', X0 + 1, Y0 + 1, w - 2, h - 2); rect(x, fill, X0 + 1, Y0 + 1, w - 2, h - 2); rect(x, 'rgba(255,255,255,.12)', X0 + 1, Y0 + 1, w - 2, 1);
}
const lit = (x, X0, Y0, r, col, a = .5) => { const g = x.createRadialGradient(X0, Y0, 0, X0, Y0, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; rect(x, g, X0 - r, Y0 - r, r * 2, r * 2); x.globalAlpha = 1; };
/** Key chips with what they do, centred on X0. */
function chips(x, list, X0, Y0, col = '#fff') {
  if (TOUCH.on) return void list.forEach(([c, s]) => TOUCH.chip(c, s.replace('CATCH THE COFFEE', 'TRAY')));
  let k = Math.round(X0 - (list.reduce((a, [c, s]) => a + width(c) + 7 + 4 + width(s) + 10, 0) - 10) / 2);
  for (const [c, s] of list) { k += key(x, c, k, Y0) + 4; k += text(x, s, k, Y0 + 9, { col }) + 10; }
}
const HEART = [' rr rr ', 'rwrrrrr', 'rrrrrrr', ' rrrrr ', '  rrr  ', '   r   '];
const lives = (x, n, X0, Y0, col = '#ff4a6a', off = '#3a3350', t = 0) => {
  for (let i = 0; i < 3; i++) art(x, HEART, i < n ? { r: col, w: off === GHOST ? col : '#ffd0da' } : { r: off, w: off }, X0 + i * 10, Y0 + (n === 1 && i === 0 && Math.sin(t * 9) > .3 ? -1 : 0)); // the last one beats
};
const DOTFACE = ['  o       ', '  k       ', 'ssssssssss', 'sggggggggs', 'sgcggggcgs', 'sgcggggcgs', 'sggggggggs', 'sggccccggs', 'sggggggggs', 'ssssssssss', '  kkkkkk  '];
const DOTPAL = { o: '#ff7a3a', k: '#4a4658', s: '#d8cdb4', g: '#0a2a22', c: '#6dffb0' };

/** Sparks, scraps of paper, rings, floating numbers, shaking and flashes, shared by the three games. `skin` is the game they belong to. */
function createJuice(skin) {
  const j = { parts: [], rings: [], pops: [], shake: 0, flash: 0, flashCol: '#fff', banner: null };
  j.burst = (X0, Y0, col, n = 10, v = 70, kind = 'spark') => {
    const cols = [].concat(col);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (.3 + Math.random()); j.parts.push({ kind, x: X0, y: Y0, vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * .5, t: (kind === 'spark' ? .4 : .8) + Math.random() * .4, col: cols[i % cols.length], a: Math.random() * 6 }); }
    if (j.parts.length > 260) j.parts.splice(0, j.parts.length - 260);
  };
  j.ring = (X0, Y0, col, r = 30) => j.rings.push({ x: X0, y: Y0, col, r, t: 0 });
  j.pop = (s, X0, Y0, col = '#fff', f = 'cap', life = 1, back = false) => { const w = width(s, f) / 2 + 4; j.pops.push({ s, x: clamp(X0, w, W - w), y: Y0, col, f, t: 0, life, back }); };
  j.hit = (shake, flash = 0, col = '#fff') => { j.shake = Math.max(j.shake, shake); j.flash = Math.max(j.flash, flash); j.flashCol = col; };
  j.say = (a, b = '', secs = 1.8) => { j.banner = { a, b, t: 0, secs }; };
  j.step = dt => {
    j.shake = Math.max(0, j.shake - dt * 16); j.flash = Math.max(0, j.flash - dt * 2.6);
    for (const p of j.parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind === 'spark') p.vy += 220 * dt; else { p.vx *= 1 - 3 * dt; p.vy += (46 - p.vy) * 2.6 * dt; p.x += Math.sin(p.t * 9 + p.a) * 26 * dt; } } // paper and feathers float
    j.parts = j.parts.filter(p => p.t > 0); for (const p of j.pops) p.t += dt; j.pops = j.pops.filter(p => p.t < p.life); for (const r of j.rings) r.t += dt; j.rings = j.rings.filter(r => r.t < .35);
    if (j.banner && (j.banner.t += dt) > j.banner.secs) j.banner = null;
  };
  j.over = x => {
    for (const r of j.rings) { const k = 1 - (1 - r.t / .35) ** 3, d = r.r * k; x.globalAlpha = 1 - r.t / .35; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; rect(x, r.col, Math.round(r.x + Math.cos(a) * d) - 1, Math.round(r.y + Math.sin(a) * d) - 1, 3, 3); } x.globalAlpha = 1; }
    for (const p of j.parts) {
      const big = p.t > .3 ? 3 : 2, X0 = Math.round(p.x * 2) / 2, Y0 = Math.round(p.y * 2) / 2;
      if (p.kind === 'spark') rect(x, p.col, X0, Y0, big, big); else { const w = 1 + Math.abs(Math.sin(p.t * 7 + p.a)) * 4; rect(x, p.col, X0 - w / 2, Y0, w, p.kind === 'paper' ? 3 : 1.5); }
    }
    for (const p of j.pops) { // up fast, a little too far, then settle
      const k = Math.min(1, p.t * 5), up = 14 * (1 + 1.7 * (k - 1) ** 3 + .7 * (k - 1) ** 2) * (k < 1 ? 1.12 : 1);
      if (p.back) { const w = width(p.s, p.f) + 12; plate(x, p.x - w / 2, p.y - Math.max(0, up) - 11, w, 15, p.col, 'rgba(18,8,24,.95)'); } if (p.life - p.t < .15) x.globalAlpha = (p.life - p.t) / .15; text(x, p.s, p.x, p.y - Math.max(0, up), { f: p.f, col: p.col, out: p.col === INK ? '#e4f0c8' : '#120c1c', align: 'center' }); x.globalAlpha = 1; // dark ink needs a light edge
    }
    if (j.banner) banner(x, j.banner, skin);
  };
  j.wash = x => { if (j.flash > .02) { x.globalAlpha = Math.min(.45, j.flash); rect(x, j.flashCol, -8, -8, W + 16, H + 16); x.globalAlpha = 1; } };
  return j;
}
/** Words across the middle of the screen, on a strip made of the same stuff as the game. */
function banner(x, b, c) {
  const k = clamp(b.t / .16), out = clamp((b.secs - b.t) / .14), e = 1 - (1 - k) ** 3, h = Math.round((b.b ? 52 : 38) * Math.min(e, out)), Y0 = 100 - h / 2;
  if (h < 2) return;
  const [deep, a1, a2, col] = c?.lcd ? [INK, '#e4f0c8', INK, '#e4f0c8'] : c?.id === 'stale' ? ['#3a1430', '#ffcf5a', '#d8324a', CRUST] : ['#0d1138', '#49c3ff', '#ff8f3f', ICE];
  rect(x, 'rgba(0,0,0,.4)', -8, Y0 + 4, W + 16, h); rect(x, deep, -8, Y0, W + 16, h);
  for (const y of [Y0 + 2, Y0 + h - 5]) for (let i = 0; i < 27; i++) rect(x, i % 2 ? a1 : a2, i * 16 - 16 + (b.t * 24 % 32), y, 16, 3);
  if (k < 1 || out < 1) return;
  const slide = Math.max(0, .22 - b.t) * 500;
  text(x, b.a, 200 - slide, b.b ? 99 : 107, { f: 'big', scale: 2, col, align: 'center' }); if (b.b) text(x, b.b, 200 + slide, 115, { f: 'txt', col: c?.lcd ? '#e4f0c8' : '#fff', align: 'center' });
}

// ================================================================== NET ZERO: a wet building site at midnight, hot plus tickets, cold minus tickets
const NX = 125, NY = 28, CW = 30, CH = 25;
/** One order ticket. `sq` squashes it on landing (0 to 1), `lit` turns it white for a blink. */
function ticketBlock(x, v, X0, Y0, w = CW, h = CH, lit = 0, sq = 0) {
  const up = v > 0, name = `${up ? 'p' : 'm'}${w}x${h}`, [face, hi, lo, mid] = up ? ['#ff8f3f', '#ffd09a', '#9a3a18', '#f27a2c'] : ['#49c3ff', '#c0efff', '#175a9a', '#30aef0'];
  const body = once(name, w, h, y => {
    rect(y, lo, 0, 0, w, h); rect(y, '#120c22', 0, h - .5, w, .5); rect(y, face, 1, 1, w - 2, h - 4); rect(y, hi, 1, 1, w - 2, 1.5); rect(y, hi, 1, 1, 1, h - 5); rect(y, mid, 1, h - 7, w - 2, 3.5); rect(y, mid, w - 2.5, 3, 1.5, h - 8);
    for (let i = 3; i < w - 3; i += 4) rect(y, lo, i, up ? 0 : h - 2.5, 2, 1.5); // punched along the top for plus, the bottom for minus
    for (const X1 of [3, w - 7]) for (let i = 0; i < 3; i++) rect(y, hi, X1 + (up ? 1.5 - i * .5 : i * .5 + .5), up ? 4 + i : h - 9.5 + i, up ? 1 + i : 3 - i, 1); // little arrows: up or down
  });
  const dy = sq * 5, dx = sq * 2.5; x.imageSmoothingEnabled = false; x.drawImage(body, X0 - dx / 2, Y0 + dy, w + dx, h - dy);
  if (lit) rect(x, '#fff', X0 + 1, Y0 + 1, w - 2, h - 3);
  const s = signed(v); text(x, s, X0 + w / 2 + .5, Y0 + h / 2 + 4 + dy / 2, { f: s.length < 4 ? 'big' : 'cap', col: '#140d22', align: 'center' });
}
/** The site's safety officer. Hedges for a living. */
const HEDGE = ['         k k  k  k    ', '       kqkqkqqkqqk    ', '     kqqQqqqQqqqQqqk  ', '    yyyyqqqQqqqQqqqqk ', '  yyhhyyyyqqqqQqqqQqqk', '  yhyyyyyyqQqqqqqqqqqk', ' yyyyyyyyyyqqqQqqqQqqk', '  ffwwffffqqqqqqqqqqqk', ' fffwbffffqqQqqqQqqqqk', 'nnffffffffqqqqqqqqQqk ', 'nnffffrffffqqQqqqqqqk ', '  fmmffffffffqqqQqqk  ', '   ffffffffffffqqqk   ', '     ffffffffffff     ', '     oo  oo  oo oo    '];
const HEDGEPAL = { k: '#3c2838', q: '#7a5464', Q: '#c09a94', f: '#f4cfa6', r: '#ff9a8a', w: '#fff', b: '#17131c', n: '#2a1a24', m: '#8a4a3a', y: '#ffc42e', h: '#fff0a0', o: '#d89a6a' };
const HEDGEOW = { ...HEDGEPAL, w: '#17131c', b: '#17131c', r: '#ff5a5a' };
function hedgehog(x, X0, Y0, mood, t, s = 1.5, flip = false) {
  const hop = mood === 'cheer' ? Math.abs(Math.sin(t * 11)) * 7 : mood === 'scared' ? 0 : Math.sin(t * 3) > .6 ? 1 : 0, jit = mood === 'scared' || mood === 'ow' ? Math.round(Math.sin(t * 45)) : 0;
  rect(x, 'rgba(0,0,0,.4)', X0 + 3 * s, Y0 + 14.4 * s, 16 * s, s); art(x, HEDGE, mood === 'ow' ? HEDGEOW : HEDGEPAL, X0 + jit, Y0 - hop, s, flip);
  if (mood === 'scared') for (let i = 0; i < 2; i++) { const k = (t * 1.6 + i * .5) % 1; rect(x, '#a5e6ff', X0 - 2 - k * 5 + i * 3, Y0 + 4 + k * 12, 1.5, 2.5); }
}
const DUSKS = [ // the hour changes as you climb: midnight, storm, small hours, a red dawn
  { sky: ['#070923', '#0b1034', '#121748', '#1f1d5c', '#3a2468', '#643068', '#96405c', '#cf5f45'], far: '#1b1d58', mid: '#111440', near: '#090b28', haze: '#ff8a4a' },
  { sky: ['#0c0724', '#150b3a', '#221050', '#361767', '#52207c', '#74308c', '#9c4a98', '#c870a0'], far: '#2b1660', mid: '#1b0f45', near: '#0e082a', haze: '#d880ff' },
  { sky: ['#04131f', '#06202e', '#0a3040', '#0f4452', '#185c62', '#2a7a72', '#4c9a80', '#8cc090'], far: '#0e3444', mid: '#092432', near: '#05141f', haze: '#7affd0' },
  { sky: ['#14061a', '#240a24', '#3c0f2c', '#5c1632', '#842236', '#b03838', '#dc5c38', '#ff9a4a'], far: '#40122e', mid: '#280c26', near: '#150718', haze: '#ffb04a' },
];
function site(x, k) {
  const d = DUSKS[k]; sky(x, d.sky, -8, 172); rect(x, d.near, -8, 172, W + 16, 70);
  for (let i = 0; i < 46; i++) rect(x, i % 3 ? 'rgba(255,255,255,.35)' : '#fff', noise(i) * 410 - 4, noise(i + 60) * 74, i % 5 ? .5 : 1, i % 5 ? .5 : 1);
  lit(x, 200, 176, 170, d.haze, .3);
  for (const [col, seed, step, lo, hi, base, win] of [[d.far, 11, 19, 30, 84, 176, 'rgba(255,214,140,.32)'], [d.mid, 47, 27, 22, 70, 190, 'rgba(255,206,120,.62)'], [d.near, 83, 38, 8, 40, 206, 'rgba(255,190,96,.85)']]) {
    for (let i = -1; i * step < W + 20; i++) {
      const w = step - 3 + noise(seed + i) * 5, h = lo + noise(seed * 3 + i) * (hi - lo), X0 = i * step, Y0 = base - h; rect(x, col, X0, Y0, w, h + 60); rect(x, 'rgba(255,255,255,.06)', X0, Y0, 1, h);
      const top = noise(seed + i * 7); if (top > .72) { rect(x, col, X0 + w / 2, Y0 - 12, 1, 12); rect(x, '#ff4a5a', X0 + w / 2 - .5, Y0 - 13, 2, 1.5); } else if (top > .5) rect(x, col, X0 + 3, Y0 - 4, w - 9, 4); else if (top < .14) { rect(x, col, X0 + 4, Y0 - 8, 8, 7); rect(x, col, X0 + 5, Y0 - 1, 1, 2); rect(x, col, X0 + 10, Y0 - 1, 1, 2); }
      for (let a = 2.5; a < w - 3; a += 4) for (let b = 4; b < h; b += 5.5) if (noise(seed + i * 31 + a * 7 + b * 3) > .74) rect(x, win, X0 + a, Y0 + b, 1.5, 2.5);
    }
  }
  // two cranes: this block is still going up
  for (const [X0, Y0, dir, len] of [[96, 34, -1, 84], [306, 60, 1, 74]]) {
    const c = '#05061a'; for (let y = Y0; y < 210; y += 5) { rect(x, c, X0 - 2, y, .5, 5); rect(x, c, X0 + 2, y, .5, 5); rect(x, c, X0 - 2, y, 4.5, .5); for (let i = 0; i < 5; i++) rect(x, c, X0 - 2 + i, y + i, .5, .5); }
    rect(x, c, dir > 0 ? X0 - 16 : X0 - len, Y0, len + 16, 1); rect(x, c, dir > 0 ? X0 - 16 : X0 - len, Y0 - 4, len + 16, .5); for (let i = -16; i < len; i += 4) rect(x, c, X0 + dir * i, Y0 - 4, .5, 4);
    rect(x, c, X0 - dir * 16 - 3, Y0 + 1, 6, 6); rect(x, c, X0 - 3, Y0 - 8, 6, 9); rect(x, '#ffcf6a', X0 - 1.5, Y0 - 6, 3, 3); rect(x, c, X0 + dir * len * .7, Y0, .5, 26); rect(x, '#8a3a1c', X0 + dir * len * .7 - 5, Y0 + 26, 10, 3); rect(x, '#ff4a5a', X0 + dir * len - 1, Y0 - 2, 2, 2);
  }
  // the lift shaft that the tickets fall down: girders, rivets, bulbs
  rect(x, '#04051a', NX - 9, -8, CW * 5 + 18, 206); lit(x, 200, 110, 100, '#2a3a9a', .35);
  for (const X0 of [NX - 9, NX + CW * 5 + 1]) { rect(x, '#39418a', X0, -8, 8, 206); rect(x, '#5f6cc8', X0, -8, 1.5, 206); rect(x, '#1c2258', X0 + 6.5, -8, 1.5, 206); for (let y = 0; y < 196; y += 14) { rect(x, '#1c2258', X0 + 2, y, 4, 4); rect(x, '#8a96e8', X0 + 3, y + 8, 1.5, 1.5); } }
  rect(x, '#39418a', NX - 9, 178, CW * 5 + 18, 20); rect(x, '#5f6cc8', NX - 9, 178, CW * 5 + 18, 1);
  // the girder the safety officer stands on
  rect(x, '#39418a', 283, 190, 125, 8); rect(x, '#5f6cc8', 283, 190, 125, 1); for (let i = 0; i < 9; i++) for (let k = 0; k < 6; k++) rect(x, '#1c2258', 286 + i * 14 + k, 197 - k, 1, 1);
}
const net = {
  id: 'net', title: 'NET ZERO', by: 'HEDGE THE BOOK BEFORE IT BURIES YOU', col: '#ff8f3f', edge: '#4a58b8', logo: ICE, ink: '#fff', make: A.createNetZero, music: '',
  keys: [['LEFT RIGHT', 'STEER'], ['DOWN', 'FASTER'], ['ENTER', 'DROP'], ['UP', 'POCKET'], ['Q', 'PAUSE']],
  mascot: (x, X0, Y0, t, mood = 'idle', flip) => hedgehog(x, X0, Y0 + 2, mood, t, 1.5, flip),
  pics: [
    ['+2 AND -2 MAKE ZERO', (x, X0, Y0) => { ticketBlock(x, 2, X0 + 44, Y0 + 2); ticketBlock(x, -2, X0 + 44, Y0 + 26); }],
    ['ZERO CLEARS THE COLUMN', (x, X0, Y0, t) => {
      const on = t % 1.6 < 1; [3, -1, -2].forEach((v, i) => { if (on) ticketBlock(x, v, X0 + 14 + i * 31, Y0 + 14); });
      if (!on) text(x, 'CLEAR!', X0 + 59, Y0 + 30, { f: 'big', col: GOLD, align: 'center' });
    }],
    ['A FULL COLUMN: LIFE LOST', (x, X0, Y0) => {
      for (let i = 0; i < A.ROWS; i++) rect(x, i % 2 ? '#ff8f3f' : '#49c3ff', X0 + 42, Y0 + 2 + i * 8, 34, 7); lives(x, 2, X0 + 83, Y0 + 4);
    }],
  ],
  lesson: [
    { say: 'EVERY TICKET IS A DELTA. +2 MEANS WE MAKE 2 IF THE MARKET GOES UP 1. -2 MEANS WE LOSE 2.', setup: g => g.set([[], [], [], [], []], 2) },
    { say: 'STEER THIS +2 ONTO THE -2. TOGETHER: ZERO. NO DELTA, NO WORRIES.', act: 1, setup: g => g.set([[1], [], [], [-2], [3]], 2) },
    { say: '3 - 1 = 2. SO WHICH COLUMN DOES -2 FINISH? BIGGER COLUMNS PAY MORE.', act: 1, setup: g => g.set([[-1], [3, -1], [], [-2], [1]], -2) },
    { say: 'WRONG TICKET? PRESS UP TO SWAP IT WITH THE ONE IN YOUR POCKET. THEN FINISH A COLUMN.', act: 1,
      setup: g => g.set([[-1], [2, 1], [], [1], []], 2, -3) },
    { say: 'PILE UP 6 IN A COLUMN AND THE NEXT ONE COSTS A LIFE. NOW DO IT FASTER. BEEP.' },
  ],
  done: (g, start) => g.cleared > start.cleared, retry: (g, start) => g.drops > start.drops,
  step(g, dt, held, ui) {
    const left = held.has('ArrowLeft') || held.has('KeyA'), right = held.has('ArrowRight') || held.has('KeyD');
    const d = left === right ? 0 : left ? -1 : 1; // hold a side: wait a moment, then slide
    if (d !== ui.dir) { ui.dir = d; ui.hold = 0; } else if (d && (ui.hold += dt) > .22) { ui.hold -= .075; g.move(d); }
    const down = held.has('ArrowDown') || held.has('KeyS'); if (!down) ui.landed = false; // let go of DOWN before it speeds up the next ticket
    g.step(dt, { down: down && !ui.landed }); if (g.events.some(e => e.type === 'land' || e.type === 'breach')) ui.landed = down;
  },
  press(g, code, repeat) {
    if (repeat) return true;
    if (code === 'ArrowLeft' || code === 'KeyA') g.move(-1); else if (code === 'ArrowRight' || code === 'KeyD') g.move(1);
    else if (code === 'ArrowUp' || code === 'KeyW') g.swap(); else return code === 'ArrowDown' || code === 'KeyS';
    return true;
  },
  confirm: g => g.drop(),
  event(e, g, { sfx, juice, miss, ui }) {
    const mid = c => NX + c * CW + CW / 2, top = r => NY + (r - 1) * CH;
    if (e.type === 'move') sfx('tick', { vol: .5 });
    if (e.type === 'swap') { sfx('paper'); juice.ring(27, 100, '#a8b4ff', 18); ui.swapped = 0; }
    if (e.type === 'drop') { sfx('laser', { vol: .3 }); juice.hit(1.2); ui.streaks.push({ col: e.col, to: top(g.rest(e.col)), t: 0 }); }
    if (e.type === 'land') {
      sfx('blockland', { vol: .7, pitch: e.v > 0 ? 1.1 : .9 }); ui.squash[e.col] = 0; const y = top(A.ROWS - g.cols[e.col].length + 1) + CH;
      for (const s of [-1, 1]) juice.burst(mid(e.col) + s * 12, y - 1, '#8a94c8', 3, 26);
    }
    if (e.type === 'clear') {
      const n = e.tickets.length; sfx('clear', { pitch: 1 + Math.min(8, e.streak - 1) * .09 }); if (n > 3) sfx('crowdOoh', { vol: .5 });
      juice.hit(1 + n * .7, .06 + n * .03, '#fff3c0'); ui.gone.push({ col: e.col, tickets: e.tickets, t: 0 });
      e.tickets.forEach((v, i) => juice.burst(mid(e.col), top(A.ROWS - i) + CH / 2, v > 0 ? ['#ff8f3f', '#ffd09a'] : ['#49c3ff', '#c0efff'], 5 + n, 60, 'paper')); juice.ring(mid(e.col), top(A.ROWS - (n - 1) / 2) + CH / 2, '#ffe06a', 24 + n * 5);
      juice.pop(`+${e.points}`, mid(e.col), NY + 130 - n * 16, '#ffe06a', 'big', 1.2); ui.mood = { s: 'cheer', t: 0 };
      ui.note = { s: `${e.tickets.map(signed).join(' ')} = 0`, col: '#8dffc4', t: 0 }; // the sum you just did, written out
      if (e.streak > 1) juice.pop(`STREAK X${Math.min(5, e.streak)}`, mid(e.col), NY + 144 - n * 16, '#fff');
      if (e.why === 'surge') juice.pop('HEDGED THE SURGE!', 200, 60, '#ffe06a');
    }
    if (e.type === 'life') { sfx('levelup'); juice.pop('5 IN A ROW: +1 LIFE', 200, 60, '#ff9ab0', 'big', 1.8); juice.burst(40, 60, '#ff4a6a', 14, 60); }
    if (e.type === 'flat') { sfx('bell'); juice.say('FLAT BOOK', `NOTHING LEFT TO WORRY ABOUT. +${e.points}`, 1.4); }
    if (e.type === 'warn') { sfx('bell3', { vol: .6 }); juice.say('VOL SURGE COMING', 'In 2 drops, the TOP ticket of every column doubles.', 1.8); }
    if (e.type === 'surge') { sfx('zap'); sfx('heavy', { vol: .7 }); juice.hit(6, .4, '#c04aff'); juice.pop('TOP TICKETS X2', 200, 90, '#e8a8ff', 'big', 1.2); ui.bolt = 0; ui.mood = { s: 'scared', t: 0 }; }
    if (e.type === 'breach') {
      sfx('hurt'); sfx('zap', { vol: .8 }); juice.hit(7, .4, '#ff2a4a'); ui.mood = { s: 'ow', t: 0 };
      e.tickets.forEach((v, i) => juice.burst(mid(e.col), top(A.ROWS - i) + CH / 2, v > 0 ? '#ff8f3f' : '#49c3ff', 6, 110)); ui.gone.push({ col: e.col, tickets: e.tickets, t: 0, bad: true });
      juice.pop('COLUMN FULL', mid(e.col), 90, '#ffd0d6', 'cap', 1.8); juice.pop('-1 LIFE', mid(e.col), 104, '#ff8a9a', 'cap', 1.8);
      ui.note = { s: e.total ? `${e.tickets.map(signed).join(' ')} = ${signed(e.total)}. NEEDED ${signed(-e.total)}` : 'TOO TALL!', col: '#ffb0b8', t: -1.5 };
      miss({ skill: 'mental', q: `Which ticket clears ${e.tickets.map(signed).join(' ')}?`, yours: signed(e.v), right: e.total ? signed(-e.total) : 'none',
        why: 'Cross out numbers that cancel first, then add what is left and flip the sign.' });
    }
    if (e.type === 'level') {
      const c = A.netLevel(e.level), was = A.netLevel(e.level - 1);
      const note = c.blind && !was.blind ? 'Totals are off. You are the total now.' : c.halves && !was.halves ? 'Half deltas. 1.5 + 1.5 = 3.'
        : c.surge && !was.surge ? 'Volatility surges from here on.' : `Up to ${c.top}. A bit faster.`;
      sfx('levelup'); juice.say(`LEVEL ${e.level}`, note); for (let i = 0; i < 5; i++) juice.burst(NX + 15 + i * 30, 176, ['#ffe06a', '#49c3ff', '#ff8f3f'], 8, 150, 'paper');
    }
  },
  back(x, t, g) {
    const k = g ? Math.floor((g.level - 1) / 2) % 4 : 0; backdrop(x, 'net' + k, y => site(y, k));
    for (const [X0, sp] of [[44, .23], [352, -.17]]) { // searchlights, slow
      const a = Math.sin(t * sp + X0) * .5; x.globalAlpha = .07; x.fillStyle = '#dfe8ff'; x.beginPath(); x.moveTo(X0 - 1, 196); x.lineTo(X0 + a * 230 - 16, -10); x.lineTo(X0 + a * 230 + 16, -10); x.lineTo(X0 + 1, 196); x.fill(); x.globalAlpha = 1;
    }
    const train = (t * 46) % 900 - 200; x.save(); x.beginPath(); x.rect(-8, 0, NX - 1, H); x.rect(NX + CW * 5 + 9, 0, 200, H); x.clip(); rect(x, '#05061a', -8, 187, W + 16, 1.5); // a late train behind the lift shaft
    for (let i = 0; i < 5; i++) { rect(x, '#0a0c28', train + i * 27, 178, 26, 9); rect(x, '#2c3888', train + i * 27, 178, 26, .5); for (let a = 0; a < 4; a++) rect(x, '#ffd98a', train + i * 27 + 3 + a * 5.5, 180.5, 3.5, 3); } x.restore();
    if (Math.sin(t * 2.2) > 0) { rect(x, '#ff7a6a', 11, 32, 2, 2); rect(x, '#ff7a6a', 379, 58, 2, 2); }
    for (let i = 0; i < 44; i++) { const far = i % 3, Y0 = (i * 53 + t * (150 + far * 70)) % 250 - 15; rect(x, far === 2 ? 'rgba(170,190,255,.42)' : 'rgba(120,140,230,.28)', (i * 73) % 416 - 4 - Y0 * .08, Y0, far === 2 ? 1 : .5, 5 + far * 2); }
  },
  draw(x, g, ui, t) {
    const top = r => NY + (r - 1) * CH, blind = A.netLevel(g.level).blind, p = g.now, floor = top(A.ROWS + 1), worst = Math.max(...g.cols.map(c => c.length));
    const hotRun = g.streak >= 3;
    for (let i = 0; i < 14; i++) for (const X0 of [NX - 6, NX + CW * 5 + 4]) { // bulbs up both sides: dim, chasing on a streak, red when a column is nearly full
      const on = worst >= A.ROWS ? Math.sin(t * 12) > 0 : hotRun ? (i + Math.floor(t * 14)) % 4 === 0 : (i + Math.floor(t * 1.5)) % 7 === 0; rect(x, on ? worst >= A.ROWS ? '#ff4a5a' : '#ffe06a' : '#262c66', X0, 3 + i * 13, 2, 2);
    }
    for (let c = 0; c < A.COLS; c++) {
      const tall = g.cols[c].length, X0 = NX + c * CW, here = p?.col === c, full = tall >= A.ROWS - 1;
      rect(x, here ? '#1c2560' : c % 2 ? '#0c1138' : '#080c2a', X0, 0, CW, floor); if (here) { rect(x, '#2c3888', X0, 0, .5, floor); rect(x, '#2c3888', X0 + CW - .5, 0, .5, floor); }
      for (let r = 0; r < A.ROWS; r++) rect(x, 'rgba(120,140,255,.10)', X0, top(r + 1), CW, .5);
      if (full) { // hazard tape at the top, and a red light that gets quicker when there is no room left
        rect(x, `rgba(255,42,74,${.12 + .16 * (.5 + .5 * Math.sin(t * (tall >= A.ROWS ? 14 : 7)))})`, X0, 0, CW, floor); x.save(); x.beginPath(); x.rect(X0, 0, CW, 5); x.clip(); rect(x, '#17131c', X0, 0, CW, 5); x.fillStyle = '#ffc42e';
        for (let i = -1; i < 5; i++) { const a = X0 + i * 8 + (t * 8 % 8); x.beginPath(); x.moveTo(a, 5); x.lineTo(a + 4, 5); x.lineTo(a + 8, 0); x.lineTo(a + 4, 0); x.fill(); } x.restore();
      }
      const sq = ui.squash[c] < .22 ? Math.sin(ui.squash[c] / .22 * Math.PI) * (1 - ui.squash[c] / .22) * 1.6 : 0;
      g.cols[c].forEach((v, i) => ticketBlock(x, v, X0, top(A.ROWS - i), CW, CH, 0, i === tall - 1 ? sq : 0));
      if (g.surgeIn <= 2 && tall && A.netLevel(g.level).surge && Math.sin(t * 14) > 0) { x.strokeStyle = '#e8a8ff'; x.lineWidth = 2; x.strokeRect(X0 + 1, top(A.ROWS - tall + 1) + 1, CW - 2, CH - 2); }
      const s = tall ? blind ? '?' : signed(g.total(c)) : '0', zero = !tall;
      dark(x, X0 + 1, 180, CW - 2, 14, here ? '#fff' : zero ? '#2f9a6a' : '#5f6cc8', 1); text(x, s, X0 + CW / 2, 191, { col: zero ? '#6dffb0' : '#fff', align: 'center' });
      ui.hot.push({ x: X0, y: 0, w: CW, h: 195, act: () => { if (!g.now) return; while (g.now && g.now.col !== c && g.move(Math.sign(c - g.now.col)));  if (g.now?.col === c) g.drop(); } });
    }
    for (const s of ui.streaks) { const k = s.t / .18, X0 = NX + s.col * CW; x.globalAlpha = .5 * (1 - k); rect(x, '#dfe8ff', X0 + 3 + k * 8, 0, CW - 6 - k * 16, s.to); x.globalAlpha = 1; }
    for (const s of ui.gone) { // the tickets flash, then slide together: the column becomes nothing
      const k = s.t / .34, n = s.tickets.length, X0 = NX + s.col * CW, c = top(A.ROWS - (n - 1) / 2), e = clamp((k - .3) / .7) ** 2;
      s.tickets.forEach((v, i) => { const y = lerp(top(A.ROWS - i), c, e), w = CW * (1 - e * .75); rect(x, k < .3 ? '#fff' : s.bad ? '#ff4a5a' : v > 0 ? '#ffd09a' : '#c0efff', X0 + (CW - w) / 2, y + e * 8, w, (CH - 1) * (1 - e * .8)); });
    }
    if (p) {
      const y = top(g.rest(p.col)), X0 = NX + p.col * CW, col = p.v > 0 ? '#ff8f3f' : '#49c3ff'; // where it will land
      for (let i = 0; i < 6; i++) { const a = (i * 5 + t * 8) % 30; for (const [q, r, w, h] of [[a, 1, 2.5, 1], [29 - a, CH - 2.5, 2.5, 1]]) if (q < CW - 2) rect(x, col, X0 + q, y + r, w, h); } rect(x, col, X0 + 1, y + 1, 1, CH - 3); rect(x, col, X0 + CW - 2, y + 1, 1, CH - 3);
      if (ui.slideFor !== g.drops) { ui.slideFor = g.drops; ui.slide = X0; } ui.slide = lerp(ui.slide ?? X0, X0, .45); if (Math.abs(ui.slide - X0) < 1 || Math.abs(ui.slide - X0) > CW * 2) ui.slide = X0;
      x.globalAlpha = .16; rect(x, col, ui.slide + 4, Math.max(0, top(p.y) - 22), CW - 8, 22); x.globalAlpha = 1;
      ticketBlock(x, p.v, ui.slide, Math.round(top(p.y) * 2) / 2, CW, CH, p.wait > .2 && Math.sin(t * 40) > 0);
    }
    side(x, g, t);
    plate(x, 6, 74, 111, 42, '#4a58b8'); rect(x, '#2c3888', 11, 79, CW + 3, CH + 7); rect(x, '#121748', 12, 80, CW + 1, CH + 5); if (g.pocket !== null) ticketBlock(x, g.pocket, 12.5, 83 - (ui.swapped < .2 ? Math.sin(ui.swapped / .2 * Math.PI) * 5 : 0), CW, CH);
    text(x, 'POCKET', 52, 91, { col: '#a8b4ff' }); text(x, g.held ? 'USED' : g.pocket === null ? 'EMPTY' : 'READY', 52, 106, { col: g.held ? '#8a94c8' : g.pocket === null ? '#8a94c8' : '#8dffc4' }); ui.hot.push({ x: 4, y: 74, w: 114, h: 42, act: () => g.swap() });
    const m = clamp(g.streak, 0, 5); plate(x, 6, 120, 111, 36, m > 1 ? '#ffb03a' : '#4a58b8'); text(x, 'STREAK', 12, 133, { col: '#a8b4ff' }); text(x, `X${Math.max(1, m)}`, 110, 136, { f: 'big', col: m > 1 ? GOLD : '#fff', align: 'right' });
    for (let i = 0; i < 5; i++) { rect(x, '#2c3888', 12 + i * 20, 143, 17, 7); rect(x, '#121748', 13 + i * 20, 144, 15, 5); if (i < m) { rect(x, ['#ffe06a', '#ffc04a', '#ff9a3a', '#ff7a3a', '#ff5a4a'][i], 13 + i * 20, 144, 15, 5); rect(x, '#fff6c0', 13 + i * 20, 144, 15, 1); if (m === 5) rect(x, '#ffe06a', 15 + i * 20 + (t * 20 + i * 5) % 10, 141 - (t * 14 + i * 3) % 6, 1.5, 1.5); } }
    plate(x, 284, 4, 110, 46, '#4a58b8'); text(x, 'NEXT', 290, 16, { col: '#a8b4ff' }); g.next.slice(0, 3).forEach((v, i) => ticketBlock(x, v, 289 + i * 34, 21)); rect(x, '#fff', 289, 47.5, CW, 1);
    plate(x, 284, 54, 110, 25, '#4a58b8'); text(x, 'NEXT LEVEL', 290, 66, { col: '#a8b4ff' }); text(x, `${g.cleared - g.passed}/${A.netNeed(g.level)}`, 388, 66, { col: '#fff', align: 'right' }); bar(x, 291, 70, 96, (g.cleared - g.passed) / A.netNeed(g.level), '#6dffb0');
    if (A.netLevel(g.level).surge) { const near = g.surgeIn <= 2; plate(x, 284, 83, 110, 25, near && Math.sin(t * 10) > 0 ? '#fff' : '#a04ae0'); text(x, 'VOL SURGE', 290, 95, { col: '#e8a8ff' }); text(x, `IN ${g.surgeIn}`, 388, 95, { col: '#fff', align: 'right' }); bar(x, 291, 99, 96, 1 - g.surgeIn / 9, '#c04aff'); }
    const mood = ui.mood?.s || (worst >= A.ROWS - 1 ? 'scared' : 'idle'); hedgehog(x, 322, 168, mood, t);
    const n = ui.note?.s ? wrap(ui.note.s, 98, 'cap').slice(-3) : worst >= A.ROWS && !ui.mood ? ['MIND THE TALL ONE!'] : null;
    if (n) { const h = n.length * 10 + 6, Y0 = 158 - h; rect(x, '#120c22', 285, Y0 - 1, 108, h + 2); rect(x, '#120c22', 330, 158, 8, 5); rect(x, '#f4efdc', 286, Y0, 106, h); rect(x, '#f4efdc', 331, 157, 6, 4); n.forEach((l, i) => text(x, l, 339, Y0 + 10 + i * 10, { col: ui.note?.col === '#ffb0b8' ? '#a01c34' : '#1f5a3e', align: 'center' })); }
    if (ui.bolt < .4) { x.globalAlpha = 1 - ui.bolt / .4; for (const X0 of [70, 340]) for (let i = 0, a = X0; i < 16; i++) { const b = a + (noise(i + X0 + Math.floor(ui.bolt * 12)) - .5) * 22; rect(x, '#f0c8ff', Math.min(a, b), i * 11, Math.abs(b - a) + 2, 1.5); rect(x, '#fff', b, i * 11, 1.5, 11); a = b; } x.globalAlpha = 1; }
  },
  over(g) {
    const m = g.wrong.at(-1), eg = m ? `You walked past this one: ${m.tickets.map(signed).join(' ')} needed ${signed(m.need)}.` : 'The columns filled faster than they cleared.';
    return [[['CLEARED', g.cleared], ['TALLEST', g.best]], eg, 'Fast way: cancel pairs first (+3 and -3 vanish), add what is left, flip the sign. Keep two columns one small ticket from zero.'];
  },
  skill: g => ({ mental: g.chances ? g.taken / g.chances : .3 }),
};
function side(x, g, t) {
  plate(x, 6, 4, 111, 32, '#4a58b8'); text(x, 'SCORE', 12, 16, { col: '#a8b4ff' }); text(x, g.score, 110, 30, { f: 'big', col: '#fff', align: 'right' });
  plate(x, 6, 40, 111, 30, g.lives === 1 ? '#ff4a6a' : '#4a58b8'); text(x, `LEVEL ${g.level}`, 12, 58, { col: '#a8b4ff' }); lives(x, g.lives, 82, 52, undefined, undefined, t);
}

// ================================================================== STALE: a market street at half past two, and a hungry pigeon
const SX = i => 11 + (i % 3) * 129, SY = i => 46 + Math.floor(i / 3) * 73, SW = 120, SH = 66;
const PIGEON = ['         gggg     ', '        gGGGgg    ', '        gGwwgg    ', '        ggwbggoo  ', '        gggggooo  ', '        ptptg     ', '       ptptpgg    ', ' d    lllptplgg   ', 'ddd llllllllllg   ', ' dddllLLLLLLllg   ', '  dllLdLdLdlllg   ', '   dllLLLLLlllg   ', '    dlllllllld    ', '      dddddd      ', '       o  o       ', '       oo oo      '];
const FLAP = [['  LL              ', '  lLLL            ', '   lLLLL   gggg   ', '    lLLLL gGwwgg  ', '     lLLLLgGwbggoo', '  dd  lLLLptptgoo ', ' ddddlllllptpg    ', '   ddllllllllg    ', '     dlllllld     ', '       o  o       '],
  ['           gggg   ', '          gGwwgg  ', '  dd     ggGwbggoo', ' dddlllllptptgoo  ', '  ddllllllptpg    ', '    dLLLLlllg     ', '   lLLLLlld       ', '  lLLLL           ', '  LLL             ']];
const BIRD = { g: '#8b93a8', G: '#a9b1c6', w: '#fff', b: '#17131c', o: '#ff9a3a', p: '#8a55b8', t: '#3aa78a', l: '#b9c0cf', L: '#e0e5f0', d: '#4b5268' };
const LOAF = ['     bbbbbbbb     ', '  bbbhhbbhhbbbbb  ', ' bbhhbbhhbbhhbbbb ', 'bbhhbbhhbbhhbbbbbd', 'bbbbbbbbbbbbbbbbbd', 'bcccccccccccccccbd', 'bccwcccccccwccccbd', 'bcccccccccccccccbd', ' bbbbbbbbbbbbbbdd '];
const TOAST = [' tttttttttttttttt ', 'thhbbbbbbbbbbbbbbt', 'tbbbbhhbbbbbhhbbbt', 'yyyyyyyyyyyyyyyyyy', 'yYyyyyYYyyyyyYyyyy', ' yy  yyy   yy  y  ', 'tbbybbbybbbbybbbbt', 'thhbbbbbbbhhbbbbbt', ' tttttttttttttttt '];
const BREAD = { b: '#c97a34', h: '#f0b868', c: '#f6dca8', w: '#e2bd80', t: '#8a4a20', y: '#ffd23a', Y: '#fff08a', d: '#8a4a20' };
const BAKER = ['   wwwwww   ', '  wwwwwwww  ', '  WwwwwwwW  ', '   WwwwwW   ', '   ssssss   ', '  sbssssbs  ', '  sssnnsss  ', '  smmmmmms  ', '   ssssss   '], BAKERS = [['#e8b088', '#5a3020'], ['#a9704a', '#2a1a14'], ['#f0c8a0', '#c4582a'], ['#8a5636', '#17121a'], ['#e0ac86', '#d9dbe6'], ['#c98a62', '#2a1a14']];
const AWN = ['#d8324a', '#2fa36b', '#3a7ae0', '#f0a020', '#c04a86', '#2ab0a0'], AWNLO = ['#92203a', '#1c6e4c', '#2650a4', '#b06a14', '#842c5e', '#186e68'];
const setStall = (g, loaf, stalls) => {
  g.loaf = loaf; g.parts = null; g.news = 1; g.quiet = true; g.food = 1; g.stun = 0;
  g.stalls.forEach((s, i) => Object.assign(s, { bid: stalls[i][0], ask: stalls[i][1], shut: 0, blink: 0, wakes: 1e9, linked: false, late: 0 }, { stale: A.edgeOf({ bid: stalls[i][0], ask: stalls[i][1] }, loaf) > 0 }));
};
const stale = {
  id: 'stale', title: 'STALE', by: 'A PIGEON, SIX BAKERS, ONE FAIR PRICE', col: '#ffb627', edge: '#c97a34', logo: CRUST, ink: '#fff4dc', make: A.createStale,
  keys: [['1 - 6', 'PECK A STALL WITH A STALE PRICE'], ['Q', 'PAUSE']],
  pics: [
    ['BID ABOVE FAIR: PECK', (x, X0, Y0) => { text(x, 'FAIR 50', X0 + 59, Y0 + 14, { col: '#fff', align: 'center' }); quote(x, 53, 56, X0 + 24, Y0 + 20, 70, 'bid'); }],
    ['ASK BELOW FAIR: PECK', (x, X0, Y0) => { text(x, 'FAIR 50', X0 + 59, Y0 + 14, { col: '#fff', align: 'center' }); quote(x, 45, 48, X0 + 24, Y0 + 20, 70, 'ask'); }],
    ['FAIR BETWEEN: LEAVE IT', (x, X0, Y0) => { text(x, 'FAIR 50', X0 + 59, Y0 + 14, { col: '#fff', align: 'center' }); quote(x, 48, 52, X0 + 24, Y0 + 20, 70); }],
  ],
  lesson: [
    { say: 'FAIR IS WHAT A LOAF IS REALLY WORTH: 50. A STALL BUYS AT ITS BID AND SELLS AT ITS ASK.',
      setup: g => setStall(g, 50, [[48, 51], [49, 52], [47, 51], [49, 51], [48, 53], [47, 52]]) },
    { say: 'NEWS! FAIR IS 56 NOW, BUT STALL 2 STILL SELLS AT 52. BUY IT CHEAP: PRESS 2.', act: 1,
      setup: g => setStall(g, 56, [[54, 57], [49, 52], [55, 58], [53, 57], [55, 57], [54, 59]]) },
    { say: 'FAIR FELL TO 47. ONE STALL STILL PAYS MORE THAN THAT. FIND THE BID ABOVE 47 AND PECK IT.', act: 1,
      setup: g => setStall(g, 47, [[45, 48], [46, 49], [44, 48], [46, 50], [50, 53], [45, 49]]) },
    { say: 'FAIR BETWEEN BID AND ASK? FRESH. PECK A FRESH ONE AND YOU LOSE A LIFE. SLOW STALLS WAKE UP, SO BE QUICK.' },
  ],
  done: (g, start) => g.hits > start.hits, retry: () => false,
  step(g, dt) { g.step(dt); },
  press(g, code, repeat, ui) {
    const n = Number(/^(?:Digit|Numpad)([1-6])$/.exec(code)?.[1]); if (!n) return false;
    if (!repeat) peck(g, n - 1, ui); return true;
  },
  confirm() {},
  event(e, g, { sfx, juice, miss, ui }) {
    const X0 = SX(e.i ?? 1) + SW / 2, Y0 = SY(e.i ?? 1) + 40, CRUMBS = ['#f0b868', '#c97a34', '#f6dca8'];
    if (e.type === 'news') { sfx('bell'); juice.hit(2.5); ui.newsAt = 0; for (const a of [132, 268]) juice.burst(a, 38, '#d8f0e0', 6, 40); }
    if (e.type === 'hit') {
      sfx('pop', { pitch: 1 + Math.min(10, e.combo) * .04 }); sfx('coin', { vol: .6, pitch: 1 + e.edge * .03 }); juice.hit(2, .08, '#ffe06a');
      juice.burst(X0 - 44, Y0 + 4, CRUMBS, 16, 90); juice.burst(X0 - 44, Y0, ['#b9c0cf', '#8b93a8'], 4, 60, 'feather'); juice.ring(X0 - 44, Y0 + 2, '#ffe06a', 30); juice.pop(`+${e.points}`, X0, Y0 - 8, '#ffe06a', 'big'); ui.note[e.i] = { s: e.sell ? 'SOLD HIGH' : 'BOUGHT LOW', edge: e.edge, t: 0, ok: true };
      if (e.combo > 1 && e.combo % 4 === 0) { sfx('combo', { vol: .6 }); juice.pop(`COMBO ${e.combo}: ALL PAY X${Math.min(5, 1 + e.combo / 4)}`, 200, 126, '#fff', 'cap', 1.3); }
    }
    if (e.type === 'sweep') { sfx('clear', { vol: .8 }); juice.pop(`CLEAN SWEEP +${e.points}`, 200, 122, '#6dffb0', 'big', 1); for (let i = 0; i < 6; i++) juice.burst(SX(i) + 60, SY(i) + 6, [AWN[i], '#fff4dc'], 6, 70, 'paper'); }
    if (e.type === 'wake') { sfx('select', { vol: .3, pitch: .7 }); juice.pop('TOO SLOW', X0 + 15, Y0 - 20, '#e0d4f4'); g.combo = 0; }
    if (e.type === 'late') { sfx('whiff'); juice.pop('IT WOKE UP!', X0, Y0 - 8, '#fff'); }
    if (e.type === 'warned') {
      sfx('pigeon'); juice.hit(4); juice.burst(X0 - 48, Y0, ['#b9c0cf', '#8b93a8'], 12, 70, 'feather'); ui.note[e.i] = { s: 'FRESH!', t: -.6, ok: false, fair: e.fair, bid: e.bid, ask: e.ask };
      juice.pop('FREE WARNING. THE NEXT ONE COSTS A LIFE.', 200, 137, '#ffe06a', 'cap', 2.4, true);
    }
    if (e.type === 'hurt' && e.why === 'fresh') {
      sfx('hurt'); sfx('pigeon', { vol: .8 }); juice.hit(7, .35, '#ff2a4a'); juice.burst(X0 - 48, Y0, ['#b9c0cf', '#8b93a8', '#e0e5f0'], 22, 90, 'feather'); juice.pop('-1 LIFE', 366, 57, '#ff8a9a', 'cap', 1.4); ui.note[e.i] = { s: 'FRESH!', t: 0, ok: false, fair: e.fair, bid: e.bid, ask: e.ask };
      miss({ skill: 'market', q: `Fair is ${e.fair}. Is ${e.bid} at ${e.ask} stale?`, yours: 'stale', right: 'no, fair is between',
        why: 'Stale means bid above fair or ask below fair. Between the two, there is nothing to win.' });
    }
    if (e.type === 'hurt' && e.why === 'hungry') { sfx('hurt', { pitch: .8 }); juice.hit(6, .25, '#ff2a4a'); juice.say('TOO HUNGRY: -1 LIFE', 'Peck stale stalls to fill your tummy.', 1.5); }
    if (e.type === 'level') {
      const n = e.level, note = n === 3 ? 'Fair comes as a sum. Do it in your head.' : n === 5 ? 'Toasties! Fair is two loaves plus the cheese.' : n === 6 ? 'Sums and toasties.' : 'Quicker bakers.';
      sfx('levelup'); juice.say(`LEVEL ${n}`, note, 1.5);
    }
  },
  back(x, t) {
    backdrop(x, 'street', street);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const a = (t * .22 + k / 4 + i * .3) % 1; x.globalAlpha = .16 * (1 - a); rect(x, '#fff', [62, 300, 338][i] + Math.sin(a * 5 + i) * 4 - a * 4, 24 - a * 34, 4 + a * 8, 4 + a * 5); } x.globalAlpha = 1; // chimneys
    for (let i = 0; i < 24; i++) { const k = i % 12, right = i > 11, X0 = right ? 288 + k * 10.5 : -2 + k * 10.5, Y0 = 36 + Math.sin(k / 11 * Math.PI) * 6; const on = (i + Math.floor(t * 1.2)) % 5; rect(x, '#1a0f28', X0, Y0 - 1, 2, 2); rect(x, on ? ['#ffd76a', '#ff9a6a', '#ffe9a8'][i % 3] : '#7a5a50', X0, Y0 + 1, 2, 2.5); }
    for (let i = 0; i < 26; i++) { const Y0 = (i * 61 + t * (150 + i % 3 * 30)) % 250 - 15; rect(x, 'rgba(190,160,230,.4)', (i * 83) % 408 - 4, Y0, i % 2 ? 1 : .5, 6); }
    for (let i = 0; i < 9; i++) { const a = (t * 1.7 + i * .37) % 1, X0 = (i * 97 + Math.floor(t * 1.7 + i * .37) * 53) % 400; x.globalAlpha = .5 * (1 - a); rect(x, '#d8b8f0', X0 - a * 4, 192 + i * 3.4, 2 + a * 8, .5); x.globalAlpha = 1; } // drops on the cobbles
  },
  draw(x, g, ui, t) {
    const ring = ui.newsAt < .6 ? Math.sin(ui.newsAt * 34) * (1 - ui.newsAt / .6) * 2 : 0; x.imageSmoothingEnabled = false;
    x.drawImage(once('board', 176, 48, paintBoard), 112, Math.round(ring * 2) / 2 - 4, 176, 48); x.save(); x.translate(0, Math.round(ring * 2) / 2); fairBoard(x, g, ui, t); x.restore();
    side2(x, g, t, ui.real); g.stalls.forEach((s, i) => stall(x, g, s, i, ui, t));
    const b = ui.bird, fly = b.t < .34, k = fly ? Math.sin(b.t / .34 * Math.PI) : 0, bx = lerp(187, SX(b.to) + 6, k), by = lerp(183, SY(b.to) + 32, k), flip = bx > SX(b.to) + 6; // straight at the bread
    if (!fly) { rect(x, 'rgba(0,0,0,.35)', 193, 206, 22, 2); art(x, PIGEON, BIRD, 187, g.stun > 0 ? 184 : 183 - (Math.abs(Math.sin(t * 5)) > .9 ? 1 : 0), 1.5, b.to % 3 === 0); } else art(x, FLAP[Math.floor(b.t * 16) % 2], BIRD, Math.round(bx), Math.round(by), 1.5, flip);
    if (g.stun > 0) for (let i = 0; i < 3; i++) rect(x, '#ffe06a', 200 + Math.cos(t * 9 + i * 2.1) * 15, 181 + Math.sin(t * 9 + i * 2.1) * 4, 2, 2);
    if (g.food < .3 && !g.over) { x.globalAlpha = .25 + .2 * Math.sin(t * 8); for (const [a, b, w, h] of [[-8, -8, 12, H + 16], [W - 4, -8, 12, H + 16]]) rect(x, '#ff2a4a', a, b, w, h); x.globalAlpha = 1; }
  },
  mascot: (x, X0, Y0, t, mood, flip) => { const up = mood === 'cheer'; art(x, up ? FLAP[Math.floor(t * 8) % 2] : PIGEON, BIRD, X0 + 3, Y0 + (up ? 4 + Math.sin(t * 6) * 2 : Math.abs(Math.sin(t * 4)) > .9 ? -1 : 0), 1.5, !flip); },
  over(g) {
    const w = g.wrong.at(-1), all = g.hits + g.bad;
    const eg = w ? `${w.bid} at ${w.ask} was fresh: fair was ${w.fair}${w.linked ? ` (${w.loaf} + ${w.loaf} + ${w.extra})` : ''}, between the two.` : 'No bad pecks, but you got hungry: too many stale ones woke up first.';
    return [[['GOOD PECKS', `${g.hits}/${all}`], ['WOKE UP FIRST', g.missed]], eg, 'Fast way: fix fair in your head, then read ONE number per stall. Did fair jump up? Only look at asks. Down? Only bids.'];
  },
  skill: g => ({ market: g.hits / Math.max(1, g.hits + g.missed + g.bad * 2), ...(g.level > 2 ? { mental: g.hits / Math.max(1, g.hits + g.missed + g.bad * 2) } : {}) }),
};
/** The street behind the stalls: moon, crooked roofs, lit windows, wet cobbles. */
function street(x) {
  sky(x, ['#1a0f33', '#251443', '#341b52', '#48255c', '#653462', '#8a4a62'], -8, 130); for (let i = 0; i < 34; i++) rect(x, i % 4 ? 'rgba(255,240,220,.4)' : '#fff4dc', noise(i) * 410, noise(i + 90) * 40, i % 4 ? .5 : 1, i % 4 ? .5 : 1);
  lit(x, 318, 22, 46, '#ffdf9a', .45); x.fillStyle = '#f7e2ae'; for (let r = -13; r <= 13; r++) { const w = Math.floor(Math.sqrt(174 - r * r)); x.fillRect(318 - w, 20 + r, w * 2, 1); } for (const [a, b, w] of [[322, 14, 5], [312, 22, 4], [320, 27, 3], [311, 13, 2]]) rect(x, '#dcc08a', a, b, w, w - 1); // a moon with a bite of toast about it
  for (let i = 0; i < 12; i++) { // crooked houses
    const X0 = i * 36 - 14, w = 33, h = 74 + noise(i + 3) * 34, Y0 = 128 - h, c = ['#2b1840', '#341c44', '#26153a'][i % 3]; if (X0 > 104 && X0 < 280) continue;
    x.fillStyle = '#1b0f2c'; x.beginPath(); x.moveTo(X0 - 3, Y0); x.lineTo(X0 + w / 2, Y0 - 14); x.lineTo(X0 + w + 3, Y0); x.fill(); rect(x, '#1b0f2c', X0 + 5, Y0 - 14, 5, 12); rect(x, c, X0, Y0, w, h); rect(x, 'rgba(255,190,120,.12)', X0, Y0, 1, h);
    for (let b = 0; b < 3; b++) for (let a = 0; a < 2; a++) { const on = noise(i * 9 + a + b * 3) > .4; rect(x, '#1b0f2c', X0 + 5 + a * 14, Y0 + 5 + b * 14, 9, 10); rect(x, on ? '#ffca6a' : '#3f2856', X0 + 6 + a * 14, Y0 + 6 + b * 14, 7, 8); rect(x, '#1b0f2c', X0 + 9 + a * 14, Y0 + 6 + b * 14, .5, 8); if (on) rect(x, '#fff0b0', X0 + 6 + a * 14, Y0 + 6 + b * 14, 7, 2); }
  }
  rect(x, '#3a2038', -8, 112, W + 16, 120); for (let i = 0; i < 14; i++) rect(x, i % 2 ? '#47283f' : '#331b32', i * 30 - 8, 112, 30, 76); lit(x, 200, 120, 150, '#ff9a4a', .28);
  sky(x, ['#4a2c40', '#3a2136', '#2a182c', '#1d1124'], 184, 234); // cobbles, and the lamps lying in them
  for (let r = 0; r < 8; r++) for (let i = -1; i < 26; i++) { const s = noise(r * 31 + i), X0 = i * 17 + (r % 2) * 8, Y0 = 187 + r * 5.4; rect(x, s > .85 ? '#7a4a50' : s > .5 ? '#5a3546' : '#452a3e', X0, Y0, 14, 4); rect(x, 'rgba(255,210,170,.14)', X0 + 1, Y0, 11, .5); }
  for (const [a, c] of [[60, '#ff9a4a'], [200, '#ffd76a'], [340, '#ff7a6a']]) lit(x, a, 204, 60, c, .22);
  for (const s of [0, 1]) { x.strokeStyle = '#1a0f28'; x.lineWidth = 1; x.beginPath(); x.moveTo(s ? 286 : -4, 34); x.quadraticCurveTo(s ? 345 : 56, 48, s ? 404 : 114, 34); x.stroke(); }
}
function paintBoard(x) { // a chalk board on two chains
  for (const a of [26, 148]) for (let i = 0; i < 4; i++) rect(x, i % 2 ? '#8a7a90' : '#c9b8d0', a, i * 2 - 2, 2, 2); rect(x, 'rgba(0,0,0,.4)', 6, 8, 168, 39); rect(x, '#4a2616', 4, 3, 168, 42); rect(x, '#8a5230', 4, 3, 168, 2); rect(x, '#6e3c22', 4, 5, 2, 38); rect(x, '#142420', 8, 6, 160, 36); rect(x, '#1b302a', 8, 6, 160, 2);
  for (let i = 0; i < 26; i++) rect(x, 'rgba(220,255,235,.05)', 10 + noise(i) * 140, 8 + noise(i + 40) * 32, 6 + noise(i + 9) * 16, 1); for (const [a, b] of [[5, 4], [169, 4], [5, 42], [169, 42]]) rect(x, '#ffcf6a', a, b, 1.5, 1.5); rect(x, '#fff', 60, 42.5, 6, 1.5); rect(x, '#ffb0c0', 70, 42.5, 4, 1.5);
}
function peck(g, i, ui) { if (g.stun > 0) return; const r = g.peck(i); if (r) ui.bird = { to: i, t: 0 }; }
function quote(x, bid, ask, X0, Y0, w, off = '') {
  const half = w / 2; rect(x, '#fff6e2', X0, Y0, w, 27); rect(x, '#e6d4aa', X0, Y0 + 25.5, w, 1.5); rect(x, '#c9b68a', X0 + half - .5, Y0 + 2, 1, 22);
  for (const [s, v, a, bad] of [['BID', bid, 0, off === 'bid'], ['ASK', ask, half, off === 'ask']]) {
    if (bad) rect(x, '#ffb8a8', X0 + a, Y0, half, 27);
    text(x, s, X0 + a + half / 2, Y0 + 9, { col: '#6a4a3a', align: 'center' }); text(x, v, X0 + a + half / 2 + .5, Y0 + 23, { f: 'big', col: '#2a1a24', align: 'center' });
  }
}
function fairBoard(x, g, ui, t) {
  const { linked } = A.staleLevel(g.level), any = linked && g.stalls.some(s => s.linked), hot = ui.newsAt < .5 && Math.sin(t * 30) > 0;
  if (!g.news) return void text(x, 'WAIT FOR THE NEWS...', 200, 24, { col: '#d8f0e0', align: 'center' });
  const s = g.parts ? g.parts.join(' ') : String(g.loaf), col = hot ? '#fff' : '#ffe06a', long = s.length > 7;
  text(x, 'FAIR', 124, any ? 13 : 16, { col: '#a8e8c4' }); if (any) text(x, 'LOAF', 124, 22, { col: '#a8e8c4' }); else art(x, LOAF, BREAD, 123, 20, 1);
  text(x, s, long ? 278 : 214, any ? 21 : 28, { f: 'big', scale: 2, col, align: long ? 'right' : 'center' });
  if (any) { art(x, TOAST, BREAD, 123, 25.5, 1); text(x, `TOASTIE = 2 LOAVES + ${g.extra}`, 146, 34, { col: '#fff' }); }
}
function side2(x, g, t, real) {
  plate(x, 6, 3, 100, 29, '#c97a34', 'rgba(30,14,36,.9)'); text(x, 'SCORE', 12, 14, { col: '#ffcf8a' }); text(x, g.score, 100, 27, { f: 'big', col: '#fff', align: 'right' });
  plate(x, 334, 3, 60, 29, g.lives === 1 ? '#ff4a6a' : '#c97a34', 'rgba(30,14,36,.9)'); text(x, `LEVEL ${g.level}`, 388, 14, { col: '#ffcf8a', align: 'right' }); lives(x, g.lives, 360, 20, '#ff5a7a', '#5a3f70', t);
  if (!real) return; // the lesson talks from down there
  const low = g.food < .3, on = low && Math.sin(t * 9) > 0; plate(x, 6, 189, 160, 15, on ? '#ff4a5a' : '#c97a34', 'rgba(30,14,36,.9)'); text(x, low ? 'HUNGRY!' : 'TUMMY', 12, 200, { col: low ? '#ff9aa4' : '#ffcf8a' }); bar(x, 54, 194, 104, clamp(g.food), low ? '#ff4a5a' : g.food < .6 ? '#ffc04a' : '#6dffb0');
  const m = Math.min(5, 1 + Math.floor(g.combo / 4)); if (g.combo > 1) { plate(x, 234, 189, 160, 15, m > 1 ? '#ffe06a' : '#c97a34', 'rgba(30,14,36,.9)'); text(x, `COMBO ${g.combo}`, 240, 200, { col: '#ffe06a' }); text(x, `X${m}`, 388, 200, { col: m > 1 ? '#fff' : '#cdbff2', align: 'right' }); if (m < 5) for (let i = 0; i < 4; i++) { rect(x, '#0c0913', 306 + i * 14, 193, 12, 7); rect(x, i < g.combo % 4 ? '#ffb03a' : '#3a2348', 307 + i * 14, 194, 10, 5); } }
}
/** A stall that never moves: planks, awning, counter, lamp, a basket. */
function paintStall(i) {
  return x => {
    rect(x, 'rgba(12,6,20,.55)', 2, 4, SW, SH - 2); rect(x, '#3e2230', 0, 8, SW, SH - 8); lit(x, 22, 26, 34, '#ffb45a', .5); // inside the stall, lamp lit
    for (let k = 0; k < 4; k++) rect(x, 'rgba(0,0,0,.18)', 0, 17 + k * 8, 36, .5);
    rect(x, '#8a5a3a', 0, 48, SW, 18); rect(x, '#b67a4c', 0, 48, SW, 2); rect(x, '#5a3424', 0, 50, SW, 1); for (let k = 0; k < 8; k++) rect(x, '#6e432c', 14 + k * 15, 51, .5, 15); rect(x, '#5a3424', 0, 64, SW, 2); for (let k = 0; k < 16; k++) rect(x, '#7a4c32', noise(i * 20 + k) * 108, 53 + noise(k + i) * 9, 5 + noise(k) * 8, .5);
    rect(x, '#6e432c', 0, 10, 3, 56); rect(x, '#a56c42', 0, 10, 1, 56); rect(x, '#6e432c', SW - 3, 10, 3, 56);
    for (let k = 0; k < 10; k++) { const c = k % 2 ? '#fff4dc' : AWN[i], d = k % 2 ? '#d8c4a4' : AWNLO[i]; rect(x, c, k * 12, 0, 12, 11); rect(x, d, k * 12, 9, 12, 2); rect(x, c, k * 12 + 1, 11, 10, 2); rect(x, c, k * 12 + 2.5, 13, 7, 1.5); rect(x, 'rgba(255,255,255,.35)', k * 12, 0, 12, 1); } rect(x, 'rgba(0,0,0,.3)', 3, 15, SW - 6, 2);
    for (let k = 0; k < 3; k++) { rect(x, '#e0a050', 88 + k * 8, 51.5 + (k % 2), 7, 3); rect(x, '#ffd08a', 89 + k * 8, 51.5 + (k % 2), 4, 1); } rect(x, '#5e3a22', 85, 55, 28, 7); rect(x, '#b0804a', 85, 55, 28, 1.5); for (let k = 0; k < 7; k++) rect(x, '#8a5c34', 86 + k * 4, 57, 2, 4); // spare rolls
  };
}
function stall(x, g, s, i, ui, t) {
  const X0 = SX(i), Y0 = SY(i), n = ui.note[i], reel = n && !n.ok ? Math.round(Math.sin(n.t * 50) * 3 * clamp(1 - n.t * 2)) : 0, hop = n?.ok && n.t < .2 ? Math.sin(n.t / .2 * Math.PI) * 2 : 0, a = X0 + reel, y = Y0 + hop;
  x.imageSmoothingEnabled = false; x.drawImage(once('stall' + i, SW + 4, SH + 4, paintStall(i)), a, y, SW + 4, SH + 4);
  // the baker: never gives anything away until you have pecked
  const cross = n && !n.ok, gone = n?.ok, [skin, brow] = BAKERS[i], by = y + 20 + (Math.sin(t * 2 + i * 1.7) > .7 ? .5 : 0) - (ui.newsAt < .3 ? Math.sin(ui.newsAt / .3 * Math.PI) * 3 : 0);
  rect(x, '#e8e0f0', a + 18, by + 13, 15, 10); rect(x, AWN[i], a + 22, by + 14, 7, 9); art(x, BAKER, { w: '#fffaf0', W: '#d0c6dc', s: cross ? '#e8604a' : skin, b: cross ? '#fff' : '#17131c', n: cross ? '#c04030' : '#c07a5a', m: brow }, a + 16.5, by, 1.5);
  if (cross) { rect(x, '#17131c', a + 19, by + 8, 4, 1); rect(x, '#17131c', a + 27, by + 8, 4, 1); for (let k = 0; k < 2; k++) rect(x, '#fff', a + 14 + k * 21, by - 1 - (n.t * 20 % 6), 2, 3); } if (gone) rect(x, '#3a1420', a + 23, by + 11.5, 4, 2.5);
  key(x, i + 1, a + 4, y + 17); if (!gone) art(x, s.linked ? TOAST : LOAF, BREAD, a + 7, y + 39.5, 1); if (!n || n.ok) text(x, s.linked ? 'TOASTIE' : 'LOAF', a + 7, y + 61, { col: '#fff0d0' });
  if (n) {
    rect(x, '#1c1024', a + 35, y + 18.5, 83, 43); rect(x, n.ok ? '#17683e' : '#a8223a', a + 36, y + 19.5, 81, 41); rect(x, n.ok ? '#2fae6c' : '#e0485a', a + 36, y + 19.5, 81, 1.5);
    text(x, n.s, a + 76, y + 33, { col: '#fff', align: 'center' });
    if (n.ok) text(x, `+${n.edge} EACH`, a + 76, y + 51, { col: '#ffe06a', align: 'center' });
    else { text(x, `${n.bid} < ${n.fair} < ${n.ask}`, a + 76, y + 46, { col: '#ffe06a', align: 'center' }); text(x, 'FAIR INSIDE', a + 76, y + 57, { col: '#fff', align: 'center' }); }
  } else if (g.news) {
    const flip = s.blink > .06; rect(x, '#1c1024', a + 36, y + 20, 80, 31); rect(x, '#c98a4a', a + 36, y + 20, 80, 1);
    if (flip) rect(x, '#d9c69a', a + 38, y + 22, 76, Math.max(3, 27 * (1 - s.blink * 4))); else quote(x, s.bid, s.ask, a + 38, y + 22, 76);
  } else { rect(x, '#1c1024', a + 36, y + 20, 80, 31); text(x, 'OPEN SOON', a + 76, y + 39, { col: '#ffcf8a', align: 'center' }); }
  ui.hot.push({ x: X0, y: Y0, w: SW, h: SH, act: () => peck(g, i, ui) });
}

// ================================================================== TWO PHONES: an old pocket toy. Colours printed on the glass, one ink that moves
const INK = '#18231a', GHOST = 'rgba(24,35,26,.075)', GLASS = '#b4c494', LX = l => 141 + l * 24, SYL = s => 48 + s * 19;
const CUPS = [['   k  k  k     ', '    k  k  k    ', '               ', 'kkkkkkkkkkk    ', 'kkkkkkkkkkkkkk ', 'kkkkkkkkkkk  kk', 'k kkkkkkkkk  kk', 'k kkkkkkkkkkkk ', ' k kkkkkkk     ', '  kkkkkkk      '], ['               ', '     kkkk      ', '   kkkkkkkk    ', '  kkkkkkkkkkk  ', ' k kkkkkkkkkkk ', ' kk kkkkkkk  k ', '  kkkkkkkkk  k ', '   kkkkkkk kk  ', '    kkkkkkk    ', '      kkk      ']];
const CLERK = ['kkkkkkkkkkkkkkkkkkkkkk', ' kkkkkkkkkkkkkkkkkkkk ', '    kk          kk    ', '    kk  kkkkkk  kk    ', '    kk kkkkkkkk kk    ', '     kkk kkkk kkk     ', '     kkk  kk  kkk     ', '      kkkkkkkkkk      ', '      kkk    kkk      ', '       kkkkkkkk       ', '         kkkk         ', '     kkkkk  kkkkk     ', '     kkkkkkkkkkkk     ', '      kkkkk kkkk      ', '      kkkk kkkkk      ', '      kkkkkkkkkk      ', '       kkk  kkk       ', '       kkk  kkk       ', '       kk    kk       ', '      kkk    kkk      ', '     kkkk    kkkk     '];
const CLERK2 = CLERK.map((r, i) => i > 15 && i < 21 ? ['       kkk  kkk       ', '      kkk    kkk      ', '      kk      kkk     ', '     kkk       kk     ', '    kkkk      kkkk    '][i - 16] : r), SPLAT = ['   k     k     k   ', ' k   k     k     k ', '    kkk  kkk  k    ', ' kkkkkkkkkkkkkkkk  ', 'kkkkkkkkkkkkkkkkkkk'];
const ink = c => ({ k: c }), SHADE = 'rgba(24,35,26,.17)';
/** One lcd shape: the ink floats a hair above the glass, so it throws a soft shadow on the printed picture. */
const seg = (x, rows, X0, Y0, s = 1, flip = false) => { art(x, rows, ink(SHADE), X0 + 1.5, Y0 + 1.5, s, flip); art(x, rows, ink(INK), X0, Y0, s, flip); };
const setPhones = (g, trades, phase, asked = 'pos', mark = 10) => {
  g.lives = 3; g.plan = []; g.trades = trades; g.bellAt = 1e9; g.clock = 0; g.cupIn = 1e9; g.cups = []; g.phase = phase; g.asked = asked; g.entry = ''; g.mark = mark;
  g.calls = [null, null]; for (const d of trades) g.calls[d.phone] = { ...d, age: -1e9, n: 0 };
};
const B3 = { side: 1, lots: 3, price: 10, phone: 0 }, S1 = { side: -1, lots: 1, price: 12, phone: 1 };
const phones = {
  id: 'phones', title: 'TWO PHONES', by: 'BOTH RINGING. BOTH YOURS. MIND THE COFFEE.', col: '#b4c494', edge: INK, ink: INK, lcd: true, make: A.createPhones,
  keys: [['LEFT RIGHT', 'CATCH THE COFFEE'], ['Q', 'PAUSE']],
  pics: [
    ['ADD UP WHAT YOU HOLD', (x, X0, Y0) => { ['BOUGHT 3', 'SOLD 1', 'HOLD +2'].forEach((s, i) => text(x, s, X0 + 59, Y0 + 14 + i * 15, { col: INK, align: 'center' })); rect(x, INK, X0 + 32, Y0 + 32, 54, 1); }],
    ['CATCH COFFEE MEANWHILE', (x, X0, Y0, t) => { const k = t * 2 % 4 | 0; seg(x, CUPS[k % 2], X0 + 52, Y0 + 1 + k * 7); seg(x, CLERK, X0 + 48, Y0 + 32); }],
    ['BELL: TYPE THE ANSWER', (x, X0, Y0, t) => { rect(x, INK, X0 + 24, Y0 + 8, 70, 30); text(x, t % 1 < .6 ? '+2_' : '+2', X0 + 40, Y0 + 28, { f: 'big', col: GLASS }); }],
  ],
  lesson: [
    { say: 'KEEP YOUR HANDS BUSY FIRST: LEFT AND RIGHT MOVE THE TRAY. CATCH A COFFEE.', act: 1, setup: g => { setPhones(g, [], 'calls'); g.cupIn = .1; } },
    { say: 'PHONE ONE: YOU BOUGHT 3 AT 10. SO YOU HOLD +3, AND YOU PAID 30.', setup: g => setPhones(g, [B3], 'calls') },
    { say: 'PHONE TWO: YOU SOLD 1 AT 12. WHAT DO YOU HOLD NOW? TYPE IT, THEN ENTER.', answer: () => 2, setup: g => setPhones(g, [B3, S1], 'answer') },
    { say: 'BELL! A LOAF... SORRY, A LOT IS WORTH 11 NOW. THAT PRICE IS THE MARK. YOU PAID 30 AND GOT 12 BACK.', setup: g => setPhones(g, [B3, S1], 'calls') },
    { say: 'THAT IS -18 CASH. YOUR 2 LOTS ARE WORTH 22. SO YOUR PROFIT IS 22 - 18. TYPE IT.', answer: () => 4, setup: g => setPhones(g, [B3, S1], 'answer', 'pnl', 11) },
    { say: 'IN THE REAL GAME THE CALLS VANISH. HOLD THE NUMBERS IN YOUR HEAD. 3 SPILLS COST A LIFE.' },
  ],
  done: (g, start) => g.caught > start.caught, retry: () => false,
  step(g, dt, held, ui) { g.step(dt); if (g.phase === 'check' && g.result.ok && g.clock > 1.1) g.enter(); },
  press(g, code, repeat) {
    if (code === 'ArrowLeft' || code === 'KeyA') return g.go(-1), true;
    if (code === 'ArrowRight' || code === 'KeyD') return g.go(1), true;
    const d = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1], ch = d ?? { Minus: '-', NumpadSubtract: '-', Backspace: 'back' }[code];
    if (ch === undefined) return false;
    if (!repeat || ch === 'back') g.type(ch); return true;
  },
  confirm: g => g.enter(),
  event(e, g, { sfx, juice, miss, ui }) {
    if (e.type === 'move') sfx('step', { vol: .5 }); if (e.type === 'drip') sfx('tick', { vol: .22 }); if (e.type === 'type') { sfx('select', { vol: .6 }); ui.typed = 0; }
    if (e.type === 'call') { sfx('phone', { vol: .5, pitch: e.phone ? 1.15 : 1, pan: e.phone ? .7 : -.7 }); ui.ring[e.phone] = .5; juice.hit(1); }
    if (e.type === 'catch') { sfx('pop', { vol: .6 }); juice.pop(`+${e.points}`, LX(e.lane) + 9, 160, INK); juice.burst(LX(e.lane) + 8, 160, INK, 6, 40); ui.caught = 0; }
    if (e.type === 'spill') { sfx('whiff'); juice.hit(2); juice.burst(LX(e.lane) + 8, 184, INK, 12, 50); juice.pop(`SPILL ${(g.spills - 1) % 3 + 1} OF 3`, LX(e.lane) + 9, 160, INK); ui.splat = { lane: e.lane, t: 0 }; }
    if (e.type === 'bell') { sfx('bell'); juice.hit(3); ui.typed = 0; }
    if (e.type === 'right') { sfx('clear', { pitch: e.asked === 'pnl' ? 1.2 : 1 }); sfx('crowdUp', { vol: .35 }); juice.pop(`RIGHT! +${e.points}`, 200, 149, '#e4f0c8', 'big', 1.2); for (const a of [150, 200, 250]) juice.burst(a, 84, ['#e4f0c8', GLASS], 8, 90, 'paper'); }
    if (e.type === 'hurt') { sfx('hurt'); sfx('zap', { vol: .7 }); juice.hit(6, .25, INK); if (e.why === 'spill') juice.pop('3 SPILLS: -1 LIFE', 200, 100, INK, 'big', 1.6); }
    if (e.type === 'hurt' && e.why === 'sum') {
      const w = g.wrong.at(-1), told = w.trades.slice(-4).map(d => `${d.side > 0 ? '+' : '-'}${d.lots}${w.asked === 'pnl' ? `@${d.price}` : ''}`).join(' ');
      miss({ skill: 'mental', q: w.asked === 'pos' ? `Position after ${w.trades.length > 4 ? '.. ' : ''}${told}` : `Profit at ${w.mark}: ${w.trades.length > 4 ? '.. ' : ''}${told}`,
        yours: w.given === null ? 'out of time' : signed(w.given), right: signed(w.truth), why: w.asked === 'pos' ? 'Carry one running total. Say it out loud after every call.' : `Count each trade by its gap from ${w.home}, then add position times (mark - ${w.home}).` });
    }
    if (e.type === 'level') sfx('levelup', { vol: .6 });
    if (e.type === 'round' && ui.real) {
      const n = e.level, c = A.phoneRound(n); juice.say(`ROUND ${n}`, n === 1 ? 'Start from nothing. Only your position this time.' : n === 2 ? 'Now your profit as well.' : n === 6 ? 'Sometimes both phones at once.' : `${c.trades} trades, prices near ${c.home}.`, 1.3);
    }
  },
  back(x, t, g) { backdrop(x, g ? 'office' : 'glass', y => glass(y, !!g)); },
  draw(x, g, ui, t) {
    text(x, `SCORE ${g.score}`, 14, 17, { col: INK }); text(x, `ROUND ${g.level}`, 200, 17, { col: INK, align: 'center' }); lives(x, g.lives, 356, 10, INK, 'rgba(24,35,26,.16)', t);
    rect(x, INK, 10, 21, 380, 1);
    const wrong = g.phase === 'check' && !g.result.ok; for (const s of [0, 1]) phoneSide(x, wrong ? null : g.calls[s], s, ui.ring[s], t);
    if (wrong) return checkTape(x, g);
    if (g.phase !== 'calls') return answerPad(x, g, ui, t);
    // the machine up top: a light over each spout, then every place a cup can be, faintly, and the ones that are there
    rect(x, SHADE, 137.5, 28.5, 128, 9); rect(x, INK, 136, 27, 128, 9); text(x, 'COFFEE', 200, 34.5, { col: GLASS, align: 'center' });
    for (let l = 0; l < A.LANES; l++) { const on = g.cups.some(c => c.lane === l); rect(x, INK, LX(l) + 5, 36, 5, on ? 7 : 4); if (on && t % .3 < .15) rect(x, '#e4f0c8', LX(l) + 6.5, 37.5, 2, 2); }
    for (let l = 0; l < A.LANES; l++) for (let s = 0; s < A.STEPS; s++) art(x, CUPS[s % 2], ink(GHOST), LX(l), SYL(s) - 3);
    for (const c of g.cups) seg(x, CUPS[c.step % 2], LX(c.lane), SYL(c.step) - 3);
    for (let l = 0; l < A.LANES; l++) if (l !== g.you) art(x, CLERK, ink(GHOST), LX(l) - 3, 164);
    seg(x, t % .5 < .25 ? CLERK : CLERK2, LX(g.you) - 3, 164 + (ui.caught < .12 ? 2 : 0)); if (ui.splat?.t < .7) seg(x, SPLAT, LX(ui.splat.lane) - 2, 181);
    rect(x, INK, 134, 186, 132, 1); text(x, 'SPILLS', 14, 192, { col: INK }); for (let i = 0; i < 3; i++) art(x, CUPS[0], ink(i < g.spills % 3 || i === 2 && g.spills % 3 === 2 && t % .6 < .25 ? INK : 'rgba(24,35,26,.16)'), 48 + i * 17, 183);
    for (let l = 0; l < A.LANES; l++) ui.hot.push({ x: LX(l) - 3, y: 30, w: 24, h: 160, act: () => { while (g.you !== l && g.go(Math.sign(l - g.you))); } });
  },
  mascot: (x, X0, Y0, t, mood) => { seg(x, t % .6 < .3 ? CLERK : CLERK2, X0 + 5, Y0 + 7); if (mood !== 'ow') seg(x, CUPS[0], X0 + 9, Y0 - 3); else seg(x, SPLAT, X0 + 6, Y0 + 24); },
  over(g) {
    const w = g.wrong.at(-1), stats = [['ANSWERS RIGHT', `${g.right}/${g.asks}`], ['COFFEES', g.caught]]; if (!w) return [stats, 'The coffee got you, not the maths.', 'Fast way: glance down only when a cup is halfway. Between cups, listen.'];
    const pos = A.position(w.trades), b = A.banked(w.trades, w.home);
    const how = w.asked === 'pos' ? 'Fast way: one running total, said out loud after every call. "Plus 3. Plus 2." Never the list of trades.'
      : `Fast way: call ${w.home} home. Bank each trade's gap from it: ${signed(b)}. Then ${pos} x (${w.mark} - ${w.home}) = ${pos * (w.mark - w.home)}. Together ${signed(w.truth)}.`;
    return [stats, `${w.asked === 'pos' ? 'Position' : 'Profit'} was ${signed(w.truth)}. You ${w.given === null ? 'ran out of time' : `said ${signed(w.given)}`}.`, how];
  },
  skill: g => ({ mental: g.asks ? g.right / g.asks : .3 }),
};
/** The toy itself: a plum shell round the glass, and (in the game) a pale office printed on the glass under the ink. */
function glass(x, office) {
  rect(x, '#5a3a5e', -8, -8, W + 16, H + 16); rect(x, '#7d5580', -8, -8, W + 16, 10); rect(x, '#3e2744', -8, 223, W + 16, 12); rect(x, '#2a1a30', 3, 2, W - 6, H - 4); rect(x, '#2a1a30', 2, 3, W - 4, H - 6);
  for (const [a, b] of [[-2, -2], [398, -2], [-2, 224], [398, 224]]) rect(x, '#c9a8cc', a, b, 3, 3);
  rect(x, GLASS, 5, 4, W - 10, H - 8); rect(x, '#c2d0a4', 5, 4, W - 10, 18);
  if (office) {
    rect(x, '#bfcaa0', 5, 22, 390, 150); for (let i = 0; i < 20; i++) rect(x, 'rgba(255,255,255,.10)', 5 + i * 20, 22, 9, 150); // striped wallpaper
    for (const X0 of [10, 278]) { // a window each side, somebody else's evening in it
      rect(x, '#a8b48c', X0, 26, 112, 86); rect(x, '#d8c0a8', X0 + 2, 28, 108, 82); rect(x, '#e0ceb0', X0 + 2, 28, 108, 30); rect(x, '#e6b89a', X0 + 2, 84, 108, 26);
      for (let i = 0; i < 9; i++) { const h = 16 + noise(i + X0) * 38; rect(x, i % 2 ? '#b8aea8' : '#aab0a4', X0 + 2 + i * 12, 110 - h, 12, h); for (let k = 0; k < h - 6; k += 6) if (noise(i * 7 + k + X0) > .5) rect(x, '#ecd8a0', X0 + 5 + i * 12, 113 - h + k, 2, 2.5); } rect(x, '#a8b48c', X0 + 55, 28, 2, 82); rect(x, '#d0d8b8', X0 - 2, 111, 116, 3);
    }
    rect(x, '#d3dcb8', 131, 22, 138, 164); rect(x, '#a9b58e', 130, 22, 1, 164); rect(x, '#a9b58e', 269, 22, 1, 164); for (let l = 0; l < A.LANES; l++) rect(x, 'rgba(255,255,255,.22)', LX(l) + 1, 40, 13, 124);
    rect(x, '#c0987c', 5, 158, 125, 6); rect(x, '#d4b094', 5, 158, 125, 1.5); rect(x, '#c0987c', 270, 158, 125, 6); rect(x, '#d4b094', 270, 158, 125, 1.5); for (const a of [12, 118, 276, 384]) rect(x, '#b08a70', a, 164, 5, 22); // desks
    for (const [a, c] of [[14, '#d89888'], [108, '#98b4a8'], [282, '#98b4a8'], [376, '#d89888']]) { rect(x, c, a, 150, 8, 8); rect(x, c, a + 8, 152, 2.5, 4); }
    x.save(); x.beginPath(); x.rect(5, 4, W - 10, H - 8); x.clip(); sky(x, ['#b0bc94', '#a6b28a', '#9eaa84'], 186, 221); x.restore(); for (let i = 0; i < 14; i++) rect(x, 'rgba(255,255,255,.12)', 5 + i * 29, 186, 14, 35);
  } else { rect(x, '#bccb9e', 5, 22, 390, 198); for (let i = 0; i < 33; i++) rect(x, 'rgba(255,255,255,.09)', 5 + i * 12, 22, 5, 198); }
  x.globalAlpha = .16; x.fillStyle = '#fff'; for (const [a, w] of [[60, 46], [118, 12]]) { x.beginPath(); x.moveTo(a, 4); x.lineTo(a + w, 4); x.lineTo(a + w - 90, 221); x.lineTo(Math.max(5, a - 90), 221); x.fill(); } x.globalAlpha = 1; // a streak of light on the glass
  rect(x, 'rgba(24,35,26,.28)', 5, 4, W - 10, 1.5); rect(x, 'rgba(24,35,26,.2)', 5, 4, 1.5, H - 8);
}
const callText = c => `${c.side > 0 ? 'BOUGHT' : 'SOLD'} ${c.lots} AT ${c.price}`;
function paintPhone(x, col, hole) { // a desk phone with a dial, 60 x 40
  rect(x, col, 14, 15, 32, 4); rect(x, col, 10, 19, 40, 4); rect(x, col, 7, 23, 46, 5); rect(x, col, 5, 28, 50, 6); rect(x, col, 4, 34, 52, 3); rect(x, col, 7, 37, 6, 1.5); rect(x, col, 47, 37, 6, 1.5); rect(x, col, 18, 11, 4, 4); rect(x, col, 38, 11, 4, 4);
  if (!hole) return; for (let i = 0; i < 10; i++) { const a = i * .628 + .3; rect(x, hole, Math.round((30 + Math.cos(a) * 8) * 2) / 2 - 1, Math.round((27 + Math.sin(a) * 6.5) * 2) / 2 - 1, 2, 2); } rect(x, hole, 28.5, 25.5, 3, 3);
}
function paintHandset(x, col) { rect(x, col, 8, 0, 44, 5); rect(x, col, 5, 1.5, 50, 5); rect(x, col, 3, 4, 12, 7); rect(x, col, 45, 4, 12, 7); rect(x, col, 5, 11, 8, 1.5); rect(x, col, 47, 11, 8, 1.5); }
function phoneSide(x, c, s, ring, t) {
  const X0 = s ? 278 : 10, wob = ring > 0 ? Math.round(Math.sin(t * 60) * 2) : 0, up = ring > 0 ? 5 + Math.abs(Math.sin(t * 30)) * 3 : c ? 3 : 0;
  x.imageSmoothingEnabled = false; for (const [n, col, hole, d] of [['Shade', SHADE, null, 1.5], ['Ink', INK, GLASS, 0]]) { x.drawImage(once('phone' + n, 60, 40, y => paintPhone(y, col, hole)), X0 + 26 + d, 120.5 + d, 60, 40); x.drawImage(once('handset' + n, 60, 14, y => paintHandset(y, col)), X0 + 26 + wob + d, 122 - up + d, 60, 14); }
  if (ring > 0) for (const k of [0, 1, 2]) { rect(x, INK, X0 + 16 - k * 6, 124 + k * 3 - 4, 2, 18 - k * 5 + 4); rect(x, INK, X0 + 94 + k * 6, 124 + k * 3 - 4, 2, 18 - k * 5 + 4); }
  text(x, s ? 'PHONE 2' : 'PHONE 1', X0 + 56, 176, { col: INK, align: 'center' });
  if (!c) return;
  rect(x, SHADE, X0 + 2, 42, 112, 66); rect(x, INK, X0 + 1, 40, 110, 66); rect(x, INK, X0, 41, 112, 64); for (let i = 0; i < 5; i++) rect(x, INK, X0 + 51 + i, 106 + i * 1.5, 10 - i * 2, 1.5); rect(x, '#e4f0c8', X0 + 3, 43, 106, .5); rect(x, '#e4f0c8', X0 + 3, 102.5, 106, .5);
  text(x, c.side > 0 ? 'YOU BOUGHT' : 'YOU SOLD', X0 + 56, 57, { col: GLASS, align: 'center' });
  text(x, `${c.side > 0 ? '+' : '-'}${c.lots}`, X0 + 56, 81, { f: 'big', scale: 2, col: '#e4f0c8', align: 'center' }); text(x, `AT ${c.price}`, X0 + 56, 98, { f: 'big', col: '#e4f0c8', align: 'center' });
}
function answerPad(x, g, ui, t) {
  const pos = g.asked === 'pos', ok = g.phase === 'check', cur = !ok && t % .8 < .5 ? '_' : ' ', late = !ok && g.timeLeft() < .3, bump = ui.typed < .1 ? 1 : 0;
  rect(x, SHADE, 136, 28, 132, 126); rect(x, INK, 134, 27, 132, 124); rect(x, INK, 135, 26, 130, 126); rect(x, '#e4f0c8', 137, 29, 126, .5); rect(x, '#e4f0c8', 137, 148.5, 126, .5);
  if (!ok) { rect(x, '#3a4a3a', 142, 140, 116, 5); if (!late || Math.sin(t * 16) > -.3) rect(x, late ? '#fff' : '#e4f0c8', 142, 140, 116 * clamp(g.timeLeft()), 5); for (let i = 1; i < 9; i++) rect(x, INK, 142 + i * 13, 140, 1, 5); }
  text(x, pos ? 'WHAT DO YOU HOLD?' : 'WHAT IS YOUR PROFIT?', 200, 42, { col: '#e4f0c8', align: 'center' });
  if (pos) text(x, 'BOUGHT IS +, SOLD IS -', 200, 56, { col: GLASS, align: 'center' });
  else { text(x, 'THE MARK IS', 200, 56, { col: GLASS, align: 'center' }); text(x, g.mark, 200, 78, { f: 'big', scale: 2, col: '#e4f0c8', align: 'center' }); }
  rect(x, '#2c3a2c', 150, 88, 100, 32); text(x, ok ? signed(g.result.truth) : (g.entry || '') + cur, 200, 112 + bump, { f: 'big', scale: 2, col: ok ? '#fff' : '#e4f0c8', align: 'center' });
  if (!TOUCH.on) ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '<'].forEach((c, i) => {
    const X0 = 135 + (i % 6) * 22, Y0 = 156 + Math.floor(i / 6) * 17; rect(x, SHADE, X0 + 1.5, Y0 + 1.5, 20, 15); rect(x, INK, X0, Y0, 20, 15); rect(x, '#3a4a3a', X0 + 1, Y0 + 1, 18, 1); text(x, c, X0 + 10, Y0 + 11, { col: '#e4f0c8', align: 'center' });
    ui.hot.push({ x: X0, y: Y0, w: 21, h: 16, act: () => g.type(c === '<' ? 'back' : c) });
  });
}
/** The working, line by line, after a wrong answer: a paper roll laid over the glass. */
function checkTape(x, g) {
  const w = g.wrong.at(-1), pnl = w.asked === 'pnl', rows = w.trades, o = { col: INK }, right = { col: INK, align: 'right' }; let hold = 0, bank = 0;
  const h = 96 + rows.length * 12 - 25; rect(x, SHADE, 48, 29, 310, h + 2); rect(x, '#eef4d8', 45, 26, 310, h); for (let i = 0; i < 39; i++) rect(x, '#eef4d8', 45 + i * 8, 26 + h, 4, 2); rect(x, 'rgba(24,35,26,.08)', 45, 62, 310, 14); for (let i = 0; i < rows.length; i += 2) rect(x, 'rgba(24,35,26,.05)', 45, 78 + i * 12, 310, 12);
  text(x, `IT WAS ${signed(w.truth)}`, 200, 42, { f: 'big', col: INK, align: 'center' }); text(x, w.given === null ? 'OUT OF TIME' : `YOU SAID ${signed(w.given)}`, 200, 56, { col: INK, align: 'center' });
  text(x, 'TRADE', 70, 72, o); text(x, 'HOLD', 220, 72, right); if (pnl) text(x, `GAP FROM ${w.home}`, 330, 72, right); rect(x, INK, 66, 76, 268, 1);
  rows.forEach((d, i) => {
    const Y0 = 87 + i * 12, gain = d.side * d.lots * (w.home - d.price); hold += d.side * d.lots; bank += gain;
    text(x, callText(d), 70, Y0, o); text(x, signed(hold), 220, Y0, right); if (pnl) text(x, signed(gain), 330, Y0, right);
  });
  const Y0 = 90 + rows.length * 12; rect(x, INK, 66, Y0 - 9, 268, 1);
  if (pnl) text(x, `MARK ${w.mark}:  ${signed(bank)} BANKED,  PLUS ${hold} X (${w.mark} - ${w.home}) = ${signed(w.truth)}`, 200, Y0 + 4, { col: INK, align: 'center' });
}

const CABS = { net, stale, phones };

// ================================================================== the room
/** Nobody is playing, so each machine plays itself: a real game, a so-so robot, drawn in a few big pixels. */
function attract(id) {
  let g, seed = 5, wait = 0, plan = null, bird = [40, 30], over = 0; const fresh = () => { g = CABS[id].make(seed += 31, { level: id === 'phones' ? 1 : 2 }); plan = null; over = 0; }; fresh();
  const think = {
    net(dt) {
      if (!g.now) return; if (plan === null) { const fit = g.cols.findIndex(c => c.length && A.sum(c) === -g.now.v); plan = fit >= 0 ? fit : g.cols.map((c, i) => [c.length, i]).sort((a, b) => a[0] - b[0])[0][1]; wait = .3; }
      if ((wait -= dt) > 0) return; const n = g.drops; if (g.now.col !== plan) { g.move(Math.sign(plan - g.now.col)); wait = .18; } else if (g.now.y > 1.4) { g.drop(); if (g.drops !== n) plan = null; }
    },
    stale(dt) { if ((wait -= dt) > 0) return; const s = g.stalls.find(q => q.stale && !q.shut); if (s && g.clock > .7) { g.peck(s.i); bird = [14 + (s.i % 3) * 32, 24 + (s.i / 3 | 0) * 28]; } else bird = [46, 62]; wait = .9; },
    phones(dt) { if ((wait -= dt) > 0) return; wait = .22; const c = g.cups[0]; if (c && c.lane !== g.you) g.go(Math.sign(c.lane - g.you)); if (g.phase === 'answer' && g.clock > 1.6) { g.entry = String(g.answer()); g.enter(); } else if (g.phase === 'check') g.enter(); },
  };
  const box = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const show = {
    net(x) {
      box(x, '#121748', 0, 0, 96, 72); box(x, '#643068', 0, 34, 96, 14); box(x, '#cf5f45', 0, 48, 96, 8); for (let i = 0; i < 9; i++) box(x, '#090b28', i * 11, 72 - 14 - (i * 7) % 17, 9, 40); box(x, '#4a58b8', 15, 0, 66, 72); box(x, '#080c2a', 17, 0, 62, 70);
      g.cols.forEach((c, i) => c.forEach((v, k) => { const Y0 = 60 - k * 10; box(x, v > 0 ? '#ff8f3f' : '#49c3ff', 18 + i * 12, Y0, 11, 9); box(x, v > 0 ? '#ffd09a' : '#c0efff', 18 + i * 12, Y0, 11, 2); for (let a = 0; a < Math.min(3, Math.abs(v)); a++) box(x, '#140d22', 20 + i * 12 + a * 3, Y0 + 4, 2, 3); }));
      if (g.now) box(x, g.now.v > 0 ? '#ffc27a' : '#a5e6ff', 18 + g.now.col * 12, g.now.y * 10 - 0, 11, 9);
    },
    stale(x, t) {
      box(x, '#48255c', 0, 0, 96, 72); box(x, '#142420', 26, 1, 44, 10); box(x, '#ffe06a', 40, 3, 6, 6); box(x, '#ffe06a', 49, 3, 6, 6); box(x, '#3a2136', 0, 64, 96, 8);
      g.stalls.forEach((s, i) => { const a = 2 + (i % 3) * 32, b = 13 + (i / 3 | 0) * 26; box(x, '#8a5a3a', a, b, 28, 23); for (let k = 0; k < 4; k++) box(x, k % 2 ? '#fff4dc' : AWN[i], a + k * 7, b, 7, 6); box(x, s.shut ? '#2fae6c' : s.blink > .05 ? '#d9c69a' : '#fff6e2', a + 3, b + 8, 22, 10); if (!s.shut) { box(x, '#2a1a24', a + 5, b + 11, 7, 5); box(x, '#2a1a24', a + 16, b + 11, 7, 5); } });
      box(x, '#b9c0cf', bird[0], bird[1], 9, 6); box(x, '#8b93a8', bird[0] + 6, bird[1] - 4, 5, 5); box(x, '#ff9a3a', bird[0] + 11, bird[1] - 2, 3, 2); if (t % .4 < .2) box(x, '#e0e5f0', bird[0], bird[1] - 3, 5, 3);
    },
    phones(x, t) {
      box(x, '#c2d0a4', 0, 0, 96, 72); box(x, '#d8c0a8', 2, 6, 24, 24); box(x, '#d8c0a8', 70, 6, 24, 24); const I = INK; for (const a of [4, 74]) { box(x, I, a, 44, 18, 4); box(x, I, a + 2, 48, 14, 10); }
      g.calls.forEach((c, i) => { if (!c) return; const a = i ? 70 : 2; box(x, I, a, 6, 24, 26); box(x, '#e4f0c8', a + 4, 17, 6, 2); if (c.side > 0) box(x, '#e4f0c8', a + 6, 15, 2, 6); box(x, '#e4f0c8', a + 13, 13, 6, 9); });
      if (g.phase === 'calls') { box(x, I, 30, 3, 36, 4); for (const c of g.cups) box(x, I, 31 + c.lane * 7, 9 + c.step * 7, 6, 5); const a = 29 + g.you * 7; box(x, I, a, 53, 10, 2); box(x, I, a + 3, 55, 4, 5); box(x, I, a + 2, 60, 6, 7); } else { box(x, I, 29, 6, 38, 50); box(x, '#e4f0c8', 40, 24, 6, 3); if (t % .6 < .4) box(x, '#e4f0c8', 50, 20, 7, 12); }
    },
  };
  return { tick(x, dt, t) { if (g.over) { if ((over += dt) > 1.5) fresh(); } else { think[id](dt); g.step(dt); } g.events.length = 0; show[id](x, t); } };
}
/** The lit sign over a cabinet: each game's own colours and a row of its own pieces behind the name. */
function marquee(c) {
  const t = tex(248, 70, x => {
    x.save(); x.scale(2, 2);
    if (c.id === 'net') { rect(x, '#141c5a', 0, 0, 124, 35); for (let i = 0; i < 13; i++) { rect(x, i % 2 ? '#e2661f' : '#2585d0', i * 10, i % 3 * 2, 9, 7); rect(x, i % 2 ? '#ffb27a' : '#a5e6ff', i * 10, i % 3 * 2, 9, 1); rect(x, i % 2 ? '#2585d0' : '#e2661f', i * 10, 28 - i % 3 * 2, 9, 7); } }
    else if (c.id === 'stale') { rect(x, '#5a1a34', 0, 0, 124, 35); for (let i = 0; i < 11; i++) { rect(x, i % 2 ? '#ffe8c0' : '#d8324a', i * 12, 0, 12, 7); rect(x, i % 2 ? '#ffe8c0' : '#d8324a', i * 12 + 2, 7, 8, 2); } art(x, PIGEON, BIRD, 4, 14, 1.2); art(x, LOAF, BREAD, 99, 19, 1.2); }
    else { rect(x, '#2c4a28', 0, 0, 124, 35); for (let i = 0; i < 11; i++) rect(x, '#416a38', i * 12, 0, 6, 35); }
    x.restore(); x.font = '24px "Press Start 2P"'; x.textAlign = 'center'; const Y0 = c.id === 'stale' ? 56 : 48;
    x.fillStyle = '#120a1c'; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) x.fillText(c.title, 125 + a, Y0 + b, c.id === 'stale' ? 130 : 236);
    x.fillStyle = c.id === 'phones' ? '#e4f8c0' : '#fff0b0'; x.fillText(c.title, 125, Y0, c.id === 'stale' ? 130 : 236);
  });
  t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return plane(1.24, .35, fitted(t, .9));
}
function cabinet(c, i) {
  const t = tex(96, 72, x => rect(x, '#0a0a18', 0, 0, 96, 72)); t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  const [side, dark2, stripe] = [['#3f2fa8', '#241a66', '#ff8f3f'], ['#b83a48', '#6e1c34', '#ffcf5a'], ['#437a56', '#234636', '#e4f8c0']][i], trim = mat(c.col, { glow: 1 }), body = '#1d1830';
  const shell = OL(group(
    box(1.3, 1.05, .9, body, 0, .53, 0), box(1.3, .12, .62, side, 0, 1.12, .28, [.22, 0, 0]), box(1.3, 1.25, .5, body, 0, 1.68, -.2), box(1.3, .4, .74, side, 0, 2.42, -.08), box(1.3, .1, .5, dark2, 0, 2.67, -.12),
    ...[-1, 1].flatMap(s => [box(.08, 2.6, .96, side, s * .68, 1.3, -.02), box(.02, .16, .97, stripe, s * .725, .5, -.02, [.5, 0, 0]), box(.02, .16, .97, stripe, s * .725, .85, -.02, [.5, 0, 0]), box(.03, 2.6, .03, trim, s * .68, 1.3, .47)]),
    box(1.3, .04, .03, trim, 0, 2.21, .3), box(1.3, .04, .03, trim, 0, 2.62, .3), box(1.24, .06, .1, '#0c0a18', 0, 1.18, .02), box(1.2, .16, .02, dark2, 0, .08, .46),
    box(.46, .5, .03, '#2c2644', 0, .58, .455), box(.36, .24, .02, '#0d0a18', 0, .66, .475), ...[-.08, .08].map(a => box(.06, .1, .03, mat('#ff4a5a', { glow: 1.6 }), a, .68, .49)), box(.2, .07, .03, '#0d0a18', 0, .42, .48),
    box(.05, .16, .05, '#c9ccd8', -.3, 1.24, .32), ball(.075, mat('#ff3f58', { glow: .25 }), -.3, 1.36, .32, 1, 8, 6),
    ...[0, 1, 2].map(k => cyl(.06, .06, .05, 8, mat(['#ffd23a', '#4ae08a', '#49c3ff'][k], { glow: .8 }), .08 + k * .18, 1.21 - (k % 2) * .02, .28 + (k % 2) * .09)),
  ));
  const face = plane(1.14, .855, fitted(t, c.lcd ? .4 : 1.2), 0, 1.62, .062), sign = marquee(c); sign.position.set(0, 2.42, .31);
  const g = group(bake(shell), face, sign); g.position.set(X(i), 0, -.6); g.userData = { tex: t, pen: t.image.getContext('2d'), game: attract(ORDER[i]) }; g.userData.pen.imageSmoothingEnabled = false; return g;
}
/** Everything that stands still: carpet, painted wall, panelling, posters, and a ceiling low enough to touch. */
function room() {
  const g = new THREE.Group(), carpet = mat('#fff', { map: tex(96, 96, x => { // squiggles, rings and wedges, as the law requires
    rect(x, '#1d1446', 0, 0, 96, 96); for (let i = 0; i < 90; i++) rect(x, i % 2 ? '#2a1c5c' : '#170f38', noise(i) * 96 | 0, noise(i + 200) * 96 | 0, 2, 2);
    [[8, 10, '#ff4f9a'], [56, 6, '#3fe0c0'], [30, 40, '#ffb627'], [76, 50, '#ff4f9a'], [10, 70, '#3fe0c0'], [58, 80, '#ffb627']].forEach(([a, b, c], i) => { if (i % 3 === 2) { x.strokeStyle = c; x.lineWidth = 2; x.beginPath(); x.arc(a + 5, b + 5, 5, 0, 7); x.stroke(); } else for (let k = 0; k < 7; k++) rect(x, c, a + k * 2, b + (i % 2 ? k : (k % 2) * 3), 2, 2); });
  }, 3.4, 3.4) });
  const mural = tex(384, 112, (x, w, h) => { // fat painted stripes that swoop up behind the machines and round a big sun behind Dot
    x.imageSmoothingEnabled = true; rect(x, '#2a1c5a', 0, 0, w, h); for (let i = 0; i < 260; i++) rect(x, i % 2 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.09)', noise(i) * w | 0, noise(i + 500) * h | 0, 3, 2);
    ['#d85a2c', '#d8942c', '#c02f70', '#1f8f8c'].forEach((c, i) => {
      x.strokeStyle = c; x.lineWidth = 9; x.lineCap = 'butt'; const r = 58 - i * 10; x.beginPath(); x.moveTo(-4, 100 - i * 10); x.lineTo(196, 100 - i * 10); x.arc(196, 100 - i * 10 - r + i * 0, r, Math.PI / 2, 0, true); x.lineTo(196 + r, -4); x.stroke();
      x.beginPath(); x.arc(303, 66, 48 - i * 10, 0, 7); x.stroke();
    });
    for (let i = 0; i < 46; i++) rect(x, '#2a1c5a', noise(i + 40) * w | 0, noise(i + 77) * h | 0, 1 + noise(i) * 4 | 0, 1); // chipped
    for (const a of [40, 128, 232, 338]) { rect(x, 'rgba(10,4,30,.35)', a, 0, 1, h); rect(x, 'rgba(255,255,255,.07)', a + 1, 0, 1, h); }
    const grd = x.createLinearGradient(0, 0, 0, 40); grd.addColorStop(0, 'rgba(8,4,26,.75)'); grd.addColorStop(1, 'rgba(8,4,26,0)'); rect(x, grd, 0, 0, w, 40);
  });
  const panels = tex(64, 32, x => { rect(x, '#3a2050', 0, 0, 64, 32); for (let i = 0; i < 4; i++) { rect(x, '#4c2c66', i * 16 + 1, 2, 13, 28); rect(x, '#5e3a7a', i * 16 + 1, 2, 13, 1); rect(x, '#24123a', i * 16 + 15, 0, 1, 32); } }, 2, 1);
  const tiles = tex(64, 64, x => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { rect(x, (i + j) % 2 ? '#4a4070' : '#544a7c', i * 32, j * 32, 32, 32); for (let k = 0; k < 26; k++) rect(x, 'rgba(12,8,30,.35)', i * 32 + noise(k + i * 40) * 30 | 0, j * 32 + noise(k + j * 70 + 9) * 30 | 0, 1, 1); rect(x, '#8a7cb8', i * 32, j * 32, 32, 2); rect(x, '#8a7cb8', i * 32, j * 32, 2, 32); } rect(x, 'rgba(120,70,40,.4)', 38, 6, 16, 12); rect(x, 'rgba(120,70,40,.3)', 42, 4, 8, 18); }, 1.9, 1.9);
  g.add(plane(24, 14, carpet, 0, 0, 3, [-Math.PI / 2, 0, 0]), plane(14.4, 4.2, fitted(mural), 0, 2.1, -1.7), plane(24, 10, mat('#fff', { map: tiles }), 0, 3.5, 3.2, [Math.PI / 2, 0, 0]), box(24, .8, .1, mat('#fff', { map: panels }), 0, .4, -1.64));
  g.add(box(24, .07, .16, '#1a0f2c', 0, .83, -1.6), box(24, .035, .05, mat('#ff4f9a', { glow: 1.3 }), 0, .89, -1.6), box(24, .14, .16, '#1a0f2c', 0, 3.43, -1.62), box(24, .1, .1, '#1a0f2c', 0, .05, -1.55));
  for (const [a, c] of [[-3.7, '#3fe0ff'], [-.76, '#ff4f9a'], [2.2, '#3fe0ff'], [5, '#ff4f9a']]) g.add(box(.34, .06, 3.1, '#1a1430', a, 3.47, 1.7), box(.08, .07, 2.9, mat(c, { glow: 2.4 }), a - .07, 3.43, 1.7), box(.08, .07, 2.9, mat(c, { glow: 2.4 }), a + .07, 3.43, 1.7));
  g.add(box(.93, .02, .93, '#07050f', .5, 3.49, 1.45), limb([.3, 3.5, 1.4], [.42, 2.98, 1.5], .018, .018, '#0c0a14', 4), limb([.42, 2.98, 1.5], [.7, 3.5, 1.3], .018, .018, '#0c0a14', 4), limb([.6, 3.5, 1.6], [.64, 3.08, 1.62], .014, .014, '#a8324a', 4)); // a tile that never came back
  const paper = (w, h, X0, Y0, tilt, draw) => { const m = tex(w, h, draw); m.minFilter = THREE.NearestFilter; m.generateMipmaps = false; g.add(plane(w / 64, h / 64, fitted(m, .12), X0, Y0, -1.66 + .02, [0, 0, tilt])); };
  const line = (x, s, X0, Y0, c, f = 8) => { x.font = `${f}px Silkscreen`; x.textAlign = 'center'; x.fillStyle = c; x.fillText(s, X0, Y0); };
  paper(66, 78, -4.3, 2.5, .04, x => { rect(x, '#e8cc94', 0, 0, 66, 78); rect(x, '#d8324a', 3, 3, 60, 21); line(x, 'WANTED', 33, 18, '#fff4dc', 13); art(x, PIGEON, BIRD, 6, 27, 3); });
  // prizes on a shelf: nobody has ever had enough tickets
  g.add(OL(group(box(1.1, .05, .3, '#5a3422', 4.3, 1.95, -1.5), ball(.15, '#8b93a8', 4.05, 2.12, -1.48, 1, 8, 6), ball(.1, '#a9b1c6', 4.12, 2.31, -1.44, 1, 7, 5), box(.12, .22, .12, '#ffb627', 4.38, 2.09, -1.48), cyl(.1, .07, .22, 7, '#d8324a', 4.62, 2.09, -1.48))));
  return bake(g);
}
/** Dot's corner: a riser, a booth with lights on the front that follow the beat, two decks, two stacks of speakers. */
function booth() {
  const led = tex(64, 24, x => rect(x, '#0a0818', 0, 0, 64, 24)); led.minFilter = THREE.NearestFilter; led.generateMipmaps = false;
  const g = group(box(2.1, .3, 1.7, '#2c1a48', 0, .15, -.55), box(2.12, .04, .04, mat('#6dffb0', { glow: 1.5 }), 0, .29, .31), box(1.96, .92, .56, '#241a40', 0, .76, .02), box(2.08, .09, .72, '#5c4a7a', 0, 1.24, 0), box(2.08, .03, .03, mat('#ff4f9a', { glow: 1.4 }), 0, 1.24, .37), box(.34, .07, .46, '#14101f', 0, 1.31, 0));
  for (const s of [-1, 1]) g.add(box(.72, .07, .56, '#c9ccd8', s * .62, 1.31, 0), cyl(.25, .25, .03, 14, '#14101f', s * .6, 1.36, 0), cyl(.09, .09, .04, 8, s > 0 ? '#ff5a4a' : '#3fe0c0', s * .6, 1.37, 0), limb([s * .6 + .28, 1.4, -.2], [s * .6 + .12, 1.4, .12], .018, .018, '#fff', 4));
  for (let i = 0; i < 4; i++) g.add(ball(.026, mat(['#ff4a5a', '#ffd23a', '#4ae08a', '#49c3ff'][i], { glow: 1.6 }), -.1 + i * .066, 1.36, .14, 1, 5, 4));
  for (const [X0, Z0, s] of [[-.98, -1.36, 1], [1.5, -.75, 1]]) for (const y of [0, .98]) g.add(box(.78, .94, .6, '#1d182c', X0, y + .49, Z0), cyl(.27, .27, .04, 12, '#4a4260', X0, y + .36, Z0 + .31, [Math.PI / 2, 0, 0]), cyl(.11, .11, .06, 10, '#c9ccd8', X0, y + .36, Z0 + .32, [Math.PI / 2, 0, 0]), cyl(.13, .13, .04, 10, '#6a5e88', X0, y + .76, Z0 + .31, [Math.PI / 2, 0, 0]));
  const mug = cyl(.05, .045, .11, 7, '#ffb627', -.97, 1.34, .24); g.add(mug, box(.16, .02, .22, '#efe4c8', .93, 1.3, .2, [0, .4, 0]));
  const all = group(bake(OL(g)), plane(1.86, .7, fitted(led, 1.3), 0, .76, .305)); all.userData = { led, pen: led.image.getContext('2d') }; return all;
}
/** The near edge of the picture: two stools with other people's evenings on them, and a string of flags. */
function near() {
  const g = group();
  const a = stool('#d8324a'); a.position.set(-2.06, 0, 4.3); a.scale.setScalar(1.15); const b = stool('#2a9a90'); b.position.set(2.12, 0, 4.2); b.scale.setScalar(1.15); g.add(a, b);
  g.add(OL(group(cyl(.11, .08, .24, 8, '#ff4f9a', -2.14, .92, 4.3), cyl(.115, .115, .02, 8, '#fff4dc', -2.14, 1.05, 4.3), limb([-2.12, 1.05, 4.3], [-2.06, 1.24, 4.3], .012, .012, '#fff', 4), box(.12, .02, .2, '#ffe06a', -1.94, .81, 4.4, [0, .5, 0])))); // a slush, and tickets
  g.add(OL(group(ball(.15, '#8b93a8', 2.12, .94, 4.2, [1, .92, 1.1], 8, 6), ball(.1, '#a9b1c6', 2.06, 1.13, 4.24, 1, 8, 6), box(.08, .03, .04, '#ff9a3a', 1.97, 1.12, 4.28), ball(.02, '#17131c', 2.0, 1.16, 4.32, 1, 5, 4)))); // a toy pigeon somebody actually won
  for (let i = 0; i < 17; i++) { const k = (i - 8) / 8, X0 = k * 3.7, Y0 = 3.2 - .28 * (1 - k * k); g.add(box(.48, .012, .012, '#17102a', X0, Y0, 3.3, [0, 0, k * .16]), ...(i % 2 ? [box(.2, .15, .01, mat(['#ff7a3a', '#f0408a', '#2ab8b0', '#ffb83a'][(i >> 1) % 4], { glow: .35 }), X0, Y0 - .08, 3.3, [0, 0, k * .16])] : [])); }
  return bake(g);
}

const HELLO = ['WELCOME TO THE CORNER. THREE MACHINES. ALL OF THEM ARE SECRETLY WORK.', 'PICK ONE. BEAT THE REGULARS. BEEP.'];

/** The screen. args.cab ('net', 'stale', 'phones') goes straight to a machine. */
export function createArcade(ctx, { cab } = {}) {
  const { audio } = ctx, sfx = (n, o) => ctx.sfx(n, o), mine = () => ctx.save.data.rooms?.arcade || {};
  const store = change => ctx.save.put({ rooms: { ...ctx.save.data.rooms, arcade: { ...mine(), ...change } } });
  const scene = new THREE.Scene(), all = new THREE.Group(), home = new THREE.Vector3(0, 1.75, 9), camera = cam(33, [0, 1.75, 9], [0, 1.5, 0]);
  const cabs = ORDER.map((id, i) => cabinet(CABS[id], i)), dot = summon('dot', { pose: 'mix' }), you = make(ctx.hero, { pose: 'idle' }), stand = booth(), DOTX = 3.02;
  dot.root.position.set(DOTX, .3, -.5); dot.root.rotation.y = -.16; stand.position.set(DOTX, 0, .1); stand.rotation.y = -.1; you.root.position.set(X(0) - .98, 0, .75);
  const glow = point('#ffb627', 11, 0, 1.7, 1.3), disc = pool(0, .02, .75, 1.3, '#ffffff', .6), sign = neon('ARCADE', '#ff5aa8', 2.5, .48, 54, 12, 8, 2.2);
  sign.position.set(-.76, 3.13, -1.46); scene.fog = new THREE.Fog('#160b2c', 11, 24);
  const frame = OL(group(box(2.75, .6, .12, '#170d28', -.76, 3.13, -1.55))), haze = beam([1.9, 3.3, 1.2], [DOTX, .3, -.4], .1, 1.3, '#ff9ae0', .13), haze2 = beam([4.2, 3.4, 1.0], [DOTX - .3, .3, -.4], .1, 1.2, '#6ae8ff', .11);
  all.add(room(), ...cabs, dot.root, you.root, disc, bake(frame), sign, stand, near(), haze, haze2, specks(44, [-5, 5, .4, 3.3, -1, 4], ['#ff9ac8', '#8fe8ff', '#ffe9b0'], .03, .6));
  for (const i of [0, 1, 2]) { const p = pool(X(i), .015, .35, .95, CABS[ORDER[i]].col, .28); all.add(p); }
  const mirror = new THREE.Group(), tiles = plane(1, 1, '#fff'); tiles.geometry.dispose(); tiles.geometry = new THREE.SphereGeometry(.3, 14, 10);
  tiles.material.dispose(); tiles.material = fitted(tex(56, 40, x => { for (let j = 0; j < 10; j++) for (let i = 0; i < 14; i++) { rect(x, '#1c1838', i * 4, j * 4, 4, 4); rect(x, ['#5a6496', '#8a94c8', '#3f4676', '#d8e2ff', '#6a5a9a', '#ff9ac8', '#4a5488'][(i * 5 + j * 3 + i * j) % 7], i * 4, j * 4, 3, 3); } }), .3); mirror.add(OL(group(tiles))); mirror.add(OL(group(box(.03, .5, .03, '#4a4462', 0, .5, 0)))); mirror.position.set(1.95, 2.93, .6);
  const dots = specks(60, [-6, 6, .9, 3.3, -1.62, -1.6], ['#ff9ac8', '#8fe8ff', '#ffe9b0'], .09, .42), dots2 = specks(40, [-6, 6, .03, .04, -1.2, 3], ['#ff9ac8', '#8fe8ff', '#ffe9b0'], .1, .3); all.add(mirror, dots, dots2);
  const pink = point('#ff4f9a', 22, -4.2, 2.9, 1.6), aqua = point('#3fd8ff', 24, 4.4, 2.9, 1.4), warm = point('#ffcf8a', 7, DOTX - .5, 2.5, 1.5);
  scene.add(all, new THREE.HemisphereLight('#8a7ae0', '#54285c', 1.7), sun('#ffe0ee', 1.5, [-3, 7, 9], [0, 0, -1], 7, 1024), glow, pink, aqua, warm);

  let mode = 'floor', at = Math.max(0, ORDER.indexOf(cab ?? mine().last)), k = 0, age = 0, speech = null, tick = 0, beats = 0, lean = 0, keysDown = new Set();
  let c = CABS[ORDER[at]], g = null, ui = null, juice = createJuice(CABS[ORDER[at]]), lesson = null, ending = null, initials = null, placed = -1, still = false;
  const session = { xp: 0, skills: {}, best: {}, say: '' };
  const hot = [], cabState = id => mine()[id] || {}, keep = (id, change) => store({ [id]: { ...cabState(id), ...change } });
  const say = lines => { speech = { lines: [].concat(lines), i: 0, n: 0 }; };
  const miss = m => { if (!lesson) ctx.miss?.(m); };
  if (!mine().met) { say(HELLO); store({ met: 1 }); }
  if (cab && CABS[cab]) { mode = 'dive'; k = 0; speech = null; }

  // ---- going from place to place
  const choose = d => { const to = clamp(at + d, 0, 2); if (to !== at) { at = to; c = CABS[ORDER[at]]; sfx('move'); } };
  const dive = () => { speech = null; mode = 'dive'; k = 0; sfx('confirm'); sfx('whoosh', { pitch: .8 }); store({ last: c.id }); };
  const toTitle = () => { mode = 'title'; g = null; lesson = null; age = 0; juice = createJuice(c); all.visible = false; };
  const toFloor = () => { mode = 'rise'; k = 1; all.visible = true; sfx('back'); };
  const newUi = real => ({ hot, real, squash: [9, 9, 9, 9, 9], streaks: [], gone: [], mood: null, swapped: 9, bolt: 9, typed: 9, caught: 9, splat: null, dir: 0, hold: 0, note: [], bird: { to: 1, t: 9 }, newsAt: 9, ring: [0, 0], landed: false });
  function play() {
    mode = 'play'; lesson = null; juice = createJuice(c); ui = newUi(true); placed = -1; age = 0;
    g = c.make((ctx.seed + (cabState(c.id).runs || 0) * 977) >>> 0, { level: A.startLevel(cabState(c.id).level) }); sfx('coin'); if (c.id === 'stale') sfx('pigeon', { vol: .6 });
    if (c.id !== 'phones') juice.say(g.level > 1 ? `LEVEL ${g.level}` : 'READY?', g.level > 1 ? 'You have earned a head start.' : c.id === 'net' ? 'Make every column zero.' : 'Eat only stale prices.', 1.3);
  }
  function teach() { mode = 'play'; juice = createJuice(c); ui = newUi(false); g = c.make(7, { level: 1 }); g.events.length = 0; lesson = { i: -1, n: 0, wait: 0 }; nextStep(); }
  function nextStep() {
    lesson.i++; const s = c.lesson[lesson.i]; lesson.n = 0; lesson.wait = 0;
    if (!s) { keep(c.id, { taught: 1 }); return play(); }
    s.setup?.(g); lesson.start = { ...g };
  }
  /** Add this run to what the visit pays. */
  function bank() {
    const xp = A.runXp(c.id, g.score, g.t); session.xp += xp; session.best[`arcade_${c.id}`] = Math.max(session.best[`arcade_${c.id}`] || 0, g.score);
    if (g.t > 20) for (const [s, v] of Object.entries(c.skill(g))) (session.skills[s] ||= []).push(v); // too short to say anything about you
    return xp;
  }
  function finish() {
    mode = 'over'; age = 0; ending = c.over(g); ending.xp = bank(); const old = cabState(c.id);
    // the start level drifts towards how far you got, so one bad run does not send you back to the beginning
    const reached = old.level ? Math.round((old.level * 2 + g.level * 3) / 5) : g.level;
    keep(c.id, { runs: (old.runs || 0) + 1, level: Math.max(1, reached) });
  }
  function afterOver() {
    if (!A.makesTable(c.id, cabState(c.id).scores, g.score)) return toTitle();
    mode = 'initials'; age = 0; initials = { s: [...(mine().name || 'AAA')], i: 0 }; sfx('levelup');
  }
  function sign3() {
    const name = initials.s.join(''), scores = A.addScore(cabState(c.id).scores, name, g.score); store({ name }); keep(c.id, { scores });
    placed = A.table(c.id, scores).findIndex(e => e.you && e.name === name && e.score === g.score); session.say = placed === 0 ? `${c.title}: top of the table!` : session.say;
    sfx('crowdUp'); sfx('stamp'); toTitle();
  }
  const letter = ch => { initials.s[initials.i] = ch; sfx('select'); if (initials.i < 2) initials.i++; };
  function result() {
    const skill = Object.fromEntries(Object.entries(session.skills).map(([s, v]) => [s, A.sum(v) / v.length]));
    return session.xp ? { xp: session.xp, skill, best: session.best, ...(session.say ? { say: session.say } : {}) } : null;
  }
  const quit = () => ctx.exit(result());

  // ---- input
  function confirm() {
    if (speech) { const l = speech.lines[speech.i]; if (speech.n < l.length) speech.n = l.length; else if (++speech.i >= speech.lines.length) speech = null; else speech.n = 0; sfx('select', { vol: .5 }); return; }
    if (mode === 'floor') return dive();
    if (mode === 'title') { if (age < .25) return; sfx('confirm'); return cabState(c.id).taught ? play() : teach(); }
    if (mode === 'over') { if (age > .8) { sfx('confirm'); afterOver(); } return; }
    if (mode === 'initials') { if (keysDown.has('KeyE')) return letter('E'); if (initials.i < 2) { initials.i++; sfx('select'); } else sign3(); return; }
    if (mode !== 'play' || !g) return;
    if (!lesson && juice.banner) { if (juice.banner.t > .25) juice.banner = null; return; } // read it, then get on with it
    if (!lesson) return c.confirm(g);
    const s = c.lesson[lesson.i];
    if (lesson.n < s.say.length) { lesson.n = s.say.length; return; }
    if (s.answer) return tryAnswer(s);
    if (s.act) c.confirm(g); else { sfx('select'); nextStep(); }
  }
  function tryAnswer(s) {
    if (!/\d/.test(g.entry)) return;
    if (Number(g.entry) === s.answer(g)) { sfx('combo'); juice.pop('RIGHT!', 200, 149, '#e4f0c8', 'big'); nextStep(); } else { g.entry = ''; sfx('whiff'); juice.hit(3); juice.pop('NOT QUITE. TRY AGAIN.', 200, 148, '#e4f0c8'); }
  }
  function press(code, repeat) {
    const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[code], v = { ArrowUp: 1, ArrowDown: -1 }[code];
    if (mode === 'floor') { if (d) choose(d); else if (/^Digit[123]$/.test(code)) choose(Number(code[5]) - 1 - at); return !!d; }
    if (mode === 'title') { if (code === 'KeyL' && !repeat) { sfx('confirm'); teach(); } return code === 'KeyL'; }
    if (mode === 'initials') {
      if (v) { initials.s[initials.i] = String.fromCharCode(65 + (initials.s[initials.i].charCodeAt(0) - 65 + 26 - v) % 26); sfx('tick'); }
      else if (code === 'ArrowLeft' || code === 'Backspace') initials.i = Math.max(0, initials.i - 1);
      else if (code === 'ArrowRight') initials.i = Math.min(2, initials.i + 1); else if (/^Key[A-Z]$/.test(code) && !repeat) letter(code[3]);
      return true;
    }
    if (mode !== 'play' || !g) return false;
    if (lesson && code === 'KeyX') { keep(c.id, { taught: 1 }); sfx('back'); play(); return true; }
    if (lesson && lesson.n < c.lesson[lesson.i].say.length) lesson.n = 1e3;
    if (!lesson && juice.banner && c.id !== 'phones') return true; // the board is held still behind the words
    return c.press(g, code, repeat, ui);
  }
  function back() {
    if (mode === 'initials' && keysDown.has('KeyQ')) { letter('Q'); return true; }
    if (mode === 'floor') { quit(); return true; }
    if (mode === 'title') { toFloor(); return true; }
    if (mode === 'over') { if (age > .5) afterOver(); return true; }
    if (mode === 'initials') { sign3(); return true; }
    return mode === 'dive' || mode === 'rise'; // during a game: the pause menu
  }

  // ---- time
  /** Squashes, trails and blinks: they run on after the last life is gone. */
  function fadeUi(dt) {
    if (c.id === 'net') { ui.squash = ui.squash.map(v => v + dt); for (const s of ui.streaks) s.t += dt; ui.streaks = ui.streaks.filter(s => s.t < .18); for (const s of ui.gone) s.t += dt; ui.gone = ui.gone.filter(s => s.t < .34); if (ui.mood && (ui.mood.t += dt) > 1.1) ui.mood = null; if (ui.note?.s && (ui.note.t += dt) > 2.6) ui.note = []; }
    ui.swapped += dt; ui.bolt += dt; ui.typed += dt; ui.caught += dt; ui.bird.t += dt; if (ui.splat) ui.splat.t += dt;
  }
  function updateGame(dt, held) {
    const s = lesson && c.lesson[lesson.i];
    if (lesson) {
      const from = lesson.n; lesson.n = Math.min(s.say.length, from + dt * 44); if (from < s.say.length) audio.speak?.('dot', s.say, from, lesson.n, { vol: .8 });
      if (s.act && lesson.n >= s.say.length && !lesson.wait) c.step(g, dt * .6, held, ui);
      else if (s.answer) g.clock = 0;
      g.lives = 3; g.over = false; if (g.food) g.food = 1;
    } else if (!g.over && !juice.banner) c.step(g, dt, held, ui); // a banner covers the board, so the game waits for it
    for (const e of g.events.splice(0)) c.event(e, g, { sfx, juice, miss, ui });
    if (lesson && s.act) {
      if (lesson.wait) { if ((lesson.wait -= dt) <= 0) nextStep(); } else if (c.done(g, lesson.start)) lesson.wait = .8;
      else if (c.retry(g, lesson.start)) { sfx('whiff'); juice.pop('NOT QUITE. AGAIN.', 200, 100, '#fff'); s.setup(g); lesson.start = { ...g }; g.events.length = 0; }
    }
    fadeUi(dt); if (!juice.banner) ui.newsAt += dt; ui.ring = ui.ring.map(r => Math.max(0, r - dt));
    if (c.id === 'stale') ui.note = ui.note.map(n => (n && (n.t += dt) < (n.ok ? .9 : 1.5) ? n : null));
    g.calls?.forEach((call, i) => { if (!call) return; const from = call.n; call.n += dt * 20; audio.speak?.(i ? 'moe' : 'lenny', callText(call), from, call.n, { vol: .8, pan: i ? .7 : -.7 }); });
    if (!lesson && g.over && mode === 'play') { mode = 'dying'; age = 0; juice.pops = []; juice.banner = null; sfx('ko'); sfx('crowdOoh', { vol: .6 }); juice.hit(9, .5, '#ff2a4a'); }
  }
  const spot = new THREE.Vector3(), look = new THREE.Vector3();
  function moveCamera(dt, t) {
    if (mode === 'dive') { k = Math.min(1, k + dt * 1.7); if (k === 1) { toTitle(); scr.grade.flash = .4; } }
    if (mode === 'rise') { k = Math.max(0, k - dt * 2.2); if (!k) mode = 'floor'; }
    const e = k * k * (3 - 2 * k), lean = (X(at) + .76) * .1;
    spot.set(lerp(home.x + lean, X(at), e), lerp(home.y + Math.sin(t * .5) * .03, SCREEN[0], e), lerp(home.z, SCREEN[1] + 1.05, e));
    look.set(lerp(lean, X(at), e), lerp(1.5, SCREEN[0], e), SCREEN[1]); const s = 1 - Math.exp(-9 * dt);
    if (mode === 'floor') camera.position.lerp(spot, s); else camera.position.copy(spot); camera.lookAt(look); camera.updateMatrixWorld();
  }
  function updateRoom(dt, t, beat) {
    const s = 1 - Math.exp(-8 * dt); tick += dt;
    if (tick > .08) { // the machines play themselves at about 12 pictures a second, one after another
      beats = (beats + 1) % 3; const q = cabs[beats].userData; q.game.tick(q.pen, Math.min(.3, tick * 3), t); q.tex.needsUpdate = true;
      const y = stand.userData.pen; rect(y, '#0a0818', 0, 0, 64, 24); for (let i = 0; i < 16; i++) { const h = Math.round((.25 + .75 * Math.abs(Math.sin(t * (2.1 + i % 5 * .7) + i * 1.3))) * (1 - .55 * beat.phase) * 10); for (let j = 0; j < h; j++) rect(y, j > 7 ? '#ff5a7a' : j > 4 ? '#ffd23a' : '#3fe0a0', i * 4 + .5 | 0, 21 - j * 2, 3, 1); } stand.userData.led.needsUpdate = true; tick = 0;
    }
    cabs.forEach((m, i) => { m.scale.setScalar(lerp(m.scale.x, i === at ? 1.03 : .97, s)); });
    glow.position.x = lerp(glow.position.x, X(at), s); glow.color.set(c.col); disc.position.x = glow.position.x; disc.material.color.set(c.col);
    const to = X(at) - .98, gap = to - you.root.position.x; you.root.position.x += gap * s * .7; you.root.position.z = lerp(you.root.position.z, .75, s);
    you.root.rotation.y = lerp(you.root.rotation.y, Math.abs(gap) > .2 ? Math.sign(gap) * 1.4 : Math.PI - .9, s); you.nodBeat = .6; you.update(dt, t, beat.phase);
    dot.talking = !!speech && speech.n < speech.lines[speech.i].length; dot.update(dt, t, beat.phase);
    mirror.rotation.y = t * .5; dots.position.x = Math.sin(t * .25) * .8; dots2.position.x = -dots.position.x; haze.material.opacity = .1 + .07 * (1 - beat.phase); haze2.material.opacity = .15 - haze.material.opacity * .4; warm.intensity = 6 + 3 * (1 - beat.phase);
    sign.visible = Math.sin(t * 1.7) > -.985;
  }
  function update(dt, t, beat, held) {
    keysDown = held; still = !dt; age += dt; scr.grade.flash *= Math.exp(-6 * dt); juice.step(dt);
    if (speech) { const l = speech.lines[speech.i], from = speech.n; speech.n = Math.min(l.length, from + dt * 38); if (from < l.length) audio.speak?.('dot', l, from, speech.n); }
    if (all.visible) { moveCamera(dt, t); updateRoom(dt, t, beat); }
    if (mode === 'play') updateGame(dt, held); else if (mode === 'dying') { fadeUi(dt); if (age > 1.4) finish(); }
  }

  // ---- drawing
  function drawFloor(x) {
    if (mode !== 'floor') return;
    ORDER.forEach((id, i) => { const [a, b] = project(camera, X(i), 2.7, -.3), foot = project(camera, X(i), 0, 0)[1]; hot.push({ x: a - 33, y: b, w: 66, h: foot - b, act: () => { if (speech) speech = null; if (i === at) dive(); else choose(i - at); } }); });
    if (speech) return drawSpeech(x);
    const top = A.table(c.id, cabState(c.id).scores)[0], mine = (cabState(c.id).scores || [])[0], col = c.lcd ? '#cfe6a0' : c.col;
    plate(x, 60, 176, 280, 45, col, 'rgba(18,10,34,.94)'); rect(x, col, 61, 177, 278, 13); text(x, `${at + 1}  ${c.title}`, 67, 187, { col: '#1a0f28' }); text(x, `TOP: ${top.name} ${top.score}`, 333, 187, { col: '#1a0f28', align: 'right' });
    text(x, c.by, 67, 201, { col: '#fff' }); if (mine && Number.isFinite(mine[1])) text(x, `YOU ${mine[1]}`, 333, 201, { col: '#ffe06a', align: 'right' });
    chips(x, [['LEFT RIGHT', 'CHOOSE'], ['ENTER', 'PLAY'], ['Q', 'HALL']], 200, 206); hot.push({ x: 60, y: 176, w: 200, h: 45, act: dive }, { x: 262, y: 203, w: 78, h: 18, act: quit });
  }
  function drawSpeech(x) {
    const l = speech.lines[speech.i]; plate(x, 40, 176, 320, 45, '#6dffb0', 'rgba(10,20,24,.96)'); art(x, DOTFACE, DOTPAL, 48, 183, 3);
    let left = speech.n; wrap(l, 262).forEach((s, i) => { text(x, s.slice(0, Math.max(0, left)), 86, 190 + i * 12, { f: 'txt', col: '#fff' }); left -= s.length; });
    chips(x, [['ENTER', speech.n < l.length ? 'SKIP' : 'NEXT']], 328, 207); hot.unshift({ x: 40, y: 176, w: 320, h: 45, act: confirm });
  }
  /** The name of the game, big, with a drop of its own colour behind it, and its star on both sides. */
  function logo(x, t, mood) {
    const w = width(c.title, 'big'), y = 27; c.mascot(x, 200 - w - 48, 5, t, mood, true); c.mascot(x, 200 + w + 14, 5, t + .4, mood);
    if (c.lcd) { text(x, c.title, 202, y + 2, { f: 'big', scale: 2, col: 'rgba(24,35,26,.2)', align: 'center' }); text(x, c.title, 200, y, { f: 'big', scale: 2, col: INK, align: 'center' }); return; }
    for (let i = 4; i > 0; i--) text(x, c.title, 200, y + i, { f: 'big', scale: 2, col: c.id === 'net' ? '#1d3aa0' : '#8a1f3c', align: 'center' }); text(x, c.title, 200, y, { f: 'big', scale: 2, col: c.logo, out: '#1a0c24', align: 'center' });
  }
  /** The table of scores. `now` is a run that has not signed yet, shown where it would go. */
  function scores(x, X0, Y0, w, t, now) {
    let list = A.table(c.id, cabState(c.id).scores); if (now && A.makesTable(c.id, cabState(c.id).scores, now)) list = [...list, { name: '???', score: now, you: true, now: true }].sort((a, b) => b.score - a.score || (b.now ? 1 : 0) - (a.now ? 1 : 0)).slice(0, 6);
    const lcd = c.lcd; if (lcd) { rect(x, 'rgba(238,244,216,.55)', X0, Y0, w, 77); x.strokeStyle = INK; x.lineWidth = 1; x.strokeRect(X0 + .5, Y0 + .5, w - 1, 76); } else plate(x, X0, Y0, w, 77, c.edge);
    list.forEach((e, i) => {
      const y = Y0 + 13 + i * 11.8, on = e.now || !now && i === placed, col = lcd ? INK : on ? '#1a0f28' : e.you ? '#6dffb0' : i === 0 ? '#ffe06a' : c.ink; if (on) rect(x, lcd ? '#d8f090' : Math.sin(t * 8) > 0 ? '#ffe06a' : '#fff', X0 + 2, y - 9, w - 4, 11); else if (i % 2) rect(x, lcd ? 'rgba(24,35,26,.06)' : 'rgba(255,255,255,.05)', X0 + 2, y - 9, w - 4, 11);
      text(x, `${i + 1}`, X0 + 7, y, { col }); text(x, e.name, X0 + 22, y, { col }); text(x, e.score, X0 + 84, y, { col, align: 'right' }); text(x, e.now ? 'THIS RUN' : e.you ? 'YOU' : e.quip, X0 + 96, y, { col });
    });
  }
  function drawTitle(x, t) {
    c.back(x, t); if (!c.lcd) rect(x, 'rgba(8,5,22,.42)', -8, -8, W + 16, H + 16); logo(x, t, 'idle'); text(x, c.by, 200, 42, { col: c.ink, align: 'center' });
    c.pics.forEach(([s, draw], i) => {
      const X0 = 14 + i * 127; if (c.lcd) { rect(x, 'rgba(238,244,216,.55)', X0, 47, 118, 71); x.strokeStyle = INK; x.lineWidth = 1; x.strokeRect(X0 + .5, 47.5, 117, 70); } else plate(x, X0, 47, 118, 71, c.edge);
      draw(x, X0, 49, t); text(x, s, X0 + 59, 113, { col: c.ink, align: 'center' });
    });
    scores(x, 78, 122, 244, t);
    chips(x, [['ENTER', 'PLAY'], ['L', 'LESSON'], ['Q', 'BACK']], 200, 205, c.ink);
    hot.push({ x: 0, y: 0, w: 400, h: 200, act: confirm }, { x: 110, y: 202, w: 80, h: 20, act: confirm }, { x: 192, y: 202, w: 56, h: 20, act: () => press('KeyL') }, { x: 250, y: 202, w: 60, h: 20, act: toFloor });
  }
  function drawLesson(x) {
    const s = c.lesson[lesson.i], full = lesson.n >= s.say.length; plate(x, 2, 195, 396, 29, '#6dffb0', '#0c1a1e'); art(x, DOTFACE, DOTPAL, 7, 199, 2);
    let left = lesson.n; wrap(s.say, 292).forEach((l, i) => { text(x, l.slice(0, Math.max(0, left)), 32, 207 + i * 11, { f: 'txt', col: '#fff' }); left -= l.length; });
    if (TOUCH.on && full) chips(x, s.answer ? [['0-9 -', '']] : s.act ? c.keys.filter(([k]) => k !== 'Q') : []);
    if (!s.act && !s.answer || !full) { chips(x, [['ENTER', full ? 'NEXT' : 'SKIP']], 361, 198); hot.unshift({ x: 326, y: 196, w: 72, h: 14, act: confirm }); }
    else if (s.answer) { chips(x, [['ENTER', 'SEND']], 361, 198); hot.unshift({ x: 326, y: 196, w: 72, h: 14, act: confirm }); } else text(x, 'YOUR GO', 361, 207, { col: '#6dffb0', align: 'center' });
    chips(x, [['X', 'NO LESSON']], 361, 211); hot.unshift({ x: 326, y: 210, w: 72, h: 14, act: () => press('KeyX') });
  }
  function drawGame(x, t) {
    const s = still ? 0 : juice.shake, dx = Math.round((Math.random() - .5) * s * 2) / 2, dy = Math.round((Math.random() - .5) * s * 2) / 2;
    x.save(); x.translate(dx, dy); c.back(x, t, g); c.draw(x, g, ui, t); if (mode === 'dying') { x.globalAlpha = Math.min(c.lcd ? .82 : .55, age * (c.lcd ? 1.4 : .5)); rect(x, c.lcd ? '#2a3428' : '#12040e', -8, -8, W + 16, H + 16); x.globalAlpha = 1; } juice.wash(x); juice.over(x); x.restore();
    if (mode === 'dying') { const y = 112 - Math.max(0, 1 - age * 2.6) ** 2 * 130 + Math.abs(Math.sin(clamp(age * 2.6 - 1, 0, 1) * Math.PI)) * -7; text(x, 'GAME OVER', 200, y, { f: 'big', scale: 2, col: c.lcd ? '#e4f0c8' : c.logo, out: '#120614', align: 'center' }); }
    if (lesson) return drawLesson(x);
    if (mode !== 'play') return;
    const answering = g.phase && g.phase !== 'calls';
    if (answering) hot.push({ x: 90, y: 200, w: 220, h: 24, act: () => c.confirm(g) });
    const list = !answering ? c.keys : g.phase === 'check' ? [['ENTER', 'NEXT']] : [['0 - 9', 'TYPE'], ['-', 'MINUS'], ['BACKSPACE', 'FIX'], ['ENTER', 'SEND']];
    if (c.id === 'net') chips(x, list, 200, 208); else if (c.lcd) chips(x, list, 200, 205, INK); else chips(x, list, 200, 210);
  }
  function drawOver(x, t) {
    const [stats, wrong, tip] = ending, made = A.makesTable(c.id, cabState(c.id).scores, g.score), lcd = c.lcd, soft = lcd ? INK : '#cdbff2', panel = (a, b, w, h) => { if (lcd) { rect(x, 'rgba(238,244,216,.6)', a, b, w, h); x.strokeStyle = INK; x.lineWidth = 1; x.strokeRect(a + .5, b + .5, w - 1, h - 1); } else plate(x, a, b, w, h, c.edge); };
    c.back(x, t, lcd ? undefined : g); if (!lcd) rect(x, 'rgba(8,5,22,.5)', -8, -8, W + 16, H + 16);
    c.mascot(x, 92, 5, t, made ? 'cheer' : 'ow', true); c.mascot(x, 276, 5, t + .3, made ? 'cheer' : 'ow'); text(x, made ? 'HIGH SCORE' : 'GAME OVER', 200, 23, { f: 'big', col: lcd ? INK : c.logo, out: lcd ? undefined : '#1a0c24', align: 'center' });
    panel(10, 34, 128, 77); const k = clamp(age / .7), up = Math.round(g.score * (1 - (1 - k) ** 3)), big = String(g.score).length < 6; text(x, 'SCORE', 74, 47, { col: soft, align: 'center' }); text(x, up, 74, 68, { f: 'big', scale: big ? 2 : 1, col: lcd ? INK : GOLD, align: 'center' });
    [['LEVEL', g.level], ...stats].forEach(([a, b], i) => { const y = 81 + i * 9.5; text(x, a, 18, y, { col: soft }); text(x, b, 130, y, { col: lcd ? INK : '#fff', align: 'right' }); }); text(x, `+${ending.xp} XP`, 130, 47, { col: lcd ? INK : '#6dffb0', align: 'right' });
    scores(x, 144, 34, 246, t, g.score);
    panel(10, 116, 380, 85); const n = wrap(wrong, 364).length + wrap(tip, 364).length; let y = 116 + Math.round((85 - n * 12 - 5) / 2) + 10; [[wrong, lcd ? '#7a1c2c' : '#ffb8a8'], [tip, lcd ? INK : '#a8ffd0']].forEach(([s, col]) => { for (const l of wrap(s, 364)) { text(x, l, 18, y, { f: 'txt', col }); y += 12; } y += 5; });
    if (age > .8) { chips(x, [['ENTER', made ? 'SIGN YOUR NAME' : 'AGAIN']], 200, 206, c.ink); hot.push({ x: 0, y: 0, w: 400, h: 225, act: confirm }); }
  }
  function drawInitials(x, t) {
    c.back(x, t, c.lcd ? undefined : g); c.mascot(x, 32, 90, t, 'cheer', true); c.mascot(x, 338, 90, t + .3, 'cheer'); plate(x, 70, 30, 260, 150, c.lcd ? INK : c.col, 'rgba(18,10,34,.96)'); text(x, 'YOU MADE THE TABLE', 200, 54, { f: 'big', col: c.logo || GOLD, align: 'center' });
    text(x, `${g.score}`, 200, 74, { f: 'big', col: '#fff', align: 'center' });
    initials.s.forEach((s, i) => {
      const X0 = 146 + i * 54, on = i === initials.i; if (on) { rect(x, '#3a2f6a', X0 - 20, 88, 40, 48); text(x, '^', X0, 98, { col: '#ffe06a', align: 'center' }); }
      text(x, s, X0, 131, { f: 'big', scale: 3, col: on && t % .6 < .4 ? '#ffe06a' : '#fff', align: 'center' });
      hot.push({ x: X0 - 22, y: 84, w: 44, h: 56, act: () => { initials.i = i; press('ArrowUp'); } });
    });
    text(x, 'THREE LETTERS. CHOOSE WISELY.', 200, 154, { f: 'txt', col: '#cdbff2', align: 'center' });
    chips(x, [['UP DOWN', 'LETTER'], ['LEFT RIGHT', 'MOVE'], ['ENTER', initials.i < 2 ? 'NEXT' : 'SIGN']], 200, 164); hot.push({ x: 70, y: 160, w: 260, h: 20, act: confirm });
  }
  function draw(x, t) {
    hot.length = 0; x.save();
    if (all.visible) drawFloor(x); else if (mode === 'title') drawTitle(x, t); else if (mode === 'over') drawOver(x, t); else if (mode === 'initials') drawInitials(x, t); else drawGame(x, t);
    x.restore();
  }

  const scr = {
    scene, camera, bg: '#0d0820', grade: { exposure: 1.2, vignette: .38, flash: 0 }, hot, update, draw, confirm, press, back,
    leave() { if (g && !lesson && (mode === 'play' || mode === 'dying') && g.score) bank(); const r = result(); if (r) ctx.record?.(r); }, // leaving from the pause menu still pays, even for half a game
    get state() { return { mode, at, cab: c.id, g, lesson, ui }; }, play, teach, // for tests
  };
  return scr;
}
