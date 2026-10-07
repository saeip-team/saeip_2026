/*
  상태·선호 기반 활동 추천 (워크시트 MVP "상태·선호 기반 활동 추천")
  규칙 기반 점수: 지금 필요한 것 > 선호 활동 > 에너지에 맞는 부담 > 이번 주 안 해본 것
  나중에 "나에게 잘 맞았던 활동"(insights.ts) 결과를 점수에 더하면 개인화가 깊어진다.
*/
import { needLabel } from './emotions'
import { typeInfo } from './mockData'
import type { ActivityType, CheckIn, Mission } from './types'

export interface Recommendation {
  mission: Mission
  reasons: string[]
}

export function recommend(
  missions: Mission[],
  checkIn: CheckIn | null,
  preferred: ActivityType[],
  doneIds: Set<string>,
  count = 2,
): Recommendation[] {
  const scored = missions.map((m) => {
    let score = 0
    const reasons: string[] = []
    if (checkIn && m.needs.includes(checkIn.need)) {
      score += 3
      reasons.push(`"${needLabel(checkIn.need)}"에 맞아요`)
    }
    if (preferred.includes(m.type)) {
      score += 2
      reasons.push(`좋아하는 "${typeInfo(m.type).label}" 활동`)
    }
    if (checkIn) {
      if (m.effort <= checkIn.energy) {
        score += 1
        if (checkIn.energy === 1) reasons.push('부담 없이 할 수 있어요')
      } else score -= 3
    }
    if (!doneIds.has(m.id)) score += 1
    return { mission: m, reasons, score }
  })
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(({ mission, reasons }) => ({ mission, reasons }))
}
