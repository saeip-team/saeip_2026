/*
  우체통 서버 계층 (11/7 회의: 날씨 무관 배달, 검수 거쳐 전달, 답장 1회, 우표는 활동한 날 하루 1장)
  - 서버(supabase)가 있으면 letters / letter_deliveries / my_letters / deliver_letter_for_me / reports 를 직접 부름.
    서버 없으면 store.ts 의 기기 함수(목 편지, 5분 뒤 가짜 답장)로 지금처럼 동작.
  - 서버 결과는 기기에도 캐시: 보낸 편지는 store 와 같은 키('saeip.letters.sent'), 받은 편지는 'saeip.letters.inbox.cloud'.
    그래서 기록 탭·오늘 화면은 동기(cachedSent / cachedInbox)로 그리고, 우체통이 열릴 때 서버 값으로 갈아끼움.
  - 모든 함수는 throw 하지 않음. 서버가 안 되면 캐시를 돌려줌.
  TODO(개발): 오프라인에서 보낸 편지는 sync 큐로 다시 보내지만, 큐가 나가기 전엔 "검수 중"으로 보임
*/
import { ensureSession, supabase } from '../lib/supabase'
import {
  getConsent,
  getTodayCheckIn,
  hideLetter,
  letterStatus as deviceStatus,
  listInbox,
  listSentLetters,
  markLetterRead,
  newId,
  replyToLetter,
  sendLetter as deviceSend,
} from './store'
import { enqueue, logEvent } from './sync'
import type { Emotion, InboxLetter, LetterStatus, ReplyIcon, ReplyOption, SentLetter, Stamp } from './types'

// store 의 KEYS.lettersSent 와 같은 키 (store 가 export 안 해서 문자열 그대로)
const SENT_KEY = 'saeip.letters.sent'
const INBOX_KEY = 'saeip.letters.inbox.cloud'

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* 캐시 실패는 다음 기회에 */
  }
}

/** 기기에 남은 보낸 편지 (최신 먼저). 서버 없으면 store 그대로 */
export function cachedSent(): SentLetter[] {
  if (!supabase) return listSentLetters()
  return [...read<SentLetter[]>(SENT_KEY, [])].reverse()
}

/** 기기에 남은 받은 편지 (최신 먼저, 숨긴 것 제외). 서버 없으면 store 그대로 */
export function cachedInbox(): InboxLetter[] {
  if (!supabase) return listInbox()
  return read<InboxLetter[]>(INBOX_KEY, []).filter((l) => !l.hidden)
}

function patchCachedInbox(id: string, patch: Partial<InboxLetter>): void {
  write(
    INBOX_KEY,
    read<InboxLetter[]>(INBOX_KEY, []).map((l) => (l.id === id ? { ...l, ...patch } : l)),
  )
}

/** 편지 보내기. 서버 트리거가 검수 상태(pending/approved)를 정해 돌려줌 */
export async function sendLetter(text: string, stamp: Stamp): Promise<SentLetter> {
  if (!supabase) {
    const l = deviceSend(text, stamp)
    logEvent('letter_send')
    return l
  }
  const weather = getConsent().weather ? (getTodayCheckIn()?.emotion ?? null) : null
  const l: SentLetter = { id: newId('w'), text, stamp, sentAt: new Date().toISOString(), weather, status: 'pending', delivered: false }
  const row = { id: l.id, text, stamp, weather }
  let sent = false
  try {
    const session = await ensureSession()
    if (session) {
      const { data, error } = await supabase
        .from('letters')
        .insert({ ...row, sender: session.user.id })
        .select('status, created_at')
        .single()
      if (!error && data) {
        l.status = data.status as LetterStatus
        l.sentAt = data.created_at as string
        sent = true
      }
    }
  } catch {
    /* 아래에서 큐로 */
  }
  // 못 보냈으면 sync 큐에 넣어 나중에 다시 (기기엔 "검수 중"으로 남음)
  if (!sent) enqueue({ table: 'letters', op: 'insert', row, userCol: 'sender' })
  write(SENT_KEY, [...read<SentLetter[]>(SENT_KEY, []), l])
  logEvent('letter_send', { status: l.status })
  return l
}

type SentRow = {
  id: string
  text: string
  stamp: Stamp
  weather: Emotion | null
  status: LetterStatus
  created_at: string
  reply_mark: string | null
  reply_icon: ReplyIcon | null
  replied_at: string | null
  delivered: boolean
}

/** 내가 보낸 편지 (최신 먼저): 검수 상태, 배달 여부, 답장까지. 기기 캐시도 갱신 */
export async function listSent(): Promise<SentLetter[]> {
  if (!supabase) return listSentLetters()
  try {
    const session = await ensureSession()
    if (!session) return cachedSent()
    const { data, error } = await supabase
      .from('my_letters')
      .select('id, text, stamp, weather, status, created_at, reply_mark, reply_icon, replied_at, delivered')
      .order('created_at')
    if (error || !data) return cachedSent()
    const server: SentLetter[] = (data as SentRow[]).map((r) => ({
      id: r.id,
      text: r.text,
      stamp: r.stamp,
      sentAt: r.created_at,
      weather: r.weather,
      status: r.status,
      delivered: r.delivered,
      reply: r.reply_mark ? { mark: r.reply_mark, icon: r.reply_icon ?? undefined, at: r.replied_at ?? r.created_at } : undefined,
    }))
    // 아직 서버에 못 간 것(오프라인 등)은 기기 것 그대로 둠
    const ids = new Set(server.map((l) => l.id))
    const all = [...server, ...read<SentLetter[]>(SENT_KEY, []).filter((l) => !ids.has(l.id))].sort((a, b) => Date.parse(a.sentAt) - Date.parse(b.sentAt))
    write(SENT_KEY, all)
    return [...all].reverse()
  } catch {
    return cachedSent()
  }
}

type DeliveryRow = {
  id: number
  delivered_at: string
  read_at: string | null
  reply_mark: string | null
  reply_icon: ReplyIcon | null
  replied_at: string | null
  hidden: boolean
  letters: { id: string; text: string; stamp: Stamp; weather: Emotion | null } | { id: string; text: string; stamp: Stamp; weather: Emotion | null }[] | null
}

/** 받은 편지 (최신 먼저). 서버면 오늘 편지를 먼저 배달받고(하루 한 통) 전체를 가져옴 */
export async function fetchInbox(): Promise<InboxLetter[]> {
  if (!supabase) return listInbox()
  try {
    const session = await ensureSession()
    if (!session) return cachedInbox()
    await supabase.rpc('deliver_letter_for_me') // 실패해도 지난 편지는 보여줌
    const { data, error } = await supabase
      .from('letter_deliveries')
      .select('id, delivered_at, read_at, reply_mark, reply_icon, replied_at, hidden, letters(id, text, stamp, weather)')
      .eq('receiver', session.user.id)
      .eq('hidden', false)
      .order('delivered_at', { ascending: false })
    if (error || !data) return cachedInbox()
    const list: InboxLetter[] = (data as unknown as DeliveryRow[]).flatMap((r) => {
      const l = Array.isArray(r.letters) ? r.letters[0] : r.letters
      if (!l) return []
      return [
        {
          id: `in-${r.id}`,
          deliveryId: r.id,
          text: l.text,
          stamp: l.stamp,
          weather: l.weather ?? 3, // 시드 편지는 날씨가 없음 (화면엔 안 씀)
          arrivedAt: r.delivered_at,
          read: !!r.read_at,
          myReply: r.reply_mark ? { mark: r.reply_mark, icon: r.reply_icon ?? undefined, at: r.replied_at ?? r.delivered_at } : undefined,
        },
      ]
    })
    write(INBOX_KEY, list)
    return list
  } catch {
    return cachedInbox()
  }
}

export async function markRead(l: InboxLetter): Promise<void> {
  if (!supabase || l.deliveryId === undefined) return markLetterRead(l.id)
  patchCachedInbox(l.id, { read: true })
  try {
    await supabase.from('letter_deliveries').update({ read_at: new Date().toISOString() }).eq('id', l.deliveryId).is('read_at', null)
  } catch {
    /* 다음에 열 때 다시 */
  }
}

/** 답장은 한 번만 (이미 했으면 아무것도 안 함) */
export async function reply(l: InboxLetter, option: ReplyOption): Promise<void> {
  if (l.myReply) return
  logEvent('letter_reply')
  if (!supabase || l.deliveryId === undefined) return replyToLetter(l.id, option)
  const at = new Date().toISOString()
  patchCachedInbox(l.id, { read: true, myReply: { mark: option.text, icon: option.icon, at } })
  try {
    await supabase
      .from('letter_deliveries')
      .update({ reply_mark: option.text, reply_icon: option.icon ?? null, replied_at: at })
      .eq('id', l.deliveryId)
      .is('reply_mark', null)
  } catch {
    /* 기기엔 남음 */
  }
}

export async function hide(l: InboxLetter): Promise<void> {
  if (!supabase || l.deliveryId === undefined) return hideLetter(l.id)
  patchCachedInbox(l.id, { hidden: true })
  try {
    await supabase.from('letter_deliveries').update({ hidden: true }).eq('id', l.deliveryId)
  } catch {
    /* 기기에선 이미 숨김 */
  }
}

/** 숨기고 신고 (운영자 화면 reports 로). 서버 없으면 숨기기만 */
export async function report(l: InboxLetter, reason: string): Promise<void> {
  if (!supabase || l.deliveryId === undefined) return hideLetter(l.id)
  patchCachedInbox(l.id, { hidden: true })
  try {
    const session = await ensureSession()
    await supabase.from('letter_deliveries').update({ hidden: true, reported: true }).eq('id', l.deliveryId)
    const { data } = await supabase.from('letter_deliveries').select('letter_id').eq('id', l.deliveryId).maybeSingle()
    if (session && data) {
      await supabase.from('reports').insert({ target_type: 'letter', target_id: data.letter_id as string, reporter: session.user.id, reason })
    }
  } catch {
    /* 기기에선 이미 숨김 */
  }
}

/** 검수 중 / 못 보냄 / 날아가는 중 / 도착 / 답장 옴 */
export type SentState = 'checking' | 'held' | 'flying' | 'arrived' | 'replied'
export function letterStatus(l: SentLetter): SentState {
  if (l.status === 'pending') return 'checking'
  if (l.status === 'rejected') return 'held'
  if (l.reply) return 'replied'
  if (l.delivered !== undefined) return l.delivered ? 'arrived' : 'flying'
  return deviceStatus(l)
}
