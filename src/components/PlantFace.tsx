// 새 잎 표정: 브랜드 아이콘의 원래 얼굴 위에 덧그려서 말에 따라 표정을 바꿈
// 원래 얼굴은 초록에 뚫린 구멍이라, 같은 초록으로 살짝 덮고 그 위에 종이색으로 새 얼굴을 그림
// (꽃만 얼굴이 흰 꽃잎 안에 잉크로 그려져 있어서 반대로: 종이색으로 덮고 초록으로 그림)
// 얼굴 위치는 원본 PNG 에서 잰 값 (가운데 %, 얼굴 폭·높이 % — 이미지 크기 기준)
import type { PlantStage } from '../data/types'

export type Face = 'giggle' | 'love' | 'wink' | 'excited' | 'touched' | 'blink' | 'sleepy' | 'shy' | 'tongue' | 'hearteyes' | 'surprised' | 'proud'

const BOX: Record<PlantStage, { cx: number; cy: number; w: number; h: number; ink?: boolean }> = {
  씨앗: { cx: 40.6, cy: 41, w: 16.2, h: 11.9 },
  새싹: { cx: 45.5, cy: 84.3, w: 7.8, h: 13 },
  꽃: { cx: 48, cy: 33.4, w: 8.4, h: 9.2, ink: true },
  나무: { cx: 50.5, cy: 85.5, w: 9.4, h: 9.1 },
  열매: { cx: 49.7, cy: 90.2, w: 10.5, h: 7.8 },
}

// 얼굴은 40x40 칸의 가운데 10~30 에 그림 (칸은 실제 얼굴의 두 배 크기)
const EYES: Record<Face, React.ReactNode> = {
  giggle: <path d="M11.5 18.5l3-3.5 3 3.5M22.5 18.5l3-3.5 3 3.5" />,
  love: <path d="M11.5 16.5q3 3.5 6 0M22.5 16.5q3 3.5 6 0" />,
  wink: (
    <>
      <circle cx="14.5" cy="17" r="1.9" stroke="none" fill="currentColor" />
      <path d="M22.5 18l3-3 3 3" />
    </>
  ),
  excited: (
    <>
      <circle cx="14.5" cy="17" r="2.8" stroke="none" fill="currentColor" />
      <circle cx="25.5" cy="17" r="2.8" stroke="none" fill="currentColor" />
    </>
  ),
  touched: <path d="M12 15.5l4 2-4 2M28 15.5l-4 2 4 2" />,
  blink: <path d="M12 17.5h5M23 17.5h5" />,
  sleepy: <path d="M11.5 18q3 1.6 6 0M22.5 18q3 1.6 6 0" />,
  shy: (
    <>
      <circle cx="15.5" cy="18.5" r="1.6" stroke="none" fill="currentColor" />
      <circle cx="26.5" cy="18.5" r="1.6" stroke="none" fill="currentColor" />
    </>
  ),
  tongue: (
    <>
      <path d="M11.5 18l3-3 3 3" />
      <circle cx="25.5" cy="17" r="1.9" stroke="none" fill="currentColor" />
    </>
  ),
  hearteyes: (
    <g stroke="none" fill="#ec8f8b">
      <path d="M14.5 20s-3.6-2.3-3.6-4.6c0-1.2 1-2 2-2 .7 0 1.2.4 1.6 1 .4-.6.9-1 1.6-1 1 0 2 .8 2 2 0 2.3-3.6 4.6-3.6 4.6z" />
      <path d="M25.5 20s-3.6-2.3-3.6-4.6c0-1.2 1-2 2-2 .7 0 1.2.4 1.6 1 .4-.6.9-1 1.6-1 1 0 2 .8 2 2 0 2.3-3.6 4.6-3.6 4.6z" />
    </g>
  ),
  surprised: (
    <>
      <circle cx="14.5" cy="16.5" r="2.6" />
      <circle cx="25.5" cy="16.5" r="2.6" />
    </>
  ),
  proud: <path d="M11.5 16.5q3-3 6 0M22.5 16.5q3-3 6 0" />,
}
const MOUTH: Record<Face, React.ReactNode> = {
  giggle: <path d="M14 22.5q6 7 12 0z" stroke="none" fill="currentColor" />,
  love: <path d="M15.5 23q4.5 4 9 0" />,
  wink: <path d="M15.5 22.5q4.5 4.5 9 0" />,
  excited: <ellipse cx="20" cy="25" rx="2.6" ry="3" stroke="none" fill="currentColor" />,
  touched: <path d="M15.5 25q2.2-2.5 4.5 0t4.5 0" />,
  blink: <path d="M16 22.5q4 3.8 8 0" />,
  sleepy: <ellipse cx="20" cy="25" rx="1.8" ry="2" />,
  shy: <path d="M16.5 24.5q1.7-1.6 3.5 0t3.5 0" />,
  tongue: (
    <>
      <path d="M15 22.5h10" />
      <path d="M18 22.8q2 4.8 4 0z" stroke="none" fill="#ec8f8b" />
    </>
  ),
  hearteyes: <path d="M14 22.5q6 7 12 0z" stroke="none" fill="currentColor" />,
  surprised: <ellipse cx="20" cy="25.5" rx="2" ry="2.6" />,
  proud: <path d="M15 22q5 5 10 0" />,
}
const BLUSH: Face[] = ['giggle', 'love', 'touched', 'shy', 'hearteyes', 'proud']

export default function PlantFace({ stage, face }: { stage: PlantStage; face: Face }) {
  const b = BOX[stage]
  const patch = b.ink ? 'var(--app-bg)' : 'var(--app-primary)'
  const ink = b.ink ? 'var(--app-primary)' : 'var(--app-bg)'
  return (
    <svg
      viewBox="0 0 40 40"
      preserveAspectRatio="none"
      className="pointer-events-none absolute overflow-visible"
      style={{ left: `${b.cx - b.w}%`, top: `${b.cy - b.h}%`, width: `${b.w * 2}%`, height: `${b.h * 2}%` }}
      aria-hidden
    >
      <ellipse cx="20" cy="20.5" rx="12.5" ry="12" fill={patch} />
      {BLUSH.includes(face) && (
        <g fill="#f2a3a0" opacity={0.9}>
          <ellipse cx="10.5" cy="23" rx="3" ry="1.8" />
          <ellipse cx="29.5" cy="23" rx="3" ry="1.8" />
        </g>
      )}
      <g fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" style={{ color: ink }}>
        {EYES[face]}
        {MOUTH[face]}
      </g>
    </svg>
  )
}
