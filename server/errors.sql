-- 「먼저 가보겠습니다」 오류 모으기 (0.99.96)
-- Supabase 대시보드의 SQL Editor 에 통째로 붙여 넣고 한 번 실행합니다. 여러 번 실행해도 됩니다.
-- 실행하기 전에는 게임이 보내는 오류 보고가 받아들여지지 않고 그냥 버려집니다(게임은 평소대로 돕니다).
--
-- 무엇을 모으나: 오류 글, 난 곳(파일 이름과 줄), 게임 버전, 보고 있던 화면, 기기 종류(예: ios17-safari).
-- 모으지 않는 것: 계정, 이메일, 게임 기록, 주소 창의 주소. 보고는 로그인 정보 없이 보내므로 누가 보냈는지 남지 않습니다.
-- 같은 오류는 한 줄에 모아 횟수(n)만 올립니다. 줄 수는 3,000줄을 넘지 않고, 60일 동안 다시 나지 않은 줄은 지워집니다.

create table if not exists public.errs (
  id    bigint      generated always as identity primary key,
  k     text        not null unique,             -- 버전 + 오류 글 + 난 곳을 묶은 열쇠
  ver   text        not null,                    -- 게임 버전
  msg   text        not null,                    -- 오류 글
  src   text,                                    -- 난 곳: 파일:줄:칸
  stk   text,                                    -- 처음 났을 때의 호출 경로
  scr   text,                                    -- 마지막으로 났을 때 보고 있던 화면
  envs  jsonb       not null default '{}',       -- 기기 종류마다 몇 번 났는지
  n     integer     not null default 1,          -- 모두 몇 번 났는지
  first timestamptz not null default now(),
  last  timestamptz not null default now()
);

-- 표는 아무도 직접 읽거나 쓰지 못합니다. 대시보드(운영자)에서만 봅니다.
alter table public.errs enable row level security;
revoke all on public.errs from anon, authenticated;

-- 게임이 부르는 함수. 길이를 자르고, 모양이 맞지 않는 값은 버립니다.
create or replace function public.log_err(p_ver text, p_msg text, p_src text default null, p_stk text default null, p_scr text default null, p_env text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ver text := left(coalesce(p_ver, ''), 12);
  v_msg text := left(btrim(coalesce(p_msg, '')), 300);
  v_src text := left(coalesce(p_src, ''), 80);
  v_scr text := case when p_scr ~ '^[a-z0-9_.-]{1,24}$' then p_scr end;
  v_env text := case when p_env ~ '^[a-z0-9.-]{1,24}$' then p_env else 'other' end;
  v_k   text;
begin
  if v_ver !~ '^[0-9]+\.[0-9]+\.[0-9]+$' or v_msg = '' then return; end if;
  v_k := md5(v_ver || '|' || v_msg || '|' || v_src);

  update public.errs e
     set n = e.n + 1, last = now(), scr = coalesce(v_scr, e.scr),
         envs = case when e.envs ? v_env or (select count(*) from jsonb_object_keys(e.envs)) < 16
                     then jsonb_set(e.envs, array[v_env], to_jsonb(coalesce((e.envs ->> v_env)::int, 0) + 1))
                     else e.envs end
   where e.k = v_k;
  if found then return; end if;

  delete from public.errs where last < now() - interval '60 days';
  if (select count(*) from public.errs) >= 3000 then return; end if;

  insert into public.errs (k, ver, msg, src, stk, scr, envs)
  values (v_k, v_ver, v_msg, nullif(v_src, ''), left(p_stk, 1500), v_scr, jsonb_build_object(v_env, 1))
  on conflict (k) do update set n = public.errs.n + 1, last = now();
end;
$$;

revoke all on function public.log_err(text, text, text, text, text, text) from public;
grant execute on function public.log_err(text, text, text, text, text, text) to anon, authenticated;

-- 모인 오류 보기: 대시보드의 Table Editor 에서 errs 표를 열거나, 아래를 SQL Editor 에서 실행합니다.
--   select last, n, ver, msg, src, scr, envs from public.errs order by last desc limit 50;   -- 최근에 난 순서
--   select n, ver, msg, src, envs, first, last from public.errs order by n desc limit 50;    -- 많이 난 순서
-- 고친 오류를 지우기:
--   delete from public.errs where ver < '0.99.96';   -- 예: 옛 버전의 줄을 모두
