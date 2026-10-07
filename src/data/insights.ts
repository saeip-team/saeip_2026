/*
  집계 함수 모음 — 화면에서 직접 계산하지 않고 여기서만 계산한다.
  - 참여자용: "나에게 잘 맞았던 활동" (워크시트: 개인별 적합한 돌봄 방식 발견)
  - 운영자용: 그린테라피 "운영자 핵심 질문"(02 엑셀) 중 앱 데이터로 답할 수 있는 것
  입력은 순수 데이터 배열이라, 백엔드 연결 후에도 그대로 쓸 수 있다.
*/
import { REFLECTION_QUESTIONS } from './gtContent'
import { ACTIVITY_TYPES, MISSIONS } from './mockData'
import { todayKey } from './dateKey'
import type { ActivityType, CheckIn, MissionLog, Reflection, User } from './types'

const avg = (xs: number[]): number | null => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
const typeOf = (missionId: string): ActivityType | undefined => MISSIONS.find((m) => m.id === missionId)?.type

export interface TypeStat {
  type: ActivityType
  count: number
  calmChange: number | null // 활동 전후 편안함 평균 변화 (체크인 있는 기록만)
  meaning: number | null // 평균 의미도
}

export function typeStats(logs: MissionLog[]): TypeStat[] {
  return ACTIVITY_TYPES.map(({ type }) => {
    const mine = logs.filter((l) => typeOf(l.missionId) === type)
    const paired = mine.filter((l) => l.calmBefore !== null)
    return {
      type,
      count: mine.length,
      calmChange: avg(paired.map((l) => l.calmAfter - (l.calmBefore ?? 0))),
      meaning: avg(mine.map((l) => l.meaning)),
    }
  })
}

/** 나에게 잘 맞았던 활동: 의미도 + 편안함 변화가 가장 큰 유형 (기록 2개 이상일 때만) */
export function bestType(stats: TypeStat[]): TypeStat | null {
  const ok = stats.filter((s) => s.count >= 2)
  if (!ok.length) return null
  const score = (s: TypeStat) => (s.meaning ?? 0) + (s.calmChange ?? 0)
  return ok.reduce((a, b) => (score(b) > score(a) ? b : a))
}

// ---------- 운영자 ----------
export interface ParticipantData {
  id: string
  user: User
  checkIns: CheckIn[]
  logs: MissionLog[]
  reflections: Reflection[]
}

const DAY = 86_400_000

export function operatorSummary(people: ParticipantData[], now = new Date()) {
  const weekAgo = now.getTime() - 7 * DAY
  const active7 = people.filter((p) =>
    [...p.checkIns.map((c) => c.createdAt), ...p.logs.map((l) => l.completedAt)].some((t) => Date.parse(t) >= weekAgo),
  ).length
  const allLogs = people.flatMap((p) => p.logs)

  // 미션별 참여·의미
  const missionRows = MISSIONS.map((m) => {
    const ls = allLogs.filter((l) => l.missionId === m.id)
    return {
      mission: m,
      count: ls.length,
      meaning: avg(ls.map((l) => l.meaning)),
      calmChange: avg(ls.filter((l) => l.calmBefore !== null).map((l) => l.calmAfter - (l.calmBefore ?? 0))),
    }
  }).sort((a, b) => b.count - a.count)

  // 감정체크인 → 같은 날 활동으로 이어진 비율
  let checkInDays = 0
  let followedDays = 0
  for (const p of people) {
    const logDays = new Set(p.logs.map((l) => todayKey(new Date(l.completedAt))))
    const ciDays = new Set(p.checkIns.map((c) => c.date))
    checkInDays += ciDays.size
    for (const d of ciDays) if (logDays.has(d)) followedDays++
  }

  // 지속: 시작 후 N주차에 활동(체크인/미션)이 있었던 참여자 비율
  const retention = [1, 2, 3, 4].map((week) => {
    const eligible = people.filter((p) => now.getTime() - Date.parse(p.user.createdAt) >= (week - 1) * 7 * DAY)
    const active = eligible.filter((p) => {
      const start = Date.parse(p.user.createdAt)
      return [...p.checkIns.map((c) => c.createdAt), ...p.logs.map((l) => l.completedAt)].some((t) => {
        const w = Math.floor((Date.parse(t) - start) / (7 * DAY)) + 1
        return w === week
      })
    })
    return { week, eligible: eligible.length, active: active.length }
  })

  // 마음 돌아보기: 시작 vs 2주 뒤 (둘 다 응답한 사람만)
  const paired = people
    .map((p) => ({
      start: p.reflections.find((r) => r.kind === 'start'),
      follow: p.reflections.find((r) => r.kind === 'followup'),
    }))
    .filter((x): x is { start: Reflection; follow: Reflection } => !!x.start && !!x.follow)
  const reflection = REFLECTION_QUESTIONS.map((q) => ({
    question: q,
    before: avg(paired.map((x) => x.start.answers[q.id]).filter(Boolean)),
    after: avg(paired.map((x) => x.follow.answers[q.id]).filter(Boolean)),
  }))

  return {
    participants: people.length,
    active7,
    totalLogs: allLogs.length,
    typeStats: typeStats(allLogs),
    missionRows,
    checkInDays,
    followedDays,
    retention,
    reflection,
    reflectionPairs: paired.length,
  }
}
