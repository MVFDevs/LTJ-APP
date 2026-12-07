# Handoff de sesión — LTJ APP

> Fecha: **07/12/2026**. Este documento resume el estado exacto para retomar en una sesión nueva.
> Leer junto con `AGENTS.md`, `context.md`, `docs/stack.md` y `docs/especificacion-edp.md`.

## 0. Prompt para una sesión nueva

Copiar y pegar al iniciar:

```text
Proyecto LTJ APP en C:\LTJ APP (Vite + React 19 + TS + Tailwind 4 + PWA + Supabase).
Lee primero AGENTS.md y docs/handoff.md, y luego context.md.
Estado: auth, catálogos, Reports CRUD, EDP/PDF con HES y pagos, alertas y borrador/outbox offline
implementados y probados. Pending: configurar secretos del backup y probar restauración, ampliar tests E2E y cerrar Figma.
Usa npm.cmd / npx.cmd. No guardes contraseñas ni service_role en el repo.
Antes de tocar esquema, carga la skill supabase-postgres-best-practices y revisa las tablas.
No hagas commit sin confirmación. Siguiente tarea: <indicar aquí>.
```

---

## 1. Resumen

La app es un **MVP funcional** de la PWA de León Tribu Judá:

- **Auth real** con Supabase, sesión persistente, guard de rutas y logout.
- **Catálogos** de constructoras, obras, camiones y conductores.
- **Reports CRUD** con crear, listar, buscar, editar y anular.
- **Borrador local** en IndexedDB y **outbox offline** con sincronización automática.
- **EDP** por obra/período con snapshot, IVA 19 %, PDF en Storage, HES y pagos parciales.
- **Alertas** de vencimiento, HES pendiente y saldo.
- **PWA** instalable, con service worker, manifest e iconos.

Todo fue probado contra el proyecto real de Supabase y los datos de prueba se eliminaron. El `audit_log` conserva el historial.

---

## 2. Cómo retomar

### Entorno

- Windows + PowerShell.
- Node `v26.14.0`, npm `11.21.3`, Git `2.56.1`.
- Usar **`npm.cmd`** y **`npx.cmd`** (los `.ps1` pueden estar bloqueados).

### Comandos

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run preview
```

- Dev: `http://127.0.0.1:5173`.
- `.env.local` ya existe con `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`. Está ignorado por Git.
- `.env.example` es la plantilla. **No guardar `service_role` en el cliente.**
- **Auth config (07/12/2026):** access token **120 s**; refresh rotation ON (reuse 10 s); signup **OFF**; auto-confirm **OFF**. Time-box e inactivity son funciones Pro; en Free no se configuran.
- El repo está en `main`; revisar `git status` antes de commitear cambios nuevos.

### Usuarios

| Correo | Nombre | Rol | Estado |
|---|---|---|---|
| `martin@example.com` | Martín Vallejos | `admin` | Confirmado y activo |
| `cesar@example.com` | César Palma Alvarez | `admin` | Confirmado y activo |

La contraseña **no está guardada** en el repo ni en la documentación. El usuario la conoce. No pedirla ni escribirla en archivos.

### Supabase y MCP

- **Project ref:** `curjpslvcgmlnojainxa`
- **URL:** `https://curjpslvcgmlnojainxa.supabase.co`
- **MCP Supabase:** autenticado en OpenCode. Configurado en `C:\Users\Martin\.config\opencode\opencode.json`.
  - Si vuelve a pedir auth: `/mcps` → `supabase`.
  - No ejecutar `opencode mcp auth` desde la shell del agente.
- **Skills instalados:** `.agents/skills/supabase` y `.agents/skills/supabase-postgres-best-practices`.
  - Cargar `supabase-postgres-best-practices` antes de tocar esquema/RLS.
  - Cargar `supabase` para Auth/Storage/MCP.
- **Figma MCP:** sigue limitado por el cupo del plan Starter. El código no depende de Figma. No crear páginas nuevas cuando se restablezca.

---

## 3. Estado de la app

### Rutas

| Ruta | Pantalla |
|---|---|
| `/login` | Login real con Supabase |
| `/` | Inicio: KPIs, alertas y accesos rápidos |
| `/alertas` | Todas las alertas |
| `/auditoria` | Historial global y por registro (solo admin) |
| `/reports` | Historial de reports, búsqueda y outbox |
| `/reports/nuevo` | Nuevo report con borrador local |
| `/reports/:id/editar` | Edición de report |
| `/pagos` | EDP por período, PDF, HES y pagos |
| `/gestion` | Catálogos reales (solo lectura) |

### Archivos clave

- `src/App.tsx` — rutas, `RequireAuth`, `LoginRoute`, lazy loading.
- `src/components/auth/AuthProvider.tsx` — sesión, perfil, sign in/out.
- `src/lib/auth-context.ts`, `src/lib/use-auth.ts`.
- `src/lib/supabase.ts` — cliente con publishable key.
- `src/lib/format.ts` — CLP, fechas `dd/mm/aaaa`, fecha/hora.
- `src/lib/db.ts` — Dexie: `reportDrafts` y `outbox`.
- `src/lib/offline.ts` — borrador, enqueue, sync con lock, detección de red.
- `src/components/OutboxSync.tsx` — sync al montar, `online` y `focus`.
- `src/features/reports/ReportForm.tsx` — formulario, borrador, offline, edición.
- `src/features/reports/errors.ts` — mensajes de errores de report.
- `src/features/catalogs/use-catalogs.ts` — catálogos compartidos.
- `src/features/edp/service.ts` — EDP, PDF, HES, pagos, descarga.
- `src/features/edp/pdf/EdpDocument.tsx` — documento PDF A4.
- `src/features/edp/pdf/generate-edp-pdf.tsx` — PDF + SHA-256.
- `src/features/edp/EdpCard.tsx`, `HesForm.tsx`, `PaymentForm.tsx`.
- `src/features/alerts/use-alerts.ts` — alertas derivadas de `v_edp_estado`.
- `src/pages/*` — Home, Alerts, Reports, EditReport, NewReport, Payments, Management, Login, NotFound.
- `src/components/layout/*` — shell responsive, sidebar, bottom nav, top bar.
- `supabase/migrations/*` — esquema y funciones.
- `supabase/seed.sql` — catálogos iniciales.
- `docs/*` — stack, EDP, PWA, backup, mockups, análisis.
- `.github/workflows/backup.yml` + `scripts/export-json.mjs`, `scripts/export-storage.mjs`, `scripts/backup-manifest.mjs` — respaldo diario cifrado.

### Detalles de implementación

- **Reports:** el `client_id` UUID da idempotencia. El N° de boleta viene del talonario y es único. Si un report está en un EDP, la lista lo marca **En EDP** y el trigger bloquea la edición. La lista se filtra por mes y carga hasta 1000 filas del período (antes eran 100 globales).
- **Draft:** autosave con debounce de 500 ms; se restaura al reabrir `/reports/nuevo`; se borra al guardar o encolar.
- **Outbox:** estados `pending`/`syncing`/`error`/`conflict`; se muestra en Reports con Reintentar/Descartar y **Corregir N°** cuando hay conflicto de boleta. El sync tiene lock global y corre al montar, `online` y `focus`.
- **Catálogos offline:** TanStack Query Persist guarda solo `['catalogs']` en `localStorage` por 7 días.
- **EDP:** `generar_edp(obra, periodo)` congela reports en `edp_items` y **calcula neto/IVA/total desde el snapshot**, no desde reports vivos. `fecha_envio` se setea al día de generación. El PDF se genera con `@react-pdf/renderer`, se sube a Storage y se registra en `edp_pdf` con SHA-256.
- **PDF:** A4 vertical, 12 filas por página (deja espacio a totales y firma), totales y firma en la última página, pie con usuario/fecha/página. Fuente Roboto y logo en `public/`.
- **HES:** número + fecha obligatorios (check en DB y validación en el formulario). Se actualiza el EDP.
- **Pagos:** múltiples abonos; saldo = total − suma(pagos); se permite sobrepago. Solo admin. El `client_id` se genera una vez en el formulario, así que reintentar tras un error no duplica el pago.
- **Alertas:** derivadas, no persistidas. Vencido, por vencer, HES pendiente (según `dias_alerta_hes` de la obra) y saldo parcial. Enlace a `/pagos?period=YYYY-MM`.
- **Auditoría:** `/auditoria` solo admin; filtros por entidad, acción, fecha e ID de registro; detalle antes/después/metadata; paginación de 50. Enlaces “Historial” desde EDP y reports.
- **Sesión/seguridad:** access token 120 s, refresh rotation activa y registro público cerrado. `IdleLogout` cierra la sesión tras 15 min sin actividad y al reabrir si el timestamp guardado está vencido.
- **PWA:** `vite-plugin-pwa`; `devOptions.enabled=false`; precache de shell, fuentes, logo y chunks; Supabase `NetworkOnly`.

---

## 4. Estado de Supabase

### Migraciones remotas

| Versión | Nombre |
|---|---|
| `20261207013320` | `initial_schema` |
| `20261207013458` | `revoke_anon_grants` |
| `20261207013620` | `security_hardening` |
| `20261207022757` | `fix_report_lock_trigger` |
| `20261207023238` | `generar_edp` |

> El remoto se aplicó vía MCP. Los archivos locales de `supabase/migrations/` son la referencia para un proyecto nuevo. Antes de usar la CLI, ejecutar `supabase db pull` para sincronizar el historial.
>
> Correcciones aplicadas vía MCP el 07/12/2026: `20261207060000_generar_edp_totals_from_items.sql` y `20261207070000_protect_edp_delete.sql`. No quedaron registradas en el historial de la CLI.

### Esquema

13 tablas en `public`:

`roles`, `profiles`, `constructoras`, `obras`, `obra_representantes`, `camiones`, `conductores`, `reports`, `edp`, `edp_items`, `edp_pagos`, `edp_pdf`, `audit_log`.

Verificado:

- 13/13 con RLS.
- 41 políticas.
- 19 triggers.
- Vista `v_edp_estado` con plazo, cobro y saldo.
- Función `generar_edp(uuid, date)` security invoker.
- Bucket privado `edp` con políticas.
- `anon` sin grants de tablas; `authenticated` con grants y RLS.

### Seguridad

- `reports_lock_if_emitted` devuelve `NEW` en UPDATE y `OLD` en DELETE. **No volver a la versión que devolvía `OLD` siempre**; revertía ediciones en silencio.
- `security_hardening` separó políticas de escritura por acción, agregó `(select auth.uid())`, fijó `search_path` y revocó funciones trigger.
- `get_issues` deja **3 warnings intencionales** de `security definer` ejecutables por `authenticated`:
  - `es_admin()` y `es_activo()`: helpers de RLS, solo devuelven un booleano del propio usuario.
  - `registrar_descarga(uuid)`: RPC de auditoría de descargas.
  - `anon` no puede ejecutarlas.
- Si se agregan tablas/funciones, volver a correr `get_issues` y `supabase-postgres-best-practices`.

### Datos actuales

- **Usuarios:** 2 admin (ver arriba).
- **Catálogos:**
  - Constructoras: Constructora EBCO, Pacífico, Andes, Ingeniería del Sur.
  - Obras: Los Militares (EBCO, 30), Edificio Mirador (Pacífico, 30), Parque Norte (Andes, 30), Costanera Sur (Pacífico, 45).
  - Camiones: ABCD-12 y EFGH-34 (1,8 T).
  - Conductores: Carlos Muñoz y Luis Rojas.
  - Representantes: 0 (pendiente).
  - `Puente Maipo` no está cargada porque su plazo no está confirmado.
- **Reports:** 0.
- **EDP / items / pagos / PDFs:** 0.
- **audit_log:** 47 registros de las pruebas.
- **Storage `edp`:** vacío tras limpiar el PDF de prueba.

---

## 5. Pruebas realizadas

| Flujo | Resultado |
|---|---|
| Login real de Martín | OK, sidebar con nombre y rol |
| Crear report | OK |
| Editar monto | OK (después de corregir el trigger) |
| Anular report | OK, chip Anulado |
| Generar EDP noviembre | OK, snapshot y totales |
| PDF del EDP | OK, verificado visualmente y por extracción de texto |
| Descargar PDF | OK, abre el documento |
| Registrar HES | OK |
| Pago parcial | OK, saldo y estado Parcial |
| Alertas | OK con EDP vencido de prueba; Home y `/alertas` |
| Enlace alerta → EDP | OK, abre el período correcto |
| Auditoría | OK; 49 movimientos, filtros por entidad/acción y por ID, detalle JSON |
| Borrador local | OK, se restauró tras recargar |
| Envío offline | OK, quedó en outbox |
| Sync al reconectar | OK, apareció en Reports |
| Limpieza de datos de prueba | OK; dominio en 0, auditoría conservada |

`lint`, `typecheck` y `build` pasan.

---

## 6. Limitaciones y riesgos conocidos

- **Backup implementado, no ejecutado todavía.** Workflow y scripts listos; faltan los 5 secretos, la primera copia y la prueba de restauración.
- **Tests unitarios y CI**: Vitest cubre `syncOutbox` (éxito, `client_id` repetido, conflicto de boleta y error de red), `registrarPago` y el cálculo de inactividad. Falta Playwright para login, EDP/PDF, HES, pagos y offline real. GitHub Actions corre lint, typecheck, test y build.
- **Figma MCP bloqueado** por cupo. No bloquea el código.
- **`fecha_envio`** se fija al día de generación; no hay UI para editarla. Se puede actualizar en `edp`.
- **Firma/emisor** es constante en `src/features/edp/config.ts` (`César Palma Alvarez`). La pantalla de ajustes queda pendiente.
- **PDF multi-página** usa 12 filas/página para no desbordar la última página, pero no se estresó con 15+ filas ni con textos de dos líneas. Probar con un EDP grande.
- **Borrar un EDP:** el cliente ya no puede hacerlo (se eliminó `edp_admin_delete` para proteger pagos e items). Un borrado manual con `service_role` o SQL Editor sigue sin borrar el PDF de Storage; limpiar el objeto explícitamente.
- **PDF huérfano:** si la subida funciona pero falla el insert de `edp_pdf`, queda un objeto en Storage sin fila; el reintento ya no se bloquea, pero el objeto hay que limpiarlo manualmente si se acumula.
- **Dev sin service worker:** en `npm run dev` las rutas lazy no están precacheadas. Para probar offline como producción usar `npm run build && npm run preview`.
- **Persistencia offline:** solo se persisten los catálogos. La lista de reports puede fallar offline; la outbox sí funciona.
- **Atribución de outbox:** el sync inserta con la sesión actual. Si otro usuario inicia sesión en el mismo dispositivo, el report se atribuye a esa sesión. Para 2 admins en dispositivos personales es aceptable.
- **Sesión en Free:** Supabase no permite time-box ni inactivity timeout en Free. El cierre por inactividad es del cliente (15 min); si la pestaña/app queda cerrada, el refresh token sigue en `localStorage` hasta que se reabra y el chequeo lo revoque. El access token dura 120 s.
- **KPI “Reports del mes”** usa el mes calculado al cargar el módulo; si la app queda abierta al cambiar de mes, recargar.
- **Descarga PDF** usa una pestaña/ventana para el PDF; verificar que el navegador no bloquee popups.
- **3 warnings intencionales** de seguridad definer; no son vulnerabilidades prácticas, pero revisar si se mueven a un schema privado.

---

## 7. Próximos pasos recomendados

1. **Configurar el backup diario**
   - Workflow y scripts ya están en el repo (`docs/backup.md`).
   - Crear los 5 secretos: `SUPABASE_DB_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RCLONE_CONFIG`, `AGE_PUBLIC_KEY`.
   - Ejecutar `workflow_dispatch`, verificar el `.age` en Drive y probar una restauración real.
2. **Ampliar tests y CI**
   - Ya existe Vitest para `syncOutbox`, `registrarPago` y el cálculo de inactividad, más un workflow de lint/typecheck/test/build.
   - Falta Playwright: login, report, EDP/PDF, HES, pago y offline real.
   - Sumar tests de `formatCLP`, fechas, estados EDP y alertas.
3. **Datos reales**
   - Cargar representantes de obra.
   - Crear reports reales y probar el cierre de mes.
4. **Figma**
   - Cuando vuelva el cupo: cards, fields, sidebar, tabla y filtros. No crear páginas.
5. **Mejoras opcionales**
   - Editar `fecha_envio` en la UI.
   - Ajustes de firma/emisor.
   - “Generar todos” con ZIP.
   - Reemisión de EDP con nueva versión de PDF.
   - Alertas por correo (Resend) o push.
   - Probar PDF con 16+ filas.

---

## 8. Reglas para la próxima sesión

- Leer `AGENTS.md`, `context.md`, `docs/stack.md` y este handoff antes de tocar código.
- Mantener el stack: **Vite + React + TypeScript + Tailwind 4 + Supabase + @react-pdf/renderer**. No introducir Next.js/ExcelJS.
- No guardar contraseñas, `service_role` ni tokens en el repo.
- No editar `.agents/` (tooling ECC) ni crear páginas nuevas en Figma.
- Usar `npm.cmd` / `npx.cmd` en PowerShell.
- Antes de cambios de esquema: cargar `supabase-postgres-best-practices`, revisar tablas existentes, aplicar migración y correr `get_issues`.
- Revisar `git status` antes de commitear. No commitear sin pedir confirmación.
- Si se limpian datos de prueba, recordar que `audit_log` es inmutable y conserva el historial.
