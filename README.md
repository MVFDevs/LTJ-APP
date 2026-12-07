# LTJ APP

PWA móvil + desktop para la gestión de transporte de carga de **León Tribu Judá**: reports en terreno, Estados de Pago en PDF, HES, plazos y pagos parciales.

## Stack

- **Vite + React 19 + TypeScript**
- **Tailwind CSS 4** + componentes propios basados en el diseño de `DESIGN.md`
- **Supabase** (Postgres + Auth + RLS + Storage)
- **React Router 8**, **TanStack Query**, **Dexie**, **Zod**, **react-hook-form**
- **@react-pdf/renderer** para el EDP
- **vite-plugin-pwa** para instalación y offline
- **Cloudflare Pages** para el deploy

## Requisitos

- Node.js 22 o superior (probado con 26).
- En PowerShell usar `npm.cmd` / `npx.cmd` si los `.ps1` están bloqueados por ExecutionPolicy.

## Desarrollo

```powershell
npm.cmd install
Copy-Item .env.example .env.local   # completar con las credenciales de Supabase
npm.cmd run dev
```

La app queda en `http://localhost:5173`.

## Comandos

| Comando | Descripción |
|---|---|
| `npm.cmd run dev` | Servidor de desarrollo |
| `npm.cmd run build` | Typecheck + build de producción |
| `npm.cmd run typecheck` | Solo TypeScript |
| `npm.cmd run test` | Tests unitarios (Vitest) |
| `npm.cmd run lint` | Oxlint |
| `npm.cmd run preview` | Previsualizar el build |

## Supabase

1. Crear un proyecto en Supabase.
2. Aplicar todas las migraciones de `supabase/migrations/` en orden (o `supabase db push`).
3. Copiar `Project URL` y `anon key` a `.env.local`.
4. Crear los 2 usuarios desde Authentication y asignarles el rol `admin` en `public.profiles`.

Ver `supabase/README.md` para el detalle.

## Documentación

- `context.md` — negocio, dominio y estado.
- `docs/handoff.md` — traspaso completo para retomar en una sesión nueva.
- `docs/stack.md` — stack, presupuesto $0 y decisiones.
- `docs/especificacion-edp.md` — reglas y diseño del PDF.
- `docs/mockups/edp-propuesta.pdf` — propuesta visual aprobada.
- `docs/pwa.md` — PWA móvil + desktop, service worker y pruebas.
- `docs/backup.md` — respaldo diario a Google Drive.
- `DESIGN.md` — tokens y sistema de diseño.
