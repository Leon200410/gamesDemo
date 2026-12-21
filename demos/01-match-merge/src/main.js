import * as THREE from 'three';
import Matter from 'matter-js';
import gsap from 'gsap';
import { createThreeStudio } from '../../../shared/three-studio.js';
import { createWoodPlankTexture, createOrbSurfaceTexture } from '../../../shared/textures.js';
import { mountPerfHud } from '../../../shared/perf-hud.js';
import { sound } from '../../../shared/sound.js';
import { h5api } from '../../../shared/platform-sdk.js';

mountPerfHud({ engineLabel: 'Three.js PBR + Matter.js' });

const { Engine, World, Bodies, Body, Events } = Matter;

// Physics coordinate space (pixels) mapped into 3D crystal tank units
const PHYS_W = 440;
const PHYS_H = 620;
const SCALE = 1 / 48; // 440px -> 9.17 units wide, 620px -> 12.92 units tall
const TANK_W = PHYS_W * SCALE;
const TANK_H = PHYS_H * SCALE;
const WALL_THICK = 40;
const DANGER_Y = 112;
const DROP_Y = 56;
const BEST_KEY = 'gamesDemo_match_merge_best';

function physToWorld(px, py) {
  return {
    x: (px - PHYS_W / 2) * SCALE,
    y: (PHYS_H / 2 - py) * SCALE,
  };
}

function worldToPhysX(wx) {
  return wx / SCALE + PHYS_W / 2;
}

const TIERS = [
  { name: '冰晶', r: 18, color: '#7DD3FC', accent: '#E0F2FE', hex: 0x38bdf8, icon: '❄', score: 2 },
  { name: '青柠', r: 23, color: '#4ADE80', accent: '#DCFCE7', hex: 0x22c55e, icon: '✦', score: 4 },
  { name: '绯樱', r: 29, color: '#FB7185', accent: '#FFE4E6', hex: 0xf43f5e, icon: '♥', score: 8 },
  { name: '蓝柑', r: 35, color: '#38BDF8', accent: '#BAE6FD', hex: 0x0284c7, icon: '◈', score: 16 },
  { name: '琥珀', r: 42, color: '#F59E0B', accent: '#FEF3C7', hex: 0xd97706, icon: '❖', score: 32 },
  { name: '玫瑰', r: 50, color: '#F472B6', accent: '#FCE7F3', hex: 0xdb2777, icon: '✿', score: 64 },
  { name: '陈酿', r: 58, color: '#EA580C', accent: '#FFEDD5', hex: 0xc2410c, icon: '★', score: 128 },
  { name: '香槟', r: 67, color: '#FDE047', accent: '#FEF9C3', hex: 0xeab308, icon: '♛', score: 256 },
  { name: '黄金王冠', r: 76, color: '#FBBF24', accent: '#FFFBEB', hex: 0xf59e0b, icon: '♔', score: 512 },
];

const REWARDS = [
  { score: 60, title: '微醺入场券', desc: '60 分解锁' },
  { score: 220, title: '霓虹吧台徽章', desc: '220 分解锁' },
  { score: 600, title: '首席调酒师卡', desc: '600 分解锁' },
  { score: 1400, title: '黄金王冠典藏', desc: '1400 分解锁' },
];

const container = document.getElementById('scene-container');
const popupsLayer = document.getElementById('popups-layer');
const scoreEl = document.getElementById('score-val');
const bestEl = document.getElementById('best-val');
const comboEl = document.getElementById('combo-pill');
const nextSwatchEl = document.getElementById('next-swatch');
const nextNameEl = document.getElementById('next-name');
const rescueBtn = document.getElementById('btn-rescue');
const rescueCountEl = document.getElementById('rescue-count');
const galleryCountEl = document.getElementById('gallery-count');
const rewardListEl = document.getElementById('reward-list');
const gameoverOverlay = document.getElementById('gameover-overlay');
const finalScoreEl = document.getElementById('final-score-val');
const finalBestEl = document.getElementById('final-best-val');
const galleryModal = document.getElementById('gallery-modal');
const shareModal = document.getElementById('share-modal');
const posterScoreEl = document.getElementById('poster-score');
const posterRankEl = document.getElementById('poster-rank');
const shareInputEl = document.getElementById('share-url-input');
const toastEl = document.getElementById('toast');

// 3D Studio Setup (framed high enough so bottom bar never overlaps the brass tank base)
const studio = createThreeStudio(container, {
  background: 0x0c080d,
  fogColor: 0x0c080d,
  fogDensity: 0.02,
  fov: 44,
  cameraPos: [0, -0.35, 19.8],
  bloomStrength: 0.45,
  bloomThreshold: 0.82,
  bloomRadius: 0.35,
});

const { scene, camera } = studio;
camera.lookAt(0, -0.55, 0);

// Studio Lighting
const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.5);
keyLight.position.set(6, 10, 11);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
scene.add(keyLight);

const rimLeft = new THREE.PointLight(0xfb7185, 2.2, 22);
rimLeft.position.set(-7, 2, 4);
scene.add(rimLeft);

const rimRight = new THREE.PointLight(0xf59e0b, 2.4, 22);
rimRight.position.set(7, -1, 5);
scene.add(rimRight);

const mergeFlashLight = new THREE.PointLight(0xfde047, 0, 14);
mergeFlashLight.position.set(0, 0, 2);
scene.add(mergeFlashLight);

// Speakeasy Walnut Bar Counter & Backlit Bottles
const woodTex = createWoodPlankTexture();
woodTex.repeat.set(3, 1);
const barCounter = new THREE.Mesh(
  new THREE.BoxGeometry(28, 1.6, 10),
  new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.42, metalness: 0.1 }),
);
barCounter.position.set(0, -TANK_H / 2 - 0.3, 0);
barCounter.receiveShadow = true;
scene.add(barCounter);

const backWall = new THREE.Mesh(
  new THREE.PlaneGeometry(36, 24),
  new THREE.MeshStandardMaterial({ color: 0x160d14, roughness: 0.88 }),
);
backWall.position.set(0, 1, -7);
scene.add(backWall);

// Decorative backlit speakeasy bokeh & bottles behind the tank
const bgBokeh = [];
for (let i = 0; i < 16; i += 1) {
  const x = (i - 7.5) * 1.9;
  const y = Math.sin(i * 1.4) * 3.8 + 0.5;
  const color = i % 3 === 0 ? 0xf59e0b : i % 3 === 1 ? 0xfb7185 : 0x38bdf8;
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.16 + (i % 3) * 0.08, 12, 12),
    new THREE.MeshBasicMaterial({ color }),
  );
  orb.position.set(x, y, -4.5 - (i % 3));
  scene.add(orb);
  bgBokeh.push({ mesh: orb, baseY: y, phase: i * 0.7 });
}

// 3D Crystal & Brushed-Brass Showcase Tank (lifted slightly above bottom HUD)
const tankGroup = new THREE.Group();
tankGroup.position.y = 0.55;
scene.add(tankGroup);

const brassMat = new THREE.MeshStandardMaterial({
  color: 0xd9a441,
  metalness: 0.88,
  roughness: 0.24,
});

const glassBack = new THREE.Mesh(
  new THREE.BoxGeometry(TANK_W, TANK_H, 0.14),
  new THREE.MeshPhysicalMaterial({
    color: 0x16121f,
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.72,
  }),
);
glassBack.position.set(0, 0, -1.2);
glassBack.receiveShadow = true;
tankGroup.add(glassBack);

// Brass rails & base plinth
const railGeoV = new THREE.CylinderGeometry(0.11, 0.11, TANK_H + 0.3, 12);
const leftRail = new THREE.Mesh(railGeoV, brassMat);
leftRail.position.set(-TANK_W / 2 - 0.1, 0, 0);
const rightRail = new THREE.Mesh(railGeoV, brassMat);
rightRail.position.set(TANK_W / 2 + 0.1, 0, 0);
const bottomPlinth = new THREE.Mesh(new THREE.BoxGeometry(TANK_W + 0.6, 0.35, 2.8), brassMat);
bottomPlinth.position.set(0, -TANK_H / 2 - 0.06, 0);
tankGroup.add(leftRail, rightRail, bottomPlinth);

// Subtle front crystal side bevels
const sideGlassMat = new THREE.MeshPhysicalMaterial({
  color: 0x93c5fd,
  roughness: 0.08,
  transparent: true,
  opacity: 0.14,
});
const leftGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, TANK_H, 2.2), sideGlassMat);
leftGlass.position.set(-TANK_W / 2, 0, 0);
const rightGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, TANK_H, 2.2), sideGlassMat);
rightGlass.position.set(TANK_W / 2, 0, 0);
tankGroup.add(leftGlass, rightGlass);

// Glowing Danger Laser Line
const dangerY3D = physToWorld(PHYS_W / 2, DANGER_Y).y;
const dangerBeamMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.5 });
const dangerBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, TANK_W, 8), dangerBeamMat);
dangerBeam.rotation.z = Math.PI / 2;
dangerBeam.position.set(0, dangerY3D, 0.8);
tankGroup.add(dangerBeam);

// Aiming Drop Guide Beam
const aimBeam = new THREE.Mesh(
  new THREE.CylinderGeometry(0.02, 0.02, TANK_H - 1.2, 8),
  new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.35 }),
);
aimBeam.position.set(0, -0.4, 0);
tankGroup.add(aimBeam);

// Shared Orb Geometry & Materials cache per tier
const orbGeo = new THREE.SphereGeometry(1, 32, 24);
const coreGeo = new THREE.SphereGeometry(0.42, 16, 12);
const tierMaterials = TIERS.map((t, idx) => {
  const tex = createOrbSurfaceTexture({
    name: t.name,
    color: t.color,
    accent: t.accent,
    tierNum: idx + 1,
    icon: t.icon,
  });
  return {
    outer: new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
    core: new THREE.MeshStandardMaterial({
      color: t.hex,
      emissive: t.hex,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.7,
    }),
  };
});

function createOrbMesh(tier) {
  const grp = new THREE.Group();
  const r3D = TIERS[tier].r * SCALE;
  const mats = tierMaterials[tier];
  const outer = new THREE.Mesh(orbGeo, mats.outer);
  outer.scale.setScalar(r3D);
  outer.castShadow = true;
  outer.receiveShadow = true;
  const core = new THREE.Mesh(coreGeo, mats.core);
  core.scale.setScalar(r3D);
  grp.add(outer, core);
  return grp;
}

// Preview Orb hovering at drop height
let previewOrbMesh = null;
function rebuildPreviewMesh(tier) {
  if (previewOrbMesh) tankGroup.remove(previewOrbMesh);
  previewOrbMesh = createOrbMesh(tier);
  const pos = physToWorld(aimX, DROP_Y);
  previewOrbMesh.position.set(pos.x, pos.y, 0);
  tankGroup.add(previewOrbMesh);
}

// 3D VFX Pools (shards + shockwaves)
const vfxShards = [];
const vfxRings = [];
const shardGeo = new THREE.OctahedronGeometry(0.11, 0);
const ringGeo = new THREE.TorusGeometry(0.4, 0.04, 8, 24);

function spawn3DMergeVfx(wx, wy, colorHex, tier) {
  for (let i = 0; i < 14 + tier * 2; i += 1) {
    const mesh = new THREE.Mesh(
      shardGeo,
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 }),
    );
    mesh.position.set(wx, wy, 0.4);
    const a = (Math.PI * 2 * i) / (14 + tier * 2) + Math.random() * 0.4;
    const sp = 2.5 + Math.random() * 4;
    scene.add(mesh);
    vfxShards.push({
      mesh,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp + 1.5,
      vz: (Math.random() - 0.5) * 3,
      life: 1,
    });
  }

  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 }),
  );
  ring.position.set(wx, wy, 0.5);
  ring.scale.setScalar(0.5 + tier * 0.25);
  scene.add(ring);
  vfxRings.push({ mesh: ring, life: 1 });

  mergeFlashLight.color.setHex(colorHex);
  mergeFlashLight.position.set(wx, wy, 2.2);
  mergeFlashLight.intensity = 4.5;
  gsap.to(mergeFlashLight, { intensity: 0, duration: 0.35, overwrite: true });

  // Tactile camera micro-punch
  gsap.fromTo(
    camera.position,
    { x: (Math.random() - 0.5) * 0.16, y: -0.35 + (Math.random() - 0.5) * 0.16 },
    { x: 0, y: -0.35, duration: 0.22, ease: 'power2.out', overwrite: true },
  );
}

function spawnScreenPopup(wx, wy, text, color = '#FDE68A') {
  const proj = studio.projectToScreen(new THREE.Vector3(wx, wy, 0.6));
  const el = document.createElement('div');
  el.className = 'float-popup';
  el.textContent = text;
  el.style.left = `${proj.x}px`;
  el.style.top = `${proj.y}px`;
  el.style.color = color;
  popupsLayer.appendChild(el);
  gsap.to(el, {
    y: -48,
    opacity: 0,
    scale: 1.15,
    duration: 0.85,
    ease: 'power2.out',
    onComplete: () => el.remove(),
  });
}

// Game & Physics State
let engine = null;
let orbs = [];
let pendingMerges = [];
let score = 0;
let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
let aimX = PHYS_W / 2;
let currentTier = 0;
let nextTier = 1;
let lastDropAt = 0;
let combo = 1;
let lastMergeAt = 0;
let dangerSeconds = 0;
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
  return Math.max(r + 12, Math.min(PHYS_W - r - 12, x));
}

function updateNextUI() {
  const t = TIERS[nextTier];
  nextSwatchEl.style.background = `radial-gradient(circle at 30% 30%, #fff, ${t.color})`;
  nextNameEl.textContent = `${t.name} · T${nextTier + 1}`;
}

function updateScoreUI() {
  scoreEl.textContent = String(score);
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(BEST_KEY, String(bestScore));
    h5api.submitScore(bestScore, { bestScore, unit: '分' });
    h5api.saveCloudData({ bestScore });
  }
  bestEl.textContent = String(bestScore);
  comboEl.textContent = `连击 x${combo}`;

  const unlockedCount = REWARDS.filter((r) => score >= r.score).length;
  galleryCountEl.textContent = `${unlockedCount}/${REWARDS.length}`;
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
  body.mesh = createOrbMesh(tier);
  const wPos = physToWorld(x, y);
  body.mesh.position.set(wPos.x, wPos.y, 0);
  tankGroup.add(body.mesh);
  orbs.push(body);
  World.add(engine.world, body);
  return body;
}

function initGame() {
  if (engine) {
    World.clear(engine.world, false);
    Engine.clear(engine);
  }
  orbs.forEach((o) => {
    if (o.mesh) tankGroup.remove(o.mesh);
  });
  orbs = [];
  pendingMerges = [];
  engine = Engine.create({ gravity: { x: 0, y: 1.15 } });

  score = 0;
  combo = 1;
  dangerSeconds = 0;
  rescueUses = 2;
  gameOver = false;
  currentTier = randomSpawnTier();
  nextTier = randomSpawnTier();
  aimX = PHYS_W / 2;

  const ground = Bodies.rectangle(PHYS_W / 2, PHYS_H + WALL_THICK / 2 - 4, PHYS_W + 40, WALL_THICK, {
    isStatic: true,
    friction: 0.5,
    label: 'wall',
  });
  const leftWall = Bodies.rectangle(-WALL_THICK / 2 + 6, PHYS_H / 2, WALL_THICK, PHYS_H * 2, {
    isStatic: true,
    friction: 0.2,
    label: 'wall',
  });
  const rightWall = Bodies.rectangle(PHYS_W + WALL_THICK / 2 - 6, PHYS_H / 2, WALL_THICK, PHYS_H * 2, {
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
      if (a.tier !== b.tier || a.tier >= TIERS.length - 1) continue;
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

      if (a.mesh) tankGroup.remove(a.mesh);
      if (b.mesh) tankGroup.remove(b.mesh);
      World.remove(engine.world, a);
      World.remove(engine.world, b);
      orbs = orbs.filter((o) => o !== a && o !== b);

      const newOrb = createOrb(mx, my, nextT, false);
      Body.setVelocity(newOrb, { x: 0, y: -1.5 });
      gsap.from(newOrb.mesh.scale, { x: 0.3, y: 0.3, z: 0.3, duration: 0.28, ease: 'back.out(2)' });

      combo = now - lastMergeAt < 1300 ? Math.min(8, combo + 1) : 1;
      lastMergeAt = now;

      const gained = TIERS[nextT].score * combo;
      score += gained;

      const wPos = physToWorld(mx, my);
      spawn3DMergeVfx(wPos.x, wPos.y, TIERS[nextT].hex, nextT);
      spawnScreenPopup(wPos.x, wPos.y + 0.3, `+${gained}${combo > 1 ? ` x${combo}` : ''}`);
      sound.playMerge(nextT);
      updateScoreUI();
    }
  });

  gameoverOverlay.classList.add('hidden');
  rescueCountEl.textContent = `${rescueUses}/2`;
  rescueBtn.disabled = false;
  rebuildPreviewMesh(currentTier);
  updateNextUI();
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
  rebuildPreviewMesh(currentTier);
  updateNextUI();
}

async function triggerRescue() {
  if (gameOver || rescueUses <= 0) return;
  if (orbs.length === 0) {
    showToast('当前水晶酒槽暂无特调球可消除');
    return;
  }
  const boostRes = await h5api.showRewardedBoost({
    reason: '好友助力消除上方阻碍水晶球',
    rewardLabel: '消球助力 ×1',
  });
  if (!boostRes?.granted) {
    showToast('已取消助力消除');
    return;
  }
  const smallOrbs = orbs.filter((o) => o.tier <= 3);
  const candidates = smallOrbs.length > 0 ? smallOrbs : orbs;
  candidates.sort((a, b) => a.position.y - b.position.y);
  const target = candidates[0];

  const wPos = physToWorld(target.position.x, target.position.y);
  if (target.mesh) tankGroup.remove(target.mesh);
  World.remove(engine.world, target);
  orbs = orbs.filter((o) => o !== target);

  rescueUses -= 1;
  rescueCountEl.textContent = `${rescueUses}/2`;
  if (rescueUses === 0) rescueBtn.disabled = true;

  spawn3DMergeVfx(wPos.x, wPos.y, 0xfb7185, 3);
  spawnScreenPopup(wPos.x, wPos.y, '好友助力消除!', '#FB7185');
  sound.playCoin();
  showToast('好友助力成功：已消除上方阻碍球体！');
}

// Raycast pointer onto tank plane z=0
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const tankPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const hitPoint = new THREE.Vector3();

function updateAimFromPointer(e) {
  const rect = studio.renderer.domElement.getBoundingClientRect();
  ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  if (raycaster.ray.intersectPlane(tankPlane, hitPoint)) {
    aimX = clampAim(worldToPhysX(hitPoint.x), currentTier);
  }
}

studio.renderer.domElement.addEventListener('pointermove', updateAimFromPointer);
studio.renderer.domElement.addEventListener('pointerdown', (e) => {
  updateAimFromPointer(e);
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
document.getElementById('btn-gallery').addEventListener('click', () => {
  galleryModal.classList.remove('hidden');
  sound.playClick();
});

function openShareModal() {
  const unlocked = REWARDS.filter((r) => score >= r.score);
  const rankTitle = unlocked.length ? unlocked[unlocked.length - 1].title : '微醺见习生';
  posterScoreEl.textContent = `${score} 分`;
  posterRankEl.textContent = `最高荣誉：${rankTitle}`;
  shareInputEl.value = `${window.location.origin}${window.location.pathname}?challenge=${score}`;
  shareModal.classList.remove('hidden');
  sound.playClick();
}

document.getElementById('btn-challenge').addEventListener('click', openShareModal);
document.getElementById('btn-end-share').addEventListener('click', openShareModal);
document.getElementById('btn-copy-share').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareInputEl.value);
  } catch {
    shareInputEl.select();
  }
  sound.playCoin();
  h5api.share({ title: '午夜特调 3D · 水晶酒槽', score, url: shareInputEl.value });
  showToast('挑战链接已复制！');
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.close).classList.add('hidden');
  });
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    galleryModal.classList.add('hidden');
    shareModal.classList.add('hidden');
  }
});

// Animation & Physics Loop
let lastFrame = performance.now();
function animate(now) {
  const dtMs = Math.min(now - lastFrame, 33.33);
  const dtSec = dtMs / 1000;
  lastFrame = now;

  if (!gameOver) {
    Engine.update(engine, dtMs);

    // Sync Matter.js 2D bodies to 3D crystal spheres
    for (const orb of orbs) {
      if (!orb.mesh) continue;
      const wPos = physToWorld(orb.position.x, orb.position.y);
      orb.mesh.position.set(wPos.x, wPos.y, 0);
      orb.mesh.rotation.z = -orb.angle;
      orb.mesh.rotation.y += orb.velocity.x * 0.025;
    }

    // Update aiming preview
    const aimWorld = physToWorld(clampAim(aimX, currentTier), DROP_Y);
    aimBeam.position.x = aimWorld.x;
    if (previewOrbMesh) {
      previewOrbMesh.visible = true;
      previewOrbMesh.position.x = aimWorld.x;
      previewOrbMesh.rotation.y = now * 0.0012;
    }

    // Danger overflow check
    let anyAbove = false;
    for (const orb of orbs) {
      if (now - orb.spawnedAt < 1100) continue;
      if (orb.position.y - TIERS[orb.tier].r < DANGER_Y && Math.abs(orb.velocity.y) < 1.2) {
        anyAbove = true;
        break;
      }
    }
    if (anyAbove) {
      dangerSeconds += dtSec;
      dangerBeamMat.color.setHex(0xf43f5e);
      dangerBeamMat.opacity = 0.55 + 0.45 * Math.sin(now * 0.018);
      if (dangerSeconds >= 2.5) {
        gameOver = true;
        if (previewOrbMesh) previewOrbMesh.visible = false;
        finalScoreEl.textContent = String(score);
        finalBestEl.textContent = String(bestScore);
        gameoverOverlay.classList.remove('hidden');
        sound.playFail();
        h5api.submitScore(score, { bestScore, unit: '分', gameOver: true });
        h5api.saveCloudData({ bestScore }, { force: true });
        h5api.reportEvent('game_over', { score, bestScore });
      }
    } else {
      dangerSeconds = Math.max(0, dangerSeconds - dtSec * 0.8);
      dangerBeamMat.color.setHex(0xf59e0b);
      dangerBeamMat.opacity = 0.42;
    }

    if (now - lastMergeAt > 1500 && combo !== 1) {
      combo = 1;
      comboEl.textContent = '连击 x1';
    }
  }

  // Update 3D shards & shockwaves
  for (let i = vfxShards.length - 1; i >= 0; i -= 1) {
    const s = vfxShards[i];
    s.mesh.position.x += s.vx * dtSec;
    s.mesh.position.y += s.vy * dtSec;
    s.mesh.position.z += s.vz * dtSec;
    s.vy -= 9.8 * dtSec;
    s.mesh.rotation.x += 6 * dtSec;
    s.mesh.rotation.y += 5 * dtSec;
    s.life -= dtSec * 1.8;
    s.mesh.material.opacity = Math.max(0, s.life);
    if (s.life <= 0) {
      scene.remove(s.mesh);
      vfxShards.splice(i, 1);
    }
  }

  for (let i = vfxRings.length - 1; i >= 0; i -= 1) {
    const r = vfxRings[i];
    r.mesh.scale.addScalar(dtSec * 4.2);
    r.life -= dtSec * 2.2;
    r.mesh.material.opacity = Math.max(0, r.life);
    if (r.life <= 0) {
      scene.remove(r.mesh);
      vfxRings.splice(i, 1);
    }
  }

  // Gentle ambient bokeh drift
  for (const b of bgBokeh) {
    b.mesh.position.y = b.baseY + Math.sin(now * 0.001 + b.phase) * 0.25;
  }

  studio.render();
  requestAnimationFrame(animate);
}

initGame();
requestAnimationFrame(animate);
