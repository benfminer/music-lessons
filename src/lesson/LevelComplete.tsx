import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/controls'
import { ArrowIcon, StarIcon } from '../components/ui/icons'
import { NextHint } from '../components/ui/NextHint'
import { useNextKey } from '../components/ui/useNextKey'
import type { Level } from '../content/types'

export interface LevelResult {
  stars: number
  accuracy: number
  prevAccuracy: number
  newBest: boolean
  timeMs: number
  clean: number
  total: number
}

export interface LevelCompleteProps {
  level: Level
  result: LevelResult
  nextId: string | null
  onReplay: () => void
}

const MESSAGES = [
  'Every attempt builds the map in your head. Replay it with the hints and it will click.',
  'Good start. The notes you missed will come up more often in practice.',
  'Solid. A few more clean answers and this is yours.',
  'Excellent. You know this cold.',
]

export function LevelComplete({ level, result, nextId, onReplay }: LevelCompleteProps) {
  const navigate = useNavigate()
  const go = nextId ? `/lesson/${nextId}` : '/'
  useNextKey(() => navigate(go, { viewTransition: true }))
  const pct = Math.round(result.accuracy * 100)
  // a level with nothing to grade (like writing your own piece) just shows that it's done
  const graded = result.total > 0
  const time = `${Math.floor(result.timeMs / 60000)}:${String(Math.floor(result.timeMs / 1000) % 60).padStart(2, '0')}`
  const improvement = result.prevAccuracy > 0 && result.accuracy > result.prevAccuracy ? Math.round((result.accuracy - result.prevAccuracy) * 100) : 0
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-6 py-10 text-center" data-testid="level-complete">
      <p className="text-sm font-semibold uppercase tracking-widest text-accent-ink">{level.checkpoint ? 'Checkpoint cleared' : 'Level complete'}</p>
      <h1 className="font-display text-4xl">{level.title}</h1>
      <div className="flex gap-3" aria-label={`${result.stars} of 3 stars`}>
        {[0, 1, 2].map((i) => (
          <span key={i} className="animate-pop" style={{ animationDelay: `${0.15 + i * 0.18}s` }}>
            <StarIcon className={`h-14 w-14 ${i < result.stars ? 'text-accent drop-shadow-[0_0_12px_var(--color-accent)]' : 'text-line'}`} filled={i < result.stars} />
          </span>
        ))}
      </div>
      {graded ? (
        <div className="grid w-full grid-cols-3 gap-3">
          <Stat label="Clean answers" value={`${result.clean}/${result.total}`} />
          <Stat label="Accuracy" value={`${pct}%`} />
          <Stat label="Time" value={time} />
        </div>
      ) : (
        <div className="w-full max-w-40"><Stat label="Time" value={time} /></div>
      )}
      {result.newBest && result.prevAccuracy > 0 && (
        <p className="rounded-full bg-good/15 px-4 py-1.5 text-sm font-semibold text-good">New personal best{improvement ? `: up ${improvement} points` : ''}</p>
      )}
      <p className="text-soft">
        {graded ? `${MESSAGES[result.stars]} Stars count only answers you got on the first try without hints.` : 'You wrote a complete piece. Replay the level any time to write another one.'}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={onReplay}>Replay level</Button>
        <Link to="/playground"><Button variant="ghost">Free play</Button></Link>
        <NextHint />
        <Link to={go} viewTransition><Button variant="primary">{nextId ? 'Next level' : 'Back to journey'} <ArrowIcon /></Button></Link>
      </div>
    </div>
  )
}

interface StatProps {
  label: string
  value: string
}

function Stat({ label, value }: StatProps) {
  return (
    <div className="rounded-2xl border border-line bg-panel p-3">
      <div className="font-display text-2xl tabular-nums">{value}</div>
      <div className="text-xs text-soft">{label}</div>
    </div>
  )
}
