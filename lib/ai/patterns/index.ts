export type Pattern = {
  id: string
  keywords: string[]
  title: string
  blueprint: string
}

/**
 * Structural playbooks (not visual templates). They describe professional
 * composition and interaction beats so the generator doesn't fall back to
 * sparse, generic layouts — while still inventing a distinct art direction.
 */
export const PATTERNS: Pattern[] = [
  {
    id: "landing",
    keywords: ["landing", "home", "homepage", "marketing", "waitlist", "launch", "agency", "saas", "website", "hero"],
    title: "Landing page composition",
    blueprint: `LANDING PAGE BLUEPRINT
- Sticky refined navigation: wordmark + 3–4 links + primary CTA; working mobile menu.
- Hero: asymmetric or split composition (6/6 or 7/5), oversized display headline (clamp 3rem–5.5rem, tight leading), specific promise (not generic), supporting copy < 60ch, primary + secondary CTA, proof strip (logos/metrics/avatars) and a bespoke visual: CSS/SVG product preview (browser or phone frame, mini dashboard, cards, chart) — never an empty grey box.
- Follow with 4–6 intentional sections with varied rhythm, not identical card rows: alternating split feature blocks, a bento grid with one oversized tile, a horizontal steps/timeline strip (numbered only if truly sequential), a testimonial with real names and roles, pricing with monthly/annual toggle, FAQ accordion, final CTA band, rich multi-column footer.
- Backgrounds: subtle layered gradients, grid/paper texture, soft colour glows or geometric SVG; one memorable visual moment.
- Functional: nav links scroll or switch views, CTAs open a signup/demo modal or move to a form View, pricing toggle updates prices, FAQ accordion, mobile menu, form validates inline and shows success state.`
  },
  {
    id: "app-shell",
    keywords: ["dashboard", "admin", "portal", "system", "management", "analytics", "overview", "metrics", "report", "workspace", "crm", "hr", "leave"],
    title: "App shell & dashboard",
    blueprint: `APP SHELL / DASHBOARD BLUEPRINT
- Use a real application shell: fixed sidebar (220–260px) with wordmark, grouped nav with icons/sections, active state, user card at bottom; topbar with page context, search input, quick action button, notification bell and avatar menu; main content area with max-width and generous padding. Collapse sidebar into a top bar / horizontal nav under 900px.
- Page header: clear title + short supporting line + primary action button (not a floating empty form).
- Content rhythm: KPI stat cards with trend/sparklines; a main chart panel (SVG area/bar/donut with labels and legends); a data table with search, filter chips/tabs, status badges, avatars, row actions and pagination; a side panel for recent activity / upcoming tasks / progress; secondary cards with purposeful unequal sizes.
- Forms live inside this shell on their own View: use a split layout — main form card with 2-column grid of labelled fields, grouped sections and helper text; right aside with live summary, progress/stepper, policy info or preview. Never leave a lonely narrow form floating in empty space.
- Functional: sidebar/nav switches views or filters sections, search filters table rows live, filter tabs work, add/edit modals open and update in-memory data, toggles/checkboxes update state, row actions work, forms validate and show success states, mobile nav toggles.`
  },
  {
    id: "form",
    keywords: ["form", "settings", "profile", "preferences", "account", "signup", "sign in", "login", "register", "checkout", "leave", "request", "apply", "create"],
    title: "Form / request flow",
    blueprint: `FORM / REQUEST FLOW BLUEPRINT
- Never render a single-column bare form on an empty page. Build a composed split layout: header with page title + back link; main content (about 62%) with a progress stepper when multi-step, a card containing fields grouped in a 2-column responsive grid (full-width for long inputs/textareas), clear labels above fields, hints, inline validation messages and a total/computed summary row; right aside (about 38%) with a contextual card: live preview/summary, balance/price breakdown, policy notes, reviewer/approver info or helpful checklist.
- Inputs must feel product-grade: comfortable 44–48px height, subtle surface contrast, clean borders, focus glow, date/select styling, segmented/radio cards where appropriate, upload/dropzone visuals, calculated badges/chips.
- Actions: Back/Continue or Cancel/Save buttons in a clear footer row; primary action validates inline, shows loading briefly then moves to a designed confirmation View with a check mark/illustration, summary of entered data and next actions. Keep state across Back/Continue.
- Functional: all inputs editable, computed fields (e.g., total days, price, discount) update live, selects/radios work, validation errors appear/clear, submit/continue transitions views, back returns with data intact.`
  },
  {
    id: "pricing",
    keywords: ["pricing", "plans", "subscription", "tiers", "billing", "comparison"],
    title: "Pricing section",
    blueprint: `PRICING BLUEPRINT
- Heading + monthly/annual segmented toggle that actually updates prices and billing copy.
- 3 plans with one clearly featured (accent border/raised surface/badge), plan name, short positioning line, large price, billing note, feature list with check icons, clear CTA per plan; keep cards aligned and scannable.
- Optional feature comparison table and pricing FAQ accordion; CTA opens signup/demo modal with chosen plan pre-filled.`
  },
  {
    id: "onboarding",
    keywords: ["onboarding", "steps", "setup", "wizard", "verify", "kyc", "next steps", "progress"],
    title: "Onboarding / wizard",
    blueprint: `ONBOARDING / WIZARD BLUEPRINT
- Show a horizontal or vertical stepper with completed/current/upcoming states; page title explains the current step and why it matters.
- Main card contains the step's form in a logical grid with inline hints/validation; aside shows progress, estimated time, what's next or a summary preview.
- Next validates and advances (updating stepper + summary), Back preserves state; final step shows a designed success state with summary and primary next action.`
  },
  {
    id: "data-table",
    keywords: ["table", "list", "records", "transactions", "invoices", "payments", "customers", "inventory", "employees", "students"],
    title: "Data table / records",
    blueprint: `DATA TABLE BLUEPRINT
- Header row with title, count, search field, filter tabs/selects, primary "Add" action.
- Table inside a refined surface with column headers, realistic rows, avatars/status badges, numeric alignment, hover state, row action menu (working dropdown), selection checkboxes with bulk action bar, pagination/footer count.
- Search + filters actually filter rows; sorting indicators work; clicking row or action opens a detail drawer/modal; add action opens a validated modal that appends a row; empty state with illustration and reset action when filters return nothing.`
  },
  {
    id: "empty-state",
    keywords: ["empty", "no results", "zero", "first run", "welcome"],
    title: "Empty state",
    blueprint: `EMPTY STATE BLUEPRINT
- Compose within the real page shell, not a floating box: show a simple custom SVG line illustration or geometric composition, clear title explaining what appears here, one helpful sentence, primary action button (opens modal / switches view) and optional secondary link.`
  },
  {
    id: "workflow",
    keywords: ["workflow", "flow", "booking", "journey", "multi-step", "system", "booking", "reservation"],
    title: "Multi-view workflow artifact",
    blueprint: `WORKFLOW / SYSTEM ARTIFACT BLUEPRINT
- ONE HTML file with every view as <section data-section="view-slug" data-view="slug" hidden-ish>; a data-goto="slug" router toggles views, updates active nav/step indicators and scrolls to top. Shared JS state object holds user choices across views.
- Give each view strong composition: view 1 landing/marketing (hero + services/options with working select buttons + primary CTA), view 2 browse/select (filterable cards/list with selection state + continue), view 3 schedule/details (form with inputs, date/time chips, validation, live summary), view 4 review/confirmation (summary of choices, reference number, next actions, "Start over" resets state).
- Persistent top nav / progress bar across views; Back/Continue controls; success view reflects entered data; all buttons, filters, selects, forms and modals work. A shell/sidebar works well for internal steps.
- Use consistent tokens, varied yet rhythmic layouts and bespoke visuals (CSS/SVG previews, maps/calendar tiles, avatar stacks, status badges).`
  },
]

export function selectPatterns(prompt: string, max = 3): Pattern[] {
  const haystack = prompt.toLowerCase()
  const scored = PATTERNS.map((pattern) => {
    let score = 0
    for (const keyword of pattern.keywords) {
      if (haystack.includes(keyword)) score += keyword.includes(" ") ? 2 : 1
    }
    return { pattern, score }
  })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
  if (scored.length === 0) return [PATTERNS[0]]
  return scored.slice(0, max).map((s) => s.pattern)
}
