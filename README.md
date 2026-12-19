# Fitness tracker (mock-up)

A fitness tracker for bike, run and swim: Dashboard, Activities, Personal bests, Plan, Workout library and Settings.
Plain HTML, CSS and JavaScript, no build step and no framework. It will later be fed by a COROS watch (via the COROS MCP server).
Everything on screen is imperial and the data is made up apart from the real race results in `data/records.js`.

## Run it

```
node tools/serve.js        # or: npm start
```

Then open http://127.0.0.1:8765. Node is the only requirement.

- **Sample data:** the committed `data/data.js` and `data/plan.js` are empty. If `data/sample/` exists (it is gitignored, so only on the author's computer) the server serves those made-up files instead, so the pages look full.
- **See the empty state** (what GitHub and the Claude artifact show): `NO_SAMPLE=1 node tools/serve.js` (PowerShell: `$env:NO_SAMPLE=1; node tools/serve.js`).

## Where things are

```
index.html  activities.html  records.html  plan.html  library.html  settings.html   the app pages
css/                 base.css (design tokens), app.css (layout and glass look), heatmap.css
js/core/             shell.js (sidebar, phone tab bar, icons), charts.js, heatmap.js
js/features/         workouts.js, zwo.js (Zwift files), coros.js, zwiftfolder.js
data/                data.js (activities and helpers), plan.js (races, planned sessions), records.js,
                     blocks.js, library.js; sample/ = gitignored made-up data
assets/              backgrounds/, icons/ (the app icon, linked as apple-touch-icon) and logos/
tools/               serve.js (local server and Zwift folder saving), phone-preview.html
docs/                DATA-GUIDE.md, page-notes.md, publishing.md
design-explorations/ review mock-ups from the design rounds (index.html lists them)
CLAUDE.md            instructions for Claude Code
```

Everything hangs off one global object, `window.WO`, built up by the script files each page loads.

## Docs

- `docs/DATA-GUIDE.md`: how to load real COROS or Strava data and what each page does with it.
- `docs/page-notes.md`: what each page does and why, decision by decision.
- `docs/publishing.md`: updating the Claude artifact and the GitHub repo.
- `design-explorations/index.html`: the mock-ups that led to the current design.
