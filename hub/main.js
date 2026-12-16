import * as THREE from 'three';
import { createThreeStudio } from '../shared/three-studio.js';
import coverMerge from '../shared/art/cover-merge.jpg';
import lunaIdol from '../shared/art/luna-idol.jpg';
import victoriaBoss from '../shared/art/victoria-boss.jpg';
import storySuwan from '../shared/art/story-suwan.jpg';
import coverTycoon from '../shared/art/cover-tycoon.jpg';
import coverParty from '../shared/art/cover-party.jpg';

const DEMOS = [
  {
    id: '01-match-merge',
    key: '1',
    genre: '消除 · 物理合成',
    title: '午夜特调 3D · 水晶酒槽',
    engine: 'Three.js PBR + Matter.js',
    shareHook: '消球助力 / 分数挑战卡',
    cover: coverMerge,
    desc: '3D 玻璃黄铜展示槽、9 阶高透物理水晶酒球、碎晶爆发与冲击波特效。',
    href: './demos/01-match-merge/index.html',
  },
  {
    id: '02-idle-raising',
    key: '2',
    genre: '放置 · 舞台养成',
    title: '星穹艺廊 3D · 歌姬舞台',
    engine: 'Three.js PBR + Bloom + GSAP',
    shareHook: '互赠体力 / 8h 离线收益',
    cover: lunaIdol,
    desc: '可旋转 3D 大理石聚光灯舞台、实体化升级舞美道具、4 阶段境界突破。',
    href: './demos/02-idle-raising/index.html',
  },
  {
    id: '03-card-battle',
    key: '3',
    genre: '卡牌 · 策略对决',
    title: '暗夜牌局 3D · 红桃女爵',
    engine: 'Three.js 3D 牌桌 + 弧形牌扇',
    shareHook: '2v2 协战 / 约战链接',
    cover: victoriaBoss,
    desc: '3D 丝绒赌桌与悬浮能量水晶、Boss 圣碑、塔罗全息手牌与 3D 弹道斩击特效。',
    href: './demos/03-card-battle/index.html',
  },
  {
    id: '04-interactive-story',
    key: '4',
    genre: '互动剧情 · 悬疑',
    title: '午夜列车 404 · 剧场版',
    engine: 'WebGL2 雨夜视差 Shader',
    shareHook: '结局明信片 / 助力解锁线索',
    cover: storySuwan,
    desc: 'GPU 车窗雨滴与霓虹散景视差着色器、精品立绘演出、10 秒抉择与 4 结局。',
    href: './demos/04-interactive-story/index.html',
  },
  {
    id: '05-sim-tycoon',
    key: '5',
    genre: '模拟经营 · 3D沙盘',
    title: '微醺天台 3D · 露台庄园',
    engine: 'Three.js PBR + 昼夜光影',
    shareHook: '互访好友天台 / 团队共建',
    cover: coverTycoon,
    desc: '6×6 建筑级 3D 露台沙盘、吊灯与玻璃护栏、3D 宾客漫游与好友天台互访。',
    href: './demos/05-sim-tycoon/index.html',
  },
  {
    id: '06-party-quiz',
    key: '6',
    genre: '派对 · 答题转盘',
    title: '微醺派对 3D · 演播厅',
    engine: 'Three.js 演播厅 + 3D 转盘',
    shareHook: '开房拉人 / 3D 惩罚转盘',
    cover: coverParty,
    desc: '3D 灯光演播厅、4 座发光抢答席位、物理阻尼 3D 惩罚大转盘与多标签同房同步。',
    href: './demos/06-party-quiz/index.html',
  },
];

// Ambient 3D Obsidian & Floating Gold-Crystal Backdrop
function initHubBackdrop() {
  const container = document.getElementById('hub-bg');
  const studio = createThreeStudio(container, {
    background: 0x06080f,
    fogColor: 0x06080f,
    fogDensity: 0.035,
    fov: 45,
    cameraPos: [0, 1.5, 14],
    bloomStrength: 0.42,
    bloomThreshold: 0.78,
    enableShadows: false,
  });

  const { scene, camera } = studio;
  const pLight1 = new THREE.PointLight(0xf59e0b, 3.2, 26);
  pLight1.position.set(-5, 4, 6);
  const pLight2 = new THREE.PointLight(0x38bdf8, 2.4, 24);
  pLight2.position.set(6, -3, 5);
  scene.add(pLight1, pLight2);

  const prisms = [];
  const geo = new THREE.OctahedronGeometry(0.45, 0);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.9,
    roughness: 0.18,
    emissive: 0x78350f,
    emissiveIntensity: 0.6,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.8,
    roughness: 0.2,
    emissive: 0x0369a1,
    emissiveIntensity: 0.5,
  });

  for (let i = 0; i < 22; i += 1) {
    const m = new THREE.Mesh(geo, i % 3 === 0 ? cyanMat : goldMat);
    m.position.set((Math.random() - 0.5) * 22, (Math.random() - 0.5) * 12, -2 - Math.random() * 10);
    m.scale.setScalar(0.4 + Math.random() * 0.9);
    scene.add(m);
    prisms.push({
      mesh: m,
      baseY: m.position.y,
      speed: 0.3 + Math.random() * 0.5,
      phase: Math.random() * 6.28,
    });
  }

  let targetX = 0;
  let targetY = 1.5;
  window.addEventListener('pointermove', (e) => {
    targetX = ((e.clientX / window.innerWidth) - 0.5) * 1.4;
    targetY = 1.5 - ((e.clientY / window.innerHeight) - 0.5) * 0.8;
  });

  function loop(now) {
    const t = now * 0.001;
    camera.position.x += (targetX - camera.position.x) * 0.04;
    camera.position.y += (targetY - camera.position.y) * 0.04;
    camera.lookAt(0, 0, -4);

    for (const p of prisms) {
      p.mesh.rotation.x = t * p.speed;
      p.mesh.rotation.y = t * p.speed * 0.8;
      p.mesh.position.y = p.baseY + Math.sin(t + p.phase) * 0.35;
    }

    studio.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

function renderCards() {
  const grid = document.getElementById('demo-grid');
  grid.innerHTML = DEMOS.map(
    (d) => `
    <article class="game-card" data-href="${d.href}">
      <div class="cover-wrap">
        <img src="${d.cover}" alt="${d.title}" loading="eager" />
        <div class="cover-grad"></div>
        <div class="cover-top-badges">
          <span class="genre-tag">${d.genre}</span>
          <span class="key-badge">[${d.key}]</span>
        </div>
      </div>
      <div class="card-body">
        <h3 class="card-title">${d.title}</h3>
        <p class="card-desc">${d.desc}</p>
        <div class="tech-line">
          <span>3D 引擎</span>
          <strong>${d.engine}</strong>
        </div>
        <div class="card-foot">
          <span class="share-chip">🔗 ${d.shareHook}</span>
          <a class="play-btn" href="${d.href}">立即游玩 ▶</a>
        </div>
      </div>
    </article>
  `,
  ).join('');

  grid.querySelectorAll('.game-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--rx', `${((0.5 - py) * 7).toFixed(2)}deg`);
      card.style.setProperty('--ry', `${((px - 0.5) * 8).toFixed(2)}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });
}

function detectCapabilities() {
  const webglEl = document.getElementById('cap-webgl2');
  const canvasEl = document.getElementById('cap-canvas2d');
  const audioEl = document.getElementById('cap-audio');
  const fpsEl = document.getElementById('cap-fps');

  const webglCanvas = document.createElement('canvas');
  if (webglCanvas.getContext('webgl2')) {
    webglEl.textContent = '支持 (可用)';
  } else {
    webglEl.textContent = '不支持';
    webglEl.classList.add('off');
  }

  const canvas2d = document.createElement('canvas');
  if (canvas2d.getContext('2d')) {
    canvasEl.textContent = '支持 (HiDPI)';
  } else {
    canvasEl.textContent = '不支持';
    canvasEl.classList.add('off');
  }

  if (window.AudioContext || window.webkitAudioContext) {
    audioEl.textContent = '支持 (可用)';
  } else {
    audioEl.textContent = '受限';
    audioEl.classList.add('off');
  }

  let frames = 0;
  let last = performance.now();
  function measure(now) {
    frames += 1;
    const elapsed = now - last;
    if (elapsed >= 500) {
      fpsEl.textContent = `${Math.round((frames * 1000) / elapsed)} FPS`;
      frames = 0;
      last = now;
    }
    requestAnimationFrame(measure);
  }
  requestAnimationFrame(measure);
}

const benchModal = document.getElementById('bench-modal');
document.getElementById('btn-open-bench').addEventListener('click', () => benchModal.classList.remove('hidden'));
document.getElementById('btn-close-bench').addEventListener('click', () => benchModal.classList.add('hidden'));
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') benchModal.classList.add('hidden');
  if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  const match = DEMOS.find((d) => d.key === e.key);
  if (match) window.location.href = match.href;
});

initHubBackdrop();
renderCards();
detectCapabilities();
