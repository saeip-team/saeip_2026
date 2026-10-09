// 펜으로 휘갈긴 동그라미 / 밑줄. 고른 것을 표시할 때 테두리 대신 씀
interface Props {
  kind?: 'circle' | 'underline'
  className?: string
}

const PATHS = {
  circle: 'M52 6C22 4 5 22 6 48c1 28 24 46 50 45 26-1 41-20 39-45C93 22 74 6 47 9 33 11 22 18 17 26',
  underline: 'M3 7c18-3 40-4 60-2 12 1 22 1 34-1',
}

export default function Scribble({ kind = 'circle', className = '' }: Props) {
  return (
    <svg
      aria-hidden
      viewBox={kind === 'circle' ? '0 0 100 100' : '0 0 100 10'}
      preserveAspectRatio="none"
      className={`pointer-events-none absolute overflow-visible ${className}`}
    >
      <path
        d={PATHS[kind]}
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className="anim-draw"
      />
    </svg>
  )
}
