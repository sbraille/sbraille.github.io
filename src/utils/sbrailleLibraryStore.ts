/**
 * Dedicated local "SBraille Library" folder manager and guaranteed file-save helper.
 *
 * - Desktop app (Electron): Automatically creates and uses `~/Documents/SBraille Library`
 *   for exported files and `~/Documents/SBraille Library/Temp` for active working drafts.
 * - Supported Web browsers (File System Access API): Allows linking a local "SBraille Library"
 *   folder once (handle stored in IndexedDB) to save exports and mirror active temp drafts.
 * - Standard Web / Mobile browsers: Always forces a file download (`application/octet-stream`)
 *   so PDFs (including Proofreading PDF), HTML, TXT, SVG, and XML never open inline.
 */

export const SBRAILLE_LIBRARY_FOLDER_NAME = 'SBraille Library';
export const SBRAILLE_TEMP_SUBFOLDER_NAME = 'Temp';
export const ACTIVE_TEMP_DRAFT_FILENAME = 'active-working-draft.sbraille.json';

export interface SaveExportOutcome {
  ok: boolean;
  filename: string;
  method: 'desktop-library' | 'web-library' | 'browser-download';
  savedPath?: string;
}

export interface LocalLibraryStatus {
  supported: boolean;
  mode: 'desktop' | 'web-linked' | 'web-available' | 'download-only';
  folderName: string;
  folderPath?: string;
  tempPath?: string;
  filesCount?: number;
}

interface DesktopLibraryBridge {
  isDesktop?: boolean;
  getLibraryInfo?: () => Promise<{
    ok: boolean;
    libraryPath?: string;
    tempPath?: string;
    filesCount?: number;
  }>;
  saveExportFile?: (payload: {
    filename: string;
    bytes: ArrayBuffer;
  }) => Promise<{ ok: boolean; filePath?: string; filename?: string; error?: string }>;
  writeTempFile?: (payload: {
    filename: string;
    content: string;
  }) => Promise<{ ok: boolean; filePath?: string; error?: string }>;
  readTempFile?: (filename: string) => Promise<{ ok: boolean; content?: string; error?: string }>;
  deleteTempFile?: (filename: string) => Promise<{ ok: boolean }>;
  openLibraryFolder?: () => Promise<{ ok: boolean; libraryPath?: string; error?: string }>;
}

const IDB_NAME = 'sbraille_local_library_v1';
const IDB_STORE = 'handles';
const IDB_DIR_KEY = 'libraryDirHandle';

type FsWritable = {
  write: (data: Blob | string | ArrayBuffer) => Promise<void>;
  close: () => Promise<void>;
};
type FsFileHandle = {
  getFile: () => Promise<File>;
  createWritable: () => Promise<FsWritable>;
};
type FsDirHandle = {
  name: string;
  getDirectoryHandle: (name: string, opts?: { create?: boolean }) => Promise<FsDirHandle>;
  getFileHandle: (name: string, opts?: { create?: boolean }) => Promise<FsFileHandle>;
  removeEntry: (name: string) => Promise<void>;
  queryPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<PermissionState>;
  requestPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<PermissionState>;
};

let cachedWebDirHandle: FsDirHandle | null = null;

function getDesktopBridge(): DesktopLibraryBridge | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { sbrailleDesktop?: DesktopLibraryBridge };
  return w.sbrailleDesktop?.isDesktop ? w.sbrailleDesktop : undefined;
}

export function isWebFolderPickerSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function'
  );
}

function sanitizeLocalFilename(name: string): string {
  const base = (name || 'SBraille_Document')
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '_')
    .replace(/\.+$/g, '')
    .trim();
  return base || 'SBraille_Document';
}

function openHandleDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveDirHandleToIdb(handle: FsDirHandle): Promise<void> {
  const db = await openHandleDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(handle, IDB_DIR_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function loadDirHandleFromIdb(): Promise<FsDirHandle | null> {
  if (cachedWebDirHandle) return cachedWebDirHandle;
  const db = await openHandleDb();
  if (!db) return null;
  const found = await new Promise<FsDirHandle | null>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_DIR_KEY);
      req.onsuccess = () => resolve((req.result as FsDirHandle) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  cachedWebDirHandle = found;
  return found;
}

async function ensureWebDirPermission(
  handle: FsDirHandle,
  interactive: boolean
): Promise<boolean> {
  try {
    if (handle.queryPermission) {
      const current = await handle.queryPermission({ mode: 'readwrite' });
      if (current === 'granted') return true;
      if (!interactive) return false;
    }
    if (interactive && handle.requestPermission) {
      const next = await handle.requestPermission({ mode: 'readwrite' });
      return next === 'granted';
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Prompts the user to pick a parent directory (or their SBraille Library folder) in Web browsers
 * supporting File System Access API. Creates/reuses a subfolder named "SBraille Library" and "Temp".
 */
export async function linkWebLibraryFolder(): Promise<LocalLibraryStatus> {
  const desk = getDesktopBridge();
  if (desk) {
    return getLocalLibraryStatus();
  }
  if (!isWebFolderPickerSupported()) {
    return {
      supported: false,
      mode: 'download-only',
      folderName: SBRAILLE_LIBRARY_FOLDER_NAME,
    };
  }
  const picker = (window as unknown as {
    showDirectoryPicker: (opts?: { id?: string; mode?: 'readwrite'; startIn?: string }) => Promise<FsDirHandle>;
  }).showDirectoryPicker;
  const picked = await picker({
    id: 'sbraille-library',
    mode: 'readwrite',
    startIn: 'documents',
  });
  const libraryDir =
    picked.name.toLowerCase() === SBRAILLE_LIBRARY_FOLDER_NAME.toLowerCase()
      ? picked
      : await picked.getDirectoryHandle(SBRAILLE_LIBRARY_FOLDER_NAME, { create: true });
  // Ensure Temp subfolder exists immediately
  await libraryDir.getDirectoryHandle(SBRAILLE_TEMP_SUBFOLDER_NAME, { create: true });
  cachedWebDirHandle = libraryDir;
  await saveDirHandleToIdb(libraryDir);
  return {
    supported: true,
    mode: 'web-linked',
    folderName: SBRAILLE_LIBRARY_FOLDER_NAME,
    folderPath: libraryDir.name,
    tempPath: `${libraryDir.name}/${SBRAILLE_TEMP_SUBFOLDER_NAME}`,
  };
}

export async function getLocalLibraryStatus(): Promise<LocalLibraryStatus> {
  const desk = getDesktopBridge();
  if (desk?.getLibraryInfo) {
    try {
      const info = await desk.getLibraryInfo();
      return {
        supported: true,
        mode: 'desktop',
        folderName: SBRAILLE_LIBRARY_FOLDER_NAME,
        folderPath: info.libraryPath,
        tempPath: info.tempPath,
        filesCount: info.filesCount,
      };
    } catch {
      return {
        supported: true,
        mode: 'desktop',
        folderName: SBRAILLE_LIBRARY_FOLDER_NAME,
      };
    }
  }
  if (isWebFolderPickerSupported()) {
    const existing = await loadDirHandleFromIdb();
    if (existing) {
      return {
        supported: true,
        mode: 'web-linked',
        folderName: SBRAILLE_LIBRARY_FOLDER_NAME,
        folderPath: existing.name,
        tempPath: `${existing.name}/${SBRAILLE_TEMP_SUBFOLDER_NAME}`,
      };
    }
    return {
      supported: true,
      mode: 'web-available',
      folderName: SBRAILLE_LIBRARY_FOLDER_NAME,
    };
  }
  return {
    supported: false,
    mode: 'download-only',
    folderName: SBRAILLE_LIBRARY_FOLDER_NAME,
  };
}

export async function openLocalLibraryFolder(): Promise<{
  ok: boolean;
  message: string;
}> {
  const desk = getDesktopBridge();
  if (desk?.openLibraryFolder) {
    const res = await desk.openLibraryFolder();
    if (res.ok) {
      return {
        ok: true,
        message: `Opened ${res.libraryPath || SBRAILLE_LIBRARY_FOLDER_NAME}.`,
      };
    }
    return {
      ok: false,
      message: res.error || `Could not open ${SBRAILLE_LIBRARY_FOLDER_NAME}.`,
    };
  }
  if (isWebFolderPickerSupported()) {
    try {
      const status = await linkWebLibraryFolder();
      if (status.mode === 'web-linked') {
        return {
          ok: true,
          message: `${SBRAILLE_LIBRARY_FOLDER_NAME} folder connected. All future exports and temporary working drafts will save inside it.`,
        };
      }
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') {
        return { ok: false, message: 'Folder selection cancelled.' };
      }
      return {
        ok: false,
        message: 'Could not access the chosen folder. Files will continue downloading to your Downloads folder.',
      };
    }
  }
  return {
    ok: false,
    message: `On this browser, exported files are saved directly to your device Downloads folder as ${SBRAILLE_LIBRARY_FOLDER_NAME} exports.`,
  };
}

/**
 * Forces a browser download using `application/octet-stream` so PDFs, HTML, TXT, SVG, and XML
 * ALWAYS save to disk instead of opening inline in a viewer tab.
 */
export function forceBrowserFileDownload(blob: Blob, filename: string): void {
  const safeName = sanitizeLocalFilename(filename);
  // Always override MIME to application/octet-stream for the download trigger so browsers
  // never intercept PDFs (including Proofreading PDF) or HTML/TXT to display them inline.
  const downloadBlob = new Blob([blob], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(downloadBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/**
 * Saves an exported file directly into the dedicated "SBraille Library" folder on Desktop
 * or linked Web folder, falling back to a guaranteed forced download in other browsers/mobile.
 */
export async function saveExportToLibraryOrDownload(
  blob: Blob,
  filename: string
): Promise<SaveExportOutcome> {
  const safeName = sanitizeLocalFilename(filename);

  // 1. Electron Desktop: direct write into ~/Documents/SBraille Library/<filename>
  const desk = getDesktopBridge();
  if (desk?.saveExportFile) {
    try {
      const buf = await blob.arrayBuffer();
      const res = await desk.saveExportFile({ filename: safeName, bytes: buf });
      if (res.ok) {
        return {
          ok: true,
          filename: res.filename || safeName,
          method: 'desktop-library',
          savedPath: res.filePath,
        };
      }
    } catch {
      // Fall through to forced browser download
    }
  }

  // 2. Web File System Access API: write into linked "SBraille Library" folder if granted
  if (isWebFolderPickerSupported()) {
    try {
      const dir = await loadDirHandleFromIdb();
      if (dir && (await ensureWebDirPermission(dir, false))) {
        const fh = await dir.getFileHandle(safeName, { create: true });
        const writable = await fh.createWritable();
        await writable.write(blob);
        await writable.close();
        return {
          ok: true,
          filename: safeName,
          method: 'web-library',
          savedPath: `${SBRAILLE_LIBRARY_FOLDER_NAME}/${safeName}`,
        };
      }
    } catch {
      // Fall through to forced browser download
    }
  }

  // 3. Guaranteed forced download (never opens PDF/HTML/TXT inline)
  forceBrowserFileDownload(blob, safeName);
  return {
    ok: true,
    filename: safeName,
    method: 'browser-download',
  };
}

/**
 * Mirrors an active temporary working document inside `SBraille Library/Temp/`.
 */
export async function writeTempWorkingFile(
  filename: string,
  content: string
): Promise<boolean> {
  const safeName = sanitizeLocalFilename(filename);
  const desk = getDesktopBridge();
  if (desk?.writeTempFile) {
    try {
      const res = await desk.writeTempFile({ filename: safeName, content });
      return Boolean(res.ok);
    } catch {
      return false;
    }
  }
  if (isWebFolderPickerSupported()) {
    try {
      const dir = await loadDirHandleFromIdb();
      if (dir && (await ensureWebDirPermission(dir, false))) {
        const tempDir = await dir.getDirectoryHandle(SBRAILLE_TEMP_SUBFOLDER_NAME, {
          create: true,
        });
        const fh = await tempDir.getFileHandle(safeName, { create: true });
        const writable = await fh.createWritable();
        await writable.write(content);
        await writable.close();
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

export async function readTempWorkingFile(filename: string): Promise<string | null> {
  const safeName = sanitizeLocalFilename(filename);
  const desk = getDesktopBridge();
  if (desk?.readTempFile) {
    try {
      const res = await desk.readTempFile(safeName);
      return res.ok && typeof res.content === 'string' ? res.content : null;
    } catch {
      return null;
    }
  }
  if (isWebFolderPickerSupported()) {
    try {
      const dir = await loadDirHandleFromIdb();
      if (dir && (await ensureWebDirPermission(dir, false))) {
        const tempDir = await dir.getDirectoryHandle(SBRAILLE_TEMP_SUBFOLDER_NAME, {
          create: false,
        });
        const fh = await tempDir.getFileHandle(safeName, { create: false });
        const file = await fh.getFile();
        return await file.text();
      }
    } catch {
      return null;
    }
  }
  return null;
}

export async function deleteTempWorkingFile(filename: string): Promise<void> {
  const safeName = sanitizeLocalFilename(filename);
  const desk = getDesktopBridge();
  if (desk?.deleteTempFile) {
    try {
      await desk.deleteTempFile(safeName);
    } catch {
      // Non-fatal
    }
    return;
  }
  if (isWebFolderPickerSupported()) {
    try {
      const dir = await loadDirHandleFromIdb();
      if (dir && (await ensureWebDirPermission(dir, false))) {
        const tempDir = await dir.getDirectoryHandle(SBRAILLE_TEMP_SUBFOLDER_NAME, {
          create: false,
        });
        await tempDir.removeEntry(safeName);
      }
    } catch {
      // Non-fatal
    }
  }
}
