/**
 * Smart Auto-Bookmark & "Resume Where I Left Off" Local Store
 * Tracks per-document resume checkpoints (cursor index, line, column, Braille page, excerpt)
 * and named user bookmarks locally (offline-first) while seamlessly syncing with Firestore
 * whenever a document is linked to the Cloud Document Library.
 */

export interface ResumeCheckpoint {
  docKey: string;
  title: string;
  cursorIndex: number;
  line: number;
  col: number;
  page: number;
  excerpt: string;
  updatedAt: number;
}

export interface LocalBookmarkItem {
  id: string;
  docKey: string;
  label: string;
  note: string;
  cursorIndex: number;
  line: number;
  col: number;
  page: number;
  excerpt: string;
  createdAt: number;
  updatedAt: number;
  syncedToCloud?: boolean;
}

const RESUME_MAP_KEY = 'sbraille_resume_checkpoints_v1';
const BOOKMARKS_MAP_KEY = 'sbraille_document_bookmarks_v1';
const MAX_STORED_CHECKPOINTS = 80;
const MAX_BOOKMARKS_PER_DOC = 100;

/**
 * Generates a stable, Firestore-safe document key from either a cloudDocId or normalized title.
 */
export function makeDocumentBookmarkKey(title: string, cloudDocId?: string | null): string {
  if (cloudDocId && /^[a-zA-Z0-9_-]{1,128}$/.test(cloudDocId)) {
    return `cloud_${cloudDocId}`;
  }
  const clean = (title || 'Untitled_Braille_Book')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .slice(0, 96);
  return `local_${clean || 'untitled'}`;
}

export function extractLineExcerptAt(text: string, cursorIndex: number): string {
  if (!text) return '';
  const safeIdx = Math.max(0, Math.min(cursorIndex, text.length));
  let lineStart = text.lastIndexOf('\n', Math.max(0, safeIdx - 1));
  lineStart = lineStart === -1 ? 0 : lineStart + 1;
  let lineEnd = text.indexOf('\n', safeIdx);
  if (lineEnd === -1) lineEnd = text.length;
  const line = text.slice(lineStart, lineEnd).trim();
  return line.length > 140 ? `${line.slice(0, 137)}...` : line;
}

function readCheckpointMap(): Record<string, ResumeCheckpoint> {
  try {
    const raw = localStorage.getItem(RESUME_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeCheckpointMap(map: Record<string, ResumeCheckpoint>): void {
  try {
    const entries = Object.entries(map)
      .sort((a, b) => (b[1]?.updatedAt || 0) - (a[1]?.updatedAt || 0))
      .slice(0, MAX_STORED_CHECKPOINTS);
    localStorage.setItem(RESUME_MAP_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage quota issues
  }
}

export function saveResumeCheckpoint(checkpoint: ResumeCheckpoint): void {
  const map = readCheckpointMap();
  map[checkpoint.docKey] = {
    ...checkpoint,
    cursorIndex: Math.max(0, Math.floor(checkpoint.cursorIndex)),
    line: Math.max(1, Math.floor(checkpoint.line)),
    col: Math.max(1, Math.floor(checkpoint.col)),
    page: Math.max(1, Math.floor(checkpoint.page)),
    excerpt: (checkpoint.excerpt || '').slice(0, 160),
    updatedAt: checkpoint.updatedAt || Date.now(),
  };
  writeCheckpointMap(map);
}

export function getResumeCheckpoint(docKey: string): ResumeCheckpoint | null {
  const map = readCheckpointMap();
  return map[docKey] || null;
}

export function listRecentResumeCheckpoints(): ResumeCheckpoint[] {
  const map = readCheckpointMap();
  return Object.values(map).sort((a, b) => b.updatedAt - a.updatedAt);
}

function readBookmarksMap(): Record<string, LocalBookmarkItem[]> {
  try {
    const raw = localStorage.getItem(BOOKMARKS_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeBookmarksMap(map: Record<string, LocalBookmarkItem[]>): void {
  try {
    localStorage.setItem(BOOKMARKS_MAP_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues
  }
}

export function getDocumentBookmarks(docKey: string): LocalBookmarkItem[] {
  const map = readBookmarksMap();
  const list = Array.isArray(map[docKey]) ? map[docKey] : [];
  return [...list].sort((a, b) => a.cursorIndex - b.cursorIndex || a.createdAt - b.createdAt);
}

export function saveDocumentBookmarks(docKey: string, items: LocalBookmarkItem[]): LocalBookmarkItem[] {
  const map = readBookmarksMap();
  const sanitized = items
    .slice(0, MAX_BOOKMARKS_PER_DOC)
    .sort((a, b) => a.cursorIndex - b.cursorIndex || a.createdAt - b.createdAt);
  map[docKey] = sanitized;
  writeBookmarksMap(map);
  return sanitized;
}

export function addLocalBookmark(
  docKey: string,
  input: Omit<LocalBookmarkItem, 'id' | 'docKey' | 'createdAt' | 'updatedAt'> & { id?: string }
): LocalBookmarkItem {
  const existing = getDocumentBookmarks(docKey);
  const now = Date.now();
  const id =
    input.id && /^[a-zA-Z0-9_-]{1,128}$/.test(input.id)
      ? input.id
      : `bm_${now.toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  const item: LocalBookmarkItem = {
    id,
    docKey,
    label: (input.label || `Line ${input.line}`).trim().slice(0, 120),
    note: (input.note || '').trim().slice(0, 300),
    cursorIndex: Math.max(0, Math.floor(input.cursorIndex)),
    line: Math.max(1, Math.floor(input.line)),
    col: Math.max(1, Math.floor(input.col)),
    page: Math.max(1, Math.floor(input.page)),
    excerpt: (input.excerpt || '').slice(0, 160),
    createdAt: now,
    updatedAt: now,
    syncedToCloud: Boolean(input.syncedToCloud),
  };

  saveDocumentBookmarks(docKey, [...existing.filter((b) => b.id !== id), item]);
  return item;
}

export function updateLocalBookmark(
  docKey: string,
  bookmarkId: string,
  updates: { label?: string; note?: string; syncedToCloud?: boolean }
): LocalBookmarkItem | null {
  const existing = getDocumentBookmarks(docKey);
  let updatedItem: LocalBookmarkItem | null = null;
  const next = existing.map((b) => {
    if (b.id !== bookmarkId) return b;
    updatedItem = {
      ...b,
      label: updates.label !== undefined ? updates.label.trim().slice(0, 120) || b.label : b.label,
      note: updates.note !== undefined ? updates.note.trim().slice(0, 300) : b.note,
      syncedToCloud: updates.syncedToCloud !== undefined ? updates.syncedToCloud : b.syncedToCloud,
      updatedAt: Date.now(),
    };
    return updatedItem;
  });
  saveDocumentBookmarks(docKey, next);
  return updatedItem;
}

export function removeLocalBookmark(docKey: string, bookmarkId: string): LocalBookmarkItem[] {
  const existing = getDocumentBookmarks(docKey);
  return saveDocumentBookmarks(
    docKey,
    existing.filter((b) => b.id !== bookmarkId)
  );
}
