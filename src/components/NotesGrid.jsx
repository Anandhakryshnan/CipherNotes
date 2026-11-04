import React, { useState } from 'react';
import { 
  FileText, 
  Presentation, 
  FileCode, 
  FileImage, 
  FileSpreadsheet, 
  Eye, 
  Download, 
  ExternalLink, 
  Bookmark, 
  Check, 
  Share2, 
  FolderOpen,
  Calendar,
  Sparkles
} from 'lucide-react';
import { 
  getDrivePreviewUrl, 
  getDriveDownloadUrl, 
  getDriveViewUrl, 
  getFileMeta 
} from '../data/notesCatalog';

export default function NotesGrid({
  notes,
  onOpenViewer,
  bookmarkedIds,
  onToggleBookmark
}) {
  const [copiedId, setCopiedId] = useState(null);

  const handleCopyLink = (fileId, e) => {
    e.stopPropagation();
    const url = getDriveViewUrl(fileId);
    navigator.clipboard.writeText(url);
    setCopiedId(fileId);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const getFormatIcon = (type) => {
    switch (type) {
      case 'pdf':
        return <FileText className="w-5 h-5 text-rose-400" />;
      case 'presentation':
        return <Presentation className="w-5 h-5 text-amber-400" />;
      case 'document':
        return <FileCode className="w-5 h-5 text-blue-400" />;
      case 'image':
        return <FileImage className="w-5 h-5 text-purple-400" />;
      case 'spreadsheet':
        return <FileSpreadsheet className="w-5 h-5 text-emerald-400" />;
      default:
        return <FileText className="w-5 h-5 text-zinc-400" />;
    }
  };

  if (!notes || notes.length === 0) {
    return (
      <div className="py-20 text-center rounded-2xl bg-white/[0.02] border border-white/10 p-8">
        <FolderOpen className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
        <h3 className="text-base font-semibold text-white mb-1">No notes found</h3>
        <p className="text-xs text-zinc-400 max-w-sm mx-auto">
          Try adjusting your search query, selecting another subject, or clearing active filters.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {notes.map((note) => {
        const meta = note.meta || getFileMeta(note.name, note.mimeType);
        const isBookmarked = bookmarkedIds.has(note.id);

        return (
          <div
            key={note.id}
            onClick={() => onOpenViewer(note)}
            className="group cursor-pointer rounded-2xl p-4 sm:p-5 bg-white/[0.025] hover:bg-white/[0.06] border border-white/10 hover:border-white/20 transition-all duration-200 relative flex flex-col justify-between"
          >
            <div>
              {/* Header: Icon, Format Badge, Bookmark button */}
              <div className="flex items-start justify-between gap-3 mb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 group-hover:scale-105 transition-transform">
                    {getFormatIcon(meta.type)}
                  </div>
                  <div>
                    <span className={`text-[10px] font-mono font-medium px-2 py-0.5 rounded-full border ${meta.badgeClass}`}>
                      {meta.label}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleBookmark(note.id);
                    }}
                    title={isBookmarked ? 'Remove bookmark' : 'Pin / Bookmark note'}
                    className={`p-1.5 rounded-lg transition-colors ${
                      isBookmarked
                        ? 'text-amber-400 bg-amber-400/10'
                        : 'text-zinc-500 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-400' : ''}`} />
                  </button>

                  <button
                    onClick={(e) => handleCopyLink(note.id, e)}
                    title="Copy drive link"
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    {copiedId === note.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Note Title */}
              <h4 
                className="text-sm font-semibold text-white group-hover:text-white transition-colors leading-snug mb-2 line-clamp-2"
                title={note.name}
              >
                {note.name}
              </h4>

              {/* Path & Subject Breadcrumb */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-zinc-400 mb-3">
                <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/5 text-zinc-300">
                  {note.subjectCode}
                </span>
                {note.parentFolder && (
                  <>
                    <span className="text-zinc-600">/</span>
                    <span className="text-zinc-400 truncate max-w-[150px]">
                      {note.parentFolder}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Footer with date & primary in-app view button */}
            <div className="pt-3 border-t border-white/5 flex items-center justify-between mt-2">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-500">
                <Calendar className="w-3 h-3 text-zinc-600" />
                <span>{note.date || 'Recent'}</span>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={getDriveDownloadUrl(note.id)}
                  onClick={(e) => e.stopPropagation()}
                  title="Direct Download"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                </a>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenViewer(note);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition-all shadow-sm active:scale-95"
                >
                  <Eye className="w-3 h-3 text-black" />
                  <span>View</span>
                </button>
              </div>
            </div>

          </div>
        );
      })}
    </div>
  );
}

