const CONTENT_FILES = [
  "src/shared/prefs.js",
  "src/content/extract.js",
  "src/content/reader.js"
];

const RESTRICTED = /^(chrome|chrome-extension|edge|about|devtools|view-source):/i;

function isReadableUrl(url) {
  return typeof url === "string" && /^(https?|file):/i.test(url) && !RESTRICTED.test(url);
}

function safeName(value, fallback) {
  const cleaned = String(value || "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 70);
  return cleaned || fallback;
}

function imageExtension(url) {
  try {
    const parsed = new URL(url);
    const format = parsed.searchParams.get("wx_fmt");
    if (format && /^[a-z0-9]{2,5}$/i.test(format)) {
      return format.toLowerCase() === "jpeg" ? "jpg" : format.toLowerCase();
    }
    const match = parsed.pathname.match(/\.([a-z0-9]{2,5})$/i);
    if (match && /^(jpg|jpeg|png|gif|webp|avif)$/i.test(match[1])) {
      return match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
    }
  } catch (error) {
    /* ignore */
  }
  return "jpg";
}

async function ping(tabId) {
  try {
    return await chrome.tabs.sendMessage(tabId, { type: "ACAYREAD_PING" });
  } catch (error) {
    return null;
  }
}

async function ensureInjected(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: CONTENT_FILES
  });
}

async function setBadge(tabId, active) {
  try {
    await chrome.action.setBadgeText({ tabId, text: active ? "阅" : "" });
  } catch (error) {
    /* tab may be gone */
  }
  try {
    await chrome.action.setBadgeBackgroundColor({ tabId, color: "#8a6d3b" });
  } catch (error) {
    /* tab may be gone */
  }
}

async function toggleTab(tabId) {
  const tab = await chrome.tabs.get(tabId);
  if (!isReadableUrl(tab.url)) {
    return {
      ok: false,
      error: "restricted",
      message: "浏览器内部页面、扩展页和商店页面无法注入阅读器。"
    };
  }
  let response = await ping(tabId);
  if (!response) {
    try {
      await ensureInjected(tabId);
    } catch (error) {
      return {
        ok: false,
        error: "inject-failed",
        message:
          "无法注入当前页面。若是本地文件，请在扩展详情中开启“允许访问文件网址”。"
      };
    }
    response = await ping(tabId);
  }
  try {
    const result = await chrome.tabs.sendMessage(tabId, { type: "ACAYREAD_TOGGLE" });
    await setBadge(tabId, Boolean(result && result.open));
    return result || { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: "content-error",
      message: "阅读器未能加载，请刷新页面后重试。"
    };
  }
}

async function downloadText({ filename, text, mime }) {
  const url = `data:${mime || "text/plain"};charset=utf-8,${encodeURIComponent(
    String(text || "")
  )}`;
  const id = await chrome.downloads.download({
    url,
    filename: safeName(filename, "acayread.txt"),
    saveAs: true,
    conflictAction: "uniquify"
  });
  return { ok: Boolean(id) };
}

async function downloadImages({ urls, folder }) {
  const list = Array.isArray(urls)
    ? Array.from(new Set(urls.filter((url) => /^https?:/i.test(url)))).slice(0, 120)
    : [];
  if (!list.length) return { ok: false, error: "no-images" };
  const directory = `AcayRead/${safeName(folder, "images")}`;
  let started = 0;
  for (let index = 0; index < list.length; index += 1) {
    const url = list[index];
    const number = String(index + 1).padStart(2, "0");
    try {
      const id = await chrome.downloads.download({
        url,
        filename: `${directory}/image-${number}.${imageExtension(url)}`,
        saveAs: false,
        conflictAction: "uniquify"
      });
      if (id) started += 1;
    } catch (error) {
      /* keep downloading the rest */
    }
  }
  return { ok: started > 0, started, total: list.length };
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "acayread-open",
      title: "用镜月阅读阅读此页",
      contexts: ["page", "frame"]
    });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "acayread-open" && tab && tab.id >= 0) {
    toggleTab(tab.id);
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "toggle-reader") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id >= 0) await toggleTab(tab.id);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "loading") setBadge(tabId, false);
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return undefined;

  if (message.type === "ACAYREAD_TOGGLE") {
    const tabId = message.tabId || (sender.tab && sender.tab.id);
    if (!tabId && tabId !== 0) {
      sendResponse({ ok: false, error: "no-tab" });
      return undefined;
    }
    toggleTab(tabId).then(sendResponse);
    return true;
  }

  if (message.type === "ACAYREAD_STATUS") {
    const tabId = message.tabId;
    ping(tabId).then((response) => sendResponse(response || { ok: false }));
    return true;
  }

  if (message.type === "ACAYREAD_DOWNLOAD_TEXT") {
    downloadText(message)
      .then(sendResponse)
      .catch((error) => sendResponse({ ok: false, error: String(error) }));
    return true;
  }

  if (message.type === "ACAYREAD_DOWNLOAD_IMAGES") {
    downloadImages(message)
      .then(sendResponse)
      .catch((error) => sendResponse({ ok: false, error: String(error) }));
    return true;
  }

  return undefined;
});
