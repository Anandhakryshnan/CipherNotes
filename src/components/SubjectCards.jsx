import React from 'react';
import { 
  Network, 
  Terminal, 
  ShieldAlert, 
  Binary, 
  BookMarked, 
  HardDrive, 
  KeyRound, 
  Folder, 
  FileText, 
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import { getDriveViewUrl } from '../data/notesCatalog';

export default function SubjectCards({ 
  subjects, 
  selectedSubjectId, 
  onSelectSubject 
}) {
  const getSubjectIcon = (code) => {
    switch (code) {
      case 'ACN':
        return <Network className="w-5 h-5 text-blue-400" />;
      case 'AN LAB':
        return <Terminal className="w-5 h-5 text-emerald-400" />;
      case 'ETHICAL HACKING':
        return <ShieldAlert className="w-5 h-5 text-rose-400" />;
      case 'MFNS':
        return <Binary className="w-5 h-5 text-amber-400" />;
      case 'RESEARCH METHODOLOGY & IPR':
        return <BookMarked className="w-5 h-5 text-purple-400" />;
      case 'STORAGE MANAGEMENT & SECURITY':
        return <HardDrive className="w-5 h-5 text-cyan-400" />;
      case 'TIS':
        return <KeyRound className="w-5 h-5 text-yellow-400" />;
      default:
        return <Folder className="w-5 h-5 text-zinc-400" />;
    }
  };

  const getTagBadge = (tag) => {
    switch (tag) {
      case 'Core':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'Lab':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'Security':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'Mathematics':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'Research':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'Systems':
        return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
      default:
        return 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20';
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {subjects.map((sub) => {
        const isSelected = selectedSubjectId === sub.id;

        // Calculate total nested files
        let totalFiles = 0;
        let totalSubfolders = 0;
        sub.items.forEach(it => {
          if (it.children) {
            totalSubfolders++;
            totalFiles += it.children.filter(c => !c.isFolder).length;
          } else if (!it.isFolder) {
            totalFiles++;
          }
        });

        return (
          <div
            key={sub.id}
            onClick={() => onSelectSubject(sub.id)}
            className={`cursor-pointer rounded-2xl p-5 border transition-all duration-300 relative group flex flex-col justify-between ${
              isSelected
                ? 'bg-white/[0.08] border-white/40 shadow-glow-white ring-1 ring-white/30'
                : 'bg-white/[0.025] hover:bg-white/[0.06] border-white/10 hover:border-white/20'
            }`}
          >
            <div>
              {/* Header: Icon, Code & Tag */}
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 group-hover:scale-105 transition-transform">
                    {getSubjectIcon(sub.code)}
                  </div>
                  <div>
                    <span className="font-mono font-bold text-sm text-white tracking-wide">
                      {sub.code}
                    </span>
                  </div>
                </div>

                <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${getTagBadge(sub.tag)}`}>
                  {sub.tag}
                </span>
              </div>

              {/* Title & Description */}
              <h3 className="text-base font-semibold text-white group-hover:text-white transition-colors mb-2 line-clamp-1">
                {sub.title}
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2 mb-4">
                {sub.desc}
              </p>
            </div>

            {/* Footer with counts and direct action */}
            <div className="pt-3 border-t border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-400">
                <span className="flex items-center gap-1 text-white">
                  <FileText className="w-3.5 h-3.5 text-zinc-400" />
                  {totalFiles} files
                </span>
                {totalSubfolders > 0 && (
                  <span className="flex items-center gap-1 text-zinc-400">
                    <Folder className="w-3.5 h-3.5 text-zinc-500" />
                    {totalSubfolders} folders
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <a
                  href={getDriveViewUrl(sub.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  title="Open folder on Google Drive"
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <span className={`flex items-center gap-1 text-xs font-medium px-3 py-1 rounded-full transition-all ${
                  isSelected 
                    ? 'bg-white text-black font-semibold' 
                    : 'text-zinc-300 group-hover:text-white group-hover:bg-white/10'
                }`}>
                  <span>{isSelected ? 'Viewing' : 'Explore'}</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

