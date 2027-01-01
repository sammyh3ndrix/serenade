import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildGraph, walk } from '../public/graph.js';
import { GROOVES, grooveFor } from '../public/grooves.js';
import { VOICES, isPitched, lengthOf, lowest } from '../public/band.js';
import { SOUND, soundFor } from '../public/sound.js';
import { mutate } from '../public/mutate.js';
import { NOW, AS_OF } from '../public/now.js';
import { VIDEOS } from '../public/videos.js';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const graph = buildGraph(JSON.parse(read('../public/data/genres.json')));

test('every curated genre has a breakdown', () => {
  const names = read('../tools/curated.txt').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('|')[2]);
  const covered = new Set(Object.keys(SOUND).map(s => graph.nodes[graph.bySlug.get(s)]?.name));
  assert.deepEqual(names.filter(n => !covered.has(n)), []);
  for (const slug of Object.keys(SOUND)) assert.ok(graph.bySlug.has(slug), slug);
});

test('breakdowns are complete', () => {
  for (const [slug, s] of Object.entries(SOUND)) {
    assert.ok(s.tempo && s.sign && Object.values(s.parts).every(Boolean), slug);
    assert.ok(s.who.length && s.who.every(w => w.length === 3 && w[0] && w[1]), slug);
    if (s.beat) {
      assert.ok(s.beat[0] > 40 && s.beat[0] < 220, slug);
      for (const steps of s.beat.slice(1, 4)) assert.match(steps, /^[x.]{16}$/, slug);
    }
  }
});

test('a genre without a breakdown points to an ancestor that has one', () => {
  const id = graph.nodes.find(n => !SOUND[n.slug] && n.parents.some(p => graph.nodes[p.to].slug === 'house')).i;
  const hit = soundFor(graph, id, walk);
  assert.notEqual(hit.from, id);
  assert.ok(SOUND[graph.nodes[hit.from].slug]);
});

test('videos belong to real genres and are well formed', () => {
  for (const [slug, v] of Object.entries(VIDEOS)) {
    assert.ok(graph.bySlug.has(slug), slug);
    assert.match(v[0], /^[\w-]{11}$/, slug);
    assert.ok(v[1] && v[2], slug);
  }
  assert.equal(new Set(Object.values(VIDEOS).map(v => v[0])).size, Object.keys(VIDEOS).length);
});

test('every genre has a groove that the band can play', () => {
  for (const g of GROOVES.values()) {
    assert.ok(g.bpm >= 50 && g.bpm <= 240 && g.per > 0, g.id);
    assert.ok(g.parts.length >= 2 && g.parts.length <= 8, g.id);
    assert.equal(new Set(g.parts.map(p => p.color)).size, g.parts.length, g.id);
    for (const p of g.parts) {
      assert.ok(VOICES.has(p.voice), `${g.id} ${p.voice}`);
      assert.equal(lengthOf(g) % p.steps.length, 0, `${g.id} ${p.label}`);
      assert.match(p.steps, isPitched(p.voice) ? /^[0-9a-z._]+$/ : /^[xortq.-]+$/, `${g.id} ${p.label}`);
      assert.match(p.steps, isPitched(p.voice) ? /[0-9a-z]/ : /[xortq-]/, `${g.id} ${p.label}`);
    }
  }
  for (const n of graph.nodes) assert.ok(grooveFor(graph, n.i)?.groove.parts.length, n.slug);
});

test('genres get instruments that suit them', () => {
  const of = slug => grooveFor(graph, graph.bySlug.get(slug));
  for (const [slug, groove] of [['bachata', 'bachata'], ['vaporwave', 'vaporwave'], ['opera', 'opera'], ['trap', 'trap'], ['tango', 'tango']]) assert.deepEqual([of(slug).groove.id, of(slug).own], [groove, true], slug);
  assert.equal(of('asturian-folk-music').groove.id, 'bagpipe');
  assert.equal(of('asturian-folk-music').own, false);
  assert.deepEqual(of('tuba-music').groove.parts.map(p => p.voice), ['tuba', 'tuba']);
});

test('the same number is the same note on every instrument', () => {
  for (const v of VOICES) if (isPitched(v)) assert.equal(lowest(v) % 12, 0, v);
});

test('digicore and its relatives each have their own beat, with the hats producers give them', () => {
  for (const id of ['digicore', 'jerk', 'sigilkore', 'krushclub', 'dariacore']) {
    const { groove, own } = grooveFor(graph, graph.bySlug.get(id));
    assert.deepEqual([groove.id, own], [id, true]);
    // Two producers' digicore grids run single sixteenths into the bar; jerk has open hats only; the others roll.
    assert.match(groove.parts.find(p => p.voice === 'tick' || p.voice === 'hat').steps, { digicore: /xxx/, jerk: /^[o.]+$/ }[id] ?? /[rtq]/, id);
  }
});

test('current artists belong to real genres and are complete', () => {
  assert.match(AS_OF, /^[A-Z][a-z]+ 20\d\d$/);
  for (const [slug, list] of Object.entries(NOW)) {
    assert.ok(graph.bySlug.has(slug), slug);
    assert.ok(list.length && list.every(w => w.length === 3 && w[0] && w[1]), slug);
    assert.equal(new Set(list.map(w => w[0])).size, list.length, slug);
  }
});

test('the artist map has one record per artist and knows everyone named on the page', () => {
  const { artists, genres } = JSON.parse(read('../public/data/artists.json'));
  assert.equal(new Set(artists.map(a => a[0])).size, artists.length);
  assert.ok(artists.every(a => /^(Q\d+|name:.+)$/.test(a[0]) && a[1]));
  for (const [slug, roles] of Object.entries(genres)) {
    assert.ok(graph.bySlug.has(slug), slug);
    for (const list of Object.values(roles)) assert.ok(list.every(i => artists[i]), slug);
  }
  for (const [slug, s] of Object.entries(SOUND)) assert.equal(genres[slug].shaped.length, s.who.length, slug);
  for (const [slug, l] of Object.entries(NOW)) assert.equal(genres[slug].now.length, l.length, slug);
});

test('every style mutates into new beats that stay in style', () => {
  for (const g of GROOVES.values()) {
    const total = lengthOf(g), made = new Set();
    for (let seed = 1; seed <= 25; seed++) {
      const m = mutate(g, seed * 7919); made.add(m.parts.map(p => p.steps).join('|'));
      assert.deepEqual(m, mutate(g, seed * 7919), g.id);
      assert.equal(m.parts.length, g.parts.length); assert.ok(Math.abs(m.bpm / g.bpm - 1) < .06, g.id);
      const keys = new Set();
      m.parts.forEach((p, i) => {
        const was = g.parts[i], at = k => was.steps[k % total % was.steps.length];
        assert.equal(p.steps.length % total, 0, g.id);
        if (isPitched(p.voice)) {
          assert.match(p.steps, /^[0-9a-z._]+$/, g.id);
          assert.ok([...p.steps].every(c => '._'.includes(c) || was.steps.includes(c)), `${g.id} ${p.label}: a note from outside the style`);
          keys.add(lowest(p.voice) + p.shift - lowest(was.voice) - (was.shift ?? 0));
        } else {
          assert.match(p.steps, /^[xo\-.rtq_]+$/, g.id);
          if (/^(kick|snare|crack|clap)$/.test(p.voice)) for (let k = 0; k < p.steps.length; k++) if (k % total % g.per === 0) assert.equal(p.steps[k], at(k), `${g.id} ${p.label}: lost a main beat`);
          if (/^(bell|wood|block|gong|triangle|castanet|rim)$/.test(p.voice)) for (let k = 0; k < p.steps.length; k++) assert.equal(p.steps[k], at(k), `${g.id} ${p.label}`);
        }
      });
      assert.ok(keys.size < 2, `${g.id}: instruments in different keys`);
    }
    assert.ok(made.size > 4, `${g.id} only has ${made.size} beats`);
  }
});
