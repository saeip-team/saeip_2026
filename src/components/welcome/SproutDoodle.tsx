// 첫 화면 새싹: 땅 → 줄기 → 잎 두 장 → 반짝이 순서로 한 획씩 그려짐 (흰 크레파스 느낌)
// 다 그려지면 선 새싹이 진짜 새 잎 캐릭터(흰색)로 바뀜 → 오늘 화면의 초록 새 잎과 이어짐. 누르면 통 튕김
import { useEffect, useRef, useState } from 'react'
import BrandIcon from '../BrandIcon'

// [path, 지연ms, 걸리는ms]
const LINES: [string, number, number][] = [
  ['M18 150c22-5 44 3 66-1s40-3 58 1', 0, 450],
  ['M80 149c-3-18 2-34-1-56', 380, 420],
]
const LEAVES: [string, number, number][] = [
  ['M79 113c-14 2-32-6-38-25 16-4 34 4 38 25z', 760, 520],
  ['M80 94c2-20 18-36 42-36-1 22-18 36-42 36z', 1080, 560],
  ['M77 109c-8-6-16-11-25-16', 1520, 260],
  ['M83 91c9-8 19-15 30-22', 1620, 260],
]
const SPARKS: [string, number, number][] = [
  ['M128 38l5-9', 1800, 160],
  ['M138 54l10-2', 1880, 160],
  ['M36 64l-8-6', 1960, 160],
]

export const SPROUT_DRAW_MS = 2150

export default function SproutDoodle({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  // 선으로 다 그린 뒤 잠깐 있다가 캐릭터로 채워짐
  const [filled, setFilled] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setFilled(true), SPROUT_DRAW_MS + 250)
    return () => clearTimeout(t)
  }, [])
  const boing = () =>
    ref.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.86, 1.1)' }, { transform: 'scale(1.08, 0.94)' }, { transform: 'scale(1)' }], {
      duration: 480,
      easing: 'cubic-bezier(.3,.7,.4,1.3)',
    })
  const stroke = ([d, delay, t]: [string, number, number]) => <path key={d} d={d} pathLength={1} className="doodle-line" style={{ '--d': `${delay}ms`, '--t': `${t}ms` } as React.CSSProperties} />

  return (
    <button type="button" onClick={boing} aria-label="새싹 톡 건드리기" className={className}>
      <span ref={ref} className="relative block origin-bottom">
        <svg
          viewBox="0 0 160 170"
          fill="none"
          stroke="currentColor"
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-full origin-bottom overflow-visible"
          style={{ filter: 'url(#wobble)' }}
          aria-hidden
        >
          {stroke(LINES[0])}
          {/* 줄기와 잎 선은 캐릭터가 나타나면 스르르 사라짐 */}
          <g className="transition-opacity duration-500" style={{ opacity: filled ? 0 : 1 }}>
            {stroke(LINES[1])}
            <g className="anim-wiggle" style={{ transformBox: 'fill-box', transformOrigin: '50% 100%', animationDelay: `${SPROUT_DRAW_MS}ms` }}>
              {LEAVES.map(stroke)}
            </g>
          </g>
          <g className="text-sun">{SPARKS.map(stroke)}</g>
        </svg>
        {filled && (
          <span className="anim-grow absolute bottom-[12%] left-[13%] inline-flex w-[74%]">
            <span className="anim-wiggle inline-flex w-full">
              <BrandIcon name="sprout" className="w-full max-w-full bg-on-primary" />
            </span>
          </span>
        )}
      </span>
    </button>
  )
}
