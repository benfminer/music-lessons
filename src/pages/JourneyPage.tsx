import { Link } from 'react-router-dom'
import { Button } from '../components/ui/controls'
import { ArrowIcon, LockIcon, StarIcon } from '../components/ui/icons'
import { levelUnlocked, maxStars, nextLevelId, totalStars, worldUnlocked } from '../content/progress'
import { findLevel, WORLDS } from '../content/worlds'
import { useStore } from '../state/store'
import { HeroPlay } from './journey/HeroPlay'
import { LevelCard } from './journey/LevelCard'
import { TodayPanel } from './journey/TodayPanel'

export function JourneyPage() {
  const levels = useStore((s) => s.levels)
  const places = useStore((s) => s.lessonPlace)
  const lastLesson = useStore((s) => s.lastLesson)
  const unlockAll = useStore((s) => s.settings.unlockAll)
  const next = nextLevelId(levels)
  const resumeId = lastLesson && places[lastLesson]?.step ? lastLesson : next
  const resume = resumeId ? findLevel(resumeId) : null
  const started = Object.keys(levels).length > 0

  return (
    <div className="flex flex-col gap-24">
      <section className="stagger flex flex-col gap-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <h1 className="font-display text-[clamp(52px,8.5vw,128px)] !leading-[0.92] !tracking-[-0.055em]">
            Learn music<br />by playing it.
          </h1>
          <div className="flex max-w-sm flex-col gap-5 lg:pb-3">
            <p className="text-lg text-soft">Read notes, hear them, play them. Short levels, instant feedback, and a playground for everything else.</p>
            <div className="flex flex-wrap gap-3">
              {resume && (
                <Link to={`/lesson/${resume.id}`} viewTransition>
                  <Button variant="primary" size="lg">{started ? `Continue: ${resume.title}` : 'Start the first lesson'} <ArrowIcon /></Button>
                </Link>
              )}
              <Link to="/playground" viewTransition><Button size="lg">Playground</Button></Link>
            </div>
          </div>
        </div>
        <HeroPlay />
      </section>

      <TodayPanel nextId={next} />

      <section className="flex flex-col gap-16">
        <div className="flex items-end justify-between gap-6">
          <h2 className="font-display text-[clamp(36px,5vw,64px)]">Your journey</h2>
          <span className="flex items-center gap-1.5 pb-2 text-sm text-soft">
            <StarIcon className="h-4 w-4 text-accent" /> <b className="tabular-nums text-text">{totalStars(levels)}</b> / {maxStars()} stars
          </span>
        </div>

        {WORLDS.map((w, wi) => {
          const open = unlockAll || worldUnlocked(w.id, levels)
          const req = WORLDS.find((x) => x.id === w.requires)
          const done = w.levels.filter((l) => levels[l.id]?.completed).length
          return (
            <section key={w.id} className="flex flex-col gap-5" aria-label={w.title}>
              <div className="flex flex-wrap items-end gap-x-5 gap-y-1 border-t border-line pt-6">
                <span className="w-full text-xs font-semibold uppercase tracking-[0.2em] text-soft">World {wi + 1}</span>
                <h3 className={`font-display text-4xl ${open ? '' : 'text-soft'}`}>{w.title}</h3>
                <span className="pb-1 text-soft">{w.subtitle}</span>
                <span className="ml-auto flex items-center gap-2 pb-1 text-sm text-soft">
                  {open ? (
                    <>
                      <span className="h-1 w-24 overflow-hidden rounded-full bg-panel-2"><span className="block h-full bg-text transition-all duration-700" style={{ width: `${(done / w.levels.length) * 100}%` }} /></span>
                      {done}/{w.levels.length}
                    </>
                  ) : (
                    <><LockIcon className="h-3.5 w-3.5" /> Finish {req?.title} to unlock</>
                  )}
                </span>
              </div>
              <div className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {w.levels.map((l, i) => (
                  <LevelCard key={l.id} level={l} index={i} progress={levels[l.id]} unlocked={unlockAll || levelUnlocked(l.id, levels)} isNext={l.id === next} inProgressStep={places[l.id]?.step} />
                ))}
              </div>
            </section>
          )
        })}
      </section>
    </div>
  )
}
