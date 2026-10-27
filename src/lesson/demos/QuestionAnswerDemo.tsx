import { useState } from 'react'
import { Staff } from '../../components/staff/Staff'
import { Button, Paper, Segmented } from '../../components/ui/controls'
import { PlayIcon, StopIcon } from '../../components/ui/icons'
import { COMPOSE_KEYS, degreePitch } from '../../theory/harmony'
import { keyLabel, type KeyName } from '../../theory/keys'
import { pitchClassName } from '../../theory/pitch'
import { layout } from '../../theory/rhythm'
import { barLabels, editPhrase, frameChords, PHRASES, realizePhrase, useBackingPlayer } from './composeShared'
import { KeyPicker } from './keyShared'

type Ending = '1' | '2' | '5'
type Part = 'question' | 'answer' | 'both'

/** Bars 1-4 ask, bars 5-8 answer. Change the answer's last note and hear it stop feeling finished. */
export function QuestionAnswerDemo() {
  const [key, setKey] = useState<KeyName>('C')
  const [phraseId, setPhraseId] = useState(PHRASES[1].id)
  const [ending, setEnding] = useState<Ending>('1')
  const player = useBackingPlayer()
  const phrase = editPhrase(PHRASES.find((p) => p.id === phraseId)!, (d, _s, i, n) => (i === n - 1 ? Number(ending) : d))
  const melody = realizePhrase(phrase, key)
  const chords = frameChords(key)
  const timed = layout(melody)
  const qEnd = timed.filter((t) => t.startBeat < 16).length - 1

  const play = (part: Part, m = melody) => {
    if (part === 'question') player.play(m.slice(0, qEnd + 1), chords.slice(0, 4), { bpm: 100 })
    else player.play(m, chords, { bpm: 100, fromBar: part === 'answer' ? 4 : 0 })
  }
  const pickEnding = (e: Ending) => {
    setEnding(e)
    play('answer', realizePhrase(editPhrase(phrase, (d, _s, i, n) => (i === n - 1 ? Number(e) : d)), key))
  }
  const name = (d: number) => pitchClassName(degreePitch(key, d))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <KeyPicker keys={COMPOSE_KEYS} value={key} onChange={setKey} />
        <Segmented label="Tune" size="sm" value={phraseId} onChange={setPhraseId} options={PHRASES.map((p, i) => ({ value: p.id, label: `Tune ${i + 1}` }))} />
      </div>
      <Paper>
        <Staff clef="treble" keySig={key} timeSig={[4, 4]} slotSpaces={3.4}
          notes={melody.map((n, i) => ({ ...n, state: player.activeNote === i ? 'active' : i === qEnd || i === melody.length - 1 ? 'hint' : i <= qEnd ? 'reference' : undefined }))}
          chordLabels={barLabels(chords)} activeBar={player.activeBar}
          ariaLabel="A question phrase and its answer" />
      </Paper>
      <div className="flex flex-wrap items-center gap-2">
        {player.playing
          ? <Button variant="primary" onClick={player.stop}><StopIcon /> Stop</Button>
          : (['question', 'answer', 'both'] as Part[]).map((p) => (
              <Button key={p} variant={p === 'both' ? 'primary' : 'secondary'} onClick={() => play(p)}><PlayIcon /> {p === 'both' ? 'Play both' : `Play the ${p}`}</Button>
            ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold">End the answer on</span>
        <Segmented label="Answer ending" size="sm" value={ending} onChange={pickEnding}
          options={[{ value: '1', label: `${name(1)} (home)` }, { value: '2', label: name(2) }, { value: '5', label: name(5) }]} />
      </div>
      <p className="text-sm text-soft" aria-live="polite">
        The question stops on {pitchClassName(melody[qEnd].pitches[0])} over the V chord, so it hangs in the air.
        {' '}{ending === '1'
          ? `The answer starts the same way, then lands on ${keyLabel(key)}, the home note, over the I chord. Full stop.`
          : `Ending on ${name(Number(ending))} instead leaves the answer hanging too, like a sentence that trails off.`}
      </p>
    </div>
  )
}
