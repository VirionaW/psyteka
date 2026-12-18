-- Only explicit selections or reviewed class imports set this field.
-- Existing pupils, answers and saved reports are unchanged.
alter table public.psy_pupils add column sex text
  constraint psy_pupils_sex_check check (sex in ('m','f'));
notify pgrst, 'reload schema';
