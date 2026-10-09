import type { ButtonHTMLAttributes } from 'react'
import Scribble from './Scribble'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected: boolean
}

/** 여러 개 고르는 낱말. 고르면 펜으로 동그라미 */
export default function Chip({ selected, className = '', children, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`relative min-h-11 px-3 py-1.5 text-[20px] transition ${selected ? 'font-bold text-text' : 'text-muted'} ${className}`}
      {...rest}
    >
      {selected && <Scribble className="-inset-x-1 -inset-y-0.5 h-[calc(100%+4px)] w-[calc(100%+8px)] text-primary" />}
      {children}
    </button>
  )
}
