// 오늘: 그림일기 한 장 — 큰 날짜 + 날씨 칸 → 새 잎의 말풍선 → 오늘 할 돌봄 하나 → 이번 주 스티커
// 말풍선이 안내를 대신함: 날씨 적기 전엔 "날씨부터 알려줄래?", 적고 나면 그 날씨에 맞게, 일주일 되면 돌아보기
// 레퍼런스: grug(빈칸·손글씨), Bears Gratitude(큰 날짜·스티커 보상), 하루콩(탭 몇 번, 아이콘 달력)
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import MissionCard from '../components/MissionCard'
import PlantFace from '../components/PlantFace'
import WindGusts from '../components/WindGusts'
import PictureBox, { Caption } from '../components/diary/PictureBox'
import WeatherCircles, { WeatherDoodle } from '../components/diary/WeatherCircles'
import Speech from '../components/Speech'
import { emotionMeta } from '../data/emotions'
import { STAGE_ICON, STAGE_THRESHOLDS, pointsToNextStage, stageFromPoints } from '../data/plant'
import {
  daysSinceLastVisit,
  getGuideProgress,
  getMission,
  getPlant,
  getTodayCheckIn,
  isReflectionDue,
  listCheckIns,
  listMissionLogs,
  listReflections,
  recommendMissions,
  sentLetterToday,
  unreadLetter,
  thisWeekKeys,
  todayKey,
} from '../data/store'
import { PAT_LINES, homeSays, untilNext } from '../data/voice'

interface HomeState {
  grown?: { before: number; after: number }
  toast?: string
}

const DAY = ['월', '화', '수', '목', '금', '토', '일']

export default function Home() {
  const [pat, setPat] = useState<(typeof PAT_LINES)[number] | null>(null)
  const [patCount, setPatCount] = useState(0)
  const plant = getPlant()
  const todayCheckIn = getTodayCheckIn()
  const state = useLocation().state as HomeState | null
  const grown = state?.grown
  const grewTo = grown && stageFromPoints(grown.before) !== stageFromPoints(grown.after) ? stageFromPoints(grown.after) : null
  const { top } = recommendMissions()
  const today = todayKey()
  const logs = listMissionLogs()
  const doneToday = logs.filter((l) => todayKey(new Date(l.completedAt)) === today)
  const afterMood = doneToday.length ? doneToday[doneToday.length - 1].emotionAfter : null
  const mood = afterMood ?? todayCheckIn?.emotion ?? null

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
          newLetter: !!unreadLetter(),
          sentLetterToday: sentLetterToday(),
        })

  // 바람이 편지를 데려온 날: 바람 줄이 스치고 새 잎이 흔들림 + 우체통 바로 가기
  const windy = say.to === '/mail' && !pat

  const shownMood = afterMood ?? todayCheckIn?.emotion ?? null

  return (
    <div className="flex flex-col pb-10">
      {/* 그림일기 한 장 (초등학교 그림일기장처럼). 오늘 화면은 줄 없는 종이 한 장 (그림 칸 네모가 칸을 나눔)
          날짜 + 날씨 동그라미 → 굵은 손그림 네모 안에 새 잎 그림 → 아래 밑줄 위에 한 줄 */}
      <div className="px-5 pb-2 pt-[max(env(safe-area-inset-top),16px)]">
        <header className="flex items-center justify-between gap-2 pt-3">
          <p className="whitespace-nowrap text-[20px] font-bold leading-none">
            {now.getMonth() + 1}월 {now.getDate()}일 <span className="font-normal">{now.toLocaleDateString('ko-KR', { weekday: 'long' })}</span>
          </p>
          {/* 날씨: 다섯 개 중 오늘 것에 동그라미 (안 적었으면 동그라미 없음). 누르면 날씨 적기 */}
          <Link
            to="/checkin"
            className="flex min-h-11 items-center gap-0.5"
            aria-label={shownMood ? `오늘 날씨 ${emotionMeta(shownMood).weather}, 다시 적기` : '오늘 날씨 적기'}
          >
            <WeatherCircles mood={shownMood} />
          </Link>
        </header>

        {/* 그림 칸: 굵은 손그림 네모. 새 잎과 말풍선이 그림 */}
        {/* 그림 구석에 오늘 날씨를 작게 (아이들 그림일기 구석의 해처럼) */}
        <PictureBox className="mt-4" corner={shownMood && <WeatherDoodle mood={shownMood} />}>
          {pat ? (
            <Speech key={pat.text} className="anim-fade-up max-w-full">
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
              <Speech className="[&_.sketch]:[--sketch-line:var(--app-primary)]">{say.text}</Speech>
            </Link>
          ) : (
            <Speech className="max-w-full">{say.text}</Speech>
          )}
          <button
            onClick={() => {
              setPat(PAT_LINES[patCount % PAT_LINES.length])
              setPatCount((n) => n + 1)
            }}
            className="relative mt-5 flex w-full flex-col items-center"
            aria-label="새 잎 쓰다듬기"
          >
            {windy && (
              <span className="pointer-events-none absolute inset-0 overflow-hidden">
                <WindGusts className="absolute left-0 top-1 w-full text-soil" />
              </span>
            )}
            <span
              key={`${plant.stage}-${patCount}`}
              className={`relative inline-flex ${plant.stage === '새싹' ? 'w-[50%]' : 'h-36'} max-w-[50%] ${grown || patCount ? 'anim-grow' : windy ? 'anim-sway' : 'anim-wiggle'}`}
            >
              <BrandIcon name={STAGE_ICON[plant.stage]} className={`${plant.stage === '새싹' ? 'w-full' : 'h-full'} max-w-full bg-primary`} />
              {/* 쓰다듬으면 말에 따라 표정이 바뀜 */}
              {pat && <PlantFace stage={plant.stage} face={pat.face} />}
            </span>
          </button>
          {/* 땅 + 풀 몇 가닥 */}
          <svg aria-hidden viewBox="0 0 240 18" className="-mt-1 h-4 w-[72%] text-soil" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" style={{ filter: 'url(#wobble)' }}>
            <path d="M4 12c26-4 48 3 76-1s48-3 78 0 48 3 78-2" />
            <path d="M34 11l-3-7M37 11l2-6M188 10l-2-6M191 10l3-5M196 10l1-3" stroke="var(--app-primary)" strokeWidth="2" />
          </svg>
        </PictureBox>

        {/* 그림 아래 한 줄: 다음 단계까지 남은 날 (그림일기 아래 글 칸처럼 밑줄 한 줄 위에) */}
        <Link to="/me" className="block">
          <Caption>{untilNext(left, nextStage)}</Caption>
        </Link>
      </div>
      <div className="flex flex-col px-5">
        {/* 오늘의 미션 */}
        <section className="mt-10">
          {inProgressMission ? (
            <>
              <p className="text-[20px] text-muted">이어서 하기</p>
              <MissionCard mission={inProgressMission} to={`/missions/${inProgressMission.id}/go`} />
            </>
          ) : doneToday.length > 0 ? (
            <>
              <p className="text-[20px] text-muted">오늘 한 미션</p>
              {doneToday.map((l) => {
                const m = getMission(l.missionId)
                return m ? <MissionCard key={l.id} mission={m} /> : null
              })}
              <Link to="/missions" className="mt-1 inline-block text-[19px] text-muted underline underline-offset-4">
                하나 더 해볼까?
              </Link>
            </>
          ) : (
            top && (
              <>
                <p className="text-[20px] text-muted">오늘의 미션</p>
                <MissionCard mission={top.mission} />
              </>
            )
          )}
        </section>

        {/* 이번 주: 날씨 적은 날엔 날씨, 미션 한 날엔 연초록 형광펜, 오늘은 진하게 (기록 달력과 같은 표기) */}
        <section className="mt-8">
          <p className="text-[20px] text-muted">이번 주</p>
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
                    className={`text-[18px] ${mm ? 'marker-leaf' : ''} ${d === today ? 'font-bold text-text' : mm ? 'text-text' : 'text-muted'}`}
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
