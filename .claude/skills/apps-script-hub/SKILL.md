---
name: apps-script-hub
description: Pattern for Chris's personal apps that use a Google Apps Script web app as the backend (Sheets/Calendar/Tasks/Gmail as source of truth) with a GitHub Pages PWA front end, as in Lamplight and Lamplight Budget. Use when building or changing that backend, its API, or the front end's calls to it.
---

# Apps Script hub + GitHub Pages front end

## Shape
- **Backend:** an Apps Script project owned by a dedicated hub Google account (e.g. the "Coon Family" Gmail). It's the source of truth for Calendar, Tasks, Gmail labels, and Sheets data.
- **Front end:** a static PWA on GitHub Pages that calls the deployed web app URL with `fetch`.
- **Chris edits Apps Script in the browser editor (script.google.com), not clasp.** Claude Code can't push to Apps Script, so:
  - Keep a copy of every `.gs` / `.html` file in the repo under `apps-script/` as the reference copy.
  - When backend code changes, update that copy **and** tell Chris exactly which file(s) to paste into the editor, giving each one complete, whole-file, never as a fragment.
  - List any new Script Properties, scopes (`appsscript.json`), or triggers he must set by hand.

## Backend conventions
- One `doGet(e)` / `doPost(e)` router that dispatches on an `action` parameter and always returns JSON via `ContentService` with `MimeType.JSON`.
- Response envelope: `{ ok: true, data }` or `{ ok: false, error }`. Never throw raw errors to the client.
- To avoid CORS preflight, the front end POSTs with `Content-Type: text/plain` and a JSON string body; the backend parses `e.postData.contents`.
- A shared secret token in Script Properties, checked on every request. Never hard-code it in the front-end repo; the device stores it locally after a one-time setup screen.
- Cache expensive reads with `CacheService` (calendar windows, weather) and use `LockService` around writes to Sheets.
- Time-driven triggers for scheduled jobs (e.g. payday-morning summary). Document each trigger in the project's CLAUDE.md.

## Deployment (browser editor)
- Deploy → Manage deployments → edit the **existing** web app deployment → Version: *New version* → Deploy. This keeps the same URL. A *new* deployment gets a new URL and breaks every device.
- Settings: *Execute as: Me (hub account)*, *Who has access: Anyone*. Security comes from the token, so treat the URL plus token like a password.
- After pasting, remind Chris to save, run any function that needs new authorization once from the editor, then redeploy.

## Multi-family setup
- Each family gets its own hub account and its own copy of the script and sheet. No shared backend across families.
- The front end is identical for everyone; the backend URL and token are entered on first run.
- Keep features toggleable per family (e.g. chore stars, rewards tab).

## Constraints
- Free only: no paid APIs. Respect Apps Script quotas (UrlFetch, Gmail reads); batch work and back off.
- Verse of the day stays KJV, pulled from the fbckjv.app data.
