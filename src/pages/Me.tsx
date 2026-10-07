// TODO(디자인): 설정 화면 레이아웃, 동의 안내 문구 다듬기
// TODO(개발): 동의 철회 시 서버 데이터 처리, 닉네임 변경, 계정 연결
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import Card from '../components/Card'
import Chip from '../components/Chip'
import PageHeader from '../components/PageHeader'
import { getProgram } from '../data/gtContent'
import { ACTIVITY_TYPES } from '../data/mockData'
import { getReflection, getUser, resetAll, saveUser } from '../data/store'
import type { ActivityType, User } from '../data/types'

export default function Me() {
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(getUser)

  if (!user) return null

  const update = (next: User) => {
    saveUser(next)
    setUser(next)
  }

  const toggleType = (t: ActivityType) =>
    update({
      ...user,
      preferredTypes: user.preferredTypes.includes(t)
        ? user.preferredTypes.filter((x) => x !== t)
        : [...user.preferredTypes, t],
    })

  const reset = () => {
    if (!confirm('모든 기록과 식물이 지워져요. 초기화할까요?')) return
    resetAll()
    navigate('/onboarding', { replace: true })
  }

  const start = getReflection('start')
  const follow = getReflection('followup')

  return (
    <div>
      <PageHeader title="마이" />
      <div className="flex flex-col gap-4 p-4">
        <Card>
          <div className="text-lg font-bold">{user.nickname}</div>
          <div className="text-sm text-muted">{getProgram(user.programId)?.name ?? '프로그램 미선택'}</div>
          <div className="text-sm text-muted">워크숍 코드: {user.workshopCode || '없음'}</div>
        </Card>

        <Card className="flex flex-col gap-2">
          <div className="font-semibold">끌리는 활동</div>
          <div className="flex flex-wrap gap-2">
            {ACTIVITY_TYPES.map((a) => (
              <Chip key={a.type} on={user.preferredTypes.includes(a.type)} onClick={() => toggleType(a.type)}>
                {a.label}
              </Chip>
            ))}
          </div>
        </Card>

        <Link to={`/reflect?kind=${start ? 'followup' : 'start'}`}>
          <Card className="flex items-center justify-between">
            <span>
              <span className="block font-semibold">마음 돌아보기</span>
              <span className="text-sm text-muted">
                시작 {start ? '완료' : '미응답'} · 2주 뒤 {follow ? '완료' : '미응답'}
              </span>
            </span>
            <span className="text-primary">→</span>
          </Card>
        </Link>

        <Card>
          <label className="flex items-center justify-between gap-3">
            <span>
              <span className="block font-semibold">기록을 그린테라피와 나누기</span>
              <span className="text-sm text-muted">활동 참여·마음 변화 기록이 이름 없이 프로그램 개선에 쓰여요</span>
            </span>
            <input
              type="checkbox"
              checked={user.shareConsent}
              onChange={(e) => update({ ...user, shareConsent: e.target.checked })}
              className="size-6 shrink-0"
            />
          </label>
        </Card>

        <Link to="/admin" className="text-center text-sm text-muted underline">
          운영자 화면 (그린테라피용)
        </Link>

        <Button variant="ghost" full onClick={reset} className="text-danger">
          데이터 초기화
        </Button>
      </div>
    </div>
  )
}
