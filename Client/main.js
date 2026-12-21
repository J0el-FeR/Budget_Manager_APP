import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';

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

function createWindow() {
	const win = new BrowserWindow({
		width: 1200,
		height: 800,
		webPreferences: {
			preload: path.join(import.meta.dirname, 'preload.cjs'),
			contextIsolation: true,
			nodeIntegration: false
		}
	});

	win.loadFile(path.join(import.meta.dirname, 'index.html'));
}

app.whenReady().then(() => {
	createWindow();

	// macOS: recreate the window when the dock icon is clicked
	app.on('activate', () => {
		if (BrowserWindow.getAllWindows().length === 0) createWindow();
	});
});

// Quit when all windows are closed (except on macOS)
app.on('window-all-closed', () => {
	if (process.platform !== 'darwin') app.quit();
});