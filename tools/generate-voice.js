#!/usr/bin/env node
// One-off: turns lines/*.txt into spoken audio using OpenAI TTS.
//
// Run it ONCE with your key. The audio it produces is bundled with the app, so nobody
// who downloads Prick needs a key, an account, or an internet connection.
//
//   node tools/generate-voice.js
//
// Resumable: already-generated files are skipped, so you can stop and restart freely.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const LINES = path.join(ROOT, 'lines');
const OUT = path.join(ROOT, 'assets', 'voice');

const MODEL = 'gpt-4o-mini-tts';
const VOICE = 'ash';
// The app raises the pitch WITHOUT changing the speed, so perform these at a natural pace.
// Emotion is the whole point — a flat read ruins it.
const DELIVERY = 'Shouting and absolutely furious. A tiny, short-tempered creature losing its '
  + 'temper completely — spitting, exasperated, incredulous, sarcastic. Heavy emotion on every '
  + 'line: snap, whine, groan and shout. Broad British accent, working class, rude and cheeky. '
  + 'Never calm, never neutral, never polite. Match the energy to the punctuation — screams and '
  + 'exclamations should be genuinely screamed at full volume.';
const CONCURRENCY = 4;

function key() {
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim()) return process.env.OPENAI_API_KEY.trim();
  try {
    const s = fs.readFileSync(path.join(ROOT, 'openai-key.txt'), 'utf8').trim();
    if (s) return s;
  } catch (_) {}
  console.error('\nNo API key found.\n  Put it in openai-key.txt, or set OPENAI_API_KEY.\n');
  process.exit(1);
}
const KEY = key();

async function tts(text, dest) {
  const r = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY },
    body: JSON.stringify({ model: MODEL, voice: VOICE, input: text,
                           instructions: DELIVERY, response_format: 'mp3' })
  });
  if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 160));
  fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
}

(async () => {
  const cats = fs.readdirSync(LINES).filter(f => f.endsWith('.txt')).map(f => f.replace('.txt', ''));
  const jobs = [];
  const manifest = {};

  for (const cat of cats) {
    const dir = path.join(OUT, cat);
    fs.mkdirSync(dir, { recursive: true });
    const lines = fs.readFileSync(path.join(LINES, cat + '.txt'), 'utf8')
      .split('\n').map(s => s.trim()).filter(Boolean);
    manifest[cat] = lines.length;
    lines.forEach((text, i) => {
      const dest = path.join(dir, String(i).padStart(4, '0') + '.mp3');
      if (!fs.existsSync(dest) || fs.statSync(dest).size < 200) jobs.push({ text, dest, cat });
    });
  }

  const total = Object.values(manifest).reduce((a, b) => a + b, 0);
  console.log('lines: ' + total + '   to generate: ' + jobs.length
    + '   (' + (total - jobs.length) + ' already done)');
  if (!jobs.length) console.log('nothing to do.');

  let done = 0, failed = 0;
  async function worker() {
    while (jobs.length) {
      const j = jobs.shift();
      try { await tts(j.text, j.dest); }
      catch (e) {
        failed++;
        console.error('  FAILED [' + j.cat + '] ' + j.text.slice(0, 40) + ' -> ' + e.message);
        if (String(e.message).startsWith('429')) await new Promise(r => setTimeout(r, 4000));
      }
      done++;
      if (done % 25 === 0 || !jobs.length) {
        process.stdout.write('\r  ' + done + ' done, ' + jobs.length + ' left, ' + failed + ' failed   ');
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
  console.log('\nwrote assets/voice/manifest.json');
  console.log(failed ? '\n' + failed + ' failed — just run it again, it resumes.' : '\nAll done.');
})();
