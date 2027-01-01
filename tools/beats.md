# Getting a beat right

A beat is a short loop that someone who loves the style would recognise within two bars. Most people notice the drums first, then the bass, then the chords.

## Find out, in this order
1. **Tempo**, and whether it is felt in half time or double time.
2. **The drum pattern**: where the kick, snare or clap and hats land. Is it straight or swung? What is the giveaway (rolls, an off-beat hat, a clave, a dembow)?
3. **The bass**: does it follow the kick, the chord roots, or its own line?
4. **Harmony**: the kind of chords, how often they change, a typical progression, the scale. Outside Western styles, use the style's own system: tala, maqam, clave, colotomic cycle.
5. **The signature instrument** and how it is played.
6. **How long the loop is.** If the chords take four bars to come round, write four bars. One bar on repeat was the biggest fault in the old beats.

## What counts as a source
Good: lessons by people who make the style, producer interviews, drum and music teaching books and sites, university and ethnomusicology pages, published transcriptions. Use at least two that don't copy each other.
Best of all: a producer's own grid on screen. Open a tutorial video with the sound off, pause where the piano roll or channel rack and the tempo show, and read the steps off it. Two producers' grids that match make a beat confirmed. Written guides alone got rage's hats and kick wrong.
Weak: tempo databases (they often double or halve), generic "how to make a beat" pages, sellers of sample packs, other AI text. Never your own memory alone. If a source gives no pattern, say so in gaps and set sure to likely or thin.
Look for what the named recordings really do, not only what the genre is said to be. Old and regional styles vary: pick the most typical form and name it in gaps.
Never copy the melody of a real song. Write a new tune from the scale and the habits of the style.

## Tools
- tools/beatcheck.py is run for you by `save`: playable, even lengths, no long note a semitone above the bass.
- librosa, numpy and scipy are installed, for tempo and onset questions about audio files already in this project. Download no audio, and never take audio from YouTube or a streaming site.

## Writing it
Part line: `Name;instrument.chord@shift;steps`. 16 steps are one bar of 4/4 when per is 4.
- Struck things: `x` main, `o` low or open sound, `-` light touch, `r` `t` `q` roll 2, 3 or 4 hits into a step, `.` nothing.
- Tuned things: `0-9a-z` are semitones up from the instrument's own low note (C), `_` holds, `.` is silence. `@-12` is an octave down.
- Chord kinds: `M m 5 7 m7 M7 sus 8`; `n` and `d` pick the right chord in C minor or C major; `n9` does that with the sevenths and ninths of R&B and jazz. The digit is the root.
- Shorter parts repeat. 8 parts at most, 128 steps at most. List the instruments with `python -X utf8 tools/backlog.py instruments`.
- Keep every part in one key. Leave space. Four to seven parts is usually right.

## The answer
{"bpm": 145, "per": 4, "swing": false, "parts": ["Kick;kick;x.....x..x......", ...],
 "facts": [["what the source says, in your own words", "full web address"], at least 3],
 "songs": ["Artist, Title", 2 to 5 recordings it is typical of],
 "sure": "confirmed" (two independent sources agree on tempo and pattern), "likely" (one good source, or only part of it) or "thin",
 "changed": "what was wrong before, or that it held up", "gaps": "what nobody could settle", "clash": "only if the style really wants notes a semitone above the bass"}
If a genre has no beat at all, such as a lullaby or chant, write the pulse and tune it really has. If borrowing the other style's beat is right, answer {"borrow": "<style id>", "why": "...", "sources": [...]}.
