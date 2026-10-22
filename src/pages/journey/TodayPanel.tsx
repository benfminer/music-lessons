import { Link } from 'react-router-dom'
import { GoalRing } from '../../components/GoalRing'
import { Button } from '../../components/ui/controls'
import { ArrowIcon, FlameIcon } from '../../components/ui/icons'
import { findLevel } from '../../content/worlds'
import { streakInfo, todayKey, useStore } from '../../state/store'

export interface TodayPanelProps {
  nextId: string | null
}

const TILE = 'flex flex-col justify-between gap-6 rounded-[28px] bg-panel p-7 min-h-56'

/** Today at a glance: practice goal, streak and the daily challenge. */
export function TodayPanel({ nextId }: TodayPanelProps) {
  const days = useStore((s) => s.days)
  const settings = useStore((s) => s.settings)
  const setSetting = useStore((s) => s.setSetting)
  const daily = useStore((s) => s.daily[todayKey()])
  const st = streakInfo(days, settings.dailyGoalMin)
  const min = (days[todayKey()]?.ms ?? 0) / 60000
  const next = nextId ? findLevel(nextId) : null

  return (
    <section className="stagger grid gap-3 lg:grid-cols-3" aria-label="Today">
      <div className={TILE}>
        <p className="text-sm font-semibold text-soft">Today</p>
        <div className="flex items-center gap-5">
          <GoalRing value={min / settings.dailyGoalMin} size={76} />
          <div>
            <p className="font-display text-4xl tabular-nums">{Math.floor(min)}<span className="text-soft">/{settings.dailyGoalMin}</span></p>
            <p className="text-sm text-soft">{min >= settings.dailyGoalMin ? 'Goal met. Nice.' : 'minutes practiced'}</p>
          </div>
        </div>
        <select aria-label="Daily goal" value={settings.dailyGoalMin} onChange={(e) => setSetting('dailyGoalMin', Number(e.target.value))}
          className="self-start rounded-full bg-white px-3 py-1.5 text-xs font-semibold">
          {[3, 5, 10, 15, 20].map((m) => <option key={m} value={m}>{m} minute goal</option>)}
        </select>
      </div>

      <div className={TILE}>
        <p className="text-sm font-semibold text-soft">Streak</p>
        <div className="flex items-end gap-3">
          <FlameIcon className={`mb-2 h-8 w-8 ${st.current ? 'text-accent' : 'text-line'}`} />
          <p className="font-display text-6xl tabular-nums">{st.current}</p>
          <p className="mb-2 text-sm text-soft">day{st.current === 1 ? '' : 's'} · best {st.best}</p>
        </div>
        <p className="text-sm text-soft">One rest day per week won't break it. {next ? `Up next: ${next.title}.` : ''}</p>
      </div>

      <div className="flex min-h-56 flex-col justify-between gap-6 rounded-[28px] bg-text p-7 text-bg">
        <p className="text-sm font-semibold text-bg/60">Daily challenge</p>
        <div>
          <p className="font-display text-3xl">10 questions.<br />No hints.</p>
          <p className="mt-2 text-sm text-bg/60">Built from what you've learned, weighted toward your weak spots. About 3 minutes.</p>
        </div>
        <div className="flex items-center justify-between gap-3">
          {daily && <span className="text-sm">Today's best: <b>{daily.score}/{daily.total}</b></span>}
          <Link to="/daily" viewTransition className="ml-auto">
            <Button className="!bg-bg !text-text hover:!bg-panel">{daily ? 'Go again' : 'Start'} <ArrowIcon /></Button>
          </Link>
        </div>
      </div>
    </section>
  )
}
