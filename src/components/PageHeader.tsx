import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

interface Props {
  title: ReactNode
  back?: boolean
  /** 제목 아래 연필 메모 */
  sub?: ReactNode
  right?: ReactNode
}

export default function PageHeader({ title, back = false, sub, right }: Props) {
  const navigate = useNavigate()
  return (
    <header className="sticky top-0 z-10 paper px-5 pb-2 pt-[max(env(safe-area-inset-top),12px)]">
      <div className="flex min-h-12 items-center gap-1">
        {back && (
          <button
            onClick={() => navigate(-1)}
            className="-ml-2 flex size-11 items-center justify-center text-[28px] leading-none"
            aria-label="뒤로"
          >
            ←
          </button>
        )}
        <h1 className="flex-1 text-[30px] font-bold leading-tight">{title}</h1>
        {right}
      </div>
      {sub && <p className="text-[18px] text-muted">{sub}</p>}
    </header>
  )
}
