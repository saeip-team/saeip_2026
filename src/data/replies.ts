// 바람 편지 답장: 편지를 읽고 새 잎이 그 편지에 맞는 답장 세 개를 골라줌 (매번 다름)
// 편지에 나온 말(쉬어, 물, 바람, 지쳤어, 우리…)로 주제를 찾고, 주제마다 어울리는 한 마디 + 아이콘을 꺼냄
// 같은 편지는 늘 같은 세 개 (편지 id 로 고정). 첫 번째가 제일 잘 맞는 것이라 미리 골라둠
// TODO(개발): 실서비스는 서버에서 문장 분석(감정, 의도)으로. 지금은 낱말 매칭
import type { LetterReply, ReplyIcon, ReplyOption } from './types'

type Theme = { words: string[]; replies: ReplyOption[] }

const THEMES: Theme[] = [
  // 보낸 사람도 힘든 날
  {
    words: ['지쳤', '지쳐', '힘들', '힘든', '버거', '우울', '외로', '눈물', '피곤', '못 자', '불안', '아파'],
    replies: [
      { text: '토닥토닥', icon: 'cloud' },
      { text: '너도 꼭 쉬어', icon: 'mist' },
      { text: '같이 버티자', icon: 'tree' },
      { text: '내가 응원할게', icon: 'sun' },
    ],
  },
  // 같은 처지, 함께
  {
    words: ['우리', '나도', '둘 다', '혼자 아니', '같이', '너처럼', '나처럼', '여기 있어'],
    replies: [
      { text: '나도 그래', icon: 'cloud' },
      { text: '혼자 아니네', icon: 'flower' },
      { text: '같이 크자', icon: 'sprout' },
      { text: '든든해', icon: 'tree' },
    ],
  },
  // 칭찬
  {
    words: ['잘한', '잘했', '대단', '수고', '버틴', '버텼'],
    replies: [
      { text: '칭찬 고마워', icon: 'sun2' },
      { text: '너도 잘했어', icon: 'sun' },
      { text: '조금 뿌듯해', icon: 'flower' },
    ],
  },
  // 쉬어, 천천히
  {
    words: ['쉬어', '쉬는', '천천히', '괜찮', '느려도', '가벼'],
    replies: [
      { text: '천천히 갈게', icon: 'sprout' },
      { text: '숨 돌렸어', icon: 'wind' },
      { text: '마음 놓였어', icon: 'mist' },
    ],
  },
  { words: ['바람', '창문', '환기'], replies: [{ text: '창문 열었어!', icon: 'wind' }, { text: '바람 맞고 올게', icon: 'wind' }] },
  { words: ['물 ', '물을', '마셔', '마셨'], replies: [{ text: '물 마셨어!', icon: 'water' }, { text: '한 컵 할게', icon: 'water' }] },
  { words: ['먹어', '맛있', '밥', '간식'], replies: [{ text: '맛있는 거 먹을래', icon: 'fruit' }, { text: '배고파졌어', icon: 'fruit' }] },
  { words: ['햇빛', '햇살', '맑'], replies: [{ text: '햇빛 쬘게', icon: 'sun' }] },
  { words: ['흐린', '흐려', '비가', '비 오', '우산'], replies: [{ text: '흐려도 괜찮지', icon: 'cloud' }, { text: '비 그치면 보자', icon: 'mist' }] },
  { words: ['새싹', '자라', '식물', '잎', '꽃'], replies: [{ text: '같이 자라자', icon: 'sprout' }, { text: '꽃 피우자', icon: 'flower' }] },
  // 해보라는 팁
  { words: ['해봐', '해 봐', '맞아봐', '도움이', '추천'], replies: [{ text: '지금 해볼게', icon: 'seed' }, { text: '좋은 방법이다', icon: 'sun' }] },
]

// 딱 맞는 주제가 모자라면 여기서 채움
const BASE: ReplyOption[] = [
  { text: '고마워', icon: 'sprout' },
  { text: '힘이 됐어', icon: 'sun' },
  { text: '따뜻하다', icon: 'sun2' },
  { text: '웃었어', icon: 'flower' },
  { text: '이 말 필요했어', icon: 'seed' },
]

const hash = (t: string) => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)

/** 이 편지에 어울리는 답장 세 개 (제일 잘 맞는 것부터) */
export function replyOptions(text: string, seed = text): ReplyOption[] {
  const h = hash(seed)
  const matched = THEMES.map((t, i) => ({ t, i, score: t.words.filter((w) => text.includes(w)).length }))
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
  const out: ReplyOption[] = []
  const add = (r: ReplyOption) => {
    if (out.length < 3 && !out.some((o) => o.text === r.text)) out.push(r)
  }
  for (const { t, i } of matched) add(t.replies[(h + i) % t.replies.length])
  // 주제 하나에서 두 번째 답장도 꺼내볼 여지
  for (const { t, i } of matched) add(t.replies[(h + i + 1) % t.replies.length])
  for (let k = 0; out.length < 3 && k < BASE.length; k++) add(BASE[(h + k) % BASE.length])
  return out
}

// 예전에 저장된 답장(고마워, 나도 그래, 힘내)은 아이콘이 없어서 여기서 채움
const LEGACY: Record<string, ReplyIcon> = { 고마워: 'sprout', '나도 그래': 'cloud', 힘내: 'sun' }
export const replyIcon = (r: LetterReply): ReplyIcon => r.icon ?? LEGACY[r.mark] ?? 'sprout'
