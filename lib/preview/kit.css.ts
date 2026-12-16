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
`
