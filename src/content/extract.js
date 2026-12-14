(function (root) {
  const ACAY = (root.ACAY = root.ACAY || {});

  const BLOCK_SELECTOR =
    "p,div,section,article,header,footer,main,aside,figure,figcaption,ul,ol,li,table,blockquote,pre,h1,h2,h3,h4,h5,h6,hr";
  const BLOCK_TAGS = new Set(
    BLOCK_SELECTOR.split(",").map((tag) => tag.toUpperCase())
  );
  const SCORING_TAGS = new Set([
    "P",
    "PRE",
    "TD",
    "BLOCKQUOTE",
    "H2",
    "H3",
    "H4",
    "H5",
    "H6"
  ]);
  const SCORING_OR_CONTAINER_TAGS = new Set([
    "P",
    "PRE",
    "TD",
    "BLOCKQUOTE",
    "H2",
    "H3",
    "H4",
    "H5",
    "H6",
    "DIV",
    "SECTION",
    "ARTICLE"
  ]);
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
  const TEXT_SKIP_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEMPLATE",
    "SVG"
  ]);
  const NOISE_TAGS = new Set(["NAV", "ASIDE", "FOOTER", "HEADER", "DIALOG"]);
  const NOISE_SELECTORS = [
    '[aria-hidden="true"]',
    "[hidden]",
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
  const COMBINED_NOISE_SELECTOR = NOISE_SELECTORS.join(",");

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
  const TOP_CANDIDATE_TAGS = new Set([
    "DIV",
    "SECTION",
    "ARTICLE",
    "MAIN",
    "TD",
    "BLOCKQUOTE",
    "PRE"
  ]);
  const SKIP_SIBLING_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "LINK",
    "META",
    "BR",
    "HR"
  ]);
  const NORMALIZE_CONTAINER_TAGS = new Set([
    "DIV",
    "SECTION",
    "ARTICLE",
    "HEADER",
    "FOOTER",
    "MAIN",
    "ASIDE",
    "FIGURE"
  ]);
  const CONDITIONAL_TAGS = new Set([
    "DIV",
    "SECTION",
    "UL",
    "OL",
    "TABLE",
    "FORM",
    "ASIDE",
    "HEADER",
    "FOOTER",
    "NAV",
    "FIGURE"
  ]);

  const WHITESPACE_RE = /\s+/g;
  const COMMA_RE = /[,\uFF0C\u3001]/g;
  const SENTENCE_END_RE = /[.!?。！？]/;
  const HEADING_PUNCT_END_RE = /[。！？；，,]$/;

  function collapse(text) {
    if (!text) return "";
    return String(text).replace(WHITESPACE_RE, " ").trim();
  }

  // Use textContent instead of innerText to avoid synchronous browser layout reflows.
  function textOf(node) {
    if (!node) return "";
    return collapse(node.textContent || "");
  }

  function hasVisibleTextValue(raw) {
    if (!raw) return false;
    for (let i = 0; i < raw.length; i += 1) {
      const code = raw.charCodeAt(i);
      if (
        code > 32 &&
        code !== 160 &&
        !(code >= 8192 && code <= 8203) &&
        code !== 12288
      ) {
        return true;
      }
    }
    return false;
  }

  function hasVisibleText(node) {
    if (!node) return false;
    return hasVisibleTextValue(node.nodeType === 3 ? node.nodeValue : node.textContent);
  }

  function collapsedLength(text) {
    if (!text) return 0;
    let count = 0;
    let inSpace = true;
    for (let i = 0; i < text.length; i += 1) {
      const code = text.charCodeAt(i);
      const isWs =
        code <= 32 ||
        code === 160 ||
        (code >= 8192 && code <= 8203) ||
        code === 12288;
      if (isWs) {
        if (!inSpace) {
          count += 1;
          inSpace = true;
        }
      } else {
        count += 1;
        inSpace = false;
      }
    }
    if (inSpace && count > 0) count -= 1;
    return count;
  }

  function metaContent(doc, selector) {
    const node = doc.querySelector(selector);
    return node ? collapse(node.getAttribute("content")) : "";
  }

  function linkHref(doc, selector) {
    const node = doc.querySelector(selector);
    return node
      ? absoluteUrl(node.getAttribute("href"), doc.location ? doc.location.href : "")
      : "";
  }

  const CLEAN_HTTP_URL_RE = /^https?:\/\/[^/\s?#]+(?:\/[^\s]*)?$/i;

  function absoluteUrl(raw, base) {
    if (!raw) return "";
    const value = String(raw).trim();
    if (!value || value === "#" || /^javascript:/i.test(value)) return "";
    if (/^data:image\//i.test(value)) return value;
    if (CLEAN_HTTP_URL_RE.test(value) && value.indexOf("/", 8) !== -1 && value.indexOf("..") === -1) {
      return value;
    }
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
    const parts = String(srcset).split(",");
    for (let i = 0; i < parts.length; i += 1) {
      const tokens = parts[i].trim().split(/\s+/);
      if (!tokens.length || !tokens[0]) continue;
      const weight = parseFloat(tokens[1]) || 1;
      if (weight >= bestWeight) {
        bestWeight = weight;
        best = tokens[0];
      }
    }
    return best;
  }

  function normalizeImageSource(img, base) {
    const picture =
      img.parentElement && img.parentElement.tagName === "PICTURE"
        ? img.parentElement
        : img.closest
          ? img.closest("picture")
          : null;
    let pictureSrcset = "";
    if (picture) {
      const sources = picture.querySelectorAll("source");
      for (let i = sources.length - 1; i >= 0; i -= 1) {
        const candidate = largestFromSrcset(sources[i].getAttribute("srcset"));
        if (candidate) {
          pictureSrcset = candidate;
          break;
        }
      }
    }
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
    for (let i = 0; i < candidates.length; i += 1) {
      const url = absoluteUrl(candidates[i], base);
      if (!url) continue;
      if (/^data:image\/(gif|png)/i.test(url) && url.length < 2048) continue;
      return url;
    }
    return "";
  }

  function extractWeChat(doc) {
    const content = doc.querySelector("#js_content");
    if (!content || collapsedLength(content.textContent) < 30) return null;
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

  const CAMEL_RE = /([a-z0-9])([A-Z])/g;
  const UPPER_RE = /[A-Z]/;

  function signatureOf(element, sigCache) {
    if (sigCache && sigCache.has(element)) return sigCache.get(element);
    const id = element.id || "";
    const cls =
      typeof element.className === "string"
        ? element.className
        : element.getAttribute("class") || "";
    let sig = "";
    if (id || cls) {
      const raw = id && cls ? `${id} ${cls}` : id || cls;
      sig = UPPER_RE.test(raw) ? raw.replace(CAMEL_RE, "$1 $2").toLowerCase() : raw;
    }
    if (sigCache) sigCache.set(element, sig);
    return sig;
  }

  function isUnlikelyCandidate(element, sigCache) {
    if (!element || element.nodeType !== 1) return true;
    const role = (element.getAttribute("role") || "").toLowerCase();
    if (UNLIKELY_ROLES.has(role)) return true;
    const signature = signatureOf(element, sigCache);
    if (!signature) return false;
    return UNLIKELY_HINTS.test(signature) && !OK_MAYBE_HINTS.test(signature);
  }

  function isNoiseNode(element, sigCache) {
    if (NOISE_TAGS.has(element.tagName)) return true;
    return isUnlikelyCandidate(element, sigCache);
  }

  function getClassWeight(element, sigCache) {
    const signature = signatureOf(element, sigCache);
    if (!signature) return 0;
    let weight = 0;
    if (POSITIVE_HINTS.test(signature)) weight += 25;
    if (NEGATIVE_HINTS.test(signature)) weight -= 25;
    if (PHOTO_HINTS.test(signature)) weight += 10;
    return weight;
  }

  function initNodeScore(element, scores, sigCache) {
    let score = 0;
    switch (element.tagName) {
      case "DIV":
      case "ARTICLE":
      case "MAIN":
      case "SECTION":
        score = 5;
        break;
      case "PRE":
      case "TD":
      case "BLOCKQUOTE":
        score = 3;
        break;
      case "ADDRESS":
      case "OL":
      case "UL":
      case "DL":
      case "DD":
      case "DT":
      case "LI":
      case "FORM":
        score = -3;
        break;
      case "H1":
      case "H2":
      case "H3":
      case "H4":
      case "H5":
      case "H6":
      case "TH":
        score = -5;
        break;
      default:
        break;
    }
    score += getClassWeight(element, sigCache);
    scores.set(element, score);
    return score;
  }

  /**
   * Compute subtree metrics (textLen, linkLen, pCount, liCount, hasScoringChild)
   * and collect scoring blocks in a single O(N) post-order traversal without
   * triggering layout reflows or nested querySelectorAll scans.
   */
  function analyzeDocumentTree(root, skipScriptText) {
    const stats = new Map();
    const scoringBlocks = [];
    const sigCache = new Map();

    function visit(node, inMainContainer, inAnchor, anchorCoef) {
      let textLen = 0;
      let linkLen = 0;
      let pCount = 0;
      let liCount = 0;
      let hasScoringDescendant = false;

      const tag = node.tagName;
      if (skipScriptText && TEXT_SKIP_TAGS.has(tag)) {
        return { textLen: 0, linkLen: 0, pCount: 0, liCount: 0, hasScoringDescendant: false };
      }

      const nextInMain =
        inMainContainer ||
        tag === "ARTICLE" ||
        tag === "MAIN" ||
        node.getAttribute("role") === "main" ||
        node.getAttribute("itemprop") === "articleBody";

      let nextInAnchor = inAnchor;
      let nextAnchorCoef = anchorCoef;
      if (tag === "A") {
        nextInAnchor = true;
        const href = node.getAttribute("href") || "";
        nextAnchorCoef = href.charCodeAt(0) === 35 ? 0.3 : 1;
      }

      for (let child = node.firstChild; child; child = child.nextSibling) {
        if (child.nodeType === 3) {
          const len = collapsedLength(child.nodeValue);
          textLen += len;
          if (nextInAnchor) linkLen += len * nextAnchorCoef;
        } else if (child.nodeType === 1) {
          const childStat = visit(child, nextInMain, nextInAnchor, nextAnchorCoef);
          textLen += childStat.textLen;
          linkLen += childStat.linkLen;
          pCount += childStat.pCount;
          liCount += childStat.liCount;
          if (
            childStat.hasScoringDescendant ||
            SCORING_OR_CONTAINER_TAGS.has(child.tagName)
          ) {
            hasScoringDescendant = true;
          }
        }
      }

      if (tag === "P") pCount += 1;
      else if (tag === "LI") liCount += 1;

      const isScoringTag = SCORING_TAGS.has(tag);
      const isLeafContainer =
        (tag === "DIV" || tag === "SECTION") &&
        !hasScoringDescendant &&
        textLen >= 80;

      if ((isScoringTag || isLeafContainer) && scoringBlocks.length < 4000) {
        scoringBlocks.push({ node, textLen, inMainContainer: nextInMain });
      }

      const stat = {
        textLen,
        linkLen: Math.min(textLen * 1.5, linkLen),
        pCount,
        liCount,
        hasScoringDescendant
      };
      stats.set(node, stat);
      return stat;
    }

    if (root) visit(root, false, false, 1);
    return { stats, scoringBlocks, sigCache };
  }

  function linkDensityFromStats(element, stats) {
    const stat = stats.get(element);
    if (!stat || !stat.textLen) return 0;
    return Math.min(1.5, stat.linkLen / stat.textLen);
  }

  function scoreDocument(doc) {
    const root = doc.body || doc.documentElement;
    const { stats, scoringBlocks, sigCache } = analyzeDocumentTree(root, true);
    const scores = new Map();

    for (let i = 0; i < scoringBlocks.length; i += 1) {
      const { node: block, textLen, inMainContainer } = scoringBlocks[i];
      if (textLen < 20) continue;
      if (isUnlikelyCandidate(block, sigCache) && !inMainContainer) continue;

      const text = collapse(block.textContent || "");
      const commas = text.match(COMMA_RE);
      const commaCount = commas ? commas.length : 0;
      const contentScore =
        1 + Math.min(Math.floor(text.length / 100), 3) + commaCount;

      let ancestor = block.parentElement;
      let level = 0;
      while (ancestor && level < 5) {
        const aTag = ancestor.tagName;
        if (aTag === "BODY" || aTag === "HTML") break;
        let current = scores.get(ancestor);
        if (current === undefined) {
          current = initNodeScore(ancestor, scores, sigCache);
        }
        const divider = level === 0 ? 1 : level === 1 ? 2 : level * 3;
        scores.set(ancestor, current + contentScore / divider);
        ancestor = ancestor.parentElement;
        level += 1;
      }
    }

    return { scores, stats };
  }

  function finalCandidateScore(element, score, stats) {
    const stat = stats.get(element);
    const textLength = stat ? stat.textLen : collapsedLength(element.textContent);
    if (textLength < 80) return 0;
    const density = stat && stat.textLen ? Math.min(1.5, stat.linkLen / stat.textLen) : 0;
    let finalScore = score * (1 - density);
    const paragraphCount = stat ? stat.pCount : 0;
    const listCount = stat ? stat.liCount : 0;
    if (paragraphCount >= 3) finalScore *= 1.15;
    if (paragraphCount === 0 && listCount > 10) finalScore *= 0.55;
    if (listCount > paragraphCount * 8 && textLength > 1000) {
      finalScore *= 0.6;
    }
    finalScore *= 1 + (Math.min(textLength, 60000) / 60000) * 0.15;
    const tag = element.tagName;
    if (tag === "ARTICLE" || tag === "MAIN" || element.getAttribute("role") === "main") {
      finalScore += 40;
    }
    if (element.getAttribute("itemprop") === "articleBody") finalScore += 70;
    if (textLength < 220) finalScore *= 0.8;
    return finalScore;
  }

  function pickTopCandidate(scores, stats) {
    let top = null;
    let best = 0;
    scores.forEach((score, element) => {
      if (!TOP_CANDIDATE_TAGS.has(element.tagName)) return;
      const finalScore = finalCandidateScore(element, score, stats);
      if (finalScore > best) {
        best = finalScore;
        top = element;
      }
    });
    return { top, best };
  }

  function promoteTopCandidate(top, scores, topScore, stats) {
    let current = top;
    let currentScore = topScore || Number.POSITIVE_INFINITY;
    let parent = top.parentElement;
    while (parent && parent.tagName !== "BODY") {
      if (scores.has(parent)) {
        const parentScore = finalCandidateScore(parent, scores.get(parent), stats);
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

  function mergeSiblings(top, scores, stats) {
    if (!top || !top.parentElement || top.tagName === "BODY") return top;
    const topScore = scores.get(top) || 0;
    if (!topScore) return top;
    const threshold = Math.max(10, topScore * 0.2);
    const wrapper = top.ownerDocument.createElement("div");
    const siblings = top.parentElement.children;

    for (let i = 0; i < siblings.length; i += 1) {
      const sibling = siblings[i];
      if (sibling === top) {
        wrapper.appendChild(sibling.cloneNode(true));
        continue;
      }
      if (SKIP_SIBLING_TAGS.has(sibling.tagName)) continue;

      const density = linkDensityFromStats(sibling, stats);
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
      let append = siblingScore > 0 && siblingScore + bonus >= threshold;
      if (!append && sibling.tagName === "P") {
        const stat = stats.get(sibling);
        const textLen = stat ? stat.textLen : collapsedLength(sibling.textContent);
        if (textLen > 80 && density < 0.25) append = true;
        else if (
          textLen > 0 &&
          textLen <= 80 &&
          density === 0 &&
          SENTENCE_END_RE.test(sibling.textContent || "")
        ) {
          append = true;
        }
      }
      if (append) wrapper.appendChild(sibling.cloneNode(true));
    }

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
    const { scores, stats } = scoreDocument(doc);
    const picked = pickTopCandidate(scores, stats);
    let top = picked.top;

    if (!top || picked.best < 15) {
      top = doc.querySelector(
        "article, main, [role='main'], [itemprop='articleBody']"
      );
    }
    if (!top) top = doc.body;
    if (!top) return null;

    top = promoteTopCandidate(top, scores, picked.best, stats);
    const merged = mergeSiblings(top, scores, stats);
    const best = merged || top;
    const bestLen = best ? collapsedLength(best.textContent) : 0;
    if (!best || bestLen < 120) return null;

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

  const HEADING_CANDIDATE_TAGS = new Set(["P", "SECTION", "DIV", "BLOCKQUOTE"]);

  /**
   * Identify visually styled subheadings on the live source without interleaving
   * DOM writes or mutating the live page DOM. Returns a Map<preOrderIndex, level>
   * to apply directly to the cloned tree.
   */
  function detectVisualHeadings(source) {
    const doc = source.ownerDocument;
    const view = doc && doc.defaultView;
    if (!view || typeof view.getComputedStyle !== "function") return null;

    const candidates = [];
    let bodyParagraph = null;
    let preOrder = 0;

    function scan(element) {
      const idx = preOrder;
      preOrder += 1;
      const tag = element.tagName;
      if (!bodyParagraph && tag === "P") bodyParagraph = element;

      let hasBlockedChild = false;
      for (let child = element.firstElementChild; child; child = child.nextElementSibling) {
        const childHasBlocked = scan(child);
        const cTag = child.tagName;
        if (
          childHasBlocked ||
          BLOCK_TAGS.has(cTag) ||
          cTag === "IMG" ||
          cTag === "TABLE" ||
          cTag === "PRE"
        ) {
          hasBlockedChild = true;
        }
      }

      if (!hasBlockedChild && HEADING_CANDIDATE_TAGS.has(tag)) {
        const text = textOf(element);
        if (text && text.length <= 70 && !HEADING_PUNCT_END_RE.test(text)) {
          candidates.push({ idx, element, length: text.length });
        }
      }
      return hasBlockedChild;
    }

    scan(source);
    if (!candidates.length) return null;

    let baseSize = 17;
    try {
      baseSize =
        parseFloat(view.getComputedStyle(bodyParagraph || source).fontSize) || 17;
    } catch (error) {
      baseSize = 17;
    }

    const headingMap = new Map();
    for (let i = 0; i < candidates.length; i += 1) {
      const { idx, element, length } = candidates[i];
      let style;
      try {
        style = view.getComputedStyle(element);
      } catch (error) {
        continue;
      }
      const size = parseFloat(style.fontSize) || 0;
      const weight = parseInt(style.fontWeight, 10) || 400;
      let level = 0;
      if (size >= baseSize * 1.55) level = 2;
      else if (size >= baseSize * 1.3) level = 3;
      else if (size >= baseSize * 1.15 && weight >= 700 && length <= 40) {
        level = 3;
      } else if (size >= baseSize * 1.05 && weight >= 700 && length <= 24) {
        level = 4;
      }
      if (level) headingMap.set(idx, level);
    }

    return headingMap.size ? headingMap : null;
  }

  function applyHeadingMap(clonedSource, headingMap) {
    if (!headingMap || !headingMap.size) return;
    let remaining = headingMap.size;
    let preOrder = 0;

    function walk(element) {
      const idx = preOrder;
      preOrder += 1;
      const level = headingMap.get(idx);
      if (level) {
        element.setAttribute("data-acay-heading", String(level));
        remaining -= 1;
        if (remaining === 0) return;
      }
      for (let child = element.firstElementChild; child; child = child.nextElementSibling) {
        walk(child);
        if (remaining === 0) return;
      }
    }

    walk(clonedSource);
  }

  function unwrap(element) {
    const parent = element.parentNode;
    if (!parent) return;
    const first = element.firstChild;
    if (!first) {
      parent.removeChild(element);
      return;
    }
    if (!first.nextSibling) {
      parent.replaceChild(first, element);
      return;
    }
    const frag = element.ownerDocument.createDocumentFragment();
    while (element.firstChild) frag.appendChild(element.firstChild);
    parent.replaceChild(frag, element);
  }

  const INLINE_HIDE_RE = /(?:display\s*:\s*none|visibility\s*:\s*hidden)/i;
  const NOISE_ID_SET = new Set([
    "js_pc_qr_code",
    "js_article_bottom_bar",
    "js_top_ad_area"
  ]);
  const NOISE_CLASS_RE =
    /(?:^|\s)(?:qr_code_pc_outer|rich_media_tool|rich_media_area_extra|original_area_primary|reward_area|js_ad_link|weui-mask|weui-dialog|js_uneditable)(?:\s|$)/;

  function isMatchedNoiseElement(element) {
    const tag = element.tagName;
    if (tag === "NOSCRIPT" || tag === "SCRIPT" || tag === "STYLE") return true;
    if (element.hasAttribute("hidden")) return true;
    if (element.getAttribute("aria-hidden") === "true") return true;
    const style = element.getAttribute("style");
    if (style && INLINE_HIDE_RE.test(style)) return true;
    if (element.id && NOISE_ID_SET.has(element.id)) return true;
    const cls = typeof element.className === "string" ? element.className : "";
    if (cls) {
      if (NOISE_CLASS_RE.test(cls)) return true;
      if (tag === "INS" && /(?:^|\s)adsbygoogle(?:\s|$)/.test(cls)) return true;
    }
    return false;
  }

  function stripAttributesExcept(element, keepA, keepB, keepC) {
    const attrs = element.attributes;
    for (let i = attrs.length - 1; i >= 0; i -= 1) {
      const name = attrs[i].name;
      if (name !== keepA && name !== keepB && name !== keepC) {
        element.removeAttribute(name);
      }
    }
  }

  function cleanTree(root, baseUrl, options) {
    const opts = options || {};
    const doc = root.ownerDocument;
    const removeNoise = opts.removeNoise !== false;
    const keepClasses = Boolean(opts.keepClasses);
    const sigCache = new Map();

    const removals = [];
    const unwraps = [];
    const replacements = [];

    function walk(element, insideArticle) {
      const tag = element.tagName;
      const nextInsideArticle = insideArticle || tag === "ARTICLE";

      if (element !== root) {
        if (isMatchedNoiseElement(element)) {
          removals.push(element);
          return;
        }
        if (NOISE_TAGS.has(tag) && !insideArticle) {
          if (collapsedLength(element.textContent) < 60) {
            removals.push(element);
            return;
          }
        }
        if (DROP_TAGS.has(tag)) {
          removals.push(element);
          return;
        }
        if (tag === "IFRAME" || tag === "VIDEO") {
          const href = absoluteUrl(
            element.getAttribute("src") || element.getAttribute("data-src"),
            baseUrl
          );
          if (href && /^https?:/i.test(href)) {
            const link = doc.createElement("a");
            link.setAttribute("href", href);
            link.className = "acay-embed";
            link.textContent =
              tag === "VIDEO" ? "视频（点击打开）" : "嵌入内容（点击打开）";
            replacements.push([element, link]);
          } else {
            removals.push(element);
          }
          return;
        }
        if (tag === "PICTURE") {
          const pictureImage = element.querySelector("img");
          if (pictureImage) {
            const sources = element.querySelectorAll("source");
            for (let i = sources.length - 1; i >= 0; i -= 1) {
              const source = largestFromSrcset(sources[i].getAttribute("srcset"));
              if (source) {
                pictureImage.setAttribute("data-acay-picture-src", source);
                break;
              }
            }
          }
        }
        if (tag.indexOf("-") !== -1) {
          const href = absoluteUrl(
            element.getAttribute("data-url") ||
              element.getAttribute("data-src") ||
              element.getAttribute("href"),
            baseUrl
          );
          if (href) {
            const link = doc.createElement("a");
            link.setAttribute("href", href);
            link.textContent = "多媒体内容（点击打开）";
            replacements.push([element, link]);
          } else {
            removals.push(element);
          }
          return;
        }
        if (removeNoise && isNoiseNode(element, sigCache)) {
          if (
            collapsedLength(element.textContent) < 120 ||
            !element.querySelector("p")
          ) {
            removals.push(element);
            return;
          }
        }
        if (tag === "SPAN" || tag === "FONT" || tag === "LABEL") {
          unwraps.push(element);
        } else if (tag === "IMG") {
          const width = parseInt(element.getAttribute("width"), 10);
          const height = parseInt(element.getAttribute("height"), 10);
          if ((width && width <= 2) || (height && height <= 2)) {
            removals.push(element);
            return;
          }
          const src = normalizeImageSource(element, baseUrl);
          if (!src) {
            removals.push(element);
            return;
          }
          const alt = collapse(element.getAttribute("alt"));
          const title = collapse(element.getAttribute("title"));
          stripAttributesExcept(element, "", "");
          element.setAttribute("src", src);
          if (alt) element.setAttribute("alt", alt);
          if (title) element.setAttribute("title", title);
          return;
        } else if (tag === "A") {
          const href = absoluteUrl(element.getAttribute("href"), baseUrl);
          stripAttributesExcept(element, "", "");
          if (href) {
            element.setAttribute("href", href);
            element.setAttribute("target", "_blank");
            element.setAttribute("rel", "noopener noreferrer");
          } else {
            unwraps.push(element);
          }
        } else if (tag === "TD" || tag === "TH") {
          const colspan = element.getAttribute("colspan");
          const rowspan = element.getAttribute("rowspan");
          stripAttributesExcept(element, "", "");
          if (colspan) element.setAttribute("colspan", colspan);
          if (rowspan) element.setAttribute("rowspan", rowspan);
        } else if (tag === "TIME") {
          const datetime = element.getAttribute("datetime");
          stripAttributesExcept(element, "", "");
          if (datetime) element.setAttribute("datetime", datetime);
        } else {
          stripAttributesExcept(
            element,
            "data-acay-heading",
            keepClasses ? "class" : "",
            keepClasses ? "id" : ""
          );
        }
      }

      for (let child = element.firstElementChild; child; child = child.nextElementSibling) {
        walk(child, nextInsideArticle);
      }
    }

    walk(root, false);

    for (let i = 0; i < replacements.length; i += 1) {
      const [oldNode, newNode] = replacements[i];
      if (oldNode.parentNode) oldNode.replaceWith(newNode);
    }
    for (let i = 0; i < removals.length; i += 1) {
      if (removals[i].parentNode) removals[i].remove();
    }
    for (let i = unwraps.length - 1; i >= 0; i -= 1) {
      if (unwraps[i].parentNode) unwrap(unwraps[i]);
    }
  }

  function convertHeadings(root) {
    const nodes = root.querySelectorAll("[data-acay-heading]");
    for (let i = 0; i < nodes.length; i += 1) {
      const element = nodes[i];
      const level = parseInt(element.getAttribute("data-acay-heading"), 10) || 3;
      const heading = root.ownerDocument.createElement(`h${Math.min(4, level)}`);
      while (element.firstChild) heading.appendChild(element.firstChild);
      element.replaceWith(heading);
    }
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

  /**
   * Single bottom-up pass for normalizing wrapper divs/sections, wrapping tables,
   * dropping empty paragraphs/lists, and marking figure-only paragraphs.
   */
  function normalizeBlocks(root) {
    const doc = root.ownerDocument;

    function visit(element, inProtected) {
      const tag = element.tagName;
      const childProtected =
        inProtected || tag === "PRE" || tag === "TABLE" || tag === "BLOCKQUOTE";

      let hasBlock = false;
      let hasMedia = tag === "IMG" || tag === "TABLE" || tag === "PRE" || tag === "BLOCKQUOTE";
      let hasImage = tag === "IMG";
      let hasListItem = tag === "LI";
      let child = element.firstElementChild;

      while (child) {
        const next = child.nextElementSibling;
        const childInfo = visit(child, childProtected);
        if (childInfo.present) {
          if (childInfo.hasBlock || BLOCK_TAGS.has(childInfo.tag)) hasBlock = true;
          if (childInfo.hasMedia) hasMedia = true;
          if (childInfo.hasImage) hasImage = true;
          if (childInfo.hasListItem) hasListItem = true;
        }
        child = next;
      }

      if (element === root) {
        return { present: true, tag, hasBlock, hasMedia, hasImage, hasListItem };
      }

      if (!inProtected && NORMALIZE_CONTAINER_TAGS.has(tag)) {
        if (hasBlock) {
          if (!hasVisibleText(element) && !hasMedia) {
            element.remove();
            return { present: false };
          }
          let hasDirectContent = false;
          for (let n = element.firstChild; n; n = n.nextSibling) {
            if (n.nodeType === 3 && hasVisibleText(n)) {
              hasDirectContent = true;
              break;
            }
            if (n.nodeType === 1 && !BLOCK_TAGS.has(n.tagName)) {
              hasDirectContent = true;
              break;
            }
          }
          if (!hasDirectContent) {
            unwrap(element);
            return { present: true, tag, hasBlock, hasMedia, hasImage, hasListItem };
          }
          return { present: true, tag, hasBlock, hasMedia, hasImage, hasListItem };
        }
        if (tag === "FIGURE") {
          if (!hasImage) unwrap(element);
          return { present: true, tag, hasBlock, hasMedia, hasImage, hasListItem };
        }
        if (!hasVisibleText(element) && !hasImage) {
          element.remove();
          return { present: false };
        }
        renameToParagraph(element);
        return { present: true, tag: "P", hasBlock: true, hasMedia, hasImage, hasListItem };
      }

      if (tag === "P") {
        if (!hasVisibleText(element) && !hasImage) {
          element.remove();
          return { present: false };
        }
        if (hasImage && !hasVisibleText(element)) {
          const imgs = element.querySelectorAll("img");
          if (imgs.length === 1) element.classList.add("acay-figure");
        }
      } else if (tag === "UL" || tag === "OL") {
        if (!hasListItem) {
          element.remove();
          return { present: false };
        }
      } else if (tag === "TABLE") {
        if (
          !element.parentElement ||
          !element.parentElement.classList.contains("acay-table-wrap")
        ) {
          const wrapper = doc.createElement("div");
          wrapper.className = "acay-table-wrap";
          element.replaceWith(wrapper);
          wrapper.appendChild(element);
        }
      } else if (tag === "A") {
        if (!hasVisibleText(element) && !hasImage) {
          unwrap(element);
        }
      }

      return { present: true, tag, hasBlock, hasMedia, hasImage, hasListItem };
    }

    visit(root, false);
  }

  function isDataTable(table, textLen) {
    let rowCount = 0;
    let cellCount = 0;
    const stack = [table];
    while (stack.length) {
      const node = stack.pop();
      for (let c = node.firstElementChild; c; c = c.nextElementSibling) {
        const cTag = c.tagName;
        if (cTag === "TR") rowCount += 1;
        else if (cTag === "TD" || cTag === "TH") cellCount += 1;
        if (cTag !== "TABLE") stack.push(c);
      }
    }
    return rowCount >= 2 && cellCount >= 4 && textLen >= 40;
  }

  const HEADING_TAGS = new Set(["H1", "H2", "H3", "H4", "H5", "H6"]);
  const AD_TEXT_RE = /^(ad(vertising|vertisement)?|sponsored|promoted|广告|推广)$/i;

  /**
   * Bottom-up conditional cleanup in O(N) without repeated querySelectorAll calls.
   */
  function cleanConditionally(root) {
    const sigCache = new Map();

    function visit(element, inPreOrCode, inTable, inAnchor, anchorCoef) {
      const tag = element.tagName;
      const nextInPre = inPreOrCode || tag === "PRE" || tag === "CODE";
      const nextInTable = inTable || tag === "TABLE";
      let nextInAnchor = inAnchor;
      let nextAnchorCoef = anchorCoef;
      if (tag === "A") {
        nextInAnchor = true;
        const href = element.getAttribute("href") || "";
        nextAnchorCoef = href.charCodeAt(0) === 35 ? 0.3 : 1;
      }

      let textLen = 0;
      let linkLen = 0;
      let images = tag === "IMG" || tag === "FIGURE" || tag === "VIDEO" ? 1 : 0;
      let listItems = tag === "LI" ? 1 : 0;
      let hasHeading = HEADING_TAGS.has(tag);
      let hasTable = tag === "TABLE";

      let child = element.firstChild;
      while (child) {
        const next = child.nextSibling;
        if (child.nodeType === 3) {
          const len = collapsedLength(child.nodeValue);
          textLen += len;
          if (nextInAnchor) linkLen += len * nextAnchorCoef;
        } else if (child.nodeType === 1) {
          const stat = visit(child, nextInPre, nextInTable, nextInAnchor, nextAnchorCoef);
          if (stat.present) {
            textLen += stat.textLen;
            linkLen += stat.linkLen;
            images += stat.images;
            listItems += stat.listItems;
            if (stat.hasHeading) hasHeading = true;
            if (stat.hasTable) hasTable = true;
          }
        }
        child = next;
      }

      if (element === root || !CONDITIONAL_TAGS.has(tag)) {
        return {
          present: true,
          textLen,
          linkLen,
          images,
          listItems,
          hasHeading,
          hasTable
        };
      }

      if (inPreOrCode) {
        return { present: true, textLen, linkLen, images, listItems, hasHeading, hasTable };
      }
      if (tag === "FIGURE" && images > 1) {
        return { present: true, textLen, linkLen, images, listItems, hasHeading, hasTable };
      }
      if (tag === "FIGURE" && element.querySelector("img")) {
        return { present: true, textLen, linkLen, images, listItems, hasHeading, hasTable };
      }
      if (tag === "TABLE" && isDataTable(element, textLen)) {
        return { present: true, textLen, linkLen, images, listItems, hasHeading, hasTable };
      }
      if (tag !== "TABLE" && inTable) {
        return { present: true, textLen, linkLen, images, listItems, hasHeading, hasTable };
      }
      if (tag === "FORM") {
        element.remove();
        return { present: false };
      }

      const role = (element.getAttribute("role") || "").toLowerCase();
      if (UNLIKELY_ROLES.has(role) && textLen < 400) {
        element.remove();
        return { present: false };
      }
      if (textLen > 0 && textLen < 32 && AD_TEXT_RE.test(textOf(element))) {
        element.remove();
        return { present: false };
      }
      if (!textLen && !images && !listItems) {
        element.remove();
        return { present: false };
      }
      const weight = getClassWeight(element, sigCache);
      if (weight < -5 && textLen < 240 && !images && !hasHeading) {
        element.remove();
        return { present: false };
      }
      const density = textLen ? Math.min(1.5, linkLen / textLen) : 0;
      const isList = tag === "UL" || tag === "OL";
      if (
        density > (isList ? 0.7 : 0.5) &&
        textLen < 800 &&
        !images &&
        !hasHeading
      ) {
        element.remove();
        return { present: false };
      }
      if (
        textLen < 25 &&
        !images &&
        !listItems &&
        !hasHeading &&
        !hasTable
      ) {
        element.remove();
        return { present: false };
      }

      return { present: true, textLen, linkLen, images, listItems, hasHeading, hasTable };
    }

    visit(root, false, false, false, 1);
  }

  function stripClasses(root) {
    const stack = [root];
    while (stack.length) {
      const node = stack.pop();
      if (node !== root) {
        node.removeAttribute("class");
        node.removeAttribute("id");
      }
      for (let c = node.firstElementChild; c; c = c.nextElementSibling) {
        stack.push(c);
      }
    }
  }

  function sanitize(source, options) {
    const opts = options || {};
    const doc = source.ownerDocument;
    const baseUrl =
      opts.baseUrl || (doc.location ? doc.location.href : "https://example.com/");
    const headingMap = detectVisualHeadings(source);
    const root = doc.createElement("div");
    const cloned = source.cloneNode(true);
    applyHeadingMap(cloned, headingMap);
    root.appendChild(cloned);
    const bodyNode = root.querySelector("body");
    if (bodyNode) unwrap(bodyNode);
    cleanTree(root, baseUrl, {
      removeNoise: opts.removeNoise,
      keepClasses: Boolean(opts.aggressive)
    });
    if (opts.aggressive) {
      cleanConditionally(root);
      stripClasses(root);
    }
    if (headingMap) convertHeadings(root);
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
      for (let child = node.firstChild; child; child = child.nextSibling) {
        if (child.nodeType === 3) {
          output += child.nodeValue.replace(WHITESPACE_RE, " ");
          continue;
        }
        if (child.nodeType !== 1) continue;
        const tag = child.tagName;
        if (tag === "BR") {
          output += "  \n";
          continue;
        }
        if (tag === "IMG") {
          const src = child.getAttribute("src") || "";
          const alt = child.getAttribute("alt") || "";
          output += `\n\n![${alt}](${src})\n\n`;
          continue;
        }
        const inner = inline(child);
        if (tag === "STRONG" || tag === "B") output += `**${inner}**`;
        else if (tag === "EM" || tag === "I") output += `*${inner}*`;
        else if (tag === "CODE") output += `\`${inner}\``;
        else if (tag === "A") {
          const href = child.getAttribute("href");
          output += href ? `[${inner}](${href})` : inner;
        } else output += inner;
      }
      return output;
    }

    function block(node, depth) {
      const pad = depth ? "  ".repeat(depth) : "";
      for (let child = node.firstChild; child; child = child.nextSibling) {
        if (child.nodeType === 3) {
          const text = collapse(child.nodeValue);
          if (text) lines.push(text);
          continue;
        }
        if (child.nodeType !== 1) continue;
        const tag = child.tagName;
        if (/^H[1-6]$/.test(tag)) {
          lines.push("", `${"#".repeat(Number(tag[1]))} ${textOf(child)}`, "");
          continue;
        }
        if (tag === "P") {
          const content = inline(child).trim();
          if (content) lines.push(content, "");
          continue;
        }
        if (tag === "IMG") {
          lines.push(`![${child.getAttribute("alt") || ""}](${child.getAttribute("src") || ""})`, "");
          continue;
        }
        if (tag === "BLOCKQUOTE") {
          const before = lines.length;
          block(child, 0);
          const inner = lines.splice(before);
          for (let i = 0; i < inner.length; i += 1) {
            if (inner[i].trim()) lines.push(`> ${inner[i]}`);
          }
          lines.push("");
          continue;
        }
        if (tag === "PRE") {
          lines.push("```", child.textContent.replace(/\s+$/, ""), "```", "");
          continue;
        }
        if (tag === "HR") {
          lines.push("---", "");
          continue;
        }
        if (tag === "UL" || tag === "OL") {
          let index = 0;
          for (let li = child.firstElementChild; li; li = li.nextElementSibling) {
            index += 1;
            const content = inline(li).trim().replace(/\s*\n\s*/g, " ");
            if (content) {
              lines.push(`${pad}${tag === "OL" ? `${index}.` : "-"} ${content}`);
            }
          }
          lines.push("");
          continue;
        }
        if (tag === "TABLE") {
          const rows = child.querySelectorAll("tr");
          for (let i = 0; i < rows.length; i += 1) {
            const row = rows[i];
            const cells = [];
            for (let cell = row.firstElementChild; cell; cell = cell.nextElementSibling) {
              cells.push(inline(cell).trim().replace(/\|/g, "\\|").replace(/\n/g, " "));
            }
            if (cells.length) lines.push(`| ${cells.join(" | ")} |`);
          }
          lines.push("");
          continue;
        }
        if (tag === "FIGURE" || tag === "DIV" || tag === "SECTION") {
          if (hasVisibleText(child) || child.querySelector("img,pre,blockquote,ul,ol,table")) {
            block(child, depth);
          }
          continue;
        }
        const content = inline(child).trim();
        if (content) lines.push(content, "");
      }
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
