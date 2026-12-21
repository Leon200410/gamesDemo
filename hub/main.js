import { CATEGORIES, DEMOS, VIBES, formatPlays, formatSaveSummary, getDemoById } from './data.js';
import { store } from './store.js';
import { PlayerStage } from './player-stage.js';

const viewRoot = document.getElementById('view-root');
const searchInput = document.getElementById('global-search');
const searchClear = document.getElementById('search-clear');
const searchDropdown = document.getElementById('search-dropdown');
const sideRecentList = document.getElementById('side-recent-list');
const themeBtn = document.getElementById('btn-theme-toggle');
const navUserAvatar = document.getElementById('nav-user-avatar');
const navUserName = document.getElementById('nav-user-name');
const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2200);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function starsStr(n) {
  const full = Math.max(1, Math.min(5, Math.round(n)));
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}

// Prefetch demo pages silently on hover for instant open
const prefetched = new Set();
function prefetchDemo(href) {
  if (prefetched.has(href)) return;
  prefetched.add(href);
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = href;
  document.head.appendChild(link);
}

// View State
let heroIdx = 0;
let heroTimer = null;
let discoverCat = 'all';
let discoverSort = 'featured';
let chartTab = 'hot';
let catFilter = 'all';
let vibeFilter = 'all';
let libraryTab = 'recent';
let reviewDraftRating = 5;
let lastNonPlayHash = '#/discover';

const playerStage = new PlayerStage({
  rootEl: document.getElementById('player-stage'),
  showToast,
  onExit: (demo) => {
    playerStage.close();
    const target = demo ? `#/game/${demo.id}` : lastNonPlayHash || '#/discover';
    if (window.location.hash !== target) {
      window.location.hash = target;
    } else {
      renderRoute();
    }
  },
  onSwitchGame: (gameId) => {
    window.location.hash = `#/play/${gameId}`;
  },
});

function syncChrome() {
  const isDark = store.state.theme === 'dark';
  themeBtn.textContent = isDark ? '☀️' : '🌙';
  navUserAvatar.textContent = store.state.user.avatar;
  navUserName.textContent = store.state.user.nickname;

  const recent = store.getRecentPlayedDemos().slice(0, 5);
  if (!recent.length) {
    sideRecentList.innerHTML = `<div class="side-recent-empty">暂无记录</div>`;
  } else {
    sideRecentList.innerHTML = recent
      .map(
        ({ demo }) => `
      <a class="side-recent-item" href="#/play/${demo.id}" title="${escapeHtml(demo.title)}">
        <img src="${demo.icon}" alt="${escapeHtml(demo.shortTitle)}" />
        <span>${escapeHtml(demo.shortTitle)}</span>
      </a>
    `,
      )
      .join('');
  }
}

function setActiveNav(navKey) {
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.classList.toggle('active', Boolean(navKey) && el.dataset.nav === navKey);
  });
}

function buildGameCardHTML(demo) {
  const { rating } = store.getComputedRating(demo);
  const plays = formatPlays(store.getTotalPlayCount(demo));
  const fav = store.isFavorite(demo.id);

  return `
    <article class="game-card" data-prefetch="${demo.href}">
      <a class="card-cover-link" href="#/game/${demo.id}">
        <img src="${demo.cover}" alt="${escapeHtml(demo.title)}" loading="lazy" />
      </a>
      <div class="card-body">
        <div class="card-head">
          <a href="#/game/${demo.id}">
            <img class="card-icon" src="${demo.icon}" alt="${escapeHtml(demo.shortTitle)}" />
          </a>
          <div class="card-titles">
            <a href="#/game/${demo.id}">
              <h3 class="card-title">${escapeHtml(demo.title)}</h3>
            </a>
            <div class="card-sub">${escapeHtml(demo.categoryLabel)} · ${escapeHtml(demo.genre)}</div>
          </div>
          <div class="score-badge">
            <small>★</small>${rating.toFixed(1)}
          </div>
        </div>
        <p class="card-desc">${escapeHtml(demo.editorialQuote)}</p>
        <div class="card-foot">
          <span class="card-meta-line">${plays} 人玩过</span>
          <div class="card-actions">
            <button type="button" class="tp-icon-btn sm ${fav ? 'is-fav' : ''}" data-fav="${demo.id}" title="${fav ? '取消收藏' : '收藏'}">
              ${fav ? '♥' : '♡'}
            </button>
            <a class="tp-btn primary sm" href="#/play/${demo.id}">开始玩</a>
          </div>
        </div>
      </div>
    </article>
  `;
}

// ==================== Views ====================
function renderDiscover() {
  setActiveNav('discover');
  const heroDemo = DEMOS[heroIdx % DEMOS.length];
  const heroRate = store.getComputedRating(heroDemo);
  const heroPlays = formatPlays(store.getTotalPlayCount(heroDemo));

  let list = [...DEMOS];
  if (discoverCat !== 'all') list = list.filter((d) => d.categoryId === discoverCat);
  if (discoverSort === 'rating') {
    list.sort((a, b) => store.getComputedRating(b).rating - store.getComputedRating(a).rating);
  } else if (discoverSort === 'plays') {
    list.sort((a, b) => store.getTotalPlayCount(b) - store.getTotalPlayCount(a));
  }

  const featuredReviews = DEMOS.map((d) => ({ demo: d, review: store.getReviewsForGame(d)[0] }))
    .filter((x) => x.review)
    .slice(0, 3);

  viewRoot.innerHTML = `
    <section class="hero-card" aria-label="今日推荐">
      <img class="hero-bg" src="${heroDemo.cover}" alt="${escapeHtml(heroDemo.title)}" />
      <div class="hero-scrim"></div>
      <div class="hero-content">
        <div class="hero-kicker">今日推荐</div>
        <h1 class="hero-title">${escapeHtml(heroDemo.title)}</h1>
        <p class="hero-quote">${escapeHtml(heroDemo.editorialQuote)}</p>
        <div class="hero-meta">
          <span class="hero-rating">★ ${heroRate.rating.toFixed(1)}</span>
          <span>${escapeHtml(heroDemo.categoryLabel)}</span>
          <span>·</span>
          <span>${heroPlays} 人玩过</span>
        </div>
        <div class="hero-actions">
          <a class="tp-btn primary lg" href="#/play/${heroDemo.id}">▶ 开始玩</a>
          <a class="tp-btn ghost lg" href="#/game/${heroDemo.id}">查看详情</a>
        </div>
      </div>
      <div class="hero-strip">
        ${DEMOS.map(
          (d, idx) => `
          <button type="button" class="hero-thumb ${idx === heroIdx ? 'active' : ''}" data-hero-idx="${idx}">
            <img src="${d.icon}" alt="${escapeHtml(d.shortTitle)}" />
            <span>${escapeHtml(d.shortTitle)}</span>
          </button>
        `,
        ).join('')}
      </div>
    </section>

    <div class="section-head">
      <h2>精选游戏</h2>
    </div>

    <div class="filter-toolbar">
      <div class="chip-row">
        ${CATEGORIES.map(
          (c) => `
          <button type="button" class="filter-chip ${discoverCat === c.id ? 'active' : ''}" data-dcat="${c.id}">
            ${c.label}
          </button>
        `,
        ).join('')}
      </div>
      <select id="discover-sort" class="sort-select" aria-label="排序方式">
        <option value="featured" ${discoverSort === 'featured' ? 'selected' : ''}>推荐</option>
        <option value="rating" ${discoverSort === 'rating' ? 'selected' : ''}>评分最高</option>
        <option value="plays" ${discoverSort === 'plays' ? 'selected' : ''}>最多人玩</option>
      </select>
    </div>

    <section class="game-grid">${list.map(buildGameCardHTML).join('')}</section>

    <div class="section-head">
      <h2>玩家热评</h2>
    </div>
    <section class="community-grid">
      ${featuredReviews
        .map(
          ({ demo, review }) => `
        <article class="review-feed-card">
          <div class="rf-top">
            <span class="rf-avatar">${review.avatar}</span>
            <div class="rf-author">
              <strong>${escapeHtml(review.author)}</strong>
              <span>${review.playMinutes > 0 ? `已玩 ${review.playMinutes} 分钟` : review.date}</span>
            </div>
            <span class="rf-stars">${starsStr(review.rating)}</span>
          </div>
          <p class="rf-text">${escapeHtml(review.text)}</p>
          <a class="rf-game" href="#/game/${demo.id}">
            <img src="${demo.icon}" alt="${escapeHtml(demo.shortTitle)}" />
            <span>${escapeHtml(demo.title)}</span>
          </a>
        </article>
      `,
        )
        .join('')}
    </section>
  `;

  if (heroTimer) clearInterval(heroTimer);
  heroTimer = setInterval(() => {
    if (!window.location.hash || window.location.hash === '#/discover') {
      heroIdx = (heroIdx + 1) % DEMOS.length;
      renderDiscover();
    }
  }, 6500);
}

function renderCharts() {
  setActiveNav('charts');
  if (heroTimer) {
    clearInterval(heroTimer);
    heroTimer = null;
  }

  const rows = DEMOS.map((demo) => {
    const rate = store.getComputedRating(demo);
    const plays = store.getTotalPlayCount(demo);
    const topScore = store.getMergedLeaderboard(demo)[0]?.score || 0;
    const myBest = store.state.scores[demo.id]?.best || 0;
    return { demo, rate, plays, topScore, myBest };
  });

  if (chartTab === 'hot') {
    rows.sort((a, b) => b.plays - a.plays);
  } else if (chartTab === 'rating') {
    rows.sort((a, b) => b.rate.rating - a.rate.rating);
  } else {
    rows.sort((a, b) => b.myBest - a.myBest || b.topScore - a.topScore);
  }

  viewRoot.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <h2>排行榜</h2>
    </div>

    <div class="chart-tabs">
      <button type="button" class="filter-chip ${chartTab === 'hot' ? 'active' : ''}" data-chart-tab="hot">热门榜</button>
      <button type="button" class="filter-chip ${chartTab === 'rating' ? 'active' : ''}" data-chart-tab="rating">口碑榜</button>
      <button type="button" class="filter-chip ${chartTab === 'score' ? 'active' : ''}" data-chart-tab="score">高分榜</button>
    </div>

    <div class="chart-list">
      ${rows
        .map(({ demo, rate, plays, topScore, myBest }, idx) => {
          const statMain =
            chartTab === 'hot'
              ? formatPlays(plays)
              : chartTab === 'rating'
                ? rate.rating.toFixed(1)
                : (myBest || topScore).toLocaleString();
          const statSub =
            chartTab === 'hot'
              ? '人玩过'
              : chartTab === 'rating'
                ? `${rate.reviewCount} 人评分`
                : myBest > 0
                  ? `我的最佳 · ${demo.scoreUnit}`
                  : `榜首 · ${demo.scoreUnit}`;
          return `
            <article class="chart-row" data-prefetch="${demo.href}">
              <span class="chart-rank r-${idx + 1}">${idx + 1}</span>
              <a href="#/game/${demo.id}">
                <img class="chart-icon" src="${demo.icon}" alt="${escapeHtml(demo.shortTitle)}" />
              </a>
              <div class="chart-info">
                <a href="#/game/${demo.id}"><h3>${escapeHtml(demo.title)}</h3></a>
                <p>${escapeHtml(demo.editorialQuote)}</p>
                <div class="tag-row">
                  <span class="tag-pill">${escapeHtml(demo.categoryLabel)}</span>
                  <span class="tag-pill">${escapeHtml(demo.genre)}</span>
                </div>
              </div>
              <div class="chart-stat">
                <strong>${statMain}</strong>
                <span>${statSub}</span>
              </div>
              <a class="tp-btn primary sm" href="#/play/${demo.id}">开始玩</a>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderCategories() {
  setActiveNav('categories');
  if (heroTimer) {
    clearInterval(heroTimer);
    heroTimer = null;
  }

  const list = DEMOS.filter((d) => {
    if (catFilter !== 'all' && d.categoryId !== catFilter) return false;
    if (vibeFilter !== 'all' && !d.vibes.includes(vibeFilter)) return false;
    return true;
  });

  viewRoot.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <h2>分类</h2>
    </div>

    <div class="panel-card">
      <div style="margin-bottom:14px">
        <div class="side-section-title" style="padding-left:0">类型</div>
        <div class="chip-row">
          ${CATEGORIES.map(
            (c) => `
            <button type="button" class="filter-chip ${catFilter === c.id ? 'active' : ''}" data-cfilter="${c.id}">${c.label}</button>
          `,
          ).join('')}
        </div>
      </div>
      <div>
        <div class="side-section-title" style="padding-left:0">玩法偏好</div>
        <div class="chip-row">
          ${VIBES.map(
            (v) => `
            <button type="button" class="filter-chip ${vibeFilter === v.id ? 'active' : ''}" data-vfilter="${v.id}">${v.label}</button>
          `,
          ).join('')}
        </div>
      </div>
    </div>

    ${
      list.length
        ? `<section class="game-grid">${list.map(buildGameCardHTML).join('')}</section>`
        : `<div class="empty-state"><h3>暂无匹配的游戏</h3><p>试试切换其他类型或玩法偏好。</p></div>`
    }
  `;
}

function renderLibrary() {
  setActiveNav('library');
  if (heroTimer) {
    clearInterval(heroTimer);
    heroTimer = null;
  }

  const recent = store.getRecentPlayedDemos();
  const favDemos = store.state.favorites.map((id) => getDemoById(id)).filter(Boolean);
  const saveEntries = Object.entries(store.state.cloudSaves)
    .map(([id, rec]) => ({ demo: getDemoById(id), rec }))
    .filter((x) => x.demo);
  const totalSec = Object.values(store.state.playHistory).reduce(
    (sum, h) => sum + (h.totalSeconds || 0),
    0,
  );

  let bodyHtml = '';
  if (libraryTab === 'recent') {
    bodyHtml = recent.length
      ? `<section class="game-grid">${recent.map(({ demo }) => buildGameCardHTML(demo)).join('')}</section>`
      : `<div class="empty-state"><h3>还没有游玩记录</h3><p>去发现页挑一款游戏开始吧。</p><a class="tp-btn primary" href="#/discover">去发现</a></div>`;
  } else if (libraryTab === 'favorites') {
    bodyHtml = favDemos.length
      ? `<section class="game-grid">${favDemos.map(buildGameCardHTML).join('')}</section>`
      : `<div class="empty-state"><h3>收藏夹是空的</h3><p>点击游戏卡片上的爱心即可收藏。</p><a class="tp-btn primary" href="#/discover">去浏览</a></div>`;
  } else {
    bodyHtml = saveEntries.length
      ? `<div class="save-list">
          ${saveEntries
            .map(
              ({ demo, rec }) => `
            <div class="save-card">
              <div class="save-head">
                <img src="${demo.icon}" alt="${escapeHtml(demo.shortTitle)}" />
                <div>
                  <strong>${escapeHtml(demo.title)}</strong>
                  <span>更新于 ${new Date(rec.savedAt).toLocaleString()}</span>
                </div>
              </div>
              <div class="save-summary">${escapeHtml(formatSaveSummary(demo.id, rec.data))}</div>
              <div class="save-actions">
                <a class="tp-btn primary sm" href="#/play/${demo.id}">继续游玩</a>
                <button type="button" class="tp-btn ghost sm" data-clear-cloud="${demo.id}">重置</button>
              </div>
            </div>
          `,
            )
            .join('')}
        </div>`
      : `<div class="empty-state"><h3>暂无游戏进度</h3><p>游玩后进度会自动保存到这里，方便下次继续。</p></div>`;
  }

  viewRoot.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <div>
        <h2>我的游戏</h2>
        <p>${escapeHtml(store.state.user.avatar)} ${escapeHtml(store.state.user.nickname)} · ${escapeHtml(store.state.user.bio)}</p>
      </div>
    </div>

    <div class="stat-banner">
      <div class="stat-card"><span>玩过</span><strong>${recent.length}</strong></div>
      <div class="stat-card"><span>累计时长</span><strong>${Math.max(0, Math.round(totalSec / 60))} 分钟</strong></div>
      <div class="stat-card"><span>收藏</span><strong>${favDemos.length}</strong></div>
    </div>

    <div class="chart-tabs">
      <button type="button" class="filter-chip ${libraryTab === 'recent' ? 'active' : ''}" data-lib-tab="recent">最近游玩</button>
      <button type="button" class="filter-chip ${libraryTab === 'favorites' ? 'active' : ''}" data-lib-tab="favorites">我的收藏</button>
      <button type="button" class="filter-chip ${libraryTab === 'cloud' ? 'active' : ''}" data-lib-tab="cloud">游戏进度</button>
    </div>

    ${bodyHtml}
  `;
}

function renderGameDetail(gameId) {
  setActiveNav('');
  if (heroTimer) {
    clearInterval(heroTimer);
    heroTimer = null;
  }

  const demo = getDemoById(gameId);
  if (!demo) {
    viewRoot.innerHTML = `<div class="empty-state"><h3>未找到该游戏</h3><a class="tp-btn primary" href="#/discover">返回发现页</a></div>`;
    return;
  }

  const { rating, dist, reviewCount } = store.getComputedRating(demo);
  const fav = store.isFavorite(demo.id);
  const reviews = store.getReviewsForGame(demo);
  const leaderboard = store.getMergedLeaderboard(demo);
  const plays = formatPlays(store.getTotalPlayCount(demo));
  const myHist = store.state.playHistory[demo.id];
  const myMinutes = myHist ? Math.max(0, Math.round(myHist.totalSeconds / 60)) : 0;

  viewRoot.innerHTML = `
    <a href="#/discover" class="breadcrumb">← 返回</a>

    <section class="detail-hero">
      <img class="detail-hero-bg" src="${demo.cover}" alt="" />
      <div class="detail-hero-inner">
        <img class="detail-icon" src="${demo.icon}" alt="${escapeHtml(demo.title)}" />
        <div class="detail-main">
          <h1>${escapeHtml(demo.title)}</h1>
          <div class="detail-dev">${escapeHtml(demo.developer)} · ${escapeHtml(demo.categoryLabel)}</div>
          <div class="detail-stats">
            <span class="detail-score">${rating.toFixed(1)}<small>分</small></span>
            <span>${plays} 人玩过</span>
            <span>${reviewCount} 条评价</span>
          </div>
        </div>
        <div class="detail-cta">
          <a class="tp-btn primary lg" href="#/play/${demo.id}">▶ 开始玩</a>
          <button type="button" class="tp-btn ghost lg ${fav ? 'is-fav' : ''}" data-fav="${demo.id}">
            ${fav ? '♥ 已收藏' : '♡ 收藏'}
          </button>
          <button type="button" class="tp-btn ghost lg" id="btn-share-detail">分享</button>
        </div>
      </div>
    </section>

    <div class="detail-grid">
      <div>
        <section class="panel-card">
          <h3>游戏截图</h3>
          <div class="gallery-strip">
            ${demo.screenshots
              .map(
                (s) => `
              <button type="button" class="gallery-item" data-lightbox="${s.url}" data-caption="${escapeHtml(s.caption)}">
                <img src="${s.url}" alt="${escapeHtml(s.caption)}" />
                <span>${escapeHtml(s.caption)}</span>
              </button>
            `,
              )
              .join('')}
          </div>
        </section>

        <section class="panel-card">
          <h3>简介</h3>
          <p class="detail-desc">${escapeHtml(demo.desc)}</p>
          <div class="tag-row" style="margin-bottom:14px">
            ${demo.tags.map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join('')}
          </div>
          <div class="dev-note">
            <strong>开发者的话</strong>
            ${escapeHtml(demo.devNote)}
          </div>
        </section>

        <section class="panel-card">
          <h3>玩家评价 (${reviews.length})</h3>
          <form id="review-form" class="review-form" data-game-id="${demo.id}">
            <div class="star-picker">
              <span>评分</span>
              ${[1, 2, 3, 4, 5]
                .map(
                  (n) => `
                <button type="button" class="star-btn ${n <= reviewDraftRating ? 'active' : ''}" data-star="${n}" aria-label="${n} 星">★</button>
              `,
                )
                .join('')}
            </div>
            <textarea id="review-text" placeholder="说说你玩这款游戏的感受..."></textarea>
            <div class="review-form-foot">
              <span>${myMinutes > 0 ? `已玩 ${myMinutes} 分钟` : ''}</span>
              <button type="submit" class="tp-btn primary sm">发布</button>
            </div>
          </form>

          <div>
            ${reviews
              .map((r) => {
                const liked = store.isReviewLiked(r.id);
                const likeCount = r.likes + (liked ? 1 : 0);
                return `
                  <article class="review-item">
                    <div class="review-head">
                      <span class="rf-avatar">${r.avatar}</span>
                      <div class="rf-author">
                        <strong>${escapeHtml(r.author)}</strong>
                        <span>${r.playMinutes > 0 ? `已玩 ${r.playMinutes} 分钟 · ` : ''}${r.date}</span>
                      </div>
                      <span class="rf-stars">${starsStr(r.rating)}</span>
                    </div>
                    <p class="review-text">${escapeHtml(r.text)}</p>
                    <div class="review-foot">
                      <span></span>
                      <button type="button" class="like-btn ${liked ? 'liked' : ''}" data-like-review="${r.id}">
                        👍 ${likeCount}
                      </button>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        </section>
      </div>

      <aside>
        <section class="panel-card">
          <h3>评分</h3>
          <div class="rating-box">
            <div class="rating-big">
              <strong>${rating.toFixed(1)}</strong>
              <span>${reviewCount} 人</span>
            </div>
            <div class="rating-bars">
              ${dist
                .map(
                  (pct, idx) => `
                <div class="rbar-row">
                  <span>${5 - idx}★</span>
                  <div class="rbar-track"><div class="rbar-fill" style="width:${pct}%"></div></div>
                  <span class="mono" style="width:30px;text-align:right">${pct}%</span>
                </div>
              `,
                )
                .join('')}
            </div>
          </div>
        </section>

        <section class="panel-card">
          <h3>排行榜</h3>
          <div class="ps-rank-list" style="gap:8px">
            ${leaderboard
              .map(
                (r, idx) => `
              <div class="mini-rank-row ${r.isMe ? 'is-me' : ''}">
                <span class="chart-rank r-${idx + 1}" style="width:24px;height:24px;font-size:12px">${idx + 1}</span>
                <span>${r.avatar}</span>
                <div style="flex:1;min-width:0">
                  <strong style="display:block;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(r.name)}</strong>
                  <small style="font-size:11px;color:var(--muted)">${escapeHtml(r.meta || '')}</small>
                </div>
                <strong class="mono" style="font-size:13px;color:var(--brand-text)">${r.score.toLocaleString()}</strong>
              </div>
            `,
              )
              .join('')}
          </div>
        </section>

        <section class="panel-card">
          <h3>游戏信息</h3>
          <div class="kv-list">
            <div class="kv-row"><span>开发商</span><strong>${escapeHtml(demo.developer)}</strong></div>
            <div class="kv-row"><span>类型</span><strong>${escapeHtml(demo.categoryLabel)}</strong></div>
            <div class="kv-row"><span>存档</span><strong>自动云端保存</strong></div>
            <div class="kv-row"><span>支持</span><strong>电脑 / 手机</strong></div>
          </div>
        </section>
      </aside>
    </div>
  `;

  const shareBtn = document.getElementById('btn-share-detail');
  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      const url = `${window.location.origin}${window.location.pathname}#/game/${demo.id}`;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // ignore clipboard error
      }
      showToast('已复制分享链接');
    });
  }
}

// ==================== Hash Router ====================
function renderRoute() {
  const hash = window.location.hash || '#/discover';
  const playMatch = hash.match(/^#\/play\/([^/?]+)/);
  if (playMatch) {
    const ok = playerStage.open(playMatch[1]);
    if (!ok) {
      window.location.hash = '#/discover';
    }
    return;
  }

  if (!playerStage.rootEl.classList.contains('hidden')) {
    playerStage.close();
  }
  lastNonPlayHash = hash;

  const gameMatch = hash.match(/^#\/game\/([^/?]+)/);
  if (gameMatch) {
    renderGameDetail(gameMatch[1]);
    window.scrollTo({ top: 0 });
    return;
  }

  if (hash.startsWith('#/charts')) {
    renderCharts();
  } else if (hash.startsWith('#/categories')) {
    renderCategories();
  } else if (hash.startsWith('#/library')) {
    renderLibrary();
  } else {
    renderDiscover();
  }
  window.scrollTo({ top: 0 });
}

// ==================== Event Delegation ====================
viewRoot.addEventListener('click', (e) => {
  const favBtn = e.target.closest('[data-fav]');
  if (favBtn) {
    e.preventDefault();
    const added = store.toggleFavorite(favBtn.dataset.fav);
    showToast(added ? '已收藏' : '已取消收藏');
    renderRoute();
    return;
  }

  const heroBtn = e.target.closest('[data-hero-idx]');
  if (heroBtn) {
    heroIdx = Number(heroBtn.dataset.heroIdx) || 0;
    renderDiscover();
    return;
  }

  const dcatBtn = e.target.closest('[data-dcat]');
  if (dcatBtn) {
    discoverCat = dcatBtn.dataset.dcat;
    renderDiscover();
    return;
  }

  const cTab = e.target.closest('[data-chart-tab]');
  if (cTab) {
    chartTab = cTab.dataset.chartTab;
    renderCharts();
    return;
  }

  const cfBtn = e.target.closest('[data-cfilter]');
  if (cfBtn) {
    catFilter = cfBtn.dataset.cfilter;
    renderCategories();
    return;
  }

  const vfBtn = e.target.closest('[data-vfilter]');
  if (vfBtn) {
    vibeFilter = vfBtn.dataset.vfilter;
    renderCategories();
    return;
  }

  const libBtn = e.target.closest('[data-lib-tab]');
  if (libBtn) {
    libraryTab = libBtn.dataset.libTab;
    renderLibrary();
    return;
  }

  const clearCloudBtn = e.target.closest('[data-clear-cloud]');
  if (clearCloudBtn) {
    store.clearCloud(clearCloudBtn.dataset.clearCloud);
    showToast('已重置进度');
    renderLibrary();
    return;
  }

  const lbBtn = e.target.closest('[data-lightbox]');
  if (lbBtn) {
    document.getElementById('lightbox-img').src = lbBtn.dataset.lightbox;
    document.getElementById('lightbox-caption').textContent = lbBtn.dataset.caption || '';
    document.getElementById('lightbox-modal').classList.remove('hidden');
    return;
  }

  const starBtn = e.target.closest('[data-star]');
  if (starBtn) {
    reviewDraftRating = Number(starBtn.dataset.star) || 5;
    viewRoot.querySelectorAll('[data-star]').forEach((s) => {
      s.classList.toggle('active', Number(s.dataset.star) <= reviewDraftRating);
    });
    return;
  }

  const likeBtn = e.target.closest('[data-like-review]');
  if (likeBtn) {
    store.toggleReviewLike(likeBtn.dataset.likeReview);
    const gameMatch = (window.location.hash || '').match(/^#\/game\/([^/?]+)/);
    if (gameMatch) renderGameDetail(gameMatch[1]);
  }
});

viewRoot.addEventListener('change', (e) => {
  if (e.target.id === 'discover-sort') {
    discoverSort = e.target.value;
    renderDiscover();
  }
});

viewRoot.addEventListener('submit', (e) => {
  if (e.target.id === 'review-form') {
    e.preventDefault();
    const gameId = e.target.dataset.gameId;
    const textEl = document.getElementById('review-text');
    const text = (textEl?.value || '').trim();
    if (!text) {
      showToast('请输入评价内容');
      textEl?.focus();
      return;
    }
    store.addReview(gameId, { rating: reviewDraftRating, text });
    reviewDraftRating = 5;
    showToast('已发布评价');
    renderGameDetail(gameId);
  }
});

viewRoot.addEventListener(
  'pointerenter',
  (e) => {
    const target = e.target.closest?.('[data-prefetch]');
    if (target) prefetchDemo(target.dataset.prefetch);
  },
  true,
);

// ==================== Search Autocomplete ====================
function renderSearchResults(q) {
  const query = q.trim().toLowerCase();
  searchClear.classList.toggle('hidden', !query);
  if (!query) {
    searchDropdown.classList.add('hidden');
    return;
  }
  const matches = DEMOS.filter((d) =>
    [d.title, d.categoryLabel, d.genre, ...d.tags].join(' ').toLowerCase().includes(query),
  );
  if (!matches.length) {
    searchDropdown.innerHTML = `<div class="search-empty">未找到相关游戏</div>`;
  } else {
    searchDropdown.innerHTML = matches
      .map((d) => {
        const { rating } = store.getComputedRating(d);
        return `
          <button type="button" class="search-item" data-search-go="${d.id}">
            <img src="${d.icon}" alt="${escapeHtml(d.shortTitle)}" />
            <div class="search-item-info">
              <strong>${escapeHtml(d.title)}</strong>
              <span>${escapeHtml(d.categoryLabel)} · ${escapeHtml(d.genre)}</span>
            </div>
            <span class="search-item-rating">★ ${rating.toFixed(1)}</span>
          </button>
        `;
      })
      .join('');
  }
  searchDropdown.classList.remove('hidden');
}

searchInput.addEventListener('input', () => renderSearchResults(searchInput.value));
searchInput.addEventListener('focus', () => {
  if (searchInput.value.trim()) renderSearchResults(searchInput.value);
});
searchClear.addEventListener('click', () => {
  searchInput.value = '';
  renderSearchResults('');
  searchInput.focus();
});
searchDropdown.addEventListener('click', (e) => {
  const item = e.target.closest('[data-search-go]');
  if (!item) return;
  searchDropdown.classList.add('hidden');
  searchInput.value = '';
  searchClear.classList.add('hidden');
  window.location.hash = `#/game/${item.dataset.searchGo}`;
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.topbar-search')) {
    searchDropdown.classList.add('hidden');
  }
});

// ==================== Theme & Profile ====================
themeBtn.addEventListener('click', () => {
  const next = store.toggleTheme();
  showToast(next === 'dark' ? '已切换为深色外观' : '已切换为浅色外观');
});

const AVATARS = ['🎮', '🦊', '🐱', '🍸', '🚀', '🎧', '🌟', '🃏'];
let draftAvatar = store.state.user.avatar;
const avatarPicker = document.getElementById('avatar-picker');

function renderAvatarPicker() {
  avatarPicker.innerHTML = AVATARS.map(
    (a) => `<button type="button" class="avatar-opt ${a === draftAvatar ? 'active' : ''}" data-avatar="${a}">${a}</button>`,
  ).join('');
}

document.getElementById('btn-profile').addEventListener('click', () => {
  draftAvatar = store.state.user.avatar;
  document.getElementById('input-nickname').value = store.state.user.nickname;
  document.getElementById('input-bio').value = store.state.user.bio;
  renderAvatarPicker();
  document.getElementById('profile-modal').classList.remove('hidden');
});

avatarPicker.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-avatar]');
  if (!btn) return;
  draftAvatar = btn.dataset.avatar;
  renderAvatarPicker();
});

document.getElementById('profile-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const nickname = document.getElementById('input-nickname').value.trim() || '玩家';
  const bio = document.getElementById('input-bio').value.trim() || '发现好游戏';
  store.updateUser({ avatar: draftAvatar, nickname, bio });
  playerStage.syncUser();
  document.getElementById('profile-modal').classList.add('hidden');
  showToast('已保存资料');
  if ((window.location.hash || '').startsWith('#/library')) renderLibrary();
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.close).classList.add('hidden');
  });
});

document.querySelectorAll('.tp-modal').forEach((modal) => {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });
});

// ==================== Shortcuts ====================
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.tp-modal').forEach((m) => m.classList.add('hidden'));
    searchDropdown.classList.add('hidden');
    return;
  }
  if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if (e.key === '/') {
    e.preventDefault();
    searchInput.focus();
  }
});

window.addEventListener('hashchange', renderRoute);
store.subscribe(syncChrome);

syncChrome();
renderRoute();
