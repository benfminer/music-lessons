// Small inline icons, so we ship no icon library.
interface IconProps {
  className?: string
}

const base = 'h-4 w-4 shrink-0'

export const PlayIcon = ({ className = base }: IconProps) => (
  <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden>
    <path d="M4 2.5v11l9-5.5z" />
  </svg>
)
export const StopIcon = ({ className = base }: IconProps) => (
  <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden>
    <rect x="3.5" y="3.5" width="9" height="9" rx="1.5" />
  </svg>
)
export const LoopIcon = ({ className = base }: IconProps) => (
  <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
    <path d="M3 7V6a2 2 0 0 1 2-2h7l-2-2M13 9v1a2 2 0 0 1-2 2H4l2 2" />
  </svg>
)
export const UndoIcon = ({ className = base }: IconProps) => (
  <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
    <path d="M5 3 2 6l3 3M2 6h8a4 4 0 0 1 0 8H7" />
  </svg>
)
export const TrashIcon = ({ className = base }: IconProps) => (
  <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
    <path d="M3 4h10M6 4V2.5h4V4M4.5 4l.7 9.5h5.6l.7-9.5" />
  </svg>
)
export const SpeakerIcon = ({ className = base }: IconProps) => (
  <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
    <path d="M2.5 6h2.5l3.5-3v10L5 10H2.5zM11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.5a6 6 0 0 1 0 9" />
  </svg>
)
export const StarIcon = ({ className = base, filled = true }: IconProps & { filled?: boolean }) => (
  <svg viewBox="0 0 16 16" className={className} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.2" aria-hidden>
    <path d="m8 1.5 2 4.2 4.6.6-3.4 3.2.9 4.6L8 11.8l-4.1 2.3.9-4.6-3.4-3.2 4.6-.6z" />
  </svg>
)
export const LockIcon = ({ className = base }: IconProps) => (
  <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
    <rect x="3" y="7" width="10" height="7" rx="1.5" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </svg>
)
export const FlameIcon = ({ className = base }: IconProps) => (
  <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden>
    <path d="M8 1c.5 2.5 4 4 4 8a4 4 0 0 1-8 0c0-2 1-3 2-4 0 1.5.7 2.3 1.5 2.5C7 5.5 7.5 3 8 1z" />
  </svg>
)
export const CheckIcon = ({ className = base }: IconProps) => (
  <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    <path d="m3 8.5 3 3 7-7" />
  </svg>
)
export const ArrowIcon = ({ className = base }: IconProps) => (
  <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
)
