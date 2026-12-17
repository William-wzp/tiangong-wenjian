# 天工问剑 · 3D 昼夜肉鸽 Demo

> 白天拾荒，万剑阁请剑锻剑，夜晚渡劫割草。每一把神兵，独一无二。

国风重彩水墨 + 暗黑武侠的 3D 肉鸽（roguelite）。纯网页实现（three.js），**无需安装、无需构建，双击 `index.html` 就能玩**。当前是黑客松演示版（V3 PRD 的 P0 范围），欢迎一起迭代。

**▶ [在线试玩：https://william-wzp.github.io/tiangong-wenjian/](https://william-wzp.github.io/tiangong-wenjian/)**（推荐 Chrome / Edge 桌面浏览器，首次点击页面后出声）

| | |
|:--:|:--:|
| ![标题画面](docs/screenshots/01_title.jpg) | ![仙品请剑](docs/screenshots/02_draw_xian.jpg) |
| ![剑灵结果卡](docs/screenshots/03_sword_card.jpg) | ![万剑阁内景](docs/screenshots/04_pavilion.jpg) |
| ![白天拾荒](docs/screenshots/05_day.jpg) | ![夜战](docs/screenshots/06_night.jpg) |
| ![灵根三选一](docs/screenshots/07_roots.jpg) | ![第三夜首领战](docs/screenshots/08_boss.jpg) |

截图由程序在真实运行的游戏中自动截取，美术目前全部为程序生成（替换方式见下文「美术怎么替换」）。

## 一局怎么玩

```
开局 150 灵石 + 教学铁剑
  → 白天（100s）出阁拾灵石、挖埋藏点、爬树观察      ※ 拾得越多，警戒度越高，夜里怪潮越大
  → 入阁：万剑台请剑（抽神兵）、天工炉锻造、剑架熔炼与试剑
  → 黄昏（20s）钟鸣，点灯备战
  → 夜战（80s）飞剑自动索敌割草，升级三选一灵根      ※ 每夜最多入阁 2 次，每次 20s
  → 天劫（40s）封阁，天雷点名，精英 / 首领降临
  → 黎明：渡过则境界突破，警戒度衰减 50%
  → 3 个昼夜；第 3 夜击杀「无头将军」即飞升通关
```

核心卖点：每把神兵由 128 位基因种子经 SHA-256 得到唯一的 `genomeHash`，外观、名称、词条全部由哈希确定性派生，同一哈希永远得到同一把剑，并可导出「剑灵证书」（PNG / JSON）。

## 快速开始

```bash
git clone https://github.com/William-wzp/tiangong-wenjian.git
cd tiangong-wenjian
open index.html          # macOS；Windows 直接双击 index.html 即可
```

- 推荐 Chrome / Edge 桌面浏览器，键鼠操作，不支持手机。
- 首次点击页面后才会有声音（浏览器限制）。音效与音乐都是 WebAudio 实时合成，没有音频文件。
- 想用本地服务器（替换美术贴图时需要，见下文）：

```bash
python3 -m http.server 8000     # 然后访问 http://localhost:8000
```

### 打成单文件 HTML（方便转发）

```bash
python3 tools/build_single.py   # 输出 dist/天工问剑_Demo.html（约 0.9MB，无外部依赖）
```

## 操作

| 按键 | 作用 |
|---|---|
| `W` `A` `S` `D` / 方向键 | 移动（飞剑自动索敌） |
| `F` | 阁门 3 米内入阁 |
| `H` | 任意位置咏唱 3 秒回阁（移动或受击会打断） |
| `E` | 挖掘埋藏点（按住，金色窗口内再按精挖）/ 爬树 / 拾灯油 |
| `Esc` | 暂停与设置；阁内为出阁 |
| 滚轮 | 缩放镜头 |
| 长按 `Space` | 跳过请剑 / 锻造演出（结果不变） |

### 路演快捷键（仅链接带 `?debug=1` 时有效）

打开 `index.html?debug=1`：

| 按键 | 作用 |
|---|---|
| `N` | 跳到下一阶段 |
| `M` | 灵石 +500 |
| `J` | 陨铁 +5、灵核 +2、残胚 +1 |
| `U` | 立即升级 |
| `K` | 清场（小怪） |
| `G` | 无敌开关 |
| `B` | 直达终夜首领战 |
| `R` / `Y` | 境界 +1 / 主剑 +1 级 |
| `Shift+1`~`7` | 指定下一次请剑的品级（凡→仙），用来演示六级演出 |

浏览器控制台里还有 `window.__TGWJ` 调试入口（局状态、玩家、直接调用 `doDraw` / `doForge` 等）。

## 目录结构

```
index.html            页面骨架 + 全部 UI 样式
js/
  00_core.js          规则配置表 CFG、SHA-256、存档（localStorage）、WebAudio 音效与音乐、输入
  01_render.js        渲染器与后处理（径向模糊/色差/水墨）、卡通材质+描边、程序贴图、粒子、闪电/预警/伤害数字
  02_spirit.js        品级与概率、剑灵基因 genomeHash、名称词条模板、参数化剑身几何与 shader、证书导出
  03_world.js         青竹残寺地形、竹林/草丛实例化、万剑阁外观、拾取物、昼夜光照与天空
  04_actors.js        主角、鉴宝师/铸剑师、6 种小怪（实例化）、镇墓石卫、无头将军
  05_combat.js        玩家状态、敌人 AI、飞剑、金水火灵根、三个双融合 + 三融合、词条效果、升级三选一
  06_pavilion.js      万剑阁室内场景、请剑六级演出、锻造五类演出、试剑、熔炼、阁内界面
  07_game.js          局状态、昼夜时钟与境界节点、刷怪、入阁规则、HUD、菜单、调试快捷键、主循环
lib/three.min.js      three.js r128（本地副本，保证 file:// 可直接打开）
assets/manifest.js    美术替换登记表（见下文）
docs/                 PRD 与美术清单
tools/build_single.py 打包成单文件 HTML
docs/screenshots/      README 用的游戏截图
```

模块按文件名顺序加载，靠全局变量互相引用（没有打包器）。新增文件请在 `index.html` 末尾按依赖顺序加 `<script>`。

## 改数值去哪里

**所有规则数值集中在 `js/00_core.js` 顶部的 `CFG`**：阶段时长、入阁次数与时限、请剑价格与保底、锻造费用与渡劫概率、境界锻造上限、怪潮倍率、首领血量等。概率表在 `js/02_spirit.js` 的 `RARITY`，灵根与融合在 `js/05_combat.js`。数值都只是 PRD 的建议初值，**尚未经过真人试玩**，欢迎调。

## 美术怎么替换（目前全部是程序生成）

游戏里所有模型、贴图、特效都是代码画的。想换成自己的图：

1. 看 `docs/天工问剑_美术清单.xlsx`：73 项，每项有文件名、尺寸、是否透明背景、中英文生图提示词；建议顺序：法阵 `tex_array` → 7 张品级书法字 `ui_rarity_*` → 8 张剑身纹样 `wp_pattern_*` → 标题背景与 Logo。
2. 把 PNG 按清单文件名放进 `assets/`。
3. 在 `assets/manifest.js` 里登记文件名（不含 `.png`）：
   ```js
   window.ASSET_MANIFEST = ['tex_array', 'ui_rarity_6', 'wp_pattern_01'];
   ```
4. 刷新页面即生效；没登记的继续用程序生成的美术，不会报错。

注意：UI 类（标题背景、Logo、书法字、印章）本地双击打开也生效；**贴图、纹样、角色立绘因为浏览器安全限制，需要通过 http 访问**（用上面的 `python3 -m http.server`）。单文件版（`tools/build_single.py`）不会打包 `assets/` 里的 PNG。

## 协作约定

- `main` 分支保持随时可玩。每人一个功能一个分支（如 `feat/xxx`、`fix/xxx`、`art/xxx`），改完提 Pull Request，合并前至少自己完整打一局。
- 提交信息用中文或英文都行，写清「改了什么、为什么」。
- 改规则数值请在 PR 里说明动机；改玩法请先对照 `docs/天工问剑_V3_PRD.docx`，有出入先在 Issue 里讨论。
- 大图（>1MB）先压缩再提交，别把生成的单文件 HTML 和 `.DS_Store` 提交进来（已在 `.gitignore`）。
- 验证方式：用浏览器打开后，把控制台调到无红色报错；动过演出、战斗的改动，用 `?debug=1` 跑一遍六级请剑、锻造到 +9、第 3 夜首领战。

## 已知问题与待办

**已知问题**
- 数值与手感（怪物强度、经济、升级节奏）未经真人试玩，需要调参。
- 角色是简单的低多边形模型，等待美术替换；`ch_*` 立绘替换后会变成面向镜头的纸片，失去肢体动画。
- 声音为程序合成，较简陋。
- 不支持手机 / 触屏 / 手柄。

**P1 待办（来自 PRD）**
- 木 / 土灵根及其余融合配方、更多角色与地图
- 无尽夜、备用剑「共鸣」被动、符阵（箭塔 / 荆棘替代）
- 锻造 +12 / +15 终态外观、五连请剑
- AI 润色名称评语（结构化 JSON、本地兜底、API Key 放服务端）、服务端证书签名
- 链上证明（预留接口，面向境内上线前须单独法务评审）

## 版权与授权

代码以 [MIT 协议](LICENSE) 开源（署名 `William-wzp`，见仓库根目录 `LICENSE`）。`lib/three.min.js` 为 three.js（MIT 协议）。游戏内目前没有第三方美术素材；之后放进来的 AI 生成图，请先确认所用平台的使用条款。
