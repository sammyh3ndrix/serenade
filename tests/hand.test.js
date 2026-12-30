import test from 'node:test';
import assert from 'node:assert/strict';
import { copyOf } from '../public/beatbook.js';
import { GROOVES } from '../public/grooves.js';
import { createFingers, layersOf } from '../public/hand.js';

test('every part of every beat is held by exactly one finger', () => {
  for (const g of GROOVES.values()) { const parts = copyOf(g).parts, layers = layersOf(parts); assert.deepEqual(layers.flatMap(l => l.parts).sort((a, b) => a - b), parts.map((_, i) => i), g.id); assert.equal(layers.length, Math.min(5, parts.length), g.id); assert.equal(new Set(layers.map(l => l.finger)).size, layers.length); assert.ok(layers.every(l => l.name && l.finger >= 0 && l.finger < 5), g.id); }
});

test('a finger has to stay folded for a moment before its layer drops', () => {
  const f = createFingers(90), open = [1, 1, 1, 1, 1], one = [1, 0, 1, 1, 1]; assert.equal(f.see(one, 1000), false); assert.equal(f.see(open, 1030), false); assert.equal(f.see(one, 1060), false); assert.equal(f.see(one, 1120), false);
  assert.equal(f.see(one, 1160), true); assert.deepEqual(f.up, [true, false, true, true, true]); f.see([1, .5, 1, 1, 1], 1300); assert.equal(f.see([1, .5, 1, 1, 1], 1500), false, 'half open changes nothing');
});

test('autotune puts a wobbly, off-key voice on the right notes, and leaves breath alone', async () => {
  const { Tuner } = await import('../public/tune.js'), RATE = 48000, hz = m => 440 * 2 ** ((m - 69) / 12), C = [0, 2, 4, 5, 7, 9, 11];
  const sing = m => { const x = new Float32Array(RATE); let ph = 0, p = 0, q = 0; const r = Math.exp(-Math.PI * 90 / RATE), a = 2 * r * Math.cos(2 * Math.PI * 700 / RATE); for (let i = 0; i < RATE; i++) { ph += hz(m + .4 * Math.sin(i / 1400)) / RATE; const hit = ph >= 1 ? (ph -= 1, .1) : 0, y = hit + a * p - r * r * q; q = p; p = y; x[i] = y; } return x; };
  const run = x => { const t = new Tuner(RATE), o = Object.fromEntries(['lead', 'third', 'fifth', 'deep'].map(k => [k, new Float32Array(x.length)])); t.setNotes(C); for (let i = 0; i + 128 <= x.length; i += 128) t.run(x.subarray(i, i + 128), Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.subarray(i, i + 128)]))); return o; };
  const at = (x, f) => { let a = 0, b = 0; for (let i = 20000; i < 44000; i++) { const w = .5 - .5 * Math.cos(2 * Math.PI * (i - 20000) / 24000); a += x[i] * w * Math.cos(2 * Math.PI * f * i / RATE); b += x[i] * w * Math.sin(2 * Math.PI * f * i / RATE); } return a * a + b * b; }, power = x => x.reduce((s, v) => s + v * v, 0);
  for (const m of [45.4, 57.35, 64.7]) { const near = C.map(c => c + 12 * Math.floor(m / 12)).concat(12 * Math.ceil(m / 12)).reduce((a, n) => Math.abs(n - m) < Math.abs(a - m) ? n : a), scale = Array.from({ length: 100 }, (_, n) => n).filter(n => C.includes(n % 12)), k = scale.indexOf(near), o = run(sing(m));
    for (const [name, note] of [['lead', near], ['third', scale[k + 2]], ['fifth', scale[k + 4]], ['deep', near - 12]]) { const f = hz(note), on = [1, 2, 3, 4, 5, 6].reduce((s, h) => s + at(o[name], f * h), 0), off = [1, 2, 3, 4, 5, 6].reduce((s, h) => s + at(o[name], f * (h + .5)) + at(o[name], f * (h + .33)), 0); assert.ok(on / (on + off) > (name === 'deep' ? .93 : .97), `${m} ${name}: ${on / (on + off)}`); } }
  let seed = 1; const breath = Float32Array.from({ length: RATE }, () => { seed = seed * 16807 % 2147483647; return (seed / 2147483647 - .5) * .3; }), out = run(breath); assert.ok(Math.abs(power(out.lead) / power(breath) - 1) < .2); assert.ok(power(out.third) < power(breath) * .1);
});

test('every beat gives autotune a scale to sing in', async () => {
  const { keyOf } = await import('../public/beatbook.js'); for (const g of GROOVES.values()) { const k = keyOf(copyOf(g)); assert.ok(k.length >= 7 && k.every(n => Number.isInteger(n) && n >= 0 && n < 12), g.id); }
});
