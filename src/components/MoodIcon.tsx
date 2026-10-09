import { emotionMeta } from '../data/emotions'
import type { Emotion } from '../data/types'
import BrandIcon from './BrandIcon'

const SIZE = { sm: 'h-6', md: 'h-9', lg: 'h-14' }

/** 마음 날씨 아이콘 (잉크) */
export default function MoodIcon({ emotion, size = 'md' }: { emotion: Emotion; size?: keyof typeof SIZE }) {
  const m = emotionMeta(emotion)
  return <BrandIcon name={m.icon} className={`${SIZE[size]} bg-text`} label={`${m.weather}, ${m.label}`} />
}
