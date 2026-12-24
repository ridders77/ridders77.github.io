// The reasons to come back: trophies, Vega's plan for tonight, night events, the shop, the capsule toys, the film list and the
// bread auction. Pure functions of the save: no page code, no clock except nightOf(). Everything that changes a save returns
// `change`, ready for save.put(change).
const isMap = x => !!x && typeof x === 'object' && !Array.isArray(x);
/** Accepts the save object or its data. */
export const dataOf = s => (isMap(s?.data) ? s.data : s || {});
const sum = o => Object.values(o || {}).reduce((a, b) => a + (Number(b) || 0), 0);
const size = o => Object.keys(o || {}).length;
export const SKILL_NAMES = {
  market: ['MARKET MAKING', 'Two prices, both good, whoever is asking.'], mental: ['MENTAL MATHS', 'Sums done before the client blinks.'],
  prob: ['PROBABILITY', 'How likely, and what that is worth.'], options: ['OPTIONS', 'Paying for the right to choose later.'],
  stats: ['STATISTICS', 'Telling a pattern from a fluke.'], bets: ['BET SIZING', 'How much, not just which way.'],
};
const SKILLS = Object.keys(SKILL_NAMES);

// ---------- dates. A night runs until 5 in the morning, so playing past midnight does not break it in two.
const two = n => String(n).padStart(2, '0');
export function nightOf(now = new Date()) {
  const d = new Date(now.getTime() - 5 * 3600e3);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
/** '2026-12-31' and 1 give '2027-01-01'. Counted in UTC, so no day is ever 23 hours long. */
export const addDays = (night, n) => new Date(Date.parse(night + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
/** A repeatable random stream from any text (FNV hash, then mulberry32). */
export function dice(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (rand, a, b) => a + Math.floor(rand() * (b - a + 1)), pick = (rand, a) => a[Math.floor(rand() * a.length)];

// ---------- night events
export const PURSE = 30; // for each ring win on champion night
export const EVENTS = [
  { id: 'powercut', name: 'POWER CUT', line: 'Someone ran the kettle and the servers. We fight by torchlight.', effects: { dark: true } },
  { id: 'leak', name: 'LEAK NIGHT', line: 'The roof has gone liquid. Mind the buckets.', effects: { leak: true } },
  { id: 'payday', name: 'PAYDAY', line: 'It is payday. Everything pays double coins tonight.', effects: { coins: 2 } },
  { id: 'champion', name: 'VISITING CHAMPION', line: `A champion is hiding in the crowd. Each win in the ring tonight: ${PURSE} coins.`, effects: { champion: true } },
  { id: 'quiet', name: 'VERY QUIET NIGHT', line: 'Nobody shouting. Nobody short. Good night for sums.', effects: { quiet: true, music: .4 } },
];
/** What is on tonight, or null. About two nights in five have something. */
export function event(night) {
  const rand = dice('event ' + night);
  return rand() < .4 ? pick(rand, EVENTS) : null;
}

// ---------- the shop. slot: only one thing in each can be worn at once.
export const SHOP = [
  { id: 'cone', kind: 'wear', slot: 'hat', name: 'Traffic cone', price: 20, line: 'Slows people down. Mostly you.' },
  { id: 'bobble', kind: 'wear', slot: 'hat', name: 'Bobble hat', price: 25, line: 'Knitted by Vega. Do not mention the hole.' },
  { id: 'loaf', kind: 'wear', slot: 'hat', name: 'Loaf of bread', price: 30, line: 'Technically a hat. Gary will not stop looking.' },
  { id: 'nest', kind: 'wear', slot: 'hat', name: 'Pigeon, sitting', price: 45, line: 'She chose you. There is no returns policy.' },
  { id: 'crown', kind: 'wear', slot: 'hat', name: 'Paper crown', price: 60, line: 'King of a very small spreadsheet.' },
  { id: 'gloves-green', kind: 'wear', slot: 'gloves', name: 'Profit green gloves', price: 15, line: 'Lift with these.' },
  { id: 'gloves-pink', kind: 'wear', slot: 'gloves', name: 'Hot pink gloves', price: 15, line: 'Visible from the back office.' },
  { id: 'gloves-gold', kind: 'wear', slot: 'gloves', name: 'Gold gloves', price: 55, line: 'Gold-coloured. Priced like gold. Not gold.' },
  { id: 'hivis', kind: 'wear', slot: 'body', name: 'Hi-vis jacket', price: 25, line: 'Walk in anywhere. Nobody asks.' },
  { id: 'robe-red', kind: 'wear', slot: 'body', name: 'Red ring robe', price: 50, line: 'Says CHAMP on the label. Only the label.' },
  { id: 'robe-silk', kind: 'wear', slot: 'body', name: 'Midnight robe', price: 80, line: 'Stars and moons. Very bad for grip.' },
  { id: 'tash', kind: 'wear', slot: 'face', name: 'Stick-on moustache', price: 10, line: 'Adds ten years and a pension.' },
  { id: 'monocle', kind: 'wear', slot: 'face', name: 'Monocle', price: 35, line: 'See half the market twice as well.' },
  { id: 'duck', kind: 'wear', slot: 'extra', name: 'Rubber duck ring', price: 40, line: 'For when you are underwater.' },
  { id: 'cape', kind: 'wear', slot: 'extra', name: 'Curtain cape', price: 40, line: 'The office is now quite bright.' },
  { id: 'tape-1', kind: 'tape', name: 'Limit Order Lullaby', price: 30, line: 'Side A: resting. Side B: also resting.' },
  { id: 'tape-2', kind: 'tape', name: 'Photocopier Funk', price: 30, line: 'Recorded live by the paper jam.' },
  { id: 'tape-3', kind: 'tape', name: 'Last Train, No Ticket', price: 40, line: 'For walking home in the rain with a thesis.' },
  { id: 'tape-4', kind: 'tape', name: 'Fire Drill Disco', price: 40, line: 'Please leave by the nearest groove.' },
  { id: 'poster', kind: 'prop', name: 'A framed poster', price: 25, line: 'A cat on a rope. The cat is hedged.' },
  { id: 'plant', kind: 'prop', name: 'One brave plant', price: 25, line: 'Lives on coffee. Relatable.' },
  { id: 'rug', kind: 'prop', name: 'A big rug', price: 35, line: 'Covers the stain. Do not ask about the stain.' },
  { id: 'lamp', kind: 'prop', name: 'A warm lamp', price: 35, line: 'Now you can see the damp.' },
  { id: 'heater', kind: 'prop', name: 'A working heater', price: 50, line: 'First warmth in here since 1998.' },
  { id: 'fishtank', kind: 'prop', name: 'A fish tank', price: 80, line: 'Two fish. One is long, one is short.' },
  // the big ones: they stand in the hall, and most of them do something. How they look: treats.js
  { id: 'lava', kind: 'big', name: 'A lava lamp, person-sized', price: 60, line: 'Goes by your desk. The best chart in the building.' },
  { id: 'gong', kind: 'big', name: 'A gong', price: 90, line: 'For good news. Or lunch. Bang it and see.' },
  { id: 'coffee', kind: 'big', name: 'A proper coffee machine', price: 120, line: 'People will queue. One coin a cup, and you walk faster.' },
  { id: 'carpet', kind: 'big', name: 'A red carpet', price: 140, line: 'All the way to the ring. The press comes with it.' },
  { id: 'throne', kind: 'big', name: 'A throne for your desk', price: 160, line: 'Good for the back. Terrible for the ego.' },
  { id: 'hoover', kind: 'big', name: 'A robot hoover', price: 180, line: 'It goes round and round. The cat has plans.' },
  { id: 'fruit', kind: 'big', name: 'An honest fruit machine', price: 220, line: 'The odds are on the front. Some nights it is even a good bet.' },
  { id: 'portraits', kind: 'big', name: 'Portraits of your wins', price: 250, line: 'Everyone you have beaten, in oils, with the black eye.' },
  { id: 'pension', kind: 'big', name: "The arcade's pension", price: 300, line: 'Pays 10 coins a night, for ever. How many nights to break even?' },
  { id: 'statue', kind: 'big', name: 'A bronze statue of you', price: 400, line: 'We rang to check the spelling of your name. Bad line.' },
  { id: 'disco', kind: 'big', name: 'A disco floor', price: 500, line: 'Goes round the ring. Has a pink button. Jack says no.' },
  { id: 'fountain', kind: 'big', name: 'A Fountain of Liquidity', price: 800, line: 'Money goes in easily. That is only half of liquidity.' },
  { id: 'crisps', kind: 'snack', name: 'Spread and onion crisps', price: 2, line: 'The gap between crisps is where they make their money.' },
  { id: 'choc', kind: 'snack', name: 'Half a chocolate bar', price: 3, line: 'It was a whole one at the open.' },
  { id: 'soup', kind: 'snack', name: 'Hot soup, no cup', price: 2, line: 'You held out your hands. A brave trade.' },
  { id: 'gum', kind: 'snack', name: 'Mean-reverting gum', price: 1, line: 'However far you stretch it, it comes back.' },
  { id: 'fizz', kind: 'snack', name: 'Fizzy volatility', price: 3, line: 'You opened it. It went everywhere. As expected.' },
];
export const item = id => SHOP.find(s => s.id === id);
const room = (d, id) => (isMap(d.rooms?.[id]) ? d.rooms[id] : {});
const withRoom = (d, id, more) => ({ ...d.rooms, [id]: { ...room(d, id), ...more } });
export const owns = (d, id) => !!room(d, 'vending').own?.[id];
export const worn = s => [room(dataOf(s), 'vending').worn].flat().filter(id => item(id)?.kind === 'wear');
const ofKind = (s, ...kinds) => SHOP.filter(i => kinds.includes(i.kind) && owns(dataOf(s), i.id)).map(i => i.id);
/** Only the six things that mend the gym. */
export const mended = s => ofKind(s, 'prop');
/** Everything bought that stands in the hall: the six repairs and the big silly things. */
export const repairs = s => ofKind(s, 'prop', 'big');
export const tapes = s => SHOP.filter(i => i.kind === 'tape' && owns(dataOf(s), i.id)).map(i => i.id);

const short = n => `${n} coin${n === 1 ? '' : 's'} short.`;
/** Buy one thing. Returns { change } or { why }. Clothes go straight on; snacks are eaten, but counted. */
export function buy(d, id) {
  const it = item(id), v = room(d, 'vending');
  if (!it) return { why: 'That slot is empty.' };
  if (it.kind !== 'snack' && owns(d, id)) return { why: 'You have that already.' };
  if ((d.coins || 0) < it.price) return { why: short(it.price - (d.coins || 0)) };
  const more = it.kind === 'snack' ? { snacks: (v.snacks || 0) + 1 } : { own: { ...v.own, [id]: 1 } };
  const bought = { ...d, coins: d.coins - it.price, rooms: withRoom(d, 'vending', more) };
  if (it.kind === 'wear') bought.rooms = toggleWear(bought, id).change.rooms;
  if (it.kind === 'tape') bought.rooms = withRoom(bought, 'vending', { tape: id });
  return { change: { coins: bought.coins, rooms: bought.rooms }, item: it };
}
/** Put something on (taking off what was in its slot), or take it off. */
export function toggleWear(d, id) {
  const now = worn(d), slot = item(id)?.slot;
  const next = now.includes(id) ? now.filter(k => k !== id) : [...now.filter(k => item(k).slot !== slot), id];
  return { change: { rooms: withRoom(d, 'vending', { worn: next }) } };
}

// ---------- the big things that do something. Each returns { change, ... } or { why }
const pay = (d, more, coins) => ({ coins: d.coins + coins, rooms: withRoom(d, 'vending', more) });
const counter = (key, broke) => d => { if (!(d.coins >= 1)) return { why: broke }; const n = (room(d, 'vending')[key] || 0) + 1; return { n, change: pay(d, { [key]: n }, -1) }; };
export const sip = counter('coffees', 'One coin a cup. You have no coins. You smell it instead. It helps a bit.');
export const wish = counter('wishes', 'No coins. You throw in an apology.');
/**
 * The honest fruit machine: 3 reels, 4 fruits, all equally likely, so 4 x 4 x 4 = 64 ways to land.
 *   three the same: 4 ways (one for each fruit), chance 4/64 = 1/16. Pays the jackpot J.
 *   two the same: 4 fruits x 3 others x 3 places for the odd one = 36 ways, chance 9/16. Pays the 5 back.
 *   all different: 4 x 3 x 2 = 24 ways, chance 6/16. Pays nothing.
 * A pull is worth J/16 + 5 x 9/16 = J/16 + 2.8125 and costs 5, so it is a good bet only when J is more than 35.
 */
export const FRUIT = { cost: 5, kinds: 4, pulls: 10 };
export const jackpot = night => int(dice('fruit ' + night), 10, 30) * 2; // 20 to 60, printed on the machine
export const pullWorth = J => J / 16 + FRUIT.cost * 9 / 16;
export const pullsLeft = (d, night = nightOf()) => { const f = room(dataOf(d), 'vending').fruit; return FRUIT.pulls - (f?.night === night ? f.n : 0); };
export function pull(d, random, night = nightOf()) {
  const left = pullsLeft(d, night), J = jackpot(night), good = pullWorth(J) > FRUIT.cost;
  if (left <= 0) return { why: `Closed for the night. Tonight a pull was worth ${pullWorth(J).toFixed(2)} on average, and cost ${FRUIT.cost}. ${good ? 'A good bet, whatever it paid.' : 'A bad bet, whatever it paid.'}` };
  if (d.coins < FRUIT.cost) return { why: `${FRUIT.cost} coins a pull. You have ${d.coins}. The machine looks away politely.` };
  const reels = [0, 1, 2].map(() => Math.floor(random() * FRUIT.kinds)), kinds = new Set(reels).size, pays = kinds === 1 ? J : kinds === 2 ? FRUIT.cost : 0;
  return { reels, pays, say: kinds === 1 ? `THREE THE SAME! ${J} coins!` : kinds === 2 ? `Two the same. Your ${FRUIT.cost} back.` : 'All different. Nothing.', change: pay(d, { fruit: { night, n: FRUIT.pulls - left + 1 } }, pays - FRUIT.cost) };
}
/** The arcade machine's pension: 10 coins for each night since you last came, a week at most, so 300 / 10 = 30 nights to break even. */
export const PENSION = { pays: 10, most: 7 };
export function pension(d, night = nightOf()) {
  const p = room(d, 'vending').pension || {}, since = p.night ? Math.round((Date.parse(night) - Date.parse(p.night)) / 864e5) : 1;
  if (since < 1) return { why: 'The pig is empty. It fills up again tomorrow night. That is the whole idea of a pension.' };
  const nights = Math.min(PENSION.most, since), pays = nights * PENSION.pays, total = (p.total || 0) + pays;
  return { nights, pays, total, change: pay(d, { pension: { night, total } }, pays) };
}

// ---------- capsule toys
export const CAPSULE = 8, TRADE_IN = 4;
export const TOYS = [
  ['Bull in a Tie', 'Only looks up. Neck trouble.'], ['Bear with a Brolly', 'Was right about the rain.'], ['Hedge Hog', 'Never fully exposed.'],
  ['Theta Tortoise', 'Loses a little every day. Calm about it.'], ['Sideways Crab', 'Expert in markets that go nowhere.'],
  ['Spread Octopus', 'Eight arms, eight quotes, no lunch.'], ['Black Swan', 'Nobody saw it coming. Four coins on resale.'],
  ['Long Giraffe', 'Very, very long.'], ['Short Sausage Dog', 'Short everything. Also just short.'],
  ['Stop-Loss Sloth', 'Will get out. Eventually.'], ['Pocket Whale', 'Moves the desk when it sneezes.'], ['Fat Finger Frog', 'Meant to press the other one.'],
  ['Arbitrage Fox', 'Sells you your own hat.'], ['Night Desk Owl', 'Covers Tokyo. Hoots in pips.'],
  ['Noise Trader Duck', 'Quacks at random. Beats most funds.'], ['Golden Pigeon', "Gary's cousin. They don't speak."],
].map(([name, line], id) => ({ id, name, line }));
export const collected = s => { const c = room(dataOf(s), 'vending').toys || {}; return TOYS.filter(t => c[t.id]); };
/** One turn of the handle. Always a new toy until the set is complete; after that a double, swapped for a few coins back. */
export function capsule(d, random) {
  if ((d.coins || 0) < CAPSULE) return { why: short(CAPSULE - (d.coins || 0)) };
  const have = room(d, 'vending').toys || {}, left = TOYS.filter(t => !have[t.id]), double = !left.length;
  const toy = pick(random, double ? TOYS : left), coins = d.coins - CAPSULE + (double ? TRADE_IN : 0);
  return { toy, double, change: { coins, rooms: withRoom(d, 'vending', { toys: { ...have, [toy.id]: 1 } }) } };
}

// ---------- trophies
const wins = (d, k) => (k ? d.wins?.[k] || 0 : sum(d.wins)), losses = d => sum(d.losses), skill = (d, k) => d.skills?.[k] || 0;
const beaten = d => size(d.wins), goals = d => room(d, 'goals'), shop = d => room(d, 'vending'), grades = d => Object.values(d.best || {});
const T = (id, name, line, test, secret = false) => ({ id, name, line, test, secret });
const skillCup = (k, name) => T('skill-' + k, name, `${SKILL_NAMES[k][0].toLowerCase()} at 60 or more`, d => skill(d, k) >= 60);
const SAME = { tup: 'zip', mos: 'pon', sal: 'bro' }, offers = d => new Set(Object.keys(room(d, 'office').day?.offers || {}).map(k => SAME[k] || k)).size; // two firms at each of the three steps
export const TROPHIES = [
  T('signed', 'NAME ON THE DOOR', 'Meet Vega', d => !!d.met?.vega),
  T('first', 'FIRST BLOOD, MOSTLY HIS', 'Win a fight', d => wins(d) >= 1),
  T('lost', 'CHARACTER BUILDING', 'Lose a fight', d => losses(d) >= 1),
  T('comeback', 'BACK FOR MORE', 'Have a win and a loss against the same rival', d => Object.keys(d.wins || {}).some(k => d.losses?.[k])),
  T('wins5', 'HIGH FIVE, WITH GLOVES', 'Win 5 fights', d => wins(d) >= 5),
  T('wins15', 'REPEAT CUSTOMERS', 'Win 15 fights', d => wins(d) >= 15),
  T('wins40', 'PLEASE LEAVE SOME', 'Win 40 fights', d => wins(d) >= 40),
  T('lenny3', 'STOP CALLING ME', 'Beat Lenny 3 times', d => wins(d, 'lenny') >= 3),
  T('rivals3', 'KNOWN TO SEVERAL', 'Beat 3 different rivals', d => beaten(d) >= 3),
  T('rivals6', 'HALF THE CHRISTMAS PARTY', 'Beat 4 different rivals', d => beaten(d) >= 4),
  T('rivals9', 'EATING LUNCH ALONE', 'Beat all 5 rivals, Whale included', d => beaten(d) >= 5),
  T('gradeA', 'STRAIGHT A', 'Get an A or an S on anything', d => grades(d).some(g => g === 'A' || g === 'S')),
  T('gradeS', 'S IS ABOVE A. NOBODY KNOWS WHY', 'Get an S on anything', d => grades(d).includes('S')),
  T('best5', 'PERSONAL BESTS, PLURAL', 'Hold 5 records', d => size(d.best) >= 5),
  T('rank2', 'FREE FLEECE', 'Become an Analyst', d => d.rank >= 2),
  T('rank4', 'SHADES INDOORS', 'Become a Trader', d => d.rank >= 4),
  T('rank6', 'BRACES FOR IMPACT', 'Become Head of Desk', d => d.rank >= 6),
  T('rank7', 'NOBODY KNOWS WHAT YOU DO', 'Become a Partner', d => d.rank >= 7),
  skillCup('market', 'TWO-WAY PERSON'), skillCup('mental', 'HUMAN CALCULATOR, SLIGHTLY DENTED'), skillCup('prob', 'LIKELY STORY'),
  skillCup('options', 'KEEPING THEM OPEN'), skillCup('stats', 'SIGNIFICANT OTHER'), skillCup('bets', 'SENSIBLE GAMBLER'),
  T('even', 'NO WEAK LEG', 'Every skill at 30 or more', d => SKILLS.every(k => skill(d, k) >= 30)),
  T('master', 'SHOW-OFF', 'Any skill at 90 or more', d => SKILLS.some(k => skill(d, k) >= 90)),
  T('rooms3', 'NOSY', 'Have a go in 3 rooms', d => playRooms(d) >= 3),
  T('rooms6', 'HAS KEYS TO EVERYTHING', 'Have a go in 6 rooms', d => playRooms(d) >= 6),
  T('coins100', 'PETTY CASH', 'Hold 100 coins at once', d => d.coins >= 100),
  T('coins300', 'NOT SO PETTY', 'Hold 300 coins at once', d => d.coins >= 300),
  T('plan1', 'DID AS TOLD', "Finish one of Vega's plans", d => goals(d).plans >= 1),
  T('plan7', "TEACHER'S PET", "Finish 7 of Vega's plans", d => goals(d).plans >= 7),
  T('streak3', 'THIS IS A HABIT NOW', 'Train 3 nights in a row', d => goals(d).longest >= 3),
  T('streak7', 'WHAT IS A WEEKEND', 'Train 7 nights in a row', d => goals(d).longest >= 7),
  T('film1', 'DIRECTOR\'S CUT', 'Wipe a mistake in the Film Room', d => room(d, 'film').wiped >= 1),
  T('film10', 'NOTHING LEFT TO SHOW', 'Wipe 10 mistakes', d => room(d, 'film').wiped >= 10),
  T('repair', 'LANDLORD MATERIAL', 'Buy all six gym repairs', d => mended(d).length >= 6),
  T('toys8', 'DESK ZOO', 'Collect 8 capsule toys', d => collected(d).length >= 8),
  T('toys16', 'ENDANGERED WALLET', 'Collect all 16 capsule toys', d => collected(d).length >= TOYS.length),
  T('snacks', 'BALANCED DIET', 'Buy 10 snacks', d => shop(d).snacks >= 10, true),
  T('outfit', 'CASUAL FRIDAY WENT TOO FAR', 'Wear something in every slot', d => worn(d).length >= 5, true),
  T('loafer', 'BAIT', 'Visit the roof with a loaf on your head', d => !!room(d, 'roof').loaf, true),
  T('unlucky', 'STATISTICALLY DUE', 'Lose 13 fights. That is not how it works', d => losses(d) >= 13, true),
  T('broke', 'FULLY INVESTED', 'Own 5 things and exactly no coins', d => d.coins === 0 && size(shop(d).own) >= 5, true),
  T('day1', 'STARTS ON MONDAY', 'Get an offer on a Full Day', d => offers(d) >= 1),
  T('day3', 'THREE DESKS, ONE CHAIR', 'Get an offer at all three steps up', d => offers(d) >= 3),
  T('crash3', 'IT ALL STILL FITS', "Finish all five of Vega's bad days", d => { const c = room(d, 'crash'); return !!(c.goes && c.goes98 && c.goes10 && c.goes20 && c.goes21); }),
];
const playRooms = d => Object.keys(d.rooms || {}).filter(k => !['goals', 'vending', 'film', 'notebook', 'versions', 'ring'].includes(k)).length;
const safe = (t, d) => { try { return !!t.test(d); } catch { return false; } };
/** Won for good: once written in seen, spending the coins does not take it away. */
export const hasTrophy = (s, t) => { const d = dataOf(s); return !!d.seen?.['trophy:' + t.id] || safe(t, d); };
// ---------- what to do next about a weak skill: the room, and the exact thing in it
/** Which of Vega's drills works on each mistake a fight can name. */
export const DRILL_FOR = { fair: 'fair', tight: 'wide', wide: 'wide', keen: 'lean', shed: 'lean', dump: 'lean', lean: 'wide', greedy: 'fair', follow: 'follow', chase: 'follow' };
export const DRILL_NAMES = { fair: 'FAIR', wide: 'WIDE OR TIGHT', lean: 'LEAN', follow: 'FOLLOW', six: 'SIX PRICES' };
const RACK = ['THE UMBRELLA', 'SHADOW SHAPES', 'PARITY PADS', "WHAT'S IT WORTH", 'THE TIGHTROPE', 'THE AUDIT'];
/** { screen, args, go }: go is a short instruction such as "Vega's corner: LEAN". d: the save. */
export function trainAt(d, k) {
  // a letter from a Full Day in the last three nights says exactly what to practise, so it goes first
  const day = room(d, 'office').day, plan = day?.letters?.[0]?.night >= addDays(nightOf(), -3) && day.plan?.find(p => p.skill === k); if (plan) return { screen: plan.screen, args: plan.args, go: plan.go };
  if (k === 'market') {
    const c = room(d, 'corner'), four = ['fair', 'wide', 'lean', 'follow'], level = id => c[id]?.level || 0, leak = DRILL_FOR[room(d, 'fight').leak];
    // first whatever cost most in the last fight, then a drill never tried, then the lowest one; good at all four: put it together
    const id = leak && level(leak) < 3 ? leak : four.find(q => !c[q]) || (four.every(q => level(q) >= 4) ? 'six' : [...four].sort((a, b) => level(a) - level(b))[0]);
    return { screen: 'corner', args: { drill: id }, go: `Vega's corner: ${DRILL_NAMES[id]}` };
  }
  if (k === 'options') {
    const o = room(d, 'options'), i = RACK.findIndex((_, n) => !((o['s' + n]?.best || 0) >= .6)), at = i < 0 ? RACK.length - 1 : i;
    return { screen: 'options', args: { at }, go: `Options: ${RACK[at]}` };
  }
  if (k === 'mental') return { screen: 'weights', args: { last: 'speed' }, go: 'Weights: SPEED BENCH' };
  return { prob: { screen: 'cards', args: { game: 'liar' }, go: "Cards: LIAR'S LOCKER" }, bets: { screen: 'cards', args: { game: 'purse' }, go: 'Cards: PURSE SPLIT' }, stats: { screen: 'lab', args: { at: 'real' }, go: 'Lab: REAL OR NOISE' } }[k];
}

export const newTrophies = (before, after) => TROPHIES.filter(t => hasTrophy(after, t) && !hasTrophy(before, t));
/** Everything earned but not yet written down. Call on the way back to the hall. { change, notes, list }, or null for nothing new. */
export function award(d) {
  const list = TROPHIES.filter(t => !d.seen?.['trophy:' + t.id] && safe(t, d));
  if (!list.length) return null;
  const change = { seen: { ...d.seen, ...Object.fromEntries(list.map(t => ['trophy:' + t.id, 1])) } };
  const notes = list.length > 2 ? [`${list.length} new trophies. They are in your notebook.`] : list.map(t => `Trophy: ${t.name}`);
  return { change, notes, list };
}

// ---------- Vega's plan for tonight
/** The job each room needs. The same numbers as PLACES in hall.js, which cannot be loaded without a page. */
export const NEED_RANK = {
  crash: 1, detective: 2, fight: 1, arcade: 1, film: 1, weights: 1, vending: 1, jaw: 1, basement: 1, notebook: 1, cards: 2, options: 2, roof: 2, lab: 3, floor: 3, office: 4,
};
const PLAN_BONUS = 25;
const won = r => r.won === true || r.winner === 'you', score = (r, k) => (Number(r.skill?.[k]) || 0);
// from: the job at which it is first asked of you, where that is later than the room itself
const task = (id, screen, skillKey, text, test, from = 1) => ({ id, screen, skill: skillKey, text, test, from });
export const TASKS = [
  task('fight-any', 'fight', 'market', 'Go one full fight with anybody', () => true),
  task('fight-win', 'fight', 'market', 'Win a fight', won),
  task('weights-any', 'weights', 'mental', 'Do one set in the weights room', () => true),
  task('weights-good', 'weights', 'mental', 'Score 70% on sums in the weights room', r => score(r, 'mental') >= .7, 4),
  task('jaw-any', 'jaw', 'mental', 'A bout of sums: ask Lemma, by the snacks', () => true),
  task('jaw-win', 'jaw', 'mental', 'Win a Glass Jaw bout', won, 2),
  task('crash-any', 'crash', 'market', "Try on Vega's old jacket", () => true, 2),
  task('detective-any', 'detective', 'stats', 'Question four suspects with Cass', () => true),
  task('cards-any', 'cards', 'bets', 'Sit down for one game of cards', () => true),
  task('cards-win', 'cards', 'prob', 'Leave the card tables a winner', r => won(r) || score(r, 'prob') >= .7 || score(r, 'bets') >= .7),
  task('options-any', 'options', 'options', 'One go on the options rack', () => true),
  task('options-good', 'options', 'options', 'Score 70% on the options rack', r => score(r, 'options') >= .7),
  task('lab-any', 'lab', 'stats', 'Run one experiment in the lab', () => true),
  task('lab-good', 'lab', 'stats', 'Score 70% in the lab', r => score(r, 'stats') >= .7),
  task('roof-any', 'roof', 'bets', "Bid for bread with Gary's lot", () => true),
  task('office-any', 'office', 'market', 'Survive one thing in the office', () => true),
  task('arcade-any', 'arcade', 'mental', 'One coin in the arcade machine', () => true),
  task('floor-any', 'floor', 'market', 'One go on the old trading floor', () => true),
  task('floor-good', 'floor', 'market', 'Finish a trading floor game at 60% or better', won),
  task('film-any', 'film', null, 'Watch your mistakes in the Film Room', () => true),
];
const taskOf = id => TASKS.find(t => t.id === id);
/** Which tasks can be done with this save. rooms: the screens that exist, or leave it out to go by rank alone. */
function openTasks(d, night, rooms) {
  const canGo = t => (!rooms || rooms.includes(t.screen)) && (d.rank || 1) >= Math.max(NEED_RANK[t.screen], t.from);
  return TASKS.filter(t => canGo(t) && (t.screen !== 'film' || due(d, night).length > 0));
}
/**
 * Three tasks, weakest skills first, each in a different room while there are enough rooms. The dice only break near ties, so
 * two nights with the same skills differ, but a weak spot never escapes for long.
 */
function makePlan(d, night, rooms) {
  const rand = dice('plan ' + night), left = openTasks(d, night, rooms);
  const urge = new Map(left.map(t => [t, (t.skill ? skill(d, t.skill) : 20) + rand() * 25]));
  left.sort((a, b) => urge.get(a) - urge.get(b));
  const plan = [];
  for (const fresh of [true, false]) for (const t of left) {
    if (plan.length < 3 && !plan.includes(t) && !(fresh && plan.some(p => p.screen === t.screen))) plan.push(t);
  }
  return plan.map(t => t.id);
}
const isTonight = (g, night) => g.night === night && Array.isArray(g.plan);
/** { tasks: [{ id, text, screen, skill, done }], left, bonus, complete, streak }. Fixed for the whole night once settle() has run. */
export function tonight(save, night = nightOf(), rooms) {
  const d = dataOf(save), g = goals(d), kept = isTonight(g, night), ids = kept ? g.plan : makePlan(d, night, rooms), done = kept ? g.done || [] : [];
  const tasks = ids.map(taskOf).filter(Boolean).map(({ test, ...t }) => ({ ...t, done: done.includes(t.id) }));
  const left = tasks.filter(t => !t.done).length, on = g.night === night || g.night === addDays(night, -1);
  return { tasks, left, bonus: PLAN_BONUS, complete: tasks.length > 0 && !left, streak: on ? g.streak || 0 : 0 };
}
/**
 * After a room's result has been banked: tick off tasks, pay the bonus, keep the streak, double the coins on payday.
 * before: the save just before the result. after: just after. what: { screen, result }.  Returns { change, notes }.
 */
export function settle(before, after, { screen, result = {}, night = nightOf(), rooms }) {
  const plan = tonight(before, night, rooms), g = goals(after), notes = [];
  const now = plan.tasks.filter(t => !t.done && t.screen === screen && taskOf(t.id).test(result || {}));
  const done = [...plan.tasks.filter(t => t.done), ...now].map(t => t.id), all = done.length === plan.tasks.length;
  const streak = g.night === night ? g.streak || 1 : g.night === addDays(night, -1) ? (g.streak || 0) + 1 : 1;
  const earned = Math.max(0, after.coins - before.coins), on = event(night)?.effects || {};
  const extra = on.coins === 2 ? earned : 0, purse = on.champion && ['fight', 'jaw'].includes(screen) && won(result) ? PURSE : 0;
  let coins = after.coins + extra + purse;
  if (purse) notes.push(`The champion nods. ${purse} coins.`);
  if (extra) notes.push(`Payday! ${extra} extra coins.`);
  for (const t of now) notes.push(`Vega's plan: ticked. ${t.text}.`);
  if (now.length && all) { coins += PLAN_BONUS; notes.push(`Plan finished! ${PLAN_BONUS} coins from Vega's biscuit tin.`); }
  const next = {
    night, plan: plan.tasks.map(t => t.id), done, streak, longest: Math.max(g.longest || 0, streak),
    nights: (g.nights || 0) + (g.night === night ? 0 : 1), plans: (g.plans || 0) + (now.length && all ? 1 : 0),
  };
  return { change: { coins, rooms: { ...after.rooms, goals: next } }, notes };
}

// ---------- the Film Room: each mistake comes back after 1, 3 and 7 nights, and is wiped by the fourth honest "got it"
export const GAPS = [1, 3, 7], WIPE_PAYS = 12, REELS = 80;
export const filmOf = s => (Array.isArray(dataOf(s).film) ? dataOf(s).film.filter(f => f && f.q) : []);
export const due = (s, night = nightOf()) => filmOf(s).filter(f => !f.due || f.due <= night).sort((a, b) => ((a.due || '') < (b.due || '') ? -1 : 1));
const plain = (x, max) => String(x ?? '').slice(0, max);
/** The new film list with a mistake added. The same question twice is one reel, started again. */
export function withMiss(film, m, night) {
  const reel = { skill: m.skill, q: plain(m.q, 170), yours: plain(m.yours, 70), right: plain(m.right, 70), why: plain(m.why, 210), due: night, wins: 0, at: night, ...(m.habit ? { habit: m.habit } : {}) }; // at, habit: for Vega the coach
  const rest = film.filter(f => f.q !== reel.q);
  while (rest.length >= REELS) rest.splice(rest.indexOf(rest.reduce((a, b) => ((b.wins || 0) > (a.wins || 0) ? b : a))), 1);
  return [...rest, reel];
}
export function addMiss(save, miss, night = nightOf()) {
  if (miss?.q && miss.right != null) save.put({ film: withMiss(filmOf(save), miss, night) });
}
/** Mark one reel. got: the player says so. Returns { change, wiped, next }: next is how many nights until it comes back. */
export function mark(d, q, got, night = nightOf()) {
  const film = filmOf(d), reel = film.find(f => f.q === q);
  if (!reel) return { change: {}, wiped: false, next: 0 };
  const n = got ? (reel.wins || 0) + 1 : 0, wiped = n > GAPS.length, next = wiped ? 0 : got ? GAPS[n - 1] : 1;
  const list = wiped ? film.filter(f => f !== reel) : film.map(f => (f === reel ? { ...f, wins: n, due: addDays(night, next) } : f));
  const r = room(d, 'film'), rooms = withRoom(d, 'film', { seen: (r.seen || 0) + 1, wiped: (r.wiped || 0) + (wiped ? 1 : 0) });
  return { wiped, next, change: { film: list, rooms, coins: (d.coins || 0) + (wiped ? WIPE_PAYS : 0) } };
}

// ---------- BREAD: a sealed auction where the highest bid wins and pays the SECOND highest bid
//
// Your own bid only decides IF you win, never what you pay. So bid what the lot is worth to you:
//   bid less, and you sometimes lose a lot you could have had at a profit;  bid more, and you sometimes win at a loss.
//
// The sealed bag is different: it is worth the same to everyone, V, and each bidder only peeks at it: V + noise, noise uniform on
// -a..a. Winning tells you that your peek beat the others, so it was probably too high: the winner's curse. How much to take off?
// The pigeons are old hands and use the right rule too, so on the edge of winning the best of the 3 other peeks equals yours, x:
//   V = x - e, where e is your noise. Two peeks sit at e, and the other two pigeons must be below: chance as ((e + a) / 2a)^2.
//   Put u = (e + a) / 2a, from 0 to 1 with weight u^2. The mean of u is 3/4, so the mean of e is -a + 2a x 3/4 = a / 2.
//   On the edge the bag is worth x - a/2 on average, and with everyone shading alike that is also what you would pay there.
// So bid your peek minus HALF of the noise. (With n bidders it is a(n - 2)/n: more bidders, more shading.)
export const PIGEONS = 3, SHADE = 1 / 2;
export const NOISE = [6, 8, 12]; // so that half of it is a whole number
/** Lots with a known gamble: chances out of `of`, and what each is worth in crumbs. Level 1 to 5. Always a whole number on average. */
export function gamble(rand, level = 1) {
  for (;;) {
    const of = pick(rand, [[2], [4], [4, 5], [5, 10], [10, 20]][Math.min(4, Math.max(0, level - 1))]), ways = level < 3 ? 2 : 3;
    const cuts = []; let left = of;
    for (let i = 1; i < ways; i++) { const n = int(rand, 1, left - (ways - i)); cuts.push(n); left -= n; }
    cuts.push(left);
    const step = level < 2 ? 2 : level < 5 ? 2 : 1, top = level < 3 ? 15 : 20;
    const values = cuts.map((_, i) => (i === ways - 1 && level < 3 ? 0 : step * int(rand, 1, top)));
    const total = cuts.reduce((s, n, i) => s + n * values[i], 0), same = new Set(values).size < ways;
    if (total % of === 0 && !same && total / of >= 4 && total / of <= 30) return { kind: 'own', of, cuts, values, worth: total / of };
  }
}
/** A pigeon wants the loaf for anything up to about a third more than you do, so a right bid wins nearly half the time. */
const hunger = worth => Math.max(6, Math.round(worth * 1.33));
/** The pigeons' own values for a gamble lot, and what the lot turned out to be. */
export function dealOwn(rand, level) {
  const lot = gamble(rand, level); let roll = int(rand, 1, lot.of), i = 0;
  while (roll > lot.cuts[i]) roll -= lot.cuts[i++];
  return { ...lot, best: lot.worth, pigeons: Array.from({ length: PIGEONS }, () => int(rand, 1, hunger(lot.worth))), turned: lot.values[i] };
}
export function dealBag(rand, level = 1) {
  const a = pick(rand, level < 3 ? NOISE.slice(0, 2) : NOISE), V = int(rand, 26, 60), peek = () => V + int(rand, -a, a);
  const saw = peek();
  return { kind: 'bag', a, V, saw, best: saw - a * SHADE, pigeons: Array.from({ length: PIGEONS }, () => peek() - a * SHADE), turned: V };
}
/** Who wins and what they pay. A tie goes to the pigeon: they are closer to the bread. */
export function sell(bid, pigeons) {
  const top = Math.max(...pigeons);
  if (bid > top) return { you: true, pays: top };
  const others = [...pigeons, bid].sort((p, q) => q - p);
  return { you: false, winner: pigeons.indexOf(top), pays: others[1] };
}
/** Average profit of a bid for a gamble lot against pigeon values uniform on 1..most, by counting every top pigeon value. */
export function ownProfit(bid, worth, most = hunger(worth)) {
  const below = v => Math.min(1, Math.max(0, v / most)) ** PIGEONS; // chance that all three are at most v
  let s = 0;
  for (let top = 1; top <= most; top++) if (bid > top) s += (below(top) - below(top - 1)) * (worth - top);
  return s;
}
/** Average profit of a bid for a bag after seeing x, every V equally likely, by counting every V and every top pigeon peek. */
export function bagProfit(bid, x, a) {
  const n = 2 * a + 1; let s = 0;
  for (let V = x - a; V <= x + a; V++) {
    const below = p => Math.min(1, Math.max(0, (p - (V - a) + 1) / n)) ** PIGEONS;
    for (let top = V - a; top <= V + a; top++) if (bid > top - a * SHADE) s += (below(top) - below(top - 1)) * (V - (top - a * SHADE)) / n;
  }
  return s;
}
/** Was it a good bid? Judged before the bread is unwrapped, never by luck. */
export function judge(lot, bid) {
  const off = bid - lot.best, room = lot.kind === 'own' ? 1 : lot.a / 4;
  return { good: Math.abs(off) <= room + 1e-9, off };
}
