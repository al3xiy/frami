export type KitClassInfo = { name: string; description: string }

export const KIT_CLASSES: KitClassInfo[] = [
  { name: "mk-container", description: "Centered max-width 1200px content wrapper." },
  { name: "mk-section / mk-section-sm", description: "Vertical rhythm padding for page sections." },
  { name: "mk-stack / mk-stack-sm / mk-stack-lg", description: "Vertical flex layout with consistent gaps." },
  { name: "mk-row / mk-row-between", description: "Horizontal flex row, optionally space-between." },
  { name: "mk-grid-2 / mk-grid-3 / mk-grid-4", description: "Responsive multi-column grids." },
  { name: "mk-split / mk-split-wide", description: "Two-column split layout; stacks on mobile." },
  { name: "mk-nav", description: "Top navigation bar wrapper." },
  { name: "mk-brand / mk-brand-mark", description: "Wordmark and small logo mark." },
  { name: "mk-nav-links", description: "Horizontal nav link list." },
  { name: "mk-hero", description: "Hero section with generous padding." },
  { name: "mk-eyebrow", description: "Small uppercase accent label above headings." },
  { name: "mk-lede", description: "Larger intro paragraph under a heading." },
  { name: "mk-btn / mk-btn-primary / mk-btn-ghost / mk-btn-sm / mk-btn-lg", description: "Buttons; primary uses design primary colour." },
  { name: "mk-card / mk-card-hover / mk-card-icon", description: "Bordered surface card with optional hover lift and icon chip." },
  { name: "mk-badge / mk-badge-primary / mk-badge-solid", description: "Small pill badges and status chips." },
  { name: "mk-field / mk-input / mk-hint", description: "Form field wrapper, inputs, textareas, selects." },
  { name: "mk-table / mk-table-wrap", description: "Data table with thin dividers inside scroll wrapper." },
  { name: "mk-sidebar-layout / mk-sidebar / mk-sidebar-nav", description: "App shell with sidebar and main area." },
  { name: "mk-stat / mk-stat-value / mk-stat-label / mk-stat-trend", description: "Metric cards." },
  { name: "mk-list / mk-list-check / mk-list-dot / mk-list-avatar", description: "Styled feature or activity lists." },
  { name: "mk-testimonial", description: "Quote card with avatar attribution." },
  { name: "mk-pricing / mk-price-card / mk-price", description: "Three-tier pricing layout." },
  { name: "mk-footer / mk-footer-grid / mk-footer-bottom", description: "Footer columns and bottom bar." },
  { name: "mk-modal / mk-modal-backdrop", description: "Dialog panel and backdrop." },
  { name: "mk-tabs / mk-tab", description: "Horizontal tab bar." },
  { name: "mk-avatar / mk-avatar-lg / mk-avatar-stack", description: "Circular initials/avatar chips." },
  { name: "mk-timeline / mk-timeline-item / mk-step-number", description: "Vertical step-by-step timeline." },
  { name: "mk-progress", description: "Thin progress bar using a child span width." },
  { name: "mk-switch / is-on", description: "Toggle switch visual." },
  { name: "mk-label / mk-overline / mk-muted / mk-small", description: "Typography helpers." },
  { name: "data-placeholder", description: 'Image placeholder block, e.g. <div data-placeholder="image 16:9"></div>. Never use remote images.' },
  { name: "data-link", description: 'Put on an <a> or button-like element to link screens, e.g. <a class="mk-btn mk-btn-primary" data-link="signup">. Never use real hrefs.' },
  { name: "data-section", description: 'Every top-level block is <section data-section="kebab-id"> with a unique id.' },
]

export function formatKitClasses(): string {
  return KIT_CLASSES.map((c) => `- ${c.name}: ${c.description}`).join("\n")
}
