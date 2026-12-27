# Fisherman's Friend - Piedmont Edition

Live fly fishing conditions for northwest North Carolina to southern Virginia: USGS river flow, gauge height and water temperature, NWS forecasts, seasonal flies and regulations.

Live site: https://flyfishfriend.com

## How it works

- `site/` is a static page published with GitHub Pages.
- `scripts/update.mjs` pulls the latest USGS (api.waterdata.usgs.gov) and NWS (api.weather.gov) data into `site/data/conditions.json`.
- `.github/workflows/deploy.yml` runs the update and redeploys on a 30-minute schedule (GitHub has been starting scheduled runs only every 3 to 7 hours since December 2026), on every push to `main`, and on demand from the Actions tab.
- To add or change a water, edit `site/data/waters.json` (schema in `site/data/waters.schema.json`) and run `npm ci && npm run validate`.
- `.github/workflows/check.yml` runs a weekly check for dead gauges, broken links and stale stocking data and opens a `data-check` issue when it finds any.
- The site installs as a home-screen app (`site/manifest.webmanifest`, `site/sw.js`) and opens offline with the last data it saw.
- `site/data/waters.json` and `site/data/conditions.json` are the data contract a future mobile app will read. See `CLAUDE.md`.
- Optional: add a `USGS_API_KEY` repository secret (free from api.waterdata.usgs.gov/signup) for higher USGS rate limits.
- The site has a simple password screen (`site/gate.js`). It deters casual visitors only, since the repo is public.
