# Fisherman's Friend - Piedmont Edition

Live fly fishing conditions for northwest North Carolina to southern Virginia: USGS river flow, gauge height and water temperature, NWS forecasts, seasonal flies and regulations.

Live site: https://fishing.wbmitchell.com

## How it works

- `site/` is a static page published with GitHub Pages.
- `scripts/update.mjs` pulls the latest USGS (api.waterdata.usgs.gov) and NWS (api.weather.gov) data into `site/data/conditions.json`.
- `.github/workflows/deploy.yml` runs the update and redeploys every 30 minutes, on every push to `main`, and on demand from the Actions tab.
- To add or change a water, edit `site/waters.js`.
- Optional: add a `USGS_API_KEY` repository secret (free from api.waterdata.usgs.gov/signup) for higher USGS rate limits.
- The site has a simple password screen (`site/gate.js`). It deters casual visitors only, since the repo is public.
