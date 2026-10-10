// 그린테라피 브랜드 가이드라인의 키비주얼(Growth Icon · Nature Icon · 심볼)을 마스크로 써서
// 원하는 토큰 색으로 칠한다. 얼굴 부분은 투명이라 뒤 배경색이 비친다.
// 원본: 그린테라피 브랜드 가이드라인.ai → src/assets/brand/*.png (외부 재배포 금지 자료)
import { BRAND_RATIO, BRAND_SRC, type BrandIconName } from './brandAssets'

export type { BrandIconName }

interface Props {
  name: BrandIconName
  /** 크기·색: 예) "h-16 bg-primary" — 색은 bg-* 로 준다
   *  max-w 를 안 주면 '부모의 85%'가 붙음. 부모가 내용 크기(inline-flex 등)면 Safari 에서 0으로 사라지니 그땐 max-w-none */
  className?: string
  label?: string
}

export default function BrandIcon({ name, className = 'h-8 bg-text', label }: Props) {
  const url = `url(${BRAND_SRC[name]})`
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`inline-block shrink-0 ${className.includes('max-w-') ? '' : 'max-w-[85%]'} ${className}`}
      style={{
        aspectRatio: String(BRAND_RATIO[name]),
        WebkitMaskImage: url,
        maskImage: url,
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
      }}
    />
  )
}
