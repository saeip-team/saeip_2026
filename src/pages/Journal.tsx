// 활동·감정 기록 모아보기 + "나에게 잘 맞았던 활동" (워크시트: 개인별 적합한 돌봄 방식 발견)
// TODO(디자인): 달력·그래프 등 변화 시각화, 실제 식물 성장 타임라인(워크시트 Should, 추후)
// TODO(개발): 기간 필터, 기록 수정·삭제
import BrandIcon from '../components/BrandIcon'
import Card from '../components/Card'
import PageHeader from '../components/PageHeader'
import { calmEmoji, needLabel } from '../data/emotions'
import { bestType, typeStats } from '../data/insights'
import { typeInfo } from '../data/mockData'
import { getMission, listCheckIns, listMissionLogs, todayKey } from '../data/store'

type Entry = { kind: 'checkin' | 'mission'; at: string; text: string }

const signed = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(1)}`

export default function Journal() {
  const logs = listMissionLogs()
  const stats = typeStats(logs)
  const best = bestType(stats)

  const entries: Entry[] = [
    ...listCheckIns().map((c) => ({
      kind: 'checkin' as const,
      at: c.createdAt,
      text: `${calmEmoji(c.calm)} ${[...c.feelings, needLabel(c.need)].join(' · ')}${c.memo ? ` · ${c.memo}` : ''}`,
    })),
    ...logs.map((l) => ({
      kind: 'mission' as const,
      at: l.completedAt,
      text: `${getMission(l.missionId)?.title ?? '미션'} · ${calmEmoji(l.calmBefore)} → ${calmEmoji(l.calmAfter)} · 의미 ${l.meaning}/5${
        l.memo ? ` · ${l.memo}` : ''
      }`,
    })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))

  // 날짜별 묶기 (최신 날짜 먼저)
  const byDate = new Map<string, Entry[]>()
  for (const e of entries) {
    const key = todayKey(new Date(e.at))
    byDate.set(key, [...(byDate.get(key) ?? []), e])
  }

  return (
    <div>
      <PageHeader title="기록" />
      <div className="flex flex-col gap-4 p-4">
        <Card className="flex flex-col gap-3">
          <div className="font-semibold">나에게 잘 맞는 돌봄</div>
          {best ? (
            <div className="flex items-center gap-3 rounded-card bg-primary-soft p-3">
              <BrandIcon src={typeInfo(best.type).icon} className="size-10 bg-primary" />
              <div className="text-sm">
                <b className="text-primary">"{typeInfo(best.type).label}"</b> 활동을 했을 때 마음이 가장 편안해지고 의미 있었어요.
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted">활동 기록이 조금 더 쌓이면 나에게 잘 맞는 돌봄을 찾아드려요.</p>
          )}
          <div className="grid grid-cols-4 gap-2 text-center">
            {stats.map((s) => (
              <div key={s.type} className="rounded-card border border-line p-2">
                <div className="text-xs text-muted">{typeInfo(s.type).label}</div>
                <div className="text-lg font-bold">{s.count}</div>
                <div className="text-[11px] text-muted">
                  편안함 {s.calmChange === null ? '-' : signed(s.calmChange)}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {byDate.size === 0 && <p className="text-center text-muted">아직 기록이 없어요.</p>}
        {[...byDate].map(([date, list]) => (
          <section key={date} className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-muted">{date}</h2>
            {list.map((e, i) => (
              <Card key={i} className="text-sm">
                <span className="mr-2 text-xs text-muted">{e.kind === 'checkin' ? '상태' : '활동'}</span>
                {e.text}
              </Card>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
