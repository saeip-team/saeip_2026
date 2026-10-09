// 온보딩 4단계: 첫 장 → 이름 → 끌리는 활동·식물 유무 → 워크숍 연결·데이터 동의
// 일기장 첫 장에 이름 쓰는 느낌으로. 피드백 반영: 식물이 없어도 쓸 수 있다고 처음부터 알림
// TODO(개발): 워크숍 코드 검증(현재는 아무 값이나 통과), 실제 로그인/계정 연결
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import Button from '../components/Button'
import Chip from '../components/Chip'
import CheckBox from '../components/CheckBox'
import { ACTIVITIES, CATEGORY_META } from '../data/mockData'
import { STAGE_ICON, STAGE_THRESHOLDS } from '../data/plant'
import { getUser, saveUser, todayKey } from '../data/store'
import type { Activity } from '../data/types'

const STEPS = 4

export default function Onboarding() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [nickname, setNickname] = useState('')
  const [activities, setActivities] = useState<Activity[]>([])
  const [hasPlant, setHasPlant] = useState<boolean | null>(null)
  const [plantName, setPlantName] = useState('')
  const [workshopCode, setWorkshopCode] = useState('')
  const [consent, setConsent] = useState(false)

  if (getUser()) return <Navigate to="/" replace />

  const toggle = (a: Activity) =>
    setActivities((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]))

  const submit = () => {
    saveUser({
      nickname: nickname.trim(),
      preferredActivities: activities,
      hasPlant: hasPlant ?? false,
      plant: hasPlant ? { name: plantName.trim() || '내 식물', kind: '모르겠어', since: todayKey() } : null,
      workshopCode: workshopCode.trim(),
      shareConsent: consent,
      largeText: false,
      createdAt: new Date().toISOString(),
    })
    // 마지막: 시작하는 마음(GT 사전 측정) 4개. 건너뛸 수 있음
    navigate('/reflection', { replace: true, state: { onboarding: true } })
  }

  if (step === 0) {
    return (
      <div className="flex min-h-dvh flex-col px-6 pb-[max(env(safe-area-inset-bottom),24px)] pt-14">
        <BrandIcon name="symbol" className="h-14 bg-text" label="Green Therapy" />
        <h1 className="mt-10 text-[40px] font-bold leading-[1.15]">
          워크숍에서 심은 거,
          <br />
          <span className="marker">여기서 계속</span> 키우기
        </h1>
        <p className="mt-5 text-[21px] leading-relaxed text-muted">
          매일 마음 날씨 하나 적고,
          <br />
          끌리는 거 하나 해보고,
          <br />
          대충 그려두면 끝이야.
        </p>
        {/* 성장 단계: 지금은 씨앗(초록), 나머지는 앞으로 자랄 모습(흐리게). 왜 있는지 한 줄로 */}
        <p className="mt-auto text-[19px] font-bold">
          돌본 날이 쌓이면
          <br />
          씨앗이 이렇게 자라.
        </p>
        <ol className="mt-3 flex items-end justify-between pb-2" aria-label="성장 단계: 지금은 씨앗, 돌본 날이 쌓이면 새싹, 꽃, 나무, 열매로 자람">
          {STAGE_THRESHOLDS.map((t, i) => (
            <li key={t.stage} className="flex flex-col items-center gap-1">
              <BrandIcon name={STAGE_ICON[t.stage]} className={`h-12 w-14 max-w-none ${i === 0 ? 'bg-primary anim-wiggle' : 'bg-cloud'}`} />
              <span className={`text-[18px] ${i === 0 ? 'font-bold text-primary' : 'text-muted'}`}>{i === 0 ? '지금' : t.stage}</span>
            </li>
          ))}
        </ol>
        <svg aria-hidden viewBox="0 0 300 10" className="mb-8 h-2.5 w-full text-soil">
          <path d="M2 6c40-4 80 3 120-1s90-3 120 1 40 0 56-1" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
        <Button full onClick={() => setStep(1)}>
          시작
        </Button>
      </div>
    )
  }

  const canNext = step === 1 ? !!nickname.trim() : step === 2 ? hasPlant !== null : true

  return (
    <div className="flex min-h-dvh flex-col px-6 pb-[max(env(safe-area-inset-bottom),20px)] pt-[max(env(safe-area-inset-top),16px)]">
      <div className="flex min-h-12 items-center justify-between">
        <button onClick={() => setStep(step - 1)} className="-ml-2 flex size-11 items-center justify-center text-[28px]" aria-label="이전">
          ←
        </button>
        <span className="text-[18px] text-muted">{step} / 3</span>
      </div>

      <div key={step} className="anim-fade-up flex flex-1 flex-col pt-6">
        {step === 1 && (
          <>
            <h1 className="text-[32px] font-bold leading-tight">내 이름은</h1>
            <input
              autoFocus
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="닉네임"
              maxLength={12}
              aria-label="닉네임"
              className="blank mt-6 py-2 text-[34px] font-bold"
            />
            <p className="mt-3 text-[18px] text-muted">나눔에서 이 이름으로 보여</p>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="text-[32px] font-bold leading-tight">요즘 끌리는 건</h1>
            <ul className="mt-5 flex flex-col">
              {ACTIVITIES.map((a) => (
                <li key={a} className="border-b-2 border-dashed border-line py-3">
                  <CheckBox checked={activities.includes(a)} onChange={() => toggle(a)} className="w-full items-center">
                    <span className="flex items-center gap-3">
                      <span className="flex-1">
                        <span className="block text-[23px] font-bold leading-tight">{a}</span>
                        <span className="text-[18px] text-muted">{CATEGORY_META[a].hint}</span>
                      </span>
                      <span className="flex w-12 justify-center">
                        <BrandIcon name={CATEGORY_META[a].icon} className="h-8 max-w-full bg-text" />
                      </span>
                    </span>
                  </CheckBox>
                </li>
              ))}
            </ul>

            <h2 className="mt-8 text-[24px] font-bold">지금 돌보는 식물이</h2>
            <div className="mt-2 flex gap-3">
              <Chip selected={hasPlant === true} onClick={() => setHasPlant(true)}>
                있어
              </Chip>
              <Chip selected={hasPlant === false} onClick={() => setHasPlant(false)}>
                아직 없어
              </Chip>
            </div>
            {hasPlant === true && (
              <input
                value={plantName}
                onChange={(e) => setPlantName(e.target.value)}
                placeholder="이름 붙여줄래? (예: 초록이)"
                maxLength={10}
                aria-label="내 식물 이름"
                className="blank anim-fade-up mt-3 w-full py-1 text-[22px]"
              />
            )}
            {hasPlant === false && (
              <p className="anim-fade-up mt-2 text-[18px] text-muted">괜찮아. 길가 나무, 햇빛, 향기 같은 거부터 보여줄게</p>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="text-[32px] font-bold leading-tight">같이 한 워크숍</h1>
            <input
              value={workshopCode}
              onChange={(e) => setWorkshopCode(e.target.value.toUpperCase())}
              placeholder="GT-2026-10"
              aria-label="워크숍 코드"
              className="blank mt-6 py-2 text-[28px] font-bold tracking-wide"
            />
            <p className="mt-3 text-[18px] text-muted">없으면 비워둬</p>

            <CheckBox checked={consent} onChange={setConsent} className="mt-10">
              <span className="block text-[22px] font-bold">그린테라피랑 기록 나누기 (선택)</span>
              <span className="mt-1 block text-[18px] leading-relaxed text-muted">
                날씨랑 점수만 이름 없이 보내. 프로그램을 더 좋게 만드는 데 써. 일기 글, 그림, 사진은 절대 안 보내.
                언제든 끌 수 있어
              </span>
            </CheckBox>
          </>
        )}
      </div>

      <Button full disabled={!canNext} onClick={() => (step < STEPS - 1 ? setStep(step + 1) : submit())}>
        {step < STEPS - 1 ? '다음' : '첫 장 펴기'}
      </Button>
    </div>
  )
}
