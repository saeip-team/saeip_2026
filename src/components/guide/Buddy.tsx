// 미션 하는 동안 옆에 있는 작은 새 잎 (같이 숨 쉬고, 같이 기다리고, 끝나면 같이 기뻐함)
// 크게 움직이는 PlantCharacter 대신, 가이드 화면을 방해하지 않게 작고 조용하게
import BrandIcon from '../BrandIcon'
import PlantFace, { type Face } from '../PlantFace'
import { STAGE_ICON } from '../../data/plant'
import { getPlant } from '../../data/store'

export default function Buddy({ face = null, className = '', style }: { face?: Face | null; className?: string; style?: React.CSSProperties }) {
  const stage = getPlant().stage
  return (
    <span aria-hidden className={`relative inline-flex origin-bottom ${className}`} style={style}>
      {/* 크기는 그림 자체에 (Safari 에서 부모 높이 % 로 정하면 안 보임) */}
      <BrandIcon name={STAGE_ICON[stage]} className={`${stage === '새싹' ? 'w-24' : 'h-16'} max-w-none bg-primary`} />
      {face && <PlantFace stage={stage} face={face} />}
    </span>
  )
}
