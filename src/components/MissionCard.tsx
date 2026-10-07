import { Link } from 'react-router-dom'
import { typeInfo } from '../data/mockData'
import type { Mission } from '../data/types'
import BrandIcon from './BrandIcon'
import Card from './Card'

interface Props {
  mission: Mission
  done?: boolean
  reasons?: string[] // 추천 이유 (있으면 강조 카드)
}

export default function MissionCard({ mission: m, done = false, reasons }: Props) {
  const t = typeInfo(m.type)
  return (
    <Link to={`/missions/${m.id}`}>
      <Card className={`flex items-center gap-3 ${reasons ? 'border-primary' : ''}`}>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft">
          <BrandIcon src={t.icon} className="size-7 bg-primary" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <span className="text-primary">{t.label}</span>
            <span>· {m.minutes}분</span>
            {done && <span>· 해봤어요</span>}
          </div>
          <div className="mt-0.5 font-semibold">{m.title}</div>
          {reasons && reasons.length > 0 && <div className="mt-1 text-xs text-earth">{reasons.join(' · ')}</div>}
        </div>
        <span className="shrink-0 text-sm text-primary">→</span>
      </Card>
    </Link>
  )
}
