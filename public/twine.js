// The song in the recording booth, drawn as a double strand: the beat is one side and your voice is the other. They cross where one part of the song ends and the next begins.
import { calm, el } from './dom.js';

const STEP = 3, STEEL = [200, 214, 255], EMBER = [255, 122, 82];
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), ink = ([r, g, b], a) => `rgba(${r},${g},${b},${a.toFixed(3)})`;

/** How loud a sound is at each of n points along a song `total` seconds long. at: when in the song its first sample is. */
export function loudness(data, rate, total, n, at = 0) {
  const out = new Float32Array(n), step = total / n * rate; for (let i = 0; i < n; i++) { const a = Math.round((i / n * total - at) * rate); if (a + step < 0 || a >= data.length) continue; let p = 0; for (let j = Math.max(0, a), end = Math.min(data.length, a + step); j < end; j += 9) p = Math.max(p, Math.abs(data[j])); out[i] = p; } return out;
}
/** Where the two sides are at a moment of the song: { k: which part, lift: how far apart from -1 to 1, front: whether the beat's side is nearer }. */
export function twist(parts, t) {
  let k = 0; while (k < parts.length - 1 && t >= parts[k][1]) k++; const [a, b] = parts[k], u = Math.min(1, Math.max(0, (t - a) / (b - a))), turn = k % 2 ? -1 : 1; return { k, u, lift: turn * Math.sin(Math.PI * u), front: turn * Math.cos(Math.PI * u) > 0 };
}

export function createTwine() {
  const canvas = el('canvas', { className: 'twine' }), g = canvas.getContext('2d'); canvas.setAttribute('aria-hidden', 'true');
  let wide = 0, high = 0, song = null, bed = null, voices = [], born = 0, last = {};
  const size = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return false; if (r.width !== wide || r.height !== high || canvas.width !== Math.round(r.width * d)) { wide = r.width; high = r.height; canvas.width = Math.round(wide * d); canvas.height = Math.round(high * d); } g.setTransform(d, 0, 0, d, 0, 0); return true; };
  new ResizeObserver(() => song && draw(last)).observe(canvas);

  /** pos: seconds into the song, or null when nothing is playing. at: the part it starts from. live: how loud the voice being recorded is, at evenly spaced points. */
  function draw({ pos = null, at = 0, live = null } = {}) {
    last = { pos, at, live }; if (!song || !size()) return; const { parts, total, beat, per } = song, mid = high * .47, X = t => t / total * wide, grown = calm ? 1 : Math.min(1, (performance.now() - born) / 900), end = wide * (1 - (1 - grown) ** 3), here = pos === null ? -1e4 : X(pos); g.clearRect(0, 0, wide, high);
    const tall = parts.map(([a, b]) => high * .3 * Math.min(1, .5 + (X(b) - X(a)) / 170)), place = x => { const w = twist(parts, x / wide * total), off = w.lift * tall[w.k]; return [mid - off, mid + off, w]; };
    // the part it starts from is lit
    const [a, b] = parts[at] ?? parts[0], from = X(a), to = Math.min(end, X(b)); if (to > from) { g.fillStyle = ink(EMBER, .1); g.beginPath(); g.moveTo(from, mid); for (let x = from; x <= to; x += 2) g.lineTo(x, place(x)[0]); g.lineTo(to, place(to)[0]); for (let x = to; x >= from; x -= 2) g.lineTo(x, place(x)[1]); g.fill(); }
    const heard = x => { const i = x / wide; for (let k = voices.length - 1; k >= 0; k--) { const v = voices[k], t = i * total; if (t >= v.from && t <= v.to) return v; } return null; }, level = (list, x) => list[Math.min(list.length - 1, Math.floor(x / wide * list.length))] ?? 0;
    // a rung for every beat, brighter where a bar starts
    for (let n = 1; n * beat < total; n++) { const x = X(n * beat); if (x > end) break; const [y1, y2] = place(x); if (Math.abs(y1 - y2) < 14) continue; const v = heard(x), first = n % per === 0, strong = (first ? .34 : .13) + .4 * Math.exp(-(((x - here) / 26) ** 2)), line = g.createLinearGradient(0, y1, 0, y2); line.addColorStop(0, ink(STEEL, strong)); line.addColorStop(1, ink(v ? v.ink : STEEL, v ? strong * 1.3 : strong * .35)); g.strokeStyle = line; g.lineWidth = first ? 1.5 : 1; g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y2); g.stroke(); }
    const bar = (x, y, h, c, alpha) => { g.fillStyle = ink(c, alpha); g.beginPath(); g.roundRect(x, y - h, 2, h * 2, 1); g.fill(); };
    for (let x = 0; x < end; x += STEP) {
      const [y1, y2, w] = place(x), near = 1 + .55 * Math.exp(-(((x - here) / 46) ** 2)), past = pos === null || x <= here ? 1 : .5, edge = Math.abs(w.lift), v = heard(x), now = live ? level(live, x) : 0;
      const beatSide = () => bar(x, y1, (1.4 + (bed ? level(bed, x) : .12) * high * .085) * near, STEEL, (w.front ? 1 : .5 + edge * .4) * past * .92);
      const voiceSide = () => { const dim = (w.front ? .55 + edge * .45 : 1) * past; if (now > 0) return bar(x, y2, (1.6 + now * high * .105) * near, EMBER, 1); if (v) return bar(x, y2, (1.6 + level(v.loud, x) * high * .105) * near, v.ink, live ? dim * .35 : dim); if (x % 9 < STEP) bar(x, y2, 1, STEEL, .5 * (w.front ? .7 : 1)); };
      if (w.front) { voiceSide(); beatSide(); } else { beatSide(); voiceSide(); }
    }
    if (pos !== null && pos >= 0 && pos <= total) { const [y1, y2] = place(here); for (const [y, c] of [[y1, STEEL], [y2, live ? EMBER : heard(here)?.ink ?? STEEL]]) { g.fillStyle = '#05060f'; g.beginPath(); g.arc(here, y, 8, 0, 7); g.fill(); g.fillStyle = ink(c, 1); g.beginPath(); g.arc(here, y, 5, 0, 7); g.fill(); } }
    if (grown < 1) requestAnimationFrame(() => draw(last));
  }
  return {
    canvas, draw,
    /** Winds the strand out from the start, for when the booth opens. */
    grow() { born = performance.now(); },
    /** parts: [from, to] in seconds. beat: seconds in a beat. per: beats in a bar. */
    shape(next) { song = next; },
    /** The finished beat, or null while it is being made. */
    beat(sound, lead) { bed = sound ? loudness(sound.getChannelData(0), sound.sampleRate, song.total, 900, -lead) : null; if (bed) { const top = Math.max(...bed) || 1; bed = bed.map(x => x / top); } },
    /** What is sung where: [{ from, to, loud, color }]. */
    voices(list) { voices = list.map(v => ({ ...v, ink: rgb(v.color) })); },
  };
}
