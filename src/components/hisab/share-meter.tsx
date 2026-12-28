/** How many ticks make up the whole. */
const TICKS = 50;

/** A share of a total as lit ticks. Even the smallest share lights one. */
export function ShareMeter({ share }: { share: number }) {
  const lit = Math.max(1, Math.round(share * TICKS));
  const ticks = (from: number, to: number) =>
    Array.from({ length: to - from }, (_, i) => {
      const x = `${Math.round(((from + i) / (TICKS - 1)) * 10000) / 100}%`;
      return <line key={x} x1={x} x2={x} y1={1} y2={9} strokeWidth={1.5} strokeLinecap="round" />;
    });
  return (
    <span aria-hidden className="relative block h-2.5 w-full">
      <svg className="absolute inset-0 size-full overflow-visible stroke-line-strong/45">{ticks(lit, TICKS)}</svg>
      <svg className="draw absolute inset-0 size-full overflow-visible stroke-mark">{ticks(0, lit)}</svg>
    </span>
  );
}
