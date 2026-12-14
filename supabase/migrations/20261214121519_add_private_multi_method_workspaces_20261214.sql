-- Applied to Psyteka Supabase on 2026-12-14.
-- Workspaces contain method references and layout only; original child answer snapshots
-- stay in psy_assessment_drafts / psy_saved_assessments under existing RLS.
create table if not exists public.psy_multi_method_workspaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  participant_ref text not null default '',
  mode text not null default 'one' check (mode in ('one','class')),
  method_ids jsonb not null default '[]'::jsonb,
  layout jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint psy_multi_workspace_title_length check (char_length(title) between 1 and 120),
  constraint psy_multi_workspace_participant_length check (char_length(participant_ref)<=120),
  constraint psy_multi_workspace_methods_array check (jsonb_typeof(method_ids)='array' and jsonb_array_length(method_ids) between 1 and 16),
  constraint psy_multi_workspace_layout_object check (jsonb_typeof(layout)='object' and octet_length(layout::text)<=150000)
);
create index if not exists psy_multi_method_workspaces_owner_updated
  on public.psy_multi_method_workspaces(user_id,updated_at desc);
alter table public.psy_multi_method_workspaces enable row level security;
revoke all on public.psy_multi_method_workspaces from public, anon;
grant select,insert,update,delete on public.psy_multi_method_workspaces to authenticated;
create policy "multi_workspace_select_own" on public.psy_multi_method_workspaces
 for select to authenticated using ((select auth.uid())=user_id);
create policy "multi_workspace_insert_own" on public.psy_multi_method_workspaces
 for insert to authenticated with check ((select auth.uid())=user_id);
create policy "multi_workspace_update_own" on public.psy_multi_method_workspaces
 for update to authenticated using ((select auth.uid())=user_id)
 with check ((select auth.uid())=user_id);
create policy "multi_workspace_delete_own" on public.psy_multi_method_workspaces
 for delete to authenticated using ((select auth.uid())=user_id);
