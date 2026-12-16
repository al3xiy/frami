# Prefigure — Blueprint.md (v0.0.1)

> Working name: **Prefigure**. Keep the name in one constant (`APP_NAME` in `src/config/app.ts`) so it can be renamed in one place.
> Tagline: *Show it before you build it.*

---

## 0. How to use this document (instructions for the coding agent)

- Build in the phases in section 18, in order. Finish and verify each phase before starting the next.
- Do not add libraries that are not listed in section 3 without a clear reason. Prefer fewer dependencies.
- **Never hardcode an AI model ID anywhere in the codebase.** Models come from the provider's live model list and are chosen in the database (section 9). This is a hard rule.
- Never use Prisma. The ORM is Drizzle on Neon, permanently.
- Every query must be scoped to the signed-in user. No exceptions except the public share routes (section 13).
- When something in this document is ambiguous, pick the simpler option, note the decision in `DECISIONS.md`, and keep going.

---

## 1. Product summary

Prefigure lets a developer turn an idea into a professional-looking UI mockup in minutes, so clients can see the product before it is built.

The user describes a page, a section, or a whole workflow in plain language. The app generates clean **plain HTML and CSS** mockups (no app logic), and the user refines them by chatting or by regenerating one section at a time. Screens are grouped into projects, linked into flows, shared with clients through a private link, and exported as HTML/CSS or as a spec for a coding agent.

**Who it is for:** developers and small agencies who do not have a designer's eye, and who need to win clients by showing the product early.

**What makes it different from "AI makes a webpage":**
1. A built-in design system and a **Mockup Kit** (shared CSS component classes) so output looks consistent and sophisticated, not generic.
2. Section-level control (regenerate one section, keep the rest).
3. Flows: screens linked into a clickable workflow.
4. Client review: share link, comments, approve / request changes.
5. Handoff: export a spec a coding agent can build from.

---

## 2. Principles

1. **Output quality beats feature count.** If a feature fights quality or speed, cut it.
2. **Fast.** First visible pixels of a generation appear in under 2 seconds on a normal connection. Everything streams.
3. **Plain HTML/CSS only.** No JS in generated mockups. The preview is isolated and safe.
4. **Swappable AI.** Provider and models are configuration, not code.
5. **Quiet, sophisticated UI.** Negative space, thin type, one bold accent.
6. **No drag-and-drop canvas editing in v1.** Edit by prompt, by section, and by code.

---

## 3. Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js (latest stable, App Router, full stack). Use `proxy.ts` (not `middleware.ts`) if on Next.js 16+. |
| Language | TypeScript (strict) |
| Validation | Zod |
| Styling | Tailwind CSS (latest, v4 CSS-first config) |
| UI components | shadcn/ui, **install all components** |
| Icons | Remix Icon (`@remixicon/react`) |
| Database | PostgreSQL on **Neon** |
| ORM | **Drizzle ORM** + `drizzle-kit` |
| DB driver | `@neondatabase/serverless` (`drizzle-orm/neon-http` by default; `neon-serverless` Pool only where a transaction is required) |
| Auth | **Better Auth** with the Drizzle adapter |
| Server state | TanStack React Query |
| Client state | Local component state + URL state. Add Zustand only if the editor genuinely needs it. |
| AI client | Vercel AI SDK (`ai`) with `@ai-sdk/openai-compatible` (Groq is OpenAI-compatible, so any compatible provider can replace it) |
| HTML handling | `cheerio` (section replace), `sanitize-html` (HTML), `css-tree` (CSS sanitising) |
| Flow view | `@xyflow/react` |
| Export | `fflate` (zip) |
| Toasts | Sonner (comes with shadcn) |
| Fonts | `next/font/google` |
| Hosting | Vercel. Neon pooled connection string at runtime, direct string for migrations. |
| Tests | Vitest (parsers, sanitiser, section replace), Playwright (one smoke path) |

Setup commands (adapt to the latest CLI syntax):

```bash
npx create-next-app@latest prefigure --ts --tailwind --app --src-dir --eslint
npx shadcn@latest init
npx shadcn@latest add --all
npm i drizzle-orm @neondatabase/serverless better-auth zod @tanstack/react-query \
  ai @ai-sdk/openai-compatible @remixicon/react @xyflow/react \
  cheerio sanitize-html css-tree fflate nanoid
npm i -D drizzle-kit @types/sanitize-html vitest @playwright/test
```

---

## 4. Project structure

```
src/
  app/
    (marketing)/page.tsx            # simple landing, redirects signed-in users to /app
    (auth)/sign-in/page.tsx
    (auth)/sign-up/page.tsx
    app/                            # authenticated area
      layout.tsx                    # shell: sidebar + topbar
      page.tsx                      # projects dashboard
      p/[projectId]/page.tsx        # project overview (screens, flows, design, share tabs)
      p/[projectId]/s/[screenId]/page.tsx   # editor
      settings/models/page.tsx      # AI provider + model selection
      settings/account/page.tsx
    p/[token]/page.tsx              # PUBLIC client preview (read-only)
    api/
      auth/[...all]/route.ts        # Better Auth handler
      generate/route.ts             # streaming generation
      edit/route.ts                 # streaming edit / section regenerate
      flow-plan/route.ts            # workflow -> screens plan
      models/refresh/route.ts       # fetch live model list from provider
      models/test/route.ts          # run model test
      export/[projectId]/route.ts   # zip
  components/
    ui/                             # shadcn (generated)
    editor/ preview/ flow/ share/ settings/ auth/
  db/
    index.ts                        # drizzle + neon client
    schema/ (auth.ts, app.ts, ai.ts, index.ts)
  lib/
    auth.ts auth-client.ts
    ai/ (provider.ts, models.ts, roles.ts, fallback.ts, prompts/, kit/, patterns/)
    html/ (sanitize.ts, sections.ts, partial.ts)
    preview/ (shell.html.ts, kit.css.ts)
    limits.ts
  config/app.ts
drizzle/                            # migrations
DECISIONS.md
```

---

## 5. Design system

**Mood:** sophisticated, calm, editorial. Lots of negative space. One electric accent that appears only where the eye should go.

### 5.1 Colour tokens

| Token | Hex | Use |
|---|---|---|
| charcoal-950 | `#141416` | dark background |
| charcoal-900 | `#1B1B1E` | main text (light mode), cards (dark) |
| charcoal-800 | `#26262A` | dark surfaces |
| charcoal-700 | `#34343A` | dark borders |
| sand-50 | `#FAF7F2` | main background (light) |
| sand-100 | `#F3EEE5` | muted surfaces |
| sand-200 | `#E9E1D2` | secondary, hover |
| sand-300 | `#D9CDB6` | borders, dividers |
| sand-400 | `#C2B190` | subtle accents, captions on dark |
| electric-500 | `#2B4BFF` | **primary: buttons, links, focus, key highlights** |
| electric-600 | `#1F38E0` | primary hover/pressed |
| electric-400 | `#5B76FF` | primary on dark, glows |

Rules:
- Electric blue is used for primary buttons, focus rings, active states, the sign-in page, and small highlights. **Never** for large background areas in the app shell.
- Default theme is light (sand background, charcoal text). Dark theme is charcoal background, sand text. Include a theme toggle.
- Body text contrast must pass WCAG AA.

### 5.2 Map to shadcn variables (`globals.css`)

```css
:root {
  --radius: 0.625rem;               /* medium radius, 10px */
  --background: #FAF7F2;
  --foreground: #1B1B1E;
  --card: #FDFBF8;
  --card-foreground: #1B1B1E;
  --popover: #FDFBF8;
  --popover-foreground: #1B1B1E;
  --primary: #2B4BFF;
  --primary-foreground: #FFFFFF;
  --secondary: #E9E1D2;
  --secondary-foreground: #1B1B1E;
  --muted: #F3EEE5;
  --muted-foreground: #6B665C;
  --accent: #F3EEE5;
  --accent-foreground: #1B1B1E;
  --destructive: #C8372D;
  --border: #D9CDB6;
  --input: #D9CDB6;
  --ring: #2B4BFF;
}
.dark {
  --background: #141416;
  --foreground: #F3EEE5;
  --card: #1B1B1E;
  --card-foreground: #F3EEE5;
  --popover: #1B1B1E;
  --popover-foreground: #F3EEE5;
  --primary: #2B4BFF;
  --primary-foreground: #FFFFFF;
  --secondary: #26262A;
  --secondary-foreground: #F3EEE5;
  --muted: #26262A;
  --muted-foreground: #A39D8F;
  --accent: #26262A;
  --accent-foreground: #F3EEE5;
  --destructive: #E5564B;
  --border: #34343A;
  --input: #34343A;
  --ring: #5B76FF;
}
```

Also expose `charcoal-*`, `sand-*`, `electric-*` as Tailwind theme colours.

### 5.3 Typography (thin, long, elegant)

- **Display / headings:** Cormorant Garamond, weights 300 and 400. Tall, thin, elegant. Large sizes, tight leading (1.05 to 1.15), slight negative tracking on big headings.
- **UI / body:** Jost, weights 300 and 400 (500 only for buttons and small emphasis). Body size 15 to 16px, line-height 1.7.
- **Mono (code view):** JetBrains Mono, weight 300 or 400.
- **Small labels:** uppercase, tracking `0.14em`, size 11 to 12px, weight 400, muted colour.
- Never go below weight 300. Thin type must stay legible.
- Expose fonts as CSS variables (`--font-display`, `--font-ui`, `--font-mono`) so they can be swapped in one file.

### 5.4 Layout and feel

- Generous spacing: sections use 96 to 160px vertical padding on desktop. Cards have 24 to 32px padding.
- Borders are 1px, low contrast. Shadows are rare and soft. Prefer whitespace to boxes.
- Radius: `rounded-lg` (10px) for inputs, buttons, cards; `rounded-xl` for large panels and dialogs. Nothing fully pill-shaped except badges.
- Primary button: electric-500 fill, white text, weight 500, height 44px, hover `electric-600` with a soft glow `0 10px 30px -10px rgba(43,75,255,.55)`, active scale `0.98`.
- Focus ring: 2px electric with 2px offset. Always visible on keyboard focus.
- Motion: 150 to 250ms ease-out, small and purposeful. Respect `prefers-reduced-motion`.
- Empty states are calm: a thin line illustration or just type, one clear action.

---

## 6. Sign-in page (make it memorable)

**Concept: "the wireframe that becomes real."** The left side shows a wireframe quietly drawing itself, and one block lights up in electric blue.

### Layout (desktop)
Split screen, 55 / 45.

**Left panel (charcoal-950):**
- Background: a very faint sand blueprint grid (1px lines at about 6% opacity, 48px squares) with a soft radial vignette.
- Centre: an animated composition built from inline SVG and CSS only (no video, no heavy libs):
  1. A thin sand-coloured browser frame draws itself with a stroke-dash animation.
  2. Inside it, thin outlined blocks draw in sequence: nav bar, hero headline lines, a button, three feature cards, a footer.
  3. The hero button block then **fills with electric blue** and a small label fades in on it.
  4. A cursor arrow with an electric-blue "Client" tag glides in and drops a pin comment bubble on a feature card ("Love this section").
  5. After a pause, the lines fade and the loop restarts. Total loop about 12 seconds.
- Over or beside the composition: the headline **"Show it before you build it."** in Cormorant Garamond, weight 300, very large, sand-100. One word ("before") in electric-400 italic.
- Small caption under it in sand-400, Jost 300: "Mockups, flows and client reviews, in minutes."
- Bottom-left: the wordmark, tiny and spaced. Bottom-right: a small thin-line counter such as "01 / Describe  02 / Refine  03 / Share" with the active step lighting electric as the animation progresses.
- A 1px vertical divider between panels with a single small electric dot that travels slowly down it.

**Right panel (sand-50):**
- Lots of padding (at least 72px), content max width 380px, vertically centred.
- Small uppercase label "WELCOME BACK", then a heading "Sign in" in Cormorant, size about 48px, weight 300.
- Fields: Email, Password. Labels are small and thin. Inputs are 48px tall, 1px sand-300 border, radius 10px, transparent background, electric focus ring with a soft glow.
- Primary button "Continue" full width, electric blue (see 5.4), with a thin arrow icon (Remix Icon `ri-arrow-right-line`) that nudges right on hover.
- Divider "or" in thin type, then an outlined "Continue with Google" button (only rendered if Google credentials are configured).
- Footer link: "New here? Create an account". Small links for terms and privacy in muted type.
- Inline validation with Zod. Errors appear as thin red text under the field, never as alerts. Loading state shows a small spinner inside the button.

### Mobile
The left panel collapses into a short charcoal band (about 220px) at the top with the animation scaled down and the headline smaller. The form sits below on sand.

### Requirements
- Animation uses CSS keyframes and SVG only, runs on the compositor (transform and opacity), and is disabled when `prefers-reduced-motion` is set (show the final static frame).
- Sign-up page uses the same layout with the heading "Create your account".
- Passes keyboard navigation and screen-reader checks. The animation is `aria-hidden`.

---

## 7. Information architecture and routes

| Route | Purpose |
|---|---|
| `/` | Minimal landing (headline, one CTA, link to sign in) |
| `/sign-in`, `/sign-up` | Auth (section 6) |
| `/app` | Projects dashboard: grid of project cards with a thumbnail of the first screen, create-project dialog |
| `/app/p/[projectId]` | Project overview with tabs: **Screens**, **Flows**, **Design system**, **Share**, **Export** |
| `/app/p/[projectId]/s/[screenId]` | Editor |
| `/app/settings/models` | AI provider and model selection |
| `/app/settings/account` | Profile, theme, sign out, delete account |
| `/p/[token]` | Public client preview (read-only, optional password) |

App shell: left sidebar (projects list, settings), thin top bar, command palette on `Cmd/Ctrl+K` (shadcn Command) for jump-to-project, new screen, switch theme.

---

## 8. Data model (Drizzle, Postgres on Neon)

Generate the Better Auth tables with `npx @better-auth/cli generate` and place them in `db/schema/auth.ts` (user, session, account, verification). Then add the app tables below. Use `uuid` primary keys with `defaultRandom()` for app tables, and `timestamp` columns with `defaultNow()`.

```ts
// db/schema/app.ts (sketch, finish the details)
export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  designSystem: jsonb("design_system").$type<DesignSystem>().notNull(), // tokens, see 10.2
  fidelity: text("fidelity").notNull().default("hifi"),                 // "wireframe" | "hifi"
  createdAt, updatedAt,
});

export const screens = pgTable("screens", {
  id, projectId (fk cascade), name, slug, device: text("device").default("desktop"), // desktop|tablet|mobile
  html: text("html").notNull().default(""),   // sanitised body markup with data-section attributes
  css: text("css").notNull().default(""),     // sanitised screen-specific CSS
  position: integer("position").notNull().default(0),
  currentVersionId: uuid("current_version_id"),
  createdAt, updatedAt,
});

export const screenVersions = pgTable("screen_versions", {
  id, screenId (fk cascade), html, css,
  prompt: text("prompt"), kind: text("kind"),          // generate | edit | section | restore | manual
  model: text("model"),                                 // model id used (recorded, never hardcoded)
  createdAt,
});

export const flows = pgTable("flows", { id, projectId, name, createdAt });
export const flowNodes = pgTable("flow_nodes", { id, flowId, screenId, x: real, y: real });
export const flowEdges = pgTable("flow_edges", {
  id, flowId, fromScreenId, toScreenId,
  label: text("label"), hotspot: text("hotspot"),       // value of a data-link attribute in the screen HTML
});

export const shareLinks = pgTable("share_links", {
  id, projectId, token: text("token").notNull().unique(),   // 24+ chars from nanoid
  scope: text("scope").default("project"), screenId: uuid("screen_id"),
  passwordHash: text("password_hash"), expiresAt: timestamp("expires_at"),
  allowComments: boolean("allow_comments").default(true),
  revokedAt: timestamp("revoked_at"), createdAt,
});

export const comments = pgTable("comments", {
  id, screenId, shareLinkId: uuid("share_link_id"),
  authorName: text("author_name").notNull(), body: text("body").notNull(),
  x: real("x"), y: real("y"),                            // pin position as 0..1 of the screen
  sectionId: text("section_id"),
  status: text("status").default("open"),                // open | resolved
  parentId: uuid("parent_id"), createdAt,
});

export const screenReviews = pgTable("screen_reviews", {   // client decision per screen
  id, screenId, shareLinkId, authorName, decision: text("decision"), // approved | changes_requested
  note: text("note"), createdAt,
});

export const usageDaily = pgTable("usage_daily", {
  userId, day: date("day"), generations: integer("generations").default(0),
  // primary key (userId, day)
});
```

```ts
// db/schema/ai.ts
export const aiSettings = pgTable("ai_settings", {          // one row per user
  userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  baseUrl: text("base_url"),             // null = use AI_BASE_URL env default
  excludePatterns: jsonb("exclude_patterns").$type<string[]>(), // e.g. ["whisper","guard","tts"], editable
  updatedAt,
});

export const aiModels = pgTable("ai_models", {              // cache of the provider's live list
  id: uuid("id").primaryKey().defaultRandom(),
  userId, providerKey: text("provider_key").notNull(),
  modelId: text("model_id").notNull(),                       // as returned by the provider
  ownedBy: text("owned_by"), contextWindow: integer("context_window"),
  active: boolean("active").default(true),
  supportsJson: boolean("supports_json"),                    // set by the model test
  lastTest: jsonb("last_test").$type<ModelTestResult>(),
  fetchedAt: timestamp("fetched_at").defaultNow(),
  // unique (userId, providerKey, modelId)
});

export const aiRoleModels = pgTable("ai_role_models", {     // which models serve which job, ordered (fallback chain)
  id, userId,
  role: text("role").notNull(),                              // generator | editor | planner | spec
  modelId: text("model_id").notNull(),
  priority: integer("priority").notNull(),                   // 0 = first choice
});

export const aiRuns = pgTable("ai_runs", {                  // observability
  id, userId, role, modelId, kind, status, latencyMs, firstTokenMs,
  inputTokens, outputTokens, error: text("error"), createdAt,
});
```

Notes:
- Use `neon-http` for normal queries. If a transaction is truly needed (e.g. replace a screen and write a version atomically), use the `neon-serverless` Pool for that function only.
- Add indexes on every foreign key and on `share_links.token`.
- Cap `screen_versions` at 50 per screen (delete the oldest on insert).

---

## 9. AI layer (dynamic and swappable)

### 9.1 Provider
Single abstraction in `lib/ai/provider.ts`:

- Reads `AI_BASE_URL` (default: Groq's OpenAI-compatible base URL) and `AI_API_KEY` from env, with an optional per-user `baseUrl` override from `ai_settings`.
- Creates the model client with `createOpenAICompatible(...)` from the AI SDK. Because it is OpenAI-compatible, the user can later point it at OpenRouter, a LiteLLM gateway, or a self-hosted vLLM server by changing configuration only.
- API keys are server-only. Never send them to the client, never log them.

### 9.2 Live model list (nothing hardcoded)
- `POST /api/models/refresh` calls the provider's `GET {baseUrl}/models`, then upserts rows into `ai_models`. Treat every field except the id as optional (`owned_by`, `active`, `context_window` may be missing on other providers).
- Apply `excludePatterns` (stored in the DB, editable in settings) to hide non-chat models such as speech, audio, safety or embedding models. The default patterns are seeded as configuration data on first run, not baked into logic.
- The settings page lists models with context window, last test result, and a toggle. Show a "Refresh models" button and the fetched-at time.

### 9.3 Roles
| Role | Job | What matters |
|---|---|---|
| `generator` | full screen generation (streamed HTML) | quality, long output |
| `editor` | prompt edits and single-section regeneration | speed, instruction following |
| `planner` | workflow to screen list (JSON) | reliable structured output |
| `spec` | handoff spec in Markdown | clear writing |

On the settings page the user assigns an **ordered list** of models to each role (drag to reorder, or up/down buttons). The first is the primary; the rest are the **fallback chain**.

### 9.4 Fallback and rate limits
`lib/ai/fallback.ts`: try the role's models in priority order. On 429, 5xx, timeout, or a malformed result, move to the next model. Respect `Retry-After` for a single short retry before falling through. Free-tier limits are real, so surface a friendly message when all models are rate limited, and record every attempt in `ai_runs`.

### 9.5 Model test (so you can find the models that carry the load)
`POST /api/models/test` runs a fixed benchmark against a chosen model and stores a `ModelTestResult`:
1. Generate a small landing-page hero + features section using the real generation prompt.
2. Score: output parses, uses the Mockup Kit classes, includes `data-section` attributes, passes the sanitiser without losing more than a set share of content, time to first token, total time, tokens per second.
3. Run a tiny JSON task (a 4-screen workflow plan) and set `supportsJson` if it validates against the Zod schema.
4. Show the results as a small table in settings. The user decides which models go in which roles.

### 9.6 First-run experience
If no models are configured, show an onboarding card in settings: "Connect your provider, refresh models, run the test, pick a generator." Until a generator is set, the Generate button is disabled with a clear explanation and a link to the settings page.

---

## 10. Generation pipeline

### 10.1 The Mockup Kit (key to consistent quality)
A shared stylesheet (`lib/preview/kit.css.ts`) is injected into every preview and every export. It defines a small vocabulary of classes prefixed `mk-` that the model uses instead of writing CSS from scratch. This makes output look consistent, reduces tokens (faster on free tiers) and keeps designs sophisticated.

Include at least:
- Reset, base typography scale (fluid), spacing scale (4px base), container (`mk-container`, max width 1200px), section padding classes.
- Layout: `mk-grid`, `mk-grid-2/3/4`, `mk-stack`, `mk-row`, `mk-split`, responsive by default.
- Components: `mk-nav`, `mk-hero`, `mk-btn` (+ `--primary`, `--ghost`), `mk-card`, `mk-badge`, `mk-input`, `mk-table`, `mk-sidebar`, `mk-stat`, `mk-list`, `mk-testimonial`, `mk-pricing`, `mk-footer`, `mk-modal`, `mk-tabs`, `mk-avatar`.
- Placeholders: `[data-placeholder="image 16:9"]` renders an elegant tinted block with a thin label (the model never uses remote image URLs).
- Everything reads CSS variables from the project's design system (10.2), so changing the tokens restyles every screen instantly.
- **Wireframe fidelity** is just a CSS switch: a `data-fidelity="wireframe"` attribute on the root swaps the kit to grayscale, hairline borders, no imagery, system-like type, and labelled boxes.

### 10.2 Design system per project
`projects.designSystem` (Zod-validated) holds: colour tokens (bg, surface, text, muted, border, primary, accent), font pairing (heading, body; Google Fonts names), radius, density (compact / comfortable / airy), and tone. Provide 6 presets (including "Charcoal & Sand" as the default that matches the app) and a custom editor. The tokens are emitted as `:root` CSS variables inside the preview and the export.

### 10.3 Generation contract (what the model must output)
The `generator` returns a single fragment, nothing else (no Markdown fences, no explanation):

```
<style> ...screen-specific CSS only, using var(--*) tokens... </style>
<section data-section="nav"> ... </section>
<section data-section="hero"> ... </section>
...
```

Rules enforced in the prompt and re-checked by the sanitiser:
- Use Mockup Kit classes first; add custom CSS only when needed.
- Every top-level block is a `<section data-section="kebab-id">` with a unique id.
- Real, plausible copy that fits the product and market (no lorem ipsum). Realistic numbers, names and labels. Use Kenyan context (KES, local names, M-Pesa) when the project description says so.
- No `<script>`, no event handlers, no iframes, no forms that submit, no remote images, no external CSS or JS.
- Semantic HTML, sufficient contrast, visible focus states, mobile-responsive.
- Links between screens use `data-link="screen-slug"` (never real hrefs).
- Respect the project's fidelity mode and the screen's device width.

### 10.4 Prompt assembly (`lib/ai/prompts/`)
1. **System, craft rules:** the principles of good UI (hierarchy, spacing rhythm, alignment, whitespace, restraint, type scale, states), plus the contract in 10.3.
2. **Design system block:** project tokens and the list of available `mk-` classes with one-line descriptions.
3. **Pattern library:** short example snippets for common sections (`lib/ai/patterns/*.html`: hero, pricing, dashboard shell, data table, settings form, empty state, onboarding step). Include only the 1 to 3 most relevant patterns for the request (simple keyword match first, upgrade later).
4. **Context:** project description, screen name, device, fidelity, and the user's prompt. For edits: the current screen HTML (or only the target section plus a list of the other section ids).

Keep prompts lean. Free-tier models have limited context and tokens per minute.

### 10.5 Streaming to the preview
- `POST /api/generate` streams text with the AI SDK. The client accumulates it.
- Partial HTML is repaired for display with the browser's `DOMParser` (it closes open tags), then sanitised client-side and posted to the preview shell. Update at most every ~120ms.
- **Preview shell:** a static HTML document loaded once into a sandboxed iframe (`sandbox="allow-scripts"`, **no** `allow-same-origin`). The shell contains the Mockup Kit, the design tokens, a strict CSP meta tag (no network except Google Fonts: `style-src` and `font-src` for `fonts.googleapis.com` and `fonts.gstatic.com`; `img-src data:`), and a tiny trusted script that listens for `postMessage` and swaps the body content. This avoids reloading the iframe, so there is no flicker.
- The trusted script also handles navigation: clicks on `[data-link]` post `{type:"navigate", slug}` to the parent, so flows are clickable.
- When the stream finishes: run the full sanitiser on the server, validate there is at least one `data-section`, save the result as a new `screen_versions` row, and update `screens`.

### 10.6 Sanitising (security and quality gate)
`lib/html/sanitize.ts`:
- `sanitize-html` with an allow-list of tags and attributes (`class`, `data-*`, `id`, `style` limited, `alt`, `aria-*`, `role`, SVG basics). Strip scripts, handlers, iframes, objects, forms with actions, external `src`/`href`.
- `css-tree` for the CSS: drop `@import`, drop `url()` unless `data:` or `#fragment`, drop `@font-face` with remote sources, drop `expression` and `behavior`, drop anything unparsable. Allow `@media`, `@keyframes`, custom properties.
- Unit-test this thoroughly with hostile samples.

### 10.7 Section regeneration
- Parse with `cheerio`, find `[data-section="id"]`.
- Send the model the section markup, the instruction, and the list of other section ids for context. It returns the replacement section only (same id).
- Replace in place, sanitise, save a version with kind `section`.
- Provide quick actions: "Make it bolder", "More whitespace", "Simplify", "Add a variant", "Change layout".

### 10.8 Flow planning
`POST /api/flow-plan`: the user describes a workflow ("signup, onboarding, dashboard"). The `planner` returns JSON validated by Zod: `{ screens: [{ name, slug, purpose, keySections[] }], edges: [{ from, to, label }] }`. The app creates the screens, then generates them **one at a time** (queued, with visible progress and a cancel button) to stay inside rate limits. If `supportsJson` is false for the planner model, use a "JSON only" prompt plus parse-and-retry once.

### 10.9 Handoff spec
The `spec` role writes a Markdown document for a coding agent: purpose, design tokens, screen-by-screen sections with component descriptions, flows and links, content notes. Also include the exported HTML/CSS in the zip as visual reference.

---

## 11. Editor

Three-column layout, resizable (shadcn Resizable):

- **Left:** screen list for the project (reorder, duplicate, rename) and a **section outline** of the current screen (click to scroll and highlight, regenerate, delete, reorder).
- **Centre:** the preview canvas. Device switcher (desktop 1440 / tablet 820 / mobile 390), zoom (fit, 50, 75, 100), light and dark preview toggle, fidelity toggle (wireframe / hi-fi). A thin loading line in electric blue shows during generation.
- **Right:** tabs
  - **Prompt:** chat-style input ("Describe or change this screen"), `Cmd/Ctrl+Enter` to run, history of prompts for this screen.
  - **Section:** when a section is selected, quick actions plus a custom instruction box.
  - **Code:** a simple HTML/CSS editor (textarea with monospace font is acceptable in v1; add Monaco later), "Apply" validates and sanitises, saves a `manual` version.
  - **Versions:** list with timestamp, kind and prompt, preview on hover, one-click restore.

Autosave is implicit: every successful generation, edit or manual apply creates a version. Show a subtle "Saved" indicator.

Use TanStack Query for screens, versions and settings. Optimistic updates for rename and reorder.

---

## 12. Flows

- Flows tab in the project: a canvas using `@xyflow/react`. Each node is a screen **thumbnail** (a scaled-down render or a stored static snapshot), each edge has an optional label.
- Create edges by dragging between nodes, or automatically from `data-link` attributes found in screen HTML ("Scan links").
- "Play flow" opens a full-window preview where clicking a `[data-link]` element moves to the linked screen, with a small breadcrumb and a restart button.
- Thumbnails: generate on save by rendering the preview in a hidden iframe and capturing it client-side (or store a lightweight SVG/CSS scaled iframe and avoid screenshots in v1).

---

## 13. Sharing and client feedback

- Share tab: create a link for the whole project or for one screen. Options: optional password, expiry date, allow comments, revoke.
- Token: 24+ random characters (`nanoid`). Route `/p/[token]` is public but server-validates the token, expiry, revocation and password (hashed with a modern password hash, short-lived signed cookie after a correct password).
- Public viewer is read-only: screen switcher, device switcher, flow play mode, no editor controls, no AI.
- Comments: clients enter a name (no account), click to drop a pin on the screen or on a section, and write a note. The owner sees pins and a comment list in the editor, can reply and mark resolved. Unresolved count shows on the project card.
- Approval: the client can mark each screen **Approved** or **Request changes** with a note. Show status chips in the project overview.
- Abuse protection: rate-limit comment creation per IP hash and per link, a honeypot field, length limits.
- Public pages send `X-Robots-Tag: noindex` and `Cache-Control: private`.

---

## 14. Export

- **Download zip:** one `.html` file per screen, a shared `styles.css` (Mockup Kit plus tokens), and an `index.html` that lists the screens. Links between screens become real relative links in the export.
- **Copy HTML** for a single screen.
- **Handoff spec** (Markdown, from the `spec` role) as a separate download.
- All exports run through the sanitiser first.

---

## 15. Security, limits, privacy

- Better Auth with email and password. Add Google only if env credentials exist. Use the `nextCookies` plugin (last in the plugin list). Session checks in every server component and route handler; the `proxy.ts` redirect is a convenience, not the only protection.
- Every Drizzle query filters by `userId` (write a `requireUser()` helper and a scoped query helper to make this hard to forget).
- Generation limits: per-user daily cap stored in `usage_daily` (configurable env), max prompt length, max output tokens, and one in-flight generation per user.
- Validate every request body with Zod.
- Secrets only in env. No keys in the client bundle.
- Generated HTML is untrusted: always sanitised on the server before storage and again before display.
- Account deletion removes all user data (cascade).

---

## 16. Performance budgets

- Time to first streamed content in the preview: under 2s typical.
- No iframe reloads during streaming.
- Project dashboard and editor load under 1.5s on a normal connection (server components for data, small client islands for the editor).
- Preview shell and Mockup Kit are static and cacheable.
- Keep client JS for the sign-in page minimal (the animation is CSS and SVG).

---

## 17. Environment variables

```
DATABASE_URL=            # Neon pooled connection string (runtime)
DATABASE_URL_UNPOOLED=   # Neon direct connection string (drizzle-kit migrations)
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
NEXT_PUBLIC_APP_URL=
AI_BASE_URL=             # OpenAI-compatible base URL (Groq by default)
AI_API_KEY=              # provider key, server-only
GOOGLE_CLIENT_ID=        # optional
GOOGLE_CLIENT_SECRET=    # optional
DAILY_GENERATION_LIMIT=  # optional, default 60
```

Note: model IDs are **not** environment variables. They live in the database (section 9).

---

## 18. Build phases and acceptance criteria

### Phase 0: Spike (about 1 hour, throwaway branch)
Prompt box, a streaming route handler, and the sandboxed preview shell that swaps content via `postMessage`.
**Pass if:** content appears within 2s, no flicker while streaming, and CSS inside the preview never affects the app (and vice versa). If this passes, the Next.js choice is confirmed.

### Phase 1: Foundation
Next.js project, Tailwind tokens, all shadcn components, fonts, theme toggle, Drizzle + Neon connection and migrations, Better Auth with the schema generated, protected `/app` shell, and the **sign-in and sign-up pages exactly as in section 6**.
**Pass if:** sign up, sign in, sign out and route protection work; the sign-in animation loops, respects reduced motion, and the page looks great on desktop and mobile.

### Phase 2: AI layer
Provider abstraction, live model refresh, settings page, role assignment with ordered fallback, model test, `ai_runs` logging.
**Pass if:** the model list comes from the provider (no model IDs anywhere in the code, verify with a repo search), models can be swapped and reordered without a deploy, and the test reports sensible results.

### Phase 3: Projects, screens, generation
Projects dashboard, design system presets and editor, Mockup Kit, generation contract, streaming into the preview, sanitiser with tests, versions.
**Pass if:** a prompt produces a polished screen in the project's style, output survives the sanitiser, and a version is saved.

### Phase 4: Editor
Three-column editor, device and fidelity switchers, section outline, section regeneration, prompt edits, code tab, version restore.
**Pass if:** regenerating one section leaves every other section byte-identical; wireframe/hi-fi toggle works without a new generation.

### Phase 5: Flows
Flow planning, queued generation with progress, flow canvas, link scan, play mode.
**Pass if:** "signup, onboarding, dashboard" produces three linked, clickable screens.

### Phase 6: Share and feedback
Share links with password and expiry, public viewer, pin comments, approve / request changes, owner-side comment management.
**Pass if:** a client with no account can open the link, comment on a section, and approve a screen, and the owner sees it. Revoked or expired links stop working immediately.

### Phase 7: Export and handoff
Zip export, copy HTML, handoff spec.
**Pass if:** the unzipped export opens correctly offline, with working links between screens.

### Phase 8: Polish
Empty states, loading skeletons, error boundaries, keyboard shortcuts, command palette, accessibility pass, Lighthouse check, Playwright smoke test (sign in, create project, generate, share).

---

## 19. Non-goals for v1 (maybe later)

- Drag-and-drop canvas editing or a Figma-style freeform canvas.
- Real-time multiplayer editing.
- Importing from Figma or exporting to React.
- Image generation (placeholders only).
- Teams, billing and roles. Add billing later if this becomes a paid product.

---

## 20. Open items to decide during the build (record in DECISIONS.md)

- Final product name.
- Whether to replace the code-tab textarea with Monaco.
- Thumbnail strategy for the flow canvas (screenshot vs scaled iframe).
- Whether to add a "plan first" toggle for large pages (planner outlines sections, generator fills them).