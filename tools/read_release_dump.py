"""Pull our artists' albums, EPs and singles out of MusicBrainz's own weekly file (CC0), which is days faster than asking for them one artist at a time.

Needs data-raw/dump/release-group.tar.xz from https://data.metabrainz.org/pub/musicbrainz/data/json-dumps/
Writes data-raw/releases_dump.jsonl, one line an artist, in the shape fetch_discographies.py uses. That script prefers what it asked for itself.
Run: python -X utf8 -u tools/read_release_dump.py, then python -X utf8 tools/fetch_discographies.py --build
"""
import json, lzma, re, sys, time
from fetch_discographies import DUMP, ROOT, before_records, musicbrainz_ids

FILE, ID = ROOT / "data-raw/dump/release-group.tar.xz", re.compile(rb'"id": ?"([0-9a-f-]{36})"')


def lines(path, size=1 << 24):
    """Lines of the file inside, read as it unpacks. The first and last carry bits of the tar around it."""
    with lzma.open(path) as f:
        rest = b""
        while block := f.read(size):
            *whole, rest = (rest + block).split(b"\n")
            yield from whole
        yield rest


def row(g):
    return [g["title"], g.get("first-release-date") or "", g.get("primary-type") or "", g.get("secondary-types") or [],
            [[c["name"], c["artist"]["id"], c.get("joinphrase") or ""] for c in g["artist-credit"]], g["id"]]


def main(path=FILE, out=DUMP):
    old = before_records()
    ours = {mb.encode(): i for i, (mb, _) in musicbrainz_ids().items() if i not in old}
    found, n, t = {}, 0, time.time()
    try:
        for line in lines(path):
            n += 1
            if n % 500000 == 0:
                print(n, "read,", len(found), "artists,", round(time.time() - t), "s", flush=True)
            if not any(m in ours for m in ID.findall(line)):
                continue
            start = line.find(b'{"')
            try:
                g = json.loads(line[start:])
            except ValueError:
                if n > 1: print("unreadable line", n, flush=True)
                continue
            r = row(g)
            for mb in {c[1] for c in r[4]}:
                if mb.encode() in ours:
                    found.setdefault(mb, []).append(r)
    except EOFError:
        print("the file is not complete")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        for mb, rows in found.items():
            f.write(json.dumps({"id": ours[mb.encode()], "mb": mb, "all": rows}, ensure_ascii=False) + "\n")
    print(n, "releases read,", len(found), "of", len(ours), "artists found,", sum(map(len, found.values())), "kept")


if __name__ == "__main__":
    main(*sys.argv[1:])
