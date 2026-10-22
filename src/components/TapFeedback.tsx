export interface TapFeedbackProps {
  offsets: (number | null)[]
  hits: number
  extraTaps: number
  meanError: number
}

/** Per-note timing report after a tap-along: early / late / missed, in milliseconds. */
export function TapFeedback({ offsets, hits, extraTaps, meanError }: TapFeedbackProps) {
  const total = offsets.length
  const verdict =
    hits === total && meanError < 40
      ? 'Locked in. That is tight timing.'
      : hits === total
        ? 'Every note caught. Now try to land closer to the click.'
        : hits >= total * 0.7
          ? 'Close. Listen for the click on beat 1 and count along.'
          : 'Try it slower. Count "1, 2, 3, 4" out loud with the clicks.'
  const avgSigned = offsets.filter((o): o is number => o !== null)
  const lean = avgSigned.length ? avgSigned.reduce((a, b) => a + b, 0) / avgSigned.length : 0

  return (
    <div className="flex flex-col gap-3 animate-fade-up" data-testid="tap-feedback">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-display text-xl">{hits} / {total} notes on time</span>
        {hits > 0 && <span className="text-sm text-soft">average {Math.round(meanError)} ms off{Math.abs(lean) > 25 ? `, you tend to be ${lean < 0 ? 'early' : 'late'}` : ''}</span>}
        {extraTaps > 0 && <span className="text-sm text-soft">{extraTaps} extra tap{extraTaps > 1 ? 's' : ''}</span>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {offsets.map((o, i) => (
          <span
            key={i}
            title={o === null ? 'missed' : `${o > 0 ? '+' : ''}${Math.round(o)} ms`}
            className={`rounded-md px-2 py-1 text-xs font-semibold tabular-nums ${
              o === null ? 'bg-bad/20 text-bad' : Math.abs(o) < 50 ? 'bg-good/20 text-good' : 'bg-accent/20 text-accent-ink'
            }`}
          >
            {o === null ? 'miss' : Math.abs(o) < 50 ? 'on' : o < 0 ? `${Math.round(-o)} early` : `${Math.round(o)} late`}
          </span>
        ))}
      </div>
      <p className="text-sm text-soft">{verdict}</p>
    </div>
  )
}
