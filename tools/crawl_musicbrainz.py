"""Collect genre-to-genre relationships from MusicBrainz genre pages.

The web service lists genres but not their relationships, so this reads the
public pages, honouring the 2 second Crawl-delay in robots.txt. It is
resumable: finished genres are appended to data-raw/mb_rels.jsonl.
"""
import json
import re
import time
import urllib.error
import urllib.request
from html import unescape
from pathlib import Path

RAW = Path(__file__).resolve().parent.parent / "data-raw"
UA = "GenreGraphImporter/0.1"
DELAY = 2.1
UUID = r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}"


def fetch(url, tries=8):
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                body = r.read().decode("utf-8", "replace")
            if "currently busy" not in body[:600]:
                return body
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            if getattr(e, "code", None) == 404:
                return None
        time.sleep(min(60, 4 * (attempt + 1)))
    raise RuntimeError(f"gave up on {url}")


def genre_list():
    path = RAW / "mb_genres.json"
    if path.exists():
        return json.loads(path.read_text("utf-8"))
    out, total = [], 1
    while len(out) < total:
        page = json.loads(fetch(f"https://musicbrainz.org/ws/2/genre/all?fmt=json&limit=100&offset={len(out)}"))
        total = page["genre-count"]
        if not page["genres"]:
            break
        out += [{"id": g["id"], "name": g["name"], "note": g.get("disambiguation", "")} for g in page["genres"]]
        time.sleep(DELAY)
    path.write_text(json.dumps(out, ensure_ascii=False), "utf-8")
    return out


def parse(html):
    """Return [[relationship label, other genre id], ...]."""
    rels = []
    for label, cell in re.findall(r"<tr[^>]*>\s*<th[^>]*>(.*?)</th>\s*<td[^>]*>(.*?)</td>", html, re.S):
        label = unescape(re.sub(r"<[^>]+>", "", label)).strip().rstrip(":").lower()
        rels += [[label, other] for other in re.findall(rf'href="/genre/({UUID})"', cell)]
    return rels


def main():
    RAW.mkdir(exist_ok=True)
    genres, out = genre_list(), RAW / "mb_rels.jsonl"
    done = set()
    if out.exists():
        done = {json.loads(line)["id"] for line in out.read_text("utf-8").splitlines()}
    print(f"{len(genres)} genres, {len(done)} already done", flush=True)
    with out.open("a", encoding="utf-8") as f:
        for i, g in enumerate(genres):
            if g["id"] in done:
                continue
            html = fetch(f"https://musicbrainz.org/genre/{g['id']}")
            f.write(json.dumps({"id": g["id"], "rels": parse(html) if html else []}) + "\n")
            f.flush()
            if i % 100 == 0:
                print(i, g["name"].encode("ascii", "replace").decode(), flush=True)
            time.sleep(DELAY)
    print("done", flush=True)


if __name__ == "__main__":
    main()
