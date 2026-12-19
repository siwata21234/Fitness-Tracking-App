# Fitness tracker: data guide

How to get real data into this project (COROS, Strava) and what each page does with it.
Read this first if you are picking the project up on a new computer or account.

**Status:** the committed data files (`data/data.js`, `data/plan.js`) are empty. Every page works but shows empty states until real
activities are loaded. On the author's computer a gitignored `data/sample/` folder holds made-up sample versions that `tools/serve.js` serves instead, so demos look full; set `NO_SAMPLE=1` to see the real empty state. Races and personal bests are real and already in place. Nothing is connected
to COROS or Strava yet. The Settings page buttons only change what is displayed.

---

## 1. The big picture

- Plain HTML, CSS and JavaScript. No build step, no database, no framework.
- Everything hangs off one global object, `window.WO`, filled in by the files in `js/` and `data/`.
- Each page loads the data files with `<script>` tags, then draws itself. All charts are hand-written SVG
  in `js/core/charts.js` and `js/core/heatmap.js`. There is no chart library to configure.
- **There is one list that feeds almost everything: `WO.ACTIVITIES` in `data/data.js`.**
  Fill that list and the Dashboard, Activities page, Plan calendar and Active days heatmap all come alive.
- Four other pieces of data are separate and simpler: races, personal bests, training blocks, and
  planned sessions (sections 4 to 7).

To run it locally: `node tools/serve.js` (or `npm start`), then open http://127.0.0.1:8765. (Python is not needed.)

---

## 2. The one list that matters: `WO.ACTIVITIES`

Open `data/data.js` and find `const ACTIVITIES = [];`. Each finished workout is one object:

```js
{
  id: 1,                 // number, unique, never reused
  date: '2026-12-13',    // local calendar date, YYYY-MM-DD (the day it happened where you were)
  sport: 'run',          // exactly 'bike', 'run' or 'swim' (lower case, nothing else)
  name: 'River trail run',
  km: 12.4,              // distance in KILOMETRES, even for swims (the screen converts)
  min: 68,               // duration in whole MINUTES
  elev: 142,             // climbing in METRES (use 0 for swims)
  hr: 151,               // average heart rate in bpm
  start: '6:45 AM'       // start time as 'h:mm AM' or 'h:mm PM'
}
```

Rules that will break pages if ignored:

| Rule | Why |
|---|---|
| Store **km, metres, minutes**. Never miles, feet or yards. | The screen converts with `WO.MI`, `WO.FT`, `WO.YD`. Pre-converting would double-convert. |
| `sport` must be `bike`, `run` or `swim`. | Totals are kept per sport. An unknown sport (for example `strength`) throws an error and blanks the page. **Filter such activities out before loading** (or see section 9 to add a sport). |
| `km`, `min`, `elev`, `hr` must be numbers, not text or empty. | Totals add them up. Use `0` when a value is missing. |
| `id` must be unique numbers. | The Dashboard route sketches and the Plan calendar use it to find an activity again. |
| `date` is the local date, not UTC. | A late evening run would otherwise land on the next day. |
| Duration is moving or elapsed time, pick one and keep it. | Pace and speed are computed as distance over `min`. |

The list does not need to be sorted. `data.js` sorts it by date after loading.

### What each page does with it

| Page | Reads | Notes |
|---|---|---|
| Dashboard (`index.html`) | everything | This week bars, Latest activity (last 7 days), Training volume (4 weeks or 12 months), year ring ("2026 so far"), Active days heatmap. |
| Activities (`activities.html`) | everything | Filter by date, sport, training block, distance, duration. Sortable paged table. |
| Plan (`plan.html`) | everything | Past days show your real activities; future days show planned sessions and races. |
| Active days heatmap (`js/core/heatmap.js`) | `date`, `sport`, `min`, `name` | Counts a day as active if it has any activity. |
| Personal bests | nothing | Uses `data/records.js` only (section 5). Not derived from activities yet. |

### Derived numbers (do not store these)

Pace, speed, weekly totals, year totals, "days active" and the charts are all calculated from the
fields above. Never add them to the activity objects.

---

## 3. Getting COROS and Strava data in

### The honest state of play

- **COROS** has an MCP server (https://mcp.coros.com/mcp, OAuth sign-in). The only COROS tool names
  confirmed in this project are `queryTrainingSchedule` and `createScheduledWorkout` (used by
  `js/features/coros.js` to send a planned run to the watch). **The tool that lists past activities has not
  been tested yet.** Ask the connector what tools it offers before assuming a name or field layout.
- **Strava** has no connector in this project. Two realistic routes: (a) the Strava
  "Export your data" download (a zip with `activities.csv`), or (b) a Strava connector if one is available
  in the new account. Check before building on it.
- Swim fields from COROS are unconfirmed. Check what a real swim returns (distance may be in metres,
  pool length may matter).

### Recommended approach: load a snapshot, not a live feed

The pages read `WO.ACTIVITIES` synchronously when they load, but COROS and Strava calls are
asynchronous. Making every page wait for a live call is a bigger rewrite. The simplest way that also
works inside the Claude artifact:

1. In Claude (with the COROS connector turned on), ask it to fetch your activities and write them to a
   new file, `data/my-activities.js`, in exactly the shape in section 2.
2. Make `data.js` use that list: change `const ACTIVITIES = [];` to
   `const ACTIVITIES = window.MY_ACTIVITIES || [];`, and have `my-activities.js` start with
   `window.MY_ACTIVITIES = [ ... ];`.
3. Add `<script src="data/my-activities.js"></script>` **before** `data/data.js` in `index.html`,
   `activities.html`, `plan.html` and `settings.html` (every page that loads `data.js`).
4. Refresh the file whenever you want newer data (repeat step 1). Re-publish the artifact afterward.

A live feed can come later. If you do it, load the data first, then call each page's draw code. Do not
swap `ACTIVITIES` after the page has already drawn.

### A prompt you can give Claude

> Connect to my COROS account and list my activities from `<start date>` to today. First tell me which
> COROS tools you are using and show me one raw activity. Then write `data/my-activities.js` following
> section 2 of `DATA-GUIDE.md`: km, minutes, metres, average bpm, local date and start time. Map sport
> types as in section 3 of the guide, skip anything that is not bike, run or swim and tell me what you
> skipped, give every item a unique numeric id, and do not invent any value that is missing (use 0).

### Converting from typical source units

| Source gives | Convert to |
|---|---|
| metres | `km = metres / 1000` |
| seconds | `min = Math.round(seconds / 60)` |
| `total_elevation_gain` (metres) | `elev` as is |
| average heart rate | `hr`, rounded |
| UTC timestamp plus timezone | local `date` and `start` (`'6:45 AM'`) |

(The Strava column names above are from its public API and export; the COROS ones must be confirmed.)

### Mapping sport types (suggested, not confirmed against real data)

| Source sport | Use `sport` |
|---|---|
| Run, trail run, treadmill, track run | `run` |
| Ride, road bike, gravel, mountain bike, indoor bike (Zwift) | `bike` |
| Pool swim, open-water swim | `swim` |
| Strength, yoga, hike, walk, other | skip (or section 9) |

### If you use both COROS and Strava

Strava normally receives a copy of every COROS workout, so each would appear twice and double all
totals. Pick one as the primary (COROS has better watch data) and drop a Strava item when a COROS item
has the same `date`, the same `sport` and a distance within about 2 percent.

---

## 4. Upcoming races: `data/plan.js`

`WO.RACES` is a short list. It drives the Dashboard "Upcoming races" cards, the flags on the Plan season
chart and the race days on the Plan calendar.

```js
{ date: '2027-03-21', name: 'Shamrock Shuffle', kind: 'Run', km: 8, min: 38 }
```

- `kind`: `'Run'`, `'Triathlon'`, `'Bike'` or `'Swim'` (anything else gets a flag icon).
- `km`: race distance in km. `min`: a **rough target time in minutes** (it was a guess, replace it with
  your own goal). It sets how tall the race day looks on the Plan page.
- Races whose date has passed drop off the Dashboard automatically.
- If the list is empty or every race is in the past, the Dashboard races row will throw an error. Keep at
  least one upcoming race, or guard `index.html` (`const race = upcoming[0]`).

## 5. Personal bests: `data/records.js`

Edited by hand. The field guide is in the comment at the top of that file. In short:

- **Race PBs** (`group: 'race'`): one object per distance with a `results` list of every race at that
  distance. The page ranks them and picks the fastest, so just keep adding results:
  `{ date: '2026-10-11', value: 11755, event: 'Chicago Marathon', type: 'Race', place: 'Chicago, IL' }`.
  `value` is **seconds**, `km` on the record is the distance.
- **Sport records** (`group: 'sport'`): furthest, fastest at a distance, most climbing, bike power. They
  carry a `history` of every PB, oldest first (the last item is the current record).
  `kind` is `time` (seconds), `distance` (km), `climb` (metres) or `power` (average watts).
- Only add values the athlete has confirmed. Until COROS and Strava are connected nothing here is
  calculated from activities.

## 6. Training blocks: `data/blocks.js`

Feeds the "Block" filter on the Activities page. Each block is a name plus `from` and `to` dates (the 18
weeks before a marathon). Add one when you add a marathon. Blocks that start before your first activity
are clamped automatically.

## 7. Planned sessions and the Plan page

- The calendar shows **finished activities** (from `WO.ACTIVITIES`) for days up to today, and **planned
  sessions plus races** for later days.
- Planned sessions today come from only two places: races, and workouts you add yourself with the blue
  plus button or from the Workout library. Your own are saved in the browser (`localStorage`, key
  `fitness-tracker-own-workouts`), so they stay on that one browser and are not part of the zip.
- Shape of a planned session (see `addPlanned` in `data/plan.js`):
  `{ id, date: 'YYYY-MM-DD', sport, title, kind, km, min, custom: true }`.
  `kind` picks the written steps in `js/features/workouts.js`. Known kinds: `Intervals`, `Tempo`, `Easy`,
  `Long`, `Endurance`. Anything else shows a single step ("Custom").
- To load a real plan from COROS later, read `queryTrainingSchedule` and push each result into the
  `planned` list in `plan.js` in that shape, instead of letting people type them in.
- Training phases (`WO.PHASES`, Base/Build/Taper) are empty. If you fill them, each needs `name`
  (`Base`, `Build`, `Taper`, `Recover` or `Off-season` to match the colours in `plan.html`), `start` and
  `end` as JavaScript `Date` objects, and `lo`/`hi` (relative load, not used for drawing any more).

---

## 8. Things that are still placeholders (fix before treating this as real)

| Where | What is made up | What to do |
|---|---|---|
| `data/data.js` | `TODAY` is fixed at 2026-12-17 and `DATA_START` at 2024-12-02. | Set `TODAY` to the real date (`const n = new Date(); new Date(n.getFullYear(), n.getMonth(), n.getDate())`) and `DATA_START` to your first activity. Many pages use both for ranges, "last 7 days" and the heatmap. |
| `js/features/workouts.js` | Run paces, bike watts, swim paces, and the half-marathon pace line in `ZONES`; `FTP = 235`; written workout steps; RPE and notes. | Replace with the athlete's real zones and FTP. Zwift files scale from `FTP`. |
| `js/features/workouts.js` | Intensity of a finished activity is guessed from its name. | Replace with real data once a source supplies it. |
| `data/library.js` | The 15 library workouts are templates, not data. | Keep, or edit freely. |
| `plan.html`, `library.html` | The plan is hard-coded to 2027 (`END`, "2027 season" label, month lines, `LAST = '2027-12-31'`). | Update these when the season changes. |
| `settings.html` | The `SOURCES` array only toggles a label. Nothing connects. | Wire it to the real connection state when a loader exists. |
| Dashboard route sketches | The curvy "route" shown when an activity row opens is drawn from the activity id, not a real GPS route. | Replace with real route points if the source provides them. |
| `js/features/coros.js` | "Send to COROS" is a disabled placeholder outside the Claude artifact. | Works only in the artifact with the COROS connector (section 10). |

## 9. Adding a fourth sport (for example strength)

Needs changes in several places, so only do it if you want it on every chart: add it to `SPORTS` and
`ORDER` in `data/data.js`; add `bySport` entries in `totals()` and `blank()`; add a colour variable
(`--strength`, `--strength-soft`) in `css/app.css`; add an icon in `WO.icons` in `js/core/shell.js`; and
check the Activities sport filter and the Plan sport chips.

## 10. The Claude artifact

- The local folder is the master copy. The artifact is a copy of these files, updated with the
  artifact tool's `publish_files` (patch mode, `base_version` from `get_artifact`). Say "updated the
  artifact".
- Capabilities the artifact declares: `downloads` (the .zwo file is zipped because the artifact does not
  accept `.zwo`), `mcp` for the COROS server (tools `queryTrainingSchedule`, `createScheduledWorkout`),
  and `sample`. On a new account these must be declared again with `declare_capabilities`.
- `tools/serve.js` (the local Zwift folder saving) only works on your own computer, never in the artifact or on
  a phone.
- Inside the artifact the page cannot read your files, so activity data has to be inside the published
  files (the snapshot approach in section 3), not fetched from your computer.

## 11. Checking your work after loading data

1. Open the page, then open the browser console. There should be no red errors.
2. Dashboard: "This week" total, the Latest activity list and the year ring should match your watch.
3. Activities: pick "All time" and compare the activity count with COROS or Strava.
4. Spot-check one run: distance in miles, pace per mile, time, average bpm.
5. Look for double counting if two sources are loaded (section 3).
6. Check phone width (375 px). The sidebar becomes a bottom tab bar.

## 12. Folder map

| File | Job |
|---|---|
| `index.html` | Dashboard |
| `activities.html` | Activities table and filters |
| `plan.html` | Season strip and week/month calendar, session popups |
| `library.html` | Workout library |
| `records.html` | Personal bests page (data in `data/records.js`) |
| `settings.html` | Data sources and Zwift folder |
| `data/data.js` | Activities list and all date, unit and totals helpers |
| `data/plan.js` | Races, planned sessions, add/move/remove |
| `js/features/workouts.js` | Written steps, zones, intensity for a session |
| `data/library.js` | Library workout templates |
| `data/blocks.js` | Training blocks |
| `data/records.js` | Personal bests |
| `js/core/charts.js`, `heatmap.js` | SVG charts and Active days calendar |
| `js/core/shell.js` | Sidebar, phone tab bar, icons |
| `js/features/coros.js`, `zwo.js`, `zwiftfolder.js` | Send to COROS, Zwift file, Zwift folder |
| `css/app.css`, `base.css`, `heatmap.css` | Look and design tokens |
| `tools/serve.js` | Local server (and Zwift folder saving); serves `data/sample/` over `data/` when present |
| `tools/phone-preview.html` | Review tool: the real pages inside a phone outline |
| `README.md`, `docs/` | Overview, this guide, page notes, publishing steps |
| `assets/` | Background images and logos |
| `CLAUDE.md` | Notes for Claude about decisions made so far |
| `design-explorations/` | Early ideas and review mock-ups, not part of the app. Safe to delete. |
