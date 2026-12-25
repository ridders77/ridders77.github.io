/* The town. Every part of the picture is driven by the numbers: the loaf's price, the rate on the bank,
   the length of the job centre queue, cranes and smoke for growth, shutters for a slump, and the weather for how it is all going. */
const Scene = (() => {
  const COATS = ['#1d3fd1', '#d3281a', '#2b2b38', '#e8a21c', '#4d7d6b', '#7a4b8c', '#c46a3b'];
  const r = (x, y, w, h, f, rx = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${rx}" ${more}/>`;
  const t = (x, y, s, size, f = '#15151b', anchor = 'middle', w = 700) => `<text x="${x}" y="${y}" font-size="${size}" fill="${f}" text-anchor="${anchor}" font-weight="${w}">${s}</text>`;
  const at = (x, y, body, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`;
  const SKIN = ['#f0c9a4', '#c98d62', '#8a5a3c', '#e6b48c'];
  const person = (x, y, i, sign) => at(x, y, `<ellipse cx="0" cy="1" rx="9" ry="2.5" fill="#15151b" opacity=".18"/>${r(-5, -12, 4, 12, '#2b2b38')}${r(1, -12, 4, 12, '#2b2b38')}<path d="M-7 -11V-23a7 7 0 0 1 14 0V-11Z" fill="${COATS[i * 5 % 7]}"/><circle cx="0" cy="-35" r="5.6" fill="${SKIN[i * 3 % 4]}"/><path d="M-5.8 -35.5a5.8 5.8 0 0 1 11.6 0q-6 -3 -11.6 0Z" fill="${['#2b2b38', '#6b4226', '#d9b36a'][i % 3]}"/>${sign ? `${r(7, -62, 2.4, 44, '#7a5a3a')}${r(-8, -74, 32, 20, '#fff', 2, 'stroke="#15151b" stroke-width="1.5"')}${t(8, -60, sign, sign.length > 3 ? 10 : 12)}` : ''}`);

  function bakery(s, shut) {
    let a = r(0, -128, 146, 128, '#f3dcb4') + r(118, -128, 28, 128, '#e2c492') + r(-5, -136, 156, 10, '#b98a55');
    a += t(66, -108, 'Bakery', 19, '#6b3b14');
    a += r(10, -66, 74, 46, shut ? '#8d8a84' : '#8fc3dd') + (shut ? [0, 1, 2, 3].map(i => r(10, -60 + i * 11, 74, 2, '#6f6c67')).join('') : [0, 1, 2].map(i => `<ellipse cx="${24 + i * 23}" cy="-28" rx="10" ry="6.5" fill="#c98238"/><path d="M${19 + i * 23} -31l3 5M${25 + i * 23} -32l3 5" stroke="#f3dcb4" stroke-width="1.6"/>`).join(''));
    a += r(94, -66, 32, 66, '#7a4a22') + r(99, -60, 22, 26, '#8fc3dd') + `<circle cx="121" cy="-28" r="2" fill="#f3dcb4"/>`;
    for (let i = 0; i < 8; i++) a += `<path d="M${2 + i * 16} -92h16l2 18a8 8 0 0 1 -16 0Z" fill="${i % 2 ? '#fff' : '#d3281a'}"/>`;
    return a + `<path d="M8 0L22 -46H88L100 0Z" fill="#7a5a3a" opacity="0"/>`;
  }
  const board = (s, hot) => r(-4, -6, 5, 8, '#5b4025') + r(71, -6, 5, 8, '#5b4025') + r(-6, -58, 84, 54, '#23302c', 3, 'stroke="#7a5a3a" stroke-width="4"') + t(36, -37, s.shop ? '£100 shop' : 'Loaf', s.shop ? 14.5 : 17, '#fff', 'middle', 600) + t(36, -14, s.shop ? '£' + Math.round(s.shop) : s.loaf.toFixed(2), 23, hot ? '#ffb3a6' : '#fff');

  function bank(s, name = 'Bank of Calder') {
    let a = r(-10, -8, 300, 8, '#bdb29b') + r(0, -16, 280, 8, '#d2c8b2') + r(8, -132, 264, 116, '#e9e0cc') + r(8, -132, 264, 10, '#cfc4ab');
    for (let i = 0; i < 6; i++) { const x = 18 + i * 46 - (i > 2 ? 0 : 0); a += r(x, -124, 15, 108, '#fbf6ea') + r(x + 10, -124, 5, 108, '#d8cdb5') + r(x - 3, -124, 21, 6, '#fbf6ea') + r(x - 3, -22, 21, 6, '#d8cdb5'); }
    a += r(118, -72, 44, 56, '#3a2c20') + r(139, -72, 2, 56, '#e9e0cc');
    a += r(-4, -146, 288, 15, '#fbf6ea') + r(-4, -134, 288, 3, '#c9bea6') + `<path d="M-8 -146L140 -206L288 -146Z" fill="#fbf6ea"/><path d="M140 -206L288 -146H140Z" fill="#e6dcc6"/><path d="M34 -151L140 -193L246 -151Z" fill="#d8cdb5"/>`;
    a += t(140, -156, name, name.length > 14 ? 19 : 21);
    a += r(139, -250, 3, 46, '#6f6c67') + `<path class="flag" d="M142 -250q14 -7 28 0t28 0v22q-14 7 -28 0t-28 0Z" fill="#1d3fd1"/><circle cx="170" cy="-239" r="6" fill="#fff"/>`;
    a += r(76, -124, 128, 50, '#15151b', 3) + t(140, -88, pct(s.rate, 2), 34, '#fff');
    return a;
  }
  function savings(state, name = 'Calder Savings') {
    const shut = state === 'shut';
    return r(0, -118, 122, 118, '#c9d6e6') + r(98, -118, 24, 118, '#aebfd4') + r(-4, -126, 130, 9, '#6d7f99') + r(6, -112, 110, 24, '#1d3fd1') + t(61, -94, name, 14.5, '#fff')
      + [0, 1].map(i => r(10 + i * 70, -76, 32, 40, shut ? '#77767a' : '#f7e7a9') + (shut ? r(10 + i * 70, -58, 32, 3, '#55545a') : r(25 + i * 70, -76, 2, 40, '#6d7f99'))).join('')
      + r(46, -76, 30, 76, shut ? '#55545a' : '#33415a') + (shut ? r(34, -52, 54, 21, '#d3281a', 2) + t(61, -36, 'Closed', 14.5, '#fff') : '');
  }
  function jobs(s) {
    return r(0, -112, 150, 112, '#dfe3dc') + r(124, -112, 26, 112, '#c3cac0') + r(-4, -120, 158, 9, '#8b9488') + r(6, -106, 138, 25, '#2b2b38') + t(75, -87, 'Job centre', 17, '#fff')
      + r(10, -70, 82, 46, '#fff', 0, 'stroke="#8b9488" stroke-width="2"') + t(51, -44, pct(s.jobless), 25) + t(51, -30, 'out of work', 12.5, '#15151b', 'middle', 600)
      + r(104, -70, 34, 70, '#4b5750') + r(109, -64, 24, 28, '#a9c6cf');
  }
  const crane = k => `<g stroke="#e8a21c" stroke-width="4" fill="none"><path d="M0 0V-104M-22 -96H64M0 -112L64 -96M0 -112L-22 -96"/><path d="M50 -96V-${66 - k * 6}" stroke="#6f6c67" stroke-width="2"/></g>` + r(42, -66 + k * 6, 16, 11, '#d3281a') + r(-28, -98, 12, 14, '#6f6c67');
  const factory = (smoke, lit) => r(0, -52, 128, 52, '#98a2b3') + [0, 1, 2, 3].map(i => `<path d="M${i * 32} -52V-72L${i * 32 + 32} -52Z" fill="#8590a3"/>`).join('') + [0, 1, 2, 3].map(i => r(8 + i * 31, -36, 18, 14, lit ? '#ffe9a8' : '#6d778a')).join('') + r(98, -112, 14, 62, '#7b8699')
    + Array.from({ length: smoke }, (_, i) => `<circle class="puff" cx="${108 + i * 15}" cy="${-122 - i * 11}" r="${9 + i * 4}" fill="#fff" opacity="${.85 - i * .13}"/>`).join('');
  const ship = (c, name) => `<path d="M-52 0H54L42 21H-42Z" fill="${c}"/><path d="M-44 14H48L42 21H-42Z" fill="#15151b" opacity=".25"/>` + r(-38, -24, 22, 24, '#fff') + r(-34, -19, 14, 6, '#8fc3dd') + r(-31, -36, 8, 12, '#d3281a') + (name ? r(-8, -15, 48, 15, '#6f6c67', 7) + t(16, -3, name, 12, '#fff') : r(-10, -14, 16, 14, '#e8a21c') + r(8, -14, 16, 14, '#1d3fd1') + r(26, -14, 16, 14, '#4d7d6b'));
  const cloud = (x, y, k, f) => at(x, y, `<path d="M-46 12a17 17 0 0 1 6 -33a27 27 0 0 1 50 -7a21 21 0 0 1 34 40Z" fill="${f}"/>`, k);

  /* on = shocks that are biting now, by id; run = calm, queue or shut */
  let uid = 0;                    // gradient names must differ: a hidden copy with the same name would blank this one
  function draw(s, on, run, narrow, names = {}) {
    uid++;
    const mood = Eco.pain(s), grey = mood > 3.5 ? 2 : mood > 1.6 ? 1 : 0;
    const sky = ['#a9d8f2', '#bcd0de', '#a3acb8'][grey], low = ['#fdf0d2', '#e8e6df', '#c4c7cb'][grey], W = narrow ? 640 : 1000, H = narrow ? 470 : 380;
    const G = narrow ? 262 : 300, hot = s.prices > 4, slump = s.jobless > 7;
    let a = `<defs><linearGradient id="sky${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="${low}"/></linearGradient><linearGradient id="sea${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${grey > 1 ? '#6d8397' : '#4f9fcb'}"/><stop offset="1" stop-color="${grey > 1 ? '#4d6377' : '#2b76a8'}"/></linearGradient></defs>` + r(0, 0, W, G + 4, `url(#sky${uid})`);
    if (!grey) a += `<circle cx="${narrow ? 70 : 96}" cy="56" r="28" fill="#ffd257"/>`;
    const cf = ['#ffffff', '#f1f3f5', '#7f8893'][grey];
    a += cloud(W * .22, 64, narrow ? .75 : 1, cf) + (grey ? cloud(W * .12, 44, 1, cf) + cloud(W * .82, 50, 1.2, cf) : cloud(W * .8, 58, .8, cf));
    if (grey > 1) a += `<path d="${Array.from({ length: 34 }, (_, i) => `M${(i * 97) % W} ${96 + (i * 53) % 120}l-5 16`).join('')}" stroke="#6b7682" stroke-width="2" opacity=".7"/>`;
    // hills, port and industry behind the town
    a += `<path d="M0 ${G}V${G - 60}Q${W * .2} ${G - 122} ${W * .42} ${G - 74}T${W * .78} ${G - 92}T${W} ${G - 68}V${G}Z" fill="${['#9cc3a5', '#a3b8ab', '#8f9c98'][grey]}"/>`;
    const cranes = Math.max(0, Math.min(3, Math.round(1.2 + s.gap * .7) + (on.boom ? 1 : 0)));
    const cx = narrow ? [470, 555, 600] : [672, 812, 332];
    for (let i = 0; i < cranes; i++) a += at(cx[i], G - 40, crane(i), narrow ? .85 : 1);
    a += at(narrow ? 492 : 850, G - (narrow ? 0 : 78), factory(Math.max(0, Math.min(4, Math.round(2.4 + s.gap * .6))), s.gap > -2), narrow ? 1.1 : .9);
    const seaW = narrow ? 178 : 188, seaY = narrow ? G - 62 : G - 66;
    a += `<path d="M0 ${seaY}H${seaW - 30}Q${seaW} ${seaY + 34} ${seaW - 8} ${G + 30}H0Z" fill="url(#sea${uid})"/><path d="M14 ${seaY + 44}h30M70 ${seaY + 54}h34M20 ${seaY + 16}h22" stroke="#fff" stroke-width="2" opacity=".5"/>`;
    if (on.port) a += at(46, seaY + 6, ship('#7a4b8c'), .62) + at(118, seaY + 10, ship('#2b2b38'), .62) + at(80, seaY + 34, ship('#4d7d6b'), .8);
    else a += `<g class="bob">${at(84, seaY + 24, ship(on.oil ? '#2b2b38' : '#d3281a', on.oil ? 'OIL' : ''), .95)}</g>`;
    // streets
    if (narrow) a += r(0, G, W, 40, '#cfc8b8') + r(0, G + 38, W, H - G, '#d8d2c4') + r(0, 432, W, 40, '#8b8a8f') + r(0, 430, W, 4, '#b5afa1');
    else a += r(seaW - 12, G, W, 30, '#d8d2c4') + r(0, G + 28, W, 60, '#8b8a8f') + r(0, G + 26, W, 4, '#b5afa1') + Array.from({ length: 12 }, (_, i) => r(20 + i * 88, 374, 40, 3, '#d8d2c4')).join('');
    if (on.port) a += at(seaW - (narrow ? 92 : 78), G + (narrow ? 12 : 14), r(-34, -42, 100, 25, '#d3281a', 2) + t(16, -24, 'Port shut', 16, '#fff') + r(-24, -18, 4, 20, '#6f6c67') + r(52, -18, 4, 20, '#6f6c67'));
    const P = narrow ? { bank: [180, G + 8], bakery: [16, 430], board: [176, 446], savings: [272, 430], jobs: [476, 430] } : { bank: [356, G + 2], bakery: [190, G + 6], board: [262, G + 26], savings: [678, G + 6], jobs: [838, G + 6] };
    if (narrow) P.board = [184, 440];
    a += at(...P.bank, bank(s, names.bank)) + at(...P.bakery, bakery(s, slump)) + at(...P.savings, savings(run, names.shop)) + at(...P.jobs, jobs(s));
    // people
    const shoppers = Math.max(0, Math.min(5, Math.round(2.5 + s.gap * .5))), by = narrow ? 446 : G + 24;
    a += at(...P.board, board(s, hot));
    if (on.pay || on.votes) for (let i = 0; i < 4; i++) a += person(P.bank[0] + (narrow ? 14 : 24) + i * (narrow ? 38 : 34), P.bank[1] + 20, i + 2, on.pay ? 'PAY' : 'VOTE');
    if (run === 'queue') for (let i = narrow ? 6 : 13; i >= 0; i--) a += person(P.savings[0] + 58 + i * (narrow ? 20 : -17), P.savings[1] + (narrow ? 10 : 14), i + 1);
    if (!narrow) for (let i = 0; i < shoppers; i++) a += person(P.bakery[0] + (i < 3 ? 6 + i * 21 : 160 + (i - 3) * 20), by + (i % 2) * 5, i * 2 + 1);
    else for (let i = 0; i < Math.min(3, shoppers); i++) a += person(30 + i * 24, by, i * 2 + 1);
    const q = Math.max(1, Math.min(narrow ? 24 : 30, Math.round((s.jobless - 2.2) * 2.7))), qy = narrow ? 463 : 368;
    for (let i = q - 1; i >= 0; i--) a += person(W - 34 - i * (narrow ? 17 : 17), qy, i);
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="The town. ${s.shop ? `A £100 shop now costs £${Math.round(s.shop)}` : `A loaf costs ${s.loaf.toFixed(2)} crowns`}, the bank's rate is ${s.rate.toFixed(2)} per cent, and ${s.jobless.toFixed(1)} per cent are out of work.">${a}</svg>`;
  }

  const talon = `<svg viewBox="0 0 84 84" aria-hidden="true"><path d="M12 84Q14 52 42 52T72 84Z" fill="#2b2b38"/><path d="M33 53L42 74L51 53Z" fill="#fff"/><path d="M42 57l-4 5 4 17 4-17Z" fill="#d3281a"/><path d="M18 34Q18 8 44 8Q68 9 67 34Q66 57 42 57Q18 57 18 34Z" fill="#8a5a34"/><path d="M27 40Q42 30 58 40Q56 57 42 57Q29 57 27 40Z" fill="#f0dcbc"/><path d="M20 22L10 12L28 12Z" fill="#6e4526"/><path d="M36 37Q43 32 51 37Q51 47 43 54Q43 46 36 43Z" fill="#e8a21c"/><path d="M43 54Q43 46 36 43Q43 42 51 42Q50 48 43 54Z" fill="#c07f0d"/><circle cx="31" cy="31" r="6" fill="#fff"/><circle cx="55" cy="31" r="6" fill="#fff"/><circle cx="33" cy="32" r="3" fill="#15151b"/><circle cx="53" cy="32" r="3" fill="#15151b"/><path d="M21 21L39 28M65 21L47 28" stroke="#3d2413" stroke-width="5" stroke-linecap="round"/></svg>`;
  const olive = `<svg viewBox="0 0 84 84" aria-hidden="true"><path d="M12 84Q14 54 42 54T72 84Z" fill="#1d3fd1"/><path d="M32 55Q42 68 52 55L50 70Q42 76 34 70Z" fill="#fff"/><path d="M18 36Q18 12 42 12T66 36Q66 58 42 58T18 36Z" fill="#fff" stroke="#b9c2cf" stroke-width="2"/><path d="M52 15Q66 22 65 38Q63 57 42 57Q58 48 52 15Z" fill="#dfe5ee"/><circle cx="31" cy="34" r="4" fill="#15151b"/><circle cx="53" cy="34" r="4" fill="#15151b"/><circle cx="32.3" cy="32.6" r="1.3" fill="#fff"/><circle cx="54.3" cy="32.6" r="1.3" fill="#fff"/><path d="M36 41Q42 38 48 41L42 50Z" fill="#e8a21c"/><path d="M44 49Q58 54 72 44" stroke="#4d7d6b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M56 50q2 -10 10 -9q-1 9 -10 9ZM62 49q8 0 10 7q-9 2 -10 -7Z" fill="#4d7d6b"/><circle cx="24" cy="42" r="4" fill="#f6c9c0"/><circle cx="60" cy="42" r="4" fill="#f6c9c0"/></svg>`;
  return { draw, talon, olive };
})();
