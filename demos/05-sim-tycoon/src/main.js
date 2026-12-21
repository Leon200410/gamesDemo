import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import { createThreeStudio } from '../../../shared/three-studio.js';
import {
  createRooftopTileTexture,
  createWoodPlankTexture,
  createSkylineWindowTexture,
} from '../../../shared/textures.js';
import { mountPerfHud } from '../../../shared/perf-hud.js';
import { sound } from '../../../shared/sound.js';
import { h5api } from '../../../shared/platform-sdk.js';

mountPerfHud({ engineLabel: 'Three.js PBR + Bloom' });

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
const popupsLayer = document.getElementById('popups-layer');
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

const studio = createThreeStudio(container, {
  background: 0x09101f,
  fogColor: 0x09101f,
  fogDensity: 0.02,
  fov: 44,
  cameraPos: [12.5, 11.8, 13.2],
  bloomStrength: 0.45,
  bloomThreshold: 0.82,
  bloomRadius: 0.35,
});

const { scene, camera } = studio;
const controls = new OrbitControls(camera, studio.renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI / 2.22;
controls.minDistance = 8.5;
controls.maxDistance = 26;
controls.target.set(0, 0.5, 0);

// Lighting
const ambientLight = new THREE.AmbientLight(0x93c5fd, 0.72);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xfef3c7, 1.5);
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

const neonPoint = new THREE.PointLight(0xf472b6, 1.8, 22);
neonPoint.position.set(-4, 4, -4);
scene.add(neonPoint);

// Architectural Rooftop Deck + Wood Border + Frosted Glass Balustrades + Fairy Lights
const deckSize = GRID_SIZE * TILE_SIZE + 1.8;
const woodTex = createWoodPlankTexture();
woodTex.repeat.set(3, 3);
const deckMesh = new THREE.Mesh(
  new THREE.BoxGeometry(deckSize, 0.9, deckSize),
  new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55 }),
);
deckMesh.position.y = -0.5;
deckMesh.receiveShadow = true;
scene.add(deckMesh);

const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.88, roughness: 0.24 });
const glassFenceMat = new THREE.MeshPhysicalMaterial({
  color: 0x93c5fd,
  transparent: true,
  opacity: 0.22,
  roughness: 0.1,
});
const halfDeck = deckSize / 2 - 0.15;
[
  [0, -halfDeck, deckSize - 0.4, 0.08],
  [0, halfDeck, deckSize - 0.4, 0.08],
  [-halfDeck, 0, 0.08, deckSize - 0.4],
  [halfDeck, 0, 0.08, deckSize - 0.4],
].forEach(([fx, fz, fw, fd]) => {
  const pane = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.72, fd), glassFenceMat);
  pane.position.set(fx, 0.36, fz);
  scene.add(pane);
});

// Corner Cypress Planters & Brass Posts + Warm Fairy-Light Bulbs
const planterMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
const bushMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
[
  [-halfDeck, -halfDeck],
  [halfDeck, -halfDeck],
  [-halfDeck, halfDeck],
  [halfDeck, halfDeck],
].forEach(([cx, cz]) => {
  const pot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.7), planterMat);
  pot.position.set(cx, 0.3, cz);
  const shrub = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.9, 8), bushMat);
  shrub.position.set(cx, 0.95, cz);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.8, 8), brassMat);
  pole.position.set(cx, 1.4, cz);
  scene.add(pot, shrub, pole);
});

// Overhead Fairy String Bulbs + connecting curved catenary cables along back & sides
const stringPtsBack = [];
const stringPtsLeft = [];
for (let s = 0; s <= 10; s += 1) {
  const t = s / 10;
  const sag = Math.sin(t * Math.PI) * 0.45;
  const pBack = new THREE.Vector3(-halfDeck + t * (halfDeck * 2), 2.75 - sag, -halfDeck);
  const pLeft = new THREE.Vector3(-halfDeck, 2.75 - sag, -halfDeck + t * (halfDeck * 2));
  stringPtsBack.push(pBack);
  stringPtsLeft.push(pLeft);
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), bulbMat);
  b1.position.copy(pBack);
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), bulbMat);
  b2.position.copy(pLeft);
  scene.add(b1, b2);
}
const wireMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
const wireBack = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stringPtsBack), 24, 0.02, 6, false), wireMat);
const wireLeft = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stringPtsLeft), 24, 0.02, 6, false), wireMat);
scene.add(wireBack, wireLeft);

// Surrounding Textured City Skyline (strictly behind/beside sightline so 0% occlusion!)
const winTex = createSkylineWindowTexture();
const skylineGroup = new THREE.Group();
for (let i = 0; i < 24; i += 1) {
  const angle = (Math.PI * 2 * i) / 24;
  const dist = 16.5 + (i % 3) * 4;
  const bx = Math.cos(angle) * dist;
  const bz = Math.sin(angle) * dist;
  if (bx > 1.5 && bz > 1.5) continue; // Keep camera sightline completely clear

  const h = 7 + (i % 5) * 3.4;
  const w = 2.3 + (i % 2) * 1.1;
  const bldg = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, w),
    new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.75 }),
  );
  bldg.position.set(bx, h / 2 - 9.0, bz);
  skylineGroup.add(bldg);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, 0.18, w + 0.08),
    new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0xf59e0b }),
  );
  trim.position.set(bx, bldg.position.y + h / 2 - 0.25, bz);
  skylineGroup.add(trim);
}
scene.add(skylineGroup);

// Interactive 6x6 Slate Tile Grid
const tileTex = createRooftopTileTexture();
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
      map: tileTex,
      color: (gx + gz) % 2 === 0 ? 0xffffff : 0xdbeafe,
      roughness: 0.65,
    });
    const mesh = new THREE.Mesh(tileGeo, mat);
    mesh.position.set(pos.x, 0.02, pos.z);
    mesh.receiveShadow = true;
    mesh.userData = { gx, gz };
    scene.add(mesh);
    tileMeshes.push(mesh);
  }
}

const hoverRing = new THREE.Mesh(
  new THREE.RingGeometry(TILE_SIZE * 0.36, TILE_SIZE * 0.45, 4),
  new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide }),
);
hoverRing.rotation.x = -Math.PI / 2;
hoverRing.rotation.z = Math.PI / 4;
hoverRing.position.y = 0.1;
hoverRing.visible = false;
scene.add(hoverRing);

// Detailed Animated 3D Guests (head + torso + tiny glowing cocktail)
const guests = [];
const guestGroup = new THREE.Group();
scene.add(guestGroup);
const guestColors = [0xf472b6, 0x38bdf8, 0xfbbf24, 0x34d399, 0xc084fc];
for (let i = 0; i < 9; i += 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.13, 0.24, 4, 8),
    new THREE.MeshStandardMaterial({ color: guestColors[i % guestColors.length], roughness: 0.5 }),
  );
  body.position.y = 0.27;
  body.castShadow = true;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.6 }),
  );
  head.position.y = 0.54;
  const drink = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.02, 0.1, 8),
    new THREE.MeshBasicMaterial({ color: 0xfde047 }),
  );
  drink.position.set(0.16, 0.36, 0.08);
  g.add(body, head, drink);
  g.position.set((Math.random() - 0.5) * 8, 0.06, (Math.random() - 0.5) * 8);
  guestGroup.add(g);
  guests.push({
    mesh: g,
    tx: (Math.random() - 0.5) * 9,
    tz: (Math.random() - 0.5) * 9,
    speed: 1.05 + Math.random() * 0.7,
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

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.2, 1.62),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 }),
  );
  base.position.y = 0.12;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  if (typeId === 'bar') {
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.68 * scaleH, 0.58),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.4 }),
    );
    counter.position.set(0, 0.22 + (0.68 * scaleH) / 2, 0.22);
    counter.castShadow = true;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.12, 1.15),
      new THREE.MeshStandardMaterial({ color: cfg.color, emissive: cfg.color, emissiveIntensity: 0.85 }),
    );
    canopy.position.set(0, 1.25 * scaleH, 0);
    group.add(counter, canopy);
    // Bar stools + glowing bottles
    [-0.4, 0, 0.4].forEach((sx) => {
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.36, 10), brassMat);
      stool.position.set(sx, 0.38, -0.35);
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.06, 0.22, 8),
        new THREE.MeshBasicMaterial({ color: sx === 0 ? 0x38bdf8 : 0xfb7185 }),
      );
      bottle.position.set(sx, 0.24 + 0.68 * scaleH + 0.1, 0.22);
      group.add(stool, bottle);
    });
  } else if (typeId === 'stage') {
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.78, 0.85, 0.34 * scaleH, 16),
      new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.4 }),
    );
    deck.position.y = 0.22 + (0.34 * scaleH) / 2;
    deck.castShadow = true;
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.64, 0.07, 10, 24, Math.PI),
      new THREE.MeshStandardMaterial({ color: cfg.color, emissive: cfg.color, emissiveIntensity: 1.1 }),
    );
    arch.position.y = 0.4 + 0.34 * scaleH;
    const piano = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.32, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.5 }),
    );
    piano.position.set(0, 0.38 + 0.34 * scaleH, 0);
    group.add(deck, arch, piano);
  } else if (typeId === 'booth') {
    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.42 * scaleH, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 }),
    );
    sofa.position.set(0, 0.22 + (0.42 * scaleH) / 2, -0.1);
    sofa.castShadow = true;
    const table = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.22, 0.42, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9 }),
    );
    table.position.set(0, 0.44, 0.35);
    group.add(sofa, table);
  } else if (typeId === 'fountain') {
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.8, 0.36, 18),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35 }),
    );
    basin.position.y = 0.38;
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.9 * scaleH, 12),
      new THREE.MeshStandardMaterial({ color: cfg.color, emissive: cfg.color, emissiveIntensity: 0.85 }),
    );
    spire.position.y = 0.62 + 0.4 * scaleH;
    for (let b = 0; b < 4; b += 1) {
      const bubble = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xfef08a }),
      );
      bubble.position.set(Math.cos(b * 1.57) * 0.24, 1.25 * scaleH + b * 0.08, Math.sin(b * 1.57) * 0.24);
      animatedProps.push({ mesh: bubble, kind: 'bob', baseY: bubble.position.y, phase: b * 1.2 });
      group.add(bubble);
    }
    group.add(basin, spire);
  } else {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.36, 12), brassMat);
    plinth.position.y = 0.4;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.04, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xc084fc }),
    );
    ring.position.y = 1.15 * scaleH;
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.44 * (0.9 + level * 0.12), 0),
      new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 1.2,
        metalness: 0.4,
        roughness: 0.15,
      }),
    );
    crystal.position.y = 1.15 * scaleH;
    crystal.castShadow = true;
    animatedProps.push({ mesh: crystal, kind: 'spin', baseY: crystal.position.y, phase: 0 });
    animatedProps.push({ mesh: ring, kind: 'spinX', baseY: ring.position.y, phase: 0 });
    group.add(plinth, ring, crystal);
  }

  return group;
}

function clearBuildings() {
  while (buildingGroup.children.length) buildingGroup.remove(buildingGroup.children[0]);
  animatedProps.length = 0;
  for (let gx = 0; gx < GRID_SIZE; gx += 1) {
    for (let gz = 0; gz < GRID_SIZE; gz += 1) tileGrid[gx][gz] = null;
  }
}

function placeBuilding(gx, gz, typeId, level = 1, animatePop = false) {
  const existing = tileGrid[gx][gz];
  if (existing && existing.mesh) buildingGroup.remove(existing.mesh);
  const mesh = createBuildingMesh(typeId, level);
  const pos = tileToWorld(gx, gz);
  mesh.position.set(pos.x, 0.05, pos.z);
  buildingGroup.add(mesh);
  tileGrid[gx][gz] = { typeId, level, mesh };

  if (animatePop) {
    gsap.from(mesh.scale, { x: 0.2, y: 0.2, z: 0.2, duration: 0.42, ease: 'elastic.out(1, 0.5)' });
  }
}

function spawnScreenPopup(gx, gz, text) {
  const pos = tileToWorld(gx, gz);
  const proj = studio.projectToScreen(new THREE.Vector3(pos.x, 1.5, pos.z));
  const el = document.createElement('div');
  el.className = 'float-popup';
  el.textContent = text;
  el.style.left = `${proj.x}px`;
  el.style.top = `${proj.y}px`;
  popupsLayer.appendChild(el);
  gsap.to(el, { y: -36, opacity: 0, duration: 0.9, ease: 'power2.out', onComplete: () => el.remove() });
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
      if (cell.typeId === 'booth') {
        const nearStage = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([dx, dz]) => tileGrid[gx + dx]?.[gz + dz]?.typeId === 'stage');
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
  coopTextEl.textContent = `${totalLevels} / 10 建筑等级`;
  coopFillEl.style.width = `${Math.min(100, (totalLevels / 10) * 100)}%`;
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
  ].forEach(([gx, gz, id, lv]) => placeBuilding(gx, gz, id, lv, true));
  updateHUD();
  sound.playClick();
}

function exitFriendTerrace() {
  if (!isVisiting) return;
  isVisiting = false;
  visitBanner.classList.add('hidden');
  buildDock.classList.remove('hidden');
  clearBuildings();
  (savedHomeLayout || []).forEach((item) => placeBuilding(item.gx, item.gz, item.typeId, item.level, false));
  updateHUD();
  sound.playClick();
}

// Raycasting & Drag vs Click distinction
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let downPos = null;

function updateNDC(e) {
  const rect = studio.renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

studio.renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

studio.renderer.domElement.addEventListener('pointermove', (e) => {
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

studio.renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downPos) return;
  const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  downPos = null;
  if (dist >= 6) return;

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
  placeBuilding(gx, gz, cfg.id, 1, true);
  spawnScreenPopup(gx, gz, `建造 ${cfg.name}`);
  sound.playCoin();
  updateHUD();
  openInspector(gx, gz);
});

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
  placeBuilding(selectedTile.gx, selectedTile.gz, cell.typeId, cell.level + 1, true);
  spawnScreenPopup(selectedTile.gx, selectedTile.gz, `Lv.${cell.level + 1}!`);
  sound.playWin();
  updateHUD();
  syncTycoonMetrics(true);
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
  syncTycoonMetrics(true);
});

document.getElementById('btn-close-insp').addEventListener('click', () => inspectorCard.classList.add('hidden'));

ambianceBtn.addEventListener('click', () => {
  isNight = !isNight;
  if (isNight) {
    scene.background.setHex(0x09101f);
    scene.fog.color.setHex(0x09101f);
    ambientLight.color.setHex(0x93c5fd);
    dirLight.color.setHex(0xfef3c7);
    dirLight.intensity = 1.5;
    ambianceBtn.textContent = '🌙 午夜霓虹';
  } else {
    scene.background.setHex(0x3b1f3a);
    scene.fog.color.setHex(0x3b1f3a);
    ambientLight.color.setHex(0xfdba74);
    dirLight.color.setHex(0xfb923c);
    dirLight.intensity = 1.9;
    ambianceBtn.textContent = '🌇 日落黄昏';
  }
  sound.playClick();
});

document.getElementById('btn-cam-reset').addEventListener('click', () => {
  gsap.to(camera.position, { x: 12.5, y: 11.8, z: 13.2, duration: 0.6, ease: 'power2.out' });
  gsap.to(controls.target, { x: 0, y: 0.5, z: 0, duration: 0.6, ease: 'power2.out' });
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
  h5api.reportEvent('friend_terrace_liked', { bonus: 200 });
  showToast('点赞好友天台成功！获得团队共建礼包 +$200');
});

let lastTycoonSyncAt = 0;
function syncTycoonMetrics(force = false) {
  if (isVisiting) return;
  const now = performance.now();
  if (!force && now - lastTycoonSyncAt < 8000) return;
  lastTycoonSyncAt = now;
  const { totalIncome, totalPop, totalLevels } = calculateStats();
  const prosperity = Math.floor(cash + totalIncome * 10);
  h5api.submitScore(prosperity, {
    income: totalIncome,
    pop: totalPop,
    levels: totalLevels,
    unit: '繁荣度',
  });
  h5api.saveCloudData(
    { cash: Math.floor(cash), totalPop, totalLevels, layout: snapshotLayout() },
    { force },
  );
}

// Init default terrace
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
    syncTycoonMetrics(false);
  }

  hudTick += dt;
  if (hudTick > 0.25) {
    hudTick = 0;
    updateHUD();
  }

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

  for (const prop of animatedProps) {
    if (prop.kind === 'spin') {
      prop.mesh.rotation.y += dt * 1.6;
      prop.mesh.position.y = prop.baseY + Math.sin(now * 0.003) * 0.08;
    } else if (prop.kind === 'spinX') {
      prop.mesh.rotation.x += dt * 1.2;
      prop.mesh.rotation.z += dt * 0.9;
    } else if (prop.kind === 'bob') {
      prop.mesh.position.y = prop.baseY + Math.sin(now * 0.005 + prop.phase) * 0.14;
    }
  }

  controls.update();
  studio.render();
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
