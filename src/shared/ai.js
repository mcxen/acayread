(function (root) {
  const ACAY = (root.ACAY = root.ACAY || {});

  const STORAGE_KEY = "acayAiConfig";
  const DEFAULT_ENDPOINT = "https://api.openai.com/v1/chat/completions";
  const DEFAULT_MODEL = "gpt-4o-mini";

  const DEFAULTS = {
    enabled: false,
    auto: true,
    endpoint: DEFAULT_ENDPOINT,
    model: DEFAULT_MODEL,
    apiKey: "",
    maxChars: 12000
  };

  function normalizeEndpoint(value) {
    let endpoint = String(value || "").trim();
    if (!endpoint) return DEFAULT_ENDPOINT;
    if (!/^https?:\/\//i.test(endpoint)) endpoint = `https://${endpoint}`;
    try {
      const url = new URL(endpoint);
      if (!/^https?:$/.test(url.protocol)) return DEFAULT_ENDPOINT;
      let path = url.pathname.replace(/\/+$/, "");
      if (!path) path = "/v1";
      if (/\/v1$/i.test(path)) path += "/chat/completions";
      url.pathname = path;
      return url.href;
    } catch (error) {
      return DEFAULT_ENDPOINT;
    }
  }

  function normalizeAiConfig(raw) {
    const source = raw && typeof raw === "object" ? raw : {};
    const endpoint = normalizeEndpoint(source.endpoint);
    return {
      enabled: Boolean(source.enabled),
      auto: source.auto !== false,
      endpoint,
      model: String(source.model || DEFAULT_MODEL).trim().slice(0, 80) || DEFAULT_MODEL,
      apiKey: String(source.apiKey || "").trim().slice(0, 400),
      maxChars: Math.max(2000, Math.min(20000, Number(source.maxChars) || 12000))
    };
  }

  function readAiConfig() {
    return new Promise((resolve) => {
      if (!root.chrome || !chrome.storage || !chrome.storage.local) {
        resolve(normalizeAiConfig(DEFAULTS));
        return;
      }
      chrome.storage.local.get([STORAGE_KEY], (stored) => {
        resolve(normalizeAiConfig((stored && stored[STORAGE_KEY]) || DEFAULTS));
      });
    });
  }

  function writeAiConfig(config) {
    const normalized = normalizeAiConfig(config);
    return new Promise((resolve) => {
      if (!root.chrome || !chrome.storage || !chrome.storage.local) {
        resolve(normalized);
        return;
      }
      chrome.storage.local.set({ [STORAGE_KEY]: normalized }, () => resolve(normalized));
    });
  }

  function endpointOrigin(endpoint) {
    try {
      return new URL(normalizeEndpoint(endpoint)).origin + "/*";
    } catch (error) {
      return "";
    }
  }

  function buildAiTocMessages(article) {
    const blocks = Array.isArray(article.blocks) ? article.blocks : [];
    const limit = Number(article.maxChars) || 12000;
    const lines = [];
    let used = 0;
    blocks.forEach((block) => {
      const text = String(block.text || "").replace(/\s+/g, " ").trim();
      if (!text) return;
      const line = `[${block.i}] (${block.tag || "p"}) ${text.slice(0, 180)}`;
      if (used + line.length > limit) return;
      used += line.length;
      lines.push(line);
    });
    const system = `你是中文长文编辑，负责为阅读模式生成准确的章节目录。
只输出一个 JSON 对象，不要 Markdown 代码围栏，不要解释。格式：
{"sections":[{"title":"小节标题","level":2,"index":0}]}
规则：
- 每个 section 的 index 必须对应下面段落列表中的编号，表示该小节从哪一段开始。
- level 只能是 2、3 或 4。
- 标题要短（不超过 24 个汉字），忠于原文，不要编造原文没有的小节。
- 至少返回 2 个、最多 20 个 sections。
- 如果原文没有清晰的章节结构，返回 {"sections":[]}。`;
    const user = `文章标题：${article.title || "无标题"}\n${
      article.description ? `文章摘要：${article.description.slice(0, 300)}\n` : ""
    }\n段落列表：\n${lines.join("\n")}`;
    return [
      { role: "system", content: system },
      { role: "user", content: user }
    ];
  }

  function parseAiSections(raw) {
    let text = String(raw || "").trim();
    text = text
      .replace(/^```[a-zA-Z0-9]*\s*\n?/, "")
      .replace(/\n?```\s*$/, "")
      .trim();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      return null;
    }
    const sections = Array.isArray(parsed) ? parsed : parsed && parsed.sections;
    if (!Array.isArray(sections)) return null;
    const clean = sections
      .map((section) => ({
        title: String(section && section.title ? section.title : "").trim().slice(0, 60),
        level: Math.min(4, Math.max(2, Number(section && section.level) || 2)),
        index: Number(section && section.index)
      }))
      .filter(
        (section) =>
          section.title &&
          Number.isInteger(section.index) &&
          section.index >= 0
      )
      .slice(0, 20);
    return clean.length >= 2 ? clean : null;
  }

  ACAY.AI_DEFAULT = DEFAULTS;
  ACAY.AI_STORAGE_KEY = STORAGE_KEY;
  ACAY.normalizeAiConfig = normalizeAiConfig;
  ACAY.normalizeAiEndpoint = normalizeEndpoint;
  ACAY.readAiConfig = readAiConfig;
  ACAY.writeAiConfig = writeAiConfig;
  ACAY.aiEndpointOrigin = endpointOrigin;
  ACAY.buildAiTocMessages = buildAiTocMessages;
  ACAY.parseAiSections = parseAiSections;
})(typeof globalThis !== "undefined" ? globalThis : window);
