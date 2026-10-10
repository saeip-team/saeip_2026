import { emotionMeta } from '../data/emotions'
import type { Emotion } from '../data/types'
import BrandIcon from './BrandIcon'

const SIZE = { sm: 'h-6', md: 'h-9', lg: 'h-14' }

/** 마음 날씨 아이콘 (잉크) */
export default function MoodIcon({ emotion, size = 'md' }: { emotion: Emotion; size?: keyof typeof SIZE }) {
  const m = emotionMeta(emotion)
  // max-w-none: 크기는 높이로 정해져 있음. 기본 '부모의 85%' 제한은 Safari 에서 감싼 칸이 내용 크기일 때 그림이 0으로 사라져서 끔
  return <BrandIcon name={m.icon} className={`${SIZE[size]} max-w-none bg-text`} label={`${m.weather}, ${m.label}`} />
}
