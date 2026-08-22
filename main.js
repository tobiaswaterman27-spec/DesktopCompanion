// Prick — desktop companion. Electron main process.
// A transparent, frameless, always-on-top window that shows only Prick. The main process
// owns the things only the OS can know: where the real cursor is, how big the screen is,
// and where Prick's window sits. It streams those to the renderer ~60x/sec and takes back
// "move me here" / "let clicks through" commands.

const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

// Prick's voice is pre-generated audio bundled with the app. A file:// page can't fetch
// local files (Chromium blocks it), so the main process reads them and hands them over.
const VOICE_DIR = path.join(__dirname, 'assets', 'voice');
let voiceManifest = null;
try { voiceManifest = JSON.parse(fs.readFileSync(path.join(VOICE_DIR, 'manifest.json'), 'utf8')); }
catch (_) { voiceManifest = null; }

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
  const n = voiceManifest ? Object.values(voiceManifest).reduce((a, b) => a + b, 0) : 0;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: n ? 'Voice: ' + n + ' lines' : 'Voice: not generated yet', enabled: false },
    {
      label: 'Mute', type: 'checkbox', checked: false,
      click: (item) => { if (win) win.webContents.send('prick-command', item.checked ? 'mute' : 'unmute'); }
    },
    { type: 'separator' },
    {
      label: 'Come here',
      click: () => { if (win) win.webContents.send('prick-command', 'come'); }
    },
    {
      label: 'Bring to front',
      click: () => { if (win) { win.show(); win.setAlwaysOnTop(true, 'screen-saver'); } }
    },
    { type: 'separator' },
    { label: 'Quit Prick', click: () => app.quit() }
  ]));
}

// ---- renderer -> OS ----
ipcMain.on('prick-move', (_e, x, y) => {
  if (!win || win.isDestroyed()) return;
  win.setPosition(Math.round(x), Math.round(y));
});

ipcMain.on('prick-ignore', (_e, ignore) => {
  if (!win || win.isDestroyed()) return;
  win.setIgnoreMouseEvents(!!ignore, { forward: true });
});

ipcMain.handle('prick-voice-manifest', () => voiceManifest);
ipcMain.handle('prick-voice-clip', (_e, cat, idx) => {
  if (!voiceManifest || !voiceManifest[cat]) return null;
  const file = path.join(VOICE_DIR, cat, String(idx).padStart(4, '0') + '.mp3');
  try { return fs.readFileSync(file); } catch (_) { return null; }
});

ipcMain.on('prick-quit', () => app.quit());

app.whenReady().then(() => {
  const n = voiceManifest ? Object.values(voiceManifest).reduce((a, b) => a + b, 0) : 0;
  // print the exact folder, so a "no voice" is never a mystery about WHICH copy is running
  console.log('[prick] running from : ' + __dirname);
  console.log('[prick] looking for  : ' + VOICE_DIR);
  console.log(n ? '[prick] voice on — ' + n + ' lines'
                : '[prick] NO VOICE in that folder — run ./SETUP.sh here');
  createWindow();
  createTray();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => { /* he lives in the tray */ });
