import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildGraph, walk, search, layout, CLOUD } from '../public/graph.js';

const row = (slug, order = 1950, links = 1) => [slug, slug, '', order, 'e', '', '', links, '', ''];
const small = edges => buildGraph({ genres: ['a', 'b', 'c', 'd'].map((s, i) => row(s, 1950 + i)), edges });
const data = JSON.parse(readFileSync(new URL('../public/data/genres.json', import.meta.url)));
const graph = buildGraph(data);
const id = s => graph.bySlug.get(s);

test('walk survives loops and visits each genre once', () => {
  const g = small([[1, 0, 1], [2, 1, 1], [0, 2, 1]]);
  assert.deepEqual(walk(g, 0, 'parents').ids.sort(), [1, 2]);
});

test('walk caps results but still counts everything', () => {
  const g = small([[1, 0, 0], [2, 0, 0], [3, 2, 0]]);
  const w = walk(g, 0, 'kids', 1);
  assert.equal(w.ids.length, 1);
  assert.equal(w.total, 3);
});

test('a genre can have several parents', () => {
  const parents = graph.nodes[id('trip-hop')].parents.map(p => graph.nodes[p.to].slug);
  for (const p of ['hip-hop', 'dub-and-toasting', 'ambient', 'soul']) assert.ok(parents.includes(p), p);
});

test('data has unique slugs and valid links', () => {
  assert.equal(graph.bySlug.size, data.genres.length);
  assert.ok(data.genres.length > 5000);
  const seen = new Set();
  for (const [c, p, t] of data.edges) {
    assert.ok(data.genres[c] && data.genres[p] && c !== p && t >= 0 && t <= 3);
    assert.ok(!seen.has(c + ':' + p));
    seen.add(c + ':' + p);
  }
});

test('search prefers exact names and ignores accents', () => {
  assert.equal(graph.nodes[search(graph, 'ambient')[0]].slug, 'ambient');
  assert.equal(graph.nodes[search(graph, 'musique concrete')[0]].slug, 'musique-concrete');
  assert.deepEqual(search(graph, '  '), []);
});

test('corrections survive a rebuild', () => {
  const parents = s => graph.nodes[id(s)].parents.map(p => graph.nodes[p.to].slug);
  assert.ok(parents('dark-trap').includes('trap'));
  for (const p of ['memphis-rap', 'dungeon-synth']) assert.ok(parents('dungeon-rap').includes(p), p);
  assert.equal(graph.nodes[id('psychedelic-rap')].family, 'r');
  assert.equal(id('psychedelic-hip-hop'), undefined);
  assert.equal(search(graph, 'psychedelic hip-hop')[0], id('psychedelic-rap'));
});

test('cloud rap keeps its hand-placed layout', () => {
  const v = layout(graph, id('cloud-rap'));
  for (const [slug, p] of Object.entries(CLOUD)) assert.deepEqual(v.tree.get(id(slug)), p, slug);
});

test('every genre in the map can be laid out', () => {
  for (const n of graph.nodes) {
    const v = layout(graph, n.i);
    for (const i of v.ids) {
      assert.ok(v.helix.has(i) && v.tree.get(i)?.every(Number.isFinite), `${n.slug} > ${graph.nodes[i].slug}`);
    }
    assert.ok(Number.isFinite(v.top) && Number.isFinite(v.bottom), n.slug);
    for (const l of v.links) assert.ok(v.role.has(l.a) && v.role.has(l.b));
  }
});
