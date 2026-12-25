/* The real thing: the Bank of England, June 2021 to August 2024. A game is only the list of rates chosen so far.
   The figures and the what-if arithmetic are in history.js, the words in meetings.js. */
const Real = (() => {
  const $ = id => document.getElementById(id), H = Hist, KEY = 'central-bank-uk-v1', N = H.M.length, BANK = H.M.map(m => m.bank);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* works without saving */ } } };
  const SHORT = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const monthName = t => `${SHORT[(t + 5 + 24) % 12]} ${2021 + Math.floor((t + 5) / 12)}`;       // t = months from June 2021
  let rates = null, pick = .1, best = store.get().best, geo = null;

  const at = () => rates.length, prev = () => rates.length ? rates[rates.length - 1] : .1;
  /* The rates on offer: quarter points within one point of where you are, plus staying put. */
  const options = () => { const p = prev(), o = new Set([p]); for (let r = Math.ceil((p - 1) * 4 - 1e-9) / 4; r <= p + 1.0001; r += .25) if (r >= 0) o.add(r); return [...o].sort((a, b) => a - b); };
  const save = () => store.set({ rates: rates && at() && at() < N ? rates : store.get().rates && !rates ? store.get().rates : null, best });
  const today = i => words(i, H.inflationPath([...rates, prev()]), H.reading(i, rates).jobless, H.M[i]);
  const live = () => rates && !$('real').hidden;

  function show(id) { for (const x of ['start', 'game', 'end', 'real', 'realEnd']) $(x).hidden = x !== id; scrollTo(0, $('start').hidden ? $('main').offsetTop : 0); }
  function begin() {
    rates = []; pick = .1; show('real'); draw();
    Table.paper('You have the keys to the Bank of England', `<p>It is June 2021. Bank Rate is 0.1%, the lowest it has ever been. Inflation has just gone above the 2% goal.</p><ul><li>You have <b>26 meetings</b>, the same ones the Bank really held, up to August 2024.</li><li>Each time you see <b>only what was known that day</b>.</li><li>War, gas prices and politics happen as they did. If your rates differ from the real ones, inflation and jobs shift by the Bank's own estimate of what rates do, with a long delay.</li></ul><p>At the end you see what the Bank did, and who got closer to the goals.</p>`, [['Start the first meeting', '', draw]], ['The Morning Edition', '24 June 2021'], draw);
  }
  function resume(r) { rates = r.slice(0, N); pick = prev(); if (at() >= N) { finish(); return; } show('real'); draw(); }

  function decide() {
    rates.push(pick); if (at() >= N) { finish(); return; }
    pick = prev(); save(); draw();
    const d = today(at()), top = () => { if (innerWidth < 900 && scrollY > $('main').offsetTop + 60) scrollTo({ top: $('main').offsetTop, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    if (d.big) Table.paper(d.t, `<p>${esc(d.n)}</p>`, [['Go to the meeting', '', draw]], ['The Morning Edition', H.M[at()].date], draw);
    top();
  }

  function draw() {
    if (!live()) return;
    const i = at(), m = H.M[i], d = today(i), s = H.reading(i, rates), shop = H.basket(i, rates);
    $('rWhen').textContent = m.date; $('rCount').textContent = `Meeting ${i + 1} of ${N}`; $('rDone').style.setProperty('--done', 100 * i / N + '%');
    const gap = 2 * (4.5 - s.jobless), on = { oil: m.at >= 5 && m.at <= 18, port: m.at >= 2 && m.at <= 6, pay: m.at >= 18 && m.at <= 24 };
    $('rScene').innerHTML = Scene.draw({ ...s, gap: gap - (m.at >= 17 && m.at <= 33 ? 1.2 : 0), shop }, on, '', $('rScene').clientWidth < 600, { bank: 'Bank of England', shop: 'Estate agent' });
    const box = (label, val, note, bad) => `<div class="${bad ? 'bad' : ''}"><label>${label}</label><b>${val}</b>${note}</div>`;
    $('rGauges').innerHTML = box('Inflation', pct(s.prices), `${monthName(m.c)}. Goal 2%`, Math.abs(s.prices - 2) > 3) + box('Unemployment', pct(s.jobless), `3 months to ${SHORT[(m.u + 29) % 12]}`, s.jobless > 6) + box('A £100 shop', '£' + Math.round(shop), 'Was £100 in May 2021', false);
    $('rNews').innerHTML = `<h2>${esc(d.t)}</h2><p>${esc(d.n)}</p><p><b>The Bank's forecast that day${d.off ? ', on its own rates' : ''}:</b> ${esc(d.f)}</p>`;
    $('rAdvice').innerHTML = [['Talon', 'the hawk', Scene.talon, d.h], ['Olive', 'the dove', Scene.olive, d.l]].map(([n, w, pic, line]) => `<div>${pic}<p><small>${n}, ${w}</small>${esc(line)}</p></div>`).join('');
    desk();
  }
  function desk() {
    const p = prev(), o = options(), k = o.indexOf(pick), d = pick - p, [e, u] = H.effect(d, 18);
    $('rRate').innerHTML = `${pct(pick, 2)}<small>${d ? (d > 0 ? 'Up ' : 'Down ') + Math.abs(d).toFixed(2) : 'No change'}</small>`;
    $('rLess').disabled = k <= 0; $('rMore').disabled = k >= o.length - 1;
    $('rAnnounce').textContent = d > 0 ? `Raise to ${pct(pick, 2)}` : d < 0 ? `Cut to ${pct(pick, 2)}` : `Hold at ${pct(p, 2)}`;
    $('rAnnounce').className = 'solid' + (d > 0 ? ' up' : d < 0 ? ' down' : '');
    const f = x => Math.abs(x).toFixed(2);
    $('rLook').innerHTML = d ? `In 18 months, compared with holding: inflation <b>${f(e)} ${e < 0 ? 'lower' : 'higher'}</b>, unemployment <b>${f(u)} ${u < 0 ? 'lower' : 'higher'}</b>` : 'Press + or \u2212 to see what a move would do.';
    plot();
  }

  /* one chart maker for the desk and the end. lines: [name, colour, points [t, value], step, dash] */
  function chart(svg, H0, t0, t1, lines, goals, labelled) {
    const W = svg.clientWidth || 600, all = lines.flatMap(l => l[2].map(p => p[1])), hi = Math.max(6, Math.ceil(Math.max(...all) + .3)), lo = Math.min(0, Math.floor(Math.min(...all)));
    const L = 38, R = labelled ? 136 : 8, T = 12, B = 26, x = t => L + (t - t0) / (t1 - t0) * (W - L - R), y = v => T + (hi - v) / (hi - lo) * (H0 - T - B), gap = hi - lo > 7 ? 4 : 2; let a = '';
    for (let v = Math.ceil(lo / gap) * gap; v <= hi; v += gap) a += `<path d="M${L} ${y(v)}H${W - R}" stroke="#e4e4e6"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="13" fill="#5c5c62">${String(v).replace('-', '\u2212')}%</text>`;
    for (const [t, l] of [[7, '2022'], [19, '2023'], [31, '2024']]) if (t >= t0 && t <= t1) a += `<path d="M${x(t)} ${H0 - B}v5" stroke="#5c5c62"/><text x="${x(t)}" y="${H0 - 6}" font-size="13" fill="#5c5c62" text-anchor="middle">${l}</text>`;
    for (const g of goals) a += `<path d="M${L} ${y(g)}H${W - R}" stroke="#d3281a" stroke-width="1.5" stroke-dasharray="1 5" stroke-linecap="round"/>`;
    const ends = [];
    for (const [name, c, pts, step, dash] of lines) {
      a += `<path d="${pts.map(([t, v], i) => i ? (step ? `H${x(t).toFixed(1)}V${y(v).toFixed(1)}` : `L${x(t).toFixed(1)} ${y(v).toFixed(1)}`) : `M${x(t).toFixed(1)} ${y(v).toFixed(1)}`).join('')}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" ${dash ? 'stroke-dasharray="6 4"' : ''}/>`;
      const e = pts[pts.length - 1]; if (labelled) { a += `<circle cx="${x(e[0])}" cy="${y(e[1])}" r="4.5" fill="${c}" stroke="#fff" stroke-width="2"/>`; ends.push({ name, c, x: x(e[0]), y: y(e[1]) }); }
    }
    ends.sort((p, q) => p.y - q.y); for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 18);
    ends.forEach((l, i) => { l.y = Math.min(l.y, H0 - B - (ends.length - 1 - i) * 18); });
    for (const l of ends) a += `<path d="M${W - R + 6} ${l.y}h14" stroke="${l.c}" stroke-width="3"/><text x="${W - R + 25}" y="${l.y + 4.5}" font-size="14" font-weight="650" fill="#15151b">${l.name}</text>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H0}`); svg.innerHTML = a + '<path class="hair" stroke="#15151b" d=""/>';
    return { x, L, R, W, T, B, H0, t0, t1 };
  }
  /* What is known on the day: every monthly inflation figure so far, each unemployment figure as it came out, and your rate. */
  function known(i, rs) {
    const path = H.inflationPath(rs), c = H.M[i].c, rd = H.M.slice(0, i + 1).map((m, k) => [m.u, H.reading(k, rs).jobless]);
    return { prices: H.CPI.map((_, k) => [k - 1, path[k]]).filter(p => p[0] <= c), jobs: rd, rate: [[-2, .1], ...H.M.slice(0, i).map((m, k) => [m.at, rs[k]]), [H.M[i].at, i ? rs[i - 1] : .1]] };
  }
  function plot() {
    const i = at(), k = known(i, rates), rate = [...k.rate]; if (pick !== prev()) rate[rate.length - 1] = [H.M[i].at, pick];
    geo = chart($('rPlot'), $('rPlot').clientHeight || 252, -2, 38, [['Inflation', '#d3281a', k.prices], ['Unemployment', '#1d3fd1', k.jobs], ['Your rate', '#15151b', rate, true]], [2], true); geo.k = k;
  }
  function tip(e) {
    if (!geo) return; const b = $('rPlot').getBoundingClientRect(), t = Math.round(geo.t0 + (e.clientX - b.left - geo.L) / (geo.W - geo.L - geo.R) * (geo.t1 - geo.t0)), i = at();
    if (t < -1 || t > H.M[i].at) { untip(); return; }
    const p = geo.k.prices.find(q => q[0] === t), u = geo.k.jobs.find(q => q[0] === t), r = H.monthly(rates)[Math.max(0, t)], px = geo.x(t);
    $('rPlot').querySelector('.hair').setAttribute('d', `M${px} ${geo.T}V${geo.H0 - geo.B}`);
    $('rTip').hidden = false; $('rTip').innerHTML = `${monthName(t)}<br>Inflation ${p ? pct(p[1]) : 'not out yet'}<br>${u ? `Unemployment ${pct(u[1])}<br>` : ''}Rate ${pct(t < 0 ? .1 : r, 2)}`;
    const w = $('rTip').offsetWidth; $('rTip').style.left = Math.max(0, px + 12 + w > geo.W ? px - w - 12 : px + 12) + 'px';
  }
  const untip = () => { $('rTip').hidden = true; const h = $('rPlot').querySelector('.hair'); if (h) h.setAttribute('d', ''); };

  /* the end */
  function finish() {
    const mine = H.readings(rates), real = H.readings(BANK), sc = H.score, you = sc(mine), bank = sc(real), top = sc(H.readings(H.BEST)), never = sc(H.readings(BANK.map(() => .1)));
    const isBest = best == null || you < best; if (isBest) best = you; store.set({ rates: null, best });
    const diff = bank - you, f = x => x.toFixed(2), path = H.inflationPath(rates), peak = Math.max(...path), uMax = Math.max(...mine.map(r => r.jobless)), last = mine[N - 1], gapNow = rates[N - 1] - BANK[N - 1];
    const title = diff > .04 ? 'You did better than the Bank' : diff >= -.04 ? 'Level with the Bank' : 'The Bank did better';
    const lead = `With the real rates, inflation peaked at 11.1%. With yours it peaks at ${pct(peak)}, and unemployment gets no higher than ${pct(uMax)}. ${diff > .04 ? `You were ${f(diff)} points closer to the goals, out of about ${f(bank - top)} that was possible even knowing everything in advance.` : diff >= -.04 ? 'Different people, much the same place.' : `You ended up ${f(-diff)} points further from the goals.`} ${diff > .04 ? 'Bear in mind that you probably knew a big rise in prices was coming. The Bank did not.' : ''}`;
    const why = [], firstYou = rates.findIndex(r => r > .1), months = firstYou < 0 ? null : H.M[4].at - H.M[firstYou].at;
    why.push(firstYou < 0 ? ['You never raised rates', `The Bank began on 16 December 2021 and reached 5.25% by August 2023. By your last meeting inflation was ${pct(last.prices)}, against the real 2.0%.`]
      : [months > 0 ? `You started ${months} month${months === 1 ? '' : 's'} before the Bank` : months === 0 ? 'You started when the Bank did' : `You started ${-months} month${months === -1 ? '' : 's'} after the Bank`, `Your first rise was on ${H.M[firstYou].date}. The Bank's was on 16 December 2021. ${months > 0 ? 'Many critics say the Bank should have moved sooner. It was waiting to see what the end of furlough did to jobs.' : months === 0 ? 'By then it had seen that unemployment kept falling after furlough ended.' : 'By December the jobs figures after furlough were in, and they were good.'}`]);
    why.push(['Rates alone could not have stopped it', `We searched for the best possible path, knowing everything in advance and using the Bank's own estimate of what rates do. It raises rates to 2% by August 2021, and still leaves inflation peaking at ${pct(Math.max(...H.inflationPath(H.BEST)))}. Its average miss is ${f(top)}, against the Bank's ${f(bank)}. Economists who think rates work faster would say more was possible.`]);
    let w = 0; for (let i = 0; i < N; i++) if (Math.abs(rates[i] - BANK[i]) > Math.abs(rates[w] - BANK[w])) w = i;
    if (Math.abs(rates[w] - BANK[w]) > .2) why.push(['Where you disagreed most', `After the meeting on ${H.M[w].date} your rate was ${pct(rates[w], 2)} and the Bank's was ${pct(BANK[w], 2)}. The nine members didn't agree either: the vote was ${H.M[w].vote.replace(/^(\d) to 0$/, 'unanimous')}.`.replace("The nine members didn't agree either: the vote was unanimous", "That day the Bank's committee was unanimous")]);
    why.push(['One of the Bank\'s own asked the same question', `In June 2023 Silvana Tenreyro, who voted on rates at the time, <a href="https://www.bankofengland.co.uk/-/media/boe/files/speech/2023/june/monetary-policy-in-the-face-of-large-shocks-speech-by-silvana-tenreyro.pdf">worked out what much higher rates would have done</a>: nearly 7% by mid-2022 and about 9.5% in 2023. Inflation would still have peaked a little above 9%, and unemployment would have been about 4 points higher.`, 1]);
    if (Math.abs(gapNow) >= .5) { const b = H.lagged(rates), more = -H.PRICES * (gapNow - b[b.length - 1]); why.push(['What you leave behind', `Your last rate is ${Math.abs(gapNow).toFixed(2)} ${gapNow > 0 ? 'above' : 'below'} the Bank's. If that gap stayed, ${Math.abs(more) < .15 ? 'most of what it does to inflation has already happened. The extra unemployment would stay too.' : `inflation would end up another ${Math.abs(more).toFixed(1)} points ${more < 0 ? 'lower' : 'higher'} compared with what really happened next.`}`]); }
    why.push(['It wasn\'t over', 'In real life inflation dipped to 1.7% in September 2024, then climbed again to 3.8% by the following July. Two per cent is easier to reach than to keep.']);
    const rows = [['you', 'You', you], ['rule', 'The real Bank', bank], ['', 'Best with hindsight', top], ['', 'Never moving', never]], max = Math.max(...rows.map(r => r[2]));
    $('realEnd').innerHTML = `<div class="outcome"><div><h1 tabindex="-1">${title}</h1><p>${lead}</p></div>
      <div class="miss">${rows.map(([c, l, v]) => `<div class="${c}"><span>${l}</span><i style="width:${100 * v / max}%"></i><b>${f(v)}</b></div>`).join('')}<p>Average miss over the meetings: points of inflation from 2%, plus points of unemployment above 4.5%. Lower is better. Your best so far is ${f(best)}.</p></div></div>
      <div class="again"><button class="solid" id="rAgain">Try again</button><button class="line" id="rMenu">Back to the start</button></div>
      <div class="key"><span style="--c:#15151b">You</span><span style="--c:#1d3fd1;--s:dashed">What really happened</span></div>
      <div class="trio">${[['prices', 'Inflation <small>Dotted line: the 2% goal</small>'], ['jobs', 'Unemployment <small>As first published</small>'], ['rate', 'Bank Rate']].map(([k, l]) => `<div><h3>${l}</h3><svg data-k="${k}" role="img" aria-label="${k === 'prices' ? 'Inflation' : k === 'jobs' ? 'Unemployment' : 'Bank Rate'}: you and what really happened"></svg></div>`).join('')}</div>
      <div class="why">${why.map(([h, p, raw]) => `<div><h3>${esc(h)}</h3><p>${raw ? p : esc(p)}</p></div>`).join('')}</div>
      <details><summary>All 26 meetings, side by side</summary><div class="scroll"><table><thead><tr><th>Meeting</th><th>Inflation then</th><th>Your rate</th><th>The Bank</th><th>How the Bank voted</th></tr></thead><tbody>${H.M.map((m, i) => `<tr><td>${m.date}</td><td>${pct(m.cpi)}</td><td>${pct(rates[i], 2)}</td><td>${pct(m.bank, 2)}</td><td>${m.vote}</td></tr>`).join('')}</tbody></table></div></details>`;
    show('realEnd'); small(); $('realEnd').querySelector('h1').focus({ preventScroll: true });
    $('rAgain').onclick = begin; $('rMenu').onclick = () => { rates = null; Table.menu(); };
  }
  function small() {
    if ($('realEnd').hidden || !rates) return;
    const a = known(N - 1, rates), b = known(N - 1, BANK);
    for (const svg of $('realEnd').querySelectorAll('svg[data-k]')) { const k = svg.dataset.k, tail = r => k === 'rate' ? [...r.rate.slice(0, -1), [38, r === a ? rates[N - 1] : BANK[N - 1]]] : r[k]; chart(svg, 190, -2, 38, [['Real', '#1d3fd1', tail(b), k === 'rate', true], ['You', '#15151b', tail(a), k === 'rate']], k === 'prices' ? [2] : [], false); }
  }

  const nudge = d => { const o = options(), k = o.indexOf(pick) + d; if (k >= 0 && k < o.length) { pick = o[k]; desk(); } };
  $('rLess').onclick = () => nudge(-1); $('rMore').onclick = () => nudge(1); $('rAnnounce').onclick = decide; $('rQuit').onclick = () => { save(); Table.menu(); };
  $('uk').onclick = () => { const s = store.get().rates; if (s && s.length) resume(s); else begin(); };
  $('rPlot').addEventListener('pointermove', tip); $('rPlot').addEventListener('pointerdown', tip); $('rPlot').addEventListener('pointerleave', untip);
  addEventListener('keydown', e => {
    if (!live() || $('paper').open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowUp') { nudge(1); e.preventDefault(); } if (e.key === 'ArrowDown') { nudge(-1); e.preventDefault(); }
    if (e.key === 'Enter' && e.target === document.body && !e.repeat) decide();
  });
  const line = () => { const s = store.get(); return s.rates && s.rates.length ? `Carry on from your meeting on ${H.M[s.rates.length].date}.` : `26 real meetings, about ten minutes.${best != null ? ` Your best: ${best.toFixed(2)} average miss.` : ''}`; };
  return { begin, resume, line, state: () => live() ? rates : null, resize: () => { if (live()) draw(); else small(); } };
})();
window.Real = Real;
Table.start();
