import test from 'node:test';
import assert from 'node:assert/strict';
import { effectsFor, moveTo } from '../public/styles.js';

test('a beat is moved to the song’s key by the shortest way', () => {
  const minor = r => [0, 2, 3, 5, 7, 8, 10].map(n => (n + r) % 12);
  assert.equal(moveTo(minor(0), { root: 0, mode: 'minor' }), 0); assert.equal(moveTo(minor(0), { root: 2, mode: 'minor' }), 2); assert.equal(moveTo(minor(0), { root: 10, mode: 'minor' }), -2);
  assert.equal(moveTo(minor(9), { root: 0, mode: 'major' }), 0, 'A minor and C major share their notes'); assert.equal(moveTo([], { root: 3, mode: 'major' }), 0); for (let r = 0; r < 12; r++) assert.ok(Math.abs(moveTo(minor(4), { root: r, mode: 'major' })) <= 6);
});
test('voice effects follow the artist first, then the style', () => {
  assert.equal(effectsFor('A$AP Rocky', ['trap']).from, 'artist'); assert.ok(effectsFor('A$AP Rocky', []).fx.includes('deep')); assert.deepEqual(effectsFor('Nobody', ['nope', 'trap']), { fx: ['tune', 'reverb'], from: 'style' }); assert.equal(effectsFor(undefined, []).from, null);
});
