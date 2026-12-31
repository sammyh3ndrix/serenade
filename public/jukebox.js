// Real songs through YouTube's own player, with a small set of controls beside it. The video stays on screen while it plays, as YouTube asks. Nothing loads from YouTube until the first song.
import { alike, $, calm, el, small, svg } from './dom.js';

const START = 35; // seconds in: past the intro of most songs
let api = null, player = null, making = null, box = null, words = null, ui = null, now = null, fading = 0, told = null, cued = null, ticking = 0, ad = null; // ad: { on } while YouTube plays one before or during a song; on is false when it is paused
const load = () => api ??= new Promise((done, fail) => {
  if (window.YT?.Player) return done();
  window.onYouTubeIframeAPIReady = done; const s = el('script', { src: 'https://www.youtube.com/iframe_api' }); s.onerror = () => { api = null; s.remove(); fail(new Error('YouTube did not load')); }; document.head.append(s);
});
const fade = (to, ms, then) => {
  clearInterval(fading); let from = 0; try { from = player.getVolume(); } catch { /* not ready */ } const t0 = performance.now();
  fading = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); try { player.setVolume(Math.round(from + (to - from) * k)); } catch { /* not ready */ } if (k === 1) { clearInterval(fading); fading = 0; then?.(); } }, 60);
};
/** onchange: a song started or stopped. stop: what the player's own Stop button does. onend: a song played to its end, for whoever has a next one. next, prev: set by whoever has a list. onbox: the player appeared, left or changed size. ontick(at, of): twice a second. */
export const juke = { onchange: () => {}, stop: () => hush(), onend: null, next: null, prev: null, onbox: null, ontick: null };
const show = on => { if (!box || box.hidden !== on) return; box.hidden = !on; if (small.matches) { box.classList.remove('big'); ui.size.textContent = 'Minimize'; } juke.onbox?.(); dispatchEvent(new Event('playerbox')); };
const settle = ok => { const f = told; told = null; f?.(ok); };
/** Tells every page that a song started or stopped, so whichever one is showing can move with it. */
const tellAll = () => dispatchEvent(new CustomEvent('song', { detail: playing() }));
/** What can be heard: { video, title, artist, id }, where id is the artist's, or null. */
export const playing = () => now?.heard ? now : null;
/** Lines up a list, [{ song: [video, title, year], artist, id }], around the one that is on. It belongs to the player, so it goes on whatever page is showing. */
export function queue(items, n) { const to = k => items[k] ? () => playFrom(items, k) : null; juke.next = to(n + 1); juke.prev = to(n - 1); juke.onend = juke.next; if (ui) { ui.next.hidden = !juke.next; ui.prev.hidden = !juke.prev; } }
export async function playFrom(items, n, start = 0) { const { song, artist, id } = items[n]; queue(items, n); const ok = await playSong(song, artist, start, id); if (!ok && now === null && items[n + 1] && juke.next) return playFrom(items, n + 1); return ok; }
const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const ICONS = { play: 'M7 4l13 8-13 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', next: 'M5 4l11 8-11 8zM17 4h3v16h-3z', prev: 'M19 4L8 12l11 8zM4 4h3v16H4z' };
const icon = (name, label, onclick) => { const p = svg('path', { d: ICONS[name] }), b = el('button', { type: 'button', onclick }, svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, p)); b.setAttribute('aria-label', label); b.turn = (n, l) => { p.setAttribute('d', ICONS[n]); b.setAttribute('aria-label', l); }; return b; };
function furnish() {
  words = el('p'); const stop = el('button', { type: 'button', className: 'stop', textContent: 'Stop', onclick: () => juke.stop() }), size = el('button', { type: 'button', className: 'stop', textContent: 'Bigger' }); stop.setAttribute('aria-label', 'Stop the song');
  const like = el('button', { type: 'button', className: 'stop', textContent: 'Make one like this', onclick: () => { if (now) alike(now.title, now.artist); } }); size.onclick = () => grow(!box.classList.contains('big'));
  const pause = icon('pause', 'Pause', () => { try { (ad ? ad.on : player.getPlayerState() === 1) ? player.pauseVideo() : player.playVideo(); } catch { /* not ready */ } }), prev = icon('prev', 'Previous song', () => juke.prev?.()), next = icon('next', 'Next song', () => juke.next?.());
  const seek = el('input', { type: 'range', min: 0, max: 1000, step: 1, value: 0 }), at = el('span', { textContent: '0:00' }); seek.setAttribute('aria-label', 'Place in the song'); let held = false, last = -1;
  seek.oninput = () => { held = true; seek.style.setProperty('--at', seek.value / 10 + '%'); }; seek.onchange = () => { held = false; try { player.seekTo(player.getDuration() * seek.value / 1000, true); } catch { /* not ready */ } };
  ui = { pause, prev, next, size, tick() { try {
    const d = player.getDuration(), t = player.getCurrentTime();
    // During an ad YouTube calls the video "not started", yet its clock runs. A video that can't play has a clock that stands still.
    if (player.getPlayerState() !== -1) ad = null; else if (last >= 0 && t > last && t - last < 2) { if (!ad && told) fade(80, calm ? 1 : 900); ad = { on: true }; pause.turn('pause', 'Pause'); } else if (ad?.on && t === last) { ad.on = false; pause.turn('play', 'Play'); }
    last = t; seek.disabled = !!ad; if (ad) { at.textContent = 'Ad'; return; } if (!d || told) return; juke.ontick?.(t, d); at.textContent = time(t); if (!held) { seek.value = t / d * 1000; seek.style.setProperty('--at', t / d * 100 + '%'); } } catch { /* not ready */ } } };
  box = el('section', { id: 'juke', hidden: true }, el('div', { className: 'tube' }, el('div', { id: 'tube' })), el('div', { className: 'deck' }, words, el('div', { className: 'keys' }, prev, pause, next, at), seek, el('div', { className: 'ends' }, size, like, stop))); box.setAttribute('aria-label', 'Song playing'); document.querySelector('.views').before(box); swipes();
}
/** On a phone the player is a slim bar until it is opened. Elsewhere this makes the video bigger. */
function grow(big) {
  if (box.classList.contains('big') === big) return; const was = box.getBoundingClientRect().top; box.classList.toggle('big', big); ui.size.textContent = small.matches ? 'Minimize' : big ? 'Smaller' : 'Bigger'; juke.onbox?.();
  if (small.matches && !calm) box.animate([{ transform: `translateY(${was - box.getBoundingClientRect().top}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
/** Tap or swipe up to open it, swipe down to put it back, sideways for the next song or the one before. */
function swipes() {
  let from = null, swiped = false; const big = () => box.classList.contains('big');
  box.addEventListener('touchstart', e => { swiped = false; from = e.touches.length === 1 && !e.target.closest('input') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  box.addEventListener('touchmove', e => { if (e.cancelable && from) e.preventDefault(); }, { passive: false });
  box.addEventListener('touchend', e => {
    if (!from || !small.matches) return; const x = e.changedTouches[0].clientX - from[0], y = e.changedTouches[0].clientY - from[1]; from = null; if (Math.max(Math.abs(x), Math.abs(y)) < 34) return; swiped = true;
    if (Math.abs(y) > Math.abs(x)) grow(y < 0); else if (x < 0) juke.next?.(); else juke.prev?.();
  });
  document.addEventListener('click', e => { if (small.matches && big() && !box.contains(e.target)) grow(false); }); // tapping the page behind puts it away
  box.addEventListener('click', e => { if (swiped) { swiped = false; e.preventDefault(); e.stopPropagation(); return; } if (small.matches && !big() && !e.target.closest('button')) { e.preventDefault(); grow(true); } }, true);
}
async function ready() {
  if (!box) furnish(); await load();
  return player ??= await (making ??= new Promise(r => { const p = new YT.Player('tube', { width: 240, height: 200, host: 'https://www.youtube-nocookie.com', playerVars: { playsinline: 1, rel: 0, controls: 1 }, events: {
    onReady: () => r(p), onError: () => { if (cued) return cued([], -1); const starting = told, then = juke.onend; settle(false); hush(true); if (!starting) then?.(); },
    onStateChange: e => {
      if (e.data === 5) return cued?.(p.getPlaylist?.() ?? []); if (!now) return;
      if (e.data === 1) { ui.pause.turn('pause', 'Pause'); if (told) { fade(80, calm ? 1 : 900); settle(true); } } if (e.data === 2) ui.pause.turn('play', 'Play'); if (e.data === 0) { const then = juke.onend; hush(true); then?.(); } } } }); }));
}
/** Throws away a player that never answered, so the next song starts with a new one. */
function again() { making = null; box.querySelector('.tube').replaceChildren(el('div', { id: 'tube' })); }
/** The videos in a YouTube playlist, in order, or [] when it can't be read. */
export async function readList(list) {
  try { await ready(); } catch { return []; }
  show(true); const ids = await new Promise(r => { const late = setTimeout(() => r([]), 7000); cued = (v, tries = 0) => { if (!v.length && tries < 12 && tries >= 0) return setTimeout(() => cued?.(player.getPlaylist?.() ?? [], tries + 1), 250); clearTimeout(late); r(v); }; player.cuePlaylist({ list, listType: 'playlist' }); }); cued = null; return Array.isArray(ids) ? ids.filter(v => /^[\w-]{11}$/.test(v)) : [];
}
/** What YouTube calls the video that is on. */
export const onNow = () => { try { return player.getVideoData().title ?? ''; } catch { return ''; } };

/** Plays [video, title, year] by someone. Resolves to true once it can be heard, after any ad, or false if it can't be played here. */
export async function playSong([video, title, year], artist, start = START, id = null) {
  const mine = now = { video, title, artist, id }; settle(false); juke.onchange();
  // The player comes up at once, so a tap is answered even while YouTube is still loading.
  if (!box) furnish(); words.replaceChildren(el('b', { textContent: title }), ' ', id ? el('a', { href: '#artist=' + encodeURIComponent(id), textContent: artist }) : artist, year ? el('span', { className: 'when', textContent: `, ${year}` }) : ''); show(true); ui.next.hidden = !juke.next; ui.prev.hidden = !juke.prev;
  // A player that never answers counts as one that can't play, so nobody is left waiting. The next try can still find it ready.
  try { await Promise.race([ready(), new Promise((_, no) => setTimeout(no, 15e3, new Error('YouTube did not answer')))]); } catch { if (!player) again(); if (now === mine) hush(true); return false; } if (now !== mine) return false;
  ui.pause.turn('pause', 'Pause'); clearInterval(ticking); ticking = setInterval(ui.tick, 500);
  const heard = new Promise(r => { told = r; }), late = setTimeout(() => {
    if (now !== mine || ad) return; if (!small.matches) return settle(false);
    // Phones often want the first tap to be on the video itself. It starts from there, and the songs after it need no help.
    words.append(el('span', { className: 'nudge', textContent: 'Tap the video to start it.' })); ui.pause.turn('play', 'Play'); mine.opened = !box.classList.contains('big'); grow(true);
  }, small.matches ? 4000 : 7000);
  clearInterval(fading); ad = null; player.setVolume(0); player.loadVideoById({ videoId: video, startSeconds: start }); const ok = await heard; clearTimeout(late); words.querySelector('.nudge')?.remove(); if (mine.opened && now === mine) grow(false); if (ok && now === mine) { mine.heard = true; tellAll(); } return ok && now === mine;
}
/** Fades out and puts the player away. */
export function hush(quick = false) {
  if (!now) { if (box && !fading) show(false); return; } now = null; settle(false); juke.next = juke.prev = juke.onend = null; juke.onchange(); tellAll(); clearInterval(ticking); const end = () => { if (now) return; try { player?.stopVideo(); } catch { /* not ready */ } show(false); };
  if (quick || !player) { clearInterval(fading); end(); } else fade(0, 500, end);
}
export const singing = () => now !== null;
/** How far into the song we are in seconds, or null while it isn't sounding. YouTube only says a few times a second, so the time between is counted here. */
let said = -1, saidAt = 0;
export function songClock() { try { if (!now || ad || told || player.getPlayerState() !== 1) return null; const t = player.getCurrentTime(), ms = performance.now(); if (t !== said) { const guess = said + (ms - saidAt) / 1000; if (Math.abs(t - guess) > .12 || said < 0) { said = t; saidAt = ms; } else { said = t; saidAt = ms - (guess - t) * 900; } } return said + Math.min(1.5, (ms - saidAt) / 1000); } catch { return null; } }
/** YouTube is playing an ad before or during the song. */
export const inAd = () => now !== null && !!ad;
