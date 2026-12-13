# Craft Commons

Craft Commons is a community website for sharing craft supplies, finding materials, and passing project ideas between makers.

## Features

- Browse and search community supply listings.
- Share supplies and manage your listings.
- Post material requests on the Wanted board and discuss donation, exchange, or purchase offers.
- Publish, browse, and save craft project ideas.
- Manage your account and conversations through the inbox.

## Requirements

- Node.js 22.13 or newer (the server uses the built-in `node:sqlite` module).

There are no external npm packages to install.

## Run locally

From the repository folder, start the server:

```powershell
npm start
```

Open [http://localhost:4173](http://localhost:4173) in your browser. To use a different port, set the `PORT` environment variable before starting the server.

## Project layout

- `server.js` — HTTP server, API routes, and database initialization.
- `craft-commons.sqlite` — local SQLite database.
- `public/` — website pages, stylesheets, scripts, and image assets.

The database schema is initialized when the server starts. Database contents are stored locally in `craft-commons.sqlite`; keep a backup if you need to preserve local accounts and listings.

## Useful command

```powershell
npm run check
```

This checks the server and browser JavaScript files for syntax errors.
