import type { BrandIconName } from '../components/BrandIcon'
import type { Activity, Category, Mission, Post } from './types'

// 온보딩·마이에서 고르는 선호 활동
export const ACTIVITIES: Activity[] = ['식물', '산책', '감각', '대화']

// 카테고리 표현: 그린테라피 Nature Icon (잉크)
export const CATEGORY_META: Record<Category, { icon: BrandIconName; hint: string }> = {
  식물: { icon: 'water', hint: '돌보고 들여다보기' },
  산책: { icon: 'cloud', hint: '걸으면서 환기' },
  감각: { icon: 'sun', hint: '향, 빛, 촉감' },
  대화: { icon: 'wind', hint: '누군가랑 얘기' },
}

export const CURRENT_WEEK = 1

// 이번 주 미션 — 그린테라피 프로그램(PG)의 "이어가기"를 일상 크기로 줄인 것.
// guide = 시작 후 한 장면씩 넘기는 안내. 돌아보기·표현하기·날씨는 모든 미션 공통이라 화면에서 자동으로 붙음
// 실제 목록·주차 편성은 그린테라피와 협의 후 교체. 질문 DB 등 IP 는 넣지 않고 공개된 프로그램 소개 수준만 참고
export const MISSIONS: Mission[] = [
  {
    id: 'm1',
    title: '잎 하나 들여다보기',
    category: '식물',
    week: 1,
    minutes: 1, // 타이머(60초)와 맞춤. 설문: "5분이라더니 1분 타이머"
    needsPlant: false,
    bestAt: 'night',
    programId: 'PG007',
    description: '집이든 길가든, 잎 하나 골라서 가까이 들여다보자.\n내 식물 아니어도 돼',
    prep: '잎 하나',
    invite: '오늘은 잎 하나 가만히 들여다볼까?',
    reflect: '그 잎이랑 나랑\n닮은 데가 있다면?',
    draw: '아까 본 잎,\n생각나는 대로 따라 그려봐',
    dailyTip: '내일 길 가다 잎 하나 보이면, 3초만 멈춰서 색이 몇 가지인지 세어봐.',
    guide: [
      { kind: 'breathe', text: '잎 보기 전에,\n숨부터', breaths: 2 },
      {
        kind: 'timer',
        text: '잎 하나만 가만히 봐',
        seconds: 60,
        cues: ['잎 하나 손바닥에', '색은 몇 가지?', '손끝으로 결 따라가기', '가장자리는 어떤 모양?', '빛에 비춰보면?'],
      },
    ],
  },
  {
    id: 'm2',
    title: '10분 초록산책',
    category: '산책',
    week: 1,
    minutes: 10,
    needsPlant: false,
    times: ['morning', 'day'],
    programId: 'PG016',
    description: '딱 10분만 걷자.\n빨리 안 걸어도 돼',
    prep: '편한 신발',
    place: '밖',
    invite: '오늘은 10분만 같이 걸을까?',
    reflect: '걷고 나니\n어디가 좀 풀렸지?',
    draw: '걷다가 찾은\n초록 하나 그려줘',
    dailyTip: '내일 집에 가는 길, 한 블록만 돌아서 걸어봐. 초록 하나 찾으면 성공.',
    guide: [
      // 걷기 전에 따로 확인하지 않고, 타이머가 가는 동안 걸으면서 하나씩 체크
      {
        kind: 'timer',
        text: '천천히 걷고 와',
        seconds: 600,
        pocket: true,
        cues: ['천천히 출발', '걸으면서 하나씩 찾아봐', '이제 돌아가는 길'],
        checklist: ['어제랑 달라진 초록 하나 찾기', '발바닥 느낌', '들리는 소리 세 개'],
      },
    ],
  },
  {
    id: 'm3',
    title: '흙 만져보고 물 주기',
    category: '식물',
    week: 1,
    minutes: 5,
    needsPlant: true,
    bestAt: 'morning',
    programId: 'PG003',
    description: '워크숍에서 데려온 그 식물 돌보기.\n흙이 말랐을 때만 물 주면 돼',
    prep: '내 식물, 물',
    invite: '오늘은 {plant} 흙 한번 만져볼까?',
    reflect: '식물한테 해준 거 중에\n나한테도 필요한 건?',
    draw: '오늘 내 식물 얼굴\n그려줘',
    dailyTip: '물 주기 전엔 늘 흙부터 만져봐. 손가락 한 마디면 돼.',
    guide: [
      { kind: 'breathe', text: '식물 앞에서\n숨 한 번', breaths: 1 },
      { kind: 'do', text: '손가락 한 마디만큼\n흙에 쏙', checklist: ['말랐으면 화분 밑으로 나올 때까지 물\n축축하면 오늘은 물 패스', '시든 잎 있으면 살살 정리', '새 잎 났나 찾아보기'] },
    ],
  },
  {
    id: 'm4',
    title: '꽃잎 하나 간직하기', // 예전 이름 '오늘의 순간 간직하기'는 뭘 하는 건지 안 보여서 바꿈
    category: '감각',
    week: 1,
    minutes: 10,
    needsPlant: false,
    times: ['morning', 'day'],
    programId: 'PG005',
    description: '눈에 띈 꽃잎 하나 주워서 책 사이에 끼워두자.\n며칠 뒤에 열어보는 거야',
    prep: '두꺼운 책',
    place: '산책길',
    invite: '오늘 마음에 든 꽃잎 하나 간직해볼까?',
    reflect: '오늘 간직하고 싶은 순간은\n언제였지?',
    draw: '주운 꽃잎 모양\n따라 그려봐',
    dailyTip: '정해둔 날에 책을 펴봐. 꽃잎 주운 날 마음도 같이 떠올려보자.',
    guide: [
      { kind: 'do', text: '마음이 머문\n꽃잎 하나 줍기', checklist: ['떨어진 거 위주로', '모양 마음에 드는 걸로', '왜 이게 눈에 띄었는지 생각해보기'] },
      { kind: 'do', text: '책 사이에 끼우기', checklist: ['종이 한 장 덧대기', '책 덮고 무거운 거 올리기', '며칠 뒤에 열어볼 날 정하기'] },
    ],
  },
  {
    id: 'm5',
    title: '햇빛 5분 쬐기',
    category: '감각',
    week: 1,
    minutes: 5,
    needsPlant: false,
    times: ['morning', 'day'],
    bestAt: 'morning',
    programId: 'PG022',
    description: '창가든 밖이든 5분만.\n아무것도 안 해도 돼',
    place: '햇빛 드는 창가',
    invite: '오늘은 햇빛을 5분만 쬐어볼까?',
    reflect: '지금 나한테 필요한 쉼은\n어떤 모양?',
    draw: '햇빛이 닿았던 곳에\n동그라미 쳐봐',
    dailyTip: '내일 아침 커튼 열 때, 창가에서 숨 세 번만 쉬고 가.',
    guide: [
      { kind: 'breathe', text: '햇빛 쪽으로 앉아서,\n숨 세 번', breaths: 3 },
      {
        kind: 'timer',
        text: '그냥 가만히 있어봐',
        seconds: 300,
        eyesClosed: true,
        cues: ['눈 감기', '얼굴에 닿는 따뜻함', '어깨 힘 빼기', '숨은 천천히', '딴생각 나면 그냥 두기', '거의 다 왔어'],
      },
    ],
  },
  {
    id: 'm6',
    title: '향으로 마음 환기하기',
    category: '감각',
    week: 1,
    minutes: 2, // 타이머(120초)와 맞춤
    needsPlant: false,
    bestAt: 'night',
    programId: 'PG001',
    description: '허브, 차, 귤껍질…\n향 나는 거 하나 골라서 천천히 맡아보자',
    prep: '향 나는 것',
    invite: '오늘은 좋아하는 향 하나 맡아볼까?',
    reflect: '향 맡고 나서\n마음이 어디로 갔지?',
    draw: '그 향을\n색이나 선으로 그린다면?',
    dailyTip: '답답할 때 오늘 맡은 그 향을 꺼내서 숨 세 번 들이마셔봐.',
    guide: [
      {
        kind: 'timer',
        text: '향을 느껴봐',
        seconds: 120,
        cues: ['첫 숨, 무슨 향이야?', '둘째 숨, 달라졌어?', '셋째 숨, 떠오르는 거 있어?'],
      },
    ],
  },
  {
    id: 'm7',
    title: '식물 이야기 나누기',
    category: '대화',
    week: 1,
    minutes: 10,
    needsPlant: false,
    programId: 'PG006',
    description: '좋아하는 식물이나 꽃, 누구한테 한 번 물어보자.\n문자도 괜찮아',
    prep: '얘기할 사람',
    invite: '오늘은 누구랑 식물 얘기 해볼까?',
    reflect: '얘기하면서\n어떤 마음이 들었지?',
    draw: '그 사람이 좋아한다던\n식물 그려봐',
    dailyTip: '그 사람이 말한 식물, 길에서 보이면 사진 찍어서 보내줘.',
    guide: [
      { kind: 'do', text: '딱 한 명한테\n물어보기', copyText: '갑자기 궁금해서! 요즘 좋아하는 식물이나 꽃 있어? 🌱', checklist: ['답 오면 왜 좋은지도 물어보기'] },
    ],
  },
]

// 주간 마음 돌아보기 — GT 공통 핵심성과 "마음상태" 4문항 (01.gt_참여자변화 측정도구 · 03_참여자설문문항)
// 매월 1일부터 그달에 한 번 같은 문항을 반복해 첫 응답(사전)과 이후 응답(사후)을 비교
export const WEEKLY_ITEMS: { id: string; area: string; text: string }[] = [
  { id: 'GT-C01', area: '편안함', text: '지금 내 마음이 비교적 편안하다.' },
  { id: 'GT-C02', area: '긴장', text: '지금 내 마음과 몸의 긴장이 조금 풀려 있다.' },
  { id: 'GT-C03', area: '여유', text: '지금 잠시 멈추어 쉴 수 있는 여유가 있다.' },
  { id: 'GT-C04', area: '현재 집중', text: '지금 이 순간에 집중할 수 있다.' },
]

export const LIKERT_LABELS = ['전혀', '별로', '보통', '조금', '완전']

// 커뮤니티 목 데이터 (서버 없을 때 피드 채우기용. data/community.ts)
export const MOCK_POSTS: Omit<Post, 'empathizedByMe'>[] = [
  { id: 'p-mock-1', authorId: null, author: '초록이', text: '새 잎 하나 올라와 있었음!!', image: null, imageKind: null, isParticipant: true, createdAt: '2026-11-05T09:10:00+09:00', empathyCount: 5 },
  { id: 'p-mock-2', authorId: null, author: '느린걸음', text: '비 그친 뒤라 흙냄새 좋았음', image: null, imageKind: null, isParticipant: false, createdAt: '2026-11-04T18:40:00+09:00', empathyCount: 3 },
  { id: 'p-mock-3', authorId: null, author: '해바라기', text: '오랜만에 창문 열었다', image: null, imageKind: null, isParticipant: true, createdAt: '2026-11-03T12:05:00+09:00', empathyCount: 8 },
]

// 우체통 시드 편지 (서버 없을 때 하루 한 통씩 도착). 서버 모드에선 letters 표의 is_seed 행이 이 역할 (supabase/seed.sql)
export const MOCK_LETTERS: { text: string; stamp: import('./types').Stamp; weather: import('./types').Emotion }[] = [
  { text: '오늘 하루 버틴 것만으로도 진짜 잘한 거야. 내일은 조금 더 가벼웠으면.', stamp: 'sun', weather: 2 },
  { text: '창문 열고 바람 한 번 맞아봐. 나는 그게 꽤 도움이 됐어.', stamp: 'wind', weather: 3 },
  { text: '천천히 자라도 괜찮대. 우리 둘 다 아직 새싹이잖아.', stamp: 'sprout', weather: 3 },
  { text: '나도 요즘 좀 지쳤어. 그래도 오늘 물 한 컵은 마셨다! 너도 한 컵 마셔.', stamp: 'water', weather: 1 },
  { text: '흐린 날엔 흐린 대로. 오늘 뭐 하나라도 맛있는 거 먹어.', stamp: 'cloud', weather: 2 },
  { text: '오늘 너처럼 흐린 사람이 여기 있어. 너 혼자 아니야.', stamp: 'flower', weather: 2 },
]


// 내 식물 종류 (온보딩, 나 탭에서 같이 씀)
export const PLANT_KINDS: import('./types').PlantKind[] = ['다육', '허브', '관엽', '꽃', '나무', '모르겠어']
