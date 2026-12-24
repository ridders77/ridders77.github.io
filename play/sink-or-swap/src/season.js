// The seasons: six matches each, what happens in them, how they look, and how points are scored.
import { rng } from './engine.js'; import { CLASSIC, CAST4 } from './bots.js';
export const POINTS = [10, 7, 5, 4, 3, 2, 1, 0];
export const SEASONS = [
  { n: 1, name: 'High Tide', tag: 'Season 1', blurb: 'Summer at the harbour.', base: 5789, matches: [
    { name: 'Opening Day', look: 'sunny', blurb: 'Two news crates. Everyone still has a job.', events: [['crate', .24], ['crate', .62]] },
    { name: 'Something in the Water', look: 'mist', blurb: 'There is a whale in the harbour and it wants shares.', events: [['crate', .16], ['whale', .42], ['crate', .78]] },
    { name: 'Lights Out', look: 'sunset', blurb: 'The power goes. The prices on every screen freeze.', events: [['crate', .2], ['blackout', .46], ['crate', .76]] },
    { name: 'Feeding Time', look: 'tropic', blurb: 'The whale is back, twice, and hungrier.', events: [['whale', .22], ['crate', .5], ['whale', .68]] },
    { name: 'Bad Wiring', look: 'neon', blurb: 'A blackout with a whale in it.', events: [['blackout', .24], ['crate', .44], ['whale', .64]] },
    { name: 'The Crash', look: 'red', blurb: 'Season finale. Hold on to something.', events: [['crate', .18], ['whale', .34], ['crash', .6]] },
  ] },
  { n: 2, name: 'Deep Freeze', tag: 'Season 2', blurb: 'The harbour has frozen over.', base: 9265, winter: true, matches: [
    { name: 'First Frost', look: 'frost', blurb: 'A gull has heard something. It is probably not true.', events: [['rumour', .26], ['crate', .62]] },
    { name: 'Fat Finger Friday', look: 'crisp', blurb: 'Somebody is about to press the wrong button.', events: [['finger', .24], ['crate', .46], ['finger', .72]] },
    { name: 'Rate Day', look: 'golden', blurb: 'The Governor speaks today. Everyone knows when. Nobody knows what.', events: [['rumour', .16], ['rate', .46], ['whale', .76]] },
    { name: 'Whiteout', look: 'whiteout', blurb: 'Snow, gossip and a whale. You can see about half of it.', events: [['whale', .2], ['rumour', .46], ['blackout', .72]] },
    { name: 'The Big Freeze', look: 'aurora', blurb: 'Trading stops dead. The news does not.', events: [['crate', .16], ['freeze', .4], ['finger', .7]] },
    { name: 'The Squeeze', look: 'abyss', blurb: 'Season finale. Something in the deep wants its shares back.', events: [['rate', .14], ['freeze', .38], ['squeeze', .6]] },
  ] },
  { n: 3, name: 'Boiling Point', tag: 'Season 3', blurb: 'The volcano is awake.', base: 11437, hot: true, matches: [
    { name: 'Hot Water', look: 'ember', blurb: 'The exchange wants a bigger cushion, and the lava is on its side.', events: [['crate', .18], ['surge', .5]] },
    { name: 'Duck Season', look: 'lagoon', blurb: 'Every duck in the harbour has to trade at the same moment. They have told everyone when.', events: [['index', .2], ['crate', .46], ['index', .7]] },
    { name: 'Bubble Trouble', look: 'candy', blurb: 'It only goes up. Until it does not.', events: [['bubble', .24], ['surge', .56], ['crate', .8]] },
    { name: 'The Offer', look: 'dusk', blurb: 'Somebody wants to buy the whole company. Probably.', events: [['offer', .22], ['whale', .5], ['offer', .74]] },
    { name: 'Pressure', look: 'ash', blurb: 'A bubble, a surge and a gull with a theory.', events: [['rumour', .14], ['bubble', .34], ['surge', .62]] },
    { name: 'The Eruption', look: 'inferno', blurb: 'Season finale. The ground is trading too.', events: [['index', .12], ['offer', .32], ['erupt', .6]] },
  ] },
  { n: 4, name: 'Blackout', tag: 'Season 4', blurb: 'The city is running out of power.', base: 15228, city: true, cast: CAST4, matches: [
    { name: 'Loose Wire', look: 'arcade', blurb: 'The screens keep stopping. The market does not.', events: [['flicker', .24], ['crate', .6]] },
    { name: 'Ghost in the Screen', look: 'drizzle', blurb: 'The price on the screen is wrong. Who checks?', events: [['ghost', .22], ['crate', .46], ['ghost', .72]] },
    { name: 'Low Battery', look: 'haze', blurb: 'Something furry is taking the plugs out.', events: [['unplug', .18], ['blackout', .44], ['unplug', .72]] },
    { name: 'The Dark Pool', look: 'midnight', blurb: 'The biggest trade of the day is happening where nobody can see it.', events: [['pool', .2], ['flicker', .46], ['pool', .74]] },
    { name: 'Rolling Cuts', look: 'downpour', blurb: 'On, off, on, wrong, on, off.', events: [['blackout', .16], ['ghost', .4], ['flicker', .66]] },
    { name: 'Total Darkness', look: 'lastlight', blurb: 'Season finale. Somebody has found the big plug.', events: [['pool', .12], ['unplug', .34], ['grid', .58]] },
  ] },
];
export const season = n => SEASONS.find(s => s.n === n) || SEASONS[0];
/** The eight bots of season n, in seat order. */
export const castOf = n => season(n).cast || CLASSIC;
/** Who has this bot's seat in season n: the bot itself, or whoever is there while it is away. */
export const seatIn = (n, id) => castOf(n).includes(id) ? id : castOf(n)[Math.max(CLASSIC.indexOf(id), CAST4.indexOf(id))];
/** When things happen in match i. The seed shifts each event a little, so no two runs line up. */
export const scriptFor = (i, seed, n = 1) => { const R = rng(seed ^ 0x77aa); return season(n).matches[i].events.map(([type, k]) => ({ type, at: Math.round((k + (R() - .5) * .05) * 640) })); };
/** The first run of each season was picked from hundreds of candidates for being fun to watch. Reruns (run 2, 3, ...) are whatever comes. */
export const seedFor = (i, n = 1, run = 1) => season(n).base + i * 13 + (run - 1) * 1009;
