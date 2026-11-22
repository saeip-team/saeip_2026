// "커뮤니티" 탭: 커뮤니티 | 익명 편지(우체통) 토글 (탭을 6개로 늘리지 않으려고 한 탭 안에 둘). 경로 /community = 커뮤니티(탭 첫 화면), /mail = 우체통
import { Link, useLocation } from 'react-router-dom'
import Community from './Community'
import Mailbox from './Mailbox'

export default function Together() {
  const community = useLocation().pathname.startsWith('/community')
  return (
    <div>
      <div className="sticky top-0 z-10 flex justify-center px-5 pt-3 paper" role="tablist" data-help="toggle">
        {/* 둥근 알약 모양 토글. 선택된 쪽도 둥글게 (예전엔 초록 배경이 네모로 칠해져 테두리를 덮었음) */}
        <div className="flex gap-1 rounded-full border-2 border-text bg-bg p-1">
          <Link to="/community" role="tab" aria-selected={community} className={`t-item min-h-10 rounded-full px-5 leading-10 transition-colors ${community ? 'bg-primary text-on-primary' : 'text-muted'}`}>
            커뮤니티
          </Link>
          <Link to="/mail" role="tab" aria-selected={!community} className={`t-item min-h-10 rounded-full px-5 leading-10 transition-colors ${community ? 'text-muted' : 'bg-primary text-on-primary'}`}>
            익명 편지
          </Link>
        </div>
      </div>
      {community ? <Community /> : <Mailbox />}
    </div>
  )
}
