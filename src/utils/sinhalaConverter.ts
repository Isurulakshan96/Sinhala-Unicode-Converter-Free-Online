import { InputMethod, KeyHintItem } from '../types';

const ZWNJ_JOINER = '\u200D';
const HAL = '\u0DCA';

// Sorted longest-first during lookup for deterministic Singlish parsing
const CONSONANT_MAP: Array<[string, string]> = [
  ['nndh', 'ඳ'],
  ['nnd', 'ඬ'],
  ['nng', 'ඟ'],
  ['KN', 'ඤ'],
  ['GN', 'ඥ'],
  ['kh', 'ඛ'],
  ['gh', 'ඝ'],
  ['ch', 'ච'],
  ['Ch', 'ඡ'],
  ['jh', 'ඣ'],
  ['th', 'ත'],
  ['Th', 'ථ'],
  ['dh', 'ද'],
  ['Dh', 'ධ'],
  ['ph', 'ඵ'],
  ['bh', 'භ'],
  ['sh', 'ශ'],
  ['Sh', 'ෂ'],
  ['mb', 'ඹ'],
  ['k', 'ක'],
  ['K', 'ඛ'],
  ['g', 'ග'],
  ['G', 'ඝ'],
  ['c', 'ච'],
  ['C', 'ඡ'],
  ['j', 'ජ'],
  ['J', 'ඣ'],
  ['q', 'ඦ'],
  ['t', 'ට'],
  ['T', 'ඨ'],
  ['d', 'ඩ'],
  ['D', 'ඪ'],
  ['n', 'න'],
  ['N', 'ණ'],
  ['p', 'ප'],
  ['P', 'ඵ'],
  ['b', 'බ'],
  ['B', 'භ'],
  ['m', 'ම'],
  ['y', 'ය'],
  ['r', 'ර'],
  ['l', 'ල'],
  ['L', 'ළ'],
  ['w', 'ව'],
  ['v', 'ව'],
  ['s', 'ස'],
  ['S', 'ෂ'],
  ['h', 'හ'],
  ['f', 'ෆ'],
];

// Vowel modifiers attached to a preceding consonant (longest first)
const VOWEL_SIGN_MAP: Array<[string, string]> = [
  ['aae', '\u0DD1'], // ෑ
  ['Aa', '\u0DD1'],  // ෑ
  ['aa', '\u0DCF'],  // ා
  ['ae', '\u0DD0'],  // ැ
  ['ie', '\u0DD3'],  // ී
  ['ii', '\u0DD3'],  // ී
  ['uu', '\u0DD6'],  // ූ
  ['ei', '\u0DDA'],  // ේ
  ['ea', '\u0DDA'],  // ේ
  ['ee', '\u0DDA'],  // ේ
  ['oe', '\u0DDD'],  // ෝ
  ['oo', '\u0DDD'],  // ෝ
  ['au', '\u0DDE'],  // ෞ
  ['ai', '\u0DDB'],  // ෛ
  ['a', ''],         // inherent vowel
  ['A', '\u0DD0'],   // ැ
  ['i', '\u0DD2'],   // ි
  ['u', '\u0DD4'],   // ු
  ['e', '\u0DD9'],   // ෙ
  ['o', '\u0DDC'],   // ො
  ['I', '\u0DDB'],   // ෛ
];

// Standalone vowels (longest first)
const INDEPENDENT_VOWEL_MAP: Array<[string, string]> = [
  ['\\ruu', 'ඎ'],
  ['\\ru', 'ඍ'],
  ['aae', 'ඈ'],
  ['Aa', 'ඈ'],
  ['aa', 'ආ'],
  ['ae', 'ඇ'],
  ['ie', 'ඊ'],
  ['ii', 'ඊ'],
  ['uu', 'ඌ'],
  ['ea', 'ඒ'],
  ['ee', 'ඒ'],
  ['ei', 'ඒ'],
  ['oe', 'ඕ'],
  ['oo', 'ඕ'],
  ['au', 'ඖ'],
  ['ai', 'ඓ'],
  ['a', 'අ'],
  ['A', 'ඇ'],
  ['i', 'ඉ'],
  ['u', 'උ'],
  ['e', 'එ'],
  ['o', 'ඔ'],
  ['I', 'ඓ'],
];

const SPECIAL_TOKENS: Array<[string, string]> = [
  ['LuAa', 'ළූ'],
  ['Luu', 'ළූ'],
  ['Lu', 'ළු'],
  ['\\n', 'ං'],
  ['\\h', 'ඃ'],
  ['\\N', 'ඬ'],
  ['x', 'ං'],
  ['X', 'ඃ'],
];

function matchPrefix(
  input: string,
  index: number,
  table: Array<[string, string]>
): [string, string] | null {
  for (let i = 0; i < table.length; i++) {
    const [key, val] = table[i];
    if (input.startsWith(key, index)) {
      return [key, val];
    }
  }
  return null;
}

/**
 * Converts phonetic Singlish text into standard Sinhala Unicode.
 * Single-pass greedy longest-match parser supporting consonants, vowels,
 * rakaransaya (kra), yansaya (kYa), repaya (\rka), and special conjuncts.
 */
export function singlishToUnicode(input: string): string {
  if (!input) return '';

  let result = '';
  let i = 0;
  const len = input.length;

  while (i < len) {
    // 1. Repaya prefix (\r before a consonant, e.g. \rka -> ර්ක)
    if (input.startsWith('\\r', i)) {
      const nextCons = matchPrefix(input, i + 2, CONSONANT_MAP);
      if (nextCons) {
        result += `ර${HAL}${ZWNJ_JOINER}`;
        i += 2;
        continue;
      }
    }

    // 2. Special standalone tokens (Lu, LuAa, \n, \h, \N, x, X)
    const special = matchPrefix(input, i, SPECIAL_TOKENS);
    if (special) {
      result += special[1];
      i += special[0].length;
      continue;
    }

    // 3. Consonant + optional Rakaransaya/Yansaya + optional Vowel Modifier
    const cons = matchPrefix(input, i, CONSONANT_MAP);
    if (cons) {
      const [consKey, consChar] = cons;
      let nextIdx = i + consKey.length;
      let cluster = consChar;

      // Rakaransaya: consonant + 'r' + vowel sign (e.g. kra, krie, kru, kroe)
      if (
        consKey !== 'r' &&
        nextIdx < len &&
        input[nextIdx] === 'r'
      ) {
        const vowelAfterR = matchPrefix(input, nextIdx + 1, VOWEL_SIGN_MAP);
        if (vowelAfterR) {
          cluster += `${HAL}${ZWNJ_JOINER}ර${vowelAfterR[1]}`;
          result += cluster;
          i = nextIdx + 1 + vowelAfterR[0].length;
          continue;
        }
      }

      // Yansaya: consonant + 'Y' + optional vowel sign (e.g. kYa, kYaa)
      if (nextIdx < len && input[nextIdx] === 'Y') {
        const vowelAfterY = matchPrefix(input, nextIdx + 1, VOWEL_SIGN_MAP);
        if (vowelAfterY) {
          cluster += `${HAL}${ZWNJ_JOINER}ය${vowelAfterY[1]}`;
          result += cluster;
          i = nextIdx + 1 + vowelAfterY[0].length;
          continue;
        } else {
          cluster += `${HAL}${ZWNJ_JOINER}ය${HAL}`;
          result += cluster;
          i = nextIdx + 1;
          continue;
        }
      }

      // Explicit touching joiner (\j or \t)
      if (input.startsWith('\\j', nextIdx)) {
        result += `${consChar}${HAL}${ZWNJ_JOINER}`;
        i = nextIdx + 2;
        continue;
      }

      // Vocalic r vowel sign after consonant (\ru -> ෘ, \ruu -> ෲ)
      if (input.startsWith('\\ruu', nextIdx)) {
        result += `${consChar}\u0DF2`;
        i = nextIdx + 4;
        continue;
      }
      if (input.startsWith('\\ru', nextIdx)) {
        result += `${consChar}\u0DD8`;
        i = nextIdx + 3;
        continue;
      }

      // Regular vowel sign after consonant
      const vowelSign = matchPrefix(input, nextIdx, VOWEL_SIGN_MAP);
      if (vowelSign) {
        result += `${consChar}${vowelSign[1]}`;
        i = nextIdx + vowelSign[0].length;
        continue;
      }

      // Bare consonant gets Hal Kirima (e.g. k -> ක්)
      result += `${consChar}${HAL}`;
      i = nextIdx;
      continue;
    }

    // 4. Standalone independent vowels
    const vowel = matchPrefix(input, i, INDEPENDENT_VOWEL_MAP);
    if (vowel) {
      result += vowel[1];
      i += vowel[0].length;
      continue;
    }

    // 5. Pass through spaces, numbers, punctuation, or existing Sinhala Unicode
    result += input[i];
    i += 1;
  }

  return result;
}

// Standard SLS 1134 Wijesekara keyboard mapping (simplified direct key mapper)
const WIJESEKARA_KEY_MAP: Record<string, string> = {
  q: 'ු', Q: 'ූ',
  w: 'අ', W: 'උ',
  e: 'ැ', E: 'ෑ',
  r: 'ර', R: 'ඍ',
  t: 'එ', T: 'ඔ',
  y: 'හ', Y: 'ශ',
  u: 'ම', U: 'ඹ',
  i: 'ස', I: 'ෂ',
  o: 'ද', O: 'ධ',
  p: 'ච', P: 'ඡ',
  '[': 'ඤ', '{': 'ඥ',
  ']': ';', '}': ':',
  a: '්', A: 'ෟ',
  s: 'ි', S: 'ී',
  d: 'ා', D: 'ෘ',
  f: 'ෙ', F: 'ෆ',
  g: 'ට', G: 'ඨ',
  h: 'ය', H: `${HAL}${ZWNJ_JOINER}ය`,
  j: 'ව', J: 'ළු',
  k: 'න', K: 'ණ',
  l: 'ක', L: 'ඛ',
  ';': 'ත', ':': 'ථ',
  "'": '.', '"': ',',
  z: "'", Z: '"',
  x: 'ං', X: 'ඃ',
  c: 'ජ', C: 'ඣ',
  v: 'ඩ', V: 'ඪ',
  b: 'ඉ', B: 'ඊ',
  n: 'බ', N: 'භ',
  m: 'ප', M: 'ඵ',
  ',': 'ල', '<': 'ළ',
  '.': 'ග', '>': 'ඝ',
  '/': '/', '?': '?',
  '`': `${HAL}${ZWNJ_JOINER}ර`,
  '~': `ර${HAL}${ZWNJ_JOINER}`,
};

/**
 * Converts SLS 1134 Wijesekara keyboard keystrokes to Sinhala Unicode,
 * automatically combining kombuwa (f) typed before a consonant.
 */
export function wijesekaraToUnicode(input: string): string {
  if (!input) return '';

  let raw = '';
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    raw += WIJESEKARA_KEY_MAP[ch] ?? ch;
  }

  // Reorder Wijesekara leading kombuwa (ෙ) + consonant (+ optional trailing sign)
  let out = raw;
  // Double kombuwa: ෙෙ + C -> C + ෛ
  out = out.replace(/ෙෙ([\u0D9A-\u0DC6](?:\u0DCA\u200D[\u0DBB\u0DBA])?)/g, '$1\u0DDB');
  // ෙ + C + ා + ් -> C + ෝ
  out = out.replace(/ෙ([\u0D9A-\u0DC6](?:\u0DCA\u200D[\u0DBB\u0DBA])?)ා්/g, '$1\u0DDD');
  // ෙ + C + ා -> C + ො
  out = out.replace(/ෙ([\u0D9A-\u0DC6](?:\u0DCA\u200D[\u0DBB\u0DBA])?)ා/g, '$1\u0DDC');
  // ෙ + C + ෟ -> C + ෞ
  out = out.replace(/ෙ([\u0D9A-\u0DC6](?:\u0DCA\u200D[\u0DBB\u0DBA])?)ෟ/g, '$1\u0DDE');
  // ෙ + C + ් -> C + ේ
  out = out.replace(/ෙ([\u0D9A-\u0DC6](?:\u0DCA\u200D[\u0DBB\u0DBA])?)්/g, '$1\u0DDA');
  // ෙ + C -> C + ෙ
  out = out.replace(/ෙ([\u0D9A-\u0DC6](?:\u0DCA\u200D[\u0DBB\u0DBA])?)/g, '$1\u0DD9');

  // Independent vowel combinations in Wijesekara
  out = out
    .replace(/අා/g, 'ආ')
    .replace(/අැ/g, 'ඇ')
    .replace(/අෑ/g, 'ඈ')
    .replace(/එ්/g, 'ඒ')
    .replace(/ෙඑ/g, 'ඓ')
    .replace(/ඔ්/g, 'ඕ')
    .replace(/ඔෟ/g, 'ඖ')
    .replace(/උෟ/g, 'ඌ');

  return out;
}

// Consonants that use the flag al-lakuna (A) instead of standard al-lakuna (a) in FM Abhaya
const FM_FLAG_CONSONANTS = new Set([
  'ඛ', 'ච', 'ට', 'ඩ', 'ඬ', 'ධ', 'බ', 'ම', 'ඹ', 'ව', 'හ',
]);

// Consonants that use curved paapilla (= / +) in FM Abhaya
const FM_CURVED_PAAPILLA = new Set([
  'ක', 'ග', 'ත', 'භ', 'ශ', 'ඟ',
]);

const UNICODE_TO_FM_BASE: Record<string, string> = {
  // Independent vowels
  'අ': 'w',
  'ආ': 'wd',
  'ඇ': 'we',
  'ඈ': 'wE',
  'ඉ': 'b',
  'ඊ': 'B',
  'උ': 'W',
  'ඌ': 'W!',
  'ඍ': 'R',
  'ඎ': 'RD',
  'එ': 't',
  'ඒ': 'ta',
  'ඓ': 'ft',
  'ඔ': 'T',
  'ඕ': 'Ta',
  'ඖ': 'T!',

  // Consonants
  'ක': 'l',
  'ඛ': 'L',
  'ග': '.',
  'ඝ': '>',
  'ඟ': 'Õ',
  'ච': 'p',
  'ඡ': 'P',
  'ජ': 'c',
  'ඣ': 'C',
  'ඤ': '[',
  'ඥ': '{',
  'ඦ': 'Ì',
  'ට': 'g',
  'ඨ': 'G',
  'ඩ': 'v',
  'ඪ': 'V',
  'ණ': 'K',
  'ඬ': 'ඬ',
  'ත': ';',
  'ථ': ':',
  'ද': 'o',
  'ධ': 'O',
  'න': 'k',
  'ඳ': '£',
  'ප': 'm',
  'ඵ': 'M',
  'බ': 'n',
  'භ': 'N',
  'ම': 'u',
  'ඹ': 'U',
  'ය': 'h',
  'ර': 'r',
  'ල': ',',
  'ව': 'j',
  'ශ': 'Y',
  'ෂ': 'I',
  'ස': 'i',
  'හ': 'y',
  'ළ': '<',
  'ෆ': 'F',

  // Modifiers & punctuation
  'ං': 'x',
  'ඃ': 'X',
  '෴': '—',
};

/**
 * Converts Sinhala Unicode into FM Abhaya / legacy Sinhala ASCII font encoding
 * compatible with Adobe Photoshop, Illustrator, CorelDraw, and desktop publishing.
 */
export function unicodeToFmAbhaya(unicode: string): string {
  if (!unicode) return '';

  // Match Sinhala syllable clusters:
  // Optional repaya (ර්\u200D) + consonant + optional rakaransaya/yansaya + optional vowel sign/hal
  const syllableRegex =
    /(ර\u0DCA\u200D)?([\u0D9A-\u0DC6])(\u0DCA\u200D[රය])?([\u0DCA\u0DCF-\u0DDF\u0DF2\u0DF3])?/g;

  let output = '';
  let lastIndex = 0;

  // First handle special conjunct ක්\u200Dෂ -> laI
  const normalized = unicode.replace(/ක්\u200Dෂ/g, 'ක්ෂ');

  for (const match of normalized.matchAll(syllableRegex)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      const gap = normalized.slice(lastIndex, start);
      for (const ch of gap) {
        output += UNICODE_TO_FM_BASE[ch] ?? ch;
      }
    }

    const repaya = match[1];
    const cons = match[2];
    const medial = match[3];
    const sign = match[4] ?? '';

    const baseFm = UNICODE_TO_FM_BASE[cons] ?? cons;
    const isFlagCons = FM_FLAG_CONSONANTS.has(cons) && !medial;
    const halKey = isFlagCons ? 'A' : 'a';

    let core = baseFm;
    if (medial === `${HAL}${ZWNJ_JOINER}ර`) {
      core += '`';
    } else if (medial === `${HAL}${ZWNJ_JOINER}ය`) {
      core += 'H';
    }

    // Special irregular u/uu ligatures in FM Abhaya
    let encoded = '';
    if (!medial && sign === '\u0DD4') {
      if (cons === 'ර') encoded = 're';
      else if (cons === 'ද') encoded = 'ÿ';
      else if (cons === 'ඳ') encoded = '÷';
      else if (cons === 'ල') encoded = '¨';
      else if (cons === 'ළ') encoded = '¿';
      else if (FM_CURVED_PAAPILLA.has(cons)) encoded = `${core}=`;
      else encoded = `${core}q`;
    } else if (!medial && sign === '\u0DD6') {
      if (cons === 'ර') encoded = 'rE';
      else if (cons === 'ද') encoded = '¥';
      else if (cons === 'ළ') encoded = '¿!';
      else if (FM_CURVED_PAAPILLA.has(cons)) encoded = `${core}+`;
      else encoded = `${core}Q`;
    } else {
      switch (sign) {
        case '':
          encoded = core;
          break;
        case '\u0DCA': // ් hal kirima
          encoded = `${core}${halKey}`;
          break;
        case '\u0DCF': // ා
          encoded = `${core}d`;
          break;
        case '\u0DD0': // ැ
          encoded = `${core}e`;
          break;
        case '\u0DD1': // ෑ
          encoded = `${core}E`;
          break;
        case '\u0DD2': // ි
          encoded = `${core}s`;
          break;
        case '\u0DD3': // ී
          encoded = `${core}S`;
          break;
        case '\u0DD4': // ු (with medial)
          encoded = `${core}q`;
          break;
        case '\u0DD6': // ූ (with medial)
          encoded = `${core}Q`;
          break;
        case '\u0DD8': // ෘ
          encoded = `${core}D`;
          break;
        case '\u0DF2': // ෲ
          encoded = `${core}DD`;
          break;
        case '\u0DD9': // ෙ kombuwa
          encoded = `f${core}`;
          break;
        case '\u0DDA': // ේ
          encoded = `f${core}${halKey}`;
          break;
        case '\u0DDB': // ෛ
          encoded = `ff${core}`;
          break;
        case '\u0DDC': // ො
          encoded = `f${core}d`;
          break;
        case '\u0DDD': // ෝ
          encoded = `f${core}da`;
          break;
        case '\u0DDE': // ෞ
          encoded = `f${core}!`;
          break;
        case '\u0DDF': // ෟ
          encoded = `${core}!`;
          break;
        default:
          encoded = core + sign;
      }
    }

    if (repaya) {
      encoded += '¾';
    }

    output += encoded;
    lastIndex = start + match[0].length;
  }

  if (lastIndex < normalized.length) {
    const tail = normalized.slice(lastIndex);
    for (const ch of tail) {
      output += UNICODE_TO_FM_BASE[ch] ?? ch;
    }
  }

  return output;
}

export function convertInput(
  sourceText: string,
  method: InputMethod
): { unicodeText: string; sinhalaFontText: string } {
  let unicodeText = sourceText;
  if (method === 'singlish') {
    unicodeText = singlishToUnicode(sourceText);
  } else if (method === 'wijesekara') {
    unicodeText = wijesekaraToUnicode(sourceText);
  }
  const sinhalaFontText = unicodeToFmAbhaya(unicodeText);
  return { unicodeText, sinhalaFontText };
}

// Guidelines data matching the exact Singlish reference layout + Wijesekara reference
export const SINGLISH_KEY_HINTS: KeyHintItem[] = [
  { sinhala: 'ක්', keys: 'k', insertText: 'k' },
  { sinhala: 'ක', keys: 'ka', insertText: 'ka' },
  { sinhala: 'කා', keys: 'kaa', insertText: 'kaa' },
  { sinhala: 'කැ', keys: 'kA', insertText: 'kA' },
  { sinhala: 'කෑ', keys: 'kAa', insertText: 'kAa' },
  { sinhala: 'කි', keys: 'ki', insertText: 'ki' },
  { sinhala: 'කී', keys: 'kii', insertText: 'kii' },
  { sinhala: 'කු', keys: 'ku', insertText: 'ku' },
  { sinhala: 'කූ', keys: 'kuu', insertText: 'kuu' },
  { sinhala: 'කෙ', keys: 'ke', insertText: 'ke' },
  { sinhala: 'කේ', keys: 'kei', insertText: 'kei' },
  { sinhala: 'කො', keys: 'ko', insertText: 'ko' },
  { sinhala: 'කෝ', keys: 'koe', insertText: 'koe' },
  { sinhala: 'කෞ', keys: 'kau', insertText: 'kau' },
  { sinhala: 'ක්‍ර', keys: 'kra', insertText: 'kra' },
  { sinhala: 'ක්‍රා', keys: 'kraa', insertText: 'kraa' },
  { sinhala: 'ක්‍රැ', keys: 'krA', insertText: 'krA' },
  { sinhala: 'ක්‍රෑ', keys: 'krAa', insertText: 'krAa' },
  { sinhala: 'ක්‍රි', keys: 'kri', insertText: 'kri' },
  { sinhala: 'ක්‍රී', keys: 'krie', insertText: 'krie' },
  { sinhala: 'ක්‍රු', keys: 'kru', insertText: 'kru' },
  { sinhala: 'ක්‍රූ', keys: 'kruu', insertText: 'kruu' },
  { sinhala: 'ක්‍රෙ', keys: 'kre', insertText: 'kre' },
  { sinhala: 'ක්‍රේ', keys: 'krei', insertText: 'krei' },
  { sinhala: 'ක්‍රො', keys: 'kro', insertText: 'kro' },
  { sinhala: 'ක්‍රෝ', keys: 'kroe', insertText: 'kroe' },
  { sinhala: 'ර්ක', keys: '\\rka', insertText: '\\rka' },
  { sinhala: 'ක්‍ය', keys: 'kYa', insertText: 'kYa' },
  { sinhala: 'කෛ', keys: 'kI', insertText: 'kI' },
];

export const SINGLISH_VOWELS: KeyHintItem[] = [
  { sinhala: 'අ', keys: 'a', insertText: 'a' },
  { sinhala: 'ආ', keys: 'aa', insertText: 'aa' },
  { sinhala: 'ඇ', keys: 'A', insertText: 'A' },
  { sinhala: 'ඈ', keys: 'Aa', insertText: 'Aa' },
  { sinhala: 'ඉ', keys: 'i', insertText: 'i' },
  { sinhala: 'ඊ', keys: 'ii', insertText: 'ii' },
  { sinhala: 'එ', keys: 'e', insertText: 'e' },
  { sinhala: 'ඒ', keys: 'ea', insertText: 'ea' },
  { sinhala: 'ඔ', keys: 'o', insertText: 'o' },
  { sinhala: 'ඕ', keys: 'oe, oo', insertText: 'oe' },
  { sinhala: 'උ', keys: 'u', insertText: 'u' },
  { sinhala: 'ඌ', keys: 'uu', insertText: 'uu' },
];

export const SINGLISH_SPECIAL: KeyHintItem[] = [
  { sinhala: 'ක', keys: 'ka', insertText: 'ka' },
  { sinhala: 'ඛ', keys: 'kha', insertText: 'kha' },
  { sinhala: 'ග', keys: 'ga', insertText: 'ga' },
  { sinhala: 'ඝ', keys: 'gha', insertText: 'gha' },
  { sinhala: 'ඟ', keys: 'nnga', insertText: 'nnga' },
  { sinhala: 'ච', keys: 'cha', insertText: 'cha' },
  { sinhala: 'ඡ', keys: 'Cha', insertText: 'Cha' },
  { sinhala: 'ජ', keys: 'ja', insertText: 'ja' },
  { sinhala: 'ඣ', keys: 'jha', insertText: 'jha' },
  { sinhala: 'ඥ', keys: 'GNa', insertText: 'GNa' },
  { sinhala: 'ඤ', keys: 'KNa', insertText: 'KNa' },
  { sinhala: 'ඦ', keys: 'qa', insertText: 'qa' },
  { sinhala: 'ට', keys: 'ta', insertText: 'ta' },
  { sinhala: 'ඨ', keys: 'Ta', insertText: 'Ta' },
  { sinhala: 'ඩ', keys: 'da', insertText: 'da' },
  { sinhala: 'ඪ', keys: 'Da', insertText: 'Da' },
  { sinhala: 'ත', keys: 'tha', insertText: 'tha' },
  { sinhala: 'ථ', keys: 'Tha', insertText: 'Tha' },
  { sinhala: 'ද', keys: 'dha', insertText: 'dha' },
  { sinhala: 'ධ', keys: 'Dha', insertText: 'Dha' },
  { sinhala: 'න', keys: 'na', insertText: 'na' },
  { sinhala: 'ණ', keys: 'Na', insertText: 'Na' },
  { sinhala: 'ප', keys: 'pa', insertText: 'pa' },
  { sinhala: 'ඵ', keys: 'pha', insertText: 'pha' },
  { sinhala: 'බ', keys: 'ba', insertText: 'ba' },
  { sinhala: 'භ', keys: 'bha', insertText: 'bha' },
  { sinhala: 'ම', keys: 'ma', insertText: 'ma' },
  { sinhala: 'ඹ', keys: 'mba', insertText: 'mba' },
  { sinhala: 'ය', keys: 'ya', insertText: 'ya' },
  { sinhala: 'ර', keys: 'ra', insertText: 'ra' },
  { sinhala: 'ල', keys: 'la', insertText: 'la' },
  { sinhala: 'ව', keys: 'wa/va', insertText: 'wa' },
  { sinhala: 'ස', keys: 'sa', insertText: 'sa' },
  { sinhala: 'හ', keys: 'ha', insertText: 'ha' },
  { sinhala: 'ළ', keys: 'La', insertText: 'La' },
  { sinhala: 'ශ', keys: 'sha', insertText: 'sha' },
  { sinhala: 'ෂ', keys: 'Sha', insertText: 'Sha' },
  { sinhala: 'ෆ', keys: 'fa', insertText: 'fa' },
  { sinhala: 'ළු', keys: 'Lu', insertText: 'Lu' },
  { sinhala: 'ළූ', keys: 'LuAa', insertText: 'LuAa' },
  { sinhala: 'ං', keys: 'x, \\n', insertText: 'x' },
  { sinhala: 'ඃ', keys: 'X, \\h', insertText: 'X' },
  { sinhala: 'ඬ', keys: 'nnda', insertText: 'nnda' },
  { sinhala: 'ඳ', keys: 'nndha', insertText: 'nndha' },
];

export const WIJESEKARA_HINTS: KeyHintItem[] = [
  { sinhala: 'ක්', keys: 'la', insertText: 'la' },
  { sinhala: 'ක', keys: 'l', insertText: 'l' },
  { sinhala: 'කා', keys: 'ld', insertText: 'ld' },
  { sinhala: 'කැ', keys: 'le', insertText: 'le' },
  { sinhala: 'කෑ', keys: 'lE', insertText: 'lE' },
  { sinhala: 'කි', keys: 'ls', insertText: 'ls' },
  { sinhala: 'කී', keys: 'lS', insertText: 'lS' },
  { sinhala: 'කු', keys: 'lq', insertText: 'lq' },
  { sinhala: 'කූ', keys: 'lQ', insertText: 'lQ' },
  { sinhala: 'කෙ', keys: 'fl', insertText: 'fl' },
  { sinhala: 'කේ', keys: 'fla', insertText: 'fla' },
  { sinhala: 'කො', keys: 'fld', insertText: 'fld' },
  { sinhala: 'කෝ', keys: 'flda', insertText: 'flda' },
  { sinhala: 'කෛ', keys: 'ffl', insertText: 'ffl' },
  { sinhala: 'ක්‍ර', keys: 'l`', insertText: 'l`' },
  { sinhala: 'ක්‍ය', keys: 'lH', insertText: 'lH' },
  { sinhala: 'ං', keys: 'x', insertText: 'x' },
  { sinhala: 'ඃ', keys: 'X', insertText: 'X' },
];

export const WIJESEKARA_VOWELS: KeyHintItem[] = [
  { sinhala: 'අ', keys: 'w', insertText: 'w' },
  { sinhala: 'ආ', keys: 'wd', insertText: 'wd' },
  { sinhala: 'ඇ', keys: 'we', insertText: 'we' },
  { sinhala: 'ඈ', keys: 'wE', insertText: 'wE' },
  { sinhala: 'ඉ', keys: 'b', insertText: 'b' },
  { sinhala: 'ඊ', keys: 'B', insertText: 'B' },
  { sinhala: 'උ', keys: 'W', insertText: 'W' },
  { sinhala: 'එ', keys: 't', insertText: 't' },
  { sinhala: 'ඒ', keys: 'ta', insertText: 'ta' },
  { sinhala: 'ඔ', keys: 'T', insertText: 'T' },
  { sinhala: 'ඕ', keys: 'Ta', insertText: 'Ta' },
  { sinhala: 'ඍ', keys: 'R', insertText: 'R' },
];

export const WIJESEKARA_SPECIAL: KeyHintItem[] = [
  { sinhala: 'ක', keys: 'l', insertText: 'l' },
  { sinhala: 'ග', keys: '.', insertText: '.' },
  { sinhala: 'ච', keys: 'p', insertText: 'p' },
  { sinhala: 'ජ', keys: 'c', insertText: 'c' },
  { sinhala: 'ට', keys: 'g', insertText: 'g' },
  { sinhala: 'ඩ', keys: 'v', insertText: 'v' },
  { sinhala: 'ත', keys: ';', insertText: ';' },
  { sinhala: 'ද', keys: 'o', insertText: 'o' },
  { sinhala: 'න', keys: 'k', insertText: 'k' },
  { sinhala: 'ප', keys: 'm', insertText: 'm' },
  { sinhala: 'බ', keys: 'n', insertText: 'n' },
  { sinhala: 'ම', keys: 'u', insertText: 'u' },
  { sinhala: 'ය', keys: 'h', insertText: 'h' },
  { sinhala: 'ර', keys: 'r', insertText: 'r' },
  { sinhala: 'ල', keys: ',', insertText: ',' },
  { sinhala: 'ව', keys: 'j', insertText: 'j' },
  { sinhala: 'ස', keys: 'i', insertText: 'i' },
  { sinhala: 'හ', keys: 'y', insertText: 'y' },
];

export const INPUT_METHOD_META: Record<
  InputMethod,
  { label: string; shortLabel: string; placeholder: string }
> = {
  singlish: {
    label: 'Default (Singlish)',
    shortLabel: 'Singlish',
    placeholder: 'Type in Sinhala phonetically... e.g. aayuboewan, shrii laxkaa',
  },
  wijesekara: {
    label: 'Wijesekara (SLS 1134)',
    shortLabel: 'Wijesekara',
    placeholder: 'Type using Wijesekara layout... e.g. wdhqfndajka',
  },
  unicode: {
    label: 'Direct Sinhala Unicode',
    shortLabel: 'Unicode',
    placeholder: 'Paste or type Sinhala Unicode directly... e.g. ආයුබෝවන්',
  },
};
