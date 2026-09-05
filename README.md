# Prick 🌵

A rude potted cactus desktop companion. He floats on your desktop, does his own
thing, and reacts to you — a grumpy little plant with a mouth on him.

## Run it (first time)

You need [Node.js](https://nodejs.org) installed (LTS).

In this folder, run:

```bash
npm install    # one time — downloads Electron
npm start      # launches Prick
```

Prick appears in the bottom-right of your screen.

- **Click him** and he gets angry. Keep clicking and he storms off.
- **Grab and drag him** anywhere — by the body or by an arm, which goes limp and hangs from your cursor.
- **Fling him** and he flies, bounces off the walls, screams the whole way down, then picks himself up and tells you what he thinks of that.
- He walks around the whole screen on his own and watches your cursor.
- **Quit:** the tray icon → *Quit Prick*, or press **Esc** / **Ctrl+Shift+Q** while he's focused.

## Give him a voice

Drop audio files into these two folders and he starts using them straight away:

```
assets/audio/noises/   screams, grunts, "oof", "owww", "aaargh"
assets/audio/lines/    short spoken insults and remarks
```

**Filenames don't matter** — he reads whatever is in the folders and works through
every clip before repeating any of them. Add ten or two hundred; there's nothing to
configure. Empty folders just mean he stays silent. His mouth only moves while a clip
is actually playing. Mute him from the tray icon.

**Optional — live lines while he's running:** set `OPENAI_API_KEY` before
`npm start` and every insult he plays instantly from `lines/` gets followed up
seconds later with a real one, written for whatever just happened, then
thrown away instead of played if the moment's already passed. No key set?
Nothing breaks — he just sticks to the placeholders.

Details in [`assets/audio/README.md`](assets/audio/README.md).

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

Done: transparent always-on-top window, per-pixel click-through, whole-screen roaming
with real edge contact, grab/fling physics, limp-arm dragging, cursor tracking, anger
that builds and boils over, drop-in audio, and live OpenAI-generated lines with
instant placeholder fallback so he's never silent while waiting.

Next: the behaviour Director — longer, varied activities instead of one-off reactions.
