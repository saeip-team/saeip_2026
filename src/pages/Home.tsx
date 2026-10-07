// TODO(디자인): 식물 성장 애니메이션, 성장 축하 연출(현재는 텍스트 배너)
// TODO(개발): 게임 요소(배지·추가 보상, 워크시트 Could), 알림으로 체크인 리마인드
import { Link, useLocation } from 'react-router-dom'
import Button from '../components/Button'
import Card from '../components/Card'
import MissionCard from '../components/MissionCard'
import PlantView from '../components/PlantView'
import { daysBetween } from '../data/dateKey'
import { calmEmoji, needLabel } from '../data/emotions'
import { FOLLOWUP_AFTER_DAYS } from '../data/gtContent'
import { stageFromPoints } from '../data/plant'
import { recommend } from '../data/recommend'
import { getPlant, getReflection, getTodayCheckIn, getUser, listMissionLogs, listMissions } from '../data/store'

interface GrowState {
  grown?: { before: number; after: number }
}

export default function Home() {
  const user = getUser()
  const plant = getPlant()
  const todayCheckIn = getTodayCheckIn()
  const grown = (useLocation().state as GrowState | null)?.grown
  const stageChanged = grown && stageFromPoints(grown.before) !== stageFromPoints(grown.after)
  const day = user ? daysBetween(user.createdAt) + 1 : 1
  const start = getReflection('start')
  const followDue = !!start && !getReflection('followup') && daysBetween(start.createdAt) >= FOLLOWUP_AFTER_DAYS
  const top = todayCheckIn
    ? recommend(listMissions(), todayCheckIn, user?.preferredTypes ?? [], new Set(listMissionLogs().map((l) => l.missionId)), 1)[0]
    : null

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-end justify-between pt-2">
        <h1 className="text-xl font-bold">{user?.nickname}님의 식물</h1>
        <span className="rounded-pill bg-accent px-3 py-1 text-xs font-semibold">워크숍 후 {day}일째</span>
      </div>

      {grown && (
        <div className="rounded-card bg-accent p-3 text-center font-semibold">
          {stageChanged ? `식물이 자랐어요! 이제 "${stageFromPoints(grown.after)}" 단계예요 🎉` : '식물이 자랐어요! 포인트 +1'}
        </div>
      )}

      <PlantView points={plant.points} />

      {followDue && (
        <Link to="/reflect?kind=followup">
          <Card className="border-primary text-sm">
            <span className="font-semibold text-primary">2주가 지났어요.</span> 처음과 같은 질문으로 지금의 나를 돌아볼까요? →
          </Card>
        </Link>
      )}

      {todayCheckIn ? (
        <>
          <Card className="flex flex-col gap-1">
            <div className="text-sm text-muted">오늘의 상태</div>
            <div>
              {calmEmoji(todayCheckIn.calm)} {[...todayCheckIn.feelings, needLabel(todayCheckIn.need)].join(' · ')}
            </div>
          </Card>
          {top && (
            <section className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold text-muted">지금 해보면 좋을 활동</h2>
              <MissionCard mission={top.mission} reasons={top.reasons} />
              <Link to="/missions" className="text-center text-sm text-muted underline">
                다른 활동 보기
              </Link>
            </section>
          )}
        </>
      ) : (
        <Card className="flex flex-col gap-3">
          <div>오늘 마음은 어떤가요?</div>
          <Link to="/checkin">
            <Button full>오늘의 상태 확인하기</Button>
          </Link>
        </Card>
      )}
    </div>
  )
}
