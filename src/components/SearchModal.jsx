import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Search, 
  X, 
  FileText, 
  Presentation, 
  FileCode, 
  FileImage, 
  FileSpreadsheet, 
  Folder, 
  CornerDownLeft,
  CheckCircle2,
  Bookmark
} from 'lucide-react';
import { getFileMeta } from '../data/notesCatalog';

export default function SearchModal({
  isOpen,
  onClose,
  allNotes,
  subjects = [],
  onSelectNote,
  onSelectSubject,
  studiedIds = new Set(),
  bookmarkedIds = new Set()
}) {
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelectedIndex(0);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  // Global keyboard shortcuts (Ctrl+K, Cmd+K, /)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else onClose(true);
      }
      if (e.key === '/' && !isOpen && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
        onClose(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Matching subjects when query is non-empty and All Formats selected
  const matchingSubjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || filterType !== 'ALL' || !onSelectSubject) return [];
    return subjects.filter((sub) =>
      sub.code.toLowerCase().includes(q) ||
      sub.title.toLowerCase().includes(q)
    ).slice(0, 4);
  }, [query, filterType, subjects, onSelectSubject]);

  // Search filtering for files
  const results = useMemo(() => {
    return allNotes.filter((note) => {
      const meta = note.meta || getFileMeta(note.name, note.mimeType);
      const matchesType = filterType === 'ALL' || meta.type === filterType;
      if (!matchesType) return false;

      if (!query.trim()) return true;

      const q = query.toLowerCase();
      return (
        note.name.toLowerCase().includes(q) ||
        note.subjectCode.toLowerCase().includes(q) ||
        note.subjectTitle.toLowerCase().includes(q) ||
        (note.parentFolder && note.parentFolder.toLowerCase().includes(q))
      );
    }).slice(0, 30);
  }, [allNotes, filterType, query]);

  // Unified navigable list (subjects first, then notes)
  const navEntries = useMemo(() => {
    return [
      ...matchingSubjects.map((sub) => ({ kind: 'subject', item: sub })),
      ...results.map((note) => ({ kind: 'note', item: note }))
    ];
  }, [matchingSubjects, results]);

  // Keyboard navigation through unified results
  useEffect(() => {
    const handleNavigation = (e) => {
      if (!isOpen) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev < navEntries.length - 1 ? prev + 1 : prev));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
      } else if (e.key === 'Enter' && navEntries[selectedIndex]) {
        e.preventDefault();
        const entry = navEntries[selectedIndex];
        if (entry.kind === 'subject') {
          onSelectSubject(entry.item.id);
        } else {
          onSelectNote(entry.item);
        }
        onClose();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleNavigation);
    return () => window.removeEventListener('keydown', handleNavigation);
  }, [isOpen, navEntries, selectedIndex, onSelectNote, onSelectSubject, onClose]);

  if (!isOpen) return null;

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

  return (
    <div
      onClick={() => onClose()}
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-surface-200 border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Search Input Bar */}
        <div className="p-4 border-b border-white/10 flex items-center gap-3">
          <Search className="w-5 h-5 text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search notes, subjects, textbooks, slides..."
            className="w-full bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-zinc-500 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-black/40 border border-white/10 text-zinc-400">
            ESC to close
          </kbd>
        </div>

        {/* Filter Pills */}
        <div className="px-4 py-2 border-b border-white/5 bg-black/20 flex items-center gap-1.5 overflow-x-auto text-[11px] font-mono">
          {[
            { id: 'ALL', label: 'All Formats' },
            { id: 'pdf', label: 'PDFs' },
            { id: 'presentation', label: 'Presentations' },
            { id: 'document', label: 'Word Docs' },
            { id: 'image', label: 'Images' }
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => {
                setFilterType(f.id);
                setSelectedIndex(0);
              }}
              className={`px-2.5 py-1 rounded-full whitespace-nowrap transition-colors ${
                filterType === f.id
                  ? 'bg-white text-black font-semibold'
                  : 'bg-white/5 text-zinc-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
          <span className="ml-auto text-[10px] text-zinc-500 shrink-0">
            {navEntries.length} found
          </span>
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto divide-y divide-white/5 p-2">
          {navEntries.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500">
              No subjects or notes match "{query}".
            </div>
          ) : (
            navEntries.map((entry, idx) => {
              const isSelected = selectedIndex === idx;

              if (entry.kind === 'subject') {
                const sub = entry.item;
                return (
                  <div
                    key={`sub-${sub.id}`}
                    onClick={() => {
                      onSelectSubject(sub.id);
                      onClose();
                    }}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`p-3 rounded-xl cursor-pointer flex items-center justify-between gap-3 transition-colors ${
                      isSelected ? 'bg-white/10 text-white' : 'hover:bg-white/5 text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 shrink-0">
                        <Folder className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate text-white">
                          {sub.code}
                          {sub.title !== sub.code && (
                            <span className="font-normal text-zinc-400 ml-1.5">— {sub.title}</span>
                          )}
                        </p>
                        <p className="text-[10px] font-mono text-emerald-400 truncate">
                          Open Subject Folder
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
                        SUBJECT
                      </span>
                      {isSelected && (
                        <span className="text-[10px] font-mono text-zinc-400 flex items-center gap-1">
                          <CornerDownLeft className="w-3 h-3 text-zinc-400" /> Open
                        </span>
                      )}
                    </div>
                  </div>
                );
              }

              const note = entry.item;
              const meta = note.meta || getFileMeta(note.name, note.mimeType);
              const isStudied = studiedIds.has(note.id);
              const isBookmarked = bookmarkedIds.has(note.id);

              return (
                <div
                  key={note.id}
                  onClick={() => {
                    onSelectNote(note);
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`p-3 rounded-xl cursor-pointer flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-white/10 text-white'
                      : 'hover:bg-white/5 text-zinc-300'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-black/40 border border-white/10 shrink-0">
                      {getFormatIcon(meta.type)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate text-white">
                        {note.name}
                      </p>
                      <p className="text-[10px] font-mono text-zinc-400 truncate">
                        <span className="text-zinc-200">{note.subjectCode}</span>
                        {note.parentFolder && <span> / {note.parentFolder}</span>}
                        <span> · {note.date || 'Recent'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isStudied && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" title="Studied" />}
                    {isBookmarked && <Bookmark className="w-3.5 h-3.5 text-amber-400 fill-amber-400" title="Pinned" />}
                    <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full border ${meta.badgeClass}`}>
                      {meta.label}
                    </span>
                    {isSelected && (
                      <span className="text-[10px] font-mono text-zinc-400 flex items-center gap-1">
                        <CornerDownLeft className="w-3 h-3 text-zinc-400" /> Open
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2 bg-surface-300 border-t border-white/5 flex items-center justify-between text-[11px] font-mono text-zinc-500">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>ESC Close</span>
          </div>
          <span>Curated by Anandhakrishnan</span>
        </div>
      </div>
    </div>
  );
}
