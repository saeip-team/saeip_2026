// 시간대: 그림 칸 하늘(밤엔 달, 별)과 새 잎 몸짓(아침엔 기지개, 밤엔 졸린 얼굴)에 씀
export type TimeOfDay = 'morning' | 'day' | 'night'

export function timeOfDay(d = new Date()): TimeOfDay {
  const h = d.getHours()
  if (h >= 20 || h < 5) return 'night'
  if (h < 10) return 'morning'
  return 'day'
}
