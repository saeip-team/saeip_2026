// 초록 화면 낙서판: 손가락 가는 대로 크레파스 선이 그려지고 금방 스르르 사라짐
// 저장 안 함. 그냥 만지작거리는 재미 (흰색, 햇빛색 번갈아)
import { useEffect, useRef } from 'react'

const COLORS = ['rgba(255,255,255,0.9)', 'rgba(255,222,122,0.95)']
const HOLD = 450 // 그려진 뒤 이만큼은 그대로
const FADE = 900 // 그 다음 이만큼 동안 사라짐

type Pt = { x: number; y: number; t: number }

export default function ChalkCanvas({ className = '', onDraw }: { className?: string; onDraw?: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const onDrawRef = useRef(onDraw)
  useEffect(() => {
    onDrawRef.current = onDraw
  })

  useEffect(() => {
    const cv = ref.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    let strokes: { color: string; pts: Pt[] }[] = []
    let cur: { color: string; pts: Pt[] } | null = null
    let n = 0
    let raf = 0

    const fit = () => {
      const r = cv.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      cv.width = r.width * dpr
      cv.height = r.height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    fit()
    window.addEventListener('resize', fit)

    const frame = () => {
      const now = performance.now()
      ctx.clearRect(0, 0, cv.width, cv.height)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.lineWidth = 5
      strokes = strokes.filter((s) => s === cur || now - s.pts[s.pts.length - 1].t < HOLD + FADE)
      for (const s of strokes) {
        ctx.strokeStyle = s.color
        for (let i = 1; i < s.pts.length; i++) {
          const a = s.pts[i - 1]
          const b = s.pts[i]
          ctx.globalAlpha = Math.max(0, Math.min(1, 1 - (now - b.t - HOLD) / FADE))
          if (ctx.globalAlpha === 0) continue
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }
      }
      ctx.globalAlpha = 1
      raf = strokes.length ? requestAnimationFrame(frame) : 0
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const at = (e: PointerEvent): Pt => {
      const r = cv.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }
    }
    const down = (e: PointerEvent) => {
      cv.setPointerCapture(e.pointerId)
      cur = { color: COLORS[n++ % COLORS.length], pts: [at(e)] }
      strokes.push(cur)
      onDrawRef.current?.()
      kick()
    }
    const move = (e: PointerEvent) => {
      if (!cur) return
      cur.pts.push(at(e))
      kick()
    }
    const up = () => {
      cur = null
    }
    cv.addEventListener('pointerdown', down)
    cv.addEventListener('pointermove', move)
    cv.addEventListener('pointerup', up)
    cv.addEventListener('pointercancel', up)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', fit)
      cv.removeEventListener('pointerdown', down)
      cv.removeEventListener('pointermove', move)
      cv.removeEventListener('pointerup', up)
      cv.removeEventListener('pointercancel', up)
    }
  }, [])

  return <canvas ref={ref} aria-hidden className={`touch-none ${className}`} />
}
