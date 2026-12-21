import { DEMOS, getDemoById } from './data.js';
import { store } from './store.js';

const PROTOCOL_FLAG = '__tap4399';
const MAX_LOGS = 80;

function formatTimer(totalSec) {
  const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function summarizePayload(payload) {
  if (!payload || typeof payload !== 'object') return String(payload ?? '');
  try {
    const raw = JSON.stringify(payload);
    return raw.length > 90 ? `${raw.slice(0, 88)}…` : raw;
  } catch {
    return '[object]';
  }
}

export class PlayerStage {
  constructor({ rootEl, onExit, onSwitchGame, showToast }) {
    this.rootEl = rootEl;
    this.onExit = onExit;
    this.onSwitchGame = onSwitchGame;
    this.showToast = showToast;

    this.currentDemo = null;
    this.iframe = null;
    this.sessionSeconds = 0;
    this.timerId = null;
    this.loadingTimerId = null;
    this.boostTimerId = null;
    this.pendingBoost = null;

    this.viewportMode = 'desktop';
    this.drawerOpen = window.innerWidth >= 1180;
    this.activeTab = 'rank';
    this.logs = [];
    this.metrics = { fps: 0, frameMs: 0, engineLabel: '--' };

    this._renderShell();
    this._bindEvents();
    window.addEventListener('message', (ev) => this._handleMessage(ev));
  }

  _renderShell() {
    this.rootEl.innerHTML = `
      <div class="ps-topbar">
        <div class="ps-left">
          <button type="button" class="ps-btn ps-back-btn" id="ps-btn-exit" title="返回大厅">
            <span>←</span><span class="ps-label-hide-sm">返回</span>
          </button>
          <img id="ps-icon" class="ps-game-icon" src="" alt="" />
          <div class="ps-title-wrap">
            <div class="ps-title-row">
              <strong id="ps-title">加载中...</strong>
              <span class="ps-sandbox-badge" title="运行在受控 iframe 沙盒，隔离样式与内存">沙盒隔离</span>
            </div>
            <span id="ps-engine-sub" class="ps-sub">h5api v1.0 · postMessage 桥接</span>
          </div>
        </div>

        <div class="ps-center">
          <div class="ps-metric-pill" id="ps-fps-pill">
            <span class="ps-dot"></span>
            <span id="ps-fps-text">-- FPS</span>
          </div>
          <div class="ps-metric-pill mono">⏱ <span id="ps-timer">00:00</span></div>
        </div>

        <div class="ps-right">
          <div class="ps-seg">
            <button type="button" class="ps-seg-btn active" data-vp="desktop" title="PC 宽屏">宽屏</button>
            <button type="button" class="ps-seg-btn" data-vp="portrait" title="手机竖屏 9:16 模拟">竖屏</button>
          </div>
          <button type="button" class="ps-btn icon-only" id="ps-btn-mute" title="同步静音开关">🔊</button>
          <button type="button" class="ps-btn icon-only" id="ps-btn-reload" title="热重启沙盒">↻</button>
          <button type="button" class="ps-btn icon-only" id="ps-btn-fullscreen" title="全屏游玩">⛶</button>
          <button type="button" class="ps-btn ps-drawer-toggle" id="ps-btn-drawer">
            <span class="ps-label-hide-sm">平台栏</span>
          </button>
        </div>
      </div>

      <div class="ps-body">
        <div class="ps-viewport-area" id="ps-viewport-area">
          <div class="ps-frame-shell" id="ps-frame-shell">
            <div class="ps-phone-notch" aria-hidden="true"><span></span></div>
            <div class="ps-iframe-host" id="ps-iframe-host"></div>

            <div class="ps-loading" id="ps-loading">
              <img id="ps-load-icon" class="ps-load-icon" src="" alt="" />
              <div id="ps-load-title" class="ps-load-title">正在初始化沙盒...</div>
              <div class="ps-load-sub">正在加载 WebGL 3D 场景与 4399 h5api 通信桥</div>
              <div class="ps-progress"><div class="ps-progress-bar"></div></div>
            </div>

            <div class="ps-boost-overlay hidden" id="ps-boost-overlay" role="dialog" aria-modal="true">
              <div class="ps-boost-card">
                <div class="ps-boost-badge">4399 平台激励助力 · 沙盒模拟</div>
                <h3 id="ps-boost-reason">好友助力加速</h3>
                <div class="ps-boost-reward" id="ps-boost-reward">奖励：助力道具 ×1</div>
                <div class="ps-boost-countdown">
                  <div class="ps-boost-ring"><span id="ps-boost-sec">3</span>s</div>
                  <p>倒计时结束后自动通过 <code>postMessage</code> 回调发放奖励</p>
                </div>
                <div class="ps-boost-actions">
                  <button type="button" class="tp-btn ghost" id="ps-boost-cancel">取消</button>
                  <button type="button" class="tp-btn primary" id="ps-boost-skip">立即完成发奖</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside class="ps-drawer" id="ps-drawer">
          <div class="ps-tabs">
            <button type="button" class="ps-tab active" data-tab="rank">榜单与存档</button>
            <button type="button" class="ps-tab" data-tab="sdk">h5api 监控</button>
            <button type="button" class="ps-tab" data-tab="switch">切游戏</button>
          </div>
          <div class="ps-tab-content" id="ps-tab-content"></div>
        </aside>
      </div>
    `;

    this.elIcon = this.rootEl.querySelector('#ps-icon');
    this.elTitle = this.rootEl.querySelector('#ps-title');
    this.elEngineSub = this.rootEl.querySelector('#ps-engine-sub');
    this.elFpsPill = this.rootEl.querySelector('#ps-fps-pill');
    this.elFpsText = this.rootEl.querySelector('#ps-fps-text');
    this.elTimer = this.rootEl.querySelector('#ps-timer');
    this.elMuteBtn = this.rootEl.querySelector('#ps-btn-mute');
    this.elDrawerBtn = this.rootEl.querySelector('#ps-btn-drawer');
    this.elDrawer = this.rootEl.querySelector('#ps-drawer');
    this.elFrameShell = this.rootEl.querySelector('#ps-frame-shell');
    this.elIframeHost = this.rootEl.querySelector('#ps-iframe-host');
    this.elLoading = this.rootEl.querySelector('#ps-loading');
    this.elLoadIcon = this.rootEl.querySelector('#ps-load-icon');
    this.elLoadTitle = this.rootEl.querySelector('#ps-load-title');
    this.elTabContent = this.rootEl.querySelector('#ps-tab-content');
    this.elBoostOverlay = this.rootEl.querySelector('#ps-boost-overlay');
    this.elBoostReason = this.rootEl.querySelector('#ps-boost-reason');
    this.elBoostReward = this.rootEl.querySelector('#ps-boost-reward');
    this.elBoostSec = this.rootEl.querySelector('#ps-boost-sec');
  }

  _bindEvents() {
    this.rootEl.querySelector('#ps-btn-exit').addEventListener('click', () => {
      if (this.onExit) this.onExit(this.currentDemo);
    });

    this.rootEl.querySelectorAll('[data-vp]').forEach((btn) => {
      btn.addEventListener('click', () => this.setViewportMode(btn.dataset.vp));
    });

    this.elMuteBtn.addEventListener('click', () => {
      const next = !store.state.muted;
      store.setMuted(next);
      this._syncMuteUI();
      this._postToGame('host:setMute', { muted: next });
      this.showToast(next ? '已向沙盒游戏同步静音' : '已恢复沙盒游戏音效');
    });

    this.rootEl.querySelector('#ps-btn-reload').addEventListener('click', () => {
      if (!this.currentDemo) return;
      this.showToast('正在销毁旧 WebGL 上下文并热重启沙盒...');
      this._mountIframe(this.currentDemo);
    });

    this.rootEl.querySelector('#ps-btn-fullscreen').addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        } else {
          await this.rootEl.requestFullscreen();
        }
      } catch {
        this.showToast('当前环境不支持全屏 API');
      }
    });

    this.elDrawerBtn.addEventListener('click', () => {
      this.drawerOpen = !this.drawerOpen;
      this._syncDrawerUI();
    });

    this.rootEl.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab;
        this.rootEl.querySelectorAll('[data-tab]').forEach((t) => {
          t.classList.toggle('active', t === btn);
        });
        this._renderDrawerContent();
      });
    });

    this.rootEl.querySelector('#ps-boost-cancel').addEventListener('click', () => {
      this._finishBoost(false, false);
    });

    this.rootEl.querySelector('#ps-boost-skip').addEventListener('click', () => {
      this._finishBoost(true, true);
    });

    this.elTabContent.addEventListener('click', (e) => {
      const switchBtn = e.target.closest('[data-switch-id]');
      if (switchBtn && this.onSwitchGame) {
        this.onSwitchGame(switchBtn.dataset.switchId);
        return;
      }
      if (e.target.closest('#ps-sdk-ping')) {
        this._postToGame('host:ping', { nonce: Math.random().toString(36).slice(2, 6) });
        return;
      }
      if (e.target.closest('#ps-sdk-clear')) {
        this.logs = [];
        this._renderDrawerContent();
        return;
      }
      if (e.target.closest('#ps-cloud-clear') && this.currentDemo) {
        store.clearCloud(this.currentDemo.id);
        this.showToast('已清除当前游戏的云存档记录');
        this._renderDrawerContent();
      }
    });
  }

  _syncMuteUI() {
    this.elMuteBtn.textContent = store.state.muted ? '🔇' : '🔊';
    this.elMuteBtn.title = store.state.muted ? '点击取消静音' : '点击静音';
  }

  _syncDrawerUI() {
    this.elDrawer.classList.toggle('collapsed', !this.drawerOpen);
    this.elDrawerBtn.classList.toggle('active', this.drawerOpen);
    if (this.drawerOpen) this._renderDrawerContent();
  }

  setViewportMode(mode) {
    this.viewportMode = mode === 'portrait' ? 'portrait' : 'desktop';
    this.elFrameShell.classList.toggle('is-portrait', this.viewportMode === 'portrait');
    this.rootEl.querySelectorAll('[data-vp]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.vp === this.viewportMode);
    });
  }

  open(gameId) {
    const demo = getDemoById(gameId);
    if (!demo) return false;

    this._cleanupSessionDuration();
    this.currentDemo = demo;
    this.sessionSeconds = 0;
    this.logs = [];
    this.metrics = { fps: 0, frameMs: 0, engineLabel: demo.engineTag };

    this.elIcon.src = demo.icon;
    this.elTitle.textContent = demo.title;
    this.elEngineSub.textContent = `${demo.engineTag} · h5api v1.0`;
    this.elLoadIcon.src = demo.icon;
    this.elLoadTitle.textContent = demo.title;
    this.elTimer.textContent = '00:00';
    this.elFpsText.textContent = '启动中';
    this.elFpsPill.classList.remove('ok', 'warn', 'bad');

    this.setViewportMode(demo.preferredViewport === 'portrait' ? 'portrait' : 'desktop');
    this._syncMuteUI();
    this._syncDrawerUI();

    this.rootEl.classList.remove('hidden');
    document.body.classList.add('in-player-stage');

    store.recordPlayStart(demo.id);
    this._mountIframe(demo);
    this._startTimer();
    return true;
  }

  close() {
    this._finishBoost(false, false);
    this._cleanupSessionDuration();
    this._destroyIframe();
    if (document.fullscreenElement === this.rootEl) {
      document.exitFullscreen().catch(() => {});
    }
    this.currentDemo = null;
    this.rootEl.classList.add('hidden');
    document.body.classList.remove('in-player-stage');
  }

  syncUser() {
    if (!this.currentDemo) return;
    this._postToGame('host:syncUser', { user: store.state.user });
  }

  _startTimer() {
    if (this.timerId) clearInterval(this.timerId);
    this.timerId = setInterval(() => {
      this.sessionSeconds += 1;
      this.elTimer.textContent = formatTimer(this.sessionSeconds);
      if (this.currentDemo && this.sessionSeconds % 15 === 0) {
        store.addPlayDuration(this.currentDemo.id, 15);
      }
    }, 1000);
  }

  _cleanupSessionDuration() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.currentDemo && this.sessionSeconds > 0) {
      const remainder = this.sessionSeconds % 15;
      if (remainder > 0) store.addPlayDuration(this.currentDemo.id, remainder);
    }
    this.sessionSeconds = 0;
  }

  _destroyIframe() {
    if (this.loadingTimerId) {
      clearTimeout(this.loadingTimerId);
      this.loadingTimerId = null;
    }
    if (this.iframe) {
      try {
        this.iframe.src = 'about:blank';
      } catch {
        // ignore
      }
      this.iframe.remove();
      this.iframe = null;
    }
    this.elIframeHost.innerHTML = '';
  }

  _mountIframe(demo) {
    this._destroyIframe();
    this.elLoading.classList.remove('fade-out');
    this.elLoading.classList.remove('hidden');

    const iframe = document.createElement('iframe');
    iframe.className = 'ps-iframe';
    iframe.title = demo.title;
    iframe.setAttribute(
      'sandbox',
      'allow-scripts allow-same-origin allow-forms allow-popups allow-modals',
    );
    iframe.setAttribute('allow', 'fullscreen; autoplay; clipboard-write');
    iframe.src = `${demo.href}?embedded=1&t=${Date.now()}`;

    iframe.addEventListener('load', () => {
      this._pushLog('HOST', 'iframe:load', { src: demo.href });
      this.loadingTimerId = setTimeout(() => {
        this._hideLoading();
      }, 320);
    });

    this.iframe = iframe;
    this.elIframeHost.appendChild(iframe);
  }

  _hideLoading() {
    this.elLoading.classList.add('fade-out');
    setTimeout(() => {
      if (this.elLoading.classList.contains('fade-out')) {
        this.elLoading.classList.add('hidden');
      }
    }, 260);
  }

  _postToGame(type, payload = {}, reqId = null) {
    if (!this.iframe || !this.iframe.contentWindow) return false;
    const msg = {
      [PROTOCOL_FLAG]: true,
      version: '1.0',
      direction: 'HOST_TO_GAME',
      reqId,
      type,
      gameId: this.currentDemo?.id || '',
      payload,
      ts: Date.now(),
    };
    const targetOrigin =
      window.location.origin && window.location.origin !== 'null'
        ? window.location.origin
        : '*';
    try {
      this.iframe.contentWindow.postMessage(msg, targetOrigin);
      this._pushLog('HOST', type, payload);
      return true;
    } catch {
      return false;
    }
  }

  _pushLog(dir, type, payload) {
    if (type === 'sdk:metrics') {
      const last = this.logs[0];
      if (last && last.type === 'sdk:metrics') {
        last.payload = payload;
        last.ts = Date.now();
        last.count = (last.count || 1) + 1;
        if (this.drawerOpen && this.activeTab === 'sdk') this._renderDrawerContent();
        return;
      }
    }
    this.logs.unshift({
      dir,
      type,
      payload,
      ts: Date.now(),
      count: 1,
    });
    if (this.logs.length > MAX_LOGS) this.logs.length = MAX_LOGS;
    if (this.drawerOpen && this.activeTab === 'sdk') this._renderDrawerContent();
  }

  _handleMessage(ev) {
    if (!this.currentDemo || !this.iframe || ev.source !== this.iframe.contentWindow) return;
    const msg = ev.data;
    if (!msg || msg[PROTOCOL_FLAG] !== true || msg.direction !== 'GAME_TO_HOST') return;

    this._pushLog('GAME', msg.type, msg.payload);

    switch (msg.type) {
      case 'sdk:ready': {
        this._hideLoading();
        this._postToGame('host:init', {
          user: store.state.user,
          muted: store.state.muted,
          cloudSave: store.getCloud(this.currentDemo.id),
        });
        break;
      }
      case 'sdk:metrics': {
        const { fps, frameMs, engineLabel } = msg.payload || {};
        this.metrics = { fps: fps || 0, frameMs: frameMs || 0, engineLabel: engineLabel || this.currentDemo.engineTag };
        this.elFpsText.textContent = `${this.metrics.fps} FPS · ${this.metrics.frameMs}ms`;
        this.elFpsPill.classList.remove('ok', 'warn', 'bad');
        this.elFpsPill.classList.add(
          this.metrics.fps >= 50 ? 'ok' : this.metrics.fps >= 30 ? 'warn' : 'bad',
        );
        break;
      }
      case 'sdk:submitScore': {
        const { score, meta } = msg.payload || {};
        store.recordScore(this.currentDemo.id, score, meta);
        if (this.drawerOpen && this.activeTab === 'rank') this._renderDrawerContent();
        break;
      }
      case 'sdk:saveCloud': {
        if (msg.payload?.data !== undefined) {
          store.saveCloud(this.currentDemo.id, msg.payload.data);
          if (this.drawerOpen && this.activeTab === 'rank') this._renderDrawerContent();
        }
        break;
      }
      case 'sdk:loadCloud': {
        this._postToGame(
          'host:loadCloudRes',
          { data: store.getCloud(this.currentDemo.id) },
          msg.reqId,
        );
        break;
      }
      case 'sdk:rewardedBoost': {
        this._openBoostModal(msg.reqId, msg.payload || {});
        break;
      }
      case 'sdk:share': {
        this.showToast(`平台已捕获分享卡片：${msg.payload?.title || this.currentDemo.shortTitle}`);
        break;
      }
      case 'sdk:event': {
        const evtName = msg.payload?.eventName;
        if (evtName === 'ending_unlocked') {
          this.showToast(`恭喜解锁新结局：${msg.payload?.detail?.title || ''}`);
        } else if (evtName === 'boss_defeated') {
          this.showToast(`击败 Boss！战力分 ${msg.payload?.detail?.score || ''}`);
        } else if (evtName === 'tier_up') {
          this.showToast(`舞台突破：${msg.payload?.detail?.tier || ''}`);
        }
        break;
      }
      case 'sdk:pong': {
        this.showToast(`h5api Ping 握手成功 (${msg.payload?.nonce || 'ok'})`);
        break;
      }
      default:
        break;
    }
  }

  _openBoostModal(reqId, { reason, rewardLabel }) {
    if (this.pendingBoost) {
      this._finishBoost(false, false);
    }
    let left = 3;
    this.pendingBoost = { reqId };
    this.elBoostReason.textContent = reason || '好友助力加速奖励';
    this.elBoostReward.textContent = `奖励：${rewardLabel || '助力道具 ×1'}`;
    this.elBoostSec.textContent = String(left);
    this.elBoostOverlay.classList.remove('hidden');

    this.boostTimerId = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        this._finishBoost(true, false);
      } else {
        this.elBoostSec.textContent = String(left);
      }
    }, 1000);
  }

  _finishBoost(granted, skipped) {
    if (this.boostTimerId) {
      clearInterval(this.boostTimerId);
      this.boostTimerId = null;
    }
    this.elBoostOverlay.classList.add('hidden');
    if (this.pendingBoost) {
      const { reqId } = this.pendingBoost;
      this.pendingBoost = null;
      this._postToGame('host:rewardedBoostRes', { granted, skipped }, reqId);
    }
  }

  _renderDrawerContent() {
    if (!this.currentDemo) return;

    if (this.activeTab === 'rank') {
      const rows = store.getMergedLeaderboard(this.currentDemo);
      const cloudRec = store.getCloudRecord(this.currentDemo.id);
      const cloudJson = cloudRec
        ? escapeHtml(JSON.stringify(cloudRec.data, null, 2))
        : '';

      this.elTabContent.innerHTML = `
        <div class="ps-panel-block">
          <div class="ps-panel-head">
            <h4>🏆 实时排行榜</h4>
            <span>${this.currentDemo.scoreUnit}</span>
          </div>
          <div class="ps-rank-list">
            ${rows
              .map(
                (r, idx) => `
              <div class="ps-rank-row ${r.isMe ? 'is-me' : ''}">
                <span class="ps-rank-num n-${idx + 1}">${idx + 1}</span>
                <span class="ps-rank-avatar">${r.avatar}</span>
                <div class="ps-rank-info">
                  <strong>${escapeHtml(r.name)}</strong>
                  <small>${escapeHtml(r.meta || '')}</small>
                </div>
                <span class="ps-rank-score mono">${r.score.toLocaleString()}</span>
              </div>
            `,
              )
              .join('')}
          </div>
        </div>

        <div class="ps-panel-block">
          <div class="ps-panel-head">
            <h4>☁️ 4399 云存档快照</h4>
            ${
              cloudRec
                ? `<button type="button" class="ps-link-btn" id="ps-cloud-clear">清除</button>`
                : ''
            }
          </div>
          ${
            cloudRec
              ? `<div class="ps-cloud-meta">最近同步：${new Date(cloudRec.savedAt).toLocaleTimeString()}</div>
                 <pre class="ps-code-box">${cloudJson}</pre>`
              : `<div class="ps-empty-tip">游玩触发进度保存或结算后，<code>h5api.saveCloudData()</code> 会自动同步至此。</div>`
          }
        </div>
      `;
      return;
    }

    if (this.activeTab === 'sdk') {
      this.elTabContent.innerHTML = `
        <div class="ps-panel-block">
          <div class="ps-panel-head">
            <h4>🔌 双向 postMessage 日志</h4>
            <div class="ps-mini-actions">
              <button type="button" class="ps-link-btn" id="ps-sdk-ping">Ping</button>
              <button type="button" class="ps-link-btn" id="ps-sdk-clear">清空</button>
            </div>
          </div>
          <div class="ps-log-list">
            ${
              this.logs.length
                ? this.logs
                    .map(
                      (log) => `
                  <div class="ps-log-row ${log.dir === 'HOST' ? 'dir-host' : 'dir-game'}">
                    <div class="ps-log-top">
                      <span class="ps-log-dir">${log.dir === 'HOST' ? 'HOST → GAME' : 'GAME → HOST'}</span>
                      <span class="ps-log-type mono">${escapeHtml(log.type)}${log.count > 1 ? ` ×${log.count}` : ''}</span>
                      <span class="ps-log-time">${new Date(log.ts).toLocaleTimeString()}</span>
                    </div>
                    <div class="ps-log-body mono">${escapeHtml(summarizePayload(log.payload))}</div>
                  </div>
                `,
                    )
                    .join('')
                : `<div class="ps-empty-tip">等待沙盒 iframe 发送 SDK 报文...</div>`
            }
          </div>
        </div>
      `;
      return;
    }

    // switch tab
    this.elTabContent.innerHTML = `
      <div class="ps-panel-block">
        <div class="ps-panel-head">
          <h4>⚡ 快捷切换游戏</h4>
          <span>无需退回大厅</span>
        </div>
        <div class="ps-switch-list">
          ${DEMOS.map(
            (d) => `
            <button type="button" class="ps-switch-card ${d.id === this.currentDemo.id ? 'active' : ''}" data-switch-id="${d.id}">
              <img src="${d.icon}" alt="${d.shortTitle}" />
              <div class="ps-switch-info">
                <strong>${d.shortTitle}</strong>
                <span>${d.categoryLabel} · ${d.coldStart}</span>
              </div>
              <span class="ps-switch-tag">${d.id === this.currentDemo.id ? '游玩中' : '秒切'}</span>
            </button>
          `,
          ).join('')}
        </div>
      </div>
    `;
  }
}
