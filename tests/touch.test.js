import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../public/vendor/three.js';
import { reach, isClose, pair, lean } from '../public/touch.js';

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
test('turning and tipping the view keeps its length and never goes over the top', () => {
  const up = new THREE.Vector3(0, 1, 0), at = () => new THREE.Vector3(0, 0, 2);
  assert.ok(lean(at(), Math.PI / 2, 0).distanceTo(new THREE.Vector3(2, 0, 0)) < 1e-6);
  for (const tilt of [-9, 9]) { const d = lean(at(), .4, tilt), a = d.angleTo(up); assert.ok(Math.abs(d.length() - 2) < 1e-6); assert.ok(a >= .099 && a <= Math.PI - .099); }
});
