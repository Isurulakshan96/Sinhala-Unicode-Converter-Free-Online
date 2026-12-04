export type InputMethod = 'singlish' | 'wijesekara' | 'unicode';

export type MobileTab = 'converter' | 'guidelines' | 'saved';

export type GuidelineCategory = 'all' | 'hints' | 'vowels' | 'special';

export interface SavedEntry {
  id: string;
  title: string;
  sourceText: string;
  unicodeText: string;
  sinhalaFontText: string;
  inputMethod: InputMethod;
  createdAt: string;
  updatedAt: string;
}

export interface BackupSnapshot {
  id: string;
  createdAt: string;
  entryCount: number;
  entries: SavedEntry[];
  reason: 'auto' | 'manual' | 'pre-restore';
}

export interface ValidationResult {
  valid: boolean;
  error: string | null;
  warning: string | null;
}

export interface KeyHintItem {
  sinhala: string;
  keys: string;
  insertText: string;
  note?: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning';
  actionLabel?: string;
  onAction?: () => void;
}
