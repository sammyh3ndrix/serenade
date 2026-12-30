import test from 'node:test';
import assert from 'node:assert/strict';
import { arrange } from '../public/arrange.js';
import { copyOf, grooveOf, readBeat, writeBeat } from '../public/beatbook.js';
import { GROOVES } from '../public/grooves.js';
import { bare, beeps, choose, gauge, listenFor, partsOf, plan, rounds, stretch } from '../public/takes.js';

const take = (id, at, seconds, more) => ({ id, at, rate: 100, data: new Float32Array(seconds * 100), nudge: 0, layer: false, ...more }), parts = [[0, 8], [8, 16], [16, 24]];

test('a song can be made as long as asked, out of whole parts, for every beat', () => {
  for (const g of GROOVES.values()) { const full = arrange(grooveOf(copyOf(g))); for (const s of [0, 60, 180]) { const p = partsOf(stretch(full, s)); assert.ok(p.at(-1)[1] >= s * .85 && p.at(-1)[1] <= Math.max(s * 1.2, partsOf(full).at(-1)[1] + .01), `${g.id} ${s} ${p.at(-1)[1]}`); p.forEach(([a, b], i) => assert.ok(b > a && a === (i ? p[i - 1][1] : 0))); } }
});

test('each part plays the take picked for it, and only that one', () => {
  const a = take('a', -1, 26), b = take('b', 7, 10), song = { picks: ['a', 'b', 'a'] }, p = plan(song, [a, b], parts).map(x => [x.take.id, x.from, x.to]);
  assert.deepEqual(p, [['a', 0, 8], ['b', 8, 16], ['a', 16, 25]]);
  assert.deepEqual(plan({ picks: [null, 'b', null] }, [a, b], parts).map(x => [x.from, x.to]), [[7, 17]], 'with nobody around it, a take keeps its first and last words');
  assert.deepEqual(plan({ picks: ['a', 'a', 'a'] }, [a, { ...b, layer: true }], parts).map(x => [x.take.id, x.from, x.to]), [['a', 0, 25], ['b', 7, 17]], 'a layer plays over the picks');
  assert.deepEqual(plan({ picks: ['gone', null, null] }, [a], parts), []);
});

test('a new take is used where it was sung and leaves the rest alone', () => {
  assert.deepEqual(choose({ picks: ['a', 'a', null] }, take('b', 7.5, 9), parts), ['a', 'b', null]);
  assert.deepEqual(choose({ picks: ['a', 'a', null] }, take('b', 7.5, 3), parts), ['a', 'a', null], 'a take that stopped early does not replace a whole one');
  assert.deepEqual(choose({ picks: [null, null, null] }, take('b', 0, 3), parts), ['b', null, null]);
});

test('going round and round gives one take for each time round', () => {
  assert.equal(rounds(100 * 26, 100, 2, 8).length, 3); assert.equal(rounds(100 * 23, 100, 2, 8).length, 3); assert.equal(rounds(100 * 20, 100, 2, 8).length, 2); assert.equal(rounds(100 * 3, 100, 2, 8).length, 0); assert.deepEqual(rounds(2600, 100, 2, 8)[1], [960, 1840]);
});

test('the headphones check hears beeps through noise, times them, and is not fooled by noise alone', () => {
  const rate = 48000, sent = beeps(rate); let seed = 7; const noise = v => (seed = seed * 16807 % 2147483647, (seed / 2147483647 - .5) * v);
  for (const [level, heard] of [[.2, true], [.02, true], [0, false]]) { const got = Float32Array.from({ length: rate * 1.5 }, () => noise(.02)), at = 4321; sent.forEach((v, i) => { got[at + i] += v * level; }); const r = listenFor(sent, got, rate); assert.equal(r.heard, heard, String(level)); if (heard) { assert.ok(Math.abs(r.lag * rate - at) <= 2, String(r.lag * rate)); assert.ok(Math.abs(r.level - level) < level * .15); } }
  const faint = Float32Array.from({ length: rate * 1.5 }, () => noise(.0006)); sent.forEach((v, i) => { faint[999 + i] += v * .002; }); assert.equal(listenFor(sent, faint, rate).heard, false, 'a whisper from an earcup is fine');
});

test('takes are levelled, and silence and clipping are noticed', () => {
  const tone = v => Float32Array.from({ length: 48000 }, (_, i) => Math.max(-1, Math.min(1, Math.sin(i / 20) * v))); assert.ok(gauge(tone(.05), 48000).gain > gauge(tone(.5), 48000).gain * 5); assert.equal(gauge(tone(.001), 48000).trouble, 'quiet'); assert.equal(gauge(tone(1.6), 48000).trouble, 'loud'); assert.equal(gauge(tone(.3), 48000).trouble, null);
});

test('voice effects travel in the address, and takes find their beat whatever it is called', () => {
  const b = { ...copyOf(GROOVES.get('trap')), fx: ['tune', 'echo'], name: 'Late & loud' }, back = readBeat(writeBeat(b)); assert.deepEqual(back.fx, ['tune', 'echo']); assert.equal(back.name, 'Late & loud'); assert.deepEqual(readBeat(writeBeat(b).replace('tune_echo', 'constructor_echo_echo')).fx, ['echo']); assert.equal(bare(writeBeat(b)), bare(writeBeat({ ...b, name: 'Other' })));
});
