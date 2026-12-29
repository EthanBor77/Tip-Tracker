# Tip Tracker

A small, mobile-friendly website for logging daily tips and commission and seeing how they add up over the year. I built it for my sister-in-law.

## Features

- Log Venmo tips, cash tips, and commission for each day
- Edit or delete any saved day
- Browse a week at a time, Monday to Sunday, with weekly totals
- See all-time totals, or pick a year, for tips and commission
- PIN protected; each device remembers the PIN after it is entered once

## Built with

Plain HTML, CSS, and JavaScript, with a single PHP file that talks to MySQL. There are no dependencies and no build step.

## Project structure

```
FinalFiles/              The current site
  index.html             Page markup for both views
  style.css              Styles
  app.js                 Front-end logic
  api.php                JSON API and database access
  config.example.php     Template for config.php
OldFiles/                Version 1.0, a static mockup kept for reference
```

## Setup

You need PHP 7.4 or newer with the `pdo_mysql` extension, and a MySQL or MariaDB database.

1. Create an empty database. The site creates its table on first use.
2. Copy the config template:

   ```bash
   cp FinalFiles/config.example.php FinalFiles/config.php
   ```

3. Fill in the database details in `config.php` and choose a PIN. This file is git-ignored, so keep it out of commits.

### Run locally

```bash
php -S localhost:8000 -t FinalFiles
```

Open <http://localhost:8000> and enter your PIN. Use a local database here: free hosts such as InfinityFree generally block outside connections to theirs.

### Deploy to InfinityFree

1. Create a database under **Control Panel > MySQL Databases**, and put its details in `config.php`. The host is not `localhost`.
2. Upload `index.html`, `style.css`, `app.js`, `api.php`, and `config.php` from `FinalFiles/` to the site's `htdocs` folder.
3. Open the site over HTTPS and enter the PIN.

## Security

The shared PIN is the only access control. There are no user accounts and no limit on PIN attempts, so choose a long, hard-to-guess PIN. The PIN is saved in the browser's local storage on each device.

## Author

Ethan Borror
