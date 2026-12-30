"""Every song with a playable video, for the album pages. fetch_songs.py keeps the best three an artist; this keeps them all.

Reads data-raw/songs_wd.json and adds to data-raw/songs_seen.json, both made by fetch_songs.py, and data-raw/playlist_songs.json from fetch_playlists.py.
public/data/videos/xx.json   {artist: [[video, title], ...]}, over 256 files, split as the releases are
Run: python -X utf8 -u tools/fetch_album_songs.py [minutes]   resumable, artists with a discography first; 0 only rewrites the public files
"""
import json, re, sys, time
from concurrent.futures import ThreadPoolExecutor
from check_videos import check
from fetch_discographies import everything, musicbrainz_ids, playlists, shard
from fetch_playlists import SONGS as LISTS
from fetch_songs import RAW, ROOT, SEEN, fold, leads, load

OUT = ROOT / "public/data/videos"
ODD = re.compile(r"\b(live|cover|karaoke|remix|instrumental|reaction|tutorial|sped up|slowed|8d)\b", re.I)


EXTRA = re.compile(r"\s*[\(\[][^)\]]*\b(official|audio|video|lyrics?|visuali[sz]er|remaster(ed)?|upscaled|hd|4k|explicit|clean)\b[^)\]]*[\)\]]", re.I)


def from_albums(name):
    """{artist: [[video, song], ...]} from the playlists of their albums."""
    lists, inside, out = playlists(), load(LISTS), {}
    for e in everything():
        for r in e["all"]:
            for v, title, channel in inside.get(lists.get(r[5], ""), []) if len(r) > 5 else []:
                left, dash, rest = title.partition(" - ")
                song = EXTRA.sub("", rest if dash and fold(name.get(e["id"], "?")) in fold(left) else title).strip()
                if song and title not in ("Private video", "Deleted video") and re.fullmatch(r"[\w-]{11}", v):
                    out.setdefault(e["id"], {}).setdefault(fold(song), [v, song])
    return out


def write(raw, seen, name):
    albums = from_albums(name)
    files, count = {f"{n:02x}": {} for n in range(256)}, 0
    for i in {**raw, **albums}:
        songs = raw.get(i, [])
        if i not in name:
            continue
        best = {}
        for v, title, *_ in songs:
            ok, note = seen.get(v, (False, ""))
            core = fold(re.sub(r"[\(\[].*?[\)\]]", "", title)) or fold(title)
            if not ok or not core or f" {core} " not in f" {fold(note)} ":
                continue  # the video has to say it is this song
            score = 2 * leads(name[i], note) - 3 * bool(ODD.search(note) and not ODD.search(title))
            if fold(title) not in best or score > best[fold(title)][0]:
                best[fold(title)] = (score, v, title)
        rows = list({**{k: [v, t] for k, (s, v, t) in best.items() if s >= -1}, **albums.get(i, {})}.values())  # the album's own playlist knows best
        if rows:
            files[shard(i)][i] = rows; count += len(rows)
    OUT.mkdir(parents=True, exist_ok=True)
    for k, v in files.items():
        (OUT / f"{k}.json").write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    return count


if __name__ == "__main__":
    people = json.loads((ROOT / "public/data/artists.json").read_text(encoding="utf-8"))["artists"] + json.loads((ROOT / "public/data/galaxy.json").read_text(encoding="utf-8"))["people"]
    name = {a[0]: a[1] for a in people if re.fullmatch(r"Q\d+", a[0])}
    raw, seen, known, first = load(RAW), load(SEEN), musicbrainz_ids(), {e["id"] for e in everything()}
    order = sorted((i for i in raw if i in name), key=lambda i: (i not in first, -known.get(i, ["", 0])[1]))
    want = [v for v in dict.fromkeys(s[0] for i in order for s in raw[i]) if v not in seen and re.fullmatch(r"[\w-]{11}", v)]
    limit = time.time() + 60 * float(sys.argv[1] if len(sys.argv) > 1 else 90)
    print(len(want), "videos to look at", flush=True)

    def look(v):
        ok, note = check(v); time.sleep(.4); return v, ok, note

    with ThreadPoolExecutor(3) as pool:
        for n in range(0, len(want), 150):
            if time.time() > limit:
                break
            batch = list(pool.map(look, want[n:n + 150]))
            seen.update({v: [ok, note] for v, ok, note in batch if ok or not note.startswith("HTTP")})
            SEEN.write_text(json.dumps(seen, ensure_ascii=False), encoding="utf-8")
            print(min(n + 150, len(want)), "of", len(want), flush=True)
            if sum(note.startswith("HTTP") for _, _, note in batch) > 50:
                print("YouTube asked for a break"); break
    print(write(raw, seen, name), "songs,", sum(p.stat().st_size for p in OUT.glob("*.json")) // 1024, "KB")
