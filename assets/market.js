// The market box on the home page. The figures are worked out each weekday by .github/market_box.py and kept on the market-data branch.
// The box stays hidden unless the figures arrive and are recent, so an old number is never shown as the market now.
const box = document.querySelector('#market'), q = s => box.querySelector(s);
const DAY = 864e5, age = iso => (Date.now() - Date.parse(iso + 'T00:00:00Z')) / DAY;
const when = (iso, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' }).format(Date.parse(iso + 'T00:00:00Z'));
const signed = (v, unit) => (v < 0 ? '−' : v > 0 ? '+' : '') + Math.abs(v).toFixed(2) + unit;
const points = ' points';

function tile(id, value, change, unit, note = '') {
  const t = q(`[data-tile="${id}"]`), c = t.querySelector('span:last-child');
  t.querySelector('b').textContent = value;
  c.textContent = (change === 0 ? 'No change' : signed(change, unit) + ' on the day') + note;
}

function show(d) {
  if (!(age(d.day) < 7)) return; // over six days old, or no date: stay hidden
  q('h2').textContent = `Markets on ${when(d.day)}`;
  tile('usd', '$' + d.pound_usd.value.toFixed(4), d.pound_usd.change, '%');
  tile('eur', '€' + d.pound_eur.value.toFixed(4), d.pound_eur.change, '%');
  const other = d.us10y.day === d.day ? '' : `, ${when(d.us10y.day, { day: 'numeric', month: 'long' })}`;
  tile('us10y', d.us10y.value.toFixed(2) + '%', d.us10y.change, points, other);
  const mover = q('[data-tile="mover"]');
  mover.querySelector('b').textContent = signed(d.mover.change, '%');
  mover.querySelector('span:last-child').textContent = `${d.mover.name[0].toUpperCase() + d.mover.name.slice(1)} against the dollar`;

  // Three-month trends. The sentences are fixed and general; only the direction and the numbers change. None gives a cause.
  const t = d.trends, side = (v, flat) => Math.abs(v) < flat ? 'flat' : v > 0 ? 'up' : 'down', put = (id, head, why) => { const e = q(`[data-trend="${id}"]`); e.querySelector('h4').textContent = head; e.querySelector('p').textContent = why; };
  const pound = side(t.pound, 1), much = Math.abs(t.pound).toFixed(1) + '%';
  put('pound', { up: `The pound is up ${much} against the dollar`, down: `The pound is down ${much} against the dollar`, flat: 'The pound has barely moved against the dollar' }[pound],
    { up: 'A stronger pound makes imports and trips to America cheaper, and makes British goods dearer for American buyers.', down: 'A weaker pound makes imports and trips to America dearer, and makes British goods cheaper for American buyers.', flat: 'So the exchange rate has done little to change the price of American goods and trips in pounds.' }[pound]);
  const share = t.dollar.up / t.dollar.of, dollar = share >= .6 ? 'up' : share <= .4 ? 'down' : 'flat', fell = t.dollar.of - t.dollar.up;
  put('dollar', { up: `The dollar has risen against ${t.dollar.up} of ${t.dollar.of} currencies`, down: `The dollar has fallen against ${fell} of ${t.dollar.of} currencies`, flat: `The dollar is mixed: up against ${t.dollar.up} of ${t.dollar.of} currencies` }[dollar],
    'Oil and many other goods are priced in dollars. ' + { up: 'When the dollar rises, they tend to cost more for everyone paying in another currency.', down: 'When the dollar falls, they tend to cost less for everyone paying in another currency.', flat: 'That is why the dollar matters far outside America.' }[dollar]);
  const y = side(t.us10y.change, .1), by = Math.abs(t.us10y.change).toFixed(2) + points, place = t.us10y.place;
  const edge = place === null ? '' : place >= .9 ? ' It is near its highest of the past year.' : place <= .1 ? ' It is near its lowest of the past year.' : '';
  put('us10y', { up: `US borrowing costs are up ${by}`, down: `US borrowing costs are down ${by}`, flat: 'US borrowing costs have barely moved' }[y],
    `The 10-year yield is what investors earn for lending to the US government for ten years.${edge} ` + { up: 'When it rises, mortgages and company loans tend to cost more too.', down: 'When it falls, mortgages and company loans tend to get cheaper too.', flat: 'Mortgages and company loans tend to follow it.' }[y]);

  const w = d.week, bond = w.level !== null, size = v => Math.abs(v).toFixed(2) + (bond ? points : '%');
  if (age(w.to) < 12) {
    const verb = bond ? (w.move < 0 ? 'fell' : 'rose') : w.move < 0 ? 'lost' : 'gained';
    q('.week h3').textContent = `The ${w.name} ${verb} ${size(w.move)}${bond ? ` to ${w.level.toFixed(2)}%` : ' against the dollar'} in a week`;
    q('.week p').textContent = `Most unusual move of the week to ${when(w.to)}. A typical week for it over the past year was ${size(w.typical)}, so this one was ${w.ratio.toFixed(1)} times the usual size. Some markets always jump around more than others, so I compare each of the ${w.compared} with its own past, not with the rest.`;
    const top = Math.max(...w.sizes), bars = q('.year');
    w.sizes.forEach((v, i) => {
      const bar = document.createElement('i');
      bar.style.height = Math.max(v / top * 100, 1) + '%';
      if (i === w.sizes.length - 1) bar.className = w.move < 0 ? 'sell' : 'buy';
      bars.append(bar);
    });
    const beaten = w.sizes.slice(0, -1).filter(v => v >= w.sizes.at(-1)).length;
    bars.setAttribute('aria-label', `Size of its move in each of the last ${w.sizes.length} weeks. ${beaten ? `${beaten} earlier weeks were as big or bigger` : 'The latest is the biggest'}.`);
    q('.week').hidden = false;
  }
  box.hidden = false;
}

fetch(box.dataset.from, { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(show).catch(() => { box.hidden = true; });
