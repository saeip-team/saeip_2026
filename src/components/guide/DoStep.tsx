// 시간 없이 하는 장면: 할 일 + 도움용 체크리스트(안 눌러도 넘어감) + 보낼 문장 (카톡, 복사, 문자)
import { useState } from 'react'
import type { GuideStep } from '../../data/types'
import CheckBox from '../CheckBox'
import KakaoShareButton from '../KakaoShareButton'

type DoStepT = Extract<GuideStep, { kind: 'do' }>

export default function DoStep({ step }: { step: DoStepT }) {
  const [checked, setChecked] = useState<Record<number, boolean>>({})
  const [copied, setCopied] = useState(false)

  // oneOf 묶음(말랐으면 / 축축하면)은 하나를 체크하면 나머지가 풀림
  const pick = (prev: Record<number, boolean>, i: number, v: boolean) => {
    const next = { ...prev, [i]: v }
    if (v && step.oneOf?.includes(i)) for (const j of step.oneOf) if (j !== i) next[j] = false
    return next
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(step.copyText ?? '')
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // 복사 불가 환경: 글자를 길게 눌러 복사하면 됨
    }
  }

  return (
    <div className="flex w-full flex-col gap-5">
      {step.copyText && (
        <div className="sketch sketch-alt px-4 py-4">
          <p className="text-[18px] text-muted">이렇게 보내봐도 돼</p>
          <p className="mt-1 select-all text-[23px] leading-snug">{step.copyText}</p>
          {/* 식물 이야기 나누기: 아는 사람한테 카톡으로 바로 (앱 링크 없이 문장만) */}
          <KakaoShareButton className="mt-3" make={() => ({ title: '새 잎', text: step.copyText ?? '', url: null })}>
            카톡으로 물어보기
          </KakaoShareButton>
          <div className="mt-2 flex gap-5 text-[19px] font-bold">
            <button type="button" onClick={copy} className="text-primary">
              {copied ? '복사했어 ✓' : '복사하기'}
            </button>
            <a href={`sms:?&body=${encodeURIComponent(step.copyText)}`} className="text-primary">
              문자로 보내기
            </a>
          </div>
        </div>
      )}
      {step.checklist && (
        <ul className="flex flex-col">
          {step.checklist.map((c, i) => (
            <li key={c} className="border-b-2 border-dashed border-line py-2.5">
              <CheckBox checked={!!checked[i]} onChange={(v) => setChecked((p) => pick(p, i, v))}>
                <span className={`text-[22px] ${checked[i] ? 'text-muted line-through decoration-primary decoration-2' : ''}`}>{c}</span>
              </CheckBox>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
