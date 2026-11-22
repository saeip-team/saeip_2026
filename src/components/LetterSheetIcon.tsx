// 편지지 손그림 (익명 편지 쓰기 화면 위)
export default function LetterSheetIcon({ className = 'size-28' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'url(#wobble)' }} aria-hidden>
      <path d="M5.6 3.4c3.3-.1 6.6-.1 9.6.1l3.3 3.3c.1 4.7.1 9.3-.1 14-4.2.2-8.5.2-12.7 0-.2-5.8-.2-11.6-.1-17.4z" fill="#fffefa" />
      <path d="M15.2 3.5c-.1 1.1-.1 2.2 0 3.3 1.1.1 2.2.1 3.3 0" />
      <path d="M8.3 10.4h7.4M8.3 13.4h7.2M8.3 16.4h4.6" stroke="var(--app-primary)" strokeWidth="1.3" />
    </svg>
  )
}
