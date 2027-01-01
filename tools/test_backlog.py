"""Run: python -X utf8 tools/test_backlog.py"""
import tempfile, unittest
from pathlib import Path
import backlog as b


class Queue(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True); self.db = b.connect(Path(self.dir.name) / "q.db")
        b.add(self.db, "songs", [("Q1", "One", 1), ("Q2", "Two", 2)])
    def tearDown(self): self.db.close(); self.dir.cleanup()
    def state(self, k): return self.db.execute("SELECT state, tries FROM jobs WHERE key = ?", (k,)).fetchone()

    def test_two_workers_never_get_the_same_job(self):
        self.assertEqual(b.take(self.db, "songs"), [("Q1", "One")]); self.assertEqual(b.take(self.db, "songs"), [("Q2", "Two")]); self.assertEqual(b.take(self.db, "songs"), [])
    def test_a_job_left_by_a_crash_comes_back(self):
        b.take(self.db, "songs", 2, now=1000); self.assertEqual(b.take(self.db, "songs", 2, now=1001 + b.LEASE), [("Q1", "One"), ("Q2", "Two")])
    def test_failures_wait_longer_each_time_then_stop(self):
        now = 1000
        for n in range(b.TRIES):
            self.assertIn(("Q1", "One"), b.take(self.db, "songs", 2, now=now)); b.fail(self.db, "songs", "Q1", "x", now=now)
            self.assertNotIn(("Q1", "One"), b.take(self.db, "songs", 2, now=now + 1)); now += 1e6
        self.assertEqual(self.state("Q1"), ("stuck", b.TRIES))
    def test_an_outage_costs_no_try(self):
        b.take(self.db, "songs"); b.release(self.db, "songs", "Q1"); self.assertEqual(self.state("Q1"), ("todo", 0))
    def test_filling_again_keeps_finished_work(self):
        b.finish(self.db, "songs", "Q1", [1]); b.add(self.db, "songs", [("Q1", "One", 1)]); self.assertEqual(self.state("Q1")[0], "done")
    def test_unsourced_research_is_refused(self):
        good = {"desc": "d" * 80, "year": 1970, "when": "1970s", "shaped": [["A", "did it"]], "now": [], "sources": ["https://a.com/x", "https://b.com/y"]}
        self.assertEqual(b.wrong("story", good), "")
        for change in ({"sources": []}, {"sources": ["https://a.com/x"]}, {"desc": "short"}, {"shaped": []}, {"year": "1970"}, {"shaped": ["A"]}, {"now": [["A", "x"]]}, {"now": [[n, "x", "https://one.com/a"] for n in "ABC"]}, {"sources": ["https://en.wikipedia.org/a", "https://en.wikipedia.org/b"]}): self.assertTrue(b.wrong("story", good | change), change)
        self.assertTrue(b.wrong("check", good)); self.assertEqual(b.wrong("check", good | {"changed": "held up"}), ""); self.assertTrue(b.wrong("check", good | {"changed": "x", "desc": "An iconic sound. " * 6}))
    def test_a_changed_story_is_checked_again(self):
        b.add(self.db, "story", [("dub", "Dub", 1)]); b.to_check(self.db); self.assertEqual(b.take(self.db, "check"), [])
        b.finish(self.db, "story", "dub", {"a": 1}); b.to_check(self.db); self.assertEqual(b.take(self.db, "check"), [("dub", "Dub")])
        b.finish(self.db, "check", "dub", {"a": 2}); b.to_check(self.db); self.assertEqual(b.take(self.db, "check"), [])
        self.db.execute("UPDATE jobs SET at = at + 9 WHERE kind = 'story'"); b.to_check(self.db); self.assertEqual(b.take(self.db, "check"), [("dub", "Dub")])
    def test_a_beat_must_play_and_be_sourced(self):
        good = {"bpm": 145, "per": 4, "swing": False, "parts": ["Kick;kick;x.....x..x......", "808;808;8_____8__8______", "Keys;epiano.n9@-12;8_______________"], "facts": [["half time", "https://a.com/x"], ["jazz chords", "https://b.com/y"], ["the 808 follows the roots", "https://b.com/z"]], "songs": ["A, B"], "sure": "confirmed", "changed": "new"}
        self.assertEqual(b.wrong("beats", good), "")
        for change in ({"facts": []}, {"sure": "yes"}, {"bpm": "145"}, {"parts": ["Kick;kazoo;x..."]}, {"parts": ["Kick;kick;x...", "Hats;hat;x.x"]}, {"parts": ["808;808;0_______________", "Pad;pad;1_______________"]}): self.assertTrue(b.wrong("beats", good | change), change)
        b.add(self.db, "beats", [("plugg", "Plugg", 1)]); b.finish(self.db, "beats", "plugg", good); b.to_check(self.db, ("beats",), "beatcheck"); self.assertEqual(b.take(self.db, "beatcheck"), [("plugg", "Plugg")]); self.assertEqual(b.take(self.db, "check"), [])
    def test_a_beat_goes_into_the_book_once(self):
        import merge_beats as m
        s = (m.ROOT / "public/grooves.js").read_text(encoding="utf-8"); r = {"bpm": 99, "per": 4, "swing": True, "parts": ["Kick;kick;x..."]}
        for key, name in (("phonk", "Phonk"), ("made-up", "Made up")):
            one = m.put(s, key, name, r); self.assertEqual(one.count(f"\n{key}|"), 1); self.assertIn("|99/4s|", one); self.assertEqual(m.put(one, key, name, r), one)
    def test_a_beat_cannot_carry_code(self):
        import merge_beats as m
        s = "x`\n`;"; r = {"bpm": 99, "per": 4, "swing": True, "parts": ["Kick;kick;x..."]}
        for key, name, change in (("a`b", "A", {}), ("a", "A`;alert(1);`", {}), ("a", "A${1}", {}), ("a", "A\nb", {}), ("a", "A", {"parts": ["K`;kick;x..."]}), ("a", "A", {"bpm": "9`"})):
            with self.assertRaises(ValueError): m.put(s, key, name, r | change)
        style = b.beatcheck.now()["styles"]; self.assertTrue(b.wrong("beats", {"borrow": next(iter(style)), "why": "same", "sources": ["https://a.com/x"], "parts": ["K`;kick;x"], "sure": "confirmed"}))
    def test_roots_need_a_sourced_parent(self):
        good = {"desc": "d" * 80, "shaped": [["A", "did it"]], "now": [], "sources": ["https://a.com/x", "https://b.com/y"], "gaps": "no branches yet", "changed": "new", "real": True, "place": "Atlanta", "parents": [["Trap", "sub", "drums", "https://a.com/x"]], "kids": [], "wrong": []}
        self.assertEqual(b.wrong("roots", good), ""); self.assertEqual(b.wrong("check", good), "")
        for change in ({"parents": []}, {"parents": [["Trap", "sub", "drums", "my memory"]]}, {"gaps": ""}): self.assertTrue(b.wrong("roots", good | change), change)
        self.assertEqual(b.wrong("roots", {"real": False, "why": "nobody uses it", "instead": "Digicore", "sources": ["https://a.com/x"]}), "")


unittest.main()
