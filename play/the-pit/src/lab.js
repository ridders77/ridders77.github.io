// The Research Lab: Dr. Polly Nomial, three experiments, no sleep. The rules and the sums are in lab-rules.js; this is the room and the show.
import { THREE, T, fx, mat, box, plane, cyl, ball, torus, limb, group, at, sun, point, specks, cam, project, bake, OL, tex, fitted, lerp, clamp, pool } from './kit.js';
import * as P from './props.js';
import { make } from './cast.js';
import { text, ticket, tape, key, dark, rect, bubble, wrap, width, C } from './hud.js';
import { TOUCH } from './touch.js';
import * as L from './lab-rules.js';

const GOLD = ['#fff6d8', '#ffd45a', '#ff9a3a'], LETTERS = 42, ROUNDS = { coin: 5, real: 6, napkin: 6 };
const BAG_COL = ['#d8324a', '#2f7fd0', '#e8a92a'], pc = p => Math.round(p * 100) + '%', odds = p => (p > .995 ? '>99%' : p < .005 ? '<1%' : pc(p)), signed = n => (n > 0 ? '+' : '') + n;
const MENU = [
  { id: 'coin', name: 'COIN KID', line: 'Which bag did my coin come from? Flips cost money.', skill: 'prob' },
  { id: 'real', name: 'REAL OR NOISE', line: 'One of my findings is true. The rest are luck in a lab coat.', skill: 'stats' },
  { id: 'napkin', name: 'ON A NAPKIN', line: 'Big sums, small napkin. Give me a range you trust.', skill: 'mental' },
];
// Said once each, the first time the thing turns up.
const TEACH = {
  hello: ["You're Tick? Polly Nomial. Doctor. Mind the cables.", 'I have three experiments running. All of them are on you.'],
  coin: ['Each bag is full of bent coins. The label says how often they land heads.', "I pick a bag in secret and take one coin. Flip it: that's ENTER."],
  uneven: ["New: I don't keep the same number of each bag now. Read the slip, top left.", '3 OF 4 BAGS means it is 3 to 1 on before you flip at all. Start there, then let the flips move you.'],
  three: ['Three bags now. Same job, one more key: 1, 2 or 3.', 'The slip says how many of each I keep. Call the likeliest, even if it is under half.'],
  real: ['One of my charts has a real trend. The other is luck wearing its coat.', 'Weigh the tilt against the scatter. Big tilt, tight dots: likely real.',
    'I score each with a t: the tilt, over how much luck alone could tilt it. Past 3 is rarely luck.',
    "Pick one, then say how sure you are. The surer you say, the more a wrong one costs.", "So say what you really believe. If your 80s come in 8 times in 10, that earns the most. 50 means no idea, and scores 0."],
  napkin: ['A sum too long to do. Good. Do it roughly.', "Give a LOW and a HIGH, so you're 90% sure the answer is in between.", 'Narrow pays more. Missing costs a lot more. K, M and B add the zeros.'],
  table: ['STANDARD ERROR: how far an average drifts by luck. Daily swing over the root of the days.', 'T-STATISTIC: the average divided by that. Luck alone beats 2 about one time in 40.',
    'So hunt the biggest t. Not the biggest average.'],
  tried: ["I tried a lot of signals. This is my best one! Isn't it lovely?", "Keep the best of many and you mostly keep luck. That's OVERFITTING.", 'The best of 40 duds often has a t above 2. So ask for more than 2.'],
  split: ['OLD is data I tuned on. NEW is data the signal had never seen.', 'I tried 40 versions on the old data, so it flatters me. The new data does not.'],
  outlier: ['One wild dot can draw a trend all by itself. I do type fast.', 'Cover it with your thumb. Do the others still lean?'],
};
const YAY = ['Correct! Annoying, but correct.', 'Yes! Publish it.', 'Right. I had that at the 39th decimal.', 'Lovely. Peer reviewed by me.'];
const NAY = ['Nope. Science hurts.', "Wrong. I'll name the error bar after you.", 'No! But a very confident no.', 'Ah. The data disagrees with you.'];

// ---------- the room
function whiteboard() {
  return tex(200, 96, (x, w, h) => {
    x.fillStyle = '#e9eef0'; x.fillRect(0, 0, w, h); x.font = '8px Silkscreen';
    const put = (s, a, b, c) => { x.fillStyle = c; x.fillText(s, a, b); };
    put('y = a + bx + cx2 + dx3', 6, 12, '#2a4a9a'); put('+ ex4 + fx5 + ... + x39', 6, 23, '#2a4a9a'); put('FITS!!', 150, 23, '#d8324a');
    put('DO NOT WIPE', 128, 90, '#d8324a'); put('n = 40', 8, 88, '#1f7a56'); put('coffee = 0', 60, 88, '#1f7a56');
    x.strokeStyle = '#1c2030'; x.beginPath(); x.moveTo(12, 34); x.lineTo(12, 76); x.lineTo(120, 76); x.stroke();
    x.strokeStyle = '#d8324a'; x.beginPath(); for (let i = 0; i <= 106; i++) x.lineTo(13 + i, 55 + Math.sin(i * .33) * 9 * Math.cos(i * .09) - i * .08); x.stroke();
    x.fillStyle = '#2a4a9a'; for (let i = 0; i < 13; i++) x.fillRect(13 + i * 8, 53 + Math.sin(i * 2.7) * 9 | 0, 3, 3);
    x.strokeStyle = '#2a4a9a'; x.beginPath(); for (let i = 0; i <= 50; i++) x.lineTo(136 + i, 72 - 34 * Math.exp(-(((i - 25) / 9) ** 2))); x.stroke();
  }, 4.4, 2.1);
}
function buildRoom() { // a greenhouse that grew computers
  const fixed = new THREE.Group(), floor = mat('#fff', { map: T.check('#3a4a52', '#2e3c48') }), steel = '#4a5a6e', wood = '#8a5a3a', frame = '#7ab0a0';
  const night = fitted(tex(160, 96, (x, w, h) => {
    const k = x.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#1c1250'); k.addColorStop(.6, '#5a2c98'); k.addColorStop(1, '#a04ab0'); x.fillStyle = k; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) { const bh = 14 + (i * 29) % 30; x.fillStyle = i % 2 ? '#1a1040' : '#241650'; x.fillRect(i * 9, h - bh, 10, bh); x.fillStyle = '#ffcf6a'; for (let j = 0; j < 3; j++) x.fillRect(i * 9 + 2 + (i * j) % 6, h - bh + 4 + j * 6, 1, 2); }
    x.fillStyle = 'rgba(200,190,255,.7)'; for (let i = 0; i < 60; i++) x.fillRect((i * 53) % w, (i * 31) % h, 1, 2 + i % 4);
  }), .55);
  fixed.add(plane(20, 8, night, 0, 3.6, -3.5), plane(18, 12, floor, 0, 0, 2, [-Math.PI / 2, 0, 0]), box(18, .7, .3, '#3c5a50', 0, .35, -3.2));
  for (let x = -6; x <= 6.1; x += 1.2) fixed.add(box(.09, 4.2, .12, frame, x, 2.4, -3.2), limb([x, 4.3, -3.2], [x * .92, 6.2, 1.5], .05, .05, frame, 4)); // glazing bars, then the roof
  for (const y of [.75, 2, 3.2, 4.3]) fixed.add(box(18, .08, .14, frame, 0, y, -3.18));
  fixed.add(box(5.5, 4.4, .1, '#9aa4b0', -2.6, 2.35, -2.95), plane(5.3, 4.2, fitted(whiteboard(), 0), -2.6, 2.35, -2.88), box(5.3, .07, .22, '#9aa4b0', -2.6, .3, -2.8));
  // old screens stacked to the roof, with cables hanging off them like vines
  const green = ['#5affb0', '#ffb627', '#c08aff', '#6ad0ff'];
  fixed.add(at(P.desk(3.6, wood, steel), 2.85, 0, -2.1));
  for (let i = 0; i < 15; i++) { const c = i % 4, r = Math.floor(i / 4); fixed.add(at(P.crt(green[(i * 3) % 4], i % 3 ? '#a89c84' : '#7a8a94'), 1.45 + c * .93 + (r % 2) * .1, .87 + r * .69, -2.2, (1.5 - c) * .14 + Math.sin(i * 5) * .1)); }
  for (let i = 0; i < 12; i++) { // vines
    const x = .4 + i * .52, y0 = 4.9, len = 1 + (i * 37 % 19) / 9, col = i % 3 ? '#2f8a4a' : i % 2 ? '#7a3ac0' : '#1d2a24', z = -1.5 + (i % 3) * .3; let [px, py] = [x, y0];
    for (let k = 1; k <= 4; k++) { const nx = x + Math.sin(i * 2 + k * 1.3) * .14, ny = y0 - len * k / 4; fixed.add(limb([px, py, z], [nx, ny, z], .028, .028, col, 4)); if (i % 3) fixed.add(box(.17, .025, .11, k % 2 ? '#4ac85a' : '#2f9a4a', nx + (k % 2 ? .09 : -.09), ny, z + .02, [.4, k, k % 2 ? .5 : -.5])); [px, py] = [nx, ny]; }
    fixed.add(i % 3 ? box(.06, .1, .06, '#e9e4d6', px, py - .05, z) : box(.09, .14, .06, '#ffcf4a', px, py - .07, z));
  }
  const plant = (x, z, s) => { fixed.add(OL(cyl(.26 * s, .19 * s, .42 * s, 8, '#b8583a', x, .21 * s, z))); for (let i = 0; i < 8; i++) { const a = i * 2.4, r = (.35 + (i % 3) * .14) * s, y = (.75 + (i % 4) * .22) * s; fixed.add(limb([x, .4 * s, z], [x + Math.cos(a) * r, y, z + Math.sin(a) * r], .02, .07 * s, i % 2 ? '#3aa84a' : '#247a44', 4), box(.26 * s, .03, .15 * s, i % 2 ? '#5ad05a' : '#2f9a4a', x + Math.cos(a) * r * 1.2, y, z + Math.sin(a) * r * 1.2, [0, -a, .3])); } };
  plant(4.15, 1.9, 1.15); plant(.75, -1.7, 1); plant(-5, .6, 1.2);
  // the coffee experiment: far too much glass for one cup
  const cx = 3.95, cz = -.35;
  fixed.add(at(P.desk(1.1, wood, steel, .7), cx, 0, cz), OL(group(box(.4, .55, .35, '#c8323e', cx + .2, 1.15, cz), box(.3, .06, .02, mat('#5affb0', { glow: 1.5 }), cx + .2, 1.3, cz + .18), cyl(.12, .16, .26, 9, mat('#7a3ac0', { glow: .6 }), cx - .25, 1.0, cz + .05), limb([cx - .25, 1.13, cz + .05], [cx - .25, 1.6, cz], .035, .035, '#dfeaf0', 5), limb([cx - .25, 1.6, cz], [cx + .2, 1.6, cz], .035, .035, '#dfeaf0', 5), limb([cx + .2, 1.6, cz], [cx + .2, 1.4, cz], .035, .035, '#dfeaf0', 5), cyl(.08, .06, .13, 8, '#fffaf0', cx - .02, .95, cz + .22))));
  fixed.add(P.papers(20, -4.5, 3.4, -1.8, 2.2), box(3.4, .07, .1, mat('#d08aff', { glow: 1.8 }), 2.9, 3.98, -1.5)); // grow light
  // the bench at the front, where the coins are flipped
  fixed.add(OL(group(box(4.4, .12, 1.2, wood, -1.55, .84, 1.15), box(4.3, .5, .08, '#4a3a4e', -1.55, .55, 1.6), box(.12, .8, 1, '#4a3a4e', .5, .4, 1.15), box(.12, .8, 1, '#4a3a4e', -3.6, .4, 1.15))));
  return bake(fixed);
}
function sack(col) {
  const g = OL(group(ball(.27, mat(col, { flat: false }), 0, .22, 0, [1, .86, .9]), cyl(.1, .17, .16, 9, col, 0, .46, 0), torus(.11, .03, '#f0e6cc', 0, .47, 0, [Math.PI / 2, 0, 0], 9), cyl(.17, .1, .1, 9, col, 0, .56, 0)));
  const root = new THREE.Group(); root.add(bake(g)); return root;
}
function coinMesh() { // gold side heads, steel side tails
  const g = new THREE.Group(); g.add(cyl(.2, .2, .03, 14, mat('#ffcf4a', { glow: .25 }), 0, .016, 0), cyl(.2, .2, .03, 14, mat('#9fb0c8', { glow: .15 }), 0, -.016, 0), box(.05, .02, .2, '#8f5a14', 0, .036, 0), box(.2, .02, .05, '#46536a', 0, -.036, 0));
  OL(g, true); return g;
}

export function createLab(ctx, args = {}) {
  const { sfx } = ctx, scene = new THREE.Scene(), eye = [0, 2.3, 7.6], aim = [0, 1.45, 0], camera = cam(32, eye, aim), hot = [];
  scene.fog = new THREE.Fog('#1c1440', 11, 24); scene.add(buildRoom());
  const polly = make('polly', { pose: 'type' }); polly.root.position.set(2.35, 0, .35); polly.root.rotation.y = -.28; polly.nodBeat = .5; scene.add(polly.root);
  // Polly always has a clipboard on the go: she writes while you think
  const pad = group(box(.34, .03, .42, '#8a5a3a', 0, 0, 0), box(.29, .02, .36, '#fffaf0', 0, .022, .01), box(.12, .03, .04, '#c9ccd8', 0, .035, -.18), ...[0, 1, 2, 3].map(i => box(.2 - (i % 2) * .05, .005, .015, '#4a5ad0', -.02, .035, -.1 + i * .065))), pencil = box(.025, .2, .025, '#ffb627', 0, 0, 0);
  pad.position.set(.04, 1.17, .66); pad.rotation.set(.75, 0, .06); pencil.rotation.set(.3, 0, -.5); polly.root.add(pad, pencil);
  let writing = true; const strike = polly.pose; polly.pose = (p, sp) => { writing = p === 'type'; return strike(p, sp); };
  scene.add(new THREE.HemisphereLight('#8a7ae0', '#1f5a40', 1.7), sun('#f0ffd8', 2.1, [-4, 8, 9], [0, 0, 0], 8, 1024), point('#4affa0', 9, 2.7, 1.7, -.9), point('#b04aff', 34, 3.2, 3.8, .2), point('#4affa0', 12, -4.6, 2, 1),
    pool(-1.5, .91, 1.15, 1.4, '#ffe2a0', .35), specks(30, [-4, 4, .5, 4, -2, 3], ['#bff0e0', '#ffe9b0'], .03, .6));
  const sacks = BAG_COL.map(c => { const s = sack(c); s.visible = false; scene.add(s); return s; }), coin = coinMesh(); coin.visible = false; scene.add(coin);

  const steam = [0, 1, 2].map(i => { const m = ball(.07, new THREE.MeshBasicMaterial({ color: '#e8d8ff', transparent: true, opacity: .3, depthWrite: false }), 3.93, 1.1, -.13, 1, 6, 5); m.userData.i = i; scene.add(fx(m)); return m; });

  // ---------- memory
  const memory = () => ctx.save.data.rooms.lab || {};
  const keep = change => ctx.save.put({ rooms: { ...ctx.save.data.rooms, lab: { ...memory(), ...change } } });
  const of = id => ({ level: 1, plays: 0, ...memory()[id] }), put = (id, change) => keep({ [id]: { ...of(id), ...change } });
  const seen = k => !!memory().seen?.[k], see = k => keep({ seen: { ...memory().seen, [k]: 1 } });
  const seedOf = (() => { const u = L.rng(ctx.seed); return () => Math.floor(u() * 2 ** 31); })();

  // ---------- show business
  let shake = 0, time = 0, talk = null, exp = null, menuAt = Math.max(0, MENU.findIndex(m => m.id === args.at)), sure = 0;
  const pops = [], bits = [];
  const pop = (s, x, y, col = '#fff', scale = 1) => pops.push({ s, x, y, col, t: 0, scale });
  const confetti = (x, y, n = 26) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: Math.sin(i * 9.1) * 90, vy: -60 - (i * 37 % 90), t: 0, c: ['#ff4f7a', '#ffcf4a', '#3fe0c0', '#fff4dc'][i % 4] }); };
  /** Polly speaks. Enter finishes a line, then moves on. keepOn: the words stay up but do not hold up the game. */
  function say(lines, then, keepOn = false) { talk = { lines: [lines].flat(), i: 0, n: 0, then, keepOn }; if (!keepOn) sfx('select', { vol: .4 }); }
  const teach = (k, then) => { if (seen(k)) return then?.(); see(k); say(TEACH[k], then); };
  const busy = () => talk && !talk.keepOn;
  function talkOn(all) {
    const line = talk.lines[talk.i]; if (!all && talk.n < line.length) { talk.n = line.length; return; }
    if (!all && talk.i < talk.lines.length - 1) { talk.i++; talk.n = 0; sfx('select', { vol: .4 }); return; }
    const f = talk.then; talk = null; f?.();
  }
  function react(good, line) {
    polly.pose(good ? 'cheer' : 'shrug', 12); polly.face(good ? 'happy' : 'ow'); if (good) confetti(120, 110);
    sfx(good ? 'bell' : 'hurt'); sfx(good ? 'crowdUp' : 'crowdOoh', { vol: .5 }); shake = good ? .5 : 1; if (!good) scr.grade.flash = .25;
    say(line || (good ? YAY : NAY)[Math.floor(time * 7) % 4], null, true);
  }
  const calm = () => { talk = null; polly.pose('type', 8); polly.face('idle'); };

  // ---------- one go at an experiment: rounds, points, level, and the report at the end
  function newGo(id) { return { id, i: 0, n: ROUNDS[id], points: 0, earned: 0, par: 0, log: [], startLevel: of(id).level }; } // earned and par: your calls and the best ones, luck taken out
  function score(go, { points, good, label, why, tip, earned, par }) {
    go.points += points; go.earned += earned; go.par += par; go.log.push({ points, good, label, why, tip }); put(go.id, L.nextLevel(of(go.id), good));
  }
  function finish(go, side) {
    const pay = L.payFor(go), rate = pay.skill, was = memory()[go.id]?.best, best = Math.max(was ?? -Infinity, go.points), me = MENU.find(m => m.id === go.id);
    put(go.id, { plays: of(go.id).plays + 1, best, level: L.levelAfter(go.startLevel, of(go.id).level, pay) }); go.xp = pay.xp; ctx.record({ xp: pay.xp, skill: { [me.skill]: rate }, best: { ['lab.' + go.id]: go.points } });
    sfx('bell3'); sfx(rate >= .7 ? 'levelup' : rate < .4 ? 'sad' : 'paper'); if (was != null && go.points > was) sfx('cork', { vol: .6 }); polly.pose(rate >= .7 ? 'cheer' : 'hips', 10); polly.face(rate >= .7 ? 'happy' : 'idle');
    const up = of(go.id).level - go.startLevel, fresh = was != null && go.points > was;
    say(go.points <= 0 ? 'Under zero. No promotion, and no XP. Have another go.' : up > 0 ? "You've gone up. The next ones are nastier." : fresh ? 'Your best yet. I plotted it. Steep!' : rate >= .7 ? 'Good science. Suspiciously good.' : 'Negative results are still results.', null, true);
    exp = report(go, side, rate, fresh);
  }
  function report(go, side, rate, fresh) {
    const again = () => ctx.go('lab', { start: go.id }), menu = () => ctx.go('lab', { at: go.id }), me = MENU.find(m => m.id === go.id);
    // talk about the most expensive kind of slip, using the round where it cost the most
    const slips = go.log.filter(r => !r.good).sort((a, b) => a.points - b.points), w = slips[0];
    const advice = w ? `${w.why} ${w.tip}` : `Clean sheet. ${go.log.at(-1).tip}`;
    return {
      id: 'report', confirm() { sfx('confirm'); again(); }, press: () => false, back() { sfx('back'); menu(); return true; }, update() {},
      draw(x) {
        ticket(x, 6, 24, 240, 176, { head: `LAB REPORT: ${me.name}`, headCol: '#1f6a56' }); text(x, go.xp ? `+${go.xp} XP` : 'NO XP', 238, 33, { align: 'right', col: '#ffe06a' });
        go.log.forEach((r, i) => {
          const y = 47 + i * 12; text(x, `${i + 1} ${r.label}`, 13, y, { col: C.ink }); text(x, signed(r.points), 126, y, { col: r.good ? '#13714a' : '#b01f36', align: 'right' });
        });
        rect(x, C.line, 13, 47 + go.n * 12 - 8, 113, 1); text(x, 'TOTAL', 13, 50 + go.n * 12, { col: C.ink }); text(x, signed(go.points), 126, 50 + go.n * 12, { col: C.ink, align: 'right' });
        if (fresh) tape(x, 'BEST YET', 45, 41 + go.n * 12, { col: '#ffb627', h: 11, pad: 3 });
        side(x, 138, 40);
        wrap(advice, 226).slice(0, 5).forEach((l, i) => text(x, l, 13, 141 + i * 12, { f: 'txt', col: C.ink }));
        chips(x, [['ENTER', 'AGAIN', again], ['Q', 'LAB MENU', menu]]);
      },
    };
  }

  // ---------- drawing helpers
  function chips(x, list) {
    let X = 6;
    for (const [k, label, act] of list) {
      if (k && TOUCH.chip(k, label)) continue;
      const w = Math.ceil(width(k) + 7 + (label ? width(label) + 4 : 0)) + 8; dark(x, X, 204, w, 18);
      const n = key(x, k, X + 4, 207); if (label) text(x, label, X + n + 8, 216, { col: '#fff' });
      if (act) hot.push({ x: X, y: 204, w, h: 18, act }); X += w + 3;
    }
  }
  function title(x, go, name) {
    tape(x, `${name}  ${Math.min(go.i + 1, go.n)}/${go.n}`, 7, 7); const s = `POINTS ${signed(go.points)}`; rect(x, 'rgba(17,13,26,.85)', 241 - width(s), 7, width(s) + 9, 12); text(x, s, 246, 16, { align: 'right', col: '#ffe06a', shadow: '#120c1c' });
  }
  /** A small ticket under Polly for the verdict. rows: [text, colour]. */
  function verdict(x, head, rows, good) {
    const h = 20 + rows.length * 12; ticket(x, 252, 200 - h, 143, h, { head, headCol: good ? '#1f6a56' : '#a8263a' });
    rows.forEach(([s, col], i) => text(x, s, 258, 200 - h + 24 + i * 12, { col: col || C.ink }));
  }
  function drawTalk(x) {
    if (!talk) return;
    const line = talk.lines[talk.i], rows = wrap(line, 136), h = rows.length * 11 + 8, v = polly.headAt(), [hx, hy] = project(camera, v.x, v.y + .42, v.z);
    const [bx, by, bw, bh] = bubble(x, rows, 270, Math.max(5, hy - h - 9), hx, hy, { shown: talk.n });
    if (!talk.keepOn && talk.n >= line.length && Math.sin(time * 7) > -.2) rect(x, C.red, bx + bw - 9, by + bh - 6, 5, 2);
    if (!talk.keepOn) hot.push({ x: 0, y: 0, w: 400, h: 200, act: () => talkOn() });
  }

  // ---------- 1. COIN KID
  function coinKid() {
    const go = newGo('coin'); let r, phase, used, judged, spin = 0, slam = null, ideal = 0, rule = 0;
    const spot = i => (r.p.length > 2 ? -1.25 + (i - 1) * 1.2 : -1.55 + (i - .5) * 1.35), count = side => r.flips.slice(0, used).filter(f => f === side).length;
    const letter = i => 'ABC'[i];
    function deal() {
      calm(); const lesson = !seen('coin');
      // the lesson talks about 80/20 bags and a first flip of heads, so draw rounds until one is like that (this keeps the odds honest)
      do r = L.coinRound(lesson ? 1 : of('coin').level, seedOf()); while (lesson && !(r.p[0] === .8 && r.flips[0]));
      phase = 'flip'; used = 0; judged = null; slam = null; spin = 0; coin.visible = true; coin.rotation.set(0, 0, 0);
      sacks.forEach((s, i) => { s.visible = i < r.p.length; s.position.set(s.visible ? spot(i) : 0, .9, 1); s.scale.setScalar(1); s.rotation.set(0, 0, 0); });
      sfx('paper'); go.lesson = lesson; if (lesson || !seen('coin')) return teach('coin');
      // the two things that change later on, each said once, the first time it is on the table
      if (r.p.length > 2) teach('three'); else if (r.n.some(v => v !== r.n[0])) teach('uneven');
    }
    function flip() {
      if (spin > 0) return;
      if (used >= L.COIN.max) { sfx('whiff'); pop('THAT IS ENOUGH FLIPS', 124, 120, '#ffcf4a'); return; }
      used++; spin = .5; sfx('jab', { vol: .35, pitch: 1.6 }); pop('-1', 178, 152, '#ff8a8a');
    }
    function landed() {
      const up = r.flips[used - 1]; sfx('stamp', { vol: .6, pitch: up ? 1.3 : .9 }); sfx('coin', { vol: .35, pitch: up ? 1.1 : .85 }); shake = Math.max(shake, .15); pops.length = 0; pop(up ? 'HEADS' : 'TAILS', 114, 124, up ? '#ffcf4a' : '#c8d8f0');
      if (!go.lesson) return;
      if (used === 1) say(['Heads! Bag A does that 80% of the time, bag B only 20%. So A is now 4 times as likely.', 'Each heads makes it 4 times more. Each tails takes it back. Flip again.']);
      if (used === 2) say(["Right pays 20, wrong costs 20, a flip costs 1. Stop once another flip won't change your mind.", 'Think you know? 1 for bag A, 2 for bag B.']);
    }
    function call(i) {
      if (phase !== 'flip' || spin > 0 || i >= r.p.length) return;
      judged = L.judgeCoin(r, used, i); phase = 'slam'; slam = { i, t: 0 }; talk = null; sfx('whoosh');
    }
    function reveal() {
      const j = judged, B = letter(r.bag), mine = letter(slam.i); phase = 'reveal'; go.lesson = false;
      react(j.won); sfx(j.won ? 'heavy' : 'whiff'); pop(signed(j.points), 324, 146, j.won ? '#8bff9a' : '#ff8a8a', 2);
      const top = j.post.indexOf(Math.max(...j.post)), a = odds(j.post[top]), nth = `Round ${go.i + 1}: `;
      const why = { good: 'Good call.', bag: `${nth}after ${j.h} heads and ${j.t} tails, bag ${letter(top)} was ahead at ${a}. You called ${mine}.`, early: `${nth}you stopped at ${used} ${used === 1 ? 'flip' : 'flips'}, only ${a} sure. One more was worth its price.`,
        late: `${nth}you kept paying. The case was settled after ${j.stopAt} ${j.stopAt === 1 ? 'flip' : 'flips'}.` }[j.why];
      const x = (n, d) => `x${+(n / d).toFixed(1)}`, hi = +(r.p[1] > r.p[0]), lo = 1 - hi, tip = r.p.length === 2
        ? `Fast way: each heads is ${x(r.p[hi], r.p[lo])} on the odds of ${letter(hi)}, each tails ${x(1 - r.p[lo], 1 - r.p[hi])} on ${letter(lo)}.` : 'Fast way: compare your share of heads with each label, and lean to the bag she fills most.';
      ideal += j.best.value; rule += j.best.flips; score(go, { points: j.points, earned: j.best.value - j.cost, par: j.best.value, good: j.good, label: `BAG ${B}, ${used} ${used === 1 ? 'FLIP' : 'FLIPS'}`, why, tip });
      if (!j.good) ctx.miss?.({ skill: 'prob', q: `Bags ${r.p.map(pc).join(' / ')} heads${r.n.some(v => v !== r.n[0]) ? `, and she keeps ${r.n.join(' / ')} of them` : ''}. ${j.h} heads, ${j.t} tails. Which bag?`, yours: `Bag ${mine}`, right: `Bag ${letter(top)} (${a})`, why: why.slice(0, 160) });
    }
    function next() { go.i++; if (go.i < go.n) return deal(); sacks.forEach(s => { s.visible = false; }); coin.visible = false; finish(go, side); }
    const side = (x, X, Y) => {
      const lines = [['THE BEST RULE', '#1f6a56'], [`MAKES ${signed(Math.round(ideal))} ON`, C.ink], ['AVERAGE HERE', C.ink], [`WITH ${Math.round(rule)} FLIPS`, C.ink], [`YOU: ${signed(go.points)}`, go.points >= ideal ? '#1f6a56' : '#a8263a']];
      rect(x, 'rgba(120,90,40,.14)', X - 4, Y - 2, 106, 70); lines.forEach(([s, col], i) => text(x, s, X, Y + 10 + i * 12, { col }));
    };
    deal();
    return {
      id: 'coin', get state() { return { r, phase, used, judged, go }; }, call,
      confirm() { if (phase === 'flip') flip(); else if (phase === 'reveal' && slam.t > .7) { sfx('confirm'); next(); } },
      press(c, rep) { const d = /^(?:Digit|Numpad)([123])$/.exec(c); if (d && !rep) call(d[1] - 1); return !!d; },
      update(dt) {
        if (spin > 0) {
          spin -= dt; const k = clamp(1 - spin / .5); coin.position.set(-1.55, .98 + Math.sin(k * Math.PI) * 1.1, 1.62); coin.rotation.x = k * Math.PI * (r.flips[used - 1] ? 6 : 7);
          if (spin <= 0) { coin.rotation.x = r.flips[used - 1] ? 0 : Math.PI; landed(); }
        } else if (!slam) coin.position.set(-1.55, .94, 1.62);
        if (!slam) return;
        slam.t += dt; const k = clamp(slam.t / .35), s = sacks[slam.i];
        if (phase === 'slam') { coin.position.set(lerp(-1.55, spot(slam.i), k), .95 + Math.sin(k * Math.PI) * .9 + k * .5, lerp(1.62, 1, k)); coin.rotation.x += dt * 20; if (k >= 1) { coin.visible = false; reveal(); } return; }
        const q = Math.exp(-3 * (slam.t - .35)); s.scale.set(1 + q * .35, 1 - q * .3, 1 + q * .35); if (!judged.won) s.rotation.z = Math.sin(slam.t * 40) * q * .3;
        const real = sacks[r.bag]; if (!judged.won) real.position.y = .9 + Math.abs(Math.sin(slam.t * 6)) * .18;
      },
      draw(x) {
        title(x, go, 'COIN KID'); const many = total(r.n) > r.n.length;
        ticket(x, 6, 24, 240, 32, { head: many ? 'BAGS I KEEP. RIGHT +20, WRONG -20, FLIP -1' : 'ONE BAG OF EACH, SO EVEN CHANCES', headCol: '#4b4362' });
        r.p.forEach((p, i) => { if (many) text(x, `${letter(i)}: ${r.n[i]} OF ${total(r.n)} BAGS`, 12 + i * 77, 49, { col: C.ink }); });
        if (!many) text(x, `RIGHT +20   WRONG -20   EACH FLIP -1`, 12, 49, { col: C.ink });
        const shown = used - (spin > 0 ? 1 : 0); dark(x, 6, 59, 240, 26); // every flip so far
        for (let i = 0; i < shown; i++) { const X = 11 + (i % 15) * 11.5, Y = 62 + Math.floor(i / 15) * 11, h = r.flips[i]; rect(x, h ? '#ffcf4a' : '#9fb0c8', X, Y, 10, 9); text(x, h ? 'H' : 'T', X + 3, Y + 8, { col: '#1a1324' }); }
        if (!shown) text(x, 'NO FLIPS YET', 12, 75, { col: '#d9cfee' }); else text(x, `${r.flips.slice(0, shown).filter(Boolean).length} H  ${shown - r.flips.slice(0, shown).filter(Boolean).length} T`, 242, 75, { align: 'right', col: '#fff' });
        r.p.forEach((p, i) => {
          const [a, b] = project(camera, spot(i), .9, 1.6); tape(x, `${letter(i)}  ${pc(p)} HEADS`, a, b + 12, { align: 'center', col: phase === 'reveal' && i === r.bag ? '#8bff9a' : C.tape });
          hot.push({ x: a - 36, y: b - 48, w: 72, h: 76, act: () => call(i) });
          if (phase === 'reveal') text(x, `${odds(judged.post[i])} LIKELY`, a, b + 35, { align: 'center', col: '#fff', out: '#120c1c' });
        });
        if (phase === 'reveal') {
          const j = judged; verdict(x, `IT WAS BAG ${letter(r.bag)}`, [[`YOU CALLED ${letter(slam.i)} AT ${odds(j.post[slam.i])}`], [{ good: 'GOOD DECISION', bag: 'LESS LIKELY BAG', early: 'STOPPED TOO EARLY', late: 'PAID FOR TOO MANY' }[j.why], j.good ? '#13714a' : '#b01f36'],
            [j.good ? (j.won ? 'AND IT PAID' : 'JUST UNLUCKY') : `THREW AWAY ${j.cost.toFixed(1)}`]], j.won);
          return chips(x, [['ENTER', 'NEXT', () => scr.confirm()]]);
        }
        if (phase === 'flip' && !busy()) chips(x, [['ENTER', 'FLIP -1', flip], ...r.p.map((_, i) => [String(i + 1), 'BAG ' + letter(i), () => call(i)])]);
      },
    };
  }

  // ---------- 2. REAL OR NOISE
  function realOrNoise() {
    const go = newGo('real'); let r, phase, at = 0, judged = null, age = 0;
    function deal() {
      const lv = of('real').level, kinds = go.log.map(l => l.what), first = !seen('real');
      calm(); phase = 'pick'; at = 0; sure = 70; judged = null; age = 0; sfx('paper');
      r = L.realRound(lv, seedOf(), first ? 'charts' : undefined);
      if (kinds.length > 1 && kinds.at(-1) === r.what && kinds.at(-2) === r.what) r = L.realRound(lv, seedOf());
      polly.pose('point', 8); if (first) teach('real'); else if ((r.what === 'tried' || r.what === 'split') && !seen('table')) teach('table', () => teach(r.what)); else if (r.what !== 'charts') teach(r.what);
    }
    const choices = () => (r.what === 'tried' || r.none ? r.labels : r.labels.slice(0, -1)); // NONE only when none is possible
    const move = d => { at = (at + d + choices().length) % choices().length; sfx('move'); };
    const pick = i => { if (i >= choices().length || busy()) return; if (phase === 'reveal') return; at = i; phase = 'sure'; sfx('pop', { vol: .7 }); };
    const setSure = v => { v = clamp(Math.round(v), 50, 99); if (v !== sure) { sure = v; sfx('tick', { vol: .35, pitch: .7 + sure / 100 }); } };
    function stamp() {
      judged = L.judgeReal(r, at, sure); phase = 'reveal'; age = 0; sfx('stamp'); const j = judged;
      react(j.right); pop(signed(j.points), 324, 146, j.points >= 0 ? '#8bff9a' : '#ff8a8a', 2);
      const mem = of('real'); put('real', { bins: L.addSure(mem.bins, sure, j.right) }); go.bins = L.addSure(go.bins, sure, j.right);
      const name = i => r.what === 'tried' ? r.labels[i].toLowerCase() : r.labels[i] === 'NONE' ? 'none of them' : r.labels[i];
      const why = { pick: `Round ${go.i + 1}: best was ${name(j.best)}, at ${odds(r.odds[j.best])}. Yours was worth ${odds(j.p)}.`, bold: `Round ${go.i + 1}: you said ${sure}%, but the evidence was only worth ${j.ideal}%.`,
        shy: `Round ${go.i + 1}: you said ${sure}%, but this was worth ${j.ideal}%.`, good: 'Well judged.' }[j.why];
      score(go, { points: j.points, earned: j.value, par: j.top, good: j.good, label: `${KIND[r.what]} ${sure}%`, why, tip: tipFor(r) }); go.log.at(-1).what = r.what;
      if (!j.good) ctx.miss?.({ skill: 'stats', q: (r.what === 'tried' ? `${r.m === 1 ? 'The only signal tried' : `The best of ${r.m} signals tried`} has t ${r.items[0].t.toFixed(1)}. Half the time one is real (t near ${r.size}). Real or luck?`
        : `${KIND[r.what]}: ${r.items.map((q, i) => `${r.labels[i]} t ${q.t.toFixed(1)}`).join(', ')}. ${r.none ? `1 time in ${Math.round(1 / r.none)} none is real. ` : ''}Which is real?`).slice(0, 170), yours: `${name(at)} ${sure}%`, right: `${name(j.best)} ${j.ideal}%`, why: (why + ' ' + tipFor(r)).slice(0, 160) });
    }
    function next() { go.i++; if (go.i < go.n) deal(); else finish(go, (x, X, Y) => calibration(x, X - 4, Y, go.bins, of('real').bins)); }
    deal();
    return {
      id: 'real', get state() { return { r, phase, at, sure, judged, go }; }, pick,
      confirm() { if (phase === 'pick') pick(at); else if (phase === 'sure') stamp(); else if (age > .35) { sfx('confirm'); next(); } },
      back() { if (phase !== 'sure') return false; phase = 'pick'; sfx('back'); return true; },
      press(c, rep) {
        const d = /^(?:Digit|Numpad)([1-5])$/.exec(c), step = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[c], big = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[c];
        if (d && !rep) { if (phase !== 'reveal' && d[1] <= choices().length) { phase = 'pick'; pick(d[1] - 1); } return true; }
        if (phase === 'sure' && (step || big)) { setSure(sure + (step || -5 * big)); return true; }
        if (phase === 'pick' && (step || big)) { move(step || (r.labels.length > 3 && r.what !== 'table' && r.what !== 'split' ? big * 2 : big)); return true; }
        return !!(d || step || big);
      },
      update(dt) { age += dt; },
      draw(x) {
        title(x, go, 'REAL OR NOISE'); const said = phase === 'sure' ? 'SAY WHAT YOU BELIEVE: BLUFFING LOSES POINTS' : phase === 'reveal' ? 'EACH t, AND HOW LIKELY IT WAS REAL' : r.what === 'tried' ? 'HALF THE TIME, ONE OF MY SIGNALS IS REAL'
          : r.none ? `ONE IS REAL, BUT 1 TIME IN ${Math.round(1 / r.none)} NONE IS` : 'EXACTLY ONE IS REAL';
        dark(x, 6, 22, Math.ceil(width(said)) + 10, 13); text(x, said, 11, 32, { col: '#fff4dc' });
        if (r.what === 'tried') drawTried(x); else if (r.items[0].xs) drawCharts(x); else drawTable(x);
        if (phase === 'sure') drawSure(x);
        if (phase === 'reveal') {
          const j = judged; verdict(x, r.truth < r.items.length ? (r.what === 'tried' ? 'IT WAS REAL' : `${r.labels[r.truth]} WAS REAL`) : r.what === 'tried' ? 'IT WAS LUCK' : 'NONE WAS REAL',
            [[`YOU: ${r.labels[at]}, ${sure}% SURE`], [`BEST: ${r.labels[j.best]}, ${j.ideal}% SURE`], [{ good: 'WELL JUDGED', pick: 'WRONG PICK', bold: 'TOO SURE', shy: 'TOO SHY' }[j.why], j.good ? '#13714a' : '#b01f36']], j.right);
          return chips(x, [['ENTER', 'NEXT', () => scr.confirm()]]);
        }
        if (busy()) return;
        if (phase === 'sure') chips(x, [['LEFT RIGHT', 'HOW SURE'], ['ENTER', 'STAMP IT', stamp], ['Q', 'BACK', () => scr.back()]]);
        else chips(x, choices().map((l, i) => [String(i + 1), l, () => pick(i)]));
      },
    };
    // A panel frame: yellow when chosen, green for the real one at the end.
    function frame(x, i, X, Y, w, h) {
      const col = phase === 'reveal' && i === r.truth ? '#5aff9a' : i === at ? '#ffcf4a' : '#5a6478'; rect(x, col, X - 2, Y - 2, w + 4, h + 4);
      hot.push({ x: X, y: Y, w, h, act: () => (i === at && phase === 'sure' ? stamp() : (phase !== 'reveal' && (phase = 'pick'), pick(i))) });
    }
    function drawCharts(x) {
      const two = r.items.length === 2, w = 115, h = two ? 118 : 62;
      r.items.forEach((q, i) => {
        const X = 8 + (i % 2) * 121, Y = 40 + (two ? 0 : Math.floor(i / 2) * 68), top = Math.max(3.2, ...r.items.flatMap(c => c.ys).map(Math.abs)) * 1.06; frame(x, i, X, Y, w, h);
        rect(x, '#eef3e2', X, Y, w, h); x.fillStyle = '#c4d8c0'; for (let k = 10; k < w; k += 15) x.fillRect(X + k, Y, .5, h); for (let k = 8; k < h; k += 12) x.fillRect(X, Y + k, w, .5);
        const px = v => X + w / 2 + v / 1.25 * (w / 2 - 4), py = v => Y + h / 2 - v / top * (h / 2 - 5);
        if (phase === 'reveal') { const n = q.slip ?? q.xs.length, f = L.trend(q.xs.slice(0, n), q.ys.slice(0, n)); x.fillStyle = i === r.truth ? '#1f9a62' : '#c78a8a'; for (let v = -1; v <= 1; v += .02) x.fillRect(px(v), py(f.a + f.b * v), 1.5, 1.5); }
        q.xs.forEach((v, k) => rect(x, k === q.slip && phase === 'reveal' ? '#d8324a' : '#23407a', px(v) - 1.5, py(q.ys[k]) - 1.5, 3, 3));
        tag(x, i, X + 2, Y + 2); if (phase === 'reveal') tape(x, `t ${q.t.toFixed(1)}  ${odds(r.odds[i])}`, X + w - 2, Y + h - 13, { align: 'right', h: 11, pad: 3, col: '#fffaf0' });
      });
      noneBox(x, 40 + 136);
    }
    function tag(x, i, X, Y) { rect(x, C.ink, X, Y, 12, 12); text(x, r.labels[i], X + 3.5, Y + 9.5, { col: '#ffcf4a' }); }
    function noneBox(x, Y) {
      if (!r.none) return; const i = r.items.length; frame(x, i, 8, Y, 236, 14); rect(x, '#2a2338', 8, Y, 236, 14);
      text(x, `NONE OF THEM${phase === 'reveal' ? `: ${odds(r.odds[i])}` : ''}`, 126, Y + 10, { col: '#fff', align: 'center' });
    }
    function drawTable(x) {
      const split = r.what === 'split', heads = split ? ['MY SIGNAL', 't ON OLD', 't ON NEW'] : ['AVG A DAY', 'SWING', 'DAYS'], cols = split ? [30, 172, 238] : [128, 180, 226], rowH = r.items.length > 2 ? 24 : 32;
      rect(x, C.paper, 8, 40, 236, 14); heads.forEach((s, i) => text(x, s, cols[i], 50, { col: '#8a2030', align: split && !i ? 'left' : 'right' }));
      r.items.forEach((q, i) => {
        const Y = 58 + i * (rowH + 4); frame(x, i, 8, Y, 236, rowH); rect(x, C.paper, 8, Y, 236, rowH); tag(x, i, 11, Y + rowH / 2 - 6); const y = Y + rowH / 2 + 4;
        const cells = split ? [q.name, q.old.toFixed(1), q.fresh.toFixed(1)] : [signed(+q.avg.toFixed(2)), q.swing, q.days]; cells.forEach((s, k) => text(x, s, cols[k], y, { col: C.ink, align: split && !k ? 'left' : 'right' }));
        if (phase === 'reveal') tape(x, `t ${q.t.toFixed(1)}  ${odds(r.odds[i])}`, split ? 144 : 28, Y + rowH / 2 - 6, { h: 12, pad: 4, col: i === r.truth ? '#8bff9a' : '#ffe08a', align: split ? 'right' : 'left' });
      });
      noneBox(x, 58 + r.items.length * (rowH + 4)); if (phase !== 'sure') rule(x, 58 + r.items.length * (rowH + 4) + (r.none ? 14 : 0) + 12);
    }
    function rule(x, y) {
      const best = r.what === 'tried' && r.m > 1, said = best ? `REAL: t NEAR ${r.size}. BEST OF ${r.m} DUDS: NEAR ${L.bestDud(r.m).toFixed(1)}` : r.what === 'split' ? `ON NEW DATA: REAL NEAR ${r.size}, LUCK NEAR 0` : `A REAL ONE HAS t NEAR ${r.size}. LUCK SITS NEAR 0`;
      text(x, said, 8, y, { col: '#bff0e0', shadow: '#120c1c' });
    }
    function drawTried(x) {
      const q = r.items[0]; ticket(x, 8, 40, 236, 84, { head: r.m === 1 ? 'THE ONLY SIGNAL I TRIED' : `THE BEST OF ${r.m} SIGNALS I TRIED`, headCol: '#7a3a1a' });
      [['SIGNAL', q.name], ['AVERAGE A DAY', signed(+q.avg.toFixed(2))], ['DAILY SWING', q.swing], ['DAYS', q.days]].forEach(([a, b], i) => { text(x, a, 16, 67 + i * 15, { col: '#7a5a3a' }); text(x, b, 236, 67 + i * 15, { col: C.ink, align: 'right' }); });
      ['REAL', 'LUCK'].forEach((s, i) => { frame(x, i, 10 + i * 119, 132, 113, 24); rect(x, i ? '#4a3a6a' : '#1f6a56', 10 + i * 119, 132, 113, 24); text(x, s + (phase === 'reveal' ? ` ${odds(r.odds[i])}` : ''), 66 + i * 119, 148, { col: '#fff', align: 'center' }); });
      if (phase !== 'sure') rule(x, 172);
      if (phase === 'reveal') tape(x, `t = ${q.t.toFixed(1)}`, 126, 180, { align: 'center', col: '#ffe08a' });
    }
    function drawSure(x) {
      const X = 14, Y = 180, w = 224; dark(x, 6, 161, 240, 41, '#ffcf4a', .97); const up = L.sureScore(sure, true), dn = L.sureScore(sure, false);
      text(x, `${r.labels[at]}: ${sure}% SURE`, 12, 174, { col: '#ffcf4a' }); text(x, `RIGHT ${signed(up)}`, 172, 174, { col: '#8bff9a', align: 'right' }); text(x, `WRONG ${signed(dn)}`, 240, 174, { col: '#ff9a9a', align: 'right' });
      rect(x, '#3a3150', X, Y + 3, w, 6); const k = (sure - 50) / 49; for (let i = 0; i < w * k; i += 2) rect(x, i / w < .5 ? '#3fe0c0' : i / w < .85 ? '#ffb627' : '#ff4f5a', X + i, Y + 3, 1.5, 6);
      rect(x, '#fff', X + w * k - 2, Y, 5, 12); text(x, '50', X, 199, { col: '#d9cfee' }); text(x, '99', X + w, 199, { col: '#d9cfee', align: 'right' });
      hot.unshift({ x: X - 6, y: 176, w: w + 12, h: 24, act: a => setSure(50 + (a - X) / w * 49) }, { x: 6, y: 161, w: 240, h: 41, act() {} });
    }
  }
  /** How sure you said you were against how often you were right: this go, then every go. Level bars mean your 80% really is 80%. */
  function calibration(x, X, Y, now, ever) {
    const a = L.sureness(now), b = L.sureness(ever); text(x, 'HOW SURE V HOW RIGHT', X, Y + 6, { col: '#1f6a56' }); if (!a) return;
    [['YOU SAID', a.said, '#2a4a9a'], ['WERE RIGHT', a.right, '#1f7a4a']].forEach(([s, v, c], i) => { const y = Y + 11 + i * 23; text(x, s, X, y + 8, { col: '#5a4630' }); text(x, `${Math.round(v)}%`, X + 104, y + 8, { col: c, align: 'right' }); rect(x, '#d2c092', X, y + 11, 104, 7); rect(x, c, X, y + 11, 104 * v / 100, 7); });
    if (b.n > a.n) text(x, `ALL ${b.n} CALLS: ${Math.round(b.said)}% V ${Math.round(b.right)}%`, X, Y + 67, { col: '#5a4630' });
    const g = Math.round(b.gap); text(x, !b.luck ? (g > 0 ? `TOO SURE BY ${g}` : `TOO SHY BY ${-g}`) : b.n < 18 ? 'TOO FEW TO TELL YET' : 'WELL TUNED', X, Y + 80, { col: b.luck ? '#13714a' : '#b01f36' });
  }

  // ---------- 3. ON A NAPKIN
  function onANapkin() {
    const go = newGo('napkin'), set = L.napkinSet(of('napkin').level, seedOf(), of('napkin').lately); let q, phase, field, box2, left, judged, age = 0;
    put('napkin', { lately: [...set.map(s => s.id), ...(of('napkin').lately || [])].slice(0, 24) });
    function deal() { calm(); q = set[go.i]; phase = 'type'; field = 0; box2 = ['', '']; judged = null; age = 0; left = L.napkinSeconds(of('napkin').level); sfx('paper'); polly.pose('fold', 8); teach('napkin'); }
    const swap = () => { field = 1 - field; sfx('move'); };
    function type(ch) { const s = box2[field] + ch; if (s !== '.' && Number.isNaN(L.readNumber(s)) || s.length > 9) return sfx('whiff', { vol: .4 }); box2[field] = s; sfx('tick', { vol: .5, pitch: 1.2 }); }
    function enter(late = false) {
      const [lo, hi] = box2.map(L.readNumber);
      if (!late) {
        if (!field) { if (lo > 0) { field = 1; sfx('select'); } else sfx('whiff'); return; }
        if (!(hi > 0)) return sfx('whiff'); if (!(lo > 0)) { field = 0; return sfx('whiff'); }
        if (lo > hi) { sfx('whiff'); shake = .4; field = 0; return pop('LOW IS ABOVE HIGH', 124, 150, '#ff8a8a'); }
      }
      judged = { lo, hi, ...L.judgeNapkin(q, lo, hi) }; phase = 'drop'; age = 0; sfx('whoosh'); talk = null;
    }
    function reveal() {
      const j = judged, m = of('napkin'), mine = j.why === 'blank' ? 'no range' : `${L.show(j.lo)} to ${L.show(j.hi)}`; phase = 'reveal'; age = 0;
      if (j.why !== 'blank') put('napkin', { asked: (m.asked || 0) + 1, held: (m.held || 0) + (j.held ? 1 : 0) });
      react(j.held && j.points > 0, j.held ? (j.points > 0 ? null : 'It held! So would "somewhere between nothing and lots".') : j.why === 'blank' ? "Time! An empty napkin is only a napkin." : 'It fell straight past your range!'); sfx(j.held ? 'stamp' : 'heavy'); pop(signed(j.points), 324, 146, j.points > 0 ? '#8bff9a' : '#ff8a8a', 2);
      const u = q.unit === '%' ? '%' : '', why = { good: 'Good range.', wide: `On number ${go.i + 1} your top was ${+(j.ratio || 0).toFixed(1)} times your bottom. Safe, but it hardly says anything.`, narrow: `Number ${go.i + 1} was ${L.show(q.answer)}${u} and you said ${mine}. Rough sums need wider ends.`,
        off: `Number ${go.i + 1} was ${L.show(q.answer)}${u}, not ${mine}. Check the zeros first.`, blank: `The clock beat you on number ${go.i + 1}. Put any wide range down first, then squeeze it.` }[j.why];
      score(go, { points: j.points, earned: j.points, par: L.NAPKIN_PAR, good: j.good, label: j.held ? 'HELD' : j.why === 'blank' ? 'NO ANSWER' : 'MISSED', why, tip: `Fast way: ${q.steps[0]}${q.steps[1] ? '. ' + q.steps[1] : ''}.` });
      if (!j.good) ctx.miss?.({ skill: 'mental', q: q.q.slice(0, 170), yours: mine.slice(0, 30), right: `${L.show(q.answer)} ${q.unit}`.slice(0, 30), why: q.steps.join('. ').slice(0, 160) });
    }
    function next() { go.i++; if (go.i < go.n) deal(); else finish(go, heldChart); }
    function heldChart(x, X, Y) {
      const m = of('napkin'), n = m.asked || 0, k = n ? (m.held || 0) / n : 0, w = 96; ['YOUR 90% RANGES', `HOLD ${n ? pc(k) : '-'} OF`, 'THE TIME'].forEach((s, i) => text(x, s, X, Y + 8 + i * 12, { col: i === 1 && k < .8 ? '#b01f36' : '#1f6a56' }));
      rect(x, '#c9b68a', X, Y + 40, w, 9); rect(x, k >= .8 ? C.green : C.red, X, Y + 40, w * k, 9); rect(x, C.ink, X + w * .9, Y + 37, 1.5, 15); text(x, '90', X + w * .9, Y + 61, { align: 'center', col: C.ink });
      text(x, `${n} SO FAR`, X, Y + 61, { col: '#7a5a3a' }); if (n >= 5) text(x, k < .8 ? 'GO WIDER' : k > .96 ? 'GO NARROWER' : 'WELL TUNED', X, Y + 76, { col: '#1f6a56' });
    }
    deal();
    return {
      id: 'napkin', get state() { return { q, phase, field, box: box2, left, judged, go }; },
      confirm() { if (phase === 'type') enter(); else if (phase === 'reveal' && age > .35) { sfx('confirm'); next(); } },
      press(c, rep) {
        if (phase !== 'type') return true; const d = /^(?:Digit|Numpad)(\d)$/.exec(c), z = { KeyK: 'K', KeyM: 'M', KeyB: 'B', Period: '.', NumpadDecimal: '.' }[c];
        if (d || z) { if (!rep) type(d ? d[1] : z); return true; }
        if (c === 'Backspace') { if (box2[field]) box2[field] = box2[field].slice(0, -1); else if (field) field = 0; sfx('back', { vol: .5 }); return true; }
        if (/^(Tab|Arrow)/.test(c)) { if (!rep) swap(); return true; } return false;
      },
      update(dt) {
        age += dt; if (phase === 'drop' && age > .55) reveal(); if (phase !== 'type' || busy()) return;
        const was = Math.ceil(left); left -= dt; if (left < 6 && Math.ceil(left) !== was && left > 0) sfx('tick', { vol: .8 }); if (left <= 0) enter(true);
      },
      draw(x) {
        title(x, go, 'ON A NAPKIN'); rect(x, 'rgba(10,6,20,.45)', 9, 29, 238, 172); rect(x, '#f4f0e6', 6, 26, 238, 172); x.fillStyle = 'rgba(60,120,140,.18)'; for (let i = 0; i < 238; i += 6) { x.fillRect(6 + i, 28, 3, 1); x.fillRect(6 + i, 195, 3, 1); }
        x.strokeStyle = 'rgba(120,70,30,.18)'; x.lineWidth = 2; x.beginPath(); x.arc(214, 172, 17, .3, 5.8); x.stroke(); // where the coffee was
        const rows = wrap(q.q, 224); rows.forEach((l, i) => text(x, l, 13, 41 + i * 12, { f: 'txt', col: C.ink }));
        if (phase === 'type') drawBoxes(x); if (phase !== 'type') drawLine(x);
        if (phase === 'type') {
          const k = clamp(left / L.napkinSeconds(of('napkin').level)); rect(x, '#d9cfb8', 13, 186, 180, 5); rect(x, left < 10 ? C.red : '#1f7a66', 13, 186, 180 * k, 5); text(x, Math.max(0, Math.ceil(left)) + 's', 198, 192, { col: left < 10 ? C.red : C.ink });
          if (!busy()) chips(x, [['0-9', ''], ['K', ''], ['M', ''], ['B', 'ZEROS'], ['TAB', 'SWAP', swap], ['ENTER', field ? 'SEND' : 'NEXT', () => enter()]]);
        }
        if (phase !== 'reveal') return;
        const j = judged; const work = q.steps.flatMap(s => wrap(s, 226)), gap = work.length > 3 ? 11 : 12; work.forEach((l, i) => text(x, l, 13, (work.length > 3 ? 154 : 160) + i * gap, { f: 'txt', col: '#1f5a4a' }));
        verdict(x, `ANSWER: ${L.show(q.answer)}${q.unit === '%' ? '%' : ''}`, j.why === 'blank' ? [['NO RANGE GIVEN'], ['ANY RANGE BEATS NONE', '#b01f36']] : [[j.held ? 'YOUR RANGE HELD IT' : 'YOUR RANGE MISSED IT', j.held ? '#13714a' : '#b01f36'], [`HIGH = ${j.ratio >= 100 ? '100+' : +j.ratio.toFixed(2)} x LOW`],
          [{ good: 'NICE AND TIGHT', wide: 'WIDER THAN USEFUL', narrow: 'TOO NARROW', off: 'WAY OFF' }[j.why]]], j.held);
        chips(x, [['ENTER', 'NEXT', () => scr.confirm()]]);
      },
    };
    function drawBoxes(x) {
      ['LOW', 'HIGH'].forEach((s, i) => {
        const X = 13 + i * 114, on = i === field && phase === 'type'; text(x, s, X, 104, { col: '#7a5a3a' }); rect(x, on ? '#d8324a' : '#8c7a58', X, 107, 108, 24); rect(x, '#fffdf6', X + 1.5, 108.5, 105, 21);
        text(x, box2[i], X + 7, 124, { f: 'big', col: C.ink }); if (on && Math.sin(time * 8) > 0) rect(x, C.red, X + 8 + width(box2[i], 'big'), 111, 2, 16);
        const v = L.readNumber(box2[i]); if (v >= 1000) text(x, '= ' + L.show(v), X + 2, 143, { col: '#4a6a5a' }); hot.push({ x: X, y: 95, w: 108, h: 38, act: () => { if (phase === 'type') { field = i; sfx('move'); } } });
      });
      text(x, `90% SURE IT IS IN HERE${q.unit ? `, IN ${q.unit === '%' ? 'PERCENT' : q.unit}` : ''}`, 13, 166, { col: '#1f6a56' });
    }
    /** The range as a gate on a line where every step across multiplies, with the answer dropped on it from above. */
    function drawLine(x) {
      const j = judged, a = Math.log10(q.answer), ok = j.why !== 'blank', ends = ok ? [Math.log10(j.lo), Math.log10(j.hi)] : [a, a], lo = Math.min(a, ...ends), hi = Math.max(a, ...ends), pad = Math.max(.15, (hi - lo) * .15), X = v => 20 + (v - lo + pad) / (hi - lo + pad * 2) * 210, Y = 126;
      rect(x, C.ink, 14, Y, 222, 1.5); if (ok) { rect(x, j.held && phase === 'reveal' ? '#8bd4a0' : '#e8c890', X(ends[0]), Y - 12, Math.max(2, X(ends[1]) - X(ends[0])), 12); for (const e of ends) rect(x, '#7a3a1a', X(e) - 1, Y - 18, 2.5, 20); }
      const k = phase === 'drop' ? clamp(age / .5) ** 2 : 1, y = lerp(Y - 50, Y - 5, k); rect(x, C.red, X(a) - 3, y - 3, 7, 7); rect(x, '#fff', X(a) - 1, y - 1, 2, 2);
      if (phase !== 'reveal') return; text(x, L.show(q.answer), clamp(X(a), 40, 210), Y - 24, { align: 'center', col: '#b01f36' });
      if (ok) { const apart = X(ends[1]) - X(ends[0]) > 70, mid = (X(ends[0]) + X(ends[1])) / 2; if (apart) { text(x, L.show(j.lo), Math.max(14, X(ends[0]) - 12), Y + 12, { col: C.ink }); text(x, L.show(j.hi), Math.min(236, X(ends[1]) + 12), Y + 12, { align: 'right', col: C.ink }); } else text(x, `${L.show(j.lo)} TO ${L.show(j.hi)}`, clamp(mid, 70, 180), Y + 12, { align: 'center', col: C.ink }); }
    }
  }

  // ---------- the lab menu
  const START = { coin: coinKid, real: realOrNoise, napkin: onANapkin };
  const start = id => { sfx('confirm'); exp = START[id](); };
  let mark = menuAt; // where the highlighter has got to
  const menuScreen = {
    id: 'menu', confirm() { start(MENU[menuAt].id); }, back() { sfx('back'); ctx.exit(); return true; }, update() {},
    press(c, rep) {
      const d = { ArrowUp: -1, KeyW: -1, ArrowLeft: -1, KeyA: -1, ArrowDown: 1, KeyS: 1, ArrowRight: 1, KeyD: 1 }[c], n = /^(?:Digit|Numpad)([123])$/.exec(c);
      if (d) { menuAt = (menuAt + d + 3) % 3; sfx('move'); } if (n && !rep) { menuAt = n[1] - 1; start(MENU[menuAt].id); } return !!(d || n);
    },
    draw(x) {
      // written straight on to the big whiteboard, as she would
      rect(x, 'rgba(10,8,30,.45)', 5, 7, 242, 194); rect(x, '#8e9ab0', 2, 3, 242, 194); rect(x, '#eef2f0', 5, 6, 236, 188);
      text(x, 'RESEARCH LAB', 13, 25, { f: 'big', col: '#1f6a56' }); text(x, 'DO NOT WIPE', 234, 23, { align: 'right', col: '#c02a44' }); rect(x, '#1f6a56', 13, 29, 98, 2);
      mark += (menuAt - mark) * .4; const HY = Math.round(34 + mark * 53); rect(x, '#ffe066', 9, HY + 1, 229, 49); rect(x, '#ffd23a', 16, HY + 49, 219, 2); rect(x, '#c02a44', 9, HY + 1, 3, 49); // highlighter pen
      MENU.forEach((m, i) => {
        const on = i === menuAt, X = on ? 12 : 8, Y = 34 + i * 53, me = of(m.id);
        if (!on) rect(x, '#c4d0d4', X + 4, Y + 51, 216, 1);
        text(x, `${i + 1}  ${m.name}`, X + 6, Y + 13, { col: on ? '#a01f38' : '#2a3f8a' }); text(x, `LEVEL ${me.level}`, X + 221, Y + 13, { align: 'right', col: '#1f5a48' });
        wrap(m.line, 214).slice(0, 2).forEach((l, k) => text(x, l, X + 6, Y + 26 + k * 11, { f: 'txt', col: C.ink })); text(x, me.plays ? `BEST ${signed(me.best)}` : 'NOT TRIED YET', X + 221, Y + 47, { align: 'right', col: '#7a4a1a' });
        hot.push({ x: X, y: Y, w: 232, h: 51, act: () => { if (menuAt === i) start(m.id); else { menuAt = i; sfx('move'); } } });
      });
      if (!busy()) chips(x, [['UP DOWN', 'CHOOSE'], ['ENTER', 'START', () => start(MENU[menuAt].id)], ['Q', 'LEAVE', () => menuScreen.back()]]);
    },
  };

  const scr = {
    scene, camera, bg: '#0c161e', grade: { exposure: 1.2, vignette: .32, flash: 0 }, hot, get exp() { return exp; }, get talking() { return !!busy(); },
    confirm() { if (busy()) talkOn(); else exp.confirm(); },
    press(c, rep) { return busy() ? true : exp.press(c, rep); },
    back() { if (busy()) { sfx('back'); talkOn(true); return true; } return exp.back?.() || false; },
    leave() { talk = null; },
    update(dt, t, beat) {
      time += dt;
      if (talk) { const line = talk.lines[talk.i], from = talk.n; talk.n = Math.min(line.length, from + dt * LETTERS); if (talk.n > from) ctx.audio.speak('polly', line, from, talk.n, { vol: .8, pan: .3 }); polly.talking = dt > 0 && talk.n < line.length; } else polly.talking = false;
      for (const m of steam) { const k = (time * .4 + m.userData.i / 3) % 1; m.position.y = 1.05 + k * .7; m.position.x = 3.93 + Math.sin(k * 7 + m.userData.i) * .06; m.scale.setScalar(.5 + k * 1.3); m.material.opacity = .34 * (1 - k); }
      exp.update(dt); polly.update(dt, t, beat.phase); pad.visible = pencil.visible = writing; { const w = Math.sin(t * 1.3) > -.3 ? 1 : 0; pencil.position.set(-.02 + Math.sin(t * 13) * .05 * w, 1.32 + (1 - w) * .06, .72 + Math.sin(t * 2.1) * .06 * w); } scr.grade.flash *= Math.exp(-7 * dt); shake *= Math.exp(-7 * dt);
      camera.position.set(eye[0] + Math.sin(time * 61) * shake * .09, eye[1] + Math.cos(time * 53) * shake * .07, eye[2]);
      for (const p of pops) p.t += dt; while (pops[0]?.t > 1.1) pops.shift();
      for (const b of bits) { b.t += dt; b.vy += 260 * dt; b.x += b.vx * dt; b.y += b.vy * dt; } while (bits[0]?.t > 1.2) bits.shift();
    },
    draw(x) {
      hot.length = 0; exp.draw(x); drawTalk(x);
      if (busy()) { hot.reverse(); chips(x, [['ENTER', 'GO ON', () => scr.confirm()], ['Q', 'SKIP', () => scr.back()]]); const n = hot.length; hot.unshift(...hot.splice(n - 2, 2)); }
      for (const b of bits) rect(x, b.c, b.x, b.y, 3, 3);
      for (const p of pops) text(x, p.s, p.x, p.y - 22 * (1 - Math.exp(-4 * p.t)), { f: 'big', scale: p.scale, col: p.col, align: 'center', out: '#120c1c' });
    },
  };
  exp = menuScreen; if (args.start && START[args.start]) exp = START[args.start](); else teach('hello');
  return scr;
}
const total = a => a.reduce((x, y) => x + y, 0);
const KIND = { charts: 'CHARTS', table: 'T-STATS', tried: 'BEST OF', split: 'OLD V NEW', outlier: 'WILD DOT' };
/** The quick way for this kind of question, with this question's numbers in it. */
function tipFor(r) {
  const q = r.items[Math.min(r.truth, r.items.length - 1)];
  if (r.what === 'table') { const b = r.items.reduce((a, c) => (c.t > a.t ? c : a)); return `Fast way: root of days first. ${b.swing} / ${Math.sqrt(b.days)} = ${+b.se.toFixed(2)}, then ${b.avg} / ${+b.se.toFixed(2)} = ${b.t.toFixed(1)}.`; }
  if (r.what === 'tried') return `t was ${q.t.toFixed(1)}. ${r.m === 1 ? 'One dud' : `The best of ${r.m} duds`} gets that high ${pc(1 - L.Phi(q.t) ** r.m)} of the time.`;
  if (r.what === 'split') return 'Fast way: old scores were picked for being high. Read the NEW column first.';
  if (r.what === 'outlier') return `Without any wild dot the t's were ${r.items.map(i => i.t.toFixed(1)).join(' and ')}.`;
  return `The t's were ${r.items.map(i => i.t.toFixed(1)).join(', ')}. Tight dots and a clear tilt beat a big tilt.`;
}
