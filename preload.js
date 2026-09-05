// Safe bridge between the renderer (Prick's page) and the OS.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('prick', {
  // world state: {cursor:{x,y}, bounds:{x,y,width,height}, work:{x,y,width,height}}
  onTick: (cb) => ipcRenderer.on('prick-tick', (_e, data) => cb(data)),
  onCommand: (cb) => ipcRenderer.on('prick-command', (_e, name) => cb(name)),
  move: (x, y) => ipcRenderer.send('prick-move', x, y),
  setIgnore: (ignore) => ipcRenderer.send('prick-ignore', ignore),
  // {noises:[fileUrl...], lines:[fileUrl...]} — whatever is sitting in assets/audio
  audio: () => ipcRenderer.invoke('prick-audio'),
  // asks OpenAI for a real, situation-specific line in the background;
  // resolves {url,text} if a key is set and it worked, otherwise null
  generateLine: (ctx) => ipcRenderer.invoke('prick-generate-line', ctx),
  quit: () => ipcRenderer.send('prick-quit')
});
