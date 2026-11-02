import { Link } from 'react-router-dom'
import { CATEGORY_META } from '../data/mockData'
import type { Mission } from '../data/types'
import BrandIcon from './BrandIcon'

interface Props {
  mission: Mission
  dim?: boolean
  note?: string
  /** 기본은 미션 소개. 이어서 하기면 가이드로 */
  to?: string
  /** 어디서 들어왔는지 (운영자 화면에서 건너뛰기를 해석할 때 씀) */
  entry?: 'recommend' | 'list'
}

/** 공책 한 줄짜리 할 일 */
export default function MissionCard({ mission: m, dim, note, to, entry }: Props) {
  const icon = CATEGORY_META[m.category].icon
  return (
    <Link to={to ?? `/missions/${m.id}`} state={entry ? { entry } : undefined} className={`flex items-center gap-4 border-b-2 border-dashed border-line py-3.5 active:opacity-70 ${dim ? 'opacity-45' : ''}`}>
      <span className="flex w-12 shrink-0 justify-center">
        <BrandIcon name={icon} className="h-9 max-w-full bg-text" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[22px] leading-snug">{m.title}</span>
        <span className="block text-[18px] text-muted">
          {m.minutes}분{note && `, ${note}`}
        </span>
      </span>
    </Link>
  )
}
