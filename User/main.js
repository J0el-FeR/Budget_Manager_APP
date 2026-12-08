const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')

ipcMain.handle('jogo:pesquisar', async (_e, termo) => {
  termo = String(termo || '').trim()
  if (!termo) return []

  const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(termo)}&cc=pt&l=portuguese`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`A Steam respondeu com o erro ${res.status}`)
  const dados = await res.json()

  console.log(dados.items?.[0])   // para veres os campos reais na primeira vez

  return (dados.items || []).map(j => ({
    id: j.id,
    nome: j.name,
    capa: j.tiny_image,
    preco: j.price ? j.price.final / 100 : null,
    moeda: j.price ? j.price.currency : 'EUR'
  }))
})

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: { preload: path.join(__dirname, 'preload.js') }
  })
  win.loadFile(path.join(__dirname, 'index.html'))
})

app.on('window-all-closed', () => app.quit())