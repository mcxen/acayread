import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const prefsCode = await readFile(path.join(root, "src/shared/prefs.js"), "utf8");
const aiCode = await readFile(path.join(root, "src/shared/ai.js"), "utf8");
const bgCode = await readFile(path.join(root, "src/background.js"), "utf8");

test("Firefox manifest includes prefs.js in background scripts and valid gecko settings", async () => {
  await import("../scripts/build-firefox.mjs");
  const manifest = JSON.parse(
    await readFile(path.join(root, "dist/firefox-stage/manifest.json"), "utf8")
  );
  assert.equal(manifest.minimum_chrome_version, undefined);
  assert.deepEqual(manifest.background.scripts, [
    "src/shared/prefs.js",
    "src/shared/ai.js",
    "src/background.js"
  ]);
  assert.equal(manifest.browser_specific_settings.gecko.id, "acayread@mcxen.github.io");
  assert.equal(manifest.browser_specific_settings.gecko.strict_min_version, "142.0");
  assert.equal(manifest.browser_specific_settings.gecko_android.strict_min_version, "142.0");
  assert.deepEqual(
    manifest.browser_specific_settings.gecko.data_collection_permissions,
    { required: ["none"], optional: ["websiteContent"] }
  );
});

test("Firefox MV3 background runs without importScripts, contextMenus or commands (Android safe)", async () => {
  const localStore = {};
  const downloads = [];
  let messageListener = null;

  const context = vm.createContext({
    URL: class MockURL extends URL {
      static createObjectURL(blob) {
        return `blob:moz-extension://test/${blob.size}`;
      }
      static revokeObjectURL() {}
    },
    Blob,
    setTimeout(fn, ms) {
      const t = globalThis.setTimeout(fn, ms);
      if (t && typeof t.unref === "function") t.unref();
      return t;
    },
    clearTimeout,
    chrome: {
      action: {
        async setBadgeText() {},
        async setBadgeBackgroundColor() {}
      },
      permissions: {
        contains({ origins }, cb) {
          cb(origins.includes("https://example.com/*"));
        }
      },
      downloads: {
        async download(opts) {
          downloads.push(opts);
          return 1;
        }
      },
      tabs: {
        onUpdated: { addListener() {} }
      },
      runtime: {
        lastError: null,
        onInstalled: { addListener() {} },
        onMessage: {
          addListener(fn) {
            messageListener = fn;
          }
        }
      },
      storage: {
        local: {
          get(keys, cb) {
            const list = Array.isArray(keys) ? keys : [keys];
            const res = {};
            list.forEach((k) => {
              if (k in localStore) res[k] = localStore[k];
            });
            cb(res);
          },
          set(patch, cb) {
            Object.assign(localStore, patch);
            if (cb) cb();
          }
        }
      }
    }
  });
  context.globalThis = context;
  vm.runInContext(prefsCode, context);
  vm.runInContext(aiCode, context);
  vm.runInContext(bgCode, context);

  assert.equal(typeof messageListener, "function");

  const autoRes = await new Promise((resolve) => {
    messageListener(
      { type: "ACAYREAD_SITE_AUTO", host: "example.com", on: true, prefs: { fontSize: 21 } },
      {},
      resolve
    );
  });
  assert.equal(autoRes.ok, true);
  assert.equal(autoRes.rule.host, "example.com");
  assert.equal(autoRes.rule.autoOpen, true);
  assert.equal(autoRes.rule.prefs.fontSize, 21);

  const dlRes = await new Promise((resolve) => {
    messageListener(
      { type: "ACAYREAD_DOWNLOAD_TEXT", filename: "test.md", text: "# 镜月阅读", mime: "text/markdown" },
      {},
      resolve
    );
  });
  assert.equal(dlRes.ok, true);
  assert.match(downloads[0].url, /^blob:moz-extension:\/\//);
});

test("prefs storage falls back to storage.local when storage.sync fails", async () => {
  const localStore = {};
  const context = vm.createContext({
    URL,
    chrome: {
      runtime: { lastError: { message: "Sync disabled" } },
      storage: {
        sync: {
          get(_defaults, cb) {
            cb({});
          },
          set(_patch, cb) {
            cb();
          }
        },
        local: {
          get(keys, cb) {
            const list = Array.isArray(keys) ? keys : [keys];
            const res = {};
            list.forEach((k) => {
              if (k in localStore) res[k] = localStore[k];
            });
            cb(res);
          },
          set(patch, cb) {
            Object.assign(localStore, patch);
            if (cb) cb();
          }
        }
      }
    }
  });
  context.globalThis = context;
  vm.runInContext(prefsCode, context);

  await context.ACAY.writePrefs({ fontSize: 23, theme: "dark" });
  const prefs = await context.ACAY.readPrefs();
  assert.equal(prefs.fontSize, 23);
  assert.equal(prefs.theme, "dark");
});
