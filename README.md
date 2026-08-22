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
