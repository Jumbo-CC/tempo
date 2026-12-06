# timefelt

A mobile-first time tracker designed for the iPhone Home Screen. Built with HTML, CSS, and vanilla JavaScript, with a dark theme throughout.

## Features

- Start, pause, resume, and stop activity tracking.
- Automatically save stopped sessions as **Unknown activity**.
- Name or categorize activities later. Swipe left on a saved activity to reveal Delete; confirm deletion and undo it if needed. Keyboard users can press Left Arrow to reveal Delete or open the activity to edit or delete it.
- View daily and weekly summaries, with paused time excluded and sessions split correctly across midnight.
- Choose Work, Personal, Learning, Exercise, Break, or Food. Existing uncategorized records remain included in totals.
- Save a complete JSON backup and restore missing activities without overwriting existing records or duplicating them.
- Export activities as CSV for spreadsheet use.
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
TZ=America/Los_Angeles node --test core.test.cjs backup.test.cjs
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
- `mobile-v10.js`: UI behavior, local persistence, and reports.
- `mobile-v10.css`: responsive dark theme.
- `core-v4.js`: timer state transitions, migrations, and time allocation.
- `sw.js` and `manifest.webmanifest`: installation and offline app shell.
- `core.test.cjs`: timer, migration, deletion, and calendar checks.

## Product changes

Ask the owner before deciding ambiguous product behavior or workflow changes. Clearly specified requests can be implemented directly.

## Branding updates

The app is now named timefelt. Its storage key, manifest identity, scope, and website address remain unchanged so existing activities remain available. The provided SVG icon is included along with 180, 192, and 512 pixel PNG versions.

## Backup and restore

Open the top-right app information menu. Save backup downloads a versioned JSON file containing saved activities, exact timing spans, categories, notes, deleted activities available for Undo, and any unfinished timer. Keep the file in a private location. CSV exports cannot be restored.

To move to a new Home Screen installation, keep the old app installed, save a backup from it, then choose Restore from backup in the new app. Review the preview and confirm. Verify Activities and Summary before removing the old app.

Restoration adds missing identifiers and preserves existing records, including newer edits and local deletions. Repeating a restore does not create duplicates. A running timer continues from its original timestamp; stop it before backing up if you want a finished record. Conflicting unfinished timers require finishing the current timer before restoring.

Files are validated before any write. Unsupported, malformed, duplicate-ID, invalid-time, and oversized files are rejected. Restoring uses one complete storage write and reports a failure without replacing the in-memory state. Existing storage changes while the preview is open require reviewing a refreshed preview. The local storage key and manifest identity remain unchanged.

Validation: 19 automated tests, plus browser checks for backup download, transfer between separate origins, cancellation, keeping existing activities, restored notes and summaries, reopening, and an iPhone-sized layout. Native iPhone Files behavior still requires device verification.
