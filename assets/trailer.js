// The trailer on the home page. On a laptop it plays silently while it is on screen; the button starts it again with sound.
// On a phone, on a slow or metered connection, or where someone has asked for less movement, nothing loads until they press the button.
const film = document.getElementById('film'), button = document.getElementById('film-sound'), label = button.querySelector('span');
const quiet = matchMedia('(any-pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData;
let ours = true; // still playing by itself: the visitor hasn't touched it

function show() {
  const still = film.paused && !film.currentTime;
  button.hidden = !film.muted;
  button.className = still ? 'still' : '';
  label.textContent = still ? 'Watch the trailer' : 'Play with sound';
}
button.onclick = () => { ours = false; film.muted = false; film.currentTime = 0; film.play(); film.focus(); };
for (const e of ['play', 'pause', 'volumechange', 'timeupdate', 'ended']) film.addEventListener(e, show);
film.addEventListener('pointerdown', () => { ours = false; });
film.addEventListener('keydown', () => { ours = false; });
show();

if (quiet) {
  const watch = () => new IntersectionObserver(([x]) => {
    if (!ours || film.ended) return;
    if (x.isIntersecting) film.play().catch(() => {}); // a browser may refuse, and then the button is there
    else film.pause();
  }, { threshold: .4 }).observe(film);
  if (document.readyState === 'complete') watch(); else addEventListener('load', watch); // the page comes first
}
