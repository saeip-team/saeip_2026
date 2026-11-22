import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import Scribble from './Scribble'

// 탭 아이콘도 펜으로 대충 그린 선 (wobble 필터로 흔들림)
const pen = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'url(#wobble)' }}>
    {d}
  </svg>
)

const TABS = [
  { to: '/', label: '홈', end: true, icon: pen(<><path d="M3.6 11.4c2.8-2.6 5.6-5.1 8.4-7.6 2.9 2.4 5.7 5 8.4 7.6" /><path d="M5.9 9.6c-.2 3.6-.1 7.2.1 10.8 4 .2 8 .2 12 0 .2-3.6.2-7.2 0-10.8" /><path d="M10 20.3c-.1-2.1-.1-4.1.1-6.1 1.3-.1 2.6-.1 3.9 0 .1 2 .1 4 0 6.1" /></>) },
  { to: '/missions', label: '미션', end: false, icon: pen(<><path d="M12 8.2c2.2 0 3.9 1.6 3.8 3.9-.1 2.2-1.8 3.8-3.9 3.7-2.2 0-3.7-1.7-3.6-3.9.1-2 1.6-3.7 3.7-3.7z" /><path d="M12 2.8v2.4M12 19v2.3M2.9 12h2.3M18.8 12.2h2.3M5.6 5.4l1.6 1.7M16.9 17l1.6 1.5M5.4 18.5l1.7-1.6M17 7l1.5-1.6" /></>) },
  { to: '/journal', label: '내 기록', end: false, icon: pen(<><path d="M5 3.5c4.5-.3 9.5-.2 14 .2.3 5.6.2 11.2-.1 16.8-4.6.3-9.3.3-13.9-.1-.3-5.6-.3-11.3 0-16.9z" /><path d="M8.5 8.5h7M8.5 12h6M8.5 15.5h4" /></>) },
  // 커뮤니티가 이 탭의 첫 화면. 우체통(/mail)은 같은 탭 안 토글이라 거기 있어도 이 탭에 불이 들어옴
  // 아이콘은 우체통 그대로 (사람 모양은 '나' 탭과 너무 비슷해서)
  { to: '/community', label: '커뮤니티', end: false, also: ['/mail'], icon: pen(<><path d="M4.5 10.5c0-3 2.4-5.4 5.4-5.4h4.4c2.9 0 5.2 2.4 5.2 5.3v8.3c-5 .3-10 .3-15 0z" /><path d="M9.8 5.2c2.6.1 4.6 2.4 4.5 5.2v8.4M12 4.9V2.8h3.2" /><path d="M7 11.3h4.5" /><path d="M12 19v2.6" /></>) },
  { to: '/me', label: '프로필', end: false, icon: pen(<><path d="M12 4.5c2 0 3.5 1.6 3.4 3.7-.1 2-1.6 3.4-3.5 3.4-2 0-3.4-1.6-3.3-3.6 0-2 1.5-3.5 3.4-3.5z" /><path d="M4.8 20.3c.8-3.8 3.8-5.9 7.3-5.9 3.4 0 6.3 2 7.2 5.8" /></>) },
]

export default function BottomTabBar() {
  const { pathname } = useLocation()
  return (
    <nav className="fixed bottom-0 left-1/2 z-20 w-full max-w-[430px] -translate-x-1/2 paper pb-[env(safe-area-inset-bottom)]">
      {/* 위쪽 경계도 손으로 그은 선 */}
      <svg aria-hidden viewBox="0 0 400 6" preserveAspectRatio="none" className="block h-1.5 w-full text-text">
        <path d="M0 3c60-2 120 1 190-1s140 2 210 0" fill="none" stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="grid grid-cols-5">
        {TABS.map((t) => {
          // 같은 탭 안 다른 화면(커뮤니티 탭의 우체통)에 있어도 불이 들어오게
          const also = 'also' in t && t.also?.some((p) => pathname.startsWith(p))
          return (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                `flex min-h-15 flex-col items-center justify-center gap-0.5 text-[12px] ${isActive || also ? 'font-bold text-text' : 'font-medium text-muted'}`
              }
            >
              {({ isActive: hit }) => {
                const isActive = hit || !!also
                return (
                  <>
                    <span key={String(isActive)} className={`relative ${isActive ? 'anim-pop' : ''}`}>
                      {isActive && <Scribble className="-inset-x-2.5 -inset-y-1.5 h-[calc(100%+12px)] w-[calc(100%+20px)] text-primary" />}
                      {t.icon}
                    </span>
                    {t.label}
                  </>
                )
              }}
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
