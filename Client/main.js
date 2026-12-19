import { app, BrowserWindow } from 'electron';
import path from 'node:path';

function createWindow() {
	const win = new BrowserWindow({
		width: 1200,
		height: 800,
		webPreferences: {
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