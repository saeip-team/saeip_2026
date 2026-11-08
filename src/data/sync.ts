/*
  동기화 계층 — 기기(localStorage)가 먼저, 서버(Supabase)는 뒤따라감.
  - 화면 코드는 지금처럼 store.ts 의 동기 함수만 부른다. store 가 저장한 뒤 여기 enqueue 로 서버 쓰기를 큐에 넣는다.
  - 큐는 localStorage 에 남아 있어 오프라인·앱 종료 뒤에도 다음에 이어서 보낸다.
  - 동의 안 한 항목은 여기서 null 로 지우고 보낸다 (서버엔 아예 없음).
  - 서버가 없으면(환경변수 없음) 전부 빈 동작.
  서버에서만 되는 기능(우체통 배달, 커뮤니티, 운영자)은 각각 letters.ts / community.ts / admin.ts 에서 직접 supabase 를 부른다.
*/
import { ensureSession, isCloud, sessionPromiseReset, supabase } from '../lib/supabase'
import type { CheckIn, Consent, MissionLog, SelfLetter, User, WeeklyReflection } from './types'

const QUEUE_KEY = 'saeip.sync.queue'
const MAX_QUEUE = 500

interface Job {
  table: string
  op: 'upsert' | 'insert'
  onConflict?: string
  row: Record<string, unknown>
  /** user_id 를 넣을 칸 이름 (없으면 'user_id') */
  userCol?: string
  at: number
  tries: number
}

function readQueue(): Job[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]') as Job[]
  } catch {
    return []
  }
}
function writeQueue(q: Job[]) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-MAX_QUEUE)))
  } catch {
    /* 큐 저장 실패는 다음 기회에 */
  }
}

let timer: number | null = null
let flushing = false
const listeners = new Set<() => void>()

/** 큐에 넣고 잠시 뒤 보냄. 서버 없으면 아무것도 안 함 */
export function enqueue(job: Omit<Job, 'at' | 'tries'>): void {
  if (!isCloud()) return
  const q = readQueue()
  // 같은 표·같은 id 의 upsert 는 마지막 것만
  const id = job.row.id
  const next = job.op === 'upsert' && id !== undefined ? q.filter((j) => !(j.table === job.table && j.op === 'upsert' && j.row.id === id)) : q
  next.push({ ...job, at: Date.now(), tries: 0 })
  writeQueue(next)
  if (timer) clearTimeout(timer)
  timer = window.setTimeout(() => void flush(), 600)
}

/** 밀린 것 보내기. 앱 시작·온라인 복귀·화면 복귀 때도 부름 */
export async function flush(): Promise<void> {
  if (!supabase || flushing) return
  const q = readQueue()
  if (!q.length) return
  flushing = true
  try {
    const session = await ensureSession()
    if (!session) return
    const uid = session.user.id
    const rest: Job[] = []
    for (const job of q) {
      const row = { ...job.row, [job.userCol ?? 'user_id']: uid }
      const table = supabase.from(job.table)
      const { error } = job.op === 'upsert' ? await table.upsert(row, { onConflict: job.onConflict ?? 'id' }) : await table.insert(row)
      if (!error) continue
      // 데이터 자체가 잘못된 것(4xx 계열)은 버림. 네트워크·서버 문제는 남겨 다시 시도
      const permanent = /^(22|23|42)/.test(error.code ?? '') && error.code !== '23505'
      if (permanent) {
        console.warn('[saeip sync] 버림', job.table, error.message)
        continue
      }
      if (error.code === '23505' && job.table === 'profiles') {
        // 참여자 번호가 겹침 → 새 번호로 다시 (store.regenerateParticipantCode 가 다시 enqueue)
        window.dispatchEvent(new Event('saeip:participant-code-conflict'))
        continue
      }
      rest.push({ ...job, tries: job.tries + 1 })
      if (job.tries > 50) rest.pop()
      // 네트워크가 끊긴 것 같으면 나머지는 다음에
      if (/fetch|network|Failed/i.test(error.message)) {
        rest.push(...q.slice(q.indexOf(job) + 1))
        break
      }
    }
    writeQueue(rest)
    listeners.forEach((f) => f())
  } finally {
    flushing = false
  }
}

/** 아직 못 보낸 건수 (나 탭 "저장 중…" 표시용) */
export const pendingCount = () => readQueue().length
export function onSyncChange(f: () => void): () => void {
  listeners.add(f)
  return () => listeners.delete(f)
}

/** 앱 시작 때 한 번: 온라인 복귀·화면 복귀마다 밀린 것 보내기 */
export function startSync(): void {
  if (!isCloud()) return
  void flush()
  window.addEventListener('online', () => void flush())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void flush()
  })
}

// ---------- 표별 변환 (camelCase → 컬럼, 동의 항목 거르기) ----------

export function syncUser(u: User): void {
  enqueue({
    table: 'profiles',
    op: 'upsert',
    onConflict: 'user_id',
    row: {
      nickname: u.nickname,
      participant_code: u.participantCode ?? null,
      preferred_activities: u.preferredActivities,
      has_plant: u.hasPlant,
      plant: u.plant ?? null,
      workshop_code: u.workshopCode || null,
      consent: u.consent,
      large_text: u.largeText,
      sound: u.sound ?? true,
      created_at: u.createdAt,
    },
  })
}

export function syncConsent(c: Consent): void {
  enqueue({ table: 'consent_log', op: 'insert', row: { consent: c } })
}

export function syncCheckIn(c: CheckIn, consent: Consent): void {
  if (!consent.weather) return // 날씨 동의가 없으면 체크인은 보내지 않음
  enqueue({
    table: 'check_ins',
    op: 'upsert',
    row: { id: c.id, date: c.date, emotion: c.emotion, feelings: c.feelings, memo: consent.text ? c.memo || null : null, created_at: c.createdAt },
  })
}

export function syncMissionLog(l: MissionLog, consent: Consent): void {
  const photoOk = l.photoKind === 'photo' ? consent.photo : consent.drawing
  enqueue({
    table: 'mission_logs',
    op: 'upsert',
    row: {
      id: l.id,
      mission_id: l.missionId,
      emotion_before: consent.weather ? l.emotionBefore : null,
      emotion_after: consent.weather ? l.emotionAfter : null,
      auto: !!l.auto,
      meaning: consent.scores ? l.meaning : null,
      okay: consent.scores ? l.okay : null,
      reflection: consent.text ? l.reflection || null : null,
      photo: photoOk ? l.photo : null,
      photo_kind: l.photo ? (l.photoKind ?? 'draw') : null,
      memo: consent.text ? l.memo || null : null,
      shared: l.shared,
      steps: l.steps,
      skipped: l.skipped ?? [],
      entry: l.entry ?? null,
      completed_at: l.completedAt,
    },
  })
}

export function syncReflection(r: WeeklyReflection, consent: Consent): void {
  if (!consent.scores) return
  enqueue({ table: 'reflections', op: 'upsert', row: { id: r.id, date: r.date, answers: r.answers, created_at: r.createdAt } })
}

export function syncVisit(day: string): void {
  enqueue({ table: 'visits', op: 'upsert', onConflict: 'user_id,day', row: { day } })
}

export function syncSelfLetter(l: SelfLetter): void {
  enqueue({ table: 'self_letters', op: 'upsert', row: { id: l.id, text: l.text, written_at: l.writtenAt, open_at: l.openAt } })
}

/** 가벼운 사용 로그. 화면 열기, 설문 버튼 등. 개인 식별 정보는 넣지 않기 */
export function logEvent(name: string, props: Record<string, unknown> = {}): void {
  enqueue({ table: 'events', op: 'insert', row: { name, props } })
}

/** 위기 단어로 109 안내를 띄운 순간 (내용은 저장하지 않음) → 운영자 화면 */
export function alertCrisis(): void {
  enqueue({ table: 'alerts', op: 'insert', row: { kind: 'crisis_words' } })
}

// ---------- 서버 → 기기 (브라우저 저장소가 지워졌을 때 복구) ----------
export interface Snapshot {
  user: User | null
  checkIns: CheckIn[]
  missionLogs: MissionLog[]
  reflections: WeeklyReflection[]
  visits: string[]
  selfLetters: SelfLetter[]
}

/** 세션이 있고 서버에 프로필이 있으면 전부 받아옴. 없으면 null */
export async function pullSnapshot(): Promise<Snapshot | null> {
  if (!supabase) return null
  const session = await ensureSession()
  if (!session) return null
  const uid = session.user.id
  const { data: p } = await supabase.from('profiles').select('*').eq('user_id', uid).maybeSingle()
  if (!p) return null
  const [ci, ml, rf, vs, sl] = await Promise.all([
    supabase.from('check_ins').select('*').eq('user_id', uid).order('created_at'),
    supabase.from('mission_logs').select('*').eq('user_id', uid).order('completed_at'),
    supabase.from('reflections').select('*').eq('user_id', uid).order('created_at'),
    supabase.from('visits').select('day').eq('user_id', uid),
    supabase.from('self_letters').select('*').eq('user_id', uid),
  ])
  type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
  const user: User = {
    nickname: p.nickname,
    preferredActivities: p.preferred_activities ?? [],
    hasPlant: p.has_plant,
    plant: p.plant,
    workshopCode: p.workshop_code ?? '',
    consent: p.consent,
    participantCode: p.participant_code ?? undefined,
    isParticipant: p.is_participant,
    largeText: p.large_text,
    sound: p.sound,
    createdAt: p.created_at,
  }
  return {
    user,
    checkIns: ((ci.data ?? []) as Row[]).map((r) => ({ id: r.id, date: r.date, emotion: r.emotion, feelings: r.feelings ?? [], memo: r.memo ?? '', createdAt: r.created_at })),
    missionLogs: ((ml.data ?? []) as Row[]).map((r) => ({
      id: r.id,
      missionId: r.mission_id,
      emotionBefore: r.emotion_before,
      emotionAfter: r.emotion_after,
      auto: r.auto,
      meaning: r.meaning,
      okay: r.okay,
      reflection: r.reflection ?? '',
      photo: r.photo,
      photoKind: r.photo_kind ?? undefined,
      memo: r.memo ?? '',
      shared: r.shared,
      steps: r.steps ?? [],
      skipped: r.skipped ?? [],
      entry: r.entry ?? undefined,
      completedAt: r.completed_at,
    })),
    reflections: ((rf.data ?? []) as Row[]).map((r) => ({ id: r.id, date: r.date, answers: r.answers, createdAt: r.created_at })),
    visits: ((vs.data ?? []) as Row[]).map((r) => r.day),
    selfLetters: ((sl.data ?? []) as Row[]).map((r) => ({ id: r.id, text: r.text, writtenAt: r.written_at, openAt: r.open_at })),
  }
}

/** "기록 전부 지우기": 서버의 내 행을 지우고 로그아웃 (다음 시작은 새 익명 사용자). 편지·글은 이미 남에게 간 것이라 남김 */
export async function wipeServer(): Promise<void> {
  if (!supabase) return
  const { data } = await supabase.auth.getSession()
  const uid = data.session?.user.id
  if (!uid) return
  for (const t of ['check_ins', 'mission_logs', 'reflections', 'visits', 'self_letters', 'consent_log', 'events', 'profiles']) {
    await supabase.from(t).delete().eq('user_id', uid)
  }
  await supabase.auth.signOut()
  sessionPromiseReset()
}

/** 워크숍 코드가 유효한지 (온보딩에서 참여자 표시용). 서버 없으면 null */
export async function checkWorkshopCode(code: string): Promise<boolean | null> {
  if (!supabase || !code.trim()) return null
  await ensureSession()
  const { data } = await supabase.from('workshop_codes').select('code').eq('active', true).ilike('code', code.trim()).maybeSingle()
  return !!data
}
