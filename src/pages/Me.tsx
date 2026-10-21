// 나: 자란 길 · 그동안 한 돌봄 · 내 식물 등록 · 끌리는 활동 · 글씨 크게 · 그린테라피와 기록 나누기
// TODO(개발): 동의 철회 시 서버 데이터 처리, 닉네임 변경, 계정 연결
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import CheckBox from '../components/CheckBox'
import Chip from '../components/Chip'
import PageHeader from '../components/PageHeader'
import Speech from '../components/Speech'
import PlantCharacter from '../components/PlantCharacter'
import { type PatLine, patLine, rubLine } from '../data/voice'
import PictureBox, { Caption } from '../components/diary/PictureBox'
import { ACTIVITIES, CATEGORY_META, PLANT_KINDS } from '../data/mockData'
import { STAGE_ICON, STAGE_THRESHOLDS } from '../data/plant'
import Sticker from '../components/Sticker'
import { currentMood, getMission, getPlant, getUser, listMissionLogs, resetAll, saveUser, todayKey, usedDays } from '../data/store'
import type { Activity, MyPlant, PlantKind, User } from '../data/types'
import KakaoShareButton from '../components/KakaoShareButton'
import { appUrl } from '../lib/share'

export default function Me() {
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(getUser)
  const [pat, setPat] = useState<PatLine | null>(null)
  const plant = getPlant()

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
  const logs = listMissionLogs()
  const savePlant = (p: MyPlant | null) => update({ ...user, plant: p, hasPlant: !!p })

  return (
    <div>
      <PageHeader title="나" />
      <div className="flex flex-col gap-8 px-5 pb-8">
        {/* 그림 칸: 나와 내 새 잎 (그림일기 첫 장의 자기소개처럼) */}
        <div>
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
            <p className="mt-3 text-[28px] font-bold leading-tight">{user.nickname}</p>
            {user.workshopCode && <p className="text-[18px] text-muted">{user.workshopCode}</p>}
          </PictureBox>
          <Caption>
            새 잎이랑 <span className="font-bold text-primary">D+{dday}</span>
          </Caption>
        </div>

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
                  <span className={`text-[16px] ${i === idx ? 'underline underline-offset-4' : 'text-muted'}`}>{t.stage}</span>
                </li>
              )
            })}
          </ol>
          <p className="mt-6 text-[20px] text-muted">그동안 한 미션</p>
          {logs.length === 0 ? (
            <p className="mt-1 text-[19px]">미션 하나 할 때마다 여기 스티커 하나씩 붙여줄게.</p>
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
          <h2 className="text-[24px] font-bold">요즘 끌리는 건</h2>
          <div className="mt-1 flex flex-wrap gap-x-1">
            {ACTIVITIES.map((a) => (
              <Chip key={a} selected={user.preferredActivities.includes(a)} onClick={() => toggleActivity(a)}>
                {a}
              </Chip>
            ))}
          </div>
        </section>

        <CheckBox checked={user.largeText} onChange={(v) => update({ ...user, largeText: v })}>
          <span className="block text-[22px] font-bold">글씨 크게</span>
        </CheckBox>

        <CheckBox checked={user.shareConsent} onChange={(v) => update({ ...user, shareConsent: v })}>
          <span className="block text-[22px] font-bold">그린테라피랑 날씨랑 점수만 공유하기</span>
          <span className="text-[18px] text-muted">(일기 글, 그림, 사진 제외)</span>
        </CheckBox>

        <div className="mt-4 flex flex-col items-center gap-3 text-[18px]">
          <Link to="/admin" className="text-muted underline underline-offset-4">
            운영자 화면 (그린테라피용)
          </Link>
          <button onClick={reset} className="min-h-11 text-danger">
            기록 전부 지우기
          </button>
          <BrandIcon name="logotype" className="mt-4 h-10 bg-cloud" label="Green Therapy" />
        </div>
      </div>
    </div>
  )
}

const KIND_ICON = { 다육: 'seed', 허브: 'sprout', 관엽: 'tree', 꽃: 'flower', 모르겠어: 'sprout' } as const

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
        <p className="text-[20px] text-muted">내 식물</p>
        <div className="mt-2 flex items-center gap-4">
          <BrandIcon name={KIND_ICON[plant.kind]} className="h-12 max-w-16 bg-primary" />
          <div className="flex-1">
            <p className="text-[24px] leading-tight">{plant.name}</p>
            <p className="text-[18px] text-muted">
              {plant.kind === '모르겠어' ? '' : `${plant.kind}, `}D+{together}
            </p>
          </div>
          <button onClick={() => setEditing(true)} className="min-h-11 text-[18px] text-muted underline underline-offset-4">
            수정
          </button>
        </div>
      </section>
    )
  }

  if (!editing) {
    return (
      <section>
        <p className="text-[20px] text-muted">내 식물</p>
        <button onClick={() => setEditing(true)} className="sketch mt-2 flex w-full items-center gap-3 px-4 py-3 text-left">
          <BrandIcon name="seed" className="h-9 bg-cloud" />
          <span className="flex-1 text-[21px]">워크숍에서 데려온 식물 등록하기</span>
        </button>
      </section>
    )
  }

  return (
    <section className="sketch sketch-alt px-4 py-4">
      <label className="block">
        <span className="text-[19px] text-muted">이름</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 초록이" maxLength={10} className="blank mt-1 w-full py-1 text-[24px]" />
      </label>
      <p className="mt-4 text-[19px] text-muted">어떤 식물이야?</p>
      <div className="flex flex-wrap gap-x-1">
        {PLANT_KINDS.map((k) => (
          <Chip key={k} selected={kind === k} onClick={() => setKind(k)}>
            {k}
          </Chip>
        ))}
      </div>
      <label className="mt-4 block">
        <span className="text-[19px] text-muted">데려온 날</span>
        <input type="date" value={since} max={todayKey()} onChange={(e) => setSince(e.target.value)} className="blank mt-1 w-full py-1 text-[22px]" />
      </label>
      <div className="mt-5 flex items-center justify-between">
        {plant ? (
          <button onClick={() => { onSave(null); setEditing(false) }} className="min-h-11 text-[18px] text-danger">
            등록 지우기
          </button>
        ) : (
          <button onClick={() => setEditing(false)} className="min-h-11 text-[18px] text-muted">
            나중에
          </button>
        )}
        <button
          disabled={!name.trim()}
          onClick={() => {
            onSave({ name: name.trim(), kind, since })
            setEditing(false)
          }}
          className="sketch min-h-12 px-6 text-[21px] text-on-primary disabled:opacity-30 [--sketch-fill:var(--app-primary)] [--sketch-line:var(--app-primary)]"
        >
          등록할래
        </button>
      </div>
    </section>
  )
}
