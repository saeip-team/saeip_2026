import type { ReactNode } from 'react'
import Button from './Button'

interface Props {
  open: boolean
  title: ReactNode
  body?: ReactNode
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onCancel: () => void
}

/** 아래에서 올라오는 손그림 확인 창 (브라우저 confirm 대신) */
export default function ConfirmSheet({ open, title, body, confirmLabel, cancelLabel, onConfirm, onCancel }: Props) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-text/30" onClick={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="sketch anim-fade-up mx-3 mb-[max(env(safe-area-inset-bottom),12px)] w-full max-w-[406px] px-5 pb-5 pt-6 [--sketch-fill:var(--app-bg)]"
      >
        <h2 className="text-[28px] font-bold leading-snug">{title}</h2>
        {body && <p className="mt-1 text-[19px] text-muted">{body}</p>}
        <div className="mt-5 flex flex-col gap-2">
          <Button full onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button full variant="ghost" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
