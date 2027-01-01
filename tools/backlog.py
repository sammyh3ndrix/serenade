"""The queue of everything still missing from Serenade. Workers take jobs from it, and anything that fails is tried again later by itself.

data-raw/backlog.db   one row a job: what it is, how it went, what was found. Nothing here reaches the site until it has been looked over and built in.
Jobs: records  artists with no discography          (worker.py)
      songs    artists with no song to play         (worker.py)
      listed   genres with no artists, in Wikidata  (worker.py; what it can't find becomes a "people" job)
      story    the 500 best-known genres, researched: description, date, who shaped it, who runs it now   (an agent)
      people   genres with no artists that Wikidata couldn't help with                                    (an agent)
      roots    the trap, plugg, digicore and internet scene: is it real, where from, what it led to (see roots.md)
      beats    every beat in the app, then well-known genres that borrow one: researched against tools/beats.md    (an agent)
      beatcheck  every finished beat, tested again by a different agent
      check    every finished story, gone over by a different agent: sources opened again, facts put right, then rewritten in the voice of voice.md
Run: python -X utf8 tools/backlog.py fill | status | next KIND N | save FILE.json | redo KIND KEY... | fail KIND KEY WHY | instruments
"""
import json, re, sqlite3, sys, time
import beatcheck
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB = ROOT / "data-raw/backlog.db"
LEASE, TRIES = 3 * 3600, 6  # a job taken and never finished is free again after LEASE; after TRIES failures it is set aside as stuck
WAITS = (600, 3600, 6 * 3600, 24 * 3600, 72 * 3600)
DULL = ("characterized by", "characterised by", "emerged as", "genre of music that", "blend of", "tapestry", "iconic", "vibrant", "not just ")
load = lambda p: json.loads((ROOT / p).read_text(encoding="utf-8"))


def connect(path=DB):
    db = sqlite3.connect(path, timeout=60, isolation_level=None)
    db.execute("PRAGMA journal_mode=WAL")
    db.execute("""CREATE TABLE IF NOT EXISTS jobs (kind TEXT, key TEXT, name TEXT, rank REAL, state TEXT DEFAULT 'todo', tries INT DEFAULT 0,
      again REAL DEFAULT 0, result TEXT, note TEXT DEFAULT '', at REAL, PRIMARY KEY (kind, key))""")
    return db


def add(db, kind, rows):
    """rows: (key, name, rank), lowest rank first in line. Jobs already there are left as they are."""
    db.execute("BEGIN IMMEDIATE")
    db.executemany("INSERT OR IGNORE INTO jobs (kind, key, name, rank) VALUES (?, ?, ?, ?)", [(kind, *r) for r in rows])
    db.execute("COMMIT")


def take(db, kind, n=1, now=None):
    """The next n jobs, marked as taken so no other worker gets them."""
    now = now or time.time()
    db.execute("BEGIN IMMEDIATE")
    rows = db.execute("SELECT key, name FROM jobs WHERE kind = ? AND state IN ('todo', 'doing') AND again <= ? ORDER BY rank, key LIMIT ?", (kind, now, n)).fetchall()
    db.executemany("UPDATE jobs SET state = 'doing', again = ?, at = ? WHERE kind = ? AND key = ?", [(now + LEASE, now, kind, k) for k, _ in rows])
    db.execute("COMMIT")
    return rows


def finish(db, kind, key, result):
    """An empty result means it was looked for and isn't there."""
    db.execute("UPDATE jobs SET state = ?, result = ?, note = '', at = ? WHERE kind = ? AND key = ?", ("done" if result else "none", json.dumps(result, ensure_ascii=False), time.time(), kind, key))


def fail(db, kind, key, why, now=None):
    now = now or time.time()
    row = db.execute("SELECT tries FROM jobs WHERE kind = ? AND key = ?", (kind, key)).fetchone()
    if not row:
        raise SystemExit(f"no {kind} job called {key}")
    tries = row[0] + 1
    db.execute("UPDATE jobs SET state = ?, tries = ?, again = ?, note = ?, at = ? WHERE kind = ? AND key = ?",
               ("stuck" if tries >= TRIES else "todo", tries, now + WAITS[min(tries, len(WAITS)) - 1], str(why)[:300], now, kind, key))


def release(db, kind, key):
    """Put back without counting it as a failure, for when the site or the connection is what's down."""
    db.execute("UPDATE jobs SET state = 'todo', again = 0 WHERE kind = ? AND key = ? AND state = 'doing'", (kind, key))


def wrong(kind, r):
    """What is wrong with a researched answer, or '' when it can be kept."""
    if not isinstance(r, dict):
        return "not an object"
    if kind in ("beats", "beatcheck") and ("borrow" not in r or "parts" in r):
        return beatcheck.problem(r)
    links = r.get("sources")
    if not isinstance(links, list) or not links or not all(isinstance(u, str) and re.match(r"https?://[^\s/]+\.[^\s/]+", u) for u in links):
        return "sources must be a list of full web addresses"
    if kind in ("beats", "beatcheck"):
        return "" if r["borrow"] in beatcheck.now()["styles"] and r.get("why") else "borrow must name a style, with why"
    if kind == "roots" and r.get("real") is False:
        return "" if r.get("why") and r.get("instead") else "say why, and what it is instead"
    if r.get("music") is False:
        return "" if r.get("why") else "say why it isn't a music genre"
    pair = lambda p: isinstance(p, list) and len(p) == 2 and all(isinstance(x, str) and x.strip() for x in p)
    if kind == "people":
        return "" if isinstance(r.get("artists"), list) and r["artists"] and all(map(pair, r["artists"])) else "artists must be a list of [name, what they did in it]"
    if len(set(links)) < 2:
        return "needs at least two sources"
    if not isinstance(r.get("desc"), str) or not 60 <= len(r["desc"]) <= 320:
        return "desc must be 60 to 320 characters"
    if "—" in json.dumps(r, ensure_ascii=False):
        return "no long dashes"
    if r.get("year") is not None and not (isinstance(r["year"], int) and 500 <= r["year"] <= 2027 and r.get("when")):
        return "year must be a whole number with a matching when, or null"
    if not isinstance(r.get("shaped"), list) or len(r["shaped"]) > 6 or not all(map(pair, r["shaped"])):
        return "shaped must be a list of up to six [name, what they did]"
    site = lambda u: re.sub(r"^www\.", "", re.match(r"https?://([^/]+)", u)[1].lower())
    if all("wikipedia.org" in site(u) for u in links):
        return "needs at least one source that isn't Wikipedia"
    now = r.get("now")
    if not isinstance(now, list) or len(now) > 6 or not all(isinstance(n, list) and len(n) == 3 and pair(n[:2]) and isinstance(n[2], str) and re.match(r"https?://[^\s/]+\.[^\s/]+", n[2]) for n in now):
        return "now must be a list of up to six [name, what they are doing now, the web address that says so]"
    sites = [site(n[2]) for n in now]
    if any(sites.count(x) > 2 for x in sites):
        return "no more than two of the now names may come from the same site, so find another source or drop some"
    if kind == "roots" or "parents" in r:
        tie = lambda t: isinstance(t, list) and len(t) == 4 and all(isinstance(x, str) and x.strip() for x in t) and t[1] in ("sub", "influence", "fusion") and t[3].startswith("http")
        if r.get("real") is not True or not isinstance(r.get("place"), str):
            return "real must be true or false, and place a string"
        if not isinstance(r.get("parents"), list) or not r["parents"] or not isinstance(r.get("kids"), list) or not all(map(tie, r["parents"] + r["kids"])):
            return "parents and kids must be lists of [genre, sub or influence or fusion, why, web address], with at least one parent"
        if not r["kids"] and not r.get("gaps"):
            return "no kids, so say why in gaps"
        if not isinstance(r.get("wrong"), list):
            return "wrong must be a list"
    if kind in ("check", "roots"):
        if not isinstance(r.get("changed"), str) or not r["changed"].strip():
            return "say in changed what you put right, or that every claim held up"
        words = json.dumps([r["desc"], r["shaped"], [n[:2] for n in now]]).lower()
        if dull := next((w for w in DULL if w in words), None):
            return f"reads like a robot: {dull!r}, see tools/voice.md"
    return "" if r["shaped"] or r.get("gaps") else "shaped is empty, so say why in gaps"


def save(db, path):
    """{"kind": "story", "answers": {genre slug: {...}}}. Each is checked, and only what passes is kept."""
    d, bad = json.loads(Path(path).read_text(encoding="utf-8")), 0
    if d.get("kind") not in ("story", "people", "check", "roots", "beats", "beatcheck"):
        raise SystemExit("kind must be story, people, check, roots, beats or beatcheck")
    for key, r in d["answers"].items():
        row = db.execute("SELECT state FROM jobs WHERE kind = ? AND key = ?", (d["kind"], key)).fetchone()
        problem = wrong(d["kind"], r) if row else "no such job"
        if not problem and d["kind"] == "check" and db.execute("SELECT 1 FROM jobs WHERE kind = 'roots' AND key = ? AND state = 'done'", (key,)).fetchone() and "parents" not in r and r.get("real") is not False:
            problem = "this one has roots: keep real, place, parents, kids and wrong, see tools/roots.md"
        bad += bool(problem)
        if not problem:
            finish(db, d["kind"], key, r)
            if d["kind"] in ("story", "roots"): to_check(db)
            if d["kind"] == "beats": to_check(db, ("beats",), "beatcheck")
        print("kept " if not problem else "NOT KEPT", key, problem)
    return bad


ROOTS = [tuple(x.split("|")) for x in """digicore|Digicore;rage|Rage;hypercore|Hypercore;psychedelic-trap|Psychedelic trap;2010s-atlanta-trap|2010s Atlanta trap;trap|Trap;plugg|Plugg;pluggnb|PluggnB;cloud-rap|Cloud rap;sigilkore|Sigilkore
;hyperpop|Hyperpop;jerk|Jerk (2020s);robloxcore|Robloxcore;glitchcore|Glitchcore;hoodtrap|Hoodtrap;hexd|HexD;krushclub|Krushclub;dariacore|Dariacore;soundcloud-rap|SoundCloud rap;sad-rap-drain-gang|Sad rap and Drain Gang
;emo-rap|Emo rap;trap-metal|Trap metal;dark-plugg|Dark plugg;ambient-plugg|Ambient plugg;terror-plugg|Terror plugg;futuristic-swag|Futuristic swag;snap-music|Snap music;crunk|Crunk;mumble-rap|Mumble rap;based-music|Based music
;phonk|Phonk;tread-rap|Tread rap;detroit-sound|Detroit trap;flint-sound|Flint sound;drill|Drill;jersey-drill|Jersey drill;jersey-club-rap|Jersey club rap;sample-drill|Sample drill;sexy-drill|Sexy drill;new-jazz|New jazz
;internet-rap|Internet rap;zoomergaze|Zoomergaze;regalia|Regalia;nightcore|Nightcore;trap-soul|Trap soul;experimental-hip-hop|Experimental hip-hop""".replace("\n", "").split(";")]


def on_map(key):
    """What the map says about a genre now, and what it is joined to."""
    d = load("public/data/genres.json"); G = d["genres"]; at = next((i for i, g in enumerate(G) if g[0] == key), None)
    if at is None: return {"on the map": False}
    kinds = ["sub", "influence", "fusion", "by hand"]; g = G[at]
    return {"on the map": True, "now says": g[5], "when": g[2], "place": g[6], "parents": [[G[e[1]][1], kinds[e[2]]] for e in d["edges"] if e[0] == at], "kids": [[G[e[0]][1], kinds[e[2]]] for e in d["edges"] if e[1] == at]}


def fill(db):
    genres, people = load("public/data/genres.json")["genres"], load("public/data/artists.json")
    ids, titles, have = load("data-raw/mb_ids.json"), load("public/data/titles.json"), set()
    for f in (ROOT / "public/data/releases").glob("*.json"):
        have |= set(json.loads(f.read_text(encoding="utf-8")))
    early = {a[0] for a in people["artists"] if a[4] and a[4] < 1925}  # gone before records were common
    who = [(a[0], a[1], -ids[a[0]][1]) for a in people["artists"] if a[0] in ids and a[0] not in early]
    add(db, "records", [w for w in who if w[0] not in have])
    add(db, "songs", [w for w in who if w[0] not in titles])
    known = sorted(genres, key=lambda g: -g[7])
    add(db, "story", [(g[0], g[1], -g[7]) for g in known[:500] if g[0] not in dict(ROOTS)])
    add(db, "roots", [(k, n, i) for i, (k, n) in enumerate(ROOTS)])
    beats, scene = beatcheck.now(), {k: i for i, (k, _) in enumerate(ROOTS)}
    add(db, "beats", [(k, g["name"], scene.get(k, 1000 - g["uses"])) for k, g in beats["styles"].items()])  # the scene first, then the beats most genres lean on
    add(db, "beats", [(g[0], g[1], 2000 - g[7] / 1000) for g in known[:500] if g[0] in beats["borrowers"]] + [(k, n, scene[k]) for k, n in ROOTS if k in beats["borrowers"]])
    empty = [g for g in genres if g[0] not in people["genres"]]
    add(db, "listed", [(g[0], g[1], -g[7]) for g in empty if g[8]])
    add(db, "people", [(g[0], g[1], -g[7]) for g in empty if not g[8]])


def to_check(db, kinds=("story", "roots"), check="check"):
    """Every finished story gets a second look, and a new one when the story has changed since."""
    these = ", ".join(f"'{k}'" for k in kinds)
    db.execute(f"""INSERT INTO jobs (kind, key, name, rank) SELECT '{check}', key, name, rank FROM jobs WHERE kind IN ({these}) AND state = 'done'
      ON CONFLICT (kind, key) DO UPDATE SET state = 'todo', tries = 0, again = 0
      WHERE jobs.state = 'done' AND jobs.at < (SELECT at FROM jobs s WHERE s.kind IN ({these}) AND s.key = jobs.key)""")


def redo(db, kind, keys):
    """Ask again. The old answer stays until a better one is saved."""
    for k in keys:
        db.execute("UPDATE jobs SET state = 'todo', tries = 0, again = 0 WHERE kind = ? AND key = ?", (kind, k))


def status(db):
    count = {}
    for kind, state, n in db.execute("SELECT kind, state, COUNT(*) FROM jobs GROUP BY kind, state"):
        count.setdefault(kind, {})[state] = n
    print(f"{'':10}{'total':>7}{'found':>7}{'nothing':>9}{'waiting':>9}{'taken':>7}{'stuck':>7}")
    for kind, c in count.items():
        print(f"{kind:10}{sum(c.values()):7}{c.get('done', 0):7}{c.get('none', 0):9}{c.get('todo', 0):9}{c.get('doing', 0):7}{c.get('stuck', 0):7}")
    day = db.execute("SELECT COUNT(*) FROM jobs WHERE state IN ('done', 'none') AND at > ?", (time.time() - 86400,)).fetchone()[0]
    print("finished in the last 24 hours:", day)


if __name__ == "__main__":
    db, (what, *rest) = connect(), sys.argv[1:] or ["status"]
    if what == "fill": fill(db); status(db)
    elif what == "status": status(db)
    elif what == "next":
        about = {g[0]: g for g in load("public/data/genres.json")["genres"]}
        for key, name in take(db, rest[0], int(rest[1])):
            if rest[0] == "roots":
                print(json.dumps({"key": key, "name": name, **on_map(key)}, ensure_ascii=False)); continue
            if rest[0] in ("beats", "beatcheck"):
                b = beatcheck.now(); borrowed = b["borrowers"].get(key, {}).get("borrows"); said = about.get(key)
                found = json.loads(db.execute("SELECT result FROM jobs WHERE kind = 'beats' AND key = ?", (key,)).fetchone()[0]) if rest[0] == "beatcheck" else None
                print(json.dumps({"key": key, "name": name, "about": said and said[5], "plays now": b["styles"].get(key if key in b["styles"] else borrowed), "borrowed from": None if key in b["styles"] else borrowed, **({"found": found} if found else {})}, ensure_ascii=False)); continue
            g = about.get(key)
            if rest[0] == "check":
                print(json.dumps({"key": key, "name": name, "story": json.loads(db.execute("SELECT result FROM jobs WHERE kind IN ('story', 'roots') AND key = ?", (key,)).fetchone()[0])}, ensure_ascii=False)); continue
            print(json.dumps({"key": key, "name": name, "now says": g[5], "when": g[2], "place": g[6], "wikidata": g[8]}, ensure_ascii=False))
    elif what == "instruments": print(json.dumps(beatcheck.now()["voices"]))
    elif what == "save": sys.exit(bool(save(db, rest[0])))
    elif what == "redo": redo(db, rest[0], rest[1:])
    elif what == "fail": fail(db, rest[0], rest[1], " ".join(rest[2:]))
    else: raise SystemExit(__doc__)
