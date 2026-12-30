import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RATE, study } from '../public/ear.js';
import { GROOVES } from '../public/grooves.js';
import { hits } from '../public/band.js';
import { EFFECTS } from '../public/voice.js';
import { ARTIST_BEATS, ARTIST_FX, STYLE_FX } from '../public/styles.js';

const book = JSON.parse(readFileSync(new URL('../public/data/ear.json', import.meta.url)));
/** A rough drum machine, so the listening can be checked without a browser. */
function drum(g, bpm, seconds = 24, root = null, scale = []) {
  const x = new Float32Array(RATE * seconds), step = 60 / bpm / g.per * RATE; let seed = 11; const noise = () => (seed = seed * 16807 % 2147483647) / 1073741824 - 1;
  const put = (at, f) => { for (let i = 0; i < RATE * .2 && at + i < x.length; i++) x[at + i] += f(i / RATE); };
  for (let k = 0; k * step < x.length; k++) for (const p of g.parts) { const c = hits(p, k % p.steps.length); if (!c || c === '.') continue; const at = Math.round(k * step + 900); if (/kick|808/.test(p.voice)) put(at, t => Math.sin(2 * Math.PI * (55 * t + 2 * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 18) * .8); else if (/snare|clap/.test(p.voice)) { let l = 0; put(at, t => (l += (noise() - l) * .3) * Math.exp(-t * 22) * .9); } else if (/hat|shaker|tick/.test(p.voice)) { let l = 0; put(at, t => { const n = noise(), h = n - l; l = n; return h * Math.exp(-t * 60) * .12; }); } }
  if (root !== null) for (let b = 0; b * RATE * .5 < x.length; b++) { const n = 48 + root + scale[[0, 2, 4, 0, 3, 5, 4, 6][b % 8]], f = 440 * 2 ** ((n - 69) / 12); for (let i = 0; i < RATE * .45 && b * RATE * .5 + i < x.length; i++) x[Math.round(b * RATE * .5) + i] += (Math.sin(2 * Math.PI * f * i / RATE) + .4 * Math.sin(4 * Math.PI * f * i / RATE)) * .15; } return x;
}

test('hears how fast a beat is, whatever its speed', () => {
  for (const [id, bpm] of [['house', 123.4], ['boom-bap', 91], ['trap', 146], ['dnb', 172], ['reggaeton', 94.5]]) { const r = study(drum(GROOVES.get(id), bpm), book); assert.ok([1, 2, .5].some(k => Math.abs(r.bpm * k / bpm - 1) < .012), `${id} at ${bpm} was heard as ${r.bpm}`); assert.ok(r.styles.length > 2); }
});
test('hears the key', () => {
  for (const [root, scale] of [[9, [0, 2, 3, 5, 7, 8, 10]], [2, [0, 2, 4, 5, 7, 9, 11]]]) { const { key } = study(drum(GROOVES.get('house'), 120, 24, root, scale), book), notes = (r, m) => (m === 'major' ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10]).map(n => (n + r) % 12).sort().join(); assert.equal(notes(key.root, key.mode), scale.map(n => (n + root) % 12).sort().join()); }
});
test('silence, a hum and a snippet give nothing', () => { assert.equal(study(new Float32Array(RATE * 20), book), null); assert.equal(study(new Float32Array(RATE * 2).fill(.1), book), null); });
test('every style and artist with voice effects uses real ones', () => { for (const [id, fx] of STYLE_FX) { assert.ok(GROOVES.has(id), id); assert.ok(fx.every(f => f in EFFECTS), id); } const known = new Set(JSON.parse(readFileSync(new URL('../public/data/artists.json', import.meta.url))).artists.map(a => a[1])); for (const [n, fx] of ARTIST_FX) { assert.ok(fx.every(f => f in EFFECTS), n); assert.ok(known.has(n), n); } for (const [n, ids] of ARTIST_BEATS) assert.ok(known.has(n) && ids.every(id => GROOVES.has(id)), n); });
test('every style has been listened to', () => { assert.deepEqual(Object.keys(book).sort(), [...GROOVES.keys()].sort(), 'grooves.js changed: remake data/ear.json with tools/ear.html'); });
