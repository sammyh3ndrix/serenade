// How voices are usually treated in each style and by some artists: which effects in voice.js go with them. Written by hand. It is about the sound of the production, never a copy of anyone's voice.
const read = text => new Map(text.trim().split('\n').flatMap(line => { const [names, fx] = line.split(': '); return names.split(', ').map(n => [n.trim(), fx.split(' ')]); }));

/** Beat styles by their id in grooves.js. */
export const STYLE_FX = read(`
trap, sad-rap-drain-gang, emo-rap, afrobeats, contemporary-rnb: tune reverb
cloud-rap: tune echo reverb
rage, sigilkore, krushclub: tune drive echo
plugg, pluggnb: tune harmony reverb
digicore, hyperpop, dariacore: tune drive harmony
jerk, bay-area-rap, hyphy, based-music: tune wide
drill, grime: echo wide
reggaeton, dancehall, baile-funk: tune echo
phonk, memphis-rap: deep radio
chopped-and-screwed: deep echo
hip-hop, boom-bap, west-coast-hip-hop, southern-hip-hop, crunk, jazz-rap: wide
g-funk: harmony wide
lo-fi-hip-hop, trip-hop: radio reverb
dub-and-toasting, reggae, ska: echo reverb
rnb, k-pop, dance-pop: harmony reverb wide
gospel, doo-wop, choral, soul: harmony reverb
shoegaze, dream-pop, ambient, chillwave, vaporwave: reverb wide echo
punk, hardcore-punk, garage-rock, grunge, noise-rock: drive
metal, thrash, extreme-metal, breakdown, industrial, noise-music: drive wide
blues, ragtime, big-band, dixieland: radio
house, techno, trance, uk-garage, dubstep, jungle, dnb, amapiano: echo reverb
synth-pop, future-bass, electro: wide reverb
`);
/** Artists by name, where their voice is known for something their style alone wouldn't tell you. */
export const ARTIST_FX = read(`
A$AP Rocky: deep echo reverb
Travis Scott: tune echo reverb wide
T-Pain: tune harmony
Future, Young Thug, Lil Uzi Vert, Lil Durk: tune reverb
Playboi Carti: tune echo wide
Yeat, Ken Carson, Destroy Lonely: tune drive echo
Chief Keef: tune wide
Juice Wrld, XXXTentacion: tune reverb harmony
Kanye West: tune drive harmony
Lil Wayne: tune drive
Bon Iver: tune harmony wide
Daft Punk: tune radio
Kraftwerk: radio echo
Tame Impala: echo reverb wide
The Weeknd, Frank Ocean: harmony reverb echo
The Strokes: radio drive
Enya: harmony reverb wide
DJ Screw: deep echo
Three 6 Mafia: deep radio
Lee "Scratch" Perry, King Tubby: echo reverb radio
Queen, The Beach Boys, Boyz II Men: harmony wide
Bladee, Yung Lean: tune echo reverb
100 gecs: tune drive harmony
`);
/** Beat styles for artists whose listed genres are too broad to go by, such as only "hip-hop". These come before their genres. */
export const ARTIST_BEATS = read(`
A$AP Rocky: cloud-rap trap
Travis Scott: trap cloud-rap
T-Pain: contemporary-rnb southern-hip-hop
Young Thug, Lil Uzi Vert: trap
Kanye West: hip-hop soul
Bon Iver: folk ambient
Kraftwerk: electro synth-pop
`);

/** The voice effects to start with: the artist's own habit if it is known, or their style's. Gives { fx, from: 'artist' | 'style' | null }. */
export function effectsFor(artist, styles) { if (ARTIST_FX.has(artist)) return { fx: ARTIST_FX.get(artist), from: 'artist' }; const id = styles.find(s => STYLE_FX.has(s)); return id ? { fx: STYLE_FX.get(id), from: 'style' } : { fx: ['reverb'], from: null }; }

const KEYS = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
/** How far to move a beat so its notes sit in a key, at most half an octave. used: its notes, 0 (C) to 11. */
export function moveTo(used, { root, mode }) {
  const fits = new Set(KEYS[mode].map(n => (n + root) % 12)); let best = [-1, 0]; if (!used.length || used.length > 11) return 0;
  for (const by of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) { const n = used.filter(u => fits.has((u + by + 12) % 12)).length; if (n > best[0]) best = [n, by]; } return best[1];
}
