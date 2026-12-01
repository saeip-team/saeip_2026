// 미션 가이드: "해볼게요" 누른 뒤 한 장면씩 넘기며 진행
//   (활동 전 날씨) → 미션별 장면(숨 고르기·타이머·할 일) → 돌아보기 → 표현하기 → 지금 날씨 → 의미도·마음(1~5) → 마무리
//   마무리(설문: "끝났는지, 다음에 뭘 하는지 모르겠다"): 오늘 한 것 · 새 잎 자란 정도 · 일상에서 이어가기 · (편지·카톡 권유) · 홈으로
// 장면 위 라벨은 그린테라피 5단계 이름. 실제로 거친 단계는 MissionLog.steps 로 저장(운영자 "단계별 참여")
// 앱을 나갔다 와도 같은 장면에서 이어짐(store.saveGuideProgress). 언제든 그만둘 수 있고 벌점 없음
// TODO(개발): 사진·그림 원본 업로드(스토리지 연결), 그림 진행 중 저장
import { useCallback, useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import Button from '../components/Button'
import ConfirmSheet from '../components/ConfirmSheet'
import EmotionPicker from '../components/EmotionPicker'
import KakaoShareButton from '../components/KakaoShareButton'
import LikertScale from '../components/LikertScale'
import { StampMark } from '../components/LetterPaper'
import MoodIcon from '../components/MoodIcon'
import PhotoPicker from '../components/PhotoPicker'
import SketchPad from '../components/SketchPad'
import Speech from '../components/Speech'
import BreathGuide from '../components/guide/BreathGuide'
import DoStep from '../components/guide/DoStep'
import GuideTimer, { type TimerValue } from '../components/guide/GuideTimer'
import { CATEGORY_META } from '../data/mockData'
import { STAGE_ICON, STAGE_THRESHOLDS, pointsToNextStage, stageFromPoints } from '../data/plant'
import { untilNext } from '../data/voice'
import {
  addCheckIn,
  addMissionLog,
  availableStamps,
  clearGuideProgress,
  getGuideProgress,
  getMission,
  getPlant,
  getTodayCheckIn,
  hasCrisisWords,
  hasHardWords,
  getUser,
  saveGuideProgress,
  sentLetterToday,
} from '../data/store'
import type { Emotion, MissionEntry, SkipKind, ExperienceStep, GuideStep, Likert, Stamp } from '../data/types'
import { alertCrisis } from '../data/sync'
import { GentleSheet, HelpSheet } from '../components/SupportNote'
import { makeCard } from '../lib/card'
import { appUrl } from '../lib/share'

type Scene =
  | { kind: 'before'; label: string }
  | { kind: 'guide'; label: string; step: GuideStep }
  | { kind: 'reflect'; label: string }
  | { kind: 'express'; label: string }
  | { kind: 'finish'; label: string }
  | { kind: 'rate'; label: string }

export default function MissionGuide() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const mission = getMission(id)
  const saved = getGuideProgress(id)
  // 어디서 들어왔는지(추천/목록/이어서)와 건너뛴 장면: 운영자 화면에서 건너뛰기를 선호로 바로 읽지 않게 맥락으로 남김
  const navEntry = (useLocation().state as { entry?: 'recommend' | 'list' } | null)?.entry
  const [entry] = useState<MissionEntry>(() => saved?.entry ?? (saved ? 'continue' : (navEntry ?? 'list')))
  const [skipped, setSkipped] = useState<SkipKind[]>(saved?.skipped ?? [])
  const addSkip = (k: SkipKind) => setSkipped((prev) => (prev.includes(k) ? prev : [...prev, k]))

  // 오늘 체크인이 없으면 맨 앞에 "활동 전 날씨"를 붙여 전후 비교가 되게 함
  const [needsBefore] = useState(() => saved?.needsBefore ?? !getTodayCheckIn())
  const [scene, setScene] = useState(saved?.scene ?? 0)
  const [timer, setTimer] = useState<TimerValue>({ endAt: saved?.endAt ?? null, pausedLeft: saved?.pausedLeft ?? null })
  const [checked, setChecked] = useState<number[]>(saved?.checked ?? [])
  // 미션 끝 두 가지 (1~5): 얼마나 의미 있었어? / 마음은 괜찮아?
  const [meaning, setMeaning] = useState<Likert | null>(null)
  const [okay, setOkay] = useState<Likert | null>(null)
  const [stepDone, setStepDone] = useState(false)
  const [before, setBefore] = useState<Emotion | null>(getTodayCheckIn()?.emotion ?? null)
  const [reflection, setReflection] = useState(saved?.reflection ?? '')
  const [drawing, setDrawing] = useState<string | null>(null)
  // 표현하기: 그리기 또는 사진으로 대체 (둘 다 같은 자리 MissionLog.photo 에 저장)
  const [expressBy, setExpressBy] = useState<'draw' | 'photo'>('draw')
  const [after, setAfter] = useState<Emotion | null>(null)
  const [askQuit, setAskQuit] = useState(false)
  const [saving, setSaving] = useState(false)
  // 다 끝나면 늘 마무리 화면: 오늘 한 것 + 이어가기 + 홈으로
  //   편지: 이 미션 우표로 한 통 써보자고 권함 (오늘 아직 안 보냈을 때만)
  //   그림을 남겼으면: 카톡으로 친구·워크숍 동료에게 보낼 수 있게
  const [done, setDone] = useState<{ stamp: Stamp; isNew: boolean; grown: { before: number; after: number }; letter: boolean; drawing: string | null } | null>(null)

  const scenes: Scene[] = mission
    ? [
        ...(needsBefore ? [{ kind: 'before' as const, label: '시작 전 날씨' }] : []),
        ...mission.guide.map((step) => ({ kind: 'guide' as const, label: step.kind === 'breathe' ? '숨 고르기' : '해보기', step })),
        { kind: 'reflect', label: '느낀 점' },
        { kind: 'express', label: '그림' },
        { kind: 'finish', label: '지금 날씨' },
        { kind: 'rate', label: '의미도' },
      ]
    : []
  const cur = scenes[Math.min(scene, scenes.length - 1)]

  // 진행 상태 저장 (앱을 나갔다 와도 이어서)
  useEffect(() => {
    if (!mission) return
    saveGuideProgress({ missionId: mission.id, scene, endAt: timer.endAt, pausedLeft: timer.pausedLeft, reflection, checked, needsBefore, skipped, entry })
  }, [mission, scene, timer, reflection, checked, needsBefore, skipped, entry])

  const markDone = useCallback(() => setStepDone(true), [setStepDone])

  // 느낀 점에 위기 단어가 있으면 109 안내, 힘들다는 말이면 가벼운 상담 안내를 먼저 (닫으면 다음 장면으로)
  const [help, setHelp] = useState(false)
  const [gentle, setGentle] = useState(false)
  // 미션 끝 "마음은 괜찮아?" 2점 이하 → 저장 후 가벼운 상담 안내. 닫으면 이어서 할 일
  const [lowOkay, setLowOkay] = useState<(() => void) | null>(null)

  if (!mission) return <Navigate to="/missions" replace />

  const go = (n: number) => {
    setScene(n)
    setStepDone(false)
    setTimer({ endAt: null, pausedLeft: null })
    setChecked([])
    window.scrollTo(0, 0)
  }
  const next = () => {
    if (cur.kind === 'before' && before) addCheckIn(before, [], '')
    if (cur.kind === 'reflect' && hasCrisisWords(reflection)) {
      alertCrisis()
      return setHelp(true)
    }
    if (cur.kind === 'reflect' && hasHardWords(reflection)) return setGentle(true)
    go(scene + 1)
  }


  const quit = () => {
    clearGuideProgress()
    navigate(`/missions/${mission.id}`, { replace: true })
  }

  // rated = false 면 "안 남기고 넘어가기" (의미도·마음 비움)
  const save = async (rated = true) => {
    if (!after || saving) return
    setSaving(true)
    const photo = drawing
    const points = getPlant().points
    const stamp = CATEGORY_META[mission.category].icon as Stamp
    const isNew = !availableStamps().includes(stamp)
    const steps: ExperienceStep[] = ['발견하기']
    if (reflection.trim()) steps.push('돌아보기')
    if (photo) steps.push('표현하기')
    steps.push('이어가기')
    const skips: SkipKind[] = [...skipped]
    if (!reflection.trim()) skips.push('reflect')
    if (!photo) skips.push('express')
    if (!rated) skips.push('rate')
    addMissionLog({
      missionId: mission.id,
      emotionBefore: getTodayCheckIn()?.emotion ?? before,
      emotionAfter: after,
      meaning: rated ? meaning : null,
      okay: rated ? okay : null,
      reflection: reflection.trim(),
      photo,
      photoKind: photo ? expressBy : undefined,
      memo: '',
      shared: false,
      steps,
      skipped: [...new Set(skips)],
      entry,
    })
    clearGuideProgress()
    const grown = { before: points, after: getPlant().points }
    const letter = !sentLetterToday()
    const then = () => {
      setDone({ stamp, isNew, grown, letter, drawing: photo })
      window.scrollTo(0, 0)
    }
    // "마음은 괜찮아?"가 2점 이하면: 기록은 저장하고, 도움 안내를 먼저 띄운 뒤 닫으면 원래 다음 화면으로
    if (rated && okay !== null && okay <= 2) return setLowOkay(() => then)
    then()
  }

  if (done) {
    // 홈으로 갈 때 grown 을 넘겨야 오늘 화면에서 자라는 모습(단계가 바뀌면 축하)을 보여줌
    const home = () => navigate('/', { replace: true, state: { grown: done.grown } })
    const code = getUser()?.workshopCode
    const points = done.grown.after
    const stage = stageFromPoints(points)
    const nextStage = STAGE_THRESHOLDS[STAGE_THRESHOLDS.findIndex((t) => t.stage === stage) + 1]?.stage
    const grewUp = stageFromPoints(done.grown.before) !== stage
    const shareDrawing = done.drawing && (
      <KakaoShareButton
        variant={done.letter ? 'link' : 'kakao'}
        className={done.letter ? '' : 'w-full'}
        make={async () => ({
          title: '새 잎 그림일기',
          text: `오늘 '${mission.title}' 해봤어.`,
          url: appUrl(code ? { code } : undefined),
          image: await makeCard({ label: mission.title, text: reflection.trim() || `오늘 '${mission.title}' 해봤어.`, drawing: done.drawing }),
        })}
      >
        {done.letter ? `오늘 ${expressBy === 'photo' ? '사진' : '그림'}, 카톡으로 보여주기` : '카톡으로 보여주기'}
      </KakaoShareButton>
    )
    return (
      <div className="flex min-h-dvh flex-col">
        <main className="anim-fade-up flex flex-1 flex-col gap-6 px-5 pb-6 pt-[max(env(safe-area-inset-top),24px)]">
          {/* 오늘 한 것: 끝났다는 것과 새 잎이 어디까지 자랐는지 */}
          <section className="flex flex-col items-center text-center">
            <h1 className="t-title text-[28px]">오늘 미션 완료!</h1>
            <p className="t-desc mt-1">{mission.title}</p>
            <ol className="mt-5 flex w-full items-end justify-between px-1" aria-label={`성장 단계: 지금 ${stage}`}>
              {STAGE_THRESHOLDS.map((t, i) => {
                const idx = STAGE_THRESHOLDS.findIndex((x) => x.stage === stage)
                return (
                  <li key={t.stage} className="flex flex-col items-center gap-1">
                    <BrandIcon name={STAGE_ICON[t.stage]} className={`h-9 w-11 max-w-none ${i <= idx ? 'bg-primary' : 'bg-cloud'} ${i === idx ? 'anim-grow' : ''}`} />
                    <span className={`text-[13px] ${i === idx ? 'font-bold underline underline-offset-4' : 'text-muted'}`}>{t.stage}</span>
                  </li>
                )
              })}
            </ol>
            <p className="t-item mt-4">
              지금까지 새 잎을 돌본 날 <span className="text-primary">{points}일</span>
            </p>
            {grewUp && <p className="t-q mt-1 text-primary">새 잎이 자랐어! 홈에서 만나봐.</p>}
            <p className="font-hand mt-1 text-[17px] text-muted">{untilNext(pointsToNextStage(points), nextStage)}</p>
          </section>

          {/* 일상에서 이어가기: 앱 없이 내일 해볼 한 가지 */}
          {mission.dailyTip && (
            <section className="sketch sketch-alt px-4 py-4 [--sketch-line:#b9b2a6]">
              <h2 className="t-q">일상에서 이어가기</h2>
              <p className="t-body mt-1.5">{mission.dailyTip}</p>
            </section>
          )}

          {done.letter ? (
            <section className="flex items-center gap-4 border-t-2 border-dashed border-line pt-5">
              <StampMark stamp={done.stamp} className="anim-grow size-20 shrink-0 [&>*]:h-11 [&>*]:max-w-14" />
              <div>
                <p className="t-q whitespace-pre-line">{done.isNew ? '새 우표 생겼다!\n' : ''}이 우표 붙여서 편지 한 통 보내볼래?</p>
                <p className="t-desc mt-1">오늘 네가 듣고 싶었던 말을 누군가한테 대신 해주는 거야.</p>
              </div>
            </section>
          ) : (
            done.drawing && (
              <section className="flex flex-col items-center gap-4 border-t-2 border-dashed border-line pt-6">
                <Speech className="max-w-[90%]">{expressBy === 'photo' ? '좋은 사진이다!\n누구한테 보여줄래?' : '잘 그렸다!\n누구한테 보여줄래?'}</Speech>
                <div className="sketch w-[60%] p-1.5 [--sketch-fill:#fff]">
                  <img src={done.drawing} alt={expressBy === 'photo' ? '오늘 찍은 사진' : '오늘 그린 그림'} className="w-full" />
                </div>
              </section>
            )
          )}
          {/* 편지를 권하는 날엔 그림 카톡 공유를 글자 링크로 본문에 (아래 버튼 칸이 화면을 덜 가리게) */}
          {done.letter && shareDrawing}
        </main>
        <footer className="sticky bottom-0 flex flex-col gap-2 paper px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3">
          {done.letter ? (
            <div className="grid grid-cols-2 gap-3">
              <Button full variant="ink" onClick={home}>
                홈으로
              </Button>
              <Button full className="px-2" onClick={() => navigate(`/mail/write?stamp=${done.stamp}`, { replace: true, state: { grown: done.grown } })}>
                편지 쓰러 가기
              </Button>
            </div>
          ) : (
            <>
              {shareDrawing}
              <Button full variant={done.drawing ? 'ink' : 'primary'} onClick={home}>
                홈으로
              </Button>
            </>
          )}
        </footer>
      </div>
    )
  }

  // ---------- 아래 버튼 ----------
  let primary: { label: string; onClick: () => void; disabled?: boolean } = { label: '다음', onClick: next }
  let secondary: { label: string; onClick: () => void } | null = null
  if (cur.kind === 'before') primary = { label: '다음', onClick: next, disabled: !before }
  if (cur.kind === 'guide') {
    const s = cur.step
    if (s.kind === 'breathe') {
      primary = { label: stepDone ? '다음' : '숨 다 쉬었어', onClick: next }
    } else if (s.kind === 'timer') {
      const started = timer.endAt !== null || timer.pausedLeft !== null
      if (!started) {
        primary = { label: '시작', onClick: () => setTimer({ endAt: Date.now() + s.seconds * 1000, pausedLeft: null }) }
        secondary = {
          label: '타이머 없이 할래',
          onClick: () => {
            addSkip('timer')
            next()
          },
        }
      } else primary = { label: stepDone ? '다음' : '다 했어!', onClick: next }
    } else primary = { label: '다 했어!', onClick: next }
  }
  if (cur.kind === 'reflect') {
    primary = { label: reflection.trim() ? '다음' : '마음속으로만 생각할래', onClick: next }
  }
  if (cur.kind === 'express') {
    const has = !!drawing
    primary = { label: has ? '다음' : '안 남기고 넘어가기', onClick: next }
  }
  if (cur.kind === 'finish') {
    primary = { label: after ? '다음' : '지금 날씨 고르기', onClick: next, disabled: !after }
  }
  if (cur.kind === 'rate') {
    primary = { label: meaning && okay ? '적어두고 새 잎 키우기' : '둘 다 골라줘', onClick: () => save(), disabled: !meaning || !okay || saving }
    secondary = { label: '안 남기고 넘어가기', onClick: () => save(false) }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      {/* 머리: 닫기 · 진행 점 · 단계 이름 */}
      <header className="sticky top-0 z-10 paper px-5 pt-[max(env(safe-area-inset-top),12px)]">
        <div className="flex min-h-12 items-center gap-3">
          <button onClick={() => setAskQuit(true)} className="-ml-2 flex size-11 items-center justify-center text-[22px]" aria-label="그만하기">
            ✕
          </button>
          <ol className="flex flex-1 items-center justify-center gap-2" aria-label={`${scene + 1} / ${scenes.length} 장면`}>
            {scenes.map((_, i) => (
              <li
                key={i}
                className={`rounded-full ${i === scene ? 'h-3 w-6 bg-primary' : i < scene ? 'size-3 bg-text' : 'size-3 border-2 border-cloud'}`}
              />
            ))}
          </ol>
          <span className="t-meta w-9 text-right">
            {scene + 1}/{scenes.length}
          </span>
        </div>
        <p className="t-desc pb-1">
          {mission.title}
        </p>
      </header>

      <main key={scene} className="anim-fade-up flex flex-1 flex-col items-center px-5 pb-4 pt-3">
        {cur.kind === 'before' && (
          <>
            <h1 className="t-title mb-6 self-start text-[24px]">시작 전, 지금 날씨는?</h1>
            <EmotionPicker value={before} onChange={setBefore} />
          </>
        )}

        {cur.kind === 'guide' && (
          <>
            <BrandIcon name={CATEGORY_META[mission.category].icon} className="mb-4 h-12 max-w-20 bg-primary" />
            <h1 className="t-title mb-8 whitespace-pre-line text-center text-[24px]">{cur.step.text}</h1>
            {cur.step.kind === 'breathe' && <BreathGuide breaths={cur.step.breaths} onFinish={markDone} />}
            {cur.step.kind === 'timer' && <GuideTimer step={cur.step} value={timer} onChange={setTimer} onFinish={markDone} checked={checked} onCheck={setChecked} />}
            {cur.step.kind === 'do' && <DoStep step={cur.step} />}
          </>
        )}

        {cur.kind === 'reflect' && (
          <label className="flex w-full flex-col">
            <span className="t-title whitespace-pre-line text-[24px]">{mission.reflect}</span>
            <textarea
              autoFocus
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="떠오르는 대로!"
              rows={5}
              maxLength={300}
              className="ruled mt-4 resize-none bg-transparent text-[17px] outline-none placeholder:text-[#9a948b]"
            />
          </label>
        )}

        {cur.kind === 'express' && (
          <section className="w-full">
            <h1 className="t-title mb-3 whitespace-pre-line text-[22px]">
              {expressBy === 'draw' ? (mission.draw ?? '오늘을\n한 칸에 그려봐') : '그리기 대신\n사진 한 장 남겨봐'}
            </h1>
            {expressBy === 'draw' ? <SketchPad onChange={setDrawing} /> : <PhotoPicker value={drawing} onChange={setDrawing} />}
            <button
              type="button"
              onClick={() => {
                setDrawing(null)
                setExpressBy(expressBy === 'draw' ? 'photo' : 'draw')
              }}
              className="mt-4 block w-full text-center text-[15px] font-medium text-muted underline underline-offset-4"
            >
              {expressBy === 'draw' ? '사진으로 대체하기' : '그냥 그림으로 그릴래'}
            </button>
          </section>
        )}

        {cur.kind === 'finish' && (
          <div className="flex w-full flex-col gap-8">
            <section>
              <h1 className="t-title whitespace-pre-line text-[24px]">{'다 했다!\n해보고 난 지금 날씨는?'}</h1>
              {(getTodayCheckIn()?.emotion ?? before) && (
                <p className="t-desc mt-2 flex items-center gap-1">
                  해보기 전엔 <MoodIcon emotion={(getTodayCheckIn()?.emotion ?? before)!} size="sm" />
                </p>
              )}
              <div className="mt-3">
                <EmotionPicker value={after} onChange={setAfter} />
              </div>
            </section>
          </div>
        )}

        {cur.kind === 'rate' && (
          <div className="flex w-full flex-col">
            <h1 className="t-title text-[24px]">마지막으로 두 가지만</h1>
            <section className="mt-6 border-t-[3px] border-primary py-5">
              <h2 className="t-q">얼마나 의미 있었어?</h2>
              <LikertScale label="얼마나 의미 있었어?" value={meaning} onChange={setMeaning} className="mt-3" />
            </section>
            <section className="border-y-[3px] border-primary py-5">
              <h2 className="t-q">마음은 괜찮아?</h2>
              <LikertScale label="마음은 괜찮아?" value={okay} onChange={setOkay} className="mt-3" />
            </section>
          </div>
        )}
      </main>

      <footer className="sticky bottom-0 flex flex-col gap-1 paper px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3">
        <Button full onClick={primary.onClick} disabled={primary.disabled}>
          {primary.label}
        </Button>
        <div className="flex min-h-11 items-center justify-between text-[15px]">
          {scene > 0 ? (
            <button onClick={() => go(scene - 1)} className="text-muted">
              ← 이전
            </button>
          ) : (
            <span />
          )}
          {secondary && (
            // 바로 위 큰 버튼 아래에서 눈에 띄면 궁금해서 누르게 됨 (멘토 피드백) → 밑줄 없이 작고 옅게
            <button onClick={secondary.onClick} className="min-h-11 px-1 text-[14px] text-muted/80">
              {secondary.label}
            </button>
          )}
        </div>
      </footer>

      <GentleSheet
        open={gentle}
        onClose={() => {
          setGentle(false)
          go(scene + 1)
        }}
      />
      <GentleSheet
        open={!!lowOkay}
        onClose={() => {
          const then = lowOkay
          setLowOkay(null)
          then?.()
        }}
      />
      <HelpSheet
        open={help}
        onClose={() => {
          setHelp(false)
          go(scene + 1)
        }}
      />
      <ConfirmSheet
        open={askQuit}
        title="여기까지만 할래?"
        body="여기까지 한 것도 충분해. 다음에 다시 하면 돼"
        cancelLabel="계속할래"
        confirmLabel="그만할래"
        onCancel={() => setAskQuit(false)}
        onConfirm={quit}
      />
    </div>
  )
}
