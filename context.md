# LTJ APP — Contexto del Proyecto

> Última actualización: 07/12/2026.
> Documentos relacionados: `docs/handoff.md` (traspaso para retomar en una sesión nueva), `DESIGN.md` (sistema de diseño), `docs/stack.md` (stack y presupuesto), `docs/especificacion-edp.md` (plantilla PDF del EDP), `AGENTS.md` (instrucciones para agentes), `docs/analisis-pantallas-figma.md` (análisis inicial).

---

## 0. Estado actual

- El repositorio tiene un **MVP inicial** con Vite + React 19 + TypeScript + Tailwind 4 + PWA: layout responsive, login real con Supabase, guard de sesión y pantallas base de Inicio, Nuevo Report, Estados de Pago y Gestión.
- **Supabase conectado:** 13 tablas con RLS, 41 políticas, 19 triggers en `public` (+1 en `auth.users`), vista `v_edp_estado` y bucket privado `edp`; migraciones aplicadas vía MCP y `.env.local` configurado con la publishable key.
- **Sesión:** access token 120 s, refresh rotation, registro público cerrado y auto-confirmación off; `IdleLogout` cierra la sesión a los 15 min de inactividad. En Free no hay time-box/inactivity del servidor.
- **Usuarios:** `martin@example.com` y `cesar@example.com`, ambos `admin`, activos y con correo confirmado.
- **Catálogos:** 4 constructoras, 4 obras, 2 camiones y 2 conductores cargados desde Supabase.
- **Reports:** crear, listar, editar y anular implementado y probado con login real.
- **EDP:** generar por obra/período con snapshot, IVA 19 %, PDF en Storage, HES y pagos parciales. Flujo probado end-to-end; los datos de prueba se eliminaron y el historial quedó en `audit_log`.
- **Alertas:** página `/alertas` y campana con badge; vencimientos, HES pendiente y saldo. Home muestra por cobrar y HES pendientes.
- **Auditoría:** página `/auditoria` solo admin, con filtros por entidad/acción/fecha/ID y detalle antes/después; enlaces “Historial” desde EDP y reports.
- **Offline:** borrador en IndexedDB con restauración al reabrir; outbox con sincronización automática al volver la conexión y reintento manual.
- **Pendiente:** probar la instalación PWA en el teléfono, configurar secretos del backup y probar restauración; cobertura E2E. Tests unitarios (Vitest) y CI ya existen.
- **Commits:** `1423d95` incorpora `InstallAppButton`, `confirmDialog`, `jsdom`, ajustes de login/report, `vite.config.ts` y `.gitignore`; los docs actualizados van en el commit siguiente. Working tree limpio. Ver `docs/handoff.md` §6.
- Figma tiene actualmente **una sola hoja**: `06 · Material 3 (Exploración)` (`31:2`). Las hojas originales Mobile/Desktop ya no están en el archivo.
- Hay **7 pantallas M3** (5 móvil + 2 desktop), logo integrado y un sistema de componentes base.
- Migración completada: botones, chips, app bars y bottom nav.
- Migración pendiente: cards, campos, sidebar desktop, filter chips/tabs y tabla.
- El **MCP de Figma alcanzó el límite de llamadas del plan Starter**. No se puede seguir editando Figma hasta que se restablezca el cupo o se actualice el plan.

---

## 1. Descripción del negocio

**León Tribu Judá — Servicio de Transportes** es una empresa de transporte de carga por carretera que opera actualmente con **2 camiones de 1,8 toneladas**, prestando servicios a distintas empresas del rubro de la construcción.

Al finalizar cada viaje solicitado, se entrega una **boleta / report** que respalda el servicio realizado. Al cierre de cada mes, se consolida la información por obra para emitir el **Estado de Pago (EDP)** en PDF y gestionar la cobranza (recepción de la **HES** como aprobación del EDP, control de plazos y pago).

---

## 2. Problemas principales a resolver

1. **Tracking de pagos, HES y morosidad:**
   - Saber exactamente cuánto tiempo lleva pendiente cada obra desde la emisión del Estado de Pago y la recepción de la HES.
   - Visualizar rápidamente qué obras están pendientes de HES o de pago, y cuánto saldo queda cuando hay abonos parciales.
   - Recibir **alertas** cuando se acerque o venza el plazo de pago pactado con cada obra (ej. `<30`, `30`, `45` días).
2. **Automatización del cierre de mes:**
   - Eliminar el proceso manual de revisar talonarios físicos el último día del mes y armar hojas de cálculo una por una.
   - Generar automáticamente el **Estado de Pago en PDF** por cada obra con un clic, incluyendo IVA 19 %.

---

## 3. Entidades y reglas del dominio

- **Constructora (`1 : N` con Obra):** Empresa cliente principal.
- **Obra:** Proyecto específico de una constructora.
  - Tiene **1 o más representantes** encargados de recibir el Estado de Pago.
  - Define su propio **plazo de pago** en días (ej. `<30`, `30`, `45` días) y su **ventana de aviso** de vencimiento.
- **Camión:** Vehículos de la flota (actualmente 2 camiones de 1,8 toneladas).
- **Conductor:** Choferes asignados a los viajes/camiones.
- **Viaje / Boleta (Report):**
  - Número de boleta / report **desde el talonario físico**, con validación de no duplicidad.
  - Fecha del viaje
  - Inicio de ruta (origen)
  - Destino
  - **Valor neto** del viaje (CLP); el IVA se agrega en el EDP.
  - Asociación a Obra, Camión y Conductor
- **Estado de Pago (EDP):**
  - Consolidado mensual **en PDF** por Obra, identificado por **obra + período** (sin número de EDP), con snapshot de los reports del período (solo las filas necesarias, máximo 15 por página, totales neto + IVA 19 % + total).
  - Se emite y envía el **último día del mes** con los viajes de ese mes.
  - Registro de `fecha_emision`, `fecha_envio`, **HES** (aprobación del cliente: número + fecha de recepción, sin archivos) y **pagos parciales**.
  - **El plazo de pago corre desde `fecha_envio`**; la HES se registra aparte para medir la demora de aprobación.
  - **Orden del EDP:** por fecha del report ascendente; empate por N° de report.
  - Estados derivados: `estado_plazo` (`Sin enviar`, `Al día`, `Por vencer`, `Vencido`, `Pagado`) y `estado_cobro` (`Sin pago`, `Parcial`, `Pagado`). El saldo es `total - suma(pagos)`.
  - Solo un usuario `admin` puede registrar pagos.
- **Pago parcial:** el cliente puede pagar menos del total y completar días después; cada abono queda registrado con monto, fecha, nota y usuario. Se permite sobrepago; el saldo pendiente se gestiona fuera de la app.
- **Firma configurable:** el nombre del emisor se define en ajustes.
- **Usuarios y roles:** ambos usuarios actuales son `admin`, pero el modelo usa una tabla `roles` extensible.
- **Auditoría:** todo cambio de datos, emisión de EDP, generación de PDF, HES y pago queda en `audit_log` con usuario, fecha/hora y valores antes/después.

---

## 4. Diseño UI/UX y Mockups (Figma)

- **Archivo Figma:** https://www.figma.com/design/zmPk8h4NSbrlF678t9p7uv
- **Hoja única:** `06 · Material 3 (Exploración)` (`31:2`).
  - **No crear páginas nuevas**: el plan Starter permite 3 páginas y todo el trabajo debe quedar en esta hoja.
- **Tipo de plataforma:** **Web App PWA móvil + desktop** (instalable en Android y en Chrome/Edge de PC; un solo código responsive).
  - **Perfil operativo (socio en Android):** Carga rápida de reports en terreno (`< 20s`, autocompletado sugerido del día, validación inline), alertas visibles y botón rápido para copiar mensaje de cobro (WhatsApp/Email).
  - **Perfil administrativo (PC):** Vista de cierre de mes con KPIs, tabla de Estados de Pago por obra, gráfico de barras horizontal de saldo por constructora, vista previa del PDF y descarga `.pdf`.
- **Dirección visual (Modo Oscuro Sobrio + Material 3 adaptado):**
  - Fondo base: `#0B0F14` · Tarjetas: `#131922` · Inputs/elevado: `#1C2430` · Bordes: `#273244`
  - Acento principal (marca LTJ): Dorado `#D4A853` / `#E5C17B` (solo en CTAs primarios, foco e indicadores)
  - Texto: `#F8FAFC` (primario), `#A8B6C8` (secundario), `#8494AA` (muted) — contraste `>= 4.5:1`
  - Tipografía: **Roboto**; escala `Display 34`, `Headline 26`, `Title 20`, `Subtitle 16`, `Body 14`, `Body Small 12`, `Label 11`, `Label Small 9`.
  - Touch targets `>= 48dp`; estados acompañados siempre de punto/icono + texto.
- **Logo:** león con corona, integrado como componente `Brand / Lion mark` (`53:10`). Assets en `assets/brand/` y `assets/ltj-lion.svg`.
- **Pantallas M3 (`390×844` móvil, `1440×900` desktop):**
  - `M3-01 · Login` (`39:3`)
  - `M3-02 · Inicio y Alertas` (`32:2`)
  - `M3-03 · Nuevo Report` (`39:43`)
  - `M3-04 · Estados de Pago` (`40:2`)
  - `M3-05 · Gestión` (`40:132`)
  - `D3-01 · Login` (`42:4`)
  - `D3-02 · Cierre de Mes y EDP` (`43:3`)
- **Sistema de componentes:** ver `DESIGN.md`.
  - Variables de color `LTJ / Brand` (`VariableCollectionId:56:44`).
  - 8 estilos de texto.
  - Componentes: `LTJ / Button` (`57:63`), `LTJ / Icon button` (`65:141`), `LTJ / Status chip` (`57:89`), `LTJ / Field` (`57:73`), `LTJ / Notification button` (`70:117`), `LTJ / App bar` (`70:142`), `LTJ / Bottom nav` (`70:227`).
  - Showcase: `Sistema · Componentes M3` (`57:90`).
- **Estado de migración:**
  - Completado: botones, chips, app bars y bottom nav.
  - Pendiente: cards (alerta, EDP, obra, KPI), campos con slots de icono/trailing, sidebar desktop, filter chips/tabs y tabla.

---

## 5. Stack tecnológico (decidido 06/12/2026)

- **Frontend & PWA:** Vite + React + TypeScript + Tailwind CSS + shadcn/ui adaptado a tokens LTJ + `@phosphor-icons/react`.
- **PWA:** un solo código responsive, instalable en Android y desktop; bottom nav en móvil y sidebar en desktop. Ver `docs/pwa.md`.
- **Backend, Auth & Base de Datos:** Supabase Free (PostgreSQL + Auth correo/contraseña + RLS + Storage).
- **Salida EDP:** PDF generado en cliente con `@react-pdf/renderer`, guardado en Supabase Storage. No se usa ExcelJS.
- **Diseño EDP:** A4 vertical; propuesta en `docs/mockups/edp-propuesta.pdf`.
- **Offline:** borrador local + outbox con Dexie; sincronización al recuperar conexión.
- **Auditoría:** triggers Postgres + `audit_log` inmutable (usuario, fecha/hora, antes/después).
- **Backups:** workflow diario en GitHub Actions + scripts de exportación + rclone → Google Drive (2 TB), cifrado con `age`. Falta configurar secretos y probar la restauración.
- **Hosting:** Cloudflare Pages Free con `app.leontribujuda.cl`.
- **Costo:** US$0/mes; primer upgrade recomendado: Supabase Pro (US$25/mes) si se quieren backups gestionados.
- Detalle, alternativas y riesgos en `docs/stack.md`; plantilla del documento en `docs/especificacion-edp.md`.

> El estilo Material 3 se implementa con tokens y componentes propios sobre Tailwind; no se adopta una librería M3 completa.

---

## 6. Entorno y próximos pasos

- **Herramientas locales instaladas:** Git `2.56.1`, Node.js `v26.14.0`, Antigravity CLI (`agy`). *(En PowerShell usar `npm.cmd`/`npx.cmd` si los `.ps1` están bloqueados por ExecutionPolicy).*
- **Comandos de la app:** `npm.cmd run dev`, `npm.cmd run build`, `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run test`, `npm.cmd run preview`.
- **Repositorio:** `https://github.com/MVFDevs/LTJ-APP.git` (rama `main`, autenticación HTTPS con Git Credential Manager).
- **Dominio:** `leontribujuda.cl`; la app se publicará en `app.leontribujuda.cl` vía Cloudflare Pages.
- **MCP Figma:** conectado vía `opencode.json`; autenticado con la cuenta de Martin Vallejos. Actualmente limitado por el cupo de llamadas del plan Starter.
- **Bloqueo de Figma:** no afecta al código. La app puede seguir avanzando mientras el MCP se restablece.

### Siguiente paso al retomar

1. **Probar la instalación PWA en el teléfono** (commit `1423d95`) y revisar si el texto “Juda” sin tilde es intencional o debe volver a “Judá”.
2. **Configurar los secretos del backup**, ejecutar la primera copia, probar restauración y deploy a Cloudflare Pages.
3. **Ampliar tests E2E** (Playwright): login, report, EDP/PDF, HES, pago y offline.
4. **Cargar datos reales** (reports y representantes) y probar el cierre de mes con información real.
5. **Terminar la migración de Figma** cuando se restablezca el cupo: cards, fields, navegación desktop, filtros/tabs.

### Cómo retomar en otra sesión

- Leer **`docs/handoff.md`** primero: resume estado, archivos clave, pruebas, limitaciones y próximos pasos.
- Leer `context.md` (negocio y estado), `docs/stack.md` (stack y decisiones) y `DESIGN.md` (tokens y componentes).
- Leer `docs/especificacion-edp.md` antes de tocar la generación del PDF.
- Abrir Figma en la hoja `06 · Material 3 (Exploración)` (`31:2`) solo si el MCP está disponible.
- No crear páginas nuevas en Figma; migrar in place.
- Si el MCP sigue limitado, continuar con código local y dejar Figma para cuando se restablezca el cupo.
