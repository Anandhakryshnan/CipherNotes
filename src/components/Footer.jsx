import React from 'react';
import { ArrowUp, ExternalLink, Sparkles, FolderGit2 } from 'lucide-react';
import { DRIVE_CONFIG } from '../data/notesCatalog';

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="w-full flex justify-center pb-12 mt-20 px-4">
      <div className="relative group flex flex-col md:flex-row items-center gap-4 md:gap-6 px-8 py-4 rounded-3xl md:rounded-full bg-white/5 border border-white/10 backdrop-blur-md hover:bg-white/10 hover:border-white/20 transition-all duration-500 shadow-2xl overflow-hidden">
        
        {/* Signature Light-Sweep Shimmer Animation matching portfolio */}
        <div 
          className="absolute top-0 -inset-full h-full w-1/2 z-0 block transform -skew-x-12 bg-gradient-to-r from-transparent to-white/10 opacity-0 group-hover:opacity-100 group-hover:translate-x-[400%] transition-all duration-1000 ease-in-out pointer-events-none" 
          aria-hidden="true"
        />

        {/* Copyright */}
        <p className="relative z-10 text-white/60 text-xs font-light tracking-wide group-hover:text-white/70 transition-colors">
          © {new Date().getFullYear()} Anandha Krishnan. All rights reserved.
        </p>

        <div className="hidden md:block relative z-10 w-px h-4 bg-white/10" />

        {/* Google Drive Link */}
        <a
          href={DRIVE_CONFIG.driveUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="relative z-10 text-white/60 text-xs font-medium tracking-widest uppercase hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-full px-2 py-1 transition-colors flex items-center gap-1.5"
        >
          <FolderGit2 className="w-3 h-3" />
          <span>Drive Vault</span>
        </a>

        <div className="hidden md:block relative z-10 w-px h-4 bg-white/10" />

        {/* Portfolio Link */}
        <a
          href={DRIVE_CONFIG.portfolioUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="relative z-10 text-white/60 text-xs font-medium tracking-widest uppercase hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-full px-2 py-1 transition-colors flex items-center gap-1.5"
        >
          <Sparkles className="w-3 h-3 text-emerald-400" />
          <span>Portfolio</span>
        </a>

        <div className="hidden md:block relative z-10 w-px h-4 bg-white/10" />

        {/* Back to Top button */}
        <button
          onClick={scrollToTop}
          className="relative z-10 flex items-center gap-2 text-white/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-full px-2 py-1 transition-colors text-xs font-medium tracking-widest uppercase active:scale-95"
        >
          <span>Back to Top</span>
          <ArrowUp className="w-3 h-3 group-hover:-translate-y-0.5 transition-transform" />
        </button>

      </div>
    </footer>
  );
}
