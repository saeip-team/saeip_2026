/*
  운영자 화면 시연용 가짜 참여자 데이터 (24명, 매번 같은 값이 나오도록 고정 시드)
  백엔드 연결 후에는 서버에서 받은 동의 참여자 데이터로 교체하고 이 파일은 지운다.
*/
import { todayKey } from './dateKey'
import { MISSIONS } from './mockData'
import { REFLECTION_QUESTIONS } from './gtContent'
import type { ActivityType, CheckIn, Energy, MissionLog, Need, Reflection, Score } from './types'
import type { ParticipantData } from './insights'

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const clamp = (n: number): Score => Math.max(1, Math.min(5, Math.round(n))) as Score
// 활동 유형별 평균 효과 (시연용 가정값)
const LIFT: Record<ActivityType, number> = { TOUCH: 0.7, NOTICE: 0.6, EXPERIENCE: 1.0, CONNECT: 0.4 }
const NEEDS: Need[] = ['rest', 'refresh', 'tidy', 'connect']
const PROGRAM_IDS = ['PG002', 'PG016', 'PG030', 'PG010', 'PG022']
const NAMES = ['초록이', '느린걸음', '해바라기', '이끼', '풀잎', '단풍', '모과', '들꽃']

export function demoParticipants(now = new Date()): ParticipantData[] {
  const r = rng(20261007)
  const DAY = 86_400_000
  const out: ParticipantData[] = []
  for (let i = 0; i < 24; i++) {
    const startDaysAgo = 7 + Math.floor(r() * 22) // 7~28일 전 워크숍
    const start = new Date(now.getTime() - startDaysAgo * DAY)
    start.setHours(15, 0, 0, 0)
    const stickiness = 0.25 + r() * 0.6
    const checkIns: CheckIn[] = []
    const logs: MissionLog[] = []
    for (let d = 0; d < startDaysAgo; d++) {
      const decay = Math.pow(0.93, d)
      if (r() > stickiness * decay) continue
      const day = new Date(start.getTime() + d * DAY)
      day.setHours(9, 0, 0, 0)
      const calm = clamp(2 + r() * 2.5)
      const need = NEEDS[Math.floor(r() * 4)]
      checkIns.push({
        id: `dc${i}-${d}`, date: todayKey(day), feelings: [], calm, energy: (1 + Math.floor(r() * 3)) as Energy,
        need, memo: '', createdAt: day.toISOString(),
      })
      if (r() < 0.7) {
        const fit = MISSIONS.filter((m) => m.needs.includes(need))
        const m = fit[Math.floor(r() * fit.length)]
        const t = new Date(day.getTime() + 4 * 3_600_000)
        logs.push({
          id: `dl${i}-${d}`, missionId: m.id, calmBefore: calm, calmAfter: clamp(calm + LIFT[m.type] + (r() - 0.4)),
          meaning: clamp(3 + LIFT[m.type] + (r() - 0.5) * 1.5), photo: null, memo: '', completedAt: t.toISOString(),
        })
      }
    }
    const base = () => clamp(2.3 + r() * 1.5)
    const reflections: Reflection[] = [
      { id: `dr${i}s`, kind: 'start', createdAt: start.toISOString(), answers: Object.fromEntries(REFLECTION_QUESTIONS.map((q) => [q.id, base()])) },
    ]
    if (startDaysAgo >= 14 && logs.length >= 3) {
      const s = reflections[0].answers
      reflections.push({
        id: `dr${i}f`, kind: 'followup', createdAt: new Date(start.getTime() + 14 * DAY).toISOString(),
        answers: Object.fromEntries(REFLECTION_QUESTIONS.map((q) => [q.id, clamp(s[q.id] + r() * 1.4 - 0.2)])),
      })
    }
    out.push({
      id: `demo-${i}`,
      user: {
        nickname: NAMES[i % NAMES.length], preferredTypes: [], programId: PROGRAM_IDS[i % PROGRAM_IDS.length],
        workshopCode: '', shareConsent: true, createdAt: start.toISOString(),
      },
      checkIns, logs, reflections,
    })
  }
  return out
}
