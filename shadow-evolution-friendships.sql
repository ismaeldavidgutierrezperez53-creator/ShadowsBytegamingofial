-- Shadow Evolution phase 3: explicit, consent-based friendships.
-- Apply in a staging Supabase project first. New objects only; no existing data changed.
begin;
create table public.sb_evo_friendships (
  requester_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> recipient_id),
  primary key (requester_id,recipient_id)
);
create unique index sb_evo_friendships_pair on public.sb_evo_friendships
 (least(requester_id,recipient_id), greatest(requester_id,recipient_id));
create index sb_evo_friendships_recipient on public.sb_evo_friendships(recipient_id);
create table public.sb_evo_friend_daily (
 user_id uuid not null references auth.users(id) on delete cascade,
 day date not null, requests integer not null check (requests between 1 and 20),
 primary key(user_id,day)
);
alter table public.sb_evo_friendships enable row level security;
alter table public.sb_evo_friend_daily enable row level security;
revoke all on public.sb_evo_friendships, public.sb_evo_friend_daily from public, anon, authenticated;

-- Only the caller's relationships; private profiles do not expose profile details.
-- A block in either direction hides the relationship.
create function public.sb_evo_friend_list()
returns table(friend_id uuid, display_name text, username text, is_public boolean, status text, direction text)
language sql stable security definer set search_path = ''
as $$
 select case when f.requester_id=auth.uid() then f.recipient_id else f.requester_id end,
        case when p.is_public then p.display_name::text else null end,
        case when p.is_public then p.username::text else null end,
        coalesce(p.is_public,false), f.status,
        case when f.requester_id=auth.uid() then 'outgoing' else 'incoming' end
 from public.sb_evo_friendships f
 left join public.profiles p on p.id=case when f.requester_id=auth.uid() then f.recipient_id else f.requester_id end
 where auth.uid() is not null and auth.uid() in (f.requester_id,f.recipient_id)
 and not exists(select 1 from public.member_blocks b
 where (b.blocker_id=f.requester_id and b.blocked_id=f.recipient_id)
 or (b.blocker_id=f.recipient_id and b.blocked_id=f.requester_id))
 order by f.updated_at desc limit 200;
$$;
create function public.sb_evo_friend_action(target uuid, action text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid(); affected integer; quota integer;
begin
 if me is null or target is null or me=target then raise exception 'Acción no disponible'; end if;
 if action not in ('request','accept','reject','cancel','remove') or action is null then raise exception 'Acción no disponible'; end if;
 -- Serialize relationship operations on the same pair.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
   least(me,target)::text || ':' || greatest(me,target)::text, 73));
 if action in ('request','accept') then
   -- The existing moderation status table is authoritative for active bans/suspensions.
   if exists(select 1 from public.member_moderation_status m
    where m.user_id in (me,target) and
    (m.action='ban' or (m.action='suspend' and m.expires_at>now())))
   then raise exception 'Acción no disponible'; end if;
   if exists(select 1 from public.member_blocks b where
    (b.blocker_id=me and b.blocked_id=target) or (b.blocker_id=target and b.blocked_id=me))
   then raise exception 'Acción no disponible'; end if;
   if not exists(select 1 from public.profiles p where p.id=target and p.is_public is true)
   or not exists(select 1 from public.profiles p where p.id=me and p.is_public is true)
   then raise exception 'Acción no disponible'; end if;
 end if;
 if action='request' then
   if exists(select 1 from public.sb_evo_friendships f where
    (f.requester_id=me and f.recipient_id=target) or (f.requester_id=target and f.recipient_id=me))
   then raise exception 'Ya existe una relación o solicitud'; end if;
   insert into public.sb_evo_friend_daily(user_id,day,requests)
   values(me,(now() at time zone 'UTC')::date,1)
   on conflict(user_id,day) do update set requests=sb_evo_friend_daily.requests+1
   where sb_evo_friend_daily.requests<20 returning requests into quota;
   if quota is null then raise exception 'Límite diario de solicitudes alcanzado'; end if;
   insert into public.sb_evo_friendships(requester_id,recipient_id) values(me,target);
   return 'pending';
 elsif action='accept' then
   update public.sb_evo_friendships set status='accepted',updated_at=now()
    where requester_id=target and recipient_id=me and status='pending';
 elsif action='reject' then
   delete from public.sb_evo_friendships where requester_id=target and recipient_id=me and status='pending';
 elsif action='cancel' then
   delete from public.sb_evo_friendships where requester_id=me and recipient_id=target and status='pending';
 else
   delete from public.sb_evo_friendships where status='accepted' and
   ((requester_id=me and recipient_id=target) or (requester_id=target and recipient_id=me));
 end if;
 get diagnostics affected=row_count;
 if affected<>1 then raise exception 'La relación ya no está disponible'; end if;
 return case when action='accept' then 'accepted' else 'removed' end;
end;
$$;
revoke all on function public.sb_evo_friend_list() from public, anon, authenticated;
revoke all on function public.sb_evo_friend_action(uuid,text) from public, anon, authenticated;
grant execute on function public.sb_evo_friend_list() to authenticated;
grant execute on function public.sb_evo_friend_action(uuid,text) to authenticated;
-- Read only the caller's own daily quota.
create function public.sb_evo_friend_quota()
returns integer
language sql stable security definer set search_path = ''
as $
 select coalesce((select d.requests from public.sb_evo_friend_daily d
 where d.user_id=auth.uid() and d.day=(now() at time zone 'UTC')::date),0);
$;
revoke all on function public.sb_evo_friend_quota() from public, anon, authenticated;
grant execute on function public.sb_evo_friend_quota() to authenticated;

-- Admin-only aggregates, not individual friendship or request records.
create function public.sb_evo_friend_rate_summary()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $
begin
 if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin'
 or not exists(select 1 from public.site_staff_roles s where s.user_id=auth.uid() and s.role in ('owner','admin'))
 then raise exception 'Acceso no autorizado'; end if;
 return (select jsonb_build_object('accounts',count(*),'requests',coalesce(sum(d.requests),0),
 'at_limit',count(*) filter(where d.requests>=20))
 from public.sb_evo_friend_daily d where d.day=(now() at time zone 'UTC')::date);
end;
$;
revoke all on function public.sb_evo_friend_rate_summary() from public, anon, authenticated;
grant execute on function public.sb_evo_friend_rate_summary() to authenticated;
commit;
-- Deployment gate: verify existing moderation restrictions and the status schema in staging
-- before production. The proposal checks active bans and suspensions. Verify block behavior, rate limit, private
-- profiles, caller identity, concurrent requests, and grants with two test accounts.
-- Existing blocks suppress list and requests; removing a block can reveal an old
-- accepted relationship again. Decide whether to remove it on block before release.
