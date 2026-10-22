import { Button } from '../components/ui/controls'
import { NextHint } from '../components/ui/NextHint'
import { useNextKey } from '../components/ui/useNextKey'
import { ArrowIcon, CheckIcon } from '../components/ui/icons'
import type { AnswerResult } from './types'

export interface FeedbackPanelProps {
  result: AnswerResult
  usedHints: boolean
  /** offer a similar question after a miss */
  offerRetry: boolean
  runLength: number
  onNext: () => void
  onRetry: () => void
}

export function FeedbackPanel({ result, usedHints, offerRetry, runLength, onNext, onRetry }: FeedbackPanelProps) {
  // Enter or a pad does whatever the main button does
  useNextKey(offerRetry ? onRetry : onNext)

  return (
    <div
      role="status"
      data-testid="feedback"
      data-correct={result.correct}
      className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between animate-fade-up ${
        result.correct ? 'border-good/40 bg-[#e8f4ee] shadow-[0_12px_32px_-16px_rgba(0,0,0,0.25)]' : 'border-bad/40 bg-[#fbecea] shadow-[0_12px_32px_-16px_rgba(0,0,0,0.25)]'
      }`}
    >
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full animate-pop ${result.correct ? 'bg-good text-ink' : 'bg-bad text-ink'}`}>
          {result.correct ? <CheckIcon /> : <span className="font-bold">!</span>}
        </span>
        <div>
          <p className="font-semibold">
            {result.headline}
            {result.correct && runLength >= 3 && <span className="ml-2 rounded-full bg-good/20 px-2 py-0.5 text-xs text-good">{runLength} in a row</span>}
          </p>
          <p className="mt-0.5 text-sm text-soft">{result.detail}</p>
          {result.correct && usedHints && <p className="mt-1 text-xs text-hint">Got there with hints. Next time, try it without.</p>}
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <NextHint />
        {offerRetry ? (
          <>
            <Button variant="ghost" onClick={onNext}>Skip</Button>
            <Button variant="primary" onClick={onRetry} autoFocus>Try a similar one <ArrowIcon /></Button>
          </>
        ) : (
          <Button variant="primary" onClick={onNext} autoFocus>Continue <ArrowIcon /></Button>
        )}
      </div>
    </div>
  )
}
