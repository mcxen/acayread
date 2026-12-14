(function () {
  const ACAY = window.ACAY;
  const els = {
    pageTitle: document.getElementById("pageTitle"),
    pageMeta: document.getElementById("pageMeta"),
    siteBadge: document.getElementById("siteBadge"),
    siteHost: document.getElementById("siteHost"),
    readerState: document.getElementById("readerState"),
    toggle: document.getElementById("toggleReader"),
    themes: document.getElementById("themes"),
    themeName: document.getElementById("themeName"),
    fontSize: document.getElementById("fontSize"),
    fontMinus: document.getElementById("fontMinus"),
    fontPlus: document.getElementById("fontPlus"),
    notice: document.getElementById("notice"),
    version: document.getElementById("version"),
    openOptions: document.getElementById("openOptions"),
    optionsLink: document.getElementById("optionsLink"),
    studioLink: document.getElementById("studioLink")
  };

  const state = {
    tab: null,
    prefs: null,
    readerOpen: false,
    readable: false
  };

  function isReadable(url) {
    return /^(https?|file):/i.test(url || "") && !/^(chrome|chrome-extension|edge|about|devtools|view-source):/i.test(url || "");
  }

  function siteInfo(tab) {
    let host = "";
    try {
      host = new URL(tab.url).hostname;
    } catch (error) {
      host = "";
    }
    if (/(^|\.)mp\.weixin\.qq\.com$/.test(host)) {
      return { label: "微信公众号", host: "mp.weixin.qq.com", special: true };
    }
    if (/weixin\.qq\.com$/.test(host)) return { label: "微信", host, special: true };
    if (/zhihu\.com$/.test(host)) return { label: "知乎", host, special: true };
    return { label: "通用网页", host, special: false };
  }

  function renderThemes() {
    els.themes.innerHTML = "";
    ACAY.THEMES.forEach((theme) => {
      const button = document.createElement("button");
      button.className = "theme";
      button.dataset.theme = theme.id;
      button.style.setProperty("--swatch", theme.bg);
      const swatch = document.createElement("i");
      const label = document.createElement("span");
      label.textContent = theme.name;
      button.append(swatch, label);
      button.addEventListener("click", () => {
        state.prefs = ACAY.normalizePrefs(Object.assign({}, state.prefs, { theme: theme.id }));
        ACAY.writePrefs({ theme: theme.id });
        syncTheme();
        pushPrefs({ theme: theme.id });
      });
      els.themes.appendChild(button);
    });
  }

  function syncTheme() {
    els.themes.querySelectorAll(".theme").forEach((button) => {
      button.classList.toggle("active", button.dataset.theme === state.prefs.theme);
    });
    els.themeName.textContent = ACAY.themeById(state.prefs.theme).name;
    els.fontSize.textContent = state.prefs.fontSize;
  }

  function pushPrefs(patch) {
    if (!state.tab || !state.readerOpen) return;
    chrome.tabs.sendMessage(state.tab.id, { type: "ACAYREAD_SET_PREFS", patch }).catch(() => {});
  }

  function setReaderState(open, info) {
    state.readerOpen = Boolean(open);
    els.readerState.textContent = open ? "阅读中" : "未开启";
    els.readerState.classList.toggle("on", Boolean(open));
    els.toggle.classList.toggle("is-exit", Boolean(open));
    els.toggle.querySelector(".primaryLabel").textContent = open
      ? "退出阅读模式"
      : "进入镜月阅读";
    if (open && info && info.stats) {
      els.pageMeta.textContent = `已净化 ${info.stats.chars.toLocaleString("zh-CN")} 字 · 约 ${info.stats.minutes} 分钟读完`;
    } else if (state.readable) {
      els.pageMeta.textContent = "提取正文 · 净化页面 · 统一图片排版";
    }
  }

  async function load() {
    els.version.textContent = `v${ACAY.VERSION}`;
    state.prefs = await ACAY.readPrefs();
    renderThemes();
    syncTheme();

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    state.tab = tab || null;
    state.readable = Boolean(tab && isReadable(tab.url));

    if (!tab) {
      els.pageTitle.textContent = "没有可用的标签页";
      return;
    }

    const site = siteInfo(tab);
    els.siteBadge.textContent = site.label;
    els.siteHost.textContent = site.host || "本机页面";
    els.pageTitle.textContent = tab.title || "当前页面";

    if (!state.readable) {
      els.notice.hidden = false;
      els.notice.textContent =
        "浏览器内部页面（chrome://、扩展商店等）不允许注入阅读器。请打开一篇普通网页后再试。";
      return;
    }

    els.toggle.disabled = false;
    try {
      const response = await chrome.runtime.sendMessage({
        type: "ACAYREAD_STATUS",
        tabId: tab.id
      });
      if (response && response.ok && response.state) {
        setReaderState(Boolean(response.state.open), response.state);
        if (response.state.title) els.pageTitle.textContent = response.state.title;
        if (response.state.siteLabel) els.siteBadge.textContent = response.state.siteLabel;
      } else {
        setReaderState(false);
      }
    } catch (error) {
      setReaderState(false);
    }
  }

  els.toggle.addEventListener("click", async () => {
    if (!state.tab) return;
    els.toggle.disabled = true;
    els.toggle.querySelector(".primaryLabel").textContent = state.readerOpen
      ? "正在退出…"
      : "正在净化页面…";
    try {
      const result = await chrome.runtime.sendMessage({
        type: "ACAYREAD_TOGGLE",
        tabId: state.tab.id
      });
      if (!result || !result.ok) {
        els.notice.hidden = false;
        els.notice.textContent = (result && result.message) || "阅读器加载失败，请刷新后重试。";
        els.toggle.disabled = false;
        els.toggle.querySelector(".primaryLabel").textContent = state.readerOpen
          ? "退出阅读模式"
          : "进入镜月阅读";
        return;
      }
      setReaderState(Boolean(result.open), result.state);
      if (result.open) setTimeout(() => window.close(), 160);
      else els.toggle.disabled = false;
    } catch (error) {
      els.notice.hidden = false;
      els.notice.textContent = "无法连接当前页面，请刷新页面后重试。";
      els.toggle.disabled = false;
    }
  });

  function adjustFont(delta) {
    const next = Math.min(30, Math.max(14, state.prefs.fontSize + delta));
    if (next === state.prefs.fontSize) return;
    state.prefs.fontSize = next;
    syncTheme();
    ACAY.writePrefs({ fontSize: next });
    pushPrefs({ fontSize: next });
  }

  els.fontMinus.addEventListener("click", () => adjustFont(-1));
  els.fontPlus.addEventListener("click", () => adjustFont(1));
  els.openOptions.addEventListener("click", () => chrome.runtime.openOptionsPage());
  els.optionsLink.addEventListener("click", () => chrome.runtime.openOptionsPage());
  els.studioLink.addEventListener("click", () => {
    chrome.tabs.create({
      url: chrome.runtime.getURL("src/options.html#studio")
    });
  });

  load().catch((error) => {
    console.warn("[AcayRead] popup failed", error);
    els.pageTitle.textContent = "镜月阅读";
    els.pageMeta.textContent = "打开网页后即可使用。";
  });
})();
