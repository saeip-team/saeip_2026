// 그림일기 날씨 칸: 날씨 다섯 개를 늘어놓고 그날 것에 동그라미 (안 적은 날은 동그라미 없음)
import { EMOTIONS } from '../../data/emotions'
import type { Emotion } from '../../data/types'
import BrandIcon from '../BrandIcon'
import Scribble from '../Scribble'

export default function WeatherCircles({ mood, small = false }: { mood: Emotion | null; small?: boolean }) {
  return (
    <span className="flex items-center gap-0.5">
      <span className={`mr-1 whitespace-nowrap leading-none text-muted ${small ? 'text-[15px]' : 'text-[16px]'}`}>날씨</span>
      {EMOTIONS.map((e) => (
        <span key={e.value} className={`relative flex items-center justify-center ${small ? 'size-5' : 'size-6'}`}>
          <BrandIcon name={e.icon} className={`${small ? 'h-3.5 max-w-[18px]' : 'h-[17px] max-w-[22px]'} ${mood === e.value ? 'bg-text' : 'bg-text/55'}`} />
          {mood === e.value && <Scribble className="-inset-1 size-[calc(100%+8px)] text-primary" />}
        </span>
      ))}
    </span>
  )
}

/** 그림 칸 구석에 그리는 오늘 날씨 (맑으면 크레파스 노랑, 아니면 흙색) */
export function WeatherDoodle({ mood }: { mood: Emotion }) {
  const e = EMOTIONS[mood - 1]
  return <BrandIcon name={e.icon} className={`h-7 max-w-10 ${mood >= 4 ? 'bg-sun-ink' : 'bg-soil'}`} />
}
