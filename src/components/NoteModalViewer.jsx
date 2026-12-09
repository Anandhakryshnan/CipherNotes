import React, { useEffect, useState } from 'react';
import {
  X,
  Maximize2,
  Minimize2,
  Download,
  ExternalLink,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Loader2,
  CheckCircle2,
  Share2,
  Check
} from 'lucide-react';
import {
  getDrivePreviewUrl,
  getDriveDownloadUrl,
  getDriveViewUrl,
  getFileMeta
} from '../data/notesCatalog';

export default function NoteModalViewer({
  note,
  onClose,
  onNext,
  onPrev,
  hasNext,
  hasPrev,
  currentIndex = -1,
  totalCount = 0,
  isBookmarked,
  onToggleBookmark,
  isStudied = false,
  onToggleStudied
}) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [slowLoad, setSlowLoad] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  useEffect(() => {
    setIsLoading(true);
    setSlowLoad(false);
    const timer = setTimeout(() => setSlowLoad(true), 5000);
    return () => clearTimeout(timer);
  }, [note?.id]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && hasPrev) onPrev();
      if (e.key === 'ArrowRight' && hasNext) onNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onNext, onPrev, hasNext, hasPrev]);

  if (!note) return null;

  const meta = note.meta || getFileMeta(note.name, note.mimeType);
  const previewUrl = getDrivePreviewUrl(note.id);
  const downloadUrl = getDriveDownloadUrl(note.id);
  const driveUrl = getDriveViewUrl(note.id);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full flex flex-col bg-[#111111] border border-white/15 shadow-2xl overflow-hidden transition-all duration-200 ${
          isFullscreen
            ? 'h-full max-w-none rounded-none border-none'
            : 'h-[94vh] max-w-6xl rounded-2xl'
        }`}
      >
        {/* Slim Minimal Header */}
        <div className="px-4 py-2.5 bg-[#161616] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`text-[10px] font-mono font-medium px-2 py-0.5 rounded-full border shrink-0 ${meta.badgeClass}`}>
              {meta.label}
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-white truncate" title={note.name}>
                {note.name}
              </h3>
              <p className="text-[11px] font-mono text-zinc-400 truncate">
                {note.breadcrumb || note.subjectCode}
              </p>
            </div>
          </div>

          {/* Essential Controls Only */}
          <div className="flex items-center gap-1.5 shrink-0">
            {(hasPrev || hasNext) && (
              <div className="hidden sm:flex items-center bg-black/40 rounded-full border border-white/10 p-0.5 mr-1">
                <button
                  onClick={onPrev}
                  disabled={!hasPrev}
                  title="Previous (←)"
                  className="p-1.5 rounded-full text-zinc-400 hover:text-white disabled:opacity-30 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {currentIndex >= 0 && totalCount > 0 && (
                  <span className="px-1.5 text-[10px] font-mono text-zinc-400 tabular-nums">
                    {currentIndex + 1}/{totalCount}
                  </span>
                )}
                <button
                  onClick={onNext}
                  disabled={!hasNext}
                  title="Next (→)"
                  className="p-1.5 rounded-full text-zinc-400 hover:text-white disabled:opacity-30 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {onToggleStudied && (
              <button
                onClick={() => onToggleStudied(note.id)}
                title={isStudied ? 'Studied (click to unmark)' : 'Mark as studied'}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs font-medium transition-colors ${
                  isStudied
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                    : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{isStudied ? 'Studied' : 'Mark Done'}</span>
              </button>
            )}

            <button
              onClick={() => onToggleBookmark(note.id)}
              title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Note'}
              className={`p-2 rounded-full border transition-colors ${
                isBookmarked
                  ? 'bg-amber-400/15 border-amber-400/40 text-amber-400'
                  : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-400' : ''}`} />
            </button>

            <button
              onClick={handleCopyShareLink}
              title="Copy direct link to this note"
              className="p-2 rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
            </button>

            <a
              href={downloadUrl}
              title="Download"
              className="p-2 rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
            </a>

            <a
              href={driveUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open in Google Drive"
              className="p-2 rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              className="hidden sm:flex p-2 rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={onClose}
              title="Close (Esc)"
              className="p-2 rounded-full bg-white text-black hover:bg-zinc-200 transition-colors ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clean Document Canvas */}
        <div className="flex-1 w-full bg-[#0c0c0c] relative">
          {isLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-zinc-400 z-20 pointer-events-none">
              <Loader2 className="w-6 h-6 animate-spin text-white/70" />
              <span className="text-xs font-mono">Loading document...</span>
              {slowLoad && (
                <a
                  href={driveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pointer-events-auto mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs text-white transition-colors"
                >
                  <span>Taking long? Open in Google Drive</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}

          <iframe
            key={note.id}
            src={previewUrl}
            title={note.name}
            onLoad={() => setIsLoading(false)}
            className="w-full h-full border-0 relative z-10"
            allow="autoplay; encrypted-media; fullscreen"
          />
        </div>
      </div>
    </div>
  );
}
