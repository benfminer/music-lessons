import { useEffect, useLayoutEffect, useRef } from 'react'
import { isPad, onMidiEvent } from '../../audio/midi'

// One "go on" action at a time (the newest screen wins), fired by Enter or any MPK pad.
interface Entry {
  run: () => void
  // ignore triggers for a moment after it appears, so a tap or a held key can't skip what you just got
  armedAt: number
}

const ARM_MS = 600
const stack: Entry[] = []
let installed = false

function fire() {
  const top = stack[stack.length - 1]
  if (!top || performance.now() < top.armedAt) return false
  top.run()
  return true
}

function install() {
  if (installed) return
  installed = true
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.repeat || e.defaultPrevented) return
    const t = e.target as HTMLElement | null
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return
    if (stack.length) e.preventDefault() // don't also "click" whatever button has focus
    fire()
  })
  onMidiEvent((e) => {
    if (e.type === 'on' && isPad(e)) fire()
  })
}

/** While mounted and `action` is set, Enter or a pad hit runs it. */
export function useNextKey(action: (() => void) | null) {
  const ref = useRef(action)
  useLayoutEffect(() => {
    ref.current = action
  })
  const on = !!action
  useEffect(() => {
    if (!on) return
    install()
    const entry: Entry = { run: () => ref.current?.(), armedAt: performance.now() + ARM_MS }
    stack.push(entry)
    return () => {
      const i = stack.indexOf(entry)
      if (i >= 0) stack.splice(i, 1)
    }
  }, [on])
}
