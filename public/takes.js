// Songs people record over their beats: how takes fit together, and where they are kept. Everything stays in this browser.
import { readBeat } from './beatbook.js';

/* ---------- the shape of a song ---------- */
/** An arrangement made longer by going round its middle again until it lasts about this many seconds. */
export function stretch(full, seconds) {
  const long = full.bar * 60 / full.bpm / full.per, song = full.song.slice(), length = () => song.reduce((n, s) => n + s.bars, 0) * long, round = full.song.slice(full.loop ?? 0);
  for (let i = 0; length() < seconds - long * round[i % round.length].bars / 2; i++) song.push(round[i % round.length]);
  return { ...full, song };
}
/** The parts of a song as [from, to] in seconds. */
export function partsOf(full) { const long = full.bar * 60 / full.bpm / full.per; let t = 0; return full.song.map(s => [t, t += s.bars * long]); }

/* A song: { id, link, seconds, beat: how loud the beat is, picks: [take id or null for each part], order: [take ids] }
   A take: { id, song, at: where in the song it starts, rate, data, bpm, fx: [effects], moves: [[when, [effects]], ...] if a hand changed them, loud, nudge, layer }
   A take's data is the dry voice, so its effects can be changed long after. */
export const endOf = t => t.at + t.nudge + t.data.length / t.rate;
/** Which take is heard when: [{ take, from, to }]. Layers play whole. A pick may start early and ring on where nobody else is singing, so first and last words aren't cut. */
export function plan(song, takes, parts) {
  const out = [], by = new Map(takes.map(t => [t.id, t])), total = parts.at(-1)?.[1] ?? 0, pick = k => { const t = by.get(song.picks[k]); return t && !t.layer ? t : null; };
  const add = (take, from, to) => { from = Math.max(0, from, take.at + take.nudge); to = Math.min(total + 1.5, to, endOf(take)); if (to - from > .02) out.push({ take, from, to }); };
  for (let k = 0; k < parts.length; k++) { const take = pick(k); if (!take) continue; let n = k; while (n + 1 < parts.length && pick(n + 1) === take) n++; add(take, k && pick(k - 1) ? parts[k][0] : parts[k][0] - 2.5, n + 1 < parts.length && pick(n + 1) ? parts[n][1] : parts[n][1] + 1.5); k = n; }
  for (const take of takes) if (take.layer) add(take, -Infinity, Infinity); return out;
}
/** A new take is heard wherever it covers at least half a part, or a part nobody has sung yet. */
export function choose(song, take, parts) {
  if (take.layer) return song.picks; return parts.map(([a, b], k) => { const over = Math.min(b, endOf(take)) - Math.max(a, take.at + take.nudge); return over > (b - a) / 2 || (over > .5 && !song.picks[k]) ? take.id : song.picks[k] ?? null; });
}
/** Splits a recording that went round and round into one stretch for each time round: [from, to] in samples, each with a little before and after. The last one counts only if most of it was sung. */
export function rounds(length, rate, lead, long, margin = .4) {
  const out = []; for (let k = 0; ; k++) { const from = lead + k * long, to = from + long, got = Math.min(length / rate, to) - from; if (got < long * .6) break; out.push([Math.max(0, Math.round((from - margin) * rate)), Math.min(length, Math.round((to + margin) * rate))]); } return out;
}
/** How much to turn a voice up or down so it sits over the beat, going by the loud parts only, and what went wrong with it if anything did. */
export function gauge(data, rate) {
  const size = Math.round(rate * .05), all = []; let peak = 0, over = 0; for (let i = 0; i + size <= data.length; i += size) { let s = 0; for (let k = i; k < i + size; k++) { const v = Math.abs(data[k]); s += v * v; if (v > peak) peak = v; if (v > .985) over++; } all.push(Math.sqrt(s / size)); }
  all.sort((a, b) => b - a); const top = all.slice(0, Math.max(1, Math.round(all.length * .25))), level = Math.sqrt(top.reduce((a, v) => a + v * v, 0) / top.length) || 0;
  return { gain: level > .0005 ? Math.max(.25, Math.min(12, .16 / level)) : 1, trouble: peak < .003 ? 'quiet' : over > rate * .002 ? 'loud' : null };
}

/* ---------- can the mic hear the speakers? ---------- */
/** Three short sweeps, unevenly spaced so nothing else sounds like them. */
export function beeps(rate) {
  const out = new Float32Array(Math.round(rate * .72)), n = Math.round(rate * .07); for (const at of [0, .23, .62]) { let ph = 0; for (let i = 0; i < n; i++) { const k = i / n; ph += 2 * Math.PI * 900 * 4 ** k / rate; out[Math.round(at * rate) + i] = Math.sin(ph) * Math.sin(Math.PI * k) ** 2 * .5; } } return out;
}
/** Looks for the beeps in what the mic picked up. lag: seconds until they arrived. level: how loud they came back compared with how they went out. heard: loud enough to end up in a take. */
export function listenFor(sent, got, rate) {
  const on = []; for (let i = 0; i < sent.length; i += 2) if (sent[i]) on.push(i); let power = 0; for (const i of on) power += sent[i] ** 2;
  const most = got.length - sent.length, all = new Float32Array(Math.max(0, most)); let best = 0, sum = 0; for (let lag = 0; lag < most; lag++) { let s = 0; for (const i of on) s += sent[i] * got[lag + i]; s = Math.abs(s) / power; all[lag] = s; sum += s * s; if (s > all[best]) best = lag; }
  const level = all[best] ?? 0, clear = level / (Math.sqrt(sum / most) || 1); return { lag: best / rate, level, found: clear > 7, heard: clear > 7 && level > .004 };
}

/* ---------- keeping them ---------- */
let db = null;
const open = () => db ??= new Promise((done, fail) => { const r = indexedDB.open('serenade', 1); r.onupgradeneeded = () => { r.result.createObjectStore('songs', { keyPath: 'id' }); r.result.createObjectStore('takes', { keyPath: 'id' }).createIndex('song', 'song'); }; r.onsuccess = () => done(r.result); r.onerror = () => { db = null; fail(r.error); }; });
const ask = async (store, mode, f) => { const t = (await open()).transaction(store, mode), r = f(t.objectStore(store)); return new Promise((done, fail) => { t.oncomplete = () => done(r?.result); t.onerror = t.onabort = () => fail(t.error); }); };
/** A beat's address without its name, so renaming a beat doesn't lose its takes. */
export const bare = link => link.replace(/&name=[^&]*/, '');
export const newSong = link => ({ id: crypto.randomUUID(), link: bare(link), seconds: 60, beat: 1, picks: [], order: [] });
export const findSong = async link => (await ask('songs', 'readonly', s => s.getAll())).find(s => s.link === bare(link) && s.order.length && readBeat(s.link)) ?? null;
export const saveSong = song => ask('songs', 'readwrite', s => s.put(song));
export const getTakes = async song => { const all = await ask('takes', 'readonly', s => s.index('song').getAll(song.id)); return song.order.map(id => all.find(t => t.id === id)).filter(Boolean).map(t => ({ ...t, data: Float32Array.from(t.data, v => v / 32767) })); };
export const saveTake = take => ask('takes', 'readwrite', s => s.put({ ...take, data: Int16Array.from(take.data, v => Math.max(-1, Math.min(1, v)) * 32767) }));
export const dropTake = id => ask('takes', 'readwrite', s => s.delete(id));
