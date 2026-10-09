import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'ink' | 'ghost'

// 손으로 그린 네모 버튼. primary = 초록 펜으로 칠함, ink = 검은 선만, ghost = 선 없이 글씨만
const VARIANTS: Record<Variant, string> = {
  primary: 'sketch text-on-primary [--sketch-fill:var(--app-primary)] [--sketch-line:var(--app-primary)]',
  ink: 'sketch text-text',
  ghost: 'text-muted underline underline-offset-4',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  full?: boolean
}

export default function Button({ variant = 'primary', full = false, className = '', ...rest }: Props) {
  return (
    <button
      className={`min-h-14 px-5 py-3 text-[22px] font-bold transition active:translate-y-px disabled:opacity-30 ${VARIANTS[variant]} ${full ? 'w-full' : ''} ${className}`}
      {...rest}
    />
  )
}
