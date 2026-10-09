import type { ReactNode } from 'react'

interface Props {
  checked: boolean
  onChange: (v: boolean) => void
  children: ReactNode
  className?: string
}

/** 손으로 그린 네모 칸 + 초록 펜 체크 */
export default function CheckBox({ checked, onChange, children, className = '' }: Props) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} onClick={() => onChange(!checked)} className={`flex gap-3 text-left ${className}`}>
      <span className="relative mt-0.5 flex size-8 shrink-0 items-center justify-center">
        <span className="sketch sketch-alt size-6" />
        {checked && (
          <svg aria-hidden viewBox="0 0 24 24" className="absolute -top-1 left-0.5 size-8 text-primary">
            <path d="M3 13c3 2 5 5 6 7 3-7 7-12 13-17" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" pathLength={1} className="anim-draw" />
          </svg>
        )}
      </span>
      <span className="min-w-0 flex-1">{children}</span>
    </button>
  )
}
