// 《冲刺押题卷》锁定版数值常量表（严格对齐 docs/clones/exam-rush/02-reskin-gdd.md）

export const WORLD = {
  LOGIC_WIDTH: 420,
  LOGIC_HEIGHT: 760,
  LANE_LEFT: 36,
  LANE_RIGHT: 384,
  LANE_WIDTH: 348,
  CENTER_SNAP_TOLERANCE: 10,
  PLAYER_Y: 615,
  SCROLL_SPEED_BASE: 240,
  SCROLL_SPEED_MAX: 360,
  MAX_LOGICAL_SQUAD: 9999,
  MAX_VISUAL_UNITS: 50,
  MAX_VISUAL_SHOOTERS: 18,
  INITIAL_SQUAD_BASE: 3,
  INITIAL_SQUAD_CAP: 18,
  HITBOX_RADIUS_MIN: 20,
  HITBOX_RADIUS_MAX: 58,
  IFRAME_HEAVY_SEC: 0.16,
  DAMAGE_POWER_EXP: 0.72,
  REVIVE_RESTORE_RATIO: 0.35,
  REVIVE_RESTORE_MIN: 12,
  REVIVE_INVULN_SEC: 2.2,
  BULLET_MAX_POOL: 180,
  BASE_FIRE_RATE: 3.6,
  MAX_FIRE_RATE: 12.0,
};

export const COLORS = {
  chalkIvory: '#F8FAFC',
  skyPen: '#2B8CFF',
  skyLight: '#E0F2FE',
  coralRed: '#FF5A5F',
  mintMock: '#1FD19A',
  markerGold: '#FFE14D',
  inkNavy: '#1E293B',
  royalPurple: '#7C5CFF',
  honorGold: '#F59E0B',
  amber: '#FB923C',
  sunCream: '#FEF3C7',
  gridTint: '#E2E8F0',
  uniformNavy: '#1E3A8A',
  backpackGold: '#FBBF24',
  glacierCyan: '#0EA5E9',
  deepRose: '#E11D48',
  clozeIndigo: '#312E81',
};

export const WEAPONS = [
  {
    tier: 1,
    id: 'quiz',
    name: '随堂小测',
    shortDesc: '精准单发墨点',
    fireRateMult: 1.0,
    projectiles: 1,
    damage: 10,
    weaponMult: 1.0,
    color: '#2B8CFF',
    accent: '#93C5FD',
    spreadWidth: 0,
    pierce: 1,
    aoeRadius: 0,
    bulletSpeed: 680,
  },
  {
    tier: 2,
    id: 'unit',
    name: '单元达标卷',
    shortDesc: '双发答题卡镖',
    fireRateMult: 1.12,
    projectiles: 2,
    damage: 13,
    weaponMult: 1.45,
    color: '#0EA5E9',
    accent: '#7DD3FC',
    spreadWidth: 26,
    pierce: 1,
    aoeRadius: 0,
    bulletSpeed: 720,
  },
  {
    tier: 3,
    id: 'mock_green',
    name: '绿皮模拟卷',
    shortDesc: '三向翠绿笔芒',
    fireRateMult: 1.28,
    projectiles: 3,
    damage: 16,
    weaponMult: 2.05,
    color: '#1FD19A',
    accent: '#6EE7B7',
    spreadWidth: 54,
    pierce: 1,
    aoeRadius: 0,
    bulletSpeed: 760,
  },
  {
    tier: 4,
    id: 'real_purple',
    name: '紫金真题卷',
    shortDesc: '四发穿透钢波',
    fireRateMult: 1.42,
    projectiles: 4,
    damage: 22,
    weaponMult: 2.85,
    color: '#7C5CFF',
    accent: '#DDD6FE',
    spreadWidth: 72,
    pierce: 2,
    aoeRadius: 0,
    bulletSpeed: 820,
  },
  {
    tier: 5,
    id: 'secret_gold',
    name: '考神押题密卷',
    shortDesc: '五发爆裂卷页',
    fireRateMult: 1.58,
    projectiles: 5,
    damage: 30,
    weaponMult: 3.9,
    color: '#F59E0B',
    accent: '#FFE14D',
    spreadWidth: 92,
    pierce: 2,
    aoeRadius: 44,
    bulletSpeed: 880,
  },
];

export const UPGRADES = [
  {
    id: 'startSquad',
    name: '初始分身',
    icon: '👥',
    baseCost: 60,
    growthFactor: 1.5,
    maxLevel: 10,
    formatGain: (lv) => `+${lv} 名`,
    formatNext: () => '+1 名',
  },
  {
    id: 'baseDamage',
    name: '答题笔锋',
    icon: '✒️',
    baseCost: 55,
    growthFactor: 1.45,
    maxLevel: 12,
    formatGain: (lv) => `+${lv * 10}%`,
    formatNext: () => '+10%',
  },
  {
    id: 'baseRate',
    name: '刷题手速',
    icon: '⚡',
    baseCost: 65,
    growthFactor: 1.48,
    maxLevel: 10,
    formatGain: (lv) => `+${lv * 6}%`,
    formatNext: () => '+6%',
  },
  {
    id: 'creditMult',
    name: '学分收益',
    icon: '⭐',
    baseCost: 75,
    growthFactor: 1.52,
    maxLevel: 8,
    formatGain: (lv) => `+${lv * 12}%`,
    formatNext: () => '+12%',
  },
];

export function getUpgradeCost(def, level) {
  return Math.round(def.baseCost * Math.pow(def.growthFactor, level));
}

export const RANKS = [
  {
    min: 705,
    title: '状元',
    stars: 3,
    color: '#F59E0B',
    bg: '#FEF3C7',
    tip: '满分卷面惊艳全场！晒出金榜挑战全服学霸！',
  },
  {
    min: 680,
    title: '清北线',
    stars: 3,
    color: '#7C5CFF',
    bg: '#EDE9FE',
    tip: '稳稳踏入顶尖学府门槛，就差一步登顶状元！',
  },
  {
    min: 620,
    title: '985',
    stars: 2,
    color: '#2B8CFF',
    bg: '#DBEAFE',
    tip: '发挥出色！再翻蓝两扇红门就能冲进清北线！',
  },
  {
    min: 560,
    title: '211',
    stars: 2,
    color: '#1FD19A',
    bg: '#D1FAE5',
    tip: '节奏很稳，升级答题笔锋后还能大幅提分！',
  },
  {
    min: 450,
    title: '本科线',
    stars: 1,
    color: '#FB923C',
    bg: '#FFEDD5',
    tip: '成功上岸！试着提前集火封印书箱进化试卷吧！',
  },
  {
    min: 0,
    title: '复读再战',
    stars: 0,
    color: '#FF5A5F',
    bg: '#FFE4E6',
    tip: '只差一点点就上岸了！整理错题，再来一局翻盘！',
  },
];

export function getRankByScore(score) {
  for (const r of RANKS) {
    if (score >= r.min) return r;
  }
  return RANKS[RANKS.length - 1];
}

export function getNextRank(score) {
  const ordered = [...RANKS].reverse();
  for (const r of ordered) {
    if (score < r.min) return r;
  }
  return null;
}

export const GATE_LIMITS = {
  addPosMax: 120,
  addNegFlipMax: 60,
  mulMax: 4,
  mulUpgradeShots: 14,
  divDowngradeShots: 16,
  rateMax: 55,
  dmgMax: 75,
};

export const STAGE_DEFS = [
  {
    id: 1,
    code: '1',
    name: '一模测试',
    shortName: '一模',
    duration: 50,
    targetLabel: '65s 节奏',
    baseSpeed: 230,
    bossName: '解析几何巨兽',
    bossHp: 1450,
    bossStyle: 'geo',
    bossSummonEvery: 6.5,
    bossChargeEvery: 9.0,
    shotsPerStepPos: 3,
    shotsPerStepNeg: 3,
    stepPos: 1,
    stepNeg: 1,
  },
  {
    id: 2,
    code: '2',
    name: '二模冲刺',
    shortName: '二模',
    duration: 58,
    targetLabel: '75s 节奏',
    baseSpeed: 245,
    bossName: '压轴函数领主',
    bossHp: 3400,
    bossStyle: 'func',
    bossSummonEvery: 5.8,
    bossChargeEvery: 8.0,
    shotsPerStepPos: 4,
    shotsPerStepNeg: 4,
    stepPos: 1,
    stepNeg: 1,
  },
  {
    id: 3,
    code: '3',
    name: '终极押题',
    shortName: '终极押题',
    duration: 66,
    targetLabel: '85s 节奏',
    baseSpeed: 260,
    bossName: '终极压轴卷魔王',
    bossHp: 7800,
    bossStyle: 'final',
    bossSummonEvery: 5.0,
    bossChargeEvery: 7.5,
    shotsPerStepPos: 4,
    shotsPerStepNeg: 5,
    stepPos: 2,
    stepNeg: 2,
  },
  {
    id: 0,
    code: '∞',
    name: '考神拉练',
    shortName: '无尽拉练',
    duration: 9999,
    targetLabel: '无限波次',
    baseSpeed: 245,
    bossName: '押题巨神兵',
    bossHp: 1800,
    bossStyle: 'final',
    bossSummonEvery: 5.5,
    bossChargeEvery: 8.0,
    shotsPerStepPos: 4,
    shotsPerStepNeg: 4,
    stepPos: 2,
    stepNeg: 1,
    endless: true,
  },
];

// 三关波次事件脚本（按 runTime 秒触发）
export const STAGE_SCRIPTS = {
  1: [
    { t: 2.2, speed: 230, fn: 'weaponBox', hp: 30, targetTier: 2, x: 210 },
    { t: 4.5, fn: 'mcqRow', count: 5, hp: 10 },
    { t: 7.0, fn: 'gatePair', left: { type: 'add_pos', value: 6 }, right: { type: 'add_neg', value: -5 } },
    { t: 11.2, fn: 'allyBox', hp: 26, bonus: 4, x: 132 },
    { t: 11.5, fn: 'mcqWave', count: 6, hp: 12, xBias: 270 },
    { t: 15.0, speed: 245, fn: 'gatePair', left: { type: 'add_neg', value: -7 }, right: { type: 'add_pos', value: 9 } },
    { t: 17.5, fn: 'gatePair', left: { type: 'mul_pos', value: 2 }, right: { type: 'add_pos', value: 14 } },
    { t: 20.5, fn: 'mcqWave', count: 8, hp: 13 },
    { t: 22.8, fn: 'weaponBox', hp: 75, targetTier: 3, x: 210 },
    { t: 27.0, fn: 'gatePair', left: { type: 'buff_rate', value: 15 }, right: { type: 'add_neg', value: -10 } },
    { t: 30.2, fn: 'bombBox', hp: 32, dmg: 200, x: 210 },
    { t: 31.8, fn: 'mcqWave', count: 12, hp: 14 },
    { t: 35.0, speed: 260, fn: 'cloze', hp: 92, x: 124 },
    { t: 37.2, fn: 'gatePair', left: { type: 'mul_pos', value: 2 }, right: { type: 'add_pos', value: 18 } },
    { t: 40.5, fn: 'allyBox', hp: 46, bonus: 6, x: 290 },
    { t: 42.8, fn: 'funcRush', count: 3, hp: 26 },
    { t: 46.2, fn: 'coinBox', hp: 36, coins: 22, x: 290 },
    { t: 47.6, fn: 'gatePair', left: { type: 'add_neg', value: -14 }, right: { type: 'add_pos', value: 10 } },
    { t: 50.0, fn: 'spawnBoss' },
  ],
  2: [
    { t: 2.2, speed: 245, fn: 'weaponBox', hp: 55, targetTier: 2, x: 210 },
    { t: 5.0, fn: 'mcqWave', count: 7, hp: 16 },
    { t: 7.8, fn: 'gatePair', left: { type: 'add_neg', value: -8 }, right: { type: 'add_pos', value: 10 } },
    { t: 12.2, fn: 'geoShield', hp: 110, shield: 50, x: 150 },
    { t: 13.0, fn: 'allyBox', hp: 48, bonus: 6, x: 270 },
    { t: 16.8, fn: 'gatePair', left: { type: 'buff_dmg', value: 18 }, right: { type: 'add_neg', value: -12 } },
    { t: 19.0, speed: 265, fn: 'mcqWave', count: 10, hp: 19 },
    { t: 21.6, fn: 'bombBox', hp: 52, dmg: 260, x: 210 },
    { t: 23.0, fn: 'gatePair', left: { type: 'mul_pos', value: 2 }, right: { type: 'add_pos', value: 20 } },
    { t: 27.6, fn: 'weaponBox', hp: 115, targetTier: 3, x: 150 },
    { t: 29.0, fn: 'mcqWave', count: 10, hp: 22 },
    { t: 33.4, fn: 'gatePair', left: { type: 'div_neg', value: 2 }, right: { type: 'add_neg', value: -14 } },
    { t: 37.8, fn: 'funcRush', count: 4, hp: 40 },
    { t: 40.2, fn: 'weaponBox', hp: 170, targetTier: 4, x: 270 },
    { t: 42.5, speed: 280, fn: 'clozePair', hp: 155 },
    { t: 44.8, fn: 'mcqWave', count: 16, hp: 24 },
    { t: 50.6, fn: 'gatePair', left: { type: 'mul_pos', value: 3, tough: true }, right: { type: 'mul_pos', value: 2 } },
    { t: 54.0, fn: 'coinBox', hp: 58, coins: 34, x: 132 },
    { t: 55.6, fn: 'gatePair', left: { type: 'add_neg', value: -18 }, right: { type: 'buff_rate', value: 20 } },
    { t: 58.0, fn: 'spawnBoss' },
  ],
  3: [
    { t: 2.2, speed: 260, fn: 'weaponBox', hp: 90, targetTier: 2, x: 210 },
    { t: 5.0, fn: 'mcqWave', count: 9, hp: 26 },
    { t: 7.8, fn: 'gatePair', left: { type: 'add_neg', value: -12 }, right: { type: 'add_pos', value: 14 } },
    { t: 12.6, fn: 'allyBox', hp: 72, bonus: 8, x: 128 },
    { t: 13.4, fn: 'mcqWave', count: 12, hp: 28 },
    { t: 18.6, fn: 'gatePair', left: { type: 'mul_pos', value: 2 }, right: { type: 'buff_dmg', value: 22 } },
    { t: 20.5, speed: 280, fn: 'funcRush', count: 3, hp: 54 },
    { t: 23.6, fn: 'weaponBox', hp: 150, targetTier: 3, x: 210 },
    { t: 29.0, fn: 'gatePair', left: { type: 'div_neg', value: 3 }, right: { type: 'add_neg', value: -18 } },
    { t: 33.4, fn: 'bombBox', hp: 82, dmg: 360, x: 210 },
    { t: 35.0, fn: 'clozePair', hp: 235 },
    { t: 37.8, fn: 'weaponBox', hp: 205, targetTier: 4, x: 292 },
    { t: 42.6, fn: 'gatePair', left: { type: 'mul_pos', value: 2 }, right: { type: 'add_pos', value: 26 } },
    { t: 45.0, fn: 'geoPair', hp: 180, shield: 90 },
    { t: 48.5, speed: 300, fn: 'weaponBox', hp: 260, targetTier: 5, x: 210 },
    { t: 54.5, fn: 'funcRush', count: 5, hp: 66 },
    { t: 56.5, fn: 'clozePair', hp: 290 },
    { t: 60.5, fn: 'bombBox', hp: 110, dmg: 420, x: 128 },
    { t: 61.5, fn: 'coinBox', hp: 90, coins: 45, x: 292 },
    { t: 62.8, fn: 'gatePair', left: { type: 'mul_pos', value: 3, tough: true }, right: { type: 'buff_rate', value: 25 } },
    { t: 66.0, fn: 'spawnBoss' },
  ],
};

export function calcExamScore({
  progressRatio,
  cleared,
  remainingSquad,
  maxWeaponTier,
  flippedRedGates,
  timeBonus,
}) {
  return Math.round(
    Math.min(1, Math.max(0, progressRatio)) * 420 +
      (cleared ? 120 : 0) +
      Math.min(130, Math.sqrt(Math.max(0, remainingSquad)) * 14) +
      maxWeaponTier * 16 +
      Math.min(80, flippedRedGates * 12) +
      Math.min(40, Math.max(0, timeBonus)),
  );
}

export function calcEndlessScore({ wave, peakSquad, bossesDefeated }) {
  return (
    Math.min(750, Math.round(280 + wave * 38)) +
    wave * 80 +
    Math.round(peakSquad * 1.2) +
    bossesDefeated * 180
  );
}

export function calcCreditsEarned({ stage, cleared, progressRatio, remainingSquad, bonusCoins, creditMult }) {
  const base = cleared
    ? 90 + stage * 45 + Math.min(200, Math.floor(remainingSquad * 1.4))
    : Math.round((90 + stage * 45) * (0.35 + 0.2 * Math.min(1, progressRatio)));
  return Math.round((base + bonusCoins) * creditMult);
}

export const SEED_BOARD = [
  { name: '理科状元阿航', avatar: '🏆', score: 738 },
  { name: '清北保送生', avatar: '🎓', score: 696 },
  { name: '数学满分开挂', avatar: '📐', score: 658 },
  { name: '林间小鹿', avatar: '🌟', score: 604 },
];

export const DEFAULT_SAVE = {
  credits: 80,
  bestScore: 0,
  clearedStages: [],
  bestWeaponTier: 1,
  endlessBestWave: 0,
  upgrades: {
    startSquad: 0,
    baseDamage: 0,
    baseRate: 0,
    creditMult: 0,
  },
};
