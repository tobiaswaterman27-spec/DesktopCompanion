// Safe bridge between the renderer (Prick's page) and the OS.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('prick', {
  quit: () => ipcRenderer.send('prick-quit')
});
