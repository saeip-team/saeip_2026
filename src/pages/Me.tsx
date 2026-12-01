// 나: 참여자 번호·설문 · 자란 길 · 그동안 한 돌봄 · 내 식물 등록 · 끌리는 활동 · 글씨 크게 · 소리 · 그린테라피에 보내는 기록(항목별) · 저장 상태
// 동의(11/7 회의): 항목별 체크 5개. 끈 항목은 서버로 안 보냄(data/sync.ts), 바꿀 때마다 saveUser 가 consent_log 남김
// 참여자 번호: 설문지에 적는 4자. 이전 버전 사용자는 화면 열 때 만들어 줌
// TODO(개발): 동의 철회 시 이미 올라간 서버 데이터 처리, 닉네임 변경, 계정 연결
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import CheckBox from '../components/CheckBox'
import Chip from '../components/Chip'
import PageHeader from '../components/PageHeader'
import Speech from '../components/Speech'
import PlantCharacter from '../components/PlantCharacter'
import { type PatLine, patLine, rubLine, untilNext } from '../data/voice'
import PictureBox, { Caption } from '../components/diary/PictureBox'
import { ACTIVITIES, CATEGORY_META, PLANT_KINDS } from '../data/mockData'
import { STAGE_ICON, STAGE_THRESHOLDS, pointsToNextStage } from '../data/plant'
import Sticker from '../components/Sticker'
import { currentMood, getMission, getPlant, getUser, listMissionLogs, newParticipantCode, resetAll, saveUser, todayKey, usedDays } from '../data/store'
import { logEvent, onSyncChange, pendingCount } from '../data/sync'
import type { Activity, ConsentKey, MyPlant, PlantKind, User } from '../data/types'
import Button from '../components/Button'
import KakaoShareButton from '../components/KakaoShareButton'
import { appUrl } from '../lib/share'
import { isCloud } from '../lib/supabase'
import { surveyOpen, surveyUrl } from '../lib/survey'

/** 그린테라피에 보내는 항목 (data/types.ts Consent) */
const CONSENT_ITEMS: { key: ConsentKey; label: string }[] = [
  { key: 'weather', label: '날씨(감정)와 감정 이름' },
  { key: 'scores', label: '의미도·마음 점수·마음 키 재기' },
  { key: 'text', label: '한 줄 메모·느낀 점' },
  { key: 'drawing', label: '그림' },
  { key: 'photo', label: '사진' },
]

/** 사용자 읽기. 참여자 번호가 없는 이전 버전 사용자면 만들어 저장 (두 번 불려도 두 번째는 저장된 번호를 씀) */
function loadUser(): User | null {
  const u = getUser()
  if (!u || u.participantCode) return u
  const next = { ...u, participantCode: newParticipantCode() }
  saveUser(next)
  return next
}

export default function Me() {
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(loadUser)
  const [pat, setPat] = useState<PatLine | null>(null)
  const [pending, setPending] = useState(pendingCount)
  const plant = getPlant()

  useEffect(() => {
    const off = onSyncChange(() => setPending(pendingCount()))
    return () => {
      off()
    }
  }, [])

  if (!user) return null

  const update = (next: User) => {
    saveUser(next)
    setUser(next)
  }

  const toggleActivity = (a: Activity) =>
    update({
      ...user,
      preferredActivities: user.preferredActivities.includes(a)
        ? user.preferredActivities.filter((x) => x !== a)
        : [...user.preferredActivities, a],
    })

  const reset = () => {
    if (!confirm('일기랑 식물이 다 지워져. 정말 지울래?')) return
    resetAll()
    navigate('/login', { replace: true })
  }

  // 앱을 쓴 날 수 (날짜 차이가 아니라 실제로 연 날만 셈)
  const dday = usedDays()
  const nextStage = STAGE_THRESHOLDS[STAGE_THRESHOLDS.findIndex((t) => t.stage === plant.stage) + 1]?.stage
  const logs = listMissionLogs()
  const savePlant = (p: MyPlant | null) => update({ ...user, plant: p, hasPlant: !!p })
  const survey = surveyUrl(user.participantCode ?? '')
  const openSurvey = () => {
    if (!survey) return
    window.open(survey, '_blank', 'noopener')
    logEvent('survey_open')
  }

  return (
    <div>
      <PageHeader title="프로필" />
      <div className="flex flex-col gap-8 px-5 pb-8">
        {/* 그림 칸: 나와 내 새 잎 (그림일기 첫 장의 자기소개처럼). 사용법 안내는 아래 D+ 까지 한 번에 가리킴 */}
        <div data-help="me-plant">
          <PictureBox className="pt-6" mood={currentMood()}>
            {pat && (
              <Speech key={pat.text} className="mb-4 max-w-full" typing>
                {pat.text}
              </Speech>
            )}
            <PlantCharacter stage={plant.stage} face={pat?.face} size={{ sprout: 'w-[40%]', other: 'h-28' }} onPat={() => { const next = patLine(null, pat?.text); setPat(next); return next }} onRub={() => setPat(rubLine())} />
            <svg aria-hidden viewBox="0 0 240 18" className="-mt-1 h-4 w-[56%] text-soil" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" style={{ filter: 'url(#wobble)' }}>
              <path d="M4 12c26-4 48 3 76-1s48-3 78 0 48 3 78-2" />
            </svg>
            <p className="t-title mt-3 text-[22px]">{user.nickname}</p>
            {user.workshopCode && <p className="t-meta">{user.workshopCode}</p>}
          </PictureBox>
          <Caption>
            새 잎이랑 <span className="font-bold text-primary">D+{dday}</span>
          </Caption>
        </div>

        {/* 참여자 번호: 설문지에 적어서 앱 기록과 설문을 사람 단위로 잇기. 설문이 끝나면(SURVEY_END) 통째로 숨김 */}
        {surveyOpen() && (
          <section>
            <p className="t-meta">참여자 번호</p>
            <p className="t-meta text-[30px] font-bold tracking-[0.2em] text-text">{user.participantCode}</p>
            <p className="t-desc mt-1">설문지에 이 번호를 적어줘. 기기를 바꿔도 네 기록을 찾을 수 있어.</p>
            {survey && (
              <Button full className="mt-4" onClick={openSurvey}>
                설문하러 가기 (3분)
              </Button>
            )}
          </section>
        )}

        {/* 워크숍 동료·친구 초대: 카톡으로 링크(워크숍 코드 포함). 열면 온보딩에 코드가 채워져 있음 */}
        <KakaoShareButton
          make={() => ({
            title: '새 잎에 초대할게',
            text: `${user.nickname}이(가) 새 잎에 초대했어.\n워크숍에서 심은 마음, 같이 계속 키우자.${user.workshopCode ? `\n워크숍 코드: ${user.workshopCode}` : ''}`,
            url: appUrl(user.workshopCode ? { code: user.workshopCode } : undefined),
          })}
        >
          {user.workshopCode ? '워크숍 친구 초대하기' : '친구 초대하기'}
        </KakaoShareButton>

        <MyPlantSection plant={user.plant ?? null} onSave={savePlant} />

        {/* 자란 길 + 그동안 한 돌봄 스티커 (점수·배지 대신) */}
        <section>
          <ol className="flex items-end justify-between px-1" aria-label="성장 단계">
            {STAGE_THRESHOLDS.map((t, i) => {
              const idx = STAGE_THRESHOLDS.findIndex((x) => x.stage === plant.stage)
              return (
                <li key={t.stage} className="flex flex-col items-center gap-1">
                  <BrandIcon name={STAGE_ICON[t.stage]} className={`h-9 w-11 max-w-none ${i <= idx ? 'bg-primary' : 'bg-cloud'}`} />
                  <span className={`text-[13px] ${i === idx ? 'font-bold underline underline-offset-4' : 'text-muted'}`}>{t.stage}</span>
                </li>
              )
            })}
          </ol>
          {/* 다음 단계까지 남은 날 (오늘 화면과 같은 말) */}
          <p className="font-hand mt-3 text-center text-[17px] text-muted">{untilNext(pointsToNextStage(plant.points), nextStage)}</p>
          <p className="t-section mt-6">그동안 한 미션</p>
          {logs.length === 0 ? (
            <p className="t-desc mt-1 text-[15px]">미션 하나 할 때마다 여기 스티커 하나씩 붙여줄게.</p>
          ) : (
            <Link to="/journal" className="mt-2 flex flex-wrap gap-2" aria-label={`그동안 한 미션 ${logs.length}개, 기록에서 보기`}>
              {logs.map((l) => {
                const m = getMission(l.missionId)
                return m ? <Sticker key={l.id} name={CATEGORY_META[m.category].icon} seed={l.id} className="h-9" label={m.title} /> : null
              })}
            </Link>
          )}
        </section>

        <section>
          <h2 className="t-q">요즘 끌리는 건</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {ACTIVITIES.map((a) => (
              <Chip key={a} selected={user.preferredActivities.includes(a)} onClick={() => toggleActivity(a)}>
                {a}
              </Chip>
            ))}
          </div>
        </section>

        {/* 화면 설정: 글씨, 소리, 사용법 ? 버튼 */}
        <div data-help="settings" className="flex flex-col gap-4">
          <CheckBox checked={user.largeText} onChange={(v) => update({ ...user, largeText: v })}>
            <span className="t-item block">글씨 크게</span>
          </CheckBox>

          {/* 소리 자체는 다른 곳에서 user.sound 를 읽어 처리 */}
          <CheckBox checked={user.sound ?? true} onChange={(v) => update({ ...user, sound: v })}>
            <span className="t-item block">소리</span>
          </CheckBox>

          {/* 오른쪽 위 초록 동그라미 ? 버튼 (지금 페이지 사용법 설명). 이름에도 같은 동그라미 ? 를 그려서 뭘 켜고 끄는지 알게 */}
          <CheckBox checked={user.showHelp ?? true} onChange={(v) => update({ ...user, showHelp: v })}>
            <span className="t-item flex items-center gap-1.5">
              사용법
              <span aria-hidden className="inline-flex size-6 items-center justify-center rounded-full bg-primary text-[14px] font-extrabold leading-none text-on-primary">
                ?
              </span>
              <span className="sr-only">물음표</span>
              버튼 보이기
            </span>
          </CheckBox>
        </div>

        {/* 그린테라피에 보내는 기록: 항목별로 언제든 켜고 끔. 누가·무엇을·왜를 온보딩 동의와 같은 말로 */}
        <section data-help="consent">
          <h2 className="t-section">그린테라피에 보내는 기록</h2>
          <p className="t-desc mt-1">체크한 항목을 그린테라피(새 잎을 같이 만든 마음돌봄 기관)에 보내. 마음돌봄 프로그램이 도움이 되는지 보고 더 잘 만드는 데 써. 다른 사용자한테는 안 보여.</p>
          <ul className="mt-2 flex flex-col">
            {CONSENT_ITEMS.map(({ key, label }) => (
              <li key={key} className="border-b-2 border-dashed border-line py-2.5">
                <CheckBox checked={user.consent[key]} onChange={(v) => update({ ...user, consent: { ...user.consent, [key]: v } })} className="w-full items-center">
                  <span className="t-item block">{label}</span>
                </CheckBox>
              </li>
            ))}
          </ul>
          <p className="t-desc mt-2">편지랑 커뮤니티 글은 원래 남한테 가는 거라 여기 안 들어가. 끈 항목은 서버에 올라가지 않아.</p>
        </section>

        <div className="mt-4 flex flex-col items-center gap-3 text-[14px] font-medium">
          <Link to="/terms" className="text-muted underline underline-offset-4">
            새 잎 안내·개인정보 처리
          </Link>
          <Link to="/admin" className="text-muted underline underline-offset-4">
            운영자 화면 (그린테라피용)
          </Link>
          <button onClick={reset} className="min-h-11 text-danger">
            기록 전부 지우기
          </button>
          <BrandIcon name="logotype" className="mt-4 h-10 bg-cloud" label="Green Therapy" />
          {/* 앱 밖 실제 마음돌봄 활동으로 잇기 (설문: 실제 마음돌봄 활동과의 연결) */}
          <a href="https://www.greentherapy.kr/" target="_blank" rel="noopener noreferrer" className="text-muted underline underline-offset-4">
            그린테라피 마음돌봄 프로그램 둘러보기
          </a>
          {isCloud() && pending > 0 && <p className="t-meta">아직 못 보낸 기록 {pending}개 (연결되면 보내)</p>}
        </div>
      </div>
    </div>
  )
}

const KIND_ICON = { 다육: 'seed', 허브: 'sprout', 관엽: 'tree', 꽃: 'flower', 나무: 'tree', 모르겠어: 'sprout' } as const

/** 내 식물 등록: 이름·종류·데려온 날. 등록하면 돌봄 문구에 이름이 들어감 ("초록이 흙 한번 만져볼까?") */
function MyPlantSection({ plant, onSave }: { plant: MyPlant | null; onSave: (p: MyPlant | null) => void }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(plant?.name ?? '')
  const [kind, setKind] = useState<PlantKind>(plant?.kind ?? '모르겠어')
  const [since, setSince] = useState(plant?.since ?? todayKey())

  if (plant && !editing) {
    const together = Math.max(1, Math.round((Date.parse(todayKey()) - Date.parse(plant.since)) / 86400000) + 1)
    return (
      <section>
        <p className="t-section">내 식물</p>
        <div className="mt-2 flex items-center gap-4">
          <BrandIcon name={KIND_ICON[plant.kind]} className="h-12 max-w-16 bg-primary" />
          <div className="flex-1">
            <p className="t-item text-[18px]">{plant.name}</p>
            <p className="t-desc">
              {plant.kind === '모르겠어' ? '' : `${plant.kind}, `}D+{together}
            </p>
          </div>
          <button onClick={() => setEditing(true)} className="min-h-11 text-[14px] font-medium text-muted underline underline-offset-4">
            수정
          </button>
        </div>
      </section>
    )
  }

  if (!editing) {
    return (
      <section>
        <p className="t-section">내 식물</p>
        <button onClick={() => setEditing(true)} className="sketch mt-2 flex w-full items-center gap-3 px-4 py-3 text-left">
          <BrandIcon name="seed" className="h-9 bg-cloud" />
          <span className="t-item flex-1 text-[16px]">워크숍에서 데려온 식물 등록하기</span>
        </button>
      </section>
    )
  }

  return (
    <section className="sketch sketch-alt px-4 py-4">
      <label className="block">
        <span className="t-label">이름</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 초록이" maxLength={10} className="blank mt-1 w-full py-1.5 text-[17px] placeholder:text-[#9a948b]" />
      </label>
      <p className="t-label mt-5">어떤 식물이야?</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {PLANT_KINDS.map((k) => (
          <Chip key={k} selected={kind === k} onClick={() => setKind(k)}>
            {k}
          </Chip>
        ))}
      </div>
      <label className="mt-4 block">
        <span className="t-label">데려온 날</span>
        <input type="date" value={since} max={todayKey()} onChange={(e) => setSince(e.target.value)} className="blank mt-1 w-full py-1.5 text-[17px]" />
      </label>
      <div className="mt-5 flex items-center justify-between">
        {plant ? (
          <button onClick={() => { onSave(null); setEditing(false) }} className="min-h-11 text-[14px] font-medium text-danger">
            등록 지우기
          </button>
        ) : (
          <button onClick={() => setEditing(false)} className="min-h-11 text-[14px] font-medium text-muted">
            나중에
          </button>
        )}
        <button
          disabled={!name.trim()}
          onClick={() => {
            onSave({ name: name.trim(), kind, since })
            setEditing(false)
          }}
          className="sketch min-h-12 px-6 text-[16px] font-bold text-on-primary disabled:opacity-30 [--sketch-fill:var(--app-primary)] [--sketch-line:var(--app-primary)]"
        >
          등록할래
        </button>
      </div>
    </section>
  )
}
