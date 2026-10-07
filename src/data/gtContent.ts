/*
  그린테라피 제공 콘텐츠 (2026-10-07 전달: 참여자변화 측정도구·운영자대시보드 엑셀)
  ※ 그린테라피 안내: 테크포임팩트 MVP 기획·개발 목적 외 재배포·활용 금지.
     외부 공개 전에는 그린테라피 동의를 받거나 이 파일을 예시 값으로 바꿀 것.
  앱에서는 최소한만 쓴다: 프로그램 이름·분류, 공통 문항 4개, 5단계 경험 이름.
*/

export interface Program {
  id: string
  name: string
  category: string // 표준 목적 카테고리
  multi: boolean // 다회형 여부
}

export const PROGRAMS: Program[] = [
  { id: 'PG001', name: '허브로 감정환기하기', category: '마음돌봄', multi: false },
  { id: 'PG002', name: '나의 수호식물', category: '자기이해', multi: false },
  { id: 'PG003', name: '그로잉투게더', category: '성장', multi: false },
  { id: 'PG004', name: '베러투게더', category: '관계', multi: false },
  { id: 'PG005', name: 'The Moment', category: '마음돌봄', multi: false },
  { id: 'PG006', name: '동반식물', category: '관계', multi: false },
  { id: 'PG007', name: '나를 닮은 식물', category: '자기이해', multi: false },
  { id: 'PG008', name: '계절꽃으로 만나는 나', category: '자기이해', multi: false },
  { id: 'PG009', name: '플라워도시락으로 가까워지기', category: '관계', multi: false },
  { id: 'PG010', name: '나를 돌보는 Me Time', category: '마음돌봄', multi: false },
  { id: 'PG011', name: '나만의 강점찾기', category: '자기이해', multi: false },
  { id: 'PG012', name: '식물로 배우는 마음의 거리', category: '관계', multi: false },
  { id: 'PG013', name: '향기로 소환되는 추억', category: '마음돌봄', multi: false },
  { id: 'PG014', name: '정원사의 봄', category: '자연연결', multi: false },
  { id: 'PG015', name: '플로깅과 마인드풀니스', category: '마음돌봄', multi: false },
  { id: 'PG016', name: '초록산책', category: '자연연결', multi: false },
  { id: 'PG017', name: '크리스마스 힐링', category: '성장', multi: false },
  { id: 'PG018', name: '자기자비', category: '마음돌봄', multi: false },
  { id: 'PG019', name: '고유한 나', category: '자기이해', multi: false },
  { id: 'PG020', name: '부끄럼쟁이 친구와 친구되기', category: '관계', multi: false },
  { id: 'PG021', name: '숲 속 보물상자', category: '자연연결', multi: false },
  { id: 'PG022', name: '그린샤워', category: '마음돌봄', multi: false },
  { id: 'PG023', name: '나의 수호식물2', category: '자기이해', multi: false },
  { id: 'PG024', name: '마이 유니버스', category: '삶의 방향', multi: false },
  { id: 'PG025', name: '감정 라벨링', category: '마음돌봄', multi: false },
  { id: 'PG026', name: '슬기로운 식물생활', category: '생활역량', multi: true },
  { id: 'PG027', name: '숲, 나를 비추다', category: '성장', multi: true },
  { id: 'PG028', name: '마음나이테', category: '성장', multi: true },
  { id: 'PG029', name: '향기나는 숲', category: '자연연결', multi: false },
  { id: 'PG030', name: '마음의 씨앗', category: '성장', multi: true },
  { id: 'PG031', name: '온보딩', category: '삶의 방향', multi: false },
  { id: 'PG032', name: '직업체험', category: '삶의 방향', multi: false },
]

export function getProgram(id: string | null | undefined): Program | undefined {
  return PROGRAMS.find((p) => p.id === id)
}

/** 마음 돌아보기: 공통 핵심성과 4영역에서 1문항씩 (5점 리커트, 시작·2주 뒤 동일 문항 반복) */
export const REFLECTION_QUESTIONS: { id: string; area: string; text: string }[] = [
  { id: 'GT-C01', area: '마음상태', text: '지금 내 마음이 비교적 편안하다.' },
  { id: 'GT-S03', area: '자기이해', text: '나는 지금 나에게 무엇이 필요한지 알고 있다.' },
  { id: 'GT-M03', area: '마음돌봄', text: '나는 힘들 때 나를 위해 작은 돌봄을 실천할 수 있다.' },
  { id: 'GT-R01', area: '연결감', text: '나는 누군가와 마음을 나눌 수 있다고 느낀다.' },
]

export const LIKERT_LABELS = ['전혀 아니에요', '아닌 편이에요', '보통이에요', '그런 편이에요', '매우 그래요']

/** 2주 뒤 다시 돌아보기 (측정체계의 "사후 + 2~4주 추적") */
export const FOLLOWUP_AFTER_DAYS = 14
