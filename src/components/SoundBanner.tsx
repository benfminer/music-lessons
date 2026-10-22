import { useEffect, useState } from 'react'
import { ensureAudio, getAudioStatus, onAudioStatus, type AudioStatus } from '../audio/engine'

/**
 * Browsers only allow sound after the first click. The first click anywhere unlocks it;
 * this banner explains that, and shows while the piano samples load.
 */
export function SoundBanner() {
  const [status, setStatus] = useState<AudioStatus>(getAudioStatus())
  useEffect(() => onAudioStatus(setStatus), [])
  useEffect(() => {
    const unlock = () => void ensureAudio()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])
  if (status === 'ready') return null
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-40 rounded-full bg-text px-4 py-2 text-sm font-semibold text-bg shadow-xl animate-fade-up">
      {status === 'loading' ? 'Loading piano sounds…' : 'Click anywhere to turn on sound'}
    </div>
  )
}
