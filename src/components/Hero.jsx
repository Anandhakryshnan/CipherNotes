import React, { useState } from 'react';
import { 
  FolderCheck, 
  FileText, 
  ExternalLink,
  Sparkles,
  Search
} from 'lucide-react';
import { DRIVE_CONFIG } from '../data/notesCatalog';
import { getRandomQuote } from '../data/motivationalQuotes';

export default function Hero({ 
  onOpenSearch,
  onOpenSyllabus,
  hasSyllabus
}) {
  const [quote, setQuote] = useState(() => getRandomQuote());

  const handleShuffleQuote = () => {
    setQuote(getRandomQuote());
  };

  return (
    <section className="relative pt-28 pb-8 px-4 md:px-8 overflow-hidden">
      {/* Radial vignette dot matrix background matching portfolio */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-40 portfolio-grid" 
        aria-hidden="true" 
      />

      {/* Subtle ambient lighting orb matching portfolio */}
      <div 
        className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[300px] bg-white/[0.03] blur-[120px] rounded-full pointer-events-none" 
        aria-hidden="true" 
      />

      <div className="max-w-5xl mx-auto relative z-10 flex flex-col items-center text-center">
        {/* Top Status Pill */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold tracking-wide text-white/90 backdrop-blur-md mb-5 shadow-xl">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span>M.Tech CSE · Network & Security</span>
          <span className="w-1 h-1 rounded-full bg-white/30" />
          <span className="text-emerald-400 font-mono">Live Auto-Sync Active</span>
        </div>

        {/* Main Title */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white max-w-4xl leading-[1.1] mb-4">
          CipherNotes Vault
        </h1>

        {/* Random Motivational Quote (from 200 quotes collection) */}
        <div 
          onClick={handleShuffleQuote}
          title="Click to generate another quote"
          className="group cursor-pointer mb-7 max-w-2xl px-4 py-2 rounded-2xl hover:bg-white/[0.03] transition-all duration-300"
        >
          <p className="font-handwritten text-2xl sm:text-3xl text-zinc-200 group-hover:text-white transition-colors leading-relaxed">
            "{quote.text}"
          </p>
          <p className="text-xs font-mono text-zinc-400 mt-1 flex items-center justify-center gap-1.5">
            <span>— {quote.author}</span>
            <Sparkles className="w-3 h-3 text-zinc-500 group-hover:text-amber-400 transition-colors" />
          </p>
        </div>

        {/* Clean Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            onClick={onOpenSearch}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-black font-semibold text-xs sm:text-sm rounded-full hover:bg-zinc-200 transition-all shadow-glow-white active:scale-95"
          >
            <Search className="w-4 h-4 text-black" />
            <span>Search Notes</span>
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/10 text-black">
              Ctrl K
            </kbd>
          </button>

          {hasSyllabus && (
            <button
              onClick={onOpenSyllabus}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/5 border border-white/10 text-white font-medium text-xs sm:text-sm hover:bg-white/10 hover:border-white/20 transition-all backdrop-blur-md"
            >
              <FileText className="w-4 h-4 text-rose-400" />
              <span>M.Tech Syllabus</span>
            </button>
          )}

          <a
            href={DRIVE_CONFIG.driveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/5 border border-white/10 text-zinc-300 font-medium text-xs sm:text-sm hover:text-white hover:bg-white/10 hover:border-white/20 transition-all backdrop-blur-md group"
          >
            <FolderCheck className="w-4 h-4 text-zinc-400 group-hover:text-emerald-400 transition-colors" />
            <span>Open Drive</span>
            <ExternalLink className="w-3.5 h-3.5 text-zinc-500 group-hover:text-white" />
          </a>
        </div>
      </div>
    </section>
  );
}
