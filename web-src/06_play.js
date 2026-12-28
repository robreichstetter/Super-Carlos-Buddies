// ================= PLAY SCENE =================
class Play {
  constructor(pi) {
    PS = this; this.pi = pi; this.pd = Game.players[pi];
    const pd = this.pd;
    this.main = genLevel(pd.world, pd.level); this.lv = this.main;
    this.ents = []; this.parts = []; this.pops = []; this.spawnI = 0; this.camX = 0; this.camLock = null; this.camMin = 0;
    this.time = this.lv.time; this.tc = 0; this.freeze = 0; this.shake = 0; this.t = 0; this.bounces = {}; this.hurry = false;
    this.player = new Player(pd);
    const row = this.lv.isWater ? 5 : 13;
    this.player.x = this.lv.deco.some(d => d.type === 'pound') ? 52 : 40; this.player.y = row * T - this.player.h;
    Music.play(this.lv.music, true);
    if (pd.world === 1 && pd.level === 1) this.toast('GET HOME TO MAMA!');
    const rs = pd.respawn;
    if (settings.testMode && rs && rs.w === pd.world && rs.l === pd.level && rs.x > 0) { // test mode: back where you died
      let tx = Math.floor(rs.x / T); while (tx > 2 && (surfaceRow(this.lv, tx) < 0 || (this.lv.isWater && this.lv.water[tx] >= 0))) tx--;
      const row = surfaceRow(this.lv, tx); if (row > 0) { this.player.x = tx * T + 2; this.player.y = row * T - this.player.h; this.camX = clamp(this.player.x - 100, 0, this.lv.w * T - W); }
    }
    if (Game.jumpBoss) { // level select: start right at the boss
      Game.jumpBoss = false;
      if (this.lv.boss) { this.player.x = (this.lv.boss.arenaX - 3) * T; this.camX = clamp(this.player.x - 100, 0, this.lv.w * T - W); this.player.y = 13 * T - this.player.h; }
      else if (this.lv.tavernX) { this.player.x = this.lv.tavernX * T - 40; this.camX = clamp(this.player.x - 100, 0, this.lv.w * T - W); this.player.y = 13 * T - this.player.h; }
    }
  }
  toast(m) { this.toastMsg = { m, life: 150 }; }
  onDeath() { if (this.deadDone) return; this.deadDone = true; this.pd.power = 0; Game.onDeath(); }
  addScore(n, x, y) { this.pd.score += n; if (this.pd.score > Game.top) { Game.top = this.pd.score; } if (x != null) this.pops.push(new Popup(x, y, n)); }
  oneUp(x, y) { this.pd.lives++; this.pops.push(new Popup(x, y, '1UP', '#60ff60')); SFX.howl(this.player.who); this.toast(this.pd.name + ' HOWLS! EXTRA LIFE!'); }
  addBone(x, y) { this.pd.bones++; this.addScore(200); SFX.bone(); if (this.pd.bones >= 100) { this.pd.bones -= 100; this.oneUp(x || this.player.x, (y || this.player.y) - 10); } }
  spawn(sp) {
    if (sp.kind === 'bonepick') return new Item('bonepick', sp.x, sp.row * T + 5);
    return new Enemy(sp);
  }
  update() {
    this.t++;
    const inp = inputs[this.pi], pl = this.player, lv = this.lv;
    if (this.toastMsg && --this.toastMsg.life <= 0) this.toastMsg = null;
    if (inp.pressed.start && !this.cleared && pl.state !== 'dead' && !this.trans && !this.tally) { SFX.pause(); pushOverlay(new PauseMenu(this)); return; }
    if (this.trans) { this.trans.t++; if (this.trans.t === this.trans.mid) this.trans.fn(); if (this.trans.t >= this.trans.end) this.trans = null; return; }
    if (this.freeze > 0) { this.freeze--; return; }
    if (this.shake > 0) this.shake--;
    if (this.tally) { this.doTally(); this.parts.forEach(p => p.update()); return; }
    // spawn
    const spawns = lv.spawns;
    while (this.spawnI < spawns.length && spawns[this.spawnI].x < this.camX + W + 24) { this.ents.push(this.spawn(spawns[this.spawnI])); this.spawnI++; }
    pl.update(inp);
    // note blocks: land on one and boing!
    if (pl.state === 'normal' && pl.onGround) { const nx = Math.floor((pl.x + pl.w / 2) / T), ny = Math.floor((pl.y + pl.h + 1) / T); if (tget(lv, nx, ny) === TL.NOTE) { pl.vy = inp.held.a ? -8.6 : -6.4; pl.onGround = false; pl.jumping = true; this.bounces[ny * lv.w + nx] = 10; SFX.boing(); } }
    if (lv === this.main && pl.state === 'normal' && pl.onGround && !inWaterAt(pl.x + pl.w / 2, pl.y + pl.h)) this.safeX = pl.x;
    this.parts.forEach(p => p.update()); this.parts = this.parts.filter(p => !p.dead);
    this.pops.forEach(p => p.update()); this.pops = this.pops.filter(p => !p.dead);
    if (pl.state === 'dead' || pl.state === 'eat') return;
    if (this.rocket) this.updateRocket();
    for (const e of this.ents) {
      if (e.x > this.camX + W + 64 && !e.isBoss) continue;
      e.update(this.t);
    }
    this.collide(inp);
    this.ents = this.ents.filter(e => !e.dead && !(e.x + (e.w || 0) < this.camX - 80 && !lv.sub && !e.isBoss));
    // trampoline
    if (lv.sub && lv.exitType === 'trampoline' && pl.state === 'normal') { const tr = lv.exits[0]; if (pl.onGround && pl.x + pl.w > tr.x && pl.x < tr.x + tr.w) { pl.vy = -8.6; pl.tramp = true; pl.onGround = false; SFX.boing(); } }
    if (lv.sub && lv.exitType === 'rocket' && pl.state === 'normal' && !this.rocket && overlap(pl, lv.exits[0])) { pl.state = 'rocket'; this.rocket = { y: lv.exits[0].y, vy: 0, t: 0 }; SFX.rocket(); }
    // camera
    if (this.camLock != null) this.camX += clamp(this.camLock - this.camX, -3, 3);
    else if (lv.sub) this.camX = clamp(pl.x + pl.w / 2 - W / 2, 0, lv.w * T - W);
    else { const tg = pl.x + pl.w / 2 - 112; if (tg > this.camX) this.camX = tg; this.camX = clamp(this.camX, this.camMin, lv.w * T - W); }
    // time
    if (!this.cleared && !(lv.boss && lv.boss.beaten)) {
      if (++this.tc >= 24) { this.tc = 0; this.time--; if (this.time === 100) { this.hurry = true; Music.tempo = 1.3; SFX.warn(); this.toast('HURRY UP!'); } if (this.time <= 0) { this.time = 0; pl.die(); } }
    }
    // boss
    const B = lv.boss;
    if (B && !B.spawned && (B.inside || pl.x > (B.arenaX + 1) * T + 6)) this.spawnBoss(B);
    if (this.bossT > 0 && --this.bossT === 0) this.afterBoss();
    // door
    if (lv.doorX && !this.cleared && pl.state === 'normal' && pl.onGround && pl.x + pl.w / 2 >= lv.doorX - 6 && !lv.sub) {
      pl.state = 'enter'; pl.timer = 0; this.cleared = !lv.tavernX; if (!lv.tavernX) { Music.stop(); SFX.clear(); }
    }
  }
  collide(inp) {
    const pl = this.player; if (pl.state === 'dead' || pl.state === 'enter' || pl.state === 'emerge' || pl.state === 'sink' || pl.state === 'rocket') return;
    const wet = inWaterAt(pl.x + pl.w / 2, pl.y + pl.h);
    const balls = this.ents.filter(e => e.isBall);
    for (const e of this.ents) {
      if (e.dead) continue;
      if (e.isEnemy) {
        if (e.state !== 'live') continue;
        for (const b of balls) if (!b.dead && overlap(b, e)) { if (e.vulnerable()) { e.hit('ball'); SFX.kick(); } b.pop(); }
        if (!overlap(pl, e)) continue;
        if (e.d.beh === 'popup' && e.pstate === 'hidden') continue;
        if (pl.star > 0) { if (e.vulnerable()) { e.hit('star'); SFX.kick(); } continue; }
        const fromAbove = pl.vy >= 0 && (pl.prevBottom <= e.y + Math.max(8, e.h * 0.6) || (pl.y + pl.h - e.y) < Math.max(12, pl.vy + 8));
        if (e.stompable && e.vulnerable() && !wet && fromAbove) {
          e.hit('stomp'); pl.vy = inp.held.a ? -6.2 : -4; pl.jumping = inp.held.a; pl.stompT = 10; SFX.stomp(); continue;
        }
        if (pl.stompT > 0) continue;
        pl.hurt();
      } else if (e.isProj) {
        if (overlap(pl, e)) { if (pl.star > 0) { e.dead = true; continue; } pl.hurt(); if (e.kind !== 'spray' && e.kind !== 'wave') e.dead = true; }
      } else if (e.isItem) {
        if (e.emerge > 0 || e.kind === 'bonepop') continue;
        if (overlap(pl, e)) {
          e.dead = true;
          if (e.kind === 'bonepick') this.addBone(e.x, e.y); else pl.powerUp(e.kind);
        }
      } else if (e.isBoss) {
        for (const b of balls) if (!b.dead && overlap(b, e)) { e.hit(0.34); b.pop(); }
        if (!overlap(pl, e) || e.state === 'defeated') continue;
        if (e.state === 'intro') { if (!e.waking) e.waking = true; if (pl.vy > 0) pl.vy = -4; else { pl.x += pl.x < e.x ? -2 : 2; } continue; }
        if (pl.vy >= 0 && (pl.prevBottom <= e.y + 12 || (pl.y + pl.h - e.y) < 16)) { e.hit(1); pl.vy = -6.5; pl.jumping = true; pl.stompT = 16; SFX.stomp(); continue; }
        if (pl.stompT > 0) continue;
        if (pl.star > 0) { e.hit(0.5); pl.vx = -pl.vx; continue; }
        if (e.state === 'fight' || e.state === 'hurt') pl.hurt();
      }
    }
  }
  bumpBlock(tx, ty, pl) {
    const lv = this.lv, id = tget(lv, tx, ty), key = ty * lv.w + tx;
    if (id === TL.PAW) {
      const c = lv.content[key] || 'bone'; tset(lv, tx, ty, TL.USED); this.bounces[key] = 10;
      if (c === 'bone') { this.ents.push(new Item('bonepop', tx * T + 4, ty * T - 8)); this.addBone(tx * T, ty * T); }
      else { const side = (pl.x + pl.w / 2) < tx * T + 8 ? 1 : -1; const it = new Item(c, tx * T + 1, ty * T, true, side); this.ents.unshift(it); SFX.appear(); }
    } else if (id === TL.BRICK) {
      const c = lv.content[key];
      if (c && c.startsWith('bones')) {
        const n = parseInt(c.slice(5)) - 1; this.ents.push(new Item('bonepop', tx * T + 4, ty * T - 8)); this.addBone(tx * T, ty * T); this.bounces[key] = 10;
        if (n <= 0) { tset(lv, tx, ty, TL.USED); delete lv.content[key]; } else lv.content[key] = 'bones' + n;
      } else if (pl.big) {
        tset(lv, tx, ty, 0); SFX.brk(); this.addScore(50);
        for (let i = 0; i < 4; i++) this.parts.push(new Particle(tx * T + 4 + (i % 2) * 8, ty * T + 4 + (i >> 1) * 8, (i % 2 ? 1.5 : -1.5), -4 - (i >> 1) * 2, THEMES[lv.theme].brick, 60, 4, 0.3));
      } else { this.bounces[key] = 10; SFX.bump(); }
    } else if (id === TL.NOTE) { this.bounces[key] = 10; SFX.boing(); }
    else SFX.bump();
    for (const e of this.ents) {
      if (e.isEnemy && e.state === 'live' && e.x + e.w > tx * T && e.x < tx * T + T && Math.abs(e.y + e.h - ty * T) < 5) { e.hit('bump'); SFX.kick(); }
      if (e.isItem && !e.static && e.x + e.w > tx * T && e.x < tx * T + T && Math.abs(e.y + e.h - ty * T) < 5) { e.vy = -4; e.vx = -e.vx || 1; }
    }
  }
  digResult(m, pl) {
    if (m.type === 'under') { pl.state = 'sink'; pl.timer = 34; pl.sinkDest = m.dest; pl.noclip = true; SFX.warp(); this.toast('A SECRET TUNNEL!'); return; }
    if (m.type === 'bones' && m.uses > 0) {
      m.uses--; const n = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) { const it = new Item('bonepop', m.x * T + 8 + i * 6, m.top * T - 10); it.vy = -4 - i; this.ents.push(it); this.addBone(); }
      return;
    }
    if (m.type === 'food') {
      m.type = 'none'; pl.state = 'eat'; pl.timer = 180; pl.food = m.food; pl.vx = 0;
      this.toast(({ burger: 'A CHEESEBURGER!', taco: 'A TACO!', wing: 'A CHICKEN WING!', pizza: 'PIZZA!' })[m.food]); SFX.appear(); return;
    }
    SFX.thud(); burst(m.x * T + 16, m.top * T, '#8a5a2e', 6, 2); this.pops.push(new Popup(m.x * T + 16, m.top * T - 12, '...', '#ddd'));
  }
  enterSub(dest) {
    const pl = this.player;
    this.trans = {
      t: 0, mid: 18, end: 36, fn: () => {
        if (this.lv === this.main) this.mainState = { ents: this.ents, camX: this.camX };
        const sub = dest.kind === 'tavern' ? genTavern() : genSub(this.main, dest);
        if (sub.exitType) lastExitType = sub.exitType;
        this.lv = sub; this.ents = []; this.spawnI = 0; this.camX = 0; this.parts = []; this.camLock = null;
        pl.noclip = false; pl.state = 'normal'; pl.hidden = false; pl.vx = 0; pl.vy = 0;
        if (sub.tavern) { pl.x = T + 4; pl.y = 13 * T - pl.h; pl.dir = 1; }
        else { pl.x = 2 * T + 8; pl.y = 2 * T - pl.h + 2; }
        Music.play(sub.music, true);
        if (sub.tavern) this.toast('THE TAVERN');
      }
    };
  }
  checkSubExit() {
    const lv = this.lv, pl = this.player;
    if (!lv.sub || lv.tavern || this.trans) return;
    const cx = pl.x + pl.w / 2;
    if (pl.y < 3 * T + 4 && cx > lv.exitX0 - 4 && cx < lv.exitX1 + 4) this.exitSub();
  }
  updateRocket() {
    const r = this.rocket; r.t++;
    if (r.t > 40) { r.vy -= 0.15; r.y += r.vy; for (let i = 0; i < 3; i++) this.parts.push(new Particle(this.lv.exits[0].x + 12 + Math.random() * 8, r.y + 40, (Math.random() - 0.5), 2 + Math.random() * 2, Math.random() < 0.5 ? '#ffb020' : '#ff4020', 20, 3, 0)); }
    else if (r.t % 4 === 0) this.parts.push(new Particle(this.lv.exits[0].x + 14, r.y + 40, (Math.random() - 0.5) * 2, -0.5, '#ccc', 30, 3, 0));
    if (r.y < -60) { this.rocket = null; this.exitSub(); }
  }
  exitSub() {
    const pl = this.player, dest = this.lv.returnTo;
    this.trans = {
      t: 0, mid: 18, end: 36, fn: () => {
        this.lv = this.main; const ms = this.mainState;
        const rx = dest.returnX, row = dest.row;
        this.camX = clamp(Math.max(ms.camX, rx * T - 90), 0, this.main.w * T - W);
        this.ents = ms.ents.filter(e => e.x > this.camX - 16);
        while (this.spawnI < 0) this.spawnI = 0;
        this.spawnI = 0; while (this.spawnI < this.main.spawns.length && this.main.spawns[this.spawnI].x < this.camX + W + 24) this.spawnI++;
        this.parts = [];
        pl.x = rx * T + (T - pl.w) / 2; pl.targetY = row * T - pl.h; pl.y = row * T + 2; pl.state = 'emerge'; pl.noclip = true; pl.vx = 0; pl.vy = 0; pl.hidden = false;
        Music.play(this.main.music, true); if (this.hurry) Music.tempo = 1.3;
      }
    };
  }
  spawnBoss(B) {
    B.spawned = true;
    const bx = B.inside ? 11 * T : (B.arenaX + 11) * T;
    const kinds = B.kind === 'rigsbygemma' ? ['rigsby', 'gemma'] : [B.kind];
    this.bosses = kinds.map((k, i) => new Boss(k, bx - i * 56, 13 * T)); this.boss = this.bosses[0];
    this.bosses.forEach(b => this.ents.push(b));
    if (!B.inside) { for (let y = 3; y < 13; y++) tset(this.lv, B.arenaX, y, TL.SOLID); this.camLock = B.arenaX * T; }
    else this.camLock = 0;
    Music.play(B.inside ? 'tavern' : 'boss', true);
  }
  bossBeaten(boss) {
    this.addScore(5000, boss.x + boss.w / 2, boss.y - 10);
    if (this.bosses && this.bosses.some(b => b.state !== 'defeated')) { this.toast(boss.b.name + ' IS TUCKERED OUT! ONE MORE!'); return; }
    if (this.bosses && this.bosses.length > 1) boss = { b: { name: this.bosses.map(b => b.b.name).join(' & ') } };
    this.lv.boss.beaten = true; this.bossT = 150; Music.stop();
    this.toast(boss.b.name + (this.bosses && this.bosses.length > 1 ? ' ARE' : ' IS') + ' ALL TUCKERED OUT!');
    jingle([['C5', 2], ['E5', 2], ['G5', 2], ['C6', 4], ['G5', 2], ['C6', 6]], 260, 'p0.25', 0.1);
    this.ents = this.ents.filter(e => !e.isProj && !(e.isEnemy));
  }
  afterBoss() {
    const B = this.lv.boss;
    if (B.inside) { Game.finalWin(this.player.power); return; }
    for (let y = 3; y < 13; y++) { tset(this.lv, B.wallX, y, 0); this.parts.push(new Particle(B.wallX * T + 8, y * T + 8, (Math.random() - 0.5) * 3, -2 - Math.random() * 2, THEMES[this.lv.theme].solid, 50, 4, 0.3)); }
    SFX.brk(); this.camLock = null; this.camMin = B.arenaX * T; Music.play(this.lv.music, true);
    this.toast('THE WAY HOME IS OPEN!');
  }
  doorReached() {
    const lv = this.lv;
    if (lv.tavernX && !lv.sub) { this.player.state = 'normal'; this.player.hidden = false; this.enterSub({ kind: 'tavern' }); return; }
    if (!this.tally) { this.tally = { phase: 0, wait: 0 }; }
  }
  doTally() {
    const tl = this.tally;
    if (tl.phase === 0) { tl.wait++; if (tl.wait > 60) tl.phase = 1; return; }
    if (tl.phase === 1) {
      if (this.time > 0) { const n = Math.min(this.time, 3); this.time -= n; this.addScore(n * 50); if (this.t % 3 === 0) SFX.tick(); }
      else { tl.phase = 2; tl.wait = 0; }
      return;
    }
    if (++tl.wait > 50) { this.pd.power = this.player.power; setScene(new HouseScene(this.pi, this.main)); }
  }
  // ---------- drawing ----------
  draw() {
    const lv = this.lv, t = this.t;
    let cx = Math.round(this.camX + (this.shake > 0 ? (Math.random() * 4 - 2) : 0));
    drawBG(lv.theme, cx, t);
    const gy = (lv.isWater ? 5 : 13) * T;
    for (const d of lv.deco) if (d.type === 'pound') drawPound(d.x * T - cx, 13 * T); else if (d.type === 'bigblock' || d.type === 'cloudplat') drawBigBlock(d, cx);
    if (lv.houseX) drawHouseFacade(lv.houseX * T - cx, gy, lv.house);
    if (lv.tavernX && !lv.sub) drawTavernFacade(lv.tavernX * T - cx, 13 * T, t);
    if (lv.tavern) this.drawTavernInside(cx, t);
    if (lv.sub && !lv.tavern) this.drawExits(cx, t);
    // emerging items behind tiles
    for (const e of this.ents) if (e.isItem && e.emerge > 0) e.draw(cx, t);
    // tiles
    const th = lv.theme, x0 = Math.max(0, Math.floor(cx / T)), x1 = Math.min(lv.w - 1, x0 + 17);
    const pawFr = [0, 0, 0, 1, 2, 1][(t >> 3) % 6];
    for (let ty = 0; ty < 15; ty++) for (let tx = x0; tx <= x1; tx++) {
      const id = lv.t[ty * lv.w + tx]; if (!id || id === TL.MOUND || id === TL.PROP || id === TL.SEMI) continue;
      let img, key = ty * lv.w + tx, off = 0;
      if (this.bounces[key]) { off = -Math.round(Math.sin((10 - this.bounces[key]) / 10 * Math.PI) * 5); if (--this.bounces[key] <= 0) delete this.bounces[key]; }
      if (id === TL.GROUND) img = tget(lv, tx, ty - 1) === TL.GROUND ? tileImg(th, TL.GROUND, (tx * 7 + ty) % 3) : tileImg(th, 100, 0);
      else if (id === TL.PAW) img = tileImg(th, TL.PAW, pawFr);
      else img = tileImg(th, id, 0);
      g.drawImage(img, tx * T - cx, ty * T + off);
    }
    // mounds
    for (const m of lv.mounds) drawMound(m, cx, lv.isWater);
    for (const d of lv.deco) if (d.type === 'prop') drawProp(d, cx);
    // hydrants
    for (const h of lv.hydrants) {
      const hx = h.x - cx; if (hx < -20 || hx > W + 4) continue;
      drawHydrant(hx, h.y, h.used);
      const pl = this.player;
      if (!h.used && Math.abs(h.x + 8 - (pl.x + pl.w / 2)) < 14 && pl.onGround) text('v', hx + 5, h.y - 10 - ((t >> 3) % 2), '#fff', 1, '#000');
    }
    // rocket
    if (lv.sub && lv.exitType === 'rocket') this.drawRocket(lv.exits[0].x - cx, this.rocket ? this.rocket.y : lv.exits[0].y, t);
    for (const e of this.ents) if (!(e.isItem && e.emerge > 0)) e.draw(cx, t);
    this.player.draw(cx, t);
    // water
    if (lv.isWater) {
      g.fillStyle = 'rgba(30,100,210,0.42)';
      for (let tx = x0; tx <= x1; tx++) if (lv.water[tx] >= 0) g.fillRect(tx * T - cx, lv.surf, T, H - lv.surf);
      for (let tx = x0; tx <= x1; tx++) if (lv.water[tx] >= 0) { for (let i = 0; i < 16; i += 4) R(tx * T - cx + i, lv.surf + Math.round(Math.sin((tx * 16 + i) * 0.2 + t * 0.08)), 3, 1, '#d0f0ff'); }
    }
    this.parts.forEach(p => p.draw(cx)); this.pops.forEach(p => p.draw(cx));
    drawHUD(this.pd, this.time, levelLabel(this.pd.world, this.pd.level));
    if (lv.isWater) { const b = this.player.breath / 10; text('AIR', 16, 26, '#fff', 1, '#000'); R(36, 26, 62, 6, '#000'); R(37, 27, Math.round(60 * b), 4, b > 0.5 ? '#40e0ff' : b > 0.3 ? '#f0e040' : ((t >> 3) % 2 ? '#ff3030' : '#a01010')); }
    if (this.bosses) this.bosses.filter(b => b.state !== 'intro' && b.state !== 'defeated').forEach((b, i) => { const yy = 26 + i * 9; text(b.b.name, 236 - textW(b.b.name) - 56, yy, '#fff', 1, '#000'); R(186, yy, 52, 6, '#000'); R(187, yy + 1, Math.round(50 * Math.max(0, b.hp) / b.maxHp), 4, '#ff4040'); });
    if (this.toastMsg) { const a = this.toastMsg; if (a.life > 20 || (a.life >> 2) % 2) { const w = textW(a.m) + 8; R((W - w) / 2, 40, w, 11, 'rgba(0,0,0,0.6)'); ctext(a.m, 43, '#ffe060'); } }
    if (this.trans) { const tt = this.trans.t, a = tt < 18 ? tt / 18 : 1 - (tt - 18) / 18; g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, W, H); }
  }
  drawRocket(x, y, t) {
    x = Math.round(x); y = Math.round(y);
    R(x + 10, y, 12, 36, '#e8e8e8'); R(x + 12, y - 6, 8, 6, '#e02020'); R(x + 14, y - 9, 4, 3, '#e02020'); R(x + 13, y + 8, 6, 6, '#40a0e0'); R(x + 14, y + 9, 4, 4, '#a0e0ff');
    R(x + 4, y + 26, 6, 10, '#e02020'); R(x + 22, y + 26, 6, 10, '#e02020'); R(x + 12, y + 36, 8, 4, '#555');
    if (this.rocket) { const P = DOGPAL[this.player.who]; R(x + 14, y + 10, 4, 3, P.base); }
    if (!this.rocket) text('GO!', x + 7, y - 20 - ((t >> 4) % 2) * 2, '#fff', 1, '#000');
  }
  drawExits(cx, t) {
    const lv = this.lv; const e = lv.exits[0]; if (!e) return;
    const x = Math.round(e.x - cx);
    // light from the opening
    R(lv.exitX0 - cx, 2 * T, lv.exitX1 - lv.exitX0, 16, 'rgba(255,240,180,0.25)');
    switch (e.type) {
      case 'ladder': for (let y = 2 * T; y < 13 * T; y += 6) R(x + 2, y, 20, 2, '#a07040'); R(x, 2 * T - 8, 3, 11 * T + 8, '#7a5030'); R(x + 21, 2 * T - 8, 3, 11 * T + 8, '#7a5030'); break;
      case 'rope': for (let y = 2 * T - 8; y < 13 * T - 8; y += 4) { R(x + 10 + ((y >> 2) % 2), y, 4, 4, '#c8a060'); R(x + 11 + ((y >> 2) % 2), y + 1, 1, 2, '#8a6a30'); } R(x + 8, 13 * T - 10, 8, 6, '#c8a060'); break;
      case 'fence': R(x - 2, 2 * T, 28, 11 * T, 'rgba(180,180,180,0.25)'); for (let y = 2 * T; y < 13 * T; y += 6) for (let xx = 0; xx < 24; xx += 6) { R(x + xx, y + ((xx / 6) % 2) * 3, 1, 3, '#c0c0c0'); R(x + xx + 3, y + 3 - ((xx / 6) % 2) * 3, 1, 3, '#a0a0a0'); } R(x - 3, 2 * T, 2, 11 * T, '#888'); R(x + 25, 2 * T, 2, 11 * T, '#888'); break;
      case 'pallets': for (let y = 13 * T - 10; y > 2 * T - 10; y -= 10) { R(x - 2, y, 28, 3, '#c09060'); R(x - 2, y + 7, 28, 3, '#c09060'); R(x, y + 3, 4, 4, '#8a6030'); R(x + 10, y + 3, 4, 4, '#8a6030'); R(x + 20, y + 3, 4, 4, '#8a6030'); } break;
      case 'trampoline': { const tx = x - 4; R(tx, 13 * T - 8, 32, 3, '#2a2a2a'); R(tx + 2, 13 * T - 5, 2, 5, '#888'); R(tx + 28, 13 * T - 5, 2, 5, '#888'); R(tx - 1, 13 * T - 9, 34, 2, '#3060e0'); text('BOING', tx + 1, 13 * T - 20 - ((t >> 4) % 2) * 2, '#fff', 1, '#000'); break; }
      case 'stairs': text('EXIT', lv.exitX0 - cx + 6, 3 * T + 4, '#fff', 1, '#000'); text('^', lv.exitX0 - cx + 14, 3 * T + 12 - ((t >> 4) % 2) * 2, '#fff'); break;
    }
    if (['ladder', 'rope', 'fence', 'pallets'].includes(e.type)) text('^ CLIMB', x - 10, 12 * T - ((t >> 4) % 2) * 2, '#fff', 1, '#000');
  }
  drawTavernInside(cx, t) {
    const gy = 13 * T;
    R(16 - cx, 7 * T, 96, 6 * T, '#6a3a1e'); R(16 - cx, 9 * T + 14, 96, 2, '#3a1e0c');
    for (let i = 0; i < 5; i++) { R(24 + i * 18 - cx, gy - 18, 8, 3, '#a02020'); R(27 + i * 18 - cx, gy - 15, 2, 15, '#888'); }
    for (let i = 0; i < 8; i++) R(20 + i * 11 - cx, 5 * T + 6, 4, 10, ['#3a8a3a', '#8a3a1a', '#d0c040', '#3a5a9a'][i % 4]);
    R(16 - cx, 6 * T, 96, 2, '#3a1e0c');
    R(150 - cx, 4 * T, 70, 14, '#1a1a1a'); text("SUE'S", 152 - cx, 4 * T + 4, (t >> 4) % 4 ? '#ff60c0' : '#5a2040'); text('BAR', 188 - cx, 4 * T + 4, (t >> 4) % 4 ? '#40e0ff' : '#204050');
    R(214 - cx, gy - 40, 22, 40, '#c03030'); R(216 - cx, gy - 38, 18, 14, ['#ff60c0', '#ffe040', '#40e0ff'][(t >> 4) % 3]); R(218 - cx, gy - 20, 14, 2, '#f0c040'); R(218 - cx, gy - 14, 14, 2, '#f0c040');
    for (let i = 0; i < 14; i++) R(30 + hash(i * 3) * 190 - cx, gy - 3, 4, 3, '#d8b070');
  }
}
function drawHUD(pd, time, label) {
  text(pd.name, 16, 8, '#fff', 1, '#000'); text(pad(pd.score, 6), 16, 16, '#fff', 1, '#000');
  drawBone(84, 16); text('×' + pad(pd.bones, 2), 94, 16, '#fff', 1, '#000');
  text('WORLD', 140, 8, '#fff', 1, '#000'); text(label, 146, 16, '#fff', 1, '#000');
  text('TIME', 204, 8, '#fff', 1, '#000'); if (settings.testMode) text('TEST', 104, 8, '#80ff80', 1, '#000'); if (time != null) text(pad(time, 3), 208, 16, '#fff', 1, '#000');
}
