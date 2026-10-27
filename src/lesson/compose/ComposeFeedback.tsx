import type { Comment } from '../../theory/composeCheck'
import { CheckIcon } from '../../components/ui/icons'

export interface ComposeFeedbackProps {
  comments: Comment[]
}

/** Teacher-style notes on the melody: what is working, then things to try. Never a score. */
export function ComposeFeedback({ comments }: ComposeFeedbackProps) {
  const good = comments.filter((c) => c.kind === 'good')
  const tips = comments.filter((c) => c.kind === 'tip')
  return (
    <div className="grid gap-3 md:grid-cols-2 animate-fade-up" aria-live="polite" data-testid="compose-feedback">
      <section className="rounded-2xl bg-good/10 p-4">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-good">What’s working</h3>
        {good.length ? (
          <ul className="flex flex-col gap-1.5 text-sm">
            {good.map((c) => (
              <li key={c.check} className="flex gap-2" data-check={c.check}><CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-good" />{c.text}</li>
            ))}
          </ul>
        ) : <p className="text-sm text-soft">Keep writing. Comments show up as the tune takes shape.</p>}
      </section>
      <section className="rounded-2xl bg-hint/10 p-4">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-hint">Things to try</h3>
        {tips.length ? (
          <ul className="flex flex-col gap-1.5 text-sm">
            {tips.map((c) => (
              <li key={c.check} className="flex gap-2" data-check={c.check}><span className="text-hint">›</span>{c.text}</li>
            ))}
          </ul>
        ) : <p className="text-sm text-soft">Nothing to change. This is a finished piece.</p>}
      </section>
    </div>
  )
}
