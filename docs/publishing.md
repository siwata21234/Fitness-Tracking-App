# Publishing: GitHub and the Claude artifact

Do either only when asked. Both receive the committed files, never `data/sample/`.

## GitHub (private repo siwata21234/Fitness-Tracking-App, branch `main`)

This folder is a clone of it, so this is ordinary git:

1. Test the change in both modes: normal (sample data) and `NO_SAMPLE=1` (empty data). Desktop, 375px phone, console clean.
2. `git status` and `git diff --stat`: only UI, docs and committed (empty) data files should appear. `data/sample/` is ignored, so it cannot show up; if anything with sample activities appears, stop.
3. Commit with a clear message ending in the Co-Authored-By line, then `git push origin main`. Fast-forward only, never force.

## Claude artifact (slug e87768a5-d9a0-4c3c-8291-04eac5319cbd)

The artifact has the same file paths as this folder. It gets the app pages and what they load:
`index.html`, `activities.html`, `records.html`, `plan.html`, `library.html`, `settings.html`, `css/`, `js/`, `data/` (without `sample/`), `assets/`.
It does not get `design-explorations/`, `tools/`, `docs/` or `README.md`.

1. `get_artifact` for the live version, `list_files` for hashes. Compare with the local files to see what changed.
2. Run the empty-data test (`NO_SAMPLE=1`), desktop and 375px, console clean.
3. `publish_files` (patch mode, `base_version` = live version; leave out `shared_live` while the artifact's read mode is "owner") with the changed files. Prefer it to `edit_version`, which rewrites `<title>`.
4. `list_files` again and compare each sha256 with the local file (`sha256sum`). Say "updated the artifact".

### First update after the Dec 2026 restructure

The artifact still has the old layout. Upload every file above in one `publish_files` call and put the old paths in `remove`:
`shared/` (every file in it), `designs.html`, `design-a-overview.html`, `design-b-calendar.html`, `design-c-sport-focus.html`.
The sample-or-empty differences in `shell.js`, `app.css`, `plan.html` and `settings.html` are now handled inside those files, so local and artifact versions are the same.
`plan.html` and `settings.html` were never tested inside the artifact frame after earlier local changes; open both there once after publishing.
