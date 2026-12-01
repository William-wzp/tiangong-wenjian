'use strict';
/* ==========================================================
 * 天工问剑 V3 Demo · 00 core：配置、工具、哈希、音频、输入、存档
 * ========================================================== */
const THREE = window.THREE;
const $ = id => document.getElementById(id);
const QS = new URLSearchParams(location.search);
const DEBUG = QS.get('debug') === '1';
const RULES_VERSION = 'tgwj-v3.0-p0';

/* ---------------- 规则配置表（PRD 建议初值，全部集中于此） ---------------- */
const CFG = {
  phases: [ { key: 'day', name: '白天', dur: 100 }, { key: 'dusk', name: '黄昏', dur: 20 }, { key: 'night', name: '夜战', dur: 80 }, { key: 'trib', name: '天劫', dur: 40 }, { key: 'dawn', name: '黎明', dur: 5 } ],
  finalTribCap: 90,
  days: 3,
  startGold: 150,
  player: { hp: 100, speed: 6.2, baseAtk: 10, baseCd: 1.2, magnet: 3.6, waterSlow: 0.5 },
  alertPerStone: 0.06, alertEliteKill: -10, alertDig: 2,
  dayStones: [600, 800, 1000],
  dayJars: 5, dayCaches: [2, 4, 4],
  fuelNight: 1.2, fuelJar: 30, fuelEmptySpawn: 1.25,
  pavNightUses: 2, pavNightTime: 20, pavRegen: 0.10, porchR: 8, doorR: 3, porchSiegeT: 10, exitBarrier: 2, recallChannel: 3,
  siegeRate: 0.9, siegeCapFrac: 0.6,
  drawBase: 100, drawStep: 20, pityN: 5,
  forgeBase: 30, forgeStep: 25, forgeAtk: 0.08, quenchPerfect: 0.10, quenchGood: 0.09,
  milestoneIron: { 3: 1, 6: 2, 9: 3 },
  ordeal: { 5: 0.70, 6: 0.60, 7: 0.50 }, crackMul: 0.95,
  realmCaps: [2, 5, 5, 8, 9, 9, 9],
  meltIron: [1, 1, 2, 2, 3, 3, 4],
  maxWeapons: 3,
  nightRate: [1.15, 1.7, 2.2], tribMul: 1.5, monsterCap: 120,
  hpScaleNight: 0.75, eliteHp: [650, 1300], bossHp: 11000,
  xpNeed: L => Math.round(4 + L * 1.45),
  dayWander: d => 3 + d * 2,
};
const REALMS = [
  { name: '炼气', short: '炼' }, { name: '筑基', short: '筑' }, { name: '金丹', short: '丹' }, { name: '元婴', short: '婴' },
  { name: '化神', short: '神' }, { name: '渡劫', short: '劫' }, { name: '飞升', short: '仙' } ];

/* ---------------- 工具 ---------------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeIn = t => Math.pow(clamp(t, 0, 1), 3);
const easeInOut = t => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeBack = t => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function angLerp(a, b, t) { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
const fmtTime = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const fmtNum = n => n >= 10000 ? (n / 10000).toFixed(1) + '万' : String(Math.round(n));
const CN_NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const ROMAN = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'];

/* ---------------- SHA-256（纯 JS，同步，离线可用） ---------------- */
const SHA_K = [], SHA_H0 = [];
(function () { let n = 2, c = 0; const isP = x => { for (let i = 2; i * i <= x; i++) if (x % i === 0) return false; return true; };
  while (c < 64) { if (isP(n)) { if (c < 8) SHA_H0.push((Math.pow(n, 1 / 2) % 1) * 4294967296 | 0); SHA_K.push((Math.pow(n, 1 / 3) % 1) * 4294967296 | 0); c++; } n++; } })();
function sha256Hex(str) {
  const bytes = new TextEncoder().encode(str), l = bytes.length;
  const total = ((l + 9 + 63) >> 6) << 6, buf = new Uint8Array(total); buf.set(bytes); buf[l] = 0x80;
  const dv = new DataView(buf.buffer), bits = l * 8;
  dv.setUint32(total - 4, bits >>> 0); dv.setUint32(total - 8, Math.floor(bits / 4294967296));
  const H = SHA_H0.slice(), W = new Int32Array(64);
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) W[i] = dv.getInt32(off + i * 4);
    for (let i = 16; i < 64; i++) { const a = W[i - 15], b = W[i - 2];
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
      const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0; }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const t1 = (h + S1 + ((e & f) ^ (~e & g)) + SHA_K[i] + W[i]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0; }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
function randomSeedHex() { const a = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(a); return Array.from(a, b => b.toString(16).padStart(2, '0')).join(''); }
const hexBytes = h => { const o = []; for (let i = 0; i < h.length; i += 2) o.push(parseInt(h.substr(i, 2), 16)); return o; };
const uid = () => randomSeedHex().slice(0, 12);

/* ---------------- 存档（局外：剑灵图鉴 + 设置） ---------------- */
const SAVE_KEY = 'tgwj_archive_v1';
const ARCH = (() => {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { d = null; }
  if (!d || d.schemaVersion !== 1) d = { schemaVersion: 1, playerId: 'P' + randomSeedHex().slice(0, 16), certificates: [], settings: {}, settledRuns: [] };
  d.settings = Object.assign({ flash: 0.8, shake: true, lowfx: false, quench: true, vol: 0.7, music: 0.45, firstXian: false }, d.settings);
  return d;
})();
function saveArch() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(ARCH)); } catch (e) { } }
const SET = ARCH.settings;
const LOWFX = () => SET.lowfx || QS.get('low') === '1';

/* ---------------- 埋点（本地日志，可导出） ---------------- */
const TLOG = [];
function track(ev, data) { TLOG.push(Object.assign({ ev, t: +(performance.now() / 1000).toFixed(2), rules: RULES_VERSION, pid: ARCH.playerId }, data || {})); if (TLOG.length > 4000) TLOG.shift(); }

/* ---------------- 音频：WebAudio 实时合成（无外部文件） ---------------- */
const AU = {
  ctx: null, master: null, sfx: null, mus: null, noiseBuf: null, rev: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = SET.vol; this.master.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = 0.9; this.sfx.connect(this.master);
    this.mus = c.createGain(); this.mus.gain.value = SET.music; this.mus.connect(this.master);
    const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
    this.noiseBuf = b;
    // 简易混响
    const len = c.sampleRate * 2.2, ir = c.createBuffer(2, len, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.32; this.rev.connect(rg); rg.connect(this.master);
  },
  setVol() { if (!this.ctx) return; this.master.gain.value = SET.vol; this.mus.gain.value = SET.music; },
  now() { return this.ctx ? this.ctx.currentTime : 0; },
  tone(f, d, o = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + d);
    if (o.detune) osc.detune.value = o.detune;
    const v = o.vol == null ? 0.08 : o.vol, a = o.attack || 0.005;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let node = osc;
    if (o.lp) { const f2 = c.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.lp; osc.connect(f2); node = f2; }
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib; lg.gain.value = o.vibAmt || 8; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + d + 0.05); }
    node.connect(g); g.connect(o.bus || this.sfx); if (o.rev) g.connect(this.rev);
    osc.start(t); osc.stop(t + d + 0.05);
  },
  noise(d, o = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + (o.delay || 0);
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = o.ft || 'lowpass'; f.frequency.setValueAtTime(o.f || 1200, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + d); f.Q.value = o.q || 0.8;
    const g = c.createGain(); const v = o.vol == null ? 0.1 : o.vol;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(o.bus || this.sfx); if (o.rev) g.connect(this.rev);
    s.start(t, Math.random()); s.stop(t + d + 0.05);
  },
};
let sfxThrottle = {};
function canPlay(k, gap) { const n = performance.now(); if (sfxThrottle[k] && n - sfxThrottle[k] < gap * 1000) return false; sfxThrottle[k] = n; return true; }
const SFX = {
  ui() { AU.tone(880, 0.08, { type: 'triangle', vol: 0.05 }); },
  deny() { AU.tone(220, 0.18, { type: 'square', vol: 0.05, lp: 900 }); AU.tone(180, 0.2, { type: 'square', vol: 0.04, lp: 800, delay: 0.09 }); },
  pick() { if (!canPlay('pick', 0.05)) return; AU.tone(1320 + rnd(-60, 60), 0.12, { type: 'sine', vol: 0.05 }); AU.tone(1980, 0.1, { vol: 0.025, delay: 0.03 }); },
  xp() { if (!canPlay('xp', 0.07)) return; AU.tone(1600 + rnd(0, 400), 0.06, { vol: 0.02 }); },
  swing() { if (!canPlay('swing', 0.09)) return; AU.noise(0.12, { ft: 'bandpass', f: 2400, f2: 900, q: 1.5, vol: 0.035 }); },
  hit() { if (!canPlay('hit', 0.04)) return; AU.noise(0.08, { f: 2600, vol: 0.06 }); AU.tone(170, 0.08, { type: 'triangle', vol: 0.05, slide: 80 }); },
  kill() { if (!canPlay('kill', 0.05)) return; AU.noise(0.22, { f: 700, f2: 120, vol: 0.06 }); },
  hurt() { AU.tone(140, 0.22, { type: 'sawtooth', vol: 0.07, slide: 70, lp: 900 }); AU.noise(0.15, { f: 900, vol: 0.06 }); },
  ring(p = 1) { AU.tone(1760 * p, 1.4, { vol: 0.05, rev: true }); AU.tone(2637 * p, 1.0, { vol: 0.025, detune: 7, rev: true }); AU.tone(3520 * p, 0.6, { vol: 0.012, rev: true }); },
  metal(p = 1) { AU.noise(0.09, { ft: 'highpass', f: 3000, vol: 0.12 }); AU.tone(620 * p, 0.5, { type: 'triangle', vol: 0.06, rev: true }); AU.tone(1480 * p, 0.35, { vol: 0.04, detune: 13 }); AU.tone(2310 * p, 0.25, { vol: 0.025 }); },
  thunder(big = 1) { AU.noise(1.6 * big, { f: 2400, f2: 60, vol: 0.32 * big, attack: 0.003, rev: true }); AU.noise(0.12, { ft: 'highpass', f: 2000, vol: 0.18 * big }); AU.tone(50, 1.2 * big, { type: 'sawtooth', vol: 0.08 * big, slide: 28, lp: 200 }); },
  boom(v = 1) { AU.tone(90, 0.6, { type: 'sine', vol: 0.3 * v, slide: 35 }); AU.noise(0.5, { f: 900, f2: 80, vol: 0.18 * v }); },
  drum(v = 1, d = 0) { AU.tone(120, 0.35, { vol: 0.28 * v, slide: 48, delay: d }); AU.noise(0.08, { f: 400, vol: 0.06 * v, delay: d }); },
  bell(f = 392, v = 0.12) { [1, 2.76, 5.4, 8.93].forEach((m, i) => AU.tone(f * m, 2.8 / (i + 1), { vol: v / (i + 1.3), rev: true })); },
  toll() { this.bell(110, 0.22); this.bell(110, 0.16); AU.tone(55, 3, { vol: 0.12, rev: true }); },
  bianzhong(lv = 1) { const base = [262, 294, 330, 392, 440, 523, 587, 659]; for (let i = 0; i < 3; i++) setTimeout(() => this.bell(base[(lv + i * 2) % 8] * (i === 2 ? 2 : 1), 0.11), i * 140); },
  heart() { AU.tone(60, 0.18, { vol: 0.25, slide: 40 }); AU.tone(58, 0.18, { vol: 0.2, slide: 40, delay: 0.22 }); },
  strings(d = 1.5, f = 220) { [1, 1.25, 1.5, 2].forEach((m, i) => AU.tone(f * m, d, { type: 'sawtooth', vol: 0.025, attack: d * 0.8, lp: 1400 + i * 300, slide: f * m * 1.5, rev: true })); },
  dragon() { AU.tone(110, 2.2, { type: 'sawtooth', vol: 0.14, slide: 70, lp: 700, vib: 6, vibAmt: 18, attack: 0.15, rev: true }); AU.tone(165, 2, { type: 'sawtooth', vol: 0.08, slide: 90, lp: 900, vib: 5, vibAmt: 25, attack: 0.2, rev: true }); AU.noise(2, { ft: 'bandpass', f: 500, f2: 300, q: 2, vol: 0.12, attack: 0.3 }); },
  stamp() { AU.tone(90, 0.2, { vol: 0.25, slide: 50 }); AU.noise(0.1, { f: 600, vol: 0.1 }); },
  whoosh() { AU.noise(0.5, { ft: 'bandpass', f: 400, f2: 3000, q: 1, vol: 0.08, attack: 0.25 }); },
  fire() { if (!canPlay('fire', 0.12)) return; AU.noise(0.4, { f: 1200, f2: 300, vol: 0.07 }); },
  ice() { if (!canPlay('ice', 0.12)) return; AU.tone(2400, 0.25, { vol: 0.03, slide: 3200 }); AU.noise(0.2, { ft: 'highpass', f: 5000, vol: 0.05 }); },
  zap() { if (!canPlay('zap', 0.06)) return; AU.noise(0.12, { ft: 'bandpass', f: 3500, q: 4, vol: 0.06 }); AU.tone(90, 0.1, { type: 'square', vol: 0.03 }); },
  crack() { AU.noise(0.4, { ft: 'highpass', f: 1500, vol: 0.12 }); AU.tone(300, 0.5, { type: 'square', vol: 0.05, slide: 80, lp: 1200 }); },
  level() { [523, 659, 784, 1046].forEach((f, i) => AU.tone(f, 0.35, { type: 'triangle', vol: 0.06, delay: i * 0.07, rev: true })); },
  pluck(f, v = 0.05, bus) { AU.tone(f, 1.4, { type: 'triangle', vol: v, bus: bus || AU.mus, rev: true }); AU.tone(f * 2, 0.5, { vol: v * 0.4, bus: bus || AU.mus }); },
};

/* 背景音乐：五声音阶生成式（昼：古琴拨弦；夜：战鼓） */
const MUSIC = {
  t: 0, nextPluck: 0, nextDrum: 0, beat: 0,
  update(dt, mode) {
    if (!AU.ctx || SET.music <= 0.001) return;
    this.t += dt;
    const penta = [196, 220, 262, 294, 330, 392, 440, 523, 587];
    if (mode === 'day' || mode === 'pav' || mode === 'title' || mode === 'dusk') {
      if (this.t > this.nextPluck) { this.nextPluck = this.t + rnd(0.45, 1.3) * (mode === 'dusk' ? 0.8 : 1);
        if (Math.random() < 0.85) SFX.pluck(pick(penta) * (Math.random() < 0.2 ? 0.5 : 1), 0.04);
        if (Math.random() < 0.12) SFX.pluck(98, 0.05); }
    } else if (mode === 'night' || mode === 'trib' || mode === 'boss') {
      const bpm = mode === 'night' ? 92 : 128, iv = 60 / bpm;
      if (this.t > this.nextDrum) { this.nextDrum = this.t + iv; this.beat++;
        const b = this.beat % 8;
        if (b === 0 || b === 3 || b === 6) AU.tone(70, 0.4, { vol: 0.2, slide: 40, bus: AU.mus });
        if (mode !== 'night' && (b === 2 || b === 7)) AU.noise(0.1, { f: 900, vol: 0.05, bus: AU.mus });
        if (b === 4 && Math.random() < 0.5) SFX.pluck(pick([147, 165, 196, 220]), 0.035);
      }
    }
  }
};

/* ---------------- 输入 ---------------- */
const KEYS = {}, PRESSED = {};
addEventListener('keydown', e => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (!KEYS[k]) PRESSED[k] = true; KEYS[k] = true;
  if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) e.preventDefault();
  AU.init();
});
addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; KEYS[k] = false; });
addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; });
addEventListener('pointerdown', () => AU.init());
const pressed = k => { if (PRESSED[k]) { PRESSED[k] = false; return true; } return false; };
const clearPressed = () => { for (const k in PRESSED) PRESSED[k] = false; };