import test from 'node:test';
import assert from 'node:assert/strict';
import { reach, isClose, pair } from '../public/touch.js';

test('the map only slides once it is zoomed in, and further the closer it is', () => {
  assert.equal(reach(40, 40), 0); assert.equal(reach(46, 40), 0);
  assert.ok(reach(10, 40) > reach(30, 40) && reach(30, 40) > 0);
});
test('a swipe scrolls the page until the map is properly zoomed in', () => {
  assert.equal(isClose(40, 40), false); assert.equal(isClose(38, 40), false); assert.equal(isClose(20, 40), true);
});
test('two fingers give a middle and a gap that never reaches nothing', () => {
  assert.deepEqual(pair([{ x: 0, y: 0 }, { x: 60, y: 80 }]), { x: 30, y: 40, gap: 100 });
  assert.equal(pair([{ x: 5, y: 5 }, { x: 5, y: 5 }]).gap, 20);
});
