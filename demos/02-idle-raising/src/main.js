import { Application, Container, Graphics, Text } from 'pixi.js';
import { mountPerfHud } from '../../../shared/perf-hud.js';
import { sound } from '../../../shared/sound.js';

mountPerfHud({ engineLabel: 'WebGL2 · PixiJS v8' });

const SAVE_KEY = 'gamesDemo_idle_raising_v1';

const STAGE_TIERS = [
  { name: '练习室', threshold: 150, beamColor: 0xa78bfa, auraColor: 0xf472b6, mult: 1 },
  { name: '爵士酒廊', threshold: 700, beamColor: 0xfbbf24, auraColor: 0xfb7185, mult: 1.5 },
  { name: '午夜剧院', threshold: 2600, beamColor: 0x38bdf8, auraColor: 0xc084fc, mult: 2.2 },
  { name: '星穹殿堂', threshold: 999999, beamColor: 0xfde047, auraColor: 0xf472b6, mult: 3.2 },
];

const TRACKS = [
  { id: 'vocal', name: '声乐特训', baseCost: 25, growth: 1.48, rate: 2.5, tapBonus: 1 },
  { id: 'poise', name: '舞台仪态', baseCost: 75, growth: 1.52, rate: 7.0, tapBonus: 2 },
  { id: 'couture', name: '高定造型', baseCost: 210, growth: 1.56, rate: 19.0, tapBonus: 4 },
  { id: 'gala', name: '商业通告', baseCost: 560, growth: 1.62, rate: 52.0, tapBonus: 8 },
];

function defaultState() {
  return {
    charm: 30,
    stamina: 30,
    maxStamina: 50,
    tier: 0,
    levels: { vocal: 1, poise: 0, couture: 0, gala: 0 },
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return { ...defaultState(), ...parsed, levels: { ...defaultState().levels, ...(parsed.levels || {}) } };
  } catch {
    return defaultState();
  }
}

let state = loadState();
let lastSaveAt = performance.now();
let pendingOfflineReward = 0;

function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

function getBaseRate() {
  let sum = 2;
  for (const t of TRACKS) {
    sum += (state.levels[t.id] || 0) * t.rate;
  }
  return sum * STAGE_TIERS[state.tier].mult;
}

function getTapPower() {
  let tap = 5;
  for (const t of TRACKS) {
    tap += (state.levels[t.id] || 0) * t.tapBonus;
  }
  return Math.round(tap * STAGE_TIERS[state.tier].mult);
}

function getTrackCost(track) {
  const lv = state.levels[track.id] || 0;
  return Math.floor(track.baseCost * Math.pow(track.growth, lv));
}

// DOM refs
const stageEl = document.getElementById('pixi-stage');
const tierPillEl = document.getElementById('stage-tier-pill');
const tapPowerEl = document.getElementById('tap-power-val');
const affinityTextEl = document.getElementById('affinity-text');
const affinityFillEl = document.getElementById('affinity-fill');
const breakthroughBtn = document.getElementById('btn-breakthrough');
const currencyEl = document.getElementById('currency-val');
const rateEl = document.getElementById('income-rate');
const staminaEl = document.getElementById('stamina-val');
const upgradeListEl = document.getElementById('upgrade-list');
const offlineModal = document.getElementById('offline-modal');
const offlineAmountEl = document.getElementById('offline-amount');
const shareModal = document.getElementById('share-modal');
const posterTierEl = document.getElementById('poster-tier');
const posterRateEl = document.getElementById('poster-rate');
const toastEl = document.getElementById('toast');

let toastTimer = 0;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
}

function formatNum(n) {
  if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M`;
  if (n >= 10000) return `${(n / 1000).toFixed(1)}K`;
  return String(Math.floor(n));
}

function renderUpgrades() {
  upgradeListEl.innerHTML = TRACKS.map((t) => {
    const lv = state.levels[t.id] || 0;
    const cost = getTrackCost(t);
    const canBuy = state.charm >= cost;
    return `
      <div class="upgrade-item">
        <div class="upgrade-info">
          <strong>${t.name} <small>Lv.${lv}</small></strong>
          <span>+${(t.rate * STAGE_TIERS[state.tier].mult).toFixed(1)} 魅力/秒 · 点击 +${t.tapBonus}</span>
        </div>
        <button class="buy-btn" data-track="${t.id}" ${canBuy ? '' : 'disabled'}>
          升级 (${formatNum(cost)})
        </button>
      </div>
    `;
  }).join('');
}

function updateUI() {
  const tierCfg = STAGE_TIERS[state.tier];
  const rate = getBaseRate();
  const tap = getTapPower();

  tierPillEl.textContent = `阶段 ${state.tier + 1} · ${tierCfg.name}`;
  tapPowerEl.textContent = String(tap);
  currencyEl.textContent = formatNum(state.charm);
  rateEl.textContent = `+${rate.toFixed(1)} / 秒 (×${tierCfg.mult})`;
  staminaEl.textContent = `${state.stamina} / ${state.maxStamina}`;

  if (state.tier >= STAGE_TIERS.length - 1) {
    affinityTextEl.textContent = '已达最高星穹境界 ✨';
    affinityFillEl.style.width = '100%';
    breakthroughBtn.disabled = true;
    breakthroughBtn.textContent = '已解锁全部舞台殿堂';
  } else {
    const target = tierCfg.threshold;
    const pct = Math.min(100, (state.charm / target) * 100);
    affinityTextEl.textContent = `${formatNum(state.charm)} / ${formatNum(target)} 魅力`;
    affinityFillEl.style.width = `${pct}%`;
    breakthroughBtn.disabled = state.charm < target;
    breakthroughBtn.textContent = `突破境界 · 晋升「${STAGE_TIERS[state.tier + 1].name}」`;
  }

  // Update button disabled states without rebuilding DOM unnecessarily
  const btns = upgradeListEl.querySelectorAll('.buy-btn');
  if (btns.length !== TRACKS.length) {
    renderUpgrades();
  } else {
    TRACKS.forEach((t, idx) => {
      const cost = getTrackCost(t);
      const btn = btns[idx];
      btn.disabled = state.charm < cost;
      btn.textContent = `升级 (${formatNum(cost)})`;
      const item = btn.closest('.upgrade-item');
      item.querySelector('strong').innerHTML = `${t.name} <small>Lv.${state.levels[t.id] || 0}</small>`;
    });
  }
}

// PixiJS v8 Stage Setup
const app = new Application();
let characterGroup = null;
let leftEye = null;
let rightEye = null;
let crownGfx = null;
let auraRing = null;
let beamLeft = null;
let beamRight = null;
let stageFloor = null;
const floatingTexts = [];
const orbitStars = [];
let bounceAmount = 0;

function rebuildTierVisuals() {
  if (!app.stage) return;
  const tierCfg = STAGE_TIERS[state.tier];
  if (auraRing) {
    auraRing.clear();
    auraRing.circle(0, -10, 96 + state.tier * 12).fill({ color: tierCfg.auraColor, alpha: 0.14 });
    auraRing.circle(0, -10, 72 + state.tier * 8).stroke({ width: 2, color: tierCfg.beamColor, alpha: 0.55 });
  }
  if (crownGfx) {
    crownGfx.visible = state.tier >= 1;
    crownGfx.clear();
    crownGfx
      .poly([-24, 0, -16, -20, 0, -8, 16, -20, 24, 0])
      .fill({ color: tierCfg.beamColor })
      .stroke({ width: 2, color: 0xffffff, alpha: 0.7 });
  }
  if (beamLeft && beamRight) {
    beamLeft.clear();
    beamLeft.poly([0, 0, -110, 440, 40, 440]).fill({ color: tierCfg.beamColor, alpha: 0.12 });
    beamRight.clear();
    beamRight.poly([0, 0, -40, 440, 110, 440]).fill({ color: tierCfg.auraColor, alpha: 0.12 });
  }
  if (stageFloor) {
    stageFloor.clear();
    stageFloor
      .ellipse(0, 0, 155 + state.tier * 14, 34)
      .fill({ color: tierCfg.beamColor, alpha: 0.16 })
      .stroke({ width: 2, color: tierCfg.beamColor, alpha: 0.45 });
  }
}

function spawnFloatingHeart(x, y, label) {
  const txt = new Text({
    text: label,
    style: {
      fontFamily: 'sans-serif',
      fontSize: 18,
      fontWeight: 'bold',
      fill: 0xfde047,
      stroke: { color: 0x131020, width: 3 },
    },
  });
  txt.anchor.set(0.5);
  txt.x = x;
  txt.y = y;
  app.stage.addChild(txt);
  floatingTexts.push({ node: txt, vy: -1.6, life: 1 });
}

async function initPixi() {
  try {
    await app.init({
      background: '#100C1D',
      resizeTo: stageEl,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });
  } catch {
    await app.init({
      background: '#100C1D',
      resizeTo: stageEl,
      preference: 'canvas',
      antialias: true,
    });
  }

  stageEl.prepend(app.canvas);

  const root = new Container();
  app.stage.addChild(root);

  beamLeft = new Graphics();
  beamRight = new Graphics();
  root.addChild(beamLeft, beamRight);

  stageFloor = new Graphics();
  root.addChild(stageFloor);

  // Orbiting starlight particles
  for (let i = 0; i < 16; i += 1) {
    const star = new Graphics().circle(0, 0, 2.5 + (i % 3)).fill({ color: i % 2 === 0 ? 0xfbbf24 : 0xf472b6, alpha: 0.8 });
    root.addChild(star);
    orbitStars.push({
      node: star,
      angle: (Math.PI * 2 * i) / 16,
      radiusX: 110 + (i % 4) * 24,
      radiusY: 42 + (i % 3) * 18,
      speed: 0.4 + (i % 5) * 0.12,
    });
  }

  characterGroup = new Container();
  root.addChild(characterGroup);

  auraRing = new Graphics();
  characterGroup.addChild(auraRing);

  // Stylized vector character: 星夜歌姬 · 露娜
  const backHair = new Graphics()
    .roundRect(-42, -92, 84, 128, 38)
    .fill({ color: 0x3b1d6a })
    .stroke({ width: 2, color: 0xa78bfa, alpha: 0.4 });

  const dress = new Graphics()
    .poly([-24, -18, 24, -18, 56, 98, -56, 98])
    .fill({ color: 0xdb2777 })
    .stroke({ width: 2, color: 0xfbcfe8, alpha: 0.65 });

  const dressTrim = new Graphics()
    .poly([-42, 68, 42, 68, 54, 98, -54, 98])
    .fill({ color: 0xf472b6, alpha: 0.7 });

  const head = new Graphics()
    .circle(0, -54, 34)
    .fill({ color: 0xffe4d6 })
    .stroke({ width: 2, color: 0xfecdd3 });

  const bangs = new Graphics()
    .poly([-34, -56, -20, -88, 0, -90, 20, -88, 34, -56, 18, -68, 0, -60, -18, -68])
    .fill({ color: 0x4c1d95 });

  leftEye = new Graphics().circle(-12, -52, 4).fill({ color: 0x1e1b4b });
  rightEye = new Graphics().circle(12, -52, 4).fill({ color: 0x1e1b4b });

  const blushLeft = new Graphics().ellipse(-19, -43, 6, 3).fill({ color: 0xfb7185, alpha: 0.45 });
  const blushRight = new Graphics().ellipse(19, -43, 6, 3).fill({ color: 0xfb7185, alpha: 0.45 });
  const smile = new Graphics().arc(0, -42, 6, 0.2, Math.PI - 0.2).stroke({ width: 2, color: 0xbe123c });

  const micStand = new Graphics()
    .moveTo(42, 10)
    .lineTo(42, 98)
    .stroke({ width: 3, color: 0xe2e8f0 })
    .circle(42, 6, 7)
    .fill({ color: 0xfbbf24 });

  crownGfx = new Graphics();
  crownGfx.y = -92;

  characterGroup.addChild(
    backHair,
    dress,
    dressTrim,
    head,
    bangs,
    leftEye,
    rightEye,
    blushLeft,
    blushRight,
    smile,
    micStand,
    crownGfx,
  );

  rebuildTierVisuals();

  // Interactive tap on canvas
  stageEl.addEventListener('pointerdown', (e) => {
    const rect = stageEl.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    const gain = getTapPower();
    state.charm += gain;
    bounceAmount = 1;
    spawnFloatingHeart(lx, ly - 10, `💖 +${gain}`);
    sound.playPop();
    updateUI();
  });

  let elapsed = 0;
  app.ticker.add((ticker) => {
    const dtSec = Math.min(ticker.deltaMS, 50) / 1000;
    elapsed += dtSec;

    // Idle income
    state.charm += getBaseRate() * dtSec;
    if (performance.now() - lastSaveAt > 2000) {
      saveState();
      lastSaveAt = performance.now();
    }

    const w = app.screen.width;
    const h = app.screen.height;

    beamLeft.x = w * 0.28;
    beamLeft.y = -20;
    beamLeft.rotation = Math.sin(elapsed * 0.9) * 0.16;

    beamRight.x = w * 0.72;
    beamRight.y = -20;
    beamRight.rotation = -Math.sin(elapsed * 0.9 + 0.8) * 0.16;

    stageFloor.x = w * 0.5;
    stageFloor.y = h * 0.78;

    characterGroup.x = w * 0.5;
    characterGroup.y = h * 0.52 + Math.sin(elapsed * 2.2) * 5 - bounceAmount * 14;
    const scaleBoost = 1 + bounceAmount * 0.08;
    characterGroup.scale.set(scaleBoost, 1 - bounceAmount * 0.05);
    bounceAmount *= 0.84;

    // Blink every 3.4s
    const blinkCycle = elapsed % 3.4;
    const eyeScaleY = blinkCycle > 3.24 ? 0.15 : 1;
    leftEye.scale.y = eyeScaleY;
    rightEye.scale.y = eyeScaleY;

    // Orbit stars
    for (const s of orbitStars) {
      s.angle += s.speed * dtSec;
      s.node.x = w * 0.5 + Math.cos(s.angle) * s.radiusX;
      s.node.y = h * 0.5 + Math.sin(s.angle) * s.radiusY;
    }

    // Floating tap text
    for (let i = floatingTexts.length - 1; i >= 0; i -= 1) {
      const f = floatingTexts[i];
      f.node.y += f.vy;
      f.life -= dtSec * 1.4;
      f.node.alpha = Math.max(0, f.life);
      if (f.life <= 0) {
        app.stage.removeChild(f.node);
        f.node.destroy();
        floatingTexts.splice(i, 1);
      }
    }

    updateUI();
  });
}

// Upgrade click delegation
upgradeListEl.addEventListener('click', (e) => {
  const btn = e.target.closest('.buy-btn');
  if (!btn) return;
  const trackId = btn.dataset.track;
  const track = TRACKS.find((t) => t.id === trackId);
  if (!track) return;
  const cost = getTrackCost(track);
  if (state.charm < cost) return;
  state.charm -= cost;
  state.levels[track.id] = (state.levels[track.id] || 0) + 1;
  bounceAmount = 0.8;
  sound.playCoin();
  saveState();
  updateUI();
});

breakthroughBtn.addEventListener('click', () => {
  if (state.tier >= STAGE_TIERS.length - 1) return;
  const target = STAGE_TIERS[state.tier].threshold;
  if (state.charm < target) return;
  state.charm -= target;
  state.tier += 1;
  rebuildTierVisuals();
  sound.playWin();
  saveState();
  updateUI();
  showToast(`突破成功！露娜已登台「${STAGE_TIERS[state.tier].name}」`);
});

document.getElementById('btn-offline').addEventListener('click', () => {
  pendingOfflineReward = Math.round(getBaseRate() * 8 * 3600 * 0.15);
  offlineAmountEl.textContent = `+${formatNum(pendingOfflineReward)} 魅力`;
  offlineModal.classList.remove('hidden');
  sound.playClick();
});

document.getElementById('btn-claim-offline').addEventListener('click', () => {
  state.charm += pendingOfflineReward * 2;
  offlineModal.classList.add('hidden');
  sound.playWin();
  saveState();
  updateUI();
  showToast(`已双倍领取离线收益 +${formatNum(pendingOfflineReward * 2)} 魅力！`);
});

document.getElementById('btn-claim-normal').addEventListener('click', () => {
  state.charm += pendingOfflineReward;
  offlineModal.classList.add('hidden');
  sound.playCoin();
  saveState();
  updateUI();
  showToast(`已领取离线收益 +${formatNum(pendingOfflineReward)} 魅力`);
});

document.getElementById('btn-gift').addEventListener('click', () => {
  state.stamina += 10;
  state.charm += Math.round(getTapPower() * 3);
  sound.playCoin();
  saveState();
  updateUI();
  showToast('好友互赠体力成功：+10 体力 & 额外魅力打赏！');
});

document.getElementById('btn-share-card').addEventListener('click', () => {
  posterTierEl.textContent = `舞台境界：${STAGE_TIERS[state.tier].name} (阶段 ${state.tier + 1})`;
  posterRateEl.textContent = `实时人气产出：+${getBaseRate().toFixed(1)} 魅力/秒`;
  shareModal.classList.remove('hidden');
  sound.playClick();
});

document.getElementById('btn-close-share').addEventListener('click', () => {
  shareModal.classList.add('hidden');
});

document.getElementById('btn-copy-invite').addEventListener('click', async () => {
  const url = `${window.location.origin}${window.location.pathname}?gift=luna`;
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    // ignore
  }
  shareModal.classList.add('hidden');
  sound.playCoin();
  showToast('养成进度与互赠链接已复制！');
});

document.getElementById('btn-reset').addEventListener('click', () => {
  state = defaultState();
  saveState();
  rebuildTierVisuals();
  renderUpgrades();
  updateUI();
  sound.playClick();
  showToast('存档已重置为初始状态');
});

renderUpgrades();
updateUI();
initPixi();
