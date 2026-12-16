// Mockup Kit — shared class vocabulary injected into every preview and export.
// Every rule reads the project's design tokens so changing the design system restyles everything.
export const KIT_CSS = `
*, *::before, *::after { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; background: var(--bg); color: var(--text); font-family: var(--font-body); font-size: 16px; line-height: 1.65; font-weight: 400; -webkit-font-smoothing: antialiased; }
#root { min-height: 100vh; background: var(--bg); color: var(--text); font-family: var(--font-body); }
h1, h2, h3, h4, h5, h6 { font-family: var(--font-heading); font-weight: 500; line-height: 1.1; letter-spacing: -0.015em; margin: 0 0 0.5em; color: var(--text); }
h1 { font-size: clamp(2.6rem, 5.2vw, 4.6rem); font-weight: 400; line-height: 1.03; }
h2 { font-size: clamp(1.9rem, 3.4vw, 3rem); font-weight: 400; }
h3 { font-size: clamp(1.25rem, 2vw, 1.6rem); }
h4 { font-size: 1.05rem; letter-spacing: 0; }
p { margin: 0 0 1em; color: var(--muted); }
p:last-child { margin-bottom: 0; }
a { color: var(--primary); text-decoration: none; }
a:hover { text-decoration: underline; }
strong { font-weight: 600; color: var(--text); }
img, svg { max-width: 100%; display: block; }
:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
::selection { background: color-mix(in srgb, var(--primary) 22%, transparent); }

.mk-container { width: 100%; max-width: 1200px; margin-inline: auto; padding-inline: clamp(20px, 4vw, 48px); }
.mk-narrow { max-width: 760px; }
.mk-section { padding-block: var(--density-section); }
.mk-section-sm { padding-block: calc(var(--density-section) * 0.55); }
.mk-surface { background: var(--surface); }
.mk-accent-surface { background: var(--accent); }
.mk-border-top { border-top: 1px solid var(--border); }
.mk-border-bottom { border-bottom: 1px solid var(--border); }

.mk-stack { display: flex; flex-direction: column; gap: var(--density-gap); }
.mk-stack-sm { display: flex; flex-direction: column; gap: 10px; }
.mk-stack-lg { display: flex; flex-direction: column; gap: calc(var(--density-gap) * 1.6); }
.mk-row { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.mk-row-between { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.mk-center { text-align: center; }
.mk-center .mk-row, .mk-center .mk-row-between { justify-content: center; }
.mk-muted { color: var(--muted); }
.mk-small { font-size: 0.875rem; }
.mk-label { font-size: 0.72rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--muted); font-weight: 500; }
.mk-divider { height: 1px; background: var(--border); border: 0; margin: 0; }

.mk-grid { display: grid; gap: var(--density-gap); }
.mk-grid-2 { display: grid; gap: var(--density-gap); grid-template-columns: repeat(2, minmax(0, 1fr)); }
.mk-grid-3 { display: grid; gap: var(--density-gap); grid-template-columns: repeat(3, minmax(0, 1fr)); }
.mk-grid-4 { display: grid; gap: var(--density-gap); grid-template-columns: repeat(4, minmax(0, 1fr)); }
.mk-split { display: grid; gap: calc(var(--density-gap) * 2); grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr); align-items: center; }
.mk-split-wide { grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr); }

.mk-nav { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding-block: 22px; }
.mk-nav-links { display: flex; align-items: center; gap: 28px; font-size: 0.92rem; color: var(--muted); }
.mk-nav-links a { color: var(--muted); }
.mk-nav-links a:hover { color: var(--text); }
.mk-brand { display: inline-flex; align-items: center; gap: 10px; font-family: var(--font-heading); font-size: 1.4rem; color: var(--text); letter-spacing: -0.01em; }
.mk-brand-mark { width: 30px; height: 30px; border-radius: calc(var(--radius) * 0.7); background: var(--primary); display: inline-flex; align-items: center; justify-content: center; color: #fff; font-family: var(--font-body); font-size: 0.8rem; font-weight: 600; }

.mk-hero { padding-block: clamp(72px, 10vw, 140px); }
.mk-hero h1 { max-width: 16ch; margin-bottom: 0.35em; }
.mk-hero .mk-lede { font-size: clamp(1.02rem, 1.4vw, 1.2rem); line-height: 1.65; max-width: 52ch; color: var(--muted); }
.mk-eyebrow { display: inline-flex; align-items: center; gap: 8px; font-size: 0.72rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--primary); font-weight: 500; margin-bottom: 18px; }

.mk-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 46px; padding: 0 22px; border-radius: var(--radius); border: 1px solid var(--border); background: transparent; color: var(--text); font-family: var(--font-body); font-size: 0.92rem; font-weight: 500; letter-spacing: 0.01em; cursor: pointer; transition: all 160ms ease-out; text-decoration: none; }
.mk-btn:hover { background: var(--accent); text-decoration: none; }
.mk-btn-primary { background: var(--primary); border-color: var(--primary); color: #fff; }
.mk-btn-primary:hover { background: var(--primary); filter: brightness(0.92); box-shadow: 0 10px 28px -12px color-mix(in srgb, var(--primary) 65%, transparent); }
.mk-btn-ghost { border-color: transparent; background: transparent; }
.mk-btn-ghost:hover { background: var(--accent); }
.mk-btn-sm { height: 36px; padding: 0 14px; font-size: 0.82rem; }
.mk-btn-lg { height: 52px; padding: 0 28px; font-size: 0.98rem; }

.mk-card { background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.4); padding: clamp(22px, 3vw, 32px); }
.mk-card-flat { background: transparent; }
.mk-card-hover:hover { box-shadow: 0 18px 50px -30px rgba(0,0,0,0.35); transform: translateY(-2px); transition: all 200ms ease-out; }
.mk-card h3 { margin-bottom: 0.4em; }
.mk-card p { font-size: 0.94rem; }
.mk-card-icon { width: 42px; height: 42px; border-radius: var(--radius); display: inline-flex; align-items: center; justify-content: center; background: var(--accent); color: var(--primary); font-size: 0.9rem; font-weight: 600; margin-bottom: 18px; }

.mk-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px; border-radius: 999px; font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase; font-weight: 500; background: var(--accent); color: var(--muted); border: 1px solid var(--border); }
.mk-badge-primary { background: color-mix(in srgb, var(--primary) 12%, transparent); color: var(--primary); border-color: color-mix(in srgb, var(--primary) 25%, transparent); }
.mk-badge-solid { background: var(--primary); color: #fff; border-color: var(--primary); }

.mk-field { display: flex; flex-direction: column; gap: 7px; }
.mk-field label, .mk-label-text { font-size: 0.82rem; color: var(--text); font-weight: 400; }
.mk-input, textarea.mk-input, select.mk-input { width: 100%; height: 46px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); color: var(--text); padding: 0 14px; font-family: var(--font-body); font-size: 0.94rem; }
textarea.mk-input { height: auto; min-height: 110px; padding: 12px 14px; resize: vertical; }
.mk-input::placeholder { color: var(--muted); opacity: 0.7; }
.mk-input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 16%, transparent); }
.mk-hint { font-size: 0.78rem; color: var(--muted); }

.mk-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
.mk-table th { text-align: left; padding: 12px 16px; font-size: 0.72rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); font-weight: 500; border-bottom: 1px solid var(--border); }
.mk-table td { padding: 15px 16px; border-bottom: 1px solid var(--border); color: var(--text); vertical-align: middle; }
.mk-table tr:last-child td { border-bottom: 0; }
.mk-table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.2); background: var(--surface); }

.mk-sidebar-layout { display: grid; grid-template-columns: 240px minmax(0, 1fr); min-height: 100vh; }
.mk-sidebar { border-right: 1px solid var(--border); background: var(--surface); padding: 26px 18px; display: flex; flex-direction: column; gap: 26px; }
.mk-sidebar-nav { display: flex; flex-direction: column; gap: 4px; font-size: 0.9rem; }
.mk-sidebar-nav a { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: calc(var(--radius) * 0.8); color: var(--muted); }
.mk-sidebar-nav a:hover { background: var(--accent); color: var(--text); text-decoration: none; }
.mk-sidebar-nav a.is-active { background: var(--accent); color: var(--text); font-weight: 500; }

.mk-stat { background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.2); padding: 22px 24px; }
.mk-stat-value { font-family: var(--font-heading); font-size: clamp(1.8rem, 2.8vw, 2.4rem); line-height: 1.1; color: var(--text); margin-bottom: 6px; }
.mk-stat-label { font-size: 0.78rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
.mk-stat-trend { font-size: 0.8rem; color: var(--primary); margin-top: 10px; }

.mk-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 12px; }
.mk-list li { display: flex; align-items: flex-start; gap: 12px; color: var(--muted); font-size: 0.94rem; }
.mk-list-check li::before { content: "✓"; color: var(--primary); font-weight: 600; flex: none; }
.mk-list-dot li::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--primary); margin-top: 9px; flex: none; }
.mk-list-avatar { align-items: center; padding: 12px 0; border-bottom: 1px solid var(--border); }
.mk-list-avatar:last-child { border-bottom: 0; }

.mk-testimonial { background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.4); padding: 30px; display: flex; flex-direction: column; gap: 20px; }
.mk-testimonial blockquote { margin: 0; font-family: var(--font-heading); font-size: 1.35rem; line-height: 1.35; color: var(--text); }
.mk-testimonial figcaption { display: flex; align-items: center; gap: 12px; font-size: 0.86rem; color: var(--muted); }
.mk-testimonial figcaption strong { display: block; color: var(--text); font-weight: 500; }

.mk-pricing { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--density-gap); align-items: stretch; }
.mk-price-card { background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.5); padding: 30px; display: flex; flex-direction: column; gap: 20px; }
.mk-price-card.is-featured { border-color: var(--primary); box-shadow: 0 24px 60px -36px color-mix(in srgb, var(--primary) 55%, transparent); }
.mk-price { font-family: var(--font-heading); font-size: 2.8rem; line-height: 1; color: var(--text); }
.mk-price span { font-family: var(--font-body); font-size: 0.85rem; color: var(--muted); }
.mk-price-card .mk-btn { margin-top: auto; }

.mk-footer { border-top: 1px solid var(--border); padding-block: 48px 32px; margin-top: var(--density-section); }
.mk-footer-grid { display: grid; grid-template-columns: 1.6fr repeat(3, minmax(0, 1fr)); gap: 32px; }
.mk-footer h4 { font-family: var(--font-body); font-size: 0.74rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); margin-bottom: 14px; }
.mk-footer ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 9px; font-size: 0.9rem; }
.mk-footer a { color: var(--muted); }
.mk-footer a:hover { color: var(--text); }
.mk-footer-bottom { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-top: 40px; padding-top: 22px; border-top: 1px solid var(--border); font-size: 0.8rem; color: var(--muted); }

.mk-modal { background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.6); padding: 32px; max-width: 480px; width: 100%; box-shadow: 0 40px 100px -30px rgba(0,0,0,0.45); }
.mk-modal-backdrop { background: color-mix(in srgb, var(--text) 35%, transparent); padding: 24px; min-height: 100vh; display: flex; align-items: center; justify-content: center; }

.mk-tabs { display: flex; gap: 22px; border-bottom: 1px solid var(--border); font-size: 0.9rem; }
.mk-tabs a, .mk-tab { padding: 10px 2px; color: var(--muted); border-bottom: 2px solid transparent; }
.mk-tab.is-active, .mk-tabs a.is-active { color: var(--text); border-bottom-color: var(--primary); font-weight: 500; }

.mk-avatar { width: 38px; height: 38px; border-radius: 50%; background: var(--accent); color: var(--primary); display: inline-flex; align-items: center; justify-content: center; font-size: 0.8rem; font-weight: 600; flex: none; overflow: hidden; }
.mk-avatar-lg { width: 56px; height: 56px; font-size: 1rem; }
.mk-avatar-stack { display: flex; }
.mk-avatar-stack .mk-avatar { margin-left: -10px; border: 2px solid var(--bg); }
.mk-avatar-stack .mk-avatar:first-child { margin-left: 0; }

[data-placeholder] { position: relative; display: flex; align-items: center; justify-content: center; min-height: 180px; border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.2); background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 55%, var(--surface))); color: var(--muted); font-size: 0.78rem; letter-spacing: 0.1em; text-transform: uppercase; overflow: hidden; }
[data-placeholder]::after { content: attr(data-placeholder); padding: 10px; max-width: 90%; text-align: center; }
[data-placeholder="image 16:9"], [data-placeholder="image 16:10"] { aspect-ratio: 16 / 9; }
[data-placeholder="image 1:1"] { aspect-ratio: 1 / 1; }
[data-placeholder="image 4:3"] { aspect-ratio: 4 / 3; }
[data-placeholder="image 3:4"] { aspect-ratio: 3 / 4; }
[data-placeholder="avatar"] { width: 64px; height: 64px; min-height: 0; border-radius: 50%; }
[data-placeholder="avatar"]::after { font-size: 0; }

.mk-embed { border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.3); background: var(--surface); overflow: hidden; }
.mk-kbd { font-family: ui-monospace, monospace; font-size: 0.78rem; padding: 2px 6px; border-radius: 4px; border: 1px solid var(--border); background: var(--accent); color: var(--muted); }
.mk-progress { height: 6px; border-radius: 999px; background: var(--accent); overflow: hidden; }
.mk-progress > span { display: block; height: 100%; border-radius: inherit; background: var(--primary); }
.mk-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--primary); display: inline-block; }
.mk-step-number { width: 32px; height: 32px; border-radius: 50%; border: 1px solid var(--border); display: inline-flex; align-items: center; justify-content: center; font-size: 0.82rem; font-weight: 500; color: var(--primary); background: var(--surface); flex: none; }
.mk-timeline { display: flex; flex-direction: column; gap: 0; }
.mk-timeline-item { display: grid; grid-template-columns: 32px minmax(0, 1fr); gap: 16px; padding-bottom: 26px; position: relative; }
.mk-timeline-item::before { content: ""; position: absolute; left: 15px; top: 32px; bottom: 0; width: 1px; background: var(--border); }
.mk-timeline-item:last-child::before { display: none; }
.mk-check { display: flex; align-items: flex-start; gap: 10px; font-size: 0.92rem; color: var(--muted); }
.mk-check::before { content: "✓"; color: var(--primary); font-weight: 600; }
.mk-switch { width: 40px; height: 22px; border-radius: 999px; background: var(--border); position: relative; display: inline-block; flex: none; }
.mk-switch::after { content: ""; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: var(--surface); }
.mk-switch.is-on { background: var(--primary); }
.mk-switch.is-on::after { left: auto; right: 3px; }
.mk-code { font-family: ui-monospace, "JetBrains Mono", monospace; font-size: 0.82rem; background: var(--accent); border: 1px solid var(--border); border-radius: var(--radius); padding: 14px 16px; overflow-x: auto; color: var(--text); }
.mk-overline { font-size: 0.72rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--muted); font-weight: 500; }
.mk-accent { color: var(--primary); }
.mk-mt-0 { margin-top: 0; }
.mk-mb-0 { margin-bottom: 0; }
.mk-w-full { width: 100%; }

body[data-fidelity="wireframe"], #root[data-fidelity="wireframe"] {
  --bg: #f5f5f3;
  --surface: #ffffff;
  --text: #242424;
  --muted: #666666;
  --border: #bdbdbd;
  --primary: #3a3a3a;
  --accent: #ebebeb;
  --radius: 4px;
  --font-heading: ui-sans-serif, system-ui, sans-serif;
  --font-body: ui-sans-serif, system-ui, sans-serif;
}
body[data-fidelity="wireframe"] *, #root[data-fidelity="wireframe"] * { box-shadow: none !important; text-shadow: none !important; }
body[data-fidelity="wireframe"] [data-placeholder], #root[data-fidelity="wireframe"] [data-placeholder] { background: repeating-linear-gradient(45deg, #f1f1ef, #f1f1ef 8px, #e7e7e4 8px, #e7e7e4 16px); border: 1px dashed #9a9a9a; }
body[data-fidelity="wireframe"] .mk-card, #root[data-fidelity="wireframe"] .mk-card,
body[data-fidelity="wireframe"] .mk-stat, #root[data-fidelity="wireframe"] .mk-stat,
body[data-fidelity="wireframe"] .mk-price-card, #root[data-fidelity="wireframe"] .mk-price-card,
body[data-fidelity="wireframe"] .mk-testimonial, #root[data-fidelity="wireframe"] .mk-testimonial { border-style: dashed; border-color: #9a9a9a; }
body[data-fidelity="wireframe"] .mk-btn, #root[data-fidelity="wireframe"] .mk-btn { border-style: dashed; }
body[data-fidelity="wireframe"] .mk-btn-primary, #root[data-fidelity="wireframe"] .mk-btn-primary { background: #dcdcdc; color: #242424; border-color: #7a7a7a; }
body[data-fidelity="wireframe"] .mk-badge-primary, #root[data-fidelity="wireframe"] .mk-badge-primary,
body[data-fidelity="wireframe"] .mk-badge-solid, #root[data-fidelity="wireframe"] .mk-badge-solid { background: #e2e2e2; color: #242424; border-color: #8a8a8a; }
body[data-fidelity="wireframe"] .mk-card-icon, #root[data-fidelity="wireframe"] .mk-card-icon { background: #e2e2e2; color: #242424; }

#root[data-preview-theme="dark"] {
  --bg: #141416;
  --surface: #1b1b1e;
  --text: #f3eee5;
  --muted: #a39d8f;
  --border: #34343a;
  --accent: #26262a;
}
#root[data-preview-theme="dark"] .mk-btn-primary { color: #ffffff; }

/* Interactive artifact helpers */
[data-view][hidden], .mk-view[hidden] { display: none !important; }
.mk-view { animation: mkViewIn 240ms ease-out; }
@keyframes mkViewIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
.mk-field-error { font-size: 0.78rem; color: #c8372d; margin-top: 2px; }
.mk-input.is-invalid, textarea.mk-input.is-invalid, select.mk-input.is-invalid { border-color: #c8372d; box-shadow: 0 0 0 3px rgba(200, 55, 45, 0.12); }
.mk-badge-success { background: color-mix(in srgb, #1f8a5b 14%, transparent); color: #1f8a5b; border-color: color-mix(in srgb, #1f8a5b 28%, transparent); }
.mk-toast { position: fixed; right: 20px; bottom: 20px; z-index: 60; background: var(--text); color: var(--bg); padding: 12px 16px; border-radius: var(--radius); font-size: 0.86rem; box-shadow: 0 20px 50px -20px rgba(0,0,0,0.5); }
.mk-toast[hidden] { display: none !important; }
.mk-modal-backdrop[hidden] { display: none !important; }
.mk-step.is-active .mk-step-number { background: var(--primary); color: #fff; border-color: var(--primary); }
.mk-nav-links a.is-active, .mk-sidebar-nav a.is-active { color: var(--text); }
.mk-hover-lift { transition: transform 200ms ease-out, box-shadow 200ms ease-out; }
.mk-hover-lift:hover { transform: translateY(-3px); box-shadow: 0 24px 60px -34px rgba(0,0,0,0.4); }

@media (max-width: 900px) {
  .mk-grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .mk-pricing { grid-template-columns: 1fr; }
  .mk-split, .mk-split-wide { grid-template-columns: 1fr; }
  .mk-sidebar-layout { grid-template-columns: 1fr; }
  .mk-sidebar { border-right: 0; border-bottom: 1px solid var(--border); }
  .mk-footer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 640px) {
  .mk-grid-2, .mk-grid-3, .mk-grid-4 { grid-template-columns: 1fr; }
  .mk-nav-links { display: none; }
  .mk-hero { padding-block: 56px; }
  .mk-footer-grid { grid-template-columns: 1fr; }
}
@media (min-width: 901px) {
  .mk-split .mk-split { gap: 16px; }
}

/* ─────────────────────────────────────────────────────────────
   High-craft UI layer: app shells, forms, dashboards & motion
   ───────────────────────────────────────────────────────────── */
#root { background:
  radial-gradient(1100px 520px at 88% -8%, color-mix(in srgb, var(--primary) 9%, transparent), transparent 62%),
  radial-gradient(800px 460px at -10% 105%, color-mix(in srgb, var(--accent) 70%, transparent), transparent 65%),
  var(--bg);
  color: var(--text);
  transition: background-color 180ms ease-out;
}
h1, h2, h3 { text-wrap: balance; }
p, li { text-wrap: pretty; }
a { transition: color 150ms ease-out, opacity 150ms ease-out; }
::selection { background: color-mix(in srgb, var(--primary) 24%, transparent); }

.mk-nav-sticky { position: sticky; top: 0; z-index: 40; backdrop-filter: blur(14px); background: color-mix(in srgb, var(--bg) 80%, transparent); border-bottom: 1px solid color-mix(in srgb, var(--border) 75%, transparent); }
.mk-nav-sticky .mk-nav { padding-block: 14px; }
.mk-brand { font-weight: 500; letter-spacing: -0.015em; }
.mk-brand-mark { background: linear-gradient(145deg, var(--primary), color-mix(in srgb, var(--primary) 68%, #000)); box-shadow: 0 6px 18px -8px color-mix(in srgb, var(--primary) 70%, transparent); border-radius: calc(var(--radius) * 0.75); }
.mk-nav-links { font-weight: 400; }
.mk-nav-links a.is-active, .mk-nav-links a[aria-current="page"] { color: var(--text); font-weight: 500; }

.mk-btn { border-color: color-mix(in srgb, var(--border) 90%, transparent); background: color-mix(in srgb, var(--surface) 86%, transparent); backdrop-filter: blur(4px); transition: transform 140ms ease-out, box-shadow 180ms ease-out, background-color 160ms ease-out, border-color 160ms ease-out, filter 160ms ease-out; }
.mk-btn:hover { border-color: color-mix(in srgb, var(--text) 22%, var(--border)); }
.mk-btn:active { transform: scale(0.975); }
.mk-btn-primary { background: linear-gradient(180deg, color-mix(in srgb, var(--primary) 94%, #fff), var(--primary)); box-shadow: inset 0 1px 0 rgba(255,255,255,0.18), 0 10px 24px -14px color-mix(in srgb, var(--primary) 80%, transparent); }
.mk-btn-primary:hover { filter: brightness(1.03); box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 16px 32px -14px color-mix(in srgb, var(--primary) 82%, transparent); }
.mk-btn-ghost { background: transparent; border-color: transparent; box-shadow: none; }
.mk-btn-ghost:hover { background: color-mix(in srgb, var(--accent) 75%, transparent); border-color: transparent; }
.mk-btn-sm { height: 34px; padding: 0 13px; font-size: 0.8rem; border-radius: calc(var(--radius) * 0.85); }

.mk-card { background: linear-gradient(180deg, color-mix(in srgb, var(--surface) 96%, #fff), var(--surface)); border-color: color-mix(in srgb, var(--border) 85%, transparent); box-shadow: 0 1px 2px rgba(0,0,0,0.03), 0 18px 44px -36px rgba(0,0,0,0.28); border-radius: calc(var(--radius) * 1.35); }
.mk-card-elevated { box-shadow: 0 2px 4px rgba(0,0,0,0.04), 0 28px 70px -34px rgba(0,0,0,0.35); }
.mk-card-icon { background: linear-gradient(145deg, color-mix(in srgb, var(--primary) 14%, var(--accent)), var(--accent)); border: 1px solid color-mix(in srgb, var(--primary) 12%, var(--border)); border-radius: calc(var(--radius) * 0.95); }
.mk-card h3 { letter-spacing: -0.01em; }
.mk-card p { max-width: 58ch; }

.mk-input, textarea.mk-input, select.mk-input { background: color-mix(in srgb, var(--surface) 82%, var(--bg)); border-color: color-mix(in srgb, var(--border) 95%, transparent); color: var(--text); transition: border-color 150ms ease-out, box-shadow 150ms ease-out, background-color 150ms ease-out; box-shadow: inset 0 1px 2px rgba(0,0,0,0.025); }
.mk-input:hover, textarea.mk-input:hover, select.mk-input:hover { border-color: color-mix(in srgb, var(--text) 20%, var(--border)); }
.mk-input:focus, textarea.mk-input:focus, select.mk-input:focus { outline: none; background: var(--surface); border-color: var(--primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 18%, transparent); }
select.mk-input { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%236B665C' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 14px center; padding-right: 38px; }
.mk-field { gap: 7px; }
.mk-field label, .mk-label-text { font-size: 0.8rem; font-weight: 500; letter-spacing: 0.005em; color: color-mix(in srgb, var(--text) 88%, var(--muted)); }
.mk-hint { line-height: 1.45; }
.mk-input::placeholder { color: color-mix(in srgb, var(--muted) 68%, transparent); }

.mk-segmented { display: inline-flex; align-items: center; gap: 3px; padding: 4px; border-radius: calc(var(--radius) * 1.05); border: 1px solid var(--border); background: color-mix(in srgb, var(--accent) 55%, var(--surface)); }
.mk-segment { appearance: none; border: 0; background: transparent; color: var(--muted); height: 32px; padding: 0 14px; border-radius: calc(var(--radius) * 0.8); font-family: var(--font-body); font-size: 0.82rem; font-weight: 500; cursor: pointer; transition: background-color 150ms ease-out, color 150ms ease-out, box-shadow 150ms ease-out; }
.mk-segment:hover { color: var(--text); }
.mk-segment.is-active, .mk-segment[aria-pressed="true"] { background: var(--surface); color: var(--text); box-shadow: 0 1px 2px rgba(0,0,0,0.08), 0 6px 18px -12px rgba(0,0,0,0.3); }
.mk-chip { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--border); background: color-mix(in srgb, var(--surface) 80%, transparent); color: var(--muted); font-size: 0.78rem; font-weight: 500; cursor: pointer; transition: all 150ms ease-out; }
.mk-chip:hover { color: var(--text); border-color: color-mix(in srgb, var(--text) 20%, var(--border)); }
.mk-chip.is-active, .mk-chip[aria-pressed="true"] { background: color-mix(in srgb, var(--primary) 12%, var(--surface)); border-color: color-mix(in srgb, var(--primary) 35%, var(--border)); color: color-mix(in srgb, var(--primary) 82%, var(--text)); }

.mk-page-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; flex-wrap: wrap; margin-bottom: 26px; }
.mk-page-head h1, .mk-page-head h2 { margin: 0; font-size: clamp(1.9rem, 3vw, 2.7rem); line-height: 1.05; letter-spacing: -0.02em; }
.mk-page-head p { margin: 6px 0 0; max-width: 60ch; font-size: 0.95rem; }
.mk-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

.mk-shell { display: grid; grid-template-columns: 252px minmax(0, 1fr); min-height: 100vh; }
.mk-shell-sidebar { position: sticky; top: 0; height: 100vh; overflow-y: auto; background: linear-gradient(180deg, color-mix(in srgb, var(--surface) 96%, var(--bg)), var(--surface)); border-right: 1px solid var(--border); padding: 22px 14px; display: flex; flex-direction: column; gap: 22px; }
.mk-shell-main { min-width: 0; display: flex; flex-direction: column; }
.mk-app-topbar { position: sticky; top: 0; z-index: 30; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px clamp(18px, 3vw, 34px); border-bottom: 1px solid color-mix(in srgb, var(--border) 75%, transparent); background: color-mix(in srgb, var(--bg) 84%, transparent); backdrop-filter: blur(14px); }
.mk-app-content { width: 100%; max-width: 1320px; padding: clamp(22px, 3.2vw, 36px) clamp(18px, 3vw, 34px) 52px; margin-inline: auto; }
.mk-sidebar-brand { display: flex; align-items: center; gap: 10px; padding: 2px 8px 4px; font-family: var(--font-heading); font-size: 1.28rem; font-weight: 500; letter-spacing: -0.01em; }
.mk-sidebar-section { padding: 0 10px; font-size: 0.68rem; letter-spacing: 0.11em; text-transform: uppercase; color: color-mix(in srgb, var(--muted) 85%, transparent); font-weight: 500; }
.mk-sidebar-nav { display: flex; flex-direction: column; gap: 3px; }
.mk-sidebar-nav button, .mk-sidebar-nav a { appearance: none; border: 0; background: transparent; width: 100%; text-align: left; cursor: pointer; display: flex; align-items: center; gap: 10px; padding: 9px 11px; border-radius: calc(var(--radius) * 0.85); color: var(--muted); font-family: var(--font-body); font-size: 0.88rem; font-weight: 400; transition: background-color 150ms ease-out, color 150ms ease-out; }
.mk-sidebar-nav button:hover, .mk-sidebar-nav a:hover { background: color-mix(in srgb, var(--accent) 70%, transparent); color: var(--text); text-decoration: none; }
.mk-sidebar-nav button.is-active, .mk-sidebar-nav a.is-active, .mk-sidebar-nav a[aria-current="page"] { background: color-mix(in srgb, var(--primary) 10%, var(--accent)); color: var(--text); font-weight: 500; box-shadow: inset 2px 0 0 var(--primary); }
.mk-sidebar-card { margin-top: auto; border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.1); background: var(--bg); padding: 14px; display: flex; flex-direction: column; gap: 8px; }
.mk-sidebar-user { display: flex; align-items: center; gap: 10px; padding: 8px 9px 0; border-top: 1px solid var(--border); margin-top: 2px; }
.mk-sidebar-user strong { display: block; font-size: 0.82rem; font-weight: 500; color: var(--text); }
.mk-sidebar-user span { display: block; font-size: 0.72rem; color: var(--muted); }

.mk-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.mk-kpi { background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.25); padding: 18px 20px; box-shadow: 0 1px 2px rgba(0,0,0,0.025); display: flex; flex-direction: column; gap: 6px; }
.mk-kpi-label { font-size: 0.76rem; color: var(--muted); font-weight: 400; }
.mk-kpi-value { font-family: var(--font-heading); font-size: clamp(1.75rem, 2.5vw, 2.25rem); line-height: 1; letter-spacing: -0.02em; color: var(--text); }
.mk-kpi-trend { display: inline-flex; align-items: center; gap: 4px; font-size: 0.74rem; color: var(--muted); }
.mk-kpi-trend.is-up { color: #1f8a5b; }
.mk-kpi-trend.is-down { color: #c8372d; }
.mk-stat { box-shadow: 0 1px 2px rgba(0,0,0,0.025); }
.mk-chart { background: var(--surface); border: 1px solid var(--border); border-radius: calc(var(--radius) * 1.25); padding: 20px 22px; box-shadow: 0 1px 2px rgba(0,0,0,0.025); }
.mk-chart svg { width: 100%; height: auto; overflow: visible; }
.mk-legend { display: flex; gap: 16px; flex-wrap: wrap; font-size: 0.76rem; color: var(--muted); }
.mk-legend i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; }

.mk-aside-layout { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(280px, 0.85fr); gap: clamp(18px, 2.5vw, 28px); align-items: start; }
.mk-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 18px; }
.mk-form-grid .is-full { grid-column: 1 / -1; }
.mk-summary-card { background: linear-gradient(165deg, color-mix(in srgb, var(--accent) 78%, var(--surface)), var(--surface)); border: 1px solid color-mix(in srgb, var(--border) 90%, transparent); border-radius: calc(var(--radius) * 1.3); padding: 22px; display: flex; flex-direction: column; gap: 14px; position: sticky; top: 88px; }
.mk-summary-row { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding-bottom: 10px; border-bottom: 1px dashed color-mix(in srgb, var(--border) 85%, transparent); font-size: 0.88rem; color: var(--muted); }
.mk-summary-row strong { color: var(--text); font-weight: 500; }
.mk-summary-row:last-child { border-bottom: 0; padding-bottom: 0; }
.mk-summary-total { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding-top: 14px; border-top: 1px solid var(--border); font-size: 0.9rem; color: var(--muted); }
.mk-summary-total strong { font-family: var(--font-heading); font-size: 1.75rem; font-weight: 500; color: var(--text); }
.mk-stepper { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 22px; }
.mk-step { display: inline-flex; align-items: center; gap: 8px; font-size: 0.78rem; color: var(--muted); }
.mk-step-line { width: 28px; height: 1px; background: var(--border); }
.mk-step.is-done .mk-step-number { background: color-mix(in srgb, var(--primary) 14%, var(--surface)); color: var(--primary); border-color: color-mix(in srgb, var(--primary) 35%, var(--border)); }
.mk-step.is-active .mk-step-number { background: var(--primary); color: #fff; border-color: var(--primary); box-shadow: 0 6px 16px -8px color-mix(in srgb, var(--primary) 75%, transparent); }
.mk-step.is-active { color: var(--text); font-weight: 500; }
.mk-upload { border: 1px dashed color-mix(in srgb, var(--border) 95%, transparent); border-radius: calc(var(--radius) * 1.1); padding: 22px; text-align: center; color: var(--muted); font-size: 0.85rem; background: color-mix(in srgb, var(--accent) 30%, transparent); transition: border-color 150ms ease-out, background-color 150ms ease-out; }
.mk-upload:hover { border-color: var(--primary); background: color-mix(in srgb, var(--primary) 6%, var(--surface)); }

.mk-panel-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
.mk-panel-head h3 { margin: 0; font-size: 1.08rem; font-family: var(--font-body); font-weight: 500; letter-spacing: 0; }
.mk-table tbody tr { transition: background-color 120ms ease-out; }
.mk-table tbody tr:hover { background: color-mix(in srgb, var(--accent) 42%, transparent); }
.mk-table th { background: color-mix(in srgb, var(--accent) 32%, transparent); }
.mk-table td { font-size: 0.86rem; }
.mk-table-wrap { box-shadow: 0 1px 2px rgba(0,0,0,0.02); }

.mk-bento { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--density-gap); }
.mk-bento > * { grid-column: span 4; }
.mk-bento > .is-wide { grid-column: span 8; }
.mk-bento > .is-half { grid-column: span 6; }
.mk-bento > .is-full { grid-column: span 12; }
.mk-bento > .is-narrow { grid-column: span 3; }

.mk-bg-grid { background-image: linear-gradient(color-mix(in srgb, var(--text) 5%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--text) 5%, transparent) 1px, transparent 1px); background-size: 42px 42px; }
.mk-bg-dots { background-image: radial-gradient(color-mix(in srgb, var(--text) 10%, transparent) 1px, transparent 1px); background-size: 18px 18px; }
.mk-bg-glow { position: relative; }
.mk-bg-glow::before { content: ""; position: absolute; inset: -20% -10% auto auto; width: 520px; height: 520px; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--primary) 22%, transparent), transparent 65%); filter: blur(10px); pointer-events: none; z-index: 0; }
.mk-bg-glow > * { position: relative; z-index: 1; }
.mk-tinted { background: color-mix(in srgb, var(--accent) 65%, var(--surface)); }
.mk-gradient-text { background: linear-gradient(100deg, var(--text), color-mix(in srgb, var(--primary) 75%, var(--text))); -webkit-background-clip: text; background-clip: text; color: transparent; }
.mk-hairline-top { border-top: 1px solid var(--border); }
.mk-hairline-bottom { border-bottom: 1px solid var(--border); }
.mk-overlap { position: relative; }
.mk-overlap > .is-front { position: relative; z-index: 2; box-shadow: 0 30px 80px -34px rgba(0,0,0,0.4); }

.mk-avatar-stack .mk-avatar { border-color: var(--bg); box-shadow: 0 2px 8px -4px rgba(0,0,0,0.3); }
.mk-pricing { align-items: stretch; }
.mk-price-card.is-featured { background: linear-gradient(180deg, color-mix(in srgb, var(--primary) 7%, var(--surface)), var(--surface)); box-shadow: 0 28px 70px -42px color-mix(in srgb, var(--primary) 60%, transparent); }
.mk-footer { border-top-color: color-mix(in srgb, var(--border) 75%, transparent); }
.mk-footer-grid h4 { letter-spacing: 0.08em; }
.mk-modal-backdrop { backdrop-filter: blur(7px); }
.mk-modal { animation: mkModalIn 220ms cubic-bezier(.2,.8,.2,1) both; }
@keyframes mkModalIn { from { opacity: 0; transform: translateY(10px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
.mk-badge { letter-spacing: 0.04em; font-weight: 500; }
.mk-check::before { font-weight: 600; }
.mk-progress { height: 8px; }

.mk-reveal { animation: mkRise 640ms cubic-bezier(.22,.7,.2,1) both; animation-delay: var(--mk-delay, 0ms); }
@keyframes mkRise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
.mk-reveal-scale { animation: mkRiseScale 700ms cubic-bezier(.22,.7,.2,1) both; animation-delay: var(--mk-delay, 0ms); }
@keyframes mkRiseScale { from { opacity: 0; transform: translateY(16px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }

@media (max-width: 1100px) {
  .mk-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .mk-bento > * { grid-column: span 6; }
  .mk-bento > .is-wide { grid-column: span 12; }
}
@media (max-width: 960px) {
  .mk-shell { grid-template-columns: 1fr; }
  .mk-shell-sidebar { position: static; height: auto; border-right: 0; border-bottom: 1px solid var(--border); flex-direction: row; align-items: center; flex-wrap: wrap; padding: 12px 16px; gap: 12px; }
  .mk-sidebar-nav { flex-direction: row; flex-wrap: wrap; }
  .mk-sidebar-section, .mk-sidebar-card, .mk-sidebar-user { display: none; }
  .mk-aside-layout { grid-template-columns: 1fr; }
  .mk-summary-card { position: static; }
  .mk-app-topbar { padding: 12px 18px; }
  .mk-app-content { padding: 20px 18px 40px; }
}
@media (max-width: 700px) {
  .mk-form-grid { grid-template-columns: 1fr; }
  .mk-bento > *, .mk-bento > .is-half, .mk-bento > .is-wide, .mk-bento > .is-narrow { grid-column: span 12; }
  .mk-kpi-grid { grid-template-columns: 1fr 1fr; gap: 10px; }
  .mk-kpi { padding: 14px 16px; }
  .mk-page-head { margin-bottom: 18px; }
  .mk-stepper { gap: 6px; }
  .mk-step-line { width: 12px; }
  .mk-step span.mk-step-label { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.001ms !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; scroll-behavior: auto !important; }
}
`
