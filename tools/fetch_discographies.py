"""Collect the albums, EPs and singles of the artists in the galaxy, with who is credited on each, from MusicBrainz (CC0).

data-raw/mb_ids.json       {artist: [MusicBrainz id, how well known]} from Wikidata (P434)
data-raw/releases.jsonl    one line an artist: {"id", "mb", "all": [[title, date, main type, [other types], [[name, id, joined by], ...], id], ...]}
data-raw/playlists.json    {release group id: YouTube playlist id} from Wikidata (P436 with P4300)
public/data/releases/xx.json   the same made small, spread over 256 files so a page only loads the one it needs
Run: python -X utf8 -u tools/fetch_discographies.py [minutes]   resumable, best known artists first, about one request a second as the site asks
     python -X utf8 tools/fetch_discographies.py --build        only rewrite the public files from what has been collected
"""
import base64, json, re, sys, time, urllib.parse, uuid
from pathlib import Path
from crawl_musicbrainz import fetch
from fetch_influences import call

ROOT = Path(__file__).resolve().parent.parent
PLAYLISTS = ROOT / "data-raw/playlists.json"
IDS, RAW, OUT = ROOT / "data-raw/mb_ids.json", ROOT / "data-raw/releases.jsonl", ROOT / "public/data/releases"
DUMP = ROOT / "data-raw/releases_dump.jsonl"  # from read_release_dump.py
KINDS = {"Album": 0, "EP": 1, "Single": 2}
# What an album also is decides which shelf it goes on. Anything else unusual (interviews, audiobooks, DJ sets) is left out.
SHELF = {"Mixtape/Street": 3, "Live": 4, "Compilation": 5, "Soundtrack": 6, "Remix": 7, "Demo": 3}
MOST = 400
DATED = re.compile(r"^\W*(19|20)\d\d[-‐–./]\d\d?|\b(19|20)\d\d[-‐–.]\d\d[-‐–.]\d\d")  # "1977-05-08: Barton Hall", how bootlegs are titled


def everyone():
    people = json.loads((ROOT / "public/data/artists.json").read_text(encoding="utf-8"))["artists"]
    sky = json.loads((ROOT / "public/data/galaxy.json").read_text(encoding="utf-8"))
    return [a[0] for a in people + sky["people"] if re.fullmatch(r"Q\d+", a[0])]


def before_records():
    """People who died before records were common. What's listed for them is other people's recordings of their music, so it isn't a discography."""
    people = json.loads((ROOT / "public/data/artists.json").read_text(encoding="utf-8"))["artists"]
    return {a[0] for a in people if a[4] and a[4] < 1925}


def musicbrainz_ids():
    if IDS.exists():
        return json.loads(IDS.read_text(encoding="utf-8"))
    out, ids = {}, everyone()
    for n in range(0, len(ids), 400):
        q = "SELECT ?a ?m ?l WHERE { VALUES ?a { %s } ?a wdt:P434 ?m ; wikibase:sitelinks ?l }" % " ".join("wd:" + i for i in ids[n:n + 400])
        for r in call("https://query.wikidata.org/sparql", {"query": q, "format": "json"})["results"]["bindings"]:
            out.setdefault(r["a"]["value"].rsplit("/", 1)[1], [r["m"]["value"], int(r["l"]["value"])])
        print("ids", min(n + 400, len(ids)), "of", len(ids), flush=True)
    IDS.write_text(json.dumps(out), encoding="utf-8")
    return out


def releases(mb):
    """Everything they are credited on, official releases only."""
    rows, total = [], 1
    while len(rows) < min(total, MOST):
        q = urllib.parse.urlencode({"artist": mb, "inc": "artist-credits", "release-group-status": "website-default", "limit": 100, "offset": len(rows), "fmt": "json"})
        body = fetch("https://musicbrainz.org/ws/2/release-group?" + q)
        time.sleep(1.1)
        if body is None:
            return rows
        page = json.loads(body)
        total = page["release-group-count"]
        if not page["release-groups"]:
            break
        rows += [[g["title"], g.get("first-release-date") or "", g.get("primary-type") or "", g.get("secondary-types") or [],
                  [[c["name"], c["artist"]["id"], c.get("joinphrase") or ""] for c in g["artist-credit"]], g["id"]] for g in page["release-groups"]]
    return rows


def collected():
    """The latest line for each artist."""
    lines = RAW.read_text(encoding="utf-8").splitlines() if RAW.exists() else []
    return list({e["id"]: e for e in (json.loads(l) for l in lines if l.endswith("}"))}.values())


def everything():
    """What was asked for one artist at a time, and for everyone else what MusicBrainz's own file says."""
    asked, dump = {e["id"]: e for e in collected() if has_ids(e)}, DUMP.read_text(encoding="utf-8").splitlines() if DUMP.exists() else []
    return list(({e["id"]: e | {"all": [r for r in e["all"] if likely(r)]} for e in map(json.loads, dump)} | asked).values())


def likely(r):
    """The file doesn't say what is a bootleg. Checked against 266 artists asked for one at a time, a third of the live albums and compilations were, but only about a tenth of the rest.
    So those two wait until the artist has been asked for."""
    return not {"Live", "Compilation"} & set(r[3]) and not DATED.search(r[0])


def has_ids(entry):
    """The first ones collected had no ids for their releases, which the album pages need, so those are asked for again."""
    return all(len(r) > 5 for r in entry["all"])


def playlists():
    if not PLAYLISTS.exists():
        rows = call("https://query.wikidata.org/sparql", {"query": "SELECT ?m ?p WHERE { ?a wdt:P436 ?m ; wdt:P4300 ?p }", "format": "json"})["results"]["bindings"]
        PLAYLISTS.write_text(json.dumps({r["m"]["value"]: r["p"]["value"] for r in sorted(rows, key=lambda r: r["p"]["value"].startswith("OLAK5uy_")) if re.fullmatch(r"[\w-]{13,60}", r["p"]["value"])}), encoding="utf-8")
    return json.loads(PLAYLISTS.read_text(encoding="utf-8"))


def short(i):
    """A MusicBrainz id in 22 characters instead of 36. releases.js turns it back."""
    return base64.urlsafe_b64encode(uuid.UUID(i).bytes).decode().rstrip("=")


def shard(i):
    """The page works this out the same way, see releases.js."""
    return f"{int(i[1:]) % 256:02x}"


def small(entry, known, lists):
    """[title, year, shelf, [[name, our id or 0], ...] of the others on it, 1 when it is someone else's and they guest, short id, YouTube playlist if there is one]"""
    out, seen = [], set()
    for title, date, main, more, credit, *rest in entry["all"]:
        shelf = next((SHELF[m] for m in more if m in SHELF), KINDS.get(main) if not more else None)
        place = next((n for n, c in enumerate(credit) if c[1] == entry["mb"]), None)
        if shelf is None or main not in KINDS or place is None or not date[:4].isdigit():
            continue
        key = (title.casefold(), shelf)
        if key in seen:
            continue
        seen.add(key)
        # Everyone after a "feat." is a guest; joined any other way they share the billing.
        guest = any(re.search(r"\b(feat|ft|featuring|with)\b", c[2], re.I) for c in credit[:place])
        out.append([title, int(date[:4]), shelf, [[c[0], known.get(c[1], 0)] for c in credit if c[1] != entry["mb"]][:12], int(guest), *([short(rest[0])] if rest else []), *([lists[rest[0]]] if rest and rest[0] in lists else [])])
    return sorted(out, key=lambda r: (-r[1], r[2], r[0]))


def keep(rows, before, gone):
    """What is already published stays. Asking one at a time stops at MOST and leaves out singles that only went to radio, so it can come back with less.
    To take something off for good, delete it from public/data/releases as well."""
    ids, titles = {r[5] for r in rows if len(r) > 5}, {(r[0].casefold(), r[2]) for r in rows}
    stay = [r[:6] if len(r) > 6 and r[6] in gone else r for r in before if (len(r) < 6 or r[5] not in ids) and (r[0].casefold(), r[2]) not in titles]
    return sorted(rows + stay, key=lambda r: (-r[1], r[2], r[0]))


def build():
    known, old, seen = {mb: i for i, (mb, _) in musicbrainz_ids().items()}, before_records(), ROOT / "data-raw/playlist_songs.json"
    gone = {p for p, songs in (json.loads(seen.read_text(encoding="utf-8")) if seen.exists() else {}).items() if not songs}  # taken down since
    lists = {m: p for m, p in playlists().items() if p not in gone}
    files, count = {f"{n:02x}": {} for n in range(256)}, 0
    live = {i: rows for f in OUT.glob("*.json") for i, rows in json.loads(f.read_text(encoding="utf-8")).items()}
    for e in everything():
        rows = [] if e["id"] in old else keep(small(e, known, lists), live.get(e["id"], []), gone)
        if rows:
            files[shard(e["id"])][e["id"]] = rows; count += len(rows)
    OUT.mkdir(parents=True, exist_ok=True)
    for k, v in files.items():
        (OUT / f"{k}.json").write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    print(sum(len(v) for v in files.values()), "artists,", count, "releases,", round(sum(p.stat().st_size for p in OUT.glob("*.json")) / 1e6, 1), "MB")


if __name__ == "__main__":
    if "--build" not in sys.argv:
        old = before_records(); ids, done = musicbrainz_ids(), {e["id"] for e in collected() if has_ids(e)}
        todo = sorted((i for i in ids if i not in done and i not in old), key=lambda i: -ids[i][1])
        limit = time.time() + 60 * float(sys.argv[1] if len(sys.argv) > 1 else 600)
        with RAW.open("a", encoding="utf-8", newline="\n") as f:
            for n, i in enumerate(todo, 1):
                if time.time() > limit:
                    break
                try:
                    f.write(json.dumps({"id": i, "mb": ids[i][0], "all": releases(ids[i][0])}, ensure_ascii=False) + "\n"); f.flush()
                except (RuntimeError, ValueError, KeyError) as err:
                    print("skipped", i, repr(err)[:120], flush=True)
                if n % 50 == 0:
                    print(n, "of", len(todo), flush=True)
    build()
