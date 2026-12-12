# Guides Friend

Live river conditions, regulations and seasonal flies for fly fishing guides from Boone, NC to Martinsville, VA.

- `site/` is the website. Edit `site/waters.js` to add or change a water.
- `scripts/update.mjs` pulls USGS flow and National Weather Service forecasts into `site/data/conditions.json`.
- `.github/workflows/deploy.yml` refreshes the data every 30 minutes and publishes to GitHub Pages.
