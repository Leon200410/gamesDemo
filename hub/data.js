import coverMerge from '../shared/art/cover-merge.webp';
import lunaIdol from '../shared/art/luna-idol.webp';
import victoriaBoss from '../shared/art/victoria-boss.webp';
import cardAttack from '../shared/art/card-attack.webp';
import cardDefense from '../shared/art/card-defense.webp';
import cardPoison from '../shared/art/card-poison.webp';
import cardArcane from '../shared/art/card-arcane.webp';
import storySuwan from '../shared/art/story-suwan.webp';
import storyLuchen from '../shared/art/story-luchen.webp';
import storyInformant from '../shared/art/story-informant.webp';
import coverTycoon from '../shared/art/cover-tycoon.webp';
import coverParty from '../shared/art/cover-party.webp';
import examRushCover from '../shared/art/exam-rush-cover.webp';
import examRushBoss from '../shared/art/exam-rush-boss.webp';
import examRushWeapons from '../shared/art/exam-rush-weapons.webp';
import iconMerge from '../shared/art/icons/cover-merge.webp';
import iconLuna from '../shared/art/icons/luna-idol.webp';
import iconVictoria from '../shared/art/icons/victoria-boss.webp';
import iconSuwan from '../shared/art/icons/story-suwan.webp';
import iconTycoon from '../shared/art/icons/cover-tycoon.webp';
import iconParty from '../shared/art/icons/cover-party.webp';
import iconExamRush from '../shared/art/icons/exam-rush-cover.webp';

export const CATEGORIES = [
  { id: 'all', label: '全部' },
  { id: 'casual', label: '消除合成' },
  { id: 'idle', label: '放置养成' },
  { id: 'card', label: '策略卡牌' },
  { id: 'story', label: '互动剧情' },
  { id: 'tycoon', label: '模拟经营' },
  { id: 'party', label: '派对竞技' },
  { id: 'action', label: '动作射击' },
];

export const VIBES = [
  { id: 'all', label: '全部' },
  { id: 'relax', label: '轻松解压' },
  { id: 'strategy', label: '策略烧脑' },
  { id: 'story', label: '剧情沉浸' },
  { id: 'social', label: '多人互动' },
];

export const DEMOS = [
  {
    id: '01-match-merge',
    key: '1',
    title: '午夜特调',
    shortTitle: '午夜特调',
    developer: 'Afterhours Studio',
    categoryId: 'casual',
    categoryLabel: '消除合成',
    vibes: ['relax'],
    genre: '物理解压',
    tags: ['轻松解压', '高分挑战', '好友助力', '单手畅玩'],
    cover: coverMerge,
    icon: iconMerge,
    screenshots: [
      { url: coverMerge, caption: '水晶酒槽与 9 阶特调酒球' },
      { url: coverTycoon, caption: '微醺夜场氛围与光影质感' },
      { url: coverParty, caption: '碎晶爆发与连击合成体验' },
    ],
    baseRating: 9.2,
    ratingDist: [68, 20, 7, 3, 2],
    playCountBase: 142800,
    scoreUnit: '分',
    preferredViewport: 'portrait',
    editorialQuote: '把经典合成搬进带折射高光的水晶酒槽，碰撞清脆、连击上头，通勤三分钟刚好一局。',
    desc: '在黄铜玻璃酒槽中瞄准投放同阶特调球，碰撞即可层层合成为珍稀黄金王冠。每次连击都有清脆碎晶爆发，遇到瓶颈还能使用消球助力逆转局势。',
    devNote: '我们花了很多时间打磨球体碰撞的阻尼与清脆音效，希望每一次合成都像调酒师摇晃冰杯一样解压顺手。',
    href: './demos/01-match-merge/index.html',
    seedReviews: [
      {
        id: 'r-01-1',
        author: '调酒师阿泽',
        avatar: '🍹',
        rating: 5,
        playMinutes: 46,
        date: '2026-12-18',
        text: '物理手感比普通合成舒服太多，琥珀球合成玫瑰那一下碎晶爆开特别解压！竖屏玩也很顺手。',
        likes: 128,
      },
      {
        id: 'r-01-2',
        author: '夜猫子林林',
        avatar: '🌙',
        rating: 4,
        playMinutes: 22,
        date: '2026-12-19',
        text: '点开就能玩，很适合摸鱼和睡前来一局。希望后续能加一个“摇晃酒槽”道具和每周好友榜。',
        likes: 54,
      },
    ],
    seedLeaderboard: [
      { uid: 'npc-101', name: '微醺老张', avatar: '🍸', score: 2680, meta: '黄金王冠' },
      { uid: 'npc-102', name: '冰晶小鹿', avatar: '🦌', score: 1940, meta: '香槟 ×2' },
      { uid: 'npc-103', name: '晚风不醉', avatar: '✨', score: 1280, meta: '陈酿' },
      { uid: 'npc-104', name: 'Kira_99', avatar: '🎧', score: 860, meta: '玫瑰' },
    ],
  },
  {
    id: '02-idle-raising',
    key: '2',
    title: '星穹艺廊',
    shortTitle: '星穹艺廊',
    developer: 'Starlight 工坊',
    categoryId: 'idle',
    categoryLabel: '放置养成',
    vibes: ['relax'],
    genre: '舞台挂机',
    tags: ['自由视角', '离线收益', '舞台养成', '自动存档'],
    cover: lunaIdol,
    icon: iconLuna,
    screenshots: [
      { url: lunaIdol, caption: '露娜与大理石聚光灯主舞台' },
      { url: coverParty, caption: '扫射聚光灯柱与动态律动光环' },
      { url: coverTycoon, caption: '4 阶段境界突破解锁全新舞美' },
    ],
    baseRating: 8.9,
    ratingDist: [61, 23, 10, 4, 2],
    playCountBase: 98500,
    scoreUnit: '魅力',
    preferredViewport: 'desktop',
    editorialQuote: '可自由环绕欣赏的聚光灯舞台，每一次升级都会实打实长出新灯架与舞美，挂机也充满仪式感。',
    desc: '陪伴歌姬露娜从练习室一路登上星穹巡演舞台。拖拽旋转即可多角度欣赏舞台演出，升级灯架、音效与舞美不断提升魅力产出，离线 8 小时也能收获丰厚人气。',
    devNote: '我们希望放置养成不只是数字跳动，所以每次升级都会在舞台上新增真实的舞美装置，让你看得见露娜一步步成长。',
    href: './demos/02-idle-raising/index.html',
    seedReviews: [
      {
        id: 'r-02-1',
        author: '星光应援团',
        avatar: '🎤',
        rating: 5,
        playMinutes: 85,
        date: '2026-12-16',
        text: '舞台视角能自由转这点很加分，升级灯架非常有成就感，回来领离线收益也很爽。',
        likes: 93,
      },
      {
        id: 'r-02-2',
        author: '摸鱼达人',
        avatar: '☕',
        rating: 4,
        playMinutes: 34,
        date: '2026-12-20',
        text: '挂在副屏里看灯光扫来扫去挺治愈的，建议增加几套舞台配色皮肤切换。',
        likes: 41,
      },
    ],
    seedLeaderboard: [
      { uid: 'npc-201', name: '露娜头号粉', avatar: '🌟', score: 128400, meta: '星穹巡演' },
      { uid: 'npc-202', name: '舞台总监', avatar: '🎬', score: 64200, meta: '巅峰盛典' },
      { uid: 'npc-203', name: '青柠汽水', avatar: '🍋', score: 28900, meta: '闪耀Live' },
      { uid: 'npc-204', name: 'Echo', avatar: '🎵', score: 9400, meta: '霓虹首秀' },
    ],
  },
  {
    id: '03-card-battle',
    key: '3',
    title: '暗夜牌局',
    shortTitle: '暗夜牌局',
    developer: 'Velvet Table 工作室',
    categoryId: 'card',
    categoryLabel: '策略卡牌',
    vibes: ['strategy'],
    genre: '卡牌对决',
    tags: ['策略构筑', 'Boss 挑战', '协战大招', '全息卡面'],
    cover: victoriaBoss,
    icon: iconVictoria,
    screenshots: [
      { url: victoriaBoss, caption: '红桃女爵 · 维多利亚' },
      { url: cardAttack, caption: '绯红斩击 · 攻击系塔罗' },
      { url: cardDefense, caption: '曜石护盾 · 防御系塔罗' },
      { url: cardPoison, caption: '翡翠淬毒 · 持续伤害流' },
      { url: cardArcane, caption: '星辉奥术 · 爆发连锁卡' },
    ],
    baseRating: 9.4,
    ratingDist: [74, 17, 5, 2, 2],
    playCountBase: 118200,
    scoreUnit: '战力分',
    preferredViewport: 'desktop',
    editorialQuote: '全息倾斜反光的塔罗手牌配上立体牌桌与能量水晶，带来厚重爽快的 Boss 对决体验。',
    desc: '坐上暗夜丝绒牌桌，挑战强敌红桃女爵维多利亚。灵活搭配攻击、护盾与中毒卡牌，切换黑客或调酒师协战搭档，积满能量释放逆转战局的协战大招。',
    devNote: '我们为每张塔罗卡牌都绘制了专属插画和光影倾斜效果，让每一次抽牌与出牌都充满桌游仪式感。',
    href: './demos/03-card-battle/index.html',
    seedReviews: [
      {
        id: 'r-03-1',
        author: '打牌从不伏笔',
        avatar: '🃏',
        rating: 5,
        playMinutes: 64,
        date: '2026-12-17',
        text: '卡面插画质量很高，鼠标扫过去那个立体倾斜反光太对味了！中毒叠加流打女爵非常爽。',
        likes: 156,
      },
      {
        id: 'r-03-2',
        author: '老策略玩家',
        avatar: '♟️',
        rating: 5,
        playMinutes: 39,
        date: '2026-12-19',
        text: '能量水晶熄灭和点亮的反馈很直观，希望早日把双人联机约战也开放出来。',
        likes: 72,
      },
    ],
    seedLeaderboard: [
      { uid: 'npc-301', name: '暗夜赌神', avatar: '👑', score: 1760, meta: '4 回合速通' },
      { uid: 'npc-302', name: '红桃克星', avatar: '🗡️', score: 1580, meta: '6 回合 · 满血' },
      { uid: 'npc-303', name: '量子牌手', avatar: '🔮', score: 1390, meta: '7 回合' },
      { uid: 'npc-304', name: 'Momo', avatar: '🖤', score: 1120, meta: '9 回合' },
    ],
  },
  {
    id: '04-interactive-story',
    key: '4',
    title: '午夜列车 404',
    shortTitle: '午夜列车 404',
    developer: 'RainyWindow 剧场组',
    categoryId: 'story',
    categoryLabel: '互动剧情',
    vibes: ['story'],
    genre: '悬疑剧场',
    tags: ['剧情沉浸', '悬疑推理', '多分支结局', '限时抉择'],
    cover: storySuwan,
    icon: iconSuwan,
    screenshots: [
      { url: storySuwan, caption: '苏晚 · 404 列车关键见证者' },
      { url: storyLuchen, caption: '陆沉 · 掌握列车时刻表谜团' },
      { url: storyInformant, caption: '线人 · 藏于第四节车厢的秘密' },
    ],
    baseRating: 9.5,
    ratingDist: [78, 15, 4, 2, 1],
    playCountBase: 164900,
    scoreUnit: '探索分',
    preferredViewport: 'desktop',
    editorialQuote: '窗外雨滴滑落、霓虹光影摇曳，一段紧迫又浪漫的午夜悬疑旅程，让人一口气刷完四个结局。',
    desc: '零点四十分，暴雨敲打着 404 次午夜列车的车窗。在 10 秒限时抉择中权衡理智与心动，借助隐藏线索与剧情树回溯，揭开第四节车厢尘封的真相并收集 4 种结局明信片。',
    devNote: '灵感来自深夜末班车上模糊的雨窗霓虹。我们尽量把界面留给文字、呼吸感与角色眼神，希望你像看一场互动电影。',
    href: './demos/04-interactive-story/index.html',
    seedReviews: [
      {
        id: 'r-04-1',
        author: '推理迷小陈',
        avatar: '🔍',
        rating: 5,
        playMinutes: 51,
        date: '2026-12-15',
        text: '雨滴在车窗上滑落的氛围感绝了！10 秒倒计时选线索那一刻心跳加速，已集齐 4 个结局。',
        likes: 204,
      },
      {
        id: 'r-04-2',
        author: '文字冒险控',
        avatar: '📖',
        rating: 5,
        playMinutes: 29,
        date: '2026-12-20',
        text: '解开了第四节车厢隐藏线索，真相破晓结局非常浪漫，期待后续篇章！',
        likes: 87,
      },
    ],
    seedLeaderboard: [
      { uid: 'npc-401', name: '四结局收藏家', avatar: '🎫', score: 1185, meta: '4/4 结局' },
      { uid: 'npc-402', name: '苏晚守护者', avatar: '☔', score: 920, meta: '3/4 结局' },
      { uid: 'npc-403', name: '列车长404', avatar: '🚆', score: 660, meta: '2/4 结局' },
      { uid: 'npc-404', name: '雾夜行人', avatar: '🌫️', score: 410, meta: '1/4 结局' },
    ],
  },
  {
    id: '05-sim-tycoon',
    key: '5',
    title: '微醺天台',
    shortTitle: '微醺天台',
    developer: 'Skyline 沙盘社',
    categoryId: 'tycoon',
    categoryLabel: '模拟经营',
    vibes: ['relax', 'strategy'],
    genre: '露台建造',
    tags: ['自由建造', '昼夜光影', '好友互访', '自动存档'],
    cover: coverTycoon,
    icon: iconTycoon,
    screenshots: [
      { url: coverTycoon, caption: '都市天际线之上的立体露台庄园' },
      { url: coverMerge, caption: '升级吧台、卡座与霓虹喷泉提升人气' },
      { url: coverParty, caption: '一键切换午夜霓虹与日落黄昏' },
    ],
    baseRating: 9.0,
    ratingDist: [64, 22, 8, 4, 2],
    playCountBase: 87300,
    scoreUnit: '繁荣度',
    preferredViewport: 'desktop',
    editorialQuote: '把卡座摆在主舞台旁边就能触发联动加成，切换日落黄昏那一刻整座天台的氛围感直接拉满。',
    desc: '在城市天际线之上亲手打造你的微醺露台庄园。自由布置吧台、卡座、喷泉与舞台，观察往来宾客，随时切换日落黄昏或午夜霓虹，还可以拜访好友的豪华天台并点赞领礼包。',
    devNote: '为了让摆放更直观，我们加入了设施邻接舞台的收益加成，轻轻拖拽就能找到最赚钱又好看的布局。',
    href: './demos/05-sim-tycoon/index.html',
    seedReviews: [
      {
        id: 'r-05-1',
        author: '赛博包工头',
        avatar: '🏗️',
        rating: 5,
        playMinutes: 73,
        date: '2026-12-18',
        text: '黄昏模式太美了！小人在露台上端着发光酒杯走来走去很有生活气息，希望以后能扩建更大场地。',
        likes: 112,
      },
      {
        id: 'r-05-2',
        author: '建筑系小王',
        avatar: '📐',
        rating: 4,
        playMinutes: 27,
        date: '2026-12-20',
        text: '邻接舞台加成这个小机制不错，去参观好友满配天台一眼就学到怎么摆最赚钱。',
        likes: 49,
      },
    ],
    seedLeaderboard: [
      { uid: 'npc-501', name: '陆家嘴露台王', avatar: '🏙️', score: 18500, meta: '人气 640' },
      { uid: 'npc-502', name: '日落调色盘', avatar: '🌇', score: 12400, meta: '人气 480' },
      { uid: 'npc-503', name: '小鹿庄园', avatar: '🍸', score: 7800, meta: '人气 320' },
      { uid: 'npc-504', name: 'Leo', avatar: '✨', score: 4200, meta: '人气 190' },
    ],
  },
  {
    id: '06-party-quiz',
    key: '6',
    title: '微醺派对',
    shortTitle: '微醺派对',
    developer: 'Studio404 派对组',
    categoryId: 'party',
    categoryLabel: '派对竞技',
    vibes: ['social'],
    genre: '答题转盘',
    tags: ['多人互动', '聚会破冰', '限时抢答', '惩罚转盘'],
    cover: coverParty,
    icon: iconParty,
    screenshots: [
      { url: coverParty, caption: '聚光灯演播厅与 4 座抢答席位' },
      { url: coverTycoon, caption: '都市冷知识、职场与情感多题库' },
      { url: lunaIdol, caption: '惩罚大转盘与清脆拨片音效' },
    ],
    baseRating: 8.8,
    ratingDist: [58, 25, 11, 4, 2],
    playCountBase: 76400,
    scoreUnit: '分',
    preferredViewport: 'desktop',
    editorialQuote: '把好友聚会的破冰抢答与惩罚大转盘搬进演播厅，拨片咔哒声配上连击特效，气氛瞬间到位。',
    desc: '邀请好友加入同一房间来场 5 轮极速竞答！涵盖都市冷知识、职场吐槽与情感默契等趣味题库，赛后由垫底玩家转动大转盘接受惊喜惩罚，是聚会破冰的好搭档。',
    devNote: '我们把转盘的拨片咔哒声和减速手感调得格外真实，每次停下来的那一秒都能让全场屏住呼吸。',
    href: './demos/06-party-quiz/index.html',
    seedReviews: [
      {
        id: 'r-06-1',
        author: '社恐破冰师',
        avatar: '🎉',
        rating: 5,
        playMinutes: 41,
        date: '2026-12-16',
        text: '周五团建投屏玩了一晚上，转盘停下来那一刻全办公室都在欢呼，题目吐槽也很接地气！',
        likes: 88,
      },
      {
        id: 'r-06-2',
        author: '知识库达人',
        avatar: '🧠',
        rating: 4,
        playMinutes: 19,
        date: '2026-12-20',
        text: '抢答手感很脆，键盘 1-4 直接按特别快，希望以后能自定义惩罚转盘的文案。',
        likes: 37,
      },
    ],
    seedLeaderboard: [
      { uid: 'npc-601', name: '答题机器', avatar: '🏆', score: 920, meta: '5 连击' },
      { uid: 'npc-602', name: '雪莉本莉', avatar: '🦊', score: 780, meta: '4 连击' },
      { uid: 'npc-603', name: '职场百事通', avatar: '🦉', score: 650, meta: '3 连击' },
      { uid: 'npc-604', name: '喵喵抢答', avatar: '🐱', score: 490, meta: '2 连击' },
    ],
  },
  {
    id: '07-exam-rush',
    key: '7',
    title: '冲刺押题卷',
    shortTitle: '冲刺押题卷',
    developer: '晨光自习室',
    categoryId: 'action',
    categoryLabel: '动作射击',
    vibes: ['relax', 'strategy'],
    genre: '算术冲刺',
    tags: ['轻松解压', '高分挑战', '单手畅玩', '校园冲刺'],
    cover: examRushCover,
    icon: iconExamRush,
    screenshots: [
      { url: examRushCover, caption: '阳光备考长廊与红蓝算术翻盘门' },
      { url: examRushBoss, caption: '终极压轴卷魔王与考场拱门决战' },
      { url: examRushWeapons, caption: '五阶试卷进化与高能清屏笔锋' },
    ],
    baseRating: 9.3,
    ratingDist: [70, 19, 6, 3, 2],
    playCountBase: 112600,
    scoreUnit: '分',
    preferredViewport: 'portrait',
    editorialQuote: '把让人头皮发麻的扣分红门硬生生打成提分蓝门，升到押题密卷满屏扫题那一刻，比考完最后一科还解压！',
    desc: '阳光洒满备考冲刺长廊，距离铃响只剩最后九十秒！单指左右滑行躲避粗心红门，用连续发光笔锋把扣分门逆转为提分蓝门，击破封印书箱将试卷从随堂小测一路进化为考神押题密卷，率领分身小队横扫选择题方阵、完形重甲与函数大题，击败终极压轴卷魔王，向状元分数线发起冲刺！',
    devNote: '我们把刷题时的紧迫感做成了轻快明亮的阳光跑酷。最让人上头的瞬间，是差两步就要撞上扣分门时硬生生把它打翻成蓝门，希望每一局都能给你带来“稳稳提分”的痛快手感。',
    href: './demos/07-exam-rush/index.html',
    seedReviews: [
      {
        id: 'r-07-1',
        author: '熬夜刷题王',
        avatar: '✏️',
        rating: 5,
        playMinutes: 58,
        date: '2026-12-20',
        text: '把 -18 红门卡着最后一秒打成蓝门再拐进 ×2 那一下太爽了！刚打到 692 分上了清北线，继续冲状元！',
        likes: 164,
      },
      {
        id: 'r-07-2',
        author: '早八不迟到',
        avatar: '📚',
        rating: 5,
        playMinutes: 35,
        date: '2026-12-21',
        text: '画风好清爽，阳光照进走廊看着特别舒服。绿皮模拟卷切到紫金真题卷那一下清屏贼解压，通勤坐地铁刚好两局。',
        likes: 92,
      },
    ],
    seedLeaderboard: [
      { uid: 'npc-701', name: '理科状元阿航', avatar: '🏆', score: 738, meta: '状元 · 押题密卷' },
      { uid: 'npc-702', name: '清北保送生', avatar: '🎓', score: 696, meta: '清北线 · 64人' },
      { uid: 'npc-703', name: '数学满分开挂', avatar: '📐', score: 658, meta: '985 · 翻蓝6次' },
      { uid: 'npc-704', name: '林间小鹿', avatar: '🌟', score: 604, meta: '211 · 绿皮模拟' },
    ],
  },
];

export function getDemoById(id) {
  return DEMOS.find((d) => d.id === id) || null;
}

export function formatPlays(num) {
  if (num >= 10000) return `${(num / 10000).toFixed(1)}万`;
  return String(num);
}

export function formatSaveSummary(demoId, data) {
  if (!data || typeof data !== 'object') return '已有游玩记录';
  switch (demoId) {
    case '01-match-merge':
      return `最高得分 ${Number(data.bestScore || 0).toLocaleString()} 分`;
    case '02-idle-raising': {
      const stages = ['练习室', '霓虹首秀', '闪耀Live', '星穹巡演'];
      const stageName = stages[data.tier] || `第 ${(data.tier || 0) + 1} 阶段`;
      return `魅力 ${Number(data.charm || 0).toLocaleString()} · ${stageName}`;
    }
    case '04-interactive-story': {
      const endCount = Array.isArray(data.endings) ? data.endings.length : 0;
      return `已解锁 ${endCount} / 4 个结局`;
    }
    case '05-sim-tycoon': {
      const count = Array.isArray(data.layout) ? data.layout.length : 0;
      return `资金 $${Number(data.cash || 0).toLocaleString()} · ${count} 座设施`;
    }
    case '07-exam-rush': {
      const best = Number(data.bestScore || 0);
      const credits = Number(data.credits || 0);
      const tier = Math.min(5, Math.max(1, Number(data.bestWeaponTier || 1)));
      return `最高 ${best} 分 · 学分 ${credits} · 最高 T${tier}`;
    }
    default:
      return '进度已自动保存';
  }
}
