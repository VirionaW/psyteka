-- Applied to production on 2026-12-14. No existing assessments rewritten.

create table public.psy_pupil_classes (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 name text not null check (char_length(btrim(name)) between 1 and 80),
 grade smallint check (grade between 1 and 12), created_at timestamptz not null default now(), unique(user_id,id)
);
create unique index psy_pupil_classes_unique_name on public.psy_pupil_classes(user_id,lower(btrim(name)));
create table public.psy_pupils (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 class_id uuid, name text not null check (char_length(btrim(name)) between 1 and 120),
 archived boolean not null default false, created_at timestamptz not null default now(),
 foreign key(user_id,class_id) references public.psy_pupil_classes(user_id,id) on delete restrict
);
create index psy_pupils_owner_class on public.psy_pupils(user_id,class_id);
alter table public.psy_pupil_classes enable row level security;
alter table public.psy_pupils enable row level security;
revoke all on public.psy_pupil_classes,public.psy_pupils from public,anon,authenticated;
grant select,insert,update on public.psy_pupil_classes,public.psy_pupils to authenticated;
create policy pupil_classes_personal on public.psy_pupil_classes for all to authenticated
 using (user_id=(select auth.uid()) and coalesce((select (auth.jwt()->>'is_anonymous')::boolean),false)=false)
 with check (user_id=(select auth.uid()) and coalesce((select (auth.jwt()->>'is_anonymous')::boolean),false)=false);
create policy pupils_personal on public.psy_pupils for all to authenticated
 using (user_id=(select auth.uid()) and coalesce((select (auth.jwt()->>'is_anonymous')::boolean),false)=false)
 with check (user_id=(select auth.uid()) and coalesce((select (auth.jwt()->>'is_anonymous')::boolean),false)=false);
create function public.psy_pupil_history(p_pupil_id uuid)
 returns table(id uuid,title text,method_name text,created_at timestamptz,updated_at timestamptz,calc_mode text)
 language sql stable security invoker set search_path='' as $$
 select a.id,a.title,a.method_name,a.created_at,a.updated_at,a.snapshot->>'calcMode'
 from public.psy_saved_assessments a
 where a.user_id=(select auth.uid())
 and exists(select 1 from public.psy_pupils p where p.id=p_pupil_id and p.user_id=(select auth.uid()))
 and (a.snapshot @> jsonb_build_object('rows',jsonb_build_array(jsonb_build_object('pupilId',p_pupil_id::text)))
 or exists(select 1 from jsonb_each(case when jsonb_typeof(a.snapshot#>'{sociometryVariants,banks}')='object' then a.snapshot#>'{sociometryVariants,banks}' else '{}'::jsonb end) b
 where b.value @> jsonb_build_object('rows',jsonb_build_array(jsonb_build_object('pupilId',p_pupil_id::text)))))
 order by a.created_at desc,a.id;
 $$;
revoke all on function public.psy_pupil_history(uuid) from public,anon;
grant execute on function public.psy_pupil_history(uuid) to authenticated;
