{
const P = Poker, { FOLD, CALL, RAISE, RANKS } = P, $ = id => document.getElementById(id);
const pct = x => Math.round(100 * x), signed = (x, d = 1) => (x > 0.5 * 10 ** -d ? '+' : x < -0.5 * 10 ** -d ? '−' : '') + Math.abs(x).toFixed(d);
const commas = n => n.toLocaleString('en-GB'), SUIT = ['♠\uFE0E', '♥\uFE0E'];
const chips = (x, d = 2) => `${x.toFixed(d)} chip${x.toFixed(d) === (1).toFixed(d) ? '' : 's'}`;
const an = r => `a ${RANKS[r]}`;
const face = c => `<span class="card${c % 2 ? ' red' : ''}" role="img" aria-label="${RANKS[c >> 1]}">${'JQK'[c >> 1]}<i>${SUIT[c % 2]}</i></span>`;
const back = '<span class="card back" role="img" aria-label="Face-down card"></span>', gap = '<span class="card gap" role="img" aria-label="No card yet"></span>';
$('deck').innerHTML = [4, 2, 0].map(c => `<div>${face(c)}${face(c + 1)}</div>`).join('') + '<p>The whole deck. Suits don’t matter.</p>';

const spots = {}; for (const n of P.nodes) spots[n.story + '|' + n.hist] = n;
const odds = (s, spot, own, pub, m) => s[P.row(spots[spot], own, pub) + m];

/* ---------- Learning ---------- */
const END = 1e6, STEPS = 72, stops = [...new Set(Array.from({ length: STEPS + 1 }, (_, i) => Math.round(10 ** (i / 12))))];
/* Each is a habit perfect play is known to have here. It is listed once it holds and has held ever since. */
const HABITS = [
  ['It never folds a King before the table card', 'Only a pair can beat a King.', s => odds(s, '|r', 2, null, FOLD) < .02],
  ['A pair is worth betting', 'When you check to it, it bets any pair at least nine times in ten.', s => [0, 1, 2].every(r => odds(s, 'rc|c', r, r, RAISE) > .9)],
  ['Jacks usually aren’t worth a call', 'If you bet before the table card, it folds a Jack at least seven times in ten.', s => odds(s, '|r', 0, null, FOLD) > .7],
  ['It bluffs a Jack', 'You check first. It bets with the worst card, at least one time in five.', s => odds(s, '|c', 0, null, RAISE) > .2, 1],
  ['It keeps a bluff going', 'It bet a Jack, you called, and the table card was no help. It bets again, at least eight times in ten.', s => [1, 2].every(r => odds(s, 'rc|', 0, r, RAISE) > .8), 1],
  ['It sets a trap', 'With a King and first to speak, it sometimes just checks, so that a check doesn’t mean weakness.', s => { const x = odds(s, '|', 2, null, CALL); return x > .15 && x < .4; }],
  ['It doesn’t believe every bet', 'Holding a Queen when the table card is a King, it still calls some bets, in case you’re bluffing.', s => { const x = odds(s, 'rc|r', 1, 2, CALL); return x > .2 && x < .45; }],
];
let seed = 1, learner, snaps, view, running = false, clock = 0, last = 0, tablePub = 2;
function snap() {
  const s = learner.strategy();
  snaps.push({ n: learner.deals, s, beat: 100 * P.beatable(s), bluff: odds(s, '|c', 0, null, RAISE), ok: HABITS.map(h => h[2](s)) });
}
function reset(newSeed) { seed = newSeed; learner = new P.Learner(seed); snaps = []; snap(); view = 0; clock = 0; running = false; showLearning(); }
function frame(t) {
  if (!running) return;
  clock += Math.min(100, t - last); last = t;
  const goal = Math.min(END, 10 ** (clock / 4000)), until = performance.now() + 14;   // the pace speeds up as it goes
  while (learner.deals < goal && performance.now() < until) {
    const stop = stops[snaps.length - 1];
    learner.play(Math.min(stop - learner.deals, 500));
    if (learner.deals === stop) { const live = view === snaps.length - 1; snap(); if (live) view = snaps.length - 1; showLearning(); }
    if (learner.deals >= END) { running = false; showLearning(); return; }
  }
  if (view === snaps.length - 1) $('count').textContent = commas(learner.deals);
  requestAnimationFrame(frame);
}
$('run').onclick = () => {
  if (learner.deals >= END) { choose('own'); $('play').scrollIntoView(); return; }
  running = !running; if (running) { view = snaps.length - 1; last = performance.now(); requestAnimationFrame(frame); }
  showLearning();
};
$('fresh').onclick = () => { reset(seed + 1); $('run').click(); };
$('scrub').oninput = e => { view = +e.target.value; showLearning(); };

function mix(node, own, pub, s) {
  const at = P.row(node, own, pub), bits = [[FOLD, 'f'], [CALL, 'c'], [RAISE, 'r']].filter(([m]) => node.moves.includes(m));
  const names = node.owed ? ['folds', 'calls', 'raises'] : ['', 'checks', 'bets'];
  const label = `${RANKS[own]}: ` + bits.map(([m]) => `${names[m]} ${pct(s[at + m])}%`).join(', ');
  const bluff = P.hopeless(own, pub) && node.next[RAISE] && s[at + RAISE] >= .03;
  return `<div class="cell"><div class="mix" role="img" aria-label="${label}" title="${label}">${bits.map(([m, c]) => `<i class="${c}" style="width:${100 * s[at + m]}%">${s[at + m] > .2 ? pct(s[at + m]) : ''}</i>`).join('')}</div><small>${bluff ? 'bluff ' + pct(s[at + RAISE]) + '%' : ''}</small></div>`;
}
const top3 = '<span></span><span class="top3">Jack</span><span class="top3">Queen</span><span class="top3">King</span>';
const line = (name, node, pub, s) => `<span>${name}</span>` + [0, 1, 2].map(own => mix(node, own, pub, s)).join('');
function showPlan() {
  const s = snaps[view].s, focus = document.activeElement?.dataset?.pub;
  $('plan').innerHTML = `<h3 style="border:0;padding-top:0">What it does before the table card, holding a…</h3>${top3}` +
    line('Speaks first', spots['|'], null, s) + line('You checked', spots['|c'], null, s) + line('You bet', spots['|r'], null, s) +
    `<h3>…and after it, if the table card is a <span class="pick">${[0, 1, 2].map(r => `<button data-pub="${r}" aria-pressed="${r === tablePub}" aria-label="${RANKS[r]}">${'JQK'[r]}</button>`).join('')}</span></h3>` +
    line('It bet, you called. It speaks first', spots['rc|'], tablePub, s) + line('You bet, it called. You bet again', spots['rc|r'], tablePub, s);
  if (focus) $('plan').querySelector(`[data-pub="${focus}"]`)?.focus();
  showAny();
}
$('plan').onclick = e => { const b = e.target.closest('[data-pub]'); if (b) { tablePub = +b.dataset.pub; showPlan(); } };

const X = n => n <= 0 ? 0 : (Math.log10(n) * .94 + .06 * 6) / 6;       // a little room on the left for "0 hands"
function graph(svg, value, colour, ticks, y, unit) {
  const w = svg.clientWidth || 400, h = svg.clientHeight || 190, L = 40, R = 14, T = 16, B = 24;
  const px = n => L + X(n) * (w - L - R), py = v => T + (1 - y(v)) * (h - T - B), at = snaps[view];
  const path = snaps.map((d, i) => `${i ? 'L' : 'M'}${px(d.n).toFixed(1)} ${py(value(d)).toFixed(1)}`).join('');
  const label = unit(value(at)), right = px(at.n) > w - 110;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = ticks.map(v => `<line x1="${L}" x2="${w - R}" y1="${py(v)}" y2="${py(v)}" stroke="#ddd"/><text x="${L - 7}" y="${py(v) + 4}" text-anchor="end">${v}</text>`).join('') +
    [[0, '0'], [10, '10'], [1000, '1,000'], [1e5, '100,000']].concat(w > 480 ? [[1e6, '1 million']] : []).map(([n, t]) => `<text x="${px(n)}" y="${h - 5}" text-anchor="${n === 1e6 ? 'end' : 'middle'}" ${n === 1e6 ? `dx="${R}"` : ''}>${t}</text>`).join('') +
    `<path d="${path}" fill="none" stroke="${colour}" stroke-width="3" stroke-linejoin="round"/><circle cx="${px(at.n)}" cy="${py(value(at))}" r="6" fill="${colour}"/>` +
    `<text x="${px(at.n) + (right ? -4 : 11)}" y="${py(value(at)) - 10}" text-anchor="${right ? 'end' : 'start'}" style="font-weight:700;font-size:15px;paint-order:stroke;stroke:#fff;stroke-width:5px">${label}</text>`;
}
const small = v => v >= 10 ? Math.round(v) : v.toFixed(1);
function showGraphs() {
  graph($('g1'), d => d.beat, 'var(--buy)', [1, 10, 100], v => (Math.log10(Math.max(v, .6)) - Math.log10(.6)) / (Math.log10(400) - Math.log10(.6)), small);
  graph($('g2'), d => 100 * d.bluff, 'var(--sell)', [0, 50, 100], v => v / 100, v => Math.round(v) + '%');
}
function showLearning() {
  const at = snaps[view], done = learner.deals >= END, live = view === snaps.length - 1;
  $('count').textContent = commas(live ? learner.deals : at.n); $('beat').textContent = small(at.beat);
  $('run').textContent = done ? 'Play the bot you trained' : running ? 'Pause' : learner.deals ? 'Carry on' : 'Start learning';
  $('fresh').hidden = !learner.deals;
  $('scrub').max = snaps.length - 1; $('scrub').value = view; $('scrub').disabled = snaps.length < 2;
  $('scrubText').textContent = live ? 'Drag to look back at any moment' : `Looking back at ${commas(at.n)} hands`;
  showGraphs(); showPlan();
  const known = HABITS.map((h, i) => { let j = view; if (!snaps[j].ok[i]) return null; while (j && snaps[j - 1].ok[i]) j--; return [h, snaps[j].n]; }).filter(Boolean).sort((a, b) => a[1] - b[1]);
  const left = HABITS.length - known.length;
  $('found').innerHTML = known.map(([h, n]) => `<li><b>${h[0]}</b>${h[1]} <em>${n ? `After ${commas(n)} hand${n > 1 ? 's' : ''}` : 'From the start, by chance'}.</em></li>`).join('') +
    (left ? `<li class="wait">${learner.deals ? `${left} more habit${left > 1 ? 's' : ''} of perfect play still to find.` : 'Nothing yet. It picks every move at random.'}</li>` : '');
  showWho();
}

const STORY = { cc: 'both checked', rc: 'the first player bet, the second called', crc: 'check, bet, call', rrc: 'bet, raise, call', crrc: 'check, bet, raise, call' };
const HIST = { '': 'speaks first', c: 'was checked to', r: 'faces a bet', cr: 'checked, now faces a bet', rr: 'bet, now faces a raise', crr: 'bet after a check, now faces a raise' };
$('spot').innerHTML = `<optgroup label="Before the table card">${Object.keys(HIST).map(h => `<option value="|${h}">The bot ${HIST[h]}</option>`).join('')}</optgroup>` +
  Object.keys(STORY).map(k => `<optgroup label="After it. Round one: ${STORY[k]}">${Object.keys(HIST).map(h => `<option value="${k}|${h}">The bot ${HIST[h]} (${STORY[k]})</option>`).join('')}</optgroup>`).join('');
$('spot').onchange = () => showAny();
$('spot').value = 'rrc|r';
function showAny() {
  const node = spots[$('spot').value], s = snaps[view].s;
  $('any').innerHTML = top3 + (node.round ? [0, 1, 2].map(p => line(`Table card ${RANKS[p]}`, node, p, s)).join('') : line('Its card', node, null, s));
}

/* ---------- Playing ---------- */
const FOES = [['0', 'Beginner', '100 hands'], ['1', 'Learner', '1,000 hands'], ['2', 'Good', '10,000 hands'], ['3', 'Near perfect', '100 million hands'], ['own', 'The one you trained', '']];
const KINDS = ['Folded when it was worth staying in', 'Paid to stay in when folding was better', 'Checked or called when a bet or raise was better', 'Bet or raised when holding back was better'];
const blank = () => ({ hands: 0, won: 0, base: 0, cost: 0, kinds: [0, 0, 0, 0] });
const STORE = 'poker-bot-v1';
let foe = '3', bot, base, scores = {}, hand = null, seatNext = 0, timer = 0;
try { scores = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { scores = {}; }
const save = () => { try { const { own, ...keep } = scores; localStorage.setItem(STORE, JSON.stringify(keep)); } catch {} };   // your own bot isn't kept, so nor is its score
const score = () => scores[foe] ??= blank();

function choose(id) {
  foe = id;
  if (id === 'own') { bot = snaps[view].s; bot.n = snaps[view].n; scores.own = blank(); } else bot = Bots.bots[+id].s;
  base = [P.worth(0, bot), P.worth(1, bot)];
  clearTimeout(timer); showWho(); newHand(); showScore();
}
function showWho() {
  $('who').innerHTML = FOES.map(([id, name, n]) => `<button data-foe="${id}" aria-pressed="${id === foe}" ${id === 'own' && learner.deals === 0 && foe !== 'own' ? 'disabled' : ''}>${name}<br><span style="font-weight:500;font-size:14px">${id !== 'own' ? n : foe === 'own' ? commas(bot.n) + ' hands' : learner.deals ? commas(snaps[view].n) + ' hands' : 'Train it above first'}</span></button>`).join('');
}
$('who').onclick = e => { const b = e.target.closest('[data-foe]'); if (b) choose(b.dataset.foe); };

const did = (node, m) => m === FOLD ? 'folded' : m === CALL ? (node.owed ? 'called' : 'checked') : node.owed ? 'raised' : 'bet';
const word = (node, m) => m === FOLD ? 'Fold' : m === CALL ? (node.owed ? 'Call' : 'Check') : node.owed ? 'Raise' : 'Bet';
const pays = (node, m) => m === FOLD ? 0 : m === CALL ? node.owed : node.owed + P.BET[node.round];
function newHand() {
  hand = { cards: P.deal(Math.random), seat: seatNext, node: P.tree, path: [], mine: [], its: [], say: '', over: null, shown: false };
  seatNext = 1 - seatNext;
  hand.say = hand.seat ? 'The bot speaks first.' : 'You speak first.';
  step();
}
const rank = i => hand.cards[i] >> 1, table = () => hand.shown ? rank(2) : null;
function step() {
  const h = hand, n = h.node;
  if (n.kind === 'act' && n.seat !== h.seat) {
    showTable();
    timer = setTimeout(() => {
      const at = P.row(n, rank(n.seat), table()); let x = Math.random(), m = n.moves.filter(k => bot[at + k] > 0).at(-1);
      for (const k of n.moves) if ((x -= bot[at + k]) < 0) { m = k; break; }
      h.its.push({ node: n, m, pub: table(), p: bot[at + m] }); move(m);
    }, 750);
  } else showTable();
}
function move(m) {
  const h = hand, n = h.node, me = n.seat === h.seat, put = pays(n, m);
  h.say = `${me ? 'You' : 'It'} ${did(n, m)}${put ? ' ' + (m === RAISE && n.owed ? 'by ' + P.BET[n.round] : put) : ''}.`;
  h.path.push(m); h.node = n.next[m];
  if (h.node.kind === 'card') {
    showTable();
    timer = setTimeout(() => { h.shown = true; h.node = h.node.next; h.say += ` The table card is ${an(rank(2))}.`; step(); }, 700);
  } else if (h.node.kind === 'act') step();
  else finish();
}
function mine(m) {
  const h = hand, n = h.node;
  if (n.kind !== 'act' || n.seat !== h.seat || !n.moves.includes(m)) return;
  const j = P.judge(h.path, h.seat, rank(h.seat), table(), bot);
  h.mine.push({ m, pub: table(), own: rank(h.seat), cost: Math.max(0, j.best - j.worthOf[m]), ...j });
  move(m);
}
function finish() {
  const h = hand, n = h.node, me = h.seat, r = [rank(0), rank(1)], win = n.kind === 'fold' ? (n.winner === me ? 1 : -1) : P.compare(r[me], r[1 - me], rank(2));
  h.over = n.amount * win; h.folded = n.kind === 'fold';
  const s = score(); s.hands++; s.won += h.over; s.base += base[me];
  for (const d of h.mine) {
    s.cost += d.cost;
    const b = d.node.moves.reduce((a, k) => d.worthOf[k] > d.worthOf[a] ? k : a, d.node.moves[0]);
    if (d.cost >= .02) s.kinds[d.m === FOLD ? 0 : b === FOLD ? 1 : d.m === CALL ? 2 : 3] += d.cost;
  }
  save();
  h.say += h.folded ? '' : ` It shows ${an(r[1 - me])}.`;
  h.say += win > 0 ? ` You win ${chips(n.amount, 0)}.` : win < 0 ? ` You lose ${chips(n.amount, 0)}.` : ' Same card, so you split the pot.';
  showTable(); showScore();
}
function showTable() {
  const h = hand, n = h.node, put = n.put, me = h.seat, mineNow = n.kind === 'act' && n.seat === me;
  $('seats').innerHTML = `<div><b>You</b>${face(h.cards[me])}<span>${chips(put[me], 0)} in</span></div>` +
    `<div><b>Table</b>${h.shown ? face(h.cards[2]) : gap}<span>Pot ${put[0] + put[1]}</span></div>` +
    `<div><b>Bot</b>${h.over === null ? back : face(h.cards[1 - me])}<span>${chips(put[1 - me], 0)} in</span></div>`;
  $('say').textContent = h.say + (mineNow ? ' Your turn.' : '');
  const had = $('moves').contains(document.activeElement);
  $('moves').innerHTML = h.over !== null ? '<button class="next" id="next">Next hand</button>' :
    [FOLD, CALL, RAISE].map(m => { const on = mineNow && n.moves.includes(m); return `<button data-m="${m}" ${on ? '' : 'disabled'}>${mineNow ? word(n, m) : ['Fold', 'Check', 'Bet'][m]}<small>${on && pays(n, m) ? 'put in ' + pays(n, m) : on && m === FOLD ? 'lose ' + put[me] : on ? 'free' : '&nbsp;'}</small></button>`; }).join('');
  if (had) ($('next') || $('moves').querySelector('[data-m="1"]:not(:disabled)'))?.focus();
  showReview();
}
$('moves').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'next') newHand(); else mine(+b.dataset.m); };
$('live').onchange = showReview;

function verdict(d) {
  const best = d.node.moves.filter(k => d.best - d.worthOf[k] < .02);
  if (d.cost < .02) return best.length > 1 ? 'Fine: at least two moves were equally good.' : 'The best move.';
  const names = best.map(k => word(d.node, k).toLowerCase()).join(' or ');
  return `<strong class="bad">Cost you ${chips(d.cost)} on average.</strong> Better: ${names}.`;
}
function why(d) {
  const could = d.holds.map((p, b) => [p, b]).filter(([p]) => p > .005).sort((a, b) => b[0] - a[0]).map(([p, b]) => `${RANKS[b]} ${pct(p)}%`).join(', ');
  let t = `At that point the bot could hold: ${could}.`;
  if (d.node.round && d.node.owed) {
    const good = d.holds.reduce((v, p, b) => v + p * (P.compare(d.own, b, d.pub) + 1) / 2, 0), c = d.node.owed, pot = d.node.put[0] + d.node.put[1];
    t += ` Calling ${c} to win ${pot} pays if you win more than ${pct(c / (c + pot))}% of the time. You would win ${pct(good)}%.`;
  }
  return t;
}
function showReview() {
  const h = hand, open = h.over === null, list = open && !$('live').checked ? [] : h.mine;
  if (!list.length && open) {
    $('review').innerHTML = `<h3>What each choice was worth</h3><p style="padding-top:8px">${$('live').checked ? 'Make a move and its cost shows here.' : 'This fills in when the hand is over: what the bot could have held at each of your turns, and how every move would have gone on average.'}</p><p style="padding-top:8px">Keyboard: F to fold, C to check or call, B to bet or raise, N for the next hand.</p>`;
    return;
  }
  const total = h.mine.reduce((v, d) => v + d.cost, 0);
  const head = open ? 'So far' : !h.mine.length ? 'The bot folded before you had a choice' : total < .02 ? 'Played perfectly' : total < .15 ? 'Nearly perfect' : `You gave away ${chips(total)}`;
  const sub = open || !h.mine.length ? '' : total < .15 ? (h.over < 0 ? 'You lost the hand, but that was the cards.' : '') : h.over > 0 ? 'You won the hand anyway. Over many hands that move still loses money.' : '';
  $('review').innerHTML = `<h3>${head}</h3>${sub ? `<p>${sub}</p>` : ''}` + list.map(d => {
    const most = Math.max(1, ...d.node.moves.map(k => d.best - d.worthOf[k]));
    return `<section><h4>You ${did(d.node, d.m)} with ${an(d.own)}${d.pub === null ? '' : `, table card ${RANKS[d.pub]}`}</h4><p>${verdict(d)}</p><div class="try3">` +
      d.node.moves.map(k => { const g = d.best - d.worthOf[k]; return `<span>${word(d.node, k)}</span><i class="${g < .02 ? 'best' : ''}" style="width:${g < .02 ? 0 : 100 * g / most}%"></i><span>${g < .02 ? 'best' : '−' + chips(g)}</span>`; }).join('') +
      `</div><p class="small">${why(d)}</p></section>`;
  }).join('') + (open ? '' : h.its.length ? `<section><h4>What the bot did, holding ${an(rank(1 - h.seat))}</h4>` + h.its.map(d => {
    const own = rank(1 - h.seat), bluff = d.m === RAISE && P.hopeless(own, d.pub), trap = d.m === CALL && own === d.pub && d.node.next[RAISE];
    return `<p>It ${did(d.node, d.m)}${bluff ? ', <strong class="bad">a bluff</strong>' : trap ? ', <strong>hiding a pair</strong>' : ''}. In that spot it does so ${d.p > .995 ? 'every time' : d.p < .01 ? 'less than 1% of the time' : pct(d.p) + '% of the time'}.</p>`;
  }).join('') + '</section>' : '');
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
  const box = $('play').getBoundingClientRect(); if (box.bottom < 100 || box.top > innerHeight - 100) return;
  const m = { f: FOLD, c: CALL, b: RAISE, r: RAISE }[e.key.toLowerCase()];
  if (m !== undefined) mine(m); else if (e.key.toLowerCase() === 'n' && hand.over !== null) newHand();
});

/* ---------- Score ---------- */
const STYLES = [
  ['Picks moves at random', P.uniform()],
  ['Never bets, never folds', P.fill(() => [0, 1, 0])],
  ['Always bets', P.fill(n => n.next[RAISE] ? [0, 0, 1] : [0, 1, 0])],
  ['Plays only good cards, never bluffs', P.fill((n, own, pub) => {                 // bets a King, then a pair; calls with middling hands; folds the rest
    const strong = pub === null ? own === 2 : own === pub, middling = pub === null ? own === 1 : own === 2 || own === 1 && pub === 0;
    return strong ? (n.next[RAISE] ? [0, 0, 1] : [0, 1, 0]) : n.owed && !(middling && !(n.round && n.hist.endsWith('rr'))) ? [1, 0, 0] : [0, 1, 0];
  })],
];
function showScore() {
  const s = score(), luck = s.won - s.base + s.cost, mean = (base[0] + base[1]) / 2;
  $('totals').innerHTML = [
    [signed(s.won, 0) || '0', `chips: your result after ${commas(s.hands)} hand${s.hands === 1 ? '' : 's'}`],
    [signed(s.base) || '0.0', foe === '3' ? 'what perfect play would average. This bot leaves almost nothing to win' : 'what the best possible play would average against this bot'],
    [signed(-s.cost) || '0.0', 'given away by your mistakes'],
    [signed(luck) || '0.0', 'luck: the rest'],
  ].map(([n, t]) => `<div><b>${n}</b>${t}</div>`).join('');
  const most = Math.max(...s.kinds, .01);
  $('leaks').innerHTML = s.cost < .02 ? `<p>${s.hands ? 'No mistakes yet.' : 'Play a few hands and your most expensive habits show up here.'}</p>` :
    s.kinds.map((v, i) => [v, KINDS[i]]).sort((a, b) => b[0] - a[0]).map(([v, k]) => `<div class="row you"><span style="font-weight:500">${k}</span><div class="track"><i style="left:0;width:${100 * v / most}%"></i></div><b>${v.toFixed(1)}</b></div>`).join('');
  const rows = STYLES.map(([name, st]) => [name, 100 * (mean - P.versus(st, bot))]), enough = s.hands >= 10;
  if (enough) rows.push([`You, so far`, 100 * s.cost / s.hands, 1]);
  rows.sort((a, b) => b[1] - a[1]); const top = rows[0][1];
  $('styles').innerHTML = rows.map(([name, v, you]) => `<div class="row${you ? ' you' : ''}"><span>${name}</span><div class="track"><i style="width:${100 * v / top}%"></i></div><b>${v >= 10 ? Math.round(v) : v.toFixed(1)}</b></div>`).join('');
  $('stylesNote').textContent = enough ? 'Your figure settles down as you play more hands.' : `You join this chart after 10 hands.`;
}
$('clear').onclick = () => { scores[foe] = blank(); save(); showScore(); };

const loses = s => (-100 * P.versus(s, Bots.bots[3].s)).toFixed(1);
const bars = [['Grew up where nobody bluffs', Bots.trusting, 'sell'], ['Never bluffs, but expects it from you', Bots.honest, 'sell'], ['The near-perfect bot, free to bluff', Bots.bots[3], 'buy']];
$('why').insertAdjacentHTML('beforeend', bars.map(([t, b, c]) => `<div class="bar"><div><span>${t}</span><b>${small(100 * b.beatable)}</b></div><i class="${c}" style="width:${100 * b.beatable / Bots.trusting.beatable}%"></i></div>`).join('') +
  `<p class="note">A perfect opponent hunts for your weak spots. The near-perfect bot doesn’t: against it these two lose only ${loses(Bots.trusting.s)} and ${loses(Bots.honest.s)} chips per 100 hands.</p>`);

reset(1); choose('3');
const watch = new ResizeObserver(showGraphs); watch.observe($('g1'));
}
