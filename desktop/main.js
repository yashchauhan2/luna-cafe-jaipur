const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');
const isDev = process.env.NODE_ENV === 'development';

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    title: "Luna Cafe POS",
    icon: path.join(__dirname, '../ui-system/public/favicon.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Determine the start URL
  const mode = process.env.APP_MODE || 'user'; // 'user' or 'admin'
  const baseUrl = isDev ? 'http://localhost:3000' : `file://${path.join(__dirname, '../ui-system/out/index.html')}`;
  
  let targetUrl = baseUrl;
  if (mode === 'admin') {
    targetUrl = isDev ? 'http://localhost:3000/admin' : `file://${path.join(__dirname, '../ui-system/out/admin/index.html')}`;
  }

  win.loadURL(targetUrl);

  // Open DevTools in development
  if (isDev) {
    win.webContents.openDevTools();
  }

  // Remove default menu
  Menu.setApplicationMenu(null);
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
