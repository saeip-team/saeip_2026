import type { ButtonHTMLAttributes } from 'react'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected: boolean
}

/** 고르는 낱말. 늘 연한 손그림 칸(누를 수 있다는 표시), 고르면 초록 펜 칸 + 굵게 */
export default function Chip({ selected, className = '', children, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`sketch sketch-alt min-h-10 px-3.5 py-1.5 text-[15px] transition ${
        selected
          ? 'font-bold text-primary [--sketch-fill:#eef5ef] [--sketch-line:var(--app-primary)]'
          : 'text-text [--sketch-fill:#fff] [--sketch-line:#b9b2a6] [--sketch-w:1.5px]'
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
