import type { ReactNode } from 'react'

export interface ChoicesProps<T extends string> {
  options: { value: T; label: ReactNode }[]
  correct: T
  picked: T | null
  answered: boolean
  onPick: (v: T) => void
  label: string
}

/** Answer buttons that turn green/red after answering, so the right answer is always shown. */
export function Choices<T extends string>({ options, correct, picked, answered, onPick, label }: ChoicesProps<T>) {
  return (
    <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={label}>
      {options.map((o) => {
        const state = !answered
          ? 'bg-panel border-transparent hover:bg-panel-2'
          : o.value === correct
            ? 'bg-good border-good text-white'
            : o.value === picked
              ? 'bg-bad border-bad text-white animate-shake'
              : 'bg-panel border-transparent opacity-40'
        return (
          <button key={o.value} type="button" disabled={answered} onClick={() => onPick(o.value)}
            className={`min-h-12 min-w-16 rounded-full border px-5 py-2 font-semibold transition active:scale-95 ${state}`}>
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
