(function () {
  const ACAY = window.ACAY;
  const preview = document.getElementById("preview");
  const themeGrid = document.getElementById("themeGrid");
  const presetGrid = document.getElementById("presetGrid");
  const navLinks = Array.from(document.querySelectorAll("#nav a"));

  const state = {
    prefs: null,
    saveTimer: 0
  };

  const studio = {
    active: null,
    library: [],
    draft: null,
    prompt: ""
  };

  const ai = {
    config: null
  };

  const sites = {
    rules: {},
    pending: ""
  };

  const outputs = {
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
  };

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

  function renderThemes() {
    themeGrid.innerHTML = "";
    ACAY.THEMES.forEach((theme) => {
      const button = document.createElement("button");
      button.className = "themeCard";
      button.dataset.theme = theme.id;
      button.style.setProperty("--swatch", theme.bg);
      button.innerHTML = `<i></i><span>${theme.name}</span>`;
      button.addEventListener("click", () => setPref("theme", theme.id));
      themeGrid.appendChild(button);
    });
  }

  function syncThemeState() {
    themeGrid.querySelectorAll(".themeCard").forEach((button) => {
      button.classList.toggle("active", button.dataset.theme === state.prefs.theme);
    });
    presetGrid.querySelectorAll("button").forEach((button) => {
      button.classList.toggle("active", button.dataset.preset === state.prefs.imageEnhance);
    });
    document.getElementById("previewTheme").textContent = ACAY.themeById(
      state.prefs.theme
    ).name;
    document.querySelectorAll("#layoutSeg button").forEach((button) => {
      button.classList.toggle("active", button.dataset.layout === state.prefs.layout);
    });
  }

  function applyPreview() {
    const prefs = state.prefs;
    const theme = ACAY.themeById(prefs.theme);
    preview.classList.toggle(
      "layout-book",
      prefs.layout === "book" && prefs.showToc
    );
    preview.classList.toggle("layout-paper", prefs.layout === "paper");
    preview.style.setProperty("--p-bg", theme.bg);
    preview.style.setProperty("--p-fg", theme.fg);
    preview.style.setProperty("--p-muted", theme.muted);
    preview.style.setProperty("--p-line", theme.line);
    preview.style.setProperty("--p-accent", theme.accent);
    preview.style.setProperty("--p-size", `${prefs.fontSize}px`);
    preview.style.setProperty("--p-lh", String(prefs.lineHeight));
    preview.style.setProperty("--p-ls", `${prefs.letterSpacing}em`);
    preview.style.setProperty("--p-para", `${prefs.paragraphSpacing}em`);
    preview.style.setProperty("--p-font", ACAY.FONT_STACKS[prefs.fontFamily]);
    preview.style.setProperty("--p-radius", `${prefs.imageRadius}px`);
    preview.style.setProperty("--p-img-w", `${prefs.imageScale}%`);
    const body = preview.querySelector(".previewBody");
    body.classList.toggle("indent", prefs.indent);
    body.classList.toggle("justify", prefs.justify);
    const image = preview.querySelector(".previewImage");
    image.style.display = prefs.showImages ? "" : "none";
    image.style.maxHeight = prefs.imageMaxHeight ? `${prefs.imageMaxHeight}px` : "none";
    image.style.boxShadow = prefs.imageShadow
      ? "0 10px 30px rgba(0,0,0,.16)"
      : "none";

    const filters = [];
    if (prefs.imageBrightness !== 100) filters.push(`brightness(${prefs.imageBrightness}%)`);
    if (prefs.imageContrast !== 100) filters.push(`contrast(${prefs.imageContrast}%)`);
    if (prefs.imageEnhance === "crisp") filters.push("contrast(1.04) saturate(1.04)");
    else if (prefs.imageEnhance === "soft") filters.push("brightness(1.03) contrast(.95) saturate(.96)");
    else if (prefs.imageEnhance === "warm") filters.push("sepia(.12) saturate(1.08)");
    else if (prefs.imageEnhance === "mono") filters.push("grayscale(1)");
    image.style.filter = filters.length ? filters.join(" ") : "none";
    applyStudioTokens(studio.draft ? studio.draft.tokens : null);
  }

  function syncInputs() {
    document.querySelectorAll("[data-pref]").forEach((input) => {
      const key = input.dataset.pref;
      const value = state.prefs[key];
      if (input.type === "checkbox") input.checked = Boolean(value);
      else input.value = value;
      if (outputs[key]) outputs[key].textContent = format(key, value);
    });
    syncThemeState();
  }

  function setPref(key, value) {
    state.prefs = ACAY.normalizePrefs(
      Object.assign({}, state.prefs, { [key]: value })
    );
    applyPreview();
    syncInputs();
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

  function applyStudioTokens(tokens) {
    if (!tokens) return;
    const vars = {
      bg: "--p-bg",
      fg: "--p-fg",
      muted: "--p-muted",
      line: "--p-line",
      card: "--p-card",
      accent: "--p-accent"
    };
    Object.keys(vars).forEach((key) => {
      if (tokens[key]) preview.style.setProperty(vars[key], tokens[key]);
    });
    if (tokens.fontBody) preview.style.setProperty("--p-font", tokens.fontBody);
    if (tokens.fontTitle) {
      preview.style.setProperty("--p-title-font", tokens.fontTitle);
    }
  }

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
        updateDraftFromEditor();
      });
      text.addEventListener("input", () => {
        if (/^#[0-9a-f]{6}$/i.test(text.value)) swatch.value = text.value;
        updateDraftFromEditor();
      });
      wrapper.append(swatch, text, caption);
      grid.appendChild(wrapper);
    });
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

  function collectEditor() {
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
    const theme = ACAY.normalizeTheme(raw);
    if (theme && cssEl && theme.css !== cssEl.value.trim()) {
      cssEl.value = theme.css;
      updateCssCount();
      setStudioStatus("已自动移除不安全的 CSS 规则");
    }
    if (theme && nameEl) nameEl.value = theme.name;
    return theme;
  }

  function updateDraftFromEditor() {
    const theme = collectEditor();
    studio.draft = theme;
    if (theme) {
      applyPreview();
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
    applyPreview();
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
        if (studio.active && studio.active.name === theme.name) studio.active = null;
        renderLibrary();
      });
      actions.append(apply, exportButton, remove);
      item.append(info, actions);
      list.appendChild(item);
    });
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
    const theme = collectEditor();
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
      applyPreview();
      renderLibrary();
    });
    document.getElementById("exportTheme").addEventListener("click", () => {
      exportTheme(collectEditor() || studio.draft);
    });
    document.getElementById("openThemePreview").addEventListener("click", async () => {
      const theme = collectEditor();
      await ACAY.writePreviewTheme(theme || studio.active);
      chrome.tabs.create({
        url: chrome.runtime.getURL("src/preview.html")
      });
    });

    ["themeName", "fontBody", "fontTitle", "themeCss"].forEach((id) => {
      document.getElementById(id).addEventListener("input", () => {
        updateCssCount();
        updateDraftFromEditor();
      });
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
    document.querySelectorAll("[data-pref]").forEach((input) => {
      const eventName = input.type === "range" ? "input" : "change";
      input.addEventListener(eventName, () => {
        const key = input.dataset.pref;
        let value;
        if (input.type === "checkbox") value = input.checked;
        else if (input.type === "range") value = Number(input.value);
        else value = input.value;
        setPref(key, value);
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
      syncInputs();
      applyPreview();
    });

    document.getElementById("layoutSeg").addEventListener("click", (event) => {
      const button = event.target.closest("button[data-layout]");
      if (!button) return;
      setPref("layout", button.dataset.layout);
    });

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
      list.appendChild(row);
    });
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
    syncInputs();
    applyPreview();
    await initAi();
    await initSites();
    await initStudio();
    bind();
    document.getElementById("version").textContent = `v${ACAY.VERSION}`;
    document.getElementById("sideVersion").textContent = `v${ACAY.VERSION} · 本地处理`;
  }

  init().catch((error) => {
    console.warn("[AcayRead] options failed", error);
  });
})();
