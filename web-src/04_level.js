// ================= LEVELS =================
const WORLD_THEME = { 1: 'city', 2: 'woods', 3: 'fields', 4: 'farm', 5: 'river', 6: 'town', 7: 'final' };
const WORLD_MUSIC = { 1: 'city', 2: 'woods', 3: 'fields', 4: 'farm', 5: 'river', 6: 'town', 7: 'town' };
const WORLD_POOLS = {
  1: ['rat', 'roach', 'turtle', 'bike'], 2: ['snake', 'owl', 'coyote', 'badger', 'bear'], 3: ['rabbit', 'pheasant', 'deer', 'dnr', 'hunter'],
  4: ['chicken', 'goat', 'cow', 'horse', 'cowboy'], 5: ['otter', 'eagle', 'acontrol'],
  6: ['raccoon', 'mole', 'woodchuck', 'neighbor', 'pizza', 'ups', 'fedex', 'amazon', 'usps'], 7: ['neighbor', 'pizza', 'ups', 'fedex', 'amazon', 'usps', 'raccoon', 'mole']
};
const WATER_POOL = ['fish', 'jumpfish', 'line', 'frankie', 'erin'];
const CAT_ORDER = ['ragdoll', 'persian', 'british', 'siamese', 'mainecoon', 'abyssinian', 'bengal', 'sphynx'];
const BOSS_BY_WORLD = { 1: 'peaches', 2: 'smokey', 3: 'koa', 4: 'rigsbygemma', 5: 'hector', 6: 'morty', 7: 'sue' };
const LEVEL_SUBTITLES = {
  1: ['ESCAPE THE DOG POUND', 'DOWNTOWN', 'SUBWAY ALLEYS', 'PIZZA ROW', 'ROOFTOP RUN', 'PEACHES\' TURF'],
  2: ['THE TRAILHEAD', 'PINE HOLLOW', 'BADGER RIDGE', 'BEAR CREEK', 'OWL\'S NEST', 'SMOKEY\'S CAMP'],
  3: ['PRAIRIE EDGE', 'PHEASANT RUN', 'DEER CROSSING', 'HUNTING SEASON', 'GOLDEN WHEAT', 'KOA\'S NAP SPOT'],
  4: ['FRONT PASTURE', 'CHICKEN COOP', 'GOAT HILL', 'HORSE STABLES', 'THE RODEO', 'RIGSBY & GEMMA'],
  5: ['THE RIVERBANK', 'LILY PONDS', 'OTTER SLIDE', 'DEEP WATER', 'FISHING HOLE', 'HECTOR\'S CANTINA'],
  6: ['MAIN STREET', 'DELIVERY ROUTE', 'TRASH DAY', 'MAILBOX LANE', 'PIZZA NIGHT', 'MORTY\'S PORCH'],
  7: ['HOME STRETCH']
};
function isWaterLevel(w, l) { return (w === 5 && [1, 2, 4, 5].includes(l)) || (w === 6 && l === 1); }
function levelIndex(w, l) { return w >= 7 ? 36 : (w - 1) * 6 + (l - 1); }
function levelLabel(w, l) { return w >= 7 ? 'HOME' : w + '-' + l; }

function mkLevel(w, theme) {
  return { w, h: 15, t: new Uint8Array(w * 15), theme, water: new Int8Array(w).fill(-1), surf: 90, spawns: [], content: {}, mounds: [], hydrants: [], pipes: [], deco: [], exits: [] };
}
const tget = (lv, x, y) => (x < 0 || x >= lv.w || y < 0 || y >= 15) ? 0 : lv.t[y * lv.w + x];
const tset = (lv, x, y, v) => { if (x >= 0 && x < lv.w && y >= 0 && y < 15) lv.t[y * lv.w + x] = v; };
function groundCol(lv, x, top) { for (let y = 0; y < 15; y++) tset(lv, x, y, y >= top ? TL.GROUND : (tget(lv, x, y) === TL.GROUND ? 0 : tget(lv, x, y))); }

function pickEnemy(rng, w, l, idx, water) {
  if (water) { const n = WATER_POOL.length; const cnt = Math.min(n, 2 + Math.floor(idx / 10)); const k = WATER_POOL[rng.int(cnt)]; return (k === 'line' || k === 'jumpfish') && rng.chance(0.5) ? 'fish' : k; }
  const catTier = Math.min(8, 2 + Math.floor(idx / 5));
  const pool = WORLD_POOLS[w]; const n = pool.length;
  const cnt = w >= 7 ? n : Math.min(n, 2 + Math.floor((l - 1) * (n - 1) / 5));
  if (rng.chance(0.45)) { // bias cats toward newest tier
    const i = rng.chance(0.5) ? catTier - 1 - rng.int(Math.min(2, catTier)) : rng.int(catTier);
    return CAT_ORDER[Math.max(0, i)];
  }
  if (rng.chance(0.4)) return pool[cnt - 1 - rng.int(Math.min(2, cnt))];
  return pool[rng.int(cnt)];
}
function addEnemy(lv, rng, tx, groundRow, water) {
  const k = pickEnemy(rng, lv.world, lv.lvl, lv.idx, water);
  lv.spawns.push({ x: tx * T, row: groundRow, kind: k });
}

function genLevel(w, l) {
  const idx = levelIndex(w, l), diff = idx / 36, rng = RNG(7771 + w * 977 + l * 131);
  const theme = WORLD_THEME[w], water = isWaterLevel(w, l), boss = (l === 6 && w <= 6), final = w >= 7;
  const len = Math.floor(150 + idx * 2.2);
  const LW = len + (boss ? 50 : 26);
  const lv = mkLevel(LW, theme);
  Object.assign(lv, { world: w, lvl: l, idx, diff, music: WORLD_MUSIC[w], isWater: water, final, seed: 7771 + w * 977 + l * 131 });
  lv.hasChucker = (w === 3 && l === 1) || (w >= 3 && !(w === 3 && l === 1) && rng.chance(0.6));
  lv.hasSquirrel = (w === 3 && l === 1) || (w >= 3 && !(w === 3 && l === 1) && rng.chance(0.5));
  lv.time = 400;
  if (water) genWaterBody(lv, rng, len); else genLandBody(lv, rng, len, w === 1 && l === 1);
  // ---- ending ----
  if (boss) {
    const A = len + 3; lv.boss = { arenaX: A, wallX: A + 16, kind: BOSS_BY_WORLD[w], spawned: false, beaten: false };
    for (let x = len - 2; x < LW; x++) groundCol(lv, x, 13);
    for (let y = 3; y < 13; y++) tset(lv, A + 16, y, TL.SOLID);
    for (let x = A + 3; x < A + 6; x++) tset(lv, x, 9, TL.PLAT);
    for (let x = A + 10; x < A + 13; x++) tset(lv, x, 9, TL.PLAT);
    lv.houseX = A + 22;
  } else if (final) {
    for (let x = len - 2; x < LW; x++) groundCol(lv, x, 13);
    lv.tavernX = len + 4;
  } else {
    const top = water ? 5 : 13;
    const sx = len - 4, h = water ? 0 : Math.min(6, 3 + Math.floor(diff * 4));
    for (let x = len - 6; x < LW; x++) { groundCol(lv, x, top); lv.water[x] = -1; }
    for (let i = 0; i < h; i++) for (let y = 12 - i; y <= 12; y++) tset(lv, sx + i, y, TL.SOLID);
    lv.houseX = sx + h + 5;
  }
  if (lv.houseX) {
    lv.house = { wall: rng.pick(['#e8d8a8', '#a8c8e8', '#f0b8a8', '#c8e0b0', '#f8f8f8', '#d8b8e0', '#f0d070', '#b0d8d0']), roof: rng.pick(['#5a3a3a', '#3a4a5a', '#4a5a3a', '#6a2a2a', '#2a2a3a']), door: rng.pick(['#c03030', '#3050a0', '#2a7a3a', '#7a4a2a', '#e0a020']), mail: rng.pick(['#3060c0', '#202020', '#c03030']) };
    lv.house.wallD = lighten(lv.house.wall) === lv.house.wall ? '#ccc' : shade(lv.house.wall);
    lv.doorX = (lv.houseX * T) + 48;
  }
  if (lv.tavernX) lv.doorX = lv.tavernX * T + 56;
  ensureCats(lv, rng, len);
  placeHydrants(lv, rng, len, water);
  assignContents(lv, rng);
  assignMounds(lv, rng, len);
  lv.spawns.sort((a, b) => a.x - b.x);
  return lv;
}
function shade(hex) { const n = parseInt(hex.slice(1), 16); const r = Math.max(0, (n >> 16) - 30), gg = Math.max(0, ((n >> 8) & 255) - 30), b = Math.max(0, (n & 255) - 30); return '#' + ((1 << 24) + (r << 16) + (gg << 8) + b).toString(16).slice(1); }

function genLandBody(lv, rng, len, pound) {
  const diff = lv.diff, idx = lv.idx, th = lv.theme;
  for (let x = 0; x < lv.w; x++) groundCol(lv, x, 13);
  if (pound) lv.deco.push({ type: 'pound', x: 0 });
  let x = pound ? 22 : 14, gr = 13;
  const maxGap = idx < 2 ? 2 : idx < 10 ? 3 : 4;
  const fill = (x0, x1, row) => { for (let i = x0; i < x1; i++) groundCol(lv, i, row); };
  const hole = (x0, n) => { for (let i = x0; i < x0 + n; i++) for (let y = 0; y < 15; y++) if (tget(lv, i, y) === TL.GROUND) tset(lv, i, y, 0); };
  const enemy = (tx, row) => addEnemy(lv, rng, tx, row);
  const bones = (x0, n, row) => { for (let i = 0; i < n; i++) if (row >= 3) lv.spawns.push({ x: (x0 + i) * T + 4, row, kind: 'bonepick' }); };
  // each level gets its own personality so no two play alike
  const base = { flat: 2.4, blocks: 2.6, gap: idx < 1 ? 0.8 : 1.3 + diff, stairs: 0.8, mound: 1.4, platforms: 0.5 + diff, bricks: 0.9, bones: 0.6,
    hillUp: 1.2, hillDown: 1.2, plateau: 1.0, pillars: 0.9, steps: 0.3 + diff, canopy: 0.7, blockstair: 0.6, prop: 1.1, valley: 0.7, zigzag: 0.4 + diff * 0.6 };
  Object.assign(base, { bigblocks: 0.9, notes: 0.5, clouds: 0.4 + diff * 0.5, wood: 0.6 });
  // SMB3-style: every level has a "theme" that shapes its whole layout
  const ARCH = {
    plains: { flat: 1.6, blocks: 1.6, bones: 1.5 }, bigblocks: { bigblocks: 6, blocks: 1.2 }, sky: { clouds: 5, platforms: 2.5, zigzag: 2, gap: 1.4 },
    hills: { hillUp: 3, hillDown: 3, plateau: 2.5, valley: 2 }, burrows: { mound: 4, pillars: 2.5 }, bricks: { bricks: 3, blocks: 2.2, blockstair: 2.5 },
    notes: { notes: 5, wood: 2.5 }, woodland: { wood: 5, stairs: 2, prop: 2 }, mixed: {}
  };
  const arch = idx === 0 ? 'plains' : rng.pick(Object.keys(ARCH)); lv.arch = arch;
  const W8 = {}; for (const k in base) W8[k] = base[k] * (0.25 + rng() * 1.75) * (ARCH[arch][k] || 1);
  let last = '';
  while (x < len - 24) {
    let seg = rng.wpick(W8);
    if (seg === last && rng.chance(0.7)) seg = rng.wpick(W8);
    if ((seg === 'hillUp' && gr <= 10) || (seg === 'hillDown' && gr >= 13) || (seg === 'valley' && gr >= 12)) seg = 'flat';
    last = seg;
    const up = gr - 4; // block row above current ground
    if (seg === 'flat') {
      const n = rng.range(5, 10); fill(x, x + n, gr);
      const ne = 1 + (rng.chance(0.25 + diff * 0.6) ? 1 : 0) + (rng.chance(diff * 0.35) ? 1 : 0);
      for (let i = 0; i < ne; i++) enemy(x + 2 + rng.int(n - 3), gr);
      if (rng.chance(0.3)) bones(x + 2, n - 4, gr - 3 - rng.int(2));
      x += n;
    } else if (seg === 'hillUp' || seg === 'hillDown') {
      const d = seg === 'hillUp' ? -rng.range(1, Math.min(2, gr - 10)) : rng.range(1, 13 - gr);
      gr = clamp(gr + d, 10, 13); const n = rng.range(5, 9); fill(x, x + n, gr);
      if (rng.chance(0.6)) enemy(x + 2 + rng.int(n - 3), gr);
      x += n;
    } else if (seg === 'plateau') {
      const h = rng.range(1, 3), n = rng.range(4, 8); fill(x, x + 2, gr); fill(x + 2, x + 2 + n, Math.max(8, gr - h)); fill(x + 2 + n, x + 4 + n, gr);
      if (rng.chance(0.5)) enemy(x + 3 + rng.int(n - 1), Math.max(8, gr - h));
      if (rng.chance(0.5)) { const r = Math.max(3, gr - h - 4); tset(lv, x + 2 + (n >> 1), r, TL.PAW); }
      x += n + 4;
    } else if (seg === 'valley') {
      const n = rng.range(6, 10), vr = Math.min(13, gr + rng.range(1, 2)); fill(x, x + n, vr);
      enemy(x + 2 + rng.int(n - 3), vr); if (rng.chance(0.5)) enemy(x + 2 + rng.int(n - 3), vr);
      if (rng.chance(0.5)) bones(x + 1, n - 2, gr - 1);
      x += n;
    } else if (seg === 'blocks') {
      const n = rng.range(6, 9), k = rng.range(1, 5), bx = x + 1 + rng.int(Math.max(1, n - k - 1)); fill(x, x + n, gr);
      let paws = 0;
      for (let i = 0; i < k; i++) { const pw = rng.chance(0.5) || (i === k - 1 && paws === 0); tset(lv, bx + i, up, pw ? TL.PAW : TL.BRICK); if (pw) paws++; }
      if (k >= 3 && up - 4 >= 3 && rng.chance(0.5)) { const m = bx + Math.floor(k / 2); tset(lv, m, up - 4, TL.PAW); if (rng.chance(0.5)) { tset(lv, m - 1, up - 4, TL.BRICK); tset(lv, m + 1, up - 4, TL.BRICK); } }
      if (rng.chance(0.45 + diff * 0.4)) enemy(x + rng.int(n), gr);
      x += n;
    } else if (seg === 'bricks') {
      const n = rng.range(6, 10), k = rng.range(3, 7), bx = x + 1; fill(x, x + n, gr);
      for (let i = 0; i < k; i++) tset(lv, bx + i, up, rng.chance(0.18) ? TL.PAW : TL.BRICK);
      bones(bx + 1, k - 2, up - 1);
      if (rng.chance(0.5 + diff * 0.3)) enemy(bx + rng.int(k), gr);
      x += n;
    } else if (seg === 'bones') {
      const n = rng.range(6, 8); fill(x, x + n, gr);
      for (let i = 1; i < n - 1; i++) lv.spawns.push({ x: (x + i) * T + 4, row: gr - 2 - Math.round(Math.sin(i / (n - 1) * Math.PI) * 2), kind: 'bonepick' });
      if (rng.chance(0.4 + diff * 0.4)) enemy(x + rng.int(n), gr);
      x += n;
    } else if (seg === 'gap') {
      const gw = rng.range(2, maxGap); fill(x, x + 1, gr); hole(x + 1, gw);
      if (gw >= 3 && rng.chance(0.4)) bones(x + 1, gw, gr - 5);
      fill(x + gw + 1, x + gw + 3, gr); x += gw + 3;
    } else if (seg === 'stairs') {
      const h = rng.range(2, 4); fill(x, x + 2 * h + 4, gr);
      for (let i = 0; i < h; i++) for (let y = gr - 1 - i; y < gr; y++) tset(lv, x + 1 + i, y, TL.SOLID);
      let cx = x + 1 + h;
      if (diff > 0.15 && rng.chance(0.5)) { hole(cx, 2); cx += 2; }
      else { for (let y = gr - h; y < gr; y++) tset(lv, cx, y, TL.SOLID); cx++; }
      for (let i = 0; i < h; i++) for (let y = gr - h + i; y < gr; y++) tset(lv, cx + i, y, TL.SOLID);
      x = cx + h + 2;
    } else if (seg === 'pillars') {
      const np = rng.range(2, 3); let cx = x; fill(x, x + np * 4 + 2, gr);
      for (let i = 0; i < np; i++) { const h = rng.range(2, 4); cx += 2; for (let y = gr - h; y < gr; y++) { tset(lv, cx, y, TL.SOLID); } lv.spawns.push({ x: cx * T + 4, row: gr - h - 1, kind: 'bonepick' }); if (rng.chance(0.5)) enemy(cx + 1, gr); cx += 2; }
      x = cx + 2;
    } else if (seg === 'steps') {
      const gw = rng.range(5, 7); fill(x, x + 1, gr); hole(x + 1, gw);
      for (let i = 2; i < gw; i += 2) tset(lv, x + i, gr - 1 - (i % 4 === 0 ? 1 : 0), TL.SOLID);
      bones(x + 2, gw - 2, gr - 4);
      fill(x + gw + 1, x + gw + 3, gr); x += gw + 3;
    } else if (seg === 'canopy') {
      const n = rng.range(8, 12), r = gr - 4; fill(x, x + n, gr);
      if (r >= 4) { for (let i = 2; i < n - 2; i++) tset(lv, x + i, r, TL.PLAT); bones(x + 3, n - 6, r - 1); if (rng.chance(0.4)) tset(lv, x + (n >> 1), r - 4, TL.PAW); }
      enemy(x + 3 + rng.int(n - 5), gr); if (rng.chance(diff)) enemy(x + 3 + rng.int(n - 5), gr);
      x += n;
    } else if (seg === 'blockstair') {
      const n = rng.range(4, 5); fill(x, x + n * 2 + 3, gr);
      for (let i = 0; i < n; i++) { const r = gr - 2 - i; if (r < 4) break; tset(lv, x + 1 + i * 2, r, i === n - 1 ? TL.PAW : TL.BRICK); }
      if (rng.chance(0.5)) enemy(x + n, gr);
      x += n * 2 + 3;
    } else if (seg === 'zigzag') { // little platforms over a pit at alternating heights
      const gw = rng.range(6, 8); fill(x, x + 1, gr); hole(x + 1, gw);
      for (let i = 1, k = 0; i + 1 < gw; i += 3, k++) { const r = gr - 2 - (k % 2); tset(lv, x + 1 + i, r, TL.PLAT); tset(lv, x + 2 + i, r, TL.PLAT); }
      fill(x + gw + 1, x + gw + 3, gr); x += gw + 3;
    } else if (seg === 'prop') {
      const kinds = { city: ['car', 'dumpster', 'bench'], woods: ['stump', 'logpile', 'rock'], fields: ['haybale', 'rock', 'tractor'], farm: ['haybale', 'tractor', 'trough'], river: ['rock', 'canoe', 'stump'], town: ['car', 'bench', 'mailboxes'], final: ['car', 'bench', 'dumpster'] }[th] || ['rock'];
      const k = rng.pick(kinds), dims = { car: [3, 2], dumpster: [2, 2], bench: [2, 1], stump: [1, 1], logpile: [3, 2], rock: [2, 1], haybale: [2, 2], tractor: [3, 2], trough: [3, 1], canoe: [3, 1], mailboxes: [1, 2] }[k];
      const n = dims[0] + 6; fill(x, x + n, gr);
      const px = x + 3; for (let i = 0; i < dims[0]; i++) for (let j = 0; j < dims[1]; j++) tset(lv, px + i, gr - 1 - j, TL.PROP);
      lv.deco.push({ type: 'prop', kind: k, x: px, row: gr, w: dims[0], h: dims[1], c: rng.pick(['#c03030', '#3060c0', '#30a050', '#e0c030', '#8a8a90', '#f0f0f0']) });
      if (rng.chance(0.5)) lv.spawns.push({ x: (px + (dims[0] >> 1)) * T + 4, row: gr - dims[1] - 1, kind: 'bonepick' });
      if (rng.chance(0.5)) enemy(x + n - 2, gr);
      x += n;
    } else if (seg === 'bigblocks') { // overlapping giant SMB3 blocks
      const n = rng.range(11, 15); fill(x, x + n, gr);
      const cols = ['#f8b0d0', '#88e078', '#88b8f8', '#f0f0f0', '#f8c870'];
      let bx = x + 1;
      for (let k = 0; k < 3 && bx < x + n - 3; k++) {
        const bw = rng.range(3, 5), bh = rng.range(2, 5), top = Math.max(4, gr - bh);
        for (let i = 0; i < bw; i++) if (tget(lv, bx + i, top) === 0) tset(lv, bx + i, top, TL.SEMI);
        lv.deco.push({ type: 'bigblock', x: bx, row: top, w: bw, base: gr, c: rng.pick(cols) });
        bones(bx + 1, bw - 2, top - 1);
        if (rng.chance(0.4)) enemy(bx + 1, top);
        bx += bw - rng.range(0, 1) + rng.range(0, 1);
      }
      if (rng.chance(0.5)) enemy(x + n - 2, gr);
      x += n;
    } else if (seg === 'notes') { // bouncy note blocks fling you up to a bonus
      const n = rng.range(8, 11); fill(x, x + n, gr);
      for (let i = 2; i < n - 2; i++) tset(lv, x + i, gr - 1, TL.NOTE);
      bones(x + 2, n - 4, gr - 7);
      if (gr - 9 >= 3 && rng.chance(0.5)) tset(lv, x + (n >> 1), gr - 9, TL.PAW);
      x += n;
    } else if (seg === 'clouds') { // cloud platforms over a pit
      const gw = rng.range(6, 8); fill(x, x + 1, gr); hole(x + 1, gw);
      for (let i = 1, k = 0; i + 2 <= gw; i += 3, k++) { const r = gr - 2 - (k % 2) * 2; for (let j = 0; j < 3; j++) tset(lv, x + i + j, r, TL.SEMI); lv.deco.push({ type: 'cloudplat', x: x + i, row: r, w: 3, base: r + 1 }); bones(x + i, 3, r - 2); }
      fill(x + gw + 1, x + gw + 3, gr); x += gw + 3;
    } else if (seg === 'wood') { // wood-block pyramid with a treat on top
      const h = rng.range(2, 4), n = h * 2 + 4; fill(x, x + n, gr);
      for (let i = 0; i < h; i++) for (let j = i; j < h * 2 - i; j++) tset(lv, x + 2 + j, gr - 1 - i, TL.WOOD);
      lv.spawns.push({ x: (x + 1 + h) * T + 4, row: gr - h - 1, kind: 'bonepick' });
      if (rng.chance(0.5)) enemy(x + n - 1, gr);
      x += n;
    } else if (seg === 'mound') {
      const nm = rng.chance(0.35) ? 2 : 1; let cx = x + 1; fill(x, x + nm * 5 + 2, gr);
      for (let m = 0; m < nm; m++) {
        const mh = rng.range(1, diff > 0.3 ? 3 : 2);
        for (let y = gr - mh; y < gr; y++) { tset(lv, cx, y, TL.MOUND); tset(lv, cx + 1, y, TL.MOUND); }
        lv.mounds.push({ x: cx, top: gr - mh, base: gr, type: 'none', uses: 0 });
        if (m < nm - 1 && rng.chance(0.6)) enemy(cx + 3, gr);
        cx += 5;
      }
      x = cx + 1;
    } else if (seg === 'platforms') {
      const gw = rng.range(3, 5 + Math.floor(diff * 2)); fill(x, x + 1, gr); hole(x + 1, gw);
      const px = x + 1 + Math.floor((gw - 3) / 2), pr = gr - 3;
      for (let i = 0; i < 3; i++) tset(lv, px + i, pr, TL.PLAT);
      if (rng.chance(0.5)) lv.spawns.push({ x: (px + 1) * T + 4, row: pr - 2, kind: 'bonepick' });
      fill(x + gw + 1, x + gw + 3, gr); x += gw + 3;
    }
  }
  // walk back down to street level before the ending
  fill(x, lv.w, 13);
  if (gr < 13) { for (let i = 0; i < 13 - gr; i++) for (let y = gr + i; y < 13; y++) tset(lv, x + i, y, TL.SOLID); }
}
function genWaterBody(lv, rng, len) {
  const diff = lv.diff;
  for (let x = 0; x < lv.w; x++) groundCol(lv, x, 13);
  let x = 0;
  const island = (x0, n, first) => {
    for (let i = 0; i < n; i++) { groundCol(lv, x0 + i, 5); lv.water[x0 + i] = -1; }
    if (!first && n >= 6) { if (rng.chance(0.7)) addEnemyLand(lv, rng, x0 + 2 + rng.int(n - 4), 5); }
    if (n >= 6 && rng.chance(0.75)) { const bx = x0 + 1 + rng.int(n - 4); tset(lv, bx, 2, TL.PAW); if (rng.chance(0.5)) tset(lv, bx + 1, 2, TL.BRICK); }
    if (n >= 7 && rng.chance(0.4)) { const mx = x0 + 2 + rng.int(n - 5); tset(lv, mx, 4, TL.MOUND); tset(lv, mx + 1, 4, TL.MOUND); lv.mounds.push({ x: mx, top: 4, type: 'none', uses: 0 }); }
  };
  island(0, 12, true); x = 12;
  let pipes = 0;
  while (x < len - 10) {
    const wn = rng.range(14, 22 + Math.floor(diff * 10));
    for (let i = 0; i < wn; i++) lv.water[x + i] = 1;
    // seabed features
    let cx = x + 2;
    while (cx < x + wn - 3) {
      const r = rng();
      if (r < 0.22) { const h = rng.range(1, 3); for (let y = 13 - h; y <= 12; y++) tset(lv, cx, y, TL.SOLID); cx += 3; }
      else if (r < 0.34 && pipes < 2 && cx < len - 30) { tset(lv, cx, 11, TL.PIPEL); tset(lv, cx + 1, 11, TL.PIPE); tset(lv, cx, 12, TL.PIPEL); tset(lv, cx + 1, 12, TL.PIPE); lv.pipes.push({ x: cx, top: 11 }); pipes++; cx += 4; }
      else if (r < 0.55) { const y = rng.range(8, 11); for (let i = 0; i < 4; i++) lv.spawns.push({ x: (cx + i) * T + 4, row: y, kind: 'bonepick' }); cx += 5; }
      else if (r < 0.62 && rng.chance(0.5)) { tset(lv, cx, 9, TL.PAW); cx += 3; }
      else cx += 2;
    }
    const ne = 1 + Math.floor(wn / 12) + Math.floor(diff * 2);
    for (let i = 0; i < ne; i++) addEnemyWater(lv, rng, x + 2 + rng.int(wn - 4));
    if (rng.chance(0.5)) lv.spawns.push({ x: (x + rng.int(wn)) * T, row: 2, kind: lv.world === 5 ? 'eagle' : 'eagle' });
    x += wn;
    const iw = rng.range(6, 11);
    island(x, iw, false);
    // underwater step beside each bank so you can climb out
    tset(lv, x - 1, 6, TL.SOLID); tset(lv, x + iw, 6, TL.SOLID);
    x += iw;
  }
  // remaining up to end region -> island
  for (let i = x; i < lv.w; i++) { groundCol(lv, i, 5); lv.water[i] = -1; }
}
function addEnemyLand(lv, rng, tx, row) {
  const pool = lv.world === 5 ? ['otter', 'acontrol', 'otter'] : ['raccoon', 'neighbor', 'pizza', 'ups'];
  const k = rng.chance(0.35) ? CAT_ORDER[rng.int(Math.min(8, 2 + Math.floor(lv.idx / 5)))] : rng.pick(pool);
  lv.spawns.push({ x: tx * T, row, kind: k });
}
function addEnemyWater(lv, rng, tx) {
  const k = pickEnemy(rng, lv.world, lv.lvl, lv.idx, true);
  const row = k === 'otter' ? 5 : k === 'line' ? 5 : rng.range(7, 11);
  lv.spawns.push({ x: tx * T, row, kind: k });
  if (rng.chance(0.25)) lv.spawns.push({ x: tx * T + 40, row: 5, kind: 'otter' });
}
function flatAt(lv, x, row) {
  // standing space: solid at row, empty above 3
  if (!SOLID[tget(lv, x, row)]) return false;
  for (let y = row - 3; y < row; y++) if (tget(lv, x, y) !== 0) return false;
  return true;
}
function placeHydrants(lv, rng, len, water) {
  const n = rng.range(3, 5); let placed = 0, tries = 0;
  const used = new Set();
  while (placed < n && tries < 400) {
    tries++;
    const x = 14 + rng.int(len - 30);
    let row = water ? 5 : surfaceRow(lv, x); if (water && lv.water[x] >= 0) continue; if (row < 0) continue;
    if (!flatAt(lv, x, row) || tget(lv, x, row) !== TL.GROUND) continue;
    if (!SOLID[tget(lv, x - 1, row)] || !SOLID[tget(lv, x + 1, row)]) continue;
    let near = false; for (const u of used) if (Math.abs(u - x) < 12) near = true; if (near) continue;
    if (lv.mounds.some(m => Math.abs(m.x - x) < 3)) continue;
    used.add(x); placed++;
    lv.hydrants.push({ x: x * T, y: (row - 1) * T, oneup: rng.chance(0.1), used: false });
  }
}
function assignContents(lv, rng) {
  const paws = [];
  for (let y = 0; y < 15; y++) for (let x = 0; x < lv.w; x++) { const t = tget(lv, x, y); if (t === TL.PAW) paws.push(y * lv.w + x); }
  while (paws.length < 4) { // ensure some blocks exist
    const x = 20 + rng.int(lv.w - 60); const row = lv.isWater ? 2 : 9;
    if (lv.isWater && lv.water[x] >= 0) continue;
    if (tget(lv, x, row) === 0) { tset(lv, x, row, TL.PAW); paws.push(row * lv.w + x); }
  }
  // shuffle
  for (let i = paws.length - 1; i > 0; i--) { const j = rng.int(i + 1); [paws[i], paws[j]] = [paws[j], paws[i]]; }
  let i = 0;
  const nb = 2 + (rng.chance(0.5) ? 1 : 0);
  { // bacon blocks spread far apart
    const chosen = []; const rest = [];
    for (const key of paws) { const kx = key % lv.w; if (chosen.length < Math.min(nb, 2) && chosen.every(c => Math.abs(c % lv.w - kx) >= 50)) chosen.push(key); else rest.push(key); }
    chosen.forEach(key => lv.content[key] = 'bacon'); paws.length = 0; paws.push(...rest); i = 0;
  }
  if (lv.hasChucker && i < paws.length) lv.content[paws[i++]] = 'chucker';
  if (lv.hasSquirrel && i < paws.length) lv.content[paws[i++]] = 'squirrel';
  for (; i < paws.length; i++) lv.content[paws[i]] = 'bone';
}
function assignMounds(lv, rng, len) {
  const unders = rng.chance(0.7) ? 1 + (rng.chance(0.3) ? 1 : 0) : 0;
  const cands = lv.mounds.filter(m => m.x < len - 45);
  for (let i = cands.length - 1; i > 0; i--) { const j = rng.int(i + 1); [cands[i], cands[j]] = [cands[j], cands[i]]; }
  let made = 0;
  for (const m of cands) {
    if (made >= unders) break;
    // find return column ahead
    let rx = -1, row = 13;
    for (let x = m.x + 20; x < Math.min(len - 15, m.x + 60); x++) {
      if (lv.isWater && lv.water[x] >= 0) continue;
      row = lv.isWater ? 5 : surfaceRow(lv, x); if (row < 4) continue;
      if (tget(lv, x, row) === TL.GROUND && tget(lv, x, row + 1) && flatAt(lv, x, row) && SOLID[tget(lv, x + 1, row)] && SOLID[tget(lv, x - 1, row)] && !lv.hydrants.some(h => Math.abs(h.x / T - x) < 2)) { rx = x; break; }
    }
    if (rx < 0) continue;
    m.type = 'under'; m.dest = { seed: lv.seed + m.x * 7, returnX: rx, row, kind: 'under' }; made++;
  }
  for (const m of lv.mounds) { if (m.type !== 'none') continue; if (rng.chance(0.05)) { m.type = 'food'; m.food = rng.pick(['burger', 'taco', 'wing', 'pizza']); } else if (rng.chance(0.35)) { m.type = 'bones'; m.uses = 3; } }
  // underwater pipes
  for (const pp of lv.pipes) {
    let rx = -1;
    for (let x = pp.x + 18; x < lv.w - 20; x++) if (lv.water[x] < 0 && flatAt(lv, x, 5) && SOLID[tget(lv, x + 1, 5)] && SOLID[tget(lv, x - 1, 5)]) { rx = x; break; }
    if (rx < 0) { pp.dest = null; continue; }
    pp.dest = { seed: lv.seed + pp.x * 13, returnX: rx, row: 5, kind: 'chamber' };
  }
}

// ---------- sub rooms ----------
const EXIT_WEIGHTS = { stairs: 30, ladder: 22, rope: 16, fence: 12, pallets: 9, trampoline: 7, rocket: 4 };
let lastExitType = '';
const ROOM_TEMPLATES = ['vault', 'cave', 'twofloor', 'pits', 'pillars', 'tunnel', 'treasure', 'notes', 'bigblocks', 'clouds', 'woodshelf'];
let lastRoomTemplate = '';
function genSub(parent, dest) {
  const rng = RNG(dest.seed);
  let tmpl = rng.pick(ROOM_TEMPLATES), gtry = 0; while (tmpl === lastRoomTemplate && gtry++ < 10) tmpl = rng.pick(ROOM_TEMPLATES); lastRoomTemplate = tmpl;
  const RW = { vault: 24, cave: 34, twofloor: 30, pits: 32, pillars: 28, tunnel: 40, treasure: 22, notes: 26, bigblocks: 30, clouds: 28, woodshelf: 26 }[tmpl] + rng.int(5);
  const lv = mkLevel(RW, dest.kind === 'chamber' ? rng.pick(['chamber', 'chamber2']) : rng.pick(['under', 'under2', 'under3', 'under4', 'under5']));
  Object.assign(lv, { world: parent.world, lvl: parent.lvl, idx: parent.idx, diff: parent.diff, sub: true, music: 'under', isWater: false, template: tmpl });
  for (let x = 0; x < RW; x++) { groundCol(lv, x, 13); tset(lv, x, 2, TL.WALL); }
  for (let y = 2; y < 13; y++) { tset(lv, 0, y, TL.WALL); tset(lv, RW - 1, y, TL.WALL); }
  tset(lv, 2, 2, 0); tset(lv, 3, 2, 0);
  const EX0 = RW - 9; // columns EX0.. are reserved for the exit
  const bone = (x, row) => lv.spawns.push({ x: x * T + 4, row, kind: 'bonepick' });
  const paw = (x, row, what) => { tset(lv, x, row, TL.PAW); lv.content[row * RW + x] = what; };
  const parts = { enemies: rng.chance(0.55), oneup: rng.chance(0.45), chucker: parent.world >= 3 && rng.chance(0.4), bacon: rng.chance(0.5) };
  if (!parts.oneup && !parts.chucker && !parts.bacon) parts.bacon = true;
  const goodies = []; if (parts.bacon) goodies.push('bacon'); if (parts.chucker) goodies.push('chucker');
  const hydrantAt = (x, row) => lv.hydrants.push({ x: x * T, y: (row - 1) * T, oneup: parts.oneup, used: false });
  const foes = (x0, x1, row) => { if (!parts.enemies) return; const n = 1 + rng.int(2 + Math.floor(lv.diff * 2)); for (let i = 0; i < n; i++) addEnemy(lv, rng, x0 + rng.int(Math.max(1, x1 - x0)), row); };
  switch (tmpl) {
    case 'vault': {
      for (let i = 0; i < 8; i++) { bone(6 + i, 6); if (rng.chance(0.6)) bone(6 + i, 7); }
      goodies.forEach((gd, i) => paw(7 + i * 3, 9, gd)); tset(lv, 8, 9, TL.BRICK); tset(lv, 9, 9, TL.BRICK);
      hydrantAt(13, 13); foes(9, 14, 13); break;
    }
    case 'cave': { // bumpy floor + stalactites
      let fr = 13;
      for (let x = 5; x < EX0; x++) { if (rng.chance(0.3)) fr = clamp(fr + (rng.chance(0.5) ? -1 : 1), 11, 13); groundCol(lv, x, fr); tset(lv, x, 2, TL.WALL); if (rng.chance(0.25)) { tset(lv, x, 3, TL.SOLID); if (rng.chance(0.4)) tset(lv, x, 4, TL.SOLID); } if (rng.chance(0.35)) bone(x, fr - 2); }
      for (let x = EX0; x < RW; x++) groundCol(lv, x, 13), tset(lv, x, 2, x >= RW - 4 && x <= RW - 2 ? tget(lv, x, 2) : TL.WALL);
      goodies.forEach((gd, i) => paw(9 + i * 8, 7, gd));
      hydrantAt(EX0 - 3, surfaceRow(lv, EX0 - 3)); foes(8, EX0 - 2, 11); break;
    }
    case 'twofloor': { // brick mezzanine with holes, goodies upstairs
      for (let x = 1; x < EX0 - 1; x++) if (!(x % 7 === 5 || x % 7 === 6)) tset(lv, x, 8, TL.BRICK);
      tset(lv, 2, 8, TL.BRICK); tset(lv, 3, 8, TL.BRICK);
      for (let x = 4; x < EX0 - 2; x += 2) bone(x, 6); for (let x = 5; x < EX0 - 2; x += 3) bone(x, 11);
      goodies.forEach((gd, i) => paw(8 + i * 7, 4, gd));
      hydrantAt(EX0 - 3, 13); foes(6, EX0 - 3, 13); break;
    }
    case 'pits': { // floor with little pits, bones arcing over them
      for (let x = 7; x < EX0 - 2; x += 5) { tset(lv, x, 13, 0); tset(lv, x + 1, 13, 0); for (let y = 10; y < 13; y++) tset(lv, x + 3, y, y >= 12 - (x % 3) ? TL.SOLID : 0); bone(x, 10); bone(x + 1, 9); bone(x + 2, 10); }
      goodies.forEach((gd, i) => paw(10 + i * 10, 9, gd));
      hydrantAt(5, 13); foes(9, EX0 - 3, 13); break;
    }
    case 'pillars': { // hop across stone pillars, bones on top
      for (let x = 6, k = 0; x < EX0 - 2; x += 3, k++) { const h = 2 + (k % 3); for (let y = 13 - h; y < 13; y++) tset(lv, x, y, TL.SOLID); bone(x, 12 - h); bone(x, 11 - h); }
      goodies.forEach((gd, i) => paw(8 + i * 9, 5, gd));
      hydrantAt(EX0 - 1, 13); foes(7, EX0 - 2, 13); break;
    }
    case 'tunnel': { // long low tunnel
      for (let x = 6; x < EX0 - 1; x++) for (let y = 3; y <= 7; y++) tset(lv, x, y, TL.WALL);
      for (let x = 7; x < EX0 - 2; x++) if (x % 2) bone(x, 10);
      goodies.forEach((gd, i) => paw(10 + i * 12, 9, gd));
      hydrantAt(18, 13); if (parts.oneup) hydrantAt(28, 13); foes(10, EX0 - 3, 13); if (parts.enemies) foes(14, EX0 - 3, 13); break;
    }
    case 'treasure': { // small room stuffed with bones, a few on brick shelves
      for (let r = 4; r <= 11; r += 1) for (let x = 5; x < EX0; x++) if ((x + r) % 2 === 0 && r !== 8) bone(x, r);
      for (let x = 5; x < EX0; x++) tset(lv, x, 8, x % 4 === 0 ? 0 : TL.BRICK);
      goodies.forEach((gd, i) => paw(6 + i * 4, 4, gd));
      break;
    }
    case 'notes': { // bounce on note blocks to grab bones up high
      for (let x = 5; x < EX0 - 1; x++) if (x % 3 !== 0) tset(lv, x, 12, TL.NOTE);
      for (let x = 5; x < EX0 - 1; x += 2) { bone(x, 5); bone(x + 1, 6); }
      goodies.forEach((gd, i) => paw(8 + i * 6, 4, gd)); foes(6, EX0 - 2, 13); break;
    }
    case 'bigblocks': { // giant colored blocks to hop across
      const cols = ['#f8b0d0', '#88e078', '#88b8f8', '#f0f0f0', '#f8c870'];
      for (let x = 5, k = 0; x < EX0 - 4; k++) { const bw = 3 + (k % 2), bh = 2 + ((k * 7) % 4), top = 13 - bh; for (let i = 0; i < bw; i++) tset(lv, x + i, top, TL.SEMI); lv.deco.push({ type: 'bigblock', x, row: top, w: bw, base: 13, c: cols[k % cols.length] }); for (let i = 0; i < bw; i++) bone(x + i, top - 1); x += bw + 1; }
      goodies.forEach((gd, i) => paw(9 + i * 8, 5, gd)); foes(6, EX0 - 3, 13); break;
    }
    case 'clouds': { // cloud steps up to a bone stash
      for (let x = 5, k = 0; x < EX0 - 3; x += 4, k++) { const r = 11 - (k % 4) * 2; for (let j = 0; j < 3; j++) tset(lv, x + j, r, TL.SEMI); lv.deco.push({ type: 'cloudplat', x, row: r, w: 3, base: r + 1 }); bone(x, r - 1); bone(x + 1, r - 2); bone(x + 2, r - 1); }
      goodies.forEach((gd, i) => paw(7 + i * 9, 4, gd)); hydrantAt(EX0 - 2, 13); break;
    }
    case 'woodshelf': { // wooden shelves stacked with treats
      for (let r = 10; r >= 5; r -= 3) for (let x = 5 + (r % 2) * 2; x < EX0 - 2; x++) if ((x + r) % 6 < 4) { tset(lv, x, r, TL.WOOD); bone(x, r - 1); }
      goodies.forEach((gd, i) => paw(10 + i * 6, 3, gd)); hydrantAt(6, 13); foes(8, EX0 - 3, 13); break;
    }
  }
  // ---- exit (never the same kind twice in a row) ----
  let exitType = rng.wpick(EXIT_WEIGHTS), guard = 0;
  while (exitType === lastExitType && guard++ < 20) exitType = rng.wpick(EXIT_WEIGHTS);
  lv.exitType = exitType;
  const ex = RW - 4;
  for (let x = EX0; x < RW - 1; x++) for (let y = 3; y < 13; y++) tset(lv, x, y, 0);
  lv.exitX0 = ex * T; lv.exitX1 = (ex + (exitType === 'stairs' ? 3 : 2)) * T;
  tset(lv, ex, 2, 0); tset(lv, ex + 1, 2, 0);
  if (exitType === 'stairs') {
    for (let i = 0; i < 6; i++) for (let y = 12 - i; y <= 12; y++) tset(lv, RW - 8 + i, y, TL.SOLID);
    for (let y = 7; y <= 12; y++) tset(lv, ex + 2, y, TL.SOLID);
    tset(lv, ex + 2, 2, 0);
    lv.exits.push({ type: 'stairs', x: (RW - 8) * T, y: 0, w: 5 * T, h: 3 * T });
  } else if (exitType === 'trampoline' || exitType === 'rocket') {
    lv.exits.push({ type: exitType, x: ex * T, y: 13 * T - (exitType === 'rocket' ? 40 : 8), w: 2 * T, h: exitType === 'rocket' ? 40 : 8 });
  } else {
    lv.exits.push({ type: exitType, x: ex * T + 4, y: 0, w: 24, h: 13 * T });
  }
  lv.spawns = lv.spawns.filter(sp => sp.x < EX0 * T || sp.kind === 'bonepick' && sp.x < (RW - 9) * T);
  lv.hydrants = lv.hydrants.filter(h => h.y > 0 && h.x < EX0 * T);
  lv.spawns.sort((a, b) => a.x - b.x);
  lv.returnTo = dest;
  return lv;
}
function genTavern() {
  const lv = mkLevel(16, 'tavern');
  Object.assign(lv, { world: 7, lvl: 1, idx: 36, diff: 1, sub: true, music: 'tavern', isWater: false, tavern: true });
  for (let x = 0; x < 16; x++) { groundCol(lv, x, 13); tset(lv, x, 2, TL.WALL); }
  for (let y = 2; y < 13; y++) { tset(lv, 0, y, TL.WALL); tset(lv, 15, y, TL.WALL); }
  for (let x = 2; x < 6; x++) tset(lv, x, 9, TL.PLAT);
  for (let x = 10; x < 13; x++) tset(lv, x, 9, TL.PLAT);
  lv.boss = { arenaX: 0, wallX: 15, kind: 'sue', spawned: false, beaten: false, inside: true };
  return lv;
}

// every level gets a healthy number of cats
function ensureCats(lv, rng, len) {
  const tier = Math.min(8, 2 + Math.floor(lv.idx / 5));
  const want = 4 + Math.floor(lv.idx / 6);
  let have = lv.spawns.filter(sp => CAT_ORDER.includes(sp.kind)).length, tries = 0;
  while (have < want && tries++ < 300) {
    const x = 16 + rng.int(len - 30);
    if (lv.isWater && lv.water[x] >= 0) continue;
    const row = lv.isWater ? 5 : surfaceRow(lv, x);
    if (row < 0 || !flatAt(lv, x, row) || !SOLID[tget(lv, x - 1, row)] || !SOLID[tget(lv, x + 1, row)]) continue;
    if (lv.spawns.some(sp => Math.abs(sp.x / T - x) < 3)) continue;
    const i = rng.chance(0.5) ? tier - 1 - rng.int(Math.min(2, tier)) : rng.int(tier);
    lv.spawns.push({ x: x * T, row, kind: CAT_ORDER[Math.max(0, i)] }); have++;
  }
}
function surfaceRow(lv, x) { for (let y = 3; y < 15; y++) if (tget(lv, x, y) === TL.GROUND) return y; return -1; }
