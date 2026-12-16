# AGENTS.md: Edge Spectrum (hub)

`edge-spectrum.ai-automation-tools.dev`: a multi-tool hub for sports, betting, investing and odds analysis, built so
each new tool is one registry entry plus one page. Public repo, no live money; it does spend a metered Gemini key.
Start with [README.md](README.md); what each file and check holds is in [docs/README.md](docs/README.md).
Claude-only notes are under [*Claude Code only*](#claude-code-only).

## Deploy and branches

- **The whole web app lives in `site/`.** Run every app command (`npm install`, `npm run dev`, `npm run build`,
  `vercel ...`) inside `site/`; the Vercel project's Root Directory is `site`. The repo root holds docs only.
- **A merge to `main` is the only deploy path.** Never run `vercel deploy --prod` by hand; it ships code that skipped
  the PR and CI. Each PR gets a Vercel preview: check it before merging. Rollback: `docs/self-hosting.md`.
- Work on `mike_desktop`, PR to `main`, never push to `main`. After a merge, bring `mike_desktop` back in line with
  `main`.
- `site/server.ts` serves local dev and self-hosted builds only. On Vercel the SPA comes from `site/dist/` and
  `site/api/*` run as serverless functions.

## Env and secrets

- `EDGE_SPECTRUM_MODE` defaults to `demo`; only the exact value `full` enables live AI. The public demo stays in
  demo mode and never holds Gemini credentials (`docs/self-hosting.md`).
- `GEMINI_API_KEY` stays server-side: `site/.env` locally (gitignored), Vercel env vars in production. Never commit
  `.env`; never move the key or the advisor client-side. `zod` is server-side only; keep it out of the client bundle.
- `/api/strategy-advisor` needs both `ADVISOR_PASSCODE` and `ADVISOR_SECRET`. Without either it fails closed with
  `503`. Limits live in `site/src/server/auth.ts` and `publicLimit.ts`; the docs site's `api.html` states them.

## Single sources and generated files

- `site/src/tools.ts` is the tool registry. A new tool is one `TOOLS` entry, then by `kind`: `route` (a `lazy()`
  page in `App.tsx`), `static` (a page under `site/public/<slug>/`; link `/<slug>/index.html` explicitly, Vite dev
  doesn't serve a directory index) or `external`. The `edge-spectrum-hub-tool` skill has the full recipe.
- **A client route is listed in five places**: `PAGE_META` and the `<Route>`s in `site/src/App.tsx`, the rewrite in
  `site/vercel.json`, `CLIENT_ROUTES` in `site/server.ts`, `site/public/sitemap.xml`, and the list in
  `site/public/404.html`. A route missing from the rewrite is a 404 in production while it works in dev.
- A new accent colour goes in three places: the `Accent` type in `tools.ts`, `ACCENT_COLOR` in
  `site/src/components/ui.tsx`, and a `--a-<name>` token per theme in `site/src/index.css`.
- `site/src/data/edges.ts` is the only place edge records are authored. `npm run gen:edges` regenerates the
  Spectrum page's inlined `RAW` block, `edges.json`, `edges.csv`, `datapackage.json` and `data/edge_dataset.md`;
  hand edits fail CI (`gen:edges -- --check`). The page's data stays inlined on purpose (`docs/decisions.md`).
- `site/scripts/build-registry.mjs` generates `site/public/registry/` (the Cronsole catalog): edit the templates,
  never the output.
- `docs/diagrams/hub-data-flow.json` is the only diagram file to edit. `scripts/build-diagram.mjs` builds it and
  copies HTML and PNG into `site/public/diagram/` (never edit those); `--check` is drift; re-pin with `--pin-head`.

## Invariants the checks hold

- **A bet is selected, then graded, in one place each** (`site/src/dataGenerator.ts`): `selectSide` returns the side
  a strategy backs, `priceAndGrade` prices and settles it, `passesFilters` applies ranges and the streak filter. A
  new selection is one `case` in `selectSide`; never read the side back out of the ledger text.
- **A min/max rule lives in `rangeIssues`** (`site/src/strategyBounds.ts`), which the schema, the form and the
  advisor template all call. A totals bet takes no streak filter.
- **The backtest engine runs in date order** and builds each season once (`seasonCache`); a run stops when the
  bankroll can't cover a stake (`bustedAtBet`). `check:engine` holds both.
- **`readRecords` reads the line archive tolerantly**; never `JSON.parse` a day file. A game is "seen" across the
  sport's recent day files, so it has one `open` record.
- Route input handling lives in `site/src/server/` and returns `{ status, body }`; `server.ts` and `api/*.ts` only
  pass it through. Untrusted request bodies get a Zod schema there, not in each handler.
- **`check:spectrum` reads the `MATH & CONSTANTS` block and `RAW` dataset straight out of
  `site/public/spectrum/index.html`.** Renaming those section banners or the exported names it destructures breaks
  the guard. The page stays static. Its three measures aren't interchangeable (`returnOnCapital` floored at −100%,
  `expectedTurnoverCost` not; both agree on `ruinPoint`); never plot them on one axis.
- **The CSP is enforced** (`site/vercel.json`): a strict policy for the app, a looser one for `/spectrum/` and
  `/diagram/`. A new third-party origin goes in the policy in the same PR. The inline theme script is allowed by
  hash; `check:bundle` fails if they drift, and holds the home page's JS under 150 kB gzip.
- Muted text uses `text-zinc-500` / `text-zinc-600`, which `index.css` lightens on dark to clear 4.5:1. Don't use a
  dimmer colour for body text.
- **Standing decisions are in `docs/decisions.md`.** Changing one edits its row in the same PR.

## Docs site

User docs: `https://edge-spectrum.ai-automation-tools.dev/docs/`, hand-edited HTML in `site/public/docs/` (no build).

- A change needs a docs update when it changes a feature or behaviour the docs explain, a bug they describe, an API
  endpoint/field/status/limit/header, a measure, formula or sizing rule, or the security model.
- Pages: `index.html` (intro), `methodology.html` (DU/CED framework, Spectrum measures, sizing, simulator pricing),
  `api.html` (every `/api/` method: body, response, status, auth, limits, cache headers).
- The pages change in the same PR as the code. A new `h2`/`h3` needs an `id`, `tabindex="-1"` and an outline entry.
  The sidebar is repeated in every page: adding, renaming or moving one edits every sidebar, its neighbours' pagers,
  the intro cards, `site/public/sitemap.xml` and the path list in `site/scripts/check-live.mjs`.
- Each page's pre-paint theme script is a byte-for-byte copy of `site/index.html`'s, so the CSP's one hash covers it.
- Setup and project docs stay in `docs/`; never add a user guide there.
- **Every PR body has a `Docs site:` line:** `same PR`, or `no change` with the reason.

## Commit identity and history

- Commit with a GitHub noreply address set as this clone's `user.email`. A personal address is refused on push
  (GH007) and must never reach public history (audit SEC-01).
- History was rewritten on 2026-11-13. Never push or merge from a clone, worktree or branch made before then;
  re-clone.

## Skills

Four repo skills live in [`skills/`](skills/), canonical here: edit them there, never in `.claude/skills/`.

| Skill | Reach for it when |
|:---|:---|
| `edge-spectrum-hub-tool` | Adding/changing a tool tile or page: `tools.ts`, `App.tsx`, `Home.tsx`, `pages/` |
| `edge-spectrum-dataset` | Touching the records in `edges.ts`, `gen:edges`, or the Spectrum page's measures |
| `edge-spectrum-endpoint` | Anything under `site/api/`, `site/server.ts`, `site/src/server/` |
| `edge-spectrum-registry` | The Cronsole templates, `capture-lines.ts`, `digest-lines.ts`, `capture-closes.ts`, the registry-drift workflow. Owner-held files |

## Commands

From `site/`: `npm run dev` (port `PORT`, default 3001), `npm run build`, and `npm run verify`, the one ordered list
of checks CI runs (`.github/workflows/ci.yml`). `check:spectrum-browser` needs `npm run build` first, and on first
use `npx playwright install chromium`.

## Claude Code only

Claude Code loads the repo skills from `.claude/skills/`, which is gitignored. Link each one once per clone (a
junction, so an edit in `skills/` is live at once):

```powershell
Get-ChildItem skills -Directory | ForEach-Object { New-Item -ItemType Junction -Path ".claude/skills/$($_.Name)" -Target $_.FullName -Force }
```
