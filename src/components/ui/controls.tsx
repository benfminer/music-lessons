import type { ButtonHTMLAttributes, ReactNode } from 'react'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'paper'
  size?: 'sm' | 'md' | 'lg'
}

// Rivian-style pills: black for the main action, soft gray for everything else.
const VARIANTS = {
  primary: 'bg-text text-bg hover:bg-[#333]',
  secondary: 'bg-panel text-text hover:bg-panel-2',
  ghost: 'text-soft hover:text-text hover:bg-panel',
  paper: 'bg-white text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)] hover:bg-panel-2',
}
const SIZES = { sm: 'h-8 px-3.5 text-[13px]', md: 'h-10 px-5 text-sm', lg: 'h-12 px-7 text-[15px]' }

export function Button({ variant = 'secondary', size = 'md', className = '', ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition duration-200 active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...rest}
    />
  )
}

export interface SegmentedProps<T extends string> {
  value: T
  options: { value: T; label: ReactNode; title?: string }[]
  onChange: (v: T) => void
  label: string
  size?: 'sm' | 'md'
}

export function Segmented<T extends string>({ value, options, onChange, label, size = 'md' }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full bg-panel p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={`rounded-full font-semibold transition duration-200 ${size === 'sm' ? 'h-7 px-3 text-xs' : 'h-8 px-3.5 text-sm'} ${
            value === o.value ? 'bg-white text-text shadow-[0_1px_3px_rgba(0,0,0,0.12)]' : 'text-soft hover:text-text'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export interface ToggleProps {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}

export function Toggle({ checked, onChange, label }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2 text-sm text-soft hover:text-text"
    >
      <span className={`relative h-5 w-9 rounded-full transition duration-200 ${checked ? 'bg-text' : 'bg-panel-2'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all duration-200 ${checked ? 'left-[18px]' : 'left-0.5'}`} />
      </span>
      {label}
    </button>
  )
}

export interface SliderProps {
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  label: string
  format?: (v: number) => string
}

export function Slider({ value, min, max, step = 1, onChange, label, format }: SliderProps) {
  return (
    <label className="flex items-center gap-3 text-sm text-soft">
      <span className="whitespace-nowrap">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-28 accent-[var(--color-text)]"
        aria-label={label}
      />
      <span className="w-16 tabular-nums text-text">{format ? format(value) : value}</span>
    </label>
  )
}

export interface PaperProps {
  children: ReactNode
  className?: string
}

/** The soft surface that holds staves. */
export function Paper({ children, className = '' }: PaperProps) {
  return (
    <div className={`rounded-[28px] bg-paper px-3 py-2 text-ink sm:px-8 ${className}`}>
      {children}
    </div>
  )
}
