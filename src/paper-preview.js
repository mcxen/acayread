(async function () {
  window.__ACAY_PREVIEW_PREFS__ = {
    layout: "paper",
    panelPinned: false
  };
  await new Promise((resolve) => setTimeout(resolve, 120));
  if (window.__ACAY_READER__) window.__ACAY_READER__.openReader();
  document.getElementById("reopen").addEventListener("click", () => {
    if (window.__ACAY_READER__) window.__ACAY_READER__.openReader();
  });
})();
