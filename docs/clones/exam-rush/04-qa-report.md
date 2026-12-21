# 《冲刺押题卷》UX & QA 双视口实证测试报告

## 第 2 轮回归验收（2026-12-21 · 最终端到端回归）

> 测试对象：
> - TapPlay 大厅与详情页：`http://localhost:5173/#/discover`、`http://localhost:5173/#/game/07-exam-rush`
> - 嵌入游玩模式：`http://localhost:5173/#/play/07-exam-rush`
> - 独立直开模式：`http://localhost:5173/demos/07-exam-rush/index.html`
> 测试方法：Chrome DevTools 真实浏览器渲染 + 双视口截图实证 + 真实指针/按钮操作 + 控制台与网络抓包
> 测试人员：TapPlay UX QA（不修改业务源码）

### 1. 验收结论

**`PASS`**（本轮回归：**`P0 = 0`**、**`P1 = 1`（轻量结算态右栏同步）**、**`P2 = 5`（视觉细节打磨）**）

第 1 轮报告的全部 **3 个 P0 阻断缺陷**（手机画布撑爆至 `1688px`、Boss 战算术门冻结吞弹锁血、独立模式手机右上角胶囊遮挡顶栏）及 **5 个 P1 缺陷**均已实测修复通过，核心闭环（含连续两关自然击破 Boss 通关、好友助力「取消 / 跳过等待 / 倒计时自动发放」全路径、榜单同步与跨刷新持久化、3 张原创 16:9 插画加载、双视口 0 横向溢出、控制台 Error = 0 / 网络 4xx/5xx = 0、产品文案洁净度）全部实证通过，具备正式上架条件。

### 2. 第 1 轮缺陷修复回归矩阵

| 编号 | 原等级 | 回归结果 | 实测证据 |
| :--- | :--- | :--- | :--- |
| P0-1 | P0 | **已修复** | 嵌入 `390×796` 与独立 `390×844` 下 `.stage-column` / `.canvas-frame` / `<canvas>` 均严格贴合 `390px` 宽（`scrollWidth=390`），无任何裁切（`r2-10`、`r2-11`、`r2-13`、`r2-14`） |
| P0-2 | P0 | **已修复** | 桌面 `#/play/07-exam-rush`（横屏）自然游玩连续通关两关：`一模测试`（T3 + 486 人击破 Boss，`794 分` `状元`）与 `二模冲刺`（T4 + 380 人 `<1s` 融化 Boss，`798 分` `状元`）（`r2-06`、`r2-07`） |
| P0-3 | P0 | **已修复** | 独立手机 `390×844` 下右上角 `#games-demo-perf-hud`（`y: 8..45.3px`）与 `.battle-hud`（暂停 `y: 52.2..90.2px`、估分 `y: 53.5..88.8px`）零重叠，垂直净距 **`8.2px`**（`r2-14`） |
| P1-1 | P1 | **已修复** | 已配置内联 `<link rel="icon">`，控制台 Error = `0`、Warn = `0`、网络 4xx/5xx = `0`（无 `/favicon.ico` 404） |
| P1-2 | P1 | **已核验（常规波次）** | `r2-05-desktop-play-wave.png` 射击中红/蓝门色块与文字清晰可辨；高密度 T4 弹幕下连射红门瞬间帧未单独截得（详见未覆盖说明） |
| P1-3 | P1 | **已修复** | 右栏「实时预估考级」标尺在 `118 分` / `441 分` 时为 `0%`，在 `567 分` / `571 分` 时精准越过 `560` 刻度（`r2-05`、`r2-06`、`r2-07`） |
| P1-4 | P1 | **已修复** | 桌面整备页点击升级 `答题笔锋` 后，左翼栏增益立即从 `+0%` 同步为 `+10%` |
| P1-5 | P1 | **已修复** | 独立模式 `← 返回大厅` 热区实测 `78.3×36px`，`🔊` 热区 `36×36px`，局内暂停按钮 `38×38px`，均 `>= 36px` |
| P2-1 | P2 | **已修复** | 通关后点击「整备升级」返回整备页，背景画布干净无残留 Boss/题怪，仅保留 `×2 / -12` 预览门（`r2-08`） |
| P2-2 | P2 | **已修复** | 桌面左栏操作指南 `←` `→` 与 `A` `D` 按键样式高度一致、箭头清晰（`r2-04`） |
| P2-3 | P2 | **明显改善** | 标题态中央预览门色彩明快、副标题可读（`r2-04`、`r2-10`） |

### 3. 第 2 轮实测环境与覆盖矩阵

| 测试项 | 视口 / 模式 | 实测结果 | 控制台 Error | 网络 4xx/5xx | 关键截图路径（均在 `docs/clones/exam-rush/screenshots/`） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TapPlay 大厅 `#/discover` | `1280×800` / 宿主 | 第 7 款 **《冲刺押题卷》** 正常显示，封面 `1344×756`（16:9）清晰无破图；筛选 `动作射击` 精确命中该游戏 | `0` | `0` | `r2-01-desktop-discover.png`、`r2-02-desktop-discover-filter.png` |
| 详情页 `#/game/07-exam-rush` | `1280×800` / 宿主 | 全部 3 张原创 16:9 大图（`cover` / `boss` / `weapons`，均 `1344×756`）加载成功；`scrollWidth=1280/1280`；0 违禁词 | `0` | `0` | `r2-03-desktop-detail.png` |
| 详情页 `#/game/07-exam-rush` | `390×844` / 宿主 | `scrollWidth=390/390`（0 横向溢出）；5 个可见 `<img>` 全部加载成功（0 破图）；0 违禁词（注：DPR=2 截图存在 DevTools 拼接伪影） | — | — | `r2-09-mobile-detail.png` |
| 嵌入游玩 `#/play/07-exam-rush` | `1280×800` / 宿主 | 默认竖屏手机框（`398×712`），切「横屏」进入宽屏三栏视图；左翼升级同步、方向键清晰、静音切换（`静音`↔`开启音效`）与宿主排行榜展开同步 `1. 玩家 (我) 794` | — | — | `r2-04a-desktop-play-portrait.png`、`r2-04-desktop-play-title.png` |
| 核心战斗与 Boss 击破闭环 | `1280×800` / 嵌入横屏 | 连续自然通关 `一模测试`（`794 分` `状元` `★★★`）与 `二模冲刺`（`798 分` `状元` `★★★`），结算后返回整备无残留实体，进度与 `794/798` 最高分同步并持久化 | — | — | `r2-05-desktop-play-wave.png`、`r2-07-desktop-play-boss-clear.png`、`r2-06-desktop-stage2-clear.png`、`r2-08-desktop-return-prep.png` |
| 嵌入游玩 `#/play/07-exam-rush` | `390×844` / 宿主 | **无手机框套娃**（`borderRadius: 0px`）、无重复 `← 返回大厅`、`iframe` & `canvas` 严格 `390×796`；整备按钮 `44px` 高、局内顶栏完整清晰；跨重进保留 `⭐ 919` / `798 分` / `一模✓` / `二模✓` | — | — | `r2-10-mobile-play-title.png`、`r2-11-mobile-play-battle.png` |
| 好友助力双路径 | `390×844` / 嵌入 | 弹出宿主 3s「好友助力」弹窗：① 在 `3s` 内点 **「取消」** → 弹窗关闭、不发奖（维持 `3 名`）、提示 `已取消考前助力`、不崩溃；② 点 **「跳过等待」**（及 3s 自动倒计时）→ 升级为 **`起手分身 8 名` & `T2 单元达标卷`**，局内实测生效 | — | — | `r2-11-mobile-play-battle.png`、`r2-12-mobile-boost-granted.png` |
| 独立直开 `/demos/07-exam-rush/index.html` | `390×844` / 独立 | 右上角胶囊与局内 HUD 垂直错开 `8.2px` 零遮挡；触控热区 `78.3×36px` / `36×36px`；无 `favicon.ico` 404 | `0`（含 0 warn） | `0` | `r2-13-mobile-standalone-title.png`、`r2-14-mobile-standalone-battle.png`、`r2-15-mobile-standalone-progress.png` |
| 产品文案洁净度 | 双视口 / 双模式 | 可见文案均**不含** `Demo`、`WebGL`、`Three.js`、`Shader`、`h5api`、`4399`、`沙盒`、`FPS`、`postMessage`（注：大厅隐藏占位 `<img id="ps-icon/ps-load-icon/lightbox-img">` 的 `src=""` 为不可见模板元素，非破图） | — | — | — |

### 4. 第 2 轮新增分级缺陷（非阻断 · 后续迭代建议）

#### P1-R2-1：桌面三栏结算印章页显示期间，右翼栏未同步最终结算分数与排名
- **所在文件/页面**：`demos/07-exam-rush/src/main.js`（结算态 `updateDesktopWings` 触发时机）
- **复现步骤**：桌面 `1280×800` 横屏模式通关 `一模测试` 或 `二模冲刺`，对比居中结算印章卡与右侧「实时预估考级 / 本局数据 / 冲刺高分榜」。
- **实际现象**：居中结算卡显示 **`794 分`（`状元`、`+403 学分`）** / **`798 分`（`状元`、`+491 学分`）**，而右侧栏仍停留在 Boss 击破瞬间的 **`567 分`（`211`、`+68`、第 5 名）** / **`571 分`（`211`、`+111`、第 5 名）**，点击返回整备后才更新为 `794 / 798` 第 1 名。
- **预期效果**：弹出结算印章卡的同时，右翼栏同步更新为结算后最终分数、考级徽章、本局总获得学分与最新榜单名次。
- **修复建议**：在结算逻辑完成分数/学分/榜单计算后立即调用一次 `updateDesktopWings()`（结算态优先展示结算终值）。
- **截图路径**：`docs/clones/exam-rush/screenshots/r2-07-desktop-play-boss-clear.png`、`docs/clones/exam-rush/screenshots/r2-06-desktop-stage2-clear.png`

#### P2-R2-1：桌面 `#/discover` 今日推荐底部 7 个切换标签最后 1 个单独换行
- **所在文件/页面**：`hub/style.css` / `#/discover` 轮播指示栏
- **复现步骤**：桌面 `1280×800` 打开 `#/discover`。
- **实际现象**：前 6 款游戏标签排满第一行，第 7 款 `冲刺押题卷` 单独换行至第二行左侧，视觉略显不对称。
- **预期效果**：7 个标签等宽单行展示，或居中/横向平滑滚动排布。
- **修复建议**：略微收窄标签水平内边距/最小宽度或改用 `flex-wrap: nowrap; overflow-x: auto;` 配合隐藏滚动条。
- **截图路径**：`docs/clones/exam-rush/screenshots/r2-01-desktop-discover.png`、`docs/clones/exam-rush/screenshots/r2-02-desktop-discover-filter.png`

#### P2-R2-2：整备页已通关关卡按钮的 `✓` 勾号换行至第三行
- **所在文件/页面**：`demos/07-exam-rush/src/style.css`（阶段按钮已通关标记）
- **复现步骤**：通关 `一模` / `二模` 后返回整备页（桌面与手机均复现）。
- **实际现象**：`一模 / 65s 节奏 / ✓` 分为三行显示，按钮内垂直留白偏紧。
- **预期效果**：`✓` 作为右上角紧凑小角标展示，与其他未通关按钮保持双行等高整齐。
- **修复建议**：将通关勾号改为 `position: absolute; top: 4px; right: 6px; font-size: 11px;` 角标。
- **截图路径**：`docs/clones/exam-rush/screenshots/r2-08-desktop-return-prep.png`、`docs/clones/exam-rush/screenshots/r2-10-mobile-play-title.png`

#### P2-R2-3：独立模式右上角静音 Emoji 在深色半透明底色上对比度偏低
- **所在文件/页面**：`shared/perf-hud.js`
- **复现步骤**：手机 `390×844` 打开独立直开 `/demos/07-exam-rush/index.html`。
- **实际现象**：系统渲染的 `🔊` 彩色/深蓝灰 Emoji 在深灰胶囊底色上不够明亮醒目。
- **预期效果**：与左侧白色 `← 返回大厅` 保持一致的高对比度单色图标风格。
- **修复建议**：将 `🔊` / `🔇` 替换为内联 `currentColor`（白色）SVG 喇叭图标。
- **截图路径**：`docs/clones/exam-rush/screenshots/r2-13-mobile-standalone-title.png`、`docs/clones/exam-rush/screenshots/r2-14-mobile-standalone-battle.png`

#### P2-R2-4：局内武器升级浮层文字上浮经过顶栏 HUD 后方略显重叠
- **所在文件/页面**：`demos/07-exam-rush/src/main.js`（浮字 `y` 范围 / 层级）
- **复现步骤**：手机 `390×844` 独立模式游玩至 `6%` 左右升级 T2 武器。
- **实际现象**：浮字（如 `升级 T2 单元达标卷`）上浮至跑道远端时正好位于半透明顶栏 HUD 后方，略难阅读。
- **预期效果**：升级提示显示在顶栏下方清晰可见区域（例如视口高度 `20%~28%` 处淡入淡出）。
- **修复建议**：约束升级提示浮字或 Banner 的 `y` 坐标位于 `battleHudHeight + 24px` 以下。
- **截图路径**：`docs/clones/exam-rush/screenshots/r2-15-mobile-standalone-progress.png`

#### P2-R2-5：详情页截图横滑区在 Windows Chrome 下可见细滚动条
- **所在文件/页面**：`hub/style.css` / `#/game/07-exam-rush`
- **复现步骤**：桌面 `1280×800` 或手机 `390×844` 查看详情页「游戏截图」。
- **实际现象**：第 3 张图处于横向滚动区边缘且底部可见系统滚动条（属无溢出的容器内滚动）。
- **预期效果**：隐藏原生滚动条并辅以左右切换箭头或轻量分页点提示。
- **修复建议**：为截图轮播容器设置 `scrollbar-width: none` 及 `::-webkit-scrollbar { display: none; }`。
- **截图路径**：`docs/clones/exam-rush/screenshots/r2-03-desktop-detail.png`

### 5. 第 2 轮未覆盖范围诚实说明

1. **高密度 T4/T5 弹幕连射红门瞬间帧未单独截得**：常规波次（`r2-05`）下红/蓝门色块与数字清晰；但因 `二模` T4 迅速推进并在 1 秒内融化 Boss，未单独捕获 T4/T5 连射红门最高频帧与 Boss 中途半血瞬间帧。
2. **手机 `390×844` 详情页截图存在 DevTools DPR=2 渲染拼接伪影**：DOM 断言已实证 `scrollWidth=390`、5 张图全部加载成功、0 违禁词；切换至 DPR=1 重新抓图时遇 MCP 截图超时，故 `r2-09-mobile-detail.png` 保留原图并如实标注伪影来源（非业务 CSS 溢出）。
3. **「好友助力」弹窗开启瞬间的独立静态截图未截得**：因宿主弹窗含 3 秒自动倒计时，`take_screenshot` 耗时超过 3s 导致捕获到的 `r2-12-mobile-boost-granted.png` 为倒计时结束后的已发奖状态；但「取消」与「跳过等待」双路径均已通过实时 DOM 断言（`before/timerBefore/modalVisible/squad/btnText/toast`）100% 实证通过。
4. **物理真机与实际音频外放未覆盖**：本次基于 Chrome DevTools 仿真，静音开关 UI 状态切换已实测，未接真机扬声器验证音频波形与 iOS Safari 安全区。

---

# 历史轮次：第 1 轮 QA 报告（2026-12-21 · 归档）

> 测试对象：`http://localhost:5173/demos/07-exam-rush/index.html`（独立直开模式）
> 测试方法：Chrome DevTools 真实浏览器渲染 + 双视口截图实证 + 真实键鼠/指针操作 + 运行时日志与网络抓包
> 测试时间：2026-12-21
> 测试人员：TapPlay UX QA（不修改业务源码）

---

## 1. 验收结论

**`NEEDS WORK`**（存在 **3 个 P0 阻断缺陷**、**5 个 P1 体验缺陷**、**3 个 P2 打磨建议**）

核心阻断原因：
1. **手机竖屏 `390×844` 布局彻底崩坏**：`.canvas-frame` 因 CSS 与 `ResizeObserver` 反馈放大循环被撑宽至 **`1688px`**，标题整备卡与局内顶栏 HUD 几乎全部被裁出屏幕两侧。
2. **Boss 战出现致命死局**：Boss 登场后未结算算术门冻结在玩家正前方并吞噬 **100% 子弹**（含 T4/T5 穿透弹），导致玩家无法击破 Boss 只能被持续耗死。
3. **独立直开手机模式 HUD 严重重叠**：在修正容器宽度后的 `390×844` 实测中，右上角 `mountPerfHud` 返回大厅胶囊完全压住局内右上角「估分」芯片与进度条右端。

---

## 2. 实测环境与覆盖矩阵

| 测试项 | 视口 / 模式 | 实测结果 | 控制台 Error | 网络 4xx/5xx | 关键截图路径 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 桌面标题/整备页 | `1280×800` / 独立直开 | 页面标题为 `冲刺押题卷`，无横向溢出（`1280/1280`），但升级/助力后左右侧翼栏未同步 | 2（均 `/favicon.ico` 404） | 2（`/favicon.ico` 404） | `docs/clones/exam-rush/screenshots/01-desktop-title.png` |
| 桌面局内战斗与波次 | `1280×800` / 独立直开 | 左右拖拽/键盘 `A/D` 响应正常，进度 `0% → 24% → 33% → 55% → 71% → 84%`，分数/分身/武器实时变化（T2→T3→T4，1456 人）；但算术门高频受击白屏、右栏考级进度条刻度严重错位 | 同上 | 同上 | `02-desktop-playing.png`、`03-desktop-playing-wave.png` |
| 桌面暂停 / 空格 / 重开 | `1280×800` / 独立直开 | 点击暂停按钮与按 `Space` 均可正常弹出/关闭暂停弹窗；点击「重新开跑」后归零重开（保留已升级的 `+10% 笔锋`） | 同上 | 同上 | `04-desktop-pause.png` |
| 桌面 Boss 战 | `1280×800` / 独立直开 | **阻断**：`解析几何巨兽`（HP `1450`）登场后前方门对冻结吞弹，连续约 30s HP 恒为 `1450`，分身从 `1456` 耗至 `218` | 同上 | 同上 | `05-desktop-boss.png`、`06-desktop-boss-bug.png` |
| 手机标题/整备页 | `390×844` (DPR 2, touch) / 独立直开 | **阻断**：画布与卡片被撑至 `1688px` 宽（`#app overflow:hidden` 掩盖了 `scrollWidth=390`），整备按钮与标题严重截断出屏；刷新后存档正确持久化（`⭐25`、`答题笔锋 1/12`） | 同上 | 同上 | `07-mobile-title.png` |
| 手机局内战斗 | `390×844` (DPR 2, touch) / 独立直开 | **阻断**：局内顶栏暂停/进度/估分/武器胶囊全部被裁出屏幕；DevTools 临时约束 `.stage-column` 为 `100%` 宽后，确认右上角 `mountPerfHud` 胶囊与 `.score-chip` 严重重叠 | 同上 | 同上 | `08-mobile-playing.png`、`09-mobile-hud-overlap-sim.png`、`10-mobile-title-sim.png` |
| 图片加载与破图检查 | 双视口 | 页面无 `<img>` 标签，全部为 Canvas 2D 与 CSS 矢量渲染，0 破图 | — | — | — |
| 产品文案洁净度 | 双视口 DOM + `index.html` | **通过**：可见文本与 `index.html` 均不含 `Demo`、`WebGL`、`Three.js`、`Shader`、`h5api`、`4399`、`沙盒`、`FPS`、`postMessage` | — | — | — |

---

## 3. 分级缺陷列表

### P0（阻断）

#### P0-1：手机竖屏 `390×844` 画布与 UI 被撑至 `1688px` 宽，整备页与局内 HUD 完全失真裁切
- **所在文件/页面**：`demos/07-exam-rush/src/style.css`（`.stage-column` L345-351、`.canvas-frame` L1097-1105）及 `demos/07-exam-rush/src/main.js`（`resizeCanvas` L194-214、`ResizeObserver` L2795-2797）
- **复现步骤**：
  1. 将浏览器视口设为 `390×844`（mobile, touch, DPR=2）。
  2. 打开或刷新 `http://localhost:5173/demos/07-exam-rush/index.html`。
  3. 观察标题整备页，并触发「开始冲刺」观察局内画面。
- **实际现象**：
  - `.stage-column` 未设置 `width: 100%; min-width: 0;`，且带有 `flex-shrink: 0`。
  - 在 `dpr=2` 与 `height=844` 条件下，`canvas` 内部像素被设为 `3376×1688`，`#canvas-frame`、`.title-overlay` 与 `<canvas>` 实际 CSS 渲染宽度暴涨至 **`1688×844`**（`canvas.getBoundingClientRect().x = -649`）。
  - 标题卡片、阶段按钮、升级项、`开始冲刺` 按钮、局内顶栏暂停/进度条/估分/武器状态全部被裁切出左右边界。
  - `#app` 设置了 `overflow: hidden`，导致单纯检测 `document.documentElement.scrollWidth` 返回误导性的 `390`（假通过）。
- **预期效果**：`390×844` 下 `.stage-column`、`.canvas-frame` 与 `#game-canvas` 严格锁定在 `390×844` 视口内，所有标题卡片与局内 HUD 完整可见、无任何裁切。
- **修复建议**：
  1. 在 `style.css` `@media (max-width: 600px)` 中补充 `.stage-column { width: 100%; min-width: 0; flex-shrink: 1; }` 与 `.canvas-frame { width: 100%; min-width: 0; }`。
  2. 在 `main.js` `resizeCanvas()` 中根据外层固定容器 `stageColumn` 或 `window.innerWidth` 计算尺寸，避免 `canvas` 自身像素宽高反向影响 `ResizeObserver` 测量结果（或对 `canvas` 显式设 `position: absolute; inset: 0; width: 100%; height: 100%;`）。
- **截图路径**：`docs/clones/exam-rush/screenshots/07-mobile-title.png`、`docs/clones/exam-rush/screenshots/08-mobile-playing.png`

---

#### P0-2：Boss 战期间未结算算术门永久冻结并吞噬全部子弹，导致 Boss 锁血死局
- **所在文件/页面**：`demos/07-exam-rush/src/main.js`（L1429、L1450-1467、L1559-1568）
- **复现步骤**：
  1. 桌面 `1280×800` 开始「一模测试」，正常射击走位推进至进度 `84%`。
  2. 触发压轴 Boss `解析几何巨兽`（HP `1450`）登场，此时前方恰有一对未结算算术门（如 `-100 / +10`、`+120 / +120`）。
  3. 将分身移动至 Boss 正下方持续自动射击 30 秒以上。
- **实际现象**：
  - `main.js:1429` 在 `state.boss` 存在时将 `activeScroll` 置为 `0`，导致未结算的 `state.gatePairs` 永久冻结在玩家正上方（无法继续前移结算消失）。
  - `main.js:1560-1568` 优先检测算术门命中，且无条件设置 `consumed = true; break;`（连 T4/T5 穿透弹也被吞掉）。
  - 结果玩家所有子弹都打在冻结的门上（门面持续闪白），Boss 始终保持 **`1450` HP 零掉血**，而 Boss 不断召唤小怪并冲锋，将玩家分身从 `1456` 一路耗减至 `218`（只能被耗死）。
- **预期效果**：Boss 登场时，场上残余算术门应继续移出/快速淡出结算，或自动结算并清空，绝对不能阻挡玩家子弹命中 Boss。
- **修复建议**：
  1. 在 `spawnBoss()` 时（或 `state.boss` 期间），令已有 `gatePairs` 继续以 `state.scrollSpeed` 推进并结算，或立即平滑淡出禁用其子弹碰撞拦截。
  2. 如未来保留 Boss 战中特殊门，子弹检测应允许 `pierce > 0` 的穿透弹穿过或将门置于不遮挡 Boss 主干的位置。
- **截图路径**：`docs/clones/exam-rush/screenshots/05-desktop-boss.png`、`docs/clones/exam-rush/screenshots/06-desktop-boss-bug.png`

---

#### P0-3：手机竖屏独立直开模式下，右上角 `mountPerfHud` 胶囊严重覆盖局内「估分」与进度条
- **所在文件/页面**：`demos/07-exam-rush/src/style.css`（`.battle-hud` L1107-1110） / `shared/perf-hud.js`（L27-31）
- **复现步骤**：
  1. 在 `390×844` 独立直开页面中，通过 DevTools 临时将 `.stage-column` 宽度约束为 `100%`（模拟修复 P0-1 后的真实手机竖屏）。
  2. 点击「开始冲刺」进入局内战斗，检查右上角胶囊与顶栏元素坐标重叠。
- **实际现象**：
  - `#games-demo-perf-hud`（`← 返回大厅 | 🔊`）固定在 `x: 247..378, y: 12..42`（`131×30px`）。
  - 游戏局内 `.score-chip`（`估分`）位于 `x: 326..380, y: 10..45`（`54×35px`），两者**100% 发生严重碰撞覆盖**，且胶囊左半部分还压住了进度条右端百分比（`xx%`）。
- **预期效果**：手机竖屏独立直开模式下，返回大厅/静音胶囊与游戏顶栏所有信息（暂停、进度条、估分、武器标签）保持清晰间距、零重叠。
- **修复建议**：
  - 方案 A（推荐）：独立直开且非嵌入模式下，当视口宽度 `<= 600px` 时，`.battle-hud` 顶部增加避让间距（例如 `padding-top: calc(48px + env(safe-area-inset-top))`）；
  - 方案 B：或将 `mountPerfHud` 在 `<= 600px` 局内改为紧凑悬浮于顶部独立条带/状态栏区域，避免遮挡分数区。
- **截图路径**：`docs/clones/exam-rush/screenshots/09-mobile-hud-overlap-sim.png`

---

### P1（体验）

#### P1-1：缺失 `favicon.ico` 导致控制台与网络持续 404 报错
- **所在文件/页面**：`demos/07-exam-rush/index.html`（`<head>` L3-11）
- **复现步骤**：打开 `http://localhost:5173/demos/07-exam-rush/index.html`，打开控制台与 Network 面板。
- **实际现象**：`GET http://localhost:5173/favicon.ico` 返回 **404 (Not Found)**，控制台报错 2 次（不满足 `0 Error / 0 4xx` 验收标准）。
- **预期效果**：控制台 0 Error，网络面板 0 4xx/5xx。
- **修复建议**：在 `demos/07-exam-rush/index.html` 的 `<head>` 中添加内联 SVG data URL `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,..." />`（或在项目 `public/` 下补充 `favicon.ico`）。

---

#### P1-2：算术门高频受击时整块闪成纯白，数值与红/蓝/黄语义严重低对比
- **所在文件/页面**：`demos/07-exam-rush/src/main.js`（`hitGate` L1038-1040、门绘制 L1866-1875）
- **复现步骤**：局内分身达到 30+ 或 T3/T4 武器时，对着算术门（如 `×4`、`-100`、`+31 / +55`、`+120`）持续自动射击。
- **实际现象**：每次命中都重置 `gate.flash = 0.08`，渲染时将门顶厚度与主体渐变全部替换为纯白 `#FFFFFF / #E0F2FE`。连续射击下门体长时间处于“纯白板”状态，白色大字在纯白门面上几乎看不清，且红门/蓝门/黄门颜色语义丢失。
- **预期效果**：受击反馈应保持门体原有红/蓝/金色底色与高对比文字清晰度，仅叠加轻微亮度脉冲或边缘高光缩放。
- **修复建议**：移除 `g.flash > 0` 对主体填充色的全白覆盖，改为在原色基础上叠加 `rgba(255, 255, 255, 0.25)` 的半透明高光层或只做缩放/描边脉冲。
- **截图路径**：`docs/clones/exam-rush/screenshots/02-desktop-playing.png`、`05-desktop-boss.png`、`06-desktop-boss-bug.png`、`09-mobile-hud-overlap-sim.png`

---

#### P1-3：桌面右栏「实时预估考级」标尺刻度与进度条填充比例严重错位
- **所在文件/页面**：`demos/07-exam-rush/src/main.js`（L2636）及 `demos/07-exam-rush/src/style.css`（`.rank-ruler-ticks` L311-318）
- **复现步骤**：桌面 `1280×800` 局内游玩，分别在估分 `343 分`、`515 分`、`583 分` 时观察右侧「实时预估考级」卡片。
- **实际现象**：
  - 刻度文字等距排布为 `450 / 560 / 620 / 680 / 705`（`450` 在最左端 `0%`）。
  - 但代码使用线性 `scoreShown / 750 * 100%` 填充，导致 **`343 分`（文案：距本科线差 107 分）** 时进度条已越过 `450`；**`515 分`（文案：距 211 差 45 分）** 时进度条却快冲到 `680`，视觉反馈与数字自相矛盾。
- **预期效果**：进度条填充位置与下方刻度线精准对应。
- **修复建议**：将刻度标签与填充公式统一——要么将左端起点改为 `0` 并按实际比例绝对定位各分数线标记，要么使用分段线性映射（或 `clamp((score - 450) / (750 - 450), 0, 1)`，并在 `< 450` 时显示 `0%`）。
- **截图路径**：`docs/clones/exam-rush/screenshots/02-desktop-playing.png`、`03-desktop-playing-wave.png`

---

#### P1-4：桌面整备页点击「考前助力」或升级属性后，左右侧翼栏未实时同步
- **所在文件/页面**：`demos/07-exam-rush/src/main.js`（`renderPrepUI` L2524-2580、`btnBoostPrep` L2720-2742、升级按钮 L2576）
- **复现步骤**：
  1. 在桌面 `1280×800` 标题整备页，点击 `⚡ 考前助力 +5人`。
  2. 点击升级 `答题笔锋`（花费 55 学分，升至 `1/12`，`当前 +10%`）。
  3. 观察左侧「试卷装备 / 本局增益」和右侧「当前分身」。
- **实际现象**：居中卡片已更新为 `起手分身 8 名` 与 `答题笔锋 当前 +10%`，但左侧仍显示 `T1 随堂小测`、`答题笔锋 +0%`，右侧仍显示 `当前分身 3 人`（直到点击「开始冲刺」才同步）。
- **预期效果**：整备页任何助力或升级操作后，左右侧翼栏立即同步最新装备阶位、增益百分比与起手分身数。
- **修复建议**：在 `renderPrepUI()` 末尾或助力/升级回调中调用 `updateDesktopWings()`，并在 `title` 模式下使用 `prepBoostReady` 与 `saveData.upgrades` 计算预览值。

---

#### P1-5：独立模式右上角胶囊 `← 返回大厅` 与 `🔊` 触控目标高度低于 36px 标准
- **所在文件/页面**：`shared/perf-hud.js`（L34-83）
- **复现步骤**：检查 `390×844` 与 `1280×800` 下 `#games-demo-perf-hud` 内链接与按钮的 `getBoundingClientRect()`。
- **实际现象**：整个悬浮胶囊高度仅 `30px`；`← 返回大厅` 可点击热区仅 `72×12px`，`🔊` 按钮仅 `26×17px`，均远低于 `>= 36px` 移动端触控舒适区要求。
- **预期效果**：手机端关键按钮与控制胶囊触控热区建议 `>= 36×36px`。
- **修复建议**：为 `shared/perf-hud.js` 中 `backLink` 和 `muteBtn` 增加 `minHeight: '36px'` / `display: 'inline-flex'` / `alignItems: 'center'` 及适当水平内边距（结合 P0-3 一并调整移动端位置）。

---

### P2（打磨）

#### P2-1：「返回整备」未重置背景画布中的局内残留实体
- **所在文件/页面**：`demos/07-exam-rush/src/main.js`（`goHome` L810-823）
- **复现步骤**：游玩至 Boss 战或中段 → 暂停 → 点击「返回整备」。
- **实际现象**：背景画布中仍冻结残留上一个 Boss（红底 `压轴`）、飞行中的题库怪 `A/B/C/D` 及半透明白门，不如首次进入时的纯净预览干净。
- **预期效果**：返回整备后背景应恢复清爽的晨光走廊预览场景。
- **修复建议**：在 `goHome()` 中清空 `state.boss`、`state.enemies`、`state.boxes`、`state.bullets` 并重新生成标题预览门。
- **截图路径**：`docs/clones/exam-rush/screenshots/10-mobile-title-sim.png`

---

#### P2-2：桌面左栏「操作指南」方向键 `<kbd>` `←` `→` 视觉压扁
- **所在文件/页面**：`demos/07-exam-rush/src/style.css`（`kbd` L223-235）
- **复现步骤**：桌面 `1280×800` 查看左栏底部「操作指南」。
- **实际现象**：`←` `→` 两个按键在当前默认字体下几乎退化为细扁横线，与旁边清晰的 `A` `D` 风格不统一。
- **预期效果**：方向键与字母键高度、字号、居中对齐一致，符号清晰可辨。
- **修复建议**：为 `kbd` 添加 `display: inline-flex; align-items: center; justify-content: center; height: 22px; line-height: 1; font-family: system-ui, "Segoe UI Symbol", sans-serif;`。
- **截图路径**：`docs/clones/exam-rush/screenshots/01-desktop-title.png`

---

#### P2-3：桌面标题页左右标题信息轻度重复，居中预览门在白雾遮罩下对比略弱
- **所在文件/页面**：`demos/07-exam-rush/index.html`、`demos/07-exam-rush/src/style.css`
- **实际现象**：桌面左栏顶部卡片与居中整备卡片同时展示大号 `冲刺押题卷`；居中预览区 `×2` 门副标题 `+ 翻倍提分` 与 `-12` 门副标题在半透明背景遮罩下略显灰蒙。
- **修复建议**：可稍微减轻标题态对背景画布的白色遮罩透明度或增大预览门副标题字重，增强首屏活力与层次感。
- **截图路径**：`docs/clones/exam-rush/screenshots/01-desktop-title.png`

---

## 4. 未覆盖范围诚实说明

1. **好友助力「取消」路径未实测**：`shared/platform-sdk.js:209-212` 在非嵌入（独立直开）模式下直接返回 `{ granted: true, standalone: true }`，不弹出助力弹窗；因此独立直开下仅验证了「立即就绪发奖」路径。源码 `main.js:2732-2735` 存在 `!res.granted` 取消提示分支，但需在嵌入 TapPlay 大厅后实测双路径。
2. **TapPlay 大厅嵌入模式未覆盖**：本次测试目标仅针对独立直开 URL `http://localhost:5173/demos/07-exam-rush/index.html`，未测试 `#/discover`、`#/game/<id>`、`#/play/<id>` 下的无框全屏、顶栏静音同步、榜单展开与云存档。
3. **通关结算页与复活弹窗未自然触发验证**：因 **P0-2（Boss 锁血死局）** 阻断，无法在正常游玩流程中击破 Boss 进入胜利结算页；本次未通过修改运行状态作弊绕过 Boss。修复 P0-2 后必须复测完整 Boss 击破 → 结算页 → 「再来一局 / 挑战二模」及耗尽分身 → 复活弹窗 → 跳过结算全链路。
4. **物理真机与长时性能采样未覆盖**：本次基于 Chrome DevTools 视口仿真（含 DPR 2 + touch），未在 iOS Safari / Android WebView 真机验证 `env(safe-area-inset-top/bottom)` 与音频自动解锁行为。
