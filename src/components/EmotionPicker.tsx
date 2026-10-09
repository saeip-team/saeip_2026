import { EMOTIONS } from '../data/emotions'
import type { Emotion } from '../data/types'
import BrandIcon from './BrandIcon'
import Scribble from './Scribble'

interface Props {
  value: Emotion | null
  onChange: (e: Emotion) => void
}

/** 마음 날씨 5개. 고르면 펜으로 동그라미 */
export default function EmotionPicker({ value, onChange }: Props) {
  return (
    <div role="radiogroup" aria-label="마음 날씨" className="grid grid-cols-5">
      {EMOTIONS.map((e) => {
        const on = value === e.value
        return (
          <button
            key={e.value}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={`${e.weather}, ${e.label}`}
            onClick={() => onChange(e.value)}
            className={`flex flex-col items-center gap-1 py-2 transition ${value && !on ? 'opacity-35' : ''}`}
          >
            <span className="relative flex size-16 items-center justify-center">
              {on && <Scribble className="inset-0 size-full text-primary" />}
              <BrandIcon name={e.icon} className={`h-10 bg-text ${on ? 'anim-wiggle' : ''}`} />
            </span>
            <span className="text-[19px] font-bold leading-none">{e.weather}</span>
            <span className="text-[17px] leading-tight text-muted">{e.label}</span>
          </button>
        )
      })}
    </div>
  )
}
