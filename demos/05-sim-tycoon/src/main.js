import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { mountPerfHud } from '../../../shared/perf-hud.js';
import { sound } from '../../../shared/sound.js';

mountPerfHud({ engineLabel: 'WebGL 3D · Three.js' });

const GRID_SIZE = 6;
const TILE_SIZE = 2.1;
const GRID_OFFSET = ((GRID_SIZE - 1) * TILE_SIZE) / 2;

const BUILDINGS = [
  { id: 'bar', name: '调酒吧台', icon: '🍸', cost: 100, income: 12, pop: 18, color: 0xf59e0b },
  { id: 'stage', name: '爵士舞台', icon: '🎷', cost: 180, income: 20, pop: 32, color: 0xfb7185 },
  { id: 'booth', name: '星空卡座', icon: '🛋️', cost: 90, income: 10, pop: 15, color: 0x38bdf8 },
  { id: 'fountain', name: '香槟喷泉', icon: '⛲', cost: 160, income: 18, pop: 28, color: 0xfde047 },
  { id: 'neon', name: '霓虹雕塑', icon: '💎', cost: 120, income: 8, pop: 38, color: 0xa855f7 },
];

const container = document.getElementById('scene-container');
const cashEl = document.getElementById('cash-val');
const incomeEl = document.getElementById('income-val');
const popEl = document.getElementById('pop-val');
const coopTextEl = document.getElementById('coop-text');
const coopFillEl = document.getElementById('coop-fill');
const paletteListEl = document.getElementById('palette-list');
const ambianceBtn = document.getElementById('btn-ambiance');
const visitBanner = document.getElementById('visit-banner');
const buildDock = document.getElementById('build-dock');
const inspectorCard = document.getElementById('inspector-card');
const inspTitleEl = document.getElementById('insp-title');
const inspDescEl = document.getElementById('insp-desc');
const upgradeTileBtn = document.getElementById('btn-upgrade-tile');
const demolishTileBtn = document.getElementById('btn-demolish-tile');
const likeFriendBtn = document.getElementById('btn-like-friend');
const toastEl = document.getElementById('toast');

let toastTimer = 0;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
}

// Scene, Camera, Renderer
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f172a);
scene.fog = new THREE.FogExp2(0x0f172a, 0.024);

const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 140);
camera.position.set(12.5, 12.2, 13.5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI / 2.25;
controls.minDistance = 8;
controls.maxDistance = 26;
controls.target.set(0, 0.5, 0);

// Lighting
const ambientLight = new THREE.AmbientLight(0x93c5fd, 0.75);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xfef3c7, 1.45);
dirLight.position.set(10, 18, 8);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 2;
dirLight.shadow.camera.far = 42;
dirLight.shadow.camera.left = -12;
dirLight.shadow.camera.right = 12;
dirLight.shadow.camera.top = 12;
dirLight.shadow.camera.bottom = -12;
scene.add(dirLight);

const neonPoint = new THREE.PointLight(0xf472b6, 1.2, 22);
neonPoint.position.set(-4, 4, -4);
scene.add(neonPoint);

// Rooftop slab & border
const deckGeo = new THREE.BoxGeometry(GRID_SIZE * TILE_SIZE + 1.4, 0.9, GRID_SIZE * TILE_SIZE + 1.4);
const deckMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
const deckMesh = new THREE.Mesh(deckGeo, deckMat);
deckMesh.position.y = -0.5;
deckMesh.receiveShadow = true;
scene.add(deckMesh);

// Surrounding twilight skyline (kept behind/beside camera sightline so rooftop is never occluded)
const skylineGroup = new THREE.Group();
for (let i = 0; i < 24; i += 1) {
  const angle = (Math.PI * 2 * i) / 24;
  const dist = 16 + (i % 3) * 4;
  const bx = Math.cos(angle) * dist;
  const bz = Math.sin(angle) * dist;
  // Keep foreground quadrant between camera (12.5, 12.2, 13.5) and origin clear
  if (bx > 2 && bz > 2) continue;

  const h = 6 + (i % 5) * 3.2;
  const w = 2.2 + (i % 2) * 1.1;
  const bldg = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, w),
    new THREE.MeshStandardMaterial({ color: 0x0b1325, roughness: 0.9 }),
  );
  bldg.position.set(bx, h / 2 - 8.5, bz);
  skylineGroup.add(bldg);

  // Glowing top trim
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, 0.18, w + 0.08),
    new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0xf59e0b }),
  );
  trim.position.set(bldg.position.x, bldg.position.y + h / 2 - 0.3, bldg.position.z);
  skylineGroup.add(trim);
}
scene.add(skylineGroup);

// Interactive Grid Tiles
const tileMeshes = [];
const tileGrid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
const buildingGroup = new THREE.Group();
scene.add(buildingGroup);

function tileToWorld(gx, gz) {
  return {
    x: gx * TILE_SIZE - GRID_OFFSET,
    z: gz * TILE_SIZE - GRID_OFFSET,
  };
}

const tileGeo = new THREE.BoxGeometry(TILE_SIZE - 0.14, 0.12, TILE_SIZE - 0.14);
for (let gx = 0; gx < GRID_SIZE; gx += 1) {
  for (let gz = 0; gz < GRID_SIZE; gz += 1) {
    const pos = tileToWorld(gx, gz);
    const mat = new THREE.MeshStandardMaterial({
      color: (gx + gz) % 2 === 0 ? 0x263248 : 0x2c3a52,
      roughness: 0.7,
    });
    const mesh = new THREE.Mesh(tileGeo, mat);
    mesh.position.set(pos.x, 0.02, pos.z);
    mesh.receiveShadow = true;
    mesh.userData = { gx, gz, baseColor: mat.color.getHex() };
    scene.add(mesh);
    tileMeshes.push(mesh);
  }
}

// Hover highlight ring
const hoverRing = new THREE.Mesh(
  new THREE.RingGeometry(TILE_SIZE * 0.36, TILE_SIZE * 0.45, 4),
  new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide }),
);
hoverRing.rotation.x = -Math.PI / 2;
hoverRing.rotation.z = Math.PI / 4;
hoverRing.position.y = 0.1;
hoverRing.visible = false;
scene.add(hoverRing);

// Miniature 3D Guest Capsules roaming the rooftop
const guests = [];
const guestGroup = new THREE.Group();
scene.add(guestGroup);
const guestColors = [0xf472b6, 0x38bdf8, 0xfbbf24, 0x34d399, 0xc084fc];
for (let i = 0; i < 8; i += 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.14, 0.25, 4, 8),
    new THREE.MeshStandardMaterial({ color: guestColors[i % guestColors.length] }),
  );
  body.position.y = 0.28;
  body.castShadow = true;
  g.add(body);
  g.position.set((Math.random() - 0.5) * 8, 0.06, (Math.random() - 0.5) * 8);
  guestGroup.add(g);
  guests.push({
    mesh: g,
    tx: (Math.random() - 0.5) * 9,
    tz: (Math.random() - 0.5) * 9,
    speed: 1.1 + Math.random() * 0.7,
    phase: Math.random() * 6.28,
  });
}

// Game State
let cash = 350;
let selectedBuildId = 'bar';
let selectedTile = null;
let isNight = true;
let isVisiting = false;
let likedFriend = false;
let savedHomeLayout = null;
const animatedProps = [];

function createBuildingMesh(typeId, level) {
  const cfg = BUILDINGS.find((b) => b.id === typeId);
  const group = new THREE.Group();
  const scaleH = 1 + (level - 1) * 0.28;

  // Base pedestal
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.22, 1.55),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }),
  );
  base.position.y = 0.14;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  if (typeId === 'bar') {
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.65 * scaleH, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.45 }),
    );
    counter.position.set(0, 0.25 + (0.65 * scaleH) / 2, 0.25);
    counter.castShadow = true;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.14, 1.1),
      new THREE.MeshStandardMaterial({ color: cfg.color, emissive: cfg.color, emissiveIntensity: 0.35 }),
    );
    canopy.position.set(0, 1.25 * scaleH, 0);
    group.add(counter, canopy);
  } else if (typeId === 'stage') {
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.82, 0.35 * scaleH, 12),
      new THREE.MeshStandardMaterial({ color: 0x881337 }),
    );
    deck.position.y = 0.25 + (0.35 * scaleH) / 2;
    deck.castShadow = true;
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.08, 8, 20, Math.PI),
      new THREE.MeshStandardMaterial({ color: cfg.color, emissive: cfg.color, emissiveIntensity: 0.55 }),
    );
    arch.position.y = 0.42 + 0.35 * scaleH;
    group.add(deck, arch);
  } else if (typeId === 'booth') {
    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.45 * scaleH, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8 }),
    );
    sofa.position.y = 0.25 + (0.45 * scaleH) / 2;
    sofa.castShadow = true;
    const table = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.22, 0.42, 10),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.4 }),
    );
    table.position.set(0, 0.46, 0.15);
    group.add(sofa, table);
  } else if (typeId === 'fountain') {
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.78, 0.38, 16),
      new THREE.MeshStandardMaterial({ color: 0x475569 }),
    );
    basin.position.y = 0.4;
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.9 * scaleH, 10),
      new THREE.MeshStandardMaterial({ color: cfg.color, emissive: cfg.color, emissiveIntensity: 0.45 }),
    );
    spire.position.y = 0.65 + 0.4 * scaleH;
    const bubble = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    bubble.position.y = 1.3 * scaleH;
    animatedProps.push({ mesh: bubble, kind: 'bob', baseY: bubble.position.y });
    group.add(basin, spire, bubble);
  } else {
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.52 * (0.9 + level * 0.12), 0),
      new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 0.55,
        metalness: 0.4,
        roughness: 0.2,
      }),
    );
    crystal.position.y = 1.05 * scaleH;
    crystal.castShadow = true;
    animatedProps.push({ mesh: crystal, kind: 'spin', baseY: crystal.position.y });
    group.add(crystal);
  }

  return group;
}

function clearBuildings() {
  while (buildingGroup.children.length) {
    buildingGroup.remove(buildingGroup.children[0]);
  }
  animatedProps.length = 0;
  for (let gx = 0; gx < GRID_SIZE; gx += 1) {
    for (let gz = 0; gz < GRID_SIZE; gz += 1) {
      tileGrid[gx][gz] = null;
    }
  }
}

function placeBuilding(gx, gz, typeId, level = 1) {
  const existing = tileGrid[gx][gz];
  if (existing && existing.mesh) {
    buildingGroup.remove(existing.mesh);
  }
  const mesh = createBuildingMesh(typeId, level);
  const pos = tileToWorld(gx, gz);
  mesh.position.set(pos.x, 0.05, pos.z);
  buildingGroup.add(mesh);
  tileGrid[gx][gz] = { typeId, level, mesh };
}

function calculateStats() {
  let totalIncome = 0;
  let totalPop = 40;
  let totalLevels = 0;

  for (let gx = 0; gx < GRID_SIZE; gx += 1) {
    for (let gz = 0; gz < GRID_SIZE; gz += 1) {
      const cell = tileGrid[gx][gz];
      if (!cell) continue;
      const cfg = BUILDINGS.find((b) => b.id === cell.typeId);
      let cellIncome = cfg.income * cell.level;

      // Synergy: Booth adjacent to Stage gets +35%
      if (cell.typeId === 'booth') {
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        const nearStage = dirs.some(([dx, dz]) => {
          const nb = tileGrid[gx + dx]?.[gz + dz];
          return nb && nb.typeId === 'stage';
        });
        if (nearStage) cellIncome = Math.round(cellIncome * 1.35);
      }

      totalIncome += cellIncome;
      totalPop += cfg.pop * cell.level;
      totalLevels += cell.level;
    }
  }

  return { totalIncome, totalPop, totalLevels };
}

function updateHUD() {
  const { totalIncome, totalPop, totalLevels } = calculateStats();
  cashEl.textContent = `$${Math.floor(cash)}`;
  incomeEl.textContent = `+$${totalIncome}/s`;
  popEl.textContent = String(totalPop);
  const goal = 10;
  coopTextEl.textContent = `${totalLevels} / ${goal} 建筑等级`;
  coopFillEl.style.width = `${Math.min(100, (totalLevels / goal) * 100)}%`;
}

function renderPalette() {
  paletteListEl.innerHTML = BUILDINGS.map(
    (b) => `
    <button class="build-item ${selectedBuildId === b.id ? 'active' : ''}" data-id="${b.id}">
      <strong>${b.icon} ${b.name}</strong>
      <span>$${b.cost} · +$${b.income}/s</span>
    </button>
  `,
  ).join('');
}

function openInspector(gx, gz) {
  const cell = tileGrid[gx][gz];
  if (!cell) {
    inspectorCard.classList.add('hidden');
    return;
  }
  selectedTile = { gx, gz };
  const cfg = BUILDINGS.find((b) => b.id === cell.typeId);
  const upgCost = Math.round(cfg.cost * 0.9 * cell.level);
  inspTitleEl.textContent = `${cfg.icon} ${cfg.name} · Lv.${cell.level}`;
  inspDescEl.textContent = `产出：+$${cfg.income * cell.level}/s · 人气 +${cfg.pop * cell.level}`;
  if (cell.level >= 3 || isVisiting) {
    upgradeTileBtn.disabled = true;
    upgradeTileBtn.textContent = isVisiting ? '好友天台只读' : '已达满级 Lv.3';
  } else {
    upgradeTileBtn.disabled = cash < upgCost;
    upgradeTileBtn.textContent = `升级到 Lv.${cell.level + 1} ($${upgCost})`;
  }
  demolishTileBtn.disabled = isVisiting;
  inspectorCard.classList.remove('hidden');
}

function snapshotLayout() {
  const snap = [];
  for (let gx = 0; gx < GRID_SIZE; gx += 1) {
    for (let gz = 0; gz < GRID_SIZE; gz += 1) {
      const c = tileGrid[gx][gz];
      if (c) snap.push({ gx, gz, typeId: c.typeId, level: c.level });
    }
  }
  return snap;
}

function loadFriendTerrace() {
  if (isVisiting) return;
  savedHomeLayout = snapshotLayout();
  isVisiting = true;
  inspectorCard.classList.add('hidden');
  buildDock.classList.add('hidden');
  visitBanner.classList.remove('hidden');
  clearBuildings();
  [
    [1, 1, 'stage', 3],
    [2, 1, 'booth', 3],
    [1, 2, 'booth', 3],
    [4, 2, 'bar', 3],
    [3, 4, 'fountain', 3],
    [4, 4, 'neon', 3],
  ].forEach(([gx, gz, id, lv]) => placeBuilding(gx, gz, id, lv));
  updateHUD();
  sound.playClick();
}

function exitFriendTerrace() {
  if (!isVisiting) return;
  isVisiting = false;
  visitBanner.classList.add('hidden');
  buildDock.classList.remove('hidden');
  clearBuildings();
  (savedHomeLayout || []).forEach((item) => placeBuilding(item.gx, item.gz, item.typeId, item.level));
  updateHUD();
  sound.playClick();
}

// Raycaster & Drag vs Click guard
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let downPos = null;

function updateNDC(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointermove', (e) => {
  updateNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(tileMeshes, false);
  if (hits.length > 0) {
    const { gx, gz } = hits[0].object.userData;
    const pos = tileToWorld(gx, gz);
    hoverRing.position.set(pos.x, 0.1, pos.z);
    hoverRing.visible = true;
  } else {
    hoverRing.visible = false;
  }
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downPos) return;
  const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  downPos = null;
  if (dist >= 6) return; // Camera orbit drag, ignore click

  updateNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(tileMeshes, false);
  if (hits.length === 0) {
    inspectorCard.classList.add('hidden');
    return;
  }

  const { gx, gz } = hits[0].object.userData;
  const existing = tileGrid[gx][gz];
  if (existing) {
    sound.playClick();
    openInspector(gx, gz);
    return;
  }

  if (isVisiting) {
    showToast('当前处于好友天台参观模式');
    return;
  }

  const cfg = BUILDINGS.find((b) => b.id === selectedBuildId);
  if (cash < cfg.cost) {
    showToast(`资金不足！需要 $${cfg.cost}`);
    return;
  }
  cash -= cfg.cost;
  placeBuilding(gx, gz, cfg.id, 1);
  sound.playCoin();
  updateHUD();
  openInspector(gx, gz);
});

// UI events
paletteListEl.addEventListener('click', (e) => {
  const btn = e.target.closest('.build-item');
  if (!btn) return;
  selectedBuildId = btn.dataset.id;
  sound.playClick();
  renderPalette();
});

upgradeTileBtn.addEventListener('click', () => {
  if (!selectedTile || isVisiting) return;
  const cell = tileGrid[selectedTile.gx][selectedTile.gz];
  if (!cell || cell.level >= 3) return;
  const cfg = BUILDINGS.find((b) => b.id === cell.typeId);
  const upgCost = Math.round(cfg.cost * 0.9 * cell.level);
  if (cash < upgCost) return;
  cash -= upgCost;
  placeBuilding(selectedTile.gx, selectedTile.gz, cell.typeId, cell.level + 1);
  sound.playWin();
  updateHUD();
  openInspector(selectedTile.gx, selectedTile.gz);
});

demolishTileBtn.addEventListener('click', () => {
  if (!selectedTile || isVisiting) return;
  const cell = tileGrid[selectedTile.gx][selectedTile.gz];
  if (!cell) return;
  const cfg = BUILDINGS.find((b) => b.id === cell.typeId);
  cash += Math.round(cfg.cost * 0.5 * cell.level);
  buildingGroup.remove(cell.mesh);
  tileGrid[selectedTile.gx][selectedTile.gz] = null;
  inspectorCard.classList.add('hidden');
  sound.playPop();
  updateHUD();
});

document.getElementById('btn-close-insp').addEventListener('click', () => {
  inspectorCard.classList.add('hidden');
});

ambianceBtn.addEventListener('click', () => {
  isNight = !isNight;
  if (isNight) {
    scene.background.setHex(0x0f172a);
    scene.fog.color.setHex(0x0f172a);
    ambientLight.color.setHex(0x93c5fd);
    dirLight.color.setHex(0xfef3c7);
    dirLight.intensity = 1.45;
    ambianceBtn.textContent = '🌙 切换：午夜霓虹';
  } else {
    scene.background.setHex(0x3b1f3a);
    scene.fog.color.setHex(0x3b1f3a);
    ambientLight.color.setHex(0xfdba74);
    dirLight.color.setHex(0xfb923c);
    dirLight.intensity = 1.85;
    ambianceBtn.textContent = '🌇 切换：日落黄昏';
  }
  sound.playClick();
});

document.getElementById('btn-cam-reset').addEventListener('click', () => {
  camera.position.set(12.5, 12.2, 13.5);
  controls.target.set(0, 0.5, 0);
  sound.playClick();
});

document.getElementById('btn-visit-friend').addEventListener('click', loadFriendTerrace);
document.getElementById('btn-back-home').addEventListener('click', exitFriendTerrace);

likeFriendBtn.addEventListener('click', () => {
  if (likedFriend) {
    showToast('今天已经领过该好友的共建礼包啦！');
    return;
  }
  likedFriend = true;
  cash += 200;
  likeFriendBtn.disabled = true;
  likeFriendBtn.textContent = '✓ 已点赞并领取';
  sound.playWin();
  updateHUD();
  showToast('点赞好友天台成功！获得团队共建礼包 +$200');
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Initial facilities
placeBuilding(1, 2, 'bar', 1);
placeBuilding(2, 2, 'booth', 1);
renderPalette();
updateHUD();

let lastTick = performance.now();
let hudTick = 0;

function animate(now) {
  const dt = Math.min((now - lastTick) / 1000, 0.05);
  lastTick = now;

  if (!isVisiting) {
    const { totalIncome } = calculateStats();
    cash += totalIncome * dt;
  }

  hudTick += dt;
  if (hudTick > 0.25) {
    hudTick = 0;
    updateHUD();
  }

  // Animate guests
  for (const g of guests) {
    const dx = g.tx - g.mesh.position.x;
    const dz = g.tz - g.mesh.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.25) {
      g.tx = (Math.random() - 0.5) * 9.5;
      g.tz = (Math.random() - 0.5) * 9.5;
    } else {
      g.mesh.position.x += (dx / dist) * g.speed * dt;
      g.mesh.position.z += (dz / dist) * g.speed * dt;
      g.mesh.position.y = 0.06 + Math.abs(Math.sin(now * 0.008 + g.phase)) * 0.08;
    }
  }

  // Animate facility props
  for (const prop of animatedProps) {
    if (prop.kind === 'spin') {
      prop.mesh.rotation.y += dt * 1.6;
      prop.mesh.position.y = prop.baseY + Math.sin(now * 0.003) * 0.08;
    } else if (prop.kind === 'bob') {
      prop.mesh.position.y = prop.baseY + Math.sin(now * 0.005) * 0.14;
    }
  }

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
