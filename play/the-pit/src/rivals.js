// Everyone you can fight, one record each. Pure data (no page code), read by rules.js for the maths and by fight.js for the show.
//
// To add a rival: copy a record, change the numbers and the lines, and list him in screens.js.
//   client numbers   m, s, needsWidth, snub, knowsX, minEdge, gift, counter, priorKnows   (what each one means is written beside Lenny's)
//   tells            chance of each tell for each kind of client. `show` says how the ring plays it
//   calls            the prices (0 to 5) at which a new client comes on the line, always starting with 0
//   rounds           n dice, and how many are face up at each of the six prices
//   demo / rematch   anything here overrides the record for that kind of fight. script: demo only, one client per round
//   lines            {p} is the price. Patter carries no information, on purpose: any line can come with any client
//   hooks            for a rival with a special rule. Leave null to use the plain rules:
//     outcomes(base, world, bid, ask, pub, P, view) -> list   what he does to a quote. base is the ordinary function, so
//                    `(base, ...a) => tweak(base(...a))` is enough. The best quote, the verdicts, the beliefs and the fight
//                    all use this one function, so they can never disagree. view has { round, beat, pos, last }: public facts only.
//     deal(dice, round, demo) -> dice                         a different deal, still adding up to the same contract
//     worlds({ P, round, mults, showing, hidden }) -> list    who he could be: { mode, side, p }, with the p adding to 1
//     tells(world, { beat, turning }) -> { name: chance }     the chance of each tell, adding to 1, in place of `tells`
//     shift(view) -> points                                   how far the expected settlement is from fair on the dice, in place of the plain rule
//     reason(view, bid, ask, best) -> word                    names a mistake. `words` has [badge, one line, leak title, leak advice] for it
//   Things an outcome may carry: fills (who traded), flow (which way fair is pushed), gain (points made, all lots together),
//     later (what the position left behind is worth: used to judge a price, never dealt as damage), outcome (its name).
//   Switches: crowd, live, redeal, tideMax. rules.js says what each one does.
const ends = [[1, 2], [2, 1], [5, 6], [6, 5]];

const logistic = x => 1 / (1 + Math.exp(-x)), SIZES = [.5, .3, .2], sumOf = a => a.reduce((x, y) => x + y, 0);
const dent = (points, P) => Math.sign(points) * Math.min(P.maxHit, Math.round(Math.abs(points) * P.scale)) + 0;
const middle = q => (q.bid + q.ask) / 2, more = (best, bid, ask) => (best.ask - best.bid > ask - bid ? 'tight' : 'wide');

/* FLOOR JACK. Everyone who is shouting looks at the same two prices and makes up his own mind.
   A buyer looks only at the ask, a seller only at the bid. A keen crowd pays more. Each says yes with chance 1 / (1 + e^((d - m) / s)),
   where d is how far your price is beyond fair. With three of them there are 2 x 2 x 2 ways it can go, all listed here.
   `later` is the change in what your position will cost you at the bell. That cost is c x lots squared, so one more lot costs
   more the more you hold, and that is the whole reason to move your prices away from fair. */
function crowdOutcomes(world, bid, ask, pub, P, { shouts, pos }) {
  let list = [{ p: 1, fills: [], net: 0, gain: 0 }];
  for (const { side, lots } of shouts) {
    const price = side > 0 ? ask : bid, edge = side * (price - pub), yes = logistic(((world.keen ? P.keen : P.m) - edge) / P.s);
    list = list.flatMap(o => [
      { p: o.p * yes, fills: [...o.fills, { side, lots, price, edge }], net: o.net + side * lots, gain: o.gain + edge * lots },
      { ...o, p: o.p * (1 - yes) },
    ]);
  }
  return list.map(({ p, fills, net, gain }) => ({
    p, fills, gain, side: Math.sign(net), lots: Math.abs(net), price: null, edge: gain, dmg: dent(gain, P),
    later: P.pain * (pos * pos - (pos - net) ** 2), outcome: !fills.length ? 'walks' : gain > 0 ? 'hit' : gain < 0 ? 'picked' : 'flat',
  }));
}
/* NANO. Any price that is wrong by half a point is hers: 3 lots, and she hits hard. If both are right, an ordinary client trades. */
function sniperOutcomes(base, world, bid, ask, pub, P) {
  const side = bid - pub >= P.gift ? -1 : pub - ask >= P.gift ? 1 : 0;
  if (!side) return base(world, bid, ask, pub, P);
  const price = side > 0 ? ask : bid, edge = side * (price - pub);
  return [{ p: 1, side, lots: 3, price, edge, dmg: dent(edge * 3 * P.snipeX, P), outcome: 'sniped' }];
}
/* MOON MOE. sd is how far the hidden dice usually land from their average: sqrt(35/12 x the sum of (what each is worth) squared).
   One plain die is 1.7, a triple is 5.1. Someone who needs to trade will pay about one sd beyond fair, because a wild price
   scares him too. Someone who knows gains about one sd from a price in the middle. So the right width grows in step with sd. */
function wildOutcomes(world, bid, ask, pub, P, { sd }) {
  const deal = (p, side, lots, ref) => {
    const price = side > 0 ? ask : bid, edge = side * (price - ref) + 0; return { p, side, lots, price, edge, dmg: dent(edge * lots, P) };
  };
  const nobody = p => ({ p, side: 0, lots: 0, price: null, edge: 0, dmg: 0 });
  if (world.mode === 'fomo') return [deal(1, 1, 3, pub)]; // buys at any price at all
  if (world.mode === 'knows') {
    const buy = world.total - ask, sell = bid - world.total;
    return Math.max(buy, sell) < P.minEdge ? [nobody(1)] : [deal(1, buy > sell ? 1 : -1, 3, world.total)];
  }
  const own = world.side, d = own > 0 ? ask - pub : pub - bid, yes = logistic((P.m * sd - d) / (P.s * sd));
  if ((own > 0 ? bid - pub : pub - ask) >= P.gift) return [deal(1, -own, 3, pub)];
  if (d > P.silly * sd) return [{ ...nobody(1), dmg: -P.snub, outcome: 'snub' }]; // so far past it that he is insulted
  return [...SIZES.map((q, i) => deal(yes * q, own, i + 1, pub)), nobody(1 - yes)];
}
/* THE WHALE. One order, cut into slices. He is one of these: buying or selling, with 3, 4, 5 or 6 of the six prices to do it in.
   Each price brings two clients. The big one trades 3 lots: while the order lasts it goes the Whale's way 17 times in 20 (the rest is
   him throwing you off the scent), and afterwards it is a coin toss. It pushes fair one point its own way, with you or next door.
   The other is a small fish: 2 lots, either way, no push. So your points at a price are
     lots x (how far your price was beyond fair) for each of them, + the push x everything you now hold
   and what you hold will also gain the pushes still to come: that is `later`, the reason to own some before he does. */
const HIS_WAY = .85, SLICE = 3, FISH = 2;
const runs = (w, beat) => (beat < w.slices ? 2 * HIS_WAY - 1 : 0) * w.side; // the push to expect at this price
const ahead = (w, beat, beats) => { let x = 0; for (let b = beat; b < beats; b++) x += runs(w, b); return x; };
function whaleOutcomes(world, bid, ask, pub, P, { pos, beat, beats }) {
  const next = ahead(world, beat + 1, beats) * P.scale, out = [];
  const come = (who, side, lots, p) => { // he trades, or not
    const price = side > 0 ? ask : bid, edge = side * (price - pub), yes = logistic((P.m - edge) / P.s);
    return [{ p: p * yes, fill: { who, side, lots, price, edge } }, { p: p * (1 - yes), fill: null }];
  };
  for (const flow of [1, -1]) for (const big of come('WHALE', flow, SLICE, (1 + flow * runs(world, beat)) / 2)) for (const way of [1, -1]) for (const small of come('FISH', way, FISH, .5)) {
    const fills = [big.fill, small.fill].filter(Boolean), net = sumOf(fills.map(f => f.side * f.lots)), after = pos - net, p = big.p * small.p;
    if (Math.abs(after) > P.room) { // no room: you have to say no to both, and that costs
      out.push({ p, fills: [], side: 0, lots: 0, price: null, edge: 0, flow, gain: pos * flow, dmg: dent(pos * flow, P) - P.full, later: pos * next, outcome: 'full' }); continue;
    }
    const edge = sumOf(fills.map(f => f.edge * f.lots)), gain = edge + after * flow;
    out.push({ p, fills, side: Math.sign(net), lots: Math.abs(net), price: null, edge, flow, gain, dmg: dent(gain, P), later: after * next, outcome: !fills.length ? 'tide' : gain > 0 ? 'hit' : gain < 0 ? 'picked' : 'flat' });
  }
  return out;
}

export const RIVALS = {
  lenny: {
    // ---------- the client on the phone
    priorKnows: 1 / 3,     // 1 client in 3 KNOWS: he has seen every die. The rest NEED to trade, half of them to buy
    m: 2.4, s: 0.5,        // someone who needs it still says yes half the time at 2.4 points beyond fair, 69% at 2, 94% at 1
    needsWidth: 2,         // wider than this and someone who needs it hangs up
    snub: 6,               // ... which costs you this much damage: the business went next door
    gift: 0.5,             // someone who needs it grabs a price this wrong on his other side, 3 lots of it
    minEdge: 0.5,          // someone who knows trades 3 lots whenever he gains this per lot, so a pass means the total is between your prices
    knowsX: 7 / 3,         // his punches land more than twice as hard: 14 damage for each point your price is wrong
    counter: [4, 4, 3, 2, 1, 0, 0, 0, 0, 0], // your damage when he finds nothing, for a market 0.5, 1, 1.5 ... 5 wide: wide is safe but earns nothing
    tells: { needs: { sweat: 0.90, tie: 0.02, none: 0.08 }, knows: { sweat: 0.02, tie: 0.90, none: 0.08 } }, // honest 9 times in 10, a lie 1 in 50
    // ---------- the fight
    scale: 2,              // damage per point of edge per lot. (Whole numbers for every price, so rounding never favours an odd market)
    maxHit: 68,            // no single price takes more than this, so nobody goes from full health to the floor in one go
    tolerance: 0.3,        // a price within this much damage of the best one is a clean read
    hp: 70, comboFor: 3, heavyX: 2,
    rounds: [{ n: 3, up: [1, 1, 1, 2, 2, 2] }, { n: 4, up: [1, 1, 2, 2, 3, 3] }, { n: 4, up: [2, 2, 2, 3, 3, 3] }],
    rematch: { width: [5, 5, 5], clock: 18, calls: [0, 3] }, // two clients a round
    /* The coached fight is scripted, and its tells never lie. Only its last round allows more than 2 wide, because that is
       where the wide market is taught. That round's last two dice (the hidden ones) add up to 3 or 11, so that there is
       always something to follow. More health and softer punches keep both fighters standing until then. */
    demo: { width: [2, 2, 5], clock: 40, calls: [0], hp: 160, knowsX: 1, honest: true,
      script: [{ mode: 'needs', side: 1 }, { mode: 'needs', side: -1 }, { mode: 'knows', side: 0, ends }] },
    hooks: null,
    // ---------- the show
    show: {
      sweat: { pose: 'sweat', face: 'worry', col: '#1f6a98', drips: 3 },
      tie: { pose: 'tie', face: 'sly', col: '#7a22c8', tugs: 2 },
    },
    kinds: { needs: 'NEEDED', knows: 'KNEW' },
    footer: ['NO COACH NOW.', 'WATCH HIS HANDS'],
    intro: ["Two clients a round now, and I'm staying quiet. Remember: tight for the needy, wide for the ones who know."],
    lines: {
      ask: ["Client's a bit shy. What's your market?", 'Tiny little order. Price me!', 'Two-way price, friend. Go on.', 'Honestly? No idea what they want.', 'They just love dice. Market, please!', "Between us, it's nothing. Bid and ask?", "Could go either way! What's your price?", "You're my first call. Truly.", 'Lunch is on me. Market?', 'Just a feeler. No pressure. Hurry.'],
      again: ['And now?', 'Once more. Price?', 'Still here! Market?', 'Same client. Bid and ask?', 'Go on, again.'],
      fresh: ['Different client now! Price?', 'New call. New client. Market?', 'Someone else on the line. Price them!'],
      bought: ['MINE at {p}!', "I'll lift {p}!", 'Taking your {p}!'], sold: ['YOURS at {p}!', "I'll hit {p}!", 'Selling you at {p}!'],
      walks: ["Ooh. Bit rich. They'll pass.", 'Not at that price, friend.', "They've gone quiet. Nothing done."],
      snub: ["That wide? They've hung up.", 'You could park a bus in that. Bye!', 'They went next door, friend.'],
      whiff: ['Hm. Nothing there for us.', 'No edge? No edge. Damn.', 'Client says... pass. Ow.'],
      ko: 'Let me... circle back...', win: 'Pleasure doing business. MY pleasure.', lose: "Ha. We'll do lunch. Properly.", draw: 'Call it a tie. I love a tie.',
    },
  },

  /* ---------- FLOOR JACK: open outcry. The new idea is inventory: what you hold costs you, so shade your prices to get rid of it. */
  jack: {
    crowd: true, m: 1.5, keen: 2.5, s: .4, needsWidth: 9, priorKnows: 0, pKeen: .35, pain: .65,
    scale: 1, maxHit: 60, tolerance: .6, hp: 70, comboFor: 3, heavyX: 2,
    rounds: [{ n: 3, up: [1, 1, 1, 2, 2, 2], crowd: 2 }, { n: 4, up: [1, 1, 2, 2, 3, 3], crowd: 3 }, { n: 4, up: [1, 2, 2, 3, 3, 3], crowd: 3 }],
    rematch: { width: [5, 5, 5], clock: 20, calls: [0, 1, 2, 3, 4, 5] },
    hooks: {
      worlds: ({ P }) => [{ mode: 'crowd', side: 0, keen: true, p: P.pKeen }, { mode: 'crowd', side: 0, keen: false, p: 1 - P.pKeen }],
      tells: w => (w.keen ? { ear: .85, none: .15 } : { ear: .1, none: .9 }),
      outcomes: (base, w, bid, ask, pub, P, view) => crowdOutcomes(w, bid, ask, pub, P, view),
      reason(view, bid, ask, best) {
        const aim = middle(best) - view.pub, off = (bid + ask) / 2 - view.pub, keen = view.post[0] > .5, heavy = Math.abs(view.pos) >= 3;
        if (heavy && aim * -view.pos > 0 && (aim - off) * Math.sign(aim) >= .5) return 'shed';
        if (heavy && (off - aim) * -Math.sign(view.pos) >= .5) return 'dump';
        if (Math.abs(off - aim) >= .75) return 'fair';
        return keen && best.ask - best.bid > ask - bid ? 'keen' : more(best, bid, ask);
      },
    },
    show: { ear: { pose: 'phone', face: 'shock', col: '#a8480a', word: 'EH?', what: 'HE CUPPED HIS EAR' } },
    glove: '#ff7a2f', role: 'OPEN OUTCRY', footer: ['LOTS SQUARED x 0.65', 'HURTS AT THE BELL'],
    intro: ["They all shout at once and all get your ONE price. If Jack cups his ear, they're keen: charge more.",
      'What you HOLD hurts at the bell, and double hurts 4 times as much. Too long? Shade both prices down. Short? Up.'],
    lines: {
      ask: ['OI! ONE PRICE! ALL OF YOU!', "Speak up, son! Price!", "Hands where I can see 'em! Market!", 'Louder! They can hear you in Kent!', "What's a mouse? PRICE!", 'My knees say busy. Price!'],
      again: ['NEXT! Price!', 'Again! From the chest!', 'More of them! Market!', "They're queueing! Price!"], fresh: ['NEXT LOT! PRICE!', 'Fresh crowd! Shout it!', 'Again! From the chest!', "They won't wait! Market!"],
      trades: ['DONE! DONE! DONE!', 'FILLED! Lovely noise.', "SOLD to the bloke in the jacket!", 'Write it down! On PAPER!'], walks: ['Nobody? In MY pit?', 'Silence. I hate silence.', "They'd rather hold their breath."],
      ko: 'My voice... is... still fine...', win: 'And THAT is why we shouted.', lose: "Good lungs, kid. You'd have lasted.", draw: 'Even. Pub.',
    },
    words: {
      shed: ['SHED IT', 'YOU HOLD TOO MUCH: SHADE BOTH PRICES', "You didn't shade away from your position", "Long? Both prices down, so sellers go off you and buyers don't. Short? Both up. More lots, more shade."],
      dump: ['PANIC SALE', 'SHADED TOO FAR FOR WHAT YOU HOLD', 'You paid too much to get out', 'About half a point of shade for each lot you hold is plenty. Giving away a point on 3 lots costs 3.'],
      keen: ['THEY WERE KEEN', 'HAND ON HIS EAR: CHARGE MORE', 'You were cheap for a keen crowd', 'When Jack cups his ear the crowd will pay about a point more. Go wider: they still say yes.'],
      tight: ['TOO TIGHT', 'TOO TIGHT: THEY WOULD HAVE PAID MORE', 'You were cheaper than you had to be', 'A normal crowd pays about 1.5 beyond fair and a keen one 2 or more. Ask for it.'],
      wide: ['TOO WIDE', 'TOO WIDE: THEY WALK PAST 1.5', 'You priced the crowd out', 'Past 1.5 beyond fair more than half of a normal crowd walks. No trade, no money.'],
      fair: ['MIDDLE WAS OFF', 'MIDDLE WAS OFF: FAIR, THEN SHADE', 'Your middle was in the wrong place', 'Start from fair: showing + 3.5 a hidden die. Then shade for what you hold. Flat means no shade.'],
    },
    card: { needRank: 2, ask: ["The machines took my floor, kid. They never took my voice.", 'One price, whole crowd, no typing. Fancy it?'], win: ["You held next to nothing at the bell. That's the whole job."], lose: ["You were carrying more than I was, and I've got a sandwich in here."] },
  },

  /* ---------- NANO: stale quotes. The new idea is speed: a price is a promise, and when the news changes the promise is wrong. */
  nano: {
    live: 2.4, m: 2.4, s: .5, needsWidth: 2, snub: 5, gift: .5, minEdge: .5, knowsX: 1, snipeX: 2.2, pullCost: 4, counter: [], priorKnows: 0,
    scale: 2, maxHit: 30, tolerance: .5, hp: 60, comboFor: 3, heavyX: 2,
    rounds: [{ n: 5, up: [1, 1, 1, 1, 1, 1] }, { n: 6, up: [1, 1, 1, 1, 1, 1] }, { n: 6, up: [1, 1, 1, 1, 1, 1] }],
    rematch: { width: [4, 4, 4], clock: 14, calls: [0, 1, 2, 3, 4, 5] },
    hooks: {
      worlds: () => [{ mode: 'needs', side: 1, p: .5 }, { mode: 'needs', side: -1, p: .5 }],
      tells: (w, { turning }) => (turning ? { taps: .85, none: .15 } : { taps: .15, none: .85 }), // about the die, not about the client
      outcomes: sniperOutcomes,
    },
    show: { taps: { pose: 'type', face: 'cross', col: '#0c6a5a', word: 'TAP TAP', what: 'SHE WAS TYPING' } },
    glove: '#35e0c0', role: 'LOW LATENCY', footer: ['PRICE GOES LIVE:', 'DICE CAN TURN'],
    intro: ["Send a price and it's LIVE. If a die turns while it's up, you've a few seconds to slide it to the new fair.",
      'It counted 3.5, so a 6 is +2.5: five taps right. Lost? PULL it. Watch her hands: she types when news is near.'],
    lines: {
      ask: ['Quote. Now. Now. Now.', 'You blinked. Price.', "I've aged a millisecond. Price.", 'Ready before you asked. Market?', "I'm not impatient. You're slow."],
      again: ['Next.', 'Next next next.', 'Quote.'], fresh: ['Next.', 'Quote.', 'Go. Go. Going.', 'Tick tock. Price.', 'Your cursor is lonely.', 'Again. Faster.'],
      bought: ['Someone bought {p}. Yawn.', 'Bought at {p}. Slowly.', 'A human paid {p}.'], sold: ['Someone sold at {p}. Yawn.', 'Sold at {p}. Slowly.', 'A human hit {p}.'],
      sniped: ['Stale quote. Mine.', '{p}? That was so last second.', 'I had lunch AND your {p}.', 'Thanks for the {p}. Old {p}.'],
      walks: ['No trade. No time either.', 'Fresh quote. Ugh.', "Nobody wants it. Next."], snub: ['Too wide. They reloaded the page.', 'That gap has a postcode.'], pulled: ['Coward. Correct, maybe.', 'You pulled it. Rude.', 'Empty book. Sad beep.'],
      ko: 'Connection... reset...', win: 'You lost to a cable. I am the cable.', lose: 'Fine. Your thumbs are colocated.', draw: 'Dead heat. I hate ties. Slow.',
    },
    words: {
      stale: ['STALE PRICE', 'STALE: THE DIE TURNED, YOU DID NOT', 'You left an old price up', 'The moment a die turns, slide both prices by (die - 3.5). A 5 is +1.5: three taps. Then breathe.'],
      fair: ['NOT FAR ENOUGH', 'RECENTRE: DIE MINUS 3.5', 'You moved to the wrong place', 'Move by die - 3.5, in taps of a half: 6 is five right, 5 three, 4 one, 3 one left, 2 three, 1 five.'],
      pulled: ['PULLED IT', 'PULLED: SAFER, BUT YOU COULD HAVE MOVED', 'You pulled a price you could have moved', 'An empty book costs 4, because clients leave. A price in the right place earns about 3 a trade. Move it if you can.'],
      tight: ['TOO TIGHT', 'TOO TIGHT: 2 WIDE EARNS MORE', 'You were tighter than you needed', 'Nobody here knows more than you do. Once the price is in the right place, 2 wide is best.'],
      wide: ['TOO WIDE', 'TOO WIDE: PAST 2 THEY HANG UP', 'Too wide is not a hiding place', 'Wide keeps her off, but past 2 wide the real clients hang up on you. Stay at 2 and move.'],
    },
    card: { needRank: 3, ask: ["You're late. I sent the invite 300 nanoseconds ago.", 'Leave a price up. Any price. I only want to look at it.'], win: ["Two seconds is forever. You used it."], lose: ["I didn't beat you. I beat you from two seconds ago."] },
  },

  /* ---------- MOON MOE: volatility. The new idea: how wide you go depends on how much you don't know. */
  moe: {
    redeal: true, m: 1, s: .25, needsWidth: 99, gift: .5, minEdge: .5, knowsX: 1, counter: [], priorKnows: .45, pFomo: .1, silly: 2.5, snub: 6,
    scale: 1, maxHit: 32, tolerance: .7, hp: 80, comboFor: 3, heavyX: 2,
    rounds: [
      { n: 3, up: [0, 0, 0, 0, 0, 0], deals: [{ mults: [1, 1, 1], up: 2 }, { mults: [1, 1, 1], up: 1 }, { mults: [1, 1, 3], up: 2 }] },
      { n: 3, up: [0, 0, 0, 0, 0, 0], deals: [{ mults: [1, 1, 1], up: 2 }, { mults: [1, 2, 2], up: 1 }, { mults: [1, 1, 3], up: 1 }, { mults: [2, 1, 1], up: 2 }] },
      { n: 3, up: [0, 0, 0, 0, 0, 0], deals: [{ mults: [3, 1, 1], up: 2 }, { mults: [1, 2, 3], up: 1 }, { mults: [1, 1, 1], up: 2 }, { mults: [1, 1, 3], up: 1 }] },
    ],
    rematch: { width: [14, 14, 14], clock: 20, calls: [0, 1, 2, 3, 4, 5] },
    hooks: {
      worlds({ P, showing, hidden }) {
        let odds = new Map([[showing, 1]]); // chance of each total: add the hidden dice one at a time
        for (const m of hidden) { const next = new Map(); for (const [t, p] of odds) for (let v = 1; v <= 6; v++) next.set(t + m * v, (next.get(t + m * v) || 0) + p / 6); odds = next; }
        const needs = (1 - P.priorKnows - P.pFomo) / 2;
        return [{ mode: 'needs', side: 1, p: needs }, { mode: 'needs', side: -1, p: needs }, { mode: 'fomo', side: 1, p: P.pFomo },
          ...[...odds].map(([total, p]) => ({ mode: 'knows', side: 0, total, p: p * P.priorKnows }))];
      },
      tells: w => (w.mode === 'fomo' ? { moon: .9, none: .1 } : { moon: .02, none: .98 }),
      outcomes: (base, w, bid, ask, pub, P, view) => wildOutcomes(w, bid, ask, pub, P, view),
      reason(view, bid, ask, best) {
        const off = (bid + ask) / 2 - view.pub, aim = middle(best) - view.pub;
        if (view.post[2] > .5) return best.ask > ask ? 'moon' : 'fair';
        const wrongMiddle = Math.abs(off - aim), wrongWidth = Math.abs((best.ask - best.bid) - (ask - bid)) / 2;
        return wrongMiddle > wrongWidth ? 'fair' : more(best, bid, ask);
      },
    },
    show: { moon: { pose: 'cheer', face: 'happy', col: '#b01860', word: 'TO THE MOON!', what: 'HE YELLED: MOON!' } },
    kinds: { needs: 'NEEDED', knows: 'KNEW', fomo: 'FOMO' },
    glove: '#ff3f8e', role: 'VOLATILITY', footer: ['NEW DICE EACH PRICE', 'GOLD: x2 OR x3'],
    intro: ['New dice every price. Gold ones count double or triple, so a hidden x3 averages 10.5 but swings from 3 to 18.',
      'Some of his mates have seen the dice. Wilder dice, wider price. If he yells MOON, 5 times in 6 he buys at ANY price.'],
    lines: {
      ask: ['New coin! No white paper! Price!', "It's backed by vibes. Market?", 'My uncle minted it. Bid and ask!', "It's down 80%, so it's early. Price?"],
      again: ['Next coin!', 'Another one!'], fresh: ['New coin just dropped! Price!', 'This one has a frog on it. Price?', "Dev's asleep. Quick, market!", 'Same frog, new hat. Bid and ask?', "Trust me, I don't know. Price?", 'Zero sleep, one coin. Price!'],
      bought: ['APED IN at {p}!', '{p}? CHEAP! MINE!', 'Bought {p}! Rent is a mindset!'], sold: ['Dumping at {p}! Sorry, frog!', 'YOURS at {p}! Paper hands!', 'Out at {p}! I was never here!'],
      walks: ['Nah. My chart says squid.', 'Too spicy. Even for me.', "We'll hodl... our cash."], snub: ['That wide on THOSE dice? Rude.', "Bro, it's one die. Bye."], whiff: ['He knows a guy. Guy says pass.', "Insider says it's fair. Boring!", 'No edge?! What IS this place?'],
      ko: "I'm not down... I'm... early...", win: 'WE ARE SO BACK! Lambo by Tuesday!', lose: "It's fine. It's FINE. It's a dip.", draw: 'Sideways. Worst outcome.',
    },
    words: {
      moon: ['HE SAID MOON!', 'HE LIKELY PAYS ANY PRICE: ASK HIGH', 'You were kind to a man yelling MOON', 'When he screams, 5 times in 6 he buys whatever you ask. Push the ask as far as it goes.'],
      tight: ['TOO TIGHT', 'TOO TIGHT FOR DICE THIS WILD', 'You were too tight for the risk', 'Width goes with what is hidden. One plain die: about 3. Two: 5. A hidden x3 or two big dice: 10 or more.'],
      wide: ['TOO WIDE', 'TOO WIDE: THESE DICE WERE CALM', 'You went wide on calm dice', 'With one plain die hidden the total cannot run far. Tighten up and take the business.'],
      fair: ['FAIR WAS OFF', 'FAIR WAS OFF: MULTIPLY FIRST', 'You had the wrong number', 'A hidden x2 is worth 7 and a hidden x3 is worth 10.5. Showing dice count double or triple too.'],
    },
    card: { needRank: 3, ask: ['Bro. BRO. I minted nine coins since breakfast.', 'I need a price on all of them. How wide? Dunno. How scared are you?'], win: ['You went wide when it was wild. Is that... a strategy?'], lose: ["You priced a rocket like a savings account. Respect."] },
  },

  /* ---------- THE WHALE: order flow. One huge order in slices. The new idea: trades are news. Follow, and keep some room. */
  whale: {
    tideMax: 8, m: 1.6, s: .4, needsWidth: 9, priorKnows: 0, room: 8, full: 8,
    scale: 1, maxHit: 40, tolerance: 1, hp: 60, comboFor: 3, heavyX: 2,
    rounds: [{ n: 3, up: [1, 1, 1, 2, 2, 2] }, { n: 4, up: [1, 1, 2, 2, 3, 3] }, { n: 4, up: [2, 2, 2, 3, 3, 3] }],
    rematch: { width: [3, 3, 3], clock: 20, calls: [0] },
    hooks: {
      worlds: () => [1, -1].flatMap(side => [3, 4, 5, 6].map(slices => ({ mode: 'whale', side, slices, p: 1 / 8 }))),
      tells: (w, { beat }) => (beat < w.slices ? { spout: .85, none: .15 } : { spout: .1, none: .9 }),
      outcomes: (base, w, bid, ask, pub, P, view) => whaleOutcomes(w, bid, ask, pub, P, view),
      shift: view => sumOf(view.W.map((w, i) => view.post[i] * ahead(w, view.beat, view.beats))),
      reason(view, bid, ask, best) {
        const aim = middle(best) - view.pub, off = (bid + ask) / 2 - view.pub, run = view.P.hooks.shift(view), room = view.P.room - Math.abs(view.pos);
        if (room < 3 && view.pos * (off - aim) > 0) return 'room';
        if (Math.abs(run) >= .5 && (aim - off) * Math.sign(run) >= .5) return 'follow';
        if (Math.abs(run) >= .5 && (off - aim) * Math.sign(run) >= .5) return 'chase';
        return Math.abs(off - aim) >= .5 ? 'fair' : more(best, bid, ask);
      },
    },
    show: { spout: { pose: 'phone', face: 'idle', col: '#1f5a98', word: 'PFFFT', what: 'HE WAS SPOUTING', spray: true } },
    kinds: { whale: 'WHALE' }, boss: true,
    name: 'THE WHALE', glove: '#d02a40', role: 'MOVES THE MARKET BY BREATHING', col: '#6ab0ff', voice: 'biglot', footer: ['HE PUSHES FAIR BY 1.', 'FISH DO NOT. ROOM: 8'],
    intro: ["He hides one huge order in slices of 3, and each one pushes fair by 1. Watch the pushes: which way is he going?",
      "Buying? Slide UP and buy off the small fish before he does. Room for 8 lots. While he spouts, he isn't done."],
    lines: {
      ask: ['Hmm. A small matter. Price?', 'I am barely here. Market?', 'A trifle. A crumb. Your price?', 'Pay no attention to the wave.'],
      again: ['And again. A trifle.', 'Merely a nibble. Price?', 'I am still barely here.', 'Another crumb, perhaps.', 'Mind the puddle. Price?', 'So peckish. Market?'], fresh: ['A different whale. Honest.'],
      trades: ['A nibble. Delicious.', 'A crumb changes hands.', 'Mmm. Merely a taste.', 'Mind the splash.'],
      tide: ['Next door was cheaper.', 'I dined elsewhere.', 'Feel that? That was me.'], full: ['No room? Pity. I am all room.', "You're full. I never am."],
      ko: 'Beached... how... undignified...', win: 'The tide always comes in, little tick.', lose: 'You swam WITH me. Nobody does that.', draw: 'Becalmed. How dull.',
    },
    words: {
      follow: ['FOLLOW THE TIDE', 'FOLLOW: HE IS NOT DONE', "You didn't follow the big order", 'Count the pushes. Mostly up? He is buying: slide both prices up so that YOU hold some before he does.'],
      chase: ['HE WAS DONE', 'TOO FAR: THE TIDE WAS NOT THAT SURE', 'You chased further than the tide went', 'One push proves little, and near the end there is little left. No spout? He may be finished: come back to fair.'],
      room: ['OUT OF ROOM', 'NO ROOM LEFT: SHADE TO GET SOME BACK', 'You ran out of room', 'At 8 lots you cannot trade, and saying no costs 8. Fill up slowly, and shade back when you hold 6 or more.'],
      tight: ['TOO TIGHT', 'TOO TIGHT: EVERY TRADE COSTS YOU 1', 'You were too tight for a whale', 'The push goes against you every time he trades, so 1 beyond fair only breaks even. Charge more on his side.'],
      wide: ['TOO WIDE', 'TOO WIDE: HE WENT NEXT DOOR', 'You priced him out', 'Past 2 beyond fair they go next door, and the tide moves anyway. Get some of it on board.'],
      fair: ['MIDDLE WAS OFF', 'MIDDLE WAS OFF: DICE + TIDE', 'Your middle was in the wrong place', 'Fair is showing + 3.5 a hidden die + the tide. No pattern yet means no lean yet.'],
    },
    card: { needRank: 4, ask: ['...You felt the floor move? That was me, sitting down.', 'I have a small order. Tiny. Do step into the ring.'], win: ['You read me. Forty years, and you read me.'], lose: ['It was never small. It is never small.'] },
  },
};

/** For the hall: who can be fought by walking up to them, and what they say. needs(save) is null when you may, or a short reason. */
const JOBS = { 2: 'an analyst', 3: 'a junior trader', 4: 'a trader' }, NAMES = { jack: 'FLOOR JACK', nano: 'NANO', moe: 'MOON MOE', whale: 'THE WHALE' };
export const RIVAL_CARDS = Object.entries(NAMES).map(([key, name]) => {
  const { needRank, ask, win, lose } = RIVALS[key].card;
  return { key, name, needRank, ask, win, lose, needs: save => (save.rank >= needRank ? null : `Come back when you're ${JOBS[needRank]}.`) };
});
