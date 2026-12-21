import { mountPerfHud } from '../../../shared/perf-hud.js';
import { sound } from '../../../shared/sound.js';
import { h5api } from '../../../shared/platform-sdk.js';
import { createMoodRenderer } from './shader.js';
import { STORY_NODES, renderPortraitSVG } from './story.js';

const bgRenderer = createMoodRenderer(document.getElementById('bg-shader'));
mountPerfHud({ engineLabel: bgRenderer.mode });

const SAVE_META_KEY = 'gamesDemo_story_meta_v1';

const sanityEl = document.getElementById('stat-sanity');
const affectionEl = document.getElementById('stat-affection');
const clueChipEl = document.getElementById('clue-chip');
const endingCountEl = document.getElementById('ending-count');
const portraitWrap = document.getElementById('portrait-wrap');
const speakerNameEl = document.getElementById('speaker-name');
const chapterTagEl = document.getElementById('chapter-tag');
const dialogueBox = document.getElementById('dialogue-box');
const dialogueTextEl = document.getElementById('dialogue-text');
const timerWrap = document.getElementById('timer-wrap');
const timerSecEl = document.getElementById('timer-sec');
const timerFillEl = document.getElementById('timer-fill');
const choicesBox = document.getElementById('choices-box');
const advanceHintEl = document.getElementById('advance-hint');
const autoBtn = document.getElementById('btn-auto');
const boostClueBtn = document.getElementById('btn-boost-clue');
const historyListEl = document.getElementById('history-list');
const treeGridEl = document.getElementById('tree-grid');
const postcardTitleEl = document.getElementById('postcard-title');
const postcardSummaryEl = document.getElementById('postcard-summary');
const postcardStatsEl = document.getElementById('postcard-stats');
const toastEl = document.getElementById('toast');

function loadMeta() {
  try {
    const raw = localStorage.getItem(SAVE_META_KEY);
    if (!raw) return { visited: ['start'], endings: [] };
    return JSON.parse(raw);
  } catch {
    return { visited: ['start'], endings: [] };
  }
}

let meta = loadMeta();
let state = null;
let typeTimer = 0;
let choiceTimerId = 0;
let autoTimerId = 0;
let autoPlay = false;
let toastTimer = 0;

function saveMeta() {
  try {
    localStorage.setItem(SAVE_META_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
}

function clearTimers() {
  clearInterval(typeTimer);
  clearInterval(choiceTimerId);
  clearTimeout(autoTimerId);
}

function startStory() {
  clearTimers();
  state = {
    nodeId: 'start',
    sanity: 70,
    affection: 30,
    hasClue: false,
    typing: false,
    fullText: '',
    history: [],
  };
  enterNode('start');
}

function updateStatsUI() {
  sanityEl.textContent = String(state.sanity);
  affectionEl.textContent = String(state.affection);
  if (state.hasClue) {
    clueChipEl.textContent = '🔑 隐藏线索：已解锁';
    clueChipEl.classList.add('unlocked');
    boostClueBtn.disabled = true;
    boostClueBtn.textContent = '隐藏线索已就绪 ✓';
  } else {
    clueChipEl.textContent = '🔑 隐藏线索：未解锁';
    clueChipEl.classList.remove('unlocked');
    boostClueBtn.disabled = false;
    boostClueBtn.textContent = '助力解锁隐藏线索';
  }
  endingCountEl.textContent = String(meta.endings.length);
}

function enterNode(nodeId) {
  clearTimers();
  const node = STORY_NODES[nodeId];
  if (!node) return;
  state.nodeId = nodeId;

  if (!meta.visited.includes(nodeId)) {
    meta.visited.push(nodeId);
  }
  if (node.isEnding && !meta.endings.includes(nodeId)) {
    meta.endings.push(nodeId);
    sound.playWin();
  }
  saveMeta();
  if (node.isEnding) {
    const exploreScore = meta.endings.length * 250 + state.sanity + state.affection;
    h5api.saveCloudData(meta, { force: true });
    h5api.submitScore(exploreScore, {
      endings: `${meta.endings.length}/4`,
      ending: node.endingTitle,
      unit: '探索分',
    });
    h5api.reportEvent('ending_unlocked', {
      endingId: nodeId,
      title: node.endingTitle,
      total: meta.endings.length,
    });
  }

  bgRenderer.setMood(node.mood || 'calm');
  portraitWrap.innerHTML = renderPortraitSVG(node.speakerId, node.expression);
  speakerNameEl.textContent = node.speaker;
  chapterTagEl.textContent = node.chapter;
  choicesBox.innerHTML = '';
  timerWrap.classList.add('hidden');
  advanceHintEl.classList.add('hidden');

  state.history.push({ speaker: node.speaker, text: node.text });
  updateStatsUI();

  // Typewriter effect
  state.fullText = node.text;
  state.typing = true;
  dialogueTextEl.textContent = '';
  let idx = 0;

  typeTimer = setInterval(() => {
    idx += 1;
    dialogueTextEl.textContent = state.fullText.slice(0, idx);
    if (idx >= state.fullText.length) {
      finishTyping(node);
    }
  }, 22);
}

function finishTyping(node) {
  clearInterval(typeTimer);
  state.typing = false;
  dialogueTextEl.textContent = state.fullText;

  if (node.isEnding) {
    choicesBox.innerHTML = `
      <button class="choice-btn" id="btn-open-postcard">
        <span>📮 生成结局明信片（晒结局分享）</span>
        <span class="choice-tag">${node.endingTitle}</span>
      </button>
      <button class="choice-btn" id="btn-replay-story">
        <span>🔄 重新体验列车分支</span>
        <span class="choice-tag">已解锁 ${meta.endings.length}/4 结局</span>
      </button>
    `;
    document.getElementById('btn-open-postcard').addEventListener('click', (e) => {
      e.stopPropagation();
      openPostcard(node);
    });
    document.getElementById('btn-replay-story').addEventListener('click', (e) => {
      e.stopPropagation();
      sound.playClick();
      startStory();
    });
    return;
  }

  if (node.choices && node.choices.length) {
    renderChoices(node);
    return;
  }

  advanceHintEl.classList.remove('hidden');
  if (autoPlay && node.next) {
    autoTimerId = setTimeout(() => enterNode(node.next), 1500);
  }
}

function renderChoices(node) {
  choicesBox.innerHTML = node.choices
    .map((c, i) => {
      const locked = c.requiresClue && !state.hasClue;
      return `
      <button class="choice-btn" data-idx="${i}" ${locked ? 'disabled' : ''}>
        <span>${locked ? '🔒 ' : ''}${c.label}</span>
        <span class="choice-tag">${c.tag || ''}</span>
      </button>
    `;
    })
    .join('');

  choicesBox.querySelectorAll('.choice-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const c = node.choices[Number(btn.dataset.idx)];
      if (!c) return;
      if (c.delta) {
        state.sanity = Math.max(0, Math.min(100, state.sanity + (c.delta.sanity || 0)));
        state.affection = Math.max(0, Math.min(100, state.affection + (c.delta.affection || 0)));
      }
      sound.playClick();
      enterNode(c.next);
    });
  });

  if (node.timedSeconds) {
    timerWrap.classList.remove('hidden');
    let remainMs = node.timedSeconds * 1000;
    const totalMs = remainMs;
    timerSecEl.textContent = (remainMs / 1000).toFixed(1);
    timerFillEl.style.width = '100%';

    choiceTimerId = setInterval(() => {
      remainMs -= 100;
      if (remainMs <= 0) {
        clearInterval(choiceTimerId);
        sound.playFail();
        enterNode(node.timeoutNext);
        return;
      }
      timerSecEl.textContent = (remainMs / 1000).toFixed(1);
      timerFillEl.style.width = `${(remainMs / totalMs) * 100}%`;
    }, 100);
  }
}

function openPostcard(node) {
  postcardTitleEl.textContent = node.endingTitle;
  postcardSummaryEl.textContent = node.text;
  postcardStatsEl.textContent = `最终状态：理智 ${state.sanity} · 心动 ${state.affection} · 已收集 ${meta.endings.length}/4 结局`;
  document.getElementById('postcard-modal').classList.remove('hidden');
  sound.playClick();
}

dialogueBox.addEventListener('click', () => {
  const node = STORY_NODES[state.nodeId];
  if (!node) return;
  if (state.typing) {
    finishTyping(node);
    return;
  }
  if (!node.choices && !node.isEnding && node.next) {
    sound.playClick();
    enterNode(node.next);
  }
});

boostClueBtn.addEventListener('click', async () => {
  const boostRes = await h5api.showRewardedBoost({
    reason: '好友助力解锁「第四节车厢」隐藏线索',
    rewardLabel: '隐藏线索钥匙',
  });
  if (!boostRes?.granted) {
    showToast('已取消助力解锁');
    return;
  }
  state.hasClue = true;
  updateStatsUI();
  sound.playCoin();
  showToast('好友助力成功：已解锁「第四节车厢」隐藏选项！');
  const node = STORY_NODES[state.nodeId];
  if (node && node.choices && !state.typing) {
    clearInterval(choiceTimerId);
    renderChoices(node);
  }
});

autoBtn.addEventListener('click', () => {
  autoPlay = !autoPlay;
  autoBtn.textContent = `自动播放：${autoPlay ? '开' : '关'}`;
  autoBtn.classList.toggle('active', autoPlay);
  sound.playClick();
  const node = STORY_NODES[state.nodeId];
  if (autoPlay && node && !state.typing && !node.choices && !node.isEnding && node.next) {
    autoTimerId = setTimeout(() => enterNode(node.next), 900);
  }
});

document.getElementById('btn-history').addEventListener('click', () => {
  historyListEl.innerHTML = state.history
    .map((h) => `<div class="history-item"><strong>${h.speaker}</strong>${h.text}</div>`)
    .join('');
  document.getElementById('history-modal').classList.remove('hidden');
  sound.playClick();
});

document.getElementById('btn-tree').addEventListener('click', () => {
  treeGridEl.innerHTML = Object.values(STORY_NODES)
    .map((n) => {
      const visited = meta.visited.includes(n.id);
      const cls = n.isEnding ? 'tree-node ending' : visited ? 'tree-node visited' : 'tree-node';
      return `
        <div class="${cls}">
          <strong>${n.isEnding ? n.endingTitle : n.chapter}</strong>
          <span>${visited ? '✓ 已探索' : '○ 未到达'} · ${n.speaker}</span>
        </div>
      `;
    })
    .join('');
  document.getElementById('tree-modal').classList.remove('hidden');
  sound.playClick();
});

document.getElementById('btn-restart').addEventListener('click', () => {
  sound.playClick();
  startStory();
});

document.getElementById('btn-copy-ending').addEventListener('click', async () => {
  const url = `${window.location.origin}${window.location.pathname}?ending=${state.nodeId}`;
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    // ignore
  }
  sound.playCoin();
  h5api.share({
    title: '午夜列车 404 · 剧场版',
    desc: `解锁结局「${postcardTitleEl.textContent}」`,
    url,
  });
  showToast('结局明信片分享链接已复制！');
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.close).classList.add('hidden');
  });
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
  }
});

startStory();
