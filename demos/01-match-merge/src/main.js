import Matter from 'matter-js';
import { mountPerfHud } from '../../../shared/perf-hud.js';
import { sound } from '../../../shared/sound.js';

mountPerfHud({ engineLabel: 'Matter.js · Canvas 2D' });

const { Engine, World, Bodies, Body, Events } = Matter;

const WIDTH = 440;
const HEIGHT = 620;
const WALL_THICK = 40;
const DANGER_Y = 108;
const DROP_Y = 54;
const BEST_KEY = 'gamesDemo_match_merge_best';

const TIERS = [
  { name: '冰块', r: 18, color: '#7DD3FC', glow: '#38BDF8', icon: '🧊', score: 2 },
  { name: '青柠', r: 23, color: '#4ADE80', glow: '#22C55E', icon: '🍋', score: 4 },
  { name: '樱桃', r: 29, color: '#FB7185', glow: '#F43F5E', icon: '🍒', score: 8 },
  { name: '蓝柑', r: 35, color: '#38BDF8', glow: '#0284C7', icon: '🍸', score: 16 },
  { name: '朗姆', r: 42, color: '#F59E0B', glow: '#D97706', icon: '🥃', score: 32 },
  { name: '玫瑰酒', r: 50, color: '#F472B6', glow: '#DB2777', icon: '🍷', score: 64 },
  { name: '威士忌', r: 58, color: '#D97706', glow: '#B45309', icon: '🍾', score: 128 },
  { name: '香槟', r: 67, color: '#FDE047', glow: '#EAB308', icon: '🥂', score: 256 },
  { name: '黄金王冠特调', r: 76, color: '#FBBF24', glow: '#F59E0B', icon: '👑', score: 512 },
];

const REWARDS = [
  { score: 60, title: '微醺入场券', desc: '60 分解锁' },
  { score: 220, title: '霓虹吧台徽章', desc: '220 分解锁' },
  { score: 600, title: '首席调酒师卡', desc: '600 分解锁' },
  { score: 1400, title: '黄金王冠典藏', desc: '1400 分解锁' },
];

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const dpr = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = WIDTH * dpr;
canvas.height = HEIGHT * dpr;
ctx.scale(dpr, dpr);

const scoreEl = document.getElementById('score-val');
const bestEl = document.getElementById('best-val');
const comboEl = document.getElementById('combo-pill');
const nextOrbEl = document.getElementById('next-orb');
const nextNameEl = document.getElementById('next-name');
const nextTierEl = document.getElementById('next-tier');
const rewardListEl = document.getElementById('reward-list');
const rescueBtn = document.getElementById('btn-rescue');
const rescueCountEl = document.getElementById('rescue-count');
const gameoverOverlay = document.getElementById('gameover-overlay');
const finalScoreEl = document.getElementById('final-score-val');
const finalBestEl = document.getElementById('final-best-val');
const toastEl = document.getElementById('toast');
const shareModal = document.getElementById('share-modal');
const posterScoreEl = document.getElementById('poster-score');
const posterRankEl = document.getElementById('poster-rank');
const shareInputEl = document.getElementById('share-url-input');

let engine = null;
let orbs = [];
let particles = [];
let popups = [];
let pendingMerges = [];
let score = 0;
let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
let aimX = WIDTH / 2;
let currentTier = 0;
let nextTier = 1;
let lastDropAt = 0;
let combo = 1;
let lastMergeAt = 0;
let dangerSeconds = 0;
let shakeMag = 0;
let rescueUses = 2;
let gameOver = false;
let toastTimer = 0;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
}

function randomSpawnTier() {
  return Math.floor(Math.random() * 4);
}

function clampAim(x, tier) {
  const r = TIERS[tier].r;
  return Math.max(r + 12, Math.min(WIDTH - r - 12, x));
}

function updateNextPreview() {
  const t = TIERS[nextTier];
  nextOrbEl.style.background = `radial-gradient(circle at 30% 30%, #ffffffaa, ${t.color} 55%, ${t.glow})`;
  nextOrbEl.textContent = t.icon;
  nextNameEl.textContent = t.name;
  nextTierEl.textContent = `Tier ${nextTier + 1} / ${TIERS.length}`;
}

function updateRewardsUI() {
  rewardListEl.innerHTML = REWARDS.map((r) => {
    const unlocked = score >= r.score;
    return `
      <div class="reward-item ${unlocked ? 'unlocked' : ''}">
        <strong>${unlocked ? '🔓 ' : '🔒 '}${r.title}</strong>
        <span>${r.desc}</span>
      </div>
    `;
  }).join('');
}

function updateScoreUI() {
  scoreEl.textContent = String(score);
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(BEST_KEY, String(bestScore));
  }
  bestEl.textContent = String(bestScore);
  comboEl.textContent = `连击 x${combo}`;
  updateRewardsUI();
}

function spawnParticles(x, y, color, count = 16) {
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 1.6 + Math.random() * 3.8;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.8,
      r: 2.5 + Math.random() * 3.5,
      color,
      alpha: 1,
    });
  }
}

function spawnPopup(x, y, text, color = '#FDE047') {
  popups.push({ x, y, text, color, alpha: 1, vy: -1.1 });
}

function createOrb(x, y, tier, isFresh = true) {
  const cfg = TIERS[tier];
  const body = Bodies.circle(x, y, cfg.r, {
    restitution: 0.25,
    friction: 0.25,
    frictionAir: 0.008,
    density: 0.002 + tier * 0.0003,
    label: 'orb',
  });
  body.tier = tier;
  body.spawnedAt = performance.now();
  body.isFresh = isFresh;
  orbs.push(body);
  World.add(engine.world, body);
  return body;
}

function initGame() {
  if (engine) {
    World.clear(engine.world, false);
    Engine.clear(engine);
  }
  engine = Engine.create({ gravity: { x: 0, y: 1.15 } });
  orbs = [];
  particles = [];
  popups = [];
  pendingMerges = [];
  score = 0;
  combo = 1;
  dangerSeconds = 0;
  shakeMag = 0;
  rescueUses = 2;
  gameOver = false;
  currentTier = randomSpawnTier();
  nextTier = randomSpawnTier();
  aimX = WIDTH / 2;

  const ground = Bodies.rectangle(WIDTH / 2, HEIGHT + WALL_THICK / 2 - 4, WIDTH + 40, WALL_THICK, {
    isStatic: true,
    friction: 0.5,
    label: 'wall',
  });
  const leftWall = Bodies.rectangle(-WALL_THICK / 2 + 6, HEIGHT / 2, WALL_THICK, HEIGHT * 2, {
    isStatic: true,
    friction: 0.2,
    label: 'wall',
  });
  const rightWall = Bodies.rectangle(WIDTH + WALL_THICK / 2 - 6, HEIGHT / 2, WALL_THICK, HEIGHT * 2, {
    isStatic: true,
    friction: 0.2,
    label: 'wall',
  });
  World.add(engine.world, [ground, leftWall, rightWall]);

  Events.on(engine, 'collisionStart', (ev) => {
    if (gameOver) return;
    const mergedIds = new Set();
    for (const pair of ev.pairs) {
      const a = pair.bodyA;
      const b = pair.bodyB;
      if (a.label !== 'orb' || b.label !== 'orb') continue;
      a.isFresh = false;
      b.isFresh = false;
      if (a.tier !== b.tier) continue;
      if (a.tier >= TIERS.length - 1) continue;
      if (mergedIds.has(a.id) || mergedIds.has(b.id) || a.isRemoving || b.isRemoving) continue;
      mergedIds.add(a.id);
      mergedIds.add(b.id);
      a.isRemoving = true;
      b.isRemoving = true;
      pendingMerges.push({ a, b });
    }
  });

  Events.on(engine, 'afterUpdate', () => {
    if (!pendingMerges.length) return;
    const batch = pendingMerges.splice(0, pendingMerges.length);
    const now = performance.now();
    for (const { a, b } of batch) {
      if (!orbs.includes(a) || !orbs.includes(b)) continue;
      const nextT = a.tier + 1;
      const mx = (a.position.x + b.position.x) / 2;
      const my = (a.position.y + b.position.y) / 2;

      World.remove(engine.world, a);
      World.remove(engine.world, b);
      orbs = orbs.filter((o) => o !== a && o !== b);

      const newOrb = createOrb(mx, my, nextT, false);
      Body.setVelocity(newOrb, { x: 0, y: -1.5 });

      if (now - lastMergeAt < 1300) {
        combo = Math.min(8, combo + 1);
      } else {
        combo = 1;
      }
      lastMergeAt = now;

      const gained = TIERS[nextT].score * combo;
      score += gained;
      shakeMag = Math.min(8, 2 + nextT * 0.7);
      spawnParticles(mx, my, TIERS[nextT].color, 14 + nextT * 2);
      spawnPopup(mx, my - 10, `+${gained}${combo > 1 ? ` (x${combo})` : ''}`);
      sound.playMerge(nextT);
      updateScoreUI();
    }
  });

  gameoverOverlay.classList.add('hidden');
  rescueCountEl.textContent = `${rescueUses}/2`;
  rescueBtn.disabled = false;
  updateNextPreview();
  updateScoreUI();
}

function dropOrb() {
  if (gameOver) return;
  const now = performance.now();
  if (now - lastDropAt < 420) return;
  lastDropAt = now;

  const x = clampAim(aimX, currentTier);
  createOrb(x, DROP_Y, currentTier, true);
  sound.playPop();

  currentTier = nextTier;
  nextTier = randomSpawnTier();
  aimX = clampAim(aimX, currentTier);
  updateNextPreview();
}

function triggerRescue() {
  if (gameOver || rescueUses <= 0) return;
  if (orbs.length === 0) {
    showToast('当前杯中暂无特调球可消除');
    return;
  }
  const smallOrbs = orbs.filter((o) => o.tier <= 3);
  const candidates = smallOrbs.length > 0 ? smallOrbs : orbs;
  candidates.sort((a, b) => a.position.y - b.position.y);
  const target = candidates[0];

  World.remove(engine.world, target);
  orbs = orbs.filter((o) => o !== target);
  rescueUses -= 1;
  rescueCountEl.textContent = `${rescueUses}/2`;
  if (rescueUses === 0) rescueBtn.disabled = true;

  spawnParticles(target.position.x, target.position.y, '#FB7185', 22);
  spawnPopup(target.position.x, target.position.y, '好友助力消除!', '#FB7185');
  sound.playCoin();
  showToast('好友助力成功：已消除上方阻碍球体！');
}

function openShareModal() {
  const unlocked = REWARDS.filter((r) => score >= r.score);
  const rankTitle = unlocked.length ? unlocked[unlocked.length - 1].title : '微醺见习生';
  posterScoreEl.textContent = `${score} 分`;
  posterRankEl.textContent = `最高荣誉：${rankTitle}`;
  const url = `${window.location.origin}${window.location.pathname}?challenge=${score}`;
  shareInputEl.value = url;
  shareModal.classList.remove('hidden');
  sound.playClick();
}

function drawOrb(x, y, angle, tier, alpha = 1) {
  const cfg = TIERS[tier];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);

  const grad = ctx.createRadialGradient(-cfg.r * 0.3, -cfg.r * 0.3, cfg.r * 0.12, 0, 0, cfg.r);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.28, cfg.color);
  grad.addColorStop(1, cfg.glow);

  ctx.beginPath();
  ctx.arc(0, 0, cfg.r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();

  // Glass highlight crescent
  ctx.beginPath();
  ctx.ellipse(-cfg.r * 0.32, -cfg.r * 0.34, cfg.r * 0.24, cfg.r * 0.12, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fill();

  ctx.font = `${Math.max(14, Math.round(cfg.r * 0.78))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cfg.icon, 0, 2);

  ctx.restore();
}

function render(now) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  if (shakeMag > 0.2) {
    ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
    shakeMag *= 0.82;
  }

  // Vessel backdrop & subtle vertical ribs
  const bgGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  bgGrad.addColorStop(0, '#241614');
  bgGrad.addColorStop(1, '#170E0D');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.lineWidth = 1;
  for (let gx = 44; gx < WIDTH; gx += 44) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, HEIGHT);
    ctx.stroke();
  }

  // Danger line
  const isDanger = dangerSeconds > 0.2;
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = isDanger ? 2.5 : 1.5;
  ctx.strokeStyle = isDanger
    ? `rgba(244, 63, 94, ${0.5 + 0.5 * Math.sin(now * 0.015)})`
    : 'rgba(251, 191, 36, 0.35)';
  ctx.beginPath();
  ctx.moveTo(10, DANGER_Y);
  ctx.lineTo(WIDTH - 10, DANGER_Y);
  ctx.stroke();
  ctx.restore();

  if (isDanger && !gameOver) {
    ctx.fillStyle = '#FB7185';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`溢出警戒 ${Math.max(0, 2.5 - dangerSeconds).toFixed(1)}s`, WIDTH - 14, DANGER_Y - 8);
  }

  // Aim guide and ghost ball
  if (!gameOver) {
    const ax = clampAim(aimX, currentTier);
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(ax, DROP_Y);
    ctx.lineTo(ax, HEIGHT - 8);
    ctx.stroke();
    ctx.restore();
    drawOrb(ax, DROP_Y, 0, currentTier, 0.88);
  }

  // Physics orbs
  for (const orb of orbs) {
    drawOrb(orb.position.x, orb.position.y, orb.angle, orb.tier, 1);
  }

  // Particles
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.12;
    p.alpha -= 0.03;
    if (p.alpha <= 0) {
      particles.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Floating score popups
  for (let i = popups.length - 1; i >= 0; i -= 1) {
    const pop = popups[i];
    pop.y += pop.vy;
    pop.alpha -= 0.022;
    if (pop.alpha <= 0) {
      popups.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = pop.alpha;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  ctx.restore();
}

let lastFrame = performance.now();
function loop(now) {
  const dt = Math.min(now - lastFrame, 33.33);
  lastFrame = now;

  if (!gameOver) {
    Engine.update(engine, dt);

    // Check overflow above danger line
    let anyAbove = false;
    for (const orb of orbs) {
      if (now - orb.spawnedAt < 1100) continue;
      if (orb.position.y - TIERS[orb.tier].r < DANGER_Y && Math.abs(orb.velocity.y) < 1.2) {
        anyAbove = true;
        break;
      }
    }
    if (anyAbove) {
      dangerSeconds += dt / 1000;
      if (dangerSeconds >= 2.5) {
        gameOver = true;
        finalScoreEl.textContent = String(score);
        finalBestEl.textContent = String(bestScore);
        gameoverOverlay.classList.remove('hidden');
        sound.playFail();
      }
    } else {
      dangerSeconds = Math.max(0, dangerSeconds - dt / 1500);
    }

    if (now - lastMergeAt > 1500 && combo !== 1) {
      combo = 1;
      comboEl.textContent = '连击 x1';
    }
  }

  render(now);
  requestAnimationFrame(loop);
}

function getCanvasX(clientX) {
  const rect = canvas.getBoundingClientRect();
  return ((clientX - rect.left) / rect.width) * WIDTH;
}

canvas.addEventListener('pointermove', (e) => {
  aimX = clampAim(getCanvasX(e.clientX), currentTier);
});

canvas.addEventListener('pointerdown', (e) => {
  aimX = clampAim(getCanvasX(e.clientX), currentTier);
  dropOrb();
});

rescueBtn.addEventListener('click', triggerRescue);
document.getElementById('btn-restart').addEventListener('click', () => {
  sound.playClick();
  initGame();
});
document.getElementById('btn-retry').addEventListener('click', () => {
  sound.playClick();
  initGame();
});
document.getElementById('btn-challenge').addEventListener('click', openShareModal);
document.getElementById('btn-end-share').addEventListener('click', openShareModal);
document.getElementById('btn-close-share').addEventListener('click', () => shareModal.classList.add('hidden'));
document.getElementById('btn-copy-share').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareInputEl.value);
  } catch {
    shareInputEl.select();
  }
  sound.playCoin();
  showToast('挑战链接已复制！发给好友即可比拼分数');
});

initGame();
requestAnimationFrame(loop);
