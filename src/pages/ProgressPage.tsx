import { useState } from 'react'
import { Button, Toggle } from '../components/ui/controls'
import { StarIcon } from '../components/ui/icons'
import { maxStars, totalStars } from '../content/progress'
import { WORLDS } from '../content/worlds'
import { ACHIEVEMENTS, masteryLevel, streakInfo, useStore } from '../state/store'
import { DRILLED_KEYS, keyLabel } from '../theory/keys'
import { ActivityGrid } from './progress/ActivityGrid'
import { MasteryStaff } from './progress/MasteryStaff'
import { MoveProgress } from './progress/MoveProgress'

const SKILLS: { label: string; keys: [string, string][] }[] = [
  { label: 'Intervals', keys: [['iv:M2', '2nd'], ['iv:m3', 'm3'], ['iv:M3', 'M3'], ['iv:P4', '4th'], ['iv:P5', '5th'], ['iv:M6', '6th'], ['iv:P8', 'Octave']] },
  { label: 'Chords', keys: [['chord:major', 'Build major'], ['chord:minor', 'Build minor'], ['ear:major', 'Hear major'], ['ear:minor', 'Hear minor']] },
  { label: 'Rhythm', keys: [['dur:w', 'Whole'], ['dur:h', 'Half'], ['dur:q', 'Quarter'], ['dur:8', 'Eighth']] },
  { label: 'Key signatures', keys: DRILLED_KEYS.map((k) => [`keysig:${k}`, `${keyLabel(k)} major`]) },
]

export function ProgressPage() {
  const s = useStore()
  const [confirmReset, setConfirmReset] = useState(false)
  const st = streakInfo(s.days, s.settings.dailyGoalMin)
  const totalAnswers = Object.values(s.days).reduce((a, d) => a + d.answered, 0)
  const totalMin = Math.round(Object.values(s.days).reduce((a, d) => a + d.ms, 0) / 60000)

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-display text-[clamp(36px,5vw,64px)]">Progress</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ['Stars', `${totalStars(s.levels)} / ${maxStars()}`],
          ['Streak', `${st.current} days (best ${st.best})`],
          ['Answers', String(totalAnswers)],
          ['Practice time', `${totalMin} min`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-[24px] bg-panel p-5">
            <div className="font-display text-2xl">{v}</div>
            <div className="text-sm text-soft">{k}</div>
          </div>
        ))}
      </div>

      <section className="grid gap-4 lg:grid-cols-2">
        <MasteryStaff clef="treble" />
        <MasteryStaff clef="bass" />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {SKILLS.map((g) => (
            <div key={g.label} className="rounded-[24px] bg-panel p-5">
              <h3 className="mb-3 font-semibold">{g.label}</h3>
              {g.keys.map(([k, label]) => {
                const m = masteryLevel(s.mastery[k])
                return (
                  <div key={k} className="mb-2">
                    <div className="flex justify-between text-xs text-soft"><span>{label}</span><span>{s.mastery[k] ? `${s.mastery[k].correct}/${s.mastery[k].seen}` : '–'}</span></div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line"><div className={`h-full ${m >= 0.8 ? 'bg-good' : 'bg-accent'}`} style={{ width: `${m * 100}%` }} /></div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        <div className="rounded-[24px] bg-panel p-5">
          <h3 className="mb-3 font-semibold">Last 5 weeks</h3>
          <ActivityGrid days={s.days} goalMin={s.settings.dailyGoalMin} />
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-display text-2xl">Level bests</h2>
        <div className="overflow-hidden rounded-[24px]">
          {WORLDS.flatMap((w) => w.levels).map((l) => {
            const p = s.levels[l.id]
            return (
              <div key={l.id} className="flex items-center justify-between border-b border-white bg-panel px-5 py-3 text-sm last:border-0">
                <span className={p ? '' : 'text-soft'}>{l.title}</span>
                <span className="flex items-center gap-4 text-soft">
                  {p ? <>best {Math.round(p.bestAccuracy * 100)}% · {p.attempts} play{p.attempts > 1 ? 's' : ''}</> : 'not played'}
                  <span className="flex">{[0, 1, 2].map((i) => <StarIcon key={i} className={`h-3.5 w-3.5 ${i < (p?.stars ?? 0) ? 'text-accent' : 'text-line'}`} filled={i < (p?.stars ?? 0)} />)}</span>
                </span>
              </div>
            )
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-display text-2xl">Achievements</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(ACHIEVEMENTS).map(([id, a]) => {
            const got = s.achievements.find((x) => x.id === id)
            return (
              <div key={id} className={`flex gap-3 rounded-[20px] p-4 ${got ? 'bg-accent/10' : 'bg-panel opacity-60'}`}>
                <StarIcon className={`mt-0.5 h-5 w-5 ${got ? 'text-accent' : 'text-line'}`} filled={!!got} />
                <div>
                  <p className="font-semibold">{a.title}</p>
                  <p className="text-xs text-soft">{a.desc}{got ? ` · ${new Date(got.at).toLocaleDateString()}` : ''}</p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <MoveProgress />

      <section className="flex flex-wrap items-center gap-6 rounded-[24px] bg-panel p-5">
        <h2 className="font-semibold">Settings</h2>
        <Toggle checked={s.settings.timed} onChange={(v) => s.setSetting('timed', v)} label="Show a timer during practice" />
        <Toggle checked={s.settings.unlockAll} onChange={(v) => s.setSetting('unlockAll', v)} label="Unlock all lessons" />
        <div className="ml-auto">
          {confirmReset ? (
            <span className="flex items-center gap-2 text-sm">Erase all progress?
              <Button size="sm" onClick={() => { s.resetProgress(); setConfirmReset(false) }}>Yes, erase</Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>Cancel</Button>
            </span>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => setConfirmReset(true)}>Reset progress</Button>
          )}
        </div>
      </section>
    </div>
  )
}
