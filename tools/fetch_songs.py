"""Find songs with a YouTube video for the artists in the galaxy.

data-raw/songs_wd.json     every song Wikidata (CC0) lists by one of our artists that has a YouTube video id (P1651)
data-raw/songs_seen.json   what YouTube says about each video we want: title and channel, or why it can't be played
public/data/songs.json     {artist: [[video, title, year], ...]}, best known first, only videos that exist, allow embedding and match
Run: python -X utf8 -u tools/fetch_songs.py [minutes] [--check]   (resumable)
"""
import json, re, sys, time, unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from check_videos import check
from fetch_influences import call

ROOT = Path(__file__).parent.parent
RAW, SEEN, OUT = ROOT / "data-raw/songs_wd.json", ROOT / "data-raw/songs_seen.json", ROOT / "public/data/songs.json"
KEEP, LOOK = 3, 5  # songs kept for each artist, and how many of theirs are looked at to find them
load = lambda p: json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}
fold = lambda s: re.sub(r"[^\w]+", " ", "".join(c for c in unicodedata.normalize("NFKD", s.casefold()) if not unicodedata.combining(c)).replace("$", "s")).strip()
QUERY = """SELECT ?a ?s ?v ?n ?l (MIN(YEAR(?d)) AS ?y) (COUNT(DISTINCT ?p) AS ?by) WHERE {
  VALUES ?a { %s } ?s wdt:P175 ?a ; wdt:P1651 ?v ; wdt:P175 ?p ; wikibase:sitelinks ?l ; rdfs:label ?n . FILTER(LANG(?n) IN ("en", "mul"))
  OPTIONAL { ?s wdt:P577 ?d } } GROUP BY ?a ?s ?v ?n ?l"""


def fetch(ids):
    rows = call("https://query.wikidata.org/sparql", {"query": QUERY % " ".join("wd:" + i for i in ids), "format": "json"})["results"]["bindings"]
    got = {i: [] for i in ids}
    for r in rows:
        g = lambda k: r[k]["value"] if k in r else None
        got[g("a").rsplit("/", 1)[1]].append([g("v"), g("n"), int(g("y") or 0), int(g("l")), int(g("by"))])
    return got


def ranked(songs):
    """Best known first; a song shared by many performers says less about any one of them. One video per song."""
    out, titles = [], set()
    for v, n, y, l, by in sorted(songs, key=lambda s: (-s[3] / max(1, s[4]) ** .5, s[2] or 9999, s[0])):
        if fold(n) not in titles and re.fullmatch(r"[\w-]{11}", v):
            titles.add(fold(n)); out.append([v, n, y])
    return out


def fits(name, title, note):
    """The video has to be about this song or this artist, so a wrong id never plays."""
    text = " " + fold(note) + " "
    return any(k and f" {k} " in text for k in (fold(name), fold(re.sub(r"\(.*?\)", "", title)))) or fold(name).replace(" ", "") in text.replace(" ", "")


def leads(name, note):
    """Their own song rather than one they guest on: the title opens with them, or it is on their channel."""
    title, _, channel = note.rpartition(" | ")
    return fold(title).startswith(fold(name)) or fold(name).replace(" ", "") in fold(channel).replace(" ", "")


if __name__ == "__main__":
    people = json.loads((ROOT / "public/data/artists.json").read_text(encoding="utf-8"))["artists"]
    sky = json.loads((ROOT / "public/data/galaxy.json").read_text(encoding="utf-8"))
    everyone = people + sky["people"]
    name = {a[0]: a[1] for a in everyone if re.fullmatch(r"Q\d+", a[0])}
    ties = {}
    for a, b, *_ in sky["links"]:
        for i in (a, b):
            ties[everyone[i][0]] = ties.get(everyone[i][0], 0) + 1
    order = sorted(name, key=lambda i: -ties.get(i, 0))  # the ones people will ride through come first
    raw = load(RAW)
    todo = [] if "--check" in sys.argv else [i for i in order if i not in raw]  # --check: only look at videos already found
    for n in range(0, len(todo), 350):
        raw.update(fetch(todo[n:n + 350]))
        RAW.write_text(json.dumps(raw, ensure_ascii=False), encoding="utf-8")
        print("asked about", min(n + 350, len(todo)), "of", len(todo), flush=True)
    seen, limit = load(SEEN), time.time() + 60 * float(sys.argv[1] if len(sys.argv) > 1 else 60)

    def look(v):
        ok, note = check(v)
        time.sleep(.4)
        return v, ok, note

    def write():
        out = {}
        for i in order:
            fine = [s for s in ranked(raw.get(i, [])) if seen.get(s[0], [0])[0] and fits(name[i], s[1], seen[s[0]][1])]
            fine = sorted(fine, key=lambda s: not leads(name[i], seen[s[0]][1]))[:KEEP]
            if fine:
                out[i] = fine
        OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
        return len(out)

    want = [s[0] for k in range(LOOK) for i in order for s in ranked(raw.get(i, []))[k:k + 1]]
    want = [v for v in dict.fromkeys(want) if v not in seen]
    print(sum(bool(raw.get(i)) for i in order), "artists with a song,", len(want), "videos to look at", flush=True)
    with ThreadPoolExecutor(3) as pool:
        for n in range(0, len(want), 120):
            if time.time() > limit:
                break
            batch = list(pool.map(look, want[n:n + 120]))
            for v, ok, note in batch:
                if ok or not note.startswith("HTTP"):
                    seen[v] = [ok, note]
            SEEN.write_text(json.dumps(seen, ensure_ascii=False), encoding="utf-8")
            print(min(n + 120, len(want)), "of", len(want), "looked at,", write(), "artists ready", flush=True)
            if sum(note.startswith("HTTP") for _, _, note in batch) > 40:
                print("YouTube asked for a break"); break
    print(write(), "artists,", OUT.stat().st_size // 1024, "KB")
