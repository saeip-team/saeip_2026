// 많이 힘든 날의 안전망 — 대놓고 띄우지 않음.
// 화면엔 부드러운 한 줄 링크만, 누르면 아래에서 "지금 얘기할 수 있는 곳"이 올라옴 (번호는 그때만)
// 위기 단어처럼 신호가 분명할 때, 마음 키 재기 평균이 3점 이하일 때만 바로 띄움
// TODO(그린테라피 협의): 문구, 운영자 알림 기준, 기관별 연락처
import { useState } from 'react'

// 109: 자살예방 상담전화(24시간). "도움이 필요해"를 누르면 바로 이 번호로 전화가 걸림
const MAIN = { tel: '109', name: '자살예방 상담전화' }
const MORE = [{ tel: '1577-0199', name: '정신건강 위기상담' }]

/** 도움 안내 창: 질문 한 줄 + "도움이 필요해"(상담센터로 전화) + 회색 작은 "괜찮아. 다음에 도움 요청할게."
 *  - 위기 단어가 나왔을 때 (편지, 커뮤니티 글, 일기 한 줄, 미션 느낀 점)
 *  - 한 달에 한 번 마음 키 재기 평균이 3점 이하일 때 (Reflection)
 *  - 미션 끝 "마음은 괜찮아?"가 2점 이하일 때 (MissionGuide)
 *  - "누군가랑 얘기하고 싶을 땐" 을 눌렀을 때 (SupportNote) */
export function HelpSheet({
  open,
  onClose,
  title = '도움이 필요하신가요?',
  body = '혼자 견디지 않아도 돼. 지금 바로 얘기할 수 있는 곳이 있어.',
}: {
  open: boolean
  onClose: () => void
  title?: string
  body?: string
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-text/25" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="sketch anim-fade-up paper mx-3 mb-[max(env(safe-area-inset-bottom),12px)] w-full max-w-[406px] px-5 pb-4 pt-6 [--sketch-fill:var(--app-bg)]"
      >
        <p className="t-q">{title}</p>
        <p className="t-desc mt-1">{body}</p>
        <a
          href={`tel:${MAIN.tel}`}
          className="sketch mt-5 flex min-h-14 w-full items-center justify-center text-[18px] font-bold text-on-primary [--sketch-fill:var(--app-primary)] [--sketch-line:var(--app-primary)]"
        >
          도움이 필요해
        </a>
        <p className="t-meta mt-2 text-center">
          버튼을 누르면 {MAIN.tel} 자살 예방 상담 전화로 연결돼.
          <br />
          24시간이고 비밀을 지켜줘.
        </p>
        <p className="t-meta text-center">
          {MORE.map((l) => (
            <a key={l.tel} href={`tel:${l.tel.replace(/-/g, '')}`} className="underline underline-offset-2">
              {l.name} {l.tel}
            </a>
          ))}
        </p>
        <button type="button" onClick={onClose} className="mx-auto mt-3 block min-h-11 px-4 text-[14px] text-[#9a948b]">
          괜찮아. 다음에 도움 요청할게.
        </button>
      </div>
    </div>
  )
}

/** 화면에 보이는 건 부드러운 한 줄뿐 */
export default function SupportNote({ repeated = false }: { repeated?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <p className="text-[16px] text-muted">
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
