import * as Tone from 'tone'
import { asciiName, fromMidi, toMidi, type Pitch } from '../theory/pitch'

// Salamander Grand Piano, sampled every minor third. Tone.Sampler pitch-shifts in between.
const urls: Record<string, string> = {}
for (let o = 1; o <= 7; o++) {
  for (const [name, file] of [['C', 'C'], ['D#', 'Ds'], ['F#', 'Fs'], ['A', 'A']]) {
    urls[`${name}${o}`] = `${file}${o}.mp3`
  }
}

let sampler: Tone.Sampler | null = null
let click: Tone.Synth | null = null
let loadPromise: Promise<void> | null = null
const listeners = new Set<(s: AudioStatus) => void>()

export type AudioStatus = 'idle' | 'loading' | 'ready' | 'locked'
let status: AudioStatus = 'idle'
function setStatus(s: AudioStatus) {
  status = s
  listeners.forEach((l) => l(s))
}
export const getAudioStatus = () => status
export function onAudioStatus(fn: (s: AudioStatus) => void) {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

/** Event log, read by the automated interaction tests to confirm real playback happened. */
type LogEntry = { kind: 'note' | 'chord' | 'click' | 'step'; notes?: string[]; at: number; index?: number }
declare global {
  interface Window {
    __audioLog: LogEntry[]
  }
}
window.__audioLog = []
const log = (e: Omit<LogEntry, 'at'>) => {
  window.__audioLog.push({ ...e, at: performance.now() })
  if (window.__audioLog.length > 500) window.__audioLog.shift()
}

export function preloadSamples(): Promise<void> {
  if (loadPromise) return loadPromise
  setStatus('loading')
  loadPromise = new Promise((resolve) => {
    sampler = new Tone.Sampler({
      urls,
      baseUrl: `${import.meta.env.BASE_URL}samples/`,
      release: 1.2,
      onload: () => {
        setStatus(Tone.getContext().state === 'running' ? 'ready' : 'locked')
        resolve()
      },
    }).toDestination()
    sampler.volume.value = -4
    click = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 },
    }).toDestination()
    click.volume.value = -10
  })
  return loadPromise
}

/** Must be reached from a user gesture the first time (browser autoplay rule). */
export async function ensureAudio(): Promise<void> {
  if (Tone.getContext().state !== 'running') await Tone.start()
  await preloadSamples()
  if (status !== 'ready') setStatus('ready')
}

const noteName = (p: Pitch) => asciiName(fromMidi(toMidi(p)))

export async function playNote(p: Pitch, seconds = 1.2) {
  await ensureAudio()
  sampler!.triggerAttackRelease(noteName(p), seconds)
  log({ kind: 'note', notes: [noteName(p)] })
}

export async function playChord(ps: Pitch[], seconds = 1.8, arpeggio = 0) {
  if (!ps.length) return
  await ensureAudio()
  const now = Tone.now()
  ps.forEach((p, i) => sampler!.triggerAttackRelease(noteName(p), seconds, now + i * arpeggio))
  log({ kind: 'chord', notes: ps.map(noteName) })
}

let sustainDown = false
const sustained = new Set<string>()

/** Start a note (key held down). Velocity 0..1 sets loudness, like pressing harder. */
export async function attack(p: Pitch, velocity = 0.8) {
  await ensureAudio()
  const n = noteName(p)
  sustained.delete(n)
  sampler!.triggerAttack(n, undefined, velocity)
  log({ kind: 'note', notes: [n] })
}

/** Let go of a key. With the sustain pedal down, the note keeps ringing until the pedal lifts. */
export function release(p: Pitch) {
  const n = noteName(p)
  if (sustainDown) sustained.add(n)
  else sampler?.triggerRelease(n)
}

export function setSustain(down: boolean) {
  sustainDown = down
  if (!down) {
    sustained.forEach((n) => sampler?.triggerRelease(n))
    sustained.clear()
  }
}

// ---------- Sequenced playback (melodies, scales, rhythms) ----------

export interface SeqItem {
  pitches: Pitch[]
  /** start, in beats */
  beat: number
  /** length, in beats */
  length: number
  /** 0..1, softer for backing chords under a melody */
  velocity?: number
}

export interface SequenceOptions {
  items: SeqItem[]
  bpm: number
  /** play a metronome click on every beat */
  click?: boolean
  beatsPerMeasure?: number
  /** count-in measures of clicks before the music starts */
  countIn?: number
  loop?: boolean
  /** extra beats of clicks after the last item (for tap-along) */
  tailBeats?: number
  onStep?: (index: number) => void
  onBeat?: (beat: number) => void
  onDone?: () => void
}

let runId = 0

export function stopAll() {
  runId++
  const t = Tone.getTransport()
  t.stop()
  t.cancel()
  sampler?.releaseAll()
}

/** Transport time in seconds, used to timestamp taps against the same clock as playback. */
export const transportSeconds = () => Tone.getTransport().seconds

export async function playSequence(opts: SequenceOptions): Promise<{ startOffset: number }> {
  await ensureAudio()
  stopAll()
  const myRun = runId
  const t = Tone.getTransport()
  const spb = 60 / opts.bpm
  const bpm = opts.beatsPerMeasure ?? 4
  const lead = (opts.countIn ?? 0) * bpm
  const musicBeats = Math.max(0, ...opts.items.map((i) => i.beat + i.length))
  const totalBeats = lead + Math.ceil(musicBeats) + (opts.tailBeats ?? 0)
  const draw = Tone.getDraw()

  opts.items.forEach((item, index) => {
    t.schedule((time) => {
      if (item.pitches.length) {
        item.pitches.forEach((p) => sampler!.triggerAttackRelease(noteName(p), Math.max(0.15, item.length * spb * 0.95), time, item.velocity))
      }
      draw.schedule(() => {
        if (myRun !== runId) return
        log({ kind: 'step', index, notes: item.pitches.map(noteName) })
        opts.onStep?.(index)
      }, time)
    }, (lead + item.beat) * spb)
  })

  if (opts.click || lead > 0) {
    for (let b = 0; b < totalBeats; b++) {
      const inMusic = b >= lead
      if (!opts.click && inMusic) continue
      t.schedule((time) => {
        click!.triggerAttackRelease(b % bpm === 0 ? 'E6' : 'A5', 0.03, time)
        draw.schedule(() => {
          if (myRun !== runId) return
          log({ kind: 'click', index: b - lead })
          opts.onBeat?.(b - lead)
        }, time)
      }, b * spb)
    }
  }

  const endAt = Math.max(totalBeats, lead + musicBeats) * spb
  t.schedule((time) => {
    draw.schedule(() => {
      if (myRun !== runId) return
      if (opts.loop) {
        playSequence(opts)
      } else {
        t.stop()
        opts.onDone?.()
      }
    }, time)
  }, endAt)

  t.position = 0
  t.start('+0.05')
  return { startOffset: lead * spb }
}

// ---------- Free-running metronome ----------

export async function startMetronome(bpm: number, beatsPerMeasure: number, onBeat: (beat: number) => void) {
  await ensureAudio()
  stopAll()
  const myRun = runId
  const t = Tone.getTransport()
  let beat = 0
  t.scheduleRepeat((time) => {
    const b = beat++
    click!.triggerAttackRelease(b % beatsPerMeasure === 0 ? 'E6' : 'A5', 0.03, time)
    Tone.getDraw().schedule(() => {
      if (myRun !== runId) return
      log({ kind: 'click', index: b })
      onBeat(b % beatsPerMeasure)
    }, time)
  }, 60 / bpm)
  t.position = 0
  t.start('+0.05')
}
