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
  onSelectSubject,
  studiedIds = new Set()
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

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {subjects.map((sub) => {
        const isSelected = selectedSubjectId === sub.id;

        // Calculate total nested files & studied count
        let totalFiles = 0;
        let totalSubfolders = 0;
        let studiedCount = 0;
        (sub.items || []).forEach(it => {
          if (it.isFolder && it.children) {
            totalSubfolders++;
            it.children.filter(c => !c.isFolder).forEach(c => {
              totalFiles++;
              if (studiedIds.has(c.id)) studiedCount++;
            });
          } else if (it.isFolder) {
            totalSubfolders++;
          } else {
            totalFiles++;
            if (studiedIds.has(it.id)) studiedCount++;
          }
        });
        const progressPct = totalFiles > 0 ? Math.round((studiedCount / totalFiles) * 100) : 0;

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
              {/* Header: Icon & Code */}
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
              </div>

              {/* Title & Description */}
              <h3 className="text-base font-semibold text-white group-hover:text-white transition-colors mb-2 line-clamp-1">
                {sub.title}
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2 mb-4">
                {sub.desc}
              </p>

              {studiedCount > 0 && (
                <div className="mb-3">
                  <div className="flex items-center justify-between text-[10px] font-mono text-emerald-400 mb-1">
                    <span>{studiedCount}/{totalFiles} studied</span>
                    <span>{progressPct}%</span>
                  </div>
                  <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 rounded-full transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}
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
                  <span>{isSelected ? 'Opened' : 'Open'}</span>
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

