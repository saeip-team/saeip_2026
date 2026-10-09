// ① 감정체크인: 마음 날씨(5) → 굳이 이름 붙이자면(선택) → 한 줄(선택)
// 그린테라피 워크숍 앞단의 "감정카드로 현재 감정 알아차리기"를 일기 첫 줄처럼 가볍게
// TODO(개발): 하루 여러 번 체크인 허용 여부 정책 결정(현재는 누적 저장, 가장 최근 것을 "오늘"로 사용)
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../components/Button'
import Chip from '../components/Chip'
import EmotionPicker from '../components/EmotionPicker'
import PageHeader from '../components/PageHeader'
import { emotionMeta, feelingsFor } from '../data/emotions'
import { addCheckIn } from '../data/store'
import type { Emotion } from '../data/types'

export default function CheckIn() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const initial = Number(params.get('e'))
  const [emotion, setEmotion] = useState<Emotion | null>(initial >= 1 && initial <= 5 ? (initial as Emotion) : null)
  const [feelings, setFeelings] = useState<string[]>([])
  const [memo, setMemo] = useState('')

  const pick = (e: Emotion) => {
    setEmotion(e)
    setFeelings([]) // 날씨가 바뀌면 낱말 목록도 바뀌므로 초기화
  }
  const toggle = (f: string) =>
    setFeelings((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : prev.length < 3 ? [...prev, f] : prev))

  const save = () => {
    if (!emotion) return
    addCheckIn(emotion, feelings, memo.trim())
    navigate('/missions', { replace: true, state: { fromCheckIn: true } })
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader title="오늘 날씨" back />
      <div className="flex flex-1 flex-col gap-8 px-5 pb-4 pt-3">
        <EmotionPicker value={emotion} onChange={pick} />

        {emotion && (
          <section key={emotion} className="anim-fade-up">
            <h2 className="text-[24px] font-bold">이름 붙이자면...</h2>
            <div className="mt-2 flex flex-wrap gap-x-1 gap-y-1">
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
            <span className="text-[24px] font-bold">왜 그런 것 같아?</span>
            <input
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder={`예) ${emotionMeta(emotion).example}`}
              maxLength={60}
              className="blank mt-2 py-2 text-[22px]"
            />
          </label>
        )}
      </div>
      <div className="sticky bottom-0 paper px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3">
        <Button full disabled={!emotion} onClick={save}>
          적어두기
        </Button>
      </div>
    </div>
  )
}
