# Web 端小游戏可行性验证 Demo 矩阵

针对对标选品方向表构建的 6 个独立 Web 小游戏 Demo 子项目，用于验证浏览器端加载速度、渲染流畅度（60 FPS）、交互响应与社交分享裂变闭环。

## 子项目清单

| 编号 | 目录 | 对标品类 | Demo 名称 | 技术引擎 | 天然分享点 |
|---|---|---|---|---|---|
| 01 | `demos/01-match-merge` | 消除、合成 | 午夜特调 · 合成大师 | Matter.js + HiDPI Canvas 2D | 卡关求助消球 / 分数挑战卡 |
| 02 | `demos/02-idle-raising` | 放置、养成 | 星穹艺廊 · 经纪人养成 | PixiJS v8 (WebGL2 2D) | 互赠体力 / 晒养成进度 / 8h 离线收益 |
| 03 | `demos/03-card-battle` | 卡牌、对战 | 暗夜牌局 · 霓虹对决 | Canvas 2D VFX + CSS 3D Foil | 约战房间链接 / 2v2 协战大招 |
| 04 | `demos/04-interactive-story` | 互动剧情 | 午夜列车 404 | Raw WebGL2 GLSL Shader | 晒结局明信片 / 助力解锁隐藏线索 |
| 05 | `demos/05-sim-tycoon` | 模拟经营 | 微醺天台 3D | Three.js (WebGL 3D) | 互访好友 3D 天台 / 团队共建进度 |
| 06 | `demos/06-party-quiz` | 派对、答题 | 微醺派对 · 限时竞答 | Phaser 3 + BroadcastChannel | 开房间拉人 / 8 格惩罚大转盘 |

## 快速启动

### 方式一：统一验证大厅（推荐）
在根目录安装并启动聚合大厅，即可一键切换体验全部 6 个 Demo：

```bash
npm install
npm run dev
```

访问 `http://localhost:5173/`。

### 方式二：单独运行某个子项目

```bash
npm --workspace=@games-demo/01-match-merge run dev
# 或进入子目录：
cd demos/05-sim-tycoon && npm run dev
```

### 生产打包构建

```bash
npm run build
```
