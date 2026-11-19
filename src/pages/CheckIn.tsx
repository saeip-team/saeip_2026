// ① 감정체크인: 마음 날씨(5) → 굳이 이름 붙이자면(선택) → 한 줄(선택)
// 그린테라피 워크숍 앞단의 "감정카드로 현재 감정 알아차리기"를 일기 첫 줄처럼 가볍게
// TODO(개발): 하루 여러 번 체크인 허용 여부 정책 결정(현재는 누적 저장, 가장 최근 것을 "오늘"로 사용)
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../components/Button'
import Chip from '../components/Chip'
import EmotionPicker from '../components/EmotionPicker'
import PageHeader from '../components/PageHeader'
import PlantCharacter from '../components/PlantCharacter'
import Speech from '../components/Speech'
import PictureBox from '../components/diary/PictureBox'
import { emotionMeta, feelingsFor } from '../data/emotions'
import { GentleSheet, HelpSheet } from '../components/SupportNote'
import { addCheckIn, getPlant, hasCrisisWords, hasHardWords, updateCheckIn } from '../data/store'
import { alertCrisis } from '../data/sync'
import { CHECKIN_SAYS, type PatLine, patLine } from '../data/voice'
import type { Emotion } from '../data/types'

export default function CheckIn() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const initial = Number(params.get('e'))
  const [emotion, setEmotion] = useState<Emotion | null>(initial >= 1 && initial <= 5 ? (initial as Emotion) : null)
  const [feelings, setFeelings] = useState<string[]>([])
  const [memo, setMemo] = useState('')
  const [pat, setPat] = useState<PatLine | null>(null)
  // 날씨를 고르는 순간 바로 저장 (그림 칸이 바로 바뀌어서 저장된 줄 알고 뒤로 가도 안 날아가게)
  const [savedId, setSavedId] = useState<string | null>(null)
  const stage = getPlant().stage
  const react = CHECKIN_SAYS[emotion ?? 0]

  const pick = (e: Emotion) => {
    setEmotion(e)
    setPat(null)
    setFeelings([]) // 날씨가 바뀌면 낱말 목록도 바뀌므로 초기화
    if (savedId) updateCheckIn(savedId, { emotion: e, feelings: [] })
    else setSavedId(addCheckIn(e, [], '').id)
  }
  const toggle = (f: string) =>
    setFeelings((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : prev.length < 3 ? [...prev, f] : prev))

  const save = () => {
    if (!emotion) return
    // 낱말, 한 줄은 이미 저장된 오늘 날씨에 덧붙임
    if (savedId) updateCheckIn(savedId, { emotion, feelings, memo: memo.trim() })
    else addCheckIn(emotion, feelings, memo.trim())
    // 한 줄에 위기 단어가 있으면 109 안내, 힘들다는 말이면 가벼운 상담 안내를 먼저 (기록은 그대로, 닫으면 미션으로)
    if (hasCrisisWords(memo)) {
      alertCrisis()
      return setHelp(true)
    }
    if (hasHardWords(memo)) return setGentle(true)
    navigate('/missions', { replace: true, state: { fromCheckIn: true } })
  }
  const [help, setHelp] = useState(false)
  const [gentle, setGentle] = useState(false)

  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader title="오늘 날씨" back />
      <div className="flex flex-1 flex-col gap-6 px-5 pb-4 pt-1">
        {/* 미리보기: 고른 날씨로 그림 칸 바탕이 바로 바뀌고 새 잎이 반응 */}
        <PictureBox mood={emotion} className="pb-3 pt-9">
          <Speech key={pat?.text ?? emotion ?? 0} className="max-w-full" typing>
            {pat?.text ?? react.text}
          </Speech>
          <div className="mt-3 w-full">
            <PlantCharacter
              key={emotion ?? 0}
              stage={stage}
              face={pat?.face ?? react.face}
              popIn={emotion !== null && !pat}
              size={{ sprout: 'w-[34%]', other: 'h-24' }}
              onPat={() => {
                const next = patLine(emotion, pat?.text)
                setPat(next)
                return next
              }}
            />
          </div>
          <svg aria-hidden viewBox="0 0 240 18" className="-mt-1 h-3.5 w-[56%] text-soil" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" style={{ filter: 'url(#wobble)' }}>
            <path d="M4 12c26-4 48 3 76-1s48-3 78 0 48 3 78-2" />
          </svg>
        </PictureBox>
        <EmotionPicker value={emotion} onChange={pick} />

        {emotion && (
          <section key={emotion} className="anim-fade-up">
            <h2 className="t-q">이름 붙이자면...</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {feelingsFor(emotion).map((f) => (
                <Chip key={f} selected={feelings.includes(f)} onClick={() => toggle(f)}>
                  {f}
                </Chip>
              ))}
            </div>
          </section>
        )}

        {emotion && (
          <label className="anim-fade-up flex flex-col">
            <span className="t-q">왜 그런 것 같아?</span>
            <input
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder={`예) ${emotionMeta(emotion).example}`}
              maxLength={60}
              className="blank mt-2 py-2 text-[17px] placeholder:text-[#9a948b]"
            />
          </label>
        )}
      </div>
      <div className="sticky bottom-0 paper px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3">
        <Button full disabled={!emotion} onClick={save}>
          적어두기
        </Button>
      </div>
      <HelpSheet open={help} onClose={() => navigate('/missions', { replace: true, state: { fromCheckIn: true } })} />
      <GentleSheet open={gentle} onClose={() => navigate('/missions', { replace: true, state: { fromCheckIn: true } })} />
    </div>
  )
}
