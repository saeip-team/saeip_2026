/** 편지 아래로 늘어진 손그림 화살표: "이 편지에 온(보낸) 답장"이라는 표시 */
export default function ReplyArrow() {
  return (
    <svg viewBox="0 0 20 16" className="h-4 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-label="답장" style={{ filter: 'url(#wobble)' }}>
      <path d="M3 1c-.5 6 1 10 13 10" />
      <path d="M12 7l4 4-4 4" />
    </svg>
  )
}
