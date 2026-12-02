// ==UserScript==
// @name         YouTube → 哔哩哔哩伪装
// @namespace    hermes.local.bili-camo
// @version      1.0.0
// @description  把 YouTube 伪装成哔哩哔哩：亮色皮肤、小电视 LOGO、粉色主色、标签页标题与图标
// @author       hermes
// @match        https://*.youtube.com/*
// @match        https://*.youtube-nocookie.com/*
// @run-at       document-start
// @inject-into  auto
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const PINK = '#fb7299';   // bilibili 主色
  const BLUE = '#00aeec';   // bilibili 链接/UP主色
  const PAGE = '#f1f2f3';   // bilibili 页面底色
  const TEXT = '#18191c';   // bilibili 主文字色
  const SUB  = '#61666d';   // bilibili 次要文字色

  const STYLE_ID = 'bili-camo-style';
  const LOGO_ID  = 'bili-camo-logo';

  /* ---------------- 样式 ---------------- */
  const CSS = `
/* ===== 基础：强制亮色 ===== */
html { background:${PAGE} !important; color-scheme:light !important; }
body, ytd-app { background:${PAGE} !important; color:${TEXT} !important; }
ytd-page-manager, ytd-browse, #content.ytd-app { background:transparent !important; }

/* ===== 主题变量（覆盖 YouTube 的 design token）===== */
html, html[dark] {
  --yt-spec-base-background:#fff !important;
  --yt-spec-raised-background:#fff !important;
  --yt-spec-menu-background:#fff !important;
  --yt-spec-general-background-a:${PAGE} !important;
  --yt-spec-general-background-b:${PAGE} !important;
  --yt-spec-general-background-c:#fff !important;
  --yt-spec-text-primary:${TEXT} !important;
  --yt-spec-text-primary-inverse:#fff !important;
  --yt-spec-text-secondary:${SUB} !important;
  --yt-spec-text-disabled:#c9ccd0 !important;
  --yt-spec-icon-active-other:${TEXT} !important;
  --yt-spec-icon-inactive:${SUB} !important;
  --yt-spec-icon-disabled:#c9ccd0 !important;
  --yt-spec-call-to-action:${BLUE} !important;
  --yt-spec-suggested-action:${BLUE} !important;
  --yt-spec-brand-button-background:${PINK} !important;
  --yt-spec-brand-icon-active:${PINK} !important;
  --yt-spec-static-brand-red:${PINK} !important;
  --yt-spec-static-brand-white:#fff !important;
  --yt-spec-badge-chip-background:rgba(0,0,0,.05) !important;
  --yt-spec-10-percent-layer:rgba(0,0,0,.06) !important;
  --yt-spec-button-chip-background-hover:rgba(0,0,0,.06) !important;
  --yt-spec-touch-response:rgba(0,0,0,.05) !important;
  --yt-spec-brand-background-solid:#fff !important;
  --yt-spec-brand-background-primary:#fff !important;
  --yt-spec-inverted-background:#000 !important;
  --ytd-searchbox-background:${PAGE} !important;
  --ytd-searchbox-legacy-button-color:${PAGE} !important;
  --ytd-searchbox-border-color:${PAGE} !important;
  --ytd-searchbox-legacy-border-color:${PAGE} !important;
}

/* ===== 顶栏：白底 + 细分割线 ===== */
#masthead-container, ytd-masthead, #background.ytd-masthead {
  background:#fff !important;
  box-shadow:0 1px 0 rgba(0,0,0,.06) !important;
  border-bottom:none !important;
  backdrop-filter:none !important;
}

/* ===== 搜索框：灰色药丸，放大镜在右侧（同 bilibili）===== */
ytd-searchbox #container {
  background:${PAGE} !important;
  border:1px solid ${PAGE} !important;
  border-radius:10px 0 0 10px !important;
  box-shadow:none !important;
  padding-left:10px !important;
}
ytd-searchbox #search-icon { display:none !important; }
#search-icon-legacy {
  background:${PAGE} !important;
  border:1px solid ${PAGE} !important;
  border-left:none !important;
  border-radius:0 10px 10px 0 !important;
  box-shadow:none !important;
}
#search-icon-legacy yt-icon { color:${SUB} !important; }
ytd-searchbox input#search { color:${TEXT} !important; }
ytd-searchbox input#search::placeholder { color:#9499a0 !important; }
#voice-search-button { display:none !important; }   /* bilibili 没有语音搜索 */

/* --- 新版组件（yt-searchbox，2025+ 全量灰度）--- */
yt-searchbox .ytSearchboxComponentInputBox {
  background:${PAGE} !important;
  border:1px solid ${PAGE} !important;
  border-radius:10px 0 0 10px !important;
  padding-left:12px !important;
}
yt-searchbox .ytSearchboxComponentSearchButton {
  background:${PAGE} !important;
  border:1px solid ${PAGE} !important;
  border-left:none !important;
  border-radius:0 10px 10px 0 !important;
}
yt-searchbox .ytSearchboxComponentSearchButton svg { fill:${SUB} !important; }
yt-searchbox input.ytSearchboxComponentInput { color:${TEXT} !important; }
yt-searchbox input.ytSearchboxComponentInput::placeholder { color:#9499a0 !important; }

/* ===== LOGO ===== */
#logo-icon svg:not(#bili-camo-logo), ytd-logo svg:not(#bili-camo-logo), ytd-topbar-logo-renderer svg:not(#bili-camo-logo) { display:none !important; }
#logo-icon { width:40px !important; height:36px !important; }

/* ===== 缩略图圆角 ===== */
ytd-thumbnail, ytd-thumbnail #thumbnail.ytd-thumbnail, ytd-playlist-thumbnail {
  border-radius:8px !important;
}
ytd-thumbnail img { border-radius:8px !important; }

/* ===== 左栏 ===== */
ytd-guide-renderer, #guide-content.ytd-app, ytd-mini-guide-renderer { background:#fff !important; }
ytd-guide-entry-renderer[active], ytd-mini-guide-entry-renderer[active] { background:rgba(0,0,0,.05) !important; }
ytd-mini-guide-entry-renderer[active] yt-icon { color:${PINK} !important; }

/* ===== 更新徽标（红点改粉）===== */
ytd-notification-topbar-button-renderer .yt-spec-icon-badge-shape--type-notification,
#notification-count { background:${PINK} !important; }

/* ===== 播放器进度条 ===== */
.ytp-play-progress, .ytp-swatch-background-color { background:${PINK} !important; }
.ytp-scrubber-button { background:${PINK} !important; }
.ytp-volume-slider-handle { background:${PINK} !important; }
.ytp-large-play-button path, .ytp-large-play-button svg { fill:${PINK} !important; }   /* 大播放键改粉 */

/* ===== 订阅按钮 → bilibili「关注」粉色 ===== */
ytd-subscribe-button-renderer button,
ytd-subscribe-button-renderer tp-yt-paper-button,
ytd-subscribe-button-renderer .yt-spec-button-shape-next {
  background:${PINK} !important;
  color:#fff !important;
  border-radius:8px !important;
  border:none !important;
}
ytd-subscribe-button-renderer tp-yt-paper-button[subscribed],
ytd-subscribe-button-renderer .yt-spec-button-shape-next[aria-pressed="true"] {
  background:rgba(0,0,0,.06) !important;
  color:${TEXT} !important;
}

/* ===== 视频页：UP主名字用蓝色 ===== */
#owner #channel-name a, ytd-video-owner-renderer #channel-name a { color:${BLUE} !important; }
#above-the-fold #title h1, ytd-watch-metadata #title h1 { color:${TEXT} !important; }
ytd-watch-metadata, #below { background:transparent !important; box-shadow:none !important; }

/* ===== 隐藏最像 YouTube 的元素 ===== */
ytd-reel-shelf-renderer { display:none !important; }                                   /* Shorts 货架 */
ytd-guide-entry-renderer a[title="Shorts"],
ytd-mini-guide-entry-renderer[aria-label="Shorts"] { display:none !important; }        /* Shorts 入口 */
yt-upsell-dialog-renderer, ytd-mealbar-promo-renderer { display:none !important; }     /* 带红色 logo 的推广弹窗 */
ytmusic-guide-entry-renderer, ytd-guide-entry-renderer a[title="YouTube Music"] { display:none !important; }
`;

  function addStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  /* ---------------- 小电视 LOGO ---------------- */
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /* YouTube 的 CSP 开了 Trusted Types，innerHTML 会被拒；用 DOM API 构建以绕开 */
  function buildLogo() {
    const mk = (tag, attrs) => {
      const el = document.createElementNS(SVG_NS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      return el;
    };
    const svg = mk('svg', { id: LOGO_ID, viewBox: '0 0 46 40', width: '40', height: '35' });
    svg.style.display = 'block';

    const ant = mk('g', { fill: 'none', stroke: PINK, 'stroke-width': '4', 'stroke-linecap': 'round' });
    ant.appendChild(mk('path', { d: 'M14 11 7 3' }));
    ant.appendChild(mk('path', { d: 'M32 11 39 3' }));

    const body   = mk('rect', { x: '1', y: '10', width: '44', height: '29', rx: '9', fill: PINK });
    const eyeL   = mk('circle', { cx: '16', cy: '22', r: '2.6', fill: '#fff' });
    const eyeR   = mk('circle', { cx: '30', cy: '22', r: '2.6', fill: '#fff' });
    const smile  = mk('path', {
      d: 'M16.5 27.5c3.4 3.6 9.6 3.6 13 0',
      fill: 'none', stroke: '#fff', 'stroke-width': '3', 'stroke-linecap': 'round'
    });

    svg.append(ant, body, eyeL, eyeR, smile);
    return svg;
  }

  function paintLogo() {
    const host = document.querySelector('ytd-topbar-logo-renderer #logo-icon, ytd-masthead #logo-icon, #logo-icon');
    if (!host) return;
    if (host.querySelector('#' + LOGO_ID)) return;
    host.replaceChildren(buildLogo());
    host.setAttribute('style', 'width:40px!important;height:36px!important;display:flex!important;align-items:center!important;justify-content:center!important;');
    const link = host.closest('a');
    if (link) link.setAttribute('aria-label', '哔哩哔哩');
  }

  /* ---------------- 左侧导航改写成 bilibili 文案 ---------------- */
  const LABELS = {
    'Home': '首页', '首页': '首页',
    'Subscriptions': '番剧', '订阅': '番剧', '订阅内容': '番剧',
    'You': '我的', '我': '我的',
    'History': '历史', '历史记录': '历史',
    'Trending': '热门', '时下流行': '热门',
    'Music': '音乐', 'Gaming': '游戏', '游戏': '游戏',
    'Library': '收藏', '收藏夹': '收藏'
  };

  function paintGuide() {
    document.querySelectorAll('ytd-mini-guide-entry-renderer, ytd-guide-entry-renderer').forEach(function (r) {
      const a = r.querySelector('a#endpoint, a.yt-simple-endpoint');
      if (!a) return;
      const name = (a.getAttribute('title') || a.getAttribute('aria-label') || '').trim();
      if (/^shorts$/i.test(name)) { r.style.display = 'none'; return; }
      const zh = LABELS[name];
      if (!zh) return;
      const t = r.querySelector('span.title, #endpoint .title');
      if (t && t.textContent.trim() !== zh) t.textContent = zh;
    });
  }

  /* ---------------- 标签页图标 ---------------- */
  const FAVICON = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 46 40">' +
      '<g fill="none" stroke="' + PINK + '" stroke-width="4" stroke-linecap="round">' +
        '<path d="M14 11 7 3"/><path d="M32 11 39 3"/>' +
      '</g>' +
      '<rect x="1" y="10" width="44" height="29" rx="9" fill="' + PINK + '"/>' +
      '<circle cx="16" cy="22" r="2.6" fill="#fff"/>' +
      '<circle cx="30" cy="22" r="2.6" fill="#fff"/>' +
      '<path d="M16.5 27.5c3.4 3.6 9.6 3.6 13 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
    '</svg>'
  );

  function paintFavicon() {
    /* YouTube 声明了 16/32/48/96/144 多个 <link rel=icon>，且（首页尤其）会周期性把自己的
       href 改回去。策略：只保留我们自己那一条 sizes="any" 的 SVG，其余全部移除；
       再挂 MutationObserver 在 head 上，谁被插回来就同步删掉。 */
    let best = document.getElementById('bili-favicon');
    if (!best) {
      best = document.createElement('link');
      best.id = 'bili-favicon';
      best.rel = 'icon';
      best.type = 'image/svg+xml';
      best.setAttribute('sizes', 'any');
      best.setAttribute('href', FAVICON);
      (document.head || document.documentElement).appendChild(best);
    } else if (best.getAttribute('href') !== FAVICON) {
      best.setAttribute('href', FAVICON);
    }

    document.querySelectorAll('link[rel*="icon"]').forEach(function (l) {
      if (l !== best) l.remove();
    });
  }

  /* head 里出现任何 icon link 就立刻抢回，不给浏览器绘制 YouTube 图标的机会 */
  let faviconGuard = false;
  function installFaviconGuard() {
    if (faviconGuard || !document.head) return;
    faviconGuard = true;
    new MutationObserver(function () { paintFavicon(); })
      .observe(document.head, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['href', 'rel']
      });
  }

  /* ---------------- 标签页标题 ---------------- */
  function paintTitle() {
    const t = document.title || '';
    if (t.indexOf('哔哩哔哩') !== -1) return;
    let clean = t
      .replace(/\s*[-–]\s*YouTube\s*$/, '')
      .replace(/^\(\d+\)\s*/, '')
      .trim();
    if (!clean || /^(YouTube|YouTube Studio|Watch on YouTube)$/i.test(clean)) clean = '';
    document.title = clean
      ? clean + '_哔哩哔哩_bilibili'
      : '哔哩哔哩 (゜-゜)つロ 干杯~-bilibili';
  }

  /* ---------------- 去掉深色主题属性 ---------------- */
  function killDark() {
    const h = document.documentElement;
    if (h.hasAttribute('dark')) h.removeAttribute('dark');
  }

  function tick() {
    addStyle();
    killDark();
    paintLogo();
    paintGuide();
    paintFavicon();
    installFaviconGuard();
    paintTitle();
  }

  tick();
  document.addEventListener('DOMContentLoaded', tick, { once: true });
  setInterval(tick, 700);

  /* YouTube 是 SPA，路由变化时立刻再刷一次 */
  window.addEventListener('yt-navigate-finish', tick, true);
  window.addEventListener('yt-page-data-updated', tick, true);
})();
