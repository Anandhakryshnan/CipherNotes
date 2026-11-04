import React, { useState, useRef } from 'react';
import { 
  FileText, 
  Presentation, 
  FileCode, 
  FileImage, 
  FileSpreadsheet, 
  Folder, 
  Search, 
  Download, 
  ExternalLink, 
  Bookmark, 
  Maximize2,
  X,
  ChevronRight,
  Sparkles,
  BookOpen,
  Focus,
  Info
} from 'lucide-react';
import { 
  getDrivePreviewUrl, 
  getDriveDownloadUrl, 
  getDriveViewUrl, 
  getFileMeta 
} from '../data/notesCatalog';

export default function SplitPaneViewer({
  allNotes,
  subjects,
  activeNote,
  onSelectNote,
  bookmarkedIds,
  onToggleBookmark,
  onCloseSplitView
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubjectCode, setSelectedSubjectCode] = useState('ALL');
  const [showSearchInDoc, setShowSearchInDoc] = useState(false);
  const [docSearchKeyword, setDocSearchKeyword] = useState('');
  const [viewerEngine, setViewerEngine] = useState('drive'); // 'drive' | 'docs'
  const [searchNotice, setSearchNotice] = useState(false);

  const iframeRef = useRef(null);

  // Filter notes based on search query & selected subject
  const filteredNotes = allNotes.filter(note => {
    const matchesSubject = selectedSubjectCode === 'ALL' || note.subjectCode === selectedSubjectCode;
    const matchesQuery = !searchQuery || 
      note.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.subjectCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (note.parentFolder && note.parentFolder.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSubject && matchesQuery;
  });

  const getFormatIcon = (type) => {
    switch (type) {
      case 'pdf':
        return <FileText className="w-4 h-4 text-rose-400" />;
      case 'presentation':
        return <Presentation className="w-4 h-4 text-amber-400" />;
      case 'document':
        return <FileCode className="w-4 h-4 text-blue-400" />;
      case 'image':
        return <FileImage className="w-4 h-4 text-purple-400" />;
      case 'spreadsheet':
        return <FileSpreadsheet className="w-4 h-4 text-emerald-400" />;
      default:
        return <FileText className="w-4 h-4 text-zinc-400" />;
    }
  };

  const currentNote = activeNote || filteredNotes[0];

  const focusIframe = () => {
    if (iframeRef.current) {
      iframeRef.current.focus();
      setSearchNotice(true);
      setTimeout(() => setSearchNotice(false), 5000);
    }
  };

  const previewUrl = currentNote
    ? (viewerEngine === 'drive'
        ? getDrivePreviewUrl(currentNote.id)
        : `https://docs.google.com/viewer?srcid=${currentNote.id}&pid=explorer&efh=false&a=v&chrome=true&embedded=true`)
    : '';

  return (
    <div className="w-full h-[88vh] rounded-2xl bg-surface-200 border border-white/10 shadow-2xl overflow-hidden flex flex-col mb-12">
      
      {/* Top Bar */}
      <div className="px-4 py-2.5 bg-surface-100 border-b border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-semibold text-white tracking-wide">
            Interactive Split Reader Mode
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-zinc-300">
            Side-by-Side Study
          </span>
        </div>

        <button
          onClick={onCloseSplitView}
          className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-300 hover:text-white transition-colors"
        >
          <span>Exit Split Reader</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Two-Pane Body */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Pane: Notes Browser */}
        <div className="w-full md:w-[360px] lg:w-[420px] border-r border-white/10 flex flex-col bg-surface-300 shrink-0">
          
          {/* Search & Subject Filters */}
          <div className="p-3 border-b border-white/10 space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter files by name or topic..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/30"
              />
            </div>

            {/* Subject Selector Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              <button
                onClick={() => setSelectedSubjectCode('ALL')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono whitespace-nowrap transition-colors ${
                  selectedSubjectCode === 'ALL'
                    ? 'bg-white text-black font-semibold'
                    : 'bg-white/5 text-zinc-400 hover:text-white'
                }`}
              >
                ALL ({allNotes.length})
              </button>
              {subjects.map(s => (
                <button
                  key={s.code}
                  onClick={() => setSelectedSubjectCode(s.code)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-mono whitespace-nowrap transition-colors ${
                    selectedSubjectCode === s.code
                      ? 'bg-white text-black font-semibold'
                      : 'bg-white/5 text-zinc-400 hover:text-white'
                  }`}
                >
                  {s.code}
                </button>
              ))}
            </div>
          </div>

          {/* List of Notes */}
          <div className="flex-1 overflow-y-auto divide-y divide-white/5 p-2">
            {filteredNotes.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-500">
                No files match filter.
              </div>
            ) : (
              filteredNotes.map(note => {
                const isSelected = currentNote?.id === note.id;
                const meta = note.meta || getFileMeta(note.name, note.mimeType);
                const isBookmarked = bookmarkedIds.has(note.id);

                return (
                  <div
                    key={note.id}
                    onClick={() => {
                      onSelectNote(note);
                      setShowSearchInDoc(false);
                    }}
                    className={`p-2.5 rounded-xl cursor-pointer transition-all flex items-start gap-2.5 ${
                      isSelected
                        ? 'bg-white/15 border border-white/20 shadow-sm'
                        : 'hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <div className="p-1.5 rounded-lg bg-black/40 border border-white/10 shrink-0 mt-0.5">
                      {getFormatIcon(meta.type)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className={`text-xs font-medium leading-snug line-clamp-1 ${
                        isSelected ? 'text-white font-semibold' : 'text-zinc-300'
                      }`}>
                        {note.name}
                      </p>
                      <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 mt-1">
                        <span className="text-zinc-300">{note.subjectCode}</span>
                        {note.parentFolder && (
                          <>
                            <span>/</span>
                            <span className="truncate max-w-[120px]">{note.parentFolder}</span>
                          </>
                        )}
                        <span>·</span>
                        <span>{note.date || 'Recent'}</span>
                      </div>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleBookmark(note.id);
                      }}
                      className={`p-1 rounded text-zinc-500 hover:text-white ${
                        isBookmarked ? 'text-amber-400' : ''
                      }`}
                    >
                      <Bookmark className={`w-3 h-3 ${isBookmarked ? 'fill-amber-400' : ''}`} />
                    </button>
                  </div>
                );
              })
            )}
          </div>

        </div>

        {/* Right Pane: Embedded Document Reader with Search Toolbar */}
        <div className="hidden md:flex flex-1 flex-col bg-[#0d0d0d] relative">
          {currentNote ? (
            <>
              {/* Note Reader Header */}
              <div className="px-4 py-2.5 bg-surface-200 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <h4 className="text-xs font-semibold text-white truncate max-w-sm lg:max-w-md">
                    {currentNote.name}
                  </h4>
                  <p className="text-[10px] font-mono text-zinc-400 truncate">
                    {currentNote.breadcrumb} · {currentNote.date}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* Search in Document Toggle Button */}
                  <button
                    onClick={() => {
                      setShowSearchInDoc(!showSearchInDoc);
                      if (!showSearchInDoc) focusIframe();
                    }}
                    title="Search inside this document (Ctrl + F)"
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                      showSearchInDoc
                        ? 'bg-white text-black font-semibold'
                        : 'bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white'
                    }`}
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Find in Doc</span>
                  </button>

                  <a
                    href={getDriveDownloadUrl(currentNote.id)}
                    title="Direct Download"
                    className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-400 hover:text-white transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>

                  <a
                    href={getDriveViewUrl(currentNote.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open on Google Drive"
                    className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-400 hover:text-white transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* In-Doc Search Toolbar */}
              {showSearchInDoc && (
                <div className="px-4 py-2 bg-surface-300 border-b border-white/10 flex items-center justify-between gap-3 text-xs animate-in slide-in-from-top-1 duration-150">
                  <div className="flex items-center gap-2 flex-1 max-w-md">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={docSearchKeyword}
                        onChange={(e) => setDocSearchKeyword(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') focusIframe();
                        }}
                        placeholder="Type keywords, formulas, or slide numbers..."
                        className="w-full pl-8 pr-3 py-1 rounded-lg bg-black/50 border border-white/15 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/40 font-mono"
                      />
                    </div>
                    <button
                      onClick={focusIframe}
                      className="px-2.5 py-1 bg-white text-black text-xs font-semibold rounded-lg hover:bg-zinc-200 transition-colors shrink-0"
                    >
                      Focus Document
                    </button>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-400">
                    <span className="flex items-center gap-1 text-zinc-300">
                      <Info className="w-3 h-3 text-amber-400" />
                      <span>Press Ctrl + F inside viewer</span>
                    </span>

                    <button
                      onClick={() => setShowSearchInDoc(false)}
                      className="p-1 text-zinc-500 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Search Helper Notice */}
              {searchNotice && (
                <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-xl bg-surface-200 border border-emerald-500/40 text-xs text-white shadow-xl backdrop-blur-xl flex items-center gap-2 animate-in fade-in duration-150">
                  <Search className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Reader focused! Press <strong>Ctrl + F</strong> to search words & phrases.</span>
                </div>
              )}

              {/* Iframe View */}
              <div className="flex-1 w-full h-full relative">
                <iframe
                  ref={iframeRef}
                  tabIndex={0}
                  src={previewUrl}
                  title={currentNote.name}
                  className="w-full h-full border-0 focus:outline-none"
                  allow="autoplay; encrypted-media; fullscreen"
                />
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-zinc-500">
              <FileText className="w-12 h-12 mb-3 text-zinc-700" />
              <p className="text-sm">Select a note from the left to view</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
