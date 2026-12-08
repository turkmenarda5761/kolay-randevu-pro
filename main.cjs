const { app, BrowserWindow, shell, ipcMain } = require('electron')
const { autoUpdater } = require('electron-updater')
const path = require('path')

let mainWindow

autoUpdater.autoDownload = false

function createWindow() {
mainWindow = new BrowserWindow({
    width: 1240,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: 'KolayRandevu Pro',
    autoHideMenuBar: true,
    // Çerçeveyi gizle ama başlık overlay ile şık butonları koru:
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#ffffff', // Bembeyaz arka plan
      symbolColor: '#334155', // Kapat/Küçült butonları
      height: 38
    },
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url)
      return { action: 'deny' }
    }
    return { action: 'allow' }
  })

  mainWindow.loadFile(path.join(__dirname, 'dist/index.html'))

  mainWindow.webContents.once('did-finish-load', () => {
    if (app.isPackaged) {
      setTimeout(() => {
        autoUpdater.checkForUpdates().catch(() => {})
      }, 1500)
    }
  })
}

ipcMain.handle('get-app-version', () => app.getVersion())

ipcMain.on('start-update-download', () => {
  autoUpdater.downloadUpdate().catch(() => {})
})

autoUpdater.on('update-available', (info) => {
  mainWindow?.webContents.send('update-status', {
    status: 'available',
    version: info.version,
  })
})

autoUpdater.on('download-progress', (progress) => {
  mainWindow?.webContents.send('update-status', {
    status: 'downloading',
    percent: progress.percent,
  })
})

autoUpdater.on('update-downloaded', (info) => {
  mainWindow?.webContents.send('update-status', {
    status: 'downloaded',
    version: info.version,
  })
  setTimeout(() => {
    autoUpdater.quitAndInstall(false, true)
  }, 1200)
})

autoUpdater.on('error', () => {})

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})