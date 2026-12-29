# Roadmap

Ideas for later, in suggested order. None are started or committed to. Version 3.0 went live on Cloudflare in December 2026, for use from January 1, 2027.

## 1. Hours worked

An optional hours box on the form, with tips per hour in the weekly view and totals. The v1.0 notes in `OldFiles/index.html` also planned an hourly rate and a gross hourly rate.

- Ask first whether she knows her hours each day and would enter them. If not, skip this.
- Days saved before this exists will have no hours. Leave those days out of per-hour figures instead of counting them as zero hours.
- Needs a new nullable column in `schema.sql` and in the live database, plus changes to `list` and `save` in `src/worker.js`.

## 2. Download for taxes

A button that saves the chosen year as a CSV file, with date, Venmo, cash, and commission for each day.

- `app.js` already holds every entry, so this needs no API or database change.

## 3. Monthly totals

A month-by-month table of tips and commission for the year chosen in the Totals card.

- Also front end only.

## 4. Home Screen icon

An icon and app name for when the site is added to a phone's Home Screen.

- Needs icon files and a web app manifest in `public/`, linked from `index.html`.

## Left out on purpose

User accounts, charts, reminders, and offline mode. They add upkeep for a site one person uses to log a few numbers a day. Ask what bothers her after a few weeks of use before adding anything else.
