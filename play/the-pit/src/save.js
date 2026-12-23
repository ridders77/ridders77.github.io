// One small save. This browser keeps a copy; the artifact's private database keeps the one that follows you between devices.
// Whatever is found there is repaired before use: a damaged save must never stop the game or lose the wins that can still be read.
import { RECRUITER, VISITOR } from './recruiter.js';
const KEY = 'the-pit-save', JOBS = 7, GRADES = 'SABCD';
export const SKILLS = ['market', 'mental', 'prob', 'options', 'stats', 'bets'];

const isMap = x => !!x && typeof x === 'object' && !Array.isArray(x);
const map = x => (isMap(x) ? x : {});
const num = (x, low, high, otherwise) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(high, Math.max(low, x)) : otherwise);
const keep = (x, test) => Object.fromEntries(Object.entries(map(x)).filter(([, v]) => test(v)));
const counts = x => keep(x, v => Number.isInteger(v) && v > 0);
const isGrade = v => typeof v === 'string' && v.length === 1 && GRADES.includes(v);

/** Any value at all in, a complete version 2 save out. Version 1 saves had no coins, skills, seen or rooms. */
export function repair(raw) {
  const s = map(raw), wins = counts(s.wins), beaten = wins.lenny || 0;
  const okRank = Number.isInteger(s.rank) && s.rank >= 1 && s.rank <= JOBS;
  const set = map(s.settings), skills = map(s.skills);
  return {
    v: 2,
    at: num(s.at, 0, Date.now(), 0),
    rank: okRank ? s.rank : 1 + Math.min(2, beaten), // unreadable: at least the jobs that the wins prove
    xp: Math.round(num(s.xp, 0, 1e7, beaten * 100)),
    coins: Math.round(num(s.coins, 0, 1e7, 0)),
    skills: Object.fromEntries(SKILLS.map(k => [k, num(skills[k], 0, 100, 0)])),
    wins, losses: counts(s.losses),
    best: keep(s.best, v => isGrade(v) || Number.isFinite(v)),
    film: (Array.isArray(s.film) ? s.film : []).filter(f => isMap(f) && f.q).slice(-80), // mistakes, for the Film Room
    met: keep(s.met, Boolean), seen: keep(s.seen, Boolean), rooms: keep(s.rooms, isMap),
    settings: { ...set, music: num(set.music, 0, 1, .75), sfx: num(set.sfx, 0, 1, .9) },
  };
}

/** The better of two records. Letter grades run S A B C D; for numbers, higher is better. */
export function better(a, b) {
  if (a == null || b == null) return a ?? b;
  if (isGrade(a) && isGrade(b)) return GRADES.indexOf(a) <= GRADES.indexOf(b) ? a : b;
  return isGrade(a) || isGrade(b) ? b : Math.max(a, b);
}
const blend = (a, b, pick) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, pick(a[k], b[k])]));

// Inside one room: counts of things done take the larger, things owned or beaten are pooled, the rest comes from the newer copy.
const MOST = ['plans', 'longest', 'nights', 'wiped', 'snacks', 'coffees', 'wishes', 'runs', 'edgeRuns', 'played', 'visits', 'plays', 'offers', 'loaf', 'stars', 'best', 'total'], POOLED = ['own', 'toys', 'beaten'];
function mergeRoom(newer, older) {
  const r = { ...older, ...newer };
  for (const k of MOST) if (Number.isFinite(newer[k]) && Number.isFinite(older[k])) r[k] = Math.max(newer[k], older[k]);
  for (const k in newer) if (isMap(newer[k]) && isMap(older[k])) r[k] = POOLED.includes(k) ? { ...older[k], ...newer[k] } : mergeRoom(newer[k], older[k]); // the ring keeps one map for each rival
  return r;
}

/** Two copies that both moved on: nothing earned on either side is lost. Settings come from the newer one. */
function merge(newer, older) {
  const most = (a = 0, b = 0) => Math.max(a, b);
  return {
    ...newer, rank: most(newer.rank, older.rank), xp: most(newer.xp, older.xp), coins: most(newer.coins, older.coins),
    skills: blend(newer.skills, older.skills, most), wins: blend(newer.wins, older.wins, most), losses: blend(newer.losses, older.losses, most),
    best: blend(newer.best, older.best, better), met: { ...older.met, ...newer.met }, seen: { ...older.seen, ...newer.seen },
    rooms: blend(older.rooms, newer.rooms, (o, n) => (o && n ? mergeRoom(n, o) : n ?? o)),
  };
}

const read = () => { if (RECRUITER) return structuredClone(VISITOR); try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }; // no storage here: play on
const write = data => { if (RECRUITER) return; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* fine */ } };

export function createSave() {
  let data = repair(read()), doc = null, timer = 0;
  const loadedAt = data.at;
  const push = () => { clearTimeout(timer); if (doc) timer = setTimeout(() => doc.set(structuredClone(data)).catch(() => {}), 400); };
  const me = {
    get data() { return data; },
    /** Change some top-level keys and store the lot. */
    put(change) { Object.assign(data, change, { at: Date.now() }); write(data); push(); },
    /** Look for the copy in the database. Resolves true if it changed anything here. */
    async sync() {
      return false; // this copy saves in the browser only
      const db = null;
      const ref = db.doc('saves/main'), snap = await ref.get().catch(() => null);
      if (!snap || snap.metadata?.fromCache) return false;
      doc = ref;
      const theirs = snap.exists ? repair(JSON.parse(JSON.stringify(snap.data() ?? null))) : null;
      if (!theirs || theirs.at <= loadedAt) { if (data.at && data.at > (theirs?.at || 0)) push(); return false; }
      if (data.at === loadedAt) { data = theirs; write(data); return true; }
      data = data.at > theirs.at ? merge(data, theirs) : merge(theirs, data); // played here before the other copy arrived
      me.put({}); return true;
    },
  };
  return me;
}

const XP = { you: 100, draw: 60, them: 40 }, LEARN = .25;
/**
 * What a result earns. d: the save. result: { xp?, coins?, won? or winner?: 'you'|'them'|'draw', skill?, best?, grade?, say? }.
 * rival: who it was against, if anyone. Returns { change, xp, coins }: change goes to save.put.
 * Skills run 0 to 100 and move a quarter of the way towards each score, so one lucky go does not make you an expert.
 */
export function reward(d, result, rival) {
  const winner = result.winner ?? (result.won === true ? 'you' : result.won === false ? 'them' : null);
  const xp = Math.max(0, Math.round(num(result.xp, 0, 1e4, rival ? XP[winner] ?? 0 : 0)));
  const coins = Math.round(num(result.coins, -d.coins, 1e4, Math.round(xp / 10)));
  const change = { xp: d.xp + xp, coins: d.coins + coins };
  if (rival && winner === 'you') change.wins = { ...d.wins, [rival]: (d.wins[rival] || 0) + 1 };
  if (rival && winner === 'them') change.losses = { ...d.losses, [rival]: (d.losses[rival] || 0) + 1 };
  const scores = keep(result.skill, Number.isFinite), marks = { ...map(result.best), ...(rival && result.grade ? { [rival]: result.grade } : {}) };
  change.skills = { ...d.skills };
  for (const k of SKILLS) if (k in scores) change.skills[k] = Math.round((d.skills[k] + (num(scores[k], 0, 1, 0) * 100 - d.skills[k]) * LEARN) * 10) / 10;
  change.best = blend(d.best, marks, better);
  return { change, xp, coins };
}
