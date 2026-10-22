import { useEffect } from 'react'
import { ACHIEVEMENTS, useStore } from '../state/store'
import { StarIcon } from './ui/icons'

/** Achievement notifications: one at a time, quietly, bottom corner. */
export function Toasts() {
  const toast = useStore((s) => s.toast)
  const pop = useStore((s) => s.popToast)
  const id = toast[0]
  useEffect(() => {
    if (!id) return
    const t = setTimeout(pop, 4200)
    return () => clearTimeout(t)
  }, [id, pop])
  if (!id) return null
  const a = ACHIEVEMENTS[id]
  return (
    <div role="status" key={id} className="fixed bottom-5 right-5 z-50 flex max-w-xs items-center gap-3 rounded-2xl border border-accent/40 bg-panel p-3 pr-4 shadow-2xl animate-fade-up">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent"><StarIcon className="h-5 w-5" /></span>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-ink">Achievement</p>
        <p className="font-semibold">{a?.title ?? id}</p>
        <p className="text-xs text-soft">{a?.desc}</p>
      </div>
      <button type="button" onClick={pop} aria-label="Dismiss" className="ml-1 self-start text-soft hover:text-text">×</button>
    </div>
  )
}
