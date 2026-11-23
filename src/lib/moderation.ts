/*
  커뮤니티 글 자동 검열: 남의 번호·개인정보·욕설을 찾아서 *** 로 가림
  - 올리기/고치기 전에 화면에서 먼저 보여주고(무엇이 가려지는지), 서버(0005_posts_moderation.sql)에서도 한 번 더 가림
  - 너무 넓게 잡으면 일상 말도 걸리니 분명한 것만 (예: '미친' 은 빼고 '미친놈'만, '꺼져'는 '불이 꺼져' 때문에 뺌)
*/
export type Flag = '번호' | '연락처·링크' | '주소' | '욕설'

// 순서 중요: 주민번호 → 전화 → 계좌 → 긴 숫자 (먼저 가린 건 다시 안 잡힘)
const PATTERNS: { flag: Flag; re: RegExp }[] = [
  { flag: '번호', re: /\d{6}[-\s]?[1-4]\d{6}/g }, // 주민등록번호
  { flag: '번호', re: /(?:\+?82[-.\s]?0?|0)1[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/g }, // 휴대폰 (+82 10 … 포함)
  { flag: '번호', re: /0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}/g }, // 일반 전화
  { flag: '번호', re: /\d{2,6}-\d{2,6}-\d{2,8}/g }, // 계좌번호 등
  { flag: '번호', re: /\d{8,}/g }, // 길게 이어진 숫자
  { flag: '연락처·링크', re: /[\w.+-]+@[\w-]+\.[\w.-]+/g }, // 이메일
  { flag: '연락처·링크', re: /(?:https?:\/\/|www\.)\S+|open\.kakao\.com\S*/gi }, // 링크, 오픈채팅
  { flag: '연락처·링크', re: /(?:카톡|카카오톡|카카오|오픈채팅|인스타|인스타그램|텔레그램|라인|instagram|kakao)\s*(?:아이디|id)?\s*[:：]\s*@?[\w.]{2,}/gi }, // "카톡 아이디: abc"
  { flag: '연락처·링크', re: /(?<![\w])@[A-Za-z0-9_.]{3,}/g }, // @아이디
  // 도로명 주소. '산책길 10분'처럼 뒤에 단위가 붙으면 주소 아님
  { flag: '주소', re: /[가-힣\d]+(?:로|길)\s?\d+(?:-\d+)?(?:번길\s?\d+)?(?!\d|\s?(?:분|시간|초|km|m|미터|킬로|개|번|걸음|바퀴|일|살|층|도|%|ml|원|가|출구))/g },
  { flag: '주소', re: /\d+\s?동\s?\d+\s?호/g }, // 101동 1004호
]

// 욕설: 글자 사이에 띄어쓰기·기호·숫자를 끼워 넣어도 잡히게
const PROFANITY = [
  '씨발', '시발', '씨빨', '씨팔', '시팔', 'ㅅㅂ', 'ㅆㅂ', '병신', '븅신', 'ㅂㅅ', '개새끼', '개색기', '개새기', '좆', 'ㅈ같', '존나', 'ㅈㄴ',
  '지랄', 'ㅈㄹ', '미친놈', '미친년', '미친새끼', '닥쳐', '염병', '엠창', '느금마', '니애미', '니미럴', '썅', '쌍년', '걸레같', '찐따',
  'fuck', 'shit', 'bitch',
]
const SEP = '[\\s\\W_\\d]*'
const PROFANITY_RE = new RegExp(PROFANITY.map((w) => [...w].map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(SEP)).join('|'), 'gi')

export interface Moderation {
  flags: Flag[]
  /** 걸린 부분을 *** 로 바꾼 글 */
  masked: string
}

export function moderate(text: string): Moderation {
  const flags = new Set<Flag>()
  let out = text
  for (const { flag, re } of PATTERNS) {
    out = out.replace(re, () => {
      flags.add(flag)
      return '***'
    })
  }
  out = out.replace(PROFANITY_RE, (m) => {
    flags.add('욕설')
    return '*'.repeat(Math.max(2, [...m.replace(/[\s\W_\d]/g, '')].length))
  })
  return { flags: [...flags], masked: out }
}
