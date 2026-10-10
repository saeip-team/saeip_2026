// 기록: 이번 달 날씨 달력(날짜 칸에 날씨, 미션 한 날엔 날짜에 연초록 형광펜, 오늘은 진하게, 누른 날엔 초록 동그라미) + 새 잎의 맞춤 한 마디 + 날짜별 그림일기 장
// 일기 장 맨 아래엔 그날 바람 편지로 건넨 말이 우표째 붙어 있음 (우체통이 따로 놀지 않게)
// TODO(개발): 달 이동, 기록 수정·삭제
import { useState } from 'react'
import { Link } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import { StampMark } from '../components/LetterPaper'
import MoodIcon from '../components/MoodIcon'
import PageHeader from '../components/PageHeader'
import Scribble from '../components/Scribble'
import ReplyArrow from '../components/ReplyArrow'
import PlantCharacter from '../components/PlantCharacter'
import Speech from '../components/Speech'
import PictureBox, { Caption } from '../components/diary/PictureBox'
import WeatherCircles from '../components/diary/WeatherCircles'
import Sticker from '../components/Sticker'
import { emotionMeta } from '../data/emotions'
import { CATEGORY_META } from '../data/mockData'
import { replyIcon } from '../data/replies'
import { currentMood, getMission, getPlant, listCheckIns, listInbox, listMissionLogs, listSentLetters, todayKey } from '../data/store'
import { calendarSays } from '../data/voice'
import type { CheckIn, Emotion, InboxLetter, MissionLog, SentLetter } from '../data/types'

const DOW = ['월', '화', '수', '목', '금', '토', '일']

export default function Journal() {
  const checkIns = listCheckIns()
  const logs = listMissionLogs()
  const letters = listSentLetters()
  // 받은 편지는 열어본 것만 그날 일기 장에 (우체통엔 이번 주 것만 남고 지난 건 여기서 봄)
  const received = listInbox().filter((l) => l.read)
  const [selected, setSelected] = useState<string | null>(null)

  // 날짜별 마지막 체크인 날씨
  const moodByDay = new Map<string, Emotion>()
  for (const c of checkIns) moodByDay.set(c.date, c.emotion)
  const missionDays = new Map(logs.map((l) => [todayKey(new Date(l.completedAt)), l.missionId] as const))

  // 이번 달 달력
  const now = new Date()
  const first = new Date(now.getFullYear(), now.getMonth(), 1)
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const lead = (first.getDay() + 6) % 7
  const cells: (string | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: days }, (_, i) => todayKey(new Date(now.getFullYear(), now.getMonth(), i + 1))),
  ]

  // 날짜별로 체크인 + 활동 묶기 (최신 날짜 먼저)
  const dates = [...new Set([...checkIns.map((c) => c.date), ...missionDays.keys(), ...letters.map((l) => todayKey(new Date(l.sentAt))), ...received.map((l) => todayKey(new Date(l.arrivedAt)))])]
    .filter((d) => !selected || d === selected)
    .sort()
    .reverse()

  return (
    <div>
      <PageHeader title="기록" />
      <div className="flex flex-col gap-8 px-5 pb-8">
        <section className="sketch px-3 pb-3 pt-3 [--sketch-fill:#fffefa] [--sketch-w:2.5px]">
          <div className="flex items-baseline justify-between px-1">
            <h2 className="text-[24px] font-bold">{now.getMonth() + 1}월</h2>
            {selected && (
              <button onClick={() => setSelected(null)} className="text-[18px] text-muted underline underline-offset-4">
                다 보기
              </button>
            )}
          </div>
          <div className="mt-2 grid grid-cols-7 text-center">
            {DOW.map((d) => (
              <span key={d} className="pb-1 text-[18px] text-muted">
                {d}
              </span>
            ))}
            {cells.map((d, i) => {
              if (!d) return <span key={`e${i}`} />
              const mood = moodByDay.get(d)
              const on = selected === d
              const isToday = d === todayKey()
              return (
                <button
                  key={d}
                  onClick={() => setSelected(on ? null : d)}
                  aria-label={`${Number(d.slice(-2))}일${mood ? `, ${emotionMeta(mood).weather}` : ''}`}
                  aria-pressed={on}
                  className="relative flex h-14 flex-col items-center justify-center"
                >
                  {on && <Scribble className="inset-0.5 size-[calc(100%-4px)] text-primary" />}
                  {mood ? (
                    <>
                      <BrandIcon name={emotionMeta(mood).icon} className="h-6 bg-text" />
                      <span className={`text-[15px] leading-none ${missionDays.has(d) ? 'marker-leaf' : ''} ${isToday ? 'font-bold text-text' : missionDays.has(d) ? 'text-text' : 'text-muted'}`}>{Number(d.slice(-2))}</span>
                    </>
                  ) : (
                    <span className={`text-[18px] ${missionDays.has(d) ? 'marker-leaf' : ''} ${isToday ? 'font-bold text-text' : missionDays.has(d) ? '' : 'text-muted/60'}`}>{Number(d.slice(-2))}</span>
                  )}
                </button>
              )
            })}
          </div>
        </section>

        {/* 이번 달 기록을 보고 새 잎이 매번 다르게 한 마디 */}
        {/* 기록이 하나도 없으면 아래 빈 화면 말풍선만 (말풍선 두 개 겹치지 않게) */}
        {(dates.length > 0 || selected) && <Speech className="mx-auto max-w-[90%]">{calendarSays(checkIns, now)}</Speech>}

        {dates.length === 0 &&
          (selected ? (
            <p className="py-6 text-center text-[20px] text-muted">이 날은 비어 있어</p>
          ) : (
            // 처음 쓰는 사람: 빈 일기장 대신 새 잎이 첫 장을 같이 채우자고 함
            <div>
              <PictureBox mood={currentMood()} className="pb-4 pt-10">
                <Speech className="max-w-full" typing>
                  {'아직 첫 장이 비어 있어.\n오늘 날씨부터 같이 적어볼까?'}
                </Speech>
                <div className="mt-3 w-full">
                  <PlantCharacter stage={getPlant().stage} size={{ sprout: 'w-[36%]', other: 'h-24' }} />
                </div>
              </PictureBox>
              <Link to="/checkin" className="block">
                <Caption className="font-bold text-primary">오늘 날씨 적으러 가기 →</Caption>
              </Link>
            </div>
          ))}

        {dates.map((date) => (
          <DiaryPage
            key={date}
            date={date}
            checkIns={checkIns.filter((c) => c.date === date)}
            logs={logs.filter((l) => todayKey(new Date(l.completedAt)) === date)}
            letters={letters.filter((l) => todayKey(new Date(l.sentAt)) === date).reverse()}
            received={received.filter((l) => todayKey(new Date(l.arrivedAt)) === date)}
          />
        ))}
      </div>
    </div>
  )
}

/** 하루 = 그림일기 한 장 */
function DiaryPage({
  date,
  checkIns,
  logs,
  letters,
  received,
}: {
  date: string
  checkIns: CheckIn[]
  logs: MissionLog[]
  letters: SentLetter[]
  received: InboxLetter[]
}) {
  const d = new Date(date)
  const last = checkIns[checkIns.length - 1]
  return (
    <article className="sketch sketch-alt px-4 pb-4 pt-3 [--sketch-fill:#fffefa]">
      {/* 그림일기 머리: 날짜 + 날씨 동그라미 */}
      <header className="flex items-center justify-between gap-2 border-b-2 border-text/80 pb-2">
        <p className="whitespace-nowrap text-[20px] font-bold">
          {d.getMonth() + 1}월 {d.getDate()}일 <span className="font-normal">{d.toLocaleDateString('ko-KR', { weekday: 'short' })}</span>
        </p>
        <WeatherCircles mood={last?.emotion ?? null} small />
      </header>

      {last && [last].map((c) => (
        <p key={c.id} className="mt-2 text-[21px]">
          {emotionMeta(c.emotion).weather}
          {c.feelings.length > 0 && ` (${c.feelings.join(', ')})`}
          {c.memo && <span className="block text-muted">왜냐면 {c.memo}</span>}
        </p>
      ))}

      {logs.map((l) => {
        const m = getMission(l.missionId)
        return (
          <div key={l.id} className="mt-3">
            {/* 그날 그린 그림은 그림일기 그림 칸처럼 굵은 손그림 네모 안에 */}
            {l.photo && (
              <div className="sketch mb-1 p-1.5 [--sketch-fill:#fff] [--sketch-w:2.5px]">
                <img src={l.photo} alt={`${m?.title ?? '활동'} 그림`} className="w-full object-cover" />
              </div>
            )}
            <p className="mt-2 flex items-center gap-2 text-[21px]">
              {m && <Sticker name={CATEGORY_META[m.category].icon} seed={l.id} className="h-6" />}
              {m?.title ?? '활동'}
            </p>
            {/* 해보기 전 날씨 → 해본 뒤 날씨: 한 줄 따로, 날씨 이름까지. 개었으면 "개었어!", 흐려졌으면 "흐려졌어" */}
            <WeatherChange before={l.emotionBefore} after={l.emotionAfter} />
            {l.reflection && (
              <p className="ruled text-[20px]">
                <span className="text-muted">{m?.reflect} </span>
                {l.reflection}
              </p>
            )}
            {l.shared && <p className="text-[17px] text-primary">나눔에 올렸어</p>}
          </div>
        )
      })}

      {received.length > 0 && (
        <section className="mt-4 border-t-2 border-dashed border-line pt-3">
          <p className="text-[18px] text-muted">바람이 데려온 말</p>
          {received.map((l) => (
            <div key={l.id} className="mt-2 flex gap-3 border-b border-dashed border-line pb-3 last:border-b-0 last:pb-0">
              <StampMark stamp={l.stamp} className="mt-1 size-10 shrink-0 scale-90 [&>*]:h-6" />
              <div className="min-w-0 flex-1">
                <p className="text-[21px] leading-snug">"{l.text}"</p>
                {l.myReply && (
                  <p className="mt-1 flex items-center gap-1.5 text-[19px] text-primary">
                    <ReplyArrow />
                    <BrandIcon name={replyIcon(l.myReply)} className="h-5 max-w-7 bg-primary" />
                    {l.myReply.mark}
                  </p>
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      {letters.length > 0 && (
        <section className="mt-4 border-t-2 border-dashed border-line pt-3">
          <p className="text-[18px] text-muted">{date === todayKey() ? '오늘 건넨 말' : '이 날 건넨 말'}</p>
          {letters.map((l) => (
            <div key={l.id} className="mt-2 flex gap-3 border-b border-dashed border-line pb-3 last:border-b-0 last:pb-0">
              <StampMark stamp={l.stamp} className="mt-1 size-10 shrink-0 scale-90 [&>*]:h-6" />
              <div className="min-w-0 flex-1">
                <p className="text-[21px] leading-snug">"{l.text}"</p>
                {l.reply ? (
                  <p className="mt-1 flex items-center gap-1.5 text-[19px] text-primary">
                    <ReplyArrow />
                    <BrandIcon name={replyIcon(l.reply)} className="h-5 max-w-7 bg-primary" />
                    {l.reply.mark}
                  </p>
                ) : (
                  <p className="mt-1 flex items-center gap-1.5 text-[18px] text-muted">
                    <ReplyArrow />
                    아직 답장 기다리는 중
                  </p>
                )}
              </div>
            </div>
          ))}
        </section>
      )}
    </article>
  )
}


/** 날씨 아이콘 + 이름 (미션 전후 한 줄에 씀) */
function WeatherStamp({ e, strong = false }: { e: Emotion; strong?: boolean }) {
  return (
    <span className="flex flex-col items-center gap-0.5">
      <MoodIcon emotion={e} />
      <span className={`text-[16px] leading-none ${strong ? 'font-bold text-text' : 'text-muted'}`}>{emotionMeta(e).weather}</span>
    </span>
  )
}

/** 미션 전후 날씨 한 줄: [전 날씨] ↷ [후 날씨] 개었어! */
function WeatherChange({ before, after }: { before: Emotion | null; after: Emotion }) {
  const changed = before !== null && before !== after
  return (
    <div className="mt-2 flex items-end gap-3 pl-8">
      {changed ? (
        <>
          <WeatherStamp e={before!} />
          <HopArrow />
          <WeatherStamp e={after} strong />
          <span className={`mb-1 text-[18px] ${after > before! ? 'font-bold text-primary' : 'text-muted'}`}>{after > before! ? '개었어!' : '흐려졌어'}</span>
        </>
      ) : (
        <>
          <WeatherStamp e={after} />
          {before !== null && <span className="mb-1 text-[18px] text-muted">그대로</span>}
        </>
      )}
    </div>
  )
}

/** 해보기 전 날씨에서 해본 뒤 날씨로 폴짝 넘어가는 손그림 화살표 */
function HopArrow() {
  return (
    <svg viewBox="0 0 30 20" className="mb-4 h-6 w-10 text-primary" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-label="에서" style={{ filter: 'url(#wobble)' }}>
      <path d="M3 16C7 4 19 2 26 12" />
      <path d="M20.5 11.5l5.8 1.2 1-5.6" />
    </svg>
  )
}
