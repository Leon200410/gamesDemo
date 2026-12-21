# 桥面跑道数值门射击玩法拆解（对标 *Last War: Survival*「前线突围」）

> **拆解对象**：*Last War: Survival*（开发商 First Fun / 发行 FUNFLY PTE. LTD.）中的核心跑酷数值门射击玩法 —— **Frontline Breakthrough（前线突围）/ Operation Falcon（猎鹰行动）** 及同类「Math Gate Bridge Runner Shooter」机制族。  
> **文档用途**：为后续原创换壳（`exam-rush`）提供无歧义、可编程实现的玩法规格与数值基准。  
> **标注约定**：公开资料核实的规则直接陈述；依据同类数值模型推演的工程基准值统一标记 `[ESTIMATED]`。

---

## 1. 游戏概览与资料来源

### 1.1 游戏定位与商业验证
- **产品名称**：*Last War: Survival Game*（App Store / Google Play，发行商 FUNFLY PTE. LTD.）。
- **核心玩法谱系**：超休闲「桥面双道自动射击 + 算术门选择 + 滚桶掉落 + 关底 Boss」跑酷射击（Bridge Runner Math-Gate Shooter），在原作中承担**买量吸量入口、FTUE（首局体验）与周期性活动（Frontline Breakthrough / Operation Falcon）**三大职能。
- **市场表现（检索核实）**：累计玩家内购营收超过 **26 亿美元**，巅峰月流水 **1.1亿–2.1亿美元**；90% 以上买量素材采用该「红蓝门/尸潮/滚桶」休闲射击玩法，证明了其**3秒懂规则、10秒出爽感、强悔恨驱动重开**的顶级转化能力。

### 1.2 核实资料来源链接
1. [Apple App Store — Last War: Survival Game (FUNFLY PTE. LTD.)](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFuhSSS3b8s-2LE46OReImSS5GmgocgV5hNVsOp-dCIgq4stFdUVNaQXhvdu6sYAsKxtXSo1CSDSNjIt6Odcy0aJsWPnDvJJXcurF3bJxTVPOFHYhE3xNZPYlAGrkkvP_V626icYaecMXEKFWYZvI5sURw=)
2. [Google Play — Last War: Survival](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEdlUyVMMmGc4zErOVXlhG4DOD4v0ADq59phGqau42nFlmrKL3SDgv2gLYVLPFJuzDUs7ivQXxo7d8g56ezxSHnZnGYsCeLmwgjN1qtlrGA2Bom9hIQ2703NdsGy45OJKPNmON_MjArxnbzv73VexXHq7ZmdzJ4qijRjnKB-dav3erllrqvL3PRL4TYzXMJuq8TKTGt1A==)
3. [Last War Tutorial — Frontline Breakthrough / Operation Falcon 指南](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHStZ25EMrJUaJNqLHxujQMk0RY_dv_qZlPpjnVqBh04g7BjcG3Dn7rVJoalKoCVx2nNm1Teig5fDav2zpMYQtYBSAscU8-b16oD-ZTELYaxNJTVN28Ln4z7mCzadNM6V3JzZ1w05CCawC8cHy22hIPHVjL0FTo43vKZPPcANE5Rlo0maOaQmBCVU-Tutr-RA9)
4. [Heaven Guardian — Frontline Breakthrough 策略（红蓝门/滚桶/加乘优先级）](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEuGi5Tu5X8ks3okFnX5FyopMeyoEd66TsLenBO3cbhZ3yicMSFslFGaGS5EyvYcDuL7drYbGGlu2rrnPuULj3gW6Bjak6kUbd3hhTNa368BhlIxIwpfYlaKqGPEjdvYrwA0kg9jG7Rj6dc9Edv8flvylWM0hoNZc0=)
5. [Last War Game Online — Frontline Breakthrough 周末活动 5 关结构说明](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHI-yOieDQHnXMwRcNzxBmqjBpoVdFXFjgP3RD5Yn5JsOVcXEzyoQlpW4bJUT5lPgQa4sDPoZJ3RHAEXVBBjM1o-J_XgmE3gEuPxuv20djEi2LuW9L991i4w0gPSNxnktQkPqeJDdzV2ms0b5yqM4HD)
6. [Reddit 玩家社区 — 射击红墙翻蓝与「切角延迟撞击（Slicing）」技巧讨论](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFHNQOt7iuuwCg9crbgu6ZIfXVBMo5hEpsyfbyq5kLu2FPbBKJf26wWdqM3nnvInZuL1FwWLQR0PRnUgnLgVe8y7L1L1L1_nC6KOTRRP0H7kZ-8dmXb5qGCYD3ZvF96LYjCMm0tekbAkU1imrNdCwjTH74qPX1muT23VMgZEt2_MvAF8AERLl0HY7_ZMbIFllIsUqzCPMKGgwtB7GUsuk32w==)
7. [Reddit 玩家社区 — 滚桶血条/火焰喷射兵陷阱与微操技巧](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEkL5bUcosME0QP1kaop3tAUDv66SgCIhxaR0MjQAFrMUgWPXlvB0ShMEcD4kACvP7BjAWyEyBvqtwa8fynoqkZzhRpILjbRsjTmpMEt0aqvv6cIZbuu9Ya2L9C5KSFUMFp1G6FP1wp2cIZ6Qk3PkDZrwJ31ZVeqh3yJMIxwnSIegxq2FpzynCryW3roo12Pqz6nls=)
8. [CodeCrush Asia — Last War 商业规模与买量漏斗分析](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHmR0sYE7wG5RcOoqd8htUplLPvdceu2_ea_0735tdpUfsrlMHAzkTGiCeyOmjykQMOpKlkFXkRzknx7oWDsDO6YpHkYq8uOOQZkqWFhKBrEvQ3jOQnVxH8du3SUTcIuGnN8l3QRQX4X2-hnIHNGA44a8Wm6sU9ReOVf13AhaLeIZuLyQ==)
9. [Naavik / GameRefinery — Hybrid-Casual 4X 与跑酷小游戏漏斗分析](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGUqE7opu4Rrm9ui3Y5IPNq5p30TYttzU4NJ7NwLCUdlwNBIV33VnLKjNRCOI4rPeZ6OnRDUWvckKcZaA6F_bpDpKHGwZeJutIgvYoaKNplTvr7PyzktArf2WQQo6ehU2vKPixDvre46pBdrSEv8eLt-yY=)

> **核实说明**：原作在 Steam 无官方商店页，主要运行于 iOS/Android，故以 App Store/Google Play 官方页面、玩家攻略站（lastwartutorial / heaven-guardian / lastwargame.online）、Reddit 社区实测与行业拆解媒体（Naavik / GameRefinery / CodeCrush）交叉核实。

---

## 2. 三层核心循环（Loops）

### 2.1 Moment-to-Moment 微循环（0–30 秒）
- **核心操作**：单指左右拖动 / 键盘 `A/D`、`←/→`，在桥面横向自由连续移动（无离散格锁死），角色/小队**全自动持续向前射击**。
- **微决策循环（每 2–5 秒一次）**：
  1. **观察预告**：远端桥面刷出「双并排算术门」或「阻路滚桶 + 敌群」。
  2. **火力分配**：将小队对准**红门**持续射击使其数字上涨/翻蓝，或集中集火**低血量武器桶**提前破桶。
  3. **走位微操（Slicing 切角）**：先正对目标吃到最长射击时间，临撞瞬间侧滑切入更优门或绕开负数门边缘。
  4. **即时反馈**：
     - **视觉**：门板从警示红→闪烁黄→安全蓝的色相跃迁、数字跳动放大（scale pop）、子弹命中闪白、破桶碎裂+武器光柱、小队瞬间分裂增员的群体扩散动画。
     - **音效**：清脆计数滴答（音高随门数字/翻蓝递增）、破桶低沉爆裂、翻蓝和弦确认、人数翻倍群呼、连击 Hitstop 微微顿帧。
- **短期奖励**：小队规模肉眼可见地膨胀、弹幕密度与宽度成倍提升、敌潮被成片蒸发。

### 2.2 Session Loop 单局循环（原 3–15min 活动段 → Web H5 压缩为 60–90 秒高潮）
- **单局结构**（100% 对标原作前线突围节奏并适配 Web 碎片时长）：
  - **阶段 A：起手攒兵（0–18s）**：低血量滚桶（赠送基础武器/小兵）+ 加法门（`+N`）建立初始缓冲。
  - **阶段 B：滚雪球分流（18–45s）**：红蓝算术门密集交替、高收益乘法门（`×2`/`×3`）前常伴敌群/阻路桶（高风险回报）；出现射速/伤害/武器升级桶。
  - **阶段 C：高压漏斗（45–68s）**：窄道敌潮（杂兵+重甲+冲锋混合）与爆裂桶陷阱，检验此前构筑的 DPS 与兵力厚度。
  - **阶段 D：关底 Boss 决战（68–90s）**：桥面尽头减速/驻停，剩余小队即**血条兼输出（Troop-as-HP-and-DPS）**，集中火力击倒关底巨型 Boss。
- **胜负判定**：
  - **胜利**：在 Boss 冲垮最后一名小队成员前将其 HP 清零；**剩余人数、连击、最高武器阶位、通关用时**换算为本局分数与星级（1–3 星）。
  - **失败**：小队人数在途中或 Boss 战归零（`squadCount <= 0`）。
- **情绪弧线**：「弱小起手 → 翻蓝惊喜 → 乘倍爆发 → 走位惊险 → 弹幕倾泻打爆 Boss」或「一念选错红门兵败如山倒 → 强烈不甘 → 1 秒重开」。

### 2.3 Long-Term Loop 长线留存循环（多局/跨日）
> **关键改造**：原作将跑酷小游戏接入重度 4X 基地建设/抽卡；Web H5 独立版剥离 4X 负重，改为轻量纯爽感成长闭环。
- **关卡递进**：按「章节 → 关卡」推进（基础教学 → 机制组合 → 高压解谜 → 关底大 Boss），对应原作 Operation Falcon 顺序关卡树（Prologue / Normal / Hard）。
- **局外轻升级（金币消耗）**：
  1. **初始人数**（提升起手容错与早期滚雪球基数）。
  2. **基础伤害**（加快翻蓝与破桶效率）。
  3. **基础射速**（提升弹幕密度与「红翻蓝」爽感）。
  4. **金币收益倍率**（加速长线循环）。
- **无尽模式（Endless Rush）**：无限滚动桥面，波次系数指数上扬，按生存波次/最高人数/总分写入 TapPlay 排行榜。
- **图鉴/成就/皮肤**：累计击破滚桶、无伤过关、单局千人兵团等里程碑解锁弹幕颜色、队伍外观与称号。

---

## 3. 完整单局状态机与交互流程

```mermaid
stateDiagram-v2
    [*] --> Boot
    Boot --> Title: 资源加载完成
    Title --> MetaShop: 点击升级/整备
    MetaShop --> Title: 返回
    Title --> StageSelect: 选择关卡/无尽模式
    StageSelect --> Playing: 开始挑战（生成赛道队列）

    state Playing {
        [*] --> OpeningPhase
        OpeningPhase --> EscalationPhase: 进度 >= 20%
        EscalationPhase --> GauntletPhase: 进度 >= 55%
        GauntletPhase --> BossApproach: 进度 >= 80%
        BossApproach --> BossFight: 进入 Boss 交战区
        BossFight --> [*]
    }

    Playing --> Paused: 点击暂停/切后台
    Paused --> Playing: 继续
    Paused --> StageSelect: 放弃并退回

    Playing --> Defeat: 任意时刻 squadCount <= 0
    Playing --> Victory: Boss HP <= 0

    Defeat --> Playing: 立即重开（<1s）
    Defeat --> ReviveOffer: 本局首次阵亡且未用复活/助力
    ReviveOffer --> Playing: 观看/好友助力复活（恢复部分兵力+短暂无敌）
    ReviveOffer --> Settlement: 放弃复活

    Victory --> Settlement: 播放胜利爆破+星级结算
    Defeat --> Settlement: 直接结算

    Settlement --> Title: 返回大厅
    Settlement --> Playing: 下一关 / 再来一局
    Settlement --> ShareCard: 生成战绩挑战卡
```

### 关键阶段边界与输入约束
| 状态 | 允许输入 | 合法性与边界规则 |
|---|---|---|
| `Playing` | 左右拖拽 / `A,D` / `←,→` / 暂停 | 小队中心 `x` 严格钳制在 `[laneLeft + squadHalfWidth, laneRight - squadHalfWidth]`；触控支持相对位移（跟手不遮挡角色），自动射击不可关闭。 |
| 门碰撞判定 | 自动触发 | **每对并排门（Pair）严格只结算一次（`pair.resolved = true`）**，防止小队边缘宽体同时触发两扇门或重复结算；以小队**主中心 `x`** 判定进入左门还是右门，避免「擦边误吃负数门」的挫败感（可提供轻微边缘吸附容错）。 |
| `BossFight` | 继续横向微调躲避 Boss 技能/冲锋，自动集火 | 桥面停止纵深推进（或低速后退）；Boss 周期性召唤小怪或发动直线预警冲锋，若 `squadCount <= 0` 立即切 `Defeat`。 |
| `Paused` | 继续 / 重开 / 退出 | 冻结 `dt`、音频减压、防止后台切换瞬移穿门。 |
| `ReviveOffer` | 触发好友助力 / 免费复活券 / 放弃 | 每局最多触发 1 次；复活后给予 `reviveSquad` 兵力 + `2.0s` 无敌与清屏冲击波。 |

---

## 4. 核心机制明细

### 4.1 红蓝算术门（Arithmetic Gates）
原作最核心的「视觉反直觉 + 算术爽感」来源：**门不只是被动选择，而是可以被子弹改变的！**

| 门类型 | 初始色 | 运算规则 | 射击交互（可增幅/翻色） | 典型数值 `[ESTIMATED]` | 设计意图 |
|---|---|---|---|---|---|
| 加法正门 | 蓝 | `squadCount += value` | 每受击累计达 `shotsPerStep` 次，`value += step` | 初始 `+5 ~ +40`，每步 `+1 ~ +3` | 前期核心扩军手段，射击带来即时成长正反馈 |
| 加法负门（**核心灵魂**） | 红 | `squadCount = max(0, squadCount - |value|)` | **持续射击使数值向 0 递增**（如 `-15 → -8 → 0 → +1 → +6`）；**`value >= 0` 时瞬间翻蓝** | 初始 `-6 ~ -35`，每步 `+1 ~ +2` | 创造「救火翻盘」与 Slicing 切角延迟撞击微操 |
| 乘法正门 | 蓝（高光金边） | `squadCount = floor(squadCount * value)` | 可选强化型：命中积满能量升级（如 `×2 → ×3`） | `×2`, `×3`, 极少数 `×4`（含封顶） | 中后期指数滚雪球爽点，常被敌群/高血桶封锁 |
| 除法负门 | 红（警示条纹） | `squadCount = ceil(squadCount / value)` | 不可轻易翻正（仅高阶门可射击减档，如 `÷3 → ÷2`）或硬性规避 | `÷2`, `÷3` | 极高惩罚路障，强制玩家走位或提前构筑火力 |
| 属性增益门 | 蓝/青 | 提升**射速（Fire Rate）**或**单发伤害（Damage）**或**射程/穿透** | 射击可提高增益百分比（如 `+10% → +35%`） | 射速 `+10%~+50%`；伤害 `+15%~+80%` | 与兵力形成乘算 DPS，避免纯粹堆人数同质化 |

**关键实现约束**：
1. **防零/防溢出**：单局显示与物理分身分离——逻辑 `squadCount` 支持 `0 ~ 9999`，视觉渲染上限建议 `MAX_VISUAL_UNITS = 60` `[ESTIMATED]`，超出后采用「每视觉单位代表 `k` 人 + 头顶醒目大数字徽章 + 弹道增粗/拖尾升级」表达规模感。
2. **双门博弈公式**：前期（`squadCount < 15`）鼓励选 `+N`（例：`10+12=22 > 10×2=20`）；后期（`squadCount >= 20`）鼓励选 `×N`（例：`30×2=60 > 30+20=50`）。关卡生成器应交替制造「直观陷阱」。
3. **翻蓝判定与反馈**：当红门 `value` 从 `< 0` 跨到 `>= 0` 的瞬间：材质色相立即切换为蓝、触发 `0.06s` 闪白、放大回弹（`1.0 → 1.18 → 1.0`）、播放升调和弦音效。

### 4.2 可破坏武器/增益桶（Destructible Barrels & Crates）
经社区攻略与 wiki 核实，原作跑道桶是决定破门效率与前期生存的关键目标：

| 桶类型 | 外观识别 | 机制与破坏后效果 | 碰撞惩罚 | 数值基准 `[ESTIMATED]` |
|---|---|---|---|---|
| **武器升级桶** | 桶顶悬浮武器剪影 + HP 数值条 | HP 归零后掉落并**自动装配/升级**当前小队武器（手枪/步枪 → 霰弹/冲锋 → 机枪/火焰 → 火箭/穿透炮） | 未打爆直接撞击：扣减小队人数 `floor(remainingHP / unitHP)` 且**丢失武器** | HP `30 ~ 260`（随阶段递增） |
| **被困友军桶** | 蓝徽章 + 友军图标 + HP 条 | 打爆立即释放 `+N` 名小队成员（直接并入阵型） | 未打爆直接撞击：仅按碰撞损兵，无友军加成 | HP `20 ~ 120`，奖励 `+3 ~ +15` 人 |
| **高爆红桶（陷阱/清场双刃剑）** | 醒目红纹 + 爆炸图标 | **远距打爆**：对周围半径 `R` 内敌群造成巨额 AOE 爆炸伤害；**近距贴脸爆/撞击**：反伤小队前排（原作玩家高频吐槽的「火焰兵陷阱」） | 贴脸爆炸损失 `3 ~ 12` 人 | HP `25 ~ 150`，爆炸半径 `160px` |
| **增益/金币桶** | 金色/青色发光箱 | 掉落金币、`+射速`、`+伤害` 或 `临时护盾/狂热火力（Fever）` | 一般无致命伤害，撞击仅弹开或损失少量兵力 | HP `20 ~ 180` |

### 4.3 小队分身阵型与火力合成
- **阵型排列**：采用「**费马螺旋 / 同心环紧凑圆形**（Phyllotaxis / Concentric Disk）」排布逻辑，新增成员从外环弹性补位，减员时从最外围/前排消散，保持队形紧凑避免边缘无端擦雷。
- **武器阶位与火力合成**（4 阶清晰差异化，每阶改变弹道形态与爽感）：
  - **T1 基础连发**（手枪/基础弹）：单发直线，高清晰度，适合精准射击红门。
  - **T2 散射/双联**（霰弹/双排弹）：扇形多弹丸，清杂兵极快，近距离吃满伤害。
  - **T3 高频机枪/烈焰**（机枪/短距喷射）：射速大幅提升、弹幕密集，对红门数字跳升极其解压。
  - **T4 穿透火箭/重炮**（火箭/贯穿波）：附带 **AOE 溅射与贯穿**，能瞬间轰穿成排重甲与双层门。
- **兵力与火力关系**：
  - 避免完全线性的「100 人发射 100 颗独立子弹」拖垮 Web 端帧率，也避免 DPS 膨胀失控。
  - 采用**软映射公式** `[ESTIMATED]`：
    - `visualShooters = min(squadCount, 18)`（实际渲染发射口）
    - `effectiveDPS = baseDmg * weaponMult * fireRate * (squadCount ^ 0.72)`（兼顾规模爽感与后期平衡）

### 4.4 敌潮类型与关底 Boss
| 敌方单位 | 行为特征 | HP 基准 `[ESTIMATED]` | 接触惩罚 | 应对策略 |
|---|---|---|---|---|
| **普通杂兵（Swarm）** | 成排/楔形缓速迎面压来，数量多 | `8 ~ 22`（随关增长） | 每 1 只触碰换掉我方 `1` 人（1:1 对撞） | T2/T3 高频弹幕或红爆桶清屏 |
| **重甲肉盾（Brute/Tank）** | 移速慢、体积大、常堵在 `×2` 门前或窄道中央 | `80 ~ 320` | 撞击造成多人数减员（`3 ~ 8` 人）并短暂击退 | 集中集火或提前升武器阶位 |
| **冲锋/自爆兵（Rusher）** | 高速直线突进，有短暂红线/闪烁预警 | `20 ~ 55` | 撞击瞬间爆掉 `2 ~ 5` 人（无敌帧避免同帧连扣） | 快速横向变道躲避或高射速截击 |
| **关底 Boss（Doom Elite 原型）** | 桥面终点巨型单位，带醒目分段血条；周期性释放：① 召唤小怪波 ② 直线冲撞预警（玩家需横移躲避） | 阶段基准 `1200 ~ 12000` | 召唤兵按 1:1 消耗；Boss 本体冲撞一次重创 `max(5, 20% * squad)` 人 | 入场时保留足够人数 + T3/T4 武器 + 躲避冲撞线 |

### 4.5 受击与失败结算规则
- **单兵兑换规则**：普通杂兵接触小队时，**1 敌换 1 兵**并播放双向消散粒子，确保数值可读性极其直观（`remaining = squadCount - enemyRemaining`）。
- **重撞保护（I-Frame）**：撞击重甲/冲锋/高爆桶后触发 **`0.15s` 局部免伤帧**，防止物理重叠在单帧内把兵力清零引发误判投诉。
- **失败判定**：`squadCount <= 0`（任何时刻触发）。
- **「差一点就过」情绪放大**：失败结算页展示「距离终点 / Boss 仅差 X% 血量」进度条与关键失误提示（如“撞上 `-18` 红门”），驱动即刻重开或使用好友助力复活。

---

## 5. 数值与经济平衡基准表

> 以下数值为可编程实现的初始基准配置，全部依据同类跑酷数值门模型合理推演，标注 `[ESTIMATED]`，开发后通过自动跑测与真机手感微调。

| 参数名称（代码变量） | 基准值 `[ESTIMATED]` | 下界 | 上界 | 设计意图 |
|---|---|---|---|---|
| `initialSquadCount` | `3` | `1` | `20`（局外满级） | 起手弱小建立成长反差；局外升级给予肉眼可见的起步优势 |
| `maxLogicalSquad` | `9999` | `1` | `9999` | 满足后期 `×2`/`×3` 爆发数字爽感 |
| `maxVisualUnits` | `50` | `10` | `60` | 保障手机 H5 60fps 稳定渲染，避免实体爆炸 |
| `squadHitboxRadius` |随人数缩放 `22 ~ 64px` | `22px` | `64px` | 人数越多阵型越宽、避障越紧张（风险与规模同步放大） |
| `scrollSpeedBase` | `240 px/s` | `180` | `380` | 60–90s 单局对应赛道总长约 `14,400 ~ 22,800px` |
| `baseFireRate` | `3.5 shots/s` | `2.5` | `12.0` | 起手有明确射击节奏，满加成后形成解压弾幕 |
| `baseBulletDamage` | `10` | `10` | `85` | 配合 1 级桶 HP `30`（约 3 发击破），首屏 2s 内必出正反馈 |
| `gateShotsPerIncrement` | `3`（前期）/ `5`（后期） | `1` | `10` | 确保起手单人也能在 2 秒内把 `-5` 红门打翻成蓝 |
| `gatePairSpacing` | `1050 ~ 1400 px` | `850` | `1800` | 按基准车速约 `4.0 ~ 5.5s` 遇一对门，符合微循环呼吸节奏 |
| `weaponTierMult` | `T1:1.0 / T2:1.5 / T3:2.1 / T4:3.0` | `1.0` | `3.5` | 每升一阶伤害/清屏质变，驱动优先破武器桶 |
| `enemyHpScalePerWave` | `1.22`（每波倍率） | `1.10` | `1.40` | 与玩家加乘成长赛跑，逼迫玩家不断抓 `×N` 门 |
| `bossHpFormula` | `levelBaseHp * (1.35 ^ (stage - 1))` | `1200` | `25000` | 第 1 关约 12–18 秒击杀，保持高潮不拖沓 |
| `damagePowerExponent` | `0.72` | `0.60` | `0.85` | 控制大部队 DPS 曲线，防止 100 人后秒杀一切丧失张力 |
| `stageDurationTarget` | `70 s` | `55 s` | `95 s` | 精准落在 Web H5 黄金单局时长（60–90 秒） |
| `metaUpgradeCostCurve` | `base * (1.45 ^ level)` | `50` | `5000` | 前 3 次升级可在 1–2 局内完成，快速建立局外成长正循环 |
| `goldPerClear` | `80 + stage * 40 + squadBonus` | `40` | `800` | 失败按推进进度保底发放 30%–50% 金币，杜绝白打挫败感 |
| `reviveSquadRestore` | `max(12, floor(peakSquad * 0.35))` | `10` | `80` | 足够支撑玩家翻盘，同时不至于让复活直接无脑躺赢 |

---

## 6. 「不可删减的核心灵魂机制」vs「Web H5 化精简建议」

### 6.1 不可删减的核心灵魂机制（MUST KEEP）
1. **红门射击增幅与「红翻蓝」**：这是该品类与普通跑酷最本质的区隔，必须保留子弹命中数字实时 `+1`、跨零变色回弹、以及 Slicing 切角延迟撞击的微操空间。
2. **「加法打基础 / 乘法滚雪球」双门算术博弈**：保证每局都有至少 2–3 次让人心跳加速的 `×2` / `×3` 高光决策点。
3. **滚桶武器阶位跃迁**：从单发小枪瞬间爆出散弹/高频/穿透火力的质变快感，直接支撑视觉和音频爽感。
4. **「人数即血条、亦即火力」**：小队减员实时带来阵型缩小与火力下降、增员实时带来满屏弹幕，构成天然直观的风险/回报仪表盘。
5. **关底巨型 Boss 爆发检定**：用「剩余兵力全力倾泻」收尾，赋予整局明确的高潮与「差一点赢」的复玩钩子。
6. **毫秒级重开（< 1s）**：失败页一键直达开跑，把悔恨感立刻转化为下一局行动。

### 6.2 Web H5 化精简与替换建议（SIMPLIFY / ADAPT）
| 原作元素 | 建议精简/替换方案 | 收益 |
|---|---|---|
| 重度 4X 基地建设 / 联盟战争 / 英雄抽卡 / VIP | **全部删减**，替换为「4 项轻数值局外强化（初始人数/伤害/射速/金币）+ 关卡地图 + 无尽榜」 | 聚焦核心爽感，Web 首帧 3 秒即玩 |
| 真实 3D 高模几十上百士兵同步骨骼动画 | 替换为 **2.5D 伪透视 Canvas 2D / 轻量精灵渲染**（视觉上限 50 单位 + 头顶大数字徽章 + 粒子弹幕） | 低端机满帧 60fps、包体极小、美术换皮成本低且可控 |
| 原作 Weekend 5 关长周期 + 复杂季节活动 | 精简为 **6–10 个手工节奏关卡 + 1 个无尽模式**，每关 60–90 秒 | 适配 TapPlay 碎片化体验，高完成率 |
| 原作复杂英雄装备词条/无人机/专属武器 | 精简为 **4 阶赛道即时武器掉落 + 局外 4 项通用属性** | 认知负荷归零，新玩家 3 秒上手 |
| 单局长 3D 走图过场与冗长剧情对话 | 开局即跑（桥面直入），过场压至 `0.6s` 动画 | 降低流失率，直奔多巴胺核心 |
| 严格像素擦边负门判定（玩家高频吐槽点） | 改为**小队中心点判定 + 轻微中线保护容错** | 消除“明明想进蓝门却蹭死红门”的误判差评 |

---

## 7. 社交 / 留存 / 助力切入点（TapPlay 生态对接）

1. **高分榜（Leaderboard）**：
   - 双维度榜单：**无尽模式总分榜**（每周刷新/全局榜）+ **关卡最高兵力/最高通关记录榜**。
   - 结算时直接展示「距离超越下一名好友/全局前 X% 还差 N 分」，刺激再次冲击。
2. **云存档（Cloud Save）**：
   - 自动同步：已解锁关卡与星级、金币余额、4 项局外升级等级、无尽历史最高分、已解锁成就/皮肤。
   - 支持跨设备无感续玩，避免本地缓存清理导致进度丢失。
3. **好友助力（Friend Assist / Revive）**：
   - **阵亡急救**：单局首次团灭时弹出「呼叫好友助力复活（恢复 35% 峰值兵力 + 2s 清屏无敌）」，每局限 1 次。
   - **开局空投补给**：邀请好友助力后，下一局起手自带「+5 初始兵力」或「直开 T2 武器」空投箱。
   - **双倍金币券**：通关高难关结算时，助力领取双倍局外金币。
4. **分享挑战卡（Share Challenge Card）**：
   - 生成包含「最终兵团人数 / 最高连击 / 武器阶位 / 击败 Boss 剩余人数 / 超越比例」的高辨识度战绩卡。
   - 附带可直达同一关卡/种子的挑战文案（如“我用 248 人兵团通关第 5 关，你能突破 300 吗？”），强化群聊传播裂变。
5. **埋点事件建议**：`run_start`, `gate_passed`（记录门类型与是否红翻蓝）, `barrel_broken`, `weapon_upgraded`, `boss_reached`, `run_clear`, `run_fail`（含进度百分比与致命对象类型）, `revive_used`, `meta_upgrade`。

---

## 8. 版权与换壳风险清单

为确保后续 `exam-rush` 原创换壳阶段零版权、零商标与零合规风险，以下元素**必须 100% 重写或替换**：

1. **原作游戏 IP 与专有名词（严禁出现）**：
   - 名称：`Last War`、`Last War: Survival`、`Frontline Breakthrough`、`Operation Falcon`、`Doom Elite`、`First Fun`、`FUNFLY`。
   - 英雄/阵营名：Kimberly、Mason、DVA、Stetmann、Morrison 等一切原作角色名与设定词。
2. **原作视觉符号与美术资产（严禁搬运或描图）**：
   - 末日丧尸、迷彩士兵、绿色军用卡车、军事铁丝网破桥、直升机基地、蓝色圆盔小人等原作标志性形象与 UI 配色排版。
   - 原作截图、音效、音乐、粒子贴图、3D 模型与宣传视频素材。
3. **受保护出版物、品牌与商标（针对后续校园/考试题材换壳特别警示）**：
   - 严禁在书名、关卡名、道具名、文案或美术封面中使用任何**真实教辅品牌、出版物商标或机构名**（例如：“五年高考三年模拟 / 5·3”、“黄冈密卷”、“天利38套”、“王后雄”、“曲一线”、“学而思”、“新东方”等），亦不得模仿其受版权保护的封面版式与标志性配色构图（如紫绿配色高辨识封面）。
   - 统一采用完全原创的虚构书名/题型/关卡命名（如《通宵卷》《压轴题》《错题本》《模考冲刺》等通用词汇）。
4. **产品级文案洁净度**：
   - 面向玩家的所有页面标题、HUD、弹窗与商店文案中，严禁出现 `Demo`、`WebGL`、`Three.js`、`Shader`、`FPS`、`h5api`、`4399`、`沙盒`、`postMessage` 等开发/渠道术语。
5. **可安全保留的内容（玩法机制不受版权保护）**：
   - 「双道横向移动自动射击」「算术门（`+`、`×`、`-`、`÷`）与射击增幅翻色」「破坏容器升级弹道」「数量即血条/火力」「关底巨型 Boss」等抽象玩法规则与数学模型。
