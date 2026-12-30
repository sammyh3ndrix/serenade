import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { artistLink, bloodline, buildSky, chart, descent, era, findStars, formation, fromYear, history, pathLink, readSky, route, spread } from '../public/sky.js';

const read = f => JSON.parse(readFileSync(new URL('../public/data/' + f, import.meta.url)));
const people = read('artists.json'), map = read('galaxy.json'), family = new Map(read('genres.json').genres.map(g => [g[0], g[4]]));
const sky = buildSky(people, map, s => family.get(s)), star = name => sky.stars.find(s => s.name === name).i, names = way => way.map(w => sky.stars[w.to].name);

test('every artist has a place in the galaxy and every link has a source', () => {
  assert.equal(sky.stars.length, people.artists.length + map.people.length);
  assert.ok(sky.stars.every(s => [s.x, s.y, s.z, s.size].every(Number.isFinite) && Math.hypot(s.x, s.z) < 60)); assert.ok(map.genres.every(g => family.has(g[0])));
  for (const l of sky.links) { assert.ok(sky.stars[l.to] && sky.stars[l.from] && l.to !== l.from); assert.match(l.url, /^https:\/\/(www\.wikidata\.org\/wiki\/Q\d+#P737|en\.wikipedia\.org\/wiki\/[^{ ]+)$/); }
  assert.ok(sky.links.length > 2000);
});

test('paths follow recorded influence from one artist to the next', () => {
  assert.deepEqual(names(route(sky, star('Lil Wayne'), star('Lil Uzi Vert'))), ['Lil Uzi Vert']);
  assert.ok(sky.stars[star('Young Thug')].up.some(l => l.from === star('Lil Wayne'))); assert.ok(sky.stars[star('Lil Uzi Vert')].up.some(l => l.from === star('Young Thug')));
  const way = route(sky, star('Marvin Gaye'), star('Slayr')); let at = star('Marvin Gaye');
  for (const w of way) { assert.equal(w.from, at); assert.ok([w.link.from, w.link.to].includes(at) && [w.link.from, w.link.to].includes(w.to)); at = w.to; }
  assert.equal(at, star('Slayr')); assert.equal(route(sky, at, at), null);
  for (let i = 0; i < 200; i++) route(sky, i, i + 1); assert.ok(sky.ways.size <= 60, 'remembered paths have a limit');
});

test('a picked artist stands between their influences and the people they influenced', () => {
  const i = star('Lil Wayne'), down = spread(sky, i, 'down', 2, 72), up = spread(sky, i, 'up', 2, 48), spots = formation(sky, i, up, down), y = spots.get(i)[1];
  assert.ok(down.every(d => spots.get(d.to).every(Number.isFinite))); assert.ok(down.filter(d => !d.step).every(d => spots.get(d.to)[1] > y || up.some(u => u.to === d.to)));
  assert.equal(new Set(down.map(d => d.to)).size, down.length);
});

test('galaxy links and search work with awkward names', () => {
  for (const s of [sky.stars[0], sky.stars.find(s => s.id.startsWith('name:'))]) assert.deepEqual(readSky(artistLink(s.id).slice(1)), { artist: s.id });
  assert.deepEqual(readSky(pathLink('Q1', 'name:x').slice(1)), { path: ['Q1', 'name:x'] }); assert.deepEqual(readSky('galaxy=trap'), { genre: 'trap' }); assert.deepEqual(readSky('galaxy'), { genre: null }); assert.deepEqual(readSky('region=hip-hop'), { region: 'hip-hop' }); assert.deepEqual(readSky('artist=Q1+shaped'), { artist: 'Q1', shaped: true });
  assert.equal(readSky('trap'), null); assert.equal(readSky('galaxy-rap'), null); assert.deepEqual(readSky('artist=%'), { genre: null });
  assert.equal(findStars(sky, 'asap rocky')[0], star('A$AP Rocky')); assert.equal(findStars(sky, 'beyonce')[0], star('Beyoncé'));
});

test('every photo is small, credited and freely licensed', () => {
  const photos = read('photos.json'), dir = new URL('../public/photos/', import.meta.url), files = readdirSync(dir).filter(f => f.endsWith('.webp'));
  assert.equal(files.length, Object.keys(photos).length);
  for (const [id, [author, licence, page, w, h]] of Object.entries(photos)) {
    assert.ok(existsSync(new URL(id + '.webp', dir)), id); assert.ok(author && w > 0 && h > 0, id); assert.match(licence, /^(CC|Public domain|PD|No restrictions|Attribution|FAL|GFDL|MIT)/i, id); assert.match(page, /^https:\/\/commons\.wikimedia\.org\//);
    assert.ok(statSync(new URL(id + '.webp', dir)).size < 90_000, `${id} is too big`);
  }
});

test('regions stand apart and every star is inside its own', () => {
  assert.equal(sky.regions.length, 14); const gap = (a, b) => Math.hypot(...a.at.map((v, k) => v - b.at[k])) - a.r - b.r;
  for (const a of sky.regions) { assert.ok(a.stars > 100 && a.genres.length >= 30, a.name); for (const b of sky.regions) if (a.i < b.i) assert.ok(gap(a, b) > .5, `${a.name} and ${b.name} touch`); }
  for (const s of sky.stars) { const r = sky.regions[s.region]; assert.ok(Math.hypot(s.x - r.at[0], s.y - r.at[1], s.z - r.at[2]) <= r.r * 1.07, s.name); }
  const in_ = slug => sky.regions[sky.genres[sky.bySlug.get(slug)].region].name; assert.equal(in_('mumble-rap'), 'Hip-hop'); assert.equal(in_('bebop'), 'Jazz and blues'); assert.equal(in_('techno'), 'Electronic'); assert.equal(in_('black-metal'), 'Metal');
});

test('a bloodline only goes back in time, one recorded link after another', () => {
  let longest = 0;
  for (const s of sky.stars) {
    const line = bloodline(sky, s.i); let at = s.i; longest = Math.max(longest, line.length); assert.equal(line.length > 0, s.up.length > 0, s.name);
    for (const l of line) { assert.equal(l.from, at); assert.ok(sky.stars[at].up.includes(l.link) && l.link.from === l.to); if (line.length > 1) assert.ok(era(sky.stars[l.to]) < era(sky.stars[at])); at = l.to; }
    if (line.length) { const { spots, sides } = descent(sky, s.i, line, [1, 0, 0]); assert.equal(spots.size, 1 + line.length + sides.length, s.name); for (const [i, p] of spots) assert.ok(p.every(Number.isFinite) && (i === s.i || p[1] < s.y)); }
  }
  assert.ok(longest >= 8 && longest < 30, String(longest));
  assert.deepEqual(names(bloodline(sky, star('21 Savage'))), ['Gucci Mane', 'Project Pat', 'N.W.A.', 'Run-DMC']);
});

test('time travel only ever adds artists, and ends with every dated one', () => {
  const h = history(sky, 2026); let before = 0;
  for (let y = 1900; y <= 2026; y++) { assert.ok(h.at(y) >= before); before = h.at(y); }
  assert.equal(h.at(2026) + h.undated, sky.stars.length); assert.equal(h.fresh.reduce((a, b) => a + b, 0), h.at(2026)); assert.equal(h.at(1800), h.at(1900)); assert.equal(h.at(3000), h.at(2026));
  for (const r of sky.regions) { assert.equal(h.share(2026, r.i), 1); assert.ok(h.share(1950, r.i) < 1); }
  const hop = sky.byRegion.get('hip-hop'), jazz = sky.byRegion.get('jazz-and-blues'); assert.ok(h.share(1950, jazz) > h.share(1950, hop) * 5);
});

test('the galaxy is a cloud, not a plate, and every region breaks into clumps', () => {
  const wide = k => { const v = sky.regions.map(r => r.at[k]); return Math.max(...v) - Math.min(...v); }; assert.ok(wide(1) > .6 * Math.max(wide(0), wide(2)), 'as deep as it is wide');
  for (const r of sky.regions) {
    assert.ok(Math.hypot(...r.at) > r.r + 3, r.name + ' leaves room for the black hole'); const heads = r.genres.filter(n => sky.genres[n].head === n); assert.equal(heads.length, 10, r.name);
    assert.ok(r.genres.every(n => heads.includes(sky.genres[n].head))); const y = r.genres.map(n => sky.genres[n].at[1]); assert.ok(Math.max(...y) - Math.min(...y) > r.r * .7, r.name + ' has depth');
  }
});

test('songs belong to artists in the galaxy, and time travel finds one for its year', { skip: !existsSync(new URL('../public/data/songs.json', import.meta.url)) }, () => {
  const songs = read('songs.json'), hits = chart(sky, songs);
  for (const [id, list] of Object.entries(songs)) { assert.ok(sky.byId.has(id), id); assert.ok(list.length > 0 && list.length <= 3); for (const [video, title, year] of list) { assert.match(video, /^[\w-]{11}$/); assert.ok(title && Number.isInteger(year)); } }
  for (const y of [1960, 1975, 1990, 2005, 2015]) { const h = fromYear(hits, y, {}, sky); assert.ok(h && Math.abs(h.year - y) <= 9, String(y)); }
  const first = fromYear(hits, 1995, { luck: 0 }, sky); assert.notEqual(fromYear(hits, 1995, { luck: 0, skip: new Set([first.star]) }, sky).star, first.star);
});

test('photos shown from Wikimedia are credited and freely licensed', { skip: !existsSync(new URL('../public/data/more_photos.json', import.meta.url)) }, () => {
  const more = read('more_photos.json'), here = read('photos.json');
  for (const [id, [author, licence, place, w, h]] of Object.entries(more)) { assert.ok(sky.byId.has(id) && !here[id], id); assert.ok(author && w > 0 && h > 0, id); assert.match(licence, /^(CC|Public domain|PD|No restrictions|Attribution|FAL|GFDL|MIT)/i, id); assert.match(place, /^\w\/\w\w\/[^\s?"'<>]+\.(jpe?g|png)$/i, id); }
});
