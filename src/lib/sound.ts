/*
  효과음·BGM (11/7 회의: 새싹 누르면 효과음, 미션 시작 BGM, 대표님 음원이 있으면 교체)
  - 음원 파일이 아직 없어서 Web Audio 로 짧은 소리를 직접 만든다 (파일 없이 동작). 음원이 오면 play(name) 안에서 <audio> 로 바꾸면 됨.
  - iOS 는 사용자가 한 번 터치한 뒤에만 소리가 남 → 첫 화면이나 탭 바에서 unlock() 호출.
  - 나 탭 "소리" 설정(User.sound, 기본 켜짐) 을 따름.
  미션 타이머 BGM: 아주 작은 볼륨의 느린 패드(두 음 교차). 끝나면 stopBgm().
*/
import { getUser } from '../data/store'

let ctx: AudioContext | null = null
let bgm: { stop: () => void } | null = null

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

/** 첫 터치에서 한 번: 오디오 컨텍스트 깨우기 (소리는 안 남) */
export function unlock(): void {
  const c = context()
  if (c && c.state === 'suspended') void c.resume()
}

type Tone = { f: number; t: number; d: number; type?: OscillatorType; g?: number }

function play(tones: Tone[], master = 0.12): void {
  if (!enabled()) return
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

/** 새 잎 톡 (짧고 둥근 소리) */
export const sfxTap = () => play([{ f: 660, t: 0, d: 0.12 }, { f: 880, t: 0.06, d: 0.14, g: 0.6 }])
/** 새 잎 문지르기 (바스락) */
export const sfxRub = () => play([{ f: 1200, t: 0, d: 0.08, type: 'triangle', g: 0.4 }, { f: 1500, t: 0.05, d: 0.08, type: 'triangle', g: 0.3 }, { f: 1100, t: 0.1, d: 0.1, type: 'triangle', g: 0.3 }], 0.08)
/** 미션 시작 (올라가는 세 음) */
export const sfxStart = () => play([{ f: 523, t: 0, d: 0.18 }, { f: 659, t: 0.12, d: 0.18 }, { f: 784, t: 0.24, d: 0.3 }])
/** 미션 끝·우표 (반짝) */
export const sfxDone = () => play([{ f: 784, t: 0, d: 0.15 }, { f: 1047, t: 0.1, d: 0.25 }, { f: 1319, t: 0.2, d: 0.4, g: 0.7 }])
/** 편지 보냄 (바람) */
export const sfxSend = () => play([{ f: 400, t: 0, d: 0.5, type: 'triangle', g: 0.5 }, { f: 600, t: 0.15, d: 0.5, type: 'triangle', g: 0.4 }], 0.08)

/** 미션 타이머 중 아주 작은 배경음. 이미 켜져 있으면 그대로 */
export function startBgm(): void {
  if (bgm || !enabled()) return
  const c = context()
  if (!c) return
  if (c.state === 'suspended') void c.resume()
  const out = c.createGain()
  out.gain.setValueAtTime(0, c.currentTime)
  out.gain.linearRampToValueAtTime(0.035, c.currentTime + 2)
  out.connect(c.destination)
  const voices = [196, 294, 392].map((f, i) => {
    const o = c.createOscillator()
    const g = c.createGain()
    const lfo = c.createOscillator()
    const lfoG = c.createGain()
    o.type = 'sine'
    o.frequency.value = f
    lfo.frequency.value = 0.08 + i * 0.03 // 천천히 숨 쉬듯 커졌다 작아짐
    lfoG.gain.value = 0.5
    g.gain.value = 0.5
    lfo.connect(lfoG).connect(g.gain)
    o.connect(g).connect(out)
    o.start()
    lfo.start()
    return { o, lfo }
  })
  bgm = {
    stop: () => {
      const t = c.currentTime
      out.gain.cancelScheduledValues(t)
      out.gain.setValueAtTime(out.gain.value, t)
      out.gain.linearRampToValueAtTime(0, t + 1.2)
      voices.forEach(({ o, lfo }) => {
        o.stop(t + 1.3)
        lfo.stop(t + 1.3)
      })
    },
  }
}

export function stopBgm(): void {
  bgm?.stop()
  bgm = null
}
