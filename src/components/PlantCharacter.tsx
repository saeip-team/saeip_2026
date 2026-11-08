// 새 잎 캐릭터: 그림 속 식물이 아니라 살아 있는 친구처럼
//  - 가만히 있어도: 숨 쉬듯 살짝 부풀고(호흡), 몇 초마다 눈을 깜빡임
//  - 톡: 찌그러졌다 통 튕기고 말에 맞는 낙서가 퐁퐁 (하트, 반짝, 음표, 잎, 물방울, zzz, 놀람). 말과 표정은 부모가 골라 돌려줌
//  - 누른 채 좌우로 문지르기: 간지러워서 잎이 파르르 + 깔깔 표정 (onRub)
//  - 손가락(마우스) 쪽으로 살짝 기울어짐
// 움직임 줄이기 설정이면 호흡, 기울기, 하트 없이 표정만 바뀜
import { useEffect, useRef, useState } from 'react'
import type { PlantStage } from '../data/types'
import { STAGE_ICON } from '../data/plant'
import BrandIcon from './BrandIcon'
import PlantFace, { type Face } from './PlantFace'
import type { Burst } from '../data/voice'
import { sfxRub, sfxTap } from '../lib/sound'

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface Props {
  stage: PlantStage
  /** 지금 보여줄 표정 (쓰다듬은 뒤). 없으면 원래 얼굴 + 가끔 깜빡임 */
  face?: Face | null
  /** 톡 했을 때. 고른 말의 낙서 종류를 돌려주면 그걸로 튀어나옴 */
  onPat?: () => { burst: Burst } | void
  onRub?: () => void
  /** 새 편지 온 날처럼 바람에 크게 흔들림 */
  windy?: boolean
  /** 막 자랐을 때 땅에서 쏙 */
  popIn?: boolean
  /** 아무것도 안 할 때 표정 (밤엔 졸린 얼굴 등). 없으면 원래 얼굴 */
  idleFace?: Face | null
  /** 자란 순간: 잎이랑 반짝이가 두 번 터짐 */
  celebrate?: boolean
  /** 아침: 처음 보일 때 기지개 한 번 */
  stretch?: boolean
  /** 크기: 새싹은 폭, 나머지는 높이 기준 */
  size?: { sprout: string; other: string }
  label?: string
}

type Bit = { id: number; x: number; y: number; dx: number; kind: Burst }

export default function PlantCharacter({
  stage,
  face = null,
  onPat,
  onRub,
  windy = false,
  popIn = false,
  idleFace = null,
  celebrate = false,
  stretch = false,
  size = { sprout: 'w-[50%]', other: 'h-36' },
  label = '새 잎 쓰다듬기',
}: Props) {
  const body = useRef<HTMLSpanElement>(null)
  const press = useRef<{ x: number; moved: number } | null>(null)
  const rubbed = useRef(false)
  const nextId = useRef(0)
  const [blink, setBlink] = useState(false)
  const [rubbing, setRubbing] = useState(false)
  const [lean, setLean] = useState(0)
  const [bits, setBits] = useState<Bit[]>([])

  // 몇 초마다 눈 깜빡 (가끔은 두 번)
  useEffect(() => {
    let t: number
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true)
        window.setTimeout(() => setBlink(false), 130)
        if (Math.random() < 0.25) window.setTimeout(() => (setBlink(true), window.setTimeout(() => setBlink(false), 120)), 260)
        loop()
      }, 2600 + Math.random() * 2800)
    }
    loop()
    return () => clearTimeout(t)
  }, [])

  // 아침 기지개 / 자란 순간 축하 (처음 보일 때 한 번)
  const wrap = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (reduceMotion()) return
    const timers: number[] = []
    if (stretch && !popIn)
      timers.push(
        window.setTimeout(
          () =>
            body.current?.animate(
              [
                { transform: 'scale(1, 1)' },
                { transform: 'scale(0.9, 1.16) rotate(-2deg)', offset: 0.45 },
                { transform: 'scale(0.92, 1.14) rotate(2deg)', offset: 0.7 },
                { transform: 'scale(1, 1)' },
              ],
              { duration: 1400, easing: 'ease-in-out' },
            ),
          500,
        ),
      )
    if (celebrate) {
      const r = wrap.current?.getBoundingClientRect()
      const w = r?.width ?? 300
      const h = r?.height ?? 200
      timers.push(window.setTimeout(() => (pop(w * 0.3, h * 0.45, 'leaf'), pop(w * 0.7, h * 0.4, 'sparkle')), 650))
      timers.push(window.setTimeout(() => (pop(w * 0.5, h * 0.25, 'sparkle'), pop(w * 0.2, h * 0.6, 'leaf'), pop(w * 0.8, h * 0.6, 'leaf')), 1150))
    }
    return () => timers.forEach(clearTimeout)
    // 처음 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const squash = () =>
    body.current?.animate(
      [
        { transform: 'scale(1, 1)' },
        { transform: 'scale(1.14, 0.84)' },
        { transform: 'scale(0.9, 1.12)' },
        { transform: 'scale(1.04, 0.97)' },
        { transform: 'scale(1, 1)' },
      ],
      { duration: 560, easing: 'cubic-bezier(.3,.7,.4,1)' },
    )

  const pop = (x: number, y: number, kind: Burst) => {
    if (reduceMotion()) return
    const n = kind === 'bang' ? 1 : 3
    const born = Array.from({ length: n }, (_, i) => ({
      id: nextId.current++,
      x: x + (n === 1 ? 0 : (i - 1) * 16),
      y: kind === 'bang' ? y - 24 : y,
      // zzz 는 오른쪽 위로 졸졸, 나머지는 사방으로
      dx: kind === 'zzz' ? 14 + i * 12 : (i - 1) * 18 + (Math.random() * 10 - 5),
      kind,
    }))
    setBits((b) => [...b, ...born])
    window.setTimeout(() => setBits((b) => b.filter((v) => !born.includes(v))), 1100)
  }

  const local = (e: React.PointerEvent | React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width }
  }

  return (
    <button
      ref={wrap}
      type="button"
      aria-label={label}
      className="relative flex w-full touch-pan-y select-none flex-col items-center"
      onPointerDown={(e) => {
        press.current = { x: e.clientX, moved: 0 }
        rubbed.current = false
      }}
      onPointerMove={(e) => {
        const { x, w } = local(e)
        if (!reduceMotion()) setLean(Math.max(-7, Math.min(7, ((x - w / 2) / (w / 2)) * 7)))
        const p = press.current
        if (!p) return
        p.moved += Math.abs(e.clientX - p.x)
        p.x = e.clientX
        if (p.moved > 70 && !rubbed.current) {
          rubbed.current = true
          setRubbing(true)
          sfxRub()
          onRub?.()
        }
      }}
      onPointerUp={() => {
        press.current = null
        if (rubbing) window.setTimeout(() => setRubbing(false), 500)
      }}
      onPointerLeave={() => {
        press.current = null
        setLean(0)
        if (rubbing) window.setTimeout(() => setRubbing(false), 500)
      }}
      onClick={(e) => {
        // 문지르고 뗀 그 한 번만 톡으로 안 셈
        if (rubbed.current) {
          rubbed.current = false
          return
        }
        const { x, y } = local(e)
        squash()
        sfxTap()
        const res = onPat?.()
        pop(x, y - 10, res ? res.burst : 'heart')
      }}
    >
      {/* 기울기 (손가락 쪽) */}
      <span className="inline-flex w-full origin-bottom justify-center transition-transform duration-300 ease-out" style={{ transform: `rotate(${lean}deg)` }}>
        {/* 살랑 / 바람 / 간지러워 파르르 */}
        {/* 크기: 새싹은 폭 기준(감싼 칸에), 나머지는 높이 기준(그림 자체에). Safari 는 부모 높이 % 로 크기를 정하면 그림이 안 보여서 */}
        <span className={`relative inline-flex justify-center ${stage === '새싹' ? size.sprout : ''} ${rubbing ? 'anim-flutter' : windy ? 'anim-sway' : 'anim-wiggle'}`}>
          {/* 호흡 + 톡 했을 때 찌그러짐 */}
          <span ref={body} className={`relative inline-flex origin-bottom ${stage === '새싹' ? 'w-full' : ''} ${popIn ? 'anim-grow' : 'anim-breathe'}`}>
            <BrandIcon name={STAGE_ICON[stage]} className={`${stage === '새싹' ? 'w-full max-w-full' : `${size.other} max-w-none`} bg-primary`} />
            {(rubbing || face || blink || idleFace) && <PlantFace stage={stage} face={rubbing ? 'giggle' : (face ?? (blink ? 'blink' : idleFace!))} />}
          </span>
        </span>
      </span>
      {bits.map((b, i) => (
        <span
          key={b.id}
          aria-hidden
          className="anim-heart pointer-events-none absolute"
          style={{ left: b.x - 11, top: b.y - 11, '--dx': `${b.dx}px`, animationDelay: b.kind === 'zzz' ? `${(i % 3) * 140}ms` : undefined } as React.CSSProperties}
        >
          <BurstDoodle kind={b.kind} />
        </span>
      ))}
    </button>
  )
}

/** 튀어나오는 낙서 하나 (손그림 선) */
function BurstDoodle({ kind }: { kind: Burst }) {
  const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  const svg = (cls: string, child: React.ReactNode) => (
    <svg viewBox="0 0 24 24" className={`size-[22px] ${cls}`} style={{ filter: 'url(#wobble)' }}>
      {child}
    </svg>
  )
  switch (kind) {
    case 'heart':
      return svg('text-[#ec8f8b]', <path d="M12 21s-7-4.5-9.5-9C1 8.5 3 5 6.5 5c2 0 3.5 1.2 5.5 3.5C14 6.2 15.5 5 17.5 5 21 5 23 8.5 21.5 12 19 16.5 12 21 12 21z" fill="currentColor" />)
    case 'sparkle':
      return svg('text-sun-ink', <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="currentColor" />)
    case 'note':
      return svg('text-text', <><circle cx="8" cy="18" r="3" fill="currentColor" /><path d="M11 18V4l8 2.5" {...line} /></>)
    case 'leaf':
      return svg('text-primary', <><path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16z" fill="currentColor" /><path d="M5 19L15 9" stroke="var(--app-bg)" strokeWidth={1.6} strokeLinecap="round" /></>)
    case 'drop':
      return svg('text-[#8fb6d8]', <path d="M12 3c4 5 6 8 6 11a6 6 0 1 1-12 0c0-3 2-6 6-11z" fill="currentColor" />)
    case 'zzz':
      return svg('text-muted', <path d="M7 7h10L7 17h10" {...line} />)
    case 'bang':
      return svg('size-8 text-text', <path d="M12 3v7M5 6.5l3.5 4.5M19 6.5l-3.5 4.5" {...line} />)
  }
}
