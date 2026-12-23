// The one-minute market-making game on the home page.
// Three dice are hidden. Six traders come one at a time, and two of them have seen the dice.
const $ = (id) => document.getElementById(id);
const signed = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0');
let game;

// Everything random is drawn up front, so the robot can face exactly the same six traders.
function deal() {
  const die = () => 1 + Math.floor(Math.random() * 6);
  const seen = [true, true, false, false, false, false];
  for (let i = 5; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [seen[i], seen[j]] = [seen[j], seen[i]];
  }
  const dice = [die(), die(), die()];
  return {
    bid: 9, ask: 12, trades: [], dice, sum: dice[0] + dice[1] + dice[2],
    crowd: seen.map((s) => ({ seen: s, wants: Math.random() < 0.5 ? 1 : -1, luck: Math.random() })),
  };
}

// +1: the trader buys from you. -1: the trader sells to you. 0: walks away.
// Those who saw the dice trade only when it pays. The rest trade less the further you are from 10.5.
function decide(trader, bid, ask, sum) {
  if (trader.seen) return sum > ask ? 1 : sum < bid ? -1 : 0;
  const distance = Math.max(0, trader.wants === 1 ? ask - 10.5 : 10.5 - bid);
  return trader.luck < Math.exp(-0.35 * distance) ? trader.wants : 0;
}

const profit = (t, sum) => (t.side === 1 ? t.price - sum : t.side === -1 ? sum - t.price : 0);

// The robot opens 9 at 12 and moves both prices one point towards every trade.
function robot() {
  let bid = 9, ask = 12, result = 0;
  for (const trader of game.crowd) {
    const side = decide(trader, bid, ask, game.sum);
    result += profit({ side, price: side === 1 ? ask : bid }, game.sum);
    bid += side;
    ask += side;
  }
  return result;
}

function next() {
  if (game.trades.length === 6) game = deal();
  else {
    const side = decide(game.crowd[game.trades.length], game.bid, game.ask, game.sum);
    game.trades.push({ side, price: side === 1 ? game.ask : game.bid });
  }
  draw();
}

// The two prices must stay 1 to 4 apart, inside the possible totals of 3 to 18.
const allowed = (bid, ask) => game.trades.length < 6 && bid >= 3 && ask <= 18 && ask - bid >= 1 && ask - bid <= 4;

function message(seenTotal) {
  const { trades, dice, sum } = game, last = trades[trades.length - 1];
  if (!last) return 'The average total of three dice is 10.5. Quote too tight and you get picked off; too wide and nobody trades.';
  if (trades.length === 6) {
    return `The dice were ${dice[0]}, ${dice[1]} and ${dice[2]}: a total of ${sum}. ` + (seenTotal < 0
      ? 'What you lost to the two who knew is called adverse selection. It is also what beat the real strategies below.'
      : 'The two who knew the answer couldn’t hurt you this time.');
  }
  if (last.side === 1) return `Trader ${trades.length} bought from you at ${last.price}. Did they know the total is higher? Move your prices if you think so.`;
  if (last.side === -1) return `Trader ${trades.length} sold to you at ${last.price}. Did they know the total is lower? Move your prices if you think so.`;
  return `Trader ${trades.length} walked away. Keep your prices or move them.`;
}

function draw() {
  const { bid, ask, trades, crowd, sum } = game, done = trades.length === 6;
  const add = (keep) => trades.reduce((total, t, i) => total + (keep(crowd[i]) ? profit(t, sum) : 0), 0);
  const seenTotal = add((c) => c.seen);
  $('bid').textContent = bid;
  $('ask').textContent = ask;
  $('bid-down').disabled = !allowed(bid - 1, ask);
  $('bid-up').disabled = !allowed(bid + 1, ask);
  $('ask-down').disabled = !allowed(bid, ask - 1);
  $('ask-up').disabled = !allowed(bid, ask + 1);
  $('message').textContent = message(seenTotal);
  $('next').textContent = done ? 'Roll again' : trades.length ? 'Next trader' : 'Show the first trader';
  [...$('traders').children].forEach((tile, i) => {
    const t = trades[i], [, what, note] = tile.children;
    tile.className = !t ? '' : t.side === 1 ? 'bought' : t.side === -1 ? 'sold' : 'left';
    what.textContent = !t ? 'Waiting' : t.side === 1 ? `Bought at ${t.price}` : t.side === -1 ? `Sold at ${t.price}` : 'Walked away';
    note.textContent = done ? `${crowd[i].seen ? 'Had seen the dice' : 'Hadn’t seen them'}: ${signed(profit(t, sum))}` : '';
  });
  $('score').hidden = !done;
  if (done) {
    $('total').textContent = signed(add(() => true));
    $('from-blind').textContent = signed(add((c) => !c.seen));
    $('from-seen').textContent = signed(seenTotal);
    $('robot').textContent = signed(robot());
  }
}

$('bid-down').onclick = () => { game.bid--; draw(); };
$('bid-up').onclick = () => { game.bid++; draw(); };
$('ask-down').onclick = () => { game.ask--; draw(); };
$('ask-up').onclick = () => { game.ask++; draw(); };
$('next').onclick = next;
game = deal();
draw();
