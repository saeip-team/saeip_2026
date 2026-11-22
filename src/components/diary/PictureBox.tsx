// 그림일기 그림 칸: 굵은 손그림 네모 + 하얀 속지. 구석에 작은 낙서(오늘 날씨 등)를 그릴 수 있음
// 탭마다 맨 위 "그림"은 이 칸 하나 (오늘: 새 잎, 미션: 오늘 미션, 우체통: 바람, 나: 내 새 잎)
// mood 를 주면 오늘 날씨에 맞게 속지 색, 배경 낙서가 바뀜 (WeatherScene)
import type { ReactNode } from 'react'
import type { Emotion } from '../../data/types'
import { timeOfDay } from '../../data/time'
import { MoonDoodle, NightSky, WeatherDoodle, WeatherScene } from './WeatherCircles'

// 날씨별 속지 색: 비 푸른 회색, 흐림 옅은 회색, 바람 옅은 초록, 맑음 크림, 쨍쨍 노랑
const SCENE_FILL: Record<Emotion, string> = { 1: '#eef2f6', 2: '#f3f2ee', 3: '#f0f6f1', 4: '#fff9e9', 5: '#fff4d3' }
// 밤(20시~5시): 같은 날씨라도 하늘이 옅은 남색으로. 글씨가 잘 보이게 아주 진하게는 안 함
const NIGHT_FILL: Record<Emotion, string> = { 1: '#dfe4ee', 2: '#e2e3ea', 3: '#dfe6ec', 4: '#e2e5f4', 5: '#e2e5f4' }

/** help: 사용법 안내(PageHelp)가 이 칸을 가리킬 때 쓰는 이름 */
export default function PictureBox({ mood = null, children, className = '', help }: { mood?: Emotion | null; children: ReactNode; className?: string; help?: string }) {
  const night = timeOfDay() === 'night'
  // 비, 흐림이 아니면 밤엔 구석에 달 + 별
  const clearNight = night && (mood === null || mood >= 3)
  const fill = night ? (mood ? NIGHT_FILL[mood] : '#e6e8f4') : mood ? SCENE_FILL[mood] : '#fffefa'
  return (
    <section
      data-help={help}
      className={`sketch relative flex flex-col items-center px-3.5 pb-5 pt-11 transition-colors duration-700 [--sketch-w:2.5px] ${className}`}
      style={{ '--sketch-fill': fill } as React.CSSProperties}
    >
      {mood && !clearNight && <WeatherScene mood={mood} />}
      {clearNight && <NightSky />}
      {(mood || clearNight) && (
        <span className="pointer-events-none absolute left-3.5 top-3 -rotate-6">{clearNight ? <MoonDoodle /> : <WeatherDoodle mood={mood!} />}</span>
      )}
      {children}
    </section>
  )
}

/** 그림 칸 아래 한 줄 (밑줄 위에). 그림일기 아래 글 칸처럼
 *  기본은 손글씨 장식 문구. action = 누르면 어딘가로 가는 줄 → 버튼 글씨처럼 산세리프 굵게 초록 */
export function Caption({ children, className = '', action = false }: { children: ReactNode; className?: string; action?: boolean }) {
  const look = action ? 'border-primary/40 text-[16px] font-bold text-primary' : 'border-text/30 font-hand text-[19px]'
  return <span className={`mx-auto mt-4 block w-fit border-b-[1.5px] px-4 pb-1 text-center ${look} ${className}`}>{children}</span>
}
