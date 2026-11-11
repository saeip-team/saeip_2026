// 타이머 장면: 손으로 그린 동그라미가 줄어들고, 힌트(cues)가 시간에 맞춰 하나씩 바뀜
// - 끝나는 "시각"을 저장해서 앱을 나갔다 와도(산책 등) 정확히 이어짐
// - 눈 감는 미션: 화면 꺼짐 방지 + 끝나면 진동 / 주머니 미션: 화면 꺼져도 됨 + 끝나면 진동
// - 시간은 안내일 뿐. 언제든 "다 했음"으로 넘어갈 수 있음 (화면 아래 버튼은 부모가 그림)
// - checklist 가 있으면 타이머 아래에 보여서, 시간이 가는 동안 하면서 하나씩 체크 (안 눌러도 넘어감)
import { useEffect, useRef, useState } from 'react'
import type { GuideStep } from '../../data/types'
import CheckBox from '../CheckBox'
import { sfxDone, sfxStart, startBgm, stopBgm } from '../../lib/sound'

type TimerStep = Extract<GuideStep, { kind: 'timer' }>
export interface TimerValue {
  endAt: number | null
  pausedLeft: number | null
}

interface Props {
  step: TimerStep
  value: TimerValue
  onChange: (v: TimerValue) => void
  onFinish: () => void
  /** 체크한 항목 번호 (앱을 나갔다 와도 남게 부모가 저장) */
  checked?: number[]
  onCheck?: (checked: number[]) => void
}

const fmt = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function GuideTimer({ step, value, onChange, onFinish, checked = [], onCheck }: Props) {
  const total = step.seconds * 1000
  const [now, setNow] = useState(() => Date.now())
  const finished = useRef(false)
  const lock = useRef<WakeLockSentinel | null>(null)

  const running = value.endAt !== null
  const started = running || value.pausedLeft !== null
  // 남은 시간은 전체 시간을 넘지 않게 (시작 순간 이전 시각이 섞여 1:02처럼 보이던 문제 방지)
  const left = Math.min(total, value.pausedLeft ?? (value.endAt ? Math.max(0, value.endAt - now) : total))
  const done = started && left <= 0
  const elapsed = total - left
  const cue = step.cues[Math.min(step.cues.length - 1, Math.floor((elapsed / total) * step.cues.length))]

  // 시계: 멈춘 동안에도 계속 감 (다시 시작할 때 예전 시각이 섞이지 않게)
  useEffect(() => {
    if (!started || done) return
    const t = setInterval(() => setNow(Date.now()), 250)
    const onVis = () => setNow(Date.now())
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [started, done])

  // 화면 꺼짐 방지 (주머니 미션 제외)
  useEffect(() => {
    if (!running || done || step.pocket) return
    let alive = true
    navigator.wakeLock
      ?.request('screen')
      .then((l) => {
        if (alive) lock.current = l
        else void l.release()
      })
      .catch(() => {})
    return () => {
      alive = false
      lock.current?.release().catch(() => {})
      lock.current = null
    }
  }, [running, done, step.pocket])

  // 끝
  useEffect(() => {
    if (done && !finished.current) {
      finished.current = true
      navigator.vibrate?.([200, 120, 200])
      stopBgm()
      sfxDone()
      onFinish()
    }
  }, [done, onFinish])

  const start = () => {
    sfxStart()
    startBgm()
    onChange({ endAt: Date.now() + total, pausedLeft: null })
  }
  const pause = () => {
    stopBgm()
    onChange({ endAt: null, pausedLeft: left })
  }
  const resume = () => {
    startBgm()
    onChange({ endAt: Date.now() + left, pausedLeft: null })
  }
  // 앱을 나갔다 돌아와 타이머가 아직 돌고 있으면 배경음도 이어서
  useEffect(() => {
    if (running && !done) startBgm()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // 화면을 떠나면(미션 중단, 다음 장면) 배경음 끄기
  useEffect(() => () => stopBgm(), [])

  const frac = started ? left / total : 1

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={!started ? start : done ? undefined : running ? pause : resume}
        aria-label={!started ? '타이머 시작' : running ? '잠깐 멈추기' : '다시 시작'}
        className={`relative flex items-center justify-center ${step.checklist ? 'size-52' : 'size-64'}`}
      >
        <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" style={{ filter: 'url(#wobble)' }}>
          <circle cx="50" cy="50" r="44" fill="none" stroke="var(--app-cloud)" strokeWidth="1.6" />
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="var(--app-primary)"
            strokeWidth="3.2"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={1 - frac}
            className="transition-[stroke-dashoffset] duration-300"
          />
        </svg>
        <span className="relative flex flex-col items-center">
          {!started ? (
            <>
              <span className="text-[36px] font-bold leading-none tabular-nums">{fmt(total)}</span>
              <span className="mt-2 text-[16px] font-bold text-primary">누르면 시작</span>
            </>
          ) : done ? (
            <span className="font-hand text-[40px] font-bold">끝!</span>
          ) : (
            <>
              <span className="text-[40px] font-bold leading-none tabular-nums">{fmt(left)}</span>
              <span className="t-desc mt-2">{running ? '누르면 잠깐 멈춰' : '멈췄어. 누르면 계속'}</span>
            </>
          )}
        </span>
      </button>

      <p aria-live="polite" key={cue} className={`anim-fade-up min-h-9 t-q text-center text-[21px] ${step.checklist ? 'mt-3' : 'mt-6'}`}>
        {!started ? (step.eyesClosed ? '끝나면 살짝 진동할게. 눈 감아도 돼' : step.pocket ? '폰은 주머니에 넣어도 돼. 끝나면 진동할게' : step.cues[0]) : done ? (step.eyesClosed ? '천천히 눈 떠도 돼' : '수고했어!') : cue}
      </p>

      {step.checklist && (
        <ul className="mt-4 flex w-full flex-col" aria-label="하면서 찾아볼 것">
          {step.checklist.map((c, i) => {
            const on = checked.includes(i)
            return (
              <li key={c} className="border-b-2 border-dashed border-line py-2">
                <CheckBox checked={on} onChange={(v) => onCheck?.(v ? [...checked, i] : checked.filter((x) => x !== i))}>
                  <span className={`t-body text-[17px] ${on ? 'text-muted line-through decoration-primary decoration-2' : ''}`}>{c}</span>
                </CheckBox>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
