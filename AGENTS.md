# AGENTS.md — LTJ APP

## Estado del repositorio

- **MVP inicial con Supabase conectado**: app **Vite + React 19 + TypeScript + Tailwind 4 + PWA** en la raíz, con login real, sesión persistente, guard de rutas y layout responsive. La base remota tiene 13 tablas con RLS, 41 políticas, 19 triggers en `public` (+1 en `auth.users`), vista `v_edp_estado` y bucket privado `edp`; los usuarios `martin@example.com` y `cesar@example.com` están creados, confirmados y con rol `admin`. Catálogos, **Reports CRUD**, **EDP/PDF con HES y pagos**, **alertas**, **auditoría** y **borrador/outbox offline** implementados y probados; backup implementado pero pendiente de secretos/restauración, y falta cobertura E2E. Hay **15 tests unitarios (Vitest)** y CI. La instalación PWA (`InstallAppButton`), las confirmaciones nativas (`confirmDialog`), `jsdom` y los ajustes de login/report/`vite.config.ts` se incorporaron en el commit `1423d95`; working tree limpio.
- No inventes comandos ni inicialices servicios sin confirmar. El stack está en `docs/stack.md`.
- Comandos reales (PowerShell):
  - `npm.cmd install`
  - `npm.cmd run dev`
  - `npm.cmd run build`
  - `npm.cmd run lint`
  - `npm.cmd run typecheck`
  - `npm.cmd run test`
- Variables locales en `.env.local` (URL + publishable key); no commitear.
- Esquema SQL y migraciones en `supabase/migrations/`; catálogos iniciales en `supabase/seed.sql`; instrucciones en `supabase/README.md`.
- `context.md` es la fuente de verdad del negocio, dominio, stack y próximos pasos.
- `docs/handoff.md` es el traspaso para una sesión nueva: estado exacto, archivos clave, pruebas realizadas, limitaciones y próximos pasos. **Leerlo al retomar.**
- `DESIGN.md` es la fuente de verdad del sistema de diseño: tokens, tipografía, componentes, pantallas y estado de migración.
- `docs/stack.md` fija el stack decidido, el presupuesto $0 y las alternativas descartadas.
- `docs/especificacion-edp.md` describe la plantilla y las reglas del PDF de Estado de Pago.
- `docs/backup.md` describe el respaldo diario a Google Drive y la restauración.
- `docs/pwa.md` describe la PWA instalable en Android y desktop, el service worker y las pruebas.
- `docs/analisis-pantallas-figma.md` contiene el análisis inicial de las pantallas, brechas funcionales e inconsistencias de datos.

## Estructura de la app

- `src/pages/` — pantallas (login, inicio, nuevo report, pagos, gestión, alertas, auditoría).
- `src/components/layout/` — shell responsive: sidebar desktop y bottom nav móvil.
- `src/components/ui/` — Button, Card, Chip, Field, Logo, PageHeader.
- `src/components/InstallAppButton.tsx` — instalación PWA (`beforeinstallprompt` / `navigator.install`).
- `src/lib/confirm.ts` — confirmación con `<dialog>` nativo.
- `src/lib/` — Supabase, formato CLP/fechas, navegación, inactividad y utilidades.
- `scripts/` y `.github/workflows/` — backup diario y CI.
- `public/brand/`, `public/icons/`, `public/fonts/` — logo, iconos PWA y Roboto para PDF.

## Diseño y Figma

- Archivo: <https://www.figma.com/design/zmPk8h4NSbrlF678t9p7uv>. Actualmente el archivo tiene **una sola página**, `06 · Material 3 (Exploración)`; las hojas originales ya no están en el archivo.
- El **MCP de Figma está conectado** (`opencode.json`) y tiene acceso de edición. Usar `tools.figma` para leer/editar; el navegador in-app puede mostrar el archivo en Solo ver, no confundir ambas sesiones.
- **No crear páginas nuevas**: el plan Starter permite 3 páginas y hay que mantener todo en la hoja `06 · Material 3 (Exploración)`, que contiene:
  - `M3-01 · Login` (`39:3`), `M3-02 · Inicio y Alertas` (`32:2`), `M3-03 · Nuevo Report` (`39:43`), `M3-04 · Estados de Pago` (`40:2`), `M3-05 · Gestión` (`40:132`).
  - `D3-01 · Login` (`42:4`), `D3-02 · Cierre de Mes y EDP` (`43:3`).
  - Sistema de componentes: showcase `57:90`, fuente `57:44`; `LTJ / Button` (`57:63`), `LTJ / Icon button` (`65:141`), `LTJ / Field` (`57:73`), `LTJ / Status chip` (`57:89`), `LTJ / Notification button` (`70:117`), `LTJ / App bar` (`70:142`), `LTJ / Bottom nav` (`70:227`).
  - Migración: **botones, chips, app bars y bottom nav ya son instancias** en las pantallas. Campos, cards, sidebar desktop, filter chips/tabs y tabla siguen como primitivas.
  - El **MCP de Figma alcanzó el límite de llamadas del plan Starter**; no se puede seguir editando Figma hasta que se restablezca el cupo o se actualice el plan. Los documentos locales sí se pueden actualizar.
- El logo del león está integrado como componente **`Brand / Lion mark`** (`53:10`), usado en los emblemas de las 7 pantallas. Assets: `assets/brand/` (fuente), `assets/ltj-lion.svg` (recorte dorado usado en Figma).
- El botón de notificaciones móvil es un touch target de **40×40** con badge interno; el app bar móvil usa `paddingRight = 32`.
- Dirección visual actual: PWA móvil + desktop, modo oscuro sobrio, dorado `#D4A853`/`#E5C17B`, Phosphor Icons, touch targets ≥ 48 dp.
- El usuario pidió evaluar **Material Design 3**; la exploración M3 está en curso. No reemplazar las pantallas originales sin confirmación.
- Los mockups tienen inconsistencias conocidas (p. ej. el saldo por constructora incluye una obra pagada y los totales no cuadran). Revisar `docs/analisis-pantallas-figma.md` antes de usarlos como especificación.

## Entorno y tooling

- PowerShell tiene bloqueados `npm.ps1`/`npx.ps1` por ExecutionPolicy. Usar **`npm.cmd`** y **`npx.cmd`**.
- `.agents/` es una instalación de ECC para Antigravity (rules/agents/skills/workflows). Es tooling generado, no código de la app: no editarlo ni aplicar todas sus reglas a ciegas.
- `.opencode/skills/` contiene skills locales de OpenCode (incluye `impeccable` y `ui-ux-pro-max`); `.impeccable/` guarda la configuración del detector de diseño.
- Impeccable está instalado, pero OpenCode no tiene hook automático soportado: el detector se ejecuta de forma manual desde el skill al editar UI. `.impeccable/config.local.json` es local; no commitearlo.
- **MCP Supabase:** autenticado y conectado al proyecto `curjpslvcgmlnojainxa`. Configurado en `C:\Users\Martin\.config\opencode\opencode.json`; si vuelve a pedir auth, usar `/mcps` → `supabase`, no `opencode mcp auth` desde la shell.
- **Seguridad de sesión:** access token 120 s, refresh rotation, signup cerrado y auto-confirmación off. `IdleLogout` cierra a los 15 min de inactividad. Time-box/inactivity de Supabase son Pro.
- **Repo público:** `MVFDevs/LTJ-APP`. No commitear secretos; `.env.local`, `.agents/`, `.opencode/`, `.impeccable/` y `.mwgrc` están ignorados.
- **Probar PWA en teléfono:** `npm.cmd run build` + `npm.cmd run preview -- --host 127.0.0.1 --port 4173` + `cloudflared tunnel --url http://127.0.0.1:4173` (o `adb reverse`). `vite.config.ts` ya permite `preview.allowedHosts: ['.trycloudflare.com']`. Cerrar el túnel al terminar.
- **Backup:** workflow `.github/workflows/backup.yml` + scripts; faltan los 5 secretos y la prueba de restauración. Ver `docs/backup.md`.
- **Skills Supabase:** instalados en `.agents/skills/supabase` y `.agents/skills/supabase-postgres-best-practices`. Cargar `supabase-postgres-best-practices` antes de tocar esquema/RLS y `supabase` para Auth, Storage o MCP.

## Convenciones

- Documentación y copy de UI en **español (Chile)**; montos en **CLP** con puntos de miles.
- Mantener el vocabulario del dominio de `context.md`: `report`/`boleta`, `obra`, `constructora`, `EDP`, `HES`, `plazo de pago`.
- Antes de commitear, revisar `git status`: `.agents/`, `.opencode/`, `.impeccable/` y `.mwgrc` están ignorados. **No commitear sin confirmación.**
- Los comandos reales están en la sección de estado; `test` y `preview` ya existen.
- Cerrar túneles, preview y la sesión del dashboard de Supabase al terminar una sesión de pruebas.
