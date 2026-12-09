import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const prefsCode = await readFile(path.join(root, "src/shared/prefs.js"), "utf8");
const extractCode = await readFile(path.join(root, "src/content/extract.js"), "utf8");
const wechatHtml = await readFile(
  path.join(root, "tests/fixtures/wechat.html"),
  "utf8"
);

function createDom(html, url) {
  const dom = new JSDOM(html, {
    url,
    runScripts: "outside-only",
    pretendToBeVisual: true
  });
  dom.window.eval(prefsCode);
  dom.window.eval(extractCode);
  return dom;
}

test("extracts a WeChat article and cleans the DOM", () => {
  const dom = createDom(
    wechatHtml,
    "https://mp.weixin.qq.com/s/9zl7sX8lXLJYsAGKlACimw"
  );
  const { window } = dom;
  const article = window.ACAY.extract(window.document);

  assert.ok(article, "article should be extracted");
  assert.equal(article.site, "wechat");
  assert.equal(article.siteLabel, "微信公众号");
  assert.match(article.title, /新西兰offer/);
  assert.ok(article.account.length > 0, "account should be present");
  assert.ok(article.published.length > 0, "publish time should be present");

  const clean = window.ACAY.sanitize(article.source, {
    baseUrl: article.canonical
  });
  const images = clean.querySelectorAll("img");
  assert.ok(images.length >= 8, `expected the article images, got ${images.length}`);
  assert.equal(clean.querySelectorAll("[style]").length, 0, "inline styles removed");
  assert.equal(clean.querySelectorAll("script").length, 0, "scripts removed");
  assert.equal(clean.querySelectorAll("iframe").length, 0, "iframes removed");
  assert.equal(clean.querySelectorAll(".qr_code_pc_outer").length, 0);
  assert.equal(clean.querySelectorAll("#js_article_bottom_bar").length, 0);
  assert.equal(clean.querySelectorAll("[onclick]").length, 0);
  assert.ok(clean.textContent.length > 1500, "body text should survive");
  assert.ok(clean.querySelectorAll("p").length >= 8, "paragraph structure survives");

  for (const image of images) {
    const src = image.getAttribute("src");
    assert.match(src, /^https?:\/\//, `image src should be absolute: ${src}`);
    assert.equal(image.getAttribute("data-src"), null);
    assert.doesNotMatch(src, /^data:image\/gif/);
  }
});

test("produces a Markdown export with title, text and images", () => {
  const dom = createDom(
    wechatHtml,
    "https://mp.weixin.qq.com/s/9zl7sX8lXLJYsAGKlACimw"
  );
  const { window } = dom;
  const article = window.ACAY.extract(window.document);
  const clean = window.ACAY.sanitize(article.source, {
    baseUrl: article.canonical
  });
  const markdown = window.ACAY.toMarkdown(clean, article);

  assert.match(markdown, /^# 我要放弃新西兰offer/);
  assert.match(markdown, /!\[[^\]]*\]\(https:\/\/mmbiz\.qpic\.cn/);
  assert.ok(markdown.length > 2500, "markdown should contain the article");
  assert.doesNotMatch(markdown, /<script/i);
});

test("recognises a generic article and drops navigation noise", () => {
  const html = `<!doctype html><html><head>
    <title>测试文章 - 示例站</title>
    <meta property="og:title" content="一篇用于测试的通用文章">
    <meta name="author" content="测试作者">
  </head><body>
    <nav><a href="/">首页</a><a href="/hot">热门</a></nav>
    <div class="ad-banner">广告位</div>
    <article>
      <h1>一篇用于测试的通用文章</h1>
      <p>这是第一段正文，用来验证通用网页的正文识别能力。它应当被完整保留下来。</p>
      <p>这是第二段正文，包含一个 <a href="https://example.com/source">外部链接</a> 和更多阅读内容。</p>
      <p>这是第三段正文。通用识别器会移除导航、广告和页脚，只留下真正可读的部分。</p>
      <img src="/photo.jpg" alt="示例图片">
      <footer>版权所有 © 示例站</footer>
    </article>
    <footer class="site-footer">网站页脚与备案信息</footer>
  </body></html>`;
  const dom = createDom(html, "https://example.com/post/123");
  const { window } = dom;
  const article = window.ACAY.extract(window.document);
  assert.ok(article);
  assert.equal(article.site, "generic");
  assert.equal(article.title, "一篇用于测试的通用文章");
  assert.equal(article.author, "测试作者");

  const clean = window.ACAY.sanitize(article.source, {
    baseUrl: article.canonical
  });
  const text = clean.textContent;
  assert.match(text, /第一段正文/);
  assert.doesNotMatch(text, /广告位/);
  assert.doesNotMatch(text, /版权所有/);
  const img = clean.querySelector("img");
  assert.equal(img.getAttribute("src"), "https://example.com/photo.jpg");
  const link = clean.querySelector("a");
  assert.equal(link.getAttribute("target"), "_blank");
  assert.equal(link.getAttribute("rel"), "noopener noreferrer");
});

test("rejects javascript: URLs and strips event handlers", () => {
  const html = `<!doctype html><html><body><article>
    <p>足够长的正文内容用于通过提取阈值。这里重复一些文字，让整篇文章超过二百二十个字符，以便通用算法可以选中它。阅读器应当清理危险的链接与事件属性，而不是把它们带入阅读视图。再加一些内容，确保长度足够。这里继续补充一些真实的中文段落，让正文长度稳定超过阈值，避免测试因为字数不足而失败。</p>
    <p>第三段继续补充内容：通用提取算法会计算段落数量、链接密度与候选容器体积，并选择最像正文的区域。危险链接必须被去掉，图片上的事件处理器也必须被清理。</p>
    <p><a href="javascript:alert(1)" onclick="alert(1)">危险链接</a>
    <img src="https://example.com/a.png" onerror="alert(1)"></p>
  </article></body></html>`;
  const dom = createDom(html, "https://example.com/");
  const { window } = dom;
  const article = window.ACAY.extract(window.document);
  const clean = window.ACAY.sanitize(article.source, {
    baseUrl: article.canonical
  });
  const link = clean.querySelector("a");
  assert.equal(link, null, "javascript: link should be unwrapped");
  assert.equal(clean.querySelectorAll("[onclick],[onerror]").length, 0);
});

test("counts Chinese text and clamps preference values", () => {
  const dom = createDom("<html><body></body></html>", "https://example.com/");
  const { window } = dom;
  const stats = window.ACAY.countText("中文阅读测试 hello world");
  assert.equal(stats.cjk, 6);
  assert.equal(stats.words, 2);
  assert.ok(stats.minutes >= 1);

  const prefs = window.ACAY.normalizePrefs({
    fontSize: 99,
    lineHeight: 0.1,
    theme: "neon",
    imageEnhance: "???",
    indent: 1
  });
  assert.equal(prefs.fontSize, 30);
  assert.equal(prefs.lineHeight, 1.4);
  assert.equal(prefs.theme, "paper");
  assert.equal(prefs.imageEnhance, "none");
  assert.equal(prefs.indent, true);
});
