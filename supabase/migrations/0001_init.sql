-- 새 잎 서버 스키마 (Supabase Postgres)
-- 적용: Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 Run. (또는 supabase db push)
-- 원칙: src/data/types.ts 와 1:1. 행 id 는 앱이 만든 문자열 id 를 그대로 씀 (오프라인에서 먼저 저장하고 나중에 올리기 때문).
--       동의 안 한 항목은 앱이 아예 보내지 않음 (null). 서버는 받은 것만 집계.

create extension if not exists pgcrypto;

-- ---------- 운영자 ----------
create table if not exists public.operators (
  user_id uuid primary key references auth.users (id) on delete cascade,
  note text,
  created_at timestamptz not null default now()
);

create or replace function public.is_operator()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.operators where user_id = auth.uid());
$$;

-- 이메일로 운영자 등록 (운영자가 매직링크로 한 번 로그인한 뒤 SQL Editor 에서: select grant_operator('name@example.com'))
create or replace function public.grant_operator(p_email text)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(p_email) limit 1;
  if uid is null then raise exception '해당 이메일로 로그인한 사용자가 없음: %', p_email; end if;
  insert into public.operators (user_id) values (uid) on conflict do nothing;
end $$;

-- ---------- 워크숍 코드 (참여자 / 비참여자 구분) ----------
create table if not exists public.workshop_codes (
  code text primary key,
  name text not null,
  held_on date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- 프로필 ----------
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null,
  participant_code text unique,          -- 설문지에 적는 짧은 번호 (기기 바뀌어도 사람 단위로 묶기)
  preferred_activities text[] not null default '{}',
  has_plant boolean not null default true,
  plant jsonb,
  workshop_code text,
  is_participant boolean not null default false,
  consent jsonb not null default '{}'::jsonb,  -- {weather, scores, text, drawing, photo}
  large_text boolean not null default false,
  sound boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 워크숍 코드가 유효하면 참여자로 표시 (앱이 보낸 값과 무관하게 서버가 판정)
create or replace function public.profiles_set_participant()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.is_participant := coalesce(new.workshop_code, '') <> ''
    and exists (select 1 from public.workshop_codes w where upper(w.code) = upper(new.workshop_code) and w.active);
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists trg_profiles_participant on public.profiles;
create trigger trg_profiles_participant before insert or update on public.profiles
  for each row execute function public.profiles_set_participant();

create table if not exists public.consent_log (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  consent jsonb not null,
  at timestamptz not null default now()
);

-- ---------- 기록 ----------
create table if not exists public.check_ins (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  emotion smallint not null check (emotion between 1 and 5),
  feelings text[] not null default '{}',
  memo text,                              -- 글 동의 없으면 null
  created_at timestamptz not null
);
create index if not exists check_ins_user_date on public.check_ins (user_id, date);

create table if not exists public.mission_logs (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  mission_id text not null,
  emotion_before smallint check (emotion_before between 1 and 5),
  emotion_after smallint check (emotion_after between 1 and 5),
  auto boolean not null default false,
  meaning smallint check (meaning between 1 and 5),
  okay smallint check (okay between 1 and 5),
  reflection text,                        -- 글 동의 없으면 null
  photo text,                             -- 작은 data URL. 그림/사진 동의 없으면 null
  photo_kind text check (photo_kind in ('draw', 'photo')),
  memo text,
  shared boolean not null default false,
  steps text[] not null default '{}',
  skipped text[] not null default '{}',
  entry text,
  completed_at timestamptz not null
);
create index if not exists mission_logs_user_at on public.mission_logs (user_id, completed_at);

create table if not exists public.reflections (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  answers jsonb not null,                 -- {"GT-C01": 3, ...}
  created_at timestamptz not null
);

create table if not exists public.visits (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);

create table if not exists public.self_letters (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  text text not null,
  written_at timestamptz not null,
  open_at timestamptz not null
);

-- 가벼운 사용 로그 (화면 열기, 탭 이동, 설문 버튼 누름 등). 개인 식별 정보 없음. 동의와 무관하게 수집 (약관에 명시)
create table if not exists public.events (
  id bigserial primary key,
  user_id uuid references auth.users (id) on delete set null,
  name text not null,
  props jsonb not null default '{}'::jsonb,
  at timestamptz not null default now()
);
create index if not exists events_name_at on public.events (name, at);

-- ---------- 우체통 ----------
-- 흐름: 보내기(letters, 금칙어 걸리면 pending 아니면 approved) → 받는 사람이 우체통을 열 때 deliver_letter_for_me() 가 하루 한 통 배달
create table if not exists public.banned_words (
  word text primary key,
  kind text not null default 'profanity'   -- profanity | contact | url
);

create table if not exists public.letters (
  id text primary key,
  sender uuid references auth.users (id) on delete set null,   -- null = 시드 편지 (선생님·이전 기수가 미리 써둔 것)
  is_seed boolean not null default false,
  text text not null check (char_length(text) <= 120),
  stamp text not null,
  weather smallint check (weather between 1 and 5),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  flagged_by text,                                              -- 자동 필터에 걸린 낱말
  moderated_by uuid,
  moderated_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists letters_status on public.letters (status, created_at);

create table if not exists public.letter_deliveries (
  id bigserial primary key,
  letter_id text not null references public.letters (id) on delete cascade,
  receiver uuid not null references auth.users (id) on delete cascade,
  delivered_at timestamptz not null default now(),
  read_at timestamptz,
  reply_mark text,
  reply_icon text,
  replied_at timestamptz,
  hidden boolean not null default false,
  reported boolean not null default false,
  unique (letter_id, receiver)
);
create index if not exists letter_deliveries_receiver on public.letter_deliveries (receiver, delivered_at);

-- 자동 검수: 금칙어·연락처·URL 이 있으면 pending(운영자 확인), 없으면 바로 approved
-- security definer: 트리거가 보내는 사람 권한으로 돌면 RLS 때문에 banned_words 를 못 읽음
create or replace function public.letters_auto_moderate()
returns trigger language plpgsql security definer set search_path = public as $$
declare hit text;
begin
  if new.is_seed then new.status := 'approved'; return new; end if;
  select b.word into hit from public.banned_words b
    where replace(new.text, ' ', '') ilike '%' || replace(b.word, ' ', '') || '%' limit 1;
  if hit is null and new.text ~* '(https?://|www\.|\d{2,3}-\d{3,4}-\d{4}|010\d{8}|@)' then hit := '연락처/링크'; end if;
  if hit is not null then
    new.status := 'pending'; new.flagged_by := hit;
  else
    new.status := 'approved';
  end if;
  return new;
end $$;
drop trigger if exists trg_letters_moderate on public.letters;
create trigger trg_letters_moderate before insert on public.letters
  for each row execute function public.letters_auto_moderate();

-- 하루 한 통 배달. 오늘 이미 받았으면 그걸 돌려줌.
-- 규칙(멘토 피드백 유지): 내가 쓴 건 제외, 같은 사람 편지는 7일에 한 통, 이미 받은 편지 제외, 날씨는 안 봄(11/7 회의). 모자라면 시드 편지.
create or replace function public.deliver_letter_for_me()
returns table (
  delivery_id bigint, letter_id text, text text, stamp text, weather smallint,
  delivered_at timestamptz, read_at timestamptz, reply_mark text, reply_icon text, hidden boolean
) language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); pick text; d_id bigint;
begin
  if me is null then return; end if;
  select ld.id into d_id from public.letter_deliveries ld
    where ld.receiver = me and (ld.delivered_at at time zone 'Asia/Seoul')::date = (now() at time zone 'Asia/Seoul')::date
    limit 1;
  if d_id is null then
    select l.id into pick from public.letters l
      where l.status = 'approved' and l.is_seed = false and l.sender is distinct from me
        and not exists (select 1 from public.letter_deliveries x where x.letter_id = l.id and x.receiver = me)
        and not exists (select 1 from public.letter_deliveries x join public.letters y on y.id = x.letter_id
                        where x.receiver = me and y.sender = l.sender and x.delivered_at > now() - interval '7 days')
      order by random() limit 1;
    if pick is null then
      select l.id into pick from public.letters l
        where l.status = 'approved' and l.is_seed = true
          and not exists (select 1 from public.letter_deliveries x where x.letter_id = l.id and x.receiver = me)
        order by random() limit 1;
    end if;
    if pick is null then return; end if;
    insert into public.letter_deliveries (letter_id, receiver) values (pick, me) returning id into d_id;
  end if;
  return query
    select ld.id, l.id, l.text, l.stamp, l.weather, ld.delivered_at, ld.read_at, ld.reply_mark, ld.reply_icon, ld.hidden
    from public.letter_deliveries ld join public.letters l on l.id = ld.letter_id where ld.id = d_id;
end $$;

-- 내가 보낸 편지 + 받은 사람의 답장 (답장은 하나만 보여줌)
create or replace view public.my_letters as
  select l.id, l.text, l.stamp, l.weather, l.status, l.created_at,
         (select ld.reply_mark from public.letter_deliveries ld where ld.letter_id = l.id and ld.reply_mark is not null order by ld.replied_at limit 1) as reply_mark,
         (select ld.reply_icon from public.letter_deliveries ld where ld.letter_id = l.id and ld.reply_mark is not null order by ld.replied_at limit 1) as reply_icon,
         (select ld.replied_at from public.letter_deliveries ld where ld.letter_id = l.id and ld.reply_mark is not null order by ld.replied_at limit 1) as replied_at,
         exists (select 1 from public.letter_deliveries ld where ld.letter_id = l.id) as delivered
  from public.letters l where l.sender = auth.uid();

-- ---------- 커뮤니티 ----------
create table if not exists public.posts (
  id text primary key,
  author uuid not null references auth.users (id) on delete cascade,
  nickname text not null,
  text text not null check (char_length(text) <= 100),
  image_path text,                        -- Storage 버킷 community 안 경로
  image_kind text check (image_kind in ('draw', 'photo')),
  is_participant boolean not null default false,
  status text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at timestamptz not null default now()
);
create index if not exists posts_created on public.posts (status, created_at desc);

create table if not exists public.post_empathy (
  post_id text not null references public.posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create or replace view public.posts_feed as
  select p.*, (select count(*) from public.post_empathy e where e.post_id = p.id)::int as empathy_count,
         exists (select 1 from public.post_empathy e where e.post_id = p.id and e.user_id = auth.uid()) as empathized_by_me
  from public.posts p where p.status = 'visible';

create table if not exists public.reports (
  id bigserial primary key,
  target_type text not null check (target_type in ('letter', 'post')),
  target_id text not null,
  reporter uuid references auth.users (id) on delete set null,
  reason text,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- 위기 신호 (앱이 109 안내를 띄운 순간을 운영자에게 남김. 글 내용은 저장하지 않음)
create table if not exists public.alerts (
  id bigserial primary key,
  user_id uuid references auth.users (id) on delete set null,
  kind text not null default 'crisis_words',
  at timestamptz not null default now(),
  acknowledged boolean not null default false
);

-- ---------- RLS ----------
alter table public.operators enable row level security;
alter table public.workshop_codes enable row level security;
alter table public.profiles enable row level security;
alter table public.consent_log enable row level security;
alter table public.check_ins enable row level security;
alter table public.mission_logs enable row level security;
alter table public.reflections enable row level security;
alter table public.visits enable row level security;
alter table public.self_letters enable row level security;
alter table public.events enable row level security;
alter table public.banned_words enable row level security;
alter table public.letters enable row level security;
alter table public.letter_deliveries enable row level security;
alter table public.posts enable row level security;
alter table public.post_empathy enable row level security;
alter table public.reports enable row level security;
alter table public.alerts enable row level security;

-- 운영자: 모든 표 읽기 + 검수 쓰기
do $$ declare t text; begin
  foreach t in array array['profiles','consent_log','check_ins','mission_logs','reflections','visits','self_letters','events','letters','letter_deliveries','posts','post_empathy','reports','alerts','operators','banned_words','workshop_codes'] loop
    execute format('drop policy if exists op_read on public.%I', t);
    execute format('create policy op_read on public.%I for select to authenticated using (public.is_operator())', t);
  end loop;
end $$;
drop policy if exists op_letters_write on public.letters;
create policy op_letters_write on public.letters for update to authenticated using (public.is_operator()) with check (public.is_operator());
drop policy if exists op_letters_insert on public.letters;
create policy op_letters_insert on public.letters for insert to authenticated with check (public.is_operator());  -- 시드 편지
drop policy if exists op_deliveries_write on public.letter_deliveries;
create policy op_deliveries_write on public.letter_deliveries for update to authenticated using (public.is_operator()) with check (public.is_operator());
drop policy if exists op_posts_write on public.posts;
create policy op_posts_write on public.posts for update to authenticated using (public.is_operator()) with check (public.is_operator());
drop policy if exists op_reports_write on public.reports;
create policy op_reports_write on public.reports for update to authenticated using (public.is_operator()) with check (public.is_operator());
drop policy if exists op_alerts_write on public.alerts;
create policy op_alerts_write on public.alerts for update to authenticated using (public.is_operator()) with check (public.is_operator());
drop policy if exists op_words_write on public.banned_words;
create policy op_words_write on public.banned_words for all to authenticated using (public.is_operator()) with check (public.is_operator());
drop policy if exists op_codes_write on public.workshop_codes;
create policy op_codes_write on public.workshop_codes for all to authenticated using (public.is_operator()) with check (public.is_operator());

-- 워크숍 코드: 누구나 조회 (코드 맞는지 확인용)
drop policy if exists codes_read on public.workshop_codes;
create policy codes_read on public.workshop_codes for select to authenticated using (true);

-- 본인 행: 읽기·쓰기
do $$ declare t text; begin
  foreach t in array array['profiles','consent_log','check_ins','mission_logs','reflections','visits','self_letters','events'] loop
    execute format('drop policy if exists own_all on public.%I', t);
    execute format('create policy own_all on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- 편지: 보낸 사람은 자기 편지 읽기·쓰기(insert). 받은 편지는 deliveries 통해서만 (함수가 security definer 로 읽음)
drop policy if exists letters_own on public.letters;
create policy letters_own on public.letters for select to authenticated using (sender = auth.uid());
drop policy if exists letters_send on public.letters;
create policy letters_send on public.letters for insert to authenticated with check (sender = auth.uid() and is_seed = false);
-- 받은 편지 읽기. letter_deliveries 를 정책 안에서 직접 보면 두 표 정책이 서로를 불러 무한 재귀가 나므로 security definer 함수로
create or replace function public.letter_delivered_to_me(p_letter_id text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.letter_deliveries d where d.letter_id = p_letter_id and d.receiver = auth.uid());
$$;
create or replace function public.letter_is_mine(p_letter_id text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.letters l where l.id = p_letter_id and l.sender = auth.uid());
$$;
drop policy if exists letters_read_delivered on public.letters;
create policy letters_read_delivered on public.letters for select to authenticated
  using (public.letter_delivered_to_me(id));

drop policy if exists deliveries_own on public.letter_deliveries;
create policy deliveries_own on public.letter_deliveries for select to authenticated using (receiver = auth.uid());
drop policy if exists deliveries_update on public.letter_deliveries;
create policy deliveries_update on public.letter_deliveries for update to authenticated using (receiver = auth.uid()) with check (receiver = auth.uid());
-- 내가 보낸 편지의 배달 상태(답장) 읽기
drop policy if exists deliveries_sender_read on public.letter_deliveries;
create policy deliveries_sender_read on public.letter_deliveries for select to authenticated
  using (public.letter_is_mine(letter_id));

-- 커뮤니티: 보이는 글은 모두 읽기, 내 글 쓰기·숨기기, 공감 토글
drop policy if exists posts_read on public.posts;
create policy posts_read on public.posts for select to authenticated using (status = 'visible' or author = auth.uid());
drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert to authenticated with check (author = auth.uid());
drop policy if exists posts_update_own on public.posts;
create policy posts_update_own on public.posts for update to authenticated using (author = auth.uid()) with check (author = auth.uid());
drop policy if exists posts_delete_own on public.posts;
create policy posts_delete_own on public.posts for delete to authenticated using (author = auth.uid());
drop policy if exists empathy_read on public.post_empathy;
create policy empathy_read on public.post_empathy for select to authenticated using (true);
drop policy if exists empathy_own on public.post_empathy;
create policy empathy_own on public.post_empathy for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 신고·위기 알림: 누구나 남길 수 있음 (읽기는 운영자만)
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert to authenticated with check (reporter = auth.uid());
drop policy if exists alerts_insert on public.alerts;
create policy alerts_insert on public.alerts for insert to authenticated with check (user_id = auth.uid());

-- 뷰는 security invoker (호출한 사람의 RLS 적용)
alter view public.my_letters set (security_invoker = on);
alter view public.posts_feed set (security_invoker = on);

-- ---------- Storage: 커뮤니티 사진 ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('community', 'community', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do nothing;
drop policy if exists community_read on storage.objects;
create policy community_read on storage.objects for select using (bucket_id = 'community');
drop policy if exists community_upload on storage.objects;
create policy community_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'community' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists community_delete on storage.objects;
create policy community_delete on storage.objects for delete to authenticated
  using (bucket_id = 'community' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_operator()));

-- ---------- 운영자 집계 뷰 (Admin 화면) ----------
create or replace view public.admin_daily as
  select d.day,
         (select count(*) from public.profiles p where p.created_at::date <= d.day) as users_total,
         (select count(distinct v.user_id) from public.visits v where v.day = d.day) as active_users,
         (select count(*) from public.check_ins c where c.date = d.day) as check_ins,
         (select count(*) from public.mission_logs m where (m.completed_at at time zone 'Asia/Seoul')::date = d.day) as missions,
         (select count(*) from public.letters l where l.is_seed = false and (l.created_at at time zone 'Asia/Seoul')::date = d.day) as letters,
         (select count(*) from public.posts p where (p.created_at at time zone 'Asia/Seoul')::date = d.day) as posts
  from (select generate_series((now() at time zone 'Asia/Seoul')::date - 29, (now() at time zone 'Asia/Seoul')::date, '1 day')::date as day) d;
alter view public.admin_daily set (security_invoker = on);
