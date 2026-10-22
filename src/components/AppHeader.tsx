import { Link, NavLink, useLocation } from 'react-router-dom'
import { findLevel } from '../content/worlds'
import { streakInfo, todayKey, useStore } from '../state/store'
import { GoalRing } from './GoalRing'
import { MidiChip } from './MidiChip'
import { Segmented } from './ui/controls'
import { ArrowIcon, FlameIcon } from './ui/icons'

const NAV = [
  { to: '/', label: 'Journey' },
  { to: '/playground', label: 'Playground' },
  { to: '/progress', label: 'Progress' },
]

/** Floating, translucent nav bar inset from the page edges. */
export function AppHeader() {
  const loc = useLocation()
  const settings = useStore((s) => s.settings)
  const setSetting = useStore((s) => s.setSetting)
  const days = useStore((s) => s.days)
  const lastLesson = useStore((s) => s.lastLesson)
  const place = useStore((s) => (lastLesson ? s.lessonPlace[lastLesson] : undefined))
  const streak = streakInfo(days, settings.dailyGoalMin).current
  const todayMin = (days[todayKey()]?.ms ?? 0) / 60000
  const resume = lastLesson && place && place.step > 0 && !loc.pathname.startsWith('/lesson') ? findLevel(lastLesson) : null

  return (
    <header className="sticky top-3 z-30 mx-3 mt-3">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl bg-white/75 px-5 py-2.5 shadow-[0_1px_0_rgba(0,0,0,0.04),0_8px_30px_-12px_rgba(0,0,0,0.18)] backdrop-blur-xl backdrop-saturate-150">
        <Link to="/" viewTransition className="flex items-center gap-2 text-[15px] font-bold uppercase tracking-[0.22em]">
          <span className="font-['Bravura'] text-xl normal-case leading-none tracking-normal">{''}</span>
          Music Lessons
        </Link>
        <nav className="flex gap-0.5">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} viewTransition
              className={({ isActive }) => `rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${isActive ? 'bg-panel text-text' : 'text-soft hover:text-text'}`}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        {resume && (
          <Link to={`/lesson/${resume.id}`} viewTransition className="hidden items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-sm font-semibold text-ink transition hover:brightness-105 lg:flex">
            Back to {resume.title} <ArrowIcon />
          </Link>
        )}
        <div className="ml-auto flex items-center gap-3">
          <MidiChip />
          <Segmented label="Mode" size="sm" value={settings.mode} onChange={(m) => setSetting('mode', m)}
            options={[{ value: 'learning', label: 'Learning', title: 'Hints available' }, { value: 'challenge', label: 'Challenge', title: 'No hints: test your recall' }]} />
          <div className="flex items-center gap-1.5 text-sm font-semibold" title={`${streak}-day streak`}>
            <FlameIcon className={`h-4 w-4 ${streak ? 'text-accent' : 'text-line'}`} />
            <span className="tabular-nums">{streak}</span>
          </div>
          <div className="flex items-center gap-2" title={`Today: ${Math.floor(todayMin)} of ${settings.dailyGoalMin} min`}>
            <GoalRing value={todayMin / settings.dailyGoalMin} size={26} />
            <span className="hidden text-xs tabular-nums text-soft xl:inline">{Math.floor(todayMin)}/{settings.dailyGoalMin} min</span>
          </div>
        </div>
      </div>
    </header>
  )
}
