{
const $ = id => document.getElementById(id), E = Engine, MINUS = '−';
let seed, cards, picks, open, ended; // picks[i] is 'yes', 'no' or 'skip'; open: the current card is settled and on show

const usd = (x, d = 2) => { const r = Math.abs(x).toFixed(d); return (+r === 0 ? '' : x < 0 ? MINUS : '+') + '$' + r; };
const plain = (x, d = 2) => '$' + Math.abs(x).toFixed(d);
const pct = x => (x < 0 ? MINUS : '+') + Math.abs(100 * x).toFixed(1) + '%';
const name = s => s === 'yes' ? 'Yes' : 'No';
const bets = () => picks.map((s, i) => ({ ...cards[i], side: s })).filter(b => b.side !== 'skip');
const made = b => E.profit(b.price, b.side, b.yes);
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);

function start(s, old = [], done = false) {
  seed = s; cards = E.deal(seed, QUESTIONS); picks = old; ended = done; open = false; paint();
}
const at = () => Math.min(picks.length - (open ? 1 : 0), E.ROUNDS - 1);

function paint() {
  const i = at(), c = cards[i], pick = open || ended ? picks[i] : null, bs = bets(), total = sum(bs, made);
  $('where').textContent = `Question ${i + 1} of ${E.ROUNDS}. ${QUESTIONS[c.q][0]}, made up.`;
  $('cash').textContent = bs.length ? `${total >= 0 ? 'Up' : 'Down'} ${plain(total)}` : 'No bets yet';
  $('q').textContent = QUESTIONS[c.q][1];
  $('rule').textContent = QUESTIONS[c.q][2];
  for (const s of ['yes', 'no']) {
    const b = $(s), p = E.cost(c.price, s), k = s[0];
    $('p' + k).textContent = p + '¢';
    $('t' + k).textContent = `$10 becomes ${plain(E.STAKE * 100 / p)} if ${s === 'yes' ? 'it happens' : 'it doesn\'t'}`;
    b.disabled = open || ended; b.classList.toggle('not', !!pick && pick !== s);
  }
  const last = picks.length === E.ROUNDS, next = $('next');
  if (pick) {
    const r = c.yes ? 'It happened' : 'It didn\'t happen';
    $('say').textContent = pick === 'skip' ? `${r}. You sat this one out.` : `${r}. Your ${name(pick)} ${made({ ...c, side: pick }) > 0 ? 'won ' + plain(made({ ...c, side: pick })) : 'lost $10'}.`;
  } else $('say').textContent = i ? 'Yes, No, or skip it if the price looks right.' : 'Is this price too high, too low or about right? Pick a side, or skip.';
  next.textContent = ended ? 'Results' : !open ? 'Skip' : last ? 'Results' : 'Next';
  next.classList.toggle('quiet', !open && !ended);
  $('strip').innerHTML = cards.map((c, j) => {
    const s = picks[j], w = s && s !== 'skip' && made({ ...c, side: s }) > 0;
    const t = !s ? 'not yet' : s === 'skip' ? 'skipped' : `${name(s)}, ${w ? 'won' : 'lost'}`;
    return `<li class="${s === 'yes' || s === 'no' ? s : ''}${j === i && !ended ? ' now' : ''}" aria-label="${t}">${!s ? '' : s === 'skip' ? '–' : w ? '✓' : '✕'}</li>`;
  }).join('');
  $('end').style.visibility = bs.length >= 5 && !ended && !last ? 'visible' : 'hidden';
  $('result').hidden = $('study').hidden = !ended;
  if (ended) result();
}

function bet(s) {
  if (open || ended) return;
  picks.push(s); open = true; paint(); $('next').focus({ preventScroll: true });
}
function next() {
  if (ended) return show();
  if (!open) return bet('skip');
  if (picks.length === E.ROUNDS) return finish();
  open = false; paint(); $('q').focus({ preventScroll: true });
}
function finish() { ended = true; open = false; paint(); show(); }
function show() { $('result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('rh').focus({ preventScroll: true }); }

function result() {
  const bs = bets(), n = bs.length, real = sum(bs, made), fair = sum(bs, b => E.worth(b.price, b.side));
  if (!n) {
    $('rh').textContent = 'You skipped everything'; $('rs').textContent = 'Not losing is a respectable result, but there\'s nothing to score.';
  } else {
    $('rh').textContent = Math.abs(real) < .005 ? 'You broke even' : `You ${real > 0 ? 'made' : 'lost'} ${plain(real)}`;
    const a = Math.round(100 * E.ahead(bs.map(b => [b.price, b.side])));
    $('rs').textContent = `Some of that is luck. Make the same ${n === 1 ? 'bet' : n + ' bets'} over and over and you'd ${Math.abs(fair) < .005 ? 'break even' : `${fair > 0 ? 'make' : 'lose'} ${plain(fair)}`} on average, finishing ahead in about ${a}% of games.`;
  }
  const played = cards.slice(0, picks.length), every = f => sum(played, c => E.worth(c.price, f(c)));
  const list = [['Your bets', fair, 'you'], ['Yes every time', every(() => 'yes')], ['No every time', every(() => 'no')],
    ['Always the cheaper side', every(c => c.price <= 50 ? 'yes' : 'no')], ['Always the dearer side', every(c => c.price <= 50 ? 'no' : 'yes')]];
  let lo = Math.min(0, ...list.map(x => x[1])), hi = Math.max(0, ...list.map(x => x[1])); const pad = (hi - lo || 1) * .03; lo -= pad; hi += pad;
  const X = v => 100 * (v - lo) / (hi - lo), z = X(0);
  $('money').innerHTML = list.map(([t, v, k]) => `<div class="row ${k || ''}"><span>${t}</span><div class="track"><i class="${v < 0 ? 'sell' : 'buy'}" style="left:${Math.min(z, X(v))}%;width:${Math.abs(X(v) - z)}%"></i><em style="left:${z}%"></em></div><b>${usd(v)}</b></div>`).join('');
  [$('v1').textContent, $('v2').textContent] = explain(bs, fair);
  $('bands').innerHTML = `<div class="row head"><span>Price of "yes"</span><span></span><span>Wins</span></div>` + E.BANDS.map((b, k) => {
    const mine = bs.filter(x => E.bandOf(x.price) === k), y = mine.filter(x => x.side === 'yes').length, no = mine.length - y;
    const you = [y && `<span class="y">${y} Yes</span>`, no && `<span class="n">${no} No</span>`].filter(Boolean).join(', ');
    return `<div class="row"><span>${b.lo} to ${b.hi === 100 ? '$1' : b.hi + '¢'}<small>${you ? 'You: ' + you : ''}</small></span><div class="track"><i class="buy" style="left:0;width:${b.won}%"></i><em style="left:${b.price}%"></em></div><b>${b.won.toFixed(0)}%</b></div>`;
  }).join('');
}

function explain(bs, fair) {
  if (!bs.length) return ['You skipped every question, so you never found out which prices were wrong.', 'Pick one kind of price, such as anything under 20¢, and always bet the same way on it.'];
  const c = b => E.cost(b.price, b.side), long = bs.filter(b => c(b) <= 20), dear = bs.filter(b => c(b) > 50);
  const L = sum(long, b => E.worth(b.price, b.side)), hit = long.filter(b => made(b) > 0).length;
  if (long.length >= 3) return [`You bought ${long.length} long shots at 20¢ or less${hit ? `, and ${hit} came in` : ' and none came in'}. On average those bets lose ${plain(L)} between them. ${hit ? 'A win feels big, but' : 'The payout looks tempting, but'} they come in less often than the price says.`, 'Take the other side of the long shots and see how little it pays.'];
  if (dear.length === bs.length) return ['You always took the dearer side. That\'s the right side in this game, but each win is small and one miss wipes out several.', 'Play again the same way and see how much the result moves. That\'s the luck.'];
  if (fair > 0) return [`You took the dearer side in ${dear.length} of your ${bs.length} bets, so you come out ahead on average.`, 'Look at the bets you made on the cheaper side. Those are the ones that cost you.'];
  return [`You took the cheaper side in ${bs.filter(b => c(b) < 50).length} of your ${bs.length} bets. In this game that side always costs too much.`, 'Try the dearer side when the price is far from 50¢.'];
}

$('yes').onclick = () => bet('yes'); $('no').onclick = () => bet('no'); $('next').onclick = next; $('end').onclick = finish;
const again = s => { start(s); scrollTo({ top: document.querySelector('.ask').offsetTop }); $('q').focus({ preventScroll: true }); };
$('fresh').onclick = () => again(seed + 1);
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || ended) return;
  const k = e.key.toLowerCase(); if (k === 'y') bet('yes'); else if (k === 'n') bet('no');
});

start(1 + Math.floor(Math.random() * 1e6));
}
