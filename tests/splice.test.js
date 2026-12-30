import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildGraph, layout, search } from '../public/graph.js';
import { GROOVES } from '../public/grooves.js';
import { VOICES, isPitched, lengthOf } from '../public/band.js';
import { mutate } from '../public/mutate.js';
import { already, beatFor, born, nearest, readSplice, spliceBeat, writeSplice } from '../public/splice.js';

const graph = buildGraph(JSON.parse(readFileSync(new URL('../public/data/genres.json', import.meta.url)))), id = s => graph.bySlug.get(s);

test('a splice link brings back exactly the same splice', () => {
  const s = { a: id('trap'), b: id('shoegaze'), beat: 4294967295, swap: true, name: 'Fog & trap = 100% #1 + é' };
  assert.deepEqual(readSplice(graph, writeSplice(graph, s)), s);
  assert.equal(writeSplice(graph, { a: s.a, b: s.b }), 'splice=trap+shoegaze');
});

test('broken splice links are ignored', () => {
  for (const bad of ['', 'trap', 'splice=trap', 'splice=trap+trap', 'splice=trap+not-a-genre', 'splice=__proto__+trap']) assert.equal(readSplice(graph, bad), null, bad);
  const odd = readSplice(graph, 'splice=trap+jazz&beat=-4&name=' + 'x'.repeat(500) + '%'); assert.equal(odd.beat, 0); assert.equal(odd.name.length, 40);
});

test('a splice never changes the real map', () => {
  const a = id('trap'), b = id('shoegaze'), kids = graph.nodes[a].kids.length, n = born(graph, { a, b, name: 'Zzqx test' });
  assert.equal(graph.nodes[a].kids.length, kids); assert.equal(born(graph, { a, b, name: '' }), n);
  assert.deepEqual(search(graph, 'Zzqx'), []); assert.ok(!nearest(graph, [a, b]).includes(n.i));
  const l = layout(graph, n.i);
  assert.equal(l.helix.get(a)[1], 0); assert.equal(l.helix.get(b)[1], 1); assert.ok(l.ids.length > 8);
  assert.ok([a, b].every(i => l.helix.get(i)[0] > -2.2), 'parents sit right under the splice');
});

test('mixes that already happened are recognised, and close ones are found', () => {
  assert.equal(graph.nodes[already(graph, id('jazz'), id('hip-hop'))].slug, 'jazz-rap');
  assert.equal(already(graph, id('opera'), id('techno')), null);
  assert.ok(nearest(graph, [id('trap'), id('shoegaze')]).includes(id('cloud-rap')));
});

test('any two styles splice into one playable beat', () => {
  const all = [...GROOVES.values()];
  for (const x of all) for (const y of all) {
    if (x === y) continue;
    const g = spliceBeat(x, y), n = lengthOf(g), at = `${x.id} + ${y.id}`;
    assert.ok(g.parts.length > 0 && g.parts.length <= 8 && n <= 256 && n % g.per === 0, at); assert.ok(g.bpm >= 40 && g.bpm < 280, `${at} ${g.bpm}`);
    assert.equal(new Set(g.parts.map(p => p.label.toLowerCase())).size, g.parts.length, at);
    for (const p of g.parts) {
      assert.ok(VOICES.has(p.voice) && Number.isFinite(p.shift ?? 0) && p.steps.length === n, at);
      assert.match(p.steps, isPitched(p.voice) ? /^[0-9a-z.][0-9a-z._]*$/ : /^[xo\-.rtq_]+$/, at);
    }
  }
});

test('a splice keeps the drums of one and the tune of the other, and can mutate', () => {
  const s = { a: id('trap'), b: id('shoegaze') }, { groove } = beatFor(graph, s), other = beatFor(graph, { ...s, swap: true }).groove;
  assert.equal(groove.credit, 'Drums from Trap, melody from Shoegaze'); assert.equal(other.credit, 'Drums from Shoegaze, melody from Trap');
  assert.ok(groove.parts.some(p => p.voice === '808')); assert.equal(mutate(groove, 5).parts.length, groove.parts.length);
});
