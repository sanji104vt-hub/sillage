// Keep the existing page-level gtag configuration, but never load the sender
// on localhost, file previews or a staging host.
(() => {
  if (location.origin !== "https://sillage.asutelu.com") return;
  const tag = document.createElement("script");
  tag.async = true;
  tag.src = "https://www.googletagmanager.com/gtag/js?id=" + document.currentScript.dataset.gaId;
  document.head.appendChild(tag);
})();
