# Where these skills came from

Every third-party skill here was read before it was added (Chris's rule 8): its SKILL.md, scripts, hooks
and network calls. Each is copied **unchanged** from the commit listed, except where "Changed" says otherwise.
To update one, review the new version the same way first, and only from the owner below. Fake copies of
popular skills carrying Windows malware were found on GitHub in Nov 2026, so the owner must match exactly.

| Skill folder | Source (owner/repo @ commit) | License | Notes |
|---|---|---|---|
| fbckjv-pwa, manuscript-deck, apps-script-hub | Chris's claude-kit | — | Ours |
| youtube-transcript | Written Dec 18, 2026 | — | Ours. Uses yt-dlp, free, one video at a time |
| find-skills | vercel-labs/skills (via claude-kit) | MIT | Its text says install with `-y`; rule 8 overrides that |
| hallmark | Nutlope/hallmark @ 04977e1 | MIT | No hooks installed. Paid image step stays off without `TOGETHER_API_KEY` |
| grill-me, grilling | mattpocock/skills @ 61703f8 | MIT | grill-me only hands off to grilling; keep both. Runs only when asked ("grill me") |
| security-audit | cloudflare/security-audit-skill @ ff8913c | MIT | Only internet use: optional dependency check against api.osv.dev (free) |
| systematic-debugging, verification-before-completion | obra/superpowers @ 522986d | MIT | Two skills only, without Superpowers' startup hook (which forces its skills onto every task). Debugging mentions `superpowers:test-driven-development`, which isn't installed; skip that step |
| hyperframes, hyperframes-cli | heygen-com/hyperframes @ 08a9f3f | Apache-2.0 | HTML → MP4 video. Needs Node 22+ and FFmpeg; runs `npx hyperframes`. Usage reporting is off (see settings below). Mentions other HyperFrames skills (media-use, slideshow, registry, figma…) that aren't installed. **Never** use `hyperframes cloud render`, `auth login`, or HeyGen voice/music: they go through HeyGen's account and paid allowances (rule 4) |
| impeccable | pbakaus/impeccable @ e27f603 (`plugin/skills/impeccable`) | Apache-2.0 | **Changed:** added `disable-model-invocation: true`, so it runs only when Chris types `/impeccable` (use it to audit or critique, not to restyle). Plugin hooks not installed. Its checker downloads a compiled engine from the owner's GitHub releases, verified against `scripts/engine-checksums.txt` |

## Privacy settings (`.claude/settings.json`)
Turns off usage reporting for tools these skills run, in every session in this repo:
- `HYPERFRAMES_NO_TELEMETRY=1` and `DO_NOT_TRACK=1`: HyperFrames' CLI sends nothing, including the
  "usage note" its skill asks to send.
- `SUPERPOWERS_DISABLE_TELEMETRY=1`: in case Superpowers' brainstorming page is ever added.

On a computer where skills are installed in `~/.claude/skills/` instead, put the same three lines under
`"env"` in `~/.claude/settings.json`.
