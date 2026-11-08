// 운영자 화면 — 02.gt_운영자대시보드 "운영자 핵심 질문" 순서대로 구성
//   참여: 얼마나 참여하나 / 활동: 어떤 활동 참여가 높고 낮은가 / 효과: 어떤 활동과 변화가 연결되나
//   감정체크인: 체크인이 이후 참여와 어떤 관계인가 / 변화: GT 공통 핵심성과(마음상태) 사전→최근
// TODO(개발): 백엔드 연결 후 동의한 참여자 전체 집계, 프로그램·워크숍 필터, 운영자 권한 확인
import BrandIcon from '../components/BrandIcon'
import Card from '../components/Card'
import PageHeader from '../components/PageHeader'
import { CATEGORY_META, WEEKLY_ITEMS } from '../data/mockData'
import type { ExperienceStep } from '../data/types'
import { listInbox, listSentLetters, getUser, listCheckIns, listMissionLogs, listMissions, listReflections, todayKey } from '../data/store'

function Section({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-[18px] font-bold leading-snug">{q}</h2>
      {children}
    </Card>
  )
}

function Bar({ value, max, tone = 'bg-primary' }: { value: number; max: number; tone?: string }) {
  return (
    <div className="sketch sketch-alt h-3.5 flex-1 overflow-hidden [--sketch-w:1.5px]">
      <div className={`h-full ${tone}`} style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
    </div>
  )
}

const STEP_ORDER: ExperienceStep[] = ['발견하기', '돌아보기', '나누기', '표현하기', '이어가기']

const signed = (n: number | null) => (n === null ? '–' : `${n > 0 ? '+' : ''}${n.toFixed(1)}`)

export default function Admin() {
  const user = getUser()
  const consented = !!user?.consent.weather
  const logs = consented ? listMissionLogs() : []
  const checkIns = consented ? listCheckIns() : []
  const reflections = consented ? listReflections() : []
  const sentLetters = listSentLetters()
  const inbox = listInbox()

  const checkInDays = new Set(checkIns.map((c) => c.date))
  const logDays = new Set(logs.map((l) => todayKey(new Date(l.completedAt))))
  const bothDays = [...checkInDays].filter((d) => logDays.has(d)).length

  const missions = listMissions()
  const perMission = missions.map((m) => {
    const ls = logs.filter((l) => l.missionId === m.id)
    // 자동으로 적어둔 기록(auto)은 해본 뒤 날씨가 없어서 변화 계산에서 빠짐
    const paired = ls.filter((l) => l.emotionBefore !== null && l.emotionAfter !== null)
    const delta = paired.length ? paired.reduce((s, l) => s + ((l.emotionAfter ?? 0) - (l.emotionBefore ?? 0)), 0) / paired.length : null
    const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
    const meaning = avg(ls.flatMap((l) => (l.meaning ? [l.meaning] : [])))
    const okay = avg(ls.flatMap((l) => (l.okay ? [l.okay] : [])))
    return { m, count: ls.length, delta, meaning, okay, shared: ls.filter((l) => l.shared).length }
  })
  const maxCount = Math.max(1, ...perMission.map((p) => p.count))

  // 건너뛰기 맥락 (멘토 피드백: 건너뛰었다고 바로 낮은 선호로 보지 않기)
  //   둘러보기로 보이는 것 = 처음 쓴 날, 또는 같은 날 15분 안에 미션을 몰아서 2개 이상 한 경우
  const firstDay = logs.length ? todayKey(new Date(Math.min(...logs.map((l) => Date.parse(l.completedAt))))) : null
  const browsing = (l: (typeof logs)[number]) => {
    if (todayKey(new Date(l.completedAt)) === firstDay) return true
    const t = Date.parse(l.completedAt)
    return logs.some((o) => o.id !== l.id && Math.abs(Date.parse(o.completedAt) - t) < 15 * 60 * 1000)
  }
  const skipRows = missions
    .map((m) => {
      const ls = logs.filter((l) => l.missionId === m.id)
      const timerSkips = ls.filter((l) => l.skipped?.includes('timer'))
      return {
        m,
        done: ls.length,
        timer: timerSkips.length,
        browse: timerSkips.filter(browsing).length,
        fromRecommend: ls.filter((l) => l.entry === 'recommend').length,
        noReflect: ls.filter((l) => l.skipped?.includes('reflect')).length,
      }
    })
    .filter((r) => r.done > 0)

  const firstR = reflections[0]
  const lastR = reflections.length > 1 ? reflections[reflections.length - 1] : null

  return (
    <div>
      <PageHeader title="운영자 화면" back sub="그린테라피 측정체계 기준, 지금은 이 기기 기록만" />
      <div className="flex flex-col gap-5 px-5 pb-8">
        {!consented && (
          <p className="text-[16px]"><span className="marker">동의 안 함.</span>{' '}
            이 참여자는 집계에서 빠짐. '나' 탭에서 켜면 보임
          </p>
        )}

        <Section q="지금 얼마나 참여하고 있나?">
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { v: consented ? 1 : 0, l: '동의 참여자' },
              { v: checkInDays.size, l: '체크인한 날' },
              { v: logs.length, l: '완료한 활동' },
            ].map((s) => (
              <div key={s.l} className="py-1">
                <div className="text-[28px] font-bold leading-none">{s.v}</div>
                <div className="text-[15px] text-muted">{s.l}</div>
              </div>
            ))}
          </div>
          {logs.some((l) => l.auto) && (
            <p className="mt-2 text-[14px] text-muted">
              완료한 활동 중 {logs.filter((l) => l.auto).length}회는 타이머가 끝나고 돌아오지 않아 자동으로 적은 것 (해본 뒤 날씨 없음)
            </p>
          )}
        </Section>

        <Section q="어떤 활동의 참여가 높고 낮은가?">
          <ul className="flex flex-col gap-2.5">
            {perMission.map(({ m, count }) => (
              <li key={m.id} className="flex items-center gap-2 text-[15px]">
                <span className="flex w-6 shrink-0 justify-center">
                  <BrandIcon name={CATEGORY_META[m.category].icon} className="h-4 max-w-full bg-text" />
                </span>
                <span className="w-28 shrink-0 truncate">{m.title}</span>
                <Bar value={count} max={maxCount} />
                <span className="w-[72px] shrink-0 whitespace-nowrap text-right text-[15px] text-muted">
                  {count}회
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section q="5단계 경험 중 어디까지 하나?">
          <p className="text-[15px] text-muted">완료한 활동 기준, 단계별로 실제로 한 비율</p>
          <ul className="flex flex-col gap-2.5">
            {STEP_ORDER.map((st) => {
              const n = logs.filter((l) => l.steps.includes(st)).length
              return (
                <li key={st} className="flex items-center gap-3 text-[15px]">
                  <span className="w-20 shrink-0">{st}</span>
                  <Bar value={n} max={logs.length} />
                  <span className="w-[72px] shrink-0 text-right text-[15px] text-muted">
                    {n}/{logs.length}
                  </span>
                </li>
              )
            })}
          </ul>
        </Section>

        <Section q="어떤 활동 경험과 변화가 연결되는가?">
          <p className="text-[15px] text-muted">활동 전 날씨가 있는 기록만. 1~5단계 차이 평균</p>
          <ul className="flex flex-col text-[15px]">
            {perMission
              .filter((p) => p.delta !== null)
              .sort((a, b) => (b.delta ?? 0) - (a.delta ?? 0))
              .map(({ m, delta }) => (
                <li key={m.id} className="flex items-center justify-between border-b-2 border-dashed border-line py-2">
                  <span>{m.title}</span>
                  <span className={`font-semibold ${(delta ?? 0) > 0 ? 'text-primary' : 'text-muted'}`}>{signed(delta)}</span>
                </li>
              ))}
            {perMission.every((p) => p.delta === null) && <li className="text-muted">아직 짝지어진 기록 없음</li>}
          </ul>
        </Section>

        <Section q="어떤 활동이 의미 있었나?">
          <p className="text-[15px] text-muted">미션 끝 "얼마나 의미 있었어?", "마음은 괜찮아?" 1~5 평균</p>
          <ul className="flex flex-col text-[15px]">
            {perMission
              .filter((p) => p.meaning !== null || p.okay !== null)
              .sort((a, b) => (b.meaning ?? 0) - (a.meaning ?? 0))
              .map(({ m, meaning, okay }) => (
                <li key={m.id} className="flex items-center justify-between gap-2 border-b-2 border-dashed border-line py-2">
                  <span className="min-w-0 truncate">{m.title}</span>
                  <span className="shrink-0 tabular-nums">
                    의미 <b className="text-primary">{meaning?.toFixed(1) ?? '-'}</b> · 마음 <b>{okay?.toFixed(1) ?? '-'}</b>
                  </span>
                </li>
              ))}
            {perMission.every((p) => p.meaning === null && p.okay === null) && <li className="text-muted">아직 기록 없음</li>}
          </ul>
        </Section>

        <Section q="어디서 건너뛰나? (선호로 바로 보지 않기)">
          <p className="text-[15px] text-muted">
            건너뛰기만으로 선호가 낮다고 보지 않음. 둘러보기인지, 추천 칸에서 들어왔는지, 참여 수를 같이 보고 선호는 위 의미도 점수로
          </p>
          <ul className="flex flex-col text-[15px]">
            {skipRows.map((r) => (
              <li key={r.m.id} className="border-b-2 border-dashed border-line py-2">
                <span className="block truncate">{r.m.title}</span>
                <span className="block text-[14px] text-muted tabular-nums">
                  완료 {r.done} · 타이머 없이 {r.timer}
                  {r.timer > 0 && ` (둘러보기로 보이는 것 ${r.browse})`} · 느낀 점 안 씀 {r.noReflect} · 추천 칸에서 {r.fromRecommend}
                </span>
              </li>
            ))}
            {skipRows.length === 0 && <li className="text-muted">아직 기록 없음</li>}
          </ul>
        </Section>

        <Section q="체크인이 이후 참여로 이어지는가?">
          <div className="flex items-center gap-3 text-[15px]">
            <span className="w-28 shrink-0">체크인한 날 중 활동까지 한 날</span>
            <Bar value={bothDays} max={checkInDays.size} tone="bg-sun" />
            <span className="w-14 shrink-0 text-right text-muted">
              {bothDays}/{checkInDays.size}
            </span>
          </div>
        </Section>

        <Section q="마음을 건네고 받았나? (GT-R01, R02 관련)">
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { v: consented ? sentLetters.length : 0, l: '보낸 편지' },
              { v: consented ? sentLetters.filter((l) => l.reply).length : 0, l: '받은 답장' },
              { v: consented ? inbox.length : 0, l: '받은 편지' },
              { v: consented ? inbox.filter((l) => l.myReply).length : 0, l: '보낸 답장' },
            ].map((x) => (
              <div key={x.l} className="py-1">
                <div className="text-[22px] leading-none">{x.v}</div>
                <div className="text-[15px] text-muted">{x.l}</div>
              </div>
            ))}
          </div>
          <p className="text-[15px] text-muted">편지 내용은 집계하지 않음. 개수만</p>
        </Section>

        <Section q="마음상태 공통 핵심성과 (사전 → 최근)">
          {!firstR ? (
            <p className="text-[15px] text-muted">주간 돌아보기 응답 아직 없음</p>
          ) : (
            <ul className="flex flex-col text-[15px]">
              {WEEKLY_ITEMS.map((q) => {
                const a = firstR.answers[q.id]
                const b = lastR?.answers[q.id]
                return (
                  <li key={q.id} className="flex items-center justify-between border-b-2 border-dashed border-line py-2">
                    <span>
                      <span className="text-[15px] text-muted">{q.id}</span> {q.area}
                    </span>
                    <span>
                      {a}
                      {b !== undefined && (
                        <>
                          {' → '}
                          <b className={b > a ? 'text-primary' : ''}>{b}</b>
                        </>
                      )}
                    </span>
                  </li>
                )
              })}
              <li className="pt-1 text-[15px] text-muted">응답 {reflections.length}회, 5점 척도</li>
            </ul>
          )}
        </Section>
      </div>
    </div>
  )
}
