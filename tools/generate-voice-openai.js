#!/usr/bin/env node
// Generates Prick's noise bank with OpenAI TTS, then pitches every clip up further
// so he sounds like an angry chipmunk instead of a calm narrator.
//
// Run locally, never here:
//   export OPENAI_API_KEY=sk-...
//   node tools/generate-voice-openai.js
//   unset OPENAI_API_KEY
//
// Needs ffmpeg on PATH (sudo apt install ffmpeg / brew install ffmpeg).
// Nothing in this file, or in git, ever holds your key — it's read from the
// environment at run time only.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const KEY = process.env.OPENAI_API_KEY;
if (!KEY) {
  console.error('Set OPENAI_API_KEY in your shell first (not in a file), then run this again.');
  process.exit(1);
}

const VOICE = 'ash';          // highest-pitched male OpenAI voice
const MODEL = 'gpt-4o-mini-tts';
const PITCH_UP = 1.15;        // extra pitch on top of the voice itself — tune to taste

const OUT_DIR = path.join(__dirname, '..', 'assets', 'audio', 'noises');
const RAW_DIR = path.join(OUT_DIR, '_raw');

// Short, medium, long — oofs, ows, grunts, groans, screams. Repeats are fine;
// the same text through TTS never renders identically twice.
const NOISES = [
  'Ow!', 'Oww!', 'Owww!', 'Ow, fuck!',
  'Oof!', 'Oof, Christ.', 'Ugh.', 'Ughhh.', 'Urgh.',
  'Hmph.', 'Tch.', 'Grr.', 'Grrr!', 'Grrrrr.',
  'Argh!', 'Aargh!', 'Aaargh!', 'Aaaargh, fuck off!',
  'Gah!', 'Gah, dammit!', 'Bloody hell!', 'Oh, piss off!',
  'AAAH!', 'AAAAH!', 'AAAAAH!', 'AAAAAAH, put me down!',
  'AAAAAAAAAH!', 'AAAAAAAAAAAH! GET OFF ME!',
  'Nngh!', 'Nnngh, watch it!', 'Oi!', 'Oi, careful!',
  'Ha!', 'Pfft.', 'Tsk.', 'Ergh.', 'Mmph.',
  'Wheee— no, fuck, put me down!',
  'You absolute prick!', 'Watch it, dickhead!',
  'Careful, you muppet!', 'That bloody hurt!'
];

function pad(n, w) { return String(n).padStart(w, '0'); }

async function ttsToFile(text, rawPath) {
  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, voice: VOICE, input: text, response_format: 'mp3' })
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${await res.text()}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(rawPath, buf);
}

// pitch up without speeding up: raise the sample rate (asetrate), then stretch
// duration back with atempo so pitch rises but length/speed doesn't change
function pitchShift(rawPath, outPath, factor) {
  const asetrate = Math.round(44100 * factor);
  const atempo = (1 / factor).toFixed(4);
  const r = spawnSync('ffmpeg', [
    '-y', '-i', rawPath,
    '-af', `asetrate=${asetrate},aresample=44100,atempo=${atempo}`,
    outPath
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  if (r.status !== 0) throw new Error(`ffmpeg failed on ${rawPath}: ${r.stderr}`);
}

async function main() {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  console.log(`Generating ${NOISES.length} noises with voice "${VOICE}", then pitching up ${PITCH_UP}x...`);
  for (let i = 0; i < NOISES.length; i++) {
    const text = NOISES[i];
    const id = pad(i + 1, 3);
    const raw = path.join(RAW_DIR, `noise_${id}.mp3`);
    const out = path.join(OUT_DIR, `noise_${id}.mp3`);
    process.stdout.write(`  [${id}/${pad(NOISES.length, 3)}] "${text}"... `);
    try {
      await ttsToFile(text, raw);
      pitchShift(raw, out, PITCH_UP);
      console.log('done');
    } catch (err) {
      console.log('FAILED: ' + err.message);
    }
  }
  fs.rmSync(RAW_DIR, { recursive: true, force: true });
  console.log(`\nDone. Files are in ${OUT_DIR}`);
  console.log('Now: git add assets/audio/noises && git commit -m "add noises" && git push');
  console.log('Then: unset OPENAI_API_KEY');
}

main();
