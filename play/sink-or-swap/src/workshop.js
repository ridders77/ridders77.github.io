// The workshop: sliders on one tab, the same rule as Python on the next, and a test bench on the third.
import { CAST, IDS } from './cast.js'; import { season } from './season.js'; import { rng } from './engine.js'; import { DIALS, PRESETS, python, bench, cleanName, readMatch } from './rookie.js'; import { copy } from './copy.js';
const PRACTICE = 700000, N = 240, FAIR = 1 / 8, pct = x => (x * 100).toFixed(x < .0995 ? 1 : 0) + '%', pay = x => '$' + Math.round(Math.abs(x)).toLocaleString('en-GB');
/** o: { S, el, btn, ui, pics(), home(), show(lab), emote(id), play(season, match) } */
export function createWorkshop(o) {
  const { S, el, btn, ui } = o, W = {}; let tab = 'Build', job = 0, where = [1, 0], done = {};
  const L = () => S.lab, sig = () => JSON.stringify([...DIALS.map(d => L()[d[0]]), L().careful, L().seat]);
  const reading = (k, v) => k === 'trend' ? v > 0 ? `Follow ${Math.round(v * 100)}%` : v < 0 ? `Fade ${Math.round(-v * 100)}%` : 'Ignore it' : k === 'size' ? `${v} shares` : k === 'wait' ? `${v} ${v === 1 ? 'second' : 'seconds'}` : v ? `${Math.round(v * 100)}%` : 'Ignore it';

  function build() {
    const box = el('div', 'body'), chips = el('div', 'chips'); chips.append(el('span', '', 'Start from'));
    for (const [n, p] of PRESETS) chips.append(btn(n, () => { Object.assign(L(), p); S.save(); draw(); })); box.append(chips);
    for (const [k, label, a, b, step, lo, hi] of DIALS) {
      const d = el('label', 'dial'), i = el('input'), v = el('b', '', reading(k, L()[k])), ends = el('span', 'ends'); i.type = 'range'; i.min = a; i.max = b; i.step = step; i.value = L()[k]; i.name = k;
      i.oninput = () => { L()[k] = Math.round(+i.value * 10) / 10; v.textContent = reading(k, L()[k]); }; i.onchange = () => { S.save(); }; ends.append(el('small', '', lo), el('small', '', hi)); d.append(el('span', '', label), v, i, ends); box.append(d);
    }
    const care = el('div', 'set'), t = el('div'), g = el('div', 'seg'); t.append(el('b', '', 'Near the water'), 'What it does when it is nearly out of money'); for (const [n, v] of [['Bet smaller', true], ['Bet the same', false]]) g.append(btn(n, () => { L().careful = v; S.save(); draw(); }, L().careful === v ? 'on' : '')); care.append(t, g); box.append(care);
    const who = el('div', 'set'), t2 = el('div'), g2 = el('div', 'seats'); t2.append(el('b', '', 'Takes the seat of'), 'That bot sits this one out'); for (const id of IDS) { const b = btn('', () => { L().seat = id; S.save(); o.show(L()); draw(); }, L().seat === id ? 'on' : ''), im = el('img'); im.src = o.pics()[id]; im.alt = ''; b.append(im); b.setAttribute('aria-label', L().seat === id ? L().name : CAST[id].name); g2.append(b); } who.append(t2, g2); box.append(who);
    const nm = el('label', 'set'), t3 = el('div'), inp = el('input'); t3.append(el('b', '', 'Name'), 'Ten letters at most'); inp.type = 'text'; inp.maxLength = 10; inp.value = L().name; inp.autocomplete = 'off'; inp.onchange = () => { L().name = inp.value = cleanName(inp.value); S.save(); o.show(L()); draw(); }; nm.append(t3, inp); box.append(nm); return box;
  }
  const copyBtn = (label, get) => btn(label, async b => { let ok = false; try { ok = await copy(await get()); } catch { /* the file did not load */ } b.textContent = ok ? 'Copied' : 'Could not copy'; setTimeout(() => { b.textContent = label; }, 1800); });
  /** Watch a match your Python bot played: pick the file, or paste what is in it. */
  function loader() {
    const box = el('div', 'load'), say = el('p', 'said', ''), file = el('input'), text = el('textarea'), pick = el('label', 'pick', 'Choose my_match.txt'), row = el('div', 'tests');
    const go = t => { say.textContent = ''; if (!t.trim()) { say.textContent = 'Choose the file, or paste what is in it.'; return; } try { o.watch(readMatch(t)); } catch (e) { say.textContent = e.message; } };
    file.type = 'file'; file.accept = '.txt,.json,text/plain'; file.onchange = async () => { const f = file.files[0]; if (!f) return; file.value = ''; if (f.size > 4e5) { say.textContent = 'That file is too big to be a saved match.'; return; } go(await f.text()); }; pick.append(file);
    text.rows = 2; text.placeholder = 'or paste it here'; text.setAttribute('aria-label', 'Saved match'); text.spellcheck = false; row.append(pick, btn('Watch the pasted match', () => go(text.value)));
    box.append(el('h3', '', 'Watch your Python bot'), el('p', '', 'Every time you run my_bot.py it saves one match as my_match.txt. Open it here and your robot plays that match in the arena.'), text, row, say); return box;
  }
  const codeBox = () => { const d = el('div', 'codebox'); d.append(el('pre', 'code', python(L()))); return d; };
  function code() { const box = el('div', 'body'); box.append(el('p', '', 'This is what your sliders say, written as Python. Each view is a number from -1 (sell) to +1 (buy). Move a slider and one number at the top changes.'), codeBox()); const row = el('div', 'tests'); row.append(copyBtn('Copy my_bot.py', () => python(L())), copyBtn('Copy arena.py', async () => (await import('./arenapy.js')).default)); box.append(row, el('p', 'small', 'There is no rush to use this. When you want to, save both as files in one folder and run: python my_bot.py. It plays 240 matches on your laptop, the same ones as the Test tab, and nothing needs installing.'), loader()); return box; }

  const bars = r => { const u = el('ol', 'bars'), top = Math.max(.2, ...IDS.map(i => r.bots[i].win / r.n)); for (const id of [...IDS].sort((a, b) => r.bots[b].win - r.bots[a].win)) { const q = r.bots[id], li = el('li', id === r.seat ? 'me' : ''), im = el('img'), track = el('span', 'tr'), fill = el('i'); im.src = o.pics()[id]; im.alt = ''; fill.style.width = q.win / r.n / top * 100 + '%'; const mark = el('u'); mark.style.left = FAIR / top * 100 + '%'; track.append(fill, mark); li.append(im, el('b', '', CAST[id].name), track, el('span', 'v', pct(q.win / r.n))); u.append(li); } return u; };
  function verdict(r) { const [a, b] = r.range, w = r.me.win / r.n, how = a > FAIR ? 'Better than a fair share, and too big a gap to be luck.' : b < FAIR ? 'Less than a fair share, and it is not just bad luck.' : 'Too close to a fair share to call.'; return [`Wins ${pct(w)} of matches. ${how}`, `After ${r.n} matches the true figure is probably between ${pct(a)} and ${pct(b)}. A fair share of eight bots is 12.5%, the line on the chart. It ended in the sea ${pct(r.me.out / r.n)} of the time, and ${r.me.pl < 0 ? 'lost' : 'made'} ${pay(r.me.pl / r.n)} a match on average.`]; }
  function test() {
    const box = el('div', 'body'), mine = sig(), run = async (kind, base) => { const me = ++job, bar = box.querySelector('.prog i'), q = [...box.querySelectorAll('.tests button')]; q.forEach(b => { b.disabled = true; }); box.querySelector('.prog').hidden = false; const r = await bench({ ...L() }, base, N, rng, k => { bar.style.width = k * 100 + '%'; }, () => me === job); if (!r || me !== job) return; if (done.sig !== mine) done = { sig: mine }; done.last = kind; done[kind] = r; draw(); ui.$('box').querySelector('.verdict')?.scrollIntoView({ block: 'nearest' }); };
    if (done.sig !== mine) done = {};
    const row = el('div', 'tests'); row.append(btn(`Practice: the usual ${N}`, () => run('practice', PRACTICE)), btn(`Exam: ${N} new ones`, () => run('exam', 2e6 + Math.floor(Math.random() * 1e8)))); const p = el('div', 'prog'); p.hidden = true; p.append(el('i'));
    box.append(el('p', '', `Plays ${N} matches in a few seconds. Practice markets never change, so a better score there comes from your change. Exam markets are new every time. If it is good at practice and bad at the exam, you have tuned it to the practice markets, not to trading.`), row, p);
    const r = done[done.last]; if (r) { const [h, t] = verdict(r), e = el('div', 'verdict'); e.append(el('b', '', h), t); if (done.practice && done.exam) e.append(el('p', '', `Practice ${pct(done.practice.me.win / N)}, exam ${pct(done.exam.me.win / N)}.`)); box.append(e, el('h3', '', done.last === 'practice' ? 'Matches won, practice markets' : 'Matches won, exam markets'), bars(r)); } return box;
  }

  const draw = () => { job++; const y = ui.$('box').scrollTop; ui.sheet(() => { const tabs = el('div', 'tabs'); for (const k of ['Build', 'Python', 'Test']) tabs.append(btn(k, () => { tab = k; draw(); ui.$('box').scrollTop = 0; }, k === tab ? 'on' : '')); const row = el('div', 'row'); row.append(btn(`Play it in ${season(where[0]).matches[where[1]].name}`, () => o.play(...where), 'go'), btn('Lobby', o.home)); return [el('h2', '', `${L().name}, your bot`), tabs, tab === 'Build' ? build() : tab === 'Python' ? code() : test(), row]; }, 'result lab'); ui.$('box').scrollTop = y; };
  W.open = (n, i, at = null) => { if (at) tab = at; where = [n, i]; W.on = true; o.show(L()); o.emote(L().seat); draw(); }; W.close = () => { job++; W.on = false; }; return W;
}
