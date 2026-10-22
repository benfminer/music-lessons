import { useCallback, useEffect, useRef, useState } from 'react'
import { gradeTaps, layout, type NoteEvent, type TapGrade } from '../theory/rhythm'
import { transportSeconds } from './engine'
import { onMidiEvent } from './midi'
import { usePlayer } from './usePlayer'

interface TapResult extends TapGrade {
  expected: number[]
}

/**
 * Plays a rhythm with a one-measure count-in and records taps (space bar, or the tap pad)
 * on the same clock as the audio, then grades each note's timing.
 */
export function useTapAlong() {
  const player = usePlayer()
  const [result, setResult] = useState<TapResult | null>(null)
  const [tapCount, setTapCount] = useState(0)
  const taps = useRef<number[]>([])
  const expected = useRef<number[]>([])
  const listening = useRef(false)

  const tap = useCallback(() => {
    if (!listening.current) return
    taps.current.push(transportSeconds())
    setTapCount(taps.current.length)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && listening.current) {
        e.preventDefault()
        if (!e.repeat) tap()
      }
    }
    window.addEventListener('keydown', onKey)
    // any key or drum pad on a USB keyboard also counts as a tap
    const offMidi = onMidiEvent((e) => e.type === 'on' && tap())
    return () => {
      window.removeEventListener('keydown', onKey)
      offMidi()
    }
  }, [tap])

  const start = useCallback(
    async (events: NoteEvent[], bpm: number, beatsPerMeasure = 4, soundNotes = true) => {
      setResult(null)
      taps.current = []
      setTapCount(0)
      const spb = 60 / bpm
      const lead = beatsPerMeasure * spb
      const timed = layout(events)
      expected.current = timed.filter((t) => t.event.pitches.length).map((t) => lead + t.startBeat * spb)
      listening.current = true
      await player.play({
        items: timed.map((t) => ({ pitches: soundNotes ? t.event.pitches : [], beat: t.startBeat, length: t.lengthBeats })),
        bpm,
        click: true,
        beatsPerMeasure,
        countIn: 1,
        tailBeats: 1,
        onDone: () => {
          listening.current = false
          setResult({ ...gradeTaps(expected.current, taps.current), expected: expected.current })
        },
      })
    },
    [player],
  )

  const stop = useCallback(() => {
    listening.current = false
    player.stop()
  }, [player])

  return { ...player, start, stop, tap, result, tapCount, reset: () => setResult(null) }
}
