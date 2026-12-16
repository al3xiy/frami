export type Pattern = {
  id: string
  keywords: string[]
  title: string
  html: string
}

export const PATTERNS: Pattern[] = [
  {
    id: "hero",
    keywords: ["landing", "home", "hero", "marketing", "waitlist", "launch", "agency", "saas", "website"],
    title: "Marketing hero",
    html: `<section data-section="hero" class="mk-hero">
  <div class="mk-container mk-split">
    <div class="mk-stack">
      <span class="mk-eyebrow">For growing teams</span>
      <h1>Invoices reconciled before your coffee cools.</h1>
      <p class="mk-lede">LedgerLane matches M-Pesa payments to invoices automatically, so finance teams close the month without spreadsheets.</p>
      <div class="mk-row">
        <a class="mk-btn mk-btn-primary mk-btn-lg" data-link="signup">Start free trial</a>
        <a class="mk-btn mk-btn-ghost" data-link="pricing">See pricing</a>
      </div>
    </div>
    <div data-placeholder="image 4:3"></div>
  </div>
</section>`,
  },
  {
    id: "pricing",
    keywords: ["pricing", "plans", "subscription", "tiers", "billing"],
    title: "Pricing tiers",
    html: `<section data-section="pricing" class="mk-section">
  <div class="mk-container">
    <div class="mk-center mk-stack-sm" style="margin-bottom: 44px">
      <span class="mk-overline">Pricing</span>
      <h2>Simple plans that grow with you</h2>
      <p>All plans include unlimited projects and client review links.</p>
    </div>
    <div class="mk-pricing">
      <div class="mk-price-card">
        <span class="mk-badge">Starter</span>
        <div class="mk-price">KES 0<span>/month</span></div>
        <ul class="mk-list mk-list-check">
          <li>2 active projects</li>
          <li>Client share links</li>
          <li>HTML export</li>
        </ul>
        <a class="mk-btn" data-link="signup">Get started</a>
      </div>
      <div class="mk-price-card is-featured">
        <span class="mk-badge mk-badge-primary">Studio</span>
        <div class="mk-price">KES 2,500<span>/month</span></div>
        <ul class="mk-list mk-list-check">
          <li>Unlimited projects</li>
          <li>Flows and handoff specs</li>
          <li>Client approvals</li>
        </ul>
        <a class="mk-btn mk-btn-primary" data-link="signup">Start free trial</a>
      </div>
      <div class="mk-price-card">
        <span class="mk-badge">Agency</span>
        <div class="mk-price">KES 7,500<span>/month</span></div>
        <ul class="mk-list mk-list-check">
          <li>Team workspaces</li>
          <li>Custom design systems</li>
          <li>Priority support</li>
        </ul>
        <a class="mk-btn" data-link="signup">Talk to sales</a>
      </div>
    </div>
  </div>
</section>`,
  },
  {
    id: "dashboard",
    keywords: ["dashboard", "analytics", "overview", "metrics", "admin", "report"],
    title: "Dashboard shell",
    html: `<section data-section="dashboard-shell" class="mk-section-sm">
  <div class="mk-sidebar-layout">
    <aside class="mk-sidebar">
      <a class="mk-brand" data-link="dashboard"><span class="mk-brand-mark">N</span>NovaPay</a>
      <nav class="mk-sidebar-nav" aria-label="Primary">
        <a class="is-active" data-link="dashboard">Overview</a>
        <a data-link="payments">Payments</a>
        <a data-link="customers">Customers</a>
        <a data-link="settings">Settings</a>
      </nav>
    </aside>
    <div style="padding: 28px 32px">
      <div class="mk-row-between" style="margin-bottom: 24px">
        <div><span class="mk-overline">Overview</span><h2 style="margin: 4px 0 0">Good morning, Wanjiru</h2></div>
        <a class="mk-btn mk-btn-primary mk-btn-sm" data-link="payments">New payout</a>
      </div>
      <div class="mk-grid-4" style="margin-bottom: 24px">
        <div class="mk-stat"><div class="mk-stat-label">Volume today</div><div class="mk-stat-value">KES 482k</div><div class="mk-stat-trend">+12.4% vs yesterday</div></div>
        <div class="mk-stat"><div class="mk-stat-label">Successful</div><div class="mk-stat-value">1,284</div><div class="mk-stat-trend">98.2% success rate</div></div>
        <div class="mk-stat"><div class="mk-stat-label">Pending</div><div class="mk-stat-value">37</div></div>
        <div class="mk-stat"><div class="mk-stat-label">Avg. settlement</div><div class="mk-stat-value">4.2s</div></div>
      </div>
      <div class="mk-card"><h3>Recent transactions</h3><div class="mk-table-wrap" style="margin-top: 16px"><table class="mk-table"><thead><tr><th>Customer</th><th>Channel</th><th>Amount</th><th>Status</th></tr></thead><tbody><tr><td>Grace Muthoni</td><td>M-Pesa</td><td>KES 12,400</td><td><span class="mk-badge mk-badge-primary">Paid</span></td></tr><tr><td>Brian Ochieng</td><td>Card</td><td>KES 8,950</td><td><span class="mk-badge mk-badge-primary">Paid</span></td></tr><tr><td>Faith Njeri</td><td>M-Pesa</td><td>KES 3,200</td><td><span class="mk-badge">Pending</span></td></tr></tbody></table></div></div>
    </div>
  </div>
</section>`,
  },
  {
    id: "data-table",
    keywords: ["table", "list", "records", "transactions", "invoices", "payments", "customers", "inventory"],
    title: "Data table",
    html: `<section data-section="records-table" class="mk-section-sm">
  <div class="mk-container mk-stack">
    <div class="mk-row-between">
      <div><span class="mk-overline">Operations</span><h2 style="margin: 4px 0 0">Invoices</h2></div>
      <div class="mk-row"><input class="mk-input" style="width: 220px" placeholder="Search invoices" aria-label="Search invoices" /><button class="mk-btn mk-btn-primary mk-btn-sm" type="button">New invoice</button></div>
    </div>
    <div class="mk-table-wrap">
      <table class="mk-table">
        <thead><tr><th>Invoice</th><th>Client</th><th>Issued</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>
          <tr><td>INV-2041</td><td>Savannah Logistics</td><td>14 May 2026</td><td>KES 84,000</td><td><span class="mk-badge mk-badge-primary">Paid</span></td></tr>
          <tr><td>INV-2040</td><td>Kijani Foods</td><td>13 May 2026</td><td>KES 46,500</td><td><span class="mk-badge">Awaiting payment</span></td></tr>
          <tr><td>INV-2039</td><td>Mara Studio</td><td>11 May 2026</td><td>KES 120,000</td><td><span class="mk-badge mk-badge-primary">Paid</span></td></tr>
          <tr><td>INV-2038</td><td>Rift Coffee Co.</td><td>09 May 2026</td><td>KES 31,200</td><td><span class="mk-badge">Overdue</span></td></tr>
        </tbody>
      </table>
    </div>
  </div>
</section>`,
  },
  {
    id: "settings-form",
    keywords: ["settings", "form", "profile", "preferences", "account", "onboarding", "signup", "sign in", "login", "register", "checkout"],
    title: "Settings / form",
    html: `<section data-section="settings-form" class="mk-section">
  <div class="mk-container mk-narrow mk-stack">
    <div><span class="mk-overline">Workspace</span><h2 style="margin: 4px 0 0">Business details</h2><p>These details appear on invoices and payment receipts.</p></div>
    <div class="mk-card mk-stack">
      <div class="mk-grid-2">
        <div class="mk-field"><label for="biz-name">Business name</label><input id="biz-name" class="mk-input" value="Kijani Foods Ltd" /></div>
        <div class="mk-field"><label for="biz-phone">M-Pesa till</label><input id="biz-phone" class="mk-input" value="5123456" /></div>
      </div>
      <div class="mk-field"><label for="biz-email">Billing email</label><input id="biz-email" class="mk-input" value="accounts@kijanifoods.co.ke" /><span class="mk-hint">Receipts are sent here automatically.</span></div>
      <div class="mk-field"><label for="biz-note">Customer note</label><textarea id="biz-note" class="mk-input">Thank you for your business. Payments reconcile within 5 minutes.</textarea></div>
    </div>
    <div class="mk-row-between"><span class="mk-muted mk-small">Last updated 2 minutes ago</span><button class="mk-btn mk-btn-primary" type="button">Save changes</button></div>
  </div>
</section>`,
  },
  {
    id: "empty-state",
    keywords: ["empty", "no results", "zero", "first run", "get started", "welcome"],
    title: "Empty state",
    html: `<section data-section="empty-state" class="mk-section">
  <div class="mk-container mk-narrow mk-center mk-stack">
    <div class="mk-card mk-stack" style="align-items: center; padding: 56px 32px">
      <span class="mk-badge">No projects yet</span>
      <h2>Start with your first client mockup</h2>
      <p>Describe the page you have in mind and share it with your client for feedback.</p>
      <button class="mk-btn mk-btn-primary" type="button">Create a screen</button>
    </div>
  </div>
</section>`,
  },
  {
    id: "onboarding-step",
    keywords: ["onboarding", "steps", "setup", "wizard", "verify", "kyc", "next steps", "progress"],
    title: "Onboarding steps",
    html: `<section data-section="onboarding-steps" class="mk-section">
  <div class="mk-container mk-narrow mk-stack">
    <div class="mk-row-between"><span class="mk-overline">Step 2 of 3</span><span class="mk-badge mk-badge-primary">Almost there</span></div>
    <div class="mk-progress"><span style="width: 66%"></span></div>
    <h2>Verify your business</h2>
    <div class="mk-timeline">
      <div class="mk-timeline-item"><span class="mk-step-number">1</span><div><h4>Business details</h4><p>Added your trading name and M-Pesa till.</p></div></div>
      <div class="mk-timeline-item"><span class="mk-step-number">2</span><div><h4>Documents</h4><p>Upload your KRA PIN certificate and business permit.</p><div class="mk-row" style="margin-top: 10px"><button class="mk-btn mk-btn-sm" type="button">Upload documents</button></div></div></div>
      <div class="mk-timeline-item"><span class="mk-step-number">3</span><div><h4>Go live</h4><p>Enable payouts and share your payment link.</p></div></div>
    </div>
  </div>
</section>`,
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
