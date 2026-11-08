# 서버 전환 작업 메모 (2026-11-09, feature/supabase-survey)

11/7 회의 결정을 반영해 실사용자 파일럿(11/16~28)용으로 바꾸는 중. 이 문서는 작업자(사람·에이전트) 공용 규칙.

## 구조 (이미 들어가 있음)
- `src/lib/supabase.ts` — 클라이언트. `supabase` 가 null 이면 서버 없음 → **모든 기능은 서버 없이도 지금처럼 동작해야 함**(목 데이터·기기 저장). `ensureSession()` 이 익명 로그인.
- `src/data/sync.ts` — 기기 저장 뒤 서버 쓰기 큐. 화면은 여전히 `store.ts` 동기 함수만 부름. `logEvent(name, props)` 로 가벼운 사용 로그.
- `src/data/store.ts` — 기기 저장. `getConsent()`, `canSendLetterToday()`, `didMissionToday()`, `newParticipantCode()`, `newId()` 추가됨.
- `src/data/types.ts` — `Consent {weather, scores, text, drawing, photo}`, `User.consent/participantCode/isParticipant/sound`, `Post` 새 모양, `SentLetter.status/delivered`, `InboxLetter.deliveryId`.
- `supabase/migrations/0001_init.sql` — 표·RLS·함수. 서버 기능은 여기 정의된 것만 쓴다.
  - 우체통: `letters`(insert → 트리거가 status 결정), `deliver_letter_for_me()` rpc(하루 한 통), `letter_deliveries` update(read_at, reply_mark, reply_icon, replied_at, hidden, reported), 뷰 `my_letters`
  - 커뮤니티: `posts`, `post_empathy`, 뷰 `posts_feed`, Storage 버킷 `community` (경로 `<uid>/<파일>`), `reports`
  - 운영자: `operators`, `is_operator()` rpc, 뷰 `admin_daily`, 운영자는 모든 표 select + letters/posts/reports/alerts update, banned_words/workshop_codes 전체 관리
- 라우트: `/mail`·`/community` → `pages/Together.tsx`(토글) → `Mailbox.tsx` / `Community.tsx`. `/terms` → `Terms.tsx`.

## 화면 규칙 (DESIGN.md 0.10, UX-v3-notes 2)
- 글자 역할 클래스만: `t-title`, `t-q`, `t-item`, `t-label`, `t-body`, `t-desc`, `t-help`, `t-section`, `t-meta`. 손글씨(`font-hand`)는 새 잎 말풍선(`Speech`)·편지지·로고에만.
- 색은 Tailwind 토큰: `bg-primary text-on-primary text-muted text-danger bg-cloud border-line`. 손그림 테두리는 `sketch` 클래스.
- 공통 컴포넌트 재사용: `Button`, `Chip`, `CheckBox`, `Card`, `PageHeader`, `Speech`, `BrandIcon`, `SketchPad`, `PhotoPicker`, `ConfirmSheet`, `LikertScale`.
- 말투: 새 잎이 하는 말은 짧은 반말·다정하게. 안내도 반말 한 마디. 버튼은 "내가 하는 말"("보낼래", "다 했어"). 음슴체·존댓말·"~할 수 있어요" 금지. 운영자 화면만 업무용 메모체.
- 겹화살괄호 「」『』 와 ‹›, 《》 금지. 인용은 큰따옴표 "".
- 개인 식별 정보(이름·연락처)는 어디에도 저장하지 않음. 닉네임만.

## 작업 규칙
- 자기 담당 파일만 수정. 공용 파일(`store.ts`, `types.ts`, `sync.ts`, `App.tsx`, `mockData.ts`)을 바꿔야 하면 바꾸지 말고 결과 보고에 "필요한 변경"으로 적기.
- 커밋하지 않기. 끝나면 `npx tsc -b` 와 `npx oxlint src` 가 깨끗한지 확인하고 보고.
- 파일 맨 위 주석에 설계 이유·TODO 를 기존 파일처럼 적기.
