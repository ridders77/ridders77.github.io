// The bot you build with sliders: its settings, its brain, the same rule as Python, and the test bench.
import { makeBots, CLASSIC as IDS } from './bots.js'; import { createMatch } from './engine.js'; import { SEASONS, scriptFor, castOf, seatIn } from './season.js';
const clamp = (x, a = -1, b = 1) => Math.min(b, Math.max(a, x)), num = (x, a, b, z) => Number.isFinite(x) ? clamp(x, a, b) : z;
/** key, label, lowest, highest, step, and what the two ends mean. */
export const DIALS = [
  ['trend', 'When the price moves', -1, 1, .1, 'Bet it snaps back', 'Bet it carries on'],
  ['value', 'When the price looks wrong', 0, 1, .1, 'Ignore it', 'Trade on it'],
  ['news', 'When there is news', 0, 1, .1, 'Ignore it', 'Trade on it'],
  ['size', 'Biggest bet', 50, 450, 25, '50 shares', '450 shares'],
  ['wait', 'Thinks again every', 1, 15, 1, '1 second', '15 seconds'],
];
export const PRESETS = [
  ['Chaser', { trend: .8, value: 0, news: .3, size: 300, wait: 1, careful: false }],
  ['Bargain hunter', { trend: 0, value: .9, news: 0, size: 200, wait: 4, careful: true }],
  ['Newshound', { trend: 0, value: .2, news: 1, size: 225, wait: 1, careful: true }],
  ['Do nothing', { trend: 0, value: 0, news: 0, size: 50, wait: 5, careful: true }],
];
export const cleanName = s => (typeof s === 'string' ? s.replace(/[^\p{L}\p{N} .'!-]/gu, '').trim().slice(0, 10) : '') || 'Rookie';
/** Anything unreadable in a save becomes a sensible setting. */
export function cleanLab(d) {
  const o = { trend: .4, value: .3, news: .3, size: 200, wait: 3, careful: true, seat: 'copycat', name: 'Rookie', rec: { n: 0, wins: 0, out: 0 } };
  if (!d || typeof d !== 'object') return o;
  for (const [k, , a, b] of DIALS) o[k] = num(d[k], a, b, o[k]);
  o.careful = d.careful !== false; if (IDS.includes(d.seat)) o.seat = d.seat; o.name = cleanName(d.name);
  for (const k of ['n', 'wins', 'out']) o.rec[k] = Math.floor(num(d.rec?.[k], 0, 1e6, 0));
  return o;
}

/** The rule. Three opinions between -1 and 1, each multiplied by how much you care about it, added up. */
export function brain(id, c, R) {
  let est = 100, off = 0, want = 0, why = 'Watching.', seen = 0, read = 0, until = 0; const every = Math.max(1, Math.round(c.wait * 4));
  return { id, homework: true, decide({ t, mid, mids, me, headlines, guessFair, line: water }) {
    while (seen < headlines.length) { const h = headlines[seen++]; if (t - h.t > 6) continue; read = R() < .74 ? h.side : -h.side; until = t + (h.crate || h.big ? 46 : 26); }   // reads news as well as Dish does: right about three times in four
    if (t > until) read = 0;
    if (t % 16 === 5) { off = off * .8 + .55 * R.n(); est = guessFair() + off; }          // the same slow, slightly wrong estimate Old Brass makes
    if (t % every === 0 && mids.length > 9) {
      const run = clamp((mid - mids[mids.length - 9]) / .85), cheap = clamp((est - mid) / .8), a = c.trend * run, b = c.value * cheap, n = c.news * read, sum = a + b + n;
      const room = c.careful ? clamp((me.equity - water) / 600, .15, 1) : 1; if (Math.abs(sum) >= .3) { if (want * sum <= 0) want = Math.sign(sum) * c.size * room; } else if (want * sum < 0) want = 0;   // open on a clear view, keep it until the view turns round
      const top = [[Math.abs(a), c.trend > 0 ? 'It is moving, and I think it carries on.' : 'It has moved too far. It will snap back.'], [Math.abs(b), `I make it worth $${est.toFixed(2)}.`], [Math.abs(n), read > 0 ? 'The news sounded good.' : 'The news sounded bad.']].sort((p, q) => q[0] - p[0])[0];
      why = want ? `${top[1]} ${want > 0 ? 'Going long' : 'Going short'}.` : 'Nothing strong enough to bet on.';
    }
    const d = Math.round(want - me.pos); return { trade: t % 3 === 0 && Math.abs(d) >= 10 ? clamp(d, -140, 140) : 0, thought: why };
  } };
}
/** The usual eight, with yours in somebody's seat. */
export const lineupWith = (c, seed, rng, mind = null, n = 1) => { const minds = makeBots(rng(seed ^ 0x2545f491), castOf(n)), id = seatIn(n, c.seat), i = minds.findIndex(b => b.id === id); minds[i] = mind || brain(id, c, rng(seed ^ 0x1b873593)); return minds; };

/** The same rule as a file you can run beside arena.py. A test checks that both play identical matches. */
export function python(c) {
  const f = x => x.toFixed(1);
  const size = c.careful ? ['        room = clip(me.above_water / 600, 0.15, 1)', '        return SIZE * sign(signal) * room'] : ['        return SIZE * sign(signal)'];
  return [
    '"""Made with the workshop sliders.', 'Save as my_bot.py next to arena.py.', 'Then run:  python my_bot.py"""',
    'from arena import clip, sign, play', '',
    `TREND, VALUE, NEWS = ${f(c.trend)}, ${f(c.value)}, ${f(c.news)}`,
    `SIZE, WAIT = ${c.size}, ${c.wait}   # shares, seconds`, '', '',
    'def decide(market, me):',
    '    if market.tick < 10 or market.tick % (4 * WAIT) != 0:',
    '        return None                      # no change',
    '    run = clip((market.mid - market.mids[-9]) / 0.85)',
    '    cheap = clip((market.estimate - market.mid) / 0.8)',
    '    signal = TREND * run + VALUE * cheap + NEWS * market.news',
    '    if abs(signal) >= 0.3 and signal * me.target <= 0:',
    ...size,
    '    if signal * me.target < 0:',
    '        return 0                         # changed my mind',
    '    return None', '', '',
    'if __name__ == "__main__":',
    `    play(decide, name=${JSON.stringify(c.name)}, seat="${c.seat}")`, '',
  ].join('\n');
}

/** Read a match saved by arena.py. Throws an Error whose message can be shown as it is. */
export function readMatch(text) {
  const bad = m => { throw new Error(m); }, not = 'That is not a saved match. It should start with {"sinkorswap":1.'; let d;
  if (text.length > 4e5) bad('That file is too big to be a saved match.');
  try { d = JSON.parse(text); } catch { bad(not); }
  if (!d || d.sinkorswap !== 1) bad(not);
  const s = SEASONS.find(q => q.n === d.season), i = d.match - 1;
  if (!s || !s.matches[i] || !IDS.includes(d.seat) || !Number.isInteger(d.seed) || d.seed < 0 || d.seed > 4294967295 || !Array.isArray(d.acts)) bad('Part of that saved match is missing or changed. Run my_bot.py again to make a new one.');
  const size = q => q >= 0 && q <= 60;
  const ok = a => Array.isArray(a) && a.every(Number.isFinite) && Number.isInteger(a[0]) && (a.length === 2 ? Math.abs(a[1]) <= 1500 : a.length === 5 && size(a[3]) && size(a[4]));
  if (d.acts.length > 640 || !d.acts.every(ok)) bad('One of the trades in that saved match does not make sense. Run my_bot.py again to make a new one.');
  return { name: cleanName(d.name), seat: d.seat, n: s.n, i, seed: d.seed, money: Number.isFinite(d.money) ? d.money : null, acts: d.acts };
}
/** A mind that does what the saved match says, tick by tick. */
export function tape(rec) {
  const at = new Map(rec.acts.map(a => [a[0], a]));
  return { id: seatIn(rec.n, rec.seat), decide({ t }) {
    const a = at.get(t); if (!a) return {};
    if (a.length === 5) return { quote: { bid: a[1], ask: a[2], bidQty: a[3], askQty: a[4] }, thought: `My code says buy at $${a[1].toFixed(2)}, sell at $${a[2].toFixed(2)}.` };
    return { trade: a[1], thought: `My code says ${a[1] > 0 ? 'buy' : 'sell'} ${Math.abs(a[1])}.` };
  } };
}

/** 95% range for a true rate after seeing k out of n (Wilson). It stays sensible even when k is 0. */
export function range(k, n) { const z = 1.96, p = k / n, d = 1 + z * z / n, m = (p + z * z / (2 * n)) / d, w = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [Math.max(0, m - w), Math.min(1, m + w)]; }
/** Play n matches as fast as possible, a few at a time so the page stays alive. Same base, same markets. */
export async function bench(c, base, n, rng, tell = () => {}, alive = () => true) {
  const kinds = SEASONS.filter(s => !s.cast).flatMap(                          // the seasons with the usual eight, so that scores stay comparable
    s => s.matches.map((_, i) => [s.n, i])), sum = Object.fromEntries(IDS.map(i => [i, { win: 0, out: 0, pl: 0, place: 0 }])); let clock = performance.now();
  for (let j = 0; j < n; j++) {
    const seed = base + j * 17, [s, i] = kinds[j % kinds.length], m = createMatch({ seed, script: scriptFor(i, seed, s), bots: lineupWith(c, seed, rng) }); while (!m.over) m.step();
    for (const b of m.bots) { const q = sum[b.id]; q.win += b.place === 1; q.out += !!b.out; q.pl += b.equity - 10000; q.place += b.place; }
    if (performance.now() - clock > 24) { tell(j / n); await new Promise(r => setTimeout(r, 0)); if (!alive()) return null; clock = performance.now(); }
  }
  return { n, base, seat: c.seat, bots: sum, me: sum[c.seat], range: range(sum[c.seat].win, n) };
}
