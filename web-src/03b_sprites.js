// ================= VECTOR -> PIXEL SPRITES =================
// Shapes are drawn smoothly into a tiny canvas, then every pixel is snapped to the
// nearest palette colour with hard alpha, giving clean rounded 8-bit sprites.
const SPR = {};
function vsprite(key, w, h, draw) {
  if (SPR[key]) return SPR[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); const pal = [];
  const api = {
    x,
    fill(col) { x.fillStyle = col; if (!pal.includes(col)) pal.push(col); return api; },
    stroke(col, lw) { x.strokeStyle = col; x.lineWidth = lw || 1; x.lineCap = 'round'; x.lineJoin = 'round'; if (!pal.includes(col)) pal.push(col); return api; },
    ell(cx, cy, rx, ry, rot) { x.beginPath(); x.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2); x.fill(); return api; },
    rect(a, b, cw, ch) { x.fillRect(a, b, cw, ch); return api; },
    rrect(a, b, cw, ch, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + cw, b, a + cw, b + ch, r); x.arcTo(a + cw, b + ch, a, b + ch, r); x.arcTo(a, b + ch, a, b, r); x.arcTo(a, b, a + cw, b, r); x.closePath(); x.fill(); return api; },
    poly(pts) { x.beginPath(); x.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.closePath(); x.fill(); return api; },
    line(pts) { x.beginPath(); x.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.stroke(); return api; },
    curve(x0, y0, cx1, cy1, x1, y1) { x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(cx1, cy1, x1, y1); x.stroke(); return api; },
    px: [] // crisp single pixels drawn after snapping: [x,y,w,h,col]
  };
  draw(api);
  try {
    const img = x.getImageData(0, 0, w, h);
    if (img && img.data) {
      const d = img.data, P = pal.map(hx => { const n = parseInt(hx.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; });
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 120) { d[i + 3] = 0; continue; }
        const r = d[i], g2 = d[i + 1], b = d[i + 2];
        let best = 0, bd = 1e9;
        for (let k = 0; k < P.length; k++) { const dr = P[k][0] - r, dg = P[k][1] - g2, db = P[k][2] - b, dd = dr * dr + dg * dg + db * db; if (dd < bd) { bd = dd; best = k; } }
        d[i] = P[best][0]; d[i + 1] = P[best][1]; d[i + 2] = P[best][2]; d[i + 3] = 255;
      }
      x.putImageData(img, 0, 0);
    }
  } catch (e) { }
  for (const [a, b, cw, ch, col] of api.px) { x.fillStyle = col; x.fillRect(a, b, cw, ch); }
  // mirrored copy for facing left
  const m = document.createElement('canvas'); m.width = w; m.height = h;
  const mx = m.getContext('2d'); try { mx.translate(w, 0); mx.scale(-1, 1); mx.drawImage(c, 0, 0); } catch (e) { }
  return (SPR[key] = { r: c, l: m, w, h });
}
function blit(s, x, y, flip) { g.drawImage(flip ? s.l : s.r, Math.round(x), Math.round(y)); }

// ---------- cute cats ----------
const CUTE = {
  ragdoll: { base: '#f4ecdc', shade: '#ddd0b8', light: '#ffffff', point: '#7a5c48', eye: '#3a8ae8', pat: 'points', fluff: 1 },
  persian: { base: '#f8f8f8', shade: '#dcdcdc', light: '#ffffff', eye: '#f0a020', pat: 'none', fluff: 2 },
  british: { base: '#8e9aaa', shade: '#727e8e', light: '#b4c0cc', eye: '#f09830', pat: 'none', round: 1 },
  siamese: { base: '#f0e4cc', shade: '#d8c8a8', light: '#fff8ec', point: '#4a362c', eye: '#3a90f0', pat: 'points' },
  mainecoon: { base: '#a06a36', shade: '#7a4c22', light: '#f0e0c8', stripe: '#5a3618', eye: '#e8c020', pat: 'tabby', fluff: 1, tufts: 1, big: 1 },
  abyssinian: { base: '#d0803a', shade: '#a85e24', light: '#f4c890', stripe: '#8a4818', eye: '#40b050', pat: 'tabby' },
  bengal: { base: '#e0ac48', shade: '#c08a30', light: '#fae0a8', stripe: '#4a3014', eye: '#50c050', pat: 'spots' },
  sphynx: { base: '#f0c4b4', shade: '#d8a090', light: '#fadcd0', stripe: '#d09484', eye: '#a8e040', pat: 'wrinkle', bigEars: 1 },
};
function catSprite(breed, frame, ghost) {
  return vsprite('cat_' + breed + frame + (ghost ? 'g' : ''), 24, 20, S => {
    let C = Object.assign({}, CUTE[breed] || CUTE.ragdoll);
    if (ghost) C = Object.assign(C, { base: '#ffffff', shade: '#e4ecff', light: '#ffffff', point: C.point ? '#e8eeff' : null, stripe: '#e8eeff', eye: '#7ab8ff' });
    const pt = C.point || C.base, step = frame % 2;
    const tailC = C.pat === 'points' ? pt : C.base;
    // fluffy curled tail
    S.stroke(tailC, C.fluff ? 3.2 : 2.4).curve(6, 13, 0.5, 9, 3, 3.5);
    S.fill(tailC).ell(3.4, 3.4, C.fluff ? 1.9 : 1.4, C.fluff ? 1.9 : 1.4);
    if (C.pat === 'tabby') { S.fill(C.stripe).ell(2.2, 8, 1.1, 0.7).ell(2.2, 5.5, 1.1, 0.7); }
    // legs (short + chubby)
    const legC = C.pat === 'points' ? pt : C.base;
    const L = (lx, up) => { S.fill(legC).rrect(lx, 14 - up, 2.6, 5 + up, 1.2); S.fill(C.pat === 'points' ? pt : C.light).ell(lx + 1.3, 18.6, 1.5, 0.9); };
    if (step) { L(5.5, 1); L(12.2, 0); } else { L(7, 0); L(10.8, 1); }
    S.fill(C.shade); if (step) { S.rrect(7.6, 14, 2.4, 4.5, 1); S.rrect(14, 14, 2.4, 4.5, 1); } else { S.rrect(5.2, 14, 2.4, 4.5, 1); S.rrect(13.2, 14, 2.4, 4.5, 1); }
    // round body
    S.fill(C.base).ell(10, 13, C.big ? 7 : 6.3, C.big ? 4.8 : 4.2);
    if (C.fluff) S.ell(10, 13.4, 7, 4.6);
    S.fill(C.light).ell(11.5, 15, 3.8, 1.9);
    if (C.pat === 'tabby') { S.fill(C.stripe); for (const sx of [7, 9.6, 12.2]) S.ell(sx, 9.6, 0.8, 2.2); }
    if (C.pat === 'spots') { S.fill(C.stripe); [[6.5, 11.5], [9.5, 10.5], [12.5, 11.8], [8.2, 14], [11.2, 13.5]].forEach(([a, b]) => S.ell(a, b, 1.1, 0.8)); }
    if (C.pat === 'wrinkle') { S.stroke(C.stripe, 0.7).curve(12, 10, 13.5, 11, 15, 10).curve(6, 12, 7.5, 13, 9, 12); }
    // big round head (cute proportions)
    const hx = 16.2, hy = 8.4, hr = C.round ? 6.2 : 5.8;
    const earC = C.pat === 'points' ? pt : C.base, eS = C.bigEars ? 1.45 : 1;
    S.fill(earC).poly([hx - 5.2, hy - 1.5, hx - 4.3 * eS + 0.2, hy - 7.6 * eS, hx - 0.8, hy - 4.6]);
    S.fill(earC).poly([hx + 0.8, hy - 4.8, hx + 4.2 * eS - 0.4, hy - 7.8 * eS, hx + 5.4, hy - 1.2]);
    S.fill(ghost ? '#ffd8e8' : '#f4a0b0').poly([hx - 4.3, hy - 2.4, hx - 3.9 * eS + 0.2, hy - 6.2 * eS, hx - 1.8, hy - 4.2]);
    S.fill(ghost ? '#ffd8e8' : '#f4a0b0').poly([hx + 1.8, hy - 4.3, hx + 3.9 * eS - 0.4, hy - 6.4 * eS, hx + 4.4, hy - 2.2]);
    if (C.tufts) { S.fill(C.shade).ell(hx - 4, hy - 7.6, 0.6, 1).ell(hx + 3.8, hy - 7.8, 0.6, 1); }
    S.fill(C.base).ell(hx, hy, hr, hr * 0.92);
    if (C.fluff === 2) S.ell(hx - 0.5, hy + 1, hr + 0.8, hr * 0.85);
    if (C.pat === 'points') S.fill(pt).ell(hx + 1.6, hy + 2, 3.6, 3.2);
    if (C.pat === 'tabby') { S.fill(C.stripe).ell(hx - 1.4, hy - 4.6, 0.6, 1.4).ell(hx + 0.4, hy - 5, 0.6, 1.5).ell(hx + 2.2, hy - 4.6, 0.6, 1.4); }
    // muzzle + cheeks
    S.fill(C.pat === 'points' ? pt : C.light).ell(hx + 2.2, hy + 2.6, 2.8, 1.9);
    S.fill(ghost ? '#ffe4ee' : '#f8b8c0').ell(hx - 2.4, hy + 2.4, 1.2, 0.8);
    // big sparkly eyes (3/4 view: both eyes show)
    if (ghost) { S.fill('#555577'); S.px.push([Math.round(hx - 2), Math.round(hy), 2, 1, '#555577'], [Math.round(hx + 2), Math.round(hy), 2, 1, '#555577']); }
    else {
      S.fill(C.eye).ell(hx - 1.3, hy - 0.2, 1.5, 1.9).ell(hx + 2.6, hy - 0.2, 1.3, 1.8);
      S.fill('#1a1a24').ell(hx - 1.1, hy + 0.1, 1.0, 1.5).ell(hx + 2.8, hy + 0.1, 0.9, 1.4);
      S.px.push([Math.round(hx - 2), Math.round(hy - 1), 1, 1, '#ffffff'], [Math.round(hx + 2), Math.round(hy - 1), 1, 1, '#ffffff']);
    }
    // nose + mouth + whiskers (crisp pixels)
    const nx = Math.round(hx + 2.4), ny = Math.round(hy + 1.6);
    S.px.push([nx, ny, 2, 1, '#e86080'], [nx, ny + 1, 1, 1, '#7a3a3a'], [nx + 1, ny + 2, 1, 1, '#7a3a3a'], [nx - 1, ny + 2, 1, 1, '#7a3a3a']);
    S.px.push([nx + 3, ny, 3, 1, ghost ? '#ffffff' : '#d8d8d8'], [nx + 3, ny + 2, 3, 1, ghost ? '#ffffff' : '#d8d8d8']);
    if (ghost) { // halo + little wings
      S.px.push([Math.round(hx - 3), 0, 6, 1, '#ffe040'], [Math.round(hx - 4), 1, 1, 1, '#ffe040'], [Math.round(hx + 3), 1, 1, 1, '#ffe040']);
    }
  });
}
// x = centre, y = feet
function drawCat(x, y, breed, f, flip, o) {
  o = o || {};
  const s = catSprite(breed, (f >> 3) % 2, !!o.ghost);
  const big = (CUTE[breed] || {}).big ? 1 : 0;
  blit(s, x - 12, y - 19 - big, flip);
  if (o.ghost) { const fl = (f >> 3) % 2, wx = flip ? x + 2 : x - 8; R(wx, y - 16 - fl * 3, 6, 3, '#ffffff'); R(wx + (flip ? 2 : 0), y - 18 - fl * 3, 4, 2, '#f0f4ff'); }
  if (o.hiss) { const mx = flip ? x - 9 : x + 7; R(mx, y - 9, 2, 2, '#6a1824'); }
}

// ---------- Smokey: cute fawn boxer ----------
function boxerSprite(frame, pose) {
  return vsprite('boxer' + frame + pose, 40, 30, S => {
    const F = '#c8843c', FD = '#a0652a', FL = '#e0a868', W = '#fafafa', M = '#1e1a18';
    if (pose === 'lie') {
      S.fill(F).ell(18, 24, 12, 4.6); S.fill(W).ell(26, 26, 4, 2.4);
      S.fill(F).rrect(27, 14, 11, 10, 4); S.fill(M).rrect(33, 18, 6, 6, 2.4); S.fill(FD).poly([27, 15, 29, 12, 31, 17]);
      S.fill(W).rect(30, 14, 1.6, 5); S.px.push([31, 18, 3, 1, '#222']);
      S.fill(W).rrect(24, 26, 10, 3, 1.5);
      return;
    }
    const st = frame % 2;
    // tail nub
    S.fill(F).rrect(4, 8, 3, 6, 1.4);
    // legs (long, white socks)
    const leg = (lx, back) => { S.fill(back ? FD : F).rrect(lx, 17, 3.4, 12, 1.5); S.fill(W).rrect(lx - 0.2, 25, 3.8, 4, 1.4); };
    if (st) { leg(7, 1); leg(21, 1); leg(10, 0); leg(24, 0); } else { leg(9, 1); leg(23, 1); leg(6.5, 0); leg(20.5, 0); }
    // athletic body
    S.fill(F).ell(15.5, 15, 10.5, 5.8); S.fill(FL).ell(14, 11, 7, 1.6);
    S.fill(W).ell(24, 17, 4, 5.2);
    // pizza-slice collar
    S.fill('#f2c040').rrect(24.5, 7.5, 3.4, 9, 1.4);
    S.px.push([25, 9, 2, 1, '#d02020'], [26, 12, 1, 1, '#d02020'], [25, 14, 2, 1, '#d02020']);
    // big square head
    S.fill(F).rrect(26, 1.5, 11, 12, 4);
    S.fill(FD).poly([26.5, 3.5, 29.5, 0.5, 30.5, 6.5]); // floppy folded ear
    S.fill(W).rect(31.4, 1.6, 1.8, 7); // white blaze
    // black mask muzzle + jowls
    S.fill(M).rrect(33, 7.4, 6.6, 6, 2.6);
    S.fill(M).ell(30.8, 6.2, 1.9, 1.8);
    // big kind eyes
    S.px.push([30, 5, 2, 2, '#4a2a14'], [30, 5, 1, 1, '#ffffff'], [37, 7, 2, 1, '#000000']);
    // happy tongue
    if (st) S.px.push([35, 14, 2, 3, '#f07090']); else S.px.push([35, 14, 2, 2, '#f07090']);
  });
}
// ---------- Koa: big fluffy brown Newfoundland ----------
function newfSprite(frame, pose) {
  return vsprite('newf' + frame + pose, 60, 42, S => {
    const B = '#5a3820', BD = '#3e2614', BL = '#7c5434', MZ = '#4a2c18';
    if (pose === 'lie') {
      S.fill(B).ell(26, 33, 22, 8); for (let i = 6; i < 48; i += 3) S.fill(BD).ell(i, 39.5, 1.6, 1.4);
      S.fill(BL).ell(24, 27, 14, 2.2);
      S.fill(B).ell(5, 32, 5, 4);
      S.fill(B).rrect(40, 30, 16, 6, 3); // front paws
      S.fill(B).ell(48, 26, 9, 8); S.fill(BD).poly([40, 22, 44, 19, 45, 33, 40, 31]);
      S.fill(MZ).rrect(51, 24, 8, 7, 3); S.px.push([57, 25, 2, 2, '#111'], [46, 25, 3, 1, '#111']);
      return;
    }
    const st = frame % 2;
    // big bushy tail hanging down
    S.fill(B).ell(5.5, 22, 4, 9, 0.2); S.fill(BD).ell(4.5, 28, 2.6, 3.4);
    // thick feathered legs
    const leg = (lx, back) => { S.fill(back ? BD : B).rrect(lx, 26, 6.4, 14, 2.6); S.fill(back ? BD : B).poly([lx - 1.4, 30, lx, 26, lx, 38]); S.fill(BD).rrect(lx - 0.4, 38.4, 7.2, 3, 1.4); };
    if (st) { leg(9, 1); leg(33, 1); leg(13.5, 0); leg(37.5, 0); } else { leg(12, 1); leg(36, 1); leg(8.5, 0); leg(32.5, 0); }
    // huge shaggy body
    S.fill(B).ell(25, 21, 20, 11.5);
    for (let i = 8; i < 44; i += 3.2) S.fill(B).ell(i, 31.5, 1.8, 2.4); // shaggy belly fringe
    S.fill(BL).ell(23, 13.5, 14, 3);
    for (let i = 12; i < 38; i += 5) S.fill(BD).ell(i, 18 + (i % 2), 1.2, 0.6);
    // fluffy chest ruff + big head
    S.fill(B).ell(42, 22, 7, 9);
    S.fill(B).ell(47, 13, 10, 9.4);
    S.fill(BL).ell(46, 7, 6, 2);
    // big droopy ears
    S.fill(BD).poly([38.5, 9, 43, 7, 44.5, 20, 40, 22, 37.5, 16]);
    // broad muzzle + jowls + nose
    S.fill(MZ).rrect(50, 12, 9.6, 9, 3.6); S.fill(MZ).ell(55, 21, 3.2, 1.8);
    S.px.push([57, 12, 3, 2, '#0e0806'], [49, 10, 2, 2, '#1a0e08'], [49, 10, 1, 1, '#ffffff']);
  });
}

// ---------- cockroach ----------
function roach(x, y, f, flip) {
  const fr = (f >> 2) % 2;
  const sp = vsprite('roachB' + fr, 18, 11, S => {
    S.stroke('#2a1206', 0.9);
    // six spiky legs
    const lg = fr ? [[5, 7, 2, 10.5], [8, 7, 8, 10.6], [11, 7, 13.5, 10.5]] : [[5, 7, 3.5, 10.5], [8, 7, 7, 10.6], [11, 7, 12, 10.5]];
    lg.forEach(([a, b, c, d]) => S.line([a, b, c, d]));
    S.fill('#6a2e10').ell(8.5, 5.6, 6.2, 3.1);
    S.fill('#8a4418').ell(8, 4.6, 5, 1.6);
    S.fill('#3a1806').rect(8.4, 2.6, 0.8, 5.6);
    S.fill('#3a1a08').ell(15, 6, 2, 1.8);
    S.px.push([16, 4, 1, 1, '#3a1a08'], [17, 3, 1, 1, '#3a1a08'], [16, 2, 1, 1, '#3a1a08'], [15, 1, 1, 1, '#3a1a08'], [14, 0, 1, 1, '#3a1a08'], [6, 4, 2, 1, '#c8803a']);
  });
  blit(sp, x - 3, y - 3, flip);
}
// ---------- bacon (wavy strip, meat + fat stripes) ----------
function drawBacon(x, y, t) {
  const fr = (t >> 3) % 2;
  const s = vsprite('bacon' + fr, 18, 11, S => {
    const wave = (u, off) => 5.5 + Math.sin(u * 0.55 + fr * 1.4) * 1.1 + off;
    const band = (off0, off1, col) => { const pts = []; for (let u = 0; u <= 17; u += 0.5) pts.push(u, wave(u, off0)); for (let u = 17; u >= 0; u -= 0.5) pts.push(u, wave(u, off1)); S.fill(col).poly(pts); };
    band(-4.2, 4.2, '#7a1a1e');      // crispy edge
    band(-3.4, 3.4, '#b8303a');      // meat
    band(-2.0, -0.6, '#f8e0d0');     // fat
    band(1.0, 2.2, '#f4d0c0');       // fat
    band(-3.4, -2.6, '#d84a52');     // shine
  });
  blit(s, x - 2, y - 2, false);
}
// ---------- dirt pile (a real heap of loose dirt) ----------
function moundSprite(w, h, seed) {
  return vsprite('mound' + w + '_' + h + '_' + seed, w + 12, h + 6, S => {
    const W2 = w + 12, base = h + 5, peak = 1.5;
    const pts = [0, base];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24, xx = u * W2;
      const prof = Math.pow(Math.sin(u * Math.PI), 0.75);
      const bump = (hash(seed + i * 17) - 0.5) * 2.2;
      pts.push(xx, base - prof * (base - peak) + bump * (prof > 0.2 ? 1 : 0.3));
    }
    pts.push(W2, base);
    S.fill('#7a4e26').poly(pts);
    // light on the left slope, shadow on the right
    const lp = [0, base]; for (let i = 0; i <= 12; i++) { const u = i / 24; lp.push(u * W2, base - Math.pow(Math.sin(u * Math.PI), 0.75) * (base - peak) + 1.5); } lp.push(W2 / 2, base);
    S.fill('#9a6634').poly(lp);
    const rp = [W2, base]; for (let i = 24; i >= 15; i--) { const u = i / 24; rp.push(u * W2, base - Math.pow(Math.sin(u * Math.PI), 0.75) * (base - peak) + 2.5); } rp.push(W2 * 0.62, base);
    S.fill('#5e3a1a').poly(rp);
    // clods, pebbles, crumbs
    for (let i = 0; i < 16 + w / 2; i++) {
      const u = 0.12 + hash(seed + i * 7) * 0.76, prof = Math.pow(Math.sin(u * Math.PI), 0.75), yy = base - hash(seed + i * 13) * prof * (base - peak - 2);
      const col = i % 5 === 0 ? '#9c968a' : i % 3 === 0 ? '#4a2c12' : '#b07a44';
      S.px.push([Math.round(u * W2), Math.round(yy), i % 4 === 0 ? 2 : 1, 1, col]);
    }
    S.px.push([2, base - 1, 2, 1, '#7a4e26'], [W2 - 4, base - 1, 2, 1, '#5e3a1a']);
  });
}
function drawMound(m, cx, lvWater) {
  const mx = m.x * T - cx; if (mx < -48 || mx > W + 16) return;
  const top = m.top * T, bot = (m.base || (lvWater ? 5 : 13)) * T, h = bot - top;
  const s = moundSprite(32, h, m.x);
  blit(s, mx - 6, top - 2, false);
}

// ---------- people (redrawn: shorts, vests, stripes, satchels) ----------
function human(x, y, s, f, flip, o) {
  o = o || {};
  sb(x, y, 14, flip, 1);
  const walk = Math.floor(f / 8) % 2, sk = s.skin, skD = shade(sk);
  // legs
  const lx = walk ? [3, 8] : [4, 7];
  if (s.shorts) {
    p(lx[0], 19, 2, 3, sk); p(lx[1], 19, 2, 3, skD);
    p(lx[0], 21, 2, 1, s.socks || '#fff'); p(lx[1], 21, 2, 1, s.socks || '#fff');
    p(3, 15, 8, 4, s.pants); p(walk ? 3 : 4, 18, 3, 1, s.pants); p(walk ? 8 : 7, 18, 3, 1, shade(s.pants));
  } else {
    p(lx[0], 16, 2, 6, s.pants); p(lx[1], 16, 2, 6, shade(s.pants)); p(3, 15, 8, 2, s.pants);
    if (s.stripe) { p(lx[0], 16, 1, 6, s.stripe); p(lx[1] + 1, 16, 1, 6, s.stripe); }
  }
  p(lx[0] - 1, 22, 4, 2, s.shoes); p(lx[1] - 1, 22, 4, 2, s.shoes); p(lx[0] - 1, 23, 4, 1, '#111');
  // torso
  p(3, 8, 8, 8, s.shirt); p(3, 8, 8, 1, shade(s.shirt));
  if (s.stripes) { p(3, 10, 8, 1, s.stripes[0]); p(3, 11, 8, 1, '#ffffff'); p(3, 12, 8, 1, s.stripes[1]); }
  if (s.vest) { p(3, 8, 3, 7, s.vest); p(8, 8, 3, 7, s.vest); p(3, 12, 3, 1, '#e8f0a0'); p(8, 12, 3, 1, '#e8f0a0'); }
  if (s.collar) { p(5, 8, 4, 1, s.collar); p(6, 9, 2, 1, s.collar); }
  if (s.trim) p(3, 8, 8, 1, s.trim);
  p(3, 15, 8, 1, s.belt || '#2a2a2a'); p(6, 15, 2, 1, '#c0a040');
  if (s.bag) { for (let i = 0; i < 7; i++) p(4 + i, 8 + i, 1, 1, shade(s.bag)); p(1, 13, 5, 5, s.bag); p(1, 13, 5, 1, shade(s.bag)); p(2, 15, 3, 1, '#fff'); }
  // back arm
  p(2, 9, 2, 5, s.sleeve || s.shirt); p(2, 14, 2, 2, skD);
  // head
  p(4, 1, 6, 7, sk); p(10, 3, 1, 2, sk); p(4, 6, 6, 1, skD);
  p(8, 3, 1, 1, '#111'); p(9, 6, 1, 1, '#8a3a3a'); p(4, 4, 1, 2, skD);
  const hc = s.hair;
  switch (s.hairStyle) {
    case 'short': p(4, 0, 6, 2, hc); p(4, 2, 2, 2, hc); break;
    case 'long': p(3, 0, 7, 2, hc); p(3, 2, 3, 8, hc); break;
    case 'pony': p(4, 0, 6, 2, hc); p(4, 2, 2, 2, hc); p(1, 2, 3, 2, hc); p(1, 4, 2, 4, hc); break;
    case 'bun': p(4, 0, 6, 2, hc); p(4, 2, 2, 2, hc); p(2, -1, 3, 3, hc); break;
    case 'curly': p(3, -1, 8, 3, hc); p(3, 2, 2, 4, hc); break;
    case 'braids': p(4, 0, 6, 2, hc); p(3, 2, 2, 9, hc); p(3, 11, 2, 1, '#e04040'); break;
  }
  if (s.beard) p(6, 5, 4, 3, hc);
  const hat = s.hat;
  if (hat) {
    if (hat.type === 'cap') { p(4, -1, 6, 3, hat.c); p(9, 1, 4, 1, hat.c2 || shade(hat.c)); p(5, 0, 2, 1, lighten(hat.c)); }
    else if (hat.type === 'pith') { p(3, -2, 8, 3, hat.c); p(2, 1, 10, 1, hat.c); p(3, 0, 8, 1, hat.c2 || '#1f3f9f'); }
    else if (hat.type === 'campaign') { p(1, 0, 12, 1, hat.c); p(4, -3, 6, 3, hat.c); p(6, -3, 2, 1, shade(hat.c)); }
    else if (hat.type === 'cowboy') { p(0, 0, 14, 1, hat.c); p(0, -1, 1, 1, hat.c); p(13, -1, 1, 1, hat.c); p(4, -3, 6, 3, hat.c); p(4, -1, 6, 1, '#2a1a0a'); }
    else if (hat.type === 'beanie') { p(4, -2, 6, 3, hat.c); p(6, -3, 2, 1, hat.c2 || '#fff'); }
    else if (hat.type === 'helmet') { p(3, -2, 8, 3, hat.c); p(3, 1, 8, 1, '#2a2a2a'); }
  }
  // front arm / item
  const sl = s.sleeve || s.shirt;
  if (o.throwing) { p(9, 3, 2, 6, sl); p(9, 1, 2, 2, sk); }
  else if (o.reach) { p(9, 8, 6, 2, sl); p(15, 8, 2, 2, sk); }
  else { p(9, 9, 2, 5, sl); p(9, 14, 2, 2, sk); }
  if (o.item) o.item();
}

// ---------- SMB3 giant blocks + cloud platforms (you can jump up through them) ----------
function drawBigBlock(d, cx) {
  const x = d.x * T - cx, top = d.row * T, w = d.w * T, h = (d.base - d.row) * T;
  if (x > W + 8 || x + w < -8) return;
  if (d.type === 'cloudplat') { for (let i = 0; i < d.w; i++) { R(x + i * 16, top + 2, 16, 10, '#ffffff'); R(x + i * 16 + 3, top - 1, 10, 4, '#ffffff'); } R(x, top + 10, w, 2, '#c8dcf0'); R(x + 4, top + 4, 2, 2, '#202020'); R(x + w - 6, top + 4, 2, 2, '#202020'); return; }
  const c = d.c, lt = lighten(c), dk = shade(c);
  R(x + 6, top + 6, w, h - 6, 'rgba(0,0,0,0.28)');
  R(x, top, w, h, c); R(x, top, w, 3, lt); R(x, top, 2, h, lt); R(x + w - 2, top, 2, h, dk);
  for (const [sx, sy] of [[4, 5], [w - 7, 5], [4, h - 6], [w - 7, h - 6]]) if (sy < h - 2) { R(x + sx, top + sy, 3, 3, lt); R(x + sx + 1, top + sy + 1, 1, 1, dk); }
}
