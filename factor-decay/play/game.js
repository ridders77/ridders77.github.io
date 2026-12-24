{
const $ = id => document.getElementById(id), E = Engine, STAKE = 10000, RERUNS = 200, REAL = 0.9, PART = 0.7, KEY = 'fool-yourself-v1';
/* The usual best of 900 strategies when nothing in the market is real: median of 60 invented markets. */
const LUCKY_BEST = 1.26;

const WHEN = { every: 'every day', mon: 'every Monday', tue: 'every Tuesday', wed: 'every Wednesday', thu: 'every Thursday', fri: 'every Friday',
  first: 'the first day of the month', last: 'the last day of the month', expiry: 'contract expiry day', report: 'stock report day',
  heavy: 'a very heavy trading day', quiet: 'a very quiet trading day', high: 'a new 50-day high', low: 'a new 50-day low', moon: 'a full moon' };
const LOOK = { 1: "that day's move", 5: "the last week's move", 21: "the last month's move", 63: "the last three months' move" };
const wayText = (way, look) => way === 'with' ? 'follow ' + LOOK[look] : way === 'against' ? 'bet against ' + LOOK[look] : way;
const holdText = n => n === 1 ? '1 day' : n + ' days';
const say = s => `${WHEN[s.when][0].toUpperCase() + WHEN[s.when].slice(1)}, ${wayText(s.way, s.look)}, hold ${holdText(s.hold)}`;
const WORDS = { 1: 'one', 2: 'two', 3: 'three', 5: 'five' };

const PEOPLE = {
  fund: ['The pension fund', n => `It wants the same amount of money in each market. At the end of the last day of each month it works out how far prices have pushed it off target. Its orders are too big for one day, so they take the next ${n}.`],
  club: ["The savers' club", n => `Members meet when contracts expire, in the middle of the month. They vote to own whatever has done well over the last quarter and bet against whatever hasn't. It takes them ${n} days to get their orders done.`],
  report: ['The big buyers', n => `The stock report comes out every second Wednesday and prices react that day. The big buyers can't act until their committee has read it, so their orders go in over the ${n} days after.`],
  margin: ['The brokers', n => `When trading gets very heavy, brokers close out customers who can't cover their losses, at any price they can get. Calmer traders take about ${n} days to step back in.`],
  friday: ['The day traders', () => `They ride whatever has been moving that week. They aren't allowed to hold anything over the weekend, so they get out on Friday afternoon and get back in on Monday.`]
};
const OTHERS = [
  ['The dealers', 'They buy just under the fair price and sell just over it. Closing prices hop between the two, so an up day is often followed by a small down day.'],
  ['The harbour crews', 'They say prices always turn at a full moon. Everyone knows somebody who made a fortune on it.'],
  ['The chart readers', 'They say a market that reaches a new high keeps going, and show you the charts where it did.'],
  ['The newspaper', 'It runs a column every week on why Monday is the worst day to own anything.']
];
const WHY = {
  fund: n => `The pension fund had to buy whatever had fallen and sell whatever had risen, over the ${n} days after month end. Its orders pushed the price, and you could get in at the close just before them.`,
  club: n => `The savers' club bought what had risen over the last three months and sold what had fallen, over the ${n} days after expiry. Its orders pushed the price, and you could get in just before them.`,
  report: n => `The big buyers were slow. The price jumped on report day, then kept moving the same way for ${n} days while their orders went in.`,
  margin: n => `Forced trades on very heavy days pushed the price too far, and it took about ${n} days to come back.`,
  friday: () => `The day traders got out on Friday and back in on Monday, so Monday's price moved the same way the week had.`
};
const BOUNCE = { when: 'every', way: 'against', look: 1, hold: 1 };

let world, past = {}, found = {}, live = null, running = 0, raf = 0;
let st = { game: 0, s: { when: 'every', way: 'buy', look: 0, hold: 5 }, m: 0, view: 'growth', costs: false, tests: [], searched: [], goes: 3, over: false, won: false };

const money = x => { const n = Math.round(x * STAKE); return (n < 0 ? '−' : n > 0 ? '+' : '') + '£' + Math.abs(n).toLocaleString('en-GB'); };
const plain = x => money(Math.abs(x)).replace('+', ''), made = x => (x < 0 ? 'lost ' : 'made ') + plain(x);
const id = s => [s.when, s.way, s.look, s.hold].join('|');
const same = (a, b) => id(a) === id(b);
const place = m => m < 0 ? 'all five markets' : E.MARKETS[m];
const tested = (s, m) => past[id(s) + '|' + m] ||= E.past(world, s, m);
const sum = (a, from, to) => { let x = 0; for (let i = from; i < to; i++) x += a[i]; return x; };
const count = () => st.tests.length + st.searched.length * E.all.length;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* the game still works without it */ } };

function press(box, value) { for (const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed', b.value === String(value)); }
function fill() {
  $('when').innerHTML = E.WHENS.map(w => `<option value="${w}">${WHEN[w]}</option>`).join('');
  $('way').innerHTML = E.WAYS.map(([w, l]) => `<option value="${w}|${l}">${wayText(w, l)}</option>`).join('');
  $('hold').innerHTML = E.HOLDS.map(h => `<option value="${h}">${holdText(h)}</option>`).join('');
  $('scope').innerHTML = [...E.MARKETS, 'All five'].map((n, i) => `<button value="${i < 5 ? i : -1}">${n}</button>`).join('');
}

function setUp() {
  running++; cancelAnimationFrame(raf);
  world = E.build(SEEDS[st.game % SEEDS.length]); past = {}; found = {}; live = null;
  for (const m of st.searched) found[m] = E.search(world, m);
  const cards = [...world.ideas.map(i => [PEOPLE[i.name][0], PEOPLE[i.name][1](WORDS[i.s.hold])]), ...OTHERS];
  const u = E.rng(E.mix(world.seed, 5));
  for (let i = cards.length - 1; i; i--) { const j = Math.floor(u() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  $('people').innerHTML = cards.map(([h, p]) => `<section><h3>${h}</h3><p>${p}</p></section>`).join('');
  $('outcome').hidden = $('answer').hidden = true;
  show();
  if (st.over) { $('answer').hidden = false; $('ah').textContent = 'Working out the answer'; rerun(st.s, st.m).then(r => r && answer(r)); }
}

function show() {
  const { s, m, view } = st, busy = live && !live.done;
  $('when').value = s.when; $('way').value = s.way + '|' + s.look; $('hold').value = s.hold;
  press($('scope'), m); press($('view'), view); $('costs').checked = st.costs;
  for (const e of document.querySelectorAll('.lab select, .lab button, .mid button, .mid input, .top10 button, #go')) e.disabled = !!busy;
  const r = tested(s, m), total = st.costs ? r.after : r.before;
  if (!live) {
    $('total').textContent = money(total); $('total').className = total >= 0 ? 'up' : 'down';
    $('sub').textContent = `on £10,000 over the past eight years in ${place(m)}, ${st.costs ? 'after' : 'before'} trading costs`;
  }
  $('facts').textContent = `${r.trades.toLocaleString('en-GB')} signals. ${count().toLocaleString('en-GB')} ${count() === 1 ? 'strategy' : 'strategies'} tested so far.`;
  $('c').hidden = view !== 'growth'; $('bars').hidden = view === 'growth';
  if (view === 'growth') draw(); else bars();
  list(busy);
  $('livebar').hidden = st.over || !!live;
  $('lp').textContent = `${say(s)}, in ${place(m)}. Ready to put money on it? You have ${WORDS[st.goes] || st.goes} ${st.goes === 1 ? 'go' : 'goes'} left.`;
  $('fresh').textContent = st.over ? 'Play a new market' : 'Give up and play a new market';
  save();
}

function list(busy) {
  const { m } = st, top = found[m];
  $('search').hidden = m < 0;
  $('search').textContent = top ? `Searched all ${E.all.length} in ${place(m)}` : `Search all ${E.all.length} strategies in ${place(m)}`;
  $('search').disabled = busy || !!top;
  $('th').textContent = top ? `Best of ${E.all.length} in ${place(m)}` : m < 0 ? 'Testing all five' : `Find the best in ${place(m)}`;
  $('tp').textContent = top ? 'Profit over eight years, before costs' : m < 0 ? 'The search only runs on one market. Here you can test the strategy you’ve picked in all five at once, with the money split between them.' : `The search tries every mix of day, direction and holding time, ${E.all.length} in all, and lists the ten that made the most.`;
  $('top').innerHTML = (top || []).slice(0, 10).map((x, i) => `<li><button value="${i}" aria-pressed="${same(x.s, st.s)}" ${busy ? 'disabled' : ''}><span>${say(x.s)}</span><b>${money(x.before)}</b></button></li>`).join('');
}

/* The chart: eight past years, then the five live ones once you've traded them. */
function draw() {
  const c = $('c'), w = c.clientWidth, h = c.clientHeight, k = devicePixelRatio || 1;
  if (!w) return;
  c.width = w * k; c.height = h * k;
  const g = c.getContext('2d'); g.scale(k, k);
  const r = tested(st.s, st.m), run = a => { let x = 0; return a.map(v => x += v); };
  const old = run(Array.from(r.gross, (v, i) => v - (st.costs || live ? r.cost[i] : 0)));
  const next = live ? run(Array.from(live.path.gross, (v, i) => v - live.path.cost[i])).map(v => v + old.at(-1)) : [];
  const days = E.PAST + (live ? E.LIVE : 0), all = [0, ...old, ...next];
  let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * 0.08 || 0.1; lo -= pad; hi += pad;
  const left = 62, foot = 26, X = i => left + i / days * (w - left - 2), Y = v => 6 + (hi - v) / (hi - lo) * (h - foot - 6);
  g.font = '14px Archivo, sans-serif'; g.fillStyle = '#15151b'; g.lineWidth = 1;
  const step = [0.1, 0.2, 0.5, 1, 2, 5].find(x => (hi - lo) / x <= 6) || 10;
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
    const zero = Math.abs(v) < 1e-9; g.strokeStyle = zero ? '#15151b' : '#dcdcdc';
    g.beginPath(); g.moveTo(left, Y(v)); g.lineTo(w, Y(v)); g.stroke(); g.fillText('£' + ((1 + v) * STAKE).toLocaleString('en-GB', { maximumFractionDigits: 0 }).replace('-', '−'), left - 8, Y(v));
  }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const skip = w < 480 && live ? 2 : 1;
  for (let y = 0; y < days / E.YEAR; y += skip) g.fillText((w < 640 ? '' : 'Year ') + (y + 1), X((y + 0.5) * E.YEAR), h - 6);
  const line = (a, from, upto, colour) => { g.strokeStyle = colour; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < upto; i++) g[i ? 'lineTo' : 'moveTo'](X(from + i), Y(a[i])); g.stroke(); };
  if (live) { g.fillStyle = '#f1f1f1'; g.globalCompositeOperation = 'destination-over'; g.fillRect(X(E.PAST), 6, w - X(E.PAST), h - foot - 6); g.globalCompositeOperation = 'source-over'; }
  line(old, 0, old.length, live ? '#15151b' : old.at(-1) >= 0 ? '#1d3fd1' : '#d3281a');
  if (live) line(next, E.PAST, live.day, next[Math.max(0, live.day - 1)] >= old.at(-1) ? '#1d3fd1' : '#d3281a');
}

function bars() {
  const { s, m, view, costs } = st; let items;
  if (view === 'years') {
    const r = tested(s, m);
    items = Array.from({ length: 8 }, (_, y) => ['Year ' + (y + 1), sum(r.gross, y * E.YEAR, (y + 1) * E.YEAR) - (costs ? sum(r.cost, y * E.YEAR, (y + 1) * E.YEAR) : 0)]);
  } else items = E.MARKETS.map((n, i) => { const r = tested(s, i); return [n, costs ? r.after : r.before]; });
  const hi = Math.max(0.05, ...items.map(x => x[1])), lo = Math.min(0, ...items.map(x => x[1])), H = $('bars').clientHeight - 26 - 48, y = v => 24 + (hi - v) / (hi - lo) * H;
  $('bars').innerHTML = items.map(([n, v]) => { const a = y(Math.max(v, 0)), b = y(Math.min(v, 0)); return `<div><i class="${v >= 0 ? 'buy' : 'sell'}" style="top:${a}px;height:${Math.max(2, b - a)}px"></i><b style="top:${v >= 0 ? a - 24 : b + 2}px">${money(v)}</b><span>${n}</span></div>`; }).join('');
}

/* Rerun the next five years 200 times, a few at a time so the page stays quick. */
async function rerun(s, m, each = () => {}) {
  const mine = ++running, real = world.ideas[0].s, faded = world.ideas[1].s;
  const top = (found[0] ||= E.search(world, 0))[0];
  const rows = { own: s, real, faded, bounce: BOUNCE, top: top.s }, out = {};
  for (const k in rows) out[k] = { s: rows[k], past: tested(rows[k], -1), wins: 0, total: 0 };
  const own = { flags: [], path: null }, scale = tested(s, m).scale;
  for (let k = 0; k < RERUNS; k++) {
    const f = E.future(world, k), mineNow = E.live(s, f, m, scale);
    if (!k) own.path = mineNow;
    own.flags.push(mineNow.after > 0);
    for (const o of Object.values(out)) { const x = E.live(o.s, f, -1, o.past.scale).after; o.total += x / RERUNS; o.wins += x > 0; }
    if (k % 5 === 0) { each(own); await new Promise(r => setTimeout(r)); if (mine !== running) return null; }
  }
  each(own);
  return { ...out, own2: own, topPast: tested(top.s, 0) };
}

async function trade() {
  const { s, m } = st, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const p0 = E.live(s, E.future(world, 0), m, tested(s, m).scale);
  live = { path: p0, day: 0, done: false }; st.view = 'growth'; show();
  $('result').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  $('total').textContent = '£0';
  $('sub').textContent = `in the next five years in ${place(m)}, after trading costs`;
  const job = rerun(s, m);
  await new Promise(done => {
    let start = 0;
    const step = t => {
      start ||= t; live.day = still ? E.LIVE : Math.min(E.LIVE, Math.round((t - start) / 6500 * E.LIVE));
      const x = sum(p0.gross, 0, live.day) - sum(p0.cost, 0, live.day);
      $('total').textContent = money(x); $('total').className = x >= 0 ? 'up' : 'down'; draw();
      if (live.day < E.LIVE) raf = requestAnimationFrame(step); else setTimeout(done, still ? 0 : 900);
    };
    raf = requestAnimationFrame(step);
  });
  const r = await job; if (!r) return;
  live.done = true;
  verdict(r);
}

function reason(s, m, r) {
  const p = tested(s, -1), one = tested(s, m), path = live.path;
  if (path.before > 0 && path.after < 0) return `Before costs it made ${plain(path.before)}. Trading costs were ${plain(path.before - path.after)}, so there was nothing left.`;
  const half = E.PAST / 2, a = sum(p.gross, 0, half), b = sum(p.gross, half, E.PAST);
  if (p.ratioBefore > 0.5 && b < a * 0.35) return `It had already stopped working. In all five markets it ${made(a)} in the first four years of the past and ${made(b)} in the last four.`;
  if (m >= 0) {
    const avg = E.MARKETS.reduce((x, _, i) => x + (i === m ? 0 : tested(s, i).before / 4), 0);
    if (one.before > 0 && avg < one.before * 0.5) return `Over the past eight years it made ${plain(one.before)} in ${place(m)}, before costs. In the other four markets the same strategy ${made(avg)} on average.`;
  }
  if (p.before > 0 && p.after < p.before * 0.4) return `In the past it made ${plain(p.before)} across all five markets before costs, but the costs came to ${plain(p.before - p.after)}.`;
  return `You've tested ${count().toLocaleString('en-GB')} ${count() === 1 ? 'strategy' : 'strategies'}. Search ${E.all.length} in a market where nothing works at all, and the best one usually still shows about ${plain(LUCKY_BEST)} over eight years.`;
}

function verdict(r) {
  const { s, m } = st, share = r.own.wins / RERUNS, got = live.path.after, own = r.own2.flags.filter(Boolean).length;
  const won = share >= REAL, part = !won && share >= PART;
  if (won) { st.won = st.over = true; } else if (!part && --st.goes === 0) st.over = true;
  const wide = m < 0 ? '' : ` Across all five markets it made money in ${r.own.wins} of 200.`;
  $('oh').textContent = won ? 'You found the real one' : part ? 'Close: part of this is real' : got > 0 ? 'You made money, but it was luck' : 'It didn’t last';
  $('o1').textContent = `In the past it ${made(tested(s, m).after / 8)} a year after costs. In the next five years it ${made(got / 5)} a year.` + (won && got < 0 ? ' That was bad luck: the reruns show the edge is real.' : '');
  $('o2').textContent = won ? 'It keeps working when the luck changes, because there’s a reason behind it and not just a good run.'
    : part ? 'It makes money more often than luck would, but not reliably. This one didn’t cost you a go. Think about what’s causing it and get closer to that.'
    : reason(s, m, r);
  $('sq').innerHTML = [...r.own2.flags].sort((a, b) => b - a).map(w => `<i class="${w ? 'w' : ''}"></i>`).join('');
  $('sq').setAttribute('aria-label', `${own} of 200 reruns made money`);
  $('sk').textContent = `Made money in ${own} of 200.${wide}`;
  $('again').hidden = st.over;
  $('again').textContent = part ? 'Get closer to it' : `Try again, ${WORDS[st.goes] || ''} ${st.goes === 1 ? 'go' : 'goes'} left`;
  $('outcome').hidden = false;
  show(); if (st.over) answer(r);
  $('outcome').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); $('outcome').focus({ preventScroll: true });
}

function answer(r) {
  const real = world.ideas[0], n = WORDS[real.s.hold];
  $('answer').hidden = false;
  $('ah').textContent = st.won ? 'Why it worked' : 'The one that worked';
  $('a1').textContent = `${say(real.s)}. ${WHY[real.name](n)}`;
  const row = (name, note, p, o) => `<tr><td><strong>${name}</strong><small>${note}</small></td><td><b>${money(p.before / 8)}</b></td><td><b>${money(p.after / 8)}</b></td><td><b class="${o.total >= 0 ? 'up' : 'down'}">${money(o.total / 5)}</b><small>${o.wins} of 200</small></td></tr>`;
  $('rows').innerHTML = row('The real idea', say(real.s), r.real.past, r.real)
    + row('The one that faded', `${say(world.ideas[1].s)}. It was real until other traders found it after year 4.`, r.faded.past, r.faded)
    + row('The one costs ate', `${say(BOUNCE)}. The dealers’ bounce is real, but too small to pay for the trades.`, r.bounce.past, r.bounce)
    + row(`The search winner in ${E.MARKETS[0]}`, `${say(r.top.s)}. The luckiest of ${E.all.length}.`, r.topPast, r.top);
}

function change(more) {
  if (live && !live.done) return;
  live = null; $('outcome').hidden = true; Object.assign(st, more);
  const k = id(st.s) + '|' + st.m; if (!st.searched.includes(st.m) && !st.tests.includes(k)) st.tests.push(k);
  show();
}
function fresh() {
  st = { ...st, game: st.game + 1, s: { when: 'every', way: 'buy', look: 0, hold: 5 }, m: 0, view: 'growth', costs: false, tests: ['every|buy|0|5|0'], searched: [], goes: 3, over: false, won: false };
  setUp(); scrollTo(0, 0);
}

fill();
for (const k of ['when', 'way', 'hold']) $(k).onchange = () => { const [way, look] = $('way').value.split('|'); change({ s: { when: $('when').value, way, look: +look, hold: +$('hold').value } }); };
$('scope').onclick = e => { const b = e.target.closest('button'); if (b) change({ m: +b.value }); };
$('view').onclick = e => { const b = e.target.closest('button'); if (b && !(live && !live.done)) { st.view = b.value; if (live) change({}); else show(); } };
$('costs').onchange = () => { if (live) change({ costs: $('costs').checked }); else { st.costs = $('costs').checked; show(); } };
$('search').onclick = () => {
  $('search').disabled = true; $('search').textContent = 'Searching';
  setTimeout(() => { found[st.m] ||= E.search(world, st.m); if (!st.searched.includes(st.m)) st.searched.push(st.m); change({ s: found[st.m][0].s, view: 'growth' }); }, 60);
};
$('top').onclick = e => { const b = e.target.closest('button'); if (b) change({ s: found[st.m][+b.value].s }); };
$('go').onclick = trade;
$('again').onclick = () => { change({}); $('result').scrollIntoView({ block: 'start' }); };
$('fresh').onclick = $('fresh2').onclick = fresh;
const resize = new ResizeObserver(() => { if (st.view === 'growth') draw(); else bars(); });
resize.observe($('result'));

try { const old = JSON.parse(localStorage.getItem(KEY)); if (old && E.WHENS.includes(old.s?.when)) st = { ...st, ...old }; } catch { /* start afresh */ }
if (!st.tests.length) st.tests.push(id(st.s) + '|' + st.m);
setUp();
document.fonts?.ready.then(() => { if (st.view === 'growth') draw(); });
}
