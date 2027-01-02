// A typical groove for every style, and the matching that gives each genre its own or its closest one.
//
// Style line:  id | name | tempo/steps per beat, s = swing | names that ARE this style ~ names that only lean on it
//   A star before the id takes the drums and tempo from that genre's breakdown in sound.js.
// Part line:   what it is called; instrument (see band.js), .chord, @shift; steps
//   Drums: x main, o the low or open sound, - a light touch; r, t and q roll 2, 3 or 4 hits into one step. Tuned: 0-9 a-z are semitones, _ holds a note. Shorter parts repeat.
import { SOUND } from './sound.js';

const BOOK = `
// ---------- hip-hop and R&B ----------
*hip-hop|Hip-hop||hip hop|hip hop music|rap|rapping|rap music|golden age hip hop~beatboxing|breaking|turntablism|hiphop|abstract hip hop
Bass;ebass;0__0..3...5.....
*boom-bap|Boom bap||boom bap|east coast hip hop|hardcore hip hop~conscious hip hop|underground hip hop|horrorcore|political hip hop
Bass;upright;0.....0..3.5....
trap|Trap|140/4|trap|trap music|trap rap~latin trap|trap metal|afro trap|trap edm
Kick;kick;x...........x.......x...........x...........x.....x.x...........
Clap;clap;........x.......
Snare;snare;........x.......
Hats;hat;x.x.x.o.x.x.x.x.x.x.x.x.x.x.rxr-x.x.x.o.x.x.r.x.x.x.x.x.x.x.x.x.
808;808;0___________0_______3___________8___________7_____7_7___________
Bells;bells@-12;c...f...e.c...b.c...j...h.f...e.c...f...k.j...f.b...e...h.e...b.
*drill|Drill||drill|drill music|uk drill|brooklyn drill|chicago drill~drill rap|sample drill
808;808;0_____0____3__1_
Strings;pizzicato;c...8...f...7...
*phonk|Phonk||phonk|drift phonk~brazilian phonk|cowbell phonk
Cowbell;bell;x..x.x..x.o.x.o.
*memphis-rap|Memphis rap||memphis rap
808;808;0..0..0...3.5...
Keys;piano;c...d...c...8...
*crunk|Crunk||crunk|crunkcore|snap|snap music~trap soul
Synth;lead;c..c..c.d..d..b.
*southern-hip-hop|Southern hip-hop||southern hip hop|dirty south~texas rap|bounce music
808;808;0..0..3...0..5..
*chopped-and-screwed|Chopped and screwed||chopped and screwed
808;808;0_______3___5___
*west-coast-hip-hop|West Coast hip-hop||west coast hip hop~gangsta rap|latin hip hop
Bass;bass;0..0...3..0..a..
*g-funk|G-funk||g funk
Bass;bass;0..0...3..5..a..
Whistle synth;lead@12;c___f_____e_c___
*bay-area-rap|Bay Area rap||bay area rap|mobb music
Bass;slap;0..0..3.5.....a.
*hyphy|Hyphy||hyphy|hyphy movement|jerkin|ratchet music
Bass;bass;0..0..0.0..3....
*based-music|Based music|132/4|based music
Kick;kick;x..x......x.x...x..x......x...x.
Snare;snare;........x...............x......-
Hats;hat;x.-.x.-.x.-.x.x.x.-.x.-.x.-.x.xx
808;808;0__0______7_____8__8______a___7_
New age harp;harp;0.7.c.e.j.e.c.7.8.f.k.m.a.h.m.h.
cloud-rap|Cloud rap|112/4|cloud rap~vapor rap|cloud
Kick;kick;x.....x.....x...............x...x.....x.....x...............x...
Snare;snare;........x...............x...............x.........x.....x.......
Hats;hat;x.x.x.x.x.xxx.x.x.x.x.x.x.x.x.x.
Crash;crash;x...............................................................
808;808;8___________0___________________3___________a_____________a_____
Haze;pad.M7;8_______________________________3_______________________________
Airy voice;choir;....j_______m_____k___j_______......h_______j_____f_________....
Glass;glass@12;c.....j...m...k.j.....f...c.....a.....j...m...o.j.....h...f.....
sad-rap-drain-gang|Sad rap|140/4|sad rap|sad rap drain gang
Kick;kick;x.................x.x.....x.....
Clap;clap;........x.......
Accent snare;snare;..................x...........x.
Hats;hat;x.x.x.x.
808;808;8_________________a_______a_____0_________________7_______7_____
Synth pad;glass.n@-12;8_______________a_______________c_______________7_______________
Synth lead;square@-12;o.....r...q.....m.......q.......j.....o...m.....j.......h.......
emo-rap|Emo rap|150/4|emo rap
Kick;kick;x.....x.............x...........
Snare;snare;........x.......
Hats;hat;x.x.xxx.x.x.x.x.x.x.x.x.x.x.t.x.
Crash;crash;x...............................................................
808;808;0_____0_________8___8___________3_____3_________a___a___________
Guitar;electric;c.f.j.f.o.j.f.j.8.c.f.c.k.f.c.f.f.j.m.j.r.m.j.m.a.e.h.e.m.h.e.h.
plugg|Plugg|140/4|plugg
808;808;8___________a_______a_____a_____0___________7_______7_____7_____
Clap;clap;........x.......
Hats;hat;x.......x...x.......x...x...x.......x...x...x.......x...x.tt....
Percussion;rim;..................x...x.......x...........................x.x...
Accent snare;snare;..............................x...................x...........x.
Crash;crash;x...............................................................
Xylophone;mallet@-12;o..m..j...m.o...m..j..h...j.f...f..j..m...j.f...h..e..a.........
Pad;pad.n@-12;8___________a___________________0___________7___________________
pluggnb|PluggnB|135/4|pluggnb
808;808;8___________7_______0_____0_____5___________7_______3_____3_____
Clap;clap;........x.......
Snare rolls;snare;..............................t.............-.x.............xxt.
Hats;hat;x.x...x...x.x.x.xxx...x...x.xxx.
Shaker;shaker;x.......x.......
Rimshot;rim;..x...............x...........x.
Electric piano;epiano.n9@-12;8___________7_______0___________5___________7_______3___________
Bells;bells@-12;j...m.o.....m.j.h...j.m.....j.h.f...j.m.....j.f.j...f.h...e...f.
rage|Rage|150/4|rage|rage rap
808;dirt808;0___________0_______0_____3_____8___________8_______8_____a_____
Clap;clap;........x.......
Hats;hat;xxxxxxxxxxxxxxxxxxxxxxx.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx.xxxxtxtx
Open hat;hat;....o.......o...
Accent snare;snare;...x..x...........x...........x.
Saw lead;supersaw.8;j..j..h.j..f....j..j..h.f..c....k..k..j.k..h....k..k..j.h..f....
Arpeggio;arp;cfjocfjocfjocfjocfjocfjocfjocfjocfkocfkocfkocfkocfkocfkocfkocfko
Pad;pad.n@-12;0_______________________________8_______________________________
*jazz-rap|Jazz rap||jazz rap|jazz hip hop
Bass;upright;0...3...5.7.a...
Keys;epiano.m7;0__...0.5__...5.
*lo-fi-hip-hop|Lo-fi hip-hop||lo fi hip hop|lofi hip hop|chillhop|lo fi beats~lo fi|lofi
Keys;epiano.M7;5_____5.4_____..
Bass;ebass;5.....5.4.......
*trip-hop|Trip hop||trip hop~downtempo hip hop
Bass;sub;0_____3.5_____..
Strings;strings.m;0_______________
grime|Grime|140/4|grime|grime music~rhythm and grime
Kick;kick;x.....x...x.....
Clap;clap;....x.......x...
Hats;hat;x..x..x.x..x..x.
Bass;square@-24;0..0..0.3..1....
Strings;pizzicato;c..c..f.c..d....
*rnb|Rhythm and blues||r b|rnb|rhythm and blues~jump blues
Bass;upright;0..4..7..9..a..9
Piano;piano.7;..0..0..0..0..0.
*contemporary-rnb|Contemporary R&B||contemporary r b|contemporary rnb|alternative r b|neo soul|urban contemporary|new jack swing~quiet storm|r b|rnb|urban|korean r b
Bass;ebass;0__..0..5__..3..
Keys;epiano.M7;8_______7_______
*soul|Soul||soul|soul music|motown|motown sound|african american|southern soul|northern soul~blue eyed soul|psychedelic soul
Bass;ebass;0..0..4.5.7.9.7.
Guitar;muted.M;....0.......0...
doo-wop|Doo-wop|66/3|doo wop~vocal group|a cappella|barbershop|barbershop music|street corner
Lead;voice;g__e_cg_____
Harmony;choir.d;0__9__5__7__
Bass voice;tuba;0.09.95.57.7
Snaps;wood;...x.....x..
*funk|Funk||funk|funk music|p funk|deep funk~boogie|electro funk|go go|funk metal
Bass;slap;0.0..c..0..a.3.4
Guitar;muted.7;..0.0.00..0.0.00
gospel|Gospel|72/3|gospel|gospel music|black gospel|urban contemporary gospel~contemporary christian|southern gospel|praise|worship|praise worship|christian
Choir;choir.d;0_____5__0__
Organ;organ.d;0__0__5__0_7
Claps;hands;...x.....x..
Tambourine;jingle;x-xx-xx-xx-x
spirituals-and-work-songs|Work songs|72/2|spirituals|spiritual|spirituals and work songs|work song|work songs|field holler|ring shout|slave songs~sea shanty|shanty|chain gang|labor song
Leader;voice;7_9_c___........
Group;choir;........7_4_0___
Stomp;stomp;x...x...
Claps;hands;..x.
blues|Blues|84/3|blues|blues music|chicago blues|electric blues|texas blues|delta blues|country blues~soul blues|swamp blues|british blues|piedmont blues
Guitar;guitar.5@-8;0.00.02.22.2
Bass;upright;0..4..7..9..
Harmonica;harmonica;a__7_5__....
Drums;snare;...x.....x..
Ride;ride;x.-x.-x.-x.-
boogie-woogie|Boogie-woogie|150/2s|boogie woogie|stride|stride piano|barrelhouse~piano blues
Left hand;piano@-24;0044779a
Right hand;piano;..c.c.f...g.c.a.
// ---------- jazz ----------
jazz|Swing jazz|150/3|jazz|jazz music|swing|swing music|hard bop|mainstream jazz|straight ahead jazz|vocal jazz~jazz blues|soul jazz|jazz poetry
Ride;ride;x..x.xx..x.x
Hi-hat;hat;...x.....x..
Bass;upright;0..4..7..9..a..9..7..4..
Piano;piano.7;.....0........0.........
bebop|Bebop|230/3|bebop|bop~avant garde jazz bebop
Ride;ride;x..x.xx..x.x
Bass;upright;0..3..5..7..a..9..8..7..
Sax;sax;c.ef.dc.a7..9.ac.a7.53..
Kick;kick;.....-........-.........
cool-jazz|Cool jazz|116/3|cool jazz|modal jazz|west coast jazz~third stream|chamber jazz|ecm
Brushes;brush;x..o..x..o..
Bass;upright;0..7..a..7..5..7..a..c..
Trumpet;brass@-5;c_____f____.e__c_a7_____
big-band|Big band|168/3|big band|big band music|swing revival~orchestral jazz|jazz orchestra|dance band
Brass;brass.7;0_0_________.....0...0..
Bass;upright;0..4..7..9..a..9..7..4..
Ride;ride;x..x.xx..x.x
Kick;kick;x..-..x..-..
dixieland|Dixieland|190/2|dixieland|dixieland jazz|trad jazz|new orleans jazz|hot jazz|chicago jazz~early jazz
Trumpet;brass@-5;c.e.g_e.c.9.7___
Clarinet;reed@12;g.e.c.e.g.j.g.e.
Banjo;banjo.d@-5;0.0.0.0.7.7.7.7.
Tuba;tuba;0...7...7...2...
gypsy-jazz|Gypsy jazz|200/2|gypsy jazz|jazz manouche|manouche~string jazz
Rhythm guitar;muted.m;0.0.0.0.5.5.5.5.
Lead guitar;guitar@12;c.fgj.f.h.k.h.e.
Bass;upright;0...7...5...c...
ragtime|Ragtime|92/4|ragtime|rag~cakewalk|novelty piano
Left hand;piano.M@-12;..0...0...5...0.
Bass notes;piano@-24;0...7...5...0...
Right hand;piano;.c.g_ej.g.h_ge..
second-line|Second line|98/4s|second line|new orleans r b|new orleans rhythm and blues|mardi gras indian~brass band|new orleans|bounce
Bass drum;kick;x..x..x...x.x...
Snare;snare;x-xx-x-xx-x-xx-x
Tuba;tuba;0..4..7...9.7...
Trumpet;brass@-5;..c.e.g_..e.c...
latin-jazz|Latin jazz|190/2|latin jazz|afro cuban jazz|cubop~jazz samba
Clave;wood;x..x..x...x.x...
Congas;skin:330/200/.14;-.x.-.oo
Bass;upright;0..7..c.
Piano;piano.m7;0.00.00.5.55.55.
Horns;brass;........c__f_ac.
*jazz-fusion|Jazz fusion|108/4|jazz fusion|fusion|jazz funk|jazz rock~nu jazz|acid jazz|progressive jazz
Drums;kick;x..x...x..x.....
Snare;snare;....x-.-.-..x..-
Hats;hat;x.x-x.x-x.x-x.x-
Bass;slap;0..0.a.0..3.5.a.
Keys;epiano.m7;0___..5_____..3.
smooth-jazz|Smooth jazz|92/4|smooth jazz|lounge|lounge music|easy listening|elevator music~cocktail|exotica|beautiful music|background music
Sax;sax;c___e_g_____e_c_
Keys;epiano.M7;5_______4_______
Bass;ebass;5..5....4..4....
Brushes;brush;..x...x.
free-jazz|Free jazz|150/4|free jazz|avant garde jazz|free improvisation|loft jazz~improvisation|improvised|free
Sax;sax@-2;c.d.7_j...bk_..1f.6_.h.ec..2.....
Cymbals;ride;x.-x..x-.x.-x.x..-x-x..x.-..x-..x
Drums;skin:240/120/.2;..x.ox...xo..x.oo..x..xo.x...ox..
Bass;upright;0..6.1...b..7.3..c...2..8.5...a..
// ---------- country, folk, North America ----------
country|Country|112/4|country|country music|honky tonk|bakersfield sound|outlaw country|western music|spaghetti western|nashville sound|country pop~country rock|alt country|americana|country folk|cowboy|red dirt
Bass;upright;0.......7.......
Guitar;guitar.d;....0.0.....0.0.
Train beat;brush;x-x-xx-xx-x-xx-x
Steel guitar;electric@12;c_____e_g_______
bluegrass|Bluegrass|140/4|bluegrass|bluegrass music|newgrass~old time|hillbilly|appalachian|jug band|skiffle|string band
Banjo;banjo;4702470c47024702
Mandolin chop;mandolin.M;..0...0.
Bass;upright;0...7...
Fiddle;fiddle;c_e_g_e_c_9_7___
cajun|Cajun and zydeco|128/4s|cajun|cajun music|zydeco|louisiana creole~swamp pop
Accordion;accordion.M;0.00..0.0.07..0.
Rubboard;scrape;x.--x.--
Fiddle;fiddle@-5;c_e_g_e_a_g_e_c_
Bass;ebass;0...7...
native-american|Powwow drum|92/2|powwow|pow wow|native american|indigenous of north america|inuit~first nations|native american church|round dance|american indian|peyote
Drum;skin:95/70/.4;x.x.x.x.X.x.x.x.
Voices;voice;c__c_a_7_7__5___
Rattle;shaker;x-x-
hawaiian|Hawaiian|104/2|hawaiian|hawaii|hula|slack key guitar|hapa haole~polynesian pop|steel guitar
Ukulele;nylon.d@12;0.0.00.05.5.77.7
Steel guitar;electric@12;4___7___9___7___
Ipu gourd;skin:300/110/.14;o.xxo.x.
folk|Folk guitar|104/4|folk|folk music|contemporary folk|singer songwriter|american folk|american folk music|folk revival|indie folk|folk pop~acoustic|protest song|protest music|songwriter|anti folk|campfire|freak folk|psychedelic folk|unplugged
Guitar thumb;guitar@-12;c...7...c...7...
Guitar fingers;guitar;..g.j.g...e.c.g.
Voice;voice;7___9_c_____9_7_
folk-ballads|Ballad singing|76/3|ballad|ballads|folk ballads|murder ballad~traditional ballad|broadside|lay|narrative song|epic|epic poetry|epic song
Voice;voice;7_9c__e_c9__7_57____
Dulcimer;nylon;0..7..c..7..5..0..7.
childrens|Music box|100/2|children s music|childrens music|lullaby|nursery rhyme|cradle song|kindermusik~children|kids|lullabies|berceuse
Music box;bells@-12;c.c.j.j.l.l.j___
Harp;harp.d@-12;0...5...
holiday|Sleigh bells|120/2|christmas|christmas music|christmas song|christmas carol|carol~holiday|aguinaldo christmas|villancico de navidad|noel
Sleigh bells;jingle;x-x-
Bells;bells@-12;g.g.g_..g.g.g_..g.j.c.e.g___....
Choir;choir.d;0___0___0___0___
// ---------- rock and metal ----------
rock|Rock|124/4|rock|rock music|hard rock|classic rock|album oriented rock|heartland rock|arena rock|rock opera|christian rock|glam rock|pub rock|southern rock~j rock|korean rock|blues rock|aor|boogie rock|kraut|latin rock|roots rock
Kick;kick;x.....x.x.......
Snare;snare;....x.......x...
Hats;hat;x.x.x.x.
Guitar;power.5;0__.0.3_5__.5.3_
Bass;ebass;0.0.0.0.5.5.5.3.
*rock-and-roll|Rock and roll||rock and roll|rock n roll|rockabilly|psychobilly|jump blues rock~rock roll|jive|twist|teen
Bass;upright;0.0.4.4.7.7.9.7.
Guitar;guitar.5@-8;0.0.2.2.0.0.2.2.
*garage-rock|Garage rock||garage rock|proto punk|mod~garage|beat music|beat|merseybeat|british invasion|freakbeat|mod revival
Guitar;power.5;0_0.3_3.5_5.3___
Bass;ebass;0.0.3.3.5.5.3.3.
surf|Surf rock|160/4|surf|surf music|surf rock|instrumental rock~hot rod|instrumental surf|spy
Guitar;electric;0000111144445555
Toms;skin:190/130/.15;x.xxo.o.
Snare;snare;....x.x.....x...
Bass;ebass;0.0.0.0.5.5.4.1.
psychedelic-rock|Psychedelic rock|104/4|psychedelic rock|psychedelia|psychedelic|psychedelic music|acid rock|space rock|neo psychedelia~psychedelic pop|raga rock|psych|jam band
Bass;ebass;0..0..a.c..a..7.
Organ;organ.7;0_______a_______
Guitar;electric@12;c_..d_.f..d_c_a_
Drums;kick;x.....x...x.....
Snare;snare;....x.......x..-
*krautrock|Motorik||krautrock|kosmische musik|motorik
Bass;ebass;0.0.0.0.
Synth;arp;0.7.c.7.a.7.5.7.
prog-rock|Progressive rock|132/2|progressive rock|prog rock|progressive|symphonic rock|art rock|math rock|progressive metal|canterbury scene~djent|avant prog|zeuhl|prog|math|progressive folk|avant rock
Kick;kick;x..x.x.
Snare;snare;..x...x
Organ;organ.n;0_.3_5_
Bass;ebass;0.0705a
Guitar;electric@12;c.fgj.h
metal|Heavy metal|140/4|heavy metal|metal|heavy metal music|traditional heavy metal|new wave of british heavy metal|power metal|glam metal|speed metal|symphonic metal|gothic metal~folk metal|christian metal|viking metal|neoclassical metal|hard n heavy|pagan metal|kawaii metal
Guitar;chug;0.000.000.003.5.
Lead guitar;power@12;c_______f___e___
Kick;kick;x.xxx.xxx.xxx.x.
Snare;snare;....x.......x...
Bass;ebass;0.000.000.003.5.
thrash|Thrash metal|190/4|thrash metal|thrash|crossover thrash|teutonic thrash metal~speed
Guitar;chug;0000003000005060
Kick;kick;x...x...
Snare;snare;..x...x.
Hats;ride;x.x.
extreme-metal|Blast beat|210/4|death metal|black metal|grindcore|blackened death metal|technical death metal|melodic death metal|melodeath|death|extreme metal|deathgrind|goregrind|war metal~powerviolence|brutal|blackened|grind|crust|melodic black|atmospheric black metal|depressive|blackgaze|noisecore
Kick;kick;x.x.x.x.x.x.x.x.
Snare;snare;.x.x.x.x.x.x.x.x
Guitar;power;0_0_0_0_1_1_1_1_6_6_6_6_5_5_5_5_
Bass;ebass;0.0.0.0.1.1.1.1.6.6.6.6.5.5.5.5.
doom|Doom metal|62/4|doom metal|doom|sludge metal|stoner rock|stoner metal|drone metal|funeral doom|desert rock|sludge~stoner|death doom|epic doom
Guitar;power.5@-5;0_______0___1___6_______5___3___
Kick;kick;x.......x...x...
Snare;snare;........x.......
Crash;crash;x...............................
breakdown|Metalcore|140/4|metalcore|deathcore|nu metal|groove metal|melodic metalcore|rapcore|rap metal|alternative metal|beatdown hardcore~screamo|post hardcore|industrial metal|electronicore|nintendocore|mathcore|rap rock|metallic hardcore|neue deutsche harte
Guitar;chug@-4;0..0..0.00..0.1.
Kick;kick;x..x..x.xx..x.x.
Snare;snare;........x.......
China cymbal;crash;x...x...x...x...
*punk|Punk||punk|punk rock|pop punk|skate punk|street punk|oi|anarcho punk|melodic hardcore|riot grrrl~folk punk|celtic punk|horror punk|ska punk|cowpunk|punk pop|easycore|deutschpunk
Guitar;power.5;0_0_0_0_5_5_7_7_
Bass;ebass;0.0.0.0.5.5.7.7.
*hardcore-punk|Hardcore punk||hardcore punk|d beat|crust punk~hardcore|straight edge|queercore
Guitar;power.5;0_0_0_0_1_1_3_3_
Bass;ebass;0.0.0.0.1.1.3.3.
*post-punk|Post-punk||post punk|gothic rock|dark wave|darkwave|coldwave|deathrock|new wave|no wave|cold wave~goth|gothic|post punk revival|ethereal wave|minimal wave|wave|dance punk|neofolk|batcave
Bass;ebass@12;0.0.0.0.8.8.a.a.
Guitar;electric@12;c...f...j..h.f..
noise-rock|Noise rock|120/4|noise rock|industrial rock~noise pop|noise punk|noise|no wave noise
Guitar;power;0___1___6__.0_1_
Feedback;noise;x.......
Kick;kick;x..x..x.x..x....
Snare;snare;....x..x....x...
Bass;ebass;0.0.1.1.6.6.0.1.
grunge|Alternative rock|116/4|grunge|alternative rock|indie rock|britpop|alternative|post grunge|college rock|indie|jangle pop|slacker rock|power pop~indie pop|madchester|baggy|twee|alternative pop|paisley underground|dunedin
Guitar;power.5;0__0__3_5__5__a_
Kick;kick;x..x....x.x.....
Snare;snare;....x.......x...
Hats;hat;o.o.
Bass;ebass;0..0..3.5..5..a.
emo|Emo|138/4|emo|midwest emo|emo pop|screamo emo~emotional hardcore|emocore
Guitar;electric@12;c.g.j.g.e.g.l.g.
Kick;kick;x..x..x...x.x...
Snare;snare;....x.......x..x
Bass;ebass;5_______0___7___
shoegaze|Shoegaze|100/4|shoegaze|shoegazing|nu gaze|dreamgaze~gaze|wall of sound|space pop
Wall of guitar;power.sus;0_______________8_______________
Glide guitar;strings.M7;0_______________8_______________
Kick;kick;x.....x.x.......
Snare;snare;....x.......x...
Bass;ebass;0.0.0.0.0.0.0.0.8.8.8.8.8.8.8.8.
dream-pop|Dream pop|92/4|dream pop|ambient pop|slowcore|sadcore|bedroom pop|hypnagogic pop~dream|ethereal|chillgaze
Guitar;electric@12;c...g...j...g...e...g...
Pad;pad.M7;0_______________________
Bass;ebass;0_______7_______5_______
Drum machine;rim;....x...
post-rock|Post-rock|84/4|post rock|post metal|instrumental post rock~cinematic|epic instrumental
Guitar;electric@12;c.c.j.j.g.g.j.j.
Swell;strings.d;0_______________9_______________5_______________7_______________
Toms;skin:150/95/.3;o..x..x.
Bass;ebass;0_______________9_______________5_______________7_______________
ska|Ska|128/4|ska|two tone|2 tone|ska jazz~rocksteady ska|third wave ska|skacore
Guitar skank;muted.d;..0...0...5...7.
Bass;ebass;0...4...5...7...
Horns;brass.d;0_0.....5_5.7...
Kick and rim;rim;....x...
// ---------- Jamaica and the Caribbean ----------
*reggae|Reggae||reggae|roots reggae|rocksteady|lovers rock|reggae rock~roots|reggae fusion|dub poetry|nyabinghi|reggae en espanol|samba reggae
Bass;sub;0...0.3.....5.3.
Guitar skank;muted.m;....0.......0...
Organ bubble;organ.m;..0.0.0...0.0.0.
*dub-and-toasting|Dub||dub|dub music|dub and toasting|toasting|deejay|sound system~ambient dub|dub techno dub
Bass;sub;0__0..3.....5_3_
Echo guitar;muted.m;....0..0..0.....
dancehall|Dancehall|98/4|dancehall|ragga|raggamuffin|bashment|ragga jungle ragga~dancehall pop|digital reggae|shatta
Kick;kick;x..x..x.x..x..x.
Snare;snare;...x..x....x..x.
Hats;hat;x.x.
Bass;sub;0..0..3.0..0..5.
mento|Mento|112/4|mento|jamaican folk~quelbe|bahamian|junkanoo|rake and scrape|goombay
Banjo;banjo.d;..0.0.0...5.0.7.
Rhumba box;kalimba@-24;c..g..j.h..c..e.
Shaker;shaker;x-xxx-xx
Bongos;skin:420/290/.1;..x...oo
calypso|Calypso|116/4|calypso|calypso music|steelpan|steel drum|steel band|steelband~trinidad|benna|kaiso
Steelpan;steelpan;c.e.g..e.h.g.e..
Bass;ebass;0..7..0.5..7..0.
Kick;kick;x...x...
Shaker;shaker;x-xx
soca|Soca|158/4|soca|soca music|power soca|chutney soca|chutney|bouyon|rapso~raga soca|jouvert
Kick;kick;x...x...
Snare;snare;...x..x.
Synth horns;stab.d;0..0..0.5..5..7.
Iron;bell;x.xxx.xx
Bass;bass;0..0..0.5..5..7.
zouk|Zouk|96/4|zouk|kizomba|cabo love|cabo zouk|compas|kompa|konpa|cadence lypso|cadence rampa|ghetto zouk~haitian|beguine|biguine|mini jazz|tarraxinha|meringue haitian
Rim;rim;x..x..x.
Kick;kick;x.......x.x.....
Keys;epiano.d;9__9__5_0__0__7_
Bass;ebass;9..9..5.0..0..7.
gwo-ka|Gwo ka|116/4|gwo ka|gwoka|bele|bomba|punta|garifuna|haitian vodou|rara|vodou drumming~plena|tambu|big drum|kumina|vodou|paranda|parranda
Low drum;skin:160/95/.28;o..xo...o..xo.x.
High drum;skin:380/290/.1;x.xx..xxx.x..x.x
Shaker;shaker;x-xx
Call;voice;c__a_7______....
// ---------- Latin America ----------
bachata|Bachata|128/4|bachata|bachata music|urban bachata|bachata urbana~bachatango|amargue
Bongo;skin:420/280/.1;x-x-x-x-x-x-o.o.
Güira;scrape;x.--x.--x.--x.--
Requinto guitar;nylon@12;c.7.f.7.c.7.f.j.
Bass;ebass;0.....7.7...c...
merengue|Merengue|150/4|merengue|merengue music|merengue tipico|perico ripiao|mambo de calle~merengue|dominican
Tambora;skin:300/140/.14;x...o.o.x.oox.oo
Güira;scrape;x.--x.--
Accordion;accordion.d;0.00.0.07.77.7.7
Bass;ebass;0...7...7...2...
salsa|Salsa|184/2|salsa|salsa music|timba|salsa dura|salsa romantica|songo|boogaloo|latin boogaloo~pachanga|charanga|guaguanco salsa|tropical|musica tropical|latin
Clave;wood;x..x..x...x.x...
Congas;skin:330/200/.14;-.x.-.oo
Piano montuno;piano.8;0.37.a.7.5.8.b.8
Bass;ebass;0..5..7.0..5..7.
Cowbell;bell;x.-xx.-x
son-cubano|Son cubano|164/2|son cubano|son|guajira|guaracha|son montuno|changui|nengon|guajira son|kiriba~cuban|cuban music|cuban son|punto guajiro|filin|punto
Clave;wood;x..x..x...x.x...
Tres;mandolin@-12;0.47.9.75.79.b.7
Bongo;skin:420/280/.1;x-x-x-o-
Bass;upright;0..5..7.
Maracas;shaker;x-x-
mambo|Mambo|196/2|mambo|mambo music~cubaton mambo
Cowbell;bell;x.xxo.xx
Saxes;sax.m;0.0..0.0..5.5.7.
Trumpets;brass.8;........c_..c.f_
Congas;skin:330/200/.14;-.x.-.oo
Bass;upright;0..7..5.
cha-cha|Cha-cha-chá|124/4|cha cha cha|cha cha|chachacha
Güiro;scrape;x...x.--
Cowbell;bell;x...x...
Congas;skin:330/200/.14;-...x...-...o.o.
Piano;piano.7;..0...0...5...5.
Flute;flute;c_c.e.g_....h_g_
bolero|Bolero|84/4|bolero|bolero music|filin bolero|romantic ballad|bolero son~bolero|cancion|romantica|romantic|romantico|cancion melodica|cancion romantica
Requinto;nylon@12;c.f.j.f.h.f.d.b.
Guitar;nylon.n;0..0..0.5..5..7.
Maracas;shaker;x.xxx.x.
Bongo;skin:420/280/.1;x-x-x-o-
rumba|Rumba|108/4|rumba|guaguanco|yambu|cuban rumba|columbia|conga|comparsa~batucada rumba|santeria|abakua|bata|afro cuban|palo|lucumi
Clave;wood;x..x...x..x.x...
Quinto;skin:420/330/.09;..x.xx...x.xx...
Tumba;skin:230/150/.2;o.....o.x...o...
Sticks;block;x.xx.x.xx.x.xx.x
danzon|Danzón|104/4|danzon|habanera|contradanza|contradance cuban~danza|cuban danza|danzonete|criolla
Habanera bass;cello;0..77.c.
Flute;flute;c_.g_.e_h_.g_.e_
Violins;pizzicato.d;..0...0...5...7.
Güiro;scrape;x.--x.x.
reggaeton|Reggaeton|94/4|reggaeton|dembow|dominican dembow|urbano|neoperreo|cubaton|moombahton|latin urban|urbano music~urbano latino|perreo|latin pop urbano|reguetón|musica urbana|bachaton|cumbiaton|rkt|moombahcore
Kick;kick;x...x...x...x...
Snare;snare;...x..x....x..x.
Bass;sub;0..0..0.8..8..a.
Pluck;arp.n;0.....0.8.....a.
cumbia|Cumbia|94/4|cumbia|cumbia music|cumbia villera|cumbia sonidera|colombian cumbia|cumbia colombiana|digital cumbia|chicha|peruvian cumbia|technocumbia|mexican cumbia~cumbia|vallenato|porro|bullerengue|gaita|mapale|tropipop|champeta|paseo|guaracha santiaguena|cuarteto|tecnocumbia|colombian|puya|fandango colombia|tambora
Guacharaca;scrape;x.--x.--
Drum;skin:250/130/.2;..x...x...x..oo.
Accordion;accordion;c.cf.fj_h.f.e_..
Bass;ebass;0...7.c.0...7.b.
samba|Samba|100/4|samba|samba music|samba enredo|partido alto|batucada|samba de roda|bloco afro|pagode|samba cancao~samba rock|samba|axe|axe music|samba funk|sambass|carnavalesque|afoxe
Surdo;skin:78/64/.4;x...o...
Tamborim;block;x.x.xx.x.x.x.xx.
Pandeiro;jingle;x--xo--x
Cavaquinho;mandolin.d;0.0.00.02.2.77.7
bossa-nova|Bossa nova|66/4|bossa nova|bossa|mpb|musica popular brasileira~brazilian|brazilian music|new bossa|tropicalia|brazilian jazz|nova
Nylon guitar;nylon.M7;0..0..0...0..0..5..5..5...5..5..
Bass;upright;0..77..00..77..05..cc..55..cc..5
Rim;rim;x..x..x...x..x..
Shaker;shaker;x-xx
forro|Baião and forró|108/4|baiao|forro|xote|xaxado|arrasta pe|coco|forro universitario|piseiro~forro|nordestino|sertanejo universitario|repente|embolada|maracatu rural|lambada|carimbo|brega|tecnobrega|calypso brazil|cirand|ciranda|guitarrada|musica nordestina
Zabumba;skin:260/80/.25;o..o..x.
Triangle;triangle;--x-
Accordion;accordion;0.4.7.a_9.7.4.7.
Bass;ebass;0..0..7.
frevo|Frevo|148/4|frevo|maxixe|marchinha|marcha rancho|maracatu~polca brasileira|cavalo marinho|bumba meu boi
Brass;brass;c.eg.jg.h.eh.lh.
Snare;snare;x--xx--x
Bass drum;kick;..x...x.
Tuba;tuba;0...7...5...7...
choro|Choro|88/4|choro|chorinho|lundu|modinha~serenata|seresta|valsa brasileira|valse
Flute;flute@-12;cbcegecg_ejhgedb
Seven-string guitar;nylon@-12;0..45..79..75..2
Cavaquinho;mandolin.d;0.00.00.7.77.77.
Pandeiro;jingle;x--xo--x
baile-funk|Baile funk|130/4|baile funk|funk carioca|brazilian funk|funk ostentacao|brega funk|funk mandelao|proibidao~funk melody|funk brasileiro|rasteirinha|funk paulista
Tamborzão;skin:120/75/.25;o..o..o...x.x...
Clap;clap;...x..x....x..x.
Voice stab;voice;c..c..c.....c.f.
capoeira|Capoeira|84/4|capoeira|capoeira music~berimbau|jongo|candomble|macumba|umbanda|congada
Berimbau;sitar;0.00.2.0.002.0..
Atabaque;skin:220/130/.25;o..xo.x.
Pandeiro;jingle;x--xo--x
Chorus;choir;........7_9_c___
sertanejo|Sertanejo|96/4|sertanejo|musica caipira|musica sertaneja|caipira|moda de viola~caipira|agronejo|vanera|musica gaucha|gaucha|tchê music
Viola caipira;mandolin.d@-12;0.00.00.7.77.77.
Two voices;voice.sus;0__4__7_7__5__4_
Bass;ebass;0...7...7...2...
tango|Tango|124/2|tango|tango music|nuevo tango|tango nuevo|argentine tango|finnish tango|electrotango|neotango~tango|argentine
Bandoneon;accordion.n;0_.0_.0.0_.0_.7.
Piano;piano@-24;0.0.0.0.5.5.7.7.
Violin;fiddle;c______bc_dfe___
Bass;upright;0..0..0.5..5..7.
milonga|Milonga|96/4|milonga|payada|tango milonga|estilo|cifra|milonga campera~gaucho|pampa|criollo
Guitar;nylon;0..7.c7.0..7.b7.
Bandoneon;accordion;c_.f_.c_b_.e_.b_
candombe|Candombe|112/4|candombe|candombe beat|murga|murga uruguaya~uruguayan|uruguay|murga portena
Clave;wood;x..x..x...x.x...
Chico drum;skin:480/390/.07;.xxx.xxx
Repique;skin:330/230/.12;x..x.oo.
Piano drum;skin:170/100/.28;o..x..o...x.o...
chacarera|Chacarera|100/6|chacarera|zamba|gato|cueca|bailecito|cueca chilena|tonada|escondido|argentine folk|chilean folk~nueva cancion|cueca|chilean|musica folklorica|litto|nueva trova|huella|malambo|triunfo|canto nuevo
Bombo legüero;skin:240/75/.35;..x.o.x...o.
Guitar;nylon.n;0.0.0.0..5.7
Voice;voice;c_f_g_f___c_
huayno|Huayno|96/4|huayno|wayno|andean|andean music|sikuri|saya|caporales|carnavalito|tinku|sanjuanito|pasillo andino|yaravi|diablada|morenada~bolivian|huaylarsh|muliza|san juanito|ecuadorian|harawi|quechua|peruvian|aymara|inca|taquirari|pasacalle
Charango;mandolin.n;0.000.008.88a.aa
Panpipes;flute@-12;c_f_h_j_m_j_h_f_
Bombo;skin:240/80/.35;o.xxo.xx
Bass;ebass;0...0...8...a...
festejo|Festejo|112/6|festejo|marinera|lando|afro peruvian|zamacueca|tondero|vals criollo|peruvian waltz|musica criolla~afro peruvian music|negroide|alcatraz
Cajón;skin:360/95/.16;o..x.xo.xx..
Quijada;scrape;x.....-.....
Guitar;nylon.n;0..0.05..7.7
Cowbell;bell;x..x..x..x..
joropo|Joropo|180/3|joropo|musica llanera|llanera|llanero|pajarillo|joropo music~venezuelan|gaita zuliana|gaita de furro|tamunangue|golpe|galeron|merengue venezolano|polo margariteno|quirpa|pasaje|tambores
Harp;harp;c.g.j.h.g.e.
Bass harp;harp@-24;0...7...c...
Cuatro;nylon.n;0.000.7.777.
Maracas;shaker;x-xx-x
ranchera|Ranchera|108/3|ranchera|cancion ranchera|mariachi|mariachi music|vals mexicano~mexican|mexican music|regional mexican|musica mexicana|cancion mexicana|mexico
Guitarrón;upright;0.....7.....
Vihuela;nylon.d;..0.0...7.7.
Trumpets;brass;g_____j_l_j_h_______....
Violins;strings;c___________b___________
huapango|Son jarocho and huapango|120/6|son jarocho|huapango|son huasteco|son jalisciense|son mexicano|sones|son calentano|huapango arribeno|jarabe~jarana|son istmeno|son de mariachi|sones de|fandango jarocho|pirekua|jarana yucateca
Jarana;nylon.d;0.00.05.57.7
Harp;harp;c.egjgh.fdb.
Heel dance;stomp;x..x..x.x.x.
Violin;fiddle;g_e_g_h_f_d_
norteno|Norteño|112/4|norteno|norteno music|corrido|corridos|narcocorrido|tejano|tejano music|tex mex|conjunto|duranguense~norteno|tierra caliente|nortena|sierreno|texas mexican
Accordion;accordion;g.g.j.g_e.e.h.e_
Bajo sexto;nylon.d;..0...0...7...7.
Bass;ebass;0...7...7...2...
Snare;snare;..-...x.
corrido-tumbado|Corridos tumbados|136/3|corridos tumbados|corrido tumbado|trap corridos|sad sierreno|sierreno|corridos belicos~corridos alterados
Requinto;guitar@12;c.f.h.g.f.c.
Guitar;guitar.n;0..00.5..77.
Tuba;tuba;0..0.35..7.7
banda|Banda|116/4|banda|banda music|banda sinaloense|tamborazo|quebradita|grupera|grupero~banda|sinaloense|technobanda
Clarinets;reed@12;c.e.g_e.d.f.h_f.
Tuba;tuba;0..07...7..72...
Brass;brass.d;..0...0...7...7.
Tambora;skin:200/80/.3;o.x.o.xx
trova|Trova|96/4|trova|nueva trova|trova yucateca|cantautor|troubadour|cancion de autor|nueva cancion chilena~trova|troubadours|bard|cantautore|bard song|canto|nova canco|musica de autor
Guitar;nylon;0.7.c.f.7.c.5.7.
Voice;voice;c__f_e_c____a_7_
Second guitar;nylon.n@12;0_______5___7___
// ---------- Africa ----------
afrobeat|Afrobeat|106/4|afrobeat|afrobeat music|afro funk~afro rock|nigerian|afro jazz
Drums;kick;x.....x..xx.....
Snare;snare;....x.-x.-..x..-
Hats;hat;x.xxx.xxx.xxx.o.
Guitar;muted;0.a.0.370.a.0.35
Horns;brass.m7;0_..0.0_........
Shekere;shaker;x-x-
afrobeats|Afrobeats|104/4|afrobeats|afropop|naija|azonto|alte|afro fusion|afroswing|banku music|afro pop|street pop~afro|afro r b|afropiano|ghanaian|hiplife|coupe decale|african pop|gengetone|bongo flava|african popular
Kick;kick;x...x...x...x...
Rim;rim;...x..x...x.x...
Shaker;shaker;x-xx
Log bass;log@2;0.....0..5....3.
Keys;epiano.d;9__.9..5__.0..7_
amapiano|Amapiano|113/4|amapiano|private school amapiano~piano house|sgija|kwaito house
Log drum;log;0..0..0...3.5.0.
Shaker;shaker;x-xxx-xx
Kick;kick;x...x...
Keys;epiano.m7;0_____....5_____
Rim;rim;...x..x....x..x.
gqom|Gqom|126/4|gqom|gqom music|taxi kick|sghubu~kuduro|afro house gqom|singeli|shangaan electro|batida|durban
Kick;kick;x..x..x...x..x..
Tom;skin:180/110/.2;......x..o....x.
Voice stab;voice@-12;c.......c..c....
Drone;sub;0_______________
kwaito|Kwaito|108/4|kwaito|bubblegum south african|mbaqanga|township|township music|marabi|kwela|maskanda|jive south african|mgqashiyo~south african|afrikaans|south africa|bacardi house|boeremusiek
Kick;kick;x...x...x...x...
Guitar;guitar@12;c.e.g.e.h.g.e.b.
Bass;ebass;0..0..5...7..7..
Hats;hat;..x...x.
highlife|Highlife|120/4|highlife|highlife music|palm wine music|juju|juju music|igbo highlife|burger highlife|maringa~palm wine|fuji|apala|sakara|ghana|sierra leone|igbo|yoruba|liberian
Bell;bell;x..x..x...x.x...
Guitar;guitar@12;c.g.e.g.h.g.e.b.
Second guitar;guitar;7..4..0.5..9..7.
Bass;ebass;0...4.7.5...7.2.
Shaker;shaker;x-x-
soukous|Soukous|138/4|soukous|congolese rumba|african rumba|ndombolo|sebene|rumba congolaise|soukous music|makossa|bikutsi|kwassa kwassa|african rumba~congolese|lingala|benga|cameroon|central african|zouglou|sungura|semba|ndombolo|muziki wa dansi|dansi
Seben guitar;guitar@12;0470475c5920b7e7
Bass;ebass;0..0.4.75..5.7.2
Snare;snare;x..x..x...x.x...
Shaker;shaker;xx-x
mbalax|Mbalax|118/4|mbalax|sabar~senegalese|senegal|gambia|wolof|gumbe
Sabar;skin:520/260/.08;x.xxo.x.xx.xo.xx
Talking drum;skin:300/180/.18;..o..x....o.xx..
Marimba keys;mallet;0.7.c.7.5.c.a.7.
Bass;ebass;0.....0..5....7.
mbira|Mbira|120/3|mbira|mbira music|chimurenga|shona~zimbabwe|zimbabwean|kalimba|thumb piano|lamellophone|marimba|jit|malawi|zambia
Mbira;kalimba;0.7c.70.9c.95.9c.90.7b.7
Low keys;kalimba@-12;0.....0.....5.....7.....
Hosho;shaker;x.-x.-
djembe|West African drumming|112/3|djembe|dunun|ewe drumming|agbadza|adowa|kpanlogo|west african drumming|agbekor~african|west african|african music|sub saharan african|drumming|percussion|guinea|benin|togo|burkina|ivory coast|drum circle|fon|tribal|drum|african folk
Bell;bell;x.x.xx.x.x.x
Djembe;skin:430/290/.1;x.oox.x.oox.
Dunun;skin:130/80/.35;o..x..o.x...
Shaker;shaker;x-xx-x
griot|Kora and griot song|92/4|griot|mande|kora|mandinka|manding|jali|wassoulou|griot music~malian|mali|mandé|ngoni|balafon|wassoulou music|epic of
Kora;harp;0.7.c.b.7.4.7.2.
Low kora strings;harp@-12;0.....7...5.....
Balafon;mallet;....c.b.9.7.....
Voice;voice;j_____h_g___e_c_
desert-blues|Desert blues|108/3|desert blues|tuareg|tishoumaren|tishoumaren music|assouf~sahel|saharan|mauritanian|berber|amazigh|sahrawi|niger|songhai|takamba
Guitar;electric;0.00a.0.35.3
Lead guitar;electric@12;c__f_ca__7__
Calabash;skin:280/95/.2;o..x.xo..x..
Claps;hands;..x..x
ethio|Ethiopian groove|112/3|ethio jazz|ethiopian|eskista|ethiopian music|tizita|ethio~eritrean|eritrea|ethiopia|amharic|tigrinya|azmari|horn of africa|somali|oromo|sudanese|sudan
Kebero;skin:290/110/.22;o.xx.xo.x.x.
Saxes;sax;c__d_gj__k_j
Bass;ebass;0..0.75..7.1
Masenqo;fiddle@-12;j_k_j_g_d_c_
gnawa|Gnawa|112/6|gnawa|gnawa music|gnaoua|stambali~gnawa fusion|diwan
Qraqeb;castanet;x.xx.xx.xx.x
Guembri;oud@-7;0..0.75.7a..
Voices;choir;......c_a_7_
Claps;hands;x..x..x..x..
chaabi|Chaabi|120/6|chaabi|chaabi algerian|chaabi moroccan|aita|andalusi classical|andalusian classical|ma luf|malhun|shaabi maghreb|gharnati|andalusi nubah|reggada|izlan~moroccan|algerian|tunisian|maghreb|morocco|algeria|tunisia|kabyle|north african|libya|rif|mezoued|amazigh music|sanaa|hawzi
Bendir;skin:230/120/.25;o.xx.xo.x.x.
Oud;oud;0.1.4.5.4.1.
Violin;fiddle;7_8_7_5_4_1_
Claps;hands;..x..x..x..x
rai|Raï|104/4|rai|rai n b|pop rai~arabic pop maghreb|rai music
Drum machine;kick;x.....x.x.......
Darbuka;skin:520/170/.14;o..xo.x.o..xo.x.
Synth;reed;c_dfd_c_a_cda_7_
Bass;ebass;0..0..0.a..a..7.
sega|Séga and maloya|126/6|sega|maloya|seggae|santé engagé|moutya|salegy|sega music~mauritian|mauritius|reunion|comorian|malagasy|madagascar|tsapiky|seychelles|hiragasy|mayotte|mgodro|hira gasy|basesa|tsinjaka
Kayamb;shaker;x-xx-x
Ravanne;skin:200/100/.28;o..x.xo..xx.
Triangle;triangle;x..x-x
Guitar;guitar.d;0..0.05..7.7
isicathamiya|African choir|84/2|isicathamiya|mbube|african choral|makwaya|zulu|amahubo|ingoma|african hymn~southern african|xhosa|sotho|famo|eswatini|umngqokolo|lesotho|botswana|namibia|zimdancehall choir
Lead;voice;g_g_h_g_e___....
Choir;choir.d;....0___5_0_7_0_
Low voices;choir@-19;....7___5_0_7_0_
Steps;stomp;x...x.x.
taarab|Taarab|108/4|taarab|taarab music~swahili|tanzanian|kenyan|kenya|tanzania|uganda|zanzibar|ugandan|rwanda|burundi|east african|ngoma|chakacha|kidumbak|luo
Dumbak;skin:480/170/.14;o.xxo.x.
Violins;strings;c_d_e_d_c_a_8_7_
Oud;oud;0.0.7.8.7.5.4.1.
Bass;ebass;0...0.7.8...7...
funana|Funaná|136/4|funana|coladeira|batuque|funana music~cape verdean|cape verde|guinea bissau|tabanka|sao tome|creole
Accordion;accordion;0.4.7.4.5.9.7.2.
Ferrinho;scrape;x-xx
Kick;kick;x...x...
Bass;ebass;0..0..7.5..5..7.
morna|Morna|72/4|morna|morna music~saudade
Guitar;nylon.n;0..0..0.5..7..7.
Violin;fiddle;c_____f_e___b___
Cavaquinho;mandolin.n;..0...0...5...7.
// ---------- Middle East and Central Asia ----------
arabic|Maqsum groove|104/4|maqsum|arabic music|arabic|arabic pop|egyptian|shaabi|tarab|al jeel|belly dance|raqs sharqi|arab music|baladi|egyptian music~arab|mahraganat|egypt|lebanese|syrian|levant|levantine|oriental|palestinian|jordanian|middle eastern|middle east|qasida|muwashshah|classical arabic|iraqi maqam pop|electro chaabi|nubian|coptic pop
Darbuka;skin:520/170/.14;o.x.--x.o.--x.--
Riq;jingle;x-x-x-x-
Oud;oud;0.0145.4578_7.54
Strings;strings.8;0_1_4_5_7_5_4_1_
dabke|Dabke|128/4|dabke|dabke music|dabka~levantine folk|assyrian|kurdish|dabkeh|chobi|halay
Tabl;skin:330/80/.25;o..xo.x.o.xxo.x.
Mijwiz;pipes;0145455_4541010_
Stomps;stomp;x...x...x.....x.
khaliji|Khaliji|104/4|khaliji|khaliji music|gulf|sawt|fijiri|samri|ardah|liwa~saudi|saudi arabian|kuwaiti|bahraini|emirati|yemeni|yemen|omani|kuwait|qatar|bedouin|iraqi|iraq|arabian|hadhrami
Mirwas;skin:360/130/.18;o..o..x.
Claps;hands;x.xx.xx.
Oud;oud;0..1..4.5..4..1.
Violins;strings;7_____8_7__5__4_
turkish|Karşılama 9/8|150/2|karsilama|zeybek|turkish folk|turkish folk music|turku|roman havasi|turkish romani~turkish|anatolian rock|anatolian|turkey|arabesque|arabesk|turkish pop|oyun havasi|fantezi|ashik|asik|turkic|alevi|turkish classical
Darbuka;skin:520/170/.14;o.x.o.xx.
Saz;mandolin@-12;0.1.4.541
Clarinet;reed;c_d_g_hgd
Zills;castanet;x.x.x.x.x
ottoman|Ottoman ensemble|76/4|ottoman classical|ottoman|mehter|sufi|ottoman classical music|sema|fasil|sufi music|mevlevi~janissary|dervish|makam|ottoman military band|zikr|dhikr|turkish makam|ilahi
Ney;flute@-12;7_____8_7_5_4___
Kudüm;skin:170/110/.3;o...x.x.o.x.x...
Oud;oud;0...1.4.5...4.1.
Drone;drone;0_______________
persian|Persian 6/8|112/6|persian|persian pop|iranian|persian music|bandari|iranian pop|reng|persian popular music~iran|tajik|afghan|tajikistan|afghanistan|attan|dari|pashto|kurdistan|persian traditional folk|balochi|luri|gilaki|mazandarani
Tombak;skin:420/150/.15;o.xx.xo.x.xx
Santur;harpsichord;0.1.4.5.4.1.
Violin;fiddle;7_8_7_5_4_5_
Bass;ebass;0..0..5..7..
persian-classical|Persian classical|66/4|persian classical|persian classical music|persian traditional|persian traditional music|iranian classical~dastgah|radif|avaz|mugham|mugam|azerbaijani|azerbaijani mugham|shashmaqam|azerbaijan|uzbek|uyghur|muqam|twelve muqam|maqam|iraqi maqam|meykhana
Kamancheh;fiddle@-12;7_______8_7_5___4_____5_4_1_0___
Tar;oud@12;0.00..1.4.44..5.7.77..8.7.5.4.1.
Drone;drone;0_______________________________
Daf;jingle;o.....x.o...x...
caucasus|Caucasus dance|132/6|lezginka|georgian|armenian|armenian folk|georgian folk|kochari|caucasian|yalli~caucasus|georgia|armenia|chechen|circassian|dagestan|ossetian|abkhaz|rabiz|adyghe|duduk
Doli;skin:380/140/.13;o.xx.xo.xxxx
Accordion;accordion;c.dfgfd.cba.
Duduk;reed@-12;c_____g_____
Claps;hands;x..x..
mizrahi|Mizrahi|112/4|mizrahi|mizrahi music|israeli|mediterranean israeli|yemenite jewish|muzika mizrahit|israeli folk~israel|hora israeli|sephardic|ladino|hebrew|piyyut|jewish|israeli pop
Darbuka;skin:520/170/.14;o.x...x.o...x.x.
Bouzouki;mandolin;0.1.4.5.7_5.4.1.
Strings;strings;c___d___g___d_c_
Bass;ebass;0..0..0.5..5..1.
klezmer|Klezmer|126/4|klezmer|klezmer music|freylekhs|bulgar|yiddish|yiddish folk~hasidic|nigun|niggun|jewish folk|ashkenazi|yiddish theatre|hasidic music
Clarinet;reed@12;0.1.4.5.7.8.7_5.
Accordion;accordion.m;..0...0...5...0.
Bass;upright;0..0..0.5..5..0.
Poyk drum;skin:300/80/.25;o..x..x.
kazakh|Steppe gallop|126/4|kazakh|kazakh music|kyrgyz|kuy|kui|kazakh folk|mongolian|mongolian folk|dombra|turkmen|q pop~central asian|kazakhstan|mongolia|kyrgyzstan|turkmenistan|tatar|bashkir|yakut|siberian|bashkortostan|tatarstan|buryat|altai|kalmyk|nomad|nogai|long song|urtiin duu
Dombra;nylon.5;0.000.003.335.77
Horsehead fiddle;cello;c___a_7_5___7___
Hooves;block;x.xxo.xx
throat-singing|Throat singing|80/4|throat singing|tuvan throat singing|overtone singing|khoomei|tuvan|xoomii|cantu a tenore~overtone|kargyraa|sygyt|tuvan music|vargan|jaw harp|throat
Throat drone;throat@-7;0_______________
Overtones;flute;c___e_g_h_g_e___
Horsehead fiddle;cello;0..0.0.0
Hooves;block;x..xx..x
// ---------- South Asia ----------
hindustani|Hindustani, sixteen-beat teental|176/1|hindustani classical|hindustani classical music|hindustani|raga|raag|khyal|dhrupad|thumri|indian classical|indian classical music|dhamar|tarana|sitar~pakistani classical|tappa|ragas|north indian|pakistani|pakistan|kafi|nepalese|nepal|nepali|sri lankan|baila|bhutan|bhutanese|newa
Tabla;tabla;oooooooooxxxxooo
Sitar;sitar;0.24.67b.976421.
Tanpura;drone.5@-12;0_______________
carnatic|Carnatic, eight-beat adi tala|76/2|carnatic|carnatic music|carnatic classical|kriti|south indian classical|varnam|thillana|kirtanam~tamil|kerala|telugu|kannada|malayalam|south indian|tamil nadu|villu paatu|sopana|karnataka|andhra|tamil folk|konkani|goan
Mridangam;tabla;ox.xoxx-ox-xoxox
Violin;fiddle@-12;0_1_457_8b_c_b87
Hand claps;hands;x.......x...x...
Tanpura;drone.5@-12;0_______________
qawwali|Qawwali|112/4|qawwali|qawwali music|sufi rock|sufiana kalam~hamd|naat|naat khwani|sufi song|islamic|anasheed|nasheed|sindhi|kashmiri|sufiana|muslim|quran
Tabla;tabla;o.xxx.o.o.xxx.x.
Claps;hands;x...x...
Harmonium;accordion;7_7_8_7_5_4_5___
Chorus;choir;........c_a_8_7_
bhangra|Bhangra|100/4s|bhangra|punjabi folk|punjabi|giddha|punjabi pop|uk bhangra|bhangra music~desi|desi hip hop|asian underground|urban desi
Dhol;skin:360/85/.24;o..xx.x.x..xo.x.
Tumbi;banjo@-5;0.0.3.0.5.3.0.a.
Claps;hands;....x.......x...
Bass;ebass;0.....0...0.3...
bollywood|Bollywood|104/4|bollywood|filmi|hindi film|indian pop|indi pop|hindi pop|filmi music|kollywood|tollywood~indian|india|indian music|bhojpuri|marathi|assamese|odia|gujarati|garba|dandiya|lavani|rajasthani|hindi|bihu|south asian|manipuri|geet|bhajan pop
Tabla;tabla;o.xxo.x.o.xxo.xx
Strings;strings;c_d_f_g_j___g_f_
Dholak;skin:400/130/.16;o..x..x.o..x.xx.
Bass;ebass;0..0..0.8..8..a.
bhajan|Bhajan|92/4|bhajan|kirtan|devotional|hindu devotional|shabad|shabad kirtan|gurbani|aarti|abhang|mantra~hindu|vedic|sikh|vedic chant|hare krishna|stotra|devotional song
Harmonium;accordion.d;0___0_5_7___5_0_
Tabla;tabla;o.xx-.o.
Hand cymbals;triangle;x.-.
Voices;choir;7_7_9_7_5_4_2_0_
baul|Baul|116/6|baul|bengali folk|bangladeshi|bhatiali|baul music|rabindra sangeet|nazrul geeti|bengali~bangladesh|bangla|jari|bhawaiya|ghazal|ghazals|folk bengali|kobigaan|lalon
Dotara;mandolin@-12;0.47.97.42.0
Khol;tabla;o.xx.xx.xo.x
Flute;flute@-12;7__9_c____9_
Ektara;sitar@12;0..0..0..0..
// ---------- Southeast Asia and the Pacific ----------
gamelan|Gamelan|96/2|gamelan|javanese gamelan|gamelan music|sundanese gamelan|gamelan degung|gamelan salendro|gamelan jawa|degung|karawitan~javanese|sundanese|indonesian|indonesia|gambang|langgam|campursari|tembang|java|sunda|tembang sunda|gending|wayang|banyumasan|calung|angklung|jaipongan|betawi
Great gong;gong;x...............
Smaller gongs;gong;....-...o...-...
Saron;metal;7.8.7.5.3.5.1.0.
Bonang;metal@12;787875753535101.
Kendang;skin:260/130/.2;..x.-.o...x.oox.
balinese|Balinese gamelan|150/4|balinese gamelan|gamelan gong kebyar|balinese|gamelan angklung|gong kebyar|gamelan semar pegulingan|gamelan beleganjur|gamelan gambuh|legong|gamelan jegog|gamelan selunding|gamelan gender wayang~bali|gamelan bali
Interlocking gangsa;metal@12;0181308137815381
Core melody;metal;0...1...3...7...
Ceng-ceng;cymbals;x-xxx-xx-xx-xxx-
Gong;gong;x...............................
kecak|Kecak|132/4|kecak|kecak dance~vocal percussion|body percussion
Chak voices;hands;x.xx.xx.xx.xx.xx
Second group;block;.x..x..x..x..x..
Leader;voice;c___d___g_____d_
Hum;choir@-12;0_______1_______
dangdut|Dangdut|100/4|dangdut|dangdut koplo|dangdut music|koplo~indonesian pop|pongdut|malay|malaysian|malaysia|joget|zapin|dondang sayang|melayu|orkes melayu|brunei|ghazal melayu|pop sunda|minang|batak|singapore
Tabla kendang;skin:340/110/.25;..x...oo..x..ooo
Flute;flute@-12;c_f_g_f_d_c_a_c_
Guitar;muted.m;..0...0...0...0.
Bass;ebass;0.....0.7...a...
keroncong|Kroncong|84/4|kroncong|keroncong|kroncong music|langgam jawa~moresco|stambul|krontjong
Cak ukulele;mandolin.d;..0...0...5...7.
Cuk ukulele;nylon@12;0.4.7.4.5.9.7.2.
Plucked cello;cello;0.4.7.c.5.9.7.2.
Flute;flute@-12;g___e_c_h___g_e_
kulintang|Kulintang|120/4|kulintang|kulintang music|gong music~filipino|philippine|philippines|kundiman|harana|opm|pinoy|original pilipino music|visayan|igorot|tagalog|borneo|timor|dayak|sabah|sarawak
Kulintang;metal;0.35.7.35.7a.753
Agung;gong;o.....-.o...-...
Dabakan;skin:260/150/.2;x-xxx-xx
thai|Thai ensemble|96/4|thai|piphat|thai classical|thai classical music|mor lam|molam|luk thung|lam|khrueang sai|mahori|phleng phuea chiwit|string thai~thailand|laotian|lao|laos|cambodian|khmer|cambodia|pinpeat|isan|kantrum|burmese|myanmar|saing waing|mahagita|phleng|lam lao|burma|thai pop
Ranat xylophone;mallet;0.2.4.7.9.7.4.2.
Ching cymbals;triangle;-...x...
Khaen;reed.5;0_0_2_0_9_7_4_2_
Drum;skin:300/140/.2;o..xo.xx
polynesian|Pacific log drums|126/4|polynesian|tahitian|cook islands|samoan|tongan|tamure|himene|fijian|maori|haka|micronesian|melanesian~pacific|polynesia|tuvalu|tokelau|kiribati|papua new guinea|new zealand|rapa nui|solomon|vanuatu|oceanian|tuvaluan|oceania|new caledonia|kaneka|hawaii chant|niue|fatele|marshall|palau|guam|chamorro|meke|sasa
Log drum;block;x.xxx.xxo.xxo.xx
Deep drum;skin:120/80/.3;o...o.o.
Choir;choir.d;0___5___7___0___
Claps;hands;x...x...
aboriginal|Didgeridoo and clapsticks|104/2|aboriginal australian|australian aboriginal|indigenous australian|didgeridoo|aboriginal|clan songs|bunggul|wangga|indigenous music of australia~aboriginal rock|torres strait|manikay|australian indigenous|kun borrk
Didgeridoo;didgeridoo;0_0___0_0_0_____
Clapsticks;wood;o.o.
Voice;voice;g_f_e_c_c_c_....
// ---------- East Asia ----------
chinese|Chinese ensemble|88/4|chinese|chinese traditional|guoyue|guqin|guzheng|chinese folk|jiangnan sizhu|chinese music|erhu|silk and bamboo|chinese orchestra|guangdong music|nanguan|shan ge~china|taiwanese|taiwan|cantonese|hakka|tibetan|manchu|c pop folk|zhongguo feng|yayue|xinyao|hong kong|hokkien|chinese classical|shidaiqu|teochew|beiguan|gufeng|narrative chinese|tanci|pingtan
Guzheng;koto;0.2.4.7.9_7.4.2.
Erhu;fiddle@-12;c_____e_g___e_c_
Dizi flute;flute;........c_9_7___
Woodblock;block;x.......
chinese-opera|Chinese opera|132/4|peking opera|beijing opera|chinese opera|cantonese opera|kunqu|huangmei opera|yue opera|sichuan opera|taiwanese opera|huju|qinqiang|pingju|henan opera|luju~xiqu|yuju|teochew opera|puppet
Cymbals;cymbals;x.o.x-x-o...x.x.
Gong;bell;o...o.o...o.o...
Clapper;wood;x.x.x.x.
Jinghu;fiddle;c_e_g_l_j_g_e_c_
japanese|Japanese ensemble|76/4|japanese traditional|koto|shamisen|gagaku|minyo|min yo|sankyoku|jiuta|nagauta|kabuki|noh|shakuhachi|japanese folk|hogaku|kouta|japanese classical|joruri|gidayubushi|traditional japanese~japanese|japan|okinawan|ryukyuan|okinawa|biwa|bushi|uta|ryukyu|shomyo|amami|rokyoku|ondo|kayo|gunka|ainu|shima uta|warabe uta|heikyoku|ryukoka|shigin|sokyoku
Koto;koto;0.1.5.7.8_7.5.1.
Shakuhachi;flute@-12;c_______d_c_8___
Shamisen;banjo@-12;0...0.1.5...7.5.
Small drum;skin:480/300/.12;x.....x.....x.x.
taiko|Taiko|116/4|taiko|kumi daiko|wadaiko|taiko drumming~drum ensemble|matsuri|hayashi
Great drum;skin:85/62/.6;o...o...o..oo...
Shime drum;skin:460/340/.08;x-x-x-x-x-xxx-xx
Bell;bell;x...x...
Shout;voice;............c_..
enka|Enka|88/4|enka|kayokyoku|mood kayo|trot|teuroteu|semi trot~nhac vang|korean trot|japanese pop ballad|showa
Accordion;accordion.n;..0...0...5...7.
Voice;voice;c__f_c_a_8_7____
Strings;strings;0_______5___7___
Bass;ebass;0...7...5...7...
Drums;snare;....x...
korean|Korean janggu rhythm|88/3|korean|pansori|sanjo|minyo korean|korean traditional|samul nori|samulnori|nongak|korean folk|gugak|pungmul|sinawi|korean court~korea|gagok|sijo|aak|hyangak|dangak|jeongak|goryeo|joseon|arirang|north korea|pungmulnori
Janggu;skin:430/115/.22;o..x.xo.xx..
Gayageum;koto@-12;0..5..7.95..
Gong;gong;o...........
Voice;voice;7_____9_7_5_
vietnamese|Vietnamese ensemble|80/4|vietnamese|ca tru|nha nhac|cai luong|quan ho|vietnamese folk|dan bau|cheo|hat tuong|don ca tai tu|vong co|vietnamese traditional~vietnam|nhac|v pop|hat|xam|chau van|ho hue|dan ca|cheo opera|bai choi|tuong
Đàn tranh;koto;0.3.5.7.a_7.5.3.
Đàn bầu;fiddle@-12;c___a_7_5___3_0_
Clapper;wood;x...x.x.
Moon lute;banjo@-12;0.0.5.0.7.5.3.0.
// ---------- Europe ----------
celtic-jig|Celtic jig|116/3|celtic|jig|irish traditional|irish folk|celtic music|irish|slip jig|irish traditional music|celtic folk|irish folk music~celtic|ireland|welsh|wales|cornish|manx|isle of man|cape breton|celtic rock|celtic fusion|irish rebel|morris dance|english folk|sean nos|english country|morris|northumbrian
Fiddle;fiddle@-5;7_97_42_45_4
Bodhrán;skin:200/110/.18;o-xo-x
Flute;flute;0__4__7__9__
Guitar;guitar.d;0..0..5..7..
reel|Reel|112/4|reel|scottish|strathspey|scottish folk|hornpipe|celtic reel|scottish country|scottish country dance|contra dance|square dance|fiddle music|quebecois|french canadian~scotland|scots|gaelic|puirt a beul|mouth|waulking|acadian|maritime|newfoundland|canadian|fiddle|fiddling|folk dance|step dance|ceilidh|canadian folk
Fiddle;fiddle;0_4797420_479c97
Bodhrán;skin:200/110/.18;o-xxo-xx
Guitar;guitar.d;..0...0...5...7.
Feet;stomp;x...x...
bagpipe|Bagpipe march|88/4|bagpipe|pipe band|pibroch|bagpipes|bagad|great highland bagpipe~breton|brittany|kan ha diskan|an dro|asturian|asturias|gaita asturiana|muineira|galician|galicia|fest noz|gavotte bretonne|muniera|alborada|bagad music
Pipes;pipes;0.7_9_7_4_2_0.4_
Drones;drone;0_______________
Snare;snare;x--xx-x-x--xx-xx
Bass drum;kick;x.......
flamenco|Flamenco bulería|216/1|flamenco|bulerias|buleria|solea|alegrias|flamenco music|cante jondo|siguiriyas|nuevo flamenco|soleares|cante flamenco|cantes de|cantinas|cana|martinete|flamenco guitar~flamenco fusion|cante|fandango|fandangos|malaguenas|andalusian|gitano|andalusia|saeta|tarantas|toque|palo flamenco|granaina|cartageneras|farruca
Claps;hands;--x--x-x-x-x
Guitar;nylon.M;5.55.33.11.0
Cajón;skin:360/95/.16;o.xo.x.x.xox
Voice;voice;......5_4_1_0___........
rumba-flamenca|Rumba flamenca|112/4|rumba flamenca|flamenco rumba|rumba catalana|catalan rumba|tangos flamencos|flamenco pop|tientos|sevillanas|gipsy~gypsy flamenco|gitana|flamenco rock|spanish pop
Guitar;nylon.n;0..0..0.a..8..7.
Claps;hands;..x...x...x...x.
Cajón;skin:360/95/.16;o..x..x.o..x.xx.
Voice;voice;c__f_g_f_d_c____
jota|Jota|168/2|jota|jota aragonesa|seguidillas|seguidilla|fandango spanish|jota music~spanish folk|spain|spanish|aragonese|castilian|castile|rondalla|murcian|canarian|canary islands|folia|isa|valencian|mallorcan|balearic|extremadura|leonese|bolero espanol|cantabria|verdiales|ball|pasacalles|tuna|estudiantina|dulzaina|charro
Castanets;castanet;x.xxx.x.x.x.
Bandurria;mandolin;0.4.7.c.7.4.
Guitar;nylon.d;0...0.7...7.
Voice;voice;g_h_g___e_c_
pasodoble|Pasodoble|118/2|pasodoble|paso doble|copla|cuple|tonadilla|zarzuela|copla andaluza~spanish theatre|bullfight|genero chico|zarzuela music|cuplé
Trumpets;brass@-5;0_01454_5_4_1_0_
Castanets;castanet;x.xxx.x.
Low brass;tuba;0.7.0.7.1.8.0.7.
Snare;snare;x.xxx.x.
sardana|Sardana|112/2|sardana|cobla|catalan~catalonia|catalan folk|catalan music|occitan|havanera|goigs|basque|euskal|trikitixa|txalaparta|navarre|zortziko|cant|andorran
Shawm;reed@7;0_2_4_5_7___5_4_
Flabiol pipe;flute;7.9.b.c_9.7.5.4.
Bass;upright;0...7...
Small drum;block;x.xx
fado|Fado|76/4|fado|fado music|fado de coimbra|coimbra fado~portuguese|portugal|cancao|portuguese folk|pimba|cante alentejano|vira|azores|madeira|fado de|chula|corridinho
Portuguese guitar;mandolin;c.f.j.f.e.h.e.b.
Guitar;nylon.n;..0...0...7...7.
Voice;voice;c_____f_e_d_b___
Bass;upright;0...7...7...2...
tarantella|Tarantella|140/3|tarantella|pizzica|tammurriata|southern italian|saltarello|tarantella music~italian folk|italian|sicilian|calabrian|neapolitan|italy|canzone napoletana|canzone|sardinian|sardinia|launeddas|neapolitan song|sicily|trallalero|maltese|malta|stornello|ligurian|venetian|friulian|canto a|apulian
Tambourine;jingle;o-xx-xo-xx-x
Accordion;accordion.n;0..0.07..7.7
Mandolin;mandolin;c.cb.cd.db.b
Bass;upright;0.....7.....
musette|French waltz|176/2|bal musette|musette|chanson|java|chanson francaise|valse musette|french chanson|nouvelle chanson|chanson realiste~french|france|french pop|guinguette|variete|variete francaise|corsican|cabaret francais|belgian|walloon|french folk|bourree|auvergnat|chansonnier|monegasque
Accordion;accordion;g_j_o_n_l_j_h_e_b_a_9_b_
Guitar;nylon.d;..0.0...0.0...7.7...7.7.
Bass;upright;0.....7.....7.....2.....
waltz|Waltz|168/2|waltz|viennese waltz|waltz music|valse|landler|english waltz~austrian|austria|wienerlied|schrammelmusik|vals|slow waltz|boston
Bass;cello;0.....7.....
Chords;strings.M;..0.0...0.0.
Melody;fiddle;g___j_o___n_l___j_h_____
Triangle;triangle;x.....
polka|Polka|122/4|polka|polka music|oompah|schottische|volksmusik|galop|polka czech|chicago style polka|slovenian style polka~german|germany|bavarian|czech|slovenian|slovenia|swiss|switzerland|alpine|volkstumliche|schlager folk|dutch folk|slovak|czechia|bohemian|bavaria|oberkrainer|tyrolean|dechovka|krakowiak|luxembourg|biermusik|austropop folk
Accordion;accordion;c.e.g.e.h.g.e_..
Tuba;tuba;0...7...7...2...
Offbeat;accordion.d;..0...0...7...7.
Snare;snare;..x...x.
yodel|Yodel|104/3|yodeling|yodel|jodel|yodeling music|naturjodel~alphorn|alpine folk|juuz
Yodel;voice;c_g_l_j_g_e_
Zither;harp;0..4..7..4..
Bass;upright;0.....7.....
mazurka|Mazurka|150/2|mazurka|polonaise|kujawiak|oberek|polish folk|minuet|varsovienne|menuet~polish|poland|goral|disco polo folk|lithuanian|lithuania|latvian|latvia|estonian|estonia|baltic|sutartines|daina|kashubian|silesian|belarusian|belarus
Fiddle;fiddle;c_ce_g_h_g_e
Bass;cello;0...7.5...7.
Drum;skin:250/90/.2;x...o.
nordic|Nordic polska|108/3|nordic folk|polska|hambo|swedish folk|norwegian folk|scandinavian folk|nordic folk music|springar|halling|slatt|gammaldans|spelmansmusik~swedish|norwegian|danish|nordic|finnish|scandinavian|sweden|norway|denmark|finland|iceland|icelandic|faroese|nyckelharpa|hardanger|kulning|viking|scandinavia|finnish folk|humppa|rimur|visor|swedish ballad|kantele|karelian|runo|finno
Nyckelharpa;fiddle;0_37_52_3__b_0_7__
Drone strings;drone.5;0_________________
Foot;stomp;x.....x..
Low fiddle;cello;0__..7__.
yoik|Yoik|96/4|yoik|joik|luohti|sami|sami music~sapmi|inuit throat singing|katajjaq|greenland|greenlandic|nenets|leudd|vuolle
Voice;voice;0_7_9_7_c___9_7_
Frame drum;skin:140/90/.35;o..x..x.
Drone;drone;0_______________
rebetiko|Rebetiko, nine-beat zeibekiko|84/2|rebetiko|rebetika|zeibekiko|laiko|laika|entekhno|entechno~greek|greece|greek folk|cretan|crete|cypriot|cyprus|greek pop|skyladiko|pontic|nisiotika|smyrneika|hellenic
Bouzouki;mandolin;0.1.4.5.7.5.4.1.0.
Baglama;banjo.m;..0.0...0.0...0.0.
Bass;upright;0...0...5...7...0.
Drum;skin:300/100/.22;o.x.o.x.o.x.o.x.x.
balkan-brass|Balkan brass|132/4|balkan brass|balkan brass band|cocek|balkan|romani|gypsy|gypsy music|kolo|turbo folk|balkan music|novokomponovana|manele~serbian|serbia|macedonian|bosnian|bosnia|croatian|croatia|yugoslav|sevdalinka|starogradska|tamburitza|montenegrin|albanian|albania|kosovo|narodna|roma|gypsy punk|sevdah|dalmatian|klapa|north macedonia|tallava|yugoslavia|chalga pop|ganga|bosnian root|izvorna
Trumpets;brass@-5;0.1.4.5_7.5.4.1.
Tubas;tuba;0..0..0.5..5..7.
Horns;brass.m@-5;..0..0.0..5..7.7
Tapan;skin:380/80/.22;o.xx.xo.o.xx.xx.
bulgarian|Bulgarian 7/8|220/1|bulgarian|bulgarian folk|rachenitsa|chalga|pop folk|horo|bulgarian music|ruchenitsa~bulgaria|thracian|kopanitsa|oro|pirin|macedonian folk|thrace
Tupan;skin:380/80/.22;oxoxoxx
Gaida;pipes;0_2_352
Tambura;mandolin.n;0.0.0.0
Kaval;flute@-12;7_5_3_2
romanian|Hora|126/4|hora|sarba|romanian|romanian folk|lautareasca|muzica lautareasca|doina|muzica populara|geampara~romania|moldovan|moldova|transylvanian|etno|colinde
Cimbalom;harpsichord;0.4.7.4.5.9.7.4.
Violin;fiddle;g_h_j_g_e_h_g_e_
Pan flute;flute;c___e_g_________
Bass;upright;0...7...5...7...
csardas|Csárdás|108/4|csardas|verbunkos|hungarian|hungarian folk|magyar nota|tanchaz|hungarian folk music~hungary|legenyes|hungarian gypsy
Violin;fiddle@-5;c_efgfecd_cbc___
Viola offbeats;strings.m;..0...0...5...7.
Cimbalom;harpsichord;c.g.c.g.h.c.j.b.
Bass;upright;0...0...5...7...
russian|Russian folk|120/4|russian folk|russian|chastushka|kalinka|chastushki|russian folk music|balalaika|troika|barynya|kamarinskaya~russia|soviet|ukrainian|ukraine|slavic|cossack|blatnaya|russian chanson|kozachok|hopak|kobzar|duma|estrada|russian romance|soviet union|vkhutemas|ukrainian folk|trepak
Balalaika;mandolin.n;0.000.007.777.77
Accordion;accordion;c_b_c_d_f_d_c___
Bass;upright;0...7...7...2...
Claps;hands;....x...
polyphony|Folk polyphony|66/2|polyphonic song|polyphony|iso polyphony|bulgarian women s choir|georgian polyphony|ganga song|polyphonic singing|albanian polyphony|corsican polyphony~polyphonic|canto a tenore|multipart|iso|polyphonic chant|epirus|paghjella
Upper voice;voice;c___d_c_a___c___
Second voice;voice@-5;c_____c_f_______
Drone voices;choir;0_______________
schlager|Schlager|128/4|schlager|schlager music|volkstumlicher schlager|levenslied|discofox|austropop|palingsound|dansband|dansbandsmusik|iskelma~dutch|netherlands|flemish|smartlap|dansktop|disco polo|german pop|tallinn|belgium|carnaval dutch|neue deutsche welle schlager|eurovision
Kick;kick;x...x...
Clap;clap;....x...
Accordion;accordion;g_g_j_g_e_h_g_e_
Bass;ebass;0.0.7.7.5.5.7.7.
// ---------- classical, sacred and stage ----------
opera|Opera orchestra|88/4|opera|grand opera|opera seria|opera buffa|italian opera|verismo|romantic opera|bel canto|singspiel|french opera|german opera|chamber opera|music drama~operatic|aria|recitative|tragedie|opera comique|pasticcio|intermezzo|melodrama|dramma giocoso|dramma|monodrama|libretto|operatic pop|opera ballet|comedie ballet
Soprano;voice@7;c_____e_g___h_g_e_____d_c_______
String tremolo;tremolo.d;0_______________5_______7___0___
Timpani;timpani;0.......0.......5.......7.7.0...
Low strings;cello;0_______7_______5_______7___0___
Brass;brass.d;........................7___0___
orchestral|Orchestra|104/2|orchestral|symphony|symphonic|classical music|classical|western classical music|romantic music|concerto|overture|orchestra|symphonic music|classical period|symphonic poem|tone poem|ballet|romanticism|sinfonia~orchestral pop|suite|divertimento|incidental music|classical crossover|art music|sinfonietta|symphonic band|scherzo|rhapsody|orchestral song|light music|ballet music|serious music|european classical|classical era|programme music
Violins;strings;c___e_g_l___j_h_g___h_g_e_d_c___
Cellos;cello;0_7_4_7_5_9_c_9_7_b_7_5_0_4_7_4_
Horns;brass.d;0_______5_______7_______0_______
Timpani;timpani;0.......0.......7.....7.0.......
chamber|String quartet|108/4|chamber music|string quartet|chamber|quartet|quintet|serenade|piano trio|divertimento chamber|string trio|galant|galant music|string ensemble~trio|chamber pop|baroque pop|sextet|octet|duet|cassation|sonata|consort
First violin;strings@7;c_e_g___f_e_d___
Second violin;strings;4.4.4.4.5.5.5.5.
Viola;strings@-7;7.7.7.7.7.7.7.7.
Cello;cello;0___4___7___7___
baroque|Baroque ensemble|92/4|baroque|baroque music|fugue|concerto grosso|baroque suite|trio sonata|toccata|chaconne|passacaglia|early baroque|invention|baroque concerto~oratorio|passion|partita|canon|chorale prelude|gigue|sarabande|courante|allemande|gavotte|bourree baroque|stylus|tiento|ricercar|bach|cantata|ricercare|basso|ground
Violin;fiddle@-5;0_gec_gec_hfc_hf
Harpsichord;harpsichord;0c4c7c4c0c5c9c5c
Cello;cello;0_4_7_4_0_5_9_5_
Oboe;reed;c_______h___g_e_
solo-piano|Piano nocturne|72/4|nocturne|piano|solo piano|etude|prelude|impromptu|barcarolle|piano music|contemporary piano|lied|art song|keyboard|kunstlied|bagatelle|mélodie~piano rock|piano sonata|new classical piano|romance|albumblatt|berceuse piano|ballade|song cycle|lieder|melodie|art songs|capriccio|humoresque|nocturnes
Left hand;piano@-24;0.7.c.g.5.c.h.c.
Right hand;piano@7;c_______a_9_7___
impressionist-classical|Impressionism|63/4|impressionist classical|impressionism|impressionist music|impressionism in music~modern classical|neoclassical|new weird|neo classical|contemporary classical
Harp;harp;02468acegecfa864
Flute;flute;c_______e_c_a_8_
Strings;pad.M7;0_______________
Piano;piano.sus;0.......a.......
*minimalism|Minimalism|160/4|minimalism|minimal music|minimalist|process music|postminimalism|totalism~systems|minimalist music
Mallets;mallet;0.7.4.7.c.7.
Second mallets;mallet@12;4.7.c.7.
Organ;organ;0_______________________
Strings;strings;7_______________________
modernist|Modernism|76/4|twentieth century classical|modernism|serialism|twelve tone|atonal|expressionism|expressionist|neue musik|avant garde|avant garde music|contemporary classical music|spectral|microtonal|atonality|experimental|experimental music|20th century classical|modernist~contemporary|new music|aleatoric|new complexity|futurism|art punk|musical expressionism|stochastic|indeterminacy|fluxus|modern|21st century|lowercase|sound art|post minimal
Violin;fiddle;0_...d__....6___.b_....3__....8_
Piano;piano.sus;....1.......7..b......2.....a...
Percussion;cymbals;..o........-....x.......o....-..
Low strings;cello;6_______....1____......9_____...
choral|Choir|72/2|choral|choir|chorus|mass|motet|hymn|choral music|requiem|anthem|chorale|hymns|sacred music|a cappella choir|te deum|part song|madrigal|magnificat|hymnody|psalmody|psalm|stabat mater|vespers|liturgical~liturgical music|liturgy|church|catholic|orthodox|protestant|lutheran|anglican|evangelical|sacred|religious|choral symphony|church music|national anthem|catholic liturgical|shape note|sacred harp|canticle|credo|glee|christian hymn|christian liturgical|vocal|singing|carols|kyrie|gloria|litany|hymnal|taize
Sopranos;choir@5;7_7_9_7_c___b___9_7_5_4_2___0___
Altos and tenors;choir.d;0___5___0___7___5___0___7___0___
Basses;choir@-19;c___5___0___7___5___0___7___0___
chant|Plainchant|60/2|gregorian chant|plainchant|plainsong|chant|byzantine|byzantine music|byzantine chant|ambrosian chant|old roman chant|znamenny chant|mozarabic chant|gallican chant|coptic|syriac chant|liturgical chant|gregorian|religious chant|organum~cantillation|buddhist chant|hazzanut|conductus|syriac|zema|trope|sequence|canto gregoriano|recitation|prayer|tone|incantation|jewish prayer|call to prayer|sarum
Chant;choir;0_2_3_5_3_2_3___5_7_5_3_2_0_0___
Drone;drone;0_______________________________
buddhist|Buddhist chant|66/2|buddhist|buddhist music|tibetan buddhist|zen|tibetan buddhist chant|honkyoku|shomyo chant~tibet|tibetan music|bon|meditation|temple|taoist|confucian|ritual|shamanic|shamanism|shaman
Low chant;throat@-7;0_0_0_0_0_0_0___
Singing bowl;metal;c...............................
Wooden fish;block;o.
Bell;bells;0...............
medieval|Medieval dance|116/3|medieval|medieval music|estampie|minnesang|trouvere|troubadour medieval|ars nova|medieval dance|cantiga|ars antiqua|bardcore|medieval folk|ballata~medieval metal|minstrel|meistersinger|rondeau|virelai|lauda|ancient|ancient greek|ancient music|mesopotamian|cantigas|crusade|goliard|neo medieval|ars subtilior|trecento
Shawm;reed;0_35_7a_75_3
Hurdy-gurdy;drone.5;0___________
Tabor;skin:280/140/.18;o..x.xo..xx.
Lute;oud;0..7..5..7..
renaissance|Renaissance dance|100/4|renaissance|renaissance music|pavane|galliard|lute song|early music|villancico|saltarello renaissance|branle|consort music|frottola|chanson renaissance|villanella~lute|ayre|ensalada|balletto|canzona|tudor|elizabethan|lute music|basse danse|villanesca|intermedio|vihuela|romance spanish
Recorder;flute;0_3_5_7_8_7_5_3_
Lute;oud;0.7.c.7.8.f.7.b.
Viol;cello;0_______8___7___
Tabor;skin:280/140/.18;o...x.x.
march|March|116/2|march|military march|military music|marching band|marches|martial music|fife and drum|military band|marching|drum and bugle corps|funeral march|drum corps|brass band music|marcha~patriotic|national|bugle|fanfare|military|war|wind band|concert band|circus|brass|regimental|revolutionary|partisan|anthems|battle|communist|propaganda|procession|processional marches|football chant
Brass;brass@-5;0_4_7___7_9_7___5_4_2_7_4_2_0___
Low brass;tuba;0.7.0.7.5.0.7.2.0.7.0.7.7.2.0...
Snare;snare;x.xxx.x.
Bass drum;kick;x.x.
operetta|Musical theatre|128/4|musical theatre|musical|operetta|show tune|broadway|show tunes|musical theater|cabaret|vaudeville|music hall|burlesque|revue|tin pan alley|traditional pop|savoy opera|torch song|great american songbook~theatre|dark cabaret|standard|standards|comedy|novelty|comedy music|showtune|crooner|ballad opera|stage|novelty song|parody|theater|pantomime|comic|minstrel show|variety|kleinkunst|electro swing
Piano;piano.d;..0...0...9...9...2...2...7...7.
Bass;upright;0...7...9...4...2...9...7...2...
Brass;brass;c_e_g_____g.h.g_h_g_f_____d_b___
Snare;brush;x.x-
film-score|Film score|92/4|film score|soundtrack|film music|film soundtrack|epic music|trailer music|television music|video game music|cinematic music|movie soundtrack|score~musical film|video game|anime|library music|production music|game|film|theme|game music|theme music|tv|anison|television
Strings;strings.n;0_______8_______3_______a_______
Pulse;pizzicato;0.0.7.0.0.8.7.0.
Low drums;skin:85/62/.5;o.....o.....o.o.
Horns;brass;c_______j_______h_______f_e_____
// ---------- pop ----------
pop|Pop|116/4|pop|pop music|contemporary pop|teen pop|adult contemporary|top 40|mainstream|power ballad pop|pop rock|soft rock|latin pop|art pop|vocal pop|adult hits~europop pop|bubblegum pop|pop folk pop|mandopop|cantopop|j pop|k pop|sophisti pop|indian pop pop|popular|hit|idol|worldbeat|kei|world|world music|yacht rock|hot adult|contemporary christian pop|pop soul|popular music
Kick;kick;x.....x.x.......
Clap;clap;....x...
Keys;piano.d;0..0..0.7..7..7.9..9..9.5..5..5.
Bass;ebass;0..0..0.7..7..7.9..9..9.5..5..5.
Hats;hat;x.x.
pop-ballad|Ballad|70/4|sentimental ballad|power ballad|pop ballad|slow jam|rock ballad|torch~ballad pop|balada|latin ballad|balada romantica|love song|soft|kayo ballad|love|elegy|korean ballad|lament|ballad music
Piano;piano.d;0.0.0.0.7.7.7.7.9.9.9.9.5.5.5.5.
Strings;strings;g_______b_______c_______9_______
Snare;snare;........x.......
Bass;ebass;0_______7_______9_______5_______
j-pop|J-pop|164/4|j pop|j rock|anime song|kawaii future|shibuya kei|visual kei|akishibu kei|vocaloid|idol pop|denpa~anison pop|japanese rock|picopop|touhou|japanese pop
Kick;kick;x...x...
Snare;snare;....x...
Piano;piano.d;5..5..5.7..7..7.4..4..4.9..9..9.
Bass;ebass;5.5.5.5.7.7.7.7.4.4.4.4.9.9.9.9.
Lead;lead;c.e.g_e.d.b.7_..g.e.b_g.c.9.7_..
k-pop|K-pop|122/4|k pop|korean pop|t pop|kpop|girl group|boy band|p pop
Kick;kick;x...x...x...x..x
Clap;clap;....x.......x...
Bass;bass;0.0..0.08.8..a.a
Synth;stab.n;0..0..0.8..8..a.
Hats;hat;..x...x...x...xx
city-pop|City pop|108/4|city pop|sophisti pop|yacht rock|aor west coast|j fusion~light mellow|kankyo ongaku|new music japanese
Bass;slap;5.5..c.54.4..b.4
Electric piano;epiano.M7;5__..5..4__..4..
Guitar;muted.M;..0.0..0..0.0..0
Kick;kick;x...x...
Clap;clap;....x...
hyperpop|Hyperpop|168/4|hyperpop|pc music|bubblegum bass~nightcore|glitch pop|scenecore|hexd|sped up
Kick;kick;x...x...x...x...
Clap;clap;....x.......x.......x.......x.......x.......x.......x.......x..x
Snare;crack;....x.......x...
Open hat;hat;..o...o...o...o.
Hats;tick;x.x.x.x.x.x.x.x.x.x.q.q.x.x.x.x.
Bass;bass;..8_..8_..8_..8_..a_..a_..a_..a_..0_..0_..0_..0_..3_..3_..3_..3_
Chords;supersaw.n;8_.8_.8_..8_.8_.a_.a_.a_..a_.a_.0_.0_.0_..0_.0_.3_.3_.3_..3_.3_.
Bright synth;square@12;j.f.c.f.j.m.j.f.h.e.a.e.h.m.h.e.j.f.c.f.j.o.m.j.m.j.f.j.q.o.m.j.
digicore|Digicore|172/4|digicore|glitchcore|robloxcore~digi core
Kick;kick;x.....x.....x.......x.....x.....
Clap;clap;........x...............x...............x...............x...x...
Accent snare;snare;..-...........-.-.-.............
Hats;hat;x.x.o.x.x.x.x.x.x.x.o.x.x.x.xxx.x.x.o.x.x.x.x.xxx.x.o.x.xxx.xxxx
808;dirt808;0_____3_____8_______8_____a_____
Chords;supersaw.n@-12;0_____3_____8_____________a_____
Pluck;pluck;j..m..r..o..m..k..m.k..m..q.m.j.
Square lead;square@-12;o.....r.....q.o.j.......m.......o.....r.....t.r.q.......m.......
jerk|Jerk|173/4|jerk|new jerk|jerk rap
Snare;snare;x.....x.....x.....x.x.....x...x.
Kick;kick;x.....x.....x.......x.....x.....
Clap;clap;........x...............x...............x.......x.......x...x...
Open hat;hat;......o.....o.....o.....o.......
Chant;voice;....j...
808;808;0_________________..0___________8_____3_____________a___________
Hazy synth;pad.n;0_______________________________8_____3_____________a___________
Bells;bells@-12;o...j.m...o.r...q...m.j...m.....o...k.m...j.h...j...m.h...f.....
sigilkore|Sigilkore|150/4|sigilkore
Kick;kick;x.....x.....x.......x.......x...
Clap;clap;........x.......
Accent snare;snare;..................x...........x...................x.............
Hats;tick;x...xxx.....x.....x.xxx...x.x...x.x...x.....x.x.r.r.q...x...xxx.
Percussion;rim;..x..........x......................x............x....x.........
808;dirt808;0_____0_____8_______8_______7___0_____0_____3_______3_______2___
Wide synth;supersaw.5@-12;0___________8___________________0___________3___________________
Dark bells;metal@12;c..d..j.....f...c..d..k...j.....c..d..j.....m...k..j..f...d.....
krushclub|Krushclub|145/4|krushclub|krush club
Kick;kick;x...x...x..x..x.x...x...x..x..x.
Clap;clap;....x.......x.......x.......x.xr
Hats;tick;..x...x...x...x...x...x...x...rr
808;dirt808;0_______0__0__0_8_______a__a__a_
Crushed synth;square;c.c.f.c.j.c.f.e.c.c.f.c.k.j.h.e.
dariacore|Dariacore|175/4|dariacore
Kick;kick;x...x...x...x...x...x...x..x..x.
Break snare;crack;....x..-.-..x..-....x..-.x..x.rr
Hats;tick;x.xxx.x.x.xxx.x.x.xxx.x.x.r.x.rr
808;dirt808;8_______a_______0_______3___2___
Chords;supersaw.n;8__8__8_a__a__a_0__0__0_3__3__3_
Chopped lead;pluck@12;c.cf..j.a.ae..h.c.cf..j.m.jf..e.
*synth-pop|Synth-pop||synth pop|synthpop|electropop|new romantic|dance rock|futurepop|electronic pop|techno pop|neue deutsche welle|indietronica|minimal synth~electro pop|dance pop synth|synth|folktronica|electronic rock|synth punk|electroclash|alternative dance|new pop|synth rock|electronic body pop
Synth bass;bass;0.0.0.0.8.8.a.a.
Synth;lead;c_f_j___h_f_e___
dance-pop|Dance-pop|124/4|dance pop|eurodance|europop|euro disco|latin house pop|freestyle|bubblegum dance|dance music|club dance music|party music|electronic dance pop|hi nrg|eurobeat|italo dance~club|hands up|latin freestyle|vocal dance|commercial dance|electronic dance|party|euro|edm|electronic dance music|dance electronic|new beat pop|ballroom|vogue
Kick;kick;x...x...
Clap;clap;....x...
Hats;hat;..o.
Synth;stab.n;0..0..0.8..8..a.
Bass;bass;..0...0...8...a.
// ---------- electronic ----------
*disco|Disco||disco|disco music|nu disco|euro disco classic|post disco|philly soul~cosmic disco|space disco|disco house disco|philadelphia soul|boogie disco|hustle|roller disco
Octave bass;ebass;0.c.0.c.5.h.3.f.
Strings;strings.m7;0_______5___3___
Guitar;muted.m7;..00..00..55..33
italo-disco|Italo disco|118/4|italo disco|italo|spacesynth|synthwave|outrun|retrowave|dreamwave|hi nrg synth~darksynth|retro|80s
Kick;kick;x...x...
Snare;snare;....x...
Synth bass;bass;00c000c088k0aama
Lead;lead;c___f_j_____h_f_
Hats;hat;..x.
*house|House||house|house music|chicago house|deep house|garage house|french house|tropical house|tech house|progressive house|electro house|funky house|italo house|disco house|big room house|bass house|slap house|latin house|afro house|future house~hip house|ghetto house|piano house|balearic|club house|outsider house|organic house|microhouse|big room|dutch house|melbourne bounce|complextro|fidget house|balearic beat
Bass;bass;..0..0...3..0.a.
Organ stabs;organ.m7;..0..0......3..0
*techno|Techno||techno|detroit techno|minimal techno|dub techno|hard techno|tech trance|ambient techno|schranz|industrial techno|melodic techno|bleep techno|minimal~hardgroove|electronic|tekno|free tekno|electronica techno|raw|acid techno techno|electronic music
Low pulse;sub;..0...0...0...0.
Synth stab;stab.m7;...0......0.....
acid|Acid house|124/4|acid house|acid|acid techno|acid trance|acid breaks
303;acid;0.c00f0.a0c.0d0c
Kick;kick;x...x...
Clap;clap;....x...
Hats;hat;..o.
trance|Trance|138/4|trance|trance music|uplifting trance|progressive trance|vocal trance|eurotrance|epic trance|dream trance|hard trance|balearic trance~dream house|nitzhonot|trancecore
Kick;kick;x...x...
Rolling bass;bass;.000.000.888.aaa
Arpeggio;arp;c.jof.joc.jof.jo
Hats;hat;..o.
Pad;pad.n;0_______8___a___
psytrance|Psytrance|145/4|psytrance|goa trance|psychedelic trance|full on|dark psytrance|psybient|suomisaundi|forest psytrance|darkpsy|goa~hi tech|psydub|psybreaks|psychedelic techno|psychill
Kick;kick;x...
Bass;bass;.000
Acid line;acid@19;0.1.0.7.0.8.1.0.
Hats;hat;..x.
hardstyle|Hardstyle and gabber|155/4|hardstyle|gabber|hardcore techno|happy hardcore|rawstyle|jumpstyle|uk hardcore|mainstream hardcore|frenchcore|hardcore electronic|speedcore|hard house|makina|bouncy techno|terrorcore~hard dance|hard nrg|donk|bounce uk|doomcore|early hardcore|nu style|hardcore breaks|euphoric|uptempo|lento violento|scouse house|splittercore|rave
Distorted kick;kick;x...x...
Kick tail;chug;.00..00..00..33.
Lead;lead;c..f..j.h..f..a.
Clap;clap;....x...
*jungle|Jungle||jungle|jungle music|ragga jungle|breakbeat hardcore|hardcore jungle|darkcore~oldschool jungle|rave jungle|breakcore|drumfunk|hardcore rave
Sub bass;sub;0_____3_____5___
dnb|Drum and bass|174/4|drum and bass|drum n bass|liquid drum and bass|neurofunk|techstep|jump up|liquid funk|darkstep|hardstep|atmospheric drum and bass|drumstep|liquid|dnb~halftime|jazzstep|sambass|drum bass|crossbreed|skullstep|autonomic|trancestep|intelligent drum and bass
Kick;kick;x.........x.....
Snare;snare;....x..-.-..x..-
Hats;hat;x.x.
Bass;wobble;0_____0_3___a___
breakbeat|Breakbeat|130/4|breakbeat|breaks|big beat|nu skool breaks|florida breaks|progressive breaks|electro breaks|broken beat|baltimore club|breakstep~chemical breaks|beats|bmore|breakdance|nu breaks|miami breaks|future jazz
Kick;kick;x.x.......x.....
Snare;snare;....x..x.x..x..x
Hats;hat;x.x.
Bass;bass;0..0..3.....0.a.
*dubstep|Dubstep||dubstep|brostep|future garage dubstep|riddim|post dubstep|chillstep|melodic dubstep|tearout~wonky|purple sound|bass music|uk bass|deathstep|bass
Wobble bass;wobble;0_______3___1___
*uk-garage|UK garage||uk garage|2 step garage|2 step|speed garage|bassline|uk funky|future garage|garage uk|two step~garage house uk|4x4|breakstep garage|uk
Bass;sub;0.....0...3..5..
Chords;epiano.m7;...0..0....5..5.
*electro|Electro||electro|electro music|miami bass|electro hop|ghettotech|latin freestyle electro|electro bass|techno bass~booty bass|ghetto tech|freestyle electro|robot|bass music miami
Bass;bass;0..0..c.0..3..a.
Vocoder synth;lead.m;0___....3___a___
jersey-club|Jersey club|138/4|jersey club|philly club|jersey drill|club music|new jersey club~east coast club|jersey
Kick;kick;x...x...x..x..x.
Clap;clap;....x.......x...
Bed squeak;block;..x...x...x...x.
Chords;epiano.m7;0_____0_5_____3_
footwork|Footwork|160/4|footwork|juke|chicago footwork|juke house|juke music~teklife|footwork jungle
Kick;kick;x..x..x...x..x..
Clap;clap;............x...
Hats;hat;..x...x...x...xx
Sub;sub;0..0..0...3..5..
Vocal chop;voice;c.c...c...f.c...
future-bass|Future bass|150/4|future bass|kawaii future bass|chill trap|wave music|electronic trap|hybrid trap|trap edm music|melodic bass~festival trap|color bass|future|chillsynth|chill bass
Synth chords;lead.M7;5.55.5.57.77.7.7
Kick;kick;x.....x...x.....
Snare;snare;........x.......
Sub;sub;5_______7_______
ebm|EBM|126/4|electronic body music|ebm|new beat|industrial dance|aggrotech|dark electro|electro industrial|futurepop dark|industrial music dance~cybergoth|body music|dark disco|hellektro|industrial hip hop
Kick;kick;x...x...
Snare;snare;....x...
Sequencer bass;bass;0.000.0c0.000.3a
Metal hit;cymbals;......x.......o.
industrial|Industrial|108/4|industrial|industrial music|power electronics|death industrial|martial industrial|rhythmic noise|power noise|dark industrial~industrial folk|post industrial|deconstructed club|ritual industrial|industrial ambient
Metal;cymbals;x...o..xx...o.x.
Kick;kick;x..x..x.x..x....
Noise;noise;x.......x...x...
Drone;power@-5;0_______________
noise-music|Noise|60/4|noise|noise music|harsh noise|japanoise|harsh noise wall|danger music~drone noise|harsh|glitch noise|static|onkyo|wall
Harsh noise;noise;xxxxxxxx
Static;hat;o-o-oo-o
Feedback;power@4;0_1_______6_____
Rumble;sub@-5;0_______________
*idm|IDM|124/4|idm|intelligent dance music|glitch|electronica|braindance|glitch music|microsound|clicks and cuts|experimental electronic~leftfield|drill n bass|digital hardcore|experimental techno|algorave|leftfield bass|digital
Kick;kick;x..x...x..x...x.
Clicks;rim;..x.x-.-x.-x.--x
Snare;snare;....x..-....x.--
Keys;bells@-12;c...j..e....g.b.
Bass;sub@-5;0__..0..a__..5..
ambient|Ambient|60/4|ambient|ambient music|dark ambient|space music|space ambient|new age|new age music|drone|drone music|dungeon synth|berlin school|environmental music|healing music|illbient~progressive electronic|space|chill out|isolationism|ritual ambient|ambient noise|atmospheric|nature|field recording|soundscape|relaxation|healing|muzak|binaural|wellness|environmental
Pad;pad.M7;0_______________5_______________
Low drone;drone@-12;0_______________________________
Glass tones;glass;c.......j.......e.......l...g...
*ambient-house|Ambient house||ambient house|chill out music|chill out
Pad;pad.M7;0_______________5_______________
Bass;sub;0_____0_....5___
downtempo|Downtempo|92/4s|downtempo|chillout|nu jazz|chill|chillwave downtempo|electronic lounge|chill house|downtempo music~chill music|lounge electronic|trip|ethnic electronica|world fusion|global fusion|ethnic
Kick;kick;x......x..x.....
Rim;rim;....x.......x...
Shaker;shaker;x-x-
Keys;epiano.m7;0_____..5_____..
Bass;ebass;0..0..3.5..5..7.
*chillwave|Chillwave||chillwave|glo fi
Synth;pad.M7;5_______4_______
Bass;bass;5.5..5..4.4..4..
*vaporwave|Vaporwave|72/4|vaporwave|mallsoft|future funk slow|broken transmission|late night lo fi|signalwave|utopian virtual|eccojams|slushwave~barber beats|simpsonwave|vaportrap|hardvapour|vaporhop|vapornoise|dreampunk|hushwave|vapor
Slowed kick;kick;x.....x.x.......
Gated snare;snare;....x.......x...
Hats;hat;x.x.
Electric piano;epiano.M7@-3;5_______4_______
Sax;sax@-3;g_____e_c___b___
Bass;ebass@-3;5..5..5.4..4..4.
future-funk|Future funk|122/4|future funk|french touch|filter house
Kick;kick;x...x...
Clap;clap;....x...
Slap bass;slap;5.5..h.54.4..g.4
Chopped strings;strings.M7;5_5.5_..4_4.4_4_
chiptune|Chiptune|140/4|chiptune|chip music|bitpop|8 bit|1 bit music|8 bit music|skweee|chiptune music~nintendo|16 bit|demoscene|game boy|tracker|bit
Square lead;square@12;c.g.j.g.f.j.o.j.
Square bass;square@-24;0.0.c.0.8.8.a.a.
Noise snare;snare;....x...
Noise hats;hat;x.x.
musique-concrete|Musique concrète|66/4|musique concrete|electroacoustic|tape music|acousmatic|electroacoustic music|sound collage|live electronics|computer music|field recordings|electroacoustic improvisation~plunderphonics|acousmatic music|sound design|sampling|collage|sound effects|sound poetry|turntable|mashup|live coding|tape|audio
Tape noises;noise;x....-...x..-...x.-....
Reversed hits;scratch;....x........o.....x...
Metal;metal@-12;0......8..........1....
Slow tones;glass@-24;..c_______......7______
spoken-word|Spoken word|84/4|spoken word|poetry|jazz poetry reading|audiobook|poetry reading|speech|radio drama|recitation poetry|slam poetry~storytelling|spoken|audio drama|radio|asmr|podcast|poem|stand up comedy|poetic|narration
Speaking voice;voice@-7;7.75.7.4.77..5..7.9.7.5.4.......
Bass;upright;0...3...5...7...
Snaps;wood;....o...
`;

// Places and peoples that point to a style when the genre's name says nothing else.
const PLACES = `son-cubano:cuba,cubana,cubano
cumbia:central america,guatemala,guatemalan,el salvador,nicaragua,costa rica,salvadoran,colombia,colombiana,colombiano,panama,panamanian,ecuador,ecuatoriana
huayno:peru,peruana,peruano,bolivia,boliviana,andes,andina
joropo:venezuela,venezolana,venezolano
chacarera:chamame,chamarrita,chile,chilena,chileno,argentina,argentino,paraguay,paraguayan,guarania
candombe:uruguaya,uruguayo,rioplatense
tango:bandoneon
bossa-nova:brazil,brasileira,brasileiro
reggae:jamaica,jamaican,rastafari
merengue:dominican republic,dominicana,dominicano
gwo-ka:puerto rico,puerto rican,guadeloupe,martinique,belize,honduras,garinagu,suriname,surinamese,kaseko,maroon,dominica,saint lucia,grenada,curacao,aruba,bonaire,antillean,west indies,caribbean
calypso:trinidad and tobago,barbados,bahamas,virgin islands,guyana,guyanese,antigua,bermuda
zouk:haiti,french guiana,creole haitian
ranchera:mexicana,mexicano
mbira:mozambique,mozambican,marrabenta,chopi,tonga people,nsenga,bemba,kalindula
djembe:kabye,hill tribe africa,nigeria hausa,hausa,ashanti,akan,ewe,dagomba,mossi,baoule,bambara,malinke,dinka,nuer,zande,chad,burkina faso,ivorian,ivory coast,ivoirien,guinean,beninese,togolese,vodun,liberia,cote d ivoire,africa,african traditional
highlife:nigeria,hausa pop,ibibio,edo,tiv
soukous:cameroonian,gabon,gabonese,congo,democratic republic of the congo,angola,angolan,equatorial guinea,central african republic,bamileke,beti,luba,kongo
taarab:odi pop,ethnic groups in tanzania,comoros,acholi,buganda,kikuyu,kalenjin,luhya,kamba,maasai
isicathamiya:tswana,venda,tsonga,ndebele,swazi,nguni,khoisan
ethio:djibouti,guayla,harari,sidama,gurage
arabic:syria,lebanon,jordan,palestine,libyan,arabe
khaliji:persian gulf,oman,united arab emirates,arabia
persian-classical:baku,bukhara,samarkand
persian:uzbekistan,afghan,hazara,talysh
hindustani:burushaski,burusho,khowar,british raj,maharashtra,marathi natya,natya sangeet
bollywood:punjab pop,maldives,maldivian
baul:west bengal,kolkata
gamelan:kawih,cianjuran,indonesian traditional,lombok,sasak,cirebon,yogyakarta,surakarta,gendhing,macapat
kulintang:mindanao,maguindanao,sulawesi,moluccan,maluku,papuan,east timor,flores
chinese:han,haimen,uyghur folk,amis,sinophone,people s republic of china,mongol chinese,fujian,yunnan,miao,yi people,sichuan,shanghai,beijing,cantopop folk,zhuang,macau
korean:south korea
celtic-jig:british,anglesey,english,cumbrian,republic of ireland,irlandaise
reel:quebec,nova scotia,ontario,canada
folk-ballads:england,kingdom of england
bagpipe:gwerz,bretonne,breton language,celtic galician,northern portugal
jota:espana,canarias,cantabrian,aragon,castilla,espanola
fado:mirandese,portuguesa,portugues
musette:monaco,gascon,gascony,francaise,wallonia,picardy,occitanie
tarantella:italiana,italiano,naples,napoletana,siciliana
polka:alsatian,luxembourgish,sorbian,frisian,deutsch,deutsche,liedermacher,volkslied,tyrol,styrian,liechtenstein
mazurka:livonian,kurpian,ksiezacy,ksiezak,zurawiejka,polska poland,podhale,mazovian,masurian
russian:mari,komi,udmurt,chuvash,mordvin,erzya,russkaya,russia federation,ukrainska,cossacks,rus
balkan-brass:aromanian,kosovan,gorani,kosovar,vojvodina,serbo croatian,istria,istrian
rebetiko:ionian,aegean,macedonia greece,thessaly,epirote
nordic:svensk,norsk,dansk,suomi,faroe islands,dalarna,aland
yoik:saami,arctic,eskimo,yupik,aleut,chukchi
native-american:innu,stomp dance,ghost dance,plains,navajo,lakota,cherokee,apache,sioux,hopi,pueblo,iroquois,mapuche,amazonian,guarani,indigenous
country:nashville,texas country
film-score:movie
childrens:toy
kazakh:khorezm,turkestan,karakalpak,tuva,kuuloru,irlari
thai:bamar,karen,shan,hmong,hill tribe
carnatic:eelam,malayali,tulu,kodava
chaabi:marrakchia,sahrawi folk
bluegrass:american primitive
waltz:pasillo,bambuco
festejo:currulao,marimba de chonta
baroque:rigaudon,loure,jacara,canary,passepied
renaissance:passamezzo,volta
polynesian:fiji,ote a
medieval:hurdy gurdy
klezmer:jews,jewish diaspora,yiddishe`;
const COLORS = ['#ff5526', '#ffffff', '#b9ccff', '#ffb638', '#2fdcb0', '#b48cff', '#ff8fb8', '#9ad65c'];
// Each kind of sound keeps one color where it can: low drums ember, sharp hits white, light ticks moonlight, bass and chords sea glass, tunes brass.
const KIND = [/^(kick|stomp|gong|timpani|tabla|skin)$/, /^(snare|crack|clap|hands|rim|block|wood|castanet|cymbals|noise|bell)$/, /^(hat|tick|ride|crash|brush|shaker|scrape|triangle|jingle|scratch)$/, /^(fiddle|voice|flute|sax|reed|lead|guitar|mandolin|banjo|koto|sitar|bells|brass|harmonica|accordion|kalimba|mallet|metal|steelpan|harp|acid|arp|pluck|square|glass|pipes|electric|oud)$/];

const also = new Map(PLACES.split('\n').map(l => { const [id, words] = l.split(':'); return [id, words.replaceAll(',', '|')]; }));
const names = list => list ? new RegExp(`\\b(?:${list.split('|').sort((a, b) => b.length - a.length).join('|')})\\b`, 'g') : null;
const only = list => new Set(list.split('|').map(s => s.trim()));

function part(line) {
  const [label, voice, steps] = line.split(';'), [, name, args, chord, shift] = voice.match(/^(\w+)(?::([\d/.]+))?(?:\.(\w*))?(?:@(-?\d+))?$/);
  return { label, voice: name, args: args?.split('/').map(Number), chord, shift: Number(shift ?? 0), steps: isStruck(name) ? steps.toLowerCase() : steps };
}
const STRUCK = new Set('kick snare crack clap hands rim hat tick ride crash brush shaker scrape bell wood block triangle jingle castanet stomp gong cymbals tabla noise scratch skin'.split(' '));
const isStruck = v => STRUCK.has(v);

export function paint(parts) {
  const free = new Set(COLORS), late = [];
  for (const p of parts) { const k = KIND.findIndex(r => r.test(p.voice)), c = COLORS[k < 0 ? 4 : k]; if (free.delete(c)) p.color = c; else late.push(p); }
  for (const p of late) p.color = [...free][0] ?? '#dfe7ff', free.delete(p.color);
  return parts;
}

export const GROOVES = new Map();
for (const block of BOOK.replace(/^\/\/.*\n/gm, '').trim().split(/\n(?=\*?[a-z][a-z0-9-]*\|)/)) {
  const [head, ...lines] = block.split('\n'), [id, name, time, ...rest] = head.replace('*', '').split('|'), [own, loose] = rest.join('|').split('~');
  const beat = head[0] === '*' && SOUND[id]?.beat, [, bpm, per, swing] = time.match(/^(\d+)\/(\d+)(s?)$/) ?? [];
  const drums = beat ? [['Kick', 'kick', beat[1]], ['Snare', 'snare', beat[2]], ['Hats', 'hat', beat[3]]].filter(d => d[2].includes('x')).map(([label, voice, steps]) => ({ label, voice, shift: 0, steps })) : [];
  GROOVES.set(id, { id, name, bpm: beat ? beat[0] : +bpm, per: beat ? 4 : +per, swing: beat ? !!beat[4] : !!swing, parts: paint([...drums, ...lines.map(part)]), own: only(own), find: names(own), lean: names([loose, also.get(id)].filter(Boolean).join('|')) });
}

const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// The word that says what a genre is usually comes last ("folk metal" is metal), so the latest match wins, then the longest.
function best(text, key, skip = {}) {
  let top = null;
  for (const g of GROOVES.values()) if (!(g.id in skip)) for (const m of g[key] ? text.matchAll(g[key]) : []) {
    const end = m.index + m[0].length;
    if (!top || end > top.end || (end === top.end && m[0].length > top.size)) top = { g, end, size: m[0].length };
  }
  return top?.g;
}
const trim = s => s.replace(/ (music|song|songs|style|genre)$/, '');
const VAGUE = new Set(['pop', 'orchestral', 'folk', 'rock', 'jazz', 'dance-pop', 'techno', 'djembe', 'modernist', 'choral']);
// "Asturian folk" and "Persian classical" are better described by the place than by the second word.
const YIELDS = { folk: null, choral: null, orchestral: new Set('chinese japanese korean vietnamese thai persian persian-classical hindustani carnatic arabic turkish ottoman gamelan kazakh caucasus chaabi ethio'.split(' ')) };

// "Tuba music" is simply a tuba: a line from the instrument itself over a low part of its own.
const INSTRUMENTS = Object.fromEntries(`tuba:tuba,euphonium:tuba,sousaphone:tuba,trombone:brass,trumpet:brass,horn:brass,flugelhorn:brass,cornet:brass,brass:brass,guitar:nylon,electric guitar:electric,bass guitar:ebass,double bass:upright,vihuela:nylon,ukulele:nylon,plucked instrument:nylon,lute:oud,oud:oud,theorbo:oud,mandolin:mandolin,balalaika:mandolin,bouzouki:mandolin,banjo:banjo,harp:harp,zither:harp,dulcimer:harp,tonkori:koto,koto:koto,guzheng:koto,guqin:koto,pipa:koto,sitar:sitar,harpsichord:harpsichord,virginal:harpsichord,cimbalom:harpsichord,clavichord:harpsichord,celesta:bells,glockenspiel:bells,carillon:bells,bell:bells,mechanical music instruments:bells,music box:bells,vibraphone:metal,xylophone:mallet,marimba:mallet,glass harmonica:glass,theremin:glass,organ:organ,pipe organ:organ,accordion:accordion,harmonium:accordion,concertina:accordion,harmonica:harmonica,violin:fiddle,fiddle:fiddle,viola:strings,cello:cello,viol:cello,viola da gamba:cello,viola da braccio:strings,lira da braccio:strings,viola d amore:strings,string:strings,strings:strings,flute:flute,recorder:flute,transverse flute:flute,piccolo:flute,pan flute:flute,panpipe:flute,ocarina:flute,oboe:reed,english horn:reed,clarinet:reed,bassoon:reed,chalumeau:reed,shawm:reed,woodwind instrument:reed,woodwind:reed,wind:reed,saxophone:sax,timpani:timpani,kalimba:kalimba,synthesizer:lead,hunting horn:brass`.split(',').map(p => p.split(':')));
const LOW = new Set(['tuba', 'ebass', 'upright', 'cello', 'timpani', 'oud', 'nylon', 'electric', 'sitar']);
function solo(name) {
  const what = name.match(/^(?:(?:solo|music for|classical|contemporary|folk) )*(.+?)(?: (?:solo|concerto|sonata|quartet|suite))*(?: music)?$/)?.[1], voice = Object.hasOwn(INSTRUMENTS, what ?? '') && INSTRUMENTS[what];
  if (!voice || !/ (music|concerto|sonata|quartet|suite|solo)\b|^music for/.test(name)) return null;
  const id = 'solo-' + what.replaceAll(' ', '-'), label = what[0].toUpperCase() + what.slice(1), up = LOW.has(voice) ? 0 : -12;
  if (!SOLOS.has(id)) SOLOS.set(id, { id, name: 'Solo ' + what, bpm: 84, per: 4, swing: false, solo: true, parts: paint([
    { label, voice, shift: 0, steps: '0_4_7___9_7_4_2_5_4_2_4_0_______' }, { label: 'Low part', voice, shift: up, steps: voice === 'timpani' ? '0.......7.......5.......0...7...' : '0_______5_______7_______0_______' }]) });
  return SOLOS.get(id);
}
const SOLOS = new Map();

function match(graph, node, memo) {
  if (memo.has(node.i)) return memo.get(node.i);
  const name = fold(node.name), short = trim(name), named = GROOVES.get(node.slug) ?? [...GROOVES.values()].find(g => [fold(g.name), [...g.own][0]].some(n => n === name || n === short));
  let groove = named ?? [...GROOVES.values()].find(g => g.own.has(name) || g.own.has(short));
  groove ??= solo(name);
  if (!groove) {
    groove = best(name, 'find');
    const lean = groove && groove.id in YIELDS ? best(name, 'lean', YIELDS) ?? best(name, 'find', YIELDS) : best(name, 'lean');
    if (!groove || (lean && groove.id in YIELDS && (YIELDS[groove.id]?.has(lean.id) ?? true))) groove = lean ?? groove;
  }
  const found = groove ? { groove, own: groove === named } : null;
  memo.set(node.i, found);
  return found;
}
const wrap = groove => groove ? { groove, own: false } : null;

// Always returns a groove. `own` is false when it is borrowed from the closest style.
export function grooveFor(graph, id) {
  const memo = graph.grooves ??= new Map(), all = graph.chosen ??= new Map();
  if (all.has(id)) return all.get(id);
  const node = graph.nodes[id];
  let hit = match(graph, node, memo);
  if (!hit) {
    // Not in the name: try close family, then the description and birthplace, then further back.
    const seen = new Set([id]), layers = [[id]];
    for (let d = 0; d < 6 && layers[d].length; d++) layers.push([...new Set(layers[d].flatMap(i => (graph.nodes[i].first ?? graph.nodes[i].parents).map(p => p.to)))].filter(i => !seen.has(i) && seen.add(i)));
    const from = ids => ids.map(i => match(graph, graph.nodes[i], memo)).filter(Boolean), clear = list => list.find(m => !VAGUE.has(m.groove.id));
    const text = fold(node.desc ?? '').replace(/\b(musical|scene|school|early|modern|contemporary|popular|composition|compositions|stage|traditional|country|countries|western)\b/g, ''), place = fold(node.place ?? ''), near = from(layers[1] ?? []);
    const told = wrap(best(text, 'find'));
    hit = clear(near) ?? (told && clear([told])) ?? wrap(best(place, 'find') ?? best(place, 'lean')) ?? told ?? wrap(best(text, 'lean')) ?? near[0];
    for (let d = 2; !hit && d < layers.length; d++) { const far = from(layers[d]); hit = clear(far) ?? far[0]; }
    hit ??= wrap(GROOVES.get({ r: 'soul', e: 'techno', w: 'folk' }[node.family] ?? 'pop'));
    hit = { groove: hit.groove, own: false };
  }
  all.set(id, hit);
  return hit;
}
