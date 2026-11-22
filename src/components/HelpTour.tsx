// 사용법 안내: 오른쪽 위 초록 동그라미 ? 버튼 → 지금 보고 있는 페이지를 몇 칸으로 나눠 하나씩 설명
// - 설명할 곳(data-help="...")으로 화면을 스크롤하고 그 부분만 밝게, 나머지는 옅게 어둡게 (보이긴 함)
// - 페이지마다 처음 들어오면: ? 버튼만 빼고 옅게 어둡게 + "해당 페이지에 대한 설명을 보려면 이 버튼을 누르세요"
//   (한 번 열거나 닫으면 그 페이지에선 다시 안 뜸, 기기에 저장)
// - 프로필에서 "사용법 ? 버튼" 을 끄면 안 보임 (User.showHelp)
// 화면 확대(글씨 크게, zoom) 영향을 안 받게 body 에 바로 그림 (portal). 페이지가 바뀌면 Layout 이 key 로 새로 만듦
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { getUser } from '../data/store'

type Step = { target: string; text: string }

const PAGES: Record<string, { title: string; steps: Step[] }> = {
  '/': {
    title: '홈',
    steps: [
      { target: 'plant', text: '여기에서 현재 너의 식물이 얼마나 자랐는지 알 수 있어.\n단계별로 씨앗 → 새싹 → 꽃 → 나무 → 열매 순서로 자라.' },
      { target: 'weather', text: '오늘 마음 날씨를 적는 칸이야.\n눌러서 하나 골라줘.' },
      { target: 'today-mission', text: '오늘의 추천 미션이야.\n눌러서 바로 해볼 수 있어.' },
      { target: 'week', text: '이번 주에 날씨를 적고 미션을 한 날이 여기 모여.' },
    ],
  },
  '/missions': {
    title: '미션',
    steps: [
      { target: 'recommend', text: '새 잎이 오늘 해볼 미션을 하나 골라줬어.\n누르면 바로 시작할 수 있어.' },
      { target: 'categories', text: '활동 종류별로 미션이 모여 있어.\n물방울은 식물, 구름은 산책, 해는 감각, 바람은 대화야.' },
      { target: 'letter-mission', text: '익명 편지는 특별 미션이야.\n다른 미션을 한 날 우표가 생겨서 보낼 수 있어.' },
      { target: 'prefs', text: '미션 끝에 준 점수를 모아서 보여줘.\n안 해본 미션도 여기서 찾을 수 있어.' },
    ],
  },
  '/journal': {
    title: '내 기록',
    steps: [{ target: 'calendar', text: '적어둔 날씨와 한 미션이 달력에 모여.\n날짜를 누르면 아래에서 그날 일기 장을 볼 수 있어.' }],
  },
  '/community': {
    title: '커뮤니티',
    steps: [
      { target: 'toggle', text: '위에서 커뮤니티와 익명 편지를 오갈 수 있어.' },
      { target: 'write', text: '게시물 작성으로 오늘 하루를 글, 그림, 사진으로 남겨봐.\n닉네임만 보여.' },
      { target: 'feed', text: '다른 사람들이 남긴 하루야.\n공감을 눌러 마음을 전해봐.' },
    ],
  },
  '/mail': {
    title: '우체통',
    steps: [
      { target: 'mailbox', text: '오늘 네가 듣고 싶었던 말을 누군가에게 익명 편지로 건네는 곳이야.\n새 편지가 오면 우체통을 눌러 열어봐.' },
      { target: 'letter-write', text: '다른 미션을 한 날 우표가 한 장 생겨서 익명 편지를 쓸 수 있어.\n30일 뒤의 나에게도 써볼 수 있어.' },
      { target: 'inbox', text: '바람이 데려온 편지가 여기 쌓여.\n읽고 짧게 답장해봐.' },
    ],
  },
  '/me': {
    title: '프로필',
    steps: [
      { target: 'me-plant', text: '내 새 잎과 함께한 날(D+)을 볼 수 있어.' },
      { target: 'settings', text: '글씨 크기와 소리를 바꿀 수 있어.\n오른쪽 위 ? 버튼도 여기서 끌 수 있어.' },
      { target: 'consent', text: '그린테라피랑 나눌 기록을 항목별로 고를 수 있어.' },
    ],
  },
}

const seenKey = (page: string) => `saeip.helpSeen:${page}`
const wasSeen = (page: string) => {
  try {
    return localStorage.getItem(seenKey(page)) === '1'
  } catch {
    return true
  }
}

const find = (target: string) => document.querySelector<HTMLElement>(`[data-help="${target}"]`)
// ? 버튼 아래부터 보이게 (위쪽 여백)
const TOP_GAP = 60
// 아래 탭 윗선 (아이폰 홈 막대 자리까지 포함해서 실제 위치로)
const tabTop = () => document.querySelector('nav.fixed')?.getBoundingClientRect().top ?? window.innerHeight - 72

export default function HelpTour() {
  const { pathname } = useLocation()
  const page = PAGES[pathname] ? pathname : null
  const [show, setShow] = useState(() => getUser()?.showHelp ?? true)
  const [step, setStep] = useState<number | null>(null)
  const [fresh, setFresh] = useState(() => (page ? !wasSeen(page) : false))
  const [rect, setRect] = useState<DOMRect | null>(null)
  // 설명 칸을 위에 둘지 아래에 둘지: 설명하는 곳을 덜 가리는 쪽
  const [place, setPlace] = useState<'top' | 'bottom'>('bottom')
  const cardRef = useRef<HTMLDivElement>(null)
  const [splash, setSplash] = useState(() => document.body.dataset.splash === '1')
  useEffect(() => {
    const on = () => setSplash(document.body.dataset.splash === '1')
    window.addEventListener('saeip:splash', on)
    return () => window.removeEventListener('saeip:splash', on)
  }, [])

  useEffect(() => {
    const on = () => setShow(getUser()?.showHelp ?? true)
    window.addEventListener('saeip:user', on)
    return () => window.removeEventListener('saeip:user', on)
  }, [])

  const steps = page ? PAGES[page].steps : []
  const cur = step !== null ? steps[step] : null

  // 설명할 곳으로 스크롤하고, 스크롤하는 동안 밝은 칸이 따라가게 위치를 잼
  const target = cur?.target
  useEffect(() => {
    if (!target) return
    const el = find(target)
    if (el) window.scrollTo({ top: Math.max(0, window.scrollY + el.getBoundingClientRect().top - TOP_GAP), behavior: 'smooth' })
    let raf = 0
    // 위·아래 중 덜 가리는 쪽 고르기
    const decide = (r: DOMRect) => {
      const ch = cardRef.current?.offsetHeight ?? 150
      const bottomCardTop = tabTop() - ch - 12
      const topCardBottom = TOP_GAP + ch + 8
      const overBottom = Math.max(0, r.bottom + 6 - bottomCardTop)
      const overTop = Math.max(0, topCardBottom - (r.top - 6))
      return { side: overBottom <= overTop ? ('bottom' as const) : ('top' as const), overTop, topCardBottom }
    }
    const measure = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const e = find(target)
        const r = e ? e.getBoundingClientRect() : null
        if (!r) return setRect(null)
        const d = decide(r)
        setPlace(d.side)
        // 화면보다 긴 칸(나의 선호도 등)은 설명 칸에 안 가려진 부분만 밝게
        const ch = cardRef.current?.offsetHeight ?? 150
        const top = d.side === 'top' ? Math.max(r.top, d.topCardBottom + 8) : r.top
        const bottom = d.side === 'bottom' ? Math.min(r.bottom, tabTop() - ch - 20) : Math.min(r.bottom, tabTop() - 8)
        setRect(new DOMRect(r.left, top, r.width, Math.max(24, bottom - top)))
      })
    }
    measure()
    window.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    // 스크롤이 끝난 뒤: 맨 아래라 더 못 내려가서 설명 칸이 위로 갔는데 여전히 겹치면, 그만큼 살짝 올려서 칸 아래로 보이게
    const t = setTimeout(() => {
      const e = find(target)
      if (e) {
        const d = decide(e.getBoundingClientRect())
        if (d.side === 'top' && d.overTop > 0) window.scrollBy({ top: -d.overTop, behavior: 'smooth' })
      }
      measure()
    }, 500)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
      clearTimeout(t)
    }
  }, [target])

  const markSeen = () => {
    setFresh(false)
    if (!page) return
    try {
      localStorage.setItem(seenKey(page), '1')
    } catch {
      // 무시
    }
  }
  // 화면에 없는 칸(예: 편지가 없을 때)은 건너뜀
  const next = (from: number) => {
    for (let i = from; i < steps.length; i++) if (find(steps[i].target)) return setStep(i)
    setStep(null)
  }
  const start = () => {
    markSeen()
    next(0)
  }
  const end = () => setStep(null)

  if (!page || splash || (!show && step === null)) return null
  const hasNext = step !== null && steps.slice(step + 1).some((s) => find(s.target))
  const pad = 6

  return createPortal(
    <>
      {/* 어둡게: 설명 중엔 설명할 곳만 뚫린 그림자, 처음 안내 땐 전체 */}
      {cur ? (
        <>
          <div className="fixed inset-0 z-[60]" aria-hidden />
          {rect && target ? (
            <div
              aria-hidden
              className="pointer-events-none fixed z-[60] rounded-2xl ring-2 ring-primary transition-all duration-300"
              style={{
                left: rect.left - pad,
                top: rect.top - pad,
                width: rect.width + pad * 2,
                height: rect.height + pad * 2,
                boxShadow: '0 0 0 9999px rgba(51,51,51,.45)',
              }}
            />
          ) : (
            <div className="pointer-events-none fixed inset-0 z-[60] bg-text/45" aria-hidden />
          )}
        </>
      ) : (
        fresh && show && <div className="anim-fade-up fixed inset-0 z-[60] bg-text/45" onClick={markSeen} aria-hidden />
      )}

      {/* ? 버튼: 화면 오른쪽 위 (가운데 430px 틀 기준) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] mx-auto w-full max-w-[430px]">
        <button
          type="button"
          onClick={cur ? end : start}
          aria-label={cur ? '설명 끝내기' : '이 페이지 설명 보기'}
          className="pointer-events-auto absolute right-2 top-[max(env(safe-area-inset-top),4px)] flex size-11 items-center justify-center"
        >
          <span className="relative flex size-8 items-center justify-center rounded-full bg-primary text-[18px] font-extrabold leading-none text-on-primary shadow-sm">
            {fresh && <span className="absolute inset-0 animate-ping rounded-full bg-primary/60" aria-hidden />}?
          </span>
        </button>
        {/* 이 페이지에 처음 왔을 때: ? 버튼 바로 아래 말풍선 */}
        {fresh && show && !cur && (
          <div className="anim-fade-up pointer-events-auto absolute right-3 top-[calc(max(env(safe-area-inset-top),4px)+48px)] w-[230px]">
            <span aria-hidden className="absolute -top-2 right-4 size-4 rotate-45 bg-bg" />
            <div className="relative rounded-2xl bg-bg px-4 py-3 shadow-lg">
              <p className="text-[15px] font-bold leading-snug">해당 페이지에 대한 설명을 보려면 이 버튼을 누르세요.</p>
              <button type="button" onClick={markSeen} className="mt-1 min-h-8 text-[13px] text-muted">
                나중에 볼게
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 설명 칸: 설명하는 곳을 덜 가리는 쪽(아래 탭 바로 위, 또는 ? 버튼 아래)에 */}
      {cur && (
        <div
          className={`fixed inset-x-0 z-[70] mx-auto w-full max-w-[430px] px-3 ${
            place === 'bottom' ? 'bottom-[calc(env(safe-area-inset-bottom)+72px)]' : 'top-[calc(max(env(safe-area-inset-top),4px)+52px)]'
          }`}
        >
          <div ref={cardRef} role="dialog" aria-label={`${PAGES[page].title} 설명`} className="sketch anim-fade-up px-4 pb-3 pt-3 [--sketch-fill:var(--app-bg)]" key={step}>
            <p className="flex items-center justify-between">
              <span className="text-[15px] font-bold text-primary">{PAGES[page].title}</span>
              <span className="t-meta">
                {step! + 1} / {steps.length}
              </span>
            </p>
            <p className="mt-1 whitespace-pre-line text-[14px] leading-relaxed">{cur.text}</p>
            <div className="mt-2.5 flex items-center justify-between gap-3">
              {hasNext ? (
                <button type="button" onClick={end} className="min-h-10 px-1 text-[13px] text-muted">
                  설명 끝내기
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => (hasNext ? next(step! + 1) : end())}
                className="sketch flex min-h-10 items-center justify-center px-5 text-[15px] font-bold text-on-primary [--sketch-fill:var(--app-primary)] [--sketch-line:var(--app-primary)]"
              >
                {hasNext ? '다음 설명 →' : '설명 끝내기'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>,
    document.body,
  )
}
