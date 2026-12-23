const { app, BrowserWindow, shell, session, Menu } = require('electron');
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const CLOUD_API_ORIGIN = 'https://sbraille.ai.studio';
const WWW_DIR = path.join(__dirname, 'www');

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
  '.brf': 'text/plain; charset=utf-8'
};

let mainWindow = null;
let localServer = null;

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
      timeout: 15000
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

function startLocalOfflineServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');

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

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

function createWindow(startUrl) {
  // Keep menu bar hidden so Alt+M, Alt+T, Alt+U, Alt+V, Alt+F, Alt+S go directly to SBraille
  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 640,
    minHeight: 520,
    title: 'SBraille — Version 1.0',
    backgroundColor: '#0f172a',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: !app.isPackaged
    }
  });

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

  // Open external links (WhatsApp, Email, GitHub) in default system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://127.0.0.1')) {
      return { action: 'allow' };
    }
    shell.openExternal(url).catch(() => {});
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('http://127.0.0.1')) {
      event.preventDefault();
      shell.openExternal(url).catch(() => {});
    }
  });

  // Low-vision zoom & fullscreen keyboard shortcuts inside standalone desktop window
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (app.isPackaged) {
      const keyUpper = (input.key || '').toUpperCase();
      if (
        keyUpper === 'F12' ||
        ((input.control || input.meta) && input.shift && (keyUpper === 'I' || keyUpper === 'J' || keyUpper === 'C'))
      ) {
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

  mainWindow.webContents.on('did-finish-load', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.focus();
    }
  });

  mainWindow.loadURL(startUrl);
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

const gotSingleLock = app.requestSingleInstanceLock();
if (!gotSingleLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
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
