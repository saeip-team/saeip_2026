import { pointsToNextStage, STAGE_THRESHOLDS, stageFromPoints, stageIcon } from '../data/plant'
import BrandIcon from './BrandIcon'

// 식물 그림은 그린테라피 브랜드 Growth Icon (애니메이션은 디자인 단계에서)
export default function PlantView({ points }: { points: number }) {
  const stage = stageFromPoints(points)
  const left = pointsToNextStage(points)
  const idx = STAGE_THRESHOLDS.findIndex((t) => t.stage === stage)
  return (
    <div className="flex flex-col items-center gap-2 rounded-card bg-primary-soft pt-7 pb-5">
      <BrandIcon src={stageIcon(stage)} className="size-28 bg-primary" />
      <div className="text-lg font-bold text-primary">{stage}</div>
      <div className="text-sm text-muted">
        포인트 {points}
        {left !== null ? ` · 다음 단계까지 ${left}` : ' · 열매를 맺었어요'}
      </div>
      <div className="mt-1 flex items-center gap-1.5" aria-label={`5단계 중 ${idx + 1}단계`}>
        {STAGE_THRESHOLDS.map((t, i) => (
          <BrandIcon key={t.stage} src={t.icon} className={`size-5 ${i <= idx ? 'bg-primary' : 'bg-line'}`} />
        ))}
      </div>
    </div>
  )
}
