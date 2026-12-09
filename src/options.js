(function () {
  const ACAY = window.ACAY;
  const preview = document.getElementById("preview");
  const themeGrid = document.getElementById("themeGrid");
  const presetGrid = document.getElementById("presetGrid");
  const navLinks = Array.from(document.querySelectorAll("#nav a"));

  const state = {
    prefs: null,
    saveTimer: 0
  };

  const outputs = {
    fontSize: document.getElementById("fontSizeOut"),
    lineHeight: document.getElementById("lineHeightOut"),
    pageWidth: document.getElementById("pageWidthOut"),
    paragraphSpacing: document.getElementById("paragraphSpacingOut"),
    letterSpacing: document.getElementById("letterSpacingOut"),
    imageScale: document.getElementById("imageScaleOut"),
    imageMaxHeight: document.getElementById("imageMaxHeightOut"),
    imageRadius: document.getElementById("imageRadiusOut"),
    imageBrightness: document.getElementById("imageBrightnessOut"),
    imageContrast: document.getElementById("imageContrastOut")
  };

  function format(key, value) {
    if (key === "pageWidth") return `${value}px`;
    if (key === "imageMaxHeight") return Number(value) === 0 ? "不限" : `${value}px`;
    if (key === "lineHeight") return Number(value).toFixed(2);
    if (key === "letterSpacing") return `${Number(value).toFixed(2)}em`;
    if (key === "paragraphSpacing") return `${Number(value).toFixed(1)}em`;
    if (key === "imageScale") return `${value}%`;
    if (key === "imageRadius") return `${value}px`;
    if (key === "imageBrightness" || key === "imageContrast") return `${value}%`;
    if (key === "fontSize") return `${value}px`;
    return String(value);
  }

  function renderThemes() {
    themeGrid.innerHTML = "";
    ACAY.THEMES.forEach((theme) => {
      const button = document.createElement("button");
      button.className = "themeCard";
      button.dataset.theme = theme.id;
      button.style.setProperty("--swatch", theme.bg);
      button.innerHTML = `<i></i><span>${theme.name}</span>`;
      button.addEventListener("click", () => setPref("theme", theme.id));
      themeGrid.appendChild(button);
    });
  }

  function syncThemeState() {
    themeGrid.querySelectorAll(".themeCard").forEach((button) => {
      button.classList.toggle("active", button.dataset.theme === state.prefs.theme);
    });
    presetGrid.querySelectorAll("button").forEach((button) => {
      button.classList.toggle("active", button.dataset.preset === state.prefs.imageEnhance);
    });
    document.getElementById("previewTheme").textContent = ACAY.themeById(
      state.prefs.theme
    ).name;
    document.querySelectorAll("#layoutSeg button").forEach((button) => {
      button.classList.toggle("active", button.dataset.layout === state.prefs.layout);
    });
  }

  function applyPreview() {
    const prefs = state.prefs;
    const theme = ACAY.themeById(prefs.theme);
    preview.classList.toggle("layout-book", prefs.layout === "book" && prefs.showToc);
    preview.style.setProperty("--p-bg", theme.bg);
    preview.style.setProperty("--p-fg", theme.fg);
    preview.style.setProperty("--p-muted", theme.muted);
    preview.style.setProperty("--p-line", theme.line);
    preview.style.setProperty("--p-accent", theme.accent);
    preview.style.setProperty("--p-size", `${prefs.fontSize}px`);
    preview.style.setProperty("--p-lh", String(prefs.lineHeight));
    preview.style.setProperty("--p-ls", `${prefs.letterSpacing}em`);
    preview.style.setProperty("--p-para", `${prefs.paragraphSpacing}em`);
    preview.style.setProperty("--p-font", ACAY.FONT_STACKS[prefs.fontFamily]);
    preview.style.setProperty("--p-radius", `${prefs.imageRadius}px`);
    preview.style.setProperty("--p-img-w", `${prefs.imageScale}%`);
    const body = preview.querySelector(".previewBody");
    body.classList.toggle("indent", prefs.indent);
    body.classList.toggle("justify", prefs.justify);
    const image = preview.querySelector(".previewImage");
    image.style.display = prefs.showImages ? "" : "none";
    image.style.maxHeight = prefs.imageMaxHeight ? `${prefs.imageMaxHeight}px` : "none";
    image.style.boxShadow = prefs.imageShadow
      ? "0 10px 30px rgba(0,0,0,.16)"
      : "none";

    const filters = [];
    if (prefs.imageBrightness !== 100) filters.push(`brightness(${prefs.imageBrightness}%)`);
    if (prefs.imageContrast !== 100) filters.push(`contrast(${prefs.imageContrast}%)`);
    if (prefs.imageEnhance === "crisp") filters.push("contrast(1.04) saturate(1.04)");
    else if (prefs.imageEnhance === "soft") filters.push("brightness(1.03) contrast(.95) saturate(.96)");
    else if (prefs.imageEnhance === "warm") filters.push("sepia(.12) saturate(1.08)");
    else if (prefs.imageEnhance === "mono") filters.push("grayscale(1)");
    image.style.filter = filters.length ? filters.join(" ") : "none";
  }

  function syncInputs() {
    document.querySelectorAll("[data-pref]").forEach((input) => {
      const key = input.dataset.pref;
      const value = state.prefs[key];
      if (input.type === "checkbox") input.checked = Boolean(value);
      else input.value = value;
      if (outputs[key]) outputs[key].textContent = format(key, value);
    });
    syncThemeState();
  }

  function setPref(key, value) {
    state.prefs = ACAY.normalizePrefs(
      Object.assign({}, state.prefs, { [key]: value })
    );
    applyPreview();
    syncInputs();
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => {
      ACAY.writePrefs({ [key]: state.prefs[key] });
    }, 180);
  }

  function bind() {
    document.querySelectorAll("[data-pref]").forEach((input) => {
      const eventName = input.type === "range" ? "input" : "change";
      input.addEventListener(eventName, () => {
        const key = input.dataset.pref;
        let value;
        if (input.type === "checkbox") value = input.checked;
        else if (input.type === "range") value = Number(input.value);
        else value = input.value;
        setPref(key, value);
      });
    });

    presetGrid.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-preset]");
      if (!button) return;
      setPref("imageEnhance", button.dataset.preset);
    });

    document.getElementById("resetAll").addEventListener("click", () => {
      state.prefs = ACAY.normalizePrefs(ACAY.DEFAULTS);
      ACAY.writePrefs(ACAY.DEFAULTS);
      syncInputs();
      applyPreview();
    });

    document.getElementById("layoutSeg").addEventListener("click", (event) => {
      const button = event.target.closest("button[data-layout]");
      if (!button) return;
      setPref("layout", button.dataset.layout);
    });

    document.getElementById("openStore").addEventListener("click", () => {
      chrome.tabs.create({
        url: "https://chromewebstore.google.com/detail/acayread"
      });
    });

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            navLinks.forEach((link) => {
              link.classList.toggle(
                "active",
                link.getAttribute("href") === `#${entry.target.id}`
              );
            });
          });
        },
        { rootMargin: "-20% 0px -70% 0px" }
      );
      document.querySelectorAll(".panel[id]").forEach((panel) => observer.observe(panel));
    }
  }

  async function init() {
    state.prefs = await ACAY.readPrefs();
    renderThemes();
    syncInputs();
    applyPreview();
    bind();
    document.getElementById("version").textContent = `v${ACAY.VERSION}`;
    document.getElementById("sideVersion").textContent = `v${ACAY.VERSION} · 本地处理`;
  }

  init().catch((error) => {
    console.warn("[AcayRead] options failed", error);
  });
})();
