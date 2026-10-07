import type { ActivityType, Mission, Post } from './types'

// 활동 체계 (온보딩·마이·미션에서 사용). 이름·설명은 팀 활동 체계 확정 후 교체
export const ACTIVITY_TYPES: { type: ActivityType; label: string; desc: string; icon: string }[] = [
  { type: 'TOUCH', label: '돌보기', desc: '식물을 만지고 가꾸기', icon: '/brand/nature-water.png' },
  { type: 'NOTICE', label: '바라보기', desc: '자연을 관찰하고 알아차리기', icon: '/brand/nature-sun.png' },
  { type: 'EXPERIENCE', label: '느껴보기', desc: '걷고, 향 맡고, 만들어보기', icon: '/brand/nature-air.png' },
  { type: 'CONNECT', label: '나누기', desc: '사람들과 이야기 나누기', icon: '/brand/nature-cloud.png' },
]

export function typeInfo(t: ActivityType) {
  return ACTIVITY_TYPES.find((a) => a.type === t)!
}

export const CURRENT_WEEK = 1

// 이번 주 미션 (실제 목록·주차 편성은 그린테라피와 협의 후 교체)
export const MISSIONS: Mission[] = [
  {
    id: 'm1', title: '식물 물 주고 돌보기', type: 'TOUCH', week: 1, effort: 1, needs: ['rest', 'tidy'], minutes: 5,
    description: '흙을 손가락으로 만져보고, 말라 있으면 물을 주어볼까요? 물이 스며드는 동안 잠시 기다려 보아요.',
  },
  {
    id: 'm2', title: '시든 잎 정리하기', type: 'TOUCH', week: 1, effort: 1, needs: ['tidy'], minutes: 5,
    description: '시들거나 상한 잎을 하나씩 정리해 볼까요? 정리하면서 내 마음에서도 덜어내고 싶은 것을 떠올려 보아요.',
  },
  {
    id: 'm3', title: '내 식물 들여다보고 찍기', type: 'NOTICE', week: 1, effort: 1, needs: ['rest'], minutes: 5,
    description: '가까이 있는 식물을 천천히 들여다보고 한 장 찍어볼까요? 지난번과 달라진 점 하나를 찾아보아요.',
  },
  {
    id: 'm4', title: '창가에서 햇빛 5분', type: 'NOTICE', week: 1, effort: 1, needs: ['rest', 'refresh'], minutes: 5,
    description: '창가나 밖에서 5분 동안 햇빛과 하늘을 바라볼까요? 따뜻함이 어디에 닿는지 가만히 느껴보아요.',
  },
  {
    id: 'm5', title: '10분 초록 산책', type: 'EXPERIENCE', week: 1, effort: 3, needs: ['refresh'], minutes: 10,
    description: '가벼운 마음으로 10분만 걸어볼까요? 길에서 만난 나무나 풀 하나를 골라 오래 바라보아요.',
  },
  {
    id: 'm6', title: '허브 향 맡아보기', type: 'EXPERIENCE', week: 1, effort: 1, needs: ['refresh', 'rest'], minutes: 3,
    description: '허브 잎을 살짝 문질러 향을 맡아볼까요? 향이 떠올리게 하는 기억이나 기분이 있는지 살펴보아요.',
  },
  {
    id: 'm7', title: '압화 만들기', type: 'EXPERIENCE', week: 1, effort: 2, needs: ['tidy'], minutes: 15,
    description: '마음에 드는 꽃잎이나 잎을 책 사이에 끼워볼까요? 오늘 기억하고 싶은 순간을 함께 적어두어도 좋아요.',
  },
  {
    id: 'm8', title: '식물 이야기 나누기', type: 'CONNECT', week: 1, effort: 2, needs: ['connect'], minutes: 10,
    description: '가족이나 친구에게 요즘 키우는 식물이나 좋아하는 꽃 이야기를 한 가지 해볼까요?',
  },
  {
    id: 'm9', title: '고마운 사람에게 초록 사진 보내기', type: 'CONNECT', week: 1, effort: 1, needs: ['connect'], minutes: 3,
    description: '오늘 본 초록 사진 한 장을 고마운 사람에게 보내볼까요? 짧은 안부 한 줄이면 충분해요.',
  },
]

// 다른 참여자의 가짜 게시글 (커뮤니티 피드 채우기용)
export const MOCK_POSTS: Omit<Post, 'empathizedByMe'>[] = [
  {
    id: 'p-mock-1', missionLogId: null, author: '초록이', missionTitle: '식물 물 주고 돌보기', calmAfter: 4,
    memo: '새 잎이 하나 올라와 있었어요.', photo: null, createdAt: '2026-10-05T09:10:00+09:00', empathyCount: 5,
  },
  {
    id: 'p-mock-2', missionLogId: null, author: '느린걸음', missionTitle: '10분 초록 산책', calmAfter: 3,
    memo: '비가 그친 뒤라 흙냄새가 좋았어요.', photo: null, createdAt: '2026-10-04T18:40:00+09:00', empathyCount: 3,
  },
  {
    id: 'p-mock-3', missionLogId: null, author: '해바라기', missionTitle: '창가에서 햇빛 5분', calmAfter: 5,
    memo: '오랜만에 창문을 열었어요.', photo: null, createdAt: '2026-10-03T12:05:00+09:00', empathyCount: 8,
  },
]
