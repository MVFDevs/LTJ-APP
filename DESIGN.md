# DESIGN.md — LTJ APP · Material 3 adaptado

> Fuente de verdad del sistema de diseño. Para negocio, dominio y stack ver `context.md`.
> Última actualización: 06/12/2026.

---

## 1. Principios

- **PWA móvil + desktop**: un solo código responsive, instalable en Android y desktop; uso operativo en Android y administración en PC.
- **Material 3 adaptado**, no M3 Expressive: estructura, estados y accesibilidad de M3, con identidad LTJ sobria.
- **Modo oscuro + dorado**: el dorado es acción de marca, no decoración.
- **Una sola página en Figma** (`06 · Material 3 (Exploración)`). El plan Starter no permite más páginas.
- **Componentes primero**: las pantallas deben usar instancias; las primitivas son solo para composiciones nuevas.

---

## 2. Marca

- **Logo**: león con corona, dorado sobre transparente.
- **Componente Figma**: `Brand / Lion mark` (`53:10`).
- **Assets**:
  - `assets/brand/emblema-leon.svg` — emblema limpio.
  - `assets/brand/logo-leon-tribu-juda-transparente.svg` — logo completo.
  - `assets/ltj-lion.svg` — recorte dorado usado en Figma (más brillante, alineado al dorado de UI).
  - `assets/ltj-logo-full.svg` — SVG original recibido.
- **Uso**: emblema en login, app bars y sidebar. No usar el verde del logo como color de interfaz.
- **PDF del EDP**: documento claro e imprimible. Usa el logo con fondo verde `#074015` y el verde `#385623` en cabecera y totales; no usa el tema oscuro. Diseño A4 vertical aprobado en `docs/mockups/edp-propuesta.pdf`. Ver `docs/especificacion-edp.md`.

---

## 3. Tokens de color

Colección local: **`LTJ / Brand`** (`VariableCollectionId:56:44`), 19 variables con scopes y code syntax WEB.

| Token | Hex | Uso |
|---|---|---|
| `color/bg` | `#0B0F14` | Fondo base |
| `color/surface` | `#131922` | Cards, app bar, nav |
| `color/surface-high` | `#1C2430` | Inputs, botones outlined, chips neutrales |
| `color/outline` | `#273244` | Bordes y divisores |
| `color/primary` | `#D4A853` | CTA, foco, indicador activo |
| `color/primary-light` | `#E5C17B` | Texto/ícono sobre superficies oscuras |
| `color/on-primary` | `#1A1206` | Texto/ícono sobre dorado |
| `color/primary-container` | `#3A2E17` | Fondo de selección/indicador activo |
| `color/text` | `#F8FAFC` | Texto primario |
| `color/text-secondary` | `#A8B6C8` | Texto secundario |
| `color/muted` | `#8494AA` | Texto auxiliar |
| `color/error` | `#F87171` | Vencido / error |
| `color/error-container` | `#3A1518` | Fondo de badge error |
| `color/warning` | `#F5B74E` | Por vencer |
| `color/warning-container` | `#3A2A0E` | Fondo de badge warning |
| `color/success` | `#4ADE80` | Pagado / activo |
| `color/success-container` | `#12301F` | Fondo de badge success |
| `color/info` | `#60A5FA` | Informativo / pendiente envío |
| `color/info-container` | `#14263D` | Fondo de badge info |

Reglas:
- El dorado (`primary`) no se usa para estados semánticos.
- Los estados siempre llevan **punto/icono + texto**, nunca solo color.
- Contrastar texto sobre fondos; mínimo 4.5:1.

---

## 4. Tipografía

Fuente: **Roboto** (Google Fonts). Estilos locales:

| Estilo | Tamaño / línea | Peso | Uso |
|---|---|---|---|
| `LTJ/Display` | 34 / 40 | Medium | Montos principales |
| `LTJ/Headline` | 26 / 32 | Medium | Títulos de login/desktop |
| `LTJ/Title` | 20 / 26 | Medium | Títulos de pantalla |
| `LTJ/Subtitle` | 16 / 22 | Medium | Títulos de card |
| `LTJ/Body` | 14 / 20 | Regular | Texto de cuerpo y valores |
| `LTJ/Body Small` | 12 / 16 | Regular | Metadatos |
| `LTJ/Label` | 11 / 14 | Medium | Labels de campos/botones |
| `LTJ/Label Small` | 9 / 12 | Medium | Overlines, tablas densas |

Mínimos:
- Texto de cuerpo en móvil: **12 px**.
- Labels: **11–12 px**.
- Evitar 9–10 px salvo tablas densas de desktop.

---

## 5. Forma, espaciado y elevación

- **Espaciado**: 4, 8, 12, 16, 24, 32 px.
- **Radios**:
  - Chips: 6 px.
  - Botones/inputs pequeños: 8–12 px.
  - Cards: 16 px.
  - Paneles/modales: 24–28 px.
  - Botones: 999 px (pill).
- **Elevación**: superficies M3 por capas (`bg` → `surface` → `surface-high`), no sombras fuertes.
- **Grid**:
  - Móvil: 390×844, padding lateral 16.
  - Desktop: 1440×900, sidebar 240 + contenido 1200, padding 24.
- **Touch targets**: ≥ 48 dp; botón visual 44 px; notificación 40×40 con área táctil ampliable.

---

## 6. Componentes

| Componente | ID | Variantes | Medida base | Uso | Estado |
|---|---|---|---|---|---|
| `Brand / Lion mark` | `53:10` | — | Escalable | Logo en login/app bars/sidebar | Activo |
| `LTJ / Button` | `57:63` | Type Filled/Outlined × State Default/Hover/Pressed/Disabled | 44 px alto | Botones de texto | Activo |
| `LTJ / Icon button` | `65:141` | Type Filled/Outlined × Icon Plus/Download/Document/Check/Report/Bell | 44 px alto | Botones con icono | Activo |
| `LTJ / Status chip` | `57:89` | Tone Error/Warning/Success/Info/Neutral | 22 px alto | Estados y HES | Activo |
| `LTJ / Notification button` | `70:117` | — | 40×40 | Campana + badge | Activo |
| `LTJ / App bar` | `70:142` | Type Home/Back | 390×64 | Header móvil | Activo |
| `LTJ / Bottom nav` | `70:227` | Active Inicio/Report/Pagos/Gestión | 390×80 | Navegación móvil | Activo |
| `LTJ / Field` | `57:73` | State Default/Focused/Error | 302×52 | Campo base | Base; falta versión con slots de icono/trailing |
| Cards | — | — | — | KPI, alerta, EDP, obra | Pendiente |

### Patrones de componentes

- **Button**: texto override; ancho fijo al tamaño de la pantalla; altura 44.
- **Icon button**: icono fijo por variante; texto override.
- **Status chip**: texto override; el tono define color/fondo.
- **App bar Home**: logo + título/subtítulo + notificación.
- **App bar Back**: flecha + título/subtítulo, sin campana.
- **Bottom nav**: 4 destinos base; 5 para admin (incluye Auditoría); indicador activo tipo pill.

---

## 7. Pantallas actuales

Todas en la hoja **`06 · Material 3 (Exploración)`** (`31:2`).

### Móvil 390×844

| Frame | ID | Estado de migración |
|---|---|---|
| `M3-01 · Login` | `39:3` | Botón migrado; campos pendientes |
| `M3-02 · Inicio y Alertas` | `32:2` | App bar, bottom nav, CTA y chips migrados; cards de alerta pendientes |
| `M3-03 · Nuevo Report` | `39:43` | App bar y botón migrados; campos pendientes |
| `M3-04 · Estados de Pago` | `40:2` | App bar, bottom nav, botones y chips migrados; cards EDP pendientes |
| `M3-05 · Gestión` | `40:132` | App bar, bottom nav, CTA y badges migrados; cards de obra pendientes |

### Desktop 1440×900

| Frame | ID | Estado de migración |
|---|---|---|
| `D3-01 · Login` | `42:4` | Botón migrado; campos pendientes |
| `D3-02 · Cierre de Mes y EDP` | `43:3` | Botones migrados; KPI/table/preview/chart/sidebar pendientes |

### Sistema

| Frame | ID | Contenido |
|---|---|---|
| `Sistema · Componentes M3` | `57:90` | Variables, tipografía, botones, icon buttons, fields, chips |
| `Componentes fuente LTJ` | `57:44` | Component sets fuente |
| `Navegación fuente LTJ` | — | App bar, bottom nav, notificación |

> La app implementa además `/alertas`, `/auditoria`, el historial por EDP/report, el botón de instalación PWA y las confirmaciones con `<dialog>` usando los mismos componentes. Esos flujos no tienen frame propio en Figma.

---

## 8. Migración

### Completado

- **18 botones** migrados a `LTJ / Button` e `LTJ / Icon button`.
- **12 chips** migrados a `LTJ / Status chip`.
- **4 app bars** migrados (Home/Back).
- **3 bottom navs** migrados (Inicio, Pagos, Gestión).
- Logo integrado en todos los emblemas.
- Notificación móvil corregida a 40×40 con badge interno y margen derecho 32.

### Pendiente

1. **Cards**:
   - Alerta (Inicio).
   - EDP (Estados de Pago).
   - Obra (Gestión).
   - KPI desktop.
2. **Fields**:
   - Crear versión con slots para icono leading, trailing (`Mostrar`/chevron) y texto de apoyo.
   - Migrar 12 campos de login/Nuevo Report.
3. **Navegación desktop**:
   - Sidebar con estados activos.
   - Tabla y barra de búsqueda.
4. **Otros**:
   - Filter chips/tabs.
   - Cards de preview/chart/quick actions.
5. **Pagos y auditoría**:
   - Diálogo "Registrar pago" con monto, fecha y nota (pagos parciales).
   - Doble estado visible: plazo (`Al día`/`Por vencer`/`Vencido`) y cobro (`Sin pago`/`Parcial`/`Pagado`), más saldo.
   - Vista global `/auditoria` y enlaces de historial por EDP/report implementados; no hay frame en Figma.

### Bloqueo actual

El **MCP de Figma alcanzó el límite de llamadas del plan Starter**. No se pueden hacer más ediciones en Figma hasta que:
- se restablezca el cupo, o
- se actualice el plan.

Los documentos locales y el código sí se pueden seguir trabajando.

---

## 9. Reglas de contenido

- Español de Chile; montos CLP con puntos de miles (`$1.620.000`).
- Fechas `dd/mm/aaaa`.
- Vocabulario: `report`/`boleta`, `obra`, `constructora`, `EDP`, `HES`, `plazo de pago`.
- No inventar datos de negocio; usar los del contexto.
- En desktop, el saldo por constructora **excluye obras pagadas** (corregido en la versión M3).

---

## 10. Cómo retomar

1. Abrir Figma: <https://www.figma.com/design/zmPk8h4NSbrlF678t9p7uv?node-id=31-2>.
2. Confirmar que sigue existiendo solo la hoja `06 · Material 3 (Exploración)`.
3. Revisar componentes fuente:
   - `57:44` Componentes fuente LTJ.
   - `57:90` Showcase.
   - `70:142` App bar.
   - `70:227` Bottom nav.
4. Esperar/actualizar el cupo de MCP si Figma sigue bloqueado.
5. Continuar en este orden: **cards → fields → navegación desktop → filtros/tabs**.
6. No crear páginas nuevas. No duplicar frames; migrar in place.
7. Al terminar el diseño, recién inicializar el proyecto Vite/Supabase según `context.md` y `docs/stack.md`.
