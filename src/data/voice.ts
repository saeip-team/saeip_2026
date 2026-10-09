// 새 잎(새싹)이 하는 말 — 앱이 설명하는 대신 식물이 한 마디. 짧게, 다정하게, 판단하지 않게.
// 화면마다 안내문을 붙이지 않고 이 말 하나로 대신함. 문구는 새로 쓴 것. 그린테라피 검수 후 교체·추가
import type { Face } from '../components/PlantFace'
import { STAGE_ARRIVE } from './plant'
import type { CheckIn, Emotion, PlantStage } from './types'

const DAILY = [
  '잎은 하루에 조금씩만 자라.\n오늘도 조금이면 충분해.',
  '흐린 날에도 뿌리는 자라.\n안 보여도 괜찮아.',
  '쉬는 것도 자라는 거야.\n나 지금 쉬는 중.',
  '옆 잎이랑 비교 안 해.\n나는 나대로 자라.',
  '다 피지 않아도 예뻐.\n봉오리도 꽃이야.',
  '느려도 돼.\n나도 엄청 느려.',
]
const ASK = ['오늘 날씨부터 알려줄래?\n여기 눌러서 골라줘.', '오늘 마음 날씨는 어때?\n하나만 골라줘.', '좋은 아침!\n오늘 날씨 먼저 적어줄래?']
// 날씨를 적고 나면 먼저 그 날씨를 짚어주고("오늘은 ~ 날이구나"), 다음 줄에 한 마디
const BY_MOOD: Record<Emotion, string[]> = {
  1: ['오늘은 비 오는 날이구나.\n아무것도 안 해도 괜찮아.', '오늘은 비 오는 날이구나.\n나 옆에 있을게.', '오늘은 비 오는 날이구나.\n뿌리는 알아서 자라. 쉬어도 돼.'],
  2: ['오늘은 흐린 날이구나.\n작은 거 하나면 충분해.', '오늘은 흐린 날이구나.\n천천히 가도 괜찮아.', '오늘은 흐린 날이구나.\n빛은 조금씩 들어올 거야.'],
  3: ['오늘은 바람 부는 날이구나.\n흔들려도 괜찮아.', '오늘은 바람 부는 날이구나.\n그냥 그런 날도 하루야.'],
  4: ['오늘은 맑은 날이구나.\n그 마음 오래 갔으면.', '오늘은 맑은 날이구나.\n나도 기분 좋아!'],
  5: ['오늘은 쨍쨍한 날이구나!\n햇빛 같이 쬐자.', '오늘은 쨍쨍한 날이구나!\n잎이 반짝반짝해.'],
}


/** 새 잎을 톡 누르면 (쓰다듬기) */
/** 새 잎을 쓰다듬으면 하는 말 + 그때 표정 (components/PlantFace) */
export const PAT_LINES: { text: string; face: Face }[] = [
  { text: '헤헤, 간지러워.', face: 'giggle' },
  { text: '쓰다듬어주는 거 좋아.', face: 'love' },
  { text: '너도 오늘 수고했어.', face: 'wink' },
  { text: '잎 하나 더 날 것 같아!', face: 'excited' },
  { text: '고마워. 힘이 나.', face: 'touched' },
]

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
    return { text: pick(ASK, c.date), to: '/checkin' }
  }
  if (c.newLetter) return { text: '바람이 편지 한 통\n데려왔어!', to: '/mail' }
  if (c.reflectionDue && c.firstReflection) return { text: '마음 키 한번 재볼까?\n날씨는 오늘, 키는 요즘의 나야.', to: '/reflection' }
  if (c.reflectionDue) return { text: '일주일 지났다!\n마음 키 다시 재볼까?', to: '/reflection' }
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
    ? '날씨는 오늘 기분,\n키는 요즘의 나야.\n오늘 재두고 나중에 비교해보자.'
    : '일주일 만에 마음 키 재는 날!\n지난번 표시도 같이 보여줄게.'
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
