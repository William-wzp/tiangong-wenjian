'use strict';
/* ==========================================================
 * 07 game：局状态、昼夜与境界、刷怪、玩家控制、入阁规则、HUD、菜单、调试、主循环
 * ========================================================== */
const G = { mode: 'title', camDist: 16, fpsAcc: 0, fpsN: 0, fpsT: 0, lowWarned: false, hudT: 0, mmT: 0 };
const playerG = buildHero(); scene.add(playerG); attachBillboard(playerG, 'ch_hero', 1.85);
const barrierMesh = new THREE.Mesh(new THREE.SphereGeometry(1.3, 20, 14), ADD(0x9fdcff, { opacity: 0.25, side: THREE.DoubleSide })); barrierMesh.visible = false; scene.add(barrierMesh);
const recallRing = groundDecal(TEX.array, 0x9fdcff, 3, 0); scene.add(recallRing);
buildObsGrid(); applyMonsterBillboards(); loadAssetOverrides();

/* ---------------- 通用 UI ---------------- */
function show(id) { $(id).classList.remove('hidden'); }
function hide(id) { $(id).classList.add('hidden'); }
function toast(msg, cls = '') { const box = $('toasts'); while (box.children.length > 4) box.firstChild.remove(); const d = document.createElement('div'); d.className = 'toast ' + cls; d.textContent = msg; box.appendChild(d); setTimeout(() => d.remove(), 3200); }
let warnT = 0; function warn(msg, t = 2) { $('warn').textContent = msg; warnT = t; }

/* ---------------- 新局 ---------------- */
function newRun() {
  RUN = { runId: 'R' + uid(), day: 1, phaseIdx: 0, phaseKey: 'day', phaseT: 0, clock: 0, gold: CFG.startGold, iron: 0, cores: 0, coresTotal: 0, embryos: 0, alert: 0, fuel: 100,
    realm: 0, node: 0, weapons: [tutorialWeapon()], equippedId: 'tutorial', drawCount: 0, drawIndex: 0, pity: 0, bestRarity: 0,
    pavUses: CFG.pavNightUses, recallUsed: false, pavTimeLeft: CFG.pavNightTime, inPav: false, siegeAcc: 0, porchT: 0, porchSiegeCd: 0, exitCd: 0,
    events: new Set(), stats: { kills: 0, dmg: 0, draws: 0, forges: 0, stones: 0, pavEnter: 0, digs: 0 }, drawDist: [0, 0, 0, 0, 0, 0, 0], fusionsDone: 0, bossKilled: false, bossKillT: 0,
    over: false, settled: false, st: null, statsDirty: true, critCd: 0, metal4Cd: 0, chainCd: 0, vampT: 1, vampAcc: 0, boomBudget: 12, killsPhase: 0, pendingLv: 0, state: 'play', skyGold: 0,
    thunderT: 3, spawnAcc: 0, dig: null, recall: null, txLock: false, bigAlive: null, tribT: 0, warned10: false, thumbDirty: true, lastHurt: 9, startedAt: performance.now() };
  Object.assign(P, { x: PAV.porch.x, z: PAV.porch.z + 1, y: entH(PAV.porch.x, PAV.porch.z), vx: 0, vz: 0, face: Math.PI, hp: CFG.player.hp, maxHp: CFG.player.hp, iframe: 0, barrier: 0, xp: 0, level: 1,
    roots: { metal: 0, water: 0, fire: 0 }, rootOrder: [], fusion: null, triple: false, pas: { atk: 0, spd: 0, mag: 0, cd: 0, hp: 0 }, onTree: null, treeT: 0 });
  clearMonsters(); clearXp(); clearCombatFx(); seedDay(1); RUN.st = swordStats(); refreshWeaponVisual();
  for (const k in ATK) ATK[k] = 0;
  pavParts.seal.visible = false; buildPhaseBar(); track('run_start', { runId: RUN.runId });
}
function startGame() {
  AU.init(); newRun(); hideAllOv(); show('hud'); G.mode = 'play'; SFX.ui();
  setTimeout(() => toast('WASD 移动，飞剑自动索敌。拾灵石越多，夜里越凶', 'gold'), 500);
  setTimeout(() => toast('万剑阁就在身后：走到门前按 F 入阁请剑', ''), 3600);
}
function hideAllOv() { ['ovTitle', 'ovLevel', 'ovPause', 'ovEnd', 'ovArchive', 'ovCert', 'ovFull', 'ovHelp', 'result', 'pavUI', 'seqUI', 'dawnUI'].forEach(hide); }

/* ---------------- 昼夜时钟 / 境界 ---------------- */
const PH = CFG.phases;
function phaseDur(i) { const p = PH[i]; if (p.key === 'trib' && RUN.day === 3) return 1e9; return p.dur; }
const REALM_NODES = [
  { at: [1, 'dusk'], to: 1, txt: '持有神兵并已选定第一灵根', ok: () => RUN.weapons.some(w => !w.tutorial) && P.rootOrder.length >= 1 },
  { at: [1, 'dawn'], to: 2, txt: '存活；任一灵根 Lv.5；击杀镇墓石卫得灵核', ok: () => Object.values(P.roots).some(v => v >= 5) && RUN.coresTotal >= 1 },
  { at: [2, 'dusk'], to: 3, txt: '主剑 ≥ +3（启灵）', ok: () => equipped().level >= 3 },
  { at: [2, 'dawn'], to: 4, txt: '存活；已完成一次双融合', ok: () => RUN.fusionsDone >= 1 || P.triple },
  { at: [3, 'dusk'], to: 5, txt: '主剑 ≥ +6（化形）', ok: () => equipped().level >= 6 },
  { at: [3, 'boss'], to: 6, txt: '击杀无头将军', ok: () => RUN.bossKilled },
];
function nodeReached(i) { const n = REALM_NODES[i]; if (!n) return false; const [d, ph] = n.at; if (RUN.day > d) return true; if (RUN.day < d) return false; const order = ['day', 'dusk', 'night', 'trib', 'dawn']; if (ph === 'boss') return RUN.bossKilled; return order.indexOf(RUN.phaseKey) >= order.indexOf(ph); }
function checkRealm(announce) {
  while (RUN.realm < 6) { const n = REALM_NODES[RUN.realm]; if (!nodeReached(RUN.realm) || !n.ok()) break; breakthrough(n.to, announce); }
}
function breakthrough(to, announce) {
  RUN.realm = to; track('realm_break', { realm: REALMS[to].name });
  if (to === 6) return;
  pillar(WFX, P.x, P.y, P.z, 1.4, 30, 0xffd27a, 2.2, { grow: true }); ringWave(WFX, P.x, P.y, P.z, 10, 0xffd27a, 1.2); SFX.bianzhong(to + 1); flash(0.35, '#fff2c0');
  if (announce !== false) { toast('境界突破：' + REALMS[to].name + '（锻造上限 +' + CFG.realmCaps[to] + '）', 'gold'); }
  RUN.thumbDirty = true;
}
function setPhase(i) {
  RUN.phaseIdx = i; RUN.phaseKey = PH[i].key; RUN.phaseT = 0; RUN.killsPhase = 0; const k = RUN.phaseKey;
  track('phase_change', { day: RUN.day, phase: k, alert: +RUN.alert.toFixed(1) });
  if (k === 'dusk') { SFX.toll(); warn('黄昏钟鸣 · 怪潮逼近', 3); toast('黄昏：灵火点燃，最后准备。今夜预计怪潮 ×' + (1 + RUN.alert / 50).toFixed(2), 'gold'); checkRealm(); }
  if (k === 'night') { RUN.pavUses = CFG.pavNightUses; RUN.recallUsed = false; warn('第' + CN_NUM[RUN.day] + '夜 · 夜战', 2.5); SFX.drum(1); SFX.drum(1, 0.3); toast('夜战：每夜可入阁 ' + CFG.pavNightUses + ' 次，每次最多 ' + CFG.pavNightTime + ' 秒', ''); RUN.warned10 = false; }
  if (k === 'trib') {
    if (RUN.inPav) { exitPavilion('天劫降临，阁门雷封，你被送出门廊'); }
    pavParts.seal.visible = true; SFX.thunder(1.4); flash(0.6, '#c080ff'); shake(0.8); warn(RUN.day === 3 ? '天劫 · 无头将军降临' : '天劫 · 封阁', 3);
    if (RUN.day < 3) spawnBig('elite'); else { spawnBig('boss'); show('bossBar'); }
    RUN.thunderT = 2.5; RUN.tribT = 0;
  }
  if (k === 'dawn') startDawn();
  if (k === 'day') { pavParts.seal.visible = false; }
  buildPhaseBar();
}
function updateClock(dt) {
  if (RUN.state === 'dawn') return;
  RUN.phaseT += dt; RUN.clock += dt;
  const dur = phaseDur(RUN.phaseIdx);
  if (RUN.phaseKey === 'night' && !RUN.warned10 && dur - RUN.phaseT <= 10) { RUN.warned10 = true; SFX.toll(); toast('天劫将至：10 秒后封阁——抓紧最后一次入阁', 'bad'); }
  if (RUN.phaseKey === 'night' && dur - RUN.phaseT <= 10) warn('天劫将至 · ' + Math.ceil(dur - RUN.phaseT) + ' 秒后封阁', 0.2);
  if (RUN.phaseKey === 'trib' && RUN.day === 3) { RUN.tribT += dt; if (RUN.tribT > CFG.finalTribCap && RUN.bigAlive && !RUN.bigAlive.enraged) { RUN.bigAlive.enraged = true; RUN.bigAlive.dmg *= 1.5; toast('天劫延长：无头将军狂暴！', 'bad'); } }
  if (RUN.phaseT >= dur) setPhase((RUN.phaseIdx + 1) % PH.length);
}
function startDawn() {
  RUN.state = 'dawn'; RUN.dawnT = 0; const before = RUN.realm; pavParts.seal.visible = false; hide('bossBar');
  for (const m of monsters) if (!m.dying) { m.dying = 0.35; burstP(WINK, m.x, m.y + 1, m.z, 8, 0x111111, { spd: 3, life: 0.8, size: 1.2, s1: 2 }); }
  checkRealm(false);
  RUN.alert *= 0.5;
  const t2 = RUN.realm > before ? REALMS[RUN.realm].name : '未能突破';
  $('dawnT1').textContent = '第' + CN_NUM[RUN.day] + '夜 · 渡过 · 晨曦破云'; const rimg = RUN.realm > before ? artImg('ui_realm_' + RUN.realm) : null; if (rimg) $('dawnT2').innerHTML = '<img src="' + rimg + '" style="height:150px">'; else $('dawnT2').textContent = t2;
  $('dawnT3').textContent = RUN.realm > before ? '境界突破！锻造上限提升至 +' + CFG.realmCaps[RUN.realm] + '　·　警戒度衰减 50%' : '突破门槛：' + (REALM_NODES[RUN.realm] ? REALM_NODES[RUN.realm].txt : '') + '（达成后自动补突破）　·　警戒度衰减 50%';
  show('dawnUI'); $('dawnUI').animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 5000, fill: 'forwards' });
  if (RUN.realm > before) { pillar(WFX, P.x, P.y, P.z, 1.6, 40, 0xffd27a, 4, { grow: true }); SFX.bianzhong(RUN.realm + 2); }
  SFX.bell(523, 0.1); SFX.strings(3, 262);
}
function endDawn() {
  hide('dawnUI'); RUN.state = 'play'; RUN.day++; seedDay(RUN.day); clearXp(); toast('第' + CN_NUM[RUN.day] + '昼：' + (RUN.day === 2 ? '埋藏点增多，挖掘得古剑残胚或陨铁' : '终日：备战，锻造冲 +9'), 'gold'); setPhase(0);
}

/* ---------------- 刷怪 ---------------- */
function alertMul() { return 1 + RUN.alert / 50; }
function pickType() {
  const d = RUN.day, r = Math.random();
  if (RUN.phaseKey === 'day' || RUN.phaseKey === 'dusk') return d === 1 ? 'liumin' : r < 0.6 ? 'liumin' : 'guizu';
  if (d === 1) return r < 0.6 ? 'liumin' : 'guizu';
  if (d === 2) return r < 0.32 ? 'liumin' : r < 0.55 ? 'guizu' : r < 0.7 ? 'shanxiao' : r < 0.83 ? 'shushi' : 'guihuo';
  return r < 0.22 ? 'liumin' : r < 0.42 ? 'guizu' : r < 0.56 ? 'shanxiao' : r < 0.68 ? 'shushi' : r < 0.8 ? 'guihuo' : 'daoke';
}
function spawnAround(type, dmin, dmax, o) { for (let k = 0; k < 12; k++) { const a = rnd(0, 6.28), d = rnd(dmin, dmax); const x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d; if (freeSpot(x, z, 0.8) && Math.hypot(x - PAV.x, z - PAV.z) > 7) return spawnMonster(type, x, z, o); } return null; }
function spawner(dt) {
  const k = RUN.phaseKey, alive = monsters.filter(m => !m.dying && !m.big).length;
  if (k === 'day' || k === 'dusk') { const target = Math.round(CFG.dayWander(RUN.day) * (1 + RUN.alert / 100)); RUN.spawnAcc += dt * 0.5;
    if (alive < target && RUN.spawnAcc > 1) { RUN.spawnAcc = 0; spawnAround(pickType(), 20, 30, { day: true }); }
    if (RUN.clock < 15 && RUN.day === 1 && alive < 3 && RUN.spawnAcc > 0.6) { RUN.spawnAcc = 0; spawnAround('liumin', 11, 15, { day: true }); } }
  if (k === 'night' || k === 'trib') {
    const prog = clamp(RUN.phaseT / PH[2].dur, 0, 1);
    let rate = CFG.nightRate[RUN.day - 1] * (0.6 + 0.8 * prog) * alertMul() * (RUN.fuel <= 0 ? CFG.fuelEmptySpawn : 1) * (k === 'trib' ? CFG.tribMul : 1);
    if (k === 'trib' && RUN.day === 3) rate *= 0.55;
    RUN.spawnAcc += rate * dt; const cap = LOWFX() ? 80 : CFG.monsterCap;
    while (RUN.spawnAcc >= 1) { RUN.spawnAcc -= 1; if (alive < cap) spawnAround(pickType(), 17, 25, { prog }); }
  }
}
function tribThunder(dt) {
  if (RUN.phaseKey !== 'trib' || RUN.inPav) return; RUN.thunderT -= dt; if (RUN.thunderT > 0) return;
  RUN.thunderT = RUN.day === 3 ? 3.4 : 2.6; const x = P.x + P.vx * 0.5, z = P.z + P.vz * 0.5, y = entH(x, z);
  telegraph(WFX, 'c', x, y, z, { r: 2.3, dur: 1.15 });
  setTimeout(() => { if (!RUN || RUN.over || RUN.inPav) return; bolt(WFX, camera, new THREE.Vector3(x + rnd(-2, 2), 45, z + rnd(-2, 2)), new THREE.Vector3(x, y, z), 0xd0a0ff, 0.35, 0.35, 16, 3); flash(0.3, '#d8c0ff'); skyU.flashA.value = 0.6; SFX.thunder(0.9); shake(0.35);
    burstP(WGLOW, x, y + 0.3, z, 24, 0xc8a0ff, { spd: 6, life: 0.4, size: 0.4 }); if (Math.hypot(P.x - x, P.z - z) < 2.4) hurtPlayer(14 + 4 * (RUN.day - 1), x, z);
    forNear(x, z, 2.3, m => { if (!m.big) hurtMonster(m, 40, { col: '#d8c0ff', src: 'thunder' }); }); }, 1150);
}

/* ---------------- 玩家 ---------------- */
function nearDoor() { return Math.hypot(P.x - PAV.door.x, P.z - PAV.door.z); }
function inPorch() { return Math.hypot(P.x - PAV.porch.x, P.z - PAV.porch.z) < CFG.porchR; }
function nearestOf(list, r) { let b = null, bd = r; for (const o of list) { if (!o.alive) continue; const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < bd) { bd = d; b = o; } } return b; }
function nearTree() { let b = null, bd = 2.6; for (const t of TREES) { const d = Math.hypot(t.x - P.x, t.z - P.z); if (d < bd) { bd = d; b = t; } } return b; }
function updatePlayer(dt) {
  P.iframe -= dt; if (P.barrier > 0) P.barrier -= dt; RUN.exitCd -= dt; RUN.lastHurt += dt;
  let ix = 0, iz = 0;
  if (KEYS['w'] || KEYS['ArrowUp']) iz -= 1; if (KEYS['s'] || KEYS['ArrowDown']) iz += 1; if (KEYS['a'] || KEYS['ArrowLeft']) ix -= 1; if (KEYS['d'] || KEYS['ArrowRight']) ix += 1;
  const il = Math.hypot(ix, iz); let speed = 0;
  if (P.onTree) { P.treeT -= dt; const t = P.onTree; P.x = t.perch.x; P.z = t.perch.z; P.y = t.perch.y; if (P.treeT <= 0) dropTree(); if (pressed('e')) dropTree(); }
  else {
    if (il > 0) { ix /= il; iz /= il; speed = CFG.player.speed * (1 + 0.08 * P.pas.spd) * (inWater(P.x, P.z) ? CFG.player.waterSlow : 1) * (RUN.dig ? 0 : 1); P.face = angLerp(P.face, Math.atan2(ix, iz), clamp(dt * 14, 0, 1)); }
    P.vx = ix * speed; P.vz = iz * speed; P.x += P.vx * dt; P.z += P.vz * dt; pushOutFast(P, 0.45); P.y = entH(P.x, P.z);
    if (il > 0 && RUN.recall) { RUN.recall = null; toast('移动打断了回阁咏唱（未消耗次数）', 'bad'); }
    if (il > 0 && RUN.dig) { RUN.dig = null; toast('挖掘中断', 'bad'); }
  }
  playerG.position.set(P.x, P.y, P.z); playerG.rotation.y = P.face; animHero(playerG, dt, speed, { cast: !!RUN.recall || !!RUN.dig });
  const flick = P.iframe > 0 && Math.floor(P.iframe * 30) % 2 === 0; playerG.visible = !flick;
  barrierMesh.visible = P.barrier > 0; if (barrierMesh.visible) { barrierMesh.position.set(P.x, P.y + 1, P.z); barrierMesh.material.opacity = 0.18 + 0.1 * Math.sin(UTIME.value * 12); }
  // 门廊
  const porch = inPorch();
  if (porch) { RUN.fuel = Math.min(100, RUN.fuel + 3 * dt); P.hp = Math.min(P.maxHp, P.hp + P.maxHp * 0.012 * dt); }
  if (porch && (RUN.phaseKey === 'night' || RUN.phaseKey === 'trib')) { RUN.porchT += dt; RUN.porchSiegeCd -= dt; if (RUN.porchT > CFG.porchSiegeT && RUN.porchSiegeCd <= 0) { RUN.porchSiegeCd = 8; const n = Math.round(5 * alertMul()); for (let i = 0; i < n; i++) { const a = rnd(0, 6.28); spawnMonster(pickType(), PAV.porch.x + Math.cos(a) * 11, PAV.porch.z + Math.sin(a) * 11, { siege: true, prog: 0.5 }); } toast('门廊停留过久，怪物围阁！', 'bad'); } }
  else RUN.porchT = 0;
  // 灵火
  if (RUN.phaseKey === 'night' || RUN.phaseKey === 'trib') { const before = RUN.fuel; if (!porch) RUN.fuel = Math.max(0, RUN.fuel - CFG.fuelNight * dt); if (before > 0 && RUN.fuel <= 0) { toast('灵火燃尽：视野收缩，怪潮 +25%', 'bad'); warn('灵火已尽', 2); } }
  // 拾取灵石
  for (const p of PILES) { if (!p.alive) continue; if (Math.hypot(p.x - P.x, p.z - P.z) < 1.4 + 0.25 * P.pas.mag) { p.alive = false; RUN.gold += p.val; RUN.stats.stones += p.val; if (RUN.phaseKey === 'day' || RUN.phaseKey === 'dusk') RUN.alert = clamp(RUN.alert + p.val * CFG.alertPerStone, 0, 100);
    SFX.pick(); dmgNum(camera, p.x, p.y + 1.4, p.z, p.val, '#7fffcf', 18, null, '+' + p.val + ' 灵石'); burstP(WGLOW, p.x, p.y + 0.5, p.z, 14, 0x5fffc0, { spd: 3, up: 3, life: 0.6, size: 0.4 }); rebuildStones(); } }
  // 交互
  if (!P.onTree && !RUN.dig && pressed('e')) {
    const c = nearestOf(CACHES, 2.3), j = nearestOf(JARS, 2.0), t = nearTree();
    if (c) startDig(c); else if (j) { j.alive = false; scene.remove(j.g); RUN.fuel = Math.min(100, RUN.fuel + CFG.fuelJar); SFX.pick(); toast('灯油瓮：灵火 +30%', 'good'); }
    else if (t) climbTree(t);
  }
  if (pressed('f')) tryEnter('door');
  if (pressed('h')) startRecall();
  if (!P.onTree && nearDoor() < 1.25 && RUN.exitCd <= 0 && il > 0 && iz < 0) tryEnter('walk');
  updateDig(dt); updateRecall(dt);
}
function climbTree(t) { P.onTree = t; P.treeT = 9; SFX.ui(); burstP(WINK, P.x, P.y + 1, P.z, 10, 0x2a3a20, { spd: 2, life: 0.6, size: 1 }); toast('爬上古松：近战怪够不着，可观察全局（最多 9 秒，E 跳下）', 'good'); }
function dropTree() { if (!P.onTree) return; const t = P.onTree; P.onTree = null; P.x = t.x + Math.cos(P.face) * 1.4; P.z = t.z + Math.sin(P.face) * 1.4; pushOutFast(P, 0.45); P.y = entH(P.x, P.z); }
/* 寻脉掘宝 */
function startDig(c) {
  RUN.dig = { c, t: 0, dur: 3, wins: [], hits: 0, judged: new Set() }; const n = rndi(2, 3);
  for (let i = 0; i < n; i++) { const a = 0.18 + i * (0.75 / n) + rnd(0, 0.12); RUN.dig.wins.push([a, a + 0.07]); }
  RUN.alert = clamp(RUN.alert + CFG.alertDig, 0, 100); SFX.metal(0.6); show('digUI'); toast('寻脉掘宝：金色窗口内按 E 精挖（移动或受击会中断）', '');
}
function updateDig(dt) {
  const d = RUN.dig; const cv = $('digUI'); if (!d) { cv.classList.add('hidden'); return; }
  d.t += dt; const k = d.t / d.dur;
  if (PRESSED['e']) { PRESSED['e'] = false; const w = d.wins.findIndex((x, i) => k >= x[0] && k <= x[1] && !d.judged.has(i)); if (w >= 0) { d.judged.add(w); d.hits++; SFX.ring(1.3); burstP(WGLOW, d.c.x, entH(d.c.x, d.c.z) + 0.5, d.c.z, 14, 0xffd27a, { spd: 3, life: 0.5, size: 0.4 }); } else SFX.deny(); }
  if (Math.random() < 0.3) burstP(WINK, d.c.x, entH(d.c.x, d.c.z) + 0.3, d.c.z, 1, 0x4a3a28, { spd: 2, up: 2, life: 0.5, size: 0.6, s1: 1 });
  const x = cv.getContext('2d'); x.clearRect(0, 0, 240, 240); x.lineWidth = 14; x.strokeStyle = 'rgba(0,0,0,.6)'; x.beginPath(); x.arc(120, 120, 90, 0, 6.29); x.stroke();
  for (let i = 0; i < d.wins.length; i++) { const w = d.wins[i]; x.strokeStyle = d.judged.has(i) ? '#7fffcf' : '#ffd27a'; x.beginPath(); x.arc(120, 120, 90, -Math.PI / 2 + w[0] * 6.283, -Math.PI / 2 + w[1] * 6.283); x.stroke(); }
  x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(120, 120, 90, -Math.PI / 2, -Math.PI / 2 + k * 6.283); x.stroke();
  x.fillStyle = '#ffe9a8'; x.font = 'bold 30px STKaiti,KaiTi,serif'; x.textAlign = 'center'; x.fillText('精挖 ' + d.hits, 120, 130);
  if (k >= 1) finishDig(d);
}
function finishDig(d) {
  RUN.dig = null; $('digUI').classList.add('hidden'); d.c.alive = false; scene.remove(d.c.g); RUN.stats.digs++;
  const r = Math.random() - d.hits * 0.06; let msg;
  if (r < 0.4) { RUN.embryos++; msg = '古剑残胚 ×1（回阁免费开胚，灵品起）'; } else if (r < 0.8) { const n = 1 + (d.hits >= 2 ? 1 : 0); RUN.iron += n; msg = '陨铁 ×' + n; } else { const g = 40 + 25 * d.hits; RUN.gold += g; msg = '灵石包 +' + g; }
  toast('掘得：' + msg, 'gold'); SFX.bianzhong(2); pillar(WFX, d.c.x, entH(d.c.x, d.c.z), d.c.z, 0.8, 10, 0xffd27a, 1.2, { grow: true }); track('dig', { hits: d.hits, result: msg });
}
/* 入阁 / 回阁 / 出阁 */
function pavDenyReason(how) {
  const k = RUN.phaseKey;
  if (k === 'trib') return '天劫封阁：阁门雷封，无处可躲';
  if (k === 'dawn' || RUN.state === 'dawn') return '黎明过场中';
  if (k === 'night' && RUN.pavUses <= 0) return '今夜入阁次数已用尽（每夜 ' + CFG.pavNightUses + ' 次）';
  return null;
}
function tryEnter(how) {
  if (how === 'door' && nearDoor() > CFG.doorR + 0.6) { if (inPorch()) toast('再靠近阁门一些（3 米内）', ''); return; }
  const why = pavDenyReason(how); if (why) { SFX.deny(); toast(why, 'bad'); track('pavilion_denied', { why, how }); RUN.exitCd = 1.5; return; }
  enterPavilion(how);
}
function startRecall() {
  if (RUN.recall || RUN.inPav) return; const why = pavDenyReason('recall'); if (why) { SFX.deny(); toast(why, 'bad'); return; }
  if (RUN.phaseKey === 'night' && RUN.recallUsed) { SFX.deny(); toast('夜战每夜只能咏唱回阁一次', 'bad'); return; }
  RUN.recall = { t: 0 }; SFX.whoosh(); toast('回阁咏唱 3 秒：移动或受击会打断', '');
}
function updateRecall(dt) {
  const r = RUN.recall; $('chan').classList.toggle('hidden', !r); recallRing.material.opacity = r ? 0.7 : 0;
  if (!r) return; r.t += dt; $('chanBar').style.width = (r.t / CFG.recallChannel * 100) + '%';
  recallRing.position.set(P.x, P.y + 0.1, P.z); recallRing.rotation.z += dt * 2; if (Math.random() < 0.6) WGLOW.emit(P.x + rnd(-0.8, 0.8), P.y + 0.2, P.z + rnd(-0.8, 0.8), 0, rnd(2, 4), 0, 0.7, 0.4, 0.05, 0.6, 0.85, 1);
  if (r.t >= CFG.recallChannel) { RUN.recall = null; if (RUN.phaseKey === 'night') RUN.recallUsed = true; const why = pavDenyReason('recall'); if (why) { toast(why, 'bad'); return; } pillar(WFX, P.x, P.y, P.z, 0.9, 12, 0x9fdcff, 0.6); enterPavilion('recall'); }
}
function enterPavilion(how) {
  if (RUN.phaseKey === 'night') { RUN.pavUses--; RUN.pavTimeLeft = CFG.pavNightTime; }
  RUN.inPav = true; RUN.dig = null; RUN.recall = null; RUN.stats.pavEnter++; track('pavilion_enter', { how, phase: RUN.phaseKey, usesLeft: RUN.pavUses });
  inkSplash(0.7); SFX.whoosh(); SFX.bell(392, 0.06);
  setTimeout(() => { hide('hud'); show('pavUI'); pavStation = 'altar'; camTo('rest'); PCAM.pos.set(0, 9, 15); PCAM.look.set(0, 1.2, 0); camTo('altar'); buildPavNav(); placeHero(); rebuildRack(); setLanternColor(RARITY[RUN.bestRarity].hex); renderPavPanel(); }, 250);
}
function exitPavilion(reason) {
  if (!RUN.inPav) return;
  if (SEQ.active) endSeq(true); hide('result'); hide('ovFull'); hide('quench');
  RUN.inPav = false; P.x = PAV.porch.x; P.z = PAV.porch.z - 0.5; P.y = entH(P.x, P.z); P.face = 0; P.barrier = CFG.exitBarrier; RUN.exitCd = 2; P.onTree = null;
  inkSplash(0.6); hide('pavUI'); show('hud'); if (reason) { toast(reason, 'bad'); SFX.deny(); }
  if (RUN.siegeAcc >= 1) { const n = Math.floor(RUN.siegeAcc); for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), d = rnd(9, 13); spawnMonster(pickType(), PAV.porch.x + Math.cos(a) * d, PAV.porch.z + Math.sin(a) * d, { siege: true, prog: 0.5, force: true }); } toast('阁外怪物集结：' + n + ' 只围在门廊', 'bad'); RUN.siegeAcc = 0; }
  RUN.thumbDirty = true; RUN.statsDirty = true; track('pavilion_exit', { reason: reason || 'manual' });
}
function updatePavilionRules(dt) {
  P.hp = Math.min(P.maxHp, P.hp + P.maxHp * CFG.pavRegen * dt); RUN.fuel = Math.min(100, RUN.fuel + 40 * dt);
  if (RUN.phaseKey === 'night') { RUN.pavTimeLeft -= dt; const cap = 0.6 * CFG.nightRate[RUN.day - 1] * PH[2].dur; RUN.siegeAcc = Math.min(cap, RUN.siegeAcc + CFG.siegeRate * alertMul() * dt);
    $('pavTimer').classList.remove('hidden'); $('pavTimer').textContent = '夜战入阁 · 剩余 ' + Math.ceil(RUN.pavTimeLeft) + ' 秒 · 阁外集结 ' + Math.floor(RUN.siegeAcc) + ' 只';
    if (RUN.pavTimeLeft <= 0) exitPavilion('入阁超时（20 秒），被送出门廊'); }
  else if (RUN.phaseKey === 'dusk' || RUN.phaseKey === 'day') { $('pavTimer').classList.remove('hidden'); $('pavTimer').textContent = PH[RUN.phaseIdx].name + ' · 阁内时间照常流逝 · 距' + (RUN.phaseKey === 'day' ? '黄昏 ' : '入夜 ') + Math.ceil(phaseDur(RUN.phaseIdx) - RUN.phaseT) + ' 秒'; }
}

/* ---------------- 镜头 ---------------- */
addEventListener('wheel', e => { if (G.mode === 'play' && RUN && !RUN.inPav) G.camDist = clamp(G.camDist + Math.sign(e.deltaY) * 1.5, 10, 26); }, { passive: true });
const camLook = new THREE.Vector3();
function updateCamera(dt) {
  const dist = P.onTree ? 30 : G.camDist, pitch = 50 * Math.PI / 180;
  const tx = P.x, ty = P.y + 1, tz = P.z;
  camLook.lerp(_v1.set(tx, ty, tz), clamp(dt * 8, 0, 1));
  camera.position.set(camLook.x, camLook.y + Math.sin(pitch) * dist, camLook.z + Math.cos(pitch) * dist);
  if (SHAKE.amt > 0) { camera.position.x += (Math.random() - 0.5) * SHAKE.amt; camera.position.y += (Math.random() - 0.5) * SHAKE.amt; }
  camera.lookAt(camLook);
  SEE.cam.value.copy(camera.position); SEE.pl.value.set(P.x, P.y + 1, P.z);
}

/* ---------------- 环境 ---------------- */
function envTargetKey() { if (G.mode === 'title') return 'dusk'; if (RUN.state === 'dawn') return 'dawn'; return RUN.phaseKey; }
function updateEnvironment(dt) {
  const key = envTargetKey(); let tgt = ENV_PRESET[key];
  if (RUN && RUN.skyGold > 0) { RUN.skyGold -= dt; tgt = Object.assign({}, tgt, { top: 0x8a6a20, hor: 0xffd27a, fog: 0x8a7040 }); }
  envLerp(tgt, clamp(dt * 0.8, 0, 1));
  const px = G.mode === 'title' ? PAV.x : P.x, pz = G.mode === 'title' ? PAV.z : P.z;
  applyEnv(px, pz, RUN ? RUN.fuel : 100);
  const night = ENV.cur.torch; torch.position.set(px, (RUN ? P.y : 0) + 2.2, pz); torch.intensity = night * (RUN && RUN.fuel <= 0 ? 0.45 : 1) * (G.mode === 'title' ? 0 : 1); torch.distance = 8 + 14 * (RUN ? RUN.fuel : 100) / 100;
  skyU.flashA.value = Math.max(0, skyU.flashA.value - dt * 2.5);
  updateClouds(dt, px, pz);
  pavParts.ring.material.opacity = 0.25 + 0.1 * Math.sin(UTIME.value * 2) + (RUN && inPorch() && G.mode === 'play' ? 0.2 : 0); pavParts.arr.rotation.z += dt * 0.1;
  if (pavParts.seal.visible) { pavParts.seal.userData.dome.material.opacity = 0.1 + 0.06 * Math.sin(UTIME.value * 6); if (Math.random() < dt * 3) bolt(WFX, camera, new THREE.Vector3(PAV.x + rnd(-6, 6), PAV.y + 9, PAV.z + rnd(-4, 6)), new THREE.Vector3(PAV.x + rnd(-6, 6), PAV.y + 1, PAV.z + rnd(-4, 6)), 0xb070ff, 0.06, 0.15, 7, 0.8); }
  for (const c of CACHES) if (c.alive) { c.tal.rotation.y += dt * 1.5; c.tal.position.y = 1.6 + Math.sin(UTIME.value * 2) * 0.15; c.dec.rotation.z += dt * 0.5; }
  updateStones(UTIME.value);
}

/* ---------------- HUD ---------------- */
const PH_COL = { day: '#c9a24a', dusk: '#d86a30', night: '#2a4a8a', trib: '#7a2a9a', dawn: '#e8a0a0' };
function buildPhaseBar() { const b = $('phaseBar'); b.innerHTML = ''; const tot = PH.reduce((a, p) => a + (p.key === 'trib' && RUN && RUN.day === 3 ? 60 : p.dur), 0); PH.forEach(p => { const d = document.createElement('div'); d.style.width = ((p.key === 'trib' && RUN && RUN.day === 3 ? 60 : p.dur) / tot * 100) + '%'; d.style.background = PH_COL[p.key]; b.appendChild(d); }); const m = document.createElement('div'); m.id = 'phaseMark'; b.appendChild(m); G.phaseTot = tot; }
function updateHUD(dt) {
  G.hudT -= dt; if (G.hudT > 0) return; G.hudT = 0.1;
  const k = RUN.phaseKey, ph = PH[RUN.phaseIdx];
  $('phaseName').textContent = '第' + CN_NUM[RUN.day] + (k === 'day' || k === 'dusk' ? '昼' : '夜') + ' · ' + (k === 'trib' && RUN.day === 3 ? '天劫 · 首领战' : ph.name);
  const left = phaseDur(RUN.phaseIdx) - RUN.phaseT;
  $('phaseSub').textContent = k === 'trib' && RUN.day === 3 ? '击杀无头将军即飞升 · 已战 ' + Math.floor(RUN.tribT) + ' 秒' + (RUN.tribT > CFG.finalTribCap ? '（狂暴）' : '') : '本阶段剩余 ' + fmtTime(left) + ' · 第 ' + RUN.day + ' / 3 昼夜';
  let before = 0; for (let i = 0; i < RUN.phaseIdx; i++) before += PH[i].dur; const cur = k === 'trib' && RUN.day === 3 ? Math.min(60, RUN.tribT * 60 / 90) : RUN.phaseT; const m = $('phaseMark'); if (m) m.style.left = ((before + cur) / G.phaseTot * 100) + '%';
  $('realmBadge').textContent = REALMS[RUN.realm].short; $('realmName').textContent = REALMS[RUN.realm].name + '期 · 主剑上限 +' + CFG.realmCaps[RUN.realm];
  const n = REALM_NODES[RUN.realm]; $('realmNext').innerHTML = n ? '下一境界 ' + REALMS[n.to].name + '（' + (n.at[1] === 'boss' ? '首领战' : '第' + CN_NUM[n.at[0]] + (n.at[1] === 'dusk' ? '昼黄昏' : '夜黎明')) + '）：<span class="' + (n.ok() ? 'ok' : 'no') + '">' + (n.ok() ? '✓ ' : '✗ ') + n.txt + '</span>' : '已飞升';
  $('hpBar').style.width = (P.hp / P.maxHp * 100) + '%'; $('hpTxt').textContent = '生命 ' + Math.ceil(P.hp) + ' / ' + P.maxHp;
  const need = CFG.xpNeed(P.level); $('xpBar').style.width = clamp(P.xp / need * 100, 0, 100) + '%'; $('xpTxt').textContent = '修为 Lv.' + P.level + '　' + Math.floor(P.xp) + ' / ' + need;
  $('roots').innerHTML = ['metal', 'water', 'fire'].map(r => { const lv = P.roots[r], R = ROOT_INFO[r]; return '<div class="root' + (lv ? '' : ' off') + '" style="border-color:' + R.col + '"><b style="color:' + R.col + '">' + R.n + '</b><span class="pips">' + '●'.repeat(lv) + '○'.repeat(5 - lv) + '</span></div>'; }).join('');
  const fk = P.triple ? 'fire+metal+water' : P.fusion; $('fusionTxt').textContent = fk ? '神通 · ' + FUSIONS[fk].n : '';
  $('rGold').textContent = RUN.gold; $('rIron').textContent = RUN.iron; $('rCore').textContent = RUN.cores; $('rKill').textContent = RUN.stats.kills;
  $('alertNum').textContent = RUN.alert.toFixed(1); $('alertMul').textContent = '×' + alertMul().toFixed(2); $('alertBar').style.width = RUN.alert + '%';
  $('fuelBar').style.width = RUN.fuel + '%'; $('fuelTxt').textContent = Math.round(RUN.fuel) + '%';
  if (RUN.thumbDirty) { RUN.thumbDirty = false; const w = equipped(); drawThumb(w, $('wpThumb'));
    $('wpInfo').innerHTML = '<b class="rar' + w.rarity + '">' + w.name + '</b> <b>+' + w.level + '</b><br>' + RARITY[w.rarity].n + '品 · ' + ELEM[w.element].n + ' · ' + FORMS[stageOf(w.level)].n + (w.crack ? ' · <span style="color:#ff8a70">裂纹</span>' : '') + (w.badge ? ' · <span style="color:#ffd060">渡劫徽记</span>' : '') + '<br>攻击 ' + getAtk().toFixed(1) + '（×' + weaponMul(w).toFixed(2) + '）· 飞剑 ' + RUN.st.count + ' 柄 / ' + RUN.st.cd.toFixed(2) + 's<br>' + affixHtml(w, false); }
  let pr = '';
  if (P.onTree) pr = '古松观察中 · 剩余 ' + Math.ceil(P.treeT) + ' 秒 · E 跳下';
  else if (nearDoor() < CFG.doorR + 0.6) { const why = pavDenyReason('door'); pr = why ? why : '按 F 入阁'; }
  else if (nearestOf(CACHES, 2.3)) pr = '按 E 挖掘埋藏点「寻脉掘宝」';
  else if (nearestOf(JARS, 2.0)) pr = '按 E 拾取灯油瓮（灵火 +30%）';
  else if (nearTree()) pr = '按 E 爬上古松';
  else if (inPorch() && (k === 'night' || k === 'trib')) pr = '门廊：缓慢回血补灵火 · 停留超过 10 秒会引来围阁（' + Math.max(0, Math.ceil(CFG.porchSiegeT - RUN.porchT)) + 's）';
  $('prompt').textContent = pr; $('prompt').classList.toggle('hidden', !pr);
  let pav = '';
  if (k === 'day' || k === 'dusk') pav = '万剑阁：随时可入（不限次数）'; else if (k === 'night') pav = '万剑阁：今夜剩余 ' + RUN.pavUses + ' 次 · 每次 ' + CFG.pavNightTime + ' 秒' + (RUN.recallUsed ? ' · 咏唱已用' : ''); else if (k === 'trib') pav = '<span style="color:#d0a0ff">万剑阁：天劫封阁</span>'; else pav = '黎明';
  $('hudBR').innerHTML = '<div class="pav">' + pav + '</div><kbd>WASD</kbd> 移动　<kbd>F</kbd> 入阁　<kbd>H</kbd> 咏唱回阁　<kbd>E</kbd> 交互　<kbd>Esc</kbd> 暂停' + (DEBUG ? '<br><span style="color:#f88">调试模式</span>' : '');
  const b = RUN.bigAlive; if (b && b.alive && !b.dying) { show('bossBar'); $('bossName').textContent = b.name + (b.enraged ? ' · 狂暴' : b.phase2 ? ' · 二阶段' : ''); $('bossHp').style.width = (b.hp / b.maxHp * 100) + '%'; } else hide('bossBar');
  $('barrierTip').textContent = P.barrier > 0 ? '灵障护体 ' + P.barrier.toFixed(1) + 's（无敌，不可攻击）' : '';
  if (warnT > 0) { warnT -= 0.1; $('warn').style.opacity = 1; } else $('warn').style.opacity = 0;
}
/* 小地图 */
const MM = { bg: null };
function buildMinimapBg() {
  const c = document.createElement('canvas'); c.width = c.height = 250; const x = c.getContext('2d'); const id = x.createImageData(250, 250);
  for (let j = 0; j < 250; j++) for (let i = 0; i < 250; i++) { const wx = (i / 250 - 0.5) * 2 * (MAP_HALF + 4), wz = (j / 250 - 0.5) * 2 * (MAP_HALF + 4); const h = groundH(wx, wz); let r = 70, g = 88, b = 62;
    if (h < WATER_Y) { r = 40; g = 80; b = 92; } else if (pathDist(wx, wz) < 2.2) { r = 128; g = 112; b = 84; } else { const k = clamp((h + 2) / 6, 0, 1); r = 60 + k * 40; g = 78 + k * 30; b = 54 + k * 20; }
    const o = (j * 250 + i) * 4; id.data[o] = r; id.data[o + 1] = g; id.data[o + 2] = b; id.data[o + 3] = 200; }
  x.putImageData(id, 0, 0); x.fillStyle = 'rgba(20,40,20,.55)'; for (const o of OBS) { if (o.r > 0.7 && o.r < 0.8) { const p = w2m(o.x, o.z); x.fillRect(p[0] - 1, p[1] - 1, 2, 2); } }
  MM.bg = c;
}
const w2m = (x, z) => [(x / (2 * (MAP_HALF + 4)) + 0.5) * 250, (z / (2 * (MAP_HALF + 4)) + 0.5) * 250];
function drawMinimap() {
  if (!MM.bg) buildMinimapBg(); const x = $('minimap').getContext('2d'); x.drawImage(MM.bg, 0, 0);
  if (RUN.phaseKey === 'night' || RUN.phaseKey === 'trib') { x.fillStyle = 'rgba(0,0,20,.45)'; x.fillRect(0, 0, 250, 250); }
  const dot = (wx, wz, c, r) => { const p = w2m(wx, wz); x.fillStyle = c; x.beginPath(); x.arc(p[0], p[1], r, 0, 6.29); x.fill(); };
  const pp = w2m(PAV.x, PAV.z); x.fillStyle = RUN.phaseKey === 'trib' ? '#b070ff' : '#ffd27a'; x.fillRect(pp[0] - 5, pp[1] - 4, 10, 8); x.strokeStyle = '#000'; x.strokeRect(pp[0] - 5, pp[1] - 4, 10, 8);
  for (const p of PILES) if (p.alive) dot(p.x, p.z, '#5fffc0', 1.2 + p.zone * 0.6);
  for (const c of CACHES) if (c.alive) dot(c.x, c.z, '#ffd27a', 3.2);
  for (const j of JARS) if (j.alive) dot(j.x, j.z, '#ff9a40', 2.2);
  for (const t of TREES) dot(t.x, t.z, '#2a5a3a', 2);
  for (const m of monsters) if (!m.dying) dot(m.x, m.z, m.big ? '#ff2a10' : '#e04030', m.big ? 5 : 1.6);
  const p = w2m(P.x, P.z); x.save(); x.translate(p[0], p[1]); x.rotate(-P.face + Math.PI); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -6); x.lineTo(4, 4); x.lineTo(-4, 4); x.fill(); x.restore();
}

/* ---------------- 升级界面 ---------------- */
function openLevelUp() {
  G.mode = 'level'; const cards = rollLevelCards(); const box = $('lvCards'); box.innerHTML = ''; SFX.level();
  $('lvTitle').textContent = '修为 Lv.' + P.level + ' · 灵根三选一';
  cards.forEach((c, idx) => { const d = document.createElement('div'); d.className = 'lcard panel corner' + (c.kind === 'fusion' ? ' fusion' : '');
    if (c.kind === 'root') { const R = ROOT_INFO[c.key], lv = P.roots[c.key]; const res = equipped().element === c.key ? '<div class="tag">与主剑同系共鸣：伤害 +10%</div>' : '<div class="tag">' + (lv === 0 ? '解锁新灵根' : '') + '</div>';
      d.innerHTML = '<div class="el" style="color:' + R.col + ';border-color:' + R.col + '">' + R.n + '</div><h3 style="color:' + R.col + '">' + R.t + '</h3><div class="lv">Lv.' + lv + ' → Lv.' + (lv + 1) + (lv + 1 === 5 ? '（圆满质变）' : '') + '</div><p>' + R.lv[lv] + '</p>' + res; }
    else if (c.kind === 'pas') { const S = PASSIVE[c.key]; d.innerHTML = '<div class="el" style="color:#e9dcb8;border-color:#8a7a50">' + S.n[0] + '</div><h3>' + S.n + '</h3><div class="lv">通用被动 ' + P.pas[c.key] + ' → ' + (P.pas[c.key] + 1) + ' / 5</div><p>' + S.d + '</p>'; }
    else { const F = FUSIONS[c.key]; const tri = c.key.split('+').length === 3; d.innerHTML = '<div class="el" style="color:' + F.col + ';border-color:' + F.col + '">' + (tri ? '极' : '融') + '</div><h3 style="color:' + F.col + '">' + F.n + '</h3><div class="lv">' + (tri ? '三融合 · 消耗灵核 ×2' : '双融合 · 消耗灵核 ×1') + '</div><p>' + F.d + '</p><div class="tag">原主动攻击被神通替换，被动保留</div>'; }
    d.onclick = () => { SFX.ui(); applyCard(c); RUN.pendingLv--; hide('ovLevel'); RUN.thumbDirty = true; if (RUN.pendingLv > 0) openLevelUp(); else G.mode = 'play'; };
    box.appendChild(d); });
  show('ovLevel');
}
function checkLevel() { let need = CFG.xpNeed(P.level); while (P.xp >= need) { P.xp -= need; P.level++; RUN.pendingLv++; need = CFG.xpNeed(P.level); } if (RUN.pendingLv > 0 && G.mode === 'play' && RUN.state === 'play' && !RUN.inPav) openLevelUp(); }

/* ---------------- 结束 / 结算 ---------------- */
function gameOver(win) {
  if (RUN.over) return; RUN.over = true; G.mode = 'end';
  if (!ARCH.settledRuns.includes(RUN.runId)) { ARCH.settledRuns.push(RUN.runId); if (ARCH.settledRuns.length > 200) ARCH.settledRuns.shift(); for (const w of RUN.weapons) if (!w.tutorial) updateCertBest(w); saveArch(); }
  track('run_end', { win, day: RUN.day, realm: REALMS[RUN.realm].name, kills: RUN.stats.kills, time: +RUN.clock.toFixed(1) });
  hide('hud'); hide('pavUI'); hide('bossBar');
  $('endTitle').textContent = win ? '飞 升' : '道 消'; $('endTitle').style.color = win ? '#ffe08a' : '#ff8a70';
  $('endSub').textContent = win ? '无头将军伏诛，天劫散去。你携神兵踏云而上。' : '第' + CN_NUM[RUN.day] + (RUN.phaseKey === 'day' || RUN.phaseKey === 'dusk' ? '昼' : '夜') + '，天工传人倒在妖潮之中。神兵已入图鉴，来日再战。';
  const best = RUN.weapons.filter(w => !w.tutorial).sort((a, b) => b.rarity - a.rarity || b.level - a.level)[0];
  $('endStats').innerHTML = [['存活', RUN.day + ' 昼夜'], ['境界', REALMS[RUN.realm].name], ['击杀', RUN.stats.kills], ['用时', fmtTime(RUN.clock)], ['请剑', RUN.stats.draws + ' 次'], ['锻造', RUN.stats.forges + ' 次'], ['修为', 'Lv.' + P.level], ['最佳神兵', best ? RARITY[best.rarity].n + '品 +' + best.level : '教学铁剑']].map(([a, b]) => '<div><b>' + b + '</b>' + a + '</div>').join('');
  show('ovEnd'); if (win) { SFX.bianzhong(6); SFX.strings(3, 262); } else { SFX.toll(); }
}

/* ---------------- 图鉴 / 证书 ---------------- */
const THUMB_CACHE = {};
function certThumb(c, cv) { const key = c.genomeHash + '|' + (c.bestLevel || 0); if (THUMB_CACHE[key]) { const img = THUMB_CACHE[key]; cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); return; } drawThumb(weaponFromCert(c), cv); const cc = document.createElement('canvas'); cc.width = cv.width; cc.height = cv.height; cc.getContext('2d').drawImage(cv, 0, 0); THUMB_CACHE[key] = cc; }
function openArchive() {
  show('ovArchive'); const g = $('archGrid'); g.innerHTML = ''; const list = ARCH.certificates.slice().reverse();
  const dist = [0, 0, 0, 0, 0, 0, 0]; list.forEach(c => dist[c.rarityIdx]++);
  $('archSub').textContent = '共 ' + list.length + ' 把 · ' + RARITY.map((r, i) => r.n + ' ' + dist[i]).join(' · ') + ' · 每把由 genomeHash 唯一标识，同哈希必得同一把剑';
  if (!list.length) g.innerHTML = '<div class="tip" style="grid-column:1/-1;text-align:center">尚无神兵。入局后在万剑阁请剑即可收录。</div>';
  list.slice(0, 60).forEach(c => { const d = document.createElement('div'); d.className = 'acard'; const cv = document.createElement('canvas'); cv.width = 136; cv.height = 136; d.appendChild(cv); certThumb(c, cv);
    d.insertAdjacentHTML('beforeend', '<b class="rar' + c.rarityIdx + '">' + c.name + '</b>' + c.serial + ' · ' + c.rarity + (c.bestLevel ? ' +' + c.bestLevel : '')); d.onclick = () => openCert(c); g.appendChild(d); });
}
let certCur = null;
function openCert(c, w) {
  if (!c) return; certCur = c; show('ovCert'); const ww = w || weaponFromCert(c);
  const cv = certificatePNG(ww, c); cv.style.width = '330px'; cv.style.height = 'auto'; cv.style.border = '1px solid #6b4a24';
  const body = $('certBody'); body.innerHTML = ''; const wrap = document.createElement('div'); wrap.style.cssText = 'display:flex;gap:18px'; wrap.appendChild(cv);
  const info = document.createElement('div'); info.style.cssText = 'flex:1;font-size:13px;line-height:1.8';
  info.innerHTML = '<div class="kai" style="font-size:26px" class="rar' + c.rarityIdx + '">' + c.name + '</div>' + c.serial + ' · ' + c.rarity + ' · 五行' + c.element + '<br>' + Object.entries(c.visual).map(([k, v]) => k + '：' + v).join('　') + '<br>词条：' + c.affixes.map(a => a.name + ROMAN[a.strength] + '（' + a.unlockAt + '）').join('、') +
    '<div style="margin-top:10px;font-family:monospace;font-size:11px;color:#9a917a;word-break:break-all">genomeSeed ' + c.genomeSeed + '<br>genomeHash ' + c.genomeHash + '<br>= SHA-256(seed ‖ ' + c.rulesVersion + ' ‖ playerId ‖ drawIndex ‖ runId)</div>' +
    '<div class="tip">唯一性证明：外观 / 名称 / 词条全部由 genomeHash 确定性派生，断网可复现；图鉴内外观组合键冲突时用哈希后续字节重新派生（本剑派生次数：' + ((c.visualRaw && c.visualRaw.attempt) || 0) + '）。</div><div id="chainBox"></div>';
  wrap.appendChild(info); body.appendChild(wrap); cv.dataset.w = '1'; certCur.canvas = cv;
}
$('bCertPng').onclick = () => { if (certCur) download(certCur.serial.replace('·', '_') + '_' + certCur.name + '.png', certCur.canvas.toDataURL('image/png'), true); };
$('bCertJson').onclick = () => { if (certCur) { const o = Object.assign({}, certCur); delete o.canvas; download(certCur.serial.replace('·', '_') + '.json', JSON.stringify(o, null, 2)); } };
$('bCertChain').onclick = () => { if (!certCur) return; const payload = { standard: 'P2 预留：以 genomeHash 为唯一键的「唯一性与归属证明」', genomeHash: certCur.genomeHash, owner: certCur.playerId, rulesVersion: certCur.rulesVersion, name: certCur.name, rarity: certCur.rarity, note: '战斗数值仍由游戏引擎决定；面向境内上线前须单独法务评审，demo 不发起任何链上交易' };
  $('chainBox').innerHTML = '<pre style="font-size:10px;background:#000;padding:8px;margin-top:8px;white-space:pre-wrap;color:#9fdcd0">' + JSON.stringify(payload, null, 2) + '</pre>'; toast('上链证明为 P2 预留接口：仅展示 payload，不发起交易', ''); };
$('bCertClose').onclick = () => hide('ovCert'); $('bArchClose').onclick = () => hide('ovArchive');

/* ---------------- 设置 / 暂停 ---------------- */
function buildSettings() {
  const s = $('settings'); s.innerHTML = '';
  const row = (label, el) => { const d = document.createElement('div'); d.className = 'set'; d.innerHTML = '<span>' + label + '</span>'; d.appendChild(el); s.appendChild(d); };
  const range = (key, min, max, step, cb) => { const i = document.createElement('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = SET[key]; i.oninput = () => { SET[key] = +i.value; saveArch(); cb && cb(); }; return i; };
  const tog = (key, cb) => { const b = document.createElement('button'); b.className = 'btn'; const upd = () => b.textContent = SET[key] ? '开' : '关'; upd(); b.onclick = () => { SET[key] = !SET[key]; saveArch(); upd(); cb && cb(); }; return b; };
  row('闪光强度', range('flash', 0, 1, 0.05)); row('震屏', tog('shake')); row('精简特效（降级：粒子 ×0.4、关闭色差径向模糊）', tog('lowfx')); row('节拍淬火（锻造小游戏）', tog('quench'));
  row('总音量', range('vol', 0, 1, 0.05, () => AU.setVol())); row('音乐', range('music', 0, 1, 0.05, () => AU.setVol()));
}
function openPause() {
  if (G.mode !== 'play' || RUN.inPav) return; G.mode = 'pause'; $('pauseTitle').textContent = '暂停'; buildSettings(); const b = $('pauseBtns'); b.innerHTML = '';
  b.append(btn('继续', '', closePause), btn('重新开始', 'red', () => { hide('ovPause'); startGame(); }), btn('返回标题', '', toTitle), btn('导出测试日志', 'teal', () => download('tgwj_log_' + Date.now() + '.json', JSON.stringify(TLOG, null, 1))));
  show('ovPause');
}
function closePause() { hide('ovPause'); G.mode = 'play'; }
function toTitle() { hideAllOv(); hide('hud'); show('ovTitle'); G.mode = 'title'; if (RUN) { RUN.over = true; } clearMonsters(); clearCombatFx(); }
$('bStart').onclick = () => startGame(); $('bArchive').onclick = () => { SFX.ui(); openArchive(); }; $('bHelp').onclick = () => show('ovHelp'); $('bHelpClose').onclick = () => hide('ovHelp');
$('bSet').onclick = () => { $('pauseTitle').textContent = '设置'; buildSettings(); $('pauseBtns').innerHTML = ''; $('pauseBtns').append(btn('关闭', '', () => hide('ovPause'))); show('ovPause'); };
$('bAgain').onclick = () => startGame(); $('bEndTitle').onclick = toTitle; $('bEndArch').onclick = openArchive;
$('pavExit').onclick = () => { if (!SEQ.active) exitPavilion(); };
canvas.addEventListener('pointerdown', () => { if (RUN && RUN.quenchClick) RUN.quenchClick(); });

/* ---------------- 调试（?debug=1） ---------------- */
if (DEBUG) { show('debugPanel'); $('debugPanel').innerHTML = '调试模式（正常链接无此面板）<br>N 跳到下一阶段　M 灵石 +500<br>J 陨铁 +5 / 灵核 +2 / 残胚 +1<br>U 立即升级　K 清场（小怪）<br>G 无敌开关　B 直达终夜首领<br>R 境界 +1　Y 主剑 +1 级<br>Shift+1~7 指定下一次请剑品级'; }
function debugKeys() {
  if (!DEBUG || !RUN) return;
  if (pressed('n')) { if (RUN.state === 'dawn') RUN.dawnT = 99; else setPhase((RUN.phaseIdx + 1) % PH.length); toast('[调试] 跳阶段', ''); }
  if (pressed('m')) { RUN.gold += 500; toast('[调试] 灵石 +500', ''); }
  if (pressed('j')) { RUN.iron += 5; RUN.cores += 2; RUN.coresTotal += 2; RUN.embryos += 1; toast('[调试] 陨铁+5 灵核+2 残胚+1', ''); }
  if (pressed('u')) { P.xp += CFG.xpNeed(P.level); }
  if (pressed('k')) { for (const m of monsters) if (!m.big && !m.dying) hurtMonster(m, 99999, {}); }
  if (pressed('g')) { P.god = !P.god; toast('[调试] 无敌 ' + (P.god ? '开' : '关'), ''); }
  if (pressed('r')) { if (RUN.realm < 5) { RUN.realm++; toast('[调试] 境界 ' + REALMS[RUN.realm].name, ''); } }
  if (pressed('y')) { const w = equipped(); if (w.level < 9) { w.level++; w.forge.push(CFG.forgeAtk); refreshWeaponVisual(); RUN.st = swordStats(); RUN.thumbDirty = true; toast('[调试] 主剑 +' + w.level, ''); } }
  if (pressed('b')) { RUN.day = 3; RUN.realm = Math.max(RUN.realm, 5); clearMonsters(); setPhase(3); toast('[调试] 终夜首领战', ''); }
  for (let i = 1; i <= 7; i++) if (KEYS['Shift'] && (pressed(String(i)) || pressed('!@#$%^&'[i - 1]))) { FORCE_RARITY = i - 1; toast('[调试] 下一次请剑：' + RARITY[i - 1].n + '品', 'gold'); if (RUN.inPav) renderPavPanel(); }
}

/* ---------------- 主循环 ---------------- */
let lastT = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const rdt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  let dt = rdt; if (TIME.hitstop > 0) { TIME.hitstop -= rdt; dt = 0; } else if (TIME.slow > 0) { TIME.slow -= rdt; dt = rdt * TIME.slowScale; }
  UTIME.value += dt; updateScreenFx(rdt); updateInk(rdt);
  // 帧率监测与自动降级
  G.fpsT += rdt; G.fpsN++; if (G.fpsT > 3) { const fps = G.fpsN / G.fpsT; G.fps = fps; G.fpsT = 0; G.fpsN = 0; if (fps < 30 && !SET.lowfx && G.mode !== 'title' && !G.lowWarned) { G.lowWarned = true; SET.lowfx = true; saveArch(); toast('检测到帧率偏低（' + fps.toFixed(0) + ' FPS），已自动开启精简特效', ''); } }
  if (G.mode === 'title') { MUSIC.update(rdt, 'title'); updateEnvironment(rdt); const a = now / 1000 * 0.06; camera.position.set(PAV.x + Math.sin(a) * 30, 13, PAV.z + Math.cos(a) * 30); camera.lookAt(PAV.x, 4, PAV.z); SEE.pl.value.set(0, -100, 0); WFX.update(dt); renderFrame(scene, camera); clearPressed(); return; }
  if (!RUN) return;
  if (pressed('Escape')) { if (G.mode === 'pause') closePause(); else if (RUN.inPav && !SEQ.active && G.mode === 'play') exitPavilion(); else if (G.mode === 'play' && !RUN.inPav) openPause(); }
  if (RUN.quenchClick && pressed(' ')) RUN.quenchClick();
  debugKeys();
  if (G.mode === 'play') {
    if (RUN.inPav) {
      MUSIC.update(rdt, 'pav'); updateClock(dt); if (RUN.inPav) updatePavilionRules(dt);
      updateSeq(dt, rdt); updatePCam(rdt); updateInterior(dt, UTIME.value); updateResultCanvas(UTIME.value); updateDmg(rdt);
      if (RUN.inPav) renderFrame(pscene, pcam); else renderFrame(scene, camera);
      if (RUN.thumbDirty && !RUN.inPav) updateHUD(0.2);
    } else {
      MUSIC.update(rdt, RUN.phaseKey === 'trib' ? 'trib' : RUN.phaseKey);
      if (RUN.statsDirty) { RUN.statsDirty = false; RUN.st = swordStats(); RUN.thumbDirty = true; }
      updateClock(dt);
      if (RUN.state === 'dawn') { RUN.dawnT += rdt; if (RUN.dawnT > 5) endDawn(); }
      updatePlayer(dt); buildGrid();
      if (RUN.state === 'play') { spawner(dt); tribThunder(dt); }
      for (let i = monsters.length - 1; i >= 0; i--) { const m = monsters[i]; updateMonster(m, dt, P); if (!m.alive) removeMonster(m); }
      if (RUN.state === 'play') { updateAttacks(dt); updateOrbit(dt); }
      updateSwords(dt); updateWaves(dt); updateFireballs(dt); updateZones(dt); flushBooms(); updateEnemyProj(dt); updateXp(dt);
      WFX.update(dt); WGLOW.update(dt); WINK.update(dt);
      renderMonsters(); renderSwords(); updateCamera(rdt); updateEnvironment(rdt); updateDmg(rdt); updateHUD(rdt);
      G.mmT -= rdt; if (G.mmT <= 0) { G.mmT = 0.2; drawMinimap(); }
      if (RUN.bossKilled && !RUN.over) { RUN.bossKillT += rdt; if (RUN.bossKillT > 2.8) { checkRealm(); gameOver(true); } }
      if (!RUN.over) checkLevel();
      renderFrame(scene, camera);
    }
  } else { renderFrame(RUN.inPav ? pscene : scene, RUN.inPav ? pcam : camera); }
  clearPressed();
}
addEventListener('resize', resizeAll); resizeAll();
try { renderer.compile(scene, camera); renderer.compile(pscene, pcam); } catch (e) { }
camLook.set(PAV.x, 1, PAV.z + 8);
requestAnimationFrame(loop);
window.__TGWJ = { G, P, get RUN() { return RUN; }, startGame, setPhase, monsters, doDraw, doForge, enterPavilion, exitPavilion, openArchive, FORCE: r => FORCE_RARITY = r, skip: () => { if (SEQ.active) endSeq(true); }, get SEQ() { return SEQ.active; }, ARCH, MONR, P_: P };