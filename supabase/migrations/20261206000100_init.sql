-- LTJ APP · esquema inicial
-- Aplicar con `supabase db push` o desde el SQL Editor.
-- Incluye roles, dominio, RLS, auditoría y bucket de PDFs.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Roles y perfiles
-- ---------------------------------------------------------------------------

create table public.roles (
  codigo text primary key,
  nombre text not null,
  descripcion text
);

insert into public.roles (codigo, nombre, descripcion) values
  ('admin', 'Administrador', 'Acceso total, pagos y configuración'),
  ('operador', 'Operador', 'Registro de reports y lectura')
on conflict (codigo) do nothing;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  rol_codigo text not null default 'operador' references public.roles (codigo),
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nombre, rol_codigo)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nombre', split_part(coalesce(new.email, 'usuario'), '@', 1)),
    'operador'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.rol_codigo = 'admin'
      and p.activo
  );
$$;

create or replace function public.es_activo()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.activo
  );
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Catálogos
-- ---------------------------------------------------------------------------

create table public.constructoras (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.obras (
  id uuid primary key default gen_random_uuid(),
  constructora_id uuid not null references public.constructoras (id),
  nombre text not null,
  plazo_pago_dias integer not null check (plazo_pago_dias > 0),
  dias_aviso_vencimiento integer not null default 5 check (dias_aviso_vencimiento >= 0),
  dias_alerta_hes integer not null default 10 check (dias_alerta_hes >= 0),
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (constructora_id, nombre)
);

create table public.obra_representantes (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete cascade,
  nombre text not null,
  email text,
  telefono text,
  created_at timestamptz not null default now()
);

create table public.camiones (
  id uuid primary key default gen_random_uuid(),
  patente text not null unique,
  tonelaje numeric(6, 2) not null default 1.8,
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.conductores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  telefono text,
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Reports
-- ---------------------------------------------------------------------------

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null default gen_random_uuid(),
  numero integer not null check (numero > 0),
  fecha date not null,
  origen text not null,
  destino text not null,
  monto_neto_clp integer not null check (monto_neto_clp > 0),
  obra_id uuid not null references public.obras (id),
  camion_id uuid not null references public.camiones (id),
  conductor_id uuid not null references public.conductores (id),
  anulado boolean not null default false,
  created_by uuid default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (numero),
  unique (client_id)
);

create index reports_fecha_idx on public.reports (fecha);
create index reports_obra_fecha_idx on public.reports (obra_id, fecha);

-- ---------------------------------------------------------------------------
-- Estado de pago: cabecera, snapshot, pagos y PDFs
-- ---------------------------------------------------------------------------

create table public.edp (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id),
  periodo date not null,
  fecha_emision date not null,
  fecha_envio date,
  hes_fecha date,
  hes_numero text,
  iva_pct numeric(5, 2) not null default 19.00 check (iva_pct >= 0 and iva_pct <= 100),
  total_neto_clp integer not null default 0 check (total_neto_clp >= 0),
  iva_clp integer not null default 0 check (iva_clp >= 0),
  total_clp integer not null default 0 check (total_clp >= 0),
  emitido_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint edp_periodo_primer_dia check (extract(day from periodo) = 1),
  constraint edp_total_consistente check (total_clp = total_neto_clp + iva_clp),
  constraint edp_hes_completa check (
    (hes_fecha is null and hes_numero is null)
    or (
      hes_fecha is not null
      and hes_numero is not null
      and length(btrim(hes_numero)) > 0
    )
  ),
  unique (obra_id, periodo)
);

create table public.edp_items (
  id uuid primary key default gen_random_uuid(),
  edp_id uuid not null references public.edp (id) on delete cascade,
  report_id uuid not null references public.reports (id),
  numero integer not null,
  fecha date not null,
  origen text not null,
  destino text not null,
  monto_neto_clp integer not null check (monto_neto_clp >= 0),
  camion text,
  conductor text,
  created_at timestamptz not null default now(),
  unique (edp_id, report_id)
);

create index edp_items_edp_fecha_idx on public.edp_items (edp_id, fecha, numero);

create table public.edp_pagos (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null default gen_random_uuid(),
  edp_id uuid not null references public.edp (id) on delete cascade,
  monto_clp integer not null check (monto_clp <> 0),
  fecha_pago date not null,
  nota text,
  created_by uuid default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (client_id)
);

create index edp_pagos_edp_fecha_idx on public.edp_pagos (edp_id, fecha_pago);

create table public.edp_pdf (
  id uuid primary key default gen_random_uuid(),
  edp_id uuid not null references public.edp (id) on delete cascade,
  version integer not null check (version > 0),
  path text not null,
  sha256 text not null check (length(sha256) = 64),
  template_version text not null default '1',
  generated_by uuid default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (edp_id, version)
);

-- ---------------------------------------------------------------------------
-- Auditoría
-- ---------------------------------------------------------------------------

create table public.audit_log (
  id bigint generated always as identity primary key,
  user_id uuid,
  user_email text,
  user_nombre text,
  accion text not null,
  entidad text not null,
  entidad_id text,
  antes jsonb,
  despues jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_entidad_idx on public.audit_log (entidad, entidad_id);
create index audit_log_created_idx on public.audit_log (created_at desc);

create or replace function public.audit_row()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_nombre text;
  v_id text;
begin
  select p.nombre, u.email
    into v_nombre, v_email
  from public.profiles p
  left join auth.users u on u.id = p.id
  where p.id = v_user;

  if tg_op = 'DELETE' then
    v_id := to_jsonb(old) ->> 'id';
  else
    v_id := to_jsonb(new) ->> 'id';
  end if;

  insert into public.audit_log (
    user_id, user_email, user_nombre, accion, entidad, entidad_id, antes, despues
  )
  values (
    v_user,
    v_email,
    v_nombre,
    tg_op,
    tg_table_name,
    v_id,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );

  return coalesce(new, old);
end;
$$;

-- Un report incluido en un EDP emitido no se puede editar ni borrar.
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

create trigger reports_lock_if_emitted
  before update or delete on public.reports
  for each row execute function public.reports_lock_if_emitted();

-- Registro explícito de descargas de PDF.
create or replace function public.registrar_descarga(p_pdf_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_edp_id uuid;
begin
  select edp_id into v_edp_id from public.edp_pdf where id = p_pdf_id;
  if v_edp_id is null then
    raise exception 'PDF no encontrado';
  end if;

  insert into public.audit_log (
    user_id, user_email, user_nombre, accion, entidad, entidad_id, metadata
  )
  values (
    auth.uid(),
    (select email from auth.users where id = auth.uid()),
    (select nombre from public.profiles where id = auth.uid()),
    'DOWNLOAD',
    'edp_pdf',
    p_pdf_id::text,
    jsonb_build_object('edp_id', v_edp_id)
  );
end;
$$;

grant execute on function public.registrar_descarga(uuid) to authenticated;

-- Triggers de updated_at + auditoría.
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles',
    'constructoras',
    'obras',
    'camiones',
    'conductores',
    'reports',
    'edp'
  ]
  loop
    execute format(
      'create trigger %I_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      t, t
    );
    execute format(
      'create trigger %I_audit after insert or update or delete on public.%I for each row execute function public.audit_row()',
      t, t
    );
  end loop;

  foreach t in array array[
    'obra_representantes',
    'edp_items',
    'edp_pagos',
    'edp_pdf'
  ]
  loop
    execute format(
      'create trigger %I_audit after insert or update or delete on public.%I for each row execute function public.audit_row()',
      t, t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Vista de estado (plazo + cobro + saldo)
-- ---------------------------------------------------------------------------

create or replace function public.hoy_cl()
returns date
language sql
stable
as $$
  select (now() at time zone 'America/Santiago')::date;
$$;

create or replace view public.v_edp_estado as
with pagos as (
  select
    edp_id,
    coalesce(sum(monto_clp), 0) as pagado_clp,
    max(fecha_pago) as ultimo_pago
  from public.edp_pagos
  group by edp_id
)
select
  e.id,
  e.obra_id,
  o.nombre as obra_nombre,
  c.nombre as constructora_nombre,
  e.periodo,
  e.fecha_emision,
  e.fecha_envio,
  e.hes_fecha,
  e.hes_numero,
  e.total_neto_clp,
  e.iva_clp,
  e.total_clp,
  coalesce(p.pagado_clp, 0) as pagado_clp,
  e.total_clp - coalesce(p.pagado_clp, 0) as saldo_clp,
  p.ultimo_pago,
  case
    when e.fecha_envio is null then null
    else e.fecha_envio + o.plazo_pago_dias
  end as fecha_vencimiento,
  case
    when e.fecha_envio is null then null
    else public.hoy_cl() - e.fecha_envio
  end as dias_desde_envio,
  case
    when e.fecha_envio is null or e.hes_fecha is null then null
    else e.hes_fecha - e.fecha_envio
  end as dias_hasta_hes,
  case
    when e.hes_fecha is null then null
    else public.hoy_cl() - e.hes_fecha
  end as dias_desde_hes,
  case
    when e.total_clp - coalesce(p.pagado_clp, 0) <= 0 then 'Pagado'
    when e.fecha_envio is null then 'Sin enviar'
    when public.hoy_cl() > (e.fecha_envio + o.plazo_pago_dias) then 'Vencido'
    when (e.fecha_envio + o.plazo_pago_dias - public.hoy_cl()) <= o.dias_aviso_vencimiento then 'Por vencer'
    else 'Al día'
  end as estado_plazo,
  case
    when e.total_clp - coalesce(p.pagado_clp, 0) <= 0 then 'Pagado'
    when coalesce(p.pagado_clp, 0) > 0 then 'Parcial'
    else 'Sin pago'
  end as estado_cobro
from public.edp e
join public.obras o on o.id = e.obra_id
join public.constructoras c on c.id = o.constructora_id
left join pagos p on p.edp_id = e.id;

alter view public.v_edp_estado set (security_invoker = true);
grant select on public.v_edp_estado to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.roles enable row level security;
alter table public.profiles enable row level security;
alter table public.constructoras enable row level security;
alter table public.obras enable row level security;
alter table public.obra_representantes enable row level security;
alter table public.camiones enable row level security;
alter table public.conductores enable row level security;
alter table public.reports enable row level security;
alter table public.edp enable row level security;
alter table public.edp_items enable row level security;
alter table public.edp_pagos enable row level security;
alter table public.edp_pdf enable row level security;
alter table public.audit_log enable row level security;

-- Roles y perfiles
create policy roles_read on public.roles
  for select to authenticated using (true);

create policy profiles_read on public.profiles
  for select to authenticated using (id = auth.uid() or public.es_admin());

create policy profiles_admin_update on public.profiles
  for update to authenticated using (public.es_admin()) with check (public.es_admin());

-- Catálogos: lectura para todos, escritura solo admin
create policy constructoras_read on public.constructoras
  for select to authenticated using (true);
create policy constructoras_admin_write on public.constructoras
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy obras_read on public.obras
  for select to authenticated using (true);
create policy obras_admin_write on public.obras
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy representantes_read on public.obra_representantes
  for select to authenticated using (true);
create policy representantes_admin_write on public.obra_representantes
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy camiones_read on public.camiones
  for select to authenticated using (true);
create policy camiones_admin_write on public.camiones
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy conductores_read on public.conductores
  for select to authenticated using (true);
create policy conductores_admin_write on public.conductores
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Reports: lectura general, alta/edición para usuarios activos, baja admin
create policy reports_read on public.reports
  for select to authenticated using (true);

create policy reports_insert on public.reports
  for insert to authenticated
  with check (public.es_activo() and created_by = auth.uid());

create policy reports_update on public.reports
  for update to authenticated
  using (public.es_activo())
  with check (public.es_activo());

create policy reports_admin_delete on public.reports
  for delete to authenticated using (public.es_admin());

-- EDP: lectura general, escritura admin
create policy edp_read on public.edp
  for select to authenticated using (true);
create policy edp_admin_write on public.edp
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy edp_items_read on public.edp_items
  for select to authenticated using (true);
create policy edp_items_admin_write on public.edp_items
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Pagos: lectura general, registro/corrección admin
create policy edp_pagos_read on public.edp_pagos
  for select to authenticated using (true);
create policy edp_pagos_admin_write on public.edp_pagos
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- PDFs: lectura general, alta admin; las versiones no se actualizan ni borran
create policy edp_pdf_read on public.edp_pdf
  for select to authenticated using (true);
create policy edp_pdf_admin_insert on public.edp_pdf
  for insert to authenticated with check (public.es_admin());

-- Auditoría: solo admin puede leer; no hay políticas de escritura para clientes
create policy audit_admin_read on public.audit_log
  for select to authenticated using (public.es_admin());

-- ---------------------------------------------------------------------------
-- Storage para PDFs
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('edp', 'edp', false)
on conflict (id) do nothing;

create policy edp_storage_read on storage.objects
  for select to authenticated using (bucket_id = 'edp');

create policy edp_storage_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'edp' and public.es_admin());

create policy edp_storage_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'edp' and public.es_admin())
  with check (bucket_id = 'edp' and public.es_admin());

create policy edp_storage_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'edp' and public.es_admin());

-- ---------------------------------------------------------------------------
-- Acceso al Data API: solo authenticated; RLS sigue mandando
-- ---------------------------------------------------------------------------

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant select on public.v_edp_estado to authenticated;

grant execute on function public.registrar_descarga(uuid) to authenticated;
grant execute on function public.es_admin() to authenticated;
grant execute on function public.es_activo() to authenticated;

-- Las funciones security definer no deben quedar expuestas a PUBLIC/anon.
revoke execute on function public.registrar_descarga(uuid) from public;
revoke execute on function public.registrar_descarga(uuid) from anon;
revoke execute on function public.es_admin() from public;
revoke execute on function public.es_admin() from anon;
revoke execute on function public.es_activo() from public;
revoke execute on function public.es_activo() from anon;

-- El rol anónimo no necesita acceso directo a las tablas del dominio.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke execute on all functions in schema public from anon;
