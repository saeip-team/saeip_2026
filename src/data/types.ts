import type { TimeOfDay } from './time'
// 데이터 모델 (플랜 v1 3절 = 진행보고서 "수집할 데이터 항목" 초안)
// 그린테라피 측정체계(01.gt_참여자변화 측정도구, 02.gt_운영자대시보드) 필드와 맞춤

export type Category = '식물' | '대화' | '감각' | '산책'

/** 온보딩에서 고르는 선호 활동 */
export type Activity = Category

/** 감정 1(많이 힘듦) ~ 5(아주 좋음) */
export type Emotion = 1 | 2 | 3 | 4 | 5

/** 1~5 리커트 응답 */
export type Likert = 1 | 2 | 3 | 4 | 5

export type PlantKind = '다육' | '허브' | '관엽' | '꽃' | '나무' | '모르겠어'

export interface MyPlant {
  name: string
  kind: PlantKind
  since: string // YYYY-MM-DD 데려온 날
}

/** 그린테라피와 나누는 항목 (11/7 회의: 가입 때 묻고, 나 탭에서 항목별로 언제든 바꿈)
 *  - weather: 날씨(감정)와 감정 이름  - scores: 의미도·마음 점수·마음 키 재기
 *  - text: 한 줄 메모·느낀 점  - drawing: 그림  - photo: 사진
 *  동의 안 한 항목은 서버에 아예 보내지 않음 (data/sync.ts). 편지·커뮤니티 글은 원래 남에게 보내는 것이라 동의 항목이 아님 */
export interface Consent {
  weather: boolean
  scores: boolean
  text: boolean
  drawing: boolean
  photo: boolean
}
export type ConsentKey = keyof Consent
export const CONSENT_ALL: Consent = { weather: true, scores: true, text: true, drawing: true, photo: true }
export const CONSENT_NONE: Consent = { weather: false, scores: false, text: false, drawing: false, photo: false }

export interface User {
  nickname: string
  preferredActivities: Activity[]
  /** 지금 돌보는 식물이 있는지. 없으면 식물 필요 미션을 뒤로 (내 식물을 등록하면 true) */
  hasPlant: boolean
  /** 내 식물 (워크숍에서 데려온 식물 등). 미션 문구에 이름이 들어감 */
  plant?: MyPlant | null
  workshopCode: string
  /** 그린테라피와 나누는 항목별 동의 (이전 버전의 shareConsent: boolean 은 getUser 에서 변환) */
  consent: Consent
  /** 설문지에 적는 참여자 번호 (4자, 기기가 바뀌어도 사람 단위로 묶기). 온보딩 때 만들어짐 */
  participantCode?: string
  /** 워크숍 코드가 유효해 참여자로 확인됐는지 (서버가 판정, 서버 없으면 코드 입력 여부) */
  isParticipant?: boolean
  /** 글씨 크게 보기 (화면 전체 약 1.15배) */
  largeText: boolean
  /** 효과음·BGM */
  sound?: boolean
  /** 오른쪽 위 사용법 ? 버튼 (기본 보임, 프로필에서 끔) */
  showHelp?: boolean
  createdAt: string // ISO
}

/** ① 감정체크인 (GT 공통 진입 경험) */
export interface CheckIn {
  id: string
  date: string // YYYY-MM-DD (로컬 날짜)
  emotion: Emotion
  /** 감정에 붙인 이름 (현재 감정 알아차림) */
  feelings: string[]
  memo: string
  createdAt: string // ISO
}

/** GT 5단계 경험: 발견하기 → 돌아보기 → 나누기 → 표현하기 → 이어가기 */
export type ExperienceStep = '발견하기' | '돌아보기' | '나누기' | '표현하기' | '이어가기'

/** 미션 가이드의 한 장면 (시작 후 한 장씩 넘김) */
export type GuideStep =
  /** 숨 고르기 (워크숍 앞단 감정체크인처럼 잠깐 멈추기) */
  | { kind: 'breathe'; text: string; breaths: number }
  /** 시간 재며 하기. cues 가 시간에 맞춰 하나씩 바뀜. checklist 는 타이머가 가는 동안 하면서 보는 것 (산책 중 찾을 것 등) */
  | { kind: 'timer'; text: string; seconds: number; cues: string[]; eyesClosed?: boolean; pocket?: boolean; checklist?: string[] }
  /** 시간 없이 하는 일. 체크리스트는 도움용(안 눌러도 넘어감)
   *  한 항목 안의 \n 은 체크 칸 하나에 여러 줄 (예: 흙이 말랐으면 / 축축하면) */
  | { kind: 'do'; text: string; checklist?: string[]; copyText?: string }

export interface Mission {
  id: string
  title: string
  category: Category
  week: number
  minutes: number
  /** 식물이 있어야 할 수 있는 미션 */
  needsPlant: boolean
  /** 이 시간대에만 권함 (밖에 나가거나 해가 필요한 미션). 없으면 언제든 */
  times?: TimeOfDay[]
  /** 이 시간대에 특히 잘 맞음 (추천할 때 조금 앞으로) */
  bestAt?: TimeOfDay
  description: string
  /** 준비물, 장소: 시작 전에 "지금 할 수 있나" 판단용. 필요 없으면 비워둠 (장소는 정해진 곳이 있을 때만) */
  prep?: string
  place?: string
  /** 발견하기 단계 안내 */
  guide: GuideStep[]
  /** 새 잎이 권하는 한 마디 ({plant} = 내 식물 이름) */
  invite: string
  /** 돌아보기: 스스로에게 던지는 질문 */
  reflect: string
  /** 그림 칸에서 뭘 그릴지 (뜬금없지 않게 미션과 이어지는 한 마디) */
  draw?: string
  /** 일상에서 이어가기: 앱 없이 내일 해볼 한 가지 (미션 끝 화면. 설문: 실제 마음돌봄 활동과의 연결) */
  dailyTip?: string
  /** 연결된 그린테라피 프로그램 (PG ID) */
  programId?: string
}

export interface MissionLog {
  id: string
  missionId: string
  emotionBefore: Emotion | null // 그날 체크인이 없으면 null
  /** 해본 뒤 날씨. 자동으로 적어둔 기록(auto)은 null */
  emotionAfter: Emotion | null
  /** 타이머가 끝나고 오래 돌아오지 않아 앱이 대신 "한 걸로" 적어둔 기록 (store.settleStaleGuide) */
  auto?: boolean
  /** 미션 끝 "얼마나 의미 있었어?" 1~5 (안 고르고 넘어가거나 자동 기록이면 null) */
  meaning: Likert | null
  /** 미션 끝 "마음은 괜찮아?" 1~5 */
  okay: Likert | null
  /** 돌아보기 질문에 대한 답 */
  reflection: string
  photo: string | null // 작은 data URL, 너무 크면 저장하지 않음
  /** photo 가 그린 그림인지 찍은 사진인지 (동의 항목이 다름) */
  photoKind?: 'draw' | 'photo'
  memo: string
  shared: boolean
  /** 실제로 거친 GT 경험 단계 (운영자 화면 "단계별 참여") */
  steps: ExperienceStep[]
  /** 건너뛴 장면 (타이머 없이, 느낀 점 안 씀, 그림·사진 안 남김, 점수 안 남김)
   *  건너뛰기만으로 선호가 낮다고 보지 않기 위해 맥락(entry, 같은 날 몰아서 했는지)과 같이 봄 (운영자 화면) */
  skipped?: SkipKind[]
  /** 어디서 들어와 시작했나: 추천(오늘의 미션) / 목록 / 하던 거 이어서 */
  entry?: MissionEntry
  completedAt: string // ISO
}

export type SkipKind = 'timer' | 'reflect' | 'express' | 'rate'
export type MissionEntry = 'recommend' | 'list' | 'continue'

/** 주간 마음 돌아보기 — GT 공통 핵심성과 문항(GT-C01~C04) 반복 측정. 첫 응답이 사전값 */
export interface WeeklyReflection {
  id: string
  date: string
  answers: Record<string, Likert>
  createdAt: string
}

/** 그린테라피 Growth Icon 5단계 */
export type PlantStage = '씨앗' | '새싹' | '꽃' | '나무' | '열매'

export interface Plant {
  stage: PlantStage
  points: number
}

/** 커뮤니티 글 (11/7 회의: 100자 + 그림이나 사진 1장. 닉네임만, 프로필·댓글 없음. 참여자/비참여자 배지) */
export interface Post {
  id: string
  /** 서버 user id (내 글인지 판단). 목 데이터는 null */
  authorId: string | null
  author: string // 닉네임
  text: string // ≤ 100자
  /** 이미지 URL (Storage 공개 주소) 또는 data URL */
  image: string | null
  imageKind?: 'draw' | 'photo' | null
  isParticipant: boolean
  createdAt: string // ISO
  /** 글쓴이가 고친 시각 (고친 적 없으면 없음) */
  editedAt?: string | null
  empathyCount: number
  empathizedByMe: boolean
}

/** 우체통 바람 편지 (Kind Words, Slowly, 온기우편함 참고). 오늘 내가 듣고 싶었던 말을 누군가에게 대신 해주기 (11/7: 날씨 무관, 검수 뒤 배달) */
export type Stamp = 'sprout' | 'sun' | 'water' | 'cloud' | 'wind' | 'flower'

/** 답장 아이콘 (그린테라피 아이콘 중) */
export type ReplyIcon = 'sprout' | 'seed' | 'water' | 'sun' | 'sun2' | 'cloud' | 'mist' | 'wind' | 'flower' | 'tree' | 'fruit'
/** 답장 하나: 편지 내용을 보고 고른 짧은 한 마디 + 아이콘 (data/replies.ts) */
export interface ReplyOption {
  text: string
  icon: ReplyIcon
}

/** 답장은 고른 한 마디만 (말로 번지지 않게) */
export interface LetterReply {
  /** 고른 한 마디 */
  mark: string
  icon?: ReplyIcon
  at: string
}

/** 검수 상태 (11/7 회의: 검수를 거쳐 전달. 금칙어는 자동으로 pending → 운영자 확인) */
export type LetterStatus = 'pending' | 'approved' | 'rejected'

/** 내가 보낸 바람 편지 */
export interface SentLetter {
  id: string
  text: string
  stamp: Stamp
  sentAt: string
  /** 쓴 날의 날씨 (기록용. 11/7 회의 이후 매칭엔 안 씀) */
  weather?: Emotion | null
  /** 서버 검수 상태. 서버 없으면 undefined (= 바로 보낸 걸로 침) */
  status?: LetterStatus
  /** 누군가에게 배달됐는지 */
  delivered?: boolean
  reply?: LetterReply
}

/** 바람이 데려온 편지 (누군가가 보낸 것, 하루 한 통) */
export interface InboxLetter {
  id: string
  /** 서버 배달 id (답장·숨김 갱신용). 목 데이터는 없음 */
  deliveryId?: number
  text: string
  stamp: Stamp
  /** 보낸 사람이 그날 고른 날씨 (시드 편지는 없음. 11/7 이후 매칭엔 안 씀, 표시용) */
  weather?: Emotion | null
  arrivedAt: string
  read?: boolean
  myReply?: LetterReply
  hidden?: boolean
}

/** 느린 편지: 30일 뒤의 나에게 */
export interface SelfLetter {
  id: string
  text: string
  writtenAt: string
  openAt: string
}
