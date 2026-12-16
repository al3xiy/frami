import type { DesignSystem, Fidelity } from "@/lib/design/schema"
import { designSystemToCss, googleFontsHref } from "@/lib/design/presets"
import { KIT_CSS } from "./kit.css"

/**
 * Static preview shell loaded once into a sandboxed iframe (sandbox="allow-scripts",
 * NO allow-same-origin). Content is swapped via postMessage so the iframe never reloads.
 */
export function buildPreviewShell(designSystem: DesignSystem, initialFidelity: Fidelity = "hifi"): string {
  const tokensCss = designSystemToCss(designSystem)
  const fontHref = googleFontsHref(designSystem)
  const safeFontHref = fontHref.replace(/"/g, "%22")
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'" />
<link rel="stylesheet" href="${safeFontHref}" />
<style id="tokens">${tokensCss}</style>
<style id="kit">${KIT_CSS}</style>
<style id="screen-css"></style>
<style>
  html, body { margin: 0; padding: 0; }
  #root { min-height: 100vh; }
  .mk-section-flash { outline: 2px solid var(--primary); outline-offset: -2px; transition: outline-color 200ms ease-out; }
</style>
</head>
<body>
<div id="root" data-fidelity="${initialFidelity}"></div>
<script>
(function () {
  var root = document.getElementById("root");
  var tokens = document.getElementById("tokens");
  var screenCss = document.getElementById("screen-css");
  var hasArtifactScripts = false;

  function runScripts(container) {
    var scripts = Array.prototype.slice.call(container.querySelectorAll("script"));
    for (var i = 0; i < scripts.length; i++) {
      var old = scripts[i];
      var fresh = document.createElement("script");
      if (old.type) fresh.type = old.type;
      fresh.textContent = old.textContent || "";
      old.parentNode.replaceChild(fresh, old);
    }
  }

  function post(msg) {
    try { window.parent.postMessage(msg, "*"); } catch (e) {}
  }

  window.addEventListener("message", function (event) {
    var data = event.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "render") {
      if (typeof data.tokensCss === "string") tokens.textContent = data.tokensCss;
      if (typeof data.css === "string") screenCss.textContent = data.css;
      if (typeof data.html === "string") {
        root.innerHTML = data.html;
        hasArtifactScripts = root.querySelector("script") !== null;
        runScripts(root);
      }
      if (data.fidelity === "wireframe" || data.fidelity === "hifi") root.setAttribute("data-fidelity", data.fidelity);
      if (data.previewTheme === "dark" || data.previewTheme === "light") root.setAttribute("data-preview-theme", data.previewTheme);
    } else if (data.type === "scrollToSection" && typeof data.id === "string") {
      var el = root.querySelector('[data-section="' + data.id.replace(/"/g, '\\\\"') + '"]');
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        el.classList.add("mk-section-flash");
        setTimeout(function () { el.classList.remove("mk-section-flash"); }, 1200);
      }
    } else if (data.type === "highlightSection") {
      var prev = root.querySelectorAll(".mk-section-flash");
      for (var i = 0; i < prev.length; i++) prev[i].classList.remove("mk-section-flash");
      if (typeof data.id === "string") {
        var target = root.querySelector('[data-section="' + data.id.replace(/"/g, '\\\\"') + '"]');
        if (target) target.classList.add("mk-section-flash");
      }
    }
  });

  root.addEventListener("click", function (event) {
    var target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    var link = target.closest("[data-link]");
    if (link && !hasArtifactScripts) {
      event.preventDefault();
      post({ type: "navigate", slug: link.getAttribute("data-link") || "" });
      return;
    }
    var section = target.closest("[data-section]");
    if (section) {
      post({ type: "sectionClick", id: section.getAttribute("data-section") || "" });
    }
  }, true);

  post({ type: "ready" });
})();
</script>
</body>
</html>`
}
