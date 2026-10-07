// 오늘의 상태 체크 (워크숍 앞단의 "감정체크인"을 일상으로 옮긴 것)
// 감정카드 → 편안함(GT-C01과 같은 축) → 에너지 → 지금 필요한 것 → 추천으로 이어짐
// TODO(디자인): 감정카드 일러스트, 단계별로 나눠 넘기는 구성, 입력 후 짧은 피드백 연출
// TODO(개발): 하루 여러 번 체크인 허용 여부 정책 결정(현재는 누적 저장, 가장 최근 것을 "오늘"로 사용)
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import Chip from '../components/Chip'
import PageHeader from '../components/PageHeader'
import ScorePicker from '../components/ScorePicker'
import { CALM, ENERGY, FEELINGS, NEEDS } from '../data/emotions'
import { addCheckIn } from '../data/store'
import type { Energy, Need, Score } from '../data/types'

const MAX_FEELINGS = 2

export default function CheckIn() {
  const navigate = useNavigate()
  const [feelings, setFeelings] = useState<string[]>([])
  const [calm, setCalm] = useState<Score | null>(null)
  const [energy, setEnergy] = useState<Energy | null>(null)
  const [need, setNeed] = useState<Need | null>(null)
  const [memo, setMemo] = useState('')

  const toggleFeeling = (f: string) =>
    setFeelings((prev) =>
      prev.includes(f) ? prev.filter((x) => x !== f) : prev.length < MAX_FEELINGS ? [...prev, f] : prev,
    )

  const save = () => {
    if (!calm || !energy || !need) return
    addCheckIn({ feelings, calm, energy, need, memo: memo.trim() })
    navigate('/missions')
  }

  return (
    <div>
      <PageHeader title="오늘의 상태" back />
      <div className="flex flex-col gap-6 p-4 pb-10">
        <section className="flex flex-col gap-2">
          <span className="font-semibold">지금 마음에 가까운 감정카드 (2개까지)</span>
          <div className="flex flex-wrap gap-2">
            {FEELINGS.map((f) => (
              <Chip key={f} on={feelings.includes(f)} onClick={() => toggleFeeling(f)}>
                {f}
              </Chip>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <span className="font-semibold">지금 마음은 얼마나 편안한가요?</span>
          <ScorePicker value={calm} onChange={setCalm} labels={CALM.map((c) => c.label)} emojis={CALM.map((c) => c.emoji)} />
        </section>

        <section className="flex flex-col gap-2">
          <span className="font-semibold">오늘 에너지는 어때요?</span>
          <div className="grid grid-cols-3 gap-2">
            {ENERGY.map((e) => (
              <Chip key={e.value} on={energy === e.value} onClick={() => setEnergy(e.value)} className="rounded-card px-2">
                <span className="block font-semibold">{e.label}</span>
                <span className={`block text-[11px] ${energy === e.value ? 'opacity-80' : 'text-muted'}`}>{e.hint}</span>
              </Chip>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <span className="font-semibold">지금 나에게 필요한 건?</span>
          <div className="grid grid-cols-2 gap-2">
            {NEEDS.map((n) => (
              <Chip key={n.value} on={need === n.value} onClick={() => setNeed(n.value)} className="rounded-card">
                {n.label}
              </Chip>
            ))}
          </div>
        </section>

        <input
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="한 줄 메모 (선택)"
          maxLength={60}
          className="rounded-button border border-line bg-surface px-3 py-3"
        />
        <Button full disabled={!calm || !energy || !need} onClick={save}>
          저장하고 추천 활동 보기
        </Button>
      </div>
    </div>
  )
}
