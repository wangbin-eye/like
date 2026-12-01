-- 037: 同账号双设备（王彬 / 常景琪共用一个 Supabase 账号）
-- 1) 消息区分「这台设备是谁发的」
-- 2) 每日问候的原子领取（普通 / 凌晨各一次，两台设备不会重复弹）

alter table public.messages
  add column if not exists sender_role text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'messages_sender_role_check'
  ) then
    alter table public.messages
      add constraint messages_sender_role_check check (sender_role is null or sender_role in ('boy', 'girl'));
  end if;
end $$;

create table if not exists public.greeting_claims (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  slot text not null check (slot in ('day', 'late')),
  claim_date date not null,
  claimed_role text,
  created_at timestamptz not null default now(),
  unique (couple_id, slot, claim_date)
);

create index if not exists greeting_claims_couple_idx
  on public.greeting_claims (couple_id, claim_date);

alter table public.greeting_claims enable row level security;

drop policy if exists "greeting claims read by couple" on public.greeting_claims;
drop policy if exists "greeting claims insert by couple" on public.greeting_claims;

create policy "greeting claims read by couple"
  on public.greeting_claims for select
  using (public.is_couple_member(couple_id));

create policy "greeting claims insert by couple"
  on public.greeting_claims for insert
  with check (public.is_couple_member(couple_id));

-- 两台设备同时打开时，唯一约束保证只有一个 insert 成功，另一台静默跳过。
