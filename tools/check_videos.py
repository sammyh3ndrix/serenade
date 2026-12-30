"""Confirm YouTube ids through oEmbed: prints the title and channel, or why it failed.

Usage: check_videos.py ID [ID ...], or no arguments to re-check public/videos.js.
"""
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path


def check(video):
    url = "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(f"https://www.youtube.com/watch?v={video}", safe="")
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "GenreGraphImporter/0.1"}), timeout=15) as r:
            d = json.load(r)
            return True, f"{d['title']} | {d['author_name']}"
    except urllib.error.HTTPError as e:
        return False, {401: "embedding disabled", 404: "not found", 400: "not found", 403: "private"}.get(e.code, f"HTTP {e.code}")


def main():
    ids = sys.argv[1:]
    if not ids:
        text = (Path(__file__).resolve().parent.parent / "public" / "videos.js").read_text("utf-8")
        ids = re.findall(r"\['([\w-]{11})'", text)
    bad = 0
    for v in ids:
        ok, note = check(v)
        bad += not ok
        print("ok " if ok else "BAD", v, note, flush=True)
        time.sleep(.3)
    sys.exit(bool(bad))


if __name__ == "__main__":
    main()
