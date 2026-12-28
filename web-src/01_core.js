'use strict';
// ================= CORE =================
const W = 256, H = 240, T = 16;
const cv = document.getElementById('game');
const mainCtx = cv.getContext('2d');
let g = mainCtx;
g.imageSmoothingEnabled = false;

function resize() {
  let s = Math.min(innerWidth / W, innerHeight / H);
  if (s >= 2) s = Math.floor(s);
  cv.style.width = Math.floor(W * s) + 'px';
  cv.style.height = Math.floor(H * s) + 'px';
}
addEventListener('resize', resize); resize();

function RNG(seed) {
  let a = seed >>> 0;
  const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  f.range = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p;
  f.wpick = obj => { let tot = 0; for (const k in obj) tot += obj[k]; let r = f() * tot; for (const k in obj) { r -= obj[k]; if (r < 0) return k; } return Object.keys(obj)[0]; };
  return f;
}
const rnd = RNG(Date.now() & 0xffffffff);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; }

// ---------- storage ----------
const memStore = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem('scb_' + k); if (v != null) return JSON.parse(v); } catch (e) { } return k in memStore ? memStore[k] : d; },
  set(k, v) { memStore[k] = v; try { localStorage.setItem('scb_' + k, JSON.stringify(v)); } catch (e) { } }
};

// ---------- drawing primitives ----------
function R(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
// sprite-local drawing with flip + scale
let SX = 0, SY = 0, SW = 16, SF = false, SC = 1;
function sb(x, y, w, flip, sc) { SX = Math.round(x); SY = Math.round(y); SW = w; SF = !!flip; SC = sc || 1; }
function p(x, y, w, h, c) {
  let x0 = Math.round(x * SC), x1 = Math.round((x + w) * SC), y0 = Math.round(y * SC), y1 = Math.round((y + h) * SC);
  if (x1 <= x0) x1 = x0 + 1; if (y1 <= y0) y1 = y0 + 1;
  let fx = SF ? Math.round(SW * SC) - x1 : x0;
  g.fillStyle = c; g.fillRect(SX + fx, SY + y0, x1 - x0, y1 - y0);
}

// ---------- pixel font 5x5 ----------
const FONT_SRC = {
  A: '01110,10001,11111,10001,10001', B: '11110,10001,11110,10001,11110', C: '01111,10000,10000,10000,01111', D: '11110,10001,10001,10001,11110',
  E: '11111,10000,11110,10000,11111', F: '11111,10000,11110,10000,10000', G: '01111,10000,10011,10001,01111', H: '10001,10001,11111,10001,10001',
  I: '11111,00100,00100,00100,11111', J: '00111,00010,00010,10010,01100', K: '10010,10100,11000,10100,10010', L: '10000,10000,10000,10000,11111',
  M: '10001,11011,10101,10001,10001', N: '10001,11001,10101,10011,10001', O: '01110,10001,10001,10001,01110', P: '11110,10001,11110,10000,10000',
  Q: '01110,10001,10101,10010,01101', R: '11110,10001,11110,10010,10001', S: '01111,10000,01110,00001,11110', T: '11111,00100,00100,00100,00100',
  U: '10001,10001,10001,10001,01110', V: '10001,10001,10001,01010,00100', W: '10001,10001,10101,11011,10001', X: '10001,01010,00100,01010,10001',
  Y: '10001,01010,00100,00100,00100', Z: '11111,00010,00100,01000,11111',
  0: '01110,10011,10101,11001,01110', 1: '00100,01100,00100,00100,01110', 2: '11110,00001,01110,10000,11111', 3: '11110,00001,00110,00001,11110',
  4: '10010,10010,11111,00010,00010', 5: '11111,10000,11110,00001,11110', 6: '01110,10000,11110,10001,01110', 7: '11111,00001,00010,00100,00100',
  8: '01110,10001,01110,10001,01110', 9: '01110,10001,01111,00001,01110',
  '-': '00000,00000,01110,00000,00000', '.': '00000,00000,00000,00000,00100', ',': '00000,00000,00000,00100,01000', '!': '00100,00100,00100,00000,00100',
  '?': '11110,00001,00110,00000,00100', ':': '00000,00100,00000,00100,00000', '/': '00001,00010,00100,01000,10000', "'": '00100,00100,00000,00000,00000',
  '×': '00000,01010,00100,01010,00000', '%': '11001,11010,00100,01011,10011', '(': '00010,00100,00100,00100,00010', ')': '01000,00100,00100,00100,01000',
  '+': '00000,00100,01110,00100,00000', '=': '00000,11111,00000,11111,00000', '>': '01000,00100,00010,00100,01000', '<': '00010,00100,01000,00100,00010',
  '#': '01010,11111,01010,11111,01010', '&': '01100,10010,01101,10010,01101', '@': '01110,10001,10111,10001,01110', '"': '01010,01010,00000,00000,00000',
  '_': '00000,00000,00000,00000,11111', '*': '00100,10101,01110,10101,00100', '^': '00100,01110,10101,00100,00100', 'v': '00100,00100,10101,01110,00100',
  '~': '00000,01000,10101,00010,00000', '$': '01111,10100,01110,00101,11110', '♥': '01010,11111,11111,01110,00100'
};
const FONT = {};
for (const k in FONT_SRC) { const rows = FONT_SRC[k].split(','); const px = []; rows.forEach((r, y) => { for (let x = 0; x < 5; x++) if (r[x] === '1') px.push([x, y]); }); FONT[k] = px; }
function text(str, x, y, col, sc, shadow) {
  sc = sc || 1; str = String(str);
  let cx = x;
  for (let ch of str) {
    if (ch !== '×' && ch !== 'v' && ch !== '♥') ch = ch.toUpperCase();
    const gl = FONT[ch];
    if (gl) {
      if (shadow) { g.fillStyle = shadow; for (const [px, py] of gl) g.fillRect(cx + px * sc + sc, y + py * sc + sc, sc, sc); }
      g.fillStyle = col; for (const [px, py] of gl) g.fillRect(cx + px * sc, y + py * sc, sc, sc);
    }
    cx += 6 * sc;
  }
}
const textW = (s, sc) => String(s).length * 6 * (sc || 1) - (sc || 1);
function ctext(str, y, col, sc, shadow) { text(str, Math.round((W - textW(str, sc)) / 2), y, col, sc, shadow); }
function wrapText(str, maxChars) {
  const out = []; for (const para of str.split('\n')) { let line = ''; for (const w of para.split(' ')) { if ((line + ' ' + w).trim().length > maxChars) { out.push(line); line = w; } else line = (line ? line + ' ' : '') + w; } out.push(line); } return out;
}
const pad = (n, l) => String(Math.max(0, Math.floor(n))).padStart(l, '0');

// ---------- input ----------
const ACTIONS = ['up', 'down', 'left', 'right', 'a', 'b', 'start', 'select'];
const ACTION_NAMES = { up: 'UP', down: 'DOWN / DIG / PEE', left: 'LEFT', right: 'RIGHT', a: 'A - JUMP', b: 'B - RUN / FIRE', start: 'START - PAUSE', select: 'SELECT' };
const DEFAULT_KEYS = [
  { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', a: 'KeyX', b: 'KeyZ', start: 'Enter', select: 'ShiftRight' },
  { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', a: 'KeyH', b: 'KeyG', start: 'KeyY', select: 'KeyT' }];
const DEFAULT_PAD = { up: 'b12', down: 'b13', left: 'b14', right: 'b15', a: 'b0', b: 'b2', start: 'b9', select: 'b8' };
const settings = Object.assign({
  keys: JSON.parse(JSON.stringify(DEFAULT_KEYS)), pads: [Object.assign({}, DEFAULT_PAD), Object.assign({}, DEFAULT_PAD)],
  shared: true, music: true, sfx: true
}, store.get('settings', {}));
function saveSettings() { store.set('settings', settings); }

const keysDown = new Set();
// Fire TV remote: Fast Forward = A (jump), Play/Pause = B (run / throw)
const remoteState = { a: false, b: false };
window.remoteKey = function (btn, down) { remoteState[btn] = !!down; if (down) audioUnlock(); };
const MEDIA_KEYS = { MediaFastForward: 'a', MediaPlayPause: 'b', MediaPlay: 'b', MediaPause: 'b', MediaRewind: 'b' };
let rebindCb = null;
addEventListener('keydown', e => {
  audioUnlock();
  if (rebindCb) { e.preventDefault(); const cb = rebindCb; rebindCb = null; cb('key', e.code); return; }
  if (MEDIA_KEYS[e.key]) { e.preventDefault(); remoteState[MEDIA_KEYS[e.key]] = true; return; }
  keysDown.add(e.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'Tab'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { if (MEDIA_KEYS[e.key]) remoteState[MEDIA_KEYS[e.key]] = false; keysDown.delete(e.code); });
addEventListener('blur', () => keysDown.clear());
// Browsers only allow sound after a real "activation" (key press, click, finger LIFT - not finger down)
['mousedown', 'pointerup', 'touchend', 'click'].forEach(ev => addEventListener(ev, () => audioUnlock(), true));
let silentEl = null;
window.audioUnlock = audioUnlock;
function audioUnlock() {
  audioInit(); if (!AC) return;
  try { if (AC.state !== 'running') AC.resume(); } catch (e) { }
  try { const b = AC.createBuffer(1, 1, 22050), s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(0); } catch (e) { }
  // iPhone/iPad: play a silent <audio> so game sound is heard even with the silent switch on
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
  if (!silentEl) { try { silentEl = new Audio('data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA=='); silentEl.loop = true; silentEl.setAttribute('playsinline', ''); const pr = silentEl.play(); if (pr && pr.catch) pr.catch(() => { silentEl = null; }); } catch (e) { silentEl = null; } }
}
function soundReady() { return AC && AC.state === 'running'; }

function getPads() { try { return navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return []; } }
function padCodeHeld(pad, code) {
  if (!pad || !code) return false;
  if (code[0] === 'b') { const b = pad.buttons[+code.slice(1)]; return !!(b && (b.pressed || b.value > 0.5)); }
  if (code[0] === 'a') { const n = parseInt(code.slice(1)); const v = pad.axes[n] || 0; return code.endsWith('+') ? v > 0.5 : v < -0.5; }
  return false;
}
// returns the pad assigned to player i: pad index i, or the only connected pad for player 0
function padFor(i) { const ps = Array.from(getPads()).filter(Boolean); return ps[i] || null; }

const inputs = [mkInput(), mkInput()];
function mkInput() { const o = { held: {}, pressed: {} }; ACTIONS.forEach(a => { o.held[a] = false; o.pressed[a] = false; }); return o; }
function rawHeld(i, a) {
  const k = settings.keys[i][a];
  if (k && keysDown.has(k)) return true;
  const pd = padFor(i);
  if (pd) {
    if (padCodeHeld(pd, settings.pads[i][a])) return true;
    const ax = pd.axes || [];
    if (a === 'left' && ax[0] < -0.6) return true; if (a === 'right' && ax[0] > 0.6) return true;
    if (a === 'up' && ax[1] < -0.6) return true; if (a === 'down' && ax[1] > 0.6) return true;
    // the right face button (Xbox B / PlayStation circle) also runs + throws unless it's remapped
    if (a === 'b' && padCodeHeld(pd, 'b1') && !Object.values(settings.pads[i]).includes('b1')) return true;
  }
  if (a === 'start' && keysDown.has('Escape')) return true;
  if (remoteState[a]) return true; // Fire TV remote media buttons
  return false;
}
function pollInput() {
  for (let i = 0; i < 2; i++) {
    const o = inputs[i];
    for (const a of ACTIONS) {
      let h = rawHeld(i, a);
      if (i === 1 && settings.shared) h = h || rawHeld(0, a);
      o.pressed[a] = h && !o.held[a]; o.held[a] = h;
    }
  }
  // menu input: union of both + some fixed keys
  const m = menuIn;
  const prev = Object.assign({}, m.held);
  const fixed = { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], ok: ['Enter', 'Space'], back: ['Escape', 'Backspace'] };
  const h = {
    up: inputs[0].held.up || inputs[1].held.up, down: inputs[0].held.down || inputs[1].held.down,
    left: inputs[0].held.left || inputs[1].held.left, right: inputs[0].held.right || inputs[1].held.right,
    ok: inputs[0].held.a || inputs[1].held.a || inputs[0].held.start || inputs[1].held.start,
    back: inputs[0].held.b || inputs[1].held.b
  };
  for (const k in fixed) if (fixed[k].some(c => keysDown.has(c))) h[k] = true;
  for (const k in h) {
    m.pressed[k] = h[k] && !prev[k];
    // key repeat for directions
    if (h[k] && prev[k] && (k === 'up' || k === 'down' || k === 'left' || k === 'right')) { m.rep[k] = (m.rep[k] || 0) + 1; if (m.rep[k] > 20 && m.rep[k] % 6 === 0) m.pressed[k] = true; }
    else m.rep[k] = 0;
    m.held[k] = h[k];
  }
}
const menuIn = { held: {}, pressed: {}, rep: {} };
function keyLabel(code) {
  if (!code) return '---';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Arrow')) return code.slice(5).toUpperCase();
  const m = { ShiftRight: 'R-SHIFT', ShiftLeft: 'L-SHIFT', ControlLeft: 'L-CTRL', ControlRight: 'R-CTRL', AltLeft: 'L-ALT', AltRight: 'R-ALT', Space: 'SPACE', Enter: 'ENTER', Backspace: 'BKSP', Period: '.', Comma: ',', Slash: '/', Semicolon: ':', Quote: "'" };
  return (m[code] || code).toUpperCase().slice(0, 9);
}
function padLabel(code) { if (!code) return '---'; if (code[0] === 'b') return 'BTN ' + code.slice(1); return 'AXIS ' + code.slice(1); }
