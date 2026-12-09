import React from 'react';
import { 
  Folder, 
  FolderOpen, 
  ChevronRight, 
  ArrowLeft,
  ExternalLink,
  Layers,
  Loader2
} from 'lucide-react';
import { getDriveViewUrl } from '../data/notesCatalog';

export default function FileExplorer({
  semesterName,
  currentSubject,
  folderStack = [],
  onSelectSubfolder,
  onNavigateDepth,
  onClearSubject,
  loadingFolderId = null
}) {
  if (!currentSubject) return null;

  const activeFolder = folderStack.length > 0 ? folderStack[folderStack.length - 1] : null;
  const activeItems = activeFolder ? (activeFolder.children || []) : (currentSubject.items || []);
  const subfolders = activeItems.filter((it) => it.isFolder);

  const driveTargetId = activeFolder ? activeFolder.id : currentSubject.id;

  return (
    <div className="mb-6 p-4 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-xl">
      {/* Breadcrumbs & Back Navigation */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-400 pb-3 border-b border-white/5">
        <button
          onClick={onClearSubject}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-zinc-200 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Subjects</span>
        </button>

        {semesterName && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
            <button
              onClick={onClearSubject}
              className="hover:text-white transition-colors text-zinc-400"
            >
              {semesterName}
            </button>
          </>
        )}

        <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />

        <button
          onClick={() => onNavigateDepth(0)}
          className={`flex items-center gap-1.5 hover:text-white transition-colors ${
            folderStack.length === 0 ? 'text-white font-semibold' : 'text-zinc-400'
          }`}
        >
          <span className="px-2 py-0.5 rounded bg-white/10 text-white font-mono">
            {currentSubject.code}
          </span>
          {currentSubject.title !== currentSubject.code && (
            <span className="hidden sm:inline text-zinc-300">
              {currentSubject.title}
            </span>
          )}
        </button>

        {folderStack.map((folder, index) => {
          const isLast = index === folderStack.length - 1;
          return (
            <React.Fragment key={folder.id}>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
              {isLast ? (
                <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold">
                  <FolderOpen className="w-3 h-3 text-emerald-400" />
                  {folder.name}
                </span>
              ) : (
                <button
                  onClick={() => onNavigateDepth(index + 1)}
                  className="hover:text-white transition-colors text-zinc-300"
                >
                  {folder.name}
                </button>
              )}
            </React.Fragment>
          );
        })}

        <div className="ml-auto flex items-center gap-2">
          <a
            href={getDriveViewUrl(driveTargetId)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white hover:underline"
          >
            <span>Open in Drive</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Subfolder Cards if current level has subfolders (or top-level shortcut when empty) */}
      {(subfolders.length > 0 || folderStack.length > 0) && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Folder className="w-3.5 h-3.5 text-emerald-400" />
              {activeFolder
                ? (subfolders.length > 0
                  ? `Folders inside ${activeFolder.name} (${subfolders.length})`
                  : `Viewing ${activeFolder.name}`)
                : `Folders inside ${currentSubject.code} (${subfolders.length})`}
            </span>

            {folderStack.length > 0 && (
              <div className="flex items-center gap-2">
                {folderStack.length > 1 && (
                  <button
                    onClick={() => onNavigateDepth(folderStack.length - 1)}
                    className="flex items-center gap-1 text-xs text-zinc-300 hover:text-white px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span>Up</span>
                  </button>
                )}
                <button
                  onClick={() => onNavigateDepth(0)}
                  className="flex items-center gap-1 text-xs text-zinc-300 hover:text-white px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                >
                  <Layers className="w-3 h-3" />
                  <span>Show All Files</span>
                </button>
              </div>
            )}
          </div>

          {subfolders.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {subfolders.map((folder) => {
                const isLoadingThis = loadingFolderId === folder.id;
                const childrenCount = Array.isArray(folder.children) ? folder.children.length : null;

                return (
                  <button
                    key={folder.id}
                    onClick={() => onSelectSubfolder(folder)}
                    disabled={isLoadingThis}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 text-zinc-300 disabled:opacity-60"
                  >
                    {isLoadingThis ? (
                      <Loader2 className="w-4 h-4 shrink-0 text-emerald-400 animate-spin" />
                    ) : (
                      <Folder className="w-4 h-4 shrink-0 text-zinc-400" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate">
                        {folder.name}
                      </p>
                      <p className="text-[10px] font-mono text-zinc-500">
                        {isLoadingThis
                          ? 'Loading...'
                          : childrenCount !== null
                            ? `${childrenCount} ${childrenCount === 1 ? 'item' : 'items'}`
                            : 'Open folder'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
