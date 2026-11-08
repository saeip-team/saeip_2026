/*
  운영자 화면(pages/Admin.tsx)용 데이터.
  - 서버: loadAll() 이 운영자 권한(RLS op_read)으로 전체 표를 한 번에 읽음. 파일럿 규모라 표마다 1000행 제한이면 충분.
    검수·관리 쓰기는 migrations 0001 의 운영자 정책(op_*_write) 안에서만.
  - 서버 없음: localData() 가 이 기기 기록을 같은 행 모양(snake_case)으로 바꿔줌 → 집계 함수 하나로 두 경우 모두 처리.
  - summarize() 는 "행 배열 → 집계" 순수 함수. 화면은 숫자만 그림.
  TODO: 참여자가 늘어 1000행을 넘으면 집계를 서버 뷰로 옮기거나 range 로 나눠 읽기
*/
import { MISSIONS } from './mockData'
import type { ConsentKey, ExperienceStep, SkipKind } from './types'
import { getUser, listCheckIns, listInbox, listMissionLogs, listReflections, listSentLetters, todayKey } from './store'
import { supabase } from '../lib/supabase'

// ---------- 행 모양 (supabase/migrations/0001_init.sql 과 같음) ----------
export interface ProfileRow {
  user_id: string
  participant_code: string | null
  is_participant: boolean
  consent: Partial<Record<ConsentKey, boolean>>
  created_at: string
}
export interface CheckInRow {
  user_id: string
  date: string
  emotion: number
}
export interface MissionLogRow {
  id: string
  user_id: string
  mission_id: string
  emotion_before: number | null
  emotion_after: number | null
  auto: boolean
  meaning: number | null
  okay: number | null
  steps: string[]
  skipped: string[]
  entry: string | null
  completed_at: string
}
export interface ReflectionRow {
  user_id: string
  answers: Record<string, number>
  created_at: string
}
export interface VisitRow {
  user_id: string
  day: string
}
export interface LetterRow {
  id: string
  text: string
  status: 'pending' | 'approved' | 'rejected'
  flagged_by: string | null
  created_at: string
}
export interface DeliveryRow {
  letter_id: string
  reply_mark: string | null
}
export interface PostRow {
  id: string
  text: string
  status: 'visible' | 'hidden'
  created_at: string
}
export interface EmpathyRow {
  post_id: string
}
export interface ReportRow {
  id: number
  target_type: 'letter' | 'post'
  target_id: string
  reason: string | null
  created_at: string
}
export interface AlertRow {
  id: number
  user_id: string | null
  kind: string
  at: string
}
export interface DailyRow {
  day: string
  active_users: number
  check_ins: number
  missions: number
}
export interface WorkshopCodeRow {
  code: string
  name: string
  held_on: string | null
  active: boolean
}
export interface BannedWordRow {
  word: string
  kind: string
}

export interface AdminData {
  profiles: ProfileRow[]
  checkIns: CheckInRow[]
  missionLogs: MissionLogRow[]
  reflections: ReflectionRow[]
  visits: VisitRow[]
  letters: LetterRow[]
  deliveries: DeliveryRow[]
  posts: PostRow[]
  empathy: EmpathyRow[]
  /** 처리 안 된 신고만 */
  reports: ReportRow[]
  /** 확인 안 한 위기 알림만 */
  alerts: AlertRow[]
  /** 최근 30일 (admin_daily 뷰) */
  daily: DailyRow[]
}

// ---------- 서버 읽기·쓰기 (운영자 전용) ----------
const LIMIT = 1000

function need() {
  if (!supabase) throw new Error('서버 연결 없음')
  return supabase
}

function rows<T>(res: { data: unknown; error: { message: string } | null }, name: string): T[] {
  if (res.error) throw new Error(`${name}: ${res.error.message}`)
  return (res.data ?? []) as T[]
}

export async function loadAll(): Promise<AdminData> {
  const sb = need()
  const [pr, ci, ml, rf, vs, lt, ld, ps, pe, rp, al, dl] = await Promise.all([
    sb.from('profiles').select('user_id, participant_code, is_participant, consent, created_at').limit(LIMIT),
    sb.from('check_ins').select('user_id, date, emotion').order('date', { ascending: false }).limit(LIMIT),
    sb
      .from('mission_logs')
      .select('id, user_id, mission_id, emotion_before, emotion_after, auto, meaning, okay, steps, skipped, entry, completed_at')
      .order('completed_at', { ascending: false })
      .limit(LIMIT),
    sb.from('reflections').select('user_id, answers, created_at').order('created_at').limit(LIMIT),
    sb.from('visits').select('user_id, day').order('day', { ascending: false }).limit(LIMIT),
    sb.from('letters').select('id, text, status, flagged_by, created_at').eq('is_seed', false).order('created_at', { ascending: false }).limit(LIMIT),
    sb.from('letter_deliveries').select('letter_id, reply_mark').limit(LIMIT),
    sb.from('posts').select('id, text, status, created_at').order('created_at', { ascending: false }).limit(LIMIT),
    sb.from('post_empathy').select('post_id').limit(LIMIT),
    sb.from('reports').select('id, target_type, target_id, reason, created_at').eq('resolved', false).order('created_at').limit(LIMIT),
    sb.from('alerts').select('id, user_id, kind, at').eq('acknowledged', false).order('at').limit(LIMIT),
    sb.from('admin_daily').select('day, active_users, check_ins, missions').order('day'),
  ])
  return {
    profiles: rows(pr, 'profiles'),
    checkIns: rows(ci, 'check_ins'),
    missionLogs: rows(ml, 'mission_logs'),
    reflections: rows(rf, 'reflections'),
    visits: rows(vs, 'visits'),
    letters: rows(lt, 'letters'),
    deliveries: rows(ld, 'letter_deliveries'),
    posts: rows(ps, 'posts'),
    empathy: rows(pe, 'post_empathy'),
    reports: rows(rp, 'reports'),
    alerts: rows(al, 'alerts'),
    daily: rows<DailyRow>(dl, 'admin_daily').map((d) => ({ ...d, active_users: Number(d.active_users), check_ins: Number(d.check_ins), missions: Number(d.missions) })),
  }
}

function check(res: { error: { message: string } | null }) {
  if (res.error) throw new Error(res.error.message)
}

export async function moderateLetter(id: string, status: 'approved' | 'rejected'): Promise<void> {
  const sb = need()
  const { data } = await sb.auth.getSession()
  check(await sb.from('letters').update({ status, moderated_by: data.session?.user.id ?? null, moderated_at: new Date().toISOString() }).eq('id', id))
  // 이미 배달된 편지를 막으면 받은 사람 우체통에서도 숨김 (op_deliveries_write 정책)
  if (status === 'rejected') await sb.from('letter_deliveries').update({ hidden: true }).eq('letter_id', id)
}

export async function hidePost(id: string): Promise<void> {
  check(await need().from('posts').update({ status: 'hidden' }).eq('id', id))
}

export async function resolveReport(id: number): Promise<void> {
  check(await need().from('reports').update({ resolved: true }).eq('id', id))
}

export async function ackAlert(id: number): Promise<void> {
  check(await need().from('alerts').update({ acknowledged: true }).eq('id', id))
}

export async function listWorkshopCodes(): Promise<WorkshopCodeRow[]> {
  return rows(await need().from('workshop_codes').select('code, name, held_on, active').order('created_at', { ascending: false }), 'workshop_codes')
}

export async function addWorkshopCode(code: string, name: string, heldOn: string | null): Promise<void> {
  check(await need().from('workshop_codes').insert({ code: code.trim().toUpperCase(), name: name.trim(), held_on: heldOn || null }))
}

export async function toggleWorkshopCode(code: string, active: boolean): Promise<void> {
  check(await need().from('workshop_codes').update({ active }).eq('code', code))
}

export async function listBannedWords(): Promise<BannedWordRow[]> {
  return rows(await need().from('banned_words').select('word, kind').order('word'), 'banned_words')
}

export async function addBannedWord(word: string, kind = 'profanity'): Promise<void> {
  check(await need().from('banned_words').insert({ word: word.trim(), kind }))
}

export async function removeBannedWord(word: string): Promise<void> {
  check(await need().from('banned_words').delete().eq('word', word))
}

// ---------- 서버 없음: 이 기기 기록을 같은 행 모양으로 ----------
const LOCAL_UID = 'local'

const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00`)
  d.setDate(d.getDate() + n)
  return todayKey(d)
}

/** 서버로 보낼 때처럼 동의 안 한 항목은 뺌 (data/sync.ts 와 같은 규칙) */
export function localData(today = todayKey()): AdminData {
  const user = getUser()
  const consent = user?.consent
  let visitDays: string[] = []
  try {
    visitDays = JSON.parse(localStorage.getItem('saeip.visits') ?? '[]') as string[]
  } catch {
    visitDays = []
  }
  const checkIns: CheckInRow[] = consent?.weather ? listCheckIns().map((c) => ({ user_id: LOCAL_UID, date: c.date, emotion: c.emotion })) : []
  const missionLogs: MissionLogRow[] = user
    ? listMissionLogs().map((l) => ({
        id: l.id,
        user_id: LOCAL_UID,
        mission_id: l.missionId,
        emotion_before: consent?.weather ? l.emotionBefore : null,
        emotion_after: consent?.weather ? l.emotionAfter : null,
        auto: !!l.auto,
        meaning: consent?.scores ? l.meaning : null,
        okay: consent?.scores ? l.okay : null,
        steps: l.steps,
        skipped: l.skipped ?? [],
        entry: l.entry ?? null,
        completed_at: l.completedAt,
      }))
    : []
  const reflections: ReflectionRow[] = consent?.scores ? listReflections().map((r) => ({ user_id: LOCAL_UID, answers: r.answers, created_at: r.createdAt })) : []
  const visits = visitDays.map((day) => ({ user_id: LOCAL_UID, day }))
  const sent = listSentLetters()
  const inbox = listInbox()
  const letters: LetterRow[] = sent.map((l) => ({ id: l.id, text: l.text, status: l.status ?? 'approved', flagged_by: null, created_at: l.sentAt }))
  // 기기 안에서는 내가 받은 편지에 단 답장을 "배달·답장"으로 침
  const deliveries: DeliveryRow[] = inbox.map((l) => ({ letter_id: l.id, reply_mark: l.myReply?.mark ?? null }))
  const daily: DailyRow[] = Array.from({ length: 30 }, (_, i) => {
    const day = addDays(today, i - 29)
    return {
      day,
      active_users: visitDays.includes(day) ? 1 : 0,
      check_ins: checkIns.filter((c) => c.date === day).length,
      missions: missionLogs.filter((l) => todayKey(new Date(l.completed_at)) === day).length,
    }
  })
  return {
    profiles: user
      ? [{ user_id: LOCAL_UID, participant_code: user.participantCode ?? null, is_participant: !!user.isParticipant, consent: user.consent, created_at: user.createdAt }]
      : [],
    checkIns,
    missionLogs,
    reflections,
    visits,
    letters,
    deliveries,
    posts: [],
    empathy: [],
    reports: [],
    alerts: [],
    daily,
  }
}

// ---------- 집계 (순수 함수) ----------
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
const dayOf = (iso: string) => todayKey(new Date(iso))

export const SKIP_KINDS: { key: SkipKind; label: string }[] = [
  { key: 'timer', label: '타이머' },
  { key: 'reflect', label: '느낀 점' },
  { key: 'express', label: '그림·사진' },
  { key: 'rate', label: '점수' },
]
export const STEP_ORDER: ExperienceStep[] = ['발견하기', '돌아보기', '나누기', '표현하기', '이어가기']
export const CONSENT_LABELS: { key: ConsentKey; label: string }[] = [
  { key: 'weather', label: '날씨(감정)' },
  { key: 'scores', label: '점수·마음 키' },
  { key: 'text', label: '메모·느낀 점' },
  { key: 'drawing', label: '그림' },
  { key: 'photo', label: '사진' },
]

export function summarize(d: AdminData, today = todayKey()) {
  // 참여
  const participants = d.profiles.filter((p) => p.is_participant).length
  const week = new Set(Array.from({ length: 7 }, (_, i) => addDays(today, -i)))
  const activeToday = new Set(d.visits.filter((v) => v.day === today).map((v) => v.user_id)).size
  const active7 = new Set(d.visits.filter((v) => week.has(v.day)).map((v) => v.user_id)).size
  const visitSet = new Set(d.visits.map((v) => `${v.user_id}|${v.day}`))
  // 재방문율: 가입일 + N 일째 되는 날 들어왔는지. 그 날이 아직 안 온 사람은 분모에서 뺌
  const retention = [1, 3, 7].map((n) => {
    const eligible = d.profiles.filter((p) => addDays(dayOf(p.created_at), n) <= today)
    const back = eligible.filter((p) => visitSet.has(`${p.user_id}|${addDays(dayOf(p.created_at), n)}`)).length
    return { n, eligible: eligible.length, back }
  })
  // 체크인한 날(사람×날) 중 같은 날 미션까지 한 비율
  const checkInDays = new Set(d.checkIns.map((c) => `${c.user_id}|${c.date}`))
  const logDays = new Set(d.missionLogs.map((l) => `${l.user_id}|${dayOf(l.completed_at)}`))
  const bothDays = [...checkInDays].filter((k) => logDays.has(k)).length

  // 활동: 건너뛰기 맥락 (멘토 피드백: 건너뛰었다고 바로 낮은 선호로 보지 않기)
  //   둘러보기로 보이는 것 = 그 사람이 처음 쓴 날, 또는 같은 사람이 15분 안에 미션을 몰아서 2개 이상 한 경우
  const byUser = new Map<string, MissionLogRow[]>()
  for (const l of d.missionLogs) byUser.set(l.user_id, [...(byUser.get(l.user_id) ?? []), l])
  const firstDay = new Map([...byUser].map(([u, ls]) => [u, dayOf(ls.reduce((a, b) => (a.completed_at < b.completed_at ? a : b)).completed_at)]))
  const browsing = (l: MissionLogRow) => {
    if (dayOf(l.completed_at) === firstDay.get(l.user_id)) return true
    const t = Date.parse(l.completed_at)
    return (byUser.get(l.user_id) ?? []).some((o) => o.id !== l.id && Math.abs(Date.parse(o.completed_at) - t) < 15 * 60 * 1000)
  }
  const delta = (ls: MissionLogRow[]) => {
    const paired = ls.filter((l) => l.emotion_before !== null && l.emotion_after !== null)
    return { n: paired.length, v: avg(paired.map((l) => (l.emotion_after ?? 0) - (l.emotion_before ?? 0))) }
  }
  const perMission = MISSIONS.map((m) => {
    const ls = d.missionLogs.filter((l) => l.mission_id === m.id)
    const timerSkips = ls.filter((l) => l.skipped.includes('timer'))
    return {
      m,
      count: ls.length,
      auto: ls.filter((l) => l.auto).length,
      skips: Object.fromEntries(SKIP_KINDS.map((s) => [s.key, ls.filter((l) => l.skipped.includes(s.key)).length])) as Record<SkipKind, number>,
      browse: timerSkips.filter(browsing).length,
      fromRecommend: ls.filter((l) => l.entry === 'recommend').length,
      meaning: avg(ls.flatMap((l) => (l.meaning ? [l.meaning] : []))),
      okay: avg(ls.flatMap((l) => (l.okay ? [l.okay] : []))),
      delta: delta(ls),
    }
  })
  const steps = STEP_ORDER.map((st) => ({ st, n: d.missionLogs.filter((l) => l.steps.includes(st)).length }))

  // 효과
  const overall = delta(d.missionLogs)
  const categories = [...new Set(MISSIONS.map((m) => m.category))].map((c) => {
    const ids = new Set(MISSIONS.filter((m) => m.category === c).map((m) => m.id))
    return { c, ...delta(d.missionLogs.filter((l) => ids.has(l.mission_id))) }
  })
  const weather = [1, 2, 3, 4, 5].map((e) => d.checkIns.filter((c) => c.emotion === e).length)

  // 변화: 사람별 첫 응답 vs 최근 응답 (두 번 이상 잰 사람만)
  const refByUser = new Map<string, ReflectionRow[]>()
  for (const r of [...d.reflections].sort((a, b) => a.created_at.localeCompare(b.created_at))) refByUser.set(r.user_id, [...(refByUser.get(r.user_id) ?? []), r])
  const pairs = [...refByUser.values()].filter((rs) => rs.length >= 2).map((rs) => [rs[0], rs[rs.length - 1]] as const)
  const change = (id: string) => {
    const ok = pairs.filter(([a, b]) => typeof a.answers[id] === 'number' && typeof b.answers[id] === 'number')
    return {
      n: ok.length,
      first: avg(ok.map(([a]) => a.answers[id])),
      last: avg(ok.map(([, b]) => b.answers[id])),
      diff: avg(ok.map(([a, b]) => b.answers[id] - a.answers[id])),
    }
  }

  // 나눔 (내용은 보지 않음)
  const deliveredLetters = new Set(d.deliveries.map((x) => x.letter_id)).size
  const replied = d.deliveries.filter((x) => x.reply_mark).length
  const decided = d.letters.filter((l) => l.status !== 'pending')

  return {
    signups: { total: d.profiles.length, participants, others: d.profiles.length - participants },
    activeToday,
    active7,
    retention,
    checkInDays: checkInDays.size,
    bothDays,
    daily: d.daily,
    totalLogs: d.missionLogs.length,
    autoLogs: d.missionLogs.filter((l) => l.auto).length,
    perMission,
    steps,
    meaningAvg: avg(d.missionLogs.flatMap((l) => (l.meaning ? [l.meaning] : []))),
    okayAvg: avg(d.missionLogs.flatMap((l) => (l.okay ? [l.okay] : []))),
    overall,
    categories,
    weather,
    reflectedPeople: refByUser.size,
    pairedPeople: pairs.length,
    change,
    letters: {
      sent: d.letters.length,
      deliveries: d.deliveries.length,
      deliveredLetters,
      replied,
      approved: d.letters.filter((l) => l.status === 'approved').length,
      rejected: d.letters.filter((l) => l.status === 'rejected').length,
      pending: d.letters.filter((l) => l.status === 'pending').length,
      decided: decided.length,
    },
    posts: { total: d.posts.length, hidden: d.posts.filter((p) => p.status === 'hidden').length, empathy: d.empathy.length },
    consent: CONSENT_LABELS.map(({ key, label }) => ({ key, label, yes: d.profiles.filter((p) => p.consent?.[key] === true).length })),
  }
}

export type AdminSummary = ReturnType<typeof summarize>
