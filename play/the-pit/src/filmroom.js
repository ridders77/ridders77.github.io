// The Film Room: an old projector that plays back your mistakes. Answer in your head, look, and mark yourself honestly.
// When each reel comes back is decided in goals.js (after 1, 3 and 7 nights, then it is wiped for good).
import { THREE, tex, mat, box, cyl, ball, plane, limb, put, group, at, OL, bake, fx, beam, pool, point, specks, cam, project, clamp, lerp } from './kit.js';
import { make, summon } from './cast.js';
import { text, tape, ticket, rect, dark, wrap, width, bar, C } from './hud.js';
import { due, worn, filmOf, mark, nightOf, addMiss, SKILL_NAMES, WIPE_PAYS } from './goals.js';
import { chatter, chip } from './vending.js';
export { addMiss };

const SHOW = 8, LEADER = 1.8; // reels in one sitting, seconds of countdown before each
const SCREEN = { x: 0, y: 3.3, w: 7.2, h: 3.5, z: -3.3 }, OPEN = .13, SEEN = SCREEN.w / 2 * (1 - OPEN) - .05; // SEEN: half of the sheet that the gathered curtains leave clear

const GOLD = '#e0a848', VELVET = ['#c0263e', '#8a1a30', '#a82038', '#5e1024'];
const SKILL_COL = { market: '#e2574a', mental: '#e08a1a', prob: '#2f9a6a', options: '#3a7ad0', stats: '#8a52c8', bets: '#c8408a' }, SHORT = { market: 'MARKET', mental: 'SUMS', prob: 'CHANCE', options: 'OPTIONS', stats: 'STATS', bets: 'BETS' }, skillCol = k => SKILL_COL[k] || '#6a5a7a';
/** Deep red damask paper with a small gold fan on it. */
const damask = () => tex(32, 32, x => { x.fillStyle = '#4a1734'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#5c1d3e'; for (const [a, b] of [[8, 8], [24, 24]]) for (let i = 0; i < 6; i++) { x.fillRect(a - i, b + i - 4, 1, 9 - i); x.fillRect(a + i, b + i - 4, 1, 9 - i); } x.fillStyle = '#7a3a44'; x.fillRect(8, 3, 1, 3); x.fillRect(24, 19, 1, 3); }, 1.5, 1.5);
const carpet = () => tex(48, 48, x => { x.fillStyle = '#3a1430'; x.fillRect(0, 0, 48, 48); for (const [a, b, c] of [[12, 12, '#a8742a'], [36, 36, '#a8742a'], [36, 12, '#7a2440'], [12, 36, '#7a2440']]) { x.fillStyle = c; for (let i = 0; i < 6; i++) { x.fillRect(a - i, b - 5 + i, 2, 1); x.fillRect(a + i, b - 5 + i, 2, 1); x.fillRect(a - i, b + 5 - i, 2, 1); x.fillRect(a + i, b + 5 - i, 2, 1); } } }, 2, 2);
/** One tip-up seat, seen from behind: a buttoned velvet back with a gold number, and iron arms. */
const seat = (x, y, z, c = '#a82440', worn = 0) => { const d = '#6e1830', g = group(box(.98, .7, .16, c, x, y + .82, z + .3), put(new THREE.CylinderGeometry(.49, .49, .16, 12, 1, false, -Math.PI / 2, Math.PI), c, x, y + 1.17, z + .3, [-Math.PI / 2, 0, 0], [1, 1, .42]), box(.95, .16, .7, d, x, y + .5, z), box(.16, .1, .02, GOLD, x, y + 1.12, z + .385)); for (const s of [1, -1]) g.add(box(.09, .56, .62, '#2a1626', x + s * .54, y + .42, z), box(.13, .07, .5, '#8a5a30', x + s * .54, y + .72, z - .02)); if (worn) g.add(box(.26, .05, .02, '#d8d4c8', x + .14, y + .82, z + .39, [0, 0, .5]), box(.26, .05, .02, '#d8d4c8', x + .14, y + .82, z + .392, [0, 0, -.5])); return OL(g, true); };
const sconce = (x, y, z) => { const g = group(box(.12, .5, .12, GOLD, 0, -.2, .05)); for (let i = -2; i <= 2; i++) g.add(box(.13, .6 - Math.abs(i) * .09, .05, mat(i % 2 ? '#ffb45a' : '#ffd890', { glow: 1.1 }), i * .13, .28 - Math.abs(i) * .05, .08, [0, 0, -i * .24])); return at(OL(g, true), x, y, z); };
/** The little picture palace: a stepped gold frame, boxes at the sides, a raked floor. SEATS leaves out the ones people sit in front of. */
function room() {
  const g = new THREE.Group(), wall = mat('#fff', { map: damask() }), { w, h, y, z } = SCREEN;
  g.add(plane(26, 12, wall, 0, 5, -4), plane(26, 18, mat('#fff', { map: carpet() }), 0, 0, 3, [-Math.PI / 2, 0, 0]), box(8.4, .7, 1.1, '#4a2434', 0, .35, -3.3), box(8.6, .1, 1.2, GOLD, 0, .72, -3.28)); for (let i = 0; i < 9; i++) g.add(box(.34, .3, .1, mat('#ffd890', { glow: .55 }), -3.6 + i * .9, .36, -2.74));
  // the arch, in three steps, like a wireless
  for (const [k, c, d] of [[0, '#8a5a24', .5], [1, GOLD, .32], [2, '#6a2a3a', .16]]) { const a = w / 2 + .22 + k * .27; for (const s of [1, -1]) g.add(box(.27, 5.4, d + .3, c, s * a, 2.95, z)); g.add(box(a * 2 + .27, .27, d + .3, c, 0, y + h / 2 + .16 + k * .26, z)); }
  g.add(OL(group(put(new THREE.CylinderGeometry(1.0, 1.0, .5, 16, 1, false, -Math.PI / 2, Math.PI), GOLD, 0, y + h / 2 + .3, z + .1, [-Math.PI / 2, 0, 0], [1, 1, .55])), true), box(w + .4, h + .3, .08, '#17101c', 0, y, z - .12));
  for (const s of [1, -1]) { g.add(box(.5, 6, .3, '#5e2038', s * 5.3, 3, -3.7), box(.66, .3, .4, GOLD, s * 5.3, 5.0, -3.7), box(.66, .5, .4, '#8a5a24', s * 5.3, .25, -3.7), sconce(s * 5.3, 3.0, -3.5)); g.add(OL(group(box(1.7, .7, 1.8, '#7a2038', s * 6.9, 2.35, -2.6), box(1.8, .1, 1.9, GOLD, s * 6.9, 2.72, -2.6), box(1.7, 2, .1, '#2a0e22', s * 6.9, 3.7, -3.5)), true)); }
  const rows = [[-1.2, -.42, 7, []], [.85, -.34, 6, []], [2.9, 0, 5, [2]]]; let k = 0; for (const [sz, sy, n, skip] of rows) for (let i = 0; i < n; i++) { if (skip.includes(i)) continue; k++; g.add(seat((i - (n - 1) / 2) * 1.3, sy, sz, k === 5 ? '#3a5a9a' : k % 7 === 3 ? '#982038' : '#b02844', k % 6 === 2)); }
  g.add(OL(group(put(new THREE.CylinderGeometry(.2, .15, .42, 10), '#f4ead2', -1.95, 1.28, 1.18), box(.05, .4, .02, '#e2374f', -1.95, 1.28, 1.38), box(.05, .4, .02, '#e2374f', -2.06, 1.28, 1.35), box(.05, .4, .02, '#e2374f', -1.84, 1.28, 1.35), ...Array.from({ length: 9 }, (_, i) => ball(.08, i % 2 ? '#fff0c0' : '#ffd878', -1.95 + Math.sin(i * 2.4) * .12, 1.52 + (i % 3) * .05, 1.18 + Math.cos(i * 2.4) * .12, 1, 5, 4))), true)); // popcorn, left on a seat
  return bake(g);
}
/** Half of the red curtain: deep folds hung from its outer edge, so that squashing it sideways gathers it. */
function drape(side) {
  const g = new THREE.Group(), n = 9, W2 = SCREEN.w / 2 + .12, fold = W2 / n; for (let i = 0; i < n; i++) { const c = VELVET[i % 4], x = -side * (i + .5) * fold; g.add(put(new THREE.CylinderGeometry(fold * .62, fold * .72, SCREEN.h + .35, 6, 1), c, x, 0, (i % 2) * .05), box(fold * 1.05, .14, .16, GOLD, x, -SCREEN.h / 2 - .06, .04 + (i % 2) * .05)); }
  OL(g, true); bake(g); g.position.set(side * W2, SCREEN.y + .02, SCREEN.z + .16); return g;
}
function projector() {
  const reel = c => { const g = group(cyl(.4, .4, .07, 16, '#c9ccd8', 0, 0, 0, [0, 0, Math.PI / 2]), cyl(.13, .13, .11, 8, c, 0, 0, 0, [0, 0, Math.PI / 2])); for (let i = 0; i < 5; i++) for (const s of [1, -1]) g.add(cyl(.085, .085, .01, 8, '#241a36', s * .04, Math.sin(i * 1.257) * .26, Math.cos(i * 1.257) * .26, [0, 0, Math.PI / 2])); return bake(OL(g, true)); };
  const body = bake(OL(group(box(.5, .58, .9, '#4a6a78', 0, 1.6, 0), box(.52, .08, .92, '#6a8a98', 0, 1.9, 0), cyl(.13, .17, .3, 10, '#241a36', 0, 1.65, -.58, [Math.PI / 2, 0, 0]), cyl(.1, .1, .04, 10, mat('#fff6d8', { glow: 2 }), 0, 1.65, -.74, [Math.PI / 2, 0, 0]), box(.6, .1, 1.0, '#2c3c46', 0, 1.27, 0), cyl(.1, .13, .3, 8, '#2c3c46', 0, 2.05, .3), box(.03, .06, .34, mat('#ffb627', { glow: 1.4 }), -.26, 1.65, .05), box(.03, .06, .1, mat('#ff5a4a', { glow: 1.4 }), -.26, 1.5, -.2),
    limb([.22, 1.25, .35], [.4, 0, .55], .035, .035, '#2c3c46', 5), limb([-.22, 1.25, .35], [-.4, 0, .55], .035, .035, '#2c3c46', 5), limb([0, 1.25, -.35], [0, 0, -.55], .035, .035, '#2c3c46', 5), limb([0, 1.9, -.2], [0, 2.3, -.35], .03, .03, '#2c3c46', 4)), true));
  const a = reel('#e2374f'), b = reel('#3fe0c0'); a.position.set(-.12, 2.42, -.38); b.position.set(-.12, 2.36, .42); return { g: group(body, a, b), reels: [a, b] };
}
export function createFilmRoom(ctx) {
  const { save, sfx } = ctx, night = nightOf(), scene = new THREE.Scene(), hot = [], camera = cam(32, [0, 2.95, 9.9], [0, 2.2, -2]);
  scene.fog = new THREE.Fog('#1a0818', 13, 26); scene.add(room());
  const film = projector(); at(film.g, 2.72, .25, 4.7, .33); scene.add(film.g);
  const paper = new THREE.MeshBasicMaterial({ color: '#cfc4a4' }), sheet = fx(put(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), paper, 0, SCREEN.y, -3.36)); scene.add(sheet);
  const drapes = [drape(-1), drape(1)]; scene.add(...drapes);
  // chasing bulbs all round the arch: two sets that take turns
  const bulbs = [0, 1].map(k => { const m = new THREE.MeshBasicMaterial({ color: '#ffd890' }), g = new THREE.Group(), hw = SCREEN.w / 2 + .49, top = SCREEN.y + SCREEN.h / 2 + .42, geo = new THREE.SphereGeometry(.062, 5, 4), spots = []; for (let i = 0; i < 9; i++) spots.push([-hw, 1.25 + i * .44], [hw, 1.25 + i * .44]); for (let i = 1; i < 15; i++) spots.push([-hw + i * hw / 7.5, top]); const pos = []; spots.forEach(([a, b], i) => { if (Math.round((a + b) * 2.3 + i) % 2 !== k && i % 2 !== k) return; const q = geo.toNonIndexed().attributes.position; for (let v = 0; v < q.count; v++) pos.push(q.getX(v) + a, q.getY(v) + b, q.getZ(v) - 2.96); }); geo.dispose(); const all = new THREE.BufferGeometry(); all.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.add(fx(put(all, m))); scene.add(g); return m; });
  const lens = [2.48, 1.92, 3.98], rays = [beam(lens, [0, SCREEN.y, -3.3], .05, 1.95, '#cfe2ff', .13), beam(lens, [-1.1, SCREEN.y + .5, -3.3], .03, .5, '#fff4d8', .1), beam(lens, [1.0, SCREEN.y - .4, -3.3], .03, .6, '#fff4d8', .09), beam(lens, [.2, SCREEN.y + .9, -3.3], .03, .35, '#cfe2ff', .1)], dust = specks(70, [-1.6, 2.4, 1.5, 4.0, -2.6, 3.4], ['#fff6e0', '#cfe2ff'], .028, .8), bounce = point('#ffe9c0', 26, 0, 3.0, -1.7);
  scene.add(...rays, dust, new THREE.HemisphereLight('#7a62b8', '#4a1c34', 1.75), bounce, point('#ffa04a', 16, -5.2, 3.5, -2.6, 8), point('#ffa04a', 16, 5.2, 3.5, -2.6, 8), point('#8ab4ff', 7, 2.0, 2.6, 3.6, 5), pool(-3.95, .03, -.3, 1.5, '#ffb060', .3));
  const hero = make(ctx.hero, { pose: 'sit', hands: 'bare' }); hero.root.position.set(0, .02 - (worn(save).some(k => k === 'cone' || k === 'nest') ? .6 : .12), 2.85); hero.root.rotation.y = Math.PI; scene.add(hero.root);
  const jack = make('jack', { pose: 'fold' }); jack.root.position.set(-4.1, 0, .35); jack.root.rotation.y = .55; scene.add(jack.root);
  // the regulars. They see the backs of most heads in this building
  const crowd = [['moe', -1.95, -1.25, -.42], ['vega', 1.3, -1.25, -.36], ['lemma', 2.6, -1.25, -.2], ['polly', -.65, .8, -.34], ['gary', 3.25, .72, .2]].map(([k, x, z, y], i) => { const p = summon(k, { pose: 'sit', hands: 'bare' }); p.root.position.set(x, y, z); p.root.rotation.y = Math.PI + [.1, -.1, .15, -.1, .2][i]; p.root.traverse(o => { if (o.isMesh && o.layers.mask !== 1) o.visible = false; }); scene.add(p.root); return p; }); crowd[4].root.scale.setScalar(.82);

  const cheerOn = got => crowd.forEach((p, j) => { if (j === 4) return; if (got ? j !== 1 : j === 0) p.play(got ? [['sit', .1 + j * .08], ['cheer', .16], ['cheer', .5]] : [['shrug', .2], ['shrug', .6]], 'sit'); });
  const talk = chatter(ctx, 'jack'), total = filmOf(save).length;
  let reels = due(save, night).slice(0, SHOW), i = 0, state = 'talk', age = 0, tally = { got: 0, not: 0, wiped: 0 }, last = null, flick = 0, tick = 0, waiting = 0, open = 0;
  const reel = () => reels[i], set = s => { state = s; age = 0; };
  const met = save.data.rooms.film?.met;
  const start = () => { if (!met) save.put({ rooms: { ...save.data.rooms, film: { ...save.data.rooms.film, met: 1 } } }); set(reels.length ? 'leader' : 'empty'); if (reels.length) sfx('projector'); };
  const HELLO = ["Film Room! Every time you fluff something in this building, it ends up on a reel.", "I play the question. You answer IN YOUR HEAD. Then we look.", "Then you mark it yourself. Got it, or not yet. Nobody checks. You'd only be fibbing to you.",
    `Get it right and it comes back after 1 night, then 3, then 7. Survive that, and I burn the reel and pay you ${WIPE_PAYS} coins.`];
  if (!met) talk.say(HELLO, start); else if (reels.length) talk.say([`${reels.length} on the reel tonight. Lights!`, `Full house! Well. You. ${reels.length} to watch.`, `Got ${reels.length} here with your name on. Sorry.`][ctx.seed % 3], start); else start();

  function reveal() { set('answer'); sfx('stamp', { vol: .6 }); sfx('pop'); flick = .5; }
  function judge(got) {
    const r = mark(save.data, reel().q, got, night); save.put(r.change); last = { ...r, got }; tally[got ? 'got' : 'not']++; if (r.wiped) tally.wiped++;
    set('marked'); hero.pose(got ? 'cheer' : 'sit', 8); jack.play(got ? [['cheer', .15], ['cheer', .6]] : [['shrug', .2], ['shrug', .6]], 'fold');
    cheerOn(got); sfx(got ? 'combo' : 'whiff'); if (r.wiped) { sfx('clear'); sfx('coin'); sfx('crowdUp', { vol: .5 }); }
  }
  function next() {
    hero.pose('sit', 8); if (++i < reels.length) { sfx('projector', { vol: .7 }); return set('leader'); }
    const n = tally.got + tally.not; set('end'); waiting = due(save, night).length; sfx('bell'); if (tally.not === 0) sfx('crowdUp', { vol: .5 }); if (!tally.got) sfx('sad');
    ctx.record({ xp: 8 * n + 8 * tally.got, coins: 0, skill: bySkill() });
  }
  /** Marked by the player, so it only nudges the skills when there were at least two of a kind. */
  const seen = {}; const bySkill = () => Object.fromEntries(Object.entries(seen).filter(([, v]) => v.length > 1).map(([k, v]) => [k, v.reduce((a, b) => a + b) / v.length]));
  const choose = got => { if (state !== 'answer' || age < .35) return; (seen[reel().skill] ||= []).push(got ? 1 : 0); judge(got); };

  let nudge = 0;
  function confirm() {
    if (talk.next()) return;
    if (state === 'answer') { if (age > .6) { nudge = age; sfx('block', { vol: .4 }); } return; } // you mark yourself here, so ENTER cannot choose for you
    nudge = 0; if (state === 'leader') { set('question'); sfx('tick'); } else if (state === 'question') reveal(); else if (state === 'marked' && age > .3) next(); else if (state === 'end' && waiting && age > .5) ctx.go('film'); else if (state === 'end' && !waiting || state === 'empty') ctx.exit();
  }
  const scr = {
    scene, camera, bg: '#1a0818', grade: { exposure: 1.18, vignette: .42, sat: 1.1 }, hot, confirm, get state() { return state; },
    back() { if (state === 'end' || state === 'empty') { ctx.exit(); return true; } return false; },
    press(code, repeat) {
      if (repeat || talk.busy) return false;
      if (['ArrowLeft', 'KeyA', 'KeyN', 'Digit1'].includes(code)) { choose(false); return true; } if (['ArrowRight', 'KeyD', 'KeyY', 'Digit2'].includes(code)) { choose(true); return true; } return false;
    },
    update(dt, t, beat) {
      age += dt; talk.update(dt); if (state === 'leader') { const n = Math.floor(age / .6); if (n !== tick && n < 3) { tick = n; sfx('tick', { vol: .5 }); } if (age > LEADER) { set('question'); sfx('bell', { vol: .4 }); } }
      const on = state !== 'talk' && state !== 'end', shut = !on || (state === 'leader' && age < .42); flick *= Math.exp(-6 * dt);
      open = clamp(open + (shut ? -dt * 2.6 : dt * (state === 'leader' || state === 'empty' ? 2.1 : 6))); const k = open * open * (3 - 2 * open); drapes.forEach((d, j) => { d.scale.x = lerp(1, OPEN, k) * (1 + Math.sin(t * 1.3 + j) * .006); d.rotation.y = (j ? -1 : 1) * Math.sin(open * Math.PI) * .12; });
      const glow = on ? .94 + Math.sin(t * 47) * .03 + Math.sin(t * 31) * .02 + flick : .28; paper.color.set('#f4e8c6').multiplyScalar(glow); bounce.intensity = on ? 20 * glow * open + 5 : 5; bulbs.forEach((m, j) => m.color.set('#ffd890').multiplyScalar(Math.floor(t * (on ? 2 : 4)) % 2 === j ? 1.7 : .35));
      rays.forEach((m, j) => { m.visible = on; m.material.opacity = [.13, .1, .09, .1][j] * (.75 + Math.sin(t * (13 + j * 7) + j) * .25) * (1 + flick); }); dust.position.set(Math.sin(t * .13) * .2, Math.sin(t * .21) * .14, Math.sin(t * .09) * .2); dust.visible = on;
      for (const p of crowd) p.update(dt, t, beat.phase);
      if (state === 'marked' && last.wiped) { const k = clamp(age * 1.4); paper.color.set('#ffb04a').multiplyScalar(1.2 - k * .5); }
      for (const r of film.reels) r.rotation.x -= dt * (on ? 4 : .2); jack.talking = talk.typing; hero.nodBeat = jack.nodBeat = .6; hero.update(dt, t, beat.phase); jack.update(dt, t, beat.phase);
    },
    draw(x, t) {
      hot.length = 0; const [l, top] = project(camera, -SEEN, SCREEN.y + SCREEN.h / 2, -3.36), [r, bot] = project(camera, SEEN, SCREEN.y - SCREEN.h / 2, -3.36), mid = (l + r) >> 1, w = r - l;
      tape(x, 'THE FILM ROOM', 7, 7); if (reels.length && state !== 'end') tape(x, `REEL ${Math.min(i + 1, reels.length)} OF ${reels.length}`, 393, 7, { align: 'right', col: C.amber });
      if (state !== 'talk' && state !== 'end' && state !== 'empty') drawTickets(x); const ink = '#2a2030', scratch = () => { x.fillStyle = 'rgba(80,50,20,.2)'; const k = Math.floor(t * 12); x.fillRect(l + (k * 37) % w, top, 1, bot - top); x.fillRect(l + (k * 71) % w, top + (k * 13) % 60, 2, 2); };
      if (state === 'question' || state === 'answer' || state === 'marked') { x.fillStyle = 'rgba(90,50,30,.10)'; x.fillRect(l, top, 3, bot - top); x.fillRect(r - 3, top, 3, bot - top); x.fillRect(l, top, w, 2); }
      if (state === 'empty') { text(x, 'NOTHING ON TONIGHT', mid, top + 30, { f: 'big', align: 'center', col: '#8a2c42' }); wrap(total ? `${total} reel${total > 1 ? 's' : ''} in the tin, none due until later. That is the good bit: leave them alone.` : 'No mistakes on film. Go and make some. Every wrong answer in the gym lands here.', w - 30).forEach((s, k) => text(x, s, mid, top + 48 + k * 13, { f: 'txt', align: 'center', col: ink })); }
      if (state === 'leader' && open > .85) { scratch(); if (age > LEADER - .35) { x.fillStyle = '#3a2a30'; x.beginPath(); x.arc(r - 14, top + 12, 5, 0, 7); x.fill(); } const n = 3 - Math.floor(age / .6), k = (age % .6) / .6, cy = (top + bot) >> 1; rect(x, 'rgba(42,32,48,.35)', l, cy, w, 1); rect(x, 'rgba(42,32,48,.35)', mid, top, 1, bot - top); x.fillStyle = 'rgba(42,32,48,.18)'; x.beginPath(); x.moveTo(mid, cy); x.arc(mid, cy, 44, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); x.fill(); text(x, Math.max(1, n), mid, cy + 16, { f: 'big', scale: 4, align: 'center', col: ink }); }
      if (['question', 'answer', 'marked'].includes(state) && open > .8) {
        drawReel(x, reel(), { l, top, bot, mid, w, ink, scratch, t });
      }
      if (state === 'end') { ticket(x, 110, 48, 180, 92, { head: waiting ? 'INTERVAL' : 'THE END' }); const tin = filmOf(save).length;
        [[`${tally.got} got it`, C.green], tally.not && [`${tally.not} not yet: back tomorrow`, C.red], tally.wiped && [`${tally.wiped} burned for ${tally.wiped * WIPE_PAYS} coins`, '#7a3a1a'],
          [waiting ? `${waiting} more to watch tonight` : tin ? `${tin} still in the tin` : 'The tin is empty. Lovely.', ink]].filter(Boolean).forEach(([s, col], k) => text(x, s, 119, 76 + k * 16, { f: 'txt', col })); }
      if (talk.busy) { const [a, b] = project(camera, -3.6, 1.9, -1.4); talk.draw(x, 78, b - 58, a + 26, b - 20, 214); }
      const go = talk.busy ? 'NEXT' : { question: 'SHOW ME', marked: i + 1 < reels.length ? 'NEXT REEL' : 'LIGHTS UP', end: waiting ? 'MORE REELS' : 'OUT', empty: 'OUT', leader: 'SKIP' }[state];
      if (state === 'end' && waiting) chip(x, hot, 'Q', 'OUT', 8, 203, scr.back, '#d9cfee');
      if (state === 'answer') { if (nudge && age - nudge < 2.5) tape(x, 'DID YOU HAVE IT? LEFT OR RIGHT', 362, 144, { align: 'right', col: C.amber }); chip(x, hot, 'LEFT', 'NOT YET', 100, 203, () => choose(false), '#ffb0a0'); chip(x, hot, 'RIGHT', 'GOT IT', 214, 203, () => choose(true), '#8affc0'); } else if (go) chip(x, hot, 'ENTER', go, 164, 203, confirm);
      if (state === 'question') { bar(x, 175, 197, 50, clamp(1 - age / 20), '#ffb627'); }
    },
  };
  /** One ticket for each skill on tonight's bill. The one now showing sticks out; when a skill is done its stub is torn off. */
  function drawTickets(x) {
    let Y = 27; for (const k of [...new Set(reels.map(q => q.skill))]) {
      const left = reels.filter((q, j) => q.skill === k && j >= i).length, now = reel()?.skill === k, X = now ? 9 : 5, w = left ? 62 : 47, col = skillCol(k);
      rect(x, 'rgba(10,4,14,.45)', X + 1, Y + 2, w, 13); rect(x, left ? (now ? '#fff4d0' : '#dcc898') : '#a89878', X, Y, w, 13); rect(x, col, X, Y, 4, 13); for (let j = Y + 1; j < Y + 13; j += 3) { rect(x, '#2a0c1c', X + w - 1, j, 1, 1); if (left) rect(x, '#8a7048', X + 47, j, 1, 1); }
      text(x, SHORT[k] || 'OTHER', X + 7, Y + 10, { col: left ? '#2a2030' : '#4a3a40' }); if (left) text(x, left, X + 55, Y + 10, { align: 'center', col: '#8a1c34' }); Y += 16;
    }
  }
  /** The question on the screen; the answer under it if there is room, otherwise on a strip above the reason. Long text gets tighter lines. */
  function drawReel(x, f, { top, bot, mid, w, ink, scratch, t }) {
    if (state === 'marked' && last.wiped && age < 1.1) for (const [a, b, d] of [[.22, .3, 0], [.7, .62, .1], [.5, .15, .22], [.12, .8, .3], [.88, .25, .16]]) { // the film melts in the gate
      const R = Math.max(0, age - d) * 85, k = 1 - age / 1.1; x.save(); x.beginPath(); x.rect(mid - w / 2, top, w, bot - top); x.clip(); for (const [q, c] of [[1, `rgba(90,30,10,${k * .8})`], [.86, `rgba(255,120,30,${k})`], [.7, `rgba(255,240,190,${k})`]]) { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 14; i++) { const z = R * q * (1 + Math.sin(i * 4.1 + a * 9) * .16); x.lineTo(mid - w / 2 + a * w + Math.cos(i * .449) * z, top + b * (bot - top) + Math.sin(i * .449) * z); } x.fill(); } x.restore();
    }
    scratch(); const shown = state !== 'question', why = shown && f.why ? wrap(f.why, 316) : [], whyTop = why.length ? 198 - why.length * 12 - 18 : 198;
    const ans = wrap(f.right, 318), H = 5 + 12 * ans.length, rows = wrap(f.q, w - 14), floor = shown ? Math.min(bot, whyTop - H - 3) : bot - 16, tight = rows.length * 12 + 20 > floor - top;
    if (shown && tight) { // a long one: the question moves on to a wide card, so that no line has to squeeze
      const wide = wrap(f.q, 318), h = wide.length * 12 + 7; ticket(x, 34, top - 1, 332, h, { perf: 't' }); wide.forEach((s, k) => text(x, s, 41, top + 12 + k * 12, { f: 'txt', col: ink }));
    }
    if (!tight) text(x, SKILL_NAMES[f.skill]?.[0] || 'GENERAL FLUFFING', mid, top + 13, { align: 'center', col: '#8a2c42' });
    const Y = top + (tight ? 13 : 29), lh = clamp(Math.floor((floor - Y + 4) / rows.length), 9, 12);
    if (!shown || !tight) rows.forEach((s, k) => text(x, s, mid, Y + k * lh, { f: 'txt', align: 'center', col: ink }));
    if (!shown) { if (Math.sin(t * 5) > -.5) text(x, 'ANSWER IT IN YOUR HEAD', mid, bot - 5, { align: 'center', col: '#7a6a4a' }); return; }
    const y = tight ? 999 : Y + rows.length * lh, stamp = state === 'marked' && (last.wiped ? `BURNED! +${WIPE_PAYS} COINS` : last.got ? `GOT IT. BACK IN ${last.next} NIGHT${last.next > 1 ? 'S' : ''}` : 'NOT YET. SEE IT TOMORROW');
    const tint = last?.got ? '#6dffb0' : '#ffb0a0', said = `YOU SAID ${f.yours}`;
    if (y + 32 < whyTop && width(f.right, 'big') * 2 < w - 12) {
      text(x, f.right, mid, y + 14, { f: 'big', scale: 2, align: 'center', col: '#1a7a4c' });
      if (stamp) tape(x, stamp, mid, y + 20, { align: 'center', col: tint }); else if (f.yours) text(x, wrap(`LAST TIME ${said}`, w - 8, 'cap')[0], mid, y + 29, { align: 'center', col: '#a82438' });
    } else {
      const both = ans.length < 2 && width(f.right, 'txt') + width(said) + 30 < 320, top2 = whyTop - H - 1; dark(x, 34, top2, 332, H, '#6dffb0', .95); ans.forEach((s, k) => text(x, s, 41, top2 + 12 + k * 12, { f: 'txt', col: '#8affc0' }));
      if (stamp) tape(x, stamp, 362, top2 + (width(f.right, 'txt') + width(stamp) > 310 ? -11 : 3), { align: 'right', col: tint }); else if (f.yours && both) text(x, said, 360, top2 + 12, { align: 'right', col: '#ff9aa8' });
    }
    if (why.length) { ticket(x, 34, whyTop, 332, 198 - whyTop, { head: 'WHY', headCol: C.green, perf: 'b' }); why.forEach((s, k) => text(x, s, 41, whyTop + 23 + k * 12, { f: 'txt', col: ink })); }
  }
  return scr;
}
