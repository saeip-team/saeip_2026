// 많이 힘든 날의 안전망 — 대놓고 띄우지 않음.
// 화면엔 부드러운 한 줄 링크만, 누르면 아래에서 "지금 얘기할 수 있는 곳"이 올라옴 (번호는 그때만)
// 위기 단어처럼 신호가 분명할 때만 open 으로 바로 띄움 (LetterWrite)
// TODO(그린테라피 협의): 문구, 운영자 알림 기준, 기관별 연락처
import { useState } from 'react'
import Button from './Button'

const LINES = [
  { tel: '109', name: '24시간 상담' },
  { tel: '1577-0199', name: '24시간 상담' },
]

export function HelpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-text/25" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="지금 얘기할 수 있는 곳"
        onClick={(e) => e.stopPropagation()}
        className="sketch anim-fade-up paper mx-3 mb-[max(env(safe-area-inset-bottom),12px)] w-full max-w-[406px] px-5 pb-5 pt-6 [--sketch-fill:var(--app-bg)]"
      >
        <p className="text-[24px] leading-snug">지금 바로 얘기할 수 있는 곳이야.</p>
        <p className="text-[19px] text-muted">언제든, 얘기만 해도 괜찮아.</p>
        <ul className="mt-3">
          {LINES.map((l) => (
            <li key={l.tel}>
              <a href={`tel:${l.tel.replace(/-/g, '')}`} className="flex min-h-12 items-center justify-between border-t-2 border-dashed border-line py-2 text-[22px]">
                <span>
                  {l.tel} <span className="text-[18px] text-muted">{l.name}</span>
                </span>
                <span className="text-[19px] text-primary">전화하기</span>
              </a>
            </li>
          ))}
        </ul>
        <Button full variant="ghost" onClick={onClose} className="mt-3">
          괜찮아, 닫을래
        </Button>
      </div>
    </div>
  )
}

/** 화면에 보이는 건 부드러운 한 줄뿐 */
export default function SupportNote({ repeated = false }: { repeated?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <p className="text-[19px] text-muted">
        {repeated ? '비 오는 날이 며칠째네.' : '오늘은 아무것도 안 해도 괜찮아.'}
        <br />
        <button onClick={() => setOpen(true)} className="text-primary underline underline-offset-4">
          누군가랑 얘기하고 싶을 땐
        </button>
      </p>
      <HelpSheet open={open} onClose={() => setOpen(false)} />
    </>
  )
}
