# LTJ APP — Contexto del Proyecto

## 1. Descripción del negocio
**León Tribu Judá — Servicio de Transportes** es una empresa de transporte de carga por carretera que opera actualmente con **2 camiones de 1,8 toneladas**, prestando servicios a distintas empresas del rubro de la construcción.

Al finalizar cada viaje solicitado, se entrega una **boleta / report** que respalda el servicio realizado. Al cierre de cada mes, se consolida la información por obra para emitir el **Estado de Pago (EDP)** en formato Excel y gestionar la cobranza (incluyendo recepción de **HES** y control de plazos de pago).

---

## 2. Problemas principales a resolver
1. **Tracking de pagos, HES y morosidad:**
   - Saber exactamente cuánto tiempo lleva pendiente cada obra desde la emisión/envío del Estado de Pago.
   - Visualizar rápidamente qué obras están pendientes de HES o pendientes de pago.
   - Recibir **alertas** cuando se acerque o venza el plazo de pago pactado con cada obra (ej. `<30`, `30`, `45` días).
2. **Automatización del cierre de mes:**
   - Eliminar el proceso manual de revisar talonarios físicos el último día del mes y armar hojas de cálculo una por una.
   - Generar automáticamente los archivos Excel (`.xlsx`) de **Estado de Pago** por cada obra con un clic.

---

## 3. Entidades y reglas del dominio
- **Constructora (`1 : N` con Obra):** Empresa cliente principal.
- **Obra:** Proyecto específico de una constructora.
  - Tiene **1 o más representantes** encargados de recibir el Estado de Pago.
  - Define su propio **plazo de pago** en días (ej. `<30`, `30`, `45` días).
- **Camión:** Vehículos de la flota (actualmente 2 camiones de 1,8 toneladas).
- **Conductor:** Choferes asignados a los viajes/camiones.
- **Viaje / Boleta (Report):**
  - Número de boleta / report (con validación de no duplicidad)
  - Fecha del viaje
  - Inicio de ruta (origen)
  - Destino
  - Valor del viaje (CLP)
  - Asociación a Obra, Camión y Conductor
- **Estado de Pago (EDP):**
  - Consolidado mensual (`.xlsx`) por Obra con el listado de reports del período.
  - Registro de fecha de envío, número/estado de **HES**, días transcurridos vs. plazo y estado (`Pendiente`, `Por vencer`, `Vencido`, `Pagado`).

---

## 4. Diseño UI/UX y Mockups (Figma)
- **Archivo Figma:** https://www.figma.com/design/zmPk8h4NSbrlF678t9p7uv
- **Tipo de plataforma:** **Web App Mobile-First / PWA** (instalable en Android como aplicación y usable en PC).
  - **Perfil operativo (socio en Android):** Carga rápida de reports en terreno (`< 20s`, autocompletado sugerido del día, validación inline), alertas visibles y botón rápido para copiar mensaje de cobro (WhatsApp/Email).
  - **Perfil administrativo (PC):** Vista de cierre de mes con KPIs, tabla de Estados de Pago por obra, gráfico de barras horizontal de saldo por constructora, vista previa del Excel y descarga `.xlsx`.
- **Dirección visual (Modo Oscuro Sobrio):**
  - Fondo base: `#0B0F14` · Tarjetas: `#131922` · Inputs/elevado: `#1C2430` · Bordes: `#273244`
  - Acento principal (marca LTJ): Dorado `#D4A853` / `#E5C17B` (solo en CTAs primarios y emblema)
  - Texto: `#F8FAFC` (primario), `#A8B6C8` (secundario), `#8494AA` (muted) — contraste `>= 4.5:1`
  - Iconografía: Vectorial consistente (`1.75px`, Phosphor Icons), touch targets `>= 48dp` en Android y estados acompañados siempre de texto + icono.
- **Pantallas diseñadas:**
  - **Mobile Android (`390×844`):** `01 · Login`, `02 · Inicio y Alertas`, `03 · Nuevo Report`, `04 · Estados de Pago`, `05 · Gestión`.
  - **Desktop PC (`1440×900`):** `01 · Login`, `02 · Cierre de Mes y Estados de Pago` (con vista previa Excel).

---

## 5. Stack tecnológico (Recomendado — por confirmar)
- **Frontend & PWA:** Next.js (App Router) + Tailwind CSS + shadcn/ui + `@phosphor-icons/react`
- **Backend, Auth & Base de Datos:** Supabase (PostgreSQL + Auth correo/contraseña)
- **Exportación Excel:** ExcelJS (`.xlsx` con formato CLP y fórmulas `=SUMA()`)

---

## 6. Entorno y próximos pasos
- **Herramientas locales instaladas:** Git `2.56.1`, Node.js `v26.14.0`, Antigravity CLI (`agy`). *(En PowerShell usar `npx.cmd` si `npx.ps1` está bloqueado por ExecutionPolicy).*
- **Repositorio:** `https://github.com/MVFDevs/LTJ-APP.git` (rama `main`, autenticación HTTPS con Git Credential Manager).
- **Siguiente paso al retomar:**
  1. Confirmar el stack tecnológico.
  2. Inicializar el proyecto Next.js PWA en `c:\LTJ APP`.
  3. Crear el esquema en Supabase (`constructoras`, `obras`, `representantes`, `camiones`, `conductores`, `reports`, `estados_pago`).
