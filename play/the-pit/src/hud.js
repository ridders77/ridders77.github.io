// 2D overlay. Boxes sit on the same chunky 400x225 grid as the 3D, but letters are drawn on a grid twice as fine so they stay
// easy to read. Every position and size below is in 400x225 units. House style: trading tickets, gaffer tape, ticker lights.
import { W, H } from './kit.js';
import { phone } from './touch.js';
export const FINE = 2; // letter pixels for each overlay pixel
export const F = { big: '"Press Start 2P"', cap: '"Jersey 20"', txt: '"Jersey 25"' };
export const C = { paper: '#f3e6c4', paper2: '#e2cf9f', ink: '#2a2030', red: '#d8324a', green: '#1f9a62', tape: '#e9dfc6', amber: '#ffb627', night: '#15121e', line: '#8c7a58', hole: '#1a1324' };
const SIZE = { big: 8, cap: 23, txt: 31 }, TW = 1000, TH = 90, BASE = 60; // font sizes in letter pixels. big is an 8 px font, doubled below
const tmp = document.createElement('canvas'), sprites = new Map(), widths = new Map(), colours = new Map(); tmp.width = TW; tmp.height = TH;
const pen = tmp.getContext('2d', { willReadFrequently: true }), say = (s, f) => phone(f === 'cap' ? String(s).toUpperCase() : String(s));
const rgba = c => { if (!colours.has(c)) { pen.clearRect(0, 0, 1, 1); pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); colours.set(c, new Uint32Array(pen.getImageData(0, 0, 1, 1).data.buffer)[0]); } return colours.get(c); };
/** Which pixels a word lights up: drawn once off screen, then every edge snapped to on or off. */
function mask(s, f) {
  pen.clearRect(0, 0, TW, TH); pen.font = `${SIZE[f]}px ${F[f]}`; pen.fillStyle = '#fff'; pen.textBaseline = 'alphabetic';
  const adv = Math.ceil(pen.measureText(s).width), w = Math.min(TW, adv + 8); pen.fillText(s, 4, BASE); const d = pen.getImageData(0, 0, w, TH).data, m = new Uint8Array(w * TH);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 115 ? 1 : 0;
  if (f !== 'big') return { m, w, h: TH, x0: 4, y0: BASE, adv };
  // the headline font is only 8 pixels tall: double it, rounding the corners as it grows (the Scale2x rule: copy a neighbour where two agree)
  const W2 = w * 2, o = new Uint8Array(W2 * TH * 2), q = (i, j) => i < 0 || j < 0 || i >= w || j >= TH ? 0 : m[j * w + i];
  for (let j = 0; j < TH; j++) for (let i = 0; i < w; i++) {
    const e = q(i, j), u = q(i, j - 1), l = q(i - 1, j), r = q(i + 1, j), d = q(i, j + 1), k = (j * 2) * W2 + i * 2, on = u !== d && l !== r;
    o[k] = on && l === u ? l : e; o[k + 1] = on && u === r ? r : e; o[k + W2] = on && l === d ? l : e; o[k + W2 + 1] = on && d === r ? r : e;
  }
  return { m: o, w: W2, h: TH * 2, x0: 8, y0: BASE * 2, adv: adv * 2 };
}
/** A finished word: outlines, shadow and fill, kept so it is only built once. */
function sprite(s, f, col, out, out2, scale, shadow) {
  const id = [s, f, col, out, out2, scale, shadow].join('|'); let hit = sprites.get(id); if (hit) return hit;
  const { m, w, h, x0, y0, adv } = mask(s, f), pad = 8, top = y0 - 44, rows = Math.min(h, y0 + 22) - top, cw = w * scale + pad * 2, ch = rows * scale + pad * 2;
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d'), img = x.createImageData(cw, ch), px = new Uint32Array(img.data.buffer);
  const layer = (paint, dx, dy, grow) => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < w; i++) if (m[(j + top) * w + i]) {
      const v = paint(j + top), a = pad + i * scale + dx - grow, b = pad + j * scale + dy - grow, n = scale + grow * 2;
      for (let y = Math.max(0, b); y < Math.min(ch, b + n); y++) px.fill(v, y * cw + Math.max(0, a), y * cw + Math.min(cw, a + n));
    }
  };
  const flat = k => { const v = rgba(k); return () => v; }, tall = f === 'big' ? 16 : 22;
  if (out2) layer(flat(out2), 0, 0, 3 * FINE); if (out) layer(flat(out), 0, 0, (out2 ? 2 : 1) * FINE); if (shadow) layer(flat(shadow), FINE, FINE, 0);
  if (Array.isArray(col)) { const cs = col.map(rgba); layer(j => cs[Math.max(0, Math.min(cs.length - 1, Math.floor((j - y0 + tall) / tall * cs.length)))], 0, 0, 0); } else layer(flat(col), 0, 0, 0);
  x.putImageData(img, 0, 0); if (sprites.size > 900) sprites.clear();
  sprites.set(id, hit = { c, w: adv / FINE, ox: (pad + x0 * scale) / FINE, oy: (pad + (y0 - top) * scale) / FINE }); return hit;
}
export function text(x, s, X, Y, { f = 'cap', col = '#fff', align = 'left', out, out2, scale = 1, shadow } = {}) {
  s = say(s, f); if (!s) return 0; const q = sprite(s, f, col, out, out2, scale, shadow), snap = v => Math.round(v * FINE) / FINE;
  x.drawImage(q.c, snap(X - (align === 'center' ? q.w * scale / 2 : align === 'right' ? q.w * scale : 0)) - q.ox, snap(Y) - q.oy, q.c.width / FINE, q.c.height / FINE); return q.w * scale;
}
export const width = (s, f = 'cap') => { s = say(s, f); const k = f + s; if (!widths.has(k)) { pen.font = `${SIZE[f]}px ${F[f]}`; widths.set(k, Math.ceil(pen.measureText(s).width) * (f === 'big' ? 2 : 1) / FINE); } return widths.get(k); };
export function wrap(s, max, f = 'txt') { const out = []; for (const para of phone(String(s)).split('\n')) { let l = ''; for (const w of para.split(' ')) { const n = l ? l + ' ' + w : w; if (width(n, f) > max && l) { out.push(l); l = w; } else l = n; } out.push(l); } return out; }
export const rect = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
// a paper order ticket with punched edges
export function ticket(x, X, Y, w, h, { col = C.paper, head, headCol = C.red, perf = 'tb' } = {}) {
  rect(x, 'rgba(10,6,20,.45)', X + 2, Y + 3, w, h); rect(x, col, X, Y, w, h);
  x.fillStyle = 'rgba(120,90,40,.16)'; for (let j = Y + 6; j < Y + h - 2; j += 11) x.fillRect(X + 2, j, w - 4, 1);
  if (head) { rect(x, headCol, X, Y, w, 12); text(x, head, X + 6, Y + 9, { col: C.paper }); }
  if (perf.includes('t')) for (let i = X + 2; i < X + w - 1; i += 5) rect(x, C.hole, i, Y, 2, 2);
  if (perf.includes('b')) for (let i = X + 2; i < X + w - 1; i += 5) rect(x, C.hole, i, Y + h - 2, 2, 2);
  if (perf.includes('l')) for (let j = Y + 3; j < Y + h - 2; j += 5) rect(x, C.hole, X, j, 2, 2);
}
// a strip of gaffer tape with a hand label
export function tape(x, s, X, Y, { col = C.tape, ink = C.ink, align = 'left', f = 'cap', pad = 5, h = 12 } = {}) {
  const w = width(s, f) + pad * 2; if (align === 'center') X -= w >> 1; if (align === 'right') X -= w;
  rect(x, 'rgba(10,6,20,.4)', X + 1, Y + 2, w, h); rect(x, col, X + 2, Y, w - 4, h);
  for (let j = 0; j < h; j++) { const cut = j % 2 ? 0 : (j / 2) % 2 + 1; rect(x, col, X + cut, Y + j, 2 - cut, 1); rect(x, col, X + w - 2, Y + j, 2 - cut, 1); } // torn ends
  rect(x, 'rgba(255,255,255,.35)', X + 2, Y + 1, w - 4, 1); text(x, s, X + pad, Y + h - 3, { f, col: ink }); return w;
}
export function dark(x, X, Y, w, h, edge = '#4b4362', a = .9) { rect(x, `rgba(17,13,26,${a})`, X, Y, w, h); x.fillStyle = edge; x.fillRect(X, Y, w, 1); x.fillRect(X, Y + h - 1, w, 1); x.fillRect(X, Y, 1, h); x.fillRect(X + w - 1, Y, 1, h); }
export function bar(x, X, Y, w, v, col, back = '#2a2338') { rect(x, '#0c0913', X - 1, Y - 1, w + 2, 7); rect(x, back, X, Y, w, 5); const n = Math.round(w * v); rect(x, col, X, Y, n, 5); rect(x, 'rgba(255,255,255,.4)', X, Y, n, 1); for (let i = X + 7; i < X + w; i += 8) rect(x, 'rgba(12,9,19,.55)', i, Y, 1, 5); }
export function key(x, k, X, Y) { const w = width(k) + 7; rect(x, '#0c0913', X, Y, w, 12); rect(x, '#fff7e2', X + 1, Y + 1, w - 2, 9); rect(x, '#b9a98a', X + 1, Y + 9, w - 2, 2); text(x, k, X + 4, Y + 8, { col: C.ink }); return w; }
export function die(x, n, X, Y, s = 15) { rect(x, 'rgba(10,6,20,.4)', X + 1, Y + 2, s, s); rect(x, n ? '#fffaf0' : '#3a3150', X, Y, s, s); rect(x, n ? '#d9ccb0' : '#262038', X, Y + s - 2, s, 2); if (!n) return void text(x, '?', X + 5, Y + 11, { col: '#b9a8e8' }); const p = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] }[n]; for (const [i, j] of p) rect(x, C.ink, X + 2 + i * 4, Y + 2 + j * 4, 3, 3); }
/**
 * A speech bubble w wide with a short tail that points towards (tx, ty). The tail never grows longer than 9, however far away the
 * speaker is. shown: how many letters have been typed so far. Returns the box [X, Y, w, h].
 */
export function bubble(x, lines, X, Y, tx, ty, { col = '#fffaf0', ink = C.ink, f = 'txt', lh = 11, shown = Infinity } = {}) {
  const w = Math.ceil(Math.max(...lines.map(l => width(l, f)))) + 12, h = lines.length * lh + 8;
  X = Math.round(Math.max(4, Math.min(W - w - 4, X))); Y = Math.round(Y);
  rect(x, ink, X + 1, Y - 1, w - 2, h + 2); rect(x, ink, X - 1, Y + 1, w + 2, h - 2); rect(x, ink, X, Y, w, h);
  rect(x, col, X, Y + 1, w, h - 2); rect(x, col, X + 1, Y, w - 2, h);
  const up = ty < Y + h / 2, root = Math.round(Math.max(X + 9, Math.min(X + w - 10, tx))), dir = up ? -1 : 1, edge = up ? Y : Y + h - 1;
  const n = Math.max(4, Math.min(9, Math.abs(ty - edge))), slant = Math.max(-6, Math.min(6, tx - root));
  for (const [paint, grow] of [[ink, 1], [col, 0]]) for (let i = 0; i <= n + grow; i++) { // the outline first, then the paper on top
    const half = Math.round((1 - i / (n + 1)) * 4) + grow - 1, mid = Math.round(root + slant * i / n);
    if (half >= 0) rect(x, paint, mid - half, edge + dir * i, half * 2 + 1, 1);
  }
  let left = Math.floor(shown);
  lines.forEach((l, i) => { text(x, l.slice(0, Math.max(0, left)), X + 6, Y + 12 + i * lh - (f === 'cap' ? 1 : 0), { f, col: ink }); left -= l.length; });
  return [X, Y, w, h];
}
