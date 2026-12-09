import React, { useState } from 'react';
import { 
  FolderGit2, 
  Search, 
  Bookmark, 
  ExternalLink, 
  Menu, 
  X, 
  RefreshCw,
  KeyRound
} from 'lucide-react';
import { DRIVE_CONFIG } from '../data/notesCatalog';
import FocusTimer from './FocusTimer';

export default function Navbar({ 
  onOpenSearch, 
  bookmarksCount, 
  onToggleBookmarks,
  isSyncing,
  lastSyncTime,
  onTriggerSync,
  hasUpdates,
  onGoHome,
  onTimerComplete
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Format last sync time (e.g., 'Live', '2m ago')
  const getSyncLabel = () => {
    if (!lastSyncTime) return 'Live';
    const diff = Math.floor((Date.now() - new Date(lastSyncTime).getTime()) / 1000);
    if (diff < 30) return 'Live';
    if (diff < 60) return `${diff}s ago`;
    const mins = Math.floor(diff / 60);
    return `${mins}m ago`;
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-40 px-3 md:px-8 py-3.5 pointer-events-none">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Left: Brand Pill */}
        <div className="pointer-events-auto flex items-center gap-2.5">
          <a 
            href="#top"
            onClick={(e) => {
              if (onGoHome) {
                e.preventDefault();
                onGoHome();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-surface-200/85 border border-white/10 shadow-2xl backdrop-blur-xl hover:border-white/20 transition-all group"
          >
            <div className="w-6 h-6 rounded-full bg-white text-black flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
              <KeyRound className="w-3.5 h-3.5 text-black" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold tracking-wider text-white uppercase flex items-center gap-1.5 font-mono">
                CipherNotes
              </span>
            </div>
          </a>

          {/* Live Sync Pill matching portfolio status badge */}
          <button
            onClick={onTriggerSync}
            disabled={isSyncing}
            title="Click to manually check for added or removed files in Google Drive"
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] font-mono text-zinc-300 backdrop-blur-md transition-all group"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-zinc-400">Live Drive Sync:</span>
            <span className="text-white font-medium flex items-center gap-1">
              {getSyncLabel()}
              <RefreshCw className={`w-3 h-3 text-zinc-400 group-hover:text-emerald-400 transition-colors ${isSyncing ? 'animate-spin text-emerald-400' : ''}`} />
            </span>
            {hasUpdates && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            )}
          </button>
        </div>

        {/* Center: Search & Quick Actions (Desktop Floating Pill) */}
        <div className="pointer-events-auto hidden md:flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-surface-200/85 border border-white/10 shadow-2xl backdrop-blur-xl">
          
          {/* Quick Search Trigger */}
          <button
            onClick={onOpenSearch}
            className="flex items-center gap-3 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/15 text-xs text-zinc-400 hover:text-white transition-all group"
          >
            <Search className="w-3.5 h-3.5 text-zinc-400 group-hover:text-white transition-colors" />
            <span>Search notes, syllabus, modules...</span>
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/40 border border-white/10 text-zinc-400">
              Ctrl K
            </kbd>
          </button>

          <div className="w-px h-4 bg-white/10 mx-0.5" />

          {/* Bookmarks Toggle */}
          <button
            onClick={onToggleBookmarks}
            className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs text-zinc-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <Bookmark className="w-3.5 h-3.5 text-amber-400" />
            <span>Pinned</span>
            {bookmarksCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-amber-400/20 text-amber-300 border border-amber-400/30">
                {bookmarksCount}
              </span>
            )}
          </button>

          <div className="w-px h-4 bg-white/10 mx-0.5" />

          {/* Study Focus Timer */}
          <FocusTimer onComplete={onTimerComplete} />
        </div>

        {/* Right: Google Drive Folder Link */}
        <div className="pointer-events-auto hidden md:flex items-center gap-2">
          {/* External Google Drive Folder Link */}
          <a
            href={DRIVE_CONFIG.driveUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open Root Google Drive Folder in new tab"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-300 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all backdrop-blur-md group"
          >
            <FolderGit2 className="w-3.5 h-3.5 text-zinc-400 group-hover:text-emerald-400 transition-colors" />
            <span>Open Drive</span>
            <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-white transition-colors" />
          </a>
        </div>

        {/* Mobile menu button */}
        <div className="pointer-events-auto flex items-center gap-2 md:hidden">
          <FocusTimer onComplete={onTimerComplete} compact />
          <button
            onClick={onTriggerSync}
            disabled={isSyncing}
            className="p-2 rounded-full bg-surface-200/80 border border-white/10 text-white"
            title="Sync Drive"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-emerald-400' : 'text-zinc-300'}`} />
          </button>
          <button
            onClick={onOpenSearch}
            className="p-2 rounded-full bg-surface-200/80 border border-white/10 text-white"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-full bg-surface-200/80 border border-white/10 text-white"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="pointer-events-auto mt-3 p-4 rounded-2xl bg-surface-200 border border-white/10 shadow-2xl backdrop-blur-2xl md:hidden flex flex-col gap-3">
          <div className="flex items-center justify-between pb-2 border-b border-white/10 text-xs text-zinc-400">
            <span className="font-mono font-bold text-white tracking-wider">CipherNotes</span>
            <button 
              onClick={onTriggerSync}
              className="font-mono text-emerald-400 flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Sync Drive</span>
            </button>
          </div>

          <button
            onClick={() => {
              onToggleBookmarks();
              setMobileMenuOpen(false);
            }}
            className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-200"
          >
            <span className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-amber-400" />
              Pinned Notes
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white/10 font-mono text-zinc-300">
              {bookmarksCount}
            </span>
          </button>

          <a
            href={DRIVE_CONFIG.driveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-200 hover:bg-white/10"
          >
            <FolderGit2 className="w-4 h-4 text-emerald-400" />
            Open Shared Drive Folder
          </a>
        </div>
      )}
    </nav>
  );
}
