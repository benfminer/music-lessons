// Which notes a small USB keyboard can reach right now.
// The OCT -/+ buttons don't send anything the app can see, so we work it out
// from the notes you play: a note outside the current window slides it by whole octaves.

/** 25 keys = two octaves, C to C. */
export const REACH_SPAN = 24
/** The MPK mini's lowest key with no octave shift: the C below middle C. */
export const DEFAULT_LOW = 48

/** New lowest note after playing `note` on a keyboard whose lowest note was `low`. */
export function nextReachLow(low: number, note: number): number {
  if (note < low) return low - 12 * Math.ceil((low - note) / 12)
  if (note > low + REACH_SPAN) return low + 12 * Math.ceil((note - low - REACH_SPAN) / 12)
  return low
}
