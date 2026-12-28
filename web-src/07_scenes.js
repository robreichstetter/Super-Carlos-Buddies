// ================= GAME FLOW & SCENES =================
let scene = null, overlays = [], running = true;
function setScene(s) { scene = s; overlays = []; }
function pushOverlay(o) { overlays.push(o); }
function popOverlay() { overlays.pop(); }
function newPlayer(i) { return { who: i ? 'arlo' : 'carlos', name: i ? 'ARLO' : 'CARLOS', world: 1, level: 1, lives: 3, score: 0, bones: 0, power: 0, over: false }; }
const Game = {
  players: [], cur: 0, num: 1, top: store.get('top', 0),
  saveTop() { store.set('top', Game.top); },
  start(n) { this.num = n; this.players = [newPlayer(0)]; if (n === 2) this.players.push(newPlayer(1)); this.cur = 0; goIntro(); },
  otherAlive() { if (this.num < 2) return null; const o = 1 - this.cur; return this.players[o].over ? null : o; },
  onDeath() {
    const pd = this.players[this.cur]; pd.power = 0; this.saveTop();
    if (settings.testMode) { // test mode: unlimited lives, restart right where you were
      if (PS && PS.main) pd.respawn = { w: pd.world, l: pd.level, x: PS.safeX || 0 };
      goIntro(); return;
    }
    pd.lives--;
    if (pd.lives <= 0) { pd.over = true; setScene(new GameOverScene(pd)); }
    else { const o = this.otherAlive(); if (o != null) this.cur = o; goIntro(); }
  },
  afterGameOver() { const o = this.otherAlive(); if (o != null) { this.cur = o; goIntro(); } else { this.saveTop(); setScene(new TitleScene()); } },
  levelDone() { const pd = this.players[this.cur]; pd.respawn = null; pd.level++; if (pd.level > 6) { pd.world++; pd.level = 1; } this.saveTop(); goIntro(); },
  finalWin() { this.saveTop(); setScene(new EndingScene(this.players[this.cur])); },
  snapshot() { return { date: Date.now(), num: this.num, cur: this.cur, players: JSON.parse(JSON.stringify(this.players)) }; },
  load(s) { this.num = s.num; this.cur = s.cur; this.players = JSON.parse(JSON.stringify(s.players)); goIntro(); },
};
function goIntro() { setScene(new IntroScene(Game.cur)); }
function getSlots() { const s = store.get('slots', null); return Array.isArray(s) && s.length === 10 ? s : new Array(10).fill(null); }
function fmtDate(ms) { const d = new Date(ms); return pad(d.getMonth() + 1, 2) + '/' + pad(d.getDate(), 2) + ' ' + pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2); }

// ---------- generic list menu (overlay) ----------
class ListMenu {
  constructor(title, items, opts) { this.title = title; this.items = items; this.sel = 0; this.o = opts || {}; this.t = 0; }
  update() {
    this.t++; const m = menuIn.pressed;
    if (m.up) { this.sel = (this.sel + this.items.length - 1) % this.items.length; SFX.blip(); }
    if (m.down) { this.sel = (this.sel + 1) % this.items.length; SFX.blip(); }
    if (m.ok && this.t > 5) { const it = this.items[this.sel]; if (it.fn) { SFX.select(); it.fn(); } }
    else if (m.back && this.t > 5) { SFX.blip(); if (this.o.back) this.o.back(); else popOverlay(); }
  }
  draw() {
    const n = this.items.length, lh = this.o.lh || 12, bw = this.o.w || 180, bh = 30 + n * lh, bx = (W - bw) / 2, by = Math.max(20, (H - bh) / 2);
    R(bx - 2, by - 2, bw + 4, bh + 4, '#fff'); R(bx, by, bw, bh, '#101830');
    ctext(this.title, by + 8, '#ffe060');
    this.items.forEach((it, i) => {
      const y = by + 24 + i * lh, c = it.dim ? '#888' : (i === this.sel ? '#fff' : '#b0c0e0');
      if (i === this.sel) drawPaw(bx + 4, y - 5, (this.t >> 3) % 2 ? '#f8b800' : '#fff0a0');
      text(it.label, bx + 22, y, c);
    });
  }
}
class Toast { constructor(msg, life) { this.msg = msg; this.life = life || 90; } update() { if (--this.life <= 0 || (this.life < 70 && (menuIn.pressed.ok || menuIn.pressed.back))) popOverlay(); } draw() { const w = textW(this.msg) + 16; R((W - w) / 2 - 2, 104, w + 4, 26, '#fff'); R((W - w) / 2, 106, w, 22, '#102040'); ctext(this.msg, 114, '#ffe060'); } }

class PauseMenu extends ListMenu {
  constructor(play) {
    super('PAUSED', [
      { label: 'CONTINUE', fn: () => this.close() },
      { label: 'SAVE GAME', fn: () => pushOverlay(new SlotMenu('save')) },
      { label: 'CONTROLLER SETUP', fn: () => pushOverlay(new ControlsScene(true)) },
      { label: 'HELP', fn: () => pushOverlay(new HelpScene(true)) },
      { label: 'QUIT TO TITLE', fn: () => pushOverlay(new ListMenu('QUIT TO TITLE?', [{ label: 'NO', fn: () => popOverlay() }, { label: 'YES', fn: () => { Game.saveTop(); setScene(new TitleScene()); } }], { w: 140 })) },
      { label: 'EXIT GAME', fn: () => pushOverlay(exitConfirm()) },
    ], { w: 170 });
    this.play = play; if (AC) musicGain.gain.value = 0;
  }
  close() { popOverlay(); applyVolumes(); }
  update() { if ((inputs[this.play.pi].pressed.start || menuIn.pressed.back) && this.t > 5) { this.t++; this.close(); return; } super.update(); }
  draw() { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 0, W, H); super.draw(); }
}
// override back for pause
PauseMenu.prototype.constructor = PauseMenu;

class SlotMenu {
  constructor(mode) { this.mode = mode; this.sel = 0; this.t = 0; this.slots = getSlots(); }
  update() {
    this.t++; const m = menuIn.pressed;
    if (m.up) { this.sel = (this.sel + 10) % 11; SFX.blip(); }
    if (m.down) { this.sel = (this.sel + 1) % 11; SFX.blip(); }
    if (m.back && this.t > 5) { popOverlay(); return; }
    if (m.ok && this.t > 5) {
      if (this.sel === 10) { popOverlay(); return; }
      if (this.mode === 'save') {
        const doSave = () => { this.slots[this.sel] = Game.snapshot(); store.set('slots', this.slots); SFX.oneup(); pushOverlay(new Toast('SAVED TO SLOT ' + (this.sel + 1) + '!')); };
        if (this.slots[this.sel]) pushOverlay(new ListMenu('OVERWRITE SLOT ' + (this.sel + 1) + '?', [{ label: 'NO', fn: () => popOverlay() }, { label: 'YES', fn: () => { popOverlay(); doSave(); } }], { w: 160 }));
        else doSave();
      } else {
        const s = this.slots[this.sel]; if (!s) { SFX.bump(); return; }
        SFX.select(); Game.load(s);
      }
    }
    if (this.mode === 'load' && menuIn.pressed.left && this.slots[this.sel] && this.sel < 10) {
      pushOverlay(new ListMenu('DELETE SLOT ' + (this.sel + 1) + '?', [{ label: 'NO', fn: () => popOverlay() }, { label: 'YES', fn: () => { this.slots[this.sel] = null; store.set('slots', this.slots); popOverlay(); } }], { w: 160 }));
    }
  }
  draw() {
    R(0, 0, W, H, '#0a1020');
    ctext(this.mode === 'save' ? 'SAVE GAME - PICK A SLOT' : 'CONTINUE A SAVED GAME', 10, '#ffe060');
    for (let i = 0; i < 11; i++) {
      const y = 28 + i * 16, sel = i === this.sel;
      if (sel) R(6, y - 4, W - 12, 14, '#24345a');
      if (i === 10) { text('BACK', 24, y, sel ? '#fff' : '#b0c0e0'); continue; }
      const s = this.slots[i];
      text(pad(i + 1, 2), 12, y, '#ffe060');
      if (!s) { text('- EMPTY -', 34, y, '#667'); continue; }
      const p0 = s.players[s.cur] || s.players[0];
      const names = s.players.map(p => p.name[0] + ':' + levelLabel(p.world, p.level)).join(' ');
      text(names, 34, y, sel ? '#fff' : '#c8d0e8'); text(pad(p0.score, 6), 150, y, '#c8d0e8'); text(fmtDate(s.date), 192, y + 0, '#8890a8');
    }
    text(this.mode === 'load' ? 'A: LOAD   B: BACK   LEFT: DELETE' : 'A: SAVE   B: BACK', 12, 214, '#8890a8');
    text('LOADING RESTARTS THE SAVED LEVEL', 12, 224, '#8890a8');
  }
}
function exitConfirm() { return new ListMenu('EXIT THE GAME?', [{ label: 'NO, KEEP PLAYING', fn: () => popOverlay() }, { label: 'YES, EXIT', fn: () => exitGame() }], { w: 160 }); }
function exitGame() {
  Game.saveTop(); Music.stop();
  setScene(new ByeScene());
  setTimeout(() => {
    try { if (window.Android && window.Android.exitGame) { window.Android.exitGame(); return; } } catch (e) { }
    try { if (AC) AC.close(); } catch (e) { }
    try { window.close(); } catch (e) { }
  }, 600);
}
class ByeScene { constructor() { this.t = 0; } update() { this.t++; if (this.t > 60) running = false; } draw() { R(0, 0, W, H, '#000'); ctext('THANKS FOR PLAYING!', 100, '#ffe060', 1); ctext('SUPER CARLOS BUDDIES', 116, '#fff'); ctext('YOU CAN CLOSE THIS WINDOW NOW.', 140, '#888'); } }

// ---------- title ----------
class TitleScene {
  constructor() {
    this.sel = 0; this.t = 0; Music.play('title', true);
    this.items = ['1 PLAYER GAME', '2 PLAYER GAME', 'CONTINUE SAVED GAME', 'LEVEL SELECT', 'CONTROLLER SETUP', 'HELP', 'CHECK FOR UPDATES', 'EXIT GAME'];
  }
  update() {
    this.t++; const m = menuIn.pressed;
    const n = this.items.length;
    if (m.up) { this.sel = (this.sel + n - 1) % n; SFX.blip(); }
    if (m.down) { this.sel = (this.sel + 1) % n; SFX.blip(); }
    if ((m.ok) && this.t > 10) {
      SFX.select();
      switch (this.sel) {
        case 0: Game.start(1); break; case 1: Game.start(2); break;
        case 2: pushOverlay(new SlotMenu('load')); break; case 3: pushOverlay(new LevelSelect()); break;
        case 4: pushOverlay(new ControlsScene(false)); break; case 5: pushOverlay(new HelpScene(false)); break;
        case 6: pushOverlay(new UpdateScene()); break; case 7: pushOverlay(exitConfirm()); break;
      }
    }
  }
  draw() {
    const t = this.t;
    R(0, 0, W, H, '#5c94fc');
    cloud(30, 20, 1); cloud(180, 14, 0); cloud(120, 6, 0);
    hill(30, 208, 34, '#00a800', true); hill(200, 208, 22, '#00a800', true);
    // bushes
    const bush = (x, n) => { for (let i = 0; i < n; i++) { R(x + i * 14, 198, 18, 10, '#80d010'); R(x + 3 + i * 14, 193, 12, 6, '#80d010'); } };
    bush(110, 3); bush(226, 2);
    // ground bricks
    for (let x = 0; x < W; x += 16) for (let y = 208; y < H; y += 16) { R(x, y, 16, 16, '#c84c0c'); R(x, y, 16, 1, '#fcbcb0'); R(x, y + 7, 16, 1, '#000'); R(x + 7, y, 1, 7, '#000'); R(x + 15, y + 8, 1, 8, '#000'); R(x, y + 15, 16, 1, '#000'); }
    drawHUD({ name: 'CARLOS', score: 0, bones: 0 }, null, '1-1');
    // board
    R(20, 32, 216, 84, '#000'); R(22, 30, 212, 82, '#c84c0c'); R(22, 30, 212, 2, '#fcbcb0'); R(22, 30, 2, 82, '#fcbcb0');
    for (const [bx, by] of [[26, 34], [228, 34], [26, 106], [228, 106]]) R(bx, by, 2, 2, '#fcbcb0');
    ctext('SUPER', 38, '#fcd8a8', 2, '#000');
    ctext('CARLOS', 54, '#fcd8a8', 3, '#000');
    ctext('BUDDIES', 76, '#fcd8a8', 3, '#000');
    ctext('THE LONG WAY HOME', 98, '#000');
    text('@2026 A SPOOF', 152, 116, '#fcd8a8', 1, '#000');
    this.items.forEach((it, i) => { const y = 124 + i * 9; text(it, 84, y, i === this.sel ? '#ffffff' : '#ffe8c8', 1, '#000'); if (i === this.sel) drawPaw(66, y - 7, (t >> 3) % 2 ? '#fff' : '#f8b800'); });
    text('TOP- ' + pad(Game.top, 6), 26, 116, '#fff', 1, '#000');
    drawDog(14, 208 - 14 * 1.4, { who: 'carlos', sc: 1.4, pose: (t >> 6) % 3 === 2 ? 'sit' : 'stand', collar: '#fff', tongue: (t >> 4) % 2 ? 2 : 0 });
    drawDog(42, 208 - 14 * 1.4, { who: 'arlo', sc: 1.4, pose: (t >> 6) % 4 === 1 ? 'sit' : 'stand', collar: '#fff', flip: false, tongue: (t >> 5) % 2 ? 2 : 0 });
    if (!soundReady() && (t >> 5) % 2) ctext('PRESS ANY KEY / TAP FOR SOUND', 228, '#fff', 1, '#000');
  }
}

// ---------- controls ----------
class ControlsScene {
  constructor(fromPause) { this.sel = 0; this.pl = 0; this.t = 0; this.listen = null; this.fromPause = fromPause; }
  rows() {
    const r = [{ k: 'player' }]; ACTIONS.forEach(a => r.push({ k: 'act', a }));
    r.push({ k: 'shared' }, { k: 'touch' }, { k: 'music' }, { k: 'sfx' }, { k: 'test' }, { k: 'reset' }, { k: 'back' }); return r;
  }
  update() {
    this.t++;
    if (this.listen) {
      this.listen.t++;
      // gamepad capture
      const pd = padFor(this.pl);
      if (pd && this.listen.t > 10) {
        let code = null;
        pd.buttons.forEach((b, i) => { if ((b.pressed || b.value > 0.6) && !this.listen.base.has('b' + i)) code = code || 'b' + i; });
        pd.axes.forEach((v, i) => { if (Math.abs(v) > 0.7) code = code || ('a' + i + (v > 0 ? '+' : '-')); });
        if (code) { settings.pads[this.pl][this.listen.a] = code; this.finishListen(); }
      }
      if (this.listen && this.listen.t > 600) { rebindCb = null; this.listen = null; }
      return;
    }
    const m = menuIn.pressed, rows = this.rows();
    if (m.up) { this.sel = (this.sel + rows.length - 1) % rows.length; SFX.blip(); }
    if (m.down) { this.sel = (this.sel + 1) % rows.length; SFX.blip(); }
    if (m.back && this.t > 5) { popOverlay(); saveSettings(); return; }
    const row = rows[this.sel];
    if ((m.left || m.right) && row.k === 'player') { this.pl = 1 - this.pl; SFX.blip(); }
    if (m.ok && this.t > 5 || ((m.left || m.right) && row.k !== 'player' && row.k !== 'act')) {
      switch (row.k) {
        case 'player': this.pl = 1 - this.pl; break;
        case 'act': {
          const pd = padFor(this.pl); const base = new Set(); if (pd) pd.buttons.forEach((b, i) => { if (b.pressed) base.add('b' + i); });
          this.listen = { a: row.a, t: 0, base };
          rebindCb = (type, code) => { if (type === 'key') { settings.keys[this.pl][row.a] = code; this.finishListen(); } };
          break;
        }
        case 'shared': settings.shared = !settings.shared; break;
        case 'touch': settings.touch = { auto: 'on', on: 'off', off: 'auto' }[settings.touch || 'auto']; Touch.apply(); break;
        case 'music': settings.music = !settings.music; applyVolumes(); break;
        case 'sfx': settings.sfx = !settings.sfx; applyVolumes(); break;
        case 'test': audioUnlock(); setTimeout(() => { SFX.growBarks(); jingle([['C5', 2], ['E5', 2], ['G5', 2], ['C6', 4]], 240, 'p0.25', 0.12); }, 80); break;
        case 'reset': settings.keys = JSON.parse(JSON.stringify(DEFAULT_KEYS)); settings.pads = [Object.assign({}, DEFAULT_PAD), Object.assign({}, DEFAULT_PAD)]; SFX.select(); break;
        case 'back': popOverlay(); saveSettings(); return;
      }
      SFX.blip(); saveSettings();
    }
  }
  finishListen() { this.listen = null; rebindCb = null; saveSettings(); SFX.select(); for (const k of ['up', 'down', 'left', 'right', 'ok', 'back']) { menuIn.held[k] = true; } keysDown.clear(); }
  draw() {
    R(0, 0, W, H, '#0a1020');
    ctext('CONTROLLER SETUP', 8, '#ffe060');
    const rows = this.rows();
    rows.forEach((r, i) => {
      const y = 20 + i * 11, sel = i === this.sel, c = sel ? '#fff' : '#b0c0e0';
      if (sel) R(4, y - 3, W - 8, 10, '#24345a');
      if (r.k === 'player') { text('PLAYER: < ' + (this.pl + 1) + ' ' + (this.pl ? 'ARLO' : 'CARLOS') + ' >', 10, y, c); text('KEY', 150, y, '#8890a8'); text('PAD', 206, y, '#8890a8'); }
      else if (r.k === 'act') { text(ACTION_NAMES[r.a], 10, y, c); text(keyLabel(settings.keys[this.pl][r.a]), 150, y, c); text(padLabel(settings.pads[this.pl][r.a]), 206, y, c); }
      else if (r.k === 'shared') text('P2 ALSO USES P1 CONTROLS: ' + (settings.shared ? 'ON' : 'OFF'), 10, y, c);
      else if (r.k === 'touch') text('ON-SCREEN TOUCH CONTROLS: ' + (settings.touch || 'auto').toUpperCase(), 10, y, c);
      else if (r.k === 'music') text('MUSIC: ' + (settings.music ? 'ON' : 'OFF'), 10, y, c);
      else if (r.k === 'sfx') text('SOUND FX: ' + (settings.sfx ? 'ON' : 'OFF'), 10, y, c);
      else if (r.k === 'test') text('TEST SOUND   (AUDIO: ' + (AC ? AC.state : 'NOT STARTED').toUpperCase() + ')', 10, y, c);
      else if (r.k === 'reset') text('RESET TO DEFAULTS', 10, y, c);
      else text('BACK', 10, y, c);
    });
    text('SELECT AN ACTION, THEN PRESS THE NEW', 10, 208, '#8890a8'); text('KEY OR GAMEPAD BUTTON. B / ESC = BACK', 10, 217, '#8890a8');
    text('TOUCH AUTO = ON FOR PHONES/TABLETS, OFF ON TV', 4, 228, '#8890a8');
    if (this.listen) { R(30, 90, 196, 50, '#fff'); R(32, 92, 192, 46, '#102040'); ctext('PRESS A KEY OR BUTTON FOR', 102, '#fff'); ctext(ACTION_NAMES[this.listen.a], 114, '#ffe060'); ctext('(PLAYER ' + (this.pl + 1) + ')', 126, '#8890a8'); }
  }
}

// ---------- help ----------
const HELP_PAGES = [
  ['THE STORY', "CARLOS THE DARK GRAY FRENCH BULLDOG AND HIS BUDDY ARLO THE BRINDLE BOSTON TERRIER GOT SCOOPED UP AND HAULED TO THE CITY DOG POUND!\n\nBREAK OUT AND MAKE IT ALL THE WAY HOME TO YOUR HUMAN MAMA - THROUGH THE BIG CITY, THE WOODS, THE FIELDS, THE FARM, DOWN THE RIVER AND THROUGH A SMALL TOWN.\n\n6 WORLDS OF 6 LEVELS. A BOSS DOG GUARDS THE END OF EVERY WORLD... THEN ONE LAST STRETCH DOWN THE STREET PAST THE TAVERN."],
  ['CONTROLS', "D-PAD / ARROWS: MOVE\nA (KEY X): JUMP - HOLD FOR HIGHER\nB (KEY Z): HOLD TO RUN. TAP TO THROW TENNIS BALLS WHEN YOU HAVE THE CHUCKER\nDOWN: PEE ON A HYDRANT, DIG ON A DIRT MOUND, ENTER AN UNDERWATER PIPE\nUP: CLIMB LADDERS, ROPES, FENCES, PALLETS\nSTART (ENTER/ESC): PAUSE, SAVE, OPTIONS\nFIRE TV REMOTE: FAST FORWARD = JUMP, PLAY/PAUSE = RUN + THROW, BACK = PAUSE\n\nPHONES AND TABLETS GET ON-SCREEN BUTTONS. TV BOXES START WITHOUT THEM - USE A GAMEPAD. CHANGE IT ALL IN CONTROLLER SETUP."],
  ['POWER-UPS', "HIT PAW BLOCKS FROM BELOW.\n\nBACON: GROW BIG. YOUR COLLAR FLASHES BLUE AND YOU BARK HIGH-MID-LOW. GET HURT AND YOU SHRINK (LOW-MID-HIGH).\n\nCHUCKER (FROM WORLD 3): GROW AND CARRY A BALL LAUNCHER. COLLAR GLOWS BRIGHT BLUE. TAP B TO FLING BLUE TENNIS BALLS.\n\nSQUIRREL (FROM WORLD 3): CHASE IT DOWN! IT RIDES ON YOUR BACK - 10 SECONDS OF INVINCIBILITY. RAINBOW COLLAR... WHEN IT FLASHES RED, TIME IS ALMOST UP."],
  ['HYDRANTS AND DIGGING', "STOP AT A FIRE HYDRANT AND PRESS DOWN TO PEE ON IT FOR 500 POINTS. ABOUT 1 IN 10 HYDRANTS GIVES A 1UP - LISTEN FOR THE HOWL!\n\nDIRT MOUNDS: STAND ON TOP AND PRESS DOWN TO DIG. MOST ARE EMPTY. SOME HIDE BONES. A FEW HIDE A SNACK - BURGER, TACO, WING OR PIZZA! SOME ARE SECRET TUNNELS.\n\nLEAVE A TUNNEL BY STAIRS, LADDER, ROPE, FENCE, PALLETS, TRAMPOLINE... OR IF YOU ARE LUCKY, A ROCKET.\n\n100 BONES = 1UP."],
  ['WATER', "WORLD 5 AND LEVEL 6-1 HAVE WATER.\n\nYOU DOGGY PADDLE AT THE SURFACE. HOLD DOWN TO DIVE. TAP A TO PADDLE UP. PRESS A AT THE SURFACE TO HOP OUT ONTO LAND.\n\nWATCH THE AIR METER AT THE TOP: ONLY 10 SECONDS UNDERWATER!\n\nGREEN PIPES ON THE BOTTOM LEAD TO SAFE AIR POCKETS. STAND ON ONE AND PRESS DOWN."],
  ['ZOOMIES!', "EVERY LEVEL ENDS AT A HOUSE. RUN INSIDE!\n\nHOLD B AND RUN BACK AND FORTH TO FILL THE ZOOMIES BAR. THEN RUN PAST THE DOG TOY TO LEAP ONTO THE COUCH: 1000 TO 9000 POINTS.\n\nWHEN THE BAR HITS 100% IT HOLDS FOR A MOMENT - CROSS THE TOY THEN FOR A PERFECT 10000!\n\nGO OVER 100% AND YOU RUN OUT OF STEAM... AND FLOP DOWN IN FRONT OF THE COUCH. AWKWARD."],
  ['ENEMIES', "8 CAT BREEDS ON EVERY LEVEL: RAGDOLL (EASY), PERSIAN, BRITISH SHORTHAIR, SIAMESE, MAINE COON, ABYSSINIAN, BENGAL AND THE NASTY SPHYNX.\n\nW1 CITY: RATS, ROACHES, NINJA TURTLES, KIDS ON BIKES\nW2 WOODS: SNAKES, OWLS, COYOTES, BADGERS, BEARS\nW3 FIELDS: RABBITS, PHEASANTS, DEER, DNR, HUNTERS\nW4 FARM: CHICKENS, GOATS, COWS, HORSES, COWBOYS\nW5 RIVER: OTTERS, FISH, LINES, FRANKIE, ERIN, EAGLES, ANIMAL CONTROL\nW6 TOWN: RACCOONS, MOLES, WOODCHUCKS, NEIGHBORS, PIZZA KIDS, AND 4 COURIERS"],
  ['THE COURIERS', "ALL-BROWN COURIER (BROWN HAT): TOSSES SMALL BOXES.\n\nWHITE + BLUE COURIER: TOUGHER, THROWS BIG BOXES.\n\nBLUE VEST + SHORTS DRIVER: EVEN TOUGHER, CHUCKS CELL PHONES.\n\nRED, WHITE + BLUE MAIL CARRIER (WHITE HAT): THE TOUGHEST. PEPPER SPRAY! STAY BACK.\n\nJUMP ON ENEMIES TO STOP THEM. BIG ONES TAKE MORE THAN ONE HIT."],
  ['BOSS DOGS', "W1 PEACHES - PITBULL, DEEP GROWL\nW2 SMOKEY - GOOFY BOXER, BOOF!\nW3 KOA - GIANT NEWFOUNDLAND (NAPPING)\nW4 RIGSBY + GEMMA - BOSTON TERRIERS (BOTH AT ONCE!)\nW5 HECTOR - YAPPY CHIHUAHUA IN A PONCHO\nW6 MORTY - BIG FAT BULLDOG (DO NOT WAKE)\nFINAL - SUE, CATTLE DOG AT THE TAVERN\n\nJUMP ON THEIR HEADS OR PELT THEM WITH TENNIS BALLS UNTIL THEY ARE ALL TUCKERED OUT."],
  ['SAVING AND 2 PLAYERS', "PRESS START IN A LEVEL, THEN SAVE GAME. THERE ARE 10 SAVE SLOTS. PICK CONTINUE SAVED GAME ON THE TITLE SCREEN TO RESUME. LOADING RESTARTS THE LEVEL YOU SAVED IN.\n\nTEST MODE (IN LEVEL SELECT): UNLIMITED LIVES, AND YOU RESTART RIGHT WHERE YOU DIED.\n\n2 PLAYER GAME: CARLOS AND ARLO TAKE TURNS LIKE THE CLASSICS - WHEN ONE LOSES A LIFE, THE OTHER PLAYS.\n\nEXIT GAME ON THE TITLE OR PAUSE MENU SHUTS THE GAME DOWN."],
];
class HelpScene {
  constructor() { this.pg = 0; this.t = 0; }
  update() {
    this.t++; const m = menuIn.pressed;
    if (m.right || (m.ok && this.t > 5)) { if (this.pg < HELP_PAGES.length - 1) { this.pg++; SFX.blip(); } else if (m.ok) { popOverlay(); } }
    if (m.left && this.pg > 0) { this.pg--; SFX.blip(); }
    if (m.back && this.t > 5) popOverlay();
  }
  draw() {
    R(0, 0, W, H, '#0a1020');
    const [title, body] = HELP_PAGES[this.pg];
    ctext('HELP - ' + title, 8, '#ffe060');
    R(8, 18, W - 16, 1, '#344');
    wrapText(body, 40).forEach((ln, i) => text(ln, 8, 26 + i * 8, '#e0e8ff'));
    ctext('< ' + (this.pg + 1) + '/' + HELP_PAGES.length + ' >   B: BACK', 226, '#8890a8');
  }
}

// ---------- intro / game over ----------
class IntroScene {
  constructor(pi) { this.pi = pi; this.t = 0; this.pd = Game.players[pi]; Music.stop(); }
  update() { this.t++; if (this.t > 150 || (this.t > 30 && (menuIn.pressed.ok))) setScene(new Play(this.pi)); }
  draw() {
    const pd = this.pd; R(0, 0, W, H, '#000');
    drawHUD(pd, null, levelLabel(pd.world, pd.level));
    if (pd.world >= 7) ctext('THE HOME STRETCH', 76, '#fff', 1); else ctext('WORLD ' + pd.world + '-' + pd.level, 76, '#fff', 2);
    ctext(LEVEL_SUBTITLES[Math.min(7, pd.world)][Math.min(5, pd.level - 1)] || '', 98, '#ffe060');
    ctext(THEMES[WORLD_THEME[Math.min(7, pd.world)]].name, 110, '#8890a8');
    drawDog(96, 126, { who: pd.who, sc: 1.4, pose: 'stand', collar: '#fff', tongue: (this.t >> 4) % 2 ? 2 : 0 });
    text(settings.testMode ? 'TEST MODE' : '×  ' + pd.lives, 130, 138, settings.testMode ? '#80ff80' : '#fff');
    ctext(pd.name, 166, pd.who === 'carlos' ? '#ff9090' : '#ffb060');
  }
}
class GameOverScene {
  constructor(pd) { this.pd = pd; this.t = 0; SFX.gameover(); }
  update() { this.t++; if (this.t > 260 || (this.t > 60 && menuIn.pressed.ok)) Game.afterGameOver(); }
  draw() { R(0, 0, W, H, '#000'); drawHUD(this.pd, null, levelLabel(this.pd.world, this.pd.level)); ctext('GAME OVER', 100, '#fff', 2); if (Game.num > 1) ctext(this.pd.name, 124, '#ffe060'); }
}

// ---------- house / zoomies ----------
class HouseScene {
  constructor(pi, lv) {
    this.pi = pi; this.pd = Game.players[pi]; this.t = 0; this.lv = lv;
    const rng = RNG(lv.seed * 3 + 17), I = INTERIORS[Math.min(6, Math.max(1, lv.world))];
    this.d = {
      I, wall: rng.pick(I.wall), wallC: rng.pick(I.wallC), floor: rng.pick(I.floor), rug: rng.pick(I.rug), sofa: rng.pick(I.couch), plant: rng.pick(I.plant), deco: rng.pick(I.deco),
      pillows: [rng.pick(I.pillows), rng.pick(I.pillows)], toy: rng.pick(['ball', 'rope', 'hedgehog', 'duck', 'bone', 'frisbee']), plantSide: rng.chance(0.5)
    };
    this.FY = 204; this.toyX = 150;
    const cw = rng.pick([70, 76, 80]);
    this.couch = { x: 248 - cw, w: cw };
    this.x = 24; this.vx = 0; this.dir = 1; this.bar = 0; this.state = 'play'; this.anim = 0; this.score = 0;
    this.big = this.pd.power > 0; this.sc = 2;
    Music.play('zoomies', true);
  }
  get inp() { return inputs[this.pi]; }
  update() {
    this.t++; this.anim++;
    const inp = this.inp;
    if (this.state === 'play') {
      const run = inp.held.b; let ax = (inp.held.right ? 1 : 0) - (inp.held.left ? 1 : 0);
      const max = run ? 3.0 : 1.2;
      if (ax) { this.vx += ax * (Math.sign(this.vx) === -ax ? 0.35 : run ? 0.18 : 0.1); this.dir = ax; } else { this.vx *= 0.85; if (Math.abs(this.vx) < 0.05) this.vx = 0; }
      if (Math.abs(this.vx) > max) this.vx = Math.sign(this.vx) * Math.max(max, Math.abs(this.vx) - 0.25);
      const px = this.x; this.x += this.vx;
      if (this.x < 14) { this.x = 14; this.vx = 0; }
      const fast = Math.abs(this.vx) > 2.2 && run;
      if (fast) this.bar += 0.6; else if (run && Math.abs(this.vx) > 0.3) this.bar = Math.max(0, this.bar - 0.25); else this.bar = Math.max(0, this.bar - 0.6);
      if (fast && this.anim % 8 === 0) SFX.tick();
      if (this.bar >= 100) { this.bar = 100; if (fast) this.hold = (this.hold || 0) + 1; } else this.hold = 0;
      if (this.hold > 45) { this.bar = 101; this.state = 'oops'; this.st = 0; Music.stop(); SFX.bark(500, 0.15); this.score = 500; this.pd.score += 500; return; }
      if (px < this.toyX && this.x >= this.toyX) {
        const perfect = this.bar >= 100;
        this.score = perfect ? 10000 : Math.min(9000, Math.round((1000 + this.bar / 100 * 8000) / 100) * 100);
        this.perfect = perfect; this.pd.score += this.score; if (this.pd.score > Game.top) Game.top = this.pd.score;
        this.state = 'jump'; this.st = 0; this.jx0 = this.x; this.armR = Math.random() < 0.5; this.seatX = this.couch.x + this.couch.w / 2; Music.stop();
        jingle(perfect ? [['C6', 1], ['E6', 1], ['G6', 1], ['C7', 3], ['G6', 1], ['C7', 6]] : [['C5', 2], ['E5', 2], ['G5', 2], ['C6', 4]], 300, 'p0.25', 0.1);
      }
      if (this.x > this.toyX + 6) this.x = this.toyX + 6;
      return;
    }
    if (this.state === 'jump') { // arc onto couch
      this.st++; const k = Math.min(1, this.st / 30);
      this.x = lerp(this.jx0, this.seatX, k); this.yOff = -Math.sin(k * Math.PI) * 40 - k * (this.FY - this.seatY());
      if (k >= 1) { this.state = 'walkseat'; this.st = 0; this.dir = this.armR ? 1 : -1; }
      return;
    }
    if (this.state === 'walkseat') {
      const tx = this.armR ? this.couch.x + this.couch.w - 30 : this.couch.x + 30;
      this.x += Math.sign(tx - this.x) * 0.8; this.yOff = -(this.FY - this.seatY());
      if (Math.abs(tx - this.x) < 1) { this.state = 'cuddle'; this.st = 0; SFX.pant(5); }
      return;
    }
    if (this.state === 'cuddle') { this.st++; if (this.st === 160) SFX.pant(2); if (this.st > 300 || (this.st > 90 && menuIn.pressed.ok)) Game.levelDone(); return; }
    if (this.state === 'oops') {
      this.st++;
      if (this.st < 40) { this.vx *= 0.9; this.x += this.vx; if (this.x > this.toyX + 6) this.x = this.toyX + 6; return; }
      const tx = this.couch.x + 6;
      if (!this.posed) { this.dir = 1; this.x += 0.5; if (this.x >= tx) { this.posed = rngPose(); this.st2 = 0; } else return; }
      this.st2++;
      if (this.posed === 'sit') { if (this.st2 === 40) SFX.lick(); if (this.st2 === 100) SFX.yawn(); }
      else if (this.st2 === 60) SFX.yawn();
      if (this.st2 > 280 || (this.st2 > 90 && menuIn.pressed.ok)) Game.levelDone();
      return;
    }
  }
  seatY() { return this.FY - 22; }
  drawRoom() {
    const d = this.d, FY = this.FY, wc = d.wallC, t = this.t;
    // walls
    R(0, 0, W, FY - 20, wc);
    if (d.wall === 'brick') { for (let y = 0; y < FY - 20; y += 6) { R(0, y + 5, W, 1, shade(wc)); for (let x = ((y / 6) % 2) * 8; x < W; x += 16) R(x, y, 1, 5, shade(wc)); } }
    else if (d.wall === 'logs') { for (let y = 0; y < FY - 20; y += 10) { R(0, y, W, 9, wc); R(0, y + 7, W, 3, shade(wc)); R(0, y + 1, W, 1, lighten(wc)); } }
    else if (d.wall === 'floral') { for (let y = 6; y < FY - 26; y += 14) for (let x = (y / 14) % 2 ? 7 : 0; x < W; x += 14) { R(x + 1, y, 2, 2, '#e08080'); R(x, y + 1, 4, 1, '#e08080'); R(x + 1, y + 3, 1, 3, '#80a060'); } }
    else if (d.wall === 'shiplap') { for (let y = 4; y < FY - 20; y += 8) R(0, y, W, 1, shade(wc)); }
    else if (d.wall === 'barnwood') { for (let x = 0; x < W; x += 14) { R(x, 0, 1, FY - 20, shade(shade(wc))); R(x + 4, 20 + (x * 7) % 60, 1, 6, shade(wc)); } }
    else if (d.wall === 'damask') { for (let y = 8; y < FY - 26; y += 18) for (let x = (y / 18) % 2 ? 9 : 0; x < W; x += 18) { R(x + 3, y, 2, 6, shade(wc)); R(x + 1, y + 2, 6, 2, shade(wc)); } }
    R(0, FY - 24, W, 6, d.wall === 'logs' ? '#5a3a1a' : '#f4f4f0'); R(0, FY - 24, W, 1, '#c8c8c0');
    // floor
    const fl = { concrete: ['#9a9a98', '#8a8a88'], darkwood: ['#5a3a22', '#3a2412'], plank: ['#9a6a3a', '#6a4020'], oak: ['#c89a60', '#a87a40'], barn: ['#8a6a4a', '#5a4028'], whitewash: ['#e0dcd0', '#c4beb0'], carpet: ['#b8ac9c', '#a89c8c'] }[d.floor];
    R(0, FY - 18, W, H - FY + 18, fl[0]);
    if (d.floor === 'concrete') { for (let x = 0; x < W; x += 48) R(x, FY - 18, 1, H, fl[1]); R(0, FY + 14, W, 1, fl[1]); }
    else if (d.floor === 'carpet') for (let i = 0; i < 90; i++) R(hash(i) * W, FY - 18 + hash(i + 99) * 52, 1, 1, fl[1]);
    else for (let y = FY - 18; y < H; y += 7) { R(0, y, W, 1, fl[1]); for (let x = (y * 13) % 48; x < W; x += 48) R(x, y, 1, 7, fl[1]); }
    // rug
    const rx = 44, ry = FY - 8, rw = 150, rh = 22;
    if (d.I.rugPat === 'cowhide') { R(rx + 6, ry, rw - 12, rh, '#f4f0e8'); R(rx, ry + 4, rw, rh - 8, '#f4f0e8'); R(rx + 20, ry + 3, 30, 10, '#3a2a1a'); R(rx + 70, ry + 8, 24, 12, '#3a2a1a'); R(rx + 110, ry + 2, 18, 9, '#3a2a1a'); }
    else if (d.I.rugPat === 'bear') { R(rx + 20, ry, rw - 40, rh, d.rug); R(rx + 4, ry + 4, 20, 14, d.rug); R(rx + rw - 24, ry + 3, 22, 16, d.rug); R(rx + rw - 10, ry + 7, 4, 3, '#111'); R(rx + rw - 18, ry + 1, 5, 3, d.rug); }
    else if (d.I.rugPat === 'braided') { for (let i = 0; i < 4; i++) R(rx + i * 4, ry + i * 3, rw - i * 8, rh - i * 6, i % 2 ? '#c89050' : d.rug); }
    else if (d.I.rugPat === 'stripes') { R(rx, ry, rw, rh, '#f4f4f0'); for (let i = 0; i < rh; i += 6) R(rx, ry + i, rw, 3, d.rug); }
    else if (d.I.rugPat === 'persian') { R(rx, ry, rw, rh, d.rug); R(rx + 3, ry + 3, rw - 6, rh - 6, shade(d.rug)); R(rx + 6, ry + 6, rw - 12, rh - 12, '#d0a050'); R(rx + rw / 2 - 10, ry + 8, 20, 6, d.rug); }
    else { R(rx, ry, rw, rh, d.rug); for (let i = 0; i < rw; i += 12) R(rx + i, ry + ((i / 12) % 2) * 10, 6, 6, shade(d.rug)); }
    // door (matches the style)
    const D = d.I.door, dx = 4, dy = FY - 72;
    R(dx - 2, dy - 2, 34, 56, shade(D.c));
    R(dx, dy, 30, 54, D.c);
    if (D.style === 'steel') { R(dx + 8, dy + 8, 14, 14, '#9ad0f0'); R(dx + 2, dy + 28, 26, 1, shade(D.c)); R(dx + 24, dy + 30, 4, 2, '#ccc'); }
    else if (D.style === 'plank') { for (let i = 6; i < 30; i += 6) R(dx + i, dy, 1, 54, shade(D.c)); R(dx, dy + 10, 30, 3, '#333'); R(dx, dy + 40, 30, 3, '#333'); R(dx + 24, dy + 26, 3, 3, '#222'); }
    else if (D.style === 'farm') { R(dx + 4, dy + 4, 22, 18, '#9ad0f0'); R(dx + 14, dy + 4, 2, 18, D.c); R(dx + 4, dy + 12, 22, 2, D.c); R(dx + 4, dy + 26, 22, 24, shade(D.c)); R(dx + 25, dy + 28, 3, 3, '#c0a040'); }
    else if (D.style === 'barn') { R(dx, dy, 30, 54, D.c); R(dx + 2, dy + 2, 26, 50, D.c); R(dx + 2, dy + 2, 26, 2, '#f4f0e8'); R(dx + 2, dy + 50, 26, 2, '#f4f0e8'); for (let i = 0; i < 24; i++) { R(dx + 3 + i, dy + 4 + i * 2, 2, 2, '#f4f0e8'); R(dx + 26 - i, dy + 4 + i * 2, 2, 2, '#f4f0e8'); } R(dx - 4, dy - 6, 40, 3, '#333'); }
    else if (D.style === 'porthole') { R(dx + 8, dy + 8, 14, 14, '#c0a040'); R(dx + 10, dy + 10, 10, 10, '#9ad0f0'); R(dx + 24, dy + 30, 3, 3, '#c0a040'); }
    else { R(dx + 4, dy + 4, 9, 18, shade(D.c)); R(dx + 17, dy + 4, 9, 18, shade(D.c)); R(dx + 4, dy + 28, 9, 20, shade(D.c)); R(dx + 17, dy + 28, 9, 20, shade(D.c)); R(dx + 25, dy + 26, 3, 3, '#c0a040'); }
    // wall decor
    const dc = d.deco, ax = 64; g.save(); g.translate(0, 34);
    if (dc === 'cityview') { R(ax, 34, 60, 46, '#333'); R(ax + 2, 36, 56, 42, '#30406a'); for (let i = 0; i < 6; i++) { const bh = 12 + ((i * 37) % 22); R(ax + 2 + i * 9, 78 - bh, 8, bh, '#1a2440'); R(ax + 4 + i * 9, 80 - bh, 2, 2, '#f0e090'); } R(ax + 29, 36, 2, 42, '#333'); }
    else if (dc === 'abstract') { R(ax + 4, 40, 44, 34, '#fafafa'); R(ax + 8, 44, 16, 16, '#e05030'); R(ax + 24, 52, 20, 18, '#3060c0'); R(ax + 14, 60, 10, 10, '#f0c020'); }
    else if (dc === 'antlers') { R(ax + 20, 50, 16, 10, '#6a4a2a'); R(ax + 10, 36, 3, 16, '#e8dcc0'); R(ax + 6, 40, 6, 2, '#e8dcc0'); R(ax + 43, 36, 3, 16, '#e8dcc0'); R(ax + 44, 40, 6, 2, '#e8dcc0'); R(ax + 13, 48, 8, 2, '#e8dcc0'); R(ax + 35, 48, 8, 2, '#e8dcc0'); }
    else if (dc === 'fireplace') { R(ax, FY - 34 - 62, 56, 42, '#8a8a88'); R(ax + 8, FY - 34 - 48, 40, 28, '#1a1a1a'); R(ax + 14, FY - 34 - 30, 28, 6, '#6a3a1a'); R(ax + 18, FY - 34 - 40 + ((t >> 3) % 2), 8, 10, '#f08020'); R(ax + 28, FY - 34 - 38 - ((t >> 3) % 2), 8, 8, '#f0c020'); R(ax - 4, FY - 34 - 66, 64, 4, '#5a3a1a'); }
    else if (dc === 'sunflowerart') { R(ax + 6, 40, 40, 32, '#7a5a3a'); R(ax + 9, 43, 34, 26, '#a8d0f0'); R(ax + 9, 60, 34, 9, '#7ab050'); R(ax + 20, 48, 10, 10, '#f0c020'); R(ax + 23, 51, 4, 4, '#6a3a1a'); }
    else if (dc === 'quilt') { for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) R(ax + 4 + i * 9, 38 + j * 9, 9, 9, ['#c05050', '#f0e0b0', '#6a8a4a', '#e0b030'][(i + j) % 4]); }
    else if (dc === 'horseshoe') { R(ax + 20, 44, 14, 3, '#888'); R(ax + 20, 44, 3, 16, '#888'); R(ax + 31, 44, 3, 16, '#888'); R(ax + 4, 70, 50, 3, '#6a4a2a'); }
    else if (dc === 'cowboyhat') { R(ax + 26, 40, 3, 4, '#555'); R(ax + 14, 50, 28, 3, '#8a5a2a'); R(ax + 19, 42, 18, 9, '#8a5a2a'); R(ax + 19, 48, 18, 2, '#3a2412'); }
    else if (dc === 'lifering') { R(ax + 14, 40, 26, 26, '#f4f4f4'); R(ax + 20, 46, 14, 14, d.wallC); R(ax + 14, 50, 6, 6, '#e04030'); R(ax + 34, 50, 6, 6, '#e04030'); R(ax + 24, 40, 6, 6, '#e04030'); R(ax + 24, 60, 6, 6, '#e04030'); }
    else if (dc === 'oars') { R(ax + 10, 36, 3, 40, '#a87a4a'); R(ax + 8, 66, 7, 14, '#a87a4a'); R(ax + 30, 36, 3, 40, '#a87a4a'); R(ax + 28, 66, 7, 14, '#a87a4a'); R(ax + 6, 50, 32, 2, '#c8a060'); }
    else if (dc === 'photos') { [[0, 40, '#e8d8c0'], [20, 46, '#c8d8e8'], [40, 38, '#e8c8c8'], [12, 62, '#d8e8c8']].forEach(([a, b, c]) => { R(ax + a, b, 16, 14, '#3a2a1a'); R(ax + a + 2, b + 2, 12, 10, c); R(ax + a + 6, b + 5, 4, 4, '#a87a5a'); }); }
    else { R(ax + 18, 40, 24, 24, '#3a2a1a'); R(ax + 20, 42, 20, 20, '#fff'); R(ax + 29, 44, 2, 9, '#000'); R(ax + 29, 51, 7, 2, '#000'); }
    g.restore();
    // plant (theme-specific)
    drawPlant(d.plant, d.plantSide ? 124 : 54, FY - 18 + 16);
    this.drawCouch();
    this.drawToy();
  }
  drawCouch() { drawSofa(this.couch.x, this.FY, this.couch.w, this.d.sofa, this.d.pillows); }
  drawToy() {
    const x = this.toyX, y = this.FY - 6, k = this.d.toy;
    if (k === 'ball') { R(x - 3, y - 1, 7, 7, '#c8e040'); R(x - 2, y, 1, 5, '#fff'); }
    else if (k === 'rope') { R(x - 8, y + 2, 16, 3, '#e04040'); R(x - 4, y + 2, 4, 3, '#4060e0'); R(x - 10, y, 3, 6, '#f0f0f0'); R(x + 7, y, 3, 6, '#f0f0f0'); }
    else if (k === 'hedgehog') { R(x - 5, y, 10, 6, '#c89048'); for (let i = 0; i < 5; i++) R(x - 5 + i * 2, y - 2, 1, 2, '#8a5a20'); R(x + 4, y + 2, 2, 2, '#111'); }
    else if (k === 'duck') { R(x - 5, y, 10, 6, '#f0d020'); R(x + 2, y - 4, 5, 5, '#f0d020'); R(x + 7, y - 2, 3, 2, '#f08020'); R(x + 4, y - 3, 1, 1, '#111'); }
    else if (k === 'bone') drawBone(x - 4, y + 1);
    else { R(x - 7, y + 3, 14, 3, '#30a0e0'); R(x - 5, y + 2, 10, 1, '#60c0ff'); }
  }
  draw() {
    const t = this.t, FY = this.FY;
    this.drawRoom();
    const pd = this.pd, sc = this.sc, collar = (this.state === 'play' && Math.abs(this.vx) > 2.2) ? ['#ffe020', '#ff2020', '#2080ff', '#ff8020'][(t >> 2) % 4] : pd.power === 2 ? '#40b0ff' : '#fff';
    let pose = 'stand', frame = 0, extra = {};
    const y = FY - 14 * sc + (this.yOff || 0);
    if (this.state === 'play') { if (Math.abs(this.vx) > 0.2) { pose = 'run'; frame = Math.floor(this.anim * (0.12 + Math.abs(this.vx) * 0.09)); } extra.tongue = Math.abs(this.vx) > 2 ? 3 : 0; }
    else if (this.state === 'jump') pose = 'jump';
    else if (this.state === 'walkseat') { pose = 'run'; frame = this.anim >> 3; }
    else if (this.state === 'cuddle') { pose = 'cuddle'; extra.tongue = (t >> 3) % 2 ? 3 : 1; extra.mouthOpen = true; }
    else if (this.state === 'oops') {
      if (!this.posed) { pose = this.st < 40 ? 'skid' : 'run'; frame = this.anim >> 4; }
      else { pose = this.posed; if (pose === 'sit') { extra.tongue = this.st2 > 40 && this.st2 < 60 ? ((this.st2 >> 2) % 2 ? 2 : 0) : 0; extra.mouthOpen = this.st2 > 100 && this.st2 < 150; extra.eyesClosed = this.st2 > 100 && this.st2 < 150; } else { extra.eyesClosed = this.st2 > 60; extra.mouthOpen = this.st2 > 60 && this.st2 < 100; } }
    }
    const flip = this.state === 'cuddle' ? !this.armR : this.dir < 0;
    drawDog(Math.round(this.x - 9 * sc), Math.round(y), Object.assign({ who: pd.who, sc, pose, frame, flip, collar }, extra));
    // HUD
    drawHUD(pd, null, levelLabel(pd.world, pd.level));
    if (this.state === 'play') {
      const bx = 48, by = 32, bw = 160;
      R(bx - 2, by - 2, bw + 4, 12, '#000'); const f = clamp(this.bar / 100, 0, 1);
      R(bx, by, Math.round(bw * f), 8, f >= 1 ? ((t >> 1) % 2 ? '#fff' : '#ffe020') : f > 0.8 ? '#f08020' : f > 0.5 ? '#e0e020' : '#40d040');
      R(bx + bw - 3, by - 3, 1, 14, '#fff');
      text(Math.floor(this.bar) + '%', bx + bw + 6, by + 1, '#fff', 1, '#000'); if (this.bar >= 100) ctext('NOW! RUN PAST THE TOY!', by + 12, (t >> 2) % 2 ? '#ffffff' : '#ffe020', 1, '#000');
      if (Math.abs(this.vx) > 2.2 && (t >> 3) % 2 && this.bar < 100) ctext('ZOOMIES!', 46, '#ffe020', 2, '#c02020');
      if (t < 300) { R(14, 66, 228, 22, 'rgba(0,0,0,0.6)'); ctext('HOLD B + RUN BACK AND FORTH!', 70, '#fff'); ctext('RUN PAST THE TOY AT 100% FOR 10000!', 79, '#ffe060'); }
    } else if (this.state === 'cuddle' || this.state === 'walkseat' || this.state === 'jump') {
      ctext(this.perfect ? 'PERFECT ZOOMIES!' : 'COUCH TIME!', 40, this.perfect ? '#ffe020' : '#fff', 2, '#000');
      ctext('+' + this.score, 62, '#fff', 1, '#000');
      if (this.state === 'cuddle') for (let i = 0; i < 3; i++) text('♥', this.x - 10 + i * 10, FY - 60 - ((t + i * 20) % 40) / 2, '#ff60a0');
    } else if (this.state === 'oops') {
      ctext('OOPS! TOO MANY ZOOMIES', 40, '#ff8080', 1, '#000'); ctext('+500', 52, '#fff', 1, '#000');
      if (!this.posed && this.st < 60) text('?!', this.x - 4, FY - 52, '#fff', 1, '#000');
      if (this.posed && this.st2 > 60 && this.st2 < 140 && this.posed !== 'sit') text('YAWN', this.x + 10, FY - 44, '#fff', 1, '#000');
    }
  }
}
function rngPose() { return ['curl', 'sploot', 'stretch', 'sit', 'sit'][Math.floor(Math.random() * 5)]; }

// ---------- mama ----------
function drawMama(x, y, who, pose, t, flip) {
  const C = who === 'carlos'
    ? { skin: '#f6d8c0', hair: '#4a2a14', eye: '#2a9a4a', top: '#4cbb17', topD: '#3a9a10', pants: '#3a5a9a', pantsD: '#2a4a80', shoe: '#2a9a4a', sole: '#c8955a', style: 'long' }
    : { skin: '#f0caa8', hair: '#b89a5a', eye: '#4a6a8a', top: '#f07a20', topD: '#c85a10', pants: '#6b6b3a', pantsD: '#55552a', shoe: '#5a3a1a', sole: '#3a2410', style: 'pony' };
  sb(x, y, 16, flip, 2);
  const kneel = pose !== 'stand';
  if (!kneel) { p(4, 16, 3, 9, C.pants); p(8, 16, 3, 9, C.pantsD); p(3, 24, 4, 2, C.shoe); p(8, 24, 4, 2, C.shoe); p(3, 25, 4, 1, C.sole); p(8, 25, 4, 1, C.sole); }
  else { p(3, 20, 8, 3, C.pants); p(9, 20, 3, 6, C.pantsD); p(2, 20, 2, 6, C.pants); p(1, 25, 4, 1, C.sole); p(0, 24, 4, 1, C.shoe); p(9, 25, 4, 1, C.sole); p(9, 24, 4, 1, C.shoe); }
  const oy = kneel ? 4 : 0;
  p(3, 8 + oy, 9, 9, C.top); p(3, 8 + oy, 9, 1, C.topD); p(5, 8 + oy, 4, 1, C.topD); // crewneck
  p(4, 1 + oy, 7, 7, C.skin); p(9, 3 + oy, 1, 1, C.eye); p(8, 6 + oy, 2, 1, '#c05050');
  if (who === 'carlos') { p(7, 4 + oy, 1, 1, '#d8a080'); p(10, 5 + oy, 1, 1, '#d8a080'); }
  if (C.style === 'long') { p(3, 0 + oy, 8, 2, C.hair); p(2, 1 + oy, 3, 12, C.hair); p(4, 2 + oy, 1, 2, C.hair); }
  else { p(4, 0 + oy, 7, 2, C.hair); p(4, 2 + oy, 1, 2, C.hair); p(2, 1 + oy, 2, 2, C.hair); p(1, 3 + oy, 2, 6, C.hair); p(2, 2 + oy, 1, 1, '#2a6a2a'); }
  if (pose === 'arms') { p(10, 10 + oy, 6, 2, C.top); p(16, 10 + oy, 1, 2, C.skin); p(10, 13 + oy, 6, 2, C.top); p(16, 13 + oy, 1, 2, C.skin); }
  else if (pose === 'hold') { p(9, 12 + oy, 5, 2, C.top); p(13, 9 + oy, 2, 5, C.skin); }
  else { p(2, 9 + oy, 2, 7, C.topD); p(11, 9 + oy, 2, 7, C.top); p(11, 16 + oy, 2, 2, C.skin); }
}
// ---------- ending ----------
class EndingScene {
  constructor(pd) { this.pd = pd; this.t = 0; this.x = 20; this.y = 0; this.cam = 0; this.phase = 'run'; this.st = 0; Music.play('ending', true); this.houseX = 700; }
  update() {
    this.t++;
    const porchX = this.houseX + 40, mamaX = this.houseX + 84;
    if (this.phase === 'run') {
      this.x += 1.6;
      if (this.x > this.houseX - 30 && this.x < porchX) this.y = 0;
      if (this.x >= porchX - 30 && this.x < porchX) this.y = -Math.min(16, (this.x - (porchX - 30)) / 30 * 16);
      if (this.x >= porchX) this.y = -16;
      if (this.x >= mamaX - 40) { this.phase = 'jump'; this.st = 0; this.jx = this.x; SFX.bark(900, 0.2); SFX.bark(800, 0.2, 0.2); }
    } else if (this.phase === 'jump') {
      this.st++; const k = Math.min(1, this.st / 30);
      this.x = lerp(this.jx, mamaX - 10, k); this.y = -16 - Math.sin(k * Math.PI) * 30 - k * 20;
      if (k >= 1) { this.phase = 'hug'; this.st = 0; SFX.pant(6); }
    } else if (this.phase === 'hug') { this.st++; if (this.st % 360 === 200) SFX.pant(3); if (this.st > 120 && menuIn.pressed.ok) { Game.saveTop(); setScene(new TitleScene()); } }
    this.cam = clamp(this.x - 100, 0, this.houseX + 200 - W);
  }
  draw() {
    const t = this.t, cx = Math.round(this.cam), GY = 196;
    R(0, 0, W, H, '#8ac8f8'); for (let i = 0; i < 5; i++) R(0, 120 + i * 10, W, 10, ['#a8d8f8', '#c0e0f0', '#d8e8e0', '#e8ecd0', '#f0f0c8'][i]);
    cloud(40 - cx * 0.1, 30, 1); cloud(170 - cx * 0.1, 50, 0);
    // neighbor houses
    for (let i = 0; i < 6; i++) { const hx = i * 120 - cx * 0.6; if (hx > W || hx < -80) continue; R(hx, GY - 50, 60, 50, ['#e8d8a8', '#a8c8e8', '#f0b8a8', '#c8e0b0', '#f8f8f8', '#d8b8e0'][i]); for (let k = 0; k < 14; k += 2) R(hx - 4 + k, GY - 50 - k, 68 - k * 2, 2, '#5a3a3a'); R(hx + 24, GY - 22, 12, 22, '#6a3a2a'); }
    // ground: grass + sidewalk + street
    R(0, GY, W, 6, '#5ab03a'); R(0, GY + 6, W, 10, '#c8c8c0'); R(0, GY + 16, W, H - GY - 16, '#4a4a50'); for (let x = -(cx % 40); x < W; x += 40) R(x, GY + 28, 20, 2, '#f0e040');
    // mama's house
    const hx = this.houseX - cx;
    R(hx + 20, GY - 90, 150, 90, '#f4f0e0'); for (let y = GY - 86; y < GY; y += 6) R(hx + 20, y, 150, 1, '#d8d4c4');
    for (let i = 0; i < 40; i += 2) R(hx + 10 + i, GY - 90 - i, 170 - i * 2, 2, '#3a5a3a');
    R(hx + 110, GY - 70, 24, 54, this.phase === 'run' ? '#2a6a3a' : '#1a1a1a'); R(hx + 130, GY - 44, 2, 2, '#f8d030');
    R(hx + 36, GY - 70, 30, 26, '#fff'); R(hx + 39, GY - 67, 24, 20, '#8ac8f0'); R(hx + 140, GY - 70, 26, 26, '#fff'); R(hx + 143, GY - 67, 20, 20, '#8ac8f0');
    R(hx + 30, GY - 16, 140, 16, '#a07050'); R(hx + 30, GY - 16, 140, 2, '#c89068'); R(hx + 22, GY - 8, 8, 8, '#a07050'); R(hx + 14, GY - 4, 8, 4, '#a07050');
    R(hx + 40, GY - 60, 3, 44, '#fff'); R(hx + 160, GY - 60, 3, 44, '#fff');
    for (let i = -60; i < 0; i += 6) if (i < -30 || i > -14) { R(hx + i, GY - 14, 4, 14, '#fff'); R(hx + i + 1, GY - 16, 2, 2, '#fff'); }
    R(hx - 60, GY - 10, 60, 2, '#fff');
    text('HOME', hx + 108, GY - 82, '#3a5a3a');
    R(hx - 20, GY - 22, 2, 22, '#6a4a2a'); R(hx - 24, GY - 28, 12, 7, '#2a2a2a');
    // mama
    const mamaX = this.houseX + 84 - cx;
    const pose = this.phase === 'run' ? (this.x > this.houseX - 140 ? 'arms' : 'stand') : this.phase === 'jump' ? 'arms' : 'hold';
    if (this.phase !== 'run' || this.x > this.houseX - 140) drawMama(mamaX, GY - 16 - 52, this.pd.who, pose, t, true);
    // dog
    const sc = 1.6;
    if (this.phase === 'hug') {
      drawDog(Math.round(mamaX - 18), Math.round(GY - 16 - 46), { who: this.pd.who, sc, pose: 'jump', flip: false, collar: '#fff', tongue: (t >> 3) % 2 ? 3 : 1, mouthOpen: true });
      drawMama(mamaX, GY - 16 - 52, this.pd.who, 'hold', t, true);
      for (let i = 0; i < 4; i++) text('♥', mamaX - 10 + i * 12, GY - 90 - ((t + i * 15) % 60) / 2, '#ff60a0');
    } else {
      drawDog(Math.round(this.x - cx - 9 * sc), Math.round(GY + this.y - 14 * sc), { who: this.pd.who, sc, pose: this.phase === 'jump' ? 'jump' : 'run', frame: this.t >> 2, collar: '#fff', tongue: 3 });
    }
    if (this.phase === 'hug' && this.st > 40) {
      R(0, 10, W, 58, 'rgba(0,0,0,0.55)');
      ctext(this.pd.name + ' MADE IT HOME!', 16, '#ffe060', 1);
      ctext('BACK IN MAMA\'S ARMS. GOOD BOY!', 28, '#fff');
      ctext('FINAL SCORE ' + pad(this.pd.score, 6), 40, '#fff');
      ctext('THANKS FOR PLAYING SUPER CARLOS BUDDIES', 52, '#8ce0ff');
      if (this.st > 120 && (t >> 4) % 2) ctext('PRESS START', 226, '#fff', 1, '#000');
    }
  }
}

// ---------- level select ----------
class LevelSelect {
  constructor() { this.w = 1; this.l = 1; this.boss = false; this.np = 1; this.sel = 0; this.t = 0; }
  rows() { return ['world', 'level', 'boss', 'players', 'test', 'start', 'back']; }
  update() {
    this.t++; const m = menuIn.pressed, rows = this.rows(), r = rows[this.sel];
    if (m.up) { this.sel = (this.sel + rows.length - 1) % rows.length; SFX.blip(); }
    if (m.down) { this.sel = (this.sel + 1) % rows.length; SFX.blip(); }
    if (m.back && this.t > 5) { popOverlay(); return; }
    const d = m.right ? 1 : m.left ? -1 : 0;
    if (d) {
      if (r === 'world') { this.w = (this.w + d + 6) % 7 + 1; if (this.w === 7) this.l = 1; }
      if (r === 'level' && this.w < 7) this.l = (this.l + d + 5) % 6 + 1;
      if (r === 'boss') this.boss = !this.boss;
      if (r === 'players') this.np = 3 - this.np;
      if (r === 'test') { settings.testMode = !settings.testMode; saveSettings(); }
      SFX.blip();
    }
    if (m.ok && this.t > 5) {
      if (r === 'start') { SFX.select(); Game.start(this.np); Game.players.forEach(pd => { pd.world = this.w; pd.level = this.w >= 7 ? 1 : this.l; }); Game.jumpBoss = this.boss && (this.w >= 7 || this.l === 6); goIntro(); }
      else if (r === 'back') popOverlay();
      else if (r === 'boss') this.boss = !this.boss;
      else if (r === 'players') this.np = 3 - this.np;
      else if (r === 'test') { settings.testMode = !settings.testMode; saveSettings(); }
    }
  }
  draw() {
    R(0, 0, W, H, '#0a1020'); ctext('LEVEL SELECT', 14, '#ffe060', 2);
    const bossLvl = this.w >= 7 || this.l === 6;
    const lab = {
      world: 'WORLD:  < ' + (this.w >= 7 ? 'FINAL' : this.w) + ' >   ' + THEMES[WORLD_THEME[this.w]].name,
      level: 'LEVEL:  < ' + (this.w >= 7 ? '-' : this.l) + ' >   ' + (LEVEL_SUBTITLES[this.w][this.w >= 7 ? 0 : this.l - 1] || ''),
      boss: 'START AT: ' + (this.boss ? (bossLvl ? 'THE BOSS FIGHT' : 'BOSS (ONLY ON X-6/FINAL)') : 'BEGINNING OF LEVEL'),
      players: 'PLAYERS: ' + this.np, test: 'TEST MODE (UNLIMITED LIVES): ' + (settings.testMode ? 'ON' : 'OFF'), start: 'START!', back: 'BACK'
    };
    this.rows().forEach((r, i) => { const y = 46 + i * 17, sel = i === this.sel; if (sel) R(8, y - 4, W - 16, 13, '#24345a'); text(lab[r], 16, y, sel ? '#fff' : '#b0c0e0'); });
    const bk = BOSS_BY_WORLD[this.w];
    if (bossLvl) ctext('BOSS: ' + (bk === 'rigsbygemma' ? 'RIGSBY & GEMMA' : BOSSES[bk].name), 172, '#ff9090');
    if (settings.testMode) ctext('TEST MODE: NO GAME OVERS. YOU RESTART WHERE YOU DIED.', 186, '#80ff80');
    ctext('LEFT/RIGHT TO CHANGE  -  A TO START', 210, '#8890a8');
  }
}
// ---------- updates ----------
const UPDATE_APK = 'https://raw.githubusercontent.com/robreichstetter/Super-Carlos-Buddies/main/super-carlos-buddies.apk';
const UPDATE_INFO = 'https://raw.githubusercontent.com/robreichstetter/Super-Carlos-Buddies/main/version.json';
const WEB_VERSION = '3.0';
function appVersion() { try { if (window.Android && Android.getVersionCode) return { code: Android.getVersionCode(), name: Android.getVersionName() }; } catch (e) { } return { code: 0, name: WEB_VERSION + ' (BROWSER)' }; }
class UpdateScene {
  constructor() { this.t = 0; this.sel = 0; this.status = 'CHECKING FOR UPDATES...'; this.remote = null; this.check(); }
  check() {
    const v = appVersion(); this.cur = v;
    fetch(UPDATE_INFO + '?t=' + Date.now(), { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => {
      this.remote = j;
      if (v.code && j.versionCode) this.status = j.versionCode > v.code ? 'NEW VERSION ' + (j.versionName || j.versionCode) + ' IS READY!' : 'YOU HAVE THE LATEST VERSION.';
      else this.status = 'LATEST ON GITHUB: ' + (j.versionName || j.versionCode || '?');
    }).catch(() => { this.status = "COULDN'T READ VERSION INFO. YOU CAN STILL DOWNLOAD THE LATEST."; });
  }
  items() { return ['DOWNLOAD + INSTALL LATEST', 'CHECK AGAIN', 'BACK']; }
  update() {
    this.t++; const m = menuIn.pressed, n = this.items().length;
    if (m.up) { this.sel = (this.sel + n - 1) % n; SFX.blip(); }
    if (m.down) { this.sel = (this.sel + 1) % n; SFX.blip(); }
    if (m.back && this.t > 5) { popOverlay(); return; }
    if (m.ok && this.t > 5) {
      SFX.select();
      if (this.sel === 0) {
        try { if (window.Android && Android.downloadUpdate) { Android.downloadUpdate(UPDATE_APK); this.status = 'DOWNLOADING... THE INSTALLER WILL OPEN WHEN IT FINISHES.'; return; } } catch (e) { }
        try { window.open(UPDATE_APK, '_blank'); } catch (e) { location.href = UPDATE_APK; }
        this.status = 'DOWNLOAD STARTED IN YOUR BROWSER.';
      } else if (this.sel === 1) { this.status = 'CHECKING FOR UPDATES...'; this.check(); }
      else popOverlay();
    }
    if (window.Android && Android.updateStatus && this.t % 30 === 0) { try { const st = Android.updateStatus(); if (st) this.status = st; } catch (e) { } }
  }
  draw() {
    R(0, 0, W, H, '#0a1020'); ctext('CHECK FOR UPDATES', 14, '#ffe060', 1);
    ctext('THIS VERSION: ' + this.cur.name, 36, '#c8d0e8');
    wrapText(this.status, 38).forEach((ln, i) => ctext(ln, 60 + i * 10, '#ffffff'));
    this.items().forEach((it, i) => { const y = 120 + i * 16, sel = i === this.sel; if (sel) R(30, y - 4, 196, 13, '#24345a'); ctext(it, y, sel ? '#fff' : '#b0c0e0'); });
    ctext('UPDATES COME FROM GITHUB:', 186, '#8890a8'); ctext('ROBREICHSTETTER/SUPER-CARLOS-BUDDIES', 196, '#8890a8');
    ctext('ANDROID WILL ASK TO ALLOW THE INSTALL.', 214, '#8890a8');
  }
}
