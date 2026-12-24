-- Existing IDs, named assessments, answer banks and access policies stay intact.
alter table public.psy_pupil_classes
 add column archived boolean not null default false,
 add column school_year smallint check(school_year between 1900 and 2200),
 add column revision integer not null default 1;
alter table public.psy_pupils
 add column birth_date date,
 add column notes text not null default '' check(length(notes)<=4000),
 add column revision integer not null default 1;
alter table public.psy_saved_assessments add column trashed_at timestamptz;
alter table public.psy_organization_members
 add column display_name text not null default '' check(length(display_name)<=100),
 add column position_title text not null default '' check(length(position_title)<=100);
grant update(display_name,position_title) on public.psy_organization_members to authenticated;
create policy manage_team_labels on public.psy_organization_members for update to authenticated
 using (private.psy_is_org_owner(organization_id) and (auth.jwt()->>'is_anonymous') is distinct from 'true')
 with check (private.psy_is_org_owner(organization_id));

create table public.psy_team_classes (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.psy_organizations on delete cascade,
 name text not null check(length(btrim(name)) between 1 and 80),
 grade smallint check(grade between 1 and 12),
 school_year smallint check(school_year between 1900 and 2200),
 archived boolean not null default false,
 revision integer not null default 1,
 unique(organization_id,id)
);
create table public.psy_team_access (
 organization_id uuid not null, class_id uuid not null, user_id uuid not null,
 can_edit boolean not null default false,
 primary key(organization_id,class_id,user_id),
 foreign key(organization_id,class_id) references public.psy_team_classes(organization_id,id) on delete cascade,
 foreign key(organization_id,user_id) references public.psy_organization_members(organization_id,user_id) on delete cascade
);
create index psy_team_access_members on public.psy_team_access(organization_id,user_id);
create table public.psy_team_pupils (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null, class_id uuid not null,
 name text not null check(length(btrim(name)) between 1 and 120),
 sex text check(sex in ('m','f')), birth_date date,
 notes text not null default '' check(length(notes)<=4000),
 archived boolean not null default false, revision integer not null default 1,
 foreign key(organization_id,class_id) references public.psy_team_classes(organization_id,id) on delete cascade
);
create index psy_team_pupils_class on public.psy_team_pupils(organization_id,class_id);
create table public.psy_team_results (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null, class_id uuid not null,
 created_by uuid not null default auth.uid(),
 title text not null check(length(btrim(title)) between 1 and 120),
 method_name text not null check(length(btrim(method_name)) between 1 and 220),
 snapshot jsonb not null check(jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<1200000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 revision integer not null default 1, trashed_at timestamptz,
 foreign key(organization_id,class_id) references public.psy_team_classes(organization_id,id) on delete cascade
);
create index psy_team_results_class on public.psy_team_results(organization_id,class_id,updated_at desc);
create table public.psy_team_drafts (
 organization_id uuid not null, class_id uuid not null, user_id uuid not null,
 method_name text not null check(length(btrim(method_name)) between 1 and 220),
 calc_mode text not null check(calc_mode in ('one','class')),
 snapshot jsonb not null check(jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<1200000),
 updated_at timestamptz not null default now(),
 primary key(organization_id,class_id,user_id,method_name,calc_mode),
 foreign key(organization_id,class_id) references public.psy_team_classes(organization_id,id) on delete cascade,
 foreign key(organization_id,user_id) references public.psy_organization_members(organization_id,user_id) on delete cascade
);
create index psy_team_draft_owner on public.psy_team_drafts(organization_id,user_id);
create table public.psy_team_events (
 id bigint generated always as identity primary key,
 organization_id uuid not null references public.psy_organizations on delete cascade,
 class_id uuid, actor uuid, happened_at timestamptz not null default now(),
 subject text not null, action text not null
);
create index psy_team_events_org on public.psy_team_events(organization_id,id desc);
do $block$
declare t text;
begin
 foreach t in array array['psy_team_classes','psy_team_access','psy_team_pupils','psy_team_results','psy_team_drafts','psy_team_events'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
  execute format('create policy registered on public.%I as restrictive for all to authenticated using ((select auth.uid()) is not null and (select auth.jwt()->>''is_anonymous'') is distinct from ''true'')',t);
 end loop;
end $block$;
grant insert(organization_id,name,grade,school_year),update(name,grade,school_year,archived) on public.psy_team_classes to authenticated;
grant insert,delete,update(can_edit) on public.psy_team_access to authenticated;
grant insert(organization_id,class_id,name,sex,birth_date,notes),update(class_id,name,sex,birth_date,notes,archived) on public.psy_team_pupils to authenticated;
grant insert(id,organization_id,class_id,title,method_name,snapshot),update(title,snapshot,trashed_at) on public.psy_team_results to authenticated;
grant insert,delete,update(snapshot,updated_at) on public.psy_team_drafts to authenticated;

create policy owner_access on public.psy_team_access for all to authenticated
 using(private.psy_is_org_owner(organization_id)) with check(private.psy_is_org_owner(organization_id));
create policy my_access on public.psy_team_access for select to authenticated using(user_id=(select auth.uid()));
create function private.psy_class_right(o uuid,c uuid,writing boolean)
returns boolean language sql stable security invoker set search_path='' as $$
 select private.psy_is_org_owner(o) or exists(
  select 1 from public.psy_team_access a where a.organization_id=o and a.class_id=c
  and a.user_id=(select auth.uid()) and (not writing or a.can_edit))
$$;
revoke all on function private.psy_class_right from public,anon;
grant execute on function private.psy_class_right to authenticated;
create policy class_management on public.psy_team_classes for all to authenticated
 using(private.psy_is_org_owner(organization_id)) with check(private.psy_is_org_owner(organization_id));
create policy assigned_classes on public.psy_team_classes for select to authenticated
 using(private.psy_class_right(organization_id,id,false));
create policy roster_read on public.psy_team_pupils for select to authenticated
 using(private.psy_class_right(organization_id,class_id,false));
create policy roster_write on public.psy_team_pupils for all to authenticated
 using(private.psy_class_right(organization_id,class_id,true))
 with check(private.psy_class_right(organization_id,class_id,true));
create policy results_read on public.psy_team_results for select to authenticated
 using(private.psy_class_right(organization_id,class_id,false));
create policy results_write on public.psy_team_results for all to authenticated
 using(private.psy_class_right(organization_id,class_id,true))
 with check(private.psy_class_right(organization_id,class_id,true));
create policy own_team_drafts on public.psy_team_drafts for all to authenticated
 using(user_id=(select auth.uid()) and private.psy_class_right(organization_id,class_id,true))
 with check(user_id=(select auth.uid()) and private.psy_class_right(organization_id,class_id,true));
create policy audit_read on public.psy_team_events for select to authenticated using(private.psy_is_org_owner(organization_id));

create function private.psy_workspace_revision() returns trigger language plpgsql set search_path='' as $$
begin
 new.revision:=old.revision+1;
 if tg_table_name='psy_team_results' then new.updated_at:=clock_timestamp(); end if;
 return new;
end $$;
create trigger bump_revision before update on public.psy_team_classes for each row execute function private.psy_workspace_revision();
create trigger bump_revision before update on public.psy_team_pupils for each row execute function private.psy_workspace_revision();
create trigger bump_revision before update on public.psy_team_results for each row execute function private.psy_workspace_revision();
create trigger bump_revision before update on public.psy_pupil_classes for each row execute function private.psy_workspace_revision();
create trigger bump_revision before update on public.psy_pupils for each row execute function private.psy_workspace_revision();

-- Even a direct API write may only include the selected class. No joining by name.
create function private.psy_validate_class_result() returns trigger language plpgsql set search_path='' as $$
declare bank jsonb;
begin
 if coalesce(new.snapshot->>'calcMode','') not in ('one','class')
  or jsonb_typeof(new.snapshot->'rows') is distinct from 'array'
  or jsonb_array_length(new.snapshot->'rows') not between 1 and 300
 then raise exception 'Проверьте список участников'; end if;
 for bank in select new.snapshot union all select value from jsonb_each(coalesce(new.snapshot#>'{sociometryVariants,banks}','{}')) loop
  if jsonb_typeof(bank->'rows') is distinct from 'array' or jsonb_array_length(bank->'rows')>300
    or exists(select 1 from jsonb_array_elements(bank->'rows') r
      left join public.psy_team_pupils p on p.organization_id=new.organization_id and p.class_id=new.class_id and p.id=(r->>'pupilId')::uuid
      where p.id is null)
    or exists(select 1 from jsonb_array_elements(bank->'rows') r group by (r->>'pupilId')::uuid having count(*)>1)
  then raise exception 'Выберите участников одного класса организации без повторов'; end if;
 end loop;
 return new;
end $$;
create trigger validate_class_result before insert or update of snapshot on public.psy_team_results for each row execute function private.psy_validate_class_result();

-- The audit trail intentionally contains no child names, answers, or notes.
create function private.psy_team_audit() returns trigger language plpgsql security definer set search_path='' as $$
declare o uuid; c uuid; a text:=tg_op;
begin
 if tg_table_name='psy_team_classes' then c:=new.id; o:=new.organization_id;
 elsif tg_table_name='psy_organization_members' then o:=coalesce(new.organization_id,old.organization_id);
 else c:=coalesce(new.class_id,old.class_id); o:=coalesce(new.organization_id,old.organization_id);
 end if;
 if tg_table_name='psy_team_results' and tg_op='UPDATE' then
  if new.trashed_at is distinct from old.trashed_at then a:=case when new.trashed_at is null then 'RESTORE' else 'TRASH' end; end if;
 end if;
 insert into public.psy_team_events(organization_id,class_id,actor,subject,action)
 select o,c,auth.uid(),tg_table_name,a where exists(select from public.psy_organizations where id=o);
 return null;
end $$;
revoke all on function private.psy_team_audit(), private.psy_workspace_revision(), private.psy_validate_class_result() from public,anon,authenticated;
create trigger team_audit after insert or update on public.psy_team_classes for each row execute function private.psy_team_audit();
create trigger team_audit after insert or update or delete on public.psy_team_access for each row execute function private.psy_team_audit();
create trigger team_audit after insert or update or delete on public.psy_organization_members for each row execute function private.psy_team_audit();
create trigger team_audit after insert or update on public.psy_team_pupils for each row execute function private.psy_team_audit();
create trigger team_audit after insert or update on public.psy_team_results for each row execute function private.psy_team_audit();

-- Return one row per save, no separate request per child. Caller RLS applies to both branches.
create function public.psy_workspace_history(person_ids uuid[],team_id uuid default null)
returns table(id uuid,title text,method_name text,created_at timestamptz,updated_at timestamptz,calc_mode text,class_id uuid)
language sql stable security invoker set search_path='' as $$
 select s.id,s.title,s.method_name,s.created_at,s.updated_at,s.snapshot->>'calcMode',s.class_id
 from (
  select a.id,a.title,a.method_name,a.created_at,a.updated_at,a.snapshot,null::uuid as class_id
   from public.psy_saved_assessments a where team_id is null and a.user_id=(select auth.uid()) and a.trashed_at is null
  union all
  select a.id,a.title,a.method_name,a.created_at,a.updated_at,a.snapshot,a.class_id
   from public.psy_team_results a where a.organization_id=team_id and a.trashed_at is null
 ) s
 where (select auth.jwt()->>'is_anonymous') is distinct from 'true' and exists(
  select from (select jsonb_array_elements(s.snapshot->'rows') as r
    union all select jsonb_path_query(s.snapshot,'$.sociometryVariants.banks.*.rows[*]')) all_rows
  where r->>'pupilId'=any(person_ids::text[]))
 order by s.created_at desc,s.id
$$;
revoke all on function public.psy_workspace_history from public,anon;
grant execute on function public.psy_workspace_history to authenticated;

-- Coverage never sends answer sheets, notes or scale values to the browser.
create function public.psy_workspace_coverage(team_id uuid default null)
returns table(source uuid, class_id uuid, pupil_id text, method_name text, variant text, created_at timestamptz, scored boolean)
language sql stable security invoker set search_path='' as $$
 with records as (
  select a.id,a.snapshot,a.method_name,a.created_at,null::uuid as cid
  from public.psy_saved_assessments a
  where team_id is null and a.user_id=(select auth.uid()) and a.trashed_at is null
  union all
  select a.id,a.snapshot,a.method_name,a.created_at,a.class_id
  from public.psy_team_results a
  where a.organization_id=team_id and a.trashed_at is null
 )
 select a.id,a.cid,r.item->>'pupilId',a.method_name,b.key,a.created_at,
  coalesce((b.key='' or b.key=a.snapshot#>>'{sociometryVariants,active}')
    and z.score<>'null'::jsonb and coalesce(z.score->>'complete','true')<>'false'
    and coalesce(r.item->>'attendance','')<>'absent',false)
 from records a
 cross join lateral jsonb_each(case when jsonb_typeof(a.snapshot#>'{sociometryVariants,banks}')='object'
   and a.snapshot#>'{sociometryVariants,banks}'<>'{}'::jsonb then a.snapshot#>'{sociometryVariants,banks}'
   else jsonb_build_object('',a.snapshot) end) b
 cross join lateral jsonb_array_elements(case when jsonb_typeof(b.value->'rows')='array'
   then b.value->'rows' else '[]'::jsonb end) with ordinality r(item,n)
 cross join lateral (select a.snapshot#>'{scoreArchive,results}'->(r.n::int-1) as score) z
 where (select auth.jwt()->>'is_anonymous') is distinct from 'true'
  and r.item->>'pupilId' is not null
 order by a.id,b.key,r.n
$$;
revoke all on function public.psy_workspace_coverage from public,anon;
grant execute on function public.psy_workspace_coverage to authenticated;
