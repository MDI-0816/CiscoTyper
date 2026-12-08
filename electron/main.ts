import { app, BrowserWindow, dialog, ipcMain, IpcMainInvokeEvent, Menu, session } from 'electron';
import { fileURLToPath } from 'url';
import * as path from 'path';
import * as fs from 'fs/promises';
import { constants as fsc } from 'fs';

/*
 * Proceso principal endurecido:
 *  - Sin red: toda petición que no sea a los archivos de la app (o al servidor de Vite en desarrollo) se cancela.
 *  - Sin navegación, ventanas emergentes, webviews ni permisos (cámara, micrófono, ubicación, notificaciones…).
 *  - IPC con lista blanca de archivos, verificación del remitente, límite de tamaño y escritura atómica con respaldo.
 *  - Una sola instancia (dos ventanas no escriben los mismos archivos a la vez).
 *  - Los datos viven solo en la carpeta de usuario de la app, con permisos 0600 (solo tu usuario).
 */

const STORES = new Set(['settings', 'history', 'commands']);
const MAX_BYTES = 5 * 1024 * 1024;
const LOG_MAX = 200 * 1024;
const DEV_URL = !app.isPackaged ? process.env.VITE_DEV_SERVER_URL : undefined;
const DIST_DIR = path.join(__dirname, '..', 'dist');

const dataDir = () => app.getPath('userData');
const dataFile = (name: string) => path.join(dataDir(), `${name}.json`);
const isStore = (name: unknown): name is string => typeof name === 'string' && STORES.has(name);

// ───────── registro local de errores (no sale de la computadora) ─────────

async function logError(where: string, err: unknown): Promise<void> {
  try {
    const file = path.join(dataDir(), 'errors.log');
    const msg = err instanceof Error ? `${err.name}: ${err.message}\n${err.stack ?? ''}` : String(err);
    const line = `[${new Date().toISOString()}] ${where}: ${msg.replace(new RegExp(escapeRe(app.getPath('home')), 'g'), '~')}\n`;
    await fs.mkdir(dataDir(), { recursive: true });
    try {
      const st = await fs.stat(file);
      if (st.size > LOG_MAX) await fs.rename(file, `${file}.old`);
    } catch {
      /* no existe todavía */
    }
    await fs.appendFile(file, line, { encoding: 'utf-8', mode: 0o600 });
  } catch {
    /* nunca dejar que el registro rompa la app */
  }
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

process.on('uncaughtException', err => void logError('main', err));
process.on('unhandledRejection', err => void logError('main-promise', err));

// ───────── almacenamiento ─────────

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p, fsc.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function parseFile(p: string): Promise<unknown> {
  const raw = await fs.readFile(p, 'utf-8');
  if (raw.length > MAX_BYTES) throw new Error('archivo demasiado grande');
  return JSON.parse(raw);
}

async function readJson(name: string): Promise<unknown> {
  const file = dataFile(name);
  if (!(await exists(file))) return null;
  try {
    return await parseFile(file);
  } catch (err) {
    // Archivo dañado: se aparta (no se borra) y se intenta el respaldo anterior.
    await logError(`leer ${name}`, err);
    await fs.rename(file, `${file}.danado-${Date.now()}`).catch(() => undefined);
    try {
      return await parseFile(`${file}.bak`);
    } catch {
      return null;
    }
  }
}

const queues = new Map<string, Promise<boolean>>();

/** Escritura atómica: archivo temporal → respaldo del anterior → renombrar. Serializada por archivo. */
function writeJson(name: string, data: unknown): Promise<boolean> {
  const prev = queues.get(name) ?? Promise.resolve(true);
  const next = prev.then(async () => {
    try {
      const json = JSON.stringify(data, null, 2);
      if (json === undefined || Buffer.byteLength(json) > MAX_BYTES) return false;
      await fs.mkdir(dataDir(), { recursive: true, mode: 0o700 });
      const file = dataFile(name);
      const tmp = `${file}.tmp`;
      await fs.writeFile(tmp, json, { encoding: 'utf-8', mode: 0o600 });
      if (await exists(file)) {
        await fs.copyFile(file, `${file}.bak`).catch(() => undefined);
        await fs.chmod(`${file}.bak`, 0o600).catch(() => undefined);
      }
      await fs.rename(tmp, file);
      await fs.chmod(file, 0o600).catch(() => undefined);
      return true;
    } catch (err) {
      await logError(`guardar ${name}`, err);
      return false;
    }
  });
  queues.set(name, next);
  return next;
}

/** Borra todos los datos del usuario, respaldos y registros incluidos. */
async function wipeAll(): Promise<boolean> {
  await Promise.all([...queues.values()]).catch(() => undefined);
  try {
    const files = await fs.readdir(dataDir());
    const ours = files.filter(f => [...STORES].some(s => f.startsWith(`${s}.json`)) || f.startsWith('errors.log'));
    await Promise.all(ours.map(f => fs.rm(path.join(dataDir(), f), { force: true })));
    return true;
  } catch (err) {
    await logError('borrar datos', err);
    return false;
  }
}

// ───────── seguridad de la ventana ─────────

function isAppUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol === 'file:') {
      const rel = path.relative(path.resolve(DIST_DIR), path.resolve(fileURLToPath(u)));
      return !rel.startsWith('..') && !path.isAbsolute(rel);
    }
    if (DEV_URL) return u.origin === new URL(DEV_URL).origin;
    return false;
  } catch {
    return false;
  }
}

function trusted(e: IpcMainInvokeEvent): boolean {
  const url = e.senderFrame?.url ?? '';
  return isAppUrl(url);
}

function hardenSession(): void {
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  ses.setPermissionCheckHandler(() => false);
  ses.setDevicePermissionHandler?.(() => false);
  ses.webRequest.onBeforeRequest((details, cb) => {
    const u = details.url;
    const devOk = DEV_URL ? (() => {
      try {
        const dev = new URL(DEV_URL);
        const req = new URL(u);
        return req.hostname === dev.hostname && req.port === dev.port && /^(http|ws)s?:$/.test(req.protocol);
      } catch {
        return false;
      }
    })() : false;
    const ok = u.startsWith('file:') || u.startsWith('data:') || u.startsWith('devtools:') || u.startsWith('chrome-extension:') || devOk;
    cb({ cancel: !ok });
  });
}

app.on('web-contents-created', (_e, contents) => {
  // La app nunca abre ventanas nuevas ni páginas externas.
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', (e, url) => {
    if (!isAppUrl(url)) e.preventDefault();
  });
  contents.on('will-redirect', (e, url) => {
    if (!isAppUrl(url)) e.preventDefault();
  });
  contents.on('will-attach-webview', e => e.preventDefault());
});

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: '#323437',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    title: 'CiscoTyper',
    show: false,
    ...(process.platform === 'darwin' ? { titleBarStyle: 'hiddenInset' as const, trafficLightPosition: { x: 16, y: 18 } } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      spellcheck: false,
      // Solo reproduce sonidos que la app genera (sin archivos ni páginas externas); permite oírlos desde la primera vuelta de rueda.
      autoplayPolicy: 'no-user-gesture-required',
      devTools: !app.isPackaged
    }
  });
  // Sin menú en Windows/Linux. En macOS solo el menú de la app y Edición, para que ⌘C/⌘V/⌘Z funcionen
  // en los cuadros de texto (pegar un tema o un respaldo).
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }]) : null);
  win.once('ready-to-show', () => win.show());
  win.webContents.on('render-process-gone', (_e, details) => {
    void logError('renderer', new Error(`proceso de la ventana terminó: ${details.reason}`));
    if (details.reason !== 'clean-exit' && !win.isDestroyed()) win.reload();
  });
  if (DEV_URL) void win.loadURL(DEV_URL);
  else void win.loadFile(path.join(DIST_DIR, 'index.html'));
  return win;
}

// ───────── IPC ─────────

ipcMain.handle('store:load', (e, name: unknown) => (trusted(e) && isStore(name) ? readJson(name) : null));
ipcMain.handle('store:save', (e, name: unknown, data: unknown) => (trusted(e) && isStore(name) ? writeJson(name, data) : false));
ipcMain.handle('store:wipe', e => (trusted(e) ? wipeAll() : false));
// Exportar (CSV del historial o respaldo JSON): el usuario elige dónde con el diálogo del sistema.
const EXPORT_EXT = new Set(['csv', 'json']);
ipcMain.handle('file:save', async (e, name: unknown, text: unknown) => {
  if (!trusted(e) || typeof name !== 'string' || typeof text !== 'string' || Buffer.byteLength(text) > MAX_BYTES) return false;
  const base = path.basename(name).replace(/[^\w.\- ]/g, '_').slice(0, 80);
  const ext = base.split('.').pop()?.toLowerCase() ?? '';
  if (!EXPORT_EXT.has(ext)) return false;
  const win = BrowserWindow.fromWebContents(e.sender);
  const opts = { defaultPath: path.join(app.getPath('documents'), base), filters: [{ name: ext.toUpperCase(), extensions: [ext] }] };
  const res = win ? await dialog.showSaveDialog(win, opts) : await dialog.showSaveDialog(opts);
  if (res.canceled || !res.filePath) return false;
  try {
    await fs.writeFile(res.filePath, text, { encoding: 'utf-8', mode: 0o600 });
    return true;
  } catch (err) {
    void logError('file:save', err);
    return false;
  }
});
ipcMain.handle('app:quit', e => {
  if (trusted(e)) app.quit();
});

// ───────── ciclo de vida ─────────

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(() => {
    hardenSession();
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
