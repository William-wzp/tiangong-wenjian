'use strict';
/* ==========================================================
 * 02 spirit：神兵品级、剑灵基因、名称词条模板、参数化剑身、证书
 * ========================================================== */
const RARITY = [
  { key: 'D', n: '凡', p: 34, mult: 1.00, aff: 0, tier: 1, css: '#c9cdd1', hex: 0xb8c0c8, base: 0x7d8186, acc: 0xa0b0b8, tex: '粗铁、旧布柄', patStr: 0.45 },
  { key: 'C', n: '良', p: 28, mult: 1.10, aff: 0, tier: 1, css: '#8fd3b6', hex: 0x6fe0b0, base: 0xb08d57, acc: 0x6fe0c0, tex: '青铜、淡青纹', patStr: 0.7 },
  { key: 'B', n: '灵', p: 18, mult: 1.25, aff: 1, tier: 2, css: '#6fd0ff', hex: 0x4fc8ff, base: 0xbcd0d6, acc: 0x7fffd4, tex: '冷铁、玉色灵纹', patStr: 1.0 },
  { key: 'A', n: '玄', p: 11, mult: 1.45, aff: 1, tier: 3, css: '#c4a0ff', hex: 0xa070ff, base: 0x4a4658, acc: 0xb070ff, tex: '玄铁、紫色雷纹', patStr: 1.25 },
  { key: 'S', n: '地', p: 5.5, mult: 1.70, aff: 2, tier: 4, css: '#ff9a4a', hex: 0xff7a2a, base: 0xc98a52, acc: 0xff6a20, tex: '赤金、火纹裂隙', patStr: 1.45 },
  { key: 'SS', n: '天', p: 2.5, mult: 2.00, aff: 2, tier: 5, css: '#9fefff', hex: 0x7fe8ff, base: 0xa9dff0, acc: 0x8ff0ff, tex: '天青、流光水墨', patStr: 1.65 },
  { key: 'SSS', n: '仙', p: 1, mult: 2.40, aff: 3, tier: 6, css: '#ffe082', hex: 0xffd860, base: 0xf2f6ff, acc: 0xffd860, tex: '琉璃、星辰与金色书法纹', patStr: 2.0 },
];
const ELEM = { metal: { n: '金', css: '#f2c94c', hex: 0xf2c94c }, water: { n: '水', css: '#56ccf2', hex: 0x56ccf2 }, fire: { n: '火', css: '#ff6b4a', hex: 0xff6b4a }, none: { n: '无', css: '#c8c8c8', hex: 0xc8c8c8 } };
const ELEM_KEYS = ['metal', 'water', 'fire', 'none'];
const FORMS = [{ n: '凡铁', lv: 0 }, { n: '启灵', lv: 3 }, { n: '化形', lv: 6 }, { n: '入道', lv: 9 }];
const stageOf = lv => lv >= 9 ? 3 : lv >= 6 ? 2 : lv >= 3 ? 1 : 0;

const NAME = {
  prefix: '赤羽 玄冥 太乙 青冥 素心 寒山 惊鸿 孤鸿 紫霄 碧落 无极 归墟 长歌 照夜 断水 流云 听雪 浮生 天问 鸣鸿 承影 含光 霜华 苍梧 星垂 摇光 天枢 镇岳 观澜 凌虚 不周 扶摇 九歌 落霞 秋水 沧浪 朝露 暮雨 万象 一苇'.split(' '),
  img: { metal: '庚金 白虹 锋芒 秋霜 断金 鸣金 太白 金戈'.split(' '), water: '寒潭 流光 冰魄 沧溟 玄冰 潮生 归澜 霜月'.split(' '), fire: '焚心 赤霄 朱雀 烈阳 炎魂 离火 丹霞 燎原'.split(' '), none: '太虚 无相 空明 浮云 清风 明月 玄妙 太初'.split(' ') },
  form: ['剑', '锋', '刃', '刀', '锷', '刺'],
  suffix: '不归 无双 长生 问道 惊天 绝尘 归一 照胆 镇魂 逍遥'.split(' '),
  bladeN: ['青锋', '柳叶', '阔刃', '弯月', '波纹', '细锋'], guardN: ['一字格', '云头格', '月牙格', '兽面格', '莲花格', '圆盘格'], hiltN: ['缠绳柄', '木柄', '玉节柄', '龙脊柄'],
  patN: ['云纹', '雷纹', '火纹', '水波纹', '古篆', '星纹', '鳞纹', '竹节纹'], glowN: ['呼吸', '流光', '电弧', '焰息', '霜雾', '星尘'],
  palN: ['古金', '朱砂', '烟青', '天青', '玄紫', '翠玉', '月白', '赤铜'],
  pal: [0xe8c15a, 0xe0483a, 0x5fb8a8, 0x6cc8f0, 0xa07cf0, 0x5fdc9b, 0xdfe8f4, 0xd88a4a],
};
const AFFIX = {
  chain: { n: '雷链', d: s => '命中引雷，跳跃 ' + Math.min(4, s) + ' 次' },
  multi: { n: '多重弹道', d: s => '每轮额外飞出 ' + s + ' 剑' },
  beam: { n: '贯穿光束', d: s => '每 ' + (6 - s * 0.6).toFixed(1) + 's 剑光贯穿至多 6 敌' },
  orbit: { n: '环绕剑', d: s => Math.min(6, s + 1) + ' 柄护身剑环绕' },
  crit: { n: '暴击爆裂', d: s => '暴击率 +' + (6 + 4 * s) + '%，暴击引爆周围' },
  vamp: { n: '吸血', d: s => '伤害 ' + (1 + s) + '% 回血（每秒封顶 ' + (2 + s) + '）' },
  wave: { n: '巨浪', d: s => '每 ' + (8 - s) + 's 掀起巨浪击退' },
};
const AFFIX_KEYS = Object.keys(AFFIX);
const COMMENT = {
  a: ['此剑出匣，', '观其锋口，', '细审剑脊，', '此锋入手，', '临灯而视，', '持之一振，'],
  b: ['{pat}隐现，如{img}未醒', '{pal}之色沉于铁骨', '{guard}古拙，似有旧主之念', '寒意自锋生，{img}盘桓不去', '纹理走势竟与{img}暗合', '剑鸣清越，余音绕梁'],
  c: ['，当配心性坚韧之人。', '，宜夜行，不宜藏。', '，久藏必鸣。', '，可斩妖潮于黎明之前。', '，天工阁中亦属罕见。', '，愿君善用之。'],
};

/* ---------------- 剑灵基因 ---------------- */
function deriveVisual(hash, attempt) {
  const b = hexBytes(hash), o = (attempt * 7) % 24;
  return { blade: b[o] % 6, guard: b[o + 1] % 6, hilt: b[o + 2] % 4, pattern: b[o + 3] % 8, palette: b[o + 4] % 8, shade: b[o + 5] % 3, glow: b[o + 6] % 6,
    len: 1.0 + (b[24] / 255) * 0.3, wid: 0.055 + (b[25] / 255) * 0.025, curve: 0.4 + (b[26] / 255) * 0.8, patOff: b[27] / 255, phase: (b[28] / 255) * 6.28, hue: (b[29] / 255 - 0.5) * 0.06 };
}
const visKey = v => [v.blade, v.guard, v.hilt, v.pattern, v.palette, v.shade, v.glow].join('-');
function deriveVisualUnique(hash) {
  const used = new Set(ARCH.certificates.map(c => c.visKey));
  let v = null, k = 0;
  for (; k < 8; k++) { v = deriveVisual(hash, k); if (!used.has(visKey(v))) break; }
  v.attempt = k; return v;
}
function deriveAffixes(hash, rarity) {
  const b = hexBytes(hash), pool = AFFIX_KEYS.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = b[8 + i] % (i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const fac = RARITY[rarity].aff, out = [];
  for (let i = 0; i < fac + 3; i++) {
    const ms = i - fac; // <0：出厂；0..2：+3/+6/+9 里程碑
    let s = ms < 0 ? 1 + Math.floor(rarity / 2) : 1 + Math.floor((rarity + ms * 2) / 3) + (b[18 + i] & 1);
    out.push({ key: pool[i], s: clamp(s, 1, 4), at: ms < 0 ? 0 : [3, 6, 9][ms] });
  }
  return out;
}
function makeName(hash, element, v, rarity) {
  const b = hexBytes(hash);
  let n = NAME.prefix[b[30] % NAME.prefix.length] + NAME.img[element][b[31] % 8] + NAME.form[v.blade];
  if (rarity >= 4) n += '·' + NAME.suffix[(b[29] + b[30]) % 10];
  const cm = COMMENT, r = mulberry32(b[20] * 65536 + b[21] * 256 + b[22]);
  const fill = s => s.replace('{pat}', NAME.patN[v.pattern]).replace('{img}', NAME.img[element][b[23] % 8]).replace('{pal}', NAME.palN[v.palette]).replace('{guard}', NAME.guardN[v.guard]);
  const comment = cm.a[Math.floor(r() * 6)] + fill(cm.b[Math.floor(r() * 6)]) + cm.c[Math.floor(r() * 6)];
  return { name: n, comment };
}
let _drawIndexGlobal = 0;
function makeWeapon(rarity, source, drawIndex) {
  const seed = randomSeedHex();
  const hash = sha256Hex(seed + '|' + RULES_VERSION + '|' + ARCH.playerId + '|' + drawIndex + '|' + (RUN ? RUN.runId : ''));
  const b = hexBytes(hash);
  const element = ELEM_KEYS[b[16] % 4];
  const visual = deriveVisualUnique(hash);
  const nm = makeName(hash, element, visual, rarity);
  const serialNo = ARCH.certificates.length + 1;
  const w = { weaponId: uid(), genomeSeed: seed, genomeHash: hash, rarity, element, level: 0, crack: false, badge: false, forge: [], affixes: deriveAffixes(hash, rarity),
    visual, name: nm.name, comment: nm.comment, serial: '天工·' + String(serialNo).padStart(4, '0'), status: 'ACTIVE', revision: 0, tutorial: false, source, createdAt: new Date().toISOString() };
  const cert = certOf(w); cert.visKey = visKey(visual); ARCH.certificates.push(cert); saveArch();
  return w;
}
function tutorialWeapon() {
  const v = { blade: 0, guard: 0, hilt: 0, pattern: 4, palette: 6, shade: 1, glow: 0, len: 1.05, wid: 0.06, curve: 0.5, patOff: 0, phase: 0, hue: 0 };
  return { weaponId: 'tutorial', genomeSeed: '0', genomeHash: sha256Hex('tutorial-iron|' + RULES_VERSION), rarity: 0, element: 'none', level: 0, crack: false, badge: false, forge: [], affixes: [{ key: 'multi', s: 1, at: 3 }, { key: 'orbit', s: 1, at: 6 }, { key: 'chain', s: 2, at: 9 }],
    visual: v, name: '教学铁剑', comment: '天工阁入门之剑，朴实无华，却也陪你走过第一夜。', serial: '天工·入门', status: 'ACTIVE', revision: 0, tutorial: true };
}
const activeAffixes = w => w.affixes.filter(a => w.level >= a.at);
function forgeBonus(w) { return w.forge.reduce((a, b) => a + b, 0); }
function weaponMul(w) { return RARITY[w.rarity].mult * (1 + forgeBonus(w)) * (w.crack ? CFG.crackMul : 1); }
function certOf(w) {
  return { serial: w.serial, name: w.name, rarity: RARITY[w.rarity].n + '品', rarityKey: RARITY[w.rarity].key, rarityIdx: w.rarity, element: ELEM[w.element].n,
    affixes: w.affixes.map(a => ({ name: AFFIX[a.key].n, key: a.key, strength: a.s, unlockAt: a.at ? '+' + a.at : '出厂' })),
    visual: { 剑身: NAME.bladeN[w.visual.blade], 剑格: NAME.guardN[w.visual.guard], 剑柄: NAME.hiltN[w.visual.hilt], 纹样: NAME.patN[w.visual.pattern], 主色: NAME.palN[w.visual.palette] + '·' + ['浅', '正', '深'][w.visual.shade], 光效: NAME.glowN[w.visual.glow], 长度: +w.visual.len.toFixed(3), 宽度: +w.visual.wid.toFixed(4), 弧度: +w.visual.curve.toFixed(3) },
    visualRaw: w.visual, genomeSeed: w.genomeSeed, genomeHash: w.genomeHash, rulesVersion: RULES_VERSION, playerId: ARCH.playerId, comment: w.comment, createdAt: w.createdAt || new Date().toISOString(), bestLevel: w.level };
}
function weaponFromCert(c) { return { weaponId: 'cert', genomeHash: c.genomeHash, rarity: c.rarityIdx, element: ELEM_KEYS.find(k => ELEM[k].n === c.element) || 'none', level: c.bestLevel || 0, crack: false, badge: !!c.badge, forge: [], affixes: [], visual: c.visualRaw, name: c.name, serial: c.serial }; }
function updateCertBest(w) { const c = ARCH.certificates.find(x => x.genomeHash === w.genomeHash); if (c) { c.bestLevel = Math.max(c.bestLevel || 0, w.level); if (w.badge) c.badge = true; saveArch(); } }

/* ---------------- 颜色 ---------------- */
function palColor(v) { const c = new THREE.Color(NAME.pal[v.palette]); const hsl = {}; c.getHSL(hsl); c.setHSL((hsl.h + v.hue + 1) % 1, clamp(hsl.s, 0, 1), clamp(hsl.l + [0.12, 0, -0.14][v.shade], 0.08, 0.92)); return c; }
function patColor(w) { return palColor(w.visual).lerp(new THREE.Color(RARITY[w.rarity].acc), 0.45); }

/* ---------------- 参数化剑身几何 ---------------- */
function bladeProfile(v, t, rough) {
  const W = v.wid, tip = (s) => t < s ? 1 : Math.pow(Math.max(0, 1 - (t - s) / (1 - s)), 0.85);
  let w, x = 0;
  switch (v.blade) {
    case 0: w = W * (1 - 0.18 * t) * tip(0.86); break;
    case 1: w = W * (0.72 + 0.48 * Math.sin(Math.PI * Math.min(1, t * 1.05) * 0.85)) * tip(0.8); break;
    case 2: w = W * 1.45 * (1 - 0.1 * t) * tip(0.93); break;
    case 3: w = W * 1.05 * tip(0.84); x = v.curve * t * t * 0.2; break;
    case 4: w = W * (0.95 + 0.2 * Math.sin(t * Math.PI * 7)) * tip(0.86); break;
    default: w = W * 0.62 * tip(0.8);
  }
  if (rough) w *= 1 - 0.16 * Math.max(0, Math.sin(t * 41 + v.phase * 3) - 0.55) * 2.2;
  return { w, x, th: W * 0.2 * (1 - 0.55 * t) + 0.004 };
}
function bladeGeo(v, t0 = 0, t1 = 1, rough = false, scaleW = 1) {
  const L = v.len * (v.blade === 5 ? 1.12 : 1), n = 26, pos = [], uv = [];
  const secs = [];
  for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; const p = bladeProfile(v, t, rough); const w = p.w * scaleW, th = p.th * scaleW, y = t * L;
    secs.push([[p.x - w, y, 0, 0, t], [p.x, y, th, 0.5, t], [p.x + w, y, 0, 1, t], [p.x, y, -th, 0.5, t]]); }
  const push = a => { pos.push(a[0], a[1], a[2]); uv.push(a[3], a[4]); };
  for (let i = 0; i < n; i++) { const A = secs[i], B = secs[i + 1];
    for (let k = 0; k < 4; k++) { const a0 = A[k], a1 = A[(k + 1) % 4], b0 = B[k], b1 = B[(k + 1) % 4]; push(a0); push(b0); push(a1); push(a1); push(b0); push(b1); } }
  const capTri = (S, flip) => { const c = [S[0][0] * 0 + (S[0][0] + S[2][0]) / 2, S[0][1], 0, 0.5, S[0][4]]; for (let k = 0; k < 4; k++) { const a = S[k], b = S[(k + 1) % 4]; if (flip) { push(c); push(b); push(a); } else { push(c); push(a); push(b); } } };
  capTri(secs[0], false); if (t1 < 0.999) capTri(secs[n], true);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
/* 剑身材质：纹样发光 + 光效 + 边缘光 + 溶解 + 裂纹 + 渡劫徽记 */
function bladeMaterial(w, stage) {
  const R = RARITY[w.rarity], base = new THREE.Color(R.base);
  if (stage === 0 && w.rarity <= 1) base.lerp(new THREE.Color(0x6a4a34), 0.45);
  const glass = w.rarity === 6;
  const m = new THREE.MeshPhongMaterial({ color: base, specular: new THREE.Color(glass ? 0xffffff : 0x9aa4b0), shininess: stage === 0 && w.rarity <= 1 ? 12 : glass ? 140 : 70, emissive: 0x000000, emissiveMap: TEX.patterns[w.visual.pattern], transparent: glass, opacity: glass ? 0.85 : 1, side: THREE.DoubleSide });
  const U = { uT: UTIME, uPatCol: { value: patColor(w) }, uPatStr: { value: stage === 0 ? R.patStr * (w.rarity <= 1 ? 0.12 : 0.5) : R.patStr * (0.6 + stage * 0.25) }, uFx: { value: w.visual.glow }, uPhase: { value: w.visual.phase }, uOff: { value: w.visual.patOff },
    uRim: { value: new THREE.Color(R.hex) }, uRimStr: { value: 0.25 + w.rarity * 0.12 + stage * 0.15 }, uDis: { value: 0 }, uDisCol: { value: new THREE.Color(R.hex) }, uCrack: { value: w.crack ? 1 : 0 }, uBadge: { value: w.badge ? 1 : 0 }, uGlass: { value: glass ? 1 : 0 } };
  m.userData.U = U;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform float uT,uPatStr,uFx,uPhase,uOff,uRimStr,uDis,uCrack,uBadge,uGlass; uniform vec3 uPatCol,uRim,uDisCol;\nfloat bh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bh(i),bh(i+vec2(1,0)),f.x),mix(bh(i+vec2(0,1)),bh(i+vec2(1,1)),f.x),f.y);}\n' + sh.fragmentShader;
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', [
      'float dn = bn(vUv*vec2(9.,34.));',
      'if(dn < uDis) discard;',
      'float pm = texture2D(emissiveMap, vec2(vUv.x, fract(vUv.y + uOff))).r;',
      'float fx = 1.0;',
      'if(uFx<0.5) fx = 0.6+0.4*sin(uT*2.4+uPhase);',
      'else if(uFx<1.5) fx = 0.55 + 1.4*pow(0.5+0.5*sin((vUv.y*5.0 - uT*1.4 + uPhase)*3.1416), 6.0);',
      'else if(uFx<2.5) fx = 0.7 + 1.3*step(0.9, bh(vec2(floor(uT*14.), floor(vUv.y*6.))));',
      'else if(uFx<3.5) fx = 0.75 + 0.5*sin(vUv.y*24.0 - uT*6.0 + uPhase);',
      'else if(uFx<4.5) fx = 0.75 + 0.35*bn(vUv*vec2(3.,12.) + vec2(0., uT*0.6));',
      'else fx = 0.7 + 1.6*pow(bh(floor(vUv*vec2(6.,46.)) + floor(uT*3.0)), 12.0);',
      'totalEmissiveRadiance = uPatCol * pm * fx * uPatStr;',
      'float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.5);',
      'totalEmissiveRadiance += uRim * rim * uRimStr;',
      'if(uGlass>0.5){ totalEmissiveRadiance += vec3(0.5+0.5*sin(vUv.y*12.+uT), 0.5+0.5*sin(vUv.y*12.+uT+2.1), 0.5+0.5*sin(vUv.y*12.+uT+4.2))*(rim*1.2+0.18); }',
      'if(uCrack>0.5){ float cr = smoothstep(0.93,0.99, 1.0-abs(sin(vUv.y*31.0 + bn(vUv*vec2(4.,20.))*5.0 + vUv.x*6.0))); diffuseColor.rgb *= 1.0 - cr*0.85; totalEmissiveRadiance += vec3(1.0,0.25,0.1)*cr*0.8; }',
      'if(uBadge>0.5){ float ar = step(0.965, abs(sin(vUv.y*48.0 + uT*7.0 + sin(vUv.x*25.0+uT*3.)*2.5))); totalEmissiveRadiance += mix(vec3(1.,.8,.3), vec3(.75,.45,1.), 0.5+0.5*sin(uT*5.+vUv.y*9.)) * ar * 1.6; }',
      'if(uDis>0.001){ float e = smoothstep(uDis+0.08, uDis, dn); totalEmissiveRadiance += uDisCol*e*3.0; }'].join('\n'));
  };
  m.customProgramCacheKey = () => 'blade';
  return m;
}

/* ---------------- 剑格 / 剑柄 ---------------- */
function guardParts(v, stage) {
  const parts = [], W = v.wid, s = stage >= 2 ? 1.35 : 1;
  const P = (geo, m) => parts.push({ geo, m });
  switch (v.guard) {
    case 0: P(new THREE.BoxGeometry(W * 5.2 * s, 0.06, 0.11)); break;
    case 1: P(new THREE.BoxGeometry(W * 3 * s, 0.06, 0.1)); for (const k of [-1, 1]) P(new THREE.TorusGeometry(0.055 * s, 0.02, 6, 12), MX(k * W * 1.9 * s, 0.03, 0, 0, 0, 0)); break;
    case 2: P(new THREE.TorusGeometry(0.15 * s, 0.024, 6, 18, Math.PI), MX(0, 0.12 * s, 0, 0, 0, Math.PI)); P(new THREE.BoxGeometry(0.08, 0.06, 0.1)); break;
    case 3: P(new THREE.BoxGeometry(0.24 * s, 0.09, 0.11)); for (const k of [-1, 1]) P(new THREE.ConeGeometry(0.035, 0.12 * s, 6), MX(k * 0.17 * s, 0, 0, 0, 0, -k * Math.PI / 2)); P(new THREE.SphereGeometry(0.045, 8, 6), MX(0, 0, 0.055, 0, 0, 0, 1, 1, 0.6)); break;
    case 4: P(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 8)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P(new THREE.ConeGeometry(0.035, 0.12 * s, 5), MX(Math.cos(a) * 0.06 * s, 0.03, Math.sin(a) * 0.06 * s, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9)); } break;
    default: P(new THREE.CylinderGeometry(0.11 * s, 0.11 * s, 0.03, 20)); P(new THREE.TorusGeometry(0.11 * s, 0.014, 6, 24), MX(0, 0, 0, Math.PI / 2, 0, 0));
  }
  return parts;
}
function hiltParts(v, stage) {
  const parts = [], HL = 0.26; const P = (geo, m, c) => parts.push({ geo, m, c });
  if (stage === 0) { P(new THREE.CylinderGeometry(0.026, 0.024, HL, 8), MX(0, -HL / 2, 0), 'cloth'); for (let i = 0; i < 4; i++) P(new THREE.TorusGeometry(0.027, 0.006, 4, 10), MX(0, -0.04 - i * 0.06, 0, Math.PI / 2, 0.3 * i, 0.2), 'clothD'); P(new THREE.SphereGeometry(0.03, 8, 6), MX(0, -HL - 0.01, 0), 'metal'); return parts; }
  switch (v.hilt) {
    case 0: P(new THREE.CylinderGeometry(0.022, 0.022, HL, 8), MX(0, -HL / 2, 0), 'dark'); for (let i = 0; i < 7; i++) P(new THREE.TorusGeometry(0.023, 0.005, 4, 10), MX(0, -0.025 - i * 0.034, 0, Math.PI / 2, 0, 0.4), 'cord'); P(new THREE.TorusGeometry(0.03, 0.008, 6, 12), MX(0, -HL - 0.03, 0), 'metal'); break;
    case 1: P(new THREE.CylinderGeometry(0.02, 0.027, HL, 8), MX(0, -HL / 2, 0), 'wood'); P(new THREE.SphereGeometry(0.034, 8, 6), MX(0, -HL - 0.01, 0, 0, 0, 0, 1, 0.8, 1), 'metal'); break;
    case 2: for (let i = 0; i < 3; i++) { P(new THREE.CylinderGeometry(0.024, 0.024, 0.07, 8), MX(0, -0.045 - i * 0.085, 0), 'jade'); P(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 8), MX(0, -0.088 - i * 0.085, 0), 'metal'); } P(new THREE.OctahedronGeometry(0.035), MX(0, -HL - 0.02, 0), 'jade'); break;
    default: for (let i = 0; i < 6; i++) P(new THREE.BoxGeometry(0.04, 0.045, 0.04), MX(0, -0.025 - i * 0.042, 0, 0, i * 0.35, 0), 'dark'); P(new THREE.ConeGeometry(0.03, 0.07, 6), MX(0, -HL - 0.03, 0, Math.PI, 0, 0), 'metal');
  }
  return parts;
}
const HILT_COL = { cloth: 0x7a5a3a, clothD: 0x4a3424, dark: 0x1e1a1a, cord: 0x8a1e1e, wood: 0x5a3a22, jade: 0x5fcf9a, metal: 0xb89a5a };

/* ---------------- 完整神兵模型（阁内 / 预览） ---------------- */
function buildSword(w, o = {}) {
  const stage = o.stage != null ? o.stage : stageOf(w.level), v = w.visual, g = new THREE.Group(), R = RARITY[w.rarity];
  const pc = palColor(v), pat = patColor(w);
  const bm = bladeMaterial(w, stage); g.userData.bladeMat = bm; g.userData.stage = stage;
  const gm = TM(pc.clone().multiplyScalar(stage === 0 ? 0.55 : 0.9).getHex(), { emissive: stage >= 2 ? pat.clone().multiplyScalar(0.25) : new THREE.Color(0) });
  const blades = new THREE.Group(); g.add(blades); g.userData.blades = blades;
  if (stage >= 2) { // 化形：分段悬浮
    const segs = [[0, 0.34], [0.38, 0.68], [0.72, 1]];
    segs.forEach((s, i) => { const m = new THREE.Mesh(bladeGeo(v, s[0], s[1], false), bm); m.position.y = 0.05; m.userData.seg = i; blades.add(m); });
  } else { const m = new THREE.Mesh(bladeGeo(v, 0, 1, stage === 0), bm); m.position.y = 0.04; blades.add(m); }
  const guard = new THREE.Group(); guardParts(v, stage).forEach(p => { const m = new THREE.Mesh(p.geo, gm); if (p.m) m.applyMatrix4(p.m); guard.add(m); }); g.add(guard); g.userData.guard = guard;
  hiltParts(v, stage).forEach(p => { const m = new THREE.Mesh(p.geo, p.c === 'metal' ? gm : TM(HILT_COL[p.c])); if (p.m) m.applyMatrix4(p.m); g.add(m); });
  if (stage >= 1) { const tas = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.2, 5), TM(0xb3241a)); tas.position.set(0, -0.42, 0); tas.rotation.z = 0.15; g.add(tas); g.userData.tassel = tas; }
  outlineAll(g, 0.008, m => m.material === bm);
  if (stage >= 2) { // 灵核 + 剑气
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 1), ADD(pat.getHex())); core.position.y = 0.02; core.position.z = 0.07; g.add(core);
    const cs = glowSprite(pat.getHex(), 0.4, 0.9); core.add(cs); g.userData.core = core;
    const aura = new THREE.Mesh(bladeGeo(v, 0, 1, false, 2.2), new THREE.MeshBasicMaterial({ color: pat, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false })); aura.position.y = 0.04; g.add(aura); g.userData.aura = aura;
    for (const k of [-1, 1]) { const wing = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.22, 4), ADD(pat.getHex(), { opacity: 0.8 })); wing.position.set(k * 0.15, 0.08, 0); wing.rotation.z = -k * 0.6; g.add(wing); }
  }
  if (stage >= 3) { // 入道：八卦剑轮 + 幻影副剑 + 五行法环
    const wheel = new THREE.Group(); wheel.position.set(0, v.len * 0.45, -0.22);
    const disk = new THREE.Mesh(SHARED.plane, new THREE.MeshBasicMaterial({ map: TEX.array, color: pat, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); disk.scale.set(1.3, 1.3, 1); wheel.add(disk);
    const mini = bladeGeo(v, 0, 1, false, 0.8); const mm = new THREE.MeshBasicMaterial({ color: pat.clone().lerp(new THREE.Color(0xffffff), 0.4), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const b = new THREE.Mesh(mini, mm); b.scale.setScalar(0.32); b.position.set(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0); b.rotation.z = a - Math.PI / 2; wheel.add(b); }
    g.add(wheel); g.userData.wheel = wheel;
    const ph = new THREE.MeshBasicMaterial({ color: pat, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const k of [-1, 1]) { const p = new THREE.Mesh(bladeGeo(v, 0, 1), ph); p.position.set(k * 0.26, 0.1, -0.05); p.rotation.z = -k * 0.12; p.scale.setScalar(0.85); g.add(p); (g.userData.phantoms = g.userData.phantoms || []).push(p); }
    const ringG = new THREE.TorusGeometry(0.3, 0.012, 6, 60); const cols = [0xf2c94c, 0x6fdc8c, 0x56ccf2, 0xff6b4a, 0xc89a5a], ca = [];
    const pc2 = ringG.attributes.position; for (let i = 0; i < pc2.count; i++) { const a = Math.atan2(pc2.getY(i), pc2.getX(i)); const c = new THREE.Color(cols[Math.floor(((a + Math.PI) / (Math.PI * 2)) * 5) % 5]); ca.push(c.r, c.g, c.b); }
    ringG.setAttribute('color', new THREE.Float32BufferAttribute(ca, 3));
    const ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); ring.rotation.x = Math.PI / 2; ring.position.y = -0.05; g.add(ring); g.userData.ering = ring;
  }
  g.userData.update = (t) => {
    if (g.userData.blades) g.userData.blades.children.forEach(m => { if (m.userData.seg != null) m.position.y = 0.05 + m.userData.seg * 0.025 + Math.sin(t * 2.5 + m.userData.seg * 1.3) * 0.012; });
    if (g.userData.core) { g.userData.core.rotation.y = t * 2; g.userData.core.scale.setScalar(1 + Math.sin(t * 4) * 0.12); }
    if (g.userData.wheel) g.userData.wheel.rotation.z = t * 0.8;
    if (g.userData.ering) g.userData.ering.rotation.z = -t * 1.2;
    if (g.userData.phantoms) g.userData.phantoms.forEach((p, i) => { p.material.opacity = 0.2 + 0.12 * Math.sin(t * 3 + i * 3); });
    if (g.userData.tassel) g.userData.tassel.rotation.z = 0.15 + Math.sin(t * 2.2) * 0.12;
  };
  g.userData.dispose = () => g.traverse(o2 => { if (o2.geometry && !o2.geometry.userData.shared) o2.geometry.dispose(); });
  return g;
}
/* 战斗用轻量剑（合并几何 + 顶点色，用于实例化） */
function liteSwordGeo(w) {
  const stage = stageOf(w.level), v = w.visual, R = RARITY[w.rarity];
  const bc = new THREE.Color(R.base).lerp(patColor(w), 0.35 + stage * 0.12).lerp(new THREE.Color(0xffffff), 0.5), gc = palColor(v).lerp(new THREE.Color(0xffffff), 0.2), parts = [];
  if (stage >= 2) [[0, 0.34], [0.38, 0.68], [0.72, 1]].forEach(s => parts.push({ geo: bladeGeo(v, s[0], s[1], false, 1.25), m: MX(0, 0.04), c: bc.getHex() }));
  else parts.push({ geo: bladeGeo(v, 0, 1, stage === 0, 1.25), m: MX(0, 0.04), c: bc.getHex() });
  guardParts(v, stage).forEach(p => parts.push({ geo: p.geo, m: p.m, c: gc.getHex() }));
  hiltParts(v, stage).forEach(p => parts.push({ geo: p.geo, m: p.m, c: p.c === 'metal' ? gc.getHex() : HILT_COL[p.c] }));
  const g = mergeParts(parts); g.translate(0, -0.35, 0); g.rotateX(Math.PI / 2); // 剑尖朝 +z
  return g;
}

/* ---------------- 证书图片 ---------------- */
function certificatePNG(w, cert) {
  const cv = document.createElement('canvas'); cv.width = 900; cv.height = 1240; const x = cv.getContext('2d');
  x.fillStyle = '#efe4cc'; x.fillRect(0, 0, 900, 1240); const r = mulberry32(7);
  for (let i = 0; i < 3000; i++) { x.fillStyle = 'rgba(120,90,50,' + r() * 0.06 + ')'; x.fillRect(r() * 900, r() * 1240, 2, 2); }
  x.strokeStyle = '#6b4a24'; x.lineWidth = 6; x.strokeRect(30, 30, 840, 1180); x.lineWidth = 2; x.strokeRect(46, 46, 808, 1148);
  const K = 'STKaiti, KaiTi, "Kaiti SC", serif'; x.textAlign = 'center'; x.fillStyle = '#2a1c10';
  x.font = 'bold 58px ' + K; x.fillText('天 工 剑 灵 证 书', 450, 130);
  x.font = '24px ' + K; x.fillStyle = '#6b4a24'; x.fillText(cert.serial + ' · ' + RULES_VERSION, 450, 172);
  const g = x.createRadialGradient(300, 520, 20, 300, 520, 300); g.addColorStop(0, '#2b2418'); g.addColorStop(1, '#0c0b09'); x.fillStyle = g; x.fillRect(90, 210, 420, 620);
  const sw = buildSword(w); pvDraw(sw, null, 420, 620, { pw: 420, ph: 620, rotZ: 0, rotY: 0.5, pad: 1.1 }); x.drawImage(PV.cv, 90, 210, 420, 620); sw.userData.dispose();
  x.textAlign = 'left'; x.fillStyle = RARITY[w.rarity].css === '#c9cdd1' ? '#555' : '#2a1c10';
  x.font = 'bold 46px ' + K; const nm = cert.name; x.save(); x.translate(560, 250); for (let i = 0; i < nm.length; i++) x.fillText(nm[i], 0, i * 52); x.restore();
  x.font = '26px ' + K; x.fillStyle = '#4a3418';
  const lines = [cert.rarity + ' · 五行' + cert.element, ...Object.entries(cert.visual).slice(0, 6).map(([k, v]) => k + '：' + v)];
  lines.forEach((l, i) => x.fillText(l, 640, 260 + i * 42));
  x.fillText('词条：', 640, 560); cert.affixes.forEach((a, i) => x.fillText(a.name + ' ' + ROMAN[a.strength] + '（' + a.unlockAt + '）', 650, 600 + i * 36));
  x.font = '24px ' + K; x.fillStyle = '#3a2810'; wrapText(x, '鉴宝师评语：' + cert.comment, 90, 900, 720, 34);
  x.font = '16px monospace'; x.fillStyle = '#6b4a24'; x.fillText('genomeHash', 90, 1010); x.fillText(cert.genomeHash.slice(0, 32), 90, 1034); x.fillText(cert.genomeHash.slice(32), 90, 1056);
  x.fillText('genomeSeed ' + cert.genomeSeed, 90, 1086); x.fillText('player ' + cert.playerId + ' · ' + cert.createdAt, 90, 1110);
  x.save(); x.translate(730, 1060); x.rotate(-0.12); x.strokeStyle = '#c0301c'; x.lineWidth = 6; x.strokeRect(-70, -70, 140, 140); x.fillStyle = '#c0301c'; x.font = 'bold 44px ' + K; x.textAlign = 'center'; x.fillText('天工', 0, -10); x.fillText('之印', 0, 44); x.restore();
  return cv;
}
function wrapText(x, t, px, py, maxW, lh) { let line = ''; for (const ch of t) { if (x.measureText(line + ch).width > maxW) { x.fillText(line, px, py); line = ch; py += lh; } else line += ch; } x.fillText(line, px, py); }
function download(name, data, isUrl) { const a = document.createElement('a'); a.download = name; a.href = isUrl ? data : URL.createObjectURL(new Blob([data], { type: 'application/json' })); document.body.appendChild(a); a.click(); a.remove(); }