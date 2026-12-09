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

  const POSITIVE_HINTS =
    /article|body|content|entry|hentry|main|page|post|text|blog|story|prose|read|detail|正文|文章|内容/i;
  const NEGATIVE_HINTS =
    /(^|[-_\s])(ad|ads|advert|banner|combx|comment|community|disqus|footer|header|menu|nav|sidebar|side|share|social|sponsor|related|recommend|promo|widget|toolbar|breadcrumb|pagination|pager|modal|popup|cookie|consent|newsletter|subscribe|meta|byline|author|bio|date|tags|ranking|hot|cite|reference|references|reflist|footnote|footnotes|citation|mw-editsection|navbox|catlinks|printfooter|mw-jump|noprint|推荐|评论|广告|导航|侧栏|分享|标签|作者|时间|参考文献)([-_\s]|$)/i;
  const UNLIKELY_HINTS =
    /(^|[-_\s])(ad|ads|advert|banner|breadcrumb|combx|comment|community|disqus|footer|menu|nav|sidebar|related|remark|replies|social|sponsor|supplemental|pagination|pager|popup|cookie|consent|newsletter|subscribe|share|modal|toolbar|widget|cite|reference|references|reflist|footnote|footnotes|citation|mw-editsection|navbox|catlinks|printfooter|noprint)([-_\s]|$)/i;
  const OK_MAYBE_HINTS = /article|body|content|main|column|read|post|entry|story/i;
  const PHOTO_HINTS = /figure|photo|image|caption|gallery/i;
  const UNLIKELY_ROLES = new Set([
    "menu",
    "menubar",
    "complementary",
    "navigation",
    "alert",
    "alertdialog",
    "dialog",
    "banner",
    "contentinfo",
    "search"
  ]);
  const SCORING_BLOCK_SELECTOR =
    "p,pre,td,blockquote,h2,h3,h4,h5,h6";
  const TOP_CANDIDATE_TAGS = new Set([
    "DIV",
    "SECTION",
    "ARTICLE",
    "MAIN",
    "TD",
    "BLOCKQUOTE",
    "PRE"
  ]);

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

  function linkHref(doc, selector) {
    const node = doc.querySelector(selector);
    return node ? absoluteUrl(node.getAttribute("href"), doc.location ? doc.location.href : "") : "";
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

  function largestFromSrcset(srcset) {
    if (!srcset) return "";
    let best = "";
    let bestWeight = -1;
    String(srcset)
      .split(",")
      .forEach((part) => {
        const tokens = part.trim().split(/\s+/).filter(Boolean);
        if (!tokens.length) return;
        const weight = parseFloat(tokens[1]) || 1;
        if (weight >= bestWeight) {
          bestWeight = weight;
          best = tokens[0];
        }
      });
    return best;
  }

  function normalizeImageSource(img, base) {
    const picture = img.closest ? img.closest("picture") : null;
    const pictureSrcset = picture
      ? Array.from(picture.querySelectorAll("source"))
          .map((source) => largestFromSrcset(source.getAttribute("srcset")))
          .filter(Boolean)
          .pop() || ""
      : "";
    const candidates = [
      img.getAttribute("data-acay-picture-src"),
      img.getAttribute("data-src"),
      img.getAttribute("data-original"),
      img.getAttribute("data-actualsrc"),
      img.getAttribute("data-lazy-src"),
      largestFromSrcset(img.getAttribute("srcset")),
      pictureSrcset,
      img.getAttribute("src")
    ];
    for (const raw of candidates) {
      const url = absoluteUrl(raw, base);
      if (!url) continue;
      if (/^data:image\/(gif|png)/i.test(url) && url.length < 2048) continue;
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
      keywords:
        metaContent(doc, 'meta[name="keywords"]') ||
        metaContent(doc, 'meta[property="article:tag"]'),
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
    const role = (element.getAttribute("role") || "").toLowerCase();
    if (UNLIKELY_ROLES.has(role)) return true;
    return isUnlikelyCandidate(element);
  }

  function signatureOf(element) {
    const className =
      typeof element.className === "string"
        ? element.className
        : element.getAttribute("class") || "";
    return `${element.id || ""} ${className}`
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .toLowerCase();
  }

  function isUnlikelyCandidate(element) {
    if (!element || element.nodeType !== 1) return true;
    if (UNLIKELY_ROLES.has((element.getAttribute("role") || "").toLowerCase())) {
      return true;
    }
    const signature = signatureOf(element);
    if (!signature.trim()) return false;
    return UNLIKELY_HINTS.test(signature) && !OK_MAYBE_HINTS.test(signature);
  }

  function getClassWeight(element) {
    const signature = signatureOf(element);
    let weight = 0;
    if (POSITIVE_HINTS.test(signature)) weight += 25;
    if (NEGATIVE_HINTS.test(signature)) weight -= 25;
    if (PHOTO_HINTS.test(signature)) weight += 10;
    return weight;
  }

  function getLinkDensity(element) {
    const textLength = textOf(element).length;
    if (!textLength) return 0;
    let linkLength = 0;
    element.querySelectorAll("a").forEach((link) => {
      const href = link.getAttribute("href") || "";
      const coefficient = href.startsWith("#") ? 0.3 : 1;
      linkLength += textOf(link).length * coefficient;
    });
    return Math.min(1.5, linkLength / textLength);
  }

  function initNodeScore(element, scores) {
    let score = 0;
    switch (element.tagName) {
      case "DIV":
      case "ARTICLE":
      case "MAIN":
      case "SECTION":
        score += 5;
        break;
      case "PRE":
      case "TD":
      case "BLOCKQUOTE":
        score += 3;
        break;
      case "ADDRESS":
      case "OL":
      case "UL":
      case "DL":
      case "DD":
      case "DT":
      case "LI":
      case "FORM":
        score -= 3;
        break;
      case "H1":
      case "H2":
      case "H3":
      case "H4":
      case "H5":
      case "H6":
      case "TH":
        score -= 5;
        break;
      default:
        break;
    }
    score += getClassWeight(element);
    scores.set(element, score);
  }

  function getScoringBlocks(doc) {
    const blocks = Array.from(doc.querySelectorAll(SCORING_BLOCK_SELECTOR));
    Array.from(doc.querySelectorAll("div,section")).forEach((element) => {
      if (
        element.querySelector(
          "p,pre,td,blockquote,h2,h3,h4,h5,h6,div,section,article"
        )
      ) {
        return;
      }
      if (textOf(element).length >= 80) blocks.push(element);
    });
    return blocks.slice(0, 4000);
  }

  function scoreDocument(doc) {
    const scores = new Map();
    getScoringBlocks(doc).forEach((block) => {
      const text = textOf(block);
      if (text.length < 20) return;
      if (
        isUnlikelyCandidate(block) &&
        !block.closest("article,main,[role='main'],[itemprop='articleBody']")
      ) {
        return;
      }
      const commaCount = (text.match(/[,\uFF0C\u3001]/g) || []).length;
      const contentScore =
        1 + Math.min(Math.floor(text.length / 100), 3) + commaCount;
      let ancestor = block.parentElement;
      let level = 0;
      while (ancestor && level < 5) {
        if (ancestor.tagName === "BODY" || ancestor.tagName === "HTML") break;
        if (!scores.has(ancestor)) initNodeScore(ancestor, scores);
        const divider = level === 0 ? 1 : level === 1 ? 2 : level * 3;
        scores.set(ancestor, scores.get(ancestor) + contentScore / divider);
        ancestor = ancestor.parentElement;
        level += 1;
      }
    });
    return scores;
  }

  function finalCandidateScore(element, score) {
    const textLength = textOf(element).length;
    if (textLength < 80) return 0;
    let finalScore = score * (1 - getLinkDensity(element));
    const paragraphCount = element.querySelectorAll("p").length;
    const listCount = element.querySelectorAll("li").length;
    if (paragraphCount >= 3) finalScore *= 1.15;
    if (paragraphCount === 0 && listCount > 10) finalScore *= 0.55;
    if (listCount > paragraphCount * 8 && textLength > 1000) {
      finalScore *= 0.6;
    }
    finalScore *= 1 + (Math.min(textLength, 60000) / 60000) * 0.15;
    if (element.matches("article,main,[role='main']")) finalScore += 40;
    if (element.getAttribute("itemprop") === "articleBody") finalScore += 70;
    if (textLength < 220) finalScore *= 0.8;
    return finalScore;
  }

  function pickTopCandidate(scores) {
    let top = null;
    let best = 0;
    scores.forEach((score, element) => {
      if (!TOP_CANDIDATE_TAGS.has(element.tagName)) return;
      const finalScore = finalCandidateScore(element, score);
      if (finalScore > best) {
        best = finalScore;
        top = element;
      }
    });
    return { top, best };
  }

  function promoteTopCandidate(top, scores, topScore) {
    let current = top;
    let currentScore = topScore || Number.POSITIVE_INFINITY;
    let parent = top.parentElement;
    while (parent && parent.tagName !== "BODY") {
      if (scores.has(parent)) {
        const parentScore = finalCandidateScore(parent, scores.get(parent));
        if (parentScore <= currentScore) break;
        current = parent;
        currentScore = parentScore;
      }
      parent = parent.parentElement;
    }
    while (
      current.parentElement &&
      current.parentElement.tagName !== "BODY" &&
      current.parentElement.children.length === 1
    ) {
      current = current.parentElement;
    }
    return current;
  }

  function mergeSiblings(top, scores) {
    if (!top || !top.parentElement || top.tagName === "BODY") return top;
    const topScore = scores.get(top) || 0;
    if (!topScore) return top;
    const threshold = Math.max(10, topScore * 0.2);
    const wrapper = top.ownerDocument.createElement("div");
    const siblings = Array.from(top.parentElement.children);

    siblings.forEach((sibling) => {
      if (sibling === top) {
        wrapper.appendChild(sibling.cloneNode(true));
        return;
      }
      if (["SCRIPT", "STYLE", "LINK", "META", "BR", "HR"].includes(sibling.tagName)) {
        return;
      }
      const density = getLinkDensity(sibling);
      const siblingScore = scores.get(sibling) || 0;
      let bonus = 0;
      if (density < 0.05) bonus += 20;
      if (density >= 0.5) bonus -= 20;
      if (
        sibling.className &&
        top.className &&
        sibling.className === top.className
      ) {
        bonus += topScore * 0.2;
      }
      let append =
        siblingScore > 0 && siblingScore + bonus >= threshold;
      if (!append && sibling.tagName === "P") {
        const text = textOf(sibling);
        if (text.length > 80 && density < 0.25) append = true;
        else if (
          text.length > 0 &&
          text.length <= 80 &&
          density === 0 &&
          /[.!?。！？]/.test(text)
        ) {
          append = true;
        }
      }
      if (append) wrapper.appendChild(sibling.cloneNode(true));
    });

    return wrapper.children.length > 1 ? wrapper : top;
  }

  function extractTitle(doc) {
    const ogTitle = metaContent(doc, 'meta[property="og:title"]');
    const h1 = textOf(doc.querySelector("h1"));
    if (h1 && h1.length >= 4 && (!ogTitle || ogTitle.includes(h1) || h1.includes(ogTitle))) {
      return h1;
    }
    if (ogTitle) return ogTitle;
    const raw = textOf(doc.querySelector("title")) || doc.title || "";
    const parts = raw
      .split(/[|｜\-–—·:：]/)
      .map((part) => part.trim())
      .filter((part) => part.length >= 4);
    if (parts.length > 1) {
      return parts.sort((a, b) => b.length - a.length)[0];
    }
    return raw;
  }

  function extractGeneric(doc) {
    const scores = scoreDocument(doc);
    const picked = pickTopCandidate(scores);
    let top = picked.top;

    if (!top || picked.best < 15) {
      top = doc.querySelector(
        "article, main, [role='main'], [itemprop='articleBody']"
      );
    }
    if (!top) top = doc.body;
    if (!top) return null;

    top = promoteTopCandidate(top, scores, picked.best);
    const merged = mergeSiblings(top, scores);
    const best = merged || top;
    if (!best || textOf(best).length < 120) return null;

    const author =
      metaContent(doc, 'meta[name="author"]') ||
      textOf(
        doc.querySelector(
          '[rel="author"], [itemprop="author"], .author, .byline'
        )
      );
    const timeNode = doc.querySelector("time[datetime], time");
    const published =
      metaContent(doc, 'meta[property="article:published_time"]') ||
      metaContent(doc, 'meta[name="date"]') ||
      (timeNode
        ? timeNode.getAttribute("datetime") || textOf(timeNode)
        : "");
    return {
      site: "generic",
      siteLabel: doc.location ? doc.location.hostname : "网页",
      title: extractTitle(doc),
      author,
      account: doc.location ? doc.location.hostname : "",
      published,
      location: "",
      description:
        metaContent(doc, 'meta[name="description"]') ||
        metaContent(doc, 'meta[property="og:description"]'),
      keywords:
        metaContent(doc, 'meta[name="keywords"]') ||
        metaContent(doc, 'meta[property="article:tag"]'),
      canonical:
        linkHref(doc, 'link[rel="canonical"]') ||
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
      const bodyParagraph = source.querySelector("p");
      baseSize =
        parseFloat(view.getComputedStyle(bodyParagraph || source).fontSize) || 17;
    } catch (error) {
      baseSize = 17;
    }
    const marked = [];
    Array.from(source.querySelectorAll("p,section,div,blockquote")).forEach(
      (element) => {
        if (element.querySelector(BLOCK_SELECTOR)) return;
        if (element.querySelector("img,table,pre")) return;
        const text = textOf(element);
        if (!text || text.length > 70) return;
        if (/[。！？；，,]$/.test(text)) return;
        let style;
        try {
          style = view.getComputedStyle(element);
        } catch (error) {
          return;
        }
        const size = parseFloat(style.fontSize) || 0;
        const weight = parseInt(style.fontWeight, 10) || 400;
        let level = 0;
        if (size >= baseSize * 1.55) level = 2;
        else if (size >= baseSize * 1.3) level = 3;
        else if (size >= baseSize * 1.15 && weight >= 700 && text.length <= 40) {
          level = 3;
        } else if (size >= baseSize * 1.05 && weight >= 700 && text.length <= 24) {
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
        if (href && /^https?:/i.test(href)) {
          const link = element.ownerDocument.createElement("a");
          link.setAttribute("href", href);
          link.className = "acay-embed";
          link.textContent =
            tag === "VIDEO" ? "视频（点击打开）" : "嵌入内容（点击打开）";
          element.replaceWith(link);
        } else {
          removals.push(element);
        }
        continue;
      }
      if (tag === "PICTURE") {
        const pictureImage = element.querySelector("img");
        if (pictureImage) {
          const source = Array.from(element.querySelectorAll("source"))
            .map((item) => largestFromSrcset(item.getAttribute("srcset")))
            .filter(Boolean)
            .pop();
          if (source) {
            pictureImage.setAttribute("data-acay-picture-src", source);
          }
        }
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
        const width = parseInt(element.getAttribute("width"), 10);
        const height = parseInt(element.getAttribute("height"), 10);
        if ((width && width <= 2) || (height && height <= 2)) {
          removals.push(element);
          continue;
        }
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
        const keepForCleaning =
          opts.keepClasses &&
          (attribute.name === "class" || attribute.name === "id");
        if (attribute.name !== "data-acay-heading" && !keepForCleaning) {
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

  function isDataTable(table) {
    const rows = table.querySelectorAll("tr");
    const cells = table.querySelectorAll("td,th");
    return rows.length >= 2 && cells.length >= 4 && textOf(table).length >= 40;
  }

  function cleanConditionally(root) {
    const nodes = Array.from(
      root.querySelectorAll(
        "div,section,ul,ol,table,form,aside,header,footer,nav,figure"
      )
    ).reverse();
    nodes.forEach((element) => {
      if (!root.contains(element)) return;
      if (element.closest("pre,code")) return;
      if (element.tagName === "FIGURE" && element.querySelector("img")) return;
      if (element.tagName === "TABLE" && isDataTable(element)) return;
      if (element.tagName !== "TABLE" && element.closest("table")) return;
      if (element.tagName === "FORM") {
        element.remove();
        return;
      }
      const role = (element.getAttribute("role") || "").toLowerCase();
      const text = textOf(element);
      const density = getLinkDensity(element);
      const images = element.querySelectorAll("img,figure,video").length;
      const paragraphs = element.querySelectorAll("p").length;
      const listItems = element.querySelectorAll("li").length;
      const hasHeading = Boolean(
        element.querySelector("h1,h2,h3,h4,h5,h6")
      );
      const weight = getClassWeight(element);
      const isList = element.tagName === "UL" || element.tagName === "OL";

      if (UNLIKELY_ROLES.has(role) && text.length < 400) {
        element.remove();
        return;
      }
      if (/^(ad(vertising|vertisement)?|sponsored|promoted|广告|推广)$/i.test(text)) {
        element.remove();
        return;
      }
      if (!text && !images && !listItems) {
        element.remove();
        return;
      }
      if (weight < -5 && text.length < 240 && !images && !hasHeading) {
        element.remove();
        return;
      }
      if (
        density > (isList ? 0.7 : 0.5) &&
        text.length < 800 &&
        !images &&
        !hasHeading
      ) {
        element.remove();
        return;
      }
      if (
        text.length < 25 &&
        !images &&
        !listItems &&
        !hasHeading &&
        !element.querySelector("table")
      ) {
        element.remove();
      }
    });
  }

  function stripClasses(root) {
    root.querySelectorAll("[class],[id]").forEach((element) => {
      element.removeAttribute("class");
      element.removeAttribute("id");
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
    const bodyNode = root.querySelector("body");
    if (bodyNode) unwrap(bodyNode);
    cleanTree(root, baseUrl, Object.assign({}, opts, {
      keepClasses: Boolean(opts.aggressive)
    }));
    if (opts.aggressive) {
      cleanConditionally(root);
      stripClasses(root);
    }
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
