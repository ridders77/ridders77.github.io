/* Every word the game speaks. The country, its firms and its people are invented. */
const NEWS = {
  oil:     { title: 'Oil price doubles overnight', body: 'Fighting abroad has cut supply. Petrol, heating and bread all get dearer, and families have less left to spend on anything else. Your rate can\'t make more oil. It can stop people deciding that prices will keep climbing for good.',
             over: 'Oil is falling back at last', late: 'Oil is still dear. Your staff thought this would be over by now' },
  port:    { title: 'Storm shuts the port', body: 'Ships are queueing outside the harbour and shelves are thinning out. What there is costs more. Nobody can say how long the repairs will take.',
             over: 'The port is open again and prices are easing', late: 'The port is still shut. Repairs are taking longer than your staff expected' },
  pay:     { title: 'Dockers win a 9% pay rise', body: 'Other unions want the same. Higher pay helps workers keep up, but firms are already raising prices to cover it, and that gives everyone a reason to ask again next year.',
             over: 'Pay deals are getting smaller', late: 'Another big pay deal. The wage round is lasting longer than your staff expected' },
  boom:    { title: 'House prices are flying', body: 'Everyone wants to buy, build and borrow. Jobs are easy to find and shops are full. It feels wonderful, which is what makes it hard to be the one who slows it down.',
             over: 'The housing rush is cooling', late: 'Still booming. The rush has outlasted your staff\'s forecast' },
  slump:   { title: 'Calder\'s biggest customer stops buying', body: 'The large country next door has gone into recession. Export orders have vanished and factories are cutting shifts.',
             over: 'Orders from abroad are picking up', late: 'Still no orders from abroad. The slump next door is lasting longer than your staff expected' },
  machine: { title: 'New machines halve factory costs', body: 'Things are cheaper to make, so prices are slowing without anyone losing out. Not every surprise is a bad one, but inflation can end up below the goal too.',
             over: 'The savings from the new machines are fading', late: 'Costs are still falling faster than your staff expected' },
  debts:   { title: 'New governor inherits a slump', body: 'After a property crash, families are paying off debts and hardly spending. The interest rate is already almost at zero, so there is very little left to cut. Under the rate you will find another tool: buying bonds.',
             over: 'Families have paid down their debts and are spending again' },
  run:     { title: 'Queues outside Calder Savings', body: 'A rumour says the bank has lost money on bad loans. It has enough to pay everyone in time, but not all today, and the queue goes round the block. If it falls, people may start queueing at the others. The board wants your answer now.',
             ask: 'What do you do?', choices: [
      ['lend', 'Lend it cash, at a stiff price', 'Against good security, until the queue goes home.'],
      ['wait', 'Let it fail', 'Banks that take bad risks should pay for them.'],
      ['print', 'Promise to cover every loss', 'Whatever it costs, with no conditions.']],
             after: { lend: ['The queue goes home', 'Calder Savings paid everyone who asked, then paid you back. Lending is a little tighter than before.'],
                      wait: ['Calder Savings has closed its doors', 'Other banks are hoarding cash and refusing loans. Shops and builders are feeling it.'],
                      print: ['Calm, at a price', 'The queue has gone, but people wonder what else you would pay for. Trust in the bank slipped.'] } },
  votes:   { title: 'Minister wants a cut before the election', body: 'The government is already handing out tax cuts. Now the finance minister has rung to say how helpful it would be if you promised to keep borrowing cheap until polling day.',
             ask: 'What do you say?', choices: [
      ['refuse', 'Politely refuse', 'The bank sets rates to hit its goal. That is the point of it.'],
      ['agree', 'Give a quiet promise', 'It keeps the peace. Word may get out.']],
             after: { refuse: ['Governor stands firm', 'The minister is cross. Everyone else trusts the bank a little more.'],
                      agree: ['Phone call leaks', 'The papers have the whole story. Trust in the bank has dropped sharply, so people now expect higher prices.'] } },
};

const START_CARDS = {
  quiet: { name: 'A quiet start', line: 'Prices are rising a little too fast. Start here if this is new to you.', paper: ['New governor starts today', 'You run the Bank of Calder. You have four years and one main tool: the interest rate.'] },
  fire:  { name: 'Prices on fire', line: 'Inflation is above 7% and people have stopped believing the bank.', paper: ['Bread up again as new governor arrives', 'Inflation is 7.4% and people have learned to expect it. Bringing it down will cost jobs. Taking too long will cost trust, which makes the job harder still.'] },
  zero:  { name: 'Stuck at zero', line: 'A slump, with the rate almost as low as it can go.', paper: null },
};

const pct = (x, d = 1) => (Math.abs(x) < .05 && d === 1 ? 0 : x).toFixed(d).replace('-', '\u2212') + '%';
const signed = (x, d = 1) => (x >= 0 ? '+' : '\u2212') + Math.abs(x).toFixed(d) + '%';
const pick = (list, n) => list[n % list.length];

/* The ordinary month's headline, from what the numbers are doing. s = now, b = three months ago. */
function headline(s, b, m) {
  const dp = s.prices - b.prices, du = s.jobless - b.jobless, loaf = s.loaf.toFixed(2);
  if (s.prices > 6) return dp < -.3 ? pick(['Prices still jumping, but by less each month', 'Shoppers dare to hope the worst is over'], m) : pick([`A loaf now costs ${loaf} crowns`, 'Shops change price tags twice a week', 'Savers watch their money melt'], m);
  if (s.jobless > 7) return du > .1 ? pick(['Another factory closes', 'Job centre queue reaches the corner'], m) : pick(['Hiring is slowly coming back', 'The job centre queue is a little shorter'], m);
  if (s.prices < 0) return pick(['Prices are falling, so shoppers wait for cheaper', 'Shops cut prices and still can\'t sell'], m);
  if (du > .25) return pick(['Builders lay off workers', 'Shops cut hours as customers stay home', 'Fewer jobs in the window this month'], m);
  if (dp > .4) return pick([`Loaf hits ${loaf} crowns`, 'Rents and bills climb together', 'Cafes put their prices up again'], m);
  if (dp < -.4) return pick(['Price rises are slowing', `Loaf steady at ${loaf} crowns`, 'Shoppers notice prices calming down'], m);
  if (s.jobless < 3.8) return pick(['Firms can\'t find staff', 'Cafes offer a bonus just to turn up', 'Everyone who wants a job has two offers'], m);
  if (du < -.2) return pick(['Hiring picks up', 'Shops are taking people on again'], m);
  if (Math.abs(s.prices - 2) < .4 && s.jobless < 5) return pick(['A dull month, which is the best kind', 'Economy so calm the papers lead with a lost cat', 'Nobody mentions the governor at dinner'], m);
  return s.prices > 2.4 ? pick(['Prices still rising a bit too fast', `A loaf costs ${loaf} crowns`, 'Shoppers grumble at the till'], m) : pick(['A slow month on the high street', 'Shops quiet, prices quiet', 'Business is steady'], m);
}

function marketLine(s, move) {
  const exp = s.expectedMove, did = move > 0 ? `You raised by ${move.toFixed(2)}` : move < 0 ? `You cut by ${(-move).toFixed(2)}` : 'You held';
  const w = exp > 0 ? `a rise of ${exp.toFixed(2)}` : exp < 0 ? `a cut of ${(-exp).toFixed(2)}` : 'no change';
  return `${did}. ${Math.abs(move - exp) < .01 ? 'Traders expected that.' : `Traders had expected ${w}.`} Shares ${signed(s.sharesMove)}, the crown ${signed(s.crownMove)}.`;
}

/* What the two advisers say. move = what they would do, f = the forecast a year out if the rate is held. */
function talonSays(move, s, f, m) {
  const p = pct(f.prices);
  if (move >= .75 && s.prices > 4) return pick([`Go up, and go up hard. Hold, and inflation is ${p} in a year.`, `Every month we wait, people get used to it. Raise by a lot.`], m);
  if (move > 0) return pick([`I'd nudge it up. Hold, and inflation is ${p} in a year. The goal is 2%.`, `A small rise now saves a big one later.`], m);
  if (move === 0) return pick([`Hold. We are on course.`, `Leave it alone. The last moves are still working through.`], m);
  return f.prices < 1.5 ? pick([`Even I would cut. Inflation is heading for ${p}, and too low is a miss as well.`, `Cut. Yes, I said cut.`], m) : pick([`You can ease off now. Slowly.`, `The fight is nearly won. Trim it a little.`], m);
}
function oliveSays(move, s, f, m) {
  const u = pct(f.jobless);
  if (move <= -.75) return pick([`Cut, and cut a lot. Hold, and ${u} are out of work in a year.`, `Those are people in that queue. Cut now.`], m);
  if (move < 0) return pick([`I'd bring it down a bit. Hold, and unemployment is ${u} in a year.`, `Borrowing is dear enough. Ease off.`], m);
  if (move === 0) return pick([`Hold. A rise now would show up as lost jobs next year.`, `Wait and see. Rates take most of a year to bite.`], m);
  return move >= .75 ? pick([`I hate to say it, but raise. Runaway prices hurt the poorest most.`, `Raise, and quickly, so it can be over sooner.`], m) : pick([`A small rise is fair. Jobs can take it.`, `Fine, go up a little. No more than that.`], m);
}

const GLOSSARY = [
  ['Interest rate', 'What it costs to borrow money and what you earn for saving it. When it goes up, people and firms borrow and spend less.'],
  ['Inflation', 'How fast prices are rising. At 2% a year, a loaf that cost 2.00 now costs 2.04. Many central banks aim for 2%.'],
  ['Unemployment', 'The share of people who want a job and can\'t find one. It never reaches zero, because people are always between jobs. In Calder about 4.5% is healthy.'],
  ['Trust in the bank', 'If people believe inflation will come back to 2%, they set prices and ask for pay with 2% in mind, and it does. Lose that and you need much higher rates to do the same job. Economists call it credibility.'],
  ['The lag', 'A rate change reaches jobs within months and prices more slowly. You are always steering by where things will be in a year.'],
  ['Saying what comes next', 'If traders think a rise is coming, borrowing gets dearer at once, before you do anything. It only works while people believe you. The real name is forward guidance.'],
  ['Buying bonds', 'With the rate at zero, the bank can create money and buy government debt, which pulls down longer-term borrowing costs. The real name is quantitative easing, or QE.'],
  ['Hawk and dove', 'Real nicknames. Hawks worry most about inflation, doves worry most about jobs.'],
  ['The standard rule', 'A formula John Taylor published in 1993. Start from a neutral rate, add more than one point for each point of extra inflation, and add half a point for each point the economy runs hot.'],
];
if (typeof module !== 'undefined') module.exports = { NEWS, GLOSSARY, headline, marketLine, talonSays, oliveSays, START_CARDS };
