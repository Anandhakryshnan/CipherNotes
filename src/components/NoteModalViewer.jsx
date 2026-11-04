import React, { useEffect, useState, useRef } from 'react';
import { 
  X, 
  Maximize2, 
  Minimize2, 
  Download, 
  ExternalLink, 
  Bookmark, 
  ChevronLeft, 
  ChevronRight, 
  FileText, 
  Sparkles,
  Edit3,
  Check,
  Share2,
  Search,
  SlidersHorizontal,
  Info,
  CornerDownRight,
  Focus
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
  isBookmarked,
  onToggleBookmark
}) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showNotesSidebar, setShowNotesSidebar] = useState(false);
  const [showSearchAssistant, setShowSearchAssistant] = useState(false);
  const [searchDocQuery, setSearchDocQuery] = useState('');
  const [viewerEngine, setViewerEngine] = useState('drive'); // 'drive' | 'docs'
  const [userStudyNotes, setUserStudyNotes] = useState('');
  const [copied, setCopied] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [searchTipNotice, setSearchTipNotice] = useState(false);

  const iframeRef = useRef(null);

  // Load user's personal study notes for this file from localStorage
  useEffect(() => {
    if (note?.id) {
      const saved = localStorage.getItem(`study_notes_${note.id}`) || '';
      setUserStudyNotes(saved);
      setShowSearchAssistant(false);
      setSearchDocQuery('');
    }
  }, [note?.id]);

  // Handle study notes saving
  const handleSaveNotes = (text) => {
    setUserStudyNotes(text);
    if (note?.id) {
      localStorage.setItem(`study_notes_${note.id}`, text);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 1500);
    }
  };

  // Keyboard navigation & search shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && hasPrev) onPrev();
      if (e.key === 'ArrowRight' && hasNext) onNext();
      
      // Ctrl+F or Cmd+F when viewer is open -> open in-doc search assistant & focus iframe
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        setShowSearchAssistant(true);
        focusDocumentIframe();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onNext, onPrev, hasNext, hasPrev]);

  // Focus the document iframe directly
  const focusDocumentIframe = () => {
    if (iframeRef.current) {
      iframeRef.current.focus();
      setSearchTipNotice(true);
      setTimeout(() => setSearchTipNotice(false), 6000);
    }
  };

  if (!note) return null;

  const meta = note.meta || getFileMeta(note.name, note.mimeType);
  const downloadUrl = getDriveDownloadUrl(note.id);
  const driveUrl = getDriveViewUrl(note.id);

  // Choose between Drive Preview embed and Google Docs Explorer embed
  const currentPreviewUrl = viewerEngine === 'drive'
    ? getDrivePreviewUrl(note.id)
    : `https://docs.google.com/viewer?srcid=${note.id}&pid=explorer&efh=false&a=v&chrome=true&embedded=true`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(driveUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      
      {/* Modal Container */}
      <div 
        className={`w-full flex flex-col bg-surface-200 border border-white/15 rounded-2xl shadow-2xl overflow-hidden transition-all duration-300 ${
          isFullscreen 
            ? 'h-full max-w-none rounded-none border-none' 
            : 'h-[92vh] max-w-6xl'
        }`}
      >
        
        {/* Top Header Toolbar */}
        <div className="px-4 py-3 bg-surface-100/90 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          
          {/* File Meta Info */}
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`text-[10px] font-mono font-medium px-2 py-0.5 rounded-full border shrink-0 ${meta.badgeClass}`}>
              {meta.label}
            </span>

            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-white truncate max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg" title={note.name}>
                {note.name}
              </h3>
              <p className="text-[11px] font-mono text-zinc-400 truncate">
                {note.breadcrumb || note.subjectCode} {note.date ? `· ${note.date}` : ''}
              </p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-1.5 shrink-0">
            
            {/* Search inside Document Button */}
            <button
              onClick={() => {
                setShowSearchAssistant(!showSearchAssistant);
                if (!showSearchAssistant) focusDocumentIframe();
              }}
              title="Search text inside this document (Ctrl + F)"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                showSearchAssistant
                  ? 'bg-white text-black font-semibold shadow-md'
                  : 'bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search in Doc</span>
              <kbd className="hidden md:inline-block text-[10px] font-mono px-1 rounded bg-black/30 border border-white/10">
                Ctrl F
              </kbd>
            </button>

            {/* Prev / Next Note */}
            <div className="hidden sm:flex items-center bg-black/40 rounded-full border border-white/10 p-0.5 mr-1">
              <button
                onClick={onPrev}
                disabled={!hasPrev}
                title="Previous Document (Left Arrow)"
                className="p-1 rounded-full text-zinc-400 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-400 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={onNext}
                disabled={!hasNext}
                title="Next Document (Right Arrow)"
                className="p-1 rounded-full text-zinc-400 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-400 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Study Notepad Toggle */}
            <button
              onClick={() => setShowNotesSidebar(!showNotesSidebar)}
              title="Open Personal Study Notepad"
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs transition-colors ${
                showNotesSidebar
                  ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                  : 'bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Notes</span>
            </button>

            {/* Bookmark button */}
            <button
              onClick={() => onToggleBookmark(note.id)}
              title={isBookmarked ? 'Remove Bookmark' : 'Pin / Bookmark Note'}
              className={`p-2 rounded-full border transition-colors ${
                isBookmarked
                  ? 'bg-amber-400/20 border-amber-400/40 text-amber-400'
                  : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-400' : ''}`} />
            </button>

            {/* Direct Download */}
            <a
              href={downloadUrl}
              title="Download File"
              className="p-2 rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
            </a>

            {/* Copy Link */}
            <button
              onClick={handleCopyLink}
              title="Copy Link"
              className="p-2 rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
            </button>

            {/* Open in Google Drive */}
            <a
              href={driveUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open in Google Drive"
              className="p-2 rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            {/* Fullscreen Toggle */}
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen / Theater Mode'}
              className="p-2 rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors hidden sm:block"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              title="Close Viewer (Esc)"
              className="p-2 rounded-full bg-white text-black hover:bg-zinc-200 transition-colors shadow-sm ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* Dedicated In-Document Search Toolbar Assistant */}
        {showSearchAssistant && (
          <div className="px-4 py-2.5 bg-surface-300 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs animate-in slide-in-from-top-2 duration-150">
            <div className="flex items-center gap-2.5 flex-1 max-w-xl">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchDocQuery}
                  onChange={(e) => setSearchDocQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') focusDocumentIframe();
                  }}
                  placeholder={`Search terms or keywords inside ${note.name}...`}
                  className="w-full pl-8 pr-8 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/40 font-mono"
                />
                {searchDocQuery && (
                  <button
                    onClick={() => setSearchDocQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Focus Document Search Button */}
              <button
                onClick={focusDocumentIframe}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-all shrink-0 active:scale-95 shadow-sm"
              >
                <Focus className="w-3.5 h-3.5 text-black" />
                <span>Search in Document</span>
              </button>
            </div>

            {/* Search Instructions & Engine Switcher */}
            <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-400">
              <span className="hidden lg:flex items-center gap-1 text-zinc-300">
                <Info className="w-3 h-3 text-amber-400" />
                <span>Press <kbd className="px-1 py-0.5 rounded bg-white/10 text-white">Ctrl + F</kbd> inside reader</span>
              </span>

              {/* Viewer Engine Selector */}
              <div className="flex items-center bg-black/40 p-0.5 rounded-lg border border-white/10">
                <button
                  onClick={() => setViewerEngine('drive')}
                  className={`px-2 py-0.5 rounded text-[10px] transition-colors ${
                    viewerEngine === 'drive'
                      ? 'bg-white text-black font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                  title="Google Drive Dark Embed Engine"
                >
                  Drive Engine
                </button>
                <button
                  onClick={() => setViewerEngine('docs')}
                  className={`px-2 py-0.5 rounded text-[10px] transition-colors ${
                    viewerEngine === 'docs'
                      ? 'bg-white text-black font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                  title="Google Docs Explorer with native search bar"
                >
                  Docs Explorer
                </button>
              </div>

              <button
                onClick={() => setShowSearchAssistant(false)}
                className="p-1 rounded text-zinc-500 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Floating In-Document Search Toast Helper */}
        {searchTipNotice && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-2xl bg-surface-200 border border-emerald-500/40 text-xs text-white shadow-2xl backdrop-blur-xl flex items-center gap-2 animate-in fade-in duration-200">
            <Search className="w-4 h-4 text-emerald-400" />
            <span>Document Focused! Now press <strong>Ctrl + F</strong> (or ⌘F) to search across all pages.</span>
          </div>
        )}

        {/* Viewer Body & Study Notepad Sidebar */}
        <div className="flex-1 flex overflow-hidden relative">
          
          {/* Main Iframe Document Viewer */}
          <div className="flex-1 h-full bg-[#0d0d0d] relative flex flex-col">
            <iframe
              ref={iframeRef}
              tabIndex={0}
              src={currentPreviewUrl}
              title={note.name}
              className="w-full flex-1 border-0 focus:outline-none"
              allow="autoplay; encrypted-media; fullscreen"
            />

            {/* Bottom info bar */}
            <div className="px-4 py-2 bg-surface-200/90 border-t border-white/5 flex items-center justify-between text-[11px] font-mono text-zinc-400 shrink-0">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 text-zinc-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  In-App Document Reader
                </span>
                <span className="text-zinc-600">|</span>
                <button
                  onClick={() => {
                    setShowSearchAssistant(true);
                    focusDocumentIframe();
                  }}
                  className="hover:text-white underline transition-colors flex items-center gap-1"
                >
                  <Search className="w-3 h-3 text-emerald-400" />
                  <span>Search words, formulas, topics (Ctrl + F)</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <a 
                  href={driveUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="hover:text-white underline transition-colors"
                >
                  Open in Google Drive
                </a>
              </div>
            </div>
          </div>

          {/* Study Notes Sidebar */}
          {showNotesSidebar && (
            <div className="w-80 md:w-96 border-l border-white/10 bg-surface-100 flex flex-col h-full animate-in slide-in-from-right duration-200">
              <div className="p-3.5 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-semibold text-white">Study Notepad</span>
                </div>
                {isSaved && (
                  <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                    <Check className="w-3 h-3" /> Auto-saved
                  </span>
                )}
              </div>

              <div className="p-3 flex-1 flex flex-col">
                <p className="text-[11px] text-zinc-400 mb-2">
                  Jot down formulas, summary points, or exam questions while reading. Notes persist in your browser for this document.
                </p>
                <textarea
                  value={userStudyNotes}
                  onChange={(e) => handleSaveNotes(e.target.value)}
                  placeholder="Type your personal revision notes, key concepts, or homework takeaways here..."
                  className="w-full flex-1 p-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/30 resize-none font-mono"
                />
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
