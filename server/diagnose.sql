-- 「먼저 가보겠습니다」 게임 서버 진단: 읽기만 합니다. 아무것도 바꾸지 않습니다.
-- Supabase 대시보드의 SQL Editor 에 하나씩 붙여 넣어 실행합니다.

-- 1. 표와 데이터베이스의 크기
select pg_size_pretty(pg_database_size(current_database())) as db_size,
       pg_size_pretty(pg_total_relation_size('public.saves')) as saves_total,
       pg_size_pretty(pg_relation_size('public.saves')) as saves_heap;

-- 2. 슬롯마다 줄 수와 압축 기록(z)의 크기: 평균, 가운데, 위 5%, 가장 큰 것
select slot, count(*) as rows,
       round(avg(octet_length(z))) as avg_bytes,
       percentile_cont(0.5) within group (order by octet_length(z)) as p50_bytes,
       percentile_cont(0.95) within group (order by octet_length(z)) as p95_bytes,
       max(octet_length(z)) as max_bytes,
       pg_size_pretty(sum(octet_length(z))) as sum_size
from public.saves group by slot order by slot;

-- 3. 사람마다 줄 수와 차지하는 크기
select count(*) as users, round(avg(n), 2) as rows_per_user,
       round(avg(b)) as avg_bytes_per_user, max(b) as max_bytes_per_user
from (select user_id, count(*) as n, sum(octet_length(z)) as b from public.saves group by user_id) t;

-- 4. 실제로 디스크에 저장된 크기(Postgres 가 한 번 더 줄인 뒤)와 원래 크기
select pg_size_pretty(sum(pg_column_size(z))) as stored, pg_size_pretty(sum(octet_length(z))) as raw from public.saves;

-- 5. 하루, 한 달 사이에 기록을 올린 사람 수(로그인해서 플레이한 사람의 수에 가깝습니다)
select count(distinct user_id) filter (where updated_at > now() - interval '1 day') as wrote_1d,
       count(distinct user_id) filter (where updated_at > now() - interval '7 days') as wrote_7d,
       count(distinct user_id) filter (where updated_at > now() - interval '30 days') as wrote_30d
from public.saves;

-- 6. 덮어쓰기로 생긴 죽은 줄과 마지막 자동 청소 시각(죽은 줄이 산 줄보다 훨씬 많으면 표가 부풀어 있는 것)
select n_live_tup, n_dead_tup, last_autovacuum, last_autoanalyze from pg_stat_user_tables where relname = 'saves';

-- 7. 가입한 계정 수
select count(*) as accounts from auth.users;
