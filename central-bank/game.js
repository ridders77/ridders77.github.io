/* The screen. A game is only { start, seed, acts, choices, seen }: everything shown is worked out by replaying it through engine.js. */
{
  const $ = id => document.getElementById(id), E = Eco, KEY = 'central-bank-v1';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* the game works without saving */ } } };
  let g = null, world, path = [], news = null, move = 0, say = 0, buy = false, over = null, best = store.get().best || {};

  const now = () => path[path.length - 1];
  const save = () => store.set({ g: g && !over ? g : null, best });
  const danger = p => { let n = 0; for (const s of p.slice(1)) { n = E.danger(s) ? n + 1 : 0; if (n >= 3) return true; } return false; };
  const dangerRun = p => { let n = 0; for (const s of p.slice(1)) n = E.danger(s) ? n + 1 : 0; return n; };
  const sayOpen = s => g.start !== 'quiet' || s.month >= 5;
  const buyOpen = s => s.rate + move <= .5 || s.bonds > .01;

  function begin(start, seed) {
    g = { start, seed: seed || 1 + Math.floor(Math.random() * 1e6), acts: [], choices: {}, seen: {} };
    $('start').hidden = $('end').hidden = true; $('game').hidden = false; load(); scrollTo(0, $('start').hidden ? $('main').offsetTop : 0);
    if (START_CARDS[start].paper) intro(); else meet();
  }
  function load() {               // rebuild the path from the saved decisions
    world = E.deal(g.start, g.seed); over = null; news = null; move = 0; say = 0; buy = false;
    path = [{ ...E.start(world), choices: g.choices }];
    for (const a of g.acts) path.push(E.step(world, { ...now(), choices: g.choices }, a));
    if (g.acts.length) report(g.acts[g.acts.length - 1]);
    buy = now().buying; draw();
  }

  /* papers */
  function paper(title, body, buttons, mast, back) {
    const s = mast ? { month: 0 } : now(); onClose = back || meet;
    $('paper').innerHTML = `<div><div class="mast"><b>${mast ? mast[0] : 'The Calder Courier'}</b><span>${mast ? mast[1] : `${MONTH[s.month % 12]}, year ${1 + Math.floor(Math.min(47, s.month) / 12)}`}</span></div><h2 id="paperTitle">${esc(title)}</h2>${body}<div class="choices"></div></div>`;
    const box = $('paper').querySelector('.choices');
    for (const [label, note, act] of buttons) {
      const b = document.createElement('button');
      if (note) b.innerHTML = `<b>${esc(label)}</b><span>${esc(note)}</span>`; else { b.className = 'solid'; b.style.cssText = 'background:var(--ink);border:0;text-align:center'; b.textContent = label; }
      b.onclick = () => { pending = false; $('paper').close(); act(); }; box.append(b);
    }
    pending = true; if (!$('paper').open) $('paper').showModal();
    $('paper').scrollTop = 0;
  }
  let pending = false, onClose = null;            // Escape can close a dialog without an answer: bring it straight back
  $('paper').addEventListener('cancel', e => e.preventDefault());
  $('paper').addEventListener('close', () => { if (pending) { pending = false; onClose(); } });

  function intro() {
    const [t, b] = START_CARDS[g.start].paper;
    paper(t, `<p>${esc(b)}</p><ul><li><b>Raise the rate</b> and borrowing gets dearer. People spend less, so prices calm down, but some lose their jobs.</li><li><b>Cut the rate</b> and the opposite happens.</li><li><b>Be patient.</b> It takes most of a year to work, so act on where things are heading.</li></ul><p>Aim for inflation of 2% and unemployment around 4.5%. If things get really bad for three months running, you are out.</p>`, [['Take your seat', '', meet]]);
  }
  function meet() {               // anything that has to be dealt with before this month's decision
    const ev = world.events.find(e => e.at === now().month && !g.seen[e.id]);
    if (!ev) { save(); draw(); return; }
    const n = NEWS[ev.id], done = () => { g.seen[ev.id] = 1; meet(); };
    if (n.choices) paper(n.title, `<p>${esc(n.body)}</p><h3>${n.ask}</h3>`, n.choices.map(([id, label, note]) => [label, note, () => { g.choices = { ...g.choices, [ev.id]: id }; path[path.length - 1] = { ...now(), choices: g.choices }; done(); }]));
    else paper(n.title, `<p>${esc(n.body)}</p>`, [['Back to the meeting', '', done]]);
  }

  /* a month */
  function announce() {
    const act = { move, say: sayOpen(now()) ? say : 0, buy: buy && buyOpen(now()) };
    g.acts.push(act); path.push(E.step(world, { ...now(), choices: g.choices }, act));
    move = 0; say = 0; report(act);
    if (danger(path) || now().month >= E.MONTHS) { finish(); return; }
    buy = now().buying; meet();
    if (innerWidth < 900 && scrollY > $('main').offsetTop + 60) scrollTo({ top: $('main').offsetTop, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });   // on a phone, back up to the town and the news
  }
  function skip() {
    const from = now();
    for (let i = 0; i < 3 && !over; i++) {
      announce();
      if ($('paper').open || over || dangerRun(path) || Math.abs(now().prices - from.prices) > .8 || Math.abs(now().jobless - from.jobless) > .8) break;
    }
  }
  function report(act) {
    const s = now(), m = s.month - 1, b = path[Math.max(0, path.length - 4)];
    let title = headline(s, b, s.month + g.seed), note = '', warn = '';
    for (const e of world.events) {
      const age = m - e.at, def = E.SHOCKS[e.id], n = NEWS[e.id], end = Math.ceil((def.hold + def.fade) * e.long);
      if (age === 0 && n.after && g.choices[e.id]) [title, note] = n.after[g.choices[e.id]];
      else if (n.over && age === end) title = n.over;
      else if (n.late && e.long > 1 && age === Math.ceil(def.hold + def.fade)) title = n.late;
    }
    if (s.kept > 0) note = 'You did what you hinted at. People trust you a little more.';
    if (s.kept < 0) note = Math.sign(act.move) ? 'You hinted one way and went the other. Trust in the bank dropped.' : 'You hinted at a move and it never came. Trust in the bank dropped.';
    const off = x => Math.abs(x.prices - 2) > 1;
    if (off(s) && !path.slice(0, -1).some((x, i) => i && off(x)) && !note) note = `Inflation is more than a point from the goal, so you owe the minister a public letter explaining why. Real governors of the Bank of England have to write one too.`;
    const d = dangerRun(path), why = { prices: 'Prices are out of control', jobs: 'Unemployment is above 10%', falling: 'Prices are falling fast' }[E.danger(s)];
    if (d === 1) warn = `${why}. Two more months like this and you will be replaced.`;
    if (d === 2) warn = `${why}. One more month like this and you will be replaced.`;
    news = { title, note, warn, market: marketLine(s, act.move) };
  }

  /* drawing the desk */
  function hint(s) {
    if (g.start !== 'quiet') return s.month === 0 && g.start === 'zero' ? 'The rate can go no lower than zero. Buying bonds pulls down borrowing costs another way.' : '';
    return ['Try the + and \u2212 buttons. The line above them and the dashed lines on the chart show where your staff think things will be in a year. When you are happy, announce.',
      'Not much happened, and that is normal. A rate change takes most of a year to show up. Steer by what staff expect in a year.',
      'Talon the hawk worries about prices. Olive the dove worries about jobs. They are often both a bit right.', '', '',
      'New this month: you can say what comes next. A hint starts working at once, but it is a promise, so follow it within four months.'][s.month] || '';
  }
  function draw() {
    if (!g || $('game').hidden) return;
    const s = now(), m = Math.min(s.month, 47);
    $('when').textContent = `${MONTH[m % 12]}, year ${1 + Math.floor(m / 12)}`; $('count').textContent = `Month ${m + 1} of ${E.MONTHS}`; $('done').style.setProperty('--done', 100 * s.month / E.MONTHS + '%');
    town();
    const box = (label, val, note, bad) => `<div class="${bad ? 'bad' : ''}"><label>${label}</label><b>${val}</b>${note}</div>`;
    $('gauges').innerHTML = box('Inflation', pct(s.prices), 'Goal 2%', Math.abs(s.prices - 2) > 3) + box('Unemployment', pct(s.jobless), 'Healthy 4.5%', s.jobless > 7.5) + box('Trust', Math.round(s.trust * 100), 'Out of 100', s.trust < .3);
    const n = news || { title: g.start === 'fire' ? 'All eyes on the new governor' : g.start === 'zero' ? 'Shops empty as families save' : 'Your first meeting', note: '', market: 'The rate is ' + pct(s.rate, 2) + '. The board is waiting for your decision.' };
    $('news').innerHTML = `<h2>${esc(n.title)}</h2>${n.warn ? `<p class="warn">${esc(n.warn)}</p>` : ''}${n.note ? `<p>${esc(n.note)}</p>` : ''}<p>${esc(n.market)}</p>`;
    const h = hint(s); $('hint').hidden = !h; $('hint').textContent = h;
    const seen = known(), year = E.forecast(seen, s, { move: 0, buy: s.buying }, 12)[12];
    $('advice').innerHTML = [['Talon', Scene.talon, talonSays(E.advise(seen, s, 1, .15), s, year, s.month)], ['Olive', Scene.olive, oliveSays(E.advise(seen, s, .5, 1), s, year, s.month)]]
      .map(([name, pic, line]) => `<div>${pic}<p><small>${name}, ${name === 'Talon' ? 'the hawk' : 'the dove'}</small>${esc(line)}</p></div>`).join('');
    desk();
  }
  const known = () => world;      // forecast() itself drops shocks that have not been announced
  function town() {
    const s = now(), on = {}, m = s.month;
    for (const e of world.events) { const def = E.SHOCKS[e.id], c = def.choices; on[e.id] = c ? m - e.at >= 0 && m - e.at < 4 && e.id === 'votes' : g.seen[e.id] && m >= e.at && E.strength(def, m - e.at, e.long) > .3; }
    const run = world.events.find(e => e.id === 'run'), c = g.choices.run;
    const state = !run || m < run.at ? '' : !c ? 'queue' : c === 'wait' && m > run.at ? 'shut' : m === run.at ? 'queue' : '';
    $('scene').innerHTML = Scene.draw(s, on, state, $('scene').clientWidth < 600);
  }
  function desk() {               // the parts that follow the buttons
    const s = now(), act = { move, say: sayOpen(s) ? say : 0, buy: buy && buyOpen(s) }, f = E.forecast(known(), s, act, 12), y = f[12];
    $('rate').innerHTML = `${pct(s.rate + move, 2)}<small>${move ? (move > 0 ? 'Up ' : 'Down ') + Math.abs(move).toFixed(2) : 'No change'}</small>`;
    $('less').disabled = move <= -1 || s.rate + move <= 0; $('more').disabled = move >= 1 || s.rate + move >= E.MAXRATE;
    $('announce').textContent = move > 0 ? `Raise to ${pct(s.rate + move, 2)}` : move < 0 ? `Cut to ${pct(s.rate + move, 2)}` : `Hold at ${pct(s.rate, 2)}`;
    $('announce').className = 'solid' + (move > 0 ? ' up' : move < 0 ? ' down' : '');
    $('skip').disabled = !!move;
    $('look').innerHTML = `<span>At this rate, staff expect </span><i>in</i> a year: inflation <b>${pct(y.prices)}</b>, unemployment <b>${pct(y.jobless)}</b>`;
    $('sayBox').hidden = !sayOpen(s);
    for (const b of $('say').children) { b.setAttribute('aria-pressed', +b.value === (s.promise || say)); b.disabled = !!s.promise && +b.value !== s.promise; }
    $('sayNote').textContent = s.promise ? `You hinted that rates may ${s.promise > 0 ? 'rise' : 'fall'}. Do it within ${4 - s.promiseAge} month${s.promiseAge === 3 ? '' : 's'} or lose trust.` : say ? `Borrowing gets ${say > 0 ? 'dearer' : 'cheaper'} at once. You then have four months to do it.` : 'A hint works at once if people trust you, but you have to follow it.';
    $('buyBox').hidden = !buyOpen(s);
    for (const b of $('buy').children) { b.setAttribute('aria-pressed', !!+b.value === !!act.buy); b.disabled = +b.value === 1 && s.rate + move > .5; }
    $('buyNote').textContent = `Only works with the rate at 0.50% or lower. It builds up over ten months, and is now worth about ${(1.5 * s.bonds).toFixed(1)} points off the rate.`;
    plot(f);
  }

  /* the chart: solid is what happened, dashed is the staff forecast for the rate now on the buttons */
  let geo = null;
  const LINES = [['prices', 'Inflation', '#d3281a'], ['jobless', 'Unemployment', '#1d3fd1'], ['rate', 'Your rate', '#15151b']];
  function plot(f) {
    const svg = $('plot'), W = svg.clientWidth || 700, H = svg.clientHeight || 252, m = now().month, end = Math.min(60, Math.max(24, m + 13)), from = Math.max(0, end - (W < 500 ? 30 : 60));
    const all = [...path.slice(from), ...f], hi = Math.max(8, Math.ceil(Math.max(...all.map(s => Math.max(s.prices, s.jobless, s.rate))) + .3)), lo = Math.min(0, Math.floor(Math.min(...all.map(s => s.prices)) - .1));
    const L = 34, R = 128, T = 14, B = 26, x = i => L + (i - from) / (end - from) * (W - L - R), y = v => T + (hi - v) / (hi - lo) * (H - T - B);
    const gap = hi - lo > 12 ? 4 : 2; let a = '';
    for (let v = Math.ceil(lo / gap) * gap; v <= hi; v += gap) a += `<path d="M${L} ${y(v)}H${W - R}" stroke="#e4e4e6"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="13" fill="#5c5c62">${String(v).replace('-', '\u2212')}%</text>`;
    for (let i = Math.ceil(from / 12) * 12; i <= end; i += 12) a += `<text x="${x(i)}" y="${H - 7}" font-size="13" fill="#5c5c62" text-anchor="${i === from ? 'start' : 'middle'}">${i >= 48 ? 'End' : 'Year ' + (i / 12 + 1)}</text>`;
    a += `<path d="M${L} ${y(2)}H${W - R}" stroke="#d3281a" stroke-width="1.5" stroke-dasharray="1 5" stroke-linecap="round"/>`;
    for (const e of world.events) if (e.at >= from && e.at <= m && g.seen[e.id]) a += `<path d="M${x(e.at)} ${T}V${H - B}" stroke="#15151b" stroke-width="1" opacity=".35"/><text x="${x(e.at) + 4}" y="${T + 3}" font-size="13" fill="#15151b">${{ oil: 'Oil', port: 'Port', pay: 'Pay', boom: 'Boom', slump: 'Slump', machine: 'Machines', debts: 'Debts', run: 'Bank run', votes: 'Election' }[e.id]}</text>`;
    const labels = [];
    for (const [k, name, c] of LINES) {
      const pts = path.slice(from).map((s, i) => [x(from + i), y(s[k])]), fut = f.map((s, i) => [x(m + i), y(s[k])]).filter(p => p[0] <= W - R + 1);
      const step = k === 'rate', d = p => p.map(([px, py], i) => i ? (step ? `H${px.toFixed(1)}V${py.toFixed(1)}` : `L${px.toFixed(1)} ${py.toFixed(1)}`) : `M${px.toFixed(1)} ${py.toFixed(1)}`).join('');
      a += `<path d="${d(pts)}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/><path d="${d(fut)}" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="5 5" opacity=".75"/><circle cx="${x(m)}" cy="${y(now()[k])}" r="4.5" fill="${c}" stroke="#fff" stroke-width="2"/>`;
      labels.push({ name, c, y: fut[fut.length - 1][1] });
    }
    labels.sort((p, q) => p.y - q.y);
    for (let i = 1; i < 3; i++) labels[i].y = Math.max(labels[i].y, labels[i - 1].y + 18);
    const spill = labels[2].y - (H - B); if (spill > 0) labels.forEach((l, i) => { l.y = Math.min(l.y, H - B - (2 - i) * 18); });
    for (const l of labels) a += `<path d="M${W - R + 8} ${l.y}h14" stroke="${l.c}" stroke-width="3"/><text x="${W - R + 27}" y="${l.y + 4.5}" font-size="14" font-weight="650" fill="#15151b">${l.name}</text>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = a + `<path id="hair" stroke="#15151b" d=""/>`;
    geo = { x, from, end, f, m, L, R, W, H, T, B };
  }
  function tip(e) {
    if (!geo) return; const b = $('plot').getBoundingClientRect(), i = Math.round(geo.from + (e.clientX - b.left - geo.L) / (geo.W - geo.L - geo.R) * (geo.end - geo.from));
    const s = i <= geo.m ? path[i] : geo.f[i - geo.m]; if (!s || i < geo.from) { untip(); return; }
    const px = geo.x(i); $('hair').setAttribute('d', `M${px} ${geo.T}V${geo.H - geo.B}`);
    $('tip').hidden = false; $('tip').innerHTML = `${i > geo.m ? 'Forecast, ' : ''}${MONTH[i % 12]}, year ${1 + Math.floor(i / 12)}<br>Inflation ${pct(s.prices)}<br>Unemployment ${pct(s.jobless)}<br>Rate ${pct(s.rate, 2)}`;
    const w = $('tip').offsetWidth; $('tip').style.left = Math.max(0, px + 12 + w > geo.W ? px - w - 12 : px + 12) + 'px';
  }
  const untip = () => { $('tip').hidden = true; const h = $('hair'); if (h) h.setAttribute('d', ''); };
  $('plot').addEventListener('pointermove', tip); $('plot').addEventListener('pointerdown', tip); $('plot').addEventListener('pointerleave', untip);

  /* the end: replay the same luck with other decisions */
  function finish() {
    const n = g.acts.length, sacked = danger(path), ch = g.choices, mine = E.score(path), t = f => E.play(world, f, ch, n);
    const rulePath = t(s => ({ move: E.ruleMove(s) })), ruleS = E.score(rulePath), neverS = E.score(t(() => ({ move: 0 }))), diff = mine - ruleS;
    over = { sacked }; const acts = i => g.acts[i] || { move: 0 };
    const again = f => E.score(E.play(world, f, ch, n)), why = [], f1 = x => x.toFixed(2);
    const clampAct = (a, s) => ({ ...a, move: E.clamp(a.move, -s.rate, 1) });
    const compare = (alt) => alt < mine ? `would have cut your miss from ${f1(mine)} to ${f1(alt)}` : `would have raised your miss from ${f1(mine)} to ${f1(alt)}`;

    const moves = g.acts.filter(a => a.move).length;
    if (!moves) why.push(['You never touched the rate', `Following the rule instead ${compare(ruleS)}.`]);
    else {
      const early = again((s, m) => clampAct(m === 0 ? { ...acts(0), move: E.clamp(acts(0).move + acts(1).move + acts(2).move + acts(3).move, -1, 1) } : acts(m + 3), s)), late = again((s, m) => clampAct(m < 3 ? { move: 0 } : acts(m - 3), s));
      if (early < mine - .08 && early <= late) why.push(['You were a little behind', `The same moves made three months earlier ${compare(early)}. Waiting to see it in the numbers usually means acting late.`]);
      else if (late < mine - .08) why.push(['You moved early', `The same moves made three months later ${compare(late)}. Some shocks fade before the rate has time to help.`]);
      else why.push(['Your timing was good', 'The same moves made three months earlier or three months later would have made little difference or been worse.']);
      if (neverS < Math.min(mine, ruleS)) why.push(['Sitting still would have won', 'This time the shocks happened to undo what was wrong at the start. Nobody could have known that in January, and on most runs never moving does worst.']);
      const turns = g.acts.map(a => Math.sign(a.move)).filter(Boolean).filter((x, i, l) => i && x !== l[i - 1]).length;
      if (turns >= 8) why.push([`You changed direction ${turns} times`, 'Each turn starts working just as the last one arrives. Real banks prefer a run of small steps the same way.']);
    }
    const swap = { lend: 'wait', print: 'lend', wait: 'lend', refuse: 'agree', agree: 'refuse' };
    const said = { lend: 'You lent to Calder Savings', wait: 'You let Calder Savings fail', print: 'You covered every loss at Calder Savings', refuse: 'You refused the minister', agree: 'You gave the minister a promise' };
    const other = { wait: 'Letting it fail', lend: 'Lending against good security', agree: 'Agreeing', refuse: 'Refusing' };
    for (const id of ['run', 'votes']) if (ch[id]) {
      const c = swap[ch[id]], alt = E.score(E.play(world, (s, m) => clampAct(acts(m), s), { ...ch, [id]: c }, n));
      why.push([said[ch[id]], `${other[c]}, with the same rates, ${Math.abs(alt - mine) < .02 ? 'would have made almost no difference' : compare(alt)}. ${id === 'run' ? 'Lending freely to a sound bank, against good security and at a high price, is advice from the 1870s that central banks still use.' : 'This is why many governments let the bank set rates by itself.'}`]);
    }
    const hinted = g.acts.some(a => a.say), bought = path.some(s => s.bonds > .15);
    if (hinted) { const alt = again((s, m) => clampAct({ ...acts(m), say: 0 }, s)), k = path.filter(s => s.kept > 0).length, b = path.filter(s => s.kept < 0).length; why.push([b > k ? 'Your words cost you' : 'You used your words', `You kept ${k} hint${k === 1 ? '' : 's'} and broke ${b}. Saying nothing ${Math.abs(alt - mine) < .02 ? 'would have made almost no difference' : compare(alt)}.`]); }
    if (bought) { const alt = again((s, m) => clampAct({ ...acts(m), buy: false }, s)); why.push(['You bought bonds', `With the same rates and no bonds, ${Math.abs(alt - mine) < .02 ? 'little would have changed' : `your miss would have been ${f1(alt)} rather than ${f1(mine)}`}.`]); }

    const key = g.start, isBest = !sacked && (best[key] == null || mine < best[key]); if (isBest) best[key] = mine;
    const title = sacked ? 'You have been replaced' : diff < -.03 ? 'You beat the rule' : diff <= .03 ? 'Level with the rule' : 'The rule did better';
    const mid = E.parts(path), rp = E.parts(rulePath), last = now();
    const next = E.forecast(world, last, { move: 0, buy: last.buying }, 12)[12];   // what is left for whoever comes next
    const after = Math.abs(next.prices - 2) > 1 || next.jobless > 5.5 ? ` Your successor has work to do: at this rate, staff expect inflation of ${pct(next.prices)} and unemployment of ${pct(next.jobless)} in a year.` : ' You also leave things steady for whoever comes next.';
    const lead = sacked ? `The minister thanked you warmly after ${n} months and named someone else. ${{ prices: 'Prices had got out of control.', jobs: 'More than one in ten people were out of work.', falling: 'Prices were falling fast and nobody was spending.' }[E.danger(last)] || ''}`
      : `You leave with inflation at ${pct(last.prices)} and unemployment at ${pct(last.jobless)}. ${mid.prices < rp.prices - .05 && mid.jobs > rp.jobs + .05 ? 'You kept prices closer to the goal than the rule did, and it cost more jobs.' : mid.prices > rp.prices + .05 && mid.jobs < rp.jobs - .05 ? 'You saved more jobs than the rule did, and prices strayed further from the goal.' : diff < -.03 ? 'You did at least as well on both prices and jobs.' : diff > .03 ? 'A simple formula, followed every month, got closer to the goals.' : 'A formula and a person ended up in the same place.'}${after}`;
    const top = Math.max(mine, ruleS, neverS), bar = (c, l, v) => `<div class="${c}"><span>${l}</span><i style="width:${Math.max(2, 100 * v / top)}%"></i><b>${f1(v)}</b></div>`;
    $('end').innerHTML = `<div class="outcome"><div><h1 tabindex="-1">${title}</h1><p>${lead}</p></div>
      <div class="miss">${bar('you', 'You', mine)}${bar('rule', 'Standard rule', ruleS)}${bar('', 'Never moving', neverS)}<p>Average miss in points, inflation plus unemployment. Lower is better.${best[key] != null ? ` Your best from this start is ${f1(best[key])}.` : ''}</p></div></div>
      <div class="again"><button class="solid" id="same">Try the same four years again</button><button class="line" id="fresh">New luck, same start</button><button class="line" id="menu">Choose another start</button></div>
      <div><div class="key"><span style="--c:#15151b">You</span><span style="--c:#1d3fd1;--s:dashed">Standard rule, same shocks</span></div></div>
      <div class="trio">${[['prices', 'Inflation'], ['jobless', 'Unemployment'], ['rate', 'Interest rate']].map(([k, l]) => `<div><h3>${l}${{ prices: ' <small>Red line: the 2% goal</small>', jobless: ' <small>Red line: a healthy 4.5%</small>' }[k] || ''}</h3><svg data-k="${k}" role="img" aria-label="${l}: you and the standard rule"></svg></div>`).join('')}</div>
      <div class="why">${why.map(([h, p]) => `<div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}</div>
      <details><summary>Every month in numbers</summary><div class="scroll"><table><thead><tr><th>Month</th><th>Your rate</th><th>Inflation</th><th>Out of work</th><th>Rule's rate</th><th>Inflation</th><th>Out of work</th></tr></thead><tbody>${path.slice(1).map((s, i) => { const r = rulePath[i + 1]; return `<tr><td>${i + 1}</td><td>${pct(s.rate, 2)}</td><td>${pct(s.prices)}</td><td>${pct(s.jobless)}</td><td>${pct(r.rate, 2)}</td><td>${pct(r.prices)}</td><td>${pct(r.jobless)}</td></tr>`; }).join('')}</tbody></table></div></details>`;
    over.paths = [path, rulePath];
    $('game').hidden = true; $('end').hidden = false; small(); scrollTo(0, $('start').hidden ? $('main').offsetTop : 0); $('end').querySelector('h1').focus({ preventScroll: true }); save();
    $('same').onclick = () => begin(g.start, g.seed); $('fresh').onclick = () => begin(g.start); $('menu').onclick = menu;
  }
  function small() {
    if (!over || !over.paths) return; const [a, b] = over.paths;
    for (const svg of $('end').querySelectorAll('svg[data-k]')) {
      const k = svg.dataset.k, W = svg.clientWidth || 300, H = 190, v = [...a, ...b].map(s => s[k]), hi = Math.max(4, Math.ceil(Math.max(...v) + .2)), lo = Math.min(k === 'jobless' ? 2 : 0, Math.floor(Math.min(...v)));
      const L = 34, x = i => L + i / (a.length - 1) * (W - L - 8), y = z => 10 + (hi - z) / (hi - lo) * (H - 38), gap = hi - lo > 10 ? 4 : 2; let o = '';
      for (let z = Math.ceil(lo / gap) * gap; z <= hi; z += gap) o += `<path d="M${L} ${y(z)}H${W - 8}" stroke="#e4e4e6"/><text x="${L - 6}" y="${y(z) + 4}" text-anchor="end" font-size="13" fill="#5c5c62">${String(z).replace('-', '\u2212')}%</text>`;
      for (let i = 0; i < a.length - 4; i += 12) o += `<text x="${x(i)}" y="${H - 6}" font-size="13" fill="#5c5c62">Year ${i / 12 + 1}</text>`;
      const goal = { prices: 2, jobless: 4.5 }[k]; if (goal) o += `<path d="M${L} ${y(goal)}H${W - 8}" stroke="#d3281a" stroke-width="1.5"/>`;
      const d = p => p.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(s[k]).toFixed(1)}`).join('');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = o + `<path d="${d(b)}" fill="none" stroke="#1d3fd1" stroke-width="2.4" stroke-dasharray="6 4"/><path d="${d(a)}" fill="none" stroke="#15151b" stroke-width="2.6"/>`;
    }
  }

  /* start screen */
  function menu() {
    for (const id of ['game', 'end', 'real', 'realEnd']) $(id).hidden = true;
    $('start').hidden = false; scrollTo(0, $('start').hidden ? $('main').offsetTop : 0); $('ukLine').textContent = Real.line();
    const old = store.get().g;
    $('starts').innerHTML = Object.entries(START_CARDS).map(([id, c]) => `<button data-s="${id}"><b>${c.name}</b><span>${c.line}</span><em>${best[id] != null ? `Your best: ${best[id].toFixed(2)} average miss` : ''}</em></button>`).join('')
      + (old && old.acts.length ? `<button data-s="resume"><b>Carry on</b><span>${START_CARDS[old.start].name}, month ${old.acts.length + 1} of ${E.MONTHS}.</span></button>` : '');
    poster();
  }
  function poster() {
    const w = E.deal('quiet', 1); $('poster').innerHTML = Scene.draw({ ...E.start(w), rate: 3, prices: 2.4, jobless: 4.6, gap: .4, loaf: 2 }, {}, '', $('poster').clientWidth < 600);
  }
  $('starts').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s === 'resume') resume(store.get().g); else begin(b.dataset.s); });
  function resume(saved) {
    g = saved; $('start').hidden = $('end').hidden = true; $('game').hidden = false; load(); meet();
  }

  const nudge = d => { const s = now(), n = E.clamp(move + d, -1, 1); if (s.rate + n < 0 || s.rate + n > E.MAXRATE) return; move = n; desk(); };
  $('less').onclick = () => nudge(-.25); $('more').onclick = () => nudge(.25); $('announce').onclick = announce; $('skip').onclick = skip; $('quit').onclick = () => { save(); menu(); };
  $('say').onclick = e => { const b = e.target.closest('button'); if (b && !now().promise) { say = +b.value; desk(); } };
  $('buy').onclick = e => { const b = e.target.closest('button'); if (b) { buy = !!+b.value; desk(); } };
  addEventListener('keydown', e => {
    if ($('game').hidden || $('paper').open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowUp') { nudge(.25); e.preventDefault(); } if (e.key === 'ArrowDown') { nudge(-.25); e.preventDefault(); }
    if (e.key === 'Enter' && (e.target === document.body || e.target.tagName === 'H1') && !e.repeat) announce();
  });
  let wide = 0; const ro = new ResizeObserver(() => { if (wide === innerWidth) return; wide = innerWidth; if (!$('start').hidden) poster(); else if (!$('end').hidden) small(); else draw(); if (window.Real) Real.resize(); }); ro.observe(document.body);
  $('glossary').innerHTML = GLOSSARY.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('');

  window.Table = { menu, paper, start: menu };   // real.js, which loads last, calls start
}
