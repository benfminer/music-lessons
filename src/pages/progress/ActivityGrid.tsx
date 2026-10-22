import { todayKey, type DayRecord } from '../../state/store'

export interface ActivityGridProps {
  days: Record<string, DayRecord>
  goalMin: number
}

/** Last 5 weeks of practice, one square per day. */
export function ActivityGrid({ days, goalMin }: ActivityGridProps) {
  const cells: { key: string; rec?: DayRecord; label: string }[] = []
  const d = new Date()
  d.setDate(d.getDate() - 34)
  for (let i = 0; i < 35; i++) {
    const key = todayKey(d)
    cells.push({ key, rec: days[key], label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) })
    d.setDate(d.getDate() + 1)
  }
  return (
    <div className="grid grid-cols-7 gap-1.5" role="img" aria-label="Practice activity, last 5 weeks">
      {cells.map((c) => {
        const min = (c.rec?.ms ?? 0) / 60000
        const any = (c.rec?.answered ?? 0) > 0 || min > 1
        const cls = !any ? 'bg-panel-2' : min >= goalMin ? 'bg-good' : 'bg-good/40'
        return <span key={c.key} title={`${c.label}: ${Math.round(min)} min, ${c.rec?.answered ?? 0} answers`} className={`aspect-square rounded-md ${cls}`} />
      })}
    </div>
  )
}
