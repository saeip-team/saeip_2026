// 그림일기 그림 칸: 굵은 손그림 네모 + 하얀 속지. 구석에 작은 낙서(오늘 날씨 등)를 그릴 수 있음
// 탭마다 맨 위 "그림"은 이 칸 하나 (오늘: 새 잎, 미션: 오늘 미션, 우체통: 바람, 나: 내 새 잎)
import type { ReactNode } from 'react'

export default function PictureBox({ corner, children, className = '' }: { corner?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`sketch relative flex flex-col items-center px-3.5 pb-5 pt-11 [--sketch-fill:#fffefa] [--sketch-w:2.5px] ${className}`}>
      {corner && <span className="pointer-events-none absolute left-3.5 top-3 -rotate-6">{corner}</span>}
      {children}
    </section>
  )
}

/** 그림 칸 아래 한 줄 (밑줄 위에 손글씨). 그림일기 아래 글 칸처럼 */
export function Caption({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`mx-auto mt-4 block w-fit border-b-[1.5px] border-text/30 px-4 pb-1 text-center text-[19px] ${className}`}>{children}</span>
}
