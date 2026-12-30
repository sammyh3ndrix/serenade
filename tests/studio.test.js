import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { arrange, shown } from '../public/arrange.js';
import { VOICES, lengthOf } from '../public/band.js';
import { BEATS } from '../public/beats.js';
import { GROOVES } from '../public/grooves.js';
import { LEVELS } from '../public/levels.js';
import { mutate } from '../public/mutate.js';
import { spliceBeat } from '../public/splice.js';
import { notesOf } from '../public/studio.js';

const at = p => new URL(p, import.meta.url), PACKS = JSON.parse(readFileSync(at('../public/data/sounds.json'), 'utf8'));

/** Every section names clips that exist, every clip is whole bars of sounds that exist. */
function check(beat, name) {
  for (const s of beat.song) { assert.ok(s.bars > 0 && Object.keys(s.play).length, `${name}: an empty section`); for (const [id, clips] of Object.entries(s.play)) for (const c of clips.split('+')) assert.ok(beat.tracks.find(t => t.id === id)?.clips[c], `${name}: no clip ${c} in ${id}`); }
  assert.ok((beat.loop ?? 0) < beat.song.length, name); assert.ok(beat.level > .1 && beat.level < 3, `${name}: level ${beat.level}`);
  for (const t of beat.tracks) {
    assert.ok(t.clips.A, `${name} ${t.id}`); const pack = t.pack && PACKS[t.pack]; assert.ok(!t.pack || pack, `${name}: no pack ${t.pack}`);
    for (const clip of Object.values(t.clips)) {
      if (typeof clip === 'string') { if (!t.pack) assert.ok(VOICES.has(t.voice), `${name}: ${t.voice}`); for (const bar of notesOf(clip)) for (const [step, pitches] of bar) { assert.ok(step >= 0 && step < beat.bar, `${name} ${t.id}: step ${step}`); assert.ok(pitches.every(p => p > 12 && p < 110), `${name} ${t.id}: ${pitches}`); } }
      else for (const [voice, text] of Object.entries(clip)) { assert.ok(pack ? pack.hits[voice] : VOICES.has(voice.split('~')[2]), `${name}: no ${voice} in ${t.pack}`); for (const bar of text.split('|')) assert.match(bar, new RegExp(`^[1-9rtq.]{${beat.bar}}$`), `${name} ${t.id} ${voice}`); }
    }
  }
}

test('every style, mutation and splice becomes a playable arrangement, one track per drawn part', () => {
  const all = [...GROOVES.values()];
  all.forEach((g, i) => { for (const x of [g, shown(g), mutate(g, 5), mutate(g, 99), spliceBeat(g, all[(i * 37 + 11) % all.length])]) { const beat = arrange(x); assert.equal(beat.tracks.length, x.parts.length, g.id); check(beat, `${g.id} (${x.id})`); } });
});

test('hand-made beats are drawn as they play', () => {
  for (const [id, beat] of BEATS) { const g = shown(GROOVES.get(id)); assert.equal(g.source, GROOVES.get(id)); assert.equal(lengthOf(g), beat.bar * 2); assert.deepEqual(g.parts.map(p => p.label), beat.tracks.map(t => t.label)); for (const p of g.parts) assert.ok(VOICES.has(p.voice), `${id} ${p.voice}`); }
});

test('every beat has a measured level, and every sound pack is there', () => {
  for (const id of GROOVES.keys()) assert.ok(id in LEVELS, id); for (const id of BEATS.keys()) assert.ok(id + '~' in LEVELS, id);
  for (const name of Object.keys(PACKS)) { const f = at(`../public/sounds/${name}.mp3`); assert.ok(existsSync(f) && statSync(f).size > 5000, name); }
});
