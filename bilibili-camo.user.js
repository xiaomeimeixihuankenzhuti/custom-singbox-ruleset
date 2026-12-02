// ==UserScript==
// @name         YouTube → 哔哩哔哩伪装
// @namespace    hermes.local.bili-camo
// @version      1.3.0
// @description  把 YouTube 伪装成哔哩哔哩：亮色皮肤、小电视 LOGO、粉色主色、标签页标题与图标
// @changelog    1.3.0 favicon 改 PNG（Safari 26 以下不认 SVG）+ MutationObserver 抢占
// @author       hermes
// @match        https://*.youtube.com/*
// @match        https://*.youtube-nocookie.com/*
// @run-at       document-start
// @inject-into  auto
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const VERSION = '1.3.0';
  try { window.__biliCamoVersion = VERSION; } catch (e) {}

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
  /* 用 PNG 而非 SVG：Safari 26 以下完全不认 SVG favicon（caniuse: 3.1–18.7 全否），
     PNG 全版本通吃。5 个尺寸全部内联成 data URI，零外部请求。 */
  const ICONS = [
    { size: 16, href: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABlUlEQVR4AaRSO0vDUBT+zk2qIFi0oNJBEHQUkQ6ujqKLdij4mLWTVCuKiGAXJ7WDg7RF8TEJLjr4/gOCLh2KOjgJuin4QOgj13suJdiklBbD/ZJzvhckROCfly6Qi1vN2WhyR8Zieq/UyR7tVRn26UA2Z7QJwnjhw3/IZCWwh4AJzrBPF9RvhB8KwJgEQvloapOFcmCNPUQY5Qx7dAEPBoSpmo8l5HQumrjIzSaXSqA41iDlCZSXMwzBN9V8KqV1pNpHeAdoAITVEjAHdRENs1eVn6kNIjuXiKjmIV5qAmGQs0JI6nMGqb3FSaEcx1n9Cn/d1N0BYyYI0d9j0zwzx5pNFgdXgXx6gXVzD/n4XLRAz5pTmk0WB1cBfrKgOg+otxPwNoB8jaBAF2AYYK2Ysx/uAiVZ57cgvw/mQghGJAhqbYJ1eacU9xFSIuOk5dsnCrtXyC/vI79ygMLeNfD+5bSpXwIZYX5jTSlphVpPmrOCUuGc6X0NADRPwHY1YC9nOKu/AcVilic+tW7Gw5PVgL2cAYBfAAAA//9bRw5aAAAABklEQVQDACENsSEXg7/BAAAAAElFTkSuQmCC' },
    { size: 32, href: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAADoElEQVR4AcxWS2xUZRg93z+301AEjEYJGBETAwk+NpJqQyJufGzAhSZ24YJHaBUXOqXGnfFt0tBhZTITfGxcNCrRRDaaYIJB0o2JjzbqQsMjQEgoLIBFO/fej//8d+bOP08upS1M5vvv9zjfOSe3t+01uMWf28+A7itt0jcOrl7oG0NOcjfzNtyB2ZHSK6HKdJjTU5XR0kAzeL41uchJbmr4PA0GjMq6ZKh5iWVCRw8+mNTzP8lBLkDzZKlrsAIaDPQcGP7Yto/YgALrwlgntPD1MtbzCe46DstV3T9S1aiWTQbYDQSDVnyauXXdH8qliSS/8TPZ1X5ukpPczP1ouAMcyPjwBTXxoL0FM6xtbJ8rlMv2ekPf6s52t6SYISe5Xe0dLQY4693/2hRUBpkzRDBUKZTeY54liOVOirVcjjNt1JMWA5VC+S3rfhJGv7ewWRvJV+Sdykj5qo0r14mrsNhkyZ2z5CInuV3HO1IDc4XS5rmR8r8QjFn3T1jMchu9Nvxvny3Y7xbEWFj6Jcdyx2m5qUGt2tQZ0DfLa4zIYQE21AaLdaWGWC1qUsMZiHL4SIEF/+tHgQ6xmpqcGd376R2q2MliKYOa1DZhb8/jSynsa1Hb/uijFX6zUy6PrIfp39hpnPaJITZtdElEohXuGeiCcSOz9THkdj4L8/JWd3XNNoeP4U4bSEsrkwFZX38+5aG1LSS1hj/zd2rzdtdMBuLf/0t348l/0rw58Wf+TjPOrzMZ0D/+R/juV4jGvkH8w6S/35BzRgyx3GkYdigyGeCurOqDsc+BbKq+MrDZFPLwAzA7noGs7GuadC6zG9h4P+SeVcjtfh5m25OQNXcB+QBYloesvRvmhQHkdj0HufdOyIb7Ois2TTIbiI/+ifhY8ppgnra/FaMvIfhkF4IPdyC370WYpx511PGxKcS//OXyLIdRNXNZgAgjxN/9iujLn6Bn7atCHNfXbK5nZhB98aPFHAcib1ZHtWTUNhUJ/26ZdGno1AlE44cQvv05ov3fugfT5cVD0OmTXTZbR9Q2fcXXT9v/UO49sBXSpRMr9NxF6PlLgM27INuPVH+mtnsGcioftEctXjeAeZ/szoAcGDoqgj1sLEVQi5rUcgaYBOPDnwGyBdDDWLQPuWVLopWIpAZY9hSHjvcUX90WBMHKQMxmRTSwEEEucpKbGtSqRYOBWlPGdl+W8T2/5Yt7JxciyEXOGr9/bWvAB9xsfr39awAAAP//WewblQAAAAZJREFUAwDN45pQeSQAKAAAAABJRU5ErkJggg==' },
    { size: 48, href: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAFT0lEQVR4AexZXWgcVRT+7szuRlqC9UXS0CerTfpSLSE2eYhtFbQPjQpWExR/8MHdVmg2SYmC0EpFog/JttSW/JUqjXRRjNCXKIqIVgktKPhXrYKifdMo1oY0mZ/rObM7zZ2d2cxmNk02pcMc5txzv3PO9+2d3NnZaFjhxw0By72A1+cKyPSJNWb34Cmja/C80T3Ys1yfMvdmDsyFOQXxCFwBSzMOS4l2SqiHxOtW91AH+Ut6znJP6k1N65kLcyLfdwYKkFLWqUhbykNm10CbGruWPvcS1FPtUcjJnQsWIOzjLsC9Sois0Tm01R1fqyv34F6F9WUAJ8YECkj07x6GkAcZ4DEhs7LnuGd1PPNlDq50HKujvllfGeLicPJNAIECGBfvSx2ge2+IfcVqTMPMyhcGb1Zii+L+TTV1TWfyNWpB5sBc1JjqFxXAoEQmmaTrabK5U+Au0wA3mostglfNNal2QanTeQ4F4bnhvAIYFpNTtBvJs+wrtmO2a+CEMi7Lzdfa4S0iz+Z6e6OFo1ABItM1bWp6Oy3l72qygHjG6BzsVWNRfK7BtdRc7sU9ubcaD/JDBRidx1p0y7pXCIxBwvIUEXiRPr3sbOdARyTrGsiCanhqUg/uxT25t2cuYBAoYKrnSC09ATNklyD0z4QQI5SbpmY6XT0nfXptNH8okkH4ny0C3CNN9UZAvZkDWYY5IeDwCTC7h56oMqsuEDZNVk223CdzSCeMxM/MrZCMRwDdBnvoiTcqIVcXApd9LLCKuTFHlctVAca+YbrPxVF1shJ9IcRR5upyuyoAtv2aG6z4q8LVEWB2DjxEpBvJVsrZmOec+yphCzyMFXa4nJ0VAEQTQo9KA+Q4OwIEsK7S6IXxcTk7AsLAxeZFwx3Q2rZCe6ABqIoXg/njhOUczuUafkDpkcgCmID++HZod9dBu78B+t7S/4wYyzmc69TgD6B0zh5kdAH3bfYUEjW3QGxe74kFDRjDWHVOK6ilzoX5kQVA96eKWCysHwIxAbVCC+UBfhb5ibCLPXHeCzFM2N/95o0FjBwMYdUpXy11MsSPLuDdz2F//DXkxb8gv/kV1hv04jY9E9KOpgnDWM7hXK5hUy2aiXRGFsDd7PFzsDJjsN76yBHCsVKMiXMO53KNUnKKYcoSwEW15o3OVipuXcPDkoyxWvs2aFvqS8LPBypLgNiwDtquFjjb4b5d0LZtAr30oOghBLTtd0JnbOMGaI/dA3F7Lco5yhKAyUtzvWkn0VqboO/eCa1pI8Rt9OvIqipg9U3krwWvlL6nFdrOLVB3MKnWmKtWsleWAG5uZT8F6C3c7SjW10J7tAX68w8i9srTiB18ivxW8Eo5olygTS+/b38C/HPZjUS6liWAO8pzF2CNfAD8O8XD0oxIWyPjkF/9Uhp+HpQrQLkX5kEXmZI//gHz1VOw3/8C7OPKrB9JMZ6z3zsDszcL+dNFP2ZhEYdzXoD8dmG5AWjLhn3me1jD4zBfehPmyydzWyxts+aBk06M5+wvfwAIG1BhgaEcZ0eAlOLDBWaHw/+bdp4NvOfj8nQ4foEIl7MjYMacGaV8k2ylnGaec+6VsvrI3j8BsR8r5hD7c5yRE8C84/3P9dJPh2PsV7RJjDlc8ySdWyjvI55JPiKFfMcdV9qVuTFHlZdHAE8k+lJt9AtYmh5OkzyOZIudJOUkc2JuhaV9AhiQyKQOx6bEWgH5JH19of8DyAmK81a7hCYnuDdzYC7MiTj4zkABjBJDSSPWnxqN9SWfjfenmuP9yU1La6lm7s0cmAtzCrKiAoLAlRi7IWC5V+V/AAAA//9b0TGwAAAABklEQVQDADeNR39N8ZbKAAAAAElFTkSuQmCC' },
    { size: 96, href: 'data:image/png;base64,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' },
    { size: 144, href: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJAAAACQCAYAAADnRuK4AAAQAElEQVR4AexdC4wcZR3/f7O71yItioBSeWhb5SESjLwCJiAmYAVafAQoiUQI9O5oQbi9o0EKWEEQKHdXqLS3hxAkRI6HiZUKoSYgSELQIKIpgUABhfKQh1ig5W535+P/m93t3ezN7s583+zuzOx3me9m5pv/8/f73czud9urRebLIKCBgBGQBnjGlcgIyKhACwEjIC34jLMRkNGAFgJGQFrwGWcjIKMBLQSUBaSV1TgnBgEjoMRQ2Z5GjIDag3tishoBJYbK9jRiBNQe3BOTNVQByYE7ds5fPLKgmB0dyPfn+gv9o99NDFIxbSTfN7IAXDicMDev9g3tFGYroQkoz6Ip2NvfoaJ40Ca5iiTdIKV8IJ/NvTaeHTk9zKJNrMYIAHNgT0I8CC4cTpibPcXO74GrxhH8WYQioHx2ZBVBNEQzPdLuZZEYy2dzlzvXzLemIwCsgTkn2otH9cYcyVV5h7PqS8HPreAubo+J7LqziMQANf66cqJvpLuxmbHQQaCM8ZWNY4iBEneNLetZaAtIkPUL8vklhMh9nB1d5NPcmAVEANgCY79uIgB3VONLS0DywtyRHNfrNsnT3luK7LGJvnVHeF81s6oIAFNgG9B/rzKHAd0mzbUENGHZX5wM5fdI7ETCGtt+YW5fvx7Grj4CDpaMKRFjS8G+1DiczKElIClSH0+G8n8kiOZalli36dSVXf69jKUXAnLlyi5gCUy9rjeaU+WwEldLQDPs4j8rgYLuLSFP/Mo+e94a1M/YuxEobJ1zKbB0z/o/0+EQWbQEJFaf9wq/fd+AQCpDkPgRr0nwEoAfb2NTjUAZu59Vz/s/lxtKHPr3qLbUEhCCSdu6nBeqijhWG3KAV0uvUPPtXK8SZtLP8ok3SJKKMi+1cbe8o/uf7Vrd/Q8h5WL/Hh6WQvy8vH7hcdFMVSPgYMWYVc8HObeZs6415z0dxMfLVltACJpe3XuflHQBjlWHMGtEvqALutbjFRRczWDOvK4FnQtFQEjaNdzzK95fxUN5S5O8S/aPHq4cIOGOWOsBRpptXlXmSjNMyT00ASFcZqjnCv7l3TCOVYYk+lRRyjGZvW0fFf8k+2CtxxLWXcBItU8paNjhSDWAh1+oAkL8zGB3lm+RYzhWGQzQvILMr5PduYyKfxJ9gEXaorXARrU/cNI12JNV9a/lF7qAkCgzXljC+4081DZBJxVnU1hrRGo1RMirOFvcRIyJRkkb3y9xohHC27UpAhJrl32YlqllnHILD6WNf2LOLK9zKPknxQkYSCl7NfrZUpSFZZ9jTjRi1HRtioCQTQyf+yL/1ODtvd4aUQd/jijv9K6x1kNUBAczh5e9CE6aMZomIBSbGex5XAgLIsKp6riykB3FI1HVP5Z+5Z59fK6ndntCyMXgoLaF/pWmCgjlpQeXaK8RSZKjhYGRhYjXCQO9omedXvklwAXpwd77dGL48W26gFBEed3hahyrDmmLsU5YI0KP6FUVp7JfqGs95Zieu5YICJl5/eEyEkJ5jYhjJH6NCOtfWAdDrzzUtias9dQrpGUCQhEZXiMiQX/EscrAOkgr14hUalT1wVqP0xvRPOUYgsYyTVjrqVdPSwWEQt5Ppc8gEnprRDuT8kIlRfSrMItW8A/XSerliY2Z7c76m3oIBc+WC2iP68/5oFiwzxdE6mtEgn6A9RGFfiPpUu5F+XM9wLIorWVYf2t1gy0XEBqceVPvC1IW+U7E6xSYUBpyoLROouQcGadSD3prPfw7rsUzse7Whq7aIiD0mRle+hebCCLCqeqI9RpROGs9VtPXeuqR01IBvb381tnj/SNfzfeNHlu4KHeSJDEuBI3WK7DRNayXTGRzP8HnZOI0iv2jF6L2Rv3Vuy4kjRaknACWwBTYAuN6PmFfa6qAZN+vj8j35y4pZHPrefznM4XCVkuKTSTkn6VFG1Ik1/OCV7duU/wa4EbEitOwpVyt2zc/urrRM7AEpsAWGANrHuuBPTjQzVPPP3QBjfflDubn+nV8V3i5IIpPkqRfSqJFPDrnMz71EG/BNWDNYxGwBwfgApyAm7DThyYgLvC4fHb095Yg/FOf5XxX+FLYxZp4agiUuVgObsARuFKLNN1LW0DjF918YKF/9G4O/TCRPIX3Zos0Ag5HD4MzcKdbqpaA8n25iy0r/ayU8jTdQox/axEAZ+AOHOpkVhKQ7M/tzrfB9bxyer1OcuMbAQQEXQ8uwalKNYEFNNE3clhe0hOczPyZFgYhIdsicApug/YTSED5gVu+LUg8Ioi+HDSRsY82AuBUMLfgOEilvgWU7x85hmz7AX5szQqSwNgGQaDNtoJmgWOHa5+l+BIQPx8PENLCp9tm+IxrzOKLwAxwDc79tNBQQLwgJQqS7pAk9/AT0NjEHwFwXeKcnzcN2mkooGI2t45jmH9uzCB02HZ4mfu6bdcVUCGbO5XvQD11I5iLiUUA3EMD9RqsKSC5cqVlk7y2nrO5lnwEbKJroYVandYUUGHrnBX8tk7587m1Epr5eCEgiOZBC7Wq9hSQvODOXdhxeS0nMx85BJpaELQATXgl8RRQoeujpfz8M+s9Xoh14By0AE14te4pICHFOV7GZq5zEailiWkC4t/OnsDrAOZXFZ2rFc/OoQloo/riNAFJQd8j82UQ8EDASxvTBMQTCzx8zZRBgLy0wXOTyMjlt+zNL5jmTs6YI4PAJALQxjbWyOQMQVSTp4WC2H/yzBx1AgJBe8xUacR1B7Ks4kFBAxr7zkKgWiMuAdk2ze8sOEy3QRGo1ohLQBws0H8ex/Zm6zwEXBpxC0jIXTsPD9NxIASqNOIWkBQzAwUzxp2HQJVGXAISRJ/vPERMxzoIuATE7/Pf0gnWUt8ZGbKOO4RS3SdS6tLFlL7sDEotW0jWgsNIfHZ2S0vxkww1oTbU6NTKNaN29EDci58YkbIpF+MSUHku8jvr6IMofc3ZZJ18JIn99yax2y5Eu84mMW8OWcd/g1IrznCEFJVGHOGgJq4NNTq1cs2oHT04vXBPUak3SB2xE5C16CiyfvjNhj06QjrreKJUG1vk3CmuAbU0Khg9obdGdlG73kZ0g0NhfesQso492LejOHgupb7fWGy+AwY0RG7U4NcNvaFHv/ZRsIuNgMSus8laeGRgzMRRB5LYb+/AfroOyIncQeOgR/Qa1K9d9vER0DFfU8bIeaGq7K3mqJNTaPSqVq26V3wEdOC+yl2K/XjxtJXvdDiXk1OxYqHRq2JKZbd4CMgSJPb4tHKTcBS78zs1HLRg6OZyeuWeW1CqdorgAtJOqRAgnVJwqnJJp6smmngaRq4wem5ii5XQ8RDQRIEIo1K1yv7D7Speaj66udArhlr2lnrFQ0AMiXzlTf6uuH2wjeS7WxWdg7s5uThncM+Sh1avpRAt+x4fAT29WRkU++9N+x8fa9akk1Nq9FqzoCZdiI2A7L8+T3LLO8FhyBfJfvRfwf00PZycnDtoGPSIXoP6tcs+NgICQPbvHieS/CtfnPgcxXsfI/r/Rz6tQzTjnE7uICG5N6fHID5tto2VgOS//0vF3ANEW7f5gs2++1GST73gy7YZRsiNGnzF5p7QG3r0ZR8RoxYKKJyO5QtbqLDqXrIf48dSnt+deYQFcUXY8GPP43JLp/A4Qi2oyTMx94Be0BN687SJ8GTsBORguW2c7PVPUOHS26m4dgPZY4+Sfc9jVLzlQSpc9hsq/vYRkm/+zzGNwjfUgpqc2rhG1IqaUTt6QC/EPUWh1qA1xFNAlS5tm+Tm18n+2/NkP/kcyedeJdo+XrkavT3XhhpRK2pG7cQ9RK9Q/xXFW0D++zSWTULACKhJwHZK2EQJSMz/QuR5i0ONQUBMhIBSSxdSaZxM6cFusr5zKEWJKNSC+lBbaulkjUGIiqptHARUF7uSWOawYObssLNOOJQFdbIjpB2TbTpAfRCNmD9ZH0op1bgQh7EesRYQyAERtRjANdjUut7seeRGDbXyQFSwqXU9DvOxFhAeDY1ABoHtICnFj1XkblSfnx4axWjn9VgLyC9wINIhlF8b+fVRtYMgkAt3F9UYcfLrCAGBEBAKIeFuhIG5MEdFOCl+kYxcYcaOcqxYC8hZyQ2IriMifpENEWEEdJ9mrisclR6mFdHGiVgLyH7oKf5VxhtK8FWEhLfWEBIGxNAoGGwwUvwaB74pjTuOvfEpQg+Nckb5eqwFBGCLa+8nEIHj6uH3vCImiAGiqDdgg6H7mJKb34i9eIBv7AWEJvBTrCsixGnVQK0QfqvyNTNPIgQEgOIiIogHtaLmJIzECAhkgBh8xgbHURyoDTVGsTa/NQkSrr8hlSgBAQS5+XUq9I9qvy5CrLCG5Nc7qElybWHFbFccSbYrtVtAQk64rsb4BD/pzuOC3+m0qw3JwsFdJymvdxwcBbn+EKtbQCTed4wS8s0REb/Vx08/xNSqtqYKRybgruPGza0Rl4AkSY1//ulOE7UziMm3kBSLl1PuODJxwimBUq0Rl4BSQrxUMkvu96lCwl1JMukq3cIPAzHwmII48aiSCRVOBaNqjbgEJImerRgmfQ8hYYB0kI8BIUAQ9QZsSrb3E3wRI+mimaqFao24BJQS9NxU4047hhAgiHoDNp2Gy9R+qzXiEpBY1YO/YPD2VAdzbBCYgsDbZY3smHIJCLN8i3oIezMMAtUIeGljmoAsYa2vdjTnBgEg4KWNaQJKDy65jyS9CwczgiKQYHvWhKONqhanCQjXebH6NuzNMAhUEKilCW8Bpax1FUezNwgAAbuGJjwFtNMNS14WJNbA0QyDgCC5BprwQsJTQDBMFcXVvG/Dn/birGaLEgIfpYopaMGzppoCEjcueUsK+VNPLzPZMQhAA9BCrYZrCggOXYO9a0jQ/Tg2owMRYO4dDdRpva6A4JeesJbyXu2fPrCj2XwhEEWjN8rc162toYDEmiWvkZA/rhvFXEweAsy5w32DzhoKCP6Zwd4/8SvxM3FsRvIRANfg3E+nvgSEQOmh3jsliXNwbEZyEQDH4Npvh74FhIBdQ923CaLT+JgXJvm72ZKEgA1uwXGQpgIJCIHTQz33SouO5uNNPMyWDAQ2gVNwG7SdwAJCgq4bep587b2uw4SgUZybEV8EwCG4BKcqXSgJCInm3n72x+nBnp4iiVMk0TOYM6P1CGhkfAbcgUNwqRpHWUCVhDOHuv/QNdTzdSnleSTo+cq82UcUAeYIXGWYM3CnW6W2gCoFdA33jmQGew7ACzEiuaEyb/ZRQUBuADfgCFyFVVVoAqoUhBdimaHeheNFa09B4mx+vPHbf5n4fy5U6T8qe0nyJWAPDsAFOAE3YdcXuoAqBc7iX8amh7pv58fbmV1DvfPTMrUb2fJoIcXp3Nj5fJe6hCStMCMEDEheAkyBLTAG1sAc2IMDcFHhJex90wRUXagYPve9zOreJ9LD3fdwYzfzT8R1meGea8wIAYOh3uuAKbAFxsC6XVrAJAAAAGJJREFUGv9mnbdMQM1qwMRtLwJGQO3Fv33ZQ8psBBQSkJ0axgioU5kPqW8joJCA7NQwRkCdynxIfRsBhQRkp4YxAupU5kPq2wgoJCA7J4y7UyMgNx7mLCACRkABATPmbgQ+AQAA//9X070qAAAABklEQVQDAITRQYq8HQF/AAAAAElFTkSuQmCC' }
  ];

  function paintFavicon() {
    const head = document.head || document.documentElement;

    /* 1) 清掉 YouTube 自己声明的所有 icon link（它一次挂 5 条，还会周期性改回来） */
    document.querySelectorAll('link[rel*="icon"]').forEach(function (l) {
      if (!l.classList.contains('bili-fav')) l.remove();
    });

    /* 2) 数量不对就整组重建 */
    if (head.querySelectorAll('link.bili-fav').length !== ICONS.length) {
      head.querySelectorAll('link.bili-fav').forEach(function (l) { l.remove(); });
      ICONS.forEach(function (i) {
        const l = document.createElement('link');
        l.rel = 'icon';
        l.type = 'image/png';
        l.setAttribute('sizes', i.size + 'x' + i.size);
        l.setAttribute('href', i.href);
        l.className = 'bili-fav';
        head.appendChild(l);
      });
    }

    /* 3) 被改写的 href 拉回来 */
    head.querySelectorAll('link.bili-fav').forEach(function (l, idx) {
      if (ICONS[idx] && l.getAttribute('href') !== ICONS[idx].href) {
        l.setAttribute('href', ICONS[idx].href);
      }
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
