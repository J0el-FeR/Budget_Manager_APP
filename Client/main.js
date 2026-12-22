import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';

ipcMain.handle('game:search', async (_e, term) => {
  term = String(term || '').trim();
  if (!term) return [];

  const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&cc=pt&l=english`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Steam responded with error ${res.status}`);
  const data = await res.json();

  console.log(data.items?.[0]); // to inspect the actual fields the first time

  return (data.items || []).map(g => ({
    id: g.id,
    name: g.name,
    cover: g.tiny_image,
    price: g.price ? g.price.final / 100 : null,
    currency: g.price ? g.price.currency : 'EUR'
  }));
});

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