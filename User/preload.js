const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('steam', {
  buscarJogo: (appid) => ipcRenderer.invoke('jogo:buscar', appid)
})