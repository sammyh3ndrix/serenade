"""Look up the Wikidata id of every artist named in sound.js and now.js. Writes tools/people.json for checking by hand.

Run: python -X utf8 tools/match_people.py   (names already in people.json are kept, so corrections stick)
A name maps to an id, or to "" when no safe match exists.
"""
import json, subprocess, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).parent.parent
FILE = ROOT / "tools" / "people.json"
LIST_ROLES = """import('./public/sound.js').then(async({SOUND})=>{const{NOW}=await import('./public/now.js');const o={};
for(const [g,s] of Object.entries(SOUND))(o[g]??={}).shaped=s.who.map(w=>w[0]);for(const [g,l] of Object.entries(NOW))(o[g]??={}).now=l.map(w=>w[0]);console.log(JSON.stringify(o))})"""


def node(script):
    return json.loads(subprocess.run(["node", "-e", script], cwd=ROOT, capture_output=True, encoding="utf-8", check=True).stdout)



# How a person is written on the page -> the name to look up.
ALSO = {"Pink Floyd (Syd Barrett era)": "Pink Floyd", "13th Floor Elevators": "The 13th Floor Elevators", "Donna Summer and Giorgio Moroder": "Giorgio Moroder", "N.W.A": "N.W.A.",
        "Afrika Bambaataa and the Soulsonic Force": "Afrika Bambaataa", "Janet Jackson with Jam and Lewis": "Janet Jackson", "Teddy Riley (Guy)": "Teddy Riley", "Larry Heard (Mr. Fingers)": "Larry Heard",
        "Michael \"5000\" Watts": "Michael Watts", "Lil Jon and the East Side Boyz": "Lil Jon", "Daniel Lopatin (Chuck Person)": "Oneohtrix Point Never", "Vektroid (Macintosh Plus)": "Vektroid", "Leroy": "Jane Remover"}
QUERY = """SELECT (STR(?n) AS ?name) ?a ?s ?d (GROUP_CONCAT(DISTINCT STRAFTER(STR(?g), "entity/"); separator=" ") AS ?genres) WHERE {
  VALUES ?n { %s } ?a rdfs:label|skos:altLabel ?n ; wikibase:sitelinks ?s . FILTER(EXISTS { ?a wdt:P434 ?mb } || EXISTS { ?a wdt:P264 ?label })
  OPTIONAL { ?a wdt:P136 ?g } OPTIONAL { ?a schema:description ?d . FILTER(LANG(?d) = "en") }
} GROUP BY ?n ?a ?s ?d"""


# Wikidata matches capitals exactly, and stylized names are filed both ways.
cases = lambda n: {n, n.capitalize(), n.title(), n.upper(), n.lower(), n.replace("id", "Id").replace("kid", "Kid")}


def ask(names):
    values = " ".join(json.dumps(n, ensure_ascii=False) + "@" + lang for n in names for lang in ("en", "mul"))
    body = urllib.parse.urlencode({"format": "json", "query": QUERY % values}).encode()
    for wait in (15, 30, 60, 0):
        try:
            with urllib.request.urlopen(urllib.request.Request("https://query.wikidata.org/sparql", body, headers={"User-Agent": "genre-map-importer/1.0"}), timeout=60) as r:
                return json.load(r)["results"]["bindings"]
        except OSError as e:
            if not wait: raise
            time.sleep(max(wait, int((getattr(e, "headers", None) or {}).get("Retry-After") or 0)))


if __name__ == "__main__":
    wanted = {}
    for slug, roles in node(LIST_ROLES).items():
        for n in sum(roles.values(), []): wanted.setdefault(n, []).append(slug)
    known = json.loads(FILE.read_text(encoding="utf-8")) if FILE.exists() else {}
    genre_id = {r[0]: r[8] for r in json.loads((ROOT / "public/data/genres.json").read_text(encoding="utf-8"))["genres"]}
    todo, found = [n for n in wanted if n not in known], {}
    for i in range(0, len(todo), 70):
        for r in ask(sorted({v for n in todo[i:i + 70] for v in cases(ALSO.get(n, n))})):
            v = {k: x["value"] for k, x in r.items()}
            found.setdefault(v["name"].lower(), []).append((v.get("genres", "").split(), int(v["s"]), v["a"].rsplit("/", 1)[1], v.get("d", "")))
    for name in todo:
        want = {genre_id.get(s) for s in wanted[name]}
        best = sorted(((bool(want & set(g)), s, i, d) for g, s, i, d in {x[2]: x for x in found.get(ALSO.get(name, name).lower(), [])}.values()), reverse=True)
        known[name] = best[0][2] if best else ""
        print(name, "|", ",".join(wanted[name]), "|", "; ".join(f"{i} {d}{' *' if hit else ''}" for hit, _, i, d in best[:4]) or "NONE")
    FILE.write_text(json.dumps({k: known[k] for k in wanted}, ensure_ascii=False, indent=0) + "\n", encoding="utf-8", newline="\n")
