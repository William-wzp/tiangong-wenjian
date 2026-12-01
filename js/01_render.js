'use strict';
/* ==========================================================
 * 01 render：渲染器、后处理、卡通材质、描边、程序贴图、粒子、特效、预警、伤害数字
 * ========================================================== */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const PIXEL_RATIO = Math.min(devicePixelRatio || 1, QS.get('low') === '1' ? 1 : 1.5);
renderer.setPixelRatio(PIXEL_RATIO);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const UTIME = { value: 0 };   // 全局时间 uniform（共享）

/* ---------------- 后处理：径向模糊 / 色差 / 暗角 / 饱和度 / 水墨调色 / 颗粒 ---------------- */
const POST = { rt: null, scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mat: null,
  radial: 0, chroma: 0, sat: 1, ink: 0, vig: 0.55, center: new THREE.Vector2(0.5, 0.5), tint: new THREE.Color(1, 1, 1) };
function makeRT(w, h) {
  const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat };
  if (renderer.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget) { const rt = new THREE.WebGLMultisampleRenderTarget(w, h, o); rt.samples = 4; return rt; }
  return new THREE.WebGLRenderTarget(w, h, o);
}
POST.mat = new THREE.ShaderMaterial({
  uniforms: { tD: { value: null }, uC: { value: POST.center }, uRad: { value: 0 }, uChr: { value: 0 }, uSat: { value: 1 }, uInk: { value: 0 }, uVig: { value: 0.55 }, uT: UTIME, uTint: { value: POST.tint } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: [
    'uniform sampler2D tD; uniform vec2 uC; uniform float uRad,uChr,uSat,uInk,uVig,uT; uniform vec3 uTint; varying vec2 vUv;',
    'float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }',
    'void main(){ vec2 d=vUv-uC; vec3 col;',
    ' if(uRad>0.001){ col=vec3(0.); for(int i=0;i<12;i++){ float s=1.-uRad*0.22*float(i)/11.; col+=texture2D(tD,uC+d*s).rgb; } col/=12.; } else col=texture2D(tD,vUv).rgb;',
    ' if(uChr>0.001){ float c=uChr*0.018; vec3 cc; cc.r=texture2D(tD,vUv+d*c).r; cc.g=col.g; cc.b=texture2D(tD,vUv-d*c).b; col=mix(col,cc,0.85); }',
    ' float l=dot(col,vec3(.299,.587,.114)); col=mix(vec3(l),col,uSat);',
    ' vec3 inkc=mix(vec3(.95,.92,.84),vec3(.06,.05,.05),smoothstep(0.03,0.32,l)); col=mix(col,inkc,uInk);',
    ' col*=uTint;',
    ' float v=smoothstep(1.05,0.25,length(d*vec2(1.15,1.))); col*=mix(1.,v,uVig);',
    ' col+=(h(vUv*vec2(1311.,977.)+fract(uT*7.))-0.5)*0.03;',
    ' gl_FragColor=vec4(col,1.); }'].join('\n'),
  depthTest: false, depthWrite: false
});
POST.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), POST.mat));
function resizeAll() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  const pw = Math.floor(w * PIXEL_RATIO), ph = Math.floor(h * PIXEL_RATIO);
  if (!POST.rt) POST.rt = makeRT(pw, ph); else POST.rt.setSize(pw, ph);
  for (const c of CAMS) { c.aspect = w / h; c.updateProjectionMatrix(); }
  for (const p of PSYSTEMS) p.updateScale();
  const ik = $('inkfx'); ik.width = Math.floor(w / 2); ik.height = Math.floor(h / 2);
}
const CAMS = [];
function renderFrame(scene, cam) {
  const u = POST.mat.uniforms;
  if (!LOWFX()) {
    u.tD.value = POST.rt.texture; u.uRad.value = POST.radial; u.uChr.value = POST.chroma; u.uSat.value = POST.sat; u.uInk.value = POST.ink; u.uVig.value = POST.vig;
    renderer.setRenderTarget(POST.rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(POST.scene, POST.cam);
    $('vign').style.display = 'none';
  } else { renderer.setRenderTarget(null); renderer.render(scene, cam); $('vign').style.display = ''; }
}

/* ---------------- 屏闪 / 震屏 / 顿帧 / 慢动作 ---------------- */
const TIME = { scale: 1, hitstop: 0, slow: 0, slowScale: 1 };
const SHAKE = { amt: 0 };
function shake(a) { if (!SET.shake) return; SHAKE.amt = Math.max(SHAKE.amt, a * (LOWFX() ? 0.5 : 1)); }
function hitstop(t) { TIME.hitstop = Math.max(TIME.hitstop, t); }
function slowmo(t, s = 0.25) { TIME.slow = Math.max(TIME.slow, t); TIME.slowScale = s; }
const FLASH = { a: 0, col: '#fff' };
function flash(a, col = '#ffffff') { FLASH.a = Math.max(FLASH.a, a * SET.flash); FLASH.col = col; $('flash').style.background = col; }
function updateScreenFx(rdt) {
  FLASH.a = Math.max(0, FLASH.a - rdt * 2.2); $('flash').style.opacity = FLASH.a.toFixed(3);
  SHAKE.amt = Math.max(0, SHAKE.amt - rdt * 2.6);
  POST.radial = Math.max(0, POST.radial - rdt * 1.6); POST.chroma = Math.max(0, POST.chroma - rdt * 1.5);
}

/* ---------------- 卡通材质 / 描边 ---------------- */
const TOON_GRAD = (() => { const d = new Uint8Array([95, 95, 95, 255, 175, 175, 175, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
const _tmCache = {};
function TM(color, o) {
  if (!o) { const k = 'c' + color; if (_tmCache[k]) return _tmCache[k]; return (_tmCache[k] = new THREE.MeshToonMaterial({ color, gradientMap: TOON_GRAD })); }
  return new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: TOON_GRAD }, o));
}
const BM = (color, o) => new THREE.MeshBasicMaterial(Object.assign({ color }, o || {}));
const ADD = (color, o) => new THREE.MeshBasicMaterial(Object.assign({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }, o || {}));
const _olm = {};
function outlineMat(th, color = 0x0d0c0b) {
  const k = th.toFixed(4) + '_' + color; if (_olm[k]) return _olm[k];
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position) + normalize(normal) * ' + th.toFixed(4) + ';'); };
  m.customProgramCacheKey = () => 'ol' + k;
  return (_olm[k] = m);
}
function addOutline(mesh, th = 0.03) { const o = new THREE.Mesh(mesh.geometry, outlineMat(th)); o.userData.isOutline = true; o.castShadow = false; mesh.add(o); return o; }
function outlineAll(group, th = 0.03, skip) {
  const list = []; group.traverse(o => { if (o.isMesh && !o.userData.isOutline && !o.userData.noOutline && (!skip || !skip(o))) list.push(o); });
  list.forEach(m => addOutline(m, th / Math.max(0.2, (m.scale.x + m.scale.y + m.scale.z) / 3)));
}
function shadowAll(g, cast = true, recv = false) { g.traverse(o => { if (o.isMesh && !o.userData.isOutline) { o.castShadow = cast; o.receiveShadow = recv; } }); }

/* 合并几何（带顶点色），用于实例化与静态合批 */
function mergeParts(parts) {
  let n = 0; const geos = parts.map(p => { let g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone(); if (p.m) g.applyMatrix4(p.m); if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return g; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0; const c = new THREE.Color();
  geos.forEach((g, i) => { const cnt = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    c.set(parts[i].c == null ? 0xffffff : parts[i].c); for (let k = 0; k < cnt; k++) { col[(o + k) * 3] = c.r; col[(o + k) * 3 + 1] = c.g; col[(o + k) * 3 + 2] = c.b; }
    o += cnt; g.dispose(); });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere(); return out;
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _s = new THREE.Vector3();
function MX(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy, sz) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _v1.set(x, y, z); _s.set(sx, sy == null ? sx : sy, sz == null ? sx : sz); return new THREE.Matrix4().compose(_v1, _q, _s); }

/* ---------------- 程序贴图 ---------------- */
function mkTex(w, h, fn, repeat) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); fn(x, w, h); const t = new THREE.CanvasTexture(c); if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.anisotropy = 4; return t; }
function drawRune(x, cx, cy, s, r) {
  const n = 3 + Math.floor(r() * 3); x.beginPath();
  for (let i = 0; i < n; i++) { const t = r(); const ax = cx + (r() - 0.5) * s, ay = cy + (r() - 0.5) * s;
    if (t < 0.45) { x.moveTo(ax, ay); x.lineTo(ax + (r() - 0.5) * s, ay + (r() - 0.5) * s * 0.3); }
    else if (t < 0.75) { x.moveTo(ax, ay); x.lineTo(ax + (r() - 0.5) * s * 0.3, ay + (r() - 0.5) * s); }
    else { x.moveTo(ax + s * 0.18, ay); x.arc(ax, ay, s * 0.18, 0, Math.PI * (1 + r())); } }
  x.stroke();
}
const TEX = {};
TEX.glow = mkTex(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.65)'); g.addColorStop(0.6, 'rgba(255,255,255,.15)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
TEX.spark = mkTex(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 20); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  x.globalCompositeOperation = 'lighter'; for (const a of [0, Math.PI / 2]) { x.save(); x.translate(64, 64); x.rotate(a); const l = x.createLinearGradient(-64, 0, 64, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.5, 'rgba(255,255,255,1)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(-64, -2, 128, 4); x.restore(); } });
TEX.ink = mkTex(128, 128, x => { const r = mulberry32(7); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r() * 30, s = 8 + r() * 22; const g = x.createRadialGradient(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 0, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, s); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } });
TEX.ring = mkTex(256, 256, x => { x.strokeStyle = '#fff'; x.lineWidth = 10; x.shadowColor = '#fff'; x.shadowBlur = 16; x.beginPath(); x.arc(128, 128, 110, 0, 6.29); x.stroke(); });
TEX.array = mkTex(1024, 1024, (x, w) => {
  const c = 512, r = mulberry32(42); x.translate(c, c); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 6;
  const circ = (rad, lw) => { x.lineWidth = lw; x.beginPath(); x.arc(0, 0, rad, 0, 6.2832); x.stroke(); };
  circ(500, 8); circ(470, 3); circ(380, 6); circ(350, 2); circ(220, 5); circ(200, 2); circ(90, 4);
  x.font = 'bold 34px STKaiti, KaiTi, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const words = '天地玄黄宇宙洪荒日月盈昃辰宿列张寒来暑往秋收冬藏金生丽水玉出昆冈剑号巨阙珠称夜光';
  for (let i = 0; i < 36; i++) { x.save(); x.rotate(i / 36 * 6.2832); x.fillText(words[i % words.length], 0, -425); x.restore(); }
  x.lineWidth = 3; for (let i = 0; i < 8; i++) { x.save(); x.rotate(i / 8 * 6.2832); x.lineWidth = 3; drawRune(x, 0, -285, 70, r); x.beginPath(); x.moveTo(0, -350); x.lineTo(0, -220); x.stroke(); x.restore(); }
  x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * 6.2832 * 2 - Math.PI / 2; const px = Math.cos(a) * 350, py = Math.sin(a) * 350; i ? x.lineTo(px, py) : x.moveTo(px, py); }
  x.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 - Math.PI / 2, b = (i + 2) / 6 * 6.2832 - Math.PI / 2; x.moveTo(Math.cos(a) * 350, Math.sin(a) * 350); x.lineTo(Math.cos(b) * 350, Math.sin(b) * 350); } x.stroke();
  const tri = ['111', '110', '101', '100', '011', '010', '001', '000'];
  for (let i = 0; i < 8; i++) { x.save(); x.rotate(i / 8 * 6.2832); for (let k = 0; k < 3; k++) { const y = -150 + k * 18; if (tri[i][k] === '1') x.fillRect(-26, y, 52, 9); else { x.fillRect(-26, y, 21, 9); x.fillRect(5, y, 21, 9); } } x.restore(); }
  x.beginPath(); x.arc(0, 0, 60, 0, 6.2832); x.lineWidth = 3; x.stroke();
});
TEX.taiji = mkTex(512, 512, x => { x.translate(256, 256); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 240, -Math.PI / 2, Math.PI / 2); x.arc(0, 120, 120, Math.PI / 2, -Math.PI / 2, true); x.arc(0, -120, 120, Math.PI / 2, -Math.PI / 2, false); x.fill();
  x.fillStyle = 'rgba(255,255,255,0.25)'; x.beginPath(); x.arc(0, 0, 240, Math.PI / 2, -Math.PI / 2); x.arc(0, -120, 120, -Math.PI / 2, Math.PI / 2, false); x.arc(0, 120, 120, -Math.PI / 2, Math.PI / 2, true); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(0, -120, 34, 0, 6.29); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.arc(0, 120, 34, 0, 6.29); x.fill();
  x.strokeStyle = '#fff'; x.lineWidth = 8; x.beginPath(); x.arc(0, 0, 246, 0, 6.29); x.stroke(); });
TEX.talisman = mkTex(64, 160, (x, w, h) => { x.fillStyle = '#e8c35a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b3241a'; x.lineWidth = 3; x.strokeRect(5, 5, w - 10, h - 10); x.lineWidth = 3.4; const r = mulberry32(5); for (let i = 0; i < 4; i++) drawRune(x, 32, 30 + i * 33, 34, r); });
TEX.crack = mkTex(512, 512, x => { x.strokeStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 10; const r = mulberry32(11);
  const br = (px, py, a, len, w, d) => { if (d > 5 || len < 8) return; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); let cx = px, cy = py; const n = 5; for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.8; cx += Math.cos(a) * len / n; cy += Math.sin(a) * len / n; x.lineTo(cx, cy); } x.stroke(); br(cx, cy, a - 0.5, len * 0.6, w * 0.65, d + 1); if (r() < 0.7) br(cx, cy, a + 0.6, len * 0.55, w * 0.6, d + 1); };
  for (let i = 0; i < 9; i++) br(256, 256, i / 9 * 6.28 + r() * 0.4, 120 + r() * 60, 7, 0); });
TEX.phoenix = mkTex(512, 512, x => { x.translate(256, 256); const g = x.createRadialGradient(0, 0, 10, 0, 0, 240); g.addColorStop(0, '#fff'); g.addColorStop(0.3, '#ffe08a'); g.addColorStop(1, 'rgba(255,90,20,0)'); x.fillStyle = g;
  x.beginPath(); x.moveTo(0, -200); x.bezierCurveTo(40, -150, 30, -60, 20, -20); x.bezierCurveTo(120, -60, 200, -150, 250, -110); x.bezierCurveTo(200, -30, 120, 20, 40, 30); x.bezierCurveTo(60, 100, 40, 180, 0, 250);
  x.bezierCurveTo(-40, 180, -60, 100, -40, 30); x.bezierCurveTo(-120, 20, -200, -30, -250, -110); x.bezierCurveTo(-200, -150, -120, -60, -20, -20); x.bezierCurveTo(-30, -60, -40, -150, 0, -200); x.fill(); });
TEX.paper = mkTex(256, 256, x => { const id = x.createImageData(256, 256), r = mulberry32(3); for (let i = 0; i < id.data.length; i += 4) { const v = 200 + r() * 55; id.data[i] = v; id.data[i + 1] = v; id.data[i + 2] = v; id.data[i + 3] = 255; } x.putImageData(id, 0, 0);
  x.globalAlpha = 0.08; for (let i = 0; i < 200; i++) { x.strokeStyle = r() < 0.5 ? '#000' : '#fff'; x.beginPath(); const px = r() * 256, py = r() * 256; x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 40, py + (r() - 0.5) * 6); x.stroke(); } }, true);
TEX.cloud = mkTex(256, 128, x => { const r = mulberry32(9); for (let i = 0; i < 18; i++) { const px = 40 + r() * 176, py = 50 + r() * 40, s = 18 + r() * 30; const g = x.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); } });
function mountainTex(seed, layers) {
  return mkTex(2048, 512, (x, w, h) => { const r = mulberry32(seed);
    layers.forEach((L, li) => { x.fillStyle = L.c; x.beginPath(); x.moveTo(0, h);
      let y = L.base; const f1 = 2 + r() * 3, f2 = 7 + r() * 6, ph = r() * 6;
      for (let px = 0; px <= w; px += 4) { const t = px / w * Math.PI * 2; y = L.base - (Math.sin(t * f1 + ph) * 0.5 + 0.5) * L.amp - Math.pow(Math.abs(Math.sin(t * f2 * 0.5 + ph * 2)), 3) * L.amp * 0.8 - Math.sin(t * 31 + li) * 6; x.lineTo(px, y); }
      x.lineTo(w, h); x.closePath(); x.fill();
      const g = x.createLinearGradient(0, L.base - L.amp * 1.6, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, L.fog); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; });
  });
}
TEX.mtFar = mountainTex(21, [{ c: 'rgba(120,135,140,.75)', base: 400, amp: 230, fog: 'rgba(200,210,210,.9)' }, { c: 'rgba(80,95,100,.85)', base: 470, amp: 170, fog: 'rgba(170,185,185,.95)' }]);
TEX.mtNear = mountainTex(33, [{ c: 'rgba(45,58,60,.92)', base: 490, amp: 210, fog: 'rgba(110,125,125,1)' }]);
TEX.wood = mkTex(256, 256, (x, w, h) => { x.fillStyle = '#6a4a30'; x.fillRect(0, 0, w, h); const r = mulberry32(4); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#5d402a' : '#71503a'; x.fillRect(0, i * 32, w, 31); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, i * 32 + 31, w, 1); }
  x.strokeStyle = 'rgba(0,0,0,.15)'; for (let i = 0; i < 60; i++) { x.beginPath(); const py = r() * h; x.moveTo(0, py); x.bezierCurveTo(w * .3, py + r() * 6, w * .6, py - r() * 6, w, py); x.stroke(); } }, true);
TEX.stone = mkTex(256, 256, (x, w, h) => { x.fillStyle = '#8a8a82'; x.fillRect(0, 0, w, h); const r = mulberry32(8); for (let i = 0; i < 400; i++) { x.fillStyle = 'rgba(' + (r() < .5 ? '0,0,0' : '255,255,255') + ',' + (r() * 0.08) + ')'; x.fillRect(r() * w, r() * h, 2 + r() * 10, 2 + r() * 10); } x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); for (let k = 0; k < 4; k++) { x.beginPath(); const px = k * 64 + (i % 2) * 32; x.moveTo(px, i * 64); x.lineTo(px, i * 64 + 64); x.stroke(); } } }, true);
TEX.tile = mkTex(128, 128, (x, w, h) => { x.fillStyle = '#2b3338'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(i * 16, 0, i * 16 + 16, 0); g.addColorStop(0, '#1c2226'); g.addColorStop(0.5, '#3c464c'); g.addColorStop(1, '#1c2226'); x.fillStyle = g; x.fillRect(i * 16, 0, 16, h); } x.fillStyle = 'rgba(0,0,0,.4)'; for (let j = 0; j < 4; j++) x.fillRect(0, j * 32 + 30, w, 2); }, true);
TEX.bamboo = mkTex(32, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#3f6a3a'); g.addColorStop(0.5, '#7ea866'); g.addColorStop(1, '#35582f'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { x.fillStyle = '#26401f'; x.fillRect(0, i * 43, w, 4); x.fillStyle = 'rgba(220,240,190,.35)'; x.fillRect(0, i * 43 + 4, w, 2); } }, true);
function textTex(text, o = {}) {
  const w = o.w || 512, h = o.h || 128;
  return mkTex(w, h, x => { if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, w, h); } if (o.border) { x.strokeStyle = o.border; x.lineWidth = 8; x.strokeRect(8, 8, w - 16, h - 16); }
    x.fillStyle = o.color || '#fff'; x.font = (o.weight || 'bold') + ' ' + (o.size || 80) + 'px STKaiti, KaiTi, "Kaiti SC", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (o.vertical) { const n = text.length; for (let i = 0; i < n; i++) x.fillText(text[i], w / 2, h * (i + 0.5) / n); } else x.fillText(text, w / 2, h / 2 + 4); });
}
TEX.patterns = [];   // 8 种剑身纹样（白色遮罩，按 uv.y 沿剑身）
(function () {
  const P = [
    (x, w, h, r) => { for (let i = 0; i < 9; i++) { const y = 20 + i * 52; x.beginPath(); x.arc(w / 2 - 12, y, 12, Math.PI, 0); x.arc(w / 2 + 12, y, 12, Math.PI, 0, true); x.stroke(); } },                       // 云纹
    (x, w, h, r) => { x.beginPath(); let px = w / 2; x.moveTo(px, 0); for (let y = 0; y < h; y += 24) { px = w / 2 + (r() - 0.5) * w * 0.7; x.lineTo(px, y); } x.stroke(); },                                     // 雷纹
    (x, w, h, r) => { for (let i = 0; i < 7; i++) { const y = 40 + i * 66; x.beginPath(); x.moveTo(w / 2, y + 40); x.quadraticCurveTo(w / 2 - 22, y + 10, w / 2, y - 20); x.quadraticCurveTo(w / 2 + 22, y + 10, w / 2, y + 40); x.stroke(); } }, // 火纹
    (x, w, h, r) => { for (let k = -1; k <= 1; k += 2) { x.beginPath(); for (let y = 0; y < h; y += 4) { const px = w / 2 + k * 10 + Math.sin(y / 18) * 12; y ? x.lineTo(px, y) : x.moveTo(px, y); } x.stroke(); } },       // 水波
    (x, w, h, r) => { for (let i = 0; i < 8; i++) drawRune(x, w / 2, 30 + i * 58, 40, r); },                                                                                                          // 古篆
    (x, w, h, r) => { for (let i = 0; i < 26; i++) { const px = w / 2 + (r() - 0.5) * 40, py = r() * h, s = 2 + r() * 5; x.beginPath(); x.arc(px, py, s, 0, 6.3); x.fill(); } x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke(); }, // 星纹
    (x, w, h, r) => { for (let y = 0; y < h; y += 22) for (let k = -1; k <= 1; k++) { x.beginPath(); x.arc(w / 2 + k * 16 + (y / 22 % 2) * 8, y, 9, 0, Math.PI); x.stroke(); } },                           // 鳞纹
    (x, w, h, r) => { x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke(); for (let y = 30; y < h; y += 70) { x.fillRect(w / 2 - 22, y, 44, 5); x.beginPath(); x.moveTo(w / 2, y); x.quadraticCurveTo(w / 2 + 26, y - 20, w / 2 + 30, y - 40); x.stroke(); } }, // 竹节
  ];
  P.forEach((fn, i) => TEX.patterns.push(mkTex(96, 512, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineWidth = 4; x.shadowColor = '#fff'; x.shadowBlur = 6; fn(x, w, h, mulberry32(100 + i)); })));
})();
TEX.white = mkTex(4, 4, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 4, 4); });
TEX.black = mkTex(4, 4, x => { x.fillStyle = '#000'; x.fillRect(0, 0, 4, 4); });

/* 外部美术替换：assets/<key>.png 存在即替换（需 http 环境；file:// 下浏览器禁止 WebGL 读取本地图片） */
const ASSET_TEX_KEYS = { tex_array: 'array', tex_taiji: 'taiji', tex_talisman: 'talisman', tex_crack: 'crack', tex_phoenix: 'phoenix', tex_paper: 'paper', tex_cloud: 'cloud', tex_mountain_far: 'mtFar', tex_mountain_near: 'mtNear', tex_wood: 'wood', tex_stone: 'stone', tex_roof_tile: 'tile', tex_bamboo: 'bamboo', fx_glow: 'glow', fx_spark: 'spark', fx_ink: 'ink' };
const ASSET_LOADED = {};
const ASSET_LIST = new Set(window.ASSET_MANIFEST || []);
function tryAsset(key, cb) { if (!ASSET_LIST.has(key)) return; const img = new Image(); img.onload = () => { ASSET_LOADED[key] = img; cb(img); }; img.onerror = () => { }; img.src = 'assets/' + key + '.png'; }
function loadAssetOverrides() {
  if (location.protocol !== 'file:') {
    for (const k in ASSET_TEX_KEYS) tryAsset(k, img => { const t = TEX[ASSET_TEX_KEYS[k]]; if (t) { t.image = img; t.needsUpdate = true; } });
    for (let i = 0; i < 8; i++) tryAsset('wp_pattern_0' + (i + 1), img => { TEX.patterns[i].image = img; TEX.patterns[i].needsUpdate = true; });
  }
  tryAsset('ui_title_bg', img => { $('ovTitle').style.background = 'url(assets/ui_title_bg.png) center/cover'; });
  tryAsset('ui_logo', img => { $('logo').innerHTML = '<img src="assets/ui_logo.png" style="height:180px">'; });
}

/* ---------------- 粒子系统（加色发光 / 水墨） ---------------- */
const PSYSTEMS = [];
class PSys {
  constructor(max, additive, tex, cam) {
    this.max = max; this.cam = cam; this.cur = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.sz = new Float32Array(max); this.al = new Float32Array(max);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.ml = new Float32Array(max); this.s0 = new Float32Array(max); this.s1 = new Float32Array(max);
    this.gr = new Float32Array(max); this.dr = new Float32Array(max); this.a0 = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.sz, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.al, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, uScale: { value: 500 } },
      vertexShader: 'attribute float aSize; attribute float aAlpha; attribute vec3 aColor; varying float vA; varying vec3 vC; uniform float uScale; void main(){ vA=aAlpha; vC=aColor; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize = aSize*uScale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform sampler2D map; varying float vA; varying vec3 vC; void main(){ vec4 t=texture2D(map,gl_PointCoord); float a=t.a*vA; if(a<0.01) discard; gl_FragColor=vec4(vC*t.rgb,a); }',
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = additive ? 4 : 3; this.geo = g;
    PSYSTEMS.push(this); this.updateScale();
  }
  updateScale() { if (!this.cam) return; this.mat.uniforms.uScale.value = innerHeight * PIXEL_RATIO / (2 * Math.tan(this.cam.fov * Math.PI / 360)); }
  emit(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, grav = 0, drag = 0, a0 = 1) {
    const i = this.cur; this.cur = (this.cur + 1) % this.max;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.life[i] = life; this.ml[i] = life; this.s0[i] = s0; this.s1[i] = s1; this.col[i * 3] = r; this.col[i * 3 + 1] = g; this.col[i * 3 + 2] = b; this.gr[i] = grav; this.dr[i] = drag; this.a0[i] = a0; this.sz[i] = s0; this.al[i] = a0;
  }
  update(dt) {
    const p = this.pos, v = this.vel;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { if (this.al[i] !== 0) { this.al[i] = 0; this.sz[i] = 0; } continue; }
      this.life[i] -= dt; const k = 1 - this.life[i] / this.ml[i];
      const d = Math.max(0, 1 - this.dr[i] * dt); v[i * 3] *= d; v[i * 3 + 1] = v[i * 3 + 1] * d - this.gr[i] * dt; v[i * 3 + 2] *= d;
      p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] += v[i * 3 + 1] * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt;
      this.sz[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * k; this.al[i] = this.a0[i] * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
      if (this.life[i] <= 0) { this.al[i] = 0; this.sz[i] = 0; }
    }
    const a = this.geo.attributes; a.position.needsUpdate = a.aColor.needsUpdate = a.aSize.needsUpdate = a.aAlpha.needsUpdate = true;
  }
  clear() { this.life.fill(0); this.al.fill(0); this.sz.fill(0); }
}
const _col = new THREE.Color();
const PF = () => LOWFX() ? 0.4 : 1;
function burstP(sys, x, y, z, n, color, o = {}) {
  _col.set(color); n = Math.max(1, Math.round(n * PF()));
  const spd = o.spd == null ? 5 : o.spd, up = o.up == null ? 2 : o.up, life = o.life || 0.6, s = o.size || 0.4;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = (Math.random() * 2 - 1), sp = spd * (0.3 + Math.random() * 0.7), cb = Math.sqrt(1 - b * b);
    const vx = Math.cos(a) * cb * sp, vz = Math.sin(a) * cb * sp, vy = (o.flat ? 0 : b * sp) + up * Math.random();
    const j = o.jitter || 0.1; sys.emit(x + (Math.random() - .5) * j, y + (Math.random() - .5) * j, z + (Math.random() - .5) * j, vx, vy, vz, life * (0.6 + Math.random() * 0.6), s, o.s1 == null ? s * 0.2 : o.s1, _col.r, _col.g, _col.b, o.grav || 0, o.drag || 1.5, o.alpha || 1); }
}

/* ---------------- 通用特效对象管理（按场景） ---------------- */
class FXList {
  constructor(scene) { this.scene = scene; this.list = []; }
  add(obj, dur, upd, o = {}) { this.scene.add(obj); const f = { obj, t: 0, dur, upd, own: o.own !== false }; this.list.push(f); return f; }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) { const f = this.list[i]; f.t += dt; const k = clamp(f.t / f.dur, 0, 1);
      if (f.upd) f.upd(f.obj, k, dt, f);
      if (f.t >= f.dur || f.kill) { this.scene.remove(f.obj); if (f.own) f.obj.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.material && o.material.userData && o.material.userData.temp) o.material.dispose(); }); this.list.splice(i, 1); } }
  }
  clear() { for (const f of this.list) this.scene.remove(f.obj); this.list.length = 0; }
}
const SHARED = { plane: new THREE.PlaneGeometry(1, 1), ring: new THREE.RingGeometry(0.85, 1, 64), sphere: new THREE.SphereGeometry(1, 16, 12), cyl: new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), circle: new THREE.CircleGeometry(1, 48) };
for (const k in SHARED) SHARED[k].userData.shared = true;
function tempMat(m) { m.userData.temp = true; return m; }
function glowSprite(color, size, opacity = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity })); s.material.userData.temp = true; s.scale.set(size, size, 1); return s; }
function groundDecal(tex, color, size, opacity = 1, additive = true) {
  const m = new THREE.Mesh(SHARED.plane, tempMat(new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide })));
  m.rotation.x = -Math.PI / 2; m.scale.set(size, size, 1); m.renderOrder = 2; return m;
}
function ringWave(fx, x, y, z, r, color, dur = 0.45, o = {}) {
  const m = new THREE.Mesh(SHARED.ring, tempMat(ADD(color, { side: THREE.DoubleSide, opacity: o.opacity || 0.9 })));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.1, z);
  fx.add(m, dur, (o2, k) => { const s = lerp(o.r0 || 0.2, r, easeOut(k)); o2.scale.set(s, s, s); o2.material.opacity = (o.opacity || 0.9) * (1 - k); });
}
function pillar(fx, x, y, z, r, h, color, dur, o = {}) {
  const mat = tempMat(new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(color) }, uA: { value: 1 }, uT: UTIME }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 uC; uniform float uA,uT; varying vec2 vUv; void main(){ float a=(1.-vUv.y)*(0.6+0.4*sin(vUv.x*40.+uT*6.)); a*=smoothstep(0.,0.05,vUv.y); gl_FragColor=vec4(uC*1.4,a*uA); }' }));
  const m = new THREE.Mesh(SHARED.cyl, mat); m.position.set(x, y + h / 2, z); m.scale.set(r, h, r);
  fx.add(m, dur, (o2, k) => { o2.material.uniforms.uA.value = (k < 0.15 ? k / 0.15 : 1 - smooth(0.6, 1, k)) * (o.a || 1); const s = r * (o.grow ? lerp(0.3, 1, easeOut(k * 3)) : 1); o2.scale.set(s, h, s); o2.rotation.y += 0.05; });
  return m;
}

/* 闪电（面向相机的折线带） */
function boltPts(a, b, segs = 8, jit = 0.6) { const pts = []; for (let i = 0; i <= segs; i++) { const t = i / segs; const p = a.clone().lerp(b, t); if (i > 0 && i < segs) { p.x += (Math.random() - .5) * jit; p.y += (Math.random() - .5) * jit; p.z += (Math.random() - .5) * jit; } pts.push(p); } return pts; }
function boltMesh(pts, w, color, cam) {
  const n = pts.length, pos = new Float32Array(n * 2 * 3), idx = []; const cd = new THREE.Vector3(); cam.getWorldDirection(cd);
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; _v1.subVectors(b, a).normalize(); _v2.crossVectors(_v1, cd).normalize().multiplyScalar(w * (i === 0 || i === n - 1 ? 0.3 : 1));
    pos.set([pts[i].x + _v2.x, pts[i].y + _v2.y, pts[i].z + _v2.z, pts[i].x - _v2.x, pts[i].y - _v2.y, pts[i].z - _v2.z], i * 6); if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, tempMat(ADD(color, { side: THREE.DoubleSide }))); m.frustumCulled = false; m.renderOrder = 6; return m;
}
function bolt(fx, cam, a, b, color = 0xcfb8ff, w = 0.12, dur = 0.22, segs = 10, jit = 0.8) {
  const core = boltMesh(boltPts(a, b, segs, jit), w, 0xffffff, cam), glow = boltMesh(boltPts(a, b, segs, jit), w * 3, color, cam); glow.material.opacity = 0.55;
  const g = new THREE.Group(); g.add(glow); g.add(core);
  fx.add(g, dur, (o, k) => { const f = Math.random() < 0.3 ? 0.3 : 1; core.material.opacity = (1 - k) * f; glow.material.opacity = 0.55 * (1 - k) * f; });
}

/* ---------------- 朱砂预警（地面贴花，不受遮挡） ---------------- */
const TELE_MAT_SRC = {
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: [
    'uniform float uType,uProg,uArc,uA; uniform vec3 uCol; varying vec2 vUv;',
    'void main(){ vec2 p=vUv*2.-1.; float a=0.;',
    ' if(uType<0.5){ float r=length(p); if(r>1.) discard; a=smoothstep(0.86,0.97,r)*0.95 + step(r,uProg)*0.33 + 0.1; }',
    ' else if(uType<1.5){ float e=max(smoothstep(0.75,0.98,abs(p.x)),smoothstep(0.95,1.,abs(p.y))); a=e*0.95+step(vUv.y,uProg)*0.33+0.1; }',
    ' else { float r=length(p); float an=atan(p.x,p.y); if(r>1.||abs(an)>uArc*0.5) discard; float e=max(smoothstep(0.9,1.,r),smoothstep(uArc*0.5-0.06,uArc*0.5,abs(an))); a=e*0.95+step(r,uProg)*0.33+0.1; }',
    ' gl_FragColor=vec4(uCol,a*uA); }'].join('\n')
};
const TELE_GEO = { c: new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), r: new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2).translate(0, 0, 0.5), s: new THREE.PlaneGeometry(2, 2).rotateX(Math.PI / 2) };
TELE_GEO.c.userData.shared = TELE_GEO.r.userData.shared = TELE_GEO.s.userData.shared = true;
// 注意：rotateX(+PI/2) 后 uv.y=1 指向 +z（前方）
function telegraph(fx, type, x, y, z, o) {
  const mat = tempMat(new THREE.ShaderMaterial({ uniforms: { uType: { value: type === 'c' ? 0 : type === 'r' ? 1 : 2 }, uProg: { value: 0 }, uArc: { value: o.arc || 1.6 }, uA: { value: 1 }, uCol: { value: new THREE.Color(o.color || 0xff2a14) } },
    vertexShader: TELE_MAT_SRC.vertexShader, fragmentShader: TELE_MAT_SRC.fragmentShader, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  const m = new THREE.Mesh(TELE_GEO[type], mat); m.renderOrder = 20; m.position.set(x, y + 0.08, z); m.rotation.y = o.rot || 0;
  if (type === 'c') m.scale.set(o.r, 1, o.r); else if (type === 'r') m.scale.set(o.w, 1, o.len); else m.scale.set(o.r, 1, o.r);
  const f = fx.add(m, o.dur, (ob, k, dt, ff) => { ob.material.uniforms.uProg.value = k; ob.material.uniforms.uA.value = 0.75 + 0.25 * Math.sin(ff.t * 18); if (o.follow) o.follow(ob); });
  return f;
}

/* ---------------- 伤害数字（合并显示） ---------------- */
const DMG = { list: [], pool: [], layer: $('dmgLayer') };
function dmgNum(cam, x, y, z, val, color = '#fff', size = 18, key = null, txt = null) {
  if (key) { const ex = DMG.list.find(d => d.key === key && d.t < 0.25); if (ex) { ex.val += val; ex.el.textContent = txt || Math.round(ex.val); ex.t = Math.min(ex.t, 0.1); ex.size = Math.min(40, ex.size + 0.6); ex.el.style.fontSize = ex.size + 'px'; return; } }
  if (DMG.list.length > 46) { const o = DMG.list.shift(); o.el.style.display = 'none'; DMG.pool.push(o.el); }
  const el = DMG.pool.pop() || (() => { const e = document.createElement('div'); e.className = 'dmg'; DMG.layer.appendChild(e); return e; })();
  el.style.display = ''; el.style.color = color; el.style.fontSize = size + 'px'; el.textContent = txt || Math.round(val);
  DMG.list.push({ el, x: x + rnd(-0.3, 0.3), y, z: z + rnd(-0.3, 0.3), t: 0, val, key, size, cam });
}
function updateDmg(dt) {
  const w = innerWidth, h = innerHeight;
  for (let i = DMG.list.length - 1; i >= 0; i--) { const d = DMG.list[i]; d.t += dt;
    if (d.t > 0.9) { d.el.style.display = 'none'; DMG.pool.push(d.el); DMG.list.splice(i, 1); continue; }
    _v1.set(d.x, d.y + d.t * 1.6, d.z).project(d.cam); if (_v1.z > 1) { d.el.style.opacity = 0; continue; }
    const sc = d.t < 0.08 ? 1.5 - d.t * 6 : 1; d.el.style.opacity = d.t > 0.6 ? (0.9 - d.t) / 0.3 : 1;
    d.el.style.transform = 'translate(' + ((_v1.x * 0.5 + 0.5) * w).toFixed(1) + 'px,' + ((-_v1.y * 0.5 + 0.5) * h).toFixed(1) + 'px) translate(-50%,-50%) scale(' + sc.toFixed(2) + ')'; }
}
function clearDmg() { for (const d of DMG.list) { d.el.style.display = 'none'; DMG.pool.push(d.el); } DMG.list.length = 0; }

/* ---------------- 水墨泼溅转场（2D 画布） ---------------- */
const INK = { cv: $('inkfx'), ctx: $('inkfx').getContext('2d'), blobs: [], t: 0, dur: 0, col: '#0b0b0c', active: false, mode: 'in' };
function inkSplash(dur = 1.0, col = '#0b0b0c') {
  INK.blobs = []; INK.t = 0; INK.dur = dur; INK.col = col; INK.active = true; const W = INK.cv.width, H = INK.cv.height, r = Math.random;
  for (let i = 0; i < 26; i++) INK.blobs.push({ x: r() * W, y: r() * H, r: (0.15 + r() * 0.3) * Math.max(W, H), d: r() * 0.35, sp: [] });
}
function updateInk(rdt) {
  const c = INK.ctx, W = INK.cv.width, H = INK.cv.height; if (!INK.active) return;
  INK.t += rdt; const k = INK.t / INK.dur; c.clearRect(0, 0, W, H);
  if (k >= 1) { INK.active = false; return; }
  const cover = k < 0.45 ? easeOut(k / 0.45) : 1 - easeIn((k - 0.45) / 0.55); c.fillStyle = INK.col;
  for (const b of INK.blobs) { const kk = clamp((cover - b.d * (1 - cover)) , 0, 1); if (kk <= 0) continue; c.globalAlpha = Math.min(1, kk * 1.3); c.beginPath();
    for (let a = 0; a <= 6.3; a += 0.3) { const rr = b.r * kk * (0.75 + 0.25 * Math.sin(a * 5 + b.x)); a ? c.lineTo(b.x + Math.cos(a) * rr, b.y + Math.sin(a) * rr) : c.moveTo(b.x + rr, b.y); } c.fill(); }
  c.globalAlpha = 1;
}

/* ---------------- 预览渲染器（神兵缩略图 / 证书 / 结果卡） ---------------- */
const PV = (() => {
  const cv = document.createElement('canvas'); cv.width = 600; cv.height = 720;
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(30, 600 / 720, 0.05, 50);
  scene.add(new THREE.HemisphereLight(0xfff2dc, 0x283038, 0.9));
  const k = new THREE.DirectionalLight(0xffffff, 1.1); k.position.set(2, 3, 4); scene.add(k);
  const rim = new THREE.DirectionalLight(0x9fd8ff, 0.8); rim.position.set(-3, 1, -2); scene.add(rim);
  const holder = new THREE.Group(); scene.add(holder);
  return { cv, r, scene, cam, holder };
})();
function pvDraw(obj, ctx, W, H, o = {}) {
  const w = o.pw || W, h = o.ph || H; if (PV.cv.width !== w || PV.cv.height !== h) { PV.r.setSize(w, h, false); PV.cam.aspect = w / h; PV.cam.updateProjectionMatrix(); }
  PV.holder.add(obj); obj.rotation.set(0, o.rotY || 0, o.rotZ || 0); obj.position.set(0, 0, 0); obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj); const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  obj.position.sub(c);
  const fit = Math.max(sz.y, sz.x / PV.cam.aspect) * (o.pad || 1.15); const dist = fit / (2 * Math.tan(PV.cam.fov * Math.PI / 360));
  PV.cam.position.set(0, 0, dist + sz.z); PV.cam.lookAt(0, 0, 0); PV.cam.near = dist * 0.1; PV.cam.far = dist * 4; PV.cam.updateProjectionMatrix();
  PV.r.setClearColor(0x000000, 0); PV.r.render(PV.scene, PV.cam);
  PV.holder.remove(obj);
  if (ctx) { ctx.clearRect(0, 0, W, H); ctx.drawImage(PV.cv, 0, 0, W, H); }
}