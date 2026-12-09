import puppeteer from "puppeteer-core";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chrome =
  process.env.CHROME_PATH ||
  "/Users/mcx/.cache/puppeteer/chrome/mac_arm-159.0.8154.59/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const artifacts = path.join(root, "artifacts");
const profile = path.join(artifacts, "chrome-profile");
await mkdir(profile, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: false,
  userDataDir: profile,
  args: [
    "--no-first-run",
    "--no-default-browser-check",
    `--disable-extensions-except=${root}`,
    `--load-extension=${root}`,
    "--window-size=1280,800",
    "--lang=zh-CN"
  ],
  defaultViewport: { width: 1280, height: 800 }
});

try {
  await new Promise((resolve) => setTimeout(resolve, 1800));
  try {
    execFileSync("osascript", [
      "-e",
      'tell application "Google Chrome for Testing" to activate'
    ]);
  } catch (error) {
    console.log("ACTIVATE_ERROR", String(error).slice(0, 120));
  }
  const targets = browser.targets().map((target) => ({
    type: target.type(),
    url: target.url()
  }));
  console.log(
    "TARGETS",
    targets.filter((target) => target.url.includes("chrome-extension"))
  );

  const workerTarget = browser
    .targets()
    .find((target) => target.url().includes("/src/background.js"));
  if (!workerTarget) throw new Error("extension service worker not found");
  const extensionId = new URL(workerTarget.url()).host;
  console.log("EXTENSION_ID", extensionId);

  const page = await browser.newPage();
  await page.goto("https://mp.weixin.qq.com/s/9zl7sX8lXLJYsAGKlACimw", {
    waitUntil: "domcontentloaded",
    timeout: 90000
  });
  await page.waitForSelector("#js_content", { timeout: 60000 });
  await new Promise((resolve) => setTimeout(resolve, 1500));
  await page.bringToFront();

  const worker = await workerTarget.worker();
  await worker.evaluate(() => {
    globalThis.__acayCommands = [];
    chrome.commands.onCommand.addListener((command) => {
      globalThis.__acayCommands.push(command);
    });
  });
  const commandInfo = await worker.evaluate(async () => {
    const commands = await chrome.commands.getAll();
    return commands.map((command) => ({
      name: command.name,
      shortcut: command.shortcut,
      description: command.description
    }));
  });
  console.log("COMMANDS", commandInfo);
  console.log(
    "WINDOWS",
    await worker.evaluate(async () => {
      const windows = await chrome.windows.getAll({ populate: false });
      return windows.map((window) => ({
        id: window.id,
        focused: window.focused,
        state: window.state,
        type: window.type
      }));
    })
  );
  await worker.evaluate(async () => {
    const windows = await chrome.windows.getAll({ populate: false });
    if (windows[0]) await chrome.windows.update(windows[0].id, { focused: true });
  });
  await page.bringToFront();
  await new Promise((resolve) => setTimeout(resolve, 600));
  console.log(
    "FOCUSED",
    await worker.evaluate(async () => {
      const windows = await chrome.windows.getAll({ populate: false });
      return windows.map((window) => ({ id: window.id, focused: window.focused }));
    })
  );
  console.log(
    "DIRECT_INJECT",
    await worker.evaluate(async () => {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tabs.length) return { ok: false, error: "no-tab" };
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          files: ["src/shared/prefs.js"]
        });
        return { ok: true };
      } catch (error) {
        return { ok: false, error: String(error).slice(0, 180) };
      }
    })
  );

  await page.keyboard.down("Alt");
  await page.keyboard.press("r");
  await page.keyboard.up("Alt");
  await new Promise((resolve) => setTimeout(resolve, 1800));
  const shortcutResult = await page.evaluate(() => {
    const host = document.getElementById("acayread-host");
    if (!host || !host.shadowRoot) return { injected: false };
    return {
      injected: true,
      title: host.shadowRoot.querySelector(".title")?.textContent,
      paragraphs: host.shadowRoot.querySelectorAll(".content p").length,
      images: host.shadowRoot.querySelectorAll(".content img").length
    };
  });
  console.log("SHORTCUT_INJECTION", shortcutResult);
  console.log(
    "COMMAND_EVENTS",
    await worker.evaluate(() => globalThis.__acayCommands || [])
  );

  let popupOpened = false;
  try {
    await worker.evaluate(async () => {
      await chrome.action.openPopup();
    });
    popupOpened = true;
  } catch (error) {
    console.log("OPEN_POPUP_ERROR", String(error).slice(0, 160));
  }
  await new Promise((resolve) => setTimeout(resolve, 900));

  const popupTarget = browser
    .targets()
    .find((target) => target.url().includes("/src/popup.html"));
  console.log("POPUP_TARGET", popupTarget ? popupTarget.url() : "none");
  if (popupTarget) {
    try {
      const popup = await popupTarget.page();
      if (popup) {
        console.log(
          "POPUP",
          await popup.evaluate(() => ({
            title: document.getElementById("pageTitle")?.textContent,
            site: document.getElementById("siteBadge")?.textContent,
            disabled: document.getElementById("toggleReader")?.disabled
          }))
        );
        await popup.screenshot({ path: path.join(artifacts, "popup.png") });
      }
    } catch (error) {
      console.log("POPUP_EVAL_ERROR", String(error).slice(0, 160));
    }
  }

  const options = await browser.newPage();
  await options.goto(`chrome-extension://${extensionId}/src/options.html`, {
    waitUntil: "networkidle0"
  });
  await options.screenshot({
    path: path.join(artifacts, "options-1280x800.png"),
    clip: { x: 0, y: 0, width: 1280, height: 800 }
  });
  console.log(
    "OPTIONS",
    await options.evaluate(() => ({
      title: document.title,
      panels: document.querySelectorAll(".panel").length,
      themes: document.querySelectorAll(".themeCard").length,
      version: document.getElementById("version")?.textContent
    }))
  );

  const preview = await browser.newPage();
  preview.on("console", (message) =>
    console.log("PREVIEW_CONSOLE", message.type(), message.text().slice(0, 240))
  );
  preview.on("pageerror", (error) =>
    console.log("PREVIEW_ERROR", String(error).slice(0, 300))
  );
  await preview.goto(`chrome-extension://${extensionId}/src/preview.html`, {
    waitUntil: "networkidle0"
  });
  await new Promise((resolve) => setTimeout(resolve, 2000));
  console.log(
    "PREVIEW_STATE",
    await preview.evaluate(() => ({
      title: document.title,
      text: document.body.innerText.slice(0, 200),
      acay: Boolean(window.ACAY),
      reader: Boolean(window.__ACAY_READER__),
      host: Boolean(document.getElementById("acayread-host"))
    }))
  );
  await preview.waitForSelector("#acayread-host", { timeout: 5000 }).catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, 800));
  console.log(
    "PREVIEW",
    await preview.evaluate(() => {
      const shadow = document.getElementById("acayread-host").shadowRoot;
      return {
        title: shadow.querySelector(".title")?.textContent,
        rail: shadow.querySelector(".railTitle")?.textContent,
        paragraphs: shadow.querySelectorAll(".content p").length,
        themeName: shadow.querySelector(".themeName")?.textContent,
        text: shadow.querySelector(".content")?.innerText.slice(0, 200),
        html: shadow.querySelector(".content")?.innerHTML.slice(0, 300)
      };
    })
  );
  await preview.screenshot({
    path: path.join(artifacts, "preview-1280x800.png"),
    clip: { x: 0, y: 0, width: 1280, height: 800 }
  });

  const paper = await browser.newPage();
  await paper.goto(`chrome-extension://${extensionId}/src/paper-preview.html`, {
    waitUntil: "networkidle0"
  });
  await paper.waitForSelector("#acayread-host", { timeout: 10000 });
  await new Promise((resolve) => setTimeout(resolve, 700));
  console.log(
    "PAPER",
    await paper.evaluate(() => {
      const shadow = document.getElementById("acayread-host").shadowRoot;
      return {
        layout: shadow.querySelector(".ov").className,
        titleAlign: getComputedStyle(shadow.querySelector(".title")).textAlign,
        titleSize: getComputedStyle(shadow.querySelector(".title")).fontSize,
        bodyFont: getComputedStyle(shadow.querySelector(".content")).fontFamily,
        keywords: shadow.querySelector(".paperKeywords span")?.textContent,
        figureCaption: shadow.querySelector(".paper-caption")?.textContent,
        tableCaption: shadow.querySelector(".paper-table-caption")?.textContent,
        references: shadow.querySelectorAll(".paper-references p").length,
        railVisible:
          getComputedStyle(shadow.querySelector(".rail")).display !== "none"
      };
    })
  );
  await paper.screenshot({
    path: path.join(artifacts, "paper-preview-1280x800.png"),
    clip: { x: 0, y: 0, width: 1280, height: 800 }
  });
  await paper.evaluate(() => {
    const shadow = document.getElementById("acayread-host").shadowRoot;
    shadow.querySelector(".paper-figure").scrollIntoView({ block: "center" });
  });
  await new Promise((resolve) => setTimeout(resolve, 400));
  await paper.screenshot({
    path: path.join(artifacts, "paper-figure-1280x800.png"),
    clip: { x: 0, y: 0, width: 1280, height: 800 }
  });
  await paper.evaluate(() => {
    const shadow = document.getElementById("acayread-host").shadowRoot;
    shadow.querySelector(".paper-table-caption").scrollIntoView({ block: "center" });
  });
  await new Promise((resolve) => setTimeout(resolve, 400));
  await paper.screenshot({
    path: path.join(artifacts, "paper-table-1280x800.png"),
    clip: { x: 0, y: 0, width: 1280, height: 800 }
  });

  console.log({ extensionId, popupOpened });
} finally {
  await browser.close();
}
