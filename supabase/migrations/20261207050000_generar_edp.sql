-- Genera un EDP para una obra y período, congela los reports en edp_items
-- y calcula los totales con IVA. Se ejecuta como el usuario (security invoker),
-- por lo que RLS y la comprobación de admin siguen aplicando.

create or replace function public.generar_edp(p_obra_id uuid, p_periodo date)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_edp_id uuid;
  v_total_neto integer;
  v_iva integer;
  v_total integer;
  v_fecha_emision date;
begin
  if not public.es_admin() then
    raise exception 'Solo un admin puede generar EDP';
  end if;

  if extract(day from p_periodo) <> 1 then
    raise exception 'El período debe ser el primer día del mes';
  end if;

  if exists (
    select 1 from public.edp
    where obra_id = p_obra_id and periodo = p_periodo
  ) then
    raise exception 'Ya existe un EDP para esa obra y período';
  end if;

  select coalesce(sum(r.monto_neto_clp), 0)::integer
    into v_total_neto
  from public.reports r
  where r.obra_id = p_obra_id
    and not r.anulado
    and r.fecha >= p_periodo
    and r.fecha < (p_periodo + interval '1 month')
    and not exists (
      select 1 from public.edp_items i where i.report_id = r.id
    );

  if v_total_neto = 0 then
    raise exception 'No hay reports pendientes para esa obra y período';
  end if;

  v_iva := round(v_total_neto * 0.19)::integer;
  v_total := v_total_neto + v_iva;
  v_fecha_emision := (p_periodo + interval '1 month' - interval '1 day')::date;

  insert into public.edp (
    obra_id, periodo, fecha_emision, fecha_envio, iva_pct,
    total_neto_clp, iva_clp, total_clp
  ) values (
    p_obra_id, p_periodo, v_fecha_emision, public.hoy_cl(), 19.00,
    v_total_neto, v_iva, v_total
  )
  returning id into v_edp_id;

  insert into public.edp_items (
    edp_id, report_id, numero, fecha, origen, destino,
    monto_neto_clp, camion, conductor
  )
  select
    v_edp_id, r.id, r.numero, r.fecha, r.origen, r.destino, r.monto_neto_clp,
    ca.patente, co.nombre
  from public.reports r
  join public.camiones ca on ca.id = r.camion_id
  join public.conductores co on co.id = r.conductor_id
  where r.obra_id = p_obra_id
    and not r.anulado
    and r.fecha >= p_periodo
    and r.fecha < (p_periodo + interval '1 month')
    and not exists (
      select 1 from public.edp_items i where i.report_id = r.id
    )
  order by r.fecha, r.numero;

  return v_edp_id;
end;
$$;

revoke execute on function public.generar_edp(uuid, date) from public;
revoke execute on function public.generar_edp(uuid, date) from anon;
grant execute on function public.generar_edp(uuid, date) to authenticated;
