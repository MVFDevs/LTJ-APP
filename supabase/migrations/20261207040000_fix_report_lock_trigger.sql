-- Corrige el trigger de bloqueo de reports.
-- En UPDATE debe devolver NEW para que la edición se aplique; en DELETE devuelve OLD.
-- La versión anterior devolvía OLD en ambos casos, revirtiendo silenciosamente las ediciones.

create or replace function public.reports_lock_if_emitted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.edp_items where report_id = old.id) then
    raise exception 'El report % ya está incluido en un EDP emitido', old.numero;
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;
