// "함께" 탭: 우체통 | 커뮤니티 토글 (탭을 6개로 늘리지 않으려고 한 탭 안에 둘). 경로 /mail = 우체통, /community = 커뮤니티
import { Link, useLocation } from 'react-router-dom'
import Community from './Community'
import Mailbox from './Mailbox'

export default function Together() {
  const community = useLocation().pathname.startsWith('/community')
  return (
    <div>
      <div className="sticky top-0 z-10 flex justify-center px-5 pt-3 paper" role="tablist">
        <div className="sketch flex overflow-hidden">
          <Link to="/mail" role="tab" aria-selected={!community} className={`t-item min-h-10 px-5 leading-10 ${community ? 'text-muted' : 'bg-primary text-on-primary'}`}>
            우체통
          </Link>
          <Link to="/community" role="tab" aria-selected={community} className={`t-item min-h-10 px-5 leading-10 ${community ? 'bg-primary text-on-primary' : 'text-muted'}`}>
            커뮤니티
          </Link>
        </div>
      </div>
      {community ? <Community /> : <Mailbox />}
    </div>
  )
}
