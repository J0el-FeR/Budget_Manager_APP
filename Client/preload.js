// Preload script
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('steam', {
  pesquisar: (termo) => ipcRenderer.invoke('jogo:pesquisar', termo)
})