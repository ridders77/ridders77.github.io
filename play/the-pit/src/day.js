// THE FULL DAY: a whole interview day at another firm, played in the Office's chair. Six invented firms, two at each step, five rounds each, one go a night.
// The questions, the marks and the letter are in day-rules.js. The panel, the composure bar, typing and three of the rounds are the Office's
// own (office.js hands them over as K). This file is the firms' rooms, the corridor, the light outside, rounds four and five, and the letter.
import { THREE, mat, box, plane, cyl, ball, limb, torus, group, at, OL, bake, tex, fitted, lerp, clamp, free } from './kit.js';
import * as P from './props.js';
import { person, torso } from './rig.js';
import { text, ticket, tape, dark, rect, wrap, width, C } from './hud.js';
import { nightOf } from './goals.js';
import { TRAY, HINT, FLAWS, CLEAN, probe } from './detective-rules.js';
import * as R from './day-rules.js';

const num = R.num, GREEN = '#1a7a4c', RED = '#b01f36', SOFT = '#7a5a3a', BLUE = '#23407a', INK = C.ink;
const CLOSE = { from: [0, 2.15, 6.6], to: [0, 1.13, 0], fov: 30 }, HIGH = { from: [0, 2.05, 6.3], to: [0, 0.98, 0], fov: 32 }, ROOMY = { from: [-0.9, 2.7, 9.8], to: [-0.6, 1.05, 0], fov: 33 }, BOARD = { from: [-0.9, 2.7, 9.8], to: [-0.6, 0.62, 0], fov: 33 }, HALLWAY = { from: [-1.15, 1.75, 6.2], to: [0.25, 1.45, -1], fov: 40, cut: true };

// ---------- the people. Five for each firm, one for each round. face: how much they let you see (open, poker, kind, slow)
const shirt = (c, tie, edge = '#fffaf0') => () => torso(x => { x.fillStyle = c; x.fillRect(0, 0, 64, 32); x.fillStyle = edge; x.fillRect(27, 0, 10, 5); x.fillRect(29, 5, 6, 3); if (tie) { x.fillStyle = tie; x.fillRect(31, 3, 2, 17); } x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(31, 20, 2, 12); });
const someone = (label, voice, face, look, hi, mm) => ({ label, voice, face, look, hi, mm });
const PEOPLE = {
  zip: [
    someone('ODETTE', 'nano', 'open', { skin: '#8a5636', hair: '#17121a', style: 'short', eyes: 'fierce', lashes: 1, mouth: 'flat', top: '#c8e020', tie: '#1c2a10', x: ['headset'], legs: '#23302a' }, 'Odette. Hello. Sit. Go. Ten sums.', ['Next.', 'Yep. Next.', 'Noted. Next.']),
    someone('FENWICK', 'lenny', 'kind', { skin: '#d9a984', hair: '#c4582a', style: 'slick', eyes: 'happy', mouth: 'smile', freckles: 1, top: '#2f7a5a', tie: '#ffcf4a', x: ['tie'], legs: '#23302a' }, "Fenwick. I smile at everybody, so don't read me.", ['Lovely.', 'Super. Go on.', 'Great stuff.']),
    someone('MARGOT', 'cass', 'poker', { skin: '#d3a075', hair: '#a4a8ba', style: 'bun', eyes: 'dot', mouth: 'flat', top: '#23302a', tie: '#c8e020', x: ['glasses'], frame: '#c8e020', legs: '#1c1a26' }, 'Margot. I run the book. Make me a market.', ['Done.', 'Mm.', 'Written down.']),
    someone('PIP', 'tick', 'open', { skin: '#c98a62', hair: '#4a3020', style: 'mohawk', eyes: 'wide', mouth: 'smile', top: '#ff7a3a', tie: '#fffaf0', x: ['lanyard'], legs: '#2c3350' }, 'Pip! I started in June. I spin the wheel.', ['Ooh.', 'OK!', 'Writing it down.']),
    someone('BRAM', 'jack', 'open', { skin: '#a9704a', hair: '#1c1210', style: 'short', beard: '#1c1210', eyes: 'sleepy', mouth: 'smug', top: '#4a5a2a', tie: '#c8e020', x: ['tie'], legs: '#23302a', w: 1.1 }, "Bram. I own a third of this. Let's just talk.", ['Right.', 'I see.', 'Go on.']),
  ],
  pon: [
    someone('MR. TWILL', 'max', 'open', { skin: '#d9a984', hair: '#7a6a5a', style: 'short', eyes: 'tired', mouth: 'flat', wrinkles: 1, tache: '#7a6a5a', top: '#6a3a2a', tie: '#ffb45a', x: ['tie', 'glasses'], frame: '#ffcf4a', legs: '#3a2a22' }, 'Twill. Sums first, so that we can enjoy the rest.', ['Thank you.', 'I have that.', 'Very well.']),
    someone('DR. HUSH', 'vega', 'slow', { skin: '#8a5636', hair: '#a4a8ba', style: 'bun', eyes: 'dot', mouth: 'flat', wrinkles: 1, lips: '#8a324e', top: '#3a5a4a', tie: '#ffe6b8', x: ['glasses', 'skirt'], frame: '#ffcf4a', legs: '#2a3a32' }, "Dr. Hush. I'll be quiet for a while after you speak. It is not a trick.", ['...', 'Hmm.', 'I shall think about that.']),
    someone('ANSELM', 'river', 'poker', { skin: '#d4b098', hair: '#2a1a14', style: 'slick', eyes: 'smug', mouth: 'flat', top: '#2a2440', tie: '#ffb45a', x: ['tie'], legs: '#1c1a26' }, "Anselm. I'm your client today. And your client's client.", ['As you wish.', 'So be it.', 'Interesting.']),
    someone('WREN', 'polly', 'open', { skin: '#e0ac86', hair: '#8a4a8a', style: 'pigtails', eyes: 'wide', mouth: 'smile', top: '#c05a3a', tie: '#ffe6b8', x: ['glasses'], legs: '#3a2a22' }, 'Wren. I drew yours out of a hat. A real hat!', ['Oh, good.', 'Mm-hm!', 'Down it goes.']),
    someone('LADY P.', 'cass', 'slow', { skin: '#d8a680', hair: '#b9b2c6', style: 'long', eyes: 'tired', mouth: 'smug', wrinkles: 1, lashes: 1, top: '#5a2a5a', tie: '#ffcf4a', x: ['chain', 'skirt'], legs: '#2a1a2a' }, 'I am the P. The biscuits are mine as well. Talk to me.', ['Is that so.', 'I see.', 'Go on, dear.']),
  ],
  bro: [
    someone('CAPT. ROWE', 'jack', 'poker', { skin: '#d2986e', hair: '#a4a8ba', style: 'short', beard: '#a4a8ba', eyes: 'dot', mouth: 'flat', wrinkles: 1, top: '#1c2c5a', tie: '#e2374f', x: ['tie'], legs: '#151a38', w: 1.05 }, 'Rowe. If your sums are wrong, the boat sinks. Begin.', ['Aye.', 'Logged.', 'Next.']),
    someone('IVY', 'lemma', 'open', { skin: '#6b4230', hair: '#17121a', style: 'puffs', eyes: 'dot', lashes: 1, mouth: 'smile', top: '#7ab8ff', tie: '#1c2c5a', x: ['lanyard'], legs: '#23304e' }, 'Ivy. I ask one thing five ways. It is how I find leaks.', ['OK.', 'Got it.', 'And now.']),
    someone('DORIAN', 'river', 'poker', { skin: '#d8a680', hair: '#1a1620', style: 'slick', eyes: 'smug', mouth: 'flat', stubble: '#b88a68', top: '#3a1a2a', tie: '#7ab8ff', x: ['tie', 'headset'], legs: '#1c1a26' }, 'Dorian. This round is most of your mark here. No pressure. Some pressure.', ['Booked.', 'OK.', 'It is done.']),
    someone('NELL', 'moe', 'kind', { skin: '#d9a984', hair: '#e8a92a', style: 'bun', eyes: 'happy', mouth: 'smile', freckles: 1, top: '#e2374f', tie: '#fffaf0', x: ['lanyard'], legs: '#23304e' }, 'Nell. I am nice to everyone. It means nothing.', ['Brilliant!', 'Love it.', 'Yes!']),
    someone('MR. BROLLY', 'biglot', 'slow', { skin: '#a9704a', hair: '#8b93a8', style: 'short', eyes: 'sleepy', mouth: 'flat', wrinkles: 1, tache: '#8b93a8', tacheBig: 1.3, top: '#23304e', tie: '#ffcf4a', x: ['tie', 'chain'], legs: '#151a38', w: 1.25, belly: 1 }, 'I have been wet once, in 1987. Sit. Tell me things.', ['Hmph.', 'Mm.', 'Go on.']),
  ],
  tup: [
    someone('NORA T.', 'vega', 'kind', { skin: '#d9a984', hair: '#b9b2c6', style: 'bun', eyes: 'happy', mouth: 'smile', wrinkles: 1, top: '#8a5a2a', tie: '#ffcf4a', x: ['glasses', 'skirt'], frame: '#ffcf4a', legs: '#3a2a1a' }, "Nora Tuppenny. The daughter. Take your time, dear, but count it twice.", ['Lovely.', 'In the book.', 'And the next.']),
    someone('OSWIN', 'max', 'slow', { skin: '#6b4230', hair: '#17121a', style: 'short', beard: '#17121a', eyes: 'dot', mouth: 'flat', top: '#2a2440', tie: '#ffcf4a', x: ['tie', 'glasses'], frame: '#d8dce4', legs: '#1c1a26' }, "Oswin. I check things. I'll check this too.", ['Let me see.', 'Hm.', 'Checking.']),
    someone('BERYL', 'polly', 'poker', { skin: '#e0ac86', hair: '#c4582a', style: 'long', eyes: 'smug', mouth: 'flat', lashes: 1, top: '#5a3a10', tie: '#fffaf0', x: ['chain'], legs: '#3a2a1a' }, 'Beryl. I buy and sell the jars. Make me a market.', ['Weighed.', 'Mm.', 'That will do.']),
    someone('TOBIAS', 'tick', 'open', { skin: '#a9704a', hair: '#2a1a14', style: 'puffs', eyes: 'wide', mouth: 'smile', top: '#c98a3a', tie: '#2a2440', x: ['lanyard'], legs: '#2a2440' }, 'Tobias! I toss the coin. It lands on its edge sometimes. Not today.', ['Oh!', 'Right-o.', 'Plink.']),
    someone('MRS. T.', 'cass', 'open', { skin: '#d8a680', hair: '#a4a8ba', style: 'short', eyes: 'sleepy', mouth: 'smug', wrinkles: 1, lips: '#8a324e', top: '#2a2440', tie: '#ffcf4a', x: ['chain', 'glasses', 'skirt'], frame: '#17131f', legs: '#1c1a26' }, 'I am the Tuppenny. My purse, my rules. Tell me about your day.', ['Did you now.', 'Go on.', 'I see.']),
  ],
  mos: [
    someone('FERN', 'lemma', 'open', { skin: '#d3a075', hair: '#3a5a2a', style: 'pigtails', eyes: 'happy', mouth: 'smile', freckles: 1, top: '#2f7a4a', tie: '#ffe08a', x: ['lanyard'], legs: '#1a3a2a' }, 'Fern. Mind the seedlings. Ten sums, and then you can water something.', ['Growing!', 'Next pot.', 'Mm-hm.']),
    someone('PROF. LOAM', 'biglot', 'slow', { skin: '#8a5636', hair: '#8b93a8', style: 'short', beard: '#8b93a8', eyes: 'tired', mouth: 'flat', wrinkles: 1, top: '#5a4a2a', tie: '#7ae08a', x: ['glasses'], frame: '#c98a3a', legs: '#2a2a1a', w: 1.15 }, 'Loam. I like to see where an answer came from. The roots, if you will.', ['Dig deeper.', 'Hmm.', 'I shall let that settle.']),
    someone('SORREL', 'cass', 'poker', { skin: '#6b4230', hair: '#17121a', style: 'long', eyes: 'fierce', lashes: 1, mouth: 'flat', top: '#1a4a34', tie: '#ff8a6a', x: ['headset'], legs: '#14302c' }, 'Sorrel. The news comes to me first. Then you make a price. Then it changes.', ['Noted.', 'It moved.', 'Next leaf.']),
    someone('JUNIPER', 'nano', 'kind', { skin: '#e0ac86', hair: '#e8a92a', style: 'mohawk', eyes: 'wide', mouth: 'smile', top: '#ffcf4a', tie: '#1a4a34', x: ['lanyard'], legs: '#1a3a2a' }, 'Juniper. I picked yours from the seed box. No idea what it grows into.', ['Yay!', 'Planted.', 'Ooh, leaves.']),
    someone('MR. LANTERN', 'river', 'open', { skin: '#d4b098', hair: '#a4a8ba', style: 'slick', tache: '#a4a8ba', eyes: 'sleepy', mouth: 'smile', wrinkles: 1, top: '#c8783a', tie: '#fffaf0', x: ['tie', 'chain'], legs: '#3a2a1a' }, 'Lantern. I keep the place lit. Moss is a plant, so you and I will talk.', ['I see.', 'Warm.', 'Do go on.']),
  ],
  sal: [
    someone('KEEPER ASH', 'max', 'poker', { skin: '#d2986e', hair: '#2a1a14', style: 'short', stubble: '#5a3a2a', eyes: 'dot', mouth: 'flat', top: '#e2543a', tie: '#fffaf0', x: ['tie'], legs: '#1c2040' }, 'Ash. The lamp turns every nine seconds. So do I. Sums.', ['Round.', 'Logged.', 'Again.']),
    someone('MERLA', 'vega', 'kind', { skin: '#a9704a', hair: '#8a4a8a', style: 'bun', eyes: 'happy', lashes: 1, mouth: 'smile', top: '#2a5a7a', tie: '#ffe08a', x: ['glasses'], frame: '#ff8a6a', legs: '#1c2040' }, "Merla. I'll move the rocks about while you think. It's friendly.", ['Steady.', 'Nice.', 'Mind that one.']),
    someone('CUTTLE', 'jack', 'poker', { skin: '#d9a984', hair: '#17121a', style: 'slick', beard: '#17121a', eyes: 'smug', mouth: 'smug', top: '#1c2040', tie: '#ff8a6a', x: ['headset', 'tie'], legs: '#151a38', w: 1.1 }, 'Cuttle. I trade with ships I cannot see. Today, you are a ship.', ['Aye aye.', 'Sunk or not.', 'Hm.']),
    someone('PEARL', 'polly', 'open', { skin: '#8a5636', hair: '#fffaf0', style: 'puffs', eyes: 'wide', mouth: 'smile', top: '#ff8a6a', tie: '#1c2040', x: ['lanyard'], legs: '#23304e' }, 'Pearl. Yours washed up this morning. In a bottle! Truly.', ['Splash.', 'Ooh.', 'In the bottle.']),
    someone('OLD NINE', 'biglot', 'slow', { skin: '#d8a680', hair: '#d8dce4', style: 'long', beard: '#d8dce4', eyes: 'tired', mouth: 'flat', wrinkles: 1, top: '#5a2430', tie: '#d8dce4', x: ['chain'], legs: '#1c1a26', w: 1.15, belly: 1 }, 'There were eight before me. All still here. That is the point of us. Sit.', ['Mm.', 'The tide does that.', 'Go on.']),
  ],
};
function build(who) {
  const { tie, ...look } = who.look, p = Object.assign(person({ mouth: 'flat', glove: look.skin, shoes: '#2a1a14', frame: '#2a2030', tieCol: tie, ...look, topTex: shirt(look.top, tie)(), pose: 'sit' }), { key: who.voice, label: who.label }), faces = p.root.userData.owned = new Set();
  p.recipe ||= {}; let head = null; p.root.traverse(m => { if (m.isMesh && m.material.map?.image?.width === 128) head = m.material; }); const up = p.update; p.update = (...a) => { up(...a); if (head) faces.add(head.map); }; return p;
}

// ---------- what you overhear between rounds. One line each, from two people who have not seen you
const GOSSIP = [
  ['They hired somebody last week who got two sums wrong. She said which two.', 'The one before lunch apologised to the plant.', 'He never asks a question that he does not know the answer to. Except one.', 'I told them the lift was broken. It is just shy.'],
  ['If you give a price, somebody will use it. People forget that part.', 'The last one quoted one point wide to a man holding the answer.', 'Is there any lunch? There is a photograph of lunch.', 'She reads the size before she reads the price. Every time.'],
  ['He bet it all on the coin. It came up heads. We did not hire him.', 'That chart in reception goes up because it is upside down.', 'They keep the hat locked away now. There was an incident.', 'The clever ones slow down after lunch. Watch them.'],
  ['He will ask you about something you did today. He was watching on the camera.', 'Nobody minds a mistake. They mind the second one, about the first one.', 'It gets dark so early. Is that my coat or yours?', 'My tip? If you were right, stay right.'],
];
// what each test does, in the space beside its name, and one word for it afterwards
const BRIEF = { wait: 'TRADE A DAY LATER', fees: 'TAKE COSTS OFF', dead: 'ADD BUST FIRMS', best: 'THAT DAY MAKES 0', back: 'OLDER YEARS', years: 'YEARS IT NEVER SAW', tried: '200 RANDOM RULES' }, CODE = { wait: 'WAIT', fees: 'FEES', dead: 'DEAD', best: 'BEST', back: 'BACK', years: 'NEW', tried: 'TRIED' };
const RULES = {
  numbers: f => ['Fractions are fine: 5/6. For a chance, 25 means 25%.', f.id === 'zip' ? 'Fast counts here. Wrong and fast does not.' : 'Right first, then quick. Sometimes I ask if you are sure. It means nothing.'],
  talk: () => ['One problem. The first step, a sanity check, the number. Then I bend it, twice.', "Say each thing once. I won't tell you how it went."],
  market: () => ['A hidden number. BID is what you pay for it. ASK is what you sell it at. LOTS is how many, 1 to 5.', 'Some clients have PEEKED at a hidden part. They take every lot you show, and only when it costs you.', 'The others want 1 to 3. Each step from fair, the average, loses some. The paper says when all are gone.', 'Sell lots you do not have, and you OWE them. At the end, held or owed, they cost lots x lots x a charge.', 'So LEAN. Holding some? Move both prices down, and people buy. Owing some? Move both up.', 'Marks for each price: 30 for a middle in the right place, 70 for the room and the size.'],
  bets: () => ['Five bets. You could make each one all night long, so grow the purse as fast as you can.', 'Type how much of your purse goes on it, in per cent. Too much ruins you. Some of these are bad: type 0 for those.'],
  chain: () => ['Options. A CALL lets you buy a share at a fixed price, its STRIKE. A PUT lets you sell at it.', 'Every share here moves by fair coin flips. Five short questions.'],
  case: () => ['A backtest is what a rule would have made on old prices. This one looks lovely.', 'You may run three tests. Then name what is wrong, or say that it is clean. Fewer tests, better mark.'],
  chat: () => ['No sums now. I ask, you pick what you would really say.', 'I have been told about your day. All of it.'],
};
const VERDICTS = { hired: ['HIRED', '#1f8a56'], waiting: ['WAITING LIST', '#a8641a'], rejected: ['REJECTED', '#8a2a4a'] };

// ---------- the sky, painted again for every hour. A December day in London: up at eight, gold at three, dark by half past four
const HEX = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => { const p = HEX(a), q = HEX(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], k))).join()})`; };
const SKY = [[520, '#7a8ab8', '#ffd0a0', '#8a90b0', 0.35], [600, '#7ab0e0', '#e8f0f4', '#9aaccc', 0.05], [780, '#6aaae4', '#dceaf4', '#a0b4d0', 0], [880, '#7a9acc', '#ffe0a8', '#8a92b4', 0.1], [945, '#4a4a8a', '#ff9a5a', '#4a4470', 0.5], [985, '#1c2458', '#b85a6a', '#262a54', 0.85], [1020, '#090e26', '#3a3460', '#151a38', 1]];
function skyAt(m) { let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] < m) i++; const a = SKY[i], b = SKY[i + 1], k = clamp((m - a[0]) / (b[0] - a[0])); return { top: mix(a[1], b[1], k), low: mix(a[2], b[2], k), roof: mix(a[3], b[3], k), night: lerp(a[4], b[4], k) }; }
function paintSky(x, w, h, m) {
  const s = skyAt(m), g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, s.top); g.addColorStop(0.72, s.low); g.addColorStop(1, s.low); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const k = clamp((m - 500) / 460), X = 60 + 340 * k, Y = 112 - Math.sin(k * Math.PI) * 88; if (k < 1) { x.fillStyle = s.night > 0.4 ? '#ffb070' : '#fff6d0'; x.globalAlpha = 0.9; x.beginPath(); x.arc(X, Y, 11, 0, 7); x.fill(); x.globalAlpha = 1; } else { x.fillStyle = '#dce8ff'; x.beginPath(); x.arc(330, 34, 11, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(255,255,255,.28)'; if (s.night < 0.6) for (let i = 0; i < 7; i++) x.fillRect((i * 83 + 20) % w, 22 + (i * 19) % 40, 46, 4);
  for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 26; i++) {
    const a = (i * 71 + layer * 37) % w, b = 15 + ((i * 13 + layer * 29) % 16), top = 76 + layer * 24 + ((i * 47 + layer * 11) % 34), c = s.roof.match(/\d+/g).map(v => Math.round(v * (1 - layer * 0.2))); x.fillStyle = `rgb(${c.join()})`; x.fillRect(a, top, b, h - top);
    for (let r = top + 3; r < h - 2; r += 4) for (let q = a + 2; q < a + b - 2; q += 3) { const z = (r * r * 7 + q * q * 3 + r * q + layer * 7) % 13; if (z < 3 * s.night) { x.fillStyle = ['#ffcf7a', '#ffb050', '#bfe4ff'][(r + q) % 3]; x.fillRect(q, r, 1, 2); } else if (z === 5) { x.fillStyle = 'rgba(20,24,60,.35)'; x.fillRect(q, r, 1, 2); } }
  }
}

// ---------- the rooms. The same desk for all, and one thing that you would remember for each
const board = (s, col, bg, w = 128, h = 24) => fitted(tex(w, h, x => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = col; x.font = '14px "Press Start 2P"'; x.textAlign = 'center'; x.fillText(s, w / 2, h - 4, w - 8); }), 1.1);
function buildFirm(f, sky, clock) {
  const g = new THREE.Group(), still = new THREE.Group(), moving = [], [wall, wood, rim] = { zip: ['#1f3a30', '#27483c', '#c8e020'], pon: ['#4a2c24', '#5a3426', '#ffb45a'], bro: ['#1c2850', '#23346a', '#7ab8ff'], tup: ['#4a3420', '#6a4826', '#ffcf4a'], mos: ['#1f4a38', '#2c5a40', '#7ae08a'], sal: ['#5a2c38', '#7a3a3e', '#ff8a6a'] }[f.id];
  const oak = ['pon', 'tup'].includes(f.id), [low, high] = { pon: ['#4a2a1e', '#5a3424'], zip: ['#26382f', '#2c4238'], bro: ['#222c50', '#2a3660'], tup: ['#3a2818', '#4a3420'], mos: ['#24402e', '#2c4c36'], sal: ['#2c2438', '#362c46'] }[f.id], floor = mat('#fff', { map: tex(32, 32, x => { x.fillStyle = low; x.fillRect(0, 0, 32, 32); x.fillStyle = high; if (oak) for (let i = 0; i < 32; i += 8) x.fillRect(0, i, 32, 7); else x.fillRect(1, 1, 30, 30); }) });
  still.add(plane(26, 16, floor, 0, 0, 2, [-Math.PI / 2, 0, 0])); const out = plane(20, 7, sky, 0, 3.6, -5.4); g.add(out); out.castShadow = out.receiveShadow = false;
  for (let i = -3; i <= 3; i++) still.add(box(oak ? 0.22 : 0.1, 7, 0.14, oak ? wood : '#e8ecf0', i * 2.7, 3.5, -3.6));
  still.add(box(20, 0.12, 0.14, oak ? wood : '#e8ecf0', 0, 4.9, -3.6), box(20, 0.7, 0.3, wall, 0, 0.35, -3.6), box(0.12, 7, 9, wall, -7.4, 3.5, 0), box(0.12, 7, 9, wall, 7.4, 3.5, 0));
  still.add(box(6.8, 0.1, 1.5, wood, 0, 1.02, 0.75), box(6.9, 0.05, 1.56, mat(rim, { glow: 0.4 }), 0, 0.955, 0.75), box(6.2, 0.9, 0.1, wall, 0, 0.5, 0.35)); for (const s of [1, -1]) still.add(box(0.14, 1, 1.2, wall, s * 3.1, 0.5, 0.75));
  const pile = P.papers(9, -2.6, -0.9, 0.4, 1.2); pile.position.y = 1.07; still.add(pile, cyl(0.09, 0.075, 0.19, 8, rim, 1.15, 1.17, 0.5), box(1.7, 0.7, 0.1, '#0c0e1c', 0, 4.4, -3.45), box(5.4, 0.55, 0.08, wall, 0, 3.72, -3.46)); // the name of the firm hangs under the clock
  g.add(plane(1.55, 0.56, clock, 0, 4.4, -3.38), plane(5.2, 0.5, board(f.name, rim, '#0f1220', 192, 20), 0, 3.72, -3.4));
  if (f.id === 'zip') { // a stopwatch as big as a person, lanes on the floor, a scooter each
    const w = group(cyl(1.32, 1.32, 0.26, 24, '#d8dce4', 0, 0, 0, [Math.PI / 2, 0, 0]), cyl(1.14, 1.14, 0.28, 24, '#fffdf0', 0, 0, 0.02, [Math.PI / 2, 0, 0]), cyl(0.2, 0.2, 0.36, 10, '#c8e020', 0, 1.5, 0), cyl(0.12, 0.12, 0.3, 8, '#e2374f', 1, 1.1, 0, [0, 0, -0.8])); for (let i = 0; i < 12; i++) w.add(box(0.07, i % 3 ? 0.14 : 0.26, 0.04, '#1c2a24', Math.sin(i * Math.PI / 6) * 0.95, Math.cos(i * Math.PI / 6) * 0.95, 0.17, [0, 0, -i * Math.PI / 6]));
    still.add(at(OL(w), -3.6, 2.35, -2.7, 0.24), box(1.1, 1.05, 0.8, '#17261f', -3.6, 0.52, -2.7)); const hand = group(box(0.07, 0.98, 0.05, '#e2374f', 0, 0.38, 0), cyl(0.1, 0.1, 0.08, 8, '#1c2a24', 0, 0, 0, [Math.PI / 2, 0, 0])), h = at(hand, -3.55, 2.35, -2.5, 0.24); g.add(h); moving.push(t => { h.rotation.z = -Math.floor(t) * Math.PI / 6 - Math.min(1, (t % 1) * 9) * Math.PI / 6; });
    for (let i = 0; i < 5; i++) still.add(plane(0.08, 9, mat('#c8e020', { glow: 0.3 }), -5.4 + i * 2.7, 0.012, 3.4, [-Math.PI / 2, 0, 0]));
    for (const [X, c] of [[3.6, '#e2374f'], [4.5, '#c8e020'], [5.4, '#3a9ae0']]) still.add(at(OL(group(box(0.2, 0.07, 1.1, c, 0, 0.18, 0), limb([0, 0.2, -0.5], [0, 1.25, -0.66], 0.03, 0.03, '#d8dce4', 5), box(0.55, 0.06, 0.06, '#17131f', 0, 1.27, -0.66), cyl(0.13, 0.13, 0.07, 9, '#17131f', 0, 0.13, 0.5, [0, 0, Math.PI / 2]), cyl(0.13, 0.13, 0.07, 9, '#17131f', 0, 0.13, -0.5, [0, 0, Math.PI / 2]))), X, 0, -2.3, 0.5));
  }
  if (f.id === 'pon') { // walls of books, a pendulum that takes its time, green lamps
    for (const s of [1, -1]) { const u = R.office.rng(s + 9); still.add(box(2.9, 4.5, 0.6, '#3a1e16', s * 4.75, 2.25, -2.9)); for (let r = 0; r < 5; r++) { still.add(box(2.7, 0.06, 0.66, '#6a3e2a', s * 4.75, 0.45 + r * 0.82, -2.86)); let X = -1.25; while (X < 1.2) { const w = 0.09 + u() * 0.09, h = 0.42 + u() * 0.26; still.add(box(w, h, 0.34, ['#8a3a2a', '#c98a3a', '#3a5a4a', '#5a2a5a', '#d8b070', '#2a4a6a'][Math.floor(u() * 6)], s * 4.75 + X, 0.49 + r * 0.82 + h / 2, -2.68, [0, 0, u() < 0.12 ? 0.18 : 0])); X += w + 0.012 + (u() < 0.08 ? 0.22 : 0); } } }
    const pend = OL(group(limb([0, 0, 0], [0, -2.4, 0], 0.025, 0.025, '#d8b070', 5), cyl(0.36, 0.36, 0.1, 16, '#ffcf4a', 0, -2.55, 0, [Math.PI / 2, 0, 0]), cyl(0.2, 0.2, 0.12, 12, '#c98a3a', 0, -2.55, 0, [Math.PI / 2, 0, 0]))); pend.position.set(2.25, 4.2, -2.75); g.add(pend); moving.push(t => { pend.rotation.z = Math.sin(t * 1.5) * 0.3; });
    still.add(OL(group(box(0.9, 0.4, 0.4, '#5a3422', 2.25, 4.35, -2.8), ball(0.1, '#ffcf4a', 2.25, 4.62, -2.8))));
    for (const X of [-2.55, 2.55]) still.add(OL(group(cyl(0.16, 0.2, 0.05, 9, '#c98a3a', X, 1.1, 0.35), cyl(0.025, 0.025, 0.42, 5, '#c98a3a', X, 1.3, 0.35), box(0.62, 0.15, 0.26, mat('#2fa36b', { glow: 0.6 }), X, 1.55, 0.38))));
    still.add(OL(group(ball(0.42, '#3a7a8a', -2.35, 1.5, -2.7, 1, 12, 9), torus(0.5, 0.03, '#c98a3a', -2.35, 1.5, -2.7, [0, 0, 0.4]), cyl(0.05, 0.3, 1, 8, '#5a3422', -2.35, 0.5, -2.7))));
  }
  if (f.id === 'bro') { // a sky full of umbrellas, hung upside down, and a barometer that never moves
    const cols = ['#e2374f', '#fffaf0', '#7ab8ff', '#1c2c5a', '#ffcf4a', '#e2374f', '#7ab8ff', '#fffaf0']; cols.forEach((c, i) => { const n = group(cyl(0.05, 0.92, 0.42, 8, mat(c, { side: 2 }), 0, 0.2, 0), limb([0, 0.45, 0], [0, -0.62, 0], 0.025, 0.025, '#d8dce4', 5), torus(0.1, 0.025, '#5a3422', 0.1, -0.62, 0, [0, 0, 0], 8, Math.PI)), b = bake(OL(n, true)), X = -5.2 + (i % 4) * 3.45 + (i > 3 ? 0.9 : 0), Y = i > 3 ? 4.35 : 3.35 + (i % 2) * 0.35, Z = i > 3 ? -2.1 : -1.5; if (Math.abs(X) < 2.2 && i < 4) { b.position.set(X, 4.5, -1); } else b.position.set(X, Y, Z); b.rotation.x = 0.35; g.add(b); moving.push(t => { b.rotation.y = t * 0.12 * (i % 2 ? 1 : -1) + i; b.position.y += Math.sin(t * 0.8 + i) * 0.0006; }); });
    still.add(at(OL(group(cyl(0.42, 0.36, 0.9, 10, '#c98a3a', 0, 0.45, 0), ...['#e2374f', '#7ab8ff', '#fffaf0', '#ffcf4a'].map((c, i) => limb([Math.sin(i * 1.7) * 0.2, 0.5, Math.cos(i * 1.7) * 0.2], [Math.sin(i * 1.7) * 0.34, 1.65, Math.cos(i * 1.7) * 0.3], 0.1, 0.03, c, 6)))), 3.7, 0, -1.9));
    still.add(at(OL(group(cyl(0.72, 0.72, 0.16, 18, '#c98a3a', 0, 0, 0, [Math.PI / 2, 0, 0]), cyl(0.58, 0.58, 0.18, 18, '#fffaf0', 0, 0, 0.01, [Math.PI / 2, 0, 0]), box(0.05, 0.5, 0.03, '#e2374f', 0.12, 0.12, 0.12, [0, 0, -0.7]), box(0.9, 1.9, 0.12, '#5a3422', 0, 0, -0.1))), -3.7, 2.1, -3.0, 0.2));
    for (let i = 0; i < 6; i++) still.add(cyl(0.3 - i * 0.03, 0.3 - i * 0.03, 0.01, 10, mat('#4a6ab0', { glow: 0.2 }), 4.4 + (i % 3) * 0.5, 0.015, -0.6 + i * 0.35)); // a puddle or two
  }
  if (f.id === 'tup') { // jars of pennies, and one coin as tall as a person that turns over, slowly, all day
    const coin = OL(group(cyl(1.15, 1.15, 0.16, 26, '#e0a030', 0, 0, 0, [Math.PI / 2, 0, 0]), cyl(0.95, 0.95, 0.18, 26, '#ffcf4a', 0, 0, 0, [Math.PI / 2, 0, 0]), ...[0.11, -0.11].flatMap(z => [box(0.16, 0.95, 0.04, '#a86a1a', -0.2, 0, z), box(0.16, 0.95, 0.04, '#a86a1a', 0.2, 0, z), box(0.8, 0.12, 0.04, '#a86a1a', 0, -0.5, z)]))); coin.position.set(-3.7, 2.45, -2.7); g.add(coin); moving.push(t => { coin.rotation.y = t * 0.55; });
    still.add(box(1.3, 1.1, 0.9, '#3a2818', -3.7, 0.55, -2.7), box(2.6, 0.08, 0.6, '#8a5a2a', 3.9, 1.5, -2.9), box(2.6, 0.08, 0.6, '#8a5a2a', 3.9, 2.7, -2.9)); const u = R.office.rng(21);
    for (let i = 0; i < 8; i++) { const X = 2.95 + (i % 4) * 0.63, Y = i > 3 ? 2.74 : 1.54, h = 0.2 + u() * 0.4; still.add(OL(group(cyl(0.22, 0.22, h, 10, ['#c96a2a', '#e0a030', '#d8dce4'][i % 3], X, Y + h / 2 + 0.03, -2.9), cyl(0.18, 0.18, 0.07, 10, '#8a3a2a', X, Y + 0.76, -2.9)), true), cyl(0.25, 0.25, 0.72, 10, mat('#bfe0ff', { glow: 0.1, opacity: 0.28 }), X, Y + 0.36, -2.9)); }
    for (let i = 0; i < 5; i++) { const n = 3 + Math.floor(u() * 7); for (let k = 0; k < n; k++) still.add(cyl(0.13, 0.13, 0.045, 9, k % 2 ? '#ffcf4a' : '#e0a030', 1.6 + i * 0.3, 1.1 + k * 0.05, 0.4 + (i % 2) * 0.15)); }
    const scale = OL(group(box(1.5, 0.05, 0.05, '#ffcf4a', 0, 0, 0), limb([-0.7, 0, 0], [-0.7, -0.4, 0], 0.012, 0.012, '#d8dce4', 4), limb([0.7, 0, 0], [0.7, -0.4, 0], 0.012, 0.012, '#d8dce4', 4), cyl(0.26, 0.16, 0.08, 10, '#ffcf4a', -0.7, -0.44, 0), cyl(0.26, 0.16, 0.08, 10, '#ffcf4a', 0.7, -0.44, 0))); scale.position.set(-2.35, 2.05, 0.3); g.add(scale); still.add(cyl(0.035, 0.05, 1, 7, '#c98a3a', -2.35, 1.55, 0.3), cyl(0.24, 0.28, 0.07, 9, '#c98a3a', -2.35, 1.1, 0.3)); moving.push(t => { scale.rotation.z = Math.sin(t * 0.9) * 0.12; });
  }
  if (f.id === 'mos') { // plants everywhere, and paper lanterns that breathe
    const u = R.office.rng(33), leaf = ['#2f8a4a', '#3fae5a', '#5ac86a', '#257a4a'];
    for (const X of [-5.4, -4.2, -3.1, 3.1, 4.3, 5.5]) { const Z = -2.4 - u() * 0.6, h = 1.2 + u() * 1.6; still.add(OL(group(cyl(0.36, 0.26, 0.55, 9, ['#c96a4a', '#a85a3a', '#d8b070'][Math.floor(u() * 3)], X, 0.28, Z), ...Array.from({ length: 7 }, (_, i) => limb([X, 0.5, Z], [X + Math.sin(i * 0.9 + X) * (0.35 + u() * 0.5), 0.5 + h * (0.6 + u() * 0.5), Z + Math.cos(i * 0.9) * 0.4], 0.05, 0.13, leaf[i % 4], 5))), true)); }
    for (let i = 0; i < 9; i++) { const X = -6 + i * 1.5; still.add(limb([X, 5, -3.2], [X + 0.1, 4.55 - u() * 0.5, -3.1], 0.05, 0.11, leaf[i % 4], 5), limb([X + 0.4, 5, -3.2], [X + 0.5, 4.6 - u() * 0.6, -3.1], 0.04, 0.09, leaf[(i + 1) % 4], 5)); }
    [[-3.6, 3.7, -1.9, '#ffb45a'], [-2.5, 4.25, -2.3, '#ffe08a'], [2.6, 4.2, -2.2, '#ffe08a'], [3.8, 3.6, -1.8, '#ff8a6a'], [5, 4.1, -2.4, '#ffb45a']].forEach(([X, Y, Z, c], i) => { const n = group(ball(0.34, mat(c, { glow: 1.1 }), 0, 0, 0, [1, 1.15, 1], 10, 8), cyl(0.12, 0.12, 0.06, 8, '#5a3422', 0, 0.4, 0), cyl(0.12, 0.12, 0.06, 8, '#5a3422', 0, -0.4, 0), limb([0, 0.4, 0], [0, 2.2, 0], 0.012, 0.012, '#2a2030', 4)); n.position.set(X, Y, Z); g.add(n); moving.push(t => { n.rotation.z = Math.sin(t * 0.7 + i * 1.7) * 0.07; const k = 1 + Math.sin(t * 1.2 + i) * 0.02; n.children[0].scale.set(k, 1.15 * k, k); }); });
    still.add(at(OL(group(cyl(0.2, 0.22, 0.3, 9, '#8fa4d0', 0, 0.15, 0), limb([0.18, 0.12, 0], [0.48, 0.34, 0], 0.03, 0.05, '#8fa4d0', 6), torus(0.15, 0.022, '#8fa4d0', -0.2, 0.2, 0, [0, 0, 0], 9))), 2.5, 1.07, 0.4, 0.4));
  }
  if (f.id === 'sal') { // the lamp of a lighthouse, going round, nine hooks with nine coats, a boat in case
    const lamp = group(cyl(0.5, 0.5, 0.5, 12, mat('#ffe6a0', { glow: 2.2 }), 0, 0, 0), box(1.5, 0.42, 0.06, mat('#fff0c0', { glow: 1.2, opacity: 0.35 }), 1.1, 0, 0), box(1.5, 0.42, 0.06, mat('#fff0c0', { glow: 1.2, opacity: 0.35 }), -1.1, 0, 0)); lamp.position.set(-3.7, 3.15, -2.3); g.add(lamp); moving.push(t => { lamp.rotation.y = t * Math.PI * 2 / 9; });
    still.add(OL(group(cyl(0.72, 0.95, 2.5, 12, '#fffaf0', -3.7, 1.25, -2.3), cyl(0.8, 0.86, 0.55, 12, '#e2374f', -3.7, 1.05, -2.3), cyl(0.74, 0.78, 0.4, 12, '#e2374f', -3.7, 2.05, -2.3), cyl(0.85, 0.85, 0.12, 12, '#2a2030', -3.7, 2.6, -2.3), cyl(0.1, 0.72, 0.5, 12, '#e2374f', -3.7, 3.75, -2.3)))); for (let i = 0; i < 4; i++) still.add(cyl(0.03, 0.03, 0.95, 5, '#2a2030', -3.7 + Math.cos(i * 1.57 + 0.78) * 0.66, 3.05, -2.3 + Math.sin(i * 1.57 + 0.78) * 0.66));
    still.add(box(3.4, 0.1, 0.1, '#8a5a2a', 4.6, 3.1, -3.2)); for (let i = 0; i < 9; i++) still.add(box(0.3, 0.85 + (i % 3) * 0.12, 0.2, ['#ffcf4a', '#2a5a7a', '#e2543a'][i % 3], 3.1 + i * 0.37, 2.6, -3.1, [0, 0, (i % 2 ? 1 : -1) * 0.04]));
    still.add(at(OL(group(box(1.9, 0.12, 0.62, '#8a5a2a', 0, 0.25, 0), box(2.1, 0.34, 0.07, '#ff8a6a', 0, 0.45, 0.33), box(2.1, 0.34, 0.07, '#ff8a6a', 0, 0.45, -0.33), box(0.07, 0.34, 0.6, '#ff8a6a', 1.02, 0.45, 0), box(0.07, 0.34, 0.6, '#ff8a6a', -1.02, 0.45, 0), box(0.2, 0.06, 0.6, '#d8b070', -0.3, 0.5, 0), limb([-0.8, 0.66, 0.4], [0.9, 0.7, -0.3], 0.03, 0.03, '#d8b070', 5))), 4.5, 0, -2.3, 0.15));
  }
  g.add(bake(still)); g.userData.move = moving; return g;
}
/** The corridor: a lift that is thinking about it, a tea trolley, two people with their backs to you. */
function buildCorridor(f, sky, clock) {
  const g = new THREE.Group(), s = new THREE.Group(), [wall, dado, rim] = { zip: ['#3a5a4c', '#24382f', '#c8e020'], pon: ['#7a4a38', '#4a2a20', '#ffb45a'], bro: ['#3a4a80', '#222c58', '#7ab8ff'], tup: ['#8a6a3a', '#4a3420', '#ffcf4a'], mos: ['#3f7a5a', '#1f4a38', '#7ae08a'], sal: ['#8a4a50', '#4a2430', '#ff8a6a'] }[f.id];
  s.add(plane(9, 14, mat(dado), 0, 0, 0, [-Math.PI / 2, 0, 0]), plane(1.5, 12, mat(rim, { glow: 0.12 }), 0.35, 0.01, 0, [-Math.PI / 2, 0, 0]), box(0.2, 5, 14, wall, 3.1, 2.5, 0), box(0.26, 1.1, 14, dado, 3.08, 0.55, 0), box(6.4, 5, 0.2, wall, 0, 2.5, -4.6), box(7, 0.16, 14, '#d8dce4', 0, 4.1, 0));
  for (let i = 0; i < 5; i++) s.add(box(0.2, 4.2, 0.3, wall, -3.1, 2.1, -4.4 + i * 2.3)); s.add(box(0.24, 1, 14, dado, -3.1, 0.5, 0), box(0.24, 0.3, 14, wall, -3.1, 3.8, 0)); // windows all down the left
  for (let i = 0; i < 3; i++) s.add(box(1.3, 0.05, 0.5, mat('#fff4d8', { glow: 1.6 }), 0.2, 4.0, -3 + i * 2.8));
  s.add(box(2.1, 2.9, 0.1, '#17131f', 0.7, 1.45, -4.48), box(0.94, 2.66, 0.12, '#a8b0bc', 0.2, 1.36, -4.42), box(0.94, 2.66, 0.12, '#b8c0cc', 1.2, 1.36, -4.42), box(0.9, 0.34, 0.12, '#17131f', 0.7, 3.2, -4.44), box(0.14, 0.3, 0.05, rim, 2, 1.3, -4.46)); // the lift
  for (const [z, c] of [[-2.4, '#d8b070'], [0.1, '#8bd4ff']]) s.add(box(0.06, 0.95, 1.3, '#5a3422', 2.97, 2.35, z), box(0.07, 0.78, 1.12, c, 2.95, 2.35, z), box(0.08, 0.3, 0.7, rim, 2.93, 2.2, z + 0.1));
  const T = group(box(1.5, 0.06, 0.75, '#c98a3a', 0, 0.86, 0), box(1.5, 0.06, 0.75, '#c98a3a', 0, 0.3, 0), cyl(0.2, 0.24, 0.42, 10, '#d8dce4', -0.45, 1.1, 0), limb([-0.28, 1.15, 0], [-0.08, 1.28, 0], 0.05, 0.03, '#d8dce4', 6), cyl(0.34, 0.24, 0.05, 12, '#fffaf0', 0.3, 0.92, 0)); for (const [a, b] of [[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]]) T.add(limb([a, 0.1, b], [a, 0.95, b], 0.03, 0.03, '#8a5a2a', 5), ball(0.07, '#17131f', a, 0.07, b)); for (let i = 0; i < 7; i++) T.add(cyl(0.1, 0.1, 0.035, 9, ['#e8b060', '#c98a4a', '#f2d9a0'][i % 3], 0.3 + Math.sin(i * 2.1) * 0.16, 0.97 + (i > 3 ? 0.04 : 0), Math.cos(i * 2.1) * 0.13)); for (let i = 0; i < 3; i++) T.add(cyl(0.07, 0.055, 0.12, 8, rim, -0.1 + i * 0.02, 0.95, -0.22 + i * 0.2)); s.add(at(OL(T), 1.85, 0, 2.1, -0.35));
  s.add(OL(group(cyl(0.28, 0.2, 0.5, 9, '#c96a4a', -2.5, 0.25, -3.6), ...[0, 1, 2, 3, 4].map(i => limb([-2.5, 0.5, -3.6], [-2.5 + Math.sin(i * 1.3) * 0.5, 1.5 + (i % 2) * 0.3, -3.6 + Math.cos(i * 1.3) * 0.4], 0.04, 0.1, i % 2 ? '#2f8a5a' : '#3fae6a', 5)))));
  g.add(bake(s)); const out = plane(16, 6.4, sky, -5.2, 2.6, -1.5, [0, Math.PI / 2, 0]); out.castShadow = out.receiveShadow = false; g.add(out, plane(0.8, 0.27, clock, 0.7, 3.2, -4.37));
  const shaft = plane(1.7, 9, new THREE.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }), -1.6, 0.02, -0.5, [-Math.PI / 2, 0, 0.35]); shaft.castShadow = shaft.receiveShadow = false; g.add(shaft); g.userData.shaft = shaft; return g;
}

export function createDay(K, firmId) {
  const { ctx, scene, chips, lines, field } = K, sfx = ctx.sfx, f = R.firmOf(firmId), night = nightOf();
  const mem = () => K.memory().day || {}, keep = change => K.keep({ day: { ...mem(), ...change } }), letters = () => mem().letters || [];
  const pickOf = a => a[Math.floor(Math.random() * a.length)], offers = () => R.FIRMS.filter((_, i) => R.wonTier(mem(), i)).length;
  let now = R.ARRIVE, painted = 0, sky = null, clockTex = null, room = null, hallway = null, pair = [], place = null, round = null, biscuit = 0, spokeAt = '', nod = 0, tuned = false;

  // ---------- time and light
  function setTime(m) {
    now = m; if (tuned) ctx.audio?.intensity?.(tired()); if (Math.abs(m - painted) < 1 && painted) return; const far = Math.abs(m - painted) > 14; painted = m;
    const c = clockTex.image.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#12060c'; c.fillRect(0, 0, 64, 24); c.fillStyle = '#ff4a5a'; c.font = '11px "Press Start 2P"'; c.textAlign = 'center'; c.fillText(R.clockText(m), 32, 18, 60); clockTex.needsUpdate = true;
    if (!far) return; const t = sky.map; paintSky(t.image.getContext('2d'), 480, 168, m); t.needsUpdate = true; const s = skyAt(m); me.sun = lerp(1.25, 0.55, s.night); K.key1.children[0].color.set(s.night > 0.25 && s.night < 0.9 ? '#ffb070' : s.night >= 0.9 ? '#b8c8ff' : '#fff0dc'); K.grade.exposure = lerp(1.2, 1.12, s.night); scene.fog.color.set(s.night > 0.6 ? '#141a38' : '#8a98b8'); if (hallway) hallway.userData.shaft.material.opacity = 0.16 * (1 - s.night) + 0.02;
  }
  /** The tune gets tired with the day: 0 at the first sum, 1 when the last round begins. */
  const tired = () => clamp((now - R.HOURS.numbers[0]) / (R.HOURS.chat[0] - R.HOURS.numbers[0]));
  const at01 = k => { const [a, b] = R.HOURS[round]; setTime(lerp(a, b, clamp(k))); };
  const person1 = r => PEOPLE[f.id][R.ROUNDS.indexOf(r)];
  function showHall(on) {
    room.visible = !on; hallway.visible = on; K.wet.visible = !on && f.id === 'bro'; for (const p of K.team) { p.root.visible = p.chair.visible = !on; } for (const p of pair) p.root.visible = on && place?.round > 0; K.stool.visible = !on;
    K.you.root.position.set(...(on ? [place?.round || place?.log.length ? -0.55 : -1.35, 0, 2.5] : [0.35, -0.2, 2.75])); K.you.root.rotation.y = on ? Math.PI * 0.86 : Math.PI; K.you.pose(on ? 'idle' : 'sit', 20);
  }

  // ---------- keeping the place: after everything you do, and again when you walk out
  const store = change => { Object.assign(place, change); keep({ place: { ...place } }); };
  const wrote = (e, item, more) => store({ log: [...place.log, ...(Array.isArray(e) ? e : [e])], item, left: 0, nerve: K.nerve, ...more });
  /** They nod, and their face says what it says. No marks, no reasons: that is what the letter is for. */
  function nodAt(s) {
    const p = K.team[0], w = person1(round), good = s >= 0.65; K.say(0, pickOf(w.mm)); nod = 0;
    if (w.face === 'poker') return p.face('idle', 1); if (w.face === 'kind') return p.face('grin', 1.4);
    if (w.face === 'slow') { nod = good ? 1.1 : -1.1; return; } p.face(good ? 'grin' : 'worry', 1.4);
  }

  // ---------- 4b. BREAK THIS BACKTEST
  function caseRound(k, end) {
    const { c } = k, LV = f.level < 3 ? 5 : 7, tests = ['wait', 'fees', 'dead', 'best', 'back', 'years', 'tried'].slice(0, LV), names = [...k.names, 'clean']; let asked = place.asked || [], stage = place.said !== undefined ? 'sum' : 'test', cur = -1, left = place.left || 150, shown = asked.length ? probe(c, asked.at(-1)) : null, a = null, grow = 1; const own = c.own; place.left = 0;
    const list = () => (stage === 'test' ? tests : names), run = t => { if (asked.includes(t) || asked.length >= R.TESTS_ALLOWED) return sfx('whiff', { vol: 0.4 }); asked = [...asked, t]; shown = probe(c, t); grow = 0; sfx('hook', { vol: 0.5 }); store({ asked }); if (asked.length === R.TESTS_ALLOWED) { stage = 'name'; cur = -1; } };
    const said = id => { store({ said: id, used: asked.length }); sfx('stamp'); toSum(); };
    const toSum = () => { stage = 'sum'; K.hush(); a = K.answer({ ...k.sum, q: k.sum.ask, tol: 0.011, noSlash: true }, 55, 0, r => { const e = R.noteCase(c, place.said, place.used || 0, k.sum, r); wrote(e[0], 0); wrote(e[1], 1); nodAt((e[0].s * 4 + e[1].s) / 5); stage = 'over'; left = 1.6; }); K.say(0, 'And a quick sum while I write that down.'); };
    const choose = i => { const id = list()[i]; if (!id) return; if (stage === 'test') run(id); else if (stage === 'name') said(id); };
    const act = { id: 'case', view: HIGH, get state() { return { stage, asked, c, names }; }, get left() { return stage === 'over' ? 0 : left; }, start() { if (stage === 'sum') toSum(); },
      confirm() { if (stage === 'sum') return a.confirm(); if (stage === 'over') return; if (cur < 0) return sfx('whiff', { vol: 0.3 }); choose(cur); },
      press(q, rep) { if (stage === 'sum') return a.press(q); const d = /^(?:Digit|Numpad)([1-9])$/.exec(q), mv = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[q]; if (d && !rep) choose(d[1] - 1); else if (mv) { cur = clamp(cur < 0 ? 0 : cur + mv, 0, list().length - 1); sfx('move'); } else if (q === 'KeyN' && stage === 'test') { stage = 'name'; cur = -1; sfx('paper'); } else return false; return true; },
      update(dt) { grow = Math.min(1, grow + dt * 1.6); if (stage === 'sum') return a.update(dt); left -= dt; if (stage === 'over') { if (left <= 0) end(); return; } at01(1 - left / 150); if (left <= 0) { sfx('bell'); K.feel(-0.2); said(null); } },
      draw(x) {
        const Y = 72; ticket(x, 6, Y, 388, 129, { head: `LUCKY DIP: ${stage === 'name' ? 'WHAT IS WRONG WITH IT?' : 'BREAK THIS BACKTEST'}`, headCol: f.dark, perf: 'b' }); if (stage !== 'over') K.clock(x, stage === 'sum' ? a.left : left, stage === 'sum' ? a.secs : 150);
        if (stage === 'sum' || stage === 'over') { lines(x, k.sum.ask, 14, Y + 30, 370); field(x, a?.s || '', 14, Y + 62, 130, stage === 'sum' && a?.phase === 'type', 26); if (stage === 'sum') a.chips(x); return; }
        text(x, 'WHAT IT DOES', 13, Y + 23, { col: SOFT }); let y = Y + 33; for (const s of c.sheet) for (const l of wrap(s, 186, 'cap')) { text(x, l, 13, y, { col: INK }); y += 9; }
        chart(x, 13, Y + 90, 186, 33, own, shown, grow); const T = stage === 'test'; text(x, T ? `${R.TESTS_ALLOWED - asked.length} TEST${R.TESTS_ALLOWED - asked.length === 1 ? '' : 'S'} LEFT` : asked.length ? asked.map(t => `${CODE[t]} ${Math.round(probe(c, t).year * 1000) / 10}%`).join('  ') : 'NO TESTS RUN', 210, Y + 23, { col: T ? SOFT : BLUE });
        list().forEach((id, i) => { const h = T ? (tests.length > 5 ? 14 : 19) : 19, y1 = Y + 28 + i * h, done = T && asked.includes(id), sel = i === cur; rect(x, sel ? '#d8324a' : '#8c7a58', 208, y1, 180, h - 1.5); rect(x, done ? '#cfc0a0' : '#fffaf0', 209, y1 + 1, 178, h - 3.5); text(x, `${i + 1}`, 212, y1 + (h > 16 ? 8 : 9.5), { col: RED });
          const top = T ? TRAY[id].name : id === 'clean' ? 'CLEAN' : FLAWS[id].name, low = T ? TRAY[id].does : id === 'clean' ? 'Honest. I would start it small.' : HINT[id]; if (h > 16) { text(x, top, 222, y1 + 8, { col: INK }); text(x, low, 222, y1 + 16, { col: SOFT }); } else { text(x, top, 222, y1 + 9.5, { col: INK }); if (!done) text(x, BRIEF[id], 385, y1 + 9.5, { col: SOFT, align: 'right' }); }
          if (T && done) text(x, `${R.office.show(probe(c, id).year * 100, 1)}%`, 384, y1 + (h > 16 ? 8 : 9.5), { col: BLUE, align: 'right' }); K.hot.push({ x: 208, y: y1, w: 180, h, act: () => { cur = i; choose(i); } }); });
        chips(x, [[`1-${list().length}`, T ? 'RUN A TEST' : 'SAY IT'], ['UP DOWN', 'CHOOSE'], ['ENTER', T ? 'RUN' : 'THIS ONE', () => act.confirm()], ...(T ? [['N', 'NAME IT NOW', () => act.press('KeyN')]] : [])]);
      } }; return act;
  }
  function chart(x, X, Y, w, h, a, b, k) {
    const all = [a, b].filter(Boolean), hi = Math.max(...all.map(q => Math.max(...q.curve))), lo = Math.min(...all.map(q => Math.min(...q.curve))), draw = (q, col, n) => { x.strokeStyle = col; x.lineWidth = 1.2; x.beginPath(); const N = q.curve.length, step = Math.max(1, Math.floor(N / 90)); for (let i = 0; i < N * n; i += step) { const px = X + 2 + (w - 60) * i / (N - 1), py = Y + h - 3 - (h - 6) * (q.curve[i] - lo) / (hi - lo || 1); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); };
    rect(x, '#fffdf6', X, Y, w, h); rect(x, '#d9c79a', X, Y + h - 1, w, 1); draw(a, '#3a7a5a', 1); if (b) draw(b, '#c02a4a', k); const yr = q => `${R.office.show(q.year * 100, 1)}% A YEAR`; text(x, yr(a), X + w - 2, Y + 11, { col: '#1a6a4a', align: 'right' }); if (b) { text(x, yr(b), X + w - 2, Y + 21, { col: RED, align: 'right' }); if (b.test === 'tried') text(x, `LUCK: ${R.office.show(b.luck * 100, 1)}%`, X + w - 2, Y + 30, { col: SOFT, align: 'right' }); else text(x, 'AFTER THE TEST', X + w - 2, Y + 30, { col: SOFT, align: 'right' }); }
  }

  // ---------- 5. THE CHAT
  function chatRound(end) {
    const set = R.chatSet(f, place.log.filter(e => e.r !== 'chat'), place.seed, ctx.save.data.rooms.crash?.answer); let i = place.item || 0, part = place.part || 0, cur = -1, got = null, left = 50, age = 0, q = null; const secs = 50;
    const open = () => { got = null; cur = -1; age = 0; left = place.left || secs; place.left = 0; if (i >= set.length) return end(); q = set[i]; at01(i / set.length); sfx('paper'); K.hush(); if (part === 1) { q = q.quiz; } K.say(0, part === 1 ? 'Go on.' : i === set.length - 1 ? 'Last one.' : i ? 'Tell me this.' : 'So.'); };
    const next = () => { if (part === 0 && set[i].quiz) part = 1; else { part = 0; i++; } store({ part, item: i }); open(); };
    const say1 = p => { got = p || ['', 0]; age = 0; const src = set[i], half = src.quiz ? { w: 0.1 } : {}; wrote({ ...R.noteChat(part ? { ...src.quiz, id: 'crash' } : src, p, part ? 'quiz' : ''), ...half }, i); if (!p) { sfx('bell'); K.feel(-0.25); } else sfx('jab', { vol: 0.5 }); nodAt(got[1]); };
    const told = () => !part && q?.told, act = { id: 'chat', view: HIGH, get state() { return { q, i, part, set, got }; }, get left() { return got ? 0 : left; }, start: open,
      confirm() { if (got) return age > 0.4 ? K.checkNerve(next) : 0; if (told()) { got = ['', 1]; age = 0; wrote(R.noteStory(), i); sfx('hook', { vol: 0.5 }); return nodAt(1); } if (cur < 0) return sfx('whiff', { vol: 0.3 }); say1(q.picks[cur]); },
      press(c, rep) { if (got || told()) return true; const d = /^(?:Digit|Numpad)([1-4])$/.exec(c), mv = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[c]; if (d && !rep && q.picks[d[1] - 1]) { cur = d[1] - 1; say1(q.picks[cur]); } else if (mv) { cur = clamp(cur < 0 ? 0 : cur + mv, 0, q.picks.length - 1); sfx('move'); } return !!(d || mv); },
      update(dt) { age += dt; if (got) { if (age > 2 && !K.talk?.hold) K.checkNerve(next); return; } if (told()) return; const was = Math.ceil(left); left -= dt; if (left < 6 && Math.ceil(left) !== was && left > 0) sfx('tick', { vol: 0.8 }); if (left <= 0) say1(null); },
      draw(x) {
        if (!q) return; const rows = wrap(q.ask, 374), boxes = told() ? [] : q.picks.map(p => wrap(p[0], 352, 'cap').slice(0, 2)), hs = boxes.map(b => (b.length > 1 ? 22 : 14)), note = q.note ? 10 : 0, H = 20 + note + rows.length * 11 + (told() ? 78 : hs.reduce((a, b) => a + b, 0) + 4), Y = 202 - H; ticket(x, 6, Y, 388, H, { head: `THE CHAT: ${i + 1} OF ${set.length}`, headCol: f.dark, perf: 'b' }); if (!got && !told()) K.clock(x, left, secs); rows.forEach((l, z) => text(x, l, 13, Y + 23 + z * 11, { f: 'txt', col: INK })); let y = Y + 17 + note + rows.length * 11; if (note) text(x, q.note, 13, y - 2, { col: BLUE });
        if (told()) { text(x, 'YOUR OWN 60 SECONDS, FROM THE CRASH ROOM:', 13, y + 9, { col: SOFT }); q.told.slice(0, 4).forEach((s, z) => { const l = wrap(s, 362, 'cap'); text(x, `${z + 1}  ${l[0]}${l.length > 1 ? ' ...' : ''}`, 13, y + 24 + z * 13, { col: BLUE }); }); return chips(x, [['ENTER', got ? 'GO ON' : 'TELL IT', () => act.confirm()]]); }
        boxes.forEach((b, z) => { const sel = z === cur && !got, mine = got && got === q.picks[z], h = hs[z]; rect(x, sel ? '#d8324a' : '#8c7a58', 11, y, 378, h - 1.5); rect(x, mine ? '#ffe9b0' : sel ? '#fff6dc' : '#fffaf0', 12, y + 1, 376, h - 3.5); rect(x, INK, 12, y + 1, 11, h - 3.5); text(x, String(z + 1), 15, y + h / 2 + 2.5, { col: '#ffcf4a' }); b.forEach((l, n) => text(x, l, 27, y + 9.5 + n * 9, { col: got && !mine ? '#8c7a58' : INK })); K.hot.push({ x: 11, y, w: 378, h, act: () => { if (!got) { cur = z; say1(q.picks[z]); } } }); y += h; });
        chips(x, got ? [['ENTER', 'GO ON', () => act.confirm()]] : [[`1-${q.picks.length}`, 'SAY IT'], ['UP DOWN', 'CHOOSE'], ['ENTER', 'SAY THIS ONE', () => act.confirm()]]);
      } }; return act;
  }

  // ---------- the five rounds. Three of them are the Office's own, with our questions and our pen
  function makeRound(r, end) {
    const from = place.item || 0, left = place.left || 0; place.left = 0;
    if (r === 'numbers') { const set = R.numbersSet(f, place.seed); return K.rounds.sums(10, end, { set, from, left, done(i, res) { const e = R.noteNumber(f, set[i], res); wrote(e, i + 1); at01((i + 1) / 10); nodAt(e.s); } }); }
    if (r === 'talk') { const p = R.talkProblem(f, place.seed, place.avoid); return K.rounds.talk(1, end, { p, from, left, done(i, res) { const e = R.noteTalk(p, i, res); wrote(e, i + 1); at01((i + 1) / 5); nodAt(e.s); } }); }
    if (r === 'market') {
      const m = R.marketDay(f, place.seed), fills = [...(place.fills || [])];
      return K.rounds.market(1, end, { r: m, from, left, fills, fee: m.fee, ask: i => ['Make me a market.', 'New client. New price.', 'Another one on the line.', "Something changed. New price.", 'Last client of the day.'][i], trade: (i, b, a, n) => R.trade(m, i, b, a, n), settle: z => R.settle(z, m.final, m.fee),
        done(i, quote, t, q) { const e = R.noteQuote(m, i, quote, t, q); wrote(e, i + 1, { fills: [...(place.fills || []), ...(t?.side ? [{ side: t.side, lots: t.lots, price: t.side > 0 ? quote.ask : quote.bid }] : [])] }); at01((i + 1) / 5); const w = person1('market'); if (w.face === 'open') K.team[0].face(e.s >= 0.65 ? 'grin' : 'worry', 1.4); },
        last: pnl => `It was ${m.final}. You ${pnl > 0.01 ? `made ${num(pnl)}` : pnl < -0.01 ? `lost ${num(-pnl)}` : 'came out flat'}. That is luck and price together.`,
        side(x, g, q, z) { const s = m.stages[g.n]; text(x, `CLIENT: ${s.who.name}. PEEKED ${s.who.odds}`, 14, 154, { col: s.peek > 0.5 ? RED : BLUE }); text(x, `AT MOST ${s.limit} WIDE`, 258, 162, { col: SOFT }); text(x, `NO DEAL PAST ${num(s.gone)} FROM FAIR`, 258, 173, { col: BLUE }); text(x, q ? `YOU ${q > 0 ? 'HOLD' : 'OWE'} ${Math.abs(q)}: CHARGE ${num(m.fee * q * q)}` : `HOLDING 3 WOULD COST ${num(m.fee * 9)}`, 258, 184, { col: q ? RED : INK }); text(x, z.length ? z.slice(-1).map(y => `LAST: ${y.side > 0 ? 'SOLD' : 'BOUGHT'} ${y.lots} AT ${num(y.price)}`)[0] : 'NO TRADES YET', 258, 195, { col: SOFT }); } });
    }
    if (r === 'pick') { const k = R.pickRound(f, place.seed, place.lastPick); if (k.kind === 'case') return caseRound(k, end); const bets = k.kind === 'bets', lower = s => s.toLowerCase().replace(/(^|[.?!] )([a-z])/g, (_, p, q) => p + q.toUpperCase()), pays = ([p, q]) => `It pays ${p} to ${q}: win ${p} for every ${q} you bet.`;
      const set = bets ? k.bets.map(b => ({ q: `${lower(b.text)}. ${pays(b.odds)} What % of your purse?`, answer: 0, tol: 0, noSlash: true, secs: 45 })) : k.asks.map(a => ({ ...a, secs: 60 }));
      return K.rounds.sums(5, end, { set, from, left, title: R.PICKS[k.kind].name, done(i, res) { const e = bets ? R.noteBet(k.bets[i], Number.isFinite(res.v) && res.s ? res.v / 100 : NaN) : R.noteChain(k.asks[i], i, res); wrote(e, i + 1); at01((i + 1) / 5); nodAt(e.s); } }); }
    return chatRound(end);
  }
  const intro = r => { const w = person1(r), k = r === 'pick' ? R.pickRound(f, place.seed, place.lastPick).kind : r; return [[0, w.hi], ...RULES[k](f).map(s => [0, s])]; };
  function goRound() {
    round = R.ROUNDS[place.round]; if (!round) return finish(); K.seat([{ build: () => build(person1(round)) }]); showHall(false); at01((place.item || 0) / (round === 'numbers' ? 10 : 5)); const again = (place.item || 0) > 0 || place.asked || place.part, k = round === 'pick' ? R.PICKS[R.pickRound(f, place.seed, place.lastPick).kind] : null;
    K.setAct({ id: 'intro', view: CLOSE, update() {}, confirm() {}, press: () => false, draw(x) { ticket(x, 80, 128, 240, k ? 58 : 46, { head: `ROUND ${place.round + 1} OF 5`, headCol: f.dark }); text(x, R.NAMES[round], 200, 160, { f: 'big', align: 'center', col: INK }); if (k) text(x, `DRAWN FOR TODAY: ${k.name}`, 200, 176, { align: 'center', col: RED }); } });
    K.script(again ? [[0, 'You are back. We kept your chair. Same question.']] : intro(round), () => { const a = makeRound(round, () => { K.hush(); store({ round: place.round + 1, item: 0, left: 0, part: 0, asked: undefined, said: undefined, used: undefined }); if (place.round >= 5) finish(); else corridor(); }); K.setAct(a); a.start(); });
  }

  // ---------- between rounds: a corridor, one line you were not meant to hear, a breath, a biscuit
  function corridor() {
    const n = place.round, first = n === 0 && !place.log.length, prev = n ? R.HOURS[R.ROUNDS[n - 1]][1] : R.ARRIVE, till = R.HOURS[R.ROUNDS[n]][0], line = GOSSIP[Math.max(0, n - 1)][(place.seed + n) % 4]; let age = 0, ate = false, breath = 0; round = null; showHall(true); setTime(first ? R.ARRIVE : prev + 4); if (n) sfx('door'); K.hush();
    const act = { id: 'corridor', view: HALLWAY, bare: true, get state() { return { line, n }; },
      confirm() { if (age < 0.6) return; sfx('confirm'); if (first && !mem().warm) return warmUp(); goRound(); },
      press(c) { if (first && age > 0.6 && (c === 'KeyP' || c === 'KeyX')) { sfx('confirm'); if (c === 'KeyP') warmUp(); else { keep({ warm: 1 }); goRound(); } return true; } if (c === 'KeyB' && !ate && !first) { ate = true; biscuit = 1.6; sfx('chips', { vol: 0.5 }); sfx('coin', { vol: 0.2 }); K.feel(0.25); K.you.face('grin', 1.6); return true; } return c === 'KeyB'; },
      update(dt) { age += dt; breath += dt; setTime(lerp(first ? R.ARRIVE : prev + 4, till - 3, clamp(age / 24))); },
      draw(x) {
        tape(x, R.clockText(now), 392, 8, { align: 'right', col: '#ffcf4a', h: 14 }); tape(x, f.name, 8, 8, { col: f.col, h: 14 });
        if (first) { ticket(x, 168, 62, 226, 138, { head: 'RECEPTION', headCol: f.dark }); let y = 86; for (const s of ['Five rounds, five people. Nobody will say how you did, so watch their faces. The letter says it all.', 'COMPOSURE drops when a clock runs out. A biscuit helps. It never changes a mark.']) { for (const l of wrap(s, 210)) { text(x, l, 176, y, { f: 'txt', col: INK }); y += 11; } y += 4; } text(x, `TO PASS: ${f.bar} OUT OF 100. WE CALL IT THE BAR.`, 176, 180, { col: RED }); text(x, `AND NO ROUND UNDER ${f.floor}.`, 176, 191, { col: RED }); }
        else { const rows = wrap(line, 200), w = Math.max(...rows.map(l => width(l, 'txt'))) + 16, X = Math.min(206, 392 - w); if (age > 0.5) { rect(x, '#2a2030', X - 1, 41, w + 2, rows.length * 11 + 14); rect(x, '#fffaf0', X, 42, w, rows.length * 11 + 12); rect(x, '#fffaf0', X + 14, 42 + rows.length * 11 + 12, 6, 5); rows.forEach((l, i) => text(x, l, X + 8, 54 + i * 11, { f: 'txt', col: '#4a3a5a' })); text(x, 'OVERHEARD', X + 2, 38, { col: '#fff', out: '#120c1c' }); }
          const b = (Math.sin(breath * 1.05 - 1.57) + 1) / 2, up = Math.cos(breath * 1.05 - 1.57) > 0; dark(x, 6, 178, 118, 20); rect(x, '#2a2338', 11, 190, 108, 4); rect(x, f.col, 11, 190, 108 * b, 4); text(x, up ? 'BREATHE IN' : 'AND OUT', 11, 187, { col: '#fff' }); text(x, `${n} DONE, ${5 - n} TO GO`, 119, 187, { col: '#d9cfee', align: 'right' }); }
        chips(x, [['ENTER', first ? (mem().warm ? 'GO IN' : 'PRACTISE FIRST: 2 MINUTES') : `ROUND ${n + 1}: ${R.NAMES[R.ROUNDS[n]]}`, () => act.confirm()], ...(first ? [mem().warm ? ['P', 'PRACTISE', () => act.press('KeyP')] : ['X', 'STRAIGHT IN', () => act.press('KeyX')]] : [['B', ate ? 'NICE. CUSTARD CREAM' : 'TAKE A BISCUIT', () => act.press('KeyB')]]), ['Q', 'MENU']]);
      } }; K.setAct(act);
  }

  // ---------- before the first day: one price, no marks, and what the best one was. Too tight is how most first days go wrong
  function warmUp(seed = K.newSeed()) {
    const m = R.practiceMarket(f, seed), s = m.stages[0]; let got = null; keep({ warm: 1 }); round = null; showHall(false); K.seat([{ build: () => build(person1('market')) }]); K.hush(); K.say(0, 'Between us. A warm-up, before they come in.');
    const card = (id, head, body, keys, more) => { let age = 0; const act = { id, view: HIGH, bare: true, get state() { return { m, got }; }, update(dt) { age += dt; }, confirm() { if (age > (got ? 1 : 0.4)) keys[0][2](); }, press(c) { const k = keys.find(([q]) => c === `Key${q}`); if (k && age > 0.4) k[2](); return !!k; }, draw(x) { ticket(x, 14, 40, 372, 160, { head, headCol: f.dark, perf: 'b' }); body(x, 66, age); chips(x, keys); more?.(x); } }; return act; };
    const row = (x, y, n, a, b) => { text(x, String(n), 24, y + 6, { f: 'big', col: RED }); text(x, a, 42, y, { col: BLUE }); let z = y + 11; for (const l of wrap(b, 330)) { text(x, l, 42, z, { f: 'txt', col: INK }); z += 11; } return z + 5; };
    const go = () => { sfx('confirm'); const a = K.rounds.market(1, tell, { r: m, from: 0, left: 0, fills: [], fee: m.fee, ask: () => 'Make me a market.', trade: (i, b, a1, n) => R.trade(m, i, b, a1, n), settle: z => R.settle(z, m.final, m.fee), done(i, quote, t) { got = { quote, t, e: R.noteQuote(m, 0, quote, t, 0), j: quote && R.judge(s, quote.bid, quote.ask, quote.lots, 0) }; }, last: pnl => `It was ${m.final}. ${pnl > 0.01 ? `You made ${num(pnl)}` : pnl < -0.01 ? `You lost ${num(-pnl)}` : 'No money moved'}. One price is luck. Look at the price instead.`,
      side(x) { text(x, `CLIENT: ${s.who.name}. PEEKED ${s.who.odds}`, 14, 154, { col: RED }); text(x, `AT MOST ${s.limit} WIDE`, 258, 162, { col: SOFT }); text(x, `NO DEAL PAST ${num(s.gone)} FROM FAIR`, 258, 173, { col: BLUE }); text(x, 'PRACTICE. NO MARKS KEPT', 258, 195, { col: SOFT }); } }); K.setAct(a); a.start(); };
    const tell = () => { K.hush(); sfx('paper'); const { quote, e, j } = got || {}, mark = Math.round((e?.s || 0) * 100); K.setAct(card('told', 'HOW THAT PRICE WOULD MARK', (x, y, age) => {
      text(x, String(mark), 372, y + 12, { f: 'big', scale: 2, col: mark >= 65 ? GREEN : RED, align: 'right' }); text(x, 'OUT OF 100', 372, y + 24, { col: SOFT, align: 'right' }); [['YOU', quote ? `${num(quote.bid)} at ${num(quote.ask)}, for ${quote.lots}` : "no price", mark >= 65 ? GREEN : RED], ['BEST', e.right, GREEN]].forEach(([a, b, c], n) => { text(x, a, 24, y + n * 14, { col: SOFT }); text(x, b, 58, y + n * 14, { f: 'txt', col: c }); });
      if (j) widths(x, 24, y + 36, 340, j, quote, age); let z = y + 92; for (const l of wrap(e.why, 344).slice(0, 4)) { text(x, l, 24, z, { f: 'txt', col: INK }); z += 11; } }, [['ENTER', 'GO IN', () => { K.hush(); K.fresh(0.8); sfx('confirm'); place.nerve = 0.8; goRound(); }], ['P', 'ONE MORE', () => { K.fresh(0.8); warmUp(); }]])); };
    K.setAct(card('warm', 'TWO MINUTES, ONE PRICE', (x, y) => { y = row(x, y - 2, 1, 'FAIR FIRST', 'Add what you can see. Average what you cannot. That is the middle of your price.'); y = row(x, y, 2, 'THEN ASK WHO IS ASKING', `This one has peeked ${s.who.say}. They trade when you are wrong, so leave room: go WIDER than feels polite.`); row(x, y, 3, 'THEN HOW MANY', 'The more they may know, the fewer lots you show.'); }, [['ENTER', 'MAKE A PRICE', go], ['X', 'STRAIGHT IN', () => { K.hush(); sfx('confirm'); goRound(); }]]));
  }
  /** Every price on one line: fair in the middle, yours above, the best below. */
  function widths(x, X, Y, w, j, quote, age) {
    const lo = Math.min(j.bid, quote.bid, j.fair) - 1, hi = Math.max(j.ask, quote.ask, j.fair) + 1, at = v => X + 34 + (w - 34) * (v - lo) / (hi - lo), k = clamp(age * 2); rect(x, '#fffaf0', X + 30, Y - 2, w - 28, 36);
    [['YOU', quote.bid, quote.ask, '#d8324a'], ['BEST', j.bid, j.ask, '#1f9a62']].forEach(([s, a, b, c], n) => { const m = (a + b) / 2, y = Y + 2 + n * 16; text(x, s, X, y + 8, { col: SOFT }); rect(x, c, at(lerp(m, a, k)), y, at(lerp(m, b, k)) - at(lerp(m, a, k)), 10); text(x, `${num(b - a)} WIDE`, at(m), y + 8, { col: '#fff', align: 'center', out: c }); }); rect(x, INK, at(j.fair) - 0.5, Y - 4, 1.5, 40); text(x, 'FAIR', at(j.fair), Y + 44, { col: INK, align: 'center' });
  }

  // ---------- five o'clock
  function finish() {
    const L = R.writeLetter(f, place.log, night), pay = R.payFor(L.total, L.result), before = mem(), won = L.result === 'hired', firstWin = won && !R.wonTier(before, f.tier), log = place.log, kind = R.pickRound(f, place.seed, place.lastPick), next = R.FIRMS[f.tier + 1]; L.xp = pay.xp;
    const skills = { mental: L.marks.numbers, prob: L.marks.talk, market: L.marks.market, [{ bets: 'bets', chain: 'options', case: 'stats' }[kind.kind]]: L.marks.pick }, talkId = R.talkProblem(f, place.seed, place.avoid).id;
    place = null; me.on = false; keep({ place: null, train: won ? before.train || null : R.trainFor(f, log, L), tries: { ...before.tries, [f.id]: night }, days: (before.days || 0) + 1, offers: won ? { ...before.offers, [f.id]: (before.offers?.[f.id] || 0) + 1 } : before.offers || {}, best: { ...before.best, [f.id]: Math.max(before.best?.[f.id] || 0, L.total) }, letters: [L, ...letters()].slice(0, 9), plan: L.plan, talks: [talkId, ...(before.talks || [])].slice(0, 5), lastPick: kind.kind });
    ctx.record({ ...pay, won, skill: Object.fromEntries(Object.entries(skills).map(([k, v]) => [k, v / 100])), best: { [`day_${f.id}`]: L.total }, say: firstWin ? (next ? `An offer from ${f.name}! ${R.doorAt(mem(), f.tier + 1).name} will see you now.` : `An offer from ${f.name}. That is all three.`) : null });
    for (const m of R.missesOf(log)) ctx.miss?.(m);
    round = null; setTime(R.HOME); K.seat([{ build: () => build(PEOPLE[f.id][4]) }]); showHall(false); const p = K.team[0]; p.face(won ? 'grin' : 'idle', 6); if (won) { p.pose('cheer', 8); K.you.pose('cheer', 8); } sfx('paper'); if (won) { sfx('offer'); sfx('crowdUp', { vol: 0.35 }); } else if (L.result === 'rejected') sfx('reject'); K.setAct(letterAct(L, () => ctx.go('office', { at: 'day' })));
  }
  /** Every mark of the day: a box for each thing you did, as wide as it counts, then the five prices one by one. */
  function marksPage(x, Y, L, F) {
    const X = 128, W = 210; R.ROUNDS.forEach((r, n) => {
      const y = Y + 18 + n * 13; let X1 = X; text(x, R.NAMES[r], 30, y + 9, { col: INK }); const all = L.boxes[r], tot = all.reduce((a, b) => a + b[1], 0) || 1;
      for (const [m, w] of all) { const wide = W * w / Math.max(1, tot); rect(x, m >= 65 ? '#1f7a50' : m >= 30 ? '#b06a10' : '#b01f36', X1, y, wide - 1.5, 11); if (wide > 15) text(x, String(m), X1 + wide / 2 - 0.5, y + 9, { align: 'center', col: '#fff' }); X1 += wide; } text(x, String(L.marks[r]), 370, y + 9, { col: L.marks[r] < F.floor ? RED : INK, align: 'right' });
    });
    text(x, 'A WIDER BOX COUNTS FOR MORE.', 30, Y + 93, { col: SOFT }); if (L.boxes.numbers.length) text(x, `NUMBERS: ${Math.round(100 - F.quick * 100)} FOR RIGHT, ${Math.round(F.quick * 100)} FOR QUICK.`, 370, Y + 93, { col: SOFT, align: 'right' });
    rect(x, 'rgba(120,90,40,.3)', 28, Y + 98, 344, 1); [['YOUR FIVE PRICES', 30], ['BEST', 136], ['WHAT WE WROTE', 238]].forEach(([s, a]) => text(x, s, a, Y + 109, { col: BLUE })); text(x, 'MARK', 370, Y + 109, { col: BLUE, align: 'right' });
    L.rows.forEach(([a, b, c, m], n) => { const y = Y + 121 + n * 11.5; text(x, a, 30, y, { col: INK }); text(x, b, 136, y, { col: GREEN }); text(x, c, 238, y, { col: m >= 65 ? GREEN : RED }); text(x, String(m), 370, y, { col: INK, align: 'right' }); }); text(x, 'EACH PRICE: 30 FOR THE MIDDLE, 70 FOR THE ROOM AND THE SIZE.', 30, Y + 189, { col: SOFT });
  }
  function letterAct(L, after) {
    const F = R.firmOf(L.firm); let page = 0, age = 0, turned = 0; const PAGES = L.boxes ? ['answer', 'marks', 'saw', 'plan'] : ['answer', 'saw', 'plan'], pages = PAGES.length, HEADS = { answer: 'OUR ANSWER', marks: 'EVERY MARK', saw: 'WHAT WE SAW', plan: 'WHAT TO PRACTISE' }, canTrain = () => { const t = mem().train; return !!t && !t.done && t.firm === L.firm && t.night === L.night && L.result !== 'hired'; }, toVega = () => { if (!canTrain() || age < 0.5) return false; sfx('confirm'); ctx.go('corner', { train: 1 }); return true; }, visit = n => { const d = L.plan[n]; if (!d || PAGES[page] !== 'plan' || age < 0.5) return false; sfx('confirm'); ctx.go(d.screen, d.args); return true; }, turn = n => { const z = clamp(page + n, 0, pages - 1); if (z !== page) { page = z; turned = 0; sfx('paper'); } };
    const act = { id: 'letter', view: ROOMY, bare: true, get state() { return { L, page, name: PAGES[page] }; }, confirm() { if (age < 0.5) return; if (page < pages - 1) return turn(1); if (toVega()) return; sfx('confirm'); after(); }, press(c, rep) { const s = { ArrowRight: 1, ArrowDown: 1, KeyD: 1, KeyS: 1, ArrowLeft: -1, ArrowUp: -1, KeyA: -1, KeyW: -1 }[c], d = /^(?:Digit|Numpad)([1-3])$/.exec(c); if (s) turn(s); return !!s || !!(c === 'KeyV' && !rep && toVega()) || !!(d && !rep && visit(d[1] - 1)); }, back() { if (age > 0.5) { sfx('back'); after(); } return true; }, update(dt) { age += dt; turned += dt; },
      draw(x) {
        rect(x, 'rgba(10,8,24,.5)', 0, 0, 400, 225); const Y = Math.round(lerp(230, 5, 1 - Math.exp(-9 * age))), [stamp, col] = VERDICTS[L.result]; ticket(x, 20, Y, 360, 196, { head: `${F.name}: ${HEADS[PAGES[page]]}`, headCol: F.dark }); text(x, `${page + 1} OF ${pages}`, 372, Y + 9, { col: C.paper, align: 'right' });
        if (PAGES[page] === 'answer') {
          const W = width(stamp, 'big') + 18; let y = Y + 27; const top = L.result === 'hired' ? 'Dear Tick, we would like you to start on Monday.' : L.result === 'waiting' ? 'Dear Tick, you are on our list. It is a short one, and you are near the top.' : 'Dear Tick, not this time. Here is exactly why.'; for (const l of [...wrap(top, 330 - W), ...L.reasons.flatMap(s => wrap(s, 330 - W))]) { text(x, l, 30, y, { f: 'txt', col: INK }); y += 11; }
          if (age > 0.5) { rect(x, col, 370 - W, Y + 19, W, 27); rect(x, C.paper, 372 - W, Y + 21, W - 4, 23); text(x, stamp, 379 - W, Y + 38, { f: 'big', col }); if (L.xp) text(x, `+${L.xp} XP`, 370, Y + 58, { align: 'right', col: '#a8641a' }); }
          const top1 = Math.max(y + 2, Y + 74), X = 146, w = 176, px = v => X + w * v / 100, bar1 = (name, v, bar, b, n, note) => { const yy = top1 + n * 15; text(x, name, 30, yy + 8, { col: INK }); rect(x, '#cdb98c', X, yy + 1, w, 8); rect(x, v >= bar ? '#1f9a62' : v >= b ? '#e8921a' : '#d8324a', X, yy + 1, w * v / 100 * clamp((age - 0.4) * 1.6), 8); rect(x, bar === b ? '#23407a' : INK, px(b), yy - 1, 1.5, 12); if (bar !== b) rect(x, '#23407a', px(bar), yy - 1, 1.5, 12); text(x, String(v), 328, yy + 8, { col: v < b ? RED : INK }); text(x, note, 372, yy + 8, { col: SOFT, align: 'right' }); };
          R.ROUNDS.forEach((r, n) => bar1(R.NAMES[r], L.marks[r], F.bar, F.floor, n, `x ${F.weight[r]}%`)); bar1('ALL TOGETHER', L.total, F.bar, F.bar, 5, 'TOTAL'); text(x, `BLACK LINE: THE FLOOR, ${F.floor}. BLUE LINE: THE BAR, ${F.bar}, FOR THE TOTAL.`, 30, Math.min(Y + 190, top1 + 102), { col: SOFT });
        } else if (PAGES[page] === 'marks') marksPage(x, Y, L, F);
        else if (PAGES[page] === 'saw') [[L.won, 'IT WON YOU THE MOST', GREEN, 'won'], [L.cost, 'IT COST YOU THE MOST', RED, 'cost']].forEach(([m, head, c, k], n) => {
          let y = Y + 25 + n * 86; if (n) rect(x, 'rgba(120,90,40,.3)', 28, y - 9, 344, 1); text(x, head, 30, y, { col: c }); if (!m) return void text(x, n ? 'Nothing cost you much today. Truly.' : 'No single thing stood out today.', 30, y + 13, { f: 'txt', col: INK }); text(x, `${R.NAMES[m.r]}: ${m.points} POINT${m.points === 1 ? '' : 'S'}`, 370, y, { col: SOFT, align: 'right' }); y += 12;
          for (const l of wrap(m.did, 340).slice(0, 3)) { text(x, l, 30, y, { f: 'txt', col: INK }); y += 11; } const good = n && m.right ? `Right: ${m.right}${/[.?!]$/.test(m.right) ? '' : '.'}` : ''; for (const l of good ? wrap(good, 340, 'cap').slice(0, 2) : []) { text(x, l, 30, y - 1, { col: GREEN }); y += 10; } for (const l of wrap(m.why === `It is ${m.right}.` ? '' : m.why || '', 340, 'cap').slice(0, 3)) { text(x, l, 30, y - 1, { col: '#6a4a2a' }); y += 9.5; }
        });
        else { let y = Y + 26; for (const l of wrap(L.result === 'hired' ? 'You start on Monday. Until then, the smallest cracks:' : 'In this order. It is what cost you the most, not what we like best.', 340)) { text(x, l, 30, y, { f: 'txt', col: INK }); y += 11; } y += 4; L.plan.forEach((p, n) => { rect(x, '#8c7a58', 28, y, 344, 30); rect(x, '#fffaf0', 29, y + 1, 342, 28); text(x, String(n + 1), 36, y + 20, { f: 'big', col: RED }); text(x, p.go, 54, y + 12, { col: BLUE }); text(x, p.what, 54, y + 24, { f: 'txt', col: INK }); K.hot.push({ x: 28, y, w: 344, h: 30, act: () => visit(n) }); y += 34; }); text(x, 'THIS LETTER IS KEPT IN THE OFFICE, UNDER THE FULL DAY.', 30, Y + 178, { col: SOFT }); text(x, canTrain() ? `TRAIN ${R.NAMES[mem().train.round]} WITH VEGA, AND ANOTHER FIRM WILL SEE YOU.` : `${F.name} WILL SEE YOU AGAIN AFTER 5 IN THE MORNING.`, 30, Y + 189, { col: canTrain() ? RED : SOFT }); }
        chips(x, [['LEFT RIGHT', 'TURN'], ...(PAGES[page] === 'plan' ? [[L.plan.length > 1 ? `1-${L.plan.length}` : '1', 'GO AND PRACTISE IT']] : []), ...(canTrain() && page < pages - 1 ? [['V', 'TO VEGA', toVega]] : []), ['ENTER', page < pages - 1 ? 'NEXT PAGE' : canTrain() ? 'TO VEGA' : 'DONE', () => act.confirm()]]);
      } }; return act;
  }

  // ---------- the choice of firm, at the Office desk at 2am
  function boardAct(at0 = 0) {
    const doors = () => R.FIRMS.map((_, i) => R.doorAt(mem(), i)), canTrain = () => { const t = mem().train; return !!t && !t.done && t.night === night && t.firm === doors()[cur].id; }; let cur = at0, nag = '', nagAt = 0, reading = -1; const go = () => { const F = doors()[cur], s = R.stateOf(mem(), F.id, night); if (s === 'shut') { nag = `They only see people with an offer from ${doors()[cur - 1].name}.`; nagAt = 4; return sfx('whiff'); } if (s === 'done' && canTrain()) { sfx('confirm'); return ctx.go('corner', { train: 1 }); } if (s === 'done') { nag = 'One go a night. They will see you again after 5 in the morning.'; nagAt = 4; return sfx('whiff'); } sfx('confirm'); ctx.go('office', { day: F.id }); };
    const list = { id: 'letters', bare: true, view: ROOMY, update() {}, back() { sfx('back'); K.setAct(act); return true; }, confirm() { const L = letters()[reading]; if (L) { sfx('paper'); K.setAct(letterAct(L, () => K.setAct(list))); } }, press(c) { const mv = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[c]; if (mv) { reading = clamp(reading + mv, 0, letters().length - 1); sfx('move'); } return !!mv; },
      draw(x) { rect(x, 'rgba(10,8,24,.5)', 0, 0, 400, 225); ticket(x, 60, 14, 280, 34 + letters().length * 17, { head: 'YOUR LETTERS', headCol: '#3a3f6a' }); letters().forEach((L, i) => { const y = 34 + i * 17, [s, col] = VERDICTS[L.result]; if (i === reading) rect(x, '#ffe08a', 64, y - 2, 272, 15); text(x, R.firmOf(L.firm).name, 70, y + 9, { col: INK }); text(x, L.night.slice(5).split('-').reverse().join('/'), 194, y + 9, { col: SOFT }); text(x, s, 228, y + 9, { col }); text(x, String(L.total), 330, y + 9, { col: INK, align: 'right' }); K.hot.push({ x: 64, y: y - 2, w: 272, h: 16, act() { reading = i; list.confirm(); } }); }); chips(x, [['UP DOWN', 'LETTER'], ['ENTER', 'READ', () => list.confirm()], ['Q', 'BACK', () => list.back()]]); } };
    const act = { id: 'board', bare: true, view: BOARD, get state() { return { cur }; }, update(dt) { nagAt = Math.max(0, nagAt - dt); }, confirm: go, back() { sfx('back'); K.toMenu(); return true; },
      press(c) { const mv = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[c], d = /^(?:Digit|Numpad)([123])$/.exec(c); if (mv) { cur = (cur + mv + 3) % 3; sfx('move'); } else if (d) { cur = d[1] - 1; go(); } else if (c === 'KeyL' && letters().length) { reading = 0; sfx('paper'); K.setAct(list); } else return false; return true; },
      draw(x) {
        text(x, 'THE FULL DAY', 8, 18, { f: 'big', col: ['#fff6d8', '#ffd45a', '#ff9a3a'], out: '#141030' }); wrap(nagAt > 0 ? nag : 'Nine to five at another firm. Five rounds, no hints. If they say no, Vega trains you, and another firm will see you. Leave half way if you must: the chair waits all night.', 384).forEach((l, i) => text(x, l, 8, 30 + i * 11, { f: 'txt', col: nagAt > 0 ? '#ffe08a' : '#fff', out: '#141030' }));
        doors().forEach((F, i) => { const s = R.stateOf(mem(), F.id, night), sel = i === cur, X = 5 + i * 131.5, Y = sel ? 82 : 86, H = 116; if (sel) rect(x, F.col, X - 2, Y - 2, 131, H + 4); ticket(x, X, Y, 127, H, { head: F.name, headCol: s === 'shut' ? '#5a5668' : F.dark }); text(x, F.taste, X + 6, Y + 24, { col: RED }); let y = Y + 36; for (const l of wrap(F.line, 116, 'cap').slice(0, 4)) { text(x, l, X + 6, y, { col: INK }); y += 9.5; }
          text(x, `PASS ${F.bar}, EACH ROUND ${F.floor}+`, X + 6, Y + 80, { col: BLUE }); const top = R.ROUNDS.reduce((a, b) => (F.weight[b] > F.weight[a] ? b : a)); text(x, `MOST FOR ${top === 'talk' ? 'THINKING' : top === 'market' ? 'THE MARKET' : 'NUMBERS'}: ${F.weight[top]}%`, X + 6, Y + 91, { col: SOFT });
          const n = mem().offers?.[F.id], place1 = mem().place; text(x, s === 'shut' ? `NEEDS A ${doors()[i - 1].name.split(' ')[0]} OFFER` : s === 'on' ? `GO ON: ROUND ${Math.min(5, place1.round + 1)} OF 5` : s === 'done' && i === cur && canTrain() ? 'SEE VEGA: TRAIN FOR IT' : s === 'done' ? 'NEXT GO: TOMORROW NIGHT' : n ? 'COME BACK ANY NIGHT' : 'READY FOR YOU', X + 6, Y + 104, { col: s === 'shut' ? '#7a6a60' : s === 'done' ? SOFT : GREEN }); if (mem().best?.[F.id]) tape(x, `${n ? 'OFFER! ' : ''}BEST ${mem().best[F.id]}`, X + 124, Y + 107, { align: 'right', h: 11, pad: 4, col: n ? '#8bff9a' : '#ffcf4a' });
          K.hot.push({ x: X, y: Y, w: 127, h: H, act() { if (cur !== i) { cur = i; return sfx('move'); } go(); } }); });
        const can = R.stateOf(mem(), doors()[cur].id, night), vega = can === 'done' && canTrain(); chips(x, [['LEFT RIGHT', 'FIRM'], ...(can === 'on' || can === 'go' || vega ? [['ENTER', can === 'on' ? 'GO ON' : vega ? 'TRAIN WITH VEGA' : 'START THE DAY', go]] : []), ...(letters().length ? [['L', `LETTERS: ${letters().length}`, () => act.press('KeyL')]] : []), ['Q', 'BACK', () => act.back()]]);
      } }; return act;
  }

  const me = {
    on: false, sun: 1,
    board: () => boardAct(Math.max(0, R.FIRMS.findIndex((_, i) => R.stateOf(mem(), R.doorAt(mem(), i).id, night) === 'on'))),
    status: () => { const s = R.FIRMS.map((_, i) => R.stateOf(mem(), R.doorAt(mem(), i).id, night)); return s.includes('on') ? `GO ON: ROUND ${Math.min(5, mem().place.round + 1)}` : s.includes('go') ? `OFFERS ${offers()} OF 3` : 'NEXT: TOMORROW NIGHT'; },
    get place() { return place; }, get now() { return now; },
    begin() {
      if (!f || !['go', 'on'].includes(R.stateOf(mem(), f.id, night))) { me.sun = 1; return void setTimeout(() => ctx.go('office', { at: 'day' })); }
      clockTex = tex(64, 24, () => {}); clockTex.minFilter = THREE.LinearFilter; const t = tex(480, 168, () => {}, 20, 7); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; sky = new THREE.MeshBasicMaterial({ map: t }); const face = fitted(clockTex, 1.5); face.map = clockTex; room = buildFirm(f, sky, face); hallway = buildCorridor(f, sky, face); scene.add(room, hallway); me.on = true;
      pair = [PEOPLE[f.id][3], PEOPLE[f.id][1]].map((w, i) => { const p = build(w); p.pose('idle', 50); p.root.position.set(1.05 + i * 0.95, 0, -1.6 - i * 0.25); p.root.rotation.y = i ? -1.25 : 1.15; scene.add(p.root); return p; });
      const old = mem().place; if (old?.firm === f.id && old.night === night) place = { ...old }; else { place = { firm: f.id, night, seed: K.newSeed(), round: 0, item: 0, log: [], avoid: mem().talks || [], lastPick: mem().lastPick || null, nerve: 0.8 }; keep({ place }); }
      K.fresh(Math.max(0.45, place.nerve || 0.8)); K.seat([{ build: () => build(PEOPLE[f.id][0]) }]); if (place.round >= 5) finish(); else if ((place.item || place.asked || place.part) && place.log.length) goRound(); else corridor();
    },
    leave() { if (tuned) ctx.audio?.intensity?.(0); if (me.on && place) { const s = K.act?.left; store({ left: s > 0 && round ? Math.max(6, s) : 0, nerve: round ? K.nerve : place.nerve }); } },
    wall(x) { if (me.on) tape(x, R.clockText(now), 8, 30, { col: now > 960 ? '#b8a8ff' : '#ffcf4a', h: 12, pad: 4 }); },
    update(dt, t, beat) {
      if (!room) return; if (!tuned) { tuned = true; ctx.audio?.intensity?.(tired()); ctx.audio?.music?.('day', { fade: 1.5 }); } // here and not in begin: main.js starts the Office's tune just after that
      for (const m of room.userData.move) if (room.visible) m(t); if (hallway.visible) pair.forEach((p, i) => { p.talking = K.act?.id === 'corridor' && Math.floor(t * 0.7) % 2 === i; p.update(dt, t, beat.phase); });
      if (nod) { const s = Math.sign(nod); nod -= s * dt; if (s * nod <= 0) { nod = 0; K.team[0]?.face(s > 0 ? 'grin' : 'worry', 1.3); } }
      const late = round === 'chat' ? 0.92 : 1.08; K.grade.sat = lerp(K.grade.sat ?? 1.08, late, 0.02);
    },
  };
  return me;
}
