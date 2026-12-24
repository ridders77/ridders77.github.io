// What this browser remembers: how far each season has got, who you back and your settings. Anything unreadable is replaced, never trusted.
import { NAMES } from './bots.js'; import { SEASONS, castOf } from './season.js'; import { cleanLab } from './rookie.js';
const IDS = Object.keys(NAMES), KEY = 'sink-or-swap-1', zero = () => Object.fromEntries(IDS.map(i => [i, 0])), num = (x, a, b, z) => Number.isFinite(x) && x >= a && x <= b ? Math.floor(x) : z;
export const newRun = (run = 1) => ({ run, next: 0, points: zero(), wins: zero(), results: [] });
const nums = o => { const z = zero(); for (const i of IDS) z[i] = num(o?.[i], 0, 1e6, 0); return z; };
const cleanRun = (d, n = 1) => { const who = castOf(n), r = newRun(num(d?.run, 1, 1e6, 1)); if (!Array.isArray(d?.results)) return r; r.results = d.results.filter(o => Array.isArray(o) && o.length === who.length && who.every(i => o.includes(i))).slice(0, 6); if (r.results.length !== d.results.length) return newRun(r.run); r.points = nums(d.points); r.wins = nums(d.wins); r.next = Math.min(5, r.results.length); return r; };
const cleanNotes = d => { const o = {}; if (d && typeof d === 'object') for (let n = 1; n < 100; n++) { const q = d[n]; if (q && typeof q === 'object') o[n] = { like: q.like === 1 || q.like === -1 ? q.like : 0, text: typeof q.text === 'string' ? q.text.slice(0, 300) : '' }; } return o; };
export function load() {
  let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch { }
  const S = { v: 2, season: 1, seasons: {}, backed: null, sound: true, quality: 'auto', cuts: true, captions: true, fan: 0, fanN: 0, notes: {} };
  if (d && typeof d === 'object') {
    if (d.v === 1) S.seasons[1] = cleanRun({ ...d, run: d.season });      // the first version kept one season at the top level
    else if (d.v === 2) { for (const s of SEASONS) if (d.seasons?.[s.n]) S.seasons[s.n] = cleanRun(d.seasons[s.n], s.n); S.season = SEASONS.some(s => s.n === d.season) ? d.season : 1; S.fan = num(d.fan, 0, 1e6, 0); S.fanN = num(d.fanN, 0, 1e6, 0); if (['auto', 'best', 'fast'].includes(d.quality)) S.quality = d.quality; S.cuts = d.cuts !== false; S.captions = d.captions !== false; S.lab = cleanLab(d.lab); S.notes = cleanNotes(d.notes); }
    if (IDS.includes(d.backed)) S.backed = d.backed; S.sound = d.sound !== false;
  }
  S.lab ||= cleanLab(null); for (const s of SEASONS) S.seasons[s.n] ||= newRun();
  S.save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
  /** Who is ahead: points, then wins. */
  S.league = n => { const r = S.seasons[n]; return [...castOf(n)].sort((a, b) => r.points[b] - r.points[a] || r.wins[b] - r.wins[a]); };
  return S;
}
