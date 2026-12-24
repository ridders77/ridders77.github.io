{
const $ = id => document.getElementById(id), E = Engine, MINUS = '−', CALLS = ['small', 'right', 'big'];
const NAMES = { small: 'too small', right: 'about right', big: 'too big' };
let seed, cards, calls, open, ended, cost = E.COST; // calls[i] is 'small', 'right' or 'big'; open: the current card has reported and is on show

const near0 = x => Math.abs(x) < .5;
const usd = x => (near0(x) ? '' : x < 0 ? MINUS : '+') + '$' + Math.abs(x).toFixed(0);
const plain = x => '$' + Math.abs(x).toFixed(0);
const pc = x => Math.abs(x).toFixed(1) + '%';
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const hands = () => calls.map((call, i) => ({ ...cards[i], call }));
const before = h => E.profit(h, h.call), after = h => before(h) - E.fee(h.call), ok = h => h.call === h.truth;
const updown = x => near0(x) ? 'level' : `${x > 0 ? 'up' : 'down'} ${plain(x)}`;

function start(s, old = [], done = false) { seed = s; cards = E.deal(seed, COMPANIES); calls = old; ended = done; open = false; paint(); }
const at = () => Math.min(calls.length - (open ? 1 : 0), E.ROUNDS - 1);

function paint() {
  const i = at(), c = cards[i], co = COMPANIES[c.who], call = open || ended ? calls[i] : null, hs = hands(), last = calls.length === E.ROUNDS;
  $('where').textContent = `Round ${i + 1} of ${E.ROUNDS}`;
  $('cash').textContent = hs.length ? `${hs.filter(ok).length} of ${hs.length} right. Before costs ${updown(sum(hs, before))}, after costs ${updown(sum(hs, after))}` : 'No calls yet';
  $('who').textContent = co[0]; $('what').textContent = co[1] + '.';
  $('news').textContent = c.news === 'none' ? 'No unusual news this time.' : c.news === 'big' ? co[2] + ' Expect a jump about a third bigger than usual.' : co[3] + ' Expect a jump about a quarter smaller than usual.';
  $('priced').textContent = pc(c.priced);
  chart(c, !!call);
  for (const k of CALLS) { const b = $(k); b.disabled = !!call || ended; b.classList.toggle('not', !!call && call !== k); }
  $('say').textContent = call ? told({ ...c, call }) : i ? 'Too small, about right or too big?' : 'Judge the usual jump from the bars, adjust it for the news, then compare it with the line.';
  $('next').textContent = ended || last ? 'Results' : 'Next';
  $('next').style.visibility = call || ended ? 'visible' : 'hidden';
  $('strip').innerHTML = cards.map((c, j) => { const k = calls[j];
    return `<li class="${k || ''}${j === i && !ended ? ' now' : ''}" aria-label="${k ? `${NAMES[k]}, ${k === c.truth ? 'right' : 'wrong'}` : 'not yet'}">${!k ? '' : k === c.truth ? '✓' : '✕'}</li>`; }).join('');
  $('end').style.visibility = hs.length >= 5 && !ended && !last ? 'visible' : 'hidden';
  $('result').hidden = $('study').hidden = !ended;
  if (ended) result();
}

function chart(c, shown) {
  const top = Math.max(c.priced, ...c.past.map(Math.abs), shown ? Math.abs(c.move) : 0) * 1.16, H = x => 100 * Math.abs(x) / top;
  const bar = (x, k) => `<li class="${k}" aria-label="${x > 0 ? 'up' : 'down'} ${pc(x)}"><i style="height:${H(x)}%"></i><b>${x > 0 ? '+' : MINUS}${Math.abs(x).toFixed(1)}</b></li>`;
  $('past').innerHTML = c.past.map(x => bar(x, '')).join('') + (shown ? bar(c.move, 'now') : '<li class="wait" aria-label="not reported yet"><b>?</b></li>') + `<em style="bottom:${H(c.priced)}%" aria-hidden="true"></em>`;
}

function told(h) {
  const moved = `The shares ${h.move > 0 ? 'rose' : 'fell'} ${pc(h.move)}.`;
  const why = h.truth === 'right' ? `on average it would jump ${pc(h.fair)}, the same as the price` : `on average it would jump ${pc(h.fair)}, so ${pc(h.priced)} was ${NAMES[h.truth]}`;
  const b = before(h), a = after(h);
  const cash = h.call === 'right' ? 'No trade, no cost.' : `The trade ${near0(b) ? 'broke even' : `${b > 0 ? 'made' : 'lost'} ${plain(b)}`} before costs, ${near0(a) ? 'nothing' : a > 0 ? `${plain(a)} up` : `${plain(a)} down`} after.`;
  return `${moved} ${ok(h) ? 'Right call' : 'Wrong call'}: ${why}. ${cash}`;
}

function pick(k) { if (open || ended) return; calls.push(k); open = true; paint(); $('next').focus({ preventScroll: true }); }
function next() {
  if (ended) return show();
  if (!open) return;
  if (calls.length === E.ROUNDS) return finish();
  open = false; paint(); $('who').focus({ preventScroll: true });
  if ($('who').getBoundingClientRect().top < 0) document.querySelector('.ask').scrollIntoView();
}
function finish() { ended = true; open = false; paint(); show(); }
function show() { $('result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('rh').focus({ preventScroll: true }); }

function result() {
  const hs = hands(), n = hs.length, right = hs.filter(ok).length, trades = hs.filter(h => h.call !== 'right').length;
  const real = sum(hs, after), ruled = hs.filter(h => E.rule(h) === h.truth).length;
  $('rh').textContent = `You judged ${right} of ${n} prices correctly`;
  const luck = trades ? ` You finished ${near0(real) ? 'level' : `${plain(real)} ${real > 0 ? 'up' : 'down'}`} after costs. Some of that is luck: make the same calls over and over and you'd finish ahead in about ${Math.round(100 * E.ahead(hs.map(h => [h, h.call])))}% of games.` : ' You never traded, so you neither made nor lost anything.';
  $('rs').textContent = `Guessing gets about ${Math.round(n / 3)}. Averaging the eight bars and adjusting for the news gets ${ruled} on these.${luck}`;
  money(hs, trades);
  [$('v1').textContent, $('v2').textContent] = explain(hs, right, trades);
  $('list').innerHTML = hs.map(h => `<tr><td>${COMPANIES[h.who][0]}<small>${ok(h) ? '✓' : '✕'} You said ${NAMES[h.call]}</small></td><td>${pc(h.priced)}</td><td>${pc(h.fair)}</td><td>${h.move > 0 ? '+' : MINUS}${pc(h.move)}</td><td>${h.call === 'right' ? 'No trade' : usd(after(h))}</td></tr>`).join('');
}

function money(hs, trades) {
  $('costs').innerHTML = '<span>If a trade cost</span>' + [0, 5, 10, 20].map(v => `<button data-v="${v}" aria-pressed="${v === cost}">${v ? '$' + v : 'nothing'}</button>`).join('');
  const total = f => sum(hs, h => E.worth(h, f(h)) - E.fee(f(h), cost));
  const list = [['Your calls', total(h => h.call), 'you'], ['Perfect judgement', total(h => h.truth)], ['Average and adjust', total(E.rule)],
    ['Always buy', total(() => 'small')], ['Always sell', total(() => 'big')], ['Never trade', 0]];
  // one scale for every cost, so the bars can be compared as the cost changes
  const hi = Math.max(20, sum(hs, h => E.worth(h, h.truth))) * 1.05;
  const floor = Math.min(-20, ...['small', 'big'].map(k => sum(hs, h => E.worth(h, k)) - E.COST * hs.length), sum(hs, h => E.worth(h, h.call) - E.fee(h.call))) * 1.03;
  const X = v => 100 * (v - floor) / (hi - floor), z = X(0);
  $('money').innerHTML = list.map(([t, v, k]) => `<div class="row ${k || ''}"><span>${t}</span><div class="track"><i class="${v < 0 ? 'sell' : 'buy'}" style="left:${Math.min(z, X(v))}%;width:${Math.abs(X(v) - z)}%"></i><em style="left:${z}%"></em></div><b>${usd(v)}</b></div>`).join('');
  $('mnote').textContent = !trades ? 'You never traded, so the cost makes no difference to you.' : cost ? `At ${plain(cost)} a trade, your ${trades} ${trades === 1 ? 'trade' : 'trades'} cost ${plain(cost * trades)}. Before that, your calls were worth ${usd(total(h => h.call) + cost * trades)} on average.` : 'With no costs, good judgement pays. Now put the costs back.';
}

function explain(hs, right, trades) {
  const n = hs.length, count = (f, a = hs) => a.filter(f).length, news = hs.filter(h => h.news !== 'none'), quiet = hs.filter(h => h.news === 'none');
  const nr = count(ok, news), qr = count(ok, quiet), idle = count(h => h.truth === 'right' && h.call !== 'right');
  const missed = count(h => h.call === E.rule({ ...h, news: 'none' }) && h.call !== E.rule(h), news);
  const split = news.length && quiet.length ? `You got ${nr} of ${news.length} right when there was news and ${qr} of ${quiet.length} when there wasn't. ` : '';
  if (!trades) return ['You called every price about right. After costs, nothing here beats that on average.', 'Try making a call each round, and see how often you can tell a wrong price from a fair one.'];
  if (missed >= 3) return [split + `In ${missed} rounds your call fits the bars but not the news, as if nothing had changed.`, 'Start with the usual size from the bars. Add a third or take off a quarter, and only then look at the line.'];
  for (const [k, t] of [['small', 'buying'], ['big', 'selling']]) if (count(h => h.call === k) >= .55 * n) return [split + `You leaned towards ${t}, with ${count(h => h.call === k)} of your ${n} calls. Only ${count(h => h.truth === k)} of the prices were ${NAMES[k]}.`, 'Look for reasons to leave a price alone. About a third of them are fair.'];
  if (idle >= 3) return [split + `You traded ${idle} prices that were fair. Each of those costs $20 and makes nothing on average.`, 'Only trade when the gap between your estimate and the line is easy to see.'];
  return [split + `You traded ${trades} times and paid ${plain(trades * E.COST)} in costs.`, right / n >= .6 ? 'Your judgement was good. Set the cost to nothing above to see what it was worth before the trading costs.' : 'Average the eight bars roughly instead of looking at the biggest one. One wild jump tells you very little.'];
}

for (const k of CALLS) $(k).onclick = () => pick(k);
$('next').onclick = next; $('end').onclick = finish;
$('costs').onclick = e => { const b = e.target.closest('button'); if (!b) return; cost = +b.dataset.v; const hs = hands(); money(hs, hs.filter(h => h.call !== 'right').length); $('costs').querySelector(`[data-v="${cost}"]`).focus(); };
$('fresh').onclick = () => { cost = E.COST; start(seed + 1); document.querySelector('.ask').scrollIntoView(); $('who').focus({ preventScroll: true }); };

start(1 + Math.floor(Math.random() * 1e6));
}
