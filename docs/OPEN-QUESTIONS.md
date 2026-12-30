# Open questions

## Open

### Should Edge Spectrum be counted by the org's Cloudflare Web Analytics, or opt out?
- Asked: 2026-12-30 by edge-spectrum-upstream
- Context: The org's `consent.js` now loads a Cloudflare beacon after Accept, and this site's Content-Security-Policy blocks it, so visitors are not counted there and the browser logs a violation. Options: (a) allow `https://static.cloudflareinsights.com` in `script-src` and `https://cloudflareinsights.com` in `connect-src` in `site/vercel.json`, and name Cloudflare where analytics is described; (b) add `data-analytics="none"` to the `consent.js` tags and rely on Vercel Web Analytics. Check the two origins against Cloudflare's CSP docs when applying (a). Recommendation: (a), since the script is meant to count all the org's sites.
- Answer:

## Answered

### Is the "DFS Top 5%" row a cash-game player or a GPP (tournament) player?
- Asked: 2026-11-09 by edge-spectrum-roadmap
- Context: Action 2.13 added an optional `payout` (average net win per unit staked) so a top-heavy payoff raises the row's ruin risk and lowers its Kelly stake. "DFS Top 5%" (`e: 5`, `ced: 5`) was left at even money because its name does not say which contest type it models. Cash games (double-ups, 50/50s) pay about even money, so it stays as is. GPPs pay roughly the top 20% of the field, which would mean a `payout` near 4 and a much higher ruin risk. Recommendation: GPP, if the row is meant to sit beside the tournament poker row; then a run can add a cited payout figure.
- Answer: GPP (tournament) player. A run can add a cited payout figure. (Mike, 2026-11-16)
- Applied: 2026-11-16 by edge-spectrum-roadmap — `payout: 3.3` on the row, from DraftKings' NFL Millionaire Maker (20.4% of 126,000 $27 entries cashed from a $3,000,000 pool; Footballguys, 2015-09-11). Ruin risk 13.5% → 54.9%, stake 1× → 3.3× Kelly. The 5% edge stays an `estimate`, so the payoff citation sits in `methodology`, not `source`.
