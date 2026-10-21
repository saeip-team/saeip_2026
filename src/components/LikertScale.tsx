// 1~5 고르기 (마음 키 재기, 미션 끝 의미도·마음). 고른 칸엔 초록 동그라미 낙서
import { LIKERT_LABELS } from '../data/mockData'
import type { Likert } from '../data/types'
import Scribble from './Scribble'

interface Props {
  label: string
  value: Likert | null | undefined
  onChange: (v: Likert) => void
  /** 지난번에 고른 값 (마음 키 재기) */
  previous?: Likert
  className?: string
}

export default function LikertScale({ label, value, onChange, previous, className = '' }: Props) {
  return (
    <div role="radiogroup" aria-label={label} className={`grid grid-cols-5 ${className}`}>
      {LIKERT_LABELS.map((text, idx) => {
        const v = (idx + 1) as Likert
        const on = value === v
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={text}
            onClick={() => onChange(v)}
            className="relative flex flex-col items-center py-1"
          >
            {on && <Scribble className="inset-x-1 inset-y-0 h-full w-[calc(100%-8px)] text-primary" />}
            <span className={`text-[26px] leading-none ${on ? 'font-bold' : 'text-muted'}`}>{v}</span>
            <span className={`text-[18px] ${on ? 'font-bold' : 'text-muted'}`}>{text}</span>
            {previous === v && <span className="text-[15px] text-soil">지난번</span>}
          </button>
        )
      })}
    </div>
  )
}
