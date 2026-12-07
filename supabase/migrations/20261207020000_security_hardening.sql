-- Endurecimiento posterior al esquema inicial.
-- 1) search_path fijo en funciones que no lo tenían.
-- 2) Las funciones de trigger no se exponen por RPC.
-- 3) RLS: auth.uid() con subquery y políticas de escritura separadas por acción.

alter function public.hoy_cl() set search_path = public;
alter function public.set_updated_at() set search_path = public;

revoke execute on function public.audit_row() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.reports_lock_if_emitted() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- La vista v_edp_estado la usa; authenticated necesita ejecutarla.
revoke execute on function public.hoy_cl() from public;
revoke execute on function public.hoy_cl() from anon;
grant execute on function public.hoy_cl() to authenticated;

alter policy profiles_read on public.profiles
  using (id = (select auth.uid()) or public.es_admin());

alter policy reports_insert on public.reports
  with check (public.es_activo() and created_by = (select auth.uid()));

-- Constructoras
drop policy if exists constructoras_admin_write on public.constructoras;
create policy constructoras_admin_insert on public.constructoras
  for insert to authenticated with check (public.es_admin());
create policy constructoras_admin_update on public.constructoras
  for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy constructoras_admin_delete on public.constructoras
  for delete to authenticated using (public.es_admin());

-- Obras
drop policy if exists obras_admin_write on public.obras;
create policy obras_admin_insert on public.obras
  for insert to authenticated with check (public.es_admin());
create policy obras_admin_update on public.obras
  for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy obras_admin_delete on public.obras
  for delete to authenticated using (public.es_admin());

-- Representantes
drop policy if exists representantes_admin_write on public.obra_representantes;
create policy representantes_admin_insert on public.obra_representantes
  for insert to authenticated with check (public.es_admin());
create policy representantes_admin_update on public.obra_representantes
  for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy representantes_admin_delete on public.obra_representantes
  for delete to authenticated using (public.es_admin());

-- Camiones
drop policy if exists camiones_admin_write on public.camiones;
create policy camiones_admin_insert on public.camiones
  for insert to authenticated with check (public.es_admin());
create policy camiones_admin_update on public.camiones
  for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy camiones_admin_delete on public.camiones
  for delete to authenticated using (public.es_admin());

-- Conductores
drop policy if exists conductores_admin_write on public.conductores;
create policy conductores_admin_insert on public.conductores
  for insert to authenticated with check (public.es_admin());
create policy conductores_admin_update on public.conductores
  for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy conductores_admin_delete on public.conductores
  for delete to authenticated using (public.es_admin());

-- EDP
drop policy if exists edp_admin_write on public.edp;
create policy edp_admin_insert on public.edp
  for insert to authenticated with check (public.es_admin());
create policy edp_admin_update on public.edp
  for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy edp_admin_delete on public.edp
  for delete to authenticated using (public.es_admin());

-- EDP items
drop policy if exists edp_items_admin_write on public.edp_items;
create policy edp_items_admin_insert on public.edp_items
  for insert to authenticated with check (public.es_admin());
create policy edp_items_admin_update on public.edp_items
  for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy edp_items_admin_delete on public.edp_items
  for delete to authenticated using (public.es_admin());

-- EDP pagos
drop policy if exists edp_pagos_admin_write on public.edp_pagos;
create policy edp_pagos_admin_insert on public.edp_pagos
  for insert to authenticated with check (public.es_admin());
create policy edp_pagos_admin_update on public.edp_pagos
  for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy edp_pagos_admin_delete on public.edp_pagos
  for delete to authenticated using (public.es_admin());
