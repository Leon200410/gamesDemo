import * as THREE from 'three';
import gsap from 'gsap';
import { createThreeStudio } from '../../../shared/three-studio.js';
import {
  createCasinoFeltTexture,
  createWoodPlankTexture,
  loadFeatheredPortraitTexture,
} from '../../../shared/textures.js';
import { mountPerfHud } from '../../../shared/perf-hud.js';
import { sound } from '../../../shared/sound.js';
import { h5api } from '../../../shared/platform-sdk.js';
import { buildStarterDeck } from './cards.js';
import victoriaUrl from '../../../shared/art/victoria-boss.webp';

mountPerfHud({ engineLabel: 'Three.js 3D' });

const BOSS_INTENTS = [
  { label: '⚔️ 攻击 9', type: 'attack', dmg: 9 },
  { label: '🛡️ 护盾 8', type: 'shield', shield: 8 },
  { label: '☠️ 暗影连击 6×2', type: 'multi', dmg: 6, hits: 2 },
];

// DOM Refs
const container = document.getElementById('scene-container');
const popupsLayer = document.getElementById('popups-layer');
const handRowEl = document.getElementById('hand-row');
const logEl = document.getElementById('combat-log');
const turnBadgeEl = document.getElementById('turn-badge');
const playerHpFill = document.getElementById('player-hp-fill');
const playerHpText = document.getElementById('player-hp-text');
const playerShieldEl = document.getElementById('player-shield');
const energyPillEl = document.getElementById('energy-pill');
const bossHpFill = document.getElementById('boss-hp-fill');
const bossHpText = document.getElementById('boss-hp-text');
const bossShieldEl = document.getElementById('boss-shield');
const bossPoisonEl = document.getElementById('boss-poison');
const bossVulnEl = document.getElementById('boss-vuln');
const bossIntentEl = document.getElementById('boss-intent');
const drawCountEl = document.getElementById('draw-count');
const discardCountEl = document.getElementById('discard-count');
const ultFillEl = document.getElementById('ult-fill');
const ultBtn = document.getElementById('btn-ult');
const endTurnBtn = document.getElementById('btn-end-turn');
const endModal = document.getElementById('end-modal');
const endKickerEl = document.getElementById('end-kicker');
const endTitleEl = document.getElementById('end-title');
const endDescEl = document.getElementById('end-desc');
const inviteModal = document.getElementById('invite-modal');
const inviteInput = document.getElementById('invite-url');
const toastEl = document.getElementById('toast');

let selectedAlly = 'hacker';

// 3D Noir Casino Tabletop Scene
const studio = createThreeStudio(container, {
  background: 0x06080e,
  fogColor: 0x06080e,
  fogDensity: 0.025,
  fov: 44,
  cameraPos: [0, 4.6, 8.8],
  bloomStrength: 0.48,
  bloomThreshold: 0.8,
  bloomRadius: 0.35,
});

const { scene, camera } = studio;
camera.lookAt(0, 0.9, -1.6);

const dealerLight = new THREE.SpotLight(0xfff3d1, 22, 24, Math.PI / 4, 0.55);
dealerLight.position.set(0, 8.5, 1.5);
dealerLight.castShadow = true;
scene.add(dealerLight);

const crimsonRim = new THREE.PointLight(0xe11d48, 2.8, 16);
crimsonRim.position.set(-4.5, 3.2, -3.5);
const cyanRim = new THREE.PointLight(0x06b6d4, 2.2, 16);
cyanRim.position.set(4.5, 3.0, 2.5);
scene.add(crimsonRim, cyanRim);

// Octagonal Casino Felt Table + Walnut Rim
const feltTex = createCasinoFeltTexture();
const woodTex = createWoodPlankTexture();
const tableFelt = new THREE.Mesh(
  new THREE.CylinderGeometry(5.6, 5.6, 0.35, 8),
  new THREE.MeshStandardMaterial({ map: feltTex, roughness: 0.85, metalness: 0.05 }),
);
tableFelt.position.set(0, -0.2, -0.6);
tableFelt.receiveShadow = true;
scene.add(tableFelt);

const tableRim = new THREE.Mesh(
  new THREE.TorusGeometry(5.75, 0.28, 12, 8),
  new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.35, metalness: 0.2 }),
);
tableRim.rotation.x = Math.PI / 2;
tableRim.rotation.z = Math.PI / 8;
tableRim.position.set(0, -0.05, -0.6);
scene.add(tableRim);

// Boss Monolith Showcase (Victoria) at far side of table
const bossGroup = new THREE.Group();
bossGroup.position.set(0, 2.45, -3.15);
scene.add(bossGroup);

const victoriaTex = loadFeatheredPortraitTexture(victoriaUrl, { fadeStart: 0.48, fadeEnd: 0.94, keyDark: true });
const bossPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(3.2, 4.1),
  new THREE.MeshBasicMaterial({ map: victoriaTex, transparent: true, depthWrite: false }),
);
bossGroup.add(bossPlane);

const bossRing = new THREE.Mesh(
  new THREE.TorusGeometry(1.55, 0.035, 10, 48),
  new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: 0xe11d48,
    emissiveIntensity: 1.4,
    metalness: 0.8,
  }),
);
bossRing.position.z = -0.15;
bossGroup.add(bossRing);

const bossShieldDome = new THREE.Mesh(
  new THREE.SphereGeometry(1.9, 24, 18),
  new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.14, wireframe: true }),
);
bossShieldDome.visible = false;
bossGroup.add(bossShieldDome);

// Physical 3D Energy Crystals (Left) & Co-op Ult Crystal (Right)
const energyCrystals = [];
const crystalGeo = new THREE.OctahedronGeometry(0.24, 0);
for (let i = 0; i < 3; i += 1) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.6,
    metalness: 0.4,
    roughness: 0.15,
  });
  const m = new THREE.Mesh(crystalGeo, mat);
  m.position.set(-3.9 + i * 0.65, 0.55, 1.85);
  scene.add(m);
  energyCrystals.push(m);
}

const ultCrystalMat = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  emissive: 0x06b6d4,
  emissiveIntensity: 0.4,
  metalness: 0.5,
  roughness: 0.2,
});
const ultCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), ultCrystalMat);
ultCrystal.position.set(3.5, 0.6, 1.85);
scene.add(ultCrystal);

// Player Shield Dome near camera side
const playerShieldMesh = new THREE.Mesh(
  new THREE.SphereGeometry(1.4, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
  new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.16, wireframe: true }),
);
playerShieldMesh.position.set(0, 0.1, 2.3);
playerShieldMesh.visible = false;
scene.add(playerShieldMesh);

// 3D Combat Projectiles & Slash VFX
const activeVfx = [];
function spawn3DAttackVfx(fromBoss = false, colorHex = 0xfb7185) {
  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 1),
    new THREE.MeshBasicMaterial({ color: colorHex }),
  );
  const startZ = fromBoss ? -2.6 : 2.2;
  const endZ = fromBoss ? 2.2 : -2.6;
  orb.position.set(0, 1.1, startZ);
  scene.add(orb);

  gsap.to(orb.position, {
    z: endZ,
    y: fromBoss ? 0.8 : 2.1,
    duration: 0.26,
    ease: 'power2.in',
    onComplete: () => {
      scene.remove(orb);
      // Impact ring burst
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.05, 8, 24),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 }),
      );
      ring.position.set(0, fromBoss ? 0.9 : 2.1, endZ);
      scene.add(ring);
      activeVfx.push({ mesh: ring, life: 1 });

      // Camera shake
      gsap.fromTo(
        camera.position,
        { x: (Math.random() - 0.5) * 0.22, y: 4.6 + (Math.random() - 0.5) * 0.16 },
        { x: 0, y: 4.6, duration: 0.24, ease: 'power2.out' },
      );

      if (!fromBoss) {
        gsap.fromTo(
          bossGroup.position,
          { z: -3.45 },
          { z: -3.15, duration: 0.3, ease: 'elastic.out(1, 0.5)' },
        );
      }
    },
  });
}

function spawnScreenPopup(worldVec3, text, color) {
  const proj = studio.projectToScreen(worldVec3);
  const el = document.createElement('div');
  el.className = 'float-popup';
  el.textContent = text;
  el.style.left = `${proj.x}px`;
  el.style.top = `${proj.y}px`;
  el.style.color = color;
  popupsLayer.appendChild(el);
  gsap.to(el, {
    y: -52,
    opacity: 0,
    scale: 1.2,
    duration: 0.9,
    ease: 'power2.out',
    onComplete: () => el.remove(),
  });
}

// Game Logic
let state = null;
let toastTimer = 0;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function drawCards(count) {
  for (let i = 0; i < count; i += 1) {
    if (state.hand.length >= 6) break;
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) break;
      state.drawPile = shuffle(state.discardPile);
      state.discardPile = [];
    }
    const card = state.drawPile.pop();
    if (card) state.hand.push(card);
  }
}

function initBattle() {
  state = {
    turn: 1,
    over: false,
    busy: false,
    player: { hp: 35, maxHp: 35, shield: 0, energy: 3, maxEnergy: 3 },
    boss: { hp: 45, maxHp: 45, shield: 0, poison: 0, vuln: 0, intentIndex: 0 },
    ultCharge: 25,
    drawPile: shuffle(buildStarterDeck()),
    hand: [],
    discardPile: [],
    log: '牌局开启！点击下方 3D 塔罗牌出招。',
  };
  drawCards(5);
  endModal.classList.add('hidden');
  renderUI();
}

function applyDamageToBoss(rawDmg) {
  const mult = state.boss.vuln > 0 ? 1.5 : 1;
  let dmg = Math.round(rawDmg * mult);
  const absorbed = Math.min(state.boss.shield, dmg);
  state.boss.shield -= absorbed;
  dmg -= absorbed;
  state.boss.hp = Math.max(0, state.boss.hp - dmg);
  spawnScreenPopup(
    new THREE.Vector3((Math.random() - 0.5) * 0.8, 2.6, -2.9),
    `-${dmg}${absorbed ? ` (格挡${absorbed})` : ''}`,
    '#FB7185',
  );
}

function applyDamageToPlayer(rawDmg) {
  let dmg = rawDmg;
  const absorbed = Math.min(state.player.shield, dmg);
  state.player.shield -= absorbed;
  dmg -= absorbed;
  state.player.hp = Math.max(0, state.player.hp - dmg);
  spawnScreenPopup(
    new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.9, 2.0),
    dmg > 0 ? `-${dmg}` : '完美格挡!',
    dmg > 0 ? '#FDA4AF' : '#67E8F9',
  );
}

function checkOutcome() {
  if (state.boss.hp <= 0) {
    state.over = true;
    const battleScore = Math.max(500, 1000 + state.player.hp * 20 - state.turn * 30);
    h5api.submitScore(battleScore, { turns: state.turn, result: '胜利', unit: '战力分' });
    h5api.reportEvent('boss_defeated', { turns: state.turn, hpLeft: state.player.hp, score: battleScore });
    endKickerEl.textContent = 'VICTORY';
    endTitleEl.textContent = '击败红桃女爵 · 胜利！';
    endDescEl.textContent = `你在第 ${state.turn} 回合终结了维多利亚！`;
    endModal.classList.remove('hidden');
    sound.playWin();
    return true;
  }
  if (state.player.hp <= 0) {
    state.over = true;
    h5api.reportEvent('battle_defeat', { bossHpLeft: state.boss.hp, turns: state.turn });
    endKickerEl.textContent = 'DEFEAT';
    endTitleEl.textContent = '遗憾落败 · 再接再厉';
    endDescEl.textContent = '红桃女爵攻破了防线，调整出牌节奏再试一次！';
    endModal.classList.remove('hidden');
    sound.playFail();
    return true;
  }
  return false;
}

function playCard(uid) {
  if (state.over || state.busy) return;
  const idx = state.hand.findIndex((c) => c.uid === uid);
  if (idx === -1) return;
  const card = state.hand[idx];
  if (card.cost > state.player.energy) {
    showToast('能量不足！点击右侧「结束回合」回复能量');
    return;
  }

  state.player.energy -= card.cost;
  state.hand.splice(idx, 1);
  state.discardPile.push(card);
  state.ultCharge = Math.min(100, state.ultCharge + 25);

  const ef = card.effect;
  if (ef.damage) {
    spawn3DAttackVfx(false, card.vfx === 'poison' ? 0x10b981 : 0xfb7185);
    applyDamageToBoss(ef.damage);
    sound.playHit();
  }
  if (ef.shield) {
    state.player.shield += ef.shield;
    spawnScreenPopup(new THREE.Vector3(0, 1.0, 2.1), `+${ef.shield} 护盾`, '#67E8F9');
    sound.playShield();
  }
  if (ef.poison) {
    state.boss.poison += ef.poison;
    spawnScreenPopup(new THREE.Vector3(0.8, 2.4, -2.9), `+${ef.poison} 中毒`, '#6EE7B7');
  }
  if (ef.heal) {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + ef.heal);
    spawnScreenPopup(new THREE.Vector3(-0.6, 1.1, 2.1), `+${ef.heal} 生命`, '#34D399');
  }
  if (ef.vuln) state.boss.vuln += ef.vuln;
  if (ef.energy) {
    state.player.energy += ef.energy;
    sound.playCoin();
  }
  if (ef.draw) drawCards(ef.draw);

  state.log = `打出「${card.name}」：${card.desc}`;
  checkOutcome();
  renderUI();
}

function triggerUlt() {
  if (state.over || state.busy || state.ultCharge < 100) return;
  state.ultCharge = 0;
  if (selectedAlly === 'hacker') {
    spawn3DAttackVfx(false, 0x06b6d4);
    applyDamageToBoss(12);
    state.player.shield += 8;
    state.log = '协战大招「量子破译」：12 伤 + 8 护盾！';
  } else {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 10);
    spawn3DAttackVfx(false, 0xf59e0b);
    applyDamageToBoss(8);
    state.log = '协战大招「黄金特调」：回 10 血 + 8 伤！';
  }
  sound.playWin();
  checkOutcome();
  renderUI();
}

function endTurn() {
  if (state.over || state.busy) return;
  state.busy = true;
  endTurnBtn.disabled = true;

  while (state.hand.length) state.discardPile.push(state.hand.pop());

  if (state.boss.poison > 0) {
    const pDmg = state.boss.poison;
    state.boss.hp = Math.max(0, state.boss.hp - pDmg);
    state.boss.poison = Math.max(0, state.boss.poison - 1);
    spawnScreenPopup(new THREE.Vector3(0, 2.8, -2.9), `☠️ -${pDmg}`, '#6EE7B7');
  }

  if (checkOutcome()) {
    state.busy = false;
    renderUI();
    return;
  }

  setTimeout(() => {
    const intent = BOSS_INTENTS[state.boss.intentIndex];
    if (intent.type === 'attack') {
      spawn3DAttackVfx(true, 0xe11d48);
      applyDamageToPlayer(intent.dmg);
      sound.playHit();
      state.log = `红桃女爵发动攻击，造成 ${intent.dmg} 点伤害！`;
    } else if (intent.type === 'shield') {
      state.boss.shield += intent.shield;
      sound.playShield();
      state.log = `红桃女爵获得 ${intent.shield} 点护盾。`;
    } else if (intent.type === 'multi') {
      spawn3DAttackVfx(true, 0xe11d48);
      applyDamageToPlayer(intent.dmg);
      applyDamageToPlayer(intent.dmg);
      sound.playHit();
      state.log = `红桃女爵发动暗影连击 ${intent.dmg}×2！`;
    }

    if (state.boss.vuln > 0) state.boss.vuln -= 1;

    if (!checkOutcome()) {
      state.turn += 1;
      state.player.energy = state.player.maxEnergy;
      state.player.shield = 0;
      if (selectedAlly === 'hacker') state.player.shield += 2;
      else state.player.hp = Math.min(state.player.maxHp, state.player.hp + 2);
      state.boss.intentIndex = (state.boss.intentIndex + 1) % BOSS_INTENTS.length;
      drawCards(5);
    }

    state.busy = false;
    endTurnBtn.disabled = false;
    renderUI();
  }, 360);
}

function renderUI() {
  turnBadgeEl.textContent = `第 ${state.turn} 回合`;
  playerHpFill.style.width = `${(state.player.hp / state.player.maxHp) * 100}%`;
  playerHpText.textContent = `${state.player.hp} / ${state.player.maxHp} HP`;
  playerShieldEl.textContent = `🛡️ 护盾 ${state.player.shield}`;
  energyPillEl.textContent = `⚡ 能量 ${state.player.energy} / ${state.player.maxEnergy}`;

  bossHpFill.style.width = `${(state.boss.hp / state.boss.maxHp) * 100}%`;
  bossHpText.textContent = `${state.boss.hp} / ${state.boss.maxHp} HP`;
  bossShieldEl.textContent = `🛡️ 护盾 ${state.boss.shield}`;
  bossPoisonEl.textContent = `☠️ 中毒 ${state.boss.poison}`;
  bossVulnEl.textContent = `💥 脆弱 ${state.boss.vuln}`;
  bossIntentEl.textContent = `下回合：${BOSS_INTENTS[state.boss.intentIndex].label}`;

  ultFillEl.style.width = `${state.ultCharge}%`;
  ultBtn.disabled = state.ultCharge < 100 || state.over;
  ultBtn.textContent = state.ultCharge >= 100 ? '⚡ 释放协战大招!' : `协战 (${state.ultCharge}%)`;

  // Sync 3D crystals with player energy & ult
  energyCrystals.forEach((c, idx) => {
    const active = idx < state.player.energy;
    c.material.emissiveIntensity = active ? 1.8 : 0.08;
    c.material.opacity = active ? 1 : 0.35;
    c.scale.setScalar(active ? 1 : 0.65);
  });
  ultCrystalMat.emissiveIntensity = state.ultCharge >= 100 ? 2.2 : 0.35;
  bossShieldDome.visible = state.boss.shield > 0;
  playerShieldMesh.visible = state.player.shield > 0;

  logEl.textContent = state.log;
  drawCountEl.textContent = String(state.drawPile.length);
  discardCountEl.textContent = String(state.discardPile.length);

  const count = state.hand.length;
  const mid = (count - 1) / 2;
  handRowEl.innerHTML = state.hand
    .map((c, idx) => {
      const offset = idx - mid;
      const fanRot = offset * 2.0;
      const fanY = Math.abs(offset) * -2.5;
      return `
      <button class="tarot-card" data-uid="${c.uid}" style="--fan-rot:${fanRot}deg; --fan-y:${fanY}px" ${
        c.cost > state.player.energy || state.over ? 'disabled' : ''
      }>
        <img class="tarot-art" src="${c.artUrl}" alt="${c.name}" />
        <div class="tarot-scrim"></div>
        <div class="tarot-top">
          <span class="card-cost">${c.cost}</span>
          <span class="card-type">${c.type}</span>
        </div>
        <div class="tarot-bottom">
          <div class="tarot-name">${c.name}</div>
          <div class="tarot-desc">${c.desc}</div>
        </div>
      </button>
    `;
    })
    .join('');

  handRowEl.querySelectorAll('.tarot-card').forEach((cardEl) => {
    cardEl.addEventListener('pointermove', (e) => {
      const r = cardEl.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      cardEl.style.setProperty('--rx', `${((0.5 - py) * 14).toFixed(2)}deg`);
      cardEl.style.setProperty('--ry', `${((px - 0.5) * 16).toFixed(2)}deg`);
      cardEl.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      cardEl.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    });
    cardEl.addEventListener('pointerleave', () => {
      cardEl.style.setProperty('--rx', '0deg');
      cardEl.style.setProperty('--ry', '0deg');
    });
    cardEl.addEventListener('click', () => playCard(cardEl.dataset.uid));
  });
}

document.getElementById('ally-toggles').addEventListener('click', (e) => {
  const btn = e.target.closest('.ally-chip');
  if (!btn) return;
  selectedAlly = btn.dataset.ally;
  document.querySelectorAll('.ally-chip').forEach((c) => c.classList.toggle('active', c === btn));
  sound.playClick();
});

endTurnBtn.addEventListener('click', endTurn);
ultBtn.addEventListener('click', triggerUlt);
document.getElementById('btn-reset').addEventListener('click', () => {
  sound.playClick();
  initBattle();
});
document.getElementById('btn-play-again').addEventListener('click', () => {
  sound.playClick();
  initBattle();
});

function openInviteModal() {
  inviteInput.value = `${window.location.origin}${window.location.pathname}?room=DUEL-802`;
  inviteModal.classList.remove('hidden');
  sound.playClick();
}

document.getElementById('btn-invite').addEventListener('click', openInviteModal);
document.getElementById('btn-end-invite').addEventListener('click', openInviteModal);
document.getElementById('btn-close-invite').addEventListener('click', () => inviteModal.classList.add('hidden'));
document.getElementById('btn-copy-invite').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(inviteInput.value);
  } catch {
    inviteInput.select();
  }
  sound.playCoin();
  h5api.share({ title: '暗夜牌局 3D · 红桃女爵', desc: '2v2 约战红桃女爵', url: inviteInput.value });
  showToast('约战房间链接已复制！');
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    inviteModal.classList.add('hidden');
  }
});

// 3D Render Loop
let lastFrame = performance.now();
function animate(now) {
  const dtSec = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  const t = now * 0.001;

  bossGroup.position.y = 2.45 + Math.sin(t * 1.4) * 0.08;
  bossRing.rotation.z = t * 0.45;
  bossShieldDome.rotation.y += dtSec * 0.6;
  playerShieldMesh.rotation.y -= dtSec * 0.5;

  energyCrystals.forEach((c, idx) => {
    c.rotation.y = t * 1.4 + idx;
    c.position.y = 0.55 + Math.sin(t * 2.2 + idx) * 0.08;
  });
  ultCrystal.rotation.y = -t * 1.6;
  ultCrystal.position.y = 0.6 + Math.sin(t * 2.4) * 0.09;

  for (let i = activeVfx.length - 1; i >= 0; i -= 1) {
    const v = activeVfx[i];
    v.mesh.scale.addScalar(dtSec * 4.5);
    v.life -= dtSec * 2.6;
    v.mesh.material.opacity = Math.max(0, v.life);
    if (v.life <= 0) {
      scene.remove(v.mesh);
      activeVfx.splice(i, 1);
    }
  }

  studio.render();
  requestAnimationFrame(animate);
}

initBattle();
requestAnimationFrame(animate);
