begin;
-- One transaction: any invalid or stale row rolls back the entire selection.
create function public.mark_attendance_present(items jsonb) returns integer
language plpgsql security definer set search_path='' as $$
declare item record; s public.shifts; a public.shift_attendance; total integer:=0;
begin
 if not public.is_admin() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if items is null or jsonb_typeof(items)<>'array' then raise exception 'Selección inválida'; end if;
 if jsonb_array_length(items) not between 1 and 200 then raise exception 'Selecciona entre 1 y 200 turnos.'; end if;
 if exists(select 1 from jsonb_to_recordset(items) as r(shift_id uuid,shift_version integer,attendance_version integer)
   where shift_id is null or shift_version is null or shift_version<1 or attendance_version is null or attendance_version<0)
 or (select count(distinct r.shift_id) from jsonb_to_recordset(items) as r(shift_id uuid))<>jsonb_array_length(items)
 then raise exception 'La selección contiene datos inválidos o turnos repetidos.'; end if;
 -- Same lock order for simultaneous bulk requests; single attendance edits lock shifts first too.
 perform 1 from public.shifts where workspace_id=public.current_workspace()
   and id in(select r.shift_id from jsonb_to_recordset(items) as r(shift_id uuid)) order by id for update;
 for item in select * from jsonb_to_recordset(items) as r(shift_id uuid,shift_version integer,attendance_version integer) order by shift_id loop
   select * into s from public.shifts where id=item.shift_id and workspace_id=public.current_workspace();
   if s.id is null or s.version<>item.shift_version then
     raise exception 'Un turno cambió o ya no está disponible. Recarga y revisa la selección. No se guardó ninguna asistencia.' using errcode='40001';
   end if;
   select * into a from public.shift_attendance where shift_id=s.id for update;
   -- Reuse authorization, eligibility, attendance version checks, triggers and audit.
   perform public.save_attendance(s.id,'present',coalesce(a.notes,''),item.attendance_version);
   total:=total+1;
 end loop;
 return total;
end $$;
revoke all on function public.mark_attendance_present(jsonb) from public,anon,service_role;
grant execute on function public.mark_attendance_present(jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
