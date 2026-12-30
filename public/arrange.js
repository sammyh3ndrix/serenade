// Turns a groove (see grooves.js), a mutation or a splice into a full arrangement for studio.js: real instruments, a played feel, and a shape that builds, fills and breaks down.
// A few styles are arranged by hand instead, in beats.js.
import { chordOf, hits, isPitched, lengthOf, lowest } from './band.js';
import { BEATS } from './beats.js';
import { GROOVES, paint } from './grooves.js';
import { LEVELS } from './levels.js';
import { nameOf, notesOf } from './studio.js';

const list = s => new Set(s.split(' '));
const KITS = {
  trap: list('trap drill phonk memphis-rap crunk southern-hip-hop chopped-and-screwed bay-area-rap hyphy based-music cloud-rap sad-rap-drain-gang emo-rap plugg pluggnb rage grime rnb contemporary-rnb reggaeton dancehall baile-funk afrobeats k-pop hyperpop digicore jerk sigilkore dariacore dubstep electro jersey-club footwork future-bass'),
  house: list('house techno acid trance psytrance hardstyle italo-disco dance-pop amapiano gqom kwaito ambient-house uk-garage ebm synth-pop krushclub future-funk industrial schlager vaporwave'),
  dusty: list('hip-hop boom-bap west-coast-hip-hop g-funk jazz-rap lo-fi-hip-hop trip-hop jungle dnb breakbeat downtempo chillwave idm'),
  none: list('chiptune noise-music musique-concrete'), // these are meant to sound like machines
};
const kitOf = g => Object.keys(KITS).find(k => KITS[k].has(g.drummer ?? g.id)) ?? 'kit';

/* ---------- which recording plays which instrument ---------- */
// voice: [pack, sound for a main hit, sound for the other hit, gain]; pack 'own' is the style's own kit
const DRUM = {
  kick: ['own', 'kick', 'kick', 1], snare: ['own', 'snare', 'snare', 1], crack: ['own', 'rimshot', 'rimshot', 1], clap: ['own', 'clap', 'clap', 1], hat: ['own', 'hat', 'open', 1.05], tick: ['own', 'hat', 'open', 1.05], rim: ['own', 'stick', 'stick', .9],
  ride: ['kit', 'ride', 'bell', 1.4], crash: ['kit', 'crash', 'crash', .8], hands: ['perc', 'claps', 'claps', .8], shaker: ['perc', 'shaker', 'shaker', .8], scrape: ['perc', 'guiro', 'guirotap', .55], bell: ['perc', 'cowbell', 'cowbell', .4], wood: ['perc', 'claves', 'claves', .5],
  block: ['perc', 'wood', 'wood', .5], jingle: ['perc', 'tambourine', 'tambourine', .7],
};
const HAS = { trap: { rimshot: 'snare', stick: 'rim' }, house: { rimshot: 'snare', stick: 'snare' }, dusty: { stick: 'rimshot', clap: 'rimshot' }, kit: { clap: null } }; // what each kit uses for a sound it lacks
const SOFT = { trap: .23, house: .23, dusty: .33, kit: .34 };
const TUNED = { 808: ['808', .31], dirt808: ['808', .33], bass: ['synthbass', .7], ebass: ['ebass', .72], slap: ['ebass', .72], upright: ['upright', .8], piano: ['piano', .38], epiano: ['epiano', .36], sax: ['sax', .55], electric: ['guitar', .46], guitar: ['guitar', .46], muted: ['guitar', .46], bells: ['bells', .26], metal: ['vibes', .34], mallet: ['vibes', .4] };
const LOW = /^(808|dirt808|sub|bass|ebass|slap|upright|tuba|log|acid|wobble)$/, HATS = /^(hat|tick|ride|shaker|brush)$/, SNARE = /^(snare|crack|clap)$/, KICK = /^(kick|stomp)$/;
const role = p => KICK.test(p.voice) ? 'kick' : SNARE.test(p.voice) ? 'snare' : HATS.test(p.voice) ? 'hats' : !isPitched(p.voice) ? 'perc' : LOW.test(p.voice) ? 'bass' : p.chord ? 'chords' : 'tune';

/** How hard each step is hit: harder on the beat, lighter between, the way hands fall. */
function loudness(c, i, per, kind) {
  if (c === '.' || c === '_') return '.'; if ('rtq'.includes(c)) return c; if (c === '-') return i % per ? '3' : '4';
  const on = i % per === 0, half = per % 2 === 0 && i % per === per / 2; return kind === 'hats' ? on ? '8' : half ? '6' : '5' : on ? '9' : half ? '8' : '7';
}
function drumTrack(p, kit, per, total) {
  let [pack, main, other, gain] = DRUM[p.voice] ?? []; const kind = role(p), full = Array.from({ length: total }, (_, i) => p.steps[i % p.steps.length]);
  if (p.voice === 'skin') { const high = (p.args?.[0] ?? 300) > 300; [pack, main, other, gain] = ['perc', high ? 'bongo' : 'conga', high ? 'bongolow' : 'low', .75]; }
  if (kit === 'none') pack = undefined;
  if (pack === 'own') { const swap = HAS[kit] ?? {}; if (main === 'clap' && kit === 'kit') [pack, main, other] = ['perc', 'claps', 'claps']; else { pack = kit; main = main in swap ? swap[main] : main; other = other in swap ? swap[other] : other; } }
  const base = pack ? gain * (pack === 'perc' ? .3 : SOFT[pack]) : .34, [a, b] = pack ? [main, other] : ['~x~' + p.voice, '~o~' + p.voice];
  const line = (steps, want) => steps.map((c, i) => (c === 'o') === want ? loudness(c === 'o' ? 'x' : c, i, per, kind) : '.').join(''), clip = steps => a === b ? { [a]: steps.map((c, i) => loudness(c === 'o' ? 'x' : c, i, per, kind)).join('') } : { [a]: line(steps, false), ...(steps.includes('o') && { [b]: line(steps, true) }) };
  const clips = { A: clip(full) }, set = (s, i, c) => s.slice(0, i) + c + s.slice(i + 1), live = pack === 'kit' || pack === 'dusty';
  // Second time round there is a little more going on, and the last bar leads into the next part.
  if (kind === 'hats' && pack && p.voice !== 'ride' && kit === 'trap' && per === 4 && total >= 16) { let s = clips.A[a]; for (const i of [total - 2, total - 6, Math.floor(total / 2) - 1]) if (s[i] !== '.') s = set(s, i, i % 3 ? 'r' : 't'); clips.B = { ...clips.A, [a]: s }; }
  else if (/^(hat|tick)$/.test(p.voice) && pack && per % 2 === 0 && total >= per * 4) { const i = total - per / 2; clips.B = { ...clips.A, [a]: set(clips.A[a], i, '.'), [b]: set(clips.A[b] ?? '.'.repeat(total), i, '7') }; }
  if (kind === 'snare' && pack && total >= per * 4) {
    const from = total - per, roll = per === 4 ? '5.78' : per === 3 ? '578' : per === 2 ? '78' : null;
    if (roll) { clips.fill = { ...clips.A, [a]: clips.A[a].slice(0, from) + (live ? '6' : clips.A[a][from]) + roll.slice(1) }; if (pack === 'kit' && per > 2) { clips.fill[a] = clips.A[a].slice(0, from) + '7' + '.'.repeat(per - 1); clips.fill.tom = '.'.repeat(from + 1) + '7' + '.'.repeat(per - 2); clips.fill.floor = '.'.repeat(total - 1) + '8'; } }
    if (live && per === 4 && p.voice === 'snare') { let s = clips.A[a]; for (let i = 7; i < total; i += 16) if (s[i] === '.') s = set(s, i, '2'); clips.B = { ...clips.A, [a]: s }; }
  }
  return { pack: pack ?? null, args: p.args, bus: 'drums', gain: base, room: live || pack === 'perc' ? .12 : .05, loose: kind === 'kick' ? .001 : live || !pack || pack === 'perc' ? .006 : .002, clips };
}
function noteTrack(p, per, total, busy, driven) {
  const [pack, gain] = TUNED[p.voice] ?? [], kind = role(p), base = lowest(p.voice) + (p.shift ?? 0), events = [], struck = pack && !LOW.test(p.voice);
  for (let i = 0; i < total; i++) {
    const c = hits(p, i); if (!c) continue; let n = 1; while (i + n < total && p.steps[(i + n) % p.steps.length] === '_') n++;
    const root = parseInt(c, 36), at = i % per, v = kind === 'bass' ? at ? 7 : 8 : kind === 'chords' ? at ? 5 : 6 : at === 0 ? 8 : at * 2 === per ? 7 : 6;
    // Pianos, bells and plucked guitars ring on until the next note, as they would under a player's hands.
    let ring = n; if (struck && !p.chord && p.voice !== 'muted' && n === 1) while (ring < per && !hits(p, i + ring)) ring++;
    events.push(`${i}:${chordOf(p.chord, root).map(up => nameOf(base + root + up)).join('+')}/${ring}@${v}`);
  }
  return {
    pack: pack ?? null, voice: p.voice, gain: (gain ?? .62) * (p.chord ? .72 : 1), clips: { A: events.join(' ') }, loose: .006, late: kind === 'bass' ? .002 : .006, strum: /guitar|nylon|electric|mandolin|oud/.test(p.voice) ? .014 : .005,
    ...(p.voice === 'dirt808' && { drive: 3 }), ...(p.voice === '808' && { drive: 1.3 }), ...(p.voice === 'bells' && { low: 7000 }),
    duck: driven ? kind === 'bass' ? .5 : .22 : kind === 'bass' ? .15 : 0, room: kind === 'bass' ? 0 : .1, hall: kind === 'bass' ? 0 : busy ? .14 : .24,
  };
}

// How far to turn each beat up or down (in dB) so they all come out equally loud. A splice sits between its two parents.
const levelOf = g => { const ids = g.from ?? [g.arranged ? g.id : g.id + '~' in LEVELS ? g.id + '~' : g.id]; return 10 ** (ids.reduce((sum, id) => sum + (LEVELS[id] ?? 0), 0) / ids.length / 20); };

const made = new WeakMap();
/** The arrangement for a groove, with one track for each of its parts, in the same order. */
export function arrange(groove) {
  if (made.has(groove)) return made.get(groove);
  if (groove.arranged) { const hand = { ...groove.arranged, level: levelOf(groove) }; made.set(groove, hand); return hand; }
  const { bpm, per, parts } = groove, total = lengthOf(groove), kit = kitOf(groove), roles = parts.map(role), driven = kit === 'trap' || kit === 'house', once = total * 60 / bpm / per;
  let side = 0; const tracks = parts.map((p, i) => ({ id: String(i), label: p.label, ...(isPitched(p.voice) ? noteTrack(p, per, total, parts.length > 4, driven) : drumTrack(p, kit, per, total)), pan: /kick|snare|bass/.test(roles[i]) || parts.length === 1 ? 0 : roles[i] === 'hats' ? .14 : [-.24, .26, -.4, .42][side++ % 4] }));
  const all = parts.map((_, i) => i), is = (...r) => all.filter(i => r.includes(roles[i])), drums = is('kick', 'snare', 'hats', 'perc'), tunes = is('chords', 'tune', 'bass'), upper = is('chords', 'tune');
  // Around eight seconds, in whole rounds, so a quick loop and a slow one both take their time.
  const eight = Math.max(1, Math.round(8 / once)), four = Math.max(1, Math.round(4 / once)), full = eight > 1 ? eight + eight % 2 : 1;
  const play = (ids, clip = 'A', fill = false) => Object.fromEntries(ids.map(i => { const c = tracks[i].clips; return [String(i), (c[clip] ? clip : 'A') + (fill && c.fill ? '+fill' : '')]; }));
  const crash = is('kick').length > 0 && is('snare').length > 0 && kit !== 'none' && kit !== 'dusty', without = (ids, gone) => { const left = ids.filter(i => !gone.includes(i)); return left.length ? left : ids; };
  let song;
  if (parts.length === 1) song = [{ bars: full, play: play(all) }, { bars: full, play: play(all, 'B', true) }];
  else if (drums.length && upper.length) {
    const tune = is('tune'), late = tune.length > 1 || (tune.length && is('chords').length) ? [tune.at(-1)] : [], quiet = is('kick', 'snare', 'bass');
    song = [{ bars: four, play: play(without(all, is('kick', 'snare', 'perc'))), ...(driven && { open: [1400, 9000] }) }, { bars: full, play: play(without(all, late), 'A', true), crash }, { bars: full, play: play(all, 'B', true), crash },
      { bars: four, play: play(without(all, quiet)), ...(driven && { open: [1400, 9000] }) }, { bars: full, play: play(all, 'B', true), crash }];
  } else if (drums.length === parts.length) { const half = all.slice(0, Math.ceil(parts.length / 2)); song = [{ bars: four, play: play(half) }, { bars: full, play: play(all, 'A', true) }, { bars: full, play: play(all, 'B', true) }, { bars: four, play: play(without(all, half.slice(0, 1))) }]; }
  else { const rest = tunes.length > 1 ? [upper.at(-1) ?? tunes.at(-1)] : []; song = [{ bars: four, play: play(without(all, rest)) }, { bars: full, play: play(all, 'A', true) }, { bars: full, play: play(all, 'B', true) }, { bars: four, play: play(without(all, is('bass', 'kick'))) }]; }
  // An opening with hardly anything in it sounds like a broken button, so those go straight to the full beat. A break that thin keeps its bass.
  const onsets = (s, steps) => { let n = 0; for (const [i, p] of parts.entries()) if (s.play[i] && roles[i] !== 'hats') for (let k = 0; k < Math.min(steps, total); k++) n += hits(p, k) && hits(p, k) !== '-' ? 1 : 0; return n; }, two = Math.round(2 * bpm / 60 * per);
  let loop = 1; if (song.length > 3) { const thin = s => onsets(s, two) < 4 || !onsets(s, per); if (drums.length && upper.length && thin(song[3])) song[3] = { ...song[3], play: play(without(all, is('kick', 'snare'))), open: undefined }; if (thin(song[0])) { song.shift(); loop = 0; } }
  const beat = { id: groove.id, name: groove.name, bpm, per, bar: total, swing: groove.swing ? .3 : 0, tracks, song, loop, level: levelOf(groove) }; made.set(groove, beat); return beat;
}

/* ---------- beats arranged by hand, as the site draws them ---------- */
const LOOKS = { kick: 'kick', snare: 'snare', hats: 'hat', ride: 'ride', perc: 'rim', shaker: 'shaker', congas: 'skin', crackle: 'noise', 808: '808', keys: 'epiano', vibes: 'metal', piano: 'piano', bells: 'bells', guitar: 'guitar', sax: 'sax' };
const drawn = new Map();
/** The groove to show and play for a style: its own, or the hand-arranged version when there is one. `source` is the plain groove, which mutations and splices start from. */
export function shown(groove) {
  const beat = BEATS.get(groove.id); if (!beat || GROOVES.get(groove.id) !== groove) return groove;
  if (drawn.has(groove)) return drawn.get(groove);
  const total = beat.bar * 2, parts = beat.tracks.map(t => {
    const clip = t.clips.A, voice = LOOKS[t.id] ?? (t.pack === 'synthbass' ? 'bass' : t.pack), out = Array(total).fill('.');
    if (typeof clip !== 'string') { Object.values(clip).forEach((text, k) => { const bars = text.split('|'); for (let i = 0; i < total; i++) { const c = bars[Math.floor(i / beat.bar) % bars.length][i % beat.bar]; if (c !== '.' && out[i] === '.') out[i] = /[rtq]/.test(c) ? c : +c < 6 ? '-' : k && t.id === 'hats' ? 'o' : 'x'; } }); return { label: t.label, voice, shift: 0, steps: out.join('') }; }
    const bars = notesOf(clip), used = [0, 1].flatMap(b => bars[b % bars.length].map(([at, p, n]) => [b * beat.bar + Math.floor(at), Math.min(...p), Math.max(1, Math.floor(n))])), low = lowest(voice), shift = Math.floor((Math.min(...used.map(u => u[1])) - low) / 12) * 12;
    for (const [at, p, n] of used) { out[at] = Math.min(35, p - low - shift).toString(36); for (let k = 1; k < n && at + k < total; k++) out[at + k] = '_'; }
    return { label: t.label, voice, shift, steps: out.join('') };
  });
  const g = { ...groove, bpm: beat.bpm, per: beat.per, swing: beat.swing > 0, parts: paint(parts), arranged: beat, source: groove }; drawn.set(groove, g); return g;
}
