# CLAUDE.md

Tip Tracker: a single-user site for logging daily tips and commission, used mostly on a phone. Vanilla HTML/CSS/JS plus one PHP file and MySQL, hosted on InfinityFree. No framework, package manager, build step, or tests.

## Layout

- `FinalFiles/` is the live site. Make changes here.
- `OldFiles/` is the v1.0 static mockup, kept for reference. Its header comment lists hourly-rate stats that the current version does not have.

## Commands

- Run: `php -S localhost:8000 -t FinalFiles` (needs `FinalFiles/config.php` and a reachable MySQL database)
- Syntax check: `php -l FinalFiles/api.php` and `node --check FinalFiles/app.js`
- Deploy: manual upload of the site files to `htdocs`

## Secrets

`FinalFiles/config.php` holds live database credentials and the PIN. It is git-ignored: never commit it or print its values. When adding a config key, add a placeholder to `config.example.php` too.

## How it works

- All requests are `POST api.php` with a JSON body of `{action, pin, ...}`. Actions are `list`, `save`, and `delete`. Errors return `{error}` with an HTTP status.
- `api.php` checks the PIN on every request before connecting to the database. On a 401, `api()` in `app.js` prompts for the PIN, stores it in localStorage as `tt-pin`, and retries.
- The `entries` table has one row per day, keyed by `work_date`. Saving an existing date replaces the whole row.
- `CREATE TABLE IF NOT EXISTS` runs on every request, but it will not alter an existing table. A new column also needs a manual `ALTER TABLE` on the live database.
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
- Keep PHP compatible with 7.4, and use prepared statements for any query that takes input.
