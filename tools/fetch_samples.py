"""Download the recordings the beats are built from: a chosen few hundred notes and hits, all public domain (CC0).

Sources, all on GitHub: sgossner/VCSL and VSCO-2-CE, and the sfzinstruments collections named below.
They land in data-raw/samples/<collection>/ and never go on the site; make_samples.py turns them into small packs that do.
Resumable. Run: python -X utf8 tools/fetch_samples.py [--list]   (--list only shows the sizes)
"""
import json, re, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data-raw/samples"
CAP = 1000e6
SF = "sfzinstruments/"
MICS = "(kickmic|snaremic|oh|room|lofi)"
# collection -> patterns of the files to take; (pattern, n) takes every nth note of an instrument sampled more finely than needed
WANT = {
    SF + "virtuosity_drums": [
        rf"Samples/{MICS}/kick/\w+_kick_snon_vl[1-4]_rr[1-3]\.", rf"Samples/{MICS}/snare/\w+_snare_center_vl(4|8|12|16|20|24|27|30|33|36)\.",
        rf"Samples/{MICS}/snare/\w+_snare_rimshot_vl(4|8|10|12)\.", rf"Samples/{MICS}/snare/\w+_snare_crossstick_vl(4|8|12|16)\.",
        rf"Samples/{MICS}/snare/\w+_snare_(flam|buzz)_vl(6|10)\.", rf"Samples/{MICS}/hh/\w+_hh_closed_vl[1-4]_rr[1-4]\.",
        rf"Samples/{MICS}/hh/\w+_hh_(open|half)_vl[24]_rr[12]\.", rf"Samples/{MICS}/hh/\w+_hh_pedal_vl[123]_rr[12]\.",
        rf"Samples/{MICS}/ride/\w+_ride_ride_vl[123]_rr[1-4]\.", rf"Samples/{MICS}/ride/\w+_ride_bell_vl[23]_rr[12]\.",
        rf"Samples/{MICS}/crash/\w+_crash_crash_vl[23]_rr[12]\.", rf"Samples/{MICS}/[hl]tom/\w+_[hl]tom_center_vl(5|9|13|16)\."],
    SF + "karoryfer.meatbass": [r"Samples/pizz/\w+_vl[23]_rr[12]\."],
    SF + "karoryfer.swagbass": [r"notes/[a-g]b?[1-4]_(p|f)_rr[12]\."],
    SF + "karoryfer.black-and-green-guitars": [r"Samples/green/ord/twang_[a-g]b?\d_mf_rr1\."],
    "sgossner/VSCO-2-CE": [
        r"Solo Violin/Arco Vib/.*_f\.", r"Solo Violin/spic/.*_v2_rr1\.", r"Violin Section/susVib/.*_v2", (r"Cello Section/susvib/.*_v3_1", 2), r"Violin Section/Pizz/.*_v2_rr1", r"Cello Section/pizzT/.*_v2_RR1",
        r"Trumpet/susvib/.*_v2", r"Trumpet/stac/.*_v3_rr1", (r"Tenor Trombone/sus/.*_v3", 2), r"Tuba/sus/.*_v3", r"Tuba/stac/.*_v2_rr1", (r"Flute/susvib/", 1), (r"Clarinet/susLong/.*_v3_rr1", 2), (r"Oboe/Vib/.*_v3", 2),
        (r"Strings/Harp/", 1), r"^Percussion/Marimba/", r"varWood/wood_click_(f|ff|mp)", r"varWood/log_drum/slitdrum\d_ff_1", r"varMetal/Cymbals/clash/", r"varMetal/triangle/2/"],
    SF + "karoryfer-bigcat.cello": [r"Samples/sus/[A-G]b?\d_f_d\."],
    SF + "aliexpress-erhu": [(r"Samples/sus/.*rr1", 2)],
    SF + "ganjo": [(r"Banjo_Common", 2)],
    SF + "karoryfer.emilyguitar": [(r"^notes/.*_f_rr1", 2)],
    SF + "legato_vocal_tutorial": [r"vowel_sustain/a/", r"vowel_short/a/.*rr1"],
    SF + "karoryfer.squidpipes": [(r"long_clean/", 3)],
    SF + "jlearman.SteelDrum": [(r"_4-1\.flac", 2)],
    SF + "karoryfer.caveman-cosmonaut": [(r"Samples/flutes_", 4)],
    SF + "body_percussion": [r"body/(full|half)?stomp_[lr]_vl2_rr[12]"],
    "sgossner/VCSL": [
        (r"Dan Tranh/Normal/.*_f_1", 1), (r"Harpsichord, English/Sustains/Normal/", 3), (r"Pipe Organ/Quiet/", 3), r"Strumstick/Finger/.*vl2_rr1", r"Hohner-Super64/Sustains/Normal/", (r"Kalimba, Kenya/", 2), r"/Didgeridoo/.*_Sus", r"Wine Glasses/Sustains/Slow/",
        r"Timpani 1/Hit/.*_v3_rr1", (r"/Gong 1/", 3), r"/Darbuka/", r"/Finger Cymbals/", r"/Frame Drum/",
        r"Steinway B/.*NoSus_Close_(C|E|G#)[2-5]_vl[24]_rr1\.wav", r"FM Piano/.*[2-6]_vl3\.wav", r"Tenor Saxophone/.*_vl3_rr1\.wav",
        r"Vibraphone/.*Vibes_hard_.*_v2_rr1.*\.wav", r"/Glockenspiel/glock_(loud|medium).*\.wav", r"/Claps/.*\.wav", r"/Cowbells/.*\.wav",
        r"/Shaker, Small/.*\.wav", r"/Tambourine 1/.*_Hit.*\.wav", r"/Tambourine 1/.*_Shake.*\.wav", r"/Claves/Claves.*\.wav", r"/Woodblock/.*\.wav", r"/Conga/.*\.wav", r"/Bongos/.*Hit.*\.wav", r"/Guiro/Guiro.*\.wav", r"/Cabasa/.*\.wav"],
}


def ask(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "genre-map-importer/1.0"}), timeout=60).read()


def listing(repo):
    kept = RAW / "lists" / (repo.split("/")[1] + ".tsv")
    if not kept.exists():
        kept.parent.mkdir(parents=True, exist_ok=True)
        tree = json.loads(ask(f"https://api.github.com/repos/{repo}/git/trees/HEAD?recursive=1"))["tree"]
        kept.write_text("\n".join(f"{t['size']}\t{t['path']}" for t in tree if t["type"] == "blob"), encoding="utf-8")
    return [(int(l.split("\t", 1)[0]), l.split("\t", 1)[1]) for l in kept.read_text(encoding="utf-8").splitlines() if "\t" in l]


def pitch(path):
    m = re.search(r"(?:^|[_ ])([a-gA-G])(#|b)?(-?\d)(?=[_. -])", path.rsplit("/", 1)[-1])
    return ("c d ef g a b".index(m[1].lower()) + {"#": 1, "b": -1, None: 0}[m[2]] + 12 * int(m[3]) if m else 0, path)


def sound(start):
    """A file cut off by a shutdown can have the right size and nothing in it."""
    return start in (b"RIFF", b"fLaC")


def get(job):
    repo, size, path = job
    to = RAW / repo.split("/")[1] / path
    if to.exists() and to.stat().st_size == size and sound(to.open("rb").read(4)):
        return 0
    data = ask(f"https://raw.githubusercontent.com/{repo}/HEAD/{urllib.parse.quote(path)}")
    if len(data) != size or not sound(data[:4]):
        raise ValueError(f"{path}: got {len(data)} of {size} bytes")
    to.parent.mkdir(parents=True, exist_ok=True)
    to.write_bytes(data)
    return size


if __name__ == "__main__":
    jobs = []
    for repo, patterns in WANT.items():
        files = listing(repo)
        for p in patterns:
            p, step = p if isinstance(p, tuple) else (p, 1)
            hit = [(repo, s, f) for s, f in files if re.search(p, f) and f.lower().endswith((".wav", ".flac"))]
            hit = sorted(hit, key=lambda h: pitch(h[2]))[::step]
            print(f"{len(hit):4} files {sum(h[1] for h in hit) / 1e6:6.1f} MB  {repo.split('/')[1]}  {p}")
            jobs += hit
    jobs = sorted(set(jobs))
    total = sum(j[1] for j in jobs)
    print(len(jobs), "files,", round(total / 1e6), "MB")
    if total > CAP:
        sys.exit("Over the 1 GB limit; nothing downloaded.")
    if "--list" in sys.argv:
        sys.exit()
    bad = 0
    with ThreadPoolExecutor(8) as pool:
        for job, done in [(j, pool.submit(get, j)) for j in jobs]:
            try:
                done.result()
            except Exception as err:
                bad += 1
                print("failed:", job[2], err)
    print("done,", bad, "failed")
