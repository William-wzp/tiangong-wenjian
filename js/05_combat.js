'use strict';
/* ==========================================================
 * 05 combat：玩家状态、敌人 AI、飞剑、五行灵根、融合神通、词条、修为、受击
 * ========================================================== */
const P = { x: 0, z: 0, y: 0, vx: 0, vz: 0, face: 0, hp: 100, maxHp: 100, iframe: 0, barrier: 0, xp: 0, level: 1,
  roots: { metal: 0, water: 0, fire: 0 }, rootOrder: [], fusion: null, triple: false, pas: { atk: 0, spd: 0, mag: 0, cd: 0, hp: 0 }, god: false, onTree: null, treeT: 0 };
let RUN = null;
const equipped = () => RUN.weapons.find(w => w.weaponId === RUN.equippedId) || RUN.weapons[0];
const monsters = [];
const MSTAT = {
  liumin: { n: '失魂流民', hp: 22, spd: 2.1, dmg: 6, r: 0.5, xp: 1 },
  guizu: { n: '鬼卒', hp: 30, spd: 2.9, dmg: 8, r: 0.5, xp: 1 },
  shanxiao: { n: '山魈', hp: 50, spd: 2.3, dmg: 12, r: 0.8, xp: 2 },
  shushi: { n: '赤符术士', hp: 32, spd: 2.0, dmg: 9, r: 0.5, xp: 2 },
  guihuo: { n: '鬼火', hp: 14, spd: 4.0, dmg: 5, r: 0.4, xp: 1 },
  daoke: { n: '无面刀客', hp: 58, spd: 3.1, dmg: 13, r: 0.55, xp: 2 },
};
const ROOT_INFO = {
  metal: { n: '金', t: '金 · 剑', col: '#f2c94c', lv: ['1 剑 / 1.2 秒，剑伤 +15%', '一轮 3 剑', '穿透 2', '暴击追加 1 剑（0.6 秒冷却）', '万剑归宗：7 剑 / 0.8 秒，穿透 3，扇形剑雨'] },
  water: { n: '水', t: '水 · 冰', col: '#56ccf2', lv: ['水波 / 2 秒', '双波', '减速 30% / 1.5 秒', '冻结 0.6 秒（同目标 3 秒冷却）', '冰封千里：3 秒一次冰环，半径 5 米'] },
  fire: { n: '火', t: '火 · 炎', col: '#ff6b4a', lv: ['火球 / 2 秒', '一次 3 球', '灼烧 2 秒', '灼烧击杀爆炸，半径 2 米', '焚天朱雀：4 秒一次朱雀，火海 2 秒'] },
};
const FUSIONS = {
  'metal+water': { n: '玄冰剑狱', d: '冰剑贯穿冻结，冰晶碎裂；剑狱冰刺环绕', col: '#8fe8ff' },
  'fire+metal': { n: '焚天剑阵', d: '剑雨附火，贯穿引爆', col: '#ffa040' },
  'fire+water': { n: '阴阳逆转', d: '冰火反应引发范围爆裂，阴阳鱼环身', col: '#e0c0ff' },
  'fire+metal+water': { n: '太极诛仙剑阵', d: '冰剑冻结 → 火剑引爆 → 阴阳清场，每 4 秒一次', col: '#ffe08a' },
};
const PASSIVE = {
  atk: { n: '剑意', d: '攻击 +12%' }, spd: { n: '身法', d: '移速 +8%' }, mag: { n: '摄灵', d: '修为吸附范围 +40%' }, cd: { n: '凝神', d: '飞剑与神通冷却 -8%' }, hp: { n: '体魄', d: '生命上限 +20，并回复 20' },
};

/* ---------------- 空间网格 ---------------- */
const GRID = new Map(), CELL = 4;
const gk = (cx, cz) => cx * 1000 + cz;
function buildGrid() { GRID.clear(); for (const m of monsters) { if (!m.alive) continue; const k = gk(Math.floor(m.x / CELL), Math.floor(m.z / CELL)); let a = GRID.get(k); if (!a) GRID.set(k, a = []); a.push(m); } }
function forNear(x, z, r, fn) { const c0 = Math.floor((x - r) / CELL), c1 = Math.floor((x + r) / CELL), d0 = Math.floor((z - r) / CELL), d1 = Math.floor((z + r) / CELL);
  for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) { const a = GRID.get(gk(cx, cz)); if (a) for (const m of a) if (m.alive && !m.dying) { const d = Math.hypot(m.x - x, m.z - z); if (d < r + m.r) if (fn(m, d) === false) return; } } }
const OGRID = new Map();
function buildObsGrid() { OGRID.clear(); for (const o of OBS) { const c0 = Math.floor((o.x - o.r) / CELL), c1 = Math.floor((o.x + o.r) / CELL), d0 = Math.floor((o.z - o.r) / CELL), d1 = Math.floor((o.z + o.r) / CELL); for (let a = c0; a <= c1; a++) for (let b = d0; b <= d1; b++) { const k = gk(a, b); let l = OGRID.get(k); if (!l) OGRID.set(k, l = []); l.push(o); } } }
function pushOutFast(o, r) {
  const l = OGRID.get(gk(Math.floor(o.x / CELL), Math.floor(o.z / CELL))); if (l) for (const b of l) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz), m = b.r + r; if (d < m && d > 1e-4) { o.x = b.x + dx / d * m; o.z = b.z + dz / d * m; } }
  for (const b of BOXES) { if (o.x > b.x0 - r && o.x < b.x1 + r && o.z > b.z0 - r && o.z < b.z1 + r) { const dl = o.x - (b.x0 - r), dr = b.x1 + r - o.x, dt = o.z - (b.z0 - r), db = b.z1 + r - o.z, mn = Math.min(dl, dr, dt, db); if (mn === dl) o.x = b.x0 - r; else if (mn === dr) o.x = b.x1 + r; else if (mn === dt) o.z = b.z0 - r; else o.z = b.z1 + r; } }
  o.x = clamp(o.x, -MAP_HALF, MAP_HALF); o.z = clamp(o.z, -MAP_HALF, MAP_HALF);
}
function nearest(x, z, maxD, exclude) { let best = null, bd = maxD; for (const m of monsters) { if (!m.alive || m.dying || (exclude && exclude.has(m))) continue; const d = Math.hypot(m.x - x, m.z - z); if (d < bd) { bd = d; best = m; } } return best; }
function nearestN(x, z, maxD, n) { const arr = []; for (const m of monsters) { if (!m.alive || m.dying) continue; const d = Math.hypot(m.x - x, m.z - z); if (d < maxD) arr.push([d, m]); } arr.sort((a, b) => a[0] - b[0]); return arr.slice(0, n).map(a => a[1]); }

/* ---------------- 敌人 ---------------- */
function nightIdx() { return clamp(RUN.day, 1, 3) - 1; }
function spawnMonster(type, x, z, o = {}) {
  if (monsters.length >= CFG.monsterCap + 10 && !o.force) return null;
  const s = MSTAT[type], scale = (1 + CFG.hpScaleNight * nightIdx()) * (1 + 0.45 * (o.prog || 0));
  const m = { type, x, z, y: entH(x, z), vx: 0, vz: 0, face: Math.atan2(P.x - x, P.z - z), hp: s.hp * scale, maxHp: s.hp * scale, spd: s.spd * rnd(0.9, 1.1), dmg: s.dmg * (1 + 0.25 * nightIdx()), r: s.r, xp: s.xp,
    st: 'walk', stT: 0, cd: rnd(1, 3), slowT: 0, slowK: 0, frzT: 0, frzCd: 0, burnT: 0, burnD: 0, flash: 0, spawnT: 0.6, dying: 0, alive: true, atkCd: 0, orbT: 0, wob: rnd(0, 6.28), siege: !!o.siege, day: !!o.day };
  monsters.push(m); burstP(WINK, x, m.y + 0.3, z, 8, 0x111111, { spd: 2, up: 1.5, life: 0.7, size: 1.4, s1: 2.4, alpha: 0.7 });
  return m;
}
function spawnBig(kind) {
  const isBoss = kind === 'boss'; let x, z, k = 0;
  do { const a = rnd(0, 6.28), d = isBoss ? 16 : 14; x = P.x + Math.cos(a) * d; z = P.z + Math.sin(a) * d; k++; } while (!freeSpot(x, z, 2) && k < 40);
  const model = isBoss ? buildGeneral() : buildStoneGuard(); scene.add(model);
  if (isBoss) attachBillboard(model, 'ch_boss_general', 5.4); else attachBillboard(model, 'ch_elite_stoneguard', 3.6);
  const hp = isBoss ? CFG.bossHp : CFG.eliteHp[Math.min(1, nightIdx())];
  const m = { type: kind, big: true, boss: isBoss, model, x, z, y: entH(x, z), vx: 0, vz: 0, face: 0, hp, maxHp: hp, spd: isBoss ? 2.6 : 1.7, dmg: isBoss ? 22 : 18, r: isBoss ? 1.6 : 1.3, xp: isBoss ? 60 : 18,
    st: 'walk', stT: 0, cd: 2.5, slowT: 0, slowK: 0, frzT: 0, frzCd: 0, burnT: 0, burnD: 0, flash: 0, spawnT: 1.2, dying: 0, alive: true, atkCd: 0, orbT: 0, phase2: false, enraged: false, name: isBoss ? '无头将军' : '镇墓石卫' };
  monsters.push(m);
  telegraph(WFX, 'c', x, m.y, z, { r: 4, dur: 1.2 }); pillar(WFX, x, m.y, z, 2.5, 30, isBoss ? 0xff2a10 : 0xff6a30, 1.6, { grow: true });
  SFX.thunder(isBoss ? 1.4 : 1); shake(isBoss ? 0.9 : 0.6); flash(0.35, '#ff5030');
  bolt(WFX, camera, new THREE.Vector3(x, 40, z), new THREE.Vector3(x, m.y, z), 0xff6040, 0.3, 0.4, 14, 3);
  RUN.bigAlive = m; return m;
}
function hurtMonster(m, dmg, o = {}) {
  if (!m.alive || m.dying) return 0;
  if (m.frzT > 0 && o.shatter) dmg *= 1.5;
  m.hp -= dmg; m.flash = m.big ? 0.05 : 0.12;
  if (o.kb && !m.big) { const a = o.ang != null ? o.ang : Math.atan2(m.x - P.x, m.z - P.z); m.vx += Math.sin(a) * o.kb; m.vz += Math.cos(a) * o.kb; }
  const col = o.col || (o.crit ? '#ffb040' : '#fff4dc');
  dmgNum(camera, m.x, m.y + (m.big ? (m.boss ? 5 : 3.6) : 1.9), m.z, dmg, col, o.crit ? 26 : (m.big ? 20 : 17), o.merge === false ? null : (m.big ? 'b' + (o.src || '') : null));
  if (o.vamp) vampHeal(dmg);
  RUN.stats.dmg += dmg;
  if (m.hp <= 0) killMonster(m, o);
  return dmg;
}
function killMonster(m, o = {}) {
  m.dying = 0.35; m.alive = true; m.hp = 0; RUN.stats.kills++; RUN.killsPhase++;
  const y = m.y + (m.big ? 2 : 0.9);
  burstP(WINK, m.x, y, m.z, m.big ? 60 : 14, 0x0a0a0a, { spd: m.big ? 7 : 3.5, up: 2, life: 0.9, size: m.big ? 2.2 : 1.1, s1: m.big ? 3.5 : 1.8, alpha: 0.75 });
  burstP(WGLOW, m.x, y, m.z, m.big ? 60 : 10, m.type === 'guihuo' ? 0x5fffc8 : 0xff7040, { spd: 5, up: 3, life: 0.5, size: 0.35 });
  SFX.kill();
  dropXp(m.x, m.z, m.xp);
  if (o.burnKill && P.roots.fire >= 4) queueBoom(m.x, m.z, 2, getAtk() * 0.8 * rootMul('fire'), 0xff6a20, 'fire');
  if (m.big) {
    if (m.boss) { RUN.bossKilled = true; slowmo(1.2, 0.2); flash(0.8, '#ffe8b0'); shake(1.2); SFX.thunder(1.5); SFX.bianzhong(5); }
    else { const n = RUN.day >= 2 ? 2 : 1; RUN.cores += n; RUN.coresTotal += n; const g = rndi(20, 40), ir = rndi(1, 2); RUN.gold += g; RUN.iron += ir; RUN.alert = clamp(RUN.alert + CFG.alertEliteKill, 0, 100);
      toast('击杀镇墓石卫：灵核 +' + n + '　灵石 +' + g + '　陨铁 +' + ir, 'gold'); SFX.bianzhong(3); shake(0.8); track('elite_kill', { day: RUN.day }); }
    RUN.bigAlive = null;
  }
}
function removeMonster(m) { const i = monsters.indexOf(m); if (i >= 0) monsters.splice(i, 1); if (m.model) { scene.remove(m.model); m.model.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); } }
function freezeM(m, t) { if (m.boss) { m.slowT = Math.max(m.slowT, t * 2); m.slowK = Math.max(m.slowK, 0.4); return; } if (m.frzCd > 0) return; m.frzT = Math.max(m.frzT, m.big ? t / 2 : t); m.frzCd = 3; }
function slowM(m, k, t) { m.slowT = Math.max(m.slowT, t); m.slowK = Math.max(m.slowK, k); }
function burnM(m, dps, t) { m.burnT = Math.max(m.burnT, t); m.burnD = Math.max(m.burnD, dps); }

const ENEMY_PROJ = [];
function enemyShot(x, y, z, ang, spd, dmg) {
  const mesh = new THREE.Mesh(SHARED.plane, tempMat(new THREE.MeshBasicMaterial({ map: TEX.talisman, side: THREE.DoubleSide, transparent: true }))); mesh.scale.set(0.35, 0.85, 1);
  const gl = glowSprite(0xff3a20, 1.6, 0.9); mesh.add(gl); mesh.position.set(x, y, z); scene.add(mesh);
  ENEMY_PROJ.push({ mesh, x, z, y, dx: Math.sin(ang), dz: Math.cos(ang), spd, dmg, life: 3 });
}
function updateEnemyProj(dt) {
  for (let i = ENEMY_PROJ.length - 1; i >= 0; i--) { const p = ENEMY_PROJ[i]; p.life -= dt; p.x += p.dx * p.spd * dt; p.z += p.dz * p.spd * dt; p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.y += dt * 8;
    if (Math.random() < 0.5) WGLOW.emit(p.x, p.y, p.z, 0, 0.5, 0, 0.3, 0.4, 0.1, 1, 0.3, 0.15);
    let hit = false; if (Math.hypot(p.x - P.x, p.z - P.z) < 0.7 && !P.onTree) { hurtPlayer(p.dmg, p.x, p.z); hit = true; }
    if (hit || p.life <= 0) { scene.remove(p.mesh); ENEMY_PROJ.splice(i, 1); burstP(WGLOW, p.x, p.y, p.z, 8, 0xff4020, { spd: 3, life: 0.3, size: 0.3 }); } }
}
function clearEnemyProj() { for (const p of ENEMY_PROJ) scene.remove(p.mesh); ENEMY_PROJ.length = 0; }

function updateMonster(m, dt, tgt) {
  if (m.spawnT > 0) { m.spawnT -= dt; return; }
  if (m.dying > 0) { m.dying -= dt; if (m.dying <= 0) { m.alive = false; } return; }
  m.flash = Math.max(0, m.flash - dt); m.atkCd -= dt; m.frzCd -= dt;
  if (m.burnT > 0) { m.burnT -= dt; m.burnTick = (m.burnTick || 0) - dt; if (m.burnTick <= 0) { m.burnTick = 0.5; hurtMonster(m, m.burnD * 0.5, { col: '#ff8a40', src: 'burn', burnKill: true }); if (Math.random() < 0.7) WGLOW.emit(m.x, m.y + 1, m.z, rnd(-.5, .5), 2, rnd(-.5, .5), 0.5, 0.6, 0.1, 1, 0.45, 0.1); } if (!m.alive || m.dying) return; }
  if (m.frzT > 0) { m.frzT -= dt; m.vx *= 0.8; m.vz *= 0.8; return; }
  let sp = m.spd * (m.slowT > 0 ? 1 - m.slowK : 1); if (m.slowT > 0) m.slowT -= dt; else m.slowK = 0;
  if (inWater(m.x, m.z) && m.type !== 'guihuo') sp *= 0.6;
  if (m.enraged) sp *= 1.3;
  const tx = tgt.x, tz = tgt.z, dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz) || 1, ang = Math.atan2(dx, dz);
  let mvx = 0, mvz = 0;
  m.stT -= dt; m.cd -= dt;
  const meleeBlocked = P.onTree && !tgt.porch;
  if (m.big) { updateBig(m, dt, d, ang, sp); return; }
  switch (m.type) {
    case 'shanxiao':
      if (m.st === 'walk') { mvx = dx / d; mvz = dz / d; if (d < 9 && m.cd <= 0 && !tgt.porch) { m.st = 'wind'; m.stT = 0.65; m.chAng = ang; telegraph(WFX, 'r', m.x, m.y, m.z, { w: 1.6, len: 10, rot: ang, dur: 0.65 }); } }
      else if (m.st === 'wind') { m.face = m.chAng; if (m.stT <= 0) { m.st = 'charge'; m.stT = 0.55; } }
      else if (m.st === 'charge') { mvx = Math.sin(m.chAng) * 5.6; mvz = Math.cos(m.chAng) * 5.6; if (Math.random() < 0.6) burstP(WINK, m.x, m.y + 0.2, m.z, 1, 0x3a2a1a, { spd: 1, life: 0.5, size: 1.2, s1: 2 }); if (m.stT <= 0) { m.st = 'rest'; m.stT = 0.8; m.cd = rnd(3, 4.5); } }
      else if (m.st === 'rest') { if (m.stT <= 0) m.st = 'walk'; }
      break;
    case 'daoke':
      if (m.st === 'walk') { mvx = dx / d; mvz = dz / d; if (d < 7 && m.cd <= 0 && !tgt.porch) { m.st = 'wind'; m.stT = 0.5; m.chAng = ang; telegraph(WFX, 's', m.x, m.y, m.z, { r: 7.5, arc: 0.7, rot: ang, dur: 0.5 }); } }
      else if (m.st === 'wind') { m.face = m.chAng; if (m.stT <= 0) { m.st = 'dash'; m.stT = 0.3; } }
      else if (m.st === 'dash') { mvx = Math.sin(m.chAng) * 7.5; mvz = Math.cos(m.chAng) * 7.5; WGLOW.emit(m.x, m.y + 1, m.z, 0, 0, 0, 0.3, 0.8, 0.2, 0.9, 0.9, 1); if (m.stT <= 0) { m.st = 'rest'; m.stT = 0.6; m.cd = rnd(3, 4); } }
      else if (m.st === 'rest') { if (m.stT <= 0) m.st = 'walk'; }
      break;
    case 'shushi':
      if (m.st === 'walk') { const want = d > 10 ? 1 : d < 7 ? -1 : 0; mvx = dx / d * want; mvz = dz / d * want; if (want === 0) { mvx = -dz / d * 0.4; mvz = dx / d * 0.4; }
        if (d < 13 && m.cd <= 0 && !tgt.porch) { m.st = 'cast'; m.stT = 0.6; m.chAng = ang; telegraph(WFX, 'r', m.x, m.y, m.z, { w: 0.9, len: 14, rot: ang, dur: 0.6 }); } }
      else if (m.st === 'cast') { m.face = m.chAng; if (m.stT <= 0) { enemyShot(m.x, m.y + 1.3, m.z, m.chAng, 11, m.dmg); m.st = 'walk'; m.cd = rnd(2.6, 3.4); } }
      break;
    case 'guihuo': m.wob += dt * 3; mvx = dx / d + Math.sin(m.wob) * 0.8; mvz = dz / d + Math.cos(m.wob * 1.3) * 0.8; break;
    default: mvx = dx / d; mvz = dz / d;
  }
  if (meleeBlocked && d < 1.6) { mvx = 0; mvz = 0; }
  if (tgt.porch && d < 2) { mvx *= 0.1; mvz *= 0.1; }
  // 分离
  let sx = 0, sz = 0; forNear(m.x, m.z, 1.2, (o, dd) => { if (o !== m && dd < m.r + o.r && dd > 0.001) { sx += (m.x - o.x) / dd; sz += (m.z - o.z) / dd; } });
  const mv = Math.hypot(mvx, mvz); if (mv > 0.01) m.face = angLerp(m.face, Math.atan2(mvx, mvz), clamp(dt * 8, 0, 1));
  m.vx *= Math.max(0, 1 - dt * 6); m.vz *= Math.max(0, 1 - dt * 6);
  m.x += (mvx * sp + sx * 1.6 + m.vx) * dt; m.z += (mvz * sp + sz * 1.6 + m.vz) * dt;
  pushOutFast(m, m.r * 0.8);
  m.y = m.type === 'guihuo' ? entH(m.x, m.z) + 0.4 + Math.sin(m.wob * 2) * 0.2 : entH(m.x, m.z);
  // 接触伤害
  if (!tgt.porch && !meleeBlocked && Math.hypot(P.x - m.x, P.z - m.z) < m.r + 0.45 && m.atkCd <= 0) { m.atkCd = 0.8; hurtPlayer(m.dmg * (m.st === 'charge' || m.st === 'dash' ? 1.6 : 1), m.x, m.z); }
}
function updateBig(m, dt, d, ang, sp) {
  const mdl = m.model, u = mdl.userData;
  if (m.boss && !m.phase2 && m.hp < m.maxHp * 0.5) { m.phase2 = true; toast('无头将军怒焰升腾！（二阶段）', 'bad'); SFX.dragon(); shake(0.8); flash(0.4, '#ff3010'); m.spd *= 1.2; }
  let mv = 0;
  if (m.st === 'walk') {
    if (d > 2.2) mv = 1; m.face = angLerp(m.face, ang, clamp(dt * 3, 0, 1));
    if (m.cd <= 0) {
      if (!m.boss) { m.st = 'slam'; m.stT = 1.1; telegraph(WFX, 'c', m.x, m.y, m.z, { r: 4.6, dur: 1.1 }); }
      else { const opts = ['sweep', 'charge', 'stomp']; if (m.phase2) opts.push('summon', 'storm'); const a = pick(opts); m.st = a;
        if (a === 'sweep') { m.stT = 1.1; m.chAng = ang; telegraph(WFX, 's', m.x, m.y, m.z, { r: 7.5, arc: 2.3, rot: ang, dur: 1.1 }); }
        if (a === 'charge') { m.stT = 0.9; m.chAng = ang; telegraph(WFX, 'r', m.x, m.y, m.z, { w: 3.2, len: 17, rot: ang, dur: 0.9 }); }
        if (a === 'stomp') { m.stT = 1.0; telegraph(WFX, 'c', m.x, m.y, m.z, { r: 5.5, dur: 1.0 }); }
        if (a === 'summon') { m.stT = 1.0; ringWave(WFX, m.x, m.y, m.z, 6, 0xff3010, 1.0); }
        if (a === 'storm') { m.stT = 1.25; m.storm = []; for (let i = 0; i < 6; i++) { const sx = P.x + rnd(-6, 6), sz = P.z + rnd(-6, 6); m.storm.push([sx, sz]); telegraph(WFX, 'c', sx, entH(sx, sz), sz, { r: 2.4, dur: 1.25 }); } }
      } }
  } else {
    m.stT -= 0; // 计时已在外部扣减
    if (m.st === 'charge' && m.stT <= 0 && !m.charging) { m.charging = 0.5; }
    if (m.charging > 0) { m.charging -= dt; const s = 34; m.x += Math.sin(m.chAng) * s * dt; m.z += Math.cos(m.chAng) * s * dt; m.face = m.chAng; pushOutFast(m, m.r);
      burstP(WINK, m.x, m.y + 0.5, m.z, 2, 0x221a14, { spd: 2, life: 0.6, size: 2, s1: 3 });
      if (Math.hypot(P.x - m.x, P.z - m.z) < m.r + 0.8 && m.atkCd <= 0) { m.atkCd = 0.8; hurtPlayer(m.dmg * 1.3, m.x, m.z); }
      if (m.charging <= 0) { m.charging = 0; m.st = 'walk'; m.cd = rnd(1.8, 2.6); } }
    else if (m.stT <= 0) {
      const hitIn = r => Math.hypot(P.x - m.x, P.z - m.z) < r + 0.3;
      if (m.st === 'slam' || m.st === 'stomp') { const r = m.st === 'slam' ? 4.6 : 5.5; ringWave(WFX, m.x, m.y, m.z, r, 0xffa070, 0.5); burstP(WINK, m.x, m.y + 0.3, m.z, 40, 0x2a2018, { spd: 7, up: 2, life: 0.8, size: 1.6, s1: 3, flat: true }); shake(0.7); SFX.boom(1.2); if (hitIn(r)) hurtPlayer(m.dmg, m.x, m.z); }
      if (m.st === 'sweep') { const da = Math.atan2(P.x - m.x, P.z - m.z); let df = Math.abs(((da - m.chAng + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (hitIn(7.5) && df < 1.15) hurtPlayer(m.dmg * 1.2, m.x, m.z); shake(0.6); SFX.swing(); SFX.boom(0.7);
        for (let i = 0; i < 30; i++) { const a = m.chAng + (i / 29 - 0.5) * 2.3; WGLOW.emit(m.x + Math.sin(a) * 5, m.y + 1.5, m.z + Math.cos(a) * 5, Math.sin(a) * 6, 0, Math.cos(a) * 6, 0.35, 1.2, 0.3, 1, 0.3, 0.15); } }
      if (m.st === 'summon') { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; spawnMonster(i % 2 ? 'daoke' : 'guizu', m.x + Math.cos(a) * 4, m.z + Math.sin(a) * 4, { force: true, prog: 0.5 }); } }
      if (m.st === 'storm') { for (const [sx, sz] of m.storm) { bolt(WFX, camera, new THREE.Vector3(sx, 30, sz), new THREE.Vector3(sx, entH(sx, sz), sz), 0xff4020, 0.25, 0.3, 10, 2.5); burstP(WGLOW, sx, entH(sx, sz) + 0.3, sz, 18, 0xff5020, { spd: 5, life: 0.5, size: 0.5 }); if (Math.hypot(P.x - sx, P.z - sz) < 2.6) hurtPlayer(m.dmg * 0.8, sx, sz); } SFX.thunder(0.8); shake(0.5); }
      if (m.st !== 'charge') { m.st = 'walk'; m.cd = m.boss ? rnd(1.6, 2.6) * (m.phase2 ? 0.75 : 1) : rnd(2.8, 3.6); }
    }
  }
  const s = sp * mv; m.x += Math.sin(m.face) * s * dt; m.z += Math.cos(m.face) * s * dt; pushOutFast(m, m.r);
  m.y = entH(m.x, m.z);
  if (m.st === 'walk' && Math.hypot(P.x - m.x, P.z - m.z) < m.r + 0.6 && m.atkCd <= 0) { m.atkCd = 1.0; hurtPlayer(m.dmg * 0.6, m.x, m.z); }
  // 动画
  mdl.position.set(m.x, m.y, m.z); mdl.rotation.y = m.face; const t = UTIME.value;
  if (m.boss) { const wk = Math.sin(t * 5) * 0.35 * mv; u.legs[0].rotation.x = wk; u.legs[1].rotation.x = -wk;
    u.arms[1].rotation.x = m.st === 'sweep' ? lerp(-2.4, 0.3, 1 - m.stT / 1.1) : m.st === 'charge' ? -1.4 : -0.3 + Math.sin(t * 2) * 0.1; u.arms[1].rotation.z = m.st === 'sweep' ? -1.0 : 0;
    u.arms[0].rotation.x = m.st === 'summon' || m.st === 'storm' ? -2.6 : -0.2; u.flameGl.scale.setScalar((m.phase2 ? 4.5 : 2.8) * (1 + Math.sin(t * 13) * 0.12));
    if (Math.random() < 0.7) WGLOW.emit(m.x + rnd(-.2, .2), m.y + 4.3, m.z + rnd(-.2, .2), rnd(-.4, .4), rnd(2, 4), rnd(-.4, .4), 0.6, m.phase2 ? 1.2 : 0.8, 0.2, 1, 0.25, 0.08);
    if (Math.random() < 0.5) WINK.emit(m.x, m.y + 4.6, m.z, rnd(-.3, .3), rnd(1.5, 3), rnd(-.3, .3), 0.9, 0.8, 1.8, 0.05, 0.02, 0.02, 0, 0.5, 0.6); }
  else { const lift = m.st === 'slam' ? (1 - m.stT / 1.1) : 0; u.arms[1].rotation.x = -lift * 2.6 + Math.sin(t * 3) * 0.05; u.arms[0].rotation.x = -lift * 2.2; mdl.position.y += Math.abs(Math.sin(t * 3)) * 0.05 * mv; }
  const fl = m.flash > 0 ? 1 : 0; mdl.traverse(o => { if (o.isMesh && o.material && o.material.isMeshToonMaterial && o.material.emissive) { if (!o.material.userData.own) { o.material = o.material.clone(); o.material.userData.own = true; } o.material.emissive.setRGB(fl * 0.22, fl * 0.12, fl * 0.08); } });
  if (m.dying > 0) mdl.scale.setScalar(Math.max(0.01, m.dying / 0.35));
}

/* 实例化渲染 */
const _mm = new THREE.Matrix4(), _em = new THREE.Matrix4(), _cc = new THREE.Color();
function renderMonsters() {
  for (const k of MON_TYPES) MONR[k].n = 0; let ne = 0;
  const t = UTIME.value;
  for (const m of monsters) {
    if (m.big) { if (m.dying > 0) m.model.scale.setScalar(Math.max(0.01, m.dying / 0.35)); continue; }
    const R = MONR[m.type]; if (R.n >= MON_CAP) continue; const i = R.n++;
    let sc = 1, sy = 1, yo = 0, tilt = 0;
    if (m.spawnT > 0) { const k = 1 - m.spawnT / 0.6; sc = easeBack(k); yo = -(1 - k) * 1.2; }
    if (m.dying > 0) { const k = m.dying / 0.35; sc = k; sy = k * 0.6 + 0.2; }
    if (m.flash > 0) { sc *= 1 + m.flash * 1.2; sy *= 1 - m.flash * 0.8; }
    if (m.st === 'wind') tilt = -0.35; else if (m.st === 'charge' || m.st === 'dash') tilt = 0.45; else tilt = Math.sin(t * 8 + m.wob) * 0.06 + 0.08;
    const bob = m.frzT > 0 ? 0 : Math.abs(Math.sin(t * 7 + m.wob)) * 0.08;
    _e.set(tilt, m.face, 0); _q.setFromEuler(_e); _mm.compose(_v1.set(m.x, m.y + yo + bob, m.z), _q, _s.set(sc, sc * sy, sc));
    R.body.setMatrixAt(i, _mm); if (R.ol) R.ol.setMatrixAt(i, _mm);
    if (m.flash > 0) _cc.setRGB(3, 3, 3); else if (m.frzT > 0) _cc.setRGB(0.6, 1.1, 1.9); else if (m.burnT > 0) _cc.setRGB(1.5, 0.85, 0.55); else if (m.slowT > 0) _cc.setRGB(0.8, 0.95, 1.3); else if (m.siege) _cc.setRGB(1.2, 0.85, 0.85); else _cc.setRGB(1, 1, 1);
    R.body.setColorAt(i, _cc);
    const ev = MONVIS[m.type].eyes; for (const e of ev) { if (ne >= eyeIM.count + 1000) break; _em.makeTranslation(e[0], e[1], e[2]); _em.premultiply(_mm); eyeIM.setMatrixAt(ne++, _em); }
  }
  for (const k of MON_TYPES) { const R = MONR[k]; R.body.count = R.n; R.body.instanceMatrix.needsUpdate = true; if (R.body.instanceColor) R.body.instanceColor.needsUpdate = true; if (R.ol) { R.ol.count = R.n; R.ol.instanceMatrix.needsUpdate = true; } }
  eyeIM.count = Math.min(ne, MON_CAP * 2 + 20); eyeIM.instanceMatrix.needsUpdate = true;
}
function clearMonsters() { for (const m of monsters.slice()) removeMonster(m); monsters.length = 0; RUN && (RUN.bigAlive = null); renderMonsters(); }

/* ---------------- 修为结晶 ---------------- */
const XP_CAP = 500, xps = [];
const xpIM = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0x8ff6ff }), XP_CAP); xpIM.frustumCulled = false; xpIM.count = 0; scene.add(xpIM);
function dropXp(x, z, v) { if (xps.length >= XP_CAP) { const o = xps.shift(); P.xp += o.v; } const n = v >= 10 ? 5 : 1; for (let i = 0; i < n; i++) xps.push({ x: x + rnd(-.6, .6) * (n > 1), z: z + rnd(-.6, .6) * (n > 1), y: entH(x, z) + 0.4, v: v / n, t: rnd(0, 6), pull: false }); }
function updateXp(dt) {
  const mag = CFG.player.magnet * (1 + 0.4 * P.pas.mag); let c = 0; const t = UTIME.value;
  for (let i = xps.length - 1; i >= 0; i--) { const o = xps[i]; const d = Math.hypot(P.x - o.x, P.z - o.z);
    if (d < mag || o.pull) { o.pull = true; const s = 16 * dt; o.x += (P.x - o.x) / (d || 1) * Math.min(d, s); o.z += (P.z - o.z) / (d || 1) * Math.min(d, s); }
    if (d < 0.6) { P.xp += o.v; xps.splice(i, 1); SFX.xp(); continue; } }
  for (const o of xps) { if (c >= XP_CAP) break; _e.set(0, t * 3 + o.t, 0); _q.setFromEuler(_e); _mm.compose(_v1.set(o.x, o.y + Math.sin(t * 4 + o.t) * 0.1, o.z), _q, _s.set(1, 1.4, 1)); xpIM.setMatrixAt(c++, _mm); }
  xpIM.count = c; xpIM.instanceMatrix.needsUpdate = true;
}
function clearXp() { xps.length = 0; xpIM.count = 0; }

/* ---------------- 战斗数值 ---------------- */
function affixMap(w) { const a = {}; for (const x of activeAffixes(w)) a[x.key] = Math.min(4, (a[x.key] || 0) + x.s); return a; }
function getAtk() { return CFG.player.baseAtk * weaponMul(equipped()) * (1 + 0.12 * P.pas.atk); }
function rootMul(el) { return equipped().element === el ? 1.1 : 1; }
const METAL_MUL = [1, 1.15, 1.15, 1.25, 1.3, 1.5];
function swordStats() {
  const w = equipped(), aff = affixMap(w), mt = P.roots.metal;
  let count = mt >= 5 ? 7 : mt >= 2 ? 3 : 1, cd = mt >= 5 ? 0.8 : CFG.player.baseCd, pierce = mt >= 5 ? 3 : mt >= 3 ? 2 : 0;
  if (aff.multi) count += aff.multi; count = Math.min(12, count);
  cd *= 1 - 0.08 * P.pas.cd;
  return { atk: getAtk(), dmg: getAtk() * METAL_MUL[mt] * rootMul('metal'), count, cd, pierce, crit: 0.05 + (aff.crit ? 0.06 + 0.04 * aff.crit : 0), aff };
}
function cdMul() { return 1 - 0.08 * P.pas.cd; }

/* ---------------- 飞剑（实例化） ---------------- */
const SW_CAP = 140; let swGeo = null; const swIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), SW_CAP);
swIM.frustumCulled = false; scene.add(swIM); for (let i = 0; i < SW_CAP; i++) swIM.setColorAt(i, _col.set(0xffffff)); swIM.count = 0;
const SWORDS = [];
let formFX = null;
function refreshWeaponVisual() {
  const w = equipped(); const g = liteSwordGeo(w); if (swGeo) swGeo.dispose(); swGeo = g; swIM.geometry = g;
  if (formFX) { playerG.remove(formFX); formFX = null; }
  const st = stageOf(w.level); if (st >= 2) { formFX = new THREE.Group(); const pc = patColor(w);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), ADD(pc.getHex())); core.add(glowSprite(pc.getHex(), 1.0, 0.9)); core.position.set(0.45, 2.0, -0.2); formFX.add(core); formFX.userData.core = core;
    if (st >= 3) { const wheel = new THREE.Group(); wheel.position.set(0, 1.6, -0.55); const disk = new THREE.Mesh(SHARED.plane, new THREE.MeshBasicMaterial({ map: TEX.array, color: pc, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); disk.scale.set(1.7, 1.7, 1); wheel.add(disk);
      const mb = new THREE.MeshBasicMaterial({ color: pc.clone().lerp(new THREE.Color(0xffffff), 0.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); const mg = bladeGeo(w.visual, 0, 1, false, 0.8);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const b = new THREE.Mesh(mg, mb); b.scale.setScalar(0.45); b.position.set(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0); b.rotation.z = a - Math.PI / 2; wheel.add(b); }
      formFX.add(wheel); formFX.userData.wheel = wheel;
      const ring = groundDecal(TEX.array, pc.getHex(), 3.4, 0.45); ring.position.y = 0.06; formFX.add(ring); formFX.userData.ring = ring; }
    playerG.add(formFX); }
  RUN.statsDirty = true;
}
function launchSword(o) { const s = Object.assign({ x: P.x, y: P.y + 1.1, z: P.z, spd: 24, life: 0.9, pierce: 0, hits: new Set(), kind: 'sword', home: null, col: 0xffffff, scale: 1 }, o); SWORDS.push(s); return s; }
function fireVolley(st, kind = 'sword', col = 0xffffff) {
  const targets = nearestN(P.x, P.z, 15, st.count); if (!targets.length) return false;
  const base = Math.atan2(targets[0].x - P.x, targets[0].z - P.z);
  for (let i = 0; i < st.count; i++) {
    const fan = P.roots.metal >= 5 || kind !== 'sword'; const t = targets[i % targets.length];
    const a = fan ? base + (i - (st.count - 1) / 2) * 0.16 : Math.atan2(t.x - P.x, t.z - P.z) + rnd(-0.05, 0.05);
    const oa = UTIME.value * 2 + i / st.count * 6.28;
    launchSword({ x: P.x + Math.cos(oa) * 0.9, z: P.z + Math.sin(oa) * 0.9, dx: Math.sin(a), dz: Math.cos(a), dmg: st.dmg, pierce: st.pierce, home: fan ? null : t, kind, col, crit: st.crit, delay: i * 0.025 });
  }
  SFX.swing(); return true;
}
function updateSwords(dt) {
  const st = RUN.st;
  for (let i = SWORDS.length - 1; i >= 0; i--) { const s = SWORDS[i];
    if (s.delay > 0) { s.delay -= dt; continue; }
    if (s.home && s.home.alive && !s.home.dying) { const a = Math.atan2(s.home.x - s.x, s.home.z - s.z), ca = Math.atan2(s.dx, s.dz), na = angLerp(ca, a, clamp(dt * 9, 0, 1)); s.dx = Math.sin(na); s.dz = Math.cos(na); }
    s.x += s.dx * s.spd * dt; s.z += s.dz * s.spd * dt; s.life -= dt;
    const gy = entH(s.x, s.z) + 1.0; s.y = lerp(s.y, gy, clamp(dt * 6, 0, 1));
    if (Math.random() < (LOWFX() ? 0.3 : 0.8)) { _col.set(s.col === 0xffffff ? patColor(equipped()).getHex() : s.col); WGLOW.emit(s.x, s.y, s.z, 0, 0, 0, 0.22, 0.55 * s.scale, 0.05, _col.r, _col.g, _col.b); }
    let done = false;
    forNear(s.x, s.z, 0.9, m => { if (s.hits.has(m)) return; s.hits.add(m); swordHit(s, m); if (s.hits.size > s.pierce) { done = true; return false; } });
    if (done || s.life <= 0) { if (s.kind === 'fire2') queueBoom(s.x, s.z, 1.6, s.dmg * 0.7, 0xff6a20, 'fire'); SWORDS.splice(i, 1); }
  }
}
function swordHit(s, m) {
  const st = RUN.st; const crit = Math.random() < (s.crit || 0.05); let dmg = s.dmg * (crit ? 2 : 1);
  const aff = st.aff;
  hurtMonster(m, dmg, { crit, kb: m.big ? 0 : 2.5, ang: Math.atan2(s.dx, s.dz), vamp: !!aff.vamp, src: 'sw', shatter: s.kind === 'ice' });
  SFX.hit(); burstP(WGLOW, m.x, m.y + 1, m.z, 4, s.col === 0xffffff ? 0xfff0c0 : s.col, { spd: 4, life: 0.25, size: 0.3 });
  if (s.kind === 'ice') { freezeM(m, 0.8); if (m.frzT > 0 && Math.random() < 0.5) { burstP(WGLOW, m.x, m.y + 1, m.z, 10, 0xbff6ff, { spd: 5, life: 0.4, size: 0.35 }); SFX.ice(); } }
  if (s.kind === 'fire' || s.kind === 'fire2') burnM(m, st.atk * 0.4, 2);
  if (crit && aff.crit && RUN.critCd <= 0) { RUN.critCd = 0.5; queueBoom(m.x, m.z, 2, st.atk * 0.8, 0xffb040, 'crit'); }
  if (crit && P.roots.metal >= 4 && RUN.metal4Cd <= 0) { RUN.metal4Cd = 0.6; const a = rnd(0, 6.28); launchSword({ x: m.x + Math.cos(a) * 3, z: m.z + Math.sin(a) * 3, dx: -Math.cos(a), dz: -Math.sin(a), dmg: s.dmg, pierce: 1, home: m, col: 0xffe08a }); }
  if (aff.chain && RUN.chainCd <= 0 && Math.random() < 0.35 + 0.1 * aff.chain) { RUN.chainCd = 0.2; chainLightning(m, Math.min(4, aff.chain), st.atk * 0.5); }
}
function chainLightning(from, jumps, dmg) {
  const hit = new Set([from]); let cur = from;
  for (let j = 0; j < jumps; j++) { let nx = null, bd = 6; forNear(cur.x, cur.z, 6, (o, d) => { if (!hit.has(o) && d < bd) { bd = d; nx = o; } }); if (!nx) break;
    bolt(WFX, camera, new THREE.Vector3(cur.x, cur.y + 1, cur.z), new THREE.Vector3(nx.x, nx.y + 1, nx.z), 0xb48cff, 0.07, 0.2, 7, 0.5);
    hurtMonster(nx, dmg, { col: '#c9a8ff', src: 'chain' }); hit.add(nx); cur = nx; }
  SFX.zap();
}
function vampHeal(d) { const aff = RUN.st.aff; if (!aff.vamp) return; const cap = 2 + aff.vamp; const h = Math.min(d * (1 + aff.vamp) / 100, Math.max(0, cap - RUN.vampAcc)); if (h > 0) { RUN.vampAcc += h; P.hp = Math.min(P.maxHp, P.hp + h); } }
/* 爆炸队列（限频，防递归） */
const BOOMS = [];
function queueBoom(x, z, r, dmg, col, src) { if (RUN.boomBudget <= 0) return; RUN.boomBudget--; BOOMS.push({ x, z, r, dmg, col, src }); }
function flushBooms() {
  const list = BOOMS.splice(0, BOOMS.length);
  for (const b of list) { const y = entH(b.x, b.z); ringWave(WFX, b.x, y, b.z, b.r, b.col, 0.35); burstP(WGLOW, b.x, y + 0.6, b.z, 16, b.col, { spd: 6, up: 3, life: 0.45, size: 0.45 });
    forNear(b.x, b.z, b.r, m => { hurtMonster(m, b.dmg, { col: b.col === 0xffb040 ? '#ffc060' : '#ff8a40', src: b.src, merge: true }); }); }
  if (list.length) SFX.fire();
}

/* ---------------- 五行灵根 / 融合 ---------------- */
const ATK = { sword: 0, water: 0, fire: 0, ice5: 0, phoenix: 0, fus: 0, fus2: 0, beam: 0, wave: 0, orbitA: 0 };
const WAVES = [], FIREBALLS = [], ZONES = [];
function fusedRoots() { if (P.triple) return ['metal', 'water', 'fire']; return P.fusion ? P.fusion.split('+') : []; }
function updateAttacks(dt) {
  const st = RUN.st, fr = fusedRoots(), cm = cdMul(); const tgt = nearest(P.x, P.z, 16);
  for (const k in ATK) ATK[k] -= dt;
  RUN.critCd -= dt; RUN.metal4Cd -= dt; RUN.chainCd -= dt; RUN.vampT -= dt; if (RUN.vampT <= 0) { RUN.vampT = 1; RUN.vampAcc = 0; }
  RUN.boomBudget = Math.min(12, RUN.boomBudget + dt * 60);
  if (P.barrier > 0) return;
  // 飞剑（金系路径）
  if (!fr.includes('metal') && ATK.sword <= 0 && tgt) { if (fireVolley(st)) ATK.sword = st.cd; }
  // 水
  const wl = P.roots.water;
  if (wl > 0 && !fr.includes('water')) {
    if (ATK.water <= 0 && tgt) { ATK.water = 2 * cm; const n = wl >= 2 ? 2 : 1; const ts = nearestN(P.x, P.z, 16, 2); if (ts.length) for (let i = 0; i < n; i++) { const t = ts[i] || ts[0]; const a = Math.atan2(t.x - P.x, t.z - P.z) + (i && ts.length < 2 ? Math.PI : 0); spawnWave(a, st.atk * 0.9 * rootMul('water'), wl); } }
    if (wl >= 5 && ATK.ice5 <= 0) { ATK.ice5 = 3 * cm; iceRing(5, st.atk * 1.2 * rootMul('water')); }
  }
  // 火
  const fl = P.roots.fire;
  if (fl > 0 && !fr.includes('fire')) {
    if (ATK.fire <= 0 && tgt) { ATK.fire = 2 * cm; const n = fl >= 2 ? 3 : 1; const ts = nearestN(P.x, P.z, 16, 3); if (ts.length) for (let i = 0; i < n; i++) spawnFireball(ts[i % ts.length], st.atk * 1.2 * rootMul('fire'), fl); }
    if (fl >= 5 && ATK.phoenix <= 0 && tgt) { ATK.phoenix = 4 * cm; phoenix(Math.atan2(tgt.x - P.x, tgt.z - P.z), st.atk * 2.5 * rootMul('fire')); }
  }
  // 融合神通
  const key = P.triple ? 'fire+metal+water' : P.fusion;
  if (key === 'metal+water') {
    if (ATK.fus <= 0 && tgt) { ATK.fus = 0.9 * cm; fireVolley(Object.assign({}, st, { count: 9, pierce: 4, dmg: st.dmg * 1.3 }), 'ice', 0x9ff0ff); }
    if (ATK.fus2 <= 0) { ATK.fus2 = 3 * cm; iceRing(6, st.atk * 1.6, true); }
  } else if (key === 'fire+metal') {
    if (ATK.fus <= 0 && tgt) { ATK.fus = 0.9 * cm; fireVolley(Object.assign({}, st, { count: 9, pierce: 5, dmg: st.dmg * 1.3 }), 'fire2', 0xffa040); }
    if (ATK.fus2 <= 0 && tgt) { ATK.fus2 = 2.5 * cm; swordRain(tgt.x, tgt.z, 10, st.atk * 1.6); }
  } else if (key === 'fire+water') {
    if (ATK.fus <= 0 && tgt) { ATK.fus = 2.2 * cm; yinYang(tgt.x, tgt.z, st.atk); }
    yyOrbit(dt, st.atk);
  } else if (key === 'fire+metal+water') {
    if (ATK.fus <= 0 && tgt) { ATK.fus = 0.8 * cm; fireVolley(Object.assign({}, st, { count: 7, pierce: 3, dmg: st.dmg * 1.4 }), 'sword', 0xffe08a); }
    if (ATK.fus2 <= 0) { ATK.fus2 = 4 * cm; taijiArray(st.atk); }
  }
  // 词条：贯穿光束 / 巨浪
  const aff = st.aff;
  if (aff.beam && ATK.beam <= 0 && tgt) { ATK.beam = 6 - aff.beam * 0.6; beamAttack(Math.atan2(tgt.x - P.x, tgt.z - P.z), st.atk * (1.5 + 0.5 * aff.beam)); }
  if (aff.wave && ATK.wave <= 0 && tgt) { ATK.wave = 8 - aff.wave; bigWave(st.atk); }
}
function spawnWave(a, dmg, lv) {
  const geo = new THREE.RingGeometry(1.2, 1.9, 24, 1, -0.8, 1.6); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, tempMat(ADD(0x6fdcff, { side: THREE.DoubleSide, opacity: 0.85 }))); m.position.set(P.x, P.y + 0.6, P.z); m.rotation.y = a - Math.PI / 2;
  WFX.scene.add(m); WAVES.push({ m, x: P.x, z: P.z, a, t: 0, dmg, lv, hits: new Set() }); SFX.ice();
}
function updateWaves(dt) {
  for (let i = WAVES.length - 1; i >= 0; i--) { const w = WAVES[i]; w.t += dt; const d = w.t * 13; const cx = w.x + Math.sin(w.a) * d, cz = w.z + Math.cos(w.a) * d;
    w.m.position.set(w.x, entH(cx, cz) + 0.5, w.z); w.m.scale.setScalar(1 + d * 0.55); w.m.material.opacity = 0.85 * (1 - w.t / 0.85);
    forNear(cx, cz, 1.4 + d * 0.35, m => { if (w.hits.has(m)) return; const ma = Math.atan2(m.x - w.x, m.z - w.z); if (Math.abs(((ma - w.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) > 0.9) return; w.hits.add(m);
      hurtMonster(m, w.dmg, { col: '#8fe8ff', kb: 3, ang: w.a, src: 'wave' }); if (w.lv >= 3) slowM(m, 0.3, 1.5); if (w.lv >= 4) freezeM(m, 0.6); });
    if (Math.random() < 0.8) WGLOW.emit(cx, entH(cx, cz) + 0.5, cz, rnd(-1, 1), 1.5, rnd(-1, 1), 0.4, 0.5, 0.1, 0.5, 0.85, 1);
    if (w.t > 0.85) { WFX.scene.remove(w.m); w.m.geometry.dispose(); WAVES.splice(i, 1); } }
}
function iceRing(r, dmg, prison) {
  const y = P.y; ringWave(WFX, P.x, y, P.z, r, 0x9ff0ff, 0.5, { r0: 0.5 }); SFX.ice(); SFX.crack();
  const n = Math.round((prison ? 16 : 12) * PF());
  for (let i = 0; i < n; i++) { const a = i / n * 6.28, x = P.x + Math.cos(a) * r * 0.85, z = P.z + Math.sin(a) * r * 0.85;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.6, 5), tempMat(new THREE.MeshToonMaterial({ color: 0xbff6ff, gradientMap: TOON_GRAD, emissive: 0x2a8aa8, transparent: true }))); sp.position.set(x, entH(x, z), z); sp.rotation.set(rnd(-0.3, 0.3), 0, rnd(-0.3, 0.3));
    WFX.add(sp, 0.9, (o, k) => { const s = k < 0.2 ? easeBack(k / 0.2) : 1; o.scale.set(s, s, s); o.position.y = entH(x, z) + 0.6 * s - (k > 0.7 ? (k - 0.7) * 3 : 0); o.material.opacity = k > 0.75 ? (1 - k) * 4 : 1; }); }
  forNear(P.x, P.z, r, m => { hurtMonster(m, dmg, { col: '#bff6ff', src: 'ice', shatter: prison }); freezeM(m, prison ? 1.0 : 0.8); });
  burstP(WGLOW, P.x, y + 0.5, P.z, 30, 0xbff6ff, { spd: 8, up: 2, life: 0.5, size: 0.4, flat: true });
}
function spawnFireball(t, dmg, lv) {
  const g = new THREE.Group(); g.add(glowSprite(0xff7a30, 1.6, 1)); const core = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), BM(0xfff0b0)); g.add(core);
  g.position.set(P.x, P.y + 1.4, P.z); scene.add(g);
  FIREBALLS.push({ g, x: P.x, y: P.y + 1.4, z: P.z, t, dmg, lv, life: 1.6, spd: 15, a: Math.atan2(t.x - P.x, t.z - P.z) + rnd(-0.5, 0.5) }); SFX.fire();
}
function updateFireballs(dt) {
  for (let i = FIREBALLS.length - 1; i >= 0; i--) { const f = FIREBALLS[i]; f.life -= dt;
    if (f.t && f.t.alive && !f.t.dying) { const a = Math.atan2(f.t.x - f.x, f.t.z - f.z); f.a = angLerp(f.a, a, clamp(dt * 6, 0, 1)); }
    f.x += Math.sin(f.a) * f.spd * dt; f.z += Math.cos(f.a) * f.spd * dt; f.y = lerp(f.y, entH(f.x, f.z) + 1, dt * 4); f.g.position.set(f.x, f.y, f.z);
    WGLOW.emit(f.x, f.y, f.z, rnd(-.5, .5), rnd(0, 1), rnd(-.5, .5), 0.35, 0.7, 0.1, 1, 0.5, 0.15);
    let hit = false; forNear(f.x, f.z, 0.8, () => { hit = true; return false; });
    if (hit || f.life <= 0) { scene.remove(f.g); FIREBALLS.splice(i, 1); const y = entH(f.x, f.z); ringWave(WFX, f.x, y, f.z, 1.6, 0xff7a30, 0.3); burstP(WGLOW, f.x, y + 0.8, f.z, 14, 0xff8a30, { spd: 5, life: 0.4, size: 0.45 });
      forNear(f.x, f.z, 1.5, m => { hurtMonster(m, f.dmg, { col: '#ff9a50', src: 'fb' }); if (f.lv >= 3) burnM(m, getAtk() * 0.3 * rootMul('fire'), 2); }); }
  }
}
function phoenix(a, dmg) {
  const m = new THREE.Mesh(SHARED.plane, tempMat(new THREE.MeshBasicMaterial({ map: TEX.phoenix, color: 0xffa040, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
  m.scale.set(5, 5, 1); m.rotation.x = -Math.PI / 2; m.rotation.z = -a + Math.PI; const sx = P.x, sz = P.z, hits = new Set(); SFX.fire(); SFX.whoosh(); AU.tone(880, 0.6, { type: 'sawtooth', vol: 0.04, slide: 1400, lp: 2000 });
  WFX.add(m, 1.1, (o, k, dt) => { const d = k * 18; const x = sx + Math.sin(a) * d, z = sz + Math.cos(a) * d, y = entH(x, z) + 1.6; o.position.set(x, y, z); o.material.opacity = k > 0.8 ? (1 - k) * 5 : 1; o.scale.set(5 + Math.sin(k * 30) * 0.4, 5, 1);
    burstP(WGLOW, x, y, z, 3, 0xff8a30, { spd: 2, life: 0.6, size: 0.8 });
    forNear(x, z, 2.4, mm => { if (hits.has(mm)) return; hits.add(mm); hurtMonster(mm, dmg, { col: '#ffb060', src: 'phx' }); burnM(mm, getAtk() * 0.3, 2); });
    if (Math.random() < dt * 6) fireZone(x, z, 1.6, getAtk() * 0.6 * rootMul('fire'), 2); });
}
function fireZone(x, z, r, dps, dur) {
  const d = groundDecal(TEX.glow, 0xff5a10, r * 2.6, 0.8); d.position.set(x, entH(x, z) + 0.15, z);
  const zo = { x, z, r, dps, t: dur }; ZONES.push(zo);
  WFX.add(d, dur, (o, k) => { o.material.opacity = 0.8 * (1 - k) * (0.8 + Math.random() * 0.2); if (Math.random() < 0.5) WGLOW.emit(x + rnd(-r, r), entH(x, z) + 0.2, z + rnd(-r, r), 0, rnd(1, 3), 0, 0.5, 0.6, 0.1, 1, 0.45, 0.1); });
}
function updateZones(dt) { for (let i = ZONES.length - 1; i >= 0; i--) { const z = ZONES[i]; z.t -= dt; z.tick = (z.tick || 0) - dt; if (z.tick <= 0) { z.tick = 0.4; forNear(z.x, z.z, z.r, m => hurtMonster(m, z.dps * 0.4, { col: '#ff8a40', src: 'zone', burnKill: true })); } if (z.t <= 0) ZONES.splice(i, 1); } }
function swordRain(x, z, n, dmg) {
  for (let i = 0; i < n; i++) { const tx = x + rnd(-3.5, 3.5), tz = z + rnd(-3.5, 3.5), ty = entH(tx, tz), dl = i * 0.06;
    const m = new THREE.InstancedMesh(swGeo, new THREE.MeshBasicMaterial({ color: 0xffb060 }), 1); m.material.userData.temp = true; m.geometry.userData.shared = true; m.setMatrixAt(0, new THREE.Matrix4().makeRotationX(Math.PI / 2)); m.scale.setScalar(1.6);
    let boomed = false;
    WFX.add(m, 0.55 + dl, (o, k, dt, f) => { const t = f.t - dl; if (t < 0) { o.visible = false; return; } o.visible = true; const kk = clamp(t / 0.35, 0, 1); o.position.set(tx, ty + 14 * (1 - kk), tz);
      WGLOW.emit(tx, o.position.y + 1, tz, 0, 2, 0, 0.25, 0.6, 0.1, 1, 0.55, 0.2);
      if (kk >= 1 && !boomed) { boomed = true; queueBoom(tx, tz, 1.6, dmg, 0xff8030, 'rain'); shake(0.12); } }, { own: false });
  }
}
function yinYang(x, z, atk) {
  const y = entH(x, z); const d = groundDecal(TEX.taiji, 0xe8d8ff, 6, 0.9, true); d.position.set(x, y + 0.2, z); SFX.ice(); SFX.fire();
  WFX.add(d, 0.9, (o, k) => { o.rotation.z = k * 8; o.material.opacity = 0.9 * (1 - k); o.scale.setScalar(6 * (0.5 + easeOut(k) * 0.7)); });
  setTimeout(() => { if (!RUN || RUN.over) return; ringWave(WFX, x, y, z, 3.4, 0xffffff, 0.4); burstP(WGLOW, x, y + 0.8, z, 30, 0xbff6ff, { spd: 7, life: 0.5, size: 0.5 }); burstP(WGLOW, x, y + 0.8, z, 30, 0xff7a30, { spd: 7, life: 0.5, size: 0.5 }); shake(0.25);
    forNear(x, z, 3.4, m => { const both = m.frzT > 0 || m.burnT > 0; hurtMonster(m, atk * (both ? 3 : 1.8), { col: '#ffe0ff', src: 'yy' }); freezeM(m, 0.6); burnM(m, atk * 0.4, 2); }); }, 450);
}
let yyMesh = null;
function yyOrbit(dt, atk) {
  if (!yyMesh) { yyMesh = new THREE.Group(); const a = new THREE.Mesh(SHARED.sphere, ADD(0x9ff0ff)); a.scale.setScalar(0.35); a.add(glowSprite(0x9ff0ff, 2, 0.8)); const b = new THREE.Mesh(SHARED.sphere, ADD(0xff8a40)); b.scale.setScalar(0.35); b.add(glowSprite(0xff8a40, 2, 0.8)); yyMesh.add(a, b); yyMesh.userData = { a, b }; scene.add(yyMesh); }
  const t = UTIME.value * 3; const u = yyMesh.userData; u.a.position.set(P.x + Math.cos(t) * 3, P.y + 1, P.z + Math.sin(t) * 3); u.b.position.set(P.x - Math.cos(t) * 3, P.y + 1, P.z - Math.sin(t) * 3);
  RUN.yyT = (RUN.yyT || 0) - dt; if (RUN.yyT <= 0) { RUN.yyT = 0.4; for (const o of [u.a, u.b]) forNear(o.position.x, o.position.z, 1.2, m => { hurtMonster(m, atk * 0.5, { col: o === u.a ? '#bff6ff' : '#ff9a50', src: 'yyo' }); if (o === u.a) slowM(m, 0.4, 1); else burnM(m, atk * 0.3, 1.5); }); }
}
function taijiArray(atk) {
  const x = P.x, z = P.z, y = P.y, R = 9;
  const d = groundDecal(TEX.taiji, 0xfff0c0, R * 2, 0.0); d.position.set(x, y + 0.25, z); const arr = groundDecal(TEX.array, 0xffd27a, R * 2.4, 0.0); arr.position.set(x, y + 0.22, z);
  WFX.add(d, 1.6, (o, k) => { o.material.opacity = k < 0.15 ? k / 0.15 * 0.8 : 0.8 * (1 - smooth(0.7, 1, k)); o.rotation.z = -k * 4; });
  WFX.add(arr, 1.6, (o, k) => { o.material.opacity = k < 0.15 ? k / 0.15 * 0.7 : 0.7 * (1 - smooth(0.7, 1, k)); o.rotation.z = k * 2; });
  SFX.bell(392, 0.08); flash(0.15, '#fff6d0');
  // 1) 冰剑冻结
  forNear(x, z, R, m => { freezeM(m, 1.2); hurtMonster(m, atk * 1.5, { col: '#bff6ff', src: 'tj1' }); });
  for (let i = 0; i < Math.round(14 * PF()); i++) { const a = rnd(0, 6.28), r = rnd(1, R); const tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r; bolt(WFX, camera, new THREE.Vector3(tx, 10, tz), new THREE.Vector3(tx, entH(tx, tz), tz), 0x9ff0ff, 0.08, 0.25, 4, 0.2); }
  SFX.ice();
  // 2) 0.4 秒后火剑引爆
  setTimeout(() => { if (!RUN || RUN.over) return; forNear(x, z, R, m => hurtMonster(m, atk * 3 * (m.frzT > 0 ? 1.5 : 1), { col: '#ffb060', src: 'tj2' })); burstP(WGLOW, x, y + 1, z, 60, 0xff8a30, { spd: 12, life: 0.6, size: 0.6, flat: true }); ringWave(WFX, x, y, z, R, 0xff8a30, 0.4); shake(0.5); SFX.boom(0.9); }, 400);
  // 3) 阴阳清场
  setTimeout(() => { if (!RUN || RUN.over) return; ringWave(WFX, x, y, z, R + 2, 0xffffff, 0.5); forNear(x, z, R + 2, m => hurtMonster(m, atk * 2, { col: '#fff0c0', src: 'tj3', kb: 6 })); SFX.bianzhong(2); }, 800);
}
function beamAttack(a, dmg) {
  const L = 16, x = P.x, z = P.z, y = P.y + 1.1; const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, L).translate(0, 0, L / 2), tempMat(ADD(patColor(equipped()).getHex()))); m.position.set(x, y, z); m.rotation.y = a;
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, L).translate(0, 0, L / 2), tempMat(ADD(0xffffff))); m.add(core);
  WFX.add(m, 0.3, (o, k) => { o.scale.set(1 - k, 1 - k, 1); }); let n = 0;
  for (const mm of monsters) { if (!mm.alive || mm.dying || n >= 6) continue; const dx = mm.x - x, dz = mm.z - z; const along = dx * Math.sin(a) + dz * Math.cos(a), perp = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)); if (along > 0 && along < L && perp < 0.9 + mm.r) { hurtMonster(mm, dmg, { col: '#e0f0ff', src: 'beam' }); n++; } }
  SFX.zap(); AU.tone(1200, 0.3, { type: 'sawtooth', vol: 0.03, slide: 300, lp: 3000 });
}
function bigWave(atk) { ringWave(WFX, P.x, P.y, P.z, 6, 0x6fdcff, 0.6, { r0: 1 }); forNear(P.x, P.z, 6, m => hurtMonster(m, atk, { col: '#8fe8ff', kb: 9, src: 'bw' })); burstP(WGLOW, P.x, P.y + 0.5, P.z, 30, 0x6fdcff, { spd: 9, life: 0.5, size: 0.5, flat: true }); SFX.whoosh(); }
/* 环绕剑（词条） */
function updateOrbit(dt) {
  const aff = RUN.st.aff; const n = aff.orbit ? Math.min(6, aff.orbit + 1) : 0; RUN.orbitN = n;
  if (!n) return; const t = UTIME.value * 3; RUN.orbHit = (RUN.orbHit || 0) - dt;
  if (RUN.orbHit <= 0) { RUN.orbHit = 0.15; for (let i = 0; i < n; i++) { const a = t + i / n * 6.28, x = P.x + Math.cos(a) * 2.3, z = P.z + Math.sin(a) * 2.3; forNear(x, z, 0.7, m => { if (m.orbT > 0) return; m.orbT = 0.5; hurtMonster(m, getAtk() * 0.5, { col: '#fff0c0', src: 'orb', kb: 2 }); }); } }
  for (const m of monsters) if (m.orbT > 0) m.orbT -= dt;
}
function renderSwords() {
  let c = 0; const t = UTIME.value; const st = RUN.st;
  // 待发飞剑（环绕显示）
  const idle = Math.min(6, st.count), prog = clamp(1 - ATK.sword / st.cd, 0, 1);
  if (!fusedRoots().includes('metal') && !RUN.inPav) for (let i = 0; i < idle && c < SW_CAP; i++) { const a = t * 2 + i / idle * 6.28; const x = P.x + Math.cos(a) * 0.9, z = P.z + Math.sin(a) * 0.9;
    _e.set(-0.2, a + Math.PI, 0); _q.setFromEuler(_e); const s = 0.75 * easeOut(prog); _mm.compose(_v1.set(x, P.y + 1.3 + Math.sin(t * 3 + i) * 0.08, z), _q, _s.set(s, s, s)); swIM.setMatrixAt(c, _mm); swIM.setColorAt(c, _col.set(0xffffff)); c++; }
  for (let i = 0; i < (RUN.orbitN || 0) && c < SW_CAP; i++) { const a = t * 3 + i / RUN.orbitN * 6.28; const x = P.x + Math.cos(a) * 2.3, z = P.z + Math.sin(a) * 2.3;
    _e.set(0, a + Math.PI, 0); _q.setFromEuler(_e); _mm.compose(_v1.set(x, P.y + 1.0, z), _q, _s.set(0.95, 0.95, 0.95)); swIM.setMatrixAt(c, _mm); swIM.setColorAt(c, _col.set(0xfff0c0)); c++; }
  for (const s of SWORDS) { if (c >= SW_CAP) break; if (s.delay > 0) continue; _e.set(0, Math.atan2(s.dx, s.dz), 0); _q.setFromEuler(_e); _mm.compose(_v1.set(s.x, s.y, s.z), _q, _s.set(1.05, 1.05, 1.05)); swIM.setMatrixAt(c, _mm);
    swIM.setColorAt(c, s.kind === 'ice' ? _col.setRGB(0.7, 1.1, 1.4) : s.kind === 'fire2' ? _col.setRGB(1.4, 0.8, 0.4) : _col.set(0xffffff)); c++; }
  swIM.count = c; swIM.instanceMatrix.needsUpdate = true; if (swIM.instanceColor) swIM.instanceColor.needsUpdate = true;
  if (yyMesh) yyMesh.visible = P.fusion === 'fire+water' && !P.triple && !RUN.inPav;
  if (formFX) { const u = formFX.userData; if (u.core) { u.core.position.y = 2.0 + Math.sin(t * 2) * 0.1; u.core.rotation.y = t * 2; } if (u.wheel) { u.wheel.rotation.z = t * 0.9; u.wheel.lookAt(camera.position.x, u.wheel.getWorldPosition(_v2).y, camera.position.z); u.wheel.rotation.z = t * 0.9; } if (u.ring) u.ring.rotation.z = -t * 0.6; }
}
function clearCombatFx() { SWORDS.length = 0; for (const w of WAVES) WFX.scene.remove(w.m); WAVES.length = 0; for (const f of FIREBALLS) scene.remove(f.g); FIREBALLS.length = 0; ZONES.length = 0; BOOMS.length = 0; clearEnemyProj(); WFX.clear(); WGLOW.clear(); WINK.clear(); clearDmg(); }

/* ---------------- 玩家受击 ---------------- */
function hurtPlayer(d, sx, sz) {
  if (RUN.inPav || P.barrier > 0 || P.iframe > 0 || P.god || RUN.over || RUN.state === 'dawn') return;
  P.hp -= d; P.iframe = 0.35; SFX.hurt(); shake(0.35); flash(0.18, '#ff2010');
  dmgNum(camera, P.x, P.y + 2.1, P.z, d, '#ff5a4a', 22);
  burstP(WGLOW, P.x, P.y + 1, P.z, 10, 0xff3020, { spd: 4, life: 0.35, size: 0.35 });
  if (RUN.recall) { RUN.recall = null; toast('回阁咏唱被打断（未消耗次数）', 'bad'); }
  if (RUN.dig) { RUN.dig = null; toast('挖掘被打断', 'bad'); }
  RUN.lastHurt = 0;
  if (P.hp <= 0) { P.hp = 0; gameOver(false); }
}

/* ---------------- 升级：灵根三选一 ---------------- */
function canFuse(a, b) { return P.roots[a] >= 5 && P.roots[b] >= 5 && RUN.cores >= 1 && RUN.realm >= 2 && !P.fusion && !P.triple; }
function canTriple() { return !!P.fusion && !P.triple && P.roots.metal >= 5 && P.roots.water >= 5 && P.roots.fire >= 5 && RUN.cores >= 2 && RUN.realm >= 4; }
function rollLevelCards() {
  const pool = [], el = equipped().element;
  for (const r of ['metal', 'water', 'fire']) { const lv = P.roots[r]; if (lv >= 5) continue; pool.push({ kind: 'root', key: r, w: (lv > 0 ? 2.4 : 1.8) * (el === r ? 1.3 : 1) }); }
  for (const k in PASSIVE) if (P.pas[k] < 5) pool.push({ kind: 'pas', key: k, w: 0.45 });
  const fus = [];
  for (const [a, b] of [['metal', 'water'], ['fire', 'metal'], ['fire', 'water']]) if (canFuse(a, b)) fus.push({ kind: 'fusion', key: a + '+' + b });
  if (canTriple()) fus.push({ kind: 'fusion', key: 'fire+metal+water' });
  const out = []; if (fus.length) out.push(fus[0]); for (const f of fus.slice(1)) if (out.length < 2) out.push(f);
  const cand = pool.slice(); const rootsAvail = cand.filter(x => x.kind === 'root'); if (out.length < 3 && rootsAvail.length && (P.rootOrder.length === 0 || Math.random() < 0.7)) { const pk = rootsAvail[Math.floor(Math.random() * rootsAvail.length)]; out.push(pk); cand.splice(cand.indexOf(pk), 1); }
  while (out.length < 3 && cand.length) { const tot = cand.reduce((a, c) => a + c.w, 0); let r = Math.random() * tot, idx = 0; for (; idx < cand.length; idx++) { r -= cand[idx].w; if (r <= 0) break; } out.push(cand.splice(Math.min(idx, cand.length - 1), 1)[0]); }
  if (!out.length) out.push({ kind: 'pas', key: 'hp' });
  return out;
}
function applyCard(c) {
  if (c.kind === 'root') { P.roots[c.key]++; if (!P.rootOrder.includes(c.key)) P.rootOrder.push(c.key); if (P.roots[c.key] === 5) { toast(ROOT_INFO[c.key].t + ' 圆满突破！' + ROOT_INFO[c.key].lv[4].split('：')[0], 'gold'); track('root_breakthrough', { root: c.key }); } }
  else if (c.kind === 'pas') { P.pas[c.key]++; if (c.key === 'hp') { P.maxHp += 20; P.hp = Math.min(P.maxHp, P.hp + 20); } }
  else if (c.kind === 'fusion') { if (c.key.split('+').length === 3) { if (RUN.cores < 2) return; RUN.cores -= 2; P.triple = true; } else { if (RUN.cores < 1) return; RUN.cores -= 1; P.fusion = c.key; RUN.fusionsDone++; }
    toast('融合神通：' + FUSIONS[c.key].n, 'gold'); SFX.bianzhong(4); flash(0.4, '#fff0c0'); ringWave(WFX, P.x, P.y, P.z, 8, 0xffe08a, 0.8); track('fusion_unlock', { key: c.key }); }
  RUN.statsDirty = true; track('level_up', { level: P.level, pick: c.kind + ':' + c.key });
}