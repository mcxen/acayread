(function (root) {
  const ACAY = (root.ACAY = root.ACAY || {});

  ACAY.VERSION = "1.2.2";
  ACAY.NAME = "AcayRead 镜月阅读";
  ACAY.SITE_RULES_KEY = "acayread.siteRules.v1";

  ACAY.THEMES = [
    {
      id: "paper",
      name: "纸白",
      bg: "#fbfaf6",
      fg: "#23262b",
      muted: "#7a7f88",
      line: "#e6e2d9",
      card: "#f3f0e8",
      accent: "#8a6d3b"
    },
    {
      id: "sepia",
      name: "米黄",
      bg: "#f3e9d2",
      fg: "#3b2f24",
      muted: "#87745a",
      line: "#ddcfb2",
      card: "#ecdfc2",
      accent: "#9c6b2f"
    },
    {
      id: "green",
      name: "护眼",
      bg: "#e7efe3",
      fg: "#26332a",
      muted: "#68796c",
      line: "#cfdccb",
      card: "#dde8d8",
      accent: "#4f7357"
    },
    {
      id: "dark",
      name: "深色",
      bg: "#16181c",
      fg: "#d6d9de",
      muted: "#8b919b",
      line: "#2b2f36",
      card: "#1e2228",
      accent: "#c9a86a"
    }
  ];

  ACAY.DEFAULTS = {
    theme: "paper",
    layout: "book",
    fontSize: 19,
    lineHeight: 1.9,
    pageWidth: 720,
    letterSpacing: 0.02,
    paragraphSpacing: 1,
    fontFamily: "serif",
    indent: false,
    justify: false,
    showImages: true,
    imageScale: 100,
    imageMaxHeight: 0,
    imageRadius: 10,
    imageShadow: true,
    imageEnhance: "none",
    imageBrightness: 100,
    imageContrast: 100,
    clickZoom: true,
    showToc: true,
    showAppendix: true,
    panelPinned: false
  };

  ACAY.LIMITS = {
    fontSize: [14, 30],
    lineHeight: [1.4, 2.4],
    pageWidth: [520, 980],
    letterSpacing: [0, 0.14],
    paragraphSpacing: [0, 2],
    imageScale: [40, 100],
    imageMaxHeight: [0, 1600],
    imageRadius: [0, 28],
    imageBrightness: [70, 130],
    imageContrast: [70, 140]
  };

  ACAY.FONT_STACKS = {
    serif:
      '"Source Han Serif SC", "Noto Serif CJK SC", "Songti SC", "STSong", "SimSun", Georgia, serif',
    sans:
      '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "WenQuanYi Micro Hei", system-ui, sans-serif',
    kai: '"Kaiti SC", "STKaiti", "KaiTi", "Noto Serif CJK SC", serif'
  };

  ACAY.clampPref = function clampPref(key, value) {
    const limits = ACAY.LIMITS[key];
    const number = Number(value);
    if (!Number.isFinite(number)) return ACAY.DEFAULTS[key];
    if (!limits) return number;
    return Math.min(limits[1], Math.max(limits[0], number));
  };

  ACAY.normalizePrefs = function normalizePrefs(raw) {
    const prefs = Object.assign({}, ACAY.DEFAULTS, raw || {});
    if (!ACAY.THEMES.some((theme) => theme.id === prefs.theme)) prefs.theme = ACAY.DEFAULTS.theme;
    if (!ACAY.FONT_STACKS[prefs.fontFamily]) prefs.fontFamily = ACAY.DEFAULTS.fontFamily;
    if (!["single", "book", "paper"].includes(prefs.layout)) {
      prefs.layout = ACAY.DEFAULTS.layout;
    }
    if (!["none", "crisp", "soft", "warm", "mono"].includes(prefs.imageEnhance)) {
      prefs.imageEnhance = ACAY.DEFAULTS.imageEnhance;
    }
    [
      "fontSize",
      "lineHeight",
      "pageWidth",
      "letterSpacing",
      "paragraphSpacing",
      "imageScale",
      "imageMaxHeight",
      "imageRadius",
      "imageBrightness",
      "imageContrast"
    ].forEach((key) => {
      prefs[key] = ACAY.clampPref(key, prefs[key]);
    });
    [
      "indent",
      "justify",
      "showImages",
      "imageShadow",
      "clickZoom",
      "showToc",
      "showAppendix",
      "panelPinned"
    ].forEach((key) => {
      prefs[key] = Boolean(prefs[key]);
    });
    return prefs;
  };

  const PREFS_LOCAL_FALLBACK_KEY = "acayread.prefsFallback.v1";

  ACAY.readPrefs = function readPrefs() {
    return new Promise((resolve) => {
      if (!root.chrome || !chrome.storage) {
        resolve(ACAY.normalizePrefs(ACAY.DEFAULTS));
        return;
      }
      const readLocalFallback = () => {
        if (!chrome.storage.local) {
          resolve(ACAY.normalizePrefs(ACAY.DEFAULTS));
          return;
        }
        chrome.storage.local.get([PREFS_LOCAL_FALLBACK_KEY], (localData) => {
          const fallback =
            localData && localData[PREFS_LOCAL_FALLBACK_KEY]
              ? localData[PREFS_LOCAL_FALLBACK_KEY]
              : {};
          resolve(ACAY.normalizePrefs(fallback));
        });
      };
      if (!chrome.storage.sync) {
        readLocalFallback();
        return;
      }
      try {
        chrome.storage.sync.get(ACAY.DEFAULTS, (stored) => {
          if (chrome.runtime && chrome.runtime.lastError) {
            readLocalFallback();
            return;
          }
          resolve(ACAY.normalizePrefs(stored));
        });
      } catch (error) {
        readLocalFallback();
      }
    });
  };

  ACAY.writePrefs = function writePrefs(patch) {
    return new Promise((resolve) => {
      if (!root.chrome || !chrome.storage) {
        resolve();
        return;
      }
      const writeLocalFallback = () => {
        if (!chrome.storage.local) {
          resolve();
          return;
        }
        chrome.storage.local.get([PREFS_LOCAL_FALLBACK_KEY], (localData) => {
          const prev =
            (localData && localData[PREFS_LOCAL_FALLBACK_KEY]) || {};
          chrome.storage.local.set(
            { [PREFS_LOCAL_FALLBACK_KEY]: Object.assign({}, prev, patch || {}) },
            () => resolve()
          );
        });
      };
      if (!chrome.storage.sync) {
        writeLocalFallback();
        return;
      }
      try {
        chrome.storage.sync.set(patch, () => {
          if (chrome.runtime && chrome.runtime.lastError) {
            writeLocalFallback();
            return;
          }
          resolve();
        });
      } catch (error) {
        writeLocalFallback();
      }
    });
  };

  ACAY.hostOf = function hostOf(url) {
    try {
      const parsed = new URL(url);
      if (!/^https?:$/.test(parsed.protocol)) return "";
      return parsed.hostname.toLowerCase();
    } catch (error) {
      return "";
    }
  };

  ACAY.siteOrigins = function siteOrigins(host) {
    const clean = String(host || "").trim().toLowerCase();
    if (!clean) return [];
    return [`https://${clean}/*`, `http://${clean}/*`];
  };

  ACAY.normalizeSiteRule = function normalizeSiteRule(raw) {
    if (!raw) return null;
    const host = String(raw.host || "").trim().toLowerCase();
    if (!host) return null;
    return {
      host,
      remember: Boolean(raw.remember),
      autoOpen: Boolean(raw.autoOpen),
      prefs: ACAY.normalizePrefs(raw.prefs || {}),
      updatedAt: Number(raw.updatedAt) || Date.now()
    };
  };

  ACAY.readSiteRules = function readSiteRules() {
    return new Promise((resolve) => {
      chrome.storage.local.get([ACAY.SITE_RULES_KEY], (data) => {
        const raw =
          data && data[ACAY.SITE_RULES_KEY] && typeof data[ACAY.SITE_RULES_KEY] === "object"
            ? data[ACAY.SITE_RULES_KEY]
            : {};
        const rules = {};
        Object.keys(raw).forEach((host) => {
          const rule = ACAY.normalizeSiteRule(raw[host]);
          if (rule) rules[rule.host] = rule;
        });
        resolve(rules);
      });
    });
  };

  ACAY.writeSiteRules = function writeSiteRules(rules) {
    return new Promise((resolve) => {
      chrome.storage.local.set(
        { [ACAY.SITE_RULES_KEY]: rules || {} },
        () => resolve()
      );
    });
  };

  ACAY.themeById = function themeById(id) {
    return ACAY.THEMES.find((theme) => theme.id === id) || ACAY.THEMES[0];
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
