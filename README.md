# Serenade

![Serenade](public/logo/share.jpg)

Pick any music genre and see where it came from and what it led to, drawn as a 3D DNA helix or a tree. Click a genre to make it the new centre, or press **Play beat** to hear its typical groove on its own instruments.

**Live:** https://sammyh3ndrix.github.io/serenade/

## Run it

```
npm start        # http://localhost:5210 (needs Python 3)
npm test         # needs Node 20 or later
```

It is a static site: everything served is in `public/`, and it runs as is, with nothing to install or build. `npm install` is only needed to change the bundled parts of Three.js: after using a new `THREE` class, run `npm run vendor`.

Browsers that can't start WebGL are sent to `public/classic/`, a lighter version drawn on a 2D canvas.

## How it works

Genres form a directed graph, not a tree: trip hop has several parents. `public/graph.js` holds it as adjacency lists, finds a genre by slug in a hash map, and walks outwards breadth-first in both directions. The source data contains loops, so the walk tracks what it has visited.

The helix places relatives in date order, one strand per family of ancestors; its rungs are decorative. The tree shows the actual links. Genres with no recorded date are placed by an estimate and shown without a year.

The 3D scene is Three.js with custom shaders (`public/world.js`, `shaders.js`). `public/places.js` gives each genre its own sky, seeded from its name, and the optional scene behind the **Worlds** switch. Detail drops automatically when frames run slow, and animation is off for people who ask for reduced motion.

**Splice** (`public/splice.js`) joins two to four genres into a new one: drag one onto another, or use the Genome Builder. Sliders set how much of each goes into the beat. The result lives in its link and, if saved, in the browser's local storage. The genre map itself never changes.

**The home page** (`#home`) grows a strand of songs from the artists and genres someone picks. `public/dna.js` decides what goes in it, using only recorded influences and shared genres: roots, favorites, then something new. `public/strand.js` draws any list of songs as a helix, one rung a song. Playlists are ordered lists of video ids, kept in the link and in local storage.

**Album pages** (`#album=artist+release`) draw a release as the same strand, one rung a track. The track list is asked of MusicBrainz when the page opens (`public/album.js`). `public/data/videos/` says which tracks have a video: `tools/fetch_playlists.py` reads the albums' YouTube playlists through YouTube's feeds, and `tools/fetch_album_songs.py` adds the songs Wikidata lists. `public/jukebox.js` is the player; the video is always on screen while it plays, as YouTube's terms ask. Covers load from the [Cover Art Archive](https://coverartarchive.org) and are not stored here; they belong to their owners. `palette()` reads a cover's colors, which set the strand and the sky (`public/aura.js`), and longer tracks take more of the strand. When a deluxe or re-release has a name and a track count of its own, the page offers both.

**The beat maker** (`public/maker.js`, `public/beatbook.js`) opens any genre's beat as a grid. The whole beat is in its address, and it can be saved as a WAV file. It works like a small studio: any sound on any square, a grid that can be made finer, up to eight patterns, a song view that lines them up, a mixer (`public/desk.js`), a piano roll (`public/roll.js`), and knobs for every instrument and effect (`public/devices.js`, `public/rack.js`).

**Recording** (`public/booth.js`, `public/takes.js`) puts any number of takes over a beat. It checks for headphones first, by playing three beeps and listening for them in the mic, and uses the same check to line takes up with the beat. Without headphones it falls back to the browser's echo cancellation. Takes are stored dry in the browser's own database, so effects, volume and timing can change afterwards and nothing is uploaded. `public/twine.js` draws the double strand on that page: the beat is one side, your voice the other, and they cross where one part of the song ends and the next begins. (`public/strand.js` is the strand of songs on the home page.) The mic light follows the bare mic whenever it is open.

**Make one like this** (`public/alike.js`) turns a song into new beats. From a name, it goes by the artist's genres. From a sound file or 20 seconds of mic, `public/ear.js` also works out the speed, key and closest style, on the device. It never copies notes or sounds from the song. Voice effects come from a hand-written table in `public/styles.js`, not from the audio. `public/data/ear.json` holds what each style looks like to it; after changing `public/grooves.js`, remake that file with `tools/ear.html`.

**Hand control** in the beat maker lets each finger hold a voice effect or a layer of the beat. A fist is the plain voice; every open finger adds what it holds. `public/handstage.js` finds the hand with [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache 2.0), served from `public/vendor/hands/` with its usage reporting switched off (`tools/vendor_hands.js`), and only loaded when someone turns hand control on. `public/voice.js` is the microphone and its effects, and `public/tune.js` is the autotune: it follows the note being sung and moves it to the nearest one in the beat's scale. Camera and microphone never leave the device.

**The search** also takes a feeling, such as "rainy late night drive". `public/vibes.js` matches it against a hand-written word book and the genres' own descriptions, all in the browser.

**The artist galaxy** loads the first time it is opened. `public/sky.js` is the data side with no drawing in it: 14 regions of ten clumps each, how the galaxy filled up year by year, each star's place, the way between two artists, and `bloodline`, the line back through the people who influenced an artist, each older than the last. `public/galaxy.js` draws it, `public/deepspace.js` draws everything around it, and `public/starmap.js` is the panel, names and clicks. It shares the genre map's renderer, so only one of the two is ever drawn. `public/spine.js` builds a bloodline as solid geometry, so it keeps its depth from every side.

**Search** finds genres, artists and songs on every page. A song starts playing and takes you to its artist, or to the artist's main genre in the helix and tree. The player stays on while you move around, back and forward included. After changing songs or videos, run `python tools/index_songs.py` to refresh `public/data/titles.json`. An artist opens in the galaxy. A genre opens in the view you are in; in the galaxy, one that no artist is listed under leads to its closest relative there, and says so.

`public/forge.js` draws the steel logo. The flat logos come from `python tools/build_logo.py`; the full set is in `logo/`.

## Data

| Source | Gives | Licence |
|---|---|---|
| [Wikidata](https://www.wikidata.org) | genres, dates, places, links | CC0 |
| [MusicBrainz](https://musicbrainz.org) | genres, subgenre, influence and fusion links | CC0 |
| Wikipedia, in English, Spanish, Portuguese, French, Italian, German, Polish and Swedish | what each genre came from and led to, from the fact boxes on genre pages | only the links are used, no text |
| `tools/curated.txt` | hand-written lineage of about 60 genres, with approximate dates | this project |

`public/sound.js` holds the sound breakdowns, typical drum patterns and pioneers for the same genres. They are hand-written, not sourced from the databases above. Other genres point to their closest ancestor that has one. `public/grooves.js` holds the beats: about 250 hand-written patterns, and for every other genre the pattern of its closest style, labelled as borrowed. `public/arrange.js` turns each pattern into a full arrangement with an intro, fills and breaks, and `public/studio.js` plays it. A few styles are arranged by hand in `public/beats.js`. Drums, basses, pianos, guitar, saxophone and more are real recordings; instruments without one yet (fiddle, flute, accordion, voices and others) are synthesized by `public/band.js`. `public/levels.js` keeps every beat equally loud. `public/mutate.js` turns any beat into new ones in the same style (the Mutate button).

`public/now.js` lists who runs each genre now, with sources, as of the date at the top of the file. `public/data/artists.json` is the artist map: one record per artist, keyed by Wikidata id, and for each genre who shaped it, who runs it now and who else Wikidata lists in it (shown as "Artists to hear").

`public/videos.js` maps genres to one YouTube video each, played through YouTube's embedded player. Nothing is loaded from YouTube until a song is played. `python tools/check_videos.py` confirms every video still exists and allows embedding.

`public/data/releases/` holds the artists' discographies from [MusicBrainz](https://musicbrainz.org) (CC0), split over 256 files so a page loads only one. `tools/fetch_discographies.py` collects them, best known artists first, and can be stopped and resumed. `tools/read_release_dump.py` gets the rest in one go from MusicBrainz's weekly file.

`public/sounds/` holds the recordings, one file per instrument, with `public/data/sounds.json` saying where each sound starts. The acoustic ones are cut from CC0 and public domain libraries (every one is listed in `tools/fetch_samples.py`), including: [VCSL](https://github.com/sgossner/VCSL), [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums) and Karoryfer's [Meatbass](https://github.com/sfzinstruments/karoryfer.meatbass), [Swagbass](https://github.com/sfzinstruments/karoryfer.swagbass) and [Black And Green Guitars](https://github.com/sfzinstruments/karoryfer.black-and-green-guitars). The drum machines are made in code. To rebuild: `python tools/fetch_samples.py` (about 960 MB, resumable), then `python tools/make_samples.py`.

`tools/fixes.txt` holds corrections to the source data (merged duplicates, missing genres and links), applied on every build.

The databases say a lot about where a genre came from and little about what it led to. `tools/lineage.txt` (hand-written, partly read from Wikipedia articles) and the Wikipedia boxes (`tools/fetch_family.py`, `tools/fetch_family_more.py`) fill that in. The build only adds links between genres that had none, and skips one when the dates contradict it or when a small page claims a famous genre that doesn't agree. The seven other languages are looser, so they are only used for genres that would otherwise lead nowhere, and lines starting with `not` in `tools/lineage.txt` block the links we checked and found wrong. Skipped ones are listed in `data-raw/clashes.json`. Beats and sounds are never borrowed along these added links, except for a genre that has no other parent.

`public/data/galaxy.json` holds the galaxy: which region each genre is in (`tools/regions.py`), where it sits, which bigger genre it gathers round, and who influenced whom. Links come from Wikidata and from `tools/influences.txt`, read by hand from English Wikipedia articles; each one names its source. `tools/also.txt` lists musicians the importer leaves out because they also act or write; they appear in the galaxy only.

`public/data/songs.json` holds up to three songs an artist, each with a YouTube video, from Wikidata. `public/jukebox.js` plays them in YouTube's own player, on the bloodline ride, in time travel and from an artist's page. Nothing is loaded from YouTube until a song is played, and `tools/fetch_songs.py` checks that every video exists, allows embedding and is about that artist or song.

`public/photos/` holds small versions of freely licensed artist photos from Wikimedia Commons. `public/data/photos.json` keeps each one's author, licence and page, and the site shows them. Everyone else's photo is listed in `public/data/more_photos.json` (`fetch_photos.py --all`) and loaded from Wikimedia when it comes into view.

To refresh the graph:

```
python tools/fetch_wikidata.py
python tools/fetch_missing.py
python tools/crawl_musicbrainz.py    # about 100 minutes at the site's requested pace; resumable
python tools/build_data.py           # writes public/data/genres.json
python tools/fetch_family.py         # what genres came from and led to, from English Wikipedia; resumable
python tools/fetch_family_more.py    # the same from seven other languages; about 20 minutes, resumable
python tools/build_data.py           # again, now with those links
python tools/fetch_artists.py        # about 15 minutes; resumable
python tools/fetch_jobs.py
python tools/match_people.py         # ids for the artists named by hand; check new ones in tools/people.json
python tools/build_artists.py        # writes public/data/artists.json
python tools/fetch_influences.py     # links, and sentences to judge by hand for tools/influences.txt
python tools/build_galaxy.py         # writes public/data/galaxy.json (needs numpy)
python tools/fetch_songs.py          # over an hour; resumable
python tools/fetch_photos.py         # over an hour at the site's requested pace; resumable (needs Pillow)
```

Pushing `main` runs the tests, then `tools/stamp.js` copies `public/` and gives each file a new address for that version, so returning visitors never get old files from their browser's cache.
