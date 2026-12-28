// ================= TOUCH CONTROLS =================
const touchState = { up: false, down: false, left: false, right: false, a: false, b: false, start: false, select: false };
const Touch = {
  isTV() {
    try { if (window.Android && window.Android.isTV && window.Android.isTV()) return true; } catch (e) { }
    return /\b(TV|AFT[A-Z]*|BRAVIA|SMART-TV|SmartTV|GoogleTV|Android TV|CrKey|AppleTV|Tizen|Web0S|webOS|NetCast|Roku|Silk.*AFT)\b/i.test(navigator.userAgent);
  },
  isTouch() { return (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window; },
  visible: false,
  apply() {
    const mode = settings.touch || 'auto';
    const on = mode === 'on' || (mode === 'auto' && this.isTouch() && !this.isTV());
    this.visible = on;
    document.body.classList.toggle('touch-on', on);
    document.getElementById('tgl').style.display = (this.isTouch() && !this.isTV()) || mode === 'on' ? 'block' : 'none';
    if (!on) for (const k in touchState) touchState[k] = false;
  },
  init() {
    const pads = document.getElementById('dpad');
    const dpadPtrs = new Map();
    const evalPad = () => {
      touchState.up = touchState.down = touchState.left = touchState.right = false;
      const r = pads.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      for (const [, pt] of dpadPtrs) {
        const dx = pt.x - cx, dy = pt.y - cy, dead = r.width * 0.2;
        if (Math.abs(dx) > dead && Math.abs(dx) > Math.abs(dy) * 0.5) { if (dx < 0) touchState.left = true; else touchState.right = true; }
        if (Math.abs(dy) > dead && Math.abs(dy) > Math.abs(dx) * 0.5) { if (dy < 0) touchState.up = true; else touchState.down = true; }
      }
    };
    pads.addEventListener('pointerdown', e => { e.preventDefault(); pads.setPointerCapture(e.pointerId); dpadPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); evalPad(); });
    pads.addEventListener('pointermove', e => { if (dpadPtrs.has(e.pointerId)) { dpadPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); evalPad(); } });
    const upPad = e => { dpadPtrs.delete(e.pointerId); evalPad(); audioUnlock(); };
    pads.addEventListener('pointerup', upPad); pads.addEventListener('pointercancel', upPad); pads.addEventListener('lostpointercapture', upPad);
    document.querySelectorAll('[data-btn]').forEach(b => {
      const k = b.dataset.btn;
      const on = e => { e.preventDefault(); b.setPointerCapture && b.setPointerCapture(e.pointerId); touchState[k] = true; b.classList.add('down'); if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) { } };
      const off = e => { touchState[k] = false; b.classList.remove('down'); audioUnlock(); };
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
    });
    document.getElementById('tgl').addEventListener('click', e => { e.preventDefault(); settings.touch = this.visible ? 'off' : 'on'; saveSettings(); this.apply(); });
    // first touch on a non-TV device in auto mode shows the controls
    addEventListener('touchstart', () => { if ((settings.touch || 'auto') === 'auto' && !this.visible && !this.isTV()) this.apply(); }, { passive: true });
    document.addEventListener('contextmenu', e => e.preventDefault());
    this.apply();
  }
};
// merge touch into raw input
const _rawHeld = rawHeld;
rawHeld = function (i, a) { return _rawHeld(i, a) || (Touch.visible && touchState[a]); };

// Android back button -> acts like START/ESC for a moment
window.onAndroidBack = function () { keysDown.add('Escape'); setTimeout(() => keysDown.delete('Escape'), 120); return true; };
// pause when app goes to background
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (AC) AC.suspend(); if (silentEl) silentEl.pause(); if (scene instanceof Play && !overlays.length && scene.player.state !== 'dead') pushOverlay(new PauseMenu(scene)); }
  else if (AC) { AC.resume(); if (silentEl) silentEl.play().catch(() => { }); }
});

// ================= MAIN LOOP =================
let lastT = performance.now(), acc = 0;
function step() {
  pollInput();
  if (overlays.length) overlays[overlays.length - 1].update(); else scene.update();
}
function render() {
  g = mainCtx; g.imageSmoothingEnabled = false;
  scene.draw();
  for (const o of overlays) o.draw();
}
function frame(now) {
  if (!running) return;
  acc += Math.min(100, now - lastT); lastT = now;
  let n = 0;
  while (acc >= 1000 / 60 && n < 5) { acc -= 1000 / 60; step(); n++; }
  try { render(); } catch (e) { console.error(e); }
  requestAnimationFrame(frame);
}
Touch.init();
setScene(new TitleScene());
// preview hooks: #play=W-L , #house , #ending , #sub
(function () {
  const h = window.__PREVIEW || (location.hash || '').slice(1); if (!h) return;
  const m = /^play=(\d)-(\d)(?:x(\d+))?/.exec(h);
  if (m) { Game.start(1); const pd = Game.players[0]; pd.world = +m[1]; pd.level = +m[2]; pd.power = 2; setScene(new Play(0)); if (m[3]) { PS.player.x = +m[3] * T; PS.camX = Math.max(0, PS.player.x - 100); } }
  else if (h === 'sheet') { // sprite sheet for checking art
    setScene({ t: 0, update() { this.t++; }, draw() {
      R(0, 0, W, H, '#7ab0e0'); g.save(); g.scale(2, 2); g.imageSmoothingEnabled = false;
      CAT_ORDER.forEach((b, i) => drawCat(14 + (i % 4) * 30, 24 + Math.floor(i / 4) * 24, b, this.t, false));
      blit(boxerSprite((this.t >> 3) % 2, 'stand'), 2, 52, false); blit(newfSprite((this.t >> 3) % 2, 'stand'), 44, 46, false);
      roach(4, 98, this.t, false); drawBacon(24, 96, this.t); blit(moundSprite(32, 16, 7), 44, 86, false);
      ['ups', 'fedex', 'amazon', 'usps'].forEach((k, i) => human(70 + i * 15, 92, Object.assign(makeHumanLook(k, RNG(i + 3)), {}), this.t, false, {}));
      g.restore();
    } });
  }
  else if (h.startsWith('house')) { Game.start(1); setScene(new HouseScene(0, genLevel(+(h.split('=')[1] || 2), 3))); }
  else if (h.startsWith('sub=')) { const [w, l, k] = h.slice(4).split('-').map(Number); Game.start(1); const pd = Game.players[0]; pd.world = w; pd.level = l; pd.power = 1; setScene(new Play(0)); const ms = PS.main.mounds.filter(m => m.type === 'under'); if (ms.length) { PS.enterSub(ms[(k || 0) % ms.length].dest); for (let i = 0; i < 40; i++) PS.update(); } }
  else if (h.startsWith('boss=')) { Game.start(1); const pd = Game.players[0]; pd.world = +h.slice(5); pd.level = 6; pd.power = 2; Game.jumpBoss = true; setScene(new Play(0)); for (let i = 0; i < 60; i++) { inputs[0].held.right = true; PS.update(); } inputs[0].held.right = false; }
  else if (h === 'ending') { Game.start(1); const e = new EndingScene(Game.players[0]); setScene(e); for (let i = 0; i < 700; i++) e.update(); }
})();
requestAnimationFrame(frame);
