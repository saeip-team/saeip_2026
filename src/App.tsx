import { useCallback, useState, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { getUser, introSeen } from './data/store'
import Admin from './pages/Admin'
import CheckIn from './pages/CheckIn'
import LetterRead from './pages/LetterRead'
import LetterWrite from './pages/LetterWrite'
import Mailbox from './pages/Mailbox'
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
  const [splash, setSplash] = useState(() => !!getUser() && !introSeen())
  const hideSplash = useCallback(() => setSplash(false), [])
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
          <Route path="/mail" element={<Mailbox />} />
          <Route path="/community" element={<Navigate to="/mail" replace />} />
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
          <Route path="/admin" element={<Admin />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {splash && <Splash onDone={hideSplash} />}
    </>
  )
}
