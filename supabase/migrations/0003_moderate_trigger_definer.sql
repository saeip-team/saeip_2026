-- 금칙어 자동 검수가 동작하지 않던 문제 수정.
-- 트리거 함수가 보내는 사람(익명 사용자) 권한으로 돌아서 RLS 때문에 banned_words 를 못 읽었음 → security definer 로.
-- profiles 의 참여자 판정 트리거도 같은 이유로 security definer 로 통일.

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

create or replace function public.profiles_set_participant()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.is_participant := coalesce(new.workshop_code, '') <> ''
    and exists (select 1 from public.workshop_codes w where upper(w.code) = upper(new.workshop_code) and w.active);
  new.updated_at := now();
  return new;
end $$;
