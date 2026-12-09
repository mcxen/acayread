(async function () {
  try {
    const theme = await window.ACAY.readPreviewTheme();
    if (theme) window.__ACAY_PREVIEW_THEME__ = theme;
  } catch (error) {
    /* preview without a custom theme */
  }
  await new Promise((resolve) => setTimeout(resolve, 120));
  if (window.__ACAY_READER__) window.__ACAY_READER__.openReader();

  document.getElementById("reopenPreview").addEventListener("click", () => {
    if (window.__ACAY_READER__) window.__ACAY_READER__.openReader();
  });
})();
