'use strict';
/* ==========================================================
 * 06 pavilion：万剑阁室内场景、请剑 / 锻造 / 熔炼 / 试剑演出、阁内界面
 * ========================================================== */
const pscene = new THREE.Scene(); pscene.background = new THREE.Color(0x0b0908); pscene.fog = new THREE.Fog(0x0b0908, 20, 46);
const pcam = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 120); CAMS.push(pcam);
const PFX = new FXList(pscene);
const PGLOW = new PSys(QS.get('low') === '1' ? 1200 : 3000, true, TEX.glow, pcam); pscene.add(PGLOW.points);
const PINK = new PSys(600, false, TEX.ink, pcam); pscene.add(PINK.points);
const PV_ = {};   // 室内对象
const STATIONS = {
  altar: { n: '万剑台', s: '请剑 · 开胚', cam: [0, 4.6, 9.4], look: [0, 2.2, 0], stand: [1.6, 0, 5.4] },
  forge: { n: '天工炉', s: '锻造 · 渡劫 · 修补', cam: [-3.4, 3.4, 6.2], look: [-7.2, 1.4, -0.6], stand: [-5.2, 0, 2.8] },
  rack: { n: '剑架', s: '装备 · 熔炼 · 试剑', cam: [3.6, 3.4, 6.4], look: [7.6, 1.4, -0.8], stand: [5.0, 0, 3.0] },
  archive: { n: '剑灵图鉴', s: '证书 · 唯一性', cam: [0, 3.4, 1.2], look: [0, 2.6, -8.5], stand: [0, 0, -4.5] },
  rest: { n: '整备', s: '回血 · 补灵火', cam: [0, 9, 15], look: [0, 1.2, -1], stand: [0, 0, 4.5] },
};
(function buildInterior() {
  const wood = TM(0x4a2a1c), red = TM(0x7e2a1c), stone = TM(0x7a776c, { map: TEX.stone }), dark = TM(0x1c1412), gold = TM(0xb8913a);
  TEX.wood.repeat.set(8, 6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 22).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x8a6a50, map: TEX.wood })); floor.receiveShadow = true; pscene.add(floor);
  const circ = new THREE.Mesh(new THREE.CircleGeometry(4.6, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6a665e, map: TEX.stone })); circ.position.y = 0.01; pscene.add(circ);
  const wallM = TM(0x3a2218);
  const back = new THREE.Mesh(new THREE.BoxGeometry(30, 10, 0.5), wallM); back.position.set(0, 5, -9.5); pscene.add(back);
  for (const k of [-1, 1]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 10, 22), wallM); s.position.set(k * 13.5, 5, 0); pscene.add(s); }
  for (const [x, z] of [[-10, -6], [-4, -6], [4, -6], [10, -6], [-10, 5], [10, 5]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 9, 12), red); p.position.set(x, 4.5, z); pscene.add(p); addOutline(p, 0.04); }
  for (let i = -2; i <= 2; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(28, 0.4, 0.5), dark); b.position.set(0, 8.6, i * 4); pscene.add(b); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(30, 22).rotateX(Math.PI / 2), TM(0x1a100c)); ceil.position.y = 9; pscene.add(ceil);
  // 天窗（万剑台 / 天工炉上方）
  PV_.sky = [];
  for (const [x, z] of [[0, 0], [-5.4, 0.6]]) { const g = new THREE.Group(); g.position.set(x, 8.95, z); const skyP = new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8090c0, map: TEX.cloud, transparent: true, opacity: 0 })); skyP.position.y = 0.3; g.add(skyP);
    const l = new THREE.Mesh(new THREE.BoxGeometry(2, 0.2, 4), dark), r = l.clone(); l.position.x = -1; r.position.x = 1; g.add(l, r); g.userData = { l, r, skyP, open: 0 }; pscene.add(g); PV_.sky.push(g); }
  // 万剑台
  const altar = new THREE.Group(); [[2.2, 2.5, 0.45, 0.22], [1.7, 1.95, 0.4, 0.65], [1.25, 1.45, 0.38, 1.04]].forEach(([r1, r2, h, y]) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 32), stone); c.position.y = y; altar.add(c); });
  outlineAll(altar, 0.03); shadowAll(altar, true, true); pscene.add(altar);
  const arr = groundDecal(TEX.array, 0xffd27a, 2.6, 0.35); arr.position.y = 1.25; altar.add(arr); PV_.altarArr = arr;
  PV_.floorRings = [3.2, 5.0, 7.2].map((r, i) => { const d = groundDecal(i === 1 ? TEX.array : TEX.ring, 0xffd27a, r * 2, 0); d.position.y = 0.03; pscene.add(d); return d; });
  PV_.crack = groundDecal(TEX.crack, 0xff7a30, 12, 0); PV_.crack.position.y = 0.04; pscene.add(PV_.crack);
  const casket = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.34, 0.34), TM(0x3a2418)); casket.position.y = 1.42; addOutline(casket, 0.02); pscene.add(casket); PV_.casket = casket;
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.36), gold); casket.add(band);
  // 悬浮展示剑
  PV_.ring = new THREE.Group(); PV_.ring.position.y = 2.6; pscene.add(PV_.ring);
  const rr = mulberry32(77);
  for (let i = 0; i < 12; i++) { const hsh = sha256Hex('display' + i); const v = deriveVisual(hsh, 0); const fake = { rarity: Math.floor(rr() * 5), element: 'none', level: [0, 3, 6][i % 3], crack: false, badge: false, visual: v, weaponId: 'd' + i };
    const s = new THREE.Mesh(liteSwordGeo(fake), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75 })); s.userData.a = i / 12 * Math.PI * 2; s.scale.setScalar(0.6); PV_.ring.add(s); }
  // 天工炉
  const forge = new THREE.Group(); forge.position.set(-7.6, 0, -1.6);
  const fb = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 2.6, 10), TM(0x5a3a2a, { map: TEX.stone })); fb.position.y = 1.3; forge.add(fb);
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 6, 8), TM(0x4a3024)); chim.position.y = 5.5; forge.add(chim);
  const mouthU = { uT: UTIME, uI: { value: 1 } };
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24), new THREE.ShaderMaterial({ uniforms: mouthU, vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uT,uI; varying vec2 vUv; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} void main(){ vec2 p=vUv; float n=vn(p*vec2(5.,7.)+vec2(0.,-uT*3.))*0.6+vn(p*vec2(11.,15.)+vec2(0.,-uT*5.))*0.4; float f=smoothstep(0.,1.,1.-p.y*0.9+n*0.5-0.15); vec3 c=mix(vec3(0.8,0.15,0.02),vec3(1.,0.85,0.4),f); gl_FragColor=vec4(c*uI*(0.8+0.2*sin(uT*9.+p.x*7.)),1.); }' }));
  mouth.position.set(0, 1.1, 1.62); mouth.rotation.y = 0.25; forge.add(mouth); PV_.mouthU = mouthU;
  outlineAll(forge, 0.04, m => m === mouth); shadowAll(forge, true, true); pscene.add(forge);
  PV_.forgeLight = new THREE.PointLight(0xff7a30, 1.6, 12, 1.5); PV_.forgeLight.position.set(-7, 1.4, 0.6); pscene.add(PV_.forgeLight);
  const anvil = new THREE.Group(); anvil.position.set(-5.6, 0, 0.4);
  const a1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), TM(0x3a3a3e)); a1.position.y = 0.3; anvil.add(a1); const a2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 0.55), TM(0x2e2e32)); a2.position.y = 0.78; anvil.add(a2); const horn = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 6), TM(0x2e2e32)); horn.rotation.z = Math.PI / 2; horn.position.set(0.9, 0.78, 0); anvil.add(horn);
  outlineAll(anvil, 0.03); shadowAll(anvil); pscene.add(anvil); PV_.anvil = anvil;
  const smith = buildSmith(); smith.position.set(-5.6, 0, -0.75); smith.rotation.y = 0.15; pscene.add(smith); PV_.smith = smith; attachBillboard(smith, 'ch_npc_smith', 1.9);
  // 剑架 + 演武桩
  const rack = new THREE.Group(); rack.position.set(8.6, 0, -3.2); rack.rotation.y = -0.5;
  for (const x of [-1.6, 1.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 0.2), wood); p.position.set(x, 1.6, 0); rack.add(p); }
  for (const y of [0.8, 2.9]) { const b = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 0.3), wood); b.position.set(0, y, 0); rack.add(b); }
  outlineAll(rack, 0.03); pscene.add(rack); PV_.rack = rack; PV_.rackSlots = [];
  const dummy = new THREE.Group(); dummy.position.set(8.4, 0, 1.2);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 2.2, 10), TM(0x8a6a44)); post.position.y = 1.1; dummy.add(post);
  const dh = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), TM(0x9a7a50)); dh.position.y = 2.45; dummy.add(dh);
  for (const y of [1.5, 1.0]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 6), TM(0x6a4a2a)); arm.rotation.z = Math.PI / 2; arm.position.y = y; arm.rotation.y = y; dummy.add(arm); }
  const tal = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.75), new THREE.MeshBasicMaterial({ map: TEX.talisman, transparent: true })); tal.position.set(0, 1.9, 0.33); dummy.add(tal);
  outlineAll(dummy, 0.03, m => m === tal); shadowAll(dummy); pscene.add(dummy); PV_.dummy = dummy;
  PV_.sidePosts = [[10, 3.4], [10.6, -0.6]].map(([x, z]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.6, 8), TM(0x8a6a44)); p.position.set(x, 0.8, z); addOutline(p, 0.03); pscene.add(p); return p; });
  // 图鉴墙
  const shelf = new THREE.Group(); shelf.position.set(0, 0, -9.0);
  for (let r = 0; r < 4; r++) { const b = new THREE.Mesh(new THREE.BoxGeometry(9, 0.15, 0.8), wood); b.position.set(0, 1 + r * 1.25, 0.2); shelf.add(b); }
  for (const x of [-4.5, 4.5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5.2, 0.8), wood); p.position.set(x, 2.6, 0.2); shelf.add(p); }
  outlineAll(shelf, 0.03); pscene.add(shelf); PV_.shelf = shelf; PV_.scrolls = [];
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.8), new THREE.MeshBasicMaterial({ map: textTex('剑灵图鉴', { w: 512, h: 128, bg: '#1a1210', border: '#c9a14a', color: '#e8c76a', size: 70 }) })); plaque.position.set(0, 6.4, -9.2); pscene.add(plaque);
  const plq2 = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.0), new THREE.MeshBasicMaterial({ map: textTex('万剑归宗', { w: 512, h: 128, bg: '#1a1210', border: '#c9a14a', color: '#e8c76a', size: 74 }) })); plq2.position.set(0, 7.4, -9.2); pscene.add(plq2);
  // 鉴宝师
  const ap = buildAppraiser(); ap.position.set(2.6, 0, 1.6); ap.rotation.y = -0.9; pscene.add(ap); PV_.appraiser = ap; attachBillboard(ap, 'ch_npc_appraiser', 1.95);
  // 主角
  PV_.hero = buildHero(); pscene.add(PV_.hero); attachBillboard(PV_.hero, 'ch_hero', 1.85);
  // 灯笼与光
  PV_.hemi = new THREE.HemisphereLight(0xffd6a8, 0x2a1a14, 0.55); pscene.add(PV_.hemi);
  PV_.key = new THREE.PointLight(0xffc080, 1.2, 30, 1.2); PV_.key.position.set(0, 7, 4); PV_.key.castShadow = true; PV_.key.shadow.mapSize.set(1024, 1024); pscene.add(PV_.key);
  PV_.altarLight = new THREE.PointLight(0xffd27a, 0.8, 10, 1.6); PV_.altarLight.position.set(0, 3.2, 0); pscene.add(PV_.altarLight);
  PV_.lanterns = [];
  for (const [x, z] of [[-9, 3], [9, 3], [-9, -5], [9, -5], [-3.5, -7.5], [3.5, -7.5]]) { const l = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff6a3a })); b.scale.y = 1.25; l.add(b);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.12, 10), gold); cap.position.y = 0.56; l.add(cap); const gl = glowSprite(0xff8a40, 3.2, 0.8); l.add(gl);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2, 4), dark); rope.position.y = 1.6; l.add(rope); l.position.set(x, 6.2, z); l.userData = { b, gl }; pscene.add(l); PV_.lanterns.push(l); }
  PV_.lightBase = { hemi: 0.55, key: 1.2, altar: 0.8, forge: 1.6 };
})();
let pavDim = 1;   // 演出时灯光衰减系数
function setLanternColor(c) { PV_.lanterns.forEach(l => { l.userData.b.material.color.set(c); l.userData.gl.material.color.set(c); }); }
function rebuildRack() {
  PV_.rackSlots.forEach(s => { PV_.rack.remove(s); s.userData.dispose && s.userData.dispose(); }); PV_.rackSlots = [];
  RUN.weapons.forEach((w, i) => { const s = buildSword(w); s.position.set(-1.1 + i * 1.1, 1.0, 0.18); s.scale.setScalar(1.25); PV_.rack.add(s); PV_.rackSlots.push(s); });
  PV_.scrolls.forEach(s => PV_.shelf.remove(s)); PV_.scrolls = [];
  const n = Math.min(40, ARCH.certificates.length);
  for (let i = 0; i < n; i++) { const c = ARCH.certificates[ARCH.certificates.length - 1 - i]; const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 8), new THREE.MeshBasicMaterial({ color: RARITY[c.rarityIdx].hex })); sc.rotation.z = Math.PI / 2; sc.position.set(-3.8 + (i % 10) * 0.85, 1.2 + Math.floor(i / 10) * 1.25, 0.3); PV_.shelf.add(sc); PV_.scrolls.push(sc); }
}

/* ---------------- 阁内镜头 ---------------- */
const PCAM = { pos: new THREE.Vector3(0, 9, 15), look: new THREE.Vector3(0, 1.2, 0), tp: new THREE.Vector3(0, 9, 15), tl: new THREE.Vector3(0, 1.2, 0), override: null, orbit: null };
function camTo(st) { const s = STATIONS[st]; PCAM.tp.set(...s.cam); PCAM.tl.set(...s.look); }
function updatePCam(dt) {
  if (PCAM.override) { const o = PCAM.override; pcam.position.copy(o.pos); pcam.lookAt(o.look); }
  else { const k = clamp(dt * 3.2, 0, 1); PCAM.pos.lerp(PCAM.tp, k); PCAM.look.lerp(PCAM.tl, k); pcam.position.copy(PCAM.pos); pcam.lookAt(PCAM.look); }
  if (SHAKE.amt > 0) { pcam.position.x += (Math.random() - 0.5) * SHAKE.amt * 0.4; pcam.position.y += (Math.random() - 0.5) * SHAKE.amt * 0.4; }
}

/* ---------------- 演出调度（可长按跳过：结果早已落盘） ---------------- */
const SEQ = { active: null, holdT: 0 };
function playSeq(s) { SEQ.active = Object.assign({ t: 0, fired: {}, skippable: true }, s); show('seqUI'); $('skipBtn').classList.toggle('hot', RUN.phaseKey === 'night'); $('skipBtn').style.display = s.skippable === false ? 'none' : ''; }
function seqEvent(s, key, at) { if (!s.fired[key] && s.t >= at) { s.fired[key] = true; return true; } return false; }
function endSeq(skipped) {
  const s = SEQ.active; if (!s) return; SEQ.active = null;
  hide('seqUI'); $('bigChar').style.opacity = 0; $('numPop').style.opacity = 0; $('seqCap').textContent = ''; hide('quench');
  PCAM.override = null; pavDim = 1; POST.ink = 0; POST.sat = 1; TIME.slow = 0; PV_.floorRings.forEach(r => r.material.opacity = 0); PV_.crack.material.opacity = 0;
  if (s.cleanup) s.cleanup(); if (s.onEnd) s.onEnd(skipped);
}
function updateSeq(dt, rdt) {
  const s = SEQ.active; if (!s) return;
  const holding = KEYS[' '] || SEQ.btnHold;
  if (s.skippable !== false && holding && !s.noSkipNow) { SEQ.holdT += rdt; if (SEQ.holdT > 0.45) { SEQ.holdT = 0; endSeq(true); return; } } else SEQ.holdT = 0;
  $('skipBtn').querySelector('i').style.width = (SEQ.holdT / 0.45 * 100) + '%';
  s.t += dt; s.update && s.update(s.t, dt);
  if (s.t >= s.dur) endSeq(false);
}
$('skipBtn').addEventListener('pointerdown', () => SEQ.btnHold = true); addEventListener('pointerup', () => SEQ.btnHold = false);

function artImg(key) { return key && ASSET_LIST.has(key) ? 'assets/' + key + '.png' : null; }
function bigChar(text, color, dur = 1.2, size = 180, key) {
  const el = $('bigChar'); const img = artImg(key); if (img) el.innerHTML = '<img src="' + img + '" style="height:' + Math.round(size * 1.4) + 'px">'; else el.textContent = text; el.style.color = color; el.style.fontSize = size + 'px';
  el.style.textShadow = '0 0 30px ' + color + ', 0 0 6px #000'; el.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.8)', filter: 'blur(12px)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', filter: 'blur(0px)', offset: 0.25 }, { opacity: 1, offset: 0.8 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.05)' }], { duration: dur * 1000, easing: 'ease-out', fill: 'forwards' });
}
function numPop(text, color = '#ffe9a8', dur = 1) { const el = $('numPop'); el.textContent = text; el.style.color = color; el.animate([{ opacity: 0, transform: 'translate(-50%,-30%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.15)', offset: 0.2 }, { opacity: 1, transform: 'translate(-50%,-55%) scale(1)', offset: 0.75 }, { opacity: 0, transform: 'translate(-50%,-70%) scale(1)' }], { duration: dur * 1000, fill: 'forwards' }); }
function cap(text) { $('seqCap').textContent = text; }

/* 展示剑 */
let shown = null;
function showSword(w, pos, o = {}) { if (shown) { pscene.remove(shown); shown.userData.dispose(); } shown = buildSword(w, o); shown.position.copy(pos); shown.scale.setScalar(o.scale || 1.6); pscene.add(shown); return shown; }
function hideSword() { if (shown) { pscene.remove(shown); shown.userData.dispose(); shown = null; } }
function vortex(sys, cx, cy, cz, r, n, col, inward = 6) { _col.set(col); for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), rr = r * rnd(0.6, 1.2), y = cy + rnd(-0.5, 1.5); const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr; const tx = -Math.sin(a), tz = Math.cos(a);
  sys.emit(x, y, z, (-Math.cos(a) * inward + tx * inward * 0.9), rnd(-0.3, 0.6), (-Math.sin(a) * inward + tz * inward * 0.9), rr / inward * 0.9, 0.35, 0.05, _col.r, _col.g, _col.b, 0, 0.2); } }

/* ---------------- 请剑演出（六级） ---------------- */
const DRAW_TL = {
  1: { dur: 1.1, ch: [0, 0.55], fz: null, burst: 0.55, form: [0.55, 0.95] },
  2: { dur: 1.5, ch: [0, 0.75], fz: null, burst: 0.75, form: [0.75, 1.3] },
  3: { dur: 2.2, ch: [0, 1.0], fz: [1.0, 1.2], burst: 1.2, form: [1.2, 1.9] },
  4: { dur: 3.0, dim: [0, 0.4], ch: [0.4, 1.2], fz: [1.2, 1.5], burst: 1.5, form: [1.8, 2.6] },
  5: { dur: 4.0, dim: [0, 0.5], ch: [0.5, 1.8], fz: [1.8, 2.1], burst: 2.1, form: [2.4, 3.4] },
  6: { dur: 5.6, dim: [0, 0.5], ch: [0.5, 2.3], fz: [2.3, 2.9], burst: 2.9, form: [3.1, 4.7] },
};
function playDraw(w, onEnd) {
  const R = RARITY[w.rarity], tier = R.tier, col = R.hex; let tl = Object.assign({}, DRAW_TL[tier]);
  if (tier === 6 && SET.firstXian) { const k = 3.6 / tl.dur; for (const key of ['dim', 'ch', 'fz', 'form']) if (tl[key]) tl[key] = tl[key].map(v => v * k); tl.burst *= k; tl.dur = 3.6; }
  if (tier === 6) { SET.firstXian = true; saveArch(); }
  if (LOWFX() && tier >= 4) { /* 精简：保留色彩与音效，弱化粒子 */ }
  camTo('altar'); const sw = showSword(w, new THREE.Vector3(0, 1.85, 0), { scale: 1.6 }); sw.visible = false; sw.userData.bladeMat.userData.U.uDis.value = 1; PV_.hero.visible = false;
  PV_.casket.visible = true; PV_.casket.scale.setScalar(1); PV_.casket.position.set(0, 1.42, 0); PV_.casket.rotation.set(0, 0, 0);
  let thunderT = 0; const center = new THREE.Vector3(0, 2.6, 0);
  SFX.whoosh(); if (tier >= 3) SFX.heart();
  playSeq({ dur: tl.dur, onEnd: (sk) => { hideCasket(); showResult(w, onEnd); },
    update(t, dt) {
      const s = this;
      if (tl.dim) { const k = smooth(tl.dim[0], tl.dim[1], t); pavDim = lerp(1, 0.12, k); }
      // 蓄力
      if (t >= tl.ch[0] && t < tl.ch[1]) { const k = (t - tl.ch[0]) / (tl.ch[1] - tl.ch[0]);
        vortex(PGLOW, 0, 1.6, 0, 3.5 + tier * 0.4, Math.ceil((2 + tier * 2) * PF()), col, 4 + k * 6);
        PV_.altarArr.material.color.set(col); PV_.altarArr.material.opacity = 0.35 + k * 0.6; PV_.altarArr.rotation.z += dt * (1 + k * 6);
        if (tier >= 2) PV_.floorRings[0].material.opacity = k * 0.8; if (tier >= 3) { PV_.floorRings[1].material.opacity = smooth(0.3, 0.7, k) * 0.7; PV_.floorRings[2].material.opacity = smooth(0.6, 1, k) * 0.6; }
        PV_.floorRings.forEach((r, i) => { r.material.color.set(col); r.rotation.z += dt * (i % 2 ? -1 : 1) * (0.5 + k * 2); });
        PV_.ring.userData.spin = 1 + k * (tier >= 4 ? 10 : 4);
        if (tier >= 3) { thunderT -= dt; if (thunderT <= 0) { thunderT = rnd(0.15, 0.35) / (1 + k); const a = rnd(0, 6.28); bolt(PFX, pcam, new THREE.Vector3(Math.cos(a) * 3, 6, Math.sin(a) * 3), new THREE.Vector3(Math.cos(a) * 0.3, 1.7, Math.sin(a) * 0.3), tier === 3 ? 0xb070ff : col, 0.05, 0.15, 8, 0.6); if (Math.random() < 0.3) SFX.zap(); } }
        if (tier >= 5) { const g = PV_.sky[0].userData; g.open = Math.min(1, g.open + dt * 0.8); }
        if (tier === 6 && Math.random() < dt * 30) xianSwordIn();
        PCAM.override = { pos: new THREE.Vector3(Math.sin(k * 0.3) * 7.5, 4.0 - k * 0.5, 8.0 - k * 1.6), look: center };
        if (seqEvent(s, 'chs', tl.ch[0])) SFX.strings(tl.ch[1] - tl.ch[0], 196);
        if (tier >= 4 && seqEvent(s, 'hb2', tl.ch[0] + 0.5)) SFX.heart();
        if (tier >= 2) shake(0.02 + k * 0.05 * tier / 6);
      }
      // 静止
      if (tl.fz && t >= tl.fz[0] && t < tl.fz[1]) { POST.sat = tier === 6 ? 0.15 : 0.35; if (tier === 6) POST.ink = 0.85; PV_.ring.userData.spin = 0; }
      // 爆点
      if (seqEvent(s, 'burst', tl.burst)) { POST.sat = 1; POST.ink = 0;
        flash(tier >= 6 ? 1 : 0.3 + tier * 0.1, tier === 6 ? '#ffffff' : '#ffffff'); if (tier === 6) setTimeout(() => flash(0.8, '#ffd860'), 120);
        shake(0.2 + tier * 0.12); hitstop(0.1); ringWave(PFX, 0, 1.3, 0, 4 + tier, col, 0.6); ringWave(PFX, 0, 0.1, 0, 7 + tier, col, 0.8);
        burstP(PGLOW, 0, 2.2, 0, 40 + tier * 30, col, { spd: 6 + tier * 1.5, up: 2, life: 0.9, size: 0.45 });
        if (tier >= 2) pillar(PFX, 0, 1.2, 0, 0.9 + tier * 0.15, 9, col, Math.max(1.2, tl.dur - tl.burst), { grow: true });
        if (tier >= 3) { burstCasket(col); bolt(PFX, pcam, new THREE.Vector3(0, 9, 0), new THREE.Vector3(0, 1.6, 0), col, 0.2, 0.35, 12, 1.0); SFX.thunder(0.6 + tier * 0.1); } else { SFX.metal(1.2); hideCasket(); }
        if (tier >= 4) { POST.radial = 1; POST.chroma = 1; slowmo(0.3, 0.2); PV_.crack.material.color.set(col); setLanternColor(col); SFX.drum(1); SFX.drum(0.8, 0.18); }
        if (tier >= 5) { inkSplash(1.1); SFX.bell(523, 0.12); SFX.thunder(1); }
        if (tier === 6) { SFX.dragon(); SFX.bianzhong(6); RUN.skyGold = 25; }
        SFX.ring(1 + tier * 0.08);
        sw.visible = true;
      }
      if (tier >= 4 && t >= tl.burst) PV_.crack.material.opacity = 0.8 * (1 - smooth(tl.burst, tl.dur, t));
      if (tier >= 5 && t >= tl.burst) { if (Math.random() < 0.5) PGLOW.emit(rnd(-1.5, 1.5), 8.5, rnd(-1.5, 1.5), 0, -6, 0, 1.2, 0.6, 0.2, 1, 0.95, 0.8); }
      // 成形：溶解 + 环绕镜头
      if (t >= tl.burst) { const k = smooth(tl.form[0] - 0.1, tl.form[1], t); sw.userData.bladeMat.userData.U.uDis.value = 1 - k; sw.rotation.y = t * 0.9; sw.position.y = 1.85 + Math.sin(t * 2) * 0.05;
        const oa = lerp(0, Math.PI * 0.75, easeInOut(smooth(tl.burst, tl.dur, t))); PCAM.override = { pos: new THREE.Vector3(Math.sin(oa) * 5.4, 3.0, Math.cos(oa) * 5.4), look: center };
        pavDim = lerp(pavDim, 0.6, dt * 2); }
      if (seqEvent(s, 'char', tl.form[0])) { bigChar(R.n + '品', R.css, Math.max(1.0, tl.dur - tl.form[0]), tier >= 5 ? 200 : 160, 'ui_rarity_' + w.rarity); SFX.stamp(); }
      PV_.ring.position.y = 2.6 + (tier >= 5 && t > tl.ch[0] ? Math.min(1.5, (t - tl.ch[0]) * 0.8) : 0);
      sw.userData.update(t);
    },
    cleanup() { PV_.hero.visible = true; PV_.ring.userData.spin = 1; PV_.ring.position.y = 2.6; PV_.altarArr.material.opacity = 0.35; PV_.sky.forEach(g => g.userData.open = 0); const U = sw.userData.bladeMat.userData.U; U.uDis.value = 0; sw.visible = true; sw.position.y = 1.85; }
  });
}
function hideCasket() { PV_.casket.visible = false; }
function burstCasket(col) {
  PV_.casket.visible = false;
  for (let i = 0; i < 10; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(rnd(0.15, 0.4), rnd(0.1, 0.3), 0.1), TM(0x3a2418)); p.position.set(rnd(-0.6, 0.6), 1.5, rnd(-0.2, 0.2)); const v = new THREE.Vector3(rnd(-4, 4), rnd(3, 7), rnd(-4, 4));
    PFX.add(p, 1.4, (o, k, dt) => { v.y -= 14 * dt; o.position.addScaledVector(v, dt); if (o.position.y < 0.05) { o.position.y = 0.05; v.multiplyScalar(0.5); v.y = Math.abs(v.y) * 0.3; } o.rotation.x += dt * 6; o.rotation.z += dt * 4; }); }
}
let xianIM = null;
function xianSwordIn() {
  const a = rnd(0, 6.28), r = rnd(8, 12), y = rnd(1, 7); const s = new THREE.Mesh(liteSwordGeo({ rarity: 6, level: 0, visual: deriveVisual(sha256Hex('x' + Math.random()), 0), element: 'none' }), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }));
  s.material.userData.temp = true; const from = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), to = new THREE.Vector3(0, 2.2, 0);
  PFX.add(s, 0.8, (o, k) => { o.position.lerpVectors(from, to, easeIn(k)); o.lookAt(to); o.material.opacity = k > 0.85 ? (1 - k) * 6 : 1; if (Math.random() < 0.5) PGLOW.emit(o.position.x, o.position.y, o.position.z, 0, 0, 0, 0.3, 0.5, 0.1, 1, 0.85, 0.4); });
}

/* ---------------- 锻造演出 ---------------- */
function forgeSwordPos() { return new THREE.Vector3(-5.6, 1.15, 0.4); }
function smithSwing(k) { const u = PV_.smith.userData; u.armR.rotation.x = k < 0.5 ? lerp(-0.4, -2.6, easeOut(k / 0.5)) : lerp(-2.6, -0.2, easeIn((k - 0.5) / 0.5)); }
function hammerHit(lv, big) { const p = forgeSwordPos(); burstP(PGLOW, p.x, p.y + 0.1, p.z, Math.round((big ? 260 : 160) * PF()), 0xffb040, { spd: big ? 9 : 6, up: 4, life: 0.6, size: 0.18, grav: 9, drag: 0.5 }); SFX.metal(1 + lv * 0.06); shake(big ? 0.4 : 0.15); flash(big ? 0.3 : 0.08, '#ffd090'); hitstop(big ? 0.12 : 0.05); }
function placeForgeSword(w, stage) { const s = showSword(w, forgeSwordPos(), { scale: 1.3, stage }); s.rotation.set(0, 0, Math.PI / 2); s.position.x -= 0.15; return s; }
function playForgeNormal(w, prevMul, onEnd) {
  camTo('forge'); const s = placeForgeSword(w); let quenchState = null;
  const useQ = SET.quench; const dur = useQ ? 1.35 : 0.75, hitAt = useQ ? 0.95 : 0.35;
  if (useQ) { show('quench'); quenchState = { done: false }; RUN.quenchClick = () => { if (quenchState.done || !SEQ.active) return; quenchState.done = true; const err = Math.abs(SEQ.active.t - hitAt); const r = err < 0.07 ? 'perfect' : err < 0.16 ? 'good' : 'miss';
    if (r !== 'miss') { const add = (r === 'perfect' ? CFG.quenchPerfect : CFG.quenchGood) - CFG.forgeAtk; w.forge[w.forge.length - 1] += add; numPop(r === 'perfect' ? '完美淬火 +10%' : '良好淬火 +9%', r === 'perfect' ? '#ffe08a' : '#bfe7ff', 0.9); SFX.ring(1.4); RUN.statsDirty = true; } else { cap('错过节拍（不惩罚，保底 +8%）'); } }; }
  playSeq({ dur, onEnd: () => { RUN.quenchClick = null; onEnd && onEnd(); },
    update(t) { const k = clamp(t / hitAt, 0, 1);
      if (useQ) { const r = $('quench').querySelector('.ring'); const sz = lerp(210, 80, k) + (t > hitAt ? (t - hitAt) * 60 : 0); r.style.width = r.style.height = sz + 'px'; r.style.opacity = t > hitAt + 0.25 ? 0 : 1; }
      smithSwing(clamp((t - (hitAt - 0.4)) / 0.6, 0, 1));
      if (seqEvent(this, 'hit', hitAt)) { hammerHit(w.level, false); s.userData.bladeMat.userData.U.uPatStr.value *= 2.2; numPop('×' + prevMul.toFixed(2) + ' → ×' + weaponMul(w).toFixed(2), '#ffe9a8', 0.9); cap('+' + w.level + ' · 攻击 +8%'); }
      if (t > hitAt) s.userData.bladeMat.userData.U.uPatStr.value = lerp(s.userData.bladeMat.userData.U.uPatStr.value, RARITY[w.rarity].patStr, 0.1);
      s.userData.update(t); }
  });
}
function playForgeMilestone(w, fromStage, toStage, newAff, onEnd, ordealResult) {
  camTo('forge'); let s = placeForgeSword(w, fromStage); const p = forgeSwordPos(); const R = RARITY[w.rarity]; const pc = patColor(w).getHex();
  const T = 3.6;
  playSeq({ dur: T, onEnd: () => { showMilestoneCard(w, toStage, newAff, onEnd); },
    update(t, dt) {
      if (t < 0.5) { smithSwing(t / 0.5); PCAM.override = { pos: new THREE.Vector3(-4.2, 0.6, 3.4), look: new THREE.Vector3(-5.8, 1.6, 0) }; PV_.mouthU.uI.value = 1 + t * 3; PV_.forgeLight.intensity = 1.6 + t * 6; if (seqEvent(this, 'slow', 0.05)) { slowmo(0.4, 0.35); SFX.strings(1.2, 147); } }
      if (seqEvent(this, 'hit', 0.5)) { hammerHit(w.level, true); SFX.drum(1.2); POST.radial = 0.7; }
      if (t >= 0.5 && t < 1.4) { const k = (t - 0.5) / 0.9; s.userData.bladeMat.userData.U.uDis.value = k; s.position.y = p.y + k * 1.2; vortex(PGLOW, p.x, p.y + 1.0, p.z, 2.2, Math.ceil(5 * PF()), pc, 5); PV_.mouthU.uI.value = 2.5;
        PCAM.override = { pos: new THREE.Vector3(-5.6 + Math.sin(k * 2) * 4, 2 + k, Math.cos(k * 2) * 4 + 0.4), look: new THREE.Vector3(p.x, p.y + 1, p.z) }; }
      if (seqEvent(this, 'swap', 1.4)) { PV_.smith.visible = false; const ns = placeForgeSword(w, toStage); s = ns; s.rotation.set(0, 0, 0); s.position.set(p.x, p.y + 1.2, p.z); s.userData.bladeMat.userData.U.uDis.value = 1; flash(0.35, '#fff0c0'); SFX.ring(1.2); burstP(PGLOW, p.x, p.y + 1.2, p.z, 80, pc, { spd: 7, life: 0.6, size: 0.4 }); }
      if (t >= 1.4 && t < 2.6) { const k = (t - 1.4) / 1.2; s.userData.bladeMat.userData.U.uDis.value = 1 - easeOut(k); s.rotation.y = t * 1.5; ringWave(PFX, p.x, p.y + 1.2, p.z, 0.1, pc, 0.01); if (toStage >= 3 && seqEvent(this, 'wheel', 2.0)) { ringWave(PFX, p.x, p.y + 1.2, p.z, 4, pc, 0.6); SFX.bell(392, 0.12); } }
      if (t >= 1.4) { const oa = (t - 1.4) * 1.1; PCAM.override = { pos: new THREE.Vector3(p.x + Math.sin(oa) * 4.4, p.y + 2.0, p.z + 1.0 + Math.cos(oa) * 4.4), look: new THREE.Vector3(p.x, p.y + 2.0, p.z) }; s.position.y = p.y + 1.2 + Math.sin(t * 2) * 0.05; }
      if (seqEvent(this, 'name', 2.6)) { bigChar(FORMS[toStage].n, R.css, 1.0, 150, 'ui_form_' + toStage); SFX.bianzhong(toStage + 2); inkSplash(0.8, '#0b0b0c'); }
      PV_.forgeLight.intensity = lerp(PV_.forgeLight.intensity, 1.6, dt); s.userData.update(t);
    },
    cleanup() { PV_.mouthU.uI.value = 1; PV_.forgeLight.intensity = 1.6; PV_.smith.visible = true; }
  });
}
function playOrdeal(w, success, fromLv, prevMul, after) {
  camTo('forge'); const s = placeForgeSword(w, stageOf(fromLv)); const p = forgeSwordPos(); const sky = PV_.sky[1].userData;
  const T = success ? 3.0 : 2.7;
  playSeq({ dur: T, onEnd: () => after(),
    update(t, dt) {
      if (t < 1.5) { sky.open = Math.min(1, t / 0.8); pavDim = lerp(1, 0.3, t / 1.5); PINK.emit(-5.4 + rnd(-2, 2), 8.6, 0.6 + rnd(-2, 2), rnd(-1, 1), -1, rnd(-1, 1), 1.2, 1.5, 3, 0.1, 0.05, 0.12, 0, 0.2, 0.8);
        PCAM.override = { pos: new THREE.Vector3(-1.2, 2.2, 6.4), look: new THREE.Vector3(-5.4, 4.2, 0.4) }; if (Math.random() < dt * 4) bolt(PFX, pcam, new THREE.Vector3(-5.4 + rnd(-1.5, 1.5), 9.2, 0.6 + rnd(-1.5, 1.5)), new THREE.Vector3(-5.4 + rnd(-1.5, 1.5), 8.6, 0.6 + rnd(-1.5, 1.5)), 0xc090ff, 0.05, 0.12, 5, 0.5); }
      if (seqEvent(this, 'strike', 1.5)) { bolt(PFX, pcam, new THREE.Vector3(-5.4, 9.5, 0.6), new THREE.Vector3(p.x, p.y, p.z), 0xd0a0ff, 0.3, 0.45, 14, 1.4); PV_.smith.visible = false; flash(0.9, '#e8d8ff'); shake(0.9); hitstop(0.12); SFX.thunder(1.3); POST.chroma = 1; POST.radial = 0.8;
        PCAM.override = { pos: new THREE.Vector3(-3.2, 2.2, 3.6), look: new THREE.Vector3(p.x, p.y + 0.3, p.z) }; }
      if (t > 1.5) {
        if (success) { if (seqEvent(this, 'ok', 1.6)) { w.badge = true; s.userData.bladeMat.userData.U.uBadge.value = 1; SFX.bianzhong(5); } if (Math.random() < 0.5) bolt(PFX, pcam, new THREE.Vector3(p.x + rnd(-0.8, 0.8), p.y + rnd(0, 0.4), p.z), new THREE.Vector3(p.x + rnd(-0.8, 0.8), p.y + rnd(0, 0.4), p.z + rnd(-0.3, 0.3)), Math.random() < 0.5 ? 0xffd060 : 0xb070ff, 0.03, 0.1, 5, 0.25);
          if (seqEvent(this, 'n1', 1.8)) numPop('+' + (fromLv + 1), '#ffe08a', 0.6); if (seqEvent(this, 'n2', 2.3)) { numPop('+' + (fromLv + 2) + ' 渡劫成功', '#ffd060', 0.8); cap('攻击 ×' + prevMul.toFixed(2) + ' → ×' + weaponMul(w).toFixed(2) + ' · 获得渡劫徽记'); } }
        else { if (seqEvent(this, 'fail', 1.6)) { s.userData.bladeMat.userData.U.uCrack.value = 1; SFX.crack(); burstP(PGLOW, p.x, p.y, p.z, 30, 0x777777, { spd: 3, up: 2, life: 0.8, size: 0.2, grav: 8 }); pavDim = 0.2; numPop('渡劫失败 · 剑身裂纹', '#ff9a86', 1.0); cap('等级不变，攻击 -5%；可用陨铁 ×1 修补，不会降级或碎剑'); } }
      }
      s.userData.update(t);
    },
    cleanup() { sky.open = 0; PV_.smith.visible = true; }
  });
}
function playMelt(w, gain, onEnd) {
  camTo('forge'); const s = placeForgeSword(w); const p = forgeSwordPos();
  playSeq({ dur: 1.3, onEnd, update(t, dt) { const k = clamp(t / 0.9, 0, 1); s.position.set(lerp(p.x, -7.4, k), p.y + Math.sin(k * Math.PI) * 1.2, lerp(p.z, 0.2, k)); s.scale.setScalar(1.3 * (1 - k * 0.9)); s.userData.bladeMat.userData.U.uDis.value = k;
    if (seqEvent(this, 'in', 0.9)) { burstP(PGLOW, -7.4, 1.1, 0.4, 50, 0xff8030, { spd: 4, up: 3, life: 0.6, size: 0.3 }); SFX.fire(); numPop('陨铁 +' + gain, '#c8d0e0', 0.9); PV_.mouthU.uI.value = 3; } } , cleanup() { PV_.mouthU.uI.value = 1; } });
}

/* ---------------- 试剑（3 秒，数值与实战一致） ---------------- */
function playTrial(w, prevMul, onEnd) {
  camTo('rack'); PCAM.tp.set(2.4, 3.3, 7.4); PCAM.tl.set(7.6, 1.5, 1.2); const hero = PV_.hero; hero.position.set(5.2, 0, 3.2); hero.rotation.y = Math.atan2(8.4 - 5.2, 1.2 - 3.2);
  const geo = liteSwordGeo(w); const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }), 16); im.count = 0; im.frustumCulled = false; pscene.add(im);
  const st = RUN.st, swords = []; let fireT = 0; const dpos = new THREE.Vector3(8.4, 1.6, 1.2); const aff = st.aff;
  const cur = weaponMul(w); cap('试剑 · 攻击 ×' + (prevMul != null ? prevMul.toFixed(2) + ' → ' : '') + '×' + cur.toFixed(2) + ' · 单剑伤害 ' + st.dmg.toFixed(1) + (activeAffixes(w).length ? ' · 词条 ' + activeAffixes(w).map(a => AFFIX[a.key].n).join(' / ') : ''));
  const pc = patColor(w); let orbitA = 0;
  playSeq({ dur: 3.0, onEnd: () => { pscene.remove(im); geo.dispose(); onEnd && onEnd(); },
    update(t, dt) {
      fireT -= dt; animHero(hero, dt, 0, { cast: true });
      if (fireT <= 0 && t < 2.6) { fireT = Math.max(0.35, st.cd * 0.6); for (let i = 0; i < Math.min(5, st.count); i++) swords.push({ p: new THREE.Vector3(5.2 + rnd(-.5, .5), 1.5 + rnd(0, .6), 3.2 + rnd(-.5, .5)), t: -i * 0.05 }); SFX.swing(); }
      let c = 0; const m4 = new THREE.Matrix4();
      for (let i = swords.length - 1; i >= 0; i--) { const s = swords[i]; s.t += dt; if (s.t < 0) continue; const dir = dpos.clone().sub(s.p); const d = dir.length(); dir.normalize(); s.p.addScaledVector(dir, Math.min(d, 18 * dt));
        PGLOW.emit(s.p.x, s.p.y, s.p.z, 0, 0, 0, 0.2, 0.4, 0.05, pc.r, pc.g, pc.b);
        if (d < 0.3) { swords.splice(i, 1); const crit = Math.random() < st.crit; const dmg = st.dmg * (crit ? 2 : 1); dmgNum(pcam, dpos.x, dpos.y + 1, dpos.z, dmg, crit ? '#ffb040' : '#fff4dc', crit ? 26 : 19); SFX.hit(); burstP(PGLOW, dpos.x, dpos.y, dpos.z, 8, pc.getHex(), { spd: 4, life: 0.3, size: 0.3 });
          PV_.dummy.rotation.z = rnd(-0.12, 0.12);
          if (aff.chain) for (const sp of PV_.sidePosts) { bolt(PFX, pcam, dpos.clone(), sp.position.clone().setY(1.2), 0xb48cff, 0.05, 0.18, 6, 0.4); dmgNum(pcam, sp.position.x, 2, sp.position.z, st.atk * 0.5, '#c9a8ff', 16); }
          if (crit && aff.crit) { ringWave(PFX, dpos.x, 0.1, dpos.z, 2, 0xffb040, 0.35); }
          continue; }
        _q.setFromUnitVectors(_v1.set(0, 0, 1), dir); m4.compose(s.p, _q, _s.set(1, 1, 1)); if (c < 16) im.setMatrixAt(c++, m4); }
      if (aff.orbit) { orbitA += dt * 3; const n = Math.min(6, aff.orbit + 1); for (let i = 0; i < n && c < 16; i++) { const a = orbitA + i / n * 6.28; _e.set(0, a + Math.PI, 0); _q.setFromEuler(_e); m4.compose(_v1.set(5.2 + Math.cos(a) * 1.6, 1.1, 3.2 + Math.sin(a) * 1.6), _q, _s.set(1, 1, 1)); im.setMatrixAt(c++, m4); } }
      if (aff.beam && seqEvent(this, 'beam', 1.4)) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 4).translate(0, 0, 2), tempMat(ADD(pc.getHex()))); b.position.set(5.2, 1.4, 3.2); b.lookAt(dpos); PFX.add(b, 0.35, (o, k) => o.scale.set(1 - k, 1 - k, 1)); dmgNum(pcam, dpos.x, 2.8, dpos.z, st.atk * (1.5 + 0.5 * aff.beam), '#e0f0ff', 22); SFX.zap(); }
      if (aff.wave && seqEvent(this, 'wave', 2.0)) { ringWave(PFX, 5.2, 0.1, 3.2, 5, 0x6fdcff, 0.5); SFX.whoosh(); }
      im.count = c; im.instanceMatrix.needsUpdate = true; PV_.dummy.rotation.z *= 0.9;
    }
  });
}

/* ---------------- 交易：请剑 / 开胚 / 锻造 / 渡劫 / 修补 / 熔炼（先落盘后演出） ---------------- */
const drawCost = () => CFG.drawBase + CFG.drawStep * RUN.drawCount;
const forgeCost = L => CFG.forgeBase + CFG.forgeStep * L;
let FORCE_RARITY = null;
function rollRarity(minR) {
  if (FORCE_RARITY != null) { const r = FORCE_RARITY; FORCE_RARITY = null; return r; }
  const pool = RARITY.map((r, i) => ({ i, p: r.p })).filter(x => x.i >= minR); const tot = pool.reduce((a, b) => a + b.p, 0); let r = Math.random() * tot;
  for (const x of pool) { r -= x.p; if (r <= 0) return x.i; } return pool[pool.length - 1].i;
}
function txGuard() { if (SEQ.active || RUN.txLock) return false; RUN.txLock = true; setTimeout(() => RUN.txLock = false, 250); return true; }
function doDraw(embryo) {
  if (!txGuard()) return;
  const cost = embryo ? 0 : drawCost();
  if (embryo ? RUN.embryos <= 0 : RUN.gold < cost) { SFX.deny(); toast(embryo ? '没有古剑残胚' : '灵石不足（余额不足不扣费）', 'bad'); return; }
  const eventId = uid();
  let minR = 0; if (embryo) minR = 2; else if (RUN.drawCount === 0) minR = 2; else if (RUN.pity >= CFG.pityN) minR = 3;
  const r = rollRarity(minR);
  if (embryo) RUN.embryos--; else { RUN.gold -= cost; RUN.drawCount++; RUN.pity = r >= 3 ? 0 : RUN.pity + 1; }
  const w = makeWeapon(r, embryo ? 'embryo' : 'draw', ++RUN.drawIndex); w.pending = true; RUN.weapons.push(w);
  RUN.bestRarity = Math.max(RUN.bestRarity, r); RUN.events.add(eventId); RUN.stats.draws++; RUN.drawDist[r]++;
  track('draw_result', { eventId, rarity: RARITY[r].n, cost, pity: RUN.pity, embryo: !!embryo, hash: w.genomeHash.slice(0, 16) });
  renderPavPanel();
  playDraw(w, () => { });
}
function decideNew(w, act) {
  hide('result'); w.pending = false;
  if (act === 'melt') { meltWeapon(w, true); return; }
  if (act === 'equip') { const prev = weaponMul(equipped()); RUN.equippedId = w.weaponId; refreshWeaponVisual(); RUN.st = swordStats(); toast('已装备：' + w.name, 'good'); afterHold(() => playTrial(w, prev, () => { camTo('altar'); renderPavPanel(); })); }
  else { toast('已收入阁：' + w.name, ''); afterHold(() => playTrial(w, null, () => { camTo('altar'); renderPavPanel(); })); }
}
function afterHold(cb) { if (RUN.weapons.length > CFG.maxWeapons) { showFullChoice(cb); } else cb(); rebuildRack(); renderPavPanel(); }
function showFullChoice(cb) {
  show('ovFull'); const box = $('fullList'); box.innerHTML = '';
  RUN.weapons.forEach(w => { const d = document.createElement('div'); d.className = 'wcard' + (w.weaponId === RUN.equippedId ? ' eq' : ''); const cv = document.createElement('canvas'); cv.width = 144; cv.height = 144; d.appendChild(cv); drawThumb(w, cv);
    const t = document.createElement('div'); t.className = 't'; t.innerHTML = '<b class="rar' + w.rarity + '">' + w.name + '</b> +' + w.level + '<br>' + RARITY[w.rarity].n + '品 · 攻击 ×' + weaponMul(w).toFixed(2) + (w.weaponId === RUN.equippedId ? ' · 装备中' : ''); d.appendChild(t);
    const ops = document.createElement('div'); ops.className = 'ops'; const b = document.createElement('button'); b.className = 'btn red'; b.textContent = w.tutorial ? '丢弃' : '熔炼 +' + CFG.meltIron[w.rarity] + ' 陨铁'; b.onclick = () => { hide('ovFull'); if (w.tutorial) { removeWeapon(w); toast('已丢弃教学铁剑', ''); } else meltWeapon(w, false); rebuildRack(); renderPavPanel(); cb && setTimeout(cb, 50); }; ops.appendChild(b); d.appendChild(ops); box.appendChild(d); });
}
function removeWeapon(w) { const i = RUN.weapons.indexOf(w); if (i >= 0) RUN.weapons.splice(i, 1); w.status = 'MELTED'; if (RUN.equippedId === w.weaponId) { RUN.equippedId = RUN.weapons[0].weaponId; refreshWeaponVisual(); } }
function meltWeapon(w, play) {
  if (w.tutorial) { toast('教学铁剑不可熔炼', 'bad'); return; } if (RUN.weapons.length <= 1) { toast('至少保留一把神兵', 'bad'); return; }
  const gain = CFG.meltIron[w.rarity]; removeWeapon(w); RUN.iron += gain; track('melt', { rarity: RARITY[w.rarity].n, gain }); rebuildRack(); renderPavPanel();
  if (play) playMelt(w, gain, () => { camTo('altar'); renderPavPanel(); }); else toast('熔炼完成：陨铁 +' + gain, 'good');
}
function doForge(ordeal) {
  if (!txGuard()) return; const w = equipped(), L = w.level, capL = CFG.realmCaps[RUN.realm], target = L + (ordeal ? 2 : 1);
  const why = forgeBlock(w, ordeal); if (why) { SFX.deny(); toast(why, 'bad'); return; }
  const cost = forgeCost(L); let iron = 0; for (let l = L + 1; l <= target; l++) iron += CFG.milestoneIron[l] || 0;
  const rev = w.revision, prevMul = weaponMul(w), fromStage = stageOf(L);
  RUN.gold -= cost; RUN.stats.forges++;
  let success = true;
  if (ordeal) { success = Math.random() < CFG.ordeal[L]; if (success) { RUN.iron -= iron; w.level = target; w.forge.push(CFG.forgeAtk, CFG.forgeAtk); } else { w.crack = true; } }
  else { RUN.iron -= iron; w.level = target; w.forge.push(CFG.forgeAtk); }
  w.revision = rev + 1; updateCertBest(w); RUN.statsDirty = true; RUN.st = swordStats();
  track('forge_result', { ordeal: !!ordeal, from: L, to: w.level, success, cost, iron: success ? iron : 0 });
  if (ordeal) track('ordeal_choice', { level: L, success });
  const toStage = stageOf(w.level), newAff = w.affixes.filter(a => a.at > L && a.at <= w.level);
  const finish = () => { refreshWeaponVisual(); RUN.st = swordStats(); rebuildRack(); renderPavPanel(); camTo('forge'); };
  const trial = () => playTrial(w, prevMul, finish);
  if (ordeal) playOrdeal(w, success, L, prevMul, () => { if (success && toStage > fromStage) playForgeMilestone(w, fromStage, toStage, newAff, trial); else if (success) trial(); else { finish(); showCrackCard(w); } });
  else if (toStage > fromStage) playForgeMilestone(w, fromStage, toStage, newAff, trial);
  else playForgeNormal(w, prevMul, trial);
}
function forgeBlock(w, ordeal) {
  const L = w.level, capL = CFG.realmCaps[RUN.realm], target = L + (ordeal ? 2 : 1);
  if (target > 9) return '已达 P0 锻造上限 +9';
  if (target > capL) return '境界上限：' + REALMS[RUN.realm].name + '期主剑最高 +' + capL;
  if (ordeal && (L < 5 || L > 7)) return '渡劫锻造仅在 +5 ～ +7 开放';
  if (RUN.gold < forgeCost(L)) return '灵石不足（需 ' + forgeCost(L) + '）';
  let iron = 0; for (let l = L + 1; l <= target; l++) iron += CFG.milestoneIron[l] || 0; if (RUN.iron < iron) return '陨铁不足（里程碑需 ' + iron + '）';
  return null;
}
function doRepair() { if (!txGuard()) return; const w = equipped(); if (!w.crack) return; if (RUN.iron < 1) { SFX.deny(); toast('陨铁不足', 'bad'); return; } RUN.iron -= 1; w.crack = false; w.revision++; RUN.st = swordStats(); refreshWeaponVisual(); SFX.metal(1.3); SFX.ring(1.2); toast('裂纹已修补，攻击恢复', 'good'); track('repair', {}); renderPavPanel(); hide('result'); placeForgeSword(w); }
function showCrackCard(w) { const R = $('result'); show('result'); drawResultLoop(w); $('rName').innerHTML = '<span class="rar' + w.rarity + '">' + w.name + '</span>'; $('rMeta').textContent = '渡劫失败 · 等级保持 +' + w.level + ' · 剑身裂纹（攻击 -5%）'; $('rStats').innerHTML = ''; $('rAffix').innerHTML = ''; $('rComment').textContent = '雷光暗灭，剑身留痕。天工之剑，不碎不折——以陨铁补之，锋芒如故。'; $('rHash').textContent = '';
  $('rSeal').innerHTML = '雷<br>痕'; $('rBtns').innerHTML = ''; const b1 = btn('陨铁修补（陨铁 ×1）', 'red', () => doRepair()); b1.disabled = RUN.iron < 1; $('rBtns').append(b1, btn('稍后再说', '', () => hide('result'))); }
function showMilestoneCard(w, stage, newAff, onNext) {
  show('result'); drawResultLoop(w); $('rName').innerHTML = '<span class="rar' + w.rarity + '">' + w.name + '</span>'; $('rMeta').textContent = '+' + w.level + ' · 形态质变：' + FORMS[stage].n + ' · 攻击 ×' + weaponMul(w).toFixed(2);
  $('rStats').innerHTML = '<div class="row"><span>形态</span><b>' + ['粗铁剑身、旧布柄', '褪锈、古篆浮现、玉色灵纹', '剑格展开、分段悬浮、灵核与剑气', '背后八卦剑轮、幻影副剑、五行法环'][stage] + '</b></div>';
  $('rAffix').innerHTML = newAff.length ? '<div style="margin:8px 0;font-size:13px">揭晓新词条：</div>' + newAff.map(a => '<span class="affix">' + AFFIX[a.key].n + ' ' + ROMAN[a.s] + '</span> <span style="font-size:12px;color:#bbb">' + AFFIX[a.key].d(a.s) + '</span><br>').join('') : '';
  $('rComment').textContent = '剑随境长，形随心变。'; $('rHash').textContent = 'genomeHash ' + w.genomeHash; $('rSeal').innerHTML = FORMS[stage].n.split('').join('<br>');
  $('rBtns').innerHTML = ''; $('rBtns').append(btn('试剑', 'teal', () => { hide('result'); onNext && onNext(); }));
}

/* ---------------- 结果卡 ---------------- */
let resultLoopW = null; const resultObj = { sw: null };
function drawResultLoop(w) { resultLoopW = w; if (resultObj.sw) resultObj.sw.userData.dispose(); resultObj.sw = buildSword(w); }
function updateResultCanvas(t) {
  if (!resultLoopW || $('result').classList.contains('hidden')) return; const cv = $('rCanvas'), x = cv.getContext('2d');
  resultObj.sw.userData.update(t); pvDraw(resultObj.sw, x, cv.width, cv.height, { rotY: t * 0.8, pad: 1.05 });
}
function btn(text, cls, fn) { const b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.innerHTML = text; b.onclick = () => { SFX.ui(); fn(); }; return b; }
function affixHtml(w, showLocked = true) {
  return w.affixes.map(a => { const on = w.level >= a.at; if (!on && !showLocked) return ''; return on ? '<span class="affix" title="' + AFFIX[a.key].d(a.s) + '">' + AFFIX[a.key].n + ' ' + ROMAN[a.s] + '</span>' : '<span class="affix lock">？？？ +' + a.at + ' 揭晓</span>'; }).join('');
}
function showResult(w, onEnd) {
  show('result'); drawResultLoop(w); const R = RARITY[w.rarity];
  $('rName').innerHTML = '<span class="rar' + w.rarity + '">' + w.name + '</span>';
  $('rMeta').innerHTML = '<b class="rar' + w.rarity + '">' + R.n + '品 ' + R.key + '</b> · 五行 <b style="color:' + ELEM[w.element].css + '">' + ELEM[w.element].n + '</b> · ' + R.tex + ' · 编号 ' + w.serial;
  const res = ['metal', 'water', 'fire'].includes(w.element) ? '同系共鸣：' + ELEM[w.element].n + '灵根出现率 +30%，伤害 +10%' : '无五行：不触发共鸣';
  $('rStats').innerHTML = '<div class="row"><span>攻击倍率</span><b>×' + R.mult.toFixed(2) + '</b></div><div class="row"><span>外观</span><b>' + NAME.bladeN[w.visual.blade] + ' · ' + NAME.guardN[w.visual.guard] + ' · ' + NAME.patN[w.visual.pattern] + ' · ' + NAME.palN[w.visual.palette] + '</b></div><div class="row"><span>五行</span><b style="font-size:12px">' + res + '</b></div>';
  $('rAffix').innerHTML = '<div style="margin:8px 0 4px;font-size:13px;color:#cfc6ad">词条（出厂 ' + R.aff + ' 条，+3/+6/+9 各揭晓 1 条）</div>' + affixHtml(w);
  $('rComment').textContent = '鉴宝师：' + w.comment; $('rHash').textContent = 'genomeHash ' + w.genomeHash;
  $('rSeal').innerHTML = artImg('ui_seal') ? '<img src="assets/ui_seal.png" style="width:78px">' : '天工<br>之印';
  const full = RUN.weapons.length > CFG.maxWeapons;
  $('rBtns').innerHTML = '';
  $('rBtns').append(btn('装备<small>出战并试剑</small>', '', () => decideNew(w, 'equip')), btn('收入阁<small>' + (full ? '持有已满，需取舍' : '持有 ' + RUN.weapons.length + '/3') + '</small>', 'teal', () => decideNew(w, 'keep')), btn('熔炼<small>陨铁 +' + CFG.meltIron[w.rarity] + '</small>', 'red', () => decideNew(w, 'melt')));
  rebuildRack();
}

/* ---------------- 阁内界面 ---------------- */
let pavStation = 'altar';
function buildPavNav() {
  const nav = $('pavNav'); nav.innerHTML = '';
  for (const k of ['altar', 'forge', 'rack', 'archive', 'rest']) { const s = STATIONS[k]; const b = document.createElement('button'); b.className = 'nav' + (k === pavStation ? ' on' : ''); b.innerHTML = s.n + '<small>' + s.s + '</small>'; b.onclick = () => { if (SEQ.active) return; SFX.ui(); pavStation = k; camTo(k); buildPavNav(); renderPavPanel(); placeHero(); }; nav.appendChild(b); }
}
function placeHero() { const s = STATIONS[pavStation].stand; PV_.hero.position.set(s[0], 0, s[1]); const L = STATIONS[pavStation].look; PV_.hero.rotation.y = Math.atan2(L[0] - s[0], L[2] - s[1]); }
function drawThumb(w, cv) { const sw = buildSword(w); pvDraw(sw, cv.getContext('2d'), cv.width, cv.height, { rotZ: -Math.PI / 4, rotY: 0.3, pad: 1.0, pw: 300, ph: 300 }); sw.userData.dispose(); }
function renderPavPanel() {
  if (!RUN || !RUN.inPav) return;
  const p = $('pavPanel'); const w = equipped(); let h = '';
  $('pavRes').innerHTML = '<span>灵石 <b>' + RUN.gold + '</b></span><span>陨铁 <b>' + RUN.iron + '</b></span><span>残胚 <b>' + RUN.embryos + '</b></span><span>灵核 <b>' + RUN.cores + '</b></span>';
  if (pavStation === 'altar') {
    const c = drawCost(); const pityTxt = RUN.drawCount === 0 ? '本局首次请剑：必出灵品及以上' : '玄品保底：' + RUN.pity + ' / ' + CFG.pityN + '（连续 5 次未出玄品，第 6 次必出）';
    h += '<h2>万剑台 · 请剑</h2><div class="sub">结果在点击瞬间判定并落盘，演出只负责揭示；长按 Space 可跳过</div>';
    h += '<div class="probs">' + RARITY.map(r => '<div style="border-color:' + r.css + '"><b style="color:' + r.css + '">' + r.n + '</b><br>' + r.p + '%</div>').join('') + '</div>';
    h += '<div class="row"><span>本次价格</span><b>' + c + ' 灵石</b></div><div class="row"><span>保底进度</span><b style="font-size:12px">' + pityTxt + '</b></div><div class="row"><span>已请剑</span><b>' + RUN.drawCount + ' 次（下次价格 +20）</b></div>';
    h += '<div class="btnRow"><button class="btn big" id="bDraw" ' + (RUN.gold < c ? 'disabled' : '') + '>请 剑<small>' + c + ' 灵石</small></button></div>';
    h += '<div class="btnRow"><button class="btn teal" id="bEmbryo" ' + (RUN.embryos <= 0 ? 'disabled' : '') + '>开启古剑残胚（免费 · 灵品起）<small>持有 ' + RUN.embryos + '</small></button></div>';
    h += '<div class="tip">每把神兵由 128 位基因种子生成唯一的 genomeHash，外观、名称、词条都由哈希确定性派生——同一哈希永远得到同一把剑。</div>';
  } else if (pavStation === 'forge') {
    const L = w.level, capL = CFG.realmCaps[RUN.realm], nxt = L + 1, ms = [3, 6, 9].find(x => x > L);
    h += '<h2>天工炉 · 锻造</h2><div class="sub">普通锻造必定成功，每级攻击 +8%；+3 / +6 / +9 形态质变并揭晓新词条</div>';
    h += '<div class="wcard eq"><canvas id="fThumb" width="144" height="144"></canvas><div class="t"><b class="rar' + w.rarity + '">' + w.name + '</b> <b>+' + L + '</b>' + (w.badge ? ' <span style="color:#ffd060">⚡渡劫徽记</span>' : '') + (w.crack ? ' <span style="color:#ff8a70">裂纹</span>' : '') + '<br>' + FORMS[stageOf(L)].n + ' · 攻击 ×' + weaponMul(w).toFixed(2) + '<br>' + affixHtml(w) + '</div></div>';
    h += '<div class="row"><span>境界上限</span><b>' + REALMS[RUN.realm].name + ' · 最高 +' + capL + '</b></div>';
    if (L < 9) { h += '<div class="row"><span>下一级费用</span><b>' + forgeCost(L) + ' 灵石' + (CFG.milestoneIron[nxt] ? ' + 陨铁 ' + CFG.milestoneIron[nxt] : '') + '</b></div>'; if (ms) h += '<div class="row"><span>下一里程碑</span><b>+' + ms + ' ' + FORMS[[0, 3, 6, 9].indexOf(ms)].n + '</b></div>'; }
    const b1 = forgeBlock(w, false), b2 = forgeBlock(w, true);
    h += '<div class="btnRow"><button class="btn big" id="bForge" ' + (b1 ? 'disabled' : '') + '>稳妥锻造<small>+' + nxt + ' · 必成</small></button></div>' + (b1 ? '<div class="warnTxt">' + b1 + '</div>' : '');
    if (L >= 5 && L <= 7) { const pr = CFG.ordeal[L]; h += '<div class="btnRow"><button class="btn red big" id="bOrdeal" ' + (b2 ? 'disabled' : '') + '>渡劫锻造<small>+' + L + ' → +' + (L + 2) + ' · 成功率 ' + Math.round(pr * 100) + '%（真实概率）</small></button></div>' + (b2 ? '<div class="warnTxt">' + b2 + '</div>' : '') + '<div class="tip">失败：等级不变，剑身裂纹（攻击 -5%），灵石不退；不会降级、不会碎剑。成功：一次升两级，跨越的里程碑一并触发，并获得金紫电弧徽记。</div>'; }
    else if (L < 5) h += '<div class="tip">+5 起可选「渡劫锻造」：公开真实概率，成功跳两级。</div>';
    if (w.crack) h += '<div class="btnRow"><button class="btn red" id="bRepair" ' + (RUN.iron < 1 ? 'disabled' : '') + '>陨铁修补（陨铁 ×1）</button></div>';
    h += '<div class="tip">节拍淬火：' + (SET.quench ? '已开启（光环收到金圈时按 Space，完美 +10%）' : '已关闭') + '，可在设置中切换。</div>';
  } else if (pavStation === 'rack') {
    h += '<h2>剑架 · 演武桩</h2><div class="sub">最多持有 3 把；只有装备的主剑参战；熔炼只产陨铁</div><div id="rackList"></div>';
  } else if (pavStation === 'archive') {
    h += '<h2>剑灵图鉴</h2><div class="sub">局外只保留图鉴（只展示、不加战力）；共 ' + ARCH.certificates.length + ' 把独一无二的神兵</div><div id="archMini" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px"></div><div class="btnRow"><button class="btn" id="bArchFull">打开完整图鉴</button></div>';
  } else {
    h += '<h2>整备</h2><div class="sub">阁内每秒回复 10% 生命，灵火补满；阁内绝对安全</div><div class="row"><span>生命</span><b>' + Math.ceil(P.hp) + ' / ' + P.maxHp + '</b></div><div class="row"><span>灵火</span><b>' + Math.round(RUN.fuel) + '%</b></div><div class="row"><span>警戒度</span><b>' + RUN.alert.toFixed(1) + '（今夜怪潮 ×' + (1 + RUN.alert / 50).toFixed(2) + '）</b></div>';
    h += '<div class="tip">' + (RUN.phaseKey === 'night' ? '夜战入阁：本次剩余 ' + Math.ceil(RUN.pavTimeLeft) + ' 秒；阁外怪物正在门廊集结。' : '白天与黄昏入阁不限次数与时长，但阁内时间同样流逝。') + '</div>';
  }
  p.innerHTML = h;
  const on = (id, fn) => { const e = $(id); if (e) e.onclick = () => { SFX.ui(); fn(); }; };
  on('bDraw', () => doDraw(false)); on('bEmbryo', () => doDraw(true)); on('bForge', () => doForge(false)); on('bOrdeal', () => doForge(true)); on('bRepair', doRepair); on('bArchFull', () => openArchive());
  if ($('fThumb')) drawThumb(w, $('fThumb'));
  if ($('rackList')) { const box = $('rackList'); RUN.weapons.forEach(x => { const d = document.createElement('div'); d.className = 'wcard' + (x.weaponId === RUN.equippedId ? ' eq' : ''); const cv = document.createElement('canvas'); cv.width = 144; cv.height = 144; d.appendChild(cv); drawThumb(x, cv);
    const t = document.createElement('div'); t.className = 't'; t.innerHTML = '<b class="rar' + x.rarity + '">' + x.name + '</b> +' + x.level + (x.crack ? ' <span style="color:#ff8a70">裂纹</span>' : '') + '<br>' + RARITY[x.rarity].n + '品 · ' + ELEM[x.element].n + ' · ×' + weaponMul(x).toFixed(2) + '<br>' + affixHtml(x, false); d.appendChild(t);
    const ops = document.createElement('div'); ops.className = 'ops';
    if (x.weaponId !== RUN.equippedId) ops.append(btn('装备', '', () => { const prev = weaponMul(equipped()); RUN.equippedId = x.weaponId; refreshWeaponVisual(); RUN.st = swordStats(); renderPavPanel(); playTrial(x, prev, () => { camTo('rack'); renderPavPanel(); }); }));
    else ops.append(btn('试剑', 'teal', () => playTrial(x, null, () => { camTo('rack'); renderPavPanel(); })));
    if (!x.tutorial && RUN.weapons.length > 1) ops.append(btn('熔炼 +' + CFG.meltIron[x.rarity], 'red', () => meltWeapon(x, true)));
    if (!x.tutorial) ops.append(btn('证书', '', () => openCert(ARCH.certificates.find(c => c.genomeHash === x.genomeHash), x)));
    d.appendChild(ops); box.appendChild(d); }); }
  if ($('archMini')) { const box = $('archMini'); ARCH.certificates.slice(-9).reverse().forEach(c => { const d = document.createElement('div'); d.className = 'acard'; const cv = document.createElement('canvas'); cv.width = 136; cv.height = 136; cv.style.width = cv.style.height = '96px'; d.appendChild(cv); drawThumb(weaponFromCert(c), cv); d.insertAdjacentHTML('beforeend', '<b class="rar' + c.rarityIdx + '">' + c.name + '</b>' + c.serial); d.onclick = () => openCert(c); box.appendChild(d); }); }
}
function updateInterior(dt, t) {
  PV_.ring.userData.spin = PV_.ring.userData.spin || 1;
  PV_.ring.children.forEach((s, i) => { s.userData.a += dt * 0.35 * PV_.ring.userData.spin; const a = s.userData.a; s.position.set(Math.cos(a) * 3.0, Math.sin(t * 1.5 + i) * 0.15, Math.sin(a) * 3.0); s.rotation.set(-Math.PI / 2 + 0.2, 0, -a); });
  PV_.altarArr.rotation.z += dt * 0.2;
  PV_.sky.forEach(g => { const u = g.userData; u.l.position.x = -1 - u.open * 2; u.r.position.x = 1 + u.open * 2; u.skyP.material.opacity = u.open; u.skyP.material.color.set(RUN && RUN.phaseKey === 'day' ? 0xbfd8ff : 0x403060); });
  const d = pavDim; PV_.hemi.intensity = PV_.lightBase.hemi * d; PV_.key.intensity = PV_.lightBase.key * d; PV_.altarLight.intensity = PV_.lightBase.altar * (0.5 + d); PV_.lanterns.forEach(l => l.userData.gl.material.opacity = 0.8 * d);
  PV_.altarLight.color.set(RARITY[RUN ? RUN.bestRarity : 0].hex); PV_.mouthU.uI.value = Math.max(PV_.mouthU.uI.value, 0.8);
  if (Math.random() < 0.3) PGLOW.emit(-7.6 + rnd(-0.4, 0.4), 1.0, -0.1, rnd(-0.3, 0.3), rnd(1, 2.5), rnd(0, 0.5), 0.8, 0.12, 0.02, 1, 0.55, 0.15, -0.5);
  if (!SEQ.active) animHero(PV_.hero, dt, 0);
  const sm = PV_.smith.userData; if (!SEQ.active) sm.armR.rotation.x = -0.4 + Math.sin(t * 1.3) * 0.05;
  PV_.rackSlots.forEach(s => s.userData.update(t)); if (shown) shown.userData.update(t);
  PFX.update(dt); PGLOW.update(dt); PINK.update(dt);
}