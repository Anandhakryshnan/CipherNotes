import React, { useState } from 'react';
import { 
  FolderCheck, 
  FileText, 
  ShieldCheck, 
  Layers, 
  Eye, 
  ExternalLink,
  BookOpenCheck,
  Sparkles,
  Search,
  RefreshCw,
  FileCode
} from 'lucide-react';
import { DRIVE_CONFIG } from '../data/notesCatalog';
import { getRandomQuote } from '../data/motivationalQuotes';

export default function Hero({ 
  activeFilter, 
  onSelectFilter, 
  totalFiles, 
  totalFolders, 
  onOpenSearch,
  onOpenSplitReader,
  onOpenSyllabus,
  isSyncing,
  onTriggerSync
}) {
  // Random motivational quote selected from 200 quotes collection on each refresh
  const [quote, setQuote] = useState(() => getRandomQuote());

  const handleShuffleQuote = () => {
    setQuote(getRandomQuote());
  };
  const filters = [
    { id: 'ALL', label: 'All Resources' },
    { id: 'Core', label: 'Core Networks (ACN)' },
    { id: 'Security', label: 'Security & Defense' },
    { id: 'Mathematics', label: 'Maths & Theory (MFNS)' },
    { id: 'Lab', label: 'Lab Manuals' },
    { id: 'Research', label: 'Research & IPR' }
  ];

  return (
    <section className="relative pt-32 pb-12 px-4 md:px-8 overflow-hidden">
      
      {/* Radial vignette dot matrix background matching portfolio */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-40 portfolio-grid" 
        aria-hidden="true" 
      />

      {/* Subtle ambient lighting orb matching portfolio */}
      <div 
        className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-white/[0.03] blur-[120px] rounded-full pointer-events-none" 
        aria-hidden="true" 
      />

      <div className="max-w-6xl mx-auto relative z-10 flex flex-col items-center text-center">
        
        {/* Top Badges */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold tracking-wide text-white/90 backdrop-blur-md mb-6 shadow-xl">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span>M.Tech CSE · Network & Security</span>
          <span className="w-1 h-1 rounded-full bg-white/30" />
          <span className="text-emerald-400 font-mono">Live Auto-Sync Active</span>
        </div>

        {/* Main Title */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-white max-w-4xl leading-[1.1] mb-5">
          CipherNotes Vault
        </h1>

        {/* Subtitle with Caveat handwritten accent - Random Motivational Quote from 200 quotes collection */}
        <p className="text-base sm:text-lg md:text-xl text-zinc-400 max-w-2xl leading-relaxed mb-4">
          All semester notes, textbooks, slides, and syllabus files dynamically synchronized directly with Google Drive.
        </p>

        <div 
          onClick={handleShuffleQuote}
          title="Click to generate another quote"
          className="group cursor-pointer mb-8 max-w-2xl px-4 py-2 rounded-2xl hover:bg-white/[0.03] transition-all duration-300"
        >
          <p className="font-handwritten text-2xl sm:text-3xl text-zinc-200 group-hover:text-white transition-colors leading-relaxed">
            "{quote.text}"
          </p>
          <p className="text-xs font-mono text-zinc-400 mt-1 flex items-center justify-center gap-1.5">
            <span>— {quote.author}</span>
            <Sparkles className="w-3 h-3 text-zinc-500 group-hover:text-amber-400 transition-colors" />
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
          <button
            onClick={onOpenSearch}
            className="flex items-center gap-2.5 px-6 py-3 bg-white text-black font-semibold text-sm rounded-full hover:bg-zinc-200 transition-all shadow-glow-white active:scale-95"
          >
            <Search className="w-4 h-4 text-black" />
            <span>Search All Resources</span>
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/10 text-black">
              Ctrl K
            </kbd>
          </button>

          {/* Quick Syllabus Button */}
          <button
            onClick={onOpenSyllabus}
            className="flex items-center gap-2 px-5 py-3 rounded-full bg-white/5 border border-white/10 text-white font-medium text-sm hover:bg-white/10 hover:border-white/20 transition-all backdrop-blur-md"
          >
            <FileText className="w-4 h-4 text-rose-400" />
            <span>Open M.Tech Syllabus</span>
          </button>

          <button
            onClick={onOpenSplitReader}
            className="flex items-center gap-2 px-5 py-3 rounded-full bg-white/5 border border-white/10 text-white font-medium text-sm hover:bg-white/10 hover:border-white/20 transition-all backdrop-blur-md"
          >
            <BookOpenCheck className="w-4 h-4 text-emerald-400" />
            <span>Split Reader Mode</span>
          </button>

          <a
            href={DRIVE_CONFIG.driveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-5 py-3 rounded-full bg-white/5 border border-white/10 text-zinc-300 font-medium text-sm hover:text-white hover:bg-white/10 hover:border-white/20 transition-all backdrop-blur-md group"
          >
            <FolderCheck className="w-4 h-4 text-zinc-400 group-hover:text-emerald-400 transition-colors" />
            <span>Open Drive (Viewer Access)</span>
            <ExternalLink className="w-3.5 h-3.5 text-zinc-500 group-hover:text-white" />
          </a>
        </div>

        {/* Live Metrics Grid Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-3xl mb-12">
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-md flex flex-col items-center">
            <span className="text-2xl font-bold font-mono text-white">7+</span>
            <span className="text-xs text-zinc-400 mt-0.5">Subject Modules</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-md flex flex-col items-center">
            <span className="text-2xl font-bold font-mono text-emerald-400">{totalFiles}</span>
            <span className="text-xs text-zinc-400 mt-0.5">Live Documents</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-md flex flex-col items-center">
            <span className="text-2xl font-bold font-mono text-white">{totalFolders}</span>
            <span className="text-xs text-zinc-400 mt-0.5">Folders & Seminars</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-md flex flex-col items-center">
            <span className="text-2xl font-bold font-mono text-amber-300">Auto</span>
            <span className="text-xs text-zinc-400 mt-0.5">Drive Live Sync</span>
          </div>
        </div>

        {/* Category Filter Chips matching portfolio pill buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2 max-w-3xl p-1.5 rounded-full bg-surface-200/60 border border-white/10 backdrop-blur-xl">
          {filters.map(filter => {
            const isActive = activeFilter === filter.id;
            return (
              <button
                key={filter.id}
                onClick={() => onSelectFilter(filter.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-white text-black font-semibold shadow-md'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

      </div>
    </section>
  );
}
