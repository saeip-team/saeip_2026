// 그린테라피 브랜드 키비주얼 원본 경로·비율 (BrandIcon, SketchPad 도장에서 같이 씀)
// 원본: 그린테라피 브랜드 가이드라인.ai → src/assets/brand/*.png (외부 재배포 금지 자료)
import cloud from '../assets/brand/cloud.png'
import flower from '../assets/brand/flower.png'
import fruit from '../assets/brand/fruit.png'
import logotype from '../assets/brand/logotype.png'
import mist from '../assets/brand/mist.png'
import seed from '../assets/brand/seed.png'
import sprout from '../assets/brand/sprout.png'
import sun from '../assets/brand/sun.png'
import sun2 from '../assets/brand/sun2.png'
import symbol from '../assets/brand/symbol.png'
import tree from '../assets/brand/tree.png'
import water from '../assets/brand/water.png'
import wind from '../assets/brand/wind.png'

export const BRAND_SRC = { cloud, flower, fruit, logotype, mist, seed, sprout, sun, sun2, symbol, tree, water, wind }

// 원본 가로세로 비율 (잘림 없이 contain)
export const BRAND_RATIO: Record<keyof typeof BRAND_SRC, number> = {
  cloud: 320 / 212,
  flower: 320 / 292,
  fruit: 295 / 320,
  logotype: 600 / 334,
  mist: 320 / 208,
  seed: 228 / 311,
  sprout: 320 / 185,
  sun: 1,
  sun2: 1,
  symbol: 320 / 301,
  tree: 297 / 320,
  water: 226 / 305,
  wind: 320 / 162,
}

export type BrandIconName = keyof typeof BRAND_SRC
