import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import Database from 'better-sqlite3'

// 1. Inicializar Base de Datos
let db;
try {
  db = new Database('local.db')
  db.exec(`
    CREATE TABLE IF NOT EXISTS registros (
      id_cc_cliente INT NOT NULL PRIMARY KEY,
      nombre TEXT,
      placa TEXT,
      orden_trabajo TEXT,
      tecnico TEXT,
      procedimientos_realizados TEXT,
      repuestos_usados TEXT
    )
  `)
  console.log('✅ Base de datos conectada correctamente')
} catch (error) {
  console.error('❌ ERROR FATAL CON SQLITE:', error)
}

// 2. Crear Ventana
function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// 3. Registrar canales IPC y arrancar
app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.electron')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Canales únicos (Sin duplicados)
  ipcMain.handle('insertar-dato', (_, datos) => {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO registros 
      (id_cc_cliente, nombre, placa, orden_trabajo, tecnico, procedimientos_realizados, repuestos_usados) 
      VALUES (@id_cc_cliente, @nombre, @placa, @orden_trabajo, @tecnico, @procedimientos_realizados, @repuestos_usados)
    `)
    const info = stmt.run(datos)
    return info.changes
  })

  ipcMain.handle('obtener-datos', () => {
    const stmt = db.prepare('SELECT * FROM registros')
    return stmt.all()
  })

  ipcMain.handle('buscar-cedula', (_, cedula: number) => {
    const stmt = db.prepare('SELECT * FROM registros WHERE id_cc_cliente = ?')
    return stmt.all(cedula)
  })

  ipcMain.handle('buscar-placa', (_, placa: string) => {
    const stmt = db.prepare('SELECT * FROM registros WHERE placa LIKE ?')
    return stmt.all(`%${placa}%`)
  })

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})