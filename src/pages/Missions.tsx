// 미션: 새 잎이 오늘 권하는 미션 하나 + 이번 주 나머지
// 추천 기준은 store.recommendMissions (마음 날씨·선호 활동·완료 이력·식물 유무). 이유 설명 대신 새 잎이 권하는 말로
// TODO(개발): 주차 전환
import { Link } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import MissionCard from '../components/MissionCard'
import PageHeader from '../components/PageHeader'
import Speech from '../components/Speech'
import { CATEGORY_META, CURRENT_WEEK } from '../data/mockData'
import { getTodayCheckIn, getUser, inviteFor, recommendMissions } from '../data/store'
import { missionSays } from '../data/voice'

export default function Missions() {
  const hasPlant = getUser()?.hasPlant ?? true
  const mood = getTodayCheckIn()?.emotion ?? null
  const { top, rest } = recommendMissions()

  return (
    <div>
      <PageHeader title={`${CURRENT_WEEK}주차 미션`} />
      <div className="flex flex-col gap-6 px-5 pb-8 pt-2">
        {top && (
          <div className="flex flex-col items-center pt-2 text-center">
            <Speech className="max-w-[90%]">{missionSays(mood, inviteFor(top.mission))}</Speech>
            <Link to={`/missions/${top.mission.id}`} className="mt-6 flex flex-col items-center" aria-label={`${top.mission.title} 해보기`}>
              <BrandIcon name={CATEGORY_META[top.mission.category].icon} className="h-24 max-w-32 bg-primary anim-wiggle" />
              <span className="mt-4 text-[22px] underline decoration-primary decoration-2 underline-offset-8">좋아, 해볼래</span>
            </Link>
          </div>
        )}

        <section className="mt-4">
          <h2 className="text-[20px] text-muted">이런 것도 있어</h2>
          {rest.map((m) => (
            <MissionCard
              key={m.id}
              mission={m}
              dim={m.needsPlant && !hasPlant}
              note={m.needsPlant && !hasPlant ? '식물과 함께' : undefined}
            />
          ))}
        </section>
      </div>
    </div>
  )
}
