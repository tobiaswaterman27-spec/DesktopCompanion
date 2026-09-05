# Prick's voice

Two folders. Drop audio files in, that's it.

| Folder | What goes in it |
|---|---|
| `noises/` | Short reaction noises — screams, grunts, "oof", "owww", "aaargh". Played when you click him, grab him, shake him, fling him, and when he hits a wall or the floor. While you keep shaking or flinging him, a new one starts the moment the last finishes, so he yells for the whole time you keep it up. |
| `lines/` | Short spoken insults and remarks. Played after a reaction has settled, when he storms off, and occasionally while he's just standing about. |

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
