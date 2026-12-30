"""What is in the YouTube playlists of the albums we list, from YouTube's own feeds (the first 15 videos of each, with their titles).

data-raw/playlist_songs.json   {playlist: [[video, title, channel], ...]}, empty when the playlist is gone
Run: python -X utf8 -u tools/fetch_playlists.py [minutes]   resumable, albums we have a discography for first. Then run fetch_album_songs.py 0
"""
import json, re, sys, time, urllib.error, urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from fetch_discographies import ROOT, everything, playlists

SONGS = ROOT / "data-raw/playlist_songs.json"
A, Y = "{http://www.w3.org/2005/Atom}", "{http://www.youtube.com/xml/schemas/2015}"


def feed(p):
    """None when YouTube didn't answer properly, so it is asked again another time."""
    time.sleep(.35)
    try:
        with urllib.request.urlopen(urllib.request.Request("https://www.youtube.com/feeds/videos.xml?playlist_id=" + p, headers={"User-Agent": "GenreGraphImporter/0.1"}), timeout=20) as r:
            tree = ET.fromstring(r.read())
        return [[e.findtext(Y + "videoId"), e.findtext(A + "title") or "", e.findtext(f"{A}author/{A}name") or ""] for e in tree.iter(A + "entry")]
    except urllib.error.HTTPError as e:
        return [] if e.code == 404 else None
    except (urllib.error.URLError, TimeoutError, ConnectionError, ET.ParseError):
        return None


if __name__ == "__main__":
    lists, got = playlists(), json.loads(SONGS.read_text(encoding="utf-8")) if SONGS.exists() else {}
    ours = {lists[r[5]] for e in everything() for r in e["all"] if len(r) > 5 and r[5] in lists}
    want = sorted((p for p in set(lists.values()) if p not in got), key=lambda p: (p not in ours, p))
    limit = time.time() + 60 * float(sys.argv[1] if len(sys.argv) > 1 else 60)
    print(len(want), "playlists,", len(ours), "on albums we list", flush=True)
    with ThreadPoolExecutor(3) as pool:
        for n in range(0, len(want), 150):
            if time.time() > limit:
                break
            batch = list(zip(want[n:n + 150], pool.map(feed, want[n:n + 150])))
            got.update({p: v for p, v in batch if v is not None})
            SONGS.write_text(json.dumps(got, ensure_ascii=False), encoding="utf-8")
            print(min(n + 150, len(want)), "of", len(want), flush=True)
            if sum(v is None for _, v in batch) > 60:
                print("YouTube asked for a break"); break
    print(sum(bool(v) for v in got.values()), "of", len(got), "playlists still there")
