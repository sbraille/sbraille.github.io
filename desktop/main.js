const { app, BrowserWindow, shell, session, Menu, ipcMain, dialog, screen } = require('electron');
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const CLOUD_API_ORIGIN = 'https://sbraille.ai.studio';
const WWW_DIR = path.join(__dirname, 'www');
const SPLASH_FILE = path.join(__dirname, 'splash.html');
const APP_ICON_ICO = path.join(__dirname, 'build', 'icon.ico');
const APP_ICON_PNG = path.join(__dirname, 'build', 'icon.png');
const PREFERRED_PORT = 43821;
const PORT_FALLBACK_COUNT = 20;
const WINDOW_STATE_FILE = path.join(app.getPath('userData'), 'sbraille-window-state.json');
const RECENT_FILES_FILE = path.join(app.getPath('userData'), 'sbraille-recent-files.json');
const SBRAILLE_LIBRARY_DIR = path.join(app.getPath('documents'), 'SBraille Library');
const SBRAILLE_TEMP_DIR = path.join(SBRAILLE_LIBRARY_DIR, 'Temp');
const MAX_RECENT_FILES = 8;
const MAX_OPEN_FILE_BYTES = 10 * 1024 * 1024; // 10 MB safety cap
const SUPPORTED_OPEN_EXTS = new Set([
  '.brf', '.brl', '.btf', '.bse', '.txt', '.md', '.csv', '.html', '.htm', '.xml', '.rtf'
]);

function sanitizeLibraryFilename(rawName) {
  const base = path.basename(String(rawName || 'SBraille_Document'));
  const clean = base.replace(/[<>:"/\\|?*\u0000-\u001F]/g, '_').replace(/\.+$/g, '').trim();
  return clean || 'SBraille_Document';
}

function ensureLibraryDirs() {
  try {
    fs.mkdirSync(SBRAILLE_LIBRARY_DIR, { recursive: true });
    fs.mkdirSync(SBRAILLE_TEMP_DIR, { recursive: true });
  } catch {
    // Non-fatal fallback
  }
  return { libraryPath: SBRAILLE_LIBRARY_DIR, tempPath: SBRAILLE_TEMP_DIR };
}

function resolveUniqueLibraryPath(dirPath, rawName) {
  const safeName = sanitizeLibraryFilename(rawName);
  const ext = path.extname(safeName);
  const stem = ext ? safeName.slice(0, -ext.length) : safeName;
  let candidate = path.join(dirPath, safeName);
  let counter = 1;
  while (fs.existsSync(candidate) && counter < 500) {
    candidate = path.join(dirPath, `${stem} (${counter})${ext}`);
    counter++;
  }
  return candidate;
}

// Ensure NVDA, JAWS, Narrator, Orca, and VoiceOver always receive the full accessibility tree
app.commandLine.appendSwitch('force-renderer-accessibility');
if (process.platform === 'win32') {
  app.setAppUserModelId('io.github.sbraille.app');
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.brf': 'text/plain; charset=utf-8',
  '.brl': 'text/plain; charset=utf-8',
  '.btf': 'text/plain; charset=utf-8'
};

let mainWindow = null;
let splashWindow = null;
let localServer = null;
let localOrigin = 'http://localhost:43821';
let pendingOpenFilePayload = null;
let hasUnsavedChanges = false;
let forceCloseConfirmed = false;

function getWindowIconPath() {
  if (process.platform === 'win32' && fs.existsSync(APP_ICON_ICO)) return APP_ICON_ICO;
  if (fs.existsSync(APP_ICON_PNG)) return APP_ICON_PNG;
  return undefined;
}

function isLocalAppUrl(url) {
  return (
    url.startsWith(localOrigin) ||
    url.startsWith('http://localhost:') ||
    url.startsWith('http://127.0.0.1:')
  );
}

function isFirebaseAuthPopupUrl(url) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'accounts.google.com' ||
      host === 'accounts.youtube.com' ||
      host === 'appleid.apple.com' ||
      host.endsWith('.firebaseapp.com') ||
      host.endsWith('.web.app') ||
      (host.endsWith('.google.com') && parsed.pathname.includes('/oauth'))
    );
  } catch {
    return false;
  }
}

function createSplashWindow() {
  if (!fs.existsSync(SPLASH_FILE)) return null;
  splashWindow = new BrowserWindow({
    width: 460,
    height: 360,
    frame: false,
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    alwaysOnTop: true,
    center: true,
    show: false,
    title: 'Starting SBraille v1.0...',
    backgroundColor: '#0b1220',
    icon: getWindowIconPath(),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  splashWindow.loadFile(SPLASH_FILE).catch(() => {});
  splashWindow.once('ready-to-show', () => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.show();
    }
  });
  splashWindow.on('closed', () => {
    splashWindow = null;
  });
  return splashWindow;
}

function closeSplashWindow() {
  if (splashWindow && !splashWindow.isDestroyed()) {
    splashWindow.close();
  }
  splashWindow = null;
}

function readWindowState() {
  const defaults = { width: 1320, height: 860, isMaximized: false };
  try {
    if (!fs.existsSync(WINDOW_STATE_FILE)) return defaults;
    const raw = JSON.parse(fs.readFileSync(WINDOW_STATE_FILE, 'utf8'));
    if (!raw || typeof raw !== 'object') return defaults;
    const width = Number.isFinite(raw.width) ? Math.max(760, Math.min(3840, Math.round(raw.width))) : defaults.width;
    const height = Number.isFinite(raw.height) ? Math.max(540, Math.min(2160, Math.round(raw.height))) : defaults.height;
    const state = { width, height, isMaximized: Boolean(raw.isMaximized) };
    if (Number.isFinite(raw.x) && Number.isFinite(raw.y)) {
      const displays = screen.getAllDisplays();
      const visible = displays.some((d) => {
        const b = d.workArea;
        return raw.x + width > b.x + 80 && raw.x < b.x + b.width - 80 && raw.y + 40 > b.y && raw.y < b.y + b.height - 60;
      });
      if (visible) {
        state.x = Math.round(raw.x);
        state.y = Math.round(raw.y);
      }
    }
    return state;
  } catch {
    return defaults;
  }
}

function saveWindowState(win) {
  if (!win || win.isDestroyed()) return;
  try {
    const isMaximized = win.isMaximized();
    const bounds = isMaximized ? win.getNormalBounds() : win.getBounds();
    fs.mkdirSync(path.dirname(WINDOW_STATE_FILE), { recursive: true });
    fs.writeFileSync(
      WINDOW_STATE_FILE,
      JSON.stringify({
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
        isMaximized
      }),
      'utf8'
    );
  } catch {
    // Non-fatal
  }
}

function extractSupportedFileFromArgv(argv) {
  if (!Array.isArray(argv)) return null;
  for (const arg of argv.slice(1)) {
    if (!arg || typeof arg !== 'string' || arg.startsWith('-')) continue;
    const clean = arg.replace(/^"|"$/g, '').trim();
    if (!clean) continue;
    const ext = path.extname(clean).toLowerCase();
    if (!SUPPORTED_OPEN_EXTS.has(ext)) continue;
    if (fs.existsSync(clean)) {
      try {
        if (fs.statSync(clean).isFile()) return clean;
      } catch {
        // Ignore unreadable paths
      }
    }
  }
  return null;
}

function loadFilePayload(filePath) {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size > MAX_OPEN_FILE_BYTES) {
      return {
        ok: false,
        error: stat.size > MAX_OPEN_FILE_BYTES
          ? 'This file is larger than 10 MB. Please use the in-app File Open dialog for very large books.'
          : 'The selected path is not a readable file.'
      };
    }
    const content = fs.readFileSync(filePath, 'utf8');
    return {
      ok: true,
      name: path.basename(filePath),
      ext: path.extname(filePath).toLowerCase(),
      sizeBytes: stat.size,
      content
    };
  } catch {
    return {
      ok: false,
      error: 'Could not read the selected file. Please check file permissions and try again.'
    };
  }
}

function readRecentFiles() {
  try {
    if (!fs.existsSync(RECENT_FILES_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(RECENT_FILES_FILE, 'utf8'));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry.path === 'string' && typeof entry.name === 'string')
      .slice(0, MAX_RECENT_FILES);
  } catch {
    return [];
  }
}

function recordRecentFile(filePath) {
  if (!filePath || typeof filePath !== 'string') return;
  try {
    const resolved = path.resolve(filePath);
    const entry = {
      path: resolved,
      name: path.basename(resolved),
      ext: path.extname(resolved).toLowerCase(),
      openedAt: new Date().toISOString()
    };
    const next = [entry, ...readRecentFiles().filter((r) => path.resolve(r.path) !== resolved)].slice(0, MAX_RECENT_FILES);
    fs.mkdirSync(path.dirname(RECENT_FILES_FILE), { recursive: true });
    fs.writeFileSync(RECENT_FILES_FILE, JSON.stringify(next, null, 2), 'utf8');
  } catch {
    // Non-fatal
  }
}

function clearRecentFiles() {
  try {
    if (fs.existsSync(RECENT_FILES_FILE)) fs.unlinkSync(RECENT_FILES_FILE);
  } catch {
    // Non-fatal
  }
}

function deliverOpenFile(filePath) {
  const payload = loadFilePayload(filePath);
  if (!payload.ok) return;
  recordRecentFile(filePath);
  if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isLoading()) {
    mainWindow.webContents.send('sbraille:open-file', payload);
  } else {
    pendingOpenFilePayload = payload;
  }
}

function proxyApiToCloud(req, res) {
  const targetUrl = new URL(req.url, CLOUD_API_ORIGIN);
  const forwardedHeaders = { ...req.headers };
  delete forwardedHeaders.origin;
  delete forwardedHeaders.referer;
  delete forwardedHeaders.connection;
  forwardedHeaders.host = targetUrl.host;

  const proxyReq = https.request(
    targetUrl,
    {
      method: req.method,
      headers: forwardedHeaders,
      timeout: 20000
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    }
  );

  proxyReq.on('timeout', () => {
    proxyReq.destroy(new Error('timeout'));
  });

  proxyReq.on('error', () => {
    if (res.headersSent) {
      res.end();
      return;
    }
    res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        ok: false,
        offline: true,
        error: 'SBraille cloud server is unavailable while offline. Local Braille editing, formatting, tables, audio, and exports continue working offline.'
      })
    );
  });

  req.pipe(proxyReq, { end: true });
}

function tryListen(server, port) {
  return new Promise((resolve, reject) => {
    const onError = (err) => {
      server.removeListener('listening', onListening);
      reject(err);
    };
    const onListening = () => {
      server.removeListener('error', onError);
      resolve(server.address().port);
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, '127.0.0.1');
  });
}

async function startLocalOfflineServer() {
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', localOrigin);

    if (reqUrl.pathname.startsWith('/api/')) {
      proxyApiToCloud(req, res);
      return;
    }

    let safeRelPath = decodeURIComponent(reqUrl.pathname);
    if (safeRelPath === '/' || safeRelPath === '') {
      safeRelPath = '/index.html';
    }

    const fullPath = path.normalize(path.join(WWW_DIR, safeRelPath));
    if (!fullPath.startsWith(WWW_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    fs.stat(fullPath, (err, stats) => {
      const fileToServe =
        !err && stats.isFile() ? fullPath : path.join(WWW_DIR, 'index.html');
      const ext = path.extname(fileToServe).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      res.writeHead(200, { 'Content-Type': contentType });
      fs.createReadStream(fileToServe).pipe(res);
    });
  });

  // Use a stable localhost port so localStorage, drafts, settings, and signed offline license passes persist across restarts.
  // Load via http://localhost:<port>/ so Firebase Auth recognizes localhost as an authorized domain automatically.
  let boundPort = null;
  for (let i = 0; i < PORT_FALLBACK_COUNT; i++) {
    try {
      boundPort = await tryListen(server, PREFERRED_PORT + i);
      break;
    } catch (err) {
      if (err && err.code !== 'EADDRINUSE') throw err;
    }
  }
  if (boundPort === null) {
    boundPort = await tryListen(server, 0);
  }
  localOrigin = `http://localhost:${boundPort}`;
  return { server, url: `${localOrigin}/` };
}

function registerIpcHandlers() {
  ipcMain.handle('sbraille:consume-pending-open-file', () => {
    const payload = pendingOpenFilePayload;
    pendingOpenFilePayload = null;
    return payload;
  });

  ipcMain.on('sbraille:set-window-title', (_event, title) => {
    if (mainWindow && !mainWindow.isDestroyed() && typeof title === 'string' && title.trim()) {
      mainWindow.setTitle(title.trim());
    }
  });

  ipcMain.on('sbraille:set-dirty-state', (_event, isDirty) => {
    hasUnsavedChanges = Boolean(isDirty);
  });

  ipcMain.handle('sbraille:toggle-fullscreen', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    const next = !mainWindow.isFullScreen();
    mainWindow.setFullScreen(next);
    return next;
  });

  ipcMain.handle('sbraille:adjust-zoom', (_event, delta) => {
    if (!mainWindow || mainWindow.isDestroyed()) return 100;
    const current = mainWindow.webContents.getZoomLevel();
    const next = Math.max(-1.5, Math.min(3, current + (Number(delta) || 0)));
    mainWindow.webContents.setZoomLevel(next);
    return Math.round(Math.pow(1.2, next) * 100);
  });

  ipcMain.handle('sbraille:reset-zoom', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return 100;
    mainWindow.webContents.setZoomLevel(0);
    return 100;
  });

  ipcMain.handle('sbraille:get-zoom-percent', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return 100;
    return Math.round(Math.pow(1.2, mainWindow.webContents.getZoomLevel()) * 100);
  });

  ipcMain.handle('sbraille:get-app-version', () => app.getVersion());

  ipcMain.handle('sbraille:get-recent-files', () => readRecentFiles());

  ipcMain.handle('sbraille:open-recent-file', (_event, filePath) => {
    if (typeof filePath !== 'string' || !filePath.trim()) {
      return { ok: false, error: 'Invalid recent file path.' };
    }
    const clean = path.resolve(filePath);
    const ext = path.extname(clean).toLowerCase();
    if (!SUPPORTED_OPEN_EXTS.has(ext) || !fs.existsSync(clean)) {
      return { ok: false, error: 'This file was moved or deleted from your computer.' };
    }
    const payload = loadFilePayload(clean);
    if (payload.ok) recordRecentFile(clean);
    return payload;
  });

  ipcMain.handle('sbraille:clear-recent-files', () => {
    clearRecentFiles();
    return true;
  });

  ipcMain.handle('sbraille:minimize-window', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize();
    return true;
  });

  ipcMain.handle('sbraille:toggle-maximize-window', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
      return false;
    }
    mainWindow.maximize();
    return true;
  });

  ipcMain.handle('sbraille:get-library-info', () => {
    const dirs = ensureLibraryDirs();
    let filesCount = 0;
    try {
      const entries = fs.readdirSync(dirs.libraryPath, { withFileTypes: true });
      filesCount = entries.filter((e) => e.isFile()).length;
    } catch {
      filesCount = 0;
    }
    return {
      ok: true,
      libraryPath: dirs.libraryPath,
      tempPath: dirs.tempPath,
      filesCount
    };
  });

  ipcMain.handle('sbraille:save-export-file', (_event, payload) => {
    try {
      const dirs = ensureLibraryDirs();
      const rawName = payload && typeof payload.filename === 'string' ? payload.filename : 'SBraille_Document';
      let bytes = Buffer.alloc(0);
      if (payload && payload.bytes) {
        if (Buffer.isBuffer(payload.bytes)) {
          bytes = payload.bytes;
        } else if (ArrayBuffer.isView(payload.bytes)) {
          bytes = Buffer.from(payload.bytes.buffer, payload.bytes.byteOffset, payload.bytes.byteLength);
        } else if (payload.bytes instanceof ArrayBuffer) {
          bytes = Buffer.from(payload.bytes);
        } else if (typeof payload.bytes.byteLength === 'number') {
          bytes = Buffer.from(new Uint8Array(payload.bytes));
        }
      }
      if (bytes.length === 0) {
        return { ok: false, error: 'Exported file data was empty.' };
      }
      const targetPath = resolveUniqueLibraryPath(dirs.libraryPath, rawName);
      if (!path.resolve(targetPath).startsWith(path.resolve(dirs.libraryPath))) {
        return { ok: false, error: 'Invalid export path.' };
      }
      fs.writeFileSync(targetPath, bytes);
      return { ok: true, filePath: targetPath, filename: path.basename(targetPath) };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : 'Could not save file to SBraille Library.' };
    }
  });

  ipcMain.handle('sbraille:write-temp-file', (_event, payload) => {
    try {
      const dirs = ensureLibraryDirs();
      const safeName = sanitizeLibraryFilename(
        payload && typeof payload.filename === 'string' ? payload.filename : 'active-working-draft.sbraille.json'
      );
      const targetPath = path.join(dirs.tempPath, safeName);
      if (!path.resolve(targetPath).startsWith(path.resolve(dirs.tempPath))) {
        return { ok: false, error: 'Invalid temp file path.' };
      }
      const content = payload && typeof payload.content === 'string' ? payload.content : '';
      fs.writeFileSync(targetPath, content, 'utf8');
      return { ok: true, filePath: targetPath };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : 'Could not write temp file.' };
    }
  });

  ipcMain.handle('sbraille:read-temp-file', (_event, filename) => {
    try {
      const dirs = ensureLibraryDirs();
      const safeName = sanitizeLibraryFilename(filename || 'active-working-draft.sbraille.json');
      const targetPath = path.join(dirs.tempPath, safeName);
      if (!path.resolve(targetPath).startsWith(path.resolve(dirs.tempPath)) || !fs.existsSync(targetPath)) {
        return { ok: false, error: 'Temp file not found.' };
      }
      return { ok: true, content: fs.readFileSync(targetPath, 'utf8') };
    } catch {
      return { ok: false, error: 'Could not read temp file.' };
    }
  });

  ipcMain.handle('sbraille:delete-temp-file', (_event, filename) => {
    try {
      const dirs = ensureLibraryDirs();
      const safeName = sanitizeLibraryFilename(filename || 'active-working-draft.sbraille.json');
      const targetPath = path.join(dirs.tempPath, safeName);
      if (path.resolve(targetPath).startsWith(path.resolve(dirs.tempPath)) && fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
      return { ok: true };
    } catch {
      return { ok: false };
    }
  });

  ipcMain.handle('sbraille:open-library-folder', async () => {
    try {
      const dirs = ensureLibraryDirs();
      await shell.openPath(dirs.libraryPath);
      return { ok: true, libraryPath: dirs.libraryPath };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : 'Could not open SBraille Library folder.' };
    }
  });
}

function createWindow(startUrl) {
  // Keep native Electron menu hidden so Alt+M, Alt+T, Alt+U, Alt+V, Alt+F, Alt+S go directly to SBraille
  // Users access the full accessible desktop Menu Bar inside SBraille via F10 or mouse.
  Menu.setApplicationMenu(null);

  const savedBounds = readWindowState();
  mainWindow = new BrowserWindow({
    ...savedBounds,
    minWidth: 640,
    minHeight: 520,
    title: 'SBraille — Version 1.0',
    backgroundColor: '#0b1220',
    icon: getWindowIconPath(),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: !app.isPackaged
    }
  });

  let revealed = false;
  const revealMainWindow = () => {
    if (revealed || !mainWindow || mainWindow.isDestroyed()) return;
    revealed = true;
    closeSplashWindow();
    if (savedBounds.isMaximized) {
      mainWindow.maximize();
    }
    mainWindow.show();
    mainWindow.focus();
  };

  mainWindow.once('ready-to-show', () => {
    setTimeout(revealMainWindow, 260);
  });
  // Safety net so splash never blocks indefinitely
  setTimeout(revealMainWindow, 9000);

  // Enable WebHID, WebSerial, and WebBluetooth access inside standalone desktop app
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_wc, permission, callback) => {
    const allowed = ['hid', 'serial', 'bluetooth', 'media', 'clipboard-read', 'clipboard-sanitized-write'];
    callback(allowed.includes(permission));
  });
  ses.on('select-hid-device', (event, details, callback) => {
    event.preventDefault();
    callback(details.deviceList && details.deviceList.length > 0 ? details.deviceList[0].deviceId : '');
  });
  ses.on('select-serial-port', (event, portList, _wc, callback) => {
    event.preventDefault();
    callback(portList && portList.length > 0 ? portList[0].portId : '');
  });
  ses.on('select-bluetooth-device', (event, deviceList, callback) => {
    event.preventDefault();
    callback(deviceList && deviceList.length > 0 ? deviceList[0].deviceId : '');
  });

  // Always save browser-triggered downloads directly into ~/Documents/SBraille Library (never open PDF inline)
  ses.on('will-download', (_event, item) => {
    try {
      const dirs = ensureLibraryDirs();
      const targetPath = resolveUniqueLibraryPath(dirs.libraryPath, item.getFilename());
      item.setSavePath(targetPath);
    } catch {
      // Allow default download fallback
    }
  });

  // Allow Firebase Auth / Google Sign-In popups in a clean accessible window;
  // send WhatsApp, Email, GitHub, and other external websites to the default system browser.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isLocalAppUrl(url)) {
      return { action: 'allow' };
    }
    if (isFirebaseAuthPopupUrl(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 520,
          height: 680,
          title: 'Sign In — SBraille Account',
          autoHideMenuBar: true,
          backgroundColor: '#ffffff',
          icon: getWindowIconPath(),
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true
          }
        }
      };
    }
    shell.openExternal(url).catch(() => {});
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    // Never let exported blob/data PDFs or documents navigate/open inside the app window
    if (url.startsWith('blob:') || url.startsWith('data:application/pdf') || url.startsWith('data:application/octet-stream')) {
      event.preventDefault();
      return;
    }
    if (!isLocalAppUrl(url) && !isFirebaseAuthPopupUrl(url)) {
      event.preventDefault();
      shell.openExternal(url).catch(() => {});
    }
  });

  // Low-vision zoom & fullscreen keyboard shortcuts inside standalone desktop window
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (app.isPackaged) {
      const keyUpper = (input.key || '').toUpperCase();
      // Keep F12 available inside SBraille for Save As / Export (Microsoft Word standard).
      // DevTools is already disabled in packaged builds, so keep Ctrl+Shift+C free for Copy Full Braille Output.
      if ((input.control || input.meta) && input.shift && (keyUpper === 'I' || keyUpper === 'J')) {
        event.preventDefault();
        return;
      }
    }
    if ((input.control || input.meta) && (input.key === '=' || input.key === '+')) {
      event.preventDefault();
      const next = Math.min(3, mainWindow.webContents.getZoomLevel() + 0.5);
      mainWindow.webContents.setZoomLevel(next);
    } else if ((input.control || input.meta) && input.key === '-') {
      event.preventDefault();
      const next = Math.max(-1.5, mainWindow.webContents.getZoomLevel() - 0.5);
      mainWindow.webContents.setZoomLevel(next);
    } else if ((input.control || input.meta) && input.key === '0') {
      event.preventDefault();
      mainWindow.webContents.setZoomLevel(0);
    } else if (input.key === 'F11') {
      event.preventDefault();
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
  });

  // Native Windows context menu (right-click or Apps/Shift+F10 key) for seamless editor editing
  mainWindow.webContents.on('context-menu', (_event, params) => {
    const template = [];
    if (params.isEditable) {
      template.push(
        { role: 'undo', enabled: Boolean(params.editFlags && params.editFlags.canUndo) },
        { role: 'redo', enabled: Boolean(params.editFlags && params.editFlags.canRedo) },
        { type: 'separator' },
        { role: 'cut', enabled: Boolean(params.editFlags && params.editFlags.canCut) },
        { role: 'copy', enabled: Boolean(params.editFlags && params.editFlags.canCopy) },
        { role: 'paste', enabled: Boolean(params.editFlags && params.editFlags.canPaste) },
        { role: 'delete', enabled: Boolean(params.editFlags && params.editFlags.canDelete) },
        { type: 'separator' },
        { role: 'selectAll', enabled: Boolean(params.editFlags && params.editFlags.canSelectAll) }
      );
    } else if (params.selectionText && params.selectionText.trim().length > 0) {
      template.push({ role: 'copy' });
    }
    if (template.length > 0) {
      const ctxMenu = Menu.buildFromTemplate(template);
      ctxMenu.popup({ window: mainWindow });
    }
  });

  mainWindow.webContents.on('did-finish-load', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.focus();
      if (pendingOpenFilePayload) {
        const toSend = pendingOpenFilePayload;
        pendingOpenFilePayload = null;
        mainWindow.webContents.send('sbraille:open-file', toSend);
      }
    }
  });

  mainWindow.on('close', (event) => {
    saveWindowState(mainWindow);
    if (hasUnsavedChanges && !forceCloseConfirmed) {
      event.preventDefault();
      dialog
        .showMessageBox(mainWindow, {
          type: 'question',
          title: 'Unsaved Changes — SBraille',
          message: 'You have unsaved changes in your current document.',
          detail: 'Would you like to return to SBraille to save your work, or close anyway?',
          buttons: ['Return to SBraille', 'Close Without Saving'],
          defaultId: 0,
          cancelId: 0
        })
        .then(({ response }) => {
          if (response === 1 && mainWindow && !mainWindow.isDestroyed()) {
            forceCloseConfirmed = true;
            mainWindow.close();
          }
        })
        .catch(() => {});
    }
  });

  mainWindow.loadURL(startUrl);
  mainWindow.on('closed', () => {
    closeSplashWindow();
    mainWindow = null;
    forceCloseConfirmed = false;
  });
}

const initialFileArg = extractSupportedFileFromArgv(process.argv);
if (initialFileArg) {
  const loaded = loadFilePayload(initialFileArg);
  if (loaded.ok) {
    recordRecentFile(initialFileArg);
    pendingOpenFilePayload = loaded;
  }
}

const gotSingleLock = app.requestSingleInstanceLock();
if (!gotSingleLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, commandLine) => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
    const openedPath = extractSupportedFileFromArgv(commandLine);
    if (openedPath) {
      deliverOpenFile(openedPath);
    }
  });

  app.on('open-file', (event, filePath) => {
    event.preventDefault();
    if (filePath && SUPPORTED_OPEN_EXTS.has(path.extname(filePath).toLowerCase())) {
      deliverOpenFile(filePath);
    }
  });

  app.whenReady().then(async () => {
    ensureLibraryDirs();
    registerIpcHandlers();
    createSplashWindow();
    const started = await startLocalOfflineServer();
    localServer = started.server;
    createWindow(started.url);

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow(started.url);
      }
    });
  });

  app.on('window-all-closed', () => {
    if (localServer) {
      localServer.close();
      localServer = null;
    }
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
