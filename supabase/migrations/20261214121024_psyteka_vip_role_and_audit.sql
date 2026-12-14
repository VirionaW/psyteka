-- Applied to Psyteka Supabase on 2026-12-14. Existing grants are preserved.
alter table public.psy_account_roles drop constraint psy_account_roles_role_check;
alter table public.psy_account_roles add constraint psy_account_roles_role_check check (role in ('owner','moderator','shadow','vip'));
alter table public.psy_role_security_events drop constraint psy_role_security_events_event_type_check;
alter table public.psy_role_security_events add constraint psy_role_security_events_event_type_check check (event_type in ('shadow_assigned','owner_assigned','moderator_assigned','moderator_removed','vip_assigned','vip_removed'));
