export interface HintLadderProps {
  hints: string[]
  level: number
  onMore: () => void
  disabled?: boolean
}

/** Progressive hints: each press reveals a little more. Using hints never blocks you, it just doesn't count as a clean answer. */
export function HintLadder({ hints, level, onMore, disabled }: HintLadderProps) {
  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      {hints.slice(0, level).map((h, i) => (
        <div key={i} className="flex items-start gap-3 rounded-xl border border-hint/30 bg-hint/10 px-3 py-2 text-sm animate-fade-up">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-hint text-[11px] font-bold text-white">{i + 1}</span>
          <span>{h}</span>
        </div>
      ))}
      {level < hints.length && !disabled && (
        <button type="button" onClick={onMore} className="self-start rounded-lg px-2 py-1 text-sm font-semibold text-hint hover:bg-hint/10">
          {level === 0 ? 'Need a hint?' : level === hints.length - 1 ? 'Show me the answer' : 'Another hint'} <span className="text-soft">({level}/{hints.length})</span>
        </button>
      )}
    </div>
  )
}
