import type { ExerciseSpec } from '../exercises/types'
import { COMPOSE_KEYS } from '../theory/harmony'
import { DRILLED_KEYS } from '../theory/keys'
import type { World } from './types'

const times = (n: number, spec: ExerciseSpec): ExerciseSpec[] => Array.from({ length: n }, () => spec)
/** interleave several runs so a mixed review doesn't come in blocks */
const mix = (...runs: ExerciseSpec[][]): ExerciseSpec[] => {
  const out: ExerciseSpec[] = []
  const max = Math.max(...runs.map((r) => r.length))
  for (let i = 0; i < max; i++) runs.forEach((r) => r[i] && out.push(r[i]))
  return out
}

const TREBLE_LINES = ['E4', 'G4', 'B4', 'D5', 'F5']
const TREBLE_SPACES = ['F4', 'A4', 'C5', 'E5']
const TREBLE_ALL = ['C4', 'D4', ...TREBLE_LINES, ...TREBLE_SPACES, 'G5', 'A5']
const BASS_LINES = ['G2', 'B2', 'D3', 'F3', 'A3']
const BASS_SPACES = ['A2', 'C3', 'E3', 'G3']
const BASS_ALL = [...BASS_LINES, ...BASS_SPACES, 'B3', 'C4']
const RHYTHMS = ['q q q q', 'h h', 'q q h', 'h q q', 'w', 'q rq q q', '8 8 q q q', 'q 8 8 h', 'h. q', 'q q 8 8 q']

export const WORLDS: World[] = [
  {
    id: 'treble',
    title: 'Treble Clef',
    subtitle: 'Read the notes your right hand plays',
    levels: [
      {
        id: 'treble-lines',
        title: 'The five lines',
        blurb: 'E, G, B, D, F: the notes that sit on the lines.',
        minutes: 4,
        steps: [
          {
            kind: 'reveal',
            title: 'Meet the line notes',
            text: 'Each line of the treble staff is a note. Watch where each one lands, hear it, then play it yourself.',
            clef: 'treble',
            notes: [
              { pitch: 'E4', say: 'E sits on the bottom line.' },
              { pitch: 'G4', say: 'G is the 2nd line. The treble clef is a fancy G: its curl wraps around this line.' },
              { pitch: 'B4', say: 'B is the middle line.' },
              { pitch: 'D5', say: 'D is the 4th line.' },
              { pitch: 'F5', say: 'F is the top line. Bottom to top: Every Good Boy Does Fine.' },
            ],
          },
          { kind: 'practice', title: 'Name the line notes', slots: times(6, { type: 'noteName', clef: 'treble', pool: TREBLE_LINES }) },
          { kind: 'practice', title: 'Find them on the piano', slots: times(4, { type: 'findKey', clef: 'treble', pool: TREBLE_LINES }) },
        ],
      },
      {
        id: 'treble-spaces',
        title: 'The four spaces',
        blurb: 'F, A, C, E: the spaces spell FACE.',
        minutes: 4,
        steps: [
          {
            kind: 'reveal',
            title: 'Meet the space notes',
            text: 'Notes can also sit in the spaces between lines. Bottom to top they spell a word.',
            clef: 'treble',
            notes: [
              { pitch: 'F4', say: 'F is the first space, between the bottom two lines.' },
              { pitch: 'A4', say: 'A is the 2nd space.' },
              { pitch: 'C5', say: 'C is the 3rd space. This C is one octave above middle C.' },
              { pitch: 'E5', say: 'E is the top space. Bottom to top: F A C E.' },
            ],
          },
          { kind: 'practice', title: 'Name the space notes', slots: times(6, { type: 'noteName', clef: 'treble', pool: TREBLE_SPACES }) },
          { kind: 'practice', title: 'Place them on the staff', slots: times(4, { type: 'placeNote', clef: 'treble', pool: TREBLE_SPACES }) },
        ],
      },
      {
        id: 'treble-ledger',
        title: 'Middle C and beyond',
        blurb: 'Ledger lines let notes go past the staff.',
        minutes: 5,
        steps: [
          {
            kind: 'reveal',
            title: 'Off the edge of the staff',
            text: 'When notes go higher or lower than the staff, short ledger lines extend it. The letters keep going in order.',
            clef: 'treble',
            notes: [
              { pitch: 'C4', say: 'Middle C sits on one short ledger line below the staff. It is the C nearest the middle of a piano.' },
              { pitch: 'D4', say: 'D hangs just under the bottom line, in the space below the staff.' },
              { pitch: 'G5', say: 'G sits in the space just above the top line.' },
              { pitch: 'A5', say: 'A sits on the first ledger line above the staff.' },
            ],
          },
          { kind: 'demo', title: 'The whole treble map', text: 'Every note from middle C up to high A. Click any note to hear it and find its key.', demo: 'trebleMap', tries: ['Click middle C, then walk up one note at a time.', 'Turn names off and test yourself.'] },
          { kind: 'practice', title: 'Mixed practice', slots: mix(times(5, { type: 'noteName', clef: 'treble', pool: TREBLE_ALL }), times(3, { type: 'placeNote', clef: 'treble', pool: ['C4', 'D4', 'G5', 'A5', 'B4'] })) },
        ],
      },
      {
        id: 'treble-check',
        title: 'Treble checkpoint',
        blurb: 'Read, play and write every treble note.',
        minutes: 5,
        checkpoint: true,
        steps: [
          {
            kind: 'practice',
            title: 'Checkpoint',
            slots: mix(times(5, { type: 'noteName', clef: 'treble', pool: TREBLE_ALL }), times(4, { type: 'findKey', clef: 'treble', pool: TREBLE_ALL }), times(3, { type: 'placeNote', clef: 'treble', pool: TREBLE_ALL })),
          },
        ],
      },
    ],
  },
  {
    id: 'rhythm',
    title: 'Rhythm',
    subtitle: 'Beats, note lengths and keeping time',
    levels: [
      {
        id: 'rhythm-beat',
        title: 'Feel the beat',
        blurb: 'Tempo, beats and tapping in time.',
        minutes: 4,
        steps: [
          { kind: 'demo', title: 'The beat', text: 'Music sits on a steady pulse called the beat. Tempo is how fast it goes, in beats per minute.', demo: 'beat', tries: ['Press play and count along: 1, 2, 3, 4.', 'Drag the tempo slower and faster.', 'Tap your own steady beat on the pad and see your tempo.'] },
          { kind: 'practice', title: 'Tap along', slots: [{ type: 'tap', patterns: ['q q q q'], bpm: 80 }, { type: 'tap', patterns: ['h h'], bpm: 80 }, { type: 'tap', patterns: ['q q h', 'h q q'], bpm: 80 }] },
        ],
      },
      {
        id: 'rhythm-values',
        title: 'How long is a note?',
        blurb: 'Whole, half, quarter and eighth notes.',
        minutes: 4,
        steps: [
          { kind: 'demo', title: 'Note values', text: 'The shape of a note tells you how long to hold it. Each row below fills exactly one measure of 4 beats.', demo: 'noteValues', tries: ['Play each row and watch how many notes fit in the same 4 beats.', 'Slow it down if the eighths go by too fast.'] },
          { kind: 'practice', title: 'Count the beats', slots: times(6, { type: 'noteValue', pool: ['w', 'h', 'q', '8'] }) },
        ],
      },
      {
        id: 'rhythm-check',
        title: 'Rhythm checkpoint',
        blurb: 'Hear rhythms, then tap them yourself.',
        minutes: 5,
        checkpoint: true,
        steps: [
          { kind: 'practice', title: 'Which rhythm?', slots: times(4, { type: 'rhythmPick', patterns: RHYTHMS }) },
          { kind: 'practice', title: 'Tap it', slots: times(3, { type: 'tap', patterns: ['q q h', 'h q q', 'q rq q q', '8 8 q q q'], bpm: 76 }) },
        ],
      },
    ],
  },
  {
    id: 'bass',
    title: 'Bass Clef',
    subtitle: 'The low notes, for your left hand',
    requires: 'treble',
    levels: [
      {
        id: 'bass-notes',
        title: 'Lines and spaces',
        blurb: 'Good Boys Do Fine Always. All Cows Eat Grass.',
        minutes: 5,
        steps: [
          {
            kind: 'reveal',
            title: 'Bass line notes',
            text: 'The bass staff uses the same lines and spaces as treble, but the notes are lower and named differently.',
            clef: 'bass',
            notes: [
              { pitch: 'G2', say: 'G is the bottom line. (Good...)' },
              { pitch: 'B2', say: 'B is the 2nd line. (Boys...)' },
              { pitch: 'D3', say: 'D is the middle line. (Do...)' },
              { pitch: 'F3', say: 'F is the 4th line. The bass clef is an F clef: its two dots surround this line.' },
              { pitch: 'A3', say: 'A is the top line. Good Boys Do Fine Always.' },
            ],
          },
          {
            kind: 'reveal',
            title: 'Bass space notes',
            text: 'Now the spaces, bottom to top.',
            clef: 'bass',
            notes: [
              { pitch: 'A2', say: 'A is the first space. (All...)' },
              { pitch: 'C3', say: 'C is the 2nd space. (Cows...)' },
              { pitch: 'E3', say: 'E is the 3rd space. (Eat...)' },
              { pitch: 'G3', say: 'G is the top space. All Cows Eat Grass.' },
            ],
          },
          { kind: 'demo', title: 'The bass map', text: 'Click any note to hear it. Middle C sits on a ledger line above the bass staff, the same key as middle C below the treble.', demo: 'bassMap' },
          { kind: 'practice', title: 'Name bass notes', slots: times(8, { type: 'noteName', clef: 'bass', pool: [...BASS_LINES, ...BASS_SPACES] }) },
        ],
      },
      {
        id: 'bass-check',
        title: 'Bass checkpoint',
        blurb: 'Read, play and write bass notes.',
        minutes: 5,
        checkpoint: true,
        steps: [
          {
            kind: 'practice',
            title: 'Checkpoint',
            slots: mix(times(5, { type: 'noteName', clef: 'bass', pool: BASS_ALL }), times(4, { type: 'findKey', clef: 'bass', pool: BASS_ALL }), times(3, { type: 'placeNote', clef: 'bass', pool: BASS_ALL })),
          },
        ],
      },
    ],
  },
  {
    id: 'scales',
    title: 'Scales and Intervals',
    subtitle: 'The distances between notes',
    requires: 'treble',
    levels: [
      {
        id: 'scales-major',
        title: 'Building a major scale',
        blurb: 'Whole steps, half steps and the major pattern.',
        minutes: 5,
        steps: [
          { kind: 'demo', title: 'Whole and half steps', text: 'A half step is the very next key, black or white. A whole step is two half steps: skip exactly one key.', demo: 'steps', tries: ['Climb from C using only whole steps. Where do you land after 3?', 'Find the two places where white keys are only a half step apart.'] },
          { kind: 'demo', title: 'The major pattern', text: 'Every major scale uses the same pattern: W W H W W W H. Try different starting notes and watch the sharps and flats appear.', demo: 'scaleTool', tries: ['Start on C: no black keys needed.', 'Start on G: one sharp appears. Which one, and why?', 'Start on F: one flat appears.'] },
          { kind: 'practice', title: 'Build major scales', slots: times(3, { type: 'buildScale', roots: ['C4', 'G4', 'F4', 'D4'], scaleType: 'major' }) },
        ],
      },
      {
        id: 'intervals',
        title: 'Intervals',
        blurb: 'Naming the distance between two notes.',
        minutes: 5,
        checkpoint: true,
        steps: [
          { kind: 'demo', title: 'Measuring distance', text: 'An interval is the distance between two notes. Its number counts letter names; its quality (major, minor, perfect) comes from the exact number of half steps.', demo: 'intervalTool', tries: ['Compare m3 and M3: one half step apart, very different moods.', 'Play P5 and P8 together. Notice how open they sound.'] },
          { kind: 'practice', title: 'Count the interval', slots: times(6, { type: 'nameInterval', roots: ['C4', 'D4', 'F4', 'G4'], intervals: ['M2', 'M3', 'P4', 'P5', 'M6', 'P8'], answer: 'number' }) },
          { kind: 'practice', title: 'Major or minor 3rd?', slots: times(4, { type: 'nameInterval', roots: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4'], intervals: ['m3', 'M3', 'P4', 'P5'], answer: 'full' }) },
        ],
      },
    ],
  },
  {
    id: 'chords',
    title: 'Chords',
    subtitle: 'Notes played together',
    requires: 'scales',
    levels: [
      {
        id: 'chords-triads',
        title: 'Major and minor triads',
        blurb: 'Stack thirds to build the two most common chords.',
        minutes: 5,
        steps: [
          { kind: 'demo', title: 'Major vs minor', text: 'A triad is three notes stacked in thirds: root, 3rd and 5th. Major and minor differ by one note.', demo: 'majorMinor', tries: ['Play both and describe the difference in one word.', 'Watch which key moves.'] },
          { kind: 'demo', title: 'Build your own', text: 'Click keys to stack notes. The app names whatever you build, and labels each note R, 3 or 5.', demo: 'chordTool', tries: ['Build C E G, then move E down to E♭.', 'Press Invert and notice the name stays the same.'] },
          { kind: 'practice', title: 'Build triads', slots: times(4, { type: 'buildChord', roots: ['C4', 'F4', 'G4', 'D4', 'A4'], qualities: ['major', 'minor'] }) },
        ],
      },
      {
        id: 'chords-ear',
        title: 'Chord checkpoint',
        blurb: 'Hear the difference, then build it.',
        minutes: 5,
        checkpoint: true,
        steps: [
          { kind: 'practice', title: 'Major or minor?', slots: times(6, { type: 'chordQuality', roots: ['C4', 'D4', 'F4', 'G4', 'A4'], qualities: ['major', 'minor'] }) },
          { kind: 'practice', title: 'Build it', slots: times(2, { type: 'buildChord', roots: ['E4', 'B♭3', 'D4', 'A4'], qualities: ['major', 'minor'] }) },
        ],
      },
    ],
  },
  {
    id: 'keys',
    title: 'Keys and the Circle of Fifths',
    subtitle: 'Why some scales need sharps and flats',
    requires: 'scales',
    levels: [
      {
        id: 'keys-why',
        title: 'Why keys exist',
        blurb: 'Start a major scale on G and it needs an F♯. Find out why.',
        minutes: 4,
        steps: [
          { kind: 'demo', title: 'The pattern decides', text: 'Every major scale uses the same step pattern: W W H W W W H. Start it on C and you only need white keys. Start it anywhere else and some black keys are the only way to keep the pattern.', demo: 'keyScale', tries: ['Pick G. Which note had to become a sharp, and where in the pattern?', 'Try D: two sharps now.', 'Try F: this time it needs a flat.'] },
          { kind: 'practice', title: 'Build them yourself', slots: [{ type: 'buildScale', roots: ['G4'], scaleType: 'major' }, { type: 'buildScale', roots: ['D4'], scaleType: 'major' }, { type: 'buildScale', roots: ['F4'], scaleType: 'major' }] },
        ],
      },
      {
        id: 'keys-signature',
        title: 'Key signatures',
        blurb: 'Write the sharps once, at the start, instead of on every note.',
        minutes: 5,
        steps: [
          { kind: 'demo', title: 'A shortcut for sharps and flats', text: 'Music in G major uses F♯ every time, so instead of marking each one, the sharp is written once after the clef. That is the key signature.', demo: 'keySignature', tries: ['Flip between the two views. The sound does not change.', 'Spot the two F♯s: the signature covers both octaves.', 'Try F major, which uses a flat.'] },
          { kind: 'practice', title: 'Play what the key says', slots: times(5, { type: 'findKey', clef: 'treble', key: 'G', pool: ['F4', 'G4', 'B4', 'D5', 'F5', 'A4'] }) },
          { kind: 'practice', title: 'Name the key', slots: times(4, { type: 'nameKey', clef: 'treble', keys: ['C', 'G', 'F'] }) },
        ],
      },
      {
        id: 'keys-sharps',
        title: 'Around the circle: sharps',
        blurb: 'Go up a 5th and gain a sharp. C, G, D, A, E.',
        minutes: 5,
        steps: [
          { kind: 'demo', title: 'The sharp side', text: 'Put all the keys in a circle. Each step clockwise goes up a 5th and adds exactly one sharp. The sharps always arrive in the same order.', demo: 'circleSharps', tries: ['Click C, then G, D, A, E. Watch one sharp join each time.', 'From D, count 5 letters up: D E F♯ G A. That lands on the next key.', 'Find the last sharp in A major. What is one half step above it?'] },
          { kind: 'practice', title: 'Which signature?', slots: times(3, { type: 'keyAccidentals', keys: ['G', 'D', 'A', 'E'] }) },
          { kind: 'practice', title: 'What comes next?', slots: times(3, { type: 'nextOnCircle', keys: ['C', 'G', 'D', 'A'], dir: 'cw' }) },
          { kind: 'practice', title: 'Name the key', slots: times(4, { type: 'nameKey', clef: 'treble', keys: ['C', 'G', 'D', 'A', 'E'] }) },
        ],
      },
      {
        id: 'keys-flats',
        title: 'Around the circle: flats',
        blurb: 'Go the other way and gain a flat. F, B♭, E♭, A♭.',
        minutes: 5,
        steps: [
          { kind: 'demo', title: 'The flat side', text: 'Counterclockwise works the same way in reverse: each step goes up a 4th and adds one flat. The flats come in the opposite order to the sharps.', demo: 'circleFlats', tries: ['Click C, then F, B♭, E♭, A♭.', 'In E♭ major, which flat is second to last?', 'Compare G (1 sharp) with F (1 flat): mirror images across the circle.'] },
          { kind: 'practice', title: 'Which signature?', slots: times(3, { type: 'keyAccidentals', keys: ['F', 'Bb', 'Eb', 'Ab'] }) },
          { kind: 'practice', title: 'What comes next?', slots: times(3, { type: 'nextOnCircle', keys: ['C', 'F', 'Bb', 'Eb'], dir: 'ccw' }) },
          { kind: 'practice', title: 'Name the key', slots: times(4, { type: 'nameKey', clef: 'treble', keys: ['F', 'Bb', 'Eb', 'Ab'] }) },
        ],
      },
      {
        id: 'keys-check',
        title: 'Circle checkpoint',
        blurb: 'All nine keys, both directions, both clefs.',
        minutes: 6,
        checkpoint: true,
        steps: [
          {
            kind: 'practice',
            title: 'Around the whole circle',
            slots: mix(
              [{ type: 'nameKey', clef: 'treble', keys: DRILLED_KEYS }, { type: 'nameKey', clef: 'bass', keys: DRILLED_KEYS }, { type: 'nameKey', clef: 'treble', keys: DRILLED_KEYS }, { type: 'nameKey', clef: 'bass', keys: DRILLED_KEYS }],
              times(3, { type: 'keyAccidentals', keys: DRILLED_KEYS }),
              [{ type: 'nextOnCircle', keys: ['C', 'G', 'D', 'A'], dir: 'cw' }, { type: 'nextOnCircle', keys: ['C', 'F', 'Bb', 'Eb'], dir: 'ccw' }],
              [{ type: 'findKey', clef: 'treble', key: 'D', pool: ['F4', 'C5', 'D5', 'F5', 'A4'] }, { type: 'findKey', clef: 'bass', key: 'F', pool: ['B2', 'F3', 'A2', 'D3', 'B3'] }, { type: 'findKey', clef: 'treble', key: 'Bb', pool: ['B4', 'E5', 'D5', 'F4', 'E4'] }],
            ),
          },
        ],
      },
    ],
  },
  {
    id: 'compose',
    title: 'Composing with Melody and Chords',
    subtitle: 'Write your own tune over real chords',
    requires: 'keys',
    levels: [
      {
        id: 'compose-chords',
        title: 'Chords that live in a key',
        blurb: 'Stack every other scale note and you get seven chords. Three of them do most of the work.',
        minutes: 5,
        steps: [
          { kind: 'demo', title: 'Seven chords from one scale', text: 'Start on any note of the scale, skip one, take one, skip one, take one. That gives a chord built only from notes in the key. Number them I to VII and you can talk about chords in any key at once.', demo: 'keyChords', tries: ['Click through I to vii°. Which ones sound bright, which sound darker?', 'Switch to G. The numerals stay put while the letter names change.', 'Find the three major chords. They are I, IV and V in every major key.'] },
          { kind: 'practice', title: 'Name the numeral', slots: times(6, { type: 'nameNumeral', keys: COMPOSE_KEYS, numerals: ['I', 'IV', 'V', 'vi', 'ii'] }) },
          { kind: 'practice', title: 'Build the home team', slots: [{ type: 'buildChord', roots: ['C4', 'F4', 'G4'], qualities: ['major'] }, { type: 'buildChord', roots: ['G4', 'C4', 'D4'], qualities: ['major'] }] },
        ],
      },
      {
        id: 'compose-progressions',
        title: 'Progressions and endings',
        blurb: 'Chords in a row tell a little story. How it ends decides whether it sounds finished.',
        minutes: 5,
        steps: [
          { kind: 'demo', title: 'Leave home, come back', text: 'A progression is a row of chords. Songs leave I, wander, build tension on V, and come home to I. Stop on V instead and it sounds like a question.', demo: 'progression', tries: ['Play I–IV–V–I, then change the last chord to V. What changed?', 'Turn on Loop and play I–V–vi–IV. Recognize it?', 'Swap the IV in the classic for ii. Still works?'] },
          { kind: 'practice', title: 'Finished or a question?', slots: times(6, { type: 'cadenceEar', keys: COMPOSE_KEYS, endings: [['I', 'IV', 'V', 'I'], ['I', 'vi', 'IV', 'V'], ['I', 'IV', 'I', 'V'], ['vi', 'IV', 'V', 'I'], ['I', 'ii', 'V', 'I'], ['I', 'V', 'IV', 'V']] }) },
        ],
      },
      {
        id: 'compose-melody',
        title: 'Melody over chords',
        blurb: 'Land on a chord note on beat 1, and use the notes in between to get there.',
        minutes: 5,
        steps: [
          { kind: 'demo', title: 'Chord notes on the strong beat', text: 'Beat 1 is the strongest beat in the bar. When the melody note there belongs to the chord, melody and chords sound locked together. The notes between are passing notes, and they can be anything in the key.', demo: 'chordTones', tries: ['Play it. Every green note is in the chord above it.', 'Turn on the nudge and play again. Every bar now starts with a rub.', 'Try it in F. Same shape, same green notes.'] },
          { kind: 'practice', title: 'Pick the beat-1 note', slots: times(6, { type: 'fitNote', keys: COMPOSE_KEYS, numerals: ['I', 'IV', 'V', 'vi'] }) },
        ],
      },
      {
        id: 'compose-phrases',
        title: 'Question and answer',
        blurb: 'Most tunes come in pairs: a phrase that asks, and one that answers.',
        minutes: 5,
        steps: [
          { kind: 'demo', title: 'Ask, then answer', text: 'The first four bars end on V with the melody on a V-chord note, so they sound open. The next four start the same way, then end on I with the melody on the home note. That is a complete musical sentence.', demo: 'questionAnswer', tries: ['Play the question on its own. Does it feel finished?', 'Play both. Where does the answer copy the question?', 'Change the answer’s last note and listen to the ending fall apart.'] },
          { kind: 'practice', title: 'Finish the answer', slots: times(4, { type: 'endPhrase', keys: COMPOSE_KEYS }) },
        ],
      },
      {
        id: 'compose-write',
        title: 'Write your own',
        blurb: 'Eight bars over real chords, with a teacher looking over your shoulder.',
        minutes: 10,
        steps: [
          {
            kind: 'compose',
            title: 'Your first piece',
            text: 'Pick a key and a set of chords, then write 8 bars. Aim for a chord note on each beat 1, mostly steps, bar 4 resting on the V chord, and bar 8 landing on the home note. Get feedback whenever you like. It is advice, not a grade.',
            keys: COMPOSE_KEYS,
          },
        ],
      },
    ],
  },
]

export const ALL_LEVELS = WORLDS.flatMap((w) => w.levels.map((l) => ({ ...l, worldId: w.id })))
export const findLevel = (id: string) => ALL_LEVELS.find((l) => l.id === id)
