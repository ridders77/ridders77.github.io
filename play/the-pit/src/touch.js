// Phones and tablets: a thumbstick, buttons and a number pad beside the picture.
//
// Every screen already says which keys it listens to, in the little key chips along the bottom. On a touch screen those chips are not
// drawn: they are written down here (TOUCH.chip), and turned into big buttons in the empty strips left and right of the picture. A button
// presses the same key that a keyboard would, so no screen needs to know which of the two you are using.
//
// All the numbers here are CSS pixels, in a frame that is always wider than it is tall. A phone held upright gets the whole page turned
// on its side, so you turn the phone and it is the right way up, even with the phone's own rotation switched off.
const ARROWS = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' };
const CODES = { ENTER: 'Enter', SPACE: 'Space', TAB: 'Tab', BACKSPACE: 'Backspace', LEFT: ARROWS.L, RIGHT: ARROWS.R, UP: ARROWS.U, DOWN: ARROWS.D };
const PAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'DEL'];
const SIGNS = { '.': 'Period', '-': 'Minus', '/': 'Slash', DEL: 'Backspace' };
const SAME = { '< >': 'LEFT RIGHT', 'W S': 'UP DOWN' };
const codeOf = k => CODES[k] || SIGNS[k] || (/^\d$/.test(k) ? 'Digit' + k : /^[A-Z]$/.test(k) ? 'Key' + k : null);

/** What the other files see. on: somebody is using their fingers. stick: how far the thumbstick is pushed, each way from -1 to 1. */
export const TOUCH = {
  on: false, stick: [0, 0], list: [], used: false,
  /** Forget what this picture asked for, ready for the next one. */
  clear() { TOUCH.list = []; },
  /** A key and what it does. True if it became a button, so it need not be drawn. side: 'left' for the left thumb. */
  chip(k, label = '', side) { if (TOUCH.on) { TOUCH.list.push({ k: SAME[k] || String(k).replace(' - ', '-'), label: String(label), side }); TOUCH.used = true; } return TOUCH.on; },
  /** Two buttons for one number: less and more, or one way and the other. side: which strip it goes in. glyph: 'sign', 'updown' or 'sides'. */
  pair(label, less, more, { side = 'left', glyph = 'sign' } = {}) { if (TOUCH.on) { TOUCH.list.push({ pair: [less, more], label, side, glyph }); TOUCH.used = true; } return TOUCH.on; },
  stickOn() { if (TOUCH.on) TOUCH.list.push({ stick: true }); },
};

// ---------- words. A few lines tell you which key to press; with no keys they have to say something else.
const WORDS = [
  [/PRESS ENTER|CLICK TO COME IN/, 'TAP TO COME IN'], [/NO SOUND YET\. PRESS ANY KEY\./, 'NO SOUND YET. TAP ANYWHERE.'], [/THERE\. ENTER/, 'THERE. SEND IT'],
  [/ENTER: SKIP/, 'TAP: SKIP'], [/ENTER: |SPACE: /, ''], [/(YOU ARE (IN|OUT)\.)  X: (IN|OUT)/, '$1'], [/X: PULL IT/, 'PULL IT!'], [/Then you press SPACE, and you are out\./, 'Then you press OUT, and you are out.'],
  [/When they agree again, come back\. SPACE again,/, 'When they agree again, come back. Same button,'], [/press SPACE when you cross it/, 'press the button when you cross it'],
  // the trading floor's lessons
  [/Press 2 to buy now,/, 'Tap BUY NOW,'], [/Press D to sell there\./, 'Tap ASK to sell.'], [/ENTER, and watch/, 'NEXT, and watch'], [/ENTER puts you/, 'NEXT puts you'], [/Press X to pull it\./, 'Tap PULL.'], [/ENTER to open\./, 'NEXT to open.'],
  [/Press S to SELL/, 'Tap SELL'], [/Press ENTER to close/, 'Tap NEXT to close'], [/press ENTER to go/, 'tap BOTH to go'],
  // the arcade's, the Glass Jaw's, and one line here and there. What is typed out letter by letter must not get longer.
  [/PRESS UP TO SWAP IT WITH THE ONE IN YOUR POCKET\./, 'TAP POCKET TO SWAP IT.'], [/CHEAP: PRESS 2\./, 'CHEAP: TAP IT.'], [/TYPE IT, THEN ENTER\./, 'TYPE IT.'], [/then Enter, before/, 'then HIT, before'],
  [/Press 1, 2, 3 or 4\. One key, no taking/, 'Tap one. No taking'], [/ S skips\./, ''], [/^S: SKIP$/, 'SKIP'], [/Flip it: that's ENTER\./, 'Flip it.'], [/ Same job, one more key: 1, 2 or 3\./, ' Same job.'], [/ENTER to hear/, 'Tap to hear'],
  [/then Enter\./, 'then PUSH.'], [/then press Enter\./, 'then PUSH.'], [/ENTER lifts them up\./, 'Then lift them.'], [/Press ENTER and touch nothing\./, 'Leave it.'], [/SPACE takes it\./, 'Tap to take it.'], [/from me: SPACE\./, 'from me: tap.'], [/SPACE buys/, 'a tap buys'], [/: LEFT OR RIGHT$/, ''],
  [/Press ENTER, and watch/, 'Press the button, and watch'], [/ARROWS TO BROWSE, ENTER TO BUY\./, 'TAP ONE TO LOOK, TAP AGAIN TO BUY.'],
];
const said = new Map();
/** The same words, for somebody without a keyboard. */
export function phone(s) {
  if (!TOUCH.on) return s; let out = said.get(s); if (out !== undefined) return out;
  out = s; for (const [from, to] of WORDS) out = out.replace(from, to);
  if (said.size > 3000) said.clear(); said.set(s, out); return out;
}

const CSS = `
.tc{position:absolute;z-index:3;box-sizing:border-box;margin:0;padding:0 2px;border:2px solid #6a5c8e;border-radius:10px;background:rgba(24,17,40,.92);color:#efe6ff;font:18px/1 "Jersey 20",monospace;letter-spacing:.3px;text-transform:uppercase;display:grid;place-items:center;text-align:center;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overflow:hidden}
.tc.ok{background:#b3223c;border-color:#ffcf4a;color:#fff6e0;font-size:24px}
.tc.small{background:rgba(24,17,40,.75);border-color:#4b4362;color:#cdbff2;font-size:16px}
.tc.pick{background:#30433f;border-color:#8fb0a6;font-size:22px}
.tc.num{font-size:28px;background:rgba(48,37,76,.95)}
.tc.down{background:#ffcf4a;color:#2a1030;border-color:#fff2b0}
.tc i{display:block;width:min(20px,60%);height:20px;background:currentColor}
.tc .U{clip-path:polygon(50% 10%,100% 90%,0 90%)}.tc .D{clip-path:polygon(0 10%,100% 10%,50% 90%)}.tc .L{clip-path:polygon(90% 0,90% 100%,10% 50%)}.tc .R{clip-path:polygon(10% 0,90% 50%,10% 100%)}
.tc .less{height:5px}.tc .more{clip-path:polygon(38% 0,62% 0,62% 38%,100% 38%,100% 62%,62% 62%,62% 100%,38% 100%,38% 62%,0 62%,0 38%,38% 38%)}
.tl{position:absolute;z-index:3;margin:0;color:#ffe06a;font:16px/16px "Jersey 20",monospace;text-transform:uppercase;text-align:center;white-space:nowrap;pointer-events:none}
.ts{position:absolute;z-index:3;touch-action:none;border-radius:50%;border:2px solid #6a5c8e;background:rgba(24,17,40,.7)}
.ts b{position:absolute;left:50%;top:50%;width:46%;height:46%;margin:-23% 0 0 -23%;border-radius:50%;background:#ffcf4a;box-shadow:0 3px 0 #8f5a14;pointer-events:none}
#turn{position:fixed;inset:0;z-index:9;display:grid;place-content:center;justify-items:center;gap:26px;padding:28px;background:#0b0816;color:#fff6e0;font:30px/1.15 "Jersey 20",monospace;text-align:center;touch-action:none;user-select:none;-webkit-user-select:none}
#turn b{font:400 44px/1 "Jersey 20",monospace;color:#ffcf4a}
#turn span{max-width:15em}
#turn small{font-size:21px;color:#b9a8e8;border:2px solid #6a5c8e;border-radius:10px;padding:12px 18px}
#turn i{width:58px;height:104px;border:6px solid #ffcf4a;border-radius:12px;box-sizing:border-box;animation:turn 2.4s ease-in-out infinite}
@keyframes turn{0%,20%{transform:none}55%,100%{transform:rotate(-90deg)}}
@media (prefers-reduced-motion:reduce){#turn i{animation:none;transform:rotate(-90deg)}}
#edges{position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}`;

/** The buttons themselves. press(code, repeat) and release(code) are the keyboard's own two doors. */
export function createTouch({ press, release, wake }) {
  let nodes = new Map(), frame = null, turned = false, edges = null, shown = '', sheet = null, upright = false; // sheet: 'turn your phone'. upright: they tapped it away
  const down = new Map(); // element -> { code, timer }
  function start() {
    if (edges) return;
    document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); edges = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'edges' }));
    addEventListener('contextmenu', e => { if (TOUCH.on) e.preventDefault(); });
  }
  /** Let go of one button, or of all of them. */
  function up(el) { const d = down.get(el); if (!d) return; clearTimeout(d.timer); down.delete(el); el.classList.remove('down'); release(d.code); }
  function letGo() { for (const el of [...down.keys()]) up(el); TOUCH.stick = [0, 0]; }
  function push(el) {
    const code = el.code; if (!code || down.has(el)) return; el.classList.add('down'); navigator.vibrate?.(8);
    const d = { code, timer: 0 }, again = () => { press(code, true); d.timer = setTimeout(again, 75); }; down.set(el, d); wake(); press(code, false);
    if (el.repeats) d.timer = setTimeout(again, 380); // held down, a key repeats: so does a button
  }
  function button(id) {
    const el = document.createElement('button'); el.type = 'button'; el.tabIndex = -1; el.id = id;
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); push(el); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, () => up(el));
    return document.body.appendChild(el);
  }
  function stick(id) {
    const el = document.createElement('div'), knob = el.appendChild(document.createElement('b')); el.id = id; el.className = 'ts'; let finger = null;
    const move = e => { const [x, y] = at(e), r = el.box[2] / 2, dx = (x - el.box[0] - r) / r, dy = (y - el.box[1] - r) / r, d = Math.hypot(dx, dy), k = d > .8 ? .8 / d : 1; knob.style.transform = `translate(${dx * k * 110}%,${dy * k * 110}%)`; TOUCH.stick = d < .18 ? [0, 0] : [dx / Math.max(d, .7), dy / Math.max(d, .7)]; };
    const off = e => { if (e.pointerId !== finger) return; finger = null; TOUCH.stick = [0, 0]; knob.style.transform = ''; };
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); wake(); finger = e.pointerId; el.setPointerCapture?.(finger); move(e); });
    el.addEventListener('pointermove', e => { if (e.pointerId === finger) move(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, off);
    return document.body.appendChild(el);
  }
  /** Where a finger is, in the frame's own pixels. */
  const at = e => (turned ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]);

  /** The website puts a yellow bar across the top in recruiter mode. It arrives after the first picture. */
  const barHigh = () => document.getElementById('recruiter')?.offsetHeight || 0;
  /** Held upright: ask them to turn it, and stop the clock meanwhile. A tap goes on regardless, for a phone whose rotation is locked. */
  function askToTurn() {
    if (!turned) upright = false; const want = turned && !upright; if (want === !!sheet) return;
    if (!want) { sheet.remove(); sheet = null; return; }
    sheet = document.documentElement.appendChild(Object.assign(document.createElement('div'), { id: 'turn', innerHTML: '<b>THE PIT</b><i></i><span>Turn your phone sideways to play</span><small>Rotation locked? Tap, then turn it</small>' }));
    sheet.addEventListener('pointerup', e => { e.preventDefault(); upright = true; askToTurn(); }); letGo();
  }
  /** Turn the page if the phone is upright, and say how much room there is: { w, h, l, r } with l and r the parts a camera hole covers. */
  function room() {
    start(); const W = innerWidth, H = innerHeight, b = document.body.style, was = turned; turned = H > W; if (was !== turned) letGo(); askToTurn();
    Object.assign(b, turned ? { position: 'fixed', left: W + 'px', top: 0, width: H + 'px', height: W + 'px', transformOrigin: '0 0', transform: 'rotate(90deg)' } : { position: 'fixed', left: 0, top: 0, width: W + 'px', height: H + 'px', transform: '' });
    const s = getComputedStyle(edges), px = k => parseFloat(s['padding' + k]) || 0, bar = barHigh();
    return { w: turned ? H : W, h: (turned ? W : H) - bar, top: bar, l: turned ? px('Top') : px('Left'), r: turned ? px('Bottom') : px('Right') };
  }
  /** The picture: as big as fits with a strip for each thumb. With the number pad out, both strips are on the right. */
  function place(ratio, pad) {
    const o = room(), wide = o.w - o.l - o.r, strip = Math.max(66, Math.min(112, wide * .115)), w = Math.min(o.h * ratio, wide - strip * 2), h = w / ratio;
    frame = { ...o, pic: { x: pad ? o.l : o.l + (wide - w) / 2, y: o.top + (o.h - h) / 2, w, h }, pad }; shown = ''; return frame.pic;
  }

  /** What to put beside the picture, from what the screen asked for. Each: { id, kind, box, code, ... }. */
  function plan(list) {
    const f = frame, p = f.pic, G = 6, out = [], pads = list.filter(c => /^0-9/.test(c.k || '')), chips = list.filter(c => c.k && !/^0-9/.test(c.k)), ends = f.top + f.h - G;
    const left = { x: f.pad ? f.l + G : Math.max(G, f.l * .6), w: 0 }, right = { x: p.x + p.w + G, w: 0 }; left.w = p.x - G - left.x; right.w = f.w - Math.max(G, f.r * .6) - right.x;
    const find = k => chips.find(c => c.k === k), go = find('ENTER') || find('SPACE'), quit = find('Q'), pairs = list.filter(c => c.pair);
    for (const c of chips) { // the arrow keys, two at a time
      const both = c.k === 'ARROWS' || (c.k === 'UP DOWN LEFT RIGHT'); if (both || c.k === 'UP DOWN') pairs.push({ pair: [ARROWS.U, ARROWS.D], label: both ? '' : c.label, side: 'left', glyph: 'updown' });
      if (both || c.k === 'LEFT RIGHT') pairs.push({ pair: [ARROWS.L, ARROWS.R], label: c.label, side: 'left', glyph: 'sides' });
    }
    const top = f.top + G, menu = 38; out.push({ id: 't-quit', cls: 'small', code: 'KeyQ', label: quit?.label || (list.some(c => c.title) ? '' : 'MENU'), box: [right.x, top, right.w, menu] }); if (!out[0].label) out.pop();
    const all = chips.filter(c => c !== go && c !== quit && codeOf(c.k) && !(pads.length && (SIGNS[c.k] || c.k === 'BACKSPACE'))), digit = c => /^\d$/.test(c.k);
    const two = !pads.length && find('LEFT') && find('RIGHT'), mine = all.filter(c => c.side === 'left' && !pads.length); // two: one answer under each thumb. mine: extra buttons for the left thumb
    const rest = all.filter(c => !mine.includes(c) && !(two && (c.k === 'LEFT' || c.k === 'RIGHT'))).sort((a, b) => (digit(a) && digit(b) ? b.k - a.k : 0)); // they stack from the bottom up, and 1 belongs on top
    if (pads.length) {
      const signs = ['-', '/'].filter(s => pads[0].k.slice(3).includes(s) || find(s)), cols = 3, extra = [...signs, ...rest], rows = extra.length > 1 ? 6 : 5;
      const y0 = top + menu + G, bw = (right.w - G * 2) / 3, bh = Math.min(62, (ends - y0 - G * (rows - 1)) / rows), y1 = ends - rows * bh - (rows - 1) * G, cell = (i, j, n = 1) => [right.x + i * (bw + G), y1 + j * (bh + G), bw * n + G * (n - 1), bh];
      PAD.forEach((s, i) => out.push({ id: 't-n' + i, cls: 'num', code: codeOf(s), label: s, repeats: s === 'DEL', box: cell(i % cols, Math.floor(i / cols)) }));
      const n = extra.length; extra.forEach((c, i) => { const s = typeof c === 'string', two = rows > 5; out.push({ id: 't-x' + (s ? c : c.k), cls: s ? 'num' : '', code: codeOf(s ? c : c.k), label: s ? c : c.label || c.k, box: two ? [right.x + i * (right.w + G) / n, y1 + 4 * (bh + G), (right.w + G) / n - G, bh] : cell(i, 4) }); });
      if (go) out.push({ id: 't-ok', cls: 'ok', code: codeOf(go.k), label: go.label, box: rows > 5 ? cell(0, 5, 3) : cell(n, 4, 3 - n) }); return out;
    }
    if (list.some(c => c.stick)) { const d = Math.min(left.w, 132, f.h * .42); out.push({ id: 't-stick', kind: 'stick', box: [left.x + (left.w - d) / 2, ends - d - f.h * .06, d, d] }); }
    // right strip, from the bottom up: the big button, any others, then a pair that belongs to this thumb
    let y = ends; const big = Math.min(92, f.h * .27); if (go) { y -= big; out.push({ id: 't-ok', cls: 'ok', code: codeOf(go.k), label: go.label, box: [right.x, y, right.w, big] }); y -= G; }
    let yl = ends; if (two) for (const [k, s] of [['LEFT', left], ['RIGHT', right]]) { const h = Math.min(74, f.h * .22), b = (s === left ? yl : y) - h; out.push({ id: 't-x' + k, cls: 'pick', code: codeOf(k), label: find(k).label || k, repeats: true, box: [s.x, b, s.w, h] }); if (s === left) yl = b - G; else y = b - G; }
    const spare = y - (top + menu + G) - pairs.filter(q => q.side === 'right').length * 70, bh = Math.min(go ? 50 : 70, spare / Math.max(1, rest.length) - G); for (const c of rest) { y -= bh; out.push({ id: 't-x' + c.k, code: codeOf(c.k), label: c.label || c.k, box: [right.x, y, right.w, bh] }); y -= G; }
    for (const q of [...pairs].reverse()) {
      const s = q.side === 'right' ? right : left, n = pairs.filter(o => o.side === q.side).length, bw = (s.w - G) / 2, tall = q.glyph === 'updown' && n < 3, h = tall ? Math.min(66, f.h * .2) : Math.min(54, (f.h - 30) / n - 24), all = (tall ? h * 2 + G : h) + (q.label ? 19 : 0); let b = q.side === 'right' ? y : yl; b -= all;
      if (q.label) out.push({ id: 't-l' + q.pair[0], kind: 'label', label: q.label, box: [s.x, b, s.w, 16] }); const y2 = b + (q.label ? 19 : 0), g = { sign: ['less', 'more'], updown: ['U', 'D'], sides: ['L', 'R'] }[q.glyph];
      q.pair.forEach((code, i) => out.push({ id: 't-' + code, code, glyph: g[i], repeats: true, box: tall ? [s.x, y2 + i * (h + G), s.w, h] : [s.x + i * (bw + G), y2, bw, h] })); b -= G + 2; if (q.side === 'right') y = b; else yl = b;
    }
    for (const c of [...mine].reverse()) { yl -= 44; out.push({ id: 't-x' + c.k, code: codeOf(c.k), label: c.label || c.k, box: [left.x, yl, left.w, 44] }); yl -= G; }
    return out;
  }
  const wantsPad = list => list.some(c => /^0-9/.test(c.k || ''));
  /** Bring the buttons in line with what was asked for. A button that stays keeps its element, so a finger resting on it is not dropped. */
  function show(list) {
    if (!frame) return; const sig = JSON.stringify(list); if (sig === shown) return; shown = sig;
    const next = new Map(); if (TOUCH.on && list.length) for (const b of plan(list)) {
      const el = nodes.get(b.id) || (b.kind === 'stick' ? stick(b.id) : b.kind === 'label' ? document.body.appendChild(Object.assign(document.createElement('p'), { id: b.id })) : button(b.id)); nodes.delete(b.id); next.set(b.id, el);
      const [x, y, w, h] = b.box; el.box = b.box; Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
      if (b.kind === 'stick') continue; if (b.kind !== 'label') { el.code = b.code; el.repeats = b.repeats; el.className = `tc ${b.cls || ''}${down.has(el) ? ' down' : ''}`; } else el.className = 'tl';
      if (b.glyph) { if (el.firstElementChild?.className !== b.glyph) { el.textContent = ''; el.appendChild(Object.assign(document.createElement('i'), { className: b.glyph })); } el.setAttribute('aria-label', b.code); }
      else { if (el.textContent !== b.label) el.textContent = b.label; const longest = Math.max(...b.label.split(' ').map(s => s.length)), full = b.cls === 'ok' ? 24 : b.cls === 'pick' ? 22 : b.cls === 'num' ? 28 : 18; el.style.fontSize = Math.max(b.kind === 'label' ? 12 : 10, Math.min(full, (w - 12) / (Math.max(longest, b.kind === 'label' ? b.label.length : 0) * .43))) + 'px'; for (let n = parseFloat(el.style.fontSize); b.kind !== 'label' && n > 9 && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth);) el.style.fontSize = (n -= 1) + 'px'; }
    }
    for (const el of nodes.values()) { up(el); if (el.className === 'ts') TOUCH.stick = [0, 0]; el.remove(); } nodes = next;
  }
  return { place, show, at, moved: () => frame && frame.top !== barHigh(), letGo, wantsPad, start, get frame() { return frame; }, get turned() { return turned; }, get waiting() { return !!sheet; },
    /** Back to a keyboard: put the page as it was. */
    stop() { letGo(); sheet?.remove(); sheet = null; for (const el of nodes.values()) el.remove(); nodes = new Map(); frame = null; shown = ''; turned = false; document.body.removeAttribute('style'); } };
}
