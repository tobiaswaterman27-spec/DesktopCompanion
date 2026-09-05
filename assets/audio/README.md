# Prick's voice

Two folders. Drop audio files in, that's it.

| Folder | What goes in it |
|---|---|
| `noises/` | Short reaction noises — screams, grunts, "oof", "owww", "aaargh". Played when you click him, grab him, shake him, fling him, and when he hits a wall or the floor. While you keep shaking or flinging him, a new one starts the moment the last finishes, so he yells for the whole time you keep it up. |
| `lines/` | Short spoken insults and remarks. Played after a reaction has settled, when he storms off, and occasionally while he's just standing about. Also doubles as his **instant placeholder bank** for live generation — see below. |

**Filenames do not matter.** He reads whatever is in the folder, in any order, and
works through every clip before repeating any of them. Add ten files or two hundred —
no code to change, no list to update.

Accepted: `.mp3` `.wav` `.ogg` `.m4a` `.webm` `.flac` `.aac` `.opus`

Empty folders are fine — he just stays silent.

Mute him any time from the tray icon.

## Generating `noises/` with OpenAI

`tools/generate-voice-openai.js` fills `noises/` for you — oofs, ows, grunts,
groans and screams of varying length, spoken by OpenAI's highest-pitch male
voice and pitched up further so he sounds properly unhinged. Run it on your
own machine, never here:

```bash
export OPENAI_API_KEY=sk-...
node tools/generate-voice-openai.js
unset OPENAI_API_KEY
```

Needs `ffmpeg` on PATH. The key is read from your shell environment only —
it's never written to a file and never committed. Once the files land in
`noises/`, commit and push them like any other change.

## Generating `lines/` with OpenAI

`tools/generate-lines-openai.js` does the same thing for `lines/` — 80 short,
sweary insults, same voice, pitched up a bit less so they stay intelligible
as speech instead of pure noise:

```bash
export OPENAI_API_KEY=sk-...
node tools/generate-lines-openai.js
unset OPENAI_API_KEY
```

Same rules: needs `ffmpeg`, key never touches a file, commit the results
into `lines/` once they're generated.

## Live lines (while the app is running)

Screams never need thought — they just play from `noises/`. Lines are different:
Prick can ask OpenAI **live, while he's running**, for a real line written for
whatever's actually happening.

Here's the sequence, every time he's about to insult you:

1. He plays a random file from `lines/` **immediately** — no delay, no dead air.
2. In the background, the app sends OpenAI a short description of the situation
   (you clicked him, grabbed him, flung him, he's storming off, or he's just
   bored) and asks for one short sweary line, then converts it to speech.
3. A few seconds later, if that comes back **and the situation still fits** —
   you haven't done something else in the meantime, he isn't mid a new
   activity — he plays it as a bonus follow-up. If the moment has passed, it's
   thrown away silently. You never hear a reply that's arrived too late or
   doesn't match what's going on anymore.

To turn this on, set your key **before launching the app** (not baked into
any file, not committed — just your shell for that session):

```bash
export OPENAI_API_KEY=sk-...
npm start
```

**No key set → nothing breaks.** The app just never asks, and `lines/`
placeholders are all you get — check the terminal on launch, it tells you
which mode you're in:

```
[prick] OPENAI_API_KEY set — live lines are on
[prick] no OPENAI_API_KEY — using placeholder lines only
```

This means **the key only needs to exist on your machine, only while the app
is running.** Nothing about it is ever written to disk or committed —
generated audio lands in your OS temp folder and is deleted automatically
after 30 seconds.
