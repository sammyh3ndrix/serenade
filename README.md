# Serenade

Pick any music genre and see where it came from and what it led to, drawn as a 3D DNA helix or a tree. Click a genre to make it the new centre.

**Live:** https://sammyh3ndrix.github.io/serenade/

## Run it

```
npm start        # http://localhost:5210 (needs Python 3)
npm test         # needs Node 20 or later
```

It is a static site with no build step and no dependencies. Everything served is in `public/`.

## How it works

Genres form a directed graph, not a tree: trip hop has several parents. `public/graph.js` holds it as adjacency lists, finds a genre by slug in a hash map, and walks outwards breadth-first in both directions. The source data contains loops, so the walk tracks what it has visited.

The helix places relatives in date order, one strand per family of ancestors; its rungs are decorative. The tree shows the actual links. Genres with no recorded date are placed by an estimate and shown without a year.

## Data

| Source | Gives | Licence |
|---|---|---|
| [Wikidata](https://www.wikidata.org) | genres, dates, places, links | CC0 |
| [MusicBrainz](https://musicbrainz.org) | genres, subgenre, influence and fusion links | CC0 |
| `tools/curated.txt` | hand-written lineage of about 60 genres, with approximate dates | this project |

`public/sound.js` holds the sound breakdowns, typical drum patterns and pioneers for the same genres. They are hand-written, not sourced from the databases above. Other genres point to their closest ancestor that has one. `public/beat.js` synthesizes the drums in the browser.

`public/videos.js` maps genres to one YouTube video each, played through YouTube's embedded player. Nothing is loaded from YouTube until a song is played. `python tools/check_videos.py` confirms every video still exists and allows embedding.

To refresh the graph:

```
python tools/fetch_wikidata.py
python tools/fetch_missing.py
python tools/crawl_musicbrainz.py    # about 100 minutes at the site's requested pace; resumable
python tools/build_data.py           # writes public/data/genres.json
```
