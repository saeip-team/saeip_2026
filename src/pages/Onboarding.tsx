// 온보딩 4단계: 첫 장 → 이름 → 끌리는 활동·식물 유무 → 워크숍 연결·데이터 동의
// 일기장 첫 장에 이름 쓰는 느낌으로. 피드백 반영: 식물이 없어도 쓸 수 있다고 처음부터 알림
// 마지막 장 동의(11/7 회의): 미리 체크된 칸 대신 질문 + 큰 버튼 두 개(나눌게 / 지금은 아니야). 누르면 바로 시작.
//   개인정보 가이드상 사전 체크 금지. 항목별로는 나 탭에서 언제든 바꿈
// 워크숍 코드는 비워도 됨(비참여자). 참여자 여부는 서버(checkWorkshopCode)가 판정, 서버 없으면 코드 입력 여부
// TODO(개발): 실제 로그인/계정 연결
import { useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import Button from '../components/Button'
import Chip from '../components/Chip'
import CheckBox from '../components/CheckBox'
import { checkWorkshopCode } from '../data/sync'
import { sfxTap } from '../lib/sound'
import { ACTIVITIES, CATEGORY_META, PLANT_KINDS } from '../data/mockData'
import { STAGE_ICON, STAGE_THRESHOLDS } from '../data/plant'
import { getUser, newParticipantCode, saveUser, todayKey } from '../data/store'
import { CONSENT_ALL, CONSENT_NONE } from '../data/types'
import type { Activity, Consent, PlantKind } from '../data/types'

const STEPS = 4

/** 둘 중 하나 고르기 (있어 / 아직 없어). 고르면 초록 펜 칸 + 동그라미 표시 */
function Choice({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`sketch flex min-h-13 items-center gap-2.5 px-4 text-[16px] transition ${
        selected ? 'font-bold text-primary [--sketch-fill:#eef5ef] [--sketch-line:var(--app-primary)]' : 'text-text [--sketch-fill:#fff] [--sketch-line:#b9b2a6]'
      }`}
    >
      <span aria-hidden className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${selected ? 'border-primary' : 'border-[#b9b2a6]'}`}>
        {selected && <span className="size-2.5 rounded-full bg-primary" />}
      </span>
      {children}
    </button>
  )
}

// 카톡 초대 링크(?code=GT-...)로 들어오면 워크숍 코드가 미리 채워짐 (나 탭 "워크숍 친구 초대하기")
// 첫 화면 → 온보딩으로 넘어가면 주소 뒤 ?code 가 사라지므로 앱이 처음 열릴 때 읽어둠
const INVITE_CODE = (new URLSearchParams(window.location.search).get('code') ?? '').toUpperCase()

export default function Onboarding() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [nickname, setNickname] = useState('')
  const [activities, setActivities] = useState<Activity[]>([])
  const [hasPlant, setHasPlant] = useState<boolean | null>(null)
  const [plantName, setPlantName] = useState('')
  const [plantKind, setPlantKind] = useState<PlantKind>('모르겠어')
  const [plantSince, setPlantSince] = useState(todayKey())
  const [workshopCode, setWorkshopCode] = useState(INVITE_CODE)
  // 소리 (효과음·배경음). 기본은 켜짐, 나 탭에서 언제든 바꿈
  const [sound, setSound] = useState(true)
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

  if (getUser()) return <Navigate to="/" replace />

  const toggle = (a: Activity) =>
    setActivities((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]))

  const submit = (consent: Consent) => {
    const code = workshopCode.trim()
    saveUser({
      nickname: nickname.trim(),
      preferredActivities: activities,
      hasPlant: hasPlant ?? false,
      plant: hasPlant ? { name: plantName.trim() || '내 식물', kind: plantKind, since: plantSince || todayKey() } : null,
      workshopCode: code,
      consent,
      participantCode: newParticipantCode(),
      isParticipant: !!code,
      largeText: false,
      sound,
      createdAt: new Date().toISOString(),
    })
    // 서버 판정은 기다리지 않고 먼저 저장 → 답이 오면 갱신 (서버 없으면 null 이라 그대로)
    if (code) {
      void checkWorkshopCode(code).then((ok) => {
        const u = getUser()
        if (ok !== null && u && u.isParticipant !== ok) saveUser({ ...u, isParticipant: ok })
      })
    }
    // 마지막: 시작하는 마음(GT 사전 측정) 4개. 건너뛸 수 있음
    navigate('/reflection', { replace: true, state: { onboarding: true } })
  }

  if (step === 0) {
    return (
      <div className="flex min-h-dvh flex-col px-6 pb-[max(env(safe-area-inset-bottom),24px)] pt-14">
        <BrandIcon name="symbol" className="h-14 bg-text" label="Green Therapy" />
        <h1 className="t-title mt-10 text-[30px]">
          워크숍에서 심은 거,
          <br />
          <span className="marker">여기서 계속</span> 키우기
        </h1>
        <p className="t-body mt-4 text-[17px] text-muted">
          매일 마음 날씨 하나 적고,
          <br />
          끌리는 거 하나 해보고,
          <br />
          대충 그려두면 끝이야.
        </p>
        {/* 성장 단계: 지금은 씨앗(초록), 나머지는 앞으로 자랄 모습(흐리게). 왜 있는지 한 줄로 */}
        <div className="mt-auto">
          <p className="t-q">돌본 날이 쌓이면</p>
          <p className="t-desc">씨앗이 이렇게 자라.</p>
        </div>
        <ol className="mt-3 flex items-end justify-between pb-2" aria-label="성장 단계: 지금은 씨앗, 돌본 날이 쌓이면 새싹, 꽃, 나무, 열매로 자람">
          {STAGE_THRESHOLDS.map((t, i) => (
            <li key={t.stage} className="flex flex-col items-center gap-1">
              <BrandIcon name={STAGE_ICON[t.stage]} className={`h-12 w-14 max-w-none ${i === 0 ? 'bg-primary anim-wiggle' : 'bg-cloud'}`} />
              <span className={`t-meta ${i === 0 ? 'font-bold text-primary' : ''}`}>{i === 0 ? '지금' : t.stage}</span>
            </li>
          ))}
        </ol>
        <svg aria-hidden viewBox="0 0 300 10" className="mb-8 h-2.5 w-full text-soil">
          <path d="M2 6c40-4 80 3 120-1s90-3 120 1 40 0 56-1" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
        <Button full onClick={() => setStep(1)}>
          시작
        </Button>
        <Link to="/terms" className="t-meta mt-3 self-center underline underline-offset-4">
          새 잎 안내·개인정보 처리
        </Link>
      </div>
    )
  }

  const canNext = step === 1 ? !!nickname.trim() : step === 2 ? hasPlant !== null : true

  return (
    <div className="flex min-h-dvh flex-col px-6 pb-[max(env(safe-area-inset-bottom),20px)] pt-[max(env(safe-area-inset-top),16px)]">
      <div className="flex min-h-12 items-center justify-between">
        <button onClick={() => setStep(step - 1)} className="-ml-2 flex size-11 items-center justify-center text-[22px]" aria-label="이전">
          ←
        </button>
        <span className="t-meta">{step} / 3</span>
      </div>

      <div key={step} className="anim-fade-up flex flex-1 flex-col pb-8 pt-6">
        {step === 1 && (
          <>
            <h1 className="t-title">내 이름은</h1>
            <input
              autoFocus
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="닉네임"
              maxLength={12}
              aria-label="닉네임"
              className="blank mt-6 py-2 text-[26px] font-bold placeholder:font-normal"
            />

            <h2 className="t-q mt-12">소리 켤까?</h2>
            <p className="t-desc mt-1">새 잎을 누를 때 나는 소리랑 잔잔한 배경음이야.</p>
            <div role="radiogroup" aria-label="소리" className="mt-3 grid grid-cols-2 gap-3">
              <Choice
                selected={sound}
                onClick={() => {
                  setSound(true)
                  sfxTap() // 켜면 어떤 소리인지 바로 들려줌
                }}
              >
                켤래
              </Choice>
              <Choice selected={!sound} onClick={() => setSound(false)}>
                끌래
              </Choice>
            </div>
            <p className={`t-help mt-3 ${ios ? 'font-semibold text-text' : ''}`}>
              {ios ? '아이폰은 무음 모드를 꺼야 소리가 나.' : '아이폰이면 무음 모드를 꺼야 소리가 나.'} 프로필에서 언제든 바꿀 수 있어.
            </p>
          </>
        )}

        {step === 2 && (
          <>
            {/* 정보 계위 (멘토 피드백): 질문(가장 크게) > 항목(굵게) > 설명(작고 옅게). 항목과 설명은 붙이고, 다른 질문과는 넓게 */}
            <h1 className="t-title">요즘 끌리는 건?</h1>
            <p className="t-desc mt-1">여러 개 골라도 돼.</p>
            <ul className="mt-4 flex flex-col">
              {ACTIVITIES.map((a) => (
                <li key={a} className="border-b-2 border-dashed border-line py-3">
                  <CheckBox checked={activities.includes(a)} onChange={() => toggle(a)} className="w-full items-center">
                    <span className="flex items-center gap-3">
                      <span className="flex-1">
                        <span className="t-item block">{a}</span>
                        <span className="t-desc block">{CATEGORY_META[a].hint}</span>
                      </span>
                      <span className="flex w-12 justify-center">
                        <BrandIcon name={CATEGORY_META[a].icon} className="h-8 max-w-full bg-text" />
                      </span>
                    </span>
                  </CheckBox>
                </li>
              ))}
            </ul>

            <h2 className="t-q mt-10">지금 돌보는 식물이 있어?</h2>
            <div role="radiogroup" aria-label="지금 돌보는 식물" className="mt-3 grid grid-cols-2 gap-3">
              <Choice selected={hasPlant === true} onClick={() => setHasPlant(true)}>
                있어
              </Choice>
              <Choice selected={hasPlant === false} onClick={() => setHasPlant(false)}>
                아직 없어
              </Choice>
            </div>
            {/* 식물이 있으면: 이름, 종류, 데려온 날 (나 탭 "내 식물"과 같은 항목) */}
            {hasPlant === true && (
              <div className="anim-fade-up mt-6 flex flex-col">
                <label className="t-label" htmlFor="plant-name">
                  식물 이름
                </label>
                <input
                  id="plant-name"
                  value={plantName}
                  onChange={(e) => setPlantName(e.target.value)}
                  placeholder="예: 초록이"
                  maxLength={10}
                  className="blank mt-1 w-full py-1.5 text-[17px] placeholder:text-[#9a948b]"
                />
                <p className="t-label mt-5">어떤 식물이야?</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {PLANT_KINDS.map((k) => (
                    <Chip key={k} selected={plantKind === k} onClick={() => setPlantKind(k)}>
                      {k}
                    </Chip>
                  ))}
                </div>
                <label className="mt-5 block">
                  <span className="t-label">데려온 날</span>
                  <input type="date" value={plantSince} max={todayKey()} onChange={(e) => setPlantSince(e.target.value)} className="blank mt-1 w-full py-1.5 text-[17px]" />
                </label>
              </div>
            )}
          </>
        )}

        {step === 3 && (
          <>
            {/* 워크숍 코드는 따로 칸에 (설문: 코드 바로 아래 동의 질문과 섞여 무슨 말인지 헷갈렸음) */}
            <section className="sketch sketch-alt flex flex-col px-4 py-4 [--sketch-line:#b9b2a6]">
              <h2 className="t-q">같이 한 워크숍</h2>
              <p className="t-desc mt-1">워크숍에서 받은 코드를 적어줘.</p>
              <input
                value={workshopCode}
                onChange={(e) => setWorkshopCode(e.target.value.toUpperCase())}
                placeholder="GT-2026-10"
                aria-label="워크숍 코드"
                className="blank mt-4 py-2 text-[22px] font-bold tracking-wide placeholder:font-normal placeholder:text-[#9a948b]"
              />
              <p className="t-help mt-2">워크숍 안 했으면 비워둬도 돼.</p>
            </section>

            {/* 동의: 미리 체크하지 않고 직접 고르게. 고르면 바로 시작
                누가(그린테라피) 무엇을(날씨·점수·글·그림·사진) 왜(프로그램 확인·개선) 받는지 풀어 씀. 보내는 항목은 data/sync.ts 기준
                닉네임·워크숍 코드·연 날·미션 기록(내용 뺀 것)·편지는 동의와 상관없이 서버로 가서 그것도 한 줄로 알림 */}
            <h1 className="t-title mt-auto pt-10">
              내 기록을 그린테라피에
              <br />
              보내도 될까?
            </h1>
            <p className="t-desc mt-2">
              그린테라피는 새 잎을 같이 만든 마음돌봄 기관이야. 네가 적은 마음 날씨, 점수, 글, 그림, 사진을 받아서 마음돌봄 프로그램이 도움이 되는지 보고 더 잘 만드는 데 써.
              나중에 너한테 줄 마음돌봄 피드백에도 쓸 수 있어.
            </p>
            <p className="t-desc mt-2">다른 사용자한테는 안 보여. 안 보내도 앱은 똑같이 쓸 수 있고, 뭘 보낼지는 '프로필'에서 언제든 바꿀 수 있어.</p>
            <p className="t-help mt-2">닉네임, 워크숍 코드, 앱을 연 날, 어떤 미션을 언제 했는지, 쓴 편지는 앱이 돌아가는 데 필요해서 고르는 것과 상관없이 서버에 저장돼.</p>
            <Link to="/terms" className="t-meta mt-2 self-start underline underline-offset-4">
              자세한 안내
            </Link>
            <Button full className="mt-6" onClick={() => submit(CONSENT_ALL)}>
              나눌게
            </Button>
            <Button variant="ghost" full className="mt-1" onClick={() => submit(CONSENT_NONE)}>
              지금은 아니야
            </Button>
          </>
        )}
      </div>

      {/* 내용이 길어져도(식물 종류, 데려온 날) 버튼은 화면 아래에 붙어 있게. 마지막 장은 동의 버튼이 대신함 */}
      {step < STEPS - 1 && (
        <div className="paper sticky bottom-0 -mx-6 px-6 pb-[max(env(safe-area-inset-bottom),4px)] pt-3">
          <Button full disabled={!canNext} onClick={() => setStep(step + 1)}>
            다음
          </Button>
        </div>
      )}
    </div>
  )
}
