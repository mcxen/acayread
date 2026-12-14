if (typeof importScripts === "function" && !globalThis.ACAY) {
  importScripts("shared/prefs.js");
  importScripts("shared/ai.js");
}

const ACTION_API = chrome.action || chrome.browserAction;

const CONTENT_FILES = [
  "src/shared/prefs.js",
  "src/shared/theme.js",
  "src/shared/ai.js",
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
  if (chrome.scripting && chrome.scripting.executeScript) {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: CONTENT_FILES
    });
    return;
  }
  const executeLegacy = chrome.tabs && chrome.tabs["executeScript"];
  if (!executeLegacy) {
    throw new Error("No scripting API available");
  }
  for (const file of CONTENT_FILES) {
    await new Promise((resolve, reject) => {
      executeLegacy.call(chrome.tabs, tabId, { file }, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  }
}

async function setBadge(tabId, active) {
  if (!ACTION_API) return;
  try {
    if (ACTION_API.setBadgeText) {
      await ACTION_API.setBadgeText({ tabId, text: active ? "阅" : "" });
    }
  } catch (error) {
    /* tab may be gone */
  }
  try {
    if (ACTION_API.setBadgeBackgroundColor) {
      await ACTION_API.setBadgeBackgroundColor({ tabId, color: "#8a6d3b" });
    }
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
  const safeFilename = safeName(filename, "acayread.txt");
  const content = String(text || "");
  const type = `${mime || "text/plain"};charset=utf-8`;
  let blobUrl = "";
  if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function" && typeof Blob === "function") {
    try {
      blobUrl = URL.createObjectURL(new Blob([content], { type }));
    } catch (error) {
      blobUrl = "";
    }
  }
  const url = blobUrl || `data:${type},${encodeURIComponent(content)}`;
  try {
    const id = await chrome.downloads.download({
      url,
      filename: safeFilename,
      saveAs: true,
      conflictAction: "uniquify"
    });
    if (blobUrl) {
      setTimeout(() => {
        try {
          URL.revokeObjectURL(blobUrl);
        } catch (error) {
          /* ignore */
        }
      }, 60000);
    }
    return { ok: Boolean(id) };
  } catch (error) {
    if (blobUrl) {
      try {
        URL.revokeObjectURL(blobUrl);
      } catch (revokeError) {
        /* ignore */
      }
    }
    throw error;
  }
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

function hasOriginPermission(origin) {
  const origins = Array.isArray(origin) ? origin : [origin];
  if (!chrome.permissions || !origins.length) {
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    let index = 0;
    const next = () => {
      if (index >= origins.length) {
        resolve(false);
        return;
      }
      const value = origins[index];
      index += 1;
      chrome.permissions.contains({ origins: [value] }, (granted) => {
        if (chrome.runtime && chrome.runtime.lastError) {
          next();
          return;
        }
        if (granted) resolve(true);
        else next();
      });
    };
    next();
  });
}

async function callAi(config, messages, jsonMode) {
  const origin = ACAY.aiEndpointOrigin(config.endpoint);
  if (!(await hasOriginPermission(origin))) {
    return { ok: false, error: "permission", origin };
  }

  const headers = { "Content-Type": "application/json" };
  if (config.apiKey) {
    if (/azure\.com$/i.test(new URL(config.endpoint).hostname)) {
      headers["api-key"] = config.apiKey;
    } else {
      headers.Authorization = `Bearer ${config.apiKey}`;
    }
  }

  const baseBody = {
    model: config.model,
    messages,
    temperature: 0.2,
    max_tokens: 900
  };
  if (jsonMode) baseBody.response_format = { type: "json_object" };

  async function request(body) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(config.endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal
      });
      const text = await response.text();
      return { response, text };
    } finally {
      clearTimeout(timer);
    }
  }

  let result;
  try {
    result = await request(baseBody);
    if (
      !result.response.ok &&
      [400, 422].includes(result.response.status) &&
      baseBody.response_format
    ) {
      const fallback = Object.assign({}, baseBody);
      delete fallback.response_format;
      result = await request(fallback);
    }
  } catch (error) {
    return {
      ok: false,
      error: error && error.name === "AbortError" ? "timeout" : "network"
    };
  }

  if (!result.response.ok) {
    return {
      ok: false,
      error: "http",
      status: result.response.status,
      detail: String(result.text || "").slice(0, 240)
    };
  }

  let data;
  try {
    data = JSON.parse(result.text);
  } catch (error) {
    return { ok: false, error: "invalid-json" };
  }
  const content =
    (data.choices &&
      data.choices[0] &&
      data.choices[0].message &&
      data.choices[0].message.content) ||
    (data.choices && data.choices[0] && data.choices[0].text) ||
    "";
  if (!content) return { ok: false, error: "empty-response" };
  return { ok: true, content };
}

async function requestAiToc(article) {
  const config = await ACAY.readAiConfig();
  if (!config.enabled) return { ok: false, error: "disabled" };
  if (!article || !Array.isArray(article.blocks) || !article.blocks.length) {
    return { ok: false, error: "empty-article" };
  }
  const messages = ACAY.buildAiTocMessages({
    title: article.title,
    description: article.description,
    blocks: article.blocks,
    maxChars: config.maxChars
  });
  const result = await callAi(config, messages, true);
  if (!result.ok) return result;
  const sections = ACAY.parseAiSections(result.content);
  if (!sections) return { ok: false, error: "parse" };
  return { ok: true, sections, model: config.model };
}

async function testAi() {
  const config = await ACAY.readAiConfig();
  const result = await callAi(
    config,
    [
      {
        role: "user",
        content: "这是连接测试。请只回复 OK。"
      }
    ],
    false
  );
  if (!result.ok) return result;
  return { ok: true, model: config.model, reply: result.content.slice(0, 80) };
}

if (chrome.contextMenus) {
  chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.removeAll(() => {
      if (chrome.runtime && chrome.runtime.lastError) return;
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
}

if (chrome.commands && chrome.commands.onCommand) {
  chrome.commands.onCommand.addListener(async (command) => {
    if (command !== "toggle-reader") return;
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.id >= 0) await toggleTab(tab.id);
  });
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "loading") setBadge(tabId, false);
});

async function autoOpenFor(tabId, url) {
  const host = ACAY.hostOf(url);
  if (!host) return;
  let rules;
  try {
    rules = await ACAY.readSiteRules();
  } catch (error) {
    return;
  }
  const rule = rules[host];
  if (!rule || !rule.autoOpen) return;
  let schemeOrigin = "";
  try {
    const parsed = new URL(url);
    schemeOrigin = `${parsed.protocol}//${host}/*`;
  } catch (error) {
    return;
  }
  if (!(await hasOriginPermission(schemeOrigin))) return;
  let response = await ping(tabId);
  if (!response) {
    try {
      await ensureInjected(tabId);
    } catch (error) {
      return;
    }
    response = await ping(tabId);
  }
  if (!response || (response.state && response.state.open)) return;
  try {
    const result = await chrome.tabs.sendMessage(tabId, {
      type: "ACAYREAD_AUTO_OPEN"
    });
    if (result && result.open) await setBadge(tabId, true);
  } catch (error) {
    /* page may still be settling */
  }
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete" || !tab || !tab.url) return;
  autoOpenFor(tabId, tab.url);
});

async function setSiteAuto(message) {
  const host = String(message.host || "").trim().toLowerCase();
  if (!host) return { ok: false, message: "缺少站点信息" };
  const origins = ACAY.siteOrigins(host);
  if (message.on && !(await hasOriginPermission(origins))) {
    return { ok: false, needPermission: true, host, origins };
  }
  const rules = await ACAY.readSiteRules();
  const existing = rules[host];
  const rule = ACAY.normalizeSiteRule({
    host,
    remember: existing ? existing.remember : true,
    autoOpen: Boolean(message.on),
    prefs: message.prefs || (existing && existing.prefs) || {},
    updatedAt: Date.now()
  });
  if (!rule.remember && !rule.autoOpen) delete rules[host];
  else rules[host] = rule;
  await ACAY.writeSiteRules(rules);
  return { ok: true, rule: rules[host] || null };
}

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

  if (message.type === "ACAYREAD_SITE_AUTO") {
    setSiteAuto(message)
      .then(sendResponse)
      .catch((error) => sendResponse({ ok: false, message: String(error) }));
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

  if (message.type === "ACAYREAD_AI_TOC") {
    requestAiToc(message.article)
      .then(sendResponse)
      .catch((error) => sendResponse({ ok: false, error: String(error) }));
    return true;
  }

  if (message.type === "ACAYREAD_AI_TEST") {
    testAi()
      .then(sendResponse)
      .catch((error) => sendResponse({ ok: false, error: String(error) }));
    return true;
  }

  if (message.type === "ACAYREAD_OPEN_STUDIO") {
    chrome.tabs.create({
      url: chrome.runtime.getURL("src/options.html#studio")
    });
    sendResponse({ ok: true });
    return undefined;
  }

  if (message.type === "ACAYREAD_OPEN_AI") {
    chrome.tabs.create({
      url: chrome.runtime.getURL("src/options.html#ai")
    });
    sendResponse({ ok: true });
    return undefined;
  }

  if (message.type === "ACAYREAD_OPEN_OPTIONS") {
    const path = String(message.path || "");
    const safePath = /^src\/(options|studio)\.html(\?[^#]*)?$/.test(path)
      ? path
      : "src/options.html";
    chrome.tabs.create({ url: chrome.runtime.getURL(safePath) });
    sendResponse({ ok: true });
    return undefined;
  }

  return undefined;
});
