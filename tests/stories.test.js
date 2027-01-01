// The researched genres: every story is complete, sourced and says things the way the app does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const read = p => JSON.parse(readFileSync(new URL('../public/data/' + p, import.meta.url), 'utf8')), { genres } = read('genres.json');
const files = readdirSync(new URL('../public/data/stories', import.meta.url)).map(f => f.replace('.json', ''));
const known = new Set([...read('artists.json').artists, ...read('galaxy.json').people].map(a => a[0])), link = u => assert.match(u, /^https?:\/\/[^\s/]+\.[^\s/]+/);

test('every genre marked as having a story has one, and no story is left over', () => { assert.deepEqual(genres.filter(g => g[11]).map(g => g[0]).sort(), files.sort()); assert.ok(files.length > 40); });
test('stories are sourced and only link to artists we have', () => {
  for (const f of files) {
    const s = read(`stories/${f}.json`); assert.match(s.asof, /^[A-Z][a-z]+ 20\d\d$/, f); assert.ok(s.sources.length >= 2, f); s.sources.forEach(link); assert.ok(s.shaped.length + s.now.length, f);
    for (const [name, what, id] of s.shaped) { assert.ok(name && what, f); assert.ok(!id || known.has(id), `${f} ${name}`); }
    for (const [name, what, url, id] of s.now) { assert.ok(name && what, f); link(url); assert.ok(!id || known.has(id), `${f} ${name}`); }
  }
});
test('stories stick to the music', () => { for (const f of files) assert.doesNotMatch(JSON.stringify([genres.find(g => g[0] === f)[5], read(`stories/${f}.json`).shaped]), /\b(abus|alleg|assault|arrest|convict|lawsuit|rape\b|murdered)|—/i, f); });

test('entries the owner ruled out are gone, and nothing points at them', () => {
  const out = ['coon-song', 'comedy', 'parody', 'cyberpunk', 'science-fiction', 'adhan', 'rapping'], people = read('artists.json'), sky = read('galaxy.json'), slugs = new Set(genres.map(g => g[0]));
  for (const s of out) assert.ok(!slugs.has(s) && !people.genres[s], s);
  assert.deepEqual(sky.genres.filter(g => !slugs.has(g[0]) || !people.genres[g[0]]), []); assert.ok(genres.find(g => g[0] === 'hip-hop')[10].includes('Rapping'));
  const all = people.artists.length + sky.people.length, placed = new Set(Object.values(people.genres).flatMap(g => Object.values(g).flat())); assert.ok(people.artists.every((_, i) => placed.has(i)), 'every artist still has a genre'); assert.ok([...placed].every(i => i < all));
});
