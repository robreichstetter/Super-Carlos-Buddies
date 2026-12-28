// ================= AUDIO =================
let AC = null, master, musicGain, sfxGain, noiseBuf, WAVES = {};
function audioInit() {
  if (AC) { if (AC.state !== 'running') { try { AC.resume(); } catch (e) { } } return; }
  const Ctor = window.AudioContext || window.webkitAudioContext; if (!Ctor) return;
  try { AC = new Ctor({ latencyHint: 'playback' }); } catch (e) { try { AC = new Ctor(); } catch (e2) { AC = null; return; } }
  try { audioSetup(); } catch (e) { console.error('audio setup', e); }
}
function audioSetup() {
  master = AC.createGain(); master.gain.value = 0.45; master.connect(AC.destination);
  musicGain = AC.createGain(); musicGain.gain.value = settings.music ? 0.5 : 0; musicGain.connect(master);
  sfxGain = AC.createGain(); sfxGain.gain.value = settings.sfx ? 0.8 : 0; sfxGain.connect(master);
  noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (const duty of [0.125, 0.25, 0.5]) {
    const n = 48, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    try { WAVES['p' + duty] = AC.createPeriodicWave(re, im); } catch (e) { }
  }
  { // steel drum-ish
    const re = new Float32Array(8), im = new Float32Array(8); im[1] = 1; im[2] = 0.5; im[3] = 0.15; im[5] = 0.25;
    try { WAVES.steel = AC.createPeriodicWave(re, im); } catch (e) { }
  }
  if (Music.pending) { const n = Music.pending; Music.pending = null; Music.play(n, true); }
}
function applyVolumes() { if (!AC) return; musicGain.gain.value = settings.music ? 0.5 : 0; sfxGain.gain.value = settings.sfx ? 0.8 : 0; }
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function noteToMidi(s) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(s); if (!m) return null;
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
  return (parseInt(m[3]) + 1) * 12 + base + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
function setWave(o, w) {
  if (w === 'tri') o.type = 'triangle'; else if (w === 'saw') o.type = 'sawtooth'; else if (w === 'sine') o.type = 'sine'; else if (w === 'sq') o.type = 'square';
  else if (WAVES[w]) o.setPeriodicWave(WAVES[w]); else o.type = 'square';
}
// generic tone
function tone(t, f, dur, wave, vol, dest, o) {
  if (!AC || !sfxGain) return; try { return toneRaw(t, f, dur, wave, vol, dest, o || {}); } catch (e) { }
}
function toneRaw(t, f, dur, wave, vol, dest, o) {
  const osc = AC.createOscillator(), gn = AC.createGain();
  setWave(osc, wave);
  osc.frequency.setValueAtTime(o.from || f, t);
  if (o.from) osc.frequency.exponentialRampToValueAtTime(f, t + (o.slide || 0.05));
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  if (o.vib) { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = o.vibR || 6; lg.gain.value = f * o.vib; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + 0.05); }
  const a = o.attack || 0.005, dec = o.decay;
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.linearRampToValueAtTime(vol, t + a);
  if (dec) gn.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * 0.05), t + Math.min(dur, dec));
  else { gn.gain.setValueAtTime(vol, t + Math.max(a, dur - 0.03)); }
  gn.gain.linearRampToValueAtTime(0.0001, t + dur);
  let node = osc;
  if (o.lp) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; osc.connect(fl); node = fl; }
  node.connect(gn); gn.connect(dest || sfxGain);
  osc.start(t); osc.stop(t + dur + 0.02);
  return osc;
}
function noise(t, dur, vol, type, freq, dest, o) {
  if (!AC || !noiseBuf) return; try { noiseRaw(t, dur, vol, type, freq, dest, o || {}); } catch (e) { }
}
function noiseRaw(t, dur, vol, type, freq, dest, o) {
  const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const fl = AC.createBiquadFilter(); fl.type = type || 'highpass'; fl.frequency.setValueAtTime(freq || 1000, t);
  if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  if (o.q) fl.Q.value = o.q;
  const gn = AC.createGain();
  gn.gain.setValueAtTime(vol, t);
  if (o.am) { // amplitude modulation for growls/pants
    const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = o.am; lg.gain.value = vol * 0.9; l.connect(lg); lg.connect(gn.gain); l.start(t); l.stop(t + dur);
  }
  gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(gn); gn.connect(dest || sfxGain);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}

// ---------- music ----------
function parseChord(c) {
  const m = /^([A-G])(#|b)?(.*)$/.exec(c); let root = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const q = m[3]; let iv = [0, 4, 7];
  if (q === 'm') iv = [0, 3, 7]; else if (q === '7') iv = [0, 4, 7, 10]; else if (q === 'm7') iv = [0, 3, 7, 10]; else if (q === 'dim') iv = [0, 3, 6];
  return { root: (root + 12) % 12, iv };
}
function compileSong(s) {
  const bar = s.bar || 16, len = s.chords.length * bar;
  const lead = new Array(len).fill(null);
  let pos = 0;
  for (let tok of s.lead.trim().split(/\s+/)) {
    let n = 1; const st = tok.indexOf('*'); if (st >= 0) { n = parseInt(tok.slice(st + 1)); tok = tok.slice(0, st); }
    let bend = false; if (tok[0] === '~') { bend = true; tok = tok.slice(1); }
    if (tok !== '.' && tok !== '-' && pos < len) { const mi = noteToMidi(tok); if (mi != null) lead[pos] = { m: mi + (s.tr || 0), n, bend }; }
    pos += n;
  }
  const chords = s.chords.map(parseChord);
  return Object.assign({}, s, { bar, len, leadArr: lead, chordArr: chords });
}
const SONGS_SRC = {
  title: { bpm: 150, chords: ['C', 'C', 'F', 'C', 'G', 'F', 'C', 'G'], wave: 'p0.25', bass: 'calypso', arp: 'stab', drums: { k: 'x.......x.......', h: '..x...x...x...x.' },
    lead: 'E5*2 G5*2 .*1 C6*3 B5*2 G5*2 E5*2 .*2  D5*2 E5*2 C5*2 .*2 G4*2 A4*2 C5*4  F5*2 A5*2 .*1 C6*3 A5*2 F5*2 G5*2 A5*2  G5*3 E5*3 C5*2 D5*2 E5*2 .*4  D5*2 G5*2 B5*2 D6*2 C6*2 B5*2 A5*2 G5*2  A5*2 F5*2 C5*2 F5*2 A5*3 G5*3 F5*2  E5*2 C5*2 G5*2 E5*2 C6*4 .*4  B5*2 A5*2 G5*2 F5*2 E5*2 D5*2 B4*2 G4*2' },
  city: { bpm: 92, swing: 0.18, chords: ['Am', 'Am', 'F', 'G', 'Am', 'Am', 'Dm', 'E'], wave: 'p0.125', bass: 'boom', arp: 'keys', drums: { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xx' },
    lead: 'A4*2 .*2 C5*2 .*1 E5*3 D5*2 C5*2 .*2  .*4 A4*1 C5*1 D5*2 E5*4 G5*2 E5*2  F5*3 E5*1 C5*4 A4*2 C5*2 .*4  D5*2 .*2 B4*2 .*2 G4*4 B4*2 D5*2  A4*2 .*2 C5*2 .*1 E5*3 D5*2 C5*2 .*2  E5*2 G5*2 A5*4 G5*2 E5*2 D5*2 C5*2  D5*4 F5*2 A5*2 G5*3 F5*1 D5*4  E5*2 G#5*2 B5*4 G#5*2 E5*2 .*4' },
  woods: { bpm: 136, chords: ['G', 'C', 'G', 'D', 'G', 'C', 'D', 'G'], wave: 'p0.5', leadVol: 0.07, bass: 'rootfifth', arp: 'banjo', drums: { s: '....x.......x...' },
    lead: 'G5 A5 B5 D6 B5 A5 G5 E5 D5*2 G5*2 B5*2 G5*2  C6*2 B5 A5 G5*2 E5*2 C5*2 E5 G5 C6*2 E6*2  B5*2 D6*2 B5*2 G5*2 A5 B5 A5 G5 E5*2 D5*2  F#5*2 A5*2 D6*2 C6 B5 A5*2 F#5*2 D5*4  G5 A5 B5 D6 E6*2 D6*2 B5*2 A5*2 G5*4  E5*2 G5*2 C6*4 A5*2 G5*2 E5*4  D5*2 F#5*2 A5*2 D6*2 C6*2 A5*2 F#5*2 A5*2  G5*4 D5*2 B4*2 G4*4 .*4' },
  fields: { bpm: 96, chords: ['D', 'G', 'D', 'A', 'D', 'G', 'A', 'D'], wave: 'p0.5', leadVol: 0.06, bass: 'rootfifth', arp: 'pick', drums: { h: '..x...x...x...x.' },
    lead: 'F#5*4 A5*4 F#5*2 E5*2 D5*4  B4*2 D5*2 G5*6 F#5*2 E5*4  F#5*4 A5*2 B5*2 A5*6 .*2  E5*2 F#5*2 E5*2 C#5*2 A4*8  A5*4 D6*4 C#6*2 B5*2 A5*4  G5*2 B5*2 D6*4 B5*2 A5*2 G5*4  F#5*4 E5*4 C#5*2 E5*2 A5*4  D5*12 .*4' },
  farm: { bpm: 120, swing: 0.3, chords: ['A', 'A', 'D', 'A', 'E', 'D', 'A', 'E'], wave: 'p0.25', bass: 'rootfifth', arp: 'chick', drums: { k: 'x.......x.......', s: '....x.......x...' },
    lead: '~C#5*2 E5*2 A5*4 F#5*2 E5*2 C#5*4  E5*2 C#5*2 B4*2 A4*2 ~C#5*8  ~F#5*2 A5*2 D6*4 B5*2 A5*2 F#5*4  E5*4 C#5*2 E5*2 A5*8  ~G#5*2 B5*2 E6*4 D6*2 B5*2 G#5*4  F#5*2 A5*2 F#5*2 D5*2 ~E5*8  C#5*2 E5*2 A5*2 C#6*2 B5*2 A5*2 F#5*2 E5*2  B4*4 D5*4 E5*4 .*4' },
  river: { bpm: 104, chords: ['F', 'Bb', 'F', 'C', 'F', 'Bb', 'C', 'F'], wave: 'steel', leadDecay: 0.25, leadVol: 0.12, bass: 'reggae', arp: 'skank', drums: { k: '........x.......', s: '........x.......', h: '..x...x...x...x.' },
    lead: 'A5*2 C6*2 A5*2 F5*2 G5*2 A5*2 F5*4  D6*2 Bb5*2 F5*2 D5*2 F5*4 .*4  C6*2 A5*2 C6*2 F6*2 E6*2 D6*2 C6*4  Bb5*2 G5*2 E5*2 C5*2 G5*8  A5*2 C6*2 A5*2 F5*2 G5*2 A5*2 Bb5*2 C6*2  D6*4 C6*2 Bb5*2 A5*2 G5*2 F5*4  E5*2 G5*2 Bb5*2 D6*2 C6*4 Bb5*2 G5*2  F5*8 .*8' },
  town: { bpm: 128, chords: ['A', 'D', 'A', 'E', 'A', 'D', 'E', 'A'], wave: 'p0.25', bass: 'rock8', arp: 'stab', drums: { k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    lead: 'E5*2 E5*2 C#5*2 E5*2 F#5*4 E5*4  D5*2 F#5*2 A5*4 F#5*2 E5*2 D5*4  C#5*2 E5*2 A5*4 B5*2 A5*2 E5*4  B4*2 E5*2 G#5*4 F#5*4 E5*4  A5*2 A5*2 B5*2 C#6*2 B5*4 A5*4  F#5*4 A5*4 D6*4 A5*4  G#5*2 F#5*2 E5*2 B4*2 E5*4 G#5*4  A5*12 .*4' },
  under: { bpm: 120, chords: ['Cm', 'Cm', 'Ab', 'G'], wave: 'p0.5', leadVol: 0.07, bass: null, arp: null, drums: {},
    lead: 'C4*2 .*2 C5*2 .*2 Eb4*2 .*2 G4*2 .*2  C4*2 .*2 Bb4*2 .*2 G4*2 .*2 Eb4*2 .*2  Ab3*2 .*2 Ab4*2 .*2 C4*2 .*2 Eb4*2 .*2  G3*2 .*2 G4*2 .*2 B3*2 D4*2 G4*4' },
  boss: { bpm: 150, chords: ['Em', 'Em', 'C', 'D'], wave: 'p0.25', bass: 'rock8', arp: null, drums: { k: 'x...x...x...x...', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.' },
    lead: 'E4 E4 G4 E4 B4*2 E4*2 A#4*2 B4*2 .*4  E4 E4 G4 E4 D5*2 C5*2 B4*4 .*4  C5*2 B4*2 G4*2 E4*2 C5*2 B4*2 G4*4  D5*2 C5*2 A4*2 F#4*2 D4*4 F#4*4' },
  tavern: { bpm: 160, swing: 0.3, chords: ['C', 'F', 'C', 'G', 'C', 'F', 'G', 'C'], wave: 'p0.25', bass: 'walk', arp: 'chick', drums: { k: 'x.......x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    lead: 'E5*2 G5*2 C6*2 G5*2 A5*2 G5*2 E5*4  F5*2 A5*2 C6*2 A5*2 F5*4 .*4  G5*2 E5*2 C5*2 E5*2 G5*8  F5*2 E5*2 D5*2 B4*2 G4*8  E5*2 G5*2 C6*2 G5*2 A5*2 G5*2 E5*4  F5*2 A5*2 C6*2 D6*2 C6*4 A5*4  B5*2 A5*2 G5*2 F5*2 D5*4 B4*4  C5*12 .*4' },
  star: { bpm: 200, chords: ['C', 'F', 'C', 'G'], wave: 'p0.25', bass: 'rock8', arp: null, drums: { k: 'x...x...x...x...', h: '..x...x...x...x.' },
    lead: 'C5 E5 G5 C6 G5 E5 C5 E5 G5 C6 E6 C6 G5 E5 G5 C6  F5 A5 C6 F6 C6 A5 F5 A5 C6 F6 A6 F6 C6 A5 C6 F6  C5 E5 G5 C6 G5 E5 C5 E5 G5 C6 E6 C6 G5 E5 G5 C6  G5 B5 D6 G6 D6 B5 G5 B5 D6 G6 B6 G6 D6 B5 G5 D5' },
  zoomies: { bpm: 170, chords: ['G', 'C', 'G', 'D'], wave: 'p0.25', bass: 'calypso', arp: null, drums: { k: 'x.......x.......', h: 'x.x.x.x.x.x.x.x.' },
    lead: 'G5*2 B5*2 D6*2 B5*2 G5*2 B5*2 D6*4  E6*2 C6*2 G5*2 E5*2 G5*2 C6*2 E6*4  G5*2 B5*2 D6*2 B5*2 G5*2 B5*2 D6*4  F#6*2 D6*2 A5*2 F#5*2 A5*2 D6*2 F#6*4' },
  ending: { bpm: 84, chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'], wave: 'p0.5', leadVol: 0.06, bass: 'rootfifth', arp: 'pick', drums: {},
    lead: 'E5*4 G5*4 C6*6 B5*2  B5*4 D6*4 G5*8  A5*4 C6*4 E6*6 D6*2  C6*4 A5*4 F5*8  G5*4 E5*4 C6*4 E6*4  D6*8 B5*4 G5*4  A5*4 C6*4 F6*4 E6*2 D6*2  C6*16' },
};
const SONGS = {}; for (const k in SONGS_SRC) SONGS[k] = compileSong(SONGS_SRC[k]);

const Music = {
  song: null, name: '', step: 0, nextT: 0, tempo: 1, pending: null,
  play(name, force) {
    if (!force && this.name === name && this.song) return;
    this.name = name; this.song = SONGS[name] || null; this.step = 0; this.tempo = 1;
    if (!AC) { this.pending = name; return; }
    this.nextT = AC.currentTime + 0.06;
  },
  stop() { this.song = null; this.name = ''; this.pending = null; },
  tick() {
    if (!AC || !this.song) return;
    const s = this.song;
    const stepDur = 60 / (s.bpm * this.tempo) / 4;
    if (this.nextT < AC.currentTime - 0.2) this.nextT = AC.currentTime + 0.02;
    while (this.nextT < AC.currentTime + 0.12) {
      let t = this.nextT;
      if (s.swing && this.step % 2 === 1) t += stepDur * s.swing;
      this.schedule(s, this.step, t, stepDur);
      this.nextT += stepDur;
      this.step = (this.step + 1) % s.len;
    }
  },
  schedule(s, st, t, sd) {
    const bar = s.bar, bi = Math.floor(st / bar), bs = st % bar, ch = s.chordArr[bi];
    const ln = s.leadArr[st];
    const mg = musicGain;
    if (ln) {
      const f = mtof(ln.m), dur = ln.n * sd * 0.92;
      tone(t, f, dur, s.wave, s.leadVol || 0.08, mg, { decay: s.leadDecay, from: ln.bend ? f * 0.89 : 0, slide: 0.08, vib: ln.n >= 6 ? 0.008 : 0 });
    }
    const R0 = 36 + ch.root; // bass octave C2
    const bass = s.bass;
    const B = (iv, n, oct) => tone(t, mtof(R0 + iv + (oct || 0) * 12), n * sd * 0.9, 'tri', 0.16, mg);
    if (bass === 'calypso') { if (bs === 0) B(0, 3); if (bs === 6) B(7, 2); if (bs === 8) B(12, 3); if (bs === 12) B(7, 2); if (bs === 14) B(4, 2); }
    else if (bass === 'rootfifth') { if (bs === 0) B(0, 3); if (bs === 8) B(-5, 3); if (bs === 4 || bs === 12) B(bs === 4 ? 0 : -5, 1, 1); }
    else if (bass === 'walk') { if (bs % 4 === 0) B([0, 4, 7, 9][bs / 4], 3); }
    else if (bass === 'reggae') { if (bs === 0) B(0, 4); if (bs === 6) B(7, 2); if (bs === 8) B(12, 2); if (bs === 10) B(7, 2); if (bs === 14) B(0, 2); }
    else if (bass === 'rock8') { if (bs % 2 === 0) B(0, 2); }
    else if (bass === 'funk') { const pat = { 0: 0, 3: 0, 6: 12, 8: 0, 10: 7, 11: 12, 14: 10 }; if (pat[bs] != null) B(pat[bs], bs === 0 || bs === 8 ? 2 : 1); }
    else if (bass === 'boom') { if (bs === 0) B(0, 3); if (bs === 3) B(0, 1); if (bs === 10) B(7, 2); if (bs === 11) B(0, 3); }
    const arp = s.arp, R4 = 60 + ch.root, iv = ch.iv;
    const A = (m, n, v, w) => tone(t, mtof(m), n * sd, w || 'p0.125', v || 0.035, mg, { decay: n * sd * 0.8 });
    if (arp === 'roll') { const seq = [0, 1, 2, 1]; A(R4 + iv[seq[bs % 4]] + (bs % 8 >= 4 ? 12 : 0), 1, 0.022, 'p0.25'); }
    else if (arp === 'banjo') { const pat = [0, 1, 2, 3, 1, 2, 0, 2]; const tones = [iv[0] + 12, iv[1], iv[2], iv[0] + 24]; A(R4 - 12 + tones[pat[bs % 8]] + 12, 1, 0.03); }
    else if (arp === 'pick') { if (bs % 2 === 0) { const seq = [iv[2], iv[1] + 12, iv[2], iv[0] + 12]; A(R4 - 12 + seq[(bs / 2) % 4], 2, 0.03, 'tri'); } }
    else if (arp === 'skank') { if (bs === 4 || bs === 12) iv.slice(0, 3).forEach(x => A(R4 + x, 1, 0.025, 'p0.25')); }
    else if (arp === 'chick') { if (bs === 4 || bs === 12) iv.slice(0, 3).forEach(x => A(R4 + x, 1, 0.022, 'p0.25')); }
    else if (arp === 'stab') { if (bs === 0 || bs === 6 || bs === 10) iv.slice(0, 3).forEach(x => A(R4 + x - 12, 2, 0.02, 'p0.5')); }
    else if (arp === 'keys') { if (bs === 0 || bs === 8) iv.slice(0, 3).forEach(x => A(R4 + x, 6, 0.02, 'tri')); }
    const d = s.drums || {};
    if (d.k && d.k[bs] === 'x') { tone(t, 45, 0.14, 'sine', 0.35, mg, { from: 150, slide: 0.08 }); }
    if (d.s && d.s[bs] === 'x') { noise(t, 0.12, 0.12, 'bandpass', 1800, mg, { q: 0.7 }); }
    if (d.h && d.h[bs] === 'x') { noise(t, 0.035, 0.05, 'highpass', 7000, mg); }
  }
};
setInterval(() => Music.tick(), 25);

// jingles: [[note, steps]...]
function jingle(seq, bpm, wave, vol) {
  if (!AC) return 0; const sd = 60 / bpm / 4; let t = AC.currentTime + 0.03;
  for (const [n, l] of seq) { if (n) { const ns = n.split('+'); ns.forEach(nn => tone(t, mtof(noteToMidi(nn)), l * sd * 0.9, wave || 'p0.25', vol || 0.12, sfxGain)); } t += l * sd; }
  return t - AC.currentTime;
}

// ---------- SFX ----------
const SFX = {
  now() { return AC ? AC.currentTime + 0.01 : 0; },
  jump() { const t = this.now(); tone(t, 640, 0.16, 'p0.25', 0.1, null, { from: 280, slide: 0.12 }); },
  bump() { const t = this.now(); tone(t, 110, 0.08, 'p0.5', 0.15); },
  brk() { const t = this.now(); noise(t, 0.3, 0.3, 'lowpass', 2500, null, { to: 200 }); },
  bone() { const t = this.now(); tone(t, 988, 0.06, 'p0.25', 0.1); tone(t + 0.06, 1319, 0.3, 'p0.25', 0.1, null, { decay: 0.3 }); },
  appear() { const t = this.now(); for (let i = 0; i < 8; i++) tone(t + i * 0.04, 300 + i * 90, 0.05, 'p0.5', 0.08); },
  stomp() { const t = this.now(); tone(t, 120, 0.12, 'sq', 0.15, null, { from: 400, slide: 0.1 }); noise(t, 0.08, 0.15, 'lowpass', 800); },
  kick() { const t = this.now(); noise(t, 0.12, 0.25, 'bandpass', 900); tone(t, 200, 0.1, 'p0.5', 0.1, null, { from: 500 }); },
  fire() { const t = this.now(); tone(t, 250, 0.09, 'p0.25', 0.1, null, { from: 900, slide: 0.08 }); },
  pee() { const t = this.now(); noise(t, 0.9, 0.12, 'bandpass', 4200, null, { q: 1.5 }); },
  dig() { const t = this.now(); for (let i = 0; i < 4; i++) noise(t + i * 0.12, 0.08, 0.25, 'lowpass', 900); },
  thud() { const t = this.now(); tone(t, 70, 0.12, 'tri', 0.3, null, { from: 140 }); },
  warp() { const t = this.now(); for (let i = 0; i < 6; i++) tone(t + i * 0.08, 400 - i * 50, 0.07, 'p0.5', 0.1); },
  oneup() { jingle([['E6', 1], ['G6', 1], ['E7', 1], ['C7', 1], ['D7', 1], ['G7', 2]], 300, 'p0.25', 0.1); },
  pause() { jingle([['E6', 1], ['C6', 1], ['E6', 1], ['C6', 2]], 400); },
  blip() { const t = this.now(); tone(t, 880, 0.04, 'p0.5', 0.07); },
  select() { const t = this.now(); tone(t, 660, 0.05, 'p0.5', 0.08); tone(t + 0.05, 990, 0.08, 'p0.5', 0.08); },
  tick() { const t = this.now(); tone(t, 1600, 0.02, 'p0.5', 0.04); },
  splash() { const t = this.now(); noise(t, 0.35, 0.25, 'bandpass', 1200, null, { to: 300 }); },
  bubble() { const t = this.now(); tone(t, 900, 0.06, 'sine', 0.05, null, { from: 500 }); },
  boing() { const t = this.now(); tone(t, 900, 0.4, 'sine', 0.15, null, { from: 150, slide: 0.3, vib: 0.05, vibR: 18 }); },
  rocket() { const t = this.now(); noise(t, 1.8, 0.3, 'lowpass', 300, null, { to: 3000 }); },
  warn() { const t = this.now(); tone(t, 1200, 0.07, 'p0.5', 0.06); },
  alarm() { const t = this.now(); tone(t, 1480, 0.07, 'p0.5', 0.11); tone(t + 0.09, 1110, 0.07, 'p0.5', 0.11); },
  throwS() { const t = this.now(); noise(t, 0.1, 0.1, 'bandpass', 2500, null, { to: 800 }); },
  spray() { const t = this.now(); noise(t, 0.5, 0.15, 'highpass', 3000, null, { to: 6000 }); },
  // dog voices
  bark(f, vol, dt) {
    if (!AC) return; const t = this.now() + (dt || 0); vol = vol || 0.22;
    tone(t, f * 0.7, 0.14, 'saw', vol, null, { from: f * 1.35, slide: 0.03, lp: f * 4, attack: 0.004, decay: 0.12 });
    tone(t, f * 0.5, 0.12, 'p0.25', vol * 0.5, null, { from: f, slide: 0.04, decay: 0.1 });
    noise(t, 0.09, vol * 0.6, 'bandpass', f * 2.2, null, { q: 2 });
  },
  angel() { if (!AC) return; const t = this.now(); [72, 76, 79, 84, 88].forEach((m, i) => tone(t + i * 0.09, mtof(m), 0.5, 'tri', 0.07, null, { decay: 0.45 })); tone(t, mtof(96), 1.0, 'sine', 0.03, null, { vib: 0.01 }); },
  munch() { if (!AC) return; const t = this.now(); for (let i = 0; i < 3; i++) noise(t + i * 0.16, 0.08, 0.18, 'bandpass', 700 + i * 150, null, { q: 1.5 }); },
  growBarks() { this.bark(1150, 0.2, 0); this.bark(820, 0.2, 0.18); this.bark(560, 0.22, 0.36); },
  shrinkBarks() { this.bark(560, 0.2, 0); this.bark(820, 0.2, 0.18); this.bark(1150, 0.2, 0.36); },
  howl(who) {
    if (!AC) return; const t = this.now();
    if (who === 'carlos') { // frenchie: gruff, broken "aroo-roo-roo"
      const segs = [[300, 520, 0.35], [480, 430, 0.3], [460, 600, 0.45], [580, 380, 0.5]]; let tt = t;
      for (const [a, b, d] of segs) { tone(tt, b, d, 'saw', 0.13, null, { from: a, slide: d * 0.6, lp: 1400, vib: 0.02, vibR: 9 }); noise(tt, d, 0.08, 'bandpass', 800, null, { q: 1, am: 30 }); tt += d * 0.85; }
    } else { // boston: higher, smoother yodel "awooo-oo"
      tone(t, 900, 0.7, 'tri', 0.16, null, { from: 450, slide: 0.5, vib: 0.03, vibR: 6 });
      tone(t + 0.65, 700, 0.5, 'tri', 0.16, null, { from: 950, slide: 0.2, vib: 0.03 });
      tone(t + 1.1, 820, 0.8, 'tri', 0.15, null, { from: 650, slide: 0.3, vib: 0.04, vibR: 5 });
      tone(t, 1800, 1.8, 'sine', 0.03, null, { from: 900, slide: 0.6 });
    }
  },
  chortle() { if (!AC) return; const t = this.now(); for (let i = 0; i < 9; i++) { tone(t + i * 0.055, 2400 + (i % 3) * 300, 0.035, 'sine', 0.09, null, { from: 3200 }); noise(t + i * 0.055, 0.02, 0.05, 'highpass', 5000); } },
  pant(dur) { if (!AC) return; const t = this.now(); for (let i = 0; i < dur * 4; i++) noise(t + i * 0.25, 0.14, 0.09, 'bandpass', 1400 + (i % 2) * 400, null, { q: 1.2 }); },
  yawn() { const t = this.now(); tone(t, 320, 0.9, 'saw', 0.08, null, { from: 700, slide: 0.8, lp: 1200 }); },
  lick() { const t = this.now(); noise(t, 0.06, 0.1, 'bandpass', 3000); noise(t + 0.12, 0.06, 0.1, 'bandpass', 3200); },
  growl(f, dur, vol) { if (!AC) return; const t = this.now(); tone(t, f, dur, 'saw', vol || 0.2, null, { lp: f * 6, vib: 0.08, vibR: 22 }); noise(t, dur, (vol || 0.2) * 0.6, 'lowpass', f * 5, null, { am: 24 }); },
  boof() { const t = this.now(); tone(t, 75, 0.22, 'sine', 0.4, null, { from: 150, slide: 0.06 }); noise(t, 0.12, 0.2, 'lowpass', 500); },
  softWoof() { const t = this.now(); tone(t, 85, 0.4, 'sine', 0.3, null, { from: 140, slide: 0.15 }); tone(t, 170, 0.3, 'tri', 0.08, null, { from: 260, slide: 0.15 }); },
  yaps(n) { for (let i = 0; i < n; i++) this.bark(1700 + Math.random() * 300, 0.14, i * 0.11); },
  death() { Music.stop(); jingle([['C6', 1], ['C#6', 1], ['D6', 2], [null, 6], ['B5', 2], ['F6', 2], [null, 2], ['F6', 2], ['F6', 3], ['E6', 3], ['D6', 2], ['C6', 2], ['E5', 2], [null, 2], ['E5', 2], ['C5', 4]], 300, 'p0.5', 0.11); },
  clear() { jingle([['G4+C5', 2], ['C5+E5', 2], ['E5+G5', 2], ['G5+C6', 2], ['C6+E6', 2], ['E6+G6', 4], ['E6', 4], ['Ab4+C5', 2], ['C5+Eb5', 2], ['Eb5+Ab5', 2], ['Ab5+C6', 2], ['C6+Eb6', 2], ['Eb6+Ab6', 4], ['Eb6', 4], ['Bb4+D5', 2], ['D5+F5', 2], ['F5+Bb5', 2], ['Bb5+D6', 2], ['D6+F6', 2], ['F6+Bb6', 4], ['B6', 1], ['B6', 1], ['B6', 1], ['C7', 8]], 420, 'p0.25', 0.09); },
  gameover() { Music.stop(); jingle([['C5', 3], [null, 3], ['G4', 3], [null, 3], ['E4', 4], ['A4', 2], ['B4', 2], ['A4', 2], ['Ab4', 2], ['Bb4', 2], ['Ab4', 2], ['G4', 2], ['F4', 2], ['G4', 8]], 260, 'p0.5', 0.12); },
};
