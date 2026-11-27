'use client';

import { useRef, useState } from 'react';

/** 인스타처럼 — 게시물 비율(1:1 · 4:5)로 고정, 좌우로 넘기고 점·숫자로 위치 표시 */
export function ImageCarousel({ images, aspect, alt }: { images: string[]; aspect: '1:1' | '4:5'; alt: string }) {
  const [index, setIndex] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);

  const go = (next: number) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <div className="relative overflow-hidden bg-surface" style={{ aspectRatio: aspect === '4:5' ? '4 / 5' : '1 / 1' }}>
      <div
        ref={scroller}
        onScroll={event => setIndex(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}
        className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src} src={src} alt={`${alt} ${i + 1}`} loading={i === 0 ? 'eager' : 'lazy'} className="h-full w-full shrink-0 snap-center object-cover" />
        ))}
      </div>

      {images.length > 1 && (
        <>
          <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2 py-0.5 text-xs font-medium text-white">
            {index + 1}/{images.length}
          </span>
          {index > 0 && (
            <button onClick={() => go(index - 1)} aria-label="Previous" className="absolute left-2 top-1/2 hidden size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ink shadow sm:flex">
              ‹
            </button>
          )}
          {index < images.length - 1 && (
            <button onClick={() => go(index + 1)} aria-label="Next" className="absolute right-2 top-1/2 hidden size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ink shadow sm:flex">
              ›
            </button>
          )}
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
            {images.map((src, i) => (
              <span key={src} className={`size-1.5 rounded-full ${i === index ? 'bg-white' : 'bg-white/50'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
