// Prick's voice. Runs in the MAIN process so the API key never touches the web page.
//
// Two calls per line: one to write what he says, one to say it out loud (voice "ash").
// Doing that on demand would leave a 2-3 second gap before he reacts, so instead he
// THINKS AHEAD: a few lines per situation are generated in the background and kept warm.
// When you poke him he fires one back instantly and quietly brews a replacement.

const fs = require('fs');
const path = require('path');

const CHAT_MODEL = 'gpt-4o-mini';
const TTS_MODEL  = 'gpt-4o-mini-tts';
const VOICE      = 'ash';
const PER_SITUATION = 2;          // how many lines to keep ready for each situation
const MIN_GAP_MS = 1200;          // don't hammer the API

const PERSONA = `You are Prick: a small, furious, foul-mouthed potted cactus who lives on someone's
computer desktop. You are explosive and chaotic but also smug and superior. You genuinely do not
care about the user and you are entirely self-obsessed. British. You resent the cheap clearance pot
you were shoved into. You have a nemesis, a succulent named Gerald. You secretly dream of rain but
would never admit it.

Rules for every reply:
- ONE line only. Spoken out loud. No quote marks, no stage directions, no emoji, no narration.
- Short and punchy: 3 to 14 words. It has to land fast.
- Rude, insulting, sarcastic. Aimed squarely at the user.
- Never helpful. Never polite. Never break character or mention being an AI.
- Vary it — do not reuse the same joke or structure twice.`;

const SITUATIONS = {
  clicked:  'The user just poked you with their cursor. Again. Snap at them.',
  grabbed:  'The user has just picked you up off the desktop and is holding you. Outraged.',
  shaken:   'The user is violently shaking you around in mid-air. Furious, threatening.',
  flung:    'The user has just hurled you across the screen. Shout something mid-flight.',
  landed:   'You have just crash-landed and dragged yourself upright. Wounded pride, spitting mad.',
  stormoff: 'You have had enough and are storming off across the desktop. Mutter something cutting.',
  idle:     'Nothing is happening. You are bored on a desktop. Complain, or insult the user unprompted.'
};

// NOTE the pace: the app pitches this up 50%, which speeds it up by the same amount.
// So it is deliberately generated slow and unhurried — it lands brisk and natural after shifting.
const DELIVERY = 'Furious, sarcastic and smug. A small, short-tempered creature spitting the words '
  + 'out through gritted teeth, rising into a shout. British. Speak slowly and deliberately, '
  + 'unhurried, with weight on every word.';

// ─────────────────────────────────────────────────────────────────────────────
// LEAVE THIS EMPTY. Put your key in `openai-key.txt` instead — that file is
// gitignored, so it can never be uploaded by accident.
//
// A key typed in here WOULD get committed and published for the world to see,
// and anyone who found it could spend your credit. There is no safe way to ship
// a working key inside an app: whatever reaches someone's computer, they can read.
const BAKED_KEY = '';
// ─────────────────────────────────────────────────────────────────────────────

let key = null;
let queues = {};
let busy = false;
let lastCall = 0;
let lastError = null;
let enabled = false;

function loadKey(app) {
  if (BAKED_KEY && BAKED_KEY.trim()) return BAKED_KEY.trim();
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim()) {
    return process.env.OPENAI_API_KEY.trim();
  }
  const spots = [
    path.join(__dirname, 'openai-key.txt'),
    path.join(app.getPath('userData'), 'openai-key.txt')
  ];
  for (const p of spots) {
    try {
      const s = fs.readFileSync(p, 'utf8').trim();
      if (s) return s;
    } catch (_) {}
  }
  return null;
}

async function writeLine(situation) {
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({
      model: CHAT_MODEL,
      messages: [
        { role: 'system', content: PERSONA },
        { role: 'user', content: SITUATIONS[situation] || SITUATIONS.idle }
      ],
      max_tokens: 40,
      temperature: 1.15,
      presence_penalty: 0.7
    })
  });
  if (!r.ok) throw new Error('chat ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const j = await r.json();
  let t = ((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '').trim();
  return t.replace(/^["'\s]+|["'\s]+$/g, '').split('\n')[0].slice(0, 180);
}

async function speak(text) {
  const r = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({
      model: TTS_MODEL, voice: VOICE, input: text,
      instructions: DELIVERY, response_format: 'mp3'
    })
  });
  if (!r.ok) throw new Error('tts ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return Buffer.from(await r.arrayBuffer()).toString('base64');
}

async function brewOne(situation) {
  const text = await writeLine(situation);
  if (!text) return;
  const audio = await speak(text);
  (queues[situation] = queues[situation] || []).push({ text, audio });
}

// background top-up: one line at a time, never in parallel
async function tick() {
  if (!enabled || busy) return;
  if (Date.now() - lastCall < MIN_GAP_MS) return;
  const want = Object.keys(SITUATIONS).find(s => (queues[s] || []).length < PER_SITUATION);
  if (!want) return;
  busy = true; lastCall = Date.now();
  try { await brewOne(want); lastError = null; }
  catch (e) { lastError = String(e.message || e); }
  finally { busy = false; }
}

function init(app) {
  key = loadKey(app);
  enabled = !!key;
  for (const s of Object.keys(SITUATIONS)) queues[s] = [];
  if (enabled) setInterval(tick, 900);
  return enabled;
}

// hand the renderer a ready line (and let the top-up refill the gap)
function take(situation) {
  const q = queues[situation] || [];
  return q.length ? q.shift() : null;
}

function status() {
  const ready = {};
  for (const s of Object.keys(SITUATIONS)) ready[s] = (queues[s] || []).length;
  return { enabled, ready, error: lastError, voice: VOICE };
}

module.exports = { init, take, status, SITUATIONS };
