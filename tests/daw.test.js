import test from 'node:test';
import assert from 'node:assert/strict';
import { addPart, addPattern, blank, blocksOf, canCoarsen, coarser, copyOf, dropPart, dropPattern, finer, loopOf, notesIn, patterns, readBeat, songOf, stepsOf, turnTo, writeBeat } from '../public/beatbook.js';
import { ALL, EFFECTS, PRESETS, at, kindOf, knobsOf, readSet, turned, without, writeSet } from '../public/devices.js';
import { GROOVES } from '../public/grooves.js';
import { VOICES, hitsAt } from '../public/band.js';
import { barsOf } from '../public/studio.js';

const trap = () => copyOf(GROOVES.get('trap'));
test('settings survive a link, and nothing out of range gets in', () => {
  let s = turned({}, 'tu', -3); s = turned(s, 'co', 55); assert.deepEqual(readSet(writeSet(s)), s); assert.deepEqual(turned(s, 'tu', 0), { co: 55 }); assert.deepEqual(readSet('tu99_zz4_co-5_rv1_<b>'), { tu: 24, co: 0, rv: 1 }); assert.equal(at({}, 'co'), 100);
  assert.deepEqual(without({ rv: 1, rvm: 60, tu: 2 }, 'rv'), { tu: 2 });
});
test('every sound has knobs, and every knob and preset is real', () => {
  for (const v of VOICES) for (const taped of [true, false]) { const k = knobsOf(v, taped); assert.ok(k.length >= 3, v); for (const [key, , lo, hi, start, read] of k) { assert.ok(ALL.has(key)); assert.ok(start >= lo && start <= hi); for (const x of [lo, start, hi]) assert.match(read(x), /\S/); } assert.ok(PRESETS[kindOf(v)], v); }
  for (const set of Object.values(PRESETS).flatMap(Object.values)) for (const [k, v] of Object.entries(set)) assert.equal(at(readSet(writeSet(set)), k), v, k); for (const [, own] of Object.values(EFFECTS)) for (const [, lo, hi, start, read] of Object.values(own)) for (const x of [lo, start, hi]) assert.match(read(x), /\S/);
});
test('patterns, strengths and a song survive a link', () => {
  let b = trap(); const empty = '.'.repeat(b.parts[0].steps.length - 2); b.parts[0].vel = '9' + '0'.repeat(empty.length + 1); b.parts[3].set = { gl: 40, rv: 1 }; b.master = { cp: 1, vo: -2 }; b = addPattern(b); assert.equal(b.at, 1); b.parts[0].steps = 'xx' + empty; b = turnTo(b, 0); assert.equal(patterns(b).length, 2); assert.equal(patterns(b)[1][0].steps, 'xx' + empty);
  b.song = [{ p: 0, n: 2, off: [] }, { p: 1, n: 1, off: [2, 3] }]; const back = readBeat(writeBeat(b)); assert.deepEqual(back, b); assert.equal(writeBeat(turnTo(b, 1)), writeBeat(b));
  const s = songOf(b); assert.deepEqual(s.song.map(x => x.bars), [2, 1]); assert.equal(s.song[1].play[2], undefined); assert.ok(s.tracks.every(t => t.clips.A)); assert.equal(Object.values(s.tracks[0].clips.P1)[0].slice(0, 3), '97.'); assert.equal(Object.values(s.tracks[0].clips.P0)[0][0], '9'); assert.deepEqual(s.tracks[3].set, { gl: 40, rv: 1 });
  const gone = dropPattern(b, 1); assert.equal(gone.more.length, 0); assert.equal(gone.song.length, 1); assert.equal(gone.parts[0].steps, b.parts[0].steps); const first = dropPattern(b, 0); assert.equal(first.parts[0].steps, 'xx' + empty); assert.deepEqual(first.song, [{ p: 0, n: 1, off: [2, 3] }]);
});
test('a finer grid sounds the same and can be undone', () => {
  for (const id of ['trap', 'house', 'salsa', 'bebop'].filter(i => GROOVES.has(i))) { const b = copyOf(GROOVES.get(id)); if (b.parts[0].steps.length > 64) continue; const f = finer(b); assert.equal(f.per, b.per * 2); assert.ok(readBeat(writeBeat(f)), id); assert.ok(canCoarsen(f)); assert.equal(writeBeat(coarser(f)), writeBeat(b), id); }
});
test('an empty beat is a beat, and the site’s arrangement can be taken over', () => {
  const b = blank(); assert.deepEqual(readBeat(writeBeat(b)), b); assert.equal(loopOf(b).tracks.length, 6); const t = trap(), blocks = blocksOf(t); assert.ok(blocks.length > 1); const s = songOf({ ...t, song: blocks }); assert.equal(s.song.length, blocks.length); for (const x of s.tracks) for (const c of Object.values(x.clips)) assert.ok(barsOf(c) === 1);
  assert.equal(readBeat(writeBeat(t).replace('beat=trap', 'beat=trap&song=9x4_0x0_0x2')).song.length, 1);
});
test('an instrument can be added and taken out of every pattern at once', () => {
  const b = addPattern(blank('trap')), n = b.parts.length, more = addPart(b, { ...b.parts[0], label: 'Extra' });
  assert.equal(more.parts.length, n + 1); for (const p of patterns(more)) assert.equal(p.length, n + 1);
  const less = dropPart(more, 0); assert.equal(less.parts.length, n); for (const p of patterns(less)) assert.equal(p.length, n); assert.equal(less.parts.at(-1).label, 'Extra');
});
test('notes read off a line go back as the same line', () => {
  for (const s of ['c..f..c.b..8.8_.', '0_______3___5___', '................']) assert.equal(stepsOf(notesIn(s), s.length).steps, s);
});
test('a song’s hits come from the kick, snare and hats of its beat', () => {
  for (const g of GROOVES.values()) { const n = g.parts[0].steps.length; for (let i = 0; i < n; i++) for (const v of Object.values(hitsAt(g, i))) assert.ok(v >= 0 && v <= 1); }
  const h = hitsAt(GROOVES.get('house'), 0); assert.ok(h.kick > 0);
});
