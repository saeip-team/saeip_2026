// 사용법 안내: 오른쪽 위 초록 동그라미 ? 버튼 → 탭을 하나씩 넘기며 설명 (홈 → 미션 → 내 기록 → 커뮤니티 → 우체통 → 프로필)
// - 신규 이용자: ? 버튼만 빼고 화면을 옅게 어둡게 + "사용 설명을 보려면 이 버튼을 누르세요" (한 번 열거나 닫으면 다시 안 뜸, 기기에 저장)
// - 설명하는 동안에도 뒤 화면은 옅게 어둡게 (보이긴 함), 설명 칸과 ? 버튼만 밝게
// - 프로필에서 "사용법 ? 버튼" 을 끄면 안 보임 (User.showHelp)
// - 설명 칸은 아래 탭 바로 위에 떠서 화면을 가리지 않게
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getUser } from '../data/store'

const STEPS: { path: string; title: string; text: string }[] = [
  { path: '/', title: '홈', text: '여기에서 현재 너의 식물이 얼마나 자랐는지 알 수 있어.\n단계별로 씨앗 → 새싹 → 꽃 → 나무 → 열매 순서로 자라.' },
  { path: '/missions', title: '미션', text: '오늘 해볼 미션을 고르는 곳이야.\n위에는 오늘의 추천 미션, 아래에는 활동 종류별 미션이 있어. 미션을 끝내면 새 잎이 자라고 우표가 생겨.' },
  { path: '/journal', title: '내 기록', text: '적어둔 날씨와 한 미션이 달력에 모여.\n날짜를 누르면 그날 일기 장을 볼 수 있어.' },
  { path: '/community', title: '커뮤니티', text: '다른 사람들이 남긴 하루를 볼 수 있어.\n게시물 작성으로 글, 그림, 사진을 올리고 공감도 눌러봐.' },
  { path: '/mail', title: '우체통', text: '오늘 네가 듣고 싶었던 말을 누군가에게 익명 편지로 건네는 곳이야.\n다른 미션을 한 날 우표가 생기고, 바람이 데려온 편지는 우체통에 쌓여.' },
  { path: '/me', title: '프로필', text: '내 새 잎과 식물, 글씨 크기, 소리, 그린테라피랑 나누는 기록을 바꿀 수 있어.\n오른쪽 위 ? 버튼도 여기서 끌 수 있어.' },
]

const SEEN_KEY = 'saeip.helpSeen'
const seen = () => {
  try {
    return localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return true
  }
}

export default function HelpTour() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [show, setShow] = useState(() => getUser()?.showHelp ?? true)
  const [step, setStep] = useState<number | null>(null)
  const [fresh, setFresh] = useState(() => !seen())
  useEffect(() => {
    const on = () => setShow(getUser()?.showHelp ?? true)
    window.addEventListener('saeip:user', on)
    return () => window.removeEventListener('saeip:user', on)
  }, [])

  const go = (i: number) => {
    setStep(i)
    if (pathname !== STEPS[i].path) navigate(STEPS[i].path)
  }
  const markSeen = () => {
    setFresh(false)
    try {
      localStorage.setItem(SEEN_KEY, '1')
    } catch {
      // 무시
    }
  }
  const start = () => {
    markSeen()
    go(0)
  }
  const end = () => setStep(null)

  if (!show && step === null) return null
  const cur = step !== null ? STEPS[step] : null
  const last = step === STEPS.length - 1

  // 처음 온 사람에게 안내하는 중이거나 설명하는 중이면 뒤를 옅게 어둡게
  const dim = !!cur || (fresh && show)

  return (
    <>
      {dim && (
        <div
          className="anim-fade-up fixed inset-0 z-30 bg-text/45"
          // 처음 안내는 바깥을 누르면 닫힘 (다음부턴 안 뜸). 설명 중엔 바깥을 눌러도 그대로
          onClick={cur ? undefined : markSeen}
          aria-hidden
        />
      )}
      {/* ? 버튼: 화면 오른쪽 위 (가운데 430px 틀 기준). 어둡게 깔린 막보다 위 */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 mx-auto w-full max-w-[430px]">
        <button
          type="button"
          onClick={cur ? end : start}
          aria-label={cur ? '사용법 설명 끝내기' : '사용법 보기'}
          className="pointer-events-auto absolute right-2 top-[max(env(safe-area-inset-top),4px)] flex size-11 items-center justify-center"
        >
          <span className="relative flex size-8 items-center justify-center rounded-full bg-primary text-[18px] font-extrabold leading-none text-on-primary shadow-sm">
            {fresh && <span className="absolute inset-0 animate-ping rounded-full bg-primary/60" aria-hidden />}
            ?
          </span>
        </button>
        {/* 신규 이용자 첫 안내: ? 버튼 바로 아래 말풍선 */}
        {fresh && !cur && (
          <div className="anim-fade-up pointer-events-auto absolute right-3 top-[calc(max(env(safe-area-inset-top),4px)+48px)] w-[220px]">
            <span aria-hidden className="absolute -top-2 right-4 size-4 rotate-45 bg-bg" />
            <div className="relative rounded-2xl bg-bg px-4 py-3 shadow-lg">
              <p className="text-[15px] font-bold leading-snug">사용 설명을 보려면 이 버튼을 누르세요</p>
              <button type="button" onClick={markSeen} className="mt-1 min-h-8 text-[13px] text-muted">
                나중에 볼게
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 설명 칸: 아래 탭 바로 위 */}
      {cur && (
        <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+72px)] z-40 mx-auto w-full max-w-[430px] px-3">
          <div role="dialog" aria-label={`${cur.title} 설명`} className="sketch anim-fade-up px-5 pb-3 pt-4 [--sketch-fill:var(--app-bg)]">
            <p className="flex items-center justify-between">
              <span className="t-q text-primary">{cur.title}</span>
              <span className="t-meta">
                {step! + 1} / {STEPS.length}
              </span>
            </p>
            <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed">{cur.text}</p>
            <button
              type="button"
              onClick={() => (last ? end() : go(step! + 1))}
              className="sketch mt-3 flex min-h-11 w-full items-center justify-center text-[16px] font-bold text-on-primary [--sketch-fill:var(--app-primary)] [--sketch-line:var(--app-primary)]"
            >
              {last ? '설명 끝내기' : '다음 설명 →'}
            </button>
            {!last && (
              <button type="button" onClick={end} className="mx-auto mt-1 block min-h-9 px-3 text-[13px] text-muted">
                설명 끝내기
              </button>
            )}
          </div>
        </div>
      )}
    </>
  )
}
