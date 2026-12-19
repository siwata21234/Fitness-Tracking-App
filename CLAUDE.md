# Fitness tracker (mock-up)

A fitness tracker mock-up for bike, run and swim. All data is made-up sample data
(the athlete is shown as "Sean Iwata", the user; the sidebar shows just the name, no subtitle (removed on purpose), and the avatar initial is S. It was the fictional "Alex Moreno" before; some running PBs are now real, see below). Later it will be fed by the user's COROS watch
through the COROS MCP server (https://mcp.coros.com/mcp, OAuth). Keep sample data
shaped like what COROS provides (activities with HR, pace, elevation, cadence, laps).
Swim-specific fields are unconfirmed, and sport types (trail run, pool/open-water
swim, strength) will need mapping when real data is connected.

The goal is to build it here, then move it to another Claude account/device and view
it as a Claude artifact on computer and phone.

## Folder layout
`README.md` has the map. In short: the six app pages are at the root (`index.html`, `activities.html`, `records.html`, `plan.html`, `library.html`, `settings.html`; the artifact needs `index.html` at the root); `css/`, `js/core/`, `js/features/`, `data/`, `assets/` hold what they load; `tools/` has the local server and phone preview; `docs/` has the notes; `design-explorations/` has the review mock-ups (not part of the app or the artifact). Page-by-page notes are in `docs/page-notes.md`: read the part for the page you are changing.

## How to run
- Plain HTML/CSS/JS, no build step. Start the server with `node tools/serve.js` (or `npm start`), then open http://127.0.0.1:8765 (`PORT=8766 node tools/serve.js` runs a second copy for testing). The Browser pane config is `.claude/launch.json` (name "mockups").
- Sample data: the committed `data/data.js` and `data/plan.js` are EMPTY (races only). The made-up sample versions are in `data/sample/` (gitignored, exists only on this computer and is in no git history, so keep a copy before wiping or moving this folder) and `tools/serve.js` serves them in place of the committed ones. `NO_SAMPLE=1 node tools/serve.js` serves only the committed files, i.e. exactly what the artifact and GitHub show; use it to test empty-data behaviour. A page change must work in both modes (guards belong in the page, e.g. `WO.ACTIVITIES.length ? … : …`).
- `tools/serve.js` also has `/api/zwift/status`, `/check` and `/save`: it writes a .zwo into the Zwift folder from Settings, because a web page cannot write to a folder. It only accepts requests from its own pages (Host, Origin and JSON content-type checks), only `.zwo` names, only an existing folder, max 200 KB. It must be restarted after changes. This only works on the local server, never in the Claude artifact or on a phone (there the page makes no request and falls back to a normal download).
- Python is not installed. Use Node for scripts.
- Git: this folder is a clone of the private GitHub repo https://github.com/siwata21234/Fitness-Tracking-App (branch `main`). Commit and push only when the user asks. Normal fast-forward pushes only, never force. Sample data cannot be committed because `data/sample/` is gitignored: never `git add -f` it, and never change `data/data.js` or `data/plan.js` to contain sample activities or planned sessions ("I do not want you to push any of your sample data"). Check `git show --stat` lists no sample data before pushing. Commit messages end with the Co-Authored-By line from the session attribution.

## Pages and files
Full page-by-page notes are in `docs/page-notes.md` (read the part for the page you are changing). Data and how to connect COROS/Strava: `docs/DATA-GUIDE.md`. Artifact and GitHub steps: `docs/publishing.md`.

## Real data in the mock-up
- Running race PBs are real (from the user's phone note, Oct 2026), with times from the note and dates/places taken from the published dates of those public races (web search, Dec 2026): marathon (Tucson 2024-12-15 3:47:04, Philadelphia 2025-11-23 3:37:21, Chicago 2026-10-11 3:15:55) and half marathon (Rock 'N' Roll Arizona 2024-01-14 1:45:41, Bank of America Chicago 13.1 2026-06-07 1:34:36, Hidden Gem 2026-09-12 1:30:41). Event names for the marathons were expanded from "Chicago", "Philly", "Tucson". Heart rate, pace per activity and notes still to come from COROS/Strava. Dates can also be just a year ('2026'); that is supported but not currently used.
- The made-up Personal bests were removed on request: only the real marathon and half marathon results remain in `data/records.js`. The Race PBs / Sport records tabs and the sport chips (Run, Bike, Swim, plus Triathlon on the race tab) still always show on purpose: a tab or sport with no records is just a blank page. The empty 70.3 slot is gone. Records appear on their own when added to the file. Only add PBs the user has confirmed. The Dashboard and Activities pages still use the older seeded sample runs (slower paces).

## Decisions made
- Name is "Fitness tracker". The local folder is `fitness-tracker-app` (renamed from `workout-dashboard-mockups` at the user's request, Dec 2026). Folder restructure (Dec 2026): `shared/` was split into `css/`, `js/`, `data/`, `assets/`; review pages moved to `design-explorations/`; this folder became a clone of the GitHub repo.
- Background experiment: the page background is now a real snowy mountain photo the user supplied (`assets/backgrounds/bg-photo.webp`, an Unsplash+ preview with faint watermarks, only for trying out) under a light white veil and a soft blur (`--bg-blur` in `css/app.css`, drawn on a fixed `html::before` layer; set it to 0 to turn the blur off) so card text stays readable. The drawn SVG version (`assets/backgrounds/bg-mountains.svg`) and the original pastel gradient (`--bg-gradient`) are kept in `css/app.css`; change the one `--page-bg` line there between `var(--bg-photo)`, `var(--bg-mountains)` and `var(--bg-gradient)` to switch. `tools/serve.js` has `.svg`, `.png` and `.webp` content types for it.
- Look: light "health app" style with frosted glass cards over a pastel gradient. The user asked for this, so it overrides the my-ui-style "no glass or gradients" rule. The glass block sits at the bottom of `css/app.css`.
- Colors: accent #2f6bff, bike #3b82f6, run #14b8a6, swim #8b5cf6.
- Units: everything on screen is imperial: miles (pace per mile, mph), feet for climbing, yards for swimming (swim pace per 100 yd). Data is still stored in km and metres (the shape COROS sends); convert only for display with the helpers in `data/data.js` (`WO.MI`, `WO.FT`, `WO.YD`, `fmtMi`, `fmtFt`, `fmtDist`, `fmtDistU`, `distUnit`, `paceOf`). The Plan add-workout form takes miles (yards for a swim). Run race names 5K, 10K stay as is; other records were relabelled in miles/yards. `fmtKm` is kept only for the old design pages. A km/mi toggle was not built.
- On phones (900px and narrower) the sidebar is hidden and a separate floating glass tab bar (`.tabbar`, built in `js/core/shell.js` from the `TABS` list, styled in `css/app.css`) sits at the bottom centre with five tabs: Overview, Activities, Bests (aria-label "Personal bests"), Plan, Settings (icon over label; the active tab has a soft blue pill and blue icon/label), styled after the Strava-style bottom bar the user shared. The user chose this five-tab bar (option 1 in `design-explorations/phone/phone-nav-designs.html`) over a top switch or a More sheet. Desktop hides the tab bar and keeps the sidebar.
- Sidebar note reads "COROS synced 8 min ago. Sample data." when activities are loaded (sample mode) and "No data source connected yet." (grey dot) when there are none; Settings likewise shows the sources as connected only when there is data.
- Dashboard has no readiness card or fitness/fatigue chart (removed on purpose). The Activities page has no trend chart and no average heart rate card (removed on purpose). The table still has an Avg HR column.
- The Recovery sidebar item was removed on purpose (not needed); its leftover `recovery.js` was deleted in the restructure.
- Deloitte branding only when the user asks.

## The Claude artifact
- Slug `e87768a5-d9a0-4c3c-8291-04eac5319cbd`, title "Fitness tracker", private to this account.
- URL: https://claude.ai/artifact/Vhwokx1qf8TfJa3fZQSqAU
- Say "updated the artifact", never "published".
- Update only when the user asks ("Artifact only", "Artifact and GitHub"). Full steps: `docs/publishing.md`.
- **The artifact still has the OLD layout (`shared/…`, design pages at its root) until it is next updated.** The restructure needs a full re-upload of the app pages, `css/`, `js/`, `data/`, `assets/` and `remove` for the old `shared/*` and design-page paths. Do not patch single files onto the old layout.
- The artifact gets the committed (empty) data files, never `data/sample/`. Test with `NO_SAMPLE=1` before updating. `edit_version` rewrites the page's `<title>`, so prefer `publish_files`. After any publish, compare the artifact's file hashes from `list_files` with the local files.
- History: last updated Dec 2026 (time-window regrouping, This year period selector); GitHub commits ef153ed and 1995678 matched it. Then the folder was restructured and pushed to GitHub (Dec 2026, commit "Restructure project folders"); the artifact has not been updated since the restructure.

## Checking changes
- Use the Browser pane on the running server. Test desktop and phone width (375px) and check the console for errors. Reset the viewport to desktop afterward. Also load the page with `NO_SAMPLE=1` (empty data) when a change touches data-driven cards.

## Open questions
- Whether to bring back compact pace/HR trends on Activities later.
