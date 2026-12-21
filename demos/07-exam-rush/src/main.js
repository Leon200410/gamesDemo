import { h5api } from '../../../shared/platform-sdk.js';
import { mountPerfHud } from '../../../shared/perf-hud.js';
import { sound } from '../../../shared/sound.js';
import {
  WORLD,
  COLORS,
  WEAPONS,
  UPGRADES,
  STAGE_DEFS,
  STAGE_SCRIPTS,
  GATE_LIMITS,
  SEED_BOARD,
  DEFAULT_SAVE,
  getUpgradeCost,
  getRankByScore,
  getNextRank,
  calcExamScore,
  calcEndlessScore,
  calcCreditsEarned,
} from './config.js';

// 初始化 TapPlay SDK 与独立返回/静音胶囊（嵌入宿主时自动隐藏）
mountPerfHud({ engineLabel: 'Canvas 2D' });
if (window.parent === window) {
  document.documentElement.classList.add('is-standalone');
  document.body.classList.add('is-standalone');
}

// ==================== DOM 引用 ====================
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const canvasFrame = document.getElementById('canvas-frame');
const stageColumn = document.querySelector('.stage-column');

const battleHud = document.getElementById('battle-hud');
const touchBar = document.getElementById('touch-bar');
const titleOverlay = document.getElementById('title-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const reviveOverlay = document.getElementById('revive-overlay');
const resultOverlay = document.getElementById('result-overlay');
const shareOverlay = document.getElementById('share-overlay');
const toastEl = document.getElementById('toast');

const btnPause = document.getElementById('btn-pause');
const hudStageLabel = document.getElementById('hud-stage-label');
const hudProgressPct = document.getElementById('hud-progress-pct');
const hudProgressFill = document.getElementById('hud-progress-fill');
const hudScore = document.getElementById('hud-score');
const hudWeaponPill = document.getElementById('hud-weapon-pill');
const hudCreditPill = document.getElementById('hud-credit-pill');
const hudFlipPill = document.getElementById('hud-flip-pill');
const hudFeverPill = document.getElementById('hud-fever-pill');
const bossBar = document.getElementById('boss-bar');
const bossNameEl = document.getElementById('boss-name');
const bossHpText = document.getElementById('boss-hp-text');
const bossHpFill = document.getElementById('boss-hp-fill');

const walletCredits = document.getElementById('wallet-credits');
const stagePicker = document.getElementById('stage-picker');
const prepBestScore = document.getElementById('prep-best-score');
const prepStartSquad = document.getElementById('prep-start-squad');
const upgradesGrid = document.getElementById('upgrades-grid');
const btnBoostPrep = document.getElementById('btn-boost-prep');
const boostPrepLabel = document.getElementById('boost-prep-label');
const btnStart = document.getElementById('btn-start');

const btnResume = document.getElementById('btn-resume');
const btnPauseRestart = document.getElementById('btn-pause-restart');
const btnPauseHome = document.getElementById('btn-pause-home');

const reviveCountPreview = document.getElementById('revive-count-preview');
const btnReviveBoost = document.getElementById('btn-revive-boost');
const btnReviveSkip = document.getElementById('btn-revive-skip');

const resultStamp = document.getElementById('result-stamp');
const resultKicker = document.getElementById('result-kicker');
const resultScore = document.getElementById('result-score');
const resultStars = document.getElementById('result-stars');
const resultTip = document.getElementById('result-tip');
const resultRulerFill = document.getElementById('result-ruler-fill');
const resCredits = document.getElementById('res-credits');
const resWeapon = document.getElementById('res-weapon');
const resFlips = document.getElementById('res-flips');
const resFourthLabel = document.getElementById('res-fourth-label');
const resFourthVal = document.getElementById('res-fourth-val');
const btnResultPrimary = document.getElementById('btn-result-primary');
const btnResultHome = document.getElementById('btn-result-home');
const btnResultShare = document.getElementById('btn-result-share');

const btnCloseShare = document.getElementById('btn-close-share');
const posterScore = document.getElementById('poster-score');
const posterRank = document.getElementById('poster-rank');
const posterDesc = document.getElementById('poster-desc');
const shareUrlInput = document.getElementById('share-url-input');
const btnCopyLink = document.getElementById('btn-copy-link');

// 桌面侧翼栏 DOM
const deskWeaponBadge = document.getElementById('desk-weapon-badge');
const deskWeaponTier = document.getElementById('desk-weapon-tier');
const deskWeaponName = document.getElementById('desk-weapon-name');
const deskWeaponDesc = document.getElementById('desk-weapon-desc');
const deskTierDots = document.getElementById('desk-tier-dots');
const deskBuffRate = document.getElementById('desk-buff-rate');
const deskBuffDmg = document.getElementById('desk-buff-dmg');
const deskFeverState = document.getElementById('desk-fever-state');
const deskScore = document.getElementById('desk-score');
const deskRankBadge = document.getElementById('desk-rank-badge');
const deskRankGap = document.getElementById('desk-rank-gap');
const deskRulerFill = document.getElementById('desk-ruler-fill');
const deskSquad = document.getElementById('desk-squad');
const deskFlips = document.getElementById('desk-flips');
const deskCoins = document.getElementById('desk-coins');
const deskKills = document.getElementById('desk-kills');
const deskLeaderboard = document.getElementById('desk-leaderboard');

// ==================== 存档与工具状态 ====================
let saveData = normalizeSave(DEFAULT_SAVE);
let selectedStageId = 1;
let prepBoostReady = false; // 考前助力：本局 +5 人且起手 T2
let toastTimer = null;

function normalizeSave(raw) {
  const base = raw && typeof raw === 'object' ? raw : {};
  const u = base.upgrades && typeof base.upgrades === 'object' ? base.upgrades : {};
  return {
    credits: Math.max(0, Math.round(Number(base.credits ?? DEFAULT_SAVE.credits))),
    bestScore: Math.max(0, Math.round(Number(base.bestScore ?? 0))),
    clearedStages: Array.isArray(base.clearedStages)
      ? [...new Set(base.clearedStages.map(Number).filter((n) => n >= 1 && n <= 3))]
      : [],
    bestWeaponTier: Math.min(5, Math.max(1, Math.round(Number(base.bestWeaponTier ?? 1)))),
    endlessBestWave: Math.max(0, Math.round(Number(base.endlessBestWave ?? 0))),
    upgrades: {
      startSquad: clampInt(u.startSquad, 0, 10),
      baseDamage: clampInt(u.baseDamage, 0, 12),
      baseRate: clampInt(u.baseRate, 0, 10),
      creditMult: clampInt(u.creditMult, 0, 8),
    },
  };
}

function clampInt(val, min, max) {
  const n = Math.round(Number(val) || 0);
  return Math.max(min, Math.min(max, n));
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function showToast(msg, duration = 2200) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, duration);
}

function persistSave(force = false) {
  h5api.saveCloudData(saveData, { force });
}

// 音频节流，防止高频弹幕破音
const sfxLast = { tick: 0, hit: 0, coin: 0 };
function playTickThrottled() {
  const now = performance.now();
  if (now - sfxLast.tick >= 60) {
    sfxLast.tick = now;
    sound.playTick();
  }
}
function playHitThrottled() {
  const now = performance.now();
  if (now - sfxLast.hit >= 72) {
    sfxLast.hit = now;
    sound.playHit();
  }
}
function playCoinThrottled() {
  const now = performance.now();
  if (now - sfxLast.coin >= 85) {
    sfxLast.coin = now;
    sound.playCoin();
  }
}

// ==================== 2.5D 透视坐标投影 ====================
const view = {
  cssW: 420,
  cssH: 760,
  dpr: 1,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
};

function resizeCanvas() {
  // 基于稳定的外层容器尺寸计算，绝不读取 canvas 自身放大后的尺寸以免形成反馈循环
  const hostW = stageColumn ? stageColumn.clientWidth : window.innerWidth;
  const hostH = stageColumn ? stageColumn.clientHeight : window.innerHeight;
  const rectW = canvasFrame.clientWidth || hostW;
  const rectH = canvasFrame.clientHeight || hostH;
  const isMobile = window.innerWidth <= 600;
  const w = Math.max(240, Math.round(isMobile ? Math.min(rectW, window.innerWidth) : Math.min(rectW, hostW)));
  const h = Math.max(360, Math.round(isMobile ? Math.min(rectH, window.innerHeight) : rectH));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (w === view.cssW && h === view.cssH && dpr === view.dpr && canvas.width === Math.round(w * dpr)) {
    return;
  }
  view.cssW = w;
  view.cssH = h;
  view.dpr = dpr;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);

  const scaleX = w / WORLD.LOGIC_WIDTH;
  const scaleY = h / WORLD.LOGIC_HEIGHT;
  // 宽屏或接近比例时铺满核心宽度；过窄手机保证跑道绝不左右裁切
  view.scale = Math.min(scaleX, scaleY);
  view.offsetX = (w - WORLD.LOGIC_WIDTH * view.scale) * 0.5;
  view.offsetY = (h - WORLD.LOGIC_HEIGHT * view.scale) * 0.5;
}

// 将逻辑跑道坐标 (lx, ly) 映射到带 2.5D 纵深感的画布逻辑坐标
function projScale(ly) {
  const t = clamp((ly + 30) / (WORLD.LOGIC_HEIGHT + 30), 0, 1.15);
  return 0.58 + 0.45 * Math.pow(t, 1.06);
}

function proj(lx, ly) {
  const s = projScale(ly);
  const cx = WORLD.LOGIC_WIDTH * 0.5;
  const py = 58 + (ly / WORLD.LOGIC_HEIGHT) * (WORLD.LOGIC_HEIGHT - 58);
  return {
    x: cx + (lx - cx) * s,
    y: py,
    s,
  };
}

function screenToLogicX(clientX) {
  const rect = canvas.getBoundingClientRect();
  const px = clientX - rect.left;
  const lx = (px - view.offsetX) / view.scale;
  const s = projScale(WORLD.PLAYER_Y);
  const cx = WORLD.LOGIC_WIDTH * 0.5;
  return cx + (lx - cx) / s;
}

// ==================== 核心游戏状态 ====================
const state = {
  mode: 'title', // 'title' | 'playing' | 'paused' | 'revive' | 'result'
  stageDef: STAGE_DEFS[0],
  runTime: 0,
  scrollDist: 0,
  scrollSpeed: WORLD.SCROLL_SPEED_BASE,
  scriptIdx: 0,
  wave: 1,
  endlessTimer: 0,
  endlessWaveTimer: 0,
  endlessBossPending: false,
  bossesDefeated: 0,

  squad: 3,
  peakSquad: 3,
  squadX: WORLD.LOGIC_WIDTH * 0.5,
  targetX: WORLD.LOGIC_WIDTH * 0.5,
  visualUnits: [], // { pop: 0..1 }

  weaponTier: 1,
  maxWeaponTier: 1,
  gateRateBonus: 0, // 百分比整数 e.g. 15 = +15%
  gateDmgBonus: 0,
  feverTimer: 0,
  invulnTimer: 0,
  heavyIframe: 0,
  hitstopTimer: 0,
  fireCooldown: 0,

  reviveUsed: false,
  bonusCoins: 0,
  flippedRedGates: 0,
  kills: 0,
  currentScore: 0,
  lastResult: null,
  weaponMaxReported: false,

  shakeTimer: 0,
  shakeIntensity: 0,
  hurtFlash: 0,
  whiteFlash: 0,

  gatePairs: [],
  boxes: [],
  enemies: [],
  boss: null,
  bullets: [],
  particles: [],
  rings: [],
  floaters: [],
  bgSheets: [],

  nextPairId: 1,
  nextEntityId: 1,
  lastHudSync: 0,
  animClock: 0,
};

// 初始化漂浮背景纸页装饰
function initBgSheets() {
  state.bgSheets = [];
  for (let i = 0; i < 14; i++) {
    state.bgSheets.push({
      x: Math.random() * WORLD.LOGIC_WIDTH,
      y: Math.random() * WORLD.LOGIC_HEIGHT,
      w: 10 + Math.random() * 10,
      h: 13 + Math.random() * 11,
      vy: 42 + Math.random() * 55,
      sway: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI,
      alpha: 0.16 + Math.random() * 0.18,
    });
  }
}
initBgSheets();

// 预分配弹幕池
const bulletPool = [];
function spawnBullet(x, y, vx, vy, dmg, pierce, aoeRadius, tier, color, accent) {
  if (state.bullets.length >= WORLD.BULLET_MAX_POOL) return;
  const b = bulletPool.pop() || {};
  b.x = x;
  b.y = y;
  b.vx = vx;
  b.vy = vy;
  b.dmg = dmg;
  b.pierce = pierce;
  b.aoeRadius = aoeRadius;
  b.tier = tier;
  b.color = color;
  b.accent = accent;
  b.hitIds = new Set();
  b.life = 1.6;
  state.bullets.push(b);
}
function recycleBullet(idx) {
  const b = state.bullets[idx];
  state.bullets.splice(idx, 1);
  if (bulletPool.length < WORLD.BULLET_MAX_POOL) {
    b.hitIds.clear();
    bulletPool.push(b);
  }
}

// ==================== 特效辅助 ====================
function triggerShake(intensity = 4, duration = 0.12) {
  state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
  state.shakeTimer = Math.max(state.shakeTimer, duration);
}

function spawnRing(x, y, maxR, color, duration = 0.28, lineWidth = 4) {
  if (state.rings.length > 24) state.rings.shift();
  state.rings.push({ x, y, r: 8, maxR, color, life: duration, maxLife: duration, lineWidth });
}

function spawnParticles(x, y, count, color, kind = 'confetti', speedScale = 1) {
  for (let i = 0; i < count; i++) {
    if (state.particles.length > 160) state.particles.shift();
    const ang = Math.random() * Math.PI * 2;
    const spd = (55 + Math.random() * 145) * speedScale;
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 45,
      size: kind === 'check' ? 12 + Math.random() * 6 : 4 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 10,
      color,
      kind,
      life: 0.38 + Math.random() * 0.34,
      maxLife: 0.72,
    });
  }
}

function spawnFloater(x, y, text, color = COLORS.inkNavy, size = 15, life = 0.65) {
  if (state.floaters.length > 28) state.floaters.shift();
  state.floaters.push({ x, y, text, color, size, life, maxLife: life, vy: -52 });
}

function getCurrentSquadRadius() {
  const count = Math.max(1, Math.min(WORLD.MAX_VISUAL_UNITS, state.squad));
  const t = Math.sqrt((count - 1) / (WORLD.MAX_VISUAL_UNITS - 1));
  return WORLD.HITBOX_RADIUS_MIN + (WORLD.HITBOX_RADIUS_MAX - WORLD.HITBOX_RADIUS_MIN) * t;
}

function syncVisualUnits() {
  const target = Math.min(WORLD.MAX_VISUAL_UNITS, Math.max(0, Math.floor(state.squad)));
  while (state.visualUnits.length < target) {
    state.visualUnits.push({ pop: 0.2 });
  }
  if (state.visualUnits.length > target) {
    state.visualUnits.length = target;
  }
}

function applySquadDelta(delta, showFloat = true) {
  if (delta === 0) return;
  const prev = state.squad;
  state.squad = clamp(Math.floor(state.squad + delta), 0, WORLD.MAX_LOGICAL_SQUAD);
  if (state.squad > state.peakSquad) state.peakSquad = state.squad;
  syncVisualUnits();

  if (showFloat && state.squad !== prev) {
    const diff = state.squad - prev;
    if (diff > 0) {
      spawnFloater(state.squadX, WORLD.PLAYER_Y - 50, `+${diff}`, '#059669', 18, 0.7);
      spawnRing(state.squadX, WORLD.PLAYER_Y, 44, COLORS.skyPen, 0.25, 3);
    } else {
      spawnFloater(state.squadX, WORLD.PLAYER_Y - 46, `${diff}`, COLORS.coralRed, 18, 0.65);
      state.hurtFlash = Math.min(1, state.hurtFlash + 0.65);
      triggerShake(4.5, 0.12);
    }
  }

  if (state.squad <= 0 && state.mode === 'playing') {
    handleSquadDepleted();
  }
}

// ==================== 实体生成工厂 ====================
function makeGateObj(side, def, stageDef, waveScale = 1) {
  const isLeft = side === 'left';
  const xMin = isLeft ? WORLD.LANE_LEFT : WORLD.LOGIC_WIDTH * 0.5;
  const xMax = isLeft ? WORLD.LOGIC_WIDTH * 0.5 : WORLD.LANE_RIGHT;
  let value = def.value;
  if (stageDef.endless && def.type === 'add_neg') {
    value = -Math.min(60, Math.round(Math.abs(value) * (1 + (state.wave - 1) * 0.14)));
  } else if (stageDef.endless && def.type === 'add_pos') {
    value = Math.min(GATE_LIMITS.addPosMax, Math.round(value * (1 + (state.wave - 1) * 0.08)));
  }
  return {
    side,
    xMin,
    xMax,
    x: (xMin + xMax) * 0.5,
    w: xMax - xMin - 8,
    type: def.type,
    value,
    shots: 0,
    tough: Boolean(def.tough),
    pop: 0,
    flash: 0,
    flipped: false,
    chosen: false,
    waveScale,
  };
}

function spawnGatePair(leftDef, rightDef) {
  const pair = {
    id: state.nextPairId++,
    y: -30,
    resolved: false,
    fadeTimer: 0,
    left: makeGateObj('left', leftDef, state.stageDef),
    right: makeGateObj('right', rightDef, state.stageDef),
  };
  state.gatePairs.push(pair);
}

function spawnBox(kind, opts = {}) {
  const waveMult = state.stageDef.endless ? Math.pow(1.18, state.wave - 1) : 1;
  const maxHp = Math.max(12, Math.round((opts.hp || 40) * waveMult));
  state.boxes.push({
    id: state.nextEntityId++,
    kind, // 'weapon' | 'ally' | 'bomb' | 'coin'
    x: opts.x ?? WORLD.LOGIC_WIDTH * 0.5,
    y: opts.y ?? -32,
    w: kind === 'weapon' ? 68 : 56,
    h: 52,
    hp: maxHp,
    maxHp,
    targetTier: opts.targetTier || Math.min(5, state.weaponTier + 1),
    bonus: opts.bonus || 6,
    dmg: opts.dmg || 220,
    coins: opts.coins || 25,
    hitFlash: 0,
    pop: 0,
    dead: false,
  });
}

function spawnEnemy(kind, opts = {}) {
  const waveMult = state.stageDef.endless ? Math.pow(1.22, state.wave - 1) : 1;
  const maxHp = Math.max(8, Math.round((opts.hp || 12) * waveMult));
  const shieldMax = opts.shield ? Math.round(opts.shield * waveMult) : 0;
  const sizeMap = {
    mcq: 28,
    cloze: 48,
    func: 32,
    geo: 44,
  };
  state.enemies.push({
    id: state.nextEntityId++,
    kind, // 'mcq' | 'cloze' | 'func' | 'geo'
    x: opts.x ?? WORLD.LANE_LEFT + 40 + Math.random() * (WORLD.LANE_WIDTH - 80),
    y: opts.y ?? -28,
    size: sizeMap[kind] || 30,
    hp: maxHp,
    maxHp,
    shield: shieldMax,
    shieldMax,
    letter: ['A', 'B', 'C', 'D'][Math.floor(Math.random() * 4)],
    speedMult: kind === 'cloze' ? 0.62 : kind === 'geo' ? 0.72 : 1.0,
    chargeState: kind === 'func' ? 'approach' : 'none', // 'approach' | 'warn' | 'dash'
    warnTimer: 0,
    hitFlash: 0,
    knockY: 0,
    dead: false,
    scoreValue: kind === 'mcq' ? 12 : kind === 'cloze' ? 55 : kind === 'func' ? 32 : 80,
    touchPenalty: opts.touchPenalty || (kind === 'cloze' ? 5 : kind === 'geo' ? 5 : kind === 'func' ? 3 : 1),
  });
}

function spawnMcqWave(count, hp, xBias = null) {
  const cols = Math.min(6, Math.max(3, Math.ceil(count / 2)));
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    let x;
    if (xBias !== null) {
      x = clamp(xBias + (col - 1) * 34 + (Math.random() - 0.5) * 14, WORLD.LANE_LEFT + 28, WORLD.LANE_RIGHT - 28);
    } else {
      const span = WORLD.LANE_WIDTH - 56;
      x = WORLD.LANE_LEFT + 28 + (cols === 1 ? span * 0.5 : (col / (cols - 1)) * span) + (Math.random() - 0.5) * 14;
    }
    spawnEnemy('mcq', { x, y: -26 - row * 40 - Math.random() * 14, hp });
  }
}

function spawnBoss() {
  if (state.boss) return;
  const sd = state.stageDef;
  const bossScale = sd.endless ? Math.pow(1.55, Math.max(0, Math.floor(state.wave / 3) - 1)) : 1;
  const maxHp = Math.round(sd.bossHp * bossScale);
  state.boss = {
    id: state.nextEntityId++,
    name: sd.endless ? `${sd.bossName}·W${state.wave}` : sd.bossName,
    style: sd.bossStyle,
    x: WORLD.LOGIC_WIDTH * 0.5,
    y: -80,
    targetY: 162,
    w: 166,
    h: 92,
    hp: maxHp,
    maxHp,
    dir: 1,
    hitFlash: 0,
    summonTimer: 3.2,
    chargeTimer: sd.bossChargeEvery * 0.72,
    chargeState: 'idle', // 'idle' | 'warn' | 'dash' | 'return'
    chargeX: WORLD.LOGIC_WIDTH * 0.5,
    chargeWarnTimer: 0,
    rage: false,
    phaseTime: 0,
    shockwaveDone: false,
  };
  // 进入 Boss 战时退场全部未结算算术门与残余书箱，确保跑道开阔且子弹 100% 稳定命中 Boss
  for (const pair of state.gatePairs) {
    pair.resolved = true;
    pair.fadeTimer = Math.min(pair.fadeTimer || 0.22, 0.22);
  }
  state.boxes = [];
  bossBar.classList.remove('hidden');
  bossNameEl.textContent = state.boss.name;
  showToast(`⚠️ 压轴题登场：${state.boss.name}`, 2400);
  triggerShake(5, 0.25);
  sound.playShield();
}

function executeScriptEvent(ev) {
  if (ev.speed) state.scrollSpeed = ev.speed;
  switch (ev.fn) {
    case 'gatePair':
      spawnGatePair(ev.left, ev.right);
      break;
    case 'weaponBox':
      spawnBox('weapon', { x: ev.x, hp: ev.hp, targetTier: ev.targetTier });
      break;
    case 'allyBox':
      spawnBox('ally', { x: ev.x, hp: ev.hp, bonus: ev.bonus });
      break;
    case 'bombBox':
      spawnBox('bomb', { x: ev.x, hp: ev.hp, dmg: ev.dmg });
      break;
    case 'coinBox':
      spawnBox('coin', { x: ev.x, hp: ev.hp, coins: ev.coins });
      break;
    case 'mcqRow':
      spawnMcqWave(ev.count, ev.hp);
      break;
    case 'mcqWave':
      spawnMcqWave(ev.count, ev.hp, ev.xBias ?? null);
      break;
    case 'cloze':
      spawnEnemy('cloze', { x: ev.x, hp: ev.hp, touchPenalty: 4 });
      break;
    case 'clozePair':
      spawnEnemy('cloze', { x: 122, hp: ev.hp, touchPenalty: 5 });
      spawnEnemy('cloze', { x: 298, hp: ev.hp, touchPenalty: 5 });
      break;
    case 'geoShield':
      spawnEnemy('geo', { x: ev.x, hp: ev.hp, shield: ev.shield });
      break;
    case 'geoPair':
      spawnEnemy('geo', { x: 126, hp: ev.hp, shield: ev.shield });
      spawnEnemy('geo', { x: 294, hp: ev.hp, shield: ev.shield });
      break;
    case 'funcRush':
      for (let i = 0; i < ev.count; i++) {
        const x = WORLD.LANE_LEFT + 44 + ((i + 0.5) / ev.count) * (WORLD.LANE_WIDTH - 88);
        spawnEnemy('func', { x, y: -32 - i * 44, hp: ev.hp });
      }
      break;
    case 'spawnBoss':
      spawnBoss();
      break;
    default:
      break;
  }
}

// 无尽模式动态生成波次事件
function tickEndlessSpawner(dt) {
  if (!state.stageDef.endless || state.boss) return;
  state.endlessWaveTimer += dt;
  state.endlessTimer += dt;

  if (state.endlessWaveTimer >= 20) {
    state.endlessWaveTimer -= 20;
    state.wave += 1;
    state.scrollSpeed = Math.min(WORLD.SCROLL_SPEED_MAX, 245 + (state.wave - 1) * 10);
    showToast(`🔥 第 ${state.wave} 波 · 速度提升`, 1800);
    if (state.wave % 3 === 0) {
      state.endlessBossPending = true;
    }
  }

  if (state.endlessBossPending && state.endlessWaveTimer >= 12) {
    state.endlessBossPending = false;
    spawnBoss();
    return;
  }

  const interval = Math.max(2.6, 4.3 - state.wave * 0.12);
  if (state.endlessTimer < interval) return;
  state.endlessTimer = 0;

  const r = Math.random();
  if (r < 0.34) {
    const posSide = Math.random() < 0.5 ? 'left' : 'right';
    const special =
      Math.random() < 0.32
        ? { type: 'mul_pos', value: 2 }
        : Math.random() < 0.55
          ? { type: 'buff_rate', value: 14 + Math.min(10, state.wave * 2) }
          : { type: 'add_pos', value: 10 + state.wave * 2 };
    const hazard =
      state.wave >= 2 && Math.random() < 0.28
        ? { type: 'div_neg', value: state.wave >= 5 ? 3 : 2 }
        : { type: 'add_neg', value: -(7 + state.wave * 2) };
    spawnGatePair(posSide === 'left' ? special : hazard, posSide === 'left' ? hazard : special);
  } else if (r < 0.62) {
    spawnMcqWave(6 + Math.min(10, state.wave), 12 + state.wave * 3);
    if (Math.random() < 0.45) {
      spawnBox('ally', {
        x: WORLD.LANE_LEFT + 60 + Math.random() * (WORLD.LANE_WIDTH - 120),
        hp: 36 + state.wave * 8,
        bonus: 5 + Math.min(9, state.wave),
      });
    }
  } else if (r < 0.82) {
    const bx = Math.random() < 0.5 ? 128 : 292;
    const ox = bx === 128 ? 292 : 128;
    const boxKind = state.weaponTier < 5 && Math.random() < 0.55 ? 'weapon' : Math.random() < 0.5 ? 'bomb' : 'coin';
    spawnBox(boxKind, {
      x: bx,
      hp: 46 + state.wave * 10,
      targetTier: Math.min(5, state.weaponTier + 1),
      dmg: 240 + state.wave * 40,
      coins: 24 + state.wave * 5,
    });
    spawnEnemy(state.wave >= 2 && Math.random() < 0.45 ? 'geo' : 'cloze', {
      x: ox,
      hp: 95 + state.wave * 20,
      shield: 45 + state.wave * 10,
    });
  } else {
    const cnt = Math.min(5, 2 + Math.floor(state.wave / 2));
    for (let i = 0; i < cnt; i++) {
      const x = WORLD.LANE_LEFT + 44 + ((i + 0.5) / cnt) * (WORLD.LANE_WIDTH - 88);
      spawnEnemy('func', { x, y: -32 - i * 44, hp: 28 + state.wave * 6 });
    }
  }
}

// ==================== 战斗结算公式 ====================
function getProgressRatio() {
  if (state.stageDef.endless) {
    return Math.min(1, ((state.wave - 1) + state.endlessWaveTimer / 20) / 9);
  }
  if (state.boss) {
    const bossDone = 1 - Math.max(0, state.boss.hp) / state.boss.maxHp;
    return clamp(0.84 + bossDone * 0.16, 0, 1);
  }
  return clamp((state.runTime / state.stageDef.duration) * 0.84, 0, 0.84);
}

function computeLiveScore(cleared = false) {
  if (state.stageDef.endless) {
    return calcEndlessScore({
      wave: state.wave,
      peakSquad: state.peakSquad,
      bossesDefeated: state.bossesDefeated,
    });
  }
  const timeBonus = cleared ? Math.max(0, Math.round((state.stageDef.duration + 35 - state.runTime) * 1.2)) : 0;
  return calcExamScore({
    progressRatio: cleared ? 1 : getProgressRatio(),
    cleared,
    remainingSquad: state.squad,
    maxWeaponTier: state.maxWeaponTier,
    flippedRedGates: state.flippedRedGates,
    timeBonus,
  });
}

// ==================== 游戏流程控制 ====================
function startRun(stageId = selectedStageId) {
  sound.playClick();
  selectedStageId = stageId;
  state.stageDef = STAGE_DEFS.find((s) => s.id === stageId) || STAGE_DEFS[0];

  state.mode = 'playing';
  state.runTime = 0;
  state.scrollDist = 0;
  state.scrollSpeed = state.stageDef.baseSpeed;
  state.scriptIdx = 0;
  state.wave = 1;
  state.endlessTimer = 0;
  state.endlessWaveTimer = 0;
  state.endlessBossPending = false;
  state.bossesDefeated = 0;

  const baseStart = Math.min(
    WORLD.INITIAL_SQUAD_CAP,
    WORLD.INITIAL_SQUAD_BASE + saveData.upgrades.startSquad + (prepBoostReady ? 5 : 0),
  );
  state.squad = baseStart;
  state.peakSquad = baseStart;
  state.squadX = WORLD.LOGIC_WIDTH * 0.5;
  state.targetX = WORLD.LOGIC_WIDTH * 0.5;
  state.visualUnits = [];
  syncVisualUnits();

  state.weaponTier = prepBoostReady ? 2 : 1;
  state.maxWeaponTier = state.weaponTier;
  prepBoostReady = false;
  boostPrepLabel.textContent = '⚡ 考前助力 +5人';
  btnBoostPrep.classList.remove('activated');

  state.gateRateBonus = 0;
  state.gateDmgBonus = 0;
  state.feverTimer = 0;
  state.invulnTimer = 0.6;
  state.heavyIframe = 0;
  state.hitstopTimer = 0;
  state.fireCooldown = 0.1;

  state.reviveUsed = false;
  state.bonusCoins = 0;
  state.flippedRedGates = 0;
  state.kills = 0;
  state.currentScore = 0;
  state.weaponMaxReported = false;

  state.shakeTimer = 0;
  state.shakeIntensity = 0;
  state.hurtFlash = 0;
  state.whiteFlash = 0;

  state.gatePairs = [];
  state.boxes = [];
  state.enemies = [];
  state.boss = null;
  while (state.bullets.length) recycleBullet(state.bullets.length - 1);
  state.particles = [];
  state.rings = [];
  state.floaters = [];

  titleOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  reviveOverlay.classList.add('hidden');
  resultOverlay.classList.add('hidden');
  shareOverlay.classList.add('hidden');
  bossBar.classList.add('hidden');
  battleHud.classList.remove('hidden');
  touchBar.classList.remove('hidden');

  updateHudUI(true);
  h5api.reportEvent('run_start', { stage: state.stageDef.id, startSquad: baseStart });
}

function togglePause(forceState) {
  if (state.mode !== 'playing' && state.mode !== 'paused') return;
  const next = typeof forceState === 'boolean' ? forceState : state.mode === 'playing';
  state.mode = next ? 'paused' : 'playing';
  sound.playClick();
  pauseOverlay.classList.toggle('hidden', !next);
}

function goHome() {
  sound.playClick();
  state.mode = 'title';
  state.boss = null;
  state.enemies = [];
  state.gatePairs = [];
  state.boxes = [];
  while (state.bullets.length) recycleBullet(state.bullets.length - 1);
  state.particles = [];
  state.rings = [];
  state.floaters = [];
  state.weaponTier = 1;
  state.gateRateBonus = 0;
  state.gateDmgBonus = 0;
  state.feverTimer = 0;
  state.invulnTimer = 0;
  state.heavyIframe = 0;
  state.hitstopTimer = 0;
  state.shakeTimer = 0;
  state.shakeIntensity = 0;
  state.hurtFlash = 0;
  state.whiteFlash = 0;
  state.bonusCoins = 0;
  state.flippedRedGates = 0;
  state.kills = 0;
  state.currentScore = 0;
  state.squadX = WORLD.LOGIC_WIDTH * 0.5;
  state.targetX = WORLD.LOGIC_WIDTH * 0.5;
  state.squad = Math.min(
    WORLD.INITIAL_SQUAD_CAP,
    WORLD.INITIAL_SQUAD_BASE + saveData.upgrades.startSquad + (prepBoostReady ? 5 : 0),
  );
  state.visualUnits = [];
  syncVisualUnits();
  battleHud.classList.add('hidden');
  touchBar.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  reviveOverlay.classList.add('hidden');
  resultOverlay.classList.add('hidden');
  shareOverlay.classList.add('hidden');
  bossBar.classList.add('hidden');
  titleOverlay.classList.remove('hidden');
  renderPrepUI();
}

function handleSquadDepleted() {
  if (!state.reviveUsed) {
    state.mode = 'revive';
    const restore = Math.max(
      WORLD.REVIVE_RESTORE_MIN,
      Math.round(state.peakSquad * WORLD.REVIVE_RESTORE_RATIO),
    );
    reviveCountPreview.textContent = String(restore);
    reviveOverlay.classList.remove('hidden');
    sound.playFail();
    return;
  }
  finishRun(false);
}

async function handleReviveBoost() {
  sound.playClick();
  btnReviveBoost.disabled = true;
  const res = await h5api.showRewardedBoost({
    reason: '观看助力唤醒学习分身并释放清屏护盾',
    rewardLabel: '错题续考复活 ×1',
  });
  btnReviveBoost.disabled = false;

  if (!res || !res.granted) {
    showToast('已取消助力，可继续交卷或重开');
    return;
  }

  state.reviveUsed = true;
  const restore = Math.max(
    WORLD.REVIVE_RESTORE_MIN,
    Math.round(state.peakSquad * WORLD.REVIVE_RESTORE_RATIO),
  );
  state.squad = restore;
  state.peakSquad = Math.max(state.peakSquad, restore);
  syncVisualUnits();
  state.invulnTimer = WORLD.REVIVE_INVULN_SEC;
  state.whiteFlash = 0.7;
  state.hurtFlash = 0;

  // 清屏冲击波，避免刚复活立刻再死
  for (const e of state.enemies) {
    if (e.y > WORLD.PLAYER_Y - 260) {
      e.hp -= Math.round(e.maxHp * 0.8 + 80);
      e.shield = 0;
      if (e.hp <= 0) {
        e.dead = true;
        state.kills += 1;
        spawnParticles(e.x, e.y, 7, COLORS.skyPen, 'confetti', 1.1);
      }
    }
  }
  state.enemies = state.enemies.filter((e) => !e.dead);
  spawnRing(state.squadX, WORLD.PLAYER_Y, 220, COLORS.mintMock, 0.45, 7);
  spawnParticles(state.squadX, WORLD.PLAYER_Y, 20, COLORS.markerGold, 'check', 1.2);
  sound.playShield();
  showToast(`✨ 复活成功！恢复 ${restore} 名分身`, 2000);

  reviveOverlay.classList.add('hidden');
  state.mode = 'playing';
  h5api.reportEvent('revive_granted', { stage: state.stageDef.id, restore });
}

function finishRun(cleared) {
  state.mode = 'result';
  battleHud.classList.add('hidden');
  touchBar.classList.add('hidden');
  reviveOverlay.classList.add('hidden');
  bossBar.classList.add('hidden');

  const progress = cleared ? 1 : getProgressRatio();
  const examScore = computeLiveScore(cleared);
  const rank = getRankByScore(examScore);
  const creditMult = 1 + saveData.upgrades.creditMult * 0.12;
  const creditsEarned = calcCreditsEarned({
    stage: Math.max(1, state.stageDef.id || Math.ceil(state.wave / 2)),
    cleared,
    progressRatio: progress,
    remainingSquad: state.squad,
    bonusCoins: state.bonusCoins,
    creditMult,
  });

  const isNewBest = examScore > saveData.bestScore;
  saveData.credits += creditsEarned;
  if (isNewBest) saveData.bestScore = examScore;
  if (state.maxWeaponTier > saveData.bestWeaponTier) saveData.bestWeaponTier = state.maxWeaponTier;
  if (cleared && state.stageDef.id >= 1 && !saveData.clearedStages.includes(state.stageDef.id)) {
    saveData.clearedStages.push(state.stageDef.id);
    saveData.clearedStages.sort((a, b) => a - b);
  }
  if (state.stageDef.endless && state.wave > saveData.endlessBestWave) {
    saveData.endlessBestWave = state.wave;
  }
  persistSave(true);

  const wDef = WEAPONS[state.maxWeaponTier - 1];
  state.lastResult = { examScore, rank, creditsEarned, cleared, isNewBest, weaponName: wDef.name };

  // 平台分数榜与事件埋点
  h5api.submitScore(examScore, {
    rankTitle: rank.title,
    stage: state.stageDef.name,
    weaponTier: `T${state.maxWeaponTier} ${wDef.name}`,
    unit: '分',
  });
  h5api.reportEvent(cleared ? 'stage_clear' : 'exam_over', {
    stage: state.stageDef.id,
    examScore,
    rank: rank.title,
    maxWeaponTier: state.maxWeaponTier,
    flippedRedGates: state.flippedRedGates,
    creditsEarned,
  });

  if (cleared) {
    sound.playWin();
    spawnParticles(WORLD.LOGIC_WIDTH * 0.5, 260, 36, COLORS.markerGold, 'confetti', 1.4);
    spawnParticles(WORLD.LOGIC_WIDTH * 0.5, 260, 14, COLORS.coralRed, 'check', 1.2);
  } else {
    sound.playFail();
  }

  // 渲染结算卡片
  resultStamp.textContent = rank.title;
  resultStamp.style.color = rank.color;
  resultStamp.style.borderColor = rank.color;
  resultStamp.classList.remove('stamp-pop');
  void resultStamp.offsetWidth;
  resultStamp.classList.add('stamp-pop');

  resultKicker.textContent = cleared
    ? `${state.stageDef.name} · 满分通关`
    : state.stageDef.endless
      ? `考神拉练 · 止步第 ${state.wave} 波`
      : `${state.stageDef.name} · 成绩单`;
  resultScore.textContent = String(examScore);
  resultStars.textContent = '★'.repeat(rank.stars) + '☆'.repeat(3 - rank.stars);
  resultTip.textContent = isNewBest ? `🎉 打破历史新高！${rank.tip}` : rank.tip;
  resultRulerFill.style.width = `${calcRulerPercent(examScore)}%`;

  resCredits.textContent = `+${creditsEarned}`;
  resWeapon.textContent = `T${state.maxWeaponTier}`;
  resFlips.textContent = String(state.flippedRedGates);
  if (state.stageDef.endless) {
    resFourthLabel.textContent = '到达波次';
    resFourthVal.textContent = `W${state.wave}`;
  } else {
    resFourthLabel.textContent = '剩余分身';
    resFourthVal.textContent = String(state.squad);
  }

  const hasNextStage = cleared && state.stageDef.id >= 1 && state.stageDef.id < 3;
  btnResultPrimary.textContent = hasNextStage
    ? `挑战${STAGE_DEFS[state.stageDef.id].shortName}`
    : '再来一局';
  btnResultPrimary.dataset.nextStage = hasNextStage ? String(state.stageDef.id + 1) : String(state.stageDef.id);

  resultOverlay.classList.remove('hidden');
  updateDesktopWings();
}

// ==================== 战斗模拟更新 ====================
function fireWeapons() {
  const w = WEAPONS[state.weaponTier - 1];
  const rateMetaMult = 1 + saveData.upgrades.baseRate * 0.06;
  const rateGateMult = 1 + state.gateRateBonus / 100;
  const feverMult = state.feverTimer > 0 ? 1.4 : 1.0;
  const fireRate = Math.min(
    WORLD.MAX_FIRE_RATE,
    WORLD.BASE_FIRE_RATE * rateMetaMult * rateGateMult * w.fireRateMult * feverMult,
  );
  state.fireCooldown = 1 / fireRate;

  // 规模软映射：squad ** 0.72 既体现规模暴涨爽感又保证低端机不炸帧
  const dmgMetaMult = 1 + saveData.upgrades.baseDamage * 0.1;
  const dmgGateMult = 1 + state.gateDmgBonus / 100;
  const squadPower = Math.pow(Math.max(1, state.squad), WORLD.DAMAGE_POWER_EXP);
  const visualVolley = clamp(Math.ceil(Math.sqrt(Math.max(1, state.squad)) * 0.55), 1, 4);
  const perBulletDmg =
    (w.damage * w.weaponMult * dmgMetaMult * dmgGateMult * squadPower) /
    (visualVolley * Math.max(1, w.projectiles * 0.68));

  const n = w.projectiles;
  const shooters = Math.min(WORLD.MAX_VISUAL_SHOOTERS, Math.max(1, visualVolley));

  for (let s = 0; s < shooters; s++) {
    const sx =
      shooters === 1
        ? state.squadX
        : state.squadX + ((s / (shooters - 1)) - 0.5) * Math.min(32, shooters * 10);
    const sy = WORLD.PLAYER_Y - 16 - (s % 2) * 8;
    for (let i = 0; i < n; i++) {
      const frac = n === 1 ? 0 : i / (n - 1) - 0.5;
      const ox = frac * w.spreadWidth;
      const vx = frac * (w.tier >= 3 ? 95 : 42);
      spawnBullet(
        clamp(sx + ox, WORLD.LANE_LEFT + 6, WORLD.LANE_RIGHT - 6),
        sy,
        vx,
        -w.bulletSpeed,
        perBulletDmg,
        w.pierce,
        w.aoeRadius,
        w.tier,
        w.color,
        w.accent,
      );
    }
  }
}

function hitGate(gate, gateY) {
  gate.pop = 1;
  gate.flash = 0.08;
  playTickThrottled();

  const sd = state.stageDef;
  if (gate.type === 'add_pos') {
    gate.shots += 1;
    if (gate.shots >= sd.shotsPerStepPos) {
      gate.shots = 0;
      gate.value = Math.min(GATE_LIMITS.addPosMax, gate.value + sd.stepPos);
    }
  } else if (gate.type === 'add_neg') {
    gate.shots += 1;
    const req = sd.shotsPerStepNeg;
    if (gate.shots >= req) {
      gate.shots = 0;
      const prev = gate.value;
      gate.value = Math.min(GATE_LIMITS.addNegFlipMax, gate.value + sd.stepNeg);
      if (prev < 0 && gate.value >= 0) {
        // 核心灵魂瞬间：红门翻蓝！
        gate.type = 'add_pos';
        gate.flipped = true;
        gate.flash = 0.14;
        state.whiteFlash = Math.max(state.whiteFlash, 0.25);
        state.flippedRedGates += 1;
        triggerShake(3, 0.1);
        sound.playMerge(2);
        spawnRing(gate.x, gateY, 56, COLORS.mintMock, 0.3, 4);
        spawnFloater(gate.x, gateY - 24, '翻蓝逆袭!', '#059669', 16, 0.7);
      }
    }
  } else if (gate.type === 'mul_pos') {
    if (gate.value < GATE_LIMITS.mulMax) {
      gate.shots += 1;
      const req = gate.tough ? GATE_LIMITS.mulUpgradeShots + 4 : GATE_LIMITS.mulUpgradeShots;
      if (gate.shots >= req) {
        gate.shots = 0;
        gate.value += 1;
        sound.playMerge(3);
        gate.flash = 0.14;
        spawnFloater(gate.x, gateY - 24, `升级 ×${gate.value}!`, '#D97706', 17, 0.75);
      }
    }
  } else if (gate.type === 'div_neg') {
    if (gate.value > 2) {
      gate.shots += 1;
      if (gate.shots >= GATE_LIMITS.divDowngradeShots) {
        gate.shots = 0;
        gate.value = 2;
        sound.playPop();
      }
    }
  } else if (gate.type === 'buff_rate') {
    gate.shots += 1;
    if (gate.shots >= 4) {
      gate.shots = 0;
      gate.value = Math.min(GATE_LIMITS.rateMax, gate.value + 3);
    }
  } else if (gate.type === 'buff_dmg') {
    gate.shots += 1;
    if (gate.shots >= 4) {
      gate.shots = 0;
      gate.value = Math.min(GATE_LIMITS.dmgMax, gate.value + 4);
    }
  }
}

function resolveGatePair(pair) {
  pair.resolved = true;
  pair.fadeTimer = 0.25;

  const center = WORLD.LOGIC_WIDTH * 0.5;
  const dist = state.squadX - center;
  let pickLeft = dist < 0;

  // ±10px 中线智能吸附，避免擦边误吞扣分红门
  if (Math.abs(dist) <= WORLD.CENTER_SNAP_TOLERANCE) {
    const scoreOf = (g) => {
      if (g.type === 'mul_pos') return 1000 + g.value * 100;
      if (g.type === 'add_pos') return 200 + g.value;
      if (g.type === 'buff_rate' || g.type === 'buff_dmg') return 250 + g.value;
      if (g.type === 'add_neg') return g.value;
      if (g.type === 'div_neg') return -500 * g.value;
      return 0;
    };
    pickLeft = scoreOf(pair.left) >= scoreOf(pair.right);
  }

  const g = pickLeft ? pair.left : pair.right;
  g.chosen = true;

  switch (g.type) {
    case 'add_pos':
      applySquadDelta(g.value);
      sound.playPop();
      break;
    case 'add_neg':
      if (g.value >= 0) {
        applySquadDelta(g.value);
        sound.playPop();
      } else {
        if (state.invulnTimer <= 0) {
          applySquadDelta(g.value);
          sound.playHit();
        } else {
          showToast('护盾抵消扣分！', 1100);
          sound.playShield();
        }
      }
      break;
    case 'mul_pos': {
      const target = Math.min(WORLD.MAX_LOGICAL_SQUAD, state.squad * g.value);
      applySquadDelta(target - state.squad);
      sound.playMerge(3);
      spawnParticles(state.squadX, WORLD.PLAYER_Y - 12, 16, COLORS.markerGold, 'confetti', 1.15);
      break;
    }
    case 'div_neg': {
      if (state.invulnTimer <= 0) {
        const target = Math.max(0, Math.floor(state.squad / g.value));
        applySquadDelta(target - state.squad);
        sound.playHit();
      } else {
        sound.playShield();
      }
      break;
    }
    case 'buff_rate':
      state.gateRateBonus += g.value;
      sound.playCoin();
      spawnFloater(state.squadX, WORLD.PLAYER_Y - 52, `射速 +${g.value}%`, '#059669', 16, 0.8);
      break;
    case 'buff_dmg':
      state.gateDmgBonus += g.value;
      sound.playCoin();
      spawnFloater(state.squadX, WORLD.PLAYER_Y - 52, `笔锋 +${g.value}%`, COLORS.skyPen, 16, 0.8);
      break;
    default:
      break;
  }
}

function breakBox(box, byCollision = false) {
  box.dead = true;
  if (box.kind === 'weapon') {
    if (byCollision) {
      const penalty = Math.ceil(Math.max(1, box.hp) / 18);
      if (state.invulnTimer <= 0) {
        applySquadDelta(-penalty);
        if (state.weaponTier > 1) state.weaponTier -= 1;
        sound.playHit();
      }
      spawnParticles(box.x, box.y, 10, COLORS.coralRed, 'confetti', 1.0);
    } else {
      state.hitstopTimer = 0.045;
      if (state.weaponTier < 5) {
        state.weaponTier = Math.min(5, Math.max(state.weaponTier + 1, box.targetTier));
        state.maxWeaponTier = Math.max(state.maxWeaponTier, state.weaponTier);
        const w = WEAPONS[state.weaponTier - 1];
        sound.playMerge(state.weaponTier);
        spawnRing(box.x, box.y, 92, w.color, 0.38, 6);
        spawnParticles(box.x, box.y, 18, w.color, 'confetti', 1.3);
        spawnFloater(box.x, box.y - 24, `进化 ${w.name}!`, w.color, 18, 0.95);
        if (state.weaponTier === 5 && !state.weaponMaxReported) {
          state.weaponMaxReported = true;
          h5api.reportEvent('weapon_max', { stage: state.stageDef.id });
        }
      } else {
        applySquadDelta(8);
        sound.playMerge(5);
        spawnParticles(box.x, box.y, 16, COLORS.honorGold, 'check', 1.2);
      }
    }
  } else if (box.kind === 'ally') {
    applySquadDelta(box.bonus);
    sound.playPop();
    spawnParticles(box.x, box.y, 12, COLORS.skyPen, 'confetti', 1.05);
  } else if (box.kind === 'bomb') {
    triggerShake(8, 0.22);
    sound.playHit();
    spawnRing(box.x, box.y, 165, COLORS.coralRed, 0.36, 7);
    spawnParticles(box.x, box.y, 24, COLORS.coralRed, 'confetti', 1.5);
    if (byCollision && state.invulnTimer <= 0) {
      applySquadDelta(-Math.min(12, Math.max(4, Math.ceil(box.hp / 16))));
    }
    // 远距爆破造成大范围 AOE
    for (const e of state.enemies) {
      if (e.dead) continue;
      const dist = Math.hypot(e.x - box.x, e.y - box.y);
      if (dist <= 165) {
        damageEnemy(e, box.dmg);
      }
    }
    if (state.boss && Math.hypot(state.boss.x - box.x, state.boss.y - box.y) <= 185) {
      damageBoss(box.dmg * 0.85);
    }
    spawnFloater(box.x, box.y - 20, '红批爆破!', COLORS.coralRed, 18, 0.8);
  } else if (box.kind === 'coin') {
    state.bonusCoins += box.coins;
    playCoinThrottled();
    spawnParticles(box.x, box.y, 14, COLORS.markerGold, 'confetti', 1.2);
    spawnFloater(box.x, box.y - 20, `+${box.coins} 学分`, '#D97706', 17, 0.85);
    if (Math.random() < 0.32 || state.feverTimer > 0) {
      state.feverTimer = Math.max(state.feverTimer, 4.0);
      showToast('🔥 狂热连笔！射速飙升', 1600);
      sound.playMerge(4);
    }
  }
}

function damageEnemy(e, dmg) {
  e.hitFlash = 0.08;
  if (e.shield > 0) {
    const absorbed = Math.min(e.shield, dmg);
    e.shield -= absorbed;
    dmg -= absorbed;
    if (e.shield <= 0) {
      spawnRing(e.x, e.y, 48, COLORS.glacierCyan, 0.25, 3);
      spawnParticles(e.x, e.y, 8, '#A5F3FC', 'confetti', 1.0);
      state.bonusCoins += 4;
      sound.playShield();
    }
  }
  if (dmg > 0) e.hp -= dmg;
  if (e.hp <= 0 && !e.dead) {
    e.dead = true;
    state.kills += 1;
    state.bonusCoins += e.kind === 'mcq' ? 1 : e.kind === 'cloze' ? 6 : e.kind === 'geo' ? 9 : 4;
    spawnParticles(e.x, e.y, e.kind === 'mcq' ? 5 : 11, e.kind === 'cloze' ? COLORS.clozeIndigo : COLORS.coralRed, e.kind === 'mcq' ? 'check' : 'confetti', 0.95);
  }
}

function damageBoss(dmg) {
  const b = state.boss;
  if (!b) return;
  b.hp -= dmg;
  b.hitFlash = 0.07;
  if (!b.rage && b.hp <= b.maxHp * 0.33) {
    b.rage = true;
    triggerShake(6, 0.2);
    showToast('⚠️ 压轴卷进入狂暴阶段！', 1800);
    spawnRing(b.x, b.y, 130, COLORS.honorGold, 0.4, 6);
  }
  if (b.hp <= 0) {
    const bx = b.x;
    const by = b.y;
    state.boss = null;
    state.bossesDefeated += 1;
    bossBar.classList.add('hidden');
    state.hitstopTimer = 0.08;
    triggerShake(10, 0.36);
    spawnRing(bx, by, 180, COLORS.markerGold, 0.55, 8);
    spawnParticles(bx, by, 34, COLORS.markerGold, 'confetti', 1.6);
    spawnParticles(bx, by, 14, COLORS.coralRed, 'check', 1.4);
    sound.playWin();
    h5api.reportEvent('boss_defeated', { stage: state.stageDef.id, wave: state.wave });

    if (state.stageDef.endless) {
      const heal = Math.min(40, Math.max(8, Math.round(state.squad * 0.15)));
      state.bonusCoins += 60 + state.wave * 15;
      applySquadDelta(heal);
      showToast(`🏆 击破压轴！+${heal} 分身 & 巨量学分`, 2200);
    } else {
      finishRun(true);
    }
  }
}

function updateBoss(dt) {
  const b = state.boss;
  if (!b) return;
  b.phaseTime += dt;
  b.hitFlash = Math.max(0, b.hitFlash - dt);

  if (b.y < b.targetY && b.chargeState === 'idle') {
    b.y = Math.min(b.targetY, b.y + 180 * dt);
  }

  const moveSpeed = b.rage ? 112 : 76;
  if (b.chargeState === 'idle') {
    b.x += b.dir * moveSpeed * dt;
    if (b.x > WORLD.LANE_RIGHT - 86) {
      b.x = WORLD.LANE_RIGHT - 86;
      b.dir = -1;
    } else if (b.x < WORLD.LANE_LEFT + 86) {
      b.x = WORLD.LANE_LEFT + 86;
      b.dir = 1;
    }

    b.summonTimer -= dt;
    if (b.summonTimer <= 0) {
      b.summonTimer = state.stageDef.bossSummonEvery * (b.rage ? 0.78 : 1);
      const count = b.style === 'final' ? 6 : 5;
      const hp = (state.stageDef.id === 1 ? 14 : state.stageDef.id === 2 ? 22 : 34) + state.wave * 3;
      spawnMcqWave(count, hp, b.x);
      if (b.style !== 'geo' && Math.random() < 0.65) {
        spawnEnemy('func', { x: clamp(b.x + (Math.random() - 0.5) * 110, WORLD.LANE_LEFT + 34, WORLD.LANE_RIGHT - 34), y: b.y + 42, hp: hp * 1.9 });
      }
    }

    b.chargeTimer -= dt;
    if (b.chargeTimer <= 0) {
      b.chargeTimer = state.stageDef.bossChargeEvery * (b.rage ? 0.8 : 1);
      b.chargeState = 'warn';
      b.chargeWarnTimer = 0.85;
      b.chargeX = clamp(state.squadX, WORLD.LANE_LEFT + 66, WORLD.LANE_RIGHT - 66);
    }
  } else if (b.chargeState === 'warn') {
    b.x += (b.chargeX - b.x) * Math.min(1, dt * 8);
    b.chargeWarnTimer -= dt;
    if (b.chargeWarnTimer <= 0) {
      b.chargeState = 'dash';
      sound.playHit();
    }
  } else if (b.chargeState === 'dash') {
    b.y += 460 * dt;
    if (Math.abs(b.y - WORLD.PLAYER_Y) < 42 && Math.abs(b.x - state.squadX) < 62 + getCurrentSquadRadius() * 0.5) {
      if (state.invulnTimer <= 0 && state.heavyIframe <= 0) {
        state.heavyIframe = 0.45;
        const loss = Math.max(4, Math.floor(state.squad * 0.18));
        applySquadDelta(-loss);
        sound.playHit();
      }
    }
    if (b.y > WORLD.PLAYER_Y + 26) {
      b.chargeState = 'return';
    }
  } else if (b.chargeState === 'return') {
    b.y -= 280 * dt;
    if (b.y <= b.targetY) {
      b.y = b.targetY;
      b.chargeState = 'idle';
    }
  }
}

function updateSimulation(dt) {
  state.animClock += dt;

  // 背景纸页一直柔缓飘动（标题画面也有生命力）
  for (const s of state.bgSheets) {
    s.y += (state.mode === 'playing' ? state.scrollSpeed * 0.25 + s.vy : s.vy * 0.45) * dt;
    s.sway += dt * 1.8;
    s.rot += dt * 0.8;
    if (s.y > WORLD.LOGIC_HEIGHT + 30) {
      s.y = -30;
      s.x = Math.random() * WORLD.LOGIC_WIDTH;
    }
  }

  if (state.mode === 'title') {
    state.scrollDist = (state.scrollDist + 120 * dt) % 8000;
    return;
  }

  if (state.mode !== 'playing') return;

  if (state.hitstopTimer > 0) {
    state.hitstopTimer -= dt;
    return;
  }

  // 键盘平滑移动
  const moveDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  if (moveDir !== 0) {
    state.targetX = clamp(
      state.targetX + moveDir * 310 * dt,
      WORLD.LANE_LEFT + 22,
      WORLD.LANE_RIGHT - 22,
    );
  }
  state.squadX += (state.targetX - state.squadX) * Math.min(1, dt * 16);
  state.squadX = clamp(state.squadX, WORLD.LANE_LEFT + 20, WORLD.LANE_RIGHT - 20);

  // 分身入场弹跳动画
  for (const u of state.visualUnits) {
    if (u.pop < 1) u.pop = Math.min(1, u.pop + dt * 5.2);
  }

  if (state.feverTimer > 0) state.feverTimer = Math.max(0, state.feverTimer - dt);
  if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
  if (state.heavyIframe > 0) state.heavyIframe = Math.max(0, state.heavyIframe - dt);
  if (state.hurtFlash > 0) state.hurtFlash = Math.max(0, state.hurtFlash - dt * 3.0);
  if (state.whiteFlash > 0) state.whiteFlash = Math.max(0, state.whiteFlash - dt * 4.5);
  if (state.shakeTimer > 0) {
    state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.shakeTimer === 0) state.shakeIntensity = 0;
  }

  state.runTime += dt;
  const activeScroll = state.boss ? 0 : state.scrollSpeed;
  state.scrollDist += activeScroll * dt;

  // 触发关底波次脚本
  if (!state.stageDef.endless) {
    const script = STAGE_SCRIPTS[state.stageDef.id] || [];
    while (state.scriptIdx < script.length && state.runTime >= script[state.scriptIdx].t) {
      executeScriptEvent(script[state.scriptIdx]);
      state.scriptIdx += 1;
    }
  } else {
    tickEndlessSpawner(dt);
  }

  // 自动连续射击
  state.fireCooldown -= dt;
  if (state.fireCooldown <= 0 && state.squad > 0) {
    fireWeapons();
  }

  // 推进门对
  for (let i = state.gatePairs.length - 1; i >= 0; i--) {
    const p = state.gatePairs[i];
    p.y += activeScroll * dt;
    p.left.pop = Math.max(0, p.left.pop - dt * 10);
    p.right.pop = Math.max(0, p.right.pop - dt * 10);
    p.left.flash = Math.max(0, p.left.flash - dt);
    p.right.flash = Math.max(0, p.right.flash - dt);

    if (!p.resolved && p.y >= WORLD.PLAYER_Y - 14) {
      resolveGatePair(p);
    }
    if (p.resolved) {
      p.fadeTimer -= dt;
      if (p.fadeTimer <= 0 || p.y > WORLD.LOGIC_HEIGHT + 40) {
        state.gatePairs.splice(i, 1);
      }
    }
  }

  // 推进书箱
  const squadRadius = getCurrentSquadRadius();
  for (let i = state.boxes.length - 1; i >= 0; i--) {
    const box = state.boxes[i];
    box.y += activeScroll * 0.92 * dt;
    box.hitFlash = Math.max(0, box.hitFlash - dt);
    box.pop = Math.max(0, box.pop - dt * 9);

    if (!box.dead && Math.abs(box.y - WORLD.PLAYER_Y) < 28 + squadRadius * 0.35 && Math.abs(box.x - state.squadX) < box.w * 0.5 + squadRadius * 0.65) {
      breakBox(box, true);
    }
    if (box.dead || box.y > WORLD.LOGIC_HEIGHT + 60) {
      state.boxes.splice(i, 1);
    }
  }

  // 推进题库怪
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.knockY > 0) e.knockY = Math.max(0, e.knockY - dt * 90);

    if (e.kind === 'func') {
      if (e.chargeState === 'approach') {
        e.y += (state.boss ? 115 : activeScroll * 0.78) * dt;
        if (e.y >= 175) {
          e.chargeState = 'warn';
          e.warnTimer = 0.65;
        }
      } else if (e.chargeState === 'warn') {
        e.warnTimer -= dt;
        if (e.warnTimer <= 0) e.chargeState = 'dash';
      } else {
        e.y += 430 * dt;
      }
    } else {
      const baseFall = state.boss ? 95 : Math.max(100, activeScroll * 0.85 * e.speedMult);
      e.y += (baseFall - e.knockY) * dt;
      if (e.kind === 'mcq') {
        e.x += (state.squadX - e.x) * Math.min(1, dt * 0.32);
      }
    }

    const hitDist = e.size * 0.5 + squadRadius * 0.68;
    if (!e.dead && Math.hypot(e.x - state.squadX, e.y - WORLD.PLAYER_Y) < hitDist) {
      if (state.invulnTimer <= 0) {
        if (e.kind === 'mcq') {
          applySquadDelta(-1, false);
          e.dead = true;
          spawnParticles(e.x, e.y, 4, COLORS.coralRed, 'check', 0.8);
          playHitThrottled();
          state.hurtFlash = Math.min(0.6, state.hurtFlash + 0.25);
        } else if (state.heavyIframe <= 0) {
          state.heavyIframe = WORLD.IFRAME_HEAVY_SEC;
          applySquadDelta(-e.touchPenalty);
          e.y -= 36;
          e.knockY = 48;
          if (e.kind === 'func') e.dead = true;
          sound.playHit();
        }
      } else {
        // 无敌护盾直接震碎小怪
        e.dead = true;
        state.kills += 1;
        spawnParticles(e.x, e.y, 6, COLORS.mintMock, 'check', 1.0);
      }
    }

    if (e.dead || e.y > WORLD.LOGIC_HEIGHT + 50) {
      state.enemies.splice(i, 1);
    }
  }

  // 更新 Boss
  if (state.boss) updateBoss(dt);

  // 更新子弹与碰撞检测
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;

    if (b.life <= 0 || b.y < -20 || b.x < WORLD.LANE_LEFT - 10 || b.x > WORLD.LANE_RIGHT + 10) {
      recycleBullet(i);
      continue;
    }

    let consumed = false;

    // 1. 算术门命中（Boss 战期间禁用算术门吞弹）
    if (!state.boss) {
      for (const pair of state.gatePairs) {
        if (pair.resolved) continue;
        if (Math.abs(b.y - pair.y) < 22) {
          const g = b.x < WORLD.LOGIC_WIDTH * 0.5 ? pair.left : pair.right;
          hitGate(g, pair.y);
          consumed = true;
          break;
        }
      }
    }

    // 2. 书箱命中
    if (!consumed) {
      for (const box of state.boxes) {
        if (box.dead) continue;
        if (Math.abs(b.x - box.x) < box.w * 0.55 && Math.abs(b.y - box.y) < box.h * 0.58) {
          box.hp -= b.dmg;
          box.hitFlash = 0.08;
          box.pop = 1;
          playHitThrottled();
          if (box.hp <= 0) breakBox(box, false);
          consumed = true;
          break;
        }
      }
    }

    // 3. 敌怪命中（支持 T4/T5 穿透与 T5 溅射）
    if (!consumed) {
      for (const e of state.enemies) {
        if (e.dead || b.hitIds.has(e.id)) continue;
        if (Math.hypot(b.x - e.x, b.y - e.y) < e.size * 0.62 + 8) {
          b.hitIds.add(e.id);
          damageEnemy(e, b.dmg);
          if (b.aoeRadius > 0) {
            spawnRing(b.x, b.y, b.aoeRadius, COLORS.honorGold, 0.16, 2.5);
            for (const other of state.enemies) {
              if (!other.dead && other.id !== e.id && Math.hypot(other.x - b.x, other.y - b.y) <= b.aoeRadius) {
                damageEnemy(other, b.dmg * 0.48);
              }
            }
          }
          b.pierce -= 1;
          if (b.pierce <= 0) {
            consumed = true;
            break;
          }
        }
      }
    }

    // 4. Boss 命中
    if (!consumed && state.boss && !b.hitIds.has(state.boss.id)) {
      const boss = state.boss;
      if (Math.abs(b.x - boss.x) < boss.w * 0.5 && Math.abs(b.y - boss.y) < boss.h * 0.56) {
        b.hitIds.add(boss.id);
        damageBoss(b.dmg);
        spawnParticles(b.x, b.y, 2, b.color, 'confetti', 0.55);
        consumed = true;
      }
    }

    if (consumed) recycleBullet(i);
  }

  // 更新粒子
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 260 * dt;
    pt.rot += pt.vrot * dt;
    pt.life -= dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  // 更新波纹环
  for (let i = state.rings.length - 1; i >= 0; i--) {
    const r = state.rings[i];
    r.life -= dt;
    const t = 1 - r.life / r.maxLife;
    r.r = r.maxR * (0.15 + 0.85 * t);
    if (r.life <= 0) state.rings.splice(i, 1);
  }

  // 更新漂浮文字
  for (let i = state.floaters.length - 1; i >= 0; i--) {
    const f = state.floaters[i];
    f.y += f.vy * dt;
    f.life -= dt;
    if (f.life <= 0) state.floaters.splice(i, 1);
  }

  // 实时计算分数并节流更新 HUD
  state.currentScore = computeLiveScore(false);
  const now = performance.now();
  if (now - state.lastHudSync >= 100) {
    state.lastHudSync = now;
    updateHudUI(false);
  }
}

// ==================== Canvas 2D 高质感渲染 ====================
function drawRoundedRect(x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawCorridorBackground() {
  // 1. 阳光天光底色
  const bg = ctx.createLinearGradient(0, 0, 0, WORLD.LOGIC_HEIGHT);
  bg.addColorStop(0, '#DBEAFE');
  bg.addColorStop(0.28, '#F8FAFC');
  bg.addColorStop(1, '#FEF9C3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WORLD.LOGIC_WIDTH, WORLD.LOGIC_HEIGHT);

  // 2. 远端金榜拱门剪影（随关卡进度缓缓拉近放大）
  const prog = state.mode === 'title' ? 0.2 : getProgressRatio();
  const archScale = 0.55 + prog * 0.42;
  const archY = 66 + prog * 20;
  ctx.save();
  ctx.translate(WORLD.LOGIC_WIDTH * 0.5, archY);
  ctx.scale(archScale, archScale);
  ctx.strokeStyle = prog > 0.78 ? '#F59E0B' : 'rgba(43, 140, 255, 0.28)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 12, 82, Math.PI, 0, false);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(0, 12, 74, Math.PI, 0, false);
  ctx.fill();
  ctx.restore();

  // 3. 两侧护栏外教室氛围墙面（左侧窗光、右侧储物柜）
  const tl = proj(WORLD.LANE_LEFT, -10);
  const tr = proj(WORLD.LANE_RIGHT, -10);
  const bl = proj(WORLD.LANE_LEFT, WORLD.LOGIC_HEIGHT + 20);
  const br = proj(WORLD.LANE_RIGHT, WORLD.LOGIC_HEIGHT + 20);

  // 跑道象牙白主路面
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.lineTo(br.x, br.y);
  ctx.lineTo(bl.x, bl.y);
  ctx.closePath();
  const roadGrad = ctx.createLinearGradient(0, tl.y, 0, bl.y);
  roadGrad.addColorStop(0, '#E2E8F0');
  roadGrad.addColorStop(0.2, '#F8FAFC');
  roadGrad.addColorStop(1, '#FFFFFF');
  ctx.fillStyle = roadGrad;
  ctx.fill();
  ctx.clip();

  // 透视横向滚动作格瓷砖
  const tileStep = 70;
  const offset = state.scrollDist % (tileStep * 2);
  for (let ly = -tileStep * 2 + offset; ly < WORLD.LOGIC_HEIGHT + tileStep; ly += tileStep) {
    const p1 = proj(WORLD.LANE_LEFT, ly);
    const p2 = proj(WORLD.LANE_RIGHT, ly);
    const p3 = proj(WORLD.LANE_RIGHT, ly + tileStep);
    const p4 = proj(WORLD.LANE_LEFT, ly + tileStep);
    const idx = Math.floor((ly - offset + 4000) / tileStep);
    if (idx % 2 === 0) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.lineTo(p4.x, p4.y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }

  // 纵向四分跑道线 & 中央荧光虚线
  const laneMarks = [0.25, 0.5, 0.75];
  laneMarks.forEach((f, idx) => {
    const lx = WORLD.LANE_LEFT + WORLD.LANE_WIDTH * f;
    const pt = proj(lx, -10);
    const pb = proj(lx, WORLD.LOGIC_HEIGHT + 20);
    ctx.strokeStyle = idx === 1 ? 'rgba(43, 140, 255, 0.28)' : 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = idx === 1 ? 2.5 : 1.2;
    if (idx === 1) ctx.setLineDash([16, 16]);
    else ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // 左侧斜射晨光窗柱柔光
  const beamStep = 220;
  const beamOff = state.scrollDist % beamStep;
  ctx.fillStyle = 'rgba(255, 245, 175, 0.26)';
  for (let ly = -180 + beamOff; ly < WORLD.LOGIC_HEIGHT + 160; ly += beamStep) {
    const pTop = proj(WORLD.LANE_LEFT, ly);
    const pBot = proj(WORLD.LANE_LEFT, ly + 86);
    const pTopR = proj(WORLD.LANE_RIGHT - 36, ly + 96);
    const pBotR = proj(WORLD.LANE_RIGHT - 36, ly + 178);
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pTopR.x, pTopR.y);
    ctx.lineTo(pBotR.x, pBotR.y);
    ctx.lineTo(pBot.x, pBot.y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 4. 立体跑道两侧荧光笔护栏边缘
  const drawRail = (lx, color) => {
    const pTop = proj(lx, -10);
    const pBot = proj(lx, WORLD.LOGIC_HEIGHT + 20);
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pBot.x, pBot.y);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pBot.x, pBot.y);
    ctx.stroke();
  };
  drawRail(WORLD.LANE_LEFT - 2, COLORS.skyPen);
  drawRail(WORLD.LANE_RIGHT + 2, COLORS.mintMock);

  // 5. 右侧储物柜节奏块 & 左侧窗框节奏块
  const pillarStep = 140;
  const pOff = state.scrollDist % pillarStep;
  for (let ly = -60 + pOff; ly < WORLD.LOGIC_HEIGHT + 40; ly += pillarStep) {
    const pl = proj(WORLD.LANE_LEFT - 22, ly);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    drawRoundedRect(pl.x - 10 * pl.s, pl.y - 26 * pl.s, 14 * pl.s, 48 * pl.s, 4 * pl.s);
    ctx.fill();
    ctx.strokeStyle = '#93C5FD';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const pr = proj(WORLD.LANE_RIGHT + 22, ly);
    ctx.fillStyle = '#CBD5E1';
    drawRoundedRect(pr.x - 6 * pr.s, pr.y - 22 * pr.s, 14 * pr.s, 44 * pr.s, 3 * pr.s);
    ctx.fill();
  }

  // 6. 飘浮半透明试卷纸屑
  for (const sh of state.bgSheets) {
    ctx.save();
    ctx.translate(sh.x + Math.sin(sh.sway) * 8, sh.y);
    ctx.rotate(sh.rot);
    ctx.globalAlpha = sh.alpha;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-sh.w * 0.5, -sh.h * 0.5, sh.w, sh.h);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-sh.w * 0.5, -sh.h * 0.5, sh.w, sh.h);
    ctx.restore();
  }
}

function formatGateLabel(g) {
  switch (g.type) {
    case 'add_pos': return `+${g.value}`;
    case 'add_neg': return g.value >= 0 ? `+${g.value}` : `${g.value}`;
    case 'mul_pos': return `×${g.value}`;
    case 'div_neg': return `÷${g.value}`;
    case 'buff_rate': return `射速+${g.value}%`;
    case 'buff_dmg': return `笔锋+${g.value}%`;
    default: return '';
  }
}

function drawGate(g, ly, alpha = 1) {
  const p = proj(g.x, ly);
  const scalePop = 1 + g.pop * 0.14;
  const w = g.w * p.s * scalePop;
  const h = 58 * p.s * scalePop;
  const x = p.x - w * 0.5;
  const y = p.y - h;
  const bevel = 10 * p.s;

  const isNeg = g.type === 'add_neg' || g.type === 'div_neg';
  const isMul = g.type === 'mul_pos';
  const isBuff = g.type === 'buff_rate' || g.type === 'buff_dmg';

  ctx.save();
  ctx.globalAlpha = alpha;

  // 顶部立体厚度面（受击保持原语义色，不再全白吞掉红/蓝/黄对比）
  ctx.fillStyle = isNeg ? '#DC2626' : isMul ? '#F59E0B' : isBuff ? '#059669' : '#1D6FE0';
  drawRoundedRect(x, y - bevel * 0.55, w, h + bevel * 0.25, 10 * p.s);
  ctx.fill();

  // 主体磨砂玻璃填充
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (isNeg) {
    grad.addColorStop(0, 'rgba(255, 90, 95, 0.92)');
    grad.addColorStop(1, 'rgba(225, 29, 72, 0.8)');
  } else if (isMul) {
    grad.addColorStop(0, 'rgba(43, 140, 255, 0.94)');
    grad.addColorStop(1, 'rgba(30, 64, 175, 0.82)');
  } else if (isBuff) {
    grad.addColorStop(0, 'rgba(31, 209, 154, 0.92)');
    grad.addColorStop(1, 'rgba(5, 150, 105, 0.8)');
  } else {
    grad.addColorStop(0, 'rgba(43, 140, 255, 0.92)');
    grad.addColorStop(1, 'rgba(29, 111, 224, 0.78)');
  }

  drawRoundedRect(x, y, w, h, 9 * p.s);
  ctx.fillStyle = grad;
  ctx.fill();

  // 警示门斜纹 / 玻璃高光斜带 + 受击半透明白光层（始终位于文字下方）
  ctx.save();
  ctx.clip();
  if (isNeg) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 8 * p.s;
    for (let sx = -h; sx < w + h; sx += 22 * p.s) {
      ctx.beginPath();
      ctx.moveTo(x + sx, y + h);
      ctx.lineTo(x + sx + h * 0.65, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.12, y);
    ctx.lineTo(x + w * 0.36, y);
    ctx.lineTo(x + w * 0.18, y + h);
    ctx.lineTo(x - w * 0.04, y + h);
    ctx.closePath();
    ctx.fill();
  }
  if (g.flash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.28, g.flash * 2.4)})`;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();

  // 边框（×2/×3 门用荧光黄描边；受击轻量高亮描边）
  drawRoundedRect(x, y, w, h, 9 * p.s);
  ctx.strokeStyle = isMul ? COLORS.markerGold : g.flash > 0 ? '#FFFFFF' : 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = ((isMul ? 3.4 : 2.2) + (g.flash > 0 ? 1.1 : 0)) * p.s;
  ctx.stroke();

  // 乘法门顶角蓄能条
  if (isMul && g.value < GATE_LIMITS.mulMax) {
    const req = g.tough ? GATE_LIMITS.mulUpgradeShots + 4 : GATE_LIMITS.mulUpgradeShots;
    const ratio = clamp(g.shots / req, 0, 1);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.45)';
    drawRoundedRect(x + 8 * p.s, y + 4 * p.s, w - 16 * p.s, 5 * p.s, 3 * p.s);
    ctx.fill();
    if (ratio > 0) {
      ctx.fillStyle = COLORS.markerGold;
      drawRoundedRect(x + 8 * p.s, y + 4 * p.s, (w - 16 * p.s) * ratio, 5 * p.s, 3 * p.s);
      ctx.fill();
    }
  }

  // 清晰锐利的大字标签
  const label = formatGateLabel(g);
  const fontSize = Math.round((isBuff ? 17 : 28) * p.s);
  ctx.font = `900 ${fontSize}px "DIN Alternate", "Barlow Condensed", "PingFang SC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4.5 * p.s;
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.72)';
  ctx.strokeText(label, p.x, y + h * 0.54);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(label, p.x, y + h * 0.54);

  // 小提示：红门可打翻（加细描边提升任何帧下可读性）
  if (g.type === 'add_neg') {
    ctx.font = `900 ${Math.max(8, Math.round(9.5 * p.s))}px "PingFang SC", sans-serif`;
    ctx.lineWidth = 2.6 * p.s;
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
    ctx.strokeText('可射击翻蓝', p.x, y + h - 8 * p.s);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('可射击翻蓝', p.x, y + h - 8 * p.s);
  } else if (isMul) {
    ctx.font = `900 ${Math.max(8, Math.round(10 * p.s))}px "PingFang SC", sans-serif`;
    ctx.lineWidth = 2.6 * p.s;
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.6)';
    ctx.strokeText('✦ 翻倍提分', p.x, y + h - 8 * p.s);
    ctx.fillStyle = COLORS.markerGold;
    ctx.fillText('✦ 翻倍提分', p.x, y + h - 8 * p.s);
  }

  ctx.restore();
}

function drawBox(box) {
  const p = proj(box.x, box.y);
  const popS = 1 + box.pop * 0.1;
  const w = box.w * p.s * popS;
  const h = box.h * p.s * popS;
  const x = p.x - w * 0.5;
  const y = p.y - h;

  const palette = {
    weapon: { top: '#FFE14D', body: WEAPONS[Math.min(4, box.targetTier - 1)].color, label: `T${box.targetTier} 试卷` },
    ally: { top: '#7DD3FC', body: COLORS.skyPen, label: `+${box.bonus} 人` },
    bomb: { top: '#FCA5A5', body: COLORS.coralRed, label: '爆破' },
    coin: { top: '#FEF08A', body: COLORS.honorGold, label: `★${box.coins}` },
  };
  const pal = palette[box.kind];

  ctx.save();
  // 地面柔影
  ctx.fillStyle = 'rgba(30, 41, 59, 0.18)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 3 * p.s, w * 0.48, 8 * p.s, 0, 0, Math.PI * 2);
  ctx.fill();

  // 立体书箱主体
  drawRoundedRect(x, y, w, h, 9 * p.s);
  ctx.fillStyle = box.hitFlash > 0 ? '#FFFFFF' : pal.body;
  ctx.fill();
  ctx.strokeStyle = COLORS.inkNavy;
  ctx.lineWidth = 2.4 * p.s;
  ctx.stroke();

  // 盒盖高光带
  drawRoundedRect(x + 2 * p.s, y + 2 * p.s, w - 4 * p.s, 13 * p.s, 6 * p.s);
  ctx.fillStyle = pal.top;
  ctx.fill();

  // 图标文字
  ctx.font = `900 ${Math.round(13 * p.s)}px "PingFang SC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.7)';
  ctx.lineWidth = 3 * p.s;
  ctx.strokeText(pal.label, p.x, y + h * 0.56);
  ctx.fillText(pal.label, p.x, y + h * 0.56);

  // HP 血条 + 数字
  const bw = w * 0.88;
  const bh = 6 * p.s;
  const bx = p.x - bw * 0.5;
  const by = y - 10 * p.s;
  ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
  drawRoundedRect(bx, by, bw, bh, 3 * p.s);
  ctx.fill();
  const ratio = clamp(box.hp / box.maxHp, 0, 1);
  ctx.fillStyle = box.kind === 'bomb' ? '#FF5A5F' : COLORS.markerGold;
  drawRoundedRect(bx, by, bw * ratio, bh, 3 * p.s);
  ctx.fill();

  ctx.font = `800 ${Math.max(9, Math.round(10 * p.s))}px "DIN Alternate", sans-serif`;
  ctx.fillStyle = COLORS.inkNavy;
  ctx.fillText(String(Math.max(0, Math.ceil(box.hp))), p.x, by - 7 * p.s);

  ctx.restore();
}

function drawEnemy(e) {
  const p = proj(e.x, e.y);
  const s = e.size * p.s;

  // 函数大题冲锋预警线
  if (e.kind === 'func' && e.chargeState === 'warn') {
    const pEnd = proj(e.x, WORLD.PLAYER_Y + 25);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 90, 95, 0.75)';
    ctx.lineWidth = 3 * p.s;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(pEnd.x, pEnd.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.save();
  // 阴影
  ctx.fillStyle = 'rgba(30, 41, 59, 0.16)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 3 * p.s, s * 0.48, 6 * p.s, 0, 0, Math.PI * 2);
  ctx.fill();

  const flash = e.hitFlash > 0;
  if (e.kind === 'mcq') {
    // 象牙白选择题方块怪 + 折耳 + A/B/C/D
    const x = p.x - s * 0.5;
    const y = p.y - s;
    drawRoundedRect(x, y, s, s, 6 * p.s);
    ctx.fillStyle = flash ? '#FFE4E6' : '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = COLORS.inkNavy;
    ctx.lineWidth = 2.2 * p.s;
    ctx.stroke();

    // 折耳
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.moveTo(x + s - 8 * p.s, y);
    ctx.lineTo(x + s, y + 8 * p.s);
    ctx.lineTo(x + s - 8 * p.s, y + 8 * p.s);
    ctx.closePath();
    ctx.fill();

    ctx.font = `900 ${Math.round(s * 0.58)}px "DIN Alternate", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.inkNavy;
    ctx.fillText(e.letter, p.x, y + s * 0.53);
  } else if (e.kind === 'cloze') {
    // 完形填空靛蓝重甲书砖
    const x = p.x - s * 0.55;
    const y = p.y - s * 0.9;
    drawRoundedRect(x, y, s * 1.1, s * 0.9, 8 * p.s);
    ctx.fillStyle = flash ? '#818CF8' : COLORS.clozeIndigo;
    ctx.fill();
    ctx.strokeStyle = COLORS.inkNavy;
    ctx.lineWidth = 2.6 * p.s;
    ctx.stroke();

    // 3 条发光横线空缺槽
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(x + 9 * p.s, y + (12 + k * 9) * p.s, s * 0.72, 4 * p.s);
    }
    // 血条
    const ratio = clamp(e.hp / e.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(30,41,59,0.75)';
    ctx.fillRect(x, y - 8 * p.s, s * 1.1, 5 * p.s);
    ctx.fillStyle = COLORS.coralRed;
    ctx.fillRect(x, y - 8 * p.s, s * 1.1 * ratio, 5 * p.s);
  } else if (e.kind === 'func') {
    // 函数大题珊瑚橙三角冲锋怪
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - s * 0.52, p.y - s * 0.98);
    ctx.lineTo(p.x + s * 0.52, p.y - s * 0.98);
    ctx.closePath();
    ctx.fillStyle = flash ? '#FFFFFF' : COLORS.coralRed;
    ctx.fill();
    ctx.strokeStyle = COLORS.inkNavy;
    ctx.lineWidth = 2.2 * p.s;
    ctx.stroke();

    ctx.font = `900 ${Math.round(s * 0.34)}px "DIN Alternate", serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('f(x)', p.x, p.y - s * 0.62);
  } else if (e.kind === 'geo') {
    // 立体几何护盾精英怪
    const cy = p.y - s * 0.55;
    ctx.fillStyle = flash ? '#FFFFFF' : '#7C5CFF';
    ctx.beginPath();
    ctx.arc(p.x, cy, s * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.inkNavy;
    ctx.lineWidth = 2 * p.s;
    ctx.stroke();

    if (e.shield > 0) {
      ctx.save();
      ctx.translate(p.x, cy);
      ctx.rotate(state.animClock * 1.8);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.25)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5 * p.s;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const rx = Math.cos(a) * s * 0.58;
        const ry = Math.sin(a) * s * 0.58;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    const ratio = clamp(e.hp / e.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(30,41,59,0.75)';
    ctx.fillRect(p.x - s * 0.5, cy - s * 0.82, s, 5 * p.s);
    ctx.fillStyle = '#7C5CFF';
    ctx.fillRect(p.x - s * 0.5, cy - s * 0.82, s * ratio, 5 * p.s);
  }
  ctx.restore();
}

function drawBoss() {
  const b = state.boss;
  if (!b) return;
  const p = proj(b.x, b.y);
  const w = b.w * p.s;
  const h = b.h * p.s;
  const cy = p.y - h * 0.5;

  // 冲锋红线预警
  if (b.chargeState === 'warn') {
    const pe = proj(b.chargeX, WORLD.PLAYER_Y + 30);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 90, 95, 0.16)';
    ctx.fillRect(pe.x - 54, p.y, 108, pe.y - p.y);
    ctx.strokeStyle = COLORS.coralRed;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.strokeRect(pe.x - 54, p.y, 108, pe.y - p.y);
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(p.x, cy);

  // 狂暴金色光环
  if (b.rage) {
    ctx.save();
    ctx.rotate(state.animClock * 2.2);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
    ctx.lineWidth = 4 * p.s;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 抛物线 / 几何双翼
  ctx.save();
  ctx.rotate(Math.sin(state.animClock * 2.5) * 0.08);
  ctx.fillStyle = b.hitFlash > 0 ? '#FFFFFF' : b.style === 'final' ? '#FEF3C7' : b.style === 'func' ? '#EDE9FE' : '#E0F2FE';
  ctx.strokeStyle = COLORS.inkNavy;
  ctx.lineWidth = 3 * p.s;
  drawRoundedRect(-w * 0.58, -h * 0.42, w * 1.16, h * 0.84, 14 * p.s);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 中央试卷压轴核
  ctx.fillStyle = b.hitFlash > 0 ? '#FFFFFF' : b.style === 'final' ? '#7C5CFF' : b.style === 'func' ? '#1E3A8A' : '#0EA5E9';
  drawRoundedRect(-w * 0.34, -h * 0.5, w * 0.68, h, 14 * p.s);
  ctx.fill();
  ctx.strokeStyle = b.rage ? COLORS.markerGold : '#FFFFFF';
  ctx.lineWidth = 3 * p.s;
  ctx.stroke();

  // 巨大红批印章核
  ctx.beginPath();
  ctx.arc(0, 0, 26 * p.s, 0, Math.PI * 2);
  ctx.fillStyle = b.hitFlash > 0 ? '#FFF1F2' : COLORS.coralRed;
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5 * p.s;
  ctx.stroke();

  ctx.font = `900 ${Math.round(16 * p.s)}px "PingFang SC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('压轴', 0, 1);

  ctx.restore();
}

function drawSquad() {
  const baseP = proj(state.squadX, WORLD.PLAYER_Y);
  const wDef = WEAPONS[state.weaponTier - 1];

  // 无敌护盾纸盾圈
  if (state.invulnTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(31, 209, 154, 0.85)';
    ctx.fillStyle = 'rgba(31, 209, 154, 0.14)';
    ctx.lineWidth = 3.5;
    const rad = getCurrentSquadRadius() * 1.15;
    ctx.beginPath();
    ctx.arc(baseP.x, baseP.y - 14, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 狂热连笔金环
  if (state.feverTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 225, 77, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(baseP.x, baseP.y + 4, getCurrentSquadRadius() * 1.05, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 费马螺旋排布学习分身（最多 50 个）
  const units = state.visualUnits;
  const GOLDEN_ANGLE = 2.399963229728653;
  const positions = [];
  for (let i = units.length - 1; i >= 0; i--) {
    const u = units[i];
    const r = i === 0 ? 0 : Math.sqrt(i) * 8.4;
    const ang = i * GOLDEN_ANGLE;
    const lx = clamp(state.squadX + Math.cos(ang) * r, WORLD.LANE_LEFT + 14, WORLD.LANE_RIGHT - 14);
    const ly = WORLD.PLAYER_Y + Math.sin(ang) * r * 0.56;
    positions.push({ lx, ly, isHero: i === 0, pop: u.pop, idx: i });
  }

  // 从后向前绘制增加层次感
  positions.sort((a, b) => a.ly - b.ly);

  for (const pos of positions) {
    const p = proj(pos.lx, pos.ly);
    const bob = Math.abs(Math.sin(state.animClock * 13 + pos.idx * 0.9)) * 3.5;
    const scale = p.s * (pos.isHero ? 1.18 : 0.88) * pos.pop;
    const y = p.y - bob;

    ctx.save();
    ctx.translate(p.x, y);
    ctx.scale(scale, scale);

    // 地面小影
    ctx.fillStyle = 'rgba(30, 41, 59, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, bob * 0.8 + 2, 8.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!pos.isHero) ctx.globalAlpha = 0.86;

    // 帆布书包
    ctx.fillStyle = pos.isHero ? COLORS.backpackGold : '#60A5FA';
    drawRoundedRect(-7.5, -16, 15, 11, 3);
    ctx.fill();
    ctx.strokeStyle = COLORS.inkNavy;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 校服身体
    ctx.fillStyle = pos.isHero ? COLORS.uniformNavy : COLORS.skyPen;
    drawRoundedRect(-6.5, -15, 13, 12, 4);
    ctx.fill();

    // 白衣领
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-4.5, -15, 9, 3);

    // 圆润头部
    ctx.beginPath();
    ctx.arc(0, -21, 7.2, 0, Math.PI * 2);
    ctx.fillStyle = pos.isHero ? '#1E293B' : '#0284C7';
    ctx.fill();
    ctx.strokeStyle = pos.isHero ? '#FFFFFF' : '#BAE6FD';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 右手高举发光钢笔（随试卷阶位变色）
    if (pos.isHero || pos.idx % 3 === 0) {
      ctx.strokeStyle = wDef.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(6, -12);
      ctx.lineTo(10, -26);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, -27, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.markerGold;
      ctx.fill();
    }

    ctx.restore();
  }

  // 头顶人数徽章胶囊
  const badgeY = baseP.y + 22;
  const label = `${state.squad} 人`;
  ctx.save();
  ctx.font = '900 13px "DIN Alternate", "PingFang SC", sans-serif';
  const tw = ctx.measureText(label).width;
  const pw = tw + 18;
  drawRoundedRect(baseP.x - pw * 0.5, badgeY - 11, pw, 22, 11);
  ctx.fillStyle = state.feverTimer > 0 ? COLORS.honorGold : COLORS.inkNavy;
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = state.feverTimer > 0 ? COLORS.inkNavy : '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, baseP.x, badgeY + 0.5);
  ctx.restore();
}

function drawBullets() {
  for (const b of state.bullets) {
    const p = proj(b.x, b.y);
    const s = p.s;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = b.color;
    if (b.tier === 1) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.2 * s, 8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.tier === 2) {
      drawRoundedRect(-3 * s, -9 * s, 6 * s, 14 * s, 2.5 * s);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-1.2 * s, -7 * s, 2.4 * s, 8 * s);
    } else if (b.tier === 3) {
      ctx.beginPath();
      ctx.moveTo(0, -12 * s);
      ctx.lineTo(5 * s, 4 * s);
      ctx.lineTo(-5 * s, 4 * s);
      ctx.closePath();
      ctx.fill();
    } else if (b.tier === 4) {
      drawRoundedRect(-4 * s, -15 * s, 8 * s, 22 * s, 4 * s);
      ctx.fill();
      ctx.fillStyle = '#FFE14D';
      ctx.fillRect(-1.8 * s, -12 * s, 3.6 * s, 12 * s);
    } else {
      ctx.shadowColor = '#F59E0B';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 6.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawEffects() {
  for (const r of state.rings) {
    const p = proj(r.x, r.y);
    const a = clamp(r.life / r.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.lineWidth * a;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r.r * p.s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const pt of state.particles) {
    const p = proj(pt.x, pt.y);
    const a = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(p.x, p.y);
    if (pt.kind === 'check') {
      ctx.font = `900 ${Math.round(pt.size * p.s)}px "PingFang SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.coralRed;
      ctx.fillText('✓', 0, 0);
    } else {
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size * 0.5, -pt.size * 0.35, pt.size, pt.size * 0.7);
    }
    ctx.restore();
  }

  for (const f of state.floaters) {
    const p = proj(f.x, f.y);
    const a = clamp(f.life / f.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `900 ${Math.round(f.size * p.s)}px "DIN Alternate", "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, p.x, p.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, p.x, p.y);
    ctx.restore();
  }
}

function render() {
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  // 填充外围手机刘海/留白底色保持一致明亮
  ctx.fillStyle = '#E0F2FE';
  ctx.fillRect(0, 0, view.cssW, view.cssH);

  let sx = 0;
  let sy = 0;
  if (state.shakeTimer > 0) {
    sx = (Math.random() - 0.5) * state.shakeIntensity * 2;
    sy = (Math.random() - 0.5) * state.shakeIntensity * 2;
  }

  ctx.save();
  ctx.translate(view.offsetX + sx, view.offsetY + sy);
  ctx.scale(view.scale, view.scale);

  drawCorridorBackground();

  // 标题界面展示一抹生动预览算术门
  if (state.mode === 'title') {
    const bob = Math.sin(state.animClock * 2.2) * 6;
    drawGate(
      { x: 124, w: 162, type: 'mul_pos', value: 2, shots: 5, pop: 0, flash: 0 },
      245 + bob,
      0.92,
    );
    drawGate(
      { x: 296, w: 162, type: 'add_neg', value: -12, shots: 0, pop: 0, flash: 0 },
      245 + bob,
      0.92,
    );
  }

  // 绘制门对
  for (const p of state.gatePairs) {
    const alphaL = p.resolved ? (p.left.chosen ? Math.max(0, p.fadeTimer / 0.25) : 0.22) : 1;
    const alphaR = p.resolved ? (p.right.chosen ? Math.max(0, p.fadeTimer / 0.25) : 0.22) : 1;
    drawGate(p.left, p.y, alphaL);
    drawGate(p.right, p.y, alphaR);
  }

  // 按纵深顺序绘制书箱与题怪
  const renderables = [];
  for (const box of state.boxes) renderables.push({ y: box.y, draw: () => drawBox(box) });
  for (const e of state.enemies) renderables.push({ y: e.y, draw: () => drawEnemy(e) });
  renderables.sort((a, b) => a.y - b.y);
  for (const item of renderables) item.draw();

  drawBoss();
  drawBullets();
  drawSquad();
  drawEffects();

  // 受击红框闪屏 / 翻蓝白光闪屏
  if (state.hurtFlash > 0) {
    ctx.fillStyle = `rgba(255, 90, 95, ${state.hurtFlash * 0.28})`;
    ctx.fillRect(0, 0, WORLD.LOGIC_WIDTH, WORLD.LOGIC_HEIGHT);
  }
  if (state.whiteFlash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${state.whiteFlash * 0.45})`;
    ctx.fillRect(0, 0, WORLD.LOGIC_WIDTH, WORLD.LOGIC_HEIGHT);
  }

  ctx.restore();
}

// ==================== UI 渲染同步 ====================
function renderPrepUI() {
  walletCredits.textContent = String(saveData.credits);
  prepBestScore.textContent = String(saveData.bestScore);
  const startSquad = Math.min(
    WORLD.INITIAL_SQUAD_CAP,
    WORLD.INITIAL_SQUAD_BASE + saveData.upgrades.startSquad + (prepBoostReady ? 5 : 0),
  );
  prepStartSquad.textContent = String(startSquad);

  stagePicker.innerHTML = '';
  for (const st of STAGE_DEFS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stage-btn';
    if (st.id === selectedStageId) btn.classList.add('active');
    if (st.id >= 1 && saveData.clearedStages.includes(st.id)) btn.classList.add('cleared');
    btn.innerHTML = `<span>${st.shortName}</span><small>${st.endless ? (saveData.endlessBestWave ? `最高W${saveData.endlessBestWave}` : '无尽') : st.targetLabel}</small>`;
    btn.addEventListener('click', () => {
      sound.playClick();
      selectedStageId = st.id;
      renderPrepUI();
    });
    stagePicker.appendChild(btn);
  }

  upgradesGrid.innerHTML = '';
  for (const def of UPGRADES) {
    const lv = saveData.upgrades[def.id] || 0;
    const isMax = lv >= def.maxLevel;
    const cost = isMax ? 0 : getUpgradeCost(def, lv);
    const canBuy = !isMax && saveData.credits >= cost;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'upg-btn' + (isMax ? ' maxed' : '');
    btn.disabled = !canBuy;
    btn.innerHTML = `
      <div class="upg-top">
        <span>${def.icon} ${def.name}</span>
        <span class="upg-lv">${lv}/${def.maxLevel}</span>
      </div>
      <div class="upg-bottom">
        <span>当前 ${def.formatGain(lv)}</span>
        <span class="upg-cost">${isMax ? '已满级' : `⭐ ${cost}`}</span>
      </div>
    `;
    btn.addEventListener('click', () => {
      if (isMax || saveData.credits < cost) return;
      saveData.credits -= cost;
      saveData.upgrades[def.id] = lv + 1;
      sound.playCoin();
      persistSave(true);
      renderPrepUI();
      showToast(`${def.name} 升至 ${lv + 1} 级！`, 1400);
    });
    upgradesGrid.appendChild(btn);
  }
  updateDesktopWings();
}

// 与刻度标签 450 / 560 / 620 / 680 / 705（0% / 25% / 50% / 75% / 100%）严格分段对齐
function calcRulerPercent(score) {
  const stops = [
    [450, 0],
    [560, 25],
    [620, 50],
    [680, 75],
    [705, 100],
  ];
  if (score <= stops[0][0]) return 0;
  for (let i = 1; i < stops.length; i++) {
    const [s0, p0] = stops[i - 1];
    const [s1, p1] = stops[i];
    if (score <= s1) {
      return p0 + ((score - s0) / (s1 - s0)) * (p1 - p0);
    }
  }
  return 100;
}

function updateHudUI(force) {
  const prog = getProgressRatio();
  hudStageLabel.textContent = state.stageDef.endless
    ? `考神拉练 · W${state.wave}`
    : state.stageDef.name;
  hudProgressPct.textContent = state.stageDef.endless ? `W${state.wave}` : `${Math.round(prog * 100)}%`;
  hudProgressFill.style.width = `${Math.round(prog * 100)}%`;
  hudScore.textContent = String(state.currentScore);

  const w = WEAPONS[state.weaponTier - 1];
  hudWeaponPill.textContent = `T${w.tier} ${w.name}`;
  hudCreditPill.textContent = `★ ${state.bonusCoins}`;
  hudFlipPill.textContent = `翻蓝 ×${state.flippedRedGates}`;
  hudFeverPill.classList.toggle('hidden', state.feverTimer <= 0);

  if (state.boss) {
    bossBar.classList.remove('hidden');
    bossHpText.textContent = `${Math.max(0, Math.ceil(state.boss.hp))}`;
    bossHpFill.style.width = `${clamp((state.boss.hp / state.boss.maxHp) * 100, 0, 100)}%`;
  } else if (force) {
    bossBar.classList.add('hidden');
  }

  updateDesktopWings();
}

function updateDesktopWings() {
  const isTitle = state.mode === 'title';
  const activeTier = isTitle ? (prepBoostReady ? 2 : 1) : state.weaponTier;
  const activeSquad = isTitle
    ? Math.min(
        WORLD.INITIAL_SQUAD_CAP,
        WORLD.INITIAL_SQUAD_BASE + saveData.upgrades.startSquad + (prepBoostReady ? 5 : 0),
      )
    : state.squad;
  const rateBonus = isTitle ? saveData.upgrades.baseRate * 6 : state.gateRateBonus + saveData.upgrades.baseRate * 6;
  const dmgBonus = isTitle ? saveData.upgrades.baseDamage * 10 : state.gateDmgBonus + saveData.upgrades.baseDamage * 10;

  const w = WEAPONS[activeTier - 1];
  deskWeaponBadge.className = `weapon-showcase tier-${w.tier}`;
  deskWeaponTier.textContent = `T${w.tier}`;
  deskWeaponName.textContent = w.name;
  const effRate = Math.min(
    WORLD.MAX_FIRE_RATE,
    WORLD.BASE_FIRE_RATE * (1 + rateBonus / 100) * w.fireRateMult,
  );
  deskWeaponDesc.textContent = `${w.shortDesc} · ${effRate.toFixed(1)}发/s`;
  [...deskTierDots.children].forEach((dot, idx) => {
    dot.classList.toggle('active', idx < w.tier);
  });

  deskBuffRate.textContent = `+${rateBonus}%`;
  deskBuffDmg.textContent = `+${dmgBonus}%`;
  deskFeverState.textContent = state.feverTimer > 0 ? `剩余 ${state.feverTimer.toFixed(1)}s` : '待触发';
  deskFeverState.className = state.feverTimer > 0 ? 'gold' : 'muted';

  const scoreShown = isTitle ? saveData.bestScore : state.currentScore;
  const rank = getRankByScore(scoreShown);
  const next = getNextRank(scoreShown);
  deskScore.textContent = String(scoreShown);
  deskRankBadge.textContent = rank.title;
  deskRankBadge.style.background = rank.bg;
  deskRankBadge.style.color = rank.color;
  deskRankGap.textContent = next ? `距${next.title}差 ${next.min - scoreShown} 分` : '已登顶状元线';
  deskRulerFill.style.width = `${calcRulerPercent(scoreShown)}%`;

  deskSquad.textContent = `${activeSquad} 人`;
  deskFlips.textContent = `${state.flippedRedGates} 次`;
  deskCoins.textContent = `+${state.bonusCoins}`;
  deskKills.textContent = `${state.kills} 只`;

  const board = [...SEED_BOARD, { name: '你', avatar: '✏️', score: scoreShown, isMe: true }]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  deskLeaderboard.innerHTML = board
    .map(
      (item, idx) =>
        `<li class="${item.isMe ? 'is-me' : ''}"><span>${idx + 1}. ${item.avatar} ${item.name}</span><strong>${item.score} 分</strong></li>`,
    )
    .join('');
}

// ==================== 输入控制（触控拖拽 + 鼠标 + 键盘） ====================
const keys = { left: false, right: false };
let dragging = false;
let dragStartClientX = 0;
let dragStartTargetX = WORLD.LOGIC_WIDTH * 0.5;
let activePointerType = 'mouse';

canvasFrame.addEventListener('pointerdown', (e) => {
  if (state.mode !== 'playing') return;
  if (e.target.closest('button')) return;
  dragging = true;
  activePointerType = e.pointerType || 'mouse';
  dragStartClientX = e.clientX;
  dragStartTargetX = state.targetX;
  if (activePointerType === 'mouse') {
    state.targetX = clamp(screenToLogicX(e.clientX), WORLD.LANE_LEFT + 20, WORLD.LANE_RIGHT - 20);
  }
  canvasFrame.setPointerCapture?.(e.pointerId);
});

canvasFrame.addEventListener('pointermove', (e) => {
  if (state.mode !== 'playing') return;
  if (e.pointerType === 'touch' || dragging) {
    if (!dragging && e.pointerType === 'touch') return;
    if (e.pointerType === 'touch') {
      const dx = (e.clientX - dragStartClientX) / (view.scale * projScale(WORLD.PLAYER_Y));
      state.targetX = clamp(dragStartTargetX + dx * 1.12, WORLD.LANE_LEFT + 20, WORLD.LANE_RIGHT - 20);
    } else {
      state.targetX = clamp(screenToLogicX(e.clientX), WORLD.LANE_LEFT + 20, WORLD.LANE_RIGHT - 20);
    }
  }
});

const endDrag = () => {
  dragging = false;
};
canvasFrame.addEventListener('pointerup', endDrag);
canvasFrame.addEventListener('pointercancel', endDrag);

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') {
    keys.left = true;
    e.preventDefault();
  } else if (k === 'arrowright' || k === 'd') {
    keys.right = true;
    e.preventDefault();
  } else if (k === ' ' || k === 'p') {
    if (state.mode === 'playing' || state.mode === 'paused') {
      e.preventDefault();
      togglePause();
    }
  } else if (k === 'enter' && state.mode === 'title') {
    startRun(selectedStageId);
  }
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') keys.left = false;
  if (k === 'arrowright' || k === 'd') keys.right = false;
});

// ==================== 按钮交互绑定 ====================
btnStart.addEventListener('click', () => startRun(selectedStageId));

btnBoostPrep.addEventListener('click', async () => {
  sound.playClick();
  if (prepBoostReady) {
    showToast('已备好考前助力，点击开始冲刺即可生效！', 1600);
    return;
  }
  btnBoostPrep.disabled = true;
  const res = await h5api.showRewardedBoost({
    reason: '考前押题助力：本局起手 +5 名分身并获赠 T2 单元达标卷',
    rewardLabel: '开局 +5人 & T2 卷',
  });
  btnBoostPrep.disabled = false;
  if (!res || !res.granted) {
    showToast('已取消考前助力');
    return;
  }
  prepBoostReady = true;
  boostPrepLabel.textContent = '✓ 已就绪 +5人/T2';
  btnBoostPrep.classList.add('activated');
  sound.playMerge(2);
  renderPrepUI();
  showToast('⚡ 助力就绪！本局 +5 人 & T2 卷起跑', 2000);
});

btnPause.addEventListener('click', () => togglePause(true));
btnResume.addEventListener('click', () => togglePause(false));
btnPauseRestart.addEventListener('click', () => startRun(state.stageDef.id));
btnPauseHome.addEventListener('click', goHome);

btnReviveBoost.addEventListener('click', handleReviveBoost);
btnReviveSkip.addEventListener('click', () => finishRun(false));

btnResultPrimary.addEventListener('click', () => {
  const nextStage = Number(btnResultPrimary.dataset.nextStage || selectedStageId);
  startRun(nextStage);
});
btnResultHome.addEventListener('click', goHome);

btnResultShare.addEventListener('click', () => {
  sound.playClick();
  const lr = state.lastResult || { examScore: state.currentScore, rank: getRankByScore(state.currentScore), weaponName: '随堂小测' };
  const shareUrl = `${window.location.origin}${window.location.pathname}?score=${lr.examScore}`;
  posterScore.textContent = `${lr.examScore} 分`;
  posterRank.textContent = `评定称号：${lr.rank.title} · ${lr.weaponName}`;
  posterDesc.textContent = `我在《冲刺押题卷》中打出 ${lr.examScore} 分（${lr.rank.title}），翻蓝红门 ${state.flippedRedGates} 次，敢来挑战吗？`;
  shareUrlInput.value = shareUrl;
  shareOverlay.classList.remove('hidden');
  h5api.share({
    title: `冲刺押题卷 · 我考了 ${lr.examScore} 分！`,
    desc: `评定称号「${lr.rank.title}」，翻蓝红门 ${state.flippedRedGates} 次，快来备考长廊一决高下！`,
    url: shareUrl,
    score: lr.examScore,
  });
});

btnCloseShare.addEventListener('click', () => {
  sound.playClick();
  shareOverlay.classList.add('hidden');
});

btnCopyLink.addEventListener('click', async () => {
  sound.playClick();
  try {
    await navigator.clipboard.writeText(shareUrlInput.value);
    showToast('已复制战绩链接！', 1600);
  } catch {
    shareUrlInput.select();
    showToast('请长按或按 Ctrl+C 复制', 1800);
  }
});

// ==================== 云存档加载与主循环启动 ====================
async function bootstrap() {
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(resizeCanvas).observe(stageColumn || canvasFrame);
  }

  renderPrepUI();

  const remote = await h5api.loadCloudData();
  if (remote) {
    saveData = normalizeSave(remote);
    renderPrepUI();
    updateDesktopWings();
  }

  window.addEventListener('h5api:init', (ev) => {
    const cloud = ev.detail?.cloudSave;
    if (cloud) {
      saveData = normalizeSave(cloud);
      renderPrepUI();
      updateDesktopWings();
    }
  });

  let lastTime = performance.now();
  function frame(now) {
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    updateSimulation(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

bootstrap();
