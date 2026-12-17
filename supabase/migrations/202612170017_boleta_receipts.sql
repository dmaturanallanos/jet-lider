begin;
alter table public.payment_entries
 add column boleta_received_at timestamptz,
 add column boleta_received_by uuid,
 add constraint receipt_actor_same_workspace foreign key(workspace_id,boleta_received_by) references public.profiles(workspace_id,id),
 add constraint receipt_actor_required check((boleta_received_at is null)=(boleta_received_by is null));

create function public.set_boleta_received(target_worker uuid,target_week date,received boolean,expected_version integer) returns void
language plpgsql security definer set search_path='' as $$
declare previous public.payment_entries; mode text;
begin
 if not public.is_admin() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if received is null or target_week is null or extract(isodow from target_week)<>1 or expected_version is null or expected_version<1 then
   raise exception 'Semana, estado o versión inválidos';
 end if;
 -- Same lock order as preparation, preserving serialization with edits.
 perform 1 from public.workers where id=target_worker and workspace_id=public.current_workspace() for update;
 if not found then raise exception 'Trabajador no disponible'; end if;
 select * into previous from public.payment_entries where worker_id=target_worker and week_start=target_week and workspace_id=public.current_workspace() for update;
 if previous.id is null then raise exception 'Guarda primero la preparación de este pago semanal.'; end if;
 if previous.version<>expected_version then raise exception 'El pago cambió. Recarga antes de actualizar la recepción.' using errcode='40001'; end if;
 select employment_type into mode from public.worker_private_details where id=target_worker;
 if received and (mode is distinct from 'boleta' or previous.contract_net is not null) then
   raise exception 'La recepción corresponde solo a boletas de honorarios.';
 end if;
 if received=(previous.boleta_received_at is not null) then return; end if;
 update public.payment_entries set boleta_received_at=case when received then now() end,
   boleta_received_by=case when received then auth.uid() end,updated_by=auth.uid() where id=previous.id;
end $$;
revoke all on function public.set_boleta_received(uuid,date,boolean,integer) from public,anon,service_role;
grant execute on function public.set_boleta_received(uuid,date,boolean,integer) to authenticated;

-- A received document must explicitly return to pending before editing its preparation.
create function public.protect_received_payment() returns trigger language plpgsql set search_path='' as $$
begin
 if old.boleta_received_at is not null and
   (new.overtime_minutes is distinct from old.overtime_minutes or new.additions is distinct from old.additions
   or new.deductions is distinct from old.deductions or new.contract_net is distinct from old.contract_net
   or new.notes is distinct from old.notes or new.worker_id is distinct from old.worker_id or new.week_start is distinct from old.week_start)
 then raise exception 'Vuelve la boleta a pendientes antes de editar su preparación.'; end if;
 return new;
end $$;
revoke all on function public.protect_received_payment() from public,anon,authenticated;
create trigger protect_received_payment before update on public.payment_entries for each row execute function public.protect_received_payment();

create or replace function public.audit_payload(entity_name text,document jsonb) returns jsonb language sql immutable set search_path='' as $$
 select jsonb_object_agg(key,value) from jsonb_each(document)
 where key=any(array['status','active','worker_id','starts_at','ends_at','start_date','end_date','all_day','break_minutes','type_id','type','title','description','visibility','pinned','priority','due_at','location','shared_note','entry_date','period','series_id','task_id','shift_id','completed_at','completed_by','version'])
 or (entity_name in ('shifts','shift_attendance','payment_entries','contract_monthly_payments') and key='notes') or (entity_name='profiles' and key='role') or (entity_name='task_comments' and key='body')
 or (entity_name='worker_private_details' and key='employment_type') or (entity_name='payment_entries' and key=any(array['week_start','overtime_minutes','additions','deductions','contract_net','boleta_received_at','boleta_received_by']))
 or (entity_name='contract_monthly_payments' and key=any(array['month_start','salary_net','advance_net']));
$$;
notify pgrst,'reload schema';
commit;
