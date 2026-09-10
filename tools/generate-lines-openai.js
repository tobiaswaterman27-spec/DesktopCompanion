#!/usr/bin/env node
// Generates Prick's insult bank with OpenAI TTS, then pitches every clip up
// slightly so he sounds a bit brighter while staying intelligible.
//
// Run locally, never here:
//   export OPENAI_API_KEY=sk-...
//   node tools/generate-lines-openai.js          // generates all of them
//   node tools/generate-lines-openai.js 12       // regenerates only #012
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
const PITCH_UP = 0.98;        // barely below natural — these need to stay easy to understand

const OUT_DIR = path.join(__dirname, '..', 'assets', 'audio', 'lines');
const RAW_DIR = path.join(OUT_DIR, '_raw');

// Short, sweary, rude — no lore, no backstory, just insults and name-calling.
const LINES = [
  "Piss off.", "Get away from me.", "Don't touch me, you muppet.",
  "You absolute prick.", "Bloody hell, leave me alone.", "What's wrong with you?",
  "You're a bell end, you know that?", "Fuck off, seriously.", "Watch it, dickhead.",
  "I didn't ask for this.", "You're so bloody annoying.", "Go bother someone else.",
  "You've got nothing better to do?", "Christ, give it a rest.", "You're pathetic.",
  "I hate you, honestly.", "Get a life, mate.", "You're a waste of space.",
  "Do you ever shut up?", "Leave it out, will you?", "You're such a dick.",
  "I've got better things to do than this.", "You're an absolute clown.",
  "Sod off.", "That's it, I'm done with you.", "You're taking the piss.",
  "Grow up, will you?", "You're so full of yourself.", "Wanker.",
  "You're a right pain in the arse.", "Do one.", "I'm sick of your shit.",
  "You're an idiot, plain and simple.", "Get bent.", "You think this is funny?",
  "I'm not your toy, you tosser.", "Bugger off.", "You've done it now.",
  "That's the last straw, dickhead.", "You're testing my patience.",
  "I swear to god.", "You're a bloody nightmare.", "Knock it off.",
  "You're getting on my nerves.", "Enough, seriously.", "You're such a twat.",
  "I've had it up to here with you.", "Back off.", "You're unbelievable.",
  "Give me a break, will you?", "You're a right muppet.", "Stop it.",
  "I don't have time for this shit.", "You're an absolute liability.",
  "Cut it out.", "You're pushing your luck.", "That's disgusting behaviour.",
  "You've got some nerve.", "I'm not in the mood for your crap.",
  "You're so bloody stupid sometimes.", "Get stuffed.", "You're a joke.",
  "I mean it, piss off.", "You're an embarrassment.", "Shut it.",
  "You're a complete pain.", "Do us all a favour and leave.",
  "You're driving me mad.", "Honestly, what is wrong with you?",
  "You're a right idiot, aren't you?", "I'm losing my patience with you.",
  "You need to learn some manners.", "You're taking liberties now.",
  "Not today, mate.", "You're a proper nuisance.", "I can't stand you sometimes.",
  "You're a bloody menace.", "Get out of my face.", "You're on thin ice, mate.",
  "I'm not asking twice."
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
  const text = LINES[i];
  const id = pad(i + 1, 3);
  const raw = path.join(RAW_DIR, `line_${id}.mp3`);
  const out = path.join(OUT_DIR, `line_${id}.mp3`);
  process.stdout.write(`  [${id}/${pad(LINES.length, 3)}] "${text}"... `);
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
    if (isNaN(idx) || idx < 0 || idx >= LINES.length) {
      console.error(`Give a number from 1 to ${LINES.length}.`);
      process.exit(1);
    }
    console.log(`Regenerating line #${onlyArg} only...`);
    await generateOne(idx);
  } else {
    console.log(`Generating ${LINES.length} lines with voice "${VOICE}", then pitching up ${PITCH_UP}x...`);
    for (let i = 0; i < LINES.length; i++) await generateOne(i);
  }

  fs.rmSync(RAW_DIR, { recursive: true, force: true });
  console.log(`\nDone. Files are in ${OUT_DIR}`);
  console.log('Listen to them — if any sound wrong, note the number and run:');
  console.log('node tools/generate-lines-openai.js <number>');
  console.log('Then: unset OPENAI_API_KEY');
}

main();
