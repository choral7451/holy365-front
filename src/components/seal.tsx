/** 완주 배지 — 장을 끝까지 썼을 때. 안에는 회차 */
export function Seal({ n, label, animate = true, size = 96 }: { n: number; label: string; animate?: boolean; size?: number }) {
  return (
    <div
      className={`inline-flex flex-col items-center justify-center rounded-[28%] bg-indigo text-white ${animate ? 'animate-pop' : ''}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${n} ${label}`}
    >
      <span className="font-bold leading-none" style={{ fontSize: size * 0.4 }}>
        {n}
      </span>
      <span className="mt-0.5 font-medium opacity-90" style={{ fontSize: size * 0.14 }}>
        {label}
      </span>
    </div>
  );
}
