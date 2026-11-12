// 마음 키 재기(주간 돌아보기): 그린테라피 공통 핵심성과 "마음상태" 4문항(GT-C01~C04), 5점 척도
// 첫 응답 = 사전값(워크숍 직후 기준점), 이후 매월 1일부터 그달에 한 번 같은 문항 → 전후 변화 비교
// 문항 문구는 GT 원문 그대로 (측정 비교 가능성 유지). 보기 낱말만 짧게
// TODO(개발): 프로그램별 성과 문항·보조측정도구(WHO-5 등) 추가 여부는 그린테라피와 협의
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import LikertScale from '../components/LikertScale'
import Speech from '../components/Speech'
import { WEEKLY_ITEMS } from '../data/mockData'
import { HelpSheet } from '../components/SupportNote'
import { addReflection, listReflections } from '../data/store'
import type { Likert } from '../data/types'
import { reflectionSays } from '../data/voice'

export default function Reflection() {
  const navigate = useNavigate()
  const fromOnboarding = !!(useLocation().state as { onboarding?: boolean } | null)?.onboarding
  const prev = listReflections()
  const first = prev.length === 0
  const last = prev[prev.length - 1]
  const [answers, setAnswers] = useState<Record<string, Likert>>({})
  const done = WEEKLY_ITEMS.every((q) => answers[q.id])

  // 평균 3점 이하면 저장 후 바로 넘어가지 않고 도움 안내부터 (닫으면 오늘 화면으로)
  const [help, setHelp] = useState(false)
  const goHome = () =>
    navigate('/', {
      replace: true,
      state: { toast: first ? '처음 마음 키 재뒀어.\n다음 달 1일에 또 재보자.' : '이번 달 마음 키 재뒀어.\n고마워!' },
    })
  const save = () => {
    addReflection(answers)
    const vals = Object.values(answers)
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length
    if (avg <= 3) return setHelp(true)
    goHome()
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader title={first ? '마음 키 재기' : `${new Date().getMonth() + 1}월 마음 키`} back={!fromOnboarding} />
      <div className="flex justify-center px-5 pt-2">
        <Speech className="max-w-[92%]">{reflectionSays(first)}</Speech>
      </div>
      <ol className="flex flex-1 flex-col px-5 pb-4 pt-4">
        {WEEKLY_ITEMS.map((q, i) => (
          // 문항마다 초록 선으로 나눔 (점선 공책 줄과 섞여 문항 경계가 안 보이던 문제)
          <li key={q.id} className={`border-t-2 border-primary/35 py-5 ${i === WEEKLY_ITEMS.length - 1 ? 'border-b-2' : ''}`}>
            <p className="t-label flex items-center gap-2 font-bold text-primary">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary text-[13px] text-on-primary">{i + 1}</span>
              {q.area}
            </p>
            <p className="t-q mt-1.5 text-[17px]">{q.text}</p>
            <LikertScale
              label={q.text}
              value={answers[q.id]}
              onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
              previous={last?.answers[q.id]}
              className="mt-3"
            />
          </li>
        ))}
      </ol>
      <div className="sticky bottom-0 paper px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3">
        <Button full disabled={!done} onClick={save}>
          적어두기
        </Button>
        {fromOnboarding && (
          <Link to="/" replace className="mt-2 block text-center text-[15px] text-muted underline underline-offset-4">
            나중에 할래
          </Link>
        )}
      </div>
      <HelpSheet open={help} onClose={goHome} body="이번 달 마음이 많이 지쳐 보여. 혼자 견디지 않아도 돼, 지금 바로 얘기할 수 있는 곳이 있어." />
    </div>
  )
}
