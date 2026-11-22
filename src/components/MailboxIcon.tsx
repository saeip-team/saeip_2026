// 우체통 손그림 (아래 탭 커뮤니티 아이콘과 같은 모양). letter 면 투입구에 편지가 꽂혀 있음
export default function MailboxIcon({ letter = false, className = 'size-6' }: { letter?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'url(#wobble)' }} aria-hidden>
      <path d="M4.5 10.5c0-3 2.4-5.4 5.4-5.4h4.4c2.9 0 5.2 2.4 5.2 5.3v8.3c-5 .3-10 .3-15 0z" />
      <path d="M9.8 5.2c2.6.1 4.6 2.4 4.5 5.2v8.4M12 4.9V2.8h3.2" />
      <path d="M7 11.3h4.5" />
      <path d="M12 19v2.6" />
      {letter && (
        // 투입구에서 비스듬히 올라온 봉투 (초록)
        <g stroke="var(--app-primary)" strokeWidth="1.7">
          <path d="M6.6 11.1l1-4.4 5.2 1.1-1 4.4" fill="var(--app-bg)" />
          <path d="M7.6 6.7l2.4 2.6 2.8-1.5" />
        </g>
      )}
    </svg>
  )
}
