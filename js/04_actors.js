'use strict';
/* ==========================================================
 * 04 actors：主角、NPC、六种普通怪（实例化）、镇墓石卫、无头将军
 * ========================================================== */
function P_(geo, m, c) { return { geo, m, c }; }

/* ---------------- 主角：天工阁传人 ---------------- */
function buildHero() {
  const g = new THREE.Group();
  const robe = TM(0x3e6f73), robeD = TM(0x284a4e), white = TM(0xece4d2), skin = TM(0xe8c6a0), hair = TM(0x161414), red = TM(0xb8322a), boot = TM(0x1e1a18), gold = TM(0xc9a14a);
  const body = new THREE.Group(); g.add(body);
  const mk = (geo, mat, x, y, z, parent = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const legs = [];
  for (const k of [-1, 1]) { const L = new THREE.Group(); L.position.set(k * 0.11, 0.86, 0); body.add(L);
    mk(new THREE.CylinderGeometry(0.075, 0.065, 0.78, 8).translate(0, -0.39, 0), robeD, 0, 0, 0, L); mk(new THREE.BoxGeometry(0.13, 0.1, 0.24), boot, 0, -0.8, 0.04, L); legs.push(L); }
  const skirt = mk(new THREE.CylinderGeometry(0.21, 0.4, 0.72, 12, 1, true), robe, 0, 0.62, 0); skirt.material = TM(0x3e6f73, { side: THREE.DoubleSide });
  mk(new THREE.CylinderGeometry(0.17, 0.21, 0.56, 10), robe, 0, 1.2, 0);
  mk(new THREE.TorusGeometry(0.2, 0.045, 6, 14).rotateX(Math.PI / 2), red, 0, 0.98, 0);
  for (const k of [-1, 1]) { const c = mk(new THREE.BoxGeometry(0.05, 0.36, 0.03), white, k * 0.06, 1.32, 0.17); c.rotation.z = k * 0.45; }
  const arms = [];
  for (const k of [-1, 1]) { const A = new THREE.Group(); A.position.set(k * 0.24, 1.42, 0); body.add(A);
    mk(new THREE.CylinderGeometry(0.06, 0.055, 0.5, 8).translate(0, -0.25, 0), robe, 0, 0, 0, A);
    mk(new THREE.CylinderGeometry(0.07, 0.17, 0.32, 10, 1, true).translate(0, -0.45, 0), TM(0x2f585c, { side: THREE.DoubleSide }), 0, 0, 0, A);
    mk(new THREE.SphereGeometry(0.05, 8, 6), skin, 0, -0.6, 0, A); A.rotation.z = k * 0.12; arms.push(A); }
  const head = new THREE.Group(); head.position.y = 1.62; body.add(head);
  mk(new THREE.SphereGeometry(0.13, 14, 10), skin, 0, 0, 0, head);
  const hr = mk(new THREE.SphereGeometry(0.142, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, 0, 0.012, -0.015, head); hr.rotation.x = -0.35;
  mk(new THREE.SphereGeometry(0.07, 10, 8), hair, 0, 0.14, -0.06, head);
  mk(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8), gold, 0, 0.21, -0.06, head);
  mk(new THREE.BoxGeometry(0.04, 0.012, 0.01), hair, -0.045, 0.02, 0.123, head); mk(new THREE.BoxGeometry(0.04, 0.012, 0.01), hair, 0.045, 0.02, 0.123, head);
  const ribbons = [];
  for (const k of [-1, 1]) { const r = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.55).translate(0, -0.27, 0), TM(0xc8322a, { side: THREE.DoubleSide })); r.position.set(k * 0.03, 0.14, -0.12); r.rotation.x = 0.5; head.add(r); ribbons.push(r); }
  outlineAll(g, 0.018); shadowAll(g, true, false);
  g.userData = { body, legs, arms, head, ribbons, skirt, t: 0 };
  return g;
}
function animHero(g, dt, speed, opts = {}) {
  const u = g.userData; u.t += dt * (speed > 0.3 ? 9 + speed : 2);
  const s = clamp(speed / 6, 0, 1), sw = Math.sin(u.t) * 0.75 * s;
  u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw; u.arms[0].rotation.x = -sw * 0.8; u.arms[1].rotation.x = sw * 0.8;
  u.body.position.y = Math.abs(Math.sin(u.t)) * 0.06 * s + Math.sin(u.t * 0.5) * 0.01 * (1 - s);
  u.body.rotation.x = s * 0.12; u.ribbons.forEach((r, i) => { r.rotation.x = 0.5 + s * 0.7 + Math.sin(u.t * 1.3 + i) * 0.15; });
  if (opts.cast) { u.arms[0].rotation.x = -1.4; u.arms[1].rotation.x = -1.4; u.arms[0].rotation.z = -0.4; u.arms[1].rotation.z = 0.4; } else { u.arms[0].rotation.z = -0.12; u.arms[1].rotation.z = 0.12; }
}

/* ---------------- NPC：鉴宝师 / 铸剑师 ---------------- */
function buildAppraiser() {
  const g = new THREE.Group(); const robe = TM(0x6a6660), skin = TM(0xe0c0a0), white = TM(0xf0ece4), hat = TM(0x1e1e22), gold = TM(0xc9a14a);
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.22, 0.46, 1.25, 12), robe, 0, 0.62, 0);
  add(new THREE.CylinderGeometry(0.2, 0.22, 0.4, 10), robe, 0, 1.38, 0);
  add(new THREE.SphereGeometry(0.14, 12, 10), skin, 0, 1.7, 0);
  const beard = add(new THREE.ConeGeometry(0.1, 0.45, 8), white, 0, 1.44, 0.1); beard.rotation.x = Math.PI + 0.25;
  add(new THREE.CylinderGeometry(0.16, 0.15, 0.16, 12), hat, 0, 1.86, 0); add(new THREE.BoxGeometry(0.5, 0.03, 0.08), hat, 0, 1.82, -0.08);
  const arm = add(new THREE.CylinderGeometry(0.06, 0.12, 0.5, 8), robe, 0.22, 1.25, 0.18); arm.rotation.x = -1.0;
  const lens = add(new THREE.TorusGeometry(0.07, 0.012, 6, 14), gold, 0.24, 1.42, 0.42); lens.rotation.x = -0.3;
  outlineAll(g, 0.02); shadowAll(g); return g;
}
function buildSmith() {
  const g = new THREE.Group(); const skin = TM(0xb07850), apron = TM(0x4a3020), pants = TM(0x2a2420), band = TM(0xb8322a), iron = TM(0x3a3a3e), wood = TM(0x6a4a2a);
  const body = new THREE.Group(); g.add(body);
  const add = (geo, mat, x, y, z, p = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  for (const k of [-1, 1]) add(new THREE.CylinderGeometry(0.11, 0.1, 0.85, 8), pants, k * 0.14, 0.43, 0);
  add(new THREE.CylinderGeometry(0.28, 0.25, 0.7, 10), skin, 0, 1.2, 0);
  add(new THREE.BoxGeometry(0.5, 0.85, 0.06), apron, 0, 1.0, 0.25);
  add(new THREE.SphereGeometry(0.16, 12, 10), skin, 0, 1.72, 0); add(new THREE.TorusGeometry(0.155, 0.03, 6, 14).rotateX(Math.PI / 2), band, 0, 1.78, 0);
  const armL = new THREE.Group(); armL.position.set(-0.34, 1.48, 0); body.add(armL); add(new THREE.CylinderGeometry(0.09, 0.08, 0.6, 8).translate(0, -0.3, 0), skin, 0, 0, 0, armL); armL.rotation.z = 0.3;
  const armR = new THREE.Group(); armR.position.set(0.34, 1.48, 0); body.add(armR); add(new THREE.CylinderGeometry(0.09, 0.08, 0.6, 8).translate(0, -0.3, 0), skin, 0, 0, 0, armR);
  const hammer = new THREE.Group(); hammer.position.set(0, -0.6, 0); armR.add(hammer); add(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6).translate(0, 0.15, 0).rotateX(Math.PI / 2), wood, 0, 0, 0, hammer); add(new THREE.BoxGeometry(0.16, 0.16, 0.26), iron, 0, 0, 0.42, hammer);
  outlineAll(g, 0.02); shadowAll(g); g.userData = { armR, body }; armR.rotation.x = -0.4; return g;
}

/* ---------------- 普通怪：合并几何 + 实例化 ---------------- */
const MON_TYPES = ['liumin', 'guizu', 'shanxiao', 'shushi', 'guihuo', 'daoke'];
const MONVIS = {};
(function buildMonVis() {
  const C = (r, t, h, s = 8) => new THREE.CylinderGeometry(r, t, h, s), S = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h), K = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s), B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  MONVIS.liumin = { parts: [P_(C(0.24, 0.46, 1.0, 9), MX(0, 0.5, 0), 0x56606a), P_(S(0.3), MX(0, 1.02, 0.06, 0.3, 0, 0, 1, 1.15, 0.95), 0x48525c), P_(S(0.16), MX(0, 1.3, 0.24), 0xcfd8d2),
      P_(K(0.18, 0.4, 7), MX(0, 1.28, 0.16, Math.PI - 0.6, 0, 0), 0x1a1a1e), P_(C(0.05, 0.045, 0.6, 6), MX(-0.22, 1.05, 0.32, -1.25, 0, 0.1), 0x48525c), P_(C(0.05, 0.045, 0.6, 6), MX(0.22, 1.05, 0.32, -1.25, 0, -0.1), 0x48525c),
      P_(S(0.06), MX(-0.22, 1.0, 0.62), 0xcfd8d2), P_(S(0.06), MX(0.22, 1.0, 0.62), 0xcfd8d2)], eyes: [[-0.06, 1.33, 0.38], [0.06, 1.33, 0.38]], h: 1.5 };
  MONVIS.guizu = { parts: [P_(C(0.07, 0.07, 0.8, 6), MX(-0.12, 0.4, 0), 0x22201e), P_(C(0.07, 0.07, 0.8, 6), MX(0.12, 0.4, 0), 0x22201e), P_(C(0.27, 0.3, 0.75, 8), MX(0, 1.05, 0), 0x2e3a34), P_(B(0.62, 0.12, 0.3), MX(0, 1.4, 0), 0x3f4f44),
      P_(S(0.16), MX(0, 1.58, 0.02), 0x1a1a1a), P_(S(0.2, 10, 6), MX(0, 1.66, 0, 0, 0, 0, 1, 0.7, 1), 0x3a4a40), P_(K(0.06, 0.28, 6), MX(0, 1.88, 0), 0xb3241a),
      P_(C(0.025, 0.025, 2.2, 5), MX(0.32, 1.2, 0.2, 0.5, 0, 0), 0x5a3a22), P_(K(0.06, 0.3, 4), MX(0.32, 2.2, 0.75, 0.5, 0, 0), 0xbfc4c8)], eyes: [[-0.06, 1.58, 0.16], [0.06, 1.58, 0.16]], h: 1.7 };
  MONVIS.shanxiao = { parts: [P_(S(0.6), MX(0, 1.0, 0, 0.25, 0, 0, 1, 1.05, 0.9), 0x6a4a32), P_(S(0.27), MX(0, 1.55, 0.25), 0xc0302a), P_(B(0.06, 0.25, 0.04), MX(0, 1.55, 0.51), 0xf0e0c0), P_(B(0.3, 0.04, 0.04), MX(0, 1.48, 0.5), 0xf0e0c0),
      P_(K(0.06, 0.25, 5), MX(-0.18, 1.82, 0.2, 0, 0, 0.5), 0xe0d0b0), P_(K(0.06, 0.25, 5), MX(0.18, 1.82, 0.2, 0, 0, -0.5), 0xe0d0b0),
      P_(C(0.13, 0.11, 1.05, 7), MX(-0.6, 0.75, 0.15, 0.2, 0, 0.25), 0x5a3a26), P_(C(0.13, 0.11, 1.05, 7), MX(0.6, 0.75, 0.15, 0.2, 0, -0.25), 0x5a3a26), P_(S(0.15), MX(-0.72, 0.25, 0.25), 0x3a2a1e), P_(S(0.15), MX(0.72, 0.25, 0.25), 0x3a2a1e),
      P_(C(0.12, 0.12, 0.5, 6), MX(-0.22, 0.25, 0), 0x4a3424), P_(C(0.12, 0.12, 0.5, 6), MX(0.22, 0.25, 0), 0x4a3424)], eyes: [[-0.1, 1.62, 0.5], [0.1, 1.62, 0.5]], h: 2.0 };
  MONVIS.shushi = { parts: [P_(C(0.2, 0.48, 1.4, 10), MX(0, 0.7, 0), 0x8a1e1a), P_(C(0.18, 0.2, 0.3, 8), MX(0, 1.5, 0), 0x6a1612), P_(S(0.14), MX(0, 1.72, 0.02), 0xe2d6c8),
      P_(C(0.13, 0.15, 0.42, 8), MX(0, 2.0, 0), 0x111114), P_(C(0.34, 0.34, 0.03, 12), MX(0, 1.82, 0), 0x111114), P_(B(0.12, 0.34, 0.01), MX(0, 1.68, 0.16), 0xe8c35a),
      P_(C(0.025, 0.025, 1.9, 5), MX(-0.38, 0.95, 0.1, 0, 0, 0.08), 0x4a2a16), P_(S(0.09), MX(-0.45, 1.9, 0.1), 0xc9a14a), P_(C(0.06, 0.1, 0.4, 8), MX(0.26, 1.25, 0.2, -0.9, 0, -0.2), 0x8a1e1a)], eyes: [[-0.05, 1.74, 0.13], [0.05, 1.74, 0.13]], h: 1.9 };
  MONVIS.guihuo = { parts: [P_(S(0.28, 12, 10), MX(0, 1.0, 0), 0x8affe0), P_(K(0.22, 0.6, 8), MX(0, 1.38, -0.05), 0x5fffc8), P_(K(0.12, 0.45, 6), MX(0.16, 1.3, -0.1, 0, 0, -0.4), 0x3fdfb0), P_(K(0.12, 0.45, 6), MX(-0.16, 1.3, -0.1, 0, 0, 0.4), 0x3fdfb0), P_(S(0.13), MX(0, 1.0, 0), 0xffffff)],
    eyes: [[-0.08, 1.04, 0.24], [0.08, 1.04, 0.24]], h: 1.2, basic: true };
  MONVIS.daoke = { parts: [P_(C(0.22, 0.42, 1.2, 10), MX(0, 0.62, 0), 0x18181f), P_(C(0.2, 0.24, 0.45, 8), MX(0, 1.42, 0), 0x22222a), P_(B(0.45, 0.08, 0.32), MX(0, 1.0, 0), 0xa0201a),
      P_(S(0.15), MX(0, 1.75, 0.02, 0, 0, 0, 1, 1.15, 0.9), 0xf2f2f0), P_(K(0.5, 0.28, 12), MX(0, 1.97, 0), 0x8a7a4a),
      P_(B(0.04, 1.1, 0.08), MX(0.36, 1.05, 0.28, 0.6, 0, -0.2), 0xd8dde2), P_(B(0.06, 0.25, 0.07), MX(0.33, 1.3, -0.06, 0.6, 0, -0.2), 0x111111), P_(C(0.06, 0.1, 0.45, 8), MX(0.3, 1.38, 0.12, -0.7, 0, -0.3), 0x22222a)], eyes: [], h: 1.95 };
  for (const k of MON_TYPES) { const v = MONVIS[k]; v.geo = mergeParts(v.parts); }
})();
const MON_CAP = 170;
const MONR = {};
const eyeIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff3a20 }), MON_CAP * 2 + 20); eyeIM.frustumCulled = false; eyeIM.count = 0; scene.add(eyeIM);
for (const k of MON_TYPES) {
  const v = MONVIS[k];
  const mat = v.basic ? new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }) : new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TOON_GRAD });
  const body = new THREE.InstancedMesh(v.geo, mat, MON_CAP); body.frustumCulled = false; body.castShadow = !v.basic;
  for (let i = 0; i < MON_CAP; i++) body.setColorAt(i, _col.set(0xffffff)); body.count = 0;
  scene.add(body);
  let ol = null; if (!v.basic) { ol = new THREE.InstancedMesh(v.geo, outlineMat(0.035), MON_CAP); ol.frustumCulled = false; ol.count = 0; scene.add(ol); }
  MONR[k] = { body, ol, n: 0 };
}

/* ---------------- 精英：镇墓石卫 ---------------- */
function buildStoneGuard() {
  const g = new THREE.Group(); const st = TM(0x7a786c, { map: TEX.stone }), st2 = TM(0x5e5c52, { map: TEX.stone }), rune = new THREE.MeshBasicMaterial({ color: 0xff3a1a });
  const add = (geo, mat, x, y, z, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  for (const k of [-1, 1]) { add(new THREE.BoxGeometry(0.55, 1.2, 0.6), st2, k * 0.45, 0.6, 0); add(new THREE.BoxGeometry(0.7, 0.3, 0.8), st, k * 0.45, 0.15, 0.05); }
  add(new THREE.BoxGeometry(1.6, 1.5, 1.0), st, 0, 1.95, 0); add(new THREE.BoxGeometry(1.3, 0.25, 1.05), st2, 0, 1.2, 0);
  add(new THREE.BoxGeometry(0.9, 0.7, 0.12), st2, 0, 2.0, 0.53); add(new THREE.BoxGeometry(0.5, 0.06, 0.02), rune, 0, 2.15, 0.6); add(new THREE.BoxGeometry(0.06, 0.4, 0.02), rune, 0, 1.95, 0.6);
  const head = add(new THREE.BoxGeometry(0.75, 0.7, 0.7), st, 0, 3.05, 0.05); add(new THREE.BoxGeometry(0.9, 0.18, 0.85), st2, 0, 3.45, 0.05);
  add(new THREE.BoxGeometry(0.16, 0.08, 0.02), rune, -0.17, 3.1, 0.41); add(new THREE.BoxGeometry(0.16, 0.08, 0.02), rune, 0.17, 3.1, 0.41);
  const arms = [];
  for (const k of [-1, 1]) { const A = new THREE.Group(); A.position.set(k * 1.0, 2.5, 0); g.add(A); add(new THREE.BoxGeometry(0.7, 0.5, 0.7), st2, 0, 0.05, 0, A); add(new THREE.BoxGeometry(0.42, 1.3, 0.42), st, 0, -0.75, 0, A); add(new THREE.BoxGeometry(0.5, 0.45, 0.5), st2, 0, -1.5, 0.05, A); arms.push(A); }
  const club = new THREE.Group(); arms[1].add(club); club.position.set(0, -1.5, 0.1); add(new THREE.CylinderGeometry(0.1, 0.1, 1.6, 6).rotateX(Math.PI / 2).translate(0, 0, 0.6), st2, 0, 0, 0, club); add(new THREE.BoxGeometry(0.6, 0.6, 0.8), st, 0, 0, 1.5, club);
  outlineAll(g, 0.05, m => m.material === rune); shadowAll(g); g.userData = { arms, head }; return g;
}
/* ---------------- 首领：无头将军 ---------------- */
function buildGeneral() {
  const g = new THREE.Group(); const iron = TM(0x2c2c34), iron2 = TM(0x45454f), gold = TM(0xb8913a), red = TM(0x8a1a16), dark = TM(0x111114);
  const body = new THREE.Group(); g.add(body);
  const add = (geo, mat, x, y, z, p = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  const legs = [];
  for (const k of [-1, 1]) { const L = new THREE.Group(); L.position.set(k * 0.45, 2.1, 0); body.add(L); add(new THREE.CylinderGeometry(0.26, 0.22, 2.0, 8).translate(0, -1.0, 0), iron, 0, 0, 0, L); add(new THREE.BoxGeometry(0.5, 0.35, 0.8), dark, 0, -2.0, 0.12, L); legs.push(L); }
  for (let i = 0; i < 6; i++) { const a = (i / 6 - 0.5) * 2.6; const pl = add(new THREE.BoxGeometry(0.55, 1.1, 0.08), i % 2 ? iron2 : iron, Math.sin(a) * 0.75, 1.75, Math.cos(a) * 0.62); pl.rotation.y = a; pl.rotation.x = 0.15; }
  add(new THREE.CylinderGeometry(0.75, 0.6, 1.6, 10), iron, 0, 3.0, 0);
  add(new THREE.BoxGeometry(1.2, 1.0, 0.2), iron2, 0, 3.1, 0.62); add(new THREE.TorusGeometry(0.28, 0.06, 6, 16), gold, 0, 3.15, 0.74);
  add(new THREE.TorusGeometry(0.72, 0.09, 6, 16).rotateX(Math.PI / 2), gold, 0, 2.3, 0);
  add(new THREE.BoxGeometry(1.0, 0.25, 0.85), red, 0, 2.35, 0);
  for (const k of [-1, 1]) { const sh = add(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), iron2, k * 1.0, 3.75, 0); sh.scale.set(1.1, 0.8, 1); add(new THREE.TorusGeometry(0.5, 0.05, 6, 14).rotateX(Math.PI / 2), gold, k * 1.0, 3.75, 0); }
  add(new THREE.CylinderGeometry(0.28, 0.34, 0.35, 10), dark, 0, 3.95, 0);
  const stump = add(new THREE.CircleGeometry(0.26, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3010 }), 0, 4.13, 0);
  const flameGl = glowSprite(0xff3a10, 2.8, 0.9); flameGl.position.set(0, 4.4, 0); body.add(flameGl);
  const arms = [];
  for (const k of [-1, 1]) { const A = new THREE.Group(); A.position.set(k * 1.1, 3.6, 0); body.add(A); add(new THREE.CylinderGeometry(0.22, 0.19, 1.6, 8).translate(0, -0.8, 0), iron, 0, 0, 0, A); add(new THREE.SphereGeometry(0.22, 8, 6), dark, 0, -1.65, 0.05, A); arms.push(A); }
  const blade = new THREE.Group(); blade.position.set(0, -1.65, 0.1); arms[1].add(blade);
  add(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 6).rotateX(Math.PI / 2).translate(0, 0, 0.6), dark, 0, 0, 0, blade);
  const bl = new THREE.Shape(); bl.moveTo(0, 0); bl.quadraticCurveTo(0.7, 0.4, 0.55, 1.6); bl.quadraticCurveTo(0.1, 1.2, -0.15, 0.1); bl.lineTo(0, 0);
  const bg = new THREE.ExtrudeGeometry(bl, { depth: 0.06, bevelEnabled: false }); bg.rotateX(Math.PI / 2); bg.translate(0, 0, 2.6); const bm = add(bg, TM(0xb8c0c8, { emissive: 0x401010 }), 0, 0, 0, blade);
  const capeU = { uT: UTIME };
  const capeM = TM(0x6a1210, { side: THREE.DoubleSide }); capeM.onBeforeCompile = sh => { sh.uniforms.uT = UTIME; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=vec3(position); float k=clamp(-position.y/3.4,0.,1.); transformed.z -= k*0.6 + sin(uT*3.0+position.y*1.6+position.x*2.)*0.25*k;'); };
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 3.4, 6, 10).translate(0, -1.7, 0), capeM); cape.position.set(0, 3.9, -0.62); body.add(cape);
  outlineAll(g, 0.06, m => m === stump || m === cape); shadowAll(g); g.userData = { body, legs, arms, blade, flameGl, cape };
  return g;
}

/* ---------------- 美术替换：角色立绘纸片（仅 http 环境，assets/ch_*.png） ---------------- */
const CHAR_BB = {};
function billboardFor(key, h, cb) {
  if (location.protocol === 'file:') return;
  tryAsset(key, img => { const t = new THREE.Texture(img); t.needsUpdate = true; const asp = img.width / img.height;
    const geo = new THREE.PlaneGeometry(h * asp, h).translate(0, h / 2, 0).rotateX(-0.35);
    const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide }); CHAR_BB[key] = { geo, mat }; cb && cb(geo, mat); });
}
function applyMonsterBillboards() {
  const map = { liumin: 'ch_liumin', guizu: 'ch_guizu', shanxiao: 'ch_shanxiao', shushi: 'ch_shushi', guihuo: 'ch_guihuo', daoke: 'ch_daoke' };
  for (const k in map) billboardFor(map[k], MONVIS[k].h * 1.15, (geo, mat) => { MONR[k].body.geometry = geo; MONR[k].body.material = mat; MONR[k].bb = true; if (MONR[k].ol) MONR[k].ol.visible = false; MONVIS[k].eyes = []; });
}
function attachBillboard(group, key, h) { billboardFor(key, h, (geo, mat) => { group.traverse(o => { if (o.isMesh) o.visible = false; }); const m = new THREE.Mesh(geo, mat); m.castShadow = true; group.add(m); group.userData.bb = m; }); }