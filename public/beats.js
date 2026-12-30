// Arranged beats, written for studio.js, which explains the format.

const trap = {
  id: 'trap', name: 'Trap', bpm: 142, per: 4, bar: 16, swing: 0, loop: 1,
  tracks: [
    { id: 'kick', label: 'Kick', pack: 'trap', bus: 'drums', gain: .23, room: .05, clips: { A: { kick: '9.....8...8.....|9......7...8....|9.....8...8.....|9......7..8..7..' }, B: { kick: '9.....8...8..7..|9......7...8..7.|9..7..8...8.....|9......7..8..7.8' }, fill: { kick: '9.....8.........' } } },
    { id: 'snare', label: 'Snare', pack: 'trap', bus: 'drums', gain: .23, room: .06, loose: .002, clips: { A: { snare: '........9.......', clap: '........8.......' }, B: { snare: '........9.......', clap: '........8......5' }, fill: { snare: '........9..5.7r9', clap: '........8.......' } } },
    { id: 'hats', label: 'Hats', pack: 'trap', bus: 'drums', gain: .3, pan: .12, loose: .003, clips: {
      A: { hat: '8.6.8.6.8.6.8.6.|8.6.8.6.8.6.r.t.|8.6.8.6.8.668.6.|8.6.t.6.8.6.q.r.', open: '................|................|..............7.|................' },
      B: { hat: '8.668.6.8.6.r.6.|8.6.8.t.8.6.8.rr|8.668.6.q.6.8.6.|8.6.r.6.8.t.q.q.', open: '................|......7.........|................|......7.........' } } },
    { id: 'perc', label: 'Percussion', pack: 'trap', bus: 'drums', gain: .16, pan: -.35, room: .15, hall: .1, clips: { A: { rim: '...6..........6.|...6......6.....', perc: '................|.............7.5' } } },
    { id: '808', label: '808', pack: '808', gain: .31, drive: 1.3, duck: .55, back: .05, loose: 0, clips: {
      A: '0:C2/5 6:C2/3.5 10:Eb2/5>C2 | 0:Ab1/6 7:Ab1/3 11:Ab1/5 | 0:F1/5 6:F1/3.5 10:Ab1/5>F1 | 0:G1/6 7:G1/3 10:G1/3 13:B1/3',
      B: '0:C2/5 6:C2/3.5 10:Eb2/3 13:G2/3>C2 | 0:Ab1/6 7:Ab1/3 11:C2/3 14:Ab1/2 | 0:F1/3 3:F1/3 6:F1/3.5 10:Ab1/5>F1 | 0:G1/6 7:G1/3 10:G1/3 13:B1/1.8 15:D2/1' } },
    { id: 'piano', label: 'Piano', pack: 'piano', gain: .42, low: 2600, high: 110, hall: .35, duck: .22, strum: .012, clips: {
      A: '0:C3+G3+Eb4+G4/15.5@5 | 0:Ab2+Eb3+C4+G4/15.5@5 | 0:F2+C3+Ab3+Eb4/15.5@5 | 0:G2+D3+B3+F4/15.5@5' } },
    { id: 'bells', label: 'Bells', pack: 'bells', gain: .29, pan: -.12, low: 6500, hall: .4, room: .1, duck: .12, clips: {
      A: '0:G5/3@8 3:Eb5/3 6:D5/2@6 8:Eb5/4 12:C5/4@6 | 0:C5/3 3:Eb5/3 6:G5/2 8:Ab5/6@8 14:G5/2@6 | 0:F5/3@8 3:Ab5/3 6:G5/2@6 8:F5/4 12:Eb5/2@6 14:D5/2@6 | 0:D5/6@8 6:B4/2@6 8:D5/4 12:F5/2 14:D5/2@6' } },
    { id: 'guitar', label: 'Guitar', pack: 'guitar', gain: .38, pan: .3, high: 220, low: 4200, hall: .3, room: .12, duck: .15, clips: {
      A: '2:C4/2@6 4:Eb4/2 6:G4/4 11:Eb4/2@6 13:D4/3 | 2:C4/2@6 4:Eb4/2 6:Ab4/4 11:G4/2@6 13:Eb4/3 | 2:C4/2@6 4:F4/2 6:Ab4/4 11:G4/2@6 13:F4/3 | 2:B3/2@6 4:D4/2 6:G4/4 11:F4/2@6 13:D4/3' } },
  ],
  song: [
    { bars: 4, play: { piano: 'A', bells: 'A' }, open: [420, 7000] },
    { bars: 8, play: { kick: 'A+fill', snare: 'A+fill', hats: 'A', 808: 'A', piano: 'A', bells: 'A' }, crash: true },
    { bars: 8, play: { kick: 'B+fill', snare: 'B+fill', hats: 'B', perc: 'A', 808: 'B', piano: 'A', guitar: 'A' }, crash: true },
    { bars: 4, play: { hats: 'A', piano: 'A', guitar: 'A' }, open: [900, 9000] },
    { bars: 8, play: { kick: 'B+fill', snare: 'B+fill', hats: 'B', perc: 'A', 808: 'B', piano: 'A', bells: 'A', guitar: 'A' }, crash: true },
  ],
};

const boombap = {
  id: 'boom-bap', name: 'Boom bap', bpm: 89, per: 4, bar: 16, swing: .3, loop: 1,
  tracks: [
    { id: 'kick', label: 'Kick', pack: 'dusty', bus: 'drums', gain: .34, room: .05, clips: { A: { kick: '9......7..8.....|9.....6...8..5..' }, B: { kick: '9..5...7..8.....|9.....6..78...5.' }, fill: { kick: '9......7..8.....' } } },
    { id: 'snare', label: 'Snare', pack: 'dusty', bus: 'drums', gain: .34, room: .07, loose: .004, clips: { A: { snare: '....9..2....9..3|....9..2.2..9...' }, B: { snare: '....9..2....9..3|....9..2.2..9.24' }, fill: { snare: '....9..2..6.8566' } } },
    { id: 'hats', label: 'Hats', pack: 'dusty', bus: 'drums', gain: .28, pan: .15, late: .006, loose: .007, clips: { A: { hat: '8.5.7.538.5.7.5.|8.5.7.538.5.7...', open: '................|..............7.' } } },
    { id: 'crackle', label: 'Vinyl', pack: 'dusty', gain: .19, loose: 0, clips: { A: { crackle: '9...............' } } },
    { id: 'bass', label: 'Upright bass', pack: 'upright', gain: .9, low: 1900, duck: .3, late: .008, loose: .007, clips: {
      A: '0:D2/3@8 3:D2/2@5 6:F2/3 10:A2/3 14:C3/2@6 | 0:G1/4@8 6:G1/2@5 8:B1/3 11:D2/3 14:F2/2@6 | 0:C2/4@8 6:E2/3 10:G2/3 13:E2/2@6 | 0:A1/4@8 5:A1/2@5 8:C#2/3 11:E2/3 14:C#2/2@6' } },
    { id: 'keys', label: 'Electric piano', pack: 'epiano', gain: .31, pan: -.18, low: 3200, high: 130, room: .12, hall: .12, duck: .2, late: .012, loose: .008, strum: .011, clips: {
      A: '0:D3+F3+A3+C4+E4/7@6 10:F3+A3+C4+E4/5@5 | 0:F3+A3+B3+E4/7@6 11:F3+A3+B3+E4/4@5 | 0:E3+G3+B3+D4/7@6 10:E3+G3+B3+D4/5@5 | 0:G3+C#4+F4+A4/7@6 11:G3+C#4+E4/4@5' } },
    { id: 'vibes', label: 'Vibraphone', pack: 'vibes', gain: .31, pan: .28, low: 5200, hall: .25, room: .1, duck: .12, late: .01, loose: .009, clips: {
      A: '2:A4/2 4:C5/2 6:E5/6@8 | 3:D5/2@6 6:B4/5 | 2:G4/2 4:B4/2 6:D5/6@8 | 3:C#5/2@6 6:A4/6' } },
    { id: 'sax', label: 'Saxophone', pack: 'sax', gain: .46, pan: .06, low: 4600, high: 180, hall: .28, room: .15, duck: .1, late: .016, loose: .01, clips: {
      A: '4:A3/2@6 6:C4/2 8:D4/3 11:F4/5@8 | 2:E4/2 4:D4/3 8:B3/6@6 | 4:G3/2@6 6:B3/2 8:D4/3 11:E4/5@8 | 2:C#4/3 6:A3/8@6' } },
  ],
  song: [
    { bars: 4, play: { crackle: 'A', keys: 'A', vibes: 'A' }, open: [500, 3800] },
    { bars: 8, play: { crackle: 'A', kick: 'A+fill', snare: 'A+fill', hats: 'A', bass: 'A', keys: 'A', vibes: 'A' } },
    { bars: 8, play: { crackle: 'A', kick: 'B+fill', snare: 'B+fill', hats: 'A', bass: 'A', keys: 'A', sax: 'A' } },
    { bars: 4, play: { crackle: 'A', hats: 'A', bass: 'A', vibes: 'A' } },
    { bars: 8, play: { crackle: 'A', kick: 'B+fill', snare: 'B+fill', hats: 'A', bass: 'A', keys: 'A', vibes: 'A', sax: 'A' } },
  ],
};

const house = {
  id: 'house', name: 'House', bpm: 123, per: 4, bar: 16, swing: .16, loop: 2,
  tracks: [
    { id: 'kick', label: 'Kick', pack: 'house', bus: 'drums', gain: .23, room: .03, clips: { A: { kick: '9...9...9...9...' }, fill: { kick: '9...9...9.......' } } },
    { id: 'snare', label: 'Clap', pack: 'house', bus: 'drums', gain: .23, room: .05, loose: .002, clips: { A: { clap: '....8.......8...|....8.......8..4' }, fill: { clap: '....8.......8.r8', snare: '..........5.6.77' } } },
    { id: 'hats', label: 'Hats', pack: 'house', bus: 'drums', gain: .36, pan: .1, loose: .003, clips: { A: { open: '..8...8...8...8.', hat: '6.......6.......' }, B: { open: '..8...8...8...8.', hat: '65.565.565.565.5', ride: '5...5...5...5...' } } },
    { id: 'shaker', label: 'Shaker', pack: 'perc', bus: 'drums', gain: .16, pan: -.3, room: .06, clips: { A: { shaker: '7463746374637463' } } },
    { id: 'congas', label: 'Congas', pack: 'perc', bus: 'drums', gain: .12, pan: .32, room: .16, clips: { A: { conga: '...7..6....7..5.|...7..6...57....', low: '..........7.....|.............7.6', slap: '......5.........|......5...5.....' } } },
    { id: 'bass', label: 'Bass', pack: 'synthbass', gain: .88, duck: .7, back: .09, loose: .002, clips: {
      A: '2:A1/1.5@8 5:A1/1@6 6:A1/2 10:A1/1.5@8 13:C2/1@6 14:E2/2 | 2:F1/1.5@8 5:F1/1@6 6:F1/2 10:F1/1.5@8 13:A1/1@6 14:C2/2 | 2:D2/1.5@8 5:D2/1@6 6:D2/2 10:D2/1.5@8 13:F2/1@6 14:D2/2 | 2:E2/1.5@8 5:E2/1@6 6:E2/2 10:E1/1.5@8 13:G1/1@6 14:G#1/2' } },
    { id: 'piano', label: 'Piano', pack: 'piano', gain: .26, high: 170, hall: .14, room: .1, duck: .4, back: .09, strum: .003, clips: {
      A: '0:A3+C4+E4+G4/2@8 3:A3+C4+E4+G4/2 6:A3+C4+E4+G4/3 10:A3+C4+E4+G4/2 13:B3+D4+G4/2@6 | 0:A3+C4+E4+G4/2@8 3:A3+C4+E4+G4/2 6:A3+C4+F4+G4/3 10:A3+C4+E4+G4/2 13:A3+C4+E4/2@6 | 0:A3+C4+F4+E5/2@8 3:A3+C4+F4+E5/2 6:A3+C4+F4+D5/3 10:A3+C4+F4+D5/2 13:A3+C4+F4+C5/2@6 | 0:G3+B3+D4+B4/2@8 3:G3+B3+D4+B4/2 6:G3+B3+D4+B4/3 10:G#3+B3+D4+E4/2 13:G#3+B3+E4/2@6' } },
    { id: 'keys', label: 'Electric piano', pack: 'epiano', gain: .24, high: 200, pan: -.15, hall: .3, duck: .5, back: .1, clips: { A: '0:C4+E4+G4+B4/15.5@5 | 0:C4+E4+G4+A4/15.5@5 | 0:C4+E4+F4+A4/15.5@5 | 0:B3+D4+E4+G4/15.5@5' } },
    { id: 'vibes', label: 'Vibraphone', pack: 'vibes', gain: .25, pan: .22, hall: .35, duck: .25, clips: { A: '0:E5/3@8 3:D5/3 6:C5/2 8:E5/4 14:G5/2 | 0:E5/3@8 3:C5/3 6:A4/6 | 0:D5/3@8 3:C5/3 6:A4/2 8:F5/4 14:E5/2 | 0:D5/3@8 3:B4/3 6:G#4/6' } },
  ],
  song: [
    { bars: 4, play: { kick: 'A', shaker: 'A', keys: 'A' }, open: [380, 5000] },
    { bars: 4, play: { kick: 'A+fill', snare: 'A+fill', hats: 'A', shaker: 'A', bass: 'A', keys: 'A' }, crash: true },
    { bars: 8, play: { kick: 'A+fill', snare: 'A+fill', hats: 'A', shaker: 'A', congas: 'A', bass: 'A', piano: 'A' }, crash: true },
    { bars: 8, play: { kick: 'A+fill', snare: 'A+fill', hats: 'B', shaker: 'A', congas: 'A', bass: 'A', piano: 'A', vibes: 'A' }, crash: true },
    { bars: 4, play: { shaker: 'A', congas: 'A', keys: 'A', piano: 'A' }, open: [600, 14000] },
  ],
};

const jazz = {
  id: 'jazz', name: 'Jazz', bpm: 148, per: 3, bar: 12, swing: 0, loop: 1,
  tracks: [
    { id: 'ride', label: 'Cymbals', pack: 'kit', bus: 'drums', gain: .52, room: .16, loose: .007, clips: { A: { ride: '7..8.56..8.5', pedal: '...8.....8..' }, B: { ride: '7..8.56..8.5|7..8.57..8.6', pedal: '...8.....8..' }, fill: { ride: '7..8........', pedal: '...8.....8..' } } },
    { id: 'snare', label: 'Snare', pack: 'kit', bus: 'drums', gain: .52, room: .16, loose: .007, clips: { A: { snare: '.....2......|........3..2|............|..3.....2...' }, B: { snare: '..2..4.....3|........5...|.....3..2...|..4..2...4.2' }, fill: { snare: '.....4.56...', tom: '........7...', floor: '.........7.8' } } },
    { id: 'kick', label: 'Kick', pack: 'kit', bus: 'drums', gain: .52, room: .12, clips: { A: { kick: '3..2..3..2..' }, B: { kick: '3..2..3..4..|3..2.5...2..' }, fill: { kick: '3..2.......8' } } },
    { id: 'bass', label: 'Upright bass', pack: 'upright', gain: .7, room: .08, late: -.004, loose: .006, clips: {
      A: '0:C2/3@8 3:Eb2/3 6:G2/3 9:E2/3 | 0:F2/3@8 3:A2/3 6:C3/3 9:A2/3 | 0:Bb2/3@8 3:F2/3 6:D2/3 9:F#2/3 | 0:G2/3@8 3:F2/3 6:D2/3 9:Db2/2 11:Db2/1@5 | 0:C2/3@8 3:D2/3 6:Eb2/3 9:E2/3 | 0:F2/3@8 3:Eb2/3 6:C2/3 9:Db2/3 | 0:D2/3@8 3:F2/3 6:A2/3 9:Ab2/2 11:Ab2/1@5 | 0:G2/3@8 3:F2/3 6:D2/3 9:Db2/3' } },
    { id: 'piano', label: 'Piano', pack: 'piano', gain: .33, pan: -.24, room: .14, hall: .06, late: .008, loose: .01, strum: .006, clips: {
      A: '0:Eb3+G3+Bb3+D4/3@6 5:Eb3+G3+Bb3+D4/2@5 | 2:Eb3+G3+A3+D4/2@6 8:Eb3+G3+A3+D4/3@5 | 0:D3+F3+A3+C4/4@6 | 5:F3+Ab3+B3+Eb4/3@6 11:F3+Ab3+B3+Eb4/1@5 | 3:Eb3+G3+Bb3+D4/2@6 8:Eb3+G3+Bb3+D4/3@6 | 5:Eb3+G3+A3+D4/4@6 | 0:F3+A3+C4+E4/3@6 5:F3+A3+C4+E4/2@5 | 2:F3+Ab3+B3+Eb4/2@6 8:F3+Ab3+B3+Eb4/3@6' } },
    { id: 'sax', label: 'Saxophone', pack: 'sax', gain: .76, pan: .1, room: .14, hall: .12, late: .012, loose: .009, clips: {
      A: '3:G3/2@6 5:Bb3/1 6:D4/2@8 8:C4/1@6 9:Bb3/2 11:G3/1@5 | 0:A3/5@8 8:C4/1@6 9:A3/2 11:F3/1@5 | 0:D3/2@6 2:F3/1 3:A3/2 5:C4/5@8 | 3:B3/2 5:Ab3/1@6 6:F3/2 8:Eb3/1@6 9:D3/3 | 0:Eb3/2@6 2:G3/1@6 3:Bb3/2 5:D4/1 6:Eb4/5@8 | 0:D4/2 2:C4/1@6 3:A3/2 5:G3/1@6 6:F3/5 | 0:F3/2@6 2:A3/1@6 3:C4/2 5:E4/1 6:D4/2@8 8:C4/1@6 9:A3/2 11:Ab3/1@6 | 0:G3/8@7' } },
    { id: 'vibes', label: 'Vibraphone', pack: 'vibes', gain: .44, pan: .3, room: .12, hall: .1, late: .008, loose: .01, clips: {
      A: '0:Eb5/2@8 2:D5/1@6 3:Bb4/2 5:G4/4 | 2:A4/1@6 3:C5/2 5:Eb5/1 6:D5/5@8 | 0:C5/2 2:A4/1@6 3:F4/2 5:D4/4 11:F4/1@5 | 0:Ab4/2 2:B4/1@6 3:Eb5/3@8 8:D5/1@6 9:B4/2 | 0:Bb4/3@8 5:G4/1@6 6:Bb4/2 8:D5/1 9:C5/3 | 2:A4/1@6 3:G4/2 5:F4/1@6 6:Eb4/5 | 0:E4/2 2:F4/1@6 3:A4/2 5:C5/1 6:E5/5@8 | 0:Eb5/2 2:D5/1@6 3:B4/2 5:Ab4/1@6 6:G4/6' } },
  ],
  song: [
    { bars: 4, play: { ride: 'A+fill', snare: 'A+fill', kick: 'A+fill', bass: 'A', piano: 'A' } },
    { bars: 8, play: { ride: 'A+fill', snare: 'A+fill', kick: 'A+fill', bass: 'A', piano: 'A', sax: 'A' }, crash: true },
    { bars: 8, play: { ride: 'B+fill', snare: 'B+fill', kick: 'B+fill', bass: 'A', piano: 'A', vibes: 'A' } },
    { bars: 8, play: { ride: 'B+fill', snare: 'B+fill', kick: 'B+fill', bass: 'A', piano: 'A', sax: 'A' }, crash: true },
  ],
};

export const BEATS = new Map([trap, boombap, house, jazz].map(b => [b.id, b]));
