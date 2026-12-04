import { SavedEntry, ValidationResult } from '../types';

export const MAX_TITLE_LENGTH = 80;
export const MAX_CONTENT_LENGTH = 5000;

// Control characters excluding normal tab (\t), newline (\n), and carriage return (\r)
const DISALLOWED_CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export function validateEntryInput(
  sourceText: string,
  title: string,
  existingEntries: SavedEntry[],
  editingId: string | null = null
): ValidationResult {
  const trimmedSource = sourceText.trim();
  const trimmedTitle = title.trim();

  if (!trimmedSource) {
    return {
      valid: false,
      error: 'Enter Sinhala text before saving an entry.',
      warning: null,
    };
  }

  if (sourceText.length > MAX_CONTENT_LENGTH) {
    return {
      valid: false,
      error: `Text exceeds the ${MAX_CONTENT_LENGTH.toLocaleString()} character limit.`,
      warning: null,
    };
  }

  if (trimmedTitle.length > MAX_TITLE_LENGTH) {
    return {
      valid: false,
      error: `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`,
      warning: null,
    };
  }

  if (DISALLOWED_CONTROL_CHARS.test(sourceText) || DISALLOWED_CONTROL_CHARS.test(title)) {
    return {
      valid: false,
      error: 'Unsupported control characters detected. Remove hidden symbols and try again.',
      warning: null,
    };
  }

  const duplicate = existingEntries.find(
    (entry) =>
      entry.id !== editingId &&
      entry.sourceText.trim() === trimmedSource
  );

  if (duplicate) {
    return {
      valid: true,
      error: null,
      warning: `Matches saved entry "${duplicate.title}". Saving will create a new copy.`,
    };
  }

  return {
    valid: true,
    error: null,
    warning: null,
  };
}

export function validateBackupPayload(raw: unknown): SavedEntry[] | null {
  if (!raw || typeof raw !== 'object') return null;

  const candidateList = Array.isArray(raw)
    ? raw
    : Array.isArray((raw as { entries?: unknown }).entries)
      ? (raw as { entries: unknown[] }).entries
      : null;

  if (!candidateList) return null;

  const cleaned: SavedEntry[] = [];
  for (const item of candidateList) {
    if (!item || typeof item !== 'object') return null;
    const rec = item as Record<string, unknown>;
    if (
      typeof rec.id !== 'string' ||
      typeof rec.title !== 'string' ||
      typeof rec.sourceText !== 'string' ||
      typeof rec.unicodeText !== 'string' ||
      typeof rec.sinhalaFontText !== 'string'
    ) {
      return null;
    }

    const method =
      rec.inputMethod === 'singlish' ||
      rec.inputMethod === 'wijesekara' ||
      rec.inputMethod === 'unicode'
        ? rec.inputMethod
        : 'singlish';

    cleaned.push({
      id: rec.id.slice(0, 64),
      title: rec.title.slice(0, MAX_TITLE_LENGTH) || 'Untitled Entry',
      sourceText: rec.sourceText.slice(0, MAX_CONTENT_LENGTH),
      unicodeText: rec.unicodeText.slice(0, MAX_CONTENT_LENGTH * 2),
      sinhalaFontText: rec.sinhalaFontText.slice(0, MAX_CONTENT_LENGTH * 2),
      inputMethod: method,
      createdAt:
        typeof rec.createdAt === 'string'
          ? rec.createdAt
          : new Date().toISOString(),
      updatedAt:
        typeof rec.updatedAt === 'string'
          ? rec.updatedAt
          : new Date().toISOString(),
    });
  }

  return cleaned;
}

export function deriveDefaultTitle(unicodeText: string, sourceText: string): string {
  const base = (unicodeText || sourceText).trim().replace(/\s+/g, ' ');
  if (!base) return 'Untitled Entry';
  return base.length > 36 ? `${base.slice(0, 36)}…` : base;
}
