import type { ReactNode } from 'react'

/** 손으로 그린 말풍선. 꼬리는 아래 가운데(식물 쪽) */
export default function Speech({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <div className="sketch sketch-alt px-4 py-2.5 text-center text-[21px] leading-snug whitespace-pre-line">{children}</div>
      <svg aria-hidden viewBox="0 0 30 18" className="absolute -bottom-[15px] left-1/2 h-[18px] w-[30px] -translate-x-1/2 text-text" style={{ filter: 'url(#wobble)' }}>
        <path d="M3 1c5 6 8 11 13 16 1-6 4-11 11-16" fill="var(--app-bg)" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}
