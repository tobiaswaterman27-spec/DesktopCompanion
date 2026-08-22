#!/usr/bin/env node
// One-off: turns lines/*.txt into spoken audio using YOUR ElevenLabs voice.
//
//   node tools/generate-voice-elevenlabs.js            generate everything
//   node tools/generate-voice-elevenlabs.js --dry      just report cost, generate nothing
//   node tools/generate-voice-elevenlabs.js --limit 9000   stop after ~9000 characters
//   node tools/generate-voice-elevenlabs.js --only clicked  one category
//
// Resumable: anything already generated is skipped, so run it as many times as you like
// (handy for staying inside a monthly credit allowance).

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const LINES = path.join(ROOT, 'lines');
const OUT = path.join(ROOT, 'assets', 'voice');

const VOICE_NAME = 'prickly cactus';        // found by name — no voice ID to hunt down
// eleven_multilingual_v2 = best quality. eleven_turbo_v2_5 costs about half the credits.
const MODEL = 'eleven_multilingual_v2';
const SETTINGS = {
  stability: 0.30,          // low = more emotional swing, which is what we want
  similarity_boost: 0.75,
  style: 0.55,              // pushes the performance harder
  use_speaker_boost: true
};
const CONCURRENCY = 2;      // ElevenLabs rate-limits harder than OpenAI

const args = process.argv.slice(2);
const DRY = args.includes('--dry');
const LIMIT = (() => { const i = args.indexOf('--limit'); return i >= 0 ? parseInt(args[i + 1], 10) : Infinity; })();
const ONLY = (() => { const i = args.indexOf('--only'); return i >= 0 ? args[i + 1] : null; })();

function key() {
  if (process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_API_KEY.trim()) return process.env.ELEVENLABS_API_KEY.trim();
  for (const f of ['elevenlabs-key.txt', 'openai-key.txt']) {
    try {
      const s = fs.readFileSync(path.join(ROOT, f), 'utf8').trim();
      if (s && f === 'elevenlabs-key.txt') return s;
    } catch (_) {}
  }
  console.error('\nNo ElevenLabs key found.');
  console.error('  Put it in elevenlabs-key.txt, or set ELEVENLABS_API_KEY.\n');
  process.exit(1);
}
const KEY = DRY ? null : key();
const H = { 'xi-api-key': KEY, 'Content-Type': 'application/json' };

async function findVoice() {
  const r = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': KEY } });
  if (r.status === 401) throw new Error('key rejected (401) — check elevenlabs-key.txt');
  if (!r.ok) throw new Error('voices ' + r.status + ' ' + (await r.text()).slice(0, 160));
  const j = await r.json();
  const list = j.voices || [];
  const want = VOICE_NAME.toLowerCase();
  const hit = list.find(v => (v.name || '').toLowerCase() === want)
           || list.find(v => (v.name || '').toLowerCase().includes(want));
  if (!hit) {
    console.error('\nCouldn\'t find a voice called "' + VOICE_NAME + '". Voices on your account:');
    list.forEach(v => console.error('   - ' + v.name));
    console.error('\nEdit VOICE_NAME at the top of this file to match one of those.\n');
    process.exit(1);
  }
  return hit;
}

async function tts(voiceId, text, dest) {
  const url = 'https://api.elevenlabs.io/v1/text-to-speech/' + voiceId + '?output_format=mp3_44100_128';
  const r = await fetch(url, {
    method: 'POST', headers: H,
    body: JSON.stringify({ text, model_id: MODEL, voice_settings: SETTINGS })
  });
  if (r.status === 429) throw new Error('429 rate limited / out of credits');
  if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 200));
  fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
}

(async () => {
  let cats = fs.readdirSync(LINES).filter(f => f.endsWith('.txt')).map(f => f.replace('.txt', ''));
  if (ONLY) cats = cats.filter(c => c === ONLY);

  const jobs = [];
  const manifest = {};
  for (const cat of cats) {
    fs.mkdirSync(path.join(OUT, cat), { recursive: true });
    const lines = fs.readFileSync(path.join(LINES, cat + '.txt'), 'utf8')
      .split('\n').map(s => s.trim()).filter(Boolean);
    manifest[cat] = lines.length;
    lines.forEach((text, i) => {
      const dest = path.join(OUT, cat, String(i).padStart(4, '0') + '.mp3');
      if (!fs.existsSync(dest) || fs.statSync(dest).size < 200) jobs.push({ text, dest, cat });
    });
  }

  const todoChars = jobs.reduce((a, j) => a + j.text.length, 0);
  const total = Object.values(manifest).reduce((a, b) => a + b, 0);
  console.log('lines: ' + total + '   still to generate: ' + jobs.length + '   (' + todoChars + ' characters)');
  console.log('ElevenLabs bills about 1 credit per character, so that is roughly ' + todoChars + ' credits.');

  if (DRY) { console.log('\n--dry: nothing generated.'); return; }

  const voice = await findVoice();
  console.log('using voice: "' + voice.name + '"  (' + voice.voice_id + ')');

  // honour a character budget so you can work inside a monthly allowance
  let budget = LIMIT, queue = [];
  for (const j of jobs) {
    if (budget - j.text.length < 0) break;
    budget -= j.text.length; queue.push(j);
  }
  if (queue.length < jobs.length) {
    console.log('--limit: doing ' + queue.length + ' of ' + jobs.length + ' this run. Re-run later for the rest.');
  }

  let done = 0, failed = 0, stop = false;
  async function worker() {
    while (queue.length && !stop) {
      const j = queue.shift();
      try { await tts(voice.voice_id, j.text, j.dest); }
      catch (e) {
        failed++;
        const m = String(e.message);
        console.error('\n  FAILED [' + j.cat + '] ' + j.text.slice(0, 40) + ' -> ' + m);
        if (m.startsWith('429')) {
          console.error('  Out of credits or rate limited — stopping. Already-made clips are kept;');
          console.error('  just run this again when your allowance resets.');
          stop = true;
        }
      }
      done++;
      if (done % 20 === 0 || !queue.length) {
        process.stdout.write('\r  ' + done + ' done, ' + queue.length + ' left, ' + failed + ' failed   ');
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  // the manifest must only claim clips that actually exist
  const real = {};
  for (const cat of Object.keys(manifest)) {
    let n = 0;
    while (fs.existsSync(path.join(OUT, cat, String(n).padStart(4, '0') + '.mp3'))) n++;
    if (n) real[cat] = n;
  }
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(real, null, 1));
  console.log('\nwrote assets/voice/manifest.json  (' +
    Object.values(real).reduce((a, b) => a + b, 0) + ' clips ready)');
  console.log(failed ? '\n' + failed + ' failed — run it again, it resumes.' : '\nAll done.');
})();
