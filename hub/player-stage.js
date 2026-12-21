import { DEMOS, getDemoById } from './data.js';
import { store } from './store.js';

const PROTOCOL_FLAG = '__tap4399';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isMobileViewport() {
  return window.innerWidth <= 768;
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
    this.drawerOpen = false;
    this.activeTab = 'rank';

    this._renderShell();
    this._bindEvents();
    window.addEventListener('message', (ev) => this._handleMessage(ev));
    window.addEventListener('resize', () => this._syncViewportShell());
  }

  _renderShell() {
    this.rootEl.innerHTML = `
      <div class="ps-topbar">
        <div class="ps-left">
          <button type="button" class="ps-btn" id="ps-btn-exit" title="返回" aria-label="返回">
            <span>←</span><span class="ps-label-hide-sm">返回</span>
          </button>
          <img id="ps-icon" class="ps-game-icon" src="" alt="" width="28" height="28" decoding="async" />
          <strong id="ps-title" class="ps-game-title">加载中</strong>
        </div>

        <div class="ps-right">
          <div class="ps-seg">
            <button type="button" class="ps-seg-btn active" data-vp="desktop">横屏</button>
            <button type="button" class="ps-seg-btn" data-vp="portrait">竖屏</button>
          </div>
          <button type="button" class="ps-btn icon-only" id="ps-btn-mute" title="静音" aria-label="静音">🔊</button>
          <button type="button" class="ps-btn icon-only" id="ps-btn-reload" title="重新加载" aria-label="重新加载">↻</button>
          <button type="button" class="ps-btn icon-only ps-hide-mobile" id="ps-btn-fullscreen" title="全屏" aria-label="全屏">⛶</button>
          <button type="button" class="ps-btn" id="ps-btn-drawer" title="排行榜与更多游戏" aria-label="排行榜">
            <span aria-hidden="true">🏆</span><span class="ps-label-hide-sm">榜单</span>
          </button>
        </div>
      </div>

      <div class="ps-body">
        <div class="ps-viewport-area">
          <div class="ps-frame-shell" id="ps-frame-shell">
            <div class="ps-phone-notch" aria-hidden="true"><span></span></div>
            <div class="ps-iframe-host" id="ps-iframe-host"></div>

            <div class="ps-loading" id="ps-loading">
              <img id="ps-load-icon" class="ps-load-icon" src="" alt="" width="72" height="72" decoding="async" />
              <div id="ps-load-title" class="ps-load-title">正在进入游戏...</div>
              <div class="ps-progress"><div class="ps-progress-bar"></div></div>
            </div>

            <div class="ps-boost-overlay hidden" id="ps-boost-overlay" role="dialog" aria-modal="true">
              <div class="ps-boost-card">
                <div class="ps-boost-badge">好友助力</div>
                <h3 id="ps-boost-reason">正在为你准备助力</h3>
                <div class="ps-boost-reward" id="ps-boost-reward">助力奖励 ×1</div>
                <div class="ps-boost-countdown">
                  <div class="ps-boost-ring"><span id="ps-boost-sec">3</span>s</div>
                  <p>助力准备中，完成后自动发放</p>
                </div>
                <div class="ps-boost-actions">
                  <button type="button" class="tp-btn ghost" id="ps-boost-cancel">取消</button>
                  <button type="button" class="tp-btn primary" id="ps-boost-skip">跳过等待</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside class="ps-drawer collapsed" id="ps-drawer">
          <div class="ps-tabs">
            <button type="button" class="ps-tab active" data-tab="rank">排行榜</button>
            <button type="button" class="ps-tab" data-tab="switch">更多游戏</button>
          </div>
          <div class="ps-tab-content" id="ps-tab-content"></div>
        </aside>
      </div>
    `;

    this.elIcon = this.rootEl.querySelector('#ps-icon');
    this.elTitle = this.rootEl.querySelector('#ps-title');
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
      this.showToast(next ? '已静音' : '已开启音效');
    });

    this.rootEl.querySelector('#ps-btn-reload').addEventListener('click', () => {
      if (!this.currentDemo) return;
      this.showToast('已重新加载');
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
        this.showToast('当前环境不支持全屏');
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
      }
    });
  }

  _syncMuteUI() {
    this.elMuteBtn.textContent = store.state.muted ? '🔇' : '🔊';
    this.elMuteBtn.title = store.state.muted ? '开启音效' : '静音';
  }

  _syncDrawerUI() {
    this.elDrawer.classList.toggle('collapsed', !this.drawerOpen);
    this.elDrawerBtn.classList.toggle('active', this.drawerOpen);
    if (this.drawerOpen) this._renderDrawerContent();
  }

  _syncViewportShell() {
    // On mobile/narrow viewports, always fill screen without nested phone frame
    const usePortraitFrame = this.viewportMode === 'portrait' && !isMobileViewport();
    this.elFrameShell.classList.toggle('is-portrait', usePortraitFrame);
  }

  setViewportMode(mode) {
    this.viewportMode = mode === 'portrait' ? 'portrait' : 'desktop';
    this._syncViewportShell();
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
    this.drawerOpen = false;

    this.elIcon.src = demo.icon;
    this.elTitle.textContent = demo.title;
    this.elLoadIcon.src = demo.icon;
    this.elLoadTitle.textContent = `正在进入《${demo.title}》`;

    if (isMobileViewport()) {
      this.setViewportMode('desktop');
    } else {
      this.setViewportMode(demo.preferredViewport === 'portrait' ? 'portrait' : 'desktop');
    }

    this._syncMuteUI();
    this._syncDrawerUI();

    this.rootEl.classList.remove('hidden');
    document.documentElement.classList.add('in-player-stage');
    document.body.classList.add('in-player-stage');

    store.recordPlayStart(demo.id);
    this._mountIframe(demo);
    this._startTimer();

    // Non-blocking landscape suggestion on narrow portrait phones for wide games
    if (
      window.innerWidth < 540 &&
      window.innerHeight > window.innerWidth &&
      (demo.id === '03-card-battle' || demo.id === '05-sim-tycoon' || demo.id === '06-party-quiz')
    ) {
      setTimeout(() => {
        if (this.currentDemo?.id === demo.id) {
          this.showToast('横屏体验更佳');
        }
      }, 900);
    }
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
    document.documentElement.classList.remove('in-player-stage');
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
      this.loadingTimerId = setTimeout(() => {
        this._hideLoading();
      }, 280);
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
    }, 240);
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
      return true;
    } catch {
      return false;
    }
  }

  _handleMessage(ev) {
    if (!this.currentDemo || !this.iframe || ev.source !== this.iframe.contentWindow) return;
    const msg = ev.data;
    if (!msg || msg[PROTOCOL_FLAG] !== true || msg.direction !== 'GAME_TO_HOST') return;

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
      case 'sdk:submitScore': {
        const { score, meta } = msg.payload || {};
        store.recordScore(this.currentDemo.id, score, meta);
        if (this.drawerOpen && this.activeTab === 'rank') this._renderDrawerContent();
        break;
      }
      case 'sdk:saveCloud': {
        if (msg.payload?.data !== undefined) {
          store.saveCloud(this.currentDemo.id, msg.payload.data);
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
        this.showToast('已复制分享链接');
        break;
      }
      case 'sdk:event': {
        const evtName = msg.payload?.eventName;
        if (evtName === 'ending_unlocked') {
          this.showToast(`已解锁结局：${msg.payload?.detail?.title || ''}`);
        } else if (evtName === 'tier_up') {
          this.showToast(`舞台进阶：${msg.payload?.detail?.tier || ''}`);
        }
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
    this.elBoostReason.textContent = reason || '好友助力';
    this.elBoostReward.textContent = `获得：${rewardLabel || '助力奖励'}`;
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
      this.elTabContent.innerHTML = `
        <div class="ps-panel-block">
          <div class="ps-panel-head">
            <h4>排行榜</h4>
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
      `;
      return;
    }

    this.elTabContent.innerHTML = `
      <div class="ps-panel-block">
        <div class="ps-switch-list">
          ${DEMOS.map(
            (d) => `
            <button type="button" class="ps-switch-card ${d.id === this.currentDemo.id ? 'active' : ''}" data-switch-id="${d.id}">
              <img src="${d.icon}" alt="${d.shortTitle}" width="38" height="38" decoding="async" />
              <div class="ps-switch-info">
                <strong>${d.shortTitle}</strong>
                <span>${d.categoryLabel}</span>
              </div>
              <span class="ps-switch-tag">${d.id === this.currentDemo.id ? '当前' : '切换'}</span>
            </button>
          `,
          ).join('')}
        </div>
      </div>
    `;
  }
}
