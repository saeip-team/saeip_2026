import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { getUser, recordVisit } from '../data/store'
import BottomTabBar from './BottomTabBar'
import HelpTour from './HelpTour'

/** 모바일 화면 틀: 가운데 정렬, 최대 폭 430px, 하단 탭 공간 확보 */
export default function Layout({ showTabs = true }: { showTabs?: boolean }) {
  const { pathname } = useLocation()
  const [large, setLarge] = useState(() => !!getUser()?.largeText)
  useEffect(() => {
    const on = () => setLarge(!!getUser()?.largeText)
    window.addEventListener('saeip:user', on)
    return () => window.removeEventListener('saeip:user', on)
  }, [])
  // 앱을 연 날 기록 (나 탭의 D+)
  useEffect(() => {
    if (getUser()) recordVisit()
  }, [])
  // 화면이 바뀌면 맨 위부터 보이게
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px] paper" style={large ? { zoom: 1.15 } : undefined}>
      <main className={showTabs ? 'pb-24' : ''}>
        <Outlet />
      </main>
      {showTabs && <BottomTabBar />}
      {/* 사용법 ? 버튼과 설명: 탭 화면에서만 */}
      {showTabs && <HelpTour key={pathname} />}
    </div>
  )
}
