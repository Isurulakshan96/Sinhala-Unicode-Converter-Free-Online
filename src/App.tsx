import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConverterWorkspace } from './components/ConverterWorkspace';
import { GuidelinesSidebar } from './components/GuidelinesSidebar';
import { Header } from './components/Header';
import { SavedEntriesSidebar } from './components/SavedEntriesSidebar';
import { ShortcutsModal } from './components/ShortcutsModal';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  BackupSnapshot,
  InputMethod,
  MobileTab,
  SavedEntry,
  ToastMessage,
} from './types';
import { convertInput } from './utils/sinhalaConverter';
import {
  deriveDefaultTitle,
  validateBackupPayload,
  validateEntryInput,
} from './utils/validation';

const MAX_SNAPSHOTS = 12;

interface DraftState {
  sourceText: string;
  entryTitle: string;
  inputMethod: InputMethod;
}

const DEFAULT_DRAFT: DraftState = {
  sourceText: '',
  entryTitle: '',
  inputMethod: 'singlish',
};

const SAMPLE_SINGLISH =
  'aayuboewan! shrii laxkaawea si\\nhala yunikoed pariwarthakaya.';

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.focus();
    temp.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(temp);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const [darkMode, setDarkMode] = useLocalStorage<boolean>(
    'sinhala_converter_dark_v1',
    typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches
  );

  const [draft, setDraft] = useLocalStorage<DraftState>(
    'sinhala_converter_draft_v1',
    DEFAULT_DRAFT
  );

  const [entries, setEntries] = useLocalStorage<SavedEntry[]>(
    'sinhala_converter_entries_v1',
    []
  );

  const [snapshots, setSnapshots] = useLocalStorage<BackupSnapshot[]>(
    'sinhala_converter_snapshots_v1',
    []
  );

  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileTab, setMobileTab] = useState<MobileTab>('converter');
  const [showValidation, setShowValidation] = useState(false);
  const [copiedField, setCopiedField] = useState<'source' | 'unicode' | 'font' | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const showToast = useCallback(
    (
      text: string,
      tone: ToastMessage['tone'] = 'info',
      action?: { label: string; onAction: () => void }
    ) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: createId('toast'),
        text,
        tone,
        actionLabel: action?.label,
        onAction: action?.onAction,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, action ? 4500 : 2400);
    },
    []
  );

  // Real-time Sinhala Unicode + FM Abhaya conversion
  const { unicodeText, sinhalaFontText } = useMemo(
    () => convertInput(draft.sourceText, draft.inputMethod),
    [draft.sourceText, draft.inputMethod]
  );

  // Live form validation
  const validation = useMemo(
    () =>
      validateEntryInput(
        draft.sourceText,
        draft.entryTitle,
        entries,
        editingEntryId
      ),
    [draft.sourceText, draft.entryTitle, entries, editingEntryId]
  );

  // Helper to push an automated backup snapshot
  const recordSnapshot = useCallback(
    (nextEntries: SavedEntry[], reason: BackupSnapshot['reason']) => {
      const snap: BackupSnapshot = {
        id: createId('snap'),
        createdAt: new Date().toISOString(),
        entryCount: nextEntries.length,
        entries: nextEntries,
        reason,
      };
      setSnapshots((prev) => [snap, ...prev].slice(0, MAX_SNAPSHOTS));
    },
    [setSnapshots]
  );

  const handleSourceChange = useCallback(
    (val: string) => {
      setDraft((prev) => ({ ...prev, sourceText: val }));
      if (showValidation) setShowValidation(false);
    },
    [setDraft, showValidation]
  );

  const handleEntryTitleChange = useCallback(
    (val: string) => {
      setDraft((prev) => ({ ...prev, entryTitle: val }));
      if (showValidation) setShowValidation(false);
    },
    [setDraft, showValidation]
  );

  const handleInputMethodChange = useCallback(
    (method: InputMethod) => {
      setDraft((prev) => ({ ...prev, inputMethod: method }));
    },
    [setDraft]
  );

  const handleCopy = useCallback(
    async (field: 'source' | 'unicode' | 'font', text: string) => {
      if (!text) return;
      const ok = await copyTextToClipboard(text);
      if (ok) {
        setCopiedField(field);
        const label =
          field === 'unicode'
            ? 'Sinhala Unicode copied'
            : field === 'font'
              ? 'Sinhala FM Font copied'
              : 'Input text copied';
        showToast(label, 'success');
        window.setTimeout(() => {
          setCopiedField((curr) => (curr === field ? null : curr));
        }, 1500);
      } else {
        showToast('Clipboard access unavailable in this browser.', 'warning');
      }
    },
    [showToast]
  );

  const handleSave = useCallback(() => {
    setShowValidation(true);
    if (!validation.valid) {
      showToast(validation.error || 'Please check your input.', 'warning');
      return;
    }

    const now = new Date().toISOString();
    const resolvedTitle =
      draft.entryTitle.trim() ||
      deriveDefaultTitle(unicodeText, draft.sourceText);

    let nextEntries: SavedEntry[];
    if (editingEntryId) {
      nextEntries = entries.map((item) =>
        item.id === editingEntryId
          ? {
              ...item,
              title: resolvedTitle,
              sourceText: draft.sourceText,
              unicodeText,
              sinhalaFontText,
              inputMethod: draft.inputMethod,
              updatedAt: now,
            }
          : item
      );
      showToast('Entry updated and backed up.', 'success');
    } else {
      const newEntry: SavedEntry = {
        id: createId('entry'),
        title: resolvedTitle,
        sourceText: draft.sourceText,
        unicodeText,
        sinhalaFontText,
        inputMethod: draft.inputMethod,
        createdAt: now,
        updatedAt: now,
      };
      nextEntries = [newEntry, ...entries];
      setEditingEntryId(newEntry.id);
      showToast('Entry saved and backed up.', 'success');
    }

    setEntries(nextEntries);
    recordSnapshot(nextEntries, 'auto');
    setShowValidation(false);
  }, [
    validation,
    draft,
    unicodeText,
    sinhalaFontText,
    editingEntryId,
    entries,
    setEntries,
    recordSnapshot,
    showToast,
  ]);

  const handleClear = useCallback(() => {
    if (!draft.sourceText && !draft.entryTitle) return;
    const previousDraft = { ...draft };
    const previousEditId = editingEntryId;
    setDraft((prev) => ({ ...prev, sourceText: '', entryTitle: '' }));
    setEditingEntryId(null);
    setShowValidation(false);
    inputRef.current?.focus();
    showToast('Editor cleared.', 'info', {
      label: 'Undo',
      onAction: () => {
        setDraft(previousDraft);
        setEditingEntryId(previousEditId);
        setToast(null);
      },
    });
  }, [draft, editingEntryId, setDraft, showToast]);

  const handleLoadSample = useCallback(() => {
    setDraft({
      sourceText: SAMPLE_SINGLISH,
      entryTitle: 'ආයුබෝවන් Sample',
      inputMethod: 'singlish',
    });
    setEditingEntryId(null);
    setShowValidation(false);
    inputRef.current?.focus();
  }, [setDraft]);

  const handleInsertSnippet = useCallback(
    (snippet: string) => {
      const el = inputRef.current;
      const current = draft.sourceText;

      if (el && document.activeElement === el) {
        const start = el.selectionStart ?? current.length;
        const end = el.selectionEnd ?? current.length;
        const updated = current.slice(0, start) + snippet + current.slice(end);
        setDraft((prev) => ({ ...prev, sourceText: updated }));
        window.requestAnimationFrame(() => {
          el.focus();
          const caret = start + snippet.length;
          el.setSelectionRange(caret, caret);
        });
      } else {
        setDraft((prev) => ({ ...prev, sourceText: prev.sourceText + snippet }));
        if (el) {
          window.requestAnimationFrame(() => {
            el.focus();
          });
        }
      }

      if (mobileTab === 'guidelines') {
        const converted = convertInput(snippet, draft.inputMethod).unicodeText;
        showToast(`Inserted ${snippet} → ${converted}`, 'info');
      }
    },
    [draft.sourceText, draft.inputMethod, mobileTab, setDraft, showToast]
  );

  const handleSelectEntry = useCallback(
    (entry: SavedEntry) => {
      setDraft({
        sourceText: entry.sourceText,
        entryTitle: entry.title,
        inputMethod: entry.inputMethod,
      });
      setEditingEntryId(entry.id);
      setShowValidation(false);
      setMobileTab('converter');
      window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    },
    [setDraft]
  );

  const handleDeleteEntry = useCallback(
    (id: string) => {
      const target = entries.find((e) => e.id === id);
      if (!target) return;
      const previous = entries;
      const next = entries.filter((e) => e.id !== id);
      setEntries(next);
      recordSnapshot(next, 'auto');
      if (editingEntryId === id) {
        setEditingEntryId(null);
      }
      showToast(`Deleted "${target.title}".`, 'info', {
        label: 'Undo',
        onAction: () => {
          setEntries(previous);
          setToast(null);
        },
      });
    },
    [entries, editingEntryId, setEntries, recordSnapshot, showToast]
  );

  const handleCopyEntry = useCallback(
    async (entry: SavedEntry, format: 'unicode' | 'font') => {
      const text = format === 'unicode' ? entry.unicodeText : entry.sinhalaFontText;
      const ok = await copyTextToClipboard(text);
      if (ok) {
        showToast(
          format === 'unicode'
            ? `Copied Unicode for "${entry.title}"`
            : `Copied FM Font for "${entry.title}"`,
          'success'
        );
      }
    },
    [showToast]
  );

  const handleExportBackup = useCallback(() => {
    const payload = {
      app: 'Sinhala Unicode Converter',
      version: 1,
      exportedAt: new Date().toISOString(),
      entries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `sinhala-unicode-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported ${entries.length} entries to JSON backup.`, 'success');
  }, [entries, showToast]);

  const handleImportBackup = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const validated = validateBackupPayload(parsed);
          if (!validated) {
            showToast('Invalid backup file format.', 'warning');
            return;
          }
          // Preserve a safety snapshot before importing
          if (entries.length > 0) {
            recordSnapshot(entries, 'pre-restore');
          }
          // Merge by ID, preferring imported items
          const byId = new Map<string, SavedEntry>();
          for (const existing of entries) {
            byId.set(existing.id, existing);
          }
          for (const imported of validated) {
            byId.set(imported.id, imported);
          }
          const merged = Array.from(byId.values()).sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt)
          );
          setEntries(merged);
          recordSnapshot(merged, 'auto');
          showToast(
            `Restored ${validated.length} entries from backup.`,
            'success'
          );
        } catch {
          showToast('Could not read JSON backup file.', 'warning');
        }
      };
      reader.readAsText(file);
    },
    [entries, recordSnapshot, setEntries, showToast]
  );

  const handleRestoreSnapshot = useCallback(
    (snapshot: BackupSnapshot) => {
      if (entries.length > 0) {
        recordSnapshot(entries, 'pre-restore');
      }
      setEntries(snapshot.entries);
      setEditingEntryId(null);
      showToast(`Restored snapshot (${snapshot.entryCount} entries).`, 'success');
    },
    [entries, recordSnapshot, setEntries, showToast]
  );

  const handleCreateManualSnapshot = useCallback(() => {
    recordSnapshot(entries, 'manual');
    showToast('Backup snapshot created.', 'success');
  }, [entries, recordSnapshot, showToast]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const isTyping =
        targetTag === 'INPUT' ||
        targetTag === 'TEXTAREA' ||
        targetTag === 'SELECT';

      if (mod && key === 's') {
        e.preventDefault();
        handleSave();
        return;
      }

      if (mod && key === 'k') {
        e.preventDefault();
        setMobileTab('saved');
        window.requestAnimationFrame(() => {
          searchInputRef.current?.focus();
        });
        return;
      }

      if (mod && e.shiftKey && key === 'u') {
        e.preventDefault();
        void handleCopy('unicode', unicodeText);
        return;
      }

      if (mod && e.shiftKey && key === 'f') {
        e.preventDefault();
        void handleCopy('font', sinhalaFontText);
        return;
      }

      if (mod && e.shiftKey && key === 'x') {
        e.preventDefault();
        handleClear();
        return;
      }

      if (mod && key === 'd') {
        e.preventDefault();
        setDarkMode((prev) => !prev);
        return;
      }

      if (!mod && !isTyping && e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (e.key === 'Escape' && !shortcutsOpen && searchQuery) {
        setSearchQuery('');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleSave,
    handleCopy,
    handleClear,
    unicodeText,
    sinhalaFontText,
    setDarkMode,
    shortcutsOpen,
    searchQuery,
  ]);

  return (
    <div className="h-dvh w-full overflow-hidden grid grid-rows-[auto_minmax(0,1fr)] bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Header
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        mobileTab={mobileTab}
        onChangeMobileTab={setMobileTab}
        savedCount={entries.length}
      />

      {/* Modern CSS Grid 3-column desktop shell; single viewport-locked pane on mobile */}
      <main className="min-h-0 overflow-hidden grid grid-cols-1 lg:grid-cols-[276px_minmax(0,1fr)_316px] xl:grid-cols-[296px_minmax(0,1fr)_340px]">
        {/* Left Sidebar: Saved Entries, Search & Automated Local Backups */}
        <div
          className={`min-h-0 h-full overflow-hidden ${
            mobileTab === 'saved' ? 'block' : 'hidden lg:block'
          }`}
        >
          <SavedEntriesSidebar
            entries={entries}
            snapshots={snapshots}
            activeEntryId={editingEntryId}
            searchQuery={searchQuery}
            searchInputRef={searchInputRef}
            onSearchChange={setSearchQuery}
            onSelectEntry={handleSelectEntry}
            onDeleteEntry={handleDeleteEntry}
            onCopyEntry={handleCopyEntry}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onRestoreSnapshot={handleRestoreSnapshot}
            onCreateManualSnapshot={handleCreateManualSnapshot}
          />
        </div>

        {/* Center Main Workspace: Perfectly Centered Converter */}
        <div
          className={`min-h-0 h-full overflow-hidden ${
            mobileTab === 'converter' ? 'block' : 'hidden lg:block'
          }`}
        >
          <ConverterWorkspace
            sourceText={draft.sourceText}
            unicodeText={unicodeText}
            sinhalaFontText={sinhalaFontText}
            entryTitle={draft.entryTitle}
            inputMethod={draft.inputMethod}
            editingEntryId={editingEntryId}
            validation={validation}
            showValidation={showValidation}
            copiedField={copiedField}
            inputRef={inputRef}
            onSourceChange={handleSourceChange}
            onEntryTitleChange={handleEntryTitleChange}
            onInputMethodChange={handleInputMethodChange}
            onCopy={handleCopy}
            onClear={handleClear}
            onSave={handleSave}
            onLoadSample={handleLoadSample}
            onCancelEdit={() => {
              setEditingEntryId(null);
              setDraft((prev) => ({ ...prev, entryTitle: '' }));
            }}
          />
        </div>

        {/* Right Sidebar: Typing Guidelines & Clickable Character Grids */}
        <div
          className={`min-h-0 h-full overflow-hidden ${
            mobileTab === 'guidelines' ? 'block' : 'hidden lg:block'
          }`}
        >
          <GuidelinesSidebar
            inputMethod={draft.inputMethod}
            onInputMethodChange={handleInputMethodChange}
            onInsertSnippet={handleInsertSnippet}
          />
        </div>
      </main>

      <ShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      {/* Compact non-blocking feedback toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium shadow-lg whitespace-nowrap"
        >
          <span>{toast.text}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={toast.onAction}
              className="text-orange-400 hover:text-orange-300 font-semibold underline underline-offset-2 cursor-pointer"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
