// THE OFFICE: a final round at 2am. Sums, a market, then thinking out loud, across a desk from three people you know.
// All the maths and the marking is in office-rules.js. This file is the room, the panel and the paper on the desk.
import {
  THREE,
  mat,
  box,
  plane,
  cyl,
  limb,
  group,
  at,
  sun,
  point,
  spot,
  specks,
  rain,
  cam,
  project,
  bake,
  OL,
  tex,
  fitted,
  lerp,
  clamp,
  pool,
  free,
} from './kit.js';
import * as P from './props.js';
import { make, who } from './cast.js';
import { text, ticket, tape, key, dark, rect, bubble, wrap, width, C } from './hud.js';
import { TOUCH } from './touch.js';
import * as R from './office-rules.js';
import { createDay } from './day.js';

const GOLD = ['#fff6d8', '#ffd45a', '#ff9a3a'],
  LETTERS = 46,
  TOP_Y = 98,
  SEATS = [-2, 0, 2],
  num = x => R.show(x, 2);
// MENU: the whole panel, the bull and the fish along the top, the two choices on paper along the bottom
const WIDE = { from: [-0.9, 2.9, 10.6], to: [-0.75, 0.62, 0], fov: 33 },
  CLOSE = { from: [0, 2.15, 6.6], to: [0, 1.28, 0], fov: 30 },
  DAY = { from: [0, 2.15, 6.6], to: [0, 1.13, 0], fov: 30 };
export const LINES = {
  get VOICE() {
    return VOICE;
  },
  get VERDICT() {
    return VERDICT;
  },
  get SURE() {
    return [...WHY_SURE, ...DOUBT];
  },
}; // for the fit test
const WHY_SURE = ['Are you sure?', 'Really?', 'Want to check that?', "Hm. That's your answer?", 'Would you bet on that?'];
const DOUBT = ['That feels high to me.', 'That feels low to me.', 'Are you sure about that price?', 'Hm. Happy with that?'];
/** What each of them sounds like: hello, right, wrong, too slow, and when you hold your ground. */
const VOICE = {
  vega: {
    hi: 'Sit up, love. We start with sums.',
    yes: ['Good.', 'There you go, love.', 'Tidy.'],
    no: ['No, love.', 'Not that one.', "Breathe. It wasn't that."],
    late: ['Clock got you.', 'Too long, love.'],
    held: 'Good. Never move without a reason.',
  },
  cass: {
    hi: 'We may not have long. Nobody does. Sums.',
    yes: ['Correct. It changes nothing.', 'Yes. Sadly.', 'Right, for now.'],
    no: ['I saw that coming.', 'No. It ends like this.', 'Wrong. Like the market.'],
    late: ['Time runs out for us all.', 'And that was the bell.'],
    held: "You didn't flinch. Rare.",
  },
  lemma: {
    hi: "I'm twelve. I'll be asking the sums.",
    yes: ['Yep.', 'Correct. Slow, but correct.', 'I had that already.'],
    no: ['Nope.', "That's not a thing.", 'No. Do you want a pencil?'],
    late: ['I finished ages ago.', 'Time!'],
    held: 'OK. You really did know it.',
  },
  max: {
    hi: 'Fire exits are behind you. Sums first.',
    yes: ['Safe answer. Good.', 'Correct. Phew.', 'Approved.'],
    no: ['Hazard!', "No. I'm noting that down.", 'That one could hurt somebody.'],
    late: ['Time. Please stay seated.', 'Too slow to be safe.'],
    held: 'Firm. With evidence. I like it.',
  },
  river: {
    hi: "Relax. I'm only reading you. Sums.",
    yes: ['Nice hand.', 'Good. You blinked, though.', 'Yep. Pays.'],
    no: ['Bad beat.', 'No. I could see it in your ears.', "That's a fold."],
    late: ['You tanked too long.', 'Clock. That hand is dead.'],
    held: 'No tell at all. Good.',
  },
  polly: {
    hi: 'This is my first control group! Sums.',
    yes: ['Correct! To all 39 decimals.', 'Yes! Significant.', 'Lovely. Replicated.'],
    no: ['Ah. An outlier.', 'No, but a bold hypothesis.', 'The data disagrees.'],
    late: ['The experiment has ended.', 'Out of time. And of coffee.'],
    held: 'You defended your thesis!',
  },
  jack: {
    hi: 'IN MY DAY WE SHOUTED THESE. SUMS!',
    yes: ['DONE!', "THAT'S IT!", 'SOLD! CORRECT!'],
    no: ['NO GOOD!', 'NOT EVEN CLOSE, KID!', 'I HAVE HEARD BETTER!'],
    late: ['BELL! TOO SLOW!', 'MARKET SHUT!'],
    held: 'STOOD YOUR GROUND! HA!',
  },
  nano: {
    hi: "You're 4 milliseconds late. Sums.",
    yes: ['Yes. Next.', 'Correct. Latency: poor.', 'Hit.'],
    no: ['Miss.', 'No. Next.', 'Rejected.'],
    late: ['Timed out.', 'I aged.'],
    held: 'Stable under load. Good.',
  },
};
const MENU = [
  { id: 'full', name: 'THE FINAL ROUND', line: 'Sums, a market, talk me through it. 10 minutes.' },
  { id: 'quick', name: 'QUICK CHAT', line: 'One of the three, about 5 minutes.' },
  { id: 'day', name: 'THE FULL DAY', line: 'A whole day at another firm. 5 rounds, 20 minutes.' },
];
const ROUNDS = { sums: 'SUMS UNDER FIRE', market: 'THE MARKET', talk: 'TALK ME THROUGH IT' },
  ORDER = ['sums', 'market', 'talk'];
const VERDICT = {
  offer: ['OFFER', '#1f8a56', ["We'd like you to start on Monday. It is already Monday.", "You're hired, pending a chair that fits."]],
  maybe: [
    'STRONG MAYBE',
    '#a8641a',
    ['We argued about you after you left. That is a compliment.', 'Close. Two of us said yes. The plant abstained.'],
  ],
  no: [
    'NOT YET',
    '#8a2a4a',
    ['Not tonight. Everyone in this room got this letter once.', 'Not yet. The chair is yours whenever you want it back.'],
  ],
};

// ---------- the room
// Forty floors up: roofs below eye level, warm windows, a tower with a red light, and a moon.
const city = () => {
  const t = tex(
    480,
    168,
    (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#070a1c');
      g.addColorStop(0.55, '#1c2a5a');
      g.addColorStop(1, '#5a4468');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      x.fillStyle = '#dce8ff';
      x.beginPath();
      x.arc(286, 34, 13, 0, 7);
      x.fill();
      for (let layer = 0; layer < 4; layer++)
        for (let i = 0; i < 26; i++) {
          const a = (i * 71 + layer * 37) % w,
            b = 15 + ((i * 13 + layer * 29) % 16),
            top = 66 + layer * 20 + ((i * 47 + layer * 11) % 34);
          x.fillStyle = ['#26325e', '#1b2448', '#121833', '#0a0e20'][layer];
          x.fillRect(a, top, b, h - top);
          for (let r = top + 3; r < h - 2; r += 3)
            for (let c = a + 2; c < a + b - 2; c += 3)
              if ((r * r * 7 + c * c * 3 + r * c + layer * 7) % 13 < 3) {
                x.fillStyle = ['#ffcf7a', '#ffb050', '#bfe4ff', '#ffcf7a'][(r + c) % 4];
                x.fillRect(c, r, 1, 1);
              }
        }
      x.fillStyle = '#121833';
      x.fillRect(196, 44, 10, 124);
      x.fillRect(200, 26, 2, 20);
      x.fillStyle = '#ff4a5a';
      x.fillRect(200, 24, 2, 3);
    },
    20,
    7,
  );
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  return t;
};
const fish = c => group(limb([-0.1, 0, 0], [0.12, 0, 0], 0.09, 0.03, mat(c, { glow: 0.7 }), 6), limb([0.1, 0, 0], [0.22, 0, 0], 0.02, 0.09, mat(c, { glow: 0.7 }), 4));
export const wallClock = (s = '2:07') =>
  tex(64, 24, x => {
    x.fillStyle = '#12060c';
    x.fillRect(0, 0, 64, 24);
    x.fillStyle = '#ff4a5a';
    x.font = '16px "Press Start 2P"';
    x.textAlign = 'center';
    x.fillText(s, 32, 20, 60);
  });
export function chair(col, h = 0.55, back = 1.1) {
  return OL(
    group(
      box(0.7, 0.12, 0.6, col, 0, h, 0),
      box(0.7, back, 0.1, col, 0, h + back / 2, -0.32),
      cyl(0.05, 0.05, h, 6, '#8f8aa0', 0, h / 2, 0),
      cyl(0.3, 0.32, 0.05, 8, '#2a2a3a', 0, 0.04, 0),
    ),
  );
}
function buildRoom() {
  const g = new THREE.Group(),
    floor = mat('#fff', {
      map: tex(32, 32, x => {
        x.fillStyle = '#1c2136';
        x.fillRect(0, 0, 32, 32);
        x.fillStyle = '#242a44';
        x.fillRect(1, 1, 30, 30);
        x.fillStyle = '#2b3252';
        x.fillRect(1, 1, 30, 1);
      }),
    });
  g.add(plane(26, 16, floor, 0, 0, 2, [-Math.PI / 2, 0, 0]), plane(20, 7, fitted(city(), 0.9), 0, 3.6, -5.4));
  for (let i = -3; i <= 3; i++) g.add(box(0.1, 7, 0.12, '#0d0f1e', i * 2.7, 3.5, -3.6)); // the glass wall's frame
  g.add(
    box(20, 0.1, 0.12, '#0d0f1e', 0, 4.7, -3.6),
    box(20, 0.5, 0.16, '#161a30', 0, 0.25, -3.6),
    box(0.12, 7, 9, '#141830', -7.6, 3.5, 0),
    box(0.12, 7, 9, '#141830', 8.4, 3.5, 0),
  );
  g.add(
    box(6.8, 0.1, 1.5, '#27304e', 0, 1.02, 0.75),
    box(6.9, 0.05, 1.56, mat('#4fd8e8', { glow: 0.35 }), 0, 0.955, 0.75),
    box(6.2, 0.9, 0.1, '#1a2038', 0, 0.5, 0.35),
  ); // the desk: dark glass with a lit edge
  for (const s of [1, -1]) g.add(box(0.14, 1, 1.2, '#10142a', s * 3.1, 0.5, 0.75));
  g.add(P.papers(14, -3, 3, 0.4, 1.3));
  g.children.at(-1).position.y = 1.07;
  g.add(at(P.phone('#d8324a'), 3, 1.07, 0.6, -0.4), at(P.crt('#5affb0', '#3a4058'), -3.05, 1.07, 0.55, 0.5));
  for (const [x, c] of [
    [-1.05, '#e2374f'],
    [1.1, '#ffcf4a'],
    [2.55, '#35e0c0'],
  ])
    g.add(cyl(0.09, 0.075, 0.19, 8, c, x, 1.17, 0.5));
  g.add(cyl(0.32, 0.24, 0.5, 9, '#c96a4a', 5, 0.25, -2.6));
  for (let i = 0; i < 7; i++)
    g.add(
      limb(
        [5, 0.5, -2.6],
        [5 + Math.sin(i * 0.9) * 0.8, 1.5 + (i % 3) * 0.35, -2.6 + Math.cos(i * 0.9) * 0.5],
        0.05,
        0.12,
        i % 2 ? '#2f8a5a' : '#3fae6a',
        5,
      ),
    ); // the plant
  g.add(box(0.55, 1.1, 0.5, '#dfe6f0', -5.2, 0.55, -2.7), cyl(0.2, 0.22, 0.55, 9, mat('#7fd0ff', { glow: 0.3 }), -5.2, 1.4, -2.7)); // the water cooler
  g.add(box(1.7, 0.7, 0.1, '#0c0e1c', 0, 4.15, -3.45), plane(1.55, 0.56, fitted(wallClock(), 1.5), 0, 4.15, -3.38));
  // brass lamps over the table, a stuffed bull that is still for sale, a tank for the only calm ones in the room
  for (const x of [-2.6, 0, 2.6])
    g.add(OL(group(cyl(0.1, 0.42, 0.3, 10, mat('#c98a3a', { side: 2 }), x, 3.75, 0.7), cyl(0.3, 0.3, 0.04, 10, mat('#ffd890', { glow: 2 }), x, 3.6, 0.7), limb([x, 3.9, 0.7], [x, 7, 0.7], 0.02, 0.02, '#17131f', 4)), true));
  g.add(OL(group(box(2.3, 0.9, 0.8, '#5a3422', 3.75, 0.45, -2.75), box(2.4, 0.08, 0.86, '#c98a3a', 3.75, 0.92, -2.75), box(2.2, 0.1, 0.7, '#17131f', 3.75, 2.12, -2.75), box(2.1, 0.1, 0.6, '#d8b070', 3.75, 1.02, -2.75)), true));
  for (let i = 0; i < 5; i++) g.add(limb([2.9 + i * 0.42, 1.05, -2.8], [2.95 + i * 0.42, 1.45 + (i % 3) * 0.16, -2.8], 0.05, 0.02, mat('#3fd88a', { glow: 0.4 }), 5));
  const bull = group(cyl(0.95, 1.05, 0.2, 10, '#c98a3a', 0, 0.1, 0));
  bull.add(put3(0, 1.35, 0, 0.62, [1.5, 0.95, 0.9], '#4a2a1e'), put3(0.95, 1.7, 0.1, 0.4, 1, '#5a3424'), put3(1.25, 1.58, 0.14, 0.2, 1, '#c98a6a'));
  for (const x of [-0.55, 0.55]) for (const z of [-0.25, 0.25]) bull.add(cyl(0.13, 0.1, 0.9, 6, '#3a2018', x, 0.6, z));
  for (const z of [-0.3, 0.45]) bull.add(limb([0.95, 1.95, z], [1.1, 2.35, z * 1.5], 0.08, 0.02, '#fffaf0', 6));
  g.add(at(OL(bull, true), -5.7, 0, -2.2, -0.5, 0.95));
  return bake(g);
}
const put3 = (x, y, z, r, s, c) => {
  const m = cyl(r, r, r, 6, c, x, y, z);
  m.geometry.dispose();
  m.geometry = new THREE.SphereGeometry(r, 10, 8);
  Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s);
  return m;
};

/** args.day: a firm's id. Then the room is theirs, and day.js runs the five rounds with the rounds, the bar and the panel below. */
export function createOffice(ctx, args = {}) {
  const { sfx } = ctx,
    scene = new THREE.Scene(),
    camera = cam(WIDE.fov, WIDE.from, WIDE.to),
    hot = [],
    u = R.rng(ctx.seed);
  scene.fog = new THREE.Fog('#0d1024', 11, 24);
  const key1 = sun('#cfe0ff', 1.5, [-3, 8, 8], [0, 1, 0], 7, 1024);
  let day = null; // day.js, once everything it needs exists
  if (!args.day) scene.add(buildRoom());
  scene.add(
    new THREE.HemisphereLight('#5a78c8', '#3a2418', 1.25),
    key1,
    point('#4fd8e8', 12, 0, 1.6, 1.9),
    point('#ffa040', 9, 0, 2.6, 2.1),
    point('#5a8cff', 26, -5, 3.2, -1.6),
    pool(0, 1.09, 0.8, 2.2, '#ffe2a0', 0.3),
    specks(24, [-4, 4, 0.8, 4, -2, 3], ['#bfe8ff', '#ffe9b0'], 0.025, 0.5),
  );
  const wet = rain(110, [-9, 9, 0, 7, -5.2, -3.9]);
  scene.add(wet);
  const water = plane(2.1, 1.1, new THREE.MeshBasicMaterial({ color: '#2a9ac8', transparent: true, opacity: 0.55 }), 3.75, 1.55, -2.5),
    shoal = ['#ff8a3a', '#ffcf4a', '#ff5a7a', '#ff8a3a'].map((c, i) => {
      const f = bake(fish(c));
      f.userData.k = i;
      scene.add(f);
      return f;
    });
  water.castShadow = water.receiveShadow = false;
  scene.add(water);
  if (args.day) for (const o of [water, ...shoal]) o.visible = false;
  // on the menu they sit in the dark; they lean into the light when you sit down
  const faces = SEATS.map(X => spot('#ffd8a0', 26, [X * 0.8, 5.4, 2.6], [X, 1.7, -0.5], 0.32));
  scene.add(...faces);
  let lit = 0.12;
  // you: on the smallest chair in the building
  const you = make(ctx.hero, { pose: 'sit' });
  you.root.position.set(0.35, -0.2, 2.75);
  you.root.rotation.y = Math.PI;
  you.root.scale.setScalar(0.86);
  scene.add(you.root);
  const stool = at(chair('#ffb627', 0.5, 0.42), 0.35, 0, 2.78, Math.PI, 0.72);
  scene.add(stool);

  // ---------- memory
  const memory = () => ({ level: 1, plays: 0, offers: 0, last: [], talks: [], games: [], ...ctx.save.data.rooms.office });
  const keep = change => ctx.save.put({ rooms: { ...ctx.save.data.rooms, office: { ...memory(), ...change } } });
  const newSeed = () => Math.floor(u() * 2 ** 31);

  // ---------- the panel
  let team = [];
  function seat(keys) {
    team.forEach(p => {
      scene.remove(p.root, p.chair);
      free(p.root);
      free(p.chair);
    }); // gone from the scene, so nobody else will tidy them up
    team = keys.map((k, i) => {
      const p = k.build ? k.build() : make(k, { pose: 'sit' }), // a person from another firm brings their own maker
        s = p.recipe.scale || 1,
        X = SEATS[keys.length > 1 ? i : 1];
      p.seat = X;
      p.root.position.set(X, 0.32 + (1 - s) * 1.5, -0.45);
      p.root.rotation.y = -X * 0.09;
      p.nodBeat = 0.25;
      p.chair = at(chair('#2a3158', 0.75, 1.5), X, 0.1, -0.75);
      scene.add(p.root, p.chair);
      return p;
    });
  }
  // speech: one line at a time in a bubble over whoever says it. hold: it waits for Enter.
  let talk = null,
    time = 0,
    shake = 0,
    flash = 0;
  function say(who1, line, { hold = false, then = null } = {}) {
    talk = { p: team[who1] || team[0], line, n: 0, hold, then, age: 0 };
    team.forEach(p => {
      p.talking = p === talk.p;
    });
  }
  const hush = () => {
    talk = null;
    team.forEach(p => {
      p.talking = false;
    });
  };
  function script(lines, end) {
    const next = i => (i < lines.length ? say(lines[i][0], lines[i][1], { hold: true, then: () => next(i + 1) }) : (hush(), end()));
    next(0);
  }
  function speech() {
    // Enter while somebody is talking and waiting for you
    if (!talk?.hold) return false;
    if (talk.n < talk.line.length) {
      talk.n = talk.line.length;
      return true;
    }
    const f = talk.then;
    sfx('select', { vol: 0.4 });
    hush();
    f?.();
    return true;
  }
  const voice = i => VOICE[team[i].key],
    one = a => a[Math.floor(u() * a.length)];
  function react(i, good, line) {
    say(i, line);
    const p = team[i];
    p.face(good ? 'grin' : 'worry', 1.4);
    p.play(
      [
        [good ? 'point' : 'fold', 0.25],
        [good ? 'point' : 'fold', 0.7],
      ],
      'sit',
    );
    team.forEach((o, k) => {
      if (k !== i) o.face(good ? 'grin' : 'sly', 0.9);
    });
  }
  const pops = [];
  const pop = (s, x, y, col = '#fff', scale = 1) => pops.push({ s, x, y, col, scale, t: 0 });

  // ---------- your nerve: the bar in place of health
  let nerve = 0.8,
    shownNerve = 0.8,
    log = null,
    over = false;
  /** On a full day the bar only moves for the clock and the biscuits (told: true), so that it never gives a mark away. */
  function feel(d, told = false) {
    if (day?.on && !told) return;
    nerve = clamp(nerve + d);
    log.low = Math.min(log.low, nerve);
    if (d < 0) {
      shake = Math.min(0.7, -d * 3);
      flash = 0.12;
    }
    if (nerve > 0) return;
    log.breaks++;
    over = log.breaks > 1 && !day?.on;
    nerve = 0.4;
  }
  /** When the bar runs out: once, a glass of water. Twice, home time. */
  const checkNerve = go => {
    if (!log.breaks || log.told === log.breaks) return go();
    log.told = log.breaks;
    return over
      ? script(
          [
            [1, "Let's stop there. You've gone a funny colour."],
            [0, "No harm done. We'll write to you."],
          ],
          finish,
        )
      : script(
          [
            [1, 'Have some water. Look at the plant. Good.'],
            [1, 'Right. On we go.'],
          ],
          go,
        );
  };

  // ---------- typing
  const CHARS = { Period: '.', NumpadDecimal: '.', Slash: '/', NumpadDivide: '/', Minus: '-', NumpadSubtract: '-' };
  const charOf = c => /^(?:Digit|Numpad)(\d)$/.exec(c)?.[1] ?? CHARS[c];
  /** Add a key to what is typed so far. slash: allow fractions. */
  function typed(s, c, slash = true) {
    if (c === 'Backspace') {
      if (s) sfx('back', { vol: 0.4 });
      return s.slice(0, -1);
    }
    const ch = charOf(c),
      t = s + ch;
    if (!ch) return s;
    if (t.length > 8 || (ch === '/' && !slash) || !/^-?\d*\.?\d*(\/\d*\.?\d*)?$/.test(t)) {
      sfx('whiff', { vol: 0.3 });
      return s;
    }
    sfx('tick', { vol: 0.5, pitch: 1.2 });
    return t;
  }
  function field(x, s, X, Y, w, on, h = 24) {
    rect(x, on ? '#d8324a' : '#8c7a58', X, Y, w, h);
    rect(x, '#fffdf6', X + 1.5, Y + 1.5, w - 3, h - 3);
    text(x, s, X + 7, Y + h / 2 + 5, { f: 'big', col: C.ink });
    if (on && Math.sin(time * 8) > -0.2) rect(x, C.red, X + 9 + (s ? width(s, 'big') : 0), Y + 4, 2, h - 8);
  }

  // ---------- drawing helpers
  function chips(x, list) {
    let X = 6;
    for (const [k, label, act] of list) {
      if (k && TOUCH.chip(k, label)) continue;
      const w = Math.ceil(width(k) + 7 + (label ? width(label) + 4 : 0)) + 8;
      dark(x, X, 204, w, 18);
      const n = key(x, k, X + 4, 207);
      if (label) text(x, label, X + n + 8, 216, { col: '#fff' });
      if (act) hot.unshift({ x: X, y: 204, w, h: 18, act });
      X += w + 3;
    }
  }
  const paper = (x, head, right = '') => {
    ticket(x, 6, TOP_Y, 388, 103, { head, headCol: '#3a3f6a', perf: 'b' });
    if (right) text(x, right, 388, TOP_Y + 9, { col: C.paper, align: 'right' });
  };
  const lines = (x, s, X, Y, w, col = C.ink) => {
    const r = wrap(s, w);
    r.forEach((l, i) => text(x, l, X, Y + i * 11, { f: 'txt', col }));
    return Y + r.length * 11;
  };
  function clock(x, left, all) {
    const k = clamp(left / all),
      hurry = left < 6;
    dark(x, 326, 6, 68, 20, hurry ? '#ff4f5a' : '#4b4362');
    text(x, String(Math.max(0, Math.ceil(left))), 390, 20, {
      align: 'right',
      col: hurry && Math.sin(time * 14) > 0 ? '#ff8a8a' : '#fff',
      f: 'big',
    });
    rect(x, '#2a2338', 331, 11, 28, 8);
    rect(x, hurry ? '#ff4f5a' : '#3fe0c0', 331, 11, 28 * k, 8);
  }
  function nerveBar(x) {
    dark(x, 6, 6, 68, 20);
    text(x, 'COMPOSURE', 11, 16, { col: '#d9cfee' });
    const v = shownNerve,
      wob = v < 0.3 ? Math.sin(time * 30) * 0.8 : 0;
    rect(x, '#2a2338', 11, 19 + wob, 58, 4);
    rect(x, v > 0.5 ? '#3fe0c0' : v > 0.25 ? '#ffb627' : '#ff4f5a', 11, 19 + wob, 58 * v, 4);
  }
  function drawTalk(x) {
    if (!talk) return;
    const v = talk.p.headAt(),
      [hx, hy] = project(camera, v.x, v.y + 0.42, v.z),
      menuUp = act === menu,
      rows = wrap(talk.line, menuUp ? 130 : 212);
    const w = Math.max(...rows.map(l => width(l, 'txt'))) + 12,
      X = clamp(hx - w / 2, 80, 320 - w),
      h = rows.length * 11 + 8;
    const [bx, by, bw, bh] = bubble(x, rows, X, Math.max(5, Math.min(24, hy - h - 7)), hx, Math.max(hy, h + 12), { shown: talk.n });
    if (!talk.hold) return;
    if (talk.n >= talk.line.length && Math.sin(time * 7) > -0.2) rect(x, C.red, bx + bw - 9, by + bh - 6, 5, 2);
    hot.push({ x: 0, y: 0, w: 400, h: 203, act: speech });
  }
  /** Three wooden name plates along the front of the desk. */
  function plates(x) {
    team.forEach((p, i) => {
      const [a] = project(camera, p.seat, 1, -0.2),
        full = p.label || who(p.key).name;
      tape(x, full.startsWith('DR.') ? 'DR. POLLY' : full, a, TOP_Y - 11, {
        align: 'center',
        h: 11,
        pad: 4,
        col: talk?.p === p ? '#ffcf4a' : '#c9b78c',
      });
    });
  }

  /** Shared by the sums and the talk numbers: type, be pushed, hold or change. done(result) gets { v, right, pushed, used, late }. */
  function answer(q, secs, asker, done) {
    const me = { q, s: '', left: secs, secs, phase: 'type', first: null, asker };
    const settle = (v, late = false) => {
      if (me.phase === 'over') return;
      me.phase = 'over';
      const right = R.isRight(q, v);
      done({ v, s: me.s, right, late, used: clamp(1 - me.left / secs), first: me.first });
    };
    const send = () => {
      const v = R.readNumber(me.s),
        right = R.isRight(q, v);
      if (Number.isNaN(v)) return sfx('whiff', { vol: 0.4 });
      sfx('jab', { vol: 0.5 });
      if (me.first) return hold(v, right);
      if (day?.on ? u() > 0.25 : !R.pushes(u, right)) return settle(v);
      me.first = { v, right, s: me.s };
      me.phase = 'push';
      me.left = Math.max(me.left, 9);
      say(asker, one(WHY_SURE));
      (team[asker] || team[0]).face('sly', 3);
      sfx('move');
    };
    /** After a push. Holding a right answer, or mending a wrong one, is worth 1. Dropping a right one is worth 0. */
    const hold = (v, right) => {
      const f = me.first,
        same = v === f.v,
        mark = right ? 1 : f.right ? 0 : same ? 0.3 : 0.5;
      log.holds.push(mark);
      me.held = same && right;
      feel(right ? 0.09 : f.right ? -0.14 : -0.03);
      settle(v);
    };
    return Object.assign(me, {
      confirm() {
        if (me.phase === 'push') {
          me.s = me.first.s;
          const { v, right } = me.first;
          sfx('stamp', { vol: 0.5 });
          return hold(v, right);
        }
        if (me.phase === 'type') send();
      },
      press(c) {
        if (me.phase === 'over') return true;
        if (c !== 'Backspace' && !charOf(c)) return false;
        if (me.phase === 'push') {
          me.phase = 'type';
          me.s = c === 'Backspace' ? '' : typed('', c, !q.noSlash);
          hush();
          return true;
        }
        me.s = typed(me.s, c, !q.noSlash);
        return true;
      },
      update(dt) {
        if (me.phase === 'over') return;
        const was = Math.ceil(me.left);
        me.left -= dt;
        if (me.left < 6 && Math.ceil(me.left) !== was && me.left > 0) sfx('tick', { vol: 0.8 });
        if (me.left <= 0) {
          if (me.first) {
            const { v, right } = me.first;
            me.s = me.first.s;
            hold(v, right);
          } else settle(R.readNumber(me.s), true);
        }
      },
      chips(x) {
        chips(
          x,
          me.phase === 'push'
            ? [
                ['ENTER', "I'M SURE", () => me.confirm()],
                ['BACKSPACE', 'CHANGE IT', () => me.press('Backspace')],
              ]
            : [
                ['0-9', q.noSlash ? '' : 'NUMBERS'],
                ...(q.noSlash
                  ? [['.', '']]
                  : [
                      ['/', 'FRACTION'],
                      ['.', ''],
                    ]),
                ['-', ''],
                ['BACKSPACE', ''],
                ['ENTER', 'ANSWER', send],
              ],
        );
      },
    });
  }
  const missed = (skill, q, yours, right, why, inLetter = why) => {
    log.wrong.push({ q, yours: String(yours).slice(0, 46), right: String(right).slice(0, 30), why: inLetter, skill });
    ctx.miss?.({ skill, q: q.slice(0, 90), yours: String(yours).slice(0, 30), right: String(right).slice(0, 30), why: why.slice(0, 160) });
  };
  const spoken = (q, v) => (q.prob ? `${R.show(q.answer, 3)}` : num(v ?? q.answer));

  // ---------- 1. SUMS UNDER FIRE
  // x: a full day's version. x.set the questions, x.from where to start, x.done(i, result) writes it down, and nobody says if it was right.
  function sums(n, end, x) {
    const set = x?.set || R.sumSet(memory().level, newSeed(), n);
    let i = (x?.from || 0) - 1,
      a = null,
      res = null,
      age = 0;
    const next = () => {
      if (++i >= set.length || over) return end();
      res = null;
      age = 0;
      sfx('paper');
      const seatOf = x ? 0 : i % 3;
      if (!talk || !talk.hold) hush();
      a = answer(set[i], set[i].secs, seatOf, r => judged(r, seatOf));
      if (x?.left) a.left = Math.min(a.left, x.left);
      if (x) x.left = 0;
      team[seatOf].play(
        [
          ['point', 0.2],
          ['point', 0.5],
        ],
        'sit',
      );
    };
    function judged(r, k) {
      const q = set[i],
        v = x ? null : voice(k);
      res = r;
      age = 0;
      if (x) {
        if (r.late) feel(-0.2, true);
        sfx(r.late ? 'bell' : 'jab', { vol: 0.5 });
        return x.done(i, r);
      }
      log.sums.push({ right: r.right, used: r.used });
      if (!r.first) feel(r.right ? 0.05 : r.late ? -0.15 : -0.1);
      sfx(r.right ? 'hook' : r.late ? 'bell' : 'whiff', { vol: 0.7 });
      react(k, r.right, r.right && r.first ? v.held : r.late ? one(v.late) : one(r.right ? v.yes : v.no));
      if (!r.right)
        missed(
          q.kind === 'ev' || q.kind === 'prob' || q.kind === 'bank' ? 'prob' : 'mental',
          q.q,
          r.late && !r.s ? 'no answer' : r.s,
          spoken(q),
          q.why,
        );
    }
    const x1 = x;
    const me = {
      id: 'sums',
      get left() {
        return res ? 0 : a?.left;
      },
      get state() {
        return { q: set[i], i, a, res };
      },
      start: next,
      confirm() {
        if (!res) return a?.confirm();
        if (age > 0.3) checkNerve(next);
      },
      press: c => (res ? true : a?.press(c)),
      update(dt) {
        if (!res) return a?.update(dt);
        age += dt;
        if (age > (x ? 0.9 : res.right ? 1.5 : 2.6) && !talk?.hold) checkNerve(next);
      },
      draw(x) {
        const q = set[Math.max(0, i)];
        if (!a) return;
        paper(x, x1 ? x1.title || 'NUMBERS' : ROUNDS.sums, `${i + 1} OF ${set.length}`);
        clock(x, a.left, a.secs);
        const huge = width(q.q, 'big') * 2 < 372;
        if (huge) text(x, q.q, 14, TOP_Y + 38, { f: 'big', scale: 2, col: C.ink });
        const y = huge ? 0 : lines(x, q.q, 14, TOP_Y + 25, 372);
        const Y = Math.max(y + 1, 146);
        field(x, a.s, 14, Y, 130, !res && a.phase === 'type', 26);
        if (q.prob && !res) text(x, 'FRACTION, DECIMAL OR PERCENT', 152, Y + 17, { col: '#7a5a3a' });
        if (res) text(x, x1 ? (res.late ? 'TIME' : 'NOTED') : res.right ? 'CORRECT' : `IT'S ${spoken(q)}`, 154, Y + 19, { f: 'big', col: x1 ? '#7a5a3a' : res.right ? '#1a7a4c' : '#b01f36' });
        if (res && age > 0.3) chips(x, [['ENTER', 'NEXT', () => me.confirm()]]);
        else if (!res) a.chips(x);
      },
    };
    return me;
  }

  // ---------- 2. THE MARKET
  // x: a full day's version, with a size and a named client. x.r the market, x.judge, x.done(i, quote, what happened)
  function market(games, end, x) {
    let r,
      i,
      bid,
      ask,
      lots = '',
      on,
      left,
      phase,
      age,
      fills,
      did,
      secs,
      went = 0,
      pushed;
    const FIELDS = x ? 3 : 2,
      x1 = x;
    const held = () => 0 - fills.reduce((t, f) => t + f.side * (f.lots || 1), 0),
      st = () => r.stages[i];
    function begin() {
      r = x?.r || R.marketRound(memory().level, newSeed(), memory().games);
      keep({ games: [r.id, ...memory().games].slice(0, 2) });
      fills = x?.fills || [];
      i = (x?.from || 0) - 1;
      went++;
      stage();
    }
    const stage = () => {
      i++;
      if (over) return end();
      if (i >= r.stages.length) return reveal();
      bid = ask = lots = '';
      on = 0;
      phase = 'quote';
      age = 0;
      did = null;
      pushed = null;
      secs = left = x ? 62 + (i ? 0 : 18) : 58 - 4 * memory().level + (i ? 0 : 15);
      if (x?.left) left = Math.min(left, x.left);
      if (x) x.left = 0;
      sfx(st().ruled && !r.stages[i - 1].ruled ? 'bell' : 'paper');
      hush();
      say(
        i % 3,
        x ? x.ask(i) : i === 0 ? 'Make me a market.' : st().ruled && !r.stages[i - 1].ruled ? "Let's change something. New price, please." : 'Now what?',
      );
    };
    const vals = () => [bid, ask].map(R.readNumber);
    function send() {
      const [b, k] = vals();
      if (Number.isNaN(b)) {
        on = 0;
        return sfx('whiff');
      }
      if (Number.isNaN(k)) {
        on = 1;
        return sfx(ask ? 'whiff' : 'select', { vol: 0.5 });
      }
      if (k <= b) {
        sfx('whiff');
        shake = 0.3;
        on = 1;
        return say(i % 3, 'Your ask has to be above your bid.');
      }
      if (x && !(Number(lots) >= 1)) {
        if (on === 2) say(0, 'How many lots? 1 to 5.');
        on = 2;
        return sfx('select', { vol: 0.5 });
      }
      if (k - b > st().limit) {
        sfx('whiff');
        shake = 0.3;
        on = 1;
        if (!pushed?.wide) feel(-0.04);
        pushed = { ...pushed, wide: true };
        return say(i % 3, `Too wide. I said ${st().limit} at most.`);
      }
      sfx('jab', { vol: 0.5 });
      const j = x ? { score: 0 } : R.judgeQuote(st().c, b, k, { q: held(), was: st().was, limit: st().limit });
      if (!pushed?.b && u() < 0.3) {
        pushed = { ...pushed, b, k, good: j.score >= 0.65, score: j.score };
        phase = 'push';
        left = Math.max(left, 12);
        say((i + 1) % 3, one(DOUBT));
        (team[(i + 1) % 3] || team[0]).face('sly', 3);
        return;
      }
      if (pushed?.b != null) sure(b, k, j);
      deal(b, k, j);
    }
    /** After a push: keeping a good price, or a move that makes it better, is a hold. */
    function sure(b, k, j) {
      if (x) return;
      const same = b === pushed.b && k === pushed.k,
        m = pushed.good ? (j.score >= pushed.score - 0.1 ? 1 : 0) : same ? 0.3 : j.score > pushed.score ? 1 : 0.4;
      log.holds.push(m);
      feel(m === 1 ? 0.08 : m ? -0.02 : -0.12);
    }
    function deal(b, k, j) {
      if (x) {
        const n = Number(lots),
          t = x.trade(i, b, k, n);
        did = t;
        phase = 'done';
        age = 0;
        x.done(i, { bid: b, ask: k, lots: n }, t, held());
        if (t.side) fills.push({ side: t.side, lots: t.lots, price: t.side > 0 ? k : b });
        sfx(t.side ? 'stamp' : 'move');
        say(0, t.side > 0 ? `They buy ${t.lots} at ${num(k)}.` : t.side < 0 ? `They sell you ${t.lots} at ${num(b)}.` : 'They say no, thank you.');
        if (t.side) pop(t.side > 0 ? `SOLD ${t.lots}` : `BOUGHT ${t.lots}`, 330, 90, t.side > 0 ? '#ff9a6a' : '#8bd4ff');
        return;
      }
      const q = held(),
        t = R.trade(r, i, b, k),
        by = (i + (t.peeked ? 2 : 0)) % 3,
        news = i > 0;
      if (t.side) fills.push({ side: t.side, price: t.side > 0 ? k : b });
      did = { ...t, b, k, j };
      phase = 'done';
      age = 0;
      log.quotes.push({ score: j.score, update: j.update, news });
      feel((j.score - 0.5) * 0.14);
      if (j.fault) {
        log.faults[j.fault] = (log.faults[j.fault] || 0) + 1;
      }
      if (j.fault && j.score < 0.75)
        missed(
          'market',
          `${r.name}, ${st().short.toLowerCase()}${q ? `, holding ${q}` : ''}. Your bid and ask?`,
          `${num(b)} at ${num(k)}`,
          `${num(j.bid)} at ${num(j.ask)}`,
          R.explain(j, q),
        );
      sfx(t.side ? 'stamp' : 'move');
      react(
        by,
        !!t.side,
        t.side > 0 ? `Mine. I buy one at ${num(k)}.` : t.side < 0 ? `Yours. I sell you one at ${num(b)}.` : 'Nothing done.',
      );
      if (t.side) pop(t.side > 0 ? `SOLD ${num(k)}` : `BOUGHT ${num(b)}`, 300, 176, t.side > 0 ? '#ff9a6a' : '#8bd4ff');
    }
    function none() {
      if (x) {
        feel(-0.25, true);
        did = { side: 0 };
        phase = 'done';
        age = 0;
        sfx('bell');
        say(0, 'And they have rung off.');
        return x.done(i, null, null, held());
      }
      log.quotes.push({ score: 0, update: 0, news: i > 0 });
      feel(-0.15);
      did = { side: 0 };
      phase = 'done';
      age = 0;
      sfx('bell');
      react(i % 3, false, one(voice(i % 3).late));
      missed(
        'market',
        `${r.name}, ${st().short.toLowerCase()}. Your bid and ask?`,
        'no price',
        (b => `${num(b.bid)} at ${num(b.ask)}`)(R.best(st().c, held(), st().limit)),
        'The clock ran out. Average first, then a bit either side. A rough price beats none.',
      );
    }
    function reveal() {
      phase = 'end';
      age = 0;
      const pnl = x ? x.settle(fills) : R.settle(fills, r.final);
      if (x) {
        sfx('paper');
        return say(0, x.last(pnl));
      }
      log.pnl += pnl;
      sfx(pnl >= 0 ? 'combo' : 'heavy');
      react(
        1,
        pnl >= 0,
        pnl > 0 ? 'You made money. In here!' : pnl < 0 ? 'You lost money. Good prices sometimes do.' : 'Flat. Like the water.',
      );
    }
    const nudge = d => {
      const [b, k] = vals(),
        v = on ? k : b;
      if (on === 2) {
        lots = String(clamp((Number(lots) || 0) + Math.sign(d), 1, 5));
        return sfx('move', { vol: 0.6 });
      }
      const z = Number.isNaN(v) ? Math.round(on && !Number.isNaN(b) ? b + 1 : 0) : v + d;
      if (on) ask = String(z);
      else bid = String(z);
      sfx('move', { vol: 0.6 });
    };
    const me = {
      id: 'market',
      get state() {
        return { r, i, phase, bid, ask, lots, on, fills, did, held: r && held() };
      },
      get left() {
        return phase === 'quote' || phase === 'push' ? left : 0;
      },
      start: begin,
      confirm() {
        if (phase === 'push') {
          bid = String(pushed.b);
          ask = String(pushed.k);
          sfx('stamp', { vol: 0.5 });
          const j = x ? null : R.judgeQuote(st().c, pushed.b, pushed.k, { q: held(), was: st().was, limit: st().limit });
          sure(pushed.b, pushed.k, j);
          return deal(pushed.b, pushed.k, j);
        }
        if (phase === 'quote' && x && on < 2 && !Number.isNaN(vals()[on])) {
          on++;
          return sfx('select', { vol: 0.5 });
        }
        if (phase === 'quote') return send();
        if (age < 0.3) return;
        if (phase === 'done') return checkNerve(stage);
        if (phase === 'end') return went < games && !over ? begin() : end();
      },
      press(c) {
        if (phase === 'push' && (c === 'Backspace' || charOf(c) || /^(Tab|Arrow)/.test(c))) {
          phase = 'quote';
          on = 0;
          hush();
          return true;
        }
        if (phase !== 'quote') return true;
        if (/^(Tab|ArrowLeft|ArrowRight)$/.test(c)) {
          on = (on + (c === 'ArrowLeft' ? FIELDS - 1 : 1)) % FIELDS;
          sfx('move');
          return true;
        }
        if (c === 'ArrowUp' || c === 'ArrowDown') {
          nudge(c === 'ArrowUp' ? 0.5 : -0.5);
          return true;
        }
        if (on === 2) {
          const n = charOf(c);
          if (c === 'Backspace') {
            if (lots) lots = '';
            else on = 1;
          } else if (/^[1-5]$/.test(n)) {
            lots = n;
            sfx('tick', { vol: 0.5, pitch: 1.2 });
          } else {
            sfx('whiff', { vol: 0.3 });
            if (n) say(0, 'Between 1 and 5 lots, please.');
          }
          return true;
        }
        if (c === 'Backspace' && on && !ask) {
          on = 0;
          return true;
        }
        if (on) ask = typed(ask, c, false);
        else bid = typed(bid, c, false);
        return true;
      },
      update(dt) {
        age += dt;
        if (phase !== 'quote' && phase !== 'push') {
          if (phase === 'done' && age > (x ? 2.6 : 3.4) && !talk?.hold) checkNerve(stage);
          return;
        }
        const was = Math.ceil(left);
        left -= dt;
        if (left < 6 && Math.ceil(left) !== was && left > 0) sfx('tick', { vol: 0.8 });
        if (left <= 0) {
          if (phase === 'push') me.confirm();
          else none();
        }
      },
      draw(x) {
        if (!r) return;
        const last = phase === 'end',
          g = r.stages[Math.min(i, r.stages.length - 1)];
        paper(x, `${x1 ? 'MAKE ME A MARKET' : ROUNDS.market}: ${r.name}`, last ? 'ALL IS SHOWN' : `PRICE ${i + 1} OF ${r.stages.length}`);
        if (!last) clock(x, left, secs);
        const y = last ? TOP_Y + 25 : lines(x, i === 0 ? r.stages[0].say : g.say, 14, TOP_Y + 23, 232);
        if (last) lines(x, `The number is ${r.final}. Every lot settles there.`, 14, TOP_Y + 23, 232);
        // what is known about each part
        const n = r.parts.length,
          w = 34,
          Y = 158;
        g.may.forEach((p, k) => {
          const X = 14 + k * (w + 5),
            full = p.length === r.parts[k].length,
            s = last ? r.truth[k] : p.length === 1 ? p[0] : full ? '?' : `${p[0]}-${p.at(-1)}`;
          rect(x, 'rgba(10,6,20,.35)', X + 1, Y + 2, w, 24);
          rect(x, full && !last ? '#4a4478' : '#fffaf0', X, Y, w, 24);
          text(x, s, X + w / 2, Y + 17, {
            f: String(s).length > 2 ? 'cap' : 'big',
            align: 'center',
            col: full && !last ? '#c9bfff' : C.ink,
          });
        });
        text(x, g.ruled ? `RULE: ${R.RULES[r.rule].short}` : `THE NUMBER: ALL ${n} ADDED UP`, 14, 195, {
          col: g.ruled ? '#b01f36' : '#7a5a3a',
        });
        // the right side: your price and your book
        const q = held(),
          cash = fills.map(f => `${f.side > 0 ? 'SOLD' : 'BOUGHT'} ${x1 ? `${f.lots} AT ` : ''}${num(f.price)}`);
        rect(x, 'rgba(120,90,40,.2)', 252, TOP_Y + 14, 1, 86);
        if (last) {
          const pnl = x1 ? x1.settle(fills) : R.settle(fills, r.final);
          text(x, 'YOUR PROFIT', 260, 128, { col: '#7a5a3a' });
          text(x, `${pnl > 0 ? '+' : ''}${num(pnl)}`, 260, 150, { f: 'big', col: pnl >= 0 ? '#1a7a4c' : '#b01f36' });
          if (x1 && q) cash.push(`${q > 0 ? 'HELD' : 'OWED'} ${Math.abs(q)}: -${num(x1.fee * q * q)}`);
          const cashX = Math.min(324, 389 - Math.max(0, ...cash.map(s => width(s, 'cap'))));
          cash.slice(0, 6).forEach((s, k) => text(x, s, cashX, 128 + k * 12, { col: x1 && q && k === cash.length - 1 ? '#b01f36' : C.ink }));
          return void chips(x, [['ENTER', went < games && !over ? 'ANOTHER ONE' : 'NEXT', () => me.confirm()]]);
        }
        ['BID', 'ASK', 'LOTS'].slice(0, FIELDS).forEach((s, k) => {
          const X = 258 + k * (x1 ? 50 : 67),
            wide = x1 ? (k < 2 ? 48 : 31) : 63;
          text(x, x1 ? s : `${s}: ${k ? 'I SELL' : 'I BUY'}`, X, TOP_Y + 24, { col: '#7a5a3a' });
          field(x, [bid, ask, lots][k], X, TOP_Y + 28, wide, phase === 'quote' && on === k, 24);
          hot.push({
            x: X,
            y: TOP_Y + 16,
            w: wide,
            h: 38,
            act() {
              if (phase === 'quote') {
                on = k;
                sfx('move');
              }
            },
          });
        });
        if (x1) x1.side(x, g, q, fills);
        else {
          text(x, `${g.limit} WIDE AT MOST`, 258, 163, { col: '#7a5a3a' });
          text(x, q ? `YOU HOLD ${q > 0 ? '+' + q : q}` : 'YOU HOLD NOTHING', 258, 177, { col: q ? '#b01f36' : C.ink });
          text(x, cash.slice(-2).join('  ') || 'NO TRADES YET', 258, 191, { col: '#7a5a3a' });
        }
        if (phase === 'push')
          chips(x, [
            ['ENTER', 'KEEP MY PRICE', () => me.confirm()],
            ['BACKSPACE', 'CHANGE IT', () => me.press('Backspace')],
          ]);
        else if (phase === 'done') chips(x, [['ENTER', 'NEXT', () => me.confirm()]]);
        else
          chips(x, [
            ['0-9', ''],
            ['TAB', x1 ? 'NEXT BOX' : 'BID OR ASK', () => me.press('Tab')],
            ['UP DOWN', on === 2 ? 'ONE LOT' : 'HALF A POINT'],
            ['ENTER', on === FIELDS - 1 ? 'SHOW PRICE' : 'NEXT', () => me.confirm()],
          ]);
      },
    };
    return me;
  }

  // ---------- 3. TALK ME THROUGH IT
  // x: a full day's version. One problem, one thing to say at each step, a fifth question after the twist, and only a nod for an answer.
  function talkRound(n, end, x) {
    const set = x ? [x.p] : R.talkSet(memory().level, newSeed(), n, memory().talks);
    keep({ talks: [...set.map(p => p.id), ...memory().talks].slice(0, 9) });
    let i = -1,
      step,
      p,
      mark,
      a,
      cur,
      gone,
      left,
      phase,
      age = 0,
      res,
      lead = 0;
    const secs = x ? 45 : 62 - 4 * memory().level,
      x1 = x,
      said = () => (step === 4 ? 2 : step), // which list of things to say
      picking = () => step < 2 || step === 4;
    const next = () => {
      if (++i >= set.length || over) return end();
      p = set[i];
      step = x?.from || 0;
      lead = i % 3;
      mark = { first: 0, bound: 0, number: 0, twist: 0 };
      log.talk.push(mark);
      sfx('paper');
      open();
    };
    function open() {
      age = 0;
      res = null;
      a = null;
      cur = -1; // nothing chosen yet, so mashing Enter through the talk cannot answer

      gone = new Set();
      if (picking()) {
        phase = 'pick';
        left = x?.left ? Math.min(secs, x.left) : secs;
        if (x) x.left = 0;
        say(step ? (lead + 1) % 3 : lead, p.steps[said()].ask);
        return;
      }
      phase = 'number';
      const q = step === 2 ? p.number : p.twist,
        k = step === 2 ? lead : (lead + 2) % 3;
      if (step === 3) sfx('bell', { vol: 0.5 });
      say(k, step === 2 ? 'Go on then. A number.' : "Let's change it a bit.");
      a = answer(q, x ? 80 : 88 - 5 * memory().level, k, r => judged(q, r, k));
      if (x?.left) a.left = Math.min(a.left, x.left);
      if (x) x.left = 0;
    }
    function choose(k) {
      if (phase !== 'pick' || gone.has(k) || k >= p.steps[said()].picks.length) return;
      if (x) {
        cur = k;
        phase = 'picked';
        age = 0;
        sfx('jab', { vol: 0.5 });
        return x.done(step, p.steps[said()].picks[k]);
      }
      const [, line, ok] = p.steps[step].picks[k],
        who1 = step ? (lead + 1) % 3 : lead,
        part = step ? 'bound' : 'first';
      cur = k;
      if (ok) {
        if (!gone.size) mark[part] = 1;
        else mark[part] = gone.size === 1 ? 0.4 : 0.1;
        feel(gone.size ? 0.02 : 0.06);
        sfx('hook', { vol: 0.6 });
        phase = 'picked';
        age = 0;
        return react(who1, true, line);
      }
      if (!gone.size && !step) {
        log.topics.push(p.skill);
        missed(
          p.skill,
          R.FILM[p.id](p.p)[0],
          p.steps[0].picks[k][0],
          spoken(p.number),
          p.number.why,
          `Your first step. Start here: ${p.steps[0].picks.find(z => z[2])[0]}`,
        );
      }
      gone.add(k);
      feel(-0.07);
      sfx('whiff', { vol: 0.6 });
      react(who1, false, line);
    }
    function late() {
      feel(-0.12, true);
      sfx('bell');
      if (x) {
        phase = 'picked';
        age = 0;
        return x.done(step, null);
      }
      const k = p.steps[step].picks.findIndex(z => z[2]);
      cur = k;
      phase = 'picked';
      age = 0;
      react(step ? (lead + 1) % 3 : lead, false, "Time. Let's take the marked one.");
    }
    function judged(q, r, k) {
      res = r;
      phase = 'said';
      age = 0;
      if (x) {
        sfx(r.late ? 'bell' : 'jab', { vol: 0.5 });
        return x.done(step, r);
      }
      mark[step === 2 ? 'number' : 'twist'] = r.right ? 1 : 0;
      if (!r.first) feel(r.right ? 0.1 : -0.1);
      sfx(r.right ? 'heavy' : 'whiff');
      react(k, r.right, r.right ? (r.first ? voice(k).held : one(voice(k).yes)) : r.late ? one(voice(k).late) : one(voice(k).no));
      if (r.right) return;
      log.topics.push(p.skill);
      missed(p.skill, R.FILM[p.id](p.p)[step - 2], r.s || 'no answer', spoken(q), q.why);
    }
    const on = () => {
        step++;
        if (step > (x ? 4 : 3)) next();
        else open();
      },
      grid = k => [12 + (k % 2) * 191, TOP_Y + 55 + Math.floor(k / 2) * 23];
    const me = {
      id: 'talk',
      get state() {
        return { p, step, phase, a, cur, gone, mark, i };
      },
      get left() {
        return phase === 'pick' ? left : phase === 'number' ? a?.left : 0;
      },
      start: next,
      choose,
      confirm() {
        if (phase === 'pick') return cur < 0 ? sfx('whiff', { vol: 0.3 }) : choose(cur);
        if (phase === 'number') return a.confirm();
        if (age > 0.3) checkNerve(on);
      },
      press(c, rep) {
        if (phase === 'number') return a.press(c);
        if (phase !== 'pick') return true;
        const m = p.steps[said()].picks.length,
          d = /^(?:Digit|Numpad)([1-4])$/.exec(c),
          mv = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -2, KeyW: -2, ArrowDown: 2, KeyS: 2 }[c];
        if (d && !rep) choose(d[1] - 1);
        if (mv) {
          const z = cur < 0 ? 0 : cur + mv;
          if (z >= 0 && z < m) {
            cur = z;
            sfx('move');
          }
        }
        return !!(d || mv);
      },
      update(dt) {
        age += dt;
        if (phase === 'number') return a.update(dt);
        if (phase === 'pick') {
          const was = Math.ceil(left);
          left -= dt;
          if (left < 6 && Math.ceil(left) !== was && left > 0) sfx('tick', { vol: 0.8 });
          if (left <= 0) late();
          return;
        }
        if (age > (x ? 1.6 : phase === 'picked' ? 3.2 : res?.right ? 2.6 : 4) && !talk?.hold) checkNerve(on);
      },
      draw(x) {
        if (!p) return;
        paper(
          x,
          `${ROUNDS.talk}: ${p.title}`,
          `${x1 ? `${step + 1} OF 5` : `${i + 1} OF ${set.length}`}: ${['FIRST STEP', 'SANITY CHECK', 'THE NUMBER', 'THE TWIST', 'ONE MORE'][step]}`,
        );
        if (phase === 'pick') clock(x, left, secs);
        else if (phase === 'number') clock(x, a.left, a.secs);
        lines(x, p.q, 13, TOP_Y + 22, 374);
        if (phase === 'pick' || phase === 'picked')
          p.steps[said()].picks.forEach(([s, , ok], k) => {
            const [X, Y] = grid(k),
              sel = k === cur && phase === 'pick',
              out = gone.has(k),
              won = phase === 'picked' && (x1 ? k === cur : ok);
            rect(x, sel ? '#d8324a' : won ? (x1 ? '#7a5a3a' : '#1f8a56') : '#8c7a58', X, Y, 187, 22);
            rect(x, won ? (x1 ? '#ffe9b0' : '#c8f0d0') : out ? '#cfc0a0' : sel ? '#fff6dc' : '#fffaf0', X + 1.5, Y + 1.5, 184, 19);
            rect(x, out ? '#8c7a58' : C.ink, X + 1.5, Y + 1.5, 11, 19);
            text(x, String(k + 1), X + 4, Y + 15, { col: '#ffcf4a' });
            const rows = wrap(s, 168, 'cap').slice(0, 2);
            rows.forEach((l, z) => text(x, l, X + 16, Y + (rows.length > 1 ? 9.5 + z * 9 : 14.5), { col: out ? '#7a6a50' : C.ink }));
            if (out) rect(x, '#8a2a3a', X + 15, Y + 11, 166, 1);
            hot.push({ x: X, y: Y, w: 187, h: 22, act: () => choose(k) });
          });
        else {
          const q = step === 2 ? p.number : p.twist;
          lines(x, q.ask, 13, TOP_Y + 66, 230, '#8a2030');
          field(x, a.s, 252, TOP_Y + 58, 134, phase === 'number' && a.phase === 'type', 25);
          if (res)
            text(x, x1 ? (res.late ? 'TIME' : 'NOTED') : res.right ? 'CORRECT' : `IT'S ${spoken(q)}`, 252, TOP_Y + 97, { col: x1 ? '#7a5a3a' : res.right ? '#1a7a4c' : '#b01f36', f: 'big' });
          else text(x, q.prob ? 'A CHANCE' : 'TWO PLACES IS PLENTY', 252, TOP_Y + 95, { col: '#7a5a3a' });
        }
        if (phase === 'pick')
          chips(x, [
            [`1-${p.steps[said()].picks.length}`, 'SAY IT'],
            ['ARROWS', 'CHOOSE'],
            ['ENTER', 'SAY THIS ONE', () => me.confirm()],
          ]);
        else if (phase === 'number') a.chips(x);
        else chips(x, [['ENTER', 'GO ON', () => me.confirm()]]);
      },
    };
    return me;
  }

  // ---------- the interview: a list of rounds, then the letter
  let act = null,
    plan = [],
    kind = 'full',
    letter = null,
    quick = 0;
  const MAKE = { sums: (n, e) => sums(n, e), market: (n, e) => market(n, e), talk: (n, e) => talkRound(n, e) },
    SIZE = { full: { sums: 8, market: 1, talk: 2 }, quick: { sums: 14, market: 2, talk: 3 } };
  /** What each round is, said once before it starts. first: the longer version, the first time you ever play it. */
  function intro(id) {
    const mem = memory(),
      first = !mem.seen?.[id];
    if (id === 'sums')
      return [
        [0, voice(0).hi],
        ...(first
          ? [
              [1, 'Fractions are fine: 5/6. A chance can be a percent: 25.'],
              [2, 'I may ask if you are sure. I ask that when you are right, too.'],
            ]
          : []),
      ];
    if (id === 'market')
      return [
        [1, "Now. 'Make me a market.'"],
        ...(first
          ? [
              [1, "There's a hidden number. BID is what you pay for it, ASK is what you sell it at."],
              [2, 'After each price, one of us may trade one lot. Two times in three it is just somebody bored.'],
              [0, 'One time in three they have peeked at a hidden part. So leave yourself some room.'],
              [1, "Whatever you hold at the end settles at the real number. We'll change things."],
            ]
          : [[2, 'Two in three of us are bored. One in three has peeked.']]),
      ];
    return [
      [2, kind === 'full' ? 'Last bit. Talk me through a problem.' : 'Sit. Talk me through a few problems.'],
      ...(first
        ? [
            [2, "I'm not after speed. I want to hear the first step, then a sanity check."],
            [0, 'Then the number. Then I change it.'],
          ]
        : []),
    ];
  }
  function begin(which, only) {
    kind = which;
    plan = which === 'full' ? [...ORDER] : [only];
    const mem = memory(),
      keys = R.panel(newSeed(), mem.last);
    keep({ last: keys });
    seat(keys);
    hush();
    nerve = shownNerve = 0.8;
    over = false;
    log = { sums: [], quotes: [], talk: [], holds: [], low: 0.8, breaks: 0, told: 0, pnl: 0, faults: {}, topics: [], wrong: [] };
    sfx('door');
    if (!mem.met) keep({ met: 1 });
    nextRound();
  }
  function nextRound() {
    const id = plan.shift();
    if (!id || over) return finish();
    act = {
      id: 'intro',
      draw(x) {
        ticket(x, 90, 128, 220, 46, { head: kind === 'full' ? `ROUND ${ORDER.indexOf(id) + 1} OF 3` : 'QUICK CHAT', headCol: '#a8263a' });
        text(x, ROUNDS[id], 200, 160, { f: 'big', align: 'center', col: C.ink });
      },
      update() {},
      confirm() {},
      press: () => false,
    };
    script(intro(id), () => {
      keep({ seen: { ...memory().seen, [id]: 1 } }); // only once it has been heard to the end: walk out early and it is told again
      act = MAKE[id](SIZE[kind][id], () => {
        hush();
        nextRound();
      });
      act.start();
    });
  }
  const most = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0];
  function finish() {
    if (letter && act === letter) return;
    hush();
    const m = R.marks(log),
      d = R.decide(m),
      mem = memory(),
      up = kind === 'full' ? R.nextLevel(mem.level, d.verdict) : mem.level,
      topics = {};
    log.topics.forEach(t => {
      topics[t] = (topics[t] || 0) + 1;
    });
    if (over && d.verdict === 'offer') {
      d.verdict = 'maybe';
      d.grade = 'B';
    }
    const tips = R.practise(m, { fault: most(log.faults), topic: most(topics) }),
      xp = Math.round((kind === 'full' ? 10 + 1.4 * d.score : 5 + 0.65 * d.score) / 5) * 5;
    const frac = v => clamp(v / 100),
      skill = {},
      qs = log.quotes,
      tk = log.talk;
    if (log.sums.length) skill.mental = log.sums.filter(s => s.right).length / log.sums.length;
    if (qs.length) skill.market = qs.reduce((t, q) => t + q.score, 0) / qs.length;
    if (tk.length) skill.prob = tk.reduce((t, z) => t + (z.first + z.bound + z.number + z.twist) / 4, 0) / tk.length;
    for (const k in skill) skill[k] = frac(skill[k] * 100);
    keep({
      level: up,
      plays: mem.plays + 1,
      offers: mem.offers + (kind === 'full' && d.verdict === 'offer' ? 1 : 0),
      ...(kind === 'full' ? { best: Math.max(mem.best || 0, d.score) } : {}),
    });
    ctx.record({
      xp,
      skill,
      won: d.verdict === 'offer',
      ...(kind === 'full'
        ? {
            best: { office: d.grade },
            say:
              d.verdict === 'offer'
                ? up > mem.level
                  ? `Offer! The next panel is harder: level ${up}.`
                  : 'Offer! You have beaten the hardest panel.'
                : null,
          }
        : {}),
    });
    letter = letterScreen(m, d, tips, xp);
    act = letter;
    sfx(d.verdict === 'offer' ? 'levelup' : 'paper');
    if (d.verdict === 'offer') sfx('crowdUp', { vol: 0.5 });
    team.forEach(p => {
      p.pose(d.verdict === 'offer' ? 'cheer' : 'sit', 8);
      p.face(d.verdict === 'offer' ? 'grin' : 'idle');
    });
    you.pose(d.verdict === 'offer' ? 'cheer' : 'sit', 8);
  }
  function letterScreen(m, d, tips, xp) {
    let page = 0,
      age = 0;
    const PER = 3,
      wrong = log.wrong,
      pages = 1 + Math.ceil(wrong.length / PER),
      [stampText, col, bodies] = VERDICT[d.verdict],
      body = over ? 'You went white in there, so we stopped early. It happens to everyone once.' : one(bodies),
      sign = who(team[1].key).name;
    const turn = n => {
      const z = clamp(page + n, 0, pages - 1);
      if (z !== page) {
        page = z;
        sfx('paper');
      }
    };
    return {
      id: 'letter',
      get state() {
        return { m, d, tips, page, pages, wrong };
      },
      confirm() {
        if (age < 0.5) return;
        if (page < pages - 1) return turn(1);
        sfx('confirm');
        toMenu();
      },
      press(c) {
        const s = { ArrowRight: 1, ArrowDown: 1, KeyD: 1, KeyS: 1, ArrowLeft: -1, ArrowUp: -1, KeyA: -1, KeyW: -1 }[c];
        if (s) turn(s);
        return !!s;
      },
      back() {
        if (age > 0.5) {
          sfx('back');
          toMenu();
        }
        return true;
      },
      update(dt) {
        age += dt;
      },
      draw(x) {
        rect(x, 'rgba(10,8,24,.55)', 0, 0, 400, 225);
        const Y = Math.round(lerp(230, 6, 1 - Math.exp(-9 * age)));
        ticket(x, 22, Y, 356, 194, {
          head: page ? `WHAT WENT WRONG  ${page} OF ${pages - 1}` : 'RE: YOUR INTERVIEW, 2:07 AM',
          headCol: '#3a3f6a',
        });
        if (page)
          wrong.slice((page - 1) * PER, page * PER).forEach((w, k) => {
            const y = Y + 25 + k * 59;
            const q = wrap(w.q, 340).slice(0, 2);
            q.forEach((l, z) => text(x, l, 30, y + z * 11, { f: 'txt', col: C.ink }));
            const b = y + q.length * 11;
            const n = text(x, `YOU: ${w.yours}`, 30, b + 1, { col: '#b01f36' });
            text(x, `RIGHT: ${w.right}`, 42 + n, b + 1, { col: '#1a7a4c' });
            wrap(w.why, 340, 'cap')
              .slice(0, 2)
              .forEach((l, z) => text(x, l, 30, b + 12 + z * 10, { col: '#6a4a2a' }));
          });
        else {
          const b = lines(x, `Dear Tick,\n${body}`, 32, Y + 26, 196);
          text(x, `${sign}, FOR THE PANEL`, 32, Math.max(b + 2, Y + 64), { col: '#7a5a3a' });
          const k = clamp((age - 0.5) / 0.2),
            w = width(stampText, 'big') + 18;
          if (k > 0) {
            rect(x, col, 368 - w, Y + 20, w, 27);
            rect(x, C.paper, 370 - w, Y + 22, w - 4, 23);
            text(x, stampText, 377 - w, Y + 39, { f: 'big', col });
            text(x, `${d.score} OUT OF 100   GRADE ${d.grade}`, 368, Y + 60, { align: 'right', col: C.ink });
            text(x, `+${xp} XP`, 368, Y + 72, { align: 'right', col: '#a8641a' });
          }
          Object.entries(R.MARKS).forEach(([id, name], n) => {
            const v = m[id],
              y = Y + 80 + n * 14;
            text(x, name, 32, y + 8, { col: C.ink });
            if (v === null) return void text(x, 'NOT ASKED', 104, y + 8, { col: '#8c7a58' });
            rect(x, '#cdb98c', 104, y + 1, 150, 7);
            rect(x, v >= 70 ? '#1f9a62' : v >= 45 ? '#e8921a' : '#d8324a', 104, y + 1, ((150 * v) / 100) * clamp((age - 0.4) * 1.6), 7);
            text(x, String(v), 262, y + 8, { col: C.ink });
          });
          text(x, 'PRACTISE NEXT', 32, Y + 160, { col: '#b01f36' });
          tips.forEach(([what, where], n) => {
            text(x, what, 32, Y + 173 + n * 13, { f: 'txt', col: C.ink });
            text(x, where, 368, Y + 173 + n * 13, { align: 'right', col: '#23407a' });
          });
        }
        chips(x, [
          ...(pages > 1 ? [['LEFT RIGHT', page ? 'TURN' : `${wrong.length} TO LOOK AT`, () => turn(page < pages - 1 ? 1 : -page)]] : []),
          ['ENTER', page < pages - 1 ? 'NEXT PAGE' : 'DONE', () => letter.confirm()],
        ]);
      },
    };
  }

  // ---------- the menu
  let menuAt = Math.max(0, MENU.findIndex(m => m.id === args.at));
  const menu = {
    id: 'menu',
    update() {},
    confirm() {
      sfx('confirm');
      if (menuAt === 2) return setAct(day.board());
      begin(MENU[menuAt].id, ORDER[quick]);
    },
    back() {
      sfx('back');
      ctx.exit();
      return true;
    },
    press(c) {
      const d = { ArrowLeft: 2, KeyA: 2, ArrowRight: 1, KeyD: 1 }[c];
      if (d) {
        menuAt = (menuAt + d) % 3;
        sfx('move');
        return true;
      }
      if (/^(Arrow(Up|Down)|Key[WS])$/.test(c)) {
        if (menuAt === 1) quick = (quick + (/Up|W/.test(c) ? 2 : 1)) % 3; // which of the three chats
        sfx('move');
        return true;
      }
      const n = /^(?:Digit|Numpad)([123])$/.exec(c);
      if (n) {
        menuAt = n[1] - 1;
        menu.confirm();
      }
      return !!n;
    },
    draw(x) {
      const mem = memory();
      text(x, 'THE OFFICE', 8, 24, { f: 'big', col: GOLD, out: '#141030' });
      MENU.forEach((m, i) => {
        const sel = i === menuAt,
          X = 5 + i * 131.5,
          Y = sel ? 128 : 132,
          h = 68;
        if (sel) rect(x, '#ffcf4a', X - 2, Y - 2, 131, h + 4);
        ticket(x, X, Y, 127, h, { head: `${i + 1}  ${m.name}`, headCol: sel ? '#a8263a' : i === 2 ? '#23624a' : '#3a3f6a' });
        wrap(m.line, 117)
          .slice(0, 3)
          .forEach((l, k) => text(x, l, X + 6, Y + 23 + k * 11, { f: 'txt', col: C.ink }));
        if (i === 1) {
          tape(x, ROUNDS[ORDER[quick]], X + 63.5, Y + 51, { align: 'center', col: '#ffcf4a', h: 12 });
        } else if (i === 2) text(x, day.status(), X + 6, Y + 62, { col: '#1a6a4a' });
        else {
          text(x, `LEVEL ${mem.level} OF ${R.TOP}`, X + 6, Y + 62, { col: '#8a5a2a' });
          text(x, mem.best ? `BEST ${mem.best}` : 'NEW', X + 121, Y + 62, { align: 'right', col: '#8a5a2a' });
        }
        hot.push({
          x: X,
          y: Y,
          w: 127,
          h,
          act: (a, b) => {
            if (menuAt !== i) {
              menuAt = i;
              return sfx('move');
            }
            if (i === 1 && b > Y + 48) return menu.press('ArrowDown');
            menu.confirm();
          },
        });
      });
      if (mem.offers) tape(x, `OFFERS: ${mem.offers}`, 392, 8, { align: 'right', col: '#8bff9a' });
      chips(x, [
        ['LEFT RIGHT', 'CARD'],
        ...(menuAt === 1 ? [['UP DOWN', 'WHICH CHAT']] : []),
        ['ENTER', menuAt === 2 ? 'SEE THE FIRMS' : 'SIT DOWN', () => menu.confirm()],
        ['Q', 'LEAVE', () => menu.back()],
      ]);
    },
  };
  const setAct = a => {
    act = a;
    return a;
  };
  function toMenu() {
    act = menu;
    letter = null;
    hush();
    team.forEach(p => p.pose('sit', 8));
    you.pose('sit', 8);
  }

  const from = new THREE.Vector3(...WIDE.from),
    to = new THREE.Vector3(...WIDE.to),
    wantFrom = new THREE.Vector3(),
    wantTo = new THREE.Vector3();
  function frame(dt) {
    const v = act.view || (act === menu || act === letter ? WIDE : day.on ? DAY : CLOSE),
      k = v.cut ? 1 : dt ? 1 - Math.exp(-4 * dt) : 0;
    from.lerp(wantFrom.set(...v.from), k);
    to.lerp(wantTo.set(...v.to), k);
    camera.fov = lerp(camera.fov, v.fov, k);
    camera.updateProjectionMatrix();
    camera.position.copy(from);
    camera.position.x += Math.sin(time * 61) * shake * 0.08 + Math.sin(time * 0.4) * 0.04;
    camera.position.y += Math.cos(time * 53) * shake * 0.06;
    camera.lookAt(to);
    camera.updateMatrixWorld();
  }
  const scr = {
    scene,
    camera,
    bg: '#0a0c1c',
    grade: { exposure: 1.25, vignette: 0.36, flash: 0 },
    hot,
    get act() {
      return act;
    },
    get log() {
      return log;
    },
    get team() {
      return team.map(p => p.key);
    },
    get day() {
      return day;
    },
    get keys() {
      return day.on ? ['LEAVE NOW, AND THIS CHAIR WAITS FOR YOU UNTIL 5 IN THE MORNING.', 'IT NEVER COUNTS AS A REJECTION. TOMORROW YOU START A FRESH DAY.'] : undefined;
    },
    leave() {
      day.leave();
    },
    get nerve() {
      return nerve;
    },
    get talk() {
      return talk;
    },
    begin,
    confirm() {
      if (!speech()) act.confirm();
    },
    press(c, rep) {
      return talk?.hold ? c !== 'KeyF' : !!act.press(c, rep);
    },
    back() {
      return act.back?.() ?? false;
    },
    update(dt, t, beat) {
      time += dt;
      shake *= Math.exp(-6 * dt);
      flash *= Math.exp(-7 * dt);
      shownNerve = lerp(shownNerve, nerve, 1 - Math.exp(-6 * dt));
      scr.grade.flash = flash;
      lit = lerp(lit, act === menu ? 0.12 : 1, 1 - Math.exp(-3 * dt));
      key1.children[0].intensity = (0.35 + 1.15 * lit) * (day.on ? day.sun : 1);
      faces.forEach(f => (f.children[0].intensity = 30 * lit));
      shoal.forEach(f => {
        const k = f.userData.k,
          a = t * (0.35 + k * 0.08) + k * 2;
        f.position.set(3.75 + Math.sin(a) * 0.8, 1.35 + k * 0.14 + Math.sin(t + k) * 0.05, -2.42);
        f.rotation.y = Math.cos(a) > 0 ? Math.PI : 0;
      });
      scr.grade.vignette = lerp(0.62, 0.34, act === menu || act === letter || act.bare ? 1 : shownNerve);
      day.update(dt, t, beat);
      if (talk) {
        const a = talk.n;
        talk.n = Math.min(talk.line.length, a + dt * LETTERS);
        if (talk.n > a) ctx.audio.speak?.(talk.p.key, talk.line, a, talk.n, { vol: 0.8, pan: talk.p.root.position.x * 0.25 });
        else {
          talk.p.talking = false;
          talk.age += dt;
          if (!talk.hold && talk.age > 2.6) hush();
        }
      }
      if (dt && !talk?.hold) act.update(dt);
      for (const p of team) p.update(dt, t, beat.phase);
      you.update(dt, t, beat.phase);
      frame(dt);
      for (const p of pops) p.t += dt;
      while (pops[0]?.t > 1.1) pops.shift();
    },
    draw(x) {
      hot.length = 0;
      const inside = act !== menu && act !== letter && !act.bare;
      if (inside) {
        plates(x);
        nerveBar(x);
        day.wall(x);
      }
      act.draw(x);
      drawTalk(x);
      if (talk?.hold) {
        hot.reverse();
        chips(x, [['ENTER', 'GO ON', speech]]);
      }
      for (const p of pops)
        text(x, p.s, p.x, p.y - 20 * (1 - Math.exp(-4 * p.t)), { f: 'big', scale: p.scale, col: p.col, align: 'center', out: '#120c1c' });
    },
  };
  // what day.js may use: the panel, the bar, the typing and the three rounds. Nothing in there is written twice.
  day = createDay({
    ctx, scene, camera, hot, you, stool, key1, wet,
    grade: scr.grade,
    rounds: { sums, market, talk: talkRound },
    say, script, hush, answer, chips, paper, lines, field, clock, seat, setAct, toMenu, newSeed, pop,
    checkNerve,
    feel: d => feel(d, true),
    keep, memory,
    get team() { return team; },
    get act() { return act; },
    get talk() { return talk; },
    get nerve() { return nerve; },
    fresh(v = 0.8) { // a new day, or one you came back to: a clean slate for the bar
      nerve = shownNerve = v;
      over = false;
      log = { sums: [], quotes: [], talk: [], holds: [], low: 0.8, breaks: 0, told: 0, pnl: 0, faults: {}, topics: [], wrong: [] };
    },
  }, args.day);
  if (!args.day) seat(R.panel(newSeed(), []));
  act = menu;
  if (args.day) day.begin();
  if (args.start) begin(args.start === 'full' ? 'full' : 'quick', args.start);
  return scr;
}
