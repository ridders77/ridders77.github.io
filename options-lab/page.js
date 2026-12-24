(function () {
const $ = id => document.getElementById(id), E = Engine;
const BUY = '#1d3fd1', SELL = '#d3281a', INK = '#15151b', PALE = '#9a9aa2', MINUS = '−';
const START = { call: true, S: 100, K: 100, days: 90, v: 30, r: 4, axis: 'S', greek: 'delta', pin: null };
const IDS = ['S', 'K', 'days', 'v', 'r'];
let s = { ...START };

// Slider units to model units.
const opt = (x = {}) => { const o = { ...s, ...x }; return { S: o.S, K: o.K, T: o.days / 365, v: o.v / 100, r: o.r / 100, call: o.call }; };
const val = x => E.price(opt(x));
const gks = x => E.greeks(opt(x));

const num = (x, d = 2) => (x < -.5 / 10 ** d ? MINUS : '') + Math.abs(x).toFixed(d);
const signed = (x, d = 2) => (x > .5 / 10 ** d ? '+' : '') + num(x, d);
const money = (x, d = 2) => (x < -.5 / 10 ** d ? MINUS : '') + '$' + Math.abs(x).toFixed(d);
const change = (x, d = 2) => (x > .5 / 10 ** d ? '+' : '') + money(x, d);
const days = n => `${n} ${n === 1 ? 'day' : 'days'}`;

const AXES = {
  S: { min: 50, max: 150, step: .5, name: 'Share price', fmt: x => '$' + x },
  days: { min: 0, max: 365, step: 1, name: 'Days left', fmt: x => String(x) },
  v: { min: 5, max: 100, step: 1, name: 'Volatility', fmt: x => x + '%' }
};

/* A small SVG line chart. lines: {f(x) -> y or null, colour, dash, width}. */
function chart(svg, key, lines, extra) {
  const a = AXES[key], W = svg.clientWidth || 800, H = svg.clientHeight || 360, L = 52, R = 12, T = 22, B = 40;
  const xs = [];
  for (let i = 0; i <= 300; i++) xs.push(a.min + (a.max - a.min) * i / 300);
  xs.push(s[key]); xs.sort((p, q) => p - q);
  const data = lines.map(l => xs.map(x => [x, l.f(x)]).filter(p => p[1] !== null && isFinite(p[1])));
  let lo = 0, hi = 0;
  for (const d of data) for (const [, y] of d) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
  if (hi - lo < 1e-9) hi = 1;
  const raw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find(m => m * mag >= raw) * mag;
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  const X = x => L + (x - a.min) / (a.max - a.min) * (W - L - R), Y = y => H - B - (y - lo) / (hi - lo) * (H - T - B);
  let out = '';
  for (let y = lo; y <= hi + step / 2; y += step)
    out += `<line x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="${Math.abs(y) < step / 2 ? INK : '#d8d8d8'}"/><text x="${L - 8}" y="${Y(y) + 4}" text-anchor="end">${num(y, Math.max(0, -Math.floor(Math.log10(step) - 1e-9)) + (String(step / mag).includes('2.5') && mag < 10 ? 1 : 0))}</text>`;
  const ticks = key === 'days' && W >= 500 ? 5 : 4;
  for (let i = 0; i <= ticks; i++) {
    const x = Math.round(a.min + (a.max - a.min) * i / ticks);
    out += `<text x="${X(x)}" y="${H - B + 20}" text-anchor="${i === 0 ? 'start' : i === ticks ? 'end' : 'middle'}">${a.fmt(x)}</text>`;
  }
  out += `<text x="${(L + W - R) / 2}" y="${H - 2}" text-anchor="middle" style="font-weight:650">${a.name}</text>`;
  lines.forEach((l, i) => {
    out += `<polyline fill="none" stroke="${l.colour}" stroke-width="${l.width || 3}" ${l.dash ? 'stroke-dasharray="7 6"' : ''} points="${data[i].map(([x, y]) => X(x).toFixed(1) + ',' + Y(y).toFixed(1)).join(' ')}"/>`;
  });
  out += `<line x1="${X(s[key])}" x2="${X(s[key])}" y1="${T}" y2="${H - B}" stroke="${INK}" stroke-width="1"/>`;
  if (extra) out += extra(X, Y, { W, H, L, R, T, B, lo, hi });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = out;
  svg.map = { key, W, L, R };
}

function drag(svg) {
  let on = false;
  const move = e => {
    const { key, W, L, R } = svg.map, a = AXES[key], box = svg.getBoundingClientRect();
    const t = ((e.clientX - box.left) / box.width * W - L) / (W - L - R);
    const x = a.min + Math.min(1, Math.max(0, t)) * (a.max - a.min);
    s[key] = Math.round(x / a.step) * a.step;
    draw();
  };
  svg.onpointerdown = e => { on = true; svg.setPointerCapture(e.pointerId); move(e); };
  svg.onpointermove = e => { if (on) move(e); };
  svg.onpointerup = svg.onpointercancel = () => { on = false; };
}

const legend = (el, items) => { el.innerHTML = items.map(([t, c, dash]) => `<span style="--c:${c};--s:${dash ? 'dashed' : 'solid'}">${t}</span>`).join(''); };

function mainChart() {
  const key = s.axis, side = s.call ? BUY : SELL, pin = s.pin;
  const lines = [], names = [];
  if (pin) { lines.push({ f: x => E.price(opt({ ...pin, [key]: x })), colour: PALE, width: 2.5 }); names.push(['Pinned', PALE]); }
  lines.push({ f: x => E.payoff(opt({ [key]: x })), colour: INK, dash: true, width: 2 });
  names.push(['Intrinsic value: worth if used with the share where it is', INK, true]);
  lines.push({ f: x => val({ [key]: x }), colour: side }); names.push(['Option value', side]);
  const g = gks();
  const tangent = key === 'S' && g.delta !== null;
  if (tangent) names.push(['Delta: the slope where you are', INK]);
  chart($('curve'), key, lines, (X, Y, b) => {
    const y = val();
    let out = '';
    if (tangent) {
      const span = 14, x0 = Math.max(AXES.S.min, s.S - span), x1 = Math.min(AXES.S.max, s.S + span);
      const at = x => Y(Math.max(b.lo, Math.min(b.hi, y + g.delta * (x - s.S))));
      const cut = x => g.delta && y + g.delta * (x - s.S) < b.lo ? s.S + (b.lo - y) / g.delta : x;
      out += `<line x1="${X(cut(x0))}" y1="${at(cut(x0))}" x2="${X(cut(x1))}" y2="${at(cut(x1))}" stroke="${INK}" stroke-width="3"/>`;
    }
    if (key === 'S') out += `<text x="${X(s.K)}" y="${b.T - 8}" text-anchor="middle">strike $${s.K}</text><line x1="${X(s.K)}" x2="${X(s.K)}" y1="${b.T}" y2="${b.H - b.B}" stroke="${PALE}" stroke-dasharray="2 4"/>`;
    return out + `<circle cx="${X(s[key])}" cy="${Y(y)}" r="7" fill="${side}" stroke="#fff" stroke-width="2"/>`;
  });
  legend($('leg'), names);
  const text = {
    S: ['Value against share price', `The solid curve is the price today. It sits ${s.days ? 'away from' : 'on'} the dashed line${s.days ? ', and sinks towards it as time runs out' : ' because time is up'}. Drag across the chart to move the share price.`],
    days: ['Value as time runs out', 'Read it from right to left: that is time passing with the share price held still. Drag to change the days left.'],
    v: ['Value against volatility', 'More jumping about helps the buyer: big good moves pay off, big bad moves cost no more than the price paid. Drag to change volatility.']
  }[key];
  $('ph').textContent = text[0]; $('ps').textContent = text[1];
}

const GREEKS = {
  delta: {
    name: 'Delta', d: 3,
    what: g => `The share goes up $1. The option moves about ${g === null ? 'an undefined amount (right on the corner at expiry)' : change(g, 2)}. Traders also read delta as "how many shares this option behaves like".`,
    test: g => g === null ? '' : `Check: share $${s.S} to $${s.S + 1}. Delta says ${change(g, 3)}, repricing says ${change(val({ S: s.S + 1 }) - val(), 3)}. The gap is gamma.`,
    chart: ['Delta against share price', 'A call\'s delta climbs from 0 (hopeless, ignores the share) to 1 (certain to be used, moves like the share). A put runs from −1 to 0. Near expiry the climb turns into a step.']
  },
  gamma: {
    name: 'Gamma', d: 4,
    what: g => `How fast delta itself changes. A $1 rise in the share adds about ${g === null ? 'an undefined amount' : num(g, 3)} to delta. It's the bend in the value curve, and it's the same for a call and a put.`,
    test: g => { if (g === null) return ''; const a = gks().delta, b = gks({ S: s.S + 1 }).delta; return `Check: delta is ${num(a, 3)} at $${s.S} and ${num(b, 3)} at $${s.S + 1}, a change of ${signed(b - a, 4)}.`; },
    chart: ['Gamma against share price', 'Gamma peaks near the strike, where it is still undecided whether the option will be used. Near expiry the peak gets tall and thin.']
  },
  theta: {
    name: 'Theta', d: 3,
    what: g => g === null ? 'Time is up, so there is no next day.' : `One day passes and nothing else happens. The option moves about ${change(g, 3)}. This is time decay: the buyer's rent for holding a chance.`,
    test: g => g === null ? '' : `Check: ${days(s.days)} left to ${days(s.days - 1)}. Theta says ${change(g, 3)}, repricing says ${change(val({ days: s.days - 1 }) - val(), 3)}.`,
    chart: ['Theta against share price (per day)', 'Decay is usually fastest at the strike, and faster still as expiry gets close. A deep in-the-money put can have positive theta: waiting delays the cash you would get for the share.']
  },
  vega: {
    name: 'Vega', d: 3,
    what: g => `Volatility goes up 1 point (say ${s.v}% to ${s.v + 1}%). The option moves about ${change(g, 3)}. Calls and puts both gain.`,
    test: g => `Check: repricing at ${s.v + 1}% gives ${change(val({ v: s.v + 1 }) - val(), 3)}.`,
    chart: ['Vega against share price (per point)', 'Volatility matters most near the strike and with lots of time left. It fades to nothing at expiry.']
  },
  rho: {
    name: 'Rho', d: 3,
    what: g => `The interest rate goes up 1 point. The option moves about ${change(g, 3)}. A call lets you pay later, which is worth more when cash earns more. A put makes you wait to be paid.`,
    test: g => `Check: repricing at ${s.r + 1}% gives ${change(val({ r: s.r + 1 }) - val(), 3)}.`,
    chart: ['Rho against share price (per point)', 'Rho is largest for long-dated, deep in-the-money options, and small for everything else.']
  }
};

function greeks() {
  const g = gks();
  for (const [k, info] of Object.entries(GREEKS)) {
    const x = g[k], box = $('g-' + k);
    box.querySelector('b').textContent = x === null ? '–' : num(x, info.d);
    box.querySelector('.what').textContent = info.what(x);
    box.querySelector('.test').textContent = info.test(x);
    box.querySelector('button').setAttribute('aria-pressed', String(s.greek === k));
  }
  const k = s.greek, side = s.call ? BUY : SELL;
  const other = s.days > 10 ? 5 : 90;
  const at = d => S => { const y = gks({ S, days: d })[k]; return y; };
  chart($('sub'), 'S', [{ f: at(other), colour: INK, dash: true, width: 2 }, { f: at(s.days), colour: side }],
    (X, Y) => g[k] === null ? '' : `<circle cx="${X(s.S)}" cy="${Y(g[k])}" r="7" fill="${side}" stroke="#fff" stroke-width="2"/>`);
  legend($('leg2'), [[`${days(s.days)} left (now)`, side], [`${days(other)} left, to compare`, INK, true]]);
  $('gh').textContent = GREEKS[k].chart[0]; $('gs').textContent = GREEKS[k].chart[1];
}

function top() {
  const V = val(), intrinsic = E.payoff(opt()), time = V - intrinsic, side = s.call ? BUY : SELL;
  $('worth').className = 'worth ' + (s.call ? 'buy' : 'sell');
  $('value').textContent = money(V);
  const gap = s.call ? s.S - s.K : s.K - s.S;
  $('shorthand').textContent = Math.abs(s.S - s.K) <= s.K * .01 ? 'At the money' : gap > 0 ? `In the money by ${money(gap)}` : `Out of the money by ${money(-gap)}`;
  const whole = Math.max(V, intrinsic) || 1;
  $('bi').style.width = 100 * Math.min(intrinsic, V) / whole + '%';
  $('bt').style.width = 100 * Math.max(time, 0) / whole + '%';
  $('parts').textContent = time >= -0.005
    ? `${money(intrinsic)} intrinsic value (solid) + ${money(Math.max(time, 0))} time value (striped).`
    : `${money(intrinsic)} intrinsic value, but it's worth ${money(-time)} less than that: you can't sell the share until expiry, and the money would earn interest if you had it now.`;
  const be = s.call ? s.K + V : s.K - V;
  $('even').textContent = V < 0.005 ? 'The model says this option is as good as worthless.'
    : `Buy it at this price and you break even at expiry if the share is at ${money(be)}. The model puts the chance it ends with any value at ${(100 * E.chance(opt())).toFixed(0)}% (in its own pricing world, not a forecast, and not the chance of profit).`;
  $('deal').textContent = `The right to ${s.call ? 'buy' : 'sell'} one share for $${s.K} in ${days(s.days)}.`;
}

function draw() {
  for (const id of IDS) { $(id).value = s[id]; }
  $('oS').textContent = money(s.S); $('oK').textContent = money(s.K, 0); $('odays').textContent = s.days;
  $('ov').textContent = s.v + '%'; $('or').textContent = s.r + '%';
  document.querySelectorAll('.kind button').forEach(b => b.setAttribute('aria-pressed', String((b.value === 'call') === s.call)));
  document.querySelectorAll('#axis button').forEach(b => b.setAttribute('aria-pressed', String(b.value === s.axis)));
  $('pin').textContent = s.pin ? 'Remove the pinned curve' : 'Pin this curve to compare';
  top(); mainChart(); greeks();
}

/* Guess-first questions. Every number in an answer is worked out from the formulas. */
const base = { call: true, S: 100, K: 100, days: 60, v: 30, r: 0, pin: null };
const at = x => ({ ...base, ...x });
const P = x => val(at(x));
const TRY = [
  { q: 'An at-the-money call has 60 days left and no interest is earned. With only 30 days left, it is worth roughly…',
    a: ['Half as much', 'About 70% as much', 'The same'], right: 1,
    set: at({ days: 30, axis: 'days' }),
    why: () => `${money(P({}))} at 60 days, ${money(P({ days: 30 }))} at 30: that's ${(100 * P({ days: 30 }) / P({})).toFixed(0)}%. Random moves pile up with the square root of time, and the square root of a half is 0.71. So decay speeds up as expiry nears.` },
  { q: 'Volatility doubles from 30% to 60%. The at-the-money call is worth about…',
    a: ['The same', 'Twice as much', 'Four times as much'], right: 1,
    set: at({ v: 60, pin: at({}), axis: 'S' }),
    why: () => `${money(P({}))} becomes ${money(P({ v: 60 }))}. At the money, value is close to proportional to volatility. That is why options traders talk in volatility rather than dollars.` },
  { q: 'The share is $80, the strike is $100 and 5 days are left. The share rises $1. The call gains about…',
    a: ['$1', '50 cents', 'Almost nothing'], right: 2,
    set: at({ S: 80, days: 5, greek: 'delta' }),
    why: () => `Delta is ${num(gks(at({ S: 80, days: 5 })).delta, 5) === '0.00000' ? 'less than 0.00001' : num(gks(at({ S: 80, days: 5 })).delta, 5)}. The share needs to climb 25% in 5 days for this to matter, so the option hardly notices $1.` },
  { q: 'Which has the bigger gamma at the money: 60 days left, or 2 days left?',
    a: ['60 days', '2 days', 'They are equal'], right: 1,
    set: at({ days: 2, greek: 'gamma' }),
    why: () => `${num(gks(at({ days: 2 })).gamma, 3)} against ${num(gks(at({})).gamma, 3)}. Close to expiry a small move flips the option between worthless and useful, so delta swings violently.` },
  { q: 'With no interest, the share at $100 and the strike at $110, the call minus the put (same strike and date) is worth…',
    a: ['−$10 at any volatility', '$0', 'It depends on volatility'], right: 0,
    set: at({ K: 110, pin: null }),
    why: () => `Call ${money(P({ K: 110 }))} minus put ${money(P({ K: 110, call: false }))} is ${money(P({ K: 110 }) - P({ K: 110, call: false }))}. Buying the call and selling the put means you will buy at $110 whatever happens. This is put-call parity: call − put = share − strike (the strike discounted if cash earns interest).` },
  { q: 'A straddle is a call plus a put, both at the money. Its price tells you roughly…',
    a: ['Which way the share will go', 'The size of move the market expects, either way', 'The chance the company beats forecasts'], right: 1,
    set: at({ days: 30, pin: null, axis: 'v' }),
    why: () => { const c = P({ days: 30 }), p = P({ days: 30, call: false }); return `Here call ${money(c)} + put ${money(p)} = ${money(c + p)}, or ${((c + p) / 100 * 100).toFixed(1)}% of the share price. A shortcut for it is 0.8 × share × volatility × √(years) = ${money(Math.sqrt(2 / Math.PI) * 100 * .3 * Math.sqrt(30 / 365))}. It says how big, not which way.`; } }
];

function build() {
  $('greeks').innerHTML = Object.entries(GREEKS).map(([k, i]) => `<article class="greek" id="g-${k}"><h3>${i.name}<b></b></h3><p class="what"></p><p class="test"></p><button type="button">Chart it below</button></article>`).join('');
  for (const k of Object.keys(GREEKS)) $('g-' + k).querySelector('button').onclick = () => { s.greek = k; draw(); $('gh').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  TRY.forEach((t, i) => {
    const el = document.createElement('article');
    el.innerHTML = `<h3></h3><div class="guess"></div><p class="answer" role="status"></p><button type="button" class="show" hidden>See it on the chart</button>`;
    el.querySelector('h3').textContent = t.q;
    const show = el.querySelector('.show');
    t.a.forEach((a, j) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = a;
      b.onclick = () => {
        el.querySelectorAll('.guess button').forEach((x, n) => { x.disabled = true; if (n === t.right) x.className = 'right'; });
        if (j !== t.right) b.className = 'wrong';
        el.querySelector('.answer').textContent = (j === t.right ? 'Right. ' : 'Not quite. ') + t.why();
        s = { ...s, ...t.set }; show.hidden = false; draw();
      };
      el.querySelector('.guess').append(b);
    });
    show.onclick = () => { s = { ...s, ...t.set }; draw(); $(t.set.greek ? 'gh' : 'ph').scrollIntoView({ behavior: 'smooth' }); };
    $('try').append(el);
  });
  for (const id of IDS) $(id).oninput = e => { s[id] = Number(e.target.value); draw(); };
  document.querySelectorAll('.kind button').forEach(b => b.onclick = () => { s.call = b.value === 'call'; s.pin = null; draw(); });
  document.querySelectorAll('#axis button').forEach(b => b.onclick = () => { s.axis = b.value; draw(); });
  $('pin').onclick = () => { s.pin = s.pin ? null : { call: s.call, S: s.S, K: s.K, days: s.days, v: s.v, r: s.r }; draw(); };
  drag($('curve')); drag($('sub'));
  addEventListener('resize', draw);
}

function start(saved) { s = { ...START, ...(saved || {}) }; build(); draw(); document.fonts?.ready.then(draw); }
start();
})();
