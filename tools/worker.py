"""Works through the jobs in backlog.py that need no judgement, one polite request at a time, and picks up where it stopped.

Found answers stay in data-raw/backlog.db. The site's own files are never touched here.
Run: python -X utf8 tools/worker.py [minutes]   only one runs at a time; a second one leaves straight away
"""
import json, msvcrt, re, sys, time
from backlog import ROOT, add, connect, fail, finish, release, take
from check_videos import check
from crawl_musicbrainz import fetch
from fetch_discographies import releases
from fetch_influences import call
from fetch_songs import fits

IDS = json.loads((ROOT / "data-raw/mb_ids.json").read_text(encoding="utf-8"))
VIDEO = re.compile(r"(?:youtube\.com/watch\?v=|youtu\.be/)([\w-]{11})(?![\w-])")
PAGES = 5  # of 100 recordings, for each artist
LISTED = """SELECT ?g ?a ?n ?s WHERE { VALUES ?g { %s } { ?a wdt:P136 ?g } UNION { ?w wdt:P136 ?g ; wdt:P175 ?a }
  ?a wdt:P434 ?m ; wikibase:sitelinks ?s ; rdfs:label ?n . FILTER(LANG(?n) IN ("en", "mul")) }"""


def records(key, name):
    return {"mb": IDS[key][0], "all": all_} if (all_ := releases(IDS[key][0])) else None


def songs(key, name):
    """Songs MusicBrainz links to a video, kept when YouTube still has it and its title or channel fits."""
    found, at, total = {}, 0, 1
    while at < min(total, PAGES * 100):
        body = fetch(f"https://musicbrainz.org/ws/2/recording?artist={IDS[key][0]}&inc=url-rels&limit=100&offset={at}&fmt=json")
        time.sleep(1.1)
        if body is None: break
        page = json.loads(body); total = page["recording-count"]
        if not page["recordings"]: break
        at += len(page["recordings"])
        for r in page["recordings"]:
            for u in r.get("relations", []):
                if v := VIDEO.search(u.get("url", {}).get("resource", "")): found.setdefault(v[1], r["title"])
    out = []
    for v, title in list(found.items())[:60]:
        ok, note = check(v); time.sleep(.5)
        if not ok and note.startswith("HTTP"): raise RuntimeError(f"YouTube said {note}")
        if ok and fits(name, title, note): out.append([v, title, note])
    return out


def listed(db, rows):
    """Forty genres in one question. Those with nobody go to the agent's pile."""
    about = {g[0]: g for g in json.loads((ROOT / "public/data/genres.json").read_text(encoding="utf-8"))["genres"]}
    got = {}
    for r in call("https://query.wikidata.org/sparql", {"query": LISTED % " ".join("wd:" + about[k][8] for k, _ in rows), "format": "json"})["results"]["bindings"]:
        v = {k: x["value"] for k, x in r.items()}
        got.setdefault(v["g"].rsplit("/", 1)[1], {})[v["a"].rsplit("/", 1)[1]] = [v["n"], int(v["s"])]
    for key, name in rows:
        best = sorted(([a, *x] for a, x in got.get(about[key][8], {}).items()), key=lambda a: -a[2])[:24]
        if not best: add(db, "people", [(key, name, -about[key][7])])
        finish(db, "listed", key, best)


def main(minutes):
    lock = open(ROOT / "data-raw/worker.lock", "w")
    try: msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
    except OSError: return print("already running")
    db, end, down = connect(), time.time() + 60 * minutes, 0
    say = lambda *a: print(time.strftime("%m-%d %H:%M"), *a, flush=True)
    while time.time() < end and down < 3:
        if rows := take(db, "listed", 40):
            kind = "listed"
            try: listed(db, rows); down = 0
            except (Exception, SystemExit) as err:
                down += 1; say("listed", repr(err)[:150])
                for k, _ in rows: fail(db, kind, k, repr(err)) if down == 1 else release(db, kind, k)
            continue
        kind, rows = next(((k, r) for k in ("records", "songs") if (r := take(db, k))), (None, None))
        if not rows: say("nothing to do right now"); break
        key, name = rows[0]
        try:
            finish(db, kind, key, {"records": records, "songs": songs}[kind](key, name)); down = 0
        except (Exception, SystemExit) as err:
            down += 1; say(kind, key, name, repr(err)[:150])
            fail(db, kind, key, repr(err)) if down == 1 else release(db, kind, key)  # several in a row is the connection, not the job
    if down >= 3: say("the sites or the connection are down, stopping until the next start")


if __name__ == "__main__":
    if sys.stdout is None:  # started by Windows with no window
        sys.stdout = sys.stderr = open(ROOT / "data-raw/worker.log", "a", encoding="utf-8")
    main(float(sys.argv[1]) if len(sys.argv) > 1 else 110)
