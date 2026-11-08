-- 시드 데이터. 0001_init.sql 다음에 SQL Editor 에서 실행.
-- 1) 워크숍 코드: 대표님께 받은 워크숍 목록으로 교체 (코드는 앱 온보딩에서 대문자로 입력됨)
insert into public.workshop_codes (code, name, held_on) values
  ('GT-TEST', '팀 내부 테스트', '2026-11-12'),
  ('GT-1115', '그린테라피 워크숍 11/15', '2026-11-15')
on conflict (code) do update set name = excluded.name, held_on = excluded.held_on;

-- 2) 금칙어 (욕설·비방. 운영하면서 추가. 운영자 화면에서도 추가 가능)
insert into public.banned_words (word, kind) values
  ('씨발', 'profanity'), ('시발', 'profanity'), ('ㅅㅂ', 'profanity'), ('병신', 'profanity'), ('ㅂㅅ', 'profanity'),
  ('좆', 'profanity'), ('개새', 'profanity'), ('지랄', 'profanity'), ('꺼져', 'profanity'), ('죽어버려', 'profanity'),
  ('미친년', 'profanity'), ('미친놈', 'profanity'), ('닥쳐', 'profanity'), ('느금', 'profanity'), ('카톡아이디', 'contact'),
  ('카카오톡아이디', 'contact'), ('인스타아이디', 'contact'), ('연락주세요', 'contact'), ('번호남겨', 'contact')
on conflict do nothing;

-- 3) 시드 편지 (선생님·이전 기수가 미리 써둔 익명 편지 자리. 앱의 MOCK_LETTERS 를 옮김. 받을 편지가 모자랄 때 섞임)
--    id 는 겹치지 않게 seed-NN. 파일럿 전에 팀·대표님이 20통 더 적어 넣기.
insert into public.letters (id, sender, is_seed, text, stamp, weather, status) values
  ('seed-01', null, true, '오늘 하루 버틴 것만으로도 진짜 잘한 거야. 내일은 조금 더 가벼웠으면.', 'sun', 2, 'approved'),
  ('seed-02', null, true, '창문 열고 바람 한 번 맞아봐. 나는 그게 꽤 도움이 됐어.', 'wind', 3, 'approved'),
  ('seed-03', null, true, '천천히 자라도 괜찮대. 우리 둘 다 아직 새싹이잖아.', 'sprout', 3, 'approved'),
  ('seed-04', null, true, '오늘 물 마셨어? 식물 말고 너한테도 물 한 잔.', 'water', 2, 'approved'),
  ('seed-05', null, true, '아무것도 안 한 날도 하루야. 그냥 쉬어도 돼.', 'cloud', 1, 'approved'),
  ('seed-06', null, true, '햇빛 좋은 날이면 5분만 나가봐. 안 좋아도 괜찮고.', 'sun', 3, 'approved'),
  ('seed-07', null, true, '네가 오늘 느낀 거, 틀린 거 하나도 없어.', 'flower', 2, 'approved'),
  ('seed-08', null, true, '잎 하나 새로 났더라. 너도 어딘가 자라고 있을 거야.', 'sprout', 4, 'approved'),
  ('seed-09', null, true, '비 오는 날엔 흙냄새가 좋아. 오늘 네 하루도 그랬으면.', 'water', 1, 'approved'),
  ('seed-10', null, true, '고생했어. 오늘은 그 말이 듣고 싶었을 것 같아서.', 'cloud', 2, 'approved'),
  ('seed-11', null, true, '맑은 날이네! 이 기분 조금만 나눠 가질게.', 'sun', 5, 'approved'),
  ('seed-12', null, true, '바람 불어도 뿌리는 그대로야. 너도 그래.', 'wind', 3, 'approved')
on conflict (id) do nothing;
