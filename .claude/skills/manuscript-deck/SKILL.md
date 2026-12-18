---
name: manuscript-deck
description: Build Chris's stand-alone illuminated-manuscript-style interactive HTML teaching decks (Sunday school, Wednesday series, new-believer course) delivered as a single .html file. Not for decks that go into the JagsHouseofWews repo, which have their own builder.
---

# Illuminated-manuscript teaching deck

**First, where is this deck going?**
- **Into JagsHouseofWews** (the lessons on fbckjv.app/JagsHouseofWews, any series kept there): don't use this skill. Follow that repo's CLAUDE.md: write `lessons/src/<id>.deck`, build with `tools/build_deck.py` and its template, check with `tools/check_decks.js`. Never hand-write lesson HTML there.
- **A stand-alone deck** (a one-off lesson, a deck Chris will present or send as a file): use this skill.

## Output
- **One self-contained `.html` file** per lesson, delivered as a downloadable file. No hosted link, no external JS libraries. Google Fonts via `<link>` is the only network dependency.
- One lesson per file. When standardizing an old series (e.g. Romans), redo each hand-made file as its own deck. Never merge several lessons into one.
- If a print version is requested, add a `@media print` stylesheet (pamphlet layout, modals expanded inline, no nav chrome) rather than a separate document.

## Look
- Palette: ink-black background, gold for headings and rules, crimson for accents and key words, parchment-toned text.
- Fonts: **Cinzel** for titles and section heads; **Cormorant Garamond** for body and verse text.
- Illuminated drop cap on each section's opening paragraph. Thin gold rules and corner ornaments built in CSS/SVG, not images.
- Readable when projected: body text never below ~22px at 1080p, high contrast.

## Structure (default seven sections)
1. Title / opening verse
2. Context: setting, who is speaking, to whom
3–6. Main teaching points, each anchored to KJV verses
7. Application and closing verse
Adjust the count only when Chris asks.

## Interactions
- **Tap-to-reveal verse modals.** Verse references are buttons; tapping opens a modal with the full KJV text. Close with ✕, backdrop tap, or Esc.
- **Cross-reference cards**: a grid of references that each open a verse modal.
- Keyboard (← → Space) and swipe navigation, a progress indicator, and a fullscreen toggle.
- Works offline once opened.

## Content rules
- KJV only, verbatim. If a verse's exact text isn't available in the source material, flag it for Chris instead of quoting from memory.
- Argue from the KJV text alone. Don't appeal to the Septuagint, other translations, church fathers, or tradition, except to show the error of those who rely on them.
- When presenting an opposing view (e.g. a proof-text chart), state it fairly and accurately, then answer it from the text.

## Before building
Ask, in one round, only what's missing: passage, series/session number, audience (adults, youth, new believers), and time slot (e.g. 30–35 min).
