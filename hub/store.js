import { DEMOS } from './data.js';

const STORAGE_KEY = 'tap4399_platform_state_v1';

const defaultState = () => ({
  theme: 'light',
  muted: false,
  user: {
    uid: `guest-${Math.random().toString(36).slice(2, 8)}`,
    nickname: '玩家',
    avatar: '🎮',
    bio: '发现好游戏',
  },
  favorites: ['03-card-battle', '04-interactive-story'],
  playHistory: {},
  scores: {},
  cloudSaves: {},
  reviews: {},
  likedReviews: {},
  searchHistory: [],
});

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    return {
      ...base,
      ...parsed,
      user: { ...base.user, ...(parsed.user || {}) },
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : base.favorites,
      playHistory: parsed.playHistory || {},
      scores: parsed.scores || {},
      cloudSaves: parsed.cloudSaves || {},
      reviews: parsed.reviews || {},
      likedReviews: parsed.likedReviews || {},
      searchHistory: Array.isArray(parsed.searchHistory) ? parsed.searchHistory : [],
    };
  } catch {
    return defaultState();
  }
}

class PlatformStore {
  constructor() {
    this.state = loadState();
    this.listeners = new Set();
    this.applyTheme(this.state.theme);
  }

  _persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore storage quota errors
    }
  }

  _notify(reason = 'update') {
    this.listeners.forEach((cb) => {
      try {
        cb(this.state, reason);
      } catch {
        // ignore listener errors
      }
    });
  }

  subscribe(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  applyTheme(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    this.state.theme = next;
    document.documentElement.dataset.theme = next;
    this._persist();
  }

  toggleTheme() {
    this.applyTheme(this.state.theme === 'dark' ? 'light' : 'dark');
    this._notify('theme');
    return this.state.theme;
  }

  setMuted(muted) {
    this.state.muted = Boolean(muted);
    this._persist();
    this._notify('mute');
  }

  updateUser(patch) {
    this.state.user = { ...this.state.user, ...patch };
    this._persist();
    this._notify('user');
  }

  isFavorite(gameId) {
    return this.state.favorites.includes(gameId);
  }

  toggleFavorite(gameId) {
    if (this.isFavorite(gameId)) {
      this.state.favorites = this.state.favorites.filter((id) => id !== gameId);
    } else {
      this.state.favorites = [gameId, ...this.state.favorites];
    }
    this._persist();
    this._notify('favorite');
    return this.isFavorite(gameId);
  }

  recordPlayStart(gameId) {
    const prev = this.state.playHistory[gameId] || {
      playCount: 0,
      totalSeconds: 0,
      lastPlayedAt: 0,
    };
    this.state.playHistory[gameId] = {
      ...prev,
      playCount: prev.playCount + 1,
      lastPlayedAt: Date.now(),
    };
    this._persist();
    this._notify('history');
  }

  addPlayDuration(gameId, seconds) {
    if (!seconds || seconds <= 0) return;
    const prev = this.state.playHistory[gameId] || {
      playCount: 1,
      totalSeconds: 0,
      lastPlayedAt: Date.now(),
    };
    this.state.playHistory[gameId] = {
      ...prev,
      totalSeconds: prev.totalSeconds + Math.round(seconds),
      lastPlayedAt: Date.now(),
    };
    this._persist();
    this._notify('history');
  }

  recordScore(gameId, score, meta = {}) {
    const val = Math.max(0, Math.round(Number(score) || 0));
    const prev = this.state.scores[gameId];
    if (!prev || val >= prev.score) {
      this.state.scores[gameId] = {
        score: val,
        best: Math.max(val, prev?.best || 0),
        meta,
        updatedAt: Date.now(),
      };
    } else {
      this.state.scores[gameId] = {
        ...prev,
        score: prev.score,
        best: prev.best,
        meta: prev.meta,
        lastScore: val,
        updatedAt: Date.now(),
      };
    }
    this._persist();
    this._notify('score');
  }

  saveCloud(gameId, data) {
    this.state.cloudSaves[gameId] = {
      data,
      savedAt: Date.now(),
    };
    this._persist();
    this._notify('cloud');
  }

  getCloud(gameId) {
    return this.state.cloudSaves[gameId]?.data ?? null;
  }

  getCloudRecord(gameId) {
    return this.state.cloudSaves[gameId] || null;
  }

  clearCloud(gameId) {
    delete this.state.cloudSaves[gameId];
    this._persist();
    this._notify('cloud');
  }

  addReview(gameId, { rating, text }) {
    const hist = this.state.playHistory[gameId];
    const playMinutes = hist ? Math.max(0, Math.round(hist.totalSeconds / 60)) : 0;
    const item = {
      id: `u-${Date.now().toString(36)}`,
      author: this.state.user.nickname || 'Tap游客',
      avatar: this.state.user.avatar || '🎮',
      rating: Math.max(1, Math.min(5, Number(rating) || 5)),
      playMinutes,
      date: new Date().toISOString().slice(0, 10),
      text: text.trim(),
      likes: 0,
      isMine: true,
    };
    const list = this.state.reviews[gameId] || [];
    this.state.reviews[gameId] = [item, ...list];
    this._persist();
    this._notify('review');
    return item;
  }

  deleteReview(gameId, reviewId) {
    const list = this.state.reviews[gameId] || [];
    const next = list.filter((r) => !(r.id === reviewId && r.isMine));
    if (next.length === list.length) return false;
    this.state.reviews[gameId] = next;
    this._persist();
    this._notify('review');
    return true;
  }

  addSearchHistory(query) {
    const q = String(query || '').trim();
    if (!q) return;
    const dedup = this.state.searchHistory.filter((item) => item.toLowerCase() !== q.toLowerCase());
    this.state.searchHistory = [q, ...dedup].slice(0, 6);
    this._persist();
    this._notify('search');
  }

  clearSearchHistory() {
    this.state.searchHistory = [];
    this._persist();
    this._notify('search');
  }

  toggleReviewLike(reviewId) {
    this.state.likedReviews[reviewId] = !this.state.likedReviews[reviewId];
    this._persist();
    this._notify('reviewLike');
    return this.state.likedReviews[reviewId];
  }

  isReviewLiked(reviewId) {
    return Boolean(this.state.likedReviews[reviewId]);
  }

  getReviewsForGame(demo) {
    const userReviews = this.state.reviews[demo.id] || [];
    return [...userReviews, ...demo.seedReviews];
  }

  getComputedRating(demo) {
    const userReviews = this.state.reviews[demo.id] || [];
    if (!userReviews.length) {
      return {
        rating: demo.baseRating,
        dist: demo.ratingDist,
        reviewCount: demo.seedReviews.length + 120,
      };
    }
    const baseWeight = 20;
    const counts = demo.ratingDist.map((pct) => (pct / 100) * baseWeight);
    for (const r of userReviews) {
      const idx = 5 - Math.max(1, Math.min(5, r.rating));
      counts[idx] += 1;
    }
    const total = counts.reduce((a, b) => a + b, 0);
    const dist = counts.map((c) => Math.round((c / total) * 100));
    const weightedAvg =
      (counts[0] * 5 + counts[1] * 4 + counts[2] * 3 + counts[3] * 2 + counts[4] * 1) / total;
    return {
      rating: Number((weightedAvg * 2).toFixed(1)),
      dist,
      reviewCount: demo.seedReviews.length + 120 + userReviews.length,
    };
  }

  getMergedLeaderboard(demo) {
    const rows = demo.seedLeaderboard.map((r) => ({ ...r, isMe: false }));
    const mine = this.state.scores[demo.id];
    if (mine && mine.best > 0) {
      const metaLabel =
        mine.meta?.tier || mine.meta?.ending || mine.meta?.endings || (mine.meta?.turns ? `${mine.meta.turns} 回合` : '最高纪录');
      rows.push({
        uid: this.state.user.uid,
        name: `${this.state.user.nickname} (我)`,
        avatar: this.state.user.avatar,
        score: mine.best,
        meta: metaLabel,
        isMe: true,
      });
    }
    rows.sort((a, b) => b.score - a.score);
    return rows;
  }

  getTotalPlayCount(demo) {
    const local = this.state.playHistory[demo.id]?.playCount || 0;
    return demo.playCountBase + local;
  }

  getRecentPlayedDemos() {
    return Object.entries(this.state.playHistory)
      .sort((a, b) => (b[1].lastPlayedAt || 0) - (a[1].lastPlayedAt || 0))
      .map(([id, info]) => {
        const demo = DEMOS.find((d) => d.id === id);
        return demo ? { demo, info } : null;
      })
      .filter(Boolean);
  }
}

export const store = new PlatformStore();
