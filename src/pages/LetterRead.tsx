// 받은 바람 편지 읽기 + 답장은 짧은 한 마디 하나만 (말로 이어지지 않게)
// 답장 세 개는 편지 내용을 보고 매번 다르게 (data/replies.ts). 제일 잘 맞는 걸 말없이 미리 골라둠
// 읽음·답장(1회)·숨김·신고는 data/letters.ts (서버 있으면 서버, 없으면 기기). 숨길 때 "신고도 할래"를 고르면 사유와 함께 운영자에게
import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import Button from '../components/Button'
import CheckBox from '../components/CheckBox'
import Chip from '../components/Chip'
import ConfirmSheet from '../components/ConfirmSheet'
import LetterPaper from '../components/LetterPaper'
import PageHeader from '../components/PageHeader'
import { replyIcon, replyOptions } from '../data/replies'
import { cachedInbox, fetchInbox, hide, markRead, reply as sendReply, report } from '../data/letters'

const REASONS = ['욕설·비방', '개인정보·연락처', '그 밖에']

export default function LetterRead() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  // 기기 캐시에 있으면 바로, 없으면(주소로 바로 들어옴) 서버에서 받아 찾음
  const [letter, setLetter] = useState(() => cachedInbox().find((l) => l.id === id))
  const [loaded, setLoaded] = useState(() => !!letter)
  const options = useMemo(() => (letter ? replyOptions(letter.text, letter.id) : []), [letter])
  const [picked, setPicked] = useState(0)
  const mark = options[picked]
  const [askHide, setAskHide] = useState(false)
  const [wantReport, setWantReport] = useState(false)
  const [reason, setReason] = useState<string | null>(null)

  useEffect(() => {
    if (loaded) return
    let alive = true
    void fetchInbox().then((list) => {
      if (!alive) return
      setLetter(list.find((l) => l.id === id))
      setLoaded(true)
    })
    return () => {
      alive = false
    }
  }, [id, loaded])

  useEffect(() => {
    if (letter && !letter.read) void markRead(letter)
  }, [letter])

  if (!loaded) return <PageHeader title="바람이 데려온 편지" back />
  if (!letter) return <Navigate to="/mail" replace />

  const reply = () => {
    if (!mark) return
    void sendReply(letter, mark)
    navigate('/mail', { replace: true, state: { toast: `'${mark.text}' 보냈어.\n바람이 데려다줄게.` } })
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader title="바람이 데려온 편지" back />
      <div className="flex flex-1 flex-col gap-8 px-5 pb-4 pt-6">
        <LetterPaper stamp={letter.stamp} className="anim-letter-rise">
          {letter.text}
        </LetterPaper>

        {letter.myReply ? (
          <p className="flex items-center gap-2 text-[16px] font-medium">
            <BrandIcon name={replyIcon(letter.myReply)} className="h-7 max-w-9 bg-primary" />
            '{letter.myReply.mark}' 보냈어
          </p>
        ) : (
          <section>
            <p className="t-section">답장</p>
            <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="답장">
              {options.map((m, i) => (
                <button
                  key={m.text}
                  role="radio"
                  aria-checked={picked === i}
                  onClick={() => setPicked(i)}
                  className={`flex flex-col items-center gap-1 py-3 ${picked === i ? 'sketch [--sketch-line:var(--app-primary)]' : ''}`}
                >
                  <BrandIcon name={m.icon} className={`h-10 max-w-14 ${picked === i ? 'bg-primary' : 'bg-text'}`} />
                  <span className="text-center text-[14px] font-medium leading-tight">{m.text}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <button onClick={() => setAskHide(true)} className="mt-auto self-center text-[14px] font-medium text-muted underline underline-offset-4">
          이 편지 숨기고 신고하기
        </button>
      </div>

      {!letter.myReply && (
        <div className="paper sticky bottom-0 px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3">
          <Button full disabled={!mark} onClick={reply}>
            보내기
          </Button>
        </div>
      )}

      <ConfirmSheet
        open={askHide}
        title="이 편지 숨길까?"
        body={
          <>
            숨기면 다시 안 보여.
            <CheckBox checked={wantReport} onChange={setWantReport} className="mt-3 text-text">
              신고도 할래
            </CheckBox>
            {wantReport && (
              <span className="mt-2 flex flex-wrap gap-2">
                {REASONS.map((r) => (
                  <Chip key={r} selected={reason === r} onClick={() => setReason(r)}>
                    {r}
                  </Chip>
                ))}
              </span>
            )}
          </>
        }
        cancelLabel="그냥 둘래"
        confirmLabel={wantReport ? '숨기고 신고할래' : '숨기기'}
        onCancel={() => setAskHide(false)}
        onConfirm={() => {
          void (wantReport ? report(letter, reason ?? '그 밖에') : hide(letter))
          navigate('/mail', { replace: true })
        }}
      />
    </div>
  )
}
