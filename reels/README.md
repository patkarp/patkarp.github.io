# Reels: animated Instagram videos from a script

One command turns a short JSON script into a 9:16 (1080x1920) MP4 with an AI
voiceover, animated text-and-diagram scenes, word-by-word captions and a
progress bar. No manual editing.

```
topics/<slug>/script.json  ->  pipeline/synth.py (AI voice + timings)  ->  Remotion  ->  out/<slug>.mp4
```

## Setup (once)

```bash
cd reels && ./setup.sh
```

Needs Node 18+, Python 3.10+ and ffmpeg. Remotion downloads its own headless
Chrome on first render; if that host is blocked, point `BROWSER` at any
Chrome/Chromium binary.

## Make the next reel

1. Ask Claude in the Knowledge AI project: *"Write a reel script.json for
   <topic>, about 60 seconds, using the visual types in reels/README.md."*
   Or copy `topics/copilot-projects-vs-chat/script.json` and edit it.
2. Save it as `topics/<new-slug>/script.json`.
3. Run `./make.sh <new-slug>` and grab `out/<new-slug>.mp4`.
4. Optional: `npm run studio` to preview and scrub in the browser before rendering.

Keep each scene's `say` to 1-3 short sentences; ~150 spoken words is about 60 seconds.

## script.json

```jsonc
{
  "title": "Why Copilot and Claude Projects beat plain chat",
  "voice": { "provider": "kokoro", "voice": "am_michael", "speed": 1.08 },
  "theme": { "accent": "#7c5cff", "accent2": "#22d3ee" },
  "footer": "SHIP WITH AI",
  "scenes": [ { "say": "Narration for this scene.", "visual": { "type": "hook", ... } } ]
}
```

Each scene lasts as long as its narration. Visual types:

| type | fields | looks like |
|---|---|---|
| `hook` | `kicker`, `text` (use `\n` for 2 lines) | Big opening line, second line in accent colour |
| `loop` | `title`, `steps[]`, `note` | Steps circling a spinning loop (a painful cycle) |
| `flow` | `title`, `nodes[]` | Top-to-bottom boxes with arrows; last box highlighted |
| `hub` | `title`, `center`, `items[]`, `note` | Centre circle linked to 3-6 items |
| `compare` | `left`, `right`, `rows[[label, left, right]]` | Two-column ✕ / ✓ table |
| `steps` | `title`, `items[]` | Numbered steps appearing one by one |
| `cta` | `text`, `sub`, `button` | Closing line and pulsing follow button |

New visual types go in `src/visuals.tsx` (add a component and register it in `MAP`).

## Voice

Default is [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), a free
offline TTS model. Change `voice.voice` to try others: `am_michael`,
`am_adam`, `am_eric`, `am_onyx`, `bm_george`, `bm_lewis`, `af_heart`, `af_bella`.

**Switching to your own cloned voice later:** fill in the `clone()` function
in `pipeline/synth.py` (for example an ElevenLabs voice clone API call, or a
local XTTS / F5-TTS model trained on your recordings) so it returns audio
samples for one sentence, then set `"provider": "clone"` in the script (or
`VOICE_PROVIDER=clone ./make.sh <slug>`). Nothing else changes.

## Posting

Upload `out/<slug>.mp4` as a Reel. Keep scripts anonymous: brand as Ship With AI, no real name, employer or personal site. Add "Voiceover: AI" in the caption and
keep Instagram's AI label on.
