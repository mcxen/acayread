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
    } else {
      const cdp = await browser.target().createCDPSession();
      const { sessionId } = await cdp.send("Target.attachToTarget", {
        targetId: popupTarget._targetId,
        flatten: true
      });
      const result = await cdp.send(
        "Runtime.evaluate",
        {
          expression:
            "JSON.stringify({title:document.getElementById('pageTitle')&&document.getElementById('pageTitle').textContent,site:document.getElementById('siteBadge')&&document.getElementById('siteBadge').textContent,disabled:document.getElementById('toggleReader')&&document.getElementById('toggleReader').disabled,width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight})",
          returnByValue: true
        },
        { sessionId }
      );
      console.log("POPUP_CDP", result.result.value);
      const shot = await cdp.send("Page.captureScreenshot", { format: "png" }, { sessionId });
      const { writeFile } = await import("node:fs/promises");
      await writeFile(
        path.join(artifacts, "popup.png"),
        Buffer.from(shot.data, "base64")
      );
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

  console.log({ extensionId, popupOpened });
} finally {
  await browser.close();
}
