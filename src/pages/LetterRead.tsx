// 받은 바람 편지 읽기 + 답장은 짧은 한 마디 하나만 (말로 이어지지 않게)
// 답장 세 개는 편지 내용을 보고 매번 다르게 (data/replies.ts). 제일 잘 맞는 걸 말없이 미리 골라둠
import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import Button from '../components/Button'
import ConfirmSheet from '../components/ConfirmSheet'
import LetterPaper from '../components/LetterPaper'
import PageHeader from '../components/PageHeader'
import { replyIcon, replyOptions } from '../data/replies'
import { hideLetter, listInbox, markLetterRead, replyToLetter } from '../data/store'

export default function LetterRead() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const letter = listInbox().find((l) => l.id === id)
  const options = useMemo(() => (letter ? replyOptions(letter.text, letter.id) : []), [letter])
  const [picked, setPicked] = useState(0)
  const mark = options[picked]
  const [askHide, setAskHide] = useState(false)

  useEffect(() => {
    if (letter && !letter.read) markLetterRead(letter.id)
  }, [letter])

  if (!letter) return <Navigate to="/mail" replace />

  const reply = () => {
    if (!mark) return
    replyToLetter(letter.id, mark)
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
        body="숨기면 다시 안 보여. 불편한 내용이었다면 그린테라피에도 알려줄게."
        cancelLabel="그냥 둘래"
        confirmLabel="숨기기"
        onCancel={() => setAskHide(false)}
        onConfirm={() => {
          hideLetter(letter.id)
          navigate('/mail', { replace: true })
        }}
      />
    </div>
  )
}
