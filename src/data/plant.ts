import type { BrandIconName } from '../components/BrandIcon'
import type { PlantStage } from './types'

// 돌본 날 = 활동을 하나라도 한 날 (하루에 여러 개 해도 1일). 단계 기준 일수 (조정은 여기서만)
// 단계 이름은 그린테라피 Growth Icon(씨앗·새싹·꽃·나무·열매)을 따름. 식물은 시들지 않는다(벌점 없음)
export const STAGE_THRESHOLDS: { stage: PlantStage; min: number }[] = [
  { stage: '씨앗', min: 0 },
  { stage: '새싹', min: 2 },
  { stage: '꽃', min: 5 },
  { stage: '나무', min: 9 },
  { stage: '열매', min: 14 },
]

export const STAGE_ICON: Record<PlantStage, BrandIconName> = {
  씨앗: 'seed',
  새싹: 'sprout',
  꽃: 'flower',
  나무: 'tree',
  열매: 'fruit',
}

/** "N일 더 돌봐주면 ___" 에 들어갈 말 */
export const STAGE_ARRIVE: Record<PlantStage, string> = {
  씨앗: '씨앗이 돼',
  새싹: '새싹이 나와',
  꽃: '꽃이 피어',
  나무: '나무가 돼',
  열매: '열매가 열려',
}

export const STAGE_COPY: Record<PlantStage, string> = {
  씨앗: '조용히 뿌리 내리는 중',
  새싹: '첫 잎이 고개 내밀었어',
  꽃: '내 색으로 피는 중',
  나무: '흔들려도 서 있어',
  열매: '돌봄이 열매가 됐어',
}

export function stageFromPoints(points: number): PlantStage {
  let current: PlantStage = '씨앗'
  for (const t of STAGE_THRESHOLDS) if (points >= t.min) current = t.stage
  return current
}

/** 다음 단계까지 남은 포인트. 마지막 단계면 null */
export function pointsToNextStage(points: number): number | null {
  const next = STAGE_THRESHOLDS.find((t) => t.min > points)
  return next ? next.min - points : null
}
