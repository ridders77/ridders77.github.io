// The people: four short chapters each, the old tickets of 9 October 1998, and the post that lands on your desk.
// Pure functions of the save, no page code. Everything that changes a save returns `change`, ready for save.put(change).
//
// All of it is remembered in save.seen, because that is the part of a save that two devices merge without losing anything:
//   'tale:jack2' a chapter read, 'slip:5' an old ticket found, 'mail:cone' = its place in the post, 'read:cone', 'solved:cone', losing = fights lost in a row
//
// THE TRUTH (nobody in the hall knows all of it). On Friday 9 October 1998 the floor was long wheat and short bread, with 30 borrowed
// for every 1 it had, because a model said the gap always closes. Mr. Bidwell wrote the model; upstairs lost his page nine. Vega signed.
// Max had warned them, after 400 other warnings. Dot's cable fell out and she showed an old price. Nobody would bid, and Jack has missed the
// noise ever since. Lenny, 19, told the only caller that things were 'never better', and the caller hung up. At 1:58am the caller, the
// Whale, rang again. Vega picked up and said 'I don't know'. Behind her a baby, Moe, was being born. He bought the lot and everyone was paid.
// She sold 7 x 8 = 54 lots, so two are still open, and are delivered to the roof every autumn: Gary's bread. She never rang the closing bell,
// so in law it is still that Friday. Lenny pays the electric, and has never told anyone.
import { dataOf, owns, collected, mended, filmOf } from './goals.js';

const sum = o => Object.values(o || {}).reduce((a, b) => a + (Number(b) || 0), 0);
const won = (d, k) => (k ? d.wins?.[k] || 0 : sum(d.wins)), fought = (d, k) => won(d, k) + (d.losses?.[k] || 0), skill = (d, k) => d.skills?.[k] || 0;
const scores = (d, start) => Object.entries(d.best || {}).filter(([k]) => k.startsWith(start)).map(([, v]) => v);
const tried = (d, start) => scores(d, start).length, good = (d, start, mark) => scores(d, start).filter(v => v >= mark).length;
const of = (d, id) => d.rooms?.[id] || {}, read = (d, who, n) => !!d.seen?.[`tale:${who}${n}`];
const nights = d => of(d, 'goals').nights || 0, drills = d => (of(d, 'basement').runs || 0) + (of(d, 'basement').edgeRuns || 0);
const ch = (hint, when, ...lines) => ({ hint, when, lines });

// ---------- friendships
/** gift: what sits on your desk when the story is told. hint: how to hear the next chapter, shown in the desk's PEOPLE drawer. */
export const ARCS = {
  vega: { gift: { name: 'The clapper of the bell', line: 'No bell, no close. You decide when your day is over.' }, chapters: [
    ch('Beat Lenny once', d => d.met?.vega && won(d, 'lenny') >= 1,
      "You've seen the clock. Two o'clock. It's been two o'clock since October 1998.", 'Best wheat floor in the city, this was. Four hundred people in terrible jackets.', "Then one Friday we shut. I'll tell you when you've had more fights."),
    ch('Win 3 fights', d => won(d) >= 3,
      'Upstairs had a model. It said the gap between wheat and bread always closes.', 'It had, for five years. So they borrowed thirty pounds for every one they had, and bet the lot.', 'That autumn the gap opened instead.', "They were right, mind. It closed in March. We'd run out of money in October."),
    ch("Finish one of Vega's plans, or train 3 nights", d => of(d, 'goals').plans >= 1 || nights(d) >= 3 || won(d) >= 10,
      "Someone still pays the electric in here. It isn't me. I only do the water, out of the biscuit tin.", "It'll be Bidwell, downstairs. I leave him a mince pie every Christmas to say thanks.", "He's never said a word about it. Mind you, he never says a word."),
    ch('Be a Trader, and hear 4 other stories to the end', d => d.rank >= 4 && PEOPLE.filter(k => k !== 'vega' && read(d, k, 4)).length >= 4,
      'I tell people it was the model. It was my signature.', "When a floor shuts, you ring the bell. No bell, no close. So I took the clapper out.", "It's been the same Friday for 28 years. Nobody has to have lost.", "You have it. Rule one: know when your day's over. The market won't tell you."),
  ] },
  lenny: { gift: { name: "A card that says I DON'T KNOW", line: 'Gold edges. His best-selling line, it turns out.' }, chapters: [
    ch('Beat Lenny twice', d => won(d, 'lenny') >= 2,
      "Twice! I'm thrilled. This is my thrilled face.", 'I was the clerk on this floor, you know. Nineteen. I answered the red phone.', "That last Friday somebody rang and asked how we were doing. I said: 'Never better!'", 'He hung up. Anyway! Lunch?'),
    ch('Beat Lenny 3 times', d => won(d, 'lenny') >= 3,
      'Clients ask me things, and something always comes out. It is a gift. It is a condition.', "A man asked where rates were going. I said 'up'. Then I heard myself say 'sideways'.", "What do YOU say when you don't know? I'm asking for a friend. The friend is me."),
    ch('Beat Lenny 4 times', d => won(d, 'lenny') >= 4,
      "I've been practising. I d... I do... I'll circle back.", 'Vega says give a range, say how sure you are, then stop talking. STOP! Who does that?', "So I told a client: '90 to 110, and I'd only bet lunch on it.' He doubled his order!"),
    ch("Beat Lenny 5 times, and hear Nano's third story", d => won(d, 'lenny') >= 5 && read(d, 'nano', 3),
      'Nano told you. Very Vague Limited. Fine! It is me. I pay the electric.', 'That caller could have saved this place, and he smelled the fib. So I keep the lights on, in case he rings back.', 'Would he have stayed, if I had told him the truth? I...', "I don't know. Oh! That didn't hurt at all."),
  ] },
  jack: { gift: { name: "Jack's old floor badge", line: 'JAK, number 212. Smells of peppermints and shouting.' }, chapters: [
    ch('Fight Floor Jack', d => fought(d, 'jack') >= 1,
      "This floor went in '98. So I crossed the river to another one. That went in 2005.", 'Two floors, two bells, one jacket.', "I don't miss the money. I miss the NOISE. You could hear a price getting ready to move."),
    ch('Beat Jack once', d => won(d, 'jack') >= 1,
      'Noise is only people wanting things. Loud buyers, quiet sellers? Up she goes.', 'That Friday we had wheat to sell. Four hundred mouths, and not one bid.', "The board said 102. Lovely number. If nobody will trade on it, it isn't a price. It's a decoration."),
    ch('Beat Jack twice', d => won(d, 'jack') >= 2,
      'Nano showed me her screen. Two columns, flickering. I said, what am I looking at?', "She said, that's everyone who wants to buy, and that's everyone who wants to sell.", "I looked for an hour. Then I heard it. It's the same noise! They've only turned the volume down."),
    ch("Beat Jack 3 times, and hear Moe's third story", d => won(d, 'jack') >= 3 && read(d, 'moe', 3),
      'Dot had a tape of the last night. They put headphones on me. I cried on the keyboard.', 'Four hundred voices. Then nothing. Then, at two minutes to two, one more. Very loud. Very new.', 'It was a baby. The last bid on this floor was for milk.', "Don't tell Moe. I want to do it. I've ironed the jacket."),
  ] },
  nano: { gift: { name: 'A one-second egg timer', line: 'Turn it. Read the price. Now click.' }, chapters: [
    ch('Fight Nano', d => fought(d, 'nano') >= 1,
      "Price moves, yours is old, I take it. Nothing personal.", 'It works on everybody. It works so well that nobody will quote to me any more.', "Hm. I'd call that a bug."),
    ch('Beat Nano once', d => won(d, 'nano') >= 1,
      "If I only trade when you're wrong, you stop making prices. Then there's nothing to be fast at.", 'So I tried something horrible. I waited. One whole second.', 'I read the quote. I asked if it was fair. People came back.', "Fast is only how soon you find out you're wrong."),
    ch('Beat Nano twice', d => won(d, 'nano') >= 2,
      'I fixed the hall clock. It was annoying me. By morning it said two again.', 'So I read the logs. On the 9th of every month, at 1:58am, someone pays our electric bill.', "The name on it is VERY VAGUE LIMITED. Who do we know with a very vague client?"),
    ch("Beat Nano 3 times, and hear Jack's third story", d => won(d, 'nano') >= 3 && read(d, 'jack', 3),
      'Jack asked what silence looks like on a screen. I said, an empty order book. He said, then play it.', 'So we built him one. Big orders shout. Small ones mutter. Cancelled ones swear.', "It's 40 milliseconds slower than mine. I use it anyway. I can hear when I'm wrong."),
  ] },
  moe: { gift: { name: 'A pig with a mohawk', line: 'Ten per cent goes in. None of it goes to the moon.' }, chapters: [
    ch('Fight Moon Moe', d => fought(d, 'moe') >= 1,
      "All in, every time. That's the whole strategy. It fits on a mug.", "I've turned a hundred into ten thousand NINE times!", 'How much have I got now? See, people always ask that. Nobody asks about the mug.'),
    ch('Beat Moe once', d => won(d, 'moe') >= 1,
      'River made me do a sum. A coin that lands my way 60% of the time. Lovely coin! I go all in, ten times.', 'Chance I survive is 0.6, ten times over. Six in a THOUSAND.', "Best bet I ever saw, and I'd have gone home in a barrel."),
    ch('Beat Moe twice', d => won(d, 'moe') >= 2,
      'So on that coin you bet a fifth. Not the lot. It is called Kelly. I thought Kelly was a person. He WAS a person.', "Mum's thrilled. She was a runner on this floor, that last Friday.", 'I was born here! By the phones, two minutes to two, on a pile of sell orders.'),
    ch("Beat Moe 3 times, and hear Jack's last story", d => won(d, 'moe') >= 3 && read(d, 'jack', 4),
      "Jack played me the tape. That's ME! I'm the loudest thing on it!", "There was a buyer on the line. He said, what's that noise? Vega said, that's somebody's day one.", 'He bought the lot. Everyone got paid. Because of me, and I only weighed seven pounds!', 'So I got a pig. Ten per cent a week. Smallest bet of my life. Best sleep, too.'),
  ] },
  river: { gift: { name: 'Two cards, face down', line: 'October 1998. Do not turn them over.' }, chapters: [
    ch('Play a game at the card tables', d => tried(d, 'cards_') >= 1 || fought(d, 'river') >= 1,
      'I quit poker because I won. Biggest pot of my life, and I played it like a drunk goose.', "Everyone clapped. That's when I got scared.", "Nobody could tell it was bad. For a day or so, I couldn't either."),
    ch('Play 2 card games, or score 70 in one', d => tried(d, 'cards_') >= 2 || good(d, 'cards_', 70) >= 1 || won(d, 'river') >= 1,
      'So I keep a book. Before the card turns I write GOOD BET or BAD BET. Then I am not allowed to change it.', 'Good bet, lost: tick. Bad bet, won: cross.', "Moe says it's the saddest book he's ever read. He has borrowed it twice."),
    ch('Score 70 in 2 card games', d => good(d, 'cards_', 70) >= 2 || skill(d, 'bets') >= 35 || won(d, 'river') >= 2,
      'Found something under this table. Two hands of cards, taped to the wood. October 1998.', "Vega's and Bidwell's. The phone rang in the middle, and they never finished. It's his turn.", "He's been thinking for 28 years. That's what I call patience."),
    ch('Score 70 in 3 card games', d => good(d, 'cards_', 70) >= 3 || skill(d, 'bets') >= 50 || won(d, 'river') >= 3,
      'I asked Bidwell if he would fold. He said he has been winning all along. He just likes a reason to come in.', "I folded aces once, at a final table, to make my sister's wedding. It isn't in the book. Didn't need checking.", 'Look after these. Some games are better unfinished.'),
  ] },
  max: { gift: { name: "Max's second helmet", line: 'He only needs the one now.' }, chapters: [
    ch('Lift something on the options rack', d => tried(d, 'options-') >= 1 || fought(d, 'max') >= 1,
      "I've insured the house, the car, and the insurance company.", "Cover costs a little every day. After all of it, do you know what I own? This helmet.", 'Somebody should add that up. I am frightened of the answer.'),
    ch('Try 2 lifts on the options rack', d => tried(d, 'options-') >= 2 || won(d, 'max') >= 1,
      "I was the risk boy here in '98. I wrote them a memo. SELL HALF. I sent it to everyone.", "But I'd sent one about the stairs. And the kettle. And a pigeon.", 'Four hundred memos. If you ring every bell, nobody hears the one that matters.'),
    ch('Try 3 lifts, or get options up to 35', d => tried(d, 'options-') >= 3 || skill(d, 'options') >= 35 || won(d, 'max') >= 2,
      'New rule. Can it hurt me, or can it finish me? I only insure the second kind.', 'I cancelled the umbrella cover. I got rained on. It was... fine?', 'There is something I want to ask Cass. You cannot get cover for it. I rang round.'),
    ch("Try 4 lifts, and hear Cass's third story", d => (tried(d, 'options-') >= 4 || skill(d, 'options') >= 50 || won(d, 'max') >= 3) && read(d, 'cass', 3),
      'I asked Cass to dinner. No memo. No plan B. I did not even look for the exits.', 'She gave it a 30% chance. I have never heard such odds!', "Worst case, one sad Tuesday. Best case, no ceiling. That's an OPTION. I'd been selling them all my life."),
  ] },
  polly: { gift: { name: "Polly's wooden ruler", line: 'Beat 39 wiggles. Also good for shelves.' }, chapters: [
    ch('Run an experiment in the lab', d => tried(d, 'lab.') >= 1 || fought(d, 'polly') >= 1,
      'My model goes through all 40 points exactly. I had it framed.', 'Then I asked it for point 41. It said minus nine billion.', "It's the price of bread. I'm fairly sure bread isn't minus nine billion."),
    ch('Try 2 experiments', d => tried(d, 'lab.') >= 2 || skill(d, 'stats') >= 20 || won(d, 'polly') >= 1,
      'I found the 1998 model. It was in a drawer marked DO NOT.', "It's beautiful. It fits five years of wheat and bread like a glove. Five CALM years.", 'It had never seen a storm. So it didn\'t say storms were rare. It said there was no such thing.'),
    ch('Try 3 experiments, or get statistics up to 35', d => tried(d, 'lab.') >= 3 || skill(d, 'stats') >= 35 || won(d, 'polly') >= 2,
      'I did a brave thing. I hid half my data from myself, then tested on the half I had not seen.', 'My 39 lovely wiggles lost to a straight line. I had to go and sit in the fume cupboard.', "Funny thing. The old model says 'page 8 of 9'. Somebody lost page nine."),
    ch('Get statistics up to 45', d => (skill(d, 'stats') >= 45 || won(d, 'polly') >= 3),
      'New model! One straight line, and a fat band that says how wrong I might be.', "It's wrong all the time, by about as much as it said. I've never been so proud.", 'And I know who wrote the old one. The writing matches the chalk downstairs. Be kind when he tells you.'),
  ] },
  lemma: { gift: { name: "Lemma's silver medal", line: 'The only one she learned anything from.' }, chapters: [
    ch('Box Lemma with sums', d => tried(d, 'jaw-') >= 1 || !!of(d, 'jaw').how || fought(d, 'lemma') >= 1,
      "I've never lost at anything. I checked.", "I've also only entered things I was sure I'd win. That's the same, isn't it?", "Don't answer. I've just worked out the answer."),
    ch('Beat Lemma', d => !!of(d, 'jaw').beaten?.lemma || won(d, 'lemma') >= 1,
      'You beat me. I went home, cried for eleven minutes, then looked at it properly.', "If I always get a question right, it can't teach me anything. I've been collecting nothing since I was six.", 'Today I got one wrong all by myself. It was horrible AND interesting.'),
    ch('Get mental maths up to 35', d => skill(d, 'mental') >= 35 || won(d, 'lemma') >= 2,
      'Vega let me read the ledger from the last night. For fun. It was fun!', "Somebody wrote 7 x 8 = 54. It was two in the morning. Everyone slips on that one. It's 56.", "So two lots of wheat never got sold. We've owned them for 28 years! Where does it all GO?"),
    ch("Get mental maths up to 45, and hear Gary's third story", d => (skill(d, 'mental') >= 45 || won(d, 'lemma') >= 3) && read(d, 'gary', 3),
      "I solved the wheat. Ask Gary what he has for lunch. I'm not telling on him.", "I used to say 'you're wrong'. Now I say 'show me how you got that'. People have started sitting next to me!", "You can have my silver. I've got lots of golds, but I don't remember any of them."),
  ] },
  cass: { gift: { name: "Cass's new sign", line: 'MIGHT BE FINE. 70%.' }, chapters: [
    ch('Become an Analyst', d => d.rank >= 2 && won(d, 'lenny') >= 1,
      "I've called a crash every week since 2011. Two of them turned up.", "A stopped clock is right twice a day. Ours isn't even trying. It just likes two.", "People say I'm negative. I say: wait."),
    ch('Lose a fight, or win 5', d => sum(d.losses) >= 1 || won(d) >= 5,
      'I was here, you know. That night. I was six. Mum worked the phones, and there was a cake.', "I said: 'It's all going to fall over.' And it did! The floor, the money, everything.", 'Nobody ever asks what I meant. I meant the cake.'),
    ch('Win 6 fights, or train 4 nights', d => won(d) >= 6 || nights(d) >= 4,
      "I've stopped saying 'doom'. Now I write '10% chance, by June', and then I check.", "When I say 10%, it should happen one time in ten. Not never. Not always.", "It turns out I'm good at it! I'd just been saying 10% in a 100% voice."),
    ch("Hear Max's last story", d => read(d, 'max', 4),
      'I went to dinner with Max. I had it at 30%. They had to put the chairs up round us.', "So I was wrong! No. Wait. Things that are 30% DO happen. That's what the 30% is for.", "I've painted a new sign. You can have it first. Try believing it. I'm practising."),
  ] },
  dot: { gift: { name: 'A tape marked NIGHT 98', line: 'Side A: the floor. Side B: yours to fill.' }, chapters: [
    ch('Play something in the arcade', d => tried(d, 'arcade_') >= 1 || !!of(d, 'arcade').met || fought(d, 'dot') >= 1,
      'BEEP. BEFORE I WAS A DJ I WAS TERMINAL 7. SECOND ROW. GOOD VIEW.', 'I SHOWED ONE PRICE. WHEAT. PEOPLE LOOKED AT ME ALL DAY. IT WAS NICE.', 'NOW THEY LOOK AT THEIR SHOES. BUT IN TIME.'),
    ch('Set a score in 2 arcade games', d => tried(d, 'arcade_') >= 2 || won(d, 'dot') >= 1,
      'ON THE LAST DAY MY CABLE FELL OUT AT 4:40. I DID NOT TELL ANYONE.', 'I KEPT SHOWING 102.4. IT WAS 96 BY THEN. THEY BELIEVED ME.', 'AN OLD PRICE LOOKS EXACTLY LIKE A NEW ONE. THAT IS WHAT IS WRONG WITH IT.'),
    ch('Set a score in 3 arcade games, or buy a tape', d => tried(d, 'arcade_') >= 3 || ['tape-1', 'tape-2', 'tape-3', 'tape-4'].some(k => owns(d, k)) || won(d, 'dot') >= 2,
      'I HAVE A RULE NOW. WHEN I DO NOT KNOW, I SHOW A BLANK. NOT A ZERO. NOT YESTERDAY.', 'IT WAS SCARY. THEN I NOTICED THAT A GAP IS WHERE THE MUSIC GOES.', 'THAT IS HOW I BECAME A DJ.'),
    ch("Hear Jack's last story", d => read(d, 'jack', 4),
      'I RECORDED THE LAST NIGHT. NOBODY ASKED ME TO. I WAS STILL PLUGGED IN.', 'JACK PLAYS IT ON SUNDAYS AND SHOUTS ALONG. SOMETIMES IT SHOUTS BACK. THAT IS ECHO. I HAVE NOT TOLD HIM.', 'THIS IS A COPY. SIDE B IS BLANK. A GOOD BLANK.'),
  ] },
  gary: { gift: { name: 'The first crust', line: 'Autumn 1999. Do not eat it. He did think about it.' }, chapters: [
    ch('Visit the roof', d => !!of(d, 'roof').visits || fought(d, 'gary') >= 1,
      "Coo. Seen it all. '87. '00. '08. It's always the same.", "What? No. I didn't leave one out. Which one. Who's asking.", 'Coo.'),
    ch("Bid in one of Gary's auctions", d => of(d, 'roof').played >= 1 || won(d, 'gary') >= 1,
      'Won a loaf once. Forty bidders. I bid highest by miles. Proud as anything.', 'It was a brick.', 'If you want a thing more than forty other birds, ask what the forty saw. Coo.'),
    ch('Finish 3 auctions', d => of(d, 'roof').played >= 3 || won(d, 'gary') >= 2,
      "Fine. '98. Since then, two lots of wheat turn up on this roof every autumn. Nobody signs for them.", 'Somebody forgot to close a trade. Best thing that ever happened to pigeons.', "If that bell rings, the trade ends, and so does lunch. So I sit near the bell. That's all I'm saying."),
    ch('Finish 5 auctions', d => of(d, 'roof').played >= 5 || won(d, 'gary') >= 3,
      "Pigeons last about six years. Now think about '87.", "I'm the seventh Gary. The hat gets handed down. So does the chain. So do the three dates.", 'I put a new one in for the next lad. 1998: the night the lights stayed on.', 'Have the crust. First delivery. Coo.'),
  ] },
  bidwell: { gift: { name: 'Page nine', line: 'It will be wrong one day. It will not say which.' }, chapters: [
    ch('Finish a game in the basement', d => drills(d) >= 1,
      'Chalk is honest. You can rub it out.', 'I worked upstairs once. Lovely carpet. Bad idea on it.', 'You missed a bit.'),
    ch('Finish 2 games in the basement', d => drills(d) >= 2,
      'Wheat and bread. That model. I wrote it.', 'Eight pages of sums. One page of sense.', "Page nine said: never borrow more than you've got. One day this will be wrong, and it won't say which day.", 'They printed eight.'),
    ch('Finish 4 games in the basement', d => drills(d) >= 4,
      "The phone by the stairs isn't plugged in. I ring it from here. Bit of string.", "That Friday the red one rang at two minutes to two. Everyone had gone home to be sad. Vega hadn't.", "That's all that saved us. Somebody picked up. So I ring it, now and then. To see who does."),
    ch("Finish 6 games, and hear Polly's third story", d => drills(d) >= 6 && read(d, 'polly', 3),
      'Banks offered. But if you break a thing, you stay and sweep.', 'Vega thinks I pay the electric. Leaves me a mince pie every year. I hate mince pies. Never had the heart.', 'Page nine. Keep it where you can see it. The first eight are how to win. This one is how to still be here.'),
  ] },
};
export const PEOPLE = Object.keys(ARCS);
const LAST = 4, PAY = [0, 5, 5, 15]; // coins for each chapter
/** 0 to 4: how many of somebody's chapters have been read. */
export const heard = (save, who) => { const d = dataOf(save); let n = 0; while (n < LAST && read(d, who, n + 1)) n++; return n; };
/**
 * The next chapter that somebody has to tell, or null if there is nothing new. Reading marks nothing until the change is saved.
 * { who, n: 1 to 4, of: 4, lines: [...], change, note }. Do save.put(it.change) when the last line has been read; note is a line for a card, or null.
 * change is worked out when you ask for it, so a save that moved on during the chat loses nothing.
 */
export function chapter(save, who) {
  const arc = ARCS[who], n = arc ? heard(save, who) + 1 : LAST + 1;
  if (n > LAST || !arc.chapters[n - 1].when(dataOf(save))) return null;
  const coins = PAY[n - 1];
  return {
    who, n, of: LAST, lines: arc.chapters[n - 1].lines,
    get change() { const d = dataOf(save); return { coins: (d.coins || 0) + coins, seen: { ...d.seen, [`tale:${who}${n}`]: 1 } }; },
    note: n === LAST ? `For your desk: ${arc.gift.name}. And ${coins} coins.` : coins ? `${coins} coins, for listening.` : null,
  };
}
/** Everyone with something new to say: put a sign over their heads. */
export const talkers = save => PEOPLE.filter(k => chapter(save, k));
/** What you have been given: [{ who, name, line }]. */
export const keepsakes = save => PEOPLE.filter(k => heard(save, k) >= LAST).map(who => ({ who, ...ARCS[who].gift }));
/** For the PEOPLE drawer. ready: a chapter is waiting. hint: how to get the next one, or null when all are told. */
export const friends = save => PEOPLE.map(who => { const n = heard(save, who); return { who, heard: n, ready: !!chapter(save, who), hint: n < LAST ? ARCS[who].chapters[n].hint : null }; });

// ---------- old tickets. One at a time lies on the hall floor. xp: when it turns up. x, z: where.
const slip = (time, by, text, xp, x, z) => ({ time, by, text, xp, x, z });
export const TICKETS = [
  slip('08:55', 'VEGA', 'All 7 desks: BUY 8 lots of wheat, SELL 8 of bread. Upstairs says the gap always closes.', 60, .6, 4.7),
  slip('10:20', 'UPSTAIRS', 'The gap was 2. Now it is 4. The model says that makes it twice as good. Hold.', 140, -5.9, 4.7),
  slip('11:45', 'JAK', 'Bought wheat. Easy. Nobody else wanted any. Did not ask why.', 240, 4.5, .8),
  slip('13:10', 'MAX', 'MEMO 401. SELL HALF. PLEASE. This one is not about the kettle.', 360, 7.3, 2.3),
  slip('14:00', 'B.', 'Has anybody upstairs actually read page nine?', 500, -7.6, 1.6),
  slip('15:30', 'THE BANK', 'We lent you 30 for every 1 of yours. We would like it back by the close. Today.', 660, 6.0, -3.5),
  slip('16:40', 'TERMINAL 7', 'WHEAT 102.4. NO CHANGE. NO CHANGE. NO CHANGE.', 850, -4.0, -3.4),
  slip('16:55', 'JAK', 'SELL wheat at 102. No bid. 100? No bid. 98? Hello?', 1050, 4.2, .2),
  slip('16:57', 'LEN, CLERK', 'Red phone. Man asked how we are doing. Told him never better! He rang off.', 1300, -2.4, 4.0),
  slip('22:15', 'MOIRA, RUNNER', "Vega's 30 years cake fell over. The little girl did warn us. Back hurts. Sitting down.", 1550, 6.7, 4.4),
  slip('01:58', 'VEGA', "Red phone again. Same man. Asked what it's all worth. Told him I don't know. He is still on the line.", 1850, -4.2, 1.6),
  slip('01:59', 'VEGA', 'SOLD to the man on the phone: 7 desks x 8 lots = 54 wheat, at 97. It pays everyone.', 2150, 1.0, 5.2),
  slip('02:00', 'VEGA', 'Closing bell NOT rung. Clapper missing. This floor is open until further notice.', 2500, -7.2, -2.9),
  slip('NO TIME', 'B.', 'To whoever finds these. We each think it was our own fault. It took all of us. So did staying.', 3000, 3.0, -3.9),
].map((s, i) => ({ ...s, id: i + 1 }));
export const tickets = save => TICKETS.filter(s => dataOf(save).seen?.['slip:' + s.id]);
/** The one ticket lying on the floor just now, or null: { id, time, by, text, x, z, lines, change }. lines are ready for a chat. */
export function ticketNow(save) {
  const d = dataOf(save), s = won(d, 'lenny') ? TICKETS.find(k => !d.seen?.['slip:' + k.id]) : null; if (!s || (d.xp || 0) < s.xp) return null;
  return { ...s, lines: [`Ticket ${s.id} of ${TICKETS.length}. 9 October 1998. ${s.time === 'NO TIME' ? 'No time on it' : s.time}. Signed ${s.by}.`, s.text], get change() { const v = dataOf(save); return { seen: { ...v.seen, ['slip:' + s.id]: 1 } }; } };
}

// ---------- the post
const mail = (id, from, subject, body, when, ask = null) => ({ id, from, subject, body, when, ask });
const after = xp => d => (d.xp || 0) >= xp, has = id => d => owns(d, id), rank = n => d => (d.rank || 1) >= n;
/** ask: three choices, right: the number of the good one, why: said afterwards. skill: for the Film Room. */
const quiz = (skillKey, q, choices, right, why) => ({ skill: skillKey, q, choices, right, why });
const KEEN = 3; // coins for a right answer
export const MAIL = [
  // things you did
  mail('hello', 'PEOPLE TEAM', 'Welcome to your desk', 'Your desk is in the mop cupboard. The mop has been here longer than you, so it gets the shelf. Please do not move the mop. Enjoy your career.', d => !!d.met?.vega),
  mail('rank2', 'PEOPLE TEAM', 'Congratulations, Analyst', 'You now have half a desk. The other half is Colin. You will never meet Colin. You will only find his crumbs.', rank(2)),
  mail('rank3', 'NANA VEGA', 'Your own book', 'Junior trader. Your own book now. Write down why you did every trade BEFORE you know how it went. After, you will only write excuses. V.', rank(3)),
  mail('rank4', 'FACILITIES', 'Your four screens', 'As a Trader you get four screens. One is for prices. We have never found out what anyone does with the other three.', rank(4)),
  mail('rank5', 'CYCLE TO WORK', 'Your bicycle', 'As a Senior Trader you must own a bicycle worth more than a car, and mention it twice a meeting. It goes on the wall. It is not for riding.', rank(5)),
  mail('rank6', 'PEOPLE TEAM', 'Your office has a door', 'Head of Desk! You have an office with a door. The door must always be open. We have therefore taken the door.', rank(6)),
  mail('rank7', 'THE PARTNERS', 'Welcome', 'There are nine of us. We meet on Thursdays. Nobody knows why, and at this point it would be embarrassing to ask. Bring a biscuit.', rank(7)),
  mail('lost', 'FIRST AID', 'Regarding your face', 'Our records show that a price was too tight and hit you. Ice for the face. For the price: add up fair again, out loud. Most people skip that. Hence the ice.', d => sum(d.losses) >= 1),
  mail('losing', 'MAX DRAWDOWN', 'Three in a row. Please sit down.', 'Losing runs happen to good traders too. So ask one question. Same mistake each time? Fix it in the Film Room. Different bad luck each time? Carry on, but smaller. I enclose a plaster.', d => (d.seen?.losing || 0) >= 3),
  mail('sum56', 'LEMMA', '7 x 8', 'It is 56. Say it like this: five, six, seven, eight. 56 = 7 x 8. I have not told anyone. I told Gary. It will not happen again. (To you. It happens to everyone once.)', d => filmOf(d).some(f => /\b(7\s*x\s*8|8\s*x\s*7)\b/.test(f.q))),
  mail('cone', 'CAR PARK', 'MISSING: one cone', 'Somebody has bought our traffic cone. It was there for a reason. The reason was a hole. If you see Keith, he is in it.', has('cone')),
  mail('loaf', 'GARY', 'your hat', 'coo. nice hat. how much. no reason. is it seeded. coo.', has('loaf')),
  mail('monocle', 'OPTICIAN', 'Your one lens', 'You see half of the market twice as well. We must remind you that the other half is where the trades that hit you come from.', has('monocle')),
  mail('hivis', 'BUILDING SITE', 'Where were you today?', 'You are the only one on site with the right jacket, and we have put you in charge of a crane. Please come in on Monday.', has('hivis')),
  mail('heater', 'NANA VEGA', 'The heater', 'Somebody has mended the heater. I had two coats on, and now I have one. I am not going to make a fuss. This is the fuss. V.', has('heater')),
  mail('fish', 'THE FISH', 'Our position', 'One of us is long, and one of us is short. Together we have no risk, no profit, and a small castle. We have never been happier.', has('fishtank')),
  mail('snack', 'THE CANTEEN', 'Is everything all right?', 'You have eaten five things from the machine. The machine rang us. It was proud, but it was also worried.', d => of(d, 'vending').snacks >= 5),
  mail('zoo', 'COMPLIANCE', 'Animals at your desk', 'We count at least six animals on your desk. Policy allows one, and it must be a metaphor. We will look the other way for a sausage dog.', d => collected(d).length >= 6),
  mail('rich', 'MOON MOE', 'you have 200 coins??', 'bro. BRO. put it all on one thing. ... ok no. River is reading this over my shoulder. put a FIFTH on one thing, and only if the odds are good. she says to say hi', d => d.coins >= 200),
  mail('broke', 'EXPENSES', 'Your balance', 'You have no coins and at least three hats, robes or repairs. We call this being fully invested. It sounds better.', d => d.coins < 5 && Object.keys(of(d, 'vending').own || {}).length >= 3),
  mail('repairs', 'THE LANDLORD', 'You are mending my building', 'Three things in that gym now work. This has never happened, and I do not know what to charge for it. Please break something so I can think.', d => mended(d).length >= 3),
  mail('statue', 'THE ENGRAVER', 'About the name', 'Sorry about the plate. I can change it for 380 coins, or you could change your name for free. Mick is a good name. My uncle is a Mick.', has('statue')),
  mail('disco', 'THE LANDLORD', 'The floor is flashing', 'You have put a disco under a boxing ring. I looked in my contract for a rule about that, and there is one now.', has('disco')),
  mail('fruit', 'RIVER', 'That machine', 'Count the ways. Three reels of four fruits is 64. Do it on paper once and you will never have to guess again. Then look at the jackpot each night, and only pull when it is big enough.', has('fruit')),
  mail('coffee', 'NANA VEGA', 'The queue', 'There is a queue in my gym. For coffee. In my day a queue meant somebody had a good price. I had two cups. V.', has('coffee')),
  mail('film', 'THE FILM ROOM', 'Ten reels', 'Ten of your mistakes are now in our collection. Critics call them "moving" and "about fractions". Ten minutes a night clears them faster than you would think.', d => filmOf(d).length >= 10),
  mail('grade', 'LENNY LIFT', 'An S!!', 'I heard you got an S! I told everyone I trained you. I told them you were my idea. Technically I told them I was your dad. Lunch?', d => Object.values(d.best || {}).includes('S')),
  mail('late', 'PEOPLE TEAM', 'Your wellbeing', 'You have trained three nights running. Our wellbeing advice is to go to bed. Sums done tired are practice. Sums done after sleep are faster. Before an interview, choose the sleep.', d => of(d, 'goals').longest >= 3),
  mail('phone', 'EXTENSION 000', '(no subject)', 'You picked up. Most do not. Bring your own chalk.', d => !!of(d, 'basement').visits),
  mail('roof', 'HEALTH AND SAFETY', 'The fire escape', 'The fire escape is for escaping fire. It is not for auctions, however well they are run. Also, one of the bidders has filed a complaint about you. In crumbs.', d => !!of(d, 'roof').visits),
  mail('whale1', 'THE WHALE', 'a small order', 'You will have noticed me by the ring. Do not be alarmed. I am only here for something tiny. It is always tiny.', rank(4)),
  mail('whale2', 'THE WHALE', 'Well.', 'You beat me. I have rung this building three times in my life. The first time a boy lied to me. The second time a woman told me the truth. The third time was to ask your name.', d => won(d, 'whale') >= 1),
  mail('lemma', "LEMMA'S MUM", 'Thank you', 'She came home and said that she lost. She was smiling. We have never seen that before, and we took a photo. She says it is your fault. Come for tea.', d => !!of(d, 'jaw').beaten?.lemma),
  mail('bill', 'ELECTRIC COMPANY', 'Account: VERY VAGUE LTD', 'Dear Mr Lift. Thank you for payment number 338. You always write a message with it. This month it said: "Still here. Is he?" We are an electric company, but we do hope so.', d => read(d, 'lenny', 4)),
  mail('rang', 'LENNY LIFT', 'he RANG BACK?', 'Moe just told me. He rang back! Vega told him she did not know, and he STAYED. All these years! I have been sat in the stairwell. I am fine. I am going to pay for it anyway. I like the lights.', d => read(d, 'lenny', 4) && read(d, 'moe', 4)),
  mail('dinner', 'MAX AND CASS', 'You are invited', 'Dinner, Friday. Chance of rain 40%, chance of soup 90%, chance that Max brings a fire blanket 100%. He says you are the reason he asked. She says it might be fine.', d => read(d, 'cass', 4)),
  mail('pies', 'NANA VEGA', 'Mince pies', 'You might have TOLD me the man hates mince pies. Twenty-eight years. He has been feeding them to the pigeon. Seven pigeons, apparently. I do not want to talk about it. V.', d => read(d, 'bidwell', 4) && read(d, 'vega', 3)),
  mail('all', 'EVERYONE', 'About the bell', 'We had a vote. Nobody wants it rung. So it is still that Friday, and you were here for it, which makes you one of the old lot. Same time tomorrow. Which is also today.', d => PEOPLE.every(k => read(d, k, 4))),
  // things that just turn up. The number is the XP by which they arrive
  mail('fridge', 'PRIYA, 3RD FLOOR', 'The fridge', 'Somebody ate my yoghurt. It had my name on it. It had my name on it TWICE. I have put a price on information: I bid 2 biscuits, I offer nothing.', after(40)),
  mail('lift', 'FACILITIES', 'The lift', 'The lift works half the time, at random. You press the button three times a day. We think that is plenty. Is it?', after(90),
    quiz('prob', 'The lift works half the time. Three tries. What is the chance that it works at least once?', ['1 in 2', '3 in 4', '7 in 8'], 2, 'It fails all three times with chance 1/2 x 1/2 x 1/2 = 1/8. So 1 - 1/8 = 7/8. "At least once" means: work out never.')),
  mail('talk', 'NANA VEGA', 'Interviews, part one', 'They cannot mark what they cannot hear. Say the sum out loud as you go. If you slip, they will often stop you, and that is worth more than being silent and wrong. V.', after(130)),
  mail('budget', 'FINANCE', 'Good news about the budget', 'In spring we cut the biscuit budget by 20%. We have now raised it by 20%. So everything is back to normal. Please stop writing to us.', after(180),
    quiz('mental', 'Down 20%, then up 20%. Where is the biscuit budget?', ['Back where it was', '4% lower', '4% higher'], 1, '100 goes to 80. Then 20% of 80 is only 16, so 96. The second 20% is a slice of a smaller cake.')),
  mail('printer', 'THE PRINTER', 'PC LOAD LETTER', 'I am out of cyan. You are printing in black. I do not care. This is not about the printing. It has never been about the printing.', after(230)),
  mail('password', 'IT SUPPORT', 'Your password has expired', 'Your new password must be a prime number between 90 and 100. There is only one, so please do not tell anyone what it is. Everyone has the same one.', after(280),
    quiz('mental', 'Which of these is a prime number?', ['91', '93', '97'], 2, '91 = 7 x 13 and 93 = 3 x 31. 97 has nothing: try 2, 3, 5 and 7, and stop, because 11 x 11 is already past 97.')),
  mail('why', 'NANA VEGA', 'Interviews, part two', 'They will ask why you want to trade. "Money" is honest, but everyone has that one. Tell them about a time you were wrong, and how you found out quickly. V.', after(340)),
  mail('raffle', 'SOCIAL COMMITTEE', 'Christmas raffle!', '100 tickets, 2 pounds each. One prize: a hamper worth 150 pounds. All sold last year! Nobody on the trading desk bought one. Snobs.', after(400),
    quiz('prob', '100 tickets at 2 pounds, one prize worth 150. What is one ticket worth?', ['1.50. Not for the money', '2. A fair game', '1.50, so buy lots'], 0, '150 / 100 = 1.50 a ticket, and it costs 2. Buying more does not help: ten bad bets are one big bad bet.')),
  mail('synergy', 'STRATEGY', 'Going forward', 'We are moving from a solutions mindset to a mindset solution. Your part in this is to nod. There is a second meeting, for people who nodded too early.', after(460)),
  mail('hands', 'PEOPLE TEAM', 'Meet and greet', 'Ten of us are meeting on Monday. Everyone will shake hands with everyone else, once. HR has given us six minutes, and needs to know how many shakes that is.', after(530),
    quiz('mental', 'Ten people all shake hands once with each other. How many handshakes?', ['45', '90', '100'], 0, 'Each of the 10 shakes 9 hands, which is 90. But that counts every shake twice, once from each side: 45.')),
  mail('survey', 'PEOPLE TEAM', 'Staff survey results', '100% of people who filled in the survey like filling in surveys. We are delighted. Two people replied. (Ask who is missing. It is usually the interesting ones.)', after(600)),
  mail('uptime', 'IT SUPPORT', '99% uptime!', 'Proud to say that the servers were up 99% of the year. We are getting a banner. Dot asked how many days that leaves. We said that she was being negative.', after(680),
    quiz('mental', 'Up 99% of the year. About how many days was it down?', ['Less than 1', 'About 4', 'About 10'], 1, '1% of 365 is 3.65 days. Always turn a percentage back into real things. 99% sounds perfect until it is four days.')),
  mail('booking', 'DESK BOOKING', 'Your desk was not booked', 'You sat at your own desk on Tuesday without booking it. It had been booked by a coat. Please say sorry to the coat.', after(760)),
  mail('chairs', 'A CLIENT', 'Quick one', 'Make me a market in the number of chairs on your floor. I will wait. You think it is about 40, and you would be surprised if it was more than 5 out.', after(850),
    quiz('market', 'You think there are about 40 chairs, give or take 5. What do you say?', ['Exactly 40', '35 at 45', '"I need to count them"'], 1, 'Two prices with your best guess in the middle, and a width that matches how unsure you are. Tighten up when you learn more.')),
  mail('reply', 'ALL STAFF', 'Re: Re: Re: Re: Please stop', 'PLEASE can people stop replying to everyone. (412 people replied to say that they agree. Colin replied by accident with a photo of a sandwich. It was the best one.)', after(950)),
  mail('heads', 'MOON MOE', 'coin is DUE', 'flipped five heads in a row!! same coin as always, nothing funny about it. so tails is DUE right?? quick, before I do something', after(1050),
    quiz('prob', 'A fair coin has landed heads five times. What is the chance of tails next?', ['More than half', 'Exactly half', 'Less than half'], 1, 'The coin has no memory. If you had NOT known it was fair, five heads would hint at a bent coin, and then heads is the better bet.')),
  mail('drill', 'FIRE WARDEN', 'Fire drill results', 'Four hundred people, one door. It took nineteen minutes. In the drill before that, everybody was calm, and it took two. Please remember that the door does not get smaller. The hurry gets bigger.', after(1180)),
  mail('alarm', 'COMPLIANCE', 'The alarm is ringing', 'Our new alarm catches every rogue trade. It rings by mistake for only 1 honest trade in 100. About 1 trade in 1000 is rogue. It is ringing NOW. We have locked Colin in a cupboard.', after(1320),
    quiz('stats', '1 trade in 1000 is rogue. It rings for all of those, and 1 honest one in 100. A rogue?', ['Almost certainly', 'About half and half', 'About 1 in 11'], 2, 'Take 1000 trades: 1 rogue rings, and about 10 honest ones ring too. So it is 1 out of 11. Say sorry to Colin.')),
  mail('stuck', 'NANA VEGA', 'Interviews, part three', 'You will get one you cannot do. Everyone does. It is on purpose. Here is a practice one. V.', after(1480),
    quiz('market', 'The interviewer asks something you have no idea about. Best move?', ['Guess, with confidence', 'Go quiet and think hard', 'Say so, then try a small case'], 2, '"I don\'t know yet. Let me try it with two dice first." Then think out loud. They are hiring how you think, not what you remember.')),
  mail('values', 'BRANDING', 'Our new values', 'Our values are now Integrity, Boldness, and Cheese. We are aware of the third one. It has been carved into the lobby. We are asking everybody to be bold about it.', after(1650)),
  mail('kelly', 'RIVER', 'A coin for you', "Somebody offers you a coin that lands your way 60% of the time. Even money, as many goes as you like. Don't answer the way Moe did.", after(1850),
    quiz('bets', 'You win an even-money bet 60% of the time. How much of your money goes on each go?', ['All of it', 'About a fifth', 'Half of it'], 1, 'Kelly says: chance of winning minus chance of losing. 0.6 - 0.4 = 0.2, a fifth. Above two fifths, you shrink even though you have the edge.')),
  mail('timesheet', 'TIMESHEETS', 'Hours missing', 'You have not said what you did between 2:00 and 2:00. The clock says that no time passed. We say that you still owe us a timesheet.', after(2050)),
  mail('birthday', 'SOCIAL COMMITTEE', 'One cake or two?', 'There are 23 people on this floor. We only order a second cake if two people share a birthday. Finance says that will never happen, so we have ordered one.', after(2300),
    quiz('prob', '23 people. About how likely is it that two share a birthday?', ['6%', '25%', '50%'], 2, 'It is about pairs, not people. 23 people make 253 pairs, and each pair has a 1 in 365 chance. That adds up to about half. Order two.')),
  mail('biscuit', 'JACK', 'last biscuit', 'WE ROLL TWO DICE FOR THE LAST BISCUIT. YOU PICK A TOTAL. I HAVE ALREADY PICKED 6. SORRY FOR SHOUTING. I AM TYPING WITH MY FISTS.', after(2600),
    quiz('prob', 'Jack has picked 6. Which total should you pick?', ['7', '8', '12'], 0, '7 can happen 6 ways out of 36. 6 and 8 can happen 5 ways each, and 12 only one way. Middle totals have more ways.')),
  mail('offer', 'SOMEBODY ELSE', 'A job', 'We are a much bigger firm with a much nicer kitchen. We have seen your numbers. Name your price. (Name two. That will impress them.)', after(2900)),
];
const letter = id => MAIL.find(m => m.id === id), arrived = (d, id) => d.seen?.['mail:' + id];
/** The post that has arrived, newest first. fresh: not opened yet. solved: 'right', 'wrong' or null. */
export function inbox(save) {
  const d = dataOf(save), mark = { 1: 'right', 2: 'wrong' };
  return MAIL.filter(m => arrived(d, m.id)).sort((a, b) => arrived(d, b.id) - arrived(d, a.id)).map(m => ({ ...m, fresh: !d.seen['read:' + m.id], solved: mark[d.seen['solved:' + m.id]] || null }));
}
export const unread = save => inbox(save).filter(m => m.fresh).length;
/** Deliver what is due: at most `most` letters a call, the things you did first. Call on the way back to the hall. { change, fresh } or null. */
export function post(save, most = 2) {
  const d = dataOf(save), due = MAIL.filter(m => !arrived(d, m.id) && m.when(d)).slice(0, most); if (!due.length) return null;
  const n = MAIL.filter(m => arrived(d, m.id)).length;
  return { fresh: due, change: { seen: { ...d.seen, ...Object.fromEntries(due.map((m, i) => ['mail:' + m.id, n + due.length - i])) } } };
}
export const opened = (save, id) => ({ seen: { ...dataOf(save).seen, ['read:' + id]: 1 } });
/** Answer the question in a letter, once. { right, why, coins, change, miss }. miss is ready for ctx.miss, or null. */
export function solve(save, id, choice) {
  const d = dataOf(save), q = letter(id)?.ask; if (!q || d.seen?.['solved:' + id]) return null;
  const right = choice === q.right, coins = right ? KEEN : 0;
  return { right, why: q.why, coins, change: { coins: (d.coins || 0) + coins, seen: { ...d.seen, ['solved:' + id]: right ? 1 : 2 } }, miss: right ? null : { skill: q.skill, q: q.q, yours: q.choices[choice], right: q.choices[q.right], why: q.why } };
}
/** Keeps count of fights lost in a row (for Max's letter). Call with every result: a change to save, or null. */
export function counted(save, screen, result) {
  const d = dataOf(save), was = d.seen?.losing || 0; if (!['fight', 'jaw'].includes(screen) || !result) return null;
  const lost = result.winner === 'them' || result.won === false, win = result.winner === 'you' || result.won === true, now = lost ? was + 1 : win ? 0 : was;
  if (now === was) return null; const seen = { ...d.seen, losing: now }; if (!now) delete seen.losing; return { seen };
}

/** Your desk at each job, 1 to 7. */
export const DESKS = [
  ['THE MOP CUPBOARD', 'Laptop, bucket, dream.'], ['HALF A DESK', 'The other half is Colin.'], ['A WHOLE DESK', 'With a phone. It rings, and it is always for Colin.'], ['FOUR SCREENS', 'One of them is useful.'],
  ['SIX SCREENS AND A BIKE', 'The bike has never been outside.'], ['AN OFFICE', 'The door is always open. They took the door.'], ["A PARTNER'S DESK", 'You cannot reach the other side. Nobody has asked you to.'],
];
