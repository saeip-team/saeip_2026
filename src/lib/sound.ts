/*
  효과음·BGM (11/7 회의: 새싹 누르면 효과음, 미션 시작 BGM, 대표님 음원이 있으면 교체)
  - 음원 파일은 public/sounds/*.mp3 (전부 CC0, 출처는 public/sounds/CREDITS.md). 대표님 음원이 오면 같은 이름으로 파일만 바꾸면 됨.
  - 파일을 못 받았거나(오프라인·로딩 중) 디코딩이 안 되면 예전처럼 Web Audio 로 만든 합성음이 대신 남.
  - iOS 는 사용자가 한 번 터치한 뒤에만 소리가 남 → 첫 화면이나 탭 바에서 unlock() 호출. unlock 때 파일도 미리 받아 둠.
  - 나 탭 "소리" 설정(User.sound, 기본 켜짐) 을 따름.
  미션 타이머 BGM: 풍경 소리 90초 루프(끝과 처음이 이어지게 만들어 둠). 끝나면 stopBgm().
*/
import { getUser } from '../data/store'

type Name = 'tap' | 'rub' | 'start' | 'done' | 'send' | 'bgm-chimes' | 'bgm-app'

const FILES: Record<Name, string> = {
  tap: 'tap.mp3',
  rub: 'rub.mp3',
  start: 'start.mp3',
  done: 'done.mp3',
  send: 'send.mp3',
  'bgm-chimes': 'bgm-chimes.mp3',
  'bgm-app': 'bgm-app.mp3', // 앱 전체에 작게 깔리는 로파이 루프 (72초, 11/11 팀 선택)
}
/** 파일별 재생 음량 (파일 자체는 비슷한 크기로 맞춰 둠) */
const GAIN: Record<Name, number> = { tap: 0.5, rub: 0.45, start: 0.5, done: 0.5, send: 0.45, 'bgm-chimes': 0.35, 'bgm-app': 0.16 }

let ctx: AudioContext | null = null
let bgm: { stop: () => void } | null = null
let appBgm: { stop: () => void } | null = null
let unlocked = false
let appBgmPaused = false // 미션 타이머 배경음이 도는 동안 전체 배경음은 멈춤
const buffers = new Map<Name, AudioBuffer>()
const loading = new Map<Name, Promise<AudioBuffer | null>>()

function enabled(): boolean {
  return getUser()?.sound ?? true
}

function context(): AudioContext | null {
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    return ctx
  } catch {
    return null
  }
}

function url(name: Name): string {
  const base = import.meta.env.BASE_URL || '/'
  return `${base.replace(/\/$/, '')}/sounds/${FILES[name]}`
}

/** 파일을 받아 디코딩해 둔다. 실패하면 null (합성음으로 대체) */
function load(name: Name): Promise<AudioBuffer | null> {
  const hit = buffers.get(name)
  if (hit) return Promise.resolve(hit)
  const pending = loading.get(name)
  if (pending) return pending
  const c = context()
  if (!c) return Promise.resolve(null)
  const p = fetch(url(name))
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((ab) => new Promise<AudioBuffer>((res, rej) => void c.decodeAudioData(ab, res, rej)))
    .then((buf) => {
      buffers.set(name, buf)
      return buf
    })
    .catch(() => null)
    .finally(() => loading.delete(name))
  loading.set(name, p)
  return p
}

/** 첫 터치에서 한 번: 오디오 컨텍스트 깨우기 (소리는 안 남) + 짧은 효과음 미리 받기 + 전체 배경음 시작 */
export function unlock(): void {
  const c = context()
  if (c && c.state === 'suspended') void c.resume()
  for (const n of ['tap', 'rub', 'start', 'done', 'send'] as Name[]) void load(n)
  unlocked = true
  startAppBgm()
}

/** 전체 배경음을 틀 수 있는 상황인지: 터치 뒤·소리 켜짐·화면 보임·운영자 화면 아님 */
function appBgmAllowed(): boolean {
  return unlocked && enabled() && !appBgmPaused && document.visibilityState === 'visible' && !location.pathname.startsWith('/admin')
}

/** 앱 전체 배경음 (로파이 루프). 이미 켜져 있으면 그대로. 파일을 못 받으면 조용히 포기 */
export function startAppBgm(): void {
  if (appBgm || !appBgmAllowed()) return
  const c = context()
  if (!c) return
  let cancelled = false
  let stopNow: (() => void) | null = null
  appBgm = {
    stop: () => {
      cancelled = true
      stopNow?.()
    },
  }
  void load('bgm-app').then((buf) => {
    if (cancelled || !buf) {
      if (!cancelled) appBgm = null
      return
    }
    const out = c.createGain()
    out.gain.setValueAtTime(0, c.currentTime)
    out.connect(c.destination)
    const src = c.createBufferSource()
    src.buffer = buf
    src.loop = true
    src.connect(out)
    src.start()
    out.gain.linearRampToValueAtTime(GAIN['bgm-app'], c.currentTime + 3)
    stopNow = () => {
      const t = c.currentTime
      out.gain.cancelScheduledValues(t)
      out.gain.setValueAtTime(out.gain.value, t)
      out.gain.linearRampToValueAtTime(0, t + 0.8)
      src.stop(t + 0.9)
    }
  })
}

export function stopAppBgm(): void {
  appBgm?.stop()
  appBgm = null
}

/** 소리 설정이 바뀌거나(나 탭), 앱이 뒤로 가거나 돌아올 때 전체 배경음을 맞춤 */
function syncAppBgm(): void {
  if (appBgmAllowed()) startAppBgm()
  else stopAppBgm()
}
if (typeof window !== 'undefined') {
  window.addEventListener('saeip:user', syncAppBgm)
  document.addEventListener('visibilitychange', syncAppBgm)
}

/** 디코딩된 파일이 있으면 바로 재생하고 true. 없으면 받기 시작하고 false (호출한 쪽이 합성음을 냄) */
function playFile(name: Name): boolean {
  const c = context()
  if (!c) return false
  const buf = buffers.get(name)
  if (!buf) {
    void load(name)
    return false
  }
  if (c.state === 'suspended') void c.resume()
  const src = c.createBufferSource()
  const g = c.createGain()
  src.buffer = buf
  g.gain.value = GAIN[name]
  src.connect(g).connect(c.destination)
  src.start()
  return true
}

type Tone = { f: number; t: number; d: number; type?: OscillatorType; g?: number }

/** 합성음 (파일이 없을 때만) */
function synth(tones: Tone[], master = 0.12): void {
  const c = context()
  if (!c) return
  if (c.state === 'suspended') void c.resume()
  const now = c.currentTime
  const out = c.createGain()
  out.gain.value = master
  out.connect(c.destination)
  for (const { f, t, d, type = 'sine', g = 1 } of tones) {
    const o = c.createOscillator()
    const env = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(f, now + t)
    env.gain.setValueAtTime(0, now + t)
    env.gain.linearRampToValueAtTime(g, now + t + 0.01)
    env.gain.exponentialRampToValueAtTime(0.001, now + t + d)
    o.connect(env).connect(out)
    o.start(now + t)
    o.stop(now + t + d + 0.02)
  }
}

function sfx(name: Name, fallback: Tone[], master?: number): void {
  if (!enabled()) return
  if (!playFile(name)) synth(fallback, master)
}

/** 새 잎 톡 (물방울 톡) */
export const sfxTap = () => sfx('tap', [{ f: 660, t: 0, d: 0.12 }, { f: 880, t: 0.06, d: 0.14, g: 0.6 }])
/** 새 잎 문지르기 (마른 잎 바스락) */
export const sfxRub = () =>
  sfx('rub', [{ f: 1200, t: 0, d: 0.08, type: 'triangle', g: 0.4 }, { f: 1500, t: 0.05, d: 0.08, type: 'triangle', g: 0.3 }, { f: 1100, t: 0.1, d: 0.1, type: 'triangle', g: 0.3 }], 0.08)
/** 미션 시작 (하프 한 번) */
export const sfxStart = () => sfx('start', [{ f: 523, t: 0, d: 0.18 }, { f: 659, t: 0.12, d: 0.18 }, { f: 784, t: 0.24, d: 0.3 }])
/** 미션 끝·우표 (작은 종) */
export const sfxDone = () => sfx('done', [{ f: 784, t: 0, d: 0.15 }, { f: 1047, t: 0.1, d: 0.25 }, { f: 1319, t: 0.2, d: 0.4, g: 0.7 }])
/** 편지 보냄 (바람 휙) */
export const sfxSend = () => sfx('send', [{ f: 400, t: 0, d: 0.5, type: 'triangle', g: 0.5 }, { f: 600, t: 0.15, d: 0.5, type: 'triangle', g: 0.4 }], 0.08)

/** 미션 타이머 중 작은 배경음(풍경 루프). 이미 켜져 있으면 그대로. 파일을 못 받으면 합성 패드 */
export function startBgm(): void {
  if (bgm || !enabled()) return
  const c = context()
  if (!c) return
  if (c.state === 'suspended') void c.resume()
  appBgmPaused = true // 타이머 동안 전체 배경음은 멈춤 (둘이 겹치지 않게)
  stopAppBgm()
  let cancelled = false
  let stopNow: (() => void) | null = null
  bgm = {
    stop: () => {
      cancelled = true
      stopNow?.()
    },
  }
  void load('bgm-chimes').then((buf) => {
    if (cancelled) return
    const out = c.createGain()
    out.gain.setValueAtTime(0, c.currentTime)
    out.connect(c.destination)
    if (buf) {
      const src = c.createBufferSource()
      src.buffer = buf
      src.loop = true
      src.connect(out)
      src.start()
      out.gain.linearRampToValueAtTime(GAIN['bgm-chimes'], c.currentTime + 2.5)
      stopNow = () => {
        const t = c.currentTime
        out.gain.cancelScheduledValues(t)
        out.gain.setValueAtTime(out.gain.value, t)
        out.gain.linearRampToValueAtTime(0, t + 1.2)
        src.stop(t + 1.3)
      }
      return
    }
    // 합성 패드 (세 음이 천천히 숨 쉬듯)
    out.gain.linearRampToValueAtTime(0.035, c.currentTime + 2)
    const voices = [196, 294, 392].map((f, i) => {
      const o = c.createOscillator()
      const g = c.createGain()
      const lfo = c.createOscillator()
      const lfoG = c.createGain()
      o.type = 'sine'
      o.frequency.value = f
      lfo.frequency.value = 0.08 + i * 0.03
      lfoG.gain.value = 0.5
      g.gain.value = 0.5
      lfo.connect(lfoG).connect(g.gain)
      o.connect(g).connect(out)
      o.start()
      lfo.start()
      return { o, lfo }
    })
    stopNow = () => {
      const t = c.currentTime
      out.gain.cancelScheduledValues(t)
      out.gain.setValueAtTime(out.gain.value, t)
      out.gain.linearRampToValueAtTime(0, t + 1.2)
      voices.forEach(({ o, lfo }) => {
        o.stop(t + 1.3)
        lfo.stop(t + 1.3)
      })
    }
  })
}

export function stopBgm(): void {
  bgm?.stop()
  bgm = null
  if (appBgmPaused) {
    appBgmPaused = false
    syncAppBgm() // 타이머가 끝나면 전체 배경음 다시
  }
}
