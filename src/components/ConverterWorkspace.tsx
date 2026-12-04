import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  Eraser,
  Save,
  Sparkles,
} from 'lucide-react';
import { InputMethod, ValidationResult } from '../types';
import { INPUT_METHOD_META } from '../utils/sinhalaConverter';
import { MAX_CONTENT_LENGTH, MAX_TITLE_LENGTH } from '../utils/validation';

interface ConverterWorkspaceProps {
  sourceText: string;
  unicodeText: string;
  sinhalaFontText: string;
  entryTitle: string;
  inputMethod: InputMethod;
  editingEntryId: string | null;
  validation: ValidationResult;
  showValidation: boolean;
  copiedField: 'source' | 'unicode' | 'font' | null;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  onSourceChange: (val: string) => void;
  onEntryTitleChange: (val: string) => void;
  onInputMethodChange: (method: InputMethod) => void;
  onCopy: (field: 'source' | 'unicode' | 'font', text: string) => void;
  onClear: () => void;
  onSave: () => void;
  onLoadSample: () => void;
  onCancelEdit: () => void;
}

export function ConverterWorkspace({
  sourceText,
  unicodeText,
  sinhalaFontText,
  entryTitle,
  inputMethod,
  editingEntryId,
  validation,
  showValidation,
  copiedField,
  inputRef,
  onSourceChange,
  onEntryTitleChange,
  onInputMethodChange,
  onCopy,
  onClear,
  onSave,
  onLoadSample,
  onCancelEdit,
}: ConverterWorkspaceProps) {
  const charCount = sourceText.length;
  const wordCount = sourceText.trim()
    ? sourceText.trim().split(/\s+/).length
    : 0;
  const isOverLimit = charCount > MAX_CONTENT_LENGTH;

  return (
    <section
      aria-label="Sinhala Unicode Converter"
      className="h-full min-h-0 flex items-center justify-center p-3 sm:p-5 lg:p-6 bg-slate-50 dark:bg-slate-950"
    >
      <div className="w-full max-w-2xl h-full max-h-[820px] min-h-0 grid grid-rows-[auto_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-2.5 sm:gap-3.5">
        {/* Top Row: Heading + Inline Title / Input Method selector on small screens */}
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              Type in Sinhala
            </h1>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
              {wordCount} {wordCount === 1 ? 'word' : 'words'} · {charCount.toLocaleString()}/{MAX_CONTENT_LENGTH.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!sourceText && (
              <button
                type="button"
                onClick={onLoadSample}
                className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-md text-xs font-medium text-orange-700 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Try sample</span>
              </button>
            )}

            {/* Quick method selector visible on mobile/tablet where right sidebar is hidden */}
            <select
              aria-label="Sinhala Input Method"
              value={inputMethod}
              onChange={(e) => onInputMethodChange(e.target.value as InputMethod)}
              className="lg:hidden h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
            >
              <option value="singlish">Default (Singlish)</option>
              <option value="wijesekara">Wijesekara</option>
              <option value="unicode">Direct Unicode</option>
            </select>
          </div>
        </div>

        {/* Box 1: Source Input Area */}
        <div
          className={`min-h-0 flex flex-col rounded-xl border-2 bg-white dark:bg-slate-900 transition-colors overflow-hidden ${
            showValidation && !validation.valid && !isOverLimit
              ? 'border-red-500 dark:border-red-500/80'
              : isOverLimit
                ? 'border-red-500 dark:border-red-500'
                : 'border-orange-500 dark:border-orange-500/90 focus-within:ring-2 focus-within:ring-orange-500/20'
          }`}
        >
          <div className="flex items-center justify-between gap-2 px-3.5 pt-2.5 pb-1 shrink-0">
            <label
              htmlFor="sinhala-source-input"
              className="text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap"
            >
              Input · {INPUT_METHOD_META[inputMethod].shortLabel}
            </label>
            <button
              type="button"
              onClick={() => onCopy('source', sourceText)}
              disabled={!sourceText}
              title="Copy input text"
              className="h-7 px-2 inline-flex items-center gap-1 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedField === 'source' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Copy</span>
                </>
              )}
            </button>
          </div>
          <textarea
            id="sinhala-source-input"
            ref={inputRef}
            value={sourceText}
            onChange={(e) => onSourceChange(e.target.value)}
            placeholder={INPUT_METHOD_META[inputMethod].placeholder}
            spellCheck={false}
            className={`flex-1 min-h-0 w-full resize-none bg-transparent px-3.5 pb-3 pt-1 text-sm sm:text-[15px] leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none panel-scroll ${
              inputMethod === 'unicode' ? 'font-sinhala' : ''
            }`}
          />
        </div>

        {/* Box 2: Sinhala Unicode Output */}
        <div className="min-h-0 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-3.5 pt-2.5 pb-1 shrink-0 border-b border-slate-100 dark:border-slate-800/80">
            <label
              htmlFor="sinhala-unicode-output"
              className="text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              Unicode
            </label>
            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline text-[11px] font-mono-code text-slate-400 dark:text-slate-500">
                Ctrl+Shift+U
              </span>
              <button
                type="button"
                onClick={() => onCopy('unicode', unicodeText)}
                disabled={!unicodeText}
                title="Copy Sinhala Unicode (Ctrl+Shift+U)"
                className="h-7 px-2.5 inline-flex items-center gap-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedField === 'unicode' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
          <textarea
            id="sinhala-unicode-output"
            readOnly
            value={unicodeText}
            placeholder="සිංහල යුනිකෝඩ් ප්‍රතිදානය මෙහි දිස්වේ..."
            className="flex-1 min-h-0 w-full resize-none bg-transparent px-3.5 py-2.5 font-sinhala text-base sm:text-[17px] leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none panel-scroll"
          />
        </div>

        {/* Box 3: Sinhala Font (FM Abhaya / Legacy ASCII) Output */}
        <div className="min-h-0 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-3.5 pt-2.5 pb-1 shrink-0 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-baseline gap-2 min-w-0">
              <label
                htmlFor="sinhala-font-output"
                className="text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap"
              >
                Sinhala Font
              </label>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                FM Abhaya / Photoshop &amp; DTP
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline text-[11px] font-mono-code text-slate-400 dark:text-slate-500">
                Ctrl+Shift+F
              </span>
              <button
                type="button"
                onClick={() => onCopy('font', sinhalaFontText)}
                disabled={!sinhalaFontText}
                title="Copy Sinhala FM Font text (Ctrl+Shift+F)"
                className="h-7 px-2.5 inline-flex items-center gap-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedField === 'font' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
          <textarea
            id="sinhala-font-output"
            readOnly
            value={sinhalaFontText}
            placeholder="FM Abhaya encoded output for Illustrator, Photoshop, CorelDraw..."
            className="flex-1 min-h-0 w-full resize-none bg-transparent px-3.5 py-2.5 font-mono-code text-xs sm:text-[13px] leading-relaxed text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none panel-scroll"
          />
        </div>

        {/* Bottom Row: Validation feedback + Optional Entry Title + Clear / Save Actions */}
        <div className="flex flex-col gap-2 shrink-0">
          {((showValidation && validation.error) || validation.warning) && (
            <div
              role="alert"
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium ${
                validation.error
                  ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/60'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900/50'
              }`}
            >
              {validation.error ? (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">{validation.error || validation.warning}</span>
            </div>
          )}

          <div className="flex items-center gap-2 sm:gap-2.5">
            <input
              type="text"
              value={entryTitle}
              onChange={(e) => onEntryTitleChange(e.target.value)}
              maxLength={MAX_TITLE_LENGTH + 10}
              placeholder="Optional entry label (auto-filled from Sinhala text)"
              aria-label="Entry title"
              className="flex-1 min-w-0 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
            />

            {editingEntryId && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                New
              </button>
            )}

            <button
              type="button"
              onClick={onClear}
              disabled={!sourceText && !entryTitle}
              title="Clear editor (Ctrl+Shift+X)"
              className="h-10 px-3 sm:px-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Eraser className="w-4 h-4 shrink-0" />
              <span>Clear</span>
            </button>

            <button
              type="button"
              onClick={onSave}
              title="Save entry (Ctrl+S)"
              className="h-10 px-4 sm:px-5 inline-flex items-center gap-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            >
              <Save className="w-4 h-4 shrink-0" />
              <span>{editingEntryId ? 'Update' : 'Save'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
