// Prick — desktop companion. Electron main process.
// Creates a transparent, frameless, always-on-top window that shows only Prick,
// and a tray icon to quit. This is milestone 1: he floats on your desktop, is
// alive (autoplay behaviour), and you can drag him around by grabbing him.

const { app, BrowserWindow, Tray, Menu, ipcMain, screen } = require('electron');
const path = require('path');

let win = null;
let tray = null;

const WIN_W = 240;
const WIN_H = 300;

function createWindow() {
  const primary = screen.getPrimaryDisplay();
  const { width, height } = primary.workAreaSize;

  win = new BrowserWindow({
    width: WIN_W,
    height: WIN_H,
    // bottom-right by default, nudged in from the edge
    x: width - WIN_W - 30,
    y: height - WIN_H - 20,
    transparent: true,
    frame: false,
    resizable: false,
    hasShadow: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    fullscreenable: false,
    maximizable: false,
    minimizable: false,
    focusable: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // float above normal windows (fullscreen apps aside)
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  win.on('closed', () => { win = null; });
}

function createTray() {
  // Uses the app icon if present; falls back to an empty image so it still runs.
  const { nativeImage } = require('electron');
  const iconPath = path.join(__dirname, 'assets', 'tray.png');
  let image = nativeImage.createFromPath(iconPath);
  if (image.isEmpty()) image = nativeImage.createEmpty();

  tray = new Tray(image);
  tray.setToolTip('Prick');
  const menu = Menu.buildFromTemplate([
    { label: 'Bring to front', click: () => { if (win) { win.show(); win.setAlwaysOnTop(true, 'screen-saver'); } } },
    { type: 'separator' },
    { label: 'Quit Prick', click: () => app.quit() }
  ]);
  tray.setContextMenu(menu);
  tray.on('click', () => { if (win) win.show(); });
}

// renderer asks to quit (Esc / Ctrl+Shift+Q)
ipcMain.on('prick-quit', () => app.quit());

app.whenReady().then(() => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// keep running when the window "closes" — he lives in the tray
app.on('window-all-closed', (e) => {
  // do not quit automatically; quit only via tray / shortcut
});
