---
name: fbckjv-pwa
description: Conventions shared by Chris's FBCKJV ministry PWAs (KJV Bible, Hymns, Prayer Chain, Soul Winner, Jag's House of Wews studies). Use when creating, changing, or debugging any of these apps, their service workers, offline behavior, audio, or Firebase sync, or when starting a new ministry app.
---

# FBCKJV ministry PWA conventions

**Each repo's own CLAUDE.md wins.** The KJVBible repo in particular has detailed rules (release versions, Back behavior, merge stores, check script). Read it first. This skill covers what the apps share and what a new app should start from.

## Content rules (non-negotiable)
- Scripture is KJV, verbatim. Never paraphrase, modernize, or "fix" archaic spelling. Take text from the app's own `bible/` data, never from memory.
- No commentary, study notes, or footnotes are put into the Scripture text or the reader. Reference tools (Strong's, Webster 1828, Treasury, Nave's) and people's own notes and studies live beside the text, in their own folds and pages.
- Teaching content argues from the KJV text alone.
- Hymn words must be public domain (published before 1928).

## Architecture
- Single-file `index.html` (inline CSS/JS) plus `manifest.json`, `sw.js`, icons, and data files, unless the repo already does otherwise. Match what's there.
- Vanilla JS. No frameworks or bundlers. External scripts only where already used (Firebase compat, OneSignal).
- GitHub Pages under the FBCKJV org, on fbckjv.app paths and subdomains.
- Large tap targets, plain words, the app's own confirm sheet instead of `confirm()`. Many users are older and not technical.

## Service worker
- Versioned `CACHE_NAME` (e.g. `fbckjv-bible-v64`). **Bump it on every deploy**; old caches with the same prefix are deleted on activate.
- Follow the strategy the repo already uses. The Bible app is network-first and refreshes the cached shell on each page load. Don't switch an app's strategy without asking.
- Never answer a failed script or data request with the HTML shell (it would be run as code).

## Audio
- Audio lives in public Cloudflare R2 buckets, never in the repo.
- Book-length recordings use chapter timestamp tables. Keep the existing format, and never "correct" measured times without re-measuring.
- Media Session API for lock-screen controls.

## Firebase and state
- Firebase web config is public by design; security rules protect the data. Touching the database means checking the rules.
- What people create (highlights, notes, lists, studies, plans, streaks) merges item by item across devices. An older or empty copy must never overwrite newer progress.
- `localStorage` keys are namespaced (`kjv_*`, `sh_*`). Never change a stored format in a way an older app copy can't read; add a new key and migrate.

## Cross-app links
- The apps link to each other (Bible ↔ Hymns via `?song=` and `?psalm=`, shared verse links `#John+3:16`). These are public URLs. Keep them working, and when one app changes its links, check the others.

## Apps that ship a copy for other churches
Prayer and Soul Winner keep a church-neutral `generic/` folder and zip, built by `tools/make_generic.py`. After any change, rebuild them and commit. Our Firebase config, names, logo, address and domain must never end up in `generic/`.

## Before pushing
1. Run the repo's check script if it has one (`node tools/check-app.js` in KJVBible).
2. Bump the version and add a CHANGELOG entry.
3. Look at it on a phone-size screen in every theme.
4. Confirm no secrets are in the commit (API keys belong in GitHub Secrets).
