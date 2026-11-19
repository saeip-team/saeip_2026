// 많이 힘든 날의 안전망 — 대놓고 띄우지 않음.
// 화면엔 부드러운 한 줄 링크만, 누르면 아래에서 "지금 얘기할 수 있는 곳"이 올라옴 (번호는 그때만)
// 위기 단어처럼 신호가 분명할 때만 109 안내(HelpSheet), 힘들다는 말·낮은 점수엔 가벼운 상담 안내(GentleSheet)
// TODO(그린테라피 협의): 문구, 운영자 알림 기준, 기관별 연락처
import { useState } from 'react'

// 109: 자살예방 상담전화(24시간). "도움이 필요해"를 누르면 바로 이 번호로 전화가 걸림
const MAIN = { tel: '109', name: '자살예방 상담전화' }
const MORE = [{ tel: '1577-0199', name: '정신건강 위기상담' }]

/** 위기 안내 창: 질문 한 줄 + "도움이 필요해"(109로 전화) + 회색 작은 "괜찮아. 다음에 도움 요청할게."
 *  - 자살·자해처럼 분명한 위기 단어가 나왔을 때 (편지, 커뮤니티 글, 일기 한 줄, 미션 느낀 점)
 *  - "누군가랑 얘기하고 싶을 땐" 을 눌렀을 때 (SupportNote)
 *  점수가 낮거나 힘들다는 말 정도면 GentleSheet */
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

// 가벼운 안내에 보여줄 곳 (작게). 2026-11 기준 공식 안내로 확인
//  - 마들랜: 보건복지부·한국생명존중희망재단 SNS 상담, 24시간 익명 채팅. 카카오 버튼은 공식 채널(pf.kakao.com/_DAxbYG)의 채널 추가 화면으로
//  - 1577-0199: 정신건강 위기상담, 가까운 정신건강복지센터로 연결 (24시간)
//  힘들다는 말에 자살 상담전화(109)까지 보여주는 건 과해서 뺌 (분명한 위기 단어는 HelpSheet 에서 109)
const MADLAN_KAKAO = 'https://pf.kakao.com/_DAxbYG/friend'
const GENTLE_LINES: { label: string; detail?: string; href: string; action: 'kakao' | 'tel' }[] = [
  { label: '마들랜 채팅 상담', detail: '보건복지부 비대면 상담 서비스', href: MADLAN_KAKAO, action: 'kakao' },
  { label: '정신건강 상담 1577-0199', detail: '가까운 정신건강복지센터로 연결', href: 'tel:15770199', action: 'tel' },
]

/** 가벼운 안내: "마음이 힘들면 가까운 심리 상담을 받아보세요." + 작게 마들랜(카카오)·1577-0199 + "아니야. 괜찮아."
 *  - 힘들다는 말(힘들어, 우울해, 지쳐 …)이 나왔을 때 (오늘 날씨 한 줄, 미션 느낀 점, 커뮤니티 글)
 *  - 마음 키 재기 평균 3점 이하, 미션 끝 "마음은 괜찮아?" 2점 이하
 *  자살·자해처럼 분명한 위기 단어는 이것 말고 HelpSheet(109 바로 연결) */
export function GentleSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-text/25" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="심리 상담 안내"
        onClick={(e) => e.stopPropagation()}
        className="sketch anim-fade-up paper mx-3 mb-[max(env(safe-area-inset-bottom),12px)] w-full max-w-[406px] px-5 pb-4 pt-6 [--sketch-fill:var(--app-bg)]"
      >
        <p className="t-q">마음이 힘들면 가까운 심리 상담을 받아보세요.</p>
        <ul className="mt-4">
          {GENTLE_LINES.map((l) => (
            <li key={l.label}>
              <a
                href={l.href}
                {...(l.action === 'kakao' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="flex min-h-11 items-center justify-between gap-3 border-t border-dashed border-line py-1.5"
              >
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold">{l.label}</span>
                  {l.detail && <span className="t-meta block">({l.detail})</span>}
                </span>
                {l.action === 'kakao' ? (
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#FEE500] px-2.5 py-1 text-[13px] font-bold text-[#191919]">
                    <svg aria-hidden viewBox="0 0 24 24" className="size-3.5">
                      <path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-1 3.6c-.1.3.3.6.6.4l4.3-2.8c.5.1.9.1 1.4.1 5.5 0 10-3.6 10-8S17.5 3 12 3z" />
                    </svg>
                    카카오
                  </span>
                ) : (
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[13px] font-bold text-on-primary">
                    <svg aria-hidden viewBox="0 0 24 24" className="size-3.5">
                      <path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" />
                    </svg>
                    전화
                  </span>
                )}
              </a>
            </li>
          ))}
        </ul>
        <button type="button" onClick={onClose} className="mx-auto mt-3 block min-h-11 px-4 text-[15px] text-muted">
          아니야. 괜찮아.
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
