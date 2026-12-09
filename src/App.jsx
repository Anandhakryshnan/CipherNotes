import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
  fetchLiveFolder,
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
  Share2,
  Check
} from 'lucide-react';

function collectFilesRecursive(items, context) {
  const files = [];
  if (!Array.isArray(items)) return files;

  items.forEach((item) => {
    if (item.isFolder) {
      if (Array.isArray(item.children)) {
        const nextBreadcrumb = context.breadcrumb
          ? `${context.breadcrumb} / ${item.name}`
          : item.name;
        files.push(
          ...collectFilesRecursive(item.children, {
            ...context,
            parentFolder: item.name,
            breadcrumb: nextBreadcrumb
          })
        );
      }
    } else {
      files.push({
        ...item,
        semesterName: context.semesterName,
        subjectCode: context.subjectCode,
        subjectTitle: context.subjectTitle,
        parentFolder: context.parentFolder || null,
        breadcrumb: context.breadcrumb || item.name,
        meta: item.meta || getFileMeta(item.name, item.mimeType)
      });
    }
  });

  return files;
}

function getInitialUrlState(initialCatalog) {
  try {
    const params = new URLSearchParams(window.location.search);
    const semParam = params.get('sem');
    const subjectParam = params.get('subject');
    const noteParam = params.get('note');
    const semesters = initialCatalog?.semesters || [];

    let semId = semesters[0]?.id || null;
    if (semParam) {
      const matchedSem = semesters.find(
        (s) => s.id === semParam || s.name.toLowerCase() === semParam.toLowerCase()
      );
      if (matchedSem) semId = matchedSem.id;
    } else if (subjectParam) {
      const ownerSem = semesters.find((s) =>
        (s.subjects || []).some((sub) => sub.id === subjectParam || sub.code === subjectParam)
      );
      if (ownerSem) semId = ownerSem.id;
    }

    let subjectId = null;
    if (subjectParam) {
      const targetSem = semesters.find((s) => s.id === semId);
      const matchedSub = (targetSem?.subjects || []).find(
        (sub) => sub.id === subjectParam || sub.code === subjectParam
      );
      subjectId = matchedSub ? matchedSub.id : subjectParam;
    }

    return { semId, subjectId, noteId: noteParam };
  } catch (e) {
    return {
      semId: initialCatalog?.semesters?.[0]?.id || null,
      subjectId: null,
      noteId: null
    };
  }
}

export default function App() {
  // Live catalog state (supports multiple semesters + root files)
  const [catalog, setCatalog] = useState(() => getInitialCatalog());
  const initialUrlState = useMemo(() => getInitialUrlState(catalog), []);
  const pendingNoteIdRef = useRef(initialUrlState.noteId);

  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [hasNewUpdates, setHasNewUpdates] = useState(false);
  const [syncNotification, setSyncNotification] = useState(null);
  const toastTimerRef = useRef(null);
  const catalogRef = useRef(catalog);
  const isSyncingRef = useRef(false);

  // Dashboard & Navigation state
  const [selectedSemesterId, setSelectedSemesterId] = useState(initialUrlState.semId);
  const [selectedSubjectId, setSelectedSubjectId] = useState(initialUrlState.subjectId);
  const [folderStack, setFolderStack] = useState([]);
  const [loadingFolderId, setLoadingFolderId] = useState(null);
  const [activeViewerNote, setActiveViewerNote] = useState(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const [copiedSubjectLink, setCopiedSubjectLink] = useState(false);

  // Bookmarks in localStorage
  const [bookmarkedIds, setBookmarkedIds] = useState(() => {
    try {
      const saved = localStorage.getItem('sem1_bookmarks');
      return new Set(saved ? JSON.parse(saved) : []);
    } catch (e) {
      return new Set();
    }
  });

  // Studied / Completed progress in localStorage
  const [studiedIds, setStudiedIds] = useState(() => {
    try {
      const saved = localStorage.getItem('ciphernotes_studied_ids');
      return new Set(saved ? JSON.parse(saved) : []);
    } catch (e) {
      return new Set();
    }
  });

  // Recent notes in localStorage (used only inside BookmarksDrawer history)
  const [recentNotes, setRecentNotes] = useState(() => {
    try {
      const saved = localStorage.getItem('sem1_recent_notes');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const showToast = useCallback((message, duration = 4500) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setSyncNotification(message);
    toastTimerRef.current = setTimeout(() => {
      setSyncNotification(null);
    }, duration);
  }, []);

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

  const currentSubfolder = folderStack.length > 0 ? folderStack[folderStack.length - 1] : null;

  // Flat list of ALL notes across all semesters & root files (for Global Search & Bookmarks)
  const allFlatNotes = useMemo(() => {
    const flat = [];

    // Root-level files (e.g., Mtech Syllabus.pdf)
    if (Array.isArray(catalog.rootFiles)) {
      catalog.rootFiles.forEach((file) => {
        flat.push({
          ...file,
          subjectCode: file.subjectCode || 'SYLLABUS',
          subjectTitle: file.subjectTitle || catalog.rootTitle || 'Study Materials',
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
            parentFolder: null,
            breadcrumb: `${sem.name} / ${file.name}`,
            meta: file.meta || getFileMeta(file.name, file.mimeType)
          });
        });
      }

      (sem.subjects || []).forEach((subject) => {
        flat.push(
          ...collectFilesRecursive(subject.items || [], {
            semesterName: sem.name,
            subjectCode: subject.code,
            subjectTitle: subject.title,
            parentFolder: null,
            breadcrumb: `${sem.name} / ${subject.code}`
          })
        );
      });
    });

    return flat;
  }, [catalog, semesters]);

  // Notes inside ONLY the currently opened subject (or active subfolder branch)
  const openedSubjectNotes = useMemo(() => {
    if (!currentSubject) return [];

    if (currentSubfolder) {
      const folderPath = folderStack.map((f) => f.name).join(' / ');
      return collectFilesRecursive(currentSubfolder.children || [], {
        semesterName: currentSemester?.name,
        subjectCode: currentSubject.code,
        subjectTitle: currentSubject.title,
        parentFolder: currentSubfolder.name,
        breadcrumb: `${currentSemester?.name || ''} / ${currentSubject.code} / ${folderPath}`
      });
    }

    return collectFilesRecursive(currentSubject.items || [], {
      semesterName: currentSemester?.name,
      subjectCode: currentSubject.code,
      subjectTitle: currentSubject.title,
      parentFolder: null,
      breadcrumb: `${currentSemester?.name || ''} / ${currentSubject.code}`
    });
  }, [currentSubject, currentSubfolder, folderStack, currentSemester]);

  const openedSubjectStudiedCount = useMemo(() => {
    if (!openedSubjectNotes.length) return 0;
    return openedSubjectNotes.filter((n) => studiedIds.has(n.id)).length;
  }, [openedSubjectNotes, studiedIds]);

  // Total files & studied files in the current semester
  const currentSemesterFileCount = useMemo(() => {
    if (!currentSemester) return 0;
    const direct = (currentSemester.directFiles || []).length;
    const inSubjects = (currentSemester.subjects || []).reduce(
      (sum, sub) => sum + countSubjectFiles(sub),
      0
    );
    return direct + inSubjects;
  }, [currentSemester]);

  const currentSemesterStudiedCount = useMemo(() => {
    if (!currentSemester || studiedIds.size === 0) return 0;
    let count = 0;
    (currentSemester.directFiles || []).forEach((f) => {
      if (studiedIds.has(f.id)) count++;
    });
    (currentSemester.subjects || []).forEach((sub) => {
      collectFilesRecursive(sub.items || [], {
        semesterName: currentSemester.name,
        subjectCode: sub.code,
        subjectTitle: sub.title
      }).forEach((f) => {
        if (studiedIds.has(f.id)) count++;
      });
    });
    return count;
  }, [currentSemester, studiedIds]);

  useEffect(() => {
    catalogRef.current = catalog;
  }, [catalog]);

  // Live Sync Function
  const triggerLiveSync = useCallback(async (isManual = false) => {
    if (isSyncingRef.current) return;
    isSyncingRef.current = true;
    setIsSyncing(true);

    try {
      const countTotal = (cat) => {
        const rootCount = cat.rootFiles?.length || 0;
        const semCount = (cat.semesters || []).reduce((acc, sem) => {
          const direct = sem.directFiles?.length || 0;
          const subs = (sem.subjects || []).reduce((sAcc, sub) => sAcc + countSubjectFiles(sub), 0);
          return acc + direct + subs;
        }, 0);
        return rootCount + semCount;
      };

      const previousTotalFiles = countTotal(catalogRef.current);
      const updated = await performFullLiveSync(catalogRef.current);

      catalogRef.current = updated;
      setCatalog(updated);
      setLastSyncTime(new Date());

      const newTotalFiles = countTotal(updated);

      if (newTotalFiles !== previousTotalFiles) {
        setHasNewUpdates(true);
        showToast(`Drive changes detected: ${newTotalFiles} items synced`, 5000);
      } else if (isManual) {
        showToast('Drive is up to date', 3000);
      }
    } catch (err) {
      console.warn('Sync failed:', err);
      if (isManual) {
        showToast('Could not reach Google Drive right now', 3500);
      }
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  }, [showToast]);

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

  // Studied / Done toggle & reset
  const handleToggleStudied = (id) => {
    setStudiedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem('ciphernotes_studied_ids', JSON.stringify([...next]));
      return next;
    });
  };

  const handleResetStudied = () => {
    setStudiedIds(new Set());
    localStorage.removeItem('ciphernotes_studied_ids');
    showToast('Study progress reset', 3000);
  };

  const handleImportData = (data) => {
    if (Array.isArray(data.bookmarkedIds)) {
      const mergedBookmarks = new Set([...bookmarkedIds, ...data.bookmarkedIds]);
      setBookmarkedIds(mergedBookmarks);
      localStorage.setItem('sem1_bookmarks', JSON.stringify([...mergedBookmarks]));
    }
    if (Array.isArray(data.studiedIds)) {
      const mergedStudied = new Set([...studiedIds, ...data.studiedIds]);
      setStudiedIds(mergedStudied);
      localStorage.setItem('ciphernotes_studied_ids', JSON.stringify([...mergedStudied]));
    }
    showToast('Bookmarks & study progress restored!', 3500);
  };

  const handleCopySubjectLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedSubjectLink(true);
    setTimeout(() => setCopiedSubjectLink(false), 1800);
  };

  // Focus timer completion notification
  const handleTimerComplete = useCallback((minutes) => {
    showToast(`Focus session complete (${minutes}m)! Great work.`, 6000);
  }, [showToast]);

  // Open note in viewer
  const handleOpenViewer = useCallback((note) => {
    setActiveViewerNote(note);

    setRecentNotes((prev) => {
      const filtered = prev.filter((n) => n.id !== note.id);
      const updated = [note, ...filtered].slice(0, 10);
      localStorage.setItem('sem1_recent_notes', JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Resolve deep-linked ?note=... URL parameter once notes are available
  useEffect(() => {
    if (!pendingNoteIdRef.current) return;
    const match = allFlatNotes.find((n) => n.id === pendingNoteIdRef.current);
    if (match) {
      handleOpenViewer(match);
      pendingNoteIdRef.current = null;
    }
  }, [allFlatNotes, handleOpenViewer]);

  // Sync URL query parameters cleanly for shareable deep-links & refresh persistence
  useEffect(() => {
    try {
      const params = new URLSearchParams();
      const defaultSemId = semesters[0]?.id;
      if (selectedSemesterId && (selectedSemesterId !== defaultSemId || selectedSubjectId)) {
        params.set('sem', selectedSemesterId);
      }
      if (selectedSubjectId) {
        params.set('subject', selectedSubjectId);
      }
      if (activeViewerNote?.id) {
        params.set('note', activeViewerNote.id);
      }
      const query = params.toString();
      const nextUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname;
      window.history.replaceState(null, '', nextUrl);
    } catch (e) {
      // Ignore history API restrictions
    }
  }, [semesters, selectedSemesterId, selectedSubjectId, activeViewerNote]);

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
    setFolderStack([]);
  };

  // Open Subject (shows ONLY that subject's data)
  const handleSelectSubject = (subjectId) => {
    setSelectedSubjectId(subjectId);
    setFolderStack([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Return to clean dashboard
  const handleBackToDashboard = () => {
    setSelectedSubjectId(null);
    setFolderStack([]);
  };

  // Drill into a subfolder (fetches deeper nested folders on demand if not pre-fetched)
  const handleSelectSubfolder = async (folder) => {
    if (Array.isArray(folder.children)) {
      setFolderStack((prev) => [...prev, folder]);
      return;
    }

    setLoadingFolderId(folder.id);
    try {
      const liveData = await fetchLiveFolder(folder.id);
      const hydratedFolder = {
        ...folder,
        children: liveData && Array.isArray(liveData.items) ? liveData.items : []
      };
      setFolderStack((prev) => [...prev, hydratedFolder]);
    } catch (err) {
      setFolderStack((prev) => [...prev, { ...folder, children: [] }]);
    } finally {
      setLoadingFolderId(null);
    }
  };

  const handleNavigateDepth = (depth) => {
    setFolderStack((prev) => prev.slice(0, depth));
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
        onTimerComplete={handleTimerComplete}
      />

      {/* Toast Notification (Sync updates & Focus Timer completion) */}
      {syncNotification && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-surface-200 border border-emerald-500/30 text-xs text-white shadow-2xl backdrop-blur-xl animate-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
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

                  {openedSubjectStudiedCount > 0 && (
                    <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {openedSubjectStudiedCount}/{openedSubjectNotes.length} studied
                    </span>
                  )}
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
                <button
                  onClick={handleCopySubjectLink}
                  title="Copy shareable link to this subject"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 hover:text-white transition-colors"
                >
                  {copiedSubjectLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Share</span>
                    </>
                  )}
                </button>

                <a
                  href={getDriveViewUrl(currentSubfolder ? currentSubfolder.id : currentSubject.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 hover:text-white transition-colors"
                >
                  <span>Open Folder in Drive</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Subfolder Explorer (supports nested folders inside this subject) */}
            <FileExplorer
              semesterName={currentSemester?.name}
              currentSubject={currentSubject}
              folderStack={folderStack}
              onSelectSubfolder={handleSelectSubfolder}
              onNavigateDepth={handleNavigateDepth}
              onClearSubject={handleBackToDashboard}
              loadingFolderId={loadingFolderId}
            />

            {/* ONLY this subject's files */}
            <NotesGrid
              key={currentSubject.id}
              notes={openedSubjectNotes}
              onOpenViewer={handleOpenViewer}
              bookmarkedIds={bookmarkedIds}
              onToggleBookmark={handleToggleBookmark}
              studiedIds={studiedIds}
              onToggleStudied={handleToggleStudied}
              showControls
            />
          </section>
        ) : (
          /* CLEAN DASHBOARD VIEW: Shows Active Semester + List of All Subjects */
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
                      {currentSemesterStudiedCount > 0 ? ` · ${currentSemesterStudiedCount} Studied` : ''}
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
                      className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-mono transition-all ${
                        isActive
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
                  studiedIds={studiedIds}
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
                  studiedIds={studiedIds}
                  onToggleStudied={handleToggleStudied}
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
          currentIndex={currentNoteIndex}
          totalCount={navPool.length}
          isBookmarked={bookmarkedIds.has(activeViewerNote.id)}
          onToggleBookmark={handleToggleBookmark}
          isStudied={studiedIds.has(activeViewerNote.id)}
          onToggleStudied={handleToggleStudied}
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
        studiedIds={studiedIds}
        bookmarkedIds={bookmarkedIds}
      />

      {/* Bookmarks & Progress Slide-out Drawer */}
      <BookmarksDrawer
        isOpen={isBookmarksOpen}
        onClose={() => setIsBookmarksOpen(false)}
        allNotes={allFlatNotes}
        bookmarkedIds={bookmarkedIds}
        onToggleBookmark={handleToggleBookmark}
        onClearBookmarks={handleClearBookmarks}
        recentNotes={recentNotes}
        onSelectNote={handleOpenViewer}
        studiedIds={studiedIds}
        onResetStudied={handleResetStudied}
        onImportData={handleImportData}
      />

      {/* Footer matching portfolio aesthetic */}
      <Footer />
    </div>
  );
}
