import { useCallback, useEffect, useRef, useState } from 'react'
import { playSequence, stopAll, type SequenceOptions } from './engine'

/** React wrapper around sequenced playback: tracks which step and beat are sounding. */
export function usePlayer() {
  const [playing, setPlaying] = useState(false)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [beat, setBeat] = useState<number | null>(null)
  const mine = useRef(false)

  const stop = useCallback(() => {
    if (mine.current) stopAll()
    mine.current = false
    setPlaying(false)
    setActiveIndex(null)
    setBeat(null)
  }, [])

  const play = useCallback(
    async (opts: Omit<SequenceOptions, 'onStep' | 'onBeat' | 'onDone'> & Partial<Pick<SequenceOptions, 'onStep' | 'onBeat' | 'onDone'>>) => {
      mine.current = true
      setPlaying(true)
      setActiveIndex(null)
      const res = await playSequence({
        ...opts,
        onStep: (i) => {
          setActiveIndex(i)
          opts.onStep?.(i)
        },
        onBeat: (b) => {
          setBeat(b)
          opts.onBeat?.(b)
        },
        onDone: () => {
          mine.current = false
          setPlaying(false)
          setActiveIndex(null)
          setBeat(null)
          opts.onDone?.()
        },
      })
      return res
    },
    [],
  )

  // stop anything we started when the component goes away
  useEffect(() => () => void (mine.current && stopAll()), [])

  return { playing, activeIndex, beat, play, stop }
}
