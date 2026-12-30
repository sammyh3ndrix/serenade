// Listens to a song and says how it moves: tempo, key, swing, and which style it is closest to. It takes no notes or sounds from the song.
// Runs on this device, in a worker of its own. Also a plain module, for the tests.
export const RATE = 22050; // songs are brought to this first
const HOP = 256, FPS = RATE / HOP;

function fft(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, half = len >> 1; for (let k = 0; k < half; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += len) { const j = i + half, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; } } }
}
/** How loud every pitch bin is, one window at a time. */
function* windows(x, size, hop) {
  const w = Float32Array.from({ length: size }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / size)), re = new Float32Array(size), im = new Float32Array(size), mag = new Float32Array(size / 2);
  for (let at = 0; at + size <= x.length; at += hop) { for (let i = 0; i < size; i++) re[i] = x[at + i] * w[i]; im.fill(0); fft(re, im); for (let i = 0; i < mag.length; i++) mag[i] = Math.hypot(re[i], im[i]); yield mag; }
}
/** Three lines that jump whenever something is struck: down low, in the middle, and up high. tone: how loud each part of the range is overall. */
function strikes(x) {
  const tone = new Float32Array(20), edges = Array.from({ length: 21 }, (_, i) => Math.round(2 * 256 ** (i / 20))); let frames = 0; const hz = RATE / 1024, zones = [[35, 130], [180, 2600], [5200, 10500]].map(z => z.map(f => Math.round(f / hz))), out = [[], [], []]; let last = null;
  for (const mag of windows(x, 1024, HOP)) { const now = mag.map(v => Math.log1p(v * 8)); zones.forEach(([a, b], k) => { let s = 0; if (last) for (let i = a; i < b; i++) { const d = now[i] - last[i]; if (d > 0) s += d; } out[k].push(s / (b - a)); }); last = now; frames++; for (let b = 0; b < 20; b++) { let t = 0; const to = Math.max(edges[b] + 1, edges[b + 1]); for (let i = edges[b]; i < to; i++) t += now[i] ?? 0; tone[b] += t / (to - edges[b]); } }
  return { tone: tone.map(v => v / (frames || 1)), lines: out.map(line => { const n = line.length, wide = Math.round(FPS * .4), sum = new Float64Array(n + 1); for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + line[i]; const flat = line.map((v, i) => { const a = Math.max(0, i - wide), b = Math.min(n, i + wide); return Math.max(0, v - (sum[b] - sum[a]) / (b - a)); }), top = Math.sqrt(flat.reduce((s, v) => s + v * v, 0) / n) || 1; return flat.map(v => Math.min(6, v / top)); }) };
}
/** How strongly a line repeats f times a second, and where its beats fall: [strength, seconds]. */
function pulse(line, f) { let a = 0, b = 0; const w = 2 * Math.PI * f / FPS, c = Math.cos(w), s = Math.sin(w); let x = 1, y = 0; for (const v of line) { a += v * x; b += v * y; [x, y] = [x * c - y * s, x * s + y * c]; } return [Math.hypot(a, b) / line.length, (Math.atan2(b, a) / 2 / Math.PI + 1) % 1 / f]; }
/** The likeliest speeds, best first. Half and double speed are both kept, because only the drums can tell them apart. */
function speeds(lines) {
  const all = lines[0].map((_, i) => lines[0][i] + lines[1][i] + lines[2][i] * .7), mean = all.reduce((a, v) => a + v, 0) / all.length, line = all.map(v => v - mean), found = [], score = b => { const f = b / 60; return pulse(line, f)[0] + pulse(line, f * 2)[0] * .8 + pulse(line, f * 4)[0] * .8; };
  for (let b = 60; b <= 200; b += .25) found.push([b, score(b)]); const peaks = found.filter(([, s], i) => s >= (found[i - 1]?.[1] ?? 0) && s > (found[i + 1]?.[1] ?? 0)).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return peaks.map(([b]) => { let best = [b, 0]; for (let c = b - .25; c <= b + .25; c += .02) { const s = score(c); if (s > best[1]) best = [c, s]; } return best; });
}
/** Lays every bar on top of each other. Gives each line as `total` steps, starting anywhere in the bar, how late every second step lands, and how much of everything falls on the steps, 0 to 1. */
function fold(lines, bpm, per, total) {
  const step = 60 / bpm / per * FPS, whole = lines[0].map((_, i) => lines[0][i] + lines[1][i] + lines[2][i]), beat = pulse(whole, bpm / 60 * (per % 2 ? 1 : 2))[1] * FPS, near = (line, t) => { let m = 0; for (let i = Math.round(t - step * .3); i <= t + step * .3; i++) m = Math.max(m, line[i] ?? 0); return m; };
  const out = lines.map(line => { const sum = new Float32Array(total), n = new Float32Array(total); for (let k = 0; beat + k * step < line.length; k++) { sum[k % total] += near(line, beat + k * step); n[k % total]++; } return sum.map((v, i) => v / (n[i] || 1)); });
  let late = 0, weight = 0; if (per % 4 === 0) for (let k = 1; beat + (k + 1) * step < whole.length; k += 2) { const t = beat + k * step; let best = 0, at = 0; for (let d = -.2; d <= .72; d += .04) { const i = Math.round(t + d * step), v = whole[i] ?? 0; if (v > best) { best = v; at = d; } } if (best > 1.2) { late += at * best; weight += best; } }
  return { out, late: weight ? late / weight : 0, grid: pulse(whole, bpm / 60 * per)[0] / (whole.reduce((a, v) => a + v, 0) / whole.length || 1) };
}

const alike = (a, b, turn) => { const n = a.length; let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n; let s = 0, x = 0, y = 0; for (let i = 0; i < n; i++) { const p = a[(i + turn) % n] - ma, q = b[i] - mb; s += p * q; x += p * p; y += q * q; } return y < 1e-6 ? null : x < 1e-6 ? 0 : s / Math.sqrt(x * y); };

/* ---------- the key ---------- */
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]; // how much each note is used in a key, from Krumhansl's listening tests
export const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
function keyIn(x) {
  const chroma = new Float32Array(12), hz = RATE / 8192; for (const mag of windows(x, 8192, 6144)) { const now = new Float32Array(12); for (let i = Math.ceil(60 / hz); i < 1600 / hz; i++) if (mag[i] > mag[i - 1] && mag[i] >= mag[i + 1]) { const bend = (mag[i + 1] - mag[i - 1]) / 2 / (2 * mag[i] - mag[i - 1] - mag[i + 1] || 1), m = 69 + 12 * Math.log2((i + bend) * hz / 440), n = Math.round(m); if (Math.abs(m - n) < .35) now[(n + 120) % 12] += Math.sqrt(mag[i]); } const top = Math.max(...now) || 1; for (let i = 0; i < 12; i++) chroma[i] += now[i] / top; }
  const all = []; for (let root = 0; root < 12; root++) for (const [mode, shape] of [['major', MAJOR], ['minor', MINOR]]) all.push({ root, mode, fit: alike(chroma, Float32Array.from(shape), root) ?? 0 }); all.sort((a, b) => b.fit - a.fit); return { root: all[0].root, mode: all[0].mode, sure: all[0].fit > .7 };
}

/** What a finished beat of a known speed looks like from here. tools/ear.html makes data/ear.json out of these. */
export function print(x, bpm, per) { const { lines, tone } = strikes(even(x)); return { lines: fold(lines, bpm, per, per * 4).out, tone }; }
function even(x) { let loud = 0; for (let i = 0; i < x.length; i++) loud += x[i] ** 2; const level = .1 / Math.sqrt(loud / x.length || 1); return x.map(v => v * level); }

/** x: one channel at RATE. book: data/ear.json, what every style looks like: { id: [bpm, per, how common 0 to 1, tone, low, middle, high] }.
 *  likely: styles to lean towards, when we know whose song it is. Gives { bpm, key, swing, styles: [best first] }, or null when there is no beat in it. */
export function study(x, book, likely = []) {
  if (x.length < RATE * 6) return null; let loud = 0; for (let i = 0; i < x.length; i += 7) loud += x[i] ** 2; if (loud / (x.length / 7) < 1e-7) return null; x = even(x);
  const { lines, tone } = strikes(x), tried = speeds(lines); if (!tried.length || !(tried[0][1] > WEIGH.least)) return null; const folds = new Map(), found = [], most = tried[0][1], from = new Set(likely);
  // Both the speed heard and the ones people confuse it with. The style that lines up best decides.
  const options = new Map(); for (const [b, s] of tried) for (const [times, cost] of [[1, 0], [2, WEIGH.twice], [.5, WEIGH.twice], [4 / 3, WEIGH.third], [2 / 3, WEIGH.third], [1.5, WEIGH.third], [.75, WEIGH.third]]) { const v = b * times, near = [...options.keys()].find(o => Math.abs(o / v - 1) < .012), worth = s / most * WEIGH.pulse - cost; if (v < 50 || v > 240) continue; if (near) options.set(near, Math.max(worth, options.get(near))); else options.set(v, worth); }
  for (const [id, [pace, per, common, sound, ...shape]] of Object.entries(book)) {
    const total = per * 4, same = (alike(tone, sound, 0) ?? 0) * (1 - WEIGH.middle) + (alike(tone.slice(6, 17), sound.slice(6, 17), 0) ?? 0) * WEIGH.middle; let best = null;
    for (const [bpm, worth] of options) { const off = Math.log2(bpm / pace); if (Math.abs(off) > .4) continue; const key = `${bpm} ${per}`; if (!folds.has(key)) folds.set(key, fold(lines, bpm, per, total)); const f = folds.get(key);
      for (let turn = 0; turn < total; turn++) { let s = 0; shape.forEach((line, k) => { s += (alike(f.out[k], line, turn) ?? 0) * [.4, .35, .25][k]; }); const score = s * WEIGH.shape + same * WEIGH.tone + worth + f.grid * WEIGH.grid + Math.exp(-((off / .13) ** 2)) * WEIGH.pace + common * WEIGH.common + (from.has(id) ? WEIGH.likely : 0); if (!best || score > best.score) best = { id, score, bpm, late: f.late }; } }
    if (best) found.push(best);
  }
  found.sort((a, b) => b.score - a.score); const first = found[0], bpm = first?.bpm ?? tried[0][0]; return { bpm: Math.round(bpm * 10) / 10, key: keyIn(x), swing: (first?.late ?? 0) > .16, styles: found.slice(0, 6).map(f => ({ id: f.id, score: Math.round(f.score * 100) / 100, bpm: Math.round(f.bpm) })) };
}
export const WEIGH = { least: 0, twice: .03, third: .15, middle: .5, pulse: .3, grid: 1.2, shape: 1, tone: .5, pace: .35, common: .15, likely: .5 };

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = e => { try { self.postMessage({ heard: study(e.data.sound, e.data.book, e.data.likely) }); } catch (err) { self.postMessage({ wrong: String(err) }); } };
