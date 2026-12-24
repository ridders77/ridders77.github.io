// RECRUITER MODE, only in the website's copy of The Pit. Opening the page with ?recruiter skips the job ladder and offers the best
// parts straight away. It is played on a made-up save that is never written down, so a visitor's own game is left alone.
import { createTitle } from './title.js';
import { C, text, rect, ticket, tape, key, width } from './hud.js';
import { TOUCH } from './touch.js';

export const RECRUITER = new URLSearchParams(location.search).has('recruiter');
/** The save it is played on: somebody who has met Nana Vega and may open every door, but has been taught nothing yet. */
export const VISITOR = { v: 2, rank: 4, met: { vega: 1 } };
export const wholeGame = () => { location.href = './'; };

// Six fit. Autumn 1998 and negative oil are left out, but both are still on Vega's hook, one step away from any of the other crash days.
// [name, what it is, what it is about, screen, its arguments]
const PARTS = [
  ['BLACK MONDAY', 'Make prices through the crash of October 1987.', 'MARKET MAKING, ABOUT 5 MIN', 'crash', { day: 'monday87' }, '#d8327e'],
  ['THE FLASH CRASH', 'The floor falls out in minutes. Quote, or run?', 'MARKET MAKING', 'crash', { day: 'may10' }, '#c8562a'],
  ['GAMESTOP, 2021', 'Hang on as a short seller, or let go?', 'SHORT SELLING, ABOUT 10 MIN', 'crash', { day: 'january21' }, '#6a4ab8'],
  ['BACKTEST DETECTIVE', 'Four brilliant strategies. Which ones are lying?', 'TESTING IDEAS, ABOUT 5 MIN', 'detective', {}, '#5a78d8'],
  ['A FIRST FIGHT', 'Quote a buy and a sell price, with a coach.', 'MARKET MAKING FROM SCRATCH', 'fight', { rival: 'lenny', demo: true }, '#d8324a'],
  ['THE FULL INTERVIEW DAY', 'Five rounds at a made-up firm, then their answer.', 'INTERVIEW, ABOUT 20 MIN', 'office', { at: 'day' }, '#b8501a'],
];

/** The list, over the alley outside the gym. */
export function createBestBits(ctx) {
  const { sfx } = ctx, alley = createTitle({ lit: true, rank: 4 }), hot = [], rows = PARTS.length + 1; let i = 0;
  const pick = n => { i = (n + rows) % rows; sfx('move'); };
  const open = () => { sfx('confirm'); if (i === PARTS.length) return wholeGame(); ctx.go(PARTS[i][3], PARTS[i][4]); };
  return {
    scene: alley.scene, camera: alley.camera, bg: alley.bg, grade: alley.grade, hot,
    update(dt, t, beat) { alley.update(dt, t, beat); },
    confirm: open,
    press(c, again) {
      if (c === 'ArrowUp' || c === 'KeyW') pick(i - 1); else if (c === 'ArrowDown' || c === 'KeyS') pick(i + 1);
      else if (/^Digit[1-9]$/.test(c) && +c[5] <= rows && !again) { i = +c[5] - 1; open(); } else return false;
      return true;
    },
    draw(x) {
      hot.length = 0; rect(x, 'rgba(12,8,26,.62)', 0, 0, 400, 225);
      text(x, 'THE BEST BITS', 200, 18, { f: 'big', align: 'center', col: ['#fffbe0', '#ffe06a', '#ff9a3a'], out: '#2a1030' });
      text(x, 'RECRUITER MODE: NO JOB LADDER TO CLIMB, AND NOTHING IS SAVED', 200, 30, { align: 'center', col: '#fff4dc', out: '#120c1c' });
      PARTS.forEach(([name, line, time, , , col], n) => {
        const y = 36 + n * 26, me = n === i, X = me ? 24 : 30; ticket(x, X, y, 340, 24, { col: me ? '#fff3c4' : '#d9cdb0', perf: '' }); rect(x, col, X, y, 20, 24);
        text(x, String(n + 1), X + 10, y + 17, { f: 'big', align: 'center', col: '#fff' });
        text(x, name, X + 27, y + 10, { col: C.ink }); text(x, time, X + 334, y + 10, { align: 'right', col: '#75643f' }); text(x, line, X + 27, y + 21, { f: 'txt', col: C.ink });
        hot.push({ x: X, y, w: 340, h: 24, act: () => { i = n; open(); } });
      });
      const y = 194, me = i === PARTS.length, s = 'PLAY THE WHOLE GAME INSTEAD', w = width(s) + 14;
      tape(x, s, 200, y, { align: 'center', col: me ? '#ffb627' : '#a89fc4', pad: 7 }); hot.push({ x: 200 - w / 2, y, w, h: 13, act: () => { i = PARTS.length; open(); } });
      if (TOUCH.on) { TOUCH.chip('UP DOWN', 'CHOOSE'); TOUCH.chip('ENTER', 'PLAY'); return; } // on a phone these are buttons beside the picture
      let k = 91; for (const [a, b] of [['UP DOWN', 'CHOOSE'], ['ENTER', 'PLAY'], ['CLICK', 'WORKS TOO']]) { k += key(x, a, k, 210) + 3; text(x, b, k, 219, { col: '#e6dcff', out: '#120c1c' }); k += width(b) + 8; }
    },
  };
}

/** The label that stays along the top of the page the whole time. Returns its height, which the game leaves free. */
export function putLabel(toList) {
  const bar = document.createElement('div'); bar.id = 'recruiter';
  bar.innerHTML = '<b>Recruiter mode</b><span>Straight to the best bits. Nothing here is saved.</span><button type="button">All the best bits</button><a href="./">Whole game</a><a href="../../games/">Back to the website</a>';
  const style = document.createElement('style');
  style.textContent = '#recruiter{position:fixed;inset:0 0 auto;height:36px;box-sizing:border-box;padding:0 14px;display:flex;align-items:center;gap:20px;overflow:hidden;white-space:nowrap;background:#ffcf4a;color:#1d1430;font:20px/36px "Jersey 20",monospace;z-index:2}'
    + '#recruiter b{font:12px/36px "Press Start 2P",monospace;text-transform:uppercase}#recruiter span{flex:1;overflow:hidden;text-overflow:ellipsis}#recruiter a,#recruiter button{padding:0;border:0;background:none;color:inherit;font:inherit;text-decoration:underline;cursor:pointer}'
    + 'body{box-sizing:border-box;padding-top:36px}'
    + '@media(pointer:coarse){#recruiter{height:28px;gap:0;padding:0 max(14px,env(safe-area-inset-right)) 0 max(14px,env(safe-area-inset-left));font-size:17px;line-height:28px;justify-content:space-between}#recruiter b{font-size:10px;line-height:28px}#recruiter span{display:none}#recruiter a,#recruiter button{padding:0 8px;line-height:28px}body{padding-top:28px}}';
  document.head.append(style); document.body.append(bar);
  bar.querySelector('button').onclick = e => { e.currentTarget.blur(); toList(); }; // or the next ENTER would press it again
}
export const LABEL = RECRUITER ? 36 : 0;
