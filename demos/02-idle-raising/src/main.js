import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import { createThreeStudio } from '../../../shared/three-studio.js';
import {
  createMarbleStageTexture,
  createGlowSpriteTexture,
  loadFeatheredPortraitTexture,
} from '../../../shared/textures.js';
import { mountPerfHud } from '../../../shared/perf-hud.js';
import { sound } from '../../../shared/sound.js';
import { h5api } from '../../../shared/platform-sdk.js';
import lunaIdolUrl from '../../../shared/art/luna-idol.webp';

mountPerfHud({ engineLabel: 'Three.js PBR + Bloom' });

const SAVE_KEY = 'gamesDemo_idle_raising_v2';

const STAGE_TIERS = [
  { name: '练习室', threshold: 150, beamHex: 0xa78bfa, auraHex: 0xf472b6, mult: 1 },
  { name: '爵士酒廊', threshold: 700, beamHex: 0xfbbf24, auraHex: 0xfb7185, mult: 1.5 },
  { name: '午夜剧院', threshold: 2600, beamHex: 0x38bdf8, auraHex: 0xc084fc, mult: 2.2 },
  { name: '星穹殿堂', threshold: 999999, beamHex: 0xfde047, auraHex: 0xf472b6, mult: 3.2 },
];

const TRACKS = [
  { id: 'vocal', name: '声乐特训', icon: '🎤', baseCost: 25, growth: 1.48, rate: 2.5, tapBonus: 1 },
  { id: 'poise', name: '舞台仪态', icon: '💡', baseCost: 75, growth: 1.52, rate: 7.0, tapBonus: 2 },
  { id: 'couture', name: '高定造型', icon: '💎', baseCost: 210, growth: 1.56, rate: 19.0, tapBonus: 4 },
  { id: 'gala', name: '商业通告', icon: '🏆', baseCost: 560, growth: 1.62, rate: 52.0, tapBonus: 8 },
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
let lastCloudSyncAt = 0;
let pendingOfflineReward = 0;

function syncCloudProgress(force = false) {
  const now = performance.now();
  if (!force && now - lastCloudSyncAt < 6000) return;
  lastCloudSyncAt = now;
  const charmVal = Math.floor(state.charm);
  const tierName = STAGE_TIERS[state.tier]?.name || `阶段 ${state.tier + 1}`;
  const rateVal = Number(getBaseRate().toFixed(1));
  h5api.saveCloudData({ charm: charmVal, tier: state.tier, rate: rateVal }, { force });
  h5api.submitScore(charmVal, { tier: tierName, rate: rateVal, unit: '魅力' });
}

function saveState(forceCloud = false) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
  syncCloudProgress(forceCloud);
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

// DOM Refs
const container = document.getElementById('scene-container');
const popupsLayer = document.getElementById('popups-layer');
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

// 3D Stage Scene
const studio = createThreeStudio(container, {
  background: 0x090714,
  fogColor: 0x090714,
  fogDensity: 0.025,
  fov: 44,
  cameraPos: [0, 4.1, 12.6],
  bloomStrength: 0.48,
  bloomThreshold: 0.8,
  bloomRadius: 0.35,
});

const { scene, camera } = studio;

const controls = new OrbitControls(camera, studio.renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 1.3, 0);
controls.minDistance = 6.5;
controls.maxDistance = 16;
controls.maxPolarAngle = Math.PI / 2.08;
controls.minPolarAngle = 0.25;

// Stage Lighting
const ambient = new THREE.AmbientLight(0xd8b4fe, 0.7);
scene.add(ambient);

const frontKey = new THREE.DirectionalLight(0xfff1f2, 1.4);
frontKey.position.set(4, 9, 8);
frontKey.castShadow = true;
scene.add(frontKey);

const stageSpotA = new THREE.PointLight(0xf472b6, 3.2, 18);
stageSpotA.position.set(-4.5, 5, 2.5);
const stageSpotB = new THREE.PointLight(0xa78bfa, 3.2, 18);
stageSpotB.position.set(4.5, 5, 2.5);
scene.add(stageSpotA, stageSpotB);

// Circular Marble Concert Deck
const marbleTex = createMarbleStageTexture();
const deckMat = new THREE.MeshStandardMaterial({
  map: marbleTex,
  roughness: 0.2,
  metalness: 0.35,
});
const deck = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.6, 0.5, 48), deckMat);
deck.position.y = -0.25;
deck.receiveShadow = true;
scene.add(deck);

const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.22 });
const deckRim = new THREE.Mesh(new THREE.TorusGeometry(5.22, 0.08, 12, 64), goldTrimMat);
deckRim.rotation.x = Math.PI / 2;
deckRim.position.y = 0.02;
scene.add(deckRim);

// Concentric glowing equalizer rings
const eqRings = [];
for (let i = 0; i < 3; i += 1) {
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.65 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7 + i * 1.1, 0.025, 8, 64), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.03;
  scene.add(ring);
  eqRings.push(ring);
}

// Volumetric Spotlight Cones with soft vertical fade alpha map (no hard bottom edge)
function createBeamAlphaTex() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.55, '#888888');
  g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(c);
}
const beamAlpha = createBeamAlphaTex();
const beamGeo = new THREE.CylinderGeometry(0.14, 2.2, 9.5, 24, 1, true);
beamGeo.translate(0, -4.75, 0);
const beamMatL = new THREE.MeshBasicMaterial({
  color: 0xa78bfa,
  alphaMap: beamAlpha,
  transparent: true,
  opacity: 0.16,
  side: THREE.DoubleSide,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const beamMatR = beamMatL.clone();
const beamL = new THREE.Mesh(beamGeo, beamMatL);
beamL.position.set(-4.2, 7.6, -1.5);
const beamR = new THREE.Mesh(beamGeo, beamMatR);
beamR.position.set(4.2, 7.6, -1.5);
scene.add(beamL, beamR);

// Centerpiece: Feathered 3D Hologram Showcase of Luna
const divaGroup = new THREE.Group();
divaGroup.position.set(0, 2.35, 0);
scene.add(divaGroup);

const lunaTex = loadFeatheredPortraitTexture(lunaIdolUrl, { fadeStart: 0.5, fadeEnd: 0.94, keyDark: true });
const lunaPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(3.4, 4.4),
  new THREE.MeshBasicMaterial({
    map: lunaTex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  }),
);
divaGroup.add(lunaPlane);

const haloMat = new THREE.MeshStandardMaterial({
  color: 0xfde047,
  emissive: 0xf472b6,
  emissiveIntensity: 1.35,
  metalness: 0.85,
  roughness: 0.15,
});
const divaHalo = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.035, 10, 64), haloMat);
divaHalo.position.set(0, 0.1, -0.55);
divaGroup.add(divaHalo);

// Physical 3D Upgrade Props Group (populated by track levels!)
const propsGroup = new THREE.Group();
scene.add(propsGroup);
const diamondSatellites = [];

function rebuildStageProps() {
  while (propsGroup.children.length) propsGroup.remove(propsGroup.children[0]);
  diamondSatellites.length = 0;

  const tierCfg = STAGE_TIERS[state.tier];
  beamMatL.color.setHex(tierCfg.beamHex);
  beamMatR.color.setHex(tierCfg.auraHex);
  stageSpotA.color.setHex(tierCfg.auraHex);
  stageSpotB.color.setHex(tierCfg.beamHex);
  eqRings.forEach((r, i) => r.material.color.setHex(i % 2 === 0 ? tierCfg.auraHex : tierCfg.beamHex));

  // 1. 声乐特训 -> Golden vintage mic stand at front right
  if (state.levels.vocal > 0) {
    const micGroup = new THREE.Group();
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.85, 10), goldTrimMat);
    stand.position.y = 0.92;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 16), goldTrimMat);
    base.position.y = 0.04;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.2 }),
    );
    head.position.y = 1.9;
    micGroup.add(stand, base, head);
    micGroup.position.set(1.35, 0, 1.35);
    propsGroup.add(micGroup);
  }

  // 2. 舞台仪态 -> Perimeter glowing lighting truss towers
  const poiseLv = state.levels.poise || 0;
  if (poiseLv > 0) {
    const towerCount = Math.min(4, 1 + poiseLv);
    for (let i = 0; i < towerCount; i += 1) {
      const a = (Math.PI * 2 * i) / 4 + Math.PI / 4;
      const h = 2.6 + Math.min(2.2, poiseLv * 0.35);
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, h, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 }),
      );
      tower.position.set(Math.cos(a) * 4.2, h / 2, Math.sin(a) * 4.2);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 12),
        new THREE.MeshBasicMaterial({ color: tierCfg.beamHex }),
      );
      bulb.position.set(tower.position.x, h + 0.15, tower.position.z);
      propsGroup.add(tower, bulb);
    }
  }

  // 3. 高定造型 -> Orbiting crystal diamonds around Luna
  const coutureLv = state.levels.couture || 0;
  if (coutureLv > 0) {
    const count = Math.min(8, 2 + coutureLv);
    const crystalGeo = new THREE.OctahedronGeometry(0.2, 0);
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 1.1,
      roughness: 0.1,
      metalness: 0.2,
    });
    for (let i = 0; i < count; i += 1) {
      const mesh = new THREE.Mesh(crystalGeo, crystalMat);
      propsGroup.add(mesh);
      diamondSatellites.push({
        mesh,
        angle: (Math.PI * 2 * i) / count,
        radius: 2.35,
        yBase: 2.1 + (i % 2) * 0.7,
      });
    }
  }

  // 4. 商业通告 -> Golden VIP marquee obelisks in back arc
  const galaLv = state.levels.gala || 0;
  if (galaLv > 0) {
    [-2.8, 2.8].forEach((px) => {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.26, 3.2, 8),
        goldTrimMat,
      );
      pillar.position.set(px, 1.6, -2.9);
      const neonRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.04, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      );
      neonRing.position.set(px, 3.55, -2.9);
      propsGroup.add(pillar, neonRing);
    });
  }
}

// 3D Sparkle Particles for Taps
const glowTex = createGlowSpriteTexture('#fbcfe8');
const tapParticles = [];
function spawn3DCheerBurst(worldPoint) {
  for (let i = 0; i < 14; i += 1) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: i % 2 === 0 ? 0xf472b6 : 0xfde047,
        blending: THREE.AdditiveBlending,
        transparent: true,
      }),
    );
    sp.position.copy(worldPoint);
    sp.scale.setScalar(0.32 + Math.random() * 0.25);
    scene.add(sp);
    tapParticles.push({
      mesh: sp,
      vx: (Math.random() - 0.5) * 3.2,
      vy: 1.8 + Math.random() * 2.8,
      vz: (Math.random() - 0.5) * 3.2,
      life: 1,
    });
  }
}

function spawnScreenPopup(worldPoint, label) {
  const proj = studio.projectToScreen(worldPoint);
  const el = document.createElement('div');
  el.className = 'float-popup';
  el.textContent = label;
  el.style.left = `${proj.x}px`;
  el.style.top = `${proj.y}px`;
  popupsLayer.appendChild(el);
  gsap.to(el, {
    y: -52,
    opacity: 0,
    scale: 1.2,
    duration: 0.85,
    ease: 'power2.out',
    onComplete: () => el.remove(),
  });
}

// Click vs Drag distinction on OrbitControls canvas
let pointerDownPos = null;
studio.renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

studio.renderer.domElement.addEventListener('pointerup', (e) => {
  if (!pointerDownPos) return;
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  pointerDownPos = null;
  if (dist >= 6) return;

  const gain = getTapPower();
  state.charm += gain;
  sound.playPop();

  const hitWorld = new THREE.Vector3((Math.random() - 0.5) * 1.4, 2.4 + Math.random() * 0.8, 0.8);
  spawn3DCheerBurst(hitWorld);
  spawnScreenPopup(hitWorld, `💖 +${gain}`);

  gsap.fromTo(
    divaGroup.scale,
    { x: 1.09, y: 0.94, z: 1.09 },
    { x: 1, y: 1, z: 1, duration: 0.34, ease: 'elastic.out(1, 0.45)', overwrite: true },
  );
  updateUI();
});

// UI Rendering
function renderUpgrades() {
  upgradeListEl.innerHTML = TRACKS.map((t) => {
    const lv = state.levels[t.id] || 0;
    const cost = getTrackCost(t);
    const canBuy = state.charm >= cost;
    return `
      <div class="upg-card">
        <div>
          <div class="upg-top">
            <span>${t.icon} ${t.name}</span>
            <small>Lv.${lv}</small>
          </div>
          <div class="upg-sub">+${(t.rate * STAGE_TIERS[state.tier].mult).toFixed(1)}/s · 点击 +${t.tapBonus}</div>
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
  rateEl.textContent = `+${rate.toFixed(1)}/s (×${tierCfg.mult})`;
  staminaEl.textContent = `${state.stamina}/${state.maxStamina}`;

  if (state.tier >= STAGE_TIERS.length - 1) {
    affinityTextEl.textContent = '已达最高星穹境界 ✨';
    affinityFillEl.style.width = '100%';
    breakthroughBtn.disabled = true;
    breakthroughBtn.textContent = '已解锁全部 3D 舞台殿堂';
  } else {
    const target = tierCfg.threshold;
    affinityTextEl.textContent = `${formatNum(state.charm)} / ${formatNum(target)}`;
    affinityFillEl.style.width = `${Math.min(100, (state.charm / target) * 100)}%`;
    breakthroughBtn.disabled = state.charm < target;
    breakthroughBtn.textContent = `突破境界 · 晋升「${STAGE_TIERS[state.tier + 1].name}」`;
  }

  const btns = upgradeListEl.querySelectorAll('.buy-btn');
  if (btns.length !== TRACKS.length) {
    renderUpgrades();
  } else {
    TRACKS.forEach((t, idx) => {
      const cost = getTrackCost(t);
      const btn = btns[idx];
      btn.disabled = state.charm < cost;
      btn.textContent = `升级 (${formatNum(cost)})`;
      const card = btn.closest('.upg-card');
      card.querySelector('small').textContent = `Lv.${state.levels[t.id] || 0}`;
    });
  }
}

upgradeListEl.addEventListener('click', (e) => {
  const btn = e.target.closest('.buy-btn');
  if (!btn) return;
  const track = TRACKS.find((t) => t.id === btn.dataset.track);
  if (!track) return;
  const cost = getTrackCost(track);
  if (state.charm < cost) return;
  state.charm -= cost;
  state.levels[track.id] = (state.levels[track.id] || 0) + 1;
  sound.playCoin();
  rebuildStageProps();
  gsap.from(propsGroup.scale, { y: 0.7, duration: 0.45, ease: 'elastic.out(1, 0.5)' });
  saveState();
  updateUI();
});

breakthroughBtn.addEventListener('click', () => {
  if (state.tier >= STAGE_TIERS.length - 1) return;
  const target = STAGE_TIERS[state.tier].threshold;
  if (state.charm < target) return;
  state.charm -= target;
  state.tier += 1;
  rebuildStageProps();
  sound.playWin();
  saveState(true);
  h5api.reportEvent('tier_up', { tier: STAGE_TIERS[state.tier].name });
  updateUI();
  showToast(`突破成功！露娜已登台「${STAGE_TIERS[state.tier].name}」`);
});

document.getElementById('btn-offline').addEventListener('click', () => {
  pendingOfflineReward = Math.round(getBaseRate() * 8 * 3600 * 0.15);
  offlineAmountEl.textContent = `+${formatNum(pendingOfflineReward)} 魅力`;
  offlineModal.classList.remove('hidden');
  sound.playClick();
});

document.getElementById('btn-claim-offline').addEventListener('click', async () => {
  const boostRes = await h5api.showRewardedBoost({
    reason: '双倍领取 8 小时离线魅力收益',
    rewardLabel: '2× 离线收益',
  });
  if (!boostRes?.granted) {
    showToast('已取消双倍助力');
    return;
  }
  state.charm += pendingOfflineReward * 2;
  offlineModal.classList.add('hidden');
  sound.playWin();
  saveState(true);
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

document.getElementById('btn-close-share').addEventListener('click', () => shareModal.classList.add('hidden'));
document.getElementById('btn-copy-invite').addEventListener('click', async () => {
  const url = `${window.location.origin}${window.location.pathname}?gift=luna`;
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    // ignore
  }
  shareModal.classList.add('hidden');
  sound.playCoin();
  h5api.share({ title: '星穹艺廊 3D · 歌姬舞台', desc: posterTierEl.textContent, url });
  showToast('养成进度与互赠链接已复制！');
});

document.getElementById('btn-reset').addEventListener('click', () => {
  state = defaultState();
  saveState();
  rebuildStageProps();
  renderUpgrades();
  updateUI();
  sound.playClick();
  showToast('存档已重置为初始状态');
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    offlineModal.classList.add('hidden');
    shareModal.classList.add('hidden');
  }
});

// Animation Loop
rebuildStageProps();
renderUpgrades();
updateUI();

let lastFrame = performance.now();
function animate(now) {
  const dtSec = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  const t = now * 0.001;

  state.charm += getBaseRate() * dtSec;
  if (now - lastSaveAt > 2000) {
    saveState();
    lastSaveAt = now;
  }

  // Keep Luna facing camera gently + breathing bob
  divaGroup.position.y = 2.3 + Math.sin(t * 1.8) * 0.08;
  lunaPlane.lookAt(camera.position.x, divaGroup.position.y, camera.position.z);
  divaHalo.rotation.z = t * 0.6;

  // Sweeping spotlights & pulsing equalizer rings
  beamL.rotation.z = -0.32 + Math.sin(t * 0.9) * 0.14;
  beamL.rotation.x = 0.25 + Math.cos(t * 0.7) * 0.06;
  beamR.rotation.z = 0.32 - Math.sin(t * 0.9 + 1) * 0.14;
  beamR.rotation.x = 0.25 + Math.sin(t * 0.7) * 0.06;

  eqRings.forEach((r, idx) => {
    const pulse = 1 + Math.sin(t * 3 - idx * 0.9) * 0.035;
    r.scale.set(pulse, pulse, 1);
  });

  // Orbit crystal diamonds
  for (const d of diamondSatellites) {
    d.angle += dtSec * 0.75;
    d.mesh.position.set(
      Math.cos(d.angle) * d.radius,
      d.yBase + Math.sin(t * 2 + d.angle) * 0.15,
      Math.sin(d.angle) * d.radius,
    );
    d.mesh.rotation.y = t * 1.6;
  }

  // Cheer particles
  for (let i = tapParticles.length - 1; i >= 0; i -= 1) {
    const p = tapParticles[i];
    p.mesh.position.x += p.vx * dtSec;
    p.mesh.position.y += p.vy * dtSec;
    p.mesh.position.z += p.vz * dtSec;
    p.life -= dtSec * 1.3;
    p.mesh.material.opacity = Math.max(0, p.life);
    if (p.life <= 0) {
      scene.remove(p.mesh);
      tapParticles.splice(i, 1);
    }
  }

  updateUI();
  controls.update();
  studio.render();
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
