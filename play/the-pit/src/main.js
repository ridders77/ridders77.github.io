// THE PIT: the shell. The title, the hall with its chats, the pause menu, and one slot for whichever screen is open.
import { createRenderer, free, project, W, H, clamp, lerp } from './kit.js';
import { FINE, text, tape, key, dark, rect, bubble, wrap, width, ticket, bar, C } from './hud.js';
import { createHall, NPCS, CORNER, COACH } from './hall.js';
import { createTitle } from './title.js';
import { RECRUITER, LABEL, putLabel, wholeGame } from './recruiter.js';
import { SCREENS, whyShut } from './screens.js';
import { createAudio } from './audio.js';
import { createSave, reward } from './save.js';
import { LADDER, ready, who, you, outfit } from './cast.js';
import { callOut, plan as plan5 } from './coach-rules.js';
import { calling, noteResult } from './mentor-rules.js';
import { addMiss, award, event, nightOf, repairs, settle, tonight, worn } from './goals.js';
import { wear } from './vending.js';
import { RIVAL_CARDS } from './rivals.js';
import { HALL } from './lines.js';
import { chapter, talkers, ticketNow, post, unread, counted } from './story.js';
import { TOUCH, createTouch } from './touch.js';

/** The 3D. Some browsers cannot start it, so say so kindly, and say what to do about it, in place of a blank page. */
function startPicture() {
  try { return createRenderer(view); } catch (e) {
    const note = $('wait') || document.body.appendChild(Object.assign(document.createElement('p'), { id: 'wait' }));
    note.id = 'sorry'; // the page's own error lines look for #wait, and theirs are less friendly
    note.style.cssText = 'grid-area:1/1;z-index:1;margin:0;padding:20px;max-width:34em;color:#ffe9b0;font:24px/1.3 "Jersey 20",monospace;white-space:pre-line'; $('hud').style.pointerEvents = 'none';
    note.textContent = "The lights won't come on.\n\nThe Pit is drawn in 3D and this browser can't start its 3D part (WebGL 2). Usually one of these fixes it:\n\n"
      + '1. Close other tabs with games or maps in them, then reload this page.\n2. Open it in Chrome or Edge.\n3. In the browser settings, turn on "graphics acceleration" and restart it.\n\nNothing you have saved is lost.';
    throw e;
  }
}
const $ = id => document.getElementById(id), view = $('view'), over = $('hud'), ox = over.getContext('2d');
await Promise.all(['8px "Press Start 2P"', '8px Silkscreen', '23px "Jersey 20"', '31px "Jersey 25"'].map(f => document.fonts.load(f)));
const R = startPicture(), audio = createAudio(), save = createSave(), sfx = (...a) => audio.sfx(...a);
const GOLD = ['#fffbe0', '#ffe06a', '#ff9a3a'], RAIN = .35;

/**
 * The 3D is drawn about 640 pixels wide, then every pixel is blown up by a whole number, so they all stay square and even.
 * The text overlay is drawn at a whole number of screen dots for each letter pixel, then scaled down smoothly.
 */
const FAT = 640;
function fit() {
  if (TOUCH.on) return fitPhone();
  const d = devicePixelRatio || 1, room = Math.min(innerWidth / W, (innerHeight - LABEL) / H) * d;
  const wide = Math.max(1, Math.floor(room * W)), dot = Math.max(1, Math.round(wide / FAT));
  const w = Math.max(320, Math.floor(wide / dot / 16) * 16), h = w * 9 / 16; // 16 at a time keeps both sides whole
  R.size(w, h);
  for (const c of [view, over]) { c.style.width = w * dot / d + 'px'; c.style.height = h * dot / d + 'px'; }
  const dots = Math.max(1, Math.ceil(w * dot / W / FINE - .01));
  if (over.width !== W * FINE * dots) { over.width = W * FINE * dots; over.height = H * FINE * dots; }
}
/** On a phone the picture leaves a strip for each thumb. slow: how many times it has been made lighter, because the phone fell behind. */
let slow = 0, padOut = false, padAt = 0;
function fitPhone() {
  const d = devicePixelRatio || 1, p = buttons.place(W / H, padOut), dot = Math.max(1, Math.round(p.w * d / (slow > 1 ? 440 : FAT)));
  const w = Math.max(320, Math.round(p.w * d / dot / 16) * 16); R.size(w, w * 9 / 16); R.lite = slow;
  for (const c of [view, over]) Object.assign(c.style, { position: 'absolute', gridArea: 'auto', left: p.x + 'px', top: p.y + 'px', width: p.w + 'px', height: p.h + 'px' });
  const dots = clamp(Math.round(p.w * d / W / FINE), 1, 3); if (over.width !== W * FINE * dots) { over.width = W * FINE * dots; over.height = H * FINE * dots; }
}
const buttons = createTouch({ press: (c, again) => keyDown(c, again), release: c => held.delete(c), wake: () => wake() });
/** Fingers or keys: whichever was used last. A laptop with a touch screen can swap between the two. */
function fingers(on) {
  if (TOUCH.on === on) return; TOUCH.on = on; TOUCH.clear();
  if (!on) { buttons.stop(); for (const c of [view, over]) c.style.position = c.style.gridArea = c.style.left = c.style.top = ''; }
  fit();
}

// ---------- what is going on
let mode = 'title';              // 'title', 'hall' or 'screen'
let title = null;               // the alley outside. It goes once you are through the door
let hall = null, hallOld = false; // hallOld: the save changed under it, rebuild when nobody is talking
let trial = null;                // where in the list of versions this screen was opened from, to go back there
let screen = null;               // { name, made, ctx, spec }
let t = 0, fade = 1, fadeTo = 0, after = null, titleK = 1;
let chat = null, menu = null, card = null;
let promotion = false, ceremony = null; // ceremony: { t, cues: [[seconds, what to do]] }, on the game clock
let gain = null, toasts = [], shownXp = save.data.xp, hot = [];
let wokeAt = 0, silent = false, nextListen = 0;
const held = new Set(), turns = {};
fingers(matchMedia('(pointer: coarse)').matches || /[?&]touch\b/.test(location.search)); addEventListener('resize', fit); fit();

const wins = () => save.data.wins.lenny || 0;
/** Who the arrow floats over: Vega, then Lenny, then the first rival you may fight and have not beaten. */
const goal = () => {
  const d = save.data;
  return !d.met.vega || (wins() && calling(save)?.id === 'tryout') ? 'vega' : wins() < 2 ? 'lenny' : RIVAL_CARDS.find(c => !d.wins[c.key] && !c.needs(d))?.key;
};
const ROOMS = Object.keys(SCREENS), effects = () => event(nightOf())?.effects || {};
const setVolume = () => audio.volume({ music: save.data.settings.music * (effects().music ?? 1), // a very quiet night is quiet
  sfx: save.data.settings.sfx });
const playTape = () => audio.hallTape?.(save.data.rooms.vending?.tape || null);
/** Fade out, do it in the dark, fade in. Refused while another one is waiting. */
function cut(f) {
  if (after) return false;
  if (title && mode !== 'title') comeIn();
  fadeTo = 1; after = f; sfx('whoosh', { vol: .4, pitch: .7 }); return true;
}

// ---------- outside
function buildTitle() {
  if (title) free(title.scene);
  title = createTitle({ lit: wins() > 0, rank: save.data.rank, night: wins() ? effects() : {} });
}
/** Through the door: the alley is thrown away and the hall fades in, its camera still settling. */
function comeIn() {
  if (!title) return;
  free(title.scene); title = null; titleK = .5; hall.intro(titleK); fade = 1; fadeTo = 0;
}

// ---------- the hall
function buildHall() {
  const spot = hall && mode !== 'title' ? hall.you.root.position.clone() : null, turn = hall?.you.root.rotation.y;
  if (hall) free(hall.scene);
  outfit.wear = recipe => wear(recipe, worn(save));
  hall = createHall({ hero: you(save.data.rank), lit: wins() > 0, rank: save.data.rank, repairs: repairs(save), night: wins() ? effects() : {}, save });
  hall.rank = save.data.rank; hallOld = false; hall.intro(titleK); openPlaces();
  if (spot) hall.place(spot.x, spot.z, turn);
}
function openPlaces() {
  hall.openPlaces(p => whyShut(p, save.data));
  const p = hall.places.basement; hall.ringing = !save.data.rooms.basement; // until you have been down there once
  p.label = hall.ringing ? 'DEAD PHONE' : 'THE BASEMENT';
  if (p.open) p.verb = hall.ringing ? 'ANSWER IT' : p.label;
  showNews();
}
const told = new Set(); // who has had a turn on this visit to the hall: one chapter each, then back to business
/** The little signs: over people with a new chapter, over your desk for post, and the old ticket on the floor. */
function showNews() {
  const list = wins() ? talkers(save).filter(k => !told.has(k) && (k !== 'bidwell' || !hall.ringing)).slice(0, 3) : []; // three at a time is plenty
  hall.setNews(unread(save) ? [...list, 'desk'] : list); hall.setSlip(ticketNow(save));
  if (list.length && !save.data.seen['hint:mark']) { save.put({ seen: { ...save.data.seen, 'hint:mark': 1 } }); toasts.push({ s: 'A yellow ! means they have a story for you.', t: 0 }); }
}
function deliverPost() {
  const p = save.data.met.vega && post(save); if (!p) return;
  save.put(p.change); toasts.push({ s: p.fresh.length > 1 ? `${p.fresh.length} new letters on your desk.` : `On your desk, from ${p.fresh[0].from.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase())}: ${p.fresh[0].subject}`, t: 0 });
}
/** Say once, on arrival, which rooms have opened. */
function announcePlaces() {
  const fresh = Object.values(hall.places).filter(p => p.open && !p.secret && wins() && !save.data.seen['place:' + p.id]);
  if (!fresh.length) return;
  save.put({ seen: { ...save.data.seen, ...Object.fromEntries(fresh.map(p => ['place:' + p.id, 1])) } });
  toasts.push({ s: fresh.length > 4 ? 'The whole gym is awake. Look for the lit signs.' : `Now open: ${fresh.map(p => p.label.toLowerCase()).join(', ')}.`, t: 0 });
  sfx('door', { vol: .5 });
}
function enterHall() {
  mode = 'hall'; audio.music('hall', { fade: 1.2 });
  if (save.data.met.vega || wins() || save.data.losses.lenny) {
    const on = wins() && event(nightOf()); if (on) toasts.push({ s: `${on.name}. ${on.line}`, t: 0 });
    return announcePlaces();
  }
  card = { a: 'YOUR FIRST NIGHT. JOB TITLE:', b: LADDER[hall.rank - 1].title, c: LADDER[0].line, t: 0 };
}
/** After a promotion: hold still, mend the sign if it is the first win, then the ladder. */
function startCeremony(mend) {
  hall.place(1.2, 4.9, Math.PI); hall.you.pose('hips');
  const showLadder = () => { promotion = false; openScreen('career', { promoted: true }); };
  ceremony = { t: 0, cues: mend ? [[1.1, mendSign], [3.6, showLadder]] : [[.9, showLadder]] };
}
function mendSign() { hall.fixSign(); sfx('neon'); }

// ---------- screens
function openScreen(name, args = {}) {
  if (!SCREENS[name]) { console.warn('no such screen:', name); return false; }
  return cut(() => { closeScreen(); makeScreen(name, args); });
}
function makeScreen(name, args) {
  chat = menu = card = ceremony = null; hall.talkTo = null;
  const spec = SCREENS[name], ctx = createCtx(name, args);
  try {
    const made = spec.make(ctx, args);
    if (!made?.scene || !made.camera) throw new Error(`screen ${name} has no scene or camera`);
    screen = { name, spec, ctx, made }; if (args.trial) trial = args.trial; else if (name === 'versions') trial = null;
  } catch (e) { return stuck(e); }
  mode = 'screen'; if (spec.music) audio.music(args.rival === 'whale' ? 'boss' : spec.music, { fade: .6 });
  if (spec.rain != null) sfx('rain', { vol: spec.rain });
}
/** What every screen is given. See ARCHITECTURE.md. */
function createCtx(name, args) {
  const mine = () => screen?.ctx === ctx;
  const many = SCREENS[name].many, paid = new Set(); // results already banked
  const ctx = {
    save, audio, sfx, hero: you(hall.rank), rank: save.data.rank, seed: args.seed ?? Date.now() >>> 0,
    /** Save a result now, for example when the review comes up. Only the first one counts, unless the screen is marked `many`. */
    record(result) { if (result && (many ? !paid.has(result) : !paid.size)) { paid.add(result); keepResult(result, args.rival, name); } },
    exit(result) { ctx.record(result); if (mine()) cut(backToHall); },
    /** Send a mistake to the Film Room: { skill, q, yours, right, why }. */
    miss(m) { addMiss(save, m); },
    go(next, nextArgs) { if (mine()) openScreen(next, nextArgs); },
  };
  return ctx;
}
function keepResult(result, rival, name) {
  const was = { ...save.data }, before = was.xp, r = reward(save.data, result, rival);
  Object.assign(save.data, r.change);
  if (ready(save.data)) { save.data.rank += 1; promotion = true; }
  const plan = settle(was, save.data, { screen: name, result, rooms: ROOMS }); save.put(plan.change);
  const run = counted(save, name, result); if (run) save.put(run);
  const seen = noteResult(save, result); if (seen) save.put({ rooms: { ...save.data.rooms, coach: seen } }); // what Vega writes on your card
  if (!gain || gain.t > 0) { gain = { xp: 0, coins: 0, t: 0 }; shownXp = before; }
  gain.xp += r.xp; gain.coins += save.data.coins - was.coins;
  for (const s of [result.say, ...plan.notes]) if (s) toasts.push({ s, t: 0 });
}
function closeScreen() {
  if (!screen) return;
  const old = screen; screen = null;
  try { old.made.leave?.(); } catch (e) { console.error(e); }
  free(old.made.scene);
}
const SHOPS = ['vending', 'notebook']; // you may come back from these dressed differently
function backToHall() {
  const music = screen?.spec.music, from = screen?.name, back = trial; trial = null;
  if (RECRUITER) { promotion = false; return from === 'bestbits' ? wholeGame() : openScreen('bestbits'); }
  if (back && from !== 'versions' && !promotion) { if (music) audio.music('hall', { fade: 1.5 }); return openScreen('versions', back); }
  closeScreen(); menu = null; mode = 'hall';
  if (music) audio.music('hall', { fade: 1.5 });
  sfx('rain', { vol: RAIN }); if (SHOPS.includes(from)) { playTape(); hallOld = true; }
  told.clear(); if (from !== 'desk' && from !== 'notebook') deliverPost();
  const mend = wins() > 0 && !hall.signLit;
  if (promotion) return startCeremony(mend);
  if (mend) mendSign();
  if (hallOld || hall.rank !== save.data.rank) buildHall(); else openPlaces();
  announcePlaces();
  const prize = award(save.data);
  if (prize) { save.put(prize.change); for (const s of prize.notes) toasts.push({ s, t: 0 }); sfx('levelup', { vol: .6 }); }
}
/** A broken room must not take the game down with it. */
function stuck(e) {
  console.error(e); toasts.push({ s: 'That door is stuck. Try another one.', t: 0 }); backToHall();
}

// ---------- talking
/** The HALL lines under a key. 'key*' gives one of them, the next one each time. */
function linesFor(k) {
  if (Array.isArray(k)) return k;
  if (!k.endsWith('*')) return HALL[k];
  const all = HALL[k.slice(0, -1)] || ['...'], n = turns[k] = (turns[k] ?? -1) + 1;
  return [all[n % all.length]];
}
function startChat(target, lines, more = {}) {
  const p = target.who || null;
  const card = p ? who(p.key) : { name: target.label, col: target.col };
  chat = { lines, line: 0, n: 0, who: p, at: [target.x, 1.6, target.z], name: card.name, col: card.col, ...more };
  hall.talkTo = p; sfx(p ? 'select' : 'door', { vol: p ? 1 : .4 });
}
function use(target) {
  const d = save.data;
  if (target.use) { const say = target.use(sfx); return say && startChat(target, say); } // something bought from the machine
  if (target.id === 'basement' && target.open && hall.ringing) return startChat(target, HALL.phone, { end: () => openScreen('basement') });
  if (target.id === 'slip') { const q = ticketNow(save); return startChat(target, q.lines, { end: () => { save.put(q.change); showNews(); } }); }
  if (!target.who) return target.open ? openScreen(target.screen, argsOf(target)) : startChat(target, [target.why]);
  const first = target.id === 'vega' && d.met.vega && wins() && calling(save); // what your coach wants comes before her stories, but only once a visit
  if (first && !told.has(`vega-${first.id}`)) { told.add(`vega-${first.id}`); return talkToVega(target); }
  const tale = wins() && !told.has(target.who.key) && chapter(save, target.who.key); if (tale) return hearStory(target, tale);
  if (target.id === 'vega') return talkToVega(target);
  const npc = NPCS.find(n => n.role === target.id && SCREENS[n.screen] && !(n.place && !hall.places[n.place].open));
  if (!npc) return startChat(target, linesFor(target.who.key + '*'));
  const wait = npc.needs?.(d);
  if (wait) return startChat(target, linesFor(wait));
  startChat(target, linesFor(npc.lines?.(d) || target.who.key + '*'), { offer: npc });
}
/** A chapter of somebody's story. ENTER goes through it and on to business; Q leaves it for another visit. */
function hearStory(target, tale) {
  const key = target.who.key, busy = key === 'vega' || NPCS.some(n => n.role === target.id && SCREENS[n.screen]);
  startChat(target, tale.lines, { name: `${who(key).name} ${tale.n}/${tale.of}`, tale: key, end: () => {
    save.put(tale.change); told.add(key); showNews(); sfx(tale.n === tale.of ? 'levelup' : 'coin', { vol: .6 });
    if (tale.note) toasts.push({ s: tale.note, t: 0 });
    if (busy && hall.npcs[target.id] === target.who) use(target); // not if the hall was rebuilt meanwhile
  } });
}
const argsOf = x => (typeof x.args === 'function' ? x.args(save.data) : x.args) || {};
function talkToVega(target) {
  const d = save.data, want = d.met.vega && wins() ? calling(save) : null, tip = wins() ? callOut(save) : null; // your coach: one habit, five minutes, once a night
  if (want) return startChat(target, [want.say], { offer: { screen: 'corner', args: want.args, ask: want.ask } });
  if (!d.met.vega) return startChat(target, HALL.vegaFirst, { end: () => save.put({ met: { ...d.met, vega: 1 } }) });
  const offer = { offer: tip ? COACH : CORNER }, invite = d.rooms.corner ? [] : HALL.vegaCorner; // her corner: said out loud until you have been
  if (!wins()) return d.losses.lenny ? startChat(target, [...linesFor('vegaLost'), ...invite], offer) : startChat(target, linesFor('vegaAgain'));
  const plan = tonight(save, nightOf(), ROOMS), left = plan.tasks.filter(q => !q.done);
  if (!left.length) return startChat(target, [...linesFor('vegaDone*'), ...(tip ? [tip] : invite)], offer);
  startChat(target, [linesFor(save.data.rank > 2 ? `vega${save.data.rank}*` : 'vegaWon*')[0], `Tonight's plan. ${left.map(q => q.text).join('. ')}.`, ...(tip ? [tip] : invite)], offer);
}
function chatNext() {
  const line = chat.lines[chat.line];
  if (chat.n < line.length) { chat.n = line.length; return; }
  if (chat.line < chat.lines.length - 1) { chat.line++; chat.n = 0; sfx('select', { vol: .5 }); return; }
  if (chat.offer && !chat.ask) { chat.ask = true; return; }
  if (chat.offer) { sfx('confirm'); openScreen(chat.offer.screen, argsOf(chat.offer)); return; }
  const end = chat.end; closeChat(); end?.();
}
function closeChat() { chat = null; hall.talkTo = null; if (hallOld) buildHall(); }
function leaveChat() { sfx('back'); if (chat.tale) { told.add(chat.tale); showNews(); } closeChat(); }

// ---------- the menu
function menuLines() {
  const lines = [['MUSIC', 'music'], ['SOUND', 'sfx'], ['FULL SCREEN', 'full']];
  if (screen) lines.push([screen.spec.leave || 'BACK TO THE HALL', 'leave']);
  else if (!ceremony && !card) lines.push([unread(save) ? 'YOUR DESK (NEW POST)' : 'YOUR DESK', 'desk'], ['NOTEBOOK', 'notebook'], ...(wins() ? [[calling(save)?.ask || (plan5(save).done ? "TONIGHT'S FIVE (DONE)" : "TONIGHT'S FIVE, WITH VEGA"), 'coach']] : []), ['CAREER LADDER', 'ladder']);
  return [...lines, ['LEAVE THE GAME', 'site'], ['BACK', 'back']];
}
function openMenu() { menu = { i: 0 }; sfx('move'); screen?.made.paused?.(true); }
function closeMenu() { menu = null; sfx('back'); screen?.made.paused?.(false); }
function menuDo() {
  const k = menuLines()[menu.i][1];
  if (k === 'back') closeMenu();
  if (k === 'full') fullScreen();
  if (k === 'leave') cut(backToHall);
  if (k === 'ladder') openScreen('career');
  if (k === 'notebook') openScreen('notebook');
  if (k === 'desk') openScreen('desk');
  if (k === 'coach') openScreen('corner', calling(save)?.args || { coach: 1 });
  if (k === 'site') location.href = '../../games/';
  if (isFader(k)) setFader(k, save.data.settings[k] >= 1 ? 0 : save.data.settings[k] + .125);
}
const isFader = k => k === 'music' || k === 'sfx';
function setFader(k, v) { save.put({ settings: { ...save.data.settings, [k]: clamp(Math.round(v * 8) / 8) } }); setVolume(); sfx('select'); }
function menuMove([dx, dy]) {
  const n = menuLines().length, k = menuLines()[menu.i][1];
  if (dy) { menu.i = (menu.i + dy + n) % n; sfx('move'); } else if (isFader(k)) setFader(k, save.data.settings[k] + dx * .125);
}
/** Android turns the picture sideways for us once it fills the screen, even with rotation locked. An iPhone cannot, and touch.js turns the page. */
const screenLock = () => globalThis.screen.orientation?.lock?.('landscape');
function fullScreen() {
  if (document.fullscreenElement) return document.exitFullscreen().catch(() => {});
  document.documentElement.requestFullscreen?.().then(() => TOUCH.on && screenLock()).catch(() => {});
}

// ---------- input
const MOVE = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
const OK = ['Enter', 'NumpadEnter', 'Space', 'KeyE'], BACK = ['KeyQ', 'Escape'];
/** Browsers only allow sound after a key or a click, so every one of them tries. */
function wake() {
  audio.unlock(); if (wokeAt) return;
  wokeAt = performance.now(); audio.music('title', { fade: 1 }); sfx('rain', { vol: RAIN });
}
function confirm() {
  if (after) return;
  if (menu) return menuDo();
  if (mode === 'title') { sfx('confirm'); sfx('door', { vol: .6 }); title.enter(); return enterHall(); }
  if (title) return comeIn(); // a second press skips the walk
  if (screen) return screen.made.confirm?.();
  if (ceremony) return;
  if (card) { if (card.t > .6) { card = null; sfx('confirm'); announcePlaces(); } return; }
  if (chat) return chatNext();
  if (hall.target) use(hall.target);
}
function back() {
  if (after || mode === 'title') return;
  if (title) return comeIn();
  if (menu) return closeMenu();
  if (screen) { if (!screen.made.back?.()) openMenu(); return; }
  if (chat) return leaveChat();
  openMenu();
}
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || !e.code) return; // a phone's own keyboard sends no code
  const c = e.code; if (e.isTrusted) fingers(false);
  if (MOVE[c] || OK.includes(c) || BACK.includes(c) || (screen && !/^F\d+$/.test(c))) e.preventDefault();
  keyDown(c, e.repeat);
});
/** Every key comes through here, whether it was pressed on a keyboard or on the screen of a phone. */
function keyDown(c, repeat = false) {
  const move = MOVE[c]; wake(); held.add(c); if (title && mode !== 'title' && move) comeIn();
  if (BACK.includes(c)) { if (!repeat) back(); return; }
  if (OK.includes(c)) { if (!repeat) confirm(); return; }
  if (menu) { if (move) menuMove(move); else if (c === 'KeyF' && !repeat) fullScreen(); return; }
  if (screen && !after && screen.made.press?.(c, repeat)) return;
  if (c === 'KeyF' && !repeat) fullScreen();
  if (c === 'KeyN' && !repeat && mode === 'hall' && !screen && !chat && !card && !ceremony && !after) openScreen('notebook');
}
addEventListener('keyup', e => held.delete(e.code));
addEventListener('blur', () => { held.clear(); buttons.letGo(); });
/** A phone only allows sound, and the whole screen, once the finger has come up again. */
let asked = false;
for (const n of ['pointerup', 'touchend']) addEventListener(n, () => { if (!TOUCH.on) return; wake(); if ((!asked || buttons.waiting) && !document.fullscreenElement) { asked = true; fullScreen(); } }, true);
const pointAt = e => { if (TOUCH.on) { const [a, b] = buttons.at(e), p = buttons.frame.pic; return [(a - p.x) / p.w * W, (b - p.y) / p.h * H]; } const r = over.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
over.addEventListener('pointerdown', e => {
  e.preventDefault(); window.focus(); if (e.pointerType === 'touch') fingers(true); else if (e.pointerType === 'mouse' && e.isTrusted) fingers(/[?&]touch\b/.test(location.search)); wake(); if (after) return;
  const [x, y] = pointAt(e), list = screen && !menu ? screen.made.hot : hot;
  const spot = list?.find(h => x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) || (TOUCH.on && nearest(list, x, y));
  if (spot) return spot.act(x, y);
  if (menu || screen || chat?.ask) return; // on a question or a screen only the buttons work
  if (mode !== 'hall' || title || chat || card || ceremony || !walkTo(x, y)) confirm();
});
/** A finger is blunter than a mouse: the closest thing to press, if it only just missed. */
function nearest(list, x, y) {
  let best = null, far = 9; for (const h of list || []) { const d = Math.hypot(Math.max(h.x - x, 0, x - h.x - h.w), Math.max(h.y - y, 0, y - h.y - h.h)); if (d < far) { far = d; best = h; } }
  return best;
}
/** A click in the hall walks there: to the sign or the person you clicked, or to that bit of floor. A click beside whoever you
 *  are already next to talks to them. */
let trip = null;
function walkTo(x, y) {
  const near = hall.target && hall.promptAt(hall.target, 80), sign = hall.signs.find(s => x >= s.x - 2 && x < s.x + s.w + 2 && y >= s.y - 2 && y < s.y + s.h + 4);
  if (near && !(sign && sign.p !== hall.target) && Math.hypot(x - near[0] - 40, (y - near[1] - 25) * .8) < 55) return false;
  const to = sign ? { x: sign.p.x, z: sign.p.z, id: sign.p.id } : hall.floorAt(x, y); if (!to) return false;
  trip = { ...to, still: 0, px: 9, pz: 9 }; return true;
}
/** One step of that walk, or null when you are there, blocked, or using the keys. */
function stepOf(dt) {
  const p = hall.you.root.position, dx = trip.x - p.x, dz = trip.z - p.z, d = Math.hypot(dx, dz);
  trip.still = Math.hypot(p.x - trip.px, p.z - trip.pz) < dt ? trip.still + dt : 0; trip.px = p.x; trip.pz = p.z;
  if (d < .12 || trip.still > .3 || chat || card || ceremony || (trip.id && hall.target?.id === trip.id)) { trip = null; return [0, 0]; }
  const side = trip.still > .05 ? .9 : 0; return [dx / d - side * dz / d, dz / d + side * dx / d]; // bumped into something: slide round it
}

// ---------- drawing over the 3D
/** A key and what it does, in a dark box you can also click. Returns its width. */
function chip(x, k, label, X, Y, act, { align = 'left', col = '#fff' } = {}) {
  if (TOUCH.chip(k, label)) return 0;
  const w = Math.ceil(width(k) + 7 + 4 + width(label)) + 8; if (align === 'right') X -= w;
  dark(x, X, Y, w, 18); const n = key(x, k, X + 4, Y + 3); text(x, label, X + n + 8, Y + 12, { col });
  if (act) hot.push({ x: X, y: Y, w, h: 18, act });
  return w;
}
function drawChat(x) {
  const c = hall.camera, line = chat.lines[chat.line], rows = wrap(line, 176);
  const w = Math.max(...rows.map(l => width(l, 'txt'))) + 12, h = rows.length * 11 + 8;
  let sx, top, chin;
  if (chat.who) { const v = chat.who.headAt(); [sx, top] = project(c, v.x, v.y + .5, v.z); chin = project(c, v.x, v.y - .5, v.z)[1]; }
  else { [sx, top] = project(c, ...chat.at); chin = top + 12; }
  sx = clamp(sx, 12, W - 12);
  const below = top - h - 4 < 12, Y = below ? chin + 9 : Math.max(12, top - h - 9), high = Y < 38; // high up it has to fit between the tapes in the corners
  const X = high ? clamp(sx - w * .35, 92, 318 - w) : clamp(sx - w * .35, 6, W - w - 6);
  const [bx, by, bw, bh] = bubble(x, rows, X, Y, sx, below ? chin : top, { shown: chat.n });
  if (chat.name) tape(x, chat.name, bx + 4, below ? by + bh - 1 : by - 10, { h: 11, pad: 4, col: chat.col });
  if (chat.n >= line.length && Math.sin(t * 7) > -.2) { // more to come
    rect(x, C.red, bx + bw - 9, by + bh - 6, 5, 2); rect(x, C.red, bx + bw - 8, by + bh - 4, 3, 1);
  }
  if (!chat.ask) { chip(x, 'Q', chat.tale ? 'LATER' : 'LEAVE', 394, 204, leaveChat, { align: 'right', col: '#d9cfee' }); return; }
  const n = chip(x, 'ENTER', chat.offer.ask || 'GO', 112, 200, chatNext);
  chip(x, 'Q', 'NOT YET', 118 + n, 200, leaveChat, { col: '#d9cfee' });
}
/** Coins, and how far the XP has got towards the next job. */
function drawProgress(x) {
  const d = save.data, next = LADDER[hall.rank], from = LADDER[hall.rank - 1].xp, coins = String(d.coins), w = 62 + Math.ceil(width(coins));
  const X = 393 - w, Y = 22, part = next ? clamp((shownXp - from) / (next.xp - from)) : 1;
  dark(x, X, Y, w, 13, '#3a3150', .72);
  rect(x, '#8f5a14', X + 5, Y + 3, 5, 7); rect(x, '#8f5a14', X + 4, Y + 4, 7, 5); // a coin
  rect(x, '#ffcf4a', X + 5, Y + 4, 5, 5); rect(x, '#fff2b0', X + 6, Y + 5, 1, 3);
  text(x, coins, X + 14, Y + 10, { col: '#ffe9b0' }); bar(x, 393 - 44, Y + 4, 39, part, '#ffb627');
  if (next?.wins && !gain && !chat && !toasts.length && wins()) text(x, goal() === 'vega' ? 'VEGA WANTS A WORD' : 'NEXT JOB: BEAT LENNY AGAIN', 8, Y + 24, { col: '#ffe06a', out: '#2a1030' });
  if (next?.beat && !gain && !chat && !toasts.length && d.xp >= next.xp) text(x, 'NEXT JOB: BEAT THE WHALE', 8, Y + 24, { col: '#ffe06a', out: '#2a1030' });
  if (!gain) return;
  const up = clamp(gain.t / .3) * 4, s = `+${gain.xp} XP${gain.coins > 0 ? `  +${gain.coins}` : ''}`;
  text(x, s, 391, Y + 28 - up, { align: 'right', col: '#ffe06a', out: '#2a1030' });
}
function drawToast(x) {
  const q = toasts[0]; if (!q?.t) return;
  const rows = wrap(q.s, 200), w = Math.max(...rows.map(l => width(l, 'txt'))) + 16, h = rows.length * 11 + 8, drop = (1 - clamp(q.t / .2)) * -40;
  dark(x, Math.round(200 - w / 2), 26 + drop, Math.ceil(w), h, '#ffb627', .94);
  rows.forEach((l, i) => text(x, l, 200, 38 + drop + i * 11, { f: 'txt', align: 'center', col: '#fff4dc' }));
}
function drawCard(x) {
  const k = clamp(card.t / .2); rect(x, 'rgba(12,8,24,.92)', 0, 118 - 32 * k, W, 86 * k); if (k < 1) return;
  text(x, card.a, 200, 101, { align: 'center', col: '#ffcf4a' });
  text(x, card.b, 200, 125, { scale: 2, align: 'center', col: '#ffe06a', out: '#120c1c' });
  text(x, card.c, 200, 144, { f: 'txt', align: 'center', col: '#fff4dc' });
  if (TOUCH.on) { if (card.t > .6) TOUCH.chip('ENTER', 'GO ON'); } else if (card.t > .6) { key(x, 'ENTER', 200 - (width('ENTER') + 7) / 2, 155 + (Math.sin(t * 6) > 0 ? 1 : 0)); } // it waits for you, so say so
}
/** How far you are with Vega's three jobs for tonight. The list itself is in the notebook. */
function drawPlan(x) {
  const plan = tonight(save, nightOf(), ROOMS), n = plan.tasks.length; if (!wins() || !n) return;
  const s = plan.left ? `TONIGHT ${n - plan.left}/${n}` : 'PLAN DONE', w = Math.ceil(width(s)) + 12;
  tape(x, s, 7, 22, { col: plan.left ? '#8bd4ff' : '#8affc0' });
  hot.push({ x: 7, y: 20, w, h: 15, act: () => openScreen('notebook', { tab: 1 }) });
}
function drawHall(x) {
  hall.draw?.(x, t, !!(chat || card || ceremony));
  tape(x, 'MAIN HALL  02:00', 7, 7); tape(x, LADDER[hall.rank - 1].title, 393, 7, { align: 'right', col: '#ffb627' });
  if (silent && !chat?.ask) text(x, 'NO SOUND YET. PRESS ANY KEY.', 200, 217, { align: 'center', col: '#ffcf4a', shadow: '#120c1c' });
  if (card) return drawCard(x);
  drawProgress(x);
  if (chat) return drawChat(x);
  drawPlan(x);
  const q = hall.target;
  if (q) {
    const say = q.who ? `TALK TO ${who(q.who.key).name}` : q.open ? q.verb : `LOOK: ${q.label}`; // over the thing itself
    const w = Math.ceil(width('E') + 19 + width(say)), [a, b] = hall.promptAt(q, w);
    rect(x, q.open || q.who ? q.col || who(q.who.key).col || '#ffcf4a' : '#8d84a0', a - 1, b - 1, w + 2, 20); rect(x, '#120c1c', a + w / 2 - 3, b + 19, 7, 1); rect(x, '#120c1c', a + w / 2 - 2, b + 20, 5, 1); rect(x, '#120c1c', a + w / 2 - 1, b + 21, 3, 1);
    if (TOUCH.on) { TOUCH.chip('ENTER', q.who ? 'TALK' : q.open ? 'GO IN' : 'LOOK'); dark(x, a, b, w, 18); text(x, say, a + w / 2, b + 12, { align: 'center' }); hot.push({ x: a, y: b, w, h: 18, act: confirm }); } else chip(x, 'E', say, a, b, confirm);
  } else if (!save.data.met.vega) {
    if (TOUCH.on) { const s = 'THUMB ON THE CIRCLE TO WALK. FIND VEGA', n = Math.ceil(width(s)) + 12; dark(x, 200 - n / 2, 203, n, 18); text(x, s, 200, 215, { align: 'center' }); } else {
    dark(x, 5, 203, 67 + Math.ceil(width('OR CLICK. FIND VEGA')), 18); let k = 8; for (const c of ['W', 'A', 'S', 'D']) k += key(x, c, k, 206) + 1;
    text(x, 'OR CLICK. FIND VEGA', k + 3, 215, { col: '#fff' }); }
  }
  if (TOUCH.on) { TOUCH.stickOn(); TOUCH.chip('N', 'NOTEBOOK'); } else { text(x, 'N NOTEBOOK   Q MENU', 394, 217, { align: 'right', col: '#cdbff2', shadow: '#120c1c' });
  hot.push({ x: 350, y: 203, w: 50, h: 22, act: openMenu }, { x: 290, y: 203, w: 58, h: 22, act: () => openScreen('notebook') }); }
  if (!menu) drawToast(x);
}
const HALL_KEYS = ['W A S D, ARROWS OR CLICK: WALK     E: TALK, GO IN', 'N: NOTEBOOK     Q: MENU, LEAVE     F: FULL SCREEN'];
function drawMenu(x) {
  const lines = menuLines(), step = lines.length > 8 ? 13.6 : 15, h = 30 + lines.length * step, hints = TOUCH.on ? [] : screen ? screen.made.keys || screen.spec.keys || [] : HALL_KEYS;
  if (TOUCH.on) { TOUCH.clear(); TOUCH.chip('UP DOWN', 'CHOOSE'); if (isFader(lines[menu.i][1])) TOUCH.chip('LEFT RIGHT', 'LOUDER'); TOUCH.chip('ENTER', 'DO IT'); TOUCH.chip('Q', 'BACK'); }
  hot = []; rect(x, 'rgba(12,8,24,.72)', 0, 0, W, H); ticket(x, 104, 42, 192, h, { head: 'PAUSED' });
  lines.forEach(([label, k], i) => {
    const y = 74 + i * step; if (i === menu.i) rect(x, '#ffe08a', 110, y - 10, 180, 13);
    text(x, label, 118, y, { col: C.ink });
    if (isFader(k)) bar(x, 200, y - 6, 80, save.data.settings[k], C.green, '#c9b68a');
    const act = px => { menu.i = i; if (isFader(k) && px > 196) setFader(k, (px - 200) / 80); else menuDo(); };
    hot.push({ x: 110, y: y - 11, w: 180, h: step, act });
  });
  if (hints.length) { const w = Math.max(...hints.map(s => width(s))) + 16; dark(x, Math.round(200 - w / 2), 47 + h, Math.ceil(w), hints.length * 13 + 4); } // what is behind must not show through
  hints.forEach((s, i) => text(x, s, 200, 58 + h + i * 13, { align: 'center', col: '#d9cfee' }));
  if (!soundRunning()) text(x, 'NO SOUND YET. PRESS ANY KEY.', 200, 208, { align: 'center', col: '#ffcf4a' });
}
/**
 * A room that draws no keys for a moment (a result coming in, a sum on its way) keeps the number pad it had, so that it does not blink;
 * after that there is one button to go on with. A room that never says which keys it uses gets the arrows and the pad as well.
 */
let lastKeys = { room: null, list: [], at: 0 };
function plainKeys() {
  const now = performance.now(); if (TOUCH.list.length) { lastKeys = { room: screen, list: TOUCH.list, at: now }; return; } if (['crash', 'detective', 'office', 'fight'].includes(screen.name)) return void TOUCH.list.push({}); // these four always say: nothing to press but the menu
  if (lastKeys.room === screen) { if (now - lastKeys.at < 1500 && buttons.wantsPad(lastKeys.list)) TOUCH.list = lastKeys.list; else TOUCH.chip('ENTER', 'OK'); return; }
  if (/TYPE/.test(screen.spec.keys || '')) TOUCH.chip('0-9 . - /', ''); else { TOUCH.chip('LEFT RIGHT', ''); TOUCH.chip('UP DOWN', ''); } TOUCH.chip('ENTER', 'OK');
}
function drawOverlay(x) {
  hot = [];
  if (title) { title.draw(x, t, wokeAt || save.data.met.vega ? 'PRESS ENTER' : 'CLICK TO COME IN'); }
  else if (mode === 'hall') drawHall(x);
  if (screen) { screen.made.draw?.(x, t); if (TOUCH.on) plainKeys(); }
  if (menu) drawMenu(x);
}

// ---------- the loop
const soundRunning = () => { const a = audio.info(); return a.ok && a.state === 'running'; };
function listen() { // twice a second is plenty
  const now = performance.now(); if (now < nextListen) return;
  nextListen = now + 500; silent = !!wokeAt && now - wokeAt > 2000 && !soundRunning();
}
function updateFade(dt) {
  if (title?.going) { fade = clamp((title.k - .84) / .16); return; }
  fade = fadeTo > fade ? Math.min(fadeTo, fade + dt * 3.4) : Math.max(fadeTo, fade - dt * 2.6);
  if (!after || fade < 1) return;
  const f = after; after = null; fadeTo = 0; f();
}
function updateHall(dt, beat) {
  if (mode === 'hall' && !title) titleK = Math.max(0, titleK - dt * .8);
  hall.intro(titleK); hall.goal = goal(); hall.freeze(!!(chat || card || ceremony) || mode === 'title');
  let [mx, mz] = TOUCH.on && !after && !menu ? TOUCH.stick : [0, 0];
  if (!after) for (const c of held) if (MOVE[c]) { mx += MOVE[c][0]; mz += MOVE[c][1]; }
  if (mx || mz) trip = null; else if (trip && !after && !screen && !menu) [mx, mz] = stepOf(dt);
  hall.speaking = false;
  if (chat) {
    const line = chat.lines[chat.line], from = chat.n; chat.n = Math.min(line.length, chat.n + dt * 38);
    if (chat.who) audio.speak(chat.who.key, line, from, chat.n);
    hall.speaking = chat.n < line.length;
  }
  if (card) card.t += dt;
  if (dt) hall.update(dt, t, { mx: clamp(mx, -1, 1), mz: clamp(mz, -1, 1) }, beat, sfx);
  if (mode === 'hall' && fade < .3) updateNews(dt);
  if (!ceremony) return;
  ceremony.t += dt;
  while (ceremony?.cues.length && ceremony.t >= ceremony.cues[0][0] && !after) ceremony.cues.shift()[1]();
}
function updateNews(dt) {
  if (gain) {
    gain.t += dt; shownXp = lerp(shownXp, save.data.xp, 1 - Math.exp(-3 * dt));
    if (gain.t > 3) gain = null;
  } else shownXp = save.data.xp;
  if (!toasts.length || chat || card || ceremony) return;
  toasts[0].t += dt; if (toasts[0].t > 2 + toasts[0].s.length * .06) toasts.shift();
}
function tick(dt) {
  const step = menu ? 0 : dt, b = audio.beat(), beat = { phase: b.phase, beat: b.beat, bar: b.bar };
  t += step; listen(); updateFade(dt);
  if (screen) { try { screen.made.update(step, t, beat, held); } catch (e) { stuck(e); } }
  else if (title) { title.update(step, t, beat, sfx); if (card) card.t += step; if (title.done) comeIn(); }
  else updateHall(step, beat);
  if (pit.quiet) return;
  const v = screen ? screen.made : title || hall; v.grade ||= {}; v.grade.fade = fade; R.draw(v);
  const unit = over.width / W; ox.setTransform(unit, 0, 0, unit, 0, 0); ox.imageSmoothingEnabled = false; ox.clearRect(0, 0, W, H);
  TOUCH.clear(); if (fade < .6) drawOverlay(ox);
  if (!TOUCH.on) return; if (mode === 'title' || !TOUCH.list.length) TOUCH.list = [{ title: true }]; // outside, the whole picture is the button
  const out = buttons.wantsPad(TOUCH.list), pad = out || (padOut && performance.now() - padAt < 5000 && !TOUCH.list.some(c => c.stick || c.pair || /LEFT|UP|ARROWS/.test(c.k))); if (out) padAt = performance.now(); // between two sums the picture stays where it is
  if (pad !== padOut || buttons.moved()) { padOut = pad; fit(); } buttons.show(TOUCH.list);
}

// for tests and the console
const pit = window.pit = {
  run: true, quiet: false, tick, save, audio, confirm, open: openScreen,
  SCREENS,
  get title() { return title; },
  get mode() { return screen ? screen.name : mode; }, get hall() { return hall; }, get screen() { return screen?.made || null; },
  get chat() { return chat; }, get menu() { return menu; }, get gpu() { return R.three.info; }, touch: TOUCH, buttons, get slow() { return slow; },
  get fight() { return screen?.name === 'fight' ? screen.made : null; },
  get career() { return screen?.name === 'career' ? screen.made : null; },
  startFight: seed => openScreen('fight', { ...argsOf(NPCS[0]), seed }),
};
/** Three seconds of pictures that mostly come too late, and the phone gets less to draw. It is never given more again: that would flicker. */
let seen = 0, late = 0;
function keepUp(gap) {
  if (gap > 400 || fade > 0 || document.hidden) return; seen++; if (gap > 24) late++;
  if (seen < 150) return; if (late > 75 && slow < 2) { slow++; fit(); } seen = late = 0;
}
let last = 0, due = 0;
function loop(ms) {
  requestAnimationFrame(loop);
  if (ms < due - 3) return; // a fast screen: 60 pictures a second is enough
  due = Math.max(due, ms - 17) + 1000 / 60;
  const dt = Math.min(.05, (ms - last) / 1000 || .016); if (TOUCH.on) keepUp(ms - last); last = ms; if (pit.run && !(TOUCH.on && buttons.waiting)) tick(dt); // nothing moves while the phone is being turned
}

setVolume(); playTape(); buildHall(); if (RECRUITER) { putLabel(() => openScreen('bestbits')); makeScreen('bestbits', {}); fadeTo = 0; } else buildTitle(); $('wait').remove(); requestAnimationFrame(loop);
save.sync().then(changed => {
  if (!changed) return;
  setVolume(); playTape(); shownXp = save.data.xp;
  if (save.data.met.vega) card = null;
  if (screen || chat || ceremony || after) hallOld = true; else { buildHall(); if (title && !title.going) buildTitle(); }
});
