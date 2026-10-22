import { fromMidi } from '../theory/pitch'
import { attack, release, setSustain } from './engine'
import { parseMidi, type MidiEvent } from './midiParse'

export { parseMidi, type MidiEvent }

// USB MIDI keyboards (like the Akai MPK mini) through the Web MIDI API.
// Works in Chrome, Arc and Edge. Safari does not support Web MIDI.

export type MidiStatus =
  | { kind: 'unsupported' }
  | { kind: 'idle' }
  | { kind: 'denied' }
  | { kind: 'no-device' }
  | { kind: 'connected'; names: string[] }

type Listener = (e: MidiEvent) => void

/** Something on screen that wants the keyboard's notes (normally the visible piano). */
export interface MidiTarget {
  down: (note: number, velocity: number) => void
  up: (note: number) => void
}

let status: MidiStatus = typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator ? { kind: 'idle' } : { kind: 'unsupported' }
let access: MIDIAccess | null = null
const statusListeners = new Set<(s: MidiStatus) => void>()
const eventListeners = new Set<Listener>()

function setStatus(s: MidiStatus) {
  status = s
  statusListeners.forEach((l) => l(s))
}

export const getMidiStatus = () => status

export function onMidiStatus(fn: (s: MidiStatus) => void) {
  statusListeners.add(fn)
  return () => void statusListeners.delete(fn)
}

export function onMidiEvent(fn: Listener) {
  eventListeners.add(fn)
  return () => void eventListeners.delete(fn)
}

// The most recently claimed target gets the notes, so two pianos on screen never double the sound.
const targets: MidiTarget[] = []

export function claimMidi(t: MidiTarget) {
  targets.push(t)
  return () => {
    const i = targets.indexOf(t)
    if (i >= 0) targets.splice(i, 1)
  }
}

/** Drum pads send on MIDI channel 10 (index 9) on the MPK mini, while the keys use channel 1. */
export const isPad = (e: MidiEvent) => e.type !== 'sustain' && e.channel === 9

/**
 * Route one MIDI event: sustain to the engine, notes to the active piano (or straight to sound).
 * Pad hits never play or answer as piano notes; listeners use them for taps and "next".
 */
export function dispatchMidi(e: MidiEvent) {
  if (e.type === 'sustain') setSustain(e.down)
  else if (!isPad(e)) {
    const t = targets[targets.length - 1]
    if (e.type === 'on') {
      if (t) t.down(e.note, e.velocity)
      else attack(fromMidi(e.note), e.velocity)
    } else if (t) t.up(e.note)
    else release(fromMidi(e.note))
  }
  eventListeners.forEach((l) => l(e))
}

function handle(msg: MIDIMessageEvent) {
  if (!msg.data) return
  const e = parseMidi(msg.data)
  if (e) dispatchMidi(e)
}

function refresh() {
  if (!access) return
  const names: string[] = []
  access.inputs.forEach((input) => {
    if (input.state !== 'connected') return
    input.onmidimessage = handle
    names.push(input.name ?? 'MIDI keyboard')
  })
  setStatus(names.length ? { kind: 'connected', names } : { kind: 'no-device' })
}

/** Ask the browser for MIDI access. Chrome shows a one-time permission prompt. */
export async function connectMidi(): Promise<MidiStatus> {
  if (status.kind === 'unsupported') return status
  try {
    access = await navigator.requestMIDIAccess()
    access.onstatechange = refresh
    refresh()
  } catch {
    setStatus({ kind: 'denied' })
  }
  return status
}

/** Reconnect silently if permission was granted in an earlier visit. */
export async function autoConnectMidi() {
  if (status.kind === 'unsupported') return
  try {
    const perm = await navigator.permissions.query({ name: 'midi' as PermissionName })
    if (perm.state === 'granted') await connectMidi()
  } catch {
    // permissions API may not know "midi"; stay idle until the user clicks connect
  }
}
