// ================= ENTITIES =================
let PS = null; // active play scene
const PH = { walkMax: 1.45, runMax: 2.5, accW: 0.05, accR: 0.075, dec: 0.1, skid: 0.18, gHold: 0.21, gFall: 0.55, jumpV: 5.0, jumpRunBonus: 0.32, maxFall: 5.5 };
function isSolidT(lv, tx, ty) { if (tx < 0 || tx >= lv.w) return true; if (ty < 0 || ty >= 15) return false; return SOLID[lv.t[ty * lv.w + tx]] === 1; }
function moveX(e, dx) {
  e.x += dx; e.hitWall = false;
  if (e.noclip) return;
  const lv = PS.lv, top = Math.floor(e.y / T), bot = Math.floor((e.y + e.h - 0.01) / T);
  if (dx > 0) { const tx = Math.floor((e.x + e.w - 0.01) / T); for (let ty = top; ty <= bot; ty++) if (isSolidT(lv, tx, ty)) { e.x = tx * T - e.w; e.hitWall = true; break; } }
  else if (dx < 0) { const tx = Math.floor(e.x / T); for (let ty = top; ty <= bot; ty++) if (isSolidT(lv, tx, ty)) { e.x = (tx + 1) * T; e.hitWall = true; break; } }
}
function moveY(e, dy) {
  e.y += dy; e.onGround = false; e.bumpTile = null;
  if (e.noclip) return;
  const lv = PS.lv, l = Math.floor((e.x + 1) / T), r = Math.floor((e.x + e.w - 1.01) / T);
  if (dy > 0) {
    const ty = Math.floor((e.y + e.h - 0.01) / T);
    for (let tx = l; tx <= r; tx++) {
      if (tx < 0 || tx >= lv.w) continue;
      const semi = ty >= 0 && ty < 15 && lv.t[ty * lv.w + tx] === TL.SEMI && (e.y + e.h - dy) <= ty * T + 0.5;
      if (isSolidT(lv, tx, ty) || semi) { e.y = ty * T - e.h; e.vy = 0; e.onGround = true; break; }
    }
  } else if (dy < 0) {
    const ty = Math.floor(e.y / T);
    let hit = []; for (let tx = l; tx <= r; tx++) if (isSolidT(lv, tx, ty) && tx >= 0 && tx < lv.w) hit.push(tx);
    if (hit.length) {
      e.y = (ty + 1) * T; e.vy = 0;
      const cx = (e.x + e.w / 2) / T; hit.sort((a, b) => Math.abs(a + 0.5 - cx) - Math.abs(b + 0.5 - cx));
      e.bumpTile = { x: hit[0], y: ty };
    }
  }
}
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function inWaterAt(px, py) { const lv = PS.lv; if (!lv.isWater) return false; const tx = Math.floor(px / T); return tx >= 0 && tx < lv.w && lv.water[tx] >= 0 && py > lv.surf; }

// ---------- particles & popups ----------
class Particle {
  constructor(x, y, vx, vy, c, life, sz, gr) { Object.assign(this, { x, y, vx, vy, c, life, sz: sz || 2, gr: gr == null ? 0.2 : gr }); }
  update() { this.x += this.vx; this.y += this.vy; this.vy += this.gr; this.life--; if (this.life <= 0) this.dead = true; }
  draw(cx) { R(this.x - cx, this.y, this.sz, this.sz, this.c); }
}
class Popup {
  constructor(x, y, t, c) { Object.assign(this, { x, y, t: String(t), c: c || '#fff', life: 50 }); }
  update() { this.y -= 0.6; if (--this.life <= 0) this.dead = true; }
  draw(cx) { text(this.t, Math.round(this.x - cx - textW(this.t) / 2), Math.round(this.y), this.c, 1, '#000'); }
}
function burst(x, y, c, n, sp) { for (let i = 0; i < n; i++) PS.parts.push(new Particle(x, y, (Math.random() - 0.5) * (sp || 3), -Math.random() * (sp || 3), c, 30 + Math.random() * 20, 2)); }

// ---------- player ----------
class Player {
  constructor(pd) {
    this.pd = pd; this.who = pd.who; this.power = pd.power || 0;
    this.w = 12; this.h = 12; this.setSize(true);
    this.x = 40; this.y = 100; this.vx = 0; this.vy = 0; this.dir = 1;
    this.state = 'normal'; this.inv = 0; this.star = 0; this.growT = 0; this.shrinkT = 0; this.growFlash = 0;
    this.anim = 0; this.fireCd = 0; this.throwT = 0; this.stompT = 0; this.breath = 10; this.timer = 0; this.onGround = false; this.jumping = false;
  }
  get big() { return this.power > 0; }
  setSize(init) {
    const w = this.big ? 16 : 12, h = this.big ? 19 : 12;
    if (!init) { this.y += this.h - h; this.x += (this.w - w) / 2; }
    this.w = w; this.h = h;
  }
  collar(t) {
    if (this.star > 0) { if (this.star <= 120) return (t >> 3) % 2 ? '#ff2020' : '#901010'; return ['#ffe020', '#ff2020', '#2080ff', '#ff8020'][(t >> 2) % 4]; }
    if (this.growFlash > 0) return (t >> 2) % 2 ? '#2080ff' : '#ffffff';
    if (this.power === 2) return (t >> 4) % 2 ? '#30a8ff' : '#70d0ff';
    return '#ffffff';
  }
  hurt() {
    if (this.inv > 0 || this.star > 0 || this.state === 'dead' || PS.cleared) return;
    if (this.power > 0) { this.power = 0; this.setSize(); this.shrinkT = 50; PS.freeze = 50; this.inv = 150; SFX.shrinkBarks(); }
    else this.die();
  }
  die() {
    if (this.state === 'dead') return;
    this.state = 'dead'; this.timer = 0; this.vx = 0; this.vy = 0; this.noclip = true; this.star = 0; this.power = 0;
    SFX.death();
  }
  powerUp(kind) {
    if (kind === 'bacon') {
      if (this.power === 0) { this.power = 1; this.setSize(); this.growT = 50; PS.freeze = 50; this.growFlash = 100; SFX.growBarks(); }
      else { PS.addScore(1000, this.x + this.w / 2, this.y); SFX.growBarks(); this.growFlash = 60; }
      PS.addScore(1000, this.x + this.w / 2, this.y - 8);
    } else if (kind === 'chucker') {
      const was = this.power; this.power = 2;
      if (was === 0) { this.setSize(); this.growT = 50; PS.freeze = 50; }
      this.growFlash = 100; SFX.growBarks(); PS.addScore(1000, this.x + this.w / 2, this.y - 8);
      PS.toast('CHUCKER! TAP B TO THROW BALLS');
    } else if (kind === 'squirrel') {
      this.star = 600; Music.play('star', true); SFX.chortle(); PS.addScore(1000, this.x + this.w / 2, this.y - 8);
      PS.toast('SQUIRREL RIDE! INVINCIBLE!');
    }
  }
  update(inp) {
    const lv = PS.lv;
    this.anim++; this.prevBottom = this.y + this.h; if (this.stompT > 0) this.stompT--;
    if (this.inv > 0) this.inv--;
    if (this.growFlash > 0) this.growFlash--;
    if (this.fireCd > 0) this.fireCd--;
    if (this.star > 0) {
      this.star--;
      if (this.star <= 120 && this.star % 20 === 0) SFX.alarm(); // warning: squirrel is about to hop off
      if (this.star === 120) Music.tempo = 1.25;
      if (this.star === 0) { PS.ents.push(new SquirrelLeave(this)); Music.play(PS.lv.music, true); if (PS.hurry) Music.tempo = 1.3; }
    }
    const st = this.state;
    if (st === 'dead') {
      this.timer++;
      if (this.timer === 30) this.vy = -5.5;
      if (this.timer > 30) { this.vy += 0.25; this.y += this.vy; }
      if (this.timer > 200) PS.onDeath();
      return;
    }
    if (st === 'pee') {
      this.timer--; this.vx = 0;
      if (this.anim % 3 === 0) { const hx = this.hyd.x + 8; PS.parts.push(new Particle(this.dir > 0 ? this.x - 1 : this.x + this.w + 1, this.y + this.h - 8, (hx - (this.x + this.w / 2)) * 0.05, -0.8, '#f0e040', 22, 1, 0.12)); }
      if (this.timer <= 0) {
        this.state = 'normal'; this.hyd.used = true;
        PS.addScore(500, this.hyd.x + 8, this.hyd.y - 4);
        if (this.hyd.oneup) PS.oneUp(this.hyd.x + 8, this.hyd.y - 14);
      }
      return;
    }
    if (st === 'dig') {
      this.timer--; this.vx = 0;
      if (this.anim % 4 === 0) PS.parts.push(new Particle(this.x + this.w / 2, this.y + this.h - 2, -this.dir * (1 + Math.random() * 2), -2 - Math.random() * 2, '#7a4a22', 30, 2));
      if (this.timer <= 0) { this.state = 'normal'; PS.digResult(this.mound, this); }
      return;
    }
    if (st === 'eat') {
      this.timer--; this.vx = 0;
      if (this.timer % 30 === 0) SFX.munch();
      if (this.timer <= 0) { this.state = 'normal'; PS.addScore(1000, this.x + this.w / 2, this.y - 10); PS.pops.push(new Popup(this.x + this.w / 2, this.y - 20, 'YUM!', '#ffe060')); }
      return;
    }
    if (st === 'sink') { this.y += 0.6; this.timer--; if (this.timer <= 0) PS.enterSub(this.sinkDest); return; }
    if (st === 'emerge') {
      this.y -= 0.8; if (this.anim % 3 === 0) PS.parts.push(new Particle(this.x + Math.random() * this.w, this.targetY + this.h, (Math.random() - 0.5) * 3, -2, '#7a4a22', 25, 2));
      if (this.y <= this.targetY) { this.y = this.targetY; this.state = 'normal'; this.noclip = false; }
      return;
    }
    if (st === 'rocket') return;
    if (st === 'enter') { // walking into house / tavern door
      const target = lv.doorX - this.w / 2;
      this.dir = 1; this.vx = 0.8; this.x = Math.min(target, this.x + 0.8);
      this.vy = Math.min(this.vy + PH.gFall, PH.maxFall); moveY(this, this.vy);
      if (this.x >= target) { this.timer++; if (this.timer > 20) { this.hidden = true; PS.doorReached(); } }
      return;
    }
    if (st === 'climb') {
      this.vx = 0; this.vy = 0;
      if (inp.held.up) this.y -= 1.2; else if (inp.held.down) this.y += 1.2;
      if (this.y + this.h > 13 * T) { this.y = 13 * T - this.h; this.state = 'normal'; }
      if (inp.pressed.a) { this.state = 'normal'; this.vy = -3; }
      if (inp.held.up || inp.held.down) this.climbF = (this.climbF || 0) + 1;
      PS.checkSubExit();
      return;
    }
    // ---- normal / swim ----
    const wet = inWaterAt(this.x + this.w / 2, this.y + this.h);
    if (wet && !this.wasWet) { this.vy *= 0.25; SFX.splash(); burst(this.x + this.w / 2, lv.surf, '#a0d8ff', 8, 2); this.jumpOut = false; }
    this.wasWet = wet;
    const run = inp.held.b;
    const max = wet ? (run ? 1.7 : 1.2) : (run ? PH.runMax : PH.walkMax);
    let ax = 0; if (inp.held.left) ax -= 1; if (inp.held.right) ax += 1;
    this.skid = false;
    if (ax) {
      if (Math.sign(this.vx) === -ax && this.onGround && Math.abs(this.vx) > 0.6) { this.vx += ax * PH.skid; this.skid = true; }
      else this.vx += ax * (run ? PH.accR : PH.accW) * (this.onGround || wet ? 1 : 0.85);
      if (this.onGround || wet || Math.abs(this.vx) < 0.3) this.dir = ax;
    } else if (this.onGround || wet) {
      if (Math.abs(this.vx) < PH.dec) this.vx = 0; else this.vx -= Math.sign(this.vx) * PH.dec;
    }
    if (Math.abs(this.vx) > max) this.vx = Math.sign(this.vx) * Math.max(max, Math.abs(this.vx) - 0.06);
    if (wet) {
      const floatY = lv.surf - this.h * 0.55;
      const atSurf = this.y <= floatY + 14; // near the surface counts, so hopping out is easy
      if (inp.held.down) this.vy = Math.min(this.vy + 0.12, 1.5);
      else this.vy = Math.max(this.vy - 0.05, -1.1);
      if (inp.pressed.a) {
        if (atSurf) { this.vy = -5.4; this.jumpOut = true; this.jumping = true; SFX.jump(); }
        else { this.vy = -2.2; SFX.bubble(); }
      }
      // swimming into a bank near the surface: climb right out onto it
      if (!this.jumpOut && ax && this.hitWall && this.y < lv.surf + 16) { this.vy = -5.8; this.jumpOut = true; this.jumping = true; SFX.jump(); }
      if (!this.jumpOut && this.y < floatY && this.vy < 0) { this.y = floatY; this.vy = 0; }
      if (this.jumpOut) this.vy += 0.15;
      if (this.y > lv.surf + 2) { this.breath -= 1 / 60; if (this.breath < 3 && this.anim % 30 === 0) SFX.warn(); if (this.anim % 40 === 0) PS.parts.push(new Particle(this.x + this.w, this.y, 0, -0.6, '#cfefff', 60, 2, 0)); }
      else this.breath = Math.min(10, this.breath + 8 / 60);
      if (this.breath <= 0) { this.breath = 0; PS.toast('OUT OF AIR!'); this.die(); return; }
    } else {
      if (this.jumpOut && this.vy >= 0) this.jumpOut = false;
      this.breath = Math.min(10, this.breath + 4 / 60);
      if (inp.pressed.a && this.onGround) {
        this.vy = -(PH.jumpV + Math.abs(this.vx) * PH.jumpRunBonus); this.jumping = true; SFX.jump();
      }
      let gr = (this.vy < 0 && inp.held.a && this.jumping) ? PH.gHold : PH.gFall;
      if (this.tramp && this.vy < 0) gr = 0.18;
      if (this.vy >= 0) this.tramp = false;
      this.vy = Math.min(this.vy + gr, PH.maxFall);
    }
    // fire
    if (this.power === 2 && inp.pressed.b && this.fireCd === 0 && this.throwT <= 0 && PS.ents.filter(e => e instanceof Ball).length < 2) { this.fireCd = 14; this.throwT = 14; this.throwWet = wet; }
    if (this.throwT > 0) {
      this.throwT--;
      if (this.throwT === 7) { // release: ball leaves the chucker's cup
        const sc = 1.4, dw = 18 * sc, dx = this.x + this.w / 2 - dw / 2, dy = this.y + this.h - 14 * sc;
        const cx = this.dir > 0 ? dx + 23 * sc : dx + dw - 26 * sc, cy = dy + 4 * sc;
        PS.ents.push(new Ball(cx, cy, this.dir, this.throwWet)); SFX.fire();
      }
    }
    moveX(this, this.vx);
    // keep inside camera on main levels
    if (!lv.sub && this.x < PS.camX) { this.x = PS.camX; if (this.vx < 0) this.vx = 0; }
    if (this.x + this.w > lv.w * T) this.x = lv.w * T - this.w;
    const wasGround = this.onGround;
    moveY(this, this.vy);
    if (this.onGround) this.jumping = false;
    if (this.bumpTile) { PS.bumpBlock(this.bumpTile.x, this.bumpTile.y, this); this.jumping = false; }
    if (this.y > H + 20) { this.die(); return; }
    // interactions: down
    if (inp.pressed.down && this.onGround) {
      const hy = lv.hydrants.find(h => !h.used && Math.abs(h.x + 8 - (this.x + this.w / 2)) < 14 && Math.abs(h.y + 16 - (this.y + this.h)) < 4);
      if (hy) { this.state = 'pee'; this.timer = 60; this.hyd = hy; this.dir = (hy.x + 8 < this.x + this.w / 2) ? 1 : -1; this.vx = 0; SFX.pee(); return; }
      const cx = this.x + this.w / 2, fy = this.y + this.h;
      const m = lv.mounds.find(m => cx >= m.x * T + 2 && cx <= m.x * T + 30 && Math.abs(fy - m.top * T) < 2);
      if (m) { this.state = 'dig'; this.timer = 36; this.mound = m; SFX.dig(); return; }
      const pp = lv.pipes.find(pp => cx >= pp.x * T + 4 && cx <= pp.x * T + 28 && Math.abs(fy - pp.top * T) < 2);
      if (pp && pp.dest) { this.state = 'sink'; this.timer = 30; this.sinkDest = pp.dest; this.noclip = true; this.vx = 0; SFX.warp(); return; }
    }
    // climbables
    if (lv.sub && (inp.held.up)) {
      const ex = lv.exits.find(e => ['ladder', 'rope', 'fence', 'pallets'].includes(e.type) && overlap(this, e));
      if (ex) { this.state = 'climb'; this.x = ex.x + ex.w / 2 - this.w / 2; this.vx = 0; }
    }
    if (lv.sub) PS.checkSubExit();
  }
  draw(cx, t) {
    if (this.hidden || this.state === 'rocket') return;
    if (this.inv > 0 && (this.inv >> 2) % 2 && this.state !== 'dead') return;
    let big = this.big;
    if (this.growT > 0) { big = (this.growT >> 3) % 2 === 0; this.growT--; }
    if (this.shrinkT > 0) { big = (this.shrinkT >> 3) % 2 === 1; this.shrinkT--; }
    const sc = big ? 1.4 : 1;
    const dw = 18 * sc, dx = this.x + this.w / 2 - dw / 2 - cx, dy = this.y + this.h - 14 * sc;
    let pose = 'stand', frame = 0;
    const wet = PS.lv.isWater && inWaterAt(this.x + this.w / 2, this.y + this.h);
    if (this.state === 'dead') pose = 'dead';
    else if (this.state === 'pee') pose = 'pee';
    else if (this.state === 'dig' || this.state === 'sink') { pose = 'dig'; frame = this.anim >> 2; }
    else if (this.state === 'climb') { pose = 'climb'; frame = this.climbF >> 3; }
    else if (wet) { pose = 'swim'; frame = this.anim >> 3; }
    else if (!this.onGround) pose = 'jump';
    else if (this.skid) pose = 'skid';
    else if (Math.abs(this.vx) > 0.1) { pose = 'run'; frame = Math.floor(this.anim * (0.12 + Math.abs(this.vx) * 0.08)); }
    let flip = this.dir < 0;
    const chuckPhase = this.throwT > 7 ? 1 : this.throwT > 0 ? 2 : 0;
    if (this.state === 'eat') { pose = 'sit'; }
    drawDog(Math.round(dx), Math.round(dy), { who: this.who, sc, flip, pose, frame, collar: this.collar(t), chucker: this.power === 2 && big && this.state !== 'eat', chuckPhase, squirrel: this.star > 0, t, dead: this.state === 'dead', tongue: pose === 'run' && Math.abs(this.vx) > 2 ? 2 : 0, food: this.state === 'eat' ? this.food : null, bites: this.state === 'eat' ? Math.floor((180 - this.timer) / 30) : 0, mouthOpen: this.state === 'eat' && (this.timer >> 3) % 2 === 0 });
    if (this.state === 'pee') { /* stream drawn via particles */ }
  }
}
class SquirrelLeave {
  constructor(pl) { this.x = pl.x; this.y = pl.y - 6; this.vx = -1.5; this.vy = -3; this.t = 0; this.st = 0; this.gy = pl.y + pl.h; this.w = 14; this.h = 10; this.noHit = true; }
  update() {
    this.t++;
    if (this.st === 0) { this.x += this.vx; this.vy += 0.25; this.y += this.vy; if (this.y + this.h >= this.gy) { this.y = this.gy - this.h; this.st = 1; this.t = 0; } }
    else if (this.st === 1) { if (this.t === 6) SFX.chortle(); if (this.t > 30) { this.st = 2; } }
    else { this.x -= 3.2; if (this.x < PS.camX - 40) this.dead = true; }
  }
  draw(cx, t) {
    const look = this.st === 1; sb(Math.round(this.x - cx), Math.round(this.y), 14, !look, 1);
    const c = '#8a6440', d = '#5e4028';
    p(0, -6 + Math.sin(t * 0.3) * 2, 4, 8, c); p(1, -8, 3, 3, d); p(3, 2, 7, 6, c); p(4, 5, 4, 3, '#e8d4b0');
    p(8, -1, 5, 5, c); p(9, -3, 1, 2, d); p(11, 0, 1, 1, '#111'); p(13, 1, 1, 1, '#222');
    p(4, 8, 2, 2, d); p(8, 8, 2, 2, d);
    if (look && (this.t >> 2) % 2) text('HEH', Math.round(this.x - cx) - 2, Math.round(this.y) - 16, '#fff', 1, '#000');
  }
}

// ---------- tennis ball ----------
class Ball {
  constructor(x, y, dir, wet) { this.x = x; this.y = y; this.w = 6; this.h = 6; this.vx = dir * (wet ? 2.4 : 3.6); this.vy = wet ? 0 : 2; this.wet = wet; this.life = 120; this.isBall = true; }
  update() {
    this.life--; if (this.life <= 0) { this.dead = true; return; }
    if (!this.wet) this.vy = Math.min(this.vy + 0.35, 4);
    moveX(this, this.vx); if (this.hitWall) { this.pop(); return; }
    moveY(this, this.vy); if (this.onGround) this.vy = -3.2;
    if (this.x < PS.camX - 10 || this.x > PS.camX + W + 10 || this.y > H) this.dead = true;
  }
  pop() { this.dead = true; burst(this.x + 3, this.y + 3, '#3aa0ff', 5, 2); SFX.bump(); }
  draw(cx, t) { drawTennis(Math.round(this.x - cx), Math.round(this.y), t); }
}

// ---------- items ----------
class Item {
  constructor(kind, x, y, fromBlock, dir) {
    this.side = dir || 1;
    this.kind = kind; this.x = x; this.y = y; this.w = kind === 'bonepick' ? 8 : 14; this.h = kind === 'bonepick' ? 6 : 12;
    this.vx = 0; this.vy = 0; this.emerge = fromBlock ? 16 : 0; this.t = 0; this.isItem = true;
    if (kind === 'bonepop') { this.vy = -5; this.life = 30; }
    if (kind === 'bonepick') this.static = true;
  }
  update() {
    this.t++;
    if (this.kind === 'bonepop') { this.y += this.vy; this.vy += 0.35; if (--this.life <= 0) { this.dead = true; } return; }
    if (this.static) return;
    if (this.emerge > 0) { this.y -= 1; this.emerge--; if (this.emerge === 0) { if (this.kind === 'bacon') this.vx = 1.0 * this.side; if (this.kind === 'squirrel') { this.vx = 1.6 * this.side; this.vy = -4; } if (this.kind === 'chucker') { this.vx = 0.8 * this.side; this.slide = 20; } } return; }
    if (this.kind === 'chucker') { if (this.slide > 0) { this.slide--; moveX(this, this.vx); this.vy = Math.min(this.vy + 0.3, 4); moveY(this, this.vy); } return; }
    this.vy = Math.min(this.vy + 0.3, 4);
    moveX(this, this.vx); if (this.hitWall) this.vx = -this.vx;
    moveY(this, this.vy);
    if (this.onGround && this.kind === 'squirrel') this.vy = -4;
    if (this.y > H + 20) this.dead = true;
  }
  draw(cx, t) {
    const x = Math.round(this.x - cx), y = Math.round(this.y);
    if (this.kind === 'bacon') drawBacon(x, y + 2, t);
    else if (this.kind === 'chucker') drawChuckerItem(x, y - 4, t);
    else if (this.kind === 'squirrel') { sb(x, y - 2, 14, this.vx < 0, 1); const c = '#8a6440'; p(0, -4 + Math.sin(t * 0.4) * 2, 4, 8, c); p(3, 3, 7, 6, c); p(4, 6, 4, 3, '#e8d4b0'); p(8, 0, 5, 5, c); p(11, 1, 1, 1, '#111'); p(9, -2, 1, 2, '#5e4028'); p(4, 9, 2, 2, '#5e4028'); p(8, 9, 2, 2, '#5e4028'); }
    else if (this.kind === 'bonepick' || this.kind === 'bonepop') { const bob = this.kind === 'bonepick' ? Math.round(Math.sin(t * 0.08 + this.x) * 1) : 0; drawBone(x, y + bob); }
  }
}

// ---------- enemy defs ----------
const KD = {
  ragdoll: { t: 'cat', w: 18, h: 14, spd: 0.4, beh: 'walk', hp: 1, pts: 100 },
  persian: { t: 'cat', w: 18, h: 14, spd: 0.55, beh: 'walk', hp: 1, pts: 100 },
  british: { t: 'cat', w: 18, h: 14, spd: 0.6, beh: 'walk', edge: 1, hp: 1, pts: 150 },
  siamese: { t: 'cat', w: 18, h: 14, spd: 0.7, beh: 'hop', hp: 1, pts: 200 },
  mainecoon: { t: 'cat', w: 22, h: 18, spd: 0.6, beh: 'walk', edge: 1, hp: 2, pts: 300 },
  abyssinian: { t: 'cat', w: 18, h: 14, spd: 0.95, beh: 'chase', hp: 1, pts: 300 },
  bengal: { t: 'cat', w: 18, h: 14, spd: 0.8, beh: 'pounce', hp: 1, pts: 400 },
  sphynx: { t: 'cat', w: 18, h: 14, spd: 0.9, beh: 'pounce', proj: 'hairball', rate: 170, hp: 2, pts: 600 },
  rat: { t: 'quad', w: 12, h: 8, spd: 0.9, beh: 'walk', hp: 1, pts: 100 },
  roach: { t: 'roach', w: 11, h: 7, spd: 1.2, beh: 'walk', hp: 1, pts: 100 },
  turtle: { t: 'turtle', w: 12, h: 21, spd: 0.3, beh: 'throw', proj: 'pizza', rate: 150, hp: 1, pts: 300 },
  bike: { t: 'bike', w: 22, h: 22, spd: 1.7, beh: 'walk', hp: 1, pts: 400 },
  snake: { t: 'snake', w: 20, h: 7, spd: 0.5, beh: 'walk', hp: 1, pts: 100 },
  owl: { t: 'bird', w: 14, h: 14, spd: 0.6, beh: 'fly', hp: 1, pts: 200 },
  coyote: { t: 'quad', w: 22, h: 14, spd: 0.5, beh: 'charge', hp: 1, pts: 300 },
  badger: { t: 'quad', w: 20, h: 10, spd: 0.6, beh: 'chase', hp: 2, pts: 400 },
  bear: { t: 'quad', w: 32, h: 24, spd: 0.4, beh: 'walk', edge: 1, hp: 3, pts: 800 },
  rabbit: { t: 'quad', w: 14, h: 12, spd: 0.9, beh: 'hop', hp: 1, pts: 100 },
  pheasant: { t: 'bird', w: 16, h: 12, spd: 1.2, beh: 'flush', hp: 1, pts: 200 },
  deer: { t: 'quad', w: 22, h: 20, spd: 0.6, beh: 'charge', hp: 2, pts: 500, jumpy: 1 },
  dnr: { t: 'human', w: 12, h: 24, spd: 0.3, beh: 'throw', proj: 'ticket', rate: 150, hp: 2, pts: 500 },
  hunter: { t: 'human', w: 12, h: 24, spd: 0.3, beh: 'throw', proj: 'decoy', rate: 135, hp: 2, pts: 500 },
  chicken: { t: 'bird', w: 14, h: 13, spd: 0.8, beh: 'hop', hp: 1, pts: 100 },
  goat: { t: 'quad', w: 20, h: 15, spd: 0.5, beh: 'charge', hp: 1, pts: 300 },
  cow: { t: 'quad', w: 32, h: 24, spd: 0.3, beh: 'walk', edge: 1, hp: 3, pts: 600 },
  horse: { t: 'quad', w: 30, h: 26, spd: 0.7, beh: 'charge', hp: 2, pts: 700 },
  cowboy: { t: 'human', w: 12, h: 24, spd: 0.35, beh: 'throw', proj: 'lasso', rate: 140, hp: 2, pts: 600 },
  otter: { t: 'quad', w: 18, h: 8, spd: 0.7, beh: 'surface', hp: 1, pts: 200 },
  fish: { t: 'fish', w: 14, h: 8, spd: 0.45, beh: 'swim', hp: 1, pts: 200 },
  jumpfish: { t: 'fish', w: 14, h: 8, spd: 0, beh: 'jumpfish', hp: 1, pts: 200 },
  line: { t: 'line', w: 6, h: 8, beh: 'line', hp: 99, pts: 0, invuln: 1 },
  frankie: { t: 'diver', w: 24, h: 10, spd: 0.4, beh: 'diver', hp: 2, pts: 800, name: 'FRANKIE' },
  erin: { t: 'diver', w: 24, h: 10, spd: 0.45, beh: 'diver', hp: 2, pts: 800, name: 'ERIN' },
  eagle: { t: 'bird', w: 24, h: 14, spd: 1.0, beh: 'swoop', hp: 1, pts: 800 },
  acontrol: { t: 'human', w: 12, h: 24, spd: 0.45, beh: 'throw', proj: 'net', rate: 140, hp: 2, pts: 700, chase: 1 },
  raccoon: { t: 'trash', w: 14, h: 12, beh: 'popup', hp: 1, pts: 300 },
  mole: { t: 'mole', w: 12, h: 11, beh: 'popup', hp: 1, pts: 200 },
  woodchuck: { t: 'quad', w: 16, h: 12, spd: 0.6, beh: 'hop', hp: 1, pts: 200 },
  neighbor: { t: 'human', w: 12, h: 24, spd: 0.6, beh: 'chase', hp: 2, pts: 500, reach: 1 },
  pizza: { t: 'human', w: 12, h: 24, spd: 0.4, beh: 'throw', proj: 'sauce', rate: 115, hp: 1, pts: 400 },
  ups: { t: 'human', w: 12, h: 24, spd: 0.4, beh: 'throw', proj: 'box', rate: 135, hp: 1, pts: 500 },
  fedex: { t: 'human', w: 12, h: 24, spd: 0.5, beh: 'throw', proj: 'bigbox', rate: 115, hp: 2, pts: 700 },
  amazon: { t: 'human', w: 12, h: 24, spd: 0.55, beh: 'throw', proj: 'phone', rate: 105, hp: 3, pts: 900 },
  usps: { t: 'human', w: 12, h: 24, spd: 0.55, beh: 'throw', proj: 'spray', rate: 125, hp: 4, pts: 1200, chase: 1 },
};
const OUTFITS = {
  dnr: { shirt: '#c8b080', pants: '#3a5a2a', shoes: '#3a2a1a', hat: { type: 'campaign', c: '#8a6a3a' } },
  hunter: { shirt: '#5a6a3a', vest: '#ff7a00', pants: '#4a5a2a', shoes: '#4a3a2a', hat: { type: 'cap', c: '#ff7a00' } },
  cowboy: { shirt: '#b03030', trim: '#f0e0e0', pants: '#3a5a9a', shoes: '#4a2a10', belt: '#e0b040', hat: { type: 'cowboy', c: '#7a4a20' } },
  acontrol: { shirt: '#2a3a6a', pants: '#1a2a4a', shoes: '#111', trim: '#e0c040', hat: { type: 'cap', c: '#2a3a6a' } },
  pizza: { shirt: '#d02020', pants: '#2a2a2a', shoes: '#111', hat: { type: 'cap', c: '#d02020', c2: '#fff' } },
  ups: { shirt: '#5a3b1c', pants: '#5a3b1c', shoes: '#2a1a0a', belt: '#3a2410', collar: '#4a2e14', hat: { type: 'cap', c: '#4a2e14', c2: '#3a2410' } },
  fedex: { shirt: '#f4f4f4', sleeve: '#f4f4f4', collar: '#1f4fae', pants: '#1f4fae', shoes: '#111', belt: '#1a2a5a', hat: { type: 'cap', c: '#1f4fae', c2: '#f4f4f4' } },
  amazon: { shirt: '#3c3c44', vest: '#1f6fdf', shorts: true, pants: '#1f5fbf', socks: '#ffffff', shoes: '#222', hat: { type: 'cap', c: '#1f6fdf', c2: '#1a4f9f' } },
  usps: { shirt: '#f4f4f4', stripes: ['#d02020', '#1f3f9f'], pants: '#1f3f9f', stripe: '#d02020', shoes: '#111', bag: '#1f3f9f', hat: { type: 'pith', c: '#f8f8f8', c2: '#1f3f9f' } },
};
function makeHumanLook(kind, rng) {
  const female = rng.chance(0.5);
  const base = OUTFITS[kind] ? JSON.parse(JSON.stringify(OUTFITS[kind])) : null;
  const s = base || { shirt: rng.pick(['#e0a0c0', '#a0c0e0', '#f0e0a0', '#c0e0a0', '#e0e0e0']), pants: rng.pick(['#6a6aa0', '#a06a6a', '#6a8a6a']), shoes: rng.pick(['#e0c0e0', '#8a6a4a', '#fff']) };
  s.skin = rng.pick(SKINS); s.hair = rng.pick(HAIRS);
  s.hairStyle = female ? rng.pick(['long', 'pony', 'bun', 'braids', 'curly']) : rng.pick(['short', 'short', 'curly', 'bald']);
  s.beard = !female && rng.chance(0.25);
  if (kind === 'neighbor' && rng.chance(0.4)) s.hat = { type: 'beanie', c: rng.pick(['#c03030', '#3060c0']) };
  return s;
}

// ---------- projectiles ----------
const PROJ = {
  pizza: { w: 8, h: 8, vx: 1.6, vy: -3, g: 0.15 }, box: { w: 7, h: 7, vx: 1.5, vy: -3.2, g: 0.15 }, bigbox: { w: 11, h: 10, vx: 1.8, vy: -3.6, g: 0.16 },
  phone: { w: 5, h: 8, vx: 2.8, vy: 0, g: 0 }, sauce: { w: 5, h: 5, vx: 2.0, vy: -2.6, g: 0.14 }, lasso: { w: 8, h: 8, vx: 0, vy: 0, g: 0, life: 50 },
  net: { w: 10, h: 10, vx: 1.5, vy: -3, g: 0.14 }, ticket: { w: 7, h: 5, vx: 1.0, vy: -1, g: 0.02 }, decoy: { w: 10, h: 7, vx: 1.7, vy: -3.3, g: 0.15 },
  hairball: { w: 6, h: 6, vx: 1.5, vy: 0, g: 0 }, bossball: { w: 7, h: 7, vx: 2.0, vy: -3.8, g: 0.2, life: 240 }, wave: { w: 10, h: 14, vx: 2.2, vy: 0, g: 0, life: 110 }, peanut: { w: 5, h: 4, vx: 1.8, vy: -3.8, g: 0.16 },
  spray: { w: 5, h: 5, vx: 1.8, vy: 0, g: 0, life: 38 },
};
class Proj {
  constructor(kind, x, y, dir, o) {
    const d = PROJ[kind]; this.kind = kind; this.w = d.w; this.h = d.h; this.x = x - d.w / 2; this.y = y; this.g = d.g;
    this.vx = d.vx * dir * ((o && o.sp) || 1); this.vy = (o && o.vy != null) ? o.vy : d.vy; this.life = d.life || 300; this.t = 0; this.dir = dir; this.isProj = true;
  }
  update() {
    if (this.kind === 'lasso' && this.owner) { // lasso reaches out his own height (24px) then snaps back
      this.t++; const o = this.owner; if (o.state !== 'live' || this.t > 50) { this.dead = true; return; }
      this.len = Math.round(24 * Math.sin(Math.PI * this.t / 50)); this.hx = o.x + o.w / 2 + this.dir * 4; this.x = this.hx + this.dir * this.len - this.w / 2; this.y = o.y + 4; return;
    }
    this.t++; this.x += this.vx; this.vy += this.g; this.y += this.vy;
    if (this.kind === 'ticket') this.vy = Math.sin(this.t * 0.15) * 0.8 + 0.3;
    if (--this.life <= 0 || this.y > H + 10 || this.x < PS.camX - 40 || this.x > PS.camX + W + 40) this.dead = true;
    if (this.kind === 'bossball' && this.vy > 0 && isSolidT(PS.lv, Math.floor((this.x + this.w / 2) / T), Math.floor((this.y + this.h) / T))) { this.y = Math.floor((this.y + this.h) / T) * T - this.h; this.vy = -3.6; SFX.bump(); }
    if (this.kind === 'bossball' && (isSolidT(PS.lv, Math.floor((this.x + (this.vx > 0 ? this.w : 0)) / T), Math.floor((this.y + 2) / T)))) this.vx = -this.vx;
    if (this.kind !== 'bossball' && this.g > 0 && isSolidT(PS.lv, Math.floor((this.x + this.w / 2) / T), Math.floor((this.y + this.h) / T)) && this.vy > 0) { this.dead = true; burst(this.x + this.w / 2, this.y + this.h, '#ccc', 3, 1.5); }
  }
  draw(cx, t) {
    const x = Math.round(this.x - cx), y = Math.round(this.y);
    switch (this.kind) {
      case 'pizza': R(x, y, 8, 2, '#c8902a'); R(x + 1, y + 2, 6, 2, '#f0c040'); R(x + 2, y + 4, 4, 2, '#f0c040'); R(x + 3, y + 6, 2, 2, '#f0c040'); R(x + 2, y + 2, 2, 2, '#c02020'); R(x + 4, y + 4, 1, 1, '#c02020'); break;
      case 'box': R(x, y, 7, 7, '#b08850'); R(x + 3, y, 1, 7, '#e0d0a0'); R(x, y, 7, 1, '#d0a870'); break;
      case 'bigbox': R(x, y, 11, 10, '#a07840'); R(x + 5, y, 2, 10, '#e0d0a0'); R(x, y, 11, 1, '#c09860'); R(x + 1, y + 6, 3, 2, '#fff'); break;
      case 'phone': R(x, y, 5, 8, '#1a1a1a'); R(x + 1, y + 1, 3, 5, (t >> 2) % 2 ? '#60c0ff' : '#a0e0ff'); break;
      case 'sauce': R(x, y + 1, 5, 4, '#f0f0f0'); R(x, y, 5, 2, '#d02020'); break;
      case 'lasso': { const hx = Math.round((this.hx || this.x) - cx), lx = x + 4; R(Math.min(hx, lx), y + 3, Math.abs(lx - hx) + 1, 1, '#c8a060'); g.strokeStyle = '#c8a060'; g.lineWidth = 1; g.beginPath(); g.ellipse(lx + 0.5, y + 3.5, 4, 3, 0, 0, 7); g.stroke(); break; }
      case 'net': R(x, y, 10, 10, 'rgba(200,200,200,0.5)'); for (let i = 0; i < 10; i += 3) { R(x + i, y, 1, 10, '#ddd'); R(x, y + i, 10, 1, '#ddd'); } break;
      case 'ticket': R(x, y, 7, 5, '#fafafa'); R(x + 1, y + 1, 5, 1, '#c02020'); R(x + 1, y + 3, 4, 1, '#888'); break;
      case 'decoy': R(x + 2, y + 2, 8, 4, '#6a4a2a'); R(x + 7, y, 3, 3, '#2a6a3a'); R(x + 10, y + 1, 2, 1, '#e0b030'); R(x, y + 2, 2, 2, '#4a2a1a'); break;
      case 'hairball': R(x, y + 1, 6, 4, '#8a8078'); R(x + 1, y, 4, 6, '#8a8078'); R(x + 2, y + 2, 1, 1, '#5a5048'); break;
      case 'wave': { g.strokeStyle = this.col || '#fff'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { const r = 3 + i * 3 + (this.t % 6) * 0.5; g.beginPath(); g.arc(x + (this.dir > 0 ? 0 : 10), y + 7, r, this.dir > 0 ? -0.9 : Math.PI - 0.9, this.dir > 0 ? 0.9 : Math.PI + 0.9); g.stroke(); } break; }
      case 'bossball': R(x + 1, y, 5, 7, '#c8e040'); R(x, y + 1, 7, 5, '#c8e040'); R(x + 2, y + 1, 1, 5, '#fff'); break;
      case 'peanut': R(x, y, 5, 4, '#d8b070'); R(x + 2, y, 1, 4, '#b08850'); break;
      case 'spray': { const s = 2 + (38 - this.life) / 6; R(x, y, s, s, (t + this.t) % 4 < 2 ? 'rgba(255,120,40,0.8)' : 'rgba(255,60,40,0.7)'); break; }
    }
  }
}

// ---------- enemies ----------
class Enemy {
  constructor(sp) {
    const d = KD[sp.kind]; this.kind = sp.kind; this.d = d;
    this.w = d.w; this.h = d.h; this.x = sp.x; this.y = sp.row * T - d.h; this.vx = 0; this.vy = 0;
    const df = PS.lv.diff;
    this.spd = (d.spd || 0) * (0.9 + df * 0.4); this.hp = d.hp; this.t = Math.floor(Math.random() * 60); this.dir = -1; this.state = 'live'; this.isEnemy = true;
    this.rate = d.rate ? Math.floor(d.rate * (1.15 - df * 0.4)) : 0; this.cool = 60 + Math.floor(Math.random() * 60);
    const rng = RNG(sp.x * 31 + sp.row);
    if (d.t === 'human') this.look = makeHumanLook(sp.kind, rng);
    if (d.t === 'turtle') this.band = rng.pick(['#3060e0', '#e03030', '#f08020', '#9040c0', '#20b0a0', '#e0d020']);
    if (d.t === 'bike') this.look = { shirt: rng.pick(['#30a0e0', '#e04040', '#40c060', '#f0c020']), pants: '#3a4a8a', skin: rng.pick(SKINS), bike: rng.pick(['#e02020', '#2060e0', '#20a040', '#f0a000']), helmet: rng.pick(['#f0f0f0', '#e04040', '#4040e0']) };
    if (d.t === 'fish') this.fk = rng.pick(['bass', 'trout', 'sun', 'cat']);
    this.baseY = this.y; this.homeX = this.x;
    if (d.beh === 'fly') { this.y = sp.row * T - 60; this.baseY = this.y; }
    if (d.beh === 'swoop') { this.y = 40; this.baseY = 40; }
    if (d.beh === 'popup') { this.hideY = this.y + this.h + 2; this.upY = this.y; this.y = this.hideY; this.pstate = 'hidden'; this.ptimer = 60; this.vy = 0; }
    if (d.beh === 'line') { this.x = sp.x + 5; this.y = PS.lv.surf + 20; this.baseY = this.y; this.amp = 30 + rng.int(40); }
    if (d.beh === 'surface' && PS.lv.isWater && PS.lv.water[Math.floor(sp.x / T)] >= 0) { this.swim = true; this.y = PS.lv.surf - this.h + 3; }
    if (d.beh === 'swim' || d.beh === 'diver') { this.baseY = clamp(this.y, PS.lv.surf + 20, 12 * T - this.h); this.y = this.baseY; }
    if (d.beh === 'jumpfish') { this.y = PS.lv.surf + 30; this.baseY = this.y; this.jt = rng.int(80); }
    this.stompable = !['line', 'diver', 'swim', 'jumpfish'].includes(d.beh);
  }
  get pl() { return PS.player; }
  groundAhead(dist, dir) { // is there floor 'dist' px ahead?
    dir = dir || Math.sign(this.vx) || this.dir;
    const ax = dir > 0 ? this.x + this.w + dist : this.x - dist;
    const fy = Math.floor((this.y + this.h + 2) / T);
    const tx = Math.floor(ax / T), fl = (y) => isSolidT(PS.lv, tx, y) || tget(PS.lv, tx, y) === TL.SEMI;
    return fl(fy) || fl(fy + 1);
  }
  physics(grav) {
    this.vy = Math.min(this.vy + (grav == null ? 0.35 : grav), 5);
    // never walk off a ledge into a hole
    if (this.onGround && this.vx !== 0 && !this.groundAhead(1)) {
      if (['chase', 'charge', 'throw'].includes(this.d.beh)) { this.vx = 0; if (this.ch) { this.ch = 0; this.cool = 60; } }
      else { this.dir = -this.dir; this.vx = -this.vx; }
    }
    moveX(this, this.vx); if (this.hitWall) { this.dir = -this.dir; this.vx = -this.vx; }
    moveY(this, this.vy);
    if (this.y > H + 20) this.dead = true;
  }
  faceP() { this.dir = (this.pl.x + this.pl.w / 2 < this.x + this.w / 2) ? -1 : 1; }
  update() {
    this.t++;
    if (this.state === 'flip') { this.vy += 0.3; this.y += this.vy; this.x += this.vx; if (this.y > H + 40) this.dead = true; return; }
    if (this.state === 'flat') { if (--this.ft <= 0) this.dead = true; return; }
    if (this.state === 'angel') { this.at++; this.y -= 0.55 + Math.min(1, this.at / 60); this.x = this.ax + Math.sin(this.at * 0.06) * 10; if (this.y < -40) this.dead = true; return; }
    if (this.stun > 0) { this.stun--; this.vx = 0; this.physics(); return; }
    const d = this.d, pl = this.pl, dx = (pl.x + pl.w / 2) - (this.x + this.w / 2), adx = Math.abs(dx), dy = (pl.y + pl.h) - (this.y + this.h);
    switch (d.beh) {
      case 'walk': this.vx = this.dir * this.spd; this.physics(); break;
      case 'hop': this.vx = this.dir * this.spd; if (this.onGround && this.t % 70 === 0) { if (this.groundAhead(28, this.dir)) this.vy = -4.2; else { this.dir = -this.dir; this.vx = -this.vx; } } this.physics(); break;
      case 'chase': if (this.t % 40 === 0) this.faceP(); this.vx = this.dir * this.spd; if (d.reach && this.onGround && adx < 40 && this.t % 90 === 0 && this.groundAhead(16)) this.vy = -3; this.physics(); break;
      case 'charge':
        if (!this.ch) { this.vx = this.dir * this.spd * 0.5; if (adx < 110 && Math.abs(dy) < 30 && this.cool <= 0) { this.ch = 90; this.faceP(); this.wind = 20; } }
        else { if (this.wind > 0) { this.wind--; this.vx = 0; } else { this.vx = this.dir * this.spd * 3.2; this.ch--; if (d.jumpy && this.onGround && this.ch % 30 === 0 && this.groundAhead(30)) this.vy = -4; if (this.ch <= 0) { this.ch = 0; this.cool = 90; } } }
        this.cool--; this.physics(); break;
      case 'pounce':
        if (this.onGround) { this.vx = this.dir * this.spd; if (adx < 80 && this.cool <= 0) { this.faceP(); if (this.groundAhead(40, this.dir) && this.groundAhead(20, this.dir)) { this.vy = -4.6; this.vx = this.dir * 2.2; } this.cool = 100; } }
        this.cool--;
        if (d.proj && this.t % this.rate === 0 && adx < 160) { this.faceP(); PS.ents.push(new Proj(d.proj, this.x + this.w / 2, this.y + 2, this.dir)); }
        this.physics(); break;
      case 'throw':
        if (d.chase && adx > 50) { if (this.t % 40 === 0) this.faceP(); this.vx = this.dir * this.spd; }
        else { this.faceP(); this.vx = (Math.abs(this.x - this.homeX) > 20 ? -Math.sign(this.x - this.homeX) : (Math.floor(this.t / 80) % 2 ? 1 : -1)) * this.spd * 0.6; }
        this.physics();
        if (this.throwT > 0) this.throwT--;
        this.cool--;
        if (this.cool <= 0 && adx < 170 && pl.x > PS.camX - 10) {
          this.faceP(); this.throwT = 15; this.cool = this.rate;
          if (d.proj === 'spray') { SFX.spray(); for (let i = 0; i < 9; i++) { const pr = new Proj('spray', this.x + this.w / 2 + this.dir * 8, this.y + 6, this.dir, { vy: (Math.random() - 0.5) * 0.8, sp: 0.6 + i * 0.08 }); pr.life = 30 + i * 2; PS.ents.push(pr); } }
          else { SFX.throwS(); const pr = new Proj(d.proj, this.x + this.w / 2 + this.dir * 6, this.y + 4, this.dir); pr.owner = this; PS.ents.push(pr); }
        }
        break;
      case 'fly': this.x -= this.spd; this.y = this.baseY + Math.sin(this.t * 0.04) * 22; if (this.x < PS.camX - 40) this.dead = true; this.dir = -1; break;
      case 'flush': // flushes up out of the grass, then dive-bombs the dog
        if (!this.fl) { this.vx = 0; this.physics(); this.faceP(); if (adx < 100) { this.fl = 1; this.ft2 = 0; SFX.throwS(); } }
        else if (this.fl === 1) { this.ft2++; this.y -= 1.8; this.x += this.dir * 0.4; if (this.ft2 > 22) { this.fl = 2; this.ft2 = 0; const tx = pl.x + pl.w / 2, ty = pl.y + pl.h / 2, ddx = tx - (this.x + this.w / 2), ddy = ty - (this.y + this.h / 2), L = Math.hypot(ddx, ddy) || 1; this.dvx = ddx / L * 2.4 * (0.9 + PS.lv.diff * 0.4); this.dvy = ddy / L * 2.4; this.dir = Math.sign(ddx) || this.dir; } }
        else if (this.fl === 2) { this.ft2++; this.x += this.dvx; this.y += this.dvy; if (this.ft2 > 70 || this.y > 12 * T) { this.fl = 3; } }
        else { this.x += this.dir * 1.4; this.y -= 1.4; if (this.y < -30) this.dead = true; }
        break;
      case 'swoop':
        if (!this.dive) { this.x += clamp(dx * 0.02, -1.2, 1.2); this.y = this.baseY + Math.sin(this.t * 0.05) * 6; this.dir = dx > 0 ? 1 : -1; if (adx < 30 && this.t > 90 && this.t % 30 === 0) { this.dive = 1; this.ty = pl.y; } }
        else if (this.dive === 1) { this.y += 3; this.x += this.dir * 1.2; if (this.y >= this.ty) this.dive = 2; }
        else { this.y -= 1.6; if (this.y <= this.baseY) { this.dive = 0; this.t = 0; } }
        break;
      case 'popup': {
        const near = adx < 28;
        if (this.pstate === 'hidden') { this.y = this.hideY; if (--this.ptimer <= 0 && !near) { this.pstate = 'rise'; } }
        else if (this.pstate === 'rise') { this.y -= 1; if (this.y <= this.upY) { this.pstate = 'up'; this.ptimer = 70; } }
        else if (this.pstate === 'up') { this.faceP(); if (--this.ptimer <= 0) this.pstate = 'sink'; }
        else { this.y += 1; if (this.y >= this.hideY) { this.pstate = 'hidden'; this.ptimer = 90 + Math.floor(Math.random() * 60); } }
        break;
      }
      case 'surface':
        if (this.swim) { this.x += this.dir * this.spd; this.y = PS.lv.surf - this.h + 3 + Math.sin(this.t * 0.1); const tx = Math.floor((this.x + (this.dir > 0 ? this.w : 0)) / T); if (tx < 0 || tx >= PS.lv.w || PS.lv.water[tx] < 0 || Math.abs(this.x - this.homeX) > 90) this.dir = -this.dir; }
        else { this.vx = this.dir * this.spd; this.physics(); }
        break;
      case 'swim': this.x += this.dir * this.spd; this.y = this.baseY + Math.sin(this.t * 0.05) * 8; if (Math.abs(this.x - this.homeX) > 100) this.dir = -this.dir; break;
      case 'jumpfish':
        if (!this.jumpV) { this.y = this.baseY; if (--this.jt <= 0) { this.jumpV = -6.2; this.dir = dx > 0 ? 1 : -1; } }
        else { this.y += this.jumpV; this.x += this.dir * 0.8; this.jumpV += 0.2; if (this.jumpV > 0 && this.y >= this.baseY) { this.jumpV = 0; this.jt = 90 + Math.floor(Math.random() * 60); } }
        break;
      case 'line': this.y = this.baseY + (Math.sin(this.t * 0.025) * 0.5 + 0.5) * this.amp; break;
      case 'diver': { // divers just float along the bottom and never come up
        if (this.floorY == null) { let r = Math.floor((this.y + this.h) / T); while (r < 14 && !isSolidT(PS.lv, Math.floor((this.x + this.w / 2) / T), r)) r++; this.floorY = r * T - this.h - 2; }
        this.y = this.floorY + Math.sin(this.t * 0.04) * 1.5;
        this.x += this.dir * this.spd * 0.5; if (Math.abs(this.x - this.homeX) > 48) this.dir = -this.dir;
        const ahead = Math.floor((this.x + (this.dir > 0 ? this.w + 2 : -2)) / T); if (isSolidT(PS.lv, ahead, Math.floor((this.y + this.h / 2) / T)) || PS.lv.water[ahead] < 0) this.dir = -this.dir;
        if (this.t % 50 === 0) PS.parts.push(new Particle(this.x + this.w / 2, this.y, 0, -0.5, '#cfefff', 70, 2, 0));
        break;
      }
    }
  }
  vulnerable() { return !(this.d.beh === 'popup' && this.pstate === 'hidden') && !this.d.invuln && this.state === 'live'; }
  hit(by) { // returns true if died
    if (!this.vulnerable()) return false;
    if (by === 'star' || by === 'bump') { this.kill('flip'); return true; }
    this.hp--;
    if (this.hp <= 0) { this.kill(by === 'stomp' && (this.d.t === 'cat' || this.d.t === 'quad' || this.d.t === 'roach' || this.d.t === 'snake') && this.h < 16 ? 'flat' : 'flip'); return true; }
    this.stun = 30; this.flash = 20; return false;
  }
  kill(mode) {
    if (this.state !== 'live') return;
    PS.addScore(this.d.pts, this.x + this.w / 2, this.y - 4);
    if (this.d.t === 'cat') { this.state = 'angel'; this.at = 0; this.ax = this.x; SFX.angel(); return; }
    if (mode === 'flat') { this.state = 'flat'; this.ft = 30; }
    else { this.state = 'flip'; this.vy = -3.5; this.vx = (Math.random() - 0.5) * 1.5; }
  }
  draw(cx, t) {
    if (this.flash > 0) { this.flash--; if ((this.flash >> 1) % 2) return; }
    const x = Math.round(this.x - cx), y = Math.round(this.y), d = this.d, f = this.t, flip = this.dir < 0;
    const flipped = this.state === 'flip';
    if (flipped) { g.save(); g.translate(0, y * 2 + this.h); g.scale(1, -1); }
    if (this.state === 'angel') { g.globalAlpha = 0.85; drawCat(x + this.w / 2, y + this.h, this.kind, this.at, flip, { ghost: true, closed: true }); g.globalAlpha = 1; return; }
    if (this.state === 'flat') { const c = d.t === 'cat' ? CATS[this.kind].c.base : '#777'; R(x, y + this.h - 4, this.w, 4, c); R(x + 2, y + this.h - 5, this.w - 4, 1, c); }
    else switch (d.t) {
      case 'cat': { const hiss = this.kind === 'sphynx' && this.rate && this.t % this.rate < 20; drawCat(x + this.w / 2, y + this.h, this.kind, f, flip, { hiss, arch: hiss || (this.d.beh === 'pounce' && !this.onGround) }); if (hiss) text('HSS', x - 2, y - 12, '#f0e0a0', 1, '#000'); break; }
      case 'quad': { const s = QSPEC[this.kind]; const earH = s.earH == null ? 2 : s.earH; const wd = (s.tl == null ? 3 : s.tl) + s.bw + s.hw - 2 + s.sn; const ht = earH + Math.floor(s.hh / 2) + s.bh + s.lh; quad(x + this.w / 2 - wd / 2, y + this.h - ht, s, (f >> 3), flip); break; }
      case 'roach': roach(x, y + 1, f, flip); break;
      case 'snake': snake(x - 1, y - 1, f, flip); break;
      case 'bird': bird(x + this.w / 2 - (this.kind === 'eagle' ? 13 : 8), y - (this.kind === 'chicken' ? 1 : 0), this.kind, f, flip); break;
      case 'turtle': turtleMan(x - 1, y, this.band, f, flip, this.throwT > 0); if (this.throwT <= 0) { R(flip ? x - 4 : x + 12, y + 8, 6, 2, '#c8902a'); } break;
      case 'bike': drawBikeKid(x - 1, y + this.h - 24, this.look, f, flip); break;
      case 'human': {
        const L = this.look, k = this.kind;
        const item = () => {
          if (this.throwT > 0) return;
          if (k === 'ups') p(9, 11, 6, 6, '#b08850'); else if (k === 'fedex') p(8, 10, 9, 8, '#a07840'); else if (k === 'amazon') p(9, 12, 3, 5, '#1a1a1a');
          else if (k === 'usps') { p(9, 11, 3, 6, '#e0e0e0'); p(9, 10, 3, 1, '#c02020'); } else if (k === 'pizza') { p(4, 12, 12, 3, '#e8d8b0'); p(4, 12, 12, 1, '#c02020'); }
          else if (k === 'cowboy') { p(10, 12, 5, 5, '#c8a060'); p(11, 13, 3, 3, L.shirt); } else if (k === 'acontrol') { p(10, 2, 1, 14, '#888'); p(9, -2, 5, 5, '#ccc'); }
          else if (k === 'hunter') p(9, 13, 6, 3, '#6a4a2a'); else if (k === 'dnr') p(9, 12, 4, 5, '#fafafa');
        };
        human(x - 1, y, L, (Math.abs(this.vx) > 0.05 ? f : 0), flip, { throwing: this.throwT > 0, reach: d.reach, item });
        break;
      }
      case 'fish': fish(x - 1, y, this.fk, f, flip); break;
      case 'line': { R(x + 3, 0, 1, y, '#e8e8e8'); R(x + 1, PS.lv.surf - 3, 5, 5, '#e02020'); R(x + 1, PS.lv.surf - 3, 5, 2, '#fff'); R(x + 3, y, 1, 6, '#aaa'); R(x + 1, y + 5, 3, 1, '#aaa'); R(x + 1, y + 3, 1, 2, '#aaa'); R(x + 2, y + 6, 3, 2, '#f08aa0'); break; }
      case 'diver': diver(x, y, { accent: this.kind === 'erin' ? '#f050a0' : '#3080f0', skin: this.look2 || (this.look2 = this.kind === 'erin' ? '#e8b98f' : '#c98e62'), hair: this.kind === 'erin' ? '#c03a1a' : '#1a1a1a', long: this.kind === 'erin' }, f, flip); if (Math.abs(PS.player.x - this.x) < 90) text(d.name, x + 12 - textW(d.name) / 2, y - 9, '#fff', 1, '#000'); break;
      case 'trash': { const hx = this.x - cx, cy = this.hideY - 4; if (this.pstate !== 'hidden') { quad(x - 2, y - 4, QSPEC.raccoon, 0, flip); } trashcan(Math.round(hx - 1), cy - 6, this.pstate !== 'hidden'); break; }
      case 'mole': { if (this.pstate !== 'hidden') mole(x, y, f); R(x - 3, Math.round(this.hideY) - 3, this.w + 6, 3, '#6a4020'); R(x - 1, Math.round(this.hideY) - 4, this.w + 2, 1, '#8a5a30'); break; }
    }
    if (flipped) g.restore();
  }
}

// ---------- bosses ----------
const BOSSES = {
  peaches: { name: 'PEACHES', hp: 2, spd: 0.85, w: 30, h: 20, moves: ['walk', 'charge', 'charge', 'bark'], intro: 'stand', snd: 'growl', wave: '#ff9ad0' },
  smokey: { name: 'SMOKEY', hp: 3, spd: 1.0, w: 30, h: 26, moves: ['hop', 'charge', 'hop', 'walk'], intro: 'stand', snd: 'boof', wave: '#f0c040' },
  koa: { name: 'KOA', hp: 3, spd: 0.65, w: 48, h: 32, moves: ['slam', 'walk', 'bark', 'slam'], intro: 'sleep', snd: 'softwoof', wave: '#c0a080' },
  ruby: { name: 'RUBY', hp: 5, spd: 1.6, w: 32, h: 22, moves: ['charge', 'bark', 'hop', 'charge'], intro: 'stand', snd: 'highbark', wave: '#ffcb05' },
  rigsby: { name: 'RIGSBY', hp: 2, spd: 0.9, w: 24, h: 24, moves: ['hop', 'walk', 'hop'], intro: 'stand', snd: null, wave: '#ffffff', hopV: -6.6 },
  gemma: { name: 'GEMMA', hp: 2, spd: 0.7, w: 24, h: 18, moves: ['walk', 'walk', 'hop'], intro: 'stand', snd: null, wave: '#c8e040' },
  hector: { name: 'HECTOR', hp: 3, spd: 1.5, w: 18, h: 14, moves: ['zig', 'yap', 'hop', 'zig', 'yap'], intro: 'stand', snd: 'yap', wave: '#ff8020' },
  morty: { name: 'MORTY', hp: 4, spd: 1.2, w: 40, h: 26, moves: ['charge', 'slam', 'bark', 'charge', 'slam'], intro: 'sitsleep', snd: 'sharp', wave: '#ffffff' },
  sue: { name: 'SUE', hp: 4, spd: 1.6, w: 28, h: 20, moves: ['herd', 'peanut', 'charge', 'hop', 'herd', 'peanut'], intro: 'peanuts', snd: 'sue', wave: '#ff9050' },
};
const BOSS_SPEC = {
  peaches: { bw: 18, bh: 10, hw: 9, hh: 8, lh: 6, sn: 3, ear: 'rose', tail: 'stub', pat: 'patches', c: { base: '#f4f0ea', dark: '#d0c8c0', light: '#ffffff', pat: '#9a5a2a', ear: '#9a5a2a', nose: '#b06a6a' },
    extra: (hx, hy, bx, by) => { p(hx + 3, hy, 4, 4, '#9a5a2a'); p(hx - 1, hy + 4, 2, 5, '#ff70b0'); p(hx - 1, hy + 9, 2, 1, '#e0e0e0'); } },
  smokey: { bw: 18, bh: 9, hw: 8, hh: 8, lh: 8, sn: 2, ear: 'flop', tail: 'stub', c: { base: '#c88a48', dark: '#9a6a30', light: '#e0a868', mask: '#1a1a1a', chest: '#f8f8f8', ear: '#9a6a30' },
    extra: (hx, hy, bx, by) => { p(hx - 1, hy + 4, 2, 6, '#f0c040'); p(hx - 1, hy + 5, 1, 1, '#d02020'); p(hx, hy + 8, 1, 1, '#d02020'); p(bx + 1, by + 9 + 6, 2, 2, '#fff'); p(bx + 13, by + 9 + 6, 2, 2, '#fff'); p(bx + 15, by + 9 + 6, 2, 2, '#fff'); p(bx + 3, by + 9 + 6, 2, 2, '#fff'); } },
  koa: { bw: 30, bh: 16, hw: 12, hh: 11, lh: 6, sn: 4, ear: 'bigflop', tail: 'bushy', c: { base: '#5a3a22', dark: '#3a2412', light: '#7a5232', ear: '#3a2412' },
    extra: (hx, hy, bx, by) => { for (let i = 0; i < 30; i += 3) p(bx + i, by + 15, 2, 2, '#4a2e18'); p(hx + 2, hy - 1, 8, 2, '#6a4a2a'); } },
  ruby: { bw: 20, bh: 8, hw: 7, hh: 6, lh: 10, sn: 4, ear: 'flop', tail: 'stub', c: { base: '#a8a8a0', dark: '#888880', light: '#c8c8c0', ear: '#909088', eye: '#e0b040' },
    extra: (hx, hy) => { p(hx - 1, hy + 3, 2, 4, '#ffcb05'); p(hx - 1, hy + 4, 2, 1, '#00274c'); p(hx - 1, hy + 6, 2, 1, '#00274c'); } },
  hector: { bw: 9, bh: 5, hw: 6, hh: 6, lh: 4, sn: 1, ear: 'big', tail: 'long', pat: 'spots', c: { base: '#c8a8a0', dark: '#a88880', light: '#dcc0b8', pat: '#6a5050', ear: '#c09890', eye: '#111' },
    extra: (hx, hy, bx, by) => { const cols = ['#e02020', '#f0c020', '#20a040', '#2060e0', '#f07020', '#e020a0']; for (let i = 0; i < 6; i++) p(bx + i * 2 - 1, by - 1, 2, 6, cols[i]); p(bx - 1, by + 4, 12, 1, '#fff'); p(hx - 1, hy + 4, 2, 3, '#ff8020'); p(hx + 3, hy + 1, 2, 2, '#111'); p(hx + 3, hy + 1, 1, 1, '#fff'); } },
  morty: { bw: 26, bh: 14, hw: 12, hh: 11, lh: 5, sn: 2, ear: 'rose', tail: 'stub', c: { base: '#f4f4f0', dark: '#d4d4cc', light: '#ffffff', ear: '#e8dcc8', nose: '#3a2a2a' },
    extra: (hx, hy, bx, by) => { p(hx + 1, hy - 1, 1, 1, '#8a7a6a'); p(hx + 4, hy - 1, 1, 1, '#8a7a6a'); p(hx + 7, hy + 1, 4, 4, '#d8a868'); p(hx + 9, hy + 2, 1, 1, '#111'); for (let i = 3; i < 22; i += 5) p(bx + i, by + 2, 3, 1, '#d8d8d0'); p(hx - 2, hy + 6, 3, 6, '#1a1a1a'); for (let i = 0; i < 3; i++) p(hx - 3, hy + 6 + i * 2, 1, 1, '#d0d0d0'); p(hx + 11, hy + 8, 3, 2, '#fff'); p(hx + 12, hy + 7, 1, 1, '#fff'); } },
  rigsby: { bw: 14, bh: 7, hw: 7, hh: 7, lh: 11, sn: 2, ear: 'bat', tail: 'stub', c: { base: '#1c1c1e', dark: '#0a0a0a', light: '#3a3a3e', chest: '#f4f4f4', ear: '#1c1c1e', snout: '#f4f4f4', nose: '#000', eye: '#fff' },
    extra: (hx, hy, bx, by) => { const fy = by + 7 + 11 - 3; p(bx, fy, 6, 3, '#f4f4f4'); p(bx + 8, fy, 7, 3, '#f4f4f4'); p(hx + 3, hy - 1, 1, 4, '#f4f4f4'); p(hx + 4, hy + 1, 2, 2, '#111'); p(hx + 4, hy + 1, 1, 1, '#fff'); } },
  gemma: { bw: 15, bh: 9, hw: 8, hh: 8, lh: 4, sn: 2, ear: 'bat', tail: 'stub', c: { base: '#1c1c1e', dark: '#0a0a0a', light: '#3a3a3e', chest: '#f4f4f4', ear: '#1c1c1e', snout: '#f4f4f4', nose: '#000' },
    extra: (hx, hy, bx, by) => { p(bx + 2, by + 9, 11, 2, '#1c1c1e'); p(bx + 9, by + 8, 5, 3, '#f4f4f4'); p(hx + 3, hy - 1, 1, 3, '#f4f4f4'); p(hx + 3, hy + 1, 4, 4, '#ffffff'); p(hx + 4, hy + 2, 3, 3, '#111'); p(hx + 4, hy + 2, 1, 1, '#fff'); if (!PS || !PS.gemmaThrew) p(hx + 8 + 1, hy + 5, 3, 3, '#c8e040'); } },
  sue: { bw: 16, bh: 8, hw: 7, hh: 7, lh: 7, sn: 3, ear: 'point', tail: 'bushy', pat: 'spots', c: { base: '#b8683a', dark: '#8a4a22', light: '#d08850', pat: '#f0e0d0', ear: '#2a1a10', mask: '#3a2214', tail: '#b8683a', tip: '#f0f0f0' },
    extra: (hx, hy, bx, by) => { p(bx + 4, by, 7, 3, '#1a1a1a'); p(hx + 3, hy - 1, 1, 4, '#f0f0f0'); p(hx - 1, hy + 3, 2, 5, '#ff8020'); p(hx - 1, hy + 4, 2, 1, '#ff80b0'); p(hx - 1, hy + 6, 2, 1, '#ffffff'); } },
};
class Boss {
  constructor(kind, x, groundY) {
    const b = BOSSES[kind]; this.kind = kind; this.b = b; this.w = b.w; this.h = b.h; this.x = x; this.y = groundY - b.h;
    this.vx = 0; this.vy = 0; this.dir = -1; this.hp = b.hp; this.maxHp = b.hp; this.state = 'intro'; this.t = 0; this.inv = 0; this.isBoss = true; this.mi = 0;
    this.spd = b.spd; this.introT = 0;
  }
  get pl() { return PS.player; }
  sound() {
    switch (this.b.snd) {
      case 'growl': SFX.growl(65, 1.0, 0.25); break; case 'boof': SFX.boof(); break; case 'softwoof': SFX.softWoof(); break;
      case 'highbark': SFX.bark(1250, 0.25); break; case 'yap': SFX.yaps(5); break; case 'sharp': SFX.bark(700, 0.3); SFX.growl(90, 0.5, 0.15); break;
      case 'sue': SFX.growl(110, 0.6, 0.18); SFX.bark(900, 0.2, 0.5); break;
      case 'rigsby': SFX.bark(1050, 0.24); SFX.bark(980, 0.2, 0.16); break;
      case 'gemma': SFX.bark(880, 0.24); break;
    }
  }
  faceP() { this.dir = (this.pl.x + this.pl.w / 2 < this.x + this.w / 2) ? -1 : 1; }
  physics() {
    this.vy = Math.min(this.vy + 0.4, 6);
    moveX(this, this.vx); if (this.hitWall && this.mv === 'charge') { this.mvT = 0; SFX.thud(); PS.shake = 8; }
    if (this.hitWall) { this.dir = -this.dir; }
    const air = !this.onGround; moveY(this, this.vy);
    if (air && this.onGround && this.mv === 'slam') { PS.shake = 20; SFX.thud(); if (this.pl.onGround) { this.pl.vy = -3.5; this.pl.onGround = false; } burst(this.x + this.w / 2, this.y + this.h, '#8a6a4a', 10, 3); }
  }
  update() {
    this.t++; if (this.inv > 0) this.inv--;
    const pl = this.pl, dx = (pl.x + pl.w / 2) - (this.x + this.w / 2), adx = Math.abs(dx);
    if (this.state === 'intro') {
      this.vx = 0; this.physics(); this.faceP();
      const wakeDist = this.b.intro === 'stand' ? 9999 : 110;
      if (adx < wakeDist && !this.waking) { this.waking = true; this.introT = 0; }
      if (this.waking) {
        this.introT++;
        if (this.introT === 1) { this.sound(); if (this.b.intro !== 'stand') PS.toast(this.b.intro === 'sitsleep' ? 'MORTY WAKES UP... AND LOSES IT!' : this.b.intro === 'sleep' ? 'KOA WAKES UP. SHE IS NOT HAPPY.' : 'SUE DOES NOT SHARE PEANUTS!'); else PS.toast(this.b.name + ' BLOCKS THE WAY!'); }
        if (this.b.intro === 'sitsleep' && this.introT % 12 === 0 && this.introT < 70) SFX.bark(650 + Math.random() * 200, 0.25);
        if (this.introT > (this.b.intro === 'sitsleep' ? 80 : 50)) { this.state = 'fight'; this.mvT = 0; this.mv = 'idle'; this.idleT = 30; }
      }
      return;
    }
    if (this.state === 'defeated') { this.vx = 0; this.physics(); return; }
    if (this.state === 'hurt') { this.hurtT--; this.vx = -this.dir * 1.5; this.physics(); this.vx = 0; if (this.hurtT <= 0) { this.state = 'fight'; this.mv = 'idle'; this.idleT = 20; } return; }
    const df = PS.lv.diff;
    // fight
    if (this.mv === 'idle') { this.vx = 0; this.faceP(); if (--this.idleT <= 0) this.nextMove(); this.physics(); return; }
    this.mvT--;
    switch (this.mv) {
      case 'walk': this.faceP(); this.vx = this.dir * this.spd; break;
      case 'charge': if (this.wind > 0) { this.wind--; this.vx = 0; if (this.wind % 6 === 0) PS.parts.push(new Particle(this.x + this.w / 2 - this.dir * this.w / 2, this.y + this.h - 2, -this.dir, -1, '#ccc', 15, 2)); } else this.vx = this.dir * this.spd * 2.6; break;
      case 'hop': if (this.onGround) { this.faceP(); this.vy = this.b.hopV || -5; this.vx = this.dir * this.spd * 1.3; if (this.kind === 'smokey') SFX.boof();  } break;
      case 'ball': this.vx = 0; this.faceP(); if (this.mvT % 40 === 20) { SFX.throwS(); SFX.bark(900, 0.15); PS.ents.push(new Proj('bossball', this.x + this.w / 2 + this.dir * 10, this.y + 4, this.dir, { sp: 0.8 + Math.random() * 0.6 })); } break;
      case 'slam': if (this.onGround && !this.jumped) { this.faceP(); this.vy = -7; this.vx = clamp(dx / 45, -2.5, 2.5); this.jumped = true; } else if (this.onGround && this.jumped && this.vy === 0) this.vx = 0; break;
      case 'bark': this.vx = 0; this.faceP(); if (this.mvT === 60) { this.sound(); const pr = new Proj('wave', this.x + this.w / 2 + this.dir * this.w / 2, this.y + 2, this.dir); pr.col = this.b.wave; PS.ents.push(pr); } break;
      case 'yap': this.vx = 0; this.faceP(); if (this.mvT % 24 === 0) { SFX.bark(1700 + Math.random() * 300, 0.14); const pr = new Proj('wave', this.x + this.w / 2, this.y, this.dir, { vy: (Math.random() - 0.5) * 1.2, sp: 0.9 }); pr.col = this.b.wave; PS.ents.push(pr); } break;
      case 'zig': if (this.mvT % 25 === 0) this.dir = -this.dir; if (this.mvT % 50 === 0) this.faceP(); this.vx = this.dir * this.spd * 1.8; if (this.onGround && this.mvT % 40 === 0) this.vy = -3; break;
      case 'herd': if (this.mvT % 45 === 0) { this.faceP(); } this.vx = this.dir * this.spd * 2.2; if (adx > 70 && this.mvT % 45 > 30) this.faceP(); break;
      case 'peanut': this.vx = 0; this.faceP(); if (this.mvT % 20 === 0) { SFX.throwS(); PS.ents.push(new Proj('peanut', this.x + this.w / 2, this.y, this.dir, { sp: 0.6 + Math.random() * 0.9, vy: -3 - Math.random() * 2 })); } break;
    }
    this.physics();
    if (this.mvT <= 0) { this.mv = 'idle'; this.idleT = Math.max(40, 80 - df * 30) | 0; this.jumped = false; }
  }
  nextMove() {
    const mv = this.b.moves[this.mi++ % this.b.moves.length]; this.mv = mv; this.jumped = false;
    this.mvT = { walk: 90, charge: 110, hop: 100, slam: 80, bark: 91, yap: 61, zig: 120, herd: 140, peanut: 81, ball: 81 }[mv];
    if (mv === 'charge') { this.wind = 30; this.faceP(); this.sound(); }
    if (mv === 'herd') SFX.growl(110, 0.5, 0.15);
  }
  vulnerable() { return this.state === 'fight' && this.inv === 0; }
  hit(dmg) {
    if (!this.vulnerable() && !(this.state === 'intro')) return;
    if (this.state === 'intro') { this.waking = true; return; }
    this.hp -= dmg; this.inv = dmg >= 1 ? 60 : 15;
    if (this.hp <= 0.01) { this.state = 'defeated'; this.vx = 0; SFX.howl(this.kind === 'hector' ? 'arlo' : 'carlos'); PS.bossBeaten(this); return; }
    if (dmg >= 1) { this.state = 'hurt'; this.hurtT = 40; this.sound(); }
  }
  drawSprite(cx, t) {
    const sleeping = this.state === 'intro' && (!this.waking || this.introT < 15) && this.b.intro === 'sleep';
    const lie = sleeping || this.state === 'defeated';
    const moving = Math.abs(this.vx) > 0.2 || !this.onGround;
    const fr = moving ? (this.t >> (Math.abs(this.vx) > 2 ? 2 : 3)) % 2 : 0;
    const spr = this.kind === 'smokey' ? boxerSprite(fr, lie ? 'lie' : 'stand') : newfSprite(fr, lie ? 'lie' : 'stand');
    const x = this.x + this.w / 2 - spr.w / 2 - cx, y = this.y + this.h - spr.h + 1;
    if (sleeping) { R(x + 2, this.y + this.h - 5, spr.w - 2, 6, '#3a5a9a'); for (let i = 0; i < spr.w - 2; i += 6) R(x + 2 + i, this.y + this.h - 5, 2, 6, '#c03030'); }
    let jig = 0; if (this.kind === 'smokey' && this.state === 'fight' && this.onGround && this.mv === 'idle') jig = (t >> 3) % 2; // goofy boxer wiggle
    blit(spr, x, y - jig, this.dir < 0);
    if (sleeping) text('Z', x + (this.dir < 0 ? 4 : spr.w - 10), y - 2 - ((t >> 4) % 3) * 4, '#fff', 1, '#000');
    if (this.state === 'defeated') text('♥', x + spr.w / 2, y - 6 - ((t >> 3) % 4), '#ff60a0');
  }
  draw(cx, t) {
    if (this.inv > 0 && (this.inv >> 2) % 2 && this.state !== 'defeated') return;
    if (this.kind === 'smokey' || this.kind === 'koa') { this.drawSprite(cx, t); return; }
    const s = BOSS_SPEC[this.kind];
    const earH = 2, ht = earH + Math.floor(s.hh / 2) + s.bh + s.lh, wd = 3 + s.bw + s.hw - 2 + s.sn;
    let x = Math.round(this.x + this.w / 2 - wd / 2 - cx), y = Math.round(this.y + this.h - ht);
    const flip = this.dir < 0;
    if (this.state === 'intro' && !this.waking || (this.state === 'intro' && this.waking && this.introT < 15 && this.b.intro !== 'stand')) {
      if (this.b.intro === 'sleep') { // lying on blanket
        R(x - 10, Math.round(this.y + this.h - 6), wd + 20, 6, '#3a5a9a'); for (let i = 0; i < wd + 20; i += 6) R(x - 10 + i, Math.round(this.y + this.h - 6), 2, 6, '#c03030');
        quad(x, y + s.lh - 4, Object.assign({}, s, { lh: 0, noEye: true }), 0, flip); sb(x, y + s.lh - 4, wd, flip, 1); p(3 + s.bw - 2 + s.hw - 3, 2 + 2, 2, 1, '#111');
        text('Z', x + wd - 10, y - 8 - ((t >> 4) % 3) * 4, '#fff', 1, '#000'); return;
      }
      if (this.b.intro === 'sitsleep') { this.drawMortySit(x, Math.round(this.y + this.h), flip, t, false); return; }
      if (this.b.intro === 'peanuts') {
        for (let i = 0; i < 7; i++) R(x + 30 + (i * 7) % 20 - (flip ? 40 : 0), Math.round(this.y + this.h - 3), 4, 3, '#d8b070');
        quad(x, y, Object.assign({}, s, { headDy: 5 + ((t >> 3) % 2) }), 0, flip); return;
      }
    }
    if (this.state === 'intro' && this.b.intro === 'sitsleep' && this.waking) { this.drawMortySit(x + (Math.random() * 4 - 2) | 0, Math.round(this.y + this.h), flip, t, true); return; }
    if (this.state === 'defeated') {
      quad(x, y + s.lh, Object.assign({}, s, { lh: 0, noEye: true }), 0, flip);
      sb(x, y + s.lh, wd, flip, 1); p(3 + s.bw - 2 + s.hw - 3, 3, 2, 1, '#111');
      text('♥', x + wd / 2, y - 6 - ((t >> 3) % 4), '#ff60a0'); return;
    }
    let sq = 0; if (this.mv === 'charge' && this.wind > 0) sq = (t >> 1) % 2;
    quad(x + sq, y, s, (this.t >> (Math.abs(this.vx) > 2 ? 2 : 3)), flip);
    if (this.kind === 'smokey' && (t >> 4) % 2) { sb(x, y, wd, flip, 1); p(3 + s.bw - 2 + s.hw, 2 + s.hh - 1, 1, 3, '#f07090'); }
    if ((this.kind === 'morty' || this.kind === 'peaches') && this.mv === 'charge') { sb(x, y, wd, flip, 1); const hx = 3 + s.bw - 2; p(hx + s.hw, 2 + s.hh - 2, s.sn, 1, '#fff'); }
  }
  drawMortySit(x, gy, flip, t, mad) {
    // sitting side view, butt to wall, head hanging low asleep
    sb(x, gy - 34, 40, flip, 1);
    p(2, 12, 20, 22, '#f4f4f0'); p(2, 12, 20, 2, '#ffffff'); for (let i = 0; i < 3; i++) p(6 + i * 4, 15 + i * 3, 8, 1, '#d8d8d0');
    p(18, 16, 10, 12, '#f4f4f0'); p(18, 28, 6, 6, '#f4f4f0'); p(20, 30, 8, 4, '#ece8e0'); p(4, 30, 12, 4, '#ece8e0');
    const hy = mad ? 8 : 18; // head hangs low when sleeping
    p(24, hy, 13, 11, '#f4f4f0'); p(25, hy - 1, 3, 2, '#e8dcc8'); p(26, hy - 1, 1, 1, '#8a7a6a'); p(31, hy + 1, 4, 4, '#d8a868');
    p(37, hy + 5, 3, 4, '#f0ece8'); p(39, hy + 5, 1, 1, '#3a2a2a');
    p(22, hy + 6, 3, 6, '#1a1a1a'); p(21, hy + 7, 1, 1, '#ccc'); p(21, hy + 10, 1, 1, '#ccc');
    if (mad) { p(32, hy + 2, 2, 2, '#111'); p(31, hy + 1, 3, 1, '#111'); p(35, hy + 8, 4, 3, '#6a1824'); p(35, hy + 8, 1, 2, '#fff'); p(37, hy + 8, 1, 2, '#fff'); text('!', x + 20, gy - 48, '#ff4040', 2, '#000'); }
    else { p(32, hy + 3, 2, 1, '#111'); text('Z', x + 30, gy - 40 - ((t >> 4) % 3) * 4, '#fff', 1, '#000'); }
  }
}
