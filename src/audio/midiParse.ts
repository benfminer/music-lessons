// Pure MIDI byte parsing, kept separate so it can be unit tested without a browser.

export type MidiEvent =
  | { type: 'on'; note: number; velocity: number; channel: number }
  | { type: 'off'; note: number; channel: number }
  | { type: 'sustain'; down: boolean }

/** Turn raw MIDI bytes into note / sustain events. */
export function parseMidi(data: Uint8Array): MidiEvent | null {
  const [statusByte, d1, d2] = data
  const cmd = statusByte & 0xf0
  const channel = statusByte & 0x0f
  if (cmd === 0x90 && d2 > 0) return { type: 'on', note: d1, velocity: d2 / 127, channel }
  if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) return { type: 'off', note: d1, channel }
  if (cmd === 0xb0 && d1 === 64) return { type: 'sustain', down: d2 >= 64 }
  return null
}

