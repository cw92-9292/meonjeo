-- 「먼저 가보겠습니다」 게임 서버: 기록을 두는 표와 권한
-- Supabase 대시보드의 SQL Editor 에 통째로 붙여 넣고 한 번 실행합니다. 여러 번 실행해도 됩니다.

create table if not exists public.saves (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  slot       text        not null check (slot in ('main', 'slot1', 'slot2', 'slot3')),
  at         bigint      not null,
  dev        text,
  z          text        not null check (char_length(z) <= 300000),
  updated_at timestamptz not null default now(),
  primary key (user_id, slot)
);

-- 로그인한 사람은 자기 줄만 읽고 씁니다. 로그인하지 않은 사람은 아무것도 못 합니다.
alter table public.saves enable row level security;

drop policy if exists "saves: read own"   on public.saves;
drop policy if exists "saves: insert own" on public.saves;
drop policy if exists "saves: update own" on public.saves;
drop policy if exists "saves: delete own" on public.saves;

create policy "saves: read own"   on public.saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "saves: insert own" on public.saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "saves: update own" on public.saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "saves: delete own" on public.saves for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.saves from anon;
grant select, insert, update, delete on public.saves to authenticated;

-- 0.99.39 계정 삭제: 로그인한 사람이 자기 계정을 지웁니다. 계정이 지워지면 위 표의 자기 줄도 함께 지워집니다.
-- 게임의 「기록」 탭 「계정 삭제」 단추가 이 함수를 부릅니다.
create or replace function public.delete_me()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = (select auth.uid());
$$;

revoke all on function public.delete_me() from public;
revoke all on function public.delete_me() from anon;
grant execute on function public.delete_me() to authenticated;
