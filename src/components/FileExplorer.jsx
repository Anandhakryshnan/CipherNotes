import React from 'react';
import { 
  Folder, 
  FolderOpen, 
  ChevronRight, 
  CornerDownRight, 
  FileText, 
  ArrowLeft,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { getDriveViewUrl } from '../data/notesCatalog';

export default function FileExplorer({
  currentSubject,
  currentSubfolder,
  onSelectSubfolder,
  onClearSubfolder,
  onClearSubject
}) {
  if (!currentSubject) return null;

  // Find subfolders in current subject
  const subfolders = currentSubject.items.filter(it => it.isFolder);

  return (
    <div className="mb-6 p-4 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-xl">
      
      {/* Breadcrumbs Navigation */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-400 mb-4 pb-3 border-b border-white/5">
        <button
          onClick={onClearSubject}
          className="hover:text-white transition-colors flex items-center gap-1 text-zinc-400"
        >
          All Subjects
        </button>

        <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />

        <button
          onClick={onClearSubfolder}
          className={`flex items-center gap-1 hover:text-white transition-colors ${
            !currentSubfolder ? 'text-white font-semibold' : 'text-zinc-400'
          }`}
        >
          <span className="px-2 py-0.5 rounded bg-white/10 text-white font-mono">
            {currentSubject.code}
          </span>
          <span className="hidden sm:inline text-zinc-300">
            {currentSubject.title}
          </span>
        </button>

        {currentSubfolder && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold">
              <FolderOpen className="w-3 h-3 text-emerald-400" />
              {currentSubfolder.name}
            </span>
          </>
        )}

        <div className="ml-auto flex items-center gap-2">
          <a
            href={getDriveViewUrl(currentSubfolder ? currentSubfolder.id : currentSubject.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white hover:underline"
          >
            <span>Drive Folder</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Subfolder Chips / Cards if subject has subfolders */}
      {subfolders.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Folder className="w-3.5 h-3.5 text-emerald-400" />
              Modules & Seminar Subfolders ({subfolders.length})
            </span>

            {currentSubfolder && (
              <button
                onClick={onClearSubfolder}
                className="flex items-center gap-1 text-xs text-zinc-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Show All in {currentSubject.code}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {subfolders.map(folder => {
              const isActive = currentSubfolder?.id === folder.id;
              const childrenCount = folder.children ? folder.children.length : 0;

              return (
                <button
                  key={folder.id}
                  onClick={() => onSelectSubfolder(folder)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                    isActive
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 shadow-sm'
                      : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 text-zinc-300'
                  }`}
                >
                  <Folder className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400 fill-emerald-400/20' : 'text-zinc-400'}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium truncate">
                      {folder.name}
                    </p>
                    <p className="text-[10px] font-mono text-zinc-500">
                      {childrenCount} {childrenCount === 1 ? 'item' : 'items'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}

