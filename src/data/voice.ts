// 새 잎(새싹)이 하는 말 — 앱이 설명하는 대신 식물이 한 마디. 짧게, 다정하게, 판단하지 않게.
// 화면마다 안내문을 붙이지 않고 이 말 하나로 대신함. 문구는 새로 쓴 것. 그린테라피 검수 후 교체·추가
import type { Face } from '../components/PlantFace'
import { STAGE_ARRIVE } from './plant'
import { timeOfDay } from './time'
import type { CheckIn, Emotion, PlantStage } from './types'

const DAILY = [
  '잎은 하루에 조금씩만 자라.\n오늘도 조금이면 충분해.',
  '흐린 날에도 뿌리는 자라.\n안 보여도 괜찮아.',
  '쉬는 것도 자라는 거야.\n나 지금 쉬는 중.',
  '옆 잎이랑 비교 안 해.\n나는 나대로 자라.',
  '다 피지 않아도 예뻐.\n봉오리도 꽃이야.',
  '느려도 돼.\n나도 엄청 느려.',
]
const ASK = ['오늘 날씨부터 알려줄래?\n여기 눌러서 골라줘.', '오늘 마음 날씨는 어때?\n하나만 골라줘.']
// "좋은 아침!"은 아침에만 (밤에 달 떠 있는데 아침 인사 하던 문제)
const ASK_MORNING = [...ASK, '좋은 아침!\n오늘 날씨 먼저 적어줄래?']
// 날씨를 적고 나면 먼저 그 날씨를 짚어주고("오늘은 ~ 날이구나"), 다음 줄에 한 마디
const BY_MOOD: Record<Emotion, string[]> = {
  1: ['오늘은 비 오는 날이구나.\n아무것도 안 해도 괜찮아.', '오늘은 비 오는 날이구나.\n나 옆에 있을게.', '오늘은 비 오는 날이구나.\n뿌리는 알아서 자라. 쉬어도 돼.'],
  2: ['오늘은 흐린 날이구나.\n작은 거 하나면 충분해.', '오늘은 흐린 날이구나.\n천천히 가도 괜찮아.', '오늘은 흐린 날이구나.\n빛은 조금씩 들어올 거야.'],
  3: ['오늘은 바람 부는 날이구나.\n흔들려도 괜찮아.', '오늘은 바람 부는 날이구나.\n그냥 그런 날도 하루야.'],
  4: ['오늘은 맑은 날이구나.\n그 마음 오래 갔으면.', '오늘은 맑은 날이구나.\n나도 기분 좋아!'],
  5: ['오늘은 쨍쨍한 날이구나!\n햇빛 같이 쬐자.', '오늘은 쨍쨍한 날이구나!\n잎이 반짝반짝해.'],
}


/** 새 잎을 톡 누르면 (쓰다듬기) */
/** 톡 했을 때 새 잎 둘레로 튀어나오는 낙서 (components/PlantCharacter) */
export type Burst = 'heart' | 'sparkle' | 'note' | 'leaf' | 'drop' | 'zzz' | 'bang'
export interface PatLine {
  text: string
  face: Face
  burst: Burst
}

/** 새 잎을 톡 하면 하는 말 + 표정 + 튀어나오는 낙서. 날씨마다 몇 개씩 더 (PAT_BY_MOOD) */
export const PAT_LINES: PatLine[] = [
  { text: '헤헤, 간지러워.', face: 'giggle', burst: 'note' },
  { text: '쓰다듬어주는 거 좋아.', face: 'love', burst: 'heart' },
  { text: '너도 오늘 수고했어.', face: 'wink', burst: 'sparkle' },
  { text: '잎 하나 더 날 것 같아!', face: 'excited', burst: 'leaf' },
  { text: '고마워. 힘이 나.', face: 'touched', burst: 'heart' },
  { text: '앗, 깜짝이야!', face: 'surprised', burst: 'bang' },
  { text: '어... 부끄러워.', face: 'shy', burst: 'heart' },
  { text: '메롱! 나 잡아봐라.', face: 'tongue', burst: 'note' },
  { text: '너 오늘 좀 멋진데?', face: 'hearteyes', burst: 'heart' },
  { text: '나 어제보다 조금 큰 것 같지?', face: 'proud', burst: 'sparkle' },
  { text: '물 한 모금만...', face: 'blink', burst: 'drop' },
  { text: '흐아암, 졸려...', face: 'sleepy', burst: 'zzz' },
  { text: '한 번 더! 한 번 더!', face: 'excited', burst: 'note' },
  { text: '우리 오늘 뭐 할까?', face: 'wink', burst: 'leaf' },
]

const PAT_BY_MOOD: Record<Emotion, PatLine[]> = {
  1: [
    { text: '비 소리 들려?\n나 이 소리 좋아.', face: 'love', burst: 'drop' },
    { text: '오늘은 같이 웅크리고 있자.', face: 'shy', burst: 'heart' },
  ],
  2: [
    { text: '구름 뒤에 해 숨어 있대.', face: 'wink', burst: 'sparkle' },
    { text: '흐린 날엔 낮잠이 최고야...', face: 'sleepy', burst: 'zzz' },
  ],
  3: [
    { text: '바람 분다~\n잎이 간질간질해!', face: 'giggle', burst: 'leaf' },
    { text: '어디서 좋은 냄새 나는데?', face: 'surprised', burst: 'leaf' },
  ],
  4: [
    { text: '햇빛 따뜻하다.\n광합성 중이야.', face: 'proud', burst: 'sparkle' },
    { text: '오늘 날씨 딱 좋아!', face: 'hearteyes', burst: 'note' },
  ],
  5: [
    { text: '앗 뜨거, 그늘 어디 없나?', face: 'tongue', burst: 'drop' },
    { text: '쨍쨍하다!\n잎 활짝 펼쳐야지.', face: 'excited', burst: 'sparkle' },
  ],
}

/** 오늘 날씨까지 섞어서 하나 고름. 바로 전 말은 다시 안 함 */
export function patLine(mood: Emotion | null, prev?: string): PatLine {
  const pool = [...PAT_LINES, ...(mood ? PAT_BY_MOOD[mood] : [])].filter((l) => l.text !== prev)
  return pool[Math.floor(Math.random() * pool.length)]
}

/** 오늘 날씨 고르는 화면: 고를 때마다 새 잎이 그 날씨에 반응 */
export const CHECKIN_SAYS: Record<0 | Emotion, { text: string; face: Face | null }> = {
  0: { text: '오늘 날씨는 어때?\n하나 골라줘.', face: null },
  1: { text: '비 오는구나.\n나도 같이 웅크리고 있을게.', face: 'shy' },
  2: { text: '흐리구나.\n천천히 가도 돼.', face: 'sleepy' },
  3: { text: '바람 부는구나.\n잎이 간질간질해!', face: 'giggle' },
  4: { text: '맑구나!\n햇빛 같이 쬐자.', face: 'proud' },
  5: { text: '쨍쨍하다!\n나도 신나!', face: 'excited' },
}

/** 누른 채 문지르면 */
export const RUB_LINES: PatLine[] = [
  { text: '히히히, 간지러워!\n그만그만!', face: 'giggle', burst: 'note' },
  { text: '으하하, 거기는 안 돼!', face: 'tongue', burst: 'bang' },
  { text: '간질간질...\n잎이 다 떨려!', face: 'giggle', burst: 'leaf' },
]
export const rubLine = () => RUB_LINES[Math.floor(Math.random() * RUB_LINES.length)]

const GREW: Record<PlantStage, string> = { 씨앗: '나 씨앗이야!', 새싹: '나 새싹 나왔어!', 꽃: '나 꽃 피었어!', 나무: '나 나무 됐어!', 열매: '나 열매 열렸어!' }

const pick = (arr: string[], date: string) => arr[Math.floor(Date.parse(date) / 86400000) % arr.length]


export interface Say {
  text: string
  /** 말풍선을 누르면 갈 곳 */
  to?: string
}

interface HomeCtx {
  date: string
  mood: Emotion | null
  checkedIn: boolean
  doneToday: boolean
  grewTo?: PlantStage | null
  grewToday?: boolean
  away?: number | null
  reflectionDue: boolean
  firstReflection: boolean
  newLetter: boolean
  sentLetterToday: boolean
}

/** 오늘 화면 말풍선. 날씨를 적기 전엔 날씨부터 물어보고, 적고 나면 그 날씨에 맞게 */
export function homeSays(c: HomeCtx): Say {
  if (c.grewTo) return { text: `${GREW[c.grewTo]}\n돌봐줘서 고마워.` }
  if (c.grewToday && c.sentLetterToday) return { text: '편지까지 보냈구나.\n나 조금 자랐어, 고마워!' }
  if (c.grewToday) return { text: '오늘도 돌봐줬구나.\n나 조금 자랐어, 고마워!' }
  if (!c.checkedIn) {
    if (c.away !== null && c.away !== undefined && c.away >= 3) return { text: '왔구나, 보고 싶었어!\n오늘 날씨부터 알려줄래?', to: '/checkin' }
    return { text: pick(timeOfDay() === 'morning' ? ASK_MORNING : ASK, c.date), to: '/checkin' }
  }
  if (c.newLetter) return { text: '바람이 편지 한 통\n데려왔어!', to: '/mail' }
  if (c.reflectionDue && c.firstReflection) return { text: '마음 키 한번 재볼까?\n날씨는 매일,\n키는 한 달에 한 번!', to: '/reflection' }
  if (c.reflectionDue) return { text: `${Number(c.date.slice(5, 7))}월이 됐다!\n이번 달 마음 키 재볼까?`, to: '/reflection' }
  if (c.doneToday && !c.sentLetterToday) return { text: '오늘 네가 듣고 싶었던 말,\n누군가한테 대신 해줄래?', to: '/mail/write' }
  if (c.doneToday) return { text: '오늘 돌봐줘서 고마워.\n내일 또 보자.' }
  if (c.mood) return { text: pick(BY_MOOD[c.mood], c.date) }
  return { text: pick(DAILY, c.date) }
}

/** 다음 단계까지 남은 돌본 날 수를 식물 말로 */
export function untilNext(left: number | null, next?: PlantStage): string {
  if (left === null || !next) return '열매까지 맺었어. 계속 같이 있자.'
  return left === 1 ? `하루만 더 돌봐주면 ${STAGE_ARRIVE[next]}` : `${left}일 더 돌봐주면 ${STAGE_ARRIVE[next]}`
}

/** 기록(달력) 말풍선: 이번 달 날씨 분위기를 보고 한 마디 */
export function calendarSays(checkIns: CheckIn[], now = new Date()): string {
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const byDay = new Map(checkIns.filter((c) => c.date.startsWith(ym)).map((c) => [c.date, c.emotion] as const))
  const moods = [...byDay.keys()].sort().map((d) => byDay.get(d)!)
  if (moods.length === 0) return '이번 달 첫 날씨를\n기다리는 중이야.'
  // 하루 이틀 기록으로 "이번 달은 맑네" 라고 단정하지 않기
  if (moods.length < 3) return '날씨가 며칠 더 쌓이면\n이번 달 얘기를 해줄게.'

  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
  const recent = moods.slice(-3)
  const before = moods.slice(-6, -3)
  const all = avg(moods)

  if (before.length && avg(recent) - avg(before) >= 1) return '요즘 점점 개고 있네.\n이대로 천천히 가자.'
  if (all <= 2.4) return '이번 달은 조금 흐리네.\n그래도 괜찮아. 흐린 날이 있어야\n맑은 날이 반가운 법!'
  if (all >= 3.8) return '이번 달은 꽤 맑네.\n햇빛 같은 날이 많았어!'
  return '이번 달은 맑았다 흐렸다 하네.\n날씨처럼 마음도 바뀌는 거야.'
}

/** 마음 키 재기(주간 돌아보기, GT-C01~04) 화면 맨 위 말. 날씨(매일 기분)와 다른 점을 식물 키 재기로 */
export function reflectionSays(first: boolean): string {
  return first
    ? '키는 한 달에 한 번 재.\n오늘 재두고\n다음 달에 비교해보자!'
    : '한 달 만에 마음 키 재는 날!\n지난달 표시도 같이 보여줄게.'
}

/** 미션 화면 말풍선: 오늘 날씨를 짚어주고 미션 권하기 */
export function missionSays(mood: Emotion | null, invite: string): string {
  if (!mood) return invite
  const lead: Record<Emotion, string> = {
    1: '오늘은 비 오는 날이구나.',
    2: '오늘은 흐린 날이구나.',
    3: '오늘은 바람 부는 날이구나.',
    4: '오늘은 맑은 날이구나.',
    5: '오늘은 쨍쨍한 날이구나!',
  }
  return `${lead[mood]}\n${invite.replace(/^오늘은 /, '')}`
}
