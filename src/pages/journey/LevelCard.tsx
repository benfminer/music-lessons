import { Link } from 'react-router-dom'
import { ArrowIcon, LockIcon, StarIcon } from '../../components/ui/icons'
import type { Level } from '../../content/types'
import type { LevelProgress } from '../../state/store'

export interface LevelCardProps {
  level: Level
  index: number
  progress?: LevelProgress
  unlocked: boolean
  isNext: boolean
  inProgressStep?: number
}

export function LevelCard({ level, index, progress, unlocked, isNext, inProgressStep }: LevelCardProps) {
  const body = (
    <div
      className={`group relative flex h-full min-h-48 flex-col gap-2 rounded-[24px] p-5 transition duration-300 ease-out ${
        !unlocked
          ? 'bg-panel/50 text-soft'
          : isNext
            ? 'bg-text text-bg hover:-translate-y-1 hover:shadow-[0_20px_40px_-20px_rgba(0,0,0,0.5)]'
            : 'bg-panel hover:-translate-y-1 hover:bg-panel-2'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${progress?.completed ? 'bg-good text-white' : isNext ? 'bg-bg/15 text-bg' : level.checkpoint ? 'bg-hint/15 text-hint' : 'bg-white text-soft'}`}>
          {level.checkpoint ? '★' : index + 1}
        </span>
        {!unlocked ? (
          <LockIcon className="h-4 w-4" />
        ) : (
          <span className="flex gap-0.5" aria-label={`${progress?.stars ?? 0} of 3 stars`}>
            {[0, 1, 2].map((i) => (
              <StarIcon key={i} className={`h-4 w-4 ${i < (progress?.stars ?? 0) ? 'text-accent' : isNext ? 'text-bg/25' : 'text-line'}`} filled={i < (progress?.stars ?? 0)} />
            ))}
          </span>
        )}
      </div>
      <h3 className="mt-3 font-display text-2xl">{level.title}</h3>
      <p className={`text-sm ${isNext ? 'text-bg/65' : 'text-soft'}`}>{level.blurb}</p>
      <div className={`mt-auto flex items-center justify-between pt-1 text-xs ${isNext ? 'text-bg/65' : 'text-soft'}`}>
        <span>{level.minutes} min{level.checkpoint ? ' · checkpoint' : ''}</span>
        {progress?.completed && <span>best {Math.round(progress.bestAccuracy * 100)}%</span>}
        {!progress?.completed && inProgressStep ? <span className="text-accent-ink">in progress</span> : null}
        {isNext && !inProgressStep && <span className="flex items-center gap-1 font-semibold text-accent">Up next <ArrowIcon className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></span>}
      </div>
    </div>
  )
  return unlocked ? (
    <Link to={`/lesson/${level.id}`} viewTransition className="block h-full" aria-label={`${level.title}${progress?.completed ? `, ${progress.stars} stars` : ''}`}>
      {body}
    </Link>
  ) : (
    <div aria-label={`${level.title}, locked`} title="Finish the previous level to unlock">{body}</div>
  )
}
