# Tip Tracker

A small, mobile-friendly website for logging daily tips and commission and seeing how they add up over the year. I built it for my sister-in-law.

## Features

- Log Venmo tips, cash tips, and commission for each day
- Edit or delete any saved day
- Browse a week at a time, Monday to Sunday, with weekly totals
- See all-time totals, or pick a year, for tips and commission
- PIN protected; each device remembers the PIN after it is entered once

## Built with

Plain HTML, CSS, and JavaScript, with a small [Cloudflare Worker](https://developers.cloudflare.com/workers/) for the API and a [D1](https://developers.cloudflare.com/d1/) (SQLite) database. There is no front-end build step.

## Project structure

```
public/            The site itself; everything here is publicly served
  index.html       Page markup for both views
  style.css        Styles
  app.js           Front-end logic
src/worker.js      JSON API and database access
schema.sql         Database table
wrangler.jsonc     Cloudflare configuration
ROADMAP.md         Ideas for later
FinalFiles/        Previous PHP and MySQL API, kept for reference
OldFiles/          Version 1.0, a static mockup kept for reference
```

## Run locally

You need Node.js 22 or newer.

```bash
npm install
cp .dev.vars.example .dev.vars     # then choose a local PIN in .dev.vars
npx wrangler d1 execute tip-tracker --local --file=schema.sql
npm run dev
```

Open the address it prints. Local data is separate from the live database.

## Deploy to Cloudflare

1. Sign in and create the database:

   ```bash
   npx wrangler login
   npx wrangler d1 create tip-tracker
   ```

2. Put the printed `database_id` in `wrangler.jsonc`.
3. Create the table, deploy, and set the PIN:

   ```bash
   npx wrangler d1 execute tip-tracker --remote --file=schema.sql
   npm run deploy
   npx wrangler secret put PIN
   ```

The live site is connected to this repository, so every push to `main` deploys it. For a new copy, set that up in the Worker's **Settings > Builds**.

### Back up the data

```bash
npm run backup
```

This saves a dated file such as `backup-2027-01-31.sql` in the project folder. It is short for `npx wrangler d1 export tip-tracker --remote --output=backup.sql`.

SQL exports are git-ignored because they contain real income data.

## Security

The shared PIN is the only access control, so choose a long, hard-to-guess one. Requests are limited per IP address to slow down guessing. Plain `http://` requests are redirected to `https://`. The PIN is stored as a Cloudflare secret, and in the browser's local storage on each device.

## Roadmap

See [ROADMAP.md](ROADMAP.md) for features that may be added later.

## Author

Ethan Borror
