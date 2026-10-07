// 데이터 모델 v2
// 기준: 문제정의·기획 워크시트(9월) MVP 기능 + 그린테라피 측정체계(01·02 엑셀, 2026-10-07 전달)

/** 활동 체계 (WBS 10/7~10/13 "TOUCH·NOTICE·EXPERIENCE·CONNECT" — 세부 정의는 팀 확정 후 교체) */
export type ActivityType = 'TOUCH' | 'NOTICE' | 'EXPERIENCE' | 'CONNECT'

/** 1~5 점수 (편안함·의미도·마음 돌아보기 문항 공통) */
export type Score = 1 | 2 | 3 | 4 | 5

/** 오늘의 에너지 수준 */
export type Energy = 1 | 2 | 3

/** 지금 필요한 활동 방식 */
export type Need = 'rest' | 'refresh' | 'tidy' | 'connect'

export interface User {
  nickname: string
  preferredTypes: ActivityType[]
  programId: string | null // 참여한 그린테라피 프로그램 (PG001 등), 모르면 null
  workshopCode: string
  shareConsent: boolean
  createdAt: string // ISO, "워크숍 후 N일째" 기준
}

export interface CheckIn {
  id: string
  date: string // YYYY-MM-DD (로컬 날짜)
  feelings: string[] // 감정카드 (최대 2개)
  calm: Score // 지금 마음이 얼마나 편안한지 (GT-C01 편안함과 같은 축)
  energy: Energy
  need: Need
  memo: string
  createdAt: string // ISO
}

export interface Mission {
  id: string
  title: string
  type: ActivityType
  week: number
  effort: Energy // 필요한 에너지 (1 가벼움 ~ 3 조금 움직임)
  needs: Need[] // 어떤 필요에 잘 맞는지 (추천에 사용)
  minutes: number
  description: string
}

export interface MissionLog {
  id: string
  missionId: string
  calmBefore: Score | null // 그날 체크인이 없으면 null
  calmAfter: Score
  meaning: Score // 활동 의미도 (GT-E02 의미성과 같은 축)
  photo: string | null // 작은 data URL, 너무 크면 저장하지 않음
  memo: string
  completedAt: string // ISO
}

/** 마음 돌아보기 (그린테라피 공통 핵심성과 4영역 축약) — 시작할 때 1번, 2주 뒤 1번 */
export type ReflectionKind = 'start' | 'followup'

export interface Reflection {
  id: string
  kind: ReflectionKind
  answers: Record<string, Score> // 문항 ID → 점수
  createdAt: string
}

export type PlantStage = '씨앗' | '새싹' | '꽃' | '나무' | '열매'

export interface Plant {
  stage: PlantStage
  points: number
}

export interface Post {
  id: string
  missionLogId: string | null // 가짜 게시글은 null
  author: string
  missionTitle: string
  calmAfter: Score
  memo: string
  photo: string | null
  createdAt: string // ISO
  empathyCount: number
  empathizedByMe: boolean
}
