// 운영자 화면: 그린테라피 "운영자 핵심 질문"(02 엑셀) 중 앱 데이터로 답할 수 있는 것부터
// TODO(디자인): 대시보드 레이아웃, 차트 (현재는 막대 div)
// TODO(개발): 백엔드 연결 후 실제 동의 참여자 집계로 교체(demoParticipants 삭제), 운영자 권한 확인,
//            프로그램·대상별 비교, 사전·사후 현장 설문 데이터 연결
import type { ReactNode } from 'react'
import Card from '../components/Card'
import PageHeader from '../components/PageHeader'
import { demoParticipants } from '../data/demoParticipants'
import { operatorSummary, type ParticipantData } from '../data/insights'
import { typeInfo } from '../data/mockData'
import { getUser, listCheckIns, listMissionLogs, listReflections } from '../data/store'

const fmt = (n: number | null, digits = 1) => (n === null ? '-' : n.toFixed(digits))
const signed = (n: number | null) => (n === null ? '-' : `${n > 0 ? '+' : ''}${n.toFixed(1)}`)
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

function Bar({ value, max, label, right }: { value: number; max: number; label: ReactNode; right: ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-28 shrink-0 truncate">{label}</span>
      <span className="h-3 flex-1 overflow-hidden rounded-pill bg-primary-soft">
        <span className="block h-full rounded-pill bg-primary" style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
      </span>
      <span className="w-16 shrink-0 text-right text-xs text-muted">{right}</span>
    </div>
  )
}

function Question({ q, children }: { q: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-3">
      <div className="text-sm font-semibold text-primary">Q. {q}</div>
      {children}
    </Card>
  )
}

export default function Admin() {
  const user = getUser()
  const people: ParticipantData[] = demoParticipants()
  if (user?.shareConsent) {
    people.push({ id: 'me', user, checkIns: listCheckIns(), logs: listMissionLogs(), reflections: listReflections() })
  }
  const s = operatorSummary(people)
  const maxCount = Math.max(...s.missionRows.map((r) => r.count), 1)

  return (
    <div>
      <PageHeader title="운영자 화면" back />
      <div className="flex flex-col gap-3 p-4 pb-10">
        <div className="rounded-card bg-accent p-3 text-sm">
          시연용 예시 참여자 24명{user?.shareConsent ? ' + 이 기기(동의함)' : ''} 기준. 백엔드 연결 후 실제 동의 참여자로 바뀌어요.
        </div>

        <Card className="grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="text-2xl font-bold">{s.participants}</div>
            <div className="text-xs text-muted">동의 참여자</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{s.active7}</div>
            <div className="text-xs text-muted">최근 7일 활동</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{s.totalLogs}</div>
            <div className="text-xs text-muted">완료한 활동</div>
          </div>
        </Card>

        <Question q="어떤 활동의 참여가 높고, 무엇이 의미 있었나?">
          {s.missionRows.map((r) => (
            <Bar key={r.mission.id} value={r.count} max={maxCount} label={r.mission.title} right={`${r.count}회 · 의미 ${fmt(r.meaning)}`} />
          ))}
        </Question>

        <Question q="어떤 활동 경험과 마음 변화가 연결되는가?">
          <p className="text-xs text-muted">활동 유형별 활동 전 → 후 편안함 평균 변화 (5점 척도)</p>
          {s.typeStats.map((t) => (
            <Bar key={t.type} value={Math.max(t.calmChange ?? 0, 0)} max={2} label={typeInfo(t.type).label} right={signed(t.calmChange)} />
          ))}
        </Question>

        <Question q="감정체크인이 이후 참여로 이어지는가?">
          <div className="text-sm">
            체크인한 날 {s.checkInDays}일 중 <b>{s.followedDays}일({pct(s.followedDays, s.checkInDays)}%)</b>은 같은 날 활동까지
            이어졌어요.
          </div>
        </Question>

        <Question q="워크숍 이후 경험이 일상으로 이어졌는가?">
          <p className="text-xs text-muted">시작 후 주차별로 체크인·활동을 한 참여자 비율</p>
          {s.retention.map((r) => (
            <Bar key={r.week} value={pct(r.active, r.eligible)} max={100} label={`${r.week}주차`} right={`${pct(r.active, r.eligible)}% (${r.active}/${r.eligible})`} />
          ))}
        </Question>

        <Question q="마음 돌아보기: 시작 → 2주 뒤 (공통 핵심성과 4영역)">
          <p className="text-xs text-muted">두 번 모두 응답한 {s.reflectionPairs}명 평균</p>
          {s.reflection.map((r) => (
            <div key={r.question.id} className="flex items-center justify-between text-sm">
              <span>
                {r.question.area} <span className="text-xs text-muted">{r.question.id}</span>
              </span>
              <span>
                {fmt(r.before)} → <b>{fmt(r.after)}</b>{' '}
                <span className="text-xs text-primary">({signed(r.before !== null && r.after !== null ? r.after - r.before : null)})</span>
              </span>
            </div>
          ))}
        </Question>

        <p className="text-xs text-muted">
          아직 답하지 못하는 질문: 대상별 효과, 프로그램 간 비교, 재참여·추천 (현장 사전·사후 설문과 운영 기록 연결 필요)
        </p>
      </div>
    </div>
  )
}
