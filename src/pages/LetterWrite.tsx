// 바람 편지 쓰기 (또는 ?self=1 이면 30일 뒤의 나에게)
// 오늘 내가 듣고 싶었던 말을 오늘 비슷한 날씨인 누군가에게 대신 해주기. 내 고백이 아니라 건네는 말이라 검열할 필요가 없음
// 미션 끝에서 오면 그 미션 우표가 붙어 있고(?stamp=), 보내고 나면 오늘 화면으로 (식물 자란 것도 같이 보여줌)
// 보내기 전 위기 신호가 있으면 편지 대신 도움 연락처부터 (SupportNote)
import { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import Button from '../components/Button'
import KakaoShareButton from '../components/KakaoShareButton'
import { StampMark } from '../components/LetterPaper'
import PageHeader from '../components/PageHeader'
import Speech from '../components/Speech'
import { HelpSheet } from '../components/SupportNote'
import { weatherDay } from '../data/emotions'
import { availableStamps, getTodayCheckIn, hasCrisisWords, sendLetter, writeSelfLetter } from '../data/store'
import type { Stamp } from '../data/types'
import { makeCard } from '../lib/card'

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

  const prompt = self
    ? '30일 뒤의 나한테\n하고 싶은 말 있어?'
    : `${mood ? `오늘은 ${LEAD[mood - 1]}\n` : ''}오늘 네가 듣고 싶었던 말,\n누군가한테 대신 해줄래?`

  const send = () => {
    const t = text.trim()
    if (!t) return
    if (hasCrisisWords(t)) return setWorry(true)
    if (self) {
      writeSelfLetter(t)
      navigate('/mail', { replace: true, state: { toast: '봉투 닫았어.\n30일 뒤에 열어줄게.' } })
    } else {
      sendLetter(t, stamp)
      if (fromMission?.grown) navigate('/', { replace: true, state: { grown: fromMission.grown } })
      else navigate('/mail', { replace: true, state: { toast: '바람에 실어 보냈어.\n누군가한테 꼭 닿을 거야.' } })
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader title={self ? '나에게 쓰는 편지' : '바람 편지'} back />
      <div className="flex flex-1 flex-col gap-6 px-5 pb-4 pt-2">
        <div className="flex flex-col items-center">
          <Speech className="max-w-[92%]">{prompt}</Speech>
          <BrandIcon name={self ? 'seed' : 'wind'} className={`mt-4 bg-primary ${self ? 'h-14' : 'w-28'}`} />
        </div>

        {worry ? (
          <div className="flex flex-col gap-4">
            <HelpSheet open onClose={() => setWorry(false)} />
            <p className="text-[20px]">이 마음은 낯선 사람보다, 지금 바로 얘기할 수 있는 곳에 먼저 꺼내줬으면 해.</p>
            <Button variant="ghost" onClick={() => setWorry(false)}>
              다시 쓸래
            </Button>
          </div>
        ) : (
          <>
            <label className="block">
              <span className="sr-only">편지 내용</span>
              <textarea
                autoFocus
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={self ? '예: 30일 동안 잘 해냈어. 그때도 천천히 가자' : '예: 오늘 하루 버틴 것만으로도 잘한 거야'}
                rows={4}
                maxLength={80}
                className="ruled w-full resize-none bg-transparent text-[23px] outline-none"
              />
              <span className="block text-right text-[18px] text-muted">{text.length}/80</span>
            </label>

            {!self && (
              <section>
                <p className="text-[19px] text-muted">우표</p>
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
                <p className="mt-1 text-[18px] text-muted">미션을 하면 우표가 늘어나</p>
              </section>
            )}
          </>
        )}
      </div>

      {!worry && (
        <div className="paper sticky bottom-0 px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3">
          <p className="mb-2 text-center text-[18px] text-muted">{self ? '30일 뒤에 나한테만 도착해' : `${mood ? `${weatherDay(mood)}인 ` : ''}누군가에게 익명으로`}</p>
          <Button full disabled={!text.trim()} onClick={send}>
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
                  setWorry(true)
                  return null
                }
                return { title: '새 잎 편지', text: t, image: await makeCard({ label: '너한테 해주고 싶은 말', text: t }) }
              }}
            >
              아는 사람한테 카톡으로 보낼래
            </KakaoShareButton>
          )}
        </div>
      )}
    </div>
  )
}
