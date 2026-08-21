# Prick 🌵

A rude potted cactus desktop companion. He floats on your desktop, does his own
thing, and reacts to you — no talking, no AI, just a grumpy little plant.

## Run it (first time)

You need [Node.js](https://nodejs.org) installed (LTS).

In this folder, run:

```bash
npm install    # one time — downloads Electron
npm start      # launches Prick
```

Prick appears in the bottom-right of your screen.

- **Drag him** to move him around the desktop.
- **Quit:** the tray icon (bottom-right of the taskbar) → *Quit Prick*, or press **Esc** / **Ctrl+Shift+Q** while he's focused.

## Build a double-click app

```bash
npm run build         # for your current OS
# or target one specifically:
npm run build:win     # Windows  .exe installer
npm run build:mac     # macOS    .dmg   (must be run on a Mac)
npm run build:linux   # Linux    AppImage
```

Output lands in `dist/`.

## Status

Milestone 1: transparent always-on-top window, Prick alive (autoplay), drag to move.
Next: full-screen roaming, click-through, real mouse/click/idle reactions, and the
behaviour Director.

## Voice

Prick has a bank of **1000 spoken lines and 102 exclamations**, written by hand and
voiced with OpenAI TTS (voice "ash"), pitched up 50% so he sounds like a small furious
thing. His mouth moves in time with the audio.

**The audio is generated once and bundled with the app**, which means anyone who
downloads Prick gets the full voice with **no API key, no account, no internet and no
cost**. Only whoever builds it needs a key, once.

### Generating the audio (one-off)
1. Put your OpenAI key in **`openai-key.txt`** (gitignored) or set `OPENAI_API_KEY`.
2. Run it:
   ```
   node tools/generate-voice.js
   ```
   ~1100 clips, a few minutes, and it's resumable — stop and restart any time and it
   picks up where it left off. Failed clips are retried on the next run.
3. That writes `assets/voice/` plus a manifest. Commit that folder and the voice ships
   with the app.

Until you run it he still works — he just shouts wordlessly.

### The lines
Plain text, one per line, in `lines/`. Edit or add freely, then re-run the generator
(existing clips are skipped, so only new lines cost anything).

| File | What he says |
|---|---|
| `clicked.txt` | you poked him |
| `grabbed.txt` | you picked him up |
| `shaken.txt` | you're shaking him about |
| `flung.txt` | mid-air, screaming |
| `landed.txt` | dragging himself upright |
| `stormoff.txt` | walking off in a huff |
| `idle.txt` | muttering to himself |
| `ignored.txt` | you've left him alone too long |
| `edge.txt` | he's reached the screen edge |
| `lore.txt` | the pot, the desert, Gerald |
| `exclamations.txt` | short barks for impacts and mid-flight |

He never plays the same line twice in a row.

### Tweaking him
| What | Where |
|---|---|
| Pitch (default +7 semitones = 50% higher) | `PITCH_SEMITONES` in `renderer/index.html` |
| Pitch-only vs speeds-up-too | `KEEP_TIMING` in `renderer/index.html` |
| Quiet gap between lines | `VOICE_GAP_MS` in `renderer/index.html` |
| Voice and delivery | `VOICE` / `DELIVERY` in `tools/generate-voice.js` |

**Mute** him any time from the tray icon.
