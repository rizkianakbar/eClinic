-- Signing in rewrites profiles.active_clinic_id with the same value, which filled the activity log with
-- "changed staff" rows that changed nothing. An update that only touches updated_at is not logged any more.
create or replace function private.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row jsonb := to_jsonb(coalesce(new, old));
  v_clinic_id uuid;
  v_organization_id uuid;
begin
  if tg_op = 'UPDATE' and to_jsonb(new) - 'updated_at' = to_jsonb(old) - 'updated_at' then
    return new;
  end if;

  v_clinic_id := case
    when tg_table_name = 'clinics' then (v_row ->> 'id')::uuid
    when v_row ? 'organization_id' then coalesce(private.auth_clinic_id(), (v_row ->> 'clinic_id')::uuid)
    else (v_row ->> 'clinic_id')::uuid
  end;
  v_organization_id := coalesce(
    (v_row ->> 'organization_id')::uuid,
    case when tg_table_name = 'organizations' then (v_row ->> 'id')::uuid end,
    (select organization_id from public.clinics where id = v_clinic_id)
  );

  insert into public.audit_logs (organization_id, clinic_id, actor_id, action, table_name, record_id, before, after)
  values (
    v_organization_id,
    v_clinic_id,
    auth.uid(),
    lower(tg_op),
    tg_table_name,
    (v_row ->> 'id')::uuid,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return coalesce(new, old);
end;
$$;
