/**
 * 필사 비교 규칙 — 서버(artinfo-server/src/holy365/transcription/domain/holy365-typing.ts)와 같아야 한다.
 * 키보드로 치기 어려운 문자(둥근 따옴표, 특수 공백)만 너그럽게 보고 나머지는 글자 그대로 비교한다.
 */
function normalizeChars(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[‘’‚‛′`´]/g, "'")
    .replace(/[“”„‟″]/g, '"')
    .replace(/[  -​　]/g, ' ');
}

export function normalizeVerseText(text: string): string {
  return normalizeChars(text).replace(/\s+/g, ' ').trim();
}

export function isTypedMatch(original: string, typed: string): boolean {
  const expected = normalizeVerseText(original);
  return expected.length > 0 && expected === normalizeVerseText(typed);
}

export type CharState = 'correct' | 'wrong' | 'pending' | 'untyped';

/** 화면 표시용 — 본문 글자마다 상태. 입력 중인(조합 중) 마지막 글자는 아직 판정하지 않는다 */
export function charStates(original: string, typed: string, composing: boolean): CharState[] {
  const expected = [...normalizeVerseText(original)];
  const input = [...normalizeChars(typed).replace(/\s+/g, ' ').replace(/^ /, '')];

  return expected.map((char, index) => {
    if (index >= input.length) return 'untyped';
    if (composing && index === input.length - 1) return 'pending';
    return input[index] === char ? 'correct' : 'wrong';
  });
}
