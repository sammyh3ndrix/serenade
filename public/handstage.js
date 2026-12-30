// Hand control in the beat maker: the camera sees your hand, and every finger holds an effect for your voice or a layer of the beat.
// The tracker is Google's MediaPipe, served from this site. The picture never leaves the device.
import { el, hue, store } from './dom.js';
import { FINGERS, TIPS, createFingers, layersOf, openness } from './hand.js';
import { EFFECTS, openVoice } from './voice.js';

const HOME = new URL('vendor/hands/', import.meta.url).href, VOICE = ['tune', 'harmony', 'echo', 'reverb', 'drive'];
const WHY = { camera: { NotAllowedError: 'The camera is blocked. Allow it from your browser’s address bar, then try again.', NotFoundError: 'No camera was found on this device.', NotReadableError: 'Another app is using the camera. Close it, then try again.' }, mic: { NotAllowedError: 'The mic is blocked. Allow it from your browser’s address bar, then try again.', NotFoundError: 'No mic was found on this device.', NotReadableError: 'Another app is using the mic. Close it, then try again.' } };
let tracker = null;
/** The tracker, loaded the first time it is wanted. Not every graphics card can run it, so there is a slower way too. */
const getTracker = () => tracker ??= (async () => {
  const { HandLandmarker } = await import('./vendor/hands/vision.js'), files = { wasmLoaderPath: HOME + 'vision_wasm_internal.js', wasmBinaryPath: HOME + 'vision_wasm_internal.wasm' };
  const make = delegate => HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: HOME + 'hand_landmarker.task', delegate }, runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: .5, minTrackingConfidence: .6 });
  return make('GPU').catch(err => { console.warn('Hand tracking without the graphics card:', err); return make('CPU'); });
})().catch(err => { tracker = null; throw err; });
const saved = () => { try { const j = JSON.parse(store.get('hand')); return Array.isArray(j) && j.length === 5 && j.every(x => x === '' || x in EFFECTS || /^beat[0-4]$/.test(x)) ? j : null; } catch { return null; } };

/** parts(), colors(), notes() and bpm() describe the beat. suits(): the voice effects made to go with it, if any. onready: a hand can be seen from now on. onchange: layers of the beat came or went. onstop: the camera is off. */
export function createHand({ parts, colors, notes, bpm, suits, onready, onchange, onstop }) {
  const button = (textContent, onclick) => el('button', { type: 'button', textContent, onclick }), video = el('video', { muted: true, playsInline: true }), canvas = el('canvas'), ctx = canvas.getContext('2d'), status = el('p', { className: 'lead' }), list = el('ul'), fingers = createFingers(), view = el('div', { className: 'lens' }, video, canvas);
  const again = button('Try again', () => start()), mic = button('Turn on the mic', () => voice ? hush() : speak()), volume = el('input', { type: 'range', min: 0, max: 2, step: .05, value: 1 }), loud = el('label', { className: 'tempo', hidden: true }, 'Your voice', volume), title = el('h2'), tip = el('p', { className: 'haze', role: 'status' }), kinds = el('div', { className: 'shelves', role: 'group' }, button('Voice effects', () => all(VOICE)), button('Beat layers', () => all(beatJobs())));
  status.setAttribute('role', 'status'); canvas.setAttribute('aria-hidden', 'true'); kinds.setAttribute('aria-label', 'What your hand controls'); mic.className = 'mutate'; again.hidden = true;
  const box = el('section', { className: 'hand', hidden: true }, view, el('div', {}, title, status, kinds, list, el('div', { className: 'strain left' }, mic, loud), tip, el('div', { className: 'strain left' }, again, button('Turn off the camera', () => stop())), el('p', { className: 'haze', textContent: 'Your camera and mic stay on this device.' }))); box.setAttribute('aria-label', 'Hand control');
  let jobs = saved() ?? VOICE, on = false, turn = 0, stream = null, layers = [], points = null, seen = 0, ever = false, beatAt = [], frame = 0, last = -1, spoken = '', failed = 0, voice = null, opening = false, lent = false;
  const say = text => { if (text !== spoken) status.textContent = spoken = text; }, beatJobs = () => FINGERS.map((_, f) => { const k = layersOf(parts()).findIndex(l => l.finger === f); return k < 0 ? '' : 'beat' + k; });
  /** What a finger holds: { name, color, layer }, or null when it holds nothing. */
  const held = f => { const j = jobs[f]; if (j in EFFECTS) return { name: EFFECTS[j][0], color: EFFECTS[j][1] }; const layer = j ? layers[+j[4]] : null; return layer ? { name: layer.name, color: colors()[layer.parts[0]], layer } : null; }, sings = () => jobs.some(j => j in EFFECTS), beats = () => FINGERS.some((_, f) => held(f)?.layer);

  function apply() { voice?.use(new Set(jobs.filter((j, f) => j in EFFECTS && fingers.up[f]))); for (const li of list.children) li.classList.toggle('off', !fingers.up[+li.dataset.finger]); onchange(); }
  /** Call when the beat's parts or colors change. */
  function lay() {
    layers = layersOf(parts()); list.replaceChildren(...FINGERS.map((name, f) => {
      const pick = el('select', {}, el('option', { value: '', textContent: 'Nothing' }), el('optgroup', { label: 'Your voice' }, ...Object.entries(EFFECTS).map(([k, [t]]) => el('option', { value: k, textContent: t }))), el('optgroup', { label: 'Your beat' }, ...layers.map((l, k) => el('option', { value: 'beat' + k, textContent: l.name })))); pick.setAttribute('aria-label', name); pick.value = held(f) ? jobs[f] : '';
      pick.onchange = () => { const next = jobs.slice(); next[f] = pick.value; all(next, f); }; const li = hue(el('li', {}, el('span', { textContent: name }), pick), held(f)?.color ?? '#dfe7ff33'); li.dataset.finger = f; return li;
    })); const same = other => other.every((j, f) => j === jobs[f]); kinds.children[0].setAttribute('aria-pressed', same(VOICE)); kinds.children[1].setAttribute('aria-pressed', same(beatJobs())); title.textContent = sings() ? 'Your voice in your hand' : 'Your beat in your hand'; apply();
  }
  function all(next, only) { jobs = next; store.set('hand', JSON.stringify(jobs)); rest(only); lay(); if (only !== undefined) list.children[only].querySelector('select').focus(); mood(); }
  /** Until a hand is seen, the voice is plain and the whole beat plays. */
  function rest(only) { if (!ever) fingers.set(jobs.map(j => !(j in EFFECTS))); else if (only === undefined) return; }
  const mood = () => { if (!on) return; if (!ever) return say('Hold one open hand up to the camera.'); if (!points) return say('No hand in view, so everything stays as you left it.'); const fist = fingers.up.every(u => !u); say(sings() && !beats() ? fist ? 'A fist is your voice on its own. Open a finger to add its effect.' : 'Each open finger adds its effect. Make a fist for your voice on its own.' : beats() && !sings() ? fist ? 'A fist cuts those layers. Open your hand to bring them back.' : 'Fold a finger to drop its layer. Make a fist to cut them all.' : 'Open a finger to bring in what it holds, and fold it to take it out.'); };

  /* ---------- the mic ---------- */
  async function speak() {
    if (opening || lent) return; opening = true; mic.disabled = true; tip.textContent = 'Allow the mic when your browser asks.';
    try { const got = await openVoice({ onhowl: () => { tip.textContent = 'Muted: your speakers were feeding back into the mic. Put headphones on, then move the volume to carry on.'; volume.value = 0; }, onend: () => { voice = null; quiet(); tip.textContent = 'The mic was unplugged or switched off.'; } }); if (box.hidden || lent) got.close(); else { voice = got; volume.value = 1; mic.textContent = 'Turn off the mic'; loud.hidden = false; tip.textContent = 'You’ll hear yourself with a slight delay. Wired headphones have the least.'; tune(); apply(); } }
    catch (err) { console.error(err); quiet(); tip.textContent = WHY.mic[err.name] ?? 'The mic didn’t start. Try again.'; } opening = false; mic.disabled = false;
  }
  function quiet() { mic.textContent = 'Turn on the mic'; loud.hidden = true; tip.textContent = 'Put headphones on first, or your speakers will feed back into the mic.'; }
  function hush() { if (!lent) voice?.close(); voice = null; lent = false; quiet(); mic.hidden = false; }
  /** The recording booth has a mic open, so the hand works on that one. null: the booth has closed it. */
  function lend(v) { if (!v && !lent) return; hush(); if (!v || box.hidden) return; voice = v; lent = true; mic.hidden = true; loud.hidden = true; tip.textContent = 'Your hand changes the voice you’re recording. Its moves are kept with the take.'; tune(); if (ever) apply(); }
  /** Call when the notes or speed of the beat change. */
  const tune = () => voice?.fit(notes(), bpm());
  volume.oninput = () => { voice?.volume(+volume.value); if (+volume.value) tip.textContent = 'You’ll hear yourself with a slight delay. Wired headphones have the least.'; };

  /* ---------- the camera ---------- */
  async function start() {
    const mine = ++turn; box.hidden = false; again.hidden = true; ever = false; points = null; const fits = suits(); if (fits.length) jobs = FINGERS.map((_, f) => fits[f] ?? ''); rest(); lay(); if (!voice) quiet(); say('Allow the camera when your browser asks.'); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('No camera support'), { name: 'NotFoundError' });
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }, audio: false }); if (mine !== turn) return got.getTracks().forEach(t => t.stop());
      stream = got; stream.getVideoTracks()[0].onended = () => { if (stream === got) fail(Object.assign(new Error('The camera went away'), { name: 'NotFoundError' })); }; video.srcObject = stream; await video.play(); if (mine !== turn) return; view.style.aspectRatio = `${video.videoWidth} / ${video.videoHeight}`; canvas.width = video.videoWidth; canvas.height = video.videoHeight;
      say('Getting the hand tracker ready. The first time takes a few seconds.'); const eye = await getTracker(); if (mine !== turn) return; on = true; seen = failed = 0; last = -1; mood(); onready(beats()); apply(); frame = requestAnimationFrame(t => look(t, eye, mine));
    } catch (err) { if (mine === turn) fail(err); }
  }
  function fail(err) { console.error(err); off(); again.hidden = false; say(WHY.camera[err.name] ?? 'The hand tracker didn’t start. Check your connection, then try again.'); }
  function off() { turn++; cancelAnimationFrame(frame); on = false; stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; points = null; ctx.clearRect(0, 0, canvas.width, canvas.height); onchange(); }
  function stop() { if (box.hidden) return; off(); hush(); box.hidden = true; onstop(); }

  function look(now, eye, mine) {
    if (mine !== turn) return; frame = requestAnimationFrame(t => look(t, eye, mine)); if (now - last > 30 && video.readyState >= 2) {
      last = now; let found = null; try { found = eye.detectForVideo(video, now); failed = 0; } catch (err) { if (++failed > 20) return fail(err); }
      const flat = found?.landmarks?.[0], deep = found?.worldLandmarks?.[0];
      // A hand on its way in or out of the picture is half guessed, so it changes nothing. What was on stays on.
      if (flat && TIPS.every(i => flat[i].x > 0 && flat[i].x < 1 && flat[i].y > 0 && flat[i].y < 1)) {
        points = points && now - seen < 250 ? points.map((p, i) => ({ x: p.x + (flat[i].x - p.x) * .6, y: p.y + (flat[i].y - p.y) * .6 })) : flat.map(p => ({ x: p.x, y: p.y })); seen = now; ever = true; if (fingers.see(openness(deep ?? flat), now)) apply();
      } else if (now - seen > 400) points = null; mood();
    }
    draw(now);
  }
  function draw(now) {
    const w = canvas.width, h = canvas.height, u = Math.min(w, h) / 480; ctx.clearRect(0, 0, w, h); if (!points) return; const at = i => [(1 - points[i].x) * w, points[i].y * h], singing = voice && !voice.shut ? Math.min(1, voice.level * 7) : 0; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = '#dfe7ff55'; ctx.lineWidth = 2 * u; ctx.beginPath(); for (const [a, b] of [[0, 1], [1, 5], [0, 5], [5, 9], [9, 13], [13, 17], [17, 0]]) { ctx.moveTo(...at(a)); ctx.lineTo(...at(b)); } ctx.stroke();
    // The palm lights up with your voice, so there is something to see with every finger down.
    if (singing > .02) { const [x, y] = [0, 5, 17].map(at).reduce((a, p) => [a[0] + p[0] / 3, a[1] + p[1] / 3], [0, 0]), r = (30 + 70 * singing) * u, glow = ctx.createRadialGradient(x, y, 0, x, y, r); glow.addColorStop(0, `rgba(255,255,255,${.25 + .5 * singing})`); glow.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = glow; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
    TIPS.forEach((tip, f) => {
      const job = held(f), up = fingers.up[f], color = job?.color ?? '#dfe7ff', line = [tip - 3, tip - 2, tip - 1, tip].map(at), hit = !job || !up ? 0 : job.layer ? Math.max(0, 1 - (now - (beatAt[f] ?? -1e4)) / 260) : singing, trace = () => { ctx.beginPath(); line.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.stroke(); };
      if (job && up) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = color; for (const [wide, see] of [[26 + 16 * hit, .16 + .2 * hit], [13 + 5 * hit, .4], [6, 1]]) { ctx.globalAlpha = see; ctx.lineWidth = wide * u; trace(); } ctx.strokeStyle = '#fff'; ctx.globalAlpha = .55 + .45 * hit; ctx.lineWidth = 2 * u; trace(); ctx.globalCompositeOperation = 'source-over'; }
      else { ctx.strokeStyle = color; ctx.globalAlpha = .4; ctx.lineWidth = 2 * u; trace(); }
      ctx.globalAlpha = 1; if (!job) return;
      const [x, y] = line[3], [px, py] = line[2], d = Math.hypot(x - px, y - py) || 1, tx = x + (x - px) / d * 24 * u, ty = y + (y - py) / d * 24 * u; ctx.fillStyle = up ? '#fff' : '#dfe7ff88'; ctx.beginPath(); ctx.arc(x, y, (up ? 6 + 4 * hit : 3.5) * u, 0, 7); ctx.fill(); if (!up) return;
      ctx.font = `600 ${15 * u}px Instrument, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4 * u; ctx.strokeStyle = '#05060fcc'; const half = ctx.measureText(job.name).width / 2 + 6, lx = Math.max(half, Math.min(w - half, tx)), ly = Math.max(12 * u, ty - (f % 2 ? 0 : 14 * u)); ctx.strokeText(job.name, lx, ly); ctx.fillText(job.name, lx, ly);
    });
  }
  return { box, start, stop, lay, tune, lend, get on() { return on; },
    /** Whether part i of the beat should be heard. Parts no finger holds always play. */
    plays(i) { if (!on) return true; const f = FINGERS.findIndex((_, f) => held(f)?.layer?.parts.includes(i)); return f < 0 || fingers.up[f]; },
    /** These parts just played a note. */ pulse(hits) { const t = performance.now(); FINGERS.forEach((_, f) => { if (held(f)?.layer?.parts.some(i => hits.includes(i))) beatAt[f] = t; }); } };
}
