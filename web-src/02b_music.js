// ================= UPBEAT SOUNDTRACK (overrides) =================
Object.assign(SONGS_SRC, {
  title: { bpm: 168, chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G'], wave: 'p0.25', bass: 'calypso', arp: 'roll', drums: { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    lead: 'G5*2 C6*2 E6*2 C6 D6 E6*2 G6*2 E6*2 C6*2  D6*3 B5*1 G5*2 B5*2 D6*4 .*2 B5*2  C6*2 E6*2 A6*2 G6 E6 C6*2 E6*2 A5*4  A5*2 C6*2 F6*3 E6*1 D6*2 C6*2 A5*4  E6*2 G6*2 E6 C6 E6*2 G6*4 A6*2 G6*2  F6*2 D6*2 B5*2 G5*2 B5 C6 D6*2 G5*4  A5*2 C6*2 F6*2 A6*2 G6*2 F6*2 E6*2 D6*2  D6*2 E6*2 F6*2 G6*6 .*4' },
  star: { bpm: 224, tr: -12, chords: ['C', 'F', 'G', 'C', 'Am', 'F', 'G', 'G'], wave: 'p0.25', leadVol: 0.09, bass: 'rock8', arp: 'roll', drums: { k: 'x...x...x...x...', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx' },
    lead: 'C6 C6 G5 C6 E6*2 C6 E6 G6*2 E6 G6 C7*4  A6 A6 F6 A6 C7*2 A6 C7 F6*2 A6 F6 C6*4  B6 B6 G6 B6 D7*2 B6 G6 D6*2 G6 B6 D7*4  C7*2 G6*2 E6*2 C6*2 E6 G6 C7*2 .*4  E6 E6 C6 E6 A6*2 E6 A6 C7*2 A6 E6 A6*4  F6 F6 C6 F6 A6*2 F6 A6 C7*2 A6 F6 C7*4  D7 D7 B6 D7 G7*2 D7 B6 G6*2 B6 D7 G7*4  G6 A6 B6 C7 D7 E7 F#7 G7*9' },
  city: { bpm: 110, swing: 0.15, chords: ['Am', 'Am', 'Dm', 'E', 'Am', 'Am', 'F', 'E'], wave: 'p0.125', leadVol: 0.085, bass: 'funk', arp: 'keys', drums: { k: 'x..x..x...x..x..', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx' },
    lead: 'A5*2 .*1 A5 C6*2 E6*2 D6 C6 A5*2 G5*2 A5*2  .*2 E6*2 D6 C6 D6*2 E6*4 G6*2 E6*2  F6*2 E6 D6 A5*2 D6*2 F6*3 E6 D6*2 C6*2  B5*2 G#5*2 E5*2 G#5*2 B5*4 D6*2 B5*2  A5*2 .*1 A5 C6*2 E6*2 D6 C6 A5*2 G5*2 A5*2  C6*2 E6*2 A6*4 G6*2 E6*2 C6*2 D6*2  C6*2 A5*2 F5*2 A5 C6 F6*4 E6*2 C6*2  E6*2 D6 C6 B5*2 G#5*2 E5*4 .*4' },
  fields: { bpm: 132, chords: ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'G'], wave: 'p0.5', leadVol: 0.07, bass: 'rootfifth', arp: 'pick', drums: { k: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.' },
    lead: 'D5*2 G5*2 B5*2 D6*2 B5*2 A5*2 G5*4  F#5*2 A5*2 D6*4 C6*2 B5*2 A5*4  G5*2 B5*2 E6*3 D6*1 B5*2 G5*2 E5*4  E5*2 G5*2 C6*2 E6*2 D6*4 C6*4  B5*2 D6*2 G6*4 F#6*2 E6*2 D6*4  A5*2 D6*2 F#6*4 E6*2 D6*2 A5*4  G5*2 C6*2 E6*2 G6*2 F#6*2 E6*2 D6*4  D6*2 B5*2 G5*8 .*4' },
});
// livelier tempos + fuller drums on the rest
Object.assign(SONGS_SRC.woods, { bpm: 160, drums: { k: 'x.......x.......', s: '..x...x...x...x.' } });
Object.assign(SONGS_SRC.farm, { bpm: 150, drums: { k: 'x...x...x...x...', s: '..x...x...x...x.', h: 'x.x.x.x.x.x.x.x.' } });
Object.assign(SONGS_SRC.river, { bpm: 120, drums: { k: 'x.......x..x....', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx' } });
Object.assign(SONGS_SRC.town, { bpm: 142, arp: 'roll' });
Object.assign(SONGS_SRC.under, { bpm: 140, bass: 'rock8', drums: { k: 'x...x...x...x...', h: '..x...x...x...x.' } });
Object.assign(SONGS_SRC.boss, { bpm: 165 });
Object.assign(SONGS_SRC.tavern, { bpm: 172 });
Object.assign(SONGS_SRC.zoomies, { bpm: 184, arp: 'roll', drums: { k: 'x...x...x...x...', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx' } });
for (const k in SONGS_SRC) SONGS[k] = compileSong(SONGS_SRC[k]);
