// 바람 편지 쓰기 (또는 ?self=1 이면 30일 뒤의 나에게)
// 오늘 내가 듣고 싶었던 말을 누군가에게 대신 해주기 (11/7 회의: 받는 사람은 날씨 무관). 내 고백이 아니라 건네는 말
// 11/7 회의: 우표는 미션을 한 날 하루 한 장 (canSendLetterToday). 못 보내는 날엔 편지지 대신 새 잎이 이유를 말해줌 (느린 편지는 제한 없음)
// 보낸 편지는 서버 검수를 거쳐 전달 (data/letters.ts). 금칙어·연락처가 있으면 "검수 중"으로 남아 운영자가 확인
// 미션 끝에서 오면 그 미션 우표가 붙어 있고(?stamp=), 보내고 나면 오늘 화면으로 (식물 자란 것도 같이 보여줌)
// 보내기 전 위기 신호가 있으면 편지 대신 도움 연락처부터 (SupportNote) + 운영자 알림 (alertCrisis, 내용은 저장 안 함)
import { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import Button from '../components/Button'
import KakaoShareButton from '../components/KakaoShareButton'
import LetterSheetIcon from '../components/LetterSheetIcon'
import MailboxIcon, { EmptyMailbox } from '../components/MailboxIcon'
import { StampMark } from '../components/LetterPaper'
import PageHeader from '../components/PageHeader'
import Speech from '../components/Speech'
import { HelpSheet } from '../components/SupportNote'
import { sendLetter } from '../data/letters'
import { availableStamps, canSendLetterToday, didMissionToday, getTodayCheckIn, hasCrisisWords, writeSelfLetter } from '../data/store'
import { alertCrisis } from '../data/sync'
import type { Stamp } from '../data/types'
import { makeCard } from '../lib/card'
import { sfxSend } from '../lib/sound'

const ALL: Stamp[] = ['sprout', 'water', 'sun', 'cloud', 'wind', 'flower']

// 오늘 날씨를 짚고 나서 "듣고 싶었던 말"을 물어봄
const LEAD = ['비 오는 날이었지.', '흐린 날이었지.', '바람 부는 날이었지.', '맑은 날이었지.', '쨍한 날이었지!']

export default function LetterWrite() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const self = params.get('self') === '1'
  const fromMission = useLocation().state as { grown?: { before: number; after: number } } | null
  const owned = availableStamps()
  const given = params.get('stamp') as Stamp | null
  const mood = getTodayCheckIn()?.emotion ?? null
  const [text, setText] = useState('')
  const [stamp, setStamp] = useState<Stamp>(given && owned.includes(given) ? given : (owned[owned.length - 1] ?? 'sprout'))
  const [worry, setWorry] = useState(false)
  const [sending, setSending] = useState(false)
  const [gate] = useState(() => (self ? { ok: true } : canSendLetterToday()))
  // 109 안내를 띄우는 순간 운영자에게도 남김 (글 내용은 안 보냄)
  const worried = () => {
    alertCrisis()
    setWorry(true)
  }

  const prompt = self
    ? '30일 뒤의 나한테\n하고 싶은 말 있어?'
    : `${mood ? `오늘은 ${LEAD[mood - 1]}\n` : ''}오늘 네가 듣고 싶었던 말,\n누군가한테 대신 해줄래?`

  const send = async () => {
    const t = text.trim()
    if (!t || sending) return
    if (hasCrisisWords(t)) return worried()
    if (self) {
      writeSelfLetter(t)
      navigate('/mail', { replace: true, state: { toast: '봉투 닫았어.\n30일 뒤에 열어줄게.' } })
    } else {
      setSending(true)
      sfxSend()
      const l = await sendLetter(t, stamp)
      if (fromMission?.grown) navigate('/', { replace: true, state: { grown: fromMission.grown } })
      else
        navigate('/mail', {
          replace: true,
          state: { toast: l.status === 'pending' ? '검수 끝나면 바람이 데려갈게.' : '바람에 실어 보냈어.\n누군가한테 꼭 닿을 거야.' },
        })
    }
  }

  // 오늘은 우표가 없음: 편지지 대신 새 잎이 이유를 말해줌
  if (!gate.ok) {
    const needMission = !didMissionToday()
    return (
      <div className="flex min-h-dvh flex-col">
        <PageHeader title="익명 편지" back />
        <div className="flex flex-1 flex-col items-center px-5 pb-4 pt-2">
          <Speech className="max-w-[92%]">{gate.reason}</Speech>
          {/* 말풍선과 아래 버튼 사이 가운데. 우표가 없는 날은 문 열린 텅 빈 우체통, 오늘 이미 보낸 날은 그냥 우체통 (크기·자리 같게) */}
          <div className="flex flex-1 items-center justify-center py-6">
            {needMission ? <EmptyMailbox className="size-52 text-text" /> : <MailboxIcon className="size-52 text-text" />}
          </div>
        </div>
        {/* 버튼이 하나여도 둘일 때와 높이를 같게 해서 우체통 자리가 두 경우 똑같게 */}
        <div className="paper sticky bottom-0 flex min-h-[136px] flex-col justify-end gap-2 px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3">
          {needMission && (
            <Button full onClick={() => navigate('/missions', { replace: true })}>
              미션 하러 갈래
            </Button>
          )}
          <Button full variant={needMission ? 'ghost' : 'primary'} onClick={() => navigate(-1)}>
            돌아갈래
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader title={self ? '나에게 쓰는 편지' : '익명 편지'} back />
      <div className="flex flex-1 flex-col gap-6 px-5 pb-4 pt-2">
        <div className="flex flex-col items-center">
          <Speech className="max-w-[92%]">{prompt}</Speech>
          {self ? <BrandIcon name="seed" className="mt-4 h-14 bg-primary" /> : <LetterSheetIcon className="mt-3 size-24 text-text" />}
        </div>

        <HelpSheet open={worry} onClose={() => setWorry(false)} body="이 마음은 낯선 사람보다, 지금 바로 얘기할 수 있는 곳에 먼저 꺼내줬으면 해." />
        <label className="block">
          <span className="sr-only">편지 내용</span>
          <textarea
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={self ? '예: 30일 동안 잘 해냈어. 그때도 천천히 가자' : '예: 오늘 하루 버틴 것만으로도 잘한 거야'}
            rows={4}
            maxLength={80}
            className="ruled w-full resize-none bg-transparent font-hand text-[23px] outline-none"
          />
          <span className="t-meta block text-right">{text.length}/80</span>
        </label>

        {!self && (
          <section>
            <p className="t-section">우표</p>
            <div className="mt-2 grid grid-cols-6 gap-1.5">
              {ALL.map((s) => {
                const has = owned.includes(s)
                return (
                  <button
                    key={s}
                    disabled={!has}
                    onClick={() => setStamp(s)}
                    aria-pressed={stamp === s}
                    aria-label={has ? `${s} 우표` : '아직 없는 우표'}
                    className={`aspect-square rounded-sm ${stamp === s ? 'ring-2 ring-primary ring-offset-2' : ''} ${has ? '' : 'opacity-25'}`}
                  >
                    <StampMark stamp={s} className="size-full" />
                  </button>
                )
              })}
            </div>
            <p className="t-desc mt-1">미션을 하면 우표가 늘어나</p>
          </section>
        )}
      </div>

      <div className="paper sticky bottom-0 px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3">
        {self ? (
          <p className="t-desc mb-2 text-center">30일 뒤에 나한테만 도착해</p>
        ) : (
          <p className="t-desc mb-2 text-center">
            누군가에게 익명으로 편지는 검수를 거쳐 전달돼.
            <br />
            부적절한 내용이면 전달되지 않고 신고될 수 있어.
          </p>
        )}
        <Button full disabled={!text.trim() || sending} onClick={() => void send()}>
          {self ? '봉투 닫기' : '보내기'}
        </Button>
        {/* 익명 대신 아는 사람한테: 편지 카드를 카톡으로 (우체통엔 안 들어감) */}
        {!self && text.trim() && (
          <KakaoShareButton
            variant="link"
            className="mt-1"
            make={async () => {
              const t = text.trim()
              if (hasCrisisWords(t)) {
                worried()
                return null
              }
              return { title: '새 잎 편지', text: t, image: await makeCard({ label: '너한테 해주고 싶은 말', text: t }) }
            }}
          >
            아는 사람한테 카톡으로 보낼래
          </KakaoShareButton>
        )}
      </div>
    </div>
  )
}
