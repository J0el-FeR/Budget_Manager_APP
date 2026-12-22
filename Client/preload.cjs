// Preload script
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('steam', {
  search: (term) => ipcRenderer.invoke('game:search', term)
})