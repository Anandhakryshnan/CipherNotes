import React, { useState, useMemo } from 'react';
import {
  FileText,
  Presentation,
  FileCode,
  FileImage,
  FileSpreadsheet,
  Eye,
  Download,
  Bookmark,
  Check,
  CheckCircle2,
  Share2,
  FolderOpen,
  Calendar,
  Search,
  LayoutGrid,
  List,
  ArrowUpDown,
  X
} from 'lucide-react';
import {
  getDriveDownloadUrl,
  getDriveViewUrl,
  getFileMeta
} from '../data/notesCatalog';

export default function NotesGrid({
  notes,
  onOpenViewer,
  bookmarkedIds,
  onToggleBookmark,
  studiedIds = new Set(),
  onToggleStudied,
  showControls = false
}) {
  const [copiedId, setCopiedId] = useState(null);
  const [localQuery, setLocalQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState('ALL');
  const [onlyUnstudied, setOnlyUnstudied] = useState(false);
  const [sortBy, setSortBy] = useState('default'); // 'default' | 'name'
  const [layout, setLayout] = useState('grid'); // 'grid' | 'list'

  const studiedInCurrentList = useMemo(() => {
    if (!notes) return 0;
    return notes.filter((n) => studiedIds.has(n.id)).length;
  }, [notes, studiedIds]);

  // Available format filters present in the current list
  const availableFormats = useMemo(() => {
    if (!notes) return [];
    const types = new Set(
      notes.map((n) => (n.meta || getFileMeta(n.name, n.mimeType)).type)
    );
    const list = [{ id: 'ALL', label: 'All' }];
    if (types.has('pdf')) list.push({ id: 'pdf', label: 'PDF' });
    if (types.has('presentation')) list.push({ id: 'presentation', label: 'Slides' });
    if (types.has('document')) list.push({ id: 'document', label: 'Docs' });
    if (types.has('image')) list.push({ id: 'image', label: 'Images' });
    return list;
  }, [notes]);

  const filteredNotes = useMemo(() => {
    if (!notes) return [];
    const q = localQuery.trim().toLowerCase();
    let result = notes.filter((n) => {
      const meta = n.meta || getFileMeta(n.name, n.mimeType);
      const matchesFormat = formatFilter === 'ALL' || meta.type === formatFilter;
      const matchesUnstudied = !onlyUnstudied || !studiedIds.has(n.id);
      const matchesQuery =
        !q ||
        n.name.toLowerCase().includes(q) ||
        (n.parentFolder && n.parentFolder.toLowerCase().includes(q));
      return matchesFormat && matchesUnstudied && matchesQuery;
    });

    if (sortBy === 'name') {
      result = [...result].sort((a, b) => a.name.localeCompare(b.name));
    }
    return result;
  }, [notes, localQuery, formatFilter, onlyUnstudied, studiedIds, sortBy]);

  const handleCopyLink = (fileId, e) => {
    e.stopPropagation();
    const url = getDriveViewUrl(fileId);
    navigator.clipboard.writeText(url);
    setCopiedId(fileId);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const getFormatIcon = (type, sizeClass = 'w-5 h-5') => {
    switch (type) {
      case 'pdf':
        return <FileText className={`${sizeClass} text-rose-400`} />;
      case 'presentation':
        return <Presentation className={`${sizeClass} text-amber-400`} />;
      case 'document':
        return <FileCode className={`${sizeClass} text-blue-400`} />;
      case 'image':
        return <FileImage className={`${sizeClass} text-purple-400`} />;
      case 'spreadsheet':
        return <FileSpreadsheet className={`${sizeClass} text-emerald-400`} />;
      default:
        return <FileText className={`${sizeClass} text-zinc-400`} />;
    }
  };

  if (!notes || notes.length === 0) {
    return (
      <div className="py-16 text-center rounded-2xl bg-white/[0.02] border border-white/10 p-8">
        <FolderOpen className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
        <h3 className="text-sm font-semibold text-white mb-1">No files found</h3>
        <p className="text-xs text-zinc-400 max-w-sm mx-auto">
          This folder does not contain any files yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Lightweight filter, format chips, sort & Grid/List toggle when inside a subject */}
      {showControls && notes.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
            {notes.length > 3 && (
              <div className="relative flex-1 max-w-xs min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={localQuery}
                  onChange={(e) => setLocalQuery(e.target.value)}
                  placeholder="Filter files..."
                  className="w-full pl-8 pr-8 py-1.5 rounded-full bg-white/[0.03] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/25"
                />
                {localQuery && (
                  <button
                    onClick={() => setLocalQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {availableFormats.length > 2 && (
              <div className="flex items-center gap-1 p-0.5 rounded-full bg-white/[0.03] border border-white/10">
                {availableFormats.map((fmt) => (
                  <button
                    key={fmt.id}
                    onClick={() => setFormatFilter(fmt.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-mono transition-colors ${
                      formatFilter === fmt.id
                        ? 'bg-white text-black font-semibold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {studiedInCurrentList > 0 && (
              <button
                onClick={() => setOnlyUnstudied(!onlyUnstudied)}
                title="Show only notes you haven't marked as studied yet"
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-[11px] font-mono transition-colors ${
                  onlyUnstudied
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                    : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                <span>Unstudied</span>
              </button>
            )}

            <button
              onClick={() => setSortBy(sortBy === 'default' ? 'name' : 'default')}
              title={sortBy === 'name' ? 'Sorted A–Z' : 'Default Drive order'}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-[11px] font-mono transition-colors ${
                sortBy === 'name'
                  ? 'bg-white/15 border-white/30 text-white'
                  : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              <ArrowUpDown className="w-3 h-3" />
              <span>{sortBy === 'name' ? 'A–Z' : 'Sort'}</span>
            </button>

            <div className="flex items-center bg-white/[0.03] p-0.5 rounded-full border border-white/10">
              <button
                onClick={() => setLayout('grid')}
                title="Card Grid"
                className={`p-1.5 rounded-full transition-colors ${
                  layout === 'grid' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setLayout('list')}
                title="Compact List"
                className={`p-1.5 rounded-full transition-colors ${
                  layout === 'list' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {filteredNotes.length === 0 ? (
        <div className="py-14 text-center rounded-2xl bg-white/[0.02] border border-white/10 p-6">
          <p className="text-xs text-zinc-400">No files match current filter.</p>
        </div>
      ) : layout === 'list' ? (
        /* Compact List View */
        <div className="rounded-2xl bg-white/[0.02] border border-white/10 divide-y divide-white/5 overflow-hidden">
          {filteredNotes.map((note) => {
            const meta = note.meta || getFileMeta(note.name, note.mimeType);
            const isBookmarked = bookmarkedIds.has(note.id);
            const isStudied = studiedIds.has(note.id);

            return (
              <div
                key={note.id}
                onClick={() => onOpenViewer(note)}
                className="px-4 py-3 hover:bg-white/[0.05] transition-colors cursor-pointer flex items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10 shrink-0">
                    {getFormatIcon(meta.type, 'w-4 h-4')}
                  </div>
                  <div className="min-w-0">
                    <p className={`text-xs sm:text-sm font-medium truncate ${isStudied ? 'text-zinc-300' : 'text-white'}`}>
                      {note.name}
                    </p>
                    <p className="text-[11px] font-mono text-zinc-500 truncate">
                      {note.parentFolder ? `${note.parentFolder} · ` : ''}
                      {meta.label} · {note.date || 'Recent'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {onToggleStudied && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleStudied(note.id);
                      }}
                      title={isStudied ? 'Studied (click to unmark)' : 'Mark as studied'}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isStudied ? 'text-emerald-400 bg-emerald-400/10' : 'text-zinc-500 hover:text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleBookmark(note.id);
                    }}
                    title={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
                    className={`p-1.5 rounded-lg transition-colors ${
                      isBookmarked ? 'text-amber-400 bg-amber-400/10' : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-400' : ''}`} />
                  </button>
                  <a
                    href={getDriveDownloadUrl(note.id)}
                    onClick={(e) => e.stopPropagation()}
                    title="Download"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-white"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenViewer(note);
                    }}
                    className="hidden sm:flex items-center gap-1 px-3 py-1 rounded-full bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition-colors"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Open</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Card Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((note) => {
            const meta = note.meta || getFileMeta(note.name, note.mimeType);
            const isBookmarked = bookmarkedIds.has(note.id);
            const isStudied = studiedIds.has(note.id);

            return (
              <div
                key={note.id}
                onClick={() => onOpenViewer(note)}
                className={`group cursor-pointer rounded-2xl p-4 sm:p-5 border transition-all duration-200 relative flex flex-col justify-between ${
                  isStudied
                    ? 'bg-emerald-500/[0.03] hover:bg-emerald-500/[0.06] border-emerald-500/25'
                    : 'bg-white/[0.025] hover:bg-white/[0.06] border-white/10 hover:border-white/20'
                }`}
              >
                <div>
                  {/* Header: Icon, Format Badge, Action icons */}
                  <div className="flex items-start justify-between gap-3 mb-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 group-hover:scale-105 transition-transform">
                        {getFormatIcon(meta.type)}
                      </div>
                      <span className={`text-[10px] font-mono font-medium px-2 py-0.5 rounded-full border ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {onToggleStudied && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleStudied(note.id);
                          }}
                          title={isStudied ? 'Studied (click to unmark)' : 'Mark as studied'}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isStudied
                              ? 'text-emerald-400 bg-emerald-400/15'
                              : 'text-zinc-500 hover:text-white hover:bg-white/10'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                      )}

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
                    {isStudied && (
                      <span className="text-[10px] text-emerald-400 ml-auto">
                        ✓ Studied
                      </span>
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
      )}
    </div>
  );
}
