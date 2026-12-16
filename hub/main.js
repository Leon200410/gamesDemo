const DEMOS = [
  {
    id: '01-match-merge',
    key: '1',
    genre: '消除、合成',
    title: '午夜特调 · 合成大师',
    benchmark: '对标：《合成大西瓜》物理合成',
    engine: 'Matter.js + HiDPI Canvas 2D',
    shareHook: '卡关求助消球 / 分数挑战卡',
    desc: '9 阶鸡尾酒特调球体实时物理碰撞、连击粒子爆发、溢出警戒线判定，以及图鉴解锁与好友消球助力。',
    href: './demos/01-match-merge/index.html',
  },
  {
    id: '02-idle-raising',
    key: '2',
    genre: '放置、养成',
    title: '星穹艺廊 · 经纪人养成',
    benchmark: '对标：放置养成 / 舞台互动',
    engine: 'PixiJS v8 (WebGL2 2D)',
    shareHook: '互赠体力 / 晒养成进度 / 8h 离线收益',
    desc: 'WebGL2 渲染可互动舞台与呼吸立绘、点击飘心反馈、4 条养成升级线、好感度境界突破与离线收益模拟弹窗。',
    href: './demos/02-idle-raising/index.html',
  },
  {
    id: '03-card-battle',
    key: '3',
    genre: '卡牌、对战',
    title: '暗夜牌局 · 霓虹对决',
    benchmark: '对标：《杀戮尖塔》/ 回合策略',
    engine: 'Canvas 2D VFX + CSS 3D Foil',
    shareHook: '约战房间链接 / 2v2 协战大招',
    desc: '12 张策略手牌 3D 全息透视悬浮、出牌实时粒子弹道与受击震动、Boss 意图预告与 2v2 协战伙伴切换。',
    href: './demos/03-card-battle/index.html',
  },
  {
    id: '04-interactive-story',
    key: '4',
    genre: '互动剧情',
    title: '午夜列车 404',
    benchmark: '对标：《隐形守护者》/ 分支剧场',
    engine: 'Raw WebGL2 GLSL Shader',
    shareHook: '晒结局明信片 / 助力解锁隐藏线索',
    desc: '原生 WebGL2 车窗雨滴与都市霓虹散景着色器、10 秒限时抉择、理智/心动双数值追踪、剧情树与 4 个分支结局。',
    href: './demos/04-interactive-story/index.html',
  },
  {
    id: '05-sim-tycoon',
    key: '5',
    genre: '模拟经营',
    title: '微醺天台 3D',
    benchmark: '对标：《开罗》/ 3D 沙盘经营',
    engine: 'Three.js (WebGL 3D 俯视角)',
    shareHook: '互访好友 3D 天台 / 团队共建进度',
    desc: '6×6 三维天台网格建造与升级、设施联动加成、3D 小人自动漫游、日落/午夜光影切换与好友天台互访点赞。',
    href: './demos/05-sim-tycoon/index.html',
  },
  {
    id: '06-party-quiz',
    key: '6',
    genre: '派对、答题',
    title: '微醺派对 · 限时竞答',
    benchmark: '对标：多人派对问答 + 惩罚转盘',
    engine: 'Phaser 3 + BroadcastChannel',
    shareHook: '开房间拉人 / 8 格惩罚大转盘',
    desc: 'Phaser 3 四人舞台抢答演出、支持多标签页实时房间联机、AI 牌友对战、以及 8 格物理减速惩罚大转盘。',
    href: './demos/06-party-quiz/index.html',
  },
];

function renderCards() {
  const grid = document.getElementById('demo-grid');
  grid.innerHTML = DEMOS.map(
    (d) => `
    <article class="demo-card">
      <div class="card-top">
        <span class="genre-pill">${d.genre}</span>
        <span class="index-num">[${d.key}] ${d.id}</span>
      </div>
      <h3 class="card-title">${d.title}</h3>
      <div class="card-benchmark">${d.benchmark}</div>
      <p class="card-desc">${d.desc}</p>
      <div class="meta-rows">
        <div class="meta-row">
          <span class="meta-key">技术引擎</span>
          <span class="meta-val">${d.engine}</span>
        </div>
        <div class="meta-row">
          <span class="meta-key">分享裂变点</span>
          <span class="meta-val">${d.shareHook}</span>
        </div>
      </div>
      <div class="card-footer">
        <span class="path-code">demos/${d.id}</span>
        <a class="launch-btn" href="${d.href}">进入试玩 →</a>
      </div>
    </article>
  `,
  ).join('');
}

function detectCapabilities() {
  const webglEl = document.getElementById('cap-webgl2');
  const canvasEl = document.getElementById('cap-canvas2d');
  const audioEl = document.getElementById('cap-audio');
  const fpsEl = document.getElementById('cap-fps');

  const webglCanvas = document.createElement('canvas');
  const gl2 = webglCanvas.getContext('webgl2');
  if (gl2) {
    webglEl.textContent = '支持 (可用)';
  } else {
    webglEl.textContent = '不支持';
    webglEl.classList.add('off');
  }

  const canvas2d = document.createElement('canvas');
  const ctx2d = canvas2d.getContext('2d');
  if (ctx2d) {
    canvasEl.textContent = '支持 (HiDPI)';
  } else {
    canvasEl.textContent = '不支持';
    canvasEl.classList.add('off');
  }

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (AudioCtx) {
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
      const fps = Math.round((frames * 1000) / elapsed);
      fpsEl.textContent = `${fps} FPS`;
      frames = 0;
      last = now;
    }
    requestAnimationFrame(measure);
  }
  requestAnimationFrame(measure);
}

function bindShortcuts() {
  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    const match = DEMOS.find((d) => d.key === e.key);
    if (match) {
      window.location.href = match.href;
    }
  });
}

renderCards();
detectCapabilities();
bindShortcuts();
