import { useEffect } from 'react';
import { X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_ITEMS: Array<{ keys: string[]; description: string }> = [
  { keys: ['Ctrl', 'S'], description: 'Save or update current conversion entry' },
  { keys: ['Ctrl', 'K'], description: 'Focus search across saved entries' },
  { keys: ['Ctrl', 'Shift', 'U'], description: 'Copy Sinhala Unicode output to clipboard' },
  { keys: ['Ctrl', 'Shift', 'F'], description: 'Copy Sinhala FM Font output to clipboard' },
  { keys: ['Ctrl', 'Shift', 'X'], description: 'Clear converter fields (with Undo)' },
  { keys: ['Ctrl', 'D'], description: 'Toggle Light / Dark theme' },
  { keys: ['?'], description: 'Open or close keyboard shortcuts' },
  { keys: ['Esc'], description: 'Close modal or clear active search' },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2
            id="shortcuts-modal-title"
            className="text-sm font-bold text-slate-900 dark:text-slate-100"
          >
            Keyboard Shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 px-4 py-1">
          {SHORTCUT_ITEMS.map((item) => (
            <div
              key={item.description}
              className="py-2.5 flex items-center justify-between gap-4"
            >
              <span className="text-xs text-slate-700 dark:text-slate-300">
                {item.description}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                {item.keys.map((key) => (
                  <kbd
                    key={key}
                    className="px-1.5 py-0.5 text-[11px] font-mono-code font-medium rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                  >
                    {key}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
          On macOS, use <span className="font-mono-code font-medium">Cmd (⌘)</span> in place of <span className="font-mono-code font-medium">Ctrl</span>.
        </div>
      </div>
    </div>
  );
}
