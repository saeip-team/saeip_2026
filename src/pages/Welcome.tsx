// 첫 화면: 초록 바탕에 새싹이 한 획씩 그려지고 "새 잎" 글씨가 써짐
//   - 로그인 전(/login): 다 그려지면 초록이 위로 올라가고 아래서 종이 한 장(로그인)이 올라옴. 초록 칸엔 손가락으로 끄적일 수 있음 (안내 문구 없이 숨은 재미로)
//   - 로그인 돼 있으면(mode="splash"): 그려지고 나서 초록 막이 위로 걷히며 바로 오늘 화면. 톡 누르면 바로 넘어감
// 앱을 새로 열 때 한 번만 (store.introSeen)
// TODO(개발): 카카오, Apple 로그인 연결. 실제 버튼은 각 사 로그인 버튼 가이드(색, 로고, 문구)를 따라야 함. 지금은 둘 다 온보딩으로 감
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useSearchParams, Link } from 'react-router-dom'
import ChalkCanvas from '../components/welcome/ChalkCanvas'
import SproutDoodle, { SPROUT_DRAW_MS } from '../components/welcome/SproutDoodle'
import { getUser, introSeen, markIntroSeen } from '../data/store'

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const INTRO_MS = SPROUT_DRAW_MS + 700 // 새싹 + 글씨까지

/** 새싹 + 글씨 (두 모드 공통) */
function Mark() {
  return (
    <>
      <SproutDoodle className="pointer-events-auto w-40 text-on-primary" />
      <p className="anim-write -mt-1 font-hand text-[68px] font-bold leading-none text-on-primary" style={{ '--d': `${SPROUT_DRAW_MS - 250}ms` } as React.CSSProperties}>
        새 잎
      </p>
    </>
  )
}

/** 로그인 돼 있을 때: 오늘 화면 위에 잠깐 덮였다가 걷힘 */
export function Splash({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    markIntroSeen()
    const t = setTimeout(() => setLeaving(true), reduceMotion() ? 400 : INTRO_MS)
    return () => clearTimeout(t)
  }, [])
  // 시작 화면이 떠 있는 동안엔 사용법 ? 버튼을 숨김 (HelpTour 가 이 표시를 봄)
  useEffect(() => {
    document.body.dataset.splash = '1'
    window.dispatchEvent(new Event('saeip:splash'))
    return () => {
      delete document.body.dataset.splash
      window.dispatchEvent(new Event('saeip:splash'))
    }
  }, [])
  useEffect(() => {
    if (!leaving) return
    const t = setTimeout(onDone, reduceMotion() ? 0 : 650)
    return () => clearTimeout(t)
  }, [leaving, onDone])

  return (
    <div
      onClick={() => setLeaving(true)}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-primary transition-transform duration-[650ms] ease-[cubic-bezier(.7,0,.3,1)]"
      style={{ transform: leaving ? 'translateY(-105%)' : 'none' }}
      aria-label="새 잎"
    >
      <div className="pointer-events-none flex flex-col items-center">
        <Mark />
      </div>
      <TornEdge className="absolute -bottom-[18px] left-0 rotate-180 text-primary" />
    </div>
  )
}

/** 로그인 전 */
export default function Welcome() {
  const navigate = useNavigate()
  // /login?preview : 로그인 돼 있어도 첫 화면을 처음부터 다시 보기 (디자인 확인용)
  const preview = useSearchParams()[0].has('preview')
  const [open, setOpen] = useState(() => (!preview && introSeen()) || reduceMotion())
  const sheet = useRef<HTMLDivElement>(null)
  const [sheetH, setSheetH] = useState(360)

  useEffect(() => {
    markIntroSeen()
    if (open) return
    const t = setTimeout(() => setOpen(true), INTRO_MS)
    return () => clearTimeout(t)
    // 처음 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // 종이 높이를 계속 잼: 손글씨 폰트가 늦게 오면 종이가 커져서, 처음 잰 값만 쓰면 새싹, 글씨가 종이에 붙음
  useLayoutEffect(() => {
    const el = sheet.current
    if (!el) return
    const measure = () => setSheetH(el.offsetHeight)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  if (getUser() && !preview) return <Navigate to="/" replace />

  // TODO(개발): 실제 로그인. 지금은 바로 온보딩(이름, 끌리는 것, 워크숍 코드)으로
  const start = () => navigate('/onboarding')

  return (
    <div className="relative mx-auto h-dvh w-full max-w-[430px] overflow-hidden bg-primary" onClick={() => !open && setOpen(true)}>
      {/* 초록 칸: 손가락으로 끄적이기 */}
      <ChalkCanvas className="absolute inset-0 size-full" />
      <div
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)]"
        style={{ transform: open ? `translateY(${-sheetH / 2 - 6}px) scale(0.8)` : 'none' }}
      >
        <Mark />
      </div>

      {/* 아래서 올라오는 종이 한 장 */}
      <div
        ref={sheet}
        className="paper absolute inset-x-0 bottom-0 transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)]"
        style={{ transform: open ? 'none' : 'translateY(calc(100% + 24px))' }}
      >
        <TornEdge className="absolute -top-[17px] left-0 text-bg" />
        <div className="flex flex-col px-6 pb-[max(env(safe-area-inset-bottom),20px)] pt-6">
          <h1 className="font-hand text-[30px] font-bold leading-snug">
            반가워!
            <br />
            마음에 물 주러 갈래?
          </h1>
          <div className="mt-5 flex flex-col gap-3">
            <button
              onClick={start}
              className="sketch flex min-h-14 items-center justify-center gap-2 text-[17px] font-bold text-[#191919] [--sketch-fill:#FEE500] [--sketch-line:#191919]"
            >
              <TalkIcon />
              카카오로 시작하기
            </button>
            <button
              onClick={start}
              className="sketch sketch-alt flex min-h-14 items-center justify-center text-[17px] font-bold text-on-primary [--sketch-fill:var(--app-text)] [--sketch-line:var(--app-text)]"
            >
              Apple로 시작하기
            </button>
          </div>
          <button onClick={start} className="mt-4 min-h-11 self-center text-[15px] font-medium text-muted underline underline-offset-4">
            로그인 없이 먼저 써볼래
          </button>
          <p className="t-desc mt-2 text-center text-[13px]">
            <Link to="/terms" className="underline underline-offset-2">이용약관</Link>과
            <br />
            <Link to="/terms" className="underline underline-offset-2">개인정보 처리방침</Link>에 동의
          </p>
        </div>
      </div>
    </div>
  )
}

/** 종이를 손으로 찢은 듯한 윗변 */
function TornEdge({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 20" preserveAspectRatio="none" className={`h-5 w-full ${className}`} aria-hidden style={{ filter: 'url(#wobble)' }}>
      <path
        d="M0 20V11c14 3 22-6 38-3s24 7 40 2 22-7 39-3 25 8 42 3 21-6 37-2 27 7 44 2 20-6 36-2 26 6 42 1 22-4 38 0 17 4 44 1v10z"
        fill="currentColor"
      />
    </svg>
  )
}

/** 카카오 말풍선 (손그림) */
function TalkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
      <path d="M12 4C6.8 4 3 7.1 3 10.8c0 2.4 1.6 4.4 4 5.6l-.9 3.4 3.8-2.5c.7.1 1.4.2 2.1.2 5.2 0 9-3.1 9-6.8S17.2 4 12 4z" fill="#191919" />
    </svg>
  )
}
