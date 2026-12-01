import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

interface Props {
  title: ReactNode
  back?: boolean
  /** 제목 아래 연필 메모 */
  sub?: ReactNode
  right?: ReactNode
  /** 스크롤해도 위에 붙어 있을지. 커뮤니티·우체통은 위 토글이 붙어 있어서 겹치지 않게 끔 */
  sticky?: boolean
}

export default function PageHeader({ title, back = false, sub, right, sticky = true }: Props) {
  const navigate = useNavigate()
  return (
    <header className={`${sticky ? 'sticky top-0 z-10 ' : ''}paper px-5 pb-2 pt-[max(env(safe-area-inset-top),12px)]`}>
      <div className="flex min-h-12 items-center gap-1">
        {back && (
          <button
            // 앱 안에서 넘어온 기록이 없으면(링크로 바로 열었을 때 등) 앱 밖으로 나가지 않게 오늘 화면으로
            onClick={() => (window.history.state?.idx === 0 ? navigate('/') : navigate(-1))}
            className="-ml-2 flex size-11 items-center justify-center text-[22px] leading-none"
            aria-label="뒤로"
          >
            ←
          </button>
        )}
        <h1 className="t-title flex-1">{title}</h1>
        {right}
      </div>
      {sub && <p className="t-desc">{sub}</p>}
    </header>
  )
}
