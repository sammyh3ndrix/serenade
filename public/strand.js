// Draws a list of songs as a strand of DNA. Each song is a rung; the two backbones take on the colours of the genres they pass, so a playlist's drift can be seen.
import { calm, el, hue, small } from './dom.js';

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), rgb = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const TURN = .82, STEEL = [214, 224, 255], DARK = [16, 20, 48];

/** box holds it. songs: [{ title, by, color, photo, mark, dim }], where mark is a word for the node when there is no photo dim is for a song that can't be played, and long is how much of the strand it takes (1 is usual), ties: [[from, to]]. onpick(n) when a song is clicked. */
export function createStrand(box, { onpick, onmove = () => {} }) {
  const canvas = el('canvas'), labels = el('ol', { className: 'rungs' }), ctx = canvas.getContext('2d'); canvas.setAttribute('aria-hidden', 'true'); box.append(canvas, labels);
  let songs = [], ties = [], W = 0, H = 0, dpr = 1, tall = false, gap = 120, R = 100, at = 0, want = 0, now = -1, born = 0, beat = 0, raf = 0, last = 0, faces = new Map(), items = [], over = -1, live = true, xs = [0], head = null, lit = 0, waves = [], snap = 0, led = false;
  /* Songs can take up more or less of the strand, so there are two scales: u counts songs, x is how far along that is. */
  const X = u => { const n = songs.length; if (u <= 0) return u; if (u >= n) return xs[n] + u - n; const i = Math.floor(u); return xs[i] + (u - i) * (xs[i + 1] - xs[i]); }, Uat = x => { const n = songs.length; if (x <= 0) return x; if (x >= xs[n]) return n + x - xs[n]; let i = 0; while (xs[i + 1] <= x) i++; return i + (x - xs[i]) / (xs[i + 1] - xs[i]); };
  const colour = u => { const n = songs.length; if (!n) return STEEL; const k = Math.max(0, Math.min(n - 1, u)), i = Math.floor(k), j = Math.min(n - 1, i + 1), f = k - i; return mix(songs[i].rgb, songs[j].rgb, f * f * (3 - 2 * f)); };
  /** The swell that every kick sends out both ways from where the song has got to. */
  const swell = x => { if (!waves.length) return 0; const from = head === null ? X(Math.max(0, now)) : lit; let w = 0; for (const [age, power] of waves) { const d = Math.abs(x - from) - age * 3.6; w += power * Math.exp(-d * d * 4 - age * .95); } return Math.min(1.3, w); };
  /** Where position u along the strand is on screen, on backbone s (0 or 1). */
  const spot = (u, s) => { const x = X(u), a = x * TURN + at * .35 + s * Math.PI + 1.1, y = Math.sin(a) * R * (1 + swell(x) * .26), z = Math.cos(a), d = 1 + z * .16, along = tall ? x * gap + gap * .8 : (x - at) * gap + W * .5; return tall ? [W * .5 + y * d, along, z, d] : [along, H * .5 + y * d, z, d]; };
  function face(song) {
    if (!song.photo) return null; let f = faces.get(song.photo); if (f) return f.ready ? f.art : null;
    f = { ready: false, art: null }; faces.set(song.photo, f); const img = new Image(); img.referrerPolicy = 'no-referrer';
    img.onload = () => { const c = el('canvas', { width: 96, height: 96 }), x = c.getContext('2d'), k = Math.max(96 / img.width, 96 / img.height); x.beginPath(); x.arc(48, 48, 48, 0, 7); x.clip(); x.filter = 'grayscale(1) contrast(1.28) brightness(.94)'; x.drawImage(img, 48 - img.width * k / 2, Math.min(0, 48 - img.height * k * .36), img.width * k, img.height * k); f.art = c; f.ready = true; wake(); };
    img.src = song.photo; return null;
  }
  /** One stretch of backbone as a smooth ribbon: its colour and shade run along it, and it swells where it comes forward. */
  function ribbon(pts, wide, shade, rise = 0) {
    const g = tall ? ctx.createLinearGradient(0, pts[0][1], 0, pts.at(-1)[1]) : ctx.createLinearGradient(pts[0][0], 0, pts.at(-1)[0], 0), n = pts.length - 1, skip = Math.max(1, Math.floor(n / 16));
    for (let i = 0; i <= n; i += skip) g.addColorStop(i / n, shade(pts[i])); g.addColorStop(1, shade(pts[n])); ctx.fillStyle = g; ctx.beginPath(); const edge = [];
    pts.forEach((p, i) => { const q = pts[Math.min(n, i + 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1, w = wide(p) / 2, x = p[0] - (tall ? rise * w * 2 : 0), y = p[1] - (tall ? 0 : rise * w * 2), nx = -dy / d * w, ny = dx / d * w; if (i) ctx.lineTo(x + nx, y + ny); else ctx.moveTo(x + nx, y + ny); edge.push([x - nx, y - ny]); });
    for (const [x, y] of edge.reverse()) ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
  }
  function backbone(front) {
    const from = tall ? -.8 : at - W * .5 / gap - .4, to = tall ? xs[songs.length] : at + W * .5 / gap + .4, lo = Math.max(from, -.75), hi = Math.min(to, -.75 + (xs[songs.length] + .5) * Math.min(1, born)), step = 7 / gap;
    for (const s of [0, 1]) {
      let run = []; const flush = () => {
        if (run.length > 2) {
          const size = p => (5.5 + 6.5 * p[5]) * (tall ? .85 : 1) * (1 + beat * .22 * Math.max(0, 1 - Math.abs(p[4] - now)) + swell(p[6]) * 1.05), end = p => Math.max(0, Math.min(1, (p[6] + .75) / .6, (hi - p[6]) / .4)) * (head === null ? 1 : p[6] < lit ? 1 : 1 - .56 * Math.min(1, (p[6] - lit) * 5));
          ribbon(run, size, p => rgb(mix(DARK, colour(p[4]), .2 + .34 * p[5]), end(p))); ribbon(run, p => size(p) * .62, p => rgb(mix(mix(DARK, colour(p[4]), .4 + .6 * p[5]), STEEL, swell(p[6]) * .42), end(p)), .12); ribbon(run, p => size(p) * .17, p => rgb(mix(colour(p[4]), STEEL, .8), end(p) * (.12 + .8 * p[5])), 1.5);
        }
        run = [];
      };
      for (let x = lo; x <= hi; x += step) { const u = Uat(x), p = spot(u, s); p.push(u, (p[2] + 1) / 2, x); if ((p[2] > 0) === front) run.push(p); else { if (run.length) run.push(p); flush(); } } flush();
    }
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); if (!songs.length) return;
    const seen = songs.map((s, n) => ({ s, n, a: spot(n, 0), b: spot(n, 1) })).filter(r => { const p = tall ? r.a[1] : r.a[0]; return p > -90 && p < (tall ? H : W) + 90 && r.n < songs.length * born * 1.05; });
    // An influence between two songs is a thread that leaves the strand and comes back to it.
    ctx.lineWidth = 1.4; for (const [i, j] of ties) { const p = spot(i, 0), q = spot(j, 0), lit = over < 0 ? now === i || now === j : over === i || over === j, far = Math.min(1, Math.abs(i - j) / 6), side = (i + j) % 2 ? 1 : -1, bend = R * (1.25 + .55 * far) * side; if (born < 1) break; if (!lit && Math.abs(i - j) > 5) continue; /* the long ones show when either song is pointed at or playing */
      const g = ctx.createLinearGradient(p[0], p[1], q[0], q[1]); g.addColorStop(0, rgb(songs[i].rgb, lit ? .95 : .38)); g.addColorStop(1, rgb(songs[j].rgb, lit ? .95 : .38)); ctx.strokeStyle = g; ctx.lineWidth = lit ? 2.2 : 1.1; ctx.beginPath(); ctx.moveTo(p[0], p[1]); if (tall) ctx.bezierCurveTo(W / 2 + bend * .8, p[1], W / 2 + bend * .8, q[1], q[0], q[1]); else ctx.bezierCurveTo(p[0], H / 2 + bend, q[0], H / 2 + bend, q[0], q[1]); ctx.stroke(); }
    backbone(false);
    for (const { s, n, a, b } of seen) {
      const on = n === now, hot = on || n === over, g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, rgb(mix(DARK, s.rgb, .55 + .45 * (a[2] + 1) / 2), .95)); g.addColorStop(1, rgb(mix(DARK, s.rgb, .55 + .45 * (b[2] + 1) / 2), .95));
      ctx.lineCap = 'round'; ctx.strokeStyle = g; ctx.lineWidth = (on ? 7 + beat * 2 : hot ? 7 : 4.5) + snap * 4 * Math.exp(-Math.abs(n - Math.max(0, now)) * .45); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.strokeStyle = rgb(STEEL, hot ? .9 : .32); ctx.lineWidth = 1; ctx.stroke();
    }
    backbone(true);
    for (const { s, n, a, b } of seen) {
      const up = tall ? n % 2 === 1 : (a[1] < b[1]) === items[n].up, p = tall ? (up === (a[0] > b[0]) ? a : b) : up ? a : b, on = n === now, r = (on ? 25 : n === over ? 23 : 18) * (tall ? .95 : 1) * (.93 + p[3] * .07), art = face(s), item = items[n];
      ctx.fillStyle = rgb(mix(DARK, s.rgb, .35)); ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill(); if (art) ctx.drawImage(art, p[0] - r, p[1] - r, r * 2, r * 2); else if (s.mark) { ctx.fillStyle = rgb(mix(s.rgb, STEEL, .7), s.dim ? .6 : 1); ctx.font = `600 ${Math.round(r * .82)}px "Instrument Sans", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s.mark, p[0], p[1] + 1); } else { ctx.fillStyle = rgb(s.rgb); ctx.beginPath(); ctx.arc(p[0], p[1], r * .34, 0, 7); ctx.fill(); }
      ctx.strokeStyle = rgb(s.rgb); ctx.lineWidth = on ? 3.5 : 2; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.stroke(); item.x = p[0]; item.y = p[1]; item.r = r;
      const rail = tall ? null : item.up ? H / 2 - R * 1.17 - 44 : H / 2 + R * 1.17 + 44; if (!tall) { const y0 = p[1] + (item.up ? -r - 3 : r + 3), y1 = rail + (item.up ? 5 : -5); if ((y1 - y0) * (item.up ? -1 : 1) > 6) { ctx.strokeStyle = rgb(s.rgb, .5); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p[0], y0); ctx.lineTo(p[0], y1); ctx.stroke(); } }
      item.li.style.transform = tall ? `translate(${item.up ? W / 2 + R * 1.17 + 28 : 0}px, ${(p[1] - 20).toFixed(1)}px)` : `translate(${(p[0] - gap / 2 + 4).toFixed(1)}px, ${rail.toFixed(1)}px)${item.up ? ' translateY(-100%)' : ''}`;
    }
    // How far the music has got: a bead on both backbones with a line between them, cut out of what's behind so it stays sharp.
    if (head !== null) { const u = Uat(lit), a = spot(u, 0), b = spot(u, 1); for (const [w, c] of [[6, 'rgba(5,6,15,.85)'], [2, '#fff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
      for (const p of [a, b]) for (const [r, c] of [[11, '#05060f'], [8.5 + beat, rgb(mix(colour(u), STEEL, .25))], [4, '#fff']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill(); } }
    const near = new Set(seen.map(r => r.n)); items.forEach((it, n) => { it.li.hidden = !near.has(n); it.li.classList.toggle('on', n === now); });
  }
  function side() { if (!tall) items.forEach((it, n) => { const s = Math.sin(X(n) * TURN + at * .35 + 1.1), up = -s; /* the far end from the middle leads, and only changes its mind when it's clear */ if (it.up === undefined || Math.abs(up) > .35) it.up = n % 2 === 0; }); }
  function frame(ms) {
    raf = 0; if (!live) return; const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; let busy = false;
    if (born < 1) { born = calm ? 1 : Math.min(1, born + dt / 1.5); busy = true; } const d = want - at; if (Math.abs(d) > .001) { at += d * (calm ? 1 : 1 - Math.exp(-dt * 5)); busy = true; } else at = want;
    if (head !== null && Math.abs(head - lit) > .001) { lit += (head - lit) * (calm ? 1 : 1 - Math.exp(-dt * 2.4)); busy = true; }
    if (waves.length || snap > .01) { waves = waves.map(([age, p]) => [age + dt, p]).filter(([age]) => age < 2.6); snap *= Math.exp(-dt * 8); busy = true; }
    if (now >= 0 && !calm) { beat = led ? beat * Math.exp(-dt * 7) : .5 + .5 * Math.sin(ms / 260); busy = true; } else { beat = 0; led = false; waves = []; }
    side(); draw(); onmove(at); if (busy) wake();
  }
  const wake = () => { if (!raf && live) raf = requestAnimationFrame(frame); }, low = () => W / gap / 2 - .75, high = () => Math.max(low(), xs[songs.length] - W / gap / 2 + .35), clamp = v => tall ? 0 : Math.max(low(), Math.min(high(), v));
  function size() { tall = small.matches || box.clientWidth < 480; box.style.height = tall ? `${xs[songs.length] * 78 + 50}px` : ''; W = box.clientWidth; H = box.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gap = tall ? 78 : 128; R = tall ? 46 : Math.min(118, H * .2); box.classList.toggle('tall', tall); for (const it of items) { it.li.style.width = tall ? `${W / 2 - R * 1.17 - 28}px` : `${gap - 8}px`; it.up = undefined; it.li.classList.toggle('left', false); } items.forEach((it, n) => { it.up = n % 2 === (tall ? 1 : 0); it.li.classList.toggle('left', tall && !it.up); }); want = clamp(want); wake(); }
  const watch = new ResizeObserver(() => requestAnimationFrame(size)); watch.observe(box);

  /* Drag, wheel and arrow keys move along the strand. On a phone it stands up and is as tall as it needs to be, so the page scrolls it. */
  let held = null; const hit = e => { const b = canvas.getBoundingClientRect(), x = e.clientX - b.x, y = e.clientY - b.y; return items.findIndex(it => !it.li.hidden && Math.hypot(it.x - x, it.y - y) < it.r + 6); };
  box.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button')) return; held = { id: e.pointerId, x: e.clientX, y: e.clientY, at: want, moved: false }; if (!tall) box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => { if (held?.id === e.pointerId) { const d = tall ? Math.hypot(e.clientX - held.x, e.clientY - held.y) : e.clientX - held.x; if (Math.abs(d) > 5) held.moved = true; if (held.moved) { want = clamp(held.at - d / gap); wake(); } } else if (e.pointerType === 'mouse') { const n = hit(e); if (n !== over) { over = n; box.classList.toggle('over', n >= 0); wake(); } } });
  const drop = e => { if (held?.id !== e.pointerId) return; const tap = !held.moved && e.type === 'pointerup'; held = null; if (tap) { const n = hit(e); if (n >= 0) onpick(n); } }; box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
  box.addEventListener('wheel', e => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0; if (d) { e.preventDefault(); want = clamp(want + d / gap); wake(); } }, { passive: false });

  return {
    /** A hit of the song that is playing. */
    hit({ kick = 0, snare = 0, hat = 0 }) { if (calm || now < 0) return; led = true; const p = Math.max(kick, hat * .2); if (p) waves = [[0, p], ...waves].slice(0, 5); beat = Math.max(beat, kick); snap = Math.max(snap, snare); wake(); },
    show(list, bonds, { grow = true, keep = false } = {}) {
      songs = list.map(s => ({ ...s, rgb: hex(s.color) })); ties = bonds; xs = [0]; for (const s of songs) xs.push(xs.at(-1) + (s.long ?? 1)); head = null; if (grow) born = 0; if (!keep) at = want = 0; else want = clamp(want); over = -1;
      items = songs.map((s, n) => { const b = el('button', { type: 'button' }, el('b', { textContent: s.title }), el('span', { textContent: s.by })); b.onclick = () => onpick(n); b.onfocus = () => { if (b.matches(':focus-visible')) { want = clamp(X(n)); wake(); } }; b.onpointerenter = () => { over = n; wake(); }; b.onpointerleave = () => { over = -1; wake(); }; return { li: hue(el('li', { className: s.dim ? 'dim' : '' }, b), s.color), x: 0, y: 0, r: 0 }; });
      labels.replaceChildren(...items.map(i => i.li)); size(); if (!keep) at = want;
    },
    /** The song being played, or -1. The strand turns to bring it to the middle. */
    play(n) { now = n; if (n >= 0) { want = clamp(X(n)); if (head !== null) head = X(n); } else head = null; if (tall && n >= 0) items[n]?.li.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); wake(); }, slide(by) { want = clamp(want + by * Math.max(2, Math.floor(W / gap) - 2)); wake(); }, ends: () => [want <= low() + .01, want >= high() - .01],
    /** The song being played has got this far, 0 to 1. */
    reach(n, k) { const x = X(n) + (X(n + 1) - X(n)) * Math.max(0, Math.min(1, k)); if (head === null) lit = x; head = x; wake(); },
    live(on) { live = on; if (on) { size(); wake(); } }, at: () => at,
  };
}
/** A strand small enough to sit beside a name: the same colours in the same order. */
export function glyph(colors, w = 150, h = 34) {
  const c = el('canvas', { width: w * 2, height: h * 2, className: 'glyph' }), x = c.getContext('2d'), n = Math.max(2, colors.length), at = (u, s) => [6 + u * (w - 12), h / 2 + Math.sin(u * Math.min(5, n * .55) * Math.PI + s * Math.PI + .5) * (h / 2 - 4)]; x.scale(2, 2); x.lineCap = 'round'; c.style.width = w + 'px'; c.style.height = h + 'px'; c.setAttribute('aria-hidden', 'true');
  colors.forEach((k, i) => { const u = (i + .5) / colors.length, a = at(u, 0), b = at(u, 1); x.strokeStyle = k; x.lineWidth = 1.6; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); });
  for (const s of [0, 1]) for (let u = 0; u < 1; u += .012) { x.strokeStyle = colors[Math.min(colors.length - 1, Math.floor(u * colors.length))] ?? '#fff'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(...at(u, s)); x.lineTo(...at(Math.min(1, u + .014), s)); x.stroke(); }
  return c;
}
/** Turns a color's hue by some degrees and lightens it a little, keeping its strength. */
export function spin(color, by, light = 0) {
  const [r, g, b] = hex(color).map(v => v / 255), top = Math.max(r, g, b), low = Math.min(r, g, b), d = top - low, l = (top + low) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const h = ((d ? (top === r ? (g - b) / d : top === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0) + by + 360) % 360, L = Math.max(.46, Math.min(.76, l + light)), c = (1 - Math.abs(2 * L - 1)) * s;
  return '#' + [0, 8, 4].map(n => { const k = (n + h / 30) % 12; return Math.round(255 * (L - c / 2 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
}
/** The same color, stronger: for light, where a printed color would look like mud. Greys stay grey. */
export function vivid(color, sat = .72, low = .55, top = .7) {
  const c = hex(color), hi = Math.max(...c), lo = Math.min(...c), l = (hi + lo) / 510, s = hi === lo ? 0 : (hi - lo) / 255 / (1 - Math.abs(2 * l - 1)); if (s < .12) return blend(color, '#e6ecff', .35);
  const L = Math.max(low, Math.min(top, l)), k = Math.max(s, sat) * (1 - Math.abs(2 * L - 1)) * 255 / (hi - lo), mid = (hi + lo) / 2; return '#' + c.map(v => Math.round(Math.max(0, Math.min(255, L * 255 + (v - mid) * k))).toString(16).padStart(2, '0')).join('');
}
/** Part of the way from one color to another. */
export const blend = (a, b, k) => '#' + mix(hex(a), hex(b), k).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
