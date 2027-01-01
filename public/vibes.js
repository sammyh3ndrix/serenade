// Finds genres from a feeling, a place or a moment: "rainy late night drive". No DOM in here, and nothing leaves the page.
import { SOUND } from './sound.js';

// Words people use, and the genres they usually mean. Earlier ones fit best.
const BOOK = `
rain rainy raining drizzle storm: lo-fi-hip-hop trip-hop dream-pop slowcore ambient sad-rap-drain-gang
night nighttime midnight 2am 3am late nocturnal: trip-hop deep-house phonk cloud-rap dark-ambient alternative-rnb synthwave
drive driving road roadtrip highway car cruising: synthwave phonk g-funk heartland-rock krautrock outrun southern-rock
sad crying cry tears heartbroken heartbreak breakup lonely alone depressed depressing melancholy: emo slowcore sad-rap-drain-gang fado emo-rap blues bolero sadcore torch-song
happy joy joyful cheerful sunny feelgood upbeat good: funk ska afrobeats highlife disco bubblegum-music merengue calypso
angry anger rage mad furious hate violent: thrash-metal hardcore-punk rage deathcore grindcore horrorcore nu-metal
gym workout lifting training pump run running hype pumped energy energetic: hardstyle phonk drum-and-bass trap-metal crunk big-room-house rage
study studying focus work working reading homework concentrate coding: lo-fi-hip-hop ambient downtempo minimalist-music jazz-rap baroque-music
sleep sleepy asleep bedtime nap calm calming relax relaxing relaxed peaceful quiet soothing gentle: ambient new-age-music lullaby drone-music dream-pop bossa-nova
chill chilled laidback mellow smooth easy cozy cosy warm: lo-fi-hip-hop bossa-nova neo-soul chillwave smooth-jazz downtempo lovers-rock
party partying club dance dancing dancefloor rave turn-up lit: house dance-pop reggaeton techno jersey-club dancehall amapiano electro-house
beach ocean sea summer island tropical vacation holiday surf palm: reggae surf-music tropical-house bossa-nova calypso dancehall soca-music hawaiian-pop
sunset golden sunrise dusk dawn: chillwave balearic-beat amapiano bossa-nova deep-house soul
winter snow snowy cold ice icy frozen christmas: black-metal cloud-rap ambient neoclassical-dark-wave atmospheric-black-metal nordic-folk-music
autumn fall leaves: indie-folk folk-music slowcore chamber-pop americana
love romantic romance date candlelight wedding: bolero contemporary-rnb soul bachata kizomba quiet-storm lovers-rock
sexy sensual seductive intimate bedroom: contemporary-rnb neo-soul kizomba quiet-storm trip-hop bedroom-pop
space cosmic galaxy stars spaceship alien futuristic future sci-fi: space-ambient space-rock psychedelic-trance synthwave cloud-rap space-disco idm
cyberpunk neon robot robotic machine city dystopian hacker: synthwave industrial-music electro electronic-body-music techno darksynth cyberpunk-music
dreamy dream floating hazy ethereal soft airy heavenly: dream-pop shoegaze cloud-rap ambient-pop ethereal-wave chillwave
trippy psychedelic high stoned acid drugs weed hallucinate: psychedelic-rock acid-house dub-techno stoner-rock psychedelic-trance neo-psychedelia cloud-rap
dark evil villain sinister creepy scary horror haunted halloween spooky: dark-ambient witch-house horrorcore black-metal memphis-rap dungeon-synth gothic-rock
epic battle war heroic boss warrior victory: power-metal symphonic-metal orchestral-pop viking-metal epic-doom-metal film-score
medieval castle knight fantasy dungeon tavern elf dragon: medieval-music dungeon-synth celtic-music folk-metal power-metal renaissance-music
church holy worship pray god spiritual sacred gospel choir: gospel gregorian-chant spirituals-and-work-songs christian-music choral-music qawwali
old vintage retro nostalgic nostalgia classic throwback grandparents: swing doo-wop rockabilly big-band-music ragtime vaporwave
80s eighties: synth-pop new-wave synthwave italo-disco glam-metal heavy-metal-music
90s nineties: boom-bap grunge eurodance britpop new-jack-swing jungle
70s seventies: disco funk progressive-rock glam-rock philadelphia-soul
60s sixties: motown british-invasion psychedelic-rock surf-music garage-rock
50s fifties: rock-and-roll doo-wop rockabilly cool-jazz
20s twenties speakeasy gatsby: dixieland-jazz swing ragtime jazz vaudeville
cafe coffee brunch dinner restaurant fancy classy elegant wine: bossa-nova cool-jazz smooth-jazz chanson gypsy-jazz lounge-music
cowboy western country farm ranch desert whiskey: country outlaw-country bluegrass-music western-music americana red-dirt
forest nature woods mountain mountains camping campfire river: indie-folk folk-music celtic-music nordic-folk-music bluegrass-music americana
skate skating skater skateboard: skate-punk pop-punk boom-bap hardcore-punk
game gaming videogame arcade pixel nintendo 8bit: chiptune hyperpop synthwave bitpop
anime japan japanese tokyo kawaii: j-pop city-pop vocaloid-music kawaii-future-bass shibuya-kei
bounce bouncy bass booty twerk: jersey-club bounce-music miami-bass funk-carioca dubstep crunk
weird strange experimental odd chaotic glitchy crazy insane: noise-music idm free-jazz avant-garde-music hyperpop breakcore glitch
fast quick speed hectic: breakcore speedcore drum-and-bass hardcore-punk happy-hardcore footwork
slow heavy crushing sludge doom: doom-metal sludge-metal chopped-and-screwed drone-metal slowcore
loud noisy distorted wall: noise-rock shoegaze noise-music grindcore metalcore
street hood gritty grimy hustle money flex: trap boom-bap drill gangsta-rap grime hardcore-hip-hop
smoke smoking blunt: cloud-rap g-funk dub-techno trip-hop jazz-rap
protest rebel revolution political: punk conscious-hip-hop reggae nueva-cancion protest-song folk-music
meditate meditation yoga zen mindful temple: ambient new-age-music drone-music hindustani-classical-music gamelan
piano: ragtime impressionist-classical boogie-woogie classical-music amapiano
guitar: blues-rock flamenco indie-rock surf-music classical-guitar-music
sing singalong karaoke shout anthem stadium: pop-music arena-rock power-pop pop-punk britpop
kids children baby: children-s-music lullaby
africa african safari: afrobeats highlife amapiano soukous mbalax
latin spanish mexico mexican fiesta: salsa reggaeton cumbia mariachi bachata merengue
india indian bollywood: bollywood-film-music bhangra hindustani-classical-music carnatic-music
cute sweet innocent pink sparkly: bubblegum-music j-pop indie-pop twee-pop hyperpop
sunday morning wake breakfast: soul neo-soul bossa-nova folk-music gospel
crime mafia detective noir spy heist: cool-jazz trip-hop dark-jazz film-score boom-bap
pirate sailor ship: sea-shanty celtic-punk folk-metal
circus carnival clown: balkan-brass dark-cabaret samba polka
`.trim().split('\n').map(l => { const [words, slugs] = l.split(': '); return [words.split(' '), slugs.split(' ')]; });
const PULSE = { slow: [0, 85], fast: [150, 999], quick: [140, 999], sleepy: [0, 80], energetic: [125, 999], running: [150, 190] };
const EMPTY = new Set('a an and the of for to in on at with my me i im is it its that this some something like music song songs vibe vibes feel feels feeling feelings sounds sound type kind mood when while want need play really very so but or not just'.split(' '));
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const root = w => w.length > 4 ? w.replace(/(ing|ed|ly|s|y)$/, '') : w;

const lookup = new Map(); for (const [words, slugs] of BOOK) for (const w of words) lookup.set(root(fold(w).replaceAll(' ', '')), slugs);
/** Every slug the word book uses, so a test can check they all exist. */
export const vibeSlugs = () => [...new Set(BOOK.flatMap(b => b[1]))];

/** Genres for a feeling, best first, as ids. Words in the book count most, then genres whose own description uses the word. */
export function byVibe(graph, text, most = 8) {
  const words = fold(text).split(' ').filter(w => w.length > 1 && !EMPTY.has(w)); if (!words.length) return [];
  const score = new Map(), add = (id, n, w) => { if (id === undefined) return; const s = score.get(id) ?? { n: 0, words: new Set() }; s.n += n; s.words.add(w); score.set(id, s); };
  for (const w of words) {
    const r = root(w), slugs = lookup.get(r); slugs?.filter(s => graph.bySlug.has(s)).forEach((s, k) => add(graph.bySlug.get(s), 3 - k * .22, r));
    if (r.length < 4) continue; const said = new RegExp(`\\b${r.replace(/[^\p{L}\p{N}]/gu, '')}`, 'iu');
    for (const n of graph.nodes) if (!n.made) { const own = SOUND[n.slug]?.sign ?? ''; if (own && said.test(own)) add(n.i, 1.1, r); else if (n.desc && said.test(n.desc)) add(n.i, .5, r); }
    const tempo = PULSE[w]; if (tempo) for (const [id, s] of score) { const beat = SOUND[graph.nodes[id].slug]?.beat?.[0]; if (beat && beat >= tempo[0] && beat <= tempo[1]) s.n += .6; }
  }
  // A genre that answers two of the words beats one that answers the first of them twice.
  return [...score].map(([id, s]) => [s.n * (1 + .8 * (s.words.size - 1)) + Math.min(.4, (graph.nodes[id].links ?? 0) / 200), id]).sort((a, b) => b[0] - a[0]).slice(0, most).map(x => x[1]);
}
