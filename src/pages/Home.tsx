// 오늘: 그림일기 한 장 — 큰 날짜 + 날씨 칸 → 새 잎의 말풍선 → 오늘 할 돌봄 하나 → 이번 주 스티커
// 말풍선이 안내를 대신함: 날씨 적기 전엔 "날씨부터 알려줄래?", 적고 나면 그 날씨에 맞게, 새 달이 되면 마음 키 재기
// 레퍼런스: grug(빈칸·손글씨), Bears Gratitude(큰 날짜·스티커 보상), 하루콩(탭 몇 번, 아이콘 달력)
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import MissionCard from '../components/MissionCard'
import WindGusts from '../components/WindGusts'
import PictureBox, { Caption } from '../components/diary/PictureBox'
import MoodIcon from '../components/MoodIcon'
import PlantCharacter from '../components/PlantCharacter'
import Speech from '../components/Speech'
import { emotionMeta } from '../data/emotions'
import { STAGE_THRESHOLDS, pointsToNextStage, stageFromPoints } from '../data/plant'
import {
  clearNotice,
  currentMood,
  daysSinceLastVisit,
  getGuideProgress,
  getMission,
  getPlant,
  getTodayCheckIn,
  isReflectionDue,
  listCheckIns,
  listMissionLogs,
  listReflections,
  peekNotice,
  recommendMissions,
  sentLetterToday,
  thisWeekKeys,
  todayKey,
} from '../data/store'
import { cachedInbox, fetchInbox } from '../data/letters'
import { timeOfDay } from '../data/time'
import { type PatLine, homeSays, patLine, rubLine, untilNext } from '../data/voice'

interface HomeState {
  grown?: { before: number; after: number }
  toast?: string
}

const DAY = ['월', '화', '수', '목', '금', '토', '일']

export default function Home() {
  const [pat, setPat] = useState<PatLine | null>(null)
  const [patCount, setPatCount] = useState(0)
  const plant = getPlant()
  const todayCheckIn = getTodayCheckIn()
  const state = useLocation().state as HomeState | null
  const grown = state?.grown
  const grewTo = grown && stageFromPoints(grown.before) !== stageFromPoints(grown.after) ? stageFromPoints(grown.after) : null
  // 산책 등 타이머 미션을 앱이 대신 "한 걸로" 적어뒀으면 한 번 알려줌 (store.settleStaleGuide)
  const [notice] = useState(peekNotice)
  useEffect(() => clearNotice(), [])
  // 새 편지 표시: 기기 캐시 먼저, 서버 배달(fetchInbox) 뒤 갱신
  const [newLetter, setNewLetter] = useState(() => cachedInbox().some((l) => !l.read))
  useEffect(() => {
    let alive = true
    void fetchInbox().then((list) => {
      if (alive) setNewLetter(list.some((l) => !l.read))
    })
    return () => {
      alive = false
    }
  }, [])
  const { top } = recommendMissions()
  const today = todayKey()
  const logs = listMissionLogs()
  const doneToday = logs.filter((l) => todayKey(new Date(l.completedAt)) === today)
  const mood = currentMood()

  const week = thisWeekKeys()
  const checked = new Map(listCheckIns().map((c) => [c.date, c.emotion] as const))
  const missionByDay = new Map(logs.map((l) => [todayKey(new Date(l.completedAt)), l.missionId] as const))
  const now = new Date()
  const inProgress = getGuideProgress()
  const inProgressMission = inProgress ? getMission(inProgress.missionId) : undefined
  const left = pointsToNextStage(plant.points)
  const nextStage = STAGE_THRESHOLDS[STAGE_THRESHOLDS.findIndex((t) => t.stage === plant.stage) + 1]?.stage

  const say =
    state?.toast && !grown
      ? { text: state.toast }
      : notice && !grown
      ? { text: notice }
      : homeSays({
          date: today,
          mood,
          checkedIn: !!todayCheckIn,
          doneToday: doneToday.length > 0,
          grewTo,
          grewToday: !!grown && grown.after > grown.before && !grewTo,
          away: daysSinceLastVisit(),
          reflectionDue: isReflectionDue(),
          firstReflection: listReflections().length === 0,
          newLetter,
          sentLetterToday: sentLetterToday(),
        })

  // 바람이 편지를 데려온 날: 바람 줄이 스치고 새 잎이 흔들림 + 우체통 바로 가기
  const windy = say.to === '/mail' && !pat

  const shownMood = mood

  return (
    <div className="flex flex-col pb-10">
      {/* 공책 위에 붙인 그림일기 한 장: 큰 날짜, 날씨 칸 → 흰 속지 그림 칸(새 잎이 살아 움직임) → 밑줄 한 줄 */}
      <div className="px-5 pb-2 pt-[max(env(safe-area-inset-top),16px)]">
        {/* 그림일기 머리: 큰 날짜 칸 + 날씨 칸 (공책 위에 손으로 그린 네모) */}
        <header className="flex items-stretch gap-3 pt-2">
          <div className="sketch flex flex-1 items-center gap-3 px-4 py-2 [--sketch-fill:#fffefa]">
            <span className="text-[40px] font-bold leading-none tabular-nums">{now.getDate()}</span>
            <span className="text-[15px] font-medium leading-tight">
              {now.getMonth() + 1}월
              <br />
              {now.toLocaleDateString('ko-KR', { weekday: 'long' })}
            </span>
          </div>
          <Link
            to="/checkin"
            className="sketch sketch-alt flex w-24 flex-col items-center justify-center gap-0.5 py-2 [--sketch-fill:#fffefa]"
            aria-label={shownMood ? `오늘 날씨 ${emotionMeta(shownMood).weather}, 다시 적기` : '오늘 마음 날씨 적기'}
          >
            <span className="t-meta">날씨</span>
            {shownMood ? (
              <span key={shownMood} className="anim-pop inline-flex">
                <MoodIcon emotion={shownMood} />
              </span>
            ) : (
              <span className="h-9 w-12 border-b-2 border-dashed border-text/40" />
            )}
          </Link>
        </header>

        {/* 그림 칸: 굵은 손그림 네모. 새 잎과 말풍선이 그림 */}
        {/* 그림 구석에 오늘 날씨를 작게 (아이들 그림일기 구석의 해처럼) */}
        <PictureBox className="mt-4" mood={shownMood}>
          {pat ? (
            <Speech key={pat.text} className="max-w-full" typing>
              {pat.text}
            </Speech>
          ) : windy ? (
            <Link to="/mail" className="max-w-full">
              <Speech className="[&_.sketch]:[--sketch-line:var(--app-primary)]">
                {say.text}
                <span className="mt-1 flex items-center justify-center gap-1 font-bold text-primary underline underline-offset-4">
                  <MailboxIcon />
                  우체통 열어볼래?
                </span>
              </Speech>
            </Link>
          ) : say.to ? (
            <Link to={say.to} className="max-w-full">
              <Speech key={say.text} className="[&_.sketch]:[--sketch-line:var(--app-primary)]" typing>
                {say.text}
              </Speech>
            </Link>
          ) : (
            <Speech key={say.text} className="max-w-full" typing>
              {say.text}
            </Speech>
          )}
          <div className="relative mt-5 w-full">
            {windy && (
              <span className="pointer-events-none absolute inset-0 overflow-hidden">
                <WindGusts className="absolute left-0 top-1 w-full text-soil" />
              </span>
            )}
            {/* 새 잎: 숨 쉬고 깜빡이고, 톡 하면 통 + 하트, 문지르면 간지러워함 */}
            <PlantCharacter
              stage={plant.stage}
              face={pat?.face}
              windy={windy}
              popIn={!!grown && !patCount}
              celebrate={!!grewTo}
              stretch={timeOfDay() === 'morning'}
              idleFace={timeOfDay() === 'night' ? 'sleepy' : null}
              onPat={() => {
                const next = patLine(shownMood, pat?.text)
                setPat(next)
                setPatCount((n) => n + 1)
                return next
              }}
              onRub={() => setPat(rubLine())}
            />
          </div>
          {/* 땅 + 풀 몇 가닥 */}
          <svg aria-hidden viewBox="0 0 240 18" className={`-mt-1 h-4 w-[72%] text-soil ${grewTo ? 'anim-rumble' : ''}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" style={{ filter: 'url(#wobble)' }}>
            <path d="M4 12c26-4 48 3 76-1s48-3 78 0 48 3 78-2" />
            <path d="M34 11l-3-7M37 11l2-6M188 10l-2-6M191 10l3-5M196 10l1-3" stroke="var(--app-primary)" strokeWidth="2" />
          </svg>
          {/* 다음 단계까지 남은 날: 새 잎 그림 칸 안, 땅 바로 아래 (누르는 곳 아님) */}
          <p className="font-hand mt-2 text-center text-[17px] text-muted">{untilNext(left, nextStage)}</p>
        </PictureBox>

        {/* 그림 아래 한 줄: 누르면 미션 탭으로 */}
        <Link to="/missions" className="block">
          <Caption action>오늘의 미션 완료하기 →</Caption>
        </Link>
      </div>
      <div className="flex flex-col px-5">
        {/* 오늘의 미션 */}
        <section className="mt-10">
          {inProgressMission ? (
            <>
              <p className="t-section">이어서 하기</p>
              <MissionCard mission={inProgressMission} to={`/missions/${inProgressMission.id}/go`} />
            </>
          ) : doneToday.length > 0 ? (
            <>
              <p className="t-section">오늘 한 미션</p>
              {doneToday.map((l) => {
                const m = getMission(l.missionId)
                return m ? <MissionCard key={l.id} mission={m} entry="list" /> : null
              })}
              <Link to="/missions" className="mt-2 inline-block text-[15px] text-muted underline underline-offset-4">
                하나 더 해볼까?
              </Link>
            </>
          ) : (
            top && (
              <>
                <p className="t-section">오늘의 추천 미션</p>
                <MissionCard
                  mission={top.mission}
                  entry="recommend"
                  note={top.kind === 'untried' ? '안 해본 활동' : top.kind === 'best' ? '제일 의미 있었던 거' : undefined}
                />
              </>
            )
          )}
        </section>

        {/* 이번 주: 날씨 적은 날엔 날씨, 미션 한 날엔 연초록 형광펜, 오늘은 진하게 (기록 달력과 같은 표기) */}
        <section className="mt-8">
          <p className="t-section">이번 주</p>
          <ol className="mt-2 grid grid-cols-7">
            {week.map((d, i) => {
              const m = checked.get(d)
              const mission = missionByDay.get(d)
              const mm = mission ? getMission(mission) : undefined
              return (
                <li key={d} className="relative flex flex-col items-center gap-1">
                  <span className={`flex size-11 items-center justify-center ${d === today && !m ? 'sketch' : ''}`}>
                    {m ? <BrandIcon name={emotionMeta(m).icon} className="h-6 max-w-9 bg-text" /> : <span className="size-1.5 rounded-full bg-cloud" />}
                  </span>
                  <span
                    className={`text-[14px] ${mm ? 'marker-leaf' : ''} ${d === today ? 'font-bold text-text' : mm ? 'text-text' : 'text-muted'}`}
                    aria-label={mm ? `${DAY[i]}, ${mm.title} 했어` : undefined}
                  >
                    {DAY[i]}
                  </span>
                </li>
              )
            })}
          </ol>
        </section>
      </div>
    </div>
  )
}

/** 우체통 (탭 아이콘과 같은 손그림). 새 편지 말풍선 안에 */
function MailboxIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'url(#wobble)' }} aria-hidden>
      <path d="M4.5 10.5c0-3 2.4-5.4 5.4-5.4h4.4c2.9 0 5.2 2.4 5.2 5.3v8.3c-5 .3-10 .3-15 0z" />
      <path d="M9.8 5.2c2.6.1 4.6 2.4 4.5 5.2v8.4M12 4.9V2.8h3.2" />
      <path d="M7 11.3h4.5" />
      <path d="M12 19v2.6" />
    </svg>
  )
}
