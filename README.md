# Frami

**Show it before you build it.** Frami turns a plain-language idea into clean, consistent HTML/CSS UI mockups, lets you refine them section by section, link screens into clickable flows, share private review links with clients, and export HTML/CSS or a handoff spec for a coding agent.

Built with Next.js 16 (App Router, `proxy.ts`), TypeScript, Tailwind CSS v4, shadcn/ui (all components), Drizzle ORM on Neon Postgres, Better Auth, TanStack Query, the Vercel AI SDK with an OpenAI-compatible provider, `@xyflow/react`, and Vitest/Playwright.

## Quick start

```bash
pnpm install
cp .env.example .env.local   # fill in the keys below
pnpm db:migrate              # applies drizzle/ migrations to DATABASE_URL_UNPOOLED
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
| `AI_API_KEY` | yes | Server-only provider key. Never expose to the client |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | optional | Enables "Continue with Google" when both are set |
| `DAILY_GENERATION_LIMIT` | optional | Per-user daily generation cap (default 60) |

**Model IDs are never environment variables or hardcoded.** In the app, open **Settings → Models**, refresh the live model list from your provider, run the model test, and assign an ordered fallback chain to each role (generator, editor, planner, spec).

### Local Postgres (optional)

The runtime uses `@neondatabase/serverless` on Neon. For local development against a plain Postgres container, point `DATABASE_URL` at `localhost` — the DB module transparently uses `pg` for local URLs only, and Neon HTTP/WebSocket pooling everywhere else.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Next.js dev server |
| `pnpm build` | Production build |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | ESLint (Next.js config) |
| `pnpm test` | Vitest unit tests (sanitiser, sections, export, password hashing) |
| `pnpm test:e2e` | Playwright smoke tests (requires a running app + DB + AI provider) |
| `pnpm db:generate` | Generate Drizzle SQL migrations from the schema |
| `pnpm db:migrate` | Apply migrations |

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
