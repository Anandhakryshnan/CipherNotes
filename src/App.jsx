import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import SubjectCards from './components/SubjectCards';
import FileExplorer from './components/FileExplorer';
import NotesGrid from './components/NotesGrid';
import NoteModalViewer from './components/NoteModalViewer';
import SearchModal from './components/SearchModal';
import BookmarksDrawer from './components/BookmarksDrawer';
import Footer from './components/Footer';
import NoiseOverlay from './components/NoiseOverlay';
import CustomCursor from './components/CustomCursor';
import { getFileMeta, getDriveViewUrl } from './data/notesCatalog';
import {
  getInitialCatalog,
  performFullLiveSync,
  countSubjectFiles
} from './services/driveSyncService';
import {
  FileText,
  RefreshCw,
  CheckCircle2,
  FolderOpen,
  GraduationCap,
  ArrowLeft,
  ExternalLink,
  Layers,
  Clock
} from 'lucide-react';

export default function App() {
  // Live catalog state (supports multiple semesters + root files)
  const [catalog, setCatalog] = useState(() => getInitialCatalog());
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [hasNewUpdates, setHasNewUpdates] = useState(false);
  const [syncNotification, setSyncNotification] = useState(null);

  // Dashboard & Navigation state
  const [selectedSemesterId, setSelectedSemesterId] = useState(() => {
    const initial = getInitialCatalog();
    return initial.semesters?.[0]?.id || null;
  });
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [selectedSubfolder, setSelectedSubfolder] = useState(null);
  const [activeViewerNote, setActiveViewerNote] = useState(null);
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

  const semesters = useMemo(() => catalog.semesters || [], [catalog]);

  // Currently selected semester
  const currentSemester = useMemo(() => {
    if (semesters.length === 0) return null;
    return semesters.find((s) => s.id === selectedSemesterId) || semesters[0];
  }, [semesters, selectedSemesterId]);

  // Subjects inside the current semester
  const semesterSubjects = useMemo(() => currentSemester?.subjects || [], [currentSemester]);

  // Currently opened subject object
  const currentSubject = useMemo(() => {
    if (!selectedSubjectId) return null;
    return semesterSubjects.find((s) => s.id === selectedSubjectId) || null;
  }, [selectedSubjectId, semesterSubjects]);

  // Flat list of ALL notes across all semesters & root files (for Global Search, Bookmarks, Split Reader)
  const allFlatNotes = useMemo(() => {
    const flat = [];

    // Root-level files (e.g., Mtech Syllabus.pdf)
    if (Array.isArray(catalog.rootFiles)) {
      catalog.rootFiles.forEach((file) => {
        flat.push({
          ...file,
          subjectCode: file.subjectCode || 'SYLLABUS',
          subjectTitle: file.subjectTitle || catalog.rootTitle || 'Study Materials',
          subjectTag: 'Core',
          parentFolder: null,
          breadcrumb: file.breadcrumb || `${catalog.rootTitle || 'STUDY MATERIALS'} / ${file.name}`,
          meta: file.meta || getFileMeta(file.name, file.mimeType)
        });
      });
    }

    // Files inside each semester
    semesters.forEach((sem) => {
      if (Array.isArray(sem.directFiles)) {
        sem.directFiles.forEach((file) => {
          flat.push({
            ...file,
            semesterName: sem.name,
            subjectCode: sem.name,
            subjectTitle: sem.name,
            subjectTag: 'Core',
            parentFolder: null,
            breadcrumb: `${sem.name} / ${file.name}`,
            meta: file.meta || getFileMeta(file.name, file.mimeType)
          });
        });
      }

      (sem.subjects || []).forEach((subject) => {
        (subject.items || []).forEach((item) => {
          if (item.isFolder && Array.isArray(item.children)) {
            item.children
              .filter((c) => !c.isFolder)
              .forEach((child) => {
                flat.push({
                  ...child,
                  semesterName: sem.name,
                  subjectCode: subject.code,
                  subjectTitle: subject.title,
                  subjectTag: subject.tag,
                  parentFolder: item.name,
                  breadcrumb: `${sem.name} / ${subject.code} / ${item.name}`,
                  meta: getFileMeta(child.name, child.mimeType)
                });
              });
          } else if (!item.isFolder) {
            flat.push({
              ...item,
              semesterName: sem.name,
              subjectCode: subject.code,
              subjectTitle: subject.title,
              subjectTag: subject.tag,
              parentFolder: null,
              breadcrumb: `${sem.name} / ${subject.code}`,
              meta: getFileMeta(item.name, item.mimeType)
            });
          }
        });
      });
    });

    return flat;
  }, [catalog, semesters]);

  // Notes inside ONLY the currently opened subject (or selected subfolder)
  const openedSubjectNotes = useMemo(() => {
    if (!currentSubject) return [];

    if (selectedSubfolder && Array.isArray(selectedSubfolder.children)) {
      return selectedSubfolder.children
        .filter((it) => !it.isFolder)
        .map((it) => ({
          ...it,
          semesterName: currentSemester?.name,
          subjectCode: currentSubject.code,
          subjectTitle: currentSubject.title,
          parentFolder: selectedSubfolder.name,
          breadcrumb: `${currentSemester?.name || ''} / ${currentSubject.code} / ${selectedSubfolder.name}`,
          meta: getFileMeta(it.name, it.mimeType)
        }));
    }

    const files = [];
    (currentSubject.items || []).forEach((it) => {
      if (it.isFolder && Array.isArray(it.children)) {
        it.children
          .filter((c) => !c.isFolder)
          .forEach((child) => {
            files.push({
              ...child,
              semesterName: currentSemester?.name,
              subjectCode: currentSubject.code,
              subjectTitle: currentSubject.title,
              parentFolder: it.name,
              breadcrumb: `${currentSemester?.name || ''} / ${currentSubject.code} / ${it.name}`,
              meta: getFileMeta(child.name, child.mimeType)
            });
          });
      } else if (!it.isFolder) {
        files.push({
          ...it,
          semesterName: currentSemester?.name,
          subjectCode: currentSubject.code,
          subjectTitle: currentSubject.title,
          parentFolder: null,
          breadcrumb: `${currentSemester?.name || ''} / ${currentSubject.code}`,
          meta: getFileMeta(it.name, it.mimeType)
        });
      }
    });
    return files;
  }, [currentSubject, selectedSubfolder, currentSemester]);

  // Total files in the current semester
  const currentSemesterFileCount = useMemo(() => {
    if (!currentSemester) return 0;
    const direct = (currentSemester.directFiles || []).length;
    const inSubjects = (currentSemester.subjects || []).reduce(
      (sum, sub) => sum + countSubjectFiles(sub),
      0
    );
    return direct + inSubjects;
  }, [currentSemester]);

  // Live Sync Function
  const triggerLiveSync = useCallback(async (isManual = false) => {
    if (isSyncing) return;
    setIsSyncing(true);

    try {
      const previousTotalFiles = allFlatNotes.length;
      const updated = await performFullLiveSync(catalog);

      setCatalog(updated);
      setLastSyncTime(new Date());

      const countTotal = (cat) => {
        const rootCount = cat.rootFiles?.length || 0;
        const semCount = (cat.semesters || []).reduce((acc, sem) => {
          const direct = sem.directFiles?.length || 0;
          const subs = (sem.subjects || []).reduce((sAcc, sub) => sAcc + countSubjectFiles(sub), 0);
          return acc + direct + subs;
        }, 0);
        return rootCount + semCount;
      };

      const newTotalFiles = countTotal(updated);

      if (newTotalFiles !== previousTotalFiles) {
        setHasNewUpdates(true);
        setSyncNotification(`Drive changes detected: ${newTotalFiles} items synced`);
        setTimeout(() => setSyncNotification(null), 5000);
      } else if (isManual) {
        setSyncNotification('Drive is up to date');
        setTimeout(() => setSyncNotification(null), 3000);
      }
    } catch (err) {
      console.warn('Sync failed:', err);
      if (isManual) {
        setSyncNotification('Could not reach Google Drive right now');
        setTimeout(() => setSyncNotification(null), 3500);
      }
    } finally {
      setIsSyncing(false);
    }
  }, [catalog, allFlatNotes.length, isSyncing]);

  // Dynamic document tab title
  useEffect(() => {
    if (activeViewerNote) {
      document.title = `${activeViewerNote.name} · CipherNotes`;
    } else if (currentSubject) {
      document.title = `${currentSubject.code} · CipherNotes`;
    } else {
      document.title = 'CipherNotes';
    }
  }, [activeViewerNote, currentSubject]);

  // Auto-sync on mount and poll every 45 seconds
  useEffect(() => {
    triggerLiveSync(false);
    const interval = setInterval(() => {
      triggerLiveSync(false);
    }, 45000);
    return () => clearInterval(interval);
  }, []);

  // Bookmark toggle
  const handleToggleBookmark = (id) => {
    setBookmarkedIds((prev) => {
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

    setRecentNotes((prev) => {
      const filtered = prev.filter((n) => n.id !== note.id);
      const updated = [note, ...filtered].slice(0, 10);
      localStorage.setItem('sem1_recent_notes', JSON.stringify(updated));
      return updated;
    });
  };

  // Quick Open Syllabus
  const syllabusNote = useMemo(
    () => allFlatNotes.find((n) => n.name.toLowerCase().includes('syllabus')),
    [allFlatNotes]
  );

  const handleOpenSyllabus = () => {
    if (syllabusNote) handleOpenViewer(syllabusNote);
  };

  // Modal navigation (next/prev within opened subject or all notes)
  const navPool = currentSubject ? openedSubjectNotes : allFlatNotes;
  const currentNoteIndex = activeViewerNote
    ? navPool.findIndex((n) => n.id === activeViewerNote.id)
    : -1;
  const hasNextNote = currentNoteIndex >= 0 && currentNoteIndex < navPool.length - 1;
  const hasPrevNote = currentNoteIndex > 0;

  const handleNextNote = () => {
    if (hasNextNote) handleOpenViewer(navPool[currentNoteIndex + 1]);
  };

  const handlePrevNote = () => {
    if (hasPrevNote) handleOpenViewer(navPool[currentNoteIndex - 1]);
  };

  // Switch Semester cleanly
  const handleSelectSemester = (semId) => {
    setSelectedSemesterId(semId);
    setSelectedSubjectId(null);
    setSelectedSubfolder(null);
  };

  // Open Subject (shows ONLY that subject's data)
  const handleSelectSubject = (subjectId) => {
    setSelectedSubjectId(subjectId);
    setSelectedSubfolder(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Return to clean dashboard
  const handleBackToDashboard = () => {
    setSelectedSubjectId(null);
    setSelectedSubfolder(null);
  };

  return (
    <div id="top" className="min-h-screen bg-background relative flex flex-col selection:bg-white selection:text-black">
      {/* Visual textures matching portfolio */}
      <NoiseOverlay />
      <CustomCursor />

      {/* Floating Pill Navbar */}
      <Navbar
        onOpenSearch={() => setIsSearchOpen(true)}
        bookmarksCount={bookmarkedIds.size}
        onToggleBookmarks={() => setIsBookmarksOpen(true)}
        isSyncing={isSyncing}
        lastSyncTime={lastSyncTime}
        onTriggerSync={() => triggerLiveSync(true)}
        hasUpdates={hasNewUpdates}
        onGoHome={handleBackToDashboard}
      />

      {/* Sync Notification Toast */}
      {syncNotification && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-surface-200 border border-emerald-500/30 text-xs text-white shadow-2xl backdrop-blur-xl animate-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{syncNotification}</span>
        </div>
      )}

      {/* Show Hero ONLY on the clean Dashboard home view */}
      {!currentSubject && (
        <Hero
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenSyllabus={handleOpenSyllabus}
          hasSyllabus={Boolean(syllabusNote)}
        />
      )}

      {/* Main Content */}
      <main className={`max-w-7xl mx-auto px-4 md:px-8 w-full flex-1 ${currentSubject ? 'pt-24' : 'pt-4'}`}>
        {currentSubject ? (
          /* OPENED SUBJECT VIEW: Shows ONLY this subject's folders & files */
          <section id="subject-data-view" className="animate-in fade-in duration-200">
            {/* Subject Header Bar */}
            <div className="mb-6 p-5 sm:p-6 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleBackToDashboard}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition-all active:scale-95"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to {currentSemester?.name || 'Dashboard'}</span>
                  </button>

                  <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-white/10 text-zinc-300 border border-white/10">
                    {currentSemester?.name}
                  </span>

                  <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {openedSubjectNotes.length} {openedSubjectNotes.length === 1 ? 'file' : 'files'}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  {currentSubject.code}
                  {currentSubject.title !== currentSubject.code && (
                    <span className="text-zinc-400 font-normal text-lg sm:text-xl ml-2.5">
                      — {currentSubject.title}
                    </span>
                  )}
                </h1>
                {currentSubject.desc && (
                  <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl">
                    {currentSubject.desc}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={getDriveViewUrl(selectedSubfolder ? selectedSubfolder.id : currentSubject.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 hover:text-white transition-colors"
                >
                  <span>Open Folder in Drive</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Subfolder Explorer (Modules / Seminars inside this subject) */}
            <FileExplorer
              semesterName={currentSemester?.name}
              currentSubject={currentSubject}
              currentSubfolder={selectedSubfolder}
              onSelectSubfolder={(folder) => setSelectedSubfolder(folder)}
              onClearSubfolder={() => setSelectedSubfolder(null)}
              onClearSubject={handleBackToDashboard}
            />

            {/* ONLY this subject's files */}
            <NotesGrid
              notes={openedSubjectNotes}
              onOpenViewer={handleOpenViewer}
              bookmarkedIds={bookmarkedIds}
              onToggleBookmark={handleToggleBookmark}
              showControls
            />
          </section>
        ) : (
          /* CLEAN DASHBOARD VIEW: Shows Active Semester + List of All Subjects (NO messy file dump!) */
          <section id="dashboard-view" className="space-y-8">
            {/* Active Semester Selector Bar */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-emerald-400 shrink-0">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                      Current Semester
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                      {semesterSubjects.length} {semesterSubjects.length === 1 ? 'Subject' : 'Subjects'} · {currentSemesterFileCount} Notes
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight mt-0.5">
                    {currentSemester?.name || 'SEM 1 NOTES'}
                  </h2>
                </div>
              </div>

              {/* Semester Switcher Tabs + Root Files */}
              <div className="flex flex-wrap items-center gap-2">
                {semesters.map((sem) => {
                  const isActive = currentSemester?.id === sem.id;
                  return (
                    <button
                      key={sem.id}
                      onClick={() => handleSelectSemester(sem.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-mono transition-all ${isActive
                          ? 'bg-white text-black font-semibold shadow-glow-white'
                          : 'bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10'
                        }`}
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>{sem.name}</span>
                    </button>
                  );
                })}

                {catalog.rootFiles?.map((file) => (
                  <button
                    key={file.id}
                    onClick={() => handleOpenViewer(file)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs text-rose-300 hover:text-rose-200 transition-all"
                    title={`Open ${file.name}`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{file.name}</span>
                  </button>
                ))}

                <button
                  onClick={() => triggerLiveSync(true)}
                  disabled={isSyncing}
                  title="Sync folders & files from Google Drive"
                  className="p-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-emerald-400' : ''}`} />
                </button>
              </div>
            </div>

            {/* Quick Resume strip (only if the user has recently viewed files) */}
            {recentNotes.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/[0.02] border border-white/10">
                <span className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-400 mr-1">
                  <Clock className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Recent:</span>
                </span>
                {recentNotes.slice(0, 3).map((note) => (
                  <button
                    key={note.id}
                    onClick={() => handleOpenViewer(note)}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-200 hover:text-white transition-colors max-w-[220px]"
                    title={note.name}
                  >
                    <FileText className="w-3 h-3 text-zinc-400 shrink-0" />
                    <span className="truncate">{note.name}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Subjects List */}
            <div>
              <div className="mb-5">
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <h3 className="text-lg md:text-xl font-bold tracking-tight text-white">
                    Subjects in {currentSemester?.name || 'Semester'}
                  </h3>
                </div>
                <p className="text-xs text-zinc-400">
                  Select a subject below to view its modules, presentations, and study notes.
                </p>
              </div>

              {semesterSubjects.length > 0 ? (
                <SubjectCards
                  subjects={semesterSubjects}
                  selectedSubjectId={selectedSubjectId}
                  onSelectSubject={handleSelectSubject}
                />
              ) : (
                <div className="py-16 text-center rounded-2xl bg-white/[0.02] border border-white/10 p-8">
                  <Layers className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
                  <h4 className="text-sm font-semibold text-white mb-1">
                    No subject folders found in {currentSemester?.name}
                  </h4>
                  <p className="text-xs text-zinc-400">
                    Add folders inside {currentSemester?.name} in Google Drive and sync to see them here.
                  </p>
                </div>
              )}
            </div>

            {/* Direct files inside the semester (only shown if the semester has loose files outside subject folders) */}
            {currentSemester?.directFiles && currentSemester.directFiles.length > 0 && (
              <div className="pt-4 border-t border-white/10">
                <div className="flex items-center gap-2 mb-4">
                  <FileText className="w-4 h-4 text-zinc-400" />
                  <h3 className="text-sm font-semibold text-white">
                    General Files in {currentSemester.name}
                  </h3>
                </div>
                <NotesGrid
                  notes={currentSemester.directFiles}
                  onOpenViewer={handleOpenViewer}
                  bookmarkedIds={bookmarkedIds}
                  onToggleBookmark={handleToggleBookmark}
                />
              </div>
            )}
          </section>
        )}
      </main>

      {/* In-App Full Modal Document Viewer */}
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
        onClose={(shouldOpen) => setIsSearchOpen(shouldOpen === true)}
        allNotes={allFlatNotes}
        subjects={semesterSubjects}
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
      <Footer />
    </div>
  );
}
