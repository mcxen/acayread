(function (root) {
  const ACAY = (root.ACAY = root.ACAY || {});

  const TOKEN_KEYS = [
    "bg",
    "fg",
    "muted",
    "line",
    "card",
    "accent",
    "fontBody",
    "fontTitle"
  ];
  const MAX_CSS = 30000;
  const MAX_THEMES = 30;
  const STORAGE_ACTIVE = "acayActiveTheme";
  const STORAGE_LIBRARY = "acayThemeLibrary";
  const STORAGE_PREVIEW = "acayPreviewTheme";

  function cleanValue(value) {
    if (typeof value !== "string") return "";
    const text = value.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 160);
    if (/[;{}<>]|url\s*\(|expression\s*\(|javascript\s*:/i.test(text)) return "";
    return text;
  }

  function sanitizeCss(input) {
    let css = String(input || "").slice(0, MAX_CSS);
    css = css.replace(/\/\*[\s\S]*?\*\//g, "");
    css = css.replace(/@import[\s\S]*?(?:;|$)/gi, "");
    css = css.replace(/@font-face\s*\{[\s\S]*?\}/gi, "");
    css = css.replace(/@namespace[\s\S]*?(?:;|$)/gi, "");
    css = css.replace(/expression\s*\(/gi, "(");
    css = css.replace(/(?:javascript|vbscript)\s*:/gi, "");
    css = css.replace(/behavior\s*:[^;}]*;?/gi, "");
    css = css.replace(/-moz-binding\s*:[^;}]*;?/gi, "");
    css = css.replace(
      /url\(\s*(['"]?)(.*?)\1\s*\)/gi,
      (match, quote, rawUrl) => {
        const url = String(rawUrl).trim();
        if (/^data:image\//i.test(url)) return match;
        if (url.startsWith("#")) return match;
        return "none";
      }
    );
    return css.trim();
  }

  function normalizeTokens(raw) {
    const source = raw && typeof raw === "object" ? raw : {};
    const tokens = {};
    TOKEN_KEYS.forEach((key) => {
      const value = cleanValue(source[key]);
      if (value) tokens[key] = value;
    });
    return tokens;
  }

  function normalizeTheme(raw) {
    if (!raw || typeof raw !== "object") return null;
    const name = cleanValue(raw.name).slice(0, 60) || "未命名主题";
    const tokens = normalizeTokens(raw.tokens);
    const css = sanitizeCss(raw.css);
    if (!Object.keys(tokens).length && !css && !raw.name) return null;
    return {
      name,
      version: 1,
      tokens,
      css,
      updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : Date.now()
    };
  }

  function readStorage(keys) {
    return new Promise((resolve) => {
      if (!root.chrome || !chrome.storage || !chrome.storage.local) {
        resolve({});
        return;
      }
      chrome.storage.local.get(keys, (stored) => resolve(stored || {}));
    });
  }

  function writeStorage(patch) {
    return new Promise((resolve) => {
      if (!root.chrome || !chrome.storage || !chrome.storage.local) {
        resolve();
        return;
      }
      chrome.storage.local.set(patch, () => resolve());
    });
  }

  async function readActiveTheme() {
    if (root.__ACAY_PREVIEW_THEME__) {
      return normalizeTheme(root.__ACAY_PREVIEW_THEME__);
    }
    const stored = await readStorage([STORAGE_ACTIVE]);
    return normalizeTheme(stored[STORAGE_ACTIVE]);
  }

  async function readLibrary() {
    const stored = await readStorage([STORAGE_LIBRARY]);
    const list = Array.isArray(stored[STORAGE_LIBRARY])
      ? stored[STORAGE_LIBRARY]
      : [];
    return list
      .map((item) => normalizeTheme(item))
      .filter(Boolean)
      .slice(0, MAX_THEMES);
  }

  async function writeActiveTheme(theme) {
    const normalized = theme ? normalizeTheme(theme) : null;
    await writeStorage({ [STORAGE_ACTIVE]: normalized });
    return normalized;
  }

  async function saveThemeToLibrary(theme) {
    const normalized = normalizeTheme(theme);
    if (!normalized) return null;
    const library = await readLibrary();
    const next = library.filter((item) => item.name !== normalized.name);
    next.unshift(normalized);
    await writeStorage({
      [STORAGE_LIBRARY]: next.slice(0, MAX_THEMES),
      [STORAGE_ACTIVE]: normalized
    });
    return normalized;
  }

  async function deleteThemeFromLibrary(name) {
    const library = await readLibrary();
    const next = library.filter((item) => item.name !== name);
    const stored = await readStorage([STORAGE_ACTIVE]);
    const active = normalizeTheme(stored[STORAGE_ACTIVE]);
    const patch = { [STORAGE_LIBRARY]: next };
    if (active && active.name === name) patch[STORAGE_ACTIVE] = null;
    await writeStorage(patch);
    return next;
  }

  function writePreviewTheme(theme) {
    return writeStorage({
      [STORAGE_PREVIEW]: theme ? normalizeTheme(theme) : null
    });
  }

  async function readPreviewTheme() {
    const stored = await readStorage([STORAGE_PREVIEW]);
    return normalizeTheme(stored[STORAGE_PREVIEW]);
  }

  ACAY.THEME_TOKEN_KEYS = TOKEN_KEYS;
  ACAY.THEME_MAX_CSS = MAX_CSS;
  ACAY.THEME_STORAGE = {
    active: STORAGE_ACTIVE,
    library: STORAGE_LIBRARY,
    preview: STORAGE_PREVIEW
  };
  ACAY.normalizeTheme = normalizeTheme;
  ACAY.sanitizeThemeCss = sanitizeCss;
  ACAY.readActiveTheme = readActiveTheme;
  ACAY.readThemeLibrary = readLibrary;
  ACAY.writeActiveTheme = writeActiveTheme;
  ACAY.saveThemeToLibrary = saveThemeToLibrary;
  ACAY.deleteThemeFromLibrary = deleteThemeFromLibrary;
  ACAY.writePreviewTheme = writePreviewTheme;
  ACAY.readPreviewTheme = readPreviewTheme;
})(typeof globalThis !== "undefined" ? globalThis : window);
