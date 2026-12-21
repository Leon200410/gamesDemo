import * as THREE from 'three';
import gsap from 'gsap';
import { createThreeStudio } from '../../../shared/three-studio.js';
import { createMarbleStageTexture } from '../../../shared/textures.js';
import { mountPerfHud } from '../../../shared/perf-hud.js';
import { sound } from '../../../shared/sound.js';
import { h5api } from '../../../shared/platform-sdk.js';
import { QUESTION_BANK, DARE_SLICES } from './questions.js';

mountPerfHud({ engineLabel: 'Three.js 3D Studio' });

const ROOM_CODE = new URLSearchParams(window.location.search).get('room') || 'PARTY-8042';
document.getElementById('room-code').textContent = ROOM_CODE;

const tabId = Math.random().toString(36).slice(2, 7).toUpperCase();
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('afterhours-party-quiz') : null;

const PLAYERS = [
  { id: 'me', name: '你 (房主)', avatar: '😎', color: 0xfacc15, isHuman: true, score: 0, picked: null },
  { id: 'ai1', name: '雪莉 · AI', avatar: '🦊', color: 0xfb7185, isHuman: false, score: 0, picked: null },
  { id: 'ai2', name: '凯文 · AI', avatar: '🦉', color: 0x2dd4bf, isHuman: false, score: 0, picked: null },
  { id: 'ai3', name: '米娅 · AI', avatar: '🐱', color: 0xa78bfa, isHuman: false, score: 0, picked: null },
];

// DOM Refs
const container = document.getElementById('scene-container');
const popupsLayer = document.getElementById('popups-layer');
const viewLobby = document.getElementById('view-lobby');
const viewQuiz = document.getElementById('view-quiz');
const viewResult = document.getElementById('view-result');
const seatsGrid = document.getElementById('seats-grid');
const roundLabelEl = document.getElementById('round-label');
const streakLabelEl = document.getElementById('streak-label');
const timerTextEl = document.getElementById('quiz-timer-text');
const timerFillEl = document.getElementById('timer-fill');
const questionTitleEl = document.getElementById('question-title');
const optionsGridEl = document.getElementById('options-grid');
const revealBannerEl = document.getElementById('reveal-banner');
const leaderboardListEl = document.getElementById('leaderboard-list');
const dareResultEl = document.getElementById('dare-result');
const spinWheelBtn = document.getElementById('btn-spin-wheel');
const toastEl = document.getElementById('toast');

let selectedPack = 'all';
let toastTimer = 0;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
}

// 3D TV Game-Show Studio Scene
const studio = createThreeStudio(container, {
  background: 0x0d081d,
  fogColor: 0x0d081d,
  fogDensity: 0.022,
  fov: 45,
  cameraPos: [0, 4.2, 11.4],
  bloomStrength: 0.5,
  bloomThreshold: 0.8,
  bloomRadius: 0.35,
});

const { scene, camera } = studio;
const camTarget = new THREE.Vector3(0, 1.8, -0.6);
camera.lookAt(camTarget);

const studioKey = new THREE.DirectionalLight(0xfff1d6, 1.4);
studioKey.position.set(4, 10, 8);
studioKey.castShadow = true;
scene.add(studioKey);

const spotLeft = new THREE.PointLight(0xfb7185, 3.0, 22);
spotLeft.position.set(-5.5, 5.5, 1.5);
const spotRight = new THREE.PointLight(0x2dd4bf, 3.0, 22);
spotRight.position.set(5.5, 5.5, 1.5);
const wheelLight = new THREE.PointLight(0xfacc15, 2.8, 16);
wheelLight.position.set(0, 4.5, 0.5);
scene.add(spotLeft, spotRight, wheelLight);

// Glossy Circular Marble Studio Floor & Rotating LED Rings
const marbleTex = createMarbleStageTexture();
const floor = new THREE.Mesh(
  new THREE.CylinderGeometry(8.5, 9.0, 0.4, 48),
  new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.18, metalness: 0.35 }),
);
floor.position.y = -0.2;
floor.receiveShadow = true;
scene.add(floor);

const ledRingOuter = new THREE.Mesh(
  new THREE.TorusGeometry(6.8, 0.05, 8, 64),
  new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
);
ledRingOuter.rotation.x = Math.PI / 2;
ledRingOuter.position.y = 0.02;
scene.add(ledRingOuter);

// 4 Illuminated 3D Contestant Podiums + Stylized Crystal Avatars
const podiumNodes = [];
const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.9, roughness: 0.22 });

PLAYERS.forEach((p, idx) => {
  const angle = -0.52 + idx * 0.345;
  const px = Math.sin(angle) * 5.8;
  const pz = Math.cos(angle) * 2.2 - 0.5;
  const grp = new THREE.Group();
  grp.position.set(px, 0, pz);

  const stand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.68, 1.35, 12),
    new THREE.MeshStandardMaterial({ color: 0x1e1638, roughness: 0.4, metalness: 0.4 }),
  );
  stand.position.y = 0.68;
  stand.castShadow = true;

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.04, 8, 24),
    new THREE.MeshBasicMaterial({ color: p.color }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.35;

  const buzzerMat = new THREE.MeshStandardMaterial({
    color: p.color,
    emissive: p.color,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  const buzzer = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), buzzerMat);
  buzzer.position.set(0, 1.36, 0.25);

  const avatar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 1),
    new THREE.MeshStandardMaterial({
      color: p.color,
      emissive: p.color,
      emissiveIntensity: 0.8,
      metalness: 0.5,
      roughness: 0.15,
    }),
  );
  avatar.position.y = 2.05;

  grp.add(stand, rim, buzzer, avatar);
  scene.add(grp);
  podiumNodes.push({ grp, buzzerMat, avatar, basePos: new THREE.Vector3(px, 0, pz) });
});

// Physical 3D Beveled 8-Slice Penalty Roulette Wheel at Studio Center-Back
function createSliceBadgeTexture(text) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(20, 14, 34, 0.85)';
  ctx.beginPath();
  ctx.arc(64, 64, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#fde68a';
  ctx.stroke();
  ctx.fillStyle = '#fffbeb';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const wheelPedestal = new THREE.Mesh(
  new THREE.CylinderGeometry(0.36, 0.62, 3.25, 16),
  brassMat,
);
// Placed strictly BEHIND the wheel backing (-4.25 + 0.62 = -3.63 < -3.42) so it never protrudes in front
wheelPedestal.position.set(0, 1.62, -4.25);
const wheelAxle = new THREE.Mesh(
  new THREE.CylinderGeometry(0.22, 0.22, 0.9, 14),
  brassMat,
);
wheelAxle.rotation.x = Math.PI / 2;
wheelAxle.position.set(0, 3.3, -3.8);
scene.add(wheelPedestal, wheelAxle);

const wheelAssembly = new THREE.Group();
wheelAssembly.position.set(0, 3.3, -3.25);
scene.add(wheelAssembly);

const wheelDisc = new THREE.Group();
wheelAssembly.add(wheelDisc);

// Brass backing disc
const wheelBacking = new THREE.Mesh(
  new THREE.CylinderGeometry(2.16, 2.16, 0.16, 48),
  brassMat,
);
wheelBacking.rotation.x = Math.PI / 2;
wheelBacking.position.z = -0.09;
wheelDisc.add(wheelBacking);

// 8 Native Three.js 3D Wedge Sectors directly in XY space (guaranteed 1:1 visual/angle match!)
const sliceAngle = (Math.PI * 2) / DARE_SLICES.length;
const sliceMidAngles = [];
DARE_SLICES.forEach((sl, i) => {
  // Center slice #1 at 12 o'clock (Math.PI / 2) when rotation.z === 0, going clockwise
  const midAngle = Math.PI / 2 - i * sliceAngle;
  const thetaStart = midAngle - sliceAngle / 2;
  sliceMidAngles.push(midAngle);

  const wedge = new THREE.Mesh(
    new THREE.CircleGeometry(2.1, 16, thetaStart, sliceAngle),
    new THREE.MeshStandardMaterial({
      color: sl.color,
      roughness: 0.58,
      metalness: 0.06,
    }),
  );
  wedge.position.z = 0.01;
  wheelDisc.add(wedge);

  // Dark divider line at slice boundary
  const divLine = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.04, 0.02),
    new THREE.MeshBasicMaterial({ color: 0x18122b }),
  );
  divLine.position.set(Math.cos(thetaStart) * 1.05, Math.sin(thetaStart) * 1.05, 0.025);
  divLine.rotation.z = thetaStart;
  wheelDisc.add(divLine);

  // Crisp #1..#8 badge decal on each wedge
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.56),
    new THREE.MeshBasicMaterial({ map: createSliceBadgeTexture(`#${i + 1}`), transparent: true }),
  );
  badge.position.set(Math.cos(midAngle) * 1.38, Math.sin(midAngle) * 1.38, 0.035);
  badge.rotation.z = midAngle - Math.PI / 2;
  wheelDisc.add(badge);
});

const outerRim = new THREE.Mesh(new THREE.TorusGeometry(2.16, 0.11, 12, 48), brassMat);
wheelDisc.add(outerRim);

// 16 Metallic Rim Pegs
for (let i = 0; i < 16; i += 1) {
  const a = (Math.PI * 2 * i) / 16;
  const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 8), brassMat);
  peg.rotation.x = Math.PI / 2;
  peg.position.set(Math.cos(a) * 2.02, Math.sin(a) * 2.02, 0.12);
  wheelDisc.add(peg);
}

const centerHub = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), brassMat);
centerHub.position.z = 0.14;
wheelAssembly.add(centerHub);

// Top Golden Spring Flapper at 12 o'clock
const flapperGroup = new THREE.Group();
flapperGroup.position.set(0, 2.32, 0.2);
const flapperMesh = new THREE.Mesh(
  new THREE.ConeGeometry(0.14, 0.42, 4),
  new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.9, metalness: 0.8 }),
);
flapperMesh.rotation.z = Math.PI;
flapperMesh.position.y = -0.2;
flapperGroup.add(flapperMesh);
wheelAssembly.add(flapperGroup);

// 3D Confetti Spark Pool
const confettiSparks = [];
const sparkGeo = new THREE.OctahedronGeometry(0.1, 0);
function celebratePodium(idx) {
  const pod = podiumNodes[idx];
  if (!pod) return;
  gsap.fromTo(pod.avatar.position, { y: 2.05 }, { y: 2.85, duration: 0.22, yoyo: true, repeat: 1, ease: 'power2.out' });
  gsap.to(pod.avatar.rotation, { y: '+=6.28', duration: 0.55, ease: 'power2.out' });

  for (let i = 0; i < 16; i += 1) {
    const m = new THREE.Mesh(
      sparkGeo,
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfacc15 : PLAYERS[idx].color }),
    );
    m.position.set(pod.basePos.x, 2.2, pod.basePos.z);
    scene.add(m);
    confettiSparks.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 3.5,
      vy: 2.5 + Math.random() * 3.5,
      vz: (Math.random() - 0.5) * 3.5,
      life: 1,
    });
  }
}

function spawnScorePopup(idx, label) {
  const pod = podiumNodes[idx];
  if (!pod) return;
  const proj = studio.projectToScreen(new THREE.Vector3(pod.basePos.x, 2.7, pod.basePos.z));
  const el = document.createElement('div');
  el.className = 'float-popup';
  el.textContent = label;
  el.style.left = `${proj.x}px`;
  el.style.top = `${proj.y}px`;
  popupsLayer.appendChild(el);
  gsap.to(el, { y: -44, opacity: 0, duration: 1.0, ease: 'power2.out', onComplete: () => el.remove() });
}

function moveCameraToMode(mode) {
  if (mode === 'wheel') {
    gsap.to(camera.position, { x: 0, y: 3.3, z: 3.85, duration: 0.9, ease: 'power3.inOut' });
    gsap.to(camTarget, { x: 0, y: 3.15, z: -3.25, duration: 0.9, ease: 'power3.inOut' });
  } else if (mode === 'quiz') {
    gsap.to(camera.position, { x: 0, y: 3.35, z: 8.6, duration: 0.75, ease: 'power2.out' });
    gsap.to(camTarget, { x: 0, y: 1.45, z: 0.2, duration: 0.75, ease: 'power2.out' });
  } else {
    gsap.to(camera.position, { x: 0, y: 4.2, z: 11.4, duration: 0.8, ease: 'power2.out' });
    gsap.to(camTarget, { x: 0, y: 1.8, z: -0.6, duration: 0.8, ease: 'power2.out' });
  }
}

// Quiz & Roulette Logic
let quizQueue = [];
let roundIdx = 0;
let streak = 1;
let roundRemaining = 12;
let roundTimerId = 0;
let revealTimeoutId = 0;
let roundLocked = false;
let wheelSpinning = false;

function renderSeats() {
  seatsGrid.innerHTML = PLAYERS.map(
    (p) => `<div class="seat-pill ${p.isHuman ? 'me' : ''}">${p.avatar} ${p.name}</div>`,
  ).join('');
}

function syncPodiumLights() {
  PLAYERS.forEach((p, idx) => {
    const pod = podiumNodes[idx];
    if (!pod) return;
    pod.buzzerMat.emissiveIntensity = p.picked !== null ? 2.1 : 0.45;
  });
}

function showView(name) {
  viewLobby.classList.toggle('hidden', name !== 'lobby');
  viewQuiz.classList.toggle('hidden', name !== 'quiz');
  viewResult.classList.toggle('hidden', name !== 'result');
}

function startQuiz() {
  clearInterval(roundTimerId);
  clearTimeout(revealTimeoutId);

  const filtered = selectedPack === 'all' ? QUESTION_BANK : QUESTION_BANK.filter((q) => q.pack === selectedPack);
  const pool = [...filtered];
  while (pool.length < 5) pool.push(...QUESTION_BANK);
  quizQueue = pool.slice(0, 5);
  roundIdx = 0;
  streak = 1;
  PLAYERS.forEach((p) => {
    p.score = 0;
    p.picked = null;
  });

  showView('quiz');
  moveCameraToMode('quiz');
  syncPodiumLights();
  sound.playClick();
  startRound();
}

function startRound() {
  clearInterval(roundTimerId);
  roundLocked = false;
  roundRemaining = 12.0;
  PLAYERS.forEach((p) => {
    p.picked = null;
  });
  syncPodiumLights();

  const item = quizQueue[roundIdx];
  roundLabelEl.textContent = `第 ${roundIdx + 1} / ${quizQueue.length} 题`;
  streakLabelEl.textContent = `🔥 连击 x${streak}`;
  timerTextEl.textContent = `${roundRemaining.toFixed(1)}s`;
  timerFillEl.style.width = '100%';
  questionTitleEl.textContent = item.q;
  revealBannerEl.classList.add('hidden');

  const keys = ['A', 'B', 'C', 'D'];
  optionsGridEl.innerHTML = item.options
    .map(
      (opt, idx) => `
    <button class="opt-btn" data-opt="${idx}">
      <span class="opt-key">${keys[idx]}</span>
      <span>${opt}</span>
    </button>
  `,
    )
    .join('');

  PLAYERS.forEach((p) => {
    if (p.isHuman) return;
    setTimeout(() => {
      if (roundLocked || p.picked !== null) return;
      p.picked = Math.random() < 0.65 ? item.answer : Math.floor(Math.random() * 4);
      syncPodiumLights();
    }, 1000 + Math.random() * 2200);
  });

  roundTimerId = setInterval(() => {
    roundRemaining -= 0.1;
    if (roundRemaining <= 0) {
      roundRemaining = 0;
      timerTextEl.textContent = '0.0s';
      timerFillEl.style.width = '0%';
      revealRound();
      return;
    }
    timerTextEl.textContent = `${roundRemaining.toFixed(1)}s`;
    timerFillEl.style.width = `${(roundRemaining / 12) * 100}%`;
  }, 100);
}

function selectOption(optIdx) {
  if (roundLocked) return;
  const me = PLAYERS[0];
  if (me.picked !== null) return;
  me.picked = optIdx;
  sound.playPop();

  optionsGridEl.querySelectorAll('.opt-btn').forEach((btn, idx) => {
    btn.classList.toggle('selected', idx === optIdx);
    btn.disabled = true;
  });
  syncPodiumLights();

  if (channel) channel.postMessage({ type: 'pick', tabId, roundIdx, optIdx });

  const item = quizQueue[roundIdx];
  PLAYERS.forEach((p) => {
    if (!p.isHuman && p.picked === null) {
      p.picked = Math.random() < 0.65 ? item.answer : Math.floor(Math.random() * 4);
    }
  });
  setTimeout(revealRound, 320);
}

function revealRound() {
  if (roundLocked) return;
  roundLocked = true;
  clearInterval(roundTimerId);

  const item = quizQueue[roundIdx];
  const speedBonus = Math.round(roundRemaining * 10);

  PLAYERS.forEach((p, idx) => {
    if (p.picked === item.answer) {
      const gained = (100 + speedBonus) * (p.isHuman ? streak : 1);
      p.score += gained;
      celebratePodium(idx);
      spawnScorePopup(idx, `+${gained}`);
    }
  });

  const meCorrect = PLAYERS[0].picked === item.answer;
  if (meCorrect) {
    streak += 1;
    sound.playCoin();
  } else {
    streak = 1;
    sound.playFail();
  }

  optionsGridEl.querySelectorAll('.opt-btn').forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === item.answer) btn.classList.add('correct');
    else if (PLAYERS[0].picked === idx) btn.classList.add('wrong');
  });

  revealBannerEl.textContent = `正确答案：${['A', 'B', 'C', 'D'][item.answer]} · ${item.options[item.answer]}（${
    meCorrect ? '你答对了！' : '未命中'
  }）`;
  revealBannerEl.classList.remove('hidden');

  revealTimeoutId = setTimeout(() => {
    roundIdx += 1;
    if (roundIdx >= quizQueue.length) finishParty();
    else startRound();
  }, 1250);
}

function finishParty() {
  showView('result');
  moveCameraToMode('wheel');
  const sorted = [...PLAYERS].sort((a, b) => b.score - a.score);
  leaderboardListEl.innerHTML = sorted
    .map(
      (p, i) => `
    <div class="lb-row ${i === 0 ? 'first' : ''}">
      <span>#${i + 1} ${p.avatar} ${p.name}</span>
      <strong>${p.score} 分</strong>
    </div>
  `,
    )
    .join('');
  const loser = sorted[sorted.length - 1];
  const me = PLAYERS.find((p) => p.id === 'me') || PLAYERS[0];
  const myRank = sorted.findIndex((p) => p.id === 'me') + 1;
  h5api.submitScore(me.score, { room: ROOM_CODE, rank: myRank, unit: '分' });
  h5api.reportEvent('quiz_finished', { score: me.score, rank: myRank, room: ROOM_CODE });
  dareResultEl.textContent = `垫底「${loser.name}」请接受 3D 惩罚大转盘！`;
  sound.playWin();
}

function spin3DWheel() {
  if (wheelSpinning) return;
  wheelSpinning = true;
  spinWheelBtn.disabled = true;
  dareResultEl.textContent = '3D 惩罚大转盘高速旋转中...';
  moveCameraToMode('wheel');

  const extraTurns = 6 * Math.PI * 2 + Math.random() * Math.PI * 2;
  const targetRot = wheelDisc.rotation.z + extraTurns;
  let lastPeg = -1;

  gsap.to(wheelDisc.rotation, {
    z: targetRot,
    duration: 3.4,
    ease: 'power4.out',
    onUpdate: () => {
      const pegStep = (Math.PI * 2) / 16;
      const curPeg = Math.floor(wheelDisc.rotation.z / pegStep);
      if (curPeg !== lastPeg) {
        lastPeg = curPeg;
        sound.playTick();
        gsap.fromTo(flapperGroup.rotation, { z: -0.35 }, { z: 0, duration: 0.12, overwrite: true });
      }
    },
    onComplete: () => {
      wheelSpinning = false;
      spinWheelBtn.disabled = false;
      // Pick the exact slice whose rotated center vector has the highest Y (12 o'clock pointer!)
      let bestIdx = 0;
      let bestY = -Infinity;
      sliceMidAngles.forEach((mid, i) => {
        const yScore = Math.sin(mid + wheelDisc.rotation.z);
        if (yScore > bestY) {
          bestY = yScore;
          bestIdx = i;
        }
      });
      const picked = DARE_SLICES[bestIdx];
      dareResultEl.textContent = `🎯 转盘停在 #${bestIdx + 1}：【${picked.label}】`;
      h5api.reportEvent('wheel_result', { dare: picked.label, slice: bestIdx + 1 });
      sound.playWin();
      for (let i = 0; i < 4; i += 1) celebratePodium(i);
    },
  });
}

// UI Listeners
document.getElementById('pack-pills').addEventListener('click', (e) => {
  const btn = e.target.closest('.pack-chip');
  if (!btn) return;
  selectedPack = btn.dataset.pack;
  document.querySelectorAll('.pack-chip').forEach((c) => c.classList.toggle('active', c === btn));
  sound.playClick();
});

optionsGridEl.addEventListener('click', (e) => {
  const btn = e.target.closest('.opt-btn');
  if (!btn) return;
  selectOption(Number(btn.dataset.opt));
});

window.addEventListener('keydown', (e) => {
  if (viewQuiz.classList.contains('hidden')) return;
  const idx = ['1', '2', '3', '4'].indexOf(e.key);
  if (idx !== -1) selectOption(idx);
});

document.getElementById('btn-start-quiz').addEventListener('click', startQuiz);
document.getElementById('btn-open-wheel-direct').addEventListener('click', () => {
  showView('result');
  moveCameraToMode('wheel');
  const sorted = [...PLAYERS].sort((a, b) => b.score - a.score);
  leaderboardListEl.innerHTML = sorted
    .map((p, i) => `<div class="lb-row"><span>#${i + 1} ${p.avatar} ${p.name}</span><strong>${p.score} 分</strong></div>`)
    .join('');
  dareResultEl.textContent = '已切换 3D 惩罚转盘，点击下方按钮立即旋转！';
  sound.playClick();
});

spinWheelBtn.addEventListener('click', spin3DWheel);
document.getElementById('btn-play-again').addEventListener('click', startQuiz);
document.getElementById('btn-back-lobby').addEventListener('click', () => {
  clearInterval(roundTimerId);
  clearTimeout(revealTimeoutId);
  showView('lobby');
  moveCameraToMode('lobby');
  sound.playClick();
});

document.getElementById('btn-copy-room').addEventListener('click', async () => {
  const url = `${window.location.origin}${window.location.pathname}?room=${ROOM_CODE}`;
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    // ignore
  }
  sound.playCoin();
  h5api.share({ title: '微醺派对 3D · 演播厅', desc: `房间号 ${ROOM_CODE}`, url });
  showToast(`房间链接已复制（${ROOM_CODE}）！`);
});

if (channel) {
  channel.postMessage({ type: 'join', tabId, room: ROOM_CODE });
  channel.onmessage = (ev) => {
    if (ev.data?.type === 'join' && ev.data.tabId !== tabId) {
      showToast(`新玩家 [${ev.data.tabId}] 已加入同房频道 ${ROOM_CODE}`);
    }
  };
}

// 3D Animation Loop
let lastFrame = performance.now();
function animate(now) {
  const dtSec = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  const t = now * 0.001;

  podiumNodes.forEach((pod, idx) => {
    pod.avatar.rotation.y += dtSec * 0.9;
    if (!gsap.isTweening(pod.avatar.position)) {
      pod.avatar.position.y = 2.05 + Math.sin(t * 2 + idx) * 0.06;
    }
  });

  for (let i = confettiSparks.length - 1; i >= 0; i -= 1) {
    const s = confettiSparks[i];
    s.mesh.position.x += s.vx * dtSec;
    s.mesh.position.y += s.vy * dtSec;
    s.mesh.position.z += s.vz * dtSec;
    s.vy -= 8.5 * dtSec;
    s.life -= dtSec * 1.4;
    s.mesh.scale.setScalar(Math.max(0.01, s.life));
    if (s.life <= 0) {
      scene.remove(s.mesh);
      confettiSparks.splice(i, 1);
    }
  }

  camera.lookAt(camTarget);
  studio.render();
  requestAnimationFrame(animate);
}

renderSeats();
requestAnimationFrame(animate);
