// Safe bridge between the renderer (Prick's page) and the OS.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('prick', {
  // world state: {cursor:{x,y}, bounds:{x,y,width,height}, work:{x,y,width,height}}
  onTick: (cb) => ipcRenderer.on('prick-tick', (_e, data) => cb(data)),
  onCommand: (cb) => ipcRenderer.on('prick-command', (_e, name) => cb(name)),
  move: (x, y) => ipcRenderer.send('prick-move', x, y),
  setIgnore: (ignore) => ipcRenderer.send('prick-ignore', ignore),
  voiceManifest: () => ipcRenderer.invoke('prick-voice-manifest'),
  voiceClip: (cat, idx) => ipcRenderer.invoke('prick-voice-clip', cat, idx),
  quit: () => ipcRenderer.send('prick-quit')
});
