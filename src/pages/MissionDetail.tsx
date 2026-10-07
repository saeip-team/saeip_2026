// TODO(디자인): 미션 상세 일러스트, 진행 중 화면(타이머·가이드 등) 연출
// TODO(개발): 진행 상태 저장(현재는 화면 안에서만 기억), 미션별 가이드 콘텐츠
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import Button from '../components/Button'
import Card from '../components/Card'
import PageHeader from '../components/PageHeader'
import { ENERGY } from '../data/emotions'
import { typeInfo } from '../data/mockData'
import { getMission } from '../data/store'

export default function MissionDetail() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [started, setStarted] = useState(false)
  const mission = getMission(id)

  if (!mission) return <Navigate to="/missions" replace />
  const t = typeInfo(mission.type)

  return (
    <div>
      <PageHeader title={mission.title} back />
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-col items-center gap-2 rounded-card bg-primary-soft py-6">
          <BrandIcon src={t.icon} className="size-20 bg-primary" />
          <div className="flex gap-2 text-xs">
            <span className="rounded-pill bg-surface px-3 py-1 text-primary">{t.label}</span>
            <span className="rounded-pill bg-surface px-3 py-1 text-muted">약 {mission.minutes}분</span>
            <span className="rounded-pill bg-surface px-3 py-1 text-muted">에너지 {ENERGY[mission.effort - 1].label}</span>
          </div>
        </div>
        <Card>
          <p className="leading-relaxed">{mission.description}</p>
        </Card>
        {started ? (
          <>
            <p className="text-center text-sm text-muted">천천히 해도 괜찮아요.</p>
            <Button full onClick={() => navigate(`/missions/${mission.id}/done`)}>
              완료했어요
            </Button>
          </>
        ) : (
          <Button full onClick={() => setStarted(true)}>
            시작
          </Button>
        )}
      </div>
    </div>
  )
}
