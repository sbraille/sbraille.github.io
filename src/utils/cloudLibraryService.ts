import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { LiblouisTableId } from '../types/braille';
import { LocalBookmarkItem } from './bookmarksStore';

export interface CloudBrailleDocumentRecord {
  id: string;
  ownerId: string;
  title: string;
  editorMode: 'print' | 'braille';
  tableId: LiblouisTableId;
  printText: string;
  rawAscii: string;
  directInputText: string;
  directBrailleFormat: 'unicode' | 'ascii';
  wordCount: number;
  cellCount: number;
  lastCursorIndex: number;
  lastLine: number;
  lastCol: number;
  lastPage: number;
  bookmarksCount: number;
  deviceLabel: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SaveCloudDocumentPayload {
  docId?: string | null;
  title: string;
  editorMode: 'print' | 'braille';
  tableId: LiblouisTableId;
  printText: string;
  rawAscii: string;
  directInputText: string;
  directBrailleFormat: 'unicode' | 'ascii';
  wordCount: number;
  cellCount: number;
  lastCursorIndex: number;
  lastLine: number;
  lastCol: number;
  lastPage: number;
  bookmarksCount: number;
}

const MAX_TEXT_FIELD_LEN = 250000;
const MAX_TITLE_LEN = 200;
const MAX_TABLE_ID_LEN = 64;
const MAX_DEVICE_LABEL_LEN = 80;
const MAX_BOOKMARK_LABEL_LEN = 120;
const MAX_BOOKMARK_NOTE_LEN = 300;
const MAX_BOOKMARK_EXCERPT_LEN = 160;

export function detectFriendlyDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'Android Phone / Tablet';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iPhone / iPad';
  if (/Windows/i.test(ua)) return 'Windows PC';
  if (/Macintosh|Mac OS/i.test(ua)) return 'Mac';
  if (/Linux/i.test(ua)) return 'Linux Computer';
  return 'Web Browser';
}

export function generateSafeFirestoreId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return Date.now();
}

export async function ensureCloudUserProfile(user: User, lastActiveDocId = ''): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeDisplayName = (user.displayName || 'SBraille User').trim().slice(0, 120);
  const safeLastDoc = lastActiveDocId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        displayName: safeDisplayName,
        lastActiveDocId: safeLastDoc,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (safeLastDoc) {
      await updateDoc(ref, {
        displayName: safeDisplayName,
        lastActiveDocId: safeLastDoc,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveDocumentToCloud(
  user: User,
  payload: SaveCloudDocumentPayload
): Promise<string> {
  const isExisting = Boolean(payload.docId && /^[a-zA-Z0-9_-]{1,128}$/.test(payload.docId));
  const docId = isExisting && payload.docId ? payload.docId : generateSafeFirestoreId('doc');
  const path = `users/${user.uid}/documents/${docId}`;
  const ref = doc(db, 'users', user.uid, 'documents', docId);

  const safeTitle = (payload.title || 'Untitled_Braille_Book').trim().slice(0, MAX_TITLE_LEN) || 'Untitled_Braille_Book';
  const safeTableId = String(payload.tableId || 'ur-pk-g2').trim().slice(0, MAX_TABLE_ID_LEN) || 'ur-pk-g2';
  const safeEditorMode: 'print' | 'braille' = payload.editorMode === 'braille' ? 'braille' : 'print';
  const safeDirectFmt: 'unicode' | 'ascii' = payload.directBrailleFormat === 'ascii' ? 'ascii' : 'unicode';
  const deviceLabel = detectFriendlyDeviceLabel().slice(0, MAX_DEVICE_LABEL_LEN);

  const commonFields = {
    title: safeTitle,
    editorMode: safeEditorMode,
    tableId: safeTableId,
    printText: (payload.printText || '').slice(0, MAX_TEXT_FIELD_LEN),
    rawAscii: (payload.rawAscii || '').slice(0, MAX_TEXT_FIELD_LEN),
    directInputText: (payload.directInputText || '').slice(0, MAX_TEXT_FIELD_LEN),
    directBrailleFormat: safeDirectFmt,
    wordCount: clampInt(payload.wordCount, 0, 500000),
    cellCount: clampInt(payload.cellCount, 0, 500000),
    lastCursorIndex: clampInt(payload.lastCursorIndex, 0, 500000),
    lastLine: clampInt(payload.lastLine, 1, 500000),
    lastCol: clampInt(payload.lastCol, 1, 500000),
    lastPage: clampInt(payload.lastPage, 1, 100000),
    bookmarksCount: clampInt(payload.bookmarksCount, 0, 5000),
    deviceLabel,
    updatedAt: serverTimestamp(),
  };

  try {
    let exists = false;
    if (isExisting) {
      const snap = await getDoc(ref);
      exists = snap.exists();
    }

    if (exists) {
      await updateDoc(ref, commonFields);
    } else {
      await setDoc(ref, {
        ownerId: user.uid,
        ...commonFields,
        createdAt: serverTimestamp(),
      });
    }

    await ensureCloudUserProfile(user, docId);
    return docId;
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function syncResumePositionToCloud(
  user: User,
  docId: string,
  checkpoint: { cursorIndex: number; line: number; col: number; page: number }
): Promise<void> {
  if (!docId || !/^[a-zA-Z0-9_-]{1,128}$/.test(docId)) return;
  const path = `users/${user.uid}/documents/${docId}`;
  const ref = doc(db, 'users', user.uid, 'documents', docId);
  try {
    await updateDoc(ref, {
      lastCursorIndex: clampInt(checkpoint.cursorIndex, 0, 500000),
      lastLine: clampInt(checkpoint.line, 1, 500000),
      lastCol: clampInt(checkpoint.col, 1, 500000),
      lastPage: clampInt(checkpoint.page, 1, 100000),
      deviceLabel: detectFriendlyDeviceLabel().slice(0, MAX_DEVICE_LABEL_LEN),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function renameCloudDocument(
  user: User,
  docId: string,
  nextTitle: string
): Promise<void> {
  const safeTitle = nextTitle.trim().slice(0, MAX_TITLE_LEN);
  if (!safeTitle || !/^[a-zA-Z0-9_-]{1,128}$/.test(docId)) return;
  const path = `users/${user.uid}/documents/${docId}`;
  const ref = doc(db, 'users', user.uid, 'documents', docId);
  try {
    await updateDoc(ref, {
      title: safeTitle,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudDocument(user: User, docId: string): Promise<void> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(docId)) return;
  const path = `users/${user.uid}/documents/${docId}`;
  const docRef = doc(db, 'users', user.uid, 'documents', docId);
  try {
    // Clean up child bookmarks first so no orphaned subcollection docs remain
    const bmCol = collection(db, 'users', user.uid, 'documents', docId, 'bookmarks');
    const bmSnap = await getDocs(query(bmCol, where('ownerId', '==', user.uid), limit(100)));
    for (const bmDoc of bmSnap.docs) {
      await deleteDoc(bmDoc.ref);
    }
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function friendlyCloudLibraryError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error || '');
  const lower = raw.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return 'Cloud Library access requires a verified email address. Please verify your email or sign in with Google.';
  }
  if (lower.includes('requires an index') || lower.includes('failed-precondition')) {
    return 'Cloud Library index is updating. Please refresh in a moment or use your Google Drive SBraille folder.';
  }
  if (lower.includes('offline') || lower.includes('network') || lower.includes('unavailable')) {
    return 'You appear to be offline. Local drafts remain safe on this device until you reconnect.';
  }
  if (raw.startsWith('{') && raw.includes('"error"')) {
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed.error) return friendlyCloudLibraryError(new Error(parsed.error));
    } catch {
      // Fall through
    }
  }
  return raw || 'Unable to sync Cloud Library right now. Please try again.';
}

export function subscribeCloudDocuments(
  user: User,
  onDocs: (docs: CloudBrailleDocumentRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const colPath = `users/${user.uid}/documents`;
  // Avoid combining where('ownerId', '==', ...) with orderBy('updatedAt') because that requires
  // a composite index; sort by updatedAtMs client-side so Cloud Library works out of the box.
  const q = query(
    collection(db, 'users', user.uid, 'documents'),
    where('ownerId', '==', user.uid),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const records: CloudBrailleDocumentRecord[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || user.uid),
            title: String(data.title || 'Untitled_Braille_Book'),
            editorMode: (data.editorMode === 'braille' ? 'braille' : 'print') as 'print' | 'braille',
            tableId: String(data.tableId || 'ur-pk-g2') as LiblouisTableId,
            printText: String(data.printText || ''),
            rawAscii: String(data.rawAscii || ''),
            directInputText: String(data.directInputText || ''),
            directBrailleFormat: (data.directBrailleFormat === 'ascii' ? 'ascii' : 'unicode') as 'unicode' | 'ascii',
            wordCount: Number(data.wordCount || 0),
            cellCount: Number(data.cellCount || 0),
            lastCursorIndex: Number(data.lastCursorIndex || 0),
            lastLine: Math.max(1, Number(data.lastLine || 1)),
            lastCol: Math.max(1, Number(data.lastCol || 1)),
            lastPage: Math.max(1, Number(data.lastPage || 1)),
            bookmarksCount: Number(data.bookmarksCount || 0),
            deviceLabel: String(data.deviceLabel || 'Web Browser'),
            createdAtMs: timestampToMs(data.createdAt),
            updatedAtMs: timestampToMs(data.updatedAt),
          };
        })
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onDocs(records);
    },
    (error) => {
      console.error('Firestore Error: ', colPath, error);
      onError(new Error(friendlyCloudLibraryError(error)));
    }
  );
}

export async function fetchCloudBookmarks(
  user: User,
  docId: string,
  docKey: string
): Promise<LocalBookmarkItem[]> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(docId)) return [];
  const colPath = `users/${user.uid}/documents/${docId}/bookmarks`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'documents', docId, 'bookmarks'),
      where('ownerId', '==', user.uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          docKey,
          label: String(data.label || `Line ${data.line || 1}`),
          note: String(data.note || ''),
          cursorIndex: Number(data.cursorIndex || 0),
          line: Math.max(1, Number(data.line || 1)),
          col: Math.max(1, Number(data.col || 1)),
          page: Math.max(1, Number(data.page || 1)),
          excerpt: String(data.excerpt || ''),
          createdAt: timestampToMs(data.createdAt),
          updatedAt: timestampToMs(data.updatedAt),
          syncedToCloud: true,
        };
      })
      .sort((a, b) => a.cursorIndex - b.cursorIndex || a.createdAt - b.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveCloudBookmark(
  user: User,
  docId: string,
  bookmark: LocalBookmarkItem
): Promise<void> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(docId)) return;
  const safeId = /^[a-zA-Z0-9_-]{1,128}$/.test(bookmark.id)
    ? bookmark.id
    : generateSafeFirestoreId('bm');
  const path = `users/${user.uid}/documents/${docId}/bookmarks/${safeId}`;
  const ref = doc(db, 'users', user.uid, 'documents', docId, 'bookmarks', safeId);

  const safeLabel = (bookmark.label || `Line ${bookmark.line}`).trim().slice(0, MAX_BOOKMARK_LABEL_LEN) || 'Bookmark';
  const safeNote = (bookmark.note || '').trim().slice(0, MAX_BOOKMARK_NOTE_LEN);
  const safeExcerpt = (bookmark.excerpt || '').slice(0, MAX_BOOKMARK_EXCERPT_LEN);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        label: safeLabel,
        note: safeNote,
        cursorIndex: clampInt(bookmark.cursorIndex, 0, 500000),
        line: clampInt(bookmark.line, 1, 500000),
        col: clampInt(bookmark.col, 1, 500000),
        page: clampInt(bookmark.page, 1, 100000),
        excerpt: safeExcerpt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: user.uid,
        docId,
        label: safeLabel,
        note: safeNote,
        cursorIndex: clampInt(bookmark.cursorIndex, 0, 500000),
        line: clampInt(bookmark.line, 1, 500000),
        col: clampInt(bookmark.col, 1, 500000),
        page: clampInt(bookmark.page, 1, 100000),
        excerpt: safeExcerpt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudBookmark(
  user: User,
  docId: string,
  bookmarkId: string,
  nextCount: number
): Promise<void> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(docId) || !/^[a-zA-Z0-9_-]{1,128}$/.test(bookmarkId)) return;
  const path = `users/${user.uid}/documents/${docId}/bookmarks/${bookmarkId}`;
  const bmRef = doc(db, 'users', user.uid, 'documents', docId, 'bookmarks', bookmarkId);
  const docRef = doc(db, 'users', user.uid, 'documents', docId);
  try {
    await deleteDoc(bmRef);
    await updateDoc(docRef, {
      bookmarksCount: clampInt(nextCount, 0, 5000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
