// Keeps something on screen in time with the song in YouTube's player. YouTube doesn't let a page hear its audio, so the hits come from the beat of the song's own genre, counted on the song's clock: it stops when the song is paused, and jumps when someone skips ahead.
import { hitsAt } from './band.js';
import { calm } from './dom.js';
import { grooveFor } from './grooves.js';
import { songClock } from './jukebox.js';

/** The beat that suits an artist: that of the first of their genres. */
export const grooveOfStar = (graph, sky, star) => { const n = star.genres.map(([g]) => graph.bySlug.get(sky.genres[g].slug)).find(i => i !== undefined); return n === undefined ? null : grooveFor(graph, n).groove; };
let turn = 0;
/** Calls onhit for every step that has something on it, until stopped or something else is followed. */
export function follow(groove, onhit) {
  const mine = ++turn; if (calm || !groove) return () => {}; const step = 60 / groove.bpm / groove.per; let last = -1;
  const look = () => { if (mine !== turn) return; const t = songClock(); if (t !== null) { const n = Math.floor(t / step); if (n !== last) { last = n; const h = hitsAt(groove, n); if (h.kick || h.snare || h.hat) onhit(h); } } requestAnimationFrame(look); }; look(); return () => { if (mine === turn) turn++; };
}
