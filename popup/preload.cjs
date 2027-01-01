const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('popupAgent', {
  run: data => ipcRenderer.invoke('agent:run', data),
  stop: () => ipcRenderer.invoke('agent:stop'),
  hide: () => ipcRenderer.send('agent:hide'),
  resize: height => ipcRenderer.send('agent:resize', height),
  approve: (id, yes) => ipcRenderer.send('agent:approve', { id, yes }),
  transcribe: data => ipcRenderer.invoke('agent:transcribe', data),
  setupFreefall: () => ipcRenderer.invoke('agent:setupFreefall'),
  onEvent: callback => ipcRenderer.on('agent:event', (_event, data) => callback(data))
});
