/** 인주 도장 — 장을 완주했을 때만 찍힌다. 안에는 회차 숫자 */
export function Seal({ n, label, animate = true, size = 112 }: { n: number; label: string; animate?: boolean; size?: number }) {
  return (
    <div
      className={`inline-flex flex-col items-center justify-center rounded-[22%] border-[3px] border-seal text-seal ${animate ? 'animate-stamp' : 'rotate-[-8deg]'}`}
      style={{ width: size, height: size, boxShadow: 'inset 0 0 0 3px var(--paper), inset 0 0 0 5px var(--seal)' }}
      role="img"
      aria-label={label}
    >
      <span className="font-serif font-bold leading-none" style={{ fontSize: size * 0.42 }}>
        {n}
      </span>
      <span className="mt-1 font-serif font-bold" style={{ fontSize: size * 0.13 }}>
        {label}
      </span>
    </div>
  );
}
