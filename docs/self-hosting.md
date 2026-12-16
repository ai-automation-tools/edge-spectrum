# Run your own Edge Spectrum

[Repository home](../README.md) · [Documentation](README.md)

The public demo lets anyone use the Spectrum visualizer, odds and parlay calculators,
synthetic backtester, and ESPN scoreboard. Its advisor shows written sample responses.
It never calls Gemini and never asks visitors for API keys.

The same source includes the full live advisor. Deploy a copy to your account, supply
your own Gemini key, and enable full mode. There is no separate paid edition or activation key.
Hosting and AI usage are billed by your chosen providers.

## Deploy on Vercel

1. Open **Create your own site** on the demo and choose **Deploy your own**. The deploy
   button copies the repository, selects `site` as the Root Directory, and requests the
   environment variables below. Alternatively, use **Use this template** on GitHub,
   import that repository into Vercel, select the Vite preset, and set Root Directory to `site`.
2. Set the four full-mode variables in your Vercel project. Enter secrets only in your
   own hosting account, never in the demo, source files, or a deploy URL.
3. Deploy. Open `/backtester` on your new domain and enter your advisor passcode.
4. If you change variables later, redeploy so the new values take effect. Configure
   preview environments separately; leaving the mode unset keeps previews in demo mode.

| Variable | Demo | Your full instance |
| --- | --- | --- |
| `EDGE_SPECTRUM_MODE` | `demo` or unset | Exactly `full` |
| `GEMINI_API_KEY` | Not needed | Your Gemini API key |
| `GEMINI_MODEL` | Not needed | Optional. A Gemini model id, to move off the default when Google retires it |
| `ADVISOR_PASSCODE` | Not needed | Strong, unique passcode for advisor access |
| `ADVISOR_SECRET` | Not needed | Required. Long random value for signing sessions; without it the advisor answers 503 |
| `ADVISOR_DAILY_LIMIT` | Not needed | Optional. Advisor calls allowed per day across all visitors, default 200 |
| `TRUST_PROXY` | Not needed | Optional, `1` only when you run the Node server behind your own reverse proxy |
| `HOST` | Not needed | Optional. The Node server's listen address, default `127.0.0.1`; set `0.0.0.0` only when a proxy on another host or container must reach it |

Generate a signing secret locally:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Get your Gemini key from [Google AI Studio](https://aistudio.google.com/apikey).
The key remains on the server. Never use a `VITE_` prefix for any secret, because
Vite exposes those variables to the browser.

Vercel build settings: framework **Vite**, Root Directory **site**, build command
**npm run build** or **vite build**, output directory **dist**. The committed
`site/vercel.json` supplies the Vite build and routing configuration. Node 22 or 24 is supported.

## Run locally

Install Node.js 22 or 24, then:

```sh
git clone https://github.com/ai-automation-tools/edge-spectrum.git
cd edge-spectrum/site
npm ci
```

Copy `.env.example` to `.env` (`cp .env.example .env` on macOS/Linux, or
`Copy-Item .env.example .env` in PowerShell). The default is a key-free demo.
For the live advisor, set `EDGE_SPECTRUM_MODE=full` and fill in your key, passcode,
and signing secret. The `.env` file is ignored by Git.

```sh
npm run dev
```

Open `http://localhost:3001`. The Express server runs the same advisor gate and
backtest engine as the Vercel functions.

For a production Node host, build with `npm run build`, set `NODE_ENV=production`
in the hosting environment, and run `npm start` from `site`. Use HTTPS for a hosted instance.
The built server refuses to start without `NODE_ENV=production`, and at runtime it needs only the
packages under `dependencies`: Vite and its plugins are build-time `devDependencies`.

## What full mode enables

All tools are available in both modes. Full mode replaces sample advice with Gemini
responses and suggested strategies. The advisor is still passcode protected: an
unset passcode disables it. An unset Gemini key prevents live responses.

Demo mode is enforced by the server. Changing browser state, sending direct requests,
or reusing a session from full mode cannot enable Gemini calls. Only a server environment
change to `full` enables that path. Unknown mode values fall back to demo.

The shared passcode is intended for a personal instance or small trusted group. It is
not a multi-user account system. The login throttle and the advisor limits (10 calls an
hour per visitor, `ADVISOR_DAILY_LIMIT` a day for everyone) are per process, not a durable
usage quota; set provider usage limits appropriate to your account. If the passcode is
shared accidentally, rotate it **and** `ADVISOR_SECRET` to invalidate existing sessions.

## Rolling back

When a deploy is bad:

1. **Promote the previous deployment.** In Vercel, open the project's Deployments, pick the last good
   production deployment and choose *Promote to Production* (or *Instant Rollback*). The site is back in
   seconds and no code changes.
2. **Open a revert PR** for the merge that broke it (`git revert -m 1 <merge commit>`), let CI run, and
   merge it. Until it merges, `main` and the live site disagree.
3. **Expect the daily *Registry drift* workflow to fail in between** if the bad merge touched the
   Cronsole templates or the dataset: it compares the live site with `main`. It goes green once the
   revert is merged and deployed.

## After you fork

Your build stops pointing at the original site without any edit. `site/vite.config.ts` reads which
repository it is building (Vercel's `VERCEL_GIT_REPO_OWNER` and `VERCEL_GIT_REPO_SLUG`, or `git remote`
elsewhere) and applies the original's site and org links only to `ai-automation-tools/edge-spectrum`.
A copy built anywhere else ships with:

- no canonical URL, `og:url` or share image naming the original, and no sitemap entries;
- no org consent script, and no org, cookie-notice or Cronsole-gallery links. Without the consent
  script, `counting.js` never loads Vercel Web Analytics either.

`npm run check:fork` builds the site as a fork and fails if any output file names the org domain.

What to change yourself:

| File or setting | Why |
| --- | --- |
| `EDGE_SPECTRUM_SITE_URL` (Vercel variable, read at build time) | Your address, for example `https://bets.example.com`. Restores the canonical URL, the sitemap, `robots.txt` and the share image, pointed at your site |
| `site/src/projectLinks.ts` (`REPOSITORY_URL`) | The source links, the **Deploy your own** button and the setup-guide link still name the original repository |
| `site/vercel.json` (`Content-Security-Policy`) | Both policies allow scripts from `https://ai-automation-tools.dev` for the consent script; remove that origin |
| `.github/CODEOWNERS` | Names the original owner for the registry folder; replace or delete it |
| `site/public/registry/` | The Cronsole templates tell users to clone the original repository; edit them and run `npm run build:registry` |
| `README.md` and `docs/` | Badges, demo links and the repository name |

`.github/workflows/registry-drift.yml` runs only in the original repository, so a fork needs no change there.

## Customize and verify

- Edit `site/src/pages/Home.tsx` for the landing page and `site/src/projectLinks.ts`
  for repository and deployment links.
- Add tools in `site/src/tools.ts`, then register React routes in `site/src/App.tsx`.
- Edit `site/src/data/edges.ts`, then run `npm run gen:edges` to update generated datasets.
- Run `npm run lint`, `npm run check:deployment`, and the data/math checks listed
  in [the docs index](README.md) before publishing changes.

The backtester uses 26 synthetic seasons, not a database of actual historical results.
The project is educational software; simulated profits do not establish a real betting edge.

## License

The project is available under [Apache-2.0](../LICENSE). You can run and customize your
own site under those terms. Dependencies retain their respective licenses. Dataset
citations identify sources; they do not transfer ownership of those sources.
