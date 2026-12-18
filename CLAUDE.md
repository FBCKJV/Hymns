# FBC Hymns & Spiritual Songs

The church's hymn and sung-Psalm player: congregational recordings, the words to follow, offline downloads.
Live at **https://fbckjv.app/Hymns/** (GitHub Pages under the FBCKJV org; `fbckjv.app` is the org's domain).
Companion to the KJV Bible app at fbckjv.app/KJVBible/.

## Rules
- **Words are public domain only** (published before 1928/1929). No modern worship songs or anything still under copyright.
- **Scripture is KJV, verbatim.** Psalm and verse text comes from the Bible app's data, never typed by hand.
- **Song ids never change.** Favorites, History, downloads and shared `?song=` links all point at ids. Add songs; don't renumber or reorder ids.
- Plain words and large targets: many listeners are older. Use the app's own sheets, never `alert()` or `confirm()`.
- Ask before changing the bottom nav or the player controls people use every day.

## How it's put together
- **One file**: `index.html` (~4,800 lines: CSS, HTML and JS). Plus `sw.js`, `manifest.json`, `icons/`, and `tools/check-app.js`.
- **Never read index.html whole.** Find a part by its banner and read only that range:
  ```
  grep -n '^// [A-Z]' index.html      # JS sections: HYMN DATABASE, STATE, DOM REFS, FILTERING, RENDER, PLAYBACK,
                                      # FAVORITES, LYRICS PANEL, TOAST, SHEETS & THE BACK BUTTON, AUDIO EVENTS,
                                      # NAVIGATION & EVENTS, OFFLINE DETECTION, PWA INSTALL PROMPT,
                                      # SERVICE WORKER REGISTRATION, INIT, WORDS & SCRIPTURE
  grep -n '^// ── ' index.html         # sub-sections: PSALM LYRICS, HYMN LYRICS, FULL HYMN LIST, AUTOPLAY,
                                      # DAY / NIGHT MODE, STABLE IDS, DYNAMIC SUNG PSALMS LOADER, YOUTUBE PANEL
  ```
- **The hymn list**: `HYMNS` (under FULL HYMN LIST) and `HYMN_LYRICS`. Psalm words are the Scottish Metrical Psalter (1650).
- **Audio sources** (constants at the top of HYMN DATABASE): `OBC` (Olmstead), `TGM` (Telegram uploads) and `PSU` (sung Psalms) stream from **audio.fbckjv.app** (Cloudflare R2). `SCM`, `BBC` and `ARC` stream from outside public archives. Audio is never committed to the repo.
- **Live listings**: new Telegram songs and sung Psalms are discovered at run time from **telegram-list.fbckjv.app** (a Cloudflare Worker that lists the R2 bucket; `TG_LIST_URL`, `PS_LIST_URL`), cached 5 minutes.
- **Stable ids for listed songs**: `fileSongId()` hashes the file name, so uploads never shift ids. `LEGACY_IDS` and `migrateLegacyIds()` move old positional ids (`tgnew9000`…) forward once per device. Keep this working.

## Links with the Bible app (both directions)
- This app reads **`https://fbckjv.app/KJVBible/hymns.json`** (proofread words + the Scriptures behind each hymn) and **`bible/Psalms.json`**. If the Bible app changes those formats, this app breaks.
- `kjvLink()` sends 📖 buttons to `fbckjv.app/KJVBible/#Book+ch:v`.
- The Bible app opens this one with **`?song=<id>`** and **`?psalm=<n>`** (handled near the end of INIT). Those links are public; keep them working.
- The Bible app's `tools/build-hymn-recordings.js` reads **this repo's `index.html`** (a Hymns checkout beside the KJVBible one) to see which hymns have recordings. Changing the shape of `HYMNS` can break that script.

## Storage
`localStorage` keys start with `sh_`: `sh_favs`, `sh_history_v1`, `sh_last`, `sh_theme`, `sh_autoplay`, `sh_shuffle`, `sh_downloads_v1`, `sh_tg_dynamic_v1`, `sh_psalms_dynamic_v1`, `sh_ids_v2_*`, `sh_install_dismissed`. Never change a stored format an older copy can't read; add a new key and migrate.

## Service worker and releases
- `sw.js` `CACHE_NAME = 'ifb-hymns-vNN'`. **Raise NN on every deploy.** The app reads the version from the cache name.
- Offline downloads live in a separate cache, **`ifb-hymns-downloads-v1`**, which activate deliberately keeps. **Never rename it or let activate delete it**, or everyone loses their downloaded songs.
- The shell paths in `sw.js` are hard-coded to `/Hymns/`. Moving the app (e.g. to a `hymns.fbckjv.app` subdomain) means changing them and the manifest's `id`, `start_url` and `scope`.
- Network-first for the app's own files; cross-origin audio is not cached by the worker (downloads go through the Cache API in the page).

## Before every push
1. `node tools/check-app.js` (needs Playwright + Chromium). All ✓.
2. Raise `CACHE_NAME`.
3. Try it on a phone-sized screen in day and night mode.
4. If you touched `HYMNS`, ids, `?song=`/`?psalm=`, or what's read from the Bible app: check the Bible app's side too.

## Chris's standing rules
1. **Never make me splice code.** In Claude Code, edit the files in place yourself. When I have to paste code somewhere by hand (the Apps Script editor, a chat answer), give me the complete updated file. No snippets, no "find X and replace with Y". Hand-splicing causes syntax errors.
2. **HTML lessons and decks are delivered as a single downloadable `.html` file**, not a hosted link.
3. **KJV only.** Scripture text is always the King James Version, verbatim. Never paraphrase it, modernize it, or substitute another translation, and never "correct" its spelling or archaic forms.
4. **No paid services or subscriptions** unless I ask for them. Prefer free tiers: GitHub Pages, Firebase free tier, Cloudflare R2, Google Apps Script.
5. **Ask before anything destructive or public**: force pushes, deleting files or branches, overwriting a Firebase database, or changing a live domain.
6. **Smallest change that fully solves it.** Don't refactor, rename, or restyle code I didn't ask about.
7. **Never commit secrets.** API keys, service-account JSON, and tokens go in local, untracked config.
8. **Ask before installing any skill or plugin.** When find-skills (or anything else) turns up a skill, show me its source, install count, and what its SKILL.md and any scripts do, then wait for my yes. Never install with `-y` on your own.
