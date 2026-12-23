// The big silly things: what the coins are for once the walls are mended. Each one stands in the main hall, and most of them do
// something when you walk up to them. Prices, and anything with a sum in it, are in goals.js. Here: looks, places and behaviour.
import { THREE, V, mat, box, cyl, ball, torus, limb, plane, put, group, at, OL, bake, tex, fitted, fx, pool, detail } from './kit.js';
import { summon, who } from './cast.js';
import { item, owns, dataOf, nightOf, jackpot, pull, pullsLeft, FRUIT, pension, PENSION, sip, wish } from './goals.js';

const GOLD = g => mat('#ffc83a', { glow: g ?? .25 }), GLASS = '#8fd8ff';
const crisp = t => { t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
const label = (lines, bg, ink, w, h, glow = .35) => fitted(crisp(tex(w, h, x => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = ink; x.font = '8px Silkscreen'; x.textAlign = 'center'; lines.forEach((l, i) => x.fillText(l, w / 2, h / 2 - lines.length * 4.5 + 8 + i * 9)); })), glow);

/** Where each stands. hit: circle { r } or box { half } for the walking code. */
export const STANDS = {
  lava: { x: -5.95, z: 5.35, hit: { r: .2 } }, throne: { x: -3.65, z: 5.25, ry: -.5, hit: { r: .3 } }, gong: { x: -6.75, z: -.75, hit: { half: [.55, .15] } }, coffee: { x: 1.9, z: 5.35, hit: { half: [.4, .25] } },
  carpet: { x: -1.85, z: 4.7 }, hoover: { x: 0, z: 0 }, fruit: { x: 5.05, z: -1.35, hit: { half: [.35, .25] } }, portraits: { x: -9.16, y: 3.75, z: -1.1 },
  pension: { x: -4.25, z: -3.05, hit: { r: .2 } }, statue: { x: 3.05, z: 5.15, hit: { half: [.42, .3] } }, disco: { x: 3.15, z: 2.45, hit: { r: .15 } }, fountain: { x: 4.2, z: 3.55, hit: { r: .62 } },
};

// ---------- how they look, standing at the origin and facing the camera
const lamp = () => group(cyl(.16, .24, .5, 10, '#c9ccd8', 0, .25, 0), cyl(.13, .2, 1.05, 10, mat('#7a2ad0', { glow: .55 }), 0, 1.0, 0), cyl(.08, .14, .2, 10, '#c9ccd8', 0, 1.6, 0), ...[[.05, .75, .1], [-.06, 1.0, .08], [.03, 1.22, .06]].map(([x, y, r]) => ball(r, mat('#ff5ad0', { glow: 1.2 }), x, y, .1)));
const throne = () => group(box(.74, .14, .66, '#a8243e', 0, .52, 0), box(.82, .1, .74, GOLD(), 0, .42, 0), box(.74, 1.15, .12, '#a8243e', 0, 1.12, -.3), box(.86, .1, .16, GOLD(), 0, 1.72, -.3), box(.08, 1.2, .16, GOLD(), -.41, 1.1, -.3), box(.08, 1.2, .16, GOLD(), .41, 1.1, -.3), ...[-1, 0, 1].map(i => put(new THREE.ConeGeometry(.09, .24, 4), GOLD(), i * .3, 1.88, -.3)), ...[-1, 1].flatMap(s => [box(.1, .3, .6, GOLD(), s * .4, .72, 0), cyl(.05, .07, .38, 6, GOLD(), s * .34, .19, .28), cyl(.05, .07, .38, 6, GOLD(), s * .34, .19, -.28)]));
const gongFrame = () => group(...[-1, 1].flatMap(s => [box(.1, 1.7, .1, '#a8323e', s * .62, .85, 0), box(.16, .08, .5, '#7a2230', s * .62, .04, 0)]), box(1.6, .12, .14, '#a8323e', 0, 1.72, 0), box(1.36, .07, .1, '#7a2230', 0, 1.52, 0));
const gongDisc = () => group(cyl(.5, .5, .06, 18, GOLD(.3), 0, 0, 0, [Math.PI / 2, 0, 0]), cyl(.36, .36, .07, 16, '#d8941a', 0, 0, .004, [Math.PI / 2, 0, 0]), ball(.12, GOLD(.4), 0, 0, .04, [1, 1, .5], 8, 6), limb([-.3, .42, 0], [-.3, .62, 0], .015, .015, '#e9dfc6', 4), limb([.3, .42, 0], [.3, .62, 0], .015, .015, '#e9dfc6', 4));
const coffee = () => group(box(.8, .74, .5, '#6e4630', 0, .37, 0), box(.86, .06, .56, '#e9dfc6', 0, .77, 0), box(.66, .5, .36, '#c0304a', 0, 1.08, -.04), box(.7, .08, .4, '#e8ecf4', 0, 1.36, -.04), ball(.16, GOLD(), 0, 1.44, -.04, [1.2, .9, 1], 8, 6), put(new THREE.ConeGeometry(.05, .16, 5), GOLD(), 0, 1.62, -.04), box(.46, .06, .1, '#e8ecf4', 0, 1.02, .2), ...[-.14, .14].flatMap(x => [cyl(.035, .025, .1, 6, '#23202e', x, .95, .2), cyl(.055, .045, .09, 7, '#fffaf0', x, .85, .2)]), limb([.36, 1.15, .1], [.5, .95, .2], .025, .02, '#e8ecf4', 5), ...[0, 1, 2].map(i => cyl(.055, .045, .08, 7, '#fffaf0', -.22 + i * .13, 1.44, -.1)));
const carpet = () => { const g = group(box(1.3, .02, 3.9, '#b81c38', 0, .012, 0), box(.07, .024, 3.9, GOLD(), -.58, .012, 0), box(.07, .024, 3.9, GOLD(), .58, .012, 0)); for (const s of [-1, 1]) for (const z of [-1.3, .2]) g.add(cyl(.02, .02, .5, 6, GOLD(), s * .74, .27, z), cyl(.09, .11, .04, 8, GOLD(), s * .74, .02, z), ball(.05, GOLD(.4), s * .74, .54, z, 1, 6, 5)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const k = i / 4, q = (i + 1) / 4, y = v => .47 - Math.sin(v * Math.PI) * .16; g.add(limb([s * .74, y(k), -1.3 + k * 1.5], [s * .74, y(q), -1.3 + q * 1.5], .02, .02, '#7a1226', 4)); } return g; };
const hoover = () => group(cyl(.27, .29, .12, 14, '#e9ecf4', 0, .1, 0), cyl(.2, .2, .03, 12, '#2a2444', 0, .17, 0), box(.2, .05, .04, mat('#5affb0', { glow: 1.4 }), 0, .12, .275), box(.16, .06, .02, '#ffcf4a', 0, .13, -.285));
const fruit = () => group(box(.7, 1.7, .46, '#8a2be0', 0, .85, 0), box(.76, .1, .52, GOLD(), 0, 1.72, 0), box(.76, .08, .52, GOLD(), 0, .62, 0), box(.76, .1, .52, '#3a1a5a', 0, .05, 0), box(.5, .16, .1, '#23202e', 0, .42, .24), ball(.09, mat('#ff5a4a', { glow: 1.6 }), 0, 1.83, 0, 1, 7, 5), limb([.38, .95, .05], [.5, 1.35, .05], .03, .03, '#c9ccd8', 5), ball(.07, '#e2374f', .5, 1.38, .05, 1, 7, 5));
const pig = () => group(box(.44, .6, .44, '#4a2f22', 0, .3, 0), ball(.23, mat('#ff9ac0', { flat: false }), 0, .82, 0, [1.25, 1, 1]), cyl(.08, .08, .08, 8, '#ff7aa8', 0, .82, .24, [Math.PI / 2, 0, 0]), ...[-1, 1].flatMap(s => [ball(.03, '#17131c', s * .1, .92, .19, 1, 5, 4), put(new THREE.ConeGeometry(.06, .12, 4), '#ff7aa8', s * .14, 1.04, .04)]), cyl(.2, .24, .07, 9, '#6a6a5a', 0, 1.06, -.02, [-.1, 0, 0]), box(.26, .03, .16, '#6a6a5a', 0, 1.05, .16)); // in a flat cap: it is retired
const cap = () => group(cyl(.34, .4, .14, 10, '#6a6a5a', -.95, 2.06, -.15), box(.44, .05, .26, '#5a5a4a', -.95, 2.02, .2), ...[-1, 1].map(s => ball(.13, '#c0485a', -.95 + s * .2, .07, .55, [.8, .55, 1.5], 7, 5))); // and so is the arcade machine: cap and slippers
const plinth = () => group(box(.84, .16, .6, '#8a84a0', 0, .08, 0), box(.8, .7, .54, '#b8b4c8', 0, .5, 0), box(.88, .1, .6, '#d8d4e4', 0, .88, 0));
const knob = () => group(cyl(.13, .17, .06, 9, '#23202e', 0, .03, 0), cyl(.05, .05, .8, 7, '#c9ccd8', 0, .42, 0), box(.3, .12, .3, '#23202e', 0, .84, 0, [.3, 0, 0]), cyl(.1, .1, .08, 10, mat('#ff3f8e', { glow: 1.4 }), 0, .92, .02, [.3, 0, 0]));
const fountain = () => group(cyl(.62, .56, .3, 14, '#b8b4c8', 0, .15, 0), torus(.6, .06, '#d8d4e4', 0, .3, 0, [Math.PI / 2, 0, 0], 16), cyl(.54, .54, .03, 14, mat('#3aa8e8', { glow: .55 }), 0, .27, 0), cyl(.1, .16, .6, 8, '#b8b4c8', 0, .55, 0), cyl(.34, .12, .14, 12, '#d8d4e4', 0, .88, 0), cyl(.29, .29, .02, 12, mat('#6ac8ff', { glow: .7 }), 0, .95, 0), ball(.13, GOLD(.4), 0, 1.12, 0, [1, 1, 1.3], 8, 6), ball(.08, GOLD(.4), 0, 1.28, .1, 1, 7, 5), put(new THREE.ConeGeometry(.03, .1, 5), '#ff8a2a', 0, 1.27, .2, [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3, 4, 5].map(i => cyl(.04, .04, .012, 6, GOLD(.5), Math.sin(i * 2.4) * .42, .295, Math.cos(i * 2.4) * .42))); // Gary posed for it
/** You in bronze, on a plinth, under somebody else's name. */
function statue(hero) {
  const p = detail(.4, () => summon(hero, { pose: 'cheer' })), metal = mat('#b8803c', { glow: .12 }), old = []; p.update(1, 0, 0); p.update(1, .5, 0); p.root.traverse(o => { if (o.isMesh && o.layers.mask !== 1) old.push(o); });
  for (const o of old) { o.parent.remove(o); o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); }
  p.root.traverse(o => { if (o.isMesh) { if (o.material.map) { o.material.map.dispose(); o.material.dispose(); } o.material = metal; } }); for (const t of p.root.userData.owned || []) t.dispose?.();
  return at(p.root, 0, .93, 0, .12, .62);
}
const NAMES = ['lenny', 'jack', 'nano', 'moe', 'whale'];
const MODELS = { lava: lamp, throne, gong: () => group(gongFrame(), at(gongDisc(), 0, .92, 0)), coffee, carpet: () => { const g = carpet(); g.scale.set(1, 1, .5); return g; }, hoover, fruit: () => group(fruit(), box(.5, .3, .02, '#fffaf0', 0, 1.2, .24)), portraits: () => group(...[-1, 0, 1].map(i => group(box(.5, .66, .06, '#a8702a', i * .56, .4, 0), box(.38, .54, .02, ['#ffb627', '#2fa36b', '#ff3f8e'][i + 1], i * .56, .4, .035), ball(.12, '#e8b88e', i * .56, .46, .05, [1, 1.1, .4], 7, 5)))), pension: pig, statue: () => group(plinth(), ball(.2, '#b8803c', 0, 1.5, 0), limb([0, .85, 0], [0, 1.3, 0], .2, .16, '#b8803c', 7), limb([.12, 1.2, 0], [.4, 1.6, 0], .06, .06, '#b8803c', 5), limb([-.12, 1.2, 0], [-.4, 1.6, 0], .06, .06, '#b8803c', 5)), disco: () => group(...[0, 1, 2, 3].flatMap(i => [0, 1, 2, 3].map(j => box(.24, .06, .24, mat(['#ff3f8e', '#35e0c0', '#ffcf4a', '#6a8aff'][(i + j * 2) % 4], { glow: .9 }), i * .26 - .39, .03, j * .26 - .39)))), fountain };
/** A small model for the shelf of the machine. */
export const treat = id => MODELS[id]();
/** The two that also stand beside your own desk. */
export const deskTreats = save => ['throne', 'lava'].filter(id => owns(dataOf(save), id)).map(id => [id, bake(OL(MODELS[id](), true))]);

// ---------- what people say about them, once each
const SAYS = {
  coffee: { lenny: "Proper coffee! I've had four. I feel WONDERFUL. Do I look wonderful?", jack: 'IS THAT A COFFEE MACHINE? In my day we chewed the beans.', polly: 'I plotted cups against ideas. It goes up, and then it goes very down.' },
  statue: { lenny: "Love the statue! Who's Mick?", nano: 'Your statue has a typo. I noticed in 3 microseconds.', biglot: "Mick's got good form. Whoever he is." },
  disco: { dot: 'THE FLOOR HAS LIGHTS. MY WHOLE LIFE HAS LED TO THIS.', jack: "I don't dance. This is my hip. It does this.", max: 'Flashing lights, wet boots, a crowd. I have written nine memos. Lovely tune, though.' },
  portraits: { moe: 'You put me on the wall! With the black eye and everything! I look FAMOUS.', lenny: 'A portrait! They got my good side. The one that lost.' },
  pension: { dot: 'MY FRIEND THE ARCADE MACHINE HAS A PENSION. IT SAYS IT WILL TAKE UP FISHING.', river: "Pays a bit every night and never bluffs. Best player in here." },
  fruit: { river: 'Read the card on that machine. Some nights you should pull it. Most nights you should not.', lemma: 'I counted all 64 ways that machine can land. Would you like to know? You should count them first.', max: 'Ten pulls, then it stops. A machine with a limit. I nearly cried.' },
  hoover: { gary: "Coo. That round thing ate my crumbs. We're not speaking.", nano: "Your hoover's route is not optimal. I fixed it. It looks sad now. I put it back." },
  gong: { biglot: 'One bang per lift. I respect that.', max: 'Somebody bought a GONG. I have ordered more helmets.' },
  carpet: { lenny: 'Red carpet? For me? Oh. For you. Same thing!', moe: 'I walked down it nine times. Nobody asked for my autograph. Do YOU want my autograph?' },
  throne: { lemma: 'I sat on your throne. My feet did not touch the floor. It was still correct.', gary: 'Coo. Nice chair. Tall back. Good for sitting on top of.' },
  lava: { moe: 'That lava lamp is the best chart I have ever seen. It only goes up. Then it goes down. Like me!', polly: 'I watched the lava lamp for an hour. No pattern. Eleven theories.' },
  fountain: { gary: "Coo. You built me a bath. I've told everyone.", river: 'People throw money in and never ask the odds. I know that game.', lenny: "The Fountain of Liquidity! I told a client that we have DEEP liquidity. It's nearly true now!" },
};
const said = new Set();
/** A line from this person about the newest thing you bought that they have not mentioned yet, or null. */
export function noticed(key, save) {
  const d = dataOf(save), own = Object.keys(d.rooms?.vending?.own || {}).reverse(), id = own.find(k => SAYS[k]?.[key] && !said.has(k + key));
  if (!id) return null; said.add(id + key); return [SAYS[id][key]];
}

// ---------- the pictures of the people you have beaten: one strip for the wall
const wall = d => crisp(tex(150, 40, x => NAMES.forEach((k, i) => {
  const n = d.wins?.[k] || 0, X = i * 30, r = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(X + a, b, w, h); }; r('#7a4a1a', 1, 0, 28, 39); r('#ffc83a', 2, 1, 26, 37); r(n ? who(k).col : '#3a3450', 4, 3, 22, 25); r('#fff4dc', 4, 30, 22, 7);
  if (!n) { x.fillStyle = '#8a84a0'; x.font = '16px Silkscreen'; x.textAlign = 'center'; x.fillText('?', X + 16, 22); return; }
  const skin = { lenny: '#efc09a', jack: '#e8b088', nano: '#6b4230', moe: '#a9704a', whale: '#5a6ac0' }[k], hair = { lenny: '#1a1620', jack: '#c4582a', nano: '#17121a', moe: '#ff3f8e', whale: '#3a4a9a' }[k], big = k === 'whale' ? 2 : 0;
  r('#2a2030', 7, 23, 16, 5); r(skin, 9 - big, 9, 12 + big * 2, 14); r(hair, 9 - big, 7, 12 + big * 2, 4); if (k === 'moe') r(hair, 13, 3, 4, 5); if (k === 'nano') { r(hair, 6, 5, 5, 5); r(hair, 19, 5, 5, 5); }
  r('#4a2a6a', 10, 13, 5, 5); r('#17131c', 12, 15, 2, 2); r('#17131c', 18, 14, 2, 3); r('#17131c', 12, 20, 6, 1); r('#fff4dc', 17, 10, 5, 2); // a black eye, a plaster, a brave face
  x.fillStyle = '#2a2030'; x.font = '8px Silkscreen'; x.textAlign = 'center'; x.fillText('X' + Math.min(99, n), X + 15, 36);
})));

/**
 * Everything bought, standing in the hall. All the still parts become one mesh, so a full hall costs a handful of draw calls.
 * use: walk up and press E. Each target's use(sfx) returns lines to say, or null if what happens speaks for itself.
 */
export function createTreats({ ids, hero, save, extra }) {
  const has = id => ids.includes(id) && !!STANDS[id], all = new THREE.Group(), still = new THREE.Group(), round = [], square = [], targets = [], ups = [], state = { pace: 1, party: false, jump: 0, cat: null };
  const live = (o, id) => { const s = STANDS[id]; o.position.x += s.x; o.position.y += s.y || 0; o.position.z += s.z; all.add(o); return o; };
  const stand = (g, id) => { const s = STANDS[id]; still.add(at(OL(g, true), s.x, s.y || 0, s.z, s.ry || 0)); };
  /** needs the save to do anything; without one it can only be looked at. */
  const thing = (id, x, z, r, verb, col, use, look) => targets.push({ id: 'treat:' + id, label: item(id).name.toUpperCase(), why: look || item(id).line, verb, x, z, r, col, open: !!save, use: save ? use : null });
  for (const id of ids) { const s = STANDS[id]; if (s?.hit?.r) round.push([s.x, s.z, s.hit.r]); if (s?.hit?.half) { const [a, b] = s.hit.half; square.push([s.x - a, s.z - b, s.x + a, s.z + b]); } }
  if (has('lava')) { stand(lamp(), 'lava'); all.add(pool(STANDS.lava.x, .04, STANDS.lava.z, .9, '#ff5ad0', .35)); }
  if (has('throne')) stand(throne(), 'throne');
  if (has('carpet')) {
    stand(carpet(), 'carpet'); const star = fx(put(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({ color: '#fffbe8', transparent: true, opacity: 0, depthWrite: false, side: 2 }))); star.visible = false; all.add(star); let next = 0, glow = 0, n = 0;
    ups.push((dt, t, beat, sfx, p, v) => { const c = STANDS.carpet, on = Math.abs(p.x - c.x) < .65 && Math.abs(p.z - c.z) < 1.9 && v > .5; next -= dt; if (on && next < 0) { next = .35 + (n % 3) * .16; n++; glow = 1; star.position.set(c.x + (n % 2 ? 1.05 : -1.05), .9 + (n % 3) * .25, p.z - .5 + (n % 4) * .3); star.rotation.z = n; sfx('tick', { vol: .25, pitch: 1.7 }); } glow *= Math.exp(-14 * dt); star.visible = glow > .05; star.material.opacity = glow; star.scale.setScalar(.35 + glow * .8); }); // the press never sleeps
  }
  if (has('gong')) {
    stand(gongFrame(), 'gong'); const d = live(bake(OL(gongDisc(), true)), 'gong'); d.position.y = .92; let hit = 0;
    thing('gong', STANDS.gong.x, STANDS.gong.z + .7, .85, 'BANG THE GONG', '#ffcf4a', sfx => { hit = 1; state.jump = 1; sfx('bell', { vol: .9, pitch: .38 }); sfx('crowdOoh', { vol: .35 }); return null; });
    ups.push((dt, t) => { hit *= Math.exp(-1.1 * dt); d.rotation.x = Math.sin(t * 9) * .4 * hit; d.position.x = STANDS.gong.x + Math.sin(t * 70) * .02 * hit; });
  }
  if (has('coffee')) {
    stand(coffee(), 'coffee'); const s = STANDS.coffee, q = [['#3a7ae0', '#17131c', '#8a5a3a'], ['#2fa36b', '#c9ccd8', '#d89a70']].map((c, i) => { const g = extra(...c); g.position.set(s.x - .78 - i * .62, 0, s.z + .02 + i * .06); g.rotation.y = Math.PI / 2 - .5; all.add(g); round.push([g.position.x, g.position.z, .16]); return g; }); let left = 0;
    thing('coffee', s.x, s.z - .75, .8, 'HAVE A COFFEE: 1 COIN', '#ff8a5a', sfx => { const r = sip(save.data); if (r.why) { sfx('sad', { vol: .5 }); return [r.why]; } save.put(r.change); left = 45; sfx('pop'); return [CUPS[(r.n - 1) % CUPS.length]]; });
    ups.push((dt, t) => { left = Math.max(0, left - dt); state.pace = left ? 1.55 : 1; q.forEach((g, i) => { g.position.x = s.x - .78 - i * .62 + Math.sin(t * .5 + i) * .03; g.rotation.y = Math.PI / 2 - .5 + Math.sin(t * .8 + i * 2) * .25; g.position.y = Math.max(0, Math.sin(t * 2.2 + i * 1.7)) * .03; }); });
  }
  if (has('hoover')) {
    const h = bake(OL(hoover(), true)); all.add(h); let a = -1.2, dir = 1, turn = 0, near = false; state.cat = h.position;
    ups.push((dt, t, beat, sfx, p) => { const gap = Math.hypot(p.x - h.position.x, p.z - h.position.z), close = gap < .75; if (close && !near) { dir = Math.sin(a) * p.x >= 0 && Math.atan2(p.x, p.z + 1.2) > a ? -1 : 1; turn = 1; sfx('tick', { vol: .3, pitch: 2 }); } near = close; if (Math.abs(a) > 1.95 && a * dir > 0) { dir = -dir; turn = 1; } turn = Math.max(0, turn - dt * 1.6); if (!turn) a += dir * dt * .17; h.position.set(Math.sin(a) * 4.38, 0, -1.2 + Math.cos(a) * 4.38); h.rotation.y = a + dir * Math.PI / 2 + turn * turn * 9; });
  }
  if (has('fruit')) {
    stand(fruit(), 'fruit'); const s = STANDS.fruit, faces = new THREE.MeshBasicMaterial({ map: crisp(tex(40, 30, () => {})) }), glass = plane(.56, .42, faces, s.x, 1.2, s.z + .245); all.add(fx(glass)); let reels = [0, 1, 2], spin = 0, shown = '';
    const paint = r => { const k = r.join(); if (k === shown) return; shown = k; const x = faces.map.image.getContext('2d'); x.fillStyle = '#17131f'; x.fillRect(0, 0, 40, 30); r.forEach((f, i) => { x.fillStyle = '#fffaf0'; x.fillRect(2 + i * 12.5, 4, 11, 22); FACES[f](x, 3 + i * 12.5 | 0, 10); }); faces.map.needsUpdate = true; }; paint(reels);
    thing('fruit', s.x, s.z + .75, .9, 'THE HONEST FRUIT MACHINE', '#c08aff', sfx => {
      const d = save.data, night = nightOf(); if (!d.rooms.vending.fruitMet) { save.put({ rooms: { ...d.rooms, vending: { ...d.rooms.vending, fruitMet: 1 } } }); return ['A CARD ON THE FRONT: "I am an honest machine. Three reels, four fruits, every fruit just as likely."', `"${FRUIT.cost} coins a pull. Two the same: you get your ${FRUIT.cost} back. Three the same: the JACKPOT, which changes every night."`, `"Tonight it is ${jackpot(night)}. Work out if I am worth it. ${FRUIT.pulls} pulls a night, then I need a sit down."`]; }
      const r = pull(d, Math.random, night); if (r.why) { sfx('sad', { vol: .4 }); return [r.why]; } save.put(r.change); reels = r.reels; spin = 1.1; sfx('coin', { vol: .6 }); if (r.pays > FRUIT.cost) sfx('levelup'); return [`Clunk, whirr... ${r.reels.map(f => FRUITS[f]).join(', ')}. ${r.say} ${pullsLeft(save.data, night)} pull${pullsLeft(save.data, night) === 1 ? '' : 's'} left tonight.`];
    });
    ups.push((dt, t) => { spin = Math.max(0, spin - dt); paint(reels.map((f, i) => (spin > .3 * (2 - i) + .01 ? Math.floor(t * 14 + i * 1.7) % 4 : f))); });
  }
  if (has('portraits')) {
    const m = plane(5.2, 1.4, fitted(wall(dataOf(save || {})), .5), 0, 0, 0, [0, Math.PI / 2, 0]); live(fx(m), 'portraits');
    thing('portraits', -8.45, -.35, .75, 'YOUR PORTRAITS', '#ffcf4a', () => { const d = save.data, up = NAMES.filter(k => d.wins?.[k]), blank = NAMES.length - up.length; return up.length ? [`Everyone you have beaten, in oils. ${up.map(k => `${who(k).name.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase())}: ${d.wins[k]} won, ${d.losses?.[k] || 0} lost`).join('. ')}.`, blank ? `${blank} frame${blank === 1 ? ' is' : 's are'} still empty. The painter is on standby.` : 'Every frame is full. The painter has retired. To Portugal.'] : ['Five empty frames. The painter is very patient.']; });
  }
  if (has('pension')) {
    stand(group(pig(), cap()), 'pension'); const s = STANDS.pension;
    thing('pension', s.x, s.z + .65, .8, 'THE PENSION PIG', '#ff9ac0', sfx => { const r = pension(save.data, nightOf()); if (r.why) return [r.why]; save.put(r.change); sfx('coin'); return [`${r.pays} coins from the arcade machine's pension${r.nights > 1 ? `, for ${r.nights} nights` : ''}. Paid out so far: ${r.total} of the ${item('pension').price} it cost.`, r.total >= item('pension').price ? 'It has paid for itself. Everything from here is free money. That took patience. Vega would nod.' : `${PENSION.pays} a night, for ever. So it needs ${item('pension').price / PENSION.pays} nights to pay for itself. That is what a price is: how long will you wait?`]; });
  }
  if (has('statue')) { stand(group(plinth(), statue(hero)), 'statue'); live(fx(plane(.8, .38, fitted(crisp(tex(19, 9, x => { x.fillStyle = '#ffe08a'; x.fillRect(0, 0, 19, 9); x.fillStyle = '#2a1a10'; ['101 111 111 101', '111 010 100 101', '101 010 100 110', '101 010 100 101', '101 111 111 101'].forEach((row, j) => [...row].forEach((c, i) => { if (c === '1') x.fillRect(2 + i, 2 + j, 1, 1); })); })), .8), 0, .6, .29)), 'statue'); thing('statue', STANDS.statue.x, STANDS.statue.z - .75, .75, 'YOUR STATUE', '#e0a050', () => ['A bronze statue of you, winning. The plate says MICK.', 'The engraver was told your name over a bad phone line. By Lenny.']); }
  if (has('disco')) {
    stand(knob(), 'disco'); const N = 32, geo = new THREE.RingGeometry(3.0, 4.12, N, 2).toNonIndexed(), n = geo.attributes.position.count, col = new Float32Array(n * 3), m = fx(put(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .8, depthWrite: false }), 0, .05, -1.2, [-Math.PI / 2, 0, 0])); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); all.add(m);
    const orb = bake(OL(group(ball(.34, '#c9d4ff', 0, 0, 0, 1, 9, 7), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => box(.1, .1, .02, mat(['#ffffff', '#ff8ad0', '#8fe8ff'][i % 3], { glow: 1.2 }), Math.sin(i * 1.26) * .33, (i % 3 - 1) * .13, Math.cos(i * 1.26) * .33, [0, i * 1.26, 0])), limb([0, .3, 0], [0, 4, 0], .015, .015, '#17131f', 4)), true)); orb.position.set(0, 5.3, -1.2); all.add(orb);
    const C = ['#ff3f8e', '#35e0c0', '#ffcf4a', '#6a8aff', '#2a1a4a'].map(c => new THREE.Color(c)); let step = null;
    const light = k => { for (let i = 0; i < n; i++) { const q = Math.floor(i / 6), c = state.party ? C[(q * 7 + (q >> 5) * 3 + k * 5) % 4] : C[q % 2 ? 4 : 3], dim = state.party ? 1 : .32; col[i * 3] = c.r * dim; col[i * 3 + 1] = c.g * dim; col[i * 3 + 2] = c.b * dim; } geo.attributes.color.needsUpdate = true; };
    thing('disco', STANDS.disco.x, STANDS.disco.z + .3, .8, 'PRESS THE PINK BUTTON', '#ff8ad0', sfx => { state.party = !state.party; step = null; sfx(state.party ? 'levelup' : 'back', { vol: .5 }); return null; });
    ups.push((dt, t, beat) => { const k = state.party ? Math.floor(t * 3.2) : -1; if (k !== step) { step = k; light(Math.max(0, k)); } m.material.opacity = state.party ? .62 + .3 * (1 - (beat.phase || 0)) : .75; orb.rotation.y = t * (state.party ? 1.6 : .2); });
  }
  if (has('fountain')) {
    stand(fountain(), 'fountain'); const s = STANDS.fountain, geo = new THREE.BufferGeometry(), n = 42, pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const drops = fx(new THREE.Points(geo, new THREE.PointsMaterial({ color: '#d8f4ff', size: .07 }))); drops.frustumCulled = false; drops.position.set(s.x, 0, s.z); all.add(drops, pool(s.x, .035, s.z, 1.2, '#4ab8ff', .4));
    thing('fountain', s.x, s.z, 1.15, 'THROW IN A COIN', GLASS, sfx => { const r = wish(save.data); if (r.why) return [r.why]; save.put(r.change); sfx('coin', { vol: .5, pitch: 1.4 }); return [`Plop. ${WISHES[(r.n - 1) % WISHES.length]}`, `The Fountain of Liquidity now holds ${r.n} coin${r.n === 1 ? '' : 's'} of yours. Easy to put in. Try getting it out. That is the other half of liquidity.`]; });
    ups.push((dt, t) => { for (let i = 0; i < n; i++) { const k = (t * .75 + i * .37) % 1, a = i * 2.4, r = .06 + k * .4; pos[i * 3] = Math.sin(a) * r; pos[i * 3 + 1] = 1.32 + k * .75 - k * k * 1.8; pos[i * 3 + 2] = Math.cos(a) * r; } geo.attributes.position.needsUpdate = true; });
  }
  still.traverse(o => { o.castShadow = false; }); bake(still); all.add(still);
  return { all, round, square, targets, state, update(dt, t, beat, sfx, p, v) { state.jump = Math.max(0, state.jump - dt * 1.6); for (const f of ups) f(dt, t, beat, sfx, p, v); } };
}
const CUPS = ['Hot, black, and stronger than your maths. You walk faster for a while.', 'Second-best thing about this place. Your legs are humming.', 'It says HEDGED on the cup. Half coffee, half tea. It is not good. It works.', 'You can hear colours. Mostly green. Off you go.', 'The queue nods at you. You are one of them now.'];
const WISHES = ['You wish for tight spreads.', 'You wish for a client who says thank you.', 'You wish to add 17 and 28 without your fingers. It is 45.', 'You wish for one more coin. That is not how this works.', 'You wish the mop would move out.', 'A pigeon looks into the water. It is counting.'];
export const FRUITS = ['cherry', 'lemon', 'plum', 'bread'];
const FACES = [
  (x, a, b) => { x.fillStyle = '#2fa36b'; x.fillRect(a + 4, b - 2, 1, 5); x.fillStyle = '#e2374f'; x.fillRect(a, b + 3, 4, 4); x.fillRect(a + 5, b + 3, 4, 4); }, (x, a, b) => { x.fillStyle = '#ffcf2a'; x.fillRect(a + 1, b + 1, 7, 6); x.fillRect(a, b + 3, 9, 2); },
  (x, a, b) => { x.fillStyle = '#8a3ac0'; x.fillRect(a + 1, b, 7, 8); x.fillStyle = '#c08aff'; x.fillRect(a + 2, b + 1, 2, 2); }, (x, a, b) => { x.fillStyle = '#c9783a'; x.fillRect(a, b + 1, 9, 6); x.fillStyle = '#ffe0ae'; x.fillRect(a + 2, b + 1, 1, 3); x.fillRect(a + 5, b + 1, 1, 3); },
];
