// Recording: sing or rap over a beat as many times as you like, then keep the best take of each part. Takes are kept dry, so effects can change afterwards.
import { arrange } from './arrange.js';
import { grooveOf, keyOf, wav, writeBeat } from './beatbook.js';
import { el, hue, store } from './dom.js';
import { renderBeat, stopBeat } from './studio.js';
import { beeps, choose, dropTake, endOf, gauge, getTakes, listenFor, newSong, partsOf, plan, rounds, saveSong, saveTake, stretch } from './takes.js';
import { EFFECTS, effects, openVoice, ready } from './voice.js';

const LATE = .006, TUNING = .015; // seconds a compressor holds sound back, and what autotune adds to that
const LEAD = .05, MOST = 16, PAINT = ['#ff7a52', '#2fe0b8', '#7fa0ff', '#ffb52e', '#ff4fa3', '#a873ff', '#62d0ff', '#d8e35c'], WHY = { NotAllowedError: 'The mic is blocked. Allow it from your browser’s address bar, then try again.', NotFoundError: 'No mic was found on this device.', NotReadableError: 'Another app is using the mic. Close it, then try again.', OverconstrainedError: 'That mic isn’t there any more. Pick another one.' };
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** beat() is the beat as it is now. onvoice(voice or null): the booth's mic opened or closed, for hand control to share. ontakes(count): takes were added or removed. */
export function createBooth({ beat, handOn, onvoice, ontakes, onstop }) {
  const button = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className }), range = (min, max, step, name) => { const r = el('input', { type: 'range', min, max, step }); r.setAttribute('aria-label', name); return r; };
  const status = el('p', { className: 'lead' }), rec = button('Record', () => state === 'rec' ? finish() : record(false), 'mutate'), over = button('Record on top', () => record(true)), play = button('Play', () => state === 'play' ? halt() : listen()), again = el('input', { type: 'checkbox' }), long = el('select', {}, ...[[0, 'Short'], [60, '1 minute'], [120, '2 minutes'], [180, '3 minutes']].map(([value, textContent]) => el('option', { value, textContent })));
  const check = button('Check my headphones', () => test(), 'mutate'), loudly = button('I don’t have headphones', () => without()), pick = el('select'), self = range(0, 1.6, .05, 'Hear yourself'), bed = range(0, 1.4, .05, 'Beat volume'), meter = el('i'), ruler = el('div', { className: 'ruler' }), lanes = el('div', { className: 'lanes' }), needle = el('i', { className: 'needle' }), tape = el('div', { className: 'tape' }, ruler, lanes, el('div', { className: 'track' }, needle)), bench = el('section', { className: 'takebench' });
  const song$ = button('Download song', () => save(false)), voice$ = button('Download just the voice', () => save(true)), label = (text, ...x) => el('label', { className: 'tempo' }, text, ...x), pickBox = label('Mic', pick), selfBox = label('Hear yourself', self);
  const box = el('section', { className: 'booth', hidden: true }, el('h2', { textContent: 'Record over it' }), status, el('div', { className: 'strain left' }, check, loudly, rec, over, play, el('span', { className: 'vu' }, meter)), el('div', { className: 'under' }, el('label', { className: 'auto' }, again, 'Go round one part until I stop'), label('Length', long), label('Beat', bed), selfBox, pickBox), el('div', { className: 'reel' }, tape), bench, el('div', { className: 'strain left' }, song$, voice$, button('Close', () => close())), el('p', { className: 'haze', textContent: 'Your takes are kept in this browser, on this device. Nothing is uploaded.' })); box.setAttribute('aria-label', 'Recording'); status.setAttribute('role', 'status'); long.setAttribute('aria-label', 'Length of the song'); pick.setAttribute('aria-label', 'Microphone'); meter.setAttribute('aria-hidden', 'true');
  let song = null, takes = [], full = null, parts = [], state = 'idle', voice = null, passed = false, out = null, sheet = null, sheetFor = '', at = 0, chosen = null, fx = new Set(), moves = [], live = null, frame = 0, undone = null, turn = 0;
  const say = text => { status.textContent = text; }, total = () => parts.at(-1)?.[1] ?? 0, key = () => writeBeat({ ...beat(), name: '' }) + '|' + song.seconds, names = () => [...fx], color = t => PAINT[(t.n - 1) % PAINT.length], keep = () => saveSong(song).catch(lost), lost = err => { console.error(err); say('This browser wouldn’t save that. Private windows and full disks can’t keep takes, so download your song before you leave.'); };

  /* ---------- the song ---------- */
  function shape() { full = stretch(arrange(grooveOf(beat())), song.seconds); parts = partsOf(full); song.picks = parts.map((_, k) => song.picks[k] ?? null); at = Math.min(at, parts.length - 1); }
  /** The beat as one long recording, made once and kept until the beat changes. */
  async function bedFor(rate) {
    const want = key() + rate; if (sheetFor !== want) { sheetFor = want; const made = weave(rate); sheet = made; made.catch(() => { if (sheet === made) sheetFor = ''; }); } return sheet;
  }
  /** Only one time round is worked out. The rest of a long song is that one again, joined where the same part has just been played, with the last part's own ending. */
  async function weave(rate) {
    const b = beat(), once = arrange(grooveOf(b)), loud = { ...once, tracks: once.tracks.map((t, i) => ({ ...t, gain: t.gain * (b.parts[i].loud / 5) ** 1.6 })) }, loop = once.loop ?? 0, n = full.song.length, base = once.song.length; if (n <= base) return renderBeat({ ...loud, song: full.song }, rate);
    const cuts = partsOf(once), join = LEAD + cuts[loop][1], round = cuts.at(-1)[1] - cuts[loop][0], end = LEAD + total(), [first, last] = await Promise.all([renderBeat({ ...loud, song: [...once.song, once.song[loop]] }, rate), renderBeat({ ...loud, song: [full.song.at(-1)] }, rate)]), out = new AudioBuffer({ numberOfChannels: 2, length: Math.ceil((total() + 2) * rate), sampleRate: rate });
    const at = s => Math.round(s * rate), J = at(join), P = at(round), E = at(end), tail = at(LEAD + parts.at(-1)[1] - parts.at(-1)[0]), soft = at(.004); for (let c = 0; c < 2; c++) {
      const from = first.getChannelData(c), to = out.getChannelData(c), ring = last.getChannelData(c); to.set(from.subarray(0, Math.min(J + P, E)));
      for (let i = J + P; i < E; i++) { const k = (i - J) % P; to[i] = k < soft && J + P + k < from.length ? from[J + P + k] * (1 - k / soft) + from[J + k] * k / soft : from[J + k]; }
      for (let i = E; i < to.length; i++) to[i] = ring[tail + i - E] ?? 0; for (let i = 0; i < soft; i++) to[E + i] += (to[E - 1] - to[E]) * (1 - i / soft) ** 2;
    } return out;
  }
  /** Lays the beat and the takes out on ctx from `from` seconds into the song, starting at time t0. bare: no beat. only: these takes. */
  function lay(ctx, sound, t0, from, { bare = false, only = null } = {}) {
    const to = ctx.createGain(), limit = ctx.createDynamicsCompressor(); Object.assign(limit.threshold, { value: -2 }); limit.ratio.value = 20; limit.attack.value = .001; limit.release.value = .1; limit.knee.value = 0; to.connect(limit).connect(ctx.destination); const nodes = [], chains = [];
    const wait = Math.min(LATE + TUNING, Math.max(0, t0 - ctx.currentTime)); if (!bare) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = sound; g.gain.value = song.beat; s.connect(g).connect(to); s.start(t0, LEAD + from); nodes.push([s, g]); }
    const all = plan(song, takes, parts).filter(p => p.to > from + .02 && (!only || only(p.take))), notes = keyOf(beat());
    for (const take of new Set(all.map(p => p.take))) {
      const c = effects(ctx, { notes, bpm: beat().bpm }), g = ctx.createGain(), data = ctx.createBuffer(1, take.data.length, take.rate), start = take.at + take.nudge; data.copyToChannel(take.data, 0); g.gain.value = take.gain * (take.loud / 5) ** 1.6; g.connect(c.into); c.out.connect(to); chains.push([take, c, g]);
      const steps = take.moves ?? [], first = steps.filter(m => m[0] + take.nudge <= from).at(-1) ?? steps[0]; c.use(new Set(first ? first[1] : take.fx), t0, true); for (const [when, list] of steps) if (when + take.nudge > from) c.use(new Set(list), t0 + when + take.nudge - from);
      for (const p of all) if (p.take === take) { const early = Math.min(wait, LATE + (!take.moves && take.fx.includes('tune') ? TUNING : 0)), a = Math.max(p.from, from), s = ctx.createBufferSource(), edge = ctx.createGain(), t = t0 + a - from - early, end = t0 + p.to - from - early; s.buffer = data; edge.gain.setValueAtTime(0, t); edge.gain.linearRampToValueAtTime(1, t + .012); edge.gain.setValueAtTime(1, Math.max(t + .012, end - .02)); edge.gain.linearRampToValueAtTime(0, end); s.connect(edge).connect(g); s.start(t, a - start); s.stop(end + .01); nodes.push([s, edge]); }
    }
    return { to, chains, beat: bare ? null : nodes[0][1].gain, end() { for (const [s, g] of nodes) { try { s.stop(); } catch { /* it never started */ } g.disconnect(); } for (const [, c] of chains) c.end(); to.disconnect(); } };
  }

  /* ---------- the mic ---------- */
  async function mic(speakers) {
    const mine = ++turn; shut(); say('Allow the mic when your browser asks.'); set('busy');
    try {
      const v = await openVoice({ speakers, mic: store.get('mic') ?? '', volume: 0, onhowl: () => { self.value = 0; say('Muted what you hear: your speakers were feeding back into the mic. The recording is fine. Put headphones on before turning it back up.'); }, onend: () => { if (voice !== v) return; if (state === 'rec') finish(true); voice = null; onvoice(null); passed = false; set('idle'); say('The mic was unplugged or switched off. Check your headphones again to carry on.'); } });
      if (mine !== turn || box.hidden) { v.close(); return null; } voice = v; v.onuse = (list, t) => { fx = new Set(list); if (live && handOn()) moves.push([t, [...list]]); };
      const all = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.deviceId !== 'communications'); pick.replaceChildren(...all.map((d, i) => el('option', { value: d.deviceId, textContent: d.label || `Mic ${i + 1}` }))); pick.value = v.id; pickBox.hidden = all.length < 2; return v;
    } catch (err) { console.error(err); if (mine === turn) { set('idle'); if (err.name === 'OverconstrainedError') store.set('mic', ''); say(WHY[err.name] ?? 'The mic didn’t start. Try again.'); } return null; }
  }
  function shut() { if (!voice) return; onvoice(null); voice.close(); voice = null; self.value = 0; }
  /** Everything the mic hears for a while, from exactly when: { data, from } with from on the mic's own clock. */
  function catchSound(v, seconds) { return new Promise(done => { const got = []; let n = 0; v.hear(b => { got.push(b); n += b.data.length; if (n < seconds * v.ctx.sampleRate) return; v.hear(null); done({ data: join(got), from: got[0].frame / v.ctx.sampleRate }); }); setTimeout(() => { if (got.length) return; v.hear(null); done({ data: new Float32Array(1), from: 0 }); }, seconds * 1000 + 1500); }); }
  const join = blocks => { const out = new Float32Array(blocks.reduce((n, b) => n + b.data.length, 0)); let i = 0; for (const b of blocks) { out.set(b.data, i); i += b.data.length; } return out; };
  /** Plays three beeps and listens for them. If the mic hears them, the beat would end up in every take. */
  async function sound(v) {
    const rate = v.ctx.sampleRate, sent = beeps(rate), b = v.ctx.createBuffer(1, sent.length, rate), s = v.ctx.createBufferSource(); b.copyToChannel(sent, 0); s.buffer = b; s.connect(v.ctx.destination); const caught = catchSound(v, 1.7), t = v.ctx.currentTime + .3; s.start(t); const { data, from } = await caught, skip = Math.max(0, Math.round((t - from) * rate)), found = listenFor(sent, data.subarray(skip), rate); return { ...found, dead: data.every(x => x === 0) };
  }
  async function test() {
    halt(); passed = false; const v = await mic(false); if (!v) return; say('Listening for three beeps.'); let r; try { r = await sound(v); } catch (err) { console.error(err); r = { dead: true }; } if (voice !== v) return; set('idle');
    if (r.dead) { say('Your mic is on but sending no sound. Check it isn’t muted, or pick another one.'); return; }
    if (r.found) store.set('lag', JSON.stringify([v.name, Math.max(-.05, Math.min(.25, r.lag - v.lag))]));
    if (r.heard) { say('Your mic can hear the beat. Put headphones on or turn them down, then check again.'); return; }
    passed = true; onvoice(v); set('idle'); say(`Sounds good. If you heard three beeps, you’re ready to record.${/airpods|bluetooth|hands-?free|buds/i.test(v.name) ? ' Wireless headphones sound like a phone call while their mic is on, so another mic will record better.' : ''}`);
  }
  /** No headphones: the browser takes the beat back out of the mic. You can't hear yourself, because that would howl. */
  async function without() { halt(); passed = false; const v = await mic(true); if (!v) return; passed = true; onvoice(v); set('idle'); say('Ready. The beat plays out loud and your browser takes it out of the recording. Your voice will sound a little thinner than with headphones.'); }

  /* ---------- recording ---------- */
  const slack = () => { let more = 0; try { const [who, s] = JSON.parse(store.get('lag')); if (who === voice.name) more = s; } catch { /* never measured */ } return voice.lag + LATE + more; };
  async function record(top) {
    if (state !== 'idle' || !voice || !passed) return; if (takes.length >= MOST) return say(`${MOST} takes is the most a song can hold. Delete one to make room.`); stopBeat(); const v = voice; set('busy'); say('Getting the beat ready.');
    let bed; try { bed = await bedFor(v.ctx.sampleRate); } catch (err) { console.error(err); set('idle'); return say('The beat didn’t load. Check your connection, then try again.'); } if (voice !== v || state !== 'busy') return;
    const ctx = v.ctx, pace = 60 / beat().bpm, four = Math.round(full.bar / full.per), count = four % 3 === 0 && four % 4 ? 3 : 4, from = parts[at][0], round = again.checked && !top ? parts[at][1] - from : 0, t0 = ctx.currentTime + .25, start = t0 + count * pace, rate = ctx.sampleRate, blocks = []; await ctx.resume();
    for (let i = 0; i < count; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * pace; o.frequency.value = i ? 1100 : 1650; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + .06); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .07); }
    let mix; if (round) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = bed; s.loop = true; s.loopStart = LEAD + from; s.loopEnd = LEAD + from + round; g.gain.value = song.beat; s.connect(g).connect(ctx.destination); s.start(start, LEAD + from); mix = { beat: g.gain, end() { s.stop(); g.disconnect(); } }; } else mix = lay(ctx, bed, start, from, { only: t => top });
    moves = [[-Infinity, names()]]; live = { v, blocks, mix, start, from, round, top, rate, count, pace, peaks: [], seen: 0 }; v.hear(b => { blocks.push(b); let p = 0; for (const x of b.data) p = Math.max(p, Math.abs(x)); live?.peaks.push([b.frame / rate, p]); }); set('rec'); follow();
  }
  /** Stops recording and turns what was caught into takes. */
  async function finish(gone = false) {
    if (state !== 'rec' || !live) return; const r = live, lag = slackFor(r); set('busy'); r.mix.end(); if (!gone) await new Promise(ok => setTimeout(ok, 1000 * (lag + 1100 / r.rate))); r.v.hear(null); live = null; cancelAnimationFrame(frame);
    if (!r.blocks.length) { set('idle'); return say('Nothing came in from your mic. Check it isn’t muted, then try again.'); }
    const data = join(r.blocks), zero = r.blocks[0].frame / r.rate, lead = r.start + lag - zero, cuts = r.round ? rounds(data.length, r.rate, lead, r.round) : [[Math.max(0, Math.round((lead - Math.min(2, r.count * r.pace)) * r.rate)), data.length]], made = []; let trouble = null;
    if (r.round && !cuts.length && data.length / r.rate - lead > 1) cuts.push([Math.max(0, Math.round((lead - .4) * r.rate)), data.length]);
    for (const [k, [a, b]] of cuts.entries()) {
      const bit = data.slice(a, b); if (b / r.rate - lead < .4 || takes.length >= MOST) continue; const g = gauge(bit, r.rate), put = t => r.from + t - r.start - lag - k * r.round, take = { id: crypto.randomUUID(), song: song.id, n: Math.max(0, ...takes.map(t => t.n)) + 1, at: put(zero + a / r.rate), rate: r.rate, data: bit, bpm: beat().bpm, fx: names(), moves: null, gain: g.gain, loud: 5, nudge: 0, layer: r.top };
      if (moves.length > 1) { const mine = moves.map(([t, list]) => [put(t), list]), before = mine.filter(m => m[0] <= take.at).at(-1), after = mine.filter(m => m[0] > take.at && m[0] < endOf(take)); if (after.length) take.moves = [[take.at, before[1]], ...after]; else take.fx = before[1]; }
      takes.push(take); song.order.push(take.id); song.picks = choose(song, take, parts); made.push(take); trouble ??= g.trouble;
    }
    set('idle'); if (!made.length) { draw(); return say('That was too short to keep.'); } chosen = made.at(-1).id; draw(); ontakes(takes.length);
    say(trouble === 'quiet' ? 'That take is almost silent. Check the right mic is picked, then try again.' : trouble === 'loud' ? 'Saved, but it was too loud in places and will crackle. Move back a little for the next one.' : made.length > 1 ? `Saved ${made.length} takes. Tap a part of any take to use it there.` : r.top ? 'Saved on top of the others.' : takes.filter(t => !t.layer).length > 1 ? 'Saved. Tap a part of any take to use it there.' : 'Saved. Play it back, or go again: every take is kept.');
    navigator.storage?.persist?.().catch(() => {}); try { for (const t of made) await saveTake(t); await saveSong(song); } catch (err) { lost(err); }
  }
  let slackOf = null; const slackFor = r => { if (voice === r.v) slackOf = slack(); return slackOf ?? r.v.lag; };

  /* ---------- listening back ---------- */
  async function listen() {
    if (state !== 'idle') return; stopBeat(); const mine = ++turn; set('busy'); say('Getting your song ready.');
    try { await deck(); await out.resume(); const bed = await bedFor(out.sampleRate); if (mine !== turn || box.hidden) return; const t0 = out.currentTime + .12, from = parts[at][0]; live = { mix: lay(out, bed, t0, from), start: t0, from, playing: true }; set('play'); say(plan(song, takes, parts).length ? 'Change effects while it plays.' : 'No takes yet, so this is just the beat.'); follow(); }
    catch (err) { console.error(err); if (mine === turn) { set('idle'); say('That didn’t play. Check your connection, then try again.'); } }
  }
  /** What plays songs back: its own, or the mic's. */
  async function deck() { if (!out || out.state === 'closed') { out = voice?.ctx ?? new AudioContext(); if (out !== voice?.ctx) await ready(out); } return out; }
  function halt() { if (state === 'rec') return finish(); turn++; if (live?.playing) { live.mix.end(); live = null; } cancelAnimationFrame(frame); if (state === 'play') { set('idle'); say(''); } needle.hidden = true; }
  /** Moves the needle, draws the voice as it comes in, and stops at the end of the song. */
  function follow() {
    frame = requestAnimationFrame(follow); const r = live; if (!r) return; const ctx = r.playing ? out : r.v.ctx, t = ctx.currentTime - r.start, pos = r.from + (r.round && t > 0 ? t % r.round : t); needle.hidden = pos < 0; needle.style.left = `${Math.min(1, Math.max(0, pos) / total()) * 100}%`;
    if (r.playing) { if (pos > total() + 1.2) halt(); return; } const [, p] = r.peaks.at(-1) ?? [0, 0]; meter.style.scale = `${Math.min(1, p * 1.4)} 1`; meter.classList.toggle('hot', p > .97);
    if (t < 0) say(String(Math.min(r.count, r.count - Math.floor(-t / r.pace)))); else { const n = Math.floor(t / (r.round || Infinity)) + 1 || 1, text = r.round ? `Recording, time ${n}. Stop whenever you like.` : 'Recording.'; if (status.textContent !== text) say(text); }
    const w = draft.width, h = draft.height, g = draft.getContext('2d'); g.fillStyle = '#ff7a52'; if (r.round && Math.floor(t / r.round) !== r.pass && t > 0) { r.pass = Math.floor(t / r.round); g.clearRect(0, 0, w, h); } for (; r.seen < r.peaks.length; r.seen++) { const [when, v] = r.peaks[r.seen], q = when - r.start - slackFor(r); if (q < 0) continue; const x = (r.from + (r.round ? q % r.round : q)) / total() * w, y = Math.max(1, Math.min(1, v * 1.6) * h * .46); g.fillRect(x, h / 2 - y, 1.6, y * 2); }
    if (!r.round && t > total() - r.from + .3) finish();
  }

  /* ---------- drawing ---------- */
  const draft = el('canvas', { width: 1400, height: 80 });
  function set(next) {
    state = next; const on = !!voice && passed, idle = state === 'idle'; box.classList.toggle('taping', state === 'rec'); draft.hidden = state !== 'rec'; if (state === 'rec') { draft.getContext('2d').clearRect(0, 0, 1400, 80); lanes.append(draft); }
    check.hidden = on; loudly.hidden = on; rec.hidden = over.hidden = !on; rec.textContent = state === 'rec' ? 'Stop' : 'Record'; over.hidden ||= !takes.some(t => !t.layer) || state === 'rec'; play.hidden = state === 'rec'; play.textContent = state === 'play' ? 'Stop' : 'Play';
    for (const b of [check, loudly, over, play, song$, voice$]) b.disabled = state === 'busy' || (state === 'play' && b !== play); rec.disabled = !(idle || state === 'rec'); for (const x of [again, long, pick]) x.disabled = !idle; song$.hidden = voice$.hidden = !takes.length; selfBox.hidden = !on || voice.speakers; pickBox.hidden = !voice || pick.options.length < 2; meter.parentNode.hidden = state !== 'rec';
  }
  /** One lane for each take. Tapping a part of a take uses it there; tapping it again leaves that part to the beat. */
  function draw() {
    const long = total(), least = Math.min(...parts.map(([a, b]) => b - a)); tape.style.setProperty('--long', `${Math.min(2400, Math.round(long / least * 38))}px`); const wide = ([a, b]) => `${(b - a) / long * 100}%`; ruler.replaceChildren(...parts.map((p, k) => { const b = button(clock(p[0]), () => { const go = state === 'play'; if (state === 'rec' || state === 'busy') return; if (go) halt(); at = k; draw(); if (go) listen(); }); b.style.width = wide(p); b.setAttribute('aria-pressed', k === at); b.setAttribute('aria-label', `Start from ${clock(p[0])}`); return b; }));
    lanes.replaceChildren(...takes.map(t => {
      const c = el('canvas', { width: 1400, height: 80 }), row = hue(el('div', { className: 'lane' + (t.id === chosen ? ' picked' : '') + (t.layer ? ' layer' : '') }), color(t)), name = button(t.layer ? `On top ${t.n}` : `Take ${t.n}`, () => { chosen = chosen === t.id ? null : t.id; draw(); }); name.className = 'called'; wavePaint(c, t);
      const cells = t.layer ? [] : parts.map((p, k) => { const b = button('', () => { if (state === 'rec' || state === 'busy') return; const go = state === 'play'; if (go) halt(); song.picks[k] = song.picks[k] === t.id ? null : t.id; chosen = t.id; keep(); draw(); if (go) listen(); }), covers = t.at + t.nudge < p[1] - .1 && endOf(t) > p[0] + .1; b.className = 'cell'; b.style.width = wide(p); b.disabled = !covers; b.setAttribute('aria-pressed', song.picks[k] === t.id && covers); b.setAttribute('aria-label', `Take ${t.n} at ${clock(p[0])}`); return b; });
      row.append(name, c, el('div', { className: 'cells' }, ...cells)); return row;
    }), ...(takes.length ? [] : [el('p', { className: 'haze', textContent: 'Your takes will line up here, one under another.' })])); if (state === 'rec') lanes.append(draft); detail(); set(state);
  }
  function wavePaint(c, t) {
    const g = c.getContext('2d'), long = total(), start = t.at + t.nudge, w = c.width, h = c.height, step = long / w * t.rate, k = Math.min(1.4, t.gain) * 2.2; g.fillStyle = color(t);
    for (let x = 0; x < w; x += 2) { const i = Math.round((x / w * long - start) * t.rate); if (i < 0 || i >= t.data.length) continue; let p = 0; for (let j = i, end = Math.min(t.data.length, i + step * 2); j < end; j += 7) p = Math.max(p, Math.abs(t.data[j])); const y = Math.max(.7, Math.min(1, p * k) * h * .46); g.fillRect(x, h / 2 - y, 1.5, y * 2); }
  }
  /** What can be changed about the picked take. */
  function detail() {
    const t = takes.find(t => t.id === chosen); if (!t) { bench.replaceChildren(...(undone ? [el('div', { className: 'strain left' }, button(`Bring back take ${undone.take.n}`, back))] : [])); return; }
    const tell = () => { saveTake(t).catch(lost); }, heard = () => live?.playing ? live.mix.chains.find(([x]) => x === t) : null, chips = el('div', { className: 'shelves', role: 'group' }, ...(t.moves ? [button('As your hand played it', () => {})] : []), ...Object.entries(EFFECTS).map(([k, [name]]) => { const b = button(name, () => { const next = new Set(t.moves ? [] : t.fx); if (!next.delete(k)) next.add(k); t.fx = [...next]; if (t.moves) t.moves = null; fx = new Set(t.fx); heard()?.[1].use(next); tell(); if (chips.children.length > Object.keys(EFFECTS).length) detail(); else mark(); }); b.name = k; return b; })), mark = () => { for (const b of chips.children) b.setAttribute('aria-pressed', b.name ? !t.moves && t.fx.includes(b.name) : true); }; chips.setAttribute('aria-label', 'Voice effects on this take'); mark();
    const loud = range(0, 9, .5, 'Take volume'), nudge = range(-250, 250, 5, 'Timing'), ms = el('output'), ink = () => { ms.textContent = t.nudge ? `${Math.abs(Math.round(t.nudge * 1000))} ms ${t.nudge < 0 ? 'earlier' : 'later'}` : 'On time'; }; loud.value = t.loud; nudge.value = t.nudge * 1000; ink(); loud.oninput = () => { t.loud = +loud.value; const g = heard()?.[2]; if (g) g.gain.setTargetAtTime(t.gain * (t.loud / 5) ** 1.6, out.currentTime, .02); }; loud.onchange = tell; nudge.oninput = () => { t.nudge = nudge.value / 1000; ink(); }; nudge.onchange = () => { tell(); const go = state === 'play'; if (go) halt(); draw(); if (go) listen(); };
    bench.replaceChildren(hue(el('div', { className: 'head' }, el('h2', { textContent: t.layer ? `On top ${t.n}` : `Take ${t.n}` }), chips, label('Volume', loud), label('Timing', nudge, ms), el('div', { className: 'strain left' }, button(t.layer ? 'Use it as a main take' : 'Play it on top of the others', () => { t.layer = !t.layer; if (t.layer) song.picks = song.picks.map(p => p === t.id ? null : p); else song.picks = choose(song, t, parts); tell(); keep(); halt(); draw(); }), button('Use it all the way through', () => { song.picks = parts.map(([a, b], k) => t.at + t.nudge < b - .1 && endOf(t) > a + .1 ? t.id : song.picks[k]); keep(); halt(); draw(); }), button('Delete', () => remove(t)))), color(t))); if (t.layer) bench.querySelectorAll('.strain button')[1].hidden = true;
    if (t.bpm !== beat().bpm) bench.append(el('p', { className: 'haze', textContent: `This was recorded at ${t.bpm} BPM. The beat is now ${beat().bpm}, so it won’t line up.` }));
  }
  function remove(t) { halt(); undone = { take: t, where: takes.indexOf(t), picks: song.picks.slice() }; takes = takes.filter(x => x !== t); song.order = takes.map(x => x.id); song.picks = song.picks.map(p => p === t.id ? null : p); chosen = null; dropTake(t.id).catch(lost); keep(); draw(); ontakes(takes.length); }
  function back() { const { take, where, picks } = undone; undone = null; takes.splice(where, 0, take); song.order = takes.map(x => x.id); song.picks = parts.map((_, k) => picks[k] ?? null); chosen = take.id; saveTake(take).then(keep, lost); draw(); ontakes(takes.length); }

  /* ---------- the finished song ---------- */
  async function save(bare) {
    halt(); const b = bare ? voice$ : song$, was = b.textContent; set('busy'); b.textContent = 'Making the file';
    try { const rate = (await deck()).sampleRate, bed = bare ? null : await bedFor(rate), ctx = new OfflineAudioContext(2, Math.ceil((total() + 2) * rate), rate); await ready(ctx); lay(ctx, bed, LEAD, 0, { bare }); const url = URL.createObjectURL(wav(await ctx.startRendering())); el('a', { href: url, download: `${(beat().name || 'Serenade song').replace(/[^\p{L}\p{N} _-]+/gu, '')}${bare ? ' voice' : ''}.wav` }).click(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
    catch (err) { console.error(err); say('The file didn’t come out. Try again, or make the song shorter.'); } b.textContent = was; set('idle');
  }
  again.onchange = () => { if (again.checked) say(`Records the part that starts at ${clock(parts[at][0])} over and over. Every time round becomes a take.`); }; long.onchange = () => { song.seconds = +long.value; shape(); draw(); if (takes.length) keep(); };
  bed.oninput = () => { song.beat = +bed.value; live?.mix.beat?.setTargetAtTime(song.beat, (live.playing ? out : live.v.ctx).currentTime, .02); }; bed.onchange = () => { if (takes.length) keep(); };
  self.oninput = () => voice?.volume(+self.value); pick.onchange = () => { store.set('mic', pick.value); if (voice?.speakers) without(); else test(); };
  function close() { if (box.hidden) return; halt(); turn++; const done = () => { shut(); passed = false; box.hidden = true; if (out && out.state !== 'closed') out.close(); out = null; onstop(); }; if (state === 'busy' && voice) { const wait = setInterval(() => { if (state === 'busy') return; clearInterval(wait); done(); }, 60); setTimeout(() => { if (state === 'busy') { clearInterval(wait); done(); } }, 4000); } else done(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && !box.hidden) halt(); });
  navigator.mediaDevices?.addEventListener?.('devicechange', () => { if (box.hidden || !passed || voice?.speakers || state === 'rec') return; passed = false; shut(); halt(); set('idle'); say('Something was plugged in or out. Check your headphones again before you record.'); });

  return {
    box, close, get song() { return song; }, get voice() { return passed ? voice : null; },
    /** Opens the booth on a song that was saved before, or a new one. */
    async start(found, effectsOn = []) { box.hidden = false; undone = null; at = 0; chosen = null; song = found ?? newSong(writeBeat(beat())); takes = []; fx = new Set(effectsOn); try { if (found) takes = await getTakes(found); } catch (err) { lost(err); } if (takes.length) fx = new Set(takes.at(-1).fx); long.value = song.seconds; bed.value = song.beat; self.value = 0; shape(); say(navigator.mediaDevices?.getUserMedia ? 'Put your headphones on, then check that your mic can’t hear the beat.' : 'This browser can’t record.'); set('idle'); check.disabled = loudly.disabled = !navigator.mediaDevices?.getUserMedia; draw(); box.scrollIntoView({ block: 'start', behavior: 'smooth' }); deck().then(d => box.hidden || bedFor(d.sampleRate)).catch(err => console.warn('The beat isn’t ready yet:', err)); },
    /** The beat changed under the takes. */
    changed(whole) { if (!song) return; if (whole) { halt(); } shape(); draw(); voice?.fit(keyOf(beat()), beat().bpm); },
  };
}
