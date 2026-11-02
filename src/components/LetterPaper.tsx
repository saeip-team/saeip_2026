// 편지지 한 장: 줄 공책 + 오른쪽 위 우표(톱니 테두리)
import type { ReactNode } from 'react'
import type { Stamp } from '../data/types'
import BrandIcon from './BrandIcon'

export function StampMark({ stamp, className = '' }: { stamp: Stamp; className?: string }) {
  return (
    <span className={`inline-flex size-14 items-center justify-center border-2 border-dashed border-text/60 bg-bg ${className}`} style={{ transform: 'rotate(4deg)' }}>
      <BrandIcon name={stamp} className="h-8 max-w-10 bg-primary" />
    </span>
  )
}

interface Props {
  stamp: Stamp
  children: ReactNode
  className?: string
}

export default function LetterPaper({ stamp, children, className = '' }: Props) {
  return (
    <article className={`sketch sketch-alt relative px-5 pb-5 pt-6 [--sketch-fill:var(--app-bg)] ${className}`}>
      <div className="absolute -top-3 right-4">
        <StampMark stamp={stamp} />
      </div>
      <div className="ruled mt-6 min-h-24 whitespace-pre-line font-hand text-[23px]">{children}</div>
    </article>
  )
}
