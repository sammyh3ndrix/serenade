// Hand-written sound breakdowns and pioneers, keyed by genre slug.
// add(slug, tempo, signature, drums, bass, melody, vocals, pioneers, beat?)
//   pioneers: [name, sound profile, where to start]
//   beat: [bpm, kick, snare or clap, hi-hat, swing?] - one typical bar in 16 steps
export const SOUND = {};
const add = (slug, tempo, sign, drums, bass, melody, vocals, who, beat) => { SOUND[slug] = { tempo, sign, parts: { Drums: drums, Bass: bass, Melody: melody, Vocals: vocals }, who, beat }; };
const FOUR = 'x...x...x...x...', BACK = '....x.......x...', EIGHTHS = 'x.x.x.x.x.x.x.x.', OFF = '..x...x...x...x.', ALL = 'xxxxxxxxxxxxxxxx', HALF = '........x.......';

add('folk-ballads', 'Free, follows the singer', 'A story told in repeating verses over one simple tune.', 'None.', 'None, or a drone.', 'Old modal tunes, often unaccompanied or with fiddle, banjo or guitar.', 'Plain and unshowy, so the story carries it.', [
  ['Francis James Child', 'A collector, not a performer. His 305 ballads became the reference set.', ''],
  ['Jean Ritchie', 'Clear, high Appalachian singing, alone or over a gentle dulcimer.', 'Barbara Allen']]);
add('spirituals-and-work-songs', 'Free, or set by the work', 'A leader calls and the group answers.', 'Hands, feet or tools.', 'Low voices.', 'Pentatonic tunes with bent, in-between notes.', 'Group harmony built on call and response.', [
  ['Fisk Jubilee Singers', 'Polished choral arrangements that took spirituals around the world.', 'Swing Low, Sweet Chariot'],
  ['Harry T. Burleigh', 'Set spirituals for solo voice and piano, with rich concert harmony.', 'Deep River']]);
add('blues', '60-120 BPM', 'Twelve bars, three chords and bent blue notes.', 'Light shuffle, or just a stomping foot.', 'Walking lines or a thumbed guitar pulse.', 'Guitar, piano and harmonica answering the voice.', 'Raw and conversational, with the first line often repeated.', [
  ['Ma Rainey', 'A deep, commanding voice over early jazz bands.', 'See See Rider Blues'],
  ['Charley Patton', 'Gravel voice and percussive guitar, the root of the Delta style.', 'Pony Blues'],
  ['Robert Johnson', 'One guitar doing the work of two, under a haunted high voice.', 'Cross Road Blues']]);
add('impressionist-classical', 'Slow and flexible', 'Chords chosen for color instead of direction.', 'Rare, soft percussion.', 'Long held notes that blur into the harmony.', 'Whole-tone and modal scales on piano, harp, flute and strings.', 'Mostly instrumental.', [
  ['Claude Debussy', 'Floating chords and shimmering texture with no hurry to resolve.', 'Clair de lune'],
  ['Maurice Ravel', 'Crystal-clear detail and brilliant orchestral color.', "Jeux d'eau"],
  ['Erik Satie', 'Sparse, still and strange. A direct ancestor of ambient.', 'Gymnopédie No. 1']]);
add('ragtime', 'Moderate march time', 'A steady left hand against a syncopated right hand.', 'None; the piano keeps time.', 'Left-hand "oom-pah" between bass notes and chords.', 'Ragged, off-beat piano tunes in several sections.', 'Mostly instrumental.', [
  ['Scott Joplin', 'Elegant, carefully composed rags with memorable tunes.', 'Maple Leaf Rag'],
  ['James Scott', 'Brighter and busier, with showy right-hand runs.', 'Frog Legs Rag'],
  ['Joseph Lamb', 'Lyrical rags with long phrases and dense chords.', 'American Beauty Rag']]);
add('jazz', '60-300 BPM', 'Swing plus improvisation: the tune is a starting point.', 'Swung ride cymbal, with snare and kick commenting.', 'Walking upright bass.', 'Extended chords, with horns and piano trading solos.', 'Loose phrasing and scat; often instrumental.', [
  ['Jelly Roll Morton', 'Ragtime loosened into swing, tightly arranged for band.', 'Black Bottom Stomp'],
  ['Louis Armstrong', 'Made the improvised solo the main event, on trumpet and voice.', 'West End Blues'],
  ['Duke Ellington', 'Wrote for the personalities in his band, using the orchestra as a palette.', 'Take the "A" Train']]);
add('country', '70-130 BPM', 'Plainspoken stories over a train-like strum.', 'Little at first; later brushes and a "train beat".', 'Two notes a bar, root and fifth.', 'Fiddle, steel guitar, banjo and simple major chords.', 'Nasal twang, close harmony and yodels.', [
  ['The Carter Family', 'Maybelle played melody on the bass strings while strumming, a style guitarists still copy.', 'Wildwood Flower'],
  ['Jimmie Rodgers', 'Blues phrasing with a trademark yodel.', 'Blue Yodel No. 1 (T for Texas)'],
  ['Hank Williams', 'Blunt, aching songs in very few words.', "I'm So Lonesome I Could Cry"]]);
add('gospel', '60-140 BPM', 'A lead voice pushing a choir higher and higher.', 'Claps and tambourine on beats 2 and 4.', 'Organ pedals or a moving electric bass.', 'Piano and Hammond organ with rich passing chords.', 'Huge, ornamented leads over choir responses.', [
  ['Thomas A. Dorsey', 'A former blues pianist who put blues feeling into church songs.', 'Take My Hand, Precious Lord'],
  ['Sister Rosetta Tharpe', 'Gospel shouted over driving electric guitar, years before rock and roll.', 'Strange Things Happening Every Day'],
  ['Mahalia Jackson', 'A vast contralto that slowed hymns down to wring out every note.', 'Move On Up a Little Higher']]);
add('mento', '90-130 BPM', 'Acoustic, homemade and witty, with a strummed offbeat.', 'Hand drums and shakers.', 'Rhumba box, a large thumb piano you sit on.', 'Banjo, guitar and bamboo flute or fiddle.', 'Topical, cheeky storytelling.', [
  ['Lord Flea', 'Bright, showy mento, sold abroad as calypso.', 'Naughty Little Flea'],
  ['Count Lasher', 'Sly lyrics and relaxed phrasing over a small combo.', 'Calypso Cha Cha Cha']]);
add('rnb', '100-160 BPM', 'Blues with a hard backbeat, made for dancing.', 'Shuffle with a loud snare on 2 and 4.', 'Walking or boogie-woogie lines.', 'Honking sax, boogie piano and electric guitar.', 'Shouted, playful and full of double meanings.', [
  ['Louis Jordan', 'Small-band "jump blues", witty and tight.', 'Caldonia'],
  ['Ruth Brown', 'Bright, squealing phrasing that helped build Atlantic Records.', '(Mama) He Treats Your Daughter Mean'],
  ['Wynonie Harris', 'A full-throated shouter on the edge of rock and roll.', "Good Rockin' Tonight"]], [130, 'x.......x.......', BACK, 'x..xx..xx..xx..x', true]);
add('musique-concrete', 'No fixed pulse', 'Recordings of real sounds, cut up and rearranged.', 'Any object can be percussion.', 'Slowed-down recordings.', 'Tape loops, reversals and speed changes instead of notes.', 'Voices treated as raw sound.', [
  ['Pierre Schaeffer', 'Invented the method, building pieces from trains and turntables.', 'Étude aux chemins de fer'],
  ['Pierre Henry', 'More theatrical; made whole works from a door and a sigh.', 'Variations pour une porte et un soupir'],
  ['Halim El-Dabh', 'Manipulated a recorded Egyptian ceremony in 1944, before Schaeffer.', 'The Expression of Zaar']]);
add('rock-and-roll', '120-180 BPM', 'R&B with the guitar turned up and the backbeat in front.', 'Snare cracking on 2 and 4.', 'Upright bass, walking or slapped.', 'Twelve-bar chords, guitar riffs and pounding piano.', 'Shouts, hiccups and teenage subjects.', [
  ['Chuck Berry', 'Two-string guitar riffs and sharp storytelling, the blueprint for rock guitar.', 'Johnny B. Goode'],
  ['Little Richard', 'Hammered piano and a gospel scream.', 'Tutti Frutti'],
  ['Fats Domino', 'Rolling New Orleans piano and a warm, easy voice.', "Ain't That a Shame"]], [160, 'x.......x.......', BACK, EIGHTHS]);
add('soul', '60-130 BPM', 'Church singing aimed at a person instead of God.', 'Firm backbeat, often with tambourine.', 'Melodic electric bass that carries the song.', 'Horn stabs, organ, and gospel chord changes.', 'Pleading, soaring and improvised around the tune.', [
  ['Ray Charles', 'Fused gospel and R&B outright, often reworking church songs.', 'I Got a Woman'],
  ['Sam Cooke', 'Silky and effortless, a gospel star gone pop.', 'You Send Me'],
  ['Aretha Franklin', 'Gospel power and piano with total command.', 'Respect']], [105, 'x..x....x.x.....', BACK, EIGHTHS]);
add('ska', '110-140 BPM', 'Guitar and piano chopping on every offbeat.', 'Kick and snare together on 2 and 4.', 'Fast walking lines.', 'Jazzy horn tunes over short offbeat chords.', 'Light and lively, or left to the horns.', [
  ['The Skatalites', "Jazz-trained players who were the scene's house band.", 'Guns of Navarone'],
  ['Prince Buster', 'Tough, streetwise and a hero to later British ska.', 'Al Capone']], [125, BACK, BACK, OFF]);
add('dub-and-toasting', '60-90 BPM', 'The mixing desk becomes the instrument.', 'One-drop beat dissolving into echo.', 'Huge, round and up front.', 'Fragments of guitar and organ dropped in and out.', 'Snatches of the original song, or a DJ talking over it.', [
  ['King Tubby', 'An electronics engineer who stripped songs to drum, bass and echo.', 'King Tubby Meets Rockers Uptown'],
  ['Lee "Scratch" Perry', 'Dense, surreal layers of tape, noise and effects.', 'Blackboard Jungle Dub'],
  ['U-Roy', 'Turned toasting over instrumentals into hit records, a root of rapping.', 'Wake the Town']], [72, HALF, HALF, EIGHTHS]);
add('minimalism', 'Steady pulse', 'Small patterns repeated until tiny changes feel huge.', 'Mallets and hand drums, if any.', 'Drones or repeating low figures.', 'Short interlocking cells on piano, marimba, organ and strings.', 'Wordless, used as another instrument.', [
  ['La Monte Young', 'Extremely long, sustained tones.', 'The Well-Tuned Piano'],
  ['Terry Riley', 'Loose, joyful patterns that players move through at their own pace.', 'In C'],
  ['Steve Reich', 'Identical patterns slipping out of phase, with a driving pulse.', 'Music for 18 Musicians']]);
add('garage-rock', '120-170 BPM', 'Three chords, a fuzz pedal and no polish.', 'Simple, hard-hit backbeat.', 'Root notes following the guitar.', 'Fuzz guitar riffs and cheap combo organ.', 'Snarled or yelled.', [
  ['The Sonics', 'Overdriven to the point of breaking, startling for 1965.', 'Psycho'],
  ['? and the Mysterians', 'Hypnotic organ and a sneering lead.', '96 Tears'],
  ['The Kingsmen', 'Made slurred, sloppy and thrilling a sound of its own.', 'Louie Louie']], [140, 'x.......x.x.....', BACK, EIGHTHS]);
add('psychedelic-rock', '70-140 BPM', 'The studio used to simulate an altered mind.', 'Loose, tom-heavy and drenched in effects.', 'Wandering, melodic lines.', 'Fuzz and wah guitar, sitar, organ drones and backwards tape.', 'Dreamy, echoed and surreal.', [
  ['13th Floor Elevators', 'Texan garage rock with an amplified jug.', "You're Gonna Miss Me"],
  ['Jimi Hendrix', 'Feedback, fuzz and wah turned into a new guitar language.', 'Purple Haze'],
  ['Pink Floyd (Syd Barrett era)', 'Space sounds, slide guitar and nursery-rhyme strangeness.', 'Astronomy Domine']]);
add('funk', '95-120 BPM', 'Everything lands hard on "the one".', 'Tight syncopated kick, ghost notes on the snare.', 'The lead instrument: slapped, popped and busy.', 'Scratchy rhythm guitar, clavinet and horn stabs on one or two chords.', 'Grunts, chants and call and response.', [
  ['James Brown', 'Made every player a drummer and stressed the first beat.', 'Cold Sweat'],
  ['Sly and the Family Stone', 'Added rock, pop and slap bass.', 'Thank You (Falettinme Be Mice Elf Agin)'],
  ['Parliament-Funkadelic', 'Synth bass, huge choruses and science fiction.', 'Flash Light']], [104, 'x.x.......x..x..', BACK, ALL]);
add('reggae', '60-90 BPM', 'The first beat left empty, with chords on the offbeat.', 'One drop: kick and snare together on beat 3.', 'Deep, melodic and dominant.', 'Offbeat guitar "skank" and bubbling organ.', 'Relaxed, with themes of faith, protest and love.', [
  ['Toots and the Maytals', 'Gospel-rough voice; their song gave the genre its name.', 'Do the Reggay'],
  ['Bob Marley and the Wailers', 'Spiritual and political songs with rock production.', 'Concrete Jungle'],
  ['Burning Spear', 'Hypnotic, chanted songs about Black history.', 'Marcus Garvey']], [74, HALF, HALF, EIGHTHS]);
add('krautrock', '100-160 BPM', 'A beat that rolls forward and refuses to change.', '"Motorik": steady, straight and unadorned.', 'One repeating figure.', 'Drones, early synths and tape edits rather than blues chords.', 'Sparse, chanted or absent.', [
  ['Can', 'Funky repetition edited down from long improvisations.', 'Vitamin C'],
  ['Neu!', 'The definitive motorik beat, like endless motorway.', 'Hallogallo'],
  ['Kraftwerk', 'Moved from experiment to pure electronic pop.', 'Autobahn']], [132, 'x.x...x.x.x...x.', BACK, EIGHTHS]);
add('disco', '110-130 BPM', 'Kick on every beat, open hi-hat between.', 'Four on the floor with hissing offbeat hats.', 'Bouncing octaves.', 'Strings, horns, electric piano and chicken-scratch guitar.', 'Soaring and joyful, often a diva lead.', [
  ['Earl Young', "The Philadelphia drummer credited with disco's kick and open hi-hat pattern.", 'The Love I Lost (Harold Melvin and the Blue Notes)'],
  ['Donna Summer and Giorgio Moroder', 'Swapped the band for a pulsing synthesizer.', 'I Feel Love'],
  ['Chic', 'Precise guitar and bass interplay with real elegance.', 'Good Times']], [120, FOUR, BACK, OFF]);
add('hip-hop', '85-115 BPM', 'Rhymes over a looped drum break.', 'Sampled funk breaks or drum machines, snare on 2 and 4.', 'Lifted from the sample or an 808.', 'Loops, scratches and short stabs.', 'Rapping: rhythm and wordplay before melody.', [
  ['DJ Kool Herc', 'Used two copies of a record to stretch out the drum break.', ''],
  ['Grandmaster Flash', 'Made cutting and mixing precise enough to be an instrument.', 'The Adventures of Grandmaster Flash on the Wheels of Steel'],
  ['Run-DMC', 'Stripped it to hard drum machine, rock guitar and shouted rhymes.', "Sucker M.C.'s"]], [98, 'x..x..x...x.....', BACK, EIGHTHS]);
add('punk', '150-200 BPM', 'Fast, short and gone before you can think.', 'Driving eighths with no fills to spare.', 'Picked root notes, straight eighths.', 'Barre chords on distorted guitar, few solos.', 'Barked, sneering and direct.', [
  ['Ramones', 'Pop tunes at double speed with nothing but downstrokes.', 'Blitzkrieg Bop'],
  ['Sex Pistols', 'Thick layered guitar behind pure contempt.', 'Anarchy in the U.K.'],
  ['The Clash', 'Political, and open to reggae and funk.', 'White Riot']], [176, 'x.x...x.x.x...x.', BACK, EIGHTHS]);
add('ambient', 'No beat, or very slow', 'Atmosphere first. It works whether or not you listen closely.', 'Usually none.', 'Low, slow drones.', 'Long synth pads, soft piano, loops and field recordings.', 'Rare and wordless.', [
  ['Brian Eno', 'Named the genre; overlapping loops of differing lengths that never quite repeat.', '1/1'],
  ['Harold Budd', 'Soft-pedal piano dissolving into reverb.', 'First Light'],
  ['Laraaji', 'Shimmering electric zither.', 'The Dance No. 1']]);
add('synth-pop', '100-135 BPM', 'Pop hooks played on machines.', 'Drum machine, crisp and rigid.', 'Sequenced synth bass.', 'Bright monophonic synth leads.', 'Cool, detached or dramatic.', [
  ['Yellow Magic Orchestra', 'Playful, highly detailed computer pop from Tokyo.', 'Rydeen'],
  ['Gary Numan', 'Icy synths over a live rock rhythm section.', 'Cars'],
  ['Depeche Mode', 'Began bright and simple, then grew dark and industrial.', "Just Can't Get Enough"]], [122, FOUR, BACK, EIGHTHS]);
add('post-punk', '110-160 BPM', 'The bass carries the tune while the guitar scrapes.', 'Tom-heavy, mechanical or danceable.', 'High, melodic and loud.', 'Thin, jagged guitar with space from dub.', 'Anxious, spoken or deep and distant.', [
  ['Joy Division', 'Peter Hook\'s high bass and cavernous production.', 'Disorder'],
  ['Public Image Ltd', 'Dub bass under shards of guitar.', 'Public Image'],
  ['Gang of Four', 'Dry, choppy funk with political lyrics.', 'Damaged Goods'],
  ['Siouxsie and the Banshees', 'Tribal drums and icy guitar that led to goth.', 'Hong Kong Garden']], [145, 'x...x.x.x...x.x.', BACK, EIGHTHS]);
add('hardcore-punk', '180-300 BPM', 'Punk at sprinting speed, with sudden slow breakdowns.', 'Very fast alternating kick and snare.', 'Distorted and locked to the guitar.', 'Blurred power chords, songs often under two minutes.', 'Shouted, with group chants.', [
  ['Bad Brains', 'Jazz-level skill at astonishing speed, with reggae breaks.', 'Pay to Cum'],
  ['Black Flag', "Greg Ginn's atonal guitar and raw frustration.", 'Rise Above'],
  ['Minor Threat', 'Lean and precise, and the origin of "straight edge".', 'Minor Threat']], [190, 'x...x...x...x...', '..x...x...x...x.', EIGHTHS]);
add('noise-rock', '80-170 BPM', 'Feedback treated as the melody.', 'Pounding and repetitive, sometimes a drum machine.', 'Thick, distorted and metallic.', 'Odd tunings, dissonance and screeching guitar.', 'Deadpan or shouted, low in the mix.', [
  ['Sonic Youth', 'Alternate tunings that turned dissonance into beauty.', 'Teen Age Riot'],
  ['Swans', 'Crushingly slow and heavy at the start.', 'Time Is Money (Bastard)'],
  ['Big Black', 'Drum machine and guitars like sheet metal.', 'Kerosene']]);
add('electro', '110-135 BPM', 'The Roland 808 playing robotic funk.', 'Syncopated 808 kick, sharp snare and cowbell.', 'Synth bass or tuned kick.', 'Cold synth lines with a Kraftwerk influence.', 'Vocoder and chanted raps.', [
  ['Afrika Bambaataa and the Soulsonic Force', 'Kraftwerk melodies over 808 funk, produced by Arthur Baker.', 'Planet Rock'],
  ['Cybotron', "Juan Atkins's futurist Detroit version, one step from techno.", 'Clear'],
  ['Egyptian Lover', 'The fast, flirtatious Los Angeles version.', 'Egypt, Egypt']], [127, 'x.....x...x..x..', BACK, EIGHTHS]);
add('west-coast-hip-hop', '85-110 BPM', 'Funk grooves, open space and street reporting.', 'Hard, clean drums with claps.', 'Rolling funk bass.', 'P-Funk samples and synths.', 'Clear, unhurried and blunt.', [
  ['Ice-T', 'Early gangsta narratives over bare drum machine.', "6 in the Mornin'"],
  ['N.W.A', "Dr. Dre's dense, noisy production behind furious verses.", 'Straight Outta Compton']], [98, 'x..x...x..x.....', BACK, EIGHTHS]);
add('dream-pop', '80-130 BPM', 'Everything blurs into one glowing texture.', 'Soft or machine-made, set far back.', 'Simple and warm, often holding the tune.', 'Chorus, delay and reverb on chiming guitars.', 'Breathy, layered and hard to make out.', [
  ['Cocteau Twins', "Liz Fraser's invented syllables over shimmering guitar.", 'Lorelei'],
  ['A.R. Kane', 'Dub space and feedback; widely credited with the term "dream pop".', 'Baby Milk Snatcher'],
  ['This Mortal Coil', "4AD's studio collective: slow, ghostly covers.", 'Song to the Siren']]);
add('southern-hip-hop', '65-100 BPM', 'Slow roll, heavy low end and regional accents.', '808 kicks and claps, often half-time.', 'Long, booming 808 notes.', 'Soul and gospel samples, organ and live guitar.', 'Drawled, melodic and proud of home.', [
  ['Geto Boys', 'Houston horror and paranoia told in detail.', 'Mind Playing Tricks on Me'],
  ['UGK', 'Pimp C\'s "country rap tunes" of organ and blues guitar.', 'Pocket Full of Stones'],
  ['OutKast', 'Live-sounding funk and restless imagination.', 'Elevators (Me & You)']], [80, 'x..x..x...x..x..', BACK, EIGHTHS]);
add('contemporary-rnb', '60-115 BPM', 'Gospel-trained voices over drum machines.', 'Crisp programmed beats, with hip-hop swing later on.', 'Synth or 808 bass.', 'Lush electric piano and synth chords.', 'Runs, stacked harmonies and ad-libs.', [
  ['Janet Jackson with Jam and Lewis', 'Hard, percussive machine funk under light vocals.', 'Control'],
  ['Teddy Riley (Guy)', 'New jack swing: hip-hop drums under soul singing.', 'Groove Me'],
  ['Whitney Houston', 'Set the standard for the big pop-soul ballad.', 'How Will I Know']], [102, 'x..x..x...x.....', BACK, 'x.xxx.xxx.xxx.xx', true]);
add('house', '118-130 BPM', 'Four on the floor, claps on 2 and 4, soul on top.', 'Steady 909 kick with open offbeat hats.', 'Looped synth or organ bass.', 'Piano stabs and warm minor chords.', 'Gospel-style phrases, often looped.', [
  ['Frankie Knuckles', 'Smooth and emotional; the Warehouse club gave house its name.', 'Your Love'],
  ['Marshall Jefferson', 'Put pounding piano at the center.', 'Move Your Body'],
  ['Larry Heard (Mr. Fingers)', 'Deep, jazzy and gentle, the start of deep house.', 'Can You Feel It']], [122, FOUR, BACK, OFF]);
add('bay-area-rap', '85-105 BPM', 'Thick synth bass and slang you have to learn.', 'Sparse, slapping drums.', 'Funky and dominant, known as "mobb music".', 'Dark synths and P-Funk touches.', 'Conversational game, inventive slang and odd flows.', [
  ['Too $hort', 'Slow, plain-spoken tales over 808s, sold from a car trunk.', 'Freaky Tales'],
  ['E-40', 'Elastic delivery and a slang dictionary of his own.', 'Sprinkle Me']], [94, 'x..x..x.x.......', BACK, EIGHTHS]);
add('emo', '90-180 BPM', 'Hardcore energy with the diary left open.', 'Dynamic, swinging from quiet to explosive.', 'Melodic and active.', 'Twinkling or crashing guitars, often in open tunings.', 'Cracking, pleading, from whisper to scream.', [
  ['Rites of Spring', 'Hardcore musicians singing about feelings, to the point of tears.', 'For Want Of'],
  ['Sunny Day Real Estate', 'Soaring melody and big dynamics.', 'Seven'],
  ['American Football', 'Clean, interlocking guitars and odd meters.', 'Never Meant']]);
add('techno', '120-150 BPM', 'A machine pulse aimed at the future.', 'Hard 909 kick on every beat, shifting hats.', 'Short sequenced pulse, often merged with the kick.', 'Chord stabs, strings and evolving synths.', 'Rare; short robotic phrases.', [
  ['Juan Atkins', 'Brought in Kraftwerk and science fiction, and named the style.', "No UFO's"],
  ['Derrick May', 'Frantic strings and piano with no bassline at all.', 'Strings of Life'],
  ['Kevin Saunderson', 'Heavier grooves and big vocal hits as Inner City.', 'Good Life']], [130, FOUR, '....x.......x...', '..x...x...x...xx']);
add('boom-bap', '80-100 BPM', 'The name is the beat: "boom" kick, "bap" snare.', 'Hard, dusty sampled drums with swing.', 'Filtered from jazz and soul records.', 'Chopped samples and scratched hooks.', 'Lyrics up front, dense with rhyme.', [
  ['Marley Marl', 'Pioneered sampling single drum hits to build new beats.', 'The Bridge'],
  ['DJ Premier', 'Tiny chopped loops and scratched choruses.', 'Mass Appeal'],
  ['Pete Rock', 'Warm horns and filtered basslines.', 'They Reminisce Over You (T.R.O.Y.)']], [90, 'x......x..x.....', BACK, EIGHTHS, true]);
add('memphis-rap', '65-85 BPM', 'Horror-film loops on worn-out tape.', '808 kicks, cowbells and rattling hats.', 'Distorted 808.', 'Eerie minor-key loops and chanted samples.', 'Fast triplets and repeated, hypnotic hooks.', [
  ['DJ Spanish Fly', 'Club mixtapes that set the local template.', ''],
  ['Three 6 Mafia', 'DJ Paul and Juicy J made it cinematic and menacing.', 'Tear da Club Up'],
  ['Tommy Wright III', 'Rapid-fire rapping and very raw tape sound.', 'Meet Yo Maker']], [76, 'x..x..x...x.x...', BACK, ALL]);
add('shoegaze', '80-140 BPM', 'A wall of guitar so thick the song hides inside.', 'Buried, simple and driving.', 'Steady anchor beneath the haze.', 'Layered distortion, tremolo-arm bends and reverb.', 'Soft and submerged, like another guitar.', [
  ['My Bloody Valentine', "Kevin Shields's bending, woozy guitar.", 'Only Shallow'],
  ['Slowdive', 'Slower, sadder and more spacious.', 'Alison'],
  ['Ride', 'Brighter, with sixties harmonies.', 'Vapour Trail']]);
add('jazz-rap', '85-100 BPM', 'Upright bass and horns under relaxed rhymes.', 'Boom bap drums, softened.', 'Sampled or live upright bass.', 'Rhodes, muted trumpet and vibraphone.', 'Easygoing, reflective and clever.', [
  ['A Tribe Called Quest', 'Warm low end and easy chemistry.', "Jazz (We've Got)"],
  ['Gang Starr', 'Harder drums, with jazz history as a subject.', 'Jazz Thing'],
  ['Digable Planets', 'Cool, beat-poet delivery.', 'Rebirth of Slick (Cool Like Dat)']], [93, 'x..x...x..x.....', BACK, EIGHTHS, true]);
add('ambient-house', '90-125 BPM', 'House heard from the chill-out room.', 'Soft four on the floor, or none for minutes.', 'Dubby and slow.', 'Floating pads, field recordings and spoken samples.', 'Samples from radio and film.', [
  ['The Orb', 'Long, funny, dub-soaked collages.', 'Little Fluffy Clouds'],
  ['The KLF', 'An imagined night drive built from samples.', 'Chill Out']], [106, FOUR, '................', OFF]);
add('chopped-and-screwed', '60-70 BPM', 'The whole record slowed down, then cut and repeated.', 'Dragging, with beats doubled by hand.', 'Lowered until it rumbles.', 'Existing songs, warped and phased.', 'Deep, slurred voices.', [
  ['DJ Screw', 'Invented it on two turntables, on hundreds of mixtapes.', 'June 27th'],
  ['Michael "5000" Watts', 'Took the style to a wider audience through Swishahouse.', '']], [64, 'x..x..x...x.....', BACK, EIGHTHS]);
add('trip-hop', '70-100 BPM', 'Slow hip-hop drums in a film noir.', 'Dusty, heavy breakbeats.', 'Deep and dub-influenced.', 'Strings, vinyl crackle, Rhodes and spy-film guitar.', 'Smoky singing or murmured rap.', [
  ['Massive Attack', 'Dub weight, soul vocals and patience.', 'Unfinished Sympathy'],
  ['Portishead', "Scratches and theremin-like synth behind Beth Gibbons's ache.", 'Sour Times'],
  ['Tricky', 'Claustrophobic and whispered.', 'Aftermath']], [84, 'x.....x...x.....', BACK, EIGHTHS, true]);
add('g-funk', '85-100 BPM', 'A high whining synth over slow, rolling funk.', 'Laid-back claps and crisp hats.', 'Thick Moog-style bass.', 'Portamento synth lead and P-Funk chords.', 'Lazy, melodic flows and sung hooks.', [
  ['Above the Law', "Cold 187um's early claim to the sound.", 'Black Superman'],
  ['Dr. Dre', 'Replayed samples with live musicians for a wide, clean sound.', "Nuthin' but a 'G' Thang"],
  ['Warren G', 'Softer and more melodic, with Nate Dogg.', 'Regulate']], [94, 'x..x...x..x.....', BACK, ALL]);
add('jungle', '155-175 BPM', 'Breakbeats sliced to pieces at double speed.', 'Chopped "Amen" breaks, rolling and frantic.', 'Half-speed dub sub-bass.', 'Dark pads, ragga samples and time-stretching.', 'Reggae MCs and soul snippets.', [
  ['4hero', 'Moved rave toward darker breakbeats.', "Mr Kirk's Nightmare"],
  ['Shy FX', 'Ragga vocals and huge bass.', 'Original Nuttah'],
  ['Goldie', 'Orchestral scale and emotional depth.', 'Inner City Life']], [165, 'x.x.......xx....', '....x..x.x..x..x', EIGHTHS]);
add('post-rock', '60-140 BPM', 'Rock instruments, no verse and chorus.', 'Patient, building or jazz-like.', 'Melodic and repeating.', 'Layered guitars growing from near silence to a flood.', 'Mostly none.', [
  ['Talk Talk', 'Near-silence, improvisation and careful editing.', 'New Grass'],
  ['Slint', 'Tense, spoken and full of sudden force.', 'Good Morning, Captain'],
  ['Tortoise', 'Dub, jazz and krautrock with vibraphone.', 'Djed']]);
add('idm', '80-170 BPM', 'Drum programming too intricate to dance to easily.', 'Glitching, shifting and unpredictable.', 'Melodic or absent.', 'Wistful detuned synths against complex rhythm.', 'Rare; cut up or childlike samples.', [
  ['Aphex Twin', 'Tender melodies next to manic drums.', 'Xtal'],
  ['Autechre', 'Increasingly abstract, machine-like systems.', 'Bike'],
  ['Boards of Canada', 'Warped, nostalgic synths like old school films.', 'Roygbiv']]);
add('crunk', '70-80 BPM', 'Built for shouting back at the DJ.', 'Heavy 808s and claps.', 'Booming and simple.', 'Three- or four-note synth riffs.', 'Chants and yells, not complex verses.', [
  ['Three 6 Mafia', 'The dark Memphis chants that came first.', 'Tear da Club Up'],
  ['Lil Jon and the East Side Boyz', 'Turned it into a national party sound.', 'Get Low']], [75, 'x..x..x...x..x..', BACK, ALL]);
add('uk-garage', '128-135 BPM', 'Skipping, shuffled drums with sped-up vocal chops.', 'Swung hats; in 2-step, kicks go missing.', 'Warm, bouncing sub-bass.', 'Organ stabs and R&B chords.', 'Pitched-up, sliced R&B and MCs.', [
  ['Todd Edwards', 'The New Jersey producer whose tiny vocal cut-ups shaped the UK style.', 'Saved My Life'],
  ['MJ Cole', 'Polished, musical and soulful.', 'Sincere'],
  ['Artful Dodger', 'Took 2-step into the pop charts.', 'Re-Rewind']], [131, 'x.........x.....', BACK, '..xx..x...xx..x.', true]);
add('trap', '130-170 BPM, felt in half-time', 'Rattling hi-hats that split into rolls and triplets.', 'Half-time snare or clap, stuttering hats.', 'Long, tuned 808 that slides.', 'Dark minor synths, bells and brass.', 'Triplet flows and ad-libs.', [
  ['T.I.', 'Named an album "Trap Muzik" in 2003 and defined the subject.', 'Rubber Band Man'],
  ['Gucci Mane', 'Playful, relentless mixtapes with producer Zaytoven.', 'Lemonade'],
  ['Lex Luger', 'Giant brass and thunderous 808s that set the 2010s sound.', "B.M.F. (for Rick Ross)"]], [140, 'x.....x...x.....', HALF, ALL]);
add('hyphy', '95-110 BPM', 'Goofy, high-energy and made for street parties.', 'Slapping claps and bouncing kicks.', 'Rubbery synth bass.', 'Bright, cartoonish synths.', 'Raspy, slang-filled and hyper.', [
  ['Keak da Sneak', 'A gravel growl; credited with coining "hyphy".', 'Super Hyphy'],
  ['Mac Dre', 'Humor, charisma and the dances to go with it.', 'Thizzle Dance'],
  ['E-40', 'Took the movement national.', 'Tell Me When to Go']], [102, 'x..x..x.x..x....', BACK, EIGHTHS]);
add('dubstep', '138-142 BPM, felt in half-time', 'Empty space, then sub-bass you feel in your chest.', 'Half-time snare on beat 3, with shuffled detail.', 'Wobbling, enormous sub.', 'Minor-key fragments, echo and silence.', 'Few; reggae samples or ghostly R&B.', [
  ['Digital Mystikz', 'Mala and Coki: meditative, dub-rooted and spacious.', 'Anti War Dub'],
  ['Skream', 'Gave the scene its first anthem.', 'Midnight Request Line'],
  ['Burial', 'Crackle, rain and heartbroken vocal scraps.', 'Archangel']], [140, 'x.........x.....', HALF, 'x..x..x.x..x..x.', true]);
add('lo-fi-hip-hop', '70-90 BPM', 'Imperfect on purpose: hiss, wobble and late drums.', 'Soft, swung and slightly off the grid.', 'Round and muted.', 'Jazz piano or guitar loops with tape warble.', 'Usually none, or film dialogue.', [
  ['J Dilla', 'Deliberately loose drum timing that changed how beats feel.', 'Time: The Donut of the Heart'],
  ['Nujabes', 'Clean, wistful jazz loops from Tokyo.', 'Feather'],
  ['Madlib', 'Grainy, humorous collages from obscure records.', 'Madvillain Accordion']], [80, 'x......x..x.....', BACK, EIGHTHS, true]);
add('based-music', 'Varies', 'Stream of consciousness, recorded without a filter.', 'Whatever beat is at hand.', 'Loose, often 808.', 'New age, ambient and odd loops.', 'Off-the-cuff, off-beat and relentlessly positive.', [
  ['Lil B', 'Thousands of freestyles, from sincere to absurd.', "I'm God"]]);
add('chillwave', '80-115 BPM', 'A half-remembered summer on a worn cassette.', 'Compressed, simple drum loops.', 'Warm synth bass.', 'Faded, wobbling synths and looped samples.', 'Mumbled under reverb.', [
  ['Washed Out', 'Slowed samples and sleepy vocals.', 'Feel It All Around'],
  ['Neon Indian', 'Brighter, detuned and playful.', 'Deadbeat Summer'],
  ['Toro y Moi', 'Funkier, with hip-hop sampling.', 'Blessa']], [98, 'x.....x.x.......', BACK, EIGHTHS]);
add('cloud-rap', '55-80 BPM, or double', 'Rap drums floating in ambient fog.', 'Trap-style hats and snare, softened.', 'Deep 808 under the haze.', 'Reverb-soaked synths and chopped ethereal vocals.', 'Drifting, casual and half-dreamed.', [
  ['Clams Casino', 'Producer who smeared sampled voices into huge, sad clouds.', "I'm God (for Lil B)"],
  ['Lil B', 'Loose, vulnerable freestyles that suited those beats.', "I'm God"],
  ['Main Attrakionz', 'Oakland duo who called their sound cloud rap.', 'Perfect Skies']], [140, 'x.....x....x....', HALF, EIGHTHS]);
add('vaporwave', '60-100 BPM', 'Corporate muzak slowed until it turns eerie.', 'Eighties drums dragged down in pitch.', 'Slowed along with everything else.', 'Smooth jazz, ads and soft rock, looped and warped.', 'Pitched-down pop vocals.', [
  ['Daniel Lopatin (Chuck Person)', 'Short, looping "eccojams" from eighties hits.', "Eccojams Vol. 1"],
  ['James Ferraro', 'Glossy ringtone-like sounds, no samples needed.', 'Far Side Virtual'],
  ['Vektroid (Macintosh Plus)', 'The best-known album, Floral Shoppe.', 'Floral Shoppe']]);
add('drill', '130-150 BPM, felt in half-time', 'Cold, tense and threatening.', 'Skipping hats and off-center snares.', 'Heavy 808; sliding in the UK and New York styles.', 'Ominous piano, bells and strings.', 'Flat, deadpan and blunt.', [
  ['Chief Keef', 'Simple, chanted hooks with total presence.', "I Don't Like"],
  ['Young Chop', "Producer of Keef's early hits: bells, brass and rolling snares.", ''],
  ['Pop Smoke', 'Deep growl over UK-made beats, defining Brooklyn drill.', 'Dior']], [142, 'x.....x....x....', '........x.....x.', 'x..x..x.x..x..x.']);
add('phonk', '65-90 BPM; drift phonk 120-160', 'Memphis tape vocals and distorted cowbell.', 'Vintage 808 patterns with tape grit.', 'Overdriven 808.', 'Chopped jazz and soul loops or cowbell riffs.', 'Old Memphis verses, sampled and slowed.', [
  ['SpaceGhostPurrp', 'Revived the nineties underground in lo-fi; popularized the word.', 'Mystikal Maze'],
  ['DJ Smokey', 'Shaped the SoundCloud era with Memphis samples.', '']], [76, 'x..x..x...x.x...', BACK, ALL]);
add('sad-rap-drain-gang', '120-160 BPM, felt in half-time', 'Icy synths and Auto-Tuned melancholy.', 'Clean trap drums.', 'Smooth 808.', 'Glassy, trance-like pads and bells.', 'Flat or heavily tuned, numb and tender.', [
  ['Yung Lean', 'Deadpan Swedish teenager with surreal internet lyrics.', 'Ginseng Strip 2002'],
  ['Bladee', 'High, angelic Auto-Tune at the heart of Drain Gang.', 'Be Nice 2 Me'],
  ['Yung Gud', 'Producer behind much of the early Sad Boys sound.', '']], [140, 'x.....x...x.....', HALF, ALL]);
add('plugg', '130-160 BPM, felt in half-time', 'Trap with the menace swapped for sparkle.', 'Sparse, bouncy and light on hats.', 'Round, melodic 808.', 'Bright bells, plucks and dreamy pads.', 'Relaxed and airy, with ad-libs.', [
  ['MexikoDro', 'Beatpluggz producer who set the template and its "plug!" tag.', ''],
  ['Playboi Carti', 'Minimal, ad-lib-led early songs brought it wider attention.', 'Broke Boi']], [146, 'x.....x..x......', HALF, EIGHTHS]);
add('emo-rap', '120-170 BPM, felt in half-time', 'Emo guitar loops over trap drums.', 'Trap hats and hard snares.', 'Distorted 808.', 'Clean, sad guitar samples.', 'Sung, slurred and confessional.', [
  ['Lil Peep', 'Sampled emo bands outright and sang like one.', 'Star Shopping'],
  ['XXXTentacion', 'Jumped between whispers, ballads and distortion.', 'Jocelyn Flores'],
  ['Juice WRLD', 'Freestyled huge pop melodies about heartbreak.', 'Lucid Dreams']], [140, 'x.....x...x.....', HALF, ALL]);
add('pluggnb', '130-160 BPM, felt in half-time', 'Plugg drums under nineties R&B chords.', 'Light, crisp and bouncy.', 'Sliding, melodic 808.', 'Jazzy seventh chords, bells and electric piano.', 'Sweet, Auto-Tuned and romantic.', [
  ['Summrs', 'Melodic, lovesick and prolific.', ''],
  ['Autumn!', 'Soft, high Auto-Tuned melodies.', ''],
  ['CashCache', 'Producer known for lush R&B chord work.', '']], [150, 'x.....x..x......', HALF, EIGHTHS]);
add('rage', '140-170 BPM, felt in half-time', 'Buzzing, overdriven synth leads built for mosh pits.', 'Punchy, simple trap drums.', 'Clipped, distorted 808.', 'Wide, trance-like synths on a loop.', 'Yelped, repetitive and full of ad-libs.', [
  ['Playboi Carti', '"Whole Lotta Red" set the punk attitude and squeaky delivery.', 'Stop Breathing'],
  ['F1lthy', 'Working on Death producer behind its harshest sounds.', ''],
  ['Trippie Redd', 'His Carti collaboration gave the style its name.', 'Miss the Rage'],
  ['Yeat', 'Warped voice and invented slang over bell-heavy beats.', 'Money So Big']], [154, 'x.....x...x.....', HALF, EIGHTHS]);

// The breakdown for a genre, or the closest ancestor that has one.

// Pioneers below were researched in December 2026, mainly from the Wikipedia article on each genre, plus:
//   digicore blog.soundtrap.com/?p=1950 | krushclub edmprod.com/krushclub | Jersey club and drill tidal.com/magazine/article/jersey-club-won/1-90611, musicorigins.org/?p=1475
// A starting song is only given where a source names it.
add('hyperpop', '120-185 BPM', 'Pop turned up until it warps.', 'A kick on every beat, with hard, shiny claps.', 'Bouncy, rubbery and often distorted.', 'Bright, plastic synths and huge chords.', 'Pitched up, Auto-Tuned and glossy.', [
  ['A. G. Cook', 'Founder of PC Music, the London label the sound grew out of.', ''],
  ['SOPHIE', 'Built pop from elastic, metallic sounds made from scratch.', 'Bipp'],
  ['100 gecs', 'Duo behind the louder, stranger second wave from 2019.', '']]);
add('digicore', '130-180 BPM, felt in half-time', 'Trap drums under too many bright synths, made by teenagers online.', 'Trap kicks and snares with quick, pattering hats.', 'Noisy, distorted 808.', 'Layered bright synths and glitches.', 'Heavily Auto-Tuned, high and emotional, between singing and rapping.', [
  ['quinn', 'One of the first in the scene to break through, raw and glitchy.', ''],
  ['glaive', 'Emo-leaning melodies that moved toward polished pop.', 'Cloak n Dagger'],
  ['ericdoa', 'Cleaner, hook-heavy digicore, often alongside glaive.', 'Fuck This Town'],
  ['midwxst', 'Rap-leaning voice from the same Discord and Minecraft circles.', '']]);
add('dariacore', '150-180 BPM', 'Pop hits chopped up and thrown at a club beat.', 'Jersey club kicks and frantic breaks.', 'Blown-out and distorted.', 'Sped-up samples, chopped into new tunes.', 'Borrowed from the songs it samples.', [
  ['Leroy', 'Alias of Jane Remover, whose 2021 album "Dariacore" created and named the style.', '']]);
add('jerk', 'Fast, often felt in half-time', 'Underground rap over skipping, off-center claps.', 'A staggered, bouncing snare and hardly any hi-hat, with a debt to Milwaukee lowend.', 'Deep 808.', 'Plugg-like bells and hazy synths.', 'Mumbled, casual and buried in the beat.', [
  ['xaviersobased', 'New York rapper and producer credited with starting the 2020s style.', 'Patchmade'],
  ['kashpaint', 'California producer of "Patchmade", who developed the sound further.', ''],
  ['Nettspend', 'Virginia rapper who took it to a wider audience.', 'Impact']]);
add('sigilkore', '130-170 BPM, felt in half-time', 'Occult-looking trap, smeared with effects after the fact.', 'Trap drums under heavy processing.', 'Bass-boosted 808.', 'Wide, reverb-soaked synths, often bitcrushed.', 'Whispered or layered, with sweeping stereo effects.', [
  ['Luci4', 'Pioneer of the style, whose songs carried it to TikTok.', 'BodyPartz'],
  ['Islurwhenitalk', 'Credited alongside Luci4 with the mixing style behind it.', '']]);
add('krushclub', '130-160 BPM', 'Sigilkore pushed onto a Jersey club beat.', 'Jersey club kick pattern, deliberately rough.', 'Distorted and overdriven.', 'Crushed, electronic hooks.', 'Processed, breathy and repetitive.', [
  ['Lumi Athena', 'Coined the name and made the song that set the style off.', 'Smoke It Off!'],
  ['jnhygs', 'The voice on that breakthrough song.', 'Smoke It Off!'],
  ['Odetari', 'Helped carry it from TikTok to a wide audience.', '']]);
add('hexd', 'Sped up', 'Rap crushed until it sounds like a broken download.', 'Trap drums dissolved in digital noise.', 'Clipped 808.', 'Bright synths, bitcrushed to a blur.', 'Sped up and pitched up.', [
  ['Stacy Minajj', 'Made the "Rare RCB hexD.mp3" mix that crystallized the scene, as tomoe_theundy1ng.', ''],
  ['Dismiss Yourself', 'The YouTube channel and netlabel that spread it from 2019.', '']]);
add('jersey-club', '130-140 BPM', 'A stuttering five-kick pattern made for dancing.', 'Triplet-feel kicks and sharp claps.', 'Carried by the kicks.', 'Chopped samples of R&B and rap hits.', 'Short vocal cuts used like drums.', [
  ['DJ Tameil', 'Newark DJ who coined "Brick City club", its first name.', ''],
  ['Tim Dolla', 'Early producer with the Brick Bandits crew.', ''],
  ['Mike V', 'Part of the same founding crew.', '']]);
add('jersey-drill', '140-150 BPM', 'Drill rapping over Jersey club kicks.', 'Jersey club kick pattern with drill snares.', 'Sliding 808.', 'Dark or sampled loops.', 'Fast, clipped drill flows.', [
  ['Bandmanrill', 'Newark rapper whose club-beat freestyles broke it on TikTok.', 'Heartbroken'],
  ['MCVertt', 'Producer behind much of Bandmanrill\'s sound.', '']]);

export function soundFor(graph, id, walk) {
  const own = SOUND[graph.nodes[id].slug];
  if (own) return { sound: own, from: id };
  const near = walk(graph, id, 'first').ids.find(i => SOUND[graph.nodes[i].slug]);
  return near === undefined ? null : { sound: SOUND[graph.nodes[near].slug], from: near };
}
