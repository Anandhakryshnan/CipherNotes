import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import SubjectCards from './components/SubjectCards';
import FileExplorer from './components/FileExplorer';
import NotesGrid from './components/NotesGrid';
import NoteModalViewer from './components/NoteModalViewer';
import SplitPaneViewer from './components/SplitPaneViewer';
import SearchModal from './components/SearchModal';
import BookmarksDrawer from './components/BookmarksDrawer';
import Footer from './components/Footer';
import NoiseOverlay from './components/NoiseOverlay';
import CustomCursor from './components/CustomCursor';
import { 
  DRIVE_CONFIG, 
  getFileMeta 
} from './data/notesCatalog';
import { 
  getInitialCatalog, 
  performFullLiveSync,
  saveCatalogToCache
} from './services/driveSyncService';
import { 
  FolderCheck, 
  Grid, 
  Columns, 
  Layers, 
  Sparkles, 
  Filter, 
  FileText,
  Bookmark,
  Search,
  ExternalLink,
  RefreshCw,
  FolderOpen,
  CheckCircle2,
  Bell
} from 'lucide-react';

export default function App() {
  // Live catalog state
  const [catalog, setCatalog] = useState(() => getInitialCatalog());
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState('');
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [hasNewUpdates, setHasNewUpdates] = useState(false);
  const [syncNotification, setSyncNotification] = useState(null);

  // Filters & Navigation state
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [selectedSubfolder, setSelectedSubfolder] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'split'
  const [activeViewerNote, setActiveViewerNote] = useState(null);
  const [activeSplitNote, setActiveSplitNote] = useState(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  
  // Bookmarks in localStorage
  const [bookmarkedIds, setBookmarkedIds] = useState(() => {
    try {
      const saved = localStorage.getItem('sem1_bookmarks');
      return new Set(saved ? JSON.parse(saved) : []);
    } catch (e) {
      return new Set();
    }
  });

  // Recent notes in localStorage
  const [recentNotes, setRecentNotes] = useState(() => {
    try {
      const saved = localStorage.getItem('sem1_recent_notes');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Flat list of all notes (including root-level files like Mtech Syllabus.pdf)
  const allFlatNotes = useMemo(() => {
    const flat = [];

    // Root-level files (e.g. Mtech Syllabus.pdf)
    if (catalog.rootFiles && Array.isArray(catalog.rootFiles)) {
      catalog.rootFiles.forEach(file => {
        flat.push({
          ...file,
          subjectCode: file.subjectCode || 'CURRICULUM',
          subjectTitle: file.subjectTitle || 'Study Materials',
          subjectTag: 'Core',
          parentFolder: null,
          breadcrumb: file.breadcrumb || `${catalog.rootTitle} / ${file.name}`,
          meta: file.meta || getFileMeta(file.name, file.mimeType)
        });
      });
    }

    // Subject files
    if (catalog.subjects && Array.isArray(catalog.subjects)) {
      catalog.subjects.forEach(subject => {
        if (!subject.items) return;
        subject.items.forEach(item => {
          if (item.children && item.children.length > 0) {
            item.children.forEach(child => {
              flat.push({
                ...child,
                subjectCode: subject.code,
                subjectTitle: subject.title,
                subjectTag: subject.tag,
                parentFolder: item.name,
                breadcrumb: `${subject.code} / ${item.name}`,
                meta: getFileMeta(child.name, child.mimeType)
              });
            });
          } else if (!item.isFolder) {
            flat.push({
              ...item,
              subjectCode: subject.code,
              subjectTitle: subject.title,
              subjectTag: subject.tag,
              parentFolder: null,
              breadcrumb: subject.code,
              meta: getFileMeta(item.name, item.mimeType)
            });
          }
        });
      });
    }

    return flat;
  }, [catalog]);

  // Live Sync Function
  const triggerLiveSync = useCallback(async (isManual = false) => {
    if (isSyncing) return;
    setIsSyncing(true);
    setSyncStatusMsg('Connecting to Google Drive...');

    try {
      const previousTotalFiles = allFlatNotes.length;
      const updated = await performFullLiveSync(catalog, (msg) => setSyncStatusMsg(msg));
      
      setCatalog(updated);
      setLastSyncTime(new Date());

      // Compare if file/folder counts changed
      const newTotalFiles = (updated.rootFiles?.length || 0) + 
        (updated.subjects || []).reduce((acc, s) => {
          return acc + (s.items || []).reduce((cAcc, it) => {
            return cAcc + (it.children ? it.children.filter(c => !c.isFolder).length : (it.isFolder ? 0 : 1));
          }, 0);
        }, 0);

      if (newTotalFiles !== previousTotalFiles) {
        setHasNewUpdates(true);
        setSyncNotification(`Drive changes detected: now ${newTotalFiles} items synced!`);
        setTimeout(() => setSyncNotification(null), 5000);
      } else if (isManual) {
        setSyncNotification('Drive is up to date. All files verified!');
        setTimeout(() => setSyncNotification(null), 3500);
      }
    } catch (err) {
      console.warn('Sync failed:', err);
    } finally {
      setIsSyncing(false);
      setSyncStatusMsg('');
    }
  }, [catalog, allFlatNotes.length, isSyncing]);

  // Dynamic document tab title
  useEffect(() => {
    if (activeViewerNote) {
      document.title = `${activeViewerNote.name} · CipherNotes`;
    } else {
      document.title = 'CipherNotes';
    }
  }, [activeViewerNote]);

  // Auto-sync on mount and poll every 45 seconds
  useEffect(() => {
    // Initial sync
    triggerLiveSync(false);

    // Background polling interval (every 45s)
    const interval = setInterval(() => {
      triggerLiveSync(false);
    }, 45000);

    return () => clearInterval(interval);
  }, []);

  // Filtered subjects based on category filter
  const filteredSubjects = useMemo(() => {
    if (!catalog.subjects) return [];
    if (activeFilter === 'ALL') return catalog.subjects;
    return catalog.subjects.filter(s => s.tag === activeFilter);
  }, [activeFilter, catalog.subjects]);

  // Selected subject object
  const currentSubject = useMemo(() => {
    if (!selectedSubjectId || !catalog.subjects) return null;
    return catalog.subjects.find(s => s.id === selectedSubjectId);
  }, [selectedSubjectId, catalog.subjects]);

  // Active notes to display in grid
  const displayedNotes = useMemo(() => {
    // If a specific subfolder is chosen
    if (selectedSubfolder && selectedSubfolder.children) {
      return selectedSubfolder.children
        .filter(it => !it.isFolder)
        .map(it => ({
          ...it,
          subjectCode: currentSubject?.code,
          subjectTitle: currentSubject?.title,
          parentFolder: selectedSubfolder.name,
          breadcrumb: `${currentSubject?.code} / ${selectedSubfolder.name}`,
          meta: getFileMeta(it.name, it.mimeType)
        }));
    }

    // If a specific subject is chosen
    if (currentSubject) {
      const files = [];
      currentSubject.items.forEach(it => {
        if (it.children) {
          it.children.filter(c => !c.isFolder).forEach(child => {
            files.push({
              ...child,
              subjectCode: currentSubject.code,
              subjectTitle: currentSubject.title,
              parentFolder: it.name,
              breadcrumb: `${currentSubject.code} / ${it.name}`,
              meta: getFileMeta(child.name, child.mimeType)
            });
          });
        } else if (!it.isFolder) {
          files.push({
            ...it,
            subjectCode: currentSubject.code,
            subjectTitle: currentSubject.title,
            parentFolder: null,
            breadcrumb: currentSubject.code,
            meta: getFileMeta(it.name, it.mimeType)
          });
        }
      });
      return files;
    }

    // If activeFilter is selected and not ALL
    if (activeFilter !== 'ALL') {
      return allFlatNotes.filter(n => n.subjectTag === activeFilter);
    }

    // Default: all flat notes
    return allFlatNotes;
  }, [selectedSubfolder, currentSubject, activeFilter, allFlatNotes]);

  // Bookmark toggle
  const handleToggleBookmark = (id) => {
    setBookmarkedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem('sem1_bookmarks', JSON.stringify([...next]));
      return next;
    });
  };

  const handleClearBookmarks = () => {
    setBookmarkedIds(new Set());
    localStorage.removeItem('sem1_bookmarks');
  };

  // Open note in viewer
  const handleOpenViewer = (note) => {
    setActiveViewerNote(note);
    setActiveSplitNote(note);

    // Track recently viewed
    setRecentNotes(prev => {
      const filtered = prev.filter(n => n.id !== note.id);
      const updated = [note, ...filtered].slice(0, 10);
      localStorage.setItem('sem1_recent_notes', JSON.stringify(updated));
      return updated;
    });
  };

  // Quick Open Syllabus
  const handleOpenSyllabus = () => {
    const syllabus = allFlatNotes.find(n => n.name.toLowerCase().includes('syllabus'));
    if (syllabus) {
      handleOpenViewer(syllabus);
    }
  };

  // Modal navigation (next/prev)
  const currentNoteIndex = activeViewerNote
    ? displayedNotes.findIndex(n => n.id === activeViewerNote.id)
    : -1;
  const hasNextNote = currentNoteIndex >= 0 && currentNoteIndex < displayedNotes.length - 1;
  const hasPrevNote = currentNoteIndex > 0;

  const handleNextNote = () => {
    if (hasNextNote) handleOpenViewer(displayedNotes[currentNoteIndex + 1]);
  };

  const handlePrevNote = () => {
    if (hasPrevNote) handleOpenViewer(displayedNotes[currentNoteIndex - 1]);
  };

  // Handle subject card click
  const handleSelectSubject = (subjectId) => {
    if (selectedSubjectId === subjectId) {
      setSelectedSubjectId(null);
      setSelectedSubfolder(null);
    } else {
      setSelectedSubjectId(subjectId);
      setSelectedSubfolder(null);
      const el = document.getElementById('notes-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-background relative flex flex-col selection:bg-white selection:text-black">
      
      {/* Visual textures matching portfolio */}
      <NoiseOverlay />
      <CustomCursor />

      {/* Floating Pill Navbar with Live Sync Controls */}
      <Navbar
        onOpenSearch={() => setIsSearchOpen(true)}
        bookmarksCount={bookmarkedIds.size}
        onToggleBookmarks={() => setIsBookmarksOpen(true)}
        viewMode={viewMode}
        onChangeViewMode={(mode) => setViewMode(mode)}
        isSyncing={isSyncing}
        lastSyncTime={lastSyncTime}
        onTriggerSync={() => triggerLiveSync(true)}
        hasUpdates={hasNewUpdates}
      />

      {/* Sync Notification Toast */}
      {syncNotification && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-surface-200 border border-emerald-500/30 text-xs text-white shadow-2xl backdrop-blur-xl animate-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{syncNotification}</span>
        </div>
      )}

      {/* Hero Section */}
      <Hero
        activeFilter={activeFilter}
        onSelectFilter={(filterId) => {
          setActiveFilter(filterId);
          setSelectedSubjectId(null);
          setSelectedSubfolder(null);
        }}
        totalFiles={allFlatNotes.length}
        totalFolders={(catalog.subjects?.length || 7) + (catalog.rootFolders?.length || 1) + 4}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenSplitReader={() => {
          setViewMode('split');
          const el = document.getElementById('notes-section');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
        onOpenSyllabus={handleOpenSyllabus}
        isSyncing={isSyncing}
        onTriggerSync={() => triggerLiveSync(true)}
      />

      {/* Main Study Hub Content */}
      <main className="max-w-7xl mx-auto px-4 md:px-8 w-full flex-1">
        
        {/* Root Level Quick Curriculum Bar (Syllabus & Top Resources) */}
        {catalog.rootFiles && catalog.rootFiles.length > 0 && (
          <div className="mb-10 p-4 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                    CipherNotes Core Resource
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                    Auto-Synced
                  </span>
                </div>
                <p className="text-xs text-zinc-300 font-medium">
                  {catalog.rootFiles[0].name}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => handleOpenViewer(catalog.rootFiles[0])}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 bg-white text-black text-xs font-semibold rounded-full hover:bg-zinc-200 transition-all shadow-sm active:scale-95"
              >
                <span>Read Syllabus In-App</span>
              </button>

              <button
                onClick={() => triggerLiveSync(true)}
                disabled={isSyncing}
                title="Force refresh Google Drive folder"
                className="p-2 rounded-full bg-white/5 border border-white/10 text-zinc-300 hover:text-white transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-emerald-400' : ''}`} />
              </button>
            </div>
          </div>
        )}

        {/* Subject Cards Overview Grid */}
        <section id="subjects-section" className="mb-14">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-white" />
                <h2 className="text-lg md:text-xl font-bold tracking-tight text-white">
                  Academic Modules & Subjects
                </h2>
              </div>
              <p className="text-xs text-zinc-400">
                Click any subject card to filter notes and navigate submodules or seminar presentations.
              </p>
            </div>

            {selectedSubjectId && (
              <button
                onClick={() => {
                  setSelectedSubjectId(null);
                  setSelectedSubfolder(null);
                }}
                className="text-xs font-mono text-zinc-400 hover:text-white px-3 py-1.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
              >
                Reset Subject Filter
              </button>
            )}
          </div>

          <SubjectCards
            subjects={filteredSubjects}
            selectedSubjectId={selectedSubjectId}
            onSelectSubject={handleSelectSubject}
          />
        </section>

        {/* Notes Repository Section */}
        <section id="notes-section" className="scroll-mt-24">
          
          {/* Section Header with View Mode Toggles */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/10">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <h2 className="text-lg md:text-xl font-bold tracking-tight text-white flex items-center gap-2">
                  <span>Course Notes & Resources</span>
                  <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-white/10 text-zinc-300 font-normal">
                    {displayedNotes.length} documents
                  </span>
                </h2>
              </div>
              <p className="text-xs text-zinc-400">
                {currentSubject 
                  ? `Viewing resources for ${currentSubject.title} (${currentSubject.code})` 
                  : 'Displaying complete semester catalog with direct in-app reading capability.'}
              </p>
            </div>

            {/* View Mode Controls */}
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <div className="flex items-center bg-white/[0.04] p-1 rounded-full border border-white/10">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                    viewMode === 'grid'
                      ? 'bg-white text-black font-semibold shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>Cards</span>
                </button>
                <button
                  onClick={() => setViewMode('split')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                    viewMode === 'split'
                      ? 'bg-white text-black font-semibold shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Columns className="w-3.5 h-3.5" />
                  <span>Split Reader</span>
                </button>
              </div>
            </div>
          </div>

          {/* Subfolder Navigation Breadcrumb if subject has modules */}
          {currentSubject && (
            <FileExplorer
              currentSubject={currentSubject}
              currentSubfolder={selectedSubfolder}
              onSelectSubfolder={(folder) => setSelectedSubfolder(folder)}
              onClearSubfolder={() => setSelectedSubfolder(null)}
              onClearSubject={() => {
                setSelectedSubjectId(null);
                setSelectedSubfolder(null);
              }}
            />
          )}

          {/* Conditional View: Split Reader Mode vs Grid Cards Mode */}
          {viewMode === 'split' ? (
            <SplitPaneViewer
              allNotes={allFlatNotes}
              subjects={catalog.subjects || []}
              activeNote={activeSplitNote || displayedNotes[0]}
              onSelectNote={(note) => setActiveSplitNote(note)}
              bookmarkedIds={bookmarkedIds}
              onToggleBookmark={handleToggleBookmark}
              onCloseSplitView={() => setViewMode('grid')}
            />
          ) : (
            <NotesGrid
              notes={displayedNotes}
              onOpenViewer={handleOpenViewer}
              bookmarkedIds={bookmarkedIds}
              onToggleBookmark={handleToggleBookmark}
            />
          )}

        </section>

      </main>

      {/* In-App Full Modal Document Viewer (Direct Iframe Embed of Google Drive) */}
      {activeViewerNote && (
        <NoteModalViewer
          note={activeViewerNote}
          onClose={() => setActiveViewerNote(null)}
          onNext={handleNextNote}
          onPrev={handlePrevNote}
          hasNext={hasNextNote}
          hasPrev={hasPrevNote}
          isBookmarked={bookmarkedIds.has(activeViewerNote.id)}
          onToggleBookmark={handleToggleBookmark}
        />
      )}

      {/* Global Command Palette / Search Modal (Ctrl + K) */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        allNotes={allFlatNotes}
        subjects={catalog.subjects || []}
        onSelectNote={handleOpenViewer}
        onSelectSubject={handleSelectSubject}
      />

      {/* Bookmarks & History Slide-out Drawer */}
      <BookmarksDrawer
        isOpen={isBookmarksOpen}
        onClose={() => setIsBookmarksOpen(false)}
        allNotes={allFlatNotes}
        bookmarkedIds={bookmarkedIds}
        onToggleBookmark={handleToggleBookmark}
        onClearBookmarks={handleClearBookmarks}
        recentNotes={recentNotes}
        onSelectNote={handleOpenViewer}
      />

      {/* Footer matching portfolio aesthetic */}
      <Footer onOpenSearch={() => setIsSearchOpen(true)} />

    </div>
  );
}
