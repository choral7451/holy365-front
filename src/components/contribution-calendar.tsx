'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n-context';
import { fill } from '@/lib/i18n';

export interface CalendarDay {
  day: string;
  verses: number;
  chars: number;
  seconds: number;
}

/** 최근 53주 (오늘이 든 주까지) */
export const CALENDAR_WEEKS = 53;

/** 하루 필사 절 수 → 색 단계. 0 · 1~5 · 6~15 · 16~30 · 31+ */
export function levelOf(verses: number): 0 | 1 | 2 | 3 | 4 {
  if (verses <= 0) return 0;
  if (verses <= 5) return 1;
  if (verses <= 15) return 2;
  if (verses <= 30) return 3;
  return 4;
}

const LEVEL_CLASS = ['bg-surface', 'bg-indigo/25', 'bg-indigo/50', 'bg-indigo/75', 'bg-indigo'];

function kstToday(): string {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
}

interface Tip {
  day: string;
  data: CalendarDay | undefined;
  x: number;
  y: number;
  /** 카드 가장자리 근처면 말풍선을 칸 왼쪽/오른쪽에 맞춘다 (화면 밖으로 넘치지 않게) */
  align: 'center' | 'left' | 'right';
}

const TIP_HALF_WIDTH = 110;

/** GitHub 잔디처럼 — 열이 한 주(일~토), 칸이 하루. 마우스를 올리면 그날 필사량 */
export function ContributionCalendar({ days }: { days: CalendarDay[] }) {
  const { lang, t } = useI18n();
  const wrapRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);

  const byDay = useMemo(() => new Map(days.map(d => [d.day, d])), [days]);
  const today = kstToday();
  const start = addDays(today, -(CALENDAR_WEEKS - 1) * 7 - new Date(`${today}T00:00:00Z`).getUTCDay());
  const total = days.reduce((sum, d) => sum + d.verses, 0);
  const activeDays = days.filter(d => d.verses > 0).length;

  const weeks = useMemo(
    () => Array.from({ length: CALENDAR_WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d))),
    [start],
  );

  // 월 이름은 그 달의 첫 주 위에 (앞 열과 겹치지 않게 최소 3주 간격)
  const monthLabels = useMemo(() => {
    const labels: { week: number; label: string }[] = [];
    weeks.forEach((week, index) => {
      const first = week.find(day => day.endsWith('-01'));
      if (!first) return;
      const month = Number(first.slice(5, 7));
      const label = lang === 'en' ? new Date(`${first}T00:00:00Z`).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }) : `${month}월`;
      if (labels.length && index - labels[labels.length - 1].week < 3) return;
      labels.push({ week: index, label });
    });
    return labels;
  }, [weeks, lang]);

  // 모바일에서는 최근 주가 보이도록 오른쪽 끝에서 시작
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [days]);

  const dateLabel = (day: string) =>
    new Date(`${day}T00:00:00Z`).toLocaleDateString(lang === 'en' ? 'en-US' : 'ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'short',
      timeZone: 'UTC',
    });

  const show = (event: React.MouseEvent<HTMLElement>, day: string) => {
    const wrap = wrapRef.current?.getBoundingClientRect();
    const cell = event.currentTarget.getBoundingClientRect();
    if (!wrap) return;
    const x = cell.left - wrap.left + cell.width / 2;
    const align = x < TIP_HALF_WIDTH ? 'left' : x > wrap.width - TIP_HALF_WIDTH ? 'right' : 'center';
    setTip({ day, data: byDay.get(day), x, y: cell.top - wrap.top, align });
  };

  const weekdays = lang === 'en' ? ['', 'Mon', '', 'Wed', '', 'Fri', ''] : ['', '월', '', '수', '', '금', ''];

  return (
    <div ref={wrapRef} className="relative">
      <p className="text-[15px] text-ink-soft">{fill(t.progress.yearSummary, { n: total.toLocaleString(lang === 'en' ? 'en-US' : 'ko-KR'), d: activeDays })}</p>

      <div className="mt-4 rounded-xl border border-rule p-4">
        <div ref={scrollRef} className="overflow-x-auto pb-1" onScroll={() => setTip(null)}>
          <div className="inline-flex gap-2" role="img" aria-label={fill(t.progress.yearSummary, { n: total, d: activeDays })}>
            <div className="grid grid-rows-[16px_repeat(7,13px)] gap-[3px] pt-px text-[10px] leading-[13px] text-ink-soft">
              <span />
              {weekdays.map((label, index) => (
                <span key={index}>{label}</span>
              ))}
            </div>
            <div>
              <div className="relative h-4 text-[10px] text-ink-soft">
                {monthLabels.map(({ week, label }) => (
                  <span key={week} className="absolute top-0" style={{ left: week * 16 }}>
                    {label}
                  </span>
                ))}
              </div>
              <div className="mt-[3px] flex gap-[3px]" onMouseLeave={() => setTip(null)}>
                {weeks.map((week, w) => (
                  <div key={w} className="grid grid-rows-7 gap-[3px]">
                    {week.map(day => {
                      if (day > today) return <span key={day} className="size-[13px]" />;
                      const verses = byDay.get(day)?.verses ?? 0;
                      return (
                        <span
                          key={day}
                          onMouseEnter={event => show(event, day)}
                          onClick={event => show(event, day)}
                          className={`size-[13px] rounded-[3px] outline-offset-1 hover:outline hover:outline-1 hover:outline-ink/40 ${LEVEL_CLASS[levelOf(verses)]} ${day === today ? 'ring-1 ring-ink/30' : ''}`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-ink-soft">
          <span className="mr-0.5">{t.progress.less}</span>
          {LEVEL_CLASS.map(cls => (
            <span key={cls} className={`size-[11px] rounded-[3px] ${cls}`} />
          ))}
          <span className="ml-0.5">{t.progress.more}</span>
        </div>
      </div>

      {tip && (
        <div
          role="tooltip"
          className={`pointer-events-none absolute z-10 -translate-y-full whitespace-nowrap rounded-lg bg-ink px-3 py-2 text-xs text-paper shadow-lg ${
            tip.align === 'center' ? '-translate-x-1/2' : tip.align === 'right' ? '-translate-x-full' : ''
          }`}
          style={{ left: tip.align === 'left' ? tip.x - 8 : tip.align === 'right' ? tip.x + 8 : tip.x, top: tip.y - 8 }}
        >
          <p className="font-semibold">
            {tip.data?.verses ? fill(t.progress.tipVerses, { n: tip.data.verses }) : t.progress.tipNone}
          </p>
          {tip.data?.verses ? (
            <p className="mt-0.5 opacity-75">
              {fill(t.progress.tipDetail, { c: tip.data.chars.toLocaleString(), m: Math.max(1, Math.round(tip.data.seconds / 60)) })}
            </p>
          ) : null}
          <p className="mt-0.5 opacity-75">{dateLabel(tip.day)}</p>
        </div>
      )}
    </div>
  );
}
