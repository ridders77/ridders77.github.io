// Small drawn icons, all on a 24 by 24 grid.
const P = {
  crate: '<path d="M3 8l9-4 9 4v9l-9 4-9-4z"/><path d="M3 8l9 4 9-4M12 12v9" stroke="var(--i,#10242c)" stroke-width="2" fill="none"/>',
  whale: '<path d="M2 14c0-5 4-7 9-7 5 0 7 3 8 6 1-1 1-3 0-5 2 0 3 1 3 3 1-1 1-2 1-3 1 6-3 12-11 12-6 0-10-2-10-6z"/><circle cx="7" cy="13" r="1.3" fill="var(--i,#10242c)"/>',
  blackout: '<path d="M13 2L4 14h6l-1 8 10-13h-7z"/>',
  crash: '<path d="M3 5l6 7 4-4 8 10M21 11v7h-7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
  rumour: '<path d="M3 4h18v12H11l-5 5v-5H3z"/><path d="M9.500 8.500c0-3 5-3 5 0 0 1.800-2.500 1.500-2.500 3.400M12 14v.2" fill="none" stroke="var(--i,#10242c)" stroke-width="1.900" stroke-linecap="round"/>',
  finger: '<path d="M9 2c1.600 0 2.500 1 2.500 2.500V11l6 1.500c1.500.4 2.500 1.500 2.300 3L19 22H9l-5-7c-.8-1.200.8-2.800 2.200-1.800L6.500 14V4.500C6.500 3 7.400 2 9 2z"/>',
  rate: '<circle cx="7" cy="7" r="3.500" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="17" cy="17" r="3.500" fill="none" stroke="currentColor" stroke-width="3"/><path d="M19 4L5 20" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  freeze: '<path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M12 6l-3-3M12 6l3-3M12 18l-3 3M12 18l3 3" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" fill="none"/>',
  squeeze: '<path d="M12 2c5 0 8 4 8 8 0 3-1 4-1 6 0 3 3 2 3 4s-6 3-7-2h-1c0 3 1 4-2 4s-2-1-2-4H9c-1 5-7 4-7 2s3-1 3-4c0-2-1-3-1-6 0-4 3-8 8-8z"/><circle cx="9" cy="11" r="1.500" fill="var(--i,#10242c)"/><circle cx="15" cy="11" r="1.500" fill="var(--i,#10242c)"/>',
  bubble: '<circle cx="11" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2.600"/><path d="M7 12c0-2 1.500-3.500 3.500-3.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="20" cy="4.500" r="2.500"/>',
  surge: '<path d="M2 21v-6c3 0 3-2.500 5-2.500s2 2.500 5 2.500 3-2.500 5-2.500 2 2.500 5 2.500v6z"/><path d="M12 10V2M8.500 5L12 1.500 15.500 5" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
  offer: '<path d="M2 6h20v12H2z"/><path d="M5 10h8M5 14h5M15.500 14l1.500 1.500 3-4" stroke="var(--i,#10242c)" stroke-width="1.900" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  index: '<path d="M2 13c3 1 5 0 7-2-3-1-3.500-7 1-7.500 2.500-.3 4 1 4.300 3l3.200 1-3 1.500c-.2 1.500 0 2 2 2.500 3 .8 4.500 2 4.500 4 0 3-3 5-8.500 5C6 20.500 2.500 18 2 13z"/><circle cx="11.500" cy="6.800" r="1.100" fill="var(--i,#10242c)"/>',
  erupt: '<path d="M1 22L8 11h8l7 11z"/><path d="M12 8V2M8 8L5.500 4M16 8l2.500-4" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" fill="none"/><path d="M10 11l1 4 1.500-1.500L14 17v-6" fill="var(--i,#10242c)"/>',
  flicker: '<path d="M8 3v5M16 3v5" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/><path d="M5 8h14v4c0 3.500-2.500 5.500-5 6v4h-4v-4c-2.500-.5-5-2.500-5-6z"/><path d="M13 9l-3.500 4H12l-1 3 3.500-4H12z" fill="var(--i,#10242c)"/>',
  ghost: '<path d="M4 22V10c0-10 16-10 16 0v12l-2.700-2.500L14.700 22 12 19.500 9.300 22l-2.600-2.500z"/><circle cx="9" cy="10" r="1.700" fill="var(--i,#10242c)"/><circle cx="15" cy="10" r="1.700" fill="var(--i,#10242c)"/>',
  pool: '<path d="M8 14V5h7v4h-3v5z"/><path d="M1 17c3 0 3-2 5.500-2s2.500 2 5.500 2 3-2 5.500-2 2.500 2 5.500 2M1 21.500c3 0 3-2 5.500-2s2.500 2 5.500 2 3-2 5.500-2 2.500 2 5.500 2" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
  unplug: '<path d="M3 21l4-4M14 4l-3 3M20 10l-3 3" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/><path d="M9 6l9 9c-3 4-7 4.500-10 1.500S5 9 9 6z"/><path d="M19 2l3 3M22 2l-3 3" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  grid: '<path d="M3 22V9l6-3v16zM11 22V3l6 3v16zM19 22V11l3 1v10z"/><path d="M2 2l20 20" stroke="var(--i,#10242c)" stroke-width="4"/><path d="M2 2l20 20" stroke="currentColor" stroke-width="2"/>',
  trophy: '<path d="M6 3h12v2h4c0 5-2 7-5 7-1 2-2 3-4 3v3h4v3H7v-3h4v-3c-2 0-3-1-4-3-3 0-5-2-5-7h4z"/>',
  sound: '<path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8c2 2 2 6 0 8M19 5c4 4 4 10 0 14" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  mute: '<path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 9l6 6M22 9l-6 6" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
  unknown: '<path d="M8 8c0-5 8-5 8 0 0 3-4 2.500-4 6M12 19v.1" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/>',
  star: '<path d="M12 2l3 7 7 .6-5.300 4.700L18.300 22 12 18l-6.300 4 1.600-7.700L2 9.600 9 9z"/>',
};
export const icon = (name, cls = '') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'ic ' + cls); s.setAttribute('fill', 'currentColor'); s.innerHTML = P[name] || P.unknown; return s; };
/** What each event is called, everywhere it appears. */
export const EVENTS = { crate: 'News drop', whale: 'Whale', blackout: 'Blackout', crash: 'Crash', rumour: 'Rumour', finger: 'Fat finger', rate: 'Rate decision', freeze: 'Trading halt', squeeze: 'The squeeze', bubble: 'Bubble', surge: 'Margin surge', offer: 'Takeover bid', index: 'Index day', erupt: 'Eruption', flicker: 'Brownout', ghost: 'Ghost price', pool: 'Dark pool', unplug: 'Unplugged', grid: 'Total blackout' };
