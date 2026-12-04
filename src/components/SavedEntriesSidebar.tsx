import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  History,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BackupSnapshot, InputMethod, SavedEntry } from '../types';
import { INPUT_METHOD_META } from '../utils/sinhalaConverter';

interface SavedEntriesSidebarProps {
  entries: SavedEntry[];
  snapshots: BackupSnapshot[];
  activeEntryId: string | null;
  searchQuery: string;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onSearchChange: (q: string) => void;
  onSelectEntry: (entry: SavedEntry) => void;
  onDeleteEntry: (id: string) => void;
  onCopyEntry: (entry: SavedEntry, format: 'unicode' | 'font') => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onRestoreSnapshot: (snapshot: BackupSnapshot) => void;
  onCreateManualSnapshot: () => void;
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function SavedEntriesSidebar({
  entries,
  snapshots,
  activeEntryId,
  searchQuery,
  searchInputRef,
  onSearchChange,
  onSelectEntry,
  onDeleteEntry,
  onCopyEntry,
  onExportBackup,
  onImportBackup,
  onRestoreSnapshot,
  onCreateManualSnapshot,
}: SavedEntriesSidebarProps) {
  const [methodFilter, setMethodFilter] = useState<'all' | InputMethod>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showSnapshots, setShowSnapshots] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (methodFilter !== 'all' && entry.inputMethod !== methodFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.sourceText.toLowerCase().includes(q) ||
        entry.unicodeText.toLowerCase().includes(q) ||
        entry.sinhalaFontText.toLowerCase().includes(q)
      );
    });
  }, [entries, searchQuery, methodFilter]);

  const handleQuickCopy = (
    e: React.MouseEvent,
    entry: SavedEntry,
    format: 'unicode' | 'font'
  ) => {
    e.stopPropagation();
    onCopyEntry(entry, format);
    setCopiedId(`${entry.id}-${format}`);
    window.setTimeout(() => setCopiedId(null), 1400);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportBackup(file);
      e.target.value = '';
    }
  };

  const latestSnapshot = snapshots[0] ?? null;

  return (
    <aside
      aria-label="Saved entries and backups"
      className="h-full min-h-0 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
    >
      {/* Top Search & Filter */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Saved Entries
          </h2>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {filteredEntries.length} of {entries.length}
          </span>
        </div>

        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search entries... (Ctrl+K)"
            aria-label="Search saved entries"
            className="w-full h-9 pl-8 pr-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Method filter segmented control */}
        <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
          {(
            [
              ['all', 'All'],
              ['singlish', 'Singlish'],
              ['wijesekara', 'Wijesekara'],
            ] as Array<['all' | InputMethod, string]>
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setMethodFilter(val)}
              className={`py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                methodFilter === val
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Entries List */}
      <div className="flex-1 min-h-0 overflow-y-auto panel-scroll divide-y divide-slate-100 dark:divide-slate-800/80">
        {filteredEntries.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-5 py-8">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {entries.length === 0
                ? 'No saved entries yet'
                : 'No matching entries'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {entries.length === 0
                ? 'Type Sinhala text in the converter and click Save (Ctrl+S) to keep reusable snippets.'
                : 'Try searching by Sinhala Unicode, Singlish text, or clear your active filter.'}
            </p>
          </div>
        ) : (
          filteredEntries.map((entry) => {
            const isActive = entry.id === activeEntryId;
            return (
              <div
                key={entry.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectEntry(entry)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectEntry(entry);
                  }
                }}
                className={`p-3 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 ${
                  isActive
                    ? 'bg-orange-50/70 dark:bg-orange-950/30'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 font-sinhala truncate">
                    {entry.title}
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteEntry(entry.id);
                    }}
                    title="Delete entry"
                    aria-label={`Delete ${entry.title}`}
                    className="p-1 -mr-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="mt-1 font-sinhala text-xs text-slate-700 dark:text-slate-300 line-clamp-2 leading-relaxed">
                  {entry.unicodeText}
                </p>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                    <span>{INPUT_METHOD_META[entry.inputMethod].shortLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeTime(entry.updatedAt)}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleQuickCopy(e, entry, 'unicode')}
                      title="Copy Unicode"
                      className="h-6 px-1.5 inline-flex items-center gap-1 rounded text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {copiedId === `${entry.id}-unicode` ? (
                        <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>Uni</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleQuickCopy(e, entry, 'font')}
                      title="Copy FM Font"
                      className="h-6 px-1.5 inline-flex items-center gap-1 rounded text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {copiedId === `${entry.id}-font` ? (
                        <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>FM</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Automated Local Backups & Export/Restore Footer */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Auto Backup
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
              {latestSnapshot
                ? `${snapshots.length} snapshots · ${formatRelativeTime(latestSnapshot.createdAt)}`
                : 'Local storage active'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSnapshots((v) => !v)}
            className="h-7 px-2 inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <History className="w-3.5 h-3.5" />
            <span>{showSnapshots ? 'Hide' : 'History'}</span>
          </button>
        </div>

        {showSnapshots && (
          <div className="max-h-32 overflow-y-auto panel-scroll rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 divide-y divide-slate-100 dark:divide-slate-800">
            <div className="px-2.5 py-1.5 flex items-center justify-between bg-slate-50 dark:bg-slate-900">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Restore points
              </span>
              <button
                type="button"
                onClick={onCreateManualSnapshot}
                className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
              >
                Save snapshot
              </button>
            </div>
            {snapshots.length === 0 ? (
              <p className="px-2.5 py-2 text-[11px] text-slate-500 dark:text-slate-400">
                Snapshots are created automatically as you save entries.
              </p>
            ) : (
              snapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]"
                >
                  <div className="min-w-0 text-slate-700 dark:text-slate-300 tabular-nums truncate">
                    <span>{snap.entryCount} entries</span>
                    <span className="mx-1 text-slate-400">·</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {formatRelativeTime(snap.createdAt)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRestoreSnapshot(snap)}
                    className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 font-medium hover:underline cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restore</span>
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onExportBackup}
            className="h-8 px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-8 px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>
    </aside>
  );
}
