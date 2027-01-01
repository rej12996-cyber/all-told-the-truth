const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('files', {
  read: (k) => ipcRenderer.sendSync('read', k),
  write: (k, v) => ipcRenderer.sendSync('write', k, v),
})
