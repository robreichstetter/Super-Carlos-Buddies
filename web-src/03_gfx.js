// ================= GRAPHICS =================
const DOGPAL = {
  carlos: { base: '#5b606a', dark: '#3a3e45', light: '#7a808b', leg: '#5b606a', legFar: '#43474e', muzzle: '#4c5058', chest: null, harness: '#d62f35', harnessD: '#8c1820', letter: 'C', stripe: null, ear: '#c48a8f' },
  arlo: { base: '#5e3d27', dark: '#2b1a10', light: '#7a5235', leg: '#f2f2f2', legFar: '#cfcfcf', muzzle: '#f2f2f2', chest: '#f2f2f2', harness: '#f08a24', harnessD: '#a65410', letter: 'A', stripe: '#2b1a10', ear: '#c48a8f' }
};
const MINI = { C: ['111', '100', '100', '100', '111'], A: ['010', '101', '111', '101', '101'] };
function miniLetter(lx, ly, ch, col) {
  const gl = MINI[ch]; if (!gl) return;
  const dx0 = SF ? SX + Math.round(SW * SC) - Math.round(lx * SC) - 3 : SX + Math.round(lx * SC);
  const dy0 = SY + Math.round(ly * SC);
  g.fillStyle = col;
  for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (gl[y][x] === '1') g.fillRect(dx0 + x, dy0 + y, 1, 1);
}
function dogHead(P, hx, hy, o) {
  // bat ears
  p(hx, hy - 3, 2, 3, P.base); p(hx + 3, hy - 3, 2, 3, P.base);
  p(hx + 1, hy - 2, 1, 2, P.ear); p(hx + 4, hy - 2, 1, 2, P.ear);
  p(hx, hy, 6, 6, P.base); p(hx, hy, 6, 1, P.light); p(hx, hy + 5, 5, 1, P.dark);
  if (P.chest) { p(hx + 3, hy - 1, 1, 3, '#f2f2f2'); }
  if (P.stripe) { p(hx + 1, hy + 1, 1, 3, P.stripe); }
  p(hx + 5, hy + 2, 2, 3, P.muzzle); p(hx + 6, hy + 2, 1, 1, '#111');
  if (o.dead) { p(hx + 3, hy + 1, 1, 1, '#111'); p(hx + 4, hy + 2, 1, 1, '#111'); p(hx + 4, hy + 1, 1, 1, '#111'); p(hx + 3, hy + 2, 1, 1, '#111'); }
  else if (o.eyesClosed) p(hx + 3, hy + 2, 2, 1, '#111');
  else { p(hx + 3, hy + 1, 2, 2, '#111'); p(hx + 3, hy + 1, 1, 1, '#fff'); }
  if (o.mouthOpen) { p(hx + 5, hy + 4, 2, 2, '#6a1824'); p(hx + 5, hy + 5, 1, 1, '#f07090'); }
  else p(hx + 5, hy + 4, 2, 1, '#262626');
  if (o.tongue) p(hx + 5, hy + 5, 1, o.tongue, '#f07090');
}
function dogLegs(P, pose, f) {
  const L = (x, y, w, h, far) => p(x, y, w, h, far ? P.legFar : P.leg);
  if (pose === 'jump' || pose === 'climb' || pose === 'dead') {
    L(1, 10, 2, 2, 1); L(0, 9, 3, 2); L(11, 10, 2, 2, 1); L(12, 9, 3, 2);
  } else if (pose === 'swim') {
    const a = f % 2; L(0, 9 + a, 3, 2, 1); L(1, 10 - a, 3, 2); L(12, 9 + a, 3, 2, 1); L(13, 10 - a, 3, 2);
  } else if (pose === 'run' || pose === 'dig') {
    const fr = f % 4;
    const sets = [[0, 4, 9, 13], [2, 4, 10, 11], [4, 1, 13, 9], [2, 4, 10, 11]];
    const s = sets[fr]; const hh = fr % 2 ? 4 : 3;
    L(s[1], 10, 2, hh, 1); L(s[2], 10, 2, hh, 1); L(s[0], 10, 2, hh); L(s[3], 10, 2, hh);
  } else if (pose === 'pee') {
    L(4, 10, 2, 4, 1); L(9, 10, 2, 4, 1); L(11, 10, 2, 4); L(-1, 6, 4, 2);
  } else if (pose === 'skid') {
    L(1, 10, 2, 4, 1); L(3, 10, 2, 4); L(12, 10, 2, 4, 1); L(14, 10, 2, 4);
  } else { L(4, 10, 2, 4, 1); L(9, 10, 2, 4, 1); L(2, 10, 2, 4); L(11, 10, 2, 4); }
}
function drawSquirrel(lx, ly, t, f) {
  const c = '#8a6440', d = '#5e4028', bl = '#e8d4b0';
  const wv = Math.sin(t * 0.4) * 2;
  // tail flowing
  p(lx - 5, ly - 4 + wv, 4, 4, c); p(lx - 7, ly - 8 + wv * 1.5, 4, 5, c); p(lx - 6, ly - 10 + wv * 2, 3, 3, d);
  p(lx - 3, ly - 1, 3, 3, c);
  p(lx, ly, 5, 4, c); p(lx + 1, ly + 2, 3, 2, bl);
  p(lx + 4, ly - 3, 4, 4, c); p(lx + 4, ly - 5, 1, 2, d); p(lx + 6, ly - 2, 1, 1, '#111'); p(lx + 8, ly - 1, 1, 1, '#222');
  p(lx + 5, ly + 3, 2, 1, d);
}
function drawDog(x, y, o) {
  const P = DOGPAL[o.who]; const sc = o.sc || 1;
  sb(x, y, 18, o.flip, sc);
  const pose = o.pose || 'stand', f = o.frame || 0;
  if (pose === 'sit') {
    p(1, 8, 7, 6, P.base); p(1, 8, 7, 1, P.light); p(2, 12, 7, 2, P.leg);
    p(7, 3, 5, 9, P.base); if (P.chest) p(10, 4, 2, 8, P.chest);
    p(7, 5, 3, 4, P.harness); p(7, 5, 3, 1, P.harnessD);
    p(9, 9, 2, 5, P.legFar); p(11, 9, 2, 5, P.leg);
    p(0, 12, 2, 2, P.dark);
    dogHead(P, 9, -3, o);
    p(8, 1, 2, 3, o.collar || '#fff'); p(10, 3, 1, 1, '#f8d030');
    if (o.food) { drawFoodLocal(o.food, 14, -1, o.bites || 0); p(11, 3, 2, 4, P.leg); p(12, 1, 4, 2, P.leg); p(11, 5, 2, 3, P.legFar); p(12, 4, 4, 2, P.legFar); }
    return;
  }
  if (pose === 'curl' || pose === 'stretch' || pose === 'sploot' || pose === 'cuddle') {
    if (pose === 'curl') { p(1, 11, 3, 2, P.dark); p(2, 9, 13, 5, P.base); p(4, 8, 9, 1, P.base); p(4, 8, 9, 1, P.light); if (P.stripe) for (let i = 4; i < 12; i += 2) p(i, 10, 1, 3, P.stripe); p(4, 9, 4, 3, P.harness); dogHead(P, 11, 8, o); p(10, 9, 1, 4, o.collar || '#fff'); }
    else if (pose === 'sploot') { p(-4, 12, 7, 2, P.leg); p(3, 10, 10, 4, P.base); p(3, 10, 10, 1, P.light); if (P.stripe) for (let i = 4; i < 12; i += 2) p(i, 11, 1, 2, P.stripe); p(5, 10, 4, 3, P.harness); p(13, 12, 5, 2, P.leg); dogHead(P, 12, 7, o); p(11, 9, 2, 4, o.collar || '#fff'); }
    else if (pose === 'stretch') { p(-3, 11, 4, 1, P.leg); p(-3, 13, 4, 1, P.legFar); p(1, 9, 12, 5, P.base); p(1, 9, 12, 1, P.light); if (P.stripe) for (let i = 2; i < 12; i += 2) p(i, 10, 1, 3, P.stripe); if (P.chest) p(9, 11, 4, 3, P.chest); p(4, 9, 4, 4, P.harness); p(13, 11, 5, 1, P.leg); p(13, 13, 5, 1, P.legFar); dogHead(P, 12, 7, o); p(11, 8, 2, 4, o.collar || '#fff'); }
    else { // cuddle
      p(1, 11, 3, 2, P.dark); p(2, 9, 12, 5, P.base); p(2, 9, 12, 1, P.light); if (P.stripe) for (let i = 3; i < 11; i += 2) p(i, 10, 1, 3, P.stripe); if (P.chest) p(10, 10, 3, 4, P.chest);
      p(4, 9, 4, 4, P.harness); p(4, 9, 4, 1, P.harnessD); miniLetter(4.5, 9, P.letter, '#fff');
      p(13, 7, 6, 2, P.leg); p(12, 12, 5, 2, P.legFar);
      dogHead(P, 10, 3, o); p(9, 6, 2, 4, o.collar || '#fff');
    }
    return;
  }
  if (pose === 'climb') { // seen from behind, climbing upright
    const a = f % 2, legBack = P.chest ? P.leg : P.base;
    p(4, 9 + a * 2, 3, 5 - a * 2, legBack); p(11, 11 - a * 2, 3, 3 + a * 2, legBack); // hind legs push
    p(4, 13, 3, 1, P.dark); p(11, 13, 3, 1, P.dark);
    p(5, 2, 8, 10, P.base); p(5, 2, 1, 10, P.dark); p(12, 2, 1, 10, P.dark);
    if (P.stripe) for (let i = 3; i < 11; i += 2) p(6, i, 6, 1, P.stripe);
    p(8, 11, 2, 3, P.dark); // tail nub
    p(5, 5, 8, 2, P.harness); p(8, 3, 2, 7, P.harnessD); miniLetter(7.5, 5.5, P.letter, '#ffffff');
    p(5, 2, 8, 1, o.collar || '#fff');
    p(5, -4, 8, 6, P.base); p(5, -4, 8, 1, P.light);
    p(4, -7, 2, 4, P.base); p(12, -7, 2, 4, P.base); p(4, -7, 1, 1, P.dark); p(13, -7, 1, 1, P.dark);
    if (P.chest) p(8, -4, 2, 3, '#f2f2f2');
    p(2, -6 + a * 3, 3, 8 - a * 3, P.leg); p(13, -3 - a * 3, 3, 5 + a * 3, P.leg); // front paws reach
    p(2, -6 + a * 3, 3, 1, P.dark); p(13, -3 - a * 3, 3, 1, P.dark);
    return;
  }
  // ---- standard side pose ----
  let hy = pose === 'dig' ? 3 : 1;
  if (o.chuckPhase === 1) hy = 0; else if (o.chuckPhase === 2) hy = 2;
  p(0, 5, 2, 2, P.dark);
  dogLegs(P, pose, f);
  p(2, 5, 10, 5, P.base); p(3, 5, 8, 1, P.light); p(2, 9, 10, 1, P.dark); p(1, 6, 1, 3, P.base);
  if (P.stripe) for (let i = 3; i < 11; i += 2) p(i, 6, 1, 3, P.stripe);
  if (P.chest) p(10, 6, 3, 4, P.chest);
  p(5, 5, 4, 5, P.harness); p(5, 5, 4, 1, P.harnessD); p(9, 6, 1, 4, P.harnessD);
  miniLetter(5.5, 5.3, P.letter, '#ffffff');
  dogHead(P, 11, hy, o);
  p(10, hy + 3, 2, 4, o.collar || '#ffffff'); p(11, hy + 7, 1, 1, '#f8d030');
  if (pose === 'jump') { // front paw raised up to boop blocks
    p(12, 4, 2, 3, P.leg); p(13, 1, 2, 3, P.leg); p(14, -3, 2, 4, P.leg); p(14, -4, 2, 1, P.chest ? '#ffffff' : P.light);
  }
  if (o.chucker) {
    const B = '#2a62d0', O = '#f07a1a', ball = '#40a8ff';
    if (o.chuckPhase === 1) { p(16, hy + 4, 1, 2, B); p(15, hy + 1, 1, 3, B); p(14, hy - 2, 1, 3, B); p(13, hy - 5, 3, 3, O); p(14, hy - 4, 1, 1, ball); }
    else if (o.chuckPhase === 2) { p(16, hy + 4, 7, 1, B); p(23, hy + 2, 3, 3, O); }
    else { p(16, hy + 4, 2, 1, B); p(18, hy + 3, 2, 1, B); p(20, hy + 2, 2, 1, B); p(21, hy - 1, 3, 3, O); p(22, hy - 1, 1, 2, ball); }
  }
  if (o.squirrel) drawSquirrel(5, 0, o.t || 0, f);
}

// ---------- generic quadruped ----------
function quad(x, y, s, f, flip, sc) {
  const earH = s.earH == null ? 2 : s.earH, tl = s.tl == null ? 3 : s.tl, c = s.c;
  const Wd = tl + s.bw + s.hw - 2 + s.sn;
  sb(x, y, Wd, flip, sc || 1);
  const by = earH + Math.floor(s.hh / 2) + (s.bodyDy || 0), bx = tl, hx = tl + s.bw - 2, hy = earH + (s.headDy || 0);
  const ly = by + s.bh, L = s.lh;
  const legC = c.leg || c.base, legF = c.legFar || c.dark;
  const lp = [bx + 1, bx + 3, bx + s.bw - 5, bx + s.bw - 3];
  const off = (f % 2) ? [-1, 1, 1, -1] : [1, -1, -1, 1];
  if (L > 0) { [1, 3].forEach(i => p(lp[i] + off[i], ly, 2, L, legF)); [0, 2].forEach(i => p(lp[i] + off[i], ly, 2, L, legC)); }
  // tail
  const tc = c.tail || c.base;
  switch (s.tail) {
    case 'long': p(0, by - 4, 1, 5, tc); p(0, by, 3, 1, tc); break;
    case 'bushy': p(0, by + 1, tl + 1, 3, tc); p(0, by + 3, 2, 1, c.tip || tc); break;
    case 'thin': p(-5, by + s.bh - 2, tl + 5, 1, '#e8a0a0'); break;
    case 'puff': p(1, by, 2, 2, '#fafafa'); break;
    case 'stub': p(tl - 1, by, 2, 2, tc); break;
    case 'flat': p(-3, by + s.bh - 2, tl + 3, 2, tc); break;
    case 'horse': p(0, by, 3, 2, tc); p(0, by + 1, 2, s.bh + 3, tc); break;
    case 'ringed': for (let i = 0; i < 4; i++) p(-3 + i * 2, by + 1, 2, 3, i % 2 ? '#222' : '#9a9a9a'); break;
  }
  p(bx, by, s.bw, s.bh, c.base); p(bx + 1, by, s.bw - 2, 1, c.light || c.base); p(bx + 1, by + s.bh - 1, s.bw - 2, 1, c.belly || c.dark);
  if (s.pat === 'stripes') for (let i = bx + 2; i < bx + s.bw - 2; i += 3) p(i, by, 1, s.bh - 1, c.pat);
  if (s.pat === 'spots') for (let i = 0; i < s.bw * s.bh / 10; i++) p(bx + 1 + hash(i * 7 + 3) * (s.bw - 3), by + 1 + hash(i * 13 + 1) * (s.bh - 2), 2, 1, c.pat);
  if (s.pat === 'patches') { p(bx + 2, by + 1, Math.floor(s.bw / 3), Math.floor(s.bh / 2), c.pat); p(bx + Math.floor(s.bw * 0.6), by + Math.floor(s.bh / 3), Math.floor(s.bw / 4), Math.floor(s.bh / 2), c.pat); }
  if (s.pat === 'wrinkle') for (let i = bx + 2; i < bx + s.bw - 2; i += 3) p(i, by + 1, 1, 2, c.pat);
  if (c.chest) p(bx + s.bw - 3, by + 1, 3, s.bh - 1, c.chest);
  // head
  const fc = c.face || c.base;
  p(hx, hy, s.hw, s.hh, fc);
  if (c.mask) p(hx + s.hw - 3, hy + 1, 3 + s.sn, 3, c.mask);
  if (s.sn > 0) p(hx + s.hw, hy + s.hh - 3, s.sn, 3, c.snout || fc);
  p(hx + s.hw + s.sn - 1, hy + s.hh - 3, 1, 1, c.nose || '#111');
  if (!s.noEye) { p(hx + s.hw - 2, hy + 1, 1, 1, c.eye || '#111'); if (s.angry) p(hx + s.hw - 3, hy, 2, 1, '#111'); }
  const ec = c.ear || c.dark;
  switch (s.ear) {
    case 'point': p(hx, hy - 2, 2, 2, ec); p(hx, hy - 3, 1, 1, ec); p(hx + 3, hy - 2, 2, 2, ec); p(hx + 4, hy - 3, 1, 1, ec); break;
    case 'round': p(hx + 1, hy - 1, 2, 1, ec); p(hx + 4, hy - 1, 2, 1, ec); break;
    case 'flop': p(hx + 1, hy, 2, 4, ec); break;
    case 'bigflop': p(hx, hy, 3, 6, ec); break;
    case 'bat': p(hx, hy - 3, 2, 3, ec); p(hx + 3, hy - 3, 2, 3, ec); break;
    case 'big': p(hx - 1, hy - 4, 3, 4, ec); p(hx + 2, hy - 5, 3, 5, ec); p(hx + 3, hy - 4, 1, 3, '#e8a0a0'); break;
    case 'rabbit': p(hx + 1, hy - 6, 2, 6, ec); p(hx + 3, hy - 5, 2, 5, ec); p(hx + 1, hy - 5, 1, 4, '#f0b0b0'); break;
    case 'rose': p(hx + 1, hy - 1, 2, 2, ec); p(hx + 4, hy - 1, 2, 2, ec); break;
  }
  if (s.extra) s.extra(hx, hy, bx, by, f);
  return Wd;
}
const CATS = {
  ragdoll: { bw: 9, bh: 5, hw: 6, hh: 5, lh: 3, sn: 1, ear: 'point', tail: 'long', c: { base: '#efe6d4', dark: '#cbbfa8', light: '#fff8ea', face: '#efe6d4', mask: '#7a5f4e', ear: '#6b5244', tail: '#6b5244', leg: '#efe6d4', eye: '#3a7ad8' } },
  persian: { bw: 10, bh: 6, hw: 6, hh: 6, lh: 2, sn: 0, ear: 'round', tail: 'bushy', c: { base: '#f4f4f4', dark: '#cfcfcf', light: '#ffffff', ear: '#d8d8d8', eye: '#e08a20', nose: '#e090a0' } },
  british: { bw: 9, bh: 6, hw: 6, hh: 6, lh: 3, sn: 0, ear: 'round', tail: 'long', c: { base: '#8a96a6', dark: '#6a7484', light: '#a4b0c0', eye: '#e09030', nose: '#4a4a5a' } },
  siamese: { bw: 9, bh: 5, hw: 5, hh: 5, lh: 4, sn: 1, ear: 'point', tail: 'long', c: { base: '#e9dcc2', dark: '#c9b89a', light: '#f8efdc', mask: '#3a2a22', ear: '#3a2a22', tail: '#3a2a22', leg: '#3a2a22', legFar: '#2a1a12', eye: '#3a8ae0' } },
  mainecoon: { bw: 12, bh: 7, hw: 7, hh: 6, lh: 3, sn: 1, ear: 'point', tail: 'bushy', pat: 'stripes', c: { base: '#8a5a2b', dark: '#5a3a1a', light: '#a87a4a', pat: '#4a2e14', chest: '#e8d8c0', tip: '#2a1a0a' } },
  abyssinian: { bw: 10, bh: 5, hw: 5, hh: 5, lh: 4, sn: 1, ear: 'point', tail: 'long', pat: 'stripes', c: { base: '#c0702e', dark: '#8a4a1a', light: '#d88a4a', pat: '#9a5420', eye: '#30a040' } },
  bengal: { bw: 11, bh: 5, hw: 5, hh: 5, lh: 4, sn: 1, ear: 'point', tail: 'long', pat: 'spots', angry: true, c: { base: '#d9a441', dark: '#a87a2a', light: '#e8c070', pat: '#3a2a10', eye: '#30b040' } },
  sphynx: { bw: 10, bh: 5, hw: 6, hh: 5, lh: 4, sn: 1, ear: 'big', tail: 'long', pat: 'wrinkle', angry: true, c: { base: '#e8b9a8', dark: '#c98f80', light: '#f4d0c0', pat: '#c08070', ear: '#d8a090', eye: '#c0e030' } },
};
const QSPEC = {
  rat: { bw: 8, bh: 4, hw: 4, hh: 4, lh: 2, sn: 2, ear: 'round', tail: 'thin', c: { base: '#7a7068', dark: '#5a5048', ear: '#e0a0a0', nose: '#e08080' } },
  coyote: { bw: 12, bh: 6, hw: 6, hh: 5, lh: 5, sn: 3, ear: 'point', tail: 'bushy', c: { base: '#a8885a', dark: '#7a5f3a', light: '#c8a878', chest: '#e8dcc0', tip: '#2a2a2a', ear: '#7a5f3a' } },
  badger: { bw: 12, bh: 6, hw: 5, hh: 5, lh: 2, sn: 2, ear: 'round', tail: 'stub', angry: true, c: { base: '#6a6660', dark: '#3a3834', light: '#8a8680', face: '#f0f0f0', mask: '#1a1a1a', ear: '#f0f0f0' } },
  bear: { bw: 20, bh: 12, hw: 9, hh: 8, lh: 5, sn: 3, ear: 'round', tail: 'stub', earH: 1, c: { base: '#5a3a20', dark: '#3a2410', light: '#7a5432', snout: '#a8845a', ear: '#3a2410' } },
  rabbit: { bw: 8, bh: 6, hw: 5, hh: 5, lh: 2, sn: 1, ear: 'rabbit', tail: 'puff', earH: 6, c: { base: '#a08a70', dark: '#7a6650', light: '#c0aa90', belly: '#e8dcc8', nose: '#e08a9a' } },
  deer: { bw: 14, bh: 7, hw: 5, hh: 5, lh: 9, sn: 3, ear: 'point', tail: 'puff', c: { base: '#a8743a', dark: '#7a5226', light: '#c08c50', belly: '#f0e0c8', snout: '#c89a68' } },
  goat: { bw: 12, bh: 7, hw: 5, hh: 5, lh: 5, sn: 2, ear: 'flop', tail: 'stub', c: { base: '#f0ece0', dark: '#c8c0b0', light: '#ffffff', ear: '#c8c0b0' } },
  cow: { bw: 22, bh: 11, hw: 7, hh: 7, lh: 6, sn: 2, ear: 'flop', tail: 'horse', pat: 'patches', c: { base: '#f4f4f0', dark: '#c8c8c0', light: '#ffffff', pat: '#1a1a1a', snout: '#f0b0b0', tail: '#1a1a1a' } },
  horse: { bw: 20, bh: 9, hw: 6, hh: 6, lh: 10, sn: 4, ear: 'point', tail: 'horse', headDy: -2, c: { base: '#7a4a22', dark: '#4a2a10', light: '#9a6a3a', tail: '#2a1a0a', ear: '#4a2a10' } },
  otter: { bw: 12, bh: 4, hw: 4, hh: 4, lh: 2, sn: 1, ear: 'round', tail: 'flat', c: { base: '#6a4a2a', dark: '#4a3018', light: '#8a6a4a', face: '#8a6a4a', snout: '#c8b090' } },
  raccoon: { bw: 10, bh: 6, hw: 6, hh: 5, lh: 3, sn: 1, ear: 'point', tail: 'ringed', c: { base: '#8a8a8a', dark: '#5a5a5a', light: '#aaaaaa', mask: '#1a1a1a', face: '#d0d0d0', ear: '#5a5a5a' } },
  woodchuck: { bw: 10, bh: 7, hw: 5, hh: 5, lh: 2, sn: 1, ear: 'round', tail: 'stub', c: { base: '#8a6a40', dark: '#5a4020', light: '#a88a5a', face: '#7a5a34', snout: '#c8a878' } },
};
QSPEC.deer.extra = (hx, hy) => { p(hx + 1, hy - 5, 1, 4, '#8a6a40'); p(hx - 1, hy - 5, 3, 1, '#8a6a40'); p(hx + 2, hy - 7, 1, 3, '#8a6a40'); p(hx - 1, hy - 7, 1, 2, '#8a6a40'); };
QSPEC.goat.extra = (hx, hy) => { p(hx + 1, hy - 3, 1, 3, '#8a7a60'); p(hx, hy - 4, 1, 2, '#8a7a60'); p(hx + 5, hy + 4, 2, 3, '#d8d0c0'); };
QSPEC.cow.extra = (hx, hy, bx, by) => { p(hx + 1, hy - 2, 1, 2, '#e8d8b0'); p(hx + 5, hy - 2, 1, 2, '#e8d8b0'); p(bx + 13, by + 11, 4, 2, '#f0a0b0'); };
QSPEC.horse.extra = (hx, hy, bx, by) => { p(hx - 2, hy - 1, 3, 9, '#2a1a0a'); p(hx + 7, hy + 1, 1, 1, '#fff'); };
QSPEC.mainecoon_tufts = null;

// ---------- birds ----------
function bird(x, y, kind, f, flip) {
  const fl = Math.floor(f / 6) % 2;
  if (kind === 'owl') {
    sb(x, y, 16, flip, 1);
    p(1, 4 + fl * 2, 3, 6, '#6a4a2a'); p(12, 4 + fl * 2, 3, 6, '#6a4a2a');
    p(3, 2, 10, 12, '#8a6a40'); p(5, 8, 6, 5, '#c8b088'); p(3, 1, 2, 2, '#6a4a2a'); p(11, 1, 2, 2, '#6a4a2a');
    p(4, 3, 8, 5, '#d9c29a'); p(5, 4, 2, 2, '#f8d030'); p(9, 4, 2, 2, '#f8d030'); p(6, 4, 1, 1, '#111'); p(9, 4, 1, 1, '#111');
    p(7, 6, 2, 2, '#e0a030'); p(6, 14, 1, 2, '#e0a030'); p(9, 14, 1, 2, '#e0a030');
  } else if (kind === 'pheasant') {
    sb(x, y, 18, flip, 1);
    p(-6, 5, 10, 2, '#8a5020'); p(-6, 5, 1, 2, '#3a2010'); p(-2, 5, 1, 2, '#3a2010');
    p(4, 4, 9, 6, '#b0602a'); p(5, 5, 7, 1, '#d08040');
    p(5, fl ? 1 : 5, 6, 3, '#8a4a1a');
    p(12, 1, 4, 4, '#1f6a3a'); p(14, 2, 2, 2, '#d02020'); p(12, 5, 3, 1, '#fff'); p(16, 3, 2, 1, '#e0c060'); p(14, 1, 1, 1, '#111');
    p(8, 10, 1, 3, '#806040'); p(10, 10, 1, 3, '#806040');
  } else if (kind === 'chicken') {
    sb(x, y, 15, flip, 1);
    p(0, 2, 3, 5, '#e8e8e8'); p(2, 4, 9, 7, '#f8f8f8'); p(4, fl ? 3 : 6, 5, 3, '#dcdcdc');
    p(9, 1, 4, 5, '#f8f8f8'); p(10, -1, 3, 2, '#e02020'); p(12, 5, 1, 2, '#e02020'); p(13, 3, 2, 1, '#f0b030'); p(11, 2, 1, 1, '#111');
    p(5, 11, 1, 3, '#f0b030'); p(8, 11, 1, 3, '#f0b030');
  } else if (kind === 'eagle') {
    sb(x, y, 26, flip, 1);
    p(1, 7, 6, 3, '#fafafa'); p(6, 6, 12, 5, '#4a2e18');
    if (fl) p(6, 0, 11, 6, '#3a2210'); else p(6, 10, 11, 6, '#3a2210');
    p(17, 4, 5, 5, '#fafafa'); p(22, 6, 2, 2, '#f0c020'); p(20, 5, 1, 1, '#111'); p(11, 11, 2, 2, '#f0c020');
  }
}
// ---------- humans ----------
const SKINS = ['#f3d2b3', '#e8b98f', '#c98e62', '#a86b42', '#7a4a2a', '#5a3620'];
const HAIRS = ['#1a1a1a', '#3a2414', '#6a3e1e', '#c9a050', '#a03a1a', '#8a8a8a', '#e0d0a0'];
function human(x, y, s, f, flip, o) {
  o = o || {};
  sb(x, y, 14, flip, 1);
  const walk = Math.floor(f / 8) % 2;
  // legs
  if (walk) { p(2, 16, 3, 6, s.pants); p(8, 16, 3, 6, s.pants); p(1, 22, 4, 2, s.shoes); p(8, 22, 4, 2, s.shoes); }
  else { p(4, 16, 3, 6, s.pants); p(6, 16, 3, 6, s.pants); p(3, 22, 4, 2, s.shoes); p(6, 22, 4, 2, s.shoes); }
  if (s.stripe) { p(walk ? 4 : 6, 16, 1, 6, s.stripe); }
  // torso
  p(2, 8, 9, 8, s.shirt); if (s.vest) p(2, 8, 9, 6, s.vest), p(5, 8, 3, 6, s.shirt);
  if (s.trim) p(2, 8, 9, 1, s.trim);
  p(2, 15, 9, 1, s.belt || '#2a2a2a');
  p(1, 9, 2, 6, s.sleeve || s.shirt);
  // head
  p(3, 1, 7, 7, s.skin); p(8, 3, 1, 1, '#111'); p(8, 6, 2, 1, '#8a4a3a');
  const hc = s.hair;
  switch (s.hairStyle) {
    case 'short': p(3, 0, 7, 2, hc); p(3, 2, 2, 3, hc); break;
    case 'long': p(2, 0, 8, 2, hc); p(2, 2, 3, 9, hc); break;
    case 'pony': p(3, 0, 7, 2, hc); p(3, 2, 2, 2, hc); p(0, 2, 3, 2, hc); p(0, 4, 2, 4, hc); break;
    case 'bun': p(3, 0, 7, 2, hc); p(3, 2, 2, 3, hc); p(2, -2, 3, 3, hc); break;
    case 'curly': p(2, -1, 9, 3, hc); p(2, 2, 2, 5, hc); p(9, 0, 2, 2, hc); break;
    case 'braids': p(3, 0, 7, 2, hc); p(2, 2, 2, 9, hc); break;
  }
  if (s.beard) p(6, 5, 4, 3, hc);
  const hat = s.hat;
  if (hat) {
    if (hat.type === 'cap') { p(3, -1, 7, 2, hat.c); p(9, 0, 3, 1, hat.c2 || hat.c); }
    else if (hat.type === 'campaign') { p(0, 0, 13, 1, hat.c); p(3, -3, 7, 3, hat.c); p(6, -3, 1, 1, '#2a2a2a'); }
    else if (hat.type === 'cowboy') { p(0, 0, 13, 1, hat.c); p(1, -1, 1, 1, hat.c); p(11, -1, 1, 1, hat.c); p(3, -3, 7, 3, hat.c); p(3, -1, 7, 1, '#2a1a0a'); }
    else if (hat.type === 'beanie') { p(3, -2, 7, 3, hat.c); p(6, -3, 1, 1, hat.c2 || hat.c); }
    else if (hat.type === 'helmet') { p(2, -2, 9, 3, hat.c); p(2, 1, 9, 1, '#2a2a2a'); }
    else if (hat.type === 'pith') { p(1, 0, 11, 1, hat.c); p(3, -3, 7, 3, hat.c); }
  }
  // front arm / item
  if (o.throwing) { p(9, 3, 2, 6, s.sleeve || s.shirt); p(9, 1, 2, 2, s.skin); }
  else if (o.reach) { p(9, 8, 6, 2, s.sleeve || s.shirt); p(15, 8, 2, 2, s.skin); }
  else { p(8, 9, 2, 6, s.sleeve || s.shirt); p(8, 15, 2, 2, s.skin); }
  if (o.item) o.item();
}
function turtleMan(x, y, band, f, flip, throwing) {
  sb(x, y, 14, flip, 1);
  const walk = Math.floor(f / 8) % 2;
  p(walk ? 2 : 4, 15, 3, 6, '#3a9a3a'); p(walk ? 8 : 6, 15, 3, 6, '#3a9a3a'); p(walk ? 1 : 3, 20, 4, 2, '#2a7a2a'); p(walk ? 8 : 6, 20, 4, 2, '#2a7a2a');
  p(0, 6, 6, 10, '#8a5a2a'); p(1, 7, 4, 8, '#a8743a');
  p(4, 6, 7, 10, '#3a9a3a'); p(7, 7, 4, 8, '#d8c870'); p(7, 10, 4, 1, '#b8a850'); p(7, 13, 4, 1, '#b8a850'); p(5, 15, 7, 1, '#6a4a1a');
  p(4, 0, 8, 6, '#3a9a3a'); p(4, 2, 8, 2, band); p(1, 2 + walk, 3, 1, band); p(0, 3, 2, 1, band); p(9, 2, 2, 1, '#fff');
  p(9, 4, 3, 1, '#2a6a2a');
  if (throwing) { p(10, 2, 2, 6, '#3a9a3a'); } else { p(9, 8, 2, 6, '#3a9a3a'); }
}
function bikeKid(x, y, s, f) {
  sb(x, y, 24, false, 1); // always faces left: flipped below via sb param
}
function drawBikeKid(x, y, s, f, flip) {
  sb(x, y, 24, flip, 1);
  const r = Math.floor(f / 4) % 2;
  // wheels
  for (const wx of [1, 15]) { p(wx + 1, 16, 6, 1, '#222'); p(wx + 1, 23, 6, 1, '#222'); p(wx, 17, 1, 6, '#222'); p(wx + 7, 17, 1, 6, '#222'); p(wx + 3 + r, 19, 2, 2, '#aaa'); }
  p(5, 17, 14, 1, s.bike); p(11, 14, 1, 4, s.bike); p(18, 12, 1, 6, s.bike); p(17, 11, 4, 1, '#333'); p(9, 13, 5, 1, '#333');
  // kid
  p(9, 3, 6, 7, s.shirt); p(9, 10, 6, 3, s.pants); p(12 + r, 12, 2, 5, s.pants);
  p(14, 6, 5, 2, s.shirt); p(18, 7, 2, 2, s.skin);
  p(10, -3, 6, 6, s.skin); p(14, -1, 1, 1, '#111'); p(9, -5, 8, 3, s.helmet); p(9, -2, 8, 1, '#222');
}
function diver(x, y, s, f, flip) {
  sb(x, y, 26, flip, 1);
  const k = Math.floor(f / 8) % 2;
  p(-4, 3 + k * 3, 5, 2, s.accent); p(-4, 7 - k * 3, 5, 2, s.accent);
  p(0, 4, 18, 5, '#1a1a1a'); p(0, 6, 18, 1, s.accent);
  p(5, 1, 9, 3, '#f0c020'); p(4, 1, 1, 3, '#888');
  if (s.long) p(12, 0, 7, 3, s.hair);
  p(18, 3, 5, 5, s.skin); p(18, 2, 5, 2, s.hair); p(20, 4, 3, 3, '#80d0f0'); p(20, 4, 3, 1, '#222');
  p(22, 7 + k, 4, 2, '#1a1a1a');
}
function snake(x, y, f, flip) {
  sb(x, y, 22, flip, 1);
  for (let i = 0; i < 8; i++) { const yy = 3 + Math.round(Math.sin(i * 0.9 + f * 0.15) * 1.5); p(i * 2, yy, 3, 3, i % 2 ? '#5a9a2a' : '#3a7a1a'); }
  p(16, 1, 5, 4, '#4a8a2a'); p(19, 2, 1, 1, '#f8d030'); if ((f >> 3) % 2) p(21, 3, 3, 1, '#e02020');
}
function roach(x, y, f, flip) {
  sb(x, y, 12, flip, 1);
  const k = (f >> 2) % 2;
  p(1, 2, 8, 4, '#5a2e10'); p(2, 2, 6, 1, '#7a4a20'); p(9, 3, 2, 3, '#3a1a08'); p(10, 0, 1, 3, '#3a1a08'); p(11, -1, 2, 1, '#3a1a08');
  p(2 + k, 6, 1, 2, '#3a1a08'); p(5 - k, 6, 1, 2, '#3a1a08'); p(8 + k, 6, 1, 2, '#3a1a08');
}
function fish(x, y, kind, f, flip) {
  sb(x, y, 16, flip, 1);
  const tw = (f >> 3) % 2;
  const C = { bass: ['#5a8a3a', '#2a4a1a', '#d8e0a0'], trout: ['#b0c0c8', '#e07090', '#e8f0f0'], sun: ['#e08020', '#3070c0', '#f0d040'], cat: ['#6a6a60', '#4a4a40', '#a8a898'] }[kind] || ['#888', '#444', '#ccc'];
  p(0, 1 + tw, 3, 5, C[0]); p(3, 1, 10, 6, C[0]); p(4, 5, 8, 2, C[2]); p(4, 3, 9, 1, C[1]); p(11, 2, 1, 1, '#111'); p(6, 0, 4, 1, C[1]);
  if (kind === 'cat') { p(13, 4, 3, 1, '#222'); p(13, 6, 3, 1, '#222'); }
}
function mole(x, y, f) {
  sb(x, y, 12, false, 1);
  p(1, 3, 10, 8, '#4a3f3a'); p(2, 2, 8, 2, '#5a4f4a'); p(4, 5, 1, 1, '#111'); p(7, 5, 1, 1, '#111');
  p(5, 6, 2, 2, '#f08aa0'); p(4, 7, 4, 1, '#f08aa0');
  const k = (f >> 4) % 2; p(0, 8 - k, 3, 2, '#f0b0b8'); p(9, 8 - k, 3, 2, '#f0b0b8');
}
function trashcan(x, y, lidUp) {
  R(x, y + 4, 16, 16, '#8a9098'); R(x + 2, y + 6, 1, 12, '#6a7078'); R(x + 7, y + 6, 1, 12, '#6a7078'); R(x + 12, y + 6, 1, 12, '#6a7078');
  if (lidUp) R(x - 2, y - 6, 20, 3, '#9aa0a8'); else R(x - 1, y + 2, 18, 3, '#9aa0a8');
}

// ---------- items / projectiles ----------
function drawBacon(x, y, t) {
  const w = Math.round(Math.sin(t * 0.3));
  R(x, y + 2 + w, 4, 3, '#c0303a'); R(x + 4, y + 1 - w, 4, 3, '#e05060'); R(x + 8, y + 2 + w, 4, 3, '#c0303a'); R(x + 12, y + 1 - w, 2, 3, '#e05060');
  R(x, y + 5 + w, 4, 2, '#f8d8c0'); R(x + 4, y + 4 - w, 4, 2, '#f8e8d8'); R(x + 8, y + 5 + w, 4, 2, '#f8d8c0'); R(x + 12, y + 4 - w, 2, 2, '#f8e8d8');
  R(x, y + 7 + w, 4, 2, '#a02028'); R(x + 4, y + 6 - w, 4, 2, '#c0303a'); R(x + 8, y + 7 + w, 4, 2, '#a02028');
}
function drawChuckerItem(x, y, t) {
  R(x + 2, y + 13, 2, 2, '#2a62d0'); R(x + 3, y + 11, 2, 2, '#2a62d0'); R(x + 5, y + 8, 2, 3, '#2a62d0'); R(x + 7, y + 5, 2, 3, '#2a62d0');
  R(x + 8, y, 6, 6, '#f07a1a'); R(x + 9, y + 1, 4, 4, (t >> 3) % 2 ? '#60c0ff' : '#40a8ff'); R(x + 1, y + 14, 3, 2, '#1a3a80');
}
function drawBone(x, y, sc) {
  R(x, y, 2, 2, '#f4f0e0'); R(x, y + 3, 2, 2, '#f4f0e0'); R(x + 1, y + 1, 6, 3, '#f4f0e0'); R(x + 6, y, 2, 2, '#f4f0e0'); R(x + 6, y + 3, 2, 2, '#f4f0e0'); R(x + 1, y + 3, 6, 1, '#c8c0a8');
}
function drawTennis(x, y, t) { R(x, y + 1, 6, 4, '#3aa0ff'); R(x + 1, y, 4, 6, '#3aa0ff'); R(x + 1 + ((t >> 2) % 3), y + 1, 1, 4, '#d8f0ff'); }
function drawHydrant(x, y, used) {
  // x,y = top-left of 16x16 cell, hydrant 10x15
  R(x + 4, y + 1, 8, 2, '#c01818'); R(x + 5, y, 6, 1, '#e8d020');
  R(x + 4, y + 3, 8, 11, '#e02828'); R(x + 5, y + 4, 2, 9, '#f05050');
  R(x + 1, y + 6, 3, 3, '#c01818'); R(x + 12, y + 6, 3, 3, '#c01818'); R(x + 6, y + 7, 4, 3, '#c01818');
  R(x + 3, y + 14, 10, 2, '#a01010');
  if (used) { R(x - 3, y + 15, 22, 1, '#e8d84a'); R(x + 13, y + 14, 4, 1, '#e8d84a'); }
}
function drawPaw(x, y, c) { R(x + 5, y + 8, 6, 4, c); R(x + 6, y + 7, 4, 1, c); R(x + 3, y + 5, 2, 3, c); R(x + 6, y + 3, 2, 3, c); R(x + 9, y + 3, 2, 3, c); R(x + 11, y + 5, 2, 3, c); }

// ---------- themes & tiles ----------
const THEMES = {
  city: { sky: '#94b8e8', gTop: '#c0c0b8', gTop2: '#8a8a84', gFill: '#505058', gDot: '#404048', brick: '#b0502a', brickD: '#6a2a12', mortar: '#e0b090', solid: '#8a8a8a', solidD: '#4a4a4a', plat: 'awning', bg: 'city', name: 'BIG CITY' },
  woods: { sky: '#7ec0ee', gTop: '#3a9a2a', gTop2: '#2a7a1a', gFill: '#7a4a22', gDot: '#5a3414', brick: '#9a6a3a', brickD: '#5a3a1a', mortar: '#3a2410', solid: '#7a6a5a', solidD: '#4a3a2a', plat: 'log', bg: 'woods', name: 'THE WOODS' },
  fields: { sky: '#9ad0f5', gTop: '#88c840', gTop2: '#5aa020', gFill: '#a07038', gDot: '#7a5020', brick: '#c08a40', brickD: '#7a5020', mortar: '#4a3010', solid: '#a09070', solidD: '#605040', plat: 'fence', bg: 'fields', name: 'THE FIELDS' },
  farm: { sky: '#86c5ff', gTop: '#5ab03a', gTop2: '#3a8a22', gFill: '#8a5a2a', gDot: '#6a4018', brick: '#b8303a', brickD: '#7a1820', mortar: '#f0e0d0', solid: '#9a8060', solidD: '#5a4630', plat: 'hay', bg: 'farm', name: 'THE FARM' },
  river: { sky: '#7fd0ff', gTop: '#d8c890', gTop2: '#b0a060', gFill: '#8a6a40', gDot: '#6a4a28', brick: '#8a7a6a', brickD: '#5a4a3a', mortar: '#3a2a1a', solid: '#7a8a90', solidD: '#4a5a60', plat: 'dock', bg: 'river', name: 'THE RIVER' },
  town: { sky: '#9fc8ff', gTop: '#c8c8c0', gTop2: '#58a038', gFill: '#7a5a3a', gDot: '#5a4028', brick: '#c06040', brickD: '#803020', mortar: '#f0d8c0', solid: '#a0a0a0', solidD: '#606060', plat: 'awning', bg: 'town', name: 'SMALL TOWN' },
  final: { sky: '#f0a070', gTop: '#c8c8c0', gTop2: '#58a038', gFill: '#7a5a3a', gDot: '#5a4028', brick: '#c06040', brickD: '#803020', mortar: '#f0d8c0', solid: '#a0a0a0', solidD: '#606060', plat: 'awning', bg: 'final', name: 'HOME STRETCH' },
  under: { sky: '#120c08', gTop: '#6a4a2a', gTop2: '#4a3018', gFill: '#4a3018', gDot: '#2a1a0a', brick: '#2a8aa0', brickD: '#14505e', mortar: '#0a2a30', solid: '#5a4a3a', solidD: '#3a2a1a', plat: 'log', bg: 'under', name: 'UNDERGROUND' },
  chamber: { sky: '#0a2836', gTop: '#3a6a6a', gTop2: '#2a4a4a', gFill: '#2a4a4a', gDot: '#1a3434', brick: '#4a8a8a', brickD: '#2a5a5a', mortar: '#0a2a2a', solid: '#5a7a7a', solidD: '#3a5a5a', plat: 'dock', bg: 'chamber', name: 'AIR POCKET' },
  under2: { sky: '#0c140c', gTop: '#4a6a3a', gTop2: '#3a5a2a', gFill: '#2e3a22', gDot: '#1a2414', brick: '#5a7a4a', brickD: '#2a3a20', mortar: '#1a2412', solid: '#6a7a5a', solidD: '#3a4a2a', plat: 'log', bg: 'under', name: 'MOSSY BURROW' },
  under3: { sky: '#120a1c', gTop: '#6a4a8a', gTop2: '#5a3a7a', gFill: '#3a2a50', gDot: '#241834', brick: '#8a5ac0', brickD: '#4a2a70', mortar: '#20103a', solid: '#7a6a9a', solidD: '#4a3a6a', plat: 'log', bg: 'under', name: 'CRYSTAL CAVE' },
  under4: { sky: '#0a1420', gTop: '#a8d8f0', gTop2: '#7ab0d0', gFill: '#5a8aa8', gDot: '#3a6a88', brick: '#9ad0f0', brickD: '#4a80a8', mortar: '#204a68', solid: '#c0e0f0', solidD: '#6a9ab8', plat: 'log', bg: 'under', name: 'ICE TUNNEL' },
  under5: { sky: '#160808', gTop: '#8a4a2a', gTop2: '#6a3a1a', gFill: '#4a2014', gDot: '#2a100a', brick: '#b04a2a', brickD: '#6a2010', mortar: '#2a0c06', solid: '#8a6a5a', solidD: '#4a3a2a', plat: 'log', bg: 'under', name: 'OLD SEWER' },
  chamber2: { sky: '#081a2a', gTop: '#3a5a7a', gTop2: '#2a4a6a', gFill: '#1e3248', gDot: '#122030', brick: '#4a7aa0', brickD: '#2a4a6a', mortar: '#0a1a2a', solid: '#5a7a9a', solidD: '#3a5a7a', plat: 'dock', bg: 'chamber', name: 'AIR POCKET' },
  tavern: { sky: '#2a1a12', gTop: '#8a5a30', gTop2: '#6a4020', gFill: '#4a2a14', gDot: '#3a1e0c', brick: '#7a3a20', brickD: '#4a2010', mortar: '#2a1408', solid: '#6a4a2a', solidD: '#3a2410', plat: 'dock', bg: 'tavern', name: 'THE TAVERN' },
};
// tile ids
const TL = { EMPTY: 0, GROUND: 1, BRICK: 2, PAW: 3, USED: 4, SOLID: 5, MOUND: 7, PIPE: 8, PLAT: 9, PROP: 10, WALL: 12, PIPEL: 13, NOTE: 14, SEMI: 15, WOOD: 16 };
const SOLID = new Uint8Array(32); [1, 2, 3, 4, 5, 7, 8, 9, 10, 12, 13, 14, 16].forEach(i => SOLID[i] = 1); // 15 (SEMI) = stand on top only
const tileCache = {};
function makeTile(th, id, fr) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const old = g; g = c.getContext('2d');
  const P = THEMES[th];
  if (id === TL.GROUND) {
    R(0, 0, 16, 16, P.gFill);
    for (let i = 0; i < 5; i++) R(hash(i * 31 + fr) * 14, hash(i * 17 + 5 + fr) * 14, 2, 2, P.gDot);
  } else if (id === 100) { // ground top
    R(0, 0, 16, 16, P.gFill); for (let i = 0; i < 4; i++) R(hash(i * 31 + 9) * 14, 6 + hash(i * 17 + 2) * 8, 2, 2, P.gDot);
    R(0, 0, 16, 4, P.gTop); R(0, 4, 16, 1, P.gTop2);
    if (th === 'city' || th === 'town' || th === 'final') { R(0, 0, 16, 1, '#e0e0d8'); R(15, 0, 1, 4, P.gTop2); }
    else { R(2, 4, 2, 2, P.gTop); R(9, 4, 3, 2, P.gTop); }
  } else if (id === TL.BRICK || id === TL.WALL) {
    R(0, 0, 16, 16, P.brick); g.fillStyle = P.mortar;
    for (let y = 0; y < 16; y += 4) { g.fillRect(0, y + 3, 16, 1); const o = (y / 4) % 2 ? 4 : 12; g.fillRect(o, y, 1, 3); if (o === 4) g.fillRect(12, y, 1, 3); else g.fillRect(4, y, 1, 3); }
    R(0, 0, 16, 1, P.brickD === '#000' ? P.brick : lighten(P.brick));
  } else if (id === TL.PAW) {
    const shade = ['#f8b800', '#e09000', '#c07000'][fr % 3];
    R(0, 0, 16, 16, shade); R(0, 0, 16, 1, '#fff0a0'); R(0, 0, 1, 16, '#fff0a0'); R(15, 0, 1, 16, '#6a3a00'); R(0, 15, 16, 1, '#6a3a00');
    R(1, 1, 1, 1, '#6a3a00'); R(14, 1, 1, 1, '#6a3a00'); R(1, 14, 1, 1, '#6a3a00'); R(14, 14, 1, 1, '#6a3a00');
    drawPaw(0, 1, '#6a3a00');
  } else if (id === TL.USED) {
    R(0, 0, 16, 16, '#8a5a2a'); R(0, 0, 16, 1, '#b07a40'); R(15, 0, 1, 16, '#3a2410'); R(0, 15, 16, 1, '#3a2410');
    R(2, 2, 1, 1, '#3a2410'); R(13, 2, 1, 1, '#3a2410'); R(2, 13, 1, 1, '#3a2410'); R(13, 13, 1, 1, '#3a2410');
  } else if (id === TL.SOLID) {
    R(0, 0, 16, 16, P.solid); R(0, 0, 16, 2, lighten(P.solid)); R(0, 0, 2, 16, lighten(P.solid)); R(14, 0, 2, 16, P.solidD); R(0, 14, 16, 2, P.solidD);
    R(4, 4, 8, 8, P.solid);
  } else if (id === TL.PLAT) {
    if (P.plat === 'awning') { for (let i = 0; i < 4; i++) R(i * 4, 0, 4, 8, i % 2 ? '#f0f0f0' : '#d03030'); R(0, 8, 16, 2, '#5a5a5a'); }
    else if (P.plat === 'log') { R(0, 2, 16, 10, '#7a4a22'); R(0, 2, 16, 2, '#9a6a3a'); R(0, 10, 16, 2, '#4a2a10'); R(5, 5, 3, 1, '#4a2a10'); R(11, 7, 3, 1, '#4a2a10'); }
    else if (P.plat === 'fence') { R(0, 0, 16, 4, '#c8a070'); R(0, 6, 16, 3, '#a88050'); R(2, 0, 3, 14, '#9a7040'); R(11, 0, 3, 14, '#9a7040'); R(0, 0, 16, 1, '#e8c090'); }
    else if (P.plat === 'hay') { R(0, 0, 16, 16, '#e0c050'); R(0, 0, 16, 2, '#f8e080'); for (let i = 0; i < 6; i++) R(hash(i * 5) * 14, 2 + hash(i * 9) * 12, 2, 1, '#b09020'); R(0, 7, 16, 1, '#a07018'); }
    else { R(0, 0, 16, 4, '#a07848'); R(0, 0, 16, 1, '#c89868'); R(3, 1, 1, 1, '#5a3a1a'); R(12, 1, 1, 1, '#5a3a1a'); R(2, 4, 2, 12, '#7a5430'); R(12, 4, 2, 12, '#7a5430'); }
  } else if (id === TL.MOUND) {
    R(0, 0, 16, 16, '#8a5a2e'); for (let i = 0; i < 6; i++) R(hash(i * 11 + fr) * 14, hash(i * 7 + 2 + fr) * 14, 2, 1, '#6a4020'); R(hash(fr) * 12, hash(fr + 3) * 12, 2, 2, '#a8a090');
  } else if (id === TL.NOTE) { // SMB3-style bouncy note block
    R(0, 0, 16, 16, '#f4f0e8'); R(0, 0, 16, 1, '#ffffff'); R(15, 0, 1, 16, '#a8a49c'); R(0, 15, 16, 1, '#a8a49c');
    R(8, 3, 2, 8, '#202020'); R(10, 3, 3, 2, '#202020'); R(5, 9, 5, 4, '#202020'); R(6, 10, 2, 2, '#505050');
  } else if (id === TL.WOOD) { // wood block
    R(0, 0, 16, 16, '#c8884a'); R(0, 0, 16, 1, '#e8a868'); R(15, 0, 1, 16, '#7a4a20'); R(0, 15, 16, 1, '#7a4a20');
    R(3, 3, 10, 10, '#b07038'); R(5, 5, 6, 6, '#c8884a'); R(7, 7, 2, 2, '#8a5428');
  } else if (id === TL.PIPE || id === TL.PIPEL) {
    R(0, 0, 16, 16, '#30a040'); R(id === TL.PIPEL ? 2 : 0, 0, 3, 16, '#80e080'); R(id === TL.PIPEL ? 0 : 12, 0, 2, 16, '#1a6a2a');
  }
  g = old; return c;
}
function lighten(hex) { const n = parseInt(hex.slice(1), 16); const r = Math.min(255, (n >> 16) + 40), gg = Math.min(255, ((n >> 8) & 255) + 40), b = Math.min(255, (n & 255) + 40); return '#' + ((1 << 24) + (r << 16) + (gg << 8) + b).toString(16).slice(1); }
function tileImg(th, id, fr) { const k = th + '_' + id + '_' + (fr || 0); return tileCache[k] || (tileCache[k] = makeTile(th, id, fr || 0)); }

// ---------- backgrounds ----------
function cloud(x, y, n) { R(x + 4, y + 4, 8 + n * 16, 10, '#fff'); for (let i = 0; i <= n; i++) { R(x + 6 + i * 16, y, 12, 6, '#fff'); R(x + 2 + i * 16, y + 2, 20, 10, '#fff'); } R(x + 4, y + 13, 8 + n * 16, 1, '#c8e0ff'); }
function hill(x, base, h, c, spots) { for (let y = 0; y < h; y++) { const w = Math.round(Math.sqrt(1 - Math.pow(1 - y / h, 2)) * h * 1.3); R(x - w, base - y, w * 2, 1, c); } if (spots) { R(x - 6, base - h + 10, 2, 5, '#000'); R(x + 4, base - h + 10, 2, 5, '#000'); } }
function layer(camX, k, spacing, seed, fn) {
  const off = camX * k, i0 = Math.floor(off / spacing) - 2, i1 = Math.floor((off + W) / spacing) + 2;
  for (let i = i0; i <= i1; i++) fn(i * spacing - off, hash(i * 9301 + seed), hash(i * 4271 + seed * 7), i);
}
function drawBG(th, camX, t) {
  const P = THEMES[th]; th = P.bg || th;
  R(0, 0, W, H, P.sky);
  const gy = 13 * T;
  if (th === 'final') { for (let i = 0; i < 8; i++) R(0, i * 18, W, 18, ['#6a4a9a', '#8a5a9a', '#b0608a', '#d0707a', '#e8886a', '#f0a070', '#f4b880', '#f8d090'][i]); R(180 - camX * 0.02, 120, 30, 30, '#ffe070'); }
  if (th === 'under') { layer(camX, 0.5, 40, 3, (x, a, b) => { R(x, 40 + a * 150, 3, 3, '#2a1a10'); R(x + 20, 60 + b * 120, 2, 6, '#3a2410'); }); return; }
  if (th === 'chamber') { layer(camX, 0.5, 30, 5, (x, a, b) => { R(x, ((a * 200 - t * 0.5) % 200 + 200) % 200 + 30, 2, 2, '#3a7a8a'); R(x + 10, 40 + b * 150, 6, 1, '#123a4a'); }); return; }
  if (th === 'tavern') {
    R(0, 0, W, H, '#4a2a18'); for (let x = 0; x < W; x += 12) R(x, 0, 1, H, '#3a1e10');
    R(0, 150, W, 4, '#2a140a'); return;
  }
  if (th !== 'final') layer(camX, 0.15, 90, 1, (x, a, b) => { if (a < 0.7) cloud(x, 40 + b * 40, 1 + Math.floor(a * 3)); });
  if (th === 'city') {
    layer(camX, 0.25, 40, 11, (x, a, b, i) => { const h = Math.round(60 + a * 90); R(x, gy - h, 38, h, '#7088a8'); let r = 0; for (let y = gy - h + 6; y < gy - 8; y += 10, r++) for (let c = 0; c < 4; c++) R(x + 4 + c * 8, y, 4, 5, hash(i * 977 + r * 31 + c * 7 + 5) > 0.5 ? '#f0e090' : '#5a7090'); });
    layer(camX, 0.5, 56, 12, (x, a, b) => { if (a < 0.25) return; const h = 50 + b * 60; const c = ['#8a4a3a', '#6a5a5a', '#9a7a5a', '#5a6a7a'][Math.floor(a * 4)]; R(x, gy - h, 50, h, c); for (let y = gy - h + 8; y < gy - 10; y += 14) { R(x + 4, y, 42, 1, '#2a2a2a'); for (let xx = x + 6; xx < x + 44; xx += 12) R(xx, y + 3, 6, 7, '#2a3040'); } });
    layer(camX, 1, 160, 13, (x) => { R(x, gy - 44, 2, 44, '#3a3a3a'); R(x - 4, gy - 46, 10, 3, '#3a3a3a'); R(x - 2, gy - 43, 6, 2, '#f8f0a0'); });
  } else if (th === 'woods') {
    layer(camX, 0.2, 80, 21, (x, a) => hill(x, gy, 40 + a * 40, '#3a7a5a'));
    const pine = (x, h, c, c2) => { for (let i = 0; i < h; i += 4) { const w = Math.round((i / h) * 14) + 2; R(x - w, gy - h + i, w * 2, 4, i % 8 ? c : c2); } R(x - 2, gy - 6, 4, 6, '#4a2a10'); };
    layer(camX, 0.4, 28, 22, (x, a) => pine(x, 50 + a * 50, '#1f5a3a', '#174a30'));
    layer(camX, 0.7, 44, 23, (x, a) => { if (a > 0.5) pine(x, 40 + a * 40, '#2a7a3a', '#1f6a2f'); });
  } else if (th === 'fields') {
    layer(camX, 0.2, 120, 31, (x, a) => hill(x, gy, 30 + a * 30, '#8ac060'));
    layer(camX, 0.45, 70, 32, (x, a, b) => { if (a < 0.4) { R(x, gy - 30, 4, 30, '#5a3a1a'); R(x - 12, gy - 50, 28, 24, '#3a8a2a'); R(x - 8, gy - 56, 20, 8, '#4a9a3a'); } else if (a < 0.7) { R(x, gy - 14, 18, 14, '#e0c050'); R(x + 2, gy - 12, 14, 1, '#b09020'); R(x + 2, gy - 6, 14, 1, '#b09020'); } });
    layer(camX, 0.8, 12, 33, (x, a) => { R(x, gy - 6 - a * 6, 1, 6 + a * 6, '#d8b840'); R(x - 1, gy - 7 - a * 6, 3, 2, '#e8c850'); });
  } else if (th === 'farm') {
    layer(camX, 0.2, 100, 41, (x, a) => hill(x, gy, 30 + a * 30, '#6ab04a'));
    layer(camX, 0.45, 150, 42, (x, a) => {
      if (a < 0.45) { R(x, gy - 50, 60, 50, '#b8303a'); for (let i = 0; i < 30; i += 2) R(x - 4 + i, gy - 50 - i, 68 - i * 2, 2, '#5a3a2a'); R(x + 20, gy - 30, 20, 30, '#7a1820'); R(x + 20, gy - 30, 20, 2, '#fff'); R(x + 29, gy - 30, 2, 30, '#fff'); R(x + 70, gy - 70, 20, 70, '#a8a8b0'); R(x + 70, gy - 78, 20, 8, '#c0c0c8'); }
      else if (a < 0.8) { R(x + 10, gy - 70, 3, 70, '#6a6a6a'); for (let i = 0; i < 4; i++) { const an = t * 0.03 + i * Math.PI / 2; R(x + 11 + Math.cos(an) * 10 - 2, gy - 70 + Math.sin(an) * 10 - 2, 4, 4, '#ddd'); } }
    });
    layer(camX, 1, 24, 43, (x) => { R(x, gy - 14, 3, 14, '#f0f0f0'); R(x - 10, gy - 12, 24, 2, '#f0f0f0'); R(x - 10, gy - 6, 24, 2, '#f0f0f0'); });
  } else if (th === 'river') {
    layer(camX, 0.25, 30, 51, (x, a) => { R(x - 10, gy - 70 - a * 30, 24, 40, '#2a7a4a'); R(x, gy - 40, 4, 40, '#4a3018'); });
    layer(camX, 0.5, 90, 52, (x, a) => { if (a < 0.5) { R(x, gy - 34, 2, 34, '#5a3a1a'); R(x - 10, gy - 38, 22, 4, '#3a9a3a'); R(x + 30, gy - 10, 4, 10, '#6a8a3a'); R(x + 31, gy - 14, 2, 4, '#5a3a1a'); } });
  } else if (th === 'town' || th === 'final') {
    layer(camX, 0.2, 90, 61, (x, a) => hill(x, gy, 25 + a * 25, th === 'final' ? '#6a5a6a' : '#7ab05a'));
    layer(camX, 0.5, 80, 62, (x, a, b) => {
      const cols = ['#e8d8a8', '#a8c8e8', '#f0b8a8', '#c8e0b0', '#f0f0f0', '#d8b8e0'];
      const c = cols[Math.floor(a * cols.length)], hh = 40 + b * 16;
      R(x, gy - hh, 56, hh, c); for (let i = 0; i < 16; i += 2) R(x - 4 + i, gy - hh - i, 64 - i * 2, 2, b > 0.5 ? '#5a3a3a' : '#3a4a5a');
      R(x + 8, gy - hh + 10, 10, 10, '#4a6a8a'); R(x + 38, gy - hh + 10, 10, 10, '#4a6a8a'); R(x + 24, gy - 20, 10, 20, '#6a3a2a');
      R(x + 62, gy - 50, 3, 50, '#5a3a1a'); R(x + 54, gy - 64, 20, 18, '#3a8a3a');
    });
    layer(camX, 1, 140, 63, (x) => { R(x, gy - 16, 2, 16, '#6a4a2a'); R(x - 3, gy - 22, 8, 6, '#3060c0'); R(x + 4, gy - 22, 1, 4, '#e02020'); });
  }
}

// ---------- facades ----------
function drawHouseFacade(x, gy, s) {
  // 6 tiles wide; door center at x+48
  const w = 96, h = 64;
  R(x, gy - h, w, h, s.wall); for (let y = gy - h + 4; y < gy; y += 6) R(x, y, w, 1, s.wallD);
  for (let i = 0; i < 40; i += 2) R(x - 8 + i, gy - h - i, w + 16 - i * 2, 2, s.roof);
  R(x + 70, gy - h - 34, 10, 20, '#8a4a3a');
  R(x + 38, gy - 34, 20, 34, s.door); R(x + 40, gy - 32, 16, 14, lighten(s.door)); R(x + 53, gy - 18, 2, 2, '#f8d030');
  R(x + 8, gy - 48, 20, 18, '#fff'); R(x + 10, gy - 46, 16, 14, '#8ac8f0'); R(x + 17, gy - 46, 2, 14, '#fff');
  R(x + 68, gy - 48, 20, 18, '#fff'); R(x + 70, gy - 46, 16, 14, '#8ac8f0'); R(x + 77, gy - 46, 2, 14, '#fff');
  R(x + 34, gy - 2, 28, 2, '#8a8a8a');
  R(x + 104, gy - 16, 2, 16, '#6a4a2a'); R(x + 100, gy - 22, 10, 7, s.mail || '#3060c0');
}
function drawPound(x, gy) {
  R(x, gy - 72, 112, 72, '#9a9a90'); for (let y = gy - 72; y < gy; y += 8) for (let xx = x + ((y / 8) % 2 ? 0 : 8); xx < x + 112; xx += 16) R(xx, y, 1, 8, '#7a7a70');
  for (let y = gy - 72; y < gy; y += 8) R(x, y, 112, 1, '#7a7a70');
  R(x + 10, gy - 66, 92, 14, '#2a4a8a'); text('CITY DOG POUND', x + 14, gy - 62, '#fff');
  R(x + 14, gy - 44, 16, 16, '#3a3a3a'); for (let i = 0; i < 16; i += 3) R(x + 14 + i, gy - 44, 1, 16, '#aaa');
  R(x + 80, gy - 44, 16, 16, '#3a3a3a'); for (let i = 0; i < 16; i += 3) R(x + 80 + i, gy - 44, 1, 16, '#aaa');
  R(x + 44, gy - 36, 24, 36, '#5a5a5a');
  // fence + open gate
  for (let i = 0; i < 48; i += 4) { R(x + 112 + i, gy - 28, 1, 28, '#b0b0b0'); }
  R(x + 112, gy - 28, 48, 1, '#d0d0d0'); R(x + 112, gy - 14, 48, 1, '#c0c0c0');
}
function drawTavernFacade(x, gy, t) {
  R(x, gy - 80, 112, 80, '#6a3a1e'); for (let y = gy - 80; y < gy; y += 6) R(x, y, 112, 1, '#4a2410');
  R(x - 4, gy - 84, 120, 6, '#3a1e0c');
  R(x + 14, gy - 74, 84, 16, '#1a1a1a'); const on = (t >> 4) % 4 !== 0;
  text('TAVERN', x + 38, gy - 69, on ? '#ff60c0' : '#6a2a4a');
  R(x + 44, gy - 40, 24, 40, '#3a1e0c'); R(x + 46, gy - 38, 20, 12, '#f0c060'); R(x + 62, gy - 20, 2, 2, '#f8d030');
  R(x + 8, gy - 48, 26, 20, '#f0c060'); R(x + 78, gy - 48, 26, 20, '#f0c060'); text('BEER', x + 9, gy - 41, on ? '#40e0ff' : '#2a5a6a'); text('NUTS', x + 79, gy - 41, on ? '#ffe040' : '#6a5a2a');
}

// ---------- real cats (side view, facing right). x = center, y = feet ----------
const CATLOOK = {
  ragdoll: { sc: 1.05, base: '#f2ead8', dark: '#d8ccb4', light: '#fffaf0', point: '#6b5244', eye: '#3a7ad8', pat: 'points', fluffy: 1 },
  persian: { sc: 1.1, base: '#f6f6f6', dark: '#d4d4d4', light: '#ffffff', point: null, eye: '#e08a20', pat: 'none', fluffy: 2, flat: 1 },
  british: { sc: 1.05, base: '#8a96a6', dark: '#6a7484', light: '#a8b4c4', point: null, eye: '#e09030', pat: 'none', chunky: 1 },
  siamese: { sc: 1, base: '#ece0c6', dark: '#cdbd9e', light: '#faf2e0', point: '#3a2a22', eye: '#3a8ae0', pat: 'points', slim: 1 },
  mainecoon: { sc: 1.3, base: '#8a5a2b', dark: '#5a3a1a', light: '#b08050', point: null, eye: '#d0b020', pat: 'tabby', stripe: '#3e2410', fluffy: 1, tufts: 1, chest: '#ecdcc4' },
  abyssinian: { sc: 1, base: '#c0702e', dark: '#8a4a1a', light: '#dc945a', point: null, eye: '#30a040', pat: 'ticked', stripe: '#7a3e12', slim: 1 },
  bengal: { sc: 1.08, base: '#d9a441', dark: '#a87a2a', light: '#f0cc80', point: null, eye: '#30b040', pat: 'spots', stripe: '#3a2410', mean: 1 },
  sphynx: { sc: 1.05, base: '#e8b9a8', dark: '#c98f80', light: '#f6d6c8', point: null, eye: '#b8e030', pat: 'wrinkle', stripe: '#c48474', bigEars: 1, mean: 1, slim: 1 },
};
function drawCat(x, y, breed, f, flip, o) {
  o = o || {};
  const C = Object.assign({}, CATLOOK[breed] || CATLOOK.ragdoll);
  if (o.ghost) { C.base = '#ffffff'; C.dark = '#dfe8ff'; C.light = '#ffffff'; C.point = C.point ? '#e8eeff' : null; C.stripe = '#e8eeff'; C.eye = '#8ac8ff'; C.chest = null; }
  const sc = C.sc * 1.25, step = (f >> 3) % 2, arch = o.arch ? 1 : 0;
  sb(Math.round(x - 9 * sc), Math.round(y - 13 * sc), 18, flip, sc);
  const pt = C.point || C.base, legC = C.pat === 'points' ? C.point : C.base, legF = C.pat === 'points' ? shade(C.point) : C.dark;
  // tail (S-curve, tip sways)
  const sway = o.ghost ? 0 : ((f >> 4) % 2);
  const tc = C.pat === 'points' ? C.point : C.base;
  p(2, 5, 1, 2, tc); p(1, 3, 1, 3, tc); p(0 + sway, 1, 1, 2, tc); p(1 - sway, 0, 1, 1, tc);
  if (C.fluffy) { p(0, 2, 2, 4, tc); p(sway, 0, 2, 2, tc); }
  if (C.pat === 'tabby') { p(1, 4, 1, 1, C.stripe); p(0 + sway, 1, 1, 1, C.stripe); }
  // legs (thin, far legs darker)
  const L = (lx, far) => p(lx, 9, 1, 3 + (C.slim ? 1 : 0), far ? legF : legC);
  if (step) { L(4, 1); L(10, 1); L(3); L(9); } else { L(3, 1); L(9, 1); L(5); L(11); }
  // body: arched back, belly
  const bodyTop = 4 - arch;
  p(3, bodyTop + 1, 9, 4 + arch, C.base); p(4, bodyTop, 7, 1, C.base); p(4, bodyTop, 6, 1, C.light);
  if (C.chunky) p(2, 5, 11, 4, C.base);
  if (C.fluffy) { p(3, 9, 8, 1, C.base); p(2, 6, 1, 3, C.base); }
  p(4, 8 + (C.chunky ? 1 : 0), 6, 1, C.light);
  if (C.chest) p(10, 5, 2, 4, C.chest);
  // patterns
  if (C.pat === 'tabby') for (let i = 4; i < 11; i += 2) p(i, bodyTop, 1, 3, C.stripe);
  if (C.pat === 'ticked') for (let i = 4; i < 11; i += 3) p(i, bodyTop + 1, 1, 1, C.stripe);
  if (C.pat === 'spots') { p(4, 5, 2, 1, C.stripe); p(7, 6, 2, 1, C.stripe); p(5, 7, 1, 1, C.stripe); p(9, 5, 1, 1, C.stripe); p(10, 7, 1, 1, C.stripe); }
  if (C.pat === 'wrinkle') { p(9, 5, 1, 2, C.stripe); p(10, 5, 1, 1, C.stripe); p(4, 6, 3, 1, C.stripe); }
  // head (round), ears (triangles), face
  const hx = 11, hy = 1;
  p(hx, hy + 1, 6, 4, C.base); p(hx + 1, hy, 4, 1, C.base); p(hx + 1, hy + 5, 4, 1, C.base);
  if (C.fluffy === 2) { p(hx - 1, hy + 1, 1, 5, C.base); p(hx, hy + 6, 5, 1, C.base); }
  if (C.pat === 'points') { p(hx + 2, hy + 2, 4, 4, C.point); }
  const earC = C.pat === 'points' ? C.point : C.base;
  if (C.bigEars) { p(hx, hy - 3, 2, 3, earC); p(hx, hy - 4, 1, 1, earC); p(hx + 3, hy - 3, 2, 3, earC); p(hx + 4, hy - 4, 1, 1, earC); p(hx + 1, hy - 2, 1, 2, '#f0a0a0'); }
  else { p(hx, hy - 1, 2, 1, earC); p(hx, hy - 2, 1, 1, earC); p(hx + 3, hy - 1, 2, 1, earC); p(hx + 4, hy - 2, 1, 1, earC); p(hx + 1, hy - 1, 1, 1, o.ghost ? '#ffd0e0' : '#e89a9a'); }
  if (C.tufts) { p(hx, hy - 3, 1, 1, C.dark); p(hx + 4, hy - 3, 1, 1, C.dark); }
  if (C.pat === 'tabby') { p(hx + 2, hy, 1, 2, C.stripe); p(hx + 4, hy, 1, 2, C.stripe); p(hx + 3, hy + 1, 1, 1, C.stripe); }
  // eye: almond with slit pupil
  if (o.closed) p(hx + 3, hy + 2, 2, 1, '#333');
  else { p(hx + 3, hy + 2, 2, 1, C.eye); p(hx + 4, hy + 2, 1, 1, '#111'); if (C.mean) p(hx + 3, hy + 1, 2, 1, C.pat === 'points' ? '#222' : C.dark); }
  // muzzle, nose, mouth, whiskers
  if (!C.flat) p(hx + 6, hy + 3, 1, 2, C.pat === 'points' ? C.point : C.light);
  p(hx + (C.flat ? 5 : 6), hy + 3, 1, 1, o.ghost ? '#ffc0d0' : '#e07a8a');
  if (o.hiss) { p(hx + 5, hy + 4, 2, 2, '#6a1824'); p(hx + 5, hy + 4, 1, 1, '#fff'); }
  else p(hx + 5, hy + 5, 1, 1, '#5a3030');
  const wc = o.ghost ? '#ffffff' : '#e8e8e8';
  p(hx + 6, hy + 3, 3, 1, wc); p(hx + 6, hy + 5, 3, 1, wc);
  if (o.ghost) { // halo + wings
    const fl = (f >> 3) % 2;
    p(hx + 1, hy - 4 - (C.bigEars ? 2 : 0), 4, 1, '#ffe040'); p(hx, hy - 5 - (C.bigEars ? 2 : 0), 1, 1, '#ffe040'); p(hx + 5, hy - 5 - (C.bigEars ? 2 : 0), 1, 1, '#ffe040');
    if (fl) { p(4, 0, 2, 4, '#ffffff'); p(3, -2, 2, 3, '#ffffff'); p(6, 1, 2, 3, '#eef4ff'); }
    else { p(3, 3, 5, 2, '#ffffff'); p(1, 2, 3, 2, '#ffffff'); }
  }
}

// food (local sprite coords, ~7x6) - bites removes the right side
function drawFoodLocal(kind, x, y, bites) {
  const cut = Math.min(5, bites || 0), w = 7 - cut;
  if (w <= 0) return;
  if (kind === 'burger') { p(x, y, w, 2, '#d89040'); p(x, y + 2, w, 1, '#40b030'); p(x, y + 3, w, 1, '#f0c020'); p(x, y + 4, w, 1, '#6a3010'); p(x, y + 5, w, 1, '#d89040'); if (w > 3) p(x + 1, y, 1, 1, '#f8e8c0'); }
  else if (kind === 'taco') { p(x, y + 1, w, 1, '#40b030'); p(x, y + 2, w, 1, '#a03010'); p(x, y + 3, w, 3, '#f0c040'); p(x, y + 5, w, 1, '#c89020'); if (w > 4) p(x + 2, y + 1, 1, 1, '#e02020'); }
  else if (kind === 'wing') { p(x, y + 3, 2, 2, '#f0e8d8'); if (w > 2) p(x + 2, y + 1, w - 2, 5, '#c86020'); if (w > 3) p(x + 3, y + 2, 1, 1, '#e08a40'); }
  else { p(x, y, w, 2, '#c8902a'); p(x, y + 2, Math.max(1, w - 1), 2, '#f0c040'); p(x + 1, y + 4, Math.max(1, w - 3), 2, '#f0c040'); if (w > 3) p(x + 2, y + 2, 2, 1, '#c02020'); }
}

// ---------- solid scenery props ----------
function drawProp(d, cx) {
  const x = d.x * T - cx, w = d.w * T, h = d.h * T, b = d.row * T, y = b - h;
  if (x > W + 4 || x + w < -4) return;
  switch (d.kind) {
    case 'car': R(x + 2, y + 12, w - 4, 12, d.c); R(x + 8, y + 3, w - 20, 10, d.c); R(x + 10, y + 5, 10, 7, '#9ad0f0'); R(x + 22, y + 5, 8, 7, '#9ad0f0'); R(x + 2, y + 16, 4, 3, '#ffe080'); R(x + w - 5, y + 16, 3, 3, '#e03030');
      for (const wx of [x + 6, x + w - 16]) { R(wx, b - 9, 10, 9, '#1a1a1a'); R(wx + 3, b - 6, 4, 3, '#aaa'); } R(x + 2, y + 21, w - 4, 2, shade(d.c)); break;
    case 'dumpster': R(x, y + 4, w, h - 4, '#2a6a3a'); R(x - 1, y + 2, w + 2, 4, '#1f5a2f'); for (let i = 4; i < w; i += 6) R(x + i, y + 8, 2, h - 12, '#225a30'); R(x + 3, b - 3, 4, 3, '#222'); R(x + w - 7, b - 3, 4, 3, '#222'); break;
    case 'bench': R(x, y + 2, w, 3, '#9a6a3a'); R(x, y + 7, w, 3, '#9a6a3a'); R(x + 2, y + 10, 2, 6, '#333'); R(x + w - 4, y + 10, 2, 6, '#333'); R(x, y - 6, w, 3, '#9a6a3a'); R(x + 2, y - 6, 2, 8, '#333'); R(x + w - 4, y - 6, 2, 8, '#333'); break;
    case 'stump': R(x + 1, y + 3, w - 2, h - 3, '#7a4a22'); R(x, y, w, 4, '#c8945a'); R(x + 4, y + 1, w - 8, 2, '#a8743a'); R(x + 7, y + 1, 2, 1, '#7a4a22'); R(x - 2, b - 3, 4, 3, '#6a3a18'); R(x + w - 2, b - 3, 4, 3, '#6a3a18'); break;
    case 'logpile': for (let r = 0; r < 2; r++) for (let i = 0; i < (r ? 2 : 3); i++) { const lx = x + i * 16 + (r ? 8 : 0), ly = b - 16 - r * 14; R(lx + 1, ly + 1, 14, 14, '#8a5a2a'); R(lx + 4, ly + 4, 8, 8, '#c8945a'); R(lx + 7, ly + 7, 2, 2, '#8a5a2a'); } break;
    case 'rock': R(x + 2, y + 4, w - 4, h - 4, '#8a8a88'); R(x + 5, y + 1, w - 12, 4, '#9a9a98'); R(x + 6, y + 3, 6, 2, '#b0b0ae'); R(x + 2, b - 3, w - 4, 3, '#6a6a68'); break;
    case 'haybale': R(x + 1, y + 1, w - 2, h - 2, '#e0c050'); R(x + 4, y, w - 8, h, '#e0c050'); for (let r = 4; r < 14; r += 4) { R(x + 16 - r, y + 16 - r, r * 2, 1, '#b09020'); R(x + 16 - r, y + 16 + r, r * 2, 1, '#b09020'); } R(x + 14, y + 14, 4, 4, '#c8a030'); break;
    case 'tractor': R(x + 2, y + 6, 26, 12, '#2a8a3a'); R(x + 24, y - 6, 2, 12, '#333'); R(x + 6, y - 4, 14, 10, '#2a8a3a'); R(x + 8, y - 2, 10, 6, '#9ad0f0'); R(x + 2, b - 20, 20, 20, '#1a1a1a'); R(x + 7, b - 15, 10, 10, '#f0c020'); R(x + 34, b - 12, 12, 12, '#1a1a1a'); R(x + 37, b - 9, 6, 6, '#f0c020'); R(x + 28, y + 8, 18, 10, '#2a8a3a'); break;
    case 'trough': R(x, y + 2, w, h - 2, '#8a5a2a'); R(x + 2, y + 3, w - 4, 4, '#4a90d0'); R(x, y + 2, w, 1, '#a87a4a'); R(x + 2, b - 3, 3, 3, '#5a3a1a'); R(x + w - 5, b - 3, 3, 3, '#5a3a1a'); break;
    case 'canoe': R(x + 4, y + 4, w - 8, h - 6, '#c03020'); R(x, y + 6, w, 6, '#c03020'); R(x + 2, y + 6, w - 4, 2, '#e05040'); R(x + 10, b - 2, w - 20, 2, '#6a2010'); break;
    case 'mailboxes': R(x + 7, y + 10, 2, h - 10, '#6a4a2a'); R(x, y + 2, 16, 9, '#3060c0'); R(x, y + 2, 16, 2, '#4a80e0'); R(x + 13, y - 3, 2, 6, '#e02020'); R(x + 2, y + 14, 12, 6, '#202020'); break;
  }
}
// natural-looking dirt mound
function drawMound(m, cx, lvWater) {
  const mx = m.x * T - cx; if (mx < -48 || mx > W + 16) return;
  const top = m.top * T, bot = (m.base || (lvWater ? 5 : 13)) * T, seed = m.x * 977;
  for (let c = -3; c < 35; c++) {
    const u = (c - 15.5) / 18.5, curve = 1 - u * u;
    let ty = Math.round(top + 5 - curve * 7 + (hash(seed + c * 13) - 0.5) * 1.6);
    if (c < 0 || c > 31) ty = Math.max(ty, bot - 3 + Math.round(hash(seed + c) * 2));
    const hgt = bot - ty; if (hgt <= 0) continue;
    R(mx + c, ty, 1, hgt, '#8a5a2e');
    R(mx + c, ty, 1, 2, '#a8763e');
    R(mx + c, ty + Math.round(hgt * 0.6), 1, Math.ceil(hgt * 0.4), '#74481f');
    if (hash(seed + c * 7) > 0.86) R(mx + c, ty + 3 + hash(seed + c * 3) * (hgt - 5), 2, 2, hash(seed + c) > 0.5 ? '#5a3818' : '#a8a090');
    if (hash(seed + c * 31) > 0.9 && c > 2 && c < 29) { R(mx + c, ty - 2, 1, 2, '#4a9a2a'); R(mx + c + 1, ty - 1, 1, 1, '#5aaa3a'); }
  }
  R(mx + 9, top + 4, 3, 1, '#6a4020'); R(mx + 20, top + 7, 2, 1, '#6a4020');
}

// ---------- themed interiors (one style per world) ----------
const INTERIORS = {
  1: { name: 'CITY LOFT', wall: ['brick'], wallC: ['#a8503a', '#8a4a3a', '#b86848'], floor: ['concrete', 'darkwood'], couch: [{ c: '#2a2a2e', pat: 'leather', arm: 'track', legs: 'metal' }, { c: '#9a5a2a', pat: 'leather', arm: 'track', legs: 'metal' }, { c: '#5a6a7a', pat: 'plain', arm: 'track', legs: 'metal' }],
       rug: ['#6a6a70', '#2a3a5a'], rugPat: 'geo', door: { c: '#6a7078', style: 'steel' }, deco: ['cityview', 'abstract'], plant: ['fiddle', 'snake'], pillows: ['#e0c040', '#e05030', '#f0f0f0'] },
  2: { name: 'LOG CABIN', wall: ['logs'], wallC: ['#9a6a3a', '#8a5a2e'], floor: ['plank'], couch: [{ c: '#a02828', pat: 'plaid', arm: 'rolled', legs: 'bun' }, { c: '#2a6a3a', pat: 'plaid', arm: 'rolled', legs: 'bun' }, { c: '#7a4a2a', pat: 'leather', arm: 'rolled', legs: 'bun' }],
       rug: ['#5a3a22'], rugPat: 'bear', door: { c: '#7a4a22', style: 'plank' }, deco: ['antlers', 'fireplace'], plant: ['pine', 'fern'], pillows: ['#e0d0a0', '#3a5a3a', '#a02828'] },
  3: { name: 'FARMHOUSE', wall: ['floral'], wallC: ['#f4e8b8', '#f0e0c8'], floor: ['oak'], couch: [{ c: '#e8c8b0', pat: 'floral', arm: 'rolled', legs: 'skirt' }, { c: '#c8d8e8', pat: 'floral', arm: 'rolled', legs: 'skirt' }],
       rug: ['#b06a3a', '#6a8a4a'], rugPat: 'braided', door: { c: '#f4f4ee', style: 'farm' }, deco: ['sunflowerart', 'quilt'], plant: ['sunflower', 'wheat'], pillows: ['#e0b030', '#c05050', '#6a8a4a'] },
  4: { name: 'RANCH HOUSE', wall: ['shiplap', 'barnwood'], wallC: ['#f2efe6', '#9a7a5a'], floor: ['barn'], couch: [{ c: '#6a3a1e', pat: 'nailhead', arm: 'rolled', legs: 'wood' }, { c: '#8a5a32', pat: 'nailhead', arm: 'rolled', legs: 'wood' }],
       rug: ['cowhide'], rugPat: 'cowhide', door: { c: '#8a2a20', style: 'barn' }, deco: ['horseshoe', 'cowboyhat'], plant: ['cactus', 'succulent'], pillows: ['#f4f0e8', '#3a5a8a', '#c88a3a'] },
  5: { name: 'RIVER COTTAGE', wall: ['shiplap'], wallC: ['#bfe0ea', '#d4ecf0'], floor: ['whitewash'], couch: [{ c: '#f4f4f0', pat: 'slip', arm: 'rolled', legs: 'skirt' }, { c: '#e8e2d2', pat: 'slip', arm: 'track', legs: 'wood' }],
       rug: ['#2a4a7a'], rugPat: 'stripes', door: { c: '#3aa8a8', style: 'porthole' }, deco: ['lifering', 'oars'], plant: ['palm', 'birdofparadise'], pillows: ['#2a4a7a', '#f08060', '#f0d050'] },
  6: { name: 'TOWN HOUSE', wall: ['damask', 'plain'], wallC: ['#e8dcc8', '#d8e0d0', '#e0d0d8'], floor: ['carpet'], couch: [{ c: '#8a8a90', pat: 'plain', arm: 'track', legs: 'wood', sect: 1 }, { c: '#3a4a6a', pat: 'tufted', arm: 'rolled', legs: 'wood' }, { c: '#8a3a4a', pat: 'tufted', arm: 'rolled', legs: 'wood' }],
       rug: ['#7a3a3a', '#3a5a6a'], rugPat: 'persian', door: { c: '#f8f8f4', style: 'panel' }, deco: ['photos', 'clock'], plant: ['monstera', 'ficus'], pillows: ['#e0c040', '#4a8aa0', '#f0f0f0'] },
};
function drawPlant(kind, x, FY) { // x = pot center
  const pot = (c) => { R(x - 7, FY - 14, 14, 12, c); R(x - 8, FY - 16, 16, 3, shade(c)); R(x - 6, FY - 2, 12, 2, shade(c)); };
  switch (kind) {
    case 'fiddle': pot('#e8e4dc'); R(x - 1, FY - 60, 2, 46, '#6a4a2a'); [[-10, -58], [4, -54], [-12, -44], [5, -40], [-9, -30], [3, -66]].forEach(([a, b]) => { R(x + a, FY + b, 9, 7, '#2a7a3a'); R(x + a + 1, FY + b + 1, 7, 2, '#3a9a4a'); }); break;
    case 'snake': pot('#3a3a3a'); for (let i = -6; i <= 6; i += 3) { const h = 22 + ((i * 7) & 15); R(x + i - 1, FY - 14 - h, 3, h, '#3a7a3a'); R(x + i, FY - 14 - h, 1, h, '#c8d060'); } break;
    case 'pine': pot('#8a4a2a'); R(x - 1, FY - 22, 3, 8, '#5a3a1a'); for (let i = 0; i < 5; i++) { const w = 18 - i * 3; R(x - w / 2, FY - 24 - i * 8, w, 8, i % 2 ? '#2a6a3a' : '#1f5a30'); } R(x - 1, FY - 66, 3, 3, '#f0d040'); break;
    case 'fern': pot('#8a5a3a'); for (let i = -4; i <= 4; i++) { R(x + i * 3, FY - 26 - Math.abs(i) * -2 + Math.abs(i) * 2, 2, 12, '#3a8a3a'); R(x + i * 4 - 2, FY - 28 + Math.abs(i) * 3, 5, 2, '#4a9a4a'); } break;
    case 'sunflower': R(x - 5, FY - 18, 10, 16, '#6a8ab0'); R(x - 6, FY - 20, 12, 3, '#8aaad0'); [[-6, -50], [3, -56], [7, -44]].forEach(([a, b]) => { R(x + a / 2, FY + b + 6, 2, -b - 24, '#3a8a2a'); R(x + a - 5, FY + b - 5, 12, 12, '#f0c020'); R(x + a - 2, FY + b - 2, 6, 6, '#6a3a1a'); }); break;
    case 'wheat': R(x - 6, FY - 20, 12, 18, '#c8a878'); R(x - 6, FY - 20, 12, 2, '#a88858'); for (let i = -5; i <= 5; i += 2) { R(x + i, FY - 44, 1, 24, '#c8a040'); R(x + i - 1, FY - 50, 3, 7, '#e0c050'); } break;
    case 'cactus': pot('#c86a3a'); R(x - 4, FY - 50, 8, 36, '#3a8a3a'); R(x - 3, FY - 52, 6, 2, '#3a8a3a'); R(x - 12, FY - 38, 8, 5, '#3a8a3a'); R(x - 12, FY - 46, 4, 10, '#3a8a3a'); R(x + 4, FY - 32, 7, 5, '#3a8a3a'); R(x + 8, FY - 42, 4, 12, '#3a8a3a'); for (let i = 0; i < 6; i++) R(x - 2 + (i % 2) * 3, FY - 48 + i * 6, 1, 1, '#d8e8a0'); R(x - 2, FY - 54, 4, 3, '#f060a0'); break;
    case 'succulent': R(x - 8, FY - 12, 16, 10, '#c86a3a'); for (let i = -2; i <= 2; i++) { R(x + i * 3 - 2, FY - 20 + Math.abs(i) * 2, 5, 9, '#6ab08a'); } R(x - 2, FY - 22, 4, 4, '#8ad0a8'); break;
    case 'palm': pot('#e8dcc0'); R(x - 1, FY - 50, 3, 36, '#8a6a3a'); for (const [a, b, w] of [[-20, -54, 18], [2, -54, 18], [-14, -60, 14], [0, -62, 14], [-22, -46, 10], [12, -48, 10]]) { R(x + a, FY + b, w, 3, '#2a8a4a'); R(x + a + 2, FY + b + 3, w - 4, 2, '#3a9a5a'); } break;
    case 'birdofparadise': pot('#3a6a8a'); for (let i = -3; i <= 3; i++) R(x + i * 3, FY - 50 + Math.abs(i) * 4, 4, 36 - Math.abs(i) * 4, '#2a7a4a'); R(x + 4, FY - 58, 8, 3, '#f08020'); R(x + 8, FY - 61, 3, 4, '#3060d0'); break;
    case 'monstera': pot('#f0f0f0'); for (const [a, b] of [[-16, -50], [2, -56], [-6, -40], [6, -36], [-14, -32]]) { R(x + a, FY + b, 14, 10, '#2a7a3a'); R(x + a + 4, FY + b + 2, 1, 6, '#e8e4dc'); R(x + a + 9, FY + b + 3, 1, 5, '#e8e4dc'); R(x + a + 6, FY + b + 10, 2, -b - 24, '#3a8a3a'); } break;
    case 'ficus': R(x - 8, FY - 14, 16, 12, '#a85a30'); R(x - 1, FY - 50, 3, 36, '#7a5a3a'); for (let i = 0; i < 18; i++) R(x - 18 + hash(i * 7) * 32, FY - 72 + hash(i * 13) * 30, 6, 4, i % 2 ? '#3a8a3a' : '#2a7030'); break;
  }
}
function drawSofa(x, FY, w, S, pillows) {
  const c = S.c, d = shade(c), dd = shade(d), l = lighten(c);
  const backTop = FY - 52, seatTop = FY - 24, armW = 12;
  // legs / skirt
  if (S.legs === 'skirt') { R(x + 3, FY - 10, w - 6, 10, d); for (let i = x + 8; i < x + w - 6; i += 10) R(i, FY - 10, 1, 10, dd); }
  else { const lc = S.legs === 'metal' ? '#333' : S.legs === 'bun' ? '#5a3a1a' : '#7a4a22'; for (const lx of [x + 5, x + w - 9]) R(lx, FY - 7, 4, 7, lc); if (S.legs === 'wood') { R(x + 5, FY - 2, 3, 2, shade(lc)); } }
  // back with rounded top + back cushions
  R(x + armW - 3, backTop + 2, w - (armW - 3) * 2, 30, d); R(x + armW - 1, backTop, w - (armW - 1) * 2, 2, d);
  const nb = w > 70 ? 3 : 2, bw = Math.floor((w - armW * 2) / nb);
  for (let i = 0; i < nb; i++) { const bx = x + armW + i * bw; R(bx + 1, backTop + 4, bw - 2, 24, c); R(bx + 2, backTop + 3, bw - 4, 1, c); R(bx + 2, backTop + 4, bw - 4, 2, l); R(bx + 1, backTop + 26, bw - 2, 2, d); }
  // seat cushions
  R(x + armW - 2, seatTop, w - (armW - 2) * 2, 12, c);
  for (let i = 0; i < nb; i++) { const bx = x + armW + i * bw; R(bx + 1, seatTop + 1, bw - 2, 2, l); if (i) R(bx, seatTop, 1, 9, d); }
  R(x + 4, seatTop + 9, w - 8, 6, d); // apron
  // arms
  for (const ax of [x, x + w - armW]) {
    if (S.arm === 'rolled') { R(ax, FY - 36, armW, 26, c); R(ax + 1, FY - 39, armW - 2, 3, c); R(ax + 2, FY - 40, armW - 4, 1, c); R(ax + 2, FY - 38, armW - 4, 2, l); R(ax + 3, FY - 35, armW - 6, 5, d); R(ax + 4, FY - 34, armW - 8, 3, c); }
    else { R(ax, FY - 38, armW, 28, c); R(ax, FY - 38, armW, 2, l); R(ax + (ax === x ? armW - 2 : 0), FY - 36, 2, 26, d); }
  }
  // fabric patterns
  if (S.pat === 'plaid') { for (let i = x + 2; i < x + w - 2; i += 6) R(i, backTop + 2, 1, FY - 12 - backTop, dd); for (let j = backTop + 4; j < FY - 12; j += 6) R(x + 1, j, w - 2, 1, dd); }
  if (S.pat === 'floral') for (let i = 0; i < 24; i++) R(x + 3 + hash(i * 5) * (w - 6), backTop + 6 + hash(i * 9) * 34, 2, 2, ['#e06080', '#80a050', '#f0a0b0'][i % 3]);
  if (S.pat === 'tufted') for (let i = x + armW + 4; i < x + w - armW - 2; i += 7) for (let j = 0; j < 3; j++) R(i, backTop + 8 + j * 6, 1, 1, dd);
  if (S.pat === 'nailhead') { for (let i = 0; i < 24; i += 3) { R(x + 2, FY - 34 + i, 1, 1, '#e0c060'); R(x + w - 3, FY - 34 + i, 1, 1, '#e0c060'); } for (let i = x + 6; i < x + w - 6; i += 3) R(i, seatTop + 12, 1, 1, '#e0c060'); }
  if (S.pat === 'leather') { R(x + armW + 2, backTop + 8, 2, 1, l); R(x + w - armW - 8, seatTop + 3, 3, 1, l); }
  if (S.pat === 'slip') { for (let i = x + 6; i < x + w - 6; i += 9) R(i, FY - 10, 1, 9, d); }
  if (S.sect) { R(x - 18, seatTop, 22, 12, c); R(x - 18, seatTop + 9, 22, 6, d); R(x - 18, seatTop, 22, 2, l); R(x - 16, FY - 7, 3, 7, '#7a4a22'); }
  // throw pillows (tilted squares)
  const pill = (px, col) => { R(px + 1, FY - 38, 10, 11, col); R(px, FY - 37, 12, 9, col); R(px + 2, FY - 37, 8, 1, lighten(col)); R(px + 5, FY - 34, 2, 2, shade(col)); };
  pill(x + armW, pillows[0]); pill(x + w - armW - 12, pillows[1]);
}
