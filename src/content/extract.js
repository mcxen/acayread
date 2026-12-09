(function (root) {
  const ACAY = (root.ACAY = root.ACAY || {});

  const BLOCK_SELECTOR =
    "p,div,section,article,header,footer,main,aside,figure,figcaption,ul,ol,li,table,blockquote,pre,h1,h2,h3,h4,h5,h6,hr";
  const BLOCK_TAGS = new Set(
    BLOCK_SELECTOR.split(",").map((tag) => tag.toUpperCase())
  );
  const DROP_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEMPLATE",
    "SVG",
    "CANVAS",
    "FORM",
    "INPUT",
    "BUTTON",
    "SELECT",
    "TEXTAREA",
    "OBJECT",
    "EMBED",
    "LINK",
    "META",
    "BASE",
    "MAP",
    "AREA"
  ]);
  const NOISE_TAGS = new Set(["NAV", "ASIDE", "FOOTER", "HEADER", "DIALOG"]);
  const NOISE_TOKENS = new Set([
    "ad",
    "ads",
    "advert",
    "advertisement",
    "banner",
    "sponsor",
    "promo",
    "promotion",
    "share",
    "sharing",
    "social",
    "comment",
    "comments",
    "related",
    "recommend",
    "recommended",
    "newsletter",
    "subscribe",
    "subscription",
    "popup",
    "modal",
    "cookie",
    "consent",
    "sidebar",
    "toolbar",
    "breadcrumb",
    "qrcode",
    "qr",
    "reward",
    "donate",
    "copyright",
    "footer",
    "nav",
    "menu",
    "pagination",
    "pager",
    "login",
    "signup",
    "app-download",
    "download-app"
  ]);
  const NOISE_SELECTORS = [
    '[aria-hidden="true"]',
    '[hidden]',
    '[style*="display: none"]',
    '[style*="display:none"]',
    '[style*="visibility: hidden"]',
    "noscript",
    "script",
    "style",
    "iframe",
    "ins.adsbygoogle",
    ".qr_code_pc_outer",
    "#js_pc_qr_code",
    "#js_article_bottom_bar",
    "#js_top_ad_area",
    ".rich_media_tool",
    ".rich_media_area_extra",
    ".original_area_primary",
    ".reward_area",
    ".js_ad_link",
    ".weui-mask",
    ".weui-dialog",
    ".js_uneditable"
  ];

  const TEXT_LIMIT = 20000;

  function collapse(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
  }

  function textOf(node) {
    if (!node) return "";
    return collapse(node.innerText || node.textContent || "");
  }

  function metaContent(doc, selector) {
    const node = doc.querySelector(selector);
    return node ? collapse(node.getAttribute("content")) : "";
  }

  function absoluteUrl(raw, base) {
    if (!raw) return "";
    const value = String(raw).trim();
    if (!value || value === "#" || /^javascript:/i.test(value)) return "";
    if (/^data:image\//i.test(value)) return value;
    try {
      const url = new URL(value, base || "https://example.com/");
      if (!/^https?:$/i.test(url.protocol)) return "";
      return url.href;
    } catch (error) {
      return "";
    }
  }

  function normalizeImageSource(img, base) {
    const candidates = [
      img.getAttribute("data-src"),
      img.getAttribute("data-original"),
      img.getAttribute("data-actualsrc"),
      img.getAttribute("data-lazy-src"),
      img.getAttribute("src")
    ];
    for (const raw of candidates) {
      const url = absoluteUrl(raw, base);
      if (!url) continue;
      if (/^data:image\/(gif|svg\+xml)/i.test(url) && url.length < 4096) continue;
      return url;
    }
    return "";
  }

  function extractWeChat(doc) {
    const content = doc.querySelector("#js_content");
    if (!content || textOf(content).length < 30) return null;
    const account =
      textOf(doc.querySelector("#js_name")) ||
      textOf(doc.querySelector(".rich_media_meta_nickname")) ||
      textOf(doc.querySelector("#js_author_name"));
    return {
      site: "wechat",
      siteLabel: "微信公众号",
      title:
        textOf(doc.querySelector("#activity-name")) ||
        metaContent(doc, 'meta[property="og:title"]') ||
        doc.title,
      author: textOf(doc.querySelector("#js_author_name")) || "",
      account,
      published: textOf(doc.querySelector("#publish_time")) || "",
      location: textOf(doc.querySelector("#js_ip_wording")) || "",
      description: metaContent(doc, 'meta[name="description"]'),
      canonical:
        metaContent(doc, 'meta[property="og:url"]') ||
        (doc.location ? doc.location.href : ""),
      source: content,
      siteBase: "https://mp.weixin.qq.com/"
    };
  }

  function isNoiseNode(element) {
    const tag = element.tagName;
    if (NOISE_TAGS.has(tag)) return true;
    if (element.getAttribute("role") === "navigation") return true;
    const signature = [
      element.id || "",
      typeof element.className === "string" ? element.className : ""
    ]
      .join(" ")
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .toLowerCase();
    if (!signature.trim()) return false;
    return signature
      .split(/[^a-z0-9]+/)
      .filter(Boolean)
      .some((token) => NOISE_TOKENS.has(token));
  }

  function candidateScore(element, doc) {
    if (element.querySelectorAll("input,textarea,select").length > 4) return 0;
    const text = textOf(element);
    if (text.length < 180) return 0;
    const paragraphs = element.querySelectorAll("p");
    let paragraphText = 0;
    paragraphs.forEach((p) => {
      paragraphText += textOf(p).length;
    });
    const linkText = Array.from(element.querySelectorAll("a")).reduce(
      (sum, link) => sum + textOf(link).length,
      0
    );
    const density = text.length ? Math.min(1, linkText / text.length) : 1;
    let score = Math.min(text.length, TEXT_LIMIT) / 80 + paragraphs.length * 4;
    if (element.matches("article,main,[role='main']")) score += 45;
    const hint = `${element.id || ""} ${element.className || ""}`;
    if (/article|content|post|entry|story|prose|reader|正文/i.test(hint)) score += 35;
    score *= Math.max(0.15, 1 - density * 1.15);
    score -=
      element.querySelectorAll("nav,aside,footer,form,button").length * 6;
    if (paragraphText < 120 && paragraphs.length > 0) score *= 0.7;
    return score;
  }

  function extractGeneric(doc) {
    const candidates = Array.from(
      doc.querySelectorAll(
        "article, main, [role='main'], [itemprop='articleBody'], .article, .post, .entry-content, .post-content, .article-content, .content, #content, #main, .prose"
      )
    );
    if (candidates.length < 4) {
      Array.from(doc.querySelectorAll("div,section")).forEach((element) => {
        if (element.querySelectorAll("p").length >= 3) candidates.push(element);
      });
    }
    let best = null;
    let bestScore = 0;
    candidates.slice(0, 600).forEach((element) => {
      const score = candidateScore(element, doc);
      if (score > bestScore) {
        bestScore = score;
        best = element;
      }
    });
    if (!best || textOf(best).length < 220) {
      best = doc.body;
    }
    if (!best || textOf(best).length < 120) return null;

    const author =
      metaContent(doc, 'meta[name="author"]') ||
      textOf(doc.querySelector('[rel="author"], .author, .byline'));
    const published =
      metaContent(doc, 'meta[property="article:published_time"]') ||
      textOf(doc.querySelector("time[datetime]")) ||
      "";
    return {
      site: "generic",
      siteLabel: doc.location ? doc.location.hostname : "网页",
      title:
        metaContent(doc, 'meta[property="og:title"]') ||
        textOf(doc.querySelector("h1")) ||
        doc.title,
      author,
      account: doc.location ? doc.location.hostname : "",
      published,
      location: "",
      description:
        metaContent(doc, 'meta[name="description"]') ||
        metaContent(doc, 'meta[property="og:description"]'),
      canonical:
        metaContent(doc, 'meta[property="og:url"]') ||
        (doc.location ? doc.location.href : ""),
      source: best,
      siteBase: doc.location ? doc.location.href : ""
    };
  }

  function extract(doc) {
    return extractWeChat(doc) || extractGeneric(doc);
  }

  function markHeadings(source) {
    const doc = source.ownerDocument;
    const view = doc && doc.defaultView;
    if (!view || typeof view.getComputedStyle !== "function") return () => {};
    let baseSize = 17;
    try {
      baseSize = parseFloat(view.getComputedStyle(source).fontSize) || 17;
    } catch (error) {
      baseSize = 17;
    }
    const marked = [];
    Array.from(source.querySelectorAll("p,section,div,blockquote")).forEach(
      (element) => {
        if (element.querySelector(BLOCK_SELECTOR)) return;
        if (element.querySelector("img,table,pre")) return;
        const text = textOf(element);
        if (!text || text.length > 90) return;
        let style;
        try {
          style = view.getComputedStyle(element);
        } catch (error) {
          return;
        }
        const size = parseFloat(style.fontSize) || 0;
        const weight = parseInt(style.fontWeight, 10) || 400;
        let level = 0;
        if (size >= baseSize * 1.6) level = 2;
        else if (size >= baseSize * 1.32) level = 3;
        else if (size >= baseSize * 1.13 && weight >= 600) level = 3;
        if (!level && weight >= 700 && size >= baseSize * 1.05 && text.length < 40) {
          level = 4;
        }
        if (level) {
          element.setAttribute("data-acay-heading", String(level));
          marked.push(element);
        }
      }
    );
    return () => {
      marked.forEach((element) => element.removeAttribute("data-acay-heading"));
    };
  }

  function unwrap(element) {
    const parent = element.parentNode;
    if (!parent) return;
    while (element.firstChild) parent.insertBefore(element.firstChild, element);
    parent.removeChild(element);
  }

  function cleanTree(root, baseUrl, options) {
    const opts = options || {};
    NOISE_SELECTORS.forEach((selector) => {
      try {
        Array.from(root.querySelectorAll(selector)).forEach((node) => {
          if (node !== root) node.remove();
        });
      } catch (error) {
        /* ignore malformed selectors */
      }
    });

    const walker = root.ownerDocument.createTreeWalker(
      root,
      NodeFilter.SHOW_ELEMENT,
      null
    );
    const removals = [];
    const unwraps = [];
    while (walker.nextNode()) {
      const element = walker.currentNode;
      const tag = element.tagName;
      if (NOISE_TAGS.has(tag) && !element.closest("article")) {
        if (textOf(element).length < 60) removals.push(element);
        continue;
      }
      if (DROP_TAGS.has(tag)) {
        removals.push(element);
        continue;
      }
      if (tag === "IFRAME" || tag === "VIDEO") {
        const href = absoluteUrl(
          element.getAttribute("src") || element.getAttribute("data-src"),
          baseUrl
        );
        if (href && !/^https?:$/.test(href)) {
          const link = element.ownerDocument.createElement("a");
          link.setAttribute("href", href);
          link.textContent =
            tag === "VIDEO" ? "视频（点击打开）" : "嵌入内容（点击打开）";
          element.replaceWith(link);
        } else {
          removals.push(element);
        }
        continue;
      }
      if (tag.includes("-")) {
        const href = absoluteUrl(
          element.getAttribute("data-url") ||
            element.getAttribute("data-src") ||
            element.getAttribute("href"),
          baseUrl
        );
        if (href) {
          const link = element.ownerDocument.createElement("a");
          link.setAttribute("href", href);
          link.textContent = "多媒体内容（点击打开）";
          element.replaceWith(link);
        } else {
          removals.push(element);
        }
        continue;
      }
      if (opts.removeNoise !== false && isNoiseNode(element)) {
        if (textOf(element).length < 120 || element.querySelectorAll("p").length === 0) {
          removals.push(element);
          continue;
        }
      }
      if (tag === "SPAN" || tag === "FONT" || tag === "LABEL") {
        unwraps.push(element);
        continue;
      }
      if (tag === "IMG") {
        const src = normalizeImageSource(element, baseUrl);
        if (!src) {
          removals.push(element);
          continue;
        }
        const alt = collapse(element.getAttribute("alt"));
        const title = collapse(element.getAttribute("title"));
        Array.from(element.attributes).forEach((attribute) =>
          element.removeAttribute(attribute.name)
        );
        element.setAttribute("src", src);
        if (alt) element.setAttribute("alt", alt);
        if (title) element.setAttribute("title", title);
        continue;
      }
      if (tag === "A") {
        const href = absoluteUrl(element.getAttribute("href"), baseUrl);
        Array.from(element.attributes).forEach((attribute) =>
          element.removeAttribute(attribute.name)
        );
        if (href) {
          element.setAttribute("href", href);
          element.setAttribute("target", "_blank");
          element.setAttribute("rel", "noopener noreferrer");
        } else {
          unwraps.push(element);
        }
        continue;
      }
      if (tag === "TD" || tag === "TH") {
        const colspan = element.getAttribute("colspan");
        const rowspan = element.getAttribute("rowspan");
        Array.from(element.attributes).forEach((attribute) =>
          element.removeAttribute(attribute.name)
        );
        if (colspan) element.setAttribute("colspan", colspan);
        if (rowspan) element.setAttribute("rowspan", rowspan);
        continue;
      }
      if (tag === "TIME") {
        const datetime = element.getAttribute("datetime");
        Array.from(element.attributes).forEach((attribute) =>
          element.removeAttribute(attribute.name)
        );
        if (datetime) element.setAttribute("datetime", datetime);
        continue;
      }
      Array.from(element.attributes).forEach((attribute) => {
        if (attribute.name !== "data-acay-heading") {
          element.removeAttribute(attribute.name);
        }
      });
    }

    removals.forEach((element) => element.remove());
    unwraps.forEach((element) => {
      if (element.parentNode) unwrap(element);
    });
  }

  function convertHeadings(root) {
    Array.from(root.querySelectorAll("[data-acay-heading]")).forEach((element) => {
      const level = parseInt(element.getAttribute("data-acay-heading"), 10) || 3;
      const heading = root.ownerDocument.createElement(`h${Math.min(4, level)}`);
      while (element.firstChild) heading.appendChild(element.firstChild);
      element.replaceWith(heading);
    });
  }

  function renameToParagraph(element) {
    const doc = element.ownerDocument;
    if (element.tagName === "P") return element;
    if (element.parentElement && element.parentElement.tagName === "P") {
      unwrap(element);
      return null;
    }
    const paragraph = doc.createElement("p");
    while (element.firstChild) paragraph.appendChild(element.firstChild);
    element.replaceWith(paragraph);
    return paragraph;
  }

  function normalizeBlocks(root) {
    const containers = Array.from(
      root.querySelectorAll("div,section,article,header,footer,main,aside,figure")
    ).reverse();
    containers.forEach((element) => {
      if (!root.contains(element)) return;
      if (element.closest("pre,table,blockquote")) return;
      const hasBlock = element.querySelector(BLOCK_SELECTOR);
      if (hasBlock) {
        if (!textOf(element) && !element.querySelector("img,table,pre,blockquote")) {
          element.remove();
          return;
        }
        const hasDirectContent = Array.from(element.childNodes).some(
          (node) =>
            (node.nodeType === 3 && collapse(node.nodeValue)) ||
            (node.nodeType === 1 && !BLOCK_TAGS.has(node.tagName))
        );
        if (!hasDirectContent) unwrap(element);
        return;
      }
      if (element.tagName === "FIGURE") {
        if (!element.querySelector("img")) unwrap(element);
        return;
      }
      if (!textOf(element) && !element.querySelector("img")) {
        element.remove();
        return;
      }
      renameToParagraph(element);
    });

    Array.from(root.querySelectorAll("p")).forEach((paragraph) => {
      if (!textOf(paragraph) && !paragraph.querySelector("img")) {
        paragraph.remove();
        return;
      }
      const images = paragraph.querySelectorAll("img");
      if (images.length === 1 && !textOf(paragraph)) {
        paragraph.classList.add("acay-figure");
      }
    });

    Array.from(root.querySelectorAll("ul,ol")).forEach((list) => {
      if (!list.querySelector("li")) list.remove();
    });

    Array.from(root.querySelectorAll("table")).forEach((table) => {
      if (table.parentElement && table.parentElement.classList.contains("acay-table-wrap")) {
        return;
      }
      const wrapper = table.ownerDocument.createElement("div");
      wrapper.className = "acay-table-wrap";
      table.replaceWith(wrapper);
      wrapper.appendChild(table);
    });

    Array.from(root.querySelectorAll("a")).forEach((link) => {
      if (!textOf(link) && !link.querySelector("img")) unwrap(link);
    });
  }

  function sanitize(source, options) {
    const opts = options || {};
    const doc = source.ownerDocument;
    const baseUrl =
      opts.baseUrl || (doc.location ? doc.location.href : "https://example.com/");
    const releaseHeadings = markHeadings(source);
    const root = doc.createElement("div");
    try {
      root.appendChild(source.cloneNode(true));
    } finally {
      releaseHeadings();
    }
    cleanTree(root, baseUrl, opts);
    convertHeadings(root);
    normalizeBlocks(root);
    return root;
  }

  function countText(text) {
    const value = String(text || "");
    const cjk = (value.match(/[\u3400-\u9fff\uf900-\ufaff]/g) || []).length;
    const latin = (value.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
    const chars = cjk + latin;
    return {
      chars,
      cjk,
      words: latin,
      minutes: Math.max(1, Math.ceil(chars / 400))
    };
  }

  function toMarkdown(root, meta) {
    const lines = [];
    if (meta && meta.title) lines.push(`# ${meta.title}`, "");
    const info = [];
    if (meta && meta.account) info.push(meta.account);
    if (meta && meta.author) info.push(meta.author);
    if (meta && meta.published) info.push(meta.published);
    if (info.length) lines.push(`> ${info.join(" · ")}`, "");
    if (meta && meta.canonical) lines.push(`原文：${meta.canonical}`, "");

    function inline(node) {
      let output = "";
      node.childNodes.forEach((child) => {
        if (child.nodeType === 3) {
          output += child.nodeValue.replace(/\s+/g, " ");
          return;
        }
        if (child.nodeType !== 1) return;
        const tag = child.tagName;
        if (tag === "BR") {
          output += "  \n";
          return;
        }
        if (tag === "IMG") {
          const src = child.getAttribute("src") || "";
          const alt = child.getAttribute("alt") || "";
          output += `\n\n![${alt}](${src})\n\n`;
          return;
        }
        const inner = inline(child);
        if (tag === "STRONG" || tag === "B") output += `**${inner}**`;
        else if (tag === "EM" || tag === "I") output += `*${inner}*`;
        else if (tag === "CODE") output += `\`${inner}\``;
        else if (tag === "A") {
          const href = child.getAttribute("href");
          output += href ? `[${inner}](${href})` : inner;
        } else output += inner;
      });
      return output;
    }

    function block(node, depth) {
      const pad = "  ".repeat(depth || 0);
      node.childNodes.forEach((child) => {
        if (child.nodeType === 3) {
          const text = collapse(child.nodeValue);
          if (text) lines.push(text);
          return;
        }
        if (child.nodeType !== 1) return;
        const tag = child.tagName;
        if (/^H[1-6]$/.test(tag)) {
          lines.push("", `${"#".repeat(Number(tag[1]))} ${textOf(child)}`, "");
          return;
        }
        if (tag === "P") {
          const content = inline(child).trim();
          if (content) lines.push(content, "");
          return;
        }
        if (tag === "IMG") {
          lines.push(`![${child.getAttribute("alt") || ""}](${child.getAttribute("src") || ""})`, "");
          return;
        }
        if (tag === "BLOCKQUOTE") {
          const inner = [];
          const before = lines.length;
          block(child, 0);
          inner.push(...lines.splice(before));
          lines.push(
            ...inner
              .filter((line) => line.trim())
              .map((line) => `> ${line}`),
            ""
          );
          return;
        }
        if (tag === "PRE") {
          lines.push("```", child.textContent.replace(/\s+$/, ""), "```", "");
          return;
        }
        if (tag === "HR") {
          lines.push("---", "");
          return;
        }
        if (tag === "UL" || tag === "OL") {
          Array.from(child.children).forEach((li, index) => {
            const content = inline(li).trim().replace(/\s*\n\s*/g, " ");
            if (content) {
              lines.push(`${pad}${tag === "OL" ? `${index + 1}.` : "-"} ${content}`);
            }
          });
          lines.push("");
          return;
        }
        if (tag === "TABLE") {
          Array.from(child.querySelectorAll("tr")).forEach((row) => {
            const cells = Array.from(row.children).map((cell) =>
              inline(cell).trim().replace(/\|/g, "\\|").replace(/\n/g, " ")
            );
            if (cells.length) lines.push(`| ${cells.join(" | ")} |`);
          });
          lines.push("");
          return;
        }
        if (tag === "FIGURE" || tag === "DIV" || tag === "SECTION") {
          if (textOf(child) || child.querySelector("img,pre,blockquote,ul,ol,table")) {
            block(child, depth);
          }
          return;
        }
        const content = inline(child).trim();
        if (content) lines.push(content, "");
      });
    }

    block(root, 0);
    return lines
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .concat("\n");
  }

  ACAY.extract = extract;
  ACAY.sanitize = sanitize;
  ACAY.toMarkdown = toMarkdown;
  ACAY.countText = countText;
  ACAY.utils = {
    collapse,
    textOf,
    absoluteUrl,
    normalizeImageSource
  };
})(typeof window !== "undefined" ? window : globalThis);
