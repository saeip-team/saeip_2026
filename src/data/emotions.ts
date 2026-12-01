import type { BrandIconName } from '../components/BrandIcon'
import type { Emotion } from './types'

// 감정 5단계 = "마음 날씨". 그린테라피 Nature Icon(공중분무·구름·환기·햇빛)을 잉크색 그대로 씀.
// 좋고 나쁨을 평가하기보다 지금의 날씨를 알아차리는 톤 (판단하지 않는 언어)
// example: 체크인 한 줄 칸 예시. "왜 그런 것 같아?" = GT-S02 어려움 알아차림(무엇 때문인지 알아차리기)
export const EMOTIONS: { value: Emotion; icon: BrandIconName; weather: string; label: string; example: string }[] = [
  { value: 1, icon: 'mist', weather: '비', label: '많이 힘들어', example: '잠을 거의 못 자서 그런가 봐' },
  { value: 2, icon: 'cloud', weather: '흐림', label: '좀 지쳐', example: '회의가 계속 이어져서 진이 빠졌어' },
  { value: 3, icon: 'wind', weather: '바람', label: '그냥 그래', example: '별일 없었는데 그냥 멍해' },
  { value: 4, icon: 'sun', weather: '맑음', label: '괜찮아', example: '점심에 잠깐 걸었더니 좀 나아졌어' },
  { value: 5, icon: 'sun2', weather: '쨍쨍', label: '아주 좋아', example: '오랜만에 친구랑 통화했어!' },
]

export function emotionMeta(e: Emotion) {
  return EMOTIONS[e - 1]
}

/** "비 오는 날"처럼 날씨를 하루 이름으로 (편지 소인, 받는 사람 고르기) */
const DAY_NAME = ['비 오는 날', '흐린 날', '바람 부는 날', '맑은 날', '쨍한 날']
export const weatherDay = (e: Emotion) => DAY_NAME[e - 1]

// 감정에 이름 붙이기 (GT 감정카드 · PG025 감정 라벨링). 고른 날씨에 따라 먼저 보이는 낱말이 다름
// 바쁨(설문 반영: 복잡함 말고 바쁨을 찾음): 비~바람 날씨에 보이게 둘 다 넣음. 비·흐림엔 MIDDLE 앞 두 개만 붙으니 겹치지 않음
const HEAVY = ['지침', '바쁨', '불안', '외로움', '답답함', '서운함', '긴장', '우울', '화남']
const MIDDLE = ['무덤덤', '멍함', '복잡함', '바쁨', '차분함', '심심함', '피곤함']
const LIGHT = ['편안함', '가벼움', '고마움', '뿌듯함', '설렘', '기쁨', '따뜻함']

export function feelingsFor(e: Emotion | null): string[] {
  if (e === null) return []
  if (e <= 2) return [...HEAVY, ...MIDDLE.slice(0, 2)]
  if (e === 3) return [...MIDDLE, '편안함', '지침']
  return [...LIGHT, '차분함']
}
