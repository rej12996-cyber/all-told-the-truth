const { app, BrowserWindow, ipcMain, Menu } = require('electron')
const path = require('node:path'),
  fs = require('node:fs')
const root = path.join(
  app.getPath('appData'),
  process.argv.includes('--play-test') ? 'TrueWords-QA' : 'TrueWords',
)
app.setPath('userData', root)
app.enableSandbox()
const filename = (k) => path.join(root, /^(auto|[123]|prefs)$/.test(k) ? k + '.json' : 'invalid')
ipcMain.on('read', (e, k) => {
  const file = filename(k)
  for (let f of [file, file + '.bak']) {
    try {
      const raw = fs.readFileSync(f, 'utf8')
      JSON.parse(raw)
      e.returnValue = raw
      return
    } catch {}
  }
  e.returnValue = null
})
ipcMain.on('write', (e, k, s) => {
  const f = filename(k)
  try {
    if (!f.endsWith('.json') || typeof s !== 'string' || s.length > 10000000) throw Error()
    JSON.parse(s)
    fs.writeFileSync(f + '.tmp', s, 'utf8')
    if (fs.existsSync(f)) fs.copyFileSync(f, f + '.bak')
    fs.renameSync(f + '.tmp', f)
    e.returnValue = true
  } catch {
    e.returnValue = false
  }
})
app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  const win = new BrowserWindow({
    width: 1500,
    height: 948,
    minWidth: 1030,
    minHeight: 690,
    show: false,
    backgroundColor: '#0a1b1c',
    icon: path.join(__dirname, 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      devTools: !app.isPackaged,
    },
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  win.webContents.on('before-input-event', (e, k) => {
    if (k.type === 'keyDown' && k.key === 'F11') {
      win.setFullScreen(!win.isFullScreen())
      e.preventDefault()
    }
  })
  win.loadFile('game/index.html')
  win.once('ready-to-show', () => {
    win.show()
  })
})
app.on('window-all-closed', () => app.quit())
