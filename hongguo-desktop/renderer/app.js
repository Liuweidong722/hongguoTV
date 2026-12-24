'use strict';

/* ================= 基础工具 ================= */
const API = (window.hongguo && window.hongguo.apiBase) || 'http://127.0.0.1:18080';
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const I = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6L19 12z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2.2v14H6zM20 5v14L9.2 12z"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.8 5H18v14h-2.2zM4 5v14l10.8-7z"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  full: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.8 12 3.2l9 7.6V20a1 1 0 0 1-1 1h-5v-6.5H9V21H4a1 1 0 0 1-1-1z"/></svg>',
  film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M8 4.5v15M16 4.5v15M3 9.5h5M16 9.5h5M3 14.5h5M16 14.5h5"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/></svg>',
  cpu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M9.5 2.5V6M14.5 2.5V6M9.5 18v3.5M14.5 18v3.5M2.5 9.5H6M2.5 14.5H6M18 9.5h3.5M18 14.5h3.5"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20v-7M12 20V4M19 20v-10M2.5 20h19"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20.5 20.5 16.2 16.2"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 5.8a4.8 4.8 0 0 0-6.8 0L12 7.6l-1.8-1.8a4.8 4.8 0 1 0-6.8 6.8L12 21l8.6-8.4a4.8 4.8 0 0 0 0-6.8z"/></svg>',
  heartFill: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.6 5.8a4.8 4.8 0 0 0-6.8 0L12 7.6l-1.8-1.8a4.8 4.8 0 1 0-6.8 6.8L12 21l8.6-8.4a4.8 4.8 0 0 0 0-6.8z"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></svg>',
  retry: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 4v5h-5"/></svg>',
  empty: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M8 10h8M8 14h5"/></svg>',
};

async function api(path, options = {}) {
  const res = await fetch(API + path, options);
  let data = null;
  try { data = await res.json(); } catch (_) { /* 非 JSON 响应 */ }
  if (!res.ok) {
    const err = new Error((data && data.error) || `请求失败（HTTP ${res.status}）`);
    err.status = res.status;
    throw err;
  }
  return data;
}
function getJson(path, params) {
  const entries = params ? Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '') : [];
  const qs = entries.length ? '?' + entries.map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&') : '';
  return api(path + qs);
}
const postJson = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

function fmtTime(sec) {
  sec = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const mm = String(m).padStart(2, '0'), ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

/* ================= 状态 ================= */
const TITLES = { home: '首页', real: '真人剧', comic: '漫剧', ai: 'AI 剧', rank: '排行榜', search: '搜索', library: '我的' };
const LIST_META = {
  home: { title: '热门推荐', desc: '全网热播短剧，每天更新', apiType: 'short', chips: false },
  real: { title: '真人剧', desc: '纯真人出演，沉浸追剧', apiType: 'real', chips: true, genreType: 'short' },
  comic: { title: '漫剧', desc: '漫画分镜动态演绎，脑洞大开', apiType: 'comic', chips: true, genreType: 'comic' },
  ai: { title: 'AI 剧', desc: 'AI 生成的奇幻短剧新世界', apiType: 'ai', chips: true, genreType: 'ai' },
};

const S = {
  page: 'home', type: 'short', genre: null, genres: [], genreType: null,
  items: [], pageNo: 1, hasMore: false, loading: false, seq: 0,
  rankBoard: 'real', rankItems: [], rankPage: 0, rankHasMore: false, rankLoading: false,
  query: '', searchType: 'short', searching: false,
  library: { history: [], favorites: [] }, libTab: 'history',
  account: { signedIn: false, validating: false, statusText: '未登录', profile: null, historyCount: 0, favoritesCount: 0 },
  cloud: { history: [], favorites: [], historyAt: 0, favoritesAt: 0, loading: false, error: '' },
  qr: { session: '', deadline: 0, polling: false, timer: null, countdown: null, seq: 0 },
  detail: null,
  settings: { quality: 1080 },
};

/* ================= 卡片与占位 ================= */
function cardHtml(item) {
  const rank = item.rank ? `<span class="rank-badge ${item.rank <= 3 ? 'r' + item.rank : ''}">${item.rank}</span>` : '';
  const badge = item.badge ? `<span class="card-badge">${esc(item.badge)}</span>` : '';
  const heat = item.heat ? `<span class="card-heat">${esc(item.heat)}</span>` : '';
  const cover = item.cover ? `<img loading="lazy" referrerpolicy="no-referrer" src="${esc(item.cover)}" alt="">` : '';
  return `<div class="card" data-id="${esc(item.id)}" title="${esc(item.title)}">
    <div class="poster">
      <div class="poster-ph">${esc((item.title || '?').slice(0, 1))}</div>
      ${cover}${badge}${rank}${heat}
      <div class="poster-play"><span>${I.play}</span></div>
    </div>
    <div class="card-title">${esc(item.title)}</div>
    <div class="card-meta">${esc(item.tags || item.badge || '')}</div>
  </div>`;
}
function skeletonCards(n) {
  return Array.from({ length: n }, () => '<div class="card skeleton-card"><div class="poster skeleton"></div><div class="sk-line skeleton"></div><div class="sk-line short skeleton"></div></div>').join('');
}
function stateHtml(icon, title, desc, retry = false, retryKind = '') {
  return `<div class="state" style="grid-column:1/-1"><div class="state-icon">${I[icon] || I.empty}</div><div class="state-title">${esc(title)}</div>${desc ? `<div class="state-desc">${esc(desc)}</div>` : ''}${retry ? `<button class="btn btn-soft" data-retry="${esc(retryKind)}">${I.retry}<span>重新加载</span></button>` : ''}</div>`;
}

/* ================= 页面切换 ================= */
function navigate(page, opts = {}) {
  if (P.open) closePlayer();
  S.page = page;
  S.seq++;
  S.loading = false; S.searching = false; S.rankLoading = false;
  $$('#nav .nav-item').forEach((b) => b.classList.toggle('active', b.dataset.nav === page));
  $('#topbar-title').textContent = TITLES[page] || '';
  $('#content').scrollTop = 0;
  if (page === 'home' || page === 'real' || page === 'comic' || page === 'ai') openListPage(page);
  else if (page === 'rank') openRank();
  else if (page === 'search') openSearch(opts.q || '');
  else if (page === 'library') openLibrary();
}

/* ================= 列表页（首页 / 分类） ================= */
async function openListPage(page) {
  const meta = LIST_META[page];
  S.type = meta.apiType; S.genre = null; S.genres = []; S.genreType = meta.genreType || null;
  S.items = []; S.pageNo = 1; S.hasMore = false; S.loading = false;
  const seq = ++S.seq;
  const heroSlot = page === 'home' ? '<div id="hero-slot"></div>' : '';
  $('#content').innerHTML = `
    ${heroSlot}
    <div class="page-head">
      <div><h1 class="page-title">${esc(meta.title)}</h1><div class="page-desc">${esc(meta.desc)}</div></div>
    </div>
    ${meta.chips ? '<div class="chips" id="genre-chips"><button class="chip-btn active">全部</button></div>' : ''}
    <div class="grid" id="grid">${skeletonCards(12)}</div>
    <div class="load-more-wrap" id="load-more-wrap"></div>`;
  if (page === 'home') loadLibrary().then(() => { if (seq === S.seq) renderHero(); });
  if (meta.chips) {
    getJson('/api/genres', { type: meta.genreType }).then((res) => {
      if (seq !== S.seq) return;
      S.genres = res.items || [];
      renderGenreChips();
    }).catch(() => {});
  }
  await loadList(true);
}

function renderGenreChips() {
  const box = $('#genre-chips');
  if (!box) return;
  box.innerHTML = `<button class="chip-btn ${!S.genre ? 'active' : ''}" data-genre="">全部</button>` +
    S.genres.map((g) => `<button class="chip-btn ${S.genre === g.slug ? 'active' : ''}" data-genre="${esc(g.slug)}">${esc(g.name)}</button>`).join('');
}

function selectGenre(genre) {
  if (S.genre === genre) return;
  S.genre = genre || null;
  S.items = []; S.pageNo = 1; S.hasMore = false; S.loading = false;
  renderGenreChips();
  const grid = $('#grid');
  if (grid) grid.innerHTML = skeletonCards(12);
  const more = $('#load-more-wrap');
  if (more) more.innerHTML = '';
  loadList(true);
}

async function loadList(reset) {
  if (S.loading) return;
  const seq = S.seq;
  S.loading = true;
  const page = reset ? 1 : S.pageNo + 1;
  if (!reset) {
    const btn = $('#load-more');
    if (btn) { btn.disabled = true; btn.textContent = '加载中…'; }
  }
  try {
    const res = await getJson('/api/home', { type: S.type, page, genre: S.genre || '' });
    if (seq !== S.seq) return;
    S.items = reset ? (res.items || []) : S.items.concat(res.items || []);
    S.pageNo = page; S.hasMore = !!res.hasMore;
    renderGrid();
    if (S.page === 'home') renderHero();
  } catch (e) {
    if (seq !== S.seq) return;
    if (reset) {
      const grid = $('#grid');
      if (grid) grid.innerHTML = stateHtml('empty', '加载失败', e.message || '请稍后重试', true, 'list');
      const more = $('#load-more-wrap');
      if (more) more.innerHTML = '';
    } else {
      toast(e.message || '加载失败');
      const btn = $('#load-more');
      if (btn) { btn.disabled = false; btn.textContent = '加载更多'; }
    }
  } finally {
    if (seq === S.seq) S.loading = false;
  }
}

function renderGrid() {
  const grid = $('#grid'), wrap = $('#load-more-wrap');
  if (!grid) return;
  if (!S.items.length) {
    grid.innerHTML = stateHtml('empty', '暂时没有内容', '换个题材或稍后再试');
    if (wrap) wrap.innerHTML = '';
    return;
  }
  grid.innerHTML = S.items.map(cardHtml).join('');
  if (wrap) {
    wrap.innerHTML = S.hasMore
      ? '<button class="load-more" id="load-more">加载更多</button>'
      : `<div class="section-sub">已经到底啦 · 共 ${S.items.length} 部</div>`;
  }
}

function renderHero() {
  const slot = $('#hero-slot');
  if (!slot) return;
  const hist = (S.library.history || [])[0];
  const first = S.items[0];
  if (!hist && !first) { slot.innerHTML = ''; return; }
  let mode, item, tagText, btnText, progressHtml = '';
  if (hist) {
    mode = 'resume';
    item = { id: hist.seriesId, title: hist.title, cover: hist.cover, tags: hist.tags, badge: hist.badge, description: '' };
    const pct = hist.duration > 0 ? Math.min(100, Math.round(hist.position * 100 / hist.duration)) : 0;
    tagText = '接着看';
    btnText = `继续观看 · 第 ${hist.episodeIndex + 1} 集`;
    progressHtml = `<div class="hero-progress">上次看到 第 ${hist.episodeIndex + 1} 集 · ${fmtTime(hist.position)}${hist.duration ? ' / ' + fmtTime(hist.duration) : ''} · 已看 ${pct}%</div>`;
  } else {
    mode = 'hot';
    item = first;
    tagText = '今日热门';
    btnText = '立即播放';
  }
  const cover = item.cover ? esc(item.cover) : '';
  const chips = (item.tags || '').split('·').map((t) => t.trim()).filter(Boolean).slice(0, 4).map((t) => `<span class="chip">${esc(t)}</span>`).join('');
  const desc = item.description || '电脑大屏刷短剧：选集、倍速、清晰度、自动连播一个不少，进度自动记住。';
  slot.innerHTML = `<section class="hero">
    <div class="hero-bg" style="background-image:url('${cover}')"></div>
    <div class="hero-shade"></div>
    <div class="hero-inner">
      <div class="hero-poster"><div class="poster-ph">${esc((item.title || '?').slice(0, 1))}</div>${cover ? `<img referrerpolicy="no-referrer" src="${cover}" alt="">` : ''}</div>
      <div class="hero-body">
        <div class="hero-tag">${esc(tagText)}</div>
        <h2 class="hero-title">${esc(item.title)}</h2>
        <div class="hero-meta">${item.badge ? `<span class="chip hot">${esc(item.badge)}</span>` : ''}${chips}</div>
        <p class="hero-desc">${esc(desc)}</p>
        ${progressHtml}
        <div class="hero-actions"><button class="btn btn-primary" data-hero="play">${I.play}<span>${esc(btnText)}</span></button></div>
      </div>
    </div>
  </section>`;
  $('[data-hero="play"]', slot).onclick = () => {
    if (mode === 'resume') openDetail(item.id, { autoPlay: true });
    else openDetail(item.id);
  };
}

/* ================= 榜单页 ================= */
function renderRankTabs() {
  $$('.rank-tab').forEach((b) => b.classList.toggle('active', b.dataset.board === S.rankBoard));
}
async function openRank() {
  S.rankItems = []; S.rankPage = 0; S.rankHasMore = false; S.rankLoading = false;
  const seq = ++S.seq;
  $('#content').innerHTML = `
    <div class="page-head"><div><h1 class="page-title">排行榜</h1><div class="page-desc" id="rank-updated">基于红果站内观看与互动热度排序</div></div></div>
    <div class="rank-tabs" id="rank-tabs">
      <button class="rank-tab" data-board="real">短剧榜</button>
      <button class="rank-tab" data-board="comic">漫剧榜</button>
      <button class="rank-tab" data-board="ai">AI 剧榜</button>
    </div>
    <div class="grid" id="rank-grid">${skeletonCards(10)}</div>
    <div class="load-more-wrap" id="rank-more"></div>`;
  renderRankTabs();
  await loadRank(true);
}
async function loadRank(reset) {
  if (S.rankLoading) return;
  const seq = S.seq;
  S.rankLoading = true;
  const page = reset ? 1 : S.rankPage + 1;
  if (!reset) {
    const btn = $('#rank-load-more');
    if (btn) { btn.disabled = true; btn.textContent = '加载中…'; }
  }
  try {
    const res = await getJson('/api/rank', { board: S.rankBoard, page });
    if (seq !== S.seq) return;
    S.rankItems = reset ? (res.items || []) : S.rankItems.concat(res.items || []);
    S.rankPage = page; S.rankHasMore = !!res.hasMore;
    const upd = $('#rank-updated');
    if (upd && res.updatedText) upd.textContent = res.updatedText;
    const grid = $('#rank-grid');
    if (grid) grid.innerHTML = S.rankItems.length ? S.rankItems.map(cardHtml).join('') : stateHtml('empty', '榜单暂时为空', '稍后再来看看');
    const more = $('#rank-more');
    if (more) more.innerHTML = S.rankHasMore ? '<button class="load-more" id="rank-load-more">加载更多</button>' : (S.rankItems.length ? `<div class="section-sub">已显示全部 ${S.rankItems.length} 部</div>` : '');
  } catch (e) {
    if (seq !== S.seq) return;
    if (reset) {
      const grid = $('#rank-grid');
      if (grid) grid.innerHTML = stateHtml('empty', '榜单加载失败', e.message || '请稍后重试', true, 'rank');
    } else {
      toast(e.message || '加载失败');
      const btn = $('#rank-load-more');
      if (btn) { btn.disabled = false; btn.textContent = '加载更多'; }
    }
  } finally {
    if (seq === S.seq) S.rankLoading = false;
  }
}

/* ================= 搜索页 ================= */
function openSearch(initialQuery) {
  $('#content').innerHTML = `
    <div class="search-hero">
      <div class="search-input-wrap"><span class="searchbox-ico">${I.search}</span><input id="search-input" type="search" placeholder="输入剧名或题材，例如：总裁、逆袭、重生" autocomplete="off" spellcheck="false" value="${esc(initialQuery || '')}"></div>
      <button class="btn btn-primary search-go" id="search-go">搜索</button>
    </div>
    <div class="search-tabs">
      <button class="chip-btn search-type ${S.searchType === 'short' ? 'active' : ''}" data-stype="short">短剧</button>
      <button class="chip-btn search-type ${S.searchType === 'comic' ? 'active' : ''}" data-stype="comic">漫剧</button>
    </div>
    <div class="search-hint" id="search-hint"></div>
    <div class="grid" id="grid"></div>
    <div class="load-more-wrap" id="load-more-wrap"></div>`;
  const input = $('#search-input');
  input.focus();
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { S.searching = false; runSearch(input.value.trim(), true); }
  });
  S.items = []; S.query = ''; S.pageNo = 1; S.hasMore = false; S.searching = false;
  if (initialQuery) { S.searching = false; runSearch(initialQuery.trim(), true); }
}

async function runSearch(q, reset) {
  q = (q || '').trim();
  if (!q) { toast('先输入想看的剧名或题材'); return; }
  S.query = q; S.items = []; S.pageNo = 1; S.hasMore = false; S.searching = false;
  const seq = ++S.seq;
  const hint = $('#search-hint'), grid = $('#grid'), wrap = $('#load-more-wrap');
  if (hint) hint.innerHTML = `正在搜索「<b>${esc(q)}</b>」…`;
  if (grid) grid.innerHTML = skeletonCards(10);
  if (wrap) wrap.innerHTML = '';
  await fetchSearch(1, true);
}

async function fetchSearch(page, reset) {
  if (S.searching) return;
  const seq = S.seq;
  S.searching = true;
  try {
    const res = await getJson('/api/search', { q: S.query, page, type: S.searchType });
    if (seq !== S.seq) return;
    S.items = reset ? (res.items || []) : S.items.concat(res.items || []);
    S.pageNo = page; S.hasMore = !!res.hasMore;
    const kind = S.searchType === 'comic' ? '漫剧' : '短剧';
    const hint = $('#search-hint'), grid = $('#grid'), wrap = $('#load-more-wrap');
    if (hint) hint.innerHTML = S.items.length ? `「<b>${esc(S.query)}</b>」找到 ${S.items.length}${S.hasMore ? '+' : ''} 部相关${kind}` : `没有找到「<b>${esc(S.query)}</b>」相关的${kind}，换个关键词试试`;
    if (grid) grid.innerHTML = S.items.length ? S.items.map(cardHtml).join('') : stateHtml('empty', '没有找到相关剧集', '换个更短的关键词，或切换「短剧 / 漫剧」再试');
    if (wrap) wrap.innerHTML = S.hasMore ? '<button class="load-more" id="search-more">加载更多</button>' : '';
  } catch (e) {
    if (seq !== S.seq) return;
    const hint = $('#search-hint'), grid = $('#grid'), wrap = $('#load-more-wrap');
    if (e.status === 409) {
      S.hasMore = false;
      if (wrap) wrap.innerHTML = '';
      toast('搜索结果已过期，请重新搜索');
    } else if (reset) {
      if (grid) grid.innerHTML = stateHtml('empty', '搜索失败', e.message || '请稍后重试', true, 'search');
      if (hint) hint.textContent = '';
    } else {
      toast(e.message || '加载失败');
      const btn = $('#search-more');
      if (btn) { btn.disabled = false; btn.textContent = '加载更多'; }
    }
  } finally {
    if (seq === S.seq) S.searching = false;
  }
}

/* ================= 红果账号（扫码登录 / 云端记录） ================= */
const LIB_TABS = [
  { key: 'history', label: '观看历史' },
  { key: 'favorites', label: '我的收藏' },
  { key: 'cloud-history', label: '云端记录' },
  { key: 'cloud-favorites', label: '云端收藏' },
];
const isCloudTab = (tab) => tab === 'cloud-history' || tab === 'cloud-favorites';
const cloudKindOf = (tab) => (tab === 'cloud-favorites' ? 'favorites' : 'history');

async function loadAccount() {
  try { S.account = await api('/api/account'); } catch (_) { /* 保持旧状态 */ }
  updateSideAccount();
  if ($('#account-card')) renderAccountCard();
  return S.account;
}

function updateSideAccount() {
  const a = S.account || {};
  const avatar = $('#side-avatar'), name = $('#side-account-name'), sub = $('#side-account-sub');
  if (!avatar || !name || !sub) return;
  const p = a.profile;
  if (a.signedIn && p) {
    avatar.classList.add('logged');
    avatar.innerHTML = p.avatarUrl
      ? `<img referrerpolicy="no-referrer" src="${esc(p.avatarUrl)}" alt="">`
      : esc((p.nickname || '果').slice(0, 1));
    name.textContent = p.nickname || '红果用户';
    sub.textContent = `云端 ${a.historyCount || 0} 部记录 · ${a.favoritesCount || 0} 部收藏`;
  } else {
    avatar.classList.remove('logged');
    avatar.textContent = '果';
    name.textContent = a.validating ? '验证登录态…' : '未登录';
    sub.textContent = a.validating ? '正在验证红果账号' : '点此登录红果账号';
  }
}

function accountCardHtml() {
  const a = S.account || {};
  const p = a.profile;
  if (a.signedIn && p) {
    const avatar = p.avatarUrl
      ? `<img referrerpolicy="no-referrer" src="${esc(p.avatarUrl)}" alt="">`
      : esc((p.nickname || '果').slice(0, 1));
    return `<div class="account-card" id="account-card">
      <div class="account-card-main">
        <div class="account-avatar-lg">${avatar}</div>
        <div>
          <div class="account-card-name">${esc(p.nickname || '红果用户')}<span class="account-badge ok">已登录</span></div>
          <div class="account-card-desc">云端已读取 ${a.historyCount || 0} 部观看记录、${a.favoritesCount || 0} 部收藏。云端记录只读展示；本机记录与收藏可手动同步到云端。</div>
        </div>
      </div>
      <div class="account-actions">
        <button class="btn btn-soft" data-act="acc-refresh">刷新云端</button>
        <button class="btn btn-soft" data-act="acc-sync-history">同步本机记录</button>
        <button class="btn btn-soft" data-act="acc-sync-fav">同步本机收藏</button>
        <button class="btn btn-ghost" data-act="acc-logout">退出登录</button>
      </div>
    </div>`;
  }
  if (a.validating) {
    return `<div class="account-card" id="account-card"><div class="account-card-main">
      <div class="account-avatar-lg"><div class="spinner" style="width:22px;height:22px;border-width:3px"></div></div>
      <div><div class="account-card-name">正在验证登录态…</div><div class="account-card-desc">正在恢复上次登录的红果账号，请稍候</div></div>
    </div></div>`;
  }
  return `<div class="account-card" id="account-card">
    <div class="account-card-main">
      <div class="account-avatar-lg">果</div>
      <div>
        <div class="account-card-name">红果账号<span class="account-badge">未登录</span></div>
        <div class="account-card-desc">扫码登录后，可查看云端观看记录与收藏，并把本机记录、收藏同步到云端，换台电脑也能接着看</div>
      </div>
    </div>
    <div class="account-actions"><button class="btn btn-primary" data-act="acc-login">${I.search}<span>扫码登录</span></button></div>
  </div>`;
}

function renderAccountCard() {
  const card = $('#account-card');
  if (!card) return;
  const holder = document.createElement('div');
  holder.innerHTML = accountCardHtml();
  card.replaceWith(holder.firstElementChild);
}

async function refreshAccount(btn) {
  if (!S.account.signedIn) { openLoginModal(); return; }
  if (btn) { btn.disabled = true; btn.textContent = '刷新中…'; }
  try {
    await api('/api/account/refresh', { method: 'POST' });
    S.cloud.history = []; S.cloud.favorites = []; S.cloud.error = '';
    await loadAccount();
    toast('已刷新云端记录与收藏');
    if (S.page === 'library' && isCloudTab(S.libTab)) await loadCloud(cloudKindOf(S.libTab), true);
    else if (S.page === 'library') renderLibrary();
  } catch (e) {
    await loadAccount();
    if (S.page === 'library') renderLibrary();
    toast(e.message || '刷新失败');
  } finally {
    if (btn && btn.isConnected) { btn.disabled = false; btn.textContent = '刷新云端'; }
  }
}

async function syncAccount(what, btn) {
  if (!S.account.signedIn) { openLoginModal(); return; }
  const label = btn ? btn.textContent : '';
  if (btn) { btn.disabled = true; btn.textContent = '同步中…'; }
  try {
    const res = await postJson('/api/account/sync', { what });
    const name = what === 'favorites' ? '收藏' : '观看记录';
    if (res.pushed || res.failed) {
      const parts = [`上传 ${res.pushed} 部`];
      if (res.skipped) parts.push(`跳过 ${res.skipped} 部`);
      if (res.failed) parts.push(`失败 ${res.failed} 部`);
      toast(`同步完成：${name}${parts.join('，')}`);
    } else {
      toast(`云端已是最新，无需上传${name}`);
    }
    if (what === 'favorites') S.cloud.favorites = []; else S.cloud.history = [];
    await loadAccount();
    if (S.page === 'library') {
      if (S.libTab === (what === 'favorites' ? 'cloud-favorites' : 'cloud-history')) await loadCloud(what === 'favorites' ? 'favorites' : 'history', true);
      else renderLibrary();
    }
  } catch (e) {
    toast(e.message || '同步失败');
  } finally {
    if (btn && btn.isConnected) { btn.disabled = false; btn.textContent = label; }
  }
}

async function logoutAccount() {
  try {
    await api('/api/account/logout', { method: 'POST' });
    S.cloud = { history: [], favorites: [], historyAt: 0, favoritesAt: 0, loading: false, error: '' };
    await loadAccount();
    if (isCloudTab(S.libTab)) S.libTab = 'history';
    renderLibTabs();
    if (S.page === 'library') renderLibrary();
    toast('已退出红果账号');
  } catch (e) { toast(e.message || '退出失败'); }
}

async function loadCloud(kind, force = false) {
  if (!S.account.signedIn) { renderLibrary(); return; }
  const key = kind === 'favorites' ? 'favorites' : 'history';
  S.cloud.loading = true; S.cloud.error = '';
  if (S.page === 'library') renderLibrary();
  try {
    const res = await getJson(key === 'history' ? '/api/account/history' : '/api/account/favorites', force ? { refresh: 1 } : undefined);
    S.cloud[key] = res.items || [];
    if (key === 'history') S.cloud.historyAt = Date.now(); else S.cloud.favoritesAt = Date.now();
  } catch (e) {
    S.cloud.error = e.message || '云端读取失败';
    if (/登录态|重新登录/.test(S.cloud.error)) await loadAccount();
  } finally {
    S.cloud.loading = false;
  }
  if (S.page === 'library') renderLibrary();
}

/* ---------- 扫码登录弹窗 ---------- */
function stopQr() {
  S.qr.seq++;
  clearTimeout(S.qr.timer); clearInterval(S.qr.countdown);
  S.qr.timer = null; S.qr.countdown = null; S.qr.polling = false; S.qr.session = '';
}

function closeLoginModal() {
  stopQr();
  if (!$('#modal').classList.contains('hidden')) closeModal();
}

function openLoginModal() {
  if (S.account.signedIn) { toast('已登录：' + ((S.account.profile || {}).nickname || '红果用户')); return; }
  stopQr();
  const m = $('#modal');
  m.classList.remove('hidden');
  m.innerHTML = `<div class="modal qr-modal">
    <div class="modal-head"><div class="modal-title">红果账号扫码登录</div><button class="icon-btn" id="modal-close">${I.close}</button></div>
    <div class="qr-body">
      <div class="qr-box" id="qr-box"><div class="spinner"></div></div>
      <div class="qr-side">
        <div class="qr-side-title">用手机红果 App 扫码</div>
        <ol class="qr-steps">
          <li>打开手机上的红果短剧 App</li>
          <li>进入「我的」→ 右上角菜单 →「扫一扫」</li>
          <li>扫描左侧二维码，并在手机上确认登录</li>
        </ol>
        <div class="qr-status" id="qr-status">正在获取二维码…</div>
        <div class="qr-timer" id="qr-timer"></div>
      </div>
    </div>
    <div class="modal-foot">
      <button class="btn btn-ghost" id="qr-cancel">取消</button>
      <button class="btn btn-soft" id="qr-refresh">刷新二维码</button>
    </div>
  </div>`;
  $('#modal-close').onclick = closeLoginModal;
  $('#qr-cancel').onclick = closeLoginModal;
  $('#qr-refresh').onclick = () => startQrLogin();
  m.onclick = (e) => { if (e.target === m) closeLoginModal(); };
  startQrLogin();
}

function qrExpired(message) {
  S.qr.seq++;
  clearTimeout(S.qr.timer); clearInterval(S.qr.countdown);
  S.qr.timer = null; S.qr.countdown = null; S.qr.session = '';
  const box = $('#qr-box');
  if (!box) return;
  box.classList.add('dim');
  if (!box.querySelector('.qr-overlay')) {
    const ov = document.createElement('div');
    ov.className = 'qr-overlay';
    ov.textContent = message;
    box.appendChild(ov);
  }
  const st = $('#qr-status'); if (st) { st.className = 'qr-status'; st.textContent = message; }
  const tm = $('#qr-timer'); if (tm) tm.textContent = '';
}

async function startQrLogin() {
  stopQr();
  const seq = S.qr.seq;
  const box = $('#qr-box'), status = $('#qr-status'), timer = $('#qr-timer');
  if (!box) return;
  box.classList.remove('dim');
  box.innerHTML = '<div class="spinner"></div>';
  status.className = 'qr-status'; status.textContent = '正在获取二维码…'; timer.textContent = '';
  try {
    const res = await postJson('/api/account/qr', {});
    if (seq !== S.qr.seq || $('#qr-box') !== box) return;
    S.qr.session = res.session;
    S.qr.deadline = Date.now() + (res.expiresIn || 60) * 1000;
    box.innerHTML = `<img src="${res.image}" alt="登录二维码">`;
    status.textContent = '等待扫码…';
    S.qr.countdown = setInterval(() => {
      const left = Math.max(0, Math.ceil((S.qr.deadline - Date.now()) / 1000));
      const t = $('#qr-timer');
      if (t) t.textContent = left > 0 ? `二维码有效期还剩 ${left} 秒` : '二维码已过期';
      if (left <= 0) qrExpired('二维码已过期，请点击「刷新二维码」');
    }, 500);
    scheduleQrPoll(seq, 1200);
  } catch (e) {
    if (seq !== S.qr.seq) return;
    box.innerHTML = '';
    box.classList.add('dim');
    status.textContent = e.message || '获取二维码失败';
    timer.textContent = '';
  }
}

function scheduleQrPoll(seq, delay) {
  clearTimeout(S.qr.timer);
  S.qr.timer = setTimeout(() => pollQr(seq), delay);
}

async function pollQr(seq) {
  if (seq !== S.qr.seq || !S.qr.session) return;
  try {
    const res = await getJson('/api/account/qr/poll', { session: S.qr.session });
    if (seq !== S.qr.seq) return;
    if (res.state === 'waiting') { scheduleQrPoll(seq, 2000); return; }
    if (res.state === 'confirmed') {
      const p = res.profile || {};
      stopQr();
      closeModal();
      await loadAccount();
      if (S.page === 'library') {
        if (!isCloudTab(S.libTab)) { S.libTab = 'cloud-history'; renderLibTabs(); }
        await loadCloud(cloudKindOf(S.libTab), true);
      } else {
        updateSideAccount();
      }
      toast(`已登录：${p.nickname || '红果用户'}`);
      return;
    }
    qrExpired(res.error || (res.state === 'expired' ? '二维码已过期，请点击「刷新二维码」' : '扫码登录未完成，请刷新重试'));
  } catch (e) {
    if (seq !== S.qr.seq) return;
    scheduleQrPoll(seq, 2500);
  }
}

/* ================= 我的（本机历史 / 收藏 + 云端记录） ================= */
function renderLibTabs() {
  $$('.lib-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === S.libTab));
}
async function loadLibrary() {
  try { S.library = await api('/api/library'); } catch (_) { /* 保持旧数据 */ }
}
async function openLibrary() {
  const seq = ++S.seq;
  $('#content').innerHTML = `
    <div class="page-head"><div><h1 class="page-title">我的</h1><div class="page-desc">观看记录与收藏默认保存在这台电脑上；登录红果账号后可与云端同步</div></div></div>
    ${accountCardHtml()}
    <div class="lib-tabs">${LIB_TABS.map((t) => `<button class="chip-btn lib-tab" data-tab="${t.key}">${t.label}</button>`).join('')}</div>
    <div id="lib-body"><div class="state"><div class="spinner"></div><div>正在读取…</div></div></div>`;
  renderLibTabs();
  await Promise.all([loadLibrary(), loadAccount()]);
  if (seq !== S.seq) return;
  if (isCloudTab(S.libTab)) await loadCloud(cloudKindOf(S.libTab));
  if (seq === S.seq) renderLibrary();
}

function renderLibrary() {
  const body = $('#lib-body');
  if (!body) return;
  if (S.libTab === 'history') {
    const list = S.library.history || [];
    if (!list.length) {
      body.innerHTML = stateHtml('empty', '还没有观看记录', '打开一部短剧开始看，进度会自动记在这里');
      return;
    }
    body.innerHTML = `<div class="history-list">${list.map((h) => {
      const pct = h.duration > 0 ? Math.min(100, Math.round(h.position * 100 / h.duration)) : 0;
      const time = new Date(h.updatedAt || Date.now());
      const stamp = `${time.getMonth() + 1}月${time.getDate()}日 ${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`;
      return `<div class="history-item" data-id="${esc(h.seriesId)}">
        <div class="history-cover" data-act="open"><div class="poster-ph" style="font-size:24px">${esc((h.title || '?').slice(0, 1))}</div>${h.cover ? `<img referrerpolicy="no-referrer" src="${esc(h.cover)}" alt="">` : ''}</div>
        <div class="history-body" data-act="open">
          <div class="history-title">${esc(h.title || '未命名短剧')}</div>
          <div class="history-meta"><span>看到 第 ${(h.episodeIndex || 0) + 1} 集</span><span>${fmtTime(h.position)}${h.duration ? ' / ' + fmtTime(h.duration) : ''}</span><span>${pct}%</span><span>${stamp}</span></div>
          <div class="history-bar"><i style="width:${pct}%"></i></div>
        </div>
        <div class="history-actions">
          <button class="btn btn-soft" data-act="resume">继续观看</button>
          <button class="icon-btn" data-act="del-history" title="删除记录">${I.trash}</button>
        </div>
      </div>`;
    }).join('')}</div>`;
    return;
  }
  if (S.libTab === 'favorites') {
    const list = S.library.favorites || [];
    if (!list.length) {
      body.innerHTML = stateHtml('empty', '收藏夹是空的', '在剧集详情页点「收藏」，喜欢的好剧就会出现在这里');
      return;
    }
    body.innerHTML = `<div class="grid">${list.map((f) => cardHtml({ id: f.id, title: f.title, cover: f.cover, badge: f.badge, tags: f.tags })).join('')}</div>`;
    return;
  }

  // 云端记录 / 云端收藏（只读）
  const kind = cloudKindOf(S.libTab);
  const kindName = kind === 'favorites' ? '收藏' : '观看记录';
  if (!S.account.signedIn) {
    body.innerHTML = `<div class="state"><div class="state-icon">${I.empty}</div><div class="state-title">登录后查看云端${kindName}</div><div class="state-desc">扫码登录红果账号，即可读取该账号在红果 App 里的${kindName}（只读展示，不会改动云端数据）</div><button class="btn btn-primary" data-act="acc-login">${I.search}<span>扫码登录</span></button></div>`;
    return;
  }
  if (S.cloud.loading) {
    body.innerHTML = `<div class="state"><div class="spinner"></div><div>正在读取云端${kindName}…</div></div>`;
    return;
  }
  if (S.cloud.error) {
    body.innerHTML = `<div class="state"><div class="state-icon">${I.empty}</div><div class="state-title">云端${kindName}读取失败</div><div class="state-desc">${esc(S.cloud.error)}</div><button class="btn btn-soft" data-retry="cloud">${I.retry}<span>重新加载</span></button></div>`;
    return;
  }
  if (kind === 'history') {
    const list = S.cloud.history || [];
    if (!list.length) {
      body.innerHTML = stateHtml('empty', '云端还没有观看记录', '在手机红果 App 或本机看完几集后，点上方「同步本机记录」或「刷新云端」即可看到');
      return;
    }
    body.innerHTML = `<div class="history-list">${list.map((h) => {
      const pct = h.duration > 0 ? Math.min(100, Math.round(h.position * 100 / h.duration)) : 0;
      const time = new Date(h.updatedAt || Date.now());
      const stamp = `${time.getMonth() + 1}月${time.getDate()}日 ${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`;
      return `<div class="history-item" data-id="${esc(h.seriesId)}">
        <div class="history-cover" data-act="open"><div class="poster-ph" style="font-size:24px">${esc((h.title || '?').slice(0, 1))}</div>${h.cover ? `<img referrerpolicy="no-referrer" src="${esc(h.cover)}" alt="">` : ''}</div>
        <div class="history-body" data-act="open">
          <div class="history-title">${esc(h.title || '未命名短剧')}<span class="cloud-tag">云端</span></div>
          <div class="history-meta"><span>看到 第 ${(h.episodeIndex || 0) + 1} 集</span><span>${fmtTime(h.position)}${h.duration ? ' / ' + fmtTime(h.duration) : ''}</span><span>${pct}%</span><span>${stamp}</span></div>
          <div class="history-bar"><i style="width:${pct}%"></i></div>
        </div>
        <div class="history-actions">
          <button class="btn btn-soft" data-act="open">查看剧集</button>
        </div>
      </div>`;
    }).join('')}</div>`;
    return;
  }
  const favs = S.cloud.favorites || [];
  if (!favs.length) {
    body.innerHTML = stateHtml('empty', '云端收藏是空的', '在手机红果 App 收藏短剧，或点上方「同步本机收藏」上传本机收藏');
    return;
  }
  body.innerHTML = `<div class="grid">${favs.map((f) => cardHtml({ id: f.id, title: f.title, cover: f.cover, badge: f.badge, tags: f.tags })).join('')}</div>`;
}

/* ================= 详情层 ================= */
function resumeInfo(hist, detail) {
  const eps = detail.episodes || [];
  if (!hist) return { index: 0, position: 0, label: '立即播放', resumed: false };
  const index = Math.max(0, Math.min(Math.max(0, eps.length - 1), hist.episodeIndex || 0));
  const finished = hist.duration > 0 && hist.position >= hist.duration - 3;
  if (finished) return { index, position: 0, label: '重新播放', resumed: false };
  return { index, position: hist.position || 0, label: `继续观看 · 第 ${index + 1} 集`, resumed: true };
}

async function openDetail(id, opts = {}) {
  const layer = $('#detail');
  layer.classList.remove('hidden');
  layer.scrollTop = 0;
  layer.innerHTML = '<div class="state" style="height:100vh"><div class="spinner"></div><div>正在打开剧集…</div></div>';
  try {
    const [detail, lib] = await Promise.all([getJson('/api/detail', { id }), api('/api/library')]);
    S.library = lib;
    S.detail = detail;
    renderDetail(detail);
    if (opts.autoPlay) {
      const hist = (lib.history || []).find((h) => h.seriesId === detail.series.id);
      const resume = resumeInfo(hist, detail);
      startPlay(detail, resume.index, resume.position);
    }
  } catch (e) {
    layer.innerHTML = `<div class="state" style="height:100vh"><div class="state-icon">${I.empty}</div><div class="state-title">剧集详情加载失败</div><div class="state-desc">${esc(e.message || '请稍后重试')}</div><div class="detail-actions"><button class="btn btn-primary" id="detail-retry">重试</button><button class="btn btn-ghost" id="detail-close">返回</button></div></div>`;
    $('#detail-retry').onclick = () => openDetail(id, opts);
    $('#detail-close').onclick = closeDetail;
  }
}

function closeDetail() {
  const layer = $('#detail');
  layer.classList.add('hidden');
  layer.innerHTML = '';
  S.detail = null;
  loadLibrary().then(() => {
    if (S.page === 'home') renderHero();
    if (S.page === 'library') renderLibrary();
  });
}

function renderDetail(detail) {
  const layer = $('#detail');
  const s = detail.series || {};
  const eps = detail.episodes || [];
  const social = detail.social || {};
  const hist = (S.library.history || []).find((h) => h.seriesId === s.id);
  const resume = resumeInfo(hist, detail);
  const fav = (S.library.favorites || []).some((f) => f.id === s.id);
  const cover = s.cover ? esc(s.cover) : '';
  const tags = (s.tags || '').split('·').map((t) => t.trim()).filter(Boolean);
  const socialItems = [];
  if (social.rating) socialItems.push(`<div class="social-item"><b>${Number(social.rating).toFixed(1)}</b><span>分</span>${social.ratingCount ? `<span>· ${esc(social.ratingCount)}人评</span>` : ''}</div>`);
  if (social.heatText) socialItems.push(`<div class="social-item"><span>热度</span><span class="v">${esc(social.heatText)}</span></div>`);
  if (social.favoriteText) socialItems.push(`<div class="social-item"><span>收藏</span><span class="v">${esc(social.favoriteText)}</span></div>`);
  if (social.likeText) socialItems.push(`<div class="social-item"><span>点赞</span><span class="v">${esc(social.likeText)}</span></div>`);

  layer.innerHTML = `
    <div class="detail-backdrop" style="background-image:url('${cover}')"></div>
    <div class="detail-inner">
      <div class="detail-top">
        <button class="btn btn-ghost" id="detail-back">${I.back}<span>返回</span></button>
        <div class="section-sub">${esc(s.badge || '')}${s.badge && eps.length ? ' · ' : ''}${eps.length ? '共 ' + eps.length + ' 集' : ''}</div>
      </div>
      <div class="detail-main">
        <div class="detail-poster"><div class="poster-ph">${esc((s.title || '?').slice(0, 1))}</div>${cover ? `<img referrerpolicy="no-referrer" src="${cover}" alt="">` : ''}</div>
        <div class="detail-info">
          <h1 class="detail-title">${esc(s.title || '未命名短剧')}</h1>
          <div class="detail-meta">${s.badge ? `<span class="chip hot">${esc(s.badge)}</span>` : ''}${tags.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>
          ${socialItems.length ? `<div class="detail-social">${socialItems.join('')}</div>` : ''}
          ${s.description ? `<p class="detail-desc" id="detail-desc" title="点击展开 / 收起">${esc(s.description)}</p>` : ''}
          <div class="detail-actions">
            <button class="btn btn-primary" id="btn-play">${I.play}<span>${esc(resume.label)}</span></button>
            ${hist ? `<span class="section-sub">上次看到 ${fmtTime(hist.position)}${hist.duration ? ' / ' + fmtTime(hist.duration) : ''}</span>` : ''}
            <button class="btn btn-soft ${fav ? 'on' : ''}" id="btn-fav">${fav ? I.heartFill : I.heart}<span>${fav ? '已收藏' : '收藏'}</span></button>
          </div>
        </div>
      </div>
      ${eps.length ? `<div class="detail-section">
        <div class="section-head"><div class="section-title">选集</div><div class="section-sub">共 ${eps.length} 集${hist ? ' · 上次看到第 ' + (hist.episodeIndex + 1) + ' 集' : ''}</div></div>
        <div class="eps-grid" id="eps-grid">${eps.map((e, i) => `<button class="ep-btn ${hist && i === resume.index ? 'current' : ''}" data-ep="${i}">第 ${i + 1} 集</button>`).join('')}</div>
      </div>` : ''}
      ${(detail.related && detail.related.length) ? `<div class="detail-section"><div class="section-head"><div class="section-title">相关推荐</div></div><div class="grid">${detail.related.map(cardHtml).join('')}</div></div>` : ''}
      ${(detail.sameName && detail.sameName.length) ? `<div class="detail-section"><div class="section-head"><div class="section-title">同名系列</div></div><div class="grid">${detail.sameName.map(cardHtml).join('')}</div></div>` : ''}
    </div>`;

  $('#detail-back').onclick = closeDetail;
  $('#btn-play').onclick = () => startPlay(detail, resume.index, resume.position);
  $('#btn-fav').onclick = () => toggleFavorite(detail, fav);
  const desc = $('#detail-desc');
  if (desc) desc.onclick = () => desc.classList.toggle('open');
  $$('#eps-grid .ep-btn', layer).forEach((btn) => {
    btn.onclick = () => startPlay(detail, Number(btn.dataset.ep), 0);
  });
  $$('.card', layer).forEach((card) => {
    card.onclick = () => openDetail(card.dataset.id);
  });
}

async function toggleFavorite(detail, fav) {
  const s = detail.series;
  try {
    if (fav) await api('/api/favorite?id=' + encodeURIComponent(s.id), { method: 'DELETE' });
    else await postJson('/api/favorite', { id: s.id, title: s.title, cover: s.cover, badge: s.badge, tags: s.tags });
    S.library = await api('/api/library');
    renderDetail(detail);
    toast(fav ? '已取消收藏' : '已加入收藏');
  } catch (e) {
    toast(e.message || '操作失败');
  }
}

/* ================= 播放器 ================= */
const P = {
  open: false, detail: null, index: 0, tiers: [], qNum: 0, quality: '', seq: 0,
  loading: false, error: null, ended: false, drawerOpen: false, pendingSeek: 0,
  idleTimer: null, lastSave: 0, saving: false, dragging: false,
};
const v = () => $('#video');

async function startPlay(detail, index, position = 0) {
  const eps = detail.episodes || [];
  if (!eps.length) { toast('这部剧暂时没有可播放的剧集'); return; }
  index = Math.max(0, Math.min(eps.length - 1, index));
  P.open = true; P.detail = detail; P.index = index; P.ended = false; P.drawerOpen = false;
  P.error = null; P.tiers = []; P.qNum = 0; P.quality = '';
  $('#player').classList.remove('hidden', 'idle');
  $('#p-drawer').classList.remove('open');
  $('#p-series').textContent = detail.series.title || '';
  $('#p-quality').innerHTML = '';
  $('#p-qbadge').textContent = '';
  updatePlayerEpisodeLabels();
  await loadStream(position);
}

function updatePlayerEpisodeLabels() {
  const eps = P.detail.episodes;
  $('#p-ep').textContent = `第 ${P.index + 1} 集 / 共 ${eps.length} 集`;
  $('#p-drawer-sub').textContent = `共 ${eps.length} 集 · 正在播放第 ${P.index + 1} 集`;
  $('#p-prev').disabled = P.index <= 0;
  $('#p-next').disabled = P.index >= eps.length - 1;
  renderDrawer();
  $$('#eps-grid .ep-btn').forEach((b) => b.classList.toggle('current', Number(b.dataset.ep) === P.index));
}

function setPlayerState() {
  $('#p-loading').classList.toggle('hidden', !P.loading);
  $('#p-error').classList.toggle('hidden', !(P.error && !P.loading));
  $('#p-ended').classList.toggle('hidden', !(P.ended && !P.loading && !P.error));
  if (P.error) $('#p-error-text').textContent = P.error;
  if (P.loading) $('#p-loading-text').textContent = '正在获取播放地址…';
  showControls();
}

async function loadStream(position = 0, quality = null) {
  const seq = ++P.seq;
  const epId = P.detail.episodes[P.index];
  P.loading = true; P.error = null; P.ended = false; P.pendingSeek = position || 0;
  setPlayerState();
  try {
    const data = await getJson('/api/play', { id: epId, quality: quality || S.settings.quality });
    if (seq !== P.seq) return;
    P.tiers = data.tiers || [];
    P.qNum = data.qNum; P.quality = data.quality || '';
    updateQualityUi();
    if (data.fallback) toast('官方线路繁忙，已自动切换到官网备用线路');
    const video = v();
    video.src = API + data.playUrl;
    video.load();
    const onMeta = () => {
      video.removeEventListener('loadedmetadata', onMeta);
      if (seq !== P.seq) return;
      const dur = isFinite(video.duration) ? video.duration : 0;
      if (P.pendingSeek > 0.5 && dur > 0) {
        try { video.currentTime = Math.min(P.pendingSeek, Math.max(0, dur - 1)); } catch (_) { /* ignore */ }
      }
      video.play().catch(() => {});
      updateQualityUi();
    };
    video.addEventListener('loadedmetadata', onMeta);
  } catch (e) {
    if (seq !== P.seq) return;
    P.loading = false;
    P.error = e.message || '播放失败';
    setPlayerState();
  }
}

function updateQualityUi() {
  const sel = $('#p-quality');
  const tiers = P.tiers || [];
  if (!tiers.length) {
    sel.innerHTML = `<option value="${P.qNum}">${esc(P.quality || '默认')}</option>`;
  } else {
    const h264 = tiers.filter((t) => /264|avc/i.test(t.codec || ''));
    const list = (h264.length ? h264 : tiers).slice().sort((a, b) => b.qNum - a.qNum);
    sel.innerHTML = list.map((t) => `<option value="${t.qNum}" ${t.qNum === P.qNum ? 'selected' : ''}>${esc(t.quality || (t.qNum + 'P'))}</option>`).join('');
  }
  $('#p-qbadge').textContent = P.quality || '';
}

async function changeQuality() {
  const q = Number($('#p-quality').value) || S.settings.quality;
  if (q === P.qNum) return;
  const pos = v().currentTime || 0;
  await loadStream(pos, q);
}

function updateProgressUi() {
  const video = v();
  const d = video.duration, t = video.currentTime;
  $('#p-cur').textContent = fmtTime(t);
  $('#p-dur').textContent = isFinite(d) ? fmtTime(d) : '00:00';
  if (!P.dragging) {
    const range = $('#p-range');
    const pct = isFinite(d) && d > 0 ? Math.min(1000, Math.round(t / d * 1000)) : 0;
    range.value = String(pct);
    range.style.setProperty('--pct', (pct / 10) + '%');
  }
}

function updatePlayButton() {
  $('#p-toggle').innerHTML = v().paused ? I.play : I.pause;
}

function togglePlay() {
  if (!P.open || P.error || P.loading) return;
  const video = v();
  if (video.paused) video.play().catch(() => {});
  else video.pause();
}

function playRelative(delta) {
  const eps = P.detail.episodes;
  const next = P.index + delta;
  if (next < 0 || next >= eps.length) { toast(delta > 0 ? '已经是最后一集了' : '已经是第一集了'); return; }
  P.index = next;
  updatePlayerEpisodeLabels();
  loadStream(0);
}

async function saveProgress(force = false) {
  if (!P.open || !P.detail) return;
  const video = v();
  const t = video.currentTime, d = video.duration;
  if (!isFinite(t) || t < 1) return;
  if (!force && Date.now() - P.lastSave < 4000) return;
  if (P.saving) return;
  P.lastSave = Date.now();
  P.saving = true;
  const s = P.detail.series;
  try {
    await postJson('/api/history', {
      seriesId: s.id, title: s.title, cover: s.cover, badge: s.badge, tags: s.tags,
      episodeIndex: P.index, episodeId: P.detail.episodes[P.index],
      position: t, duration: isFinite(d) ? d : 0,
    });
  } catch (_) { /* 进度上报失败不打扰观看 */ } finally {
    P.saving = false;
  }
}

function onEnded() {
  saveProgress(true);
  const eps = P.detail.episodes;
  if (P.index < eps.length - 1) {
    toast('本集播完，自动播放下一集');
    P.index += 1;
    updatePlayerEpisodeLabels();
    loadStream(0);
  } else {
    P.ended = true; P.loading = false;
    setPlayerState();
    clearIdle();
  }
}

async function closePlayer() {
  if (!P.open) return;
  const video = v();
  try { video.pause(); } catch (_) {}
  await saveProgress(true);
  P.open = false;
  P.seq++;
  video.removeAttribute('src');
  try { video.load(); } catch (_) {}
  $('#player').classList.add('hidden');
  $('#p-drawer').classList.remove('open');
  P.drawerOpen = false; P.loading = false; P.error = null; P.ended = false;
  clearIdle();
  if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch (_) {} }
  await loadLibrary();
  if (S.detail && !$('#detail').classList.contains('hidden')) renderDetail(S.detail);
  if (S.page === 'home') renderHero();
  if (S.page === 'library') renderLibrary();
}

function toggleDrawer(force) {
  P.drawerOpen = typeof force === 'boolean' ? force : !P.drawerOpen;
  $('#p-drawer').classList.toggle('open', P.drawerOpen);
  if (P.drawerOpen) { showControls(); clearIdle(); } else startIdleTimer();
}

function renderDrawer() {
  if (!P.detail) return;
  const eps = P.detail.episodes || [];
  const list = $('#p-drawer-list');
  list.innerHTML = eps.map((e, i) => `<button class="ep-btn ${i === P.index ? 'current' : ''}" data-ep="${i}">${i + 1}</button>`).join('');
  $$('.ep-btn', list).forEach((btn) => {
    btn.onclick = () => {
      const i = Number(btn.dataset.ep);
      toggleDrawer(false);
      if (i !== P.index) {
        P.index = i;
        updatePlayerEpisodeLabels();
        loadStream(0);
      }
    };
  });
  const cur = $('.ep-btn.current', list);
  if (cur) cur.scrollIntoView({ block: 'center' });
}

function showControls() {
  $('#player').classList.remove('idle');
}
function clearIdle() {
  clearTimeout(P.idleTimer);
  P.idleTimer = null;
}
function startIdleTimer() {
  clearIdle();
  if (!P.open || v().paused || P.error || P.loading || P.ended || P.drawerOpen) return;
  P.idleTimer = setTimeout(() => {
    if (P.open && !v().paused && !P.drawerOpen && !P.loading && !P.error) $('#player').classList.add('idle');
  }, 2800);
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else document.documentElement.requestFullscreen().catch(() => {});
}

function onKeyDown(e) {
  if (!$('#modal').classList.contains('hidden')) {
    if (e.key === 'Escape') closeModal();
    return;
  }
  if (!P.open) {
    if (e.key === 'Escape' && !$('#detail').classList.contains('hidden')) closeDetail();
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) {
      e.preventDefault();
      const input = $('#search-input') || $('#global-search-input');
      if (input) input.focus();
    }
    return;
  }
  const video = v();
  const tag = (document.activeElement || {}).tagName || '';
  if (tag === 'SELECT' || tag === 'INPUT') return;
  switch (e.key) {
    case ' ': e.preventDefault(); togglePlay(); break;
    case 'ArrowLeft': e.preventDefault(); video.currentTime = Math.max(0, video.currentTime - 10); break;
    case 'ArrowRight': e.preventDefault(); video.currentTime = Math.min(isFinite(video.duration) ? video.duration : video.currentTime + 10, video.currentTime + 10); break;
    case 'ArrowUp': e.preventDefault(); video.volume = Math.min(1, Math.round((video.volume + 0.1) * 10) / 10); toast('音量 ' + Math.round(video.volume * 100) + '%'); break;
    case 'ArrowDown': e.preventDefault(); video.volume = Math.max(0, Math.round((video.volume - 0.1) * 10) / 10); toast('音量 ' + Math.round(video.volume * 100) + '%'); break;
    case 'f': case 'F': toggleFullscreen(); break;
    case 'm': case 'M': video.muted = !video.muted; toast(video.muted ? '已静音' : '已取消静音'); break;
    case 'Escape':
      if (P.drawerOpen) toggleDrawer(false);
      else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else closePlayer();
      break;
    default: return;
  }
  showControls();
  startIdleTimer();
}

function initPlayer() {
  const video = v();
  video.addEventListener('loadeddata', () => { if (P.loading) { P.loading = false; setPlayerState(); } });
  video.addEventListener('canplay', () => { if (P.loading) { P.loading = false; setPlayerState(); } });
  video.addEventListener('waiting', () => {
    if (P.open && !P.error && !P.loading) {
      P.loading = true;
      setPlayerState();
      $('#p-loading-text').textContent = '正在缓冲…';
    }
  });
  video.addEventListener('playing', () => {
    P.loading = false; P.error = null; P.ended = false;
    setPlayerState();
    updatePlayButton();
    startIdleTimer();
  });
  video.addEventListener('pause', () => {
    updatePlayButton();
    saveProgress();
    clearIdle();
    showControls();
  });
  video.addEventListener('play', () => { updatePlayButton(); startIdleTimer(); });
  video.addEventListener('timeupdate', () => {
    updateProgressUi();
    if (Date.now() - P.lastSave > 4000) saveProgress();
  });
  video.addEventListener('durationchange', updateProgressUi);
  video.addEventListener('ended', onEnded);
  video.addEventListener('error', () => {
    if (!P.open || !video.getAttribute('src')) return;
    P.loading = false;
    P.error = '视频播放出错。可能是当前清晰度编码不兼容或网络中断，试试切换清晰度或点击重试。';
    setPlayerState();
  });

  $('#p-back').onclick = () => closePlayer();
  $('#p-toggle').onclick = togglePlay;
  $('#p-prev').onclick = () => playRelative(-1);
  $('#p-next').onclick = () => playRelative(1);
  $('#p-retry').onclick = () => loadStream(P.pendingSeek, P.qNum || null);
  $('#p-error-back').onclick = () => closePlayer();
  $('#p-ended-back').onclick = () => closePlayer();
  $('#p-replay').onclick = () => {
    const vid = v();
    vid.currentTime = 0;
    P.ended = false;
    setPlayerState();
    vid.play().catch(() => {});
  };
  $('#p-quality').onchange = changeQuality;
  $('#p-speed').onchange = () => { video.playbackRate = Number($('#p-speed').value) || 1; };
  $('#p-eps').onclick = () => toggleDrawer();
  $('#p-drawer-close').onclick = () => toggleDrawer(false);
  $('#p-full').onclick = toggleFullscreen;

  const range = $('#p-range');
  range.addEventListener('pointerdown', () => { P.dragging = true; });
  range.addEventListener('input', () => {
    const d = video.duration;
    if (isFinite(d) && d > 0) {
      const pct = Number(range.value);
      $('#p-cur').textContent = fmtTime((pct / 1000) * d);
      range.style.setProperty('--pct', (pct / 10) + '%');
    }
  });
  range.addEventListener('change', () => {
    const d = video.duration;
    if (isFinite(d) && d > 0) video.currentTime = (Number(range.value) / 1000) * d;
    P.dragging = false;
  });
  range.addEventListener('pointerup', () => { P.dragging = false; });

  const layer = $('#player');
  layer.addEventListener('mousemove', () => { showControls(); startIdleTimer(); });
  layer.addEventListener('click', (e) => { if (e.target === video) togglePlay(); });
  document.addEventListener('keydown', onKeyDown);
}

/* ================= 设置弹窗 ================= */
function openSettings() {
  const m = $('#modal');
  m.classList.remove('hidden');
  m.innerHTML = `<div class="modal">
    <div class="modal-head"><div class="modal-title">设置</div><button class="icon-btn" id="modal-close">${I.close}</button></div>
    <div class="setting-row">
      <div><div class="setting-name">默认清晰度</div><div class="setting-desc">开始播放和切换剧集时优先使用的清晰度，播放中可随时切换</div></div>
      <select class="setting-select" id="set-quality">${[1080, 720, 480, 360].map((q) => `<option value="${q}" ${S.settings.quality === q ? 'selected' : ''}>${q}P</option>`).join('')}</select>
    </div>
    <div class="setting-row">
      <div><div class="setting-name">播放结束自动连播</div><div class="setting-desc">本集播完自动播放下一集</div></div>
      <span class="section-sub">已开启</span>
    </div>
    <div class="setting-row">
      <div><div class="setting-name">观看记录与收藏</div><div class="setting-desc">默认只保存在这台电脑上；在「我的」里登录红果账号后可手动同步到云端</div></div>
      <button class="btn btn-soft" id="set-clear-history">清空本机记录</button>
    </div>
    <div class="setting-row">
      <div><div class="setting-name">关于</div>
        <p class="about-text">红果TV 电脑版 v1.1.0，基于开源项目 <a class="about-link" id="link-upstream">jycao2/hongguoTV</a>（GPL-3.0）的 0.37.7 内核封装。<br>第三方客户端，与红果官方无关，不提供任何片源，仅调用平台公开接口；剧集版权归平台所有，请仅用于个人学习与测试。</p>
      </div>
    </div>
    <div class="modal-foot"><button class="btn btn-primary" id="modal-ok">完成</button></div>
  </div>`;
  $('#modal-close').onclick = closeModal;
  $('#modal-ok').onclick = closeModal;
  m.onclick = (e) => { if (e.target === m) closeModal(); };
  $('#set-quality').onchange = (e) => {
    S.settings.quality = Number(e.target.value) || 1080;
    try { localStorage.setItem('honggo.settings', JSON.stringify(S.settings)); } catch (_) {}
    toast('默认清晰度已设为 ' + S.settings.quality + 'P');
  };
  $('#set-clear-history').onclick = async () => {
    try {
      const lib = await api('/api/library');
      for (const h of (lib.history || [])) await api('/api/history?seriesId=' + encodeURIComponent(h.seriesId), { method: 'DELETE' });
      await loadLibrary();
      toast('观看记录已清空');
      if (S.page === 'library') renderLibrary();
      if (S.page === 'home') renderHero();
    } catch (e) { toast(e.message || '操作失败'); }
  };
  $('#link-upstream').onclick = () => {
    if (window.hongguo && window.hongguo.openExternal) window.hongguo.openExternal('https://github.com/jycao2/hongguoTV');
  };
}
function closeModal() {
  const m = $('#modal');
  m.classList.add('hidden');
  m.innerHTML = '';
}

/* ================= 事件委托 ================= */
async function handleLibAction(act) {
  const kind = act.dataset.act;
  if (kind === 'acc-login') { openLoginModal(); return; }
  if (kind === 'acc-refresh') { refreshAccount(act); return; }
  if (kind === 'acc-sync-history') { syncAccount('history', act); return; }
  if (kind === 'acc-sync-fav') { syncAccount('favorites', act); return; }
  if (kind === 'acc-logout') { logoutAccount(); return; }
  const item = act.closest('.history-item');
  if (!item) return;
  if (kind === 'open') { openDetail(item.dataset.id); return; }
  if (kind === 'resume') { openDetail(item.dataset.id, { autoPlay: true }); return; }
  if (kind === 'del-history') {
    try {
      await api('/api/history?seriesId=' + encodeURIComponent(item.dataset.id), { method: 'DELETE' });
      await loadLibrary();
      renderLibrary();
      toast('已删除该条记录');
    } catch (e) { toast(e.message || '删除失败'); }
  }
}

function retryAction(kind) {
  if (kind === 'list') openListPage(S.page);
  else if (kind === 'rank') { S.rankLoading = false; loadRank(true); }
  else if (kind === 'search') { S.searching = false; runSearch(S.query, true); }
  else if (kind === 'cloud') { loadCloud(cloudKindOf(S.libTab), true); }
}

function onContentClick(e) {
  const t = e.target;
  const act = t.closest('[data-act]');
  if (act) { handleLibAction(act); return; }
  const card = t.closest('.card');
  if (card) { openDetail(card.dataset.id); return; }
  if (t.closest('#load-more')) { loadList(false); return; }
  if (t.closest('#rank-load-more')) { loadRank(false); return; }
  const rankTab = t.closest('.rank-tab');
  if (rankTab) {
    const board = rankTab.dataset.board;
    if (S.rankBoard !== board) {
      S.rankBoard = board; S.rankItems = []; S.rankPage = 0; S.rankLoading = false;
      renderRankTabs();
      const grid = $('#rank-grid');
      if (grid) grid.innerHTML = skeletonCards(10);
      loadRank(true);
    }
    return;
  }
  const chip = t.closest('.chip-btn[data-genre]');
  if (chip) { selectGenre(chip.dataset.genre); return; }
  const stype = t.closest('.search-type');
  if (stype) {
    if (S.searchType !== stype.dataset.stype) {
      S.searchType = stype.dataset.stype;
      $$('.search-type').forEach((b) => b.classList.toggle('active', b === stype));
      S.searching = false;
      if (S.query) runSearch(S.query, true);
    }
    return;
  }
  if (t.closest('#search-go')) {
    const input = $('#search-input');
    S.searching = false;
    runSearch(input ? input.value.trim() : '', true);
    return;
  }
  if (t.closest('#search-more')) { fetchSearch(S.pageNo + 1, false); return; }
  const libTab = t.closest('.lib-tab');
  if (libTab) {
    if (S.libTab !== libTab.dataset.tab) {
      S.libTab = libTab.dataset.tab;
      renderLibTabs();
      if (isCloudTab(S.libTab) && S.account.signedIn && !S.cloud[cloudKindOf(S.libTab)].length && !S.cloud.loading) {
        loadCloud(cloudKindOf(S.libTab));
        return;
      }
      renderLibrary();
    }
    return;
  }
  const retry = t.closest('[data-retry]');
  if (retry) { retryAction(retry.dataset.retry); }
}

/* ================= 启动 ================= */
function init() {
  $$('[data-icon]').forEach((el) => { el.innerHTML = I[el.dataset.icon] || ''; });
  try {
    const raw = localStorage.getItem('honggo.settings');
    if (raw) S.settings = Object.assign(S.settings, JSON.parse(raw));
  } catch (_) { /* ignore */ }
  if (window.hongguo && window.hongguo.appInfo) {
    window.hongguo.appInfo().then((info) => {
      const ver = $('#ver');
      if (ver && info && info.version) ver.textContent = 'v' + info.version + ' · 仅供学习交流';
    }).catch(() => {});
  }
  $$('#nav .nav-item').forEach((btn) => { btn.onclick = () => navigate(btn.dataset.nav); });
  $('#btn-settings').onclick = openSettings;
  $('#side-account').onclick = () => {
    navigate('library');
    if (!S.account.signedIn && !S.account.validating) openLoginModal();
  };
  loadAccount();
  setInterval(() => { if (S.account.validating) loadAccount(); }, 2000);
  $('#global-search').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#global-search-input');
    const q = input.value.trim();
    if (!q) { navigate('search'); return; }
    navigate('search', { q });
    input.blur();
  });
  $('#content').addEventListener('click', onContentClick);
  document.addEventListener('error', (e) => {
    const el = e.target;
    if (el && el.tagName === 'IMG') {
      el.style.visibility = 'hidden';
      const holder = el.closest('.poster, .hero-poster, .detail-poster, .history-cover');
      if (holder) holder.classList.add('noimg');
    }
  }, true);
  initPlayer();
  navigate('home');
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
