import puppeteer from "puppeteer-core";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chrome =
  process.env.CHROME_PATH ||
  "/Users/mcx/.cache/puppeteer/chrome/mac_arm-159.0.8154.59/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const artifacts = path.join(root, "artifacts");
await mkdir(artifacts, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  args: ["--no-first-run", "--no-default-browser-check", "--lang=zh-CN"],
  defaultViewport: { width: 1280, height: 900, deviceScaleFactor: 1 }
});

function stubChrome() {
  const store = {};
  const localStore = {
    acayActiveTheme: {
      name: "夜航",
      version: 1,
      tokens: {
        bg: "#101418",
        fg: "#e8e6e1",
        muted: "#9aa1ad",
        line: "#2a2f38",
        card: "#171b22",
        accent: "#d0a85c",
        fontBody: '"PingFang SC", "Microsoft YaHei", sans-serif',
        fontTitle: "Georgia, serif"
      },
      css: ".title { letter-spacing: -.02em; }\n.content p { border-left: 2px solid rgba(208,168,92,.35); padding-left: 12px; }"
    },
    acayThemeLibrary: []
  };
  localStore.acayThemeLibrary = [localStore.acayActiveTheme];
  const defaults = {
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
    showAppendix: true
  };
  const state = {
    open: false,
    title: "我要放弃新西兰offer，去澳洲留学了",
    siteLabel: "微信公众号",
    stats: { chars: 1867, minutes: 5 }
  };
  const chromeStub = {
    runtime: {
      sendMessage: async (message) => {
        if (message.type === "ACAYREAD_STATUS") {
          return { ok: true, state };
        }
        if (message.type === "ACAYREAD_TOGGLE") {
          return { ok: true, open: true, state: Object.assign({}, state, { open: true }) };
        }
        return { ok: true };
      },
      openOptionsPage() {},
      getURL: (value) => value,
      lastError: null
    },
    tabs: {
      query: async () => [
        {
          id: 1,
          url: "https://mp.weixin.qq.com/s/9zl7sX8lXLJYsAGKlACimw",
          title: "我要放弃新西兰offer，去澳洲留学了"
        }
      ],
      sendMessage: async () => ({ ok: true }),
      create() {}
    },
    storage: {
      sync: {
        get(defaultValues, callback) {
          callback(Object.assign({}, defaults, store));
        },
        set(patch, callback) {
          Object.assign(store, patch);
          if (callback) callback();
        }
      },
      local: {
        get(keys, callback) {
          const result = {};
          keys.forEach((key) => {
            if (key in localStore) result[key] = localStore[key];
          });
          callback(result);
        },
        set(patch, callback) {
          Object.assign(localStore, patch);
          if (callback) callback();
        }
      }
    }
  };
  window.chrome = Object.assign(window.chrome || {}, chromeStub);
}

try {
  const popup = await browser.newPage();
  await popup.setViewport({ width: 380, height: 600, deviceScaleFactor: 2 });
  await popup.evaluateOnNewDocument(stubChrome);
  await popup.goto(pathToFileURL(path.join(root, "src/popup.html")).href, {
    waitUntil: "networkidle0"
  });
  await new Promise((resolve) => setTimeout(resolve, 500));
  console.log(
    "POPUP",
    await popup.evaluate(() => ({
      title: document.getElementById("pageTitle").textContent,
      site: document.getElementById("siteBadge").textContent,
      disabled: document.getElementById("toggleReader").disabled,
      height: document.documentElement.scrollHeight
    }))
  );
  await popup.screenshot({
    path: path.join(artifacts, "popup-2x.png"),
    fullPage: true
  });

  const options = await browser.newPage();
  await options.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
  await options.evaluateOnNewDocument(stubChrome);
  await options.goto(pathToFileURL(path.join(root, "src/options.html")).href, {
    waitUntil: "networkidle0"
  });
  await new Promise((resolve) => setTimeout(resolve, 600));
  console.log(
    "OPTIONS",
    await options.evaluate(() => ({
      themeCards: document.querySelectorAll(".themeCard").length,
      layout: document.getElementById("preview").className,
      activeLayout: document.querySelector("#layoutSeg .active")?.dataset.layout,
      panels: document.querySelectorAll(".panel").length
    }))
  );
  await options.screenshot({
    path: path.join(artifacts, "options-1280x900.png")
  });
  await options.evaluate(() => {
    document.getElementById("layoutSeg").querySelector('[data-layout="single"]').click();
  });
  await new Promise((resolve) => setTimeout(resolve, 300));
  await options.screenshot({
    path: path.join(artifacts, "options-single-1280x900.png")
  });
  await options.evaluate(() => {
    document.getElementById("studio").scrollIntoView({ block: "start" });
  });
  await new Promise((resolve) => setTimeout(resolve, 500));
  await options.screenshot({
    path: path.join(artifacts, "options-studio-1280x900.png")
  });
  await options.evaluate(() => {
    document.getElementById("ai").scrollIntoView({ block: "start" });
  });
  await new Promise((resolve) => setTimeout(resolve, 400));
  await options.screenshot({
    path: path.join(artifacts, "options-ai-1280x900.png")
  });

  const tile = await browser.newPage();
  await tile.setViewport({ width: 440, height: 280, deviceScaleFactor: 1 });
  const iconSvg = `
    <svg viewBox="0 0 128 128" width="128" height="128">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#2b3a52"/><stop offset=".55" stop-color="#18202c"/><stop offset="1" stop-color="#0d1117"/>
        </linearGradient>
        <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#f3dca9"/><stop offset="1" stop-color="#c9a35f"/>
        </linearGradient>
      </defs>
      <rect width="128" height="128" rx="30" fill="url(#g)"/>
      <circle cx="42" cy="36" r="2.6" fill="#f3dca9" opacity=".85"/>
      <circle cx="92" cy="46" r="1.9" fill="#f3dca9" opacity=".6"/>
      <path d="M84.5 39.5a30 30 0 1 0 0 50 25.5 25.5 0 0 1 0-50Z" fill="url(#gold)"/>
      <path d="M30 95.5c12.4-6.2 24.2-9.3 34-9.3s21.6 3.1 34 9.3" stroke="#e8c98a" stroke-width="4.4" stroke-linecap="round" fill="none" opacity=".9"/>
      <path d="M36 101.5c10.2-4.4 19.7-6.6 28-6.6s17.8 2.2 28 6.6" stroke="#e8c98a" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".45"/>
    </svg>`;
  await tile.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; }
    body {
      margin: 0; width: 440px; height: 280px; overflow: hidden;
      background:
        radial-gradient(circle at 78% 18%, rgba(232,201,138,.18), transparent 30%),
        radial-gradient(circle at 8% 92%, rgba(74,102,138,.18), transparent 38%),
        linear-gradient(135deg, #18202c 0%, #10151d 58%, #0b0e13 100%);
      color: #f1e8d6;
      font-family: "PingFang SC", "Hiragino Sans GB", sans-serif;
      position: relative;
    }
    .stars i { position: absolute; width: 2px; height: 2px; border-radius: 50%; background: #f3dca9; opacity: .5; }
    .wrap { position: absolute; inset: 0; padding: 34px 34px 30px; display: flex; flex-direction: column; }
    .top { display: flex; align-items: center; gap: 9px; font-size: 10px; letter-spacing: .24em; color: #b7a077; text-transform: uppercase; }
    .top::before { content: ""; width: 26px; height: 1px; background: #8a6d3b; }
    h1 { margin: 18px 0 0; width: 250px; font-family: "Songti SC", "Source Han Serif SC", Georgia, serif; font-size: 40px; line-height: 1.18; font-weight: 700; letter-spacing: .01em; }
    p { margin: 13px 0 0; width: 250px; font-size: 12px; line-height: 1.8; color: #a7a49c; letter-spacing: .03em; }
    .bottom { margin-top: auto; display: flex; align-items: center; gap: 9px; font-size: 10px; color: #7f8792; letter-spacing: .08em; }
    .bottom b { color: #c9a86a; font-weight: 500; }
    .icon { position: absolute; right: 24px; top: 50%; transform: translateY(-52%); width: 132px; height: 132px; filter: drop-shadow(0 22px 44px rgba(0,0,0,.55)); }
    .icon::after { content: ""; position: absolute; inset: -26px; border-radius: 50%; background: radial-gradient(circle, rgba(232,201,138,.14), transparent 68%); }
    .icon svg { position: relative; width: 100%; height: 100%; }
  </style></head><body>
    <div class="stars"><i style="left:322px;top:34px"></i><i style="left:392px;top:74px"></i><i style="left:290px;top:236px"></i><i style="left:414px;top:196px"></i></div>
    <div class="wrap">
      <div class="top">AcayRead · Chrome Extension</div>
      <h1>镜月阅读<br><span style="font-size:26px;color:#c9a86a;font-weight:600">把网页读成一本书</span></h1>
      <p>微信深度适配 · 正文净化 · 双栏目录<br>图片统一 · 多主题 · 本地导出</p>
      <div class="bottom"><b>本地处理</b><span>·</span><span>不含追踪</span><span>·</span><span>一键进入</span></div>
    </div>
    <div class="icon">${iconSvg}</div>
  </body></html>`, { waitUntil: "networkidle0" });
  await tile.screenshot({
    path: path.join(artifacts, "promo-440x280.png"),
    clip: { x: 0, y: 0, width: 440, height: 280 }
  });
} finally {
  await browser.close();
}
