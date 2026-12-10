# Kaizen Kitchen

A personal diet app, installable as a phone app (PWA). It shows the current week of a
12-week plan (one food to drop, one to add), takes quick food-log entries, shows the
week's meal plan with one-tap "Ate it" logging, keeps the grocery list, guesses tags
for each entry, and tallies the week: alcohol-free days, good foods logged, slips on foods
already dropped, and the drop-list foods that keep coming back.

Live at https://christianklepac.github.io/diet-desk/

## How it fits together

- **Database:** the `Diet progress tracker` Google Sheet. Each tab is a table: row 1 is the
  header, records are found by ID (never by row position), dates are `yyyy-mm-dd`, lists are
  comma-separated. The `Key` tab defines every value.
  - `Log` A to K: ID (`L-0001`), date, time, meal, food, portion, tags, planned meal, note,
    source, added. The app adds rows, edits B to I (never H), and clears a deleted row.
  - `Days` A to D: date, weight (lb), energy (1-5), note. One row per day; the app writes it.
  - `Weeks` A to I: ID (`W-01`), starts, drop, drop tags, add, add tags, status, check-in date,
    check-in note. Read only for now.
  - `Tags` A to F: tag, label, kind (`drop`/`add`), week, keywords, description. Read only.
    Keywords drive auto-tagging, so a new keyword here reaches every device on the next sync.
    A drop tag counts as a slip only once its week has started.
  - `Meals` A to H: ID (`M-0001`), date, meal (Breakfast, Lunch, Dinner, Snack, Prep), what,
    status (planned, eaten, skipped, done), log ID, note, source. The app adds rows and writes D
    (what) and E to F (status and the Log row an "Ate it" created).
  - `Groceries` A to J: ID (`G-001`), item, amount (what was bought or is left; no default),
    section, store, status (need = on the list, got = in the cart, have = at home, out = used up),
    staple (yes), added, got, note (e.g. "use sparingly"). The app's Kitchen tab adds rows and
    writes B, C, F, G, I and J. It is both the shopping list and the at-home inventory.
  - `Daily log` and `Summary` are the first tracker, hidden and no longer used.
- **On the device:** the last copy of the sheet, and any changes made offline or signed out.
  Those upload on the next sync.
- **Sign-in:** Google OAuth with the `spreadsheets` scope, by full-page redirect, using the same
  web client as Practice Console and Bronco Forte Desk. The client ID is public by design.
  Tokens last about an hour; the app shows **Connect** when it needs a fresh one.

Built on the pattern in "Spreadsheet-backed PWA: how Bronco Forte Desk is built".

## Files

- `index.html`: the whole app
- `sw.js`: service worker, network-first with a cached copy when offline
- `manifest.webmanifest`, `icons/`: install metadata

Every change bumps `APP_VERSION` in `index.html` and `CACHE` in `sw.js`.
Hosted with GitHub Pages from the `main` branch root.

## Shared sign-in

Practice Console, Band Desk and Diet Desk are all served from christianklepac.github.io and use the
same Google OAuth client, so they share one Google pass in localStorage (`gh.auth`, with
`gh.consented` and `gh.silentAt`). All three request the same scopes (Sheets plus `drive.file`),
so a sign-in in any of them works for the others. When the pass expires, each app first tries a
silent renewal (`prompt=none`) and shows Connect only if Google needs the person. Because the
apps share one origin they also share Cache Storage: each service worker deletes only its own
old caches (`pc-v*`, `bd-v*`, `kk-v*`), and `pc-img` holds Practice Console photos.

## Apps Script backend (no Google sign-in)

`apps-script/kk-backend.gs` is a small web app that reads and writes the tracker sheet as its
owner. When the app has its URL and key (stored on the device as `kk.backend`), every read and
write goes to it (`get`, `put`, `clear`), and the Google sign-in is never used. Without them, the
app falls back to the OAuth sign-in. Set it up once:

1. In the sheet: Extensions → Apps Script. Replace the contents of `Code.gs` with `kk-backend.gs` and save.
2. Pick `setup` in the function list and press Run. Approve the access prompt. Copy the key from the execution log.
3. Deploy → New deployment → type Web app. Execute as: Me. Who has access: Anyone. Deploy and copy the Web app URL.
4. In the app: Connection (at the bottom of any page) → paste the URL and key → Save.

To change the key, run `setup` again and paste the new key into the app. After editing the
script, use Deploy → Manage deployments → Edit → Version: New version, so the URL stays the same.
