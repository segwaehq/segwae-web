-- Match Score daily cap (2026-12-02).
-- Run this once in the Supabase SQL editor. Safe to re-run.
--
-- Until this runs, /api/ai/match-score keeps working UNCAPPED (it fails open and
-- logs "[match-score] daily cap check failed"). After it runs, each user gets
-- MATCH_SCORE_DAILY_CAP (lib/ai/matchUsage.ts) scores per day, reset at
-- midnight Africa/Lagos.

create table if not exists public.ai_match_usage (
  user_id    uuid    not null references public.users(id) on delete cascade,
  usage_date date    not null,
  count      integer not null default 0 check (count >= 0),
  primary key (user_id, usage_date)
);

-- RLS on with no policies: only the server's service-role client touches this.
alter table public.ai_match_usage enable row level security;

-- Atomically claims one Match Score for today. Returns false when the user has
-- already used p_cap today. The conditional upsert is a single statement, so
-- concurrent requests can't both slip past the cap.
create or replace function public.consume_match_score(p_user_id uuid, p_cap integer)
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'Africa/Lagos')::date;
  v_count integer;
begin
  if p_cap is null or p_cap <= 0 then
    return false;
  end if;

  insert into public.ai_match_usage as u (user_id, usage_date, count)
  values (p_user_id, v_today, 1)
  on conflict (user_id, usage_date)
    do update set count = u.count + 1
    where u.count < p_cap
  returning u.count into v_count;

  return v_count is not null;
end;
$$;

-- Gives back one claimed score when the AI call fails, so errors never count.
create or replace function public.refund_match_score(p_user_id uuid)
returns void
language sql
security invoker
set search_path = public
as $$
  update public.ai_match_usage
     set count = count - 1
   where user_id = p_user_id
     and usage_date = (now() at time zone 'Africa/Lagos')::date
     and count > 0;
$$;

-- Server-only: users must not be able to call these with their own key.
revoke all on function public.consume_match_score(uuid, integer) from public, anon, authenticated;
revoke all on function public.refund_match_score(uuid) from public, anon, authenticated;
grant execute on function public.consume_match_score(uuid, integer) to service_role;
grant execute on function public.refund_match_score(uuid) to service_role;
