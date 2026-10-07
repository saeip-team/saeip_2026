// TODO(디자인): 미션 카드 디자인, 활동 유형별 색
// TODO(개발): 추천에 "나에게 잘 맞았던 활동" 반영, 주차 전환, 완료 여부 표시 정책
import { Link } from 'react-router-dom'
import MissionCard from '../components/MissionCard'
import PageHeader from '../components/PageHeader'
import { ACTIVITY_TYPES, CURRENT_WEEK } from '../data/mockData'
import { recommend } from '../data/recommend'
import { getTodayCheckIn, getUser, listMissionLogs, listMissions } from '../data/store'

export default function Missions() {
  const preferred = getUser()?.preferredTypes ?? []
  const checkIn = getTodayCheckIn()
  const doneIds = new Set(listMissionLogs().map((l) => l.missionId))
  const missions = listMissions()
  const picks = recommend(missions, checkIn, preferred, doneIds)

  return (
    <div>
      <PageHeader title={`${CURRENT_WEEK}주차 미션`} />
      <div className="flex flex-col gap-5 p-4">
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">오늘의 추천</h2>
          {checkIn ? (
            picks.map((r) => <MissionCard key={r.mission.id} mission={r.mission} reasons={r.reasons} done={doneIds.has(r.mission.id)} />)
          ) : (
            <Link to="/checkin" className="rounded-card border border-dashed border-primary p-4 text-center text-sm text-primary">
              오늘의 상태를 알려주면 지금 나에게 맞는 활동을 골라드려요 →
            </Link>
          )}
        </section>

        {ACTIVITY_TYPES.map((t) => {
          const list = missions.filter((m) => m.type === t.type)
          if (!list.length) return null
          return (
            <section key={t.type} className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold text-muted">
                {t.label} <span className="font-normal">· {t.desc}</span>
              </h2>
              {list.map((m) => (
                <MissionCard key={m.id} mission={m} done={doneIds.has(m.id)} />
              ))}
            </section>
          )
        })}
      </div>
    </div>
  )
}
