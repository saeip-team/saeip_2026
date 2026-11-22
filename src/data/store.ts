/*
  저장 계층 — 앱에서 localStorage 를 만지는 유일한 파일.
  나중에 Supabase 등으로 바꿀 때 이 파일만 교체.
  (화면 코드는 아래 export 함수만 부르므로, 함수 이름·반환 타입만 유지하면 된다.
   DB로 바꾸면 반환값을 Promise 로 바꾸는 작업은 화면 쪽에서도 필요)
*/
import { CATEGORY_META, CURRENT_WEEK, MISSIONS, MOCK_LETTERS } from './mockData'
import { replyOptions } from './replies'
import { type TimeOfDay, timeOfDay } from './time'
import { stageFromPoints } from './plant'
import { isCloud } from '../lib/supabase'
import { type Snapshot, syncCheckIn, syncConsent, syncMissionLog, syncReflection, syncSelfLetter, syncUser, syncVisit, wipeServer } from './sync'
import {
  CONSENT_ALL,
  CONSENT_NONE,
  type Consent,
  type MissionEntry,
  type SkipKind,
  type InboxLetter,
  type LetterReply,
  type ReplyOption,
  type SelfLetter,
  type SentLetter,
  type Stamp,
  type CheckIn,
  type Emotion,
  type Likert,
  type Mission,
  type MissionLog,
  type Plant,
  type User,
  type WeeklyReflection,
} from './types'

const KEYS = {
  user: 'saeip.user',
  checkIns: 'saeip.checkIns',
  missionLogs: 'saeip.missionLogs',
  posts: 'saeip.posts', // 내가 쓴 게시글
  empathy: 'saeip.empathy', // { [postId]: true } 내가 공감한 글
  reflections: 'saeip.reflections', // 주간 마음 돌아보기
  guide: 'saeip.guide',
  lettersSent: 'saeip.letters.sent', // 내가 보낸 바람 편지
  inbox: 'saeip.letters.inbox', // 받은 편지 상태 (읽음·답장·숨김)
  selfLetters: 'saeip.letters.self', // 30일 뒤의 나에게
  visits: 'saeip.visits', // 앱을 연 날들 (나 탭의 D+)
 // 진행 중인 미션 가이드 (앱을 나갔다 와도 이어서)
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

/** 저장 성공 여부 반환 (용량 초과·사생활 보호 모드 등에서 false) */
function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

/** 로컬 기준 YYYY-MM-DD */
export function todayKey(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** 이번 주 월~일 날짜 키 */
export function thisWeekKeys(d: Date = new Date()): string[] {
  const monday = new Date(d)
  monday.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(monday)
    x.setDate(monday.getDate() + i)
    return todayKey(x)
  })
}

// ---------- User ----------
export function getUser(): User | null {
  const u = read<(Partial<User> & { shareConsent?: boolean }) | null>(KEYS.user, null)
  if (!u) return null
  // 이전 버전 데이터 호환: shareConsent(boolean) → consent(항목별)
  const { shareConsent, ...rest } = u
  const consent: Consent = rest.consent ?? (shareConsent ? CONSENT_ALL : CONSENT_NONE)
  return { hasPlant: true, largeText: false, plant: null, ...rest, consent } as User
}

/** 지금 동의 항목 (사용자 없으면 전부 false) */
export const getConsent = (): Consent => getUser()?.consent ?? CONSENT_NONE

export function saveUser(user: User): boolean {
  const prev = getUser()
  const ok = write(KEYS.user, user)
  window.dispatchEvent(new Event('saeip:user')) // 글씨 크기 등 바로 반영
  syncUser(user)
  if (!prev || JSON.stringify(prev.consent) !== JSON.stringify(user.consent)) syncConsent(user.consent) // 동의 변경 이력
  return ok
}

/** 참여자 번호: 설문지에 적는 4자 (헷갈리는 0/O, 1/I 제외) */
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function newParticipantCode(): string {
  return Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('')
}

// 서버에서 번호가 겹치면(아주 드묾) 새 번호로 다시 저장
if (typeof window !== 'undefined') {
  window.addEventListener('saeip:participant-code-conflict', () => {
    const u = getUser()
    if (u) saveUser({ ...u, participantCode: newParticipantCode() })
  })
}

/** 서버에 남아 있던 기록으로 기기 저장소 채우기 (브라우저 저장소가 지워진 뒤 같은 세션으로 다시 들어왔을 때) */
export function restoreSnapshot(s: Snapshot): void {
  if (s.user) write(KEYS.user, s.user)
  write(KEYS.checkIns, s.checkIns)
  write(KEYS.missionLogs, s.missionLogs)
  write(KEYS.reflections, s.reflections)
  write(KEYS.visits, s.visits)
  write(KEYS.selfLetters, s.selfLetters)
  window.dispatchEvent(new Event('saeip:user'))
}

// ---------- CheckIn ----------
export function listCheckIns(): CheckIn[] {
  return read<CheckIn[]>(KEYS.checkIns, []).map((c) => ({ ...c, feelings: c.feelings ?? [] }))
}

export function addCheckIn(emotion: Emotion, feelings: string[], memo: string): CheckIn {
  const checkIn: CheckIn = {
    id: newId('c'),
    date: todayKey(),
    emotion,
    feelings,
    memo,
    createdAt: new Date().toISOString(),
  }
  write(KEYS.checkIns, [...listCheckIns(), checkIn])
  syncCheckIn(checkIn, getConsent())
  return checkIn
}

/** 같은 화면에서 다시 고치기 (날씨를 바꾸거나 낱말, 한 줄을 덧붙일 때). 방금 적은 걸로 치게 시각도 갱신 */
export function updateCheckIn(id: string, patch: Partial<Pick<CheckIn, 'emotion' | 'feelings' | 'memo'>>): void {
  const next = listCheckIns().map((c) => (c.id === id ? { ...c, ...patch, createdAt: new Date().toISOString() } : c))
  write(KEYS.checkIns, next)
  const changed = next.find((c) => c.id === id)
  if (changed) syncCheckIn(changed, getConsent())
}

/** 안전망: 오늘 '비'(1)거나, 최근 7일 중 '비'인 날이 3일 이상 */
export function needsSupport(): { show: boolean; repeated: boolean } {
  const week = new Set(Array.from({ length: 7 }, (_, i) => todayKey(new Date(Date.now() - i * 86400000))))
  const lastByDay = new Map<string, Emotion>()
  for (const c of listCheckIns()) if (week.has(c.date)) lastByDay.set(c.date, c.emotion)
  const rainyDays = [...lastByDay.values()].filter((e) => e === 1).length
  const today = lastByDay.get(todayKey())
  return { show: today === 1 || rainyDays >= 3, repeated: rainyDays >= 3 }
}

/** 오늘 앱을 열었다고 적어둠 (하루 한 번만 쌓임) */
export function recordVisit(): void {
  const days = read<string[]>(KEYS.visits, [])
  const today = todayKey()
  if (!days.includes(today)) {
    write(KEYS.visits, [...days, today])
    syncVisit(today)
  }
}

/** 앱을 쓴 날 수 (연 날 + 기록이 남은 날, 겹치는 날은 한 번). 나 탭의 D+ */
export function usedDays(): number {
  const days = new Set([
    ...read<string[]>(KEYS.visits, []),
    ...listCheckIns().map((c) => c.date),
    ...listMissionLogs().map((l) => todayKey(new Date(l.completedAt))),
  ])
  return Math.max(1, days.size)
}

/** 마지막으로 기록한 날 (오늘 제외). 오랜만에 온 사람을 맞이할 때 씀 */
export function daysSinceLastVisit(): number | null {
  const today = todayKey()
  const days = [...listCheckIns().map((c) => c.date), ...listMissionLogs().map((l) => todayKey(new Date(l.completedAt)))]
    .filter((d) => d < today)
    .sort()
  if (!days.length) return null
  return Math.round((Date.parse(today) - Date.parse(days[days.length - 1])) / 86400000)
}

/** 오늘 가장 최근 체크인 (없으면 null) */
export function getTodayCheckIn(): CheckIn | null {
  const today = todayKey()
  const list = listCheckIns().filter((c) => c.date === today)
  return list.length ? list[list.length - 1] : null
}

/** 오늘 날씨: 내가 직접 적은 날씨가 기준 (다시 적으면 바로 바뀜)
 *  미션 끝 "지금 날씨"는 그 미션 기록(전 → 후)에만 남기고 오늘 날씨를 덮어쓰지 않음. 오늘 날씨를 안 적었을 때만 대신 씀 */
export function currentMood(): Emotion | null {
  const c = getTodayCheckIn()
  if (c) return c.emotion
  const today = todayKey()
  const logs = listMissionLogs().filter((l) => todayKey(new Date(l.completedAt)) === today)
  return [...logs].reverse().find((l) => l.emotionAfter !== null)?.emotionAfter ?? null
}

// ---------- Mission ----------
export function listMissions(week: number = CURRENT_WEEK): Mission[] {
  return MISSIONS.filter((m) => m.week === week)
}

export function getMission(id: string): Mission | undefined {
  return MISSIONS.find((m) => m.id === id)
}

/** 미션 권유 문장에 내 식물 이름 넣기 (없으면 "내 식물") */
export function inviteFor(m: Mission): string {
  return m.invite.replace('{plant}', getUser()?.plant?.name || '내 식물')
}

export interface Recommendation {
  mission: Mission
  reason: string
  /** 왜 이걸 골랐는지 → 새 잎이 하는 말이 달라짐
   *  liked: 관심 활동에서 / other: 관심 밖 활동에서 / random: 관심 활동 없음
   *  best: 점수가 가장 높았던 것 / untried: 아직 안 해본 것 */
  kind: 'liked' | 'other' | 'random' | 'best' | 'untried'
}

/**
 * 오늘의 추천 1개 + 나머지 정렬.
 * 기준: ① 마음이 무거운 날(1~2)은 짧고 가벼운 감각 활동 ② 선호 활동 ③ 이번 주 아직 안 해본 것
 * ④ 식물이 없으면 식물 필요 미션은 뒤로
 */
/** 지금 시간대엔 안 맞는 미션 (예: 밤에 햇빛 쬐기) */
export function isOffTime(m: Mission, now: TimeOfDay = timeOfDay()): boolean {
  return !!m.times && !m.times.includes(now)
}

/** 미션 탭 "나의 선호도": 미션 끝에 준 의미도·마음 점수의 평균 (안 해본 미션은 count 0) */
export interface MissionPreference {
  mission: Mission
  count: number
  meaning: number | null
  okay: number | null
}

export function missionPreferences(): MissionPreference[] {
  const logs = listMissionLogs()
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
  return listMissions().map((mission) => {
    const ls = logs.filter((l) => l.missionId === mission.id)
    return {
      mission,
      count: ls.length,
      meaning: avg(ls.flatMap((l) => (l.meaning ? [l.meaning] : []))),
      okay: avg(ls.flatMap((l) => (l.okay ? [l.okay] : []))),
    }
  })
}

/** 날짜로 정하는 "랜덤" (같은 날엔 몇 번 열어도 같은 미션, 날이 바뀌면 바뀜) */
// 날짜로 정하는 "랜덤": 같은 날엔 몇 번 열어도 같은 결과, 날이 바뀌면 바뀜
// 날짜 글자를 잘 섞어서 씀 (단순 합으로 하면 날마다 목록 순서대로 하나씩 돌아가서 랜덤처럼 안 보였음)
function dayRandom(salt: string, day = todayKey()): number {
  let h = 2166136261
  for (const ch of day + salt) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}
function dayPick<T>(items: T[], salt = ''): T {
  return items[Math.floor(dayRandom('pick' + salt) * items.length)]
}

/** 관심 활동 비율: 0.8 은 고른 활동에서, 0.2 는 다른 활동에서 */
const LIKED_RATE = 0.8
/** 이만큼 서로 다른 미션을 해보면 "점수 높은 것 / 안 해본 것" 추천으로 바뀜 */
const EXPERIENCED = 3

/** 오늘의 추천 미션 (날마다 하나, 같은 날엔 그대로)
 *  공통: 지금 시간대에 안 맞는 것(밤에 햇빛 쬐기 등), 식물이 없는데 식물이 필요한 것은 뺌.
 *        마음이 무거운 날(비, 흐림)엔 고른 후보 중 5분 이하 가벼운 것에서 (없으면 그대로)
 *  처음: 관심 활동(식물·산책·감각·대화)에서 0.8, 관심 밖 활동에서 0.2 확률로 (관심 활동이 없으면 전체에서)
 *  미션을 3가지 이상 해본 뒤: 반반으로
 *    - 점수(의미도, 같으면 마음)가 가장 높았던 미션
 *    - 아직 안 해본 미션 ("안 해본 이 활동은 어때?")
 *    둘 중 고를 게 없으면 처음 방식으로
 *  나머지(rest)는 선호 활동·안 해본 것 순으로 정렬 */
export function recommendMissions(): { top: Recommendation | null; rest: Mission[] } {
  const user = getUser()
  const preferred = user?.preferredActivities ?? []
  const hasPlant = user?.hasPlant ?? true
  const mood = getTodayCheckIn()?.emotion ?? null
  const done = new Set(listMissionLogs().map((l) => l.missionId))
  const now = timeOfDay()
  const all = listMissions()
  if (!all.length) return { top: null, rest: [] }

  const doable = all.filter((m) => !isOffTime(m, now) && !(m.needsPlant && !hasPlant))
  const base = doable.length ? doable : all
  const heavy = mood !== null && mood <= 2
  // 마음 무거운 날엔 후보 중 가벼운 것만 (가벼운 게 없으면 후보 그대로)
  const ease = (ms: Mission[]) => {
    const light = ms.filter((m) => m.minutes <= 5)
    return heavy && light.length ? light : ms
  }

  let pick: { mission: Mission; kind: Recommendation['kind'] } | null = null

  if (done.size >= EXPERIENCED) {
    const untried = ease(base.filter((m) => !done.has(m.id)))
    const scored = missionPreferences()
      .filter((p) => base.includes(p.mission) && (p.meaning !== null || p.okay !== null))
      .sort((a, b) => (b.meaning ?? 0) - (a.meaning ?? 0) || (b.okay ?? 0) - (a.okay ?? 0))
    const best = scored[0]?.mission
    const wantUntried = dayRandom('untried') < 0.5
    if (untried.length && (wantUntried || !best)) pick = { mission: dayPick(untried, 'u'), kind: 'untried' }
    else if (best) pick = { mission: best, kind: 'best' }
  }

  if (!pick) {
    const liked = base.filter((m) => preferred.includes(m.category))
    const other = base.filter((m) => !preferred.includes(m.category))
    if (!liked.length) pick = { mission: dayPick(ease(base)), kind: 'random' }
    else if (!other.length || dayRandom('liked') < LIKED_RATE) pick = { mission: dayPick(ease(liked)), kind: 'liked' }
    else pick = { mission: dayPick(ease(other)), kind: 'other' }
  }
  const top = pick.mission

  const score = (m: Mission) =>
    (isOffTime(m, now) ? -20 : 0) + (m.needsPlant && !hasPlant ? -10 : 0) + (preferred.includes(m.category) ? 2 : 0) + (done.has(m.id) ? 0 : 1.5)
  const rest = all.filter((m) => m !== top).sort((a, b) => score(b) - score(a))

  const reason = {
    liked: `네가 끌린다고 한 '${top.category}'에서 골라봤어`,
    other: `가끔은 '${top.category}'도 해보자`,
    random: '오늘 새 잎이 골라본 거야',
    best: '네가 제일 의미 있었다고 한 거야',
    untried: '안 해본 이 활동은 어때?',
  }[pick.kind]
  return { top: { mission: top, reason, kind: pick.kind }, rest }
}

// ---------- MissionLog ----------
export function listMissionLogs(): MissionLog[] {
  return read<MissionLog[]>(KEYS.missionLogs, []).map((l) => ({
    ...l,
    reflection: l.reflection ?? '',
    meaning: l.meaning ?? null, // 의미도·마음 묻기 전 기록 호환
    okay: l.okay ?? null,
    shared: l.shared ?? false,
    steps: l.steps ?? [],
    skipped: l.skipped ?? [],
  }))
}

/** 기록 저장. 사진 때문에 저장이 실패하면 사진 없이 다시 저장 (식물은 돌본 날 수로 자람: getPlant) */
export function addMissionLog(input: Omit<MissionLog, 'id' | 'completedAt'>, completedAt = new Date()): MissionLog {
  let log: MissionLog = { ...input, id: newId('l'), completedAt: completedAt.toISOString() }
  const logs = listMissionLogs()
  if (!write(KEYS.missionLogs, [...logs, log])) {
    log = { ...log, photo: null }
    write(KEYS.missionLogs, [...logs, log])
  }
  syncMissionLog(log, getConsent())
  return log
}

/** 오늘 미션을 하나라도 했는지 (11/7 회의: 우표는 활동을 한 날에만 하루 한 장) */
export function didMissionToday(): boolean {
  const today = todayKey()
  return listMissionLogs().some((l) => todayKey(new Date(l.completedAt)) === today)
}

// ---------- 미션 가이드 진행 상태 ----------
export interface GuideProgress {
  missionId: string
  scene: number
  /** 타이머: 끝나는 시각(진행 중) 또는 남은 ms(멈춤). 둘 다 null 이면 아직 시작 전 */
  endAt: number | null
  pausedLeft: number | null
  reflection: string
  /** 타이머 체크리스트에서 체크한 것 (산책하며 찾은 것) */
  checked?: number[]
  /** 맨 앞 "시작 전 날씨" 장면이 있었는지. 다시 열면 그사이 체크인이 생겨 장면 번호가 밀리던 문제 방지 */
  needsBefore?: boolean
  /** 지금까지 건너뛴 장면, 들어온 곳 (기록에 같이 남김) */
  skipped?: SkipKind[]
  entry?: MissionEntry
  updatedAt: number
}

const GUIDE_TTL = 12 * 60 * 60 * 1000 // 12시간 지나면 새로 시작

export function getGuideProgress(missionId?: string): GuideProgress | null {
  const p = read<GuideProgress | null>(KEYS.guide, null)
  if (!p || Date.now() - p.updatedAt > GUIDE_TTL) return null
  return !missionId || p.missionId === missionId ? p : null
}

export function saveGuideProgress(p: Omit<GuideProgress, 'updatedAt'>): void {
  write(KEYS.guide, { ...p, updatedAt: Date.now() })
}

/** 타이머가 끝나고 이만큼 지나도 안 돌아오면 한 걸로 적어둠 (산책 다녀와서 앱을 안 열었을 때) */
const AUTO_DONE_AFTER = 30 * 60 * 1000
const NOTICE_KEY = 'saeip.notice'

/** 타이머가 끝난 지 오래된 진행 중 미션을 "한 걸로" 적어둠.
 *  - 완료 시각 = 타이머 끝난 시각 (돌아온 시각이 아니라 시작 시각 + 미션 시간 기준)
 *  - 해본 뒤 날씨는 모르니 비워둠(null), auto 표시 → 운영자 화면에서 따로 셈
 *  - 오늘 화면에서 한 번 알려주도록 notice 를 남김 (peekNotice)
 *  앱을 열 때와 다시 앱으로 돌아올 때(App) 부름 */
export function settleStaleGuide(now = Date.now()): MissionLog | null {
  const p = read<GuideProgress | null>(KEYS.guide, null)
  if (!p?.endAt || now - p.endAt < AUTO_DONE_AFTER) return null
  const mission = getMission(p.missionId)
  clearGuideProgress()
  if (!mission) return null
  const end = new Date(p.endAt)
  const day = todayKey(end)
  const before = [...listCheckIns()].reverse().find((c) => c.date === day)?.emotion ?? null
  const log = addMissionLog(
    {
      missionId: mission.id,
      emotionBefore: before,
      emotionAfter: null,
      meaning: null,
      okay: null,
      reflection: p.reflection.trim(),
      photo: null,
      memo: '',
      shared: false,
      steps: ['발견하기'],
      auto: true,
      skipped: p.skipped ?? [],
      entry: p.entry,
    },
    end,
  )
  write(NOTICE_KEY, `${mission.title},\n다 한 걸로 적어뒀어. 수고했어!`)
  return log
}

/** 오늘 화면에서 한 번만 보여줄 말. 보여준 뒤 clearNotice */
export function peekNotice(): string | null {
  return read<string | null>(NOTICE_KEY, null)
}

export function clearNotice(): void {
  try {
    localStorage.removeItem(NOTICE_KEY)
  } catch {
    // 무시
  }
}

export function clearGuideProgress(): void {
  try {
    localStorage.removeItem(KEYS.guide)
  } catch {
    // 무시
  }
}

// ---------- WeeklyReflection (주간 마음 돌아보기) ----------
export function listReflections(): WeeklyReflection[] {
  return read<WeeklyReflection[]>(KEYS.reflections, [])
}

export function addReflection(answers: Record<string, Likert>): WeeklyReflection {
  const r: WeeklyReflection = { id: newId('r'), date: todayKey(), answers, createdAt: new Date().toISOString() }
  write(KEYS.reflections, [...listReflections(), r])
  syncReflection(r, getConsent())
  return r
}

/** 마음 키는 한 달에 한 번 (매월 1일부터 그달 안에 재면 됨). 한 번도 안 했거나, 이번 달에 아직 안 쟀으면 true */
export function isReflectionDue(): boolean {
  const list = listReflections()
  if (!list.length) return true
  return list[list.length - 1].date.slice(0, 7) !== todayKey().slice(0, 7)
}

// ---------- Plant ----------
export function getPlant(): Plant {
  // 돌본 날 수 = 활동한 날(중복 없이). 하루에 몇 개를 하든 하루는 하루
  const points = new Set(listMissionLogs().map((l) => todayKey(new Date(l.completedAt)))).size
  return { points, stage: stageFromPoints(points) }
}

// ---------- 커뮤니티 ----------
// 서버 기능이라 data/community.ts 에서 supabase 를 직접 부름 (서버 없을 땐 그 파일 안에서 목 데이터로 흉내)
export { newId }

// ---------- 우체통 (바람 편지) ----------
// 참고: Kind Words(낯선 이에게 응원, 스티커로 답례) · Slowly(편지가 시간 걸려 도착) · 온기우편함(익명 손편지)
// 프로토타입이라 배달·답장을 분 단위로 짧게 둠. 실제 서비스에선 몇 시간 (기다림이 곧 기대) + 서버 매칭
export const LETTER_TRAVEL_MS = 2 * 60 * 1000
const REPLY_AFTER_MS = 5 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

const hash = (t: string) => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)

export function listSentLetters(): SentLetter[] {
  const list = read<SentLetter[]>(KEYS.lettersSent, [])
  let changed = false
  const now = Date.now()
  for (const l of list) {
    // 프로토타입(서버 없을 때만): 시간이 지나면 받은 누군가의 답장이 돌아옴. 서버 모드에선 letters.ts 가 진짜 답장을 채움
    if (!isCloud() && !l.reply && now - Date.parse(l.sentAt) > REPLY_AFTER_MS) {
      // 받은 사람도 내 편지에 맞는 답장 중 하나를 골랐다고 침
      const opts = replyOptions(l.text, l.id)
      const r = opts[hash(l.id) % opts.length]
      l.reply = { mark: r.text, icon: r.icon, at: new Date(Date.parse(l.sentAt) + REPLY_AFTER_MS).toISOString() }
      changed = true
    }
  }
  if (changed) write(KEYS.lettersSent, list)
  return [...list].reverse()
}

export function sendLetter(text: string, stamp: Stamp): SentLetter {
  const l: SentLetter = { id: newId('w'), text, stamp, sentAt: new Date().toISOString(), weather: getTodayCheckIn()?.emotion ?? null }
  write(KEYS.lettersSent, [...read<SentLetter[]>(KEYS.lettersSent, []), l])
  return l
}

/** 날아가는 중 / 도착 / 답장 옴 */
export function letterStatus(l: SentLetter): 'flying' | 'arrived' | 'replied' {
  if (l.reply) return 'replied'
  return Date.now() - Date.parse(l.sentAt) < LETTER_TRAVEL_MS ? 'flying' : 'arrived'
}

export function sentLetterToday(): boolean {
  return read<SentLetter[]>(KEYS.lettersSent, []).some((l) => todayKey(new Date(l.sentAt)) === todayKey())
}

type InboxState = Record<string, Pick<InboxLetter, 'read' | 'myReply' | 'hidden'>>

/** 받은 편지: 시작한 날부터 하루 한 통씩 도착 (프로토타입은 목 데이터 = 선생님, 이전 기수가 미리 써둔 익명 편지 자리)
 *  TODO(개발): 실제 매칭은 Mailbox.tsx 맨 위 익명 유지 규칙대로 (같은 사람 7일에 한 번, 모자라면 미리 써둔 편지 섞기) */
export function listInbox(): InboxLetter[] {
  const start = Date.parse(todayKey(new Date(getUser()?.createdAt ?? Date.now())))
  const days = Math.floor((Date.parse(todayKey()) - start) / DAY_MS)
  const state = read<InboxState>(KEYS.inbox, {})
  return MOCK_LETTERS.slice(0, Math.min(MOCK_LETTERS.length, days + 1))
    .map((m, i) => {
      const id = `in-${i}`
      return { id, ...m, arrivedAt: new Date(start + i * DAY_MS + 8 * 60 * 60 * 1000).toISOString(), ...state[id] }
    })
    .filter((l) => !l.hidden)
    .reverse()
}

function patchInbox(id: string, patch: Partial<InboxState[string]>) {
  const state = read<InboxState>(KEYS.inbox, {})
  state[id] = { ...state[id], ...patch }
  write(KEYS.inbox, state)
}
export const markLetterRead = (id: string) => patchInbox(id, { read: true })
export const replyToLetter = (id: string, r: ReplyOption) =>
  patchInbox(id, { myReply: { mark: r.text, icon: r.icon, at: new Date().toISOString() } as LetterReply, read: true })

/** 신고·숨김 (TODO(개발): 서버에 신고 전달, 보낸 사람 제한) */
export const hideLetter = (id: string) => patchInbox(id, { hidden: true })

export function unreadLetter(): InboxLetter | undefined {
  return listInbox().find((l) => !l.read)
}

// 느린 편지: 30일 뒤의 나에게 (느린 우체통 참고). 프로그램 30일이 끝날 때 도착
export function listSelfLetters(): SelfLetter[] {
  return read<SelfLetter[]>(KEYS.selfLetters, [])
}
export function writeSelfLetter(text: string): SelfLetter {
  const now = new Date()
  const l: SelfLetter = { id: newId('s'), text, writtenAt: now.toISOString(), openAt: new Date(now.getTime() + 30 * DAY_MS).toISOString() }
  write(KEYS.selfLetters, [...listSelfLetters(), l])
  syncSelfLetter(l)
  return l
}

/** 오늘 편지를 보낼 수 있나 (11/7 회의: 우표는 미션을 한 날에만 하루 한 장).
 *  ok=false 면 reason 을 새 잎 말투로 화면에 */
export function canSendLetterToday(): { ok: boolean; reason?: string } {
  if (sentLetterToday()) return { ok: false, reason: '오늘 우표는 다 썼어.\n내일 또 한 장 줄게.' }
  // 익명 편지는 특별 미션: 다른 미션을 해야 그날 우표가 생김
  if (!didMissionToday()) return { ok: false, reason: '우체통 미션은 특별 미션이야.\n다른 활동을 해야 우표를 받을 수 있어.' }
  return { ok: true }
}

/** 쓸 수 있는 우표: 기본 새싹 + 해본 미션 종류만큼 (Slowly 우표 수집처럼). 꽃은 꽃이 피면 */
export function availableStamps(): Stamp[] {
  const got = new Set<Stamp>(['sprout'])
  for (const l of listMissionLogs()) {
    const m = getMission(l.missionId)
    if (m) got.add(CATEGORY_META[m.category].icon as Stamp)
  }
  if (getPlant().points >= 5) got.add('flower')
  return [...got]
}

/** 보내기 전 확인: 위기 신호면 편지 대신 도움 연락처를 먼저 (TODO(그린테라피 협의): 단어 목록·운영자 알림) */
// 띄어쓰기는 무시하고 비교. 너무 넓으면 일상 말에도 뜨니 분명한 표현만
const CRISIS = [
  '죽고 싶', '죽고싶', '죽을래', '죽어버리', '죽을까', '자살', '자해', '사라지고 싶', '없어지고 싶', '끝내고 싶', '살기 싫', '살고 싶지 않',
  '목숨을 끊', '유서', '뛰어내리', '극단적 선택', '손목을 긋', '그만 살',
]
export function hasCrisisWords(text: string): boolean {
  return CRISIS.some((w) => text.replace(/\s/g, '').includes(w.replace(/\s/g, '')))
}

// 힘들다는 말: 위기까진 아니어도 가벼운 상담 안내(GentleSheet)를 띄움
const HARD = ['힘들', '힘드', '우울', '지쳐', '지친', '지쳤', '외로', '괴로', '불안', '무기력', '버겁', '못 버티', '못버티', '못 견디', '울고 싶', '눈물이', '숨막', '숨이 막', '공허', '막막']
export function hasHardWords(text: string): boolean {
  const t = text.replace(/\s/g, '')
  return HARD.some((w) => t.includes(w.replace(/\s/g, '')))
}

// ---------- 첫 화면 (초록 인트로) ----------
// 앱을 새로 열 때 한 번만 보여줌 (같은 탭에서 새로고침, 화면 이동 땐 다시 안 나옴)
const INTRO_KEY = 'saeip.introSeen'
export function introSeen(): boolean {
  try {
    return sessionStorage.getItem(INTRO_KEY) === '1'
  } catch {
    return false
  }
}
export function markIntroSeen(): void {
  try {
    sessionStorage.setItem(INTRO_KEY, '1')
  } catch {
    /* 저장 못 해도 다음에 한 번 더 보일 뿐 */
  }
}

// ---------- 초기화 ----------
/** 기록 전부 지우기: 기기 저장소 + 서버의 내 행(동의 철회로 보고 삭제) + 세션 로그아웃(다음엔 새 익명 사용자) */
export function resetAll(): void {
  void wipeServer()
  try {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k))
    localStorage.removeItem('saeip.sync.queue')
  } catch {
    // 저장소 접근 불가 시 무시
  }
}
