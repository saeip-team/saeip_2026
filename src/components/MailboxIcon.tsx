// 우체통 손그림 (아래 탭 커뮤니티 아이콘과 같은 모양)
export default function MailboxIcon({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'url(#wobble)' }} aria-hidden>
      <path d="M4.5 10.5c0-3 2.4-5.4 5.4-5.4h4.4c2.9 0 5.2 2.4 5.2 5.3v8.3c-5 .3-10 .3-15 0z" />
      <path d="M9.8 5.2c2.6.1 4.6 2.4 4.5 5.2v8.4M12 4.9V2.8h3.2" />
      <path d="M7 11.3h4.5" />
      <path d="M12 19v2.6" />
    </svg>
  )
}

/** 텅 빈 우체통: 원래 우체통 모양 그대로, 투입구만 크게 열려 있고 안이 비어 있음 (우표가 없어 편지를 못 쓰는 날) */
export function EmptyMailbox({ className = 'size-52' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'url(#wobble)' }} aria-hidden>
      <path d="M4.5 10.5c0-3 2.4-5.4 5.4-5.4h4.4c2.9 0 5.2 2.4 5.2 5.3v8.3c-5 .3-10 .3-15 0z" />
      <path d="M9.8 5.2c2.6.1 4.6 2.4 4.5 5.2v8.4M12 4.9V2.8h3.2" />
      {/* 크게 열린 투입구: 안쪽은 옅게 칠해 비어 있는 게 보이게 */}
      <path d="M6.6 9.6c1.5-.1 3.1-.1 4.7 0 .1 1.4.1 2.8 0 4.2-1.6.1-3.1.1-4.7 0-.1-1.4-.1-2.8 0-4.2z" fill="var(--app-border)" />
      <path d="M12 19v2.6" />
    </svg>
  )
}
