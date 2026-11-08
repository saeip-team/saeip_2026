-- 운영자 이메일 허용 목록: 여기 적힌 이메일로 /admin 에서 로그인하면 자동으로 운영자가 됨 (grant_operator 수동 실행 불필요)
create table if not exists public.operator_emails (
  email text primary key,
  note text,
  created_at timestamptz not null default now()
);
alter table public.operator_emails enable row level security;
drop policy if exists op_emails_all on public.operator_emails;
create policy op_emails_all on public.operator_emails for all to authenticated using (public.is_operator()) with check (public.is_operator());

create or replace function public.auto_grant_operator()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email is not null and exists (select 1 from public.operator_emails e where lower(e.email) = lower(new.email)) then
    insert into public.operators (user_id, note) values (new.id, 'auto: ' || new.email) on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists trg_auto_grant_operator on auth.users;
create trigger trg_auto_grant_operator after insert or update of email on auth.users
  for each row execute function public.auto_grant_operator();

-- 이미 로그인한 사람도 소급
insert into public.operators (user_id, note)
  select u.id, 'auto: ' || u.email from auth.users u join public.operator_emails e on lower(e.email) = lower(u.email)
  on conflict do nothing;

insert into public.operator_emails (email, note) values ('jonghun10001@gmail.com', '윤종훈 PM') on conflict do nothing;
