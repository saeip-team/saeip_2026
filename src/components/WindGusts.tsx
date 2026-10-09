// 바람 부는 낙서: 끝이 돌돌 말린 바람 줄 세 개가 그려지면서 옆으로 스쳐 지나감 (새 편지가 왔을 때 오늘 화면에)
const GUSTS: [string, number][] = [
  ['M4 30c26-9 52 7 80-1s34-16 22-24-24 2-14 12', 0],
  ['M40 62c22-7 44 6 70-1s26-12 16-18-18 2-10 9', 700],
  ['M120 20c22-7 44 6 70-1', 1300],
]

export default function WindGusts({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 80"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      className={`pointer-events-none overflow-visible ${className}`}
      style={{ filter: 'url(#wobble)' }}
      aria-hidden
    >
      {GUSTS.map(([d, delay]) => (
        <path key={d} d={d} pathLength={1} className="anim-gust" style={{ '--d': `${delay}ms` } as React.CSSProperties} />
      ))}
    </svg>
  )
}
