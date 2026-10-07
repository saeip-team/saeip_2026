import type { PlantStage } from './types'

// 미션 1개 완료 = 1포인트. 단계 기준 포인트 (조정은 여기서만)
// 단계와 아이콘은 그린테라피 브랜드 가이드라인 Growth Icon 순서 (씨앗 → 새싹 → 꽃 → 나무 → 열매)
export const STAGE_THRESHOLDS: { stage: PlantStage; min: number; icon: string }[] = [
  { stage: '씨앗', min: 0, icon: '/brand/growth-seed.png' },
  { stage: '새싹', min: 2, icon: '/brand/growth-sprout.png' },
  { stage: '꽃', min: 5, icon: '/brand/growth-flower.png' },
  { stage: '나무', min: 9, icon: '/brand/growth-tree.png' },
  { stage: '열매', min: 14, icon: '/brand/growth-fruit.png' },
]

export function stageFromPoints(points: number): PlantStage {
  let current: PlantStage = '씨앗'
  for (const t of STAGE_THRESHOLDS) if (points >= t.min) current = t.stage
  return current
}

export function stageIcon(stage: PlantStage): string {
  return STAGE_THRESHOLDS.find((t) => t.stage === stage)!.icon
}

/** 다음 단계까지 남은 포인트. 마지막 단계면 null */
export function pointsToNextStage(points: number): number | null {
  const next = STAGE_THRESHOLDS.find((t) => t.min > points)
  return next ? next.min - points : null
}
