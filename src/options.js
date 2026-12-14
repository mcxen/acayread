(function () {
  const ACAY = window.ACAY;
  const preview = document.getElementById("preview");
  const previewViewport = document.getElementById("previewViewport");
  const previewThemeEl = document.getElementById("previewTheme");
  const previewLayoutTag = document.getElementById("previewLayoutTag");
  const previewStatsEl = document.getElementById("previewStats");
  const themeGrid = document.getElementById("themeGrid");
  const presetGrid = document.getElementById("presetGrid");
  const layoutSeg = document.getElementById("layoutSeg");
  const navLinks = Array.from(document.querySelectorAll("#nav a"));

  const LAYOUT_LABELS = { single: "单栏", book: "双栏", paper: "论文" };

  const state = {
    prefs: null,
    saveTimer: 0
  };

  const studio = {
    active: null,
    library: [],
    draft: null,
    prompt: "",
    schema: ""
  };

  const ai = {
    config: null
  };

  const sites = {
    rules: {},
    pending: ""
  };

  // Pre-indexed DOM references (populated once at init for O(1) updates)
  const ui = {
    prefInputs: new Map(),
    outputs: new Map(),
    themeButtons: new Map(),
    presetButtons: new Map(),
    layoutButtons: new Map(),
    sampleButtons: new Map(),
    scaleButtons: new Map(),
    fontSizeOut: document.getElementById("fontSizeOut")
  };

  const previewState = {
    shadow: null,
    baseSheet: null,
    customSheet: null,
    customStyleEl: null,
    ov: null,
    nodes: null,
    sampleMode: "article",
    sampleLocked: false,
    scaleMode: "fit",
    rafId: 0,
    dirtyVars: false,
    dirtyStructure: false,
    dirtyCss: false,
    cssTimer: 0,
    lastCss: "",
    slideTimer: 0,
    scrollRaf: 0
  };

  const PREVIEW_SVG_LANDSCAPE =
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><defs><linearGradient id="sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#283b56"/><stop offset=".6" stop-color="#17202d"/><stop offset="1" stop-color="#0b0e13"/></linearGradient><radialGradient id="moon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f6e4b8"/><stop offset="1" stop-color="#c9a35f"/></radialGradient></defs><rect width="800" height="450" fill="url(#sky)"/><circle cx="580" cy="128" r="50" fill="url(#moon)" opacity=".92"/><circle cx="596" cy="112" r="46" fill="#18212f"/><path d="M0 340l130-86 105 64 148-112 135 98 110-68 172 114v100H0z" fill="#101a26"/><path d="M0 385l165-62 125 46 175-82 145 78 190-58v143H0z" fill="#0a0f16"/></svg>`
    );

  const PREVIEW_SVG_ARCH =
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="320" viewBox="0 0 800 320"><rect width="800" height="320" fill="#faf9f6"/><g font-family="PingFang SC,sans-serif" font-size="20" text-anchor="middle" fill="#222"><rect x="44" y="114" width="142" height="68" rx="4" fill="#fff" stroke="#555" stroke-width="1.5"/><text x="115" y="155">内容提取</text><rect x="234" y="114" width="142" height="68" rx="4" fill="#fff" stroke="#555" stroke-width="1.5"/><text x="305" y="155">结构识别</text><rect x="424" y="114" width="142" height="68" rx="4" fill="#fff" stroke="#555" stroke-width="1.5"/><text x="495" y="155">版式映射</text><rect x="614" y="114" width="142" height="68" rx="4" fill="#fff" stroke="#555" stroke-width="1.5"/><text x="685" y="155">页面渲染</text></g><g stroke="#555" stroke-width="1.8" fill="none"><path d="M186 148h42M376 148h42M566 148h42"/><path d="M220 142l8 6-8 6M410 142l8 6-8 6M600 142l8 6-8 6"/></g></svg>`
    );

  const PREVIEW_SHADOW_CSS = `
    :host { display: block; }
    * { box-sizing: border-box; }
    button { font: inherit; color: inherit; cursor: pointer; }

    .ov {
      --ar-bg: #fbfaf6;
      --ar-fg: #23262b;
      --ar-muted: #7a7f88;
      --ar-line: #e6e2d9;
      --ar-card: #f3f0e8;
      --ar-accent: #8a6d3b;
      --ar-font: Georgia, serif;
      --ar-size: 15px;
      --ar-lh: 1.9;
      --ar-ls: 0.02em;
      --ar-para: 1em;
      --ar-width-pct: 100%;
      --ar-img-w: 100%;
      --ar-img-h: none;
      --ar-radius: 10px;
      --ar-filter: none;
      --ar-shadow: 0 8px 24px rgba(0, 0, 0, .14);
      --ar-scale: 0.78;
      position: relative;
      min-height: 440px;
      background: var(--ar-bg);
      color: var(--ar-fg);
      font-family: var(--ar-font);
      -webkit-font-smoothing: antialiased;
    }

    .progress {
      position: sticky;
      top: 0;
      left: 0;
      right: 0;
      height: 2px;
      z-index: 15;
      background: transparent;
      pointer-events: none;
    }
    .progress i {
      display: block;
      height: 100%;
      width: 14%;
      background: var(--ar-accent);
      opacity: .85;
    }

    .bar {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      align-items: center;
      gap: 8px;
      height: 36px;
      padding: 0 12px;
      border-bottom: 1px solid var(--ar-line);
      background: color-mix(in srgb, var(--ar-bg) 92%, transparent);
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      font-weight: 650;
      white-space: nowrap;
    }
    .brand svg { color: var(--ar-accent); flex: 0 0 auto; }
    .brand .site {
      font-size: 9.5px;
      font-weight: 500;
      color: var(--ar-muted);
    }
    .brand .site::before { content: "·"; margin: 0 4px 0 1px; opacity: .5; }
    .barTitle {
      flex: 1;
      min-width: 0;
      text-align: center;
      font-size: 10px;
      color: var(--ar-muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .tools {
      display: flex;
      align-items: center;
      gap: 2px;
      flex-shrink: 0;
    }
    .tool {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 22px;
      height: 22px;
      padding: 0 5px;
      border: 0;
      border-radius: 5px;
      background: transparent;
      color: var(--ar-fg);
      font-size: 10px;
      opacity: .78;
    }
    .tool:hover { background: var(--ar-card); opacity: 1; }
    .tool.settingsToggle { font-family: var(--ar-font); font-weight: 650; font-size: 11px; }
    .tool.is-hidden { display: none; }

    .stage {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 108px;
      align-items: start;
      gap: 14px;
      width: var(--ar-width-pct);
      margin: 0 auto;
      padding: 18px 14px 26px;
      transition: width .12s ease-out;
    }
    .ov.is-sliding .stage { transition: none; }
    .ov.layout-single .stage,
    .ov.hide-rail .stage {
      display: block;
      padding: 18px 20px 26px;
    }
    .ov.layout-single .rail,
    .ov.hide-rail .rail { display: none; }

    .article { min-width: 0; }

    .kicker {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 8px;
      font-family: "PingFang SC", system-ui, sans-serif;
      font-size: 9.5px;
      letter-spacing: .04em;
      color: var(--ar-muted);
    }
    .kicker .dot {
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: var(--ar-accent);
      flex: 0 0 auto;
    }

    .title {
      margin: 0 0 8px;
      font-family: var(--ar-title-font, var(--ar-font));
      font-size: calc(26px * var(--ar-scale));
      line-height: 1.34;
      font-weight: 700;
      letter-spacing: -.012em;
      color: var(--ar-fg);
    }

    .meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 6px;
      font-family: "PingFang SC", system-ui, sans-serif;
      font-size: 10px;
      color: var(--ar-muted);
    }
    .meta .author { color: var(--ar-fg); opacity: .82; font-weight: 550; }
    .meta .dot { opacity: .45; }

    .paperMeta { display: none; }
    .paperKeywords { display: none; }

    .rule {
      height: 1px;
      margin: 14px 0 16px;
      background: linear-gradient(to right, var(--ar-line), color-mix(in srgb, var(--ar-line) 25%, transparent));
      position: relative;
    }
    .rule::before {
      content: "";
      position: absolute;
      left: 0;
      top: -1px;
      width: 30px;
      height: 2px;
      background: var(--ar-accent);
      opacity: .6;
      border-radius: 2px;
    }

    .summary {
      margin: 0 0 16px;
      padding: 10px 12px;
      border: 1px solid var(--ar-line);
      border-left: 2.5px solid var(--ar-accent);
      border-radius: 0 8px 8px 0;
      background: color-mix(in srgb, var(--ar-accent) 5%, transparent);
    }
    .summary[hidden] { display: none; }
    .summaryLabel {
      margin-bottom: 4px;
      font-family: "PingFang SC", system-ui, sans-serif;
      font-size: 9px;
      font-weight: 650;
      letter-spacing: .12em;
      color: var(--ar-accent);
    }
    .summaryText {
      margin: 0;
      font-size: calc(var(--ar-size) * var(--ar-scale) * .9);
      line-height: 1.75;
      color: color-mix(in srgb, var(--ar-fg) 84%, var(--ar-muted));
    }

    .content {
      font-size: calc(var(--ar-size) * var(--ar-scale));
      line-height: var(--ar-lh);
      letter-spacing: var(--ar-ls);
      color: var(--ar-fg);
      overflow-wrap: break-word;
    }
    .content p {
      margin: 0 0 var(--ar-para);
      text-align: left;
    }
    .content.indent p { text-indent: 2em; }
    .content.justify p { text-align: justify; }
    .content h2 {
      margin: 1.45em 0 .55em;
      font-family: var(--ar-title-font, var(--ar-font));
      font-size: 1.24em;
      line-height: 1.42;
      font-weight: 700;
      scroll-margin-top: 46px;
    }
    .content h3 {
      margin: 1.2em 0 .45em;
      font-family: var(--ar-title-font, var(--ar-font));
      font-size: 1.1em;
      line-height: 1.45;
      font-weight: 700;
      scroll-margin-top: 46px;
    }
    .content a {
      color: var(--ar-accent);
      text-decoration: none;
      border-bottom: 1px solid color-mix(in srgb, var(--ar-accent) 40%, transparent);
    }
    .content code {
      font-family: "SFMono-Regular", Menlo, monospace;
      font-size: .86em;
      padding: .1em .3em;
      border-radius: 4px;
      background: color-mix(in srgb, var(--ar-fg) 7%, transparent);
      white-space: nowrap;
    }
    .content blockquote {
      margin: 1.2em 0;
      padding: .75em 1em;
      border-left: 2.5px solid var(--ar-accent);
      background: color-mix(in srgb, var(--ar-accent) 6%, transparent);
      border-radius: 0 7px 7px 0;
      color: color-mix(in srgb, var(--ar-fg) 84%, var(--ar-muted));
    }
    .content blockquote p:last-child { margin-bottom: 0; }

    .content figure,
    .content .acay-figure {
      margin: 1.25em 0;
    }
    .content img {
      display: block;
      width: var(--ar-img-w);
      max-width: 100%;
      max-height: var(--ar-img-h);
      height: auto;
      object-fit: cover;
      margin: 0 auto;
      border-radius: var(--ar-radius);
      filter: var(--ar-filter);
      box-shadow: var(--ar-shadow);
      transition: filter .16s, border-radius .16s, box-shadow .16s;
    }
    .ov.is-sliding .content img { transition: none !important; }
    .content.no-shadow img { box-shadow: none; }
    .content.click-zoom img { cursor: zoom-in; }
    .content.hide-images figure,
    .content.hide-images .acay-figure,
    .content.hide-images img { display: none; }
    .content figcaption {
      margin-top: 6px;
      font-family: "PingFang SC", system-ui, sans-serif;
      font-size: 9.5px;
      line-height: 1.5;
      color: var(--ar-muted);
      text-align: center;
    }

    .acay-table-wrap {
      margin: 1.2em 0;
      overflow-x: auto;
    }
    .paper-table-caption {
      display: none;
      margin-bottom: 4px;
      font-family: "Heiti SC", "Microsoft YaHei", sans-serif;
      font-size: 10px;
      font-weight: 600;
      text-align: center;
      color: var(--ar-fg);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: .85em;
    }
    th, td {
      border: 1px solid var(--ar-line);
      padding: 5px 7px;
      text-align: left;
    }
    th {
      background: var(--ar-card);
      font-weight: 650;
    }

    .paper-references { display: none; }

    .endmark {
      margin: 26px 0 0;
      text-align: center;
      font-family: "PingFang SC", system-ui, sans-serif;
      font-size: 9.5px;
      letter-spacing: .4em;
      color: var(--ar-muted);
      opacity: .65;
    }

    .appendix {
      margin-top: 18px;
      padding-top: 14px;
      border-top: 1px solid var(--ar-line);
      font-family: "PingFang SC", system-ui, sans-serif;
    }
    .appendix[hidden] { display: none; }
    .appendixTitle {
      margin: 0 0 8px;
      font-size: 9.5px;
      font-weight: 650;
      letter-spacing: .12em;
      color: var(--ar-muted);
    }
    .appendixFacts {
      display: grid;
      grid-template-columns: 44px minmax(0, 1fr);
      gap: 4px 8px;
      margin: 0;
      font-size: 9.5px;
      line-height: 1.55;
    }
    .appendixFacts dt { color: var(--ar-muted); }
    .appendixFacts dd { margin: 0; color: var(--ar-fg); opacity: .85; overflow-wrap: anywhere; }
    .appendixFacts a { color: var(--ar-accent); text-decoration: none; }

    .foot {
      margin-top: 14px;
      padding-top: 10px;
      border-top: 1px solid var(--ar-line);
      display: flex;
      justify-content: space-between;
      font-family: "PingFang SC", system-ui, sans-serif;
      font-size: 9.5px;
      color: var(--ar-muted);
    }
    .foot a { color: var(--ar-muted); text-decoration: none; border-bottom: 1px dotted var(--ar-line); }

    .rail {
      position: sticky;
      top: 48px;
      padding: 4px 0 12px 10px;
      border-left: 1px solid var(--ar-line);
      font-family: "PingFang SC", system-ui, sans-serif;
    }
    .railLabel {
      font-size: 8.5px;
      font-weight: 650;
      letter-spacing: .14em;
      color: var(--ar-accent);
      margin-bottom: 6px;
    }
    .railTitle {
      margin: 0 0 4px;
      padding: 0;
      border: 0;
      background: none;
      text-align: left;
      font-family: var(--ar-title-font, var(--ar-font));
      font-size: 10.5px;
      line-height: 1.45;
      font-weight: 700;
      color: var(--ar-fg);
    }
    .railMeta {
      font-size: 8.5px;
      line-height: 1.5;
      color: var(--ar-muted);
      margin-bottom: 10px;
    }
    .railNav {
      display: flex;
      flex-direction: column;
      gap: 3px;
      border-left: 1px solid var(--ar-line);
    }
    .railNav a {
      position: relative;
      display: block;
      padding: 2px 2px 2px 8px;
      color: var(--ar-muted);
      text-decoration: none;
      font-size: 9px;
      line-height: 1.45;
    }
    .railNav a.lvl3 { padding-left: 15px; font-size: 8.5px; }
    .railNav a.active { color: var(--ar-fg); font-weight: 600; }
    .railNav a.active::before {
      content: "";
      position: absolute;
      left: -1px;
      top: 3px;
      bottom: 3px;
      width: 2px;
      background: var(--ar-accent);
    }
    .railMeter {
      margin-top: 12px;
      padding-top: 8px;
      border-top: 1px solid var(--ar-line);
      font-size: 8.5px;
      color: var(--ar-muted);
    }
    .railMeterTop { display: flex; justify-content: space-between; margin-bottom: 4px; }
    .railBar { height: 2px; background: var(--ar-line); border-radius: 2px; overflow: hidden; }
    .railBar i { display: block; height: 100%; width: 14%; background: var(--ar-accent); }

    /* Paper layout fidelity */
    .ov.layout-paper {
      --ar-bg: #f7f6f2;
      --ar-fg: #111111;
      --ar-muted: #555555;
      --ar-line: #d8d4cb;
      --ar-card: #f1efe9;
      --ar-accent: #111111;
      --ar-font: "Times New Roman", "Songti SC", "SimSun", serif;
      background: #e8e5de;
    }
    .ov.layout-paper .stage {
      display: block;
      padding: 14px 14px 24px;
    }
    .ov.layout-paper .article {
      padding: 22px 24px 28px;
      background: #fff;
      border: 1px solid #d9d5cc;
      box-shadow: 0 2px 8px rgba(0, 0, 0, .05);
    }
    .ov.layout-paper .kicker,
    .ov.layout-paper .meta,
    .ov.layout-paper .rail,
    .ov.layout-paper .endmark,
    .ov.layout-paper .appendix,
    .ov.layout-paper .foot { display: none; }
    .ov.layout-paper .title {
      font-family: "Heiti SC", "Microsoft YaHei", sans-serif;
      font-size: calc(21px * var(--ar-scale));
      text-align: center;
      margin-bottom: 6px;
    }
    .ov.layout-paper .paperMeta {
      display: block;
      text-align: center;
      margin-bottom: 10px;
    }
    .paperAuthors { font-size: 10.5px; color: #111; line-height: 1.5; }
    .paperAffiliation, .paperDate { font-size: 9px; color: #444; line-height: 1.5; }
    .ov.layout-paper .rule { margin: 10px 0 12px; background: #222; }
    .ov.layout-paper .rule::before { display: none; }
    .ov.layout-paper .summary {
      margin: 0 0 8px;
      padding: 8px 10px;
      border: 0;
      border-radius: 0;
      background: #f7f6f2;
      font-size: 10px;
      line-height: 1.65;
    }
    .ov.layout-paper .summaryLabel {
      display: inline;
      margin: 0;
      color: #111;
      font-family: "Heiti SC", "Microsoft YaHei", sans-serif;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0;
    }
    .ov.layout-paper .summaryLabel::after { content: "："; }
    .ov.layout-paper .summaryText { display: inline; font-size: 10px; color: #222; }
    .ov.layout-paper .paperKeywords {
      display: block;
      margin: 0 0 12px;
      font-size: 9.5px;
      line-height: 1.6;
      color: #222;
    }
    .ov.layout-paper .paperKeywords b { font-family: "Heiti SC", "Microsoft YaHei", sans-serif; }
    .ov.layout-paper .content {
      font-family: "Times New Roman", "Songti SC", "SimSun", serif;
      font-size: calc(14px * var(--ar-scale));
      line-height: 1.78;
      letter-spacing: 0;
    }
    .ov.layout-paper .content p { margin: 0 0 .35em; text-indent: 2em; text-align: justify; }
    .ov.layout-paper .content h2 {
      font-family: "Heiti SC", "Microsoft YaHei", sans-serif;
      font-size: 1.14em;
      margin: 1.15em 0 .4em;
      text-indent: 0;
    }
    .ov.layout-paper .content h3 {
      font-family: "Heiti SC", "Microsoft YaHei", sans-serif;
      font-size: 1.02em;
      margin: 1em 0 .35em;
      text-indent: 0;
    }
    .ov.layout-paper .content img {
      border-radius: 0;
      box-shadow: none;
      filter: none;
    }
    .ov.layout-paper .paper-table-caption { display: block; }
    .ov.layout-paper table {
      border-top: 1.5px solid #111;
      border-bottom: 1.5px solid #111;
      font-size: 9.5px;
    }
    .ov.layout-paper thead th {
      border-top: 0;
      border-bottom: 1px solid #111;
      background: transparent;
    }
    .ov.layout-paper th, .ov.layout-paper td {
      border-left: 0;
      border-right: 0;
      padding: 4px 6px;
    }
    .ov.layout-paper .paper-references {
      display: block;
      margin-top: 12px;
      font-size: 9px;
      line-height: 1.55;
      color: #333;
    }
    .ov.layout-paper .paper-references h2 { margin-bottom: 4px; }
    .ov.layout-paper .paper-references p {
      margin: 0 0 3px;
      padding-left: 1.8em;
      text-indent: -1.8em;
    }

    /* Mini lightbox inside preview */
    .lightbox {
      position: fixed;
      inset: 0;
      z-index: 40;
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 18px;
      background: rgba(10, 12, 16, .9);
      color: #eef0f4;
      font-family: "PingFang SC", system-ui, sans-serif;
    }
    .lightbox.open { display: flex; }
    .lightbox img {
      max-width: 92%;
      max-height: 75%;
      border-radius: 6px;
      box-shadow: 0 12px 36px rgba(0,0,0,.45);
    }
    .lbMeta {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 11px;
      color: rgba(255,255,255,.78);
    }
    .lbClose {
      height: 26px;
      padding: 0 10px;
      border: 1px solid rgba(255,255,255,.24);
      border-radius: 6px;
      background: rgba(255,255,255,.08);
      color: #fff;
      font-size: 11px;
    }
  `;

  function buildPreviewHtml(sampleMode) {
    const isPaper = sampleMode === "paper";
    const title = isPaper
      ? "面向中文科技期刊的自动排版方法研究"
      : "把时间浪费在真正喜欢的事情上";
    const siteLabel = isPaper ? "期刊排版" : "微信公众号";
    const summaryText = isPaper
      ? "针对中文科技期刊稿件在网页端阅读时层级不清、图表题注位置不统一的问题，提出一种基于内容结构的自动排版方法。"
      : "好的阅读界面不会急着把所有信息塞进屏幕，而是留出恰当的留白、行距与图片比例，让注意力慢慢落下来。";
    const imgSrc = isPaper ? PREVIEW_SVG_ARCH : PREVIEW_SVG_LANDSCAPE;
    const imgCap = isPaper ? "图 1  系统总体架构" : "统一宽度、圆角与增强后的图片观感";

    return `
      <div class="ov" data-theme="paper">
        <div class="progress"><i></i></div>
        <header class="bar">
          <div class="brand">
            <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M20.3 14.4A8.6 8.6 0 1 1 9.6 3.7a7 7 0 1 0 10.7 10.7Z" fill="currentColor"/></svg>
            <span>镜月阅读</span>
            <span class="site">${siteLabel}</span>
          </div>
          <div class="barTitle">${title}</div>
          <div class="tools">
            <button type="button" class="tool" data-act="toc" title="目录">目录</button>
            <button type="button" class="tool settingsToggle" data-act="settings" title="阅读设置">Aa</button>
            <button type="button" class="tool" data-act="close" title="关闭">×</button>
          </div>
        </header>
        <div class="stage">
          <article class="article">
            <div class="kicker"><span class="dot"></span><span>${siteLabel} · 已净化 · 1,280 字 · 约 4 分钟</span></div>
            <h1 class="title">${title}</h1>
            <div class="meta"><span class="author">莫莉姑娘</span><span class="dot">·</span><span>2026-12-09</span></div>
            <div class="paperMeta">
              <div class="paperAuthors">张三，李四</div>
              <div class="paperAffiliation">示例大学 信息科学学院，北京 100000</div>
              <div class="paperDate">2026年12月9日</div>
            </div>
            <div class="rule"></div>
            <section class="summary">
              <div class="summaryLabel">摘要</div>
              <p class="summaryText">${summaryText}</p>
            </section>
            <div class="paperKeywords"><b>关键词：</b><span>自动排版；科技期刊；图表题注；版式规范</span></div>
            <div class="content">
              <h2 id="p-sec-1">${isPaper ? "1 引言" : "一、阅读的节奏"}</h2>
              <p>${
                isPaper
                  ? "科技论文的版式不仅影响阅读体验，也影响审稿人与读者对信息层级的判断。国内期刊通常要求题名简明，作者与单位置于题名下方，正文层次标题使用阿拉伯数字连续编号。"
                  : "阅读不是把字看完，而是让注意力慢慢落下来。留一点空白，给句子呼吸，也给自己思考的间隙。长文章有了清晰的小节与行距，读起来就像一本安静的纸质书。"
              }</p>
              <p>${
                isPaper
                  ? "如图 1 所示，系统由内容提取、结构识别、版式映射与页面渲染四个阶段组成。正文中的行内代码如 <code>ACAY.sanitize()</code> 与 <a href=\"#p-sec-2\">结构映射</a> 均可独立样式化。"
                  : "当图片被统一到合适的宽度，段落之间有了呼吸感，哪怕包含 <code>Shadow DOM</code> 技术细节或 <a href=\"#p-sec-2\">延伸阅读链接</a>，页面也不会变得杂乱。"
              }</p>
              <blockquote>镜月阅读只改变呈现方式，不改变内容本身。所有提取、净化与排版都在本机完成。</blockquote>
              <h2 id="p-sec-2">${isPaper ? "2 实验与对比" : "二、图片与版式统一"}</h2>
              <figure class="acay-figure paper-figure">
                <img src="${imgSrc}" alt="${imgCap}" />
                <figcaption class="paper-caption">${imgCap}</figcaption>
              </figure>
              <div class="acay-table-wrap paper-table-wrap">
                <div class="paper-table-caption">表 1  版式参数与渲染特性对照</div>
                <table>
                  <thead><tr><th>参数</th><th>单栏 / 双栏</th><th>论文规范</th></tr></thead>
                  <tbody>
                    <tr><td>标题字体</td><td>随主题/衬线</td><td>黑体居中</td></tr>
                    <tr><td>图片策略</td><td>统一宽高与滤镜</td><td>三线表与图题</td></tr>
                  </tbody>
                </table>
              </div>
              <p>继续调整左侧滑块，你可以即时观察字号、行高、栏宽、段间距、首行缩进、两端对齐、图片缩放与自定义 CSS 的实际效果。</p>
              <section class="paper-references">
                <h2>参考文献</h2>
                <p>[1] 中国高等学校自然科学学报编排规范（修订版）[S]. 北京: 高等教育出版社, 1998.</p>
                <p>[2] GB/T 7714—2015 信息与文献 参考文献著录规则[S].</p>
              </section>
            </div>
            <div class="endmark">· 完 ·</div>
            <section class="appendix">
              <h3 class="appendixTitle">附录 · 文章信息</h3>
              <dl class="appendixFacts">
                <dt>来源</dt><dd>${siteLabel}</dd>
                <dt>作者</dt><dd>莫莉姑娘</dd>
                <dt>篇幅</dt><dd>1,280 字 · 1 张图片</dd>
                <dt>原文</dt><dd><a href="https://mp.weixin.qq.com/" target="_blank" rel="noopener noreferrer">mp.weixin.qq.com/s/9zl7sX8lXLJY...</a></dd>
              </dl>
            </section>
            <footer class="foot">
              <span>由镜月阅读净化排版</span>
              <a href="https://github.com/mcxen/acayread" target="_blank" rel="noopener noreferrer">查看原文 ↗</a>
            </footer>
          </article>
          <aside class="rail" aria-label="文章导航">
            <div class="railLabel">目录</div>
            <button type="button" class="railTitle" data-act="top">${title}</button>
            <div class="railMeta">1,280 字 · 4 分钟</div>
            <nav class="railNav">
              <a href="#p-sec-1" class="active">${isPaper ? "1 引言" : "一、阅读的节奏"}</a>
              <a href="#p-sec-2" class="lvl3">${isPaper ? "2 实验与对比" : "二、图片与版式统一"}</a>
            </nav>
            <div class="railMeter">
              <div class="railMeterTop"><span>阅读进度</span><span class="railPct">14%</span></div>
              <div class="railBar"><i></i></div>
            </div>
          </aside>
        </div>
        <div class="lightbox">
          <img src="${imgSrc}" alt="${imgCap}" />
          <div class="lbMeta">
            <span>${imgCap}</span>
            <button type="button" class="lbClose">关闭灯箱</button>
          </div>
        </div>
      </div>
    `;
  }

  function format(key, value) {
    if (key === "pageWidth") return `${value}px`;
    if (key === "imageMaxHeight") return Number(value) === 0 ? "不限" : `${value}px`;
    if (key === "lineHeight") return Number(value).toFixed(2);
    if (key === "letterSpacing") return `${Number(value).toFixed(2)}em`;
    if (key === "paragraphSpacing") return `${Number(value).toFixed(1)}em`;
    if (key === "imageScale") return `${value}%`;
    if (key === "imageRadius") return `${value}px`;
    if (key === "imageBrightness" || key === "imageContrast") return `${value}%`;
    if (key === "fontSize") return `${value}px`;
    return String(value);
  }

  function ensurePreviewShadow() {
    if (previewState.shadow) return;
    const shadow = previewViewport.attachShadow({ mode: "open" });
    let usedAdopted = false;
    try {
      if ("adoptedStyleSheets" in shadow && typeof CSSStyleSheet === "function") {
        const baseSheet = new CSSStyleSheet();
        baseSheet.replaceSync(PREVIEW_SHADOW_CSS);
        const customSheet = new CSSStyleSheet();
        shadow.adoptedStyleSheets = [baseSheet, customSheet];
        previewState.baseSheet = baseSheet;
        previewState.customSheet = customSheet;
        usedAdopted = true;
      }
    } catch (error) {
      usedAdopted = false;
    }
    if (!usedAdopted) {
      const baseStyle = document.createElement("style");
      baseStyle.textContent = PREVIEW_SHADOW_CSS;
      const customStyle = document.createElement("style");
      shadow.append(baseStyle, customStyle);
      previewState.customStyleEl = customStyle;
    }
    previewState.shadow = shadow;
    mountPreviewContent(previewState.sampleMode);

    previewViewport.addEventListener("scroll", () => {
      if (previewState.scrollRaf) return;
      previewState.scrollRaf = requestAnimationFrame(() => {
        previewState.scrollRaf = 0;
        updatePreviewScrollProgress();
      });
    }, { passive: true });
  }

  function parseHtmlFragment(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const frag = document.createDocumentFragment();
    while (doc.body.firstChild) {
      frag.appendChild(doc.body.firstChild);
    }
    return frag;
  }

  function mountPreviewContent(sampleMode) {
    const shadow = previewState.shadow;
    if (!shadow) return;
    const html = buildPreviewHtml(sampleMode);
    const frag = parseHtmlFragment(html);
    if (previewState.customStyleEl) {
      const customCss = previewState.customStyleEl.textContent || "";
      const baseStyle = document.createElement("style");
      baseStyle.textContent = PREVIEW_SHADOW_CSS;
      const customStyle = document.createElement("style");
      customStyle.setAttribute("data-custom", "true");
      customStyle.textContent = customCss;
      shadow.replaceChildren(baseStyle, customStyle, frag);
      previewState.customStyleEl = customStyle;
    } else {
      shadow.replaceChildren(frag);
    }
    const ov = shadow.querySelector(".ov");
    previewState.ov = ov;
    previewState.nodes = {
      content: ov.querySelector(".content"),
      appendix: ov.querySelector(".appendix"),
      tocBtn: ov.querySelector('[data-act="toc"]'),
      progressBar: ov.querySelector(".progress i"),
      railPct: ov.querySelector(".railPct"),
      railBar: ov.querySelector(".railBar i"),
      railLinks: Array.from(ov.querySelectorAll(".railNav a")),
      lightbox: ov.querySelector(".lightbox"),
      img: ov.querySelector(".content img")
    };

    ov.addEventListener("click", (event) => {
      const link = event.target.closest(".railNav a");
      if (link) {
        event.preventDefault();
        const id = link.getAttribute("href").slice(1);
        const target = shadow.getElementById(id);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (event.target.closest('[data-act="top"]')) {
        previewViewport.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (event.target.closest(".content img") && state.prefs && state.prefs.clickZoom) {
        previewState.nodes.lightbox.classList.add("open");
        return;
      }
      if (event.target.closest(".lbClose") || event.target === previewState.nodes.lightbox) {
        previewState.nodes.lightbox.classList.remove("open");
      }
    });
  }

  function updatePreviewScrollProgress() {
    if (!previewState.nodes) return;
    const total = previewViewport.scrollHeight - previewViewport.clientHeight;
    const ratio = total > 20 ? Math.min(1, Math.max(0, previewViewport.scrollTop / total)) : 0.14;
    const pct = `${Math.round(ratio * 100)}%`;
    const width = `${(ratio * 100).toFixed(1)}%`;
    if (previewState.nodes.progressBar) previewState.nodes.progressBar.style.width = width;
    if (previewState.nodes.railBar) previewState.nodes.railBar.style.width = width;
    if (previewState.nodes.railPct) previewState.nodes.railPct.textContent = pct;
  }

  function applyPreviewVars() {
    const prefs = state.prefs;
    const ov = previewState.ov;
    if (!prefs || !ov) return;

    const theme = ACAY.themeById(prefs.theme);
    const isPaper = prefs.layout === "paper";
    const scale = previewState.scaleMode === "actual" ? 1 : 0.78;
    const widthPct = Math.round(74 + ((prefs.pageWidth - 520) / (980 - 520)) * 26);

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
    ov.style.setProperty("--ar-width-pct", `${widthPct}%`);
    ov.style.setProperty("--ar-scale", String(scale));
    ov.style.setProperty("--ar-img-w", `${prefs.imageScale}%`);
    const maxH = prefs.imageMaxHeight
      ? `${Math.max(48, Math.round(prefs.imageMaxHeight * (scale === 1 ? 0.65 : 0.36)))}px`
      : "none";
    ov.style.setProperty("--ar-img-h", maxH);
    ov.style.setProperty("--ar-radius", `${prefs.imageRadius}px`);
    ov.style.setProperty(
      "--ar-shadow",
      prefs.imageShadow ? "0 8px 24px rgba(0, 0, 0, .15)" : "none"
    );

    const tokens = (studio.draft && studio.draft.tokens) || {};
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
    if (prefs.imageEnhance === "crisp") filters.push("contrast(1.04) saturate(1.04)");
    else if (prefs.imageEnhance === "soft") filters.push("brightness(1.03) contrast(.95) saturate(.96)");
    else if (prefs.imageEnhance === "warm") filters.push("sepia(.12) saturate(1.08)");
    else if (prefs.imageEnhance === "mono") filters.push("grayscale(1)");
    ov.style.setProperty("--ar-filter", filters.length ? filters.join(" ") : "none");

    if (previewStatsEl) {
      const mh = prefs.imageMaxHeight ? ` · 限高 ${prefs.imageMaxHeight}px` : "";
      previewStatsEl.textContent =
        `${prefs.fontSize}px · 行高 ${Number(prefs.lineHeight).toFixed(2)} · 栏宽 ${prefs.pageWidth}px · 图宽 ${prefs.imageScale}%${mh}`;
    }
  }

  function applyPreviewStructure() {
    const prefs = state.prefs;
    const ov = previewState.ov;
    const nodes = previewState.nodes;
    if (!prefs || !ov || !nodes) return;

    const isBook = prefs.layout === "book";
    const isSingle = prefs.layout === "single";
    const isPaper = prefs.layout === "paper";

    preview.classList.toggle("layout-book", isBook && prefs.showToc);
    preview.classList.toggle("layout-single", isSingle);
    preview.classList.toggle("layout-paper", isPaper);

    ov.classList.toggle("layout-book", isBook);
    ov.classList.toggle("layout-single", isSingle);
    ov.classList.toggle("layout-paper", isPaper);
    ov.classList.toggle("hide-rail", isSingle || isPaper || !prefs.showToc);

    if (nodes.content) {
      nodes.content.classList.toggle("indent", prefs.indent);
      nodes.content.classList.toggle("justify", prefs.justify);
      nodes.content.classList.toggle("no-shadow", !prefs.imageShadow);
      nodes.content.classList.toggle("click-zoom", prefs.clickZoom);
      nodes.content.classList.toggle("hide-images", !prefs.showImages);
    }
    if (nodes.appendix) nodes.appendix.hidden = !prefs.showAppendix;
    if (nodes.tocBtn) {
      nodes.tocBtn.classList.toggle("is-hidden", !prefs.showToc || isPaper);
    }
    if (previewThemeEl) {
      previewThemeEl.textContent = studio.draft
        ? `定制 · ${studio.draft.name}`
        : ACAY.themeById(prefs.theme).name;
    }
    if (previewLayoutTag) {
      previewLayoutTag.textContent = LAYOUT_LABELS[prefs.layout] || "双栏";
    }
  }

  function applyPreviewCssNow() {
    const rawCss = studio.draft ? studio.draft.css : "";
    const css = rawCss ? ACAY.sanitizeThemeCss(rawCss) : "";
    if (css === previewState.lastCss) return;
    previewState.lastCss = css;
    if (previewState.customSheet) previewState.customSheet.replaceSync(css);
    else if (previewState.customStyleEl) previewState.customStyleEl.textContent = css;
  }

  function schedulePreview(opts) {
    const flags = opts || { vars: true, structure: true, css: false };
    if (flags.vars) previewState.dirtyVars = true;
    if (flags.structure) previewState.dirtyStructure = true;
    if (flags.css) previewState.dirtyCss = true;
    if (previewState.rafId) return;
    previewState.rafId = requestAnimationFrame(() => {
      previewState.rafId = 0;
      ensurePreviewShadow();
      if (previewState.dirtyStructure) {
        previewState.dirtyStructure = false;
        applyPreviewStructure();
      }
      if (previewState.dirtyVars) {
        previewState.dirtyVars = false;
        applyPreviewVars();
      }
      if (previewState.dirtyCss) {
        previewState.dirtyCss = false;
        applyPreviewCssNow();
      }
    });
  }

  function applyPreviewImmediate() {
    ensurePreviewShadow();
    applyPreviewStructure();
    applyPreviewVars();
    applyPreviewCssNow();
  }

  function renderThemes() {
    themeGrid.innerHTML = "";
    ui.themeButtons.clear();
    const frag = document.createDocumentFragment();
    ACAY.THEMES.forEach((theme) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "themeCard";
      button.dataset.theme = theme.id;
      button.style.setProperty("--swatch", theme.bg);
      const swatch = document.createElement("i");
      const label = document.createElement("span");
      label.textContent = theme.name;
      button.append(swatch, label);
      button.addEventListener("click", () => setPref("theme", theme.id));
      ui.themeButtons.set(theme.id, button);
      frag.appendChild(button);
    });
    themeGrid.appendChild(frag);
  }

  function indexControls() {
    document.querySelectorAll("[data-pref]").forEach((input) => {
      ui.prefInputs.set(input.dataset.pref, input);
    });
    Object.entries({
      fontSize: document.getElementById("fontSizeOut"),
      lineHeight: document.getElementById("lineHeightOut"),
      pageWidth: document.getElementById("pageWidthOut"),
      paragraphSpacing: document.getElementById("paragraphSpacingOut"),
      letterSpacing: document.getElementById("letterSpacingOut"),
      imageScale: document.getElementById("imageScaleOut"),
      imageMaxHeight: document.getElementById("imageMaxHeightOut"),
      imageRadius: document.getElementById("imageRadiusOut"),
      imageBrightness: document.getElementById("imageBrightnessOut"),
      imageContrast: document.getElementById("imageContrastOut")
    }).forEach(([key, node]) => {
      if (node) ui.outputs.set(key, node);
    });
    presetGrid.querySelectorAll("button[data-preset]").forEach((btn) => {
      ui.presetButtons.set(btn.dataset.preset, btn);
    });
    layoutSeg.querySelectorAll("button[data-layout]").forEach((btn) => {
      ui.layoutButtons.set(btn.dataset.layout, btn);
    });
    document.querySelectorAll("#previewSampleSeg button").forEach((btn) => {
      ui.sampleButtons.set(btn.dataset.previewSample, btn);
    });
    document.querySelectorAll("#previewScaleSeg button").forEach((btn) => {
      ui.scaleButtons.set(btn.dataset.previewScale, btn);
    });
  }

  function syncThemeState() {
    ui.themeButtons.forEach((button, id) => {
      button.classList.toggle("active", id === state.prefs.theme);
    });
    ui.presetButtons.forEach((button, preset) => {
      button.classList.toggle("active", preset === state.prefs.imageEnhance);
    });
    ui.layoutButtons.forEach((button, layout) => {
      button.classList.toggle("active", layout === state.prefs.layout);
    });
    if (previewThemeEl) {
      previewThemeEl.textContent = studio.draft
        ? `定制 · ${studio.draft.name}`
        : ACAY.themeById(state.prefs.theme).name;
    }
    if (previewLayoutTag) {
      previewLayoutTag.textContent = LAYOUT_LABELS[state.prefs.layout] || "双栏";
    }
  }

  function syncInputs() {
    ui.prefInputs.forEach((input, key) => {
      const value = state.prefs[key];
      if (input.type === "checkbox") input.checked = Boolean(value);
      else input.value = value;
      const out = ui.outputs.get(key);
      if (out) out.textContent = format(key, value);
    });
    syncThemeState();
  }

  function syncSinglePref(key, fromSlider) {
    const value = state.prefs[key];
    const out = ui.outputs.get(key);
    if (out) out.textContent = format(key, value);
    if (!fromSlider) {
      const input = ui.prefInputs.get(key);
      if (input) {
        if (input.type === "checkbox") input.checked = Boolean(value);
        else input.value = value;
      }
    }
    if (key === "theme" || key === "imageEnhance" || key === "layout") {
      syncThemeState();
    }
  }

  function syncSampleSeg() {
    ui.sampleButtons.forEach((btn, mode) => {
      btn.classList.toggle("active", mode === previewState.sampleMode);
    });
  }

  function syncScaleSeg() {
    ui.scaleButtons.forEach((btn, mode) => {
      btn.classList.toggle("active", mode === previewState.scaleMode);
    });
  }

  function setPref(key, value, options) {
    const opts = options || {};
    state.prefs = ACAY.normalizePrefs(
      Object.assign({}, state.prefs, { [key]: value })
    );

    if (key === "layout" && !previewState.sampleLocked) {
      const targetSample = state.prefs.layout === "paper" ? "paper" : "article";
      if (targetSample !== previewState.sampleMode) {
        previewState.sampleMode = targetSample;
        syncSampleSeg();
        mountPreviewContent(targetSample);
      }
    }

    syncSinglePref(key, Boolean(opts.fromSlider));

    if (opts.fromSlider) {
      if (previewState.ov) {
        previewState.ov.classList.add("is-sliding");
        clearTimeout(previewState.slideTimer);
        previewState.slideTimer = setTimeout(() => {
          if (previewState.ov) previewState.ov.classList.remove("is-sliding");
        }, 160);
      }
      schedulePreview({ vars: true, structure: false, css: false });
    } else {
      schedulePreview({ vars: true, structure: true, css: false });
    }

    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => {
      ACAY.writePrefs({ [key]: state.prefs[key] });
    }, 180);
  }

  const TOKEN_META = [
    { key: "bg", label: "背景" },
    { key: "fg", label: "正文" },
    { key: "muted", label: "次要" },
    { key: "line", label: "线条" },
    { key: "card", label: "卡片" },
    { key: "accent", label: "强调" }
  ];

  function buildAiPrompt() {
    const schema = `{
  "name": "主题名称",
  "version": 1,
  "tokens": {
    "bg": "#fbfaf6",
    "fg": "#23262b",
    "muted": "#7a7f88",
    "line": "#e6e2d9",
    "card": "#f3f0e8",
    "accent": "#8a6d3b",
    "fontBody": "\\"PingFang SC\\", \\"Microsoft YaHei\\", sans-serif",
    "fontTitle": "\\"Songti SC\\", Georgia, serif"
  },
  "css": ".title { letter-spacing: -.02em; }"
}`;
    studio.schema = schema;
    studio.prompt = `你是 AcayRead 镜月阅读的主题设计师。请为中文长阅读设计一个可直接导入的界面主题。

只输出一个 JSON 对象，不要 Markdown 代码围栏，不要解释。格式必须是：
${schema}

设计目标：
- 适合长时间阅读中文文章，重视留白、层级和图片观感。
- 同时设计浅色或深色主题均可，但颜色对比度要足够。
- tokens 只使用上面这 8 个键。
- css 只能写阅读器 Shadow DOM 内部的样式。

可用的稳定选择器：
.ov 阅读器根节点
.bar 顶部工具栏
.brand 品牌
.tool 工具按钮
.stage 阅读舞台
.article 文章容器
.title 文章标题
.meta 作者/时间
.summary 摘要卡片
.content 正文
.content p 段落
.content h2 / h3 小节标题
.content img 图片
.content blockquote 引用
.rail 右侧目录
.railTitle 目录标题
.railNav a 目录链接
.drawer 设置抽屉
.btn 按钮
.toast 提示
.lightbox 图片灯箱

可用 CSS 变量：
--ar-bg --ar-fg --ar-muted --ar-line --ar-card --ar-accent --ar-font --ar-title-font
--ar-size --ar-lh --ar-ls --ar-para --ar-width --ar-img-w --ar-img-h --ar-radius --ar-filter

限制：
- 不要使用 @import、@font-face、外链 url()、JavaScript、expression。
- 字体只使用系统字体栈。
- CSS 不超过 30000 字符。
- 不要隐藏 .tool[data-act="close"] 或 .tool[data-act="settings"]。
- 输出必须是合法 JSON，字符串中的引号要正确转义。`;
    const promptEl = document.getElementById("aiPrompt");
    if (promptEl) promptEl.value = studio.prompt;
  }

  function renderTokenGrid(tokens) {
    const grid = document.getElementById("tokenGrid");
    if (!grid) return;
    grid.innerHTML = "";
    const frag = document.createDocumentFragment();
    TOKEN_META.forEach(({ key, label }) => {
      const value = (tokens && tokens[key]) || "";
      const wrapper = document.createElement("label");
      wrapper.className = "token";

      const swatch = document.createElement("input");
      swatch.type = "color";
      swatch.dataset.tokenColor = key;
      swatch.value = /^#[0-9a-f]{6}$/i.test(value) ? value : "#ffffff";

      const text = document.createElement("input");
      text.type = "text";
      text.className = "tokenText";
      text.dataset.token = key;
      text.placeholder = "#rrggbb";
      text.value = value;

      const caption = document.createElement("span");
      caption.className = "tokenLabel";
      caption.textContent = label;

      swatch.addEventListener("input", () => {
        text.value = swatch.value;
        updateDraftFromEditor(false);
      });
      text.addEventListener("input", () => {
        if (/^#[0-9a-f]{6}$/i.test(text.value)) swatch.value = text.value;
        updateDraftFromEditor(false);
      });
      wrapper.append(swatch, text, caption);
      frag.appendChild(wrapper);
    });
    grid.appendChild(frag);
  }

  function readTokens() {
    const tokens = {};
    document.querySelectorAll("#tokenGrid .tokenText").forEach((input) => {
      const value = input.value.trim();
      if (value) tokens[input.dataset.token] = value;
    });
    return tokens;
  }

  function updateCssCount() {
    const cssEl = document.getElementById("themeCss");
    const count = document.getElementById("cssCount");
    if (cssEl && count) count.textContent = `${cssEl.value.length} / 30000`;
  }

  function collectEditor(sanitizeInput) {
    const nameEl = document.getElementById("themeName");
    const cssEl = document.getElementById("themeCss");
    const raw = {
      name: (nameEl ? nameEl.value.trim() : "") || "我的定制主题",
      tokens: Object.assign({}, readTokens(), {
        fontBody: document.getElementById("fontBody").value.trim(),
        fontTitle: document.getElementById("fontTitle").value.trim()
      }),
      css: cssEl ? cssEl.value : "",
      updatedAt: Date.now()
    };
    if (sanitizeInput === false) {
      return {
        name: raw.name,
        version: 1,
        tokens: raw.tokens,
        css: raw.css,
        updatedAt: raw.updatedAt
      };
    }
    const theme = ACAY.normalizeTheme(raw);
    if (theme && cssEl && theme.css !== cssEl.value.trim()) {
      cssEl.value = theme.css;
      updateCssCount();
      setStudioStatus("已自动移除不安全的 CSS 规则");
    }
    if (theme && nameEl) nameEl.value = theme.name;
    return theme;
  }

  function updateDraftFromEditor(isCssInput) {
    if (isCssInput) {
      studio.draft = collectEditor(false);
      setStudioStatus("未保存的修改");
      schedulePreview({ vars: true, structure: true, css: false });
      clearTimeout(previewState.cssTimer);
      previewState.cssTimer = setTimeout(() => {
        const theme = collectEditor(true);
        studio.draft = theme;
        schedulePreview({ vars: true, structure: true, css: true });
      }, 60);
      return;
    }
    const theme = collectEditor(true);
    studio.draft = theme;
    if (theme) {
      schedulePreview({ vars: true, structure: true, css: true });
      setStudioStatus("未保存的修改");
    }
  }

  function setStudioStatus(text, tone) {
    const el = document.getElementById("draftStatus");
    if (!el) return;
    el.textContent = text;
    el.style.color = tone === "error" ? "#b34b45" : "";
  }

  function setImportStatus(text, tone) {
    const el = document.getElementById("importStatus");
    if (!el) return;
    el.textContent = text || "";
    el.style.color = tone === "error" ? "#b34b45" : "";
  }

  function loadThemeIntoEditor(theme, status) {
    if (!theme) return;
    studio.draft = theme;
    const nameEl = document.getElementById("themeName");
    if (nameEl) nameEl.value = theme.name || "";
    document.getElementById("fontBody").value = (theme.tokens && theme.tokens.fontBody) || "";
    document.getElementById("fontTitle").value = (theme.tokens && theme.tokens.fontTitle) || "";
    const cssEl = document.getElementById("themeCss");
    cssEl.value = theme.css || "";
    updateCssCount();
    document.querySelectorAll("#tokenGrid .tokenText").forEach((input) => {
      const value = (theme.tokens && theme.tokens[input.dataset.token]) || "";
      input.value = value;
      const swatch = input.parentElement.querySelector('input[type="color"]');
      if (swatch && /^#[0-9a-f]{6}$/i.test(value)) swatch.value = value;
    });
    schedulePreview({ vars: true, structure: true, css: true });
    setStudioStatus(status || "已载入 · 未保存");
  }

  function renderLibrary() {
    const list = document.getElementById("themeLibrary");
    const count = document.getElementById("libraryCount");
    if (!list) return;
    if (count) count.textContent = String(studio.library.length);
    list.innerHTML = "";
    if (!studio.library.length) {
      const empty = document.createElement("div");
      empty.className = "libraryEmpty";
      empty.textContent = "还没有保存的主题。应用一次主题后会自动出现在这里。";
      list.appendChild(empty);
      return;
    }
    const frag = document.createDocumentFragment();
    studio.library.forEach((theme) => {
      const item = document.createElement("div");
      item.className = "libraryItem";
      const info = document.createElement("div");
      info.className = "libraryInfo";
      const name = document.createElement("b");
      name.textContent = theme.name;
      const meta = document.createElement("small");
      const date = new Date(theme.updatedAt || Date.now()).toLocaleDateString("zh-CN");
      const active = studio.active && studio.active.name === theme.name;
      meta.textContent = `${date} · ${theme.css ? `${theme.css.length} 字符 CSS` : "仅 tokens"}${active ? " · 当前生效" : ""}`;
      info.append(name, meta);

      const actions = document.createElement("div");
      actions.className = "libraryActions";
      const apply = document.createElement("button");
      apply.textContent = "应用";
      apply.addEventListener("click", async () => {
        await ACAY.writeActiveTheme(theme);
        studio.active = theme;
        loadThemeIntoEditor(theme, "已应用");
        renderLibrary();
      });
      const exportButton = document.createElement("button");
      exportButton.textContent = "导出";
      exportButton.addEventListener("click", () => exportTheme(theme));
      const remove = document.createElement("button");
      remove.className = "danger";
      remove.textContent = "删除";
      remove.addEventListener("click", async () => {
        if (!window.confirm(`删除主题「${theme.name}」？`)) return;
        studio.library = await ACAY.deleteThemeFromLibrary(theme.name);
        if (studio.active && studio.active.name === theme.name) {
          studio.active = null;
          studio.draft = null;
          schedulePreview({ vars: true, structure: true, css: true });
        }
        renderLibrary();
      });
      actions.append(apply, exportButton, remove);
      item.append(info, actions);
      frag.appendChild(item);
    });
    list.appendChild(frag);
  }

  function stripCodeFences(text) {
    return String(text || "")
      .trim()
      .replace(/^```[a-zA-Z0-9]*\s*\n?/, "")
      .replace(/\n?```\s*$/, "")
      .trim();
  }

  function parseThemeText(text, filename) {
    const raw = stripCodeFences(text);
    if (!raw) throw new Error("内容为空");
    if (raw.length > 32768) throw new Error("主题文件超过 32 KB");
    if (/<script|<iframe|javascript\s*:/i.test(raw)) {
      throw new Error("检测到脚本内容，已拒绝导入");
    }
    let theme = null;
    if (raw.startsWith("{")) {
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (error) {
        throw new Error("JSON 解析失败，请检查引号与逗号");
      }
      theme = ACAY.normalizeTheme(parsed);
      if (!theme) throw new Error("JSON 中没有可用的 tokens 或 css");
    } else {
      const name = (filename || "AI 定制主题")
        .replace(/\.[^.]+$/, "")
        .slice(0, 60) || "AI 定制主题";
      theme = ACAY.normalizeTheme({ name, tokens: {}, css: raw, updatedAt: Date.now() });
      if (!theme) throw new Error("没有识别到有效的 CSS");
    }
    return theme;
  }

  function readThemeFile(file) {
    if (!file) return;
    if (file.size > 32768) {
      setImportStatus("文件超过 32 KB，请精简后再导入", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const theme = parseThemeText(String(reader.result || ""), file.name);
        loadThemeIntoEditor(theme);
        setImportStatus(`已载入「${theme.name}」，确认后点击“应用并保存”`);
      } catch (error) {
        setImportStatus(error.message, "error");
      }
    };
    reader.onerror = () => setImportStatus("读取文件失败", "error");
    reader.readAsText(file);
  }

  function exportTheme(theme) {
    if (!theme) return;
    const payload = {
      name: theme.name,
      version: 1,
      tokens: theme.tokens,
      css: theme.css
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${theme.name.replace(/[\\/:*?"<>|]/g, " ").trim() || "acayread-theme"}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function copyText(text, message) {
    try {
      await navigator.clipboard.writeText(text);
      setImportStatus(message || "已复制");
    } catch (error) {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.cssText = "position:fixed;left:-9999px;top:0;";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
      setImportStatus(message || "已复制");
    }
  }

  async function saveEditorTheme() {
    const theme = collectEditor(true);
    if (!theme) {
      setStudioStatus("请先填写主题名称或 CSS", "error");
      return null;
    }
    studio.draft = theme;
    studio.active = theme;
    await ACAY.saveThemeToLibrary(theme);
    studio.library = await ACAY.readThemeLibrary();
    loadThemeIntoEditor(theme, "已应用并保存");
    renderLibrary();
    return theme;
  }

  async function openFullPreviewWindow() {
    const theme = collectEditor(true);
    await ACAY.writePreviewTheme(theme || studio.active);
    chrome.tabs.create({
      url: chrome.runtime.getURL("src/preview.html")
    });
  }

  function bindStudio() {
    document.getElementById("copyPrompt").addEventListener("click", () => {
      copyText(studio.prompt, "AI 提示词已复制");
    });
    document.getElementById("copySchema").addEventListener("click", () => {
      copyText(studio.schema, "主题格式已复制");
    });
    document.getElementById("chooseThemeFile").addEventListener("click", () => {
      document.getElementById("themeFile").click();
    });
    document.getElementById("themeFile").addEventListener("change", (event) => {
      readThemeFile(event.target.files && event.target.files[0]);
      event.target.value = "";
    });

    const drop = document.getElementById("themeDrop");
    drop.addEventListener("dragover", (event) => {
      event.preventDefault();
      drop.classList.add("drag");
    });
    drop.addEventListener("dragleave", () => drop.classList.remove("drag"));
    drop.addEventListener("drop", (event) => {
      event.preventDefault();
      drop.classList.remove("drag");
      readThemeFile(event.dataTransfer.files && event.dataTransfer.files[0]);
    });

    document.getElementById("parseTheme").addEventListener("click", () => {
      try {
        const theme = parseThemeText(
          document.getElementById("themePaste").value,
          "AI 定制主题"
        );
        loadThemeIntoEditor(theme);
        setImportStatus(`已载入「${theme.name}」，确认后点击“应用并保存”`);
      } catch (error) {
        setImportStatus(error.message || "解析失败", "error");
      }
    });

    document.getElementById("applyTheme").addEventListener("click", saveEditorTheme);
    document.getElementById("saveThemeAs").addEventListener("click", saveEditorTheme);
    document.getElementById("disableTheme").addEventListener("click", async () => {
      await ACAY.writeActiveTheme(null);
      studio.active = null;
      studio.draft = null;
      setStudioStatus("已关闭定制主题，恢复内置主题");
      schedulePreview({ vars: true, structure: true, css: true });
      renderLibrary();
    });
    document.getElementById("exportTheme").addEventListener("click", () => {
      exportTheme(collectEditor(true) || studio.draft);
    });
    document.getElementById("openThemePreview").addEventListener("click", openFullPreviewWindow);
    const previewOpenFull = document.getElementById("previewOpenFull");
    if (previewOpenFull) previewOpenFull.addEventListener("click", openFullPreviewWindow);

    ["themeName", "fontBody", "fontTitle"].forEach((id) => {
      document.getElementById(id).addEventListener("input", () => {
        updateDraftFromEditor(false);
      });
    });
    document.getElementById("themeCss").addEventListener("input", () => {
      updateCssCount();
      updateDraftFromEditor(true);
    });
  }

  async function initStudio() {
    buildAiPrompt();
    renderTokenGrid({});
    const [active, library] = await Promise.all([
      ACAY.readActiveTheme(),
      ACAY.readThemeLibrary()
    ]);
    studio.active = active;
    studio.library = library;
    if (active) {
      loadThemeIntoEditor(active, "当前生效");
    } else {
      document.getElementById("fontBody").value = "";
      document.getElementById("fontTitle").value = "";
      updateCssCount();
      setStudioStatus("尚未启用定制主题");
    }
    renderLibrary();
    bindStudio();
  }

  function bind() {
    const settingsContainer = document.querySelector(".settings");
    settingsContainer.addEventListener("input", (event) => {
      const input = event.target.closest('input[type="range"][data-pref]');
      if (!input) return;
      setPref(input.dataset.pref, Number(input.value), { fromSlider: true });
    });

    settingsContainer.addEventListener("change", (event) => {
      const input = event.target.closest("[data-pref]");
      if (!input || input.type === "range") return;
      const key = input.dataset.pref;
      const value = input.type === "checkbox" ? input.checked : input.value;
      setPref(key, value);
    });

    document.querySelectorAll("[data-font-step]").forEach((button) => {
      button.addEventListener("click", () => {
        const delta = Number(button.dataset.fontStep) || 0;
        setPref("fontSize", state.prefs.fontSize + delta);
      });
    });

    presetGrid.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-preset]");
      if (!button) return;
      setPref("imageEnhance", button.dataset.preset);
    });

    document.getElementById("resetAll").addEventListener("click", () => {
      state.prefs = ACAY.normalizePrefs(ACAY.DEFAULTS);
      ACAY.writePrefs(ACAY.DEFAULTS);
      if (!previewState.sampleLocked && previewState.sampleMode !== "article") {
        previewState.sampleMode = "article";
        syncSampleSeg();
        mountPreviewContent("article");
      }
      syncInputs();
      schedulePreview({ vars: true, structure: true, css: false });
    });

    layoutSeg.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-layout]");
      if (!button) return;
      setPref("layout", button.dataset.layout);
    });

    const sampleSeg = document.getElementById("previewSampleSeg");
    if (sampleSeg) {
      sampleSeg.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-preview-sample]");
        if (!button) return;
        const mode = button.dataset.previewSample;
        previewState.sampleLocked = true;
        if (mode !== previewState.sampleMode) {
          previewState.sampleMode = mode;
          syncSampleSeg();
          mountPreviewContent(mode);
          applyPreviewImmediate();
        }
      });
    }

    const scaleSeg = document.getElementById("previewScaleSeg");
    if (scaleSeg) {
      scaleSeg.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-preview-scale]");
        if (!button) return;
        const mode = button.dataset.previewScale;
        if (mode !== previewState.scaleMode) {
          previewState.scaleMode = mode;
          syncScaleSeg();
          schedulePreview({ vars: true, structure: false, css: false });
        }
      });
    }

    document.getElementById("openStore").addEventListener("click", () => {
      chrome.tabs.create({
        url: "https://chromewebstore.google.com/detail/acayread"
      });
    });

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            navLinks.forEach((link) => {
              link.classList.toggle(
                "active",
                link.getAttribute("href") === `#${entry.target.id}`
              );
            });
          });
        },
        { rootMargin: "-20% 0px -70% 0px" }
      );
      document.querySelectorAll(".panel[id]").forEach((panel) => observer.observe(panel));
    }
  }

  function setAiStatus(text, tone) {
    const el = document.getElementById("aiStatus");
    if (!el) return;
    el.textContent = text || "";
    el.style.color = tone === "error" ? "#b34b45" : "";
  }

  function readAiForm() {
    return ACAY.normalizeAiConfig({
      enabled: document.getElementById("aiEnabled").checked,
      auto: document.getElementById("aiAuto").checked,
      endpoint: document.getElementById("aiEndpoint").value,
      model: document.getElementById("aiModel").value,
      apiKey: document.getElementById("aiKey").value
    });
  }

  function fillAiForm(config) {
    document.getElementById("aiEnabled").checked = Boolean(config.enabled);
    document.getElementById("aiAuto").checked = config.auto !== false;
    document.getElementById("aiEndpoint").value = config.endpoint;
    document.getElementById("aiModel").value = config.model;
    document.getElementById("aiKey").value = config.apiKey || "";
  }

  async function requestAiPermission(config) {
    const origin = ACAY.aiEndpointOrigin(config.endpoint);
    if (!origin || !chrome.permissions) return false;
    try {
      return await chrome.permissions.request({ origins: [origin] });
    } catch (error) {
      return false;
    }
  }

  async function saveAiConfig() {
    let config = readAiForm();
    if (config.enabled || config.apiKey) {
      const granted = await requestAiPermission(config);
      if (!granted) {
        config.enabled = false;
        setAiStatus("未授权 API 域名，AI 目录已保持关闭", "error");
      }
    }
    ai.config = await ACAY.writeAiConfig(config);
    fillAiForm(ai.config);
    setAiStatus(
      ai.config.enabled
        ? `已保存，打开文章后${ai.config.auto ? "会自动" : "可手动"}生成 AI 目录`
        : "已保存。AI 目录当前关闭，本地目录仍然可用"
    );
  }

  async function testAiConnection() {
    const config = readAiForm();
    const granted = await requestAiPermission(config);
    if (!granted) {
      setAiStatus("未授权 API 域名，无法测试", "error");
      return;
    }
    await ACAY.writeAiConfig(config);
    ai.config = config;
    setAiStatus("正在连接…");
    try {
      const result = await chrome.runtime.sendMessage({ type: "ACAYREAD_AI_TEST" });
      if (result && result.ok) {
        setAiStatus(`连接成功 · ${result.model || config.model} · ${result.reply || ""}`);
      } else {
        const error = result && result.error;
        const map = {
          permission: "未授权 API 域名",
          timeout: "连接超时",
          network: "网络请求失败",
          "empty-response": "接口返回为空",
          "invalid-json": "接口返回的不是合法 JSON"
        };
        setAiStatus(map[error] || `连接失败${result && result.status ? ` · HTTP ${result.status}` : ""}`, "error");
      }
    } catch (error) {
      setAiStatus("无法连接后台服务", "error");
    }
  }

  async function initAi() {
    ai.config = await ACAY.readAiConfig();
    fillAiForm(ai.config);
    document.getElementById("aiSave").addEventListener("click", saveAiConfig);
    document.getElementById("aiTest").addEventListener("click", testAiConnection);
    document.getElementById("aiClearKey").addEventListener("click", async () => {
      document.getElementById("aiKey").value = "";
      const config = readAiForm();
      ai.config = await ACAY.writeAiConfig(config);
      setAiStatus("已清除 API Key");
    });
    if (!ai.config.enabled) {
      setAiStatus("AI 目录未启用，本地目录不受影响");
    }
  }

  function siteStatusText(rule) {
    const bits = [];
    if (rule.remember) bits.push("已记住版式");
    if (rule.autoOpen) bits.push("自动进入");
    return bits.length ? bits.join(" · ") : "未启用";
  }

  function showSiteNotice(text, warn) {
    const node = document.getElementById("siteNotice");
    if (!node) return;
    node.hidden = !text;
    node.textContent = text || "";
    node.classList.toggle("warn", Boolean(warn));
  }

  function renderSites() {
    const list = document.getElementById("siteList");
    const empty = document.getElementById("siteEmpty");
    if (!list) return;
    const hosts = Object.keys(sites.rules).sort();
    list.innerHTML = "";
    empty.hidden = hosts.length > 0;
    const frag = document.createDocumentFragment();
    hosts.forEach((host) => {
      const rule = sites.rules[host];
      const row = document.createElement("div");
      row.className = "siteRow";
      row.dataset.host = host;
      row.innerHTML = `
        <div class="siteInfo"><b></b><small></small></div>
        <div class="siteActions">
          <label class="siteSwitch"><span>记住</span><span class="switch"><input type="checkbox" data-site-remember></span></label>
          <label class="siteSwitch"><span>自动</span><span class="switch"><input type="checkbox" data-site-auto></span></label>
          <button class="btn" type="button" data-site-remove>移除</button>
        </div>`;
      row.querySelector("b").textContent = host;
      row.querySelector("small").textContent = siteStatusText(rule);
      row.querySelector("[data-site-remember]").checked = rule.remember;
      row.querySelector("[data-site-auto]").checked = rule.autoOpen;
      frag.appendChild(row);
    });
    list.appendChild(frag);
  }

  async function updateSite(host, patch) {
    const existing =
      sites.rules[host] ||
      ACAY.normalizeSiteRule({
        host,
        remember: false,
        autoOpen: false,
        prefs: state.prefs
      });
    if (patch.autoOpen === true) {
      let granted = false;
      try {
        granted = await chrome.permissions.request({
          origins: ACAY.siteOrigins(host)
        });
      } catch (error) {
        granted = false;
      }
      if (!granted) {
        showSiteNotice(`未授权 ${host}，自动进入没有开启。`, true);
        renderSites();
        return;
      }
    }
    const next = ACAY.normalizeSiteRule({
      host,
      remember:
        patch.autoOpen === true
          ? true
          : patch.remember !== undefined
            ? patch.remember
            : existing.remember,
      autoOpen:
        patch.autoOpen !== undefined ? patch.autoOpen : existing.autoOpen,
      prefs: existing.prefs || state.prefs,
      updatedAt: Date.now()
    });
    if (!next.remember && !next.autoOpen) delete sites.rules[host];
    else sites.rules[host] = next;
    await ACAY.writeSiteRules(sites.rules);
    renderSites();
    showSiteNotice(
      next.autoOpen
        ? `${host} 将在文章加载完成后自动进入阅读模式。`
        : `${host} 的站点记忆已更新。`
    );
  }

  function bindSites() {
    const list = document.getElementById("siteList");
    if (!list) return;
    list.addEventListener("change", (event) => {
      const row = event.target.closest(".siteRow");
      if (!row) return;
      if (event.target.matches("[data-site-auto]")) {
        updateSite(row.dataset.host, { autoOpen: event.target.checked });
      } else if (event.target.matches("[data-site-remember]")) {
        updateSite(row.dataset.host, { remember: event.target.checked });
      }
    });
    list.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-site-remove]");
      if (!button) return;
      const row = button.closest(".siteRow");
      delete sites.rules[row.dataset.host];
      await ACAY.writeSiteRules(sites.rules);
      renderSites();
      showSiteNotice(`已移除 ${row.dataset.host} 的站点记忆。`);
    });
  }

  async function initSites() {
    sites.rules = await ACAY.readSiteRules();
    const requested = (
      new URLSearchParams(location.search).get("site") || ""
    ).toLowerCase();
    if (requested && !sites.rules[requested]) {
      sites.rules[requested] = ACAY.normalizeSiteRule({
        host: requested,
        remember: false,
        autoOpen: false,
        prefs: state.prefs
      });
      sites.pending = requested;
      showSiteNotice(
        `尚未授权 ${requested}。打开“自动”开关即可在浏览器弹窗中授权。`
      );
    }
    renderSites();
    bindSites();
    if (requested) {
      const panel = document.getElementById("sites");
      panel.scrollIntoView({ behavior: "smooth", block: "start" });
      navLinks.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === "#sites");
      });
    }
  }

  async function init() {
    state.prefs = await ACAY.readPrefs();
    renderThemes();
    indexControls();
    previewState.sampleMode = state.prefs.layout === "paper" ? "paper" : "article";
    syncSampleSeg();
    syncScaleSeg();
    syncInputs();
    applyPreviewImmediate();
    bind();
    document.getElementById("version").textContent = `v${ACAY.VERSION}`;
    document.getElementById("sideVersion").textContent = `v${ACAY.VERSION} · 本地处理`;
    await Promise.allSettled([initAi(), initSites(), initStudio()]);
    applyPreviewImmediate();
  }

  init().catch((error) => {
    console.warn("[AcayRead] options failed", error);
  });
})();
