// 미션: 이번 주 추천 미션 하나 + 나머지는 활동 종류(식물·산책·감각·대화)별로 나눠서
// 추천은 store.recommendMissions: 관심 활동 0.8 / 다른 활동 0.2, 여러 개 해본 뒤엔 점수 높은 것 또는 안 해본 것. 이유 설명 대신 새 잎이 권하는 말로
// 아래 "나의 선호도": 미션 끝에 준 의미도·마음 점수 평균. 안 해본 건 해보자고 권함
// TODO(개발): 주차 전환
import { Link } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import MissionCard from '../components/MissionCard'
import PageHeader from '../components/PageHeader'
import Speech from '../components/Speech'
import PictureBox, { Caption } from '../components/diary/PictureBox'
import { ACTIVITIES, CATEGORY_META, CURRENT_WEEK } from '../data/mockData'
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
          <Link to={`/missions/${top.mission.id}`} state={{ entry: 'recommend' }} data-help="recommend" className="block" aria-label={`${top.mission.title} 해보기`}>
            <PictureBox mood={mood}>
              <Speech className="max-w-full" typing>
                {top.kind === 'untried'
                  ? '안 해본 이 활동은 어때?'
                  : top.kind === 'best'
                    ? '네가 제일 의미 있었다고 한 거야.\n오늘 또 해볼까?'
                    : missionSays(mood, inviteFor(top.mission))}
              </Speech>
              <span className="anim-wiggle mt-6 inline-flex">
                <BrandIcon name={CATEGORY_META[top.mission.category].icon} className="anim-breathe h-24 max-w-32 bg-primary" />
              </span>
              <span className="t-section mt-3">오늘의 추천 미션</span>
              <span className="t-title text-[22px]">{top.mission.title}</span>
            </PictureBox>
            <Caption action>좋아, 해볼래 →</Caption>
          </Link>
        )}

        {/* 나머지 미션: 아이콘(물방울·구름·해·바람) = 활동 종류별로 묶음. 미션이 없는 종류는 안 보임
            대화 칸 끝엔 특별 미션 "익명 편지"(우체통)가 늘 있음. 추천 미션도 자기 칸에 같이 나옴 */}
        {ACTIVITIES.map((cat) => {
          // 오늘 추천으로 뽑힌 미션도 자기 칸에 그대로 둠 (빠지면 '없어진 줄' 알아서)
          const ms = [...(top ? [top.mission] : []), ...rest].filter((m) => m.category === cat).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
          if (!ms.length && cat !== '대화') return null
          return (
            <section key={cat} className="mt-2" data-help={cat === '식물' ? 'categories' : cat === '대화' ? 'letter-mission' : undefined}>
              <h2 className="flex items-center gap-2 border-b-2 border-text pb-1.5">
                <BrandIcon name={CATEGORY_META[cat].icon} className="h-6 w-7 max-w-none bg-primary" />
                <span className="t-q">{cat}</span>
                <span className="t-meta">{CATEGORY_META[cat].hint}</span>
              </h2>
              {ms.map((m) => (
                <MissionCard
                  key={m.id}
                  mission={m}
                  entry="list"
                  dim={(m.needsPlant && !hasPlant) || isOffTime(m)}
                  note={m === top?.mission ? '오늘의 추천' : m.needsPlant && !hasPlant ? '식물과 함께' : isOffTime(m) ? '낮에 하기 좋아' : undefined}
                />
              ))}
              {cat === '대화' && <LetterMissionCard />}
            </section>
          )
        })}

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
    <section className="mt-4" data-help="prefs">
      <h2 className="t-q">나의 선호도</h2>
      <p className="t-desc">5점 만점</p>
      <ul className="mt-2 flex flex-col">
        {rated.map(({ mission: m, count, meaning, okay }) => (
          <li key={m.id}>
            <Link to={`/missions/${m.id}`} state={{ entry: 'list' }} className="flex items-center gap-3 border-b-2 border-dashed border-line py-3 active:opacity-70">
              <BrandIcon name={CATEGORY_META[m.category].icon} className="h-7 w-9 max-w-none shrink-0 bg-text" />
              <span className="min-w-0 flex-1">
                <span className="t-item block text-[16px]">{m.title}</span>
                <span className="t-desc block">{count}번 해봤어</span>
              </span>
              <span className="t-meta shrink-0 text-right">
                <span className="block">
                  의미 <b className="text-[18px] text-primary">{fmt(meaning)}</b>
                </span>
                <span className="block">
                  마음 <b className="text-[18px]">{fmt(okay)}</b>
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
                <span className="t-item block text-[16px]">{m.title}</span>
                <span className="t-desc block">{count}번 해봤는데 점수는 안 남겼어</span>
              </span>
            </Link>
          </li>
        ))}
        {untried.map(({ mission: m }) => (
          <li key={m.id}>
            <Link to={`/missions/${m.id}`} state={{ entry: 'list' }} className="flex items-center gap-3 border-b-2 border-dashed border-line py-3 active:opacity-70">
              <BrandIcon name={CATEGORY_META[m.category].icon} className="h-7 w-9 max-w-none shrink-0 bg-cloud" />
              <span className="min-w-0 flex-1">
                <span className="t-item block text-[16px] text-muted">{m.title}</span>
                <span className="t-desc block text-primary">아직 안 해봤어. 한번 해볼까?</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** 특별 미션: 익명 편지 (우체통). 다른 미션을 한 날에만 우표가 있어서 보낼 수 있음
 *  우표가 없으면 편지 쓰기 화면에서 "우체통 미션은 특별 미션이야. 다른 활동을 해야 우표를 받을 수 있어." */
function LetterMissionCard() {
  return (
    <Link to="/mail/write" className="flex items-center gap-4 border-b-2 border-dashed border-line py-3.5 active:opacity-70">
      <span className="flex w-12 shrink-0 justify-center">
        <BrandIcon name="wind" className="h-9 max-w-full bg-text" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="t-item flex items-center gap-1.5">
          익명 편지
          <span className="rounded-full bg-sun px-2 py-0.5 text-[11px] font-bold text-text">특별 미션</span>
        </span>
        <span className="t-desc block">오늘 듣고 싶었던 말, 누군가한테 건네기</span>
      </span>
    </Link>
  )
}
