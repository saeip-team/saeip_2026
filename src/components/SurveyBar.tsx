// 설문 기간 동안 모든 화면 맨 위에 붙는 얇은 띠: 누르면 설문(새 창). 내 참여자 번호도 같이 보여줌
// 화면을 가리지 않게 띠 높이만큼 내용을 아래로 밀고(--survey-h, index.css), 위에 붙는 머리들도 띠 아래에 붙음
// 시작 화면(인트로)이 떠 있을 때, 로그인 전·온보딩 중(참여자 번호 없음)엔 안 보임
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { getUser } from '../data/store'
import { logEvent } from '../data/sync'
import { surveyOpen, surveyUrl } from '../lib/survey'

export default function SurveyBar({ hidden = false }: { hidden?: boolean }) {
  const [code, setCode] = useState(() => getUser()?.participantCode ?? null)
  useEffect(() => {
    const on = () => setCode(getUser()?.participantCode ?? null)
    window.addEventListener('saeip:user', on)
    return () => window.removeEventListener('saeip:user', on)
  }, [])
  const url = code ? surveyUrl(code) : null
  const show = !hidden && !!url && surveyOpen()
  const ref = useRef<HTMLAnchorElement>(null)

  // 띠 높이(아이폰 위쪽 안전 영역 포함)를 화면 전체에 알려서 내용·머리를 그만큼 내림
  useLayoutEffect(() => {
    const root = document.documentElement
    if (!show || !ref.current) {
      root.style.removeProperty('--survey-h')
      root.classList.remove('has-survey')
      return
    }
    const set = () => root.style.setProperty('--survey-h', `${ref.current?.offsetHeight ?? 0}px`)
    set()
    root.classList.add('has-survey')
    const ro = new ResizeObserver(set)
    ro.observe(ref.current)
    return () => {
      ro.disconnect()
      root.style.removeProperty('--survey-h')
      root.classList.remove('has-survey')
    }
  }, [show])

  if (!show || !url) return null
  return (
    <a
      ref={ref}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => logEvent('survey_open', { from: 'bar' })}
      className="fixed inset-x-0 top-0 z-[55] mx-auto flex min-h-14 w-full max-w-[430px] items-center gap-2 bg-primary px-4 pb-2.5 pt-[max(env(safe-area-inset-top),10px)] text-on-primary shadow-md"
    >
      {/* 보통 폰에선 한 줄, 글씨를 아주 크게 해둔 폰에선 두 줄까지 (화면은 띠 높이를 따라 내려감) */}
      <span className="line-clamp-2 min-w-0 flex-1 font-extrabold leading-tight" style={{ fontSize: 'clamp(14px, 4.4vw, 17px)' }}>
        설문 조사하고 커피 받기 (3분)
      </span>
      <span className="flex shrink-0 flex-col items-center rounded-xl bg-on-primary px-2.5 py-1 leading-none text-primary">
        <span className="text-[10px] font-semibold">내 번호</span>
        <span className="mt-0.5 text-[14px] font-extrabold tabular-nums">{code}</span>
      </span>
      <span aria-hidden className="shrink-0 text-[20px] font-bold leading-none">→</span>
    </a>
  )
}
