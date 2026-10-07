import type { ButtonHTMLAttributes } from 'react'

/** 선택형 칩 (감정카드·선호 활동·필요한 것 등) */
export default function Chip({ on, className = '', ...rest }: { on: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={`rounded-pill border px-4 py-2 text-sm ${
        on ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface'
      } ${className}`}
      {...rest}
    />
  )
}
