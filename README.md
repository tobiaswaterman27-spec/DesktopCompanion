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

**1500 spoken lines and 500 exclamations**, written by hand, voiced with OpenAI TTS (voice
"ash") and pitched up so he sounds like a furious little thing. His mouth moves in time with
the audio, and he never moves it when he isn't actually saying something.

**The audio is generated once and bundled with the app**, so anyone who downloads Prick gets
the full voice with **no API key, no account, no internet and no cost**. Only whoever builds
it needs a key, once.

### Generating the audio (one-off)

**With your own ElevenLabs voice** (voice named `prickly cactus`, found automatically):
1. Put your ElevenLabs key in **`elevenlabs-key.txt`** (gitignored).
2. Check the cost first, generating nothing:
   ```
   node tools/generate-voice-elevenlabs.js --dry
   ```
3. Generate:
   ```
   node tools/generate-voice-elevenlabs.js
   ```
   ElevenLabs bills roughly 1 credit per character and the bank is ~51,000 characters, which
   is more than a free month's allowance. Work through it in batches with `--limit`:
   ```
   node tools/generate-voice-elevenlabs.js --limit 9000
   ```
   Run that again whenever your allowance resets — it always resumes where it stopped.

**Or with OpenAI** (preset voice `ash`):
1. Put your OpenAI key in **`openai-key.txt`** (gitignored) or set `OPENAI_API_KEY`.
2. Run it:
   ```
   node tools/generate-voice.js
   ```
   ~2000 clips. It is resumable — stop and restart any time, it skips what is done and
   retries what failed.
3. Commit the `assets/voice/` folder it writes and the voice ships with the app.

Until you run it he still works, he just stays quiet.

### The lines
Plain text, one per line, in `lines/`. Edit freely, then re-run the generator — existing
clips are skipped so only new lines cost anything.

| File | When |
|---|---|
| `clicked.txt` | you poked him |
| `grabbed.txt` | you picked him up |
| `shaken.txt` | after you stop shaking him about |
| `flung.txt` | thrown across the screen |
| `landed.txt` | dragging himself upright |
| `stormoff.txt` | walking off in a huff |
| `idle.txt` | muttering to himself |
| `ignored.txt` | left alone too long |
| `edge.txt` | reached the screen edge |
| `screams.txt` | continuous screaming while flung or shaken |
| `impacts.txt` | the "oof" when he hits a wall or the floor |
| `barks.txt` | short angry shouts |

He never plays the same line twice in a row.

**Writing more:** never use ALL CAPS — text-to-speech spells capitals out letter by letter,
so `AAARGH` becomes "ay ay ay". Write sounds phonetically instead: `Aaargh!`, `Oww!`, `Oof!`.

### Tweaking him
| What | Where |
|---|---|
| Pitch (default +11 semitones, roughly double) | `PITCH_SEMITONES` in `renderer/index.html` |
| Pitch-only vs chipmunk (speeds up too) | `KEEP_TIMING` in `renderer/index.html` |
| Quiet gap between lines | `VOICE_GAP_MS` in `renderer/index.html` |
| Voice and how it is performed | `VOICE` / `DELIVERY` in `tools/generate-voice.js` |

**Mute** him any time from the tray icon.
