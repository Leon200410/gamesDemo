import { CATEGORIES, DEMOS, TECH_BENCHMARKS, formatPlays, getDemoById } from './data.js';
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
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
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

// Track prefetched demo URLs on hover
const prefetched = new Set();
function prefetchDemo(href) {
  if (prefetched.has(href)) return;
  prefetched.add(href);
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = href;
  document.head.appendChild(link);
}

// UI State
let heroIdx = 0;
let heroTimer = null;
let discoverCat = 'all';
let discoverSort = 'featured';
let chartTab = 'hot';
let catFilter = 'all';
let engineFilter = 'all';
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

  const recent = store.getRecentPlayedDemos().slice(0, 4);
  if (!recent.length) {
    sideRecentList.innerHTML = `<div class="side-recent-empty">点击任意游戏“秒玩”，记录将自动同步至此</div>`;
  } else {
    sideRecentList.innerHTML = recent
      .map(
        ({ demo }) => `
      <a class="side-recent-item" href="#/play/${demo.id}" title="继续游玩 ${escapeHtml(demo.title)}">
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
    el.classList.toggle('active', el.dataset.nav === navKey);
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
        <div class="card-cover-badges">
          <span class="badge-glass">${escapeHtml(demo.categoryLabel)}</span>
          <span class="badge-key">[${demo.key}]</span>
        </div>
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
            <div class="card-sub">
              <span>${escapeHtml(demo.engineTag)}</span>
              <span>·</span>
              <span>${demo.coldStart}</span>
            </div>
          </div>
          <div class="score-badge" title="TapTap 综合评分">
            <small>★</small>${rating.toFixed(1)}
          </div>
        </div>
        <p class="card-desc">${escapeHtml(demo.desc)}</p>
        <div class="tag-row">
          ${demo.tags.slice(0, 3).map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join('')}
        </div>
        <div class="card-foot">
          <span class="card-meta-line">${plays} 人玩过 · ${demo.bundleSize}</span>
          <div class="card-actions">
            <button type="button" class="tp-icon-btn sm ${fav ? 'is-fav' : ''}" data-fav="${demo.id}" title="${fav ? '取消收藏' : '收藏'}">
              ${fav ? '♥' : '♡'}
            </button>
            <a class="tp-btn primary sm" href="#/play/${demo.id}">秒玩</a>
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

  let list = [...DEMOS];
  if (discoverCat !== 'all') list = list.filter((d) => d.categoryId === discoverCat);
  if (discoverSort === 'rating') {
    list.sort((a, b) => store.getComputedRating(b).rating - store.getComputedRating(a).rating);
  } else if (discoverSort === 'plays') {
    list.sort((a, b) => store.getTotalPlayCount(b) - store.getTotalPlayCount(a));
  }

  const featuredReviews = DEMOS.slice(0, 6)
    .map((d) => ({ demo: d, review: store.getReviewsForGame(d)[0] }))
    .filter((x) => x.review)
    .slice(0, 3);

  viewRoot.innerHTML = `
    <section class="hero-card" aria-label="今日推荐">
      <img class="hero-bg" src="${heroDemo.cover}" alt="${escapeHtml(heroDemo.title)}" />
      <div class="hero-scrim"></div>
      <div class="hero-content">
        <div class="hero-kicker">今日编辑推荐 · GAME OF THE DAY</div>
        <h1 class="hero-title">${escapeHtml(heroDemo.title)}</h1>
        <p class="hero-quote">${escapeHtml(heroDemo.editorialQuote)}</p>
        <div class="hero-meta">
          <span class="hero-rating">★ ${heroRate.rating.toFixed(1)}</span>
          <span>${escapeHtml(heroDemo.categoryLabel)}</span>
          <span>·</span>
          <span>${escapeHtml(heroDemo.engine)}</span>
          <span>·</span>
          <span>首包 ${heroDemo.bundleSize}</span>
        </div>
        <div class="hero-actions">
          <a class="tp-btn primary lg" href="#/play/${heroDemo.id}">▶ 立即秒玩（4399 沙盒）</a>
          <a class="tp-btn ghost lg" href="#/game/${heroDemo.id}">查看详情与评测</a>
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
      <div>
        <h2>精品 3D 小游戏矩阵</h2>
        <p>悬停预取资源，点击“秒玩”在受控 iframe 沙盒中零刷新启动；按键盘 1–6 可快捷开玩</p>
      </div>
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
        <option value="featured" ${discoverSort === 'featured' ? 'selected' : ''}>编辑精选</option>
        <option value="rating" ${discoverSort === 'rating' ? 'selected' : ''}>评分最高</option>
        <option value="plays" ${discoverSort === 'plays' ? 'selected' : ''}>最多游玩</option>
      </select>
    </div>

    <section class="game-grid">${list.map(buildGameCardHTML).join('')}</section>

    <div class="section-head">
      <div>
        <h2>玩家真声音</h2>
        <p>来自真实游玩时长与社区口碑的精选短评</p>
      </div>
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
              <span>${review.playMinutes > 0 ? `已玩 ${review.playMinutes} 分钟` : '云试玩'} · ${review.date}</span>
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

  let rows = DEMOS.map((demo) => {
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
      <div>
        <h2>TapPlay 3D 综合排行榜</h2>
        <p>实时聚合热度、玩家评分与 4399 h5api 上报的最高分成绩</p>
      </div>
    </div>

    <div class="chart-tabs">
      <button type="button" class="filter-chip ${chartTab === 'hot' ? 'active' : ''}" data-chart-tab="hot">🔥 热门畅玩榜</button>
      <button type="button" class="filter-chip ${chartTab === 'rating' ? 'active' : ''}" data-chart-tab="rating">★ 高分口碑榜</button>
      <button type="button" class="filter-chip ${chartTab === 'score' ? 'active' : ''}" data-chart-tab="score">🏆 h5api 实测最高分</button>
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
              ? '累计试玩'
              : chartTab === 'rating'
                ? `${rate.reviewCount} 条评价`
                : myBest > 0
                  ? `我的记录 · ${demo.scoreUnit}`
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
                  <span class="tag-pill">${escapeHtml(demo.engineTag)}</span>
                  <span class="tag-pill">首包 ${demo.bundleSize}</span>
                </div>
              </div>
              <div class="chart-stat">
                <strong>${statMain}</strong>
                <span>${statSub}</span>
              </div>
              <div class="card-actions">
                <a class="tp-btn ghost sm" href="#/game/${demo.id}">详情</a>
                <a class="tp-btn primary sm" href="#/play/${demo.id}">秒玩</a>
              </div>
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

  const engines = [
    { id: 'all', label: '全部技术栈' },
    { id: 'three', label: 'Three.js PBR' },
    { id: 'matter', label: 'Matter.js 物理' },
    { id: 'webgl2', label: 'WebGL2 Shader' },
  ];

  const list = DEMOS.filter((d) => {
    if (catFilter !== 'all' && d.categoryId !== catFilter) return false;
    if (engineFilter === 'three' && !d.engine.includes('Three.js')) return false;
    if (engineFilter === 'matter' && !d.engine.includes('Matter.js')) return false;
    if (engineFilter === 'webgl2' && !d.engine.includes('WebGL2')) return false;
    return true;
  });

  viewRoot.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <div>
        <h2>分类与 3D 技术栈筛选</h2>
        <p>按游戏品类与底层 Web 渲染方案双维度定位可复用的技术验证样本</p>
      </div>
    </div>

    <div class="panel-card">
      <div style="margin-bottom:12px">
        <div class="side-section-title" style="padding-left:0">按游戏品类</div>
        <div class="chip-row">
          ${CATEGORIES.map(
            (c) => `
            <button type="button" class="filter-chip ${catFilter === c.id ? 'active' : ''}" data-cfilter="${c.id}">${c.label}</button>
          `,
          ).join('')}
        </div>
      </div>
      <div>
        <div class="side-section-title" style="padding-left:0">按底层引擎</div>
        <div class="chip-row">
          ${engines
            .map(
              (e) => `
            <button type="button" class="filter-chip ${engineFilter === e.id ? 'active' : ''}" data-efilter="${e.id}">${e.label}</button>
          `,
            )
            .join('')}
        </div>
      </div>
    </div>

    ${
      list.length
        ? `<section class="game-grid">${list.map(buildGameCardHTML).join('')}</section>`
        : `<div class="empty-state"><h3>暂无匹配的游戏</h3><p>换一个品类或引擎筛选条件试试。</p></div>`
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
  const myReviewCount = Object.values(store.state.reviews).reduce(
    (sum, arr) => sum + arr.length,
    0,
  );

  let bodyHtml = '';
  if (libraryTab === 'recent') {
    bodyHtml = recent.length
      ? `<section class="game-grid">${recent.map(({ demo }) => buildGameCardHTML(demo)).join('')}</section>`
      : `<div class="empty-state"><h3>还没有游玩记录</h3><p>前往发现页点击任意游戏的“秒玩”，沙盒时长和成绩都会自动保存。</p><a class="tp-btn primary" href="#/discover">去发现页逛逛</a></div>`;
  } else if (libraryTab === 'favorites') {
    bodyHtml = favDemos.length
      ? `<section class="game-grid">${favDemos.map(buildGameCardHTML).join('')}</section>`
      : `<div class="empty-state"><h3>收藏夹还是空的</h3><p>点击游戏卡片上的爱心图标即可加入我的收藏。</p><a class="tp-btn primary" href="#/discover">浏览游戏</a></div>`;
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
                  <span>同步于 ${new Date(rec.savedAt).toLocaleString()}</span>
                </div>
                <button type="button" class="tp-btn ghost sm" data-clear-cloud="${demo.id}">清除</button>
              </div>
              <pre class="code-preview">${escapeHtml(JSON.stringify(rec.data, null, 2))}</pre>
            </div>
          `,
            )
            .join('')}
        </div>`
      : `<div class="empty-state"><h3>暂无 4399 云存档快照</h3><p>游玩时调用 <code>h5api.saveCloudData()</code> 后会统一保存在这里，支持跨刷新恢复与管理。</p></div>`;
  }

  viewRoot.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <div>
        <h2>我的游戏与云存档</h2>
        <p>${escapeHtml(store.state.user.avatar)} ${escapeHtml(store.state.user.nickname)} · ${escapeHtml(store.state.user.bio)}</p>
      </div>
    </div>

    <div class="stat-banner">
      <div class="stat-card"><span>体验过游戏</span><strong>${recent.length} / ${DEMOS.length}</strong></div>
      <div class="stat-card"><span>累计游玩时长</span><strong>${Math.max(0, Math.round(totalSec / 60))} 分钟</strong></div>
      <div class="stat-card"><span>收藏 / 想玩</span><strong>${favDemos.length}</strong></div>
      <div class="stat-card"><span>发表评测数</span><strong>${myReviewCount}</strong></div>
    </div>

    <div class="chart-tabs">
      <button type="button" class="filter-chip ${libraryTab === 'recent' ? 'active' : ''}" data-lib-tab="recent">最近游玩 (${recent.length})</button>
      <button type="button" class="filter-chip ${libraryTab === 'favorites' ? 'active' : ''}" data-lib-tab="favorites">我的收藏 (${favDemos.length})</button>
      <button type="button" class="filter-chip ${libraryTab === 'cloud' ? 'active' : ''}" data-lib-tab="cloud">4399 云存档 (${saveEntries.length})</button>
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
  const cloudRec = store.getCloudRecord(demo.id);
  const plays = formatPlays(store.getTotalPlayCount(demo));
  const myHist = store.state.playHistory[demo.id];
  const myMinutes = myHist ? Math.max(0, Math.round(myHist.totalSeconds / 60)) : 0;

  viewRoot.innerHTML = `
    <a href="#/discover" class="breadcrumb">← 返回发现页</a>

    <section class="detail-hero">
      <img class="detail-hero-bg" src="${demo.cover}" alt="" />
      <div class="detail-hero-inner">
        <img class="detail-icon" src="${demo.icon}" alt="${escapeHtml(demo.title)}" />
        <div class="detail-main">
          <h1>${escapeHtml(demo.title)}</h1>
          <div class="detail-dev">${escapeHtml(demo.developer)} · ${escapeHtml(demo.categoryLabel)} · ${escapeHtml(demo.genre)}</div>
          <div class="detail-stats">
            <span class="detail-score">${rating.toFixed(1)}<small>分</small></span>
            <span>${plays} 人玩过</span>
            <span>${reviewCount} 条评价</span>
            <span>首包 ${demo.bundleSize} · ${demo.coldStart}</span>
          </div>
        </div>
        <div class="detail-cta">
          <a class="tp-btn primary lg" href="#/play/${demo.id}">▶ 立即秒玩</a>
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
          <h3>实机画面与美术预览</h3>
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
          <h3>游戏简介</h3>
          <p class="detail-desc">${escapeHtml(demo.desc)}</p>
          <div class="tag-row" style="margin-bottom:14px">
            ${demo.tags.map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join('')}
          </div>
          <div class="dev-note">
            <strong>来自开发者 · 技术选型说明</strong>
            ${escapeHtml(demo.devNote)}
          </div>
        </section>

        <section class="panel-card">
          <h3>玩家评价 (${reviews.length})</h3>
          <form id="review-form" class="review-form" data-game-id="${demo.id}">
            <div class="star-picker">
              <span>点击打星</span>
              ${[1, 2, 3, 4, 5]
                .map(
                  (n) => `
                <button type="button" class="star-btn ${n <= reviewDraftRating ? 'active' : ''}" data-star="${n}" aria-label="${n} 星">★</button>
              `,
                )
                .join('')}
            </div>
            <textarea id="review-text" placeholder="分享你的真实试玩体验、手感或优化建议..."></textarea>
            <div class="review-form-foot">
              <span>发布时将自动标注：${myMinutes > 0 ? `已玩 ${myMinutes} 分钟` : '云试玩'}</span>
              <button type="submit" class="tp-btn primary sm">发布评价</button>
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
                        <strong>${escapeHtml(r.author)}${r.isMine ? ' · 我的评价' : ''}</strong>
                        <span>${r.playMinutes > 0 ? `已玩 ${r.playMinutes} 分钟` : '云试玩'} · ${r.date}</span>
                      </div>
                      <span class="rf-stars">${starsStr(r.rating)}</span>
                    </div>
                    <p class="review-text">${escapeHtml(r.text)}</p>
                    <div class="review-foot">
                      <span>TapTap 玩家验证</span>
                      <button type="button" class="like-btn ${liked ? 'liked' : ''}" data-like-review="${r.id}">
                        👍 有用 ${likeCount}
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
          <h3>评分分布</h3>
          <div class="rating-box">
            <div class="rating-big">
              <strong>${rating.toFixed(1)}</strong>
              <span>${reviewCount} 人评分</span>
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
          <h3>🏆 实时平台榜单 (${demo.scoreUnit})</h3>
          <div class="ps-rank-list" style="gap:8px">
            ${leaderboard
              .map(
                (r, idx) => `
              <div class="chart-row" style="padding:9px 10px;gap:10px;box-shadow:none;background:${r.isMe ? 'var(--brand-soft)' : 'var(--surface-2)'}">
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
          <h3>技术参数 & 4399 能力</h3>
          <div class="kv-list">
            <div class="kv-row"><span>渲染引擎</span><strong>${escapeHtml(demo.engine)}</strong></div>
            <div class="kv-row"><span>首包体积</span><strong class="mono">${demo.bundleSize}</strong></div>
            <div class="kv-row"><span>冷启动速度</span><strong class="mono">${demo.coldStart}</strong></div>
            <div class="kv-row"><span>默认视口</span><strong>${demo.preferredViewport === 'portrait' ? '手机竖屏 9:16' : 'PC 宽屏'}</strong></div>
            <div class="kv-row"><span>社交裂变钩子</span><strong>${escapeHtml(demo.shareHook)}</strong></div>
            <div class="kv-row"><span>云存档状态</span><strong>${cloudRec ? '已同步 ✓' : '未写入'}</strong></div>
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
      showToast(`已复制《${demo.shortTitle}》详情页分享链接`);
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
    showToast(added ? '已加入「我的收藏」' : '已取消收藏');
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

  const efBtn = e.target.closest('[data-efilter]');
  if (efBtn) {
    engineFilter = efBtn.dataset.efilter;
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
    showToast('已清除该游戏的云存档快照');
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
    const liked = store.toggleReviewLike(likeBtn.dataset.likeReview);
    showToast(liked ? '感谢你的点赞反馈' : '已取消点赞');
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
      showToast('请输入评价内容后再发布');
      textEl?.focus();
      return;
    }
    store.addReview(gameId, { rating: reviewDraftRating, text });
    reviewDraftRating = 5;
    showToast('评价已发布并实时更新综合评分');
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
    [d.title, d.categoryLabel, d.genre, d.engine, ...d.tags].join(' ').toLowerCase().includes(query),
  );
  if (!matches.length) {
    searchDropdown.innerHTML = `<div class="search-empty">未找到与“${escapeHtml(q)}”相关的游戏</div>`;
  } else {
    searchDropdown.innerHTML = matches
      .map((d) => {
        const { rating } = store.getComputedRating(d);
        return `
          <button type="button" class="search-item" data-search-go="${d.id}">
            <img src="${d.icon}" alt="${escapeHtml(d.shortTitle)}" />
            <div class="search-item-info">
              <strong>${escapeHtml(d.title)}</strong>
              <span>${escapeHtml(d.categoryLabel)} · ${escapeHtml(d.engineTag)}</span>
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

// ==================== Modals, Theme & Profile ====================
themeBtn.addEventListener('click', () => {
  const next = store.toggleTheme();
  showToast(next === 'dark' ? '已切换至深色模式' : '已切换至 TapTap 清新亮色模式');
});

document.getElementById('btn-open-arch').addEventListener('click', () => {
  document.getElementById('arch-modal').classList.remove('hidden');
});

document.getElementById('arch-tabs').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-arch-tab]');
  if (!btn) return;
  const tab = btn.dataset.archTab;
  document.querySelectorAll('[data-arch-tab]').forEach((b) => b.classList.toggle('active', b === btn));
  document.getElementById('arch-tab-platform').classList.toggle('hidden', tab !== 'platform');
  document.getElementById('arch-tab-engine').classList.toggle('hidden', tab !== 'engine');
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
  const nickname = document.getElementById('input-nickname').value.trim() || 'Tap游客';
  const bio = document.getElementById('input-bio').value.trim() || '热爱精品 Web 3D 小游戏的体验官';
  store.updateUser({ avatar: draftAvatar, nickname, bio });
  playerStage.syncUser();
  document.getElementById('profile-modal').classList.add('hidden');
  showToast('玩家资料已保存并同步至 4399 沙盒');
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

// ==================== Benchmarks & Capability Detection ====================
function initCapabilitiesAndBenchmarks() {
  document.getElementById('bench-tbody').innerHTML = TECH_BENCHMARKS.map(
    (b) => `
    <tr>
      <td><strong>${b.stack}</strong></td>
      <td>${b.genre}</td>
      <td class="mono">${b.bundle}</td>
      <td>${b.perf}</td>
      <td><span class="verdict ${b.level}">${b.verdict}</span></td>
    </tr>
  `,
  ).join('');

  const webgl2Ok = Boolean(document.createElement('canvas').getContext('webgl2'));
  const canvas2dOk = Boolean(document.createElement('canvas').getContext('2d'));
  const audioOk = Boolean(window.AudioContext || window.webkitAudioContext);

  const sideWebgl = document.getElementById('side-webgl-status');
  const capWebgl = document.getElementById('cap-webgl2');
  const capCanvas = document.getElementById('cap-canvas2d');
  const capAudio = document.getElementById('cap-audio');

  sideWebgl.textContent = webgl2Ok ? '可用' : '受限';
  sideWebgl.classList.add(webgl2Ok ? 'ok' : 'off');
  capWebgl.textContent = webgl2Ok ? '支持 (硬件加速)' : '不支持';
  if (!webgl2Ok) capWebgl.classList.add('off');
  capCanvas.textContent = canvas2dOk ? '支持 (HiDPI)' : '不支持';
  if (!canvas2dOk) capCanvas.classList.add('off');
  capAudio.textContent = audioOk ? '支持 (可用)' : '受限';
  if (!audioOk) capAudio.classList.add('off');
}

// ==================== Global Shortcuts ====================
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
    return;
  }
  // Only allow 1-6 quick launch when browsing hub (not inside player stage)
  if (!playerStage.rootEl.classList.contains('hidden')) return;
  const match = DEMOS.find((d) => d.key === e.key);
  if (match) {
    window.location.hash = `#/play/${match.id}`;
  }
});

window.addEventListener('hashchange', renderRoute);
store.subscribe(syncChrome);

initCapabilitiesAndBenchmarks();
syncChrome();
renderRoute();
