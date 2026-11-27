'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { charStates, isTypedMatch, normalizeVerseText } from '@/lib/typing';
import { useI18n } from '@/lib/i18n-context';

interface Props {
  text: string;
  /** 본문과 똑같이 입력했을 때 — 입력 내용과 걸린 초 */
  onComplete: (typed: string, seconds: number) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  size?: 'lg' | 'md';
  label?: string;
}

/**
 * 필사 입력 — 위에는 본문(아직 안 쓴 글자는 흐리게, 쓴 글자는 먹색, 틀린 글자는 붉게), 아래는 입력칸.
 * 한글 조합 중인 마지막 글자는 판정하지 않고, 조합이 끝났을 때 일치를 확인한다.
 */
export function TypingBox({ text, onComplete, disabled, autoFocus = true, size = 'lg', label }: Props) {
  const { t } = useI18n();
  const [typed, setTyped] = useState('');
  const [composing, setComposing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const startedAt = useRef<number | null>(null);
  const done = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 절이 바뀌면 부모가 key 로 새로 만든다 — 여기서는 처음 한 번만 포커스
  useEffect(() => {
    if (autoFocus) inputRef.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  const chars = useMemo(() => [...normalizeVerseText(text)], [text]);
  const states = useMemo(() => charStates(text, typed, composing), [text, typed, composing]);
  const hasWrong = states.includes('wrong');

  const tryComplete = (value: string) => {
    if (done.current || disabled || !isTypedMatch(text, value)) return false;
    done.current = true;
    const seconds = startedAt.current ? (Date.now() - startedAt.current) / 1000 : 0;
    onComplete(value, seconds);
    return true;
  };

  const handleChange = (value: string) => {
    if (startedAt.current === null && value) startedAt.current = Date.now();
    setTyped(value.replace(/\n/g, ''));
    setNotice(null);
    // 영문·숫자·문장부호는 조합이 없으니 바로 확인한다
    if (!composing) tryComplete(value);
  };

  const big = size === 'lg';

  return (
    <div>
      <p
        aria-hidden
        className={`break-keep ${big ? 'text-[22px] font-medium leading-[1.8] tracking-[-0.02em] sm:text-[26px]' : 'text-lg font-medium leading-[1.8]'}`}
        onClick={() => inputRef.current?.focus()}
      >
        {chars.map((char, index) => {
          const state = states[index];
          const cls =
            state === 'correct' ? 'text-ink' : state === 'wrong' ? 'text-seal bg-wrong-bg rounded-[3px]' : state === 'pending' ? 'text-ink-soft' : 'text-mist';
          return (
            <span key={index} className={cls}>
              {char}
            </span>
          );
        })}
      </p>
      <span className="sr-only">{text}</span>
      <textarea
        ref={inputRef}
        value={typed}
        disabled={disabled}
        rows={big ? 3 : 2}
        aria-label={label ?? t.write.placeholder}
        placeholder={t.write.placeholder}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        autoComplete="off"
        onChange={event => handleChange(event.target.value)}
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={event => {
          setComposing(false);
          tryComplete(event.currentTarget.value);
        }}
        onKeyDown={event => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            event.preventDefault();
            if (!tryComplete(typed)) setNotice(t.write.mismatch);
          }
        }}
        onPaste={event => {
          event.preventDefault();
          setNotice(t.write.pasteBlocked);
        }}
        onDrop={event => event.preventDefault()}
        className={`mt-4 block w-full resize-none rounded-xl border bg-sheet px-4 py-3.5 text-ink placeholder:text-mist focus:outline-none focus:border-indigo focus:bg-paper ${
          big ? 'text-[18px] leading-relaxed' : 'text-[17px] leading-relaxed'
        } ${hasWrong ? 'border-seal/60' : 'border-rule'}`}
      />
      <p className="mt-2 min-h-5 text-sm text-ink-soft" role="status" aria-live="polite">
        {notice ?? (hasWrong ? t.write.mismatch : t.write.enterHint)}
      </p>
    </div>
  );
}
