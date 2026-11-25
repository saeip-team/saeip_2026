import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import Layout from './components/Layout'
import { bootstrap } from './data/bootstrap'
import { clearNotice, getUser, introSeen, peekNotice, settleStaleGuide } from './data/store'
import { logEvent } from './data/sync'
import { unlock } from './lib/sound'
import SurveyBar from './components/SurveyBar'
import Admin from './pages/Admin'
import Terms from './pages/Terms'
import Together from './pages/Together'
import CheckIn from './pages/CheckIn'
import LetterRead from './pages/LetterRead'
import LetterWrite from './pages/LetterWrite'
import Home from './pages/Home'
import Journal from './pages/Journal'
import Me from './pages/Me'
import MissionDetail from './pages/MissionDetail'
import MissionGuide from './pages/MissionGuide'
import Missions from './pages/Missions'
import Onboarding from './pages/Onboarding'
import Reflection from './pages/Reflection'
import Welcome, { Splash } from './pages/Welcome'

/** 저장된 사용자가 없으면 어디서든 첫 화면(로그인)으로 */
function RequireUser({ children }: { children: ReactNode }) {
  return getUser() ? children : <Navigate to="/login" replace />
}

export default function App() {
  // 로그인 돼 있으면 앱 열 때 초록 인트로가 잠깐 덮였다가 걷히고 바로 오늘 화면
  // 앱을 열 때: 화면을 그리기 전에 먼저 정리해야 오늘 화면이 바로 알려줄 수 있음 (Home 의 peekNotice)
  useState(() => settleStaleGuide())
  const [splash, setSplash] = useState(() => !!getUser() && !introSeen())
  const hideSplash = useCallback(() => setSplash(false), [])
  const navigate = useNavigate()
  const { pathname } = useLocation()
  // 서버 연결: 밀린 동기화 보내기 + (기기 저장소가 비었으면) 서버에서 복구
  const [, rerender] = useState(0)
  useEffect(() => {
    if (window.location.pathname.startsWith('/admin')) return // 운영자 기기: 익명 로그인·복구 안 함
    void bootstrap().then((restored) => {
      if (restored) {
        rerender((n) => n + 1)
        navigate('/', { replace: true })
      }
    })
  }, [navigate])
  // 소리: iOS 는 첫 터치 뒤에만 소리가 나서, 첫 터치에서 오디오를 깨워 둠
  useEffect(() => {
    document.addEventListener('pointerdown', unlock, { once: true })
    return () => document.removeEventListener('pointerdown', unlock)
  }, [])
  // 화면 열기 로그 (어떤 화면을 얼마나 쓰는지. 개인 식별 정보 없음)
  useEffect(() => {
    if (pathname.startsWith('/admin')) return
    logEvent('screen', { path: pathname.replace(/\/[^/]+\/go$/, '/:id/go').replace(/\/(missions|mail)\/[^/]+$/, '/$1/:id') })
  }, [pathname])

  // 산책처럼 화면을 끄고 하는 미션: 타이머 끝나고 오래 지나서 돌아오면 한 걸로 적어둠
  //   다른 앱에 갔다가(화면 꺼짐 포함) 돌아올 때. 가이드·오늘 화면에 있었으면 오늘 화면에서 바로 알려줌
  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== 'visible' || !settleStaleGuide()) return
      if (/^\/missions\/[^/]+\/go$/.test(pathname) || pathname === '/') {
        const toast = peekNotice() ?? undefined
        clearNotice()
        navigate('/', { replace: true, state: { toast } })
      }
    }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [pathname, navigate])
  return (
    <>
      <Routes>
        <Route path="/login" element={<Welcome />} />
        <Route element={<Layout showTabs={false} />}>
          <Route path="/onboarding" element={<Onboarding />} />
        </Route>
        {/* 탭 화면 */}
        <Route
          element={
            <RequireUser>
              <Layout />
            </RequireUser>
          }
        >
          <Route path="/" element={<Home />} />
          <Route path="/missions" element={<Missions />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/mail" element={<Together />} />
          <Route path="/community" element={<Together />} />
          <Route path="/me" element={<Me />} />
        </Route>
        {/* 한 가지에 집중하는 흐름: 탭바 숨김 */}
        <Route
          element={
            <RequireUser>
              <Layout showTabs={false} />
            </RequireUser>
          }
        >
          <Route path="/checkin" element={<CheckIn />} />
          <Route path="/missions/:id" element={<MissionDetail />} />
          <Route path="/missions/:id/go" element={<MissionGuide />} />
          <Route path="/missions/:id/done" element={<Navigate to="../go" relative="path" replace />} />
          <Route path="/reflection" element={<Reflection />} />
          <Route path="/mail/write" element={<LetterWrite />} />
          <Route path="/mail/:id" element={<LetterRead />} />
        </Route>
        {/* 참여자 가입 없이도 여는 화면: 안내, 운영자(이메일 로그인) */}
        <Route element={<Layout showTabs={false} />}>
          <Route path="/terms" element={<Terms />} />
          <Route path="/admin" element={<Admin />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {/* 설문 기간: 모든 화면 맨 위 띠 (시작 화면이 걷힌 뒤에) */}
      <SurveyBar hidden={splash} />
      {splash && <Splash onDone={hideSplash} />}
    </>
  )
}
