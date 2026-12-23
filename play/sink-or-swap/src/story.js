// The story of a finished match: a chart of everyone's money, and the moments worth knowing about.
import { CAST } from './cast.js'; import { START, TICKS } from './engine.js'; import { EVENTS } from './icons.js';
const cash = n => '$' + Math.round(Math.abs(n)).toLocaleString('en-GB'), WIN = 40;                  // a "moment" is ten seconds long, 40 ticks
export const timeAt = t => { const m = 480 + Math.min(1, t / TICKS) * 510; return `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`; };
/** Best and worst ten seconds, busiest trader, closest escape. Every number is read from the match, never made up. */
export function moments(m) {
  let up = null, dn = null, shave = null;
  for (const b of m.bots) { const h = b.hist, end = b.out ? b.out.t : h.length - 1; for (let t = 1; t <= end; t++) { const d = h[t] - h[Math.max(0, t - WIN)]; if (!up || d > up.d) up = { b, d, t }; if (!dn || d < dn.d) dn = { b, d, t }; if (!b.out && t > 60) { const r = h[t] - m.lines[t]; if (!shave || r < shave.r) shave = { b, r, t }; } } }
  const busy = [...m.bots].sort((a, b) => b.trades - a.trades)[0], name = b => CAST[b.id].name, out = [];
  if (up?.d > 0) out.push({ id: up.b.id, title: 'Best ten seconds', text: `${name(up.b)} made ${cash(up.d)} by ${timeAt(up.t)}` });
  if (dn?.d < 0) out.push({ id: dn.b.id, title: 'Worst ten seconds', text: `${name(dn.b)} lost ${cash(dn.d)} by ${timeAt(dn.t)}` });
  if (shave && shave.r < 500) out.push({ id: shave.b.id, title: 'Closest escape', text: `${name(shave.b)} got within ${cash(shave.r)} of the water and lived` });
  out.push({ id: busy.id, title: 'Busiest', text: `${name(busy)} traded ${busy.trades.toLocaleString('en-GB')} times` }); return out.slice(0, 4);
}
/** Eight lines over the rising sea. A line stops where its bot went in. */
export function drawStory(cv, m, backed) {
  const w = cv.clientWidth || 600, h = cv.clientHeight || 220, k = Math.min(2, devicePixelRatio || 1); cv.width = w * k; cv.height = h * k; const x = cv.getContext('2d'); x.scale(k, k); const L = 46, Rr = 74, T = 10, B = 20, n = m.mids.length - 1;
  const lo = 8550, hi = Math.max(10400, ...m.bots.map(b => b.peak)) + 60, X = t => L + t / TICKS * (w - L - Rr), Y = e => T + (hi - Math.max(lo, e)) / (hi - lo) * (h - T - B);
  x.fillStyle = '#e9f5f4'; x.fillRect(L, T, w - L - Rr, h - T - B); x.font = '700 12px Barlow'; x.textBaseline = 'middle'; x.textAlign = 'right'; const step = hi - lo > 3200 ? 1000 : 500; for (let e = Math.ceil(lo / step) * step; e < hi; e += step) { x.strokeStyle = e === START ? '#8fb0b4' : '#d3e4e3'; x.lineWidth = 1; x.beginPath(); x.moveTo(L, Y(e)); x.lineTo(w - Rr, Y(e)); x.stroke(); x.fillStyle = '#3f5a62'; x.fillText('$' + e.toLocaleString('en-GB'), L - 5, Y(e)); }
  for (const e of m.log) if (EVENTS[e.type]) { x.strokeStyle = 'rgba(16,36,44,.28)'; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(X(e.t), T); x.lineTo(X(e.t), h - B); x.stroke(); x.setLineDash([]); }
  x.fillStyle = '#35b9b5'; x.beginPath(); x.moveTo(X(0), h - B); for (let t = 0; t <= n; t += 4) x.lineTo(X(t), Y(m.lines[t])); x.lineTo(X(n), Y(m.lines[n])); x.lineTo(X(n), h - B); x.fill();
  const ends = []; for (const b of [...m.bots].sort((a, c) => (a.id === backed) - (c.id === backed))) { const end = b.out ? b.out.t : n; x.strokeStyle = CAST[b.id].col; x.lineWidth = b.id === backed ? 4 : 2.2; x.lineJoin = 'round'; x.beginPath(); for (let t = 0; t <= end; t += 2) x.lineTo(X(t), Y(b.hist[t])); x.lineTo(X(end), Y(b.hist[end])); x.stroke(); if (b.out) { x.fillStyle = CAST[b.id].col; x.beginPath(); x.arc(X(end), Y(b.hist[end]), 4, 0, 7); x.fill(); } else ends.push({ b, y: Y(b.hist[end]), e: X(end) }); }
  ends.sort((a, b) => a.y - b.y); for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 13); x.textAlign = 'left'; x.font = 'italic 800 14px "Barlow Condensed"'; for (const q of ends) { x.fillStyle = '#10242c'; x.fillText(CAST[q.b.id].name, w - Rr + 6, q.y); x.fillStyle = CAST[q.b.id].col; x.fillRect(w - Rr + 1, q.y - 5, 3, 10); }
  x.fillStyle = '#3f5a62'; x.font = '700 12px Barlow'; x.textAlign = 'center'; for (const t of [0, 160, 320, 480, 640]) x.fillText(timeAt(t), X(t), h - 8);
}
