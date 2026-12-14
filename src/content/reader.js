(function () {
  if (window.__ACAY_READER__) return;

  const ACAY = window.ACAY;
  if (!ACAY || !ACAY.extract) return;

  const HOST_ID = "acayread-host";
  const SCROLL_STEP = 0.86;

  const ICONS = {
    moon:
      '<path d="M20.3 14.4A8.6 8.6 0 1 1 9.6 3.7a7 7 0 1 0 10.7 10.7Z" fill="currentColor"/>',
    toc:
      '<path d="M4 6h16M4 12h11M4 18h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    settings:
      '<path d="M5 7h14M5 12h14M5 17h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="9" cy="7" r="2.1" fill="currentColor"/><circle cx="15" cy="12" r="2.1" fill="currentColor"/><circle cx="8" cy="17" r="2.1" fill="currentColor"/>',
    theme:
      '<circle cx="12" cy="12" r="7.5" stroke="currentColor" stroke-width="1.7"/><path d="M12 4.5v15" stroke="currentColor" stroke-width="1.7"/><path d="M12 5a7 7 0 0 1 0 14Z" fill="currentColor"/>',
    layout:
      '<rect x="3.5" y="5" width="8.5" height="14" rx="1.6" stroke="currentColor" stroke-width="1.6"/><rect x="15" y="5" width="5.5" height="14" rx="1.4" stroke="currentColor" stroke-width="1.6" opacity=".55"/>',
    export:
      '<path d="M12 15V4m0 0L8 8m4-4 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    close:
      '<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    download:
      '<path d="M12 4v10m0 0 4-4m-4 4-4-4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 17v2h14v-2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    pin:
      '<path d="M9 4h6l-1 5 4 3v2h-5v6l-1 1-1-1v-6H6v-2l4-3-1-5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" fill="none"/>',
    check:
      '<path d="m5 12 4 4L19 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
  };

  function icon(name, size) {
    return `<svg viewBox="0 0 24 24" width="${size || 19}" height="${
      size || 19
    }" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  }

  const LAYOUTS = ["single", "book", "paper"];
  const LAYOUT_NAMES = { single: "单栏", book: "双栏", paper: "论文" };

  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    button, input, select { font: inherit; color: inherit; }
    button { cursor: pointer; }

    .ov {
      --ar-bg: #fbfaf6;
      --ar-fg: #23262b;
      --ar-muted: #7a7f88;
      --ar-line: #e6e2d9;
      --ar-card: #f3f0e8;
      --ar-accent: #8a6d3b;
      --ar-font: Georgia, serif;
      --ar-size: 19px;
      --ar-lh: 1.9;
      --ar-ls: 0.02em;
      --ar-para: 1em;
      --ar-width: 720px;
      --ar-img-w: 100%;
      --ar-img-h: none;
      --ar-radius: 10px;
      --ar-filter: none;
      position: fixed;
      inset: 0;
      z-index: 2147483646;
      display: grid;
      grid-template-rows: 58px minmax(0, 1fr);
      background: var(--ar-bg);
      color: var(--ar-fg);
      font-family: var(--ar-font);
      overscroll-behavior: contain;
      -webkit-font-smoothing: antialiased;
      animation: ar-fade .18s ease-out;
    }
    @keyframes ar-fade { from { opacity: 0 } to { opacity: 1 } }
    .ov.is-hidden { display: none; }
    .ov ::selection { background: color-mix(in srgb, var(--ar-accent) 26%, transparent); }

    .progress {
      position: absolute; left: 0; top: 0; right: 0; height: 2px;
      background: transparent; z-index: 60; pointer-events: none;
    }
    .progress i {
      display: block; height: 100%; width: 0%;
      background: var(--ar-accent); opacity: .85; transition: width .08s linear;
    }

    .bar {
      display: flex; align-items: center; gap: 14px;
      padding: 0 18px;
      border-bottom: 1px solid var(--ar-line);
      background: color-mix(in srgb, var(--ar-bg) 88%, transparent);
      backdrop-filter: saturate(140%) blur(14px);
      -webkit-backdrop-filter: saturate(140%) blur(14px);
      position: relative; z-index: 30;
    }
    .brand {
      display: flex; align-items: center; gap: 8px;
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      font-size: 14px; font-weight: 650; letter-spacing: .04em; white-space: nowrap;
    }
    .brand svg { color: var(--ar-accent); }
    .brand .site {
      font-size: 11px; font-weight: 500; color: var(--ar-muted);
      border: 0; padding: 0; margin-left: 4px; letter-spacing: .02em;
    }
    .brand .site::before {
      content: "·"; margin-right: 6px; opacity: .55;
    }
    .barTitle {
      flex: 1; min-width: 0; text-align: center; font-size: 13px;
      color: var(--ar-muted);
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      padding: 0 8px;
    }
    .tools { display: flex; align-items: center; gap: 2px; }
    .tool {
      display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      min-width: 34px; height: 34px; padding: 0 9px;
      border: 0; border-radius: 9px; background: transparent; color: var(--ar-fg);
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      font-size: 13px; opacity: .82; transition: background .14s, opacity .14s;
    }
    .tool:hover { background: var(--ar-card); opacity: 1; }
    .tool:active { transform: translateY(.5px); }
    .tool svg { display: block; }
    .tool.close:hover { background: color-mix(in srgb, #d9534f 14%, transparent); color: #c9433f; }
    .tool .label { display: none; }
    @media (min-width: 900px) { .tool .label { display: inline; } }
    .settingsToggle {
      font-family: var(--ar-font); font-size: 15px; font-weight: 650;
      letter-spacing: -.02em;
    }

    .scroll { overflow-y: auto; overflow-x: hidden; scroll-behavior: smooth; scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--ar-muted) 28%, transparent) transparent; }
    .scroll::-webkit-scrollbar { width: 10px; }
    .scroll::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--ar-muted) 26%, transparent); border-radius: 10px; border: 3px solid var(--ar-bg); }

    .stage {
      display: grid;
      grid-template-columns: minmax(0, var(--ar-width)) 248px;
      align-items: start;
      gap: 46px;
      width: 100%;
      max-width: calc(var(--ar-width) + 350px);
      margin: 0 auto;
      padding: 0 28px;
    }
    .ov.layout-single .stage {
      display: block;
      max-width: calc(var(--ar-width) + 68px);
      padding: 0 34px;
    }
    .ov.layout-single .rail { display: none; }

    .article {
      width: 100%; max-width: var(--ar-width);
      margin: 0; padding: 54px 0 110px 6px;
    }
    .ov.layout-single .article { margin: 0 auto; padding: 54px 0 110px; }
    .kicker {
      display: flex; align-items: center; flex-wrap: wrap; gap: 8px;
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      font-size: 12px; letter-spacing: .06em; color: var(--ar-muted);
      text-transform: uppercase; margin-bottom: 18px;
    }
    .kicker .dot { width: 5px; height: 5px; border-radius: 50%; background: var(--ar-accent); }
    .kicker .sep { opacity: .45; }
    .title {
      margin: 0 0 18px;
      font-family: var(--ar-title-font, var(--ar-font));
      font-size: clamp(28px, 4.2vw, 40px);
      line-height: 1.32; letter-spacing: -.012em; font-weight: 750;
      color: var(--ar-fg); text-wrap: balance;
    }
    .meta {
      display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px;
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      font-size: 13px; color: var(--ar-muted); line-height: 1.7;
    }
    .meta .author { color: var(--ar-fg); opacity: .8; font-weight: 550; }
    .meta .dot { opacity: .4; }
    .rule {
      height: 1px; margin: 30px 0 38px;
      background: linear-gradient(to right, var(--ar-line), color-mix(in srgb, var(--ar-line) 20%, transparent));
      position: relative;
    }
    .rule::before {
      content: ""; position: absolute; left: 0; top: -2px; width: 44px; height: 2px;
      background: var(--ar-accent); opacity: .55; border-radius: 2px;
    }

    .summary {
      margin: -4px 0 34px;
      padding: 15px 18px 16px;
      border: 1px solid var(--ar-line);
      border-left: 3px solid var(--ar-accent);
      border-radius: 0 10px 10px 0;
      background: color-mix(in srgb, var(--ar-accent) 4%, transparent);
    }
    .summary[hidden] { display: none; }
    .summaryLabel {
      margin-bottom: 7px;
      font-family: "PingFang SC", "Hiragino Sans GB", system-ui, sans-serif;
      font-size: 10px; font-weight: 650; letter-spacing: .2em;
      color: var(--ar-accent); text-transform: uppercase;
    }
    .summaryText {
      margin: 0;
      font-size: .92em; line-height: 1.85;
      color: color-mix(in srgb, var(--ar-fg) 80%, var(--ar-muted));
    }

    .content {
      font-size: var(--ar-size);
      line-height: var(--ar-lh);
      letter-spacing: var(--ar-ls);
      color: var(--ar-fg);
      overflow-wrap: break-word;
      word-break: break-word;
    }
    .content > * + * { margin-top: var(--ar-para); }
    .content p, .content div, .content section { margin: 0 0 var(--ar-para); }
    .content > :last-child { margin-bottom: 0; }
    .content p:empty, .content p:has(> br:only-child) { display: none; }
    .content.indent p { text-indent: 2em; }
    .content.justify p { text-align: justify; }
    .content strong, .content b { font-weight: 680; }
    .content a {
      color: var(--ar-accent); text-decoration: none;
      border-bottom: 1px solid color-mix(in srgb, var(--ar-accent) 38%, transparent);
      transition: border-color .15s;
    }
    .content a:hover { border-color: var(--ar-accent); }
    .content h1, .content h2, .content h3, .content h4 {
      line-height: 1.45; font-weight: 700; letter-spacing: -.005em;
      margin: 1.9em 0 .7em; scroll-margin-top: 84px;
    }
    .content h1 { font-size: 1.55em; }
    .content h2 { font-size: 1.34em; }
    .content h3 { font-size: 1.16em; }
    .content h4 { font-size: 1.05em; }
    .content h1 + p, .content h2 + p, .content h3 + p { margin-top: 0; }
    .content img {
      display: block;
      width: auto;
      max-width: min(var(--ar-img-w), 100%);
      max-height: var(--ar-img-h);
      height: auto;
      object-fit: contain;
      margin: 1.6em auto;
      border-radius: var(--ar-radius);
      filter: var(--ar-filter);
      background: color-mix(in srgb, var(--ar-muted) 7%, transparent);
      transition: filter .2s, border-radius .2s, box-shadow .2s;
    }
    .content.no-shadow img { box-shadow: none; }
    .content.has-shadow img { box-shadow: 0 8px 30px color-mix(in srgb, #000 14%, transparent); }
    .content.click-zoom img { cursor: zoom-in; }
    .content img[src^="data:image/svg"] { background: transparent; }
    .content.hide-images img { display: none; }
    .ov.is-sliding .content img { transition: none !important; }
    .content > p, .content > blockquote, .content > pre, .content > .acay-figure, .content > .acay-table-wrap {
      content-visibility: auto;
      contain-intrinsic-size: auto 120px;
    }
    .content .acay-figure { margin: 1.7em 0; }
    .content .acay-figure img { margin: 0 auto; }
    .content figcaption, .content small {
      display: block; margin-top: .6em;
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      font-size: 12.5px; line-height: 1.7; color: var(--ar-muted); text-align: center;
    }
    .content blockquote {
      margin: 1.6em 0; padding: .9em 1.2em;
      border-left: 3px solid var(--ar-accent);
      background: color-mix(in srgb, var(--ar-accent) 6%, transparent);
      border-radius: 0 8px 8px 0;
      color: color-mix(in srgb, var(--ar-fg) 82%, var(--ar-muted));
      font-style: normal;
    }
    .content blockquote p:last-child { margin-bottom: 0; }
    .content ul, .content ol { margin: 1em 0; padding-left: 1.6em; }
    .content li { margin: .35em 0; }
    .content li::marker { color: var(--ar-accent); }
    .content hr {
      border: 0; height: 1px; margin: 2.4em auto; width: 42%;
      background: var(--ar-line);
    }
    .content pre {
      margin: 1.4em 0; padding: 16px 18px; overflow: auto;
      background: color-mix(in srgb, var(--ar-fg) 7%, transparent);
      border: 1px solid var(--ar-line); border-radius: 10px;
      font-family: "SFMono-Regular", Menlo, Consolas, monospace;
      font-size: 13px; line-height: 1.7; letter-spacing: 0;
    }
    .content code {
      font-family: "SFMono-Regular", Menlo, Consolas, monospace;
      font-size: .88em; padding: .12em .34em; border-radius: 4px;
      background: color-mix(in srgb, var(--ar-fg) 7%, transparent);
    }
    .content pre code { padding: 0; background: none; font-size: inherit; }
    .content .acay-table-wrap { overflow-x: auto; margin: 1.5em 0; }
    .content table { border-collapse: collapse; min-width: 100%; font-size: .92em; }
    .content th, .content td { border: 1px solid var(--ar-line); padding: 9px 12px; text-align: left; }
    .content th { background: var(--ar-card); font-weight: 650; }
    .content .video-link, .content .embed-link {
      display: flex; align-items: center; justify-content: center; gap: 8px;
      min-height: 96px; padding: 18px; border: 1px dashed var(--ar-line);
      border-radius: 10px; color: var(--ar-muted); text-decoration: none;
      font-family: "PingFang SC", system-ui, sans-serif; font-size: 13px;
    }

    .endmark {
      margin: 58px 0 0; text-align: center;
      font-family: "PingFang SC", "Hiragino Sans GB", system-ui, sans-serif;
      font-size: 12px; letter-spacing: .5em; color: var(--ar-muted); opacity: .6;
    }

    .appendix {
      margin-top: 34px; padding-top: 22px;
      border-top: 1px solid var(--ar-line);
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
    }
    .appendix[hidden] { display: none; }
    .appendixTitle {
      margin: 0 0 14px;
      font-size: 10px; font-weight: 650; letter-spacing: .2em;
      color: var(--ar-muted); text-transform: uppercase;
    }
    .appendixFacts {
      display: grid; grid-template-columns: 68px minmax(0, 1fr);
      gap: 8px 14px; margin: 0;
      font-size: 11.5px; line-height: 1.65;
    }
    .appendixFacts dt { color: var(--ar-muted); }
    .appendixFacts dd { margin: 0; color: var(--ar-fg); opacity: .82; overflow-wrap: anywhere; }
    .appendixFacts a { color: var(--ar-accent); text-decoration: none; }
    .appendixLinks { margin: 15px 0 0; padding: 0; list-style: none; }
    .appendixLinks li {
      margin: 5px 0; padding-left: 18px; position: relative;
      font-size: 11.5px; line-height: 1.6; color: var(--ar-muted);
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .appendixLinks li::before {
      content: attr(data-index); position: absolute; left: 0;
      color: var(--ar-accent); font-variant-numeric: tabular-nums;
    }
    .appendixLinks a { color: var(--ar-muted); text-decoration: none; border-bottom: 1px dotted var(--ar-line); }
    .appendixLinks a:hover { color: var(--ar-accent); }

    .rail {
      position: sticky; top: 0;
      max-height: calc(100vh - 58px);
      padding: 58px 0 34px;
      display: flex; flex-direction: column;
      contain: layout style;
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
    }
    .railInner { min-height: 0; overflow-y: auto; padding-right: 6px; scrollbar-width: thin; scrollbar-color: var(--ar-line) transparent; }
    .railInner::-webkit-scrollbar { width: 6px; }
    .railInner::-webkit-scrollbar-thumb { background: var(--ar-line); border-radius: 6px; }
    .railLabel {
      display: flex; align-items: center; gap: 8px;
      font-size: 10px; font-weight: 650; letter-spacing: .22em;
      color: var(--ar-accent); text-transform: uppercase;
      margin-bottom: 14px;
    }
    .railLabel::after { content: ""; flex: 1; height: 1px; background: var(--ar-line); }
    .railAiBadge {
      padding: 1px 5px; border-radius: 99px; background: var(--ar-accent);
      color: var(--ar-bg); font-size: 8px; font-weight: 700; letter-spacing: .08em;
    }
    .railTitle {
      margin: 0 0 9px; padding: 0;
      border: 0; background: none; text-align: left;
      font-family: var(--ar-title-font, var(--ar-font)); font-size: 17px; font-weight: 700;
      line-height: 1.5; letter-spacing: -.005em; color: var(--ar-fg);
      display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .railTitle:hover { color: var(--ar-accent); }
    .railMeta { font-size: 10.5px; line-height: 1.7; color: var(--ar-muted); margin-bottom: 22px; }
    .railNav { display: flex; flex-direction: column; gap: 1px; border-left: 1px solid var(--ar-line); }
    .railNav a {
      position: relative; display: block;
      padding: 6px 4px 6px 14px;
      color: var(--ar-muted); text-decoration: none;
      font-size: 12px; line-height: 1.55;
      border-radius: 0 6px 6px 0;
      transition: color .14s, background .14s;
    }
    .railNav a::before {
      content: ""; position: absolute; left: -1px; top: 9px; bottom: 9px;
      width: 2px; border-radius: 2px; background: transparent;
      transition: background .14s;
    }
    .railNav a:hover { color: var(--ar-fg); background: color-mix(in srgb, var(--ar-fg) 4%, transparent); }
    .railNav a.lvl3 { padding-left: 24px; font-size: 11.5px; }
    .railNav a.lvl4 { padding-left: 34px; font-size: 11px; opacity: .8; }
    .railNav a.active { color: var(--ar-fg); font-weight: 600; }
    .railNav a.active::before { background: var(--ar-accent); }
    .railEmpty {
      padding: 2px 0 0 14px;
      font-size: 11.5px; line-height: 1.7; color: var(--ar-muted);
    }
    .railMeter { margin-top: 22px; padding-top: 14px; border-top: 1px solid var(--ar-line); }
    .railMeterTop { display: flex; justify-content: space-between; font-size: 10px; color: var(--ar-muted); letter-spacing: .06em; margin-bottom: 7px; }
    .railBar { height: 2px; background: var(--ar-line); border-radius: 2px; overflow: hidden; }
    .railBar i { display: block; height: 100%; width: 0; background: var(--ar-accent); }
    .ov.hide-rail .rail { display: none; }
    .ov.hide-rail .stage { display: block; max-width: calc(var(--ar-width) + 68px); padding: 0 34px; }
    .ov.hide-rail .article { margin: 0 auto; }
    .ov.pinned-settings .scroll { margin-right: 360px; }
    .ov.pinned-settings .bar { padding-right: 378px; }
    .ov.pinned-settings .rail { display: none; }
    .ov.pinned-settings .stage {
      display: block;
      max-width: calc(var(--ar-width) + 68px);
      padding: 0 28px;
    }
    .ov.pinned-settings .article { margin: 0 auto; }
    .ov.pinned-settings .settings {
      box-shadow: none;
      border-left: 1px solid var(--ar-line);
    }
    .pinPanel.active {
      color: var(--ar-accent);
      background: var(--ar-card);
    }
    .foot {
      margin-top: 26px; padding-top: 18px; border-top: 1px solid var(--ar-line);
      display: flex; flex-wrap: wrap; gap: 6px 14px; justify-content: space-between;
      font-family: "PingFang SC", "Hiragino Sans GB", system-ui, sans-serif;
      font-size: 11.5px; color: var(--ar-muted);
    }
    .foot a { color: var(--ar-muted); text-decoration: none; border-bottom: 1px dotted var(--ar-line); }
    .foot a:hover { color: var(--ar-accent); }

    .scrim {
      position: absolute; inset: 0; z-index: 35;
      background: rgba(12, 14, 18, .32);
      opacity: 0; pointer-events: none; transition: opacity .2s;
    }
    .scrim.show { opacity: 1; pointer-events: auto; }

    .drawer {
      position: absolute; top: 0; bottom: 0; right: 0; z-index: 40;
      width: min(360px, 92vw);
      display: flex; flex-direction: column;
      background: var(--ar-bg);
      border-left: 1px solid var(--ar-line);
      box-shadow: -24px 0 60px rgba(0,0,0,.12);
      contain: layout style;
      transform: translate3d(103%, 0, 0);
      transition: transform .22s cubic-bezier(.32,.72,0,1);
    }
    .drawer.open { transform: translate3d(0, 0, 0); }
    .drawer.left { left: 0; right: auto; border-left: 0; border-right: 1px solid var(--ar-line); transform: translate3d(-103%, 0, 0); box-shadow: 24px 0 60px rgba(0,0,0,.12); }
    .drawer.left.open { transform: translate3d(0, 0, 0); }
    .drawerHead {
      display: flex; align-items: center; justify-content: space-between;
      padding: 16px 20px 12px; border-bottom: 1px solid var(--ar-line);
    }
    .settingsSummary {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 8px 20px; border-bottom: 1px solid var(--ar-line);
      background: color-mix(in srgb, var(--ar-card) 55%, transparent);
      font-family: "PingFang SC", system-ui, sans-serif;
      font-size: 11px; color: var(--ar-muted); font-variant-numeric: tabular-nums;
    }
    .settingsSummary b { color: var(--ar-fg); font-weight: 600; }
    .drawerHead b {
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      font-size: 14px; font-weight: 650; letter-spacing: .03em;
    }
    .drawerHeadActions { display: flex; align-items: center; gap: 6px; }
    .aiTocBtn { height: 28px; padding: 0 9px; font-size: 11px; }
    .aiTocStatus {
      margin: 0 0 12px; padding: 8px 10px; border-radius: 8px;
      background: var(--ar-card); color: var(--ar-muted);
      font-family: "PingFang SC", system-ui, sans-serif;
      font-size: 11px; line-height: 1.6;
    }
    .drawerBody { overflow-y: auto; padding: 6px 20px 40px; scrollbar-width: thin; scrollbar-color: var(--ar-line) transparent; }
    .drawerBody::-webkit-scrollbar { width: 8px; }
    .drawerBody::-webkit-scrollbar-thumb { background: var(--ar-line); border-radius: 8px; }
    .group { padding: 18px 0; border-bottom: 1px solid var(--ar-line); }
    .group[hidden] { display: none; }
    .group:last-child { border-bottom: 0; }
    .group h4 {
      margin: 0 0 14px;
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      font-size: 11px; font-weight: 650; letter-spacing: .16em;
      color: var(--ar-muted); text-transform: uppercase;
    }
    .row { display: flex; align-items: center; gap: 12px; min-height: 36px; margin: 7px 0; }
    .row > span:first-child, .row > label:first-child {
      flex: 0 0 74px;
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      font-size: 13px; color: var(--ar-fg); opacity: .82;
    }
    .row.siteRowLine > span:first-child { flex: 1 1 auto; white-space: nowrap; }
    .row output {
      flex: 0 0 46px; text-align: right;
      font-family: "PingFang SC", system-ui, sans-serif;
      font-size: 11.5px; color: var(--ar-muted); font-variant-numeric: tabular-nums;
    }
    .themeName {
      flex: 1; text-align: right; font-size: 12px; font-weight: 600;
      color: var(--ar-fg); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .aiTocState {
      flex: 1; text-align: right; font-size: 11.5px; font-weight: 600;
      color: var(--ar-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .row input[type="range"] { flex: 1; min-width: 0; accent-color: var(--ar-accent); height: 22px; }
    .row select {
      flex: 1; min-width: 0; height: 34px; padding: 0 30px 0 10px;
      border: 1px solid var(--ar-line); border-radius: 8px;
      background: var(--ar-card); color: var(--ar-fg); font-size: 13px;
      font-family: "PingFang SC", system-ui, sans-serif;
    }
    .row .stepper {
      flex: 1; display: flex; align-items: center; gap: 8px;
      border: 1px solid var(--ar-line); border-radius: 8px; padding: 3px;
      background: var(--ar-card);
    }
    .stepper button {
      width: 30px; height: 26px; border: 0; border-radius: 6px;
      background: transparent; color: var(--ar-fg);
    }
    .stepper button:hover { background: color-mix(in srgb, var(--ar-fg) 8%, transparent); }
    .stepper b { flex: 1; text-align: center; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }
    .segmented {
      flex: 1; display: flex; gap: 3px; padding: 3px;
      border: 1px solid var(--ar-line); border-radius: 8px; background: var(--ar-card);
    }
    .segmented button {
      flex: 1; height: 26px; border: 0; border-radius: 6px;
      background: transparent; color: var(--ar-muted);
      font-family: "PingFang SC", system-ui, sans-serif; font-size: 11.5px;
    }
    .segmented button:hover { color: var(--ar-fg); }
    .segmented button.active {
      background: var(--ar-bg); color: var(--ar-fg);
      font-weight: 600; box-shadow: 0 1px 3px rgba(0,0,0,.1);
    }

    .switch { flex: 1; display: flex; justify-content: flex-end; }
    .switch input { appearance: none; width: 40px; height: 23px; border-radius: 99px; background: var(--ar-line); position: relative; cursor: pointer; transition: background .16s; margin: 0; }
    .switch input::after {
      content: ""; position: absolute; top: 3px; left: 3px; width: 17px; height: 17px;
      border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.25);
      transition: transform .16s;
    }
    .switch input:checked { background: var(--ar-accent); }
    .switch input:checked::after { transform: translateX(17px); }

    .themes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
    .themeBtn {
      border: 1px solid var(--ar-line); background: transparent; border-radius: 8px;
      padding: 7px 6px; display: flex; flex-direction: row; align-items: center; justify-content: center; gap: 6px;
      font-family: "PingFang SC", system-ui, sans-serif; font-size: 11.5px; color: var(--ar-muted);
      transition: border-color .14s, color .14s, background .14s;
    }
    .themeBtn:hover { color: var(--ar-fg); border-color: color-mix(in srgb, var(--ar-accent) 45%, var(--ar-line)); }
    .themeBtn i {
      width: 14px; height: 14px; border-radius: 50%; border: 1px solid rgba(0,0,0,.14);
      background: var(--swatch, #fff); display: block; flex: 0 0 auto;
    }
    .themeBtn.active { border-color: var(--ar-accent); background: var(--ar-card); color: var(--ar-fg); font-weight: 600; box-shadow: 0 0 0 1px var(--ar-accent) inset; }

    .btnRow { display: flex; flex-wrap: wrap; gap: 8px; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 7px;
      height: 36px; padding: 0 13px; border: 1px solid var(--ar-line);
      border-radius: 9px; background: var(--ar-card); color: var(--ar-fg);
      font-family: "PingFang SC", "Hiragino Sans GB", system-ui, sans-serif; font-size: 12.5px;
      transition: border-color .14s, transform .14s;
    }
    .btn:hover { border-color: color-mix(in srgb, var(--ar-accent) 55%, var(--ar-line)); }
    .btn:active { transform: translateY(.5px); }
    .btn.primary { background: var(--ar-accent); border-color: var(--ar-accent); color: #fff; }
    .btn.danger { color: #c0453f; }
    .btn svg { opacity: .8; }
    .hint {
      margin-top: 10px; font-family: "PingFang SC", system-ui, sans-serif;
      font-size: 11.5px; line-height: 1.65; color: var(--ar-muted);
    }

    .tocList { list-style: none; margin: 0; padding: 0; }
    .tocList a {
      display: block; padding: 9px 10px; border-radius: 8px;
      color: var(--ar-fg); text-decoration: none; font-size: 13.5px; line-height: 1.55;
      font-family: "PingFang SC", "Hiragino Sans GB", system-ui, sans-serif;
      opacity: .82;
    }
    .tocList a:hover { background: var(--ar-card); opacity: 1; }
    .tocList .lvl3 a { padding-left: 24px; font-size: 12.5px; }
    .tocList .lvl4 a { padding-left: 38px; font-size: 12px; opacity: .65; }
    .tocList .tocEmpty {
      padding: 10px; font-size: 12px; line-height: 1.7; color: var(--ar-muted);
      font-family: "PingFang SC", system-ui, sans-serif;
    }

    .exportMenu {
      position: absolute; top: 52px; right: 16px; z-index: 50;
      width: 218px; padding: 7px;
      background: var(--ar-bg); border: 1px solid var(--ar-line); border-radius: 10px;
      box-shadow: 0 16px 46px rgba(0,0,0,.18);
      opacity: 0; transform: translateY(-6px) scale(.98); pointer-events: none;
      transition: opacity .15s, transform .15s;
    }
    .exportMenu.open { opacity: 1; transform: none; pointer-events: auto; }
    .exportMenu button {
      width: 100%; display: flex; align-items: center; gap: 10px;
      padding: 9px 10px; border: 0; border-radius: 8px; background: transparent;
      color: var(--ar-fg); text-align: left;
      font-family: "PingFang SC", "Hiragino Sans GB", system-ui, sans-serif; font-size: 13px;
    }
    .exportMenu button:hover { background: var(--ar-card); }
    .exportMenu .kbd { margin-left: auto; font-size: 10.5px; color: var(--ar-muted); }
    .exportMenu hr { border: 0; border-top: 1px solid var(--ar-line); margin: 5px 4px; }

    .lightbox {
      position: absolute; inset: 0; z-index: 80;
      background: rgba(9, 11, 15, .95);
      display: none; flex-direction: column;
      color: #e8eaef;
      font-family: "PingFang SC", system-ui, sans-serif;
    }
    .lightbox.open { display: flex; }
    .lbBar { display: flex; align-items: center; justify-content: space-between; padding: 14px 18px; gap: 12px; }
    .lbCount { font-size: 12px; opacity: .7; letter-spacing: .08em; }
    .lbTools { display: flex; gap: 6px; }
    .lbTools button {
      width: 36px; height: 36px; display: grid; place-items: center;
      border: 1px solid rgba(255,255,255,.16); border-radius: 9px;
      background: rgba(255,255,255,.06); color: #fff;
    }
    .lbTools button:hover { background: rgba(255,255,255,.13); }
    .lbStage {
      flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center;
      position: relative; padding: 0 60px; overflow: hidden;
    }
    .lbStage img {
      max-width: 92%; max-height: 100%; object-fit: contain;
      border-radius: 6px; box-shadow: 0 20px 80px rgba(0,0,0,.5);
      transition: transform .16s ease-out; transform-origin: center;
      cursor: zoom-out;
    }
    .lbNav {
      position: absolute; top: 50%; transform: translateY(-50%);
      width: 42px; height: 68px; display: grid; place-items: center;
      border: 0; border-radius: 10px; background: rgba(255,255,255,.06); color: #fff;
      font-size: 26px; font-weight: 200;
    }
    .lbNav:hover { background: rgba(255,255,255,.14); }
    .lbNav.prev { left: 10px; }
    .lbNav.next { right: 10px; }
    .lbFoot {
      display: flex; align-items: center; gap: 14px;
      padding: 12px 20px 18px; font-size: 12px; color: rgba(255,255,255,.6);
      min-height: 48px;
    }
    .lbCaption { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .lbFoot a, .lbFoot button {
      border: 0; background: transparent; color: rgba(255,255,255,.8);
      font-size: 12px; display: inline-flex; align-items: center; gap: 6px; text-decoration: none;
    }
    .lbFoot a:hover, .lbFoot button:hover { color: #fff; }

    .toast {
      position: absolute; left: 50%; bottom: 34px; z-index: 90;
      transform: translate(-50%, 14px);
      padding: 10px 16px; border-radius: 99px;
      background: color-mix(in srgb, var(--ar-fg) 92%, transparent);
      color: var(--ar-bg);
      font-family: "PingFang SC", "Hiragino Sans GB", system-ui, sans-serif;
      font-size: 12.5px; line-height: 1;
      opacity: 0; pointer-events: none; transition: opacity .18s, transform .18s;
      box-shadow: 0 10px 30px rgba(0,0,0,.18);
      max-width: 80vw; text-align: center;
    }
    .toast.show { opacity: 1; transform: translate(-50%, 0); }
    .toast svg { vertical-align: -3px; margin-right: 4px; }

    /* 论文版式：参考《中国高等学校自然科学学报编排规范》的常见做法 */
    .ov.layout-paper {
      --ar-bg: #f7f6f2;
      --ar-fg: #111;
      --ar-muted: #555;
      --ar-line: #d8d4cb;
      --ar-card: #f1efe9;
      --ar-accent: #111;
      --ar-font: "Times New Roman", "Songti SC", "SimSun", serif;
    }
    .ov.layout-paper .scroll { background: #e8e5de; }
    .ov.layout-paper .stage {
      display: block;
      max-width: calc(var(--ar-width) + 154px);
      padding: 28px 28px 64px;
    }
    .ov.layout-paper .article {
      max-width: calc(var(--ar-width) + 74px);
      margin: 0 auto;
      padding: 62px 76px 84px;
      background: #fff;
      border: 1px solid #d9d5cc;
      box-shadow: 0 2px 8px rgba(0, 0, 0, .05);
      font-family: "Times New Roman", "Songti SC", "SimSun", serif;
    }
    .ov.layout-paper .rail { display: none; }
    .ov.layout-paper .kicker { display: none; }
    .ov.layout-paper .title {
      font-family: "Heiti SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
      font-size: 28px;
      font-weight: 700;
      line-height: 1.45;
      letter-spacing: 0;
      text-align: center;
      margin: 0 0 10px;
    }
    .ov.layout-paper .meta {
      justify-content: center;
      gap: 4px 12px;
      font-size: 12px;
      line-height: 1.7;
      color: #333;
    }
    .ov.layout-paper .meta .author { color: #111; font-weight: 400; }
    .paperMeta { display: none; }
    .ov.layout-paper .meta { display: none; }
    .ov.layout-paper .paperMeta {
      display: block;
      margin: 0 0 12px;
      text-align: center;
    }
    .paperAuthors {
      color: #111;
      font-size: 14px;
      line-height: 1.7;
    }
    .paperAffiliation,
    .paperDate {
      margin-top: 2px;
      color: #333;
      font-size: 12px;
      line-height: 1.7;
    }
    .ov.layout-paper .rule {
      height: 1px;
      margin: 16px 0 20px;
      background: #222;
    }
    .ov.layout-paper .rule::before { display: none; }
    .ov.layout-paper .summary {
      margin: 0 0 10px;
      padding: 12px 16px;
      border: 0;
      border-left: 0;
      border-radius: 0;
      background: #f7f6f2;
      font-size: 12px;
      line-height: 1.8;
    }
    .ov.layout-paper .summaryLabel {
      display: inline;
      margin: 0;
      color: #111;
      font-family: "Heiti SC", "Microsoft YaHei", sans-serif;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0;
      text-transform: none;
    }
    .ov.layout-paper .summaryLabel::after { content: "："; }
    .ov.layout-paper .summaryText {
      display: inline;
      margin: 0;
      color: #222;
      font-size: 12px;
      line-height: 1.8;
    }
    .ov.layout-paper .paperKeywords {
      display: block;
      margin: 0 0 18px;
      color: #222;
      font-size: 12px;
      line-height: 1.8;
    }
    .ov.layout-paper .paperKeywords[hidden] { display: none; }
    .ov.layout-paper .paperKeywords b {
      font-family: "Heiti SC", "Microsoft YaHei", sans-serif;
      font-weight: 700;
    }
    .ov.layout-paper .content {
      font-family: "Times New Roman", "Songti SC", "SimSun", serif;
      font-size: 14px;
      line-height: 1.8;
      letter-spacing: 0;
      text-align: justify;
      color: #111;
    }
    .ov.layout-paper .content p {
      margin: 0 0 .28em;
      text-indent: 2em;
    }
    .ov.layout-paper .content h2 {
      margin: 1.5em 0 .55em;
      font-family: "Heiti SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
      font-size: 16px;
      line-height: 1.5;
      text-indent: 0;
    }
    .ov.layout-paper .content h3 {
      margin: 1.25em 0 .45em;
      font-family: "Heiti SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
      font-size: 14px;
      line-height: 1.5;
      text-indent: 0;
    }
    .ov.layout-paper .content h4 {
      margin: 1.1em 0 .4em;
      font-size: 14px;
      font-weight: 700;
      text-indent: 0;
    }
    .ov.layout-paper .content blockquote {
      margin: 10px 0;
      padding: 8px 12px;
      border-left: 0;
      border-radius: 0;
      background: #f7f6f2;
      font-size: 13px;
    }
    .ov.layout-paper .content ul,
    .ov.layout-paper .content ol { margin: .7em 0 .9em; }
    .ov.layout-paper .content li { margin: .15em 0; }
    .ov.layout-paper .content img {
      max-width: 100%;
      max-height: 520px;
      border-radius: 0;
      box-shadow: none;
      filter: none;
    }
    .ov.layout-paper .content p > img { margin: 12px auto; }
    .ov.layout-paper .paper-figure {
      margin: 16px 0 18px;
      text-align: center;
      break-inside: avoid;
    }
    .ov.layout-paper .paper-figure img {
      margin: 0 auto;
      max-width: 100%;
      max-height: 500px;
    }
    .ov.layout-paper .paper-caption {
      display: block;
      margin-top: 5px;
      color: #222;
      font-family: "Times New Roman", "Songti SC", "SimSun", serif;
      font-size: 12px;
      line-height: 1.6;
      text-align: center;
    }
    .ov.layout-paper .paper-table-wrap {
      margin: 14px 0 18px;
      overflow-x: auto;
      break-inside: avoid;
    }
    .ov.layout-paper .paper-table-caption {
      margin-bottom: 4px;
      color: #111;
      font-family: "Heiti SC", "Microsoft YaHei", sans-serif;
      font-size: 12px;
      font-weight: 600;
      text-align: center;
    }
    .ov.layout-paper table {
      width: 100%;
      border-collapse: collapse;
      border-top: 1.5px solid #111;
      border-bottom: 1.5px solid #111;
      font-size: 12px;
      line-height: 1.55;
    }
    .ov.layout-paper thead th {
      border-top: 0;
      border-bottom: 1px solid #111;
      background: transparent;
      font-weight: 600;
    }
    .ov.layout-paper th,
    .ov.layout-paper td {
      padding: 5px 8px;
      border-left: 0;
      border-right: 0;
    }
    .ov.layout-paper .paper-references {
      margin-top: 8px;
      font-size: 12px;
      line-height: 1.6;
    }
    .ov.layout-paper .paper-references p {
      margin: 0 0 .25em;
      padding-left: 2em;
      text-indent: -2em;
    }
    .ov.layout-paper .paper-references-title { margin-top: 1.6em; }
    .ov.layout-paper .paper-inline-meta { display: none; }
    .ov.layout-paper .endmark,
    .ov.layout-paper .appendix,
    .ov.layout-paper .foot { display: none; }

    @media (max-width: 1100px) {
      .stage { display: block; max-width: calc(var(--ar-width) + 68px); padding: 0 28px; }
      .article { max-width: var(--ar-width); margin: 0 auto; padding: 48px 0 100px; }
      .rail { display: none; }
      .ov.pinned-settings .scroll { margin-right: 0; }
      .ov.pinned-settings .bar { padding-right: 8px; }
    }

    @media (max-width: 760px) {
      .ov { grid-template-rows: 52px minmax(0, 1fr); }
      .bar { padding: 0 8px; gap: 6px; }
      .brand span.name, .brand .site, .barTitle { display: none; }
      .stage { padding: 0 18px; }
      .article { padding: 30px 0 80px; }
      .title { font-size: 26px; }
      .content { font-size: calc(var(--ar-size) * .95); }
      .lbStage { padding: 0 8px; }
      .lbNav { display: none; }
      .drawer { width: 100%; border: 0; }
      .tool { min-width: 30px; padding: 0 6px; }
      .ov.layout-paper .stage { padding: 10px 8px 40px; }
      .ov.layout-paper .article {
        padding: 34px 22px 56px;
        border: 0;
        box-shadow: none;
      }
      .ov.layout-paper .title { font-size: 23px; }
    }

    @media print {
      .ov { position: static; display: block; height: auto; background: #fff; color: #000; }
      .bar, .progress, .drawer, .scrim, .exportMenu, .lightbox, .toast, .rail { display: none !important; }
      .scroll { overflow: visible; }
      .stage { display: block; max-width: none; padding: 0; }
      .article { max-width: none; padding: 0; margin: 0; }
      .content a { color: #000; border: 0; }
      .content img { box-shadow: none !important; filter: none !important; max-width: 100% !important; page-break-inside: avoid; }
      .content > p, .content > blockquote, .content > pre, .content > .acay-figure, .content > .acay-table-wrap { content-visibility: visible !important; }
      .content h1, .content h2, .content h3 { page-break-after: avoid; }
      .ov.layout-paper .scroll { background: #fff; }
      .ov.layout-paper .article {
        max-width: none;
        padding: 0;
        border: 0;
        box-shadow: none;
      }
    }
  `;

  function uiTemplate() {
    return `
      <div class="ov is-hidden" data-theme="paper">
        <div class="progress"><i></i></div>
        <header class="bar">
          <div class="brand">${icon("moon", 20)}<span class="name">镜月阅读</span><span class="site"></span></div>
          <div class="barTitle"></div>
          <div class="tools">
            <button class="tool" data-act="toc" title="目录">${icon("toc")}<span class="label">目录</span></button>
            <button class="tool" data-act="layout" title="点击切换版式">${icon("layout")}<span class="label layoutName">双栏</span></button>
            <button class="tool settingsToggle" data-act="settings" title="阅读设置">Aa</button>
            <button class="tool" data-act="export" title="导出">${icon("export")}</button>
            <button class="tool close" data-act="close" title="退出阅读模式（Esc）">${icon("close")}</button>
          </div>
        </header>
        <main class="scroll">
          <div class="stage">
            <article class="article">
              <div class="kicker"><span class="dot"></span><span class="kickerText"></span></div>
              <h1 class="title"></h1>
              <div class="meta"></div>
            <div class="paperMeta">
              <div class="paperAuthors"></div>
              <div class="paperAffiliation"></div>
              <div class="paperDate"></div>
            </div>
              <div class="rule"></div>
              <section class="summary" hidden>
                <div class="summaryLabel">摘要</div>
                <p class="summaryText"></p>
              </section>
              <div class="paperKeywords" hidden><b>关键词：</b><span></span></div>
              <div class="content"></div>
              <div class="endmark">· 完 ·</div>
              <section class="appendix">
                <h3 class="appendixTitle">附录 · 文章信息</h3>
                <dl class="appendixFacts"></dl>
                <ol class="appendixLinks"></ol>
              </section>
              <footer class="foot">
                <span>由镜月阅读净化排版</span>
                <a class="origin" href="#" target="_blank" rel="noopener noreferrer">查看原文 ↗</a>
              </footer>
            </article>
            <aside class="rail" aria-label="文章导航">
              <div class="railInner">
                <div class="railLabel">目录 <span class="railAiBadge" hidden>AI</span></div>
                <button class="railTitle" data-act="scroll-top"></button>
                <div class="railMeta"></div>
                <nav class="railNav"></nav>
                <div class="railMeter">
                  <div class="railMeterTop"><span>阅读进度</span><span class="railPct">0%</span></div>
                  <div class="railBar"><i></i></div>
                </div>
              </div>
            </aside>
          </div>
        </main>

        <div class="scrim"></div>

        <aside class="drawer right settings" aria-label="阅读设置">
          <div class="drawerHead"><b>阅读设置</b><span class="drawerHeadActions"><button class="tool pinPanel" data-act="pin-panel" title="固定面板">${icon("pin", 17)}</button><button class="tool" data-act="close-panel" title="关闭">${icon("close", 17)}</button></span></div>
          <div class="settingsSummary"><span class="summaryLeft">纸白 · 双栏</span><b class="summaryRight">19px / 1.90</b></div>
          <div class="drawerBody">
            <section class="group">
              <h4>背景与主题</h4>
              <div class="themes"></div>
            </section>
            <section class="group">
              <h4>排版</h4>
              <div class="row"><span>版式</span><div class="segmented"><button data-layout="single">单栏</button><button data-layout="book">双栏</button><button data-layout="paper">论文</button></div></div>
              <div class="row"><span>字号</span><div class="stepper"><button data-act="font-down">−</button><b data-value="fontSize"></b><button data-act="font-up">+</button></div></div>
              <div class="row"><span>行高</span><input type="range" data-pref="lineHeight" min="1.4" max="2.4" step="0.05"><output></output></div>
              <div class="row"><span>页宽</span><input type="range" data-pref="pageWidth" min="520" max="980" step="10"><output></output></div>
              <div class="row"><span>段间距</span><input type="range" data-pref="paragraphSpacing" min="0" max="2" step="0.1"><output></output></div>
              <div class="row"><span>字间距</span><input type="range" data-pref="letterSpacing" min="0" max="0.14" step="0.01"><output></output></div>
              <div class="row"><span>字体</span><select data-pref="fontFamily"><option value="serif">宋体 / 衬线</option><option value="sans">黑体 / 无衬线</option><option value="kai">楷体</option></select></div>
              <div class="row"><span>首行缩进</span><span class="switch"><input type="checkbox" data-pref="indent"></span></div>
              <div class="row"><span>两端对齐</span><span class="switch"><input type="checkbox" data-pref="justify"></span></div>
              <div class="row"><span>显示附录</span><span class="switch"><input type="checkbox" data-pref="showAppendix"></span></div>
              <div class="row"><span>右侧目录</span><span class="switch"><input type="checkbox" data-pref="showToc"></span></div>
            </section>
            <section class="group">
              <h4>图片</h4>
              <div class="row"><span>显示图片</span><span class="switch"><input type="checkbox" data-pref="showImages"></span></div>
              <div class="row"><span>图片宽度</span><input type="range" data-pref="imageScale" min="40" max="100" step="5"><output></output></div>
              <div class="row"><span>最大高度</span><input type="range" data-pref="imageMaxHeight" min="0" max="1600" step="50"><output></output></div>
              <div class="row"><span>圆角</span><input type="range" data-pref="imageRadius" min="0" max="28" step="1"><output></output></div>
              <div class="row"><span>图片阴影</span><span class="switch"><input type="checkbox" data-pref="imageShadow"></span></div>
              <div class="row"><span>增强</span><select data-pref="imageEnhance"><option value="none">原图</option><option value="crisp">清晰</option><option value="soft">柔和</option><option value="warm">暖调</option><option value="mono">黑白</option></select></div>
              <div class="row"><span>亮度</span><input type="range" data-pref="imageBrightness" min="70" max="130" step="1"><output></output></div>
              <div class="row"><span>对比度</span><input type="range" data-pref="imageContrast" min="70" max="140" step="1"><output></output></div>
              <div class="row"><span>点击放大</span><span class="switch"><input type="checkbox" data-pref="clickZoom"></span></div>
              <div class="btnRow">
                <button class="btn" data-act="download-images">${icon("download", 15)}下载全部图片</button>
                <button class="btn" data-act="reset-images">重置图片</button>
              </div>
              <p class="hint">图片宽度与增强会一次性应用到全文所有图片，原文不会被修改。</p>
            </section>
            <section class="group">
              <h4>导出与分享</h4>
              <div class="btnRow">
                <button class="btn" data-act="copy-md">复制 Markdown</button>
                <button class="btn" data-act="download-md">${icon("download", 15)}Markdown</button>
                <button class="btn" data-act="download-html">${icon("download", 15)}HTML</button>
                <button class="btn" data-act="print">打印 / PDF</button>
              </div>
              <p class="hint">导出内容只在本机生成，不上传任何数据。</p>
            </section>
            <section class="group">
              <h4>界面定制</h4>
              <div class="row"><span>当前主题</span><b class="themeName">内置主题</b></div>
              <button class="btn" data-act="studio">打开 Theme Studio</button>
              <p class="hint">导入 AI 生成的主题 JSON / CSS，或复制提示词让 AI 为你设计界面。</p>
            </section>
            <section class="group">
              <h4>AI 目录</h4>
              <div class="row"><span>目录状态</span><b class="aiTocState">本地目录</b></div>
              <div class="btnRow">
                <button class="btn" data-act="ai-toc">AI 生成目录</button>
                <button class="btn" data-act="ai-settings">AI 设置</button>
              </div>
              <p class="hint">需在设置页配置 OpenAI 兼容接口；失败时自动保留本地目录。</p>
            </section>
            <section class="group siteGroup">
              <h4>本站记忆</h4>
              <div class="row"><span>当前站点</span><b class="siteHost">—</b></div>
              <div class="row siteRowLine"><span>记住本站样式</span><span class="switch"><input type="checkbox" data-site="remember"></span></div>
              <div class="row siteRowLine"><span>自动进入阅读</span><span class="switch"><input type="checkbox" data-site="auto"></span></div>
              <button class="btn" data-act="clear-site">清除本站记忆</button>
              <p class="hint">开启自动进入时，Chrome 会询问一次本站访问权限；授权后文章加载完成会自动排版。</p>
            </section>
            <section class="group">
              <button class="btn danger" data-act="reset-all">恢复默认阅读设置</button>
              <p class="hint">快捷键：Esc 退出 · T 换主题 · +/− 调字号 · [ 目录</p>
            </section>
          </div>
        </aside>

        <aside class="drawer left toc" aria-label="目录">
          <div class="drawerHead"><b>文章目录</b><span class="drawerHeadActions"><button class="btn aiTocBtn" data-act="ai-toc">AI 生成</button><button class="tool" data-act="close-panel" title="关闭">${icon("close", 17)}</button></span></div>
          <div class="drawerBody"><p class="aiTocStatus" hidden></p><ul class="tocList"></ul></div>
        </aside>

        <div class="exportMenu">
          <button data-act="copy-md">复制 Markdown<span class="kbd">正文</span></button>
          <button data-act="download-md">下载 Markdown<span class="kbd">.md</span></button>
          <button data-act="download-html">下载 HTML<span class="kbd">.html</span></button>
          <button data-act="print">打印 / 存为 PDF<span class="kbd">⌘P</span></button>
          <hr>
          <button data-act="copy-link">复制原文链接<span class="kbd">URL</span></button>
        </div>

        <div class="lightbox">
          <div class="lbBar">
            <span class="lbCount"></span>
            <div class="lbTools">
              <button data-act="zoom-out" title="缩小">−</button>
              <button data-act="zoom-reset" title="原始大小">1:1</button>
              <button data-act="zoom-in" title="放大">+</button>
              <button data-act="close-lightbox" title="关闭">${icon("close", 17)}</button>
            </div>
          </div>
          <div class="lbStage">
            <button class="lbNav prev" data-act="prev-image" title="上一张">‹</button>
            <img alt="">
            <button class="lbNav next" data-act="next-image" title="下一张">›</button>
          </div>
          <div class="lbFoot">
            <span class="lbCaption"></span>
            <button data-act="download-image">${icon("download", 15)}下载</button>
          </div>
        </div>

        <div class="toast"></div>
      </div>
    `;
  }

  let sharedBaseSheet = null;
  let cachedUiHtml = "";

  const state = {
    open: false,
    prefs: null,
    theme: null,
    themeLoaded: false,
    aiConfig: null,
    aiCache: null,
    aiPending: false,
    aiBlocks: [],
    tocMode: "local",
    customSheet: null,
    customStyleEl: null,
    host: null,
    shadow: null,
    ov: null,
    ui: null,
    article: null,
    sanitized: null,
    content: null,
    images: [],
    imageIndex: 0,
    zoom: 1,
    savedOverflow: "",
    savedHtmlOverflow: "",
    printStyle: null,
    saveTimer: 0,
    siteRule: null,
    siteRemember: false,
    siteAuto: false,
    siteSaveTimer: 0,
    paperDecorated: false,
    scrollRaf: 0,
    prefRaf: 0,
    tocOffsets: [],
    tocOffsetsDirty: true,
    lastPct: -1,
    lastActiveToc: -1,
    resizeObserver: null,
    slideTimer: 0
  };

  function el(selector, scope) {
    return (scope || state.ov).querySelector(selector);
  }

  function setText(selector, text, scope) {
    const node = el(selector, scope);
    if (node) node.textContent = text;
  }

  function cacheUI() {
    const ov = state.ov;
    const prefInputs = new Map();
    const prefOutputs = new Map();
    ov.querySelectorAll("[data-pref]").forEach((input) => {
      prefInputs.set(input.dataset.pref, input);
      const out = input.parentElement && input.parentElement.querySelector("output");
      if (out) prefOutputs.set(input.dataset.pref, out);
    });
    state.ui = {
      scroll: ov.querySelector(".scroll"),
      article: ov.querySelector(".article"),
      content: ov.querySelector(".content"),
      appendix: ov.querySelector(".appendix"),
      progressBar: ov.querySelector(".progress i"),
      rail: ov.querySelector(".rail"),
      railNav: ov.querySelector(".railNav"),
      railPct: ov.querySelector(".railPct"),
      railBar: ov.querySelector(".railBar i"),
      railLinks: [],
      layoutButtons: Array.from(ov.querySelectorAll("[data-layout]")),
      themeButtons: Array.from(ov.querySelectorAll(".themeBtn")),
      prefInputs,
      prefOutputs,
      fontSizeVal: ov.querySelector('[data-value="fontSize"]'),
      layoutName: ov.querySelector(".layoutName"),
      summaryLeft: ov.querySelector(".summaryLeft"),
      summaryRight: ov.querySelector(".summaryRight"),
      scrim: ov.querySelector(".scrim"),
      pinBtn: ov.querySelector('[data-act="pin-panel"]'),
      settingsDrawer: ov.querySelector(".drawer.settings"),
      tocDrawer: ov.querySelector(".drawer.toc"),
      exportMenu: ov.querySelector(".exportMenu"),
      lightbox: ov.querySelector(".lightbox"),
      lbImg: ov.querySelector(".lbStage img")
    };
  }

  function parseUiDocument(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const frag = document.createDocumentFragment();
    while (doc.body.firstChild) {
      frag.appendChild(doc.body.firstChild);
    }
    return frag;
  }

  function renderThemeButtons(shadow) {
    const container = shadow.querySelector(".themes");
    if (!container) return;
    const frag = document.createDocumentFragment();
    ACAY.THEMES.forEach((theme) => {
      const btn = document.createElement("button");
      btn.className = "themeBtn";
      btn.dataset.themeId = theme.id;
      btn.style.setProperty("--swatch", theme.bg);
      const dot = document.createElement("i");
      btn.append(dot, document.createTextNode(theme.name));
      frag.appendChild(btn);
    });
    container.replaceChildren(frag);
  }

  function createUI() {
    const existing = document.getElementById(HOST_ID);
    if (existing) existing.remove();
    const host = document.createElement("div");
    host.id = HOST_ID;
    host.style.cssText = "all: initial; position: fixed; inset: 0; z-index: 2147483646;";
    const shadow = host.attachShadow({ mode: "open" });
    if (!cachedUiHtml) cachedUiHtml = uiTemplate();

    let usedAdopted = false;
    try {
      if ("adoptedStyleSheets" in shadow && typeof CSSStyleSheet === "function") {
        if (!sharedBaseSheet) {
          sharedBaseSheet = new CSSStyleSheet();
          sharedBaseSheet.replaceSync(CSS);
        }
        shadow.adoptedStyleSheets = [sharedBaseSheet];
        usedAdopted = true;
      }
    } catch (error) {
      usedAdopted = false;
    }

    const uiFrag = parseUiDocument(cachedUiHtml);
    if (usedAdopted) {
      shadow.replaceChildren(uiFrag);
    } else {
      const style = document.createElement("style");
      style.textContent = CSS;
      shadow.replaceChildren(style, uiFrag);
    }
    renderThemeButtons(shadow);

    document.documentElement.appendChild(host);
    state.host = host;
    state.shadow = shadow;
    state.customSheet = null;
    state.customStyleEl = null;
    state.ov = shadow.querySelector(".ov");
    cacheUI();
    bindUI();
  }

  function toggle() {
    if (state.open) {
      closeReader();
      return false;
    }
    return openReader();
  }

  function extractCurrent() {
    let article = null;
    try {
      article = ACAY.extract(document);
    } catch (error) {
      console.warn("[AcayRead] extract failed", error);
    }
    return article;
  }

  function openReader() {
    if (!state.prefs || !state.themeLoaded || !state.aiConfig) {
      Promise.all([
        ACAY.readPrefs().catch(() => ACAY.normalizePrefs(ACAY.DEFAULTS)),
        ACAY.readActiveTheme().catch(() => null),
        typeof ACAY.readAiConfig === "function"
          ? ACAY.readAiConfig().catch(() => ({ enabled: false, auto: false }))
          : Promise.resolve({ enabled: false, auto: false }),
        ACAY.readSiteRules().catch(() => ({}))
      ])
        .then(([prefs, theme, aiConfig, siteRules]) => {
          const host = ACAY.hostOf(location.href);
          state.siteRule = (host && siteRules[host]) || null;
          state.siteRemember = Boolean(state.siteRule && state.siteRule.remember);
          state.siteAuto = Boolean(state.siteRule && state.siteRule.autoOpen);
          const basePrefs = state.siteRule
            ? Object.assign({}, prefs, state.siteRule.prefs)
            : prefs;
          state.prefs = window.__ACAY_PREVIEW_PREFS__
            ? ACAY.normalizePrefs(
                Object.assign({}, basePrefs, window.__ACAY_PREVIEW_PREFS__)
              )
            : basePrefs;
          state.theme = theme;
          state.themeLoaded = true;
          state.aiConfig = aiConfig;
          openReader();
        })
        .catch(() => {
          state.prefs = state.prefs || ACAY.normalizePrefs(ACAY.DEFAULTS);
          state.theme = state.theme || null;
          state.aiConfig = state.aiConfig || { enabled: false, auto: false };
          state.themeLoaded = true;
          openReader();
        });
      return false;
    }
    const article = extractCurrent();
    if (!article) {
      toast("没有找到可阅读的正文");
      return false;
    }
    if (!state.ov) createUI();

    state.article = article;
    state.savedOverflow = document.body.style.overflow;
    state.savedHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    let sanitized;
    try {
      sanitized = ACAY.sanitize(article.source, {
        baseUrl: article.canonical || location.href,
        aggressive: article.site === "generic"
      });
    } catch (error) {
      console.warn("[AcayRead] sanitize failed", error);
      toast("正文解析失败，请反馈该页面");
      restoreScrollLock();
      return false;
    }
    state.sanitized = sanitized;
    state.paperDecorated = false;
    state.tocOffsetsDirty = true;
    state.lastPct = -1;
    state.lastActiveToc = -1;
    const content = state.ui.content;
    content.replaceChildren(...sanitized.childNodes);
    state.content = content;
    state.images = Array.from(content.querySelectorAll("img")).filter(
      (img) => img.getAttribute("src")
    );
    state.toc = [];

    const metaBits = [article.account, article.author, article.published, article.location]
      .map((item) => (item || "").trim())
      .filter(Boolean);
    const uniqueBits = metaBits.filter((item, index) => metaBits.indexOf(item) === index);
    const stats = ACAY.countText(content.textContent || "");
    state.stats = stats;

    setText(".title", article.title || "无标题文章");
    setText(".barTitle", article.title || "");
    setText(".site", article.siteLabel || "");
    setText(
      ".kickerText",
      `${article.siteLabel} · 已净化 · ${stats.chars.toLocaleString("zh-CN")} 字 · 约 ${stats.minutes} 分钟`
    );
    const meta = el(".meta");
    meta.innerHTML = "";
    uniqueBits.forEach((item, index) => {
      if (index === 0) {
        const author = document.createElement("span");
        author.className = "author";
        author.textContent = item;
        meta.appendChild(author);
      } else {
        const dot = document.createElement("span");
        dot.className = "dot";
        dot.textContent = "·";
        meta.appendChild(dot);
        const span = document.createElement("span");
        span.textContent = item;
        meta.appendChild(span);
      }
    });
    if (!uniqueBits.length) {
      const span = document.createElement("span");
      span.textContent = "网页正文";
      meta.appendChild(span);
    }
    renderPaperMeta();
    const origin = el("a.origin");
    origin.href = article.canonical || location.href;

    renderSummary();
    renderAppendix();
    buildNavigation();
    applyPrefs();
    applyCustomCss();
    updateThemeLabel();
    syncControls();
    el(".scroll").scrollTop = 0;
    state.ov.classList.remove("is-hidden");
    state.open = true;
    updateProgress();
    if (state.prefs.panelPinned) openPanel("settings");
    document.addEventListener("keydown", onKeyDown, true);
    setTimeout(() => el(".scroll").focus?.(), 0);
    setTimeout(() => maybeGenerateAiToc(), 250);
    return true;
  }

  function restoreScrollLock() {
    document.body.style.overflow = state.savedOverflow;
    document.documentElement.style.overflow = state.savedHtmlOverflow;
  }

  function closeReader() {
    if (!state.open) return;
    closeLightbox();
    closePanel();
    const menu = el(".exportMenu");
    if (menu) menu.classList.remove("open");
    state.ov.classList.add("is-hidden");
    state.open = false;
    restoreScrollLock();
    document.removeEventListener("keydown", onKeyDown, true);
    if (state.printStyle) {
      state.printStyle.remove();
      state.printStyle = null;
    }
    if (state.resizeObserver) {
      state.resizeObserver.disconnect();
      state.resizeObserver = null;
    }
    cancelAnimationFrame(state.scrollRaf);
    cancelAnimationFrame(state.prefRaf);
    state.host.remove();
    state.host = null;
    state.ov = null;
    state.ui = null;
    state.shadow = null;
    state.content = null;
    state.sanitized = null;
    state.images = [];
    state.toc = [];
    state.customSheet = null;
    state.customStyleEl = null;
  }

  function renderSummary() {
    const summary = el(".summary");
    const text = el(".summaryText");
    if (!summary || !text) return;
    const description = (state.article.description || "").trim();
    const firstBody = (state.content.textContent || "").replace(/\s+/g, "");
    const normalized = description.replace(/\s+/g, "");
    const duplicate =
      !description ||
      normalized.length < 24 ||
      firstBody.slice(0, 900).includes(normalized.slice(0, 80)) ||
      normalized === (state.article.title || "").replace(/\s+/g, "");
    summary.hidden = duplicate;
    text.textContent = description;
  }

  function renderPaperMeta() {
    if (!state.article || !state.ov) return;
    const authors = (state.article.author || "").trim();
    const affiliation = /大学|学院|研究院|研究所|实验室|中心|医院|公司|学校|系/.test(
      state.article.account || ""
    )
      ? state.article.account.trim()
      : "";
    const date = (state.article.published || "").trim();
    const authorsNode = el(".paperAuthors");
    const affiliationNode = el(".paperAffiliation");
    const dateNode = el(".paperDate");
    if (authorsNode) {
      authorsNode.textContent = authors;
      authorsNode.style.display = authors ? "" : "none";
    }
    if (affiliationNode) {
      affiliationNode.textContent = affiliation;
      affiliationNode.style.display = affiliation ? "" : "none";
    }
    if (dateNode) {
      dateNode.textContent = date;
      dateNode.style.display = date ? "" : "none";
    }
  }

  function paperInlineValue(pattern) {
    const paragraph = Array.from(state.content.querySelectorAll("p")).find(
      (node) => pattern.test(ACAY.utils.textOf(node))
    );
    if (!paragraph) return "";
    const text = ACAY.utils.textOf(paragraph);
    paragraph.classList.add("paper-inline-meta");
    return text.replace(pattern, "").trim();
  }

  function getPaperKeywords() {
    const inline = paperInlineValue(/^(关键词|关键字|keywords?)\s*[:：]\s*/i);
    const meta = (state.article.keywords || "")
      .split(/[;,；，、]/)
      .map((item) => item.trim())
      .filter(Boolean);
    if (meta.length) return meta.slice(0, 10);
    return inline
      ? inline
          .split(/[；;，,、]/)
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 10)
      : [];
  }

  function applyPaperMetadata(isPaper) {
    const keywordBox = el(".paperKeywords");
    if (!isPaper) {
      if (keywordBox) keywordBox.hidden = true;
      return;
    }
    const keywords = getPaperKeywords();
    if (keywordBox) {
      keywordBox.hidden = !keywords.length;
      if (keywords.length) {
        setText(".paperKeywords span", keywords.join("；"));
      }
    }
    const summary = el(".summary");
    const text = el(".summaryText");
    const inlineAbstract = paperInlineValue(/^(摘要|abstract)\s*[:：]\s*/i);
    if (summary && summary.hidden) {
      if (inlineAbstract.length >= 12) {
        summary.hidden = false;
        text.textContent = inlineAbstract;
      }
    }
  }

  function decoratePaperContent() {
    if (!state.content) return;
    let figureNumber = 0;
    Array.from(state.content.querySelectorAll("p.acay-figure, figure")).forEach(
      (node) => {
        const image = node.querySelector("img");
        if (!image) return;
        let figure = node.tagName === "FIGURE" ? node : null;
        if (!figure) {
          figure = document.createElement("figure");
          figure.className = "paper-figure";
          node.replaceWith(figure);
          figure.appendChild(image);
        }
        figure.classList.add("paper-figure");
        let caption = figure.querySelector("figcaption");
        if (!caption) {
          caption = document.createElement("figcaption");
          figure.appendChild(caption);
        }
        caption.classList.add("paper-caption");
        const existing = ACAY.utils.textOf(caption);
        const alt = (image.getAttribute("alt") || "").trim();
        figureNumber += 1;
        if (/^图\s*\d+/.test(existing)) return;
        const text = existing || (/^(图片|image|photo)$/i.test(alt) ? "" : alt);
        caption.textContent = `图 ${figureNumber}${text ? `  ${text}` : ""}`;
      }
    );

    let tableNumber = 0;
    Array.from(state.content.querySelectorAll(".acay-table-wrap")).forEach(
      (wrapper) => {
        if (wrapper.classList.contains("paper-table-wrap")) return;
        wrapper.classList.add("paper-table-wrap");
        const table = wrapper.querySelector("table");
        if (!table) return;
        const nativeCaption = table.querySelector("caption");
        const captionText = nativeCaption
          ? ACAY.utils.textOf(nativeCaption)
          : "";
        if (nativeCaption) nativeCaption.remove();
        const caption = document.createElement("div");
        caption.className = "paper-table-caption";
        tableNumber += 1;
        caption.textContent = `表 ${tableNumber}${captionText ? `  ${captionText}` : ""}`;
        wrapper.insertBefore(caption, table);
      }
    );

    Array.from(state.content.querySelectorAll("h1,h2,h3,h4")).forEach(
      (heading) => {
        const text = ACAY.utils.textOf(heading);
        if (!/^(参考文献|references?)$/i.test(text)) return;
        if (heading.nextElementSibling?.classList.contains("paper-references")) {
          return;
        }
        heading.classList.add("paper-references-title");
        const section = document.createElement("section");
        section.className = "paper-references";
        heading.after(section);
        let next = section.nextElementSibling;
        while (next && !/^H[1-4]$/.test(next.tagName)) {
          const following = next.nextElementSibling;
          section.appendChild(next);
          next = following;
        }
      }
    );
  }

  function renderAppendix() {
    const appendix = el(".appendix");
    if (!appendix) return;
    appendix.hidden = !state.prefs.showAppendix;
    if (!state.prefs.showAppendix) return;

    const facts = el(".appendixFacts");
    facts.innerHTML = "";
    const rows = [];
    if (state.article.siteLabel) rows.push(["来源", state.article.siteLabel]);
    const author = [state.article.account, state.article.author]
      .filter(Boolean)
      .filter((item, index, list) => list.indexOf(item) === index)
      .join(" · ");
    if (author) rows.push(["作者", author]);
    if (state.article.published) rows.push(["发布", state.article.published]);
    rows.push([
      "篇幅",
      `${state.stats.chars.toLocaleString("zh-CN")} 字 · ${state.images.length} 张图片`
    ]);
    rows.push(["原文", state.article.canonical || location.href]);
    rows.forEach(([label, value]) => {
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      if (label === "原文") {
        const link = document.createElement("a");
        link.href = value;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = value.replace(/^https?:\/\//, "").slice(0, 88);
        dd.appendChild(link);
      } else {
        dd.textContent = value;
      }
      facts.append(dt, dd);
    });

    const linkList = el(".appendixLinks");
    linkList.innerHTML = "";
    const seen = new Set();
    const canonical = (state.article.canonical || "").split("#")[0];
    Array.from(state.content.querySelectorAll('a[href^="http"]'))
      .filter((link) => {
        const href = link.href.split("#")[0];
        if (!href || href === canonical || seen.has(href)) return false;
        seen.add(href);
        return true;
      })
      .slice(0, 8)
      .forEach((link, index) => {
        const item = document.createElement("li");
        item.dataset.index = String(index + 1).padStart(2, "0");
        const anchor = document.createElement("a");
        anchor.href = link.href;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        anchor.textContent = (link.textContent || link.href).trim() || link.href;
        item.appendChild(anchor);
        linkList.appendChild(item);
      });
    linkList.style.display = linkList.children.length ? "" : "none";
  }

  function detectTocItems() {
    const items = [];
    Array.from(state.content.querySelectorAll("h1,h2,h3,h4")).forEach((heading) => {
      const text = (heading.textContent || "").trim();
      if (text.length >= 2) {
        items.push({ el: heading, level: Number(heading.tagName[1]) || 2, text });
      }
    });
    if (items.length >= 2) return items.slice(0, 40);

    const seen = new Set(items.map((item) => item.el));
    const pattern =
      /^(?:[一二三四五六七八九十百]+[、.．]|\(?[0-9]{1,2}[)）、.．]|第[一二三四五六七八九十百0-9]+[章节篇部]|Chapter\s+\d+|Part\s+\d+|Q[1-4][.、])/i;
    Array.from(state.content.querySelectorAll("p,blockquote")).forEach((block, index) => {
      if (seen.has(block)) return;
      if (block.querySelector("img,pre,table")) return;
      const text = (block.textContent || "").trim();
      if (text.length < 2 || text.length > 46) return;
      if (/(关注我|设为星标|原创文章|陪伴第|点击上方|长按识别|扫码关注)/.test(text)) {
        return;
      }
      const numbered = pattern.test(text);
      if (!numbered && index < 5) return;
      const strong = block.querySelector("strong,b");
      const strongText = strong ? (strong.textContent || "").trim() : "";
      const bold =
        strong &&
        strongText.length >= text.length * 0.6 &&
        text.length <= 28 &&
        !/[。！？；，,]$/.test(text);
      if (numbered || bold) {
        items.push({ el: block, level: numbered ? 3 : 4, text });
      }
    });
    return items.slice(0, 40);
  }

  function buildNavigation() {
    renderNavigation(detectTocItems(), false);
  }

  function renderNavigation(items, isAi) {
    const aiMode = Boolean(isAi);
    items.forEach((item, index) => {
      if (!item.el.id) item.el.id = `acay-sec-${index + 1}`;
    });

    const list = el(".tocList");
    list.innerHTML = "";
    if (!items.length && aiMode) return false;
    if (!items.length) {
      const empty = document.createElement("li");
      empty.className = "tocEmpty";
      empty.textContent = "本文没有明显的小节标题，可从头顺序阅读。";
      list.appendChild(empty);
    }
    items.forEach((item) => {
      const row = document.createElement("li");
      row.className = `lvl${item.level}`;
      const link = document.createElement("a");
      link.href = `#${item.el.id}`;
      link.textContent = item.text;
      link.addEventListener("click", (event) => {
        event.preventDefault();
        scrollToTocItem(item);
        closePanel();
      });
      row.appendChild(link);
      list.appendChild(row);
    });

    const railNav = state.ui ? state.ui.railNav : el(".railNav");
    railNav.innerHTML = "";
    let railItems = items;
    if (!items.length && !aiMode) {
      railItems = [
        { text: "文章开头", top: true },
        { text: "正文", el: state.content.querySelector("p") || state.content },
        { text: "附录", el: el(".appendix") }
      ];
      railItems.forEach((item, index) => {
        if (item.el && !item.el.id) item.el.id = `acay-rail-${index + 1}`;
      });
    }
    state.toc = railItems;
    state.tocMode = aiMode ? "ai" : "local";
    state.tocOffsetsDirty = true;
    state.lastActiveToc = -1;
    const railFrag = document.createDocumentFragment();
    const links = [];
    railItems.forEach((item) => {
      const link = document.createElement("a");
      link.href = item.top ? "#" : `#${item.el.id}`;
      if (item.level) link.className = `lvl${item.level}`;
      link.textContent = item.text;
      link.dataset.target = item.top ? "" : item.el.id;
      link.addEventListener("click", (event) => {
        event.preventDefault();
        scrollToTocItem(item);
      });
      railFrag.appendChild(link);
      links.push(link);
    });
    railNav.appendChild(railFrag);
    if (state.ui) state.ui.railLinks = links;

    setText(".railTitle", state.article.title || "无标题文章");
    setText(
      ".railMeta",
      `${state.stats.chars.toLocaleString("zh-CN")} 字 · 约 ${state.stats.minutes} 分钟 · ${state.images.length} 张图片`
    );
    const badge = el(".railAiBadge");
    if (badge) badge.hidden = !aiMode;
    setText(".aiTocState", aiMode ? "AI 目录" : "本地目录");
    const button = el('[data-act="toc"]');
    if (!items.length) {
      button.style.display = "none";
    } else {
      button.style.display = "";
    }
    return true;
  }

  function setAiTocStatus(text, tone) {
    const node = el(".aiTocStatus");
    if (!node) return;
    node.hidden = !text;
    node.textContent = text || "";
    node.style.color = tone === "error" ? "#c0453f" : "";
    setText(".aiTocState", tone === "error" ? "AI 生成失败" : text ? "AI 目录" : "本地目录");
  }

  function collectAiBlocks() {
    const blocks = [];
    state.content
      .querySelectorAll("p,h2,h3,h4,blockquote")
      .forEach((element) => {
        if (element.querySelector("img,table,pre")) return;
        const text = ACAY.utils.textOf(element);
        if (text.length < 10) return;
        if (blocks.length >= 100) return;
        const index = blocks.length;
        element.setAttribute("data-acay-ai-index", String(index));
        blocks.push({
          i: index,
          tag: element.tagName.toLowerCase(),
          text: text.slice(0, 220)
        });
      });
    return blocks;
  }

  function requestAiToc(article) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(
          { type: "ACAYREAD_AI_TOC", article },
          (response) => {
            if (chrome.runtime.lastError) {
              resolve({ ok: false, error: "runtime" });
              return;
            }
            resolve(response || { ok: false, error: "empty-response" });
          }
        );
      } catch (error) {
        resolve({ ok: false, error: "runtime" });
      }
    });
  }

  function applyAiSections(sections, model, cached) {
    if (!state.content || !state.article) return false;
    if (!state.content.querySelector("[data-acay-ai-index]")) {
      collectAiBlocks();
    }
    const items = [];
    sections.forEach((section) => {
      const target = state.content.querySelector(
        `[data-acay-ai-index="${section.index}"]`
      );
      if (!target) return;
      if (items.some((item) => item.el === target)) return;
      items.push({
        el: target,
        level: section.level,
        text: section.title,
        ai: true
      });
    });
    if (items.length < 2) return false;
    const rendered = renderNavigation(items, true);
    if (!rendered) return false;
    state.aiCache = {
      url: location.href,
      sections,
      model: model || ""
    };
    setAiTocStatus(
      `${cached ? "AI 目录（缓存）" : "AI 目录"}${model ? ` · ${model}` : ""}`
    );
    return true;
  }

  async function generateAiToc(manual) {
    if (state.aiPending) return;
    if (!state.aiConfig || !state.aiConfig.enabled) {
      if (manual) toast("请先在设置页启用 AI 目录");
      setAiTocStatus("AI 目录未启用，当前使用本地目录");
      return;
    }
    const blocks = collectAiBlocks();
    if (blocks.length < 2) {
      setAiTocStatus("正文段落太少，保留本地目录");
      return;
    }
    state.aiPending = true;
    state.aiBlocks = blocks;
    setAiTocStatus("AI 正在读取正文并生成目录…");
    if (manual) toast("AI 正在生成目录…");
    const result = await requestAiToc({
      title: state.article.title,
      description: state.article.description,
      blocks
    });
    state.aiPending = false;
    if (!state.open || !state.content) return;
    if (result.ok && applyAiSections(result.sections, result.model, false)) {
      if (manual) toast("AI 目录已生成");
      return;
    }
    const errors = {
      permission: "需要授权 API 域名，请到设置页保存并授权",
      timeout: "AI 请求超时",
      network: "网络请求失败",
      http: `接口返回错误${result.status ? `（HTTP ${result.status}）` : ""}`,
      parse: "AI 返回的目录格式无法解析",
      disabled: "AI 目录未启用",
      "empty-article": "正文为空",
      runtime: "扩展后台未响应"
    };
    setAiTocStatus(
      `AI 目录生成失败，已保留本地目录${errors[result.error] ? ` · ${errors[result.error]}` : ""}`,
      "error"
    );
    if (manual) toast("AI 目录生成失败，已保留本地目录");
  }

  function maybeGenerateAiToc() {
    if (!state.aiConfig || !state.aiConfig.enabled) return;
    if (!state.aiConfig.auto) {
      setAiTocStatus("AI 目录已启用，可点击“AI 生成目录”");
      return;
    }
    if (state.aiCache && state.aiCache.url === location.href) {
      applyAiSections(state.aiCache.sections, state.aiCache.model, true);
      return;
    }
    generateAiToc(false);
  }

  function scrollToTocItem(item) {
    const scroller = el(".scroll");
    if (!scroller) return;
    if (item.top) {
      scroller.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (item.el && item.el.scrollIntoView) {
      item.el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function applyPrefs() {
    const prefs = state.prefs;
    if (!prefs || !state.ov) return;
    const theme = ACAY.themeById(prefs.theme);
    const ov = state.ov;
    ov.dataset.theme = theme.id;
    ov.style.setProperty("--ar-bg", theme.bg);
    ov.style.setProperty("--ar-fg", theme.fg);
    ov.style.setProperty("--ar-muted", theme.muted);
    ov.style.setProperty("--ar-line", theme.line);
    ov.style.setProperty("--ar-card", theme.card);
    ov.style.setProperty("--ar-accent", theme.accent);
    ov.style.setProperty("--ar-font", ACAY.FONT_STACKS[prefs.fontFamily]);
    ov.style.setProperty("--ar-size", `${prefs.fontSize}px`);
    ov.style.setProperty("--ar-lh", String(prefs.lineHeight));
    ov.style.setProperty("--ar-ls", `${prefs.letterSpacing}em`);
    ov.style.setProperty("--ar-para", `${prefs.paragraphSpacing}em`);
    ov.style.setProperty("--ar-width", `${prefs.pageWidth}px`);
    ov.style.setProperty("--ar-img-w", `${prefs.imageScale}%`);
    ov.style.setProperty(
      "--ar-img-h",
      prefs.imageMaxHeight ? `${prefs.imageMaxHeight}px` : "none"
    );
    ov.style.setProperty("--ar-radius", `${prefs.imageRadius}px`);

    const tokens = (state.theme && state.theme.tokens) || {};
    const tokenVars = {
      bg: "--ar-bg",
      fg: "--ar-fg",
      muted: "--ar-muted",
      line: "--ar-line",
      card: "--ar-card",
      accent: "--ar-accent",
      fontBody: "--ar-font",
      fontTitle: "--ar-title-font"
    };
    Object.keys(tokenVars).forEach((key) => {
      if (tokens[key]) {
        ov.style.setProperty(tokenVars[key], tokens[key]);
      } else if (key === "fontTitle") {
        ov.style.removeProperty("--ar-title-font");
      }
    });

    const isPaper = prefs.layout === "paper";
    if (isPaper) {
      ov.style.setProperty("--ar-bg", "#f7f6f2");
      ov.style.setProperty("--ar-fg", "#111111");
      ov.style.setProperty("--ar-muted", "#555555");
      ov.style.setProperty("--ar-line", "#d8d4cb");
      ov.style.setProperty("--ar-card", "#f1efe9");
      ov.style.setProperty("--ar-accent", "#111111");
      ov.style.setProperty(
        "--ar-font",
        '"Times New Roman", "Songti SC", "SimSun", serif'
      );
    }

    const filters = [];
    if (prefs.imageBrightness !== 100) filters.push(`brightness(${prefs.imageBrightness}%)`);
    if (prefs.imageContrast !== 100) filters.push(`contrast(${prefs.imageContrast}%)`);
    if (prefs.imageEnhance === "crisp") {
      filters.push("contrast(1.04) saturate(1.04)");
    } else if (prefs.imageEnhance === "soft") {
      filters.push("brightness(1.03) contrast(.95) saturate(.96)");
    } else if (prefs.imageEnhance === "warm") {
      filters.push("sepia(.12) saturate(1.08)");
    } else if (prefs.imageEnhance === "mono") {
      filters.push("grayscale(1)");
    }
    ov.style.setProperty("--ar-filter", filters.length ? filters.join(" ") : "none");

    const content = state.ui ? state.ui.content : el(".content");
    if (content) {
      content.classList.toggle("indent", prefs.indent);
      content.classList.toggle("justify", prefs.justify);
      content.classList.toggle("has-shadow", prefs.imageShadow);
      content.classList.toggle("no-shadow", !prefs.imageShadow);
      content.classList.toggle("click-zoom", prefs.clickZoom);
      content.classList.toggle("hide-images", !prefs.showImages);
    }
    ov.classList.toggle("layout-book", prefs.layout === "book");
    ov.classList.toggle("layout-single", prefs.layout === "single");
    ov.classList.toggle("layout-paper", isPaper);
    ov.classList.toggle(
      "hide-rail",
      prefs.layout === "single" || isPaper || !prefs.showToc
    );
    applyPaperMetadata(isPaper);
    if (isPaper && !state.paperDecorated) {
      decoratePaperContent();
      state.paperDecorated = true;
    }
    const appendix = state.ui ? state.ui.appendix : el(".appendix");
    if (appendix && state.article) appendix.hidden = !prefs.showAppendix;
    if (state.ui) {
      state.ui.layoutButtons.forEach((button) => {
        button.classList.toggle("active", button.dataset.layout === prefs.layout);
      });
      if (state.ui.summaryLeft) {
        const tName = state.theme ? state.theme.name : theme.name;
        state.ui.summaryLeft.textContent = `${tName} · ${LAYOUT_NAMES[prefs.layout] || "双栏"}`;
      }
      if (state.ui.summaryRight) {
        state.ui.summaryRight.textContent = `${prefs.fontSize}px / ${Number(prefs.lineHeight).toFixed(2)}`;
      }
    }
    state.tocOffsetsDirty = true;
    shadowThemeButtons();
  }

  function ensureCustomStyle() {
    if (!state.shadow) return null;
    if (state.customSheet || state.customStyleEl) {
      return state.customSheet || state.customStyleEl;
    }
    try {
      if ("adoptedStyleSheets" in state.shadow && typeof CSSStyleSheet === "function") {
        const sheet = new CSSStyleSheet();
        state.shadow.adoptedStyleSheets = [
          ...state.shadow.adoptedStyleSheets,
          sheet
        ];
        state.customSheet = sheet;
        return sheet;
      }
    } catch (error) {
      /* fall through to a style element */
    }
    const style = document.createElement("style");
    style.setAttribute("data-acay-custom", "true");
    state.shadow.appendChild(style);
    state.customStyleEl = style;
    return style;
  }

  function applyCustomCss() {
    if (!state.shadow) return;
    const target = ensureCustomStyle();
    if (!target) return;
    const css = state.theme ? ACAY.sanitizeThemeCss(state.theme.css) : "";
    if ("replaceSync" in target) target.replaceSync(css);
    else target.textContent = css;
  }

  function updateThemeLabel() {
    if (!state.ov) return;
    const label = state.theme ? state.theme.name : "内置主题";
    setText(".themeName", label);
  }

  function shadowThemeButtons() {
    const buttons = state.ui
      ? state.ui.themeButtons
      : state.shadow
        ? state.shadow.querySelectorAll(".themeBtn")
        : [];
    buttons.forEach((button) => {
      button.classList.toggle("active", button.dataset.themeId === state.prefs.theme);
    });
  }

  function syncControls() {
    if (!state.ov || !state.prefs) return;
    if (state.ui) {
      state.ui.prefInputs.forEach((input, key) => {
        const value = state.prefs[key];
        if (input.type === "checkbox") input.checked = Boolean(value);
        else input.value = value;
        const output = state.ui.prefOutputs.get(key);
        if (output) output.textContent = formatValue(key, value);
      });
      if (state.ui.fontSizeVal) state.ui.fontSizeVal.textContent = `${state.prefs.fontSize}px`;
      state.ui.layoutButtons.forEach((button) => {
        button.classList.toggle("active", button.dataset.layout === state.prefs.layout);
      });
      if (state.ui.layoutName) {
        state.ui.layoutName.textContent = LAYOUT_NAMES[state.prefs.layout] || "版式";
      }
    }
    syncSiteControls();
  }

  function syncSiteControls() {
    if (!state.ov) return;
    const host = ACAY.hostOf(location.href);
    const group = el(".siteGroup");
    if (group) group.hidden = !host;
    setText(".siteHost", host || "—");
    const remember = el('[data-site="remember"]');
    if (remember) remember.checked = Boolean(state.siteRule && state.siteRule.remember);
    const auto = el('[data-site="auto"]');
    if (auto) auto.checked = Boolean(state.siteRule && state.siteRule.autoOpen);
  }

  function formatValue(key, value) {
    if (key === "pageWidth") return `${value}px`;
    if (key === "imageMaxHeight") return Number(value) === 0 ? "不限" : `${value}px`;
    if (key === "lineHeight") return Number(value).toFixed(2);
    if (key === "letterSpacing") return `${Number(value).toFixed(2)}em`;
    if (key === "paragraphSpacing") return `${Number(value).toFixed(1)}em`;
    if (key === "imageScale") return `${value}%`;
    if (key === "imageRadius") return `${value}px`;
    if (key === "imageBrightness" || key === "imageContrast") return `${value}%`;
    return String(value);
  }

  function updatePref(key, value) {
    if (!state.prefs) return;
    const normalized = ACAY.normalizePrefs(
      Object.assign({}, state.prefs, { [key]: value })
    );
    state.prefs = normalized;
    applyPrefs();
    syncControls();
    if (!siteLocked()) scheduleSave({ [key]: normalized[key] });
    persistSiteRule();
  }

  function siteLocked() {
    return Boolean(state.siteRule && state.siteRule.remember);
  }

  function scheduleSave(patch) {
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => {
      ACAY.writePrefs(patch);
    }, 180);
  }

  function patchPrefs(patch) {
    state.prefs = ACAY.normalizePrefs(Object.assign({}, state.prefs, patch));
    applyPrefs();
    syncControls();
    if (!siteLocked()) ACAY.writePrefs(patch);
    persistSiteRule();
  }

  function persistSiteRule() {
    if (!state.siteRule || !state.siteRule.remember) return;
    clearTimeout(state.siteSaveTimer);
    state.siteSaveTimer = setTimeout(async () => {
      const rules = await ACAY.readSiteRules();
      const rule = ACAY.normalizeSiteRule(
        Object.assign({}, state.siteRule, {
          prefs: state.prefs,
          remember: true,
          updatedAt: Date.now()
        })
      );
      if (!rule) return;
      rules[rule.host] = rule;
      await ACAY.writeSiteRules(rules);
      state.siteRule = rule;
    }, 420);
  }

  async function setSiteRemember(on) {
    const host = ACAY.hostOf(location.href);
    if (!host) {
      toast("当前页面不支持站点记忆");
      syncSiteControls();
      return;
    }
    const rules = await ACAY.readSiteRules();
    const existing = rules[host] || {};
    const rule = ACAY.normalizeSiteRule({
      host,
      remember: Boolean(on),
      autoOpen: Boolean(existing.autoOpen),
      prefs: on ? state.prefs : existing.prefs || state.prefs,
      updatedAt: Date.now()
    });
    if (!rule.remember && !rule.autoOpen) delete rules[host];
    else rules[host] = rule;
    await ACAY.writeSiteRules(rules);
    state.siteRule = rules[host] || null;
    syncSiteControls();
    toast(on ? "已记住本站阅读样式" : "已停止记住本站样式");
  }

  async function setSiteAuto(on) {
    const host = ACAY.hostOf(location.href);
    if (!host) {
      toast("当前页面不支持自动阅读");
      syncSiteControls();
      return;
    }
    let result = null;
    try {
      result = await chrome.runtime.sendMessage({
        type: "ACAYREAD_SITE_AUTO",
        host,
        on: Boolean(on),
        prefs: state.prefs
      });
    } catch (error) {
      result = null;
    }
    if (on && result && result.needPermission) {
      syncSiteControls();
      toast("请在设置页授权本站访问后开启自动阅读");
      chrome.runtime.sendMessage({
        type: "ACAYREAD_OPEN_OPTIONS",
        path: `src/options.html?site=${encodeURIComponent(host)}`
      });
      return;
    }
    if (!result || !result.ok) {
      syncSiteControls();
      toast((result && result.message) || "自动阅读设置失败");
      return;
    }
    state.siteRule = result.rule || null;
    syncSiteControls();
    toast(on ? "文章加载后将自动进入阅读模式" : "已关闭本站自动阅读");
  }

  async function clearSiteRule() {
    const host = ACAY.hostOf(location.href);
    if (!host) return;
    const rules = await ACAY.readSiteRules();
    delete rules[host];
    await ACAY.writeSiteRules(rules);
    state.siteRule = null;
    syncSiteControls();
    toast("已清除本站记忆");
  }

  function cycleLayout() {
    const index = LAYOUTS.indexOf(state.prefs.layout);
    const next = LAYOUTS[(index + 1) % LAYOUTS.length];
    updatePref("layout", next);
    toast(`已切换为${LAYOUT_NAMES[next]}版式`);
  }

  function cycleTheme(direction) {
    const index = ACAY.THEMES.findIndex((theme) => theme.id === state.prefs.theme);
    const next =
      (index + (direction || 1) + ACAY.THEMES.length) % ACAY.THEMES.length;
    updatePref("theme", ACAY.THEMES[next].id);
  }

  function adjustFont(delta) {
    updatePref("fontSize", state.prefs.fontSize + delta);
  }

  function openPanel(name) {
    if (name !== "settings" && state.prefs && state.prefs.panelPinned) {
      updatePref("panelPinned", false);
    }
    closePanel();
    const panel = el(`.drawer.${name}`);
    if (!panel) return;
    panel.classList.add("open");
    const pinned = name === "settings" && state.prefs && state.prefs.panelPinned;
    if (pinned) {
      state.ov.classList.add("pinned-settings");
      el(".scrim").classList.remove("show");
    } else {
      el(".scrim").classList.add("show");
    }
    updatePinButton();
  }

  function closePanel() {
    if (!state.ov) return;
    state.ov.querySelectorAll(".drawer.open").forEach((panel) => panel.classList.remove("open"));
    el(".scrim")?.classList.remove("show");
    state.ov.classList.remove("pinned-settings");
    updatePinButton();
  }

  function updatePinButton() {
    const button = el('[data-act="pin-panel"]');
    if (!button) return;
    const pinned = Boolean(state.prefs && state.prefs.panelPinned);
    button.classList.toggle("active", pinned);
    button.title = pinned ? "取消固定" : "固定面板";
  }

  function toggleExportMenu(force) {
    const menu = el(".exportMenu");
    if (!menu) return;
    const next = typeof force === "boolean" ? force : !menu.classList.contains("open");
    menu.classList.toggle("open", next);
  }

  function onKeyDown(event) {
    if (event.key === "Escape") {
      if (el(".lightbox")?.classList.contains("open")) {
        closeLightbox();
      } else if (state.ov.querySelector(".drawer.open")) {
        if (
          el(".drawer.settings")?.classList.contains("open") &&
          state.prefs.panelPinned
        ) {
          updatePref("panelPinned", false);
        }
        closePanel();
      } else if (el(".exportMenu")?.classList.contains("open")) {
        toggleExportMenu(false);
      } else {
        closeReader();
      }
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const target = event.target;
    if (
      target &&
      (target.tagName === "INPUT" || target.tagName === "SELECT" || target.tagName === "TEXTAREA")
    ) {
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "t" || event.key === "T") {
      cycleTheme(1);
      event.preventDefault();
    } else if (event.key === "+" || event.key === "=") {
      adjustFont(1);
      event.preventDefault();
    } else if (event.key === "-" || event.key === "_") {
      adjustFont(-1);
      event.preventDefault();
    } else if (event.key === "[") {
      openPanel("toc");
      event.preventDefault();
    } else if (event.key === "ArrowLeft" && el(".lightbox")?.classList.contains("open")) {
      showImage(state.imageIndex - 1);
      event.preventDefault();
    } else if (event.key === "ArrowRight" && el(".lightbox")?.classList.contains("open")) {
      showImage(state.imageIndex + 1);
      event.preventDefault();
    }
  }

  function toast(message) {
    if (!state.ov) {
      const placeholder = document.getElementById(HOST_ID);
      if (!placeholder) {
        createUI();
        state.open = false;
      }
    }
    const node = state.ov && state.ov.querySelector(".toast");
    if (!node) return;
    const checkDoc = new DOMParser().parseFromString(icon("check", 14), "text/html");
    const svg = checkDoc.body.firstElementChild;
    if (svg) node.replaceChildren(svg, document.createTextNode(String(message)));
    else node.textContent = String(message);
    node.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => node.classList.remove("show"), 2200);
  }

  function rebuildTocOffsets() {
    const scroller = state.ui ? state.ui.scroll : el(".scroll");
    if (!scroller || !state.toc.length) {
      state.tocOffsets = [];
      state.tocOffsetsDirty = false;
      return;
    }
    const scrollerTop = scroller.getBoundingClientRect().top;
    const scrollTop = scroller.scrollTop;
    state.tocOffsets = state.toc.map((item) =>
      item.el ? item.el.getBoundingClientRect().top - scrollerTop + scrollTop : 0
    );
    state.tocOffsetsDirty = false;
  }

  function scheduleProgress() {
    if (state.scrollRaf) return;
    state.scrollRaf = requestAnimationFrame(() => {
      state.scrollRaf = 0;
      updateProgress();
    });
  }

  function updateProgress() {
    if (!state.ov || !state.open || !state.ui) return;
    const scroller = state.ui.scroll;
    if (!scroller) return;
    const total = scroller.scrollHeight - scroller.clientHeight;
    const scrollTop = scroller.scrollTop;
    const ratio = total > 40 ? Math.min(1, Math.max(0, scrollTop / total)) : 0;
    const pctInt = Math.round(ratio * 100);
    if (pctInt !== state.lastPct) {
      state.lastPct = pctInt;
      const widthStr = `${(ratio * 100).toFixed(2)}%`;
      if (state.ui.progressBar) state.ui.progressBar.style.width = widthStr;
      if (state.ui.railPct) state.ui.railPct.textContent = `${pctInt}%`;
      if (state.ui.railBar) state.ui.railBar.style.width = widthStr;
    }

    const railLinks = state.ui.railLinks;
    if (!railLinks.length || !state.toc.length) return;
    if (state.tocOffsetsDirty) rebuildTocOffsets();

    let activeIndex = 0;
    if (ratio > 0.985) {
      activeIndex = railLinks.length - 1;
    } else {
      const target = scrollTop + 132;
      const offsets = state.tocOffsets;
      let lo = 0;
      let hi = offsets.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (offsets[mid] <= target) {
          activeIndex = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
    }
    if (activeIndex !== state.lastActiveToc) {
      if (state.lastActiveToc >= 0 && railLinks[state.lastActiveToc]) {
        railLinks[state.lastActiveToc].classList.remove("active");
      }
      if (railLinks[activeIndex]) {
        railLinks[activeIndex].classList.add("active");
      }
      state.lastActiveToc = activeIndex;
    }
  }

  function openLightbox(index) {
    if (!state.images.length) return;
    const lightbox = el(".lightbox");
    lightbox.classList.add("open");
    state.zoom = 1;
    showImage(index);
  }

  function showImage(index) {
    if (!state.images.length) return;
    state.imageIndex = (index + state.images.length) % state.images.length;
    const source = state.images[state.imageIndex];
    const image = el(".lbStage img");
    image.src = source.currentSrc || source.src;
    image.style.transform = "scale(1)";
    state.zoom = 1;
    setText(".lbCount", `${state.imageIndex + 1} / ${state.images.length}`);
    const caption = source.getAttribute("alt") || source.getAttribute("title") || "";
    setText(".lbCaption", /^(图片|image|photo)$/i.test(caption.trim()) ? "" : caption);
  }

  function closeLightbox() {
    el(".lightbox")?.classList.remove("open");
    const image = el(".lbStage img");
    if (image) image.removeAttribute("src");
  }

  function zoom(delta) {
    state.zoom = Math.min(4, Math.max(0.4, state.zoom + delta));
    const image = el(".lbStage img");
    if (image) image.style.transform = `scale(${state.zoom})`;
  }

  function isWeChatHost() {
    return /(^|\.)mp\.weixin\.qq\.com$/.test(location.hostname);
  }

  function buildMarkdown() {
    return ACAY.toMarkdown(state.content, state.article);
  }

  function filenameBase() {
    return (state.article.title || "acayread")
      .replace(/[\\/:*?"<>|\n\r\t]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60) || "acayread";
  }

  async function copyText(text, message) {
    try {
      await navigator.clipboard.writeText(text);
      toast(message || "已复制");
      return;
    } catch (error) {
      /* fall through */
    }
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand("copy");
      toast(message || "已复制");
    } catch (error) {
      toast("复制失败，请手动选择正文");
    }
    textarea.remove();
  }

  function downloadText(text, ext, mime) {
    chrome.runtime.sendMessage(
      {
        type: "ACAYREAD_DOWNLOAD_TEXT",
        filename: `${filenameBase()}.${ext}`,
        text,
        mime
      },
      (response) => {
        if (!response || !response.ok) toast("下载失败，请稍后重试");
        else toast(`已开始下载 .${ext}`);
      }
    );
  }

  function downloadAllImages() {
    const urls = Array.from(
      new Set(state.images.map((img) => img.currentSrc || img.src).filter(Boolean))
    );
    if (!urls.length) {
      toast("本文没有可下载的图片");
      return;
    }
    chrome.runtime.sendMessage(
      {
        type: "ACAYREAD_DOWNLOAD_IMAGES",
        urls,
        folder: filenameBase()
      },
      (response) => {
        if (!response || !response.ok) toast("批量下载失败，请稍后重试");
        else toast(`已开始下载 ${urls.length} 张图片`);
      }
    );
  }

  function downloadCurrentImage() {
    const image = state.images[state.imageIndex];
    if (!image) return;
    chrome.runtime.sendMessage(
      {
        type: "ACAYREAD_DOWNLOAD_IMAGES",
        urls: [image.currentSrc || image.src],
        folder: filenameBase()
      },
      (response) => {
        toast(response && response.ok ? "已开始下载图片" : "图片下载失败");
      }
    );
  }

  function buildStandaloneHtml() {
    const title = state.article.title || "镜月阅读";
    const meta = [state.article.account, state.article.author, state.article.published]
      .filter(Boolean)
      .map((item) => `<span>${escapeHtml(item)}</span>`)
      .join("<i>·</i>");
    return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  :root{color-scheme:light dark}
  body{margin:0;background:#fbfaf6;color:#23262b;font-family:"Source Han Serif SC","Songti SC",Georgia,serif}
  main{max-width:720px;margin:0 auto;padding:56px 24px 96px}
  h1{font-size:36px;line-height:1.32;margin:0 0 16px}
  .meta{font-family:"PingFang SC",system-ui,sans-serif;font-size:13px;color:#7a7f88;display:flex;gap:8px;flex-wrap:wrap}
  .meta i{opacity:.4;font-style:normal}
  hr{border:0;border-top:1px solid #e6e2d9;margin:28px 0 34px}
  article{font-size:19px;line-height:1.9;letter-spacing:.02em}
  article p{margin:0 0 1em}
  article img{display:block;max-width:100%;height:auto;margin:1.6em auto;border-radius:10px}
  article blockquote{margin:1.6em 0;padding:.9em 1.2em;border-left:3px solid #8a6d3b;background:#f3f0e8}
  article a{color:#8a6d3b}
  article pre{overflow:auto;padding:16px;background:#f3f0e8;border-radius:10px}
  article table{border-collapse:collapse;width:100%}
  article td,article th{border:1px solid #e6e2d9;padding:8px 10px}
  footer{margin-top:48px;font-family:"PingFang SC",system-ui,sans-serif;font-size:12px;color:#7a7f88}
  @media (prefers-color-scheme:dark){body{background:#16181c;color:#d6d9de}hr{border-color:#2b2f36}article blockquote{background:#1e2228}article pre{background:#1e2228}article td,article th{border-color:#2b2f36}}
</style></head>
<body><main><h1>${escapeHtml(title)}</h1><div class="meta">${meta}</div><hr>
<article>${state.content.innerHTML}</article>
<footer>由 AcayRead 镜月阅读导出 · <a href="${escapeHtml(
      state.article.canonical || location.href
    )}">原文</a></footer></main></body></html>`;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function printArticle() {
    if (!state.printStyle) {
      const style = document.createElement("style");
      style.id = "acayread-print-style";
      style.textContent = `
        @page { size: A4; margin: 25mm; }
        @media print {
          body > *:not(#${HOST_ID}) { display: none !important; }
          html, body { overflow: visible !important; background: #fff !important; height: auto !important; }
          #${HOST_ID} { position: static !important; inset: auto !important; display: block !important; height: auto !important; overflow: visible !important; }
        }
      `;
      document.head.appendChild(style);
      state.printStyle = style;
    }
    setTimeout(() => window.print(), 80);
  }

  function perform(act) {
    switch (act) {
      case "close":
        closeReader();
        break;
      case "toc":
        toggleExportMenu(false);
        el(".drawer.toc").classList.contains("open") ? closePanel() : openPanel("toc");
        break;
      case "settings":
        toggleExportMenu(false);
        if (el(".drawer.settings").classList.contains("open")) {
          if (state.prefs.panelPinned) updatePref("panelPinned", false);
          closePanel();
        } else {
          openPanel("settings");
        }
        break;
      case "pin-panel": {
        const next = !state.prefs.panelPinned;
        updatePref("panelPinned", next);
        if (next) {
          el(".drawer.settings").classList.add("open");
          state.ov.classList.add("pinned-settings");
          el(".scrim").classList.remove("show");
        } else {
          state.ov.classList.remove("pinned-settings");
          el(".scrim").classList.add("show");
        }
        updatePinButton();
        toast(next ? "已固定设置面板" : "已取消固定");
        break;
      }
      case "theme":
        cycleTheme(1);
        break;
      case "layout":
        cycleLayout();
        break;
      case "clear-site":
        clearSiteRule();
        break;
      case "studio":
        chrome.runtime.sendMessage({ type: "ACAYREAD_OPEN_STUDIO" });
        toast("已打开 Theme Studio");
        break;
      case "ai-toc":
        closePanel();
        generateAiToc(true);
        break;
      case "ai-settings":
        chrome.runtime.sendMessage({ type: "ACAYREAD_OPEN_AI" });
        toast("已打开 AI 目录设置");
        break;
      case "scroll-top":
        el(".scroll").scrollTo({ top: 0, behavior: "smooth" });
        break;
      case "font-up":
        adjustFont(1);
        break;
      case "font-down":
        adjustFont(-1);
        break;
      case "export":
        toggleExportMenu();
        break;
      case "close-panel":
        if (
          el(".drawer.settings")?.classList.contains("open") &&
          state.prefs.panelPinned
        ) {
          updatePref("panelPinned", false);
        }
        closePanel();
        break;
      case "copy-md":
        copyText(buildMarkdown(), "Markdown 已复制");
        toggleExportMenu(false);
        break;
      case "download-md":
        downloadText(buildMarkdown(), "md", "text/markdown");
        toggleExportMenu(false);
        break;
      case "download-html":
        downloadText(buildStandaloneHtml(), "html", "text/html");
        toggleExportMenu(false);
        break;
      case "print":
        toggleExportMenu(false);
        closePanel();
        printArticle();
        break;
      case "copy-link":
        copyText(state.article.canonical || location.href, "原文链接已复制");
        toggleExportMenu(false);
        break;
      case "download-images":
        downloadAllImages();
        break;
      case "reset-images":
        patchPrefs({
          imageScale: ACAY.DEFAULTS.imageScale,
          imageMaxHeight: ACAY.DEFAULTS.imageMaxHeight,
          imageRadius: ACAY.DEFAULTS.imageRadius,
          imageShadow: ACAY.DEFAULTS.imageShadow,
          imageEnhance: "none",
          imageBrightness: 100,
          imageContrast: 100
        });
        toast("图片设置已重置");
        break;
      case "reset-all":
        state.prefs = ACAY.normalizePrefs(ACAY.DEFAULTS);
        if (siteLocked()) persistSiteRule();
        else ACAY.writePrefs(ACAY.DEFAULTS);
        applyPrefs();
        syncControls();
        toast("已恢复默认设置");
        break;
      case "close-lightbox":
        closeLightbox();
        break;
      case "zoom-in":
        zoom(0.25);
        break;
      case "zoom-out":
        zoom(-0.25);
        break;
      case "zoom-reset":
        state.zoom = 1;
        el(".lbStage img").style.transform = "scale(1)";
        break;
      case "prev-image":
        showImage(state.imageIndex - 1);
        break;
      case "next-image":
        showImage(state.imageIndex + 1);
        break;
      case "download-image":
        downloadCurrentImage();
        break;
      default:
        break;
    }
  }

  function bindUI() {
    state.ov.addEventListener("click", (event) => {
      const action = event.target.closest("[data-act]");
      if (action) {
        event.preventDefault();
        perform(action.dataset.act);
        return;
      }
      const themeButton = event.target.closest(".themeBtn");
      if (themeButton) {
        updatePref("theme", themeButton.dataset.themeId);
        return;
      }
      const layoutButton = event.target.closest("[data-layout]");
      if (layoutButton) {
        updatePref("layout", layoutButton.dataset.layout);
        toast(`已切换为${LAYOUT_NAMES[layoutButton.dataset.layout] || "新"}版式`);
        return;
      }
      if (event.target.closest(".scrim")) {
        closePanel();
        return;
      }
      const image = event.target.closest(".content img");
      if (image && state.prefs.clickZoom) {
        const index = state.images.indexOf(image);
        if (index >= 0) openLightbox(index);
      }
    });

    state.ov.addEventListener("change", (event) => {
      const siteInput = event.target.closest("[data-site]");
      if (siteInput) {
        if (siteInput.dataset.site === "remember") setSiteRemember(siteInput.checked);
        else if (siteInput.dataset.site === "auto") setSiteAuto(siteInput.checked);
        return;
      }
      const input = event.target.closest("[data-pref]");
      if (!input) return;
      const key = input.dataset.pref;
      let value;
      if (input.type === "checkbox") value = input.checked;
      else if (input.type === "range" || input.type === "number") value = Number(input.value);
      else value = input.value;
      updatePref(key, value);
    });

    state.ov.addEventListener("input", (event) => {
      const input = event.target.closest('input[type="range"][data-pref]');
      if (!input) return;
      const key = input.dataset.pref;
      const value = Number(input.value);
      const output = state.ui && state.ui.prefOutputs.get(key);
      if (output) output.textContent = formatValue(key, value);
      state.prefs[key] = ACAY.clampPref(key, value);
      state.ov.classList.add("is-sliding");
      clearTimeout(state.slideTimer);
      state.slideTimer = setTimeout(() => {
        if (state.ov) state.ov.classList.remove("is-sliding");
      }, 160);
      if (!state.prefRaf) {
        state.prefRaf = requestAnimationFrame(() => {
          state.prefRaf = 0;
          applyPrefs();
        });
      }
      if (!siteLocked()) {
        clearTimeout(state.saveTimer);
        state.saveTimer = setTimeout(() => {
          ACAY.writePrefs({ [key]: state.prefs[key] });
        }, 220);
      }
      persistSiteRule();
    });

    if (typeof ResizeObserver === "function" && state.ui && state.ui.article) {
      state.resizeObserver = new ResizeObserver(() => {
        state.tocOffsetsDirty = true;
      });
      state.resizeObserver.observe(state.ui.article);
    }

    state.ui.scroll.addEventListener("scroll", scheduleProgress, { passive: true });
    el(".drawer.settings").addEventListener("scroll", () => {}, { passive: true });
    el(".lbStage img").addEventListener("click", () => {
      if (state.zoom > 1) {
        state.zoom = 1;
        el(".lbStage img").style.transform = "scale(1)";
      } else {
        zoom(0.5);
      }
    });
    el(".lbStage img").addEventListener("dblclick", () => {
      state.zoom = 1;
      el(".lbStage img").style.transform = "scale(1)";
    });
    if (!state.docBound) {
      state.docBound = true;
      document.addEventListener(
        "click",
        (event) => {
          if (!state.ov) return;
          if (state.ov.querySelector(".exportMenu")?.classList.contains("open")) {
            const menu = state.ov.querySelector(".exportMenu");
            if (
              !event.composedPath().includes(menu) &&
              !event.target.closest?.('[data-act="export"]')
            ) {
              menu.classList.remove("open");
            }
          }
        },
        false
      );
    }
  }

  state.toggle = toggle;
  state.openReader = openReader;
  state.closeReader = closeReader;
  state.generateAiToc = generateAiToc;
  state.getState = () => ({
    open: state.open,
    site: state.article ? state.article.site : "",
    siteLabel: state.article ? state.article.siteLabel : "",
    title: state.article ? state.article.title : document.title,
    stats: state.stats || null
  });
  window.__ACAY_READER__ = state;

  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes[ACAY.THEME_STORAGE.active]) {
        state.theme = changes[ACAY.THEME_STORAGE.active].newValue
          ? ACAY.normalizeTheme(changes[ACAY.THEME_STORAGE.active].newValue)
          : null;
        state.themeLoaded = true;
        if (state.open) {
          applyPrefs();
          applyCustomCss();
          updateThemeLabel();
        }
      }
      if (changes[ACAY.AI_STORAGE_KEY]) {
        state.aiConfig = ACAY.normalizeAiConfig(
          changes[ACAY.AI_STORAGE_KEY].newValue
        );
        if (state.open) {
          setAiTocStatus(
            state.aiConfig.enabled
              ? "AI 目录已启用，可点击“AI 生成目录”"
              : "AI 目录已关闭，当前使用本地目录"
          );
        }
      }
    });
  }

  const messageHandler = (message, sender, sendResponse) => {
    if (!message || !message.type) return undefined;
    if (message.type === "ACAYREAD_PING") {
      sendResponse({ ok: true, state: state.getState() });
      return undefined;
    }
    if (message.type === "ACAYREAD_TOGGLE") {
      const open = toggle();
      sendResponse({ ok: true, open, state: state.getState() });
      return undefined;
    }
    if (message.type === "ACAYREAD_AUTO_OPEN") {
      if (state.open) {
        sendResponse({ ok: true, open: true, skipped: true });
        return undefined;
      }
      openReader();
      sendResponse({ ok: true, open: true, auto: true });
      return undefined;
    }
    if (message.type === "ACAYREAD_CLOSE") {
      closeReader();
      sendResponse({ ok: true });
      return undefined;
    }
    if (message.type === "ACAYREAD_SET_PREFS") {
      if (!state.prefs) state.prefs = ACAY.normalizePrefs(message.patch || {});
      else state.prefs = ACAY.normalizePrefs(Object.assign({}, state.prefs, message.patch || {}));
      if (state.open) {
        applyPrefs();
        syncControls();
      }
      ACAY.writePrefs(message.patch || {});
      sendResponse({ ok: true, prefs: state.prefs });
      return undefined;
    }
    return undefined;
  };
  chrome.runtime.onMessage.addListener(messageHandler);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      state.prefs = null;
    });
  }
})();
