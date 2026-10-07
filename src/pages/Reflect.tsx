// 마음 돌아보기: 그린테라피 공통 핵심성과 4영역에서 1문항씩. 시작할 때 + 2주 뒤 (건너뛸 수 있음)
// TODO(디자인): 문항 한 개씩 넘기는 화면, 결과를 비교해 보여주는 연출
// TODO(개발): 응답 기간 정책(2~4주) 그린테라피와 확정, 프로그램별 핵심성과 문항 추가 여부
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../components/Button'
import Card from '../components/Card'
import PageHeader from '../components/PageHeader'
import ScorePicker from '../components/ScorePicker'
import { LIKERT_LABELS, REFLECTION_QUESTIONS } from '../data/gtContent'
import { getReflection, saveReflection } from '../data/store'
import type { ReflectionKind, Score } from '../data/types'

export default function Reflect() {
  const navigate = useNavigate()
  const kind: ReflectionKind = useSearchParams()[0].get('kind') === 'followup' ? 'followup' : 'start'
  const [answers, setAnswers] = useState<Record<string, Score>>(() => getReflection(kind)?.answers ?? {})
  const done = REFLECTION_QUESTIONS.every((q) => answers[q.id])

  const save = () => {
    saveReflection(kind, answers)
    navigate('/', { replace: true })
  }

  return (
    <div>
      <PageHeader title={kind === 'start' ? '지금의 나 돌아보기' : '2주 뒤, 다시 돌아보기'} />
      <div className="flex flex-col gap-4 p-4 pb-10">
        <p className="text-sm text-muted">
          {kind === 'start'
            ? '정답은 없어요. 지금의 나와 가까운 쪽을 골라주세요. 2주 뒤에 한 번 더 물어볼게요.'
            : '처음 앱을 시작할 때와 같은 질문이에요. 지금의 나는 어떤가요?'}
        </p>
        {REFLECTION_QUESTIONS.map((q, i) => (
          <Card key={q.id} className="flex flex-col gap-3">
            <div>
              <div className="text-xs text-primary">
                {i + 1}. {q.area}
              </div>
              <div className="font-semibold">{q.text}</div>
            </div>
            <ScorePicker
              value={answers[q.id] ?? null}
              onChange={(s) => setAnswers((a) => ({ ...a, [q.id]: s }))}
              labels={LIKERT_LABELS}
            />
          </Card>
        ))}
        <Button full disabled={!done} onClick={save}>
          저장
        </Button>
        <Button full variant="ghost" onClick={() => navigate('/', { replace: true })}>
          다음에 할게요
        </Button>
      </div>
    </div>
  )
}
