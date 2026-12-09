import puppeteer from "puppeteer-core";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const output = path.join(root, "artifacts");
const url =
  process.env.ACAY_ARTICLE ||
  "https://mp.weixin.qq.com/s/9zl7sX8lXLJYsAGKlACimw";

await mkdir(output, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  args: [
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-features=Translate",
    "--window-size=1280,800",
    "--lang=zh-CN"
  ],
  defaultViewport: { width: 1280, height: 800, deviceScaleFactor: 1 }
});

try {
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForSelector("#js_content", { timeout: 60000 });
  await new Promise((resolve) => setTimeout(resolve, 2500));

  await page.evaluate(() => {
    const store = {};
    window.chrome = {
      runtime: {
        onMessage: { addListener(fn) { window.__acayListener = fn; } },
        sendMessage(message, callback) {
          if (callback) callback({ ok: true });
        },
        getURL(path) { return path; }
      },
      storage: {
        sync: {
          get(defaults, callback) { callback(Object.assign({}, defaults, store)); },
          set(patch, callback) { Object.assign(store, patch); if (callback) callback(); }
        }
      }
    };
  });

  for (const file of [
    "src/shared/prefs.js",
    "src/content/extract.js",
    "src/content/reader.js"
  ]) {
    await page.addScriptTag({ path: path.join(root, file) });
  }

  const before = await page.evaluate(() => {
    const article = window.ACAY.extract(document);
    const clean = window.ACAY.sanitize(article.source, {
      baseUrl: article.canonical || location.href
    });
    return {
      title: article.title,
      site: article.site,
      account: article.account,
      author: article.author,
      published: article.published,
      sourceLength: article.source.innerText.length,
      images: clean.querySelectorAll("img").length,
      styledNodes: clean.querySelectorAll("[style]").length,
      scripts: clean.querySelectorAll("script").length,
      paragraphs: clean.querySelectorAll("p").length,
      textLength: clean.innerText.length
    };
  });
  console.log("EXTRACT", before);

  await page.evaluate(() => window.__ACAY_READER__.openReader());
  await page.waitForSelector("#acayread-host", { timeout: 10000 });
  await new Promise((resolve) => setTimeout(resolve, 900));

  const opened = await page.evaluate(() => {
    const host = document.getElementById("acayread-host");
    const shadow = host.shadowRoot;
    return {
      open: window.__ACAY_READER__.getState().open,
      title: shadow.querySelector(".title").textContent,
      meta: shadow.querySelector(".kickerText").textContent,
      images: shadow.querySelectorAll(".content img").length,
      contentChars: shadow.querySelector(".content").innerText.length,
      bg: getComputedStyle(shadow.querySelector(".ov")).backgroundColor,
      firstImageWidth: shadow.querySelector(".content img")?.getBoundingClientRect().width,
      articleWidth: shadow.querySelector(".article").getBoundingClientRect().width,
      layout: shadow.querySelector(".ov").className,
      railTitle: shadow.querySelector(".railTitle").textContent,
      railLinks: [...shadow.querySelectorAll(".railNav a")].map((a) => a.textContent),
      railVisible: getComputedStyle(shadow.querySelector(".rail")).display !== "none",
      appendixVisible: !shadow.querySelector(".appendix").hidden,
      summaryHidden: shadow.querySelector(".summary").hidden
    };
  });
  console.log("OPENED", opened);

  await page.screenshot({
    path: path.join(output, "reader-book-1280x800.png"),
    clip: { x: 0, y: 0, width: 1280, height: 800 }
  });

  await page.evaluate(() => {
    const shadow = document.getElementById("acayread-host").shadowRoot;
    shadow.querySelector('[data-act="layout"]').click();
  });
  await new Promise((resolve) => setTimeout(resolve, 500));
  const single = await page.evaluate(() => {
    const shadow = document.getElementById("acayread-host").shadowRoot;
    return {
      layout: shadow.querySelector(".ov").className,
      railVisible: getComputedStyle(shadow.querySelector(".rail")).display !== "none",
      articleWidth: shadow.querySelector(".article").getBoundingClientRect().width
    };
  });
  console.log("SINGLE", single);
  await page.screenshot({
    path: path.join(output, "reader-single-1280x800.png"),
    clip: { x: 0, y: 0, width: 1280, height: 800 }
  });
  await page.evaluate(() => {
    const shadow = document.getElementById("acayread-host").shadowRoot;
    shadow.querySelector('[data-act="layout"]').click();
  });
  await new Promise((resolve) => setTimeout(resolve, 2400));

  await page.evaluate(() => {
    const shadow = document.getElementById("acayread-host").shadowRoot;
    shadow.querySelector('[data-act="settings"]').click();
  });
  await new Promise((resolve) => setTimeout(resolve, 500));
  await page.screenshot({
    path: path.join(output, "reader-settings-1280x800.png"),
    clip: { x: 0, y: 0, width: 1280, height: 800 }
  });
  await page.evaluate(() => {
    const shadow = document.getElementById("acayread-host").shadowRoot;
    shadow.querySelector('[data-act="close-panel"]').click();
    shadow.querySelector('[data-act="theme"]').click();
    shadow.querySelector('[data-act="theme"]').click();
    shadow.querySelector('[data-act="theme"]').click();
  });
  await new Promise((resolve) => setTimeout(resolve, 600));
  await page.screenshot({
    path: path.join(output, "reader-dark-1280x800.png"),
    clip: { x: 0, y: 0, width: 1280, height: 800 }
  });

  const themed = await page.evaluate(() => {
    const shadow = document.getElementById("acayread-host").shadowRoot;
    return {
      theme: shadow.querySelector(".ov").dataset.theme,
      bg: getComputedStyle(shadow.querySelector(".ov")).backgroundColor
    };
  });
  console.log("THEMED", themed);

  await page.evaluate(() => {
    const shadow = document.getElementById("acayread-host").shadowRoot;
    shadow.querySelector(".content img").click();
  });
  await new Promise((resolve) => setTimeout(resolve, 400));
  const lightbox = await page.evaluate(() => {
    const shadow = document.getElementById("acayread-host").shadowRoot;
    return {
      open: shadow.querySelector(".lightbox").classList.contains("open"),
      count: shadow.querySelector(".lbCount").textContent,
      src: shadow.querySelector(".lbStage img").getAttribute("src")?.slice(0, 80)
    };
  });
  console.log("LIGHTBOX", lightbox);
  await page.screenshot({
    path: path.join(output, "reader-lightbox-1280x800.png"),
    clip: { x: 0, y: 0, width: 1280, height: 800 }
  });

  const markdown = await page.evaluate(() => {
    const shadow = document.getElementById("acayread-host").shadowRoot;
    return shadow.querySelector(".content").innerText.slice(0, 120);
  });
  await writeFile(path.join(output, "text-sample.txt"), markdown, "utf8");

  await page.evaluate(() => window.__ACAY_READER__.closeReader());
  const closed = await page.evaluate(() => !document.getElementById("acayread-host"));
  console.log("CLOSED", closed);

  if (!opened.open || closed !== true) process.exitCode = 1;
} finally {
  await browser.close();
}
