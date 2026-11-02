// 미션: 이번 주 추천 미션 하나 + 해볼 만한 다른 미션
// 추천은 store.recommendMissions: 지금 할 수 있는 미션 중 날마다 랜덤으로 하나. 이유 설명 대신 새 잎이 권하는 말로
// 아래 "나의 선호도": 미션 끝에 준 의미도·마음 점수 평균. 안 해본 건 해보자고 권함
// TODO(개발): 주차 전환
import { Link } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import MissionCard from '../components/MissionCard'
import PageHeader from '../components/PageHeader'
import Speech from '../components/Speech'
import PictureBox, { Caption } from '../components/diary/PictureBox'
import { CATEGORY_META, CURRENT_WEEK } from '../data/mockData'
import { currentMood, getUser, inviteFor, isOffTime, missionPreferences, recommendMissions } from '../data/store'
import { missionSays } from '../data/voice'

export default function Missions() {
  const hasPlant = getUser()?.hasPlant ?? true
  const mood = currentMood()
  const { top, rest } = recommendMissions()

  return (
    <div>
      <PageHeader title={`${CURRENT_WEEK}주차 미션`} />
      <div className="flex flex-col gap-6 px-5 pb-8 pt-2">
        {/* 그림 칸: 새 잎이 권하는 오늘 미션 (오늘 화면과 같은 그림일기 한 칸) */}
        {top && (
          <Link to={`/missions/${top.mission.id}`} state={{ entry: 'recommend' }} className="block" aria-label={`${top.mission.title} 해보기`}>
            <PictureBox mood={mood}>
              <Speech className="max-w-full" typing>
                {missionSays(mood, inviteFor(top.mission))}
              </Speech>
              <span className="anim-wiggle mt-6 inline-flex">
                <BrandIcon name={CATEGORY_META[top.mission.category].icon} className="anim-breathe h-24 max-w-32 bg-primary" />
              </span>
              <span className="mt-3 text-[18px] text-muted">오늘의 추천 미션</span>
              <span className="text-[24px] font-bold leading-tight">{top.mission.title}</span>
            </PictureBox>
            <Caption className="font-bold text-primary decoration-primary">좋아, 해볼래 →</Caption>
          </Link>
        )}

        <section className="mt-4">
          <h2 className="text-[20px] text-muted">해볼 만한 다른 미션</h2>
          {rest.map((m) => (
            <MissionCard
              key={m.id}
              mission={m}
              entry="list"
              dim={(m.needsPlant && !hasPlant) || isOffTime(m)}
              note={m.needsPlant && !hasPlant ? '식물과 함께' : isOffTime(m) ? '낮에 하기 좋아' : undefined}
            />
          ))}
        </section>

        <PreferenceSection />
      </div>
    </div>
  )
}

/** 나의 선호도: 해본 미션은 점수 평균(의미 높은 순), 점수 없이 해본 것, 안 해본 것 순서 */
function PreferenceSection() {
  const prefs = missionPreferences()
  const rated = prefs.filter((p) => p.meaning !== null || p.okay !== null).sort((a, b) => (b.meaning ?? 0) - (a.meaning ?? 0) || (b.okay ?? 0) - (a.okay ?? 0))
  const unrated = prefs.filter((p) => p.count > 0 && p.meaning === null && p.okay === null)
  const untried = prefs.filter((p) => p.count === 0)
  const fmt = (v: number | null) => (v === null ? '-' : Number.isInteger(v) ? String(v) : v.toFixed(1))

  return (
    <section className="mt-4">
      <h2 className="text-[24px] font-bold">나의 선호도</h2>
      <p className="text-[18px] text-muted">5점 만점</p>
      <ul className="mt-2 flex flex-col">
        {rated.map(({ mission: m, count, meaning, okay }) => (
          <li key={m.id}>
            <Link to={`/missions/${m.id}`} state={{ entry: 'list' }} className="flex items-center gap-3 border-b-2 border-dashed border-line py-3 active:opacity-70">
              <BrandIcon name={CATEGORY_META[m.category].icon} className="h-7 w-9 max-w-none shrink-0 bg-text" />
              <span className="min-w-0 flex-1">
                <span className="block text-[21px] leading-snug">{m.title}</span>
                <span className="block text-[17px] text-muted">{count}번 해봤어</span>
              </span>
              <span className="shrink-0 text-right text-[18px] leading-tight tabular-nums">
                <span className="block">
                  의미 <b className="text-[22px] text-primary">{fmt(meaning)}</b>
                </span>
                <span className="block">
                  마음 <b className="text-[22px]">{fmt(okay)}</b>
                </span>
              </span>
            </Link>
          </li>
        ))}
        {unrated.map(({ mission: m, count }) => (
          <li key={m.id}>
            <Link to={`/missions/${m.id}`} state={{ entry: 'list' }} className="flex items-center gap-3 border-b-2 border-dashed border-line py-3 active:opacity-70">
              <BrandIcon name={CATEGORY_META[m.category].icon} className="h-7 w-9 max-w-none shrink-0 bg-text" />
              <span className="min-w-0 flex-1">
                <span className="block text-[21px] leading-snug">{m.title}</span>
                <span className="block text-[17px] text-muted">{count}번 해봤는데 점수는 안 남겼어</span>
              </span>
            </Link>
          </li>
        ))}
        {untried.map(({ mission: m }) => (
          <li key={m.id}>
            <Link to={`/missions/${m.id}`} state={{ entry: 'list' }} className="flex items-center gap-3 border-b-2 border-dashed border-line py-3 active:opacity-70">
              <BrandIcon name={CATEGORY_META[m.category].icon} className="h-7 w-9 max-w-none shrink-0 bg-cloud" />
              <span className="min-w-0 flex-1">
                <span className="block text-[21px] leading-snug text-muted">{m.title}</span>
                <span className="block text-[17px] text-primary">아직 안 해봤어. 한번 해볼까?</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
