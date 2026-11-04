import React from 'react';
import { 
  X, 
  Bookmark, 
  Clock, 
  Trash2, 
  Eye, 
  Download, 
  FileText, 
  FolderOpen,
  Sparkles
} from 'lucide-react';
import { getDriveDownloadUrl, getFileMeta } from '../data/notesCatalog';

export default function BookmarksDrawer({
  isOpen,
  onClose,
  allNotes,
  bookmarkedIds,
  onToggleBookmark,
  onClearBookmarks,
  recentNotes,
  onSelectNote
}) {
  if (!isOpen) return null;

  const bookmarkedNotes = allNotes.filter(n => bookmarkedIds.has(n.id));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      
      <div className="w-full max-w-md bg-surface-200 border-l border-white/10 h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-amber-400 fill-amber-400" />
            <h3 className="text-sm font-semibold text-white">Pinned Notes & History</h3>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-white/10 text-zinc-300">
              {bookmarkedNotes.length} pinned
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          
          {/* Pinned Notes Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                Bookmarked Notes
              </span>
              {bookmarkedNotes.length > 0 && (
                <button
                  onClick={onClearBookmarks}
                  className="text-[11px] font-mono text-zinc-500 hover:text-rose-400 transition-colors flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear All</span>
                </button>
              )}
            </div>

            {bookmarkedNotes.length === 0 ? (
              <div className="p-6 rounded-xl bg-white/[0.02] border border-white/5 text-center">
                <Bookmark className="w-8 h-8 text-zinc-700 mx-auto mb-2" />
                <p className="text-xs text-zinc-400 font-medium">No notes pinned yet</p>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Click the bookmark icon on any note card to save it here for fast revision.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {bookmarkedNotes.map(note => {
                  const meta = note.meta || getFileMeta(note.name, note.mimeType);

                  return (
                    <div
                      key={note.id}
                      onClick={() => {
                        onSelectNote(note);
                        onClose();
                      }}
                      className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 hover:border-white/20 transition-all cursor-pointer flex items-center justify-between gap-3 group"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-white group-hover:text-white truncate">
                          {note.name}
                        </p>
                        <p className="text-[10px] font-mono text-zinc-400 mt-0.5">
                          {note.subjectCode} · {meta.label}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleBookmark(note.id);
                          }}
                          className="p-1.5 text-amber-400 hover:text-zinc-400"
                        >
                          <Bookmark className="w-3.5 h-3.5 fill-amber-400" />
                        </button>
                        <a
                          href={getDriveDownloadUrl(note.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 text-zinc-400 hover:text-white"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recently Viewed Section */}
          {recentNotes && recentNotes.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-400 mb-3">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                <span>Recently Viewed</span>
              </div>

              <div className="space-y-2">
                {recentNotes.slice(0, 6).map(note => (
                  <div
                    key={note.id}
                    onClick={() => {
                      onSelectNote(note);
                      onClose();
                    }}
                    className="p-2.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 transition-colors cursor-pointer flex items-center justify-between gap-2"
                  >
                    <p className="text-xs text-zinc-300 truncate">
                      {note.name}
                    </p>
                    <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                      {note.subjectCode}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}

