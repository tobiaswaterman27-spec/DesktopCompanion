#!/usr/bin/env node
// Generates Prick's noise bank with OpenAI TTS, then pitches every clip up
// slightly so he sounds a bit brighter than a normal voice, without losing
// the words. Text is in caps for more shouty delivery from the TTS engine.
//
// Run locally, never here:
//   export OPENAI_API_KEY=sk-...
//   node tools/generate-voice-openai.js          // generates all of them
//   node tools/generate-voice-openai.js 7        // regenerates only #007
//   unset OPENAI_API_KEY
//
// IMPORTANT: listen to the results yourself. TTS occasionally reads a run of
// repeated letters (like "AAAH") as spelled-out individual letters ("A. A. A.")
// instead of a shout. If one sounds wrong, note its number and re-run with
// that number as an argument to regenerate just that one.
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
const PITCH_UP = 1.05;        // small lift on top of the voice itself — tune to taste

const OUT_DIR = path.join(__dirname, '..', 'assets', 'audio', 'noises');
const RAW_DIR = path.join(OUT_DIR, '_raw');

// Short, medium, long — oofs, ows, grunts, groans, screams. In caps for more
// energy from the TTS engine. Repeats are fine; the same text through TTS
// never renders identically twice.
const NOISES = [
  'OW!', 'OWW!', 'OWWW!', 'OW, FUCK!',
  'OOF!', 'OOF, CHRIST!', 'UGH!', 'UGHHH!', 'URGH!',
  'HMPH!', 'TCH!', 'GRR!', 'GRRR!', 'GRRRRR!',
  'ARGH!', 'AARGH!', 'AAARGH!', 'AAAARGH, FUCK OFF!',
  'GAH!', 'GAH, DAMMIT!', 'BLOODY HELL!', 'OH, PISS OFF!',
  'AAAH!', 'AAAAH!', 'AAAAAH!', 'AAAAAAH, PUT ME DOWN!',
  'AAAAAAAAAH!', 'AAAAAAAAAAAH! GET OFF ME!',
  'NNGH!', 'NNNGH, WATCH IT!', 'OI!', 'OI, CAREFUL!',
  'HA!', 'PFFT!', 'TSK!', 'ERGH!', 'MMPH!',
  'WHEEE— NO, FUCK, PUT ME DOWN!',
  'YOU ABSOLUTE PRICK!', 'WATCH IT, DICKHEAD!',
  'CAREFUL, YOU MUPPET!', 'THAT BLOODY HURT!'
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

async function generateOne(i) {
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

async function main() {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const onlyArg = process.argv[2];
  if (onlyArg) {
    const idx = parseInt(onlyArg, 10) - 1;
    if (isNaN(idx) || idx < 0 || idx >= NOISES.length) {
      console.error(`Give a number from 1 to ${NOISES.length}.`);
      process.exit(1);
    }
    console.log(`Regenerating noise #${onlyArg} only...`);
    await generateOne(idx);
  } else {
    console.log(`Generating ${NOISES.length} noises with voice "${VOICE}", then pitching up ${PITCH_UP}x...`);
    for (let i = 0; i < NOISES.length; i++) await generateOne(i);
  }

  fs.rmSync(RAW_DIR, { recursive: true, force: true });
  console.log(`\nDone. Files are in ${OUT_DIR}`);
  console.log('Listen to them. If any sound spelled-out ("A. A. A." instead of a scream),');
  console.log('note the number and run: node tools/generate-voice-openai.js <number>');
  console.log('Then: unset OPENAI_API_KEY');
}

main();
