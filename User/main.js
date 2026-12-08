const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')

ipcMain.handle('jogo:buscar', async (_e, appid) => {
  const url = `https://store.steampowered.com/api/appdetails?appids=${appid}&cc=pt&l=portuguese`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`A Steam respondeu com o erro ${res.status}`)
  const entrada = (await res.json())[appid]
  if (!entrada || !entrada.success) return null

  const d = entrada.data
  const p = d.price_overview
  return {
    nome: d.name,
    capa: d.header_image,
    preco: p ? p.final_formatted : (d.is_free ? 'Grátis' : 'Sem preço')
  }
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