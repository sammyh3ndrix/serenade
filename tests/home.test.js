import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { LONGEST, copyOf, loopOf, readBeat, setNote, writeBeat } from '../public/beatbook.js';
import { PARTS, bonds, grow, readHome, songBook, writeHome } from '../public/dna.js';
import { buildGraph } from '../public/graph.js';
import { GROOVES, grooveFor } from '../public/grooves.js';
import { buildSky, legacy } from '../public/sky.js';
import { mutate } from '../public/mutate.js';
import { beatFor, mixBeat, readSplice, writeSplice } from '../public/splice.js';
import { byVibe, vibeSlugs } from '../public/vibes.js';

globalThis.matchMedia ??= () => ({ matches: false }); // releases.js draws too, and asks for this on load
const { shard, shelve } = await import('../public/releases.js');
const json = f => JSON.parse(readFileSync(new URL(`../public/data/${f}.json`, import.meta.url)));
const graph = buildGraph(json('genres')), id = s => graph.bySlug.get(s), sky = buildSky(json('artists'), json('galaxy'), s => graph.nodes[id(s)]?.family ?? 'w'), songs = json('songs');

test('a strand grows from what someone picked, in order, with nobody repeated by accident', () => {
  for (const picks of [['artist:Q130798'], ['genre:salsa', 'genre:jazz'], ['artist:Q25095399', 'genre:house']]) {
    const s = grow(sky, songs, picks), order = s.map(x => Object.keys(PARTS).indexOf(x.part)); assert.ok(s.length >= 8, picks.join()); assert.deepEqual(order, [...order].sort()); assert.equal(new Set(s.map(x => x.video)).size, s.length);
    for (const [a, b] of bonds(sky, s)) assert.ok(sky.stars[s[a].star].down.some(l => l.to === s[b].star));
  }
  assert.ok(grow(sky, songs, ['artist:Q130798']).some(x => x.part === 'yours' && sky.stars[x.star].name === 'Kendrick Lamar')); assert.deepEqual(grow(sky, songs, ['artist:Q0', 'genre:nope', 'junk']), []);
});
test('home links survive a round trip and junk is refused', () => {
  const picks = ['artist:Q130798', 'genre:trap']; assert.deepEqual(readHome(writeHome({ picks })).picks, picks);
  const list = [...songBook(sky, songs).keys()].slice(0, 5); assert.deepEqual(readHome(writeHome({ songs: list, name: 'Late & loud +1' })), { picks: null, songs: list, name: 'Late & loud +1' });
  assert.deepEqual(readHome('playlist=<script>+javascript:1').songs, []); assert.deepEqual(readHome('dna=evil:1+genre:TRAP').picks, []); for (const bad of ['trap', 'dna', 'dna=%E0%A4%A']) assert.equal(readHome(bad), null);
});
test('every beat on the site can be opened, linked and played in the maker', () => {
  for (const g of GROOVES.values()) { const b = copyOf(g), link = writeBeat(b), again = readBeat(link); assert.ok(again, g.id); assert.equal(writeBeat(again), link, g.id); const loop = loopOf(again); assert.equal(loop.tracks.length, b.parts.length); assert.equal(loop.bar * loop.song[0].bars, b.parts[0].steps.length); }
});
test('splices, mutations and borrowed beats open in the maker too', () => {
  const opens = (g, what) => { const link = writeBeat(copyOf(g)), b = readBeat(link); assert.ok(b, what); assert.equal(writeBeat(b), link, what); loopOf(b); };
  for (let i = 0; i < graph.nodes.length; i += 9) opens(grooveFor(graph, i).groove, graph.nodes[i].slug);
  const all = [...GROOVES.keys()].filter(k => graph.bySlug.has(k)); for (let i = 0; i < 300; i++) { const [a, b, c] = [i * 7, i * 7 + 31, i * 7 + 73].map(k => id(all[k % all.length])), { groove } = beatFor(graph, { a, b, ...(i % 2 && { rest: [c] }) }); opens(groove, `${a} ${b} ${c}`); opens(mutate(groove, i + 1), `mutated ${a} ${b} ${c}`); }
});
test('the maker refuses links that are not beats', () => {
  const good = writeBeat(copyOf(GROOVES.get('trap'))); assert.ok(readBeat(good));
  for (const bad of ['beat=trap', 'beat=nope&per=4&parts=K,kick,0,,,5,x...', 'beat=trap&per=4&parts=K,constructor,0,,,5,x...', 'beat=trap&per=4&parts=K,kick,0,,,5,x..<', 'beat=trap&per=0&parts=K,kick,0,,,5,x...', `beat=trap&per=4&parts=K,kick,0,,,5,${'x'.repeat(LONGEST + 1)}`, 'beat=trap&per=4&parts=K,kick,0,,,5,x...~S,snare,0,,,5,x.']) assert.equal(readBeat(bad), null, bad);
});
test('notes can be put in, lengthened over and taken out', () => {
  assert.equal(setNote('........', 2, 7, 3), '..7__...'); assert.equal(setNote('..7__...', 3, null), '........'); assert.equal(setNote('..7____.', 3, 5, 2), '..75_...');
});
test('three and four genres mix by weight', () => {
  const s = { a: id('trap'), b: id('salsa'), beat: 0, swap: false, name: '', rest: [id('jazz')], mix: [50, 30, 20] }; assert.deepEqual(readSplice(graph, writeSplice(graph, s)), s); assert.equal(readSplice(graph, 'splice=trap+salsa+trap'), null); assert.equal(readSplice(graph, 'splice=trap+salsa+jazz+rock-music+funk'), null);
  const all = [...GROOVES.values()]; for (let i = 0; i < 600; i++) { const list = [0, 1, 2, 3].slice(0, 2 + i % 3).map(k => ({ groove: all[(i * 37 + k * 61) % all.length], w: (i * 13 + k * 29) % 101 })); if (!list.some(x => x.w)) continue; const g = mixBeat(list); assert.ok(g.parts.length && g.parts.length <= 8); assert.ok(g.bpm > 20 && g.bpm < 400); assert.ok(g.parts.every(p => p.steps.length && p.steps[0] !== '_')); }
  assert.equal(mixBeat([{ groove: GROOVES.get('trap'), w: 0 }, { groove: GROOVES.get('house'), w: 9 }]).id, 'house');
});
test('a vibe finds genres', () => {
  assert.deepEqual(vibeSlugs().filter(s => !graph.bySlug.has(s)), []); assert.ok(byVibe(graph, 'rainy late night').includes(id('trip-hop'))); assert.ok(byVibe(graph, 'gym').includes(id('hardstyle'))); assert.deepEqual(byVibe(graph, 'the of <b>'), []); assert.deepEqual(byVibe(graph, ''), []);
});
test('releases are found and sorted', () => {
  assert.equal(shard('Q2831'), '0f'); assert.equal(shard('name:kuru'), 'a2'); assert.deepEqual(readHome('album=name:kuru+8y-rZ3fdOTet3JBi4o5MNw').album, { artist: 'name:kuru', id: '8y-rZ3fdOTet3JBi4o5MNw' }); const s = shelve([['A', 2000, 0, [], 0], ['B', 2001, 2, [['X', 0]], 0], ['C', 2002, 2, [['Y', 'Q1']], 1]]); assert.deepEqual(s.map(x => [x.name, x.list.length]), [['Albums', 1], ['Singles', 1], ['Featured on', 1]]);
});
test('there are fifty legends, and their reach adds up', () => {
  assert.equal(sky.legends.length, 50); const { all, decades } = legacy(sky, sky.legends[0]); assert.ok(all >= sky.stars[sky.legends[0]].down.length); assert.ok(decades.reduce((n, d) => n + d[1], 0) <= all);
});
test('album pages: addresses, editions and matching a track to its video', async () => {
  const { edition, editions, listOf, longId, sameSong, tidyTracks, videoFor } = await import('../public/album.js'), hash = 'album=Q2831+8y-rZ3fdOTet3JBi4o5MNw';
  assert.equal(longId('8y-rZ3fdOTet3JBi4o5MNw'), 'f32fab67-77dd-3937-addc-9062e28e4c37'); assert.deepEqual(readHome(hash).album, { artist: 'Q2831', id: '8y-rZ3fdOTet3JBi4o5MNw' }); for (const bad of ['album=Q2831', 'album=x+8y-rZ3fdOTet3JBi4o5MNw', 'album=Q2831+<b>', hash + 'x']) assert.equal(readHome(bad), null);
  assert.ok(sameSong('Wanna Be Startin’ Somethin’', "Wanna Be Startin' Somethin'")); assert.ok(sameSong('LOYALTY. (feat. Rihanna)', 'Loyalty')); assert.ok(sameSong('Jóga', 'Joga')); assert.ok(!sameSong('Billie Jean (live)', 'Billie Jean')); assert.ok(!sameSong('Bad', 'Bad Blood')); assert.ok(!sameSong('Thriller - Demo', 'Thriller'));
  assert.equal(videoFor('Bad', [['aaaaaaaaaaa', 'Bad (live)'], ['bbbbbbbbbbb', 'Bad']]), 'bbbbbbbbbbb'); assert.equal(videoFor('Nope', [['aaaaaaaaaaa', 'Bad']]), null);
  const cd = (n, date) => ({ date, media: [{ format: 'CD', tracks: Array.from({ length: n }, (_, i) => ({ title: `T${i}`, length: 61000, 'artist-credit': [{ name: 'A' }] })) }, { format: 'DVD-Video', tracks: [{ title: 'Film' }] }] });
  const e = edition([cd(12, '2009'), cd(9, '1990'), cd(9, '1982'), { media: [] }]); assert.equal(e.date, '1982'); assert.deepEqual(tidyTracks(e)[0], { title: 'T0', secs: 61, by: ['A'] }); assert.equal(tidyTracks(e).length, 9); assert.equal(edition([]), null);
  // A deluxe is kept apart from the original; a reissue with the same songs, or the same name, isn't.
  const all = [{ ...cd(9, '1982'), title: 'One' }, { ...cd(9, '1983'), title: 'One' }, { ...cd(12, '1990'), title: 'One' }, { ...cd(14, '2001'), title: 'One (Deluxe)' }, { ...cd(9, '2005'), title: 'One (Remastered)' }]; assert.deepEqual(editions(all, edition(all)).map(x => [x.name, x.all.length]), [['One (Deluxe)', 14]]);
  assert.equal(listOf([{ relations: [{ url: { resource: 'https://music.youtube.com/playlist?list=OLAK5uy_l1U925dsiDi2DqlG' } }] }]), 'OLAK5uy_l1U925dsiDi2DqlG'); assert.equal(listOf([{}]), null);
});
test('a cover gives a palette, and tracks share the strand by length', async () => {
  const { palette, shares, coverOf } = await import('../public/album.js'), fill = (...parts) => parts.flatMap(([n, c]) => Array.from({ length: n }, () => [...c, 255]).flat());
  const blue = palette(fill([700, [20, 60, 200]], [200, [220, 40, 40]], [100, [250, 250, 250]])); assert.ok(blue.cool); assert.match(blue.colors[0], /^#[0-9a-f]{6}$/); assert.ok(parseInt(blue.colors[0].slice(5), 16) > 150); assert.ok(blue.colors.length >= 2 && blue.colors.length <= 3);
  const face = palette(fill([800, [224, 172, 140]], [200, [150, 130, 200]])); assert.ok(parseInt(face.colors[0].slice(5), 16) > 150, 'a face does not drown out the rest');
  for (const c of [[0, 0, 0], [128, 128, 128], [255, 255, 255]]) { const p = palette(fill([100, c])); assert.ok(p.colors.length && p.colors.every(x => /^#[0-9a-f]{6}$/.test(x))); assert.match(p.dark, /^#[0-9a-f]{6}$/); }
  assert.deepEqual(shares([0, 0]), [1, 1]); const s = shares([20, 200, 1200, 0]); assert.equal(s[0], .72); assert.equal(s[2], 2.1); assert.equal(s[3], 1); assert.match(coverOf('8y-rZ3fdOTet3JBi4o5MNw'), /f32fab67-.*front-500$/);
});
