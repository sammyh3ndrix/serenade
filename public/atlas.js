// The artist data, loaded once and shared by the galaxy, the home page and artist pages.
import { buildSky } from './sky.js';
const json = r => { if (!r.ok) throw new Error(`HTTP ${r.status} for ${r.url}`); return r.json(); };
const once = make => { let p = null; return (...a) => p ??= make(...a).catch(err => { p = null; throw err; }); };
export const getPeople = once(() => fetch('data/artists.json').then(json));
export const getSongs = once(() => fetch('data/songs.json').then(json));
/** The whole galaxy as buildSky makes it. graph is the genre map. */
export const getSky = once(async graph => { const [people, map] = await Promise.all([getPeople(), fetch('data/galaxy.json').then(json)]); return buildSky(people, map, slug => graph.nodes[graph.bySlug.get(slug)]?.family ?? 'w'); });
/** Who took each photo, under which licence, and where it is. */
export const getPhotos = once(async () => {
  const [own, more] = await Promise.all([fetch('data/photos.json').then(json).catch(() => ({})), fetch('data/more_photos.json').then(json).catch(() => ({}))]);
  for (const [id, [by, licence, place, w, h]] of Object.entries(more)) own[id] ??= [by, licence, 'https://commons.wikimedia.org/wiki/File:' + place.slice(5), w, h, place]; return own;
});
const WIKI = 'https://upload.wikimedia.org/wikipedia/commons/';
export function photo(photos, id, big = false) { if (!photos[id]) return null; const [, , , w, , place] = photos[id], size = big ? 330 : 120; return !place ? `photos/${id}.webp` : w <= size ? WIKI + place : `${WIKI}thumb/${place}/${size}px-${place.slice(5)}`; }
