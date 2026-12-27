# Fisherman's Friend - Piedmont Edition

Fly fishing conditions for waters within 120 miles of Winston-Salem, NC (NC and VA): trout and warmwater, live flows, weather, regulations, access, launches, seasonal flies. Live at https://flyfishfriend.com (GitHub Pages from `site/`). Pushing to `main` deploys.

**Domain:** the one place to change it is `site/CNAME` (scripts read it; the page uses relative URLs only). The live domain itself is set in GitHub Pages settings, because the Actions deploy ignores the CNAME file. To move domains: add the new DNS records first, wait until they resolve, then change Pages settings and `site/CNAME` together. `redirect/` holds a page for an old address to forward visitors (see `redirect/README.md`).

## Rules

- **Area: 120 miles is the maximum** (Bill, Dec 2026). It is `region` in `waters.json` (`radius_mi`, ceiling `max_mi`); validate, the map circle and the map layers read it. Before adding a water outside it or raising the radius, remind Bill of this limit and wait for his OK.
- **Add waters by value, not distance:** a live gauge, or something distinctive and sourced (Delayed Harvest, stocked, wild trout, public access).

- **Accuracy first.** Every regulation, gauge, range or pin needs a cited source, or a visible "verify" (`v: 1`) or "local estimate" label. Never invent numbers.
- Regulations: NC digest (eregulations.com/northcarolina) and Virginia DWR. Fishable ranges in `ranges` are Bill's local estimates and are labeled as such on the site.
- No references to "guides" on the site.
- Credit every data source in the footer of `site/index.html`. Fetch politely (batched, identified User-Agent, cached). Never use scraped data for AI training (NCWRC robots.txt says ai-train=no).
- Keep water ids stable: URLs (`#w-<id>`, `trip.html?id=<id>`, and links people shared before Share sent a picture), `conditions.json` and any app key on them.
- Small PRs, one feature each.
- **Module versions:** pages import the site's own modules as `./waters.js?v=<hash>` and `./picker.js?v=<hash>` (the first 8 hex digits of the file's SHA-256); `npm run validate` fails and prints the new value when a module changes. Without it a phone can pair a new page with an old module from its cache (GitHub Pages lets browsers keep files 10 minutes, and a Home Screen app keeps its own cache), and one missing import blanks the page (Dec 27, 2026). Read new `waters.json` sections through `DATA`, which every version of `waters.js` exports, instead of adding an export that a page imports.

## Layout

| Path | What it is |
| --- | --- |
| `site/data/waters.json` | **All static water data.** The one file to edit to add or change a water. |
| `site/data/waters.schema.json` | JSON Schema for `waters.json`, with a description of every field. |
| `site/waters.js` | Loads `waters.json` (browser and Node) and exports the names `index.html` and the scripts use. No data here. |
| `site/data/conditions.json` | Live data, written every 30 min by `scripts/update.mjs`. Not committed with real data; the deploy job builds it. |
| `site/data/derived.json`, `streams.geojson`, `forest.geojson`, `land.geojson` | Map layers built by hand with `scripts/build_map_data.py` (NCWRC, Virginia DWR, USFS, NC State Property Office). `derived.json` holds per-water wild trout, National Forest and public land matches. |
| `site/data/access.geojson`, `access.json` | Land status along the trout stream lines: public (PAD-US 4.1 open access, or our game land, park, forest layers), restricted (PAD-US RA/XA with no open record) or unknown (assume private), with manager type only (never owner names); per water, miles of each within 2 km of the pin. Built by hand with `scripts/build_access.py` after `build_map_data.py`. Always shown with the land disclaimer. |
| `site/data/states.geojson` | State lines and state names for the Simple map: US Census TIGER 2015 boundaries from the USDA Forest Service (EDW_State_01, layer 1), shared borders drawn once, clipped to the region box. Built by hand with `scripts/build_states.py`; label points are placed by hand and checked to fall inside their state. |
| `site/data/bands.json` | "Typical for this time of year" flow bands (25th/60th/85th percentile per month) per USGS gauge, from daily flows. Built by hand with `scripts/build_bands.mjs`. Shown only where `ranges` has no entry for the water, so adding Bill's numbers to `ranges` replaces a water's bands. Gauges of waters with a cfs range are built too, only so the admin page can compare Bill's ranges with history; the builder keeps gauges already in the file (`REBUILD=1` refetches all). |
| `site/data/status.json`, `site/admin.html` | Data health for the admin page: per-source calls, failures, timing and results, per-water status (live, stale, no reading, no gauge), range type, last stocked, closures, and the open weekly-check findings. Written by `scripts/update.mjs` each run; not committed. Must never hold keys or request URLs. |
| `site/data/history.json` | Last 48 hourly values per water (`{ t0, step, w: { <id>: { u, v[48] } } }`): USGS flow, or height where the range is in feet, from the USGS `continuous` collection; FIMAN height accumulates run to run. Drives trend arrows and sparklines. Written by `scripts/update.mjs`; not committed. |
| `site/data/stocking-history.json` | Every stocking record seen per water (`{ updated, sources: { nc, va, dh }, w: { <id>: [{ date, cls, src }] }, unmatched }`), newest first: matched NC and VA daily tables plus the NCWRC Delayed Harvest schedule CSV (day numbers are days of the month in the column header; fetched daily). Carried forward from the live site each run; drives "Last stocked". `unmatched` lists DH streams with no site water. Written by `scripts/update.mjs`; not committed. Future dates are never recorded. |
| `site/data/rain.json` | USGS rain gauges (00045) inside the watershed above each big-river gauge (USGS NLDI basins; below W. Kerr Scott and Philpott dams only), travel time from rain to peak (median and middle half of past rises), and `up`, the next site gauge upstream on the same river. Built by hand with `scripts/build_rain.mjs`. Drives the one-line "Rain in the watershed" / "Upstream gauge rising" note. |
| `site/data/parkway.geojson` | Blue Ridge Parkway boundary, fetched by the updater when `NPS_API_KEY` is set. |
| `site/data/cams/<cam>.jpg` | Newest photo of each USGS river camera named in `cams` (waters.json), copied by `scripts/update.mjs` each run from the USGS National Imagery Management System (`api.waterdata.usgs.gov/nims/v0`; public domain, credit U.S. Geological Survey), so the card and its shared picture show exactly the photo whose time they state. Not committed. |
| `site/index.html` | The whole page: map (Leaflet in `site/vendor/`; Topo and Simple are two styles of one zoomable map, and Simple, the default, loads no basemap tiles or stream layers), filters, cards. A card leads with verdict chips (where the flow sits in Bill's range or this month's typical range, and whether boats float) and one glance row (flow, water temperature, wind forecast); every reading in full, the camera, trend, pressure and the basis for the chips are in one closed section, and the forecast shows 2 periods with the rest folded (Bill, Dec 27, 2026). Each card's Share button sends a picture of the card itself, no link or text (`cardShot`: a light-colored copy at phone width, drawn on a canvas from the page's own layout, with clock times and a footer naming the sources; folded sections go in only when they are open on the card): the phone share sheet, the clipboard on computers, or a window to save it. |
| `site/picker.js`, `scripts/test_picker.mjs` | "Pick a stream for me": who may be picked (fresh reading with a range, not high, rising, too warm for trout, road-closed or rain-likely; low only with Easy wading), styles, median cut and weighted draw. Fixture tests run with `npm run validate`. |
| `site/trip.html` | Printable, offline trip card for one water (`trip.html?id=<id>`): conditions, forecast, regulations, flies, access, launches, floating. Reads the same data files; cached by the service worker. |
| `site/gate.js` | Client-side password screen (stores a SHA-256 in localStorage). Deters casual visitors only. |
| `site/sw.js`, `site/manifest.webmanifest`, `site/icons/` | Installable web app. Network first, cached fallback for offline. Bump `VERSION` in `sw.js` when its shell file list changes. |
| `scripts/update.mjs` | USGS flow/height/temp, USGS river camera photos, FIMAN gauge height (spartagis.ncem.org), NWS forecasts, NC and VA stocking, NC Delayed Harvest schedule (stocking history), NPS alerts, DriveNC road closures -> `conditions.json`. |
| `scripts/validate.mjs` | `npm run validate`: schema plus cross-reference checks. Runs before every deploy; a failure stops the deploy. |
| `scripts/alerts.mjs` | Last step of every deploy run: opens or updates one `site-alert` issue when a source tried this run has had no success for 2 hours, more than 2 gauged waters are stale or have no reading, the update script failed, or the deploy failed twice in a row; comments and closes it on recovery. |
| `scripts/calibrate_temp.mjs`, `scripts/temp-calibration.{md,json}` | Fits and tests the water temperature estimate (USGS daily water temperature vs Open-Meteo ERA5 air temperature, leave-one-site-out). Run by hand; `update.mjs` reads the coefficients from the JSON. |
| `scripts/check.mjs` | Weekly check: dead gauges, quiet river cameras, broken links, stale stocking. Opens a `data-check` issue. |
| `scripts/discover.mjs` | Lists USGS gauges by HUC-8 (manual workflow). |

Workflows: `deploy.yml` (push, every 30 min, manual), `check.yml` (Mondays, manual), `discover.yml` (manual).

## Adding or changing a water

1. Edit `site/data/waters.json`. Field meanings are in `waters.schema.json`; provenance per section goes in `notes`.
2. Water fields: `id`, `n` name, `a` area line, `k` `trout`|`warm`, `f` fly keys, `reg` regulation text, `v` 1 = show Verify, `lat`/`lon` pin, optional `usgs` gauge (a USGS number, or another agency's gauge in USGS Water Data with its prefix, e.g. `VA087-03167217` for Virginia DEQ) (+ `gname`; `fiman` NC Emergency Management FIMAN gauge SITE_ID + `fname` for gauge height where no USGS gauge reports; `gproxy` when the gauge is not at this water; `gnote` for gauge history or why there is none), `st` stocking page, `sp`, `link`, `xg` extra gauges.
3. **Provenance (required on new or edited waters):** `prov.reg` and `prov.pin`, plus `prov.gauge` when a gauge is set, each `{ conf: verified|estimate|verify, t, u, ver: YYYY-MM-DD }`. `verified` needs a source URL. `v` must be 1 exactly when some part is `verify`. Waters untouched since the Dec 2026 snapshot (`scripts/baseline-waters.json`) are exempt until edited; only ever remove ids from that file.
4. Per-water extras are maps keyed by water id: `ranges`, `floats`, `launches`, `access`, `cams` (USGS river camera id, and a caption saying where the photo is taken when the camera is not on the water), `nc_classes`/`va_classes`, `nc_stock_match`/`va_stock_match` (regex stored as `{pattern, flags}`).
5. Check a new gauge actually reports now: `https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-<id>` (many old stations stopped years ago).
6. `npm ci && npm run validate`.

## Data contract (for the web page and a future mobile app)

The app reads the same two public files the page reads:

- `https://flyfishfriend.com/data/waters.json`: static reference data, versioned by `schema_version`. Bump it (and the schema) when a field is renamed or removed; adding optional fields is fine without a bump.
- `https://flyfishfriend.com/data/conditions.json`: `{ updated, waters: { <id>: { flow, height, temp, temp_est?, rain24?, pressure?, cam?, flow2, xg, weather } }, stocking: { fetched, since, source, hits: { <id>: [{ date, county, stream, cls }] }, va: { fetched, since, source } }, parkway: { alerts }, roads?: { fetched, source, near: { <id>: [{ road, desc, county, full, km, start, end, updated }] } } }`. `roads` holds NCDOT DriveNC closures within 8 km of NC pins, and is present only when `DRIVENC_API_KEY` is set. `temp_est` is an estimated water temperature (`{ value, unit: 'degC', time, est: true, station, elev_m, mae_f }`) from NWS air temperature observations, present only where no gauge gives a current water temperature and never for tailwaters or lakes; always show it as an estimate ("est."). Model and tested error: `scripts/temp-calibration.md`. `rain24` is `{ mean, max, n, of, time }`: inches of rain in the last 24 hours at the `rain.json` gauges above the water's gauge that reported in the last 3 hours. `pressure` is `{ value (inHg), unit, time, station, name, d3 }` from the nearest NWS observation station (`d3` = change over about 3 hours, null if no reading then); present only when the reading is under 3 hours old, never carried forward, and display only (not used in Best water or Pick a stream). `weather.wind` is `{ updated, hours: [{ t, mph, gust, dir }] }`: the NWS gridpoint hourly wind forecast for the next 12 hours (`gust` null when NWS gives none, `dir` in degrees); show only the hour that covers now, labeled as a forecast. The pressure tile adds a short expected-bite line marked *, with its sources (Virginia DWR, Kentucky Fish and Wildlife; not proven) in the footer note `#pnote`. `cam` is `{ time, file, url, w, h, cam, name, site }`: the newest photo of the water's USGS river camera (`cams` in waters.json gives the camera and the caption), taken at `time`, copied to `file` (relative to the site root) from `url` (the USGS archive copy), `w` x `h` pixels, at USGS gauge `site`. Present only when the photo is under 3 hours old (the cameras post every 15 minutes in daylight only); clients should hide it once `time` is over 3 hours old, show the time and caption with it, and credit U.S. Geological Survey. Card tag chips are buttons that set the same filters as the toolbar. Each reading is `{ value, unit, time, site, stale? }` (`site` is the USGS gauge number). `stale: true` means the reading is more than 24 hours old, or this run failed and the last good value was kept. Clients should check `time` too and never present a reading over 24 hours old as current.

## Secrets

`USGS_API_KEY` (optional, higher USGS limits), `NPS_API_KEY` (Parkway alerts and boundary), `DRIVENC_API_KEY` (NCDOT DriveNC road closures).

## Local preview

`cd site && python3 -m http.server` then open http://localhost:8000. `node scripts/update.mjs` fills `conditions.json` locally (do not commit the result).
