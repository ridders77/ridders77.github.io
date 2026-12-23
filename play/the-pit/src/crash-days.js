// THE DAYS OF THE CRASH ROOM: only data, no drawing and no sums. A day is a list of prices (ticks) and a script (beats).
// To add another day: copy the shape of BLACK_MONDAY, put it in DAYS, and give the room its id. Everything marked real comes from the
// published sources in `sources`. Everything marked made is invented and the room says so on the screen.

/** One line of the price table. fut and index are index points, shut is how many of the 500 shares are not trading, fresh is the index
 *  put right for shares that had not opened. null means we do not have it (or the pit was shut): it is never filled in. */
const tick = (id, day, clock, shut, index, fresh, fut) => ({ id, day, clock, shut, index, fresh, fut });
const MON = 'MON 19 OCT', TUE = 'TUE 20 OCT';

export const BLACK_MONDAY = {
  id: 'monday87', title: 'BLACK MONDAY', when: '19 and 20 October 1987', zone: 'NEW YORK TIME', pit: 'DEC S&P FUTURES',
  point: 500, stake: 100000, margin: { [MON]: 10000, [TUE]: 20000 },
  ticks: [
    tick('FRI', 'FRI 16 OCT', 'CLOSE', null, 282.70, null, 282), // futures: "slightly over 282"
    tick('M1000', MON, '10:00', 95, 273.17, 259.88, 261.5), tick('M1030', MON, '10:30', 73, 265.77, 254.21, 253), tick('M1100', MON, '11:00', 37, 258.38, 254.41, 263),
    tick('M1130', MON, '11:30', 12, 263.85, 263.33, 265.5), tick('M1200', MON, '12:00', 6, 265.28, 264.93, 257), tick('M1230', MON, '12:30', 2, 259.89, 259.71, 254.5),
    tick('M1300', MON, '1:00', 2, 257.17, 256.99, 254), tick('M1330', MON, '1:30', 0, 255.70, 255.70, 235), tick('M1400', MON, '2:00', 0, 247, 247, 227),
    tick('M1430', MON, '2:30', 0, 245, 245, 233), tick('M1500', MON, '3:00', 0, 243.93, 243.93, 226), tick('M1530', MON, '3:30', 1, 235.78, 235.77, 226),
    tick('M1600', MON, '4:00', 2, 225.41, 225.45, 219), tick('MCLOSE', MON, '4:15', null, 224.84, null, 201.5),
    tick('TOPEN', TUE, 'OPEN', null, null, null, 223), tick('T1000', TUE, '10:00', 52, 238.26, 247.01, 238), tick('T1030', TUE, '10:30', 19, 245.16, 245.35, 228),
    tick('T1100', TUE, '11:00', 15, 238.14, 237.33, 209), tick('T1130', TUE, '11:30', 38, 223.78, 222.21, 192), tick('T1200', TUE, '12:00', 63, 221.39, 219.84, null),
    tick('T1230', TUE, '12:30', 77, 216.64, 215.09, null), tick('T1300', TUE, '1:00', 57, 228.39, 227.64, null), tick('T1330', TUE, '1:30', 33, 225.87, 225.88, 207),
    tick('T1400', TUE, '2:00', 23, 225.22, 225.18, 214), tick('T1430', TUE, '2:30', 17, 227.95, 227.89, 219.5), tick('T1500', TUE, '3:00', 10, 236.13, 236.06, 221),
    tick('T1530', TUE, '3:30', 3, 240.20, 240.18, 225.5), tick('T1600', TUE, '4:00', 1, 237.74, 237.74, 218.5),
  ],
  insurance: { run: 60, fall: 10, sell: 20, done: 4, at: 282 }, // billions of dollars and per cent, as they stood on Friday night

  // who walks up. Every one of them is made up. sells: always, never, or null for either way. reach: how far from the board they will still trade, in biggest moves
  customers: {
    rule: { name: 'A RULE-FOLLOWER', line: 'Must sell, and in a hurry.', sells: true, reach: 1 },
    hunter: { name: 'A BARGAIN HUNTER', line: 'He buys, but not at silly prices.', sells: false, reach: .5 },
    fund: { name: 'A SCARED FUND', line: "Won't say if it is buying or selling.", sells: null, reach: .75 },
  },

  // at: the tick the beat starts on. to: the tick that tells you how it went. news: real, one line, only what was known by then. src: letters below.
  // say: Vega, looking back (made up). later: what only came out afterwards.
  beats: [
    { id: 'rule', kind: 'rule', at: 'FRI', news: 'Monday, before the open: almost $500 million of sell orders are waiting.', src: 'B',
      say: ["The board still shows Friday. An INDEX is one number for many shares: this one, the S&P, covers 500. A FUTURE is a deal made now on what that number will be later.", "A futures contract pays $500 for every point. Near 282, one contract stands for 282 x $500 = $141,000 of shares.", "The whole pit was whispering about PORTFOLIO INSURANCE: a rule big funds follow. Prices fall, so sell some. Do the sum with me."] },
    { id: 'gap1', kind: 'gap', at: 'M1000', news: '95 of the 500 shares have not opened yet.', src: 'T', say: ["The index says 273.17, the futures 261.5. They should be almost the same. So a lad shouts FREE MONEY: sell the dear one, buy the cheap one, wait for them to meet."], real: false,
      looks: [{ name: 'SHARES OPEN?', big: '95 SHUT', line: '30% of the index by value.', src: 'T, C' }, { name: 'LAST TRADE?', big: 'FRIDAY', line: "Counted at Friday's price.", src: 'C, B' }, { name: 'ORDER TIME?', big: 'WAITING', line: 'Opens at a new price.', src: 'B' }],
      picks: [{ id: 'stale', text: 'Leave it. The index is out of date.', ok: true }, { id: 'grab', text: 'Grab it: sell shares, buy futures.', why: "You sell at the price a share OPENS at, not Friday's. They opened far lower, and the profit was gone." }, { id: 'all', text: 'The futures are wrong. Buy all I can.', why: 'The futures were the fresh price. The index was the slow one.' }],
      why: 'Worked out later with fresh prices, the index was 259.88. The futures, at 261.5, were already ABOVE it. No gap at all.', later: 'Those who grabbed it rushed to buy futures back, and futures jumped by 11:00.' },
    { id: 'q1', kind: 'quote', at: 'M1030', to: 'M1100', who: 'rule', news: '73 shares are still shut, so part of the index is still old.', src: 'T',
      say: ["MARGIN is a deposit the clearing clerk holds: $10,000 a contract. If your account falls under it he CLOSES YOU OUT: he ends all your trades on the spot.", "The worst half hour so far: 8.5 points, or $4,250 a contract. Plus $10,000 is $14,250 behind each. $100,000 / $14,250 = 7, the very most. Take about half: 4.", "My card still says 1 wide, for 10. That was for calm days. Today go between half a worst move and a whole one wide: here, 4.5 to 8.5."] },
    { id: 'q2', kind: 'quote', at: 'M1130', to: 'M1200', who: 'hunter', news: 'Futures are back above the index. Traders have been rushing to buy them back.', src: 'B',
      say: ["LONG means you've bought more than you sold. SHORT is the other way. Holding some? LEAN: slide both prices a point or two, so the next customer takes them off you.", "Long: slide down, so buyers come. Short: slide up. Holding none: sit in the middle, or you're only guessing."] },
    { id: 'q3', kind: 'quote', at: 'M1300', to: 'M1330', who: 'fund', news: 'Prices have been falling since 11:40. Funds on the rule are selling.', src: 'B',
      say: ["The last half hour only moved half a point. Quiet, isn't it? Don't price the last half hour. Price the worst one you've seen."], after: 'Just after 1:00 a remark was reported: a trading halt was possible.', afterSrc: 'B, C' },
    { id: 'gap2', kind: 'gap', at: 'M1400', news: 'Every share is open. The machine that sends share orders is running late.', src: 'T, B', say: ['Here it is again. Index 247, futures 227. You know this one, do you? Look before you leap.'], real: true,
      looks: [{ name: 'SHARES OPEN?', big: '0 SHUT', line: 'All are trading.', src: 'T' }, { name: 'LAST TRADE?', big: 'JUST NOW', line: 'Prices are fresh.', src: 'T' }, { name: 'ORDER TIME?', big: 'LATE', line: 'Sent now, sold much later.', src: 'B' }],
      picks: [{ id: 'cannot', text: "Real, but I can't sell shares in time.", ok: true }, { id: 'stale', text: 'Not real. The index is out of date again.', why: 'That was this morning. Now every share is open, so the index is fresh. Check each time.' }, { id: 'grab', text: 'Real, and mine. Buy futures, sell shares.', why: 'You would hold the futures at once and the shares sale would arrive late, at who knows what price.' }],
      why: 'Real, about 20 points, and hardly anyone could trade it. When the people who close gaps cannot trade, two markets come apart.', later: 'That day the printers ran up to 75 minutes behind.' },
    { id: 'q4', kind: 'quote', skipFirst: true, at: 'M1430', to: 'M1500', who: 'rule', news: 'There have been rumours that the exchange will close.', src: 'B', say: ['We learned later: the funds on the rule sold about 10,000 contracts between 11:40 and 2:00. Nobody is laughing now. And somebody still wants a price.'] },
    { id: 'night', kind: 'night', at: 'M1600', to: 'TOPEN', via: 'MCLOSE', news: 'Shares have shut. The Dow is down 508 points: 22.6% in a day.', src: 'B',
      say: ["The DOW is another index, of 30 big shares. Futures have fifteen minutes left, then a whole night with no way out. Last time, they were 20 points lower by ten."], after: 'Futures closed at 201.50, down about 29%, then opened at 223, up 10%.', afterSrc: 'B' },
    { id: 'q5', kind: 'quote', at: 'T1000', to: 'T1030', who: 'hunter', news: 'The Federal Reserve says it is ready to serve as a source of liquidity.', src: 'C',
      say: ["LIQUIDITY is how easily you can trade without shoving the price. The Fed, America's central bank, is saying: there will be money to borrow.", "And my deposit has doubled: $20,000 a contract. So work out your size again. Yesterday's number will finish you."] },
    { id: 'q6', kind: 'quote', skipFirst: true, at: 'T1100', to: 'T1130', who: 'fund', news: "The rally is over: futures are down 29 points since 10:00.", src: 'T', say: ["That's the thing nobody tells you. The second day was worse. On the first, we didn't know enough to be frightened."] },
    { id: 'halt', kind: 'halt', at: 'T1230', news: 'The futures pit has stopped trading. The options exchange has too.', src: 'B', say: ["Silence. In a futures pit. It does not stop you losing, it stops you getting OUT. So I did what I do when I'm scared: a sum."] },
    { id: 'q7', kind: 'quote', at: 'T1330', to: 'T1400', who: 'hunter', news: 'The pit is open again. Companies say they will buy their own shares.', src: 'B', say: ["Doors open. Half the jackets never came back. One more price, and then I'm going to sit on a kerb."] },
  ],
  ending: ['The Dow finished Tuesday up 102. I sat on the kerb with a cheese sandwich and I could not tell you what day it was.', "A year of my life, those two days. Now, people will ask you about them. So let's get it straight."],

  // the page that keeps the two apart
  real: ['Every price on the board', 'Every line of news', '$500 for each point', '$10,000 deposit, then double', '$60 billion on the rule', '95 shares shut at 10:00', 'The order machine, late', 'The stop on Tuesday'],
  made: ['Nana Vega, and her lunch', 'Your $100,000 account', 'Every customer', 'How wide others would go', 'Handing back for 2 points', 'The money Vega borrowed', 'The day the deposit doubled', 'Any time between the marks'],
  sources: ['T  Federal Reserve Bank of Boston, New England Economic Review, Table 2 of the paper on October 1987.', 'B  Report of the Presidential Task Force on Market Mechanisms, January 1988 (the Brady report).', 'C  Carlson, Federal Reserve Board, FEDS 2007-13.   G  GAO/GGD-88-38.   Daily closes of the index: Yahoo Finance.', 'S  SEC chairman, testimony, 4 November 1987.   Friday\'s futures close was "slightly over 282": we show 282.'],

  // TELL IT: four parts. ok: the line that goes in the answer. The others are myths or belong elsewhere, and each says why
  tell: [
    { ask: 'WHAT SET IT OFF?', tab: ['WHAT SET', 'IT OFF'], say: "The week before was bad: poor trade figures, rising interest rates, and the S&P 500 fell over 9 per cent. So on Monday the 19th of October 1987 people came in frightened.", cards: [
      { text: 'A bad week: poor trade figures, rising rates, S&P down over 9%.', ok: true }, { text: 'A war broke out over the weekend.', why: 'A myth. No war set it off. It was a bad week, then a rush for the door.' }, { text: 'A giant company went bankrupt that morning.', why: 'A myth. No bankruptcy started it. It was a bad week, then a rush for the door.' }] },
    { ask: 'WHAT MADE IT WORSE?', tab: ['WHAT MADE', 'IT WORSE'], say: "Portfolio insurance made it worse. At least 60 billion dollars of shares followed one rule: when prices fall, sell. That pushed prices down, so it said sell again. The Dow lost 22.6 per cent in a day.", cards: [
      { text: '$60 billion or more on one rule: prices fall, so sell, so they fall.', ok: true }, { text: 'Computers traded with each other at lightning speed.', why: 'A myth. The rule was slow and mostly sent by people. But it was the SAME rule.' }, { text: 'One giant trader sold everything.', why: 'A myth. No single seller did it. Many sellers were following the same rule.' }] },
    { ask: 'HOW DID THE MARKETS COME APART?', tab: ['HOW THEY', 'CAME APART'], say: "Then the markets came apart. In the morning many shares had not opened, so the index was out of date. Later the gap to the futures was real, but orders ran late and hardly anyone could trade it.", cards: [
      { text: 'Morning: an old index. Afternoon: a real gap that few could trade.', ok: true }, { text: 'The gap was free money all day, and clever traders took it.', why: 'In the morning there was no gap. In the afternoon orders ran too late.' }, { text: 'Futures and shares fell together, point for point.', why: 'They did not. By 2:00 on Monday the futures were 20 points under the index.' }] },
    { ask: 'WHAT CHANGED AFTER?', tab: ['WHAT', 'CHANGED'], say: "On Tuesday the Fed promised liquidity. Circuit breakers, which pause trading after a big fall, came in only later. There was no recession in 1988, and the old high was back by July 1989.", cards: [
      { text: 'The Fed offered liquidity. Circuit breakers came in, but later.', ok: true }, { text: 'Circuit breakers stopped the fall that afternoon.', why: 'The myth to avoid. They did not exist on the day. They came in afterwards.' }, { text: 'The market finished 1987 far below where it began.', why: 'A myth. The S&P 500 finished 1987 up about 2%.' }] },
  ],
};

export const DAYS = { monday87: BLACK_MONDAY };
