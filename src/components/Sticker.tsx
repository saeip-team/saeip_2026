// 스티커: 그린테라피 아이콘을 살짝 기울여 붙인 것 (Bears Gratitude 의 보상 스티커처럼).
// 점수·배지 대신, 해본 날에 붙여주는 작은 흔적. 기울기는 날짜로 정해서 매번 같은 자리
import BrandIcon, { type BrandIconName } from './BrandIcon'

interface Props {
  name: BrandIconName
  seed?: string
  className?: string
  label?: string
  /** 다른 그림 위에 겹쳐 붙일 때: 바탕 없이 점선 동그라미로 둘러서 구분 */
  circled?: boolean
}

export default function Sticker({ name, seed = '', className = 'h-7', label, circled = false }: Props) {
  const n = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0)
  const deg = (n % 17) - 8 // -8 ~ 8도
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full ${circled ? 'border-[1.5px] border-dashed border-primary p-1' : ''}`}
      style={{ transform: `rotate(${deg}deg)` }}
    >
      <BrandIcon name={name} className={`${className} max-w-12 bg-primary`} label={label} />
    </span>
  )
}
