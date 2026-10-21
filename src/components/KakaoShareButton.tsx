// 카카오톡으로 보내기 버튼: 누르면 카드 그림을 만들고 공유 (src/lib/share.ts)
// 결과(복사했어, 저장했어)는 버튼 아래 한 줄로
import { useState } from 'react'
import { type ShareInput, share, shareResultLine } from '../lib/share'

interface Props {
  /** 누를 때 공유할 내용을 만듦 (카드 그림은 여기서 makeCard). null 이면 안 보냄 */
  make: () => Promise<ShareInput | null> | ShareInput | null
  children: string
  variant?: 'kakao' | 'link'
  className?: string
}

export default function KakaoShareButton({ make, children, variant = 'kakao', className = '' }: Props) {
  const [busy, setBusy] = useState(false)
  const [line, setLine] = useState<string | null>(null)

  const onClick = async () => {
    if (busy) return
    setBusy(true)
    setLine(null)
    try {
      const input = await make()
      if (input) setLine(shareResultLine(await share(input)))
    } catch {
      setLine(shareResultLine('failed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        className={
          variant === 'kakao'
            ? 'sketch flex min-h-12 w-full items-center justify-center gap-2 px-5 py-2 text-[20px] font-bold text-[#191919] [--sketch-fill:#FEE500] [--sketch-line:#191919] disabled:opacity-50'
            : 'min-h-11 text-[18px] text-muted underline underline-offset-4 disabled:opacity-50'
        }
      >
        {variant === 'kakao' && (
          <svg aria-hidden viewBox="0 0 24 24" className="size-6">
            <path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-1 3.6c-.1.3.3.6.6.4l4.3-2.8c.5.1.9.1 1.4.1 5.5 0 10-3.6 10-8S17.5 3 12 3z" />
          </svg>
        )}
        {busy ? '준비 중…' : children}
      </button>
      <p aria-live="polite" className="min-h-0 text-center text-[17px] text-muted">
        {line}
      </p>
    </div>
  )
}
