import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const data = f => JSON.parse(readFileSync(new URL('../public/data/' + f, import.meta.url), 'utf8'));
test('the search knows every song that can be played (run tools/index_songs.py after changing songs)', () => {
  const titles = data('titles.json'), has = new Map(Object.entries(titles).map(([id, l]) => [id, new Set(l)])); for (const l of Object.values(titles)) for (let i = 0; i < l.length; i += 2) { assert.match(l[i], /^[\w-]{11}$/); assert.ok(l[i + 1]); }
  for (const [id, rows] of Object.entries(data('songs.json'))) for (const [v] of rows) assert.ok(has.get(id)?.has(v), id);
  for (const f of readdirSync(new URL('../public/data/videos/', import.meta.url))) for (const [id, rows] of Object.entries(data('videos/' + f))) for (const [v, t] of rows) assert.ok(has.get(id).has(v) || [...has.get(id)].some(x => x.toLowerCase() === t.toLowerCase()), `${id} ${t}`);
});
