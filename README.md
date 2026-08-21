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

Prick speaks using your own OpenAI account. He improvises his lines — nothing is pre-written —
and the audio is pitched up 50% so he sounds like a small furious thing.

### Setting it up
1. Rename **`openai-key.example.txt`** to **`openai-key.txt`**.
2. Replace its contents with your OpenAI API key — nothing else, just the key.
   Get one at https://platform.openai.com/api-keys
3. Start him up. The tray menu will say **Voice: on (ash)**.

`openai-key.txt` is gitignored, so your key stays on your machine and can't be
committed by accident. You can use the `OPENAI_API_KEY` environment variable instead
if you prefer. Everyone runs Prick on their own key and pays only for their own usage.

> **Never put a key inside the code.** Anything shipped to someone's computer can be
> read by them, so there is no safe way to bundle a working key into an app.

**No key?** He still works perfectly — he just shouts wordlessly instead of speaking.

### How it avoids the delay
Writing a line and generating speech takes a couple of seconds, which would ruin the timing.
So he thinks ahead: a few lines for each situation are brewed quietly in the background and
kept warm. Poke him and he fires one back instantly, then quietly brews a replacement.

He has separate lines for being clicked, picked up, shaken about, flung, landing,
storming off, and being left alone.

### Tweaking him
| What | Where |
|---|---|
| Pitch (default +7 semitones = 50% higher) | `PITCH_SEMITONES` in `renderer/index.html` |
| Pitch-only vs speeds-up-too | `KEEP_TIMING` in `renderer/index.html` |
| Quiet gap between lines | `VOICE_GAP_MS` in `renderer/index.html` |
| His personality / how rude he is | `PERSONA` in `voice.js` |
| Voice and delivery | `VOICE` / `DELIVERY` in `voice.js` |

**Mute** him any time from the tray icon.

### Cost
Every line costs a small amount of your OpenAI credit, since he writes and speaks each one
fresh. There is a cooldown between lines so he isn't constantly nattering, and muting him
stops all spending.
