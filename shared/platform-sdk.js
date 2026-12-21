import { sound } from './sound.js';

const PROTOCOL_FLAG = '__tap4399';
const PROTOCOL_VERSION = '1.0';
const DEFAULT_TIMEOUT_MS = 12000;

function detectGameId() {
  if (typeof window === 'undefined') return 'unknown';
  const m = window.location.pathname.match(/\/demos\/([^/]+)/);
  return m ? m[1] : 'hub';
}

function makeReqId() {
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

class PlatformSDK {
  constructor() {
    this.gameId = detectGameId();
    this.engineLabel = 'Three.js PBR';
    this.initialized = false;
    this.user = {
      uid: 'guest-local',
      nickname: 'Tap游客',
      avatar: '🎮',
      level: 1,
    };
    this.cloudCache = null;
    this.pending = new Map();
    this.lastScoreSent = -1;
    this.lastScoreAt = 0;
    this.lastCloudAt = 0;
    this.onMuteChange = null;
    this._boundMessage = this._handleMessage.bind(this);
  }

  isEmbedded() {
    try {
      return typeof window !== 'undefined' && window.parent !== window;
    } catch {
      return true;
    }
  }

  init({ gameId, engineLabel } = {}) {
    if (gameId) this.gameId = gameId;
    if (engineLabel) this.engineLabel = engineLabel;
    if (this.initialized) return this;
    this.initialized = true;

    window.addEventListener('message', this._boundMessage);

    if (this.isEmbedded()) {
      this._post('sdk:ready', {
        gameId: this.gameId,
        engineLabel: this.engineLabel,
        href: window.location.href,
        viewport: { w: window.innerWidth, h: window.innerHeight },
      });
    }
    return this;
  }

  _post(type, payload = {}, reqId = null) {
    if (!this.isEmbedded()) return false;
    try {
      const targetOrigin =
        window.location.origin && window.location.origin !== 'null'
          ? window.location.origin
          : '*';
      window.parent.postMessage(
        {
          [PROTOCOL_FLAG]: true,
          version: PROTOCOL_VERSION,
          direction: 'GAME_TO_HOST',
          reqId,
          type,
          gameId: this.gameId,
          payload,
          ts: Date.now(),
        },
        targetOrigin,
      );
      return true;
    } catch {
      return false;
    }
  }

  _request(type, payload = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
    if (!this.isEmbedded()) return Promise.resolve(null);
    const reqId = makeReqId();
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (this.pending.has(reqId)) {
          this.pending.delete(reqId);
          resolve(null);
        }
      }, timeoutMs);
      this.pending.set(reqId, { resolve, timer });
      const ok = this._post(type, payload, reqId);
      if (!ok) {
        clearTimeout(timer);
        this.pending.delete(reqId);
        resolve(null);
      }
    });
  }

  _handleMessage(ev) {
    const msg = ev.data;
    if (!msg || msg[PROTOCOL_FLAG] !== true || msg.direction !== 'HOST_TO_GAME') return;

    if (msg.reqId && this.pending.has(msg.reqId)) {
      const entry = this.pending.get(msg.reqId);
      clearTimeout(entry.timer);
      this.pending.delete(msg.reqId);
      entry.resolve(msg.payload);
      return;
    }

    switch (msg.type) {
      case 'host:init': {
        const p = msg.payload || {};
        if (p.user) this.user = { ...this.user, ...p.user };
        if (typeof p.muted === 'boolean') {
          sound.setMuted(p.muted);
          if (typeof this.onMuteChange === 'function') this.onMuteChange(p.muted);
        }
        if (p.cloudSave !== undefined) {
          this.cloudCache = p.cloudSave;
        }
        window.dispatchEvent(new CustomEvent('h5api:init', { detail: p }));
        break;
      }
      case 'host:setMute': {
        const muted = Boolean(msg.payload?.muted);
        sound.setMuted(muted);
        if (typeof this.onMuteChange === 'function') this.onMuteChange(muted);
        this._post('sdk:event', { eventName: 'mute_synced', detail: { muted } });
        break;
      }
      case 'host:syncUser': {
        if (msg.payload?.user) {
          this.user = { ...this.user, ...msg.payload.user };
          window.dispatchEvent(new CustomEvent('h5api:user', { detail: this.user }));
        }
        break;
      }
      case 'host:ping': {
        this._post('sdk:pong', { nonce: msg.payload?.nonce, fpsOk: true, ts: Date.now() }, msg.reqId || null);
        break;
      }
      case 'host:grantTestBoost': {
        window.dispatchEvent(new CustomEvent('h5api:testBoost', { detail: msg.payload || {} }));
        break;
      }
      default:
        break;
    }
  }

  getUser() {
    return { ...this.user };
  }

  submitScore(score, meta = {}) {
    const val = Math.max(0, Math.round(Number(score) || 0));
    const now = Date.now();
    if (val === this.lastScoreSent && now - this.lastScoreAt < 4000) return false;
    this.lastScoreSent = val;
    this.lastScoreAt = now;
    return this._post('sdk:submitScore', { score: val, meta });
  }

  saveCloudData(data, { force = false } = {}) {
    const now = Date.now();
    if (!force && now - this.lastCloudAt < 1800) return false;
    this.lastCloudAt = now;
    this.cloudCache = data;
    if (!this.isEmbedded()) {
      try {
        localStorage.setItem(`tap4399_cloud_${this.gameId}`, JSON.stringify(data));
      } catch {
        // ignore storage quota errors
      }
      return true;
    }
    return this._post('sdk:saveCloud', { data, savedAt: now });
  }

  async loadCloudData() {
    if (!this.isEmbedded()) {
      try {
        const raw = localStorage.getItem(`tap4399_cloud_${this.gameId}`);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    }
    const res = await this._request('sdk:loadCloud', {}, 2500);
    if (res && res.data !== undefined) {
      this.cloudCache = res.data;
      return res.data;
    }
    return this.cloudCache;
  }

  async showRewardedBoost({ reason = '好友助力获得平台加速奖励', rewardLabel = '助力奖励 ×1' } = {}) {
    if (!this.isEmbedded()) {
      return { granted: true, standalone: true };
    }
    const res = await this._request('sdk:rewardedBoost', { reason, rewardLabel }, 30000);
    if (!res) return { granted: false, timeout: true };
    return { granted: Boolean(res.granted), skipped: Boolean(res.skipped) };
  }

  share({ title = document.title, desc = '', url = window.location.href, score = null } = {}) {
    return this._post('sdk:share', { title, desc, url, score });
  }

  reportEvent(eventName, detail = {}) {
    return this._post('sdk:event', { eventName, detail });
  }

  reportMetrics({ fps, frameMs, engineLabel } = {}) {
    return this._post('sdk:metrics', {
      fps: Math.round(Number(fps) || 0),
      frameMs: Number((Number(frameMs) || 0).toFixed(1)),
      engineLabel: engineLabel || this.engineLabel,
    });
  }
}

export const h5api = new PlatformSDK();

if (typeof window !== 'undefined') {
  window.h5api = h5api;
}
