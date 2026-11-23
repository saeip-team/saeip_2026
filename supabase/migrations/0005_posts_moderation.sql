-- 커뮤니티 글 자동 검열 + 내 글 고치기 (11/23)
-- 앱 화면에서 먼저 가리지만(src/lib/moderation.ts), 앱을 거치지 않고 올려도 서버에서 한 번 더 가림
--   - 전화·주민·계좌·긴 숫자, 이메일, 링크 → ***
--   - banned_words(금칙어) → 글자 수만큼 *
--   - 글을 고치면 edited_at 을 찍음
--   - 글쓴이는 운영자가 숨긴 글(hidden)을 다시 보이게 못 함 (글쓴이가 스스로 숨기는 건 됨)
-- 적용: Supabase SQL Editor 에 이 파일을 붙여 넣고 Run (0001~0004 뒤에)

alter table public.posts add column if not exists edited_at timestamptz;

create or replace function public.posts_auto_moderate()
returns trigger language plpgsql security definer set search_path = public as $$
declare b record;
begin
  if tg_op = 'UPDATE' then
    -- 글쓴이가 바꿀 수 있는 건 글과 숨기기뿐
    new.author := old.author;
    new.created_at := old.created_at;
    if not public.is_operator() and old.status = 'hidden' then new.status := 'hidden'; end if;
    if new.text is distinct from old.text then new.edited_at := now(); end if;
  end if;

  new.text := regexp_replace(new.text, '[0-9]{6}[- ]?[1-4][0-9]{6}', '***', 'g');
  new.text := regexp_replace(new.text, '(\+?82[-. ]?0?|0)1[016789][-. ]?[0-9]{3,4}[-. ]?[0-9]{4}', '***', 'g');
  new.text := regexp_replace(new.text, '0[0-9]{1,2}[-. ]?[0-9]{3,4}[-. ]?[0-9]{4}', '***', 'g');
  new.text := regexp_replace(new.text, '[0-9]{2,6}-[0-9]{2,6}-[0-9]{2,8}', '***', 'g');
  new.text := regexp_replace(new.text, '[0-9]{8,}', '***', 'g');
  new.text := regexp_replace(new.text, '[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z0-9.-]+', '***', 'g');
  new.text := regexp_replace(new.text, '(https?://|www\.)[^ ]+', '***', 'gi');
  for b in select word from public.banned_words loop
    new.text := replace(new.text, b.word, repeat('*', greatest(2, char_length(b.word))));
  end loop;
  return new;
end $$;

drop trigger if exists trg_posts_moderate on public.posts;
create trigger trg_posts_moderate before insert or update on public.posts
  for each row execute function public.posts_auto_moderate();

-- 뷰는 만들 때의 열 목록을 기억하므로 edited_at 이 보이게 다시 만듦 (열 순서가 바뀌어 replace 가 안 돼서 지우고 새로)
drop view if exists public.posts_feed;
create view public.posts_feed as
  select p.*, (select count(*) from public.post_empathy e where e.post_id = p.id)::int as empathy_count,
         exists (select 1 from public.post_empathy e where e.post_id = p.id and e.user_id = auth.uid()) as empathized_by_me
  from public.posts p where p.status = 'visible';
alter view public.posts_feed set (security_invoker = on);
