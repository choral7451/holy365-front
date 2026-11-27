'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n-context';

interface Slide {
  key: string;
  href: string;
  /** 오른쪽 장식 글자 */
  mark: string;
  className: string;
}

/** 슬라이드 내용은 사전(i18n.home.banners)에서, 모양은 여기서. 이미지 배너로 바꿀 땐 이 목록에 image 를 추가하면 된다 */
const SLIDES: Slide[] = [
  { key: 'challenge', href: '/bible', mark: '365', className: 'bg-indigo text-white' },
  { key: 'church', href: '/friends', mark: '+', className: 'bg-[#0b2a66] text-white' },
  { key: 'dew', href: '/me', mark: '◦◦◦', className: 'bg-indigo-soft text-indigo' },
];

const INTERVAL_MS = 5000;

/** 홈 맨 위 배너 — 5초마다 넘어가고, 점·좌우 스와이프로 넘길 수 있다. 마우스를 올리거나 움직임 줄이기 설정이면 멈춘다 */
export function HomeBanner() {
  const { lang, t } = useI18n();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % SLIDES.length), INTERVAL_MS);
    return () => clearInterval(timer);
  }, [paused]);

  const go = (next: number) => setIndex((next + SLIDES.length) % SLIDES.length);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t.home.bannerLabel}
      className="relative overflow-hidden rounded-2xl lg:h-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={event => (touchX.current = event.touches[0].clientX)}
      onTouchEnd={event => {
        if (touchX.current === null) return;
        const dx = event.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
    >
      <div className="flex h-full transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${index * 100}%)` }}>
        {SLIDES.map((slide, i) => {
          const copy = t.home.banners[slide.key as keyof typeof t.home.banners];
          return (
            <Link
              key={slide.key}
              href={`/${lang}${slide.href}`}
              aria-hidden={i !== index}
              tabIndex={i === index ? 0 : -1}
              className={`relative flex h-[168px] w-full shrink-0 lg:h-full lg:min-h-[236px] flex-col justify-center overflow-hidden px-7 sm:h-[200px] sm:px-12 ${slide.className}`}
            >
              <span aria-hidden className="pointer-events-none absolute -right-4 bottom-[-0.18em] select-none text-[110px] font-extrabold leading-none tracking-tighter opacity-10 sm:text-[210px] sm:opacity-15">
                {slide.mark}
              </span>
              <span className="relative text-sm font-semibold opacity-80">{copy.eyebrow}</span>
              <span className="relative mt-2 max-w-[80%] text-[22px] font-bold leading-snug tracking-[-0.02em] break-keep sm:text-[30px]">{copy.title}</span>
              <span className="relative mt-2 text-[15px] opacity-85">{copy.cta} ›</span>
            </Link>
          );
        })}
      </div>
      <div className="absolute bottom-4 right-5 flex gap-1.5 sm:right-8">
        {SLIDES.map((slide, i) => (
          <button
            key={slide.key}
            onClick={() => go(i)}
            aria-label={`${i + 1} / ${SLIDES.length}`}
            aria-current={i === index}
            className={`h-1.5 rounded-full transition-all ${i === index ? 'w-5 bg-current' : 'w-1.5 bg-current opacity-40'} ${SLIDES[index].className.includes('text-white') ? 'text-white' : 'text-indigo'}`}
          />
        ))}
      </div>
    </section>
  );
}
