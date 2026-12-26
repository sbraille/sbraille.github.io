import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Cloud,
  CloudUpload,
  FolderOpen,
  LogOut,
  Search,
  Trash2,
  Edit3,
  Check,
  X,
  RefreshCw,
  Laptop,
  Bookmark,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  CloudBrailleDocumentRecord,
  ensureCloudUserProfile,
} from '../utils/cloudLibraryService';
import {
  DriveFileRecord,
  DriveFolderInfo,
} from '../utils/googleDriveService';
import { getTableMetaById } from '../utils/liblouisTables';
import { FirebaseAuthPanel } from './FirebaseAuthPanel';

interface CloudLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  cloudUser: User | null;
  authReady: boolean;
  documents: CloudBrailleDocumentRecord[];
  isLoadingDocs: boolean;
  isSyncingNow: boolean;
  syncError: string | null;
  activeCloudDocId: string | null;
  currentDocumentTitle: string;
  hasActiveDocument: boolean;
  autoCloudSync: boolean;
  onToggleAutoCloudSync: (enabled: boolean) => void;
  onSignInGoogle?: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onSaveCurrentToCloud: (asNewCopy?: boolean) => Promise<void>;
  onOpenCloudDocument: (doc: CloudBrailleDocumentRecord) => Promise<void>;
  onRenameCloudDocument: (docId: string, nextTitle: string) => Promise<void>;
  onDeleteCloudDocument: (docId: string) => Promise<void>;
  // Google Drive dedicated SBraille folder props
  driveConnected?: boolean;
  driveFolder?: DriveFolderInfo | null;
  driveFiles?: DriveFileRecord[];
  driveLoading?: boolean;
  driveBusy?: boolean;
  driveError?: string | null;
  onConnectGoogleDrive?: () => Promise<void>;
  onRefreshGoogleDrive?: () => Promise<void>;
  onSaveCurrentToDrive?: (overwriteFileId?: string) => Promise<void>;
  onOpenDriveFile?: (file: DriveFileRecord) => Promise<void>;
  onDeleteDriveFile?: (fileId: string) => Promise<void>;
}

function formatDateLabel(ms: number): string {
  try {
    const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return new Date(ms).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'Recently';
  }
}

export const CloudLibraryModal: React.FC<CloudLibraryModalProps> = ({
  isOpen,
  onClose,
  cloudUser,
  authReady,
  documents,
  isLoadingDocs,
  isSyncingNow,
  syncError,
  activeCloudDocId,
  currentDocumentTitle,
  hasActiveDocument,
  autoCloudSync,
  onToggleAutoCloudSync,
  onSignInGoogle,
  onSignOutGoogle,
  onSaveCurrentToCloud,
  onOpenCloudDocument,
  onRenameCloudDocument,
  onDeleteCloudDocument,
  driveConnected = false,
  driveFolder = null,
  driveFiles = [],
  driveLoading = false,
  driveBusy = false,
  driveError = null,
  onConnectGoogleDrive,
  onRefreshGoogleDrive,
  onSaveCurrentToDrive,
  onOpenDriveFile,
  onDeleteDriveFile,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDriveDeleteId, setConfirmDriveDeleteId] = useState<string | null>(null);
  const [confirmDriveOverwriteFile, setConfirmDriveOverwriteFile] = useState<DriveFileRecord | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLocalError(null);
    setRenamingId(null);
    setConfirmDeleteId(null);
    const t = setTimeout(() => closeBtnRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter((d) => {
      const tableMeta = getTableMetaById(d.tableId);
      return (
        d.title.toLowerCase().includes(q) ||
        tableMeta.name.toLowerCase().includes(q) ||
        tableMeta.language.toLowerCase().includes(q) ||
        d.deviceLabel.toLowerCase().includes(q)
      );
    });
  }, [documents, searchQuery]);

  if (!isOpen) return null;

  const handleCloudAuthenticated = async (user: User) => {
    setLocalError(null);
    try {
      await ensureCloudUserProfile(user);
    } catch {
      // Non-blocking: App auth listener also ensures profile sync
    }
    if (onRefreshGoogleDrive && user.providerData.some((p) => p.providerId === 'google.com')) {
      try {
        await onRefreshGoogleDrive();
      } catch {
        // Non-blocking: user can click Connect Google Drive anytime
      }
    }
  };

  const handleOpenDoc = async (doc: CloudBrailleDocumentRecord) => {
    setOpeningId(doc.id);
    setLocalError(null);
    try {
      await onOpenCloudDocument(doc);
      onClose();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to open cloud document.');
    } finally {
      setOpeningId(null);
    }
  };

  const combinedError = localError || syncError;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-library-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] bg-slate-900 border-2 border-sky-400/80 rounded-2xl shadow-2xl text-white flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-700 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2
              id="cloud-library-title"
              className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2"
            >
              <Cloud className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
              <span>Cloud Document Library &amp; Cross-Device Sync</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              Save books, resume positions, and bookmarks to continue seamlessly on desktop, laptop, or phone.
            </p>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold text-sm flex items-center gap-1.5 min-h-[44px] shrink-0 cursor-pointer"
            aria-label="Close Cloud Document Library"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {combinedError && (
            <div
              role="alert"
              className="bg-rose-950/60 border border-rose-400/80 rounded-xl px-4 py-3 text-sm text-rose-200 flex items-start gap-2.5"
            >
              <AlertCircle className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{combinedError}</span>
            </div>
          )}

          {!authReady ? (
            <div className="py-10 text-center text-sm text-slate-300">
              Checking your cloud sync session...
            </div>
          ) : !cloudUser ? (
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5 max-w-lg mx-auto">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/50 flex items-center justify-center mx-auto">
                  <Cloud className="w-6 h-6 text-sky-400" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-extrabold text-white">
                  Sign in to Sync Your Braille Library Across Devices
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Use Google, Email &amp; Password, or a one-click Passwordless Email Link to save books, resume
                  positions, and bookmarks permanently across all your devices.
                </p>
              </div>
              <FirebaseAuthPanel
                compact
                requireVerifiedEmail
                onAuthenticated={handleCloudAuthenticated}
                onError={(msg) => setLocalError(msg)}
                onStatus={() => setLocalError(null)}
                googleButtonId="sbraille-cloud-google-signin-btn"
              />
            </div>
          ) : (
            <>
              {/* Account Bar & Active Document Save Strip */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                      <span className="truncate">{cloudUser.displayName || 'Connected Account'}</span>
                    </div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">
                      {cloudUser.email} · {documents.length} synced {documents.length === 1 ? 'book' : 'books'}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 min-h-[40px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoCloudSync}
                        onChange={(e) => onToggleAutoCloudSync(e.target.checked)}
                        className="w-4 h-4 rounded text-amber-400"
                      />
                      <span>Auto-Sync Open Cloud Book</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        void onSignOutGoogle();
                      }}
                      className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 min-h-[40px] cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>

                {hasActiveDocument && (
                  <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="text-xs text-slate-400">Currently Open in Transcriber</div>
                      <div className="text-sm font-bold text-amber-300 truncate max-w-md">
                        {currentDocumentTitle || 'Untitled_Braille_Book'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        disabled={isSyncingNow}
                        onClick={() => {
                          void onSaveCurrentToCloud(false);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-extrabold text-sm flex items-center gap-2 min-h-[44px] whitespace-nowrap cursor-pointer"
                      >
                        {isSyncingNow ? (
                          <RefreshCw className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                        ) : (
                          <CloudUpload className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          {isSyncingNow
                            ? 'Syncing...'
                            : activeCloudDocId
                            ? 'Sync Changes Now'
                            : 'Save Current Book to Cloud'}
                        </span>
                      </button>

                      {activeCloudDocId && (
                        <button
                          type="button"
                          disabled={isSyncingNow}
                          onClick={() => {
                            void onSaveCurrentToCloud(true);
                          }}
                          className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-60 border border-slate-600 text-white font-bold text-xs sm:text-sm min-h-[44px] whitespace-nowrap cursor-pointer"
                        >
                          Save as New Copy
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Google Drive SBraille Folder Section */}
              {onConnectGoogleDrive && (
                <section
                  aria-labelledby="google-drive-section-heading"
                  className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3
                        id="google-drive-section-heading"
                        className="text-sm font-bold text-white flex items-center gap-2"
                      >
                        <Cloud className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>Google Drive — SBraille Folder</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {driveConnected && driveFolder
                          ? `Connected · Files are stored in your Google Drive folder "${driveFolder.folderName}".`
                          : 'Connect Google Drive to automatically create your SBraille folder and store books in your own Drive.'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!driveConnected ? (
                        <button
                          type="button"
                          disabled={driveBusy}
                          onClick={() => {
                            void onConnectGoogleDrive();
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs min-h-[40px] cursor-pointer"
                        >
                          {driveBusy ? 'Connecting...' : 'Connect Google Drive'}
                        </button>
                      ) : (
                        <>
                          {onRefreshGoogleDrive && (
                            <button
                              type="button"
                              disabled={driveLoading || driveBusy}
                              onClick={() => {
                                void onRefreshGoogleDrive();
                              }}
                              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 min-h-[40px] cursor-pointer"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${driveLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                              <span>Refresh</span>
                            </button>
                          )}
                          {hasActiveDocument && onSaveCurrentToDrive && (
                            <button
                              type="button"
                              disabled={driveBusy}
                              onClick={() => {
                                const safeBase = (currentDocumentTitle || 'Untitled_Braille_Book')
                                  .replace(/[<>:"/\\|?*]/g, '_')
                                  .trim();
                                const targetName = `${safeBase}.sbraille.json`;
                                const existing = driveFiles.find(
                                  (f) => f.name.toLowerCase() === targetName.toLowerCase()
                                );
                                if (existing) {
                                  setConfirmDriveOverwriteFile(existing);
                                } else {
                                  void onSaveCurrentToDrive();
                                }
                              }}
                              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 min-h-[40px] cursor-pointer"
                            >
                              <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{driveBusy ? 'Saving...' : 'Save to Google Drive'}</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {driveError && (
                    <div role="alert" className="text-xs text-rose-300 bg-rose-950/50 border border-rose-500/40 rounded-lg px-3 py-2">
                      {driveError}
                    </div>
                  )}

                  {confirmDriveOverwriteFile && onSaveCurrentToDrive && (
                    <div
                      role="alertdialog"
                      aria-label="Confirm overwriting existing Google Drive file"
                      className="bg-amber-950/40 border border-amber-400/60 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-amber-100">
                        &ldquo;{confirmDriveOverwriteFile.name}&rdquo; already exists in your Google Drive SBraille folder. Replace it?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDriveOverwriteFile(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const targetId = confirmDriveOverwriteFile.id;
                            setConfirmDriveOverwriteFile(null);
                            void onSaveCurrentToDrive(targetId);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold cursor-pointer"
                        >
                          Replace File
                        </button>
                      </div>
                    </div>
                  )}

                  {driveConnected && (
                    driveLoading ? (
                      <div className="text-xs text-slate-400 py-2">Loading files from your SBraille folder...</div>
                    ) : driveFiles.length === 0 ? (
                      <div className="text-xs text-slate-400 py-1">
                        Your Google Drive SBraille folder is ready and currently empty.
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-800 border border-slate-800 rounded-lg overflow-hidden">
                        {driveFiles.map((file) => {
                          const confirming = confirmDriveDeleteId === file.id;
                          return (
                            <li
                              key={file.id}
                              className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-slate-900/60"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-white truncate">{file.name}</div>
                                <div className="text-slate-400">
                                  Updated {new Date(file.modifiedTime).toLocaleDateString()}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {onOpenDriveFile && (
                                  <button
                                    type="button"
                                    disabled={driveBusy}
                                    onClick={() => {
                                      void onOpenDriveFile(file);
                                      onClose();
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold cursor-pointer min-h-[34px]"
                                  >
                                    Open
                                  </button>
                                )}
                                {onDeleteDriveFile && (
                                  confirming ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        void onDeleteDriveFile(file.id);
                                        setConfirmDriveDeleteId(null);
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold cursor-pointer min-h-[34px]"
                                    >
                                      Confirm Delete
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDriveDeleteId(file.id)}
                                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 border border-slate-700 text-rose-300 cursor-pointer min-h-[34px] min-w-[34px] flex items-center justify-center"
                                      aria-label={`Delete ${file.name} from Google Drive`}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  )
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )
                  )}
                </section>
              )}

              {/* Search Filter */}
              <div className="flex items-center gap-2 bg-slate-950 border border-slate-700 focus-within:border-sky-400 rounded-xl px-3">
                <Search className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <label htmlFor="cloud-library-search" className="sr-only">
                  Search your saved cloud Braille books
                </label>
                <input
                  id="cloud-library-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search saved books by title, language, table, or device..."
                  className="flex-1 bg-transparent py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none min-h-[44px]"
                />
              </div>

              {/* Document List */}
              {isLoadingDocs ? (
                <div className="space-y-2.5" aria-busy="true">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-20 rounded-xl bg-slate-950 border border-slate-800 animate-pulse"
                    />
                  ))}
                </div>
              ) : filteredDocs.length === 0 ? (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-8 text-center space-y-2">
                  <p className="text-sm font-bold text-slate-200">
                    {documents.length === 0
                      ? 'Your Cloud Document Library is empty.'
                      : 'No cloud books matched your search.'}
                  </p>
                  <p className="text-xs text-slate-400">
                    {documents.length === 0
                      ? 'Click "Save Current Book to Cloud" above to store your work and sync it across devices.'
                      : 'Try clearing the search box to see all saved books.'}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-800 border border-slate-800 rounded-xl bg-slate-950 overflow-hidden">
                  {filteredDocs.map((doc) => {
                    const tableMeta = getTableMetaById(doc.tableId);
                    const isCurrent = activeCloudDocId === doc.id;
                    const isRenaming = renamingId === doc.id;
                    const isConfirmingDelete = confirmDeleteId === doc.id;
                    const isOpening = openingId === doc.id;

                    return (
                      <li
                        key={doc.id}
                        className={`p-4 transition ${
                          isCurrent ? 'bg-sky-950/35' : 'hover:bg-slate-900/60'
                        }`}
                      >
                        {isRenaming ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              maxLength={200}
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              aria-label="New document title"
                              className="flex-1 min-w-[200px] bg-slate-900 border border-amber-400 rounded-lg px-3 py-2 text-sm text-white min-h-[42px] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold min-h-[42px] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const trimmed = renameValue.trim();
                                if (trimmed) {
                                  void onRenameCloudDocument(doc.id, trimmed);
                                }
                                setRenamingId(null);
                              }}
                              className="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1 min-h-[42px] cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Save Title</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-baseline gap-2 min-w-0">
                                <span className="text-sm sm:text-base font-bold text-white truncate">
                                  {doc.title}
                                </span>
                                {isCurrent && (
                                  <span className="text-xs font-bold text-emerald-300 shrink-0">
                                    Open Now
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-300 tabular-nums">
                                <span className="text-amber-300 font-semibold">{tableMeta.name}</span>
                                <span className="text-slate-600" aria-hidden="true">·</span>
                                <span>{doc.wordCount.toLocaleString()} words</span>
                                <span className="text-slate-600" aria-hidden="true">·</span>
                                <span>{doc.cellCount.toLocaleString()} cells</span>
                              </div>

                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400 tabular-nums">
                                <span className="text-sky-300 font-semibold">
                                  Resume: Line {doc.lastLine}, Page {doc.lastPage}
                                </span>
                                <span className="text-slate-600" aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Bookmark className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  <span>
                                    {doc.bookmarksCount} {doc.bookmarksCount === 1 ? 'bookmark' : 'bookmarks'}
                                  </span>
                                </span>
                                <span className="text-slate-600" aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Laptop className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  <span>{doc.deviceLabel}</span>
                                </span>
                                <span className="text-slate-600" aria-hidden="true">·</span>
                                <span>{formatDateLabel(doc.updatedAtMs)}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={isOpening}
                                onClick={() => {
                                  void handleOpenDoc(doc);
                                }}
                                className="px-3.5 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-1.5 min-h-[42px] whitespace-nowrap cursor-pointer"
                                aria-label={`Open and resume ${doc.title} at line ${doc.lastLine}, page ${doc.lastPage}`}
                              >
                                <FolderOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>{isOpening ? 'Opening...' : 'Open & Resume'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setRenamingId(doc.id);
                                  setRenameValue(doc.title);
                                  setConfirmDeleteId(null);
                                }}
                                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 min-h-[42px] min-w-[42px] flex items-center justify-center cursor-pointer"
                                aria-label={`Rename ${doc.title}`}
                                title="Rename book"
                              >
                                <Edit3 className="w-4 h-4" aria-hidden="true" />
                              </button>

                              {isConfirmingDelete ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    void onDeleteCloudDocument(doc.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2.5 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs min-h-[42px] whitespace-nowrap cursor-pointer"
                                >
                                  Confirm Delete
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(doc.id)}
                                  className="p-2 rounded-lg bg-slate-800 hover:bg-rose-950 border border-slate-700 hover:border-rose-500 text-rose-300 min-h-[42px] min-w-[42px] flex items-center justify-center cursor-pointer"
                                  aria-label={`Delete ${doc.title} from cloud`}
                                  title="Delete from cloud"
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
