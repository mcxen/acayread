import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const code = await readFile(path.join(root, "src/shared/prefs.js"), "utf8");
const context = vm.createContext({ chrome: undefined, URL });
context.globalThis = context;
vm.runInContext(code, context);
const ACAY = context.ACAY;

test("extracts hostnames only from readable http(s) pages", () => {
  assert.equal(ACAY.hostOf("https://mp.weixin.qq.com/s/abc?x=1#top"), "mp.weixin.qq.com");
  assert.equal(ACAY.hostOf("http://36kr.com/p/1"), "36kr.com");
  assert.equal(ACAY.hostOf("chrome://extensions"), "");
  assert.equal(ACAY.hostOf("chrome-extension://abc/src/options.html"), "");
  assert.equal(ACAY.hostOf("not a url"), "");
});

test("builds both scheme origins for a remembered site", () => {
  assert.deepEqual(Array.from(ACAY.siteOrigins("Example.COM")), [
    "https://example.com/*",
    "http://example.com/*"
  ]);
  assert.deepEqual(Array.from(ACAY.siteOrigins("")), []);
});

test("normalizes site rules and drops entries without a host", () => {
  const rule = ACAY.normalizeSiteRule({
    host: "  MP.Weixin.QQ.com ",
    remember: 1,
    autoOpen: "yes",
    prefs: { layout: "paper", fontSize: 99, theme: "missing" }
  });
  assert.equal(rule.host, "mp.weixin.qq.com");
  assert.equal(rule.remember, true);
  assert.equal(rule.autoOpen, true);
  assert.equal(rule.prefs.layout, "paper");
  assert.equal(rule.prefs.fontSize, ACAY.LIMITS.fontSize[1]);
  assert.equal(rule.prefs.theme, ACAY.DEFAULTS.theme);
  assert.ok(rule.updatedAt > 0);

  assert.equal(ACAY.normalizeSiteRule({ host: "   " }), null);
  assert.equal(ACAY.normalizeSiteRule(null), null);
});
