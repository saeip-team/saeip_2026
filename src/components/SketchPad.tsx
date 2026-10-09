// 손가락으로 그리는 낙서장 (GT 5단계 "표현하기"). 크레파스 다섯 색 + 지우개(문지른 데만) + 다 지우기(휴지통)
// 도구는 글자 없이 손그림 아이콘만 (스크린리더용 이름은 aria-label)
// 그린 결과는 작은 PNG data URL 로 넘김 (MissionLog.photo 에 그대로 저장)
import { useEffect, useRef, useState } from 'react'

type Pt = [number, number]
type Line = { color: string; pts: Pt[] } // color 가 ERASER 면 지우개 획

const ERASER = 'eraser'

// 크레파스: 그린테라피 브랜드 다섯 색 (Black · Green · Sun · Soil + 하늘 대신 Cloud 진하게)
const COLORS = [
  { c: '#333333', name: '잉크' },
  { c: '#046e3d', name: '초록' },
  { c: '#f2c94c', name: '햇빛' },
  { c: '#897d6c', name: '흙' },
  { c: '#e58f7b', name: '꽃' },
]

const OUT_W = 360
const OUT_H = 270

export default function SketchPad({ onChange }: { onChange: (dataUrl: string | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const strokes = useRef<Line[]>([])
  const drawing = useRef<Line | null>(null)
  const [count, setCount] = useState(0)
  const [color, setColor] = useState(COLORS[0].c)

  const redraw = () => {
    const c = ref.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    ctx.clearRect(0, 0, c.width, c.height)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const { color: col, pts } of strokes.current) {
      const erase = col === ERASER
      ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over'
      ctx.lineWidth = c.width / (erase ? 22 : 110)
      ctx.strokeStyle = erase ? '#000' : col
      ctx.beginPath()
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * c.width, y * c.height) : ctx.moveTo(x * c.width, y * c.height)))
      if (pts.length === 1) ctx.lineTo(pts[0][0] * c.width + 0.1, pts[0][1] * c.height)
      ctx.stroke()
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  // 화면 크기에 맞춰 선명하게
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const fit = () => {
      const dpr = window.devicePixelRatio || 1
      c.width = c.clientWidth * dpr
      c.height = c.clientHeight * dpr
      redraw()
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  const exportPng = () => {
    if (!strokes.current.length) return onChange(null)
    const out = document.createElement('canvas')
    out.width = OUT_W
    out.height = OUT_H
    const ctx = out.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, OUT_W, OUT_H)
    ctx.drawImage(ref.current!, 0, 0, OUT_W, OUT_H)
    onChange(out.toDataURL('image/png'))
  }

  const pos = (e: React.PointerEvent): Pt => {
    const r = ref.current!.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
  }

  const clear = () => {
    strokes.current = []
    setCount(0)
    redraw()
    onChange(null)
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="sketch sketch-alt relative">
        <canvas
          ref={ref}
          aria-label="손가락으로 그리는 낙서장"
          className="block aspect-[4/3] w-full touch-none"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            drawing.current = { color, pts: [pos(e)] }
            strokes.current.push(drawing.current)
            redraw()
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return
            drawing.current.pts.push(pos(e))
            redraw()
          }}
          onPointerUp={() => {
            drawing.current = null
            setCount(strokes.current.length)
            exportPng()
          }}
        />
        {count === 0 && (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-[20px] text-cloud">
            여기에 슥슥
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-1 text-[18px] text-muted">
        <div className="flex gap-1" role="radiogroup" aria-label="색이랑 지우개">
          {COLORS.map((k) => (
            <button
              key={k.c}
              type="button"
              role="radio"
              aria-checked={color === k.c}
              aria-label={k.name}
              onClick={() => setColor(k.c)}
              className={`flex size-8 shrink-0 items-center justify-center rounded-full ${color === k.c ? 'ring-2 ring-text ring-offset-2' : ''}`}
            >
              <span className="size-5.5 rounded-full" style={{ background: k.c, filter: 'url(#wobble)' }} />
            </button>
          ))}
          <button
            type="button"
            role="radio"
            aria-checked={color === ERASER}
            aria-label="지우개 (문지른 데만 지워져)"
            onClick={() => setColor(ERASER)}
            disabled={!count}
            className={`ml-1 flex size-8 shrink-0 items-center justify-center rounded-full text-text disabled:opacity-30 ${color === ERASER ? 'ring-2 ring-text ring-offset-2' : ''}`}
          >
            <EraserIcon />
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            clear()
            setColor((c) => (c === ERASER ? COLORS[0].c : c))
          }}
          disabled={!count}
          aria-label="다 지우기"
          className="flex size-10 shrink-0 items-center justify-center text-text disabled:opacity-30"
        >
          <TrashIcon />
        </button>
      </div>
    </div>
  )
}

// 손그림 아이콘 (흔들리는 선)
function EraserIcon() {
  return (
    <svg viewBox="0 0 28 28" className="size-6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'url(#wobble)' }} aria-hidden>
      <path d="M4 18.5 15.5 7l8 8L13 25.5H8z" />
      <path d="M9.5 13 17.5 21" />
      <path d="M13 25.5h11" />
    </svg>
  )
}
function TrashIcon() {
  return (
    <svg viewBox="0 0 28 28" className="size-6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'url(#wobble)' }} aria-hidden>
      <path d="M4.5 8h19" />
      <path d="M11 8V5h6v3" />
      <path d="M7 8.5 8.5 24h11L21 8.5" />
      <path d="M12 12.5v7.5M16 12.5v7.5" />
    </svg>
  )
}
