-- Run in a test transaction. No existing accounts are referenced.
begin;
-- DDL
do $$
declare
 u uuid:=gen_random_uuid(); v uuid:=gen_random_uuid(); w uuid:=gen_random_uuid();
 o uuid; a uuid; b uuid; p uuid; q uuid; r uuid; snap jsonb; x uuid;
begin
 insert into auth.users(id) values(u),(v),(w);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated','is_anonymous',false)::text,true);
 set local role authenticated;
 o:=public.psy_create_organization('Тестовый кабинет');
 insert into public.psy_team_classes(organization_id,name) values(o,'7а') returning id into a;
 insert into public.psy_team_classes(organization_id,name) values(o,'7б') returning id into b;
 insert into public.psy_team_pupils(organization_id,class_id,name) values(o,a,'Тест 1') returning id into p;
 insert into public.psy_team_pupils(organization_id,class_id,name) values(o,b,'Тест 2') returning id into q;
 insert into public.psy_pupil_classes(user_id,name) values(u,'Тестовая группа') returning id into x;
 update public.psy_pupil_classes set school_year=2026 where id=x;
 insert into public.psy_pupils(user_id,name,class_id) values(u,'Тест 3',x) returning id into x;
 update public.psy_pupils set notes='Тест' where id=x;
 insert into public.psy_saved_assessments(user_id,title,method_name,snapshot)
 values(u,'Тест','Методика',jsonb_build_object('calcMode','one','rows',jsonb_build_array(jsonb_build_object('pupilId',x))));
 if not exists(select from public.psy_workspace_history(array[x]) h where h.title='Тест') then raise exception 'personal history'; end if;
 update public.psy_saved_assessments set trashed_at=now() where user_id=u;
 if exists(select from public.psy_workspace_history(array[x])) then raise exception 'trash'; end if;
 reset role;
 insert into public.psy_organization_members(organization_id,user_id,member_role) values(o,v,'member');
 set local role authenticated;
 update public.psy_organization_members set position_title='Тест' where organization_id=o and user_id=v;
 if not found then raise exception 'position'; end if;
 insert into public.psy_team_access(organization_id,class_id,user_id) values(o,a,v);
 snap:=jsonb_build_object('calcMode','one','scoreArchive','{"results":[{"raw":0}]}'::jsonb,'rows',jsonb_build_array(jsonb_build_object('pupilId',p)));
 perform set_config('request.jwt.claims',jsonb_build_object('sub',v,'role','authenticated','is_anonymous',false)::text,true);
 if exists(select from public.psy_pupils where id=x) or exists(select from public.psy_workspace_history(array[x])) then raise exception 'private data'; end if;
 if (select count(*) from public.psy_team_pupils where organization_id=o)<>1 then raise exception 'assignment'; end if;
 update public.psy_team_pupils set name='Нет' where id=p;
 if found then raise exception 'read only'; end if;
 update public.psy_team_access set can_edit=true where class_id=a;
 if found then raise exception 'self promotion'; end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u)::text,true);
 update public.psy_team_access set can_edit=true where class_id=a;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',v)::text,true);
 update public.psy_team_pupils set name='Тест 4' where id=p and revision=1;
 if not found then raise exception 'edit'; end if;
 update public.psy_team_pupils set name='Нет' where id=p and revision=1;
 if found then raise exception 'concurrent update'; end if;
 begin
  insert into public.psy_team_results(organization_id,class_id,title,method_name,snapshot) values(o,a,'Тест','М',jsonb_set(snap,'{rows,0,pupilId}',to_jsonb(q)));
  raise exception 'wrong roster';
 exception when raise_exception then if sqlerrm not like 'Выберите участников%' then raise; end if;
 end;
 insert into public.psy_team_results(organization_id,class_id,title,method_name,snapshot) values(o,a,'Тест','М',snap) returning id into r;
 update public.psy_team_results set title='Тест 5' where id=r;
 insert into public.psy_team_drafts(organization_id,class_id,user_id,method_name,calc_mode,snapshot) values(o,a,v,'М','one',snap);
 if not exists(select from public.psy_workspace_history(array[p],o) h where h.id=r) then raise exception 'team history'; end if;
 if not exists(select from public.psy_workspace_coverage(o) where source=r and scored) then raise exception 'zero score'; end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',w)::text,true);
 if exists(select from public.psy_workspace_coverage(o) where source=r) or exists(select from public.psy_team_results where id=r) then raise exception 'outsider'; end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u)::text,true);
 if exists(select from public.psy_team_drafts where class_id=a) then raise exception 'private draft'; end if;
 delete from public.psy_organization_members where organization_id=o and user_id=v;
 if not exists(select from public.psy_team_results where id=r and revision=2) then raise exception 'retention'; end if;
 if not exists(select from public.psy_team_events where organization_id=o and actor=v) then raise exception 'audit'; end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',v)::text,true);
 if exists(select from public.psy_team_results where id=r) or exists(select from public.psy_team_pupils where id=p) then raise exception 'revocation'; end if;
 reset role;
end $$;
select 'OK' as checks;
rollback;
