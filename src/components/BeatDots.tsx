export interface BeatDotsProps {
  count: number
  /** current beat; negative = count-in */
  beat: number | null
  countIn?: boolean
}

/** One dot per beat; the current beat lights up, beat one is bigger. */
export function BeatDots({ count, beat, countIn }: BeatDotsProps) {
  const inMeasure = beat === null ? null : ((beat % count) + count) % count
  const isCountIn = beat !== null && beat < 0
  return (
    <div className="flex items-center gap-3" aria-label="Beat indicator" data-beat={inMeasure ?? ''}>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={`flex items-center justify-center rounded-full font-bold tabular-nums transition-all duration-75 ${
            i === 0 ? 'h-9 w-9 text-sm' : 'h-7 w-7 text-xs'
          } ${
            inMeasure === i
              ? isCountIn
                ? 'bg-hint text-white scale-110'
                : 'bg-accent text-ink scale-110 shadow-[0_0_18px_var(--color-accent)]'
              : 'bg-panel-2 text-soft'
          }`}
        >
          {i + 1}
        </span>
      ))}
      {countIn && isCountIn && <span className="text-sm font-semibold text-hint">Count in…</span>}
    </div>
  )
}
