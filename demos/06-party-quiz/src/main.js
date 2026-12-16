import Phaser from 'phaser';
import { mountPerfHud } from '../../../shared/perf-hud.js';
import { sound } from '../../../shared/sound.js';
import { QUESTION_BANK, DARE_SLICES } from './questions.js';

mountPerfHud({ engineLabel: 'Phaser 3 · Party Stage' });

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
const viewLobby = document.getElementById('view-lobby');
const viewQuiz = document.getElementById('view-quiz');
const viewResult = document.getElementById('view-result');
const seatsGrid = document.getElementById('seats-grid');
const topicPackSelect = document.getElementById('topic-pack');
const roundLabelEl = document.getElementById('round-label');
const streakLabelEl = document.getElementById('streak-label');
const timerTextEl = document.getElementById('quiz-timer-text');
const questionTitleEl = document.getElementById('question-title');
const optionsGridEl = document.getElementById('options-grid');
const revealBannerEl = document.getElementById('reveal-banner');
const leaderboardListEl = document.getElementById('leaderboard-list');
const dareResultEl = document.getElementById('dare-result');
const spinWheelBtn = document.getElementById('btn-spin-wheel');
const toastEl = document.getElementById('toast');

let toastTimer = 0;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
}

// Phaser 3 Stage Scene (handles Podium Stage + Spinning Penalty Wheel + Spark Particles)
class PartyStageScene extends Phaser.Scene {
  constructor() {
    super('PartyStage');
    this.mode = 'stage';
    this.podiums = [];
    this.wheelGroup = null;
    this.wheelAngle = 0;
    this.wheelSpinning = false;
    this.emitter = null;
    this.countdownBar = null;
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;

    // Generate runtime spark particle texture (Phaser 3.60+ compatible)
    const g = this.make.graphics({ add: false });
    g.fillStyle(0xffffff, 1);
    g.fillCircle(5, 5, 5);
    g.generateTexture('spark', 10, 10);
    g.destroy();

    this.emitter = this.add.particles(0, 0, 'spark', {
      speed: { min: 90, max: 240 },
      scale: { start: 1, end: 0 },
      lifespan: 650,
      tint: [0xfacc15, 0x2dd4bf, 0xfb7185, 0xa78bfa],
      emitting: false,
    });
    this.emitter.setDepth(30);

    // Stage floor glow
    this.add.ellipse(w / 2, h - 22, w * 0.86, 56, 0x3b286e, 0.45);

    // Countdown bar at top of stage
    this.add.rectangle(w / 2, 16, w * 0.72, 8, 0x271d45).setOrigin(0.5);
    this.countdownBar = this.add.rectangle(w / 2 - (w * 0.72) / 2, 16, w * 0.72, 8, 0xfacc15).setOrigin(0, 0.5);

    // Build 4 Podiums
    this.stageGroup = this.add.container(0, 0);
    const spacing = w / 5;
    PLAYERS.forEach((p, idx) => {
      const px = spacing * (idx + 1);
      const py = h - 42;
      const box = this.add.container(px, py);

      const pedestal = this.add.rectangle(0, -28, 108, 66, 0x271d45).setStrokeStyle(2, p.color);
      const badge = this.add.circle(0, -86, 28, p.color, 0.22).setStrokeStyle(2, p.color);
      const avatarTxt = this.add.text(0, -88, p.avatar, { fontSize: '28px' }).setOrigin(0.5);
      const nameTxt = this.add
        .text(0, -40, p.name, { fontSize: '13px', fontFamily: 'sans-serif', color: '#f8fafc', fontStyle: 'bold' })
        .setOrigin(0.5);
      const scoreTxt = this.add
        .text(0, -16, '0 分', { fontSize: '15px', fontFamily: 'sans-serif', color: '#facc15', fontStyle: 'bold' })
        .setOrigin(0.5);
      const statusTxt = this.add
        .text(0, -126, '', { fontSize: '12px', fontFamily: 'sans-serif', color: '#2dd4bf', fontStyle: 'bold' })
        .setOrigin(0.5);

      box.add([pedestal, badge, avatarTxt, nameTxt, scoreTxt, statusTxt]);
      this.stageGroup.add(box);
      this.podiums.push({ container: box, scoreTxt, statusTxt, baseY: py });
    });

    // Build 8-slice Penalty Roulette Wheel (hidden until result/wheel mode)
    this.wheelRoot = this.add.container(w / 2, h / 2 + 6);
    this.wheelGroup = this.add.container(0, 0);
    const radius = 114;
    const sliceAngle = (Math.PI * 2) / DARE_SLICES.length;

    const wheelGfx = this.add.graphics();
    DARE_SLICES.forEach((sl, i) => {
      const a0 = i * sliceAngle - Math.PI / 2;
      const a1 = a0 + sliceAngle;
      wheelGfx.fillStyle(sl.color, 0.92);
      wheelGfx.slice(0, 0, radius, a0, a1, false);
      wheelGfx.fillPath();
      wheelGfx.lineStyle(2, 0x18122b, 1);
      wheelGfx.slice(0, 0, radius, a0, a1, false);
      wheelGfx.strokePath();

      const mid = (a0 + a1) / 2;
      const label = this.add
        .text(Math.cos(mid) * (radius * 0.62), Math.sin(mid) * (radius * 0.62), `${i + 1}`, {
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#18122b',
        })
        .setOrigin(0.5);
      this.wheelGroup.add(label);
    });
    this.wheelGroup.addAt(wheelGfx, 0);

    const centerHub = this.add.circle(0, 0, 22, 0x18122b).setStrokeStyle(3, 0xfacc15);
    const pointer = this.add.triangle(0, -radius - 8, -10, -10, 10, -10, 0, 10, 0xfacc15);
    this.wheelRoot.add([this.wheelGroup, centerHub, pointer]);
    this.wheelRoot.setVisible(false);
  }

  setMode(mode) {
    this.mode = mode;
    const isWheel = mode === 'wheel';
    this.stageGroup.setVisible(!isWheel);
    this.countdownBar.setVisible(mode === 'quiz');
    this.wheelRoot.setVisible(isWheel);
  }

  updateCountdown(ratio) {
    if (!this.countdownBar) return;
    const maxW = this.scale.width * 0.72;
    this.countdownBar.width = Math.max(0, maxW * ratio);
    this.countdownBar.fillColor = ratio < 0.3 ? 0xfb7185 : 0xfacc15;
  }

  syncPodiums() {
    PLAYERS.forEach((p, idx) => {
      const pod = this.podiums[idx];
      if (!pod) return;
      pod.scoreTxt.setText(`${p.score} 分`);
      pod.statusTxt.setText(p.picked !== null ? '✓ 已锁定' : '');
    });
  }

  celebrate(playerIdx) {
    const pod = this.podiums[playerIdx];
    if (!pod) return;
    this.tweens.add({
      targets: pod.container,
      y: pod.baseY - 14,
      duration: 130,
      yoyo: true,
    });
    this.emitter.setPosition(pod.container.x, pod.baseY - 90);
    this.emitter.explode(18);
  }

  spinWheel(onDone) {
    if (this.wheelSpinning) return;
    this.setMode('wheel');
    this.wheelSpinning = true;
    const targetTurns = 5 * Math.PI * 2 + Math.random() * Math.PI * 2;
    const startRot = this.wheelGroup.rotation;
    const endRot = startRot + targetTurns;
    let lastSlice = -1;

    this.tweens.add({
      targets: this.wheelGroup,
      rotation: endRot,
      duration: 3200,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        const sliceStep = (Math.PI * 2) / DARE_SLICES.length;
        const norm = ((this.wheelGroup.rotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const curSlice = Math.floor(norm / sliceStep);
        if (curSlice !== lastSlice) {
          lastSlice = curSlice;
          sound.playTick();
        }
      },
      onComplete: () => {
        this.wheelSpinning = false;
        const sliceStep = (Math.PI * 2) / DARE_SLICES.length;
        const norm = ((this.wheelGroup.rotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const rawIdx = Math.floor(((Math.PI * 2 - norm) % (Math.PI * 2)) / sliceStep) % DARE_SLICES.length;
        const picked = DARE_SLICES[rawIdx];
        this.emitter.setPosition(this.scale.width / 2, this.scale.height / 2);
        this.emitter.explode(26);
        sound.playWin();
        onDone(picked, rawIdx + 1);
      },
    });
  }
}

const phaserContainer = document.getElementById('phaser-container');
const stageScene = new PartyStageScene();
new Phaser.Game({
  type: Phaser.AUTO,
  parent: phaserContainer,
  width: 940,
  height: 310,
  backgroundColor: '#120d21',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [stageScene],
});

// Quiz State Machine
let quizQueue = [];
let roundIdx = 0;
let streak = 1;
let roundRemaining = 12;
let roundTimerId = 0;
let revealTimeoutId = 0;
let roundLocked = false;

function renderSeats() {
  seatsGrid.innerHTML = PLAYERS.map(
    (p) => `
    <div class="seat-card ${p.isHuman ? 'me' : ''}">
      <span class="seat-avatar">${p.avatar}</span>
      <div>
        <div class="seat-name">${p.name}</div>
        <div class="seat-role">${p.isHuman ? '在线玩家' : '智能牌友'}</div>
      </div>
    </div>
  `,
  ).join('');
}

function showView(name) {
  viewLobby.classList.toggle('hidden', name !== 'lobby');
  viewQuiz.classList.toggle('hidden', name !== 'quiz');
  viewResult.classList.toggle('hidden', name !== 'result');
}

function startQuiz() {
  clearInterval(roundTimerId);
  clearTimeout(revealTimeoutId);

  const pack = topicPackSelect.value;
  const filtered = pack === 'all' ? QUESTION_BANK : QUESTION_BANK.filter((q) => q.pack === pack);
  const pool = [...filtered];
  while (pool.length < 5) {
    pool.push(...QUESTION_BANK);
  }
  quizQueue = pool.slice(0, 5);
  roundIdx = 0;
  streak = 1;
  PLAYERS.forEach((p) => {
    p.score = 0;
    p.picked = null;
  });

  showView('quiz');
  stageScene.setMode('quiz');
  stageScene.syncPodiums();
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
  stageScene.syncPodiums();

  const item = quizQueue[roundIdx];
  roundLabelEl.textContent = `第 ${roundIdx + 1} / ${quizQueue.length} 题`;
  streakLabelEl.textContent = `🔥 连击 x${streak}`;
  timerTextEl.textContent = `${roundRemaining.toFixed(1)}s`;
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

  // Schedule AI picks
  PLAYERS.forEach((p) => {
    if (p.isHuman) return;
    const delay = 1100 + Math.random() * 2400;
    setTimeout(() => {
      if (roundLocked || p.picked !== null) return;
      p.picked = Math.random() < 0.65 ? item.answer : Math.floor(Math.random() * 4);
      stageScene.syncPodiums();
    }, delay);
  });

  roundTimerId = setInterval(() => {
    roundRemaining -= 0.1;
    if (roundRemaining <= 0) {
      roundRemaining = 0;
      timerTextEl.textContent = '0.0s';
      stageScene.updateCountdown(0);
      revealRound();
      return;
    }
    timerTextEl.textContent = `${roundRemaining.toFixed(1)}s`;
    stageScene.updateCountdown(roundRemaining / 12.0);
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
  stageScene.syncPodiums();

  if (channel) {
    channel.postMessage({ type: 'pick', tabId, roundIdx, optIdx });
  }

  // Fill remaining AI quickly and reveal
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
      const mult = p.isHuman ? streak : 1;
      p.score += (100 + speedBonus) * mult;
      stageScene.celebrate(idx);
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

  stageScene.syncPodiums();
  revealBannerEl.textContent = `正确答案：${['A', 'B', 'C', 'D'][item.answer]} · ${item.options[item.answer]}（${
    meCorrect ? '你答对了！' : '未命中，继续加油'
  }）`;
  revealBannerEl.classList.remove('hidden');

  revealTimeoutId = setTimeout(() => {
    roundIdx += 1;
    if (roundIdx >= quizQueue.length) {
      finishParty();
    } else {
      startRound();
    }
  }, 1250);
}

function finishParty() {
  showView('result');
  stageScene.setMode('wheel');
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
  dareResultEl.textContent = `本局垫底「${loser.name}」请接受惩罚大转盘！`;
  sound.playWin();
}

// Event Listeners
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
  const sorted = [...PLAYERS].sort((a, b) => b.score - a.score);
  leaderboardListEl.innerHTML = sorted
    .map((p, i) => `<div class="lb-row"><span>#${i + 1} ${p.avatar} ${p.name}</span><strong>${p.score} 分</strong></div>`)
    .join('');
  stageScene.setMode('wheel');
  dareResultEl.textContent = '已切换至惩罚转盘预览，点击「启动惩罚大转盘」测试物理减速！';
  sound.playClick();
});

spinWheelBtn.addEventListener('click', () => {
  spinWheelBtn.disabled = true;
  dareResultEl.textContent = '转盘高速旋转中...';
  stageScene.spinWheel((slice, num) => {
    spinWheelBtn.disabled = false;
    dareResultEl.textContent = `🎯 转盘停在 #${num}：【${slice.label}】`;
  });
});

document.getElementById('btn-play-again').addEventListener('click', startQuiz);
document.getElementById('btn-back-lobby').addEventListener('click', () => {
  clearInterval(roundTimerId);
  clearTimeout(revealTimeoutId);
  showView('lobby');
  stageScene.setMode('stage');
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
  showToast(`房间链接已复制（${ROOM_CODE}），在另一标签页打开可同步联机！`);
});

if (channel) {
  channel.postMessage({ type: 'join', tabId, room: ROOM_CODE });
  channel.onmessage = (ev) => {
    if (ev.data?.type === 'join' && ev.data.tabId !== tabId) {
      showToast(`新玩家 [${ev.data.tabId}] 已加入同房频道 ${ROOM_CODE}`);
    }
  };
}

renderSeats();
