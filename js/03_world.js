'use strict';
/* ==========================================================
 * 03 world：青竹残寺地形、天空水墨远山、竹林、残寺、万剑阁外观、拾取物、昼夜光照
 * ========================================================== */
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.5, 900); CAMS.push(camera);
const WFX = new FXList(scene);
const WGLOW = new PSys(QS.get('low') === '1' ? 1200 : 3000, true, TEX.glow, camera); scene.add(WGLOW.points);
const WINK = new PSys(900, false, TEX.ink, camera); scene.add(WINK.points);
const wr = mulberry32(20261130);

const MAP_HALF = 70, SIZE = 190, WATER_Y = -0.75;
const PAV = { x: 0, z: 14, y: 0.35, door: { x: 0, z: 19.6 }, porch: { x: 0, z: 22.5 } };
const RUINS = { x: 0, z: -40 }, PAGODA = { x: -44, z: -10 };
const PONDS = [{ x: -27, z: 12, r: 7.5 }, { x: 31, z: -12, r: 8.5 }, { x: 24, z: 42, r: 6.5 }, { x: -36, z: -44, r: 6.5 }, { x: 46, z: 28, r: 5 }];
const PATHS = [[[0, 20], [0, -34]], [[0, 0], [-40, -8]], [[0, 4], [42, 2]], [[0, 22], [6, 52]], [[-40, -8], [-30, 34]]];

function hash2(ix, iz) { let h = ix * 374761393 + iz * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, z) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz; const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash2(ix, iz), hash2(ix + 1, iz), u), lerp(hash2(ix, iz + 1), hash2(ix + 1, iz + 1), u), v); }
function segDist(px, pz, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1]; const t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); }
function pathDist(x, z) { let d = 1e9; for (const p of PATHS) d = Math.min(d, segDist(x, z, p[0], p[1])); return d; }
function groundH(x, z) {
  let h = (vnoise(x * 0.045, z * 0.045) - 0.5) * 3.4 + (vnoise(x * 0.12 + 7, z * 0.12 - 3) - 0.5) * 1.0;
  const e = Math.max(Math.abs(x), Math.abs(z)); h += smooth(58, 88, e) * 10;
  h = lerp(h, h * 0.35 + 0.1, smooth(5, 1.5, pathDist(x, z)));
  h = lerp(PAV.y, h, smooth(11, 19, Math.hypot(x - PAV.x, z - PAV.z - 2)));
  h = lerp(0.45, h, smooth(10, 15, Math.hypot(x - RUINS.x, z - RUINS.z)));
  h = lerp(0.3, h, smooth(5, 8, Math.hypot(x - PAGODA.x, z - PAGODA.z)));
  for (const p of PONDS) { const d = Math.hypot(x - p.x, z - p.z) / p.r; if (d < 1.4) h = lerp(h, -1.7, smooth(1.35, 0.55, d)); }
  return h;
}
const entH = (x, z) => Math.max(groundH(x, z), WATER_Y - 0.55);
const inWater = (x, z) => groundH(x, z) < WATER_Y - 0.08;

/* ---------------- 光照 ---------------- */
const hemi = new THREE.HemisphereLight(0xdbe9ff, 0x5f6a48, 0.7); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d2, 1.1); sun.castShadow = true;
sun.shadow.mapSize.set(QS.get('low') === '1' ? 1024 : 2048, QS.get('low') === '1' ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 160 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun); scene.add(sun.target);
const torch = new THREE.PointLight(0xffa850, 0, 22, 1.4); scene.add(torch);
const pavLight = new THREE.PointLight(0xffb060, 0, 26, 1.3); pavLight.position.set(PAV.x, PAV.y + 3, PAV.z + 7); scene.add(pavLight);
scene.fog = new THREE.Fog(0xcfd6c8, 45, 150);

/* ---------------- 天空 / 远山 / 星月 ---------------- */
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, uT: UTIME, flashA: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 top,hor,bot,sunCol,sunDir; uniform float flashA; varying vec3 vP; void main(){ float y=vP.y; vec3 c = y>0. ? mix(hor,top,pow(y,0.6)) : mix(hor,bot,pow(-y,0.5)); float s=max(0.,dot(vP,normalize(sunDir))); c+=sunCol*(pow(s,40.)*0.9+pow(s,4.)*0.18); c=mix(c,vec3(.85,.7,1.),flashA); gl_FragColor=vec4(c,1.); }' }));
sky.renderOrder = -10; scene.add(sky);
function mtRing(tex, r, h, y) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, true), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false })); tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = 3; m.position.y = y; m.renderOrder = -9; scene.add(m); return m; }
const mtFar = mtRing(TEX.mtFar, 520, 230, 70), mtNear = mtRing(TEX.mtNear, 430, 170, 45);
const starGeo = new THREE.BufferGeometry(); { const a = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { const u = wr() * 6.283, v = Math.acos(wr() * 0.9 + 0.1); a[i * 3] = Math.sin(v) * Math.cos(u) * 560; a[i * 3 + 1] = Math.cos(v) * 560; a[i * 3 + 2] = Math.sin(v) * Math.sin(u) * 560; } starGeo.setAttribute('position', new THREE.BufferAttribute(a, 3)); }
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(stars);
const moonSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xdfe8ff, transparent: true, fog: false, depthWrite: false })); moonSpr.scale.set(70, 70, 1); scene.add(moonSpr);
const moonDisk = new THREE.Mesh(new THREE.CircleGeometry(12, 32), new THREE.MeshBasicMaterial({ color: 0xf2f4ff, fog: false, transparent: true })); scene.add(moonDisk);
const cloudSprites = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.cloud, color: 0xffffff, transparent: true, opacity: 0.55, fog: false, depthWrite: false })); s.scale.set(140 + wr() * 120, 50 + wr() * 30, 1); s.userData = { a: wr() * 6.28, r: 260 + wr() * 120, y: 90 + wr() * 70, sp: 0.004 + wr() * 0.006 }; scene.add(s); cloudSprites.push(s); }

/* ---------------- 地形 ---------------- */
const terrain = (() => {
  const seg = 170, g = new THREE.PlaneGeometry(SIZE, SIZE, seg, seg).rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const cG = new THREE.Color(0x5d7048), cG2 = new THREE.Color(0x7f9160), cO = new THREE.Color(0x9a8858), cP = new THREE.Color(0x8e7d5e), cM = new THREE.Color(0x4a4638), cD = new THREE.Color(0x3e4a36), cS = new THREE.Color(0x9a978a);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = groundH(x, z); p.setY(i, h);
    const n = vnoise(x * 0.08, z * 0.08), n2 = vnoise(x * 0.3 + 11, z * 0.3);
    c.copy(cG).lerp(cG2, n * 0.8).lerp(cO, smooth(0.62, 0.85, vnoise(x * 0.035 + 50, z * 0.035)) * 0.6).lerp(cD, smooth(0.5, -1.2, h) * 0.6);
    c.lerp(cP, smooth(3.2, 1.0, pathDist(x, z)) * 0.85);
    if (h < WATER_Y + 0.25) c.lerp(cM, 0.8);
    if (Math.hypot(x - RUINS.x, z - RUINS.z) < 12 || Math.hypot(x - PAV.x, z - PAV.z - 3) < 11) c.lerp(cS, 0.35 + n2 * 0.2);
    c.multiplyScalar(0.9 + n2 * 0.18);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  TEX.paper.repeat.set(40, 40);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: TEX.paper })); m.receiveShadow = true; scene.add(m); return m;
})();
const waterU = { uT: UTIME, uCol: { value: new THREE.Color(0x3f7f86) }, uSky: { value: new THREE.Color(0xcfe0e0) } };
const water = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: Object.assign(waterU, THREE.UniformsLib.fog), transparent: true, fog: true,
  vertexShader: 'varying vec3 vW;\n' + THREE.ShaderChunk.fog_pars_vertex + '\nvoid main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;\n' + THREE.ShaderChunk.fog_vertex + '\n}',
  fragmentShader: 'uniform float uT; uniform vec3 uCol,uSky; varying vec3 vW;\n' + THREE.ShaderChunk.fog_pars_fragment + '\nvoid main(){ float r=sin(vW.x*1.3+uT*1.4)*sin(vW.z*1.1-uT*1.1)+sin((vW.x+vW.z)*2.7+uT*2.)*0.5; vec3 c=mix(uCol,uSky,0.25+0.12*r); float s=smoothstep(1.2,1.45,r); c+=s*0.25; gl_FragColor=vec4(c,0.82);\n' + THREE.ShaderChunk.fog_fragment + '\n}' }));
water.position.y = WATER_Y; water.renderOrder = 1; scene.add(water);

/* ---------------- 障碍与碰撞 ---------------- */
const OBS = [];        // {x,z,r}
const BOXES = [];      // 轴对齐盒 {x0,x1,z0,z1}
function pushOut(o, r) {
  for (const b of OBS) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz), m = b.r + r; if (d < m && d > 1e-4) { o.x = b.x + dx / d * m; o.z = b.z + dz / d * m; } }
  for (const b of BOXES) { if (o.x > b.x0 - r && o.x < b.x1 + r && o.z > b.z0 - r && o.z < b.z1 + r) { const dl = o.x - (b.x0 - r), dr = b.x1 + r - o.x, dt = o.z - (b.z0 - r), db = b.z1 + r - o.z, mn = Math.min(dl, dr, dt, db);
    if (mn === dl) o.x = b.x0 - r; else if (mn === dr) o.x = b.x1 + r; else if (mn === dt) o.z = b.z0 - r; else o.z = b.z1 + r; } }
  o.x = clamp(o.x, -MAP_HALF, MAP_HALF); o.z = clamp(o.z, -MAP_HALF, MAP_HALF);
}
function freeSpot(x, z, r = 1.2) { if (inWater(x, z)) return false; if (Math.abs(x) > MAP_HALF - 2 || Math.abs(z) > MAP_HALF - 2) return false; for (const b of OBS) if (Math.hypot(x - b.x, z - b.z) < b.r + r) return false; for (const b of BOXES) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false; return true; }

/* ---------------- 建筑构件：曲面翘角屋顶 ---------------- */
function roofGeo(w, d, h, lift = 0.55) {
  const g = new THREE.ConeGeometry(1, 1, 24, 6, true); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i) + 0.5, z = p.getZ(i); const t = 1 - y; // t=1 檐口
    const a = Math.atan2(z, x), sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); const r = Math.hypot(x, z) * sq;
    let X = Math.cos(a) * r * w / 2, Z = Math.sin(a) * r * d / 2; const ridge = Math.max(0, (w - d) / 2) * (1 - t); X = Math.sign(X) * Math.max(Math.abs(X), ridge * Math.abs(Math.cos(a)) > 0 ? Math.abs(X) : 0);
    const corner = Math.pow(1 - Math.abs(Math.abs(Math.cos(a)) - Math.abs(Math.sin(a))), 6);
    let Y = h * (1 - t) - h * 0.28 * Math.sin(t * Math.PI) * 0.6 + corner * lift * Math.pow(t, 3);
    X *= 1 + corner * 0.08 * Math.pow(t, 2); Z *= 1 + corner * 0.08 * Math.pow(t, 2);
    p.setXYZ(i, X, Y, Z); }
  g.computeVertexNormals(); return g;
}
function roofMesh(w, d, h, col = 0x2c353b) {
  const g = new THREE.Group(); const m = new THREE.Mesh(roofGeo(w, d, h), TM(col, { map: TEX.tile, side: THREE.DoubleSide })); TEX.tile.repeat.set(6, 2); g.add(m);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.6, w - d) + 0.6, 0.3, 0.35), TM(0x1d2326)); ridge.position.y = h; g.add(ridge);
  for (const k of [-1, 1]) { const orn = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.7, 5), TM(0x1d2326)); orn.position.set(k * (Math.max(0.6, w - d) / 2 + 0.3), h + 0.35, 0); orn.rotation.z = -k * 0.5; g.add(orn); }
  return g;
}

/* ---------------- 万剑阁外观 ---------------- */
const pavParts = {};
const pavilion = (() => {
  const g = new THREE.Group(); g.position.set(PAV.x, PAV.y, PAV.z);
  const stone = TM(0x8d8a80, { map: TEX.stone }), wood = TM(0x5a261c), red = TM(0x8f2c1e), gold = TM(0xc9a14a), dark = TM(0x1c1514);
  const base = new THREE.Mesh(new THREE.BoxGeometry(14, 1.0, 11), stone); base.position.y = 0.0; g.add(base);
  for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(5 - i * 0.4, 0.33, 1.0), stone); st.position.set(0, -0.33 + i * 0.33, 5.9 - i * 0.45); g.add(st); }
  const w1 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4, 8), wood); w1.position.y = 2.5; g.add(w1);
  const latticeTex = mkTex(128, 128, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#fff'; x.lineWidth = 6; for (let i = 0; i <= 128; i += 21) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); } });
  const winMat = new THREE.MeshToonMaterial({ color: 0x3a2418, gradientMap: TOON_GRAD, emissive: 0xffb050, emissiveMap: latticeTex, emissiveIntensity: 0.2 }); pavParts.winMat = winMat;
  for (const x of [-3.4, 3.4]) { const wnd = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.0), winMat); wnd.position.set(x, 2.8, 4.02); g.add(wnd); }
  for (const z of [-2, 2]) for (const s of [-1, 1]) { const wnd = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8), winMat); wnd.position.set(s * 5.27, 2.8, z); wnd.rotation.y = s * Math.PI / 2; g.add(wnd); }
  const doorTex = mkTex(64, 128, (x) => { const gr = x.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, '#ffcf7a'); gr.addColorStop(0.6, '#a0501c'); gr.addColorStop(1, '#2a1208'); x.fillStyle = gr; x.fillRect(0, 0, 64, 128); });
  const door = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.3), new THREE.MeshBasicMaterial({ map: doorTex })); door.position.set(0, 2.15, 4.03); g.add(door); pavParts.door = door;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 0.3), red); frame.position.set(0, 3.9, 4.1); g.add(frame);
  for (const [x, z] of [[-5.6, 4.6], [-2, 4.6], [2, 4.6], [5.6, 4.6], [-5.6, -4.3], [5.6, -4.3]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 4.4, 12), red); p.position.set(x, 2.5, z); g.add(p); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.3, 10), stone); b.position.set(x, 0.62, z); g.add(b); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.4, 0.4), red); beam.position.set(0, 4.55, 4.6); g.add(beam);
  const r1 = roofMesh(15.5, 12.5, 2.4); r1.position.y = 4.7; g.add(r1);
  const w2 = new THREE.Mesh(new THREE.BoxGeometry(7, 2.6, 5.4), wood); w2.position.y = 6.9; g.add(w2);
  for (const x of [-2, 2]) { const wnd = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.3), winMat); wnd.position.set(x, 7, 2.72); g.add(wnd); }
  for (const [x, z] of [[-3.6, 2.8], [3.6, 2.8], [-3.6, -2.8], [3.6, -2.8]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.8, 10), red); p.position.set(x, 6.9, z); g.add(p); }
  const r2 = roofMesh(10.5, 8.5, 2.8); r2.position.y = 8.2; g.add(r2);
  const pq = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), new THREE.MeshBasicMaterial({ map: textTex('天工阁', { w: 512, h: 160, bg: '#141010', border: '#c9a14a', color: '#e8c76a', size: 96 }) })); pq.position.set(0, 5.6, 6.2); pq.rotation.x = -0.12; g.add(pq);
  const pq2 = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.7), new THREE.MeshBasicMaterial({ map: textTex('万剑', { w: 384, h: 128, bg: '#141010', border: '#c9a14a', color: '#e8c76a', size: 80 }) })); pq2.position.set(0, 7.9, 2.9); g.add(pq2);
  pavParts.lanterns = [];
  for (const x of [-4, 4]) { const l = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshToonMaterial({ color: 0xc0281a, gradientMap: TOON_GRAD, emissive: 0xff4020, emissiveIntensity: 0.3 })); body.scale.y = 1.25; l.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.12, 10), gold); cap.position.y = 0.56; l.add(cap); const cap2 = cap.clone(); cap2.position.y = -0.56; l.add(cap2);
    const tas = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.5, 6), TM(0xc0281a)); tas.position.y = -0.85; tas.rotation.x = Math.PI; l.add(tas);
    const gl = glowSprite(0xff7040, 3.2, 0.0); l.add(gl); l.userData = { body, gl };
    l.position.set(x, 3.6, 6.1); g.add(l); pavParts.lanterns.push(l); }
  outlineAll(g, 0.05, m => m.geometry.type === 'PlaneGeometry' || m.material.type === 'SpriteMaterial');
  shadowAll(g, true, true);
  // 石灯
  pavParts.stoneLamps = [];
  for (const x of [-5.5, 5.5]) { const s = buildStoneLamp(); s.position.set(PAV.x + x, PAV.y - 0.2, PAV.z + 9.5); scene.add(s); OBS.push({ x: PAV.x + x, z: PAV.z + 9.5, r: 0.6 }); pavParts.stoneLamps.push(s); }
  // 门廊安全圈
  const ring = groundDecal(TEX.ring, 0xffd890, CFG.porchR * 2.1, 0.35); ring.position.set(PAV.porch.x, PAV.y + 0.12, PAV.porch.z); scene.add(ring); pavParts.ring = ring;
  const arr = groundDecal(TEX.array, 0xffd890, CFG.porchR * 2, 0.12); arr.position.set(PAV.porch.x, PAV.y + 0.11, PAV.porch.z); scene.add(arr); pavParts.arr = arr;
  // 天劫雷封
  const seal = new THREE.Group(); const sp = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.4), new THREE.MeshBasicMaterial({ map: TEX.array, color: 0xc070ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(0, 2.2, 4.12); seal.add(sp);
  const tal = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.75), new THREE.MeshBasicMaterial({ map: TEX.talisman, transparent: true })); tal.position.set(0, 2.3, 4.2); seal.add(tal);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9a50ff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); dome.scale.set(1, 1.2, 0.95); seal.add(dome); seal.userData.dome = dome;
  seal.visible = false; g.add(seal); pavParts.seal = seal;
  scene.add(g);
  BOXES.push({ x0: PAV.x - 7, x1: PAV.x + 7, z0: PAV.z - 5.5, z1: PAV.z + 5.0 });
  return g;
})();
function buildStoneLamp() {
  const g = new THREE.Group(), st = TM(0x8a877c, { map: TEX.stone });
  const parts = [[new THREE.CylinderGeometry(0.45, 0.55, 0.3, 6), 0.15], [new THREE.CylinderGeometry(0.14, 0.18, 1.0, 6), 0.8], [new THREE.CylinderGeometry(0.42, 0.3, 0.2, 6), 1.38], [new THREE.BoxGeometry(0.5, 0.45, 0.5), 1.7], [new THREE.ConeGeometry(0.55, 0.45, 4), 2.15]];
  parts.forEach(([geo, y], i) => { const m = new THREE.Mesh(geo, st); m.position.y = y; if (i === 4) m.rotation.y = Math.PI / 4; g.add(m); });
  const fire = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.52), new THREE.MeshBasicMaterial({ color: 0xffb050 })); fire.position.y = 1.7; g.add(fire);
  const gl = glowSprite(0xffa040, 2.4, 0); gl.position.y = 1.7; g.add(gl); g.userData = { fire, gl };
  outlineAll(g, 0.03, m => m === fire); shadowAll(g, true, false); return g;
}

/* ---------------- 残寺 / 古塔 / 残碑 / 石灯 / 岩石 ---------------- */
const STATIC_LAMPS = [];
(function buildRuins() {
  const st = TM(0x86837a, { map: TEX.stone }), red = TM(0x7a2c22), wood = TM(0x4a2c1e), dark = TM(0x2a2420);
  const g = new THREE.Group(); g.position.set(RUINS.x, 0.45, RUINS.z);
  const plat = new THREE.Mesh(new THREE.BoxGeometry(20, 1.1, 13), st); plat.position.y = 0.1; g.add(plat);
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(6, 0.36, 1), st); s.position.set(0, -0.3 + i * 0.35, 7.1 - i * 0.45); g.add(s); }
  const cols = [[-7, 4.5, 4.6], [-2.4, 4.5, 5.2], [2.4, 4.5, 1.8], [7, 4.5, 4.4], [-7, -4.5, 3.2], [-2.4, -4.5, 5.2], [2.4, -4.5, 5.2], [7, -4.5, 2.2]];
  cols.forEach(([x, z, h]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, h, 10), red); p.position.set(x, 0.65 + h / 2, z); g.add(p); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.3, 8), st); b.position.set(x, 0.8, z); g.add(b); OBS.push({ x: RUINS.x + x, z: RUINS.z + z, r: 0.6 }); });
  const rf = roofMesh(13, 9, 2.6); rf.position.set(-1.5, 5.4, -1); rf.rotation.set(0.0, 0.1, 0.22); g.add(rf);
  const fallen = roofMesh(7, 5, 1.6); fallen.position.set(6, 1.1, 2); fallen.rotation.set(0.5, 0.6, -0.4); g.add(fallen);
  const wallA = new THREE.Mesh(new THREE.BoxGeometry(9, 3.2, 0.6), TM(0x9a6a52)); wallA.position.set(-4, 2.2, -6); g.add(wallA);
  const wallB = new THREE.Mesh(new THREE.BoxGeometry(5, 1.8, 0.6), TM(0x9a6a52)); wallB.position.set(6, 1.5, -6); wallB.rotation.z = 0.06; g.add(wallB);
  const bellF = new THREE.Group(); for (const x of [-1.2, 1.2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.6, 0.25), wood); p.position.set(x, 2.4, 0); bellF.add(p); } const bb = new THREE.Mesh(new THREE.BoxGeometry(3, 0.3, 0.3), wood); bb.position.y = 4.2; bellF.add(bb);
  const bell = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.05, 0), new THREE.Vector2(0.55, 0.05), new THREE.Vector2(0.75, -1.1), new THREE.Vector2(0.95, -1.75), new THREE.Vector2(0.85, -1.8)], 16), TM(0x3f5a4a)); bell.position.y = 4.0; bellF.add(bell);
  bellF.position.set(-5, 0.6, 1); g.add(bellF);
  const ding = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.7, 1.0, 12), TM(0x5a4a32)); body.position.y = 1.4; ding.add(body); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.8, 6), TM(0x5a4a32)); l.position.set(Math.cos(a) * 0.55, 0.85, Math.sin(a) * 0.55); ding.add(l); }
  ding.position.set(2, 0.2, 3); g.add(ding);
  outlineAll(g, 0.05); shadowAll(g, true, true); scene.add(g);
  BOXES.push({ x0: RUINS.x - 9, x1: RUINS.x + 1, z0: RUINS.z - 6.5, z1: RUINS.z - 5.4 });
  OBS.push({ x: RUINS.x - 5, z: RUINS.z + 1, r: 1.3 }, { x: RUINS.x + 2, z: RUINS.z + 3, r: 1.0 }, { x: RUINS.x + 6, z: RUINS.z + 2, r: 2.5 });
  // 古塔
  const pg = new THREE.Group(); pg.position.set(PAGODA.x, 0.3, PAGODA.z); let y = 0;
  for (let i = 0; i < 5; i++) { const r = 2.6 - i * 0.4, h = 2.2 - i * 0.2; const t = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, h, 8), TM(i % 2 ? 0x8a7a62 : 0x7e6e58, { map: TEX.stone })); t.position.y = y + h / 2; pg.add(t);
    const rr = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.35, 0.4, 8), TM(0x2c353b)); rr.position.y = y + h + 0.2; pg.add(rr); y += h + 0.4; if (i === 4) { rr.rotation.z = 0.2; } }
  outlineAll(pg, 0.05); shadowAll(pg, true, true); scene.add(pg); OBS.push({ x: PAGODA.x, z: PAGODA.z, r: 2.8 });
  // 残碑
  const steleTex = textTex('灵脉断处', { w: 128, h: 512, bg: '#7a786e', color: '#2a2a26', size: 90, vertical: true });
  for (let i = 0; i < 16; i++) { let x, z, tries = 0; do { x = (wr() - 0.5) * 120; z = (wr() - 0.5) * 120; tries++; } while ((!freeSpot(x, z, 3) || Math.hypot(x - PAV.x, z - PAV.z) < 16 || pathDist(x, z) < 3) && tries < 40);
    const h = 1.6 + wr() * 1.8; const s = new THREE.Mesh(new THREE.BoxGeometry(0.9, h, 0.32), [st, st, st, st, new THREE.MeshToonMaterial({ map: steleTex, gradientMap: TOON_GRAD }), st]);
    s.position.set(x, groundH(x, z) + h / 2 - 0.2, z); s.rotation.set(rnd(-0.1, 0.1), wr() * 6.28, (wr() - 0.5) * 0.3); addOutline(s, 0.04); s.castShadow = true; scene.add(s); OBS.push({ x, z, r: 0.6 }); }
  for (let i = 0; i < 10; i++) { let x, z, tries = 0; do { x = (wr() - 0.5) * 110; z = (wr() - 0.5) * 110; tries++; } while ((!freeSpot(x, z, 2) || pathDist(x, z) > 4 || pathDist(x, z) < 2) && tries < 60);
    const l = buildStoneLamp(); l.position.set(x, groundH(x, z) - 0.1, z); scene.add(l); OBS.push({ x, z, r: 0.55 }); STATIC_LAMPS.push(l); }
  const rockGeo = new THREE.DodecahedronGeometry(1, 0); const rockM = TM(0x7c7a70);
  for (let i = 0; i < 34; i++) { const x = (wr() - 0.5) * 140, z = (wr() - 0.5) * 140; if (!freeSpot(x, z, 2) || Math.hypot(x - PAV.x, z - PAV.z) < 14 || pathDist(x, z) < 2.5) continue; const s = 0.5 + wr() * 1.3;
    const r = new THREE.Mesh(rockGeo, rockM); r.position.set(x, groundH(x, z) + s * 0.3, z); r.scale.set(s * (0.8 + wr() * 0.6), s * (0.6 + wr() * 0.5), s); r.rotation.set(wr() * 3, wr() * 3, wr() * 3); addOutline(r, 0.05 / s); r.castShadow = true; r.receiveShadow = true; scene.add(r); OBS.push({ x, z, r: s * 0.95 }); }
})();

/* ---------------- 可攀爬古松 ---------------- */
const TREES = [];
(function buildPines() {
  const spots = [[-14, -10], [16, -24], [-22, 34], [36, 14], [-48, 20], [12, 48], [-30, -28], [50, -38]];
  const bark = TM(0x4a3a2c), leaf = TM(0x2f4a36), leaf2 = TM(0x3f5f42);
  spots.forEach(([x, z]) => { if (!freeSpot(x, z, 2)) { x += 4; z += 3; }
    const g = new THREE.Group(), y0 = groundH(x, z); g.position.set(x, y0, z); let px = 0, py = 0, pz = 0, ang = wr() * 6.28;
    for (let i = 0; i < 4; i++) { const h = 1.6, lean = 0.25; const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.32 - i * 0.06, 0.4 - i * 0.06, h, 8), bark);
      const dx = Math.cos(ang) * Math.sin(lean) * h, dz = Math.sin(ang) * Math.sin(lean) * h; seg.position.set(px + dx / 2, py + h / 2, pz + dz / 2); seg.rotation.set(Math.sin(ang) * lean, 0, -Math.cos(ang) * lean); g.add(seg); px += dx; py += h * Math.cos(lean); pz += dz; ang += (wr() - 0.5) * 1.6; }
    for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), k % 2 ? leaf : leaf2); const a = wr() * 6.28, d = k === 0 ? 0 : 1.3 + wr();
      c.position.set(px + Math.cos(a) * d, py - 0.3 + k * 0.35 - (k ? 0.6 : 0), pz + Math.sin(a) * d); c.scale.set(2.4 - k * 0.25, 0.55, 2.0 - k * 0.2); g.add(c); }
    outlineAll(g, 0.06); shadowAll(g, true, false); scene.add(g);
    TREES.push({ x, z, top: y0 + py, perch: { x: x + px, z: z + pz, y: y0 + py - 0.2 } }); OBS.push({ x, z, r: 0.55 });
  });
})();

/* ---------------- 竹林（实例化 + 风动） ---------------- */
const SEE = { cam: { value: new THREE.Vector3(0, 100, 0) }, pl: { value: new THREE.Vector3(0, -100, 0) } };
const BAMBOO = (() => {
  const stalks = [], clumps = [];
  for (let gx = -84; gx <= 84; gx += 3.1) for (let gz = -84; gz <= 84; gz += 3.1) {
    const x = gx + (wr() - 0.5) * 2.2, z = gz + (wr() - 0.5) * 2.2; const edge = Math.max(Math.abs(x), Math.abs(z));
    const dens = vnoise(x * 0.05 + 100, z * 0.05) + (edge > 60 ? 0.5 : 0);
    if (dens < 0.62) continue; if (Math.hypot(x - PAV.x, z - PAV.z) < 18 || Math.hypot(x - RUINS.x, z - RUINS.z) < 15 || Math.hypot(x - PAGODA.x, z - PAGODA.z) < 6) continue;
    if (pathDist(x, z) < 4 || groundH(x, z) < WATER_Y + 0.2) continue; let near = false; for (const t of TREES) if (Math.hypot(x - t.x, z - t.z) < 5) near = true; if (near) continue;
    const n = 2 + Math.floor(wr() * 3); clumps.push({ x, z });
    for (let i = 0; i < n; i++) stalks.push({ x: x + (wr() - 0.5) * 1.4, z: z + (wr() - 0.5) * 1.4, h: 4.5 + wr() * 3.5 + (edge > 58 ? 4 : 0), r: 0.055 + wr() * 0.04, tx: (wr() - 0.5) * 0.12, tz: (wr() - 0.5) * 0.12 });
  }
  clumps.forEach(c => { if (Math.max(Math.abs(c.x), Math.abs(c.z)) < MAP_HALF + 2) OBS.push({ x: c.x, z: c.z, r: 0.75 }); });
  const windInject = (amp) => sh => { sh.uniforms.uT = UTIME; sh.uniforms.uCamP = SEE.cam; sh.uniforms.uPlP = SEE.pl;
    sh.vertexShader = 'uniform float uT; varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); float wph = instanceMatrix[3].x*0.21 + instanceMatrix[3].z*0.17; float hh = max(0., position.y); transformed.x += sin(uT*1.5 + wph)*' + amp + '*hh*hh; transformed.z += cos(uT*1.2 + wph)*' + amp + '*0.6*hh*hh; vWP = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = 'uniform vec3 uCamP, uPlP; varying vec3 vWP;\n' + sh.fragmentShader.replace('void main() {', 'void main() { vec3 pa = vWP - uCamP; vec3 ba = uPlP - uCamP; float hq = clamp(dot(pa,ba)/dot(ba,ba), 0., 1.); float dq = length(pa - ba*hq); if (hq < 0.96 && dq < 3.2) { if (fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898,78.233)))*43758.5453) > (dq/3.2)*(dq/3.2)*0.9) discard; }'); };
  const sg = new THREE.CylinderGeometry(1, 1.15, 1, 6, 4).translate(0, 0.5, 0);
  const sm = new THREE.MeshToonMaterial({ color: 0xffffff, map: TEX.bamboo, gradientMap: TOON_GRAD }); TEX.bamboo.repeat.set(1, 3); sm.onBeforeCompile = windInject('0.32'); sm.customProgramCacheKey = () => 'bamboo_s';
  const im = new THREE.InstancedMesh(sg, sm, stalks.length); const m = new THREE.Matrix4();
  const scol = new THREE.Color(); stalks.forEach((s, i) => { const y = groundH(s.x, s.z) - 0.2; _e.set(s.tx, 0, s.tz); _q.setFromEuler(_e); m.compose(_v1.set(s.x, y, s.z), _q, _s.set(s.r, s.h, s.r)); im.setMatrixAt(i, m); scol.setHSL(0.22 + wr() * 0.08, 0.18 + wr() * 0.2, 0.36 + wr() * 0.22); im.setColorAt(i, scol); });
  im.castShadow = true; im.receiveShadow = false; im.frustumCulled = false; scene.add(im);
  // 叶簇
  const lp = []; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28 + 0.3; const lg2 = new THREE.PlaneGeometry(0.22, 1.5, 1, 3).translate(0, 0.75, 0); const pp = lg2.attributes.position; for (let j = 0; j < pp.count; j++) { const yy = pp.getY(j); pp.setX(j, pp.getX(j) * (1 - Math.pow(yy / 1.5 - 0.35, 2) * 1.6)); pp.setZ(j, -Math.pow(yy / 1.5, 2) * 0.5); } lp.push({ geo: lg2, m: MX(0, 0, 0, 1.0 + (k % 3) * 0.2, a, 0.0), c: 0xffffff }); }
  const lg = mergeParts(lp);
  const lm = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: false, gradientMap: TOON_GRAD, side: THREE.DoubleSide }); lm.onBeforeCompile = windInject('0.5'); lm.customProgramCacheKey = () => 'bamboo_l';
  const nl = Math.min(stalks.length * 3, 14000), li = new THREE.InstancedMesh(lg, lm, nl); let c = 0; const col = new THREE.Color();
  const order = stalks.map((s, i) => i).sort(() => wr() - 0.5);
  for (const si of order) { const s = stalks[si]; for (let k = 0; k < 3 && c < nl; k++) { const t = 0.5 + k * 0.17 + wr() * 0.08, y = groundH(s.x, s.z) - 0.2 + s.h * t; const sc = 0.55 + wr() * 0.45;
    _e.set((wr() - 0.5) * 0.6, wr() * 6.28, (wr() - 0.5) * 0.6); _q.setFromEuler(_e); m.compose(_v1.set(s.x + s.tx * s.h * t, y, s.z + s.tz * s.h * t), _q, _s.set(sc, sc, sc)); li.setMatrixAt(c, m);
    col.setHSL(0.24 + wr() * 0.08, 0.22 + wr() * 0.18, 0.2 + wr() * 0.12); li.setColorAt(c, col); c++; } }
  li.count = c; li.castShadow = true; li.frustumCulled = false; scene.add(li);
  return { stalks: im, leaves: li, count: stalks.length };
})();

/* ---------------- 草丛 ---------------- */
(function buildGrass() {
  const n = QS.get('low') === '1' ? 1200 : 3200, parts = [];
  for (let k = 0; k < 5; k++) parts.push({ geo: new THREE.ConeGeometry(0.05, 0.6, 3).translate(0, 0.3, 0), m: MX((k - 2) * 0.07, 0, 0, 0, 0, (k - 2) * 0.25), c: 0xffffff });
  const g = mergeParts(parts); const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = sh => { sh.uniforms.uT = UTIME; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); float wph = instanceMatrix[3].x*0.5 + instanceMatrix[3].z*0.3; transformed.x += sin(uT*2.2+wph)*0.18*position.y*position.y;'); };
  const im = new THREE.InstancedMesh(g, mat, n), m = new THREE.Matrix4(), col = new THREE.Color(); let c = 0;
  for (let i = 0; i < n * 3 && c < n; i++) { const x = (wr() - 0.5) * 150, z = (wr() - 0.5) * 150; const h = groundH(x, z); if (h < WATER_Y + 0.1 || pathDist(x, z) < 1.5 || Math.hypot(x - PAV.x, z - PAV.z - 2) < 9) continue;
    const s = 0.7 + wr() * 0.9; _e.set(0, wr() * 6.28, 0); _q.setFromEuler(_e); m.compose(_v1.set(x, h - 0.05, z), _q, _s.set(s, s * (0.8 + wr() * 0.8), s)); im.setMatrixAt(c, m); col.setHSL(0.2 + wr() * 0.08, 0.35, 0.3 + wr() * 0.15); im.setColorAt(c, col); c++; }
  im.count = c; im.frustumCulled = false; im.receiveShadow = true; scene.add(im);
})();

/* ---------------- 拾取物：灵石堆 / 灯油瓮 / 埋藏点 ---------------- */
const STONE_MAX = 600;
const stoneShard = new THREE.OctahedronGeometry(0.22, 0); stoneShard.scale(0.7, 1.6, 0.7);
const stoneIM = new THREE.InstancedMesh(stoneShard, new THREE.MeshToonMaterial({ color: 0x7fffcf, gradientMap: TOON_GRAD, emissive: 0x1fbf8a, emissiveIntensity: 0.6 }), STONE_MAX);
stoneIM.frustumCulled = false; stoneIM.count = 0; scene.add(stoneIM);
const stoneGlowGeo = new THREE.BufferGeometry(); const SG_POS = new Float32Array(120 * 3); stoneGlowGeo.setAttribute('position', new THREE.BufferAttribute(SG_POS, 3).setUsage(THREE.DynamicDrawUsage));
const stoneGlow = new THREE.Points(stoneGlowGeo, new THREE.PointsMaterial({ map: TEX.glow, color: 0x5fffc0, size: 3.2, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); stoneGlow.frustumCulled = false; scene.add(stoneGlow);
const PILES = [], JARS = [], CACHES = [];
function clearPickups() { PILES.length = 0; JARS.forEach(j => scene.remove(j.g)); JARS.length = 0; CACHES.forEach(c => scene.remove(c.g)); CACHES.length = 0; }
function seedDay(day) {
  clearPickups();
  const total = CFG.dayStones[Math.min(day - 1, 2)]; let sum = 0, guard = 0;
  while (sum < total && guard++ < 400) {
    const a = wr() * 6.28, d = 8 + Math.pow(wr(), 0.7) * 58; const x = PAV.porch.x + Math.cos(a) * d, z = PAV.porch.z + Math.sin(a) * d - 10;
    if (!freeSpot(x, z, 1.2) || Math.hypot(x - PAV.x, z - PAV.z) < 10) continue;
    const zone = d < 25 ? 0 : d < 45 ? 1 : 2; const val = Math.min(total - sum, [8, 18, 34][zone] + Math.floor(wr() * [6, 10, 16][zone]));
    PILES.push({ x, z, y: groundH(x, z), val, zone, shards: clamp(Math.round(val / 6), 2, 7), t: wr() * 6, alive: true, rot: wr() * 6 }); sum += val;
  }
  for (let i = 0; i < CFG.dayJars; i++) { let x, z, k = 0; do { x = (wr() - 0.5) * 120; z = (wr() - 0.5) * 120; k++; } while ((!freeSpot(x, z, 1.5) || Math.hypot(x - PAV.x, z - PAV.z) < 18) && k < 60); JARS.push(makeJar(x, z)); }
  const nc = CFG.dayCaches[Math.min(day - 1, 2)];
  for (let i = 0; i < nc; i++) { let x, z, k = 0; do { const a = wr() * 6.28, d = 25 + wr() * 38; x = Math.cos(a) * d; z = Math.sin(a) * d; k++; } while ((!freeSpot(x, z, 2) || Math.hypot(x - PAV.x, z - PAV.z) < 20) && k < 80); CACHES.push(makeCache(x, z)); }
  rebuildStones();
}
function rebuildStones() {
  let c = 0, gi = 0; const m = new THREE.Matrix4();
  for (const p of PILES) { if (!p.alive) continue; const n = p.shards; for (let i = 0; i < n && c < STONE_MAX; i++) { p['i' + i] = c; c++; }
    if (gi < 120) { SG_POS[gi * 3] = p.x; SG_POS[gi * 3 + 1] = p.y + 0.6; SG_POS[gi * 3 + 2] = p.z; gi++; } }
  stoneIM.count = c; stoneGlowGeo.setDrawRange(0, gi); stoneGlowGeo.attributes.position.needsUpdate = true;
}
function updateStones(t) {
  const m = new THREE.Matrix4(); let c = 0;
  for (const p of PILES) { if (!p.alive) continue; const n = p.shards;
    for (let i = 0; i < n && c < STONE_MAX; i++) { const a = p.rot + i / n * 6.28, r = i === 0 ? 0 : 0.35 + (i % 2) * 0.15; const sc = (i === 0 ? 1.4 : 0.8 + (i % 3) * 0.15) * (p.zone === 2 ? 1.25 : 1);
      _e.set(Math.cos(a) * 0.35 * (i ? 1 : 0), a, Math.sin(a) * 0.35 * (i ? 1 : 0)); _q.setFromEuler(_e); m.compose(_v1.set(p.x + Math.cos(a) * r, p.y + 0.3 * sc + Math.sin(t * 2 + p.t + i) * 0.05, p.z + Math.sin(a) * r), _q, _s.set(sc, sc, sc)); stoneIM.setMatrixAt(c++, m); } }
  stoneIM.count = c; stoneIM.instanceMatrix.needsUpdate = true;
}
function makeJar(x, z) {
  const g = new THREE.Group(); const y = groundH(x, z);
  const body = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.01, 0), new THREE.Vector2(0.32, 0.03), new THREE.Vector2(0.45, 0.35), new THREE.Vector2(0.38, 0.7), new THREE.Vector2(0.2, 0.82), new THREE.Vector2(0.22, 0.92)], 14), TM(0x6a4a2e)); g.add(body);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.32), new THREE.MeshBasicMaterial({ map: textTex('油', { w: 128, h: 128, bg: '#c43020', color: '#ffe0a0', size: 90 }) })); lab.position.set(0, 0.42, 0.43); g.add(lab);
  const gl = glowSprite(0xffb050, 1.8, 0.5); gl.position.y = 0.9; g.add(gl);
  outlineAll(g, 0.03, m => m === lab); g.position.set(x, y, z); scene.add(g); return { x, z, g, alive: true };
}
function makeCache(x, z) {
  const g = new THREE.Group(); const y = groundH(x, z);
  const dec = groundDecal(TEX.array, 0xffd27a, 3.2, 0.55); dec.position.y = 0.08; g.add(dec);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 6, 0, 6.29, 0, Math.PI / 2), TM(0x5a4a36)); mound.scale.y = 0.45; g.add(mound); addOutline(mound, 0.04);
  const tal = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.9), new THREE.MeshBasicMaterial({ map: TEX.talisman, side: THREE.DoubleSide, transparent: true })); tal.position.y = 1.6; g.add(tal);
  const beam = new THREE.Mesh(SHARED.cyl, new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.scale.set(0.5, 14, 0.5); beam.position.y = 7; g.add(beam);
  g.position.set(x, y, z); scene.add(g); return { x, z, g, tal, dec, alive: true, dug: false };
}

/* ---------------- 昼夜环境 ---------------- */
const ENV_PRESET = {
  day: { top: 0x7fb6d9, hor: 0xebe3c9, bot: 0xb8c4b0, fog: 0xcfd6c8, fn: 50, ff: 160, sun: 0xfff0d2, si: 1.15, sd: [0.45, 0.85, 0.35], hs: 0xdbe9ff, hg: 0x5f6a48, hi: 0.72, torch: 0, star: 0, mt: 0xffffff, water: 0x3f7f86, wsky: 0xcfe0e0, lamp: 0, cloud: 0xffffff },
  dusk: { top: 0x3c3f6e, hor: 0xff9a5a, bot: 0x7a4a3a, fog: 0xb07a5e, fn: 32, ff: 125, sun: 0xffa060, si: 0.85, sd: [-0.8, 0.22, 0.3], hs: 0xffb88a, hg: 0x3a2a2a, hi: 0.55, torch: 0.9, star: 0.2, mt: 0xd09080, water: 0x5a4a5a, wsky: 0xff9a6a, lamp: 0.7, cloud: 0xffb080 },
  night: { top: 0x04070f, hor: 0x16243a, bot: 0x05070a, fog: 0x0a1220, fn: 10, ff: 54, sun: 0x8fb0ff, si: 0.4, sd: [0.3, 0.9, -0.45], hs: 0x2a3a66, hg: 0x0a0c10, hi: 0.42, torch: 1.9, star: 1, mt: 0x34405a, water: 0x0c1e2c, wsky: 0x2a3a5a, lamp: 1, cloud: 0x3a4660 },
  trib: { top: 0x14020c, hor: 0x52102a, bot: 0x0a0206, fog: 0x1c0814, fn: 10, ff: 50, sun: 0xc070ff, si: 0.48, sd: [0.2, 0.9, -0.3], hs: 0x5a2050, hg: 0x100408, hi: 0.46, torch: 1.9, star: 0.15, mt: 0x5a2040, water: 0x2a0a20, wsky: 0x6a1a40, lamp: 1, cloud: 0x6a2048 },
  dawn: { top: 0x5a78b0, hor: 0xffc48a, bot: 0x8a7a6a, fog: 0xe0b090, fn: 30, ff: 130, sun: 0xffd0a0, si: 0.95, sd: [0.85, 0.28, 0.2], hs: 0xffd8b0, hg: 0x4a4038, hi: 0.62, torch: 0.4, star: 0.1, mt: 0xffc0a0, water: 0x6a7a8a, wsky: 0xffc8a0, lamp: 0.4, cloud: 0xffd0b0 },
};
const ENV = { cur: null };
(function () { const p = ENV_PRESET.day; ENV.cur = {}; for (const k in p) ENV.cur[k] = Array.isArray(p[k]) ? p[k].slice() : (typeof p[k] === 'number' && k !== 'fn' && k !== 'ff' && k !== 'si' && k !== 'hi' && k !== 'torch' && k !== 'star' && k !== 'lamp' ? new THREE.Color(p[k]) : p[k]); })();
const COLOR_KEYS = ['top', 'hor', 'bot', 'fog', 'sun', 'hs', 'hg', 'mt', 'water', 'wsky', 'cloud'];
function envLerp(target, k) {
  const c = ENV.cur;
  for (const key of COLOR_KEYS) c[key].lerp(_col.set(target[key]), k);
  for (const key of ['fn', 'ff', 'si', 'hi', 'torch', 'star', 'lamp']) c[key] = lerp(c[key], target[key], k);
  for (let i = 0; i < 3; i++) c.sd[i] = lerp(c.sd[i], target.sd[i], k);
}
function applyEnv(px, pz, fuel, sealFlash) {
  const c = ENV.cur;
  skyU.top.value.copy(c.top); skyU.hor.value.copy(c.hor); skyU.bot.value.copy(c.bot); skyU.sunCol.value.copy(c.sun).multiplyScalar(c.star > 0.5 ? 0.3 : 1);
  skyU.sunDir.value.set(c.sd[0], c.sd[1], c.sd[2]);
  scene.fog.color.copy(c.fog);
  const fuelK = fuel > 0 ? 1 : 0.6; scene.fog.near = c.fn * (c.star > 0.5 ? fuelK : 1); scene.fog.far = c.ff * (c.star > 0.5 ? (fuel > 0 ? 0.75 + 0.25 * Math.min(1, fuel / 40) : 0.6) : 1);
  sun.color.copy(c.sun); sun.intensity = c.si; hemi.color.copy(c.hs); hemi.groundColor.copy(c.hg); hemi.intensity = c.hi;
  const d = _v1.set(c.sd[0], c.sd[1], c.sd[2]).normalize();
  sun.position.set(px + d.x * 70, d.y * 70, pz + d.z * 70); sun.target.position.set(px, 0, pz); sun.target.updateMatrixWorld();
  stars.material.opacity = c.star; stars.position.set(px, 0, pz);
  moonSpr.position.set(px + d.x * 480, d.y * 480, pz + d.z * 480); moonDisk.position.copy(moonSpr.position); moonDisk.lookAt(camera.position);
  moonSpr.material.opacity = c.star * 0.6; moonDisk.material.opacity = c.star; moonDisk.visible = c.star > 0.05;
  mtFar.material.color.copy(c.mt); mtNear.material.color.copy(c.mt).multiplyScalar(0.85); mtFar.position.x = mtNear.position.x = px; mtFar.position.z = mtNear.position.z = pz; sky.position.set(px, 0, pz);
  waterU.uCol.value.copy(c.water); waterU.uSky.value.copy(c.wsky);
  for (const s of cloudSprites) { s.material.color.copy(c.cloud); s.material.opacity = 0.55 * (1 - c.star * 0.6); }
  // 灯火
  const L = c.lamp; pavParts.winMat.emissiveIntensity = 0.15 + L * 0.9;
  for (const l of pavParts.lanterns) { l.userData.gl.material.opacity = L * 0.9; l.userData.body.material.emissiveIntensity = 0.3 + L; }
  for (const s of pavParts.stoneLamps.concat(STATIC_LAMPS)) s.userData.gl.material.opacity = L * 0.8;
  pavLight.intensity = L * 1.4;
}
function updateClouds(dt, px, pz) { for (const s of cloudSprites) { s.userData.a += s.userData.sp * dt; s.position.set(px + Math.cos(s.userData.a) * s.userData.r, s.userData.y, pz + Math.sin(s.userData.a) * s.userData.r); } }