-- 0001 의 편지 정책이 서로를 참조해 "infinite recursion detected in policy" 가 나던 문제 수정.
-- letters ↔ letter_deliveries 를 정책 안에서 직접 보지 않고, RLS 를 우회하는 security definer 함수로 확인한다.
-- 이미 0001 을 적용한 프로젝트는 이 파일만 SQL Editor 에서 Run.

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

drop policy if exists deliveries_sender_read on public.letter_deliveries;
create policy deliveries_sender_read on public.letter_deliveries for select to authenticated
  using (public.letter_is_mine(letter_id));
