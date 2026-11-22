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

/** 텅 빈 우체통: 문이 열려 있고 안에 아무것도 없음 (우표가 없어 편지를 못 쓰는 날) */
export function EmptyMailbox({ className = 'size-52' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'url(#wobble)' }} aria-hidden>
      {/* 옆면 (뒤로 이어진 몸통) */}
      <path d="M50 28h32c13 0 22 11 22 25v45H72" />
      {/* 내려간 깃발: 보낼 것도 받을 것도 없음 */}
      <path d="M92 70v14h10" />
      {/* 열린 입구: 안쪽은 옅게 칠해 비어 있는 게 보이게 */}
      <path d="M28 56c0-16 10-28 22-28s22 12 22 28v42H28z" fill="var(--app-border)" />
      {/* 안쪽 뒷벽 (깊이) */}
      <path d="M38 60c0-10 5-17 12-17s12 7 12 17v30" strokeWidth="4" strokeDasharray="5 9" opacity=".5" />
      {/* 바깥으로 활짝 열린 문 */}
      <path d="M28 54c-7-4-14-2-18 4v42l18-2" fill="var(--app-bg)" />
      <path d="M14 76h6" strokeWidth="6" />
      {/* 기둥 */}
      <path d="M60 98v18" />
      {/* 텅: 먼지 몇 점 */}
      <path d="M44 86h.1M51 89h.1M57 85h.1" strokeWidth="6" opacity=".45" />
    </svg>
  )
}
