// 운영자 화면 — 02.gt_운영자대시보드 "운영자 핵심 질문" 순서대로 구성
//   지금 할 일(검수·신고·위기) / 참여 / 활동 / 효과 / 변화(GT-C01~04) / 나눔 / 동의 / 설정
// 서버 있음: 이메일 매직링크 로그인 + operators 표에 있어야 봄. 집계는 data/admin.ts 의 summarize (전체 행 → 숫자)
// 서버 없음: 이 기기 기록을 같은 모양으로 바꿔(localData) 같은 집계로 시연. 검수·설정은 숨김
// 개인 식별 최소화: 위기 알림은 참여자 번호만, 닉네임은 안 보임. 편지·글 내용은 검수 대기열에서만
// TODO(개발): 프로그램·워크숍별 필터, 1000행 넘으면 서버 집계로
import { useCallback, useEffect, useMemo, useState } from 'react'
import BrandIcon from '../components/BrandIcon'
import Button from '../components/Button'
import Card from '../components/Card'
import PageHeader from '../components/PageHeader'
import AdminSettings from '../components/admin/AdminSettings'
import { CATEGORY_META, WEEKLY_ITEMS } from '../data/mockData'
import { EMOTIONS } from '../data/emotions'
import { ackAlert, hidePost, loadAll, localData, moderateLetter, resolveReport, SKIP_KINDS, summarize, type AdminData } from '../data/admin'
import { isCloud, isOperator, sessionPromiseReset, supabase } from '../lib/supabase'

function Section({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-[18px] font-bold leading-snug">{q}</h2>
      {children}
    </Card>
  )
}

function Bar({ value, max, tone = 'bg-primary' }: { value: number; max: number; tone?: string }) {
  return (
    <div className="sketch sketch-alt h-3.5 flex-1 overflow-hidden [--sketch-w:1.5px]">
      <div className={`h-full ${tone}`} style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
    </div>
  )
}

/** 30일 일별 막대 (세로) */
function Columns({ label, values, tone }: { label: string; values: number[]; tone: string }) {
  const max = Math.max(1, ...values)
  return (
    <div>
      <div className="t-meta flex justify-between">
        <span>{label}</span>
        <span>오늘 {values[values.length - 1] ?? 0} · 최대 {max}</span>
      </div>
      <div className="mt-1 flex h-12 items-end gap-[2px] border-b-2 border-line">
        {values.map((v, i) => (
          <div key={i} className={`flex-1 ${tone}`} style={{ height: `${(v / max) * 100}%`, minHeight: v ? 2 : 0 }} />
        ))}
      </div>
    </div>
  )
}

function Stats({ items }: { items: { v: string | number; l: string }[] }) {
  return (
    <div className={`grid gap-2 text-center ${items.length === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>
      {items.map((s) => (
        <div key={s.l} className="py-1">
          <div className="text-[24px] font-bold leading-none tabular-nums">{s.v}</div>
          <div className="t-desc">{s.l}</div>
        </div>
      ))}
    </div>
  )
}

const signed = (n: number | null) => (n === null ? '–' : `${n > 0 ? '+' : ''}${n.toFixed(1)}`)
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–')
const when = (iso: string) => new Date(iso).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
const Row = ({ children }: { children: React.ReactNode }) => (
  <li className="flex items-center justify-between gap-2 border-b-2 border-dashed border-line py-2 text-[15px]">{children}</li>
)

type Auth = 'checking' | 'signedOut' | 'notOperator' | 'ok'

export default function Admin() {
  const cloud = isCloud()
  const [auth, setAuth] = useState<Auth>(cloud ? 'checking' : 'ok')
  const [email, setEmail] = useState('')
  const [myEmail, setMyEmail] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [data, setData] = useState<AdminData | null>(() => (cloud ? null : localData()))
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [showSettings, setShowSettings] = useState(false)

  // 로그인 상태 확인 (매직링크로 돌아오면 SIGNED_IN 이벤트로 다시 확인)
  useEffect(() => {
    if (!supabase) return
    const sb = supabase
    const check = async () => {
      const { data: s } = await sb.auth.getSession()
      const u = s.session?.user
      if (!u || u.is_anonymous) {
        setMyEmail(null)
        setAuth('signedOut')
        return
      }
      setMyEmail(u.email ?? null)
      setAuth((await isOperator()) ? 'ok' : 'notOperator')
    }
    void check()
    // 콜백 안에서 바로 supabase 를 부르면 잠김 → 한 틱 미룸
    const { data: sub } = sb.auth.onAuthStateChange(() => {
      window.setTimeout(() => void check(), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const load = useCallback(async () => {
    if (!cloud) {
      setData(localData())
      return
    }
    setLoading(true)
    try {
      setData(await loadAll())
      setErr(null)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [cloud])

  // 로그인되면 한 번 읽기 (새로고침은 load)
  useEffect(() => {
    if (!cloud || auth !== 'ok') return
    let alive = true
    loadAll().then(
      (d) => {
        if (!alive) return
        setData(d)
        setErr(null)
      },
      (e: Error) => alive && setErr(e.message),
    )
    return () => {
      alive = false
    }
  }, [cloud, auth])

  const act = async (f: () => Promise<unknown>) => {
    setBusy(true)
    try {
      await f()
      await load()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const sendLink = async () => {
    if (!supabase) return
    setErr(null)
    // 익명(참여자) 세션 위에 로그인하면 섞일 수 있으니 먼저 끊고 보냄
    await supabase.auth.signOut()
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${location.origin}/admin` } })
    if (error) setErr(error.message)
    else setSent(true)
  }

  const signOut = async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    sessionPromiseReset()
    setData(null)
    setSent(false)
    setAuth('signedOut')
  }

  const s = useMemo(() => (data ? summarize(data) : null), [data])

  // ---------- 로그인 ----------
  if (cloud && auth !== 'ok') {
    return (
      <div>
        <PageHeader title="운영자 화면" back />
        <div className="flex flex-col gap-5 px-5 pb-8">
          {auth === 'checking' && <p className="t-desc">로그인 확인 중…</p>}
          {auth === 'signedOut' && (
            <Card className="flex flex-col gap-3">
              <h2 className="t-q">운영자 로그인</h2>
              <p className="t-desc">운영자 로그인은 참여자용 폰이 아닌 기기에서. 이 기기의 익명 참여 세션은 끊김</p>
              {sent ? (
                <p className="t-body">메일함의 링크를 눌러줘. ({email.trim()})</p>
              ) : (
                <>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="운영자 이메일"
                    autoComplete="email"
                    className="blank w-full py-1.5 text-[17px]"
                  />
                  <Button full disabled={!/.+@.+\..+/.test(email.trim())} onClick={() => void sendLink()}>
                    로그인 링크 받기
                  </Button>
                </>
              )}
              {err && <p className="t-desc text-danger">오류: {err}</p>}
            </Card>
          )}
          {auth === 'notOperator' && (
            <Card className="flex flex-col gap-3">
              <h2 className="t-q">운영자 등록이 필요해</h2>
              <p className="t-body">
                Supabase SQL Editor 에서 <code className="break-all">select grant_operator('{myEmail ?? '이메일'}');</code> 실행 후 새로고침
              </p>
              <Button variant="ink" onClick={() => void signOut()}>
                로그아웃
              </Button>
            </Card>
          )}
        </div>
      </div>
    )
  }

  // ---------- 대시보드 ----------
  const letterById = new Map(data?.letters.map((l) => [l.id, l]) ?? [])
  const postById = new Map(data?.posts.map((p) => [p.id, p]) ?? [])
  const codeOf = new Map(data?.profiles.map((p) => [p.user_id, p.participant_code]) ?? [])
  const pending = data?.letters.filter((l) => l.status === 'pending') ?? []
  const todo = pending.length + (data?.reports.length ?? 0) + (data?.alerts.length ?? 0)
  const maxCount = s ? Math.max(1, ...s.perMission.map((p) => p.count)) : 1

  return (
    <div>
      <PageHeader title="운영자 화면" back sub={cloud ? '그린테라피 측정체계 기준, 전체 참여자' : '그린테라피 측정체계 기준, 이 기기 기록만'} />
      <div className="flex flex-col gap-5 px-5 pb-8">
        <div className="flex items-center justify-between gap-2">
          <p className="t-desc min-w-0">{cloud ? `${myEmail ?? ''} 로그인` : '서버가 연결되지 않아 이 기기 기록만 보여줌'}</p>
          <div className="flex shrink-0 gap-3">
            <button type="button" className="t-desc underline" disabled={loading} onClick={() => void load()}>
              {loading ? '불러오는 중…' : '새로고침'}
            </button>
            {cloud && (
              <button type="button" className="t-desc underline" onClick={() => void signOut()}>
                로그아웃
              </button>
            )}
          </div>
        </div>
        {err && <p className="t-desc text-danger">오류: {err}</p>}
        {!data && !err && <p className="t-desc">불러오는 중…</p>}

        {cloud && data && (
          <Card className={`flex flex-col gap-3 ${todo ? '[--sketch-line:var(--app-danger,#c0392b)]' : ''}`}>
            <h2 className="text-[18px] font-bold leading-snug">
              지금 할 일 {todo > 0 ? <span className="text-danger">{todo}건</span> : <span className="t-desc">없음</span>}
            </h2>

            {pending.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="t-section">검수 대기 편지 {pending.length}</h3>
                {pending.map((l) => (
                  <div key={l.id} className="border-b-2 border-dashed border-line pb-2">
                    <p className="t-body whitespace-pre-wrap">{l.text}</p>
                    <p className="t-meta">
                      걸린 말: {l.flagged_by ?? '–'} · {when(l.created_at)}
                    </p>
                    <div className="mt-1 flex gap-2">
                      <Button className="min-h-10 py-1.5" disabled={busy} onClick={() => void act(() => moderateLetter(l.id, 'approved'))}>
                        보내기
                      </Button>
                      <Button variant="ink" className="min-h-10 py-1.5" disabled={busy} onClick={() => void act(() => moderateLetter(l.id, 'rejected'))}>
                        막기
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {data.reports.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="t-section">신고 {data.reports.length}</h3>
                {data.reports.map((r) => {
                  const text = r.target_type === 'letter' ? letterById.get(r.target_id)?.text : postById.get(r.target_id)?.text
                  const hidden = r.target_type === 'post' ? postById.get(r.target_id)?.status === 'hidden' : letterById.get(r.target_id)?.status === 'rejected'
                  return (
                    <div key={r.id} className="border-b-2 border-dashed border-line pb-2">
                      <p className="t-meta">
                        {r.target_type === 'letter' ? '편지' : '커뮤니티 글'} · {when(r.created_at)}
                        {r.reason ? ` · 사유: ${r.reason}` : ''}
                        {hidden ? ' · 이미 막힘' : ''}
                      </p>
                      <p className="t-body whitespace-pre-wrap">{text ?? '(본문 못 찾음: 시드 편지이거나 지워짐)'}</p>
                      <div className="mt-1 flex gap-2">
                        {text !== undefined && !hidden && (
                          // 숨기기·막기는 신고도 같이 처리됨으로
                          <Button
                            className="min-h-10 py-1.5"
                            disabled={busy}
                            onClick={() =>
                              void act(async () => {
                                if (r.target_type === 'post') await hidePost(r.target_id)
                                else await moderateLetter(r.target_id, 'rejected')
                                await resolveReport(r.id)
                              })
                            }
                          >
                            {r.target_type === 'post' ? '숨기기' : '막기'}
                          </Button>
                        )}
                        <Button variant="ink" className="min-h-10 py-1.5" disabled={busy} onClick={() => void act(() => resolveReport(r.id))}>
                          처리됨
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {data.alerts.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="t-section">위기 알림 {data.alerts.length}</h3>
                <p className="t-desc">앱이 109 안내를 띄운 순간. 글 내용은 저장 안 됨</p>
                <ul className="flex flex-col">
                  {data.alerts.map((a) => (
                    <Row key={a.id}>
                      <span className="tabular-nums">
                        {when(a.at)} · 참여자 번호 <b>{(a.user_id && codeOf.get(a.user_id)) || '없음'}</b>
                      </span>
                      <button type="button" className="t-desc shrink-0 underline" disabled={busy} onClick={() => void act(() => ackAlert(a.id))}>
                        확인함
                      </button>
                    </Row>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        )}

        {s && (
          <>
            <Section q="참여: 얼마나 들어오나?">
              <Stats
                items={[
                  { v: s.signups.total, l: '가입' },
                  { v: s.signups.participants, l: '참여자' },
                  { v: s.signups.others, l: '비참여자' },
                ]}
              />
              <Stats
                items={[
                  { v: s.activeToday, l: '오늘 활성' },
                  { v: s.active7, l: '최근 7일 활성' },
                  { v: pct(s.bothDays, s.checkInDays), l: '체크인 날 미션까지' },
                ]}
              />
              <ul className="flex flex-col">
                {s.retention.map((r) => (
                  <li key={r.n} className="flex items-center gap-3 py-1 text-[15px]">
                    <span className="w-14 shrink-0">D+{r.n}</span>
                    <Bar value={r.back} max={r.eligible} tone="bg-sun" />
                    <span className="w-24 shrink-0 text-right text-muted tabular-nums">
                      {pct(r.back, r.eligible)} ({r.back}/{r.eligible})
                    </span>
                  </li>
                ))}
              </ul>
              <p className="t-desc">재방문율 = 가입일 + N 일째 앱을 연 사람 / 그 날이 지난 가입자</p>
              <div className="flex flex-col gap-3">
                <Columns label="일별 활성 (30일)" values={s.daily.map((d) => d.active_users)} tone="bg-primary" />
                <Columns label="일별 체크인" values={s.daily.map((d) => d.check_ins)} tone="bg-sun" />
                <Columns label="일별 미션" values={s.daily.map((d) => d.missions)} tone="bg-primary" />
              </div>
            </Section>

            <Section q="활동: 어떤 미션을 하고 어디서 건너뛰나?">
              <p className="t-desc">
                완료 {s.totalLogs}회 {s.autoLogs > 0 && `(자동 완료 ${s.autoLogs}: 타이머 끝나고 안 돌아와 앱이 적은 것)`} · 의미 평균{' '}
                <b>{s.meaningAvg?.toFixed(1) ?? '–'}</b> · 마음 평균 <b>{s.okayAvg?.toFixed(1) ?? '–'}</b>
              </p>
              <ul className="flex flex-col gap-2.5">
                {s.perMission.map(({ m, count }) => (
                  <li key={m.id} className="flex items-center gap-2 text-[15px]">
                    <span className="flex w-6 shrink-0 justify-center">
                      <BrandIcon name={CATEGORY_META[m.category].icon} className="h-4 max-w-full bg-text" />
                    </span>
                    <span className="w-28 shrink-0 truncate">{m.title}</span>
                    <Bar value={count} max={maxCount} />
                    <span className="w-12 shrink-0 text-right text-muted tabular-nums">{count}</span>
                  </li>
                ))}
              </ul>
              <p className="t-desc">
                건너뛰기만으로 선호가 낮다고 보지 않음. 둘러보기(그 사람 첫날 또는 15분 안에 몰아서)인지, 추천 칸에서 들어왔는지 같이 보고 선호는 의미도로
              </p>
              <ul className="flex flex-col">
                {s.perMission
                  .filter((r) => r.count > 0)
                  .map((r) => (
                    <li key={r.m.id} className="border-b-2 border-dashed border-line py-2">
                      <span className="t-label block truncate">
                        {r.m.title}{' '}
                        <span className="t-meta">
                          의미 {r.meaning?.toFixed(1) ?? '–'} · 마음 {r.okay?.toFixed(1) ?? '–'}
                        </span>
                      </span>
                      <span className="t-meta block">
                        완료 {r.count} · 자동 {r.auto} · 추천 칸에서 {pct(r.fromRecommend, r.count)}
                      </span>
                      <span className="t-meta block">
                        건너뜀: {SKIP_KINDS.map((k) => `${k.label} ${r.skips[k.key]}`).join(' · ')}
                        {r.skips.timer > 0 && ` (타이머 중 둘러보기 ${r.browse})`}
                      </span>
                    </li>
                  ))}
                {s.totalLogs === 0 && <li className="t-desc">아직 기록 없음</li>}
              </ul>
              <h3 className="t-section">5단계 경험 중 어디까지</h3>
              <ul className="flex flex-col gap-2">
                {s.steps.map(({ st, n }) => (
                  <li key={st} className="flex items-center gap-3 text-[15px]">
                    <span className="w-20 shrink-0">{st}</span>
                    <Bar value={n} max={s.totalLogs} />
                    <span className="w-16 shrink-0 text-right text-muted tabular-nums">
                      {n}/{s.totalLogs}
                    </span>
                  </li>
                ))}
              </ul>
            </Section>

            <Section q="효과: 미션 전후로 날씨가 바뀌나?">
              <p className="t-desc">전·후 날씨가 둘 다 있는 기록만 (자동 완료·날씨 미동의 제외). 1~5 차이 평균</p>
              <ul className="flex flex-col">
                <Row>
                  <b>전체</b>
                  <span className="tabular-nums">
                    <b className={(s.overall.v ?? 0) > 0 ? 'text-primary' : ''}>{signed(s.overall.v)}</b> <span className="t-meta">n={s.overall.n}</span>
                  </span>
                </Row>
                {s.categories.map((c) => (
                  <Row key={c.c}>
                    <span>{c.c}</span>
                    <span className="tabular-nums">
                      {signed(c.v)} <span className="t-meta">n={c.n}</span>
                    </span>
                  </Row>
                ))}
                {s.perMission
                  .filter((p) => p.delta.n > 0)
                  .sort((a, b) => (b.delta.v ?? 0) - (a.delta.v ?? 0))
                  .map((p) => (
                    <Row key={p.m.id}>
                      <span className="t-desc min-w-0 truncate">· {p.m.title}</span>
                      <span className="t-meta shrink-0">
                        {signed(p.delta.v)} n={p.delta.n}
                      </span>
                    </Row>
                  ))}
              </ul>
              <h3 className="t-section">체크인 날씨 분포</h3>
              <ul className="flex flex-col gap-2">
                {EMOTIONS.map((e, i) => (
                  <li key={e.value} className="flex items-center gap-3 text-[15px]">
                    <span className="w-12 shrink-0">{e.weather}</span>
                    <Bar value={s.weather[i]} max={Math.max(1, ...s.weather)} tone="bg-sun" />
                    <span className="w-12 shrink-0 text-right text-muted tabular-nums">{s.weather[i]}</span>
                  </li>
                ))}
              </ul>
            </Section>

            <Section q="변화: 마음 키 재기 (GT-C01~04)">
              <p className="t-desc">
                두 번 이상 잰 사람만, 사람별 첫 응답 → 최근 응답. 응답한 사람 {s.reflectedPeople} · 비교 가능 {s.pairedPeople}
              </p>
              <ul className="flex flex-col">
                {WEEKLY_ITEMS.map((q) => {
                  const c = s.change(q.id)
                  return (
                    <Row key={q.id}>
                      <span>
                        <span className="t-meta">{q.id}</span> {q.area}
                      </span>
                      <span className="tabular-nums">
                        {c.first?.toFixed(1) ?? '–'} → {c.last?.toFixed(1) ?? '–'}{' '}
                        <b className={(c.diff ?? 0) > 0 ? 'text-primary' : ''}>({signed(c.diff)})</b> <span className="t-meta">n={c.n}</span>
                      </span>
                    </Row>
                  )
                })}
              </ul>
            </Section>

            <Section q="나눔: 마음을 건네고 받나? (GT-R01, R02 관련)">
              <Stats
                items={[
                  { v: s.letters.sent, l: '보낸 편지' },
                  { v: s.letters.deliveries, l: '배달' },
                  { v: pct(s.letters.replied, s.letters.deliveries), l: '답장률' },
                  { v: pct(s.letters.approved, s.letters.sent), l: '검수 통과' },
                ]}
              />
              <p className="t-desc">
                검수: 통과 {s.letters.approved} · 막힘 {s.letters.rejected} · 대기 {s.letters.pending} · 한 번 이상 배달된 편지 {s.letters.deliveredLetters}
              </p>
              {cloud && (
                <Stats
                  items={[
                    { v: s.posts.total, l: '커뮤니티 글' },
                    { v: s.posts.empathy, l: '공감' },
                    { v: s.posts.hidden, l: '숨긴 글' },
                  ]}
                />
              )}
              <p className="t-desc">편지·글 내용은 집계하지 않음. 개수만</p>
            </Section>

            <Section q="동의: 무엇을 나눠주나?">
              <ul className="flex flex-col gap-2">
                {s.consent.map((c) => (
                  <li key={c.key} className="flex items-center gap-3 text-[15px]">
                    <span className="w-24 shrink-0">{c.label}</span>
                    <Bar value={c.yes} max={s.signups.total} />
                    <span className="w-24 shrink-0 text-right text-muted tabular-nums">
                      {pct(c.yes, s.signups.total)} ({c.yes}/{s.signups.total})
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          </>
        )}

        {cloud && (
          <Card className="flex flex-col gap-3">
            <button type="button" className="flex items-center justify-between text-left" aria-expanded={showSettings} onClick={() => setShowSettings((v) => !v)}>
              <h2 className="text-[18px] font-bold leading-snug">설정: 워크숍 코드·금칙어</h2>
              <span className="t-desc">{showSettings ? '접기' : '펼치기'}</span>
            </button>
            {showSettings && <AdminSettings />}
          </Card>
        )}
      </div>
    </div>
  )
}
