import type { ReactNode } from 'react'
import { Paper } from '../components/ui/controls'

export interface InstrumentLayoutProps {
  /** controls above the staff */
  top?: ReactNode
  staff: ReactNode
  /** info shown under the staff on the paper (names, explanations) */
  caption?: ReactNode
  piano: ReactNode
  bottom?: ReactNode
}

/** Staff and keyboard are always the centerpiece; controls sit right next to what they change. */
export function InstrumentLayout({ top, staff, caption, piano, bottom }: InstrumentLayoutProps) {
  return (
    <div className="flex flex-col gap-4">
      {top && <div className="flex flex-wrap items-center gap-3">{top}</div>}
      <Paper>
        {staff}
        {caption && <div className="border-t border-ink/10 px-1 py-3 text-sm text-ink-soft">{caption}</div>}
      </Paper>
      {piano}
      {bottom && <div className="flex flex-wrap items-center gap-3">{bottom}</div>}
    </div>
  )
}
