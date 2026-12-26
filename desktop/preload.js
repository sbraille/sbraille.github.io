const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sbrailleDesktop', {
  isDesktop: true,
  platform: process.platform,
  consumePendingOpenFile: () => ipcRenderer.invoke('sbraille:consume-pending-open-file'),
  onOpenFile: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('sbraille:open-file', listener);
    return () => ipcRenderer.removeListener('sbraille:open-file', listener);
  },
  setWindowTitle: (title) => {
    if (typeof title === 'string') {
      ipcRenderer.send('sbraille:set-window-title', title.slice(0, 160));
    }
  },
  setDirtyState: (isDirty) => {
    ipcRenderer.send('sbraille:set-dirty-state', Boolean(isDirty));
  },
  toggleFullscreen: () => ipcRenderer.invoke('sbraille:toggle-fullscreen'),
  adjustZoom: (delta) => ipcRenderer.invoke('sbraille:adjust-zoom', Number(delta) || 0),
  resetZoom: () => ipcRenderer.invoke('sbraille:reset-zoom'),
  getZoomPercent: () => ipcRenderer.invoke('sbraille:get-zoom-percent'),
  getAppVersion: () => ipcRenderer.invoke('sbraille:get-app-version'),
  getRecentFiles: () => ipcRenderer.invoke('sbraille:get-recent-files'),
  openRecentFile: (filePath) =>
    typeof filePath === 'string'
      ? ipcRenderer.invoke('sbraille:open-recent-file', filePath)
      : Promise.resolve({ ok: false, error: 'Invalid path' }),
  clearRecentFiles: () => ipcRenderer.invoke('sbraille:clear-recent-files'),
  minimizeWindow: () => ipcRenderer.invoke('sbraille:minimize-window'),
  toggleMaximizeWindow: () => ipcRenderer.invoke('sbraille:toggle-maximize-window'),
  getLibraryInfo: () => ipcRenderer.invoke('sbraille:get-library-info'),
  saveExportFile: (payload) => ipcRenderer.invoke('sbraille:save-export-file', payload),
  writeTempFile: (payload) => ipcRenderer.invoke('sbraille:write-temp-file', payload),
  readTempFile: (filename) => ipcRenderer.invoke('sbraille:read-temp-file', filename),
  deleteTempFile: (filename) => ipcRenderer.invoke('sbraille:delete-temp-file', filename),
  openLibraryFolder: () => ipcRenderer.invoke('sbraille:open-library-folder'),
});
