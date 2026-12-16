# Web 端 3D 精品小游戏可行性验证矩阵

针对对标选品方向表构建的 6 个独立 Web 3D 精品 Demo 子项目，全面采用 **全屏 WebGL 3D 渲染 + PBR 材质光影 + 选择性辉光 (UnrealBloomPass) + GSAP 动效 + 定制美术立绘/封面**，用于实测浏览器端 3D 视觉质感、60 FPS 流畅度与社交分享闭环。

## 子项目清单

| 编号 | 目录 | 对标品类 | Demo 名称 | Web 3D 技术栈 | 核心体验与分享点 |
|---|---|---|---|---|---|
| 01 | `demos/01-match-merge` | 消除、合成 | 午夜特调 3D · 水晶酒槽 | Three.js PBR + Bloom + Matter.js + GSAP | 3D 玻璃黄铜酒槽、9 阶高透物理水晶球、碎晶爆发与消球助力 |
| 02 | `demos/02-idle-raising` | 放置、养成 | 星穹艺廊 3D · 歌姬舞台 | Three.js PBR + OrbitControls + Bloom + GSAP | 可旋转 3D 大理石聚光灯舞台、实体化升级舞美道具与 8h 离线收益 |
| 03 | `demos/03-card-battle` | 卡牌、对战 | 暗夜牌局 3D · 红桃女爵 | Three.js 3D 牌桌 + 弧形 3D 塔罗牌扇 | 3D 丝绒赌桌、Boss 圣碑与能量水晶、3D 弹道特效与 2v2 协战 |
| 04 | `demos/04-interactive-story` | 互动剧情 | 午夜列车 404 · 剧场版 | WebGL2 2.5D 雨夜视差 Shader + 精品立绘 | GPU 车窗雨滴散景视差着色器、10 秒限时抉择、剧情树与 4 结局明信片 |
| 05 | `demos/05-sim-tycoon` | 模拟经营 | 微醺天台 3D · 露台庄园 | Three.js PBR + Bloom + 昼夜切换 | 6×6 建筑级 3D 露台沙盘、护栏吊灯与宾客漫游、好友天台互访点赞 |
| 06 | `demos/06-party-quiz` | 派对、答题 | 微醺派对 3D · 演播厅 | Three.js 演播厅 + 3D 惩罚转盘 + BroadcastChannel | 3D 聚光灯演播厅、4 座发光抢答席位、物理阻尼 3D 转盘与多标签同房联机 |

## 快速启动

```bash
npm install
npm run dev
```

访问 `http://localhost:5173/` 即可在大厅浏览与进入全部 6 个 3D Demo；也可单独启动任意子项目：

```bash
npm --workspace=@games-demo/01-match-merge run dev
```

### 生产打包构建

```bash
npm run build
```
