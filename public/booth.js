// Recording: sing or rap over a beat as many times as you like, then keep the best take of each part. Takes are kept dry, so effects can change afterwards.
import { arrange } from './arrange.js';
import { grooveOf, keyOf, wav, writeBeat } from './beatbook.js';
import { calm, el, hue, store, svg } from './dom.js';
import { createTwine, loudness } from './twine.js';
import { renderBeat, stopBeat } from './studio.js';
import { beeps, choose, dropTake, endOf, gauge, getTakes, listenFor, newSong, partsOf, plan, rounds, saveSong, saveTake, stretch } from './takes.js';
import { EFFECTS, effects, openVoice, ready } from './voice.js';

const LATE = .006, TUNING = .015; // seconds a compressor holds sound back, and what autotune adds to that
const LEAD = .05, MOST = 16, PAINT = ['#ff7a52', '#2fe0b8', '#7fa0ff', '#ffb52e', '#ff4fa3', '#a873ff', '#62d0ff', '#d8e35c'], WHY = { NotAllowedError: 'The mic is blocked. Allow it from your browser’s address bar, then try again.', NotFoundError: 'No mic was found on this device.', NotReadableError: 'Another app is using the mic. Close it, then try again.', OverconstrainedError: 'That mic isn’t there any more. Pick another one.' };
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const ICON = { mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21', ears: 'M4 15v-2a8 8 0 0 1 16 0v2M4 14h3.5v6H6a2 2 0 0 1-2-2zM20 14h-3.5v6H18a2 2 0 0 0 2-2z', play: 'M8 5l11 7-11 7z', stop: 'M7 7h10v10H7z', dot: 'M12 5a7 7 0 1 0 .01 0z', top: 'M12 4l9 5-9 5-9-5zM3 14.500l9 5 9-5' };
// what each effect does to a voice, as a little drawing
const DOES = { tune: 'M1 15h8V9h9v4h8V5h9v5h8', harmony: 'M1 5q5.250-5 10.500 0t10.500 0 10.500 0 10.500 0M1 11q5.250-5 10.500 0t10.500 0 10.500 0 10.500 0M1 17q5.250-5 10.500 0t10.500 0 10.500 0 10.500 0', echo: 'M4 2v16M14 4.500v11M24 6.500v7M33 8v4M41 9v2', reverb: 'M4 9v2M11 6q3 4 0 8M19 4q5 6 0 12M28 2.500q6 7.500 0 15M37 1q8 9 0 18', drive: 'M1 10l4-7h7l4 14h7l4-14h7l4 14h5', deep: 'M1 10C8-5 15-5 22 10s14 15 21 0', radio: 'M1 2h42M1 18h42M1 10l3-3 3 6 3-5 3 4 3-5 3 6 3-5 3 4 3-4 3 5 3-6 3 5 3-3 3 2', wide: 'M18 10H3m5-5-5 5 5 5M26 10h15m-5-5 5 5-5 5' };
const drawing = (d, w = 24, h = 24) => svg('svg', { viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true' }, svg('path', { d })), face = (b, name, icon) => { if (b.name === name) return; b.name = name; b.replaceChildren(drawing(ICON[icon]), el('span', { textContent: name })); };

/** beat() is the beat as it is now. hand(): turns hand control on or off. onvoice(voice or null): the booth's mic opened or closed, for hand control to share. ontakes(count): takes were added or removed. */
export function createBooth({ beat, hand, handOn, onvoice, ontakes, onstop }) {
  const button = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className }), range = (min, max, step, name) => { const r = el('input', { type: 'range', min, max, step }); r.setAttribute('aria-label', name); return r; };
  const status = el('p', { className: 'lead' }), rec = button('', () => state === 'rec' ? finish() : record(false), 'shutter'), over = button('', () => record(true), 'side'), play = button('', () => state === 'play' ? halt() : listen(), 'side'), again = el('input', { type: 'checkbox' });
  const check = button('', () => test(), 'shutter'), loudly = button('I don’t have headphones', () => without(), 'plain'), pick = el('select'), self = range(0, 1.6, .05, 'Hear yourself'), bed = range(0, 1.4, .05, 'Beat volume'), ruler = el('div', { className: 'ruler' }), lanes = el('div', { className: 'lanes' }), needle = el('i', { className: 'needle' }), strand = createTwine(), bench = el('section', { className: 'takebench' });
  const long = el('div', { className: 'lengths', role: 'group' }, ...[[0, 'Short'], [60, '1 min'], [120, '2 min'], [180, '3 min']].map(([v, t]) => { const b = button(t, () => { song.seconds = v; shape(); draw(); if (takes.length) keep(); }); b.value = v; return b; }));
  const tape = el('div', { className: 'tape' }, el('div', { className: 'stage' }, el('div', { className: 'sides' }, el('span', { textContent: 'The beat' }), el('span', { textContent: 'You' })), strand.canvas, ruler), lanes, el('div', { className: 'run' }, needle)), reel = el('div', { className: 'reel' }, tape), tally = el('b', { className: 'tally', hidden: true }), title = el('h2'), speed = el('p');
  const song$ = button('Download song', () => save(false)), voice$ = button('Just the voice', () => save(true)), reach = button('Hand control', () => hand()), label = (text, ...x) => el('label', { className: 'tempo' }, text, ...x), pickBox = label('Mic', pick), selfBox = label('Hear yourself', self);
  const bars = Array.from({ length: 21 }, () => el('i')), word = el('span'), light = el('div', { className: 'miclight' }, drawing(ICON.mic), el('div', { className: 'bars' }, ...bars), word); word.setAttribute('role', 'status'); bars[0].parentNode.setAttribute('aria-hidden', 'true');
  const box = el('section', { className: 'booth', hidden: true }, el('div', { className: 'top' }, el('div', {}, title, speed), el('div', { className: 'strain left' }, song$, voice$, reach, button('Back to the beat', () => close()))), el('div', { className: 'scene' }, reel, tally), bench, el('div', { className: 'mix' }, long, el('label', { className: 'auto' }, again, 'Keep going round the lit part'), label('Beat', bed), selfBox, pickBox), el('div', { className: 'deck' }, light, status, el('div', { className: 'transport' }, play, check, rec, over), loudly)); box.setAttribute('aria-label', 'Recording'); status.setAttribute('role', 'status'); long.setAttribute('aria-label', 'Length of the song'); pick.setAttribute('aria-label', 'Microphone'); tally.setAttribute('aria-hidden', 'true'); face(check, 'Check my headphones', 'ears'); face(over, 'Record on top', 'top');
  let song = null, takes = [], full = null, parts = [], state = 'idle', voice = null, passed = false, out = null, sheet = null, sheetFor = '', at = 0, chosen = null, fx = new Set(), moves = [], live = null, frame = 0, undone = null, turn = 0;
  const say = text => { status.textContent = text; }, total = () => parts.at(-1)?.[1] ?? 0, key = () => writeBeat({ ...beat(), name: '' }) + '|' + song.seconds, names = () => [...fx], color = t => PAINT[(t.n - 1) % PAINT.length], keep = () => saveSong(song).catch(lost), lost = err => { console.error(err); say('This browser wouldn’t save that. Private windows and full disks can’t keep takes, so download your song before you leave.'); };

  /* ---------- the song ---------- */
  function shape() { full = stretch(arrange(grooveOf(beat())), song.seconds); parts = partsOf(full); song.picks = parts.map((_, k) => song.picks[k] ?? null); at = Math.min(at, parts.length - 1); }
  /** The beat as one long recording, made once and kept until the beat changes. */
  async function bedFor(rate) {
    const want = key() + rate; if (sheetFor !== want) { sheetFor = want; const made = weave(rate); sheet = made; made.then(b => { if (sheet !== made || box.hidden) return; strand.beat(b, LEAD); if (!live) strand.draw({ at }); }, () => { if (sheet === made) sheetFor = ''; }); } return sheet;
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
      const v = await openVoice({ speakers, mic: store.get('mic') ?? '', volume: 0, onhowl: () => { howling = true; self.value = 0; say('Muted what you hear: your speakers were feeding back into the mic. The recording is fine. Put headphones on before turning it back up.'); }, onend: () => { if (voice !== v) return; if (state === 'rec') finish(true); voice = null; watch(); onvoice(null); passed = false; set('idle'); say('The mic was unplugged or switched off. Check your headphones again to carry on.'); } });
      if (mine !== turn || box.hidden) { v.close(); return null; } voice = v; v.onuse = (list, t) => { fx = new Set(list); if (live && handOn()) moves.push([t, [...list]]); }; v.use(new Set(fx)); howling = leaking = false; watch();
      const all = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.deviceId !== 'communications'); pick.replaceChildren(...all.map((d, i) => el('option', { value: d.deviceId, textContent: d.label || `Mic ${i + 1}` }))); pick.value = v.id; pickBox.hidden = all.length < 2; return v;
    } catch (err) { console.error(err); if (mine === turn) { set('idle'); if (err.name === 'OverconstrainedError') store.set('mic', ''); say(WHY[err.name] ?? 'The mic didn’t start. Try again.'); } return null; }
  }
  function shut() { if (!voice) return; onvoice(null); voice.close(); voice = null; self.value = 0; watch(); }
  /** Everything the mic hears for a while, from exactly when: { data, from } with from on the mic's own clock. */
  function catchSound(v, seconds) { return new Promise(done => { const got = []; let n = 0; v.hear(b => { got.push(b); n += b.data.length; if (n < seconds * v.ctx.sampleRate) return; v.hear(null); done({ data: join(got), from: got[0].frame / v.ctx.sampleRate }); }); setTimeout(() => { if (got.length) return; v.hear(null); done({ data: new Float32Array(1), from: 0 }); }, seconds * 1000 + 1500); }); }
  const join = blocks => { const out = new Float32Array(blocks.reduce((n, b) => n + b.data.length, 0)); let i = 0; for (const b of blocks) { out.set(b.data, i); i += b.data.length; } return out; };
  /** Plays three beeps and listens for them. If the mic hears them, the beat would end up in every take. */
  async function sound(v) {
    const rate = v.ctx.sampleRate, sent = beeps(rate), b = v.ctx.createBuffer(1, sent.length, rate), s = v.ctx.createBufferSource(); b.copyToChannel(sent, 0); s.buffer = b; s.connect(v.ctx.destination); const caught = catchSound(v, 1.7), t = v.ctx.currentTime + .3; s.start(t); const { data, from } = await caught, skip = Math.max(0, Math.round((t - from) * rate)), found = listenFor(sent, data.subarray(skip), rate); return { ...found, dead: data.every(x => Math.abs(x) < 1e-5) };
  }
  async function test() {
    halt(); passed = false; const v = await mic(false); if (!v) return; say('Listening for three beeps.'); let r; try { r = await sound(v); } catch (err) { console.error(err); r = { dead: true }; } if (voice !== v) return; set('idle');
    if (r.dead) { say('Your mic is on but sending no sound. Check it isn’t muted, or pick another one.'); return; }
    if (r.found) store.set('lag', JSON.stringify([v.name, Math.max(-.05, Math.min(.25, r.lag - v.lag))]));
    if (r.heard) { leaking = true; say('Your mic can hear the beat. Put headphones on or turn them down, then check again.'); return; }
    passed = true; onvoice(v); set('idle'); say(`Sounds good. If you heard three beeps, you’re ready to record.${/airpods|bluetooth|hands-?free|buds/i.test(v.name) ? ' Wireless headphones sound like a phone call while their mic is on, so another mic will record better.' : ''}`);
  }
  /** No headphones: the browser takes the beat back out of the mic. You can't hear yourself, because that would howl. */
  async function without() { halt(); passed = false; const v = await mic(true); if (!v) return; passed = true; onvoice(v); set('idle'); say('Ready. The beat plays out loud and your browser takes it out of the recording. Your voice will sound a little thinner than with headphones.'); }

  /* ---------- is the mic hearing you? ---------- */
  const past = new Array(21).fill(0); let watching = 0, leaking = false, howling = false, clipped = 0, spoke = 0;
  const MIC = { off: 'Mic off', on: 'Mic on', loud: 'Too loud, move back a little', beat: 'Your mic hears your speakers', howl: 'Feedback, so what you hear is muted', none: 'No sound from your mic' };
  function glow(mood) { if (light.dataset.mood === mood) return; light.dataset.mood = mood; word.textContent = MIC[mood]; }
  /** Shows what the mic is getting for as long as it is open, recording or not. */
  function watch() {
    clearInterval(watching); past.fill(0); spoke = performance.now(); clipped = 0; const v = voice; if (!v) { for (const b of bars) b.style.scale = ''; return glow('off'); }
    watching = setInterval(() => { if (voice !== v) return watch(); const p = v.peak, now = performance.now(); past.push(p); past.shift(); if (p > .0004) spoke = now; if (p > .97) clipped = now; bars.forEach((b, i) => { b.style.scale = `1 ${Math.max(.12, Math.min(1, past[i] ** .6 * 1.15)).toFixed(2)}`; }); glow(howling ? 'howl' : leaking ? 'beat' : now - clipped < 1200 && clipped ? 'loud' : now - spoke > 4000 ? 'none' : 'on'); }, 60);
  }

  /* ---------- recording ---------- */
  const slack = () => { let more = 0; try { const [who, s] = JSON.parse(store.get('lag')); if (who === voice.name) more = s; } catch { /* never measured */ } return voice.lag + LATE + more; };
  async function record(top) {
    if (state !== 'idle' || !voice || !passed) return; if (takes.length >= MOST) return say(`${MOST} takes is the most a song can hold. Delete one to make room.`); stopBeat(); const v = voice; set('busy'); say('Getting the beat ready.');
    let bed; try { bed = await bedFor(v.ctx.sampleRate); } catch (err) { console.error(err); set('idle'); return say('The beat didn’t load. Check your connection, then try again.'); } if (voice !== v || state !== 'busy') return;
    const ctx = v.ctx, pace = 60 / beat().bpm, four = Math.round(full.bar / full.per), count = four % 3 === 0 && four % 4 ? 3 : 4, from = parts[at][0], round = again.checked && !top ? parts[at][1] - from : 0, t0 = ctx.currentTime + .25, start = t0 + count * pace, rate = ctx.sampleRate, blocks = []; await ctx.resume();
    for (let i = 0; i < count; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * pace; o.frequency.value = i ? 1100 : 1650; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + .06); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .07); }
    let mix; if (round) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = bed; s.loop = true; s.loopStart = LEAD + from; s.loopEnd = LEAD + from + round; g.gain.value = song.beat; s.connect(g).connect(ctx.destination); s.start(start, LEAD + from); mix = { beat: g.gain, end() { s.stop(); g.disconnect(); } }; } else mix = lay(ctx, bed, start, from, { only: t => top });
    moves = [[-Infinity, names()]]; live = { v, blocks, mix, start, from, round, top, rate, count, pace, peaks: [], seen: 0, sung: new Float32Array(900) }; v.hear(b => { blocks.push(b); let p = 0; for (const x of b.data) p = Math.max(p, Math.abs(x)); live?.peaks.push([b.frame / rate, p]); }); set('rec'); follow();
  }
  /** Stops recording and turns what was caught into takes. */
  async function finish(gone = false) {
    if (state !== 'rec' || !live) return; const r = live, lag = slackFor(r); set('busy'); r.mix.end(); if (!gone) await new Promise(ok => setTimeout(ok, 1000 * (lag + 1100 / r.rate))); r.v.hear(null); live = null; cancelAnimationFrame(frame); needle.hidden = true; tally.hidden = true;
    if (!r.blocks.length) { set('idle'); strand.draw({ at }); return say('Nothing came in from your mic. Check it isn’t muted, then try again.'); }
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
  function halt() { if (state === 'rec') return finish(); turn++; if (live?.playing) { live.mix.end(); live = null; } cancelAnimationFrame(frame); if (state === 'play') { set('idle'); say(''); } needle.hidden = true; if (full) strand.draw({ at }); }
  /** Moves the needle, draws the voice as it comes in, and stops at the end of the song. */
  function follow() {
    frame = requestAnimationFrame(follow); const r = live; if (!r) return; const ctx = r.playing ? out : r.v.ctx, t = ctx.currentTime - r.start, pos = r.from + (r.round && t > 0 ? t % r.round : t), share = Math.min(1, Math.max(0, pos) / total()); needle.hidden = pos < 0; needle.style.left = `${share * 100}%`;
    if (reel.scrollWidth > reel.clientWidth + 4) { const side = ruler.offsetLeft, x = side + share * (tape.clientWidth - side), left = reel.scrollLeft; if (x < left + side || x > left + reel.clientWidth * .8) reel.scrollTo({ left: x - side - 30, behavior: calm ? 'auto' : 'smooth' }); }
    if (r.playing) { strand.draw({ pos, at }); if (pos > total() + 1.2) halt(); return; } const [, p] = r.peaks.at(-1) ?? [0, 0]; rec.style.setProperty('--loud', Math.min(1, p * 1.4).toFixed(2)); rec.classList.toggle('hot', p > .97);
    if (t < 0) { const n = String(Math.min(r.count, r.count - Math.floor(-t / r.pace))); if (tally.textContent !== n || tally.hidden) { tally.textContent = n; tally.hidden = false; if (n === '1') say('Get ready.'); if (!calm) tally.animate([{ scale: 1.25, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 160 }); } } else { tally.hidden = true; const n = Math.floor(t / (r.round || Infinity)) + 1 || 1, text = r.round ? `Recording, time ${n}. Stop whenever you like.` : 'Recording.'; if (status.textContent !== text) say(text); }
    if (r.round && Math.floor(t / r.round) !== r.pass && t > 0) { r.pass = Math.floor(t / r.round); r.sung.fill(0); } for (; r.seen < r.peaks.length; r.seen++) { const [when, v] = r.peaks[r.seen], q = when - r.start - slackFor(r); if (q < 0) continue; const i = Math.floor((r.from + (r.round ? q % r.round : q)) / total() * r.sung.length); for (let k = i, end = i + Math.ceil(.02 / total() * r.sung.length); k <= end && k < r.sung.length; k++) r.sung[k] = Math.max(.04, Math.min(1, v * 1.6)); }
    strand.draw({ pos, at, live: r.sung }); if (!r.round && t > total() - r.from + .3) finish();
  }

  /* ---------- drawing ---------- */
  function set(next) {
    state = next; const on = !!voice && passed, idle = state === 'idle'; box.classList.toggle('taping', state === 'rec'); box.classList.toggle('full', takes.length > 0); if (state !== 'rec') rec.style.setProperty('--loud', 0);
    check.hidden = on; loudly.hidden = on; rec.hidden = over.hidden = !on; face(rec, state === 'rec' ? 'Stop' : 'Record', state === 'rec' ? 'stop' : 'dot'); over.hidden ||= !takes.some(t => !t.layer) || state === 'rec'; play.hidden = state === 'rec'; face(play, state === 'play' ? 'Stop playing' : 'Play', state === 'play' ? 'stop' : 'play');
    for (const b of [check, loudly, over, play, song$, voice$]) b.disabled = state === 'busy' || (state === 'play' && b !== play); rec.disabled = !(idle || state === 'rec'); for (const x of [again, pick, ...long.children]) x.disabled = !idle; for (const b of long.children) b.setAttribute('aria-pressed', +b.value === song?.seconds); song$.hidden = voice$.hidden = !takes.length; selfBox.hidden = !on || voice.speakers; pickBox.hidden = !voice || pick.options.length < 2;
  }
  /** One lane for each take. Tapping a part of a take uses it there; tapping it again leaves that part to the beat. */
  function draw() {
    const long = total(), least = Math.min(...parts.map(([a, b]) => b - a)); tape.style.setProperty('--long', `${Math.min(2400, Math.round(long / least * 38))}px`); const wide = ([a, b]) => `${(b - a) / long * 100}%`; ruler.replaceChildren(...parts.map((p, k) => { const b = button(clock(p[0]), () => { const go = state === 'play'; if (state === 'rec' || state === 'busy') return; if (go) halt(); at = k; draw(); if (go) listen(); }); b.style.width = wide(p); b.setAttribute('aria-pressed', k === at); b.setAttribute('aria-label', `Start from ${clock(p[0])}`); return b; }));
    lanes.replaceChildren(...takes.map(t => {
      const c = el('canvas', { width: 1400, height: 80 }), row = hue(el('div', { className: 'lane' + (t.id === chosen ? ' picked' : '') + (t.layer ? ' layer' : '') }), color(t)), name = button(t.layer ? `On top ${t.n}` : `Take ${t.n}`, () => { chosen = chosen === t.id ? null : t.id; draw(); }); name.className = 'called'; wavePaint(c, t);
      const cells = t.layer ? [] : parts.map((p, k) => { const b = button('', () => { if (state === 'rec' || state === 'busy') return; const go = state === 'play'; if (go) halt(); song.picks[k] = song.picks[k] === t.id ? null : t.id; chosen = t.id; keep(); draw(); if (go) listen(); }), covers = t.at + t.nudge < p[1] - .1 && endOf(t) > p[0] + .1; b.className = 'cell'; b.style.width = wide(p); b.disabled = !covers; b.setAttribute('aria-pressed', song.picks[k] === t.id && covers); b.setAttribute('aria-label', `Take ${t.n} at ${clock(p[0])}`); return b; });
      row.append(name, c, el('div', { className: 'cells' }, ...cells)); return row;
    })); paint(); detail(); set(state);
  }
  /** The double strand: the beat, and whichever take is heard where. */
  function paint() {
    const b = beat(), far = total(); title.textContent = b.name || 'Your song'; speed.textContent = `${b.bpm} BPM. Takes stay in this browser, on this device.`; strand.shape({ parts, total: far, beat: 60 / b.bpm, per: Math.round(full.bar / full.per) });
    const loud = new Map(takes.map(t => [t, loudness(t.data, t.rate, far, 900, t.at + t.nudge).map(p => Math.min(1, p * Math.min(1.4, t.gain) * 2.2 * (t.loud / 5) ** .8))])); strand.voices(plan(song, takes, parts).map(p => ({ from: p.from, to: p.to, loud: loud.get(p.take), color: color(p.take) }))); if (!live) strand.draw({ at });
  }
  function wavePaint(c, t) {
    const g = c.getContext('2d'), long = total(), start = t.at + t.nudge, w = c.width, h = c.height, step = long / w * t.rate, k = Math.min(1.4, t.gain) * 2.2; g.fillStyle = color(t);
    for (let x = 0; x < w; x += 2) { const i = Math.round((x / w * long - start) * t.rate); if (i < 0 || i >= t.data.length) continue; let p = 0; for (let j = i, end = Math.min(t.data.length, i + step * 2); j < end; j += 7) p = Math.max(p, Math.abs(t.data[j])); const y = Math.max(.7, Math.min(1, p * k) * h * .46); g.fillRect(x, h / 2 - y, 1.5, y * 2); }
  }
  /** What can be changed about the picked take. */
  function detail() {
    const t = takes.find(t => t.id === chosen) ?? null, tell = () => { if (t) saveTake(t).catch(lost); }, heard = () => t && live?.playing ? live.mix.chains.find(([x]) => x === t) : null;
    const chips = el('div', { className: 'pedals', role: 'group' }, ...(t?.moves ? [button('As your hand played it', () => {}, 'byhand')] : []), ...Object.entries(EFFECTS).map(([k, [name, c]]) => { const b = button('', () => { const next = new Set(!t ? fx : t.moves ? [] : t.fx), moved = !!t?.moves; if (!next.delete(k)) next.add(k); if (t) { t.fx = [...next]; t.moves = null; heard()?.[1].use(next); tell(); } fx = new Set(next); if (voice) voice.use(new Set(next)); if (moved) detail(); else mark(); }); b.append(drawing(DOES[k], 44, 20), name); b.name = k; return hue(b, c); })), mark = () => { for (const b of chips.children) b.setAttribute('aria-pressed', b.name ? t ? !t.moves && t.fx.includes(b.name) : fx.has(b.name) : true); }; chips.setAttribute('aria-label', t ? 'Voice effects on this take' : 'Voice effects for your next take'); mark();
    if (!t) return bench.replaceChildren(el('div', { className: 'head' }, el('h2', { textContent: 'Your voice' }), el('p', { textContent: 'Pick a sound now, or change it after you record.' }), ...(undone ? [el('div', { className: 'strain left' }, button(`Bring back take ${undone.take.n}`, back))] : [])), chips);
    const loud = range(0, 9, .5, 'Take volume'), nudge = range(-250, 250, 5, 'Timing'), ms = el('output'), ink = () => { ms.textContent = t.nudge ? `${Math.abs(Math.round(t.nudge * 1000))} ms ${t.nudge < 0 ? 'earlier' : 'later'}` : 'On time'; }; loud.value = t.loud; nudge.value = t.nudge * 1000; ink(); loud.oninput = () => { t.loud = +loud.value; const g = heard()?.[2]; if (g) g.gain.setTargetAtTime(t.gain * (t.loud / 5) ** 1.6, out.currentTime, .02); }; loud.onchange = () => { tell(); paint(); }; nudge.oninput = () => { t.nudge = nudge.value / 1000; ink(); }; nudge.onchange = () => { tell(); const go = state === 'play'; if (go) halt(); draw(); if (go) listen(); };
    bench.replaceChildren(hue(el('div', { className: 'head' }, el('h2', { textContent: t.layer ? `On top ${t.n}` : `Take ${t.n}` }), label('Volume', loud), label('Timing', nudge, ms), el('div', { className: 'strain left' }, button(t.layer ? 'Use it as a main take' : 'Play it on top of the others', () => { t.layer = !t.layer; if (t.layer) song.picks = song.picks.map(p => p === t.id ? null : p); else song.picks = choose(song, t, parts); tell(); keep(); halt(); draw(); }), button('Use it all the way through', () => { song.picks = parts.map(([a, b], k) => t.at + t.nudge < b - .1 && endOf(t) > a + .1 ? t.id : song.picks[k]); keep(); halt(); draw(); }), button('Delete', () => remove(t)))), color(t)), chips); if (t.layer) bench.querySelectorAll('.strain button')[1].hidden = true;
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
  again.onchange = () => { if (again.checked) say(`Records the part that starts at ${clock(parts[at][0])} over and over. Every time round becomes a take.`); };
  bed.oninput = () => { song.beat = +bed.value; live?.mix.beat?.setTargetAtTime(song.beat, (live.playing ? out : live.v.ctx).currentTime, .02); }; bed.onchange = () => { if (takes.length) keep(); };
  self.oninput = () => { howling = false; voice?.volume(+self.value); }; pick.onchange = () => { store.set('mic', pick.value); if (voice?.speakers) without(); else test(); };
  function close() { if (box.hidden) return; halt(); turn++; const done = () => { shut(); passed = false; box.hidden = true; box.parentNode.classList.remove('recording'); if (out && out.state !== 'closed') out.close(); out = null; onstop(); }; if (state === 'busy' && voice) { const wait = setInterval(() => { if (state === 'busy') return; clearInterval(wait); done(); }, 60); setTimeout(() => { if (state === 'busy') { clearInterval(wait); done(); } }, 4000); } else done(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && !box.hidden) halt(); });
  navigator.mediaDevices?.addEventListener?.('devicechange', () => { if (box.hidden || !passed || voice?.speakers || state === 'rec') return; passed = false; shut(); halt(); set('idle'); say('Something was plugged in or out. Check your headphones again before you record.'); });

  return {
    box, close, get song() { return song; }, get voice() { return passed ? voice : null; },
    /** Opens the booth on a song that was saved before, or a new one. */
    async start(found, effectsOn = []) { box.hidden = false; box.parentNode.classList.add('recording'); strand.grow(); watch(); undone = null; at = 0; chosen = null; song = found ?? newSong(writeBeat(beat())); takes = []; fx = new Set(effectsOn); try { if (found) takes = await getTakes(found); } catch (err) { lost(err); } if (takes.length) fx = new Set(takes.at(-1).fx); bed.value = song.beat; self.value = 0; shape(); say(navigator.mediaDevices?.getUserMedia ? 'Put your headphones on, then check that your mic can’t hear the beat.' : 'This browser can’t record.'); set('idle'); check.disabled = loudly.disabled = !navigator.mediaDevices?.getUserMedia; draw(); box.closest('#maker').scrollTo(0, 0); scrollTo(0, 0); deck().then(d => box.hidden || bedFor(d.sampleRate)).catch(err => console.warn('The beat isn’t ready yet:', err)); },
    /** The beat changed under the takes. */
    changed(whole) { if (!song) return; if (whole) { halt(); } shape(); draw(); voice?.fit(keyOf(beat()), beat().bpm); },
  };
}
