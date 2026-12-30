"""Find each connected artist's photo on Wikimedia Commons and save a small WebP of it, with its credit.

Only freely licensed photos are used, and every one keeps its author and licence in photos.json.
Who gets one: artists with an influence link, and everyone named by hand as shaping or running a genre.
  public/photos/<Wikidata id>.webp          at most 360 pixels wide
  public/data/photos.json                   Wikidata id -> [author, licence, page on Commons, width, height]
  public/data/more_photos.json              with --all: everyone else's, shown straight from Wikimedia's own servers instead of kept here
                                            Wikidata id -> [author, licence, place on Commons, width, height]
Resumable. Run: python -X utf8 tools/fetch_photos.py [--have | --all]   (needs Pillow)
"""
import html, io, json, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageOps
from fetch_influences import AGENT, ROOT, call

RAW = ROOT / "data-raw/wd_photos.json"
OUT = ROOT / "public/photos"
FREE = re.compile(r"^(CC0|CC BY(-SA)?\b|Public domain|PD|No restrictions|Attribution|FAL|GFDL|MIT)", re.I)
parts = lambda l, n: [l[i:i + n] for i in range(0, len(l), n)]


def wanted():
    data = json.loads((ROOT / "public/data/artists.json").read_text(encoding="utf-8"))
    sky = json.loads((ROOT / "public/data/galaxy.json").read_text(encoding="utf-8"))
    data["artists"] += sky["people"]
    who = {x for l in sky["links"] for x in l[:2]} | {x for g in data["genres"].values() for k in ("shaped", "now") for x in g.get(k, [])}
    return [i for i in (data["artists"][x][0] for x in sorted(who)) if re.fullmatch(r"Q\d+", i)]


def everyone():
    data = json.loads((ROOT / "public/data/artists.json").read_text(encoding="utf-8"))["artists"] + json.loads((ROOT / "public/data/galaxy.json").read_text(encoding="utf-8"))["people"]
    return [a[0] for a in data if re.fullmatch(r"Q\d+", a[0])]


def listing(known, ids):
    """Credits and addresses only. Wikimedia serves these photos itself, at the sizes it already keeps."""
    out = {}
    for i in ids:
        info = known["info"].get(known["file"].get(i))
        if not info or (OUT / (i + ".webp")).exists():
            continue
        meta = info.get("extmetadata") or {}  # Commons sends an empty list when it knows nothing
        licence = plain(meta.get("LicenseShortName", {}).get("value"))
        place = re.search(r"/commons/(?:thumb/)?(\w/\w\w/[^/?]+\.(?:jpe?g|png))(?:[/?]|$)", info.get("thumburl", ""), re.I)
        if FREE.match(licence) and place and info.get("thumbwidth"):
            out[i] = [plain(meta.get("Artist", {}).get("value")) or "Unknown author", licence, place[1], info["thumbwidth"], info["thumbheight"]]
    return out


def files(ids):
    q = "SELECT ?a (SAMPLE(?p) AS ?f) WHERE { VALUES ?a { %s } ?a wdt:P18 ?p } GROUP BY ?a" % " ".join("wd:" + i for i in ids)
    rows = call("https://query.wikidata.org/sparql", {"query": q, "format": "json"})["results"]["bindings"]
    return {r["a"]["value"].rsplit("/", 1)[1]: urllib.parse.unquote(r["f"]["value"].rsplit("/", 1)[1]) for r in rows}


def details(names):
    d = call("https://commons.wikimedia.org/w/api.php", {"action": "query", "prop": "imageinfo", "iiprop": "url|extmetadata", "iiurlwidth": 500, "iiextmetadatafilter": "Artist|LicenseShortName|Credit", "titles": "|".join("File:" + n for n in names), "format": "json", "formatversion": 2})["query"]
    back = {m["to"]: m["from"] for m in d.get("normalized", [])}
    return {back.get(p["title"], p["title"])[5:]: p["imageinfo"][0] for p in d["pages"] if p.get("imageinfo")}


def plain(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()[:80]


LAST = [0.0]


def write(done):
    (ROOT / "public/data/photos.json").write_text(json.dumps(done, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")


def save(job):
    i, info = job
    meta = {k: v.get("value", "") for k, v in (info.get("extmetadata") or {}).items()}
    licence = plain(meta.get("LicenseShortName"))
    if not FREE.match(licence):
        return i, None
    path = OUT / (i + ".webp")
    if not path.exists():
        for wait in (10, 30, 60, 60, 60, 0):
            time.sleep(max(0, LAST[0] + 1.1 - time.time()))
            LAST[0] = time.time()
            try:
                with urllib.request.urlopen(urllib.request.Request(info["thumburl"], headers=AGENT), timeout=40) as r:
                    im = ImageOps.exif_transpose(Image.open(io.BytesIO(r.read()))).convert("RGB")
                break
            except urllib.error.HTTPError as e:
                if e.code in (400, 404) or not wait:
                    return i, None
                print("asked to wait", e.code, e.headers.get("Retry-After"), flush=True)
                time.sleep(min(900, max(wait, int(e.headers.get("Retry-After") or 0))))
            except OSError:
                if not wait:
                    return i, None
                time.sleep(wait)
        im.thumbnail((360, 480), Image.LANCZOS)
        im.save(path, "WEBP", quality=68, method=6)
    with Image.open(path) as im:
        w, h = im.size
    return i, [plain(meta.get("Artist")) or "Unknown author", licence, info["descriptionurl"], w, h]


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    known = json.loads(RAW.read_text(encoding="utf-8")) if RAW.exists() else {"asked": [], "file": {}, "info": {}}
    store = lambda: RAW.write_text(json.dumps(known, ensure_ascii=False), encoding="utf-8")
    ids = everyone() if "--all" in sys.argv else wanted()
    todo = [i for i in ids if i not in set(known["asked"])]
    for p in parts(todo, 700):
        known["file"].update(files(p)); known["asked"] += p; store()
    need = sorted({known["file"][i] for i in ids if i in known["file"]} - set(known["info"]))
    print(len(ids), "artists,", sum(i in known["file"] for i in ids), "with a photo,", len(need), "to look up", flush=True)
    for p in parts(need, 50):
        known["info"].update(details(p)); store()
    if "--all" in sys.argv:
        more = listing(known, ids)
        (ROOT / "public/data/more_photos.json").write_text(json.dumps(more, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
        print(len(more), "more photos listed")
        sys.exit()
    jobs = [(i, known["info"][known["file"][i]]) for i in ids if known["file"].get(i) in known["info"]]
    jobs.sort(key=lambda j: not (OUT / (j[0] + ".webp")).exists())  # what is already here comes first
    if "--have" in sys.argv:  # just write down what is already here, without downloading more
        jobs = [j for j in jobs if (OUT / (j[0] + ".webp")).exists()]
    done = {}
    with ThreadPoolExecutor(1) as pool:
        for n, (i, row) in enumerate(pool.map(save, jobs), 1):
            if row:
                done[i] = row
            if n % 100 == 0 or (n > len(jobs) - len(jobs) // 2 and n % 25 == 0):
                print(n, "of", len(jobs), flush=True)
                write(done)  # what is here so far can already be shown
    write(done)
    print(len(done), "photos,", sum(f.stat().st_size for f in OUT.glob("*.webp")) // 1024, "KB", flush=True)
