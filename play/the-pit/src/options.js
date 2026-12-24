// THE OPTIONS RACK. Max Drawdown teaches options from nothing in six short stations, each opened by clearing the one before.
// The maths is in options-rules.js. This file is the room, the lessons and the games. People stand on the left, the board is on the right.
import { THREE, T, tex, beam as shaft, mat, box, plane, cyl, ball, torus, limb, group, sun, point, specks, cam, bake, pool, lerp, clamp, OL } from './kit.js';
import { make } from './cast.js';
import { neon, bag } from './props.js';
import { text, width, wrap, rect, dark, ticket, tape, key, bubble, die, C } from './hud.js';
import { TOUCH } from './touch.js';
import * as M from './options-rules.js';

const B = { x: 140, y: 20, w: 254, h: 176 }, MID = B.x + B.w / 2;                    // the board
const COL = { line: '#ffcf4a', dim: '#a99fce', white: '#fff4dc', good: '#5aeb98', bad: '#ff7a6a', teal: '#4ff0d0', shade: '#5a4aa8',
  axis: '#6b6090' };
const GOLD = ['#fffbe0', '#ffe06a', '#ff9a3a'], PASS = .6, LETTERS = 46;
const signed = v => (v > 0 ? '+' : v < 0 ? '-' : '') + M.show(Math.abs(v));

// ---------- Max's safety workshop: everything is padded, striped, labelled and tied to something else
const brolly = (col, x, y, z, r = .5, rot = [0, 0, 0]) => { // an open umbrella
  const g = OL(group(cyl(.02, r, .3, 8, mat(col, { side: THREE.DoubleSide }), 0, 0, 0), limb([0, .22, 0], [0, -.75, 0], .02, .02, '#e9e4d6', 5), torus(.07, .02, '#e9e4d6', .07, -.75, 0, [0, 0, Math.PI], 6, Math.PI)));
  g.position.set(x, y, z); g.rotation.set(...rot); return g;
};
function buildRoom() {
  const fixed = new THREE.Group(), floor = mat('#fff', { map: T.concrete(['#6a6048', '#746a50', '#605640']) });
  const tin = tex(32, 32, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = ['#2a566a', '#34667c', '#264c60', '#183646'][i % 4]; x.fillRect(i * 4, 0, 4, h); } x.fillStyle = 'rgba(160,80,30,.35)'; x.fillRect(5, 20, 3, 9); x.fillRect(21, 3, 2, 7); }, 1.8, 1.8);
  const hazard = tex(16, 16, (x, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { x.fillStyle = (i + j) % 16 < 8 ? '#ffc02a' : '#1d1826'; x.fillRect(i, j, 1, 1); } }, .55, .55);
  const wall = mat('#fff', { map: tin }), tape = mat('#fff', { map: hazard }), iron = '#2c3038';
  fixed.add(plane(20, 12, wall, 0, 4, -2.2), plane(20, 12, floor, 0, 0, 2, [-Math.PI / 2, 0, 0]), box(20, .24, .08, tape, 0, .95, -2.12), box(4.6, .02, .16, tape, -4.1, .012, 1.35), box(.16, .02, 3, tape, -1.72, .012, 0));
  // the payoff board and its frame: the overlay draws on it
  fixed.add(box(8.3, 5.9, .2, '#15121e', 2.1, 2.02, -2.05), box(.2, 6, .24, tape, -2.03, 2, -1.96));
  const nail = [['#e2374f', -5.9, 3.0], ['#ffb627', -5.35, 3.25], ['#3a7ae0', -2.55, 3.1]];
  nail.forEach(([c, x, y], i) => { // harnesses on hooks, one for each day he goes outside
    fixed.add(OL(group(torus(.2, .045, c, x, y - .35, -1.95, [0, 0, 0], 9), torus(.16, .045, c, x - .13, y - .85, -1.95, [0, 0, .3], 9), torus(.16, .045, c, x + .13, y - .85, -1.95, [0, 0, -.3], 9), box(.12, .12, .1, '#c9ccd8', x, y - .58, -1.93), limb([x, y, -1.95], [x, y - .15, -1.95], .03, .03, '#c9ccd8', 5))));
  });
  // tool chest, cones, crash mats
  fixed.add(OL(group(box(1.2, .8, .6, '#a8323e', -5.75, .5, -1.6), ...[.3, .5, .7].map(y => box(1, .04, .05, '#f0e6cc', -5.75, y, -1.28)), box(.7, .07, .5, '#c9ccd8', -5.75, .94, -1.6), ...[0, 1, 2].map(i => cyl(.17, .2, .13, 9, ['#ffc02a', '#fffaf0', '#ff7a2a'][i], -6 + i * .02, 1.06 + i * .13, -1.55)))));
  for (const [x, z, k] of [[-5.9, 1.9, 1.25], [-1.95, 1.75, 1]]) fixed.add(OL(group(box(.5 * k, .05, .5 * k, '#1d1826', x, .03, z), cyl(.05 * k, .19 * k, .6 * k, 9, '#ff6a2a', x, .34 * k, z), cyl(.1 * k, .14 * k, .13 * k, 9, '#fff4dc', x, .4 * k, z))));
  for (let i = 0; i < 3; i++) fixed.add(OL(box(1.5, .2, .6, ['#3a7ae0', '#e2374f', '#2f8a6a'][i], -2.75, .11 + i * .21, -1.65)));
  // the rope across the roof, with its safety net and a queue of umbrellas
  fixed.add(limb([-6.6, 4.3, -1], [-2, 4.2, -1], .035, .035, '#e8c890', 5), box(.3, .3, .5, tape, -6.3, 4.4, -1.1));
  for (let i = 0; i < 9; i++) fixed.add(limb([-6.2 + i * .5, 3.85, -1.7], [-5.95 + i * .5, 3.55, -.7], .012, .012, '#cfd4e0', 3), limb([-5.95 + i * .5, 3.8, -1.7], [-6.2 + i * .5, 3.55, -.7], .012, .012, '#cfd4e0', 3));
  fixed.add(brolly('#e2374f', -4.95, 3.55, -1.6, .42, [.5, 0, .2]), limb([-3.85, 6, -1.2], [-3.85, 4.2, -1.2], .02, .02, iron, 4));
  return bake(fixed);
}
/** Light bulbs round the edge of the board, in two sets that take turns. */
function bulbs() {
  const spots = []; for (let x = -1.7; x < 6.1; x += .52) spots.push([x, 4.84]); for (let y = 4.4; y > -.3; y -= .52) spots.push([-1.96, y]);
  return [0, 1].map(k => bake(group(spots.filter((_, i) => i % 2 === k).map(([x, y]) => cyl(.075, .075, .08, 7, mat('#ffcf6a', { glow: 1.7 }), x, y, -1.8, [Math.PI / 2, 0, 0])))));
}

// ---------- the board is a wall of light bulbs. Unlit ones are painted once; lit ones are small glowing stamps on top.
const PITCH = 6, LAMP = { gold: ['#ffd76a', '255,150,30'], purple: ['#c0a8ff', '120,80,255'], green: ['#8dffbe', '30,220,120'], red: ['#ff9a8c', '255,50,60'],
  amber: ['#ffc45a', '240,130,20'] };
const lampArt = {};
let boardArt = null;
/** A bulb with its glow, drawn once for each colour. big: the brighter ones along a line. */
function lampOf(name, big) {
  const id = name + (big ? 1 : 0); if (lampArt[id]) return lampArt[id];
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), [core, glow] = LAMP[name], g = x.createRadialGradient(16, 16, 1, 16, 16, big ? 16 : 10);
  g.addColorStop(0, `rgba(${glow},${big ? .55 : .42})`); g.addColorStop(1, `rgba(${glow},0)`); x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  if (!big) { x.fillStyle = core; x.fillRect(13, 14, 6, 4); x.fillRect(14, 13, 4, 6); x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(14, 14, 2, 2); }
  return (lampArt[id] = c);
}
function paintBoard() {
  const c = document.createElement('canvas'); c.width = B.w * 2; c.height = B.h * 2; const x = c.getContext('2d'); x.scale(2, 2);
  const g = x.createRadialGradient(B.w / 2, B.h * .4, 10, B.w / 2, B.h * .4, B.w * .7); g.addColorStop(0, '#1b1230'); g.addColorStop(1, '#0a0713'); x.fillStyle = g; x.fillRect(0, 0, B.w, B.h);
  for (let Y = PITCH; Y < B.h - 3; Y += PITCH) for (let X = 7; X < B.w - 4; X += PITCH) { x.fillStyle = '#0a0612'; x.fillRect(X - 1, Y - 1, 3, 3); x.fillStyle = '#2b2040'; x.fillRect(X, Y, 1.5, 1.5); }
  for (const [X, Y, w, h, col] of [[0, 0, B.w, 3, '#6a4a2a'], [0, B.h - 3, B.w, 3, '#3a2618'], [0, 0, 3, B.h, '#553a22'], [B.w - 3, 0, 3, B.h, '#46301c'], [0, 0, B.w, 1, '#c98a4a'], [3, 3, B.w - 6, 1, '#05030a']]) { x.fillStyle = col; x.fillRect(X, Y, w, h); }
  return c;
}
/** Black glass behind small print, so the unlit bulbs never sit under the letters. */
const glass = (x, X, Y, w, h, a = .82) => rect(x, `rgba(12,8,22,${a})`, X, Y, w, h);

/** A spare hard hat. */
const helmet = col => OL(bake(group(ball(.3, col, 0, 0, 0, [1.05, .72, 1.15], 10, 6), box(.1, .1, .6, '#fff4dc', 0, .17, 0), cyl(.38, .4, .05, 12, col, 0, -.03, .05))));

export function createOptions(ctx, args = {}) {
  const { sfx } = ctx, scene = new THREE.Scene(), camera = cam(30, [0, 2, 11], [0, 1.9, 0]), hot = [], home = camera.position.clone();
  scene.fog = new THREE.Fog('#10242a', 13, 26); scene.add(buildRoom());
  const lights = bulbs(), walker = brolly('#ffb627', -4, 5, -1, .3); scene.add(...lights, walker); // the spare umbrella that lives on the rope
  const max = make('max', { pose: 'idle' }), hero = make(ctx.hero, { pose: 'guard' });
  max.root.position.set(-4.65, 0, -.5); max.root.rotation.y = .55; hero.root.position.set(-2.35, 0, .1); hero.root.rotation.y = -1.25;
  const sack = group(bag('#a8323e', 1.3, -2.9, 0)); sack.position.set(-3.45, 3.7, -.35);
  const plank = group(box(2.1, .1, .5, '#c98a4a', 0, .05, 0), box(.1, .14, .5, '#e2374f', -1.03, .07, 0),
    box(.1, .14, .5, '#3a7ae0', 1.03, .07, 0));
  const stand = group(cyl(.05, .4, .36, 4, '#4a4a5e', 0, .18, 0)), beam = group(OL(plank), OL(stand)); plank.position.y = .36;
  beam.position.set(-3, 0, .25); beam.visible = false;
  const sign = neon('MIND OUT', '#ff9a4a', 2, .42, 66); sign.position.set(-4.09, 2.75, -2.05);
  scene.add(max.root, hero.root, sack, beam, sign, new THREE.HemisphereLight('#5a90c0', '#4a3020', 1.6),
    sun('#ffd8a0', 2.3, [-4, 9, 11], [-2, 0, -1], 8, 1024),
    point('#ffa83a', 15, -4.1, 3.9, 1.2), point('#ffb62a', 10, -1.2, 2.6, -.6), point('#2fd0e0', 30, -6.4, 1.4, 1.6), pool(-3.4, .03, .1, 2, '#ffd27a', .5), shaft([-3.6, 5.4, 0], [-3.5, 0, .1], .3, 1.9, '#ffd27a', .07),
    specks(22, [-5.4, -1.6, .3, 4.4, -1, 2], ['#ffe9b0', '#ff9ac8', '#8fe8ff'], .035, .7));

  // the audit's three chances: spare hats on top of Max's hat. A mistake knocks one off; passing throws the rest away
  const hats = ['#e2374f', '#3a7ae0', '#fffaf0'].map(c => { const h = helmet(c); h.visible = false; h.userData.fly = null; scene.add(h); return h; }), headSpot = new THREE.Vector3();
  const flyHat = (h, side = -1) => { if (h.visible && !h.userData.fly) h.userData.fly = { x: side * 1.1, y: 4.2, r: 0 }; };
  function moveHats(dt) {
    max.headAt(headSpot); hats.forEach((h, i) => {
      const f = h.userData.fly; if (!h.visible) return;
      if (!f) { h.position.set(headSpot.x + Math.sin(age * 2 + i) * .012 * i, headSpot.y + .52 + i * .2, headSpot.z); h.rotation.set(0, max.root.rotation.y, Math.sin(age * 1.7 + i) * .03 * (i + 1)); return; }
      f.y -= 9 * dt; h.position.x += f.x * dt; h.position.y += f.y * dt; h.position.z += .1 * dt; h.rotation.z += f.x * -5 * dt; h.rotation.x += 3 * dt;
      if (h.position.y < .16) { h.position.y = .16; if (Math.abs(f.y) > 1.2) { f.y *= -.45; f.x *= .6; sfx('block', { vol: .35 }); } else { h.rotation.x = h.rotation.z = 0; f.x = f.y = 0; } }
    });
  }

  // ---------- what this player has done here before
  const room = () => ctx.save.data.rooms?.options || {};
  const mark = i => room()['s' + i] || {};                                                  // { best, lvl, met }
  const keep = (i, change) => ctx.save.put({ rooms: { ...ctx.save.data.rooms,
    options: { ...room(), ['s' + i]: { ...mark(i), ...change } } } });
  const open = i => i === 0 || (mark(i - 1).best || 0) >= PASS;
  const stars = v => (v >= .9 ? 3 : v >= .75 ? 2 : v >= PASS ? 1 : 0);

  let mode = 'path', at = clamp(args.at ?? [1, 2, 3, 4, 5].filter(open).pop() ?? 0, 0, 5), age = 0, r = M.rng(ctx.seed);
  let speech = null, lesson = null, game = null, end = null, shake = 0, swing = 0, swingV = 0, tilt = 0, pops = [];

  // ---------- Max talks, you hit things
  const say = s => { speech = s ? { s, n: 0, t: 0 } : null; };
  const pop = (s, X, Y, col = COL.good, scale = 1) => { pops = pops.filter(p => p.s !== s && (p.X !== X || Math.abs(p.Y - Y) > 12)); pops.push({ s, X, Y, col, scale, t: 0 }); };
  const HITS = { jab: [['wind', .05], ['jab', .09], ['jab', .1]], hook: [['windHook', .09], ['hook', .1], ['hook', .13]],
    heavy: [['windUpper', .14], ['upper', .1], ['upper', .25]] };
  function punch(kind) {
    hero.play(HITS[kind], 'guard'); sfx(kind); swingV -= { jab: 2, hook: 3.4, heavy: 6 }[kind];
    shake = Math.max(shake, { jab: .02, hook: .04, heavy: .09 }[kind]);
    max.play([[kind === 'heavy' ? 'hitBig' : 'hit', .12], [kind === 'heavy' ? 'hitBig' : 'hit', .15]], 'idle'); max.face('ow', .4);
  }
  function fluff() { hero.play([['miss', .16], ['miss', .25]], 'guard'); hero.face('ow', .7); sfx('whiff'); shake = .05;
    max.play([['shrug', .5]], 'idle'); }

  // ---------- drawing on the board
  /** Turn prices and money into places on the board. */
  let shine = 0;
  const chart = (X, Y, w, h, a, b, lo, hi) => ({ X, Y, w, h, a, b, lo, hi, px: s => X + (s - a) / (b - a) * w,
    py: v => Y + h - (v - lo) / (hi - lo) * h });
  function axes(x, c, ticks, f = v => v) {
    for (const s of ticks) { rect(x, '#2c2548', Math.round(c.px(s)), c.Y, 1, c.h);
      text(x, f(s), c.px(s), c.Y + c.h + 9, { col: COL.dim, align: 'center' }); }
    rect(x, COL.axis, c.X, Math.round(c.py(0)), c.w, 1);
  }
  /** A thick chunky line: one little column for each pixel across. */
  function curve(x, c, f, col, { thick = 2, to = c.b, fill, glow = thick > 1 } = {}) {
    let last = null; const zero = c.py(0);
    if (fill || glow) {
      x.save(); x.globalCompositeOperation = 'lighter'; x.imageSmoothingEnabled = false;
      if (fill) for (let X = Math.ceil((c.X - B.x - 7) / PITCH) * PITCH + 7 + B.x; X <= c.X + c.w; X += PITCH) { // every bulb between the line and nothing
        const s = c.a + (c.b - c.a) * (X - c.X) / c.w; if (s > to) break; const v = f(s); if (Number.isNaN(v)) continue; const y = clamp(c.py(v), c.Y, c.Y + c.h);
        for (let Y = Math.ceil((Math.min(y, zero) + 1.5 - B.y) / PITCH) * PITCH + B.y; Y < Math.max(y, zero) - 1; Y += PITCH) {
          x.globalAlpha = .62 + .3 * Math.sin(shine * 2.1 + X * .13 + Y * .21); x.drawImage(lampOf(typeof fill === 'string' ? fill : fill[v < 0 ? 1 : 0]), X - 7.25, Y - 7.25, 16, 16);
        }
      }
      if (glow) { const name = { [COL.good]: 'green', [COL.bad]: 'red', '#a08cff': 'purple' }[col] || 'gold';
        for (let i = 0; i <= c.w; i += 4) { const s = c.a + (c.b - c.a) * i / c.w; if (s > to) break; const y = c.py(f(s)); if (!(y >= c.Y && y <= c.Y + c.h)) continue;
          x.globalAlpha = .55 + .45 * Math.max(0, Math.sin(i * .09 - shine * 5)); x.drawImage(lampOf(name, true), c.X + i - 8, y - 7, 16, 16); } }
      x.restore();
    }
    for (let i = 0; i <= c.w; i++) {
      const s = c.a + (c.b - c.a) * i / c.w; if (s > to) break;
      const y = Math.round(c.py(f(s))); if (!(y >= c.Y && y <= c.Y + c.h)) { last = null; continue;
        } // off the board, or nothing there yet
      const top = last === null ? y : Math.min(y, last), low = last === null ? y : Math.max(y, last);
      rect(x, col, c.X + i, top, 1, low - top + thick); last = y;
    }
    if (glow) for (let i = 2; i <= c.w; i += 6) { const s = c.a + (c.b - c.a) * i / c.w; if (s > to) break; const y = Math.round(c.py(f(s))); // the bulbs themselves
      if (y >= c.Y && y <= c.Y + c.h) rect(x, Math.sin(i * .09 - shine * 5) > .3 ? '#fffdf0' : '#ffeec0', c.X + i, y, 2, 2); }
  }
  const dot = (x, c, s, v, col) => { const X = Math.round(c.px(s)), Y = Math.round(clamp(c.py(v), c.Y, c.Y + c.h));
    rect(x, '#120c1c', X - 3, Y - 3, 8, 8); rect(x, col, X - 2, Y - 2, 6, 6); };
  /** A small labelled box: C 9.00 and so on. */
  function plate(x, label, value, X, Y, w, col = COL.white) {
    rect(x, '#2a2146', X, Y, w, 26); rect(x, '#493b78', X, Y, w, 1);
    text(x, label, X + w / 2, Y + 10, { col: COL.dim, align: 'center' });
    text(x, value, X + w / 2, Y + 22, { col, align: 'center', f: 'txt' });
  }
  const para = (x, s, X, Y, w, col = COL.white, lh = 12) => { const rows = wrap(s, w);
    rows.forEach((l, i) => text(x, l, X, Y + i * lh, { f: 'txt', col })); return Y + rows.length * lh; };
  /** Key hints along the bottom, each one a button as well. list: [key, label, act] */
  function chips(x, list) {
    let X = 5;
    for (const [k, label, act] of list) {
      if (k && TOUCH.chip(k, label)) continue;
      const w = k ? Math.ceil(width(k) + width(label)) + 19 : Math.ceil(width(label)) + 10;
      dark(x, X, 203, w, 18); const n = k ? key(x, k, X + 4, 206) + 3 : 0; text(x, label, X + n + 5, 215, { col: '#fff' });
      if (act) hot.push({ x: X, y: 203, w, h: 18, act }); X += w + 4;
    }
  }
  const clockBar = (x, k) => { rect(x, '#2a2338', B.x + 6, B.y + 4, B.w - 12, 3);
    rect(x, k < .25 ? COL.bad : COL.teal, B.x + 6, B.y + 4, Math.round((B.w - 12) * k), 3); };
  /** The number being typed, big, with a blinking bar. */
  function entryBox(x, s, Y, t, label) {
    text(x, label, MID - 34, Y + 13, { col: COL.dim, align: 'right' }); rect(x, '#0c0913', MID - 28, Y, 84, 19);
    rect(x, COL.line, MID - 28, Y + 18, 84, 1);
    const w = text(x, s, MID - 22, Y + 14, { f: 'big', col: COL.line });
    if (Math.sin(t * 7) > -.2) rect(x, COL.white, MID - 20 + w, Y + 4, 2, 11);
  }

  // ---------- a lesson: short lines, each with something to look at or slide
  function teach(steps, then, main) { lesson = { steps, i: -1, then, main, d: {} }; mode = 'lesson'; nextStep(); }
  function nextStep() {
    const l = lesson; l.i++;
    if (l.i >= l.steps.length) { lesson = null; say(null); return l.then(); }
    const s = l.steps[l.i]; Object.assign(l.d, { t: 0, moved: 0, open: s.ask !== undefined }, structuredClone(s.set || {})); l.entry = ''; l.phase = 'ask'; l.misses = 0; say(s.say); max.pose(s.pose || 'point', 8);
  }
  /** A question inside a lesson. No clock and no score: two misses and Max does the sum with you. */
  function tryIt() {
    const l = lesson, s = l.steps[l.i], v = M.parse(l.entry); if (Number.isNaN(v)) return void sfx('block', { vol: .4 });
    l.entry = '';
    if (M.right(v, s.ask)) { l.d.open = false; say(`${M.show(s.ask)}. Right.${s.after ? ' ' + s.after : ''}`); sfx('bell'); pop('YES!', 68, 104); if (at !== 4) punch('hook'); else max.pose('cheer', 1); return; }
    fluff(); if (++l.misses > 1) { l.d.open = false; say(`${s.how} That makes ${M.show(s.ask)}.`); } else say(`Not yet. ${s.how}`);
  }
  function slide(d) { const l = lesson, s = l?.steps[l.i].slide; if (!s) return;
    l.d[s[0]] = clamp(l.d[s[0]] + d * (s[3] || 1), s[1], s[2]); l.d.moved = 1;
  sfx('tick', { vol: .35, pitch: .9 + l.d[s[0]] / s[2] * .5 }); }
  const slideKeys = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };

  const umbrella = (x, X, Y, col) => { // strips of cloth and a handle
    rect(x, COL.white, X - 1, Y - 4, 3, 48); rect(x, COL.white, X - 10, Y + 41, 10, 3); rect(x, COL.white, X - 10, Y + 37, 3, 5);
    [[0, 12], [4, 28], [8, 40], [12, 48], [16, 52]].forEach(([y, w]) => rect(x, col, X - w / 2, Y + y, w, 4));
    [-26, -9, 9, 26].forEach(a => rect(x, COL.white, X + a - 1, Y + 18, 2, 4));
  };
  /** The ticket at full size: what a question in a lesson, or the first look at one, is about. */
  const bigStub = (x, d, note) => {
    const put = d.kind === 'P', X = B.x + 24; ticket(x, X, 42, 206, 66, { head: put ? 'PUT OPTION' : 'CALL OPTION', headCol: put ? '#3a5ac0' : C.red, perf: 'lr' });
    text(x, `The right to ${put ? 'SELL' : 'BUY'}`, X + 12, 71, { f: 'txt', col: C.ink }); text(x, 'one umbrella at', X + 12, 84, { f: 'txt', col: C.ink });
    text(x, '10', X + 106, 88, { f: 'big', scale: 2, col: put ? '#3a5ac0' : C.red }); text(x, 'LAST DAY: FRIDAY', X + 12, 102, { col: '#6a5c50' });
    umbrella(x, X + 176, 58, put ? '#5a8ae8' : '#ff5a6a'); if (note) text(x, note, MID, 132, { f: 'txt', col: COL.line, align: 'center' });
  };
  const askStub = (x, d) => { if (!d.open) return payoffView(x, d); bigStub(x, d); [['SHOP PRICE ENDS', d.S], ...(d.profit ? [['YOU PAID', 2]] : [])].forEach(([l, v], i, all) => {
    const X = MID + (i - (all.length - 1) / 2) * 110; text(x, l, X, 126, { col: COL.dim, align: 'center' }); text(x, v, X, 150, { f: 'big', scale: 2, col: GOLD, align: 'center' }); }); };
  const stub = (x, d, Y = 30) => { // the ticket you bought
    ticket(x, B.x + 14, Y, 120, 40, { head: d.kind === 'P' ? 'PUT' : 'CALL', headCol: d.kind === 'P' ? '#3a5ac0' : C.red, perf: 'lr' });
    text(x, `THE RIGHT TO ${d.kind === 'P' ? 'SELL' : 'BUY'}`, B.x + 22, Y + 23, { col: C.ink });
    text(x, 'AT 10', B.x + 22, Y + 34, { col: C.ink });
  };
  const shopView = (x, d) => {
    const wet = d.S > 10; rect(x, '#3a2440', B.x + 40, 30, B.w - 80, 5); for (let i = 0; i < 12; i++) rect(x, i % 2 ? '#e2374f' : '#fff4dc', B.x + 40 + i * 14.5, 35, 14.5, 9 + (i % 2) * 2); // the shop's awning
    x.save(); x.translate(MID, 56); x.scale(1.4, 1.4); umbrella(x, 0, 0, wet ? '#ff5a6a' : '#5a8ae8'); x.restore();
    text(x, wet ? 'STORM' : 'DRY', MID - 74, 88, { f: 'txt', col: wet ? '#8fc4ff' : COL.line, align: 'center' });
    text(x, String(d.S), MID, 156, { f: 'big', scale: 2, col: GOLD, align: 'center' });
    text(x, 'SHOP PRICE', MID, 172, { col: COL.white, align: 'center' });
    if (wet) for (let i = 0; i < 26; i++) rect(x, '#8fc4ff', B.x + 10 + (i * 47) % (B.w - 20),
      26 + (i * 31 + Math.floor(d.t * 160)) % 156, 1, 5);
  };
  function payoffView(x, d) {
    const c = chart(B.x + 24, 84, B.w - 44, 80, 0, 20, d.profit ? -4 : -2, 11), f = s => M.payoff(d.kind, 10, s), v = f(d.S);
    stub(x, d, 26); text(x, `SHOP PRICE ${d.S}`, B.x + 146, 40, { col: COL.white });
    text(x, v ? `USE IT: +${v}` : 'TEAR IT UP: 0', B.x + 146, 54, { col: v ? COL.good : COL.dim });
    if (d.profit) text(x, `PROFIT ${signed(v - 2) || 0}`, B.x + 146, 68, { col: v >= 2 ? COL.good : COL.bad });
    axes(x, c, [0, 5, 10, 15, 20]); d.lo = Math.min(d.lo ?? d.S, d.S); d.hi = Math.max(d.hi ?? d.S, d.S);
    curve(x, c, s => (d.all || (s >= d.lo && s <= d.hi) ? f(s) - (d.profit ? 2 : 0) : NaN), d.profit ? COL.good : COL.line, { thick: 2, fill: ['green', 'red'] });
    if (d.profit) curve(x, c, f, COL.line, { thick: 1 });
    text(x, d.profit ? 'GOLD: PAYOFF. GREEN: PROFIT' : 'WHAT IT PAYS', c.X, c.Y - 4, { col: d.profit ? COL.white : COL.dim }); text(x, 'SHOP PRICE ON THE LAST DAY', MID, 187, { col: COL.dim, align: 'center' });
    dot(x, c, d.S, v, COL.white);
    hot.push({ x: c.X, y: c.Y, w: c.w, h: c.h, act: px => { d.S = Math.round(c.a + (px - c.X) / c.w * 20); d.moved = 1;
      sfx('tick', { vol: .4 }); } });
  }
  const shapeChart = (Y, h, reach = 32) => chart(B.x + 12, Y, B.w - 24, h, 70, 130, -reach, reach);
  const legsView = (x, d) => {
    const c = shapeChart(44, 106); if (d.K) { d.legs = [{ kind: 'C', K: d.K, n: 1 }]; d.title = `LONG CALL ${d.K}`; } text(x, d.open ? d.title : 'PAYOFF (PREMIUMS LEFT OUT)', c.X, 38, { col: COL.dim }); if (!d.open) text(x, 'SHARE PRICE ON THE LAST DAY', MID, 174, { col: COL.dim, align: 'center' }); axes(x, c, M.STRIKES); curve(x, c, s => M.total(d.legs, s), COL.line, { thick: 3, fill: ['green', 'red'] });
    (d.parts || []).forEach((p, i) => curve(x, c, s => M.total([p], s) + (i ? -.6 : .6), ['#ff5a8a', '#4a9aff'][i], { glow: false }));
    if (!d.open) text(x, d.title, MID, 190, { col: COL.white, align: 'center' });
  };
  function bagsView(x, d) { // two portfolios, one height
    text(x, `STOCK ENDS AT ${d.S1}`, MID, 38, { col: COL.white, align: 'center' });
    const call = Math.max(d.S1 - 100, 0), put = Math.max(100 - d.S1, 0), H = v => v * .72;
    [['BAG A: CALL + CASH', [[100, '#5aa86a', 'CASH 100'], [call, '#ffcf4a', `CALL ${call}`]]],
      ['BAG B: PUT + STOCK', [[d.S1, '#5a8ae8', `STOCK ${d.S1}`], [put, '#ff7a9a', `PUT ${put}`]]]]
      .forEach(([name, parts], i) => {
        const X = B.x + 30 + i * 112; let y = 162; text(x, name, X + 41, 176, { col: COL.white, align: 'center' });
        for (const [v, col, label] of parts) { const h = Math.round(H(v)); rect(x, col, X, y - h, 82, h);
          if (h > 9) text(x, label, X + 41, y - h / 2 + 4, { col: C.ink, align: 'center' }); y -= h; }
        text(x, `= ${Math.max(d.S1, 100)}`, X + 41, y - 4, { col: COL.good, align: 'center' });
      });
  }
  // Building it: four pieces, two bags. LEFT puts the piece you are on in bag A, RIGHT in bag B. The board draws what each bag pays.
  const PIECE = [['call', 'CALL 100', '#ffcf4a'], ['put', 'PUT 100', '#ff8aa8'], ['share', 'STOCK', '#7aa4ff'], ['cash', 'CASH 100', '#7ad08a']], BAG_A = COL.line, BAG_B = '#7fe0ff';
  const buildDone = d => M.bagsMatch(d.where) === true;
  function putPiece(d, row, bag) {
    if (buildDone(d)) return; d.row = row; d.where[PIECE[row][0]] = bag; d.t = 0; sfx('lift', { vol: .6, pitch: bag === 'A' ? .9 : 1.1 }); const m = M.bagsMatch(d.where); if (m === null) return;
    if (m === true) { sfx('bell'); punch('hook'); pop('SAME!', 68, 104); say('One line on top of the other. Wherever the share ends, both bags pay the same.'); return; }
    d.wrong = (d.wrong || 0) + 1; sfx('whiff'); d.bad = m.S; say(`Not equal. If the share ends at ${m.S}, A pays ${m.a} and B pays ${m.b}. ${d.wrong > 2 ? 'Cash is a floor of 100. Which piece puts a floor under the share?' : 'Move something.'}`);
  }
  const buildKey = (d, code) => { const v = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code], bag = { ArrowLeft: 'A', KeyA: 'A', ArrowRight: 'B', KeyD: 'B' }[code]; if (v) { d.row = (d.row + v + 4) % 4; sfx('move'); } if (bag) putPiece(d, d.row, bag); return !!(v || bag); };
  const buildView = (x, d) => {
    const c = chart(B.x + 30, 38, B.w - 44, 65, 40, 160, -8, 268), w = bag => s => M.bagWorth(d.where, bag, s), any = b => Object.values(d.where).includes(b), ok = buildDone(d), S = d.bad && !ok ? d.bad : 100 + 55 * Math.sin(d.t * 1.4);
    glass(x, B.x + 5, B.y + 5, B.w - 10, 104, .6); axes(x, c, [60, 80, 100, 120, 140]); text(x, 'WHAT EACH BAG PAYS', B.x + 10, 34, { col: COL.dim }); text(x, 'STOCK, LAST DAY', B.x + B.w - 12, 34, { col: COL.dim, align: 'right' });
    if (any('A')) curve(x, c, w('A'), ok ? COL.good : BAG_A, { thick: ok ? 3 : 2 }); if (any('B')) curve(x, c, s => w('B')(s) - (ok ? 3 : 0), ok ? COL.good : BAG_B, { thick: 2, glow: ok }); if (any('A')) dot(x, c, S, w('A')(S), BAG_A); if (any('B')) dot(x, c, S, w('B')(S), BAG_B);
    [['A', B.x + 10, BAG_A], ['B', B.x + 164, BAG_B]].forEach(([n, X, col]) => { rect(x, 'rgba(12,8,22,.85)', X, 116, 80, 75); rect(x, col, X, 116, 80, 1.5); text(x, any(n) ? `BAG ${n}: ${Math.round(w(n)(S))}` : `BAG ${n}`, X + 40, 190, { col, align: 'center' }); });
    PIECE.forEach(([id, name, col], i) => { const Y = 119 + i * 15.5, at1 = d.where[id], X = at1 === 'A' ? B.x + 12 : at1 === 'B' ? B.x + 166 : B.x + 91, on = i === d.row && !ok; d.x ||= []; d.x[i] = lerp(d.x[i] ?? X, X, .35);
      if (on) { rect(x, '#fff', d.x[i] - 2, Y - 2, 76, 16); if (at1 !== 'A') text(x, '<', B.x + 86, Y + 10, { col: BAG_A, align: 'right' }); if (at1 !== 'B') text(x, '>', B.x + 168, Y + 10, { col: BAG_B, align: at1 ? 'right' : 'center' }); }
      rect(x, col, d.x[i], Y, 72, 12); text(x, name, d.x[i] + 36, Y + 9, { col: C.ink, align: 'center' }); hot.push({ x: B.x + 6, y: Y - 2, w: 122, h: 15, act: () => putPiece(d, i, 'A') }, { x: B.x + 128, y: Y - 2, w: 122, h: 15, act: () => putPiece(d, i, 'B') }); });
  };
  const costView = (x, d) => { // the two bags, priced today
    text(x, d.gap ? 'BUT A SHOP SELLS THE PUT FOR 5' : 'WHAT THEY COST TODAY', MID, 42, { col: d.gap ? COL.line : COL.white, align: 'center' });
    [['BAG A', [['CALL', '12'], ['CASH', '100']], BAG_A, '112'], ['BAG B', [['PUT', d.gap ? '5' : '?'], ['STOCK', '104']], BAG_B, d.gap ? '109' : '?']].forEach(([n, rows, col, sum], i) => { const X = B.x + 16 + i * 116; glass(x, X, 52, 106, 76); rect(x, col, X, 52, 106, 1.5); text(x, n, X + 53, 65, { col, align: 'center' });
      rows.forEach(([l, v], k) => { text(x, l, X + 10, 82 + k * 15, { col: COL.white }); text(x, v, X + 96, 82 + k * 15, { col: v === '?' ? COL.line : COL.white, align: 'right' }); }); rect(x, COL.axis, X + 10, 103, 86, 1); text(x, 'TOTAL', X + 10, 117, { col: COL.dim }); text(x, sum, X + 96, 117, { col, align: 'right' }); });
    text(x, d.gap ? 'BOTH STILL PAY THE SAME ON THE LAST DAY' : 'SAME ENDING, SO SAME PRICE', MID, 144, { col: COL.good, align: 'center' });
  };
  const parityView = (x, d) => {
    if (d.eq) { text(x, 'C - P = S - K', MID, 70, { f: 'big', col: GOLD, align: 'center' });
      text(x, 'CALL - PUT = STOCK - STRIKE', MID, 94, { col: COL.white, align: 'center' });
      if (at === 2) ['Same strike, same last day, used on', 'that day only (EUROPEAN).', 'No interest and no dividends.'].forEach((l, i) =>
        text(x, l, MID, 128 + i * 12, { f: 'txt', col: COL.dim, align: 'center' })); return; }
    pricePlates(x, d.q, 58);
    if (d.pads) padRow(x, d.pads, 120); if (d.note) text(x, d.note, MID, d.open ? 126 : 174, { col: COL.good, align: 'center' });
  };
  function pricePlates(x, q, Y) {
    [['CALL', q.C], ['PUT', q.P], ['STOCK', q.S], [q.rate ? 'PAY LATER' : 'STRIKE', q.K]].forEach(([l, v], i) => plate(x, l, M.show(v),
      B.x + 9 + i * 60, Y, 56));
  }
  function padRow(x, done, Y, live = -1) {
    ['CALL', 'PUT', 'STOCK'].forEach((name, i) => {
      const X = B.x + 14 + i * 78, v = done[i], col = v > 0 ? '#1f9a62' : v < 0 ? '#d8324a' : i === live ? '#5a4c94' : '#30284c';
      rect(x, '#0c0913', X - 1, Y - 1, 72, 34); rect(x, col, X, Y, 70, 32); rect(x, 'rgba(255,255,255,.18)', X, Y, 70, 2);
      text(x, name, X + 35, Y + 13, { col: '#fff', align: 'center' });
      text(x, v > 0 ? 'BUY' : v < 0 ? 'SELL' : i === live ? '?' : '', X + 35, Y + 26, { col: '#fff', align: 'center' });
    });
  }
  /** Bars for how likely each result is, with what the option pays above the ones that pay. */
  function lampBar(x, X, Y, w, h, on, blocks = 1) {
    if (on) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .75 + .2 * Math.sin(shine * 3 + X * .1); x.drawImage(lampOf('amber', true), X - 8, Y - 8, w + 16, h + 16); x.restore(); }
    for (let k = 0; k < blocks; k++) { const top = Y + Math.round(h * k / blocks), end = Y + Math.round(h * (k + 1) / blocks); // one block for each way
      rect(x, on ? '#e8941c' : '#4c4478', X, top, w, end - top - 1); rect(x, on ? '#ffd45a' : '#6a60a0', X, top, w, 1);
      for (let j = top + 3; j < end - 3; j += 4) for (let i = X + 3; i < X + w - 2; i += 4) rect(x, on ? (Math.sin(shine * 4 + i * .5 + j) > .5 ? '#fffbe0' : '#ffe48a') : '#2f284f', i, j, 2, 2); }
  }
  function chancesView(x, d) {
    const q = d.q, all = M.spread(q), most = Math.max(...all.map(a => a[1])), n = all.length,
      w = Math.min(30, Math.floor((B.w - 24) / n)), X0 = MID - w * n / 2;
    all.forEach(([v, ways], i) => {
      const p = q.plain ? 0 : M.payoff(q.kind, q.K, v), h = Math.round(ways / most * 58), X = Math.round(X0 + i * w);
      lampBar(x, X + 2, 142 - h, w - 4, h, p, ways); text(x, v, X + w / 2, 153, { col: COL.white, align: 'center' });
      if (p) text(x, `+${p}`, X + w / 2, 138 - h, { col: COL.line, align: 'center' });
      if (most > 1 && !i && d.title) text(x, 'ONE BLOCK FOR EACH WAY TO GET THERE', MID, 57, { col: COL.dim, align: 'center' });
      if (most > 1) text(x, `${ways}`, X + w / 2, 163, { col: COL.dim, align: 'center' });
    });
    text(x, d.title || '', MID, 44, { col: COL.white, align: 'center' });
    if (d.sum) text(x, d.sum, MID, 184, { f: 'txt', col: d.sumCol || COL.good, align: 'center' });
    if (d.slidey) { const v = d.step / 2; text(x, `HALF THE TIME ${d.step}, ELSE 0: WORTH ${M.show(v)}`, MID, 184,
      { col: COL.good, align: 'center' }); }
  }
  const coin = step => ({ game: 'coin', n: 1, kind: 'C', K: 100, S0: 100, step });
  const beamView = (x, d) => {
    const held = d.hold !== undefined;
    [['SHARE UP 4, TO 104', d.nine ? '9.00' : '6.00'], ['SHARE DOWN 4, TO 96', d.nine ? '3.00' : '2.00']].forEach(([l, v], i) => {
      const Y = 46 + i * 15; text(x, l, B.x + 14, Y, { col: i ? COL.bad : COL.good });
      text(x, `CALL WORTH ${v}`, B.x + B.w - 14, Y, { col: COL.line, align: 'right' }); });
    if (d.nine) { tilt = d.open ? .25 : 0; ['DELTA = CALL MOVE / SHARE MOVE', 'SHARES = 100 x DELTA'].forEach((l, i) => text(x, l, MID, 112 + i * 15, { col: COL.white, align: 'center' })); return; }
    text(x, 'TODAY EACH CALL IS WORTH 4.00', MID, 82, { col: COL.dim, align: 'center' });
    if (d.work) { text(x, 'CALL MOVES 6 - 2 = 4', MID, 112, { col: COL.white, align: 'center' });
      text(x, 'SHARE MOVES 104 - 96 = 8', MID, 127, { col: COL.white, align: 'center' });
      if (d.work > 1) text(x, 'DELTA = 4 / 8 = 0.50', MID, 150, { col: COL.good, align: 'center' }); }
    if (!held || d.work) return;
    text(x, `YOU HOLD ${d.hold} SHARES`, MID, 104, { col: COL.white, align: 'center' });
    ['CALLS', 'SHARES', 'TOTAL'].forEach((h, k) => text(x, h, B.x + 118 + k * 60, 122, { col: COL.dim, align: 'right' }));
    [['IF UP', -200, d.hold * 4], ['IF DOWN', 200, -d.hold * 4]].forEach(([l, a, b], i) => {
      const Y = 139 + i * 16; text(x, l, B.x + 14, Y, { col: COL.white });
      [a, b, a + b].forEach((v, k) => text(x, String(v > 0 ? '+' + v : v), B.x + 118 + k * 60, Y,
        { col: k === 2 ? (v ? (v > 0 ? COL.good : COL.bad) : COL.line) : COL.white, align: 'right' })); });
    if (d.hold === 50) text(x, 'LEVEL', MID, 182, { col: COL.good, align: 'center' });
    tilt = (d.hold - 50) / 100;
  };
  /** Labelled bars: rows of [label under, value, words above]. */
  function bars(x, rows, top, title, foot) {
    const w = 38, gap = 48, X0 = MID - (rows.length * gap - (gap - w)) / 2; text(x, title, MID, 42, { col: COL.white, align: 'center' });
    rows.forEach(([l, v, s], i) => { const X = X0 + i * gap, h = Math.max(1, Math.round(v / top * 82)); lampBar(x, X, 148 - h, w, h, 1);
      text(x, s, X + w / 2, 144 - h, { col: COL.line, align: 'center' }); text(x, l, X + w / 2, 160, { col: COL.white, align: 'center' }); });
    text(x, foot, MID, 176, { col: COL.dim, align: 'center' });
  }
  const LONGER = M.makeTree({ n: 7 }), QUICK = M.makeTree({ n: 5 });
  const gammaView = x => { tilt = 0; bars(x, [0, 1, 2, 3, 4].map(j => { const v = LONGER.delta(4, j); return [LONGER.price(4, j), v, v.toFixed(2)]; }), 1,
    'DELTA OF THE CALL, STRIKE 100', 'SHARE PRICE'); };
  const thetaView = x => { tilt = 0; bars(x, [0, 2, 4].map(i => [5 - i, QUICK.V[i][i / 2], QUICK.V[i][i / 2].toFixed(2)]), 4,
    'CALL, STRIKE 100, SHARE STILL AT 100', 'STEPS TO GO'); };

  // ---------- one question after another against the clock: used by the Umbrella, the Pads and What's It Worth
  /**
   * o: { n, secs(level), make(level, i), paint(x, game, t), right(game), answer(q), ask(q), why(q), numbers, top }.
   */
  function quiz(o) {
    const asked = new Set(), fresh = mark(at).best === undefined; // the first go gets a slower clock
    const g = { i: -1, lvl: clamp(mark(at).lvl || 1, 1, 5), run: 0, good: 0, misses: [], entry: '', pads: [], phase: 'ask', t: 0 };
    g.lvl = Math.min(g.lvl, o.top());
    const next = () => {
      say(null); if (++g.i >= o.n) return finish(g.good / o.n, g.misses, g.lvl);
      const say1 = o.news?.(Math.round(g.lvl)); for (let k = 0; k < 25; k++) { g.q = o.make(Math.round(g.lvl), g.i); if (!asked.has(o.ask(g.q))) break; } asked.add(o.ask(g.q)); // nothing twice in one go
      g.entry = ''; g.pads = []; g.phase = 'ask'; g.t = 0;
      g.left = g.secs = o.secs(g.lvl) * (fresh ? 1.6 : 1); sfx('paper', { vol: .6 });
      if (say1) teach(say1, () => { mode = 'play'; });
    };
    g.judge = (ok, late) => {
      g.phase = 'show'; g.t = 0; g.ok = ok;
      if (ok) {
        g.good++; g.run++; const fast = g.left / g.secs; punch(fast > .55 ? 'heavy' : fast > .25 ? 'hook' : 'jab');
        if (g.run > 1) { sfx('combo', { pitch: 1 + g.run * .05 }); pop(`${g.run} IN A ROW`, 68, 74, COL.line); }
        if (o === WORTH) sfx('coin', { vol: .6 }); if (o === PADS && g.pads.length) sfx('zap', { vol: .5 });
        pop(fast > .55 ? 'CRUNCH!' : 'GOOD', 68, 104, COL.good); if (g.run % 2 === 0) g.lvl = Math.min(o.top(), g.lvl + 1);
        return;
      }
      g.run = 0; g.lvl = Math.max(1, g.lvl - 1); fluff(); pop(late ? 'TOO SLOW' : 'MISS', 68, 104, COL.bad);
      const miss = { q: o.ask(g.q), yours: late ? 'no answer' : o.yours(g), right: o.answer(g.q), why: o.why(g.q) };
      g.misses.push(miss); ctx.miss?.({ skill: o.skill || 'options', ...miss }); say(miss.why);
    };
    g.update = dt => {
      g.t += dt; if (g.phase === 'ask') {
        const was = g.left; g.left = Math.max(0, g.left - dt);
        if (g.left < 5 && Math.ceil(was) !== Math.ceil(g.left)) sfx('tick', { vol: .5 });
        if (!g.left) g.judge(false, true);
      } else if (g.ok && g.t > 1.1) next();
    };
    g.confirm = () => {
      if (g.phase === 'show') { if (g.t > .25) next(); return; }
      if (!o.numbers) { if (g.pads.length || g.t < .5) sfx('block', { vol: .4 }); else g.judge(o.right(g)); return; }
      if (Number.isNaN(M.parse(g.entry))) return void sfx('block', { vol: .4 });
      g.judge(o.right(g));
    };
    g.press = code => (o.numbers ? typeInto(g, code) : g.phase === 'ask' && o.press(g, code));
    g.draw = (x, t) => {
      clockBar(x, g.phase === 'ask' ? g.left / g.secs : 0); text(x, `${g.i + 1} / ${o.n}`, B.x + B.w - 8,
        B.y + 18, { col: COL.dim, align: 'right' }); text(x, `LEVEL ${Math.round(g.lvl)}`, B.x + 8, B.y + 18, { col: COL.dim });
      o.paint(x, g, t);
      if (g.phase === 'show') chips(x, [['ENTER', 'NEXT', g.confirm]]);
      else if (o.numbers) chips(x, [['0-9', o.frac ? 'TYPE IT. 20/36 IS FINE' : 'TYPE YOUR ANSWER'], ['ENTER', 'HIT', g.confirm]]);
      else chips(x, [['B', 'BUY', () => g.press('KeyB')], ['S', 'SELL', () => g.press('KeyS')],
        ...(g.pads.length ? [] : [['ENTER', 'PRICES AGREE: LEAVE IT', g.confirm]])]);
    };
    next(); return g;
  }
  const KEYS = { Period: '.', NumpadDecimal: '.', Minus: '-', NumpadSubtract: '-', Slash: '/', NumpadDivide: '/' };
  function typeInto(g, code) {
    if (code === 'Backspace') { g.entry = g.entry.slice(0, -1); sfx('back', { vol: .4 }); return true; }
    const c = /^(Digit|Numpad)\d$/.test(code) ? code.slice(-1) : KEYS[code]; if (!c) return false;
    if (g.phase === 'ask' && g.entry.length < 7) { g.entry += c; sfx('select', { vol: .5 }); } return true;
  }

  // ---------- station 1: tickets
  const askTicket = q => (q.ask === 'even' ? `Break-even: ${M.NAME[q.kind].toLowerCase()} ${q.K}, premium ${q.prem}`
    : `${q.side < 0 ? 'Sold' : 'Bought'} ${M.NAME[q.kind].toLowerCase()} ${q.K}${q.ask === 'profit' ? ` for ${q.prem}` : ''}, price ends ${q.S}: ${q.ask}?`);
  function paintTicket(x, g, t) {
    const q = g.q, even = q.ask === 'even', X = B.x + 27;
    ticket(x, X, 44, 200, 58, { head: `${q.side < 0 ? 'YOU SOLD A' : 'YOU BOUGHT A'} ${M.NAME[q.kind]}`,
      headCol: q.kind === 'P' ? '#3a5ac0' : C.red, perf: 'lr' });
    text(x, 'STRIKE', X + 14, 70, { col: '#6a5c50' }); text(x, q.K, X + 14, 92, { f: 'big', col: C.ink });
    if (q.ask !== 'payoff') { text(x, 'PREMIUM', X + 76, 70, { col: '#6a5c50' }); text(x, q.prem, X + 76, 92, { f: 'big', col: C.ink });
      }
    if (!even) { text(x, 'PRICE ENDS', X + 134, 70, { col: '#6a5c50' }); text(x, q.S, X + 134, 92, { f: 'big', col: C.red }); }
    const want = { payoff: 'PAYOFF?', profit: 'PROFIT?', even: 'BREAKS EVEN AT?' }[q.ask];
    if (g.phase === 'ask') { text(x, want, MID, 124, { f: 'big', col: COL.white, align: 'center' });
      return entryBox(x, g.entry, 140, t, 'YOU SAY'); }
    const w = 30, c = chart(B.x + 30, 118, B.w - 60, 58, q.K - w, q.K + w, -26, 26), off = q.ask === 'payoff' ? 0 : q.prem,
      f = s => q.side * (M.payoff(q.kind, q.K, s) - off);
    axes(x, c, [q.K]); curve(x, c, f, COL.line, { to: c.a + w * 2 * clamp(g.t / .35), fill: ['green', 'red'] }); const S = even ? q.answer : q.S;
    if (g.t > .35) { dot(x, c, S, f(S), g.ok ? COL.good : COL.bad);
      text(x, g.ok ? M.show(q.answer) : `IT WAS ${M.show(q.answer)}`, MID, 115, { col: g.ok ? COL.good : COL.bad, align: 'center' }); }
  }
  const soldView = (x, d) => {
    const c = chart(B.x + 24, 50, B.w - 44, 106, 0, 20, -9, 9), f = s => M.payoff('C', 10, s) - 2; axes(x, c, [0, 5, 10, 15, 20]);
    curve(x, c, f, COL.dim, { glow: false }); curve(x, c, s => -f(s), COL.line, { fill: ['green', 'red'] });
    text(x, 'CALL, STRIKE 10, PREMIUM 2', MID, 40, { col: COL.white, align: 'center' });
    text(x, 'GREY: BUYER. GOLD: YOU, THE SELLER', MID, 186, { col: COL.line, align: 'center' });
  };
  const SOLD = [{ say: 'New bit: now you SELL the ticket. You pocket the premium, then pay out whatever it pays the buyer.', view: soldView },
    { say: "So your profit is the buyer's with the sign flipped. You both break even at the same price.", view: soldView }];
  const ticketNews = l => { if (l < 5 || mark(0).sold) return null; keep(0, { sold: 1 }); return SOLD; };
  const TICKETS = { n: 12, numbers: true, secs: l => 17 - l, top: () => ((mark(1).best || 0) >= PASS ? 5 : 4),
    make: l => M.makeTicket(r, l), news: ticketNews, paint: paintTicket,
    right: g => M.right(M.parse(g.entry), g.q.answer), yours: g => g.entry, answer: q => M.show(q.answer), ask: askTicket,
      why: M.whyTicket };

  // ---------- station 3: pads
  const padWords = t => (!t ? 'leave it' : t.map((v, i) => `${v > 0 ? 'buy' : 'sell'} ${['call', 'put', 'stock'][i]}`).join(', '));
  function hitPad(g, code) {
    const v = { KeyB: 1, KeyS: -1 }[code]; if (!v || g.pads.length > 2) return false;
    g.pads.push(v); if (g.pads.length < 3) punch('jab'); else g.judge(String(g.pads) === String(M.lockIn(g.q))); return true;
  }
  function paintPads(x, g) {
    const q = g.q, gap = M.gapOf(q); pricePlates(x, q, 48);
    text(x, q.rate ? `STRIKE PAID IN A YEAR. RATE ${Math.round(q.rate * 100)}%` : 'RATE 0%', MID, 88,
      { col: q.rate ? COL.teal : COL.dim, align: 'center' });
    padRow(x, g.pads, 100, g.phase === 'ask' ? g.pads.length : -1);
    if (g.phase === 'ask') return void text(x, 'DO THE PRICES AGREE? IF NOT, TRADE ALL THREE.', MID, 154,
      { col: COL.white, align: 'center' });
    text(x, `C - P = ${M.show(q.C - q.P)}`, B.x + 40, 152, { col: COL.line });
    text(x, `S - ${q.rate ? M.show(q.pv) : 'K'} = ${M.show(q.S - q.pv)}`, MID + 14, 152, { col: COL.line });
    text(x, g.ok ? (gap ? `${M.show(Math.abs(gap))} LOCKED IN` : 'RIGHT. NOTHING TO TAKE') : `IT WAS: ${padWords(M.lockIn(q))}`, MID,
      172, { col: g.ok ? COL.good : COL.bad, align: 'center' });
  }
  const RATES = [{ say: "New bit: rates. You pay the strike in a year, not now.", pose: 'point',
    view: (x, d) => { pricePlates(x, d.q, 60); }, set: { q: { C: 9, P: 7, S: 102, K: 105, rate: .05 } } },
    { say: 'At 5%, 100 in the bank today is 105 in a year. So use 100, not 105.',
      view: (x, d) => { pricePlates(x, d.q, 60); text(x, '105 / 1.05 = 100 TODAY', MID, 116, { col: COL.good, align: 'center' });
      text(x, 'C - P = 2     S - 100 = 2     AGREED', MID, 136, { col: COL.line, align: 'center' }); } }];
  const padsNews = l => { if (l < 4 || mark(2).rates) return null; keep(2, { rates: 1 }); return RATES; };
  const PADS = { n: 10, secs: l => 32 - l * 1.5 + (l > 3 ? 8 : 0), top: () => 5, make: l => M.makeParity(r, l), paint: paintPads,
    press: hitPad, news: padsNews,
    right: g => (g.pads.length ? String(g.pads) === String(M.lockIn(g.q)) : !M.lockIn(g.q)),
      yours: g => (g.pads.length ? padWords(g.pads) : 'leave it'), answer: q => padWords(M.lockIn(q)).replaceAll(',', ''),
    ask: q => `C ${M.show(q.C)}  P ${M.show(q.P)}  S ${M.show(q.S)}  K ${M.show(q.K)}${q.rate ? `  rate ${Math.round(q.rate * 100)}%` : ''}`, why: M.whyParity };

  // ---------- station 4: what's it worth
  const thing = q => (q.game === 'dice' ? (q.n === 1 ?
    'one die' : `sum of ${q.n} dice`) : `stock at ${q.S0}, ${q.n} coin flip${q.n > 1 ? 's' : ''} of +/-${q.step}`);
  const askWorth = q => `${M.NAME[q.kind]} struck ${q.K}, ${thing(q)}. ${{ value: 'Worth?', time: 'Time value?', wider: `Extra if step is ${q.step * 2}?` }[q.ask]}`;
  function paintWorth(x, g, t) {
    const q = g.q, X = B.x + 14; ticket(x, X, 44, 226, 62, { head: `${M.NAME[q.kind]} STRUCK AT ${q.K}`, headCol: q.kind === 'P' ?
      '#3a5ac0' : C.red, perf: 'lr' });
    if (g.phase !== 'ask' && q.ask !== 'wider') { rect(x, '#110d1a', X - 2, 42, 232, 70);
      chancesView(x, { q, title: '', sum: `${g.ok ? '' : 'IT WAS '}${M.show(M.answerWorth(q))}`, sumCol: g.ok ? COL.good : COL.bad }); return; }
    if (q.game === 'dice') { for (let i = 0; i < q.n; i++) die(x, 0, X + 18 + i * 22, 68);
      para(x, `Roll ${q.n === 1 ? 'one die' : 'two dice'}. It pays ${q.kind === 'C' ? `the total less ${q.K}` : `${q.K} less the total`}, never below 0.`, X + 72, 70, 148, C.ink); }
    else para(x, `Stock is ${q.S0}. ${q.n === 1 ? 'One coin flip' : `${q.n} coin flips`}: heads up ${q.step}, tails down ${q.step}. No interest.`, X + 14, 72, 200, C.ink);
    const want = { value: 'FAIR PRICE?', time: 'HOW MUCH IS TIME VALUE?', wider: `STEP GOES TO ${q.step * 2}. HOW MUCH MORE?` }[q.ask];
    text(x, want, MID, 126, { col: COL.white, align: 'center' });
    if (g.phase === 'ask') entryBox(x, g.entry, 140, t, 'YOU SAY');
    else text(x, `${g.ok ? '' : 'IT WAS '}${M.show(M.answerWorth(q))}`, MID, 150,
      { f: 'big', col: g.ok ? COL.good : COL.bad, align: 'center' });
  }
  const WORTH = { n: 8, numbers: true, frac: true, skill: 'options', secs: l => 40 + l * 8, top: () => 5, make: l => M.makeWorth(r, l),
    paint: paintWorth, right: g => M.right(M.parse(g.entry), M.answerWorth(g.q)),
    yours: g => g.entry, answer: q => M.show(M.answerWorth(q)), ask: askWorth, why: M.whyWorth };

  // ---------- station 6: the audit. One case, seven questions, and every answer goes on the sheet for the next one to use
  const SHEET = ['BEST END', 'FLOOR', 'FAIR', 'TWIN', 'HEDGE'];
  /** The share's paths, drawn out. shown: how many answers are on the sheet, because each one adds something to the picture. */
  function caseTree(x, q, shown, Y0) {
    const T0 = q.tree, dx = q.n > 2 ? 44 : 62, X = i => B.x + (q.n > 2 ? 26 : 34) + i * dx, dy = q.n > 2 ? 9.5 : 14, mid = Y0 + (q.n > 2 ? 34 : 36), Y = (i, j) => mid - (2 * j - i) * dy;
    for (let i = 0; i < q.n; i++) for (let j = 0; j <= i; j++) for (const u of [0, 1]) for (let k = 0; k <= 10; k++) rect(x, '#5a4e8c', lerp(X(i), X(i + 1), k / 10), lerp(Y(i, j), Y(i + 1, j + u), k / 10), 2, 1);
    for (let i = 0; i <= q.n; i++) for (let j = 0; j <= i; j++) {
      const a = X(i), b = Y(i, j), last = i === q.n; rect(x, '#2a2146', a - 14, b - 6, 28, 12); rect(x, '#6b5fa0', a - 14, b - 6, 28, 1); text(x, T0.price(i, j), a, b + 4, { col: COL.white, align: 'center' });
      if (last && shown > 0) { const p = T0.V[i][j], ways = [[1, 2, 1], [1, 3, 3, 1]][q.n - 2][j]; text(x, `PAYS ${M.show(p)}`, a + 18, b + 4, { col: p ? COL.line : COL.dim }); if (shown === 2) text(x, `${ways} WAY${ways > 1 ? 'S' : ''}`, a + 57, b + 4, { col: COL.teal }); }
      if (!last && (i ? shown > 3 && i === 1 : shown > 2)) text(x, M.show(T0.V[i][j]), a, b + (j || !i ? -7 : 15), { col: COL.good, align: 'center' });
    }
  }
  /** The book: four lines, one of them wrong. mend: 0 to 1, the wrong number being struck out and put right. */
  function caseBook(x, q, Y0, { at: row = -1, bad = false, mend = 0, click } = {}) {
    ticket(x, B.x + 8, Y0, B.w - 16, 77, { head: `THE BOOK: ${q.kind === 'C' ? 'CALLS' : 'PUTS'} AND ${q.kind === 'C' ? 'PUTS' : 'CALLS'} STRUCK AT ${M.show(q.K)}`, headCol: '#5a4a2a', perf: 'l' });
    q.lines.forEach((l, i) => {
      const Y = Y0 + 14 + i * 15.5, me = bad && i === q.at, X1 = B.x + B.w - 14; if (i === row) { rect(x, '#ffd76a', B.x + 12, Y, B.w - 24, 15); rect(x, C.red, B.x + 12, Y, 3, 15); } else if (me) rect(x, '#f2b8a4', B.x + 12, Y, B.w - 24, 15);
      text(x, `${i + 1}  ${l.name}`, B.x + 19, Y + 11, { col: C.ink }); text(x, l.what, B.x + 188, Y + 11, { col: '#6a5030', align: 'right' });
      const said = M.show(l.said), w = width(said), k = me ? mend : 0; if (k < 1 || !me) text(x, said, X1, Y + 11, { col: C.ink, align: 'right' });
      if (k > 0 && k < 1) rect(x, C.red, X1 - w - 2, Y + 7, (w + 4) * Math.min(1, k * 2), 2); if (k >= 1) text(x, M.show(l.value), X1, Y + 11, { col: '#0f6a3a', align: 'right' });
      if (click) hot.push({ x: B.x + 8, y: Y, w: B.w - 16, h: 15, act: () => click(i) });
    });
  }
  function auditGame() {
    const g = { i: 0, lvl: clamp(mark(5).lvl || 1, 1, 5), good: 0, misses: [], marks: [], entry: '', phase: 'ask', t: 0, row: 0, helmets: 3 }; g.q = M.makeCase(r, g.lvl);
    hats.forEach(h => { h.visible = true; h.userData.fly = null; }); say('One case. Every answer goes on the sheet, and the next question needs it.');
    const next = () => { say(null); if (!g.helmets || ++g.i > 6) return finish(g.good / 7, g.misses, g.good === 7 ? g.lvl + 1 : g.good < 5 ? g.lvl - 1 : g.lvl, null, g.q); g.phase = 'ask'; g.t = 0; g.entry = ''; g.row = 0; sfx(g.i === 5 ? 'whoosh' : 'paper', { vol: .7 }); };
    g.confirm = () => {
      if (g.phase === 'show') { if (g.t > .3) next(); return; }
      const v = g.i === 5 ? g.row + 1 : M.parse(g.entry), want = g.q.answers[g.i]; if (Number.isNaN(v)) return void sfx('block', { vol: .4 });
      const ok = M.right(v, want); g.phase = 'show'; g.t = 0; g.ok = ok; g.marks[g.i] = ok;
      if (ok) { g.good++; punch(g.i > 4 ? 'heavy' : g.i > 2 ? 'hook' : 'jab'); sfx('stamp'); pop(g.i === 5 ? 'GOT IT!' : 'ON THE SHEET', 68, 104); return; }
      fluff(); g.helmets--; flyHat(hats[g.helmets], g.helmets % 2 ? 1 : -1); pop('ONE HELMET LESS', 74, 104, COL.bad);
      const why = M.whyCase(g.q, g.i), miss = { q: M.askCase(g.q, g.i), yours: g.i === 5 ? `line ${v}` : g.entry, right: g.i === 5 ? `line ${want}` : M.show(want), why: g.i === 6 || g.i === 5 ? why : `${why} The sheet has the right one now.` };
      g.misses.push({ ...miss, why }); const film = M.filmCase(g.q, g.i); if (film) ctx.miss?.({ skill: 'options', ...miss, q: film, why }); say(miss.why);
    };
    g.press = (code, repeat) => {
      if (g.i !== 5) return typeInto(g, code); if (g.phase !== 'ask') return false;
      const d = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code], n = /^(?:Digit|Numpad)([1-4])$/.exec(code); if (d) { g.row = (g.row + d + 4) % 4; sfx('move'); } if (n && !repeat) { g.row = n[1] - 1; sfx('move'); } return !!(d || n);
    };
    g.update = dt => { g.t += dt; if (g.phase === 'show' && g.ok && g.t > (g.i > 4 ? 3.2 : 1.7)) next(); };
    g.draw = (x, t) => {
      const q = g.q, book = g.i > 4, done = g.phase === 'show', N = M.NAME[q.kind]; glass(x, B.x + 4, B.y + 4, B.w - 8, B.h - 8, .72);
      text(x, book ? 'THE BOOK IS OPEN' : g.i === 4 ? `GREEN: WHAT THE ${N} IS WORTH THERE` : `SHARE ${q.S0}. ${q.n} MOVES OF ${q.u}, UP OR DOWN`, B.x + 10, B.y + 14, { col: COL.white }); text(x, `${g.i + 1} / 7`, B.x + B.w - 9, B.y + 14, { col: COL.dim, align: 'right' });
      if (book) caseBook(x, q, 37, { at: g.i === 5 ? g.row : -1, bad: g.i === 6 || done, mend: g.i === 6 && done ? clamp(g.t / .7) : 0, click: g.i === 5 && !done ? i => { if (g.row === i) g.confirm(); else { g.row = i; sfx('move'); } } : null });
      else { rect(x, q.kind === 'P' ? '#3a5ac0' : C.red, B.x + 10, 37, 70, 12); text(x, `${N}, STRIKE ${M.show(q.K)}`, B.x + 13, 46, { col: '#fff' }); caseTree(x, q, g.i + (done ? 1 : 0), 42); }
      SHEET.forEach((l, i) => { // the sheet
        const X = B.x + 9 + i * 47.5, on = i < g.i || (i === g.i && done), now = i === g.i && !done, good = g.marks[i]; rect(x, now ? '#5a4c94' : '#2a2146', X, 115, 45, 25); rect(x, on ? (good ? COL.good : COL.bad) : now ? COL.line : '#493b78', X, 115, 45, 1.5);
        text(x, l === 'TWIN' ? `${M.NAME[q.other]}` : l === 'FAIR' ? N : l, X + 22.5, 125, { col: COL.dim, align: 'center' }); text(x, on ? M.show(q.answers[i]) : now ? '?' : '', X + 22.5, 137, { col: on ? (good ? COL.good : '#ffb0a0') : COL.line, align: 'center' });
      });
      const words = done ? (g.ok ? M.whyCase(q, g.i) : `It was ${g.i === 5 ? 'line ' : ''}${M.show(q.answers[g.i])}.`) : M.askCase(q, g.i); para(x, words, B.x + 10, 151, B.w - 18, done ? (g.ok ? COL.good : COL.bad) : COL.white, 11);
      if (!done && g.i !== 5) { const Y = 185; rect(x, '#0c0913', B.x + 164, Y - 9, 80, 18); rect(x, COL.line, B.x + 164, Y + 8, 80, 1); const w = text(x, g.entry, B.x + 169, Y + 5, { f: 'big', col: COL.line }); if (Math.sin(t * 7) > -.2) rect(x, COL.white, B.x + 171 + w, Y - 5, 2, 11); }
      if (done) return chips(x, [['ENTER', 'GO ON', g.confirm]]);
      chips(x, g.i === 5 ? [['UP DOWN', 'READ'], ['ENTER', 'THIS LINE IS WRONG', g.confirm]] : [['0-9 -', 'TYPE IT'], ['ENTER', 'WRITE IT DOWN', g.confirm], ['', `${g.helmets} HELMET${g.helmets === 1 ? '' : 'S'} LEFT`]]);
    };
    return g;
  }
  /** Signed off: the bad line is struck out and put right, the stamp comes down, the spare hats go up. */
  function drawSigned(x) {
    const e = end, q = e.book, k = clamp((e.t - 1.1) / .16); text(x, 'THE AUDIT', B.x + 12, 38, { f: 'big', col: GOLD }); for (let i = 0; i < 3; i++) star(x, B.x + 186 + i * 20, 26, i < e.stars && e.t > 1.6 + i * .25);
    caseBook(x, q, 46, { bad: true, mend: clamp((e.t - .3) / .7) }); text(x, `${Math.round(e.score * 7)} OF 7 RIGHT`, B.x + 12, 137, { col: COL.white }); text(x, `+${e.xp} XP`, B.x + B.w - 12, 137, { col: COL.line, align: 'right' });
    if (k > 0) { const big = 1 + (1 - k) * 1.5; x.save(); x.translate(B.x + 128, 92); x.rotate(-.16); x.scale(big, big); x.globalAlpha = k; for (const [a, b, w, h] of [[-48, -13, 96, 2], [-48, 12, 96, 2], [-48, -13, 2, 27], [46, -13, 2, 27]]) rect(x, '#c0203c', a, b, w, h); rect(x, 'rgba(255,240,215,.88)', -46, -11, 92, 23); text(x, 'SIGNED', 0, 7, { f: 'big', col: '#c0203c', align: 'center' }); x.restore(); }
    const paid = Math.round(q.out * clamp((e.t - 1.4) / .8)), what = q.bad === 'hedge' ? `The next move would have cost ${paid}` : `The book was out by ${paid}`;
    if (e.t > 1.4) para(x, `${what}. Somebody ${M.SLIP[q.bad]}. Every line proved.`, B.x + 12, 153, B.w - 24, COL.white, 12);
    chips(x, [['ENTER', 'THE PATH', toPath], ['R', 'A NEW CASE', again]]);
  }

  // ---------- station 2: shadow shapes
  function shapesGame() {
    const N = 7, TRIES = 3, g = { i: -1, lvl: clamp(mark(1).lvl || 1, 1, 5), top: mark(1).lvl ? 5 : 3, run: 0, pts: 0, misses: [], names: [], cx: 2, cy: 0,
      phase: 'ask', t: 0 };
    const cell = () => (g.cx === 5 ? { kind: 'S', K: M.SPOT } : { kind: g.cy ? 'P' : 'C', K: M.STRIKES[g.cx] });
    const find = o => g.legs.find(l => l.kind === o.kind && l.K === o.K), blind = () => g.lvl >= 5;
    const next = () => {
      if (++g.i >= N) return finish(g.pts / N, g.misses, g.lvl);
      g.q = M.makeShape(r, Math.round(g.lvl), g.names.slice(-3)); g.names.push(g.q.name); g.legs = []; g.tried = g.hint = ''; g.tries = TRIES; g.phase = 'ask';
      g.t = 0; sfx('whoosh', { vol: .6 });
    };
    const trade = n => {
      if (g.phase !== 'ask') return; const o = cell(), l = find(o), now = (l?.n || 0) + n;
      if (Math.abs(now) > 3) return void sfx('block', { vol: .4 });
      g.wrong = 0; if (l) l.n = now; else g.legs.push({ ...o, n }); g.legs = g.legs.filter(k => k.n);
      sfx('lift', { vol: .6, pitch: n > 0 ? 1.1 : .8 }); hero.play([[n > 0 ? 'lift' : 'liftLow', .2]], 'liftLow');
      g.nudge = .25;
    };
    const lose = () => {
      const miss = { q: `Shape: ${g.q.name.toLowerCase()}`, yours: M.wordsFor(g.legs) || 'nothing', right: M.wordsFor(g.q.best),
        why: g.q.idea };
      g.misses.push(miss); ctx.miss?.({ skill: 'options', ...miss });
    };
    g.confirm = () => {
      if (g.phase === 'show') { if (g.t > .3) next(); return; }
      if (!g.legs.length) return void sfx('block', { vol: .4 });
      const id = M.wordsFor(g.legs); if (id === g.tried) { sfx('block', { vol: .4 }); return void pop('CHANGE SOMETHING', MID, 92, COL.line); } g.tried = id;
      const used = M.count(g.legs), ok = M.same(g.legs, g.q.legs);
      if (!ok) { g.tries--; fluff(); g.wrong = 2.5; g.hint = M.whereOff(g.legs, g.q.legs); pop('NOT YET', MID, 92, COL.bad);
        if (!g.tries) { lose(); g.run = 0; g.lvl = Math.max(1, g.lvl - 1); g.phase = 'show'; g.ok = false; g.t = 0; } return; }
      const par = used <= g.q.par, worth = (par ? 1 : .7) - (TRIES - g.tries) * .2; g.pts += worth; g.phase = 'show'; g.ok = true;
      g.par = par; g.used = used; g.t = 0;
      punch(par ? 'heavy' : 'hook'); shake = .1; sfx('clear');
      pop(par ? 'PAR!' : `${used} LEGS. PAR ${g.q.par}`, par ? 68 : MID, 92, par ? COL.good : COL.line, par ? 2 : 1);
      if (!par) { g.misses.push({ q: `${g.q.name.toLowerCase()} in ${used} legs`, right: M.wordsFor(g.q.best),
        why: `It can be done in ${g.q.par}. ${g.q.idea}` }); }
      if (par && g.tries === TRIES) { if (++g.run) g.lvl = Math.min(g.top, g.lvl + (g.i ? 1 : .6)); } else g.run = 0;
    };
    g.press = code => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }[code];
      if (d) { g.cx = (g.cx + d[0] + 6) % 6; g.cy = (g.cy + d[1] + 2) % 2; sfx('move', { vol: .6 }); return true; }
      if (code === 'KeyB' || code === 'Equal' || code === 'NumpadAdd') { trade(1); return true; }
      if (code === 'KeyS' || code === 'Minus' || code === 'NumpadSubtract') { trade(-1); return true; }
      if (code === 'Backspace' && g.phase === 'ask') { g.legs = []; sfx('back'); return true; }
      return false;
    };
    g.update = dt => { g.t += dt; g.nudge = Math.max(0, (g.nudge || 0) - dt); g.wrong = Math.max(0, (g.wrong || 0) - dt);
      if (g.phase === 'show' && g.ok && g.t > 2.4) next(); };
    const cellBox = (x, X, Y, w, h, o, on, pick) => {
      const n = find(o)?.n || 0; rect(x, on ? '#ffcf4a' : '#3b325c', X, Y, w, h);
      rect(x, n > 0 ? '#1f7f55' : n < 0 ? '#b02a42' : '#1d172e', X + 1, Y + 1, w - 2, h - 2);
      text(x, n ? `${n > 0 ? '+' : '-'}${Math.abs(n)}` : o.kind === 'S' ? '' : o.K, X + w / 2, Y + h / 2 + 4, { col: n ? '#fff' : '#7d72a4', align: 'center' });
      hot.push({ x: X, y: Y, w, h, act: () => { pick(); trade(1); } });
    };
    g.draw = x => {
      const f = s => M.total(g.q.legs, s), high = Math.max(...[70, ...M.STRIKES, 130].map(s => Math.abs(f(s)))),
        c = shapeChart(38, 88, Math.max(32, high + 2));
      const done = g.phase === 'show', lit = done && g.ok;
      text(x, `WALL ${g.i + 1} / ${N}`, B.x + 8, 32, { col: COL.dim });
      text(x, `LEVEL ${Math.round(g.lvl)}`, MID, 32, { col: COL.dim, align: 'center' });
      text(x, `PAR ${g.q.par}   LEGS ${M.count(g.legs)}`, B.x + B.w - 8, 32,
        { col: M.count(g.legs) > g.q.par ? COL.bad : COL.white, align: 'right' });
      curve(x, c, f, lit ? COL.good : '#a08cff', { thick: 2, fill: lit ? 'green' : 'purple' });
      axes(x, c, M.STRIKES);
      const see = done || g.wrong > 0 || (!blind() && g.legs.length), mine = done && !g.ok ? g.q.best : g.legs;
      if (see) curve(x, c, s => M.total(mine, s), COL.line, { thick: g.nudge > 0 ? 4 : 2 });
      if (done) {
        dark(x, B.x + 6, 142, B.w - 12, 50, lit ? COL.good : COL.bad); text(x, g.q.name, MID, 154, { col: COL.line, align: 'center' });
        para(x, g.ok && g.par ? g.q.idea : `Par: ${M.wordsFor(g.q.best)}. ${g.q.idea}`, B.x + 14, 165, B.w - 28, COL.white, 11);
        return chips(x, [['ENTER', 'NEXT WALL', g.confirm]]);
      }
      if (g.hint) { rect(x, 'rgba(14,8,26,.85)', B.x + 8, 36, B.w - 16, 13); text(x, g.hint, MID, 46, { col: COL.line, align: 'center' }); }
      else if (blind() && !g.legs.length) text(x, 'BLIND: YOUR LINE SHOWS WHEN YOU LIFT', MID, 46, { col: COL.teal, align: 'center' });
      ['CALL', 'PUT'].forEach((name, j) => { text(x, name, B.x + 8, 157 + j * 22, { col: COL.white });
        M.STRIKES.forEach((K, i) => cellBox(x, Math.round(c.px(K)) - 15, 144 + j * 22, 31, 19, { kind: j ? 'P' : 'C', K },
        g.cx === i && g.cy === j, () => { g.cx = i; g.cy = j; })); });
      text(x, 'STOCK', B.x + 235, 157, { col: COL.white, align: 'center' });
      cellBox(x, B.x + 222, 163, 26, 22, { kind: 'S', K: M.SPOT }, g.cx === 5, () => { g.cx = 5; });
      chips(x, [['ARROWS', 'PICK'], ['B', 'BUY', () => trade(1)], ['S', 'SELL', () => trade(-1)],
        ['ENTER', `LIFT, ${g.tries} ${g.tries > 1 ? 'TRIES' : 'TRY'}`, g.confirm], ['BACKSPACE', 'CLEAR', () => g.press('Backspace')]]);
    };
    next(); return g;
  }

  // ---------- station 5: the tightrope
  const putView = (x, d) => {
    text(x, 'UP: STOCK 104', B.x + 24, 60, { col: COL.white }); text(x, 'PUT WORTH 2.00', B.x + 146, 60, { col: COL.line });
    text(x, 'DOWN: STOCK 96', B.x + 24, 84, { col: COL.white }); text(x, 'PUT WORTH 6.00', B.x + 146, 84, { col: COL.line });
    if (d.work) { text(x, 'DELTA = (2 - 6) / 8 = -0.50', MID, 122, { col: COL.good, align: 'center' });
      text(x, 'HOLD -50: SELL 50 YOU BORROWED', MID, 140, { col: COL.white, align: 'center' }); }
  };
  const PUTS = [{ say: 'Last walk: you sold puts. A put gains when the stock falls.', view: putView },
    { say: "So its delta is minus. Hold minus shares: sell ones you've borrowed.", set: { work: 1 }, view: putView }];
  function ropeGame() {
    const WALKS = 3, NEAR = 3, g = { w: -1, good: 0, all: 0, misses: [], books: [], phase: 'ask', t: 0, lvl: 1 };
    const target = () => M.LOT * g.tree.delta(g.i, g.j), live = () => g.w === 0;
    const next = () => {
      if (++g.w >= WALKS) return finish(g.good / g.all, g.misses, g.lvl, g.books);
      Object.assign(g, M.makeWalk(r, g.w), { i: 0, j: 0, held: 0, hist: [], entry: '', phase: 'ask', path: [100], last: null });
      sfx('bell');
      if (g.tree.kind === 'P' && !mark(4).puts) { keep(4, { puts: 1 }); teach(PUTS, () => { mode = 'play'; hero.pose('wave2'); }); }
    };
    const set = v => { g.held = clamp(Math.round(v), -150, 150); g.entry = ''; sfx('move', { vol: .5, pitch: 1 + g.held / 300 }); };
    g.confirm = () => {
      if (g.phase === 'done') { if (g.t > .4) next(); return; }
      if (g.phase === 'step' && g.t > .4) g.t = 9;
      if (g.phase !== 'ask') return;
      const v = M.parse(g.entry); if (g.entry) { if (Number.isNaN(v)) return void sfx('block'); set(v); }
      const T0 = g.tree, up = g.ups[g.i], want = target(), off = g.held - want, dS = up ? T0.u : -T0.u, ok = Math.abs(off) <= NEAR,
        w = [T0.V[g.i + 1][g.j + 1], T0.V[g.i + 1][g.j]];
      g.all++; g.good += ok; g.hist.push(g.held); g.last = { net: off * dS, off, ok, stock: g.held * dS, opt: -want * dS, want };
      if (!ok) {
        const miss = { q: `100 ${M.NAME[T0.kind].toLowerCase()}s: ${M.show(w[0])} if up, ${M.show(w[1])} if down. Shares?`,
          yours: String(g.held), right: String(Math.round(want)),
          why: `Delta = (${M.show(w[0])} - ${M.show(w[1])}) / ${2 * T0.u} = ${+(want / 100).toFixed(4)}, so ${Math.round(want)} shares.` };
        say(miss.why); g.misses.push(miss); ctx.miss?.({ skill: 'options', ...miss });
      }
      g.phase = 'step'; g.t = 0; g.j += up; g.i++; g.path.push(T0.price(g.i, g.j)); sfx('step');
      pop(up ? `UP ${T0.u}` : `DOWN ${T0.u}`, 68, 60, up ? COL.good : COL.bad);
      if (ok) { hero.play([['idle', .3]], 'wave2'); sfx('confirm', { vol: .6 });
        } else { hero.play([['dodge', .25], ['dazed', .5]], 'shrug'); hero.face('ow', 1); sfx('crowdOoh', { vol: .6 }); shake = .04; }
    };
    g.press = code => {
      if (g.phase !== 'ask') return false; const d = { ArrowUp: 10, ArrowDown: -10, ArrowRight: 1, ArrowLeft: -1, KeyW: 10, KeyS: -10,
        KeyD: 1, KeyA: -1 }[code];
      if (d) { set(g.held + d); return true; } return typeInto(g, code);
    };
    g.update = dt => {
      g.t += dt; const typed = M.parse(g.entry || ''), h = Number.isNaN(typed) ? g.held : typed;
      tilt = g.phase === 'ask' ? (live() ? clamp((h - target()) / 100, -.5, .5) : 0) : g.last && g.phase === 'step' ?
        clamp(g.last.off / 100, -.5, .5) : 0;
      if (g.phase !== 'step' || g.t < (g.last.ok ? 1.7 : 4)) return;
      g.t = 0; if (g.i < g.tree.n) { g.phase = 'ask'; return; }
      g.phase = 'done'; g.book = M.walk(g.tree, g.ups, g.hist, g.premium); g.books.push(g.book); sfx('stamp');
      if (Math.abs(g.book.hedged) < Math.abs(g.book.bare)) sfx('crowdUp', { vol: .5 });
    };
    function treeView(x) { // the paths still open, the path so far, and what the option is worth at the two next stops
      const T0 = g.tree, X = i => B.x + 20 + i * 34, Y = p => 86 - (p - 100) / T0.u * 9.5, now = g.phase === 'ask';
      const ky = Math.round(Y(T0.K)); for (let k = B.x + 12; k < B.x + 222; k += 6) rect(x, '#ff7a9a', k, ky, 3, 1);
      text(x, `STRIKE ${T0.K}`, B.x + 248, ky + 3, { col: '#ff9ab0', align: 'right' });
      for (let i = g.i; i <= T0.n; i++) for (let j = 0; j <= i;
        j++) if (j >= g.j && j - g.j <= i - g.i) rect(x, '#6b5fa0', X(i) - 1, Y(T0.price(i, j)) - 1, 3, 3);
      g.path.forEach((p, i) => { if (i) for (let k = 0; k <= 12;
        k++) rect(x, COL.line, lerp(X(i - 1), X(i), k / 12) - 1, lerp(Y(g.path[i - 1]), Y(p), k / 12), 3, 2); });
      const p = T0.price(g.i, g.j); rect(x, COL.white, X(g.i) - 3, Y(p) - 3, 7, 7);
      if (now) [1, 0].forEach(u => rect(x, u ? COL.good : COL.bad, X(g.i + 1) - 2, Y(T0.price(g.i + 1, g.j + u)) - 2, 5, 5));
    }
    const line = (x, a, v, Y, col) => { text(x, a, B.x + 16, Y, { col: COL.white });
      text(x, signed(v), B.x + B.w - 16, Y, { col: col || (v < -.005 ? COL.bad : COL.good), align: 'right' }); };
    g.draw = x => {
      const T0 = g.tree, name = M.NAME[T0.kind], p = T0.price(g.i, g.j);
      text(x, `WALK ${g.w + 1} / ${WALKS}`, B.x + 8, 32, { col: COL.dim });
      text(x, `YOU SOLD 100 ${name}S`, B.x + B.w - 8, 32, { col: COL.white, align: 'right' });
      if (g.phase === 'done') { drawBook(x); return chips(x, [['ENTER', 'NEXT', g.confirm]]); }
      treeView(x);
      if (g.phase === 'step') { const l = g.last; chips(x, [['ENTER', 'GO ON', g.confirm]]); dark(x, B.x + 8, 138, B.w - 16, 54, l.ok ? COL.good : COL.bad);
        line(x, `THE 100 ${name}S YOU SOLD`, l.opt, 151); line(x, `YOUR ${g.held} SHARES`, l.stock, 165);
      return line(x, l.ok ? 'LEVEL. NET' : l.net > 0 ? 'TIPPED. LUCKY THIS TIME' : 'TIPPED. NET', l.net, 181); }
      const V = T0.V[g.i + 1]; text(x, `STOCK ${p}`, B.x + 12, 148, { col: COL.white });
      [[1, 'IF UP'], [0, 'IF DOWN']].forEach(([u, s], k) => {
        text(x, `${s} ${T0.price(g.i + 1, g.j + u)}`, B.x + 74, 148 + k * 13, { col: u ? COL.good : COL.bad });
      text(x, `${name} WORTH ${M.show(V[g.j + u])}`, B.x + B.w - 12, 148 + k * 13, { col: COL.line, align: 'right' }); });
      text(x, 'SHARES TO HOLD', B.x + 12, 184, { col: COL.white }); rect(x, '#0c0913', B.x + 112, 170, 74, 19);
      text(x, g.entry || g.held, B.x + 149, 184, { f: 'big', col: COL.line, align: 'center' });
      chips(x, [['0-9', 'TYPE'], ['UP', '+10', () => set(g.held + 10)], ['DOWN', '-10', () => set(g.held - 10)],
        ['RIGHT', '+1', () => set(g.held + 1)], ['LEFT', '-1', () => set(g.held - 1)], ['ENTER', 'STEP', g.confirm]]);
    };
    /** Theta in this walk: the longest wait that ended at the price it started from, and what the option lost meanwhile. */
    function melted() {
      let j = 0; const at0 = [0, ...g.ups.map(u => (j += u))];
      for (let n = g.tree.n - 1; n > 1; n--) for (let i = 0; i + n < g.tree.n;
        i++) if (g.path[i] === g.path[i + n]) return { p: g.path[i], n, lost: g.tree.V[i][at0[i]] - g.tree.V[i + n][at0[i + n]] };
      return null;
    }
    function drawBook(x) {
      const b = g.book, m = melted(), name = M.NAME[g.tree.kind].toLowerCase(); line(x, 'SOLD THEM, NO SHARES', b.bare, 58);
      line(x, 'WHAT YOUR SHARES MADE', b.made, 74); rect(x, COL.axis, B.x + 14, 80, B.w - 28, 1);
      line(x, 'YOU, BALANCED', b.hedged, 95);
      para(x, m && m.lost > .01 ? `The price came back to ${m.p} after ${m.n} steps, but the ${name} lost ${M.show(m.lost)}. Time melting like that is theta.`
        : `A straight run to ${b.end}. Delta kept moving, so you kept trading. That swing in delta is gamma, fastest near the strike.`,
          B.x + 16, 120, B.w - 32);
      const all = g.tree.V[g.tree.n].map(v => M.LOT * (g.premium - v)); // every way the bare position could have ended
      text(x, `WITH NO SHARES: ANYWHERE FROM ${signed(Math.min(...all))} TO ${signed(Math.max(...all))}`, MID, 174,
        { col: COL.white, align: 'center' });
      text(x, 'PERFECT BALANCE: +50 ON EVERY PATH, YOUR MARK-UP', MID, 187, { col: COL.good, align: 'center' });
    }
    next(); return g;
  }

  // ---------- the six stations
  const call = (o = {}) => ({ kind: 'C', S: 10, ...o });
  const STATIONS = [
    { name: 'THE UMBRELLA', sub: 'Calls, puts and payoffs', game: () => quiz(TICKETS), lesson: [
      { say: 'Umbrella shop. On a dry day this costs 6. Slide it into a storm.', set: call({ S: 6 }), view: shopView,
        slide: ['S', 4, 18] },
      { say: 'I sell tickets. Pay me 2 now, and you may buy an umbrella at 10 later, whatever the shop wants.', set: call(),
        view: (x, d) => { bigStub(x, d); text(x, 'COST TODAY', MID, 134, { col: COL.white, align: 'center' }); text(x, '2', MID, 164, { f: 'big', scale: 2, col: GOLD, align: 'center' }); } },
      { say: 'That ticket is a CALL OPTION: a right to buy, never a duty.',
        view: (x, d) => { bigStub(x, d); [['STRIKE', 'the agreed price: 10'], ['PREMIUM', 'what the ticket costs: 2'], ['EXPIRY', 'its last day. Then it is paper']]
          .forEach(([h, l], i) => { text(x, h, B.x + 66, 130 + i * 19, { col: COL.line, align: 'right' }); text(x, l, B.x + 74, 130 + i * 19, { f: 'txt', col: COL.white }); }); } },
      { say: "It's the last day. Slide the shop price. The line draws what your ticket pays.", set: call({ lo: 10, hi: 10 }),
        view: payoffView, slide: ['S', 0, 20] },
      { say: 'Shop wants 15? Buy at 10 with the ticket, sell at 15, keep 5. Shop wants 8? Tear it up: 0.',
        set: { all: 1, S: 15 }, view: payoffView, slide: ['S', 0, 20] },
      { say: 'That line is the PAYOFF. For a call: price less strike, but never below 0.', set: { all: 1, S: 17 },
        view: payoffView, slide: ['S', 0, 20] },
      { say: 'You try. Same ticket. On the last day the shop wants 17. What does the ticket pay?', set: { all: 1, S: 17 }, view: askStub, ask: 7,
        how: 'Price less strike: 17 - 10.' },
      { say: 'Take off the 2 you paid. Green is PROFIT. At 12 you BREAK EVEN. Under 10 you lose the 2: that is -2.',
        set: { profit: 1, S: 12 }, view: payoffView, slide: ['S', 0, 20] },
      { say: 'Shop wants 16. The ticket cost you 2. What is your PROFIT?', set: { profit: 1, S: 16 }, view: askStub, ask: 4,
        how: 'It pays 16 - 10 = 6. Then take off the 2.' },
      { say: 'The other ticket: the right to SELL at 10. A PUT. Shop wants 4? Buy at 4, sell at 10, keep 6.',
        set: { kind: 'P', profit: 0, all: 1, S: 4 }, view: payoffView, slide: ['S', 0, 20] },
      { say: 'So a put pays strike less price, never below 0. It is insurance against a fall.', set: { S: 7 },
        view: payoffView, slide: ['S', 0, 20] },
      { say: 'Careful. A put, strike 10, and the shop ends at 13. What does it pay?', set: { S: 13 }, view: askStub, ask: 0,
        how: 'Would you sell at 10 when the shop pays 13? No. You tear it up.', after: 'Nobody can make you use it.' },
      { say: 'Real ones are written on shares, not umbrellas. Same sums. Three phrases to know.', set: call({ S: 15 }),
        view: (x) => { [['IN THE MONEY', 'Using it now would pay.'], ['AT THE MONEY', 'The price is at the strike.'],
          ['OUT OF THE MONEY', 'Using it now would pay nothing.']].forEach(([h, l], i) => {
          text(x, h, B.x + 24, 58 + i * 40, { col: COL.line }); text(x, l, B.x + 24, 72 + i * 40, { f: 'txt', col: COL.white }); }); } },
      { say: 'Your go. I read a ticket, you type what it pays. Right answers hit the bag.', set: { S: 15, all: 1 }, view: payoffView,
        pose: 'cheer' }] },
    { name: 'SHADOW SHAPES', sub: 'Build any payoff', game: shapesGame, lesson: [
      { say: 'Forget premiums in here. One call. LONG means you bought it. Flat, then up. Slide the strike.',
        set: { K: 100 }, view: legsView, slide: ['K', 80, 120, 10] },
      { say: 'SHORT means you sold it. What the buyer makes, you pay. So the picture turns upside down.',
        set: { K: 0, legs: [{ kind: 'C', K: 100, n: -1 }], title: 'SHORT CALL 100' }, view: legsView },
      { say: 'A long put slopes the other way: it pays when the share ends below the strike.',
        set: { legs: [{ kind: 'P', K: 100, n: 1 }], title: 'LONG PUT 100' }, view: legsView },
      { say: 'The share itself (STOCK) is a straight slope. Bought at 100: up 1, make 1. Down 1, lose 1.',
        set: { legs: [{ kind: 'S', K: 100, n: 1 }], title: 'STOCK, BOUGHT AT 100' }, view: legsView },
      { say: 'Hold two things and their lines add up. Call plus put makes a V: a STRADDLE. It wants a big move.',
        set: { legs: [{ kind: 'C', K: 100, n: 1 }, { kind: 'P', K: 100, n: 1 }],
          parts: [{ kind: 'C', K: 100, n: 1 }, { kind: 'P', K: 100, n: 1 }], title: 'PINK CALL + BLUE PUT = GOLD' }, view: legsView },
      { say: 'Long the 90 call, short the 110. Past 110 the two slopes cancel, so it goes flat. A CALL SPREAD.',
        set: { legs: [{ kind: 'C', K: 90, n: 1 }, { kind: 'C', K: 110, n: -1 }],
          parts: [{ kind: 'C', K: 90, n: 1 }, { kind: 'C', K: 110, n: -1 }], title: 'PINK + BLUE = GOLD' }, view: legsView },
      { say: 'You try. The same two. The share ends at 125. What do they pay together?', view: legsView, ask: 20, set: { title: 'PINK 90 CALL + BLUE SHORT 110 CALL = GOLD' },
        how: 'The 90 call pays you 125 - 90 = 35. The 110 call costs you 125 - 110 = 15.', after: 'And 20 again at 130. That is the flat part.' },
      { say: 'Each thing you buy or sell is a LEG. Read a shape left to right: every bend is a strike.', set: { title: 'WE WRITE THIS ONE +C90 -C110. TWO LEGS' }, view: legsView },
      { say: 'I throw a shadow. You pick the legs that make it. The fewest that will do it is PAR. ENTER lifts them up.', view: legsView,
        pose: 'cheer' }] },
    { name: 'PARITY PADS', sub: 'Prices that disagree', game: () => quiz(PADS), lesson: [
      { say: 'Four pieces, two bags. Both bags must pay the same on the last day, wherever the stock ends. Pack them.', build: 1, set: { row: 0, where: { call: 0, put: 0, share: 0, cash: 0 } }, view: buildView },
      { say: 'Do not take my word for it. Slide the last day anywhere. When does the call help? When does the put?', set: { S1: 120 }, view: bagsView, slide: ['S1', 60, 140, 5] },
      { say: 'Same ending, so they must cost the same today. What is the put worth?', view: costView, ask: 8, how: 'Bag A costs 12 + 100 = 112. Bag B already has 104 in it.' },
      { say: 'Now a shop sells that put for 5. How much too cheap is bag B?', set: { gap: 1 }, view: costView, ask: 3, how: 'Bag A costs 112. Bag B costs 5 + 104 = 109.', after: 'Free money. We call that ARBITRAGE.' },
      { say: 'Take it: sell the dear bag, buy the cheap one. Sell the call, buy the put, buy the share. That costs you 97 today.', set: { q: { C: 12, P: 5, S: 104, K: 100, rate: 0 }, pads: [-1, 1, 1], note: '+12 - 5 - 104 = -97. ON THE LAST DAY: +100' }, view: parityView },
      { say: 'Last day: share over 100, they use the call and pay you 100. Under, your put gets you 100. Always 100 for 97. Keep 3.', view: parityView },
      { say: 'Short form. CALL + CASH = PUT + STOCK, with a piece moved across each way. That is PUT-CALL PARITY.', set: { eq: 1 }, view: parityView },
      { say: 'If C - P is under S - K, flip all three: buy call, sell put, sell share. Selling a share you borrowed is SHORTING.',
        set: { eq: 0, q: { C: 5, P: 4, S: 102, K: 100, rate: 0 }, pads: [1, -1, -1], note: 'C - P = 1, S - K = 2' }, view: parityView },
      { say: 'Your go. Prices agree? Press ENTER and touch nothing. If not, trade all three. Gloves up.', view: parityView, pose: 'cheer' }] },
    { name: "WHAT'S IT WORTH", sub: 'Fair price from chances', game: () => quiz(WORTH), lesson: [
      { say: 'A die that pays you its number. On average, 3.5. So 3.5 is its FAIR PRICE: nobody gains in the long run.',
        set: { q: { game: 'dice', n: 1, plain: 1 }, title: 'ONE DIE', sum: '(1+2+3+4+5+6) / 6 = 3.50' }, view: chancesView },
      { say: 'Now a call on the die, strike 4. Rolls 1 to 4 pay 0. A 5 pays 1, a 6 pays 2. Average all six.',
        set: { q: { game: 'dice', n: 1, kind: 'C', K: 4 }, title: 'CALL ON ONE DIE, STRIKE 4', sum: '(1 + 2) / 6 = 0.50' },
        view: chancesView },
      { say: 'You try. Strike 3 now, so 4, 5 and 6 pay. Fair price?', set: { q: { game: 'dice', n: 1, kind: 'C', K: 3 }, title: 'CALL ON ONE DIE, STRIKE 3', sum: '' },
        view: chancesView, ask: 1, how: 'Add what the six rolls pay, 1 + 2 + 3 = 6, then share by all 6.' },
      { say: 'Two dice: 9 comes up 4 ways, 12 only 1. So count ways times payoff, then share by all 36 ways.',
        set: { q: { game: 'dice', n: 2, kind: 'C', K: 8 }, title: 'CALL ON TWO DICE, STRIKE 8',
        sum: '(4x1 + 3x2 + 2x3 + 1x4) / 36 = 20/36' }, view: chancesView },
      { say: 'Now a share at 100. One coin flip: up 10 or down 10. The call pays 10 or 0, so it is worth 5.',
        set: { q: coin(10), sum: '(10 + 0) / 2 = 5.00', title: 'CALL, STRIKE 100, ONE FLIP' }, view: chancesView },
      { say: 'Slide the size of the jump. Traders call that size VOLATILITY. Watch the call.',
        set: { q: coin(10), step: 10, slidey: 1, sum: '' },
        view: (x, d) => { d.q = coin(d.step); chancesView(x, d); }, slide: ['step', 2, 30, 2] },
      { say: 'More volatility, dearer option. The bad side stops at 0. The good side keeps growing.',
        view: (x, d) => { d.q = coin(d.step); chancesView(x, d); }, slide: ['step', 2, 30, 2] },
      { say: 'Two flips now, strike 90. It is worth 12.50. The middle comes up two ways.',
        set: { slidey: 0, q: { game: 'coin', n: 2, kind: 'C', K: 90, S0: 100, step: 10 }, title: 'SHARE AT 100, STRIKE 90, TWO FLIPS',
          sum: '(1x30 + 2x10) / 4 = 12.50' }, view: chancesView },
      { say: 'But use it today and you get only 100 - 90 = 10. The other 2.50 is for waiting: TIME VALUE.',
        set: { title: 'WORTH 12.50, PAYS 10 TODAY', sum: '12.50 - 10 = 2.50 TIME VALUE' }, view: chancesView },
      { say: 'Name the fair price, to the penny or as a fraction. I have worn both helmets.', view: chancesView, pose: 'cheer' }] },
    { name: 'THE TIGHTROPE', sub: 'Stay level: delta hedging', game: ropeGame, lesson: [
      { say: 'You sold 100 calls, strike 100. If the share climbs, you owe a lot. Up here we fix that.', set: {}, view: beamView },
      { say: 'Next step each call is worth 6 or 2. So the call moves 4 while the share moves 8.', set: { work: 1 }, view: beamView },
      { say: 'Share moves 1, call moves a half. That is DELTA: the change in the option over the change in the share.',
        set: { work: 2 }, view: beamView },
      { say: 'Now hold some shares. What the calls cost you, the shares pay back. Slide until up and down match.', set: { hold: 0, work: 0 },
        view: beamView, slide: ['hold', 0, 100, 5] },
      { say: '50 shares: 100 calls times 0.50. Up or down, you end the same. That is DELTA HEDGING.', set: { hold: 50 },
        view: beamView, slide: ['hold', 0, 100, 5] },
      { say: 'You try. New prices. How many shares balance 100 calls?', set: { nine: 1 }, view: beamView, ask: 75,
        how: 'The call moves 9 - 3 = 6. The share moves 8. Delta is 6 / 8. Then times 100.' },
      { say: 'But delta will not sit still. Low prices: near 0. High prices: near 1. How fast it changes is GAMMA.', set: {},
        view: gammaView },
      { say: 'Gamma is biggest near the strike. There you keep buying shares as they rise and selling as they fall. That costs.',
        view: gammaView },
      { say: 'Now let time pass and the share sit still. The call melts, a bit each step. That is THETA.', view: thetaView },
      { say: 'You sold: theta pays you, gamma costs you. For a buyer it is the other way round. At a fair price they cancel on average.',
        view: thetaView },
      { say: 'Each step: work out delta, times 100, hold that many shares. No clock up here. Just the drop.', set: { hold: 50, nine: 0 },
        view: beamView, pose: 'cheer' }] },
    { name: 'THE AUDIT', sub: 'One case, start to finish', game: auditGame, lesson: [
      { say: 'Somebody got one line of our book wrong. Work the option out from nothing: payoff, floor, tree, parity, hedge. Then we open the book. I brought three helmets.', pose: 'cheer',
        view: x => { ticket(x, B.x + 27, 34, 200, 114, { head: 'CASE FILE', headCol: '#5a4a2a', perf: 'lr' }); ['No interest. The share moves by fair coin flips.', 'Each answer goes on your sheet. The next one needs it.', 'No clock. Paper is fine. Three mistakes and it goes back in the drawer.'].reduce((y, l) => para(x, l, B.x + 40, y, 178, C.ink, 11) + 4, 58); } }] },
  ];

  // ---------- starting and finishing a station
  function start(i, again) {
    if (!open(i)) { sfx('block'); say(`Clear ${STATIONS[i - 1].name.toLowerCase()} first. One star will do.`); return; }
    at = i; hats.forEach((h, k) => { h.visible = i === 5; h.userData.fly = null; }); sfx('confirm'); const onBeam = i === 4; beam.visible = onBeam; sack.visible = !onBeam; tilt = 0;
    if (onBeam) { hero.root.rotation.y = .2; hero.root.position.set(-3, .46, .25); }
    const go = () => { keep(i, { met: 1 }); mode = 'play'; max.pose('idle');
      hero.pose(onBeam ? 'wave2' : i === 1 ? 'liftLow' : 'guard'); game = STATIONS[i].game(); };
    if (mark(i).met && !again) { mode = 'play'; go(); } else teach(STATIONS[i].lesson, go, true);
  }
  function finish(score, misses, lvl, books, book) {
    score = clamp(score); const first = (mark(at).best || 0) < PASS && score >= PASS, audit = at === 5,
      xp = Math.round(score < PASS ? score * 60 : 40 + (score - PASS) / (1 - PASS) * 80);
    end = { score, misses, books, book, first, xp, t: 0, stars: stars(score) }; mode = 'end'; game = null; tilt = 0;
    keep(at, { best: Math.max(mark(at).best || 0, score), lvl: clamp(Math.round(lvl), 1, 5) });
    ctx.record({ xp, skill: { options: score, ...(at === 3 ? { prob: score } : at === 5 ? { mental: score } : {}) },
      best: { ['options-' + (at + 1)]: Math.round(score * 100) } });
    say(audit ? (score >= PASS ? 'Signed. Hats off! The spare ones. I am not a maniac.' : 'I am out of helmets. The book goes back in the drawer, wrong line and all. Another case?') : score >= .9 ?
      'Perfect form. I nearly took a helmet off.' : score >= PASS ?
      'Signed off. In pencil.' : 'We go again. Safety first, then again.');
    sfx(score >= PASS ? 'bell3' : 'sad'); if (score >= .9) sfx('cork', { vol: .7 }); if (score >= PASS) sfx('crowdUp', { vol: .7 }); hero.pose(score >= PASS ? 'cheer' : 'sweat');
    max.pose(score >= .9 ? 'cheer' : 'shrug');
  }
  function drawEnd(x) {
    if (end.book && end.score >= PASS) return drawSigned(x);
    const e = end, s = STATIONS[at]; text(x, s.name, MID, 38, { f: 'big', col: GOLD, align: 'center' });
    for (let i = 0; i < 3; i++) star(x, MID - 30 + i * 22, 45, i < e.stars && e.t > .3 + i * .25);
    text(x, `${Math.round(e.score * 100)}%   +${e.xp} XP`, MID, 76, { col: COL.white, align: 'center' });
    let y = e.books ? 89 : 92;
    if (e.books) { // hedged against unhedged, all three walks, on one scale
      const big = Math.max(60, ...e.books.flatMap(b => [Math.abs(b.bare), Math.abs(b.hedged)])), W2 = 70, mid = MID + 14;
      e.books.forEach((b, i) => [[b.bare, 'NO SHARES'], [b.hedged, 'BALANCED']].forEach(([v, name], k) => {
        const Y = y + i * 20 + k * 9, w = Math.round(Math.abs(v) / big * W2);
        text(x, name, B.x + 10, Y + 1, { col: k ? COL.white : COL.dim });
        rect(x, v < 0 ? '#d8324a' : '#1f9a62', v < 0 ? mid - w : mid, Y - 6, Math.max(1, w), 6);
        text(x, signed(v), B.x + B.w - 6, Y + 1, { col: v < 0 ? COL.bad : COL.good, align: 'right' });
      })); rect(x, COL.white, mid, y - 8, 1, 60); y += 66;
    }
    if (!e.misses.length) { if (!e.books) para(x, e.first && at < 5 ?
      `Nothing missed. Next station open: ${STATIONS[at + 1].name.toLowerCase()}.` : 'Nothing missed. Go again: it gets harder with you.', B.x + 12, y + 6, B.w - 24); }
    else for (const m of e.misses.slice(e.books ? -1 : -2)) {
      const why = `${e.books || /side is|no trade/.test(m.why) ? '' : `Right: ${m.right}. `}${m.why}`;
      if (y + (wrap(m.q, B.w - 20).length + wrap(why, B.w - 20).length) * 11 > 204) break; y = para(x, m.q, B.x + 10, y, B.w - 20, COL.dim, 11);
      y = para(x, why, B.x + 10, y, B.w - 20, COL.white, 11) + 4;
    }
    chips(x, [['ENTER', e.first && at < 5 ? `NEXT: ${STATIONS[at + 1].name}` : 'THE PATH', toPath], ['R', 'GO AGAIN', again]]);
  }
  const star = (x, X, Y, on) => { const c = on ? '#ffcf4a' : '#3a3158';
    [[7, 0, 2, 3], [6, 3, 4, 2], [0, 5, 16, 2], [2, 7, 12, 2], [4, 9, 8, 2], [3, 11, 10, 2], [2, 13, 4, 2],
    [10, 13, 4, 2]].forEach(([a, b, w, h]) => rect(x, c, X + a, Y + b, w, h)); };
  // a fresh screen, so the next go is saved as its own result
  const toPath = () => { sfx('confirm'); ctx.go('options', { at: end.first && at < 5 ? at + 1 : at }); };
  const again = () => { sfx('confirm'); ctx.go('options', { at, play: 1 }); };

  // ---------- the path: which station next
  let lit = at; // the lit row slides to the station you pick
  function drawPath(x) {
    lit += (at - lit) * .4; if (Math.abs(at - lit) < .02) lit = at; const LY = Math.round(42 + lit * 25);
    rect(x, '#4a3a18', B.x + 6, LY, B.w - 12, 25); rect(x, '#ffb627', B.x + 6, LY, B.w - 12, 1); rect(x, '#ffb627', B.x + 6, LY + 24, B.w - 12, 1); rect(x, COL.line, B.x + 6, LY, 3, 25);
    text(x, 'THE OPTIONS RACK', MID, 36, { f: 'big', col: GOLD, align: 'center' });
    STATIONS.forEach((s, i) => {
      const Y = 42 + i * 25, on = i === at, ok = open(i);
      if (i) rect(x, ok ? COL.line : '#4b4362', B.x + 22, Y - 4, 2, 8); rect(x, ok ? '#ffb627' : '#4b4362', B.x + 14, Y + 3, 18, 18);
      text(x, i + 1, B.x + 23, Y + 16, { col: C.ink, align: 'center' });
      text(x, s.name, B.x + 40, Y + 10, { col: ok ? '#fff' : '#a79dc6' });
      text(x, ok ? s.sub : `Opens after ${STATIONS[i - 1].name.toLowerCase()}`, B.x + 40, Y + 22,
        { f: 'txt', col: on ? '#fff0c0' : ok ? '#d9cfee' : '#a79dc6' });
      if (ok) for (let k = 0; k < 3; k++) star(x, B.x + 192 + k * 18, Y + 5, k < stars(mark(i).best || 0));
      hot.push({ x: B.x + 6, y: Y, w: B.w - 12, h: 25, act: () => { if (at === i) start(i); else move(i - at); } });
    });
    chips(x, [['UP DOWN', 'PICK'], ['ENTER', 'START', () => start(at)],
      ...(mark(at).met ? [['L', 'LESSON AGAIN', () => start(at, true)]] : []), ['Q', 'LEAVE', leaveRoom]]);
  }
  const move = d => { at = (at + d + 6) % 6; sfx('move'); };
  const leaveRoom = () => { sfx('door'); ctx.exit(); };
  const HELLO = ['Bands, bags and options. Sign here. And here. Start at the top.', 'Back again? Same helmet policy.',
    'The market can go to zero. So can your knees. Stretch.'];

  const scr = {
    scene, camera, bg: '#0d0a1a', grade: { exposure: 1.28, vignette: .3, flash: 0 }, hot, start, say,
    get mode() { return mode; }, get game() { return game; }, get lesson() { return lesson; }, get at() { return at; },
      get end() { return end; }, tables: M,
    confirm() {
      if (mode === 'path') return start(at);
      if (mode === 'lesson') { if (speech && speech.n < speech.s.length) { speech.n = speech.s.length; return;
        } if (lesson.steps[lesson.i].build && !buildDone(lesson.d)) { sfx('block', { vol: .4 }); return say('LEFT puts a piece in bag A, RIGHT puts it in bag B. All four, please.'); } if (lesson.d.open) return tryIt(); sfx('select', { vol: .5 }); return nextStep(); }
      if (mode === 'play') return game?.confirm();
      if (end.t > .6) toPath();
    },
    press(code, repeat) {
      if (mode === 'path') { const d = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code]; if (d) move(d);
        else if (code === 'KeyL' && mark(at).met && !repeat) start(at, true); else return false; return true; }
      if (mode === 'lesson') { if (lesson.steps[lesson.i].build) return buildKey(lesson.d, code); if (lesson.d.open) return typeInto(lesson, code); if (slideKeys[code]) { slide(slideKeys[code]); return true; } return false; }
      if (mode === 'end') { if (code !== 'KeyR' || repeat) return false; again(); return true; }
      return game?.press(code, repeat) || false;
    },
    back() { if (mode === 'path') { leaveRoom(); return true; } if (mode === 'end') { toPath(); return true; }
      if (mode === 'lesson' && lesson.main) { sfx('back'); ctx.go('options', { at }); return true; } return false; },
    leave() { game = null; },
    update(dt, t, beat) {
      age += dt; if (speech) { const a = speech.n, L = speech.s.length; speech.n = Math.min(L, a + dt * LETTERS);
        if (a < L) ctx.audio.speak?.('max', speech.s, a, speech.n, { vol: .8, pan: -.4 }); else speech.t += dt;
      if (mode !== 'lesson' && speech.t > 4 && !(mode === 'play' && game?.phase === 'show' && !game.ok)) speech = null; }
      max.talking = !!speech && speech.n < speech.s.length;
      if (lesson) lesson.d.t += dt; if (end) { const was = end.t; end.t += dt;
        if (end.book && end.score >= PASS) { if (was <= 1.1 && end.t > 1.1) { sfx('heavy'); shake = .12; } [2, 1, 0].forEach((k, n) => { const T1 = 1.7 + n * .45; if (was <= T1 && end.t > T1 && hats[k].visible && !hats[k].userData.fly) { flyHat(hats[k], n % 2 ? 1 : -1); hats[k].userData.fly.y = 6; sfx('whoosh', { vol: .5 }); max.pose('cheer'); } }); }
        else for (let i = 0; i < end.stars; i++) if (was <= .3 + i * .25 && end.t > .3 + i * .25) sfx('stamp'); }
      if (mode === 'play') game?.update(dt);
      pops.forEach(p => { p.t += dt; }); pops = pops.filter(p => p.t < 1.1); shake *= Math.exp(-7 * dt);
      swingV += (-swing * 26 - swingV * 2.2) * dt; swing += swingV * dt; sack.rotation.z = -swing * .3;
      camera.position.set(home.x + Math.sin(t * 71) * shake, home.y + Math.cos(t * 83) * shake, home.z);
      const beatOn = Math.floor(t * (mode === 'end' || (mode === 'play' && game?.phase === 'show' && game.ok) ? 7 : 1.6)) % 2; lights.forEach((l, i) => { l.scale.setScalar(1); l.position.z = i === beatOn ? 0 : -.26; }); // unlit bulbs sink into the frame
      walker.position.set(-4.2 + Math.sin(t * .35) * 1.7, 4.8, -1); walker.rotation.z = Math.sin(t * 1.9) * .16;
      const lean = beam.visible ? -tilt * .7 : 0;
      plank.rotation.z += (lean + Math.sin(t * 1.7) * .012 - plank.rotation.z) * (1 - Math.exp(-7 * dt));
      if (beam.visible) hero.root.rotation.z = plank.rotation.z * .6;
      max.nodBeat = .5; max.update(dt, t, beat.phase); moveHats(dt); hero.update(dt, t, beat.phase);
    },
    draw(x, t) {
      hot.length = 0; x.drawImage(boardArt ||= paintBoard(), B.x, B.y, B.w, B.h); shine = t;
      if (mode === 'path') drawPath(x); if (mode === 'end') drawEnd(x); if (mode === 'play') game?.draw(x, t);
      if (mode === 'lesson') {
        const s = lesson.steps[lesson.i], more = lesson.i < lesson.steps.length - 1; s.view(x, lesson.d); if (lesson.d.open) entryBox(x, lesson.entry, 168, t, 'YOU SAY');
        const making = s.build && !buildDone(lesson.d);
        chips(x, [...(making ? [['UP DOWN', 'PIECE'], ['LEFT', 'BAG A', () => putPiece(lesson.d, lesson.d.row, 'A')], ['RIGHT', 'BAG B', () => putPiece(lesson.d, lesson.d.row, 'B')]] : []), ...(s.slide ? [['LEFT', 'LESS', () => slide(-1)],
          ['RIGHT', lesson.d.moved ? 'MORE' : 'SLIDE IT!', () => slide(1)]] : []), ...(lesson.d.open ? [['0-9', 'TYPE IT']] : []), ...(making ? [] : [['ENTER', lesson.d.open ? 'ANSWER' : more ? 'NEXT' : 'START', scr.confirm]]), ...(!lesson.main ? [] : [['Q', 'STOP', scr.back]])]);
        text(x, `${lesson.i + 1} / ${lesson.steps.length}`, 391, 215, { col: COL.dim, align: 'right' });
      }
      for (const p of pops) { const k = clamp(p.t / .12), up = p.t * 14;
        text(x, p.s, p.X, p.Y - up, { f: 'big', col: p.col, out: '#1a1028', align: 'center',
        scale: k < 1 && p.scale < 2 ? 2 : p.scale }); }
      if (mode !== 'path') tape(x, STATIONS[at].name, B.x + 6, B.y - 13, { col: '#ff9a4a' });
      if (speech) { const rows = wrap(speech.s, 118), h = rows.length * 11 + 8;
        bubble(x, rows, 5, Math.max(4, 88 - h), 24, 104, { shown: speech.n }); }
    },
  };
  if (args.play && open(at)) start(at); else say(HELLO[Object.keys(room()).length ? 1 + ctx.seed % 2 : 0]);
  return scr;
}
