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

test("merges split sibling content and removes related link blocks", () => {
  const html = `<!doctype html><html><head><title>分栏文章 - 示例站</title></head><body>
    <nav><a href="/">首页</a><a href="/hot">热门</a><a href="/about">关于</a></nav>
    <main id="main">
      <article class="post-content">
        <h1>分栏文章</h1>
        <p>第一段正文。很多博客会把正文拆成两个相邻的容器，并在中间插入广告或推荐模块。这里放足够多的文字，让第一段能够被正文评分器识别为有效内容。</p>
        <p>第二段正文继续补充内容，讨论阅读模式如何合并被拆分的文章主体，避免只提取到前半部分而丢失后半部分。</p>
      </article>
      <article class="post-content">
        <p>这是被拆到第二个容器的后半部分正文。两个容器拥有相同的 class，因此应当被视为同一篇文章的兄弟节点并合并。</p>
        <p>最后一段继续提供信息，确保合并后的文章长度和段落数量都达到提取阈值，同时验证正文顺序没有被破坏。</p>
      </article>
      <div class="related-links"><p><a href="/a">相关文章一</a></p><p><a href="/b">相关文章二</a></p></div>
    </main>
    <footer>网站页脚</footer>
  </body></html>`;
  const dom = createDom(html, "https://example.com/split");
  const { window } = dom;
  const article = window.ACAY.extract(window.document);
  assert.ok(article);
  assert.equal(article.site, "generic");
  const clean = window.ACAY.sanitize(article.source, {
    baseUrl: article.canonical,
    aggressive: true
  });
  const text = clean.textContent;
  assert.match(text, /第一段正文/);
  assert.match(text, /被拆到第二个容器/);
  assert.match(text, /最后一段继续提供信息/);
  assert.doesNotMatch(text, /相关文章一/);
  assert.doesNotMatch(text, /网站页脚/);
});

test("extracts a short article that does not reach the old length threshold", () => {
  const html = `<!doctype html><html><head>
    <title>短文 - 示例站</title>
    <meta property="og:title" content="一篇很短的随笔">
    <link rel="canonical" href="/essay/1">
  </head><body>
    <nav><a href="/">首页</a><a href="/archive">归档</a></nav>
    <article class="post">
      <h1>一篇很短的随笔</h1>
      <p>这是一篇很短的随笔，正文只有一两段。旧的提取阈值可能会把它误判为无效内容，新的评分器应当仍能识别出文章主体并保留完整文字。</p>
      <p>第二段补充一点细节：短文章也值得被认真排版，不能因为字数少就回退到整页 HTML，更不能把导航和页脚一起带进来。</p>
    </article>
    <footer>版权所有</footer>
  </body></html>`;
  const dom = createDom(html, "https://example.com/essay/1");
  const { window } = dom;
  const article = window.ACAY.extract(window.document);
  assert.ok(article);
  assert.equal(article.title, "一篇很短的随笔");
  assert.equal(article.canonical, "https://example.com/essay/1");
  const clean = window.ACAY.sanitize(article.source, {
    baseUrl: article.canonical,
    aggressive: true
  });
  assert.match(clean.textContent, /短文章也值得被认真排版/);
  assert.doesNotMatch(clean.textContent, /版权所有/);
});

test("resolves lazy images and srcset while dropping tracking pixels", () => {
  const html = `<!doctype html><html><head><title>图片文章</title></head><body>
    <article class="post">
      <h1>图片文章</h1>
      <p>这是一段足够长的正文，用于让提取器选择文章容器。图片处理需要支持 data-src、srcset 与 picture source，同时移除一像素追踪图片。</p>
      <p>第二段继续补充正文内容，确保文章长度超过一百二十个字符，并让评分器稳定地选中这个 article 容器而不是整页 body。</p>
      <img data-src="https://example.com/lazy.jpg" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==">
      <img width="1" height="1" src="https://example.com/tracker.gif">
      <picture><source srcset="https://example.com/small.jpg 1x, https://example.com/large.jpg 2x"><img src="https://example.com/fallback.jpg"></picture>
    </article>
  </body></html>`;
  const dom = createDom(html, "https://example.com/photos");
  const { window } = dom;
  const article = window.ACAY.extract(window.document);
  const clean = window.ACAY.sanitize(article.source, {
    baseUrl: article.canonical,
    aggressive: true
  });
  const sources = [...clean.querySelectorAll("img")].map((img) =>
    img.getAttribute("src")
  );
  assert.ok(sources.includes("https://example.com/lazy.jpg"));
  assert.ok(sources.includes("https://example.com/large.jpg"));
  assert.ok(!sources.some((src) => src.includes("tracker")));
  assert.ok(!sources.some((src) => src.startsWith("data:image/gif")));
});

test("drops hidden blocks and comment sections during aggressive cleaning", () => {
  const html = `<!doctype html><html><head><title>净化测试</title></head><body>
    <article class="post">
      <h1>净化测试</h1>
      <p>正文第一段包含足够多的文字，用来验证条件清理逻辑。阅读模式应当保留这一段，同时移除隐藏区块、评论区和高链接密度的导航。</p>
      <p>正文第二段继续补充内容，让文章达到提取阈值，并让净化器有足够的上下文判断哪些节点属于正文。</p>
      <div style="display:none">这段隐藏文字不应出现</div>
      <div aria-hidden="true">这段 aria-hidden 文字不应出现</div>
      <div class="comment-section"><p>评论区里的文字不应出现在阅读模式中。</p></div>
      <div class="link-nav"><a href="/1">链接一</a><a href="/2">链接二</a><a href="/3">链接三</a></div>
    </article>
  </body></html>`;
  const dom = createDom(html, "https://example.com/clean");
  const { window } = dom;
  const article = window.ACAY.extract(window.document);
  const clean = window.ACAY.sanitize(article.source, {
    baseUrl: article.canonical,
    aggressive: true
  });
  assert.match(clean.textContent, /正文第一段/);
  assert.doesNotMatch(clean.textContent, /隐藏文字/);
  assert.doesNotMatch(clean.textContent, /aria-hidden/);
  assert.doesNotMatch(clean.textContent, /评论区里的文字/);
  assert.doesNotMatch(clean.textContent, /链接一/);
});

test("prefers article paragraphs over a large references list", () => {
  const references = Array.from({ length: 30 })
    .map(
      (_, index) =>
        `<div id="cite_note-${index}"><a href="#ref-${index}">↑</a> 参考文献 ${index}，作者，出版社，2024。</div>`
    )
    .join("");
  const html = `<!doctype html><html><head><title>Readability - 示例百科</title></head><body>
    <main id="content">
      <div class="article-body">
        <h1>Readability</h1>
        <p>Readability 是衡量文本阅读难度的指标。它通常结合句子长度、词汇难度和文本结构来评估一篇文本是否适合目标读者阅读。</p>
        <p>在网页阅读模式中，正文提取算法会评估段落数量、文本长度、链接密度和容器语义，避免把参考文献、导航或评论区误判为文章主体。</p>
        <p>这段正文包含足够的段落与标点，用来稳定地赢得候选评分。即使页面底部的参考文献很长，也不应该取代真正的文章内容。</p>
        <div class="mw-references-wrap"><ol class="mw-references">${references}</ol></div>
      </div>
    </main>
  </body></html>`;
  const dom = createDom(html, "https://example.org/wiki/Readability");
  const { window } = dom;
  const article = window.ACAY.extract(window.document);
  assert.ok(article);
  const clean = window.ACAY.sanitize(article.source, {
    baseUrl: article.canonical,
    aggressive: true
  });
  assert.match(clean.textContent, /Readability 是衡量文本阅读难度/);
  assert.match(clean.textContent, /正文提取算法/);
  assert.ok(clean.querySelectorAll("p").length >= 3);
});
