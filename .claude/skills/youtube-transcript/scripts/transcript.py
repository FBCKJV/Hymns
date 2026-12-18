#!/usr/bin/env python3
"""Get a YouTube video's transcript (and description) as clean Markdown.

Free, no API key: uses yt-dlp (https://github.com/yt-dlp/yt-dlp) to read the
video's own captions. One request to YouTube for the video page, one for the
caption file. Nothing is downloaded but text.

    python transcript.py URL [--lang en] [--timestamps] [--no-description]
                             [--out FILE] [--cookies-from-browser BROWSER]

Exit codes: 0 ok, 1 usage or setup problem, 2 YouTube refused, 3 no captions.
"""
import argparse
import json
import re
import sys

try:
    import yt_dlp
except ImportError:
    sys.exit("yt-dlp is not installed. Install it once with:  python -m pip install -U yt-dlp")

PARAGRAPH_SECONDS = 30  # start a new paragraph (and timestamp) about every 30 s
DROP = re.compile(r"^\[(music|applause|laughter|silence)\]$", re.I)


def clock(ms):
    s = int(ms // 1000)
    h, m, s = s // 3600, s // 60 % 60, s % 60
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m}:{s:02d}"


def pick_track(info, lang):
    """Prefer captions a person wrote; fall back to YouTube's automatic ones.
    For automatic captions take the original-language track, not a machine
    translation (yt-dlp lists ~100 translated tracks)."""
    def match(tracks, wanted):
        for key in wanted:
            if key in tracks and any(f.get("ext") == "json3" for f in tracks[key]):
                return key
        return None

    manual = info.get("subtitles") or {}
    key = match(manual, [lang] + sorted(k for k in manual if k.startswith(lang + "-")))
    if key:
        return manual[key], key, "written by the uploader"
    auto = info.get("automatic_captions") or {}
    key = match(auto, [f"{lang}-orig", lang])
    if key:
        return auto[key], key, "automatic (YouTube speech recognition; expect errors in names and numbers)"
    return None, None, None


def parse_json3(raw):
    """Return [(start_ms, text)] from YouTube's json3 caption format."""
    out = []
    for ev in json.loads(raw).get("events", []):
        text = "".join(seg.get("utf8", "") for seg in ev.get("segs") or [])
        text = " ".join(text.split())
        if text and not DROP.match(text):
            out.append((ev.get("tStartMs", 0), text))
    return out


def paragraphs(lines, timestamps):
    paras, cur, start = [], [], None
    for ms, text in lines:
        if start is None:
            start = ms
        if cur and ms - start >= PARAGRAPH_SECONDS * 1000 and cur[-1][-1:] in ".?!\"'" :
            paras.append((start, " ".join(cur)))
            cur, start = [], ms
        elif cur and ms - start >= PARAGRAPH_SECONDS * 2000:  # no sentence end in sight
            paras.append((start, " ".join(cur)))
            cur, start = [], ms
        cur.append(text)
    if cur:
        paras.append((start, " ".join(cur)))
    return "\n\n".join(f"[{clock(s)}] {t}" if timestamps else t for s, t in paras)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("url", help="YouTube link or 11-character video id")
    ap.add_argument("--lang", default="en", help="caption language code (default en)")
    ap.add_argument("--timestamps", action="store_true", help="mark each paragraph with its start time")
    ap.add_argument("--no-description", action="store_true", help="leave out the video description")
    ap.add_argument("--out", help="write to this file instead of the screen")
    ap.add_argument("--cookies-from-browser", metavar="BROWSER",
                    help="only if YouTube asks to confirm you're not a bot: use your own browser's "
                         "YouTube sign-in (chrome, edge, firefox). Stays on this computer.")
    a = ap.parse_args()

    class Silent:  # errors are reported once, in plain words, below
        def debug(self, msg): pass
        warning = error = debug

    opts = {"quiet": True, "no_warnings": True, "skip_download": True, "noplaylist": True,
            "logger": Silent()}
    if a.cookies_from_browser:
        opts["cookiesfrombrowser"] = (a.cookies_from_browser,)

    with yt_dlp.YoutubeDL(opts) as ydl:
        try:
            info = ydl.extract_info(a.url, download=False)
        except yt_dlp.utils.DownloadError as e:
            msg = str(e)
            if "not a bot" in msg or "Sign in" in msg:
                sys.stderr.write(
                    "YouTube refused: it wants to confirm this computer isn't a bot.\n"
                    "This happens mostly on cloud servers. Don't retry in a loop. Either run this on "
                    "your own PC, or add --cookies-from-browser edge (or chrome/firefox) so it uses "
                    "your own YouTube sign-in.\n")
                sys.exit(2)
            sys.exit(f"YouTube refused: {msg}")
        if info.get("_type") == "playlist":
            sys.exit("That's a playlist or channel link. Give one video link; this tool fetches one video at a time.")

        formats, key, kind = pick_track(info, a.lang)
        if not formats:
            have = sorted((info.get("subtitles") or {}).keys())
            sys.stderr.write(f"No '{a.lang}' captions on this video"
                             + (f" (it has: {', '.join(have)}; try --lang)" if have else "") + ".\n"
                             "Videos without captions need speech-to-text, which this tool doesn't do.\n")
            sys.exit(3)
        url = next(f["url"] for f in formats if f.get("ext") == "json3")
        lines = parse_json3(ydl.urlopen(url).read().decode("utf-8"))

    date = info.get("upload_date") or ""
    if len(date) == 8:
        date = f"{date[:4]}-{date[4:6]}-{date[6:]}"
    head = [f"# {info.get('title', 'Untitled')}", "",
            f"- Channel: {info.get('channel') or info.get('uploader') or 'unknown'}",
            f"- Published: {date or 'unknown'}",
            f"- Length: {clock((info.get('duration') or 0) * 1000)}",
            f"- Link: {info.get('webpage_url') or a.url}",
            f"- Captions: {key}, {kind}", ""]
    if not a.no_description and info.get("description"):
        head += ["## Description", "", info["description"].strip(), ""]
    text = "\n".join(head + ["## Transcript", "", paragraphs(lines, a.timestamps), ""])

    if a.out:
        with open(a.out, "w", encoding="utf-8") as f:
            f.write(text)
        print(f"Wrote {a.out} ({len(lines)} caption lines)")
    else:
        sys.stdout.reconfigure(encoding="utf-8")
        print(text)


if __name__ == "__main__":
    main()
