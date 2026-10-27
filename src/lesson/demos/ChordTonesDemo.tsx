import { useState } from 'react'
import { Piano } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Button, Paper, Toggle } from '../../components/ui/controls'
import { PlayIcon, StopIcon } from '../../components/ui/icons'
import { COMPOSE_KEYS, isChordTone } from '../../theory/harmony'
import type { KeyName } from '../../theory/keys'
import { layout } from '../../theory/rhythm'
import { barLabels, chordHighlights, editPhrase, frameChords, PHRASES, realizePhrase, useBackingPlayer } from './composeShared'
import { KeyPicker } from './keyShared'

/** every bar's first note one step up, except the final home note */
const phraseOf = (nudged: boolean) =>
  nudged ? editPhrase(PHRASES[0], (d, start, i, n) => (start % 4 === 0 && i < n - 1 ? d + 1 : d)) : PHRASES[0]

/** A melody over chords: beat-1 notes that belong to the bar's chord glow green. Nudge them off and hear the rub. */
export function ChordTonesDemo() {
  const [key, setKey] = useState<KeyName>('C')
  const [nudged, setNudged] = useState(false)
  const player = useBackingPlayer()
  const phrase = phraseOf(nudged)
  const melody = realizePhrase(phrase, key)
  const chords = frameChords(key)
  const timed = layout(melody)

  const notes = timed.map((t, i) => {
    const onBeatOne = t.startBeat % 4 === 0
    const fits = isChordTone(t.event.pitches[0], chords[Math.floor(t.startBeat / 4)])
    return {
      ...t.event,
      state: player.activeNote === i ? ('active' as const) : onBeatOne ? (fits ? ('correct' as const) : ('wrong' as const)) : undefined,
      label: onBeatOne ? (fits ? 'chord' : 'clash') : undefined,
    }
  })
  const play = (m = melody, k = key) => player.play(m, frameChords(k), { bpm: 100 })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <KeyPicker keys={COMPOSE_KEYS} value={key} onChange={(k) => { setKey(k); play(realizePhrase(phrase, k), k) }} />
        {player.playing
          ? <Button variant="primary" onClick={player.stop}><StopIcon /> Stop</Button>
          : <Button variant="primary" onClick={() => play()}><PlayIcon /> Play with chords</Button>}
        <Toggle checked={nudged} onChange={(v) => { setNudged(v); play(realizePhrase(phraseOf(v), key)) }} label="Nudge beat 1 up a step" />
      </div>
      <Paper>
        <Staff clef="treble" keySig={key} timeSig={[4, 4]} notes={notes} slotSpaces={3.4}
          chordLabels={barLabels(chords)} activeBar={player.activeBar}
          ariaLabel="Melody with chord names above each bar" />
      </Paper>
      <p className="text-sm text-soft">
        Green notes land on beat 1 and belong to the chord above them. The notes in between are passing notes: they connect one chord note to the next.
        {nudged && ' Now every bar starts one step off its chord. Hear how each bar begins with a rub?'}
      </p>
      <Piano from={48} to={84} highlights={chordHighlights(player.activeBar !== null ? chords[player.activeBar] : undefined)} />
    </div>
  )
}
