# Frami

**Show it before you build it.** Frami turns a plain-language idea into clean, consistent HTML/CSS UI mockups, lets you refine them section by section, link screens into clickable flows, share private review links with clients, and export HTML/CSS or a handoff spec for a coding agent.

Built with Next.js 16 (App Router, `proxy.ts`), TypeScript, Tailwind CSS v4, shadcn/ui (all components), Drizzle ORM on Neon Postgres, Better Auth, TanStack Query, the Vercel AI SDK with an OpenAI-compatible provider, `@xyflow/react`, and Vitest/Playwright.

## Quick start

```bash
pnpm install
cp .env.example .env.local   # fill in the keys below (.env is also read)
pnpm db:migrate              # applies drizzle/ migrations (reads .env.local / .env automatically)
pnpm dev
```

Open http://localhost:3000.

### Environment variables

All keys are documented in `.env.example`:

| Key | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Neon pooled connection string (runtime) |
| `DATABASE_URL_UNPOOLED` | yes | Neon direct connection string (migrations) |
| `BETTER_AUTH_SECRET` | yes | Better Auth signing secret (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | yes | Public app URL for auth callbacks (e.g. `http://localhost:3000`) |
| `NEXT_PUBLIC_APP_URL` | yes | Public app URL |
| `AI_BASE_URL` | optional | OpenAI-compatible base URL (defaults to Groq) |
| `AI_API_KEY` | yes | Server-only provider key. Never expose to the client (`GROQ_API_KEY` is accepted as a fallback alias) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | optional | Enables "Continue with Google" when both are set |
| `DAILY_GENERATION_LIMIT` | optional | Per-user daily generation cap (default 60) |

**Model IDs are never environment variables or hardcoded.** On your first prompt (or when you open **Settings → Models**), Frami fetches the live model list from your OpenAI-compatible provider, filters non-chat models with editable exclude patterns, and auto-selects the most capable active models for complex jobs (generator, planner, spec) with ordered fallbacks for rate limits. Use the **Use** toggle in the model table to choose which models are allowed, or assign/reorder roles manually (including an **Auto-assign best models** button). The capability ranking is heuristic and derived only from live metadata (context window, parameter size, capability hints) — no model IDs are baked in.

### Generating mockups

- **Landing page / single screen:** open a project → **Screens** → *Describe what to build* and prompt e.g. “Landing page for a Nairobi salon with hero, services and booking CTA”. It creates the screen, streams the mockup and opens the editor.
- **Workflow / system:** use the same prompt box (Auto detects workflow/system prompts, or pick **Workflow**) e.g. “signup, onboarding, dashboard workflow” or “A school management system with dashboard, students and fees”. The planner creates linked screens, then each screen is generated one at a time with progress and cancel.
- **Chat edits:** in the editor, the **Prompt** tab is a chat-style thread. Send follow-up edits like “make the hero bolder” or “add testimonials below pricing” with Enter (Shift+Enter for a new line); each edit is applied to the ongoing mockup and saved as a version you can restore.

### Functional interactive HTML artifacts

Every mockup is delivered as **ONE self-contained, fully functional HTML artifact** — like a Claude AI HTML artifact, but for product prototypes:

- **Structured AI → studio renderer:** AI first outputs a compact JSON artifact spec (views, blocks, real content, forms, seeded table rows, actions). Frami's own high-craft HTML/CSS/JS renderer turns it into a polished, interactive `.html` artifact. This keeps output visually consistent and professional even with free-tier Groq models, instead of relying on the model to write good CSS from scratch.
- **Working, not static:** creating entries via modals appends rows immediately, row actions update status/filters, buttons switch views (`data-goto`), forms validate inline and show success states, computed totals (e.g. leave days) update live, tables search/filter/approve/decline and add rows via modals, pricing toggles, FAQs accordion, option cards select and continue, confirmation views bind entered values (`{{field:name}}`), and mobile navigation works.
- **Workflows and systems are one artifact:** all views live in one HTML file as `data-view` sections with a working router and shared in-memory state. No split screens/files.
- **Research-backed design quality:** built using Anthropic's *frontend-design* skill and *Prompting for frontend aesthetics* guidance: subject-grounded art direction, strong typographic hierarchy, deliberate composition (split hero, bento feature grids, app shells, composed form + sticky summary layouts), layered backgrounds, inline SVG visuals/icons, purposeful motion, accessible focus states and no generic AI tells. Raw-HTML generation (fallback) uses a two-pass design-director brief.
- **Pure standalone file:** download/pop open any artifact directly in a browser — all CSS and JS inline, no build step or external libraries. Preview runs scripts inside a sandboxed no-network iframe with a JS safety filter.
- **Chat edits:** the editor Prompt tab is a chat thread. Edits update the artifact spec and re-render the full polished artifact, saved as restorable versions. Section regeneration on a view reworks just that view in the spec.
- **HTML files tab:** prompt box for landing pages, systems or workflows; cards have **.html** download and open-in-new-tab actions. Export tab lists every file, zip export, copy standalone HTML and AI handoff spec. Public share viewers can click through the prototype and download it.

> Security note: inline artifact scripts are filtered by a JS blocklist (no network/storage/eval/native dialogs/external scripts) and execute inside a sandboxed iframe with a strict no-network CSP during preview. Server sanitisation still gates HTML, CSS and JS before storage, preview and download.

## Project map

- `app/` — routes: marketing landing, auth (`/sign-in`, `/sign-up`), authenticated `/app`, project overview `/app/p/[projectId]` (Screens, Flows, Design system, Share, Export), editor `/app/p/[projectId]/s/[screenId]`, settings, public viewer `/p/[token]`, and API route handlers.
- `db/schema/` — Better Auth tables (`auth.ts`), app tables (`app.ts`), AI tables (`ai.ts`).
- `lib/ai/` — provider abstraction, live model list, role fallback chain, model benchmark, prompt assembly, Mockup Kit class guide, pattern library.
- `lib/html/` — HTML/CSS sanitiser (sanitize-html + css-tree), byte-preserving section scanner/replacer, client partial preview repair.
- `lib/preview/` — static sandboxed preview shell and the shared Mockup Kit stylesheet.
- `lib/export/` — zip export, offline HTML rewriting, standalone HTML.
- `components/` — editor, preview, flow canvas, share/public viewer, design system, settings, shadcn UI.
- `drizzle/` — generated SQL migration.
- `DECISIONS.md` — running log of product/implementation decisions.

## Security notes

- Every app query is scoped to the signed-in user; public share routes validate token, expiry, revocation and optional password.
- Generated HTML is untrusted: client-side preview is a sandboxed iframe (`sandbox="allow-scripts"`, no `allow-same-origin`) with a strict CSP, and the server re-sanitises with `sanitize-html` and `css-tree` before storing or exporting.
- Share links are 32-character random tokens, passwords use scrypt, unlock cookies are short-lived HMAC-signed, and public routes send `X-Robots-Tag: noindex` + `Cache-Control: private`.
