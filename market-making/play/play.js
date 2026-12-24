{
const $ = id => document.getElementById(id), E = Engine;
const WARM = 400, STEPS = 1800, VIEW = 400, LEFT = '−';
const OPT = {
  half: [[0, '$0.10'], [9, '$2'], [24, '$5'], [49, '$10']],
  delay: [[0, 'None'], [1, '100 ms'], [3, '300 ms']],
  queue: [[1, 'All'], [.5, '50%'], [.25, '25%'], [.15, '15%'], [.1, '10%'], [.05, '5%'], [0, '0%']],
  fee: [[0, 'None'], [2, 'Pay 2 bp'], [-.5, 'Get 0.5 bp']]
};
/* Study results, USDT an hour: results/stage4/latency_sensitivity.md and results/stage5/queue_whatif.md, always at touch, proportional cancels. */
const STUDY = {
  delay: { 0: { '-0.5': -38.25, 0: -107.37, 2: -383.86 }, 1: { '-0.5': -27.85, 0: -74.44, 2: -260.77 }, 3: { '-0.5': -21.77, 0: -58.29, 2: -204.37 } },
  queue: { 1: [-27.85, -74.44, -260.77], .5: [-22.70, -78.00, -299.22], .25: [-13.68, -79.88, -344.65], .15: [-5.22, -81.28, -385.51], .1: [2.87, -81.95, -421.20], .05: [20.27, -81.40, -488.08], 0: [155.43, -58.41, -913.77] }
};
const FEES = [-.5, 0, 2];
let set = { half: 0, delay: 1, queue: 1, fee: 0 }, seed = 7, tried = [], view = 'avg';
let tape, m, playing = false, done = false, slow = false, carry = 0, last = 0, yr = null, raf = 0;

const usd = (x, d = 2) => (x < -.5 / 10 ** d ? LEFT : x > .5 / 10 ** d ? '+' : '') + Math.abs(x).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
const price = t => (t * E.TICK).toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const key = s => `${s.half}|${s.delay}|${s.half ? 1 : s.queue}`;
const label = (k, v) => OPT[k].find(o => o[0] === v)[1];

function average(s) {
  const a = AVERAGES[key(s)], o = { spread: a[0], queue: a[1], sweep: a[2], later: a[3], fee: -s.fee * 1e-4 * a[4], btc: a[5], share: 1 - a[6] / a[5], pm: a[7 + FEES.indexOf(s.fee)] };
  o.total = o.spread + o.queue + o.sweep + o.later + o.fee;
  return o;
}
function study(s) {
  if (s.half) return null;
  if (s.queue === 1) return STUDY.delay[s.delay][s.fee];
  return s.delay === 1 ? STUDY.queue[s.queue][FEES.indexOf(s.fee)] : null;
}

function buttons() {
  for (const box of document.querySelectorAll('.pick')) {
    const k = box.dataset.key, off = k === 'queue' && set.half > 0;
    box.replaceChildren(...OPT[k].map(([v, t]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = t; b.disabled = off; b.id = `${k}-${v}`;
      b.setAttribute('aria-pressed', String(set[k] === v));
      b.onclick = () => { set[k] = v; const go = playing || done; reset(); buttons(); $(b.id).focus({ preventScroll: true }); if (go) start(); };
      return b;
    }));
  }
  $('n-half').textContent = set.half ? 'Your prices follow the market from further back.' : 'The narrowest there is: you match the best price on each side.';
  $('n-delay').textContent = 'The study\'s standard was 100 ms.';
  $('n-queue').textContent = set.half ? 'Only matters at the best price, so it\'s off for wider spreads.' : set.queue < 1 ? 'A what-if. A newcomer starts behind everyone.' : 'Orders already waiting at your price trade first.';
  $('n-fee').textContent = set.fee === 2 ? 'What an ordinary customer pays.' : set.fee < 0 ? 'A rebate: the exchange pays you. The kind of deal big firms get.' : 'Neither pay nor get paid.';
}

function reset() {
  tape = tape && tape.seed === seed ? tape : Object.assign(E.makeTape(seed, WARM + STEPS), { seed });
  m = new E.Maker(tape, set); m.i = WARM;
  playing = done = false; carry = 0; yr = null;
  $('view').hidden = $('verdict').hidden = true;
  $('mh').textContent = 'Where the money goes';
  $('ms').textContent = 'This fills in as you trade. Each run is three minutes of market.';
  paint();
}
function start() {
  if (done) reset();
  playing = !playing; last = performance.now(); paint();
  cancelAnimationFrame(raf); if (playing) raf = requestAnimationFrame(tick);
}
function tick(t) {
  if (!playing) return;
  carry += Math.min(100, t - last) / 100 * (slow ? 1 : 6); last = t;
  while (carry >= 1 && m.i < tape.steps) { m.step(); carry--; }
  if (m.i >= tape.steps) finish(); else { paint(); raf = requestAnimationFrame(tick); }
}
function finish() {
  while (m.i < tape.steps) m.step();
  playing = false; done = true;
  const id = key(set) + '|' + set.fee;
  tried = [{ id, set: { ...set } }, ...tried.filter(x => x.id !== id)].slice(0, 8);
  paint(); result();
}

function lane(side, o) {
  const s = side > 0 ? 'b' : 'a', T = tape, i = m.i, size = side > 0 ? T.sb[i] : T.sa[i], best = T.bid[i] + (side > 0 ? 0 : 1);
  const want = side > 0 ? T.bid[i] - set.half : T.bid[i] + 1 + set.half;
  $('p' + s).textContent = o ? price(o.p) : i === WARM ? price(want) : 'No order';
  let w = 0, t;
  if (!o) t = i === WARM ? 'Your order goes in when you press start.' : side * m.q >= E.LIMIT ? 'You\'ve hit your position limit.' : 'Your new order is on its way.';
  else if (set.half && o.p !== best) t = 'Behind the best price. Only a sweep can reach you.';
  else if (o.Q === Infinity || o.p !== best) t = 'The price moved. Your old order is still out there.';
  else { w = Math.min(1, o.Q / Math.max(size, .01)); t = o.Q < .005 ? 'You\'re at the front of the queue.' : `${o.Q.toFixed(1)} BTC ahead of you in the queue.`; }
  $('l' + s).style.width = (100 * w).toFixed(1) + '%';
  $('t' + s).textContent = t;
}

function rows(o) {
  const list = [['Spread you earned', o.spread], [set.fee < 0 ? 'Rebate from the exchange' : 'Fee to the exchange', o.fee],
    ['Price moved against queue fills', o.queue], ['Price moved against sweep fills', o.sweep], ['Later moves on what you held', o.later], ['Total', o.total]];
  if (o.queue > 0) list[2][0] = 'Price moved after queue fills';
  if (o.sweep > 0) list[3][0] = 'Price moved after sweep fills';
  let lo = Math.min(0, ...list.map(x => x[1])), hi = Math.max(0, ...list.map(x => x[1]));
  const pad = Math.max(hi - lo, .4) * .03; lo -= pad; hi += pad;
  const X = v => 100 * (v - lo) / (hi - lo), z = X(0);
  $('money').innerHTML = list.map(([n, v], j) => `<div class="row${j === 5 ? ' total' : ''}"><span>${n}</span><div class="track"><i class="${v < 0 ? 'sell' : 'buy'}" style="left:${Math.min(z, X(v))}%;width:${Math.abs(X(v) - z)}%"></i><em style="left:${z}%"></em></div><b>${usd(v)}</b></div>`).join('');
}

function paint() {
  const o = m.parts(set.fee);
  lane(1, m.b); lane(-1, m.a); draw();
  $('bar').value = (m.i - WARM) / STEPS;
  $('go').textContent = playing ? 'Pause' : done ? 'Run it again' : m.i > WARM ? 'Carry on' : 'Start';
  $('skip').disabled = done;
  $('count').textContent = m.i > WARM ? `${o.nq + o.ns} ${o.nq + o.ns === 1 ? 'fill' : 'fills'}, ${o.ns} from sweeps. Holding ${usd(m.q * E.LOT)} BTC` : 'Three minutes of market, played at six times speed';
  if (!done) rows(o);
}

function result() {
  const run = m.parts(set.fee), a = average(set), s = study(set), avg = view === 'avg';
  $('view').hidden = $('verdict').hidden = false;
  for (const b of $('view').children) b.setAttribute('aria-pressed', String(b.value === view));
  rows(avg ? a : run);
  const clear = Math.abs(a.total) > a.pm;
  $('mh').textContent = !clear ? 'This setup roughly breaks even' : a.total < 0 ? `This setup loses $${Math.abs(a.total).toFixed(a.total > -10 ? 1 : 0)} an hour` : `This setup makes $${a.total.toFixed(a.total < 10 ? 1 : 0)} an hour`;
  $('ms').textContent = `Your three minutes came out at ${usd(run.total)} dollars, but luck plays a big part in a run that short. ` + (avg ? `These bars average ${AVERAGE_HOURS} simulated hours, give or take ${a.pm.toFixed(1)} on the total.` : 'These bars show your run. Switch to the average hour for the fair answer.');
  const [why, next] = explain(a);
  $('v1').innerHTML = `<h3>Why</h3><p style="padding-top:8px">${why}</p><p>${next}</p>`;
  let r;
  if (s != null) r = `On real data, the same setup averaged <strong>${usd(s, 1)} dollars an hour</strong> over 230 hours.`;
  else if (!set.half) r = 'The study didn\'t test this mix. It changed delay with the whole queue ahead, and queue position at 100 ms.';
  else r = 'The study didn\'t test a fixed spread this wide. Its wide-quoting strategy sat about $5 from the middle price and lost <strong>1.3 dollars an hour</strong> with no fee and 100 ms of delay.';
  if (set.queue < 1 && !set.half) r += ' That\'s a what-if, since someone new to the market can\'t pick their place in the queue.';
  $('v2').innerHTML = `<h3>What the study found</h3><p style="padding-top:8px">${r}</p>`;
  $('tried').hidden = false;
  $('log').innerHTML = tried.map(t => { const x = average(t.set), y = study(t.set); return `<tr><td>${t.set.half ? label('half', t.set.half) + ' spread' : 'Best price'}, ${t.set.delay ? label('delay', t.set.delay) : 'no delay'}${t.set.half ? '' : `, ${t.set.queue === 1 ? 'all' : label('queue', t.set.queue)} of the queue ahead`}, ${t.set.fee < 0 ? 'rebate' : t.set.fee ? '2 bp fee' : 'no fee'}</td><td><b>${usd(x.total, 1)}</b></td><td>${y == null ? 'Not tested' : usd(y, 1)}</td></tr>`; }).join('');
}

function explain(a) {
  const pct = Math.round(100 * a.share);
  if (set.half) {
    const why = `You earn more spread on each trade, but only big sweeps reach you: ${a.btc.toFixed(1)} BTC an hour, against about 20 at the best price. ` + (a.total < 0 ? 'By the time one does, the price has usually gone further than your spread covers.' : 'The rebate and spread only just cover what follows.');
    if (set.half < 24) return [why, 'Try an even wider spread, or go back to the best price and move up the queue.'];
    return [why, set.delay ? 'Out here, less delay does cut the loss, because fewer of your old prices are left lying around. The study saw the same, and it still lost money.' : 'With no delay your old prices get hit less often, so the loss is smaller than with a delay. The study saw that too, and it still lost money.'];
  }
  if (a.total > a.pm) return [`Being near the front means most fills come from ordinary trades, not sweeps (sweeps are ${pct}% of your volume). Those fills cost less than the rebate pays.`, 'Take away the rebate or move back in the queue and the profit goes.'];
  if (set.delay === 0 && set.queue === 1) return [`Being faster got you more trades (${a.btc.toFixed(0)} BTC an hour, against 20 at 100 ms), and the average trade loses money, so you lost more.`, 'The study found the same on real data. What helped was a better place in the queue, along with a rebate. Try those.'];
  if (set.queue < 1 && set.fee >= 0) return [`You get filled by more ordinary trades (${Math.round(100 - pct)}% of your volume), but the spread you earn is tiny, so even those don't pay.`, 'A place near the front only pays if the exchange also gives you a rebate. Try 10% with the rebate.'];
  if (set.fee < 0) return [`The rebate brings in $${a.fee.toFixed(0)} an hour and the sweeps take $${Math.abs(a.sweep).toFixed(0)}. ` + (set.queue <= .25 ? 'You\'re close.' : 'From this far back in the queue, sweeps are too much of what you get.'), set.queue > .1 ? 'Now move up the queue and see where it turns.' : 'Compare it with a different delay.'];
  return [`${pct}% of your volume came from sweeps: big orders that go straight through your price and leave it behind. You earned about 5 cents of spread per bitcoin on ordinary trades, and the price then moved dollars against you.`, set.fee > 0 ? 'The fee makes it far worse. Try it with a rebate.' : set.delay === 3 ? 'The longer delay lost less only because you traded less.' : 'Does being faster help? Set the delay to none and find out.'];
}

function draw() {
  const c = $('c'), w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio || 1);
  if (!w) return;
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  const i1 = m.i, i0 = i1 - VIEW, R = 62, X = i => (w - R) * (i - i0) / VIEW, off = set.half;
  let lo = 1e9, hi = -1e9;
  for (let i = i0; i <= i1; i++) { lo = Math.min(lo, tape.bid[i]); hi = Math.max(hi, tape.bid[i]); }
  lo -= off + 12; hi += off + 13; if (hi - lo < 100) { const p = (100 - hi + lo) / 2; lo -= p; hi += p; }
  if (!yr || !playing) yr = [lo, hi]; else { yr[0] += (lo - yr[0]) * (lo < yr[0] ? .5 : .06); yr[1] += (hi - yr[1]) * (hi > yr[1] ? .5 : .06); }
  const Y = t => h - 8 - (h - 16) * (t - yr[0]) / (yr[1] - yr[0]);
  g.font = '13px Archivo, sans-serif'; g.textBaseline = 'middle'; g.lineWidth = 1;
  const span = (yr[1] - yr[0]) / 10, stp = [2, 5, 10, 20, 50, 100, 200].find(s => span / s <= 5) || 500;
  for (let p = Math.ceil(yr[0] / 10 / stp) * stp; p < yr[1] / 10; p += stp) { const y = Y(p * 10); g.strokeStyle = '#e4e4e4'; g.beginPath(); g.moveTo(0, y); g.lineTo(w - R, y); g.stroke(); g.fillStyle = '#55555c'; if (y > 8 && y < h - 8) g.fillText(p.toLocaleString('en-GB'), w - R + 8, y); }
  const line = (f, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (let i = i0; i <= i1; i++) { const y = Y(f(i)); if (i > i0) g.lineTo(X(i), Y(f(i - 1))), g.lineTo(X(i), y); else g.moveTo(X(i), y); } g.stroke(); };
  if (off) { line(i => tape.bid[Math.max(0, i - set.delay)] - off, '#1d3fd1', 1.5); line(i => tape.bid[Math.max(0, i - set.delay)] + 1 + off, '#d3281a', 1.5); }
  line(i => tape.bid[i] + .5, '#15151b', 2);
  for (let k = m.fills.length - 1; k >= 0; k--) {
    const f = m.fills[k]; if (f.i < i0) break;
    const x = X(f.i), y = Y(f.p); g.fillStyle = g.strokeStyle = f.side > 0 ? '#1d3fd1' : '#d3281a';
    if (f.how === 'queue') { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    else { g.lineWidth = 3; g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x + 5, y - 5); g.lineTo(x - 5, y + 5); g.stroke(); }
  }
}

$('go').onclick = start;
$('skip').onclick = finish;
$('fresh').onclick = () => { seed++; reset(); start(); };
$('slow').onclick = () => { slow = !slow; $('slow').setAttribute('aria-pressed', String(slow)); };
$('view').onclick = e => { if (e.target.value) { view = e.target.value; result(); } };
const ro = new ResizeObserver(() => draw()); ro.observe($('c'));

const base = (o = {}) => ({ half: 0, delay: 1, queue: 1, fee: 0, ...o }), A = o => usd(average(base(o)).total, 1);
const b = average(base());
$('check').innerHTML = [
  ['No delay', A({ delay: 0 }), usd(-107.37, 1)], ['100 ms delay', A(), usd(-74.44, 1)], ['300 ms delay', A({ delay: 3 }), usd(-58.29, 1)],
  ['15% of the queue ahead', A({ queue: .15, fee: -.5 }), usd(-5.22, 1)], ['10% of the queue ahead', A({ queue: .1, fee: -.5 }), usd(2.87, 1)], ['None of the queue ahead', A({ queue: 0, fee: -.5 }), usd(155.43, 1)],
  ['BTC traded an hour', b.btc.toFixed(1), '20.9'], ['Volume from sweeps', Math.round(100 * b.share) + '%', '61%'], ['Move against you after a sweep', '$' + (-b.sweep / (b.btc * b.share)).toFixed(2), '$4.94']
].map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('');

buttons(); reset();
}
