-- Un EDP no se borra desde el cliente: conserva pagos, items y versiones de PDF.
-- El service_role o el SQL Editor siguen pudiendo hacer limpieza manual.

drop policy if exists edp_admin_delete on public.edp;
