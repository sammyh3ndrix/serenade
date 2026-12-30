// Who runs each genre now: genre slug -> [name, what they do, where to start].
// Every name comes from coverage dated 2025 or 2026. This list goes stale, so AS_OF is shown on the page.
// Sources by genre:
//   digicore dazeddigital.com/music/article/70740, complex.com (slayr), Wikipedia: Kuru, hypebae.com/2026/12
//   rage Wikipedia: Rage, complex.com (Ken Carson, slayr) | jerk Wikipedia: Jerk | trap thefader.com/2026/12/14, defector.com, Complex most streamed 2026, hotnewhiphop.com/984871
//   hyperpop sunstar.com.ph, hypebae.com/2026/12 | cloud-rap complex.com, soundcloud.com/stories/post/uk-underground-rap-playlist | hip-hop Complex 100 Hottest, December 2026
//   house, techno, trance, psychedelic-trance DJ Mag Top 100 DJs 2026 | uk-garage beatportal.com, DJ Mag Best of British | dubstep edmidentity.com/2026/12/22, edm.com | jungle clashmusic.com, popmatters.com
//   country, contemporary-rnb Billboard year-end 2026 | gospel, reggae, rock-music, contemporary-rnb 2027 Grammy nominations | blues Blues Music Awards 2026 | jazz Francis Davis poll 2025 and mid-2026
//   hardcore-punk stereogum.com, popmatters.com | shoegaze rollingstone.com | jersey-club njmonthly.com, soundcloud.com/stories/post/jersey-club | drill Apple Music, grammy.com
//   afrobeats beatstorapon.com, blackamericaweb.com | amapiano okayafrica.com, afrocritik.com | dancehall jamaica-gleaner.com, jamaicaobserver.com
export const AS_OF = 'December 2026';
export const NOW = {
  digicore: [
    ['Che', 'Atlanta. Came up on digicore singles, then took that energy into rage.', 'Agenda'],
    ['slayr', 'Philadelphia rapper and producer mixing digicore brightness with rage.', ''],
    ['Jane Remover', 'Came out of the scene and keeps pulling it somewhere new.', ''],
    ['kuru', 'Glossy, detailed digicore built with others from the scene.', '']],
  rage: [
    ['Ken Carson', 'A leader of the current underground. "More Chaos" went to number one.', ''],
    ['Playboi Carti', 'Still the center of gravity, headlining Rolling Loud in 2026.', ''],
    ['OsamaSon', 'Loud, clipped and fast. Toured with Ken Carson in 2026.', ''],
    ['Che', 'Metallic and rock-leaning, from the 2025 album "Rest in Bass".', 'Hellraiser'],
    ['slayr', 'Broke out with "Half Blood", brighter and more melodic than most rage.', ''],
    ['Yeat', 'Took the sound to the top five again with "ADL" in 2026.', '']],
  jerk: [
    ['xaviersobased', 'Started the current wave and is still at the front of it.', ''],
    ['Nettspend', 'Put the sound on the Billboard 200 in 2026 with "Early Life Crisis".', '']],
  trap: [
    ['Future', 'Among the most-streamed rappers in the US in 2026.', ''],
    ['Lil Baby', 'Atlanta melody and pace, also in the 2026 top ten for US streams.', ''],
    ['Glokk40Spaz', 'Fast, harsh underground trap from Decatur, Georgia.', "Don't Touch My Fangs"],
    ['YTB Fatt', 'A standout of 2026 in Southern trap.', ''],
    ['Pluto', 'New Atlanta trap with a mid-2000s mixtape spirit.', '']],
  'hip-hop': [
    ['Don Toliver', 'Topped Complex\'s list of the hottest rappers in December 2026.', ''],
    ['Drake', 'The most-streamed rapper in the US in 2026.', ''],
    ['Travis Scott', 'Dark, huge-sounding rap built for arenas.', ''],
    ['Kendrick Lamar', 'Dense writing that still reaches everyone.', '']],
  hyperpop: [
    ['Ninajirachi', 'Australian producer making bright, computer-obsessed club pop.', ''],
    ['underscores', 'Writes, sings and produces pop that keeps changing shape.', ''],
    ['Slayyyter', 'Brash, sleazy electropop with two dance Grammy nominations for 2027.', 'Crank'],
    ['COBRAH', 'Hard, latex-slick club tracks from Stockholm.', '']],
  'cloud-rap': [
    ['fakemink', 'The most talked-about voice of the UK underground.', ''],
    ['EsDeeKid', 'Masked Liverpool rapper with blown-out, hazy beats.', '']],
  drill: [
    ['Central Cee', 'The biggest name to come out of UK drill.', ''],
    ['Cash Cobain', 'New York producer and rapper who softened it into sexy drill.', ''],
    ['Chief Keef', 'The one who started it in Chicago, still releasing albums.', '']],
  phonk: [
    ['Slxughter', 'One of the most-streamed phonk producers.', ''],
    ['LXNGVX', 'Kazakh producer at the front of the Brazilian phonk style.', ''],
    ['S3BZS', 'Argentine producer of hard, montage-ready phonk.', '']],
  'memphis-rap': [
    ['Key Glock', 'Carries the city\'s bounce forward, with a new project in 2026.', ''],
    ['GloRilla', 'Deep, booming voice and the city\'s breakout star of the decade.', '']],
  'contemporary-rnb': [
    ['SZA', '"SOS" was the top R&B album of 2026, four years after it came out.', ''],
    ['Leon Thomas', 'Singer, writer and player with 2027 Grammy nominations.', ''],
    ['Kehlani', 'Smooth and direct, nominated for the 2027 R&B album Grammy.', '']],
  country: [
    ['Morgan Wallen', 'Billboard\'s top country artist for six years running.', ''],
    ['Ella Langley', 'Had the biggest song of 2026 in any genre.', "Choosin' Texas"]],
  blues: [
    ['Buddy Guy', 'Chicago elder who won another blues Grammy in 2026.', ''],
    ['D.K. Harrell', 'Album of the Year at the 2026 Blues Music Awards.', ''],
    ['Ronnie Baker Brooks', 'Took the top honor at the 2026 Blues Music Awards.', ''],
    ['Shemekia Copeland', 'Commanding singer, honored again by Living Blues.', '']],
  gospel: [
    ['CeCe Winans', 'Congregational songs led by one of the genre\'s great voices.', ''],
    ['Jonathan McReynolds', 'Thoughtful, guitar-led writing.', ''],
    ['PJ Morton', 'Moves between gospel and soul, nominated in both for 2027.', '']],
  jazz: [
    ['Mary Halvorson', 'Bending, slippery guitar. Topped the critics\' poll for 2025.', ''],
    ['Cécile McLorin Salvant', 'Theatrical, fearless singing.', ''],
    ['Tyshawn Sorey', 'Drummer and composer, first in the 2026 mid-year critics\' poll.', ''],
    ['Tomeka Reid', 'Cellist who came a close second in that poll.', '']],
  reggae: [
    ['Chronixx', 'Roots reggae for a new generation.', ''],
    ['Protoje', 'Conscious lyrics over modern roots production.', ''],
    ['Buju Banton', 'A veteran still up for the 2027 reggae Grammy.', '']],
  dancehall: [
    ['Vybz Kartel', 'Back on top, selling out arenas after leaving prison.', ''],
    ['Shenseea', 'The Gleaner\'s top female dancehall artist of 2025.', ''],
    ['Masicka', 'Had the only 2026 album on Billboard\'s year-end reggae chart.', '']],
  afrobeats: [
    ['Wizkid', 'Shared Nigeria\'s number one song of 2026 with Asake.', 'Jogodo'],
    ['Asake', 'Chanted, choir-like hooks with amapiano drums.', 'Jogodo'],
    ['Burna Boy', 'Stadium-sized, with reggae and hip-hop in the mix.', ''],
    ['Tems', 'Low, smoky voice over slower grooves.', '']],
  amapiano: [
    ['Kabza De Small', 'The producer still setting the standard.', ''],
    ['Mr JazziQ', 'Harder, bass-heavy club amapiano.', ''],
    ['DBN Gogo', 'DJ who carries the sound around the world.', ''],
    ['Zee Nxumalo', 'One of the most compelling new voices on the records.', '']],
  house: [
    ['FISHER', 'Voted top house DJ in the world by DJ Mag readers in 2026.', ''],
    ['John Summit', 'Big-room tech house, one of the poll\'s joint highest climbers.', ''],
    ['Mau P', 'Heavy, playful tech house from Amsterdam.', ''],
    ['Chris Stussy', 'Warm, rolling and minimal.', '']],
  techno: [
    ['Charlotte de Witte', 'DJ Mag\'s top techno DJ seven years in a row.', ''],
    ['Anyma', 'Melodic techno with giant visuals, third overall in 2026.', ''],
    ['Sara Landry', 'Hard, fast techno, voted top hard DJ.', '']],
  trance: [
    ['Armin van Buuren', 'Voted the world\'s top trance DJ in 2026.', '']],
  'psychedelic-trance': [
    ['Indira Paganotto', 'Voted the world\'s top psy DJ in 2026.', '']],
  'uk-garage': [
    ['Sammy Virji', 'Bouncy, joyful garage and the scene\'s biggest seller in 2025.', 'Damager'],
    ['Interplanetary Criminal', 'Rough, warehouse-ready garage from Manchester.', 'Damager'],
    ['Silva Bumpa', 'Speedy bassline and garage, high on Beatport in 2026.', 'Hold Da Phone']],
  dubstep: [
    ['Skrillex', 'Still the biggest name, with three surprise projects in 2026.', ''],
    ['Excision', 'Runs the heavy end, and the Lost Lands festival with it.', ''],
    ['Subtronics', 'Wobbling, intricate and a major live draw.', ''],
    ['Levity', 'Fast-rising trio with a lighter, stranger bounce.', '']],
  jungle: [
    ['Nia Archives', 'Sings over self-made breaks. The face of the revival.', ''],
    ['Tim Reaper', 'Producer and label head keeping the classic sound moving.', ''],
    ['Coco Bryce', 'Dutch producer with a deep, crate-digging take on the breaks.', '']],
  'hardcore-punk': [
    ['Converge', 'Two albums in 2026, both on year-end lists.', ''],
    ['Knocked Loose', 'Took crushing breakdowns to the Grammys.', ''],
    ["God's Hate", 'Heavy, blunt and built for the pit.', '']],
  shoegaze: [
    ['Wisp', 'Went from one viral clip to leading the new wave.', 'Your Face'],
    ['They Are Gutting a Body of Water', 'Philadelphia noise with electronics running through it.', ''],
    ['Nothing', 'Heavier shoegaze, with a new album in 2026.', '']],
  'rock-music': [
    ['Geese', 'Loose, unpredictable New York band.', ''],
    ['Foo Fighters', 'Still up for the 2027 rock album Grammy.', ''],
    ['Jack White', 'Raw, blues-soaked guitar.', '']],
  'jersey-club': [
    ['UNIIQU3', 'Newark DJ and vocalist known as the Queen of Jersey club.', ''],
    ['DJ Sliink', 'Helped carry the sound out of Newark and into festivals.', ''],
    ['DJ Taj', 'Quick remixes that keep landing on the club charts.', ''],
    ['R3LL', 'Has played sets across Asia.', '']],
};
