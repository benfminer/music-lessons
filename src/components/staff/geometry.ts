// Staff geometry in SVG units. S = one staff space.
// Bravura (SMuFL) is designed so that 1em = 4 staff spaces.
export const S = 10
export const FONT = 4 * S
export const TOP = 5.5 * S
export const H = TOP + 4 * S + 5.5 * S
export const MIN_POS = -7
export const MAX_POS = 15

/** y coordinate of a staff position (0 = bottom line, 8 = top line). */
export const yOf = (pos: number) => TOP + ((8 - pos) * S) / 2

export const HEAD_W = { whole: 1.69 * S, other: 1.18 * S }

// SMuFL code points
export const GLYPH = {
  gClef: '',
  fClef: '',
  whole: '',
  half: '',
  black: '',
  flag8Up: '',
  flag8Down: '',
  flag16Up: '',
  flag16Down: '',
  dot: '',
  rest: { w: '', h: '', q: '', '8': '', '16': '' } as Record<string, string>,
  acc: { '-2': '', '-1': '', '0': '', '1': '', '2': '' } as Record<string, string>,
  digit: (n: number) =>
    String(n)
      .split('')
      .map((d) => String.fromCharCode(0xe080 + Number(d)))
      .join(''),
}
