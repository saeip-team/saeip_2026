import { STAGE_COPY, STAGE_ICON, STAGE_THRESHOLDS, pointsToNextStage, stageFromPoints } from '../data/plant'
import BrandIcon from './BrandIcon'
import Scribble from './Scribble'

interface Props {
  points: number
  /** 방금 자랐으면 톡 올라오는 연출 */
  justGrew?: boolean
}

/** 내 새 잎: 흰 종이 위 초록 펜 식물 + 펜으로 그은 땅 + 다섯 단계 낙서 */
export default function PlantView({ points, justGrew }: Props) {
  const stage = stageFromPoints(points)
  const left = pointsToNextStage(points)
  const idx = STAGE_THRESHOLDS.findIndex((t) => t.stage === stage)

  return (
    <section className="flex flex-col items-center">
      <div className="relative flex h-32 w-full items-end justify-center">
        <BrandIcon
          key={stage}
          name={STAGE_ICON[stage]}
          label={`${stage} 단계 식물`}
          className={`h-28 max-w-[50%] bg-primary ${justGrew ? 'anim-grow' : 'anim-wiggle'}`}
        />
      </div>
      {/* 땅 */}
      <svg aria-hidden viewBox="0 0 300 14" className="-mt-1 h-3.5 w-3/4 text-soil">
        <path d="M2 8c30-5 55 3 85-1s50-4 80 0 60 4 85-2 30 1 46 1" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M60 12l6-2M150 13l5-3M230 12l7-2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>

      <p className="mt-2 text-center text-[22px] font-bold leading-snug">
        <span className="marker">{stage}</span> {STAGE_COPY[stage]}
      </p>

      {/* 다섯 단계: 지나온 건 잉크, 지금은 동그라미, 아직은 흐린 선 */}
      <ol className="mt-2 flex w-full items-end justify-between px-4" aria-label="성장 단계">
        {STAGE_THRESHOLDS.map((t, i) => (
          <li key={t.stage} className="flex flex-col items-center gap-1">
            <span className="relative flex size-9 items-end justify-center">
              {i === idx && <Scribble className="-inset-1.5 size-[calc(100%+12px)] text-text" />}
              <BrandIcon name={STAGE_ICON[t.stage]} className={`h-6 ${i <= idx ? 'bg-text' : 'bg-cloud'}`} />
            </span>
            <span className={`text-[18px] ${i === idx ? 'font-bold' : i < idx ? '' : 'text-muted/70'}`}>{t.stage}</span>
          </li>
        ))}
      </ol>
      <p className="mt-1 text-[18px] text-muted">
        {left !== null ? `${left}번 더 돌봐주면 ${STAGE_THRESHOLDS[idx + 1].stage} 될 것 같아` : '열매까지 맺었어! 계속 같이 돌보자'}
      </p>
    </section>
  )
}
