<a id="docs-top"></a>

<h1 align="center">📚 Edge Spectrum Documentation</h1>

<p align="center">
  <em>System architecture, mathematical models, data schemas, and development roadmaps for Edge Spectrum.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-active-2ea44f?style=for-the-badge" alt="Status: Active">
  <a href="ROADMAP.md"><img src="https://img.shields.io/badge/plan-ROADMAP-8B5CF6?style=for-the-badge" alt="Roadmap"></a>
  <a href="../README.md"><img src="https://img.shields.io/badge/↩-repository_root-6B7280?style=for-the-badge" alt="Repo Root"></a>
</p>

---

## 🗺️ Documentation Directory

**User docs** (how the measures work, the API) are on the [docs site](https://edge-spectrum.ai-automation-tools.dev/docs/). This folder holds the project docs.

| Section / Document | Purpose | Scope |
| :--- | :--- | :--- |
| [**Run your own site**](self-hosting.md) | Demo versus full mode, Vercel deployment, environment variables, and local setup. | Getting Started |
| [**🗺️ Product Roadmap**](ROADMAP.md) | Sequenced action items, milestone tracking, release gates, and feature pipelines. | All Hub Tools |
| [**📐 Mathematical Methodology**](https://edge-spectrum.ai-automation-tools.dev/docs/methodology.html) *(docs site)* | The DU/CED framework, metric semantics (return on capital vs. turnover cost vs. ruin), and Kelly sizing. | Core Analysis |
| [**🧭 Diagrams**](diagrams/README.md) | The hub data-flow diagram the [homepage](https://edge-spectrum.ai-automation-tools.dev/#sec-flow) shows: dataset → generated Spectrum page, registry → tiles and routes, simulator → serverless functions → ESPN and Gemini. Interactive, every node linked to its code, and drift-checked weekly. | All Hub Tools |
| [**🔌 API Reference**](https://edge-spectrum.ai-automation-tools.dev/docs/api.html) *(docs site)* | The five method and path pairs under `/api/`: body, response, status codes, auth and cache headers. | Serverless API |
| [**🤝 Contributing**](../CONTRIBUTING.md) | Ground rules, changing the dataset, the checks, and which paths the maintainer reviews. | All Hub Tools |
| [**⚖️ Decisions**](decisions.md) | The standing choices in one table: date, decision, why, and where it's enforced. | All Hub Tools |
| [**🗄️ Data Architecture**](data-architecture.md) | Canonical dataset schema (`EdgeRecord`), 15 asset/wagering categories, CI provenance ratchet, and collection pipelines. | Data Layer |
| [**💡 Hub Improvement Plan**](ideas/hub_improvement_plan.md) | Archived 2026-08 review: the evidence behind the early fixes, and the ideas never scheduled. | Archive |
| [**❓ Open Questions**](OPEN-QUESTIONS.md) | Questions the roadmap runs have raised for the maintainer, with the answers and what was applied. | All Hub Tools |
| [**📋 Change Log**](CHANGELOG.md) | Historical version notes and feature evolution from standalone Plotly versions to the Vite hub. | Project History |

---

## 🏗️ Core Architecture Overview

Edge Spectrum operates as a multi-tool web application hosted on **Vercel** with the root directory set to `site/`:

1. **The Registry (`site/src/tools.ts`)** — Single source of truth for tool metadata, icons, routing targets, status flags, and accent styles.
2. **The Dataset (`site/src/data/edges.ts`)** — Single source of truth for the edge records. The Spectrum page's inlined `RAW`, `edges.json`, and `data/edge_dataset.md` are all generated from it by `npm run gen:edges`.
3. **Backtest Simulation Engine (`site/src/dataGenerator.ts` & `site/src/server/backtest.ts`)** — Simulates 26 seasons of MLB, NFL, NHL, and NBA games based on power ratings with unbiased market pricing derived from empirical score distributions.
4. **Edge Spectrum Visualizer (`site/public/spectrum/index.html`)** — Interactive multi-horizon comparison across every financial, investing, trading, and wagering activities.
5. **AI Strategy Advisor (`site/src/server/advisor.ts`)** — Server-side Gemini integration providing strategy feedback behind HMAC-signed session gates.
6. **Odds & Market Math (`site/src/odds.ts`)** — Pure, import-free module behind the standalone calculators (`/odds`, `/parlay`): odds-format conversion, multiplicative / power / Shin de-vigging, and parlay true-odds vs. book payout. Later phases reuse it rather than re-deriving conversions. Kelly sizing for `/kelly` sits beside it in `site/src/kelly.ts`, also pure.

---

## 📁 Source layout

What each file under `site/` holds and which check holds it. Moved here from `AGENTS.md` on 2026-12-16.

```
site/                 # ← the whole web app (Vercel Root Directory = site)
  src/
    tools.ts          # THE REGISTRY — single source of truth for every tool
    App.tsx           # BrowserRouter shell (Topbar, ⌘K CommandPalette, SiteFooter), PAGE_META titles,
                      #   one lazy() <Route> per route tool
    pages/Home.tsx    # hub landing = tile grid, maps over tools.ts
    pages/OddsConverter.tsx, pages/ParlayCalculator.tsx, pages/KellyCalculator.tsx   # Phase 6 calculators
    pages/Setup.tsx   # /setup: deploy your own copy (full mode, your own Gemini key)
    deployment.tsx    # demo/full mode from /api/advisor-auth, and the "View source" bar
    theme.ts          # Light | Dark switch; dark on a first visit (docs/decisions.md)
    projectLinks.ts   # the original's site and org URLs, applied only when building the original repo
    presets.ts        # the backtester's Quick Presets and pure applyPreset — held by check-strategy-url.ts
    liveGrading.ts    # grades a pick against ESPN's live scoreboard — held by check-live-grading.ts
    monteCarlo.ts     # resampled equity fan ("How much was luck") and the in/out-of-sample season split — held by check-engine.ts
    kelly.ts          # pure Kelly sizing: single, fractional, simultaneous, drawdown odds — held by
                      #   scripts/check-odds.ts
    ledgerCsv.ts      # the backtest game log's CSV download (every wager, bankroll after each)
    odds.ts           # pure odds/de-vig/parlay math behind the calculators; no imports — held by
                      #   scripts/check-odds.ts. Reuse it; do not re-derive conversions elsewhere
    stats.ts          # pure hit-rate inference (breakeven, Wilson CI, exact binomial p-value) the
                      #   backtest summary carries; no imports — held by scripts/check-stats.ts
    calcUrl.ts        # query string → pre-filled /odds and /parlay state (the Spectrum inspector
                      #   links into them); imports only odds.ts — held by scripts/check-calc-url.ts
    strategyUrl.ts    # Strategy ⇄ /backtester query string (share links); checks against the
                      #   strategyBounds.ts lists, not Zod — held by scripts/check-strategy-url.ts
    components/CalcUi.tsx  # Panel / Select / Stat shared by the calculator pages
    BacktesterApp.tsx # the Backtest Simulator (mounted at /backtester)
    components/        # Backtester UI (Header, StrategyBuilder, ResultsDashboard, …)
    server/            # backtest / espn / advisor logic + strategySchema.ts (Zod request
                       #   validation) — imported by BOTH server.ts and api/. Also auth.ts (advisor
                       #   passcode gate and limits), publicLimit.ts (per-client cap on the two open
                       #   endpoints), edgeContext.ts (dataset rows for the advisor), deployment.ts (mode)
    strategyBounds.ts  # the numeric limits and enum lists the schema enforces; no imports, so the strategy
                       #   form can clamp to them without pulling Zod into the client bundle
    data/edges.ts      # THE DATASET — the canonical edge records. Everything else that
                       #   holds this data is generated from it; see AGENTS.md, *Single sources*
    dataGenerator.ts, types.ts
  scripts/            # not shipped: check-bundle.mjs (after build), check-live.mjs (the deployed site, run by the
                      #   Registry drift workflow daily and after each production deploy), check-market.ts, check-engine.ts,
                      #   check-spectrum.ts, check-odds.ts, check-stats.ts, check-strategy-url.ts, check-calc-url.ts,
                      #   check-edges.ts, check-lines.ts, check-live-grading.ts, check-deployment.ts, check-fork-build.ts,
                      #   check-spectrum-browser.ts, generate-edge-artifacts.ts (gen:edges)
                      #   capture-lines.ts: the ESPN line collector (Actions 5.1/5.2), held by check-lines.ts;
                      #   odds-api.ts is its opt-in The Odds API source
                      #   digest-lines.ts: the daily line-movement digest (5.2a); grade-lines.ts: closing-line value
                      #   for your own bets (5.4, local)
                      #   capture-closes.ts: the Tiingo market-close collector (Action 5.3), held by check-lines.ts
                      #   sample-spreads.ts: a one-off prediction-market spread sample, run by hand
                      #   build-registry.mjs: GENERATES public/registry/ (the Cronsole catalog) — edit the
                      #   templates there, never the output; --check in CI. check-registry-published.mjs
                      #   is the daily drift check of the served copy
  api/                # Vercel serverless: backtest.ts, espn-scoreboard.ts, strategy-advisor.ts, advisor-auth.ts
  public/spectrum/    # the original Edge Spectrum Plotly viz, served static at /spectrum/index.html
                      #   index.html's RAW block, edges.json, edges.csv and datapackage.json are GENERATED — do not hand-edit
  public/docs/        # THE USER DOCS, served at /docs/: hand-edited HTML, the source (see AGENTS.md, *Docs site*)
  public/fonts/       # self-hosted Inter and JetBrains Mono (Fontsource WOFF2, OFL), shared by the hub, Spectrum and docs
  public/registry/    # GENERATED by build-registry.mjs; public/diagram/ is copied by scripts/build-diagram.mjs
  public/counting.js  # opt-in page counts, loaded only after the org consent banner is accepted
  index.html, server.ts, package.json, vite.config.ts, vercel.json, tsconfig.json
data/ docs/ images/   # dataset doc, one frozen catalog, docs, the README logo (repo root, not deployed)
docs/diagrams/        # code-pinned Archify diagram; hub-data-flow.json is the only file to edit
scripts/build-diagram.mjs  # builds it and copies HTML+PNG into site/public/diagram/ (never edit
                      #   those copies); --check = drift. Re-pin with --pin-head after cited code changes
```


---

## 🧪 Testing & Validation Invariants

`npm run verify` (from `site/`) runs every check below in CI's order; the list it runs is that script in
`site/package.json`, and CI calls it. This is the one place that says what each check holds.

- **`npm run check:deployment`** — Verifies demo mode rejects live AI and full-mode sessions, while full mode retains passcode authentication. Also holds the advisor's limits and lockout, the validation of the model's reply, the one log line per answered call (tokens and latency, no text), the 400 / 404 / 504 answers of the API handlers and the per-client cap on the two open endpoints, all with no network call. It also replays `vercel.json`'s header rules: only `/spectrum/…?embed=…` may be framed by another site. And it holds `counting.js`: nothing loads before consent, no query string is sent, and a withdrawal stops sending.
- **`node site/scripts/check-live.mjs`** — Not in CI: smoke-checks the deployed site daily and after each production deploy.

- **`npm run check:engine`** — Replays every simulated season: games in date order, no negative rest days, each stored streak equal to the team's earlier results, and a busted bankroll stops the run with drawdown at or under 100%. It also replays the largest run for the CSV download and asserts one row per wager, ending on the summary's bankroll. It also holds the Monte Carlo fan (seeded, percentiles in order, centred on the run's own result) and the walk-forward split (halves cover the run; one season has none).
- **`npm run check:bundle`** — After a build: no chunk over 500 kB, the home page's JS under 150 kB gzip, and the CSP in `vercel.json` still allows the inline theme script.
- **`npm run check:fork`** — After a build: the original keeps its canonical URL, sitemap and consent script, and the site built as a fork names the org domain in no output file (audit PROD-04).
- **`npm run check:market`** — Runs every naive wagering strategy across 26 simulated seasons, verifying that realized ROI falls strictly within the realistic bookmaker hold band (−7.0% to −2.5%).
- **`npm run check:spectrum`** — Evaluates the Spectrum visualizer's own math block and dataset directly out of `site/public/spectrum/index.html` and asserts its metric invariants: `returnOnCapital` never breaches its −100% floor, `expectedTurnoverCost` stays unfloored, the two agree on where ruin falls across every record × 7 horizons, and the `1du` horizon never labels a wager and a trading day identically. It also holds the pre-paint theme script in `site/index.html` and the Spectrum page to the key and dark default in `src/theme.ts`.
- **`npm run gen:edges -- --check`** — Regenerates every downstream copy of the dataset from `site/src/data/edges.ts` and fails if any has drifted: the Spectrum page's inlined `RAW`, `site/public/spectrum/edges.json`, the published `edges.csv` and `datapackage.json`, and `data/edge_dataset.md`. Drop the `-- --check` to write them.
- **`npm run check:odds`** — Asserts the calculator math in `site/src/odds.ts`: conversion round-trips, only a plain number parses as a price (`0/5`, `0x64` and `1+1+0` do not), every de-vig method sums to one on a grid that includes two sides at 1.01, and treats a symmetric market as 50/50, the longshot-aware methods (power, Shin) take more margin from the dog than multiplicative, and parlay hold compounds with leg count and vanishes when the book quotes the fair price. It also holds `site/src/kelly.ts`: the full-Kelly fraction (0.10 at 55% on even money; nothing without an edge), growth peaking at full Kelly, Thorp's drawdown odds, and simultaneous Kelly agreeing with single Kelly on one bet.
- **`npm run check:edges`** — Asserts bounds, category counts, unique names, a `basis` on every record, a range and methodology on every uncited `estimate` row (with the figure inside its range), a per-category citation ratchet, and the dataset freeze. Warns, without failing, on each `published` row last verified over a year ago (`--as-of=YYYY-MM-DD` previews a date).
- **`npm run check:stats`** — Asserts the significance math in `site/src/stats.ts` against closed-form values (−110 breakeven = 52.38%, Wilson on 50/100, exact binomial tails, a 54%-over-300 hit rate at −110 staying non-significant), then runs four real backtests and fails if the panel's verdict disagrees with the money: win rate above breakeven exactly when ROI is positive, p < 0.5 exactly when ROI is positive, and the interval containing the point estimate.
- **`npm run check:calc-url`** — Asserts the calculators' pre-fill links (`/odds?odds=&legs=&method=`, `/parlay?n=&legs=&quoted=`) parse what they should, drop any price that does not parse under the chosen format, cap the leg count, and survive 5,000 fuzzed query strings without throwing.
- **`npm run check:strategy-url`** — Round-trips a fully-populated strategy through the `/backtester` share-link query string, reads the `strategy.json` download back through the endpoint's schema and reruns it to the same summary, asserts that mangled links (out-of-range seasons, a side that does not match the bet type, an inverted min/max pair, non-positive stakes) degrade field by field to defaults, asserts that the schema rejects a streak filter on a totals bet and that the form's `rangeIssues` matches the schema's min/max errors word for word, fuzzes 5,000 random links to prove every one parses to a strategy the endpoint's Zod schema accepts, and runs each Quick Preset (`src/presets.ts`): valid, no inverted range, places bets, and replaces the form rather than merging into it.
- **`npm run check:live-grading`** — Table-tests the ESPN scoreboard panel's grading (`site/src/liveGrading.ts`): every selection against win, loss and push, the favourite read from the spread and not from team names, what is reported as not evaluated, and the day label under four time zones.
- **`npm run check:lines`** — Runs a recorded ESPN scoreboard through the real parser and the line collector, asserting every record field, the `open` / `midday` / `close` rule that a second run only appends, that a game keeps one opener across two day files and the digest follows it, and that a cut-off line, an undated game and a non-date day name are handled (Actions 5.1/5.2). It also grades a hand-built set of bets with `grade-lines.ts`: points and EV against the close, a game without a close capture never graded, and a malformed bets CSV rejected.
- **`npm run build:registry -- --check`** — Fails if the generated Cronsole catalog in `site/public/registry/` is stale, if the README stops linking a template's gallery page, or if a template's `commandTemplate` changed without its `version` moving. Drop `-- --check` to write it.
- **`npm run lint`** — TypeScript compilation check (`tsc --noEmit`).
- **`npm run build`** — Production bundle generation via Vite.
- **`npm run check:spectrum-browser`** — After a build, a Playwright smoke test of the built Spectrum page and the backtester form (`vite preview` on `dist/`, with `/api/backtest` answered by a real engine run): self-hosted Inter and JetBrains Mono loaded on the hub and the Spectrum page with no request to another host but the org consent banner, every hub section that fades in finishing visible after a scroll, the hub's thin themed scrollbars set through the standard properties, the inspector (including an estimate's plausible range), the "Where do I sit?" form, accessibility states, the reader's row name, the Spectrum page's headings, focus through a keyboard pin and unpin, and its phone layout (the chart within 1,000 px, the rest behind **More controls**). The first local run needs `npx playwright install chromium`.


If CI stops appearing on PRs while `npm`-equivalent manual runs still work, suspect the repository-level
Actions master switch rather than the workflow file: `gh api repos/.../actions/permissions` reports
`enabled: true` and Settings → Actions shows "Allow all actions" selected even when it is off, and
`workflow_dispatch` keeps working. The only honest signal is the banner on the repo's **Actions tab**
while logged in — "Workflows aren't being run on this repository", with an **Enable Actions** button.

---

<p align="right"><a href="#docs-top">back to top</a></p>

---

<p align="center">
  <a href="../README.md">← Repository Root</a> ·
  <a href="ROADMAP.md">Roadmap</a> ·
  <a href="https://edge-spectrum.ai-automation-tools.dev/docs/methodology.html">Methodology</a> ·
  <a href="data-architecture.md">Data Architecture</a>
</p>
