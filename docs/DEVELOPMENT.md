# 개발 문서

제출용 소개는 [README](../README.md). 이 문서는 코드를 이어서 고칠 사람을 위한 안내다.

## 화면 흐름

처음: **첫 화면** `/login` (초록 바탕에 새싹이 한 획씩 그려짐 → 로그인 종이가 올라옴) → **온보딩** `/onboarding` (이름, 끌리는 활동, 내 식물, 워크숍 코드, 데이터 동의) → **마음 키 재기** `/reflection` (그린테라피 측정 문항, 건너뛸 수 있음)

매일 (하단 탭 5개):

| 탭 | 경로 | 하는 일 |
|---|---|---|
| 홈 | `/` | 그림일기 한 장: 날짜·날씨 칸 + 그림 칸 속 새 잎(숨 쉬고 깜빡이고, 톡/문지르면 반응) + 이어서 할 미션, 다음 성장 단계까지 남은 날 |
| 미션 | `/missions` | 식물·산책·감각·대화 네 갈래로 나눠 보여주고, 날씨·끌리는 활동·시간대에 맞춰 추천 미션 표시. 익명 편지는 대화 갈래의 특별 미션 |
| 내 기록 | `/journal` | 날씨 달력 + 날짜별 일기 장(날씨, 미션 전후 날씨, 그린 그림, 주고받은 편지) |
| 커뮤니티 | `/community` | 100자 글·사진·그림 올리기, 공감, 내 글 수정. 번호·개인정보·욕설은 자동으로 가림. 위쪽에서 편지함(`/mail`)으로 이동 |
| 프로필 | `/me` | 내 새 잎, D+(앱 쓴 날), 내 식물, 성장 단계, 끌리는 활동, 글씨 크게, 소리, 그린테라피에 보내는 기록 설정 |

그 밖에: 오늘 날씨 `/checkin`, 미션 소개 `/missions/:id`, 미션 가이드 `/missions/:id/go` (숨 고르기 → 타이머 → 느낀 점 → 그리기 → 지금 날씨 → 끝 화면: 오늘 한 것·일상에서 이어가기·편지 권유·홈으로), 편지 쓰기·읽기 `/mail/write`, `/mail/:id`, 운영자 화면 `/admin` (프로필 하단 링크). 화면마다 오른쪽 위 `?` 를 누르면 그 화면 사용법을 칸별로 짚어 준다.

## 디자인

화면별 설계 이유와 바뀐 과정은 [`DESIGN.md`](DESIGN.md), 사용자 유형·시나리오 점검은 [`UX-v3-notes.md`](UX-v3-notes.md).

- 콘셉트: 공책 위에 붙인 그림일기 한 장. 흔들리는 손그림 선, 흰 속지 그림 칸
- 글씨: 기능 글자는 Pretendard, 손글씨(Gaegu)는 로고·말풍선·편지 같은 포인트에만 (`font-hand`). 제목·항목·설명 크기는 `src/index.css` 의 `.t-title`, `.t-item`, `.t-desc` 등 역할 클래스로 (DESIGN.md 0.10)
- 색·폰트 토큰: `src/styles/tokens.css` (그린테라피 브랜드 가이드라인 기준)
- 브랜드 아이콘: `<BrandIcon name="sprout" className="h-8 bg-primary" />` (크기를 감싼 칸이 내용 크기면 `max-w-none` 같이. Safari 에서 안 보이는 문제 방지)
- 새 잎 캐릭터: `<PlantCharacter stage=... />` (숨 쉬기, 깜빡임, 톡/문지르기, 표정 `PlantFace`)
- 그림 칸: `<PictureBox mood=... />` (날씨·시간대에 따라 바탕과 배경 낙서가 바뀜)
- 새 잎이 하는 말은 전부 `src/data/voice.ts` (반말, 짧게, 판단하지 않게)

## 폴더 구조 지도

```
src/
  main.tsx              앱 시작점 (라우터 감싸기, VITE_ROUTER 로 공유용 라우터 선택)
  App.tsx               모든 경로 정의, 로그인 안 했으면 첫 화면으로, 로그인돼 있으면 인트로 후 오늘
  index.css             Tailwind + 토큰 연결 + 손그림 선, 종이, 움직임(anim-*) 스타일
  styles/tokens.css     색·폰트 변수
  assets/brand/         그린테라피 아이콘 (외부 재배포 금지)
  components/
    PlantCharacter.tsx    새 잎 캐릭터 (움직임, 반응)
    PlantFace.tsx         말에 따라 바뀌는 표정 12종
    Speech.tsx            말풍선 (글씨가 한 자씩 써짐)
    diary/                PictureBox(그림 칸), WeatherCircles(날씨 동그라미, 날씨 배경)
    guide/                미션 가이드: 숨 고르기, 타이머, 할 일
    welcome/              첫 화면 새싹 그리기, 손가락 낙서판
    SketchPad.tsx         그리기 칸 (크레파스 5색, 지우개)
    Envelope.tsx, LetterPaper.tsx   우체통 봉투, 편지지, 우표
    BottomTabBar.tsx, Layout.tsx, Button.tsx, Chip.tsx, ...
  pages/                화면 하나당 파일 하나 (각 파일 맨 위 주석에 설계 이유, TODO)
  data/
    types.ts            데이터 모델
    mockData.ts         미션, 예시 편지, 활동 목록
    store.ts            기기 저장 계층 (localStorage). 화면은 이 파일의 동기 함수만 부름
    sync.ts             기기 → 서버 쓰기 큐 (동의 안 한 항목은 안 보냄), 서버 → 기기 복구, 사용 로그
    letters.ts          우체통 서버 기능 (보내기·검수 상태·하루 한 통 배달·답장·신고). 서버 없으면 store 로
    community.ts        커뮤니티 (글·사진·공감·신고). 서버 없으면 목 데이터
    admin.ts            운영자 집계·검수 (서버 전용)
    bootstrap.ts        앱 시작 때 서버 복구 + 동기화 시작
  lib/
    supabase.ts         Supabase 클라이언트, 익명 로그인, 운영자 확인
    sound.ts            효과음·BGM (Web Audio 합성. 음원 오면 교체)
    survey.ts           설문 링크 (참여자 번호 미리 채움)
    voice.ts            새 잎이 하는 말 (상황별 말풍선, 톡 했을 때 말·표정·낙서)
    replies.ts          편지 내용에 맞는 답장 세 개 고르기
    emotions.ts         날씨 5단계 (비, 흐림, 바람, 맑음, 쨍쨍)
    plant.ts            돌본 날 수 → 성장 단계
    time.ts             시간대 (아침, 낮, 밤)
```

## 역할별 시작 지점

- **디자인 (최유리)**: `DESIGN.md`, `src/styles/tokens.css`, `src/data/voice.ts`(문구), `src/components/PlantCharacter.tsx`(캐릭터 움직임)
- **프론트 (천희영)**: `src/pages/` 각 파일 맨 위 TODO 부터. 데이터 모양은 `src/data/types.ts`
- **백엔드·데이터 (윤종훈)**: `supabase/migrations/0001_init.sql`(표·RLS·배달 함수), `src/data/sync.ts`, `letters.ts`, `community.ts`, `admin.ts`. 화면은 `store.ts` 동기 함수를 그대로 쓰고 서버 쓰기는 큐로 뒤따라감

## 미션 추가하는 법

`src/data/mockData.ts` 의 `MISSIONS` 배열에 하나 추가. `week` 가 `CURRENT_WEEK` 와 같아야 미션 탭에 보인다.

```ts
{
  id: 'm8',
  title: '잎 만져보기',
  category: '감각',          // 식물, 산책, 감각, 대화
  week: 1,
  minutes: 3,
  needsPlant: false,
  times: ['morning', 'day'], // (선택) 이 시간대에만 권함. 밤에 하기 어려운 것
  bestAt: 'night',           // (선택) 이 시간대에 조금 앞으로
  description: '첫 문장.\n둘째 문장',   // \n 으로 뜻 단위 줄바꿈
  prep: '잎 하나',            // (선택) 준비물
  invite: '오늘은 잎 하나 만져볼까?',  // 새 잎이 권하는 말
  reflect: '만져보니\n어땠어?',        // 느낀 점 질문
  draw: '만진 잎,\n그려봐',            // 그리기 안내
  guide: [{ kind: 'timer', text: '잎을 만져봐', seconds: 60, cues: ['결 따라가기', '온도는?'] }],
}
```

문구는 명령이 아니라 제안하는 반말 ("해볼까?").

## 브랜치

| 브랜치 | 내용 |
|---|---|
| `main` | 지금 버전 (디자인 v3) |
| `design/v3` | 디자인 작업 브랜치 (main 과 같음) |
| `archive/original` | 처음 뼈대 |
| `archive/v2-doodle` | 디자인 시안: 줄 없는 그림일기 종이 |
| `archive/v2-before-pinterest` | 디자인 시안: 공책 줄 + 날짜·날씨 칸 |
| `archive/v2-greentherapy-data` | 그린테라피 데이터 작업 (윤종훈, 10/7. 내용은 v3 에 반영됨) |
| `feature/supabase-survey` | 서버 연결 + 11/7 회의 반영 (설문 파일럿용, 2026-11) |

## 아직 안 한 것

(GitHub Issue 초안은 `ISSUES.md`)

- 카카오·Apple 로그인 (지금은 익명 세션. 기기를 바꾸면 새 사용자가 되고, 참여자 번호로만 묶임)
- 푸시 알림, 답장 고르기를 문장 분석으로, 주차 전환
- 미션 그림 원본 업로드 (지금은 작게 줄인 것을 DB 에. 커뮤니티 사진만 Storage)
- 위기 신호 대응 문구·연락처 그린테라피 검수, 약관 문구 확정

