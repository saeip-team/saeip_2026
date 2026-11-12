# 배포 가이드 (Supabase + Vercel)

파일럿(11/16~28)용. 처음 한 번만 하면 되고, 이후엔 main 에 병합하거나 `vercel --prod` 만 치면 된다.
계정은 둘 다 종훈 개인 GitHub 로 가입한 무료 플랜이면 충분하다 (카드 등록 없음).

## 1. Supabase 프로젝트 (10분) — 2026-11-09 완료: 조직 saeip-team, 프로젝트 `sap`, 서울

1. https://supabase.com → GitHub 로 가입 → New project. 이름 `saeip`, Region **Northeast Asia (Seoul)**, DB 비밀번호는 아무거나 길게(앱은 안 씀, 메모만).
2. 왼쪽 **SQL Editor** → New query → `supabase/migrations/0001_init.sql` 내용을 통째로 붙여 넣고 Run. 에러 없이 끝나야 함. (0002·0003 은 0001 에 이미 합쳐져 있어 새 프로젝트엔 필요 없음. 11/9 에 만든 `sap` 프로젝트엔 셋 다 적용됨)
3. 같은 방법으로 `supabase/seed.sql` Run. (워크숍 코드는 대표님께 받은 목록으로 고쳐서)

터미널에서 바로 넣으려면 (libpq 설치돼 있음, 비밀번호는 키체인 `saeip-supabase-db`):
```bash
PGPASSWORD="$(security find-generic-password -s saeip-supabase-db -w)" /opt/homebrew/opt/libpq/bin/psql \
  "host=aws-0-ap-northeast-2.pooler.supabase.com port=5432 dbname=postgres user=postgres.abkqocjlgsexqcpaqvdf sslmode=require" \
  -f supabase/migrations/0001_init.sql
```
4. **Authentication → Sign In / Providers**: Anonymous sign-ins **켜기**. Email 은 켜진 채로 두되 "Confirm email" 은 꺼도 됨(운영자 매직링크용).
5. **Authentication → URL Configuration**: Site URL 에 배포 주소(예: `https://saeip-app.vercel.app`), Redirect URLs 에 `https://saeip-app.vercel.app/admin`, `http://localhost:5173/admin` 추가.
6. **Project Settings → API** 에서 `Project URL` 과 `anon public` 키를 복사.

로컬: 저장소 루트에 `.env` 만들고

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

`npm run dev` 로 열어 온보딩을 끝내면 Table Editor 의 `profiles` 에 행이 하나 생겨야 한다.

### 운영자 등록
1. 운영자 폰이 아닌 기기(노트북)에서 배포 주소의 `/admin` 열기 → 이메일 입력 → 메일의 링크 클릭.
2. SQL Editor 에서 `select grant_operator('이메일');` 실행. `/admin` 새로고침.
3. 대표님, 팀원 이메일도 같은 방법으로.

### 무료 플랜 주의
1주일 접속이 없으면 프로젝트가 일시정지된다. 파일럿 뒤 최종발표 전에 대시보드에서 Restore 한 번.

## 2. Vercel (10분) — 2026-11-09 완료: 프로젝트 `saeip-app`, 주소 https://saeip-app.vercel.app (Hobby, GitHub 연동은 안 함 → 배포는 `vercel --prod`)

```bash
cd ~/dev/saeip-app
vercel login            # 브라우저에서 GitHub 로 로그인
vercel link             # Set up and deploy? N → Link to existing? N → 프로젝트 이름 saeip-app
vercel env add VITE_SUPABASE_URL production     # 값 붙여넣기 (preview 도 같이 물으면 둘 다)
vercel env add VITE_SUPABASE_ANON_KEY production
vercel env add VITE_PUBLIC_URL production       # https://saeip-app.vercel.app
vercel --prod                                   # 첫 배포. 주소가 출력됨
```

- `vercel.json` 에 SPA 리라이트가 있어 `/missions/m1` 같은 주소를 바로 열어도 된다.
- **자동 배포는 GitHub Actions** (`.github/workflows/deploy.yml`). Hobby 플랜은 조직의 비공개 저장소를 Vercel 에 직접 연결할 수 없어서(409) Actions 가 Vercel CLI 로 대신 배포한다. main 푸시 → 프로덕션, PR → 미리보기 주소를 PR 댓글로. 누가 푸시하든 동작. 저장소 Secrets: `VERCEL_TOKEN`(종훈 계정 토큰, 키체인 `saeip-vercel-token`), `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.
- 급하면 로컬에서 `vercel --prod` 도 그대로 된다.
- **팀원이 병합해도 배포되게 `.git` 을 떼고 올린다** (워크플로 안에 `rm -rf .git`). Vercel CLI 는 `git log` 로 커밋 작성자를 같이 보내는데, Hobby 팀(종훈 혼자)에 없는 사람이 작성자면 배포가 `BLOCKED` 되고 Actions 의 배포 단계가 영영 안 끝난다 (11/12 팀원 PR #6·#7 병합 때 발생, Vercel 메시지: commit author doesn't have permission). Hobby 는 팀원을 못 넣으니 작성자 정보를 안 보내는 게 해결책. 배포 단계에 10분 제한도 걸어 둠.
- **미리보기 주소는 누구나 열 수 있다** (11/12 프로젝트 설정 Deployment Protection → Vercel Authentication 끔). 전에는 Vercel 로그인을 요구해 팀원이 못 열었다.
- **환경변수는 반드시 `--no-sensitive` 로 추가**: `vercel env add VITE_SURVEY_URL production --no-sensitive --value "https://..."`. 민감(sensitive)으로 넣으면 Actions 의 `vercel pull` 이 값을 못 읽어 빈 값으로 빌드되고 첫 화면이 하얗게 뜬다(11/9 에 실제로 발생). 값을 넣거나 바꾼 뒤엔 main 에 아무 커밋이나 푸시하거나 Actions 에서 Re-run 해 다시 빌드.
- 설문 링크가 정해지면 `VITE_SURVEY_URL`, `VITE_SURVEY_CODE_ENTRY` 도 env 에 추가하고 다시 배포.
- 환경변수를 바꾸면 다시 배포해야 반영된다(빌드 시점에 들어감).

## 3. 배포 뒤 확인 (폰 2대)

1. 폰 A: 링크 열기 → "홈 화면에 추가"(Safari 공유 → 홈 화면에 추가) → 온보딩 → 체크인 → 미션 하나 → 편지 보내기.
2. 폰 B: 다른 사람으로 온보딩 → 우체통 열기 → A 의 편지(또는 시드 편지)가 도착하는지 → 답장 → 커뮤니티 글 + 공감.
3. 노트북 `/admin`: 참여 2명, 미션 1건, 편지 1건, 검수 대기 0건 확인. 금칙어 섞인 편지를 보내 보고 검수 대기열에 뜨는지 확인.
4. 폰 A Safari 설정 → 웹사이트 데이터 삭제 → 다시 열면 참여자 번호가 그대로 복구되는지(세션이 살아 있을 때).

## 4. QR·안내 카드

배포 주소로 QR 을 만들어(예: https://www.qrcode-monkey.com) A6 카드에: QR + "홈 화면에 추가하는 법" 두 줄 + "나 탭의 참여자 번호를 설문지에 적어 주세요".
