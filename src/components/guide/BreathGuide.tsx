// 숨 고르기: 펜 동그라미가 커졌다(들이쉬기 4초) 작아졌다(내쉬기 5초). 횟수만큼 하고 멈춤
// 움직임 줄이기 설정이면 크기 변화 없이 글자만 바뀜
import { useEffect, useState } from 'react'

const IN_MS = 4000
const OUT_MS = 5000

export default function BreathGuide({ breaths, onFinish }: { breaths: number; onFinish: () => void }) {
  const [count, setCount] = useState(0) // 끝낸 숨 횟수
  const [phase, setPhase] = useState<'ready' | 'in' | 'out' | 'done'>('ready')

  useEffect(() => {
    if (phase === 'ready') {
      const t = setTimeout(() => setPhase('in'), 800)
      return () => clearTimeout(t)
    }
    if (phase === 'in') {
      const t = setTimeout(() => setPhase('out'), IN_MS)
      return () => clearTimeout(t)
    }
    if (phase === 'out') {
      const t = setTimeout(() => {
        const next = count + 1
        setCount(next)
        if (next >= breaths) {
          setPhase('done')
          onFinish()
        } else setPhase('in')
      }, OUT_MS)
      return () => clearTimeout(t)
    }
  }, [phase, count, breaths, onFinish])

  const big = phase === 'in'
  const label = { ready: '편하게 앉아봐', in: '들이쉬고…', out: '내쉬고…', done: '좋아, 잘했어' }[phase]

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex size-64 items-center justify-center">
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          className="absolute inset-0 size-full text-primary transition-transform ease-in-out motion-reduce:transition-none"
          style={{
            transform: `scale(${big || phase === 'done' ? 1 : 0.55})`,
            transitionDuration: `${big ? IN_MS : OUT_MS}ms`,
            filter: 'url(#wobble)',
          }}
        >
          <path d="M50 6C24 5 6 24 7 50c1 26 21 44 45 43 25-1 42-19 41-44C92 25 74 7 48 8" fill="none" stroke="currentColor" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
        </svg>
        <p aria-live="polite" className="relative text-[30px] font-bold">
          {label}
        </p>
      </div>
      <p className="mt-2 text-[19px] text-muted">
        {Math.min(count + (phase === 'done' ? 0 : 1), breaths)} / {breaths}번째 숨
      </p>

    </div>
  )
}
