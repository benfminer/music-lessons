export interface GoalRingProps {
  /** 0..1 */
  value: number
  size?: number
  label?: string
}

/** Small progress ring for the daily practice goal. */
export function GoalRing({ value, size = 36, label }: GoalRingProps) {
  const r = size / 2 - 3
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value))
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? `${Math.round(v * 100)}% of daily goal`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={4} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={v >= 1 ? 'var(--color-good)' : 'var(--color-accent)'} strokeWidth={4}
        strokeDasharray={c} strokeDashoffset={c * (1 - v)} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 0.6s ease' }} />
    </svg>
  )
}
