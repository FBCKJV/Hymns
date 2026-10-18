# Sacred Hymnody PWA

Companion app to [fbckjv.app](https://fbckjv.app) — Baptist congregational singing & sung Psalms.

## Deployment (GitHub Pages)

All three files go in the **root** of this repository:

```
index.html      ← main app
sw.js           ← service worker (must be at root, same level as index.html)
manifest.json   ← PWA manifest
```

### GitHub Pages setup

1. Push all three files to `main` branch root
2. In repo Settings → Pages → Source: **Deploy from branch** → `main` / `/ (root)`
3. App will be live at `https://fbckjv.github.io/Hymns/`
4. Optional: add `CNAME` file containing `hymns.fbckjv.app` for custom subdomain

### Custom domain (hymns.fbckjv.app)

Add a `CNAME` file in the repo root containing:
```
hymns.fbckjv.app
```

Then in Cloudflare DNS, add a CNAME record:
- **Name:** `hymns`
- **Target:** `fbckjv.github.io`
- **Proxy:** DNS only (grey cloud) — GitHub Pages requires this

### Audio sources

All audio streams directly from these public archives:
- `baptistarchive.com` — Olmstead Baptist congregational recordings
- `smallchurchmusic.com` — Rev. Clyde McLennan organ/piano recordings  
- `bbc-media-files.s3.amazonaws.com` — Bible Baptist DeLand piano project
- `archive.org` — Internet Archive Baptist music collection
- `thepsalmssung.org` — Scottish Metrical Psalter sung recordings

All are public domain or freely licensed for ministry use.

### Adding a recording from a phone (Admin)

About (ⓘ) → **Admin** at the bottom, or open `…/Hymns/#admin`. Enter the passcode once, choose an mp3, type the title and singer, and tap **Upload**. The song is saved to the `telegram/` folder and shows under IFB Specials, marked new.

Uploads go through the `hymns-upload` Cloudflare Worker in `cloudflare-worker/upload.js`. Its setup steps (R2 binding, passcode secret, allowed origin, address) are at the top of that file. The app sends uploads to `UPLOAD_URL` in `index.html`. Set it to `''` to switch uploads off.

### Checking before a push

```
node tools/check-app.js
```

Checks the script parses, then opens the app in a phone-sized browser (with the song listings and audio faked) and walks the everyday journeys: playing, resuming the last song, Back closing sheets, a song that won't load, removing a download, and Psalms/Specials keeping their ids when new files are uploaded. Needs Playwright (`npm i -g playwright`).
