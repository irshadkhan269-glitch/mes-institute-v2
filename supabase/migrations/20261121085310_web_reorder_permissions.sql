-- MES Institute web platform · migration 12
-- Let the permission matrix govern reordering: lessons with lessons.manage (Instructors have it),
-- modules with courses.manage. The legacy academic check keeps working. Bodies are otherwise unchanged.
create or replace function private.move_lesson_impl(p_lesson uuid, p_direction integer)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  cur public.lessons%rowtype;
  other public.lessons%rowtype;
begin
  if not (private.can_manage_academics() or private.has_permission('lessons.manage')) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  select * into cur from public.lessons where id = p_lesson;
  if not found then return; end if;
  select * into other from public.lessons
  where module_id = cur.module_id
    and (case when p_direction < 0 then position < cur.position else position > cur.position end)
  order by case when p_direction < 0 then -position else position end
  limit 1;
  if not found then return; end if;
  update public.lessons set position = other.position where id = cur.id;
  update public.lessons set position = cur.position where id = other.id;
end $function$;

create or replace function private.move_module_impl(p_module uuid, p_direction integer)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  cur public.course_modules%rowtype;
  other public.course_modules%rowtype;
begin
  if not (private.can_manage_academics() or private.has_permission('courses.manage')) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  select * into cur from public.course_modules where id = p_module;
  if not found then return; end if;
  select * into other from public.course_modules
  where course_id = cur.course_id
    and (case when p_direction < 0 then position < cur.position else position > cur.position end)
  order by case when p_direction < 0 then -position else position end
  limit 1;
  if not found then return; end if;
  update public.course_modules set position = other.position where id = cur.id;
  update public.course_modules set position = cur.position where id = other.id;
end $function$;
