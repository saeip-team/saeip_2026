// 마음 키 재기(주간 돌아보기): 그린테라피 공통 핵심성과 "마음상태" 4문항(GT-C01~C04), 5점 척도
// 첫 응답 = 사전값(워크숍 직후 기준점), 이후 매월 1일부터 그달에 한 번 같은 문항 → 전후 변화 비교
// 문항 문구는 GT 원문 그대로 (측정 비교 가능성 유지). 보기 낱말만 짧게
// TODO(개발): 프로그램별 성과 문항·보조측정도구(WHO-5 등) 추가 여부는 그린테라피와 협의
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import Scribble from '../components/Scribble'
import Speech from '../components/Speech'
import { LIKERT_LABELS, WEEKLY_ITEMS } from '../data/mockData'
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

  const save = () => {
    addReflection(answers)
    navigate('/', {
      replace: true,
      state: { toast: first ? '처음 마음 키 재뒀어.\n다음 달 1일에 또 재보자.' : '이번 달 마음 키 재뒀어.\n고마워!' },
    })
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
          <li key={q.id} className={`border-t-[3px] border-primary py-5 ${i === WEEKLY_ITEMS.length - 1 ? 'border-b-[3px]' : ''}`}>
            <p className="flex items-center gap-2 text-[18px] font-bold text-primary">
              <span className="flex size-7 items-center justify-center rounded-full bg-primary text-[17px] text-on-primary">{i + 1}</span>
              {q.area}
            </p>
            <p className="text-[24px] font-bold leading-snug">{q.text}</p>
            <div role="radiogroup" aria-label={q.text} className="mt-3 grid grid-cols-5">
              {LIKERT_LABELS.map((label, idx) => {
                const v = (idx + 1) as Likert
                const on = answers[q.id] === v
                return (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={label}
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]: v }))}
                    className="relative flex flex-col items-center py-1"
                  >
                    {on && <Scribble className="inset-x-1 inset-y-0 h-full w-[calc(100%-8px)] text-primary" />}
                    <span className={`text-[26px] leading-none ${on ? 'font-bold' : 'text-muted'}`}>{v}</span>
                    <span className={`text-[18px] ${on ? 'font-bold' : 'text-muted'}`}>{label}</span>
                    {last?.answers[q.id] === v && <span className="text-[15px] text-soil">지난번</span>}
                  </button>
                )
              })}
            </div>
          </li>
        ))}
      </ol>
      <div className="sticky bottom-0 paper px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3">
        <Button full disabled={!done} onClick={save}>
          적어두기
        </Button>
        {fromOnboarding && (
          <Link to="/" replace className="mt-2 block text-center text-[19px] text-muted underline underline-offset-4">
            나중에 할래
          </Link>
        )}
      </div>
    </div>
  )
}
