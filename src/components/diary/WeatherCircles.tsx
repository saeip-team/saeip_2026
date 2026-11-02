// 그림일기 날씨 칸: 날씨 다섯 개를 늘어놓고 그날 것에 동그라미 (안 적은 날은 동그라미 없음)
import { EMOTIONS } from '../../data/emotions'
import type { Emotion } from '../../data/types'
import BrandIcon from '../BrandIcon'
import WindGusts from '../WindGusts'
import Scribble from '../Scribble'

export default function WeatherCircles({ mood, small = false }: { mood: Emotion | null; small?: boolean }) {
  return (
    <span className="flex items-center gap-0.5">
      <span className={`mr-1 whitespace-nowrap leading-none text-muted ${small ? 'text-[12px]' : 'text-[13px]'}`}>날씨</span>
      {EMOTIONS.map((e) => (
        <span key={e.value} className={`relative flex items-center justify-center ${small ? 'size-5' : 'size-6'}`}>
          <BrandIcon name={e.icon} className={`${small ? 'h-3.5 max-w-[18px]' : 'h-[17px] max-w-[22px]'} ${mood === e.value ? 'bg-text' : 'bg-text/55'}`} />
          {mood === e.value && <Scribble className="-inset-1 size-[calc(100%+8px)] text-primary" />}
        </span>
      ))}
    </span>
  )
}

/** 그림 칸 구석에 그리는 오늘 날씨 (맑으면 크레파스 노랑, 아니면 흙색). 해는 천천히 돌고, 구름, 바람은 둥실, 비는 살짝 */
export function WeatherDoodle({ mood }: { mood: Emotion }) {
  const e = EMOTIONS[mood - 1]
  const motion = mood >= 4 ? 'anim-spin-slow' : mood === 1 ? 'anim-bob' : 'anim-drift'
  return (
    <span className={`inline-flex ${motion}`}>
      <BrandIcon name={e.icon} className={`h-7 max-w-10 ${mood >= 4 ? 'bg-sun-ink' : 'bg-soil'}`} />
    </span>
  )
}

/** 비 오는 날: 그림 칸 위쪽에 빗줄기가 톡톡 (그림 뒤, 누를 수 없음) */
export function RainDoodle({ tall = false }: { tall?: boolean }) {
  const drops = tall ? [8, 19, 31, 44, 56, 68, 79, 91] : [12, 26, 41, 57, 72, 86]
  return (
    <span aria-hidden className={`pointer-events-none absolute inset-x-0 top-2 overflow-hidden ${tall ? 'h-28' : 'h-16'}`}>
      {drops.map((x, i) => (
        <span
          key={x}
          className="anim-rain absolute top-0 h-3 w-[2px] rounded-full bg-[#9fb3c8]"
          style={{ left: `${x}%`, '--d': `${(i * 230) % 1300}ms` } as React.CSSProperties}
        />
      ))}
    </span>
  )
}

/** 그림 칸 바탕: 오늘 날씨에 따라 속지 색과 움직이는 배경 낙서가 바뀜
 *  비: 푸른 회색 + 빗줄기 / 흐림: 옅은 회색 + 구름 둥실 / 바람: 옅은 초록 + 바람 줄 / 맑음: 크림 + 햇살 / 쨍쨍: 노랑 + 햇살 + 반짝 */
export function WeatherScene({ mood }: { mood: Emotion }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-[3px] overflow-hidden rounded-[12px]">
      {mood === 1 && <RainDoodle tall />}
      {mood === 2 && (
        <>
          <span className="anim-cloud absolute top-4 inline-flex" style={{ '--t': '26s', animationDelay: '-9s' } as React.CSSProperties}>
            <BrandIcon name="cloud" className="h-9 max-w-14 bg-cloud" />
          </span>
          <span className="anim-cloud absolute top-14 inline-flex opacity-70" style={{ '--t': '34s', animationDelay: '-14s' } as React.CSSProperties}>
            <BrandIcon name="cloud" className="h-6 max-w-10 bg-cloud" />
          </span>
        </>
      )}
      {mood === 3 && <WindGusts className="absolute inset-x-0 top-6 w-full text-soil/70" />}
      {mood >= 4 && (
        <svg viewBox="0 0 120 120" className="anim-rays absolute -left-4 -top-4 size-36 text-sun-ink" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" style={{ filter: 'url(#wobble)' }}>
          <path d="M44 26l26-6M42 40l30 8M34 50l20 22M22 52l6 30" />
        </svg>
      )}
      {mood === 5 &&
        [
          [78, 14, 0],
          [88, 40, 700],
          [66, 30, 1300],
        ].map(([x, y, d]) => (
          <svg key={x} viewBox="0 0 24 24" className="anim-twinkle absolute size-4 text-sun-ink" style={{ left: `${x}%`, top: y, animationDelay: `${d}ms` }}>
            <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="currentColor" />
          </svg>
        ))}
    </span>
  )
}

/** 밤 하늘: 별이 여기저기 깜빡 */
export function NightSky() {
  const stars: [number, number, number, number][] = [
    [62, 14, 0, 14],
    [80, 34, 600, 11],
    [90, 12, 1100, 9],
    [48, 30, 1500, 8],
    [72, 52, 300, 8],
  ]
  return (
    <span aria-hidden className="pointer-events-none absolute inset-[3px] overflow-hidden rounded-[12px]">
      {stars.map(([x, y, d, size]) => (
        <svg key={x} viewBox="0 0 24 24" className="anim-twinkle absolute text-sun-ink" style={{ left: `${x}%`, top: y, width: size, height: size, animationDelay: `${d}ms` }}>
          <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="currentColor" />
        </svg>
      ))}
    </span>
  )
}

/** 밤 구석: 초승달 (살짝 흔들) */
export function MoonDoodle() {
  return (
    <span className="anim-drift inline-flex">
      <svg viewBox="0 0 32 32" className="size-8 text-sun-ink" style={{ filter: 'url(#wobble)' }} aria-hidden>
        <path d="M20 4a12 12 0 1 0 8 19A10 10 0 0 1 20 4z" fill="currentColor" />
      </svg>
    </span>
  )
}
