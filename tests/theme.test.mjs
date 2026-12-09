import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const code = await readFile(path.join(root, "src/shared/theme.js"), "utf8");
const context = vm.createContext({ chrome: undefined });
context.globalThis = context;
vm.runInContext(code, context);
const ACAY = context.ACAY;

test("normalizes tokens and rejects unsafe values", () => {
  const theme = ACAY.normalizeTheme({
    name: "  夜航  ",
    tokens: {
      bg: "#101418",
      fg: "rgb(232, 230, 225)",
      accent: "url(https://evil.example/x)",
      fontBody: "PingFang SC; background:red",
      unknown: "#fff",
      muted: "oklch(70% 0.02 250)"
    },
    css: ".title { color: red; }"
  });
  assert.equal(theme.name, "夜航");
  assert.equal(theme.tokens.bg, "#101418");
  assert.equal(theme.tokens.fg, "rgb(232, 230, 225)");
  assert.equal(theme.tokens.accent, undefined);
  assert.equal(theme.tokens.fontBody, undefined);
  assert.equal(theme.tokens.unknown, undefined);
  assert.equal(theme.tokens.muted, "oklch(70% 0.02 250)");
  assert.equal(theme.css, ".title { color: red; }");
});

test("strips imports, remote urls, font-face and javascript", () => {
  const css = `
    @import url("https://evil.example/a.css");
    @font-face { font-family: Evil; src: url("https://evil.example/font.woff2"); }
    .title { background: url(https://evil.example/track.png); color: red; }
    .ok { background-image: url("data:image/svg+xml;base64,abc"); }
    .x { behavior: url(#default#time2); width: expression(alert(1)); }
    a { background: url(javascript:alert(1)); }
    .keep { background: url(#paint); }
  `;
  const clean = ACAY.sanitizeThemeCss(css);
  assert.doesNotMatch(clean, /@import/);
  assert.doesNotMatch(clean, /@font-face/);
  assert.doesNotMatch(clean, /evil\.example/);
  assert.doesNotMatch(clean, /javascript/i);
  assert.doesNotMatch(clean, /expression\(/);
  assert.doesNotMatch(clean, /behavior/);
  assert.match(clean, /data:image\/svg\+xml/);
  assert.match(clean, /url\(#paint\)/);
  assert.match(clean, /\.title \{ background: none; color: red; \}/);
});

test("limits CSS and rejects empty themes", () => {
  const huge = ".x{}".repeat(20000);
  const clean = ACAY.sanitizeThemeCss(huge);
  assert.equal(clean.length <= ACAY.THEME_MAX_CSS, true);
  assert.equal(ACAY.normalizeTheme({}), null);
  assert.equal(ACAY.normalizeTheme(null), null);
});

test("reads and writes theme storage through chrome.storage.local", async () => {
  const store = {};
  context.chrome = {
    storage: {
      local: {
        get(keys, callback) {
          const result = {};
          keys.forEach((key) => {
            if (key in store) result[key] = store[key];
          });
          callback(result);
        },
        set(patch, callback) {
          Object.assign(store, patch);
          if (callback) callback();
        }
      }
    }
  };
  const theme = ACAY.normalizeTheme({
    name: "纸感",
    tokens: { bg: "#f4ecd8" },
    css: ".title { color: #3b2f24; }"
  });
  await ACAY.saveThemeToLibrary(theme);
  const active = await ACAY.readActiveTheme();
  const library = await ACAY.readThemeLibrary();
  assert.equal(active.name, "纸感");
  assert.equal(library.length, 1);
  assert.equal(store.acayActiveTheme.tokens.bg, "#f4ecd8");
  await ACAY.deleteThemeFromLibrary("纸感");
  assert.equal(store.acayActiveTheme, null);
  assert.equal((await ACAY.readThemeLibrary()).length, 0);
});

test("preview theme takes precedence over the active theme", async () => {
  context.__ACAY_PREVIEW_THEME__ = {
    name: "预览",
    tokens: { bg: "#000000" }
  };
  const theme = await ACAY.readActiveTheme();
  assert.equal(theme.name, "预览");
  assert.equal(theme.tokens.bg, "#000000");
  delete context.__ACAY_PREVIEW_THEME__;
});
