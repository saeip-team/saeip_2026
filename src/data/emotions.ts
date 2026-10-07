import type { Energy, Need, Score } from './types'

// 편안함 5단계 표시용 (문구·아이콘은 디자인 단계에서 교체)
export const CALM: { value: Score; emoji: string; label: string }[] = [
  { value: 1, emoji: '😣', label: '많이 불편해요' },
  { value: 2, emoji: '😔', label: '조금 불편해요' },
  { value: 3, emoji: '😐', label: '그저 그래요' },
  { value: 4, emoji: '🙂', label: '조금 편안해요' },
  { value: 5, emoji: '😊', label: '아주 편안해요' },
]

export function calmEmoji(s: Score | null): string {
  return s ? CALM[s - 1].emoji : '-'
}

// 활동 의미도 5단계
export const MEANING_LABELS = ['별로였어요', '조금', '보통', '의미 있었어요', '아주 의미 있었어요']

// 감정카드 (워크숍의 감정체크인을 앱으로 옮긴 것. 최대 2개 선택)
export const FEELINGS = [
  '편안해요', '차분해요', '기뻐요', '고마워요', '설레요', '그냥 그래요',
  '지쳐요', '무기력해요', '불안해요', '답답해요', '외로워요', '복잡해요',
]

export const ENERGY: { value: Energy; label: string; hint: string }[] = [
  { value: 1, label: '낮아요', hint: '가만히 있고 싶어요' },
  { value: 2, label: '보통이에요', hint: '조금은 움직일 수 있어요' },
  { value: 3, label: '괜찮아요', hint: '밖에 나가도 좋아요' },
]

export const NEEDS: { value: Need; label: string }[] = [
  { value: 'rest', label: '잠시 쉬고 싶어요' },
  { value: 'refresh', label: '기분을 환기하고 싶어요' },
  { value: 'tidy', label: '마음을 정리하고 싶어요' },
  { value: 'connect', label: '누군가와 나누고 싶어요' },
]

export function needLabel(n: Need): string {
  return NEEDS.find((x) => x.value === n)?.label ?? ''
}
