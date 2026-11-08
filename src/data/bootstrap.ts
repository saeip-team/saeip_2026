/*
  앱 시작 때 한 번: 서버 연결이 있으면
  1) 기기에 사용자가 없는데 서버 세션·프로필이 남아 있으면 (브라우저 저장소가 지워진 경우) 서버에서 받아 복구
  2) 밀린 동기화 보내기 시작
  서버가 없으면 아무것도 안 함. App.tsx 에서 부름
*/
import { isCloud } from '../lib/supabase'
import { getUser, restoreSnapshot } from './store'
import { pullSnapshot, startSync } from './sync'

/** 복구가 일어났으면 true (App 이 화면을 다시 그리게) */
export async function bootstrap(): Promise<boolean> {
  if (!isCloud()) return false
  let restored = false
  if (!getUser()) {
    try {
      const snap = await pullSnapshot()
      if (snap?.user) {
        restoreSnapshot(snap)
        restored = true
      }
    } catch (e) {
      console.warn('[saeip] 서버 복구 실패', e)
    }
  }
  startSync()
  return restored
}
