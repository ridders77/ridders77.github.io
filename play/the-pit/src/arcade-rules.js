// The rules of the three arcade cabinets. No drawing in here: every game is a plain object that you step through time, and that
// leaves a list of events behind for the screen to turn into sound and sparks. Everything random comes from the seed.

/** Seeded random numbers (mulberry32) with the few helpers the games need. */
export function dice(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let z = Math.imul(a ^ (a >>> 15), a | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  const pick = list => list[int(0, list.length - 1)];
  const shuffle = list => {
    for (let i = list.length - 1; i > 0; i--) { const j = int(0, i); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  };
  return { next, int, pick, shuffle, sign: () => (next() < .5 ? -1 : 1) };
}
export const sum = list => list.reduce((a, b) => a + b, 0);
/** A number with its sign: +2, -1.5, 0. */
export const signed = v => (v > 0 ? '+' : '') + v;

// ================================================================== NET ZERO
// Delta tickets fall into five columns. A column that adds up to exactly zero is hedged, and disappears.
export const COLS = 5, ROWS = 6, START = 8;
/** How many columns to clear before level n is done. */
export const netNeed = n => 3 + n;

/** top: biggest number. halves: .5 deltas. surge: the vol surge is on. blind: column totals are hidden. fall: seconds to the floor. */
export function netLevel(n) {
  const top = [2, 3, 4, 5, 5, 6, 7, 8, 9][Math.min(n, 9) - 1];
  return { top, halves: n >= 5, surge: n >= 4, blind: n >= 3, fall: Math.max(1.3, 4.8 * .86 ** (n - 1)) };
}

/**
 * A bag of tickets that always adds up to zero, so nothing you are dealt is impossible to hedge. It is made of little groups that
 * cancel: a pair (a, -a), or three (a, b, -(a + b)), then shuffled.
 */
export function netBag(r, { top, halves }) {
  const unit = halves ? .5 : 1, most = top / unit, bag = [];
  for (let i = 0; i < 4; i++) {
    const s = r.sign(), a = r.int(1, most);
    if (i % 2 || a === most) { bag.push(s * a * unit, -s * a * unit); continue; }
    const b = r.int(1, most - a);
    bag.push(s * a * unit, s * b * unit, -s * (a + b) * unit);
  }
  return r.shuffle(bag);
}

export function createNetZero(seed, { level = 1 } = {}) {
  const r = dice(seed), g = {
    level, score: 0, lives: 3, over: false, t: 0, events: [], cols: Array.from({ length: COLS }, () => []), next: [], pocket: null,
    now: null, cleared: 0, streak: 0, idle: 0, drops: 0, surgeIn: 9, chances: 0, taken: 0, wrong: [], best: 0, held: false,
  };
  const emit = (type, more) => g.events.push({ type, ...more });
  const lightest = v => g.cols.map((c, i) => [c.length + (sum(c) === -v ? 99 : 0), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][1];
  const rest = c => ROWS - g.cols[c].length; // the row where a ticket stops: 0 is the row above the bin
  const fill = () => { while (g.next.length < 4) g.next.push(...netBag(r, netLevel(g.level))); };
  function deal(v) {
    fill(); g.now = { v: v ?? g.next.shift(), col: 2, y: 0, wait: 0, air: 0 }; fill(); g.held = false;
  }
  /** Could the ticket in play, or the one in the pocket, have finished a column? Used to see what you walk past. */
  const finishers = () => {
    const hand = [g.now.v, g.pocket].filter(v => v !== null);
    return g.cols.filter(c => c.length && hand.includes(-sum(c)));
  };
  function clear(c, why) {
    const n = g.cols[c].length; g.streak++; g.idle = 0; g.cleared++; g.best = Math.max(g.best, n);
    const points = 10 * n * n * Math.min(5, g.streak) * (why === 'surge' ? 2 : 1); // n squared: a tall column is a bigger risk
    g.score += points; emit('clear', { col: c, tickets: g.cols[c], points, streak: g.streak, why }); g.cols[c] = [];
    if (g.streak % 5 === 0 && g.lives < 3) { g.lives++; emit('life'); } // good runs last longer
    if (g.cols.every(x => !x.length)) { g.score += 100 * g.level; emit('flat', { points: 100 * g.level }); }
  }
  function lock() {
    const { v, col } = g.now, stack = g.cols[col], chance = finishers();
    g.drops++;
    if (stack.length >= ROWS) return breach(col, v);
    stack.push(v); emit('land', { col, v });
    if (chance.length) g.chances++;
    if (sum(stack) === 0) { if (chance.length) g.taken++; clear(col, 'ticket'); }
    else if (++g.idle > 2) g.streak = 0;
    if (chance.length && g.cols[col].length && g.wrong.length < 12) g.wrong.push({ tickets: [...chance[0]], need: -sum(chance[0]) });
    surge();
    while (g.cleared >= g.passed + netNeed(g.level)) { g.passed += netNeed(g.level); g.level++; g.next = []; emit('level', { level: g.level }); }
    deal();
  }
  g.passed = 0;
  function breach(col, v) {
    const tickets = [...g.cols[col]]; g.lives--; g.streak = 0; g.cols[col] = [];
    emit('breach', { col, tickets, v, total: sum(tickets) });
    if (g.lives <= 0) { g.over = true; g.now = null; emit('over'); } else deal();
  }
  /** Volatility jumps: the top ticket of every column doubles. Columns that this brings to zero clear for double points. */
  function surge() {
    if (!netLevel(g.level).surge) return;
    g.surgeIn--; if (g.surgeIn === 2) emit('warn');
    if (g.surgeIn > 0) return;
    g.surgeIn = 9; emit('surge');
    g.cols.forEach((c, i) => { if (c.length) { c[c.length - 1] *= 2; if (sum(c) === 0) clear(i, 'surge'); } });
  }
  g.total = c => sum(g.cols[c]);
  g.rest = rest;
  g.move = d => {
    const p = g.now, to = p ? p.col + d : -1;
    if (!p || to < 0 || to >= COLS || p.y > rest(to)) return false;
    p.col = to; p.wait = 0; emit('move'); return true;
  };
  g.swap = () => { // once per ticket, so a swap can't keep it in the air for ever
    if (!g.now || g.held) return false;
    const v = g.now.v, { col } = g.now;
    if (g.pocket === null) deal(); else g.now.v = g.pocket;
    g.now.col = col; g.now.y = Math.min(g.now.y, rest(col)); g.pocket = v; g.held = true; emit('swap'); return true;
  };
  g.drop = () => { if (g.now) { g.score += 1; g.now.y = rest(g.now.col); emit('drop', { col: g.now.col }); lock(); } };
  g.step = (dt, { down = false } = {}) => {
    if (g.over || !g.now) return;
    g.t += dt; const p = g.now, speed = ROWS / netLevel(g.level).fall; p.air += dt;
    p.y = Math.min(rest(p.col), p.y + dt * (down ? Math.max(18, speed) : speed));
    if (p.y < rest(p.col)) return void (p.wait = 0);
    p.wait += dt; if (p.wait > .35 && p.air > .9 || down && p.air > .25) lock(); // a last moment to slide it sideways
  };
  g.set = (cols, v, pocket = null) => { g.cols = cols.map(c => [...c]); g.pocket = pocket; deal(v); }; // for the lesson and tests
  // You take over somebody else's mess: half a bag is on the board already, and the tickets that cancel it are coming next.
  fill(); for (const v of g.next.splice(0, START)) g.cols[lightest(v)].push(v);
  deal(); return g;
}

// ================================================================== STALE
// Six stalls each show a bid (they buy) and an ask (they sell). News moves the fair price, and slow stalls are still wrong.
export const STALLS = 6, NEWS_PER_LEVEL = 5;

export function staleLevel(n) {
  const window = [8, 6.5, 7.5, 6.5, 9, 8.4, 8.4][Math.min(n, 7) - 1] * (n > 7 ? .85 ** (n - 7) : 1);
  return { window, add: n === 3 || n === 4 || n >= 6, linked: n >= 5, flicker: n >= 2, range: n < 2 ? [20, 50] : [21, 79] };
}
/** What there is to gain from a quote: sell to a bid above fair, or buy from an ask below it. 0 or less: leave it alone. */
export const edgeOf = (q, fair) => Math.max(q.bid - fair, fair - q.ask);

/** A quote around `mid` that has fair strictly on the side it should: never equal to a bid or an ask, so there are no arguments. */
export function makeQuote(r, mid) { return { bid: mid - r.int(1, 3), ask: mid + r.int(1, 3) }; }

export function createStale(seed, { level = 1 } = {}) {
  const r = dice(seed), g = {
    level, score: 0, lives: 3, over: false, t: 0, events: [], loaf: 40, extra: 5, parts: null, news: 0, clock: 0, food: .8, combo: 0, stun: 0,
    stalls: Array.from({ length: STALLS }, (_, i) => ({ i, linked: false, bid: 0, ask: 0, stale: false, wakes: 0, blink: 0, late: 0, shut: 0 })),
    hits: 0, bad: 0, missed: 0, wrong: [], rest: 1.2, sweep: 0, grace: level === 1, // a beginner's first bad peck is a free warning
  };
  const emit = (type, more) => g.events.push({ type, ...more });
  const worth = (s, loaf = g.loaf) => (s.linked ? 2 * loaf + g.extra : loaf); // a toastie is two loaves and some cheese
  g.fairOf = i => worth(g.stalls[i]);
  g.edge = i => edgeOf(g.stalls[i], worth(g.stalls[i]));
  g.left = () => g.stalls.filter(s => s.stale && !s.shut).length;
  const fresh = s => { Object.assign(s, makeQuote(r, worth(s)), { stale: false, blink: .22, shut: 0 }); };
  function splitFair() {
    if (!staleLevel(g.level).add) return void (g.parts = null);
    if (g.level % 2 && !staleLevel(g.level).linked || r.next() < .6) { const a = r.int(3, g.loaf - 3); g.parts = [a, '+', g.loaf - a]; }
    else { const b = r.int(3, 29); g.parts = [g.loaf + b, '-', b]; }
  }
  /** Fair jumps. Two to four stalls keep quoting round the old price, but only a quote you can really profit from counts as stale. */
  g.shout = () => {
    const c = staleLevel(g.level), [lo, hi] = c.linked ? [12, 40] : c.range, old = Math.max(lo, Math.min(hi, g.loaf));
    if (c.linked) g.extra = r.int(2, 9);
    do g.loaf = old + r.sign() * r.int(4, 11); while (g.loaf < lo || g.loaf > hi);
    splitFair(); g.news++; g.clock = 0; g.sweep = 0;
    const slow = r.shuffle([0, 1, 2, 3, 4, 5]).slice(0, r.int(2, 4)), linked = r.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3);
    for (const s of g.stalls) {
      s.linked = c.linked && linked.includes(s.i); fresh(s);
      if (!slow.includes(s.i)) continue;
      do Object.assign(s, makeQuote(r, worth(s, old) + r.int(-1, 1))); while (edgeOf(s, worth(s)) <= 0); // the jump is 4 or more
      s.stale = true; s.wakes = c.window * (.7 + .3 * r.next());
    }
    emit('news', { up: g.loaf > old, fair: g.loaf });
  };
  function levelUp() {
    if (g.news < g.passed + NEWS_PER_LEVEL) return;
    g.passed = g.news; g.level++; emit('level', { level: g.level });
  }
  g.passed = 0;
  /** Quotes shuffle about while you look at them, but a fresh one stays fresh and a stale one stays stale. */
  function flicker(s) {
    const was = s.stale, q = { bid: s.bid, ask: s.ask }, d = r.sign(), side = r.next() < .5 ? 'bid' : 'ask';
    q[side] += d;
    if (q.bid < q.ask && (edgeOf(q, worth(s)) > 0) === was && edgeOf(q, worth(s)) !== 0) Object.assign(s, q, { blink: .12 });
  }
  function hurt(why, more) {
    g.lives--; g.combo = 0; emit('hurt', { why, ...more });
    if (g.lives <= 0) { g.over = true; emit('over'); }
  }
  g.peck = i => {
    const s = g.stalls[i]; if (g.over || !s || s.shut || g.stun > 0 || !g.news) return null;
    if (s.blink > .1 && !s.stale && s.late <= 0) return null; // the board is still turning over
    const fair = worth(s), edge = edgeOf(s, fair);
    if (edge <= 0 && s.late > 0) { emit('late', { i }); return 'late'; } // it woke up as you swooped: no harm done
    if (edge <= 0) {
      if (g.grace) { g.grace = false; g.stun = .7; emit('warned', { i, fair, bid: s.bid, ask: s.ask }); return 'warned'; }
      g.bad++; g.stun = .7; g.wrong.push({ bid: s.bid, ask: s.ask, fair, linked: s.linked, loaf: g.loaf, extra: g.extra });
      hurt('fresh', { i, fair, bid: s.bid, ask: s.ask }); return 'fresh';
    }
    g.hits++; g.combo++; g.food = Math.min(1, g.food + .15);
    const mult = Math.min(5, 1 + Math.floor(g.combo / 4)), points = (5 + edge) * 2 * g.level * mult; g.score += points;
    s.shut = 1; s.stale = false; emit('hit', { i, edge, points, mult, sell: s.bid > fair, combo: g.combo });
    if (!g.left()) { g.sweep = 1; g.score += 10 * g.level; g.rest = .75; emit('sweep', { points: 10 * g.level }); }
    return 'hit';
  };
  g.step = dt => {
    if (g.over) return;
    g.t += dt; g.clock += dt; g.stun = Math.max(0, g.stun - dt);
    const c = staleLevel(g.level);
    if (g.news) g.food -= dt / (g.level === 1 ? 34 : Math.max(13, 27 - g.level * 1.5));
    if (g.food <= 0) { g.food = .6; hurt('hungry'); if (g.over) return; }
    for (const s of g.stalls) {
      s.blink = Math.max(0, s.blink - dt); s.late = Math.max(0, s.late - dt);
      if (s.stale && !s.shut && g.clock >= s.wakes) { fresh(s); s.late = .35; g.missed++; emit('wake', { i: s.i }); }
      else if (c.flicker && !s.shut && g.clock > .8 && !g.quiet && r.next() < dt * .22) flicker(s);
    }
    if (g.left()) return void (g.rest = .9);
    g.rest -= dt; if (g.rest > 0 || g.quiet) return;
    levelUp(); g.shout();
  };
  return g;
}

// ================================================================== TWO PHONES
// Trades are shouted from both sides while you carry coffee. At the bell: what do you hold, and what have you made?
export const LANES = 5, STEPS = 6;

export function phoneRound(n) {
  return {
    trades: Math.min(7, 2 + Math.floor(n / 2)), gap: Math.max(1.7, 3.5 - .22 * (n - 1)), lots: Math.min(6, 2 + Math.floor(n / 2)),
    home: [10, 10, 20, 20, 50, 50, 100][Math.min(n, 7) - 1], swing: n < 3 ? 1 : n < 6 ? 2 : 3, pnl: n >= 2, pairs: n >= 6,
    beat: Math.max(.26, .5 - .03 * n), cups: Math.max(1.4, 2.9 - .2 * n),
  };
}
/** What you hold after these trades: bought lots minus sold lots. */
export const position = trades => sum(trades.map(d => d.side * d.lots));
/** Money in minus money out: buying costs, selling pays. */
export const cash = trades => sum(trades.map(d => -d.side * d.lots * d.price));
/** Profit if you closed everything at the mark: the cash, plus what you hold times the mark. */
export const profit = (trades, mark) => cash(trades) + position(trades) * mark;
/**
 * The fast way: pick a round home price h and only remember gaps from it. Since cash = Σ side·lots·(h - price) - h·position,
 * profit = Σ side·lots·(h - price) + position·(mark - h). The numbers you carry stay small.
 */
export const banked = (trades, home) => sum(trades.map(d => d.side * d.lots * (home - d.price)));

export function createPhones(seed, { level = 1 } = {}) {
  const r = dice(seed), g = {
    level, score: 0, lives: 3, over: false, t: 0, events: [], phase: 'calls', clock: 0, trades: [], plan: [], calls: [null, null], mark: 0,
    you: 2, cups: [], cupIn: 1.2, lastLane: 2, spills: 0, caught: 0, entry: '', asked: 'pos', result: null, asks: 0, right: 0, wrong: [], rounds: 0,
  };
  const emit = (type, more) => g.events.push({ type, ...more });
  const cfg = () => phoneRound(g.level);
  function planRound() {
    const c = cfg(); g.phase = 'calls'; g.clock = 0; g.trades = []; g.plan = []; g.calls = [null, null]; g.cups = []; g.cupIn = 1; g.entry = '';
    let at = 1.2, phone = r.int(0, 1);
    for (let i = 0; i < c.trades; i++) {
      const pos = position(g.plan), side = Math.abs(pos) >= 6 ? -Math.sign(pos) : r.sign();
      g.plan.push({ side, lots: r.int(1, c.lots), price: c.home + r.int(-c.swing, c.swing), phone, at });
      phone = r.next() < .75 ? 1 - phone : phone;
      at += c.pairs && i % 3 === 1 ? c.gap * .55 : c.gap;
    }
    g.bellAt = at + .2; g.mark = c.home + r.int(-c.swing - 1, c.swing + 1); emit('round', { level: g.level });
  }
  g.planRound = planRound;
  const answer = () => (g.asked === 'pos' ? position(g.trades) : profit(g.trades, g.mark));
  g.answer = answer;
  const time = () => (g.asked === 'pos' ? 9 : 16);
  g.timeLeft = () => 1 - g.clock / time();
  function hurt(why) {
    g.lives--; emit('hurt', { why }); if (g.lives > 0) return;
    if (why === 'spill') { g.over = true; emit('over'); } // a wrong answer is explained first, then it ends
  }
  function mark(given) {
    const truth = answer(), ok = given === truth; g.asks++;
    if (ok) {
      const points = Math.round((g.asked === 'pos' ? 40 : 80) * g.level * (1 + Math.max(0, g.timeLeft()))); g.right++; g.score += points;
      emit('right', { asked: g.asked, points });
      if (g.asked === 'pos' && cfg().pnl) { g.asked = 'pnl'; g.clock = 0; g.entry = ''; return; }
    } else {
      g.wrong.push({ asked: g.asked, given, truth, trades: [...g.trades], mark: g.mark, home: cfg().home });
      hurt('sum');
    }
    g.phase = 'check'; g.clock = 0; g.result = { ok, asked: g.asked, given, truth };
  }
  g.go = d => {
    const to = g.you + d; if (g.phase !== 'calls' || to < 0 || to >= LANES) return false;
    g.you = to; emit('move'); return true;
  };
  g.type = ch => {
    if (g.phase !== 'answer') return false;
    if (ch === 'back') g.entry = g.entry.slice(0, -1);
    else if (ch === '-') g.entry = g.entry.startsWith('-') ? g.entry.slice(1) : '-' + g.entry; // minus can come last: it flips the sign
    else if (g.entry.replace('-', '').length < 4) g.entry += ch;
    emit('type'); return true;
  };
  g.enter = () => {
    if (g.phase === 'answer' && /\d/.test(g.entry)) return mark(Number(g.entry) || 0); // || 0 turns -0 into 0
    if (g.phase !== 'check' || g.clock < .4) return;
    if (g.lives <= 0) { g.over = true; emit('over'); return; }
    g.rounds++; if (g.result.ok) { g.level++; emit('level', { level: g.level }); } // a wrong round is played again with new trades
    planRound();
  };
  function pour(dt) {
    const c = cfg(); g.cupIn -= dt;
    if (g.cupIn <= 0 && g.clock < g.bellAt - STEPS * c.beat) {
      const lane = r.pick([0, 1, 2, 3, 4].filter(l => l !== g.lastLane && Math.abs(l - g.lastLane) <= 3)); // always within reach
      g.lastLane = lane; g.cups.push({ lane, step: 0, wait: c.beat }); g.cupIn = c.cups; emit('drip');
    }
    for (const cup of g.cups) {
      cup.wait -= dt; if (cup.wait > 0) continue;
      cup.wait += c.beat; cup.step++;
      if (cup.step < STEPS) { emit('drip'); continue; }
      cup.done = true;
      if (cup.lane === g.you) { g.caught++; g.score += 5 * g.level; emit('catch', { lane: cup.lane, points: 5 * g.level }); }
      else { g.spills++; emit('spill', { lane: cup.lane }); if (g.spills % 3 === 0) hurt('spill'); }
      if (g.over) return;
    }
    g.cups = g.cups.filter(x => !x.done);
  }
  g.step = dt => {
    if (g.over) return;
    g.t += dt; g.clock += dt;
    if (g.phase === 'answer' && g.clock > time()) return mark(null);
    if (g.phase !== 'calls') return;
    while (g.plan.length && g.clock >= g.plan[0].at) {
      const d = g.plan.shift(); g.trades.push(d); g.calls[d.phone] = { ...d, age: 0, n: 0 }; emit('call', d);
    }
    g.calls.forEach((c, i) => { if (c && (c.age += dt) > cfg().gap * .85) g.calls[i] = null; }); // said once, then gone
    pour(dt);
    if (!g.over && g.clock >= g.bellAt && !g.plan.length) {
      g.phase = 'answer'; g.asked = 'pos'; g.clock = 0; g.entry = ''; g.cups = []; g.calls = [null, null]; emit('bell');
    }
  };
  planRound(); return g;
}

// ================================================================== the high-score tables
/** The regulars got here first. Each has a few words about how they did it. */
export const HOUSE = {
  net: [['LEM', 9000, 'DID IT ASLEEP'], ['MAX', 6000, 'WORE A HELMET'], ['VEG', 3600, 'ONE HAND, ONE TEA'], ['DOT', 2000, 'BEEP'],
    ['LEN', 900, 'SAYS IT WAS 9 MILLION'], ['MOE', 300, 'HELD TO ZERO. WRONG ZERO']],
  stale: [['NAN', 60000, 'IN 4 MICROSECONDS'], ['GRY', 36000, 'IT IS HIS LIFE STORY'], ['RIV', 20000, 'READ THE BREAD'], ['CAS', 9000, 'ALL BREAD ENDS'],
    ['LEN', 2500, 'SOLD THE SCOREBOARD'], ['POL', 600, 'OVERFITTED A BAGUETTE']],
  phones: [['VEG', 9000, 'THIRTY YEARS OF THIS'], ['JAK', 6000, 'BOTH PHONES WERE HIM'], ['LEM', 3600, 'ALSO DID HOMEWORK'], ['TIK', 2000, 'NINE COFFEES'],
    ['LEN', 900, 'WAS ON HOLD'], ['MOE', 300, 'DIAMOND HANDS, NO TRAY']],
};
/** The top six for a cabinet: the house scores and yours. mine: the [name, score] pairs in the save (anything broken is dropped). */
export function table(cab, mine = []) {
  const good = (Array.isArray(mine) ? mine : []).filter(e => Array.isArray(e) && /^[A-Z]{3}$/.test(e[0]) && Number.isFinite(e[1]));
  const all = [...good.map(([name, score]) => ({ name, score, you: true })), ...HOUSE[cab].map(([name, score, quip]) => ({ name, score, quip }))];
  return all.sort((a, b) => b.score - a.score || (b.you ? 1 : 0) - (a.you ? 1 : 0)).slice(0, 6);
}
export const makesTable = (cab, mine, score) => score > 0 && score >= table(cab, mine)[5].score;
/** Your own best six, kept in the save. Saved as objects would be longer; pairs are enough. */
export const addScore = (mine, name, score) => [...(Array.isArray(mine) ? mine : []), [name, score]].sort((a, b) => b[1] - a[1]).slice(0, 6);
/** Where to start next time: one level below the best you can hold, so the first minute is warm-up and not boredom. */
export const startLevel = reached => Math.max(1, Math.min(7, Math.floor(reached || 1) - 2));
/** 40 for a proper go, up to 120 for one that beats the third house score. Under 40 seconds counts for less: no farming by crashing. */
export const runXp = (cab, score, secs = 40) => Math.round((40 + 80 * Math.min(1, score / HOUSE[cab][2][1])) * Math.min(1, secs / 40));
