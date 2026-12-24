// Every full screen except the hall, the title and the menu. The interface they share is described in ARCHITECTURE.md.
//   make(ctx, args)  builds the screen.
//   music            the tune while it is open. Leave it out to keep the hall's.
//   leave            the words on the menu's LEAVE line.
//   keys             lines of key hints for the menu.
//   many             several games fit in one visit, and each one pays (ctx.record counts every new result).
import { createFightScreen } from './fight.js';
import { createCareer } from './career.js';
import { createWeights } from './weights.js';
import { createCards } from './cards.js';
import { createOptions } from './options.js';
import { createLab } from './lab.js';
import { createArcade } from './arcade.js';
import { createRoof } from './roof.js';
import { createVending } from './vending.js';
import { createNotebook } from './notebook.js';
import { createFilmRoom } from './filmroom.js';
import { createJaw } from './jaw.js';
import { createOffice } from './office.js';
import { createBasement } from './basement.js';
import { createFloor } from './floor.js';
import { createDesk } from './desk.js';
import { createCorner } from './corner.js';
import { RECRUITER, createBestBits } from './recruiter.js';
import { createCrash } from './crash.js';
import { createDetective } from './detective.js';
import { LADDER } from './cast.js';
import { LOCKED } from './lines.js';

export const SCREENS = {
  fight: { make: createFightScreen, music: 'fight', leave: 'LEAVE THE FIGHT', keys: ['W S: BID     UP DOWN: ASK     LEFT RIGHT: BOTH', 'ENTER: SEND YOUR PRICE'] },
  career: { make: createCareer, leave: 'BACK TO THE HALL', keys: ['LEFT RIGHT: LOOK AT THE JOBS'] },
  weights: { make: createWeights, music: 'weights', many: true, leave: 'LEAVE THE WEIGHTS', keys: ['TYPE YOUR ANSWER, THEN ENTER'] },
  cards: { make: createCards, music: 'cards', many: true, leave: 'LEAVE THE TABLE', keys: ['THE KEYS ARE ALONG THE BOTTOM'] },
  options: { make: createOptions, music: 'options', many: true, leave: 'LEAVE THE RACK', keys: ['THE KEYS ARE ALONG THE BOTTOM'] },
  lab: { make: createLab, music: 'lab', many: true, leave: 'LEAVE THE LAB', keys: ['THE KEYS ARE ALONG THE BOTTOM'] },
  arcade: { make: createArcade, music: 'arcade', leave: 'LEAVE THE ARCADE', keys: ['ARROWS: MOVE     ENTER: ACT'] },
  roof: { make: createRoof, music: 'roof', rain: .1, leave: 'BACK INSIDE', keys: ['TYPE YOUR BID, THEN ENTER'] },
  film: { make: createFilmRoom, music: 'film', rain: .12, leave: 'LEAVE THE FILM ROOM', keys: ['ANSWER IN YOUR HEAD, THEN LOOK'] },
  vending: { make: createVending, leave: 'STEP AWAY', keys: ['ARROWS: CHOOSE     ENTER: BUY'] },
  jaw: { make: createJaw, music: 'fight', many: true, leave: 'LEAVE THE RING', keys: ['TYPE YOUR ANSWER, THEN ENTER'] },
  office: { make: createOffice, music: 'office', many: true, rain: .12, leave: 'WALK OUT', keys: ['THE KEYS ARE ALONG THE BOTTOM'] },
  basement: { make: createBasement, music: 'basement', many: true, rain: .08, leave: 'BACK UPSTAIRS', keys: ['THE KEYS ARE ALONG THE BOTTOM'] },
  floor: { make: createFloor, music: 'floor', many: true, leave: 'LEAVE THE FLOOR', keys: ['THE KEYS ARE ALONG THE BOTTOM'] },
  notebook: { make: createNotebook, leave: 'CLOSE THE NOTEBOOK', keys: ['LEFT RIGHT: TURN THE PAGE'] },
  crash: { make: createCrash, music: 'crash', many: true, leave: 'TAKE THE JACKET OFF', keys: ['W S: BID     UP DOWN: ASK     A D: HOW MANY', '1998: LEFT RIGHT, HOW MUCH TO HOLD', '2010: ARROWS     SPACE: OUT, OR BACK IN', '2020: LEFT RIGHT, PACE     SPACE: TAKE THE OFFER     X: NO', '2021: UP DOWN, WHICH     SPACE: LET GO'] },
  detective: { make: createDetective, music: 'detective', many: true, rain: .14, leave: 'WALK OUT', keys: ['THE KEYS ARE ALONG THE BOTTOM'] },
  corner: { make: createCorner, music: 'corner', many: true, leave: 'LEAVE THE CORNER', keys: ['W S: BID     UP DOWN: ASK     LEFT RIGHT: BOTH', 'NO CLOCK. TAKE YOUR TIME'] },
  desk: { make: createDesk, leave: 'LEAVE YOUR DESK', keys: ['LEFT RIGHT: TURN     UP DOWN: LOOK     ENTER: OPEN'] },
  ...(RECRUITER && { bestbits: { make: createBestBits, music: 'title', rain: .35, leave: 'PLAY THE WHOLE GAME', keys: ['UP DOWN: CHOOSE     ENTER: PLAY'] } }),
};

/** Why a place in the hall (see PLACES in hall.js) is shut for this save, or null if you can walk in. */
export function whyShut(place, save) {
  if (!SCREENS[place.screen]) return LOCKED[place.id] || 'Boarded up. Opens next.';
  if (save.rank < (place.needRank || 1)) {
    const job = LADDER[place.needRank - 1].title.toLowerCase();
    return `Opens when you're ${/^[aeiou]/.test(job) ? 'an' : 'a'} ${job}.`;
  }
  return place.needs?.(save) || null;
}
