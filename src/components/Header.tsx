import { Keyboard, Moon, Sun } from 'lucide-react';
import { MobileTab } from '../types';

interface HeaderProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenShortcuts: () => void;
  mobileTab: MobileTab;
  onChangeMobileTab: (tab: MobileTab) => void;
  savedCount: number;
}

export function Header({
  darkMode,
  onToggleDarkMode,
  onOpenShortcuts,
  mobileTab,
  onChangeMobileTab,
  savedCount,
}: HeaderProps) {
  return (
    <header className="h-14 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 sm:px-5 grid grid-cols-[auto_1fr_auto] items-center gap-3 sm:gap-6">
      {/* Zone 1: Brand mark */}
      <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
        <div
          className="w-8 h-8 rounded-lg bg-orange-600 text-white flex items-center justify-center font-sinhala text-base font-bold leading-none select-none shadow-xs"
          aria-hidden="true"
        >
          සි
        </div>
        <span className="text-[15px] sm:text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
          Sinhala Unicode
        </span>
      </div>

      {/* Zone 2: Responsive view switcher on mobile/tablet; clean quiet spacer on desktop */}
      <div className="flex justify-center min-w-0">
        <nav
          aria-label="Workspace views"
          className="flex lg:hidden items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80"
        >
          <button
            type="button"
            onClick={() => onChangeMobileTab('converter')}
            className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mobileTab === 'converter'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Converter
          </button>
          <button
            type="button"
            onClick={() => onChangeMobileTab('guidelines')}
            className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mobileTab === 'guidelines'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Guidelines
          </button>
          <button
            type="button"
            onClick={() => onChangeMobileTab('saved')}
            className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              mobileTab === 'saved'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Saved ({savedCount})
          </button>
        </nav>

        <div className="hidden lg:flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
          <span>Singlish &amp; Wijesekara</span>
          <span aria-hidden="true">·</span>
          <span>Real-Time Unicode &amp; FM Font</span>
          <span aria-hidden="true">·</span>
          <span>Offline Local Backup</span>
        </div>
      </div>

      {/* Zone 3: Primary utility controls */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenShortcuts}
          title="Keyboard shortcuts (?)"
          aria-label="Open keyboard shortcuts"
          className="h-9 px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-orange-600"
        >
          <Keyboard className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">Shortcuts</span>
        </button>

        <button
          type="button"
          onClick={onToggleDarkMode}
          title="Toggle dark mode (Ctrl+D)"
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="h-9 px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-orange-600"
        >
          {darkMode ? (
            <>
              <Sun className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-slate-600 shrink-0" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
