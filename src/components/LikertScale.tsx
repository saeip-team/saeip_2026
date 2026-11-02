// 1~5 고르기 (마음 키 재기, 미션 끝 의미도·마음). 손그림 칸 다섯 개, 고른 칸은 초록으로 칠함 (선택 상태가 바로 보이게)
import { LIKERT_LABELS } from '../data/mockData'
import type { Likert } from '../data/types'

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
    <div role="radiogroup" aria-label={label} className={`grid grid-cols-5 gap-1.5 ${className}`}>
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
            className={`sketch flex min-h-15 flex-col items-center justify-center gap-0.5 py-1.5 transition ${
              idx % 2 ? 'sketch-alt' : ''
            } ${on ? 'text-on-primary [--sketch-fill:var(--app-primary)] [--sketch-line:var(--app-primary)]' : '[--sketch-fill:#fff] [--sketch-line:#b9b2a6] [--sketch-w:1.5px]'}`}
          >
            <span className="text-[18px] font-bold leading-none tabular-nums">{v}</span>
            <span className={`text-[12px] leading-tight ${on ? 'font-semibold' : 'text-muted'}`}>{text}</span>
            {previous === v && <span className={`text-[11px] font-semibold leading-none ${on ? '' : 'text-soil'}`}>지난번</span>}
          </button>
        )
      })}
    </div>
  )
}
