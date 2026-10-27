import { useEffect, useState } from 'react'
import { playNote } from '../audio/engine'
import { Piano, type KeyState, type PressSource } from '../components/piano/Piano'
import { Staff } from '../components/staff/Staff'
import { Button, Paper } from '../components/ui/controls'
import { ArrowIcon, SpeakerIcon } from '../components/ui/icons'
import { NextHint } from '../components/ui/NextHint'
import { useNextKey } from '../components/ui/useNextKey'
import type { Step } from '../content/types'
import { octaveSlip } from '../exercises/notes/noteLogic'
import { fromMidi, parsePitch, pitchName, toMidi } from '../theory/pitch'
import { RANGE } from '../tools/shared'

export interface RevealProps {
  step: Extract<Step, { kind: 'reveal' }>
  onDone: () => void
}

/**
 * One note at a time: it drops onto the staff, sounds, and its key lights up.
 * Then the learner finds it on the keyboard before the next note appears.
 */
export function RevealStep({ step, onDone }: RevealProps) {
  const notes = step.notes.map((n) => ({ ...n, p: parsePitch(n.pitch) }))
  const [shown, setShown] = useState(1)
  const [played, setPlayed] = useState(false)
  const [miss, setMiss] = useState<string | null>(null)
  const [slip, setSlip] = useState<string | null>(null)
  const cur = notes[shown - 1]
  const allDone = shown === notes.length && played
  const nextNote = () => {
    setPlayed(false)
    setMiss(null)
    setSlip(null)
    setShown((s) => s + 1)
  }
  useNextKey(allDone ? onDone : played ? nextNote : null)

  useEffect(() => {
    const t = setTimeout(() => playNote(cur.p), 450)
    return () => clearTimeout(t)
    // cur.pitch is the stable string form of cur.p
  }, [shown, cur.pitch]) // eslint-disable-line react-hooks/exhaustive-deps

  const press = (midi: number, source: PressSource) => {
    if (played) return
    const octave = source === 'midi' ? octaveSlip(cur.p, midi) : null
    if (midi === toMidi(cur.p) || octave) {
      setPlayed(true)
      setMiss(null)
      setSlip(octave)
    } else {
      setMiss(`That was ${pitchName(fromMidi(midi))}. Look for the glowing key: ${pitchName(cur.p)}.`)
    }
  }

  const highlights: Record<number, KeyState> = {}
  notes.slice(0, shown - 1).forEach((n) => (highlights[toMidi(n.p)] = 'scale'))
  highlights[toMidi(cur.p)] = played ? 'correct' : miss ? 'hint' : 'active'

  return (
    <div className="flex flex-col gap-5">
      <p className="text-soft">{step.text}</p>
      <Paper>
        <Staff clef={step.clef} showNames minSpaces={30} slotSpaces={5}
          notes={notes.slice(0, shown).map((n, i) => ({ id: n.pitch, pitches: [n.p], animate: i === shown - 1, state: i === shown - 1 ? (played ? 'correct' : 'active') : undefined }))}
          onNoteClick={(n) => playNote(n.pitches[0])} />
        <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-t border-ink/10 px-1 py-3">
          <p className="text-ink" key={shown} data-testid="reveal-say">
            <span className="mr-2 font-display text-xl">{pitchName(cur.p, false)}</span>
            {cur.say}
          </p>
          <Button variant="paper" size="sm" onClick={() => playNote(cur.p)}><SpeakerIcon /> Hear it</Button>
        </div>
      </Paper>

      <div className={`text-center text-sm font-semibold ${played ? 'text-good' : miss ? 'text-accent-ink' : 'text-text'}`} aria-live="polite">
        {played ? `${slip ?? `That's ${pitchName(cur.p, false)}.`} ${shown < notes.length ? 'Ready for the next one.' : 'You have played them all.'}` : miss ?? `Your turn: play ${pitchName(cur.p, false)} on the piano (the lit key).`}
      </div>

      <Piano {...RANGE[step.clef]} highlights={highlights} computerKeys onPress={press} />

      <div className="flex justify-end gap-3">
        {played && <NextHint />}
        {!allDone && (
          <Button variant="primary" disabled={!played} onClick={nextNote}>
            Next note <ArrowIcon />
          </Button>
        )}
        {allDone && (
          <Button variant="primary" onClick={onDone} autoFocus>
            Continue <ArrowIcon />
          </Button>
        )}
      </div>
    </div>
  )
}
