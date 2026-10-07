// TODO(디자인): 환영 일러스트, 단계별(닉네임 → 프로그램 → 선호 활동 → 동의) 나눠진 화면 구성
// TODO(개발): 워크숍 코드로 프로그램 자동 연결(현재는 직접 선택), 실제 로그인/계정 연결
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import Chip from '../components/Chip'
import { PROGRAMS } from '../data/gtContent'
import { ACTIVITY_TYPES } from '../data/mockData'
import { getUser, saveUser } from '../data/store'
import type { ActivityType } from '../data/types'

export default function Onboarding() {
  const navigate = useNavigate()
  const [nickname, setNickname] = useState('')
  const [programId, setProgramId] = useState('')
  const [types, setTypes] = useState<ActivityType[]>([])
  const [workshopCode, setWorkshopCode] = useState('')
  const [consent, setConsent] = useState(false)

  if (getUser()) return <Navigate to="/" replace />

  const toggle = (t: ActivityType) =>
    setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))

  const submit = () => {
    saveUser({
      nickname: nickname.trim(),
      preferredTypes: types,
      programId: programId || null,
      workshopCode: workshopCode.trim(),
      shareConsent: consent,
      createdAt: new Date().toISOString(),
    })
    navigate('/reflect?kind=start', { replace: true })
  }

  return (
    <div className="flex flex-col gap-6 p-4 pb-10">
      <div className="flex flex-col items-center gap-2 pt-6 text-center">
        <img src="/brand/symbol.png" alt="Green Therapy" className="size-20" />
        <h1 className="text-xl font-bold">새 잎에 오신 걸 환영해요</h1>
        <p className="text-sm text-muted">워크숍에서 시작한 마음돌봄을 일상에서 이어가요</p>
      </div>

      <label className="flex flex-col gap-2">
        <span className="font-semibold">닉네임</span>
        <input
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="커뮤니티에 보일 이름"
          maxLength={12}
          className="rounded-button border border-line bg-surface px-3 py-3"
        />
      </label>

      <label className="flex flex-col gap-2">
        <span className="font-semibold">참여한 그린테라피 프로그램</span>
        <select
          value={programId}
          onChange={(e) => setProgramId(e.target.value)}
          className="rounded-button border border-line bg-surface px-3 py-3"
        >
          <option value="">잘 모르겠어요</option>
          {PROGRAMS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.category}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-col gap-2">
        <span className="font-semibold">어떤 활동이 끌리세요? (여러 개 선택)</span>
        <div className="grid grid-cols-2 gap-2">
          {ACTIVITY_TYPES.map((a) => (
            <Chip key={a.type} on={types.includes(a.type)} onClick={() => toggle(a.type)} className="rounded-card text-left">
              <span className="block font-semibold">{a.label}</span>
              <span className={`block text-xs ${types.includes(a.type) ? 'opacity-80' : 'text-muted'}`}>{a.desc}</span>
            </Chip>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-2">
        <span className="font-semibold">워크숍 코드 (선택)</span>
        <input
          value={workshopCode}
          onChange={(e) => setWorkshopCode(e.target.value)}
          placeholder="예: GT-2026-10"
          className="rounded-button border border-line bg-surface px-3 py-3"
        />
      </label>

      <label className="flex items-start gap-3 rounded-card border border-line bg-surface p-3">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-5 shrink-0" />
        <span className="text-sm">
          <span className="block font-semibold">기록을 그린테라피와 나눌게요 (선택)</span>
          <span className="text-muted">
            활동 참여와 마음 변화 기록이 이름 없이 프로그램 개선에 쓰여요. 마이에서 언제든 바꿀 수 있어요.
          </span>
        </span>
      </label>

      <Button full disabled={!nickname.trim()} onClick={submit}>
        시작하기
      </Button>
    </div>
  )
}
