# CLAUDE.md

Tip Tracker: a single-user site for logging daily tips and commission, used mostly on a phone. Vanilla HTML/CSS/JS, one Cloudflare Worker, and a D1 (SQLite) database. No framework, front-end build step, or tests.

## Status

Live on Cloudflare since December 2026, for use from January 1, 2027. The old InfinityFree site and its data are not needed. Possible next features are in `ROADMAP.md`; do not start one unless asked.

## Layout

- `public/` is the live front end. Every file in it is publicly served, so never put secrets or exports there.
- `src/worker.js` handles every request: HTTPS redirect, API, and static files. `wrangler.jsonc` holds the Cloudflare config.
- `FinalFiles/` is the previous PHP/MySQL API and `OldFiles/` is the v1.0 mockup. Both are reference only.

## Commands

- Run: `npm run dev` (needs `.dev.vars` with a `PIN`, and `schema.sql` applied with `npx wrangler d1 execute tip-tracker --local --file=schema.sql`)
- Check: `node --check public/app.js` and `npx wrangler deploy --dry-run`
- Deploy: a push to `main` updates the live site through Workers Builds. `npm run deploy` deploys the working folder directly.
- Back up: `npm run backup` saves the live data to a dated, git-ignored `.sql` file.
- `--remote` on a `wrangler d1` command acts on the real data. Run a backup before changing it.

## Secrets

The live PIN is a Cloudflare secret named `PIN`; the local one is in `.dev.vars`. `FinalFiles/config.php` holds the old host's credentials. These files and database exports (`*.sql` except `schema.sql`) are git-ignored: never commit them or print their values.

## How it works

- All requests are `POST /api` with a JSON body of `{action, pin, ...}`. Actions are `list`, `save`, and `delete`. Errors return `{error}` with an HTTP status.
- The Worker runs before static files (`run_worker_first`) so it can redirect `http://` to `https://`, except on localhost. It then serves `public/` through the `ASSETS` binding.
- For `/api`, the Worker applies the per-IP rate limit, then checks the PIN on every request. On a 401, `api()` in `app.js` prompts for the PIN, stores it in localStorage as `tt-pin`, and retries.
- The `entries` table has one row per day, keyed by `work_date`. Saving an existing date replaces the whole row.
- `schema.sql` only creates the table. A new column also needs an `ALTER TABLE` run against the live database, before pushing code that uses the column.
- `app.js` loads every entry once, then computes weekly and yearly totals in the browser. It calls `load()` again after each save or delete.
- `syncForm()` keeps the form matched to the chosen date: a saved day always shows its saved amounts, because saving replaces the whole row. Call it after changing the date or `entries`.
- "Tips" means Venmo plus cash. Commission is always reported separately.

## Gotchas

- Build date strings with `iso()`, not `toISOString()`, which converts to UTC and can shift the day. Parse them with `new Date(date + "T00:00:00")`.
- Weeks run Monday to Sunday (`startOfWeek`).
- The column is `commission` in the database and API but `comm` in `app.js` entries. `load()` does the mapping.
- `render()` builds rows with `innerHTML`. Escape any free-text field, such as notes, before adding it there.
- The end of `style.css` overrides earlier `.site-header`, `.tab`, and `.btn` rules. Check both places when changing them.
- Keep inputs at `font-size: 16px` or larger, or iOS Safari zooms in on focus. The `input[type="date"]` rules are also iOS fixes.
- Use prepared statements with `.bind()` for any query that takes input.
