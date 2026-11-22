// 바람이 데려온 편지 봉투 (손그림). 새 편지가 있으면 살랑살랑, 누르면 뚜껑이 열리고 편지지가 쏙 올라옴
// open=true 가 되면 뚜껑 닫힌 쪽이 접히고 → 열린 뚜껑이 펴지고 → 편지지가 올라오는 순서

import type { Stamp } from '../data/types'
import { StampMark } from './LetterPaper'

export const ENVELOPE_OPEN_MS = 760

export default function Envelope({ open = false, className = '', stamp }: { open?: boolean; className?: string; stamp?: Stamp }) {
  const t = (ms: number, delay = 0) => ({ transition: `transform ${ms}ms cubic-bezier(.3,.7,.3,1) ${delay}ms`, transformBox: 'fill-box' as const })
  return (
    <svg
      viewBox="0 0 120 96"
      fill="var(--app-bg)"
      stroke="var(--app-text)"
      strokeWidth={2.4}
      strokeLinejoin="round"
      strokeLinecap="round"
      className={`overflow-visible ${className}`}
      style={{ filter: 'url(#wobble)' }}
      aria-hidden
    >
      {/* 봉투 뒷면 */}
      <path d="M6 30h108v60H6z" />
      {/* 열린 뚜껑 (편지지 뒤) */}
      <path d="M6 30 60 4l54 26z" style={{ ...t(200, 180), transformOrigin: '50% 100%', transform: `scaleY(${open ? 1 : 0})` }} />
      {/* 편지지 */}
      <g style={{ ...t(380, 340), transform: `translateY(${open ? -34 : 0}px)` }}>
        <path d="M16 34h88v52H16z" fill="#fff" />
        <path d="M26 46h60M26 56h68M26 66h48" stroke="var(--app-cloud)" strokeWidth={2} />
      </g>
      {/* 앞 주머니 */}
      <path d="M6 46 60 72l54-26v44H6z" />
      {/* 우표: 고른 우표가 있으면 그 우표 그림, 없으면 초록 네모 */}
      {stamp ? (
        <foreignObject x="84" y="62" width="28" height="28">
          <StampMark stamp={stamp} className="size-full [&>*]:h-[60%] [&>*]:max-w-[70%]" />
        </foreignObject>
      ) : (
        <path d="M92 74h14v12H92z" fill="var(--app-primary)" stroke="var(--app-primary)" />
      )}
      {/* 닫힌 뚜껑 */}
      <path d="M6 30 60 62l54-32z" style={{ ...t(180), transformOrigin: '50% 0%', transform: `scaleY(${open ? 0 : 1})` }} />
    </svg>
  )
}
