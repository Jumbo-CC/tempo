# timefelt

A mobile-first time tracker designed for the iPhone Home Screen. Built with HTML, CSS, and vanilla JavaScript, with a dark theme throughout.

## Features

- Start, pause, resume, and stop activity tracking.
- Automatically save stopped sessions as **Unknown activity**.
- Name or categorize activities later. Swipe left on a saved activity to reveal Delete; confirm deletion and undo it if needed. Keyboard users can press Left Arrow to reveal Delete or open the activity to edit or delete it.
- View daily and weekly summaries, with paused time excluded and sessions split correctly across midnight.
- Choose Work, Personal, Learning, Exercise, Break, or Food. Existing uncategorized records remain included in totals.
- Export activities as CSV.
- Install as a standalone Home Screen web app and reopen offline after the initial load.

## Run locally

No build step or npm dependencies are required. From this repository:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory .
```

Open http://127.0.0.1:8000 in your browser.

## Test

The timer and date calculations use Node's built-in test runner. Use Node 18 or newer:

```sh
TZ=America/Los_Angeles node --test core.test.cjs
```

The timezone is required for the daylight-saving assertions. Browser checks should cover start/pause/resume/stop, automatic saving without submitting the form, renaming, cancellation and confirmation of deletion, daily/weekly summaries, and offline reopening.

## Deploy

Serve this repository from the root of an HTTPS origin. The application uses root-relative asset paths, a root-scoped service worker, and a root-scoped web app manifest. Hosting under a subdirectory (including default GitHub project Pages URLs) requires changing those paths and scopes first.

When changing cached assets, use new asset filenames and update the service worker's shell list and cache version together. This prevents installed clients from loading old cached scripts against new HTML.

## Install on iPhone

Open the deployed HTTPS URL in Safari. Choose Share → Add to Home Screen, enable Open as Web App if shown, and tap Add. Open the new Home Screen icon to use the installed app.

## Data storage

Activities and timer state are stored locally on the device in `localStorage`. The timer uses saved timestamps so it resumes accurately when the app is reopened; it does not require a continuously running background process. Data does not sync between devices or browser/installed-app storage contexts. Export activities before clearing website data or switching devices.

## Source layout

- `index.html`: screen markup and dialogs.
- `mobile-v9.js`: UI behavior, local persistence, and reports.
- `mobile-v9.css`: responsive dark theme.
- `core-v4.js`: timer state transitions, migrations, and time allocation.
- `sw.js` and `manifest.webmanifest`: installation and offline app shell.
- `core.test.cjs`: timer, migration, deletion, and calendar checks.

## Product changes

Ask the owner before deciding ambiguous product behavior or workflow changes. Clearly specified requests can be implemented directly.

## Branding updates

The app is now named timefelt. Its storage key, manifest identity, scope, and website address remain unchanged so existing activities remain available. The provided SVG icon is included along with 180, 192, and 512 pixel PNG versions.
