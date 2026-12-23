import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkPlus,
  X,
  ArrowRight,
  Trash2,
  Edit3,
  Check,
  History,
  Cloud,
  HardDrive,
} from 'lucide-react';
import { LocalBookmarkItem, ResumeCheckpoint } from '../utils/bookmarksStore';

interface BookmarksPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentTitle: string;
  currentLine: number;
  currentCol: number;
  currentPage: number;
  currentExcerpt: string;
  resumeCheckpoint: ResumeCheckpoint | null;
  bookmarks: LocalBookmarkItem[];
  isCloudSynced: boolean;
  onAddBookmark: (label: string, note: string) => void;
  onJumpToPosition: (cursorIndex: number, line: number, col: number, page: number, label: string) => void;
  onUpdateBookmark: (bookmarkId: string, label: string, note: string) => void;
  onDeleteBookmark: (bookmarkId: string) => void;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export const BookmarksPanelModal: React.FC<BookmarksPanelModalProps> = ({
  isOpen,
  onClose,
  documentTitle,
  currentLine,
  currentCol,
  currentPage,
  currentExcerpt,
  resumeCheckpoint,
  bookmarks,
  isCloudSynced,
  onAddBookmark,
  onJumpToPosition,
  onUpdateBookmark,
  onDeleteBookmark,
}) => {
  const [newLabel, setNewLabel] = useState('');
  const [newNote, setNewNote] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editNote, setEditNote] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const labelInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNewLabel(`Line ${currentLine} · Page ${currentPage}`);
    setNewNote('');
    setEditingId(null);
    setConfirmDeleteId(null);
    const t = setTimeout(() => {
      labelInputRef.current?.focus();
      labelInputRef.current?.select();
    }, 50);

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
  }, [isOpen, currentLine, currentPage, onClose]);

  if (!isOpen) return null;

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newLabel.trim() || `Line ${currentLine} · Page ${currentPage}`;
    onAddBookmark(trimmed, newNote.trim());
    setNewLabel(`Line ${currentLine} · Page ${currentPage}`);
    setNewNote('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bookmarks-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] bg-slate-900 border-2 border-amber-400/80 rounded-2xl shadow-2xl text-white flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-700 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2
              id="bookmarks-modal-title"
              className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2"
            >
              <Bookmark className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
              <span>Bookmarks &amp; Resume Position</span>
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-slate-300 tabular-nums">
              <span className="truncate max-w-[260px] font-semibold text-white">{documentTitle}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>
                Cursor: Line {currentLine}, Col {currentCol}, Page {currentPage}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                {isCloudSynced ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Cloud Synced</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="w-3.5 h-3.5 shrink-0 text-sky-300" aria-hidden="true" />
                    <span className="text-sky-300">Saved Locally</span>
                  </>
                )}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold text-sm flex items-center gap-1.5 min-h-[44px] shrink-0 cursor-pointer"
            aria-label="Close Bookmarks and Resume dialog"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Smart Auto-Bookmark / Resume Where I Left Off */}
          {resumeCheckpoint && (
            <section
              aria-labelledby="resume-checkpoint-heading"
              className="bg-slate-950 border border-slate-700 rounded-xl p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <h3
                    id="resume-checkpoint-heading"
                    className="text-sm font-bold text-amber-300 flex items-center gap-1.5"
                  >
                    <History className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Auto-Saved Resume Point</span>
                  </h3>
                  <div className="text-xs sm:text-sm text-slate-300 tabular-nums">
                    Line {resumeCheckpoint.line} · Col {resumeCheckpoint.col} · Page{' '}
                    {resumeCheckpoint.page} · Saved {formatRelativeTime(resumeCheckpoint.updatedAt)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onJumpToPosition(
                      resumeCheckpoint.cursorIndex,
                      resumeCheckpoint.line,
                      resumeCheckpoint.col,
                      resumeCheckpoint.page,
                      'Last saved position'
                    );
                    onClose();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center gap-1.5 min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Jump Here</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
              {resumeCheckpoint.excerpt && (
                <p
                  dir="auto"
                  className="text-xs sm:text-sm text-slate-300 bg-slate-900/90 border border-slate-800 rounded-lg px-3 py-2 truncate"
                >
                  {resumeCheckpoint.excerpt}
                </p>
              )}
            </section>
          )}

          {/* Add New Named Bookmark Form */}
          <form onSubmit={handleSubmitNew} className="space-y-3 border-b border-slate-800 pb-5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BookmarkPlus className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Add Bookmark at Current Cursor (Line {currentLine}, Page {currentPage})</span>
            </h3>

            {currentExcerpt && (
              <p
                dir="auto"
                className="text-xs text-slate-300 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 truncate"
              >
                Current line: {currentExcerpt}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="bm-new-label" className="block text-xs font-semibold text-slate-300 mb-1">
                  Bookmark Label
                </label>
                <input
                  id="bm-new-label"
                  ref={labelInputRef}
                  type="text"
                  maxLength={120}
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="e.g. Chapter 3 — Grammar Exercise"
                  className="w-full bg-slate-950 border border-slate-600 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-sm text-white min-h-[44px] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="bm-new-note" className="block text-xs font-semibold text-slate-300 mb-1">
                  Optional Proofreading Note
                </label>
                <input
                  id="bm-new-note"
                  type="text"
                  maxLength={300}
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="e.g. Check Arabic diacritics before embossing"
                  className="w-full bg-slate-950 border border-slate-600 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-sm text-white min-h-[44px] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm flex items-center gap-2 min-h-[44px] cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Save Bookmark Here</span>
              </button>
            </div>
          </form>

          {/* Saved Bookmarks List */}
          <section aria-labelledby="saved-bookmarks-list-heading" className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 id="saved-bookmarks-list-heading" className="text-sm font-bold text-white">
                Saved Bookmarks ({bookmarks.length})
              </h3>
              <span className="text-xs text-slate-400">Shortcut: Alt + Shift + B · Quick Drop: Ctrl + Shift + B</span>
            </div>

            {bookmarks.length === 0 ? (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-center space-y-1.5">
                <p className="text-sm font-semibold text-slate-200">No bookmarks in this document yet.</p>
                <p className="text-xs text-slate-400">
                  Save a bookmark above to mark chapters, proofreading spots, or exercises for instant jumping.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-800 border border-slate-800 rounded-xl bg-slate-950 overflow-hidden">
                {bookmarks.map((bm) => {
                  const isEditing = editingId === bm.id;
                  const isConfirmingDelete = confirmDeleteId === bm.id;
                  return (
                    <li key={bm.id} className="p-3.5 space-y-2 hover:bg-slate-900/60 transition">
                      {isEditing ? (
                        <div className="space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              maxLength={120}
                              value={editLabel}
                              onChange={(e) => setEditLabel(e.target.value)}
                              aria-label="Edit bookmark label"
                              className="bg-slate-900 border border-amber-400 rounded-lg px-3 py-2 text-sm text-white min-h-[42px] focus:outline-none"
                            />
                            <input
                              type="text"
                              maxLength={300}
                              value={editNote}
                              onChange={(e) => setEditNote(e.target.value)}
                              aria-label="Edit bookmark note"
                              placeholder="Optional note..."
                              className="bg-slate-900 border border-slate-600 focus:border-amber-400 rounded-lg px-3 py-2 text-sm text-white min-h-[42px] focus:outline-none"
                            />
                          </div>
                          <div className="flex items-center gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold min-h-[38px] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateBookmark(bm.id, editLabel, editNote);
                                setEditingId(null);
                              }}
                              className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1 min-h-[38px] cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Save Changes</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="text-sm font-bold text-white truncate">{bm.label}</div>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400 tabular-nums">
                              <span className="text-amber-300 font-semibold">
                                Line {bm.line}, Col {bm.col}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>Page {bm.page}</span>
                              <span aria-hidden="true">·</span>
                              <span>{formatRelativeTime(bm.updatedAt)}</span>
                            </div>
                            {bm.note && (
                              <p className="text-xs text-sky-300 leading-relaxed">{bm.note}</p>
                            )}
                            {bm.excerpt && (
                              <p dir="auto" className="text-xs text-slate-400 truncate max-w-lg">
                                “{bm.excerpt}”
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onJumpToPosition(bm.cursorIndex, bm.line, bm.col, bm.page, bm.label);
                                onClose();
                              }}
                              className="px-3 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-xs flex items-center gap-1 min-h-[40px] whitespace-nowrap cursor-pointer"
                              aria-label={`Jump to bookmark ${bm.label} on line ${bm.line}, page ${bm.page}`}
                            >
                              <span>Go</span>
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(bm.id);
                                setEditLabel(bm.label);
                                setEditNote(bm.note);
                                setConfirmDeleteId(null);
                              }}
                              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
                              aria-label={`Edit bookmark ${bm.label}`}
                              title="Edit bookmark"
                            >
                              <Edit3 className="w-4 h-4" aria-hidden="true" />
                            </button>
                            {isConfirmingDelete ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteBookmark(bm.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs min-h-[40px] whitespace-nowrap cursor-pointer"
                              >
                                Confirm Delete
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(bm.id)}
                                className="p-2 rounded-lg bg-slate-800 hover:bg-rose-950 border border-slate-700 hover:border-rose-500 text-rose-300 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
                                aria-label={`Delete bookmark ${bm.label}`}
                                title="Delete bookmark"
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
          </section>
        </div>
      </div>
    </div>
  );
};
