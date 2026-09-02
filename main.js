// Prick — desktop companion. Electron main process.
// A transparent, frameless, always-on-top window that shows only Prick. The main process
// owns the things only the OS can know: where the real cursor is, how big the screen is,
// and where Prick's window sits. It streams those to the renderer ~60x/sec and takes back
// "move me here" / "let clicks through" commands.

const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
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
  createWindow();
  createTray();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => { /* he lives in the tray */ });
