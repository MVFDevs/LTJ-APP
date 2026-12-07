# Supabase · puesta en marcha

> Proyecto actual: `curjpslvcgmlnojainxa`.
> El esquema ya fue aplicado vía MCP (`initial_schema`, `revoke_anon_grants`, `security_hardening`, `fix_report_lock_trigger`, `generar_edp`, `generar_edp_totals_from_items`, `protect_edp_delete`).

## 1. Proyecto y claves

1. Proyecto creado en <https://supabase.com> (plan Free).
2. Copiar `Project URL` y la **publishable key** desde **Project Settings → API** a `.env.local`:
   ```env
   VITE_SUPABASE_URL=https://<proyecto>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
3. La publishable key es pública y puede vivir en el cliente. **No usar `service_role` en la app**; solo el job de backup lo necesita.

## 2. Migraciones

El esquema remoto ya está aplicado. Para un proyecto nuevo, replicar con:

Opción A, SQL Editor:

1. Abrir **SQL Editor** en Supabase.
2. Pegar y ejecutar, en orden de nombre, todos los archivos de `supabase/migrations/` (incluye `fix_report_lock_trigger`, `generar_edp` y `generar_edp_totals_from_items`).

Opción B, CLI:

```powershell
npx.cmd supabase login
npx.cmd supabase link --project-ref <project-ref>
npx.cmd supabase db pull   # sincronizar el historial remoto antes de usar la CLI
npx.cmd supabase db push
```

La migración crea:

- `roles`, `profiles`, catálogos, `reports`, `edp`, `edp_items`, `edp_pagos`, `edp_pdf`, `audit_log`.
- RLS y políticas por rol.
- Triggers de auditoría y bloqueo de reports emitidos.
- Vista `v_edp_estado` con plazo, cobro y saldo.
- Función `generar_edp(obra, periodo)` para crear cabecera + snapshot atómicamente.
- Bucket privado `edp` y sus políticas de Storage.

Migraciones remotas aplicadas: `initial_schema`, `revoke_anon_grants`, `security_hardening`, `fix_report_lock_trigger`, `generar_edp`, `generar_edp_totals_from_items`, `protect_edp_delete`.

### Seed de catálogos

`supabase/seed.sql` carga 4 constructoras, 4 obras, 2 camiones y 2 conductores. Ya está aplicado en este proyecto y el script es idempotente.

## 3. Usuarios

> En este proyecto ya están creados `martin@example.com` y `cesar@example.com`, ambos `admin`, activos y confirmados. Los pasos siguientes sirven para un proyecto nuevo.

1. Abrir **Authentication → Users** en <https://supabase.com/dashboard/project/curjpslvcgmlnojainxa/auth/users>.
2. Crear los 2 usuarios con correo y contraseña.
3. El trigger `on_auth_user_created` crea su fila en `public.profiles` con rol `operador`.
4. Asignar `admin` a ambos:
   ```sql
   update public.profiles p
   set rol_codigo = 'admin'
   from auth.users u
   where u.id = p.id
     and u.email in ('correo1@dominio.cl', 'correo2@dominio.cl');
   ```
5. Deshabilitar el registro público en **Authentication → Providers → Email** para que solo el admin cree usuarios.

## 4. Verificación rápida

```sql
select id, nombre, rol_codigo, activo from public.profiles;
select * from public.roles;
select * from public.v_edp_estado limit 1;
```

Si `v_edp_estado` no devuelve filas, es normal: aún no hay EDP.

## 5. Estado actual

- Esquema aplicado y verificado.
- Auth real implementado en la app (login, sesión persistente, guard de rutas y logout).
- `.env.local` configurado con la publishable key.
- Usuarios `martin@example.com` y `cesar@example.com` creados, confirmados y con rol `admin`.
- Catálogos cargados, **Reports CRUD**, **EDP/PDF con HES y pagos**, **alertas**, **auditoría** y **borrador/outbox offline** implementados y probados. Backup implementado; faltan secretos y prueba de restauración.
- Siguiente: configurar secretos del backup, probar restauración y ampliar cobertura E2E.
