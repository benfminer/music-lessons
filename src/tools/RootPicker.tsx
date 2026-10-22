import { Segmented } from '../components/ui/controls'
import { LETTERS, type Letter, type Pitch } from '../theory/pitch'

export interface RootPickerProps {
  value: Pitch
  onChange: (p: Pitch) => void
  label?: string
}

/** Pick a note name (letter + accidental), keeping the current octave. */
export function RootPicker({ value, onChange, label = 'Root' }: RootPickerProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-soft">{label}</span>
      <Segmented<Letter>
        label={`${label} note`}
        size="sm"
        value={value.letter}
        onChange={(letter) => onChange({ ...value, letter })}
        options={LETTERS.map((l) => ({ value: l, label: l }))}
      />
      <Segmented
        label={`${label} accidental`}
        size="sm"
        value={String(value.acc)}
        onChange={(a) => onChange({ ...value, acc: Number(a) })}
        options={[
          { value: '-1', label: '♭' },
          { value: '0', label: '♮' },
          { value: '1', label: '♯' },
        ]}
      />
    </div>
  )
}
