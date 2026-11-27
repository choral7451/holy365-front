import { BOOK_CHAPTERS, bookName } from '@/lib/books';

/** 개역개정 약어 (1 = 창세기) */
const KO_SHORT = [
  '창', '출', '레', '민', '신', '수', '삿', '룻', '삼상', '삼하', '왕상', '왕하', '대상', '대하', '스', '느', '에', '욥', '시', '잠', '전', '아', '사', '렘', '애', '겔',
  '단', '호', '욜', '암', '옵', '욘', '미', '나', '합', '습', '학', '슥', '말', '마', '막', '눅', '요', '행', '롬', '고전', '고후', '갈', '엡', '빌', '골', '살전',
  '살후', '딤전', '딤후', '딛', '몬', '히', '약', '벧전', '벧후', '요일', '요이', '요삼', '유', '계',
];

/** 영어 흔한 약어 */
const EN_SHORT = [
  'gen', 'ex|exo|exod', 'lev', 'num', 'deut|dt', 'josh', 'judg', 'ruth', '1sam', '2sam', '1kgs|1ki', '2kgs|2ki', '1chr', '2chr', 'ezra', 'neh', 'esth|est', 'job',
  'ps|psa|psalm', 'prov|pr', 'eccl|ecc', 'song|sos', 'isa', 'jer', 'lam', 'ezek|eze', 'dan', 'hos', 'joel', 'amos', 'obad|ob', 'jonah|jon', 'mic', 'nah', 'hab',
  'zeph', 'hag', 'zech', 'mal', 'matt|mt', 'mark|mk', 'luke|lk', 'john|jn', 'acts', 'rom', '1cor', '2cor', 'gal', 'eph', 'phil', 'col', '1thess|1th', '2thess|2th',
  '1tim', '2tim', 'titus|tit', 'phlm|phm', 'heb', 'jas', '1pet|1pe', '2pet|2pe', '1jn|1john', '2jn|2john', '3jn|3john', 'jude', 'rev',
];

const key = (text: string) => text.normalize('NFC').toLowerCase().replace(/[\s.]/g, '');

/** 이름·약어 → 권 번호 (한국어 이름, 개역 약어, 영어 이름, 영어 약어) */
const ALIASES: Map<string, number> = (() => {
  const map = new Map<string, number>();
  for (let book = 1; book <= 66; book++) {
    map.set(key(bookName(book, 'ko')), book);
    map.set(key(bookName(book, 'en')), book);
    map.set(key(KO_SHORT[book - 1]), book);
    EN_SHORT[book - 1].split('|').forEach(alias => map.set(alias, book));
  }
  return map;
})();

export interface BibleRef {
  book: number;
  chapter: number;
  verse: number | null;
}

/**
 * "요 3:16", "요한복음 3장 16절", "창 1", "John 3:16", "1 Cor 13" → 권·장·절.
 * 권 이름만 있으면 null (권 찾기는 bookMatches 가 한다). 범위를 벗어난 장이면 null.
 */
export function parseReference(query: string): BibleRef | null {
  const match = query
    .normalize('NFC')
    .trim()
    .match(/^(\d?\s*[^\d:]+?)\s*(\d{1,3})\s*(?:장|:|\.|\s)?\s*(?:(\d{1,3})\s*절?)?$/i);
  if (!match) return null;

  const book = ALIASES.get(key(match[1]));
  if (!book) return null;

  const chapter = Number(match[2]);
  if (chapter < 1 || chapter > BOOK_CHAPTERS[book - 1]) return null;

  return { book, chapter, verse: match[3] ? Number(match[3]) : null };
}

/** 권 이름 일부로 찾기 — "로마" → 로마서, "cor" → 고린도전·후서 */
export function bookMatches(query: string, lang: string): number[] {
  const q = key(query);
  if (!q || /\d/.test(q.replace(/^\d/, ''))) return [];

  const books: number[] = [];
  for (let book = 1; book <= 66; book++) {
    const names = [key(bookName(book, lang)), key(bookName(book, lang === 'en' ? 'ko' : 'en'))];
    if (names.some(name => name.includes(q)) || ALIASES.get(q) === book) books.push(book);
  }
  return books.slice(0, 8);
}
