// Real songs in the galaxy, through YouTube's own player. It stays on screen while it plays, as YouTube asks. Nothing loads from YouTube until the first song.
import { $, calm, el } from './dom.js';

const START = 35; // seconds in: past the intro of most songs
let api = null, player = null, box = null, words = null, now = null, fading = 0, told = null;
const load = () => api ??= new Promise((done, fail) => {
  if (window.YT?.Player) return done();
  window.onYouTubeIframeAPIReady = done; const s = el('script', { src: 'https://www.youtube.com/iframe_api' }); s.onerror = () => { api = null; s.remove(); fail(new Error('YouTube did not load')); }; document.head.append(s);
});
const fade = (to, ms, then) => {
  clearInterval(fading); let from = 0; try { from = player.getVolume(); } catch { /* not ready */ } const t0 = performance.now();
  fading = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); try { player.setVolume(Math.round(from + (to - from) * k)); } catch { /* not ready */ } if (k === 1) { clearInterval(fading); then?.(); } }, 60);
};
/** onchange: a song started or stopped. stop: what the player's own Stop button does. onend: a song played to its end, for whoever has a next one. */
export const juke = { onchange: () => {}, stop: () => hush(), onend: null };
const settle = ok => { const f = told; told = null; f?.(ok); };

/** Plays [video, title, year] by someone. Resolves to true once it can be heard, or false if it can't be played here. */
export async function playSong([video, title, year], artist, start = START) {
  const mine = now = { video }; settle(false); juke.onchange();
  if (!box) { words = el('p'); const stop = el('button', { type: 'button', className: 'stop', textContent: 'Stop' }); stop.setAttribute('aria-label', 'Stop the song'); stop.onclick = () => juke.stop(); box = el('section', { id: 'juke', hidden: true }, el('header', {}, words, stop), el('div', {}, el('div', { id: 'tube' }))); box.setAttribute('aria-label', 'Song playing'); document.querySelector('.views').before(box); }
  try { await load(); } catch { if (now === mine) hush(true); return false; } if (now !== mine) return false;
  words.replaceChildren(el('b', { textContent: title }), ` ${artist}${year ? `, ${year}` : ''}`); box.hidden = false;
  const heard = new Promise(r => { told = r; }), late = setTimeout(() => { if (now === mine) settle(false); }, 7000);
  const begin = () => { if (now !== mine) return; clearInterval(fading); player.setVolume(0); player.loadVideoById({ videoId: video, startSeconds: start }); };
  if (!player) {
    const made = await new Promise(r => { const p = new YT.Player('tube', { width: 240, height: 200, host: 'https://www.youtube-nocookie.com', playerVars: { playsinline: 1, rel: 0, controls: 1 }, events: {
      onReady: () => r(p), onError: () => { const starting = told; settle(false); hush(true); if (!starting) juke.onend?.(); },
      onStateChange: e => { if (e.data === 1) { fade(80, calm ? 1 : 900); settle(true); } if (e.data === 0) { hush(true); juke.onend?.(); } } } }); });
    player = made; if (now === null) return clearTimeout(late), false;
  }
  if (now === mine) begin(); const ok = await heard; clearTimeout(late); return ok && now === mine;
}
/** Fades out and puts the player away. */
export function hush(quick = false) {
  if (!now) return; now = null; settle(false); juke.onchange(); const end = () => { if (now) return; try { player?.stopVideo(); } catch { /* not ready */ } if (box) box.hidden = true; };
  if (quick || !player) { clearInterval(fading); end(); } else fade(0, 500, end);
}
export const singing = () => now !== null;
