import type { Score } from '../data/types'

interface Props {
  value: Score | null
  onChange: (s: Score) => void
  labels: string[] // 5개
  emojis?: string[] // 없으면 숫자 표시
}

/** 1~5 점수 선택 (편안함·의미도·마음 돌아보기 공통) */
export default function ScorePicker({ value, onChange, labels, emojis }: Props) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {labels.map((label, i) => {
        const s = (i + 1) as Score
        const on = value === s
        return (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            aria-pressed={on}
            className={`flex flex-col items-center gap-1 rounded-card border p-2 ${
              on ? 'border-primary bg-primary-soft' : 'border-line bg-surface'
            }`}
          >
            <span className={emojis ? 'text-3xl' : `text-lg font-bold ${on ? 'text-primary' : 'text-muted'}`}>
              {emojis ? emojis[i] : s}
            </span>
            <span className="text-[11px] leading-tight text-muted">{label}</span>
          </button>
        )
      })}
    </div>
  )
}
