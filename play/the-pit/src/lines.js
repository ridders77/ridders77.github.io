// Everything anyone says. Kept short: bubbles hold about 24 letters a line, the coach's box about 38.
export const HALL = {
  phone: ['It has no wire. It is ringing anyway.', '"Floor below. Mind the third step. It is not there." Click.', 'The wall behind the phone moves. It was always a door.'],
  vegaFirst: ["You're the new intern? Tick, is it? Smallest thing in the market. It'll do.", "I'm Vega. I ran the wheat pit for thirty years. Gloves on.", "Fights here aren't about muscle. Someone asks for a price. You give two.", "See the gold suit on the phone? That's Lenny. Talks lovely.", "Go make him a market. I'll be in your corner."],
  vegaAgain: ["Gold suit, by the ring. Off you go.", "Bid below, ask above. Everything else is detail."],
  vegaWon: ["Not bad. He'll want a rematch, and this time I'm keeping quiet.", "Watch his hands, not his mouth.", "The sign's back on. First time since 1998."],
  vega3: ["Junior trader. They let you sit near the phones now. Don't touch the phones.", "Nano's fast and Moe's loud. Neither of them is right. Check fair."],
  vega4: ["There's a whale by the ring. I'm not being rude. Go round the left side.", "The office light's on. They do interviews in there. Wear the good gloves."],
  vega5: ["Senior. I remember when you couldn't add two dice.", "Your weak spot is in the notebook. Everyone reads it but you."],
  vega6: ["Head of desk. Same as before, but now it's your fault.", "The good ones still do sums at 2am. So. Sums."],
  vega7: ["Partner. I'd stand up, but my knee's gone.", "You beat the lot. Now do it again, tired. That's the job."],
  vegaDone: ["That's the plan done. Go home. You won't, but go home.", "All three ticked. I'd say well done, but I don't do that."],
  vegaCorner: ["There's a stool by the warm lamp. No clock, no crowd. Come and learn why, not just what."],
  vegaLost: ["Everyone gets clipped by Lenny once. Go again.", "Find fair first. Then worry about him."],
  lennyFirst: ["There they are! Great to see you. Love the gloves.", "Quick one. I've a client who wants a price on some dice. Any price!"],
  lennyWait: ["Lovely gloves! But Vega signs everyone in first. House rules.", "Pink jacket, bun, could end you with a look. I'll wait right here!"],
  lennyAgain: ["Back already? Love the persistence. Brought your coach, I see.", "Another go! My client is thrilled. Your coach looks less thrilled."],
  lennyRematch: ["My favourite counterparty! New client. Lovely people. Very vague.", "Same again? No coach this time, I notice."],
  lenny: ["Call me!"],
  tick: ["Can't stop. Nine coffees. Eight desks.", "Someone sold, so I sold. Was that wrong?", "I've been here since Tuesday. Which Tuesday?"],
  polly: ["My model fits all 40 points. There were 40 points.", "It's a 39th-degree polynomial. It's called ambition.", "Out of sample? In THIS economy?"],
  river: ["Small bet means nothing. Or it means everything.", "I had a read on you before you walked in.", "Cards are just markets with nicer pictures."],
  jack: ["BUY 'EM! Sorry. Reflex.", "In my day we shouted. You felt a market in your knees.", "What's a 'log in'?"],
  nano: ["You were 4 microseconds late to this chat.", "Stale quote. Stale quote. Ooh, stale quote.", "I don't sleep. I yield."],
  max: ["Have you signed the waiver for this conversation?", "Two helmets. One's a hedge.", "What's your worst case? No, worse than that."],
  lemma: ["It's 17.5. You were about to ask.", "I'm not short. I'm tall in L-infinity.", "Your sign says 'no kids'. I proved it doesn't apply."],
  cass: ["It's all coming down. I've been early since 2011.", "Everything's fine? That's what worries me.", "Nice gym. Shame about the yield curve."],
  moe: ["This bag is me. The fist is also me. We're so back.", "I'm not down 90%. I'm early.", "Stop loss? I love loss."],
  biglot: ["Heavier plates, harder questions.", "Lift with your priors."],
  dot: ["BEEP. 88 BPM. DO NOT TOUCH THE CROSSFADER.", "I WAS A TERMINAL. NOW I AM A VIBE."],
  gary: ["Coo. Seen this before. '87. '00. '08. Coo.", "Buy bread. That's the whole strategy."],
};
/** What a place says before there is anything behind it. */
export const LOCKED = {
  cards: 'The felt is still drying. Opens next.', weights: 'Big Lot is counting the plates. Opens next.', lab: 'Boarded up. Smells of burnt coffee and proofs.',
  options: 'Boarded up. Something in there is decaying.', desk: 'It is under some coats. They are finding it.', office: 'Boarded up. The light is on, though.', arcade: 'Out of order. Dot has borrowed its fuse.',
  vending: 'Out of order. It ate a fiver in 2003.', roof: 'Chained shut. You can hear the rain.',
};

const f = x => Number.isInteger(x) ? String(x) : x.toFixed(1);
const at = v => `${f(v.bid)} at ${f(v.ask)}`, span = v => v.lo === v.hi ? `it must be ${v.lo}` : `it's ${v.lo} to ${v.hi}`;
// The coach in the first fight, one box per string. v = the vars listed at the top of rules.js, r = round (0 to 2),
// n = how many times this hint has come up this fight. tests/rules.test.mjs checks these claims against the dice.
export const COACH = {
  market: v => [`He wants a price on the total of ${v.n} dice. You don't know the total. Neither does he. Probably.`, `BID is what you'd pay. ASK is what you'd sell at. You need both.`],
  fair: v => [`First, what's it worth? ${v.showing} showing. A hidden die averages 3.5, and there ${v.hidden > 1 ? 'are ' + v.hidden : 'is 1'}. ${v.showing} + ${f(v.hiddenWorth)} = ${f(v.fair)}. We call that FAIR.`],
  around: (v, r, n) => [v.traded || (v.bid + v.ask) / 2 !== v.fair ? `I can't read him yet. Fair is ${f(v.fair)}, and I'd show ${at(v)}.` : n > 1 ? `Fair is ${f(v.fair)}. No side shown yet, so sit evenly round it: ${at(v)}.` : `We don't know if he buys or sells, so sit evenly round ${f(v.fair)}: ${f(v.bid)} bid, ${f(v.ask)} ask. Send it.`],
  slow: v => [v.stood ? `Clock ran out, so your OLD price stood. That's how you get picked off.` : `Clock ran out, so I sent what was on your pad. Get a price up early, then fix it.`],
  fairAgain: v => [v.turned ? `Your last middle, ${f(v.yours)}, was ${v.yours > v.was ? 'over' : 'under'} fair. Say the sum out loud this time.` : `Your middle was ${f(v.yours)}, but fair is ${f(v.fair)}: ${v.showing} showing + ${f(v.hiddenWorth)}.`],
  turned: (v, r, n) => [v.knew ? `A ${v.die} turned up. He'd already seen it, so what he taught you still counts.` : n > 1 ? `A ${v.die}! Fair is ${f(v.fair)} now. Move both prices.` : `A ${v.die} turned up! ${v.showing} showing${v.hidden ? ` + ${f(v.hiddenWorth)} hidden` : ''}, so fair is ${f(v.fair)} now. Move BOTH prices.`],
  newClient: v => [v.round === 3 ? `Last round, new client. New rule too: you can go up to ${v.width} wide.` : `New round, new client, clean slate.`],
  sweat: () => [`See him sweating? This client NEEDS to trade. He'll pay up, but only if you're tight: past 2 wide he hangs up.`],
  tie: () => [`Whoa. He straightened his tie. That client KNOWS something. He's seen every die, and he always comes for 3 lots.`],
  wide: v => [`Tight for the needy, wide for the ones who know. So go ${f(v.spread)} wide: ${at(v)}.`],
  lean: (v, r, n) => v.guess ? [`No trade yet. My guess, from how he passed: he wants to ${v.dir > 0 ? 'buy' : 'sell'}. Try ${at(v)}.`] : n > 2 ? [v.last === 'passed' ? `He passed, but I think he still wants to ${v.dir > 0 ? 'buy' : 'sell'}. Lean ${v.dir > 0 ? 'up' : 'down'}: ${at(v)}.` : `Still ${v.dir > 0 ? 'buying. Lean up' : 'selling. Lean down'}: ${at(v)}.`]
    : [!v.only ? `The gift aside, he ${v.dir > 0 ? 'BUYS' : 'SELLS'}. ${v.further ? 'Slide' : 'Keep'} both prices ${v.dir > 0 ? 'up' : 'down'}: ${at(v)}.` : v.dir > 0 ? `He only BUYS. So charge him! ${v.further ? 'Slide both prices up' : 'Keep both prices up'}: ${at(v)}. Fair is ${f(v.fair)}, and your ask is what he pays.` : `He only SELLS. So pay him less! ${v.further ? 'Slide both prices down' : 'Keep both prices down'}: ${at(v)}. Fair is ${f(v.fair)}, and your bid is what he gets.`],
  flip: v => [v.dir > 0 ? `This client BUYS. Other way round from the last one. Lean up: ${at(v)}.` : `Hear that? This client SELLS. Other way round. Lean down: ${at(v)}.`],
  gift: v => [`He ${v.side > 0 ? 'bought' : 'sold'} because your price was past fair. That was a gift, not a habit. My bet: he needs to ${v.dir > 0 ? 'buy' : 'sell'}. Try ${at(v)}.`],
  greedy: v => [v.how === 'crossed' ? `You slid so far that your other price crossed fair, and he took it. ${v.back ? 'Back a bit' : 'Try'}: ${at(v)}.` : v.how === 'walked' ? `Right direction, too much, and he walked. About 2 past fair is plenty: ${at(v)}.` : `He paid it this time, but push that far and he'll often walk. Try ${at(v)}.`],
  follow: (v, r, n) => { const go = v.move > 0 ? 'Move UP' : v.move < 0 ? 'Move DOWN' : 'Stay there'; return [n > 1 ? `${v.chased ? 'Too far. ' : ''}He ${v.dir > 0 ? 'bought' : 'sold'} at ${f(v.price)}, so ${span(v)}. ${go}: ${at(v)}.` : `He KNOWS, and he ${v.dir > 0 ? 'bought' : 'sold'} at ${f(v.price)}. So the total is ${f(v.limit)} or ${v.dir > 0 ? 'more' : 'less'}. ${go}, centre near ${f((v.bid + v.ask) / 2)}: ${at(v)}.`]; },
  tighten: (v, r, n) => [n > 2 ? `Nothing again. ${at(v)}.` : n > 1 ? `Nothing again, so ${span(v)}. ${at(v)}.` : v.lucky ? `Lucky! That was tight for a man who knows. But now you know too: ${span(v)}. Go ${at(v)}.` : `He looked and found nothing. So you were close: ${span(v)}. Now you can go ${at(v)}.`],
  good: (v, r, n) => [v.heavy ? `Three clean reads in a row. Your next punch lands HEAVY.` : v.outcome === 'walks' ? `Good price. He passed. That happens, don't chase him.` : n < 2 ? `That's it. Same idea again: ${at(v)}.` : ['Good. Keep going.', "That's the one.", 'Lovely. Again.'][n % 3]],
};
export const REASON = { clean: 'CLEAN READ', fair: 'FAIR WAS OFF', lean: 'LEAN HARDER', greedy: 'TOO GREEDY', follow: 'FOLLOW HIM', chase: 'WENT TOO FAR', tight: 'TOO TIGHT', wide: 'TOO WIDE', stale: 'STALE PRICE' };
// With no coach, a bad price gets one line of why.
export const WHY = { fair: 'FAIR WAS OFF: ADD IT UP AGAIN', lean: 'LEAN HARDER: HE NEEDS IT', greedy: 'TOO GREEDY: 2 PAST FAIR IS PLENTY', follow: 'FOLLOW HIM: HE KNOWS THE TOTAL', chase: 'WENT PAST WHAT HE TOLD YOU', tight: 'TOO TIGHT: HE MIGHT KNOW', wide: 'TOO WIDE FOR WHAT YOU KNEW', stale: 'STALE: THAT PRICE WAS OLD' };
export const LEAK = {
  fair: ['You had the wrong number', 'Showing dice + 3.5 for each hidden one. Say it out loud before you quote.'],
  lean: ["You didn't charge him for needing it", 'Once he trades one way, slide both prices that way. Fair stays put.'],
  greedy: ['You pushed the price too far', 'About 2 past fair is where he still says yes, and your other price must not cross fair.'],
  follow: ["You didn't listen to a client who knew", 'He buys: the total is higher. He sells: lower. He passes: you were close. Centre there.'],
  chase: ['You ran past the client who knew', 'His last trades fence the total in. Sit in the middle of the fence, not beyond it.'],
  tight: ['You were too tight for the risk', 'Wide for the ones who know. If he touches his tie, use all the width you are allowed.'],
  wide: ['You were wider than you needed', 'Tight for the needy: past 2 wide they hang up. And once you have the total fenced in, close in on it.'],
  stale: ['You left an old price up', 'News out, prices in. Move first, polish after.'],
};
// Words of the trade, each explained once in the first fight, right after it first happens. r = the last result from rules.js.
export const TERMS = [
  { key: 'lift', when: r => r.side > 0, say: r => `He LIFTED your ask: he bought ${r.lots}, so you sold ${r.lots}. POS is what you hold, and yours is ${r.pos}.` },
  { key: 'hit', when: r => r.side < 0, say: r => `He HIT your bid: he sold ${r.lots}, so you bought ${r.lots}. POS is what you hold, and yours is ${r.pos}.` },
  { key: 'reads', when: r => r.clean, say: () => `That was a CLEAN READ: about the best price you could make with what you knew. Three in a row load a HEAVY punch.` },
  { key: 'damage', when: r => r.side && r.edge && !r.damage.heavy, say: r => `Damage is EDGE x LOTS x 2. You were ${f(Math.abs(r.edge))} from fair, for ${r.lots} ${r.lots > 1 ? 'lots' : 'lot'}: that's ${r.damage.amount}. A lot is one contract.` },
];
