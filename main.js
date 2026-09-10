// Prick — desktop companion. Electron main process.
// A transparent, frameless, always-on-top window that shows only Prick. The main process
// owns the things only the OS can know: where the real cursor is, how big the screen is,
// and where Prick's window sits. It streams those to the renderer ~60x/sec and takes back
// "move me here" / "let clicks through" commands.

const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');


let win = null;
let tray = null;
let tick = null;

const WIN_W = 560;   // generous margin around him: arms swing wide when flung
const WIN_H = 500;

function createWindow() {
  const primary = screen.getPrimaryDisplay();
  const wa = primary.workArea;

  win = new BrowserWindow({
    width: WIN_W,
    height: WIN_H,
    x: wa.x + wa.width - WIN_W - 60,
    y: wa.y + wa.height - WIN_H,          // standing on the "floor"
    transparent: true,
    frame: false,
    resizable: false,
    hasShadow: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    fullscreenable: false,
    maximizable: false,
    minimizable: false,
    focusable: true,                       // some Linux WMs drop mouse input on unfocusable windows
    acceptFirstMouse: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false          // keep animating when unfocused
    }
  });

  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  // start click-through; the renderer turns this off the moment the cursor is on his body
  win.setIgnoreMouseEvents(true, { forward: true });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  win.on('closed', () => {
    if (tick) { clearInterval(tick); tick = null; }
    win = null;
  });

  // stream the world to Prick: real cursor, his window box, and the usable screen area
  tick = setInterval(() => {
    if (!win || win.isDestroyed()) return;
    let cursor;
    try { cursor = screen.getCursorScreenPoint(); } catch (_) { return; }
    const display = screen.getDisplayNearestPoint(cursor);
    const b = win.getBounds();
    win.webContents.send('prick-tick', {
      cursor,
      bounds: b,
      work: display.workArea
    });
  }, 16);
}

function createTray() {
  const iconPath = path.join(__dirname, 'assets', 'tray.png');
  let image = nativeImage.createFromPath(iconPath);
  if (image.isEmpty()) image = nativeImage.createEmpty();

  tray = new Tray(image);
  tray.setToolTip('Prick');
  tray.setContextMenu(Menu.buildFromTemplate([
    {
      label: 'Come here',
      click: () => { if (win) win.webContents.send('prick-command', 'come'); }
    },
    {
      label: 'Bring to front',
      click: () => { if (win) { win.show(); win.setAlwaysOnTop(true, 'screen-saver'); } }
    },
    { type: 'separator' },
    {
      label: 'Mute',
      type: 'checkbox',
      checked: false,
      click: (item) => { if (win) win.webContents.send('prick-command', item.checked ? 'mute-on' : 'mute-off'); }
    },
    { type: 'separator' },
    { label: 'Quit Prick', click: () => app.quit() }
  ]));
}

// ---- his voice ----
// Whatever audio files you drop into assets/audio/noises and assets/audio/lines get used.
// Names don't matter, count doesn't matter, and an empty folder just means he stays silent.
const AUDIO_EXT = new Set(['.mp3', '.wav', '.ogg', '.m4a', '.webm', '.flac', '.aac', '.opus']);

function scanAudio(sub) {
  const dir = path.join(__dirname, 'assets', 'audio', sub);
  let names;
  try { names = fs.readdirSync(dir); } catch (_) { return []; }
  return names
    .filter(n => AUDIO_EXT.has(path.extname(n).toLowerCase()))
    .sort()
    .map(n => pathToFileURL(path.join(dir, n)).href);
}

ipcMain.handle('prick-audio', () => {
  const bank = { noises: scanAudio('noises'), lines: scanAudio('lines') };
  console.log(`[prick] audio: ${bank.noises.length} noises, ${bank.lines.length} lines`);
  return bank;
});

// ---- his live voice ----
// Screams need no thought, so they only ever come from the pregenerated noises/ bank.
// Lines are different: the moment he wants to say something, the renderer plays an
// instant placeholder from lines/ (so there's never a silent gap), while this asks
// OpenAI in the background for a real, situation-specific line. If OPENAI_API_KEY
// isn't set, this quietly does nothing and the placeholders keep working on their own.
const PRICK_SYSTEM_PROMPT =
  'You are Prick, a foul-mouthed, rude, self-obsessed potted cactus who genuinely does ' +
  'not care about the person interacting with him. Reply with ONE short, sweary insult ' +
  'or rude remark, under 12 words. No quotes, no emojis, no stage directions, nothing ' +
  'about water or plants, no explanation, no ALL CAPS words — just the line itself.';

const SITUATION_PROMPTS = {
  grabbed: 'They just grabbed you and are holding you in their hand.',
  clicked: 'They just clicked or poked you, again.',
  stormoff: "You've had enough of their clicking and are storming off in a huff.",
  landed: 'They just flung you across the screen and you hit the ground hard.',
  idle: "Nothing is happening. You're just sitting there, bored, muttering to yourself."
};

// GPT sometimes ignores "no caps" for emphasis words — knock any survivors back down
function sanitizeLine(text) {
  return text.replace(/\b[A-Z]{2,}\b/g, w => w[0] + w.slice(1).toLowerCase()).slice(0, 150);
}

async function chatLine(situation) {
  const key = process.env.OPENAI_API_KEY;
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: PRICK_SYSTEM_PROMPT },
        { role: 'user', content: SITUATION_PROMPTS[situation] || SITUATION_PROMPTS.idle }
      ],
      max_tokens: 40,
      temperature: 1.0
    })
  });
  if (!res.ok) throw new Error(`chat ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const raw = (data.choices && data.choices[0] && data.choices[0].message.content || '').trim();
  const text = sanitizeLine(raw.replace(/^["']|["']$/g, ''));
  return text || null;
}

async function ttsBuffer(text) {
  const key = process.env.OPENAI_API_KEY;
  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice: 'ash', input: text, response_format: 'mp3' })
  });
  if (!res.ok) throw new Error(`tts ${res.status}: ${await res.text()}`);
  return Buffer.from(await res.arrayBuffer());
}

// same pitch trick as the batch generators: raise sample rate, stretch tempo back
// so pitch rises without the clip getting faster or shorter
function pitchUpFile(rawPath, outPath, factor) {
  const asetrate = Math.round(44100 * factor);
  const atempo = (1 / factor).toFixed(4);
  const r = spawnSync('ffmpeg', [
    '-y', '-i', rawPath, '-af', `asetrate=${asetrate},aresample=44100,atempo=${atempo}`, outPath
  ], { stdio: 'ignore' });
  return r.status === 0;
}

ipcMain.handle('prick-generate-line', async (_e, ctx) => {
  if (!process.env.OPENAI_API_KEY) return null;   // no key -> live layer stays off, placeholders keep working
  try {
    const text = await chatLine(ctx && ctx.situation);
    if (!text) return null;
    const buf = await ttsBuffer(text);
    const dir = path.join(os.tmpdir(), 'prick-voice');
    fs.mkdirSync(dir, { recursive: true });
    const id = crypto.randomUUID();
    const rawPath = path.join(dir, `${id}_raw.mp3`);
    const outPath = path.join(dir, `${id}.mp3`);
    fs.writeFileSync(rawPath, buf);
    const pitched = pitchUpFile(rawPath, outPath, 0.98);
    const finalPath = pitched ? outPath : rawPath;
    setTimeout(() => {
      try { fs.unlinkSync(rawPath); } catch (_) {}
      try { fs.unlinkSync(outPath); } catch (_) {}
    }, 30000);
    return { url: pathToFileURL(finalPath).href, text };
  } catch (err) {
    console.log('[prick] live line failed: ' + err.message);
    return null;
  }
});

// ---- renderer -> OS ----
ipcMain.on('prick-move', (_e, x, y) => {
  if (!win || win.isDestroyed()) return;
  win.setPosition(Math.round(x), Math.round(y));
});

ipcMain.on('prick-ignore', (_e, ignore) => {
  if (!win || win.isDestroyed()) return;
  win.setIgnoreMouseEvents(!!ignore, { forward: true });
});

ipcMain.on('prick-quit', () => app.quit());

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

app.whenReady().then(() => {
  console.log('[prick] running from ' + __dirname);
  console.log(process.env.OPENAI_API_KEY
    ? '[prick] OPENAI_API_KEY set — live lines are on'
    : '[prick] no OPENAI_API_KEY — using placeholder lines only');
  createWindow();
  createTray();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => { /* he lives in the tray */ });
