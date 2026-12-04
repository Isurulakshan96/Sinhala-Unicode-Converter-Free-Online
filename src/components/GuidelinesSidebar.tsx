import { useState } from 'react';
import { GuidelineCategory, InputMethod, KeyHintItem } from '../types';
import {
  SINGLISH_KEY_HINTS,
  SINGLISH_SPECIAL,
  SINGLISH_VOWELS,
  WIJESEKARA_HINTS,
  WIJESEKARA_SPECIAL,
  WIJESEKARA_VOWELS,
} from '../utils/sinhalaConverter';

interface GuidelinesSidebarProps {
  inputMethod: InputMethod;
  onInputMethodChange: (method: InputMethod) => void;
  onInsertSnippet: (snippet: string) => void;
}

function HintGrid({
  title,
  items,
  onInsert,
}: {
  title: string;
  items: KeyHintItem[];
  onInsert: (snippet: string) => void;
}) {
  return (
    <div className="flex flex-col">
      <div className="px-2.5 py-1.5 bg-slate-700 dark:bg-slate-800 text-white text-[11px] font-semibold tracking-wide rounded-t-lg">
        {title}
      </div>
      <div className="grid grid-cols-6 border-x border-b border-slate-200 dark:border-slate-800 rounded-b-lg overflow-hidden bg-white dark:bg-slate-900">
        {items.map((item, idx) => (
          <button
            key={`${item.sinhala}-${item.keys}-${idx}`}
            type="button"
            onClick={() => onInsert(item.insertText)}
            title={`Insert "${item.insertText}" → ${item.sinhala}`}
            className="flex flex-col items-center justify-center py-1.5 px-0.5 border-r border-b border-slate-100 dark:border-slate-800/80 hover:bg-orange-50 dark:hover:bg-orange-950/40 active:bg-orange-100 dark:active:bg-orange-950/70 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500"
          >
            <span className="font-sinhala text-[13px] font-semibold leading-tight text-slate-900 dark:text-slate-100 group-hover:text-orange-700 dark:group-hover:text-orange-300">
              {item.sinhala}
            </span>
            <span className="font-mono-code text-[10px] leading-tight text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-full px-0.5">
              {item.keys}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function GuidelinesSidebar({
  inputMethod,
  onInputMethodChange,
  onInsertSnippet,
}: GuidelinesSidebarProps) {
  const [category, setCategory] = useState<GuidelineCategory>('all');

  const isWijesekara = inputMethod === 'wijesekara';
  const hints = isWijesekara ? WIJESEKARA_HINTS : SINGLISH_KEY_HINTS;
  const vowels = isWijesekara ? WIJESEKARA_VOWELS : SINGLISH_VOWELS;
  const special = isWijesekara ? WIJESEKARA_SPECIAL : SINGLISH_SPECIAL;
  const modeLabel = isWijesekara ? 'Wijesekara' : 'Default';

  return (
    <aside
      aria-label="Sinhala typing guidelines"
      className="h-full min-h-0 flex flex-col border-l border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60"
    >
      {/* Top Controls: Input Method & Section Filter */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5 shrink-0">
        <div>
          <label
            htmlFor="input-method-select"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
          >
            Sinhala Input Method
          </label>
          <select
            id="input-method-select"
            value={inputMethod}
            onChange={(e) => onInputMethodChange(e.target.value as InputMethod)}
            className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 cursor-pointer"
          >
            <option value="singlish">Default (Singlish Phonetic)</option>
            <option value="wijesekara">Wijesekara (SLS 1134)</option>
            <option value="unicode">Direct Sinhala Unicode</option>
          </select>
        </div>

        {/* Category Filter Tabs */}
        <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          {(
            [
              ['all', 'All'],
              ['hints', 'Keys'],
              ['vowels', 'Vowels'],
              ['special', 'Special'],
            ] as Array<[GuidelineCategory, string]>
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setCategory(val)}
              className={`py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                category === val
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {inputMethod === 'unicode'
            ? 'Direct Unicode mode converts Sinhala Unicode straight to FM Abhaya font.'
            : 'Click any tile below to insert directly at your cursor position.'}
        </p>
      </div>

      {/* Scrollable internal grid container (keeps page viewport locked!) */}
      <div className="flex-1 min-h-0 overflow-y-auto panel-scroll p-3 space-y-3">
        {(category === 'all' || category === 'hints') && (
          <HintGrid
            title={`Key Typing Hints (${modeLabel})`}
            items={hints}
            onInsert={onInsertSnippet}
          />
        )}

        {(category === 'all' || category === 'vowels') && (
          <HintGrid
            title={`Vowels (${modeLabel})`}
            items={vowels}
            onInsert={onInsertSnippet}
          />
        )}

        {(category === 'all' || category === 'special') && (
          <HintGrid
            title={`Special Characters (${modeLabel})`}
            items={special}
            onInsert={onInsertSnippet}
          />
        )}
      </div>
    </aside>
  );
}
