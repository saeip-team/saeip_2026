/*
  Supabase 클라이언트. 환경변수(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)가 없으면 null → 앱은 지금처럼 기기 안에서만 동작.
  인증은 익명 로그인 하나: 이름·이메일 안 받음. 세션은 브라우저에 저장되고, 서버 행은 전부 auth.uid() 로 묶임.
  운영자(/admin)만 이메일 매직링크로 로그인 (운영자 계정은 supabase/migrations 의 grant_operator 로 등록).
*/
import { createClient, type SupabaseClient, type Session } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

function makeClient(): SupabaseClient | null {
  // 환경변수가 비었거나 잘못돼도 앱 자체는 떠야 함 (기기 전용으로 동작). 2026-11-09 배포에서 URL 이 빈 값으로 들어가 첫 화면이 하얗게 뜬 적 있음
  if (!url || !anon || !/^https?:\/\//.test(url)) {
    if (url || anon) console.warn('[saeip] Supabase 설정이 올바르지 않아 기기 전용으로 동작합니다')
    return null
  }
  try {
    return createClient(url, anon, { auth: { persistSession: true, autoRefreshToken: true } })
  } catch (e) {
    console.warn('[saeip] Supabase 클라이언트 생성 실패', e)
    return null
  }
}
export const supabase: SupabaseClient | null = makeClient()

/** 서버가 연결돼 있는지 (환경변수 유무) */
export const isCloud = () => supabase !== null

let sessionPromise: Promise<Session | null> | null = null

/** 세션 보장: 없으면 익명 로그인. 동시에 여러 곳에서 불러도 한 번만 로그인 */
export function ensureSession(): Promise<Session | null> {
  if (!supabase) return Promise.resolve(null)
  if (!sessionPromise) {
    const sb = supabase
    sessionPromise = (async () => {
      const { data } = await sb.auth.getSession()
      if (data.session) return data.session
      const { data: anonData, error } = await sb.auth.signInAnonymously()
      if (error) {
        sessionPromise = null // 다음에 다시 시도
        console.warn('[saeip] 익명 로그인 실패', error.message)
        return null
      }
      return anonData.session
    })()
  }
  return sessionPromise
}

/** 로그아웃 뒤 다음 ensureSession 이 새로 로그인하게 */
export function sessionPromiseReset(): void {
  sessionPromise = null
}

/** 지금 로그인된 사용자 id (세션 없으면 null) */
export async function currentUserId(): Promise<string | null> {
  const s = await ensureSession()
  return s?.user.id ?? null
}

/** 운영자인지 (이메일 로그인 + operators 표). Admin 화면용 */
export async function isOperator(): Promise<boolean> {
  if (!supabase) return false
  const { data } = await supabase.auth.getSession()
  if (!data.session || data.session.user.is_anonymous) return false
  const { data: ok } = await supabase.rpc('is_operator')
  return ok === true
}
