// Everyone in the building: you at each rung of the ladder, the quant stereotypes and the staff. Recipes only: rig.js does the building.
import { THREE, V, mat, put, box, cyl, ball, gem, torus, limb, group, at, OL, tex, fitted, speckle, reseed, bake, fadeDisc } from './kit.js';
import { person, torso } from './rig.js';

const poly = (x, c, ...q) => { x.fillStyle = c; x.beginPath(); q.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.fill(); };
const dim = (c, k = -.3) => '#' + new THREE.Color(c).lerp(new THREE.Color(k < 0 ? '#1a0a1c' : '#ffffff'), Math.abs(k)).getHexString();
/** A jacket, open at the neck: shirt, lapels, buttons, pockets and either a badge or a folded handkerchief. */
const lapels = (a, b, shirt, badge, hanky) => torso((x) => {
  x.fillStyle = a; x.fillRect(0, 0, 64, 32); if (b) { x.fillStyle = b; for (let i = 0; i < 64; i += 8) x.fillRect(i, 0, 3.4, 32); }
  poly(x, shirt, [23.5, 0], [40.5, 0], [32, 21]); poly(x, dim(shirt, -.14), [24.5, 0], [29, 5], [32, 1.5], [35, 5], [39.5, 0]);
  for (const s of [-1, 1]) { const q = v => 32 + s * v; poly(x, dim(a, -.42), [q(8), 0], [q(13.4), 0], [q(12.4), 6.6], [q(9.6), 6.4], [q(10.8), 9], [q(0), 21.6]); poly(x, dim(a, .1), [q(8.6), 0], [q(12.6), 0], [q(11.8), 5.8], [q(8.8), 5.6], [q(10), 8.4], [q(1), 19.4]); x.fillStyle = dim(a, -.4); x.fillRect(q(12) - 3.4, 23, 6.8, .9); }
  x.fillStyle = dim(a, -.45); x.fillRect(31.7, 21, .7, 11); x.fillStyle = '#ffcf4a'; for (const y of [23.4, 27.4]) x.fillRect(33.2, y, 1.4, 1.4);
  if (hanky) poly(x, hanky, [41, 11], [42.4, 8], [43.4, 9.6], [44.8, 7.6], [46, 11]);
  if (badge) { x.fillStyle = dim(badge, -.5); x.fillRect(41.6, 8.4, 6.8, 5.8); x.fillStyle = badge; x.fillRect(42, 8.8, 6, 5); x.fillStyle = '#222'; x.fillRect(43, 10, 4, .8); x.fillRect(43, 11.6, 3, .8); }
});
/** A zipped or pulled-on top: ribbed neck and hem, piping down the sides. */
const vest = (a, trim, glyph) => torso((x) => { x.fillStyle = a; x.fillRect(0, 0, 64, 32); x.fillStyle = dim(a, -.25); x.fillRect(14, 0, 4, 32); x.fillRect(46, 0, 4, 32); x.fillStyle = trim; x.fillRect(15.6, 0, .9, 32); x.fillRect(47.6, 0, .9, 32); x.fillRect(0, 28.4, 64, 3.6); x.fillRect(23, 0, 18, 2.4); x.fillStyle = dim(trim, -.35); for (let i = 0; i < 64; i += 1.6) x.fillRect(i, 28.8, .5, 3.2); if (glyph) glyph(x); });
const sign = (lines, bg = '#f3e6c4', ink = '#2a2030') => fitted(tex(48, 56, x => { x.fillStyle = bg; x.fillRect(0, 0, 48, 56); x.fillStyle = 'rgba(120,80,40,.35)'; x.fillRect(0, 0, 48, 2); x.fillRect(0, 54, 48, 2); x.fillStyle = ink; x.font = '8px Silkscreen'; x.textAlign = 'center'; lines.forEach((l, i) => x.fillText(l, 24, 14 + i * 11)); }));

/* bio: shown on the select screen. bars: three joke stats, 0 to 1. */
export const TEN = {
  tick: { name: 'TICK', role: 'THE INTERN', bio: "Hasn't slept since the assessment centre.", bars: [['SLEEP', .06], ['COFFEE', .98], ['HOPE', .7]], col: '#ffb627' },
  polly: { name: 'DR. POLLY NOMIAL', role: 'THE PHD', bio: 'Fits every point. Predicts none of them.', bars: [['THEORY', .97], ['SAMPLE', .12], ['DECIMALS', 1]], col: '#8bd43a' },
  river: { name: 'RIVER', role: 'EX-POKER PRO', bio: 'Folds twice a night and tells you about it.', bars: [['NERVE', .95], ['PATIENCE', .85], ['TILT', .3]], col: '#e2374f' },
  jack: { name: 'FLOOR JACK', role: 'OLD FLOOR TRADER', bio: 'The floor shut in 2005. Nobody told him.', bars: [['VOLUME', 1], ['TYPING', .08], ['STORIES', .95]], col: '#2fa36b' },
  nano: { name: 'NANO', role: 'LOW-LATENCY CODER', bio: 'Replied to this before you wrote it.', bars: [['SPEED', 1], ['DAYLIGHT', .04], ['PATIENCE', .1]], col: '#35e0c0' },
  max: { name: 'MAX DRAWDOWN', role: 'RISK MANAGER', bio: 'Wears a helmet to open spreadsheets.', bars: [['CAUTION', 1], ['FUN', .07], ['HELMETS', .66]], col: '#ff8a2a' },
  lemma: { name: 'LEMMA', role: 'OLYMPIAD KID', bio: 'Finished the test. Corrected the test.', bars: [['MATHS', 1], ['HEIGHT', .3], ['TACT', .1]], col: '#4a9aff' },
  cass: { name: 'CASS ANDRA', role: 'MACRO DOOMER', bio: 'Called nine of the last two crashes.', bars: [['GLOOM', 1], ['TIMING', .1], ['CHARTS', .9]], col: '#b07ad8' },
  moe: { name: 'MOON MOE', role: 'CRYPTO DEGEN', bio: 'All in. Rent is a mindset.', bars: [['LEVERAGE', 1], ['SAVINGS', .02], ['VIBES', .95]], col: '#ff3f8e' },
  lenny: { name: 'LENNY LIFT', role: 'SELL-SIDE SALES', bio: 'Remembers your birthday. Wants something.', bars: [['CHARM', .98], ['HONESTY', .15], ['LUNCHES', 1]], col: '#e8a92a' },
};
export const STAFF = { whale: { name: 'THE WHALE', role: 'IS THE MARKET', col: '#8bb4ff' }, vega: { name: 'NANA VEGA', col: '#c04a86' }, biglot: { name: 'BIG LOT', col: '#d8443c' }, dot: { name: 'DOT', col: '#6dffb0' }, gary: { name: 'GARY', col: '#8b93a8' } };
// The corporate ladder. You are always Tick, and every promotion dresses you as the cliche of the new job. need: how you get there.
// How you get each job: beat somebody (wins: { rival: times }) or, where no rival is named, earn the XP. xp also fills the bar in the hall.
// beat: somebody you must have beaten as well as earning the XP. A good player earns about 17 XP a minute, so 1500, 3600 and 7200 XP come
// after about 1.5, 3.5 and 7 hours. A job once given is stored in the save as `rank` and is never taken back, whatever these numbers say.
export const LADDER = [
  { title: 'INTERN', line: 'Nine coffees. Eight desks. One badge.', need: 'Turn up', xp: 0 },
  { title: 'ANALYST', line: 'The fleece came with the contract.', need: 'Beat Lenny', xp: 100, wins: { lenny: 1 } },
  { title: 'JUNIOR TRADER', line: "Own book. Own headset. Mum's been told.", need: 'Beat Lenny with no coach', xp: 200, wins: { lenny: 2 } },
  { title: 'TRADER', line: "Says 'flow' a lot. Wears shades indoors.", need: 'Earn 500 XP', xp: 500 },
  { title: 'SENIOR TRADER', line: 'Quarter-zip. Bike worth more than the car.', need: 'Earn 1500 XP', xp: 1500 },
  { title: 'HEAD OF DESK', line: "Braces. Hasn't opened a spreadsheet since 2019.", need: 'Earn 3600 XP', xp: 3600 },
  { title: 'PARTNER', line: 'Nobody knows what they do. Everyone stands up.', need: 'Earn 7200 XP and beat the Whale', xp: 7200, beat: { whale: 1 } },
];
/** Has this save earned the job after the one it holds? */
export const ready = d => {
  const job = LADDER[d.rank];
  const has = need => Object.entries(need || {}).every(([k, n]) => (d.wins?.[k] || 0) >= n);
  return !!job && has(job.beat) && (job.wins ? has(job.wins) : d.xp >= job.xp);
};
export const you = rank => 'you' + Math.max(1, Math.min(LADDER.length, rank));
export const who = k => k.startsWith('you') ? { name: 'TICK', role: LADDER[k.slice(3) - 1].title, col: '#ffb627' } : TEN[k] || STAFF[k];

const cup = () => group(cyl(.09, .07, .2, 8, '#fffaf0', 0, .2, .1), cyl(.095, .085, .07, 8, '#8a5a3a', 0, .2, .1), cyl(.095, .095, .03, 8, '#3a2a24', 0, .31, .1));
const R = {
  tick: { skin: '#c98a62', hair: '#2a1a14', eyes: 'dot', iris: '#6a3a1e', freckles: 1, move: { rate: 2.8, sway: .9 }, style: 'short', mouth: 'smile', bags: '#a06a54', top: '#c98a2e', hat: 'hood', hatCol: '#c98a2e', legs: '#2f4a7a', shoes: '#f4f1e8', glove: '#e2374f', x: ['bag', 'lanyard'], head: 1.05, topTex: () => torso((x) => { x.fillStyle = '#c98a2e'; x.fillRect(0, 0, 64, 32); poly(x, '#a86c1c', [23, 17], [41, 17], [45, 27], [19, 27]); poly(x, '#d99a3c', [23.6, 17.8], [40.4, 17.8], [43.8, 26.2], [20.2, 26.2]); x.fillStyle = '#8f5a14'; x.fillRect(31.7, 0, .7, 17); x.fillRect(0, 29, 64, 3); x.fillStyle = '#fffaf0'; x.fillRect(28, 0, .9, 9); x.fillRect(35.2, 0, .9, 7); x.fillRect(27.7, 9, 1.5, 1.6); x.fillRect(34.9, 7, 1.5, 1.6); }) },
  polly: { skin: '#b97a50', hair: '#2a1c22', style: 'messy', eyes: 'wide', iris: '#3a7a3a', headShape: [.95, 1.05, .95], move: { rate: 3.4, sway: 1.5, swayRate: 1.9 }, mouth: 'smile', top: '#eef3f6', legs: '#5a4634', shoes: '#8a3a4a', glove: '#8bd43a', x: ['coat', 'glasses'], lens: 1.25, frame: '#e2374f', topTex: () => torso(x => { x.fillStyle = '#eef3f6'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#23405a'; x.fillRect(20, 0, 24, 32); x.fillStyle = '#8bd43a'; let p = 0; for (let i = 0; i < 24; i++) { const y = 15 + Math.sin(i * 1.7) * 8 | 0; x.fillRect(20 + i, Math.min(p || y, y), 1, Math.abs(y - (p || y)) + 2); p = y; } x.fillStyle = '#ffcf4a'; for (let i = 0; i < 5; i++) x.fillRect(22 + i * 5, 12 + (i * 7) % 9, 2, 2); }),
    add: ({ head, r }) => head.add(limb([-.24, r * 1.0, -.16], [.3, r * 1.32, -.1], .025, .025, '#ffcf4a', 5), limb([.3, r * 1.32, -.1], [.36, r * 1.36, -.09], .025, .005, '#2a2030', 5)) },
  river: { skin: '#e0ac86', hair: '#4a3020', style: 'short', eyes: 'dot', mouth: 'smug', stubble: '#b88a68', browY: 19, move: { rate: 1.3, sway: .35, breath: .7 }, headShape: [.96, 1.04, .95], top: '#23304e', legs: '#1c1a26', shoes: '#e2374f', glove: '#1c1a26', cuff: '#e2374f', hat: 'visor', hatCol: '#2fa36b', x: ['shades', 'phones'], phoneCol: '#e2374f', topTex: () => vest('#23304e', '#e2374f', x => { x.fillStyle = '#e2374f'; for (let i = 0; i < 6; i++) x.fillRect(32 - i, 7 + i, i * 2 + 1, 1); for (let i = 0; i < 6; i++) x.fillRect(32 - (5 - i), 13 + i, (5 - i) * 2 + 1, 1); }),
    add: ({ body, head, r }) => { head.add(box(.17, .25, .02, '#fffaf0', .17, r * 1.02, r * .86, [-.2, .1, -.25]), box(.08, .08, .025, '#e2374f', .17, r * 1.02, r * .87, [-.2, .1, .5]), box(.17, .25, .02, '#fffaf0', .03, r * 1.0, r * .92, [-.2, 0, .1]), box(.07, .07, .025, '#1c1a26', .03, r * 1.02, r * .93, [-.2, 0, .8])); for (let i = 0; i < 3; i++) body.add(cyl(.07, .07, .035, 8, ['#e2374f', '#fffaf0', '#3a7ae0'][i], .27, .04 + i * .038, .1)); } },
  jack: { skin: '#e8b088', hair: '#c4582a', style: 'short', eyes: 'happy', mouth: 'grin', tache: '#c4582a', tacheBig: 1.3, wrinkles: 1, blush: '#e07a5a', browW: 3.2, pads: 1.1, headShape: [1.05, 1, .98], move: { rate: 1.8, sway: 1.7, breath: 1.4 }, looks: { idle: {}, sly: { eyes: 'dot', mouth: 'smug' }, talk: { eyes: 'dot' }, focus: { eyes: 'dot' } }, top: '#2fa36b', topTex: () => lapels('#2fa36b', '#f2d14a', '#ffffff', '#ffffff'), legs: '#3a3f55', shoes: '#4a2f22', glove: '#ff7a2f', hat: 'band', hatCol: '#ffffff', x: ['tie'], w: 1.08,
    add: ({ body, head, r }) => { for (const [i, c] of ['#fffaf0', '#f2b8b0', '#bcd9e8', '#ffe9a8'].entries()) body.add(box(.1, .2, .015, c, -.2 + i * .045, .4 + (i % 2) * .03, .25 + i * .004, [-.1, 0, .3 - i * .22])); head.add(limb([r * 1.02, .1, -.12], [r * .98, .14, .3], .022, .022, '#ffcf4a', 5), ball(.025, '#2a2030', r * .98, .14, .31, 1, 5, 4)); } },
  nano: { skin: '#6b4230', hair: '#17121a', style: 'puffs', eyes: 'fierce', iris: '#1fa890', lashes: 1, mouth: 'flat', headShape: [.94, 1.02, .93], move: { rate: 4.2, sway: .5, swayRate: 2.6, bounce: .5 }, blinks: 3.5, top: '#6a3ad8', topTex: () => vest('#6a3ad8', '#35e0c0', x => { x.fillStyle = '#35e0c0'; x.fillRect(24, 9, 3, 2); x.fillRect(27, 11, 3, 2); x.fillRect(24, 13, 3, 2); x.fillRect(32, 15, 8, 2); }), legs: '#241c3a', shoes: '#35e0c0', glove: '#35e0c0', cuff: '#6a3ad8', w: .86, scale: 1.02, x: ['phones'], phoneCol: '#35e0c0',
    add: ({ body }) => body.add(cyl(.055, .055, .19, 8, mat('#35e0c0', { glow: .5 }), .25, .02, .1), cyl(.057, .057, .05, 8, '#e2374f', .25, .02, .1)) },
  max: { skin: '#f0c3a0', hair: '#7a6a5a', style: 'short', eyes: 'wide', brow: 'worry', mouth: 'wobble', iris: '#4a7aa8', tache: '#7a6a5a', wrinkles: 1, move: { rate: 4.4, breath: .8, sway: .7, swayRate: 1.6 }, blinks: .7, top: '#ff7a1a', hat: 'hardhat', hatCol: '#ffd23a', sleeve: '#4a6a9a', legs: '#3a4664', shoes: '#5a3a22', glove: '#ffd23a', belt: '#3a2a22', topTex: () => torso(x => { x.fillStyle = '#ff7a1a'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#f6f8d0'; x.fillRect(0, 18, 64, 5); x.fillRect(23, 0, 4, 32); x.fillRect(37, 0, 4, 32); x.fillStyle = '#4a6a9a'; x.fillRect(29, 0, 6, 12); }),
    add: ({ head, body, r }) => { const d = put(new THREE.SphereGeometry(r * .82, 11, 6, 0, 7, 0, 1.4), '#e2374f', 0, r * 1.0, 0); head.add(d, cyl(r * .92, r * .92, .04, 12, '#e2374f', 0, r * 1.12, .02)); body.add(box(.24, .32, .04, '#8a5a3a', -.34, .06, .06, [0, .4, 0]), box(.2, .26, .02, '#fffaf0', -.345, .05, .085, [0, .4, 0])); } },
  lemma: { skin: '#e8b88e', hair: '#17121a', style: 'pigtails', tie: '#ffcf4a', eyes: 'dot', iris: '#4a3020', mouth: 'smile', blush: '#e8937a', headShape: [1.04, .98, .97], move: { rate: 2.6, sway: .6, bounce: 1 }, top: '#3a7ae0', legs: '#3a7ae0', shoes: '#fffaf0', glove: '#ffcf4a', cuff: '#e2374f', x: ['medals', 'glasses'], frame: '#2a2030', head: 1.22, w: .82, scale: .8, topTex: () => vest('#3a7ae0', '#fffaf0', x => { x.fillStyle = '#fffaf0'; x.fillRect(31, 0, 2, 28); }) },
  cass: { skin: '#ecd0bc', hair: '#5a4a72', style: 'long', eyes: 'tired', iris: '#7a4ab8', lashes: 1, mouth: 'frown', liner: '#b08aa8', headShape: [.92, 1.08, .93], move: { rate: 1.2, breath: 1.7, sway: 1.1, swayRate: .5 }, looks: { idle: {}, happy: { eyes: 'smug', mouth: 'smug' }, grin: { eyes: 'smug', mouth: 'smile' } }, lips: '#6a2a5a', top: '#3a2a4a', legs: '#241c30', shoes: '#17131c', glove: '#8a4ab8', cuff: '#241c30', x: ['skirt'], topTex: () => vest('#3a2a4a', '#8a4ab8'),
    add: ({ body }) => { const f = sign(['THE', 'TOP', 'IS IN']), b = sign(['TOLD', 'YOU', 'SO']); for (const [m, z, r] of [[f, .36, 0], [b, -.32, Math.PI]]) body.add(box(.66, .74, .04, '#8a5c38', 0, .22, z), put(new THREE.PlaneGeometry(.6, .68), m, 0, .22, z + (r ? -.025 : .025), [0, r, 0])); for (const s of [1, -1]) body.add(box(.06, .03, .66, '#8a5c38', s * .2, .66, .02)); } },
  moe: { skin: '#a9704a', hair: '#ff3f8e', style: 'mohawk', eyes: 'dot', mouth: 'grin', goldtooth: 1, browY: 19.4, move: { rate: 3, sway: 1.6, swayRate: 1.7, bounce: 1.3 }, headShape: [1.02, .98, .95], pads: 1.35, stubble: '#8a5636', top: '#4a2ad0', legs: '#23202e', shoes: '#ffcf4a', glove: '#ff3f8e', cuff: '#ffcf4a', x: ['laser', 'chain'], coin: 1.9, w: 1.05, topTex: () => torso(x => { x.fillStyle = '#4a2ad0'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#ff3f8e'; for (let i = 0; i < 64; i++) { const y = 24 - ((i * 7) % 13) - (i > 32 ? 4 : 0); x.fillRect(i, y, 1, 32 - y); } x.fillStyle = '#ffcf4a'; for (let i = 0; i < 64; i += 5) x.fillRect(i, 4 + (i * 3) % 9, 2, 1); }) },
  lenny: { skin: '#efc09a', hair: '#1a1620', style: 'slick', eyes: 'smug', iris: '#4a7a3a', mouth: 'grin', goldtooth: 1, browW: 3, pads: 1.3, headShape: [.95, 1.07, .95], move: { rate: 1.7, sway: 1.9, swayRate: 1.1 }, top: '#e8a92a', topTex: () => lapels('#e8a92a', '#d2911e', '#fffaf0', null, '#8a2be0'), sleeve: '#e8a92a', legs: '#4a1f3a', shoes: '#ffffff', glove: '#8a2be0', x: ['tie', 'headset'], tieCol: '#c02a5a', looks: { sly: { eyes: 'sleepy', mouth: 'smile' }, idle: {}, worry: { eyes: 'wide', brow: 'worry', mouth: 'wobble' } } },
  biglot: { skin: '#8a5636', hair: '#1c1210', style: 'short', eyes: 'sleepy', mouth: 'smile', beard: '#1c1210', browW: 3.4, headShape: [1.08, .96, 1], move: { rate: 1.1, breath: 2.2, sway: .8, swayRate: .5 }, w: 1.62, arm: 1.75, belly: 1, top: '#e9e4d6', topTex: () => vest('#e9e4d6', '#d8443c'), sleeve: 'skin', short: 1, legs: '#7a2f3a', shoes: '#23202a', glove: '#3a6ee0', head: 1.02, belt: '#5a3a22' },
  vega: { skin: '#f0c3a0', hair: '#d9dbe6', style: 'bun', browCol: '#b9bccb', eyes: 'dot', iris: '#3f6aa8', mouth: 'flat', wrinkles: 1, lips: '#a8324e', move: { rate: 1.6, sway: .8, swayRate: .6 }, blush: '#e79a86', top: '#c04a86', topTex: () => lapels('#c04a86', null, '#ffe6b8'), legs: '#5b3f77', shoes: '#eadfd0', glove: '#2ab0a0', x: ['glasses', 'skirt', 'towel'], frame: '#ffcf4a', scale: .9 },
};
const ME = { skin: '#c98a62', hair: '#2a1a14', iris: '#6a3a1e', freckles: 1, move: { rate: 2.4, sway: 1 }, style: 'short', eyes: 'dot', mouth: 'smile', glove: '#e2374f', head: 1.05 };
const suit = (a, b, tie, x = [], more = {}) => ({ ...ME, top: a, topTex: () => lapels(a, b, '#fffaf0'), sleeve: a, tieCol: tie, x: ['tie', ...x], shoes: '#2a1a14', ...more });
Object.assign(R, {
  you1: R.tick,
  you2: { ...ME, bags: '#a06a54', top: '#27406e', sleeve: '#dbe8f6', cuff: '#dbe8f6', legs: '#c2a878', shoes: '#6a4630', x: ['lanyard', 'glasses'], topTex: () => torso(x => { x.fillStyle = '#27406e'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#dbe8f6'; x.fillRect(28, 0, 8, 9); x.fillStyle = '#16294c'; x.fillRect(31, 9, 2, 23); for (let j = 13; j < 32; j += 6) x.fillRect(0, j, 64, 1); x.fillStyle = '#ffcf4a'; x.fillRect(38, 12, 5, 2); x.fillRect(0, 30, 64, 2); }) },
  you3: { ...ME, bags: '#a06a54', top: '#cfe2f5', sleeve: '#cfe2f5', short: 1, legs: '#2c3350', shoes: '#4a2f22', belt: '#4a2f22', x: ['tie', 'headset'], tieCol: '#e2374f', topTex: () => torso(x => { x.fillStyle = '#cfe2f5'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#9fc0e4'; for (let i = 0; i < 64; i += 4) x.fillRect(i, 0, 1, 32); x.fillStyle = '#fffaf0'; x.fillRect(26, 0, 12, 3); }) },
  you4: { ...ME, style: 'slick', top: '#f3f0ff', sleeve: '#f3f0ff', short: 1, legs: '#1f2540', shoes: '#8a4a2a', belt: '#8a4a2a', x: ['shades', 'phones'], phoneCol: '#e2374f', topTex: () => torso(x => { x.fillStyle = '#f3f0ff'; x.fillRect(0, 0, 64, 32); x.fillStyle = 'rgba(200,60,110,.5)'; for (let i = 0; i < 64; i += 5) x.fillRect(i, 0, 2, 32); for (let j = 0; j < 32; j += 5) x.fillRect(0, j, 64, 2); }) },
  you5: { ...ME, style: 'slick', stubble: '#a26a48', top: '#6f7c92', sleeve: '#6f7c92', legs: '#3a3428', shoes: '#fffaf0', x: ['phones'], phoneCol: '#fffaf0', topTex: () => torso(x => { x.fillStyle = '#6f7c92'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#fffaf0'; x.fillRect(29, 0, 6, 4); x.fillStyle = '#3d475a'; x.fillRect(31, 3, 2, 12); x.fillRect(0, 28, 64, 4); }) },
  you6: { ...suit('#fffaf0', '#c8d8ee', '#c02a5a'), sleeve: '#fffaf0', style: 'slick', legs: '#23283c', topTex: () => torso(x => { x.fillStyle = '#dfe9f7'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#fffaf0'; x.fillRect(24, 0, 16, 4); x.fillStyle = '#c02a2a'; x.fillRect(22, 0, 4, 32); x.fillRect(38, 0, 4, 32); x.fillStyle = '#ffcf4a'; x.fillRect(22, 14, 4, 3); x.fillRect(38, 14, 4, 3); }) },
  you7: suit('#1d1a2c', '#2b2740', '#ffcf4a', ['chain', 'glasses'], { style: 'slick', legs: '#1d1a2c', shoes: '#ffcf4a', glove: '#ffcf4a', frame: '#ffcf4a', w: 1.08, eyes: 'happy', mouth: 'grin', goldtooth: 1 }),
});
/** The clothes you have bought: main.js sets wear(recipe), used for every version of you. */
export const outfit = { wear: null };
export const make = (key, o = {}) => {
  const r = key.startsWith('you') && outfit.wear ? outfit.wear(R[key]) : R[key], p = Object.assign(person({ ...r, topTex: r.topTex?.(), ...o }), { key }), faces = p.root.userData.owned = new Set();
  // a person swaps face textures on one material: remember each one shown, so that free() can release them all
  let head = null; p.root.traverse(m => { if (m.isMesh && m.material.map?.image?.width === 128) head = m.material; });
  const update = p.update; p.update = (...a) => { update(...a); if (head) faces.add(head.map); };
  return p;
};

// ---------- staff who are not people. Same interface as a person where it matters: root, update, headAt.
const prop = (g, r, head, tick) => { const root = new THREE.Group(), body = new THREE.Group(); body.add(g); root.add(body, fadeDisc(r, .5)); return { root, talking: false, face: () => {}, pose: () => {}, play: () => {}, height: head, headAt: (v = V(0, 0, 0)) => root.localToWorld(v.set(0, head - .3, 0)), update: (dt, t, beat = 0) => tick(body, t, beat) }; };

const HANDS = { hips: { L: [.3, .74, .16], R: [-.3, .74, .16] }, mix: { L: [.55, 1.05, .62], R: [-.55, 1.05, .62] }, idle: { L: [.46, .66, .12], R: [-.46, .66, .12] } };
export function dot(o = {}) {                               // robot DJ: an old trading terminal for a head
  const P = HANDS[o.pose || 'mix'], g = new THREE.Group(), sh = mat('#d8cdb4'), dk = mat('#4a4658'), org = mat('#ff7a3a'), low = group(), arms = [];
  low.add(cyl(.2, .34, .3, 8, dk, 0, .17, 0), torus(.3, .08, '#22202c', 0, .1, 0, [Math.PI / 2, 0, 0], 12), cyl(.3, .22, .5, 8, sh, 0, .72, 0), cyl(.07, .07, .3, 6, dk, 0, 1.08, 0), cyl(.12, .16, .12, 8, dk, 0, .42, 0));
  for (let i = 0; i < 3; i++) low.add(ball(.035, mat(['#ff4a5a', '#ffd23a', '#4ae08a'][i], { glow: 1.2 }), -.1 + i * .1, .8, .27, 1, 6, 5));
  for (const s of [1, -1]) { const a = V(s * .3, .9, 0), h = V(...(s > 0 ? P.L : P.R)), e = a.clone().lerp(h, .5).add(V(s * .14, -.08, -.05)), A = group(ball(.09, org, a.x, a.y, a.z, 1, 7, 5), limb(a, e, .05, .05, dk, 6), limb(e, h, .05, .05, dk, 6), ball(.07, org, e.x, e.y, e.z, 1, 6, 5), ball(.17, mat('#ff7a3a', { flat: false }), h.x, h.y, h.z, 1, 9, 7)); arms.push(A); g.add(A); }
  const scr = fitted(tex(48, 36, (x) => { x.fillStyle = '#0a2a22'; x.fillRect(0, 0, 48, 36); x.fillStyle = '#0f3a2e'; for (let j = 0; j < 36; j += 3) x.fillRect(0, j, 48, 1); x.fillStyle = '#6dffb0'; x.fillRect(12, 8, 5, 9); x.fillRect(31, 8, 5, 9); [24, 25, 26, 25, 27, 28, 27, 25, 24, 23, 21, 22].forEach((y, i) => x.fillRect(12 + i * 2, y, 2, 2)); }), 1.1);
  const H = group(box(.72, .58, .46, sh, 0, 0, 0), box(.5, .4, .3, mat('#b8ab8e'), 0, 0, -.3), box(.62, .47, .02, dk, 0, .02, .235), put(new THREE.PlaneGeometry(.55, .41), scr, 0, .02, .25), limb([.2, .28, 0], [.32, .58, 0], .015, .015, dk, 5), ball(.05, mat('#ff4a5a', { glow: 1.5 }), .32, .6, 0, 1, 6, 5));
  H.position.set(0, 1.5, 0); g.add(low, H); OL(g); [low, H, ...arms].forEach(bake);
  return prop(g, .5, 1.95, (b, t, k) => { const n = Math.cos(k * Math.PI * 2) * .5 + .5; H.position.y = 1.5 - n * .07; H.rotation.set(n * .12, Math.sin(t * .7) * .3, 0); arms[0].rotation.y = Math.sin(t * 5) * .08; arms[1].position.y = -n * .05; b.rotation.z = Math.sin(t * 1.4) * .03; });
}
export function gary() {                                    // a pigeon who has seen every market cycle
  const P = HANDS.hips, g = new THREE.Group(), gr = mat('#8b93a8'), lt = mat('#b9c0cf'), dk = mat('#4b5268'), low = group();
  for (const s of [1, -1]) low.add(limb([s * .14, .5, 0], [s * .15, .08, .03], .04, .035, '#e88a7a', 6), box(.2, .05, .26, '#e88a7a', s * .15, .03, .1));
  low.add(put(new THREE.SphereGeometry(.42, 11, 9), gr, 0, .82, -.02, [.25, 0, 0], [.92, 1.08, .95]), put(new THREE.SphereGeometry(.36, 10, 8), lt, 0, .78, .13, [0, 0, 0], [.85, 1, .85]), limb([0, .7, -.32], [0, .38, -.78], .2, .1, dk, 6), cyl(.19, .3, .26, 10, mat('#3aa78a'), 0, 1.24, .02), cyl(.24, .31, .1, 10, mat('#8a55b8'), 0, 1.13, .02));
  low.add(torus(.24, .028, mat('#ffc83a', { glow: .15 }), 0, 1.06, .1, [1.1, 0, 0], 12), cyl(.08, .08, .03, 8, mat('#ffc83a', { glow: .2 }), 0, .92, .43, [Math.PI / 2 - .1, 0, 0]));
  for (const s of [1, -1]) { const a = V(s * .34, 1.02, 0), h = V(...(s > 0 ? P.L : P.R)), e = a.clone().lerp(h, .5).add(V(s * .16, -.06, -.06)); low.add(limb(a, e, .12, .11, dk, 6), limb(e, h, .11, .07, gr, 6), ball(.16, mat('#f05a3a', { flat: false }), h.x, h.y, h.z, 1, 9, 7)); }
  const H = group(ball(.27, mat('#7c86a0', { flat: false }), 0, 0, 0, [1, 1.02, 1]), put(new THREE.ConeGeometry(.08, .26, 6), '#3a3648', 0, -.05, .34, [Math.PI / 2 + .2, 0, 0]), ball(.065, '#f4f1ea', 0, .02, .27, [1.2, .7, 1], 7, 5), put(new THREE.SphereGeometry(.31, 10, 6, 0, 7, 0, 1.5), '#8a5a3a', 0, .1, -.01, [.1, 0, 0], [1, .65, 1.08]), cyl(.19, .23, .045, 9, '#6e4429', 0, .13, .26, [.22, 0, 0]));
  for (const s of [1, -1]) H.add(ball(.085, mat('#ff8a2a', { flat: false }), s * .16, .06, .18, 1, 8, 6), ball(.045, mat('#17131c'), s * .185, .06, .245, 1, 6, 5), box(.14, .035, .06, '#4b5268', s * .16, .145, .2, [0, 0, -s * .25]));
  H.position.set(0, 1.5, .06); g.add(low, H); OL(g); bake(low); bake(H);
  return prop(g, .45, 1.85, (b, t) => { const k = Math.floor(t * 1.3) % 7; H.position.z = .06 + (k === 2 || k === 3 ? .1 : 0); H.rotation.y = k > 4 ? .5 : k === 1 ? -.4 : 0; });
}
export const summon = (key, o) => key === 'dot' ? Object.assign(dot(o), { key }) : key === 'gary' ? Object.assign(gary(o), { key }) : make(key, o);
